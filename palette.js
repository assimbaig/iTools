(() => {
  'use strict';

  const storageKey = 'itools.color-palette';
  const palettes = {
    green: 'iTools Green',
    blue: 'Ocean Blue',
    violet: 'Slate Violet',
    copper: 'Warm Copper'
  };
  const root = document.documentElement;
  let select;

  function apply(value) {
    const palette = Object.hasOwn(palettes, value) ? value : 'green';
    if (palette === 'green') delete root.dataset.palette;
    else root.dataset.palette = palette;
    if (select) select.value = palette;
  }

  try { apply(localStorage.getItem(storageKey)); } catch { /* Storage can be disabled. */ }

  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) {
      try {
        if (event.storageArea === localStorage) apply(event.newValue);
      } catch { /* Storage can be disabled. */ }
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('.header-inner');
    if (!header) return;

    const label = document.createElement('label');
    label.className = 'palette-picker';
    const swatch = document.createElement('span');
    swatch.className = 'palette-swatch';
    swatch.setAttribute('aria-hidden', 'true');
    const caption = document.createElement('span');
    caption.textContent = 'Color palette';
    select = document.createElement('select');
    for (const [value, name] of Object.entries(palettes)) {
      select.add(new Option(name, value));
    }
    select.value = root.dataset.palette || 'green';
    select.addEventListener('change', () => {
      apply(select.value);
      try { localStorage.setItem(storageKey, select.value); } catch { /* Keep the selection on this page. */ }
    });
    label.append(swatch, caption, select);
    header.append(label);
    header.classList.add('has-palette');
  });
})();
