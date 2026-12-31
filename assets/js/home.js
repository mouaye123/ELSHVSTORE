import { getProducts } from './api.js';
import { initHeader, setupSearchForm, createProductCard, bindProductCardEvents } from './ui.js';

function initHeroSlider() {
  const el = document.querySelector('[data-hero-swiper]');
  if (!el || !window.Swiper) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  new window.Swiper(el, {
    loop: true,
    speed: 700,
    autoplay: reduceMotion ? false : {
      delay: 4500,
      disableOnInteraction: false
    },
    pagination: {
      el: el.querySelector('.swiper-pagination'),
      clickable: true
    },
    navigation: {
      nextEl: el.querySelector('.swiper-button-next'),
      prevEl: el.querySelector('.swiper-button-prev')
    }
  });
}

function renderProducts(containerSelector, products) {
  const container = document.querySelector(containerSelector);
  if (!container) return;

  if (!products.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon"><i class="fa-solid fa-bag-shopping" aria-hidden="true"></i></div>
        <h3>Aucun produit</h3>
        <p>Cette sélection sera bientôt disponible.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = products.map((product) => createProductCard(product)).join('');
  bindProductCardEvents(container, products);
}

function initNewsletterForm() {
  const form = document.querySelector('[data-newsletter-form]');
  const note = document.querySelector('[data-newsletter-note]');
  if (!form || !note) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const emailInput = form.querySelector('input[name="email"]');
    const email = emailInput ? emailInput.value.trim() : '';

    if (!email) return;

    note.textContent = 'Merci, votre inscription a bien été prise en compte.';
    form.reset();
  });
}

async function initHomePage() {
  initHeader();
  setupSearchForm('[data-search-form]');
  initHeroSlider();
  initNewsletterForm();

  try {
    const products = await getProducts();
    const newArrivals = products.filter((product) => product.isNew).slice(0, 4);
    const bestSellersSource = products.filter((product) => product.isBestSeller);
    const bestSellers = (bestSellersSource.length ? bestSellersSource : products.filter((product) => !product.isNew)).slice(0, 4);

    renderProducts('[data-new-arrivals]', newArrivals);
    renderProducts('[data-best-sellers]', bestSellers);
  } catch (error) {
    const message = `
      <div class="empty-state">
        <div class="empty-state-icon"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i></div>
        <h3>Impossible de charger les produits</h3>
        <p>Veuillez actualiser la page.</p>
      </div>
    `;

    const newArrivals = document.querySelector('[data-new-arrivals]');
    const bestSellers = document.querySelector('[data-best-sellers]');
    if (newArrivals) newArrivals.innerHTML = message;
    if (bestSellers) bestSellers.innerHTML = message;
    console.error(error);
  }
}

initHomePage();
