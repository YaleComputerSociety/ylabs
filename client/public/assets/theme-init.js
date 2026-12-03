// Applies the saved light or dark theme before the app bundle runs, so the first paint
// already uses the right tokens. Loaded synchronously from index.html because the
// Content-Security-Policy allows no inline script. Keep the key in step with
// THEME_STORAGE_KEY in src/utils/theme.ts. It sits under /assets so it is served like the bundle, same origin.
(function () {
  var theme = 'light';
  try {
    if (window.localStorage.getItem('ylabs:theme') === 'dark') theme = 'dark';
  } catch (error) {
    // Storage can be disabled; light is the default.
  }
  document.documentElement.setAttribute('data-theme', theme);
  document.documentElement.style.colorScheme = theme;
})();
