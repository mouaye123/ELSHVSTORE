import { CONFIG, formatPrice } from './config.js';
import {
  addToCart,
  getCartCount,
  getCartItem,
  getFavoritesCount,
  isFavorite,
  toggleFavorite,
  updateCartItemQuantity
} from './store.js';
import { getCategoryLabel } from './api.js';

export function initHeader() {
  const toggle = document.querySelector('[data-menu-toggle]');
  const nav = document.querySelector('[data-main-nav]');
  const overlay = document.querySelector('[data-nav-overlay]');
  const closeLinks = document.querySelectorAll('[data-nav-close]');

  if (!toggle || !nav || !overlay) {
    syncCounters();
    return;
  }

  const closeMenu = () => {
    toggle.classList.remove('is-open');
    nav.classList.remove('is-open');
    overlay.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('nav-open');
  };

  const openMenu = () => {
    toggle.classList.add('is-open');
    nav.classList.add('is-open');
    overlay.classList.add('is-open');
    toggle.setAttribute('aria-expanded', 'true');
    document.body.classList.add('nav-open');
  };

  toggle.addEventListener('click', () => {
    const isOpen = toggle.classList.contains('is-open');
    if (isOpen) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  overlay.addEventListener('click', closeMenu);
  closeLinks.forEach((link) => link.addEventListener('click', closeMenu));

  window.addEventListener('resize', () => {
    if (window.innerWidth >= 992) {
      closeMenu();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeMenu();
    }
  });

  syncCounters();
  window.addEventListener('store:updated', syncCounters);
}

export function syncCounters() {
  const cartCount = String(getCartCount());
  const favCount = String(getFavoritesCount());

  document.querySelectorAll('[data-cart-count]').forEach((el) => {
    el.textContent = cartCount;
    el.setAttribute('data-count', cartCount);
  });

  document.querySelectorAll('[data-fav-count]').forEach((el) => {
    el.textContent = favCount;
    el.setAttribute('data-count', favCount);
  });
}

export function setupSearchForm(formSelector) {
  const form = document.querySelector(formSelector);
  if (!form) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const input = form.querySelector('input[name="q"]');
    const value = input ? input.value.trim() : '';
    const url = new URL('boutique.html', window.location.href);
    if (value) {
      url.searchParams.set('q', value);
    }
    window.location.href = url.toString();
  });
}

export function getDefaultVariant(product) {
  return {
    size: product.sizes.length === 1 ? product.sizes[0] : '',
    color: product.colors.length ? product.colors[0] : ''
  };
}

function needsSizeChoice(product) {
  return product.sizes.length > 1;
}

function getSelectedVariant(card, product) {
  const size = card.dataset.selectedSize || (product.sizes.length === 1 ? product.sizes[0] : '');
  const color = card.dataset.selectedColor || (product.colors[0] || '');
  return { size, color };
}

function setSelectedVariant(card, size, color) {
  card.dataset.selectedSize = size;
  card.dataset.selectedColor = color;
}

function renderQtyControl(product, variant) {
  const item = getCartItem(product.id, variant.size, variant.color);
  const qty = item ? item.quantity : 0;

  if (qty <= 0) {
    return `
      <button type="button" class="btn-main" data-action="add-to-cart">
        <i class="fa-solid fa-bag-shopping" aria-hidden="true"></i>
        <span>Commander</span>
      </button>
    `;
  }

  return `
    <div class="qty-control" aria-label="Quantité dans le panier">
      <button type="button" class="qty-btn" data-action="decrease-qty" aria-label="Diminuer la quantité">
        <i class="fa-solid fa-minus" aria-hidden="true"></i>
      </button>
      <span class="qty-value" aria-live="polite">${qty}</span>
      <button type="button" class="qty-btn" data-action="increase-qty" aria-label="Augmenter la quantité">
        <i class="fa-solid fa-plus" aria-hidden="true"></i>
      </button>
    </div>
  `;
}

export function createProductCard(product) {
  const defaultVariant = getDefaultVariant(product);
  const selectedSize = needsSizeChoice(product) ? '' : defaultVariant.size;
  const selectedColor = defaultVariant.color;
  const variant = { size: selectedSize, color: selectedColor };
  const promo = product.oldPrice && product.oldPrice > product.price;
  const favorite = isFavorite(product.id);

  return `
    <article class="product-card" data-product-id="${product.id}" data-selected-size="${escapeHtml(selectedSize)}" data-selected-color="${escapeHtml(selectedColor)}">
      <div class="product-media">
        <a class="product-link" href="produit.html?id=${encodeURIComponent(product.id)}" aria-label="Voir ${escapeHtml(product.name)}">
          <img class="product-img product-img-main" src="${escapeHtml(product.images[0])}" alt="${escapeHtml(product.name)}" loading="lazy">
          <img class="product-img product-img-hover" src="${escapeHtml(product.images[1] || product.images[0])}" alt="" loading="lazy" aria-hidden="true">
        </a>
        <div class="product-badges">
          ${product.isNew ? '<span class="badge-tag">Nouveau</span>' : ''}
          ${promo ? '<span class="badge-tag promo">Promo</span>' : ''}
        </div>
        <button type="button" class="fav-btn ${favorite ? 'is-active' : ''}" data-action="toggle-favorite" aria-label="${favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}" aria-pressed="${favorite ? 'true' : 'false'}">
          <i class="${favorite ? 'fa-solid' : 'fa-regular'} fa-heart" aria-hidden="true"></i>
        </button>
      </div>
      <div class="product-body">
        <p class="product-category">${escapeHtml(getCategoryLabel(product.category))}</p>
        <h3 class="product-name">
          <a href="produit.html?id=${encodeURIComponent(product.id)}">${escapeHtml(product.name)}</a>
        </h3>
        <div class="product-price">
          <span class="price-current ${promo ? 'is-promo' : ''}">${formatPrice(product.price)}</span>
          ${promo ? `<span class="price-old">${formatPrice(product.oldPrice)}</span>` : ''}
        </div>
        <div class="product-action" data-product-action>
          ${renderQtyControl(product, variant)}
        </div>
      </div>
    </article>
  `;
}

