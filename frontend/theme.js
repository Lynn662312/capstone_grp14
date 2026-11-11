/* Presentation preference only; runs before styles to avoid a theme flash. */
(function () {
  const key = 'carebridge_theme';
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  let preference = null;
  try {
    const saved = localStorage.getItem(key);
    if (saved === 'light' || saved === 'dark') preference = saved;
  } catch (_) { /* Theme switching still works when storage is unavailable. */ }

  function apply(theme) {
    document.documentElement.dataset.theme = theme;
    const dark = theme === 'dark';
    document.querySelectorAll('.theme-toggle').forEach(button => {
      button.setAttribute('aria-pressed', String(dark));
    });
    const browserColor = document.querySelector('meta[name="theme-color"]');
    if (browserColor) browserColor.content = dark ? '#101c20' : '#edf5f3';
  }

  window.carebridgeTheme = {
    toggle() {
      preference = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key, preference); } catch (_) { /* Use this session's preference. */ }
      apply(preference);
    }
  };
  systemTheme.addEventListener('change', () => {
    if (!preference) apply(systemTheme.matches ? 'dark' : 'light');
  });
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    preference = event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : null;
    apply(preference || (systemTheme.matches ? 'dark' : 'light'));
  });
  apply(preference || (systemTheme.matches ? 'dark' : 'light'));
})();
