/* Sleigh bells: one short real shake (assets/bells.mp3, "Sleigh bells.wav" by The Midnite Wolf, Wikimedia Commons, CC0),
   played quietly and a little lower and softer than it was recorded. */
import { CLIPS } from './voice.js';
let ac, out, dry, bell = null, talk = null, now = null, from = 0, muted = false, last = 0;
export function load(bytes) {                                                                  // decoded before the first touch, so the first answer already rings
  try {
    const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, d = new O(1, 1, 44100);
    d.decodeAudioData(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), b => { const x = b.getChannelData(0); let i = 0; while (i < x.length && Math.abs(x[i]) < .06) i++; from = Math.max(0, i / b.sampleRate - .006); bell = b; }, () => {})?.catch?.(() => {});
  } catch (e) {}
}
/* the voice (Gigi, recorded slowly through Vibi): all phrases stand one after another in one file */
export function voice(bytes, rate = 24000) {
  try { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, d = new O(1, 1, rate); d.decodeAudioData(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), b => { talk = b; }, () => { if (rate < 44100) voice(bytes, 44100); })?.catch?.(() => {}); } catch (e) { if (rate < 44100) voice(bytes, 44100); }
}
export function quiet() { if (!now) return; const { s, g } = now, t = ac.currentTime; now = null; s.onended = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .02); try { s.stop(t + .12); } catch (e) {} }
export function say(k, end) {
  const c = CLIPS[k]; quiet(); wake(); if (!ac || !talk || !c || muted) return false; const s = ac.createBufferSource(), g = ac.createGain(), me = { s, g }; s.buffer = talk; g.gain.value = 1; s.connect(g).connect(dry); s.start(ac.currentTime + .02, c[0], c[1]); s.onended = () => { if (now === me) now = null; end?.(); }; now = me; return true;
}
export function wake() {
  if (muted) return;
  if (!ac) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); out = ac.createGain(); out.gain.value = .62; dry = ac.createGain(); dry.gain.value = .95; dry.connect(ac.destination); const s = ac.createBiquadFilter(), n = ac.sampleRate * .9 | 0, ir = ac.createBuffer(2, n, ac.sampleRate), rv = ac.createConvolver(), wet = ac.createGain();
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
export const bad = () => shake(.75, .52, 0, .55, 0, 1700), move = () => shake(.60, .84, 0, .7), soft = () => shake(.34, .95, 0, .28), cloth = () => shake(.40, .78, 0, .5), jump = () => shake(.42, .98, 0, .45), tick = () => shake(.20, 1.0, 0, .10, .12);
export const step = () => { const n = performance.now(); if (n - last < 90) return; last = n; shake(.42 + .12 * Math.random(), .95 + .16 * Math.random(), 0, .13, .10 + .10 * Math.random()); };      // the little bell on the scarf
export const mute = v => { muted = v; if (v) ac?.suspend?.(); else wake(); };
export const ready = () => !!bell, spoken = () => !!talk, speaking = () => !!now;
