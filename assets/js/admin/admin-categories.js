import { escapeHtml, showToast } from './admin-ui.js';
import { fetchCategories, saveCategory, deleteCategory } from './admin-api.js';

let categories = [];

function renderCategories() {
  const tbody = document.getElementById('categoriesTableBody');
  if (!tbody) return;

  if (!categories.length) {
    tbody.innerHTML = '<tr><td colspan="4" class="admin-empty-cell">Aucune catégorie.</td></tr>';
    return;
  }

  tbody.innerHTML = categories.map((category) => `
    <tr>
      <td>${escapeHtml(category.name)}</td>
      <td><i class="fa-solid ${escapeHtml(category.icon || 'fa-layer-group')}" aria-hidden="true"></i> ${escapeHtml(category.icon || '')}</td>
      <td>${escapeHtml(String(category.sort_order ?? 0))}</td>
      <td>
        <div class="admin-actions">
          <button class="admin-btn admin-btn-light admin-btn-small" type="button" data-edit-category="${category.id}">Modifier</button>
          <button class="admin-btn admin-btn-danger admin-btn-small" type="button" data-delete-category="${category.id}">Supprimer</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function fillForm(category) {
  document.getElementById('categoryId').value = category?.id || '';
  document.getElementById('categoryName').value = category?.name || '';
  document.getElementById('categoryIcon').value = category?.icon || '';
  document.getElementById('categoryOrder').value = category?.sort_order ?? 0;
}

export async function loadCategories() {
  categories = await fetchCategories();
  renderCategories();
  return categories;
}

export function initCategories() {
  const form = document.getElementById('categoryForm');
  const tbody = document.getElementById('categoriesTableBody');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const id = document.getElementById('categoryId').value || null;
    const payload = {
      name: document.getElementById('categoryName').value,
      icon: document.getElementById('categoryIcon').value,
      sort_order: document.getElementById('categoryOrder').value
    };

    try {
      await saveCategory(payload, id);
      fillForm(null);
      await loadCategories();
      showToast('Catégorie enregistrée.', 'success');
      document.dispatchEvent(new CustomEvent('admin:categories-changed'));
    } catch (error) {
      showToast(error.message || 'Impossible d’enregistrer la catégorie.', 'error');
    }
  });

  tbody.addEventListener('click', async (event) => {
    const editBtn = event.target.closest('[data-edit-category]');
    const deleteBtn = event.target.closest('[data-delete-category]');

    if (editBtn) {
      const category = categories.find((item) => item.id === editBtn.dataset.editCategory);
      if (category) fillForm(category);
      return;
    }

    if (deleteBtn) {
      const category = categories.find((item) => item.id === deleteBtn.dataset.deleteCategory);
      if (!category) return;
      const confirmed = window.confirm(`Supprimer la catégorie "${category.name}" ?`);
      if (!confirmed) return;

      try {
        await deleteCategory(category.id);
        await loadCategories();
        showToast('Catégorie supprimée.', 'success');
        document.dispatchEvent(new CustomEvent('admin:categories-changed'));
      } catch (error) {
        showToast('Suppression impossible. La catégorie est peut-être utilisée.', 'error');
      }
    }
  });
}
