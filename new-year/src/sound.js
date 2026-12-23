/* quiet water drops in the games; real sleigh bells every time the globe is shaken; Santa says the word on its slide
   (bells: "Sleigh bells.wav" by The Midnite Wolf, Wikimedia Commons, CC0;
    Santa: ElevenLabs voice "Mr. Claus - The Classic Jolly Santa", spoken from the British transcription, one file per word in voice/) */
import BELLS from '../sounds/sleigh-bells.mp3'; import VOICE from 'virtual:voice';
let ac, out, bells = null, from = 0, ringing = null, rangAt = -1e4, asked = 0;
/* everything is decoded while the cover is showing, so the very first shake already rings */
const words = {}; let saying = null;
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
function drop(f, at = 0, g = .55, len = .3) { if (!ac || ac.state !== 'running') return; const t = ac.currentTime + at + .01, o = ac.createOscillator(), a = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * 1.55, t); o.frequency.exponentialRampToValueAtTime(f, t + .055); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .008); a.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(a); a.connect(out); o.start(t); o.stop(t + len + .05); }
const RING = .45; // close to the drops, never louder than the teacher
function ringBells() {
  if (!ac) return; const now = performance.now(); if (now - rangAt < 350) return; snd.rings++;
  if (ac.state !== 'running') { const me = ++asked; ac.resume().then(() => { if (me === asked && performance.now() - now < 500) ringBells(); }).catch(() => {}); return; }
  if (!bells) return; rangAt = now; const t = ac.currentTime;
  if (ringing) { ringing.gain.setValueAtTime(RING, t); ringing.gain.linearRampToValueAtTime(0, t + .12); }
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bells; g.gain.value = RING; s.connect(g); g.connect(ac.destination); s.start(t, from); ringing = g; s.onended = () => { if (ringing === g) ringing = null; };
}
/* one word at a time; turning the page stops it. Gives back how long the word lasts (0 = nothing sounds) */
function hush() { if (!saying) return; const { s, g } = saying, t = ac.currentTime; saying = null; g.gain.setValueAtTime(1, t); g.gain.linearRampToValueAtTime(0, t + .06); s.stop(t + .08); }
function say(id) {
  if (!ac || ac.state !== 'running' || !words[id]) return 0; hush();
  const s = ac.createBufferSource(), g = ac.createGain(), me = { s, g }; s.buffer = words[id]; s.connect(g); g.connect(ac.destination); s.start(ac.currentTime + .01); saying = me;
  s.onended = () => { if (saying === me) saying = null; }; return s.buffer.duration;
}
export const snd = {
  say, hush, has: id => !!words[id], recorded: id => id in VOICE,   // recorded = will sound as soon as the sound is awake
  rings: 0, press(f) { const n = snd.rings; f(); if (n === snd.rings) snd.tap(); },     // a button drops only when the globe did not ring
  tap: () => drop(330, 0, .32, .2), good: () => [523, 659, 784].forEach((f, i) => drop(f, i * .11, .5)), bad: () => [330, 262].forEach((f, i) => drop(f, i * .13, .42)),
  shake: ringBells, tick: () => drop(294, 0, .3, .18), pick: () => drop(392, 0, .3, .18), fit: () => drop(523, 0, .42),
  win: () => [392, 523, 659, 784, 659, 784].forEach((f, i) => drop(f, i * .13, .46, .36)), bell: () => [262, 262, 262].forEach((f, i) => drop(f, i * .7, .5, .8))
};
