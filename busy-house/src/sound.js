// Water drops: short, low and quiet.
const Snd = (() => {
  let c, out;
  const on = () => { try { if (!c) { c = new (window.AudioContext || window.webkitAudioContext)(); out = c.createGain(); out.gain.value = .26; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1700; out.connect(f); f.connect(c.destination); } if (c.state !== 'running') c.resume(); } catch (e) { } return c; };
  const drop = (hz, at = 0, v = 1) => { if (!on()) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(hz * 1.7, t); o.frequency.exponentialRampToValueAtTime(hz, t + .05); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + .30); o.connect(g); g.connect(out); o.start(t); o.stop(t + .33); };
  return { on, tap: () => drop(330, 0, .55), good: () => { drop(392); drop(523, .11); }, bad: () => { drop(262, 0, .7); drop(208, .13, .6); }, done: () => [392, 494, 587, 784].forEach((h, i) => drop(h, i * .13, .8)), light: () => drop(440, 0, .6) };
})();
const Voice = (() => { let a; return { has: id => !!VOICE[id], play(id) { if (a) a.pause(); if (VOICE[id]) { a = new Audio(VOICE[id]); a.play().catch(() => { }); } } }; })();
