(() => {
  const track = document.getElementById('orbit');
  const button = document.getElementById('music');
  track.volume = 0.32;

  function sync() {
    button.setAttribute('aria-pressed', String(!track.paused));
    button.title = track.paused ? 'Putar musik Orbit' : 'Jeda musik Orbit';
  }

  track.addEventListener('playing', sync);
  track.addEventListener('pause', sync);
  button.addEventListener('click', async () => {
    if (!track.paused) {
      track.pause();
      return;
    }
    try {
      await track.play();
    } catch {
      sync();
      button.title = 'Musik belum dapat diputar. Coba lagi';
    }
  });
})();
