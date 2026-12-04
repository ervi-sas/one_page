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

  const coverageControls = document.getElementById('coverageControls');
  const filters = document.getElementById('coverageFilters');
  const search = document.getElementById('coverageSearch');
  const reset = document.getElementById('coverageReset');
  const coverageList = document.getElementById('coverageList');
  const coverageStatus = document.getElementById('coverageStatus');
  const coverageHelp = document.getElementById('coverageHelp');
  const coverageHelpTitle = document.getElementById('coverageHelpTitle');
  const coverageUseSearch = document.getElementById('coverageUseSearch');
  const coverageDestination = document.getElementById('coverageDestination');

  const normalizeDestination = value => value.normalize('NFC')
    .replace(/\p{Zs}+/gu, ' ')
    .trim()
    .replace(/ *, */g, ', ');

  if (coverageControls && filters && search && reset && coverageList && coverageStatus && coverageHelp && coverageHelpTitle && coverageUseSearch && coverageDestination) {
    const normalize = value => value.normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLocaleLowerCase('es-CO')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
    const buttons = filters.querySelectorAll('button[data-region]');
    const sites = [...coverageList.querySelectorAll('li[data-region]')].map(element => {
      const link = element.querySelector('a[href*="destino="]');
      const destination = link ? new URL(link.href, document.baseURI).searchParams.get('destino') : '';
      const labels = [...element.querySelectorAll('h3, p')].map(label => label.textContent);
      return { element, region: element.dataset.region, keywords: normalize([...labels, destination, element.dataset.aliases].join(' ')) };
    });
    const destinationPattern = new RegExp(`^(?:${coverageDestination.pattern})$`, 'u');
    let region = 'todas';
    let destinationSuggestion = '';

    function updateDirectory() {
      const terms = normalize(search.value).split(' ').filter(Boolean);
      let total = 0;

      buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.region === region)));
      sites.forEach(({ element, region: siteRegion, keywords }) => {
        element.hidden = (region !== 'todas' && siteRegion !== region) || !terms.every(term => keywords.includes(term));
        if (!element.hidden) total += 1;
      });

      const result = total === 1 ? '1 sede de referencia' : `${total} sedes de referencia`;
      if (coverageStatus.textContent !== result) coverageStatus.textContent = result;
      coverageList.hidden = total === 0;
      coverageHelp.dataset.empty = String(total === 0);
      coverageHelpTitle.textContent = total === 0 ? 'Indique el municipio de entrega' : 'Cotice una entrega en Colombia';
      const canUseSearch = total === 0 && search.value.length <= coverageDestination.maxLength && destinationPattern.test(search.value);
      destinationSuggestion = canUseSearch ? normalizeDestination(search.value) : '';
      coverageUseSearch.hidden = !destinationSuggestion;
      reset.disabled = !search.value && region === 'todas';
    }

    buttons.forEach(button => button.addEventListener('click', () => {
      region = button.dataset.region;
      updateDirectory();
    }));
    search.addEventListener('input', updateDirectory);
    coverageUseSearch.addEventListener('click', () => {
      if (!destinationSuggestion) return;
      coverageDestination.value = destinationSuggestion;
      coverageDestination.focus();
    });
    reset.addEventListener('click', () => {
      search.value = '';
      region = 'todas';
      search.focus();
      updateDirectory();
    });
    updateDirectory();
    coverageControls.hidden = false;
  }

  const coverageQuote = document.getElementById('coverageQuote');
  if (coverageQuote && coverageDestination) {
    coverageQuote.addEventListener('formdata', ({ formData }) => {
      if (!formData.get('entrega')) formData.delete('entrega');
    });
    coverageQuote.addEventListener('submit', () => {
      coverageDestination.value = normalizeDestination(coverageDestination.value);
    });
  }

  const form = document.getElementById('contactForm');
  const status = document.getElementById('formStatus');
  const submitButton = form?.querySelector('button[type="submit"]');
  if (!form || !status || !submitButton) return;

  const webhookUrl = 'https://n8n.almalogix.com/webhook/tulogistico-mail-contacto';
  let submitting = false;
  submitButton.disabled = false;
  form.hidden = false;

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
