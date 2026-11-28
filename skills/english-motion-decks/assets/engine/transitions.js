/* Transitions — five hand-built 2D slide transitions.
   feathers : a painted swoosh band sweeps the screen, carrying a flurry (canvas). Choose the motif per deck:
              window.DeckConfig = { flurry: 'feather'|'leaf'|'petal'|'snow'|'star'|'heart', flurryColors: ['#9CCB6E', …] }
   iris     : circular reveal from a focal point + expanding shock ring (clip-path)
   wave     : two liquid waves rise, a colour wave first, then the slide (animated polygon clip)
   shutter  : staggered colour slats close and open (Venetian-blind wipe)
   zoom     : cinematic push — old slide blurs forward, new slide settles in
   Each runs: run(type, {from, to, dir, stage, onReveal}) → Promise */
(function () {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ioCubic = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const ioQuart = t => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);
  const outExpo = t => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
  const theme = el => { const cs = getComputedStyle(el); const g = n => cs.getPropertyValue(n).trim(); return { bg: g('--bg'), b1: g('--b1'), b2: g('--b2'), b3: g('--b3'), accent: g('--accent'), ink: g('--ink') }; };
  const raf = fn => new Promise(res => { const t0 = performance.now(); const f = now => { if (fn(now - t0) === false) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });

  function begin(from, to, topIsTo = true) {
    to.classList.add('is-active');
    from.style.zIndex = topIsTo ? 1 : 3;
    to.style.zIndex = topIsTo ? 3 : 1;
  }
  function finish(from, to) {
    from.classList.remove('is-active');
    [from, to].forEach(s => { s.style.zIndex = ''; s.style.clipPath = ''; s.style.transform = ''; s.style.filter = ''; s.style.opacity = ''; });
    from.getAnimations().forEach(a => a.cancel());
    to.getAnimations().forEach(a => a.cancel());
  }

  /* ───────── feathers ───────── */
  const FLURRY = {
    feather(cx, col, line) {
      cx.beginPath(); cx.moveTo(0, 32); cx.bezierCurveTo(-15, 12, -13, -16, 0, -32); cx.bezierCurveTo(13, -16, 15, 12, 0, 32);
      cx.fillStyle = col; cx.fill();
      cx.strokeStyle = line; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(0, 38); cx.quadraticCurveTo(1, 0, 0, -28); cx.stroke();
      cx.globalAlpha *= 0.35; cx.beginPath();
      for (let i = -18; i < 22; i += 7) { cx.moveTo(0, i); cx.lineTo(-9, i - 7); cx.moveTo(0, i); cx.lineTo(9, i - 7); }
      cx.stroke();
    },
    leaf(cx, col, line) {
      cx.beginPath(); cx.moveTo(0, 36); cx.bezierCurveTo(-11, 14, -10, -14, 0, -38); cx.bezierCurveTo(10, -14, 11, 14, 0, 36);
      cx.fillStyle = col; cx.fill();
      cx.strokeStyle = line; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(0, 40); cx.lineTo(0, -32); cx.stroke();
      cx.globalAlpha *= 0.35; cx.beginPath(); cx.moveTo(-4, 26); cx.lineTo(-4, -20); cx.moveTo(4, 26); cx.lineTo(4, -20); cx.stroke();
    },
    petal(cx, col, line) {
      cx.beginPath(); cx.moveTo(0, 26); cx.bezierCurveTo(-22, 6, -16, -24, 0, -30); cx.bezierCurveTo(16, -24, 22, 6, 0, 26);
      cx.fillStyle = col; cx.fill(); cx.strokeStyle = line; cx.lineWidth = 1.6; cx.beginPath(); cx.moveTo(0, 22); cx.lineTo(0, -12); cx.stroke();
    },
    snow(cx, col) {
      cx.strokeStyle = col; cx.lineWidth = 4; cx.lineCap = 'round'; cx.beginPath();
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a); cx.moveTo(0, 0); cx.lineTo(c * 26, s * 26); cx.moveTo(c * 15 - s * 7, s * 15 + c * 7); cx.lineTo(c * 18, s * 18); cx.lineTo(c * 15 + s * 7, s * 15 - c * 7); }
      cx.stroke();
    },
    star(cx, col) {
      cx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 28, a = i * Math.PI / 5 - Math.PI / 2; cx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
      cx.closePath(); cx.fillStyle = col; cx.fill();
    },
    heart(cx, col) {
      cx.beginPath(); cx.moveTo(0, 22); cx.bezierCurveTo(-34, -2, -18, -34, 0, -14); cx.bezierCurveTo(18, -34, 34, -2, 0, 22); cx.fillStyle = col; cx.fill();
    },
  };
  function drawFeather(cx, x, y, s, rot, col, line) {
    const cfg = window.DeckConfig || {}, shape = typeof cfg.flurry === 'function' ? cfg.flurry : FLURRY[cfg.flurry] || FLURRY.feather;
    cx.save(); cx.translate(x, y); cx.rotate(rot); const k = s / 60; cx.scale(k, k);
    shape(cx, col, line);
    cx.restore();
  }
  function feathers({ from, to, dir, onReveal }) {
    const cv = document.getElementById('fx-canvas'), cx = cv.getContext('2d');
    const W = innerWidth, H = innerHeight, dpr = Math.min(1.5, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const T = theme(to), cols = ((window.DeckConfig || {}).flurryColors) || ['#FFFFFF', '#FFD45A', '#C9CBD4', '#FF9A4A', T.b1, '#FFF3DC'];
    const D = 1650, band = 1.7 * W, start = 1.2 * W, travel = start + band + 0.3 * W;
    const flock = Array.from({ length: Math.round(34 + W / 40) }, () => ({
      o: rnd(-0.12, 0.42) * W, y: rnd(-0.05, 1.05) * H, s: rnd(28, 78), r: rnd(0, 6.28), vr: rnd(-4, 4), c: cols[(Math.random() * cols.length) | 0],
      lag: rnd(0, 0.12), sw: rnd(0.6, 2), ph: rnd(0, 6.28), back: Math.random() < 0.35,
    }));
    let swapped = false;
    const X = x => (dir > 0 ? x : W - x);
    const edge = (lead, p, k, amp) => {
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const y = (i / 24) * H, ny = i / 24;
        pts.push([lead - Math.sin(ny * Math.PI) * W * 0.09 * k + Math.sin(ny * 7 + p * 9 + k) * W * amp, y]);
      }
      return pts;
    };
    const fillBand = (lead, tail, p, col, k) => {
      const a = edge(lead, p, k, 0.018), b = edge(tail, p, k * 0.7, 0.012).reverse();
      cx.beginPath(); a.concat(b).forEach(([x, y], i) => (i ? cx.lineTo(X(x), y) : cx.moveTo(X(x), y))); cx.closePath();
      cx.fillStyle = col; cx.fill();
    };
    return raf(t => {
      const p = clamp(t / D, 0, 1), e = ioCubic(p);
      const lead = start - travel * e, tail = lead + band;
      cx.clearRect(0, 0, W, H);
      /* soft leading shadow faked with stacked translucent bands (canvas shadowBlur on a full-screen shape is very slow) */
      cx.globalAlpha = 0.07; fillBand(lead - W * 0.05, tail + W * 0.08, p, '#1E1430', 1.3);
      cx.globalAlpha = 0.08; fillBand(lead - W * 0.022, tail + W * 0.07, p, '#1E1430', 1.25);
      cx.globalAlpha = 1;
      fillBand(lead, tail + W * 0.06, p, T.accent, 1.2);
      fillBand(lead + W * 0.03, tail + W * 0.03, p, T.b1, 1);
      fillBand(lead + W * 0.09, tail, p, T.bg, 0.8);
      if (!swapped && lead + W * 0.09 < -W * 0.06 && tail > W * 1.08) { swapped = true; onReveal(); begin(from, to); from.classList.remove('is-active'); }
      flock.forEach(f => {
        const ee = ioCubic(clamp(p - f.lag, 0, 1)), l = start - travel * ee;
        const x = (f.back ? l + band + f.o * 0.6 : l + f.o) + Math.sin(t / 300 * f.sw + f.ph) * 18;
        const y = f.y + Math.sin(t / 420 + f.ph) * 30 - ee * 60;
        if (x < -100 || x > W + 100) return;
        cx.globalAlpha = 0.95;
        drawFeather(cx, X(x), y, f.s, f.r + (t / 1000) * f.vr * (dir > 0 ? 1 : -1), f.c, 'rgba(40,30,50,.28)');
      });
      cx.globalAlpha = 1;
      if (p >= 1) { cx.clearRect(0, 0, W, H); if (!swapped) { onReveal(); begin(from, to); } finish(from, to); return false; }
    });
  }

  /* ───────── iris ───────── */
  function iris({ from, to, dir, stage, onReveal }) {
    const top = dir > 0 ? to : from, under = dir > 0 ? from : to;
    const [ox, oy] = (top.dataset.origin || '960,540').split(',').map(Number);
    begin(from, to, dir > 0);
    onReveal();
    const T = theme(top);
    const ring = document.createElement('div');
    ring.className = 'iris-ring';
    ring.style.left = ox + 'px'; ring.style.top = oy + 'px'; ring.style.borderColor = T.accent;
    stage.appendChild(ring);
    const D = 1300, ease = 'cubic-bezier(.77,0,.18,1)';
    const small = `circle(0px at ${ox}px ${oy}px)`, big = `circle(2400px at ${ox}px ${oy}px)`;
    const a = top.animate([{ clipPath: dir > 0 ? small : big }, { clipPath: dir > 0 ? big : small }], { duration: D, easing: ease, fill: 'both' });
    const b = under.animate(dir > 0
      ? [{ transform: 'none', filter: 'brightness(1)' }, { transform: 'scale(.9)', filter: 'brightness(.7)' }]
      : [{ transform: 'scale(.9)', filter: 'brightness(.7)' }, { transform: 'none', filter: 'brightness(1)' }], { duration: D, easing: ease, fill: 'both' });
    const r = ring.animate([{ transform: 'scale(0)', opacity: 1, borderWidth: '18px' }, { transform: 'scale(20)', opacity: 0, borderWidth: '1px' }],
      { duration: D * 0.9, delay: dir > 0 ? 120 : D * 0.35, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
    return Promise.all([a.finished, b.finished, r.finished]).then(() => { ring.remove(); finish(from, to); });
  }

  /* ───────── wave ───────── */
  function wave({ from, to, dir, stage, onReveal }) {
    begin(from, to);
    onReveal();
    const T = theme(to);
    const layer = document.createElement('div');
    layer.style.cssText = `position:absolute;left:-3000px;top:-3000px;width:7920px;height:7080px;z-index:2;pointer-events:none;background:linear-gradient(${dir > 0 ? 0 : 180}deg, ${T.accent}, ${T.b1})`;
    stage.appendChild(layer);
    const D = 1500, O = 3000;
    const poly = (p, phase, ox, oy) => {
      // ox/oy: coordinate offset for the element's own box
      const level = dir > 0 ? 1080 + 260 - p * (1080 + 700) : -260 + p * (1080 + 700);
      const amp = 70 * Math.sin(p * Math.PI) + 8;
      const pts = [];
      for (let i = 0; i <= 32; i++) {
        const x = -O + (i / 32) * (1920 + 2 * O);
        const y = level + Math.sin(x / 260 + phase) * amp + Math.sin(x / 113 - phase * 1.7) * amp * 0.35;
        pts.push(`${(x + ox).toFixed(1)}px ${(y + oy).toFixed(1)}px`);
      }
      const edgeY = dir > 0 ? 1080 + O : -O;
      pts.push(`${(1920 + O + ox)}px ${edgeY + oy}px`, `${(-O + ox)}px ${edgeY + oy}px`);
      return `polygon(${pts.join(',')})`;
    };
    return raf(t => {
      const p = clamp(t / D, 0, 1);
      const pl = ioQuart(clamp(p / 0.82, 0, 1)), ps = ioQuart(clamp((p - 0.16) / 0.84, 0, 1));
      layer.style.clipPath = poly(pl, t / 260, O, O);
      to.style.clipPath = poly(ps, t / 230 + 1.3, 0, 0);
      if (p >= 1) { layer.remove(); finish(from, to); return false; }
    });
  }

  /* ───────── shutter ───────── */
  function shutter({ from, to, dir, onReveal }) {
    const host = document.getElementById('slats');
    const T = theme(to), cols = [T.b1, T.accent, T.b2, T.bg, T.b3, T.b1, T.accent, T.b2];
    host.innerHTML = cols.map(c => `<i style="background:${c}"></i>`).join('');
    const slats = [...host.children], n = slats.length;
    const order = i => (dir > 0 ? i : n - 1 - i);
    const D = 560, S = 48;
    const closeA = slats.map((s, i) => s.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }],
      { duration: D, delay: order(i) * S, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'both', composite: 'replace' }));
    slats.forEach((s, i) => { s.style.transformOrigin = i % 2 ? '50% 100%' : '50% 0%'; });
    from.animate([{ transform: 'none' }, { transform: `translateX(${dir > 0 ? -80 : 80}px) scale(.97)` }], { duration: D + n * S, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'both' });
    return Promise.all(closeA.map(a => a.finished)).then(() => {
      begin(from, to); onReveal(); from.classList.remove('is-active');
      slats.forEach((s, i) => { s.style.transformOrigin = i % 2 ? '50% 0%' : '50% 100%'; });
      const openA = slats.map((s, i) => s.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }],
        { duration: D + 40, delay: order(i) * S, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'both' }));
      to.animate([{ transform: `translateX(${dir > 0 ? 80 : -80}px) scale(.97)` }, { transform: 'none' }], { duration: D + n * S + 200, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
      return Promise.all(openA.map(a => a.finished));
    }).then(() => { closeA.forEach(a => a.cancel()); host.innerHTML = ''; finish(from, to); });
  }

  /* ───────── zoom ───────── */
  function zoom({ from, to, dir, onReveal }) {
    begin(from, to);
    onReveal();
    const a = from.animate([{ transform: 'none', opacity: 1, filter: 'blur(0px)' }, { transform: `scale(${dir > 0 ? 1.18 : 0.82})`, opacity: 0, filter: 'blur(10px)' }],
      { duration: 950, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'both' });
    const b = to.animate([{ transform: `scale(${dir > 0 ? 0.82 : 1.18})`, opacity: 0, filter: 'blur(10px)' }, { transform: 'none', opacity: 1, filter: 'blur(0px)' }],
      { duration: 1250, delay: 200, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
    return Promise.all([a.finished, b.finished]).then(() => finish(from, to));
  }

  function fade({ from, to, onReveal }) {
    begin(from, to); onReveal();
    const b = to.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, fill: 'both' });
    return b.finished.then(() => finish(from, to));
  }

  const MAP = { feathers, iris, wave, shutter, zoom, fade };
  window.Transitions = {
    run(type, opts) { return (reduce ? fade : MAP[type] || zoom)(opts); },
    types: Object.keys(MAP),
  };
})();
