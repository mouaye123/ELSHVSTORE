import { getProductById, getRelatedProducts } from './api.js';
import { initHeader, setupSearchForm, createProductCard, bindProductCardEvents } from './ui.js';
import { addToCart } from './store.js';
import { formatPrice } from './config.js';

function getProductId() {
  return new URLSearchParams(window.location.search).get('id');
}

function renderThumbs(images, name) {
  return images.map((image, index) => `
    <button class="product-thumb ${index === 0 ? 'is-active' : ''}" type="button" data-thumb-index="${index}" aria-label="Voir l'image ${index + 1}">
      <img src="${image}" alt="${name} image ${index + 1}" loading="lazy">
    </button>
  `).join('');
}

function renderOptions(values, label) {
  return values.map((value) => `<option value="${value}">${value}</option>`).join('');
}

function renderProduct(product) {
  const container = document.getElementById('productDetail');
  const promo = product.oldPrice && product.oldPrice > product.price;

  container.innerHTML = `
    <div class="product-detail-layout">
      <div>
        <div class="product-gallery-main">
          <img id="productMainImage" src="${product.images[0]}" alt="${product.name}">
        </div>
        <div class="product-gallery-thumbs" id="productThumbs">
          ${renderThumbs(product.images, product.name)}
        </div>
      </div>

      <div class="product-detail-info">
        <p class="product-detail-category">${product.categoryName || product.category}</p>
        <h2 class="product-detail-title">${product.name}</h2>
        <div class="product-detail-price">
          <span class="price-current ${promo ? 'is-promo' : ''}">${formatPrice(product.price)}</span>
          ${promo ? `<span class="price-old">${formatPrice(product.oldPrice)}</span>` : ''}
        </div>
        <p class="product-detail-description">${product.description || ''}</p>

        <div class="product-options">
          <div class="form-group">
            <label class="form-label" for="productSize">Taille</label>
            <select class="form-control-site" id="productSize">
              <option value="">Choisir une taille</option>
              ${renderOptions(product.sizes || [], 'taille')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="productColor">Couleur</label>
            <select class="form-control-site" id="productColor">
              <option value="">Choisir une couleur</option>
              ${renderOptions(product.colors || [], 'couleur')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="productQty">Quantité</label>
            <input class="form-control-site" id="productQty" type="number" min="1" value="1">
          </div>

          <p class="form-note" id="productMessage" aria-live="polite"></p>
        </div>

        <div class="product-detail-actions">
          <button class="btn-main" type="button" id="addProductToCart">
            <i class="fa-solid fa-bag-shopping" aria-hidden="true"></i>
            <span>Commander</span>
          </button>
          <a class="btn-outline-dark" href="panier.html">Voir le panier</a>
        </div>
      </div>
    </div>
  `;

  const thumbs = container.querySelectorAll('[data-thumb-index]');
  const mainImage = document.getElementById('productMainImage');
  thumbs.forEach((thumb) => {
    thumb.addEventListener('click', () => {
      thumbs.forEach((item) => item.classList.remove('is-active'));
      thumb.classList.add('is-active');
      const index = Number(thumb.dataset.thumbIndex);
      mainImage.src = product.images[index];
    });
  });

  if ((product.sizes || []).length === 1) {
    document.getElementById('productSize').value = product.sizes[0];
  }
  if ((product.colors || []).length === 1) {
    document.getElementById('productColor').value = product.colors[0];
  }

  document.getElementById('addProductToCart').addEventListener('click', () => {
    const size = document.getElementById('productSize').value;
    const color = document.getElementById('productColor').value;
    const quantity = Math.max(1, Number(document.getElementById('productQty').value) || 1);
    const message = document.getElementById('productMessage');

    if ((product.sizes || []).length > 1 && !size) {
      message.textContent = 'Veuillez choisir une taille.';
      return;
    }
    if ((product.colors || []).length > 0 && !color) {
      message.textContent = 'Veuillez choisir une couleur.';
      return;
    }

    addToCart(product, {
      size: size || (product.sizes[0] || ''),
      color: color || (product.colors[0] || ''),
      quantity
    });

    message.textContent = 'Produit ajouté au panier.';
  });
}

async function initProductPage() {
  initHeader();
  setupSearchForm('[data-search-form]');

  const id = getProductId();
  const container = document.getElementById('productDetail');

  if (!id) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i></div>
        <h3>Produit introuvable</h3>
        <p>Le produit demandé n’existe pas.</p>
        <a class="btn-main" href="boutique.html">Retour à la boutique</a>
      </div>
    `;
    return;
  }

  try {
    const product = await getProductById(id);
    if (!product) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i></div>
          <h3>Produit introuvable</h3>
          <p>Ce produit n’est pas disponible.</p>
          <a class="btn-main" href="boutique.html">Retour à la boutique</a>
        </div>
      `;
      return;
    }

    document.title = `${product.name} | ELSHVStore`;
    document.getElementById('productPageTitle').textContent = product.name;
    renderProduct(product);

    const related = await getRelatedProducts(product, 4);
    const relatedGrid = document.getElementById('relatedProducts');
    if (!related.length) {
      relatedGrid.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon"><i class="fa-solid fa-shirt" aria-hidden="true"></i></div>
          <h3>Aucun produit similaire</h3>
          <p>Découvrez d’autres articles dans la boutique.</p>
        </div>
      `;
    } else {
      relatedGrid.innerHTML = related.map((item) => createProductCard(item)).join('');
      bindProductCardEvents(relatedGrid, related);
    }
  } catch (error) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i></div>
        <h3>Erreur de chargement</h3>
        <p>Impossible de charger ce produit.</p>
      </div>
    `;
  }
}

initProductPage();
