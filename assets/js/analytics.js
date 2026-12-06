(() => {
  const configuredId = window.siteConfig?.ga4MeasurementId;
  const measurementId = typeof configuredId === 'string' ? configuredId.trim() : '';
  if (!/^G-[A-Z0-9]+$/.test(measurementId)
    || !['https:', 'http:'].includes(location.protocol)) return;

  const panel = document.querySelector('#cookie-consent');
  const settings = document.querySelector('#cookie-settings');
  if (!panel || !settings) return;

  const title = panel.querySelector('#cookie-consent-title');
  const consentKey = 'mabel-analytics-consent-v1';
  const cookiePrefix = 'mabel';
  const consentDuration = 180 * 24 * 60 * 60;
  const disableKey = `ga-disable-${measurementId}`;
  const homepage = new URL('../../', document.currentScript.src);
  const cookiePath = homepage.pathname;
  const serviceAreas = ['extranjeria', 'familia', 'herencias', 'civil', 'agencias'];
  const whatsappLocations = ['hero', 'service', 'floating', 'contact', 'error'];
  const denied = {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied'
  };
  const granted = { ...denied, analytics_storage: 'granted' };

  let choice;
  let tagStarted = false;

  function readChoice() {
    try {
      const saved = JSON.parse(localStorage.getItem(consentKey));
      if (saved?.id === measurementId && saved.expires > Date.now()
        && (saved.value === 'granted' || saved.value === 'denied')) {
        return saved.value;
      }
    } catch {
      // The visitor can still choose for the current page when storage is unavailable.
    }

    return null;
  }

  function gtag() {
    window.dataLayer.push(arguments);
  }

  function startTag() {
    tagStarted = true;
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', denied);
    gtag('consent', 'update', granted);
    gtag('js', new Date());
    gtag('config', measurementId, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_domain: location.hostname,
      cookie_path: cookiePath,
      cookie_prefix: cookiePrefix,
      cookie_expires: consentDuration,
      cookie_update: false,
      page_location: homepage.href,
      page_referrer: '',
      ignore_referrer: true
    });

    const tag = document.createElement('script');
    tag.async = true;
    tag.referrerPolicy = 'no-referrer';
    tag.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.append(tag);
  }

  function removeAnalyticsCookies() {
    const baseName = `${cookiePrefix}_ga`;
    const expires = `=; Max-Age=0; Path=${cookiePath}`;

    try {
      for (const cookie of document.cookie.split(';')) {
        const name = cookie.trim().split('=', 1)[0];
        if (name === baseName || name.startsWith(`${baseName}_`)) {
          document.cookie = `${name}${expires}`;
          document.cookie = `${name}${expires}; Domain=${location.hostname}`;
        }
      }
    } catch {
      // Analytics remains disabled when cookie storage is restricted.
    }
  }

  function applyChoice(value) {
    if (choice === value) return;

    choice = value;
    window[disableKey] = value !== 'granted';
    if (value === 'granted') {
      if (tagStarted) gtag('consent', 'update', granted);
      else startTag();
    } else {
      if (tagStarted) gtag('consent', 'update', denied);
      removeAnalyticsCookies();
    }
  }

  function showPanel(open, moveFocus = false) {
    panel.hidden = !open;
    settings.setAttribute('aria-expanded', String(open));
    if (moveFocus) {
      if (open) title?.focus();
      else settings.focus();
    }
  }

  function showLinkedSettings() {
    if (location.hash === '#preferencias-cookies') showPanel(true, true);
  }

  function sendEvent(name, parameters) {
    if (choice !== 'granted') return;
    gtag('event', name, { ...parameters, send_to: measurementId });
  }

  panel.addEventListener('click', (event) => {
    const value = event.target.closest('button[data-cookie-choice]')?.dataset.cookieChoice;
    if (value !== 'granted' && value !== 'denied') return;

    try {
      localStorage.setItem(consentKey, JSON.stringify({
        id: measurementId,
        value,
        expires: Date.now() + consentDuration * 1000
      }));
    } catch {
      // Continue applying the preference on this page.
    }

    applyChoice(value);
    showPanel(false, true);
  });

  panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') showPanel(false, true);
  });

  settings.addEventListener('click', () => showPanel(panel.hidden, panel.hidden));

  window.addEventListener('hashchange', showLinkedSettings);
  window.addEventListener('storage', (event) => {
    if (event.key !== consentKey && event.key !== null) return;
    const value = readChoice();
    applyChoice(value);
    showPanel(value === null, panel.contains(document.activeElement));
  });

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || choice !== 'granted') return;

    const link = event.target.closest('a[href]');
    if (!link) return;

    if (link.protocol === 'tel:') {
      sendEvent('phone_click');
    } else if (link.protocol === 'mailto:') {
      sendEvent('email_click');
    } else if (link.hasAttribute('data-whatsapp')
      && link.protocol === 'https:'
      && link.hostname === 'wa.me'
      && /^\/\d{7,15}\/?$/.test(link.pathname)) {
      const { whatsappLocation, whatsappArea } = link.dataset;
      sendEvent('whatsapp_click', {
        button_location: whatsappLocations.includes(whatsappLocation) ? whatsappLocation : 'other',
        service_area: serviceAreas.includes(whatsappArea) ? whatsappArea : 'general'
      });
    }
  });

  document.addEventListener('toggle', (event) => {
    const details = event.target;
    if (details.matches('details[data-service]') && details.open
      && serviceAreas.includes(details.dataset.service)) {
      sendEvent('service_open', { service_area: details.dataset.service });
    }
  }, true);

  document.addEventListener('mabel:form-success', () => sendEvent('form_success'));

  settings.hidden = false;
  applyChoice(readChoice());
  showPanel(choice === null);
  showLinkedSettings();
})();
