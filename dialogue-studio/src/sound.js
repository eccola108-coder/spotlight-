/* ============ sound: only quiet water drops ============ */
let AC = null, OUT = null;
function audio() {
  if (!AC) {
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    const m = AC.createGain(); m.gain.value = .3; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    const dl = AC.createDelay(.5); dl.delayTime.value = .13; const fb = AC.createGain(); fb.gain.value = .28; const wet = AC.createGain(); wet.gain.value = .22;
    m.connect(lp); lp.connect(AC.destination); lp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(AC.destination); OUT = m;
  }
  if (AC.state !== 'running' && AC.state !== 'closed') AC.resume().catch(() => 0); return AC;   // iPad: suspended before the first tap, interrupted after a call
}
function drop(f, when = 0, vol = .55) {
  if (!AC || AC.state !== 'running' && !when && AC.state === 'closed') return; const t = AC.currentTime + .01 + when, o = AC.createOscillator(), g = AC.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + .07);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g); g.connect(OUT); o.start(t); o.stop(t + .32);
}
const SND = {
  tap: () => drop(587, 0, .32), lift: () => drop(494, 0, .22), land: () => drop(698, 0, .4), link: () => { drop(587, 0, .4); drop(784, .09, .4); },
  right: () => [523, 659, 784].forEach((f, i) => drop(f, i * .09)), wrong: () => { drop(330, 0, .5); drop(262, .13, .5); },
  word: i => drop([440, 494, 523, 587, 523, 494, 440, 392][i % 8], 0, .12), clap: () => { drop(294, 0, .6); drop(220, .05, .6); },
  up: () => [523, 587, 659, 784].forEach((f, i) => drop(f, i * .1, .45)), meh: () => { drop(440, 0, .35); drop(415, .16, .3); }, down: () => [392, 349, 311, 262].forEach((f, i) => drop(f, i * .13, .4)),
  win: () => [523, 587, 659, 784, 659, 784].forEach((f, i) => drop(f, i * .11))
};
