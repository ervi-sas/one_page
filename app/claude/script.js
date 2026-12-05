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
    burger.hidden = false;
    burger.addEventListener('click', () => setMenuOpen(mobileNav.hidden));
    document.querySelectorAll('#navMobile a, .header-inner .brand, .header-cta').forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });
    const header = burger.closest('header');
    header.addEventListener('focusout', ({ relatedTarget }) => {
      if (relatedTarget && !header.contains(relatedTarget)) setMenuOpen(false);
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
  const inspectionDetails = document.getElementById('quoteInspectionDetails');
  const inspectionTypeField = document.getElementById('inspectionType');
  const messageField = document.getElementById('message');
  const productLink = document.getElementById('productLink');
  const destinationField = document.getElementById('destination');
  const quantityField = document.getElementById('quantity');
  const weightField = document.getElementById('weight');
  const volumeField = document.getElementById('volume');
  const cargoMeasures = document.getElementById('quoteCargoMeasures');
  const shipmentScope = document.getElementById('quoteShipmentScope');
  const routeDetails = document.getElementById('quoteRouteDetails');
  const readyDateField = document.getElementById('readyDate');
  const tradeTermField = document.getElementById('tradeTerm');
  const cargoStateField = document.getElementById('cargoState');
  const deliveryGroup = document.getElementById('deliveryField');
  const deliveryField = document.getElementById('delivery');
  const formNote = document.getElementById('formNote');
  const failureHelp = document.getElementById('quoteFailureHelp');
  const summary = document.getElementById('quoteSummary');
  const copyStatus = document.getElementById('quoteCopyStatus');
  const messageLabel = document.getElementById('quoteMessageLabel');
  const messageHint = document.getElementById('messageHint');
  const routeTitle = document.getElementById('quoteRouteTitle');
  const routeHint = document.getElementById('quoteRouteHint');
  const fieldError = document.getElementById('quoteFieldError');

  const services = new Map([
    ['importacion', {
      label: 'Importación completa de China a Colombia',
      prompt: '¿Qué quiere importar?',
      hint: 'Indique el producto, qué cantidad necesita y si ya tiene proveedor en China.',
      routeTitle: 'Origen, embarque y destino',
      routeHint: 'Indique hasta dónde necesita que coordinemos la operación y la fecha objetivo, si la conoce.'
    }],
    ['asesoria', {
      label: 'Asesoría de importación',
      prompt: '¿Qué necesita confirmar antes de comprar?',
      hint: 'Indique el producto y la decisión en la que necesita ayuda, como requisitos de importación, costos o tiempos.'
    }],
    ['busqueda', {
      label: 'Búsqueda de fabricante',
      prompt: '¿Qué necesita que fabrique el proveedor?',
      hint: 'Incluya el uso, las especificaciones y la cantidad por referencia. Indique si necesita una muestra o personalización.'
    }],
    ['inspeccion', {
      label: 'Verificación de proveedor, muestra o lote',
      prompt: '¿Qué necesita comprobar?',
      hint: 'Indique el producto, el estado del pedido y el criterio de revisión que le interesa, como una medida, el empaque o la capacidad de la fábrica.'
    }],
    ['embarque', {
      label: 'Embarque internacional',
      prompt: '¿Qué carga necesita embarcar?',
      hint: 'Describa el producto y su empaque. Mencione si la carga requiere un manejo especial.',
      routeTitle: 'Ruta y condiciones de embarque',
      routeHint: 'Indique los puntos de recogida y entrega, las medidas de la carga y las fechas que ya conozca.'
    }],
    ['logistica', {
      label: 'Logística de importaciones y última milla',
      prompt: '¿Qué mercancía necesita entregar?',
      hint: 'Describa la carga y cualquier manejo que necesite antes de entregarla, como almacenamiento o preparación de pedidos.',
      routeTitle: 'Municipio, carga y recepción',
      routeHint: 'Indique el municipio, el tipo de entrega y las condiciones de recepción. Revisaremos la cobertura de esa operación.'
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
  const defaultMessageLabel = messageLabel.textContent;
  const defaultHint = messageHint.textContent;
  const defaultRouteTitle = routeTitle.textContent;
  const defaultRouteHint = routeHint.textContent;
  const reviewTitle = contactTitle.textContent;
  const measureFormatter = new Intl.NumberFormat('es-CO', { maximumSignificantDigits: 15 });
  const dateFormatter = new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: 'UTC' });
  const confirmationStep = 3;
  let currentStep = 1;
  let isSubmitting = false;
  let summaryText = '';
  let autofilledFields = new WeakMap();
  let invalidField;
  let originalDescription;

  // Validate the active step so the browser never tries to focus a hidden field.
  form.noValidate = true;

  function setNote(state = '', message = '') {
    formNote.dataset.state = state;
    formNote.textContent = message;
    failureHelp.hidden = state !== 'error';
  }

  function showStep(number, focus = true) {
    clearFieldError();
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
      inspectionType: data.get('inspectionType'),
      factoryCity: String(data.get('factoryCity') ?? '').trim(),
      origin: String(data.get('origin') ?? '').trim(),
      destination: String(data.get('destination') ?? '').trim(),
      readyDate: readyDateField ? data.get('readyDate') : '',
      cargoState: cargoStateField ? data.get('cargoState') : '',
      delivery: deliveryTypes.get(data.get('delivery')),
      access: String(data.get('access') ?? '').trim(),
      deliveryDate: data.get('deliveryDate'),
      quantity: String(data.get('quantity') ?? '').trim(),
      weight: data.get('weight'),
      volume: data.get('volume'),
      transportMode: data.get('transportMode'),
      pickup: data.get('pickup'),
      customs: data.get('customs'),
      tradeTerm: String(data.get('tradeTerm') ?? '').trim(),
      productLink: String(data.get('productLink') ?? '').trim(),
      message: String(data.get('message') ?? '').trim()
    };
  }

  function getRequestRows(details) {
    const { serviceLabel, inspectionType, factoryCity, origin, destination, readyDate, cargoState, delivery, access,
      deliveryDate, quantity, weight, volume, transportMode, pickup, customs, tradeTerm, productLink, message } = details;
    return [
      ['Servicio solicitado', serviceLabel],
      ['Tipo de revisión', inspectionType],
      ['Ciudad de la fábrica', factoryCity],
      ['Ciudad de recogida', origin],
      ['Destino', destination],
      ['Preferencia de transporte', transportMode],
      ['Recogida en origen', pickup],
      ['Aduana', customs],
      ['Condición de entrega acordada (Incoterm)', tradeTerm],
      ['Fecha estimada de disponibilidad', readyDate, describeDate(readyDate)],
      ['Estado de la carga', cargoState],
      ['Punto de entrega', delivery],
      ['Requisitos de entrega', access],
      ['Fecha objetivo de entrega', deliveryDate, describeDate(deliveryDate)],
      ['Bultos o unidades', quantity],
      ['Peso bruto', weight && `${measureFormatter.format(Number(weight))} kg`],
      ['Volumen', volume && `${measureFormatter.format(Number(volume))} m³`],
      ['Enlace del producto', productLink],
      ['', message]
    ].filter(([, value]) => value);
  }

  function describeDate(value) {
    if (!value) return '';
    const date = new Date(`${value}T00:00:00Z`);
    return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date);
  }

  function renderSummary(rows) {
    summaryText = rows.map(([label, value]) => label ? `${label}: ${value}` : value).join('\n');
    summary.replaceChildren(...rows.map(([label, value, displayValue]) => {
      const row = document.createElement('div');
      const term = document.createElement('dt');
      const description = document.createElement('dd');
      term.textContent = label || 'Descripción de la operación';
      description.textContent = displayValue ?? value;
      if (!label) row.className = 'quote-summary-message';
      row.append(term, description);
      return row;
    }));
    if (copyStatus) copyStatus.textContent = '';
  }

  function clearFieldError() {
    if (!invalidField) return;
    invalidField.removeAttribute('aria-invalid');
    if (originalDescription) invalidField.setAttribute('aria-describedby', originalDescription);
    else invalidField.removeAttribute('aria-describedby');
    fieldError.hidden = true;
    invalidField = undefined;
  }

  function validateStep(step) {
    clearFieldError();
    for (const field of step.querySelectorAll('input, select, textarea')) {
      if (field.required && field.value && !field.value.trim()) {
        field.setCustomValidity('Complete este campo.');
      }
      if (field.checkValidity()) continue;
      invalidField = field;
      originalDescription = field.getAttribute('aria-describedby');
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', [originalDescription, fieldError.id].filter(Boolean).join(' '));
      fieldError.textContent = field.validationMessage;
      field.insertAdjacentElement('afterend', fieldError);
      fieldError.hidden = false;
      field.focus();
      return false;
    }
    return true;
  }

  function setDetailValidity(message = '') {
    messageField.setCustomValidity(message);
    productLink.setCustomValidity(message);
  }

  function updateDetailValidity() {
    const description = messageField.value.trim();
    const link = productLink.value.trim();
    const missingDetails = !description && !link;
    setDetailValidity(missingDetails ? 'Describa el producto o añada un enlace.' : '');

    if (link && !/^https?:\/\//i.test(link)) {
      productLink.setCustomValidity('Introduzca un enlace que empiece por http:// o https://.');
    }
  }

  function updateMeasureValidity(field) {
    field.setCustomValidity(field.value && Number(field.value) <= 0 ? 'Ingrese un valor mayor que cero.' : '');
  }

  function isShipment(selection) {
    return selection === 'importacion' || selection === 'embarque';
  }

  function updateGuidance() {
    const guidance = services.get(service.value);
    messageLabel.textContent = guidance?.prompt ?? defaultMessageLabel;
    messageHint.textContent = guidance?.hint ?? defaultHint;
    routeTitle.textContent = guidance?.routeTitle ?? defaultRouteTitle;
    routeHint.textContent = guidance?.routeHint ?? defaultRouteHint;
    const shipment = isShipment(service.value);
    const logistics = service.value === 'logistica';
    for (const [field, applicable] of [[readyDateField, shipment], [cargoStateField, logistics]]) {
      if (!field) continue;
      field.disabled = !applicable;
      field.parentElement.hidden = field.disabled;
    }
    for (const [group, applicable] of [
      [inspectionDetails, service.value === 'inspeccion'],
      [cargoMeasures, shipment || logistics],
      [shipmentScope, shipment]
    ]) {
      group.hidden = !applicable;
      group.querySelectorAll('input, select').forEach((field) => { field.disabled = !applicable; });
    }
    const hasRouteData = [destinationField, quantityField, weightField, volumeField, deliveryField, tradeTermField]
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

  function readRequestedBoxes(params) {
    const raw = params.get('cajas') ?? '';
    const count = Number(raw);
    return /^[1-9]\d{0,15}$/.test(raw) && Number.isSafeInteger(count) ? count : 0;
  }

  function syncPrefill(field, value) {
    const current = field.value;
    const previous = autofilledFields.get(field);
    if (previous === null) return false;
    const wasAutofilled = current === previous;
    if (!wasAutofilled) autofilledFields.delete(field);
    if (current === value || (!wasAutofilled && (!value || current.trim()))) return false;
    field.value = value;
    if (value) autofilledFields.set(field, value);
    else autofilledFields.delete(field);
    return true;
  }

  function syncRequestedDelivery(selection, requested = '') {
    if (!deliveryField || !deliveryGroup) return false;
    const applicable = isShipment(selection) || selection === 'logistica';
    deliveryGroup.hidden = !applicable;
    deliveryGroup.querySelectorAll('input, select').forEach((field) => { field.disabled = !applicable; });
    return syncPrefill(deliveryField, applicable && deliveryTypes.has(requested) ? requested : '');
  }

  function syncRequestedInspection(selection, requested) {
    const option = selection === 'inspeccion' && [...inspectionTypeField.options]
      .find(item => item.dataset.inspection === requested);
    return syncPrefill(inspectionTypeField, option?.value ?? '');
  }

  function syncQuoteFromLocation() {
    if (isSubmitting) return;
    const params = new URLSearchParams(location.search);
    const requested = params.get('servicio');
    const selection = services.has(requested) ? requested : defaultService;
    const destinationChanged = syncPrefill(destinationField, selection === 'logistica' ? readRequestedDestination(params) : '');
    const deliveryChanged = syncRequestedDelivery(selection, params.get('entrega'));
    const inspectionChanged = syncRequestedInspection(selection, params.get('revision-inspeccion'));
    const volume = readRequestedVolume(params);
    const volumeChanged = volume ? syncPrefill(volumeField, volume) : false;
    const boxes = readRequestedBoxes(params);
    const quantityChanged = boxes ? syncPrefill(quantityField, boxes === 1 ? '1 caja' : `${boxes} cajas`) : false;
    const detailsChanged = selection !== service.value || destinationChanged || deliveryChanged || volumeChanged || quantityChanged || inspectionChanged;
    if (currentStep === confirmationStep || (currentStep === 2 && detailsChanged)) {
      showStep(1, false);
    }
    service.value = selection;
    updateGuidance();
  }

  function goToContactStep() {
    updateDetailValidity();
    [weightField, volumeField].forEach(updateMeasureValidity);
    if (!validateStep(detailsStep)) return;
    renderSummary(getRequestRows(readDetails()));
    setNote();
    showStep(2);
  }

  showStep(1, false);
  syncQuoteFromLocation();
  form.hidden = false;
  document.getElementById('quoteFallback').hidden = true;

  window.addEventListener('popstate', syncQuoteFromLocation);
  routeDetails?.addEventListener('invalid', () => { routeDetails.open = true; }, true);
  form.addEventListener('input', ({ target }) => {
    if (target === volumeField || target === quantityField || target === destinationField || target === deliveryField || target === inspectionTypeField) {
      autofilledFields.set(target, null);
    }
    if (target === inspectionTypeField) {
      const url = new URL(location.href);
      url.searchParams.delete('revision-inspeccion');
      if (url.href !== location.href) history.replaceState(history.state, '', url);
    }
    if (target === volumeField || target === quantityField) {
      const url = new URL(location.href);
      const parameter = target === volumeField ? 'volumen' : 'cajas';
      if (url.searchParams.has(parameter)) {
        url.searchParams.delete(parameter);
        history.replaceState(history.state, '', url);
      }
    }
    if (target === messageField || target === productLink) {
      updateDetailValidity();
    } else if (target === weightField || target === volumeField) {
      updateMeasureValidity(target);
    } else if (target.validity?.customError) {
      target.setCustomValidity(target.required && !target.value.trim() ? 'Complete este campo.' : '');
    }
    if (invalidField && (target === invalidField || target === messageField || target === productLink)) {
      if (invalidField.validity.valid) clearFieldError();
      else fieldError.textContent = invalidField.validationMessage;
    }
  });
  service.addEventListener('change', () => {
    if (service.value !== 'logistica') syncPrefill(destinationField, '');
    syncRequestedDelivery(service.value);
    syncRequestedInspection(service.value, null);
    updateGuidance();
    if (invalidField?.disabled) clearFieldError();
    const url = new URL(location.href);
    if (service.value === defaultService) url.searchParams.delete('servicio');
    else url.searchParams.set('servicio', service.value);
    if (service.value !== 'logistica') url.searchParams.delete('destino');
    if (service.value !== 'inspeccion') url.searchParams.delete('revision-inspeccion');
    if (service.value !== 'logistica' && !isShipment(service.value)) url.searchParams.delete('entrega');
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  });
  nextButton.addEventListener('click', goToContactStep);
  backButton.addEventListener('click', () => {
    setNote();
    showStep(1);
  });
  newButton.addEventListener('click', () => {
    const url = new URL(location.href);
    for (const key of ['servicio', 'destino', 'entrega', 'volumen', 'cajas', 'revision-inspeccion']) url.searchParams.delete(key);
    if (url.href !== location.href) history.replaceState(history.state, '', url);
    renderSummary([]);
    if (routeDetails) routeDetails.open = false;
    showStep(1);
    syncQuoteFromLocation();
  });
  copyButton?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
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

  document.querySelectorAll('a[data-service], a[href="#contacto"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const requested = link.dataset.service;
      if ((requested && !services.has(requested)) || event.defaultPrevented || event.button !== 0 ||
          event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
          (link.target && link.target !== '_self') || link.hasAttribute('download')) return;

      event.preventDefault();
      if (isSubmitting) return;

      const url = new URL(location.href);
      url.hash = 'contacto';
      if (!requested) {
        if (url.href !== location.href) history.pushState(null, '', url);
        const title = currentStep === 1 ? detailsTitle : contactTitle;
        title.focus({ preventScroll: true });
        title.scrollIntoView({ block: 'start' });
        return;
      }

      const routeParams = new URL(link.href ?? '', location.href).searchParams;
      url.searchParams.set('servicio', requested);
      url.searchParams.delete('revision-inspeccion');
      const destination = requested === 'logistica' ? readRequestedDestination(routeParams) : '';
      if (destination) url.searchParams.set('destino', destination);
      else url.searchParams.delete('destino');
      const volume = isShipment(requested) ? readRequestedVolume(routeParams) : '';
      if (volume) url.searchParams.set('volumen', volume);
      const boxes = isShipment(requested) ? readRequestedBoxes(routeParams) : 0;
      if (boxes) url.searchParams.set('cajas', String(boxes));
      const delivery = routeParams.get('entrega');
      if ((requested === 'logistica' || isShipment(requested)) && deliveryTypes.has(delivery)) {
        url.searchParams.set('entrega', delivery);
      } else {
        url.searchParams.delete('entrega');
      }
      if (url.href !== location.href) history.pushState(null, '', url);
      setNote();
      showStep(1, false);
      syncQuoteFromLocation();
      detailsTitle.focus({ preventScroll: true });
      detailsTitle.scrollIntoView({ block: 'start' });
    });
  });

  form.addEventListener('ervi:quote-assistant', (event) => {
    if (isSubmitting || !event.detail) return;
    event.preventDefault();
    const request = event.detail;
    if (service.value === defaultService && services.has(request.service)) {
      service.value = request.service;
      syncRequestedDelivery(service.value, deliveryField?.value);
    }
    for (const [field, value] of [
      [messageField, request.description],
      [form.elements.namedItem('origin'), request.origin],
      [destinationField, request.destination],
    ]) {
      if (typeof value !== 'string' || field.value.trim()) continue;
      field.value = value.trim().slice(0, field.maxLength);
    }
    updateGuidance();
    updateDetailValidity();
    showStep(1, false);
    setNote();

    const url = new URL(location.href);
    url.hash = 'contacto';
    if (service.value !== defaultService) url.searchParams.set('servicio', service.value);
    if (url.href !== location.href) history.pushState(null, '', url);
    detailsTitle.focus({ preventScroll: true });
    detailsTitle.scrollIntoView({ block: 'start' });
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isSubmitting || currentStep === confirmationStep) return;
    if (currentStep === 1) {
      goToContactStep();
      return;
    }
    if (!validateStep(contactStep)) return;

    const data = new FormData(form);
    const requestRows = getRequestRows(readDetails());
    renderSummary(requestRows);
    const payload = {
      name: String(data.get('name') ?? '').trim(),
      email: String(data.get('email') ?? '').trim(),
      company: String(data.get('company') ?? '').trim(),
      message: summaryText + '\n\nAutorización para atender esta solicitud: aceptada (aviso 2026-12-05, ' + new Date().toISOString() + ').'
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
      if (document.activeElement === document.body) formNote.focus();
      return;
    } finally {
      isSubmitting = false;
      formControls.forEach((control) => { control.disabled = false; });
    }

    form.reset();
    updateGuidance();
    autofilledFields = new WeakMap();
    setNote();
    showStep(confirmationStep);
    window.trackErviQuoteConversion?.();
  });
})();
