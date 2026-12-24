/* The teacher's recording of Aunt Lucy (one track, played from any second), quiet water drops in the games and real sleigh bells on the turn of a page
   (bells: "Sleigh bells.wav" by The Midnite Wolf, Wikimedia Commons, CC0) */
import BELLS from '../../new-year/sounds/sleigh-bells.mp3'; import LUCY from '../audio/lucy.mp3';
import { LIPS, TOTAL } from './data.js';
let ac, out, bells = null, track = null, from = 0, ringing = null, rangAt = -1e4, asked = 0;
/* everything is decoded while the cover is showing, so the first tap already sounds */
try {
  const dec = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100), read = (b, f) => dec.decodeAudioData(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), f, () => {});
  read(BELLS, b => { const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .03) i++; from = Math.max(0, i / b.sampleRate - .004); bells = b; }); read(LUCY, b => { track = b; });
} catch (e) {}
function boot() { if (ac) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  const master = ac.createGain(); master.gain.value = .3; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1700; lp.connect(master); master.connect(ac.destination);
  const n = ac.sampleRate * 1.1 | 0, ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
  const rv = ac.createConvolver(); rv.buffer = ir; const wet = ac.createGain(); wet.gain.value = .16; lp.connect(rv); rv.connect(wet); wet.connect(master); out = lp; }
export function wake() { boot(); if (ac && ac.state !== 'running') ac.resume().catch(() => {}); }
const on = () => ac && ac.state === 'running';
function drop(f, at = 0, g = .55, len = .3) { if (!on()) return; const t = ac.currentTime + at + .01, o = ac.createOscillator(), a = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * 1.55, t); o.frequency.exponentialRampToValueAtTime(f, t + .055); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .008); a.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(a); a.connect(out); o.start(t); o.stop(t + len + .05); }
const RING = .34;
function ringBells() {
  if (!ac) return; const now = performance.now(); if (now - rangAt < 350) return; snd.rings++;
  if (ac.state !== 'running') { const me = ++asked; ac.resume().then(() => { if (me === asked && performance.now() - now < 500) ringBells(); }).catch(() => {}); return; }
  if (!bells) return; rangAt = now; const t = ac.currentTime; if (ringing) { ringing.gain.setValueAtTime(RING, t); ringing.gain.linearRampToValueAtTime(0, t + .12); }
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bells; g.gain.value = RING; s.connect(g); g.connect(ac.destination); s.start(t, from); ringing = g; s.onended = () => { if (ringing === g) ringing = null; };
}
export const snd = { rings: 0, press(f) { const n = snd.rings; f(); if (n === snd.rings) snd.tap(); }, tap: () => drop(330, 0, .32, .2), good: () => [523, 659, 784].forEach((f, i) => drop(f, i * .11, .5)), bad: () => [330, 262].forEach((f, i) => drop(f, i * .13, .42)), shake: ringBells, pick: () => drop(392, 0, .3, .18), fit: () => drop(523, 0, .42), win: () => [392, 523, 659, 784, 659, 784].forEach((f, i) => drop(f, i * .13, .46, .36)) };

/* ---------- Aunt Lucy's voice ---------- */
let src = null, t0 = 0, a0 = 0, b0 = TOTAL, clock = null, done = null, timer = 0;
const real = () => performance.now() / 1000, tick = () => clock === 'ac' ? ac.currentTime : real();
export const voice = {
  t: 0, on: false,
  /* from a (may be less than 0: silence first) to b; end() only when it came to the end by itself */
  play(a, b = TOTAL, end) { voice.pause(); a0 = a; b0 = b; done = end || null; voice.on = true; clock = on() && track ? 'ac' : 'real'; const wait = Math.max(0, -a), st = Math.max(0, a), len = Math.min(b, TOTAL) - st;
    if (clock === 'ac') { const now = ac.currentTime + .03; t0 = now; if (len > 0) { const s = ac.createBufferSource(), g = ac.createGain(), t = now + wait; s.buffer = track; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .012); g.gain.setValueAtTime(1, t + Math.max(.02, len - .035)); g.gain.linearRampToValueAtTime(0, t + len); s.connect(g); g.connect(ac.destination); s.start(t, st, len + .02); src = { s, g }; } } else t0 = real();
    clearInterval(timer); timer = setInterval(() => { if (voice.on && voice.now() >= b0) { const f = done; voice.pause(); voice.t = b0; f && f(); } }, 40); },
  now() { if (!voice.on) return voice.t; /* the sound may have stopped by itself (a call, another app) */ return Math.min(b0, a0 + Math.max(0, tick() - t0)); },
  pause() { if (voice.on) voice.t = voice.now(); voice.on = false; clearInterval(timer); if (src) { const { s, g } = src; src = null; try { const t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .04); s.stop(t + .06); } catch (e) {} } },
  /* how wide the mouth is open at this moment */
  lip() { if (!voice.on) return 0; const x = voice.now() * 25; if (x < 0 || x >= LIPS.length - 1) return 0; const i = x | 0, k = x - i; return (LIPS[i] * (1 - k) + LIPS[i + 1] * k) / 9; }
};
