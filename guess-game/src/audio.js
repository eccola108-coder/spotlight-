/* Voices and quiet water drops on one clock, so one button can pause it all. */
let C, out, vo, fx, Q = null, seq = 0, paused = false; const bufs = {}, V = window.GM.V;
const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
const buf = id => bufs[id] || (bufs[id] = new Promise(r => C.decodeAudioData(bytes(V[id]), r, () => { delete bufs[id]; r(null); })));
const gain = (v, to) => { const g = C.createGain(); g.gain.value = v; g.connect(to); return g; };
function note(f, t, d, v, f0) { const o = C.createOscillator(), g = C.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f, t + .055); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(fx); o.start(t); o.stop(t + d + .03); }
export const Sound = {
  get busy() { return !!Q; }, get paused() { return paused; },
  unlock() { if (C) { if (!paused && C.state !== 'running') C.resume(); return; } const K = window.AudioContext || window.webkitAudioContext; if (!K) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { } C = new K(); C.resume(); out = C.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 3; out.connect(C.destination); vo = gain(1, out); const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.connect(out); fx = gain(.30, lp); (async () => { for (const id in V) { await buf(id); await new Promise(r => setTimeout(r, 8)); } })(); },
  /* read clips one after another; each(id) when one begins, each(null) when it ends */
  async say(ids, { gap = .7, wait = 0, each, end } = {}) { this.hush(); this.unlock(); if (!C || !ids.length) { end && end(); return; } paused = false; C.resume(); const my = ++seq, B = await Promise.all(ids.map(buf)); if (my !== seq) return; let t = C.currentTime + .05 + wait; const it = []; ids.forEach((id, i) => { if (!B[i]) return; const s = C.createBufferSource(); s.buffer = B[i]; s.connect(vo); s.start(t); it.push({ id, s, t, e: t + B[i].duration }); t += B[i].duration + gap; }); Q = { it, i: -1, on: false, each, end }; },
  hush() { seq++; if (Q) { const q = Q; Q = null; for (const x of q.it) try { x.s.stop(); } catch (e) { } q.each && q.each(null); } if (paused) { paused = false; C && C.resume(); } },
  pause(v) { if (!C) return; paused = v; v ? C.suspend() : C.resume(); },
  tick() { if (!Q) return; const n = C.currentTime, a = Q.it; if (Q.i >= 0 && Q.on && n > a[Q.i].e) { Q.on = false; Q.each && Q.each(null); if (Q && Q.i === a.length - 1) { const e = Q.end; Q = null; e && e(); return; } } if (Q && Q.i + 1 < a.length && n >= a[Q.i + 1].t) { Q.i++; Q.on = true; Q.each && Q.each(a[Q.i].id); } },
  drop(k) { if (!C || paused) return; const t = C.currentTime + .01; (k === 'ok' ? [523, 587, 659] : k === 'no' ? [330, 262] : [440]).forEach((f, i) => note(f, t + i * .13, k === 'tap' ? .16 : .32, k === 'tap' ? .28 : .62, f * 1.3)); },
};
