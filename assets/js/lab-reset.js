// One migration only. Regular releases must keep newly earned progress.
(() => {
  const marker = 'mr-lab-reset-1';
  try {
    if (localStorage.getItem(marker) === 'done') return;
    const laser = new URL('../../lab/cermin/', document.currentScript.src).pathname;
    const keys = [
      'mr-logic-1', 'mr-logic-2', 'mr-power-1', 'mr-chess-1',
      'mr-garden-best', 'mr-freight-pad', 'mr-photon-distance', 'mr-auv-distance-v1',
      'mr-log-1-cermin', 'mr-lab-1-' + laser, 'mr-sequence-v2-' + laser
    ];
    for (const key of keys) localStorage.removeItem(key);
    localStorage.setItem(marker, 'done');
  } catch {
    // Storage can be disabled. Let the page run with in-memory defaults.
  }
})();
