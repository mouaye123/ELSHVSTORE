import { initHeader, setupSearchForm } from './ui.js';
import { getCart, updateCartItemQuantity, removeCartItem, getCartTotal, clearCart } from './store.js';
import { formatPrice } from './config.js';
import { getSettings } from './api.js';

let settings = { whatsapp_number: '225584210666', delivery_fee: 0 };

function renderCart() {
  const container = document.getElementById('cartItems');
  const items = getCart();

  if (!items.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon"><i class="fa-solid fa-bag-shopping" aria-hidden="true"></i></div>
        <h3>Panier vide</h3>
        <p>Votre panier est vide pour le moment.</p>
        <a class="btn-main" href="boutique.html">Découvrir la boutique</a>
      </div>
    `;
    updateTotals();
    return;
  }

  container.innerHTML = items.map((item) => `
    <article class="cart-item">
      <img class="cart-item-image" src="${item.image}" alt="${item.name}" loading="lazy">
      <div>
        <h3 class="cart-item-name">${item.name}</h3>
        <p class="cart-item-meta">Taille: ${item.size || '-'} / Couleur: ${item.color || '-'}</p>
        <p class="cart-item-price">${formatPrice(item.price)}</p>
      </div>
      <div class="cart-item-actions">
        <div class="qty-control">
          <button type="button" class="qty-btn" data-cart-action="decrease" data-id="${item.id}" data-size="${item.size}" data-color="${item.color}" aria-label="Diminuer la quantité">
            <i class="fa-solid fa-minus" aria-hidden="true"></i>
          </button>
          <span class="qty-value">${item.quantity}</span>
          <button type="button" class="qty-btn" data-cart-action="increase" data-id="${item.id}" data-size="${item.size}" data-color="${item.color}" aria-label="Augmenter la quantité">
            <i class="fa-solid fa-plus" aria-hidden="true"></i>
          </button>
        </div>
        <button type="button" class="cart-remove" data-cart-action="remove" data-id="${item.id}" data-size="${item.size}" data-color="${item.color}">Supprimer</button>
      </div>
    </article>
  `).join('');

  updateTotals();
}

function updateTotals() {
  const subtotal = getCartTotal();
  const delivery = Number(settings.delivery_fee) || 0;
  const total = subtotal + delivery;

  document.getElementById('cartSubtotal').textContent = formatPrice(subtotal);
  document.getElementById('cartDelivery').textContent = formatPrice(delivery);
  document.getElementById('cartTotal').textContent = formatPrice(total);
}

function bindCartEvents() {
  const container = document.getElementById('cartItems');

  container.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-cart-action]');
    if (!btn) return;

    const id = btn.dataset.id;
    const size = btn.dataset.size;
    const color = btn.dataset.color;
    const items = getCart();
    const item = items.find((entry) => entry.id === id && entry.size === size && entry.color === color);
    if (!item) return;

    if (btn.dataset.cartAction === 'increase') {
      updateCartItemQuantity(id, size, color, item.quantity + 1);
    }

    if (btn.dataset.cartAction === 'decrease') {
      updateCartItemQuantity(id, size, color, item.quantity - 1);
    }

    if (btn.dataset.cartAction === 'remove') {
      removeCartItem(id, size, color);
    }

    renderCart();
  });
}

function buildWhatsAppMessage(total) {
  const items = getCart();
  const lines = [];
  lines.push('Bonjour ELSHVStore, je souhaite passer une commande.');
  lines.push('');
  lines.push('Articles:');

  items.forEach((item, index) => {
    lines.push(`${index + 1}. ${item.name}`);
    lines.push(`Taille: ${item.size || '-'}`);
    lines.push(`Couleur: ${item.color || '-'}`);
    lines.push(`Quantité: ${item.quantity}`);
    lines.push(`Prix: ${formatPrice(item.price)}`);
    lines.push(`Image: ${item.image}`);
    lines.push('');
  });

  lines.push(`Total: ${formatPrice(total)}`);
  lines.push('Paiement: espèces');
  lines.push('Lieu de livraison: (à préciser)');

  return lines.join('\n');
}

function handleCheckout() {
  const messageEl = document.getElementById('checkoutMessage');
  const items = getCart();

  if (!items.length) {
    messageEl.textContent = 'Votre panier est vide.';
    return;
  }

  const subtotal = getCartTotal();
  const delivery = Number(settings.delivery_fee) || 0;
  const total = subtotal + delivery;
  const whatsappNumber = String(settings.whatsapp_number || '225584210666').replace(/[^\d]/g, '');
  const message = buildWhatsAppMessage(total);
  const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

  window.open(url, '_blank');
  clearCart();
  renderCart();
  messageEl.textContent = 'Votre commande a été ouverte dans WhatsApp.';
}

async function initCartPage() {
  initHeader();
  setupSearchForm('[data-search-form]');

  try {
    settings = await getSettings();
  } catch (error) {
    settings = { whatsapp_number: '225584210666', delivery_fee: 0 };
  }

  renderCart();
  bindCartEvents();
  document.getElementById('checkoutBtn').addEventListener('click', handleCheckout);
}

initCartPage();
