import { getProducts } from './api.js';
import { initHeader, setupSearchForm, createProductCard, bindProductCardEvents } from './ui.js';
import { getFavorites } from './store.js';

let allProducts = [];

function getParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    q: (params.get('q') || '').trim().toLowerCase(),
    categorie: (params.get('categorie') || '').trim().toLowerCase(),
    filtre: (params.get('filtre') || '').trim().toLowerCase(),
    vue: (params.get('vue') || '').trim().toLowerCase()
  };
}

function populateFilters(products) {
  const sizeSelect = document.getElementById('filterSize');
  const colorSelect = document.getElementById('filterColor');
  if (!sizeSelect || !colorSelect) return;

  const sizes = [...new Set(products.flatMap((product) => product.sizes || []))];
  const colors = [...new Set(products.flatMap((product) => product.colors || []))];

  sizes.forEach((size) => {
    const option = document.createElement('option');
    option.value = size;
    option.textContent = size;
    sizeSelect.appendChild(option);
  });

  colors.forEach((color) => {
    const option = document.createElement('option');
    option.value = color;
    option.textContent = color;
    colorSelect.appendChild(option);
  });
}

function applyFilters() {
  const q = (document.getElementById('shopSearch')?.value || '').trim().toLowerCase();
  const category = document.getElementById('filterCategory')?.value || '';
  const size = document.getElementById('filterSize')?.value || '';
  const color = document.getElementById('filterColor')?.value || '';
  const maxPrice = Number(document.getElementById('filterPrice')?.value) || 0;
  const sort = document.getElementById('sortProducts')?.value || 'newest';
  const params = getParams();
  const favorites = getFavorites();

  let filtered = [...allProducts];

  if (params.vue === 'favoris') {
    filtered = filtered.filter((product) => favorites.includes(product.id));
  }

  if (params.filtre === 'nouveautes') {
    filtered = filtered.filter((product) => product.isNew);
  }

  if (params.filtre === 'promotions') {
    filtered = filtered.filter((product) => product.isPromo);
  }

  if (q) {
    filtered = filtered.filter((product) => {
      const haystack = `${product.name} ${product.category} ${product.description}`.toLowerCase();
      return haystack.includes(q);
    });
  }

  if (category) {
    filtered = filtered.filter((product) => product.category === category);
  }

  if (size) {
    filtered = filtered.filter((product) => (product.sizes || []).includes(size));
  }

  if (color) {
    filtered = filtered.filter((product) => (product.colors || []).includes(color));
  }

  if (maxPrice > 0) {
    filtered = filtered.filter((product) => product.price <= maxPrice);
  }

  if (sort === 'price-asc') filtered.sort((a, b) => a.price - b.price);
  if (sort === 'price-desc') filtered.sort((a, b) => b.price - a.price);
  if (sort === 'name') filtered.sort((a, b) => a.name.localeCompare(b.name));

  renderProducts(filtered);
}

function renderProducts(products) {
  const grid = document.getElementById('shopGrid');
  const count = document.getElementById('shopCount');
  const label = products.length > 1 ? 'produits' : 'produit';

  count.textContent = `${products.length} ${label}`;

  if (!products.length) {
    grid.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i></div>
        <h3>Aucun résultat</h3>
        <p>Aucun produit ne correspond à votre recherche.</p>
        <a class="btn-main" href="boutique.html">Voir toute la boutique</a>
      </div>
    `;
    return;
  }

  grid.innerHTML = products.map((product) => createProductCard(product)).join('');
  bindProductCardEvents(grid, products);
}

function setInitialState() {
  const params = getParams();
  const title = document.getElementById('shopTitle');
  const subtitle = document.getElementById('shopSubtitle');
  const searchInput = document.getElementById('shopSearch');
  const categorySelect = document.getElementById('filterCategory');

  if (params.q) {
    if (searchInput) searchInput.value = params.q;
    title.textContent = 'Résultats de recherche';
    subtitle.textContent = `Résultats pour "${params.q}".`;
  }

  if (params.categorie) {
    if (categorySelect) categorySelect.value = params.categorie;
    title.textContent = params.categorie.charAt(0).toUpperCase() + params.categorie.slice(1);
    subtitle.textContent = 'Découvrez les produits de cette catégorie.';
  }

  if (params.filtre === 'nouveautes') {
    title.textContent = 'Nouveautés';
    subtitle.textContent = 'Les dernières pièces de la collection.';
  }

  if (params.filtre === 'promotions') {
    title.textContent = 'Promotions';
    subtitle.textContent = 'Les offres du moment.';
  }

  if (params.vue === 'favoris') {
    title.textContent = 'Mes favoris';
    subtitle.textContent = 'Retrouvez les produits que vous avez enregistrés.';
  }
}

function bindFilters() {
  ['shopSearch', 'filterCategory', 'filterSize', 'filterColor', 'filterPrice', 'sortProducts'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const eventName = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(eventName, applyFilters);
  });

  const resetBtn = document.getElementById('resetFilters');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      const search = document.getElementById('shopSearch');
      const category = document.getElementById('filterCategory');
      const size = document.getElementById('filterSize');
      const color = document.getElementById('filterColor');
      const price = document.getElementById('filterPrice');
      const sort = document.getElementById('sortProducts');
      if (search) search.value = '';
      if (category) category.value = '';
      if (size) size.value = '';
      if (color) color.value = '';
      if (price) price.value = '';
      if (sort) sort.value = 'newest';
      window.history.replaceState({}, '', 'boutique.html');
      const title = document.getElementById('shopTitle');
      const subtitle = document.getElementById('shopSubtitle');
      if (title) title.textContent = 'Tous les produits';
      if (subtitle) subtitle.textContent = 'Explorez la collection ELSHVStore.';
      applyFilters();
    });
  }
}

async function initShop() {
  initHeader();
  setupSearchForm('[data-search-form]');

  try {
    allProducts = await getProducts();
    populateFilters(allProducts);
    setInitialState();
    bindFilters();
    applyFilters();
  } catch (error) {
    document.getElementById('shopGrid').innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i></div>
        <h3>Impossible de charger la boutique</h3>
        <p>Veuillez actualiser la page.</p>
      </div>
    `;
  }
}

initShop();
