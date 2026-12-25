/* Water drops only: quiet, soft, low. */
let ac, lp, muted = false;
export function wake() {
  if (muted) return;
  if (!ac) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {}
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1900;
    const out = ac.createGain(), d = ac.createDelay(), f = ac.createGain(); out.gain.value = .3; d.delayTime.value = .11; f.gain.value = .22; lp.connect(out).connect(ac.destination); lp.connect(d); d.connect(f).connect(d); f.connect(out);
  }
  if (ac.state !== 'running') ac.resume();
}
for (const n of ['pointerup', 'touchend', 'keydown']) addEventListener(n, wake, { passive: true });
export function drop(f, t = 0, v = .5) {
  if (!ac || muted) return; const T = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain();
  o.frequency.setValueAtTime(f * 1.5, T); o.frequency.exponentialRampToValueAtTime(f, T + .07); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + .008); g.gain.exponentialRampToValueAtTime(.001, T + .34); o.connect(g).connect(lp); o.start(T); o.stop(T + .36);
}
export const good = () => { drop(523); drop(659, .13); drop(784, .27); }, bad = () => { drop(330, 0, .4); drop(262, .16, .4); }, soft = (f = 392) => drop(f, 0, .32);
export const mute = v => { muted = v; if (v) ac?.suspend?.(); else wake(); };
