/* global document, location, matchMedia */
// Runs before the home page's sections are drawn, so a visitor who gets the hub never sees the
// linear page flash by. It only decides; src/effects/hub.ts builds the hub, with the same media
// query and storage key. If that never happens, the linear page comes back.
(() => {
  const html = document.documentElement;
  const roomy = matchMedia(
    '(min-width: 64rem) and (min-height: 36rem) and (prefers-reduced-motion: no-preference)',
  );
  if (!roomy.matches || localStorage.getItem('home-view') === 'all') return;
  html.classList.add('hub-on');
  if (location.hash.length > 1) html.classList.add('hub-open');
  setTimeout(() => {
    if (!html.classList.contains('hub-built')) html.classList.remove('hub-on', 'hub-open');
  }, 5000);
})();
