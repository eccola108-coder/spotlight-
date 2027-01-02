// Quiet, low water drops; nothing else. Feedback stays under about 900 Hz, master 0.3.
import { VOICES } from './content.js';
import { assetURL, hasAsset } from './assets.js';
let ac = null, out = null, send = null, noise = null, tail = null;
// the noise for the light reverb is made in a quiet moment, so the first tap is not slowed down
function makeTail() { if (tail) return tail; const n = 32000; tail = [0, 1].map(() => { const d = new Float32Array(n); let e = 1; const k = Math.pow(0.0015, 1 / n); for (let i = 0; i < n; i++) { d[i] = (Math.random() * 2 - 1) * e; e *= k; } return d; }); return tail; }
setTimeout(makeTail, 1200);

export function unlock() {
  try {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      const master = ac.createGain(); master.gain.value = 0.3;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.Q.value = 0.3;
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
      lp.connect(comp); comp.connect(master); master.connect(ac.destination);
      const T = makeTail(), ir = ac.createBuffer(2, T[0].length, ac.sampleRate); T.forEach((d, c) => ir.getChannelData(c).set(d));
      const conv = ac.createConvolver(); conv.buffer = ir;
      const wet = ac.createGain(); wet.gain.value = 0.22;
      conv.connect(wet); wet.connect(lp);
      out = lp; send = conv;
      noise = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.08), ac.sampleRate);
      const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  } catch (e) { ac = null; }
}
function drop(f, t, vol = 0.5, len = 0.34) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(f * 1.32, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.055); o.frequency.exponentialRampToValueAtTime(f * 0.97, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g); g.connect(out); g.connect(send);
  o.start(t); o.stop(t + len + 0.05);
}
const play = (fn) => { if (!ac || ac.state !== 'running') return; try { fn(ac.currentTime + 0.01); } catch (e) { /* silent */ } };
export const sfx = {
  tap: () => play((t) => drop(330, t, 0.22, 0.2)),
  right: () => play((t) => { drop(392, t, 0.42); drop(523, t + 0.11, 0.44, 0.42); }),
  wrong: () => play((t) => { drop(330, t, 0.36); drop(247, t + 0.16, 0.38, 0.42); }),
  done: () => play((t) => { [330, 392, 494, 587].forEach((f, i) => drop(f, t + i * 0.13, 0.42, 0.5)); drop(659, t + 0.58, 0.36, 0.8); }),
  // the reel: a soft wooden tick
  tick: (v = 1) => play((t) => {
    const s = ac.createBufferSource(); s.buffer = noise;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 620 + Math.random() * 60; bp.Q.value = 2.2;
    const g = ac.createGain(); g.gain.setValueAtTime(0.5 * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    s.connect(bp); bp.connect(g); g.connect(out); s.start(t); s.stop(t + 0.06);
    const o = ac.createOscillator(), h = ac.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(210, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.05);
    h.gain.setValueAtTime(0.34 * v, t); h.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    o.connect(h); h.connect(out); o.start(t); o.stop(t + 0.09);
  }),
  latch: () => play((t) => {
    const o = ac.createOscillator(), h = ac.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(98, t + 0.09);
    h.gain.setValueAtTime(0.7, t); h.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    o.connect(h); h.connect(out); o.start(t); o.stop(t + 0.16);
  }),
};

// voices: only on demand, and only if a recording exists
let au = null;
export const hasVoice = (id) => !!VOICES[id] || hasAsset('voice-' + id);
export async function say(id) {
  if (!hasVoice(id)) return false;
  const src = VOICES[id] || (await assetURL('voice-' + id));
  if (!src) return false;
  hush();
  au = new Audio(src);
  au.play().catch(() => {});
  return true;
}
export function hush() { if (au) { au.pause(); au = null; } }
