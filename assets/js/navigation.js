// One floating label also covers controls created after the page loads.
(() => {
  const selector = '[data-tooltip],.catalog-nav a[target="_blank"]';
  const tip = document.createElement('div');
  tip.id = 'mr-tooltip';
  tip.setAttribute('role','tooltip');
  let active;
  function hide() {
    if (!active) return;
    if (active.getAttribute('aria-describedby') === tip.id) active.removeAttribute('aria-describedby');
    tip.remove();
    active = null;
  }
  function show(event) {
    const target = event.target.closest(selector);
    if (!target || target === active || event.pointerType === 'touch') return;
    if (event.type === 'focusin' && !event.target.matches(':focus-visible')) return;
    if (target.matches('input:focus')) return;
    hide();
    active = target;
    tip.textContent = target.dataset.tooltip || target.getAttribute('aria-label') + ' ↗';
    if (!target.hasAttribute('aria-describedby') && !target.hasAttribute('aria-label')) {
      target.setAttribute('aria-describedby',tip.id);
    }
    (target.closest('dialog[open]') || document.body).append(tip);
    const r = target.getBoundingClientRect();
    const x = r.left + (r.width - tip.offsetWidth) / 2;
    const y = r.bottom + tip.offsetHeight + 8 <= innerHeight ? r.bottom : r.top - tip.offsetHeight;
    tip.style.left = Math.max(8,Math.min(x,document.documentElement.clientWidth - tip.offsetWidth - 8)) + 'px';
    tip.style.top = Math.max(8,y) + 'px';
  }
  function leave(event) {
    if (active && !active.contains(event.relatedTarget) && !tip.contains(event.relatedTarget)) hide();
  }
  document.addEventListener('pointerover',show);
  document.addEventListener('focusin',show);
  document.addEventListener('pointerout',leave);
  document.addEventListener('focusout',hide);
  document.addEventListener('pointerdown',hide);
  document.addEventListener('keydown',event => { if (event.key === 'Escape') hide(); });
  document.addEventListener('scroll',hide,true);
  window.addEventListener('resize',hide);
  window.addEventListener('blur',hide);
})();

// Hint only the next internal document, never files or external services.
(() => {
  const root = new URL('../../', document.currentScript.src);
  const connection = navigator.connection;
  if (!document.createElement('link').relList.supports('prefetch')) return;
  const requested = new Set();
  let timer;
  function prepare(event) {
    const link = event.target.closest('a[href]');
    if (!link || link.hasAttribute('download') || link.target === '_blank' ||
        link.contains(event.relatedTarget) || event.pointerType === 'touch') return;
    const url = new URL(link.href);
    if (!url.href.startsWith(root.href) || url.pathname === location.pathname ||
        url.search || !/(\/|\.html)$/.test(url.pathname)) return;
    url.hash = '';
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!navigator.onLine || document.hidden || requested.has(url.href) ||
          connection?.saveData || /2g|3g/.test(connection?.effectiveType) ||
          !link.matches(':hover, :focus-visible')) return;
      const hint = document.createElement('link');
      hint.rel = 'prefetch';
      hint.href = url.href;
      hint.fetchPriority = 'low';
      document.head.append(hint);
      requested.add(url.href);
    }, 140);
  }
  document.addEventListener('pointerover',prepare);
  document.addEventListener('focusin',prepare);
})();
