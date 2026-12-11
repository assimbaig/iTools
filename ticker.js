(() => {
  const ticker = document.querySelector('.home-ticker');
  if (!ticker) return;
  const list = ticker.querySelector('.ticker-tips');
  const tips = [...list.children];
  if (tips.length < 2) return;

  const controls = ticker.querySelector('.ticker-actions');
  const toggle = ticker.querySelector('[data-ticker-toggle]');
  const next = ticker.querySelector('[data-ticker-next]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const delay = 9000;
  let current = 0;
  let rotating = !motion.matches;
  let timer;

  function advance() {
    tips[current].hidden = true;
    current = (current + 1) % tips.length;
    tips[current].hidden = false;
  }

  function schedule() {
    clearTimeout(timer);
    if (!rotating || document.hidden || ticker.matches(':hover') ||
        ticker.contains(document.activeElement)) return;
    timer = setTimeout(() => {
      advance();
      schedule();
    }, delay);
  }

  function setRotation(enabled) {
    rotating = enabled;
    toggle.textContent = enabled ? 'Pause' : 'Play';
    toggle.setAttribute('aria-label', enabled ? 'Pause tip rotation' : 'Play tip rotation');
    list.setAttribute('aria-live', enabled ? 'off' : 'polite');
    schedule();
  }

  toggle.addEventListener('click', () => setRotation(!rotating));
  next.addEventListener('click', () => {
    setRotation(false);
    advance();
  });
  for (const event of ['mouseenter','mouseleave','focusin','focusout']) {
    ticker.addEventListener(event, () => requestAnimationFrame(schedule));
  }
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', event => setRotation(!event.matches));
  controls.hidden = false;
  setRotation(rotating);
})();
