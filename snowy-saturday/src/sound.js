/* quiet water drops in the games; real sleigh bells every time the globe is shaken; the teacher's own recordings: twelve words and four winter sounds
   (bells: "Sleigh bells.wav" by The Midnite Wolf, Wikimedia Commons, CC0) */
import BELLS from '../../new-year/sounds/sleigh-bells.mp3'; import VOICE from 'virtual:voice';
let ac, out, bells = null, from = 0, ringing = null, rangAt = -1e4, asked = 0;
const words = {}; let saying = null, air = null;
/* everything is decoded while the cover is showing, so the very first shake already rings */
try {
  const dec = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100), read = (bytes, f) => dec.decodeAudioData(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), f, () => {});
  read(BELLS, b => { const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .03) i++; from = Math.max(0, i / b.sampleRate - .004); bells = b; });
  Object.keys(VOICE).forEach(id => read(Uint8Array.from(atob(VOICE[id]), c => c.charCodeAt(0)), b => { words[id] = b; }));
} catch (e) {}
function boot() { if (ac) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  const master = ac.createGain(); master.gain.value = .3; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1700; lp.connect(master); master.connect(ac.destination);
  const n = ac.sampleRate * 1.1 | 0, ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
  const rv = ac.createConvolver(); rv.buffer = ir; const wet = ac.createGain(); wet.gain.value = .16; lp.connect(rv); rv.connect(wet); wet.connect(master); out = lp; }
export function wake() { boot(); if (ac && ac.state !== 'running') ac.resume().catch(() => {}); }
const on = () => ac && ac.state === 'running';
function drop(f, at = 0, g = .55, len = .3) { if (!on()) return; const t = ac.currentTime + at + .01, o = ac.createOscillator(), a = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * 1.55, t); o.frequency.exponentialRampToValueAtTime(f, t + .055); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .008); a.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(a); a.connect(out); o.start(t); o.stop(t + len + .05); }
const RING = .4; // close to the drops, never louder than the voice
function ringBells() {
  if (!ac) return; const now = performance.now(); if (now - rangAt < 350) return; snd.rings++;
  if (ac.state !== 'running') { const me = ++asked; ac.resume().then(() => { if (me === asked && performance.now() - now < 500) ringBells(); }).catch(() => {}); return; }
  if (!bells) return; rangAt = now; const t = ac.currentTime;
  if (ringing) { ringing.gain.setValueAtTime(RING, t); ringing.gain.linearRampToValueAtTime(0, t + .12); }
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bells; g.gain.value = RING; s.connect(g); g.connect(ac.destination); s.start(t, from); ringing = g; s.onended = () => { if (ringing === g) ringing = null; };
}
const quiet = (o, d) => { if (!o) return; const t = ac.currentTime; o.g.gain.cancelScheduledValues(t); o.g.gain.setValueAtTime(o.g.gain.value, t); o.g.gain.linearRampToValueAtTime(0, t + d); o.s.stop(t + d + .02); };
/* one recording at a time; turning the page stops it. Gives back how long it lasts (0 = nothing sounds) */
function hush() { quiet(saying, .06); quiet(air, .25); saying = air = null; }
function play(id, v, soft) { const s = ac.createBufferSource(), g = ac.createGain(), me = { s, g }, t = ac.currentTime + .01; s.buffer = words[id]; if (soft) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .5); } else g.gain.value = v; s.connect(g); g.connect(ac.destination); s.start(t); s.onended = () => { if (saying === me) saying = null; if (air === me) air = null; }; return me; }
function say(id) { if (!on() || !words[id]) return 0; hush(); saying = play(id, 1); return words[id].duration; }
/* the wind, the fire or the bells of a picture, far away behind the word */
function around(id) { if (!on() || !words[id] || saying) return; quiet(air, .1); air = play(id, .3, true); }
export const snd = {
  say, hush, around, has: id => !!words[id], recorded: id => id in VOICE,
  rings: 0, press(f) { const n = snd.rings; f(); if (n === snd.rings) snd.tap(); },     // a button drops only when the globe did not ring
  tap: () => drop(330, 0, .32, .2), good: () => [523, 659, 784].forEach((f, i) => drop(f, i * .11, .5)), bad: () => [330, 262].forEach((f, i) => drop(f, i * .13, .42)),
  shake: ringBells, pick: () => drop(392, 0, .3, .18), fit: () => drop(523, 0, .42), win: () => [392, 523, 659, 784, 659, 784].forEach((f, i) => drop(f, i * .13, .46, .36)), get now() { return saying ? 1 : 0; }
};