export function bindProductCardEvents(container, products) {
  container.addEventListener('click', (event) => {
    const favoriteBtn = event.target.closest('[data-action="toggle-favorite"]');
    const addBtn = event.target.closest('[data-action="add-to-cart"]');
    const decreaseBtn = event.target.closest('[data-action="decrease-qty"]');
    const increaseBtn = event.target.closest('[data-action="increase-qty"]');
    const card = event.target.closest('[data-product-id]');

    if (!card) return;
    const product = products.find((item) => item.id === card.dataset.productId);
    if (!product) return;

    if (favoriteBtn) {
      toggleFavorite(product.id);
      refreshProductCards(container, products);
      return;
    }

    if (addBtn) {
      handleAddFromCard(card, product, products, container);
      return;
    }

    if (decreaseBtn || increaseBtn) {
      const variant = getSelectedVariant(card, product);
      if (!variant.size) {
        openSizeModal(product, (size) => {
          setSelectedVariant(card, size, variant.color || product.colors[0] || '');
          refreshProductCards(container, products);
        });
        return;
      }
      const current = getCartItem(product.id, variant.size, variant.color);
      const qty = current ? current.quantity : 0;
      const nextQty = decreaseBtn ? qty - 1 : qty + 1;
      updateCartItemQuantity(product.id, variant.size, variant.color, nextQty);
      refreshProductCards(container, products);
    }
  });

  window.addEventListener('store:updated', () => {
    refreshProductCards(container, products);
  });
}

function handleAddFromCard(card, product, products, container) {
  const variant = getSelectedVariant(card, product);

  if (needsSizeChoice(product) && !variant.size) {
    openSizeModal(product, (size) => {
      const chosen = { size, color: variant.color || product.colors[0] || '' };
      setSelectedVariant(card, chosen.size, chosen.color);
      addToCart(product, { size: chosen.size, color: chosen.color, quantity: 1 });
      refreshProductCards(container, products);
    });
    return;
  }

  const finalVariant = {
    size: variant.size || product.sizes[0],
    color: variant.color || product.colors[0] || ''
  };
  setSelectedVariant(card, finalVariant.size, finalVariant.color);
  addToCart(product, { size: finalVariant.size, color: finalVariant.color, quantity: 1 });
  refreshProductCards(container, products);
}

export function refreshProductCards(container, products) {
  container.querySelectorAll('[data-product-id]').forEach((card) => {
    const product = products.find((item) => item.id === card.dataset.productId);
    if (!product) return;

    const favoriteBtn = card.querySelector('[data-action="toggle-favorite"]');
    const actionWrap = card.querySelector('[data-product-action]');
    const favorite = isFavorite(product.id);

    if (favoriteBtn) {
      favoriteBtn.classList.toggle('is-active', favorite);
      favoriteBtn.setAttribute('aria-pressed', favorite ? 'true' : 'false');
      favoriteBtn.setAttribute('aria-label', favorite ? 'Retirer des favoris' : 'Ajouter aux favoris');
      favoriteBtn.innerHTML = `<i class="${favorite ? 'fa-solid' : 'fa-regular'} fa-heart" aria-hidden="true"></i>`;
    }

    if (actionWrap) {
      actionWrap.innerHTML = renderQtyControl(product, getSelectedVariant(card, product));
    }
  });
  syncCounters();
}

function openSizeModal(product, onSelect) {
  const modalEl = document.getElementById('sizeModal');
  const nameEl = document.getElementById('sizeModalProduct');
  const optionsEl = document.getElementById('sizeModalOptions');
  if (!modalEl || !nameEl || !optionsEl || !window.bootstrap) return;

  nameEl.textContent = product.name;
  optionsEl.innerHTML = product.sizes
    .map(
      (size) => `
      <button type="button" class="size-option-btn" data-size-value="${escapeHtml(size)}">${escapeHtml(size)}</button>
    `
    )
    .join('');

  const modal = window.bootstrap.Modal.getOrCreateInstance(modalEl);
  const handler = (event) => {
    const btn = event.target.closest('[data-size-value]');
    if (!btn) return;
    optionsEl.removeEventListener('click', handler);
    modal.hide();
    onSelect(btn.dataset.sizeValue);
  };

  optionsEl.addEventListener('click', handler);
  modalEl.addEventListener('hidden.bs.modal', () => {
    optionsEl.removeEventListener('click', handler);
  }, { once: true });

  modal.show();
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
