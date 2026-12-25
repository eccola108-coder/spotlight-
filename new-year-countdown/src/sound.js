/* Sleigh bells: one short real shake (assets/bells.mp3, "Sleigh bells.wav" by The Midnite Wolf, Wikimedia Commons, CC0),
   played quietly and a little lower and softer than it was recorded. */
let ac, out, bell = null, from = 0, muted = false, last = 0;
export function load(bytes) {                                                                  // decoded before the first touch, so the first answer already rings
  try {
    const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, d = new O(1, 1, 44100);
    d.decodeAudioData(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), b => { const x = b.getChannelData(0); let i = 0; while (i < x.length && Math.abs(x[i]) < .06) i++; from = Math.max(0, i / b.sampleRate - .006); bell = b; }, () => {})?.catch?.(() => {});
  } catch (e) {}
}
export function wake() {
  if (muted) return;
  if (!ac) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {}
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); out = ac.createGain(); out.gain.value = .62; const s = ac.createBiquadFilter(), n = ac.sampleRate * .9 | 0, ir = ac.createBuffer(2, n, ac.sampleRate), rv = ac.createConvolver(), wet = ac.createGain();
    s.type = 'highshelf'; s.frequency.value = 4200; s.gain.value = -8; for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { y += ((Math.random() * 2 - 1) - y) * .35; d[i] = y * (1 - i / n) ** 3.4; } } rv.buffer = ir; wet.gain.value = .10; out.connect(s); s.connect(ac.destination); s.connect(rv).connect(wet).connect(ac.destination);
  }
  if (ac.state !== 'running') ac.resume();
}
for (const n of ['pointerup', 'touchend', 'keydown']) addEventListener(n, wake, { passive: true });
/* v = how loud, r = speed (lower = deeper), t = when, len = how long until it fades, off = where in the shake to start, lp = muffled */
function shake(v, r = .9, t = 0, len = .8, off = 0, lp = 0) {
  if (!ac || !bell || muted) return; const T = ac.currentTime + t + .005, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bell; s.playbackRate.value = r; g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + .006); g.gain.setValueAtTime(v, T + len * .35); g.gain.exponentialRampToValueAtTime(.0006, T + len);
  if (lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; s.connect(f).connect(g); } else s.connect(g); g.connect(out); s.start(T, from + off); s.stop(T + len + .02);
}
export const good = () => { shake(.85, .88, 0, .34); shake(.80, .88, .21, .34); shake(1, .92, .42, 1.3); };                         // jing-jing-jing
export const bad = () => shake(.75, .52, 0, .55, 0, 1700), move = () => shake(.60, .84, 0, .7), soft = () => shake(.34, .95, 0, .28), jump = () => shake(.42, .98, 0, .45), tick = () => shake(.20, 1.0, 0, .10, .12);
export const step = () => { const n = performance.now(); if (n - last < 90) return; last = n; shake(.42 + .12 * Math.random(), .95 + .16 * Math.random(), 0, .13, .10 + .10 * Math.random()); };      // the little bell on the scarf
export const mute = v => { muted = v; if (v) ac?.suspend?.(); else wake(); };
export const ready = () => !!bell;
