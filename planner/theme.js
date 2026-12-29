/* Shared theme for the four planner pages. Runs in <head> before the first paint. */
(function () {
  'use strict';
  const key = 'loa.planner.theme.v1';
  const root = document.documentElement;
  const modes = ['system', 'light', 'dark'];
  const media = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  let control;
  function normalize(value) {
    return modes.includes(value) ? value : 'system';
  }
  function read() {
    try { return normalize(localStorage.getItem(key)); }
    catch (_) { return 'system'; }
  }
  let preference = read();
  function apply() {
    root.dataset.themePreference = preference;
    root.dataset.theme = preference === 'system' ? (media && media.matches ? 'dark' : 'light') : preference;
    if (control) control.value = preference;
  }
  apply();
  function mount() {
    if (control || document.getElementById('planner-theme')) return;
    const container = document.querySelector('.header .header-actions') || document.querySelector('.header .head');
    if (!container) return;
    const label = document.createElement('label');
    label.className = 'theme-control';
    const caption = document.createElement('span');
    caption.className = 'sr-only';
    caption.textContent = '화면 테마';
    control = document.createElement('select');
    control.id = 'planner-theme';
    control.setAttribute('aria-label', '화면 테마');
    control.title = '화면 테마';
    const labels = {system: '시스템', light: '밝게', dark: '어둡게'};
    for (const mode of modes) {
      const option = document.createElement('option');
      option.value = mode;
      option.textContent = labels[mode];
      control.appendChild(option);
    }
    label.appendChild(caption);
    label.appendChild(control);
    container.appendChild(label);
    apply();
    control.addEventListener('change', function () {
      preference = normalize(control.value);
      try { localStorage.setItem(key, preference); } catch (_) { /* storage disabled: current page still works */ }
      apply();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once: true});
  else mount();
  function onSystemChange() { if (preference === 'system') apply(); }
  if (media && typeof media.addEventListener === 'function') media.addEventListener('change', onSystemChange);
  else if (media && typeof media.addListener === 'function') media.addListener(onSystemChange);
  window.addEventListener('storage', function (event) {
    if (event.key === key || event.key === null) {
      preference = read();
      apply();
    }
  });
})();
