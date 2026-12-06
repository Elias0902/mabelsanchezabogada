(() => {
  const number = window.siteConfig?.whatsappNumber?.trim();
  const isConfigured = /^[1-9][0-9]{6,14}$/.test(number ?? '');
  const messages = {
    extranjeria: 'Hola, Mabel. Vengo de tu web y quisiera consultar sobre extranjería.',
    familia: 'Hola, Mabel. Vengo de tu web y quisiera consultar sobre un asunto de familia.',
    herencias: 'Hola, Mabel. Vengo de tu web y quisiera consultar sobre una herencia.',
    civil: 'Hola, Mabel. Vengo de tu web y quisiera consultar sobre un asunto de derecho civil.',
  };
  const defaultMessage = 'Hola, Mabel. Vengo de tu web y quisiera pedir una consulta.';
  const dialog = document.querySelector('#whatsapp-demo');

  for (const link of document.querySelectorAll('a[data-whatsapp]')) {
    if (isConfigured) {
      const { whatsappArea } = link.dataset;
      const message = messages[whatsappArea] ?? defaultMessage;
      link.href = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.hidden = false;
    } else if (typeof dialog?.showModal === 'function') {
      link.addEventListener('click', (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        dialog.returnValue = '';
        dialog.showModal();
      });
    }
  }

  dialog?.addEventListener('close', () => {
    if (dialog.returnValue !== 'contact') return;
    const contact = document.querySelector('#contacto');
    contact.focus({ preventScroll: true });
    contact.scrollIntoView();
    location.hash = 'contacto';
  });
})();
