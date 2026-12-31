import { escapeHtml, showToast } from './admin-ui.js';
import { fetchOrders, fetchOrderItems, updateOrderStatus } from './admin-api.js';

let orders = [];
let selectedOrder = null;
let selectedItems = [];

const statusLabels = {
  nouvelle: 'Nouvelle',
  confirmee: 'Confirmée',
  en_livraison: 'En livraison',
  livree: 'Livrée',
  annulee: 'Annulée'
};

function formatDate(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('fr-FR');
}

function formatMoney(value) {
  return `${Number(value || 0).toLocaleString('fr-FR')} FCFA`;
}

function statusBadge(status) {
  const cls = status === 'livree' ? 'is-active' : status === 'annulee' ? 'is-inactive' : status === 'nouvelle' ? 'is-low' : '';
  return `<span class="admin-status ${cls}">${escapeHtml(statusLabels[status] || status)}</span>`;
}

function filteredOrders() {
  const q = document.getElementById('ordersSearch').value.trim().toLowerCase();
  if (!q) return orders;
  return orders.filter((order) => {
    const haystack = `${order.order_number} ${order.customer_name} ${order.phone} ${order.commune}`.toLowerCase();
    return haystack.includes(q);
  });
}

function renderOrders() {
  const tbody = document.getElementById('ordersTableBody');
  const rows = filteredOrders();

  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="admin-empty-cell">Aucune commande.</td></tr>';
    return;
  }

  tbody.innerHTML = rows.map((order) => `
    <tr>
      <td>${escapeHtml(order.order_number)}</td>
      <td>${escapeHtml(order.customer_name)}</td>
      <td>${escapeHtml(order.phone)}</td>
      <td>${formatMoney(order.total)}</td>
      <td>${statusBadge(order.status)}</td>
      <td>${escapeHtml(formatDate(order.created_at))}</td>
      <td>
        <button class="admin-btn admin-btn-light admin-btn-small" type="button" data-view-order="${order.id}">Voir</button>
      </td>
    </tr>
  `).join('');
}

function renderDetail() {
  const title = document.getElementById('orderDetailTitle');
  const content = document.getElementById('orderDetailContent');
  const waLink = document.getElementById('orderWhatsAppLink');

  if (!selectedOrder) {
    title.textContent = 'Sélectionnez une commande';
    content.innerHTML = '<p class="admin-empty-inline">Aucune commande sélectionnée.</p>';
    waLink.style.display = 'none';
    return;
  }

  title.textContent = selectedOrder.order_number;
  const phone = String(selectedOrder.phone || '').replace(/[^\d]/g, '');
  waLink.href = `https://wa.me/${phone}`;
  waLink.style.display = 'inline-flex';

  const itemsHtml = selectedItems.map((item) => `
    <tr>
      <td>${escapeHtml(item.product_name)}</td>
      <td>${escapeHtml(item.variant_label || '-')}</td>
      <td>${formatMoney(item.unit_price)}</td>
      <td>${escapeHtml(String(item.quantity))}</td>
      <td>${formatMoney(item.line_total)}</td>
    </tr>
  `).join('');

  content.innerHTML = `
    <div class="admin-order-grid">
      <div class="admin-order-meta">
        <p><strong>Client :</strong> ${escapeHtml(selectedOrder.customer_name)}</p>
        <p><strong>Téléphone :</strong> ${escapeHtml(selectedOrder.phone)}</p>
        <p><strong>Commune :</strong> ${escapeHtml(selectedOrder.commune)}</p>
        <p><strong>Adresse :</strong> ${escapeHtml(selectedOrder.address)}</p>
        <p><strong>Date :</strong> ${escapeHtml(formatDate(selectedOrder.created_at))}</p>
        <p><strong>Total :</strong> ${formatMoney(selectedOrder.total)}</p>
      </div>
      <div class="admin-order-status">
        <label class="admin-label" for="orderStatusSelect">Statut</label>
        <select class="admin-input" id="orderStatusSelect">
          ${Object.entries(statusLabels).map(([value, label]) => `
            <option value="${value}" ${selectedOrder.status === value ? 'selected' : ''}>${label}</option>
          `).join('')}
        </select>
        <button class="admin-btn admin-btn-primary" type="button" id="saveOrderStatusBtn" style="margin-top:12px;">Mettre à jour</button>
      </div>
    </div>

    <div class="admin-table-wrap" style="margin-top:20px;">
      <table class="admin-table">
        <thead>
          <tr>
            <th>Produit</th>
            <th>Variante</th>
            <th>Prix</th>
            <th>Qté</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHtml || '<tr><td colspan="5" class="admin-empty-cell">Aucun article.</td></tr>'}
        </tbody>
      </table>
    </div>
  `;

  document.getElementById('saveOrderStatusBtn').addEventListener('click', async () => {
    const status = document.getElementById('orderStatusSelect').value;
    try {
      await updateOrderStatus(selectedOrder.id, status);
      showToast('Statut mis à jour.', 'success');
      await loadOrders();
      const updated = orders.find((order) => order.id === selectedOrder.id);
      if (updated) {
        selectedOrder = updated;
        selectedItems = await fetchOrderItems(updated.id);
      }
      renderOrders();
      renderDetail();
      document.dispatchEvent(new CustomEvent('admin:orders-changed'));
    } catch (error) {
      showToast(error.message || 'Impossible de mettre à jour le statut.', 'error');
    }
  });
}

export async function loadOrders() {
  orders = await fetchOrders();
  renderOrders();
  return orders;
}

export function initOrders() {
  document.getElementById('ordersSearch').addEventListener('input', renderOrders);

  document.getElementById('ordersTableBody').addEventListener('click', async (event) => {
    const btn = event.target.closest('[data-view-order]');
    if (!btn) return;

    const order = orders.find((item) => item.id === btn.dataset.viewOrder);
    if (!order) return;

    try {
      selectedOrder = order;
      selectedItems = await fetchOrderItems(order.id);
      renderDetail();
    } catch (error) {
      showToast('Impossible de charger le détail.', 'error');
    }
  });
}
