// Water drops: short, low and quiet.
const Snd = (() => {
  let c, out;
  const on = () => { try { if (!c) { c = new (window.AudioContext || window.webkitAudioContext)(); out = c.createGain(); out.gain.value = .26; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1700; out.connect(f); f.connect(c.destination); } if (c.state !== 'running') c.resume(); } catch (e) { } return c; };
  const drop = (hz, at = 0, v = 1) => { if (!on()) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(hz * 1.7, t); o.frequency.exponentialRampToValueAtTime(hz, t + .05); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + .30); o.connect(g); g.connect(out); o.start(t); o.stop(t + .33); };
  return { on, tap: () => drop(330, 0, .55), good: () => { drop(392); drop(523, .11); }, bad: () => { drop(262, 0, .7); drop(208, .13, .6); }, done: () => [392, 494, 587, 784].forEach((h, i) => drop(h, i * .13, .8)), light: () => drop(440, 0, .6) };
})();
// The voice speaks only when somebody asks for it. One player for everything; if the tablet refuses it, the same recording goes the way of the drops.
const Voice = (() => {
  const a = new Audio(), url = {}; let now = null, src = null; a.preload = 'auto';
  const bytes = id => { const s = atob(VOICE[id].split(',')[1]), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
  const lamp = () => document.querySelectorAll('.speaks').forEach(e => e.classList.remove('speaks'));
  const stop = () => { now = null; lamp(); a.pause(); if (src) { try { src.stop(); } catch (e) { } src = null; } };
  const spare = async (id, me) => { try { const c = Snd.on(), b = await c.decodeAudioData(bytes(id).buffer); if (now !== me) return; src = c.createBufferSource(); src.buffer = b; src.connect(c.destination); src.onended = () => now === me && stop(); src.start(); } catch (e) { if (now === me) stop(); } };
  const play = (id, by) => { stop(); if (!VOICE[id]) return; const me = now = {}; by && by.classList.add('speaks'); url[id] = url[id] || URL.createObjectURL(new Blob([bytes(id)], { type: 'audio/mpeg' })); a.src = url[id]; a.play().catch(e => now === me && e.name !== 'AbortError' && spare(id, me)); };
  a.addEventListener('ended', stop);
  // Safari lets a page speak only after a touch: the first touch opens the player with a moment of silence
  const wake = () => { ['touchend', 'click', 'keydown'].forEach(n => removeEventListener(n, wake, true)); if (now) return; const n = 800, w = new DataView(new ArrayBuffer(44 + n)), t = (o, s) => [...s].forEach((c, i) => w.setUint8(o + i, c.charCodeAt(0))); t(0, 'RIFF'); w.setUint32(4, 36 + n, true); t(8, 'WAVEfmt '); w.setUint32(16, 16, true); w.setUint16(20, 1, true); w.setUint16(22, 1, true); w.setUint32(24, 8000, true); w.setUint32(28, 8000, true); w.setUint16(32, 1, true); w.setUint16(34, 8, true); t(36, 'data'); w.setUint32(40, n, true); for (let i = 0; i < n; i++) w.setUint8(44 + i, 128); a.src = URL.createObjectURL(new Blob([w], { type: 'audio/wav' })); a.play().catch(() => { }); };
  ['touchend', 'click', 'keydown'].forEach(n => addEventListener(n, wake, true));
  document.addEventListener('visibilitychange', () => document.hidden && stop());
  return { has: id => !!VOICE[id], play, stop, get now() { return !!now; } };
})();
