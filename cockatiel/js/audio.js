/* Whistle — a tiny cockatiel-voice synthesiser (Web Audio). No samples: pure tones with pitch glides,
   vibrato and soft breath, routed through an analyser so the visuals and the bird's beak can follow the sound. */
(function () {
  'use strict';
  let ctx = null, master, analyser, comp;

  function ensure() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.32;
      comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
      analyser = ctx.createAnalyser(); analyser.fftSize = 2048; analyser.smoothingTimeConstant = 0.6;
      master.connect(comp); comp.connect(analyser); analyser.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  /* one whistle stroke: frequency path [[t, hz], ...] relative to t0 */
  function stroke(t0, path, opts = {}) {
    const dur = path[path.length - 1][0];
    const osc = ctx.createOscillator(), g = ctx.createGain();
    const vib = ctx.createOscillator(), vibG = ctx.createGain();
    const h2 = ctx.createOscillator(), h2g = ctx.createGain();
    osc.type = 'sine'; h2.type = 'sine';
    vib.frequency.value = opts.vibRate || 7.5; vibG.gain.value = opts.vib || 18;
    vib.connect(vibG); vibG.connect(osc.frequency);
    osc.frequency.setValueAtTime(path[0][1], t0); h2.frequency.setValueAtTime(path[0][1] * 2, t0);
    for (let i = 1; i < path.length; i++) {
      osc.frequency.exponentialRampToValueAtTime(path[i][1], t0 + path[i][0]);
      h2.frequency.exponentialRampToValueAtTime(path[i][1] * 2, t0 + path[i][0]);
    }
    const peak = opts.gain || 0.5, a = Math.min(0.03, dur * 0.2), r = Math.min(0.06, dur * 0.3);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + a);
    g.gain.setValueAtTime(peak, t0 + dur - r);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    h2g.gain.value = 0.06;
    osc.connect(g); h2.connect(h2g); h2g.connect(g); g.connect(master);
    [osc, vib, h2].forEach(o => { o.start(t0); o.stop(t0 + dur + 0.05); });
  }

  const SONGS = {
    wolf(t) {
      stroke(t, [[0, 1250], [0.26, 2900]], { gain: 0.55, vib: 6 });
      stroke(t + 0.42, [[0, 1500], [0.2, 3200], [0.62, 1150]], { gain: 0.55, vib: 10 });
      return 1.15;
    },
    contact(t) {
      let x = t;
      for (let i = 0; i < 3; i++) {
        stroke(x, [[0, 2300], [0.07, 3500], [0.18, 2500]], { gain: 0.5, vib: 40, vibRate: 22 });
        stroke(x + 0.22, [[0, 3100], [0.1, 2200]], { gain: 0.4, vib: 30, vibRate: 22 });
        x += 0.62;
      }
      return x - t;
    },
    tune(t) {
      const N = [1568, 1760, 2093, 1760, 2349, 2093, 1760, 1568, 1319, 1568, 2093];
      const D = [0.22, 0.22, 0.34, 0.18, 0.4, 0.22, 0.22, 0.34, 0.22, 0.26, 0.6];
      let x = t;
      N.forEach((f, i) => {
        const prev = i ? N[i - 1] : f * 0.9;
        stroke(x, [[0, prev * 0.98], [0.05, f], [D[i], f * (i === N.length - 1 ? 1.06 : 1)]], { gain: 0.45, vib: i === N.length - 1 ? 34 : 12 });
        x += D[i] + 0.04;
      });
      // closing trill
      for (let k = 0; k < 6; k++) stroke(x + k * 0.07, [[0, 2600], [0.06, 3000]], { gain: 0.3, vib: 0 });
      return x - t + 0.5;
    },
  };

  function play(name) {
    if (!ensure()) return 0;
    const fn = SONGS[name] || SONGS.wolf;
    return fn(ctx.currentTime + 0.05);
  }

  const buf = new Uint8Array(2048), fbuf = new Uint8Array(1024);
  function level() {
    if (!analyser) return 0;
    analyser.getByteTimeDomainData(buf);
    let s = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; s += v * v; }
    return Math.sqrt(s / buf.length);
  }
  function wave() { if (analyser) analyser.getByteTimeDomainData(buf); return analyser ? buf : null; }
  function spectrum() { if (analyser) analyser.getByteFrequencyData(fbuf); return analyser ? fbuf : null; }
  function chirp() { if (!ensure()) return; stroke(ctx.currentTime + 0.01, [[0, 2400], [0.06, 3400], [0.12, 2800]], { gain: 0.22, vib: 30, vibRate: 20 }); }

  window.Whistle = { play, level, wave, spectrum, chirp, get ready() { return !!ctx; } };
})();
