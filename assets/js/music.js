(() => {
  const track = document.getElementById('orbit');
  const button = document.getElementById('music');
  track.volume = 0.32;

  let synth;
  button.addEventListener('click',()=>{
    if(track.paused && window.AudioContext){synth ||= new AudioContext();synth.resume().catch(()=>{})}
  });
  document.addEventListener('milestone',({detail})=>{
    if(track.paused||!synth)return;
    const osc=synth.createOscillator(), gain=synth.createGain(), t=synth.currentTime;
    osc.frequency.value=[0,330,440,660][detail];
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.035,t+.04);gain.gain.exponentialRampToValueAtTime(.0001,t+.8);
    osc.connect(gain).connect(synth.destination);osc.start(t);osc.stop(t+.81);
  });
  function sync() {
    button.setAttribute('aria-pressed', String(!track.paused));
    button.dataset.tooltip = track.paused ? 'Putar musik Orbit' : 'Jeda musik Orbit';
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
      button.dataset.tooltip = 'Musik belum dapat diputar. Coba lagi';
    }
  });
})();
