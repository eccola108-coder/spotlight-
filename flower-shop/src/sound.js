// Water drops: short, low and quiet.
const Snd = (() => {
  let c, out;
  const on = () => { try { if (!c) { c = new (window.AudioContext || window.webkitAudioContext)(); out = c.createGain(); out.gain.value = .26; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1700; out.connect(f); f.connect(c.destination); } if (c.state !== 'running') c.resume(); } catch (e) { } return c; };
  const drop = (hz, at = 0, v = 1) => { if (!on()) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(hz * 1.7, t); o.frequency.exponentialRampToValueAtTime(hz, t + .05); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + .30); o.connect(g); g.connect(out); o.start(t); o.stop(t + .33); };
  return { on, tap: () => drop(330, 0, .55), good: () => { drop(392); drop(523, .11); }, bad: () => { drop(262, 0, .7); drop(208, .13, .6); }, done: () => [392, 494, 587, 784].forEach((h, i) => drop(h, i * .13, .8)) };
})();
// The book's recording speaks only when somebody asks for it: one player for a single line, one for the whole dialogue (it can pause and go on). If the tablet refuses a player, the same recording goes the way of the drops.
const Voice = (() => {
  const url = {}, bytes = id => { const s = atob(VOICE[id]), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }, link = id => url[id] = url[id] || URL.createObjectURL(new Blob([bytes(id)], { type: 'audio/mpeg' }));
  const player = () => {
    const a = new Audio(); a.preload = 'auto'; let id = null, me = null, src = null, t0 = 0, from = 0, fin = null;
    const over = () => { const f = fin; me = null; src = null; from = 0; id = null; f && f(true); };
    const spare = async (n, m) => { try { const c = Snd.on(), b = await c.decodeAudioData(bytes(n).buffer); if (me !== m) return; src = c.createBufferSource(); src.buffer = b; src.connect(c.destination); const s = src; src.onended = () => me === m && src === s && over(); t0 = c.currentTime - from; src.start(0, from); } catch (e) { if (me === m) { const f = fin; me = null; f && f(false); } } };
    a.addEventListener('ended', () => me && !src && over());
    return {
      a, get on() { return !!me; }, get t() { return !me ? from : src ? Snd.on().currentTime - t0 : a.currentTime; }, get at() { return from; },
      play(n, end) { this.pause(); if (n !== id) { id = n; from = 0; a.src = link(n); } fin = end; const m = me = {}; try { if (Math.abs(a.currentTime - from) > .05) a.currentTime = from; } catch (e) { } a.play().catch(e => me === m && e.name !== 'AbortError' && spare(n, m)); },
      pause() { if (!me) return; from = this.t; me = null; if (src) { try { src.stop(); } catch (e) { } src = null; } a.pause(); },
      stop() { this.pause(); from = 0; id = null; }
    };
  };
  const one = player(), long = player(), lamp = () => document.querySelectorAll('.speaks').forEach(e => e.classList.remove('speaks'));
  const quiet = () => { one.stop(); long.pause(); lamp(); };
  // Safari lets a page speak only after a touch: the first touch opens both players with a moment of silence
  const wake = () => { ['touchend', 'click', 'keydown'].forEach(n => removeEventListener(n, wake, true)); const n = 800, w = new DataView(new ArrayBuffer(44 + n)), t = (o, s) => [...s].forEach((c, i) => w.setUint8(o + i, c.charCodeAt(0))); t(0, 'RIFF'); w.setUint32(4, 36 + n, true); t(8, 'WAVEfmt '); w.setUint32(16, 16, true); w.setUint16(20, 1, true); w.setUint16(22, 1, true); w.setUint32(24, 8000, true); w.setUint32(28, 8000, true); w.setUint16(32, 1, true); w.setUint16(34, 8, true); t(36, 'data'); w.setUint32(40, n, true); for (let i = 0; i < n; i++) w.setUint8(44 + i, 128); const u = URL.createObjectURL(new Blob([w], { type: 'audio/wav' })); [one, long].forEach(p => { if (p.on) return; p.a.src = u; p.a.play().catch(() => { }); }); };
  ['touchend', 'click', 'keydown'].forEach(n => addEventListener(n, wake, true));
  return { has: id => !!VOICE[id], play(id, by, end) { quiet(); by && by.classList.add('speaks'); one.play(id, ok => { lamp(); end && end(ok); }); }, talk: end => { one.stop(); lamp(); long.play('dialogue', end); }, pause: () => long.pause(), reset: () => long.stop(), quiet, get talking() { return long.on; }, get time() { return long.t; }, get now() { return one.on || long.on; } };
})();
