/* ../motion-kit/engine/sfx.js */
/* Sfx — tiny synthesised UI sounds + English pronunciation (no audio files, works offline).
   Sfx.pop() · Sfx.correct() · Sfx.wrong() · Sfx.whoosh() · Sfx.tone(path, opts)
   Sfx.speak(text, { rate, lang })  → Promise; prefers a British voice (en-GB), falls back to any English voice.
   Sfx.level() → current output loudness 0..1 (drive a mascot's mouth with mascot.setAudioLevel(level * k)).
   Sounds only start after a user gesture (browser autoplay rules), which is fine: they are all click feedback. */
(function () {
  'use strict';
  let ctx = null, master, analyser;
  const buf = new Uint8Array(1024);
  function ensure() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.28;
      analyser = ctx.createAnalyser(); analyser.fftSize = 1024;
      master.connect(analyser); analyser.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  /* one pitched stroke: path = [[t, hz], ...] */
  function tone(path, { type = 'sine', gain = 0.5, vib = 0, delay = 0 } = {}) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + 0.01 + delay, dur = path[path.length - 1][0];
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(path[0][1], t0);
    path.slice(1).forEach(([t, f]) => o.frequency.exponentialRampToValueAtTime(f, t0 + t));
    if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 18; lg.gain.value = vib; l.connect(lg); lg.connect(o.frequency); l.start(t0); l.stop(t0 + dur + 0.05); }
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.02, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  const pop = () => tone([[0, 520], [0.09, 900]], { gain: 0.35 });
  const correct = () => { tone([[0, 660], [0.12, 660]], { type: 'triangle', gain: 0.4 }); tone([[0, 990], [0.22, 990]], { type: 'triangle', gain: 0.4, delay: 0.11 }); };
  const wrong = () => tone([[0, 220], [0.28, 150]], { type: 'sawtooth', gain: 0.12 });
  const whoosh = () => tone([[0, 300], [0.25, 1200]], { type: 'sine', gain: 0.12 });

  let voice = null;
  function pickVoice() {
    const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
    voice = vs.find(v => /en-GB/i.test(v.lang) && /female|Serena|Kate|Martha|Google UK English Female/i.test(v.name))
      || vs.find(v => /en-GB/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
  }
  if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function speak(text, { rate = 0.85, lang } = {}) {
    return new Promise(res => {
      if (!window.speechSynthesis) return res(false);
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      if (voice) u.voice = voice;
      u.lang = lang || (voice ? voice.lang : 'en-GB'); u.rate = rate; u.pitch = 1.05;
      u.onend = () => res(true); u.onerror = () => res(false);
      speechSynthesis.speak(u);
    });
  }
  function level() {
    if (!analyser) return 0;
    analyser.getByteTimeDomainData(buf);
    let s = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; s += v * v; }
    return Math.sqrt(s / buf.length);
  }
  window.Sfx = { tone, pop, correct, wrong, whoosh, speak, level, get ready() { return !!ctx; } };
})();
