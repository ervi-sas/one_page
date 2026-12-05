(() => {
  'use strict';

  const quote = document.getElementById('contactForm');
  if (!quote || typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal ||
      document.getElementById('ervi-assistant')) return;

  const services = {
    importacion: {
      label: 'Importación completa', route: true,
      intro: 'ERVI coordina la búsqueda y verificación de fabricantes en China, el embarque y la entrega en Colombia según el alcance de su operación.',
      prompt: '¿Qué producto quiere importar?',
    },
    busqueda: {
      label: 'Búsqueda de fabricante', route: false,
      intro: 'Para buscar un fabricante, ERVI parte de las especificaciones del producto y la cantidad por referencia.',
      prompt: '¿Qué producto necesita fabricar?',
    },
    inspeccion: {
      label: 'Inspección en China', route: false,
      intro: 'Puede solicitar una auditoría de fábrica, una revisión de muestra, una inspección de lote o una supervisión de carga.',
      prompt: '¿Qué producto o lote necesita revisar?',
    },
    embarque: {
      label: 'Embarque internacional', route: true,
      intro: 'Para revisar un embarque desde China, ERVI necesita conocer la mercancía y el destino.',
      prompt: '¿Qué mercancía necesita embarcar?',
    },
    logistica: {
      label: 'Entrega en Colombia', route: true,
      intro: 'ERVI revisa la entrega en Colombia según la carga, el municipio y el estado de la operación.',
      prompt: '¿Qué mercancía necesita entregar?',
    },
  };

  function node(tag, className = '', text = '') {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function button(text, onClick, className = 'ervi-assistant__choice') {
    const element = node('button', className, text);
    element.type = 'button';
    element.addEventListener('click', onClick);
    return element;
  }

  function addChatIcon(element) {
    const namespace = 'http://www.w3.org/2000/svg';
    const icon = document.createElementNS(namespace, 'svg');
    const path = document.createElementNS(namespace, 'path');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', 'M4 5h16v12h-9l-5 4v-4H4z M8 9h8 M8 13h5');
    icon.append(path);
    element.prepend(icon);
  }

  const dialog = node('dialog', 'ervi-assistant');
  dialog.id = 'ervi-assistant';
  dialog.setAttribute('aria-labelledby', 'ervi-assistant-title');
  const title = node('h2', '', 'Asistente ERVI');
  title.id = 'ervi-assistant-title';
  title.tabIndex = -1;
  addChatIcon(title);
  const closeButton = button('×', () => dialog.close(), 'ervi-assistant__close');
  closeButton.setAttribute('aria-label', 'Cerrar asistente');
  const header = node('header', 'ervi-assistant__header');
  header.append(title, closeButton);

  const log = node('div', 'ervi-assistant__log');
  log.setAttribute('role', 'log');
  log.setAttribute('aria-label', 'Conversación con el asistente');
  const actions = node('div', 'ervi-assistant__actions');
  const composer = node('form', 'ervi-assistant__composer');
  const label = node('label', 'ervi-assistant__input-label', 'Su mensaje');
  label.htmlFor = 'ervi-assistant-message';
  const input = node('input');
  input.id = label.htmlFor;
  input.type = 'text';
  input.maxLength = 400;
  input.autocomplete = 'off';
  input.enterKeyHint = 'send';
  input.setAttribute('aria-describedby', 'ervi-assistant-privacy');
  const send = node('button', 'ervi-assistant__primary', 'Enviar');
  send.type = 'submit';
  const privacy = node('p', 'ervi-assistant__privacy', 'Escriba solo datos de la operación. Sus datos de contacto se completan en el cotizador.');
  privacy.id = 'ervi-assistant-privacy';
  composer.append(label, input, send, privacy);
  const footer = node('div', 'ervi-assistant__footer');
  footer.append(actions, composer);
  dialog.append(header, log, footer);

  const launcher = button('Asistente ERVI', open, 'ervi-assistant-launcher');
  launcher.setAttribute('aria-haspopup', 'dialog');
  launcher.setAttribute('aria-controls', dialog.id);
  addChatIcon(launcher);
  document.body.append(launcher, dialog);

  let step = 'intent';
  let service = '';
  let description = '';
  let origin = '';
  let destination = '';
  let leavingForQuote = false;

  function open() {
    if (dialog.open) return;
    dialog.showModal();
    title.focus();
    scrollLog();
  }

  dialog.addEventListener('close', () => {
    if (!leavingForQuote) launcher.focus({ preventScroll: true });
    leavingForQuote = false;
  });

  function scrollLog() {
    log.scrollTop = log.scrollHeight;
  }

  function message(text, side = 'assistant') {
    const item = node('p', 'ervi-assistant__message', text);
    item.dataset.from = side;
    log.append(item);
    if (log.childElementCount > 30) log.firstElementChild.remove();
    scrollLog();
  }

  function show(next, options, placeholder = '', focus = true) {
    step = next;
    actions.replaceChildren(...options.map(([caption, action, style]) => button(caption, action, style)));
    input.value = '';
    input.placeholder = placeholder;
    composer.hidden = !placeholder;
    if (!focus) return;
    if (composer.hidden) actions.firstElementChild?.focus();
    else input.focus();
  }

  function topics(first = false) {
    service = '';
    description = '';
    origin = '';
    destination = '';
    message(first ? 'Hola. ¿En qué podemos ayudarle?' : 'Seleccione un tema o cuéntenos qué necesita.');
    show('intent', [
      ['Cotizar de China a Colombia', () => begin('importacion')],
      ['Proveedor o inspección', supplierTopics],
      ['Embarque o entrega', routeTopics],
      ['Hablar con el equipo', () => team(false)],
    ], 'Ej. Quiero importar sillas a Medellín', !first);
  }

  function supplierTopics() {
    message('¿Necesita encontrar un fabricante o revisar un proveedor, una muestra o un lote?');
    show('intent', [
      ['Buscar fabricante', () => begin('busqueda')],
      ['Solicitar inspección', () => begin('inspeccion')],
      ['Ver otros temas', () => topics()],
    ], 'Cuéntenos qué necesita revisar');
  }

  function routeTopics() {
    message('¿Necesita embarcar desde China o coordinar la entrega en Colombia?');
    show('intent', [
      ['Cotizar embarque', () => begin('embarque')],
      ['Coordinar entrega', () => begin('logistica')],
      ['Ver otros temas', () => topics()],
    ], 'Cuéntenos qué necesita transportar');
  }

  function team(tracking) {
    message(tracking
      ? 'El equipo comercial puede revisar su embarque. Tenga a mano la referencia y compártala por el canal que elija.'
      : 'Puede comunicarse con el equipo comercial de ERVI por correo o teléfono.');
    show('team', [['Ver otros temas', () => topics()]]);
    const links = [...document.querySelectorAll('#contacto address a[href^="mailto:"], #contacto address a[href^="tel:"]')];
    actions.prepend(...links.map((original) => {
      const link = node('a', 'ervi-assistant__choice', original.textContent.trim());
      link.href = original.href;
      return link;
    }));
    actions.firstElementChild?.focus();
  }

  function begin(selection, { cargo = '', city = '', from = '' } = {}) {
    service = selection;
    const selected = services[service];
    description = cargo;
    origin = selected.route ? from : '';
    destination = selected.route ? city : '';
    message(selected.intro);
    if (description) nextAfterCargo();
    else {
      message(selected.prompt);
      show('cargo', [
        ['Continuar en el cotizador', transfer],
        ['Cambiar tema', () => topics()],
      ], 'Ej. 25 cajas de repuestos');
    }
  }

  function nextAfterCargo() {
    if (services[service].route && !destination) {
      message('¿En qué ciudad o municipio necesita recibir la mercancía?');
      show('destination', [
        ['Aún no lo sé', review],
        ['Cambiar tema', () => topics()],
      ], 'Ej. Medellín, Antioquia');
      return;
    }
    review();
  }

  function review() {
    message(`${services[service].label}${description ? ` · ${description}` : ''}${origin ? ` · Origen en ${origin}` : ''}${destination ? ` · Entrega en ${destination}` : ''}. Puede revisar esta información en el cotizador y completar lo que falte.`);
    show('review', [
      ['Revisar en el cotizador', transfer, 'ervi-assistant__primary'],
      ['Cambiar datos', () => begin(service)],
    ]);
  }

  function transfer() {
    leavingForQuote = true;
    dialog.close();
    const unhandled = quote.dispatchEvent(new CustomEvent('ervi:quote-assistant', {
      cancelable: true, detail: { service, description, origin, destination },
    }));
    if (unhandled) {
      location.hash = 'contacto';
      const heading = document.getElementById('contact-title');
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    }
  }

  function normalized(text) {
    return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function intent(text) {
    if (/\b(rastre\w*|seguimiento|estado de mi|donde (?:esta|va) mi)\b/.test(text)) return 'tracking';
    if (/\b(whats?app|correo|telefono|llamar|hablar con|contactar (?:al|con)|equipo comercial)\b/.test(text)) return 'team';
    if (/\b(inspecc\w*|auditor\w*|verific\w*|revis\w* (?:una? )?(?:fabrica|muestra|lote|proveedor))\b/.test(text)) return 'inspeccion';
    if (/\b(busqu\w*|busc\w*|encontr\w*|fabric\w*)\b.*\b(proveedor\w*|fabricante\w*)\b/.test(text)) return 'busqueda';
    if (/\b(ultima milla|logistic\w*|nacionalizad\w*|entreg\w* (?:en|a)|distribuc\w*)\b/.test(text)) return 'logistica';
    if (/\b(flete\w*|embarq\w*|embarcar|maritim\w*|aere\w*|transporte internacional)\b/.test(text)) return 'embarque';
    if (/\b(import\w*|cotiz\w*|china)\b/.test(text)) return 'importacion';
    if (/\b(proveedor\w*|fabricante\w*)\b/.test(text)) return 'supplier';
    return '';
  }

  function operation(text) {
    const route = text.match(/\b(?:(?:desde|de)\s+([^,.!?;\n]+?)\s+a|hacia|hasta|con destino a|destino:?|para entrega en|entrega en)\s+([^.!?;\n]+)/iu);
    const direct = route ? null : text.match(/\s+a\s+([A-ZÁÉÍÓÚÑ]\p{L}*(?:[ ,]+\p{L}+){0,3})[.!?]?$/u);
    const city = (route?.[2] || direct?.[1] || '').split(/\s+y\s+(?:quiero|necesito|tengo|quisiera|me gustar)/iu)[0].trim().slice(0, 140);
    const routeOrigin = route?.[1]?.trim() ?? '';
    const from = /^[\p{L}\s'’.-]{2,70}$/u.test(routeOrigin) && !/\b(?:de|desde)\b/i.test(routeOrigin) ? routeOrigin : '';
    const cargoText = (route || direct) ? text.slice(0, (route || direct).index).trim() : text;
    const cargo = cargoText.match(/\b(?:(?:[\d.,]+\s+\p{L})|(?:importar|embarcar|entregar|inspeccionar|fabricante de|proveedor de)\s+(?:una?\s+)?(?:[\d.,]+\s+)?\p{L})[^.!?;\n]*/iu)?.[0]
      .replace(/^(?:importar|embarcar|entregar|inspeccionar|fabricante de|proveedor de)\s+/iu, '').trim() ?? '';
    const generic = /^(?:(?:el|la|una?)\s+)?(?:carga|mercancia|productos?|cotizacion|importacion|embarque|desde china|de china)$/u;
    return { cargo: generic.test(normalized(cargo)) ? '' : cargo && routeOrigin && !from ? text : cargo, city, from };
  }

  function privateDetails(text) {
    return /\b[^\s@]+@[^\s@]+\b|(?:\+?\d[\s().-]*){9,}|\b(?:c[eé]dula|pasaporte|mi nombre es|datos bancarios)\b|https?:\/\//iu.test(text);
  }

  composer.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    const clean = normalized(text);
    const topic = intent(clean);
    if (topic === 'tracking' || topic === 'team') {
      team(topic === 'tracking');
      return;
    }
    if (privateDetails(text)) {
      input.value = '';
      message('Describa el producto o la ruta sin incluir datos personales, números de contacto ni enlaces. Puede añadirlos en el cotizador cuando corresponda.');
      return;
    }
    message(text, 'visitor');
    const unknown = /^(?:no (?:lo )?se|aun no(?: lo se)?|por definir)[.!]?$/u.test(clean);
    if (step === 'cargo') {
      if (unknown) {
        message(services[service].prompt);
        input.value = '';
        return;
      }
      const details = operation(text);
      description = details.cargo || text;
      if (services[service].route) {
        if (details.city) destination = details.city;
        if (details.from) origin = details.from;
      }
      nextAfterCargo();
    } else if (step === 'destination') {
      destination = unknown ? '' : (operation(text).city || text).slice(0, 140);
      review();
    } else if (topic === 'supplier') {
      supplierTopics();
    } else if (topic) {
      begin(topic, operation(text));
    } else {
      message('Para orientarle, seleccione el tema más cercano a su consulta.');
      input.value = '';
    }
  });

  topics(true);
  if (new URLSearchParams(location.search).get('chat') === '1') open();
})();
