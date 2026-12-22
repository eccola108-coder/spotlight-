/* quiet water drops in the games; real sleigh bells every time the globe is shaken
   (bells: "Sleigh bells.wav" by The Midnite Wolf, Wikimedia Commons, CC0) */
import BELLS from '../sounds/sleigh-bells.mp3';
let ac, out, bells = null, from = 0, ringing = null, rangAt = -1e4, asked = 0;
/* decoded while the cover is showing, so the very first shake already rings */
try { new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(BELLS.buffer.slice(BELLS.byteOffset, BELLS.byteOffset + BELLS.byteLength), b => { const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .03) i++; from = Math.max(0, i / b.sampleRate - .004); bells = b; }, () => {}); } catch (e) {}
function boot() { if (ac) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  const master = ac.createGain(); master.gain.value = .3; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1700; lp.connect(master); master.connect(ac.destination);
  const n = ac.sampleRate * 1.1 | 0, ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
  const rv = ac.createConvolver(); rv.buffer = ir; const wet = ac.createGain(); wet.gain.value = .16; lp.connect(rv); rv.connect(wet); wet.connect(master); out = lp; }
export function wake() { boot(); if (ac && ac.state !== 'running') ac.resume().catch(() => {}); }
function drop(f, at = 0, g = .55, len = .3) { if (!ac || ac.state !== 'running') return; const t = ac.currentTime + at + .01, o = ac.createOscillator(), a = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * 1.55, t); o.frequency.exponentialRampToValueAtTime(f, t + .055); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .008); a.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(a); a.connect(out); o.start(t); o.stop(t + len + .05); }
const RING = .45; // close to the drops, never louder than the teacher
function ringBells() {
  if (!ac) return; const now = performance.now(); if (now - rangAt < 350) return; snd.rings++;
  if (ac.state !== 'running') { const me = ++asked; ac.resume().then(() => { if (me === asked && performance.now() - now < 500) ringBells(); }).catch(() => {}); return; }
  if (!bells) return; rangAt = now; const t = ac.currentTime;
  if (ringing) { ringing.gain.setValueAtTime(RING, t); ringing.gain.linearRampToValueAtTime(0, t + .12); }
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bells; g.gain.value = RING; s.connect(g); g.connect(ac.destination); s.start(t, from); ringing = g; s.onended = () => { if (ringing === g) ringing = null; };
}
export const snd = {
  rings: 0, press(f) { const n = snd.rings; f(); if (n === snd.rings) snd.tap(); },     // a button drops only when the globe did not ring
  tap: () => drop(330, 0, .32, .2), good: () => [523, 659, 784].forEach((f, i) => drop(f, i * .11, .5)), bad: () => [330, 262].forEach((f, i) => drop(f, i * .13, .42)),
  shake: ringBells, tick: () => drop(294, 0, .3, .18), pick: () => drop(392, 0, .3, .18), fit: () => drop(523, 0, .42),
  win: () => [392, 523, 659, 784, 659, 784].forEach((f, i) => drop(f, i * .13, .46, .36)), bell: () => [262, 262, 262].forEach((f, i) => drop(f, i * .7, .5, .8))
};
