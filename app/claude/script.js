(() => {
  'use strict';

  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const burger = document.getElementById('burger');
  const mobileNav = document.getElementById('navMobile');

  if (burger && mobileNav) {
    const setMenuOpen = (open) => {
      mobileNav.hidden = !open;
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    };

    setMenuOpen(false);
    burger.addEventListener('click', () => setMenuOpen(mobileNav.hidden));
    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !mobileNav.hidden) {
        setMenuOpen(false);
        burger.focus();
      }
    });
  }

  const form = document.getElementById('contactForm');
  if (!form) return;

  const detailsStep = form.querySelector('[data-quote-step="1"]');
  const contactStep = form.querySelector('[data-quote-step="2"]');
  const nextButton = form.querySelector('[data-quote-next]');
  const backButton = form.querySelector('[data-quote-back]');
  const stepLabel = document.getElementById('quoteStepLabel');
  const detailsTitle = document.getElementById('quoteStep1Title');
  const contactTitle = document.getElementById('quoteStep2Title');
  const service = document.getElementById('service');
  const messageField = document.getElementById('message');
  const productLink = document.getElementById('productLink');
  const destinationField = document.getElementById('destination');
  const deliveryGroup = document.getElementById('deliveryField');
  const deliveryField = document.getElementById('delivery');
  const accessField = document.getElementById('access');
  const formNote = document.getElementById('formNote');
  const summary = document.getElementById('quoteSummary');
  const messageHint = document.getElementById('messageHint');
  const contactSection = document.getElementById('contacto');

  const services = new Map([
    ['busqueda', {
      label: 'Búsqueda de fabricante',
      hint: 'Describa el producto, su uso y las especificaciones que conozca. Puede incluir una referencia o un enlace.'
    }],
    ['inspeccion', {
      label: 'Verificación de proveedor, muestra o lote',
      hint: 'Indique qué quiere verificar y en qué etapa está el pedido. Puede añadir la ciudad de la fábrica si la conoce.'
    }],
    ['embarque', {
      label: 'Embarque y nacionalización',
      hint: 'Indique la ciudad de recogida, el tipo de carga y, si los conoce, el peso, el volumen y la fecha en que estará lista.'
    }],
    ['logistica', {
      label: 'Logística de importaciones y última milla',
      hint: 'Indique si la carga viene en tránsito o ya está nacionalizada, dónde está y adónde debe llegar. Mencione si requiere cita, apoyo de descarga o comprobante de entrega.'
    }],
    ['other', {
      label: 'Otra consulta',
      hint: 'Describa el producto o la operación y cómo podemos ayudarle.'
    }]
  ]);
  const deliveryTypes = new Map([
    ['bodega', 'Bodega'],
    ['punto-venta', 'Punto de venta'],
    ['destinatario', 'Destinatario final']
  ]);
  const defaultService = service.value;
  const defaultHint = messageHint.textContent;
  let currentStep = 1;
  let isSubmitting = false;
  let autofilledDestination;
  let autofilledDelivery;

  // Validate the active step so the browser never tries to focus a hidden field.
  form.noValidate = true;

  function setNote(state = '', message = '') {
    formNote.dataset.state = state;
    formNote.textContent = message;
  }

  function showStep(number, focus = true) {
    currentStep = number;
    detailsStep.hidden = number !== 1;
    contactStep.hidden = number !== 2;
    stepLabel.textContent = `Paso ${number} de 2`;
    if (focus) (number === 1 ? detailsTitle : contactTitle).focus();
  }

  function readDetails() {
    const data = new FormData(form);
    return {
      serviceLabel: services.get(service.value)?.label,
      origin: String(data.get('origin') ?? '').trim(),
      destination: String(data.get('destination') ?? '').trim(),
      delivery: deliveryTypes.get(deliveryField?.disabled ? '' : deliveryField?.value),
      access: String(data.get('access') ?? '').trim(),
      quantity: String(data.get('quantity') ?? '').trim(),
      productLink: String(data.get('productLink') ?? '').trim(),
      message: String(data.get('message') ?? '').trim()
    };
  }

  function formatRequestDetails(details) {
    const { serviceLabel, origin, destination, delivery, access, quantity, productLink, message } = details;
    return [
      serviceLabel && `Servicio solicitado: ${serviceLabel}`,
      origin && `Ciudad de recogida: ${origin}`,
      destination && `Destino: ${destination}`,
      delivery && `Punto de entrega: ${delivery}`,
      access && `Cita o descarga: ${access}`,
      quantity && `Cantidad o volumen: ${quantity}`,
      productLink && `Enlace del producto: ${productLink}`,
      message
    ].filter(Boolean).join('\n');
  }

  function validateStep(step) {
    for (const field of step.querySelectorAll('input, select, textarea')) {
      if (field.required && field.value && !field.value.trim()) {
        field.setCustomValidity('Complete este campo.');
      }
      if (!field.reportValidity()) return false;
    }
    return true;
  }

  function setDetailValidity(message = '') {
    messageField.setCustomValidity(message);
    productLink.setCustomValidity(message);
  }

  function validateDetails() {
    const description = messageField.value.trim();
    const link = productLink.value.trim();
    const missingDetails = !description && !link;
    setDetailValidity(missingDetails ? 'Describa el producto o añada un enlace.' : '');

    if (link && !/^https?:\/\//i.test(link)) {
      productLink.setCustomValidity('Introduzca un enlace que empiece por http:// o https://.');
    }
    return validateStep(detailsStep);
  }

  function updateGuidance() {
    messageHint.textContent = services.get(service.value)?.hint ?? defaultHint;
  }

  function readRequestedDestination(params) {
    const value = (params.get('destino') ?? '').trim();
    const maxLength = destinationField.maxLength;
    return maxLength >= 0 ? value.slice(0, maxLength).trimEnd() : value;
  }

  function syncRequestedDestination(value) {
    const current = destinationField.value;
    const wasAutofilled = current === autofilledDestination;
    if (!wasAutofilled) autofilledDestination = undefined;
    if (current === value || (!wasAutofilled && (!value || current.trim()))) return false;
    destinationField.value = value;
    autofilledDestination = destinationField.value || undefined;
    return true;
  }

  function syncRequestedDelivery(selection, requested = '') {
    if (!deliveryField || !deliveryGroup) return false;
    const applicable = selection === 'embarque' || selection === 'logistica';
    deliveryGroup.hidden = !applicable;
    deliveryField.disabled = !applicable;
    if (accessField) accessField.disabled = !applicable;
    const value = applicable && deliveryTypes.has(requested) ? requested : '';
    const current = deliveryField.value;
    const wasAutofilled = current === autofilledDelivery;
    if (!wasAutofilled) autofilledDelivery = undefined;
    if (current === value || (current && !wasAutofilled)) return false;
    deliveryField.value = value;
    autofilledDelivery = value || undefined;
    return true;
  }

  function syncQuoteFromLocation() {
    if (isSubmitting) return;
    const params = new URLSearchParams(location.search);
    const requested = params.get('servicio');
    const selection = services.has(requested) ? requested : defaultService;
    const destinationChanged = syncRequestedDestination(selection === 'logistica' ? readRequestedDestination(params) : '');
    const deliveryChanged = syncRequestedDelivery(selection, params.get('entrega'));
    if (currentStep === 2 && (selection !== service.value || destinationChanged || deliveryChanged)) showStep(1, false);
    service.value = selection;
    updateGuidance();
  }

  function goToContactStep() {
    if (!validateDetails()) return;
    summary.textContent = formatRequestDetails(readDetails());
    setNote();
    showStep(2);
  }

  showStep(1, false);
  syncQuoteFromLocation();

  window.addEventListener('popstate', syncQuoteFromLocation);
  form.addEventListener('input', ({ target }) => {
    if (target === destinationField) autofilledDestination = undefined;
    if (target === deliveryField) autofilledDelivery = undefined;
    if (target === messageField || target === productLink) {
      setDetailValidity();
    } else if (target.validity?.customError) {
      target.setCustomValidity('');
    }
  });
  service.addEventListener('change', () => {
    if (service.value !== 'logistica') syncRequestedDestination('');
    syncRequestedDelivery(service.value);
    updateGuidance();
  });
  nextButton.addEventListener('click', goToContactStep);
  backButton.addEventListener('click', () => {
    setNote();
    showStep(1);
  });

  detailsStep.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.isComposing && event.target instanceof HTMLInputElement) {
      event.preventDefault();
      goToContactStep();
    }
  });

  document.querySelectorAll('a[data-service]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const requested = link.dataset.service;
      if (!services.has(requested) || event.defaultPrevented || event.button !== 0 ||
          event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
          (link.target && link.target !== '_self') || link.hasAttribute('download')) return;

      event.preventDefault();
      if (isSubmitting) return;

      const url = new URL(location.href);
      url.searchParams.set('servicio', requested);
      const destination = requested === 'logistica'
        ? readRequestedDestination(new URL(link.href, location.href).searchParams)
        : '';
      if (destination) url.searchParams.set('destino', destination);
      else url.searchParams.delete('destino');
      const delivery = new URL(link.href ?? '', location.href).searchParams.get('entrega');
      if ((requested === 'logistica' || requested === 'embarque') && deliveryTypes.has(delivery)) {
        url.searchParams.set('entrega', delivery);
      } else {
        url.searchParams.delete('entrega');
      }
      url.hash = 'contacto';
      if (url.href !== location.href) history.pushState(null, '', url);
      setNote();
      showStep(1, false);
      syncQuoteFromLocation();
      detailsTitle.focus({ preventScroll: true });
      contactSection?.scrollIntoView();
    });
  });

  function trackQuoteConversion() {
    try {
      if (typeof window.lintrk === 'function') window.lintrk('track', { conversion_id: 32733514 });
    } catch (error) {
      console.warn('No se pudo registrar la conversión de LinkedIn:', error);
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    if (currentStep === 1) {
      goToContactStep();
      return;
    }
    if (!validateStep(contactStep)) return;

    const data = new FormData(form);
    const payload = {
      name: String(data.get('name') ?? '').trim(),
      email: String(data.get('email') ?? '').trim(),
      company: String(data.get('company') ?? '').trim(),
      message: formatRequestDetails(readDetails())
    };

    isSubmitting = true;
    const formControls = [...form.querySelectorAll('input, select, textarea, button')]
      .filter((control) => !control.disabled);
    formControls.forEach((control) => { control.disabled = true; });
    setNote('pending', 'Enviando solicitud…');

    try {
      const response = await fetch('https://n8n.almalogix.com/webhook/ervi-mail-contacto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);
    } catch (error) {
      console.error('Error al enviar el formulario:', error);
      setNote('error', 'No pudimos enviar su solicitud. Sus datos siguen en el formulario. Inténtelo de nuevo.');
      return;
    } finally {
      isSubmitting = false;
      formControls.forEach((control) => { control.disabled = false; });
    }

    trackQuoteConversion();
    form.reset();
    autofilledDestination = undefined;
    autofilledDelivery = undefined;
    showStep(1, false);
    syncQuoteFromLocation();
    setNote('success', 'Recibimos su solicitud. Nuestro equipo comercial le responderá por correo electrónico.');
    formNote.tabIndex = -1;
    formNote.focus();
  });
})();
