import { signIn, signOut, requireAdmin } from '../assets/js/admin/admin-auth.js';
import { showToast } from '../assets/js/admin/admin-ui.js';
import { initCategories, loadCategories } from '../assets/js/admin/admin-categories.js';
import { initProducts, loadProducts } from '../assets/js/admin/admin-products.js';
import { initStock, loadStock } from '../assets/js/admin/admin-stock.js';
import { initOrders, loadOrders } from '../assets/js/admin/admin-orders.js';

const loginView = document.getElementById('loginView');
const adminShell = document.getElementById('adminShell');
const loginForm = document.getElementById('loginForm');
const loginMessage = document.getElementById('loginMessage');
const loginSubmitBtn = document.getElementById('loginSubmitBtn');
const logoutBtn = document.getElementById('logoutBtn');
const adminUserEmail = document.getElementById('adminUserEmail');
const sectionTitle = document.getElementById('adminSectionTitle');
const navLinks = Array.from(document.querySelectorAll('[data-section]'));
const panels = Array.from(document.querySelectorAll('[data-section-panel]'));
const sidebar = document.getElementById('adminSidebar');
const sidebarOverlay = document.getElementById('sidebarOverlay');
const sidebarOpenBtn = document.getElementById('sidebarOpenBtn');
const sidebarCloseBtn = document.getElementById('sidebarCloseBtn');

const sectionTitles = {
  dashboard: 'Tableau de bord',
  products: 'Produits',
  categories: 'Catégories',
  stock: 'Stock',
  orders: 'Commandes',
  customers: 'Clients',
  settings: 'Paramètres'
};

function showLogin(message = '') {
  adminShell.hidden = true;
  loginView.hidden = false;
  loginMessage.textContent = message;
}

function showShell(email = '') {
  loginView.hidden = true;
  adminShell.hidden = false;
  adminUserEmail.textContent = email;
}

function setLoginLoading(isLoading) {
  loginSubmitBtn.disabled = isLoading;
  loginSubmitBtn.innerHTML = isLoading
    ? '<i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i><span>Connexion...</span>'
    : '<i class="fa-solid fa-lock" aria-hidden="true"></i><span>Se connecter</span>';
}

function openSidebar() {
  sidebar.classList.add('is-open');
  sidebarOverlay.classList.add('is-open');
  sidebarOpenBtn.setAttribute('aria-expanded', 'true');
}

function closeSidebar() {
  sidebar.classList.remove('is-open');
  sidebarOverlay.classList.remove('is-open');
  sidebarOpenBtn.setAttribute('aria-expanded', 'false');
}

async function loadSectionData(sectionName) {
  try {
    if (sectionName === 'products') {
      await loadProducts();
    }
    if (sectionName === 'categories') {
      await loadCategories();
    }
    if (sectionName === 'stock') {
      await loadStock();
    }
    if (sectionName === 'orders') {
      await loadOrders();
    }
  } catch (error) {
    showToast('Impossible de charger les données.', 'error');
  }
}

function activateSection(sectionName) {
  navLinks.forEach((link) => {
    link.classList.toggle('is-active', link.dataset.section === sectionName);
  });

  panels.forEach((panel) => {
    panel.classList.toggle('is-active', panel.dataset.sectionPanel === sectionName);
  });

  sectionTitle.textContent = sectionTitles[sectionName] || 'Administration';
  closeSidebar();
  loadSectionData(sectionName);
}

let modulesReady = false;

function initModules() {
  if (modulesReady) return;
  initCategories();
  initProducts();
  initStock();
  initOrders();
  modulesReady = true;
}

async function bootAdmin() {
  try {
    const result = await requireAdmin();
    if (!result.ok) {
      if (result.reason === 'not-admin') {
        showLogin('Accès refusé. Ce compte n’est pas administrateur.');
      } else if (result.reason === 'error') {
        showLogin(result.message || 'Erreur de vérification.');
      } else {
        showLogin('');
      }
      return;
    }

    initModules();
    showShell(result.session.user.email || '');
    activateSection('dashboard');
  } catch (error) {
    showLogin('Impossible de vérifier la session.');
  }
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  loginMessage.textContent = '';

  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;

  if (!email || !password) {
    loginMessage.textContent = 'Veuillez saisir votre e-mail et votre mot de passe.';
    return;
  }

  setLoginLoading(true);

  try {
    await signIn(email, password);
    const result = await requireAdmin();

    if (!result.ok) {
      if (result.reason === 'error') {
        showLogin(result.message || 'Erreur de vérification.');
      } else {
        showLogin('Accès refusé. Ce compte n’est pas administrateur.');
      }
      return;
    }

    initModules();
    showShell(result.session.user.email || '');
    activateSection('dashboard');
    showToast('Connexion réussie.', 'success');
    loginForm.reset();
  } catch (error) {
    const message = error && error.message ? error.message : '';
    if (message.toLowerCase().includes('invalid login credentials')) {
      loginMessage.textContent = 'E-mail ou mot de passe incorrect.';
    } else if (message) {
      loginMessage.textContent = message;
    } else {
      loginMessage.textContent = 'Connexion impossible. Vérifiez vos identifiants.';
    }
  } finally {
    setLoginLoading(false);
  }
});

logoutBtn.addEventListener('click', async () => {
  try {
    await signOut();
    showLogin('');
    showToast('Déconnexion effectuée.', 'success');
  } catch (error) {
    showToast('Impossible de se déconnecter.', 'error');
  }
});

navLinks.forEach((link) => {
  link.addEventListener('click', () => {
    activateSection(link.dataset.section);
  });
});

sidebarOpenBtn.addEventListener('click', openSidebar);
sidebarCloseBtn.addEventListener('click', closeSidebar);
sidebarOverlay.addEventListener('click', closeSidebar);

window.addEventListener('resize', () => {
  if (window.innerWidth > 991) {
    closeSidebar();
  }
});

bootAdmin();
