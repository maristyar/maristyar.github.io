// Escape dismisses a profile label without moving keyboard focus.
const profileLinks = document.querySelectorAll('.catalog-nav a[target="_blank"]');
if (profileLinks.length) {
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    for (const link of profileLinks) {
      if (link.matches(':hover,:focus-visible')) link.dataset.dismissed = '';
    }
  });
  for (const link of profileLinks) {
    const reset = () => delete link.dataset.dismissed;
    link.addEventListener('pointerenter', reset);
    link.addEventListener('focus', reset);
  }
}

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
