(() => {
  const disclosures = document.querySelectorAll('.import-template[id]');

  function revealLinkedDisclosure() {
    for (const disclosure of disclosures) {
      if (location.hash === `#${disclosure.id}`) disclosure.open = true;
    }
  }

  revealLinkedDisclosure();
  window.addEventListener('hashchange', revealLinkedDisclosure);
  for (const copy of document.querySelectorAll('button[data-copy-template]')) {
    const template = document.getElementById(copy.dataset.copyTemplate);
    const status = copy.closest('.import-template').querySelector('[role="status"]');
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      status.textContent = '';
      try {
        await navigator.clipboard.writeText(template.value);
        status.textContent = 'Plantilla copiada.';
      } catch {
        template.focus();
        template.select();
        status.textContent = 'Texto seleccionado. Puede copiarlo desde su dispositivo.';
      }
    });
  }
})();

(() => {
  const form = document.getElementById('import-volume-form');
  if (!form) return;

  const example = document.getElementById('import-volume-example');
  const exampleToggle = document.getElementById('import-volume-example-toggle');
  const groups = form.querySelector('.import-volume__groups');
  const groupTemplate = groups.firstElementChild.cloneNode(true);
  const addGroup = form.querySelector('.import-volume__add');
  const output = form.querySelector('output');
  const transfer = form.querySelector('.import-volume__transfer');
  const quoteLink = transfer.querySelector('a');
  const quoteLabel = quoteLink.querySelector('.import-volume__transfer-label');
  const quoteHelp = transfer.querySelector('p');
  const quoteHref = quoteLink.href;
  const subtotalFormat = new Intl.NumberFormat('es-CO', { maximumSignificantDigits: 12 });
  const totalFormat = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 6 });
  const countFormat = new Intl.NumberFormat('es-CO');
  const transferFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 6, useGrouping: false });
  const minimumVolume = 0.000001;
  const maximumVolume = 999999.999999;
  let nextGroupId = 2;
  let quoteUrl;

  function syncTransfer() {
    transfer.hidden = !example.hidden || !quoteUrl;
    if (transfer.hidden) {
      quoteLink.removeAttribute('href');
      return;
    }

    quoteLink.href = quoteUrl.href;
    const prefilled = quoteUrl.searchParams.has('volumen');
    quoteLabel.textContent = prefilled ? 'Llevar total a cotización' : 'Abrir cotización de embarque';
    quoteHelp.textContent = prefilled
      ? 'Revise el volumen y la cantidad de cajas. Puede agregar el peso bruto antes de enviar.'
      : 'Ingrese el volumen mostrado en los datos de su carga y verifique la cantidad de cajas.';
  }

  function clearCalculation() {
    output.value = '';
    quoteUrl = undefined;
    syncTransfer();
    for (const subtotal of groups.querySelectorAll('.import-volume__subtotal')) {
      subtotal.hidden = true;
    }
  }

  exampleToggle.addEventListener('click', () => {
    const showExample = example.hidden;
    example.hidden = !showExample;
    form.hidden = showExample;
    exampleToggle.setAttribute('aria-expanded', String(showExample));
    exampleToggle.textContent = showExample ? 'Volver a mi carga' : 'Cargar ejemplo';
    syncTransfer();
  });

  function updateGroups() {
    Array.from(groups.children).forEach((group, index) => {
      const label = `Grupo ${index + 1}`;
      const remove = group.querySelector('.import-volume__remove');
      group.querySelector('legend').textContent = label;
      remove.setAttribute('aria-label', `Quitar grupo ${index + 1}`);
      remove.hidden = groups.childElementCount === 1;
    });
  }

  function appendGroup() {
    const group = groupTemplate.cloneNode(true);
    for (const label of group.querySelectorAll('label')) {
      const input = label.querySelector('input');
      input.id = `${input.id}-${nextGroupId}`;
      input.value = '';
      label.htmlFor = input.id;
    }
    nextGroupId += 1;
    groups.append(group);
    return group;
  }

  function editCalculation() {
    clearCalculation();
    if (history.state?.erviVolumeRows) {
      const state = { ...history.state };
      delete state.erviVolumeRows;
      history.replaceState(state, '');
    }
  }

  addGroup.addEventListener('click', () => {
    const group = appendGroup();
    updateGroups();
    editCalculation();
    group.querySelector('input').focus();
  });

  groups.addEventListener('click', (event) => {
    const remove = event.target.closest('.import-volume__remove');
    if (!remove || groups.childElementCount < 2) return;

    const group = remove.closest('fieldset');
    const neighbor = group.nextElementSibling ?? group.previousElementSibling;
    group.remove();
    updateGroups();
    editCalculation();
    neighbor.querySelector('input').focus();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!example.hidden) return;
    calculateVolume();
  });

  function calculateVolume() {
    clearCalculation();

    const rows = Array.from(groups.children, (group) => {
      const [quantity, length, width, height] = Array.from(group.querySelectorAll('input'), (input) => input.valueAsNumber);
      return {
        subtotal: group.querySelector('.import-volume__subtotal'),
        quantity,
        volume: quantity * (length / 100) * (width / 100) * (height / 100)
      };
    });
    const cubicMeters = rows.reduce((total, row) => total + row.volume, 0);
    const totalBoxes = rows.reduce((total, row) => total + row.quantity, 0);
    if (!Number.isFinite(cubicMeters) || !Number.isSafeInteger(totalBoxes) ||
        rows.some((row) => !Number.isSafeInteger(row.quantity) || row.quantity < 1 || row.volume <= 0)) {
      output.value = 'Revise las medidas y la cantidad de cajas.';
      return;
    }

    for (const { subtotal, volume } of rows) {
      subtotal.querySelector('strong').textContent = `${subtotalFormat.format(volume)} m³`;
      subtotal.hidden = false;
    }

    const preciseVolume = Number(cubicMeters.toPrecision(15));
    const canPrefill = preciseVolume >= minimumVolume && preciseVolume <= maximumVolume;
    quoteUrl = new URL(quoteHref);
    quoteUrl.searchParams.set('cajas', String(totalBoxes));
    if (canPrefill) {
      quoteUrl.searchParams.set('volumen', transferFormat.format(preciseVolume));
    }
    const displayedVolume = canPrefill ? totalFormat.format(preciseVolume) : subtotalFormat.format(cubicMeters);
    const boxes = totalBoxes === 1 ? 'caja' : 'cajas';
    output.value = `Volumen total de ${displayedVolume} m³ · ${countFormat.format(totalBoxes)} ${boxes}`;
    syncTransfer();
  }

  quoteLink.addEventListener('click', () => {
    if (!quoteUrl) return;
    const erviVolumeRows = Array.from(groups.children, (group) =>
      Array.from(group.querySelectorAll('input'), (input) => input.value));
    history.replaceState({ ...history.state, erviVolumeRows }, '');
  });

  form.addEventListener('input', editCalculation);
  syncTransfer();
  exampleToggle.hidden = false;
  form.hidden = false;
  document.getElementById('import-volume-manual').hidden = true;

  const savedRows = history.state?.erviVolumeRows;
  if (Array.isArray(savedRows) && savedRows.length &&
      savedRows.every((row) => Array.isArray(row) && row.length === 4 && row.every((value) => typeof value === 'string'))) {
    savedRows.forEach((row, index) => {
      const group = index === 0 ? groups.firstElementChild : appendGroup();
      group.querySelectorAll('input').forEach((input, column) => { input.value = row[column]; });
    });
    updateGroups();
    if (form.checkValidity()) calculateVolume();
  }
})();
