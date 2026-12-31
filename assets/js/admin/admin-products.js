import { escapeHtml, showToast } from './admin-ui.js';
import {
  fetchAdminProducts,
  fetchCategories,
  saveProduct,
  deleteProduct,
  toggleProductActive,
  replaceVariants,
  uploadProductImages,
  addProductImages,
  deleteProductImage
} from './admin-api.js';

let products = [];
let categories = [];
let currentImages = [];

function parseList(value) {
  return String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function unique(values) {
  return [...new Set(values)];
}

function totalStock(product) {
  return (product.variants || []).reduce((sum, variant) => sum + (Number(variant.stock) || 0), 0);
}

function renderCategoryOptions() {
  const select = document.getElementById('productCategory');
  if (!select) return;

  const options = ['<option value="">Sélectionner une catégorie</option>'];
  categories.forEach((category) => {
    options.push(`<option value="${category.id}">${escapeHtml(category.name)}</option>`);
  });
  select.innerHTML = options.join('');
}

function renderImages() {
  const container = document.getElementById('productImagesPreview');
  if (!container) return;

  if (!currentImages.length) {
    container.innerHTML = '<p class="admin-empty-inline">Aucune image.</p>';
    return;
  }

  container.innerHTML = currentImages.map((image) => `
    <div class="admin-image-item">
      <img src="${escapeHtml(image.image_url)}" alt="Image produit" loading="lazy">
      <button type="button" class="admin-image-remove" data-remove-image="${image.id}">Supprimer</button>
    </div>
  `).join('');
}

function renderProducts() {
  const tbody = document.getElementById('productsTableBody');
  if (!tbody) return;

  if (!products.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="admin-empty-cell">Aucun produit.</td></tr>';
    return;
  }

  tbody.innerHTML = products.map((product) => {
    const stock = totalStock(product);
    const categoryName = product.categories?.name || '—';
    const price = product.promo_price ? `${product.promo_price} FCFA <span class="admin-old-price">${product.price} FCFA</span>` : `${product.price} FCFA`;
    const statusClass = product.is_active ? 'is-active' : 'is-inactive';
    const statusLabel = product.is_active ? 'Actif' : 'Masqué';
    const stockClass = stock <= 3 ? 'is-low' : '';

    return `
      <tr>
        <td>${escapeHtml(product.name)}</td>
        <td>${escapeHtml(categoryName)}</td>
        <td>${price}</td>
        <td><span class="admin-status ${stockClass}">${stock}</span></td>
        <td><span class="admin-status ${statusClass}">${statusLabel}</span></td>
        <td>
          <div class="admin-actions">
            <button class="admin-btn admin-btn-light admin-btn-small" type="button" data-edit-product="${product.id}">Modifier</button>
            <button class="admin-btn admin-btn-light admin-btn-small" type="button" data-toggle-product="${product.id}">${product.is_active ? 'Masquer' : 'Activer'}</button>
            <button class="admin-btn admin-btn-danger admin-btn-small" type="button" data-delete-product="${product.id}">Supprimer</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function resetForm() {
  document.getElementById('productForm').reset();
  document.getElementById('productId').value = '';
  document.getElementById('productFormTitle').textContent = 'Ajouter un produit';
  document.getElementById('productActive').checked = true;
  currentImages = [];
  renderImages();
}

function fillForm(product) {
  document.getElementById('productId').value = product.id;
  document.getElementById('productName').value = product.name || '';
  document.getElementById('productCategory').value = product.category_id || '';
  document.getElementById('productPrice').value = product.price ?? '';
  document.getElementById('productPromoPrice').value = product.promo_price ?? '';
  document.getElementById('productDescription').value = product.description || '';
  document.getElementById('productActive').checked = Boolean(product.is_active);
  document.getElementById('productNew').checked = Boolean(product.is_new);

  const sizes = unique((product.variants || []).map((variant) => variant.size));
  const colors = unique((product.variants || []).map((variant) => variant.color));
  const firstStock = product.variants?.[0]?.stock ?? 10;

  document.getElementById('productSizes').value = sizes.join(', ');
  document.getElementById('productColors').value = colors.join(', ');
  document.getElementById('productStock').value = firstStock;
  document.getElementById('productFormTitle').textContent = 'Modifier le produit';

  currentImages = [...(product.product_images || [])];
  renderImages();
}

function buildVariants(product, sizes, colors, defaultStock) {
  const existing = new Map();
  (product?.variants || []).forEach((variant) => {
    existing.set(`${variant.size}__${variant.color}`, Number(variant.stock) || 0);
  });

  const variants = [];
  sizes.forEach((size) => {
    colors.forEach((color) => {
      const key = `${size}__${color}`;
      variants.push({
        size,
        color,
        stock: existing.has(key) ? existing.get(key) : defaultStock
      });
    });
  });

  return variants;
}

export async function loadProducts() {
  categories = await fetchCategories();
  products = await fetchAdminProducts();
  renderCategoryOptions();
  renderProducts();
  return products;
}

export function initProducts() {
  const form = document.getElementById('productForm');
  const tbody = document.getElementById('productsTableBody');
  const resetBtn = document.getElementById('resetProductBtn');
  const newBtn = document.getElementById('newProductBtn');
  const imagesPreview = document.getElementById('productImagesPreview');

  newBtn.addEventListener('click', () => {
    resetForm();
    document.getElementById('productName').focus();
  });

  resetBtn.addEventListener('click', resetForm);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const id = document.getElementById('productId').value || null;
    const sizes = unique(parseList(document.getElementById('productSizes').value));
    const colors = unique(parseList(document.getElementById('productColors').value));
    const defaultStock = Math.max(0, Number(document.getElementById('productStock').value) || 0);
    const files = Array.from(document.getElementById('productImages').files || []);

    if (!sizes.length || !colors.length) {
      showToast('Ajoutez au moins une taille et une couleur.', 'error');
      return;
    }

    const payload = {
      name: document.getElementById('productName').value,
      category_id: document.getElementById('productCategory').value,
      price: document.getElementById('productPrice').value,
      promo_price: document.getElementById('productPromoPrice').value,
      description: document.getElementById('productDescription').value,
      is_active: document.getElementById('productActive').checked,
      is_new: document.getElementById('productNew').checked
    };

    try {
      const saved = await saveProduct(payload, id);
      const existing = products.find((product) => product.id === saved.id);
      const variants = buildVariants(existing, sizes, colors, defaultStock);
      await replaceVariants(saved.id, variants);

      const startOrder = existing?.product_images?.length || 0;
      const uploadedUrls = await uploadProductImages(saved.id, files);
      await addProductImages(saved.id, uploadedUrls, startOrder);

      resetForm();
      await loadProducts();
      showToast('Produit enregistré.', 'success');
      document.dispatchEvent(new CustomEvent('admin:products-changed'));
    } catch (error) {
      showToast(error.message || 'Impossible d’enregistrer le produit.', 'error');
    }
  });

  tbody.addEventListener('click', async (event) => {
    const editBtn = event.target.closest('[data-edit-product]');
    const deleteBtn = event.target.closest('[data-delete-product]');
    const toggleBtn = event.target.closest('[data-toggle-product]');

    if (editBtn) {
      const product = products.find((item) => item.id === editBtn.dataset.editProduct);
      if (product) {
        fillForm(product);
        document.getElementById('productFormPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }

    if (toggleBtn) {
      const product = products.find((item) => item.id === toggleBtn.dataset.toggleProduct);
      if (!product) return;
      try {
        await toggleProductActive(product);
        await loadProducts();
        showToast(product.is_active ? 'Produit masqué.' : 'Produit activé.', 'success');
        document.dispatchEvent(new CustomEvent('admin:products-changed'));
      } catch (error) {
        showToast('Impossible de modifier le statut.', 'error');
      }
      return;
    }

    if (deleteBtn) {
      const product = products.find((item) => item.id === deleteBtn.dataset.deleteProduct);
      if (!product) return;
      const confirmed = window.confirm(`Supprimer "${product.name}" ?`);
      if (!confirmed) return;
      try {
        await deleteProduct(product.id);
        await loadProducts();
        showToast('Produit supprimé.', 'success');
        document.dispatchEvent(new CustomEvent('admin:products-changed'));
      } catch (error) {
        showToast('Impossible de supprimer le produit.', 'error');
      }
    }
  });

  imagesPreview.addEventListener('click', async (event) => {
    const btn = event.target.closest('[data-remove-image]');
    if (!btn) return;

    const image = currentImages.find((item) => item.id === btn.dataset.removeImage);
    if (!image) return;

    const confirmed = window.confirm('Supprimer cette image ?');
    if (!confirmed) return;

    try {
      await deleteProductImage(image);
      currentImages = currentImages.filter((item) => item.id !== image.id);
      renderImages();
      await loadProducts();
      showToast('Image supprimée.', 'success');
    } catch (error) {
      showToast('Impossible de supprimer l’image.', 'error');
    }
  });

  document.addEventListener('admin:categories-changed', async () => {
    categories = await fetchCategories();
    renderCategoryOptions();
  });
}
