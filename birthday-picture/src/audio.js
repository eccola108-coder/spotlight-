/* Quiet water drops. No voice for now: put voice/<id>.mp3 here later (ids = `id` in lessons.js), then tapping a sentence reads it and ▶ appears. */
let C, fx, vo, now = null, seq = 0; const V = (window.BP && window.BP.V) || {}, bufs = {};
const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
const buf = id => bufs[id] || (bufs[id] = new Promise(r => C.decodeAudioData(bytes(V[id]), r, () => r(null))));
function drop(f, t, d, v) { const o = C.createOscillator(), g = C.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * 1.3, t); o.frequency.exponentialRampToValueAtTime(f, t + .055); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(fx); o.start(t); o.stop(t + d + .03); }
export const Sound = {
  any: Object.keys(V).length > 0, has: id => !!V[id], get busy() { return !!now; },
  unlock() { if (C) { if (C.state !== 'running') C.resume(); return; } const K = window.AudioContext || window.webkitAudioContext; if (!K) return; C = new K(); C.resume(); const c = C.createDynamicsCompressor(); c.connect(C.destination); vo = C.createGain(); vo.connect(c); const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.connect(c); fx = C.createGain(); fx.gain.value = .30; fx.connect(lp); },
  drop(k) { if (!C) return; const t = C.currentTime + .01; (k === 'ok' ? [523, 587, 659] : k === 'no' ? [330, 262] : [440]).forEach((f, i) => drop(f, t + i * .13, k === 'tap' ? .16 : .32, k === 'tap' ? .28 : .62)); },
  hush() { seq++; if (now) { try { now.s.stop(); } catch (e) { } const q = now; now = null; q.each(null); } },
  async say(ids, each = () => { }) { this.hush(); ids = [].concat(ids).filter(i => V[i]); if (!ids.length || !C) return; const my = ++seq; for (const id of ids) { const b = await buf(id); if (my !== seq) return; if (!b) continue; await new Promise(r => { const s = C.createBufferSource(); s.buffer = b; s.connect(vo); s.onended = r; now = { s, each }; each(id); s.start(); }); if (my !== seq) return; each(null); await new Promise(r => setTimeout(r, 450)); if (my !== seq) return; } now = null; },
};
