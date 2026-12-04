(() => {
  'use strict';

  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const toggle = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');

  if (toggle && links) {
    toggle.hidden = false;
    links.dataset.menuOpen = 'false';

    const setMenuOpen = open => {
      links.dataset.menuOpen = String(open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    };

    toggle.addEventListener('click', () => setMenuOpen(links.dataset.menuOpen !== 'true'));
    links.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenuOpen(false)));

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && links.dataset.menuOpen === 'true') {
        setMenuOpen(false);
        toggle.focus();
      }
    });
  }

  const form = document.getElementById('contactForm');
  const status = document.getElementById('formStatus');
  const submitButton = form?.querySelector('button[type="submit"]');
  if (!form || !status || !submitButton) return;

  const webhookUrl = 'https://n8n.almalogix.com/webhook/tulogistico-mail-contacto';
  let submitting = false;
  submitButton.disabled = false;

  function setStatus(message, state) {
    status.dataset.state = state;
    status.textContent = message;
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submitting || !form.reportValidity()) return;

    const payload = Object.fromEntries(new FormData(form));
    submitting = true;
    submitButton.disabled = true;
    setStatus('Enviando solicitud…', 'pending');

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      form.reset();
      setStatus('Recibimos su solicitud. El equipo comercial se pondrá en contacto con usted.', 'success');

      try {
        if (typeof window.lintrk === 'function') window.lintrk('track', { conversion_id: 32733514 });
      } catch {
        // La confirmación del formulario es independiente de la medición.
      }
    } catch (error) {
      console.error('Error al enviar la solicitud logística:', error);
      setStatus('No pudimos enviar su solicitud. Por favor, inténtelo de nuevo.', 'error');
    } finally {
      submitButton.disabled = false;
      submitting = false;
    }
  });
})();
