import { escapeHtml, showToast } from './admin-ui.js';
import { fetchAdminProducts, updateVariantStock } from './admin-api.js';

let products = [];

function renderStock() {
  const tbody = document.getElementById('stockTableBody');
  if (!tbody) return;

  const rows = [];
  products.forEach((product) => {
    (product.variants || []).forEach((variant) => {
      const low = Number(variant.stock) <= 3;
      rows.push(`
        <tr>
          <td>${escapeHtml(product.name)}</td>
          <td>${escapeHtml(variant.size)}</td>
          <td>${escapeHtml(variant.color)}</td>
          <td>
            <input class="admin-stock-input" type="number" min="0" value="${escapeHtml(String(variant.stock))}" data-stock-input="${variant.id}">
            ${low ? '<span class="admin-status is-low">Faible</span>' : ''}
          </td>
          <td>
            <button class="admin-btn admin-btn-light admin-btn-small" type="button" data-save-stock="${variant.id}">Enregistrer</button>
          </td>
        </tr>
      `);
    });
  });

  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="admin-empty-cell">Aucune variante.</td></tr>';
    return;
  }

  tbody.innerHTML = rows.join('');
}

export async function loadStock() {
  products = await fetchAdminProducts();
  renderStock();
  return products;
}

export function initStock() {
  const tbody = document.getElementById('stockTableBody');

  tbody.addEventListener('click', async (event) => {
    const btn = event.target.closest('[data-save-stock]');
    if (!btn) return;

    const variantId = btn.dataset.saveStock;
    const input = tbody.querySelector(`[data-stock-input="${variantId}"]`);
    if (!input) return;

    try {
      await updateVariantStock(variantId, input.value);
      showToast('Stock mis à jour.', 'success');
      await loadStock();
      document.dispatchEvent(new CustomEvent('admin:products-changed'));
    } catch (error) {
      showToast('Impossible de mettre à jour le stock.', 'error');
    }
  });

  document.addEventListener('admin:products-changed', () => {
    loadStock().catch(() => {});
  });
}
