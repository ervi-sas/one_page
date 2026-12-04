(() => {
  const form = document.getElementById('import-volume-form');
  if (!form) return;

  const output = form.querySelector('output');
  const transfer = form.querySelector('.import-volume__transfer');
  const quoteLink = transfer.querySelector('a');
  const quoteHref = quoteLink.href;
  const format = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 6 });
  const minimumVolume = 0.000001;
  const maximumVolume = 999999.999999;

  function clearTransfer() {
    transfer.hidden = true;
    quoteLink.href = quoteHref;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearTransfer();

    const quantity = form.elements.namedItem('cantidad').valueAsNumber;
    const length = form.elements.namedItem('largo').valueAsNumber;
    const width = form.elements.namedItem('ancho').valueAsNumber;
    const height = form.elements.namedItem('alto').valueAsNumber;
    const cubicMeters = quantity * (length / 100) * (width / 100) * (height / 100);

    if (!Number.isFinite(cubicMeters) || cubicMeters <= 0) {
      output.value = 'Revise las medidas y la cantidad de cajas.';
      return;
    }

    const volume = Number(cubicMeters.toFixed(6));
    if (volume < minimumVolume || volume > maximumVolume) {
      output.value = 'El volumen queda fuera del rango que puede trasladarse. Indíquelo en la solicitud de embarque.';
      return;
    }

    const quoteUrl = new URL(quoteHref);
    quoteUrl.searchParams.set('volumen', String(volume));
    output.value = `${format.format(volume)} m³`;
    quoteLink.href = quoteUrl.href;
    transfer.hidden = false;
  });

  form.addEventListener('input', () => {
    output.value = '';
    clearTransfer();
  });
  form.hidden = false;
})();
