(() => {
  const productionHosts = ['ervienterprise.com.co', 'www.ervienterprise.com.co'];
  const partnerId = '10508316';
  const preferenceKey = 'ervi-linkedin-medicion-v1';
  const preference = document.getElementById('linkedinMeasurement');
  if (!preference) return;

  function readPreference() {
    try {
      return localStorage.getItem(preferenceKey) === 'permitida';
    } catch {
      return false;
    }
  }

  let tagStarted = false;
  preference.checked = readPreference();
  preference.closest('details').hidden = false;

  function stopMeasurementIfDisabled() {
    // Reload to unload the third-party script after revocation.
    if (!preference.checked && tagStarted) location.reload();
  }

  preference.addEventListener('change', () => {
    try {
      if (preference.checked) localStorage.setItem(preferenceKey, 'permitida');
      else localStorage.removeItem(preferenceKey);
    } catch {
      // The visible selection still applies to the current document.
    }
    stopMeasurementIfDisabled();
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== preferenceKey && event.key !== null) return;
    preference.checked = readPreference();
    stopMeasurementIfDisabled();
  });

  window.trackErviQuoteConversion = () => {
    if (!preference.checked || !productionHosts.includes(location.hostname)) return;

    try {
      const url = new URL(location.href);
      if (url.searchParams.has('destino')) {
        url.searchParams.delete('destino');
        history.replaceState(history.state, '', url);
      }

      window._linkedin_partner_id = partnerId;
      window._linkedin_data_partner_ids ??= [];
      if (!window._linkedin_data_partner_ids.includes(partnerId)) {
        window._linkedin_data_partner_ids.push(partnerId);
      }

      if (!window.lintrk) {
        window.lintrk = (event, data) => window.lintrk.q.push([event, data]);
        window.lintrk.q = [];
        const insight = document.createElement('script');
        insight.async = true;
        insight.src = 'https://snap.licdn.com/li.lms-analytics/insight.min.js';
        insight.referrerPolicy = 'no-referrer';
        document.head.append(insight);
        tagStarted = true;
      }

      window.lintrk('track', { conversion_id: 32733514 });
    } catch (error) {
      console.warn('No se pudo registrar la conversión de LinkedIn:', error);
    }
  };
})();
