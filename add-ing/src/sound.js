// Quiet water drops: a sine with a quick downward glide, through a soft low-pass.
let ac, out;
export function unlock() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500;
      out = ac.createGain(); out.gain.value = .26;
      out.connect(lp); lp.connect(ac.destination);
    }
    if (ac.state !== 'running') ac.resume();
  } catch (e) { /* no sound */ }
}
function drop(f, g = 1, at = 0) {
  if (!ac) return;
  const t = ac.currentTime + .01 + at, o = ac.createOscillator(), a = ac.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(f * 1.5, t);
  o.frequency.exponentialRampToValueAtTime(f, t + .055);
  a.gain.setValueAtTime(0, t);
  a.gain.linearRampToValueAtTime(g, t + .008);
  a.gain.exponentialRampToValueAtTime(.001, t + .30);
  o.connect(a); a.connect(out); o.start(t); o.stop(t + .33);
}
export const sfx = {
  tap: () => drop(392, .45),
  good: () => { drop(440, .7); drop(587, .7, .10); },
  bad: () => { drop(294, .7); drop(220, .7, .13); },
  letter: () => { drop(494, .6); drop(660, .5, .08); },
  alive: () => [523, 587, 659, 784].forEach((f, i) => drop(f, .7, i * .10)),
  done: () => [440, 523, 587, 659, 784, 659, 784].forEach((f, i) => drop(f, .6, i * .13)),
};
