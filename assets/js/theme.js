(() => {
  const root = document.documentElement;
  const button = document.querySelector('#theme');
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (!button) return;

  function setTheme(dark) {
    root.dataset.theme = dark ? 'dark' : 'light';
    button.setAttribute('aria-pressed', String(dark));
    button.setAttribute('aria-label', dark ? 'Activar modo claro' : 'Activar modo oscuro');
    if (themeColor) themeColor.content = dark ? '#15182b' : '#ffffff';
  }

  try { setTheme(localStorage.getItem('mabel-theme') === 'dark'); } catch { setTheme(false); }
  button.hidden = false;
  button.addEventListener('click', () => {
    const dark = root.dataset.theme !== 'dark';
    setTheme(dark);
    try { localStorage.setItem('mabel-theme', dark ? 'dark' : 'light'); } catch {}
  });
})();
