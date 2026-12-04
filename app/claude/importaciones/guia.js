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
  const quoteHref = quoteLink.href;
  const subtotalFormat = new Intl.NumberFormat('es-CO', { maximumSignificantDigits: 12 });
  const totalFormat = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 6 });
  const minimumVolume = 0.000001;
  const maximumVolume = 999999.999999;
  let nextGroupId = 2;
  let volumeToQuote;

  function syncTransfer() {
    transfer.hidden = !example.hidden || volumeToQuote === undefined;
    if (transfer.hidden) {
      quoteLink.removeAttribute('href');
      return;
    }

    const quoteUrl = new URL(quoteHref);
    quoteUrl.searchParams.set('volumen', String(volumeToQuote));
    quoteLink.href = quoteUrl.href;
  }

  function clearCalculation() {
    output.value = '';
    volumeToQuote = undefined;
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

  addGroup.addEventListener('click', () => {
    const group = groupTemplate.cloneNode(true);
    for (const label of group.querySelectorAll('label')) {
      const input = label.querySelector('input');
      input.id = `${input.id}-${nextGroupId}`;
      input.value = '';
      label.htmlFor = input.id;
    }
    nextGroupId += 1;
    groups.append(group);
    updateGroups();
    clearCalculation();
    group.querySelector('input').focus();
  });

  groups.addEventListener('click', (event) => {
    const remove = event.target.closest('.import-volume__remove');
    if (!remove || groups.childElementCount < 2) return;

    const group = remove.closest('fieldset');
    const neighbor = group.nextElementSibling ?? group.previousElementSibling;
    group.remove();
    updateGroups();
    clearCalculation();
    neighbor.querySelector('input').focus();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!example.hidden) return;
    clearCalculation();

    const rows = Array.from(groups.children, (group) => {
      const [quantity, length, width, height] = Array.from(group.querySelectorAll('input'), (input) => input.valueAsNumber);
      return {
        subtotal: group.querySelector('.import-volume__subtotal'),
        volume: quantity * (length / 100) * (width / 100) * (height / 100)
      };
    });
    const cubicMeters = rows.reduce((total, row) => total + row.volume, 0);
    if (!Number.isFinite(cubicMeters) || rows.some((row) => row.volume <= 0)) {
      output.value = 'Revise las medidas y la cantidad de cajas.';
      return;
    }

    for (const { subtotal, volume } of rows) {
      subtotal.querySelector('strong').textContent = `${subtotalFormat.format(volume)} m³`;
      subtotal.hidden = false;
    }

    const volume = Number(cubicMeters.toFixed(6));
    if (volume < minimumVolume || volume > maximumVolume) {
      output.value = `Total de ${subtotalFormat.format(cubicMeters)} m³. Indique este volumen en la solicitud.`;
      return;
    }

    output.value = `Volumen total de ${totalFormat.format(volume)} m³`;
    volumeToQuote = volume;
    syncTransfer();
  });

  form.addEventListener('input', clearCalculation);
  syncTransfer();
  exampleToggle.hidden = false;
  form.hidden = false;
})();
