(() => {
  const form = document.getElementById('import-volume-form');
  if (!form) return;

  const output = form.querySelector('output');
  const format = new Intl.NumberFormat('es-CO', { maximumSignificantDigits: 7 });

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const quantity = form.elements.namedItem('cantidad').valueAsNumber;
    const length = form.elements.namedItem('largo').valueAsNumber;
    const width = form.elements.namedItem('ancho').valueAsNumber;
    const height = form.elements.namedItem('alto').valueAsNumber;
    const cubicMeters = quantity * (length / 100) * (width / 100) * (height / 100);

    output.value = Number.isFinite(cubicMeters) && cubicMeters > 0
      ? `${format.format(cubicMeters)} m³`
      : 'Revise las medidas y la cantidad de cajas.';
  });

  form.addEventListener('input', () => {
    output.value = '';
  });
  form.hidden = false;
})();
