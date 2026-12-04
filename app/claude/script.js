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
  const copyButton = form.querySelector('[data-copy-summary]');
  const newButton = form.querySelector('[data-quote-new]');
  const stepLabel = document.getElementById('quoteStepLabel');
  const detailsTitle = document.getElementById('quoteStep1Title');
  const contactTitle = document.getElementById('quoteStep2Title');
  const contactFields = document.getElementById('quoteContactFields');
  const confirmation = document.getElementById('quoteConfirmation');
  const service = document.getElementById('service');
  const messageField = document.getElementById('message');
  const productLink = document.getElementById('productLink');
  const destinationField = document.getElementById('destination');
  const quantityField = document.getElementById('quantity');
  const routeDetails = document.getElementById('quoteRouteDetails');
  const readyDateField = document.getElementById('readyDate');
  const cargoStateField = document.getElementById('cargoState');
  const deliveryGroup = document.getElementById('deliveryField');
  const deliveryField = document.getElementById('delivery');
  const accessField = document.getElementById('access');
  const formNote = document.getElementById('formNote');
  const summary = document.getElementById('quoteSummary');
  const copyStatus = document.getElementById('quoteCopyStatus');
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
  const reviewTitle = contactTitle.textContent;
  const volumeFormatter = new Intl.NumberFormat('es-CO', {
    maximumFractionDigits: 6,
    useGrouping: false
  });
  const confirmationStep = 3;
  let currentStep = 1;
  let isSubmitting = false;
  let autofilledFields = new WeakMap();

  // Validate the active step so the browser never tries to focus a hidden field.
  form.noValidate = true;

  function setNote(state = '', message = '') {
    formNote.dataset.state = state;
    formNote.textContent = message;
  }

  function showStep(number, focus = true) {
    currentStep = number;
    const confirmed = number === confirmationStep;
    detailsStep.hidden = number !== 1;
    contactStep.hidden = number === 1;
    stepLabel.hidden = confirmed;
    stepLabel.textContent = confirmed ? '' : `Paso ${number} de 2`;
    contactTitle.textContent = confirmed ? 'Solicitud enviada' : reviewTitle;
    contactFields.hidden = confirmed;
    contactFields.disabled = confirmed;
    confirmation.hidden = !confirmed;
    newButton.hidden = !confirmed;
    if (focus) (number === 1 ? detailsTitle : contactTitle).focus();
  }

  function readDetails() {
    const data = new FormData(form);
    return {
      serviceLabel: services.get(service.value)?.label,
      origin: String(data.get('origin') ?? '').trim(),
      destination: String(data.get('destination') ?? '').trim(),
      readyDate: readyDateField ? data.get('readyDate') : '',
      cargoState: cargoStateField ? data.get('cargoState') : '',
      delivery: deliveryTypes.get(deliveryField?.disabled ? '' : deliveryField?.value),
      access: String(data.get('access') ?? '').trim(),
      quantity: String(data.get('quantity') ?? '').trim(),
      productLink: String(data.get('productLink') ?? '').trim(),
      message: String(data.get('message') ?? '').trim()
    };
  }

  function formatRequestDetails(details) {
    const { serviceLabel, origin, destination, readyDate, cargoState, delivery, access, quantity, productLink, message } = details;
    return [
      serviceLabel && `Servicio solicitado: ${serviceLabel}`,
      origin && `Ciudad de recogida: ${origin}`,
      destination && `Destino: ${destination}`,
      readyDate && `Fecha estimada de disponibilidad: ${readyDate}`,
      cargoState && `Estado de la carga: ${cargoState}`,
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
    for (const [field, selection] of [[readyDateField, 'embarque'], [cargoStateField, 'logistica']]) {
      if (!field) continue;
      field.disabled = service.value !== selection;
      field.parentElement.hidden = field.disabled;
    }
    const hasRouteData = [destinationField, quantityField, deliveryField]
      .some((field) => field && !field.disabled && field.value.trim());
    if (routeDetails && hasRouteData) {
      routeDetails.open = true;
    }
  }

  function readRequestedDestination(params) {
    const value = (params.get('destino') ?? '').trim();
    const maxLength = destinationField.maxLength;
    return maxLength >= 0 ? value.slice(0, maxLength).trimEnd() : value;
  }

  function readRequestedVolume(params) {
    const volume = params.get('volumen') ?? '';
    return /^(?:0|[1-9]\d{0,5})(?:\.\d{1,6})?$/.test(volume) && Number(volume) > 0 ? volume : '';
  }

  function syncPrefill(field, value) {
    const current = field.value;
    const wasAutofilled = current === autofilledFields.get(field);
    if (!wasAutofilled) autofilledFields.delete(field);
    if (current === value || (!wasAutofilled && (!value || current.trim()))) return false;
    field.value = value;
    if (value) autofilledFields.set(field, value);
    else autofilledFields.delete(field);
    return true;
  }

  function syncRequestedDelivery(selection, requested = '') {
    if (!deliveryField || !deliveryGroup) return false;
    const applicable = selection === 'embarque' || selection === 'logistica';
    deliveryGroup.hidden = !applicable;
    deliveryField.disabled = !applicable;
    if (accessField) accessField.disabled = !applicable;
    return syncPrefill(deliveryField, applicable && deliveryTypes.has(requested) ? requested : '');
  }

  function syncQuoteFromLocation() {
    if (isSubmitting) return;
    const params = new URLSearchParams(location.search);
    const requested = params.get('servicio');
    const selection = services.has(requested) ? requested : defaultService;
    const destinationChanged = syncPrefill(destinationField, selection === 'logistica' ? readRequestedDestination(params) : '');
    const deliveryChanged = syncRequestedDelivery(selection, params.get('entrega'));
    const volume = selection === 'embarque' ? readRequestedVolume(params) : '';
    const quantityChanged = syncPrefill(quantityField, volume ? `${volumeFormatter.format(Number(volume))} m³` : '');
    if (currentStep === confirmationStep || (currentStep === 2 && (selection !== service.value || destinationChanged || deliveryChanged || quantityChanged))) {
      showStep(1, false);
    }
    service.value = selection;
    updateGuidance();
  }

  function goToContactStep() {
    if (!validateDetails()) return;
    summary.textContent = formatRequestDetails(readDetails());
    if (copyStatus) copyStatus.textContent = '';
    setNote();
    showStep(2);
  }

  showStep(1, false);
  syncQuoteFromLocation();

  window.addEventListener('popstate', syncQuoteFromLocation);
  routeDetails?.addEventListener('invalid', () => { routeDetails.open = true; }, true);
  form.addEventListener('input', ({ target }) => {
    autofilledFields.delete(target);
    if (target === messageField || target === productLink) {
      setDetailValidity();
    } else if (target.validity?.customError) {
      target.setCustomValidity('');
    }
  });
  service.addEventListener('change', () => {
    if (service.value !== 'logistica') syncPrefill(destinationField, '');
    if (service.value !== 'embarque') syncPrefill(quantityField, '');
    syncRequestedDelivery(service.value);
    updateGuidance();
  });
  nextButton.addEventListener('click', goToContactStep);
  backButton.addEventListener('click', () => {
    setNote();
    showStep(1);
  });
  newButton.addEventListener('click', () => {
    const url = new URL(location.href);
    for (const key of ['servicio', 'destino', 'entrega', 'volumen']) url.searchParams.delete(key);
    if (url.href !== location.href) history.replaceState(history.state, '', url);
    summary.textContent = '';
    if (copyStatus) copyStatus.textContent = '';
    if (routeDetails) routeDetails.open = false;
    showStep(1);
    syncQuoteFromLocation();
  });
  copyButton?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(summary.textContent);
      copyStatus.textContent = 'Resumen copiado.';
    } catch {
      copyStatus.textContent = 'Seleccione el texto del resumen para copiarlo manualmente.';
    }
  });

  detailsStep.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.isComposing &&
        event.target instanceof HTMLInputElement && event.target.type !== 'date') {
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
      const routeParams = new URL(link.href ?? '', location.href).searchParams;
      url.searchParams.set('servicio', requested);
      const destination = requested === 'logistica' ? readRequestedDestination(routeParams) : '';
      if (destination) url.searchParams.set('destino', destination);
      else url.searchParams.delete('destino');
      const volume = requested === 'embarque' ? readRequestedVolume(routeParams) : '';
      if (volume) url.searchParams.set('volumen', volume);
      else url.searchParams.delete('volumen');
      const delivery = routeParams.get('entrega');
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
    if (isSubmitting || currentStep === confirmationStep) return;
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
    summary.textContent = payload.message;
    if (copyStatus) copyStatus.textContent = '';
    form.reset();
    autofilledFields = new WeakMap();
    setNote();
    showStep(confirmationStep);
  });
})();
