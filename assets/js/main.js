(() => {
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 820px)');
  const header = document.querySelector('.site-header');
  const menuToggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#nav-panel');
  const themeButton = document.querySelector('#theme');
  const themeColor = document.querySelector('meta[name="theme-color"]');

  function setMenu(open) {
    menuToggle.setAttribute('aria-expanded', String(open));
  }

  menuToggle.hidden = false;
  root.dataset.menuReady = '';
  menuToggle.addEventListener('click', () => {
    setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
  });
  mobile.addEventListener('change', () => setMenu(false));
  document.addEventListener('click', (event) => {
    if (mobile.matches && !header.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mobile.matches && menuToggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menuToggle.focus();
    }
  });
  nav.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || !mobile.matches || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    setMenu(false);
    document.getElementById(link.hash.slice(1))?.focus({ preventScroll: true });
  });

  function setTheme(dark) {
    root.dataset.theme = dark ? 'dark' : 'light';
    themeButton.setAttribute('aria-pressed', String(dark));
    themeButton.setAttribute('aria-label', dark ? 'Activar modo claro' : 'Activar modo oscuro');
    themeColor.content = dark ? '#15182b' : '#ffffff';
  }

  try { setTheme(localStorage.getItem('mabel-theme') === 'dark'); } catch {}
  themeButton.hidden = false;
  themeButton.addEventListener('click', () => {
    setTheme(root.dataset.theme !== 'dark');
    try { localStorage.setItem('mabel-theme', root.dataset.theme); } catch {}
  });

  function openService(hash) {
    const panel = document.getElementById(hash.slice(1))?.querySelector('details[data-service]');
    if (panel) panel.open = true;
  }

  openService(location.hash);
  window.addEventListener('hashchange', () => openService(location.hash));
  document.querySelector('.practice-strip').addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) openService(link.hash);
  });

  if ('IntersectionObserver' in window) {
    const headerObserver = new IntersectionObserver(([entry]) => {
      header.classList.toggle('is-scrolled', !entry.isIntersecting);
    });
    headerObserver.observe(document.querySelector('.ribbon'));

    const dock = document.querySelector('.contact-dock');
    const visibleContacts = new Set();
    const contactObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= 0.6) visibleContacts.add(entry.target);
        else visibleContacts.delete(entry.target);
      }
      dock.classList.toggle('has-visible-contact', visibleContacts.size > 0);
    }, { rootMargin: '-64px 0px -65px', threshold: 0.6 });

    document.querySelectorAll('[data-whatsapp-location="hero"], [data-whatsapp-location="contact"]')
      .forEach((link) => contactObserver.observe(link));

    if (!reducedMotion.matches) {
      const onScroll = new IntersectionObserver((entries, observer) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      }, { threshold: 0.08 });

      document.querySelectorAll('[data-reveal]').forEach((element) => onScroll.observe(element));
    }
  }

  const welcome = document.querySelector('.welcome-note');
  if (!reducedMotion.matches && !location.hash) {
    try {
      if (!sessionStorage.getItem('mabel-welcome-seen')) {
        sessionStorage.setItem('mabel-welcome-seen', '1');
        welcome.hidden = false;
        const timer = window.setTimeout(() => { welcome.hidden = true; }, 1650);
        welcome.addEventListener('click', () => {
          window.clearTimeout(timer);
          welcome.hidden = true;
        }, { once: true });
      }
    } catch {}
  }

  const form = document.querySelector('#consulta');
  const topic = document.querySelector('#tema');
  const formStatus = document.querySelector('#form-status');
  const submit = form.querySelector('button[type="submit"]');
  const configuredEndpoint = window.siteConfig?.contactEndpoint?.trim();
  const formSubmitAlias = window.siteConfig?.formSubmitAlias?.trim() ?? '';
  const publishedSite = new URL(document.querySelector('link[rel="canonical"]').href);
  const onPublishedSite = location.protocol === 'https:'
    && location.origin === publishedSite.origin
    && location.pathname.startsWith(publishedSite.pathname);
  const formSubmitUrl = onPublishedSite && /^[a-zA-Z0-9_-]{16,128}$/.test(formSubmitAlias)
    ? new URL(`https://formsubmit.co/ajax/${formSubmitAlias}`)
    : null;
  let endpoint;
  let sending = false;
  let formRevision = 0;

  if (configuredEndpoint && /^https?:$/.test(location.protocol)) {
    try {
      const url = new URL(configuredEndpoint, location.href);
      if (url.origin === location.origin) endpoint = url;
    } catch {}
  }

  const useFormSubmit = Boolean(!endpoint && formSubmitUrl);
  const canSend = Boolean(endpoint || formSubmitUrl);
  const isPendingActivation = onPublishedSite && !canSend;
  const formNote = form.querySelector('#form-note');

  if (canSend) {
    formNote.textContent = 'Indica brevemente el motivo de contacto. Evita adjuntar documentos o incluir números de identificación y datos sensibles.';
    submit.querySelector('[data-submit-label]').textContent = 'Enviar consulta';
    if (useFormSubmit) form.elements.mensaje.maxLength = 500;
  } else if (isPendingActivation) {
    formNote.textContent = 'Estamos activando el formulario. El envío aún no está disponible.';
    submit.querySelector('[data-submit-label]').textContent = 'Envío pendiente de activación';
  }

  function setFormStatus(message, tone = '') {
    formStatus.dataset.tone = tone;
    formStatus.textContent = message;
  }

  document.querySelectorAll('[data-topic]').forEach((link) => {
    link.addEventListener('click', () => {
      topic.value = link.dataset.topic;
      formRevision += 1;
      if (!sending) setFormStatus('');
    });
  });

  form.addEventListener('input', () => {
    formRevision += 1;
    if (!sending) setFormStatus('');
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending || isPendingActivation) return;
    if (!canSend) {
      setFormStatus('Validación correcta. Esta demostración no envía ni guarda los datos.', 'success');
      return;
    }

    sending = true;
    submit.disabled = true;
    setFormStatus('Enviando consulta…');
    const submittedRevision = formRevision;
    try {
      let payload = new FormData(form);
      if (useFormSubmit) {
        payload = new URLSearchParams({
          name: payload.get('nombre').trim(),
          email: payload.get('correo').trim(),
          Tema: topic.selectedOptions[0].textContent.trim(),
          message: payload.get('mensaje').trim(),
          _honey: payload.get('website'),
          _subject: 'Nueva solicitud de consulta web | Mabel Sánchez',
          _template: 'table',
          _url: publishedSite.href,
        });
      }

      const response = await fetch(endpoint ?? formSubmitUrl, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        credentials: useFormSubmit ? 'omit' : 'same-origin',
        body: payload,
        signal: AbortSignal.timeout(20000),
      });
      if (response.status === 429) {
        setFormStatus('Has realizado varios intentos. Espera unos minutos antes de volver a enviar.', 'error');
        return;
      }
      const result = await response.json();
      const accepted = useFormSubmit
        ? result.success === true || result.success === 'true'
        : result.ok === true;
      if (!response.ok || !accepted) throw new Error('Unconfirmed contact submission');
      if (formRevision === submittedRevision) form.reset();
      setFormStatus('Tu consulta se ha enviado.', 'success');
      document.dispatchEvent(new Event('mabel:form-success'));
    } catch {
      setFormStatus('No pudimos confirmar el envío. Inténtalo de nuevo en unos minutos.', 'error');
    } finally {
      sending = false;
      submit.disabled = false;
    }
  });
  submit.disabled = isPendingActivation;
})();
