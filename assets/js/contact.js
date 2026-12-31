import { initHeader, setupSearchForm } from './ui.js';

function initContactForm() {
  const form = document.getElementById('contactForm');
  const message = document.getElementById('contactFormMessage');
  if (!form || !message) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const name = document.getElementById('contactName').value.trim();
    const email = document.getElementById('contactEmail').value.trim();
    const subject = document.getElementById('contactSubject').value.trim();
    const body = document.getElementById('contactMessage').value.trim();

    if (!name || !email || !subject || !body) {
      message.textContent = 'Veuillez remplir tous les champs.';
      return;
    }

    message.textContent = 'Message prêt à être envoyé. La connexion au serveur sera ajoutée côté backend.';
    form.reset();
  });
}

initHeader();
setupSearchForm('[data-search-form]');
initContactForm();
