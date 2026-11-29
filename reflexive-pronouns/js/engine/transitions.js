/* ../motion-kit/engine/transitions.js */
/* Transitions — five hand-built 2D slide transitions, tuned for iPad: they only animate transform, opacity and one
   circular clip, never filters (blur/brightness) or giant per-frame polygons, so the GPU does the work.
   feathers : a painted swoosh band sweeps the screen, carrying a flurry of feathers / leaves / sparkles (canvas; DeckConfig.flurry)
   iris     : circular reveal from a focal point + expanding ring (clip-path circle)
   wave     : a two-tone liquid curtain rises over the screen and carries the new slide in (pure transforms)
   shutter  : staggered colour slats close and open (Venetian-blind wipe)
   zoom     : cinematic push — old slide flies forward and fades, new slide settles in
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
  /* flurry motif, configurable per deck:  window.DeckConfig.flurry = { shapes: ['leaf','feather','star'], colors: [...] }
     leaf    : a bamboo leaf (long, pointed, with a midrib and parallel veins)
     feather : a soft contour feather with a quill and barbs (cockatiel)
     star    : a four-point sparkle */
  function drawFeather(cx, x, y, s, rot, col, line, shape) {
    cx.save(); cx.translate(x, y); cx.rotate(rot); const k = s / 60; cx.scale(k, k);
    if (shape === 'star') {
      cx.beginPath(); cx.moveTo(0, -30); cx.bezierCurveTo(4, -8, 8, -4, 30, 0); cx.bezierCurveTo(8, 4, 4, 8, 0, 30);
      cx.bezierCurveTo(-4, 8, -8, 4, -30, 0); cx.bezierCurveTo(-8, -4, -4, -8, 0, -30); cx.fillStyle = col; cx.fill(); cx.restore(); return;
    }
    if (shape === 'feather') {
      cx.beginPath(); cx.moveTo(0, 40); cx.bezierCurveTo(-16, 18, -15, -18, 2, -40); cx.bezierCurveTo(15, -16, 14, 18, 0, 40);
      cx.fillStyle = col; cx.fill();
      cx.strokeStyle = line; cx.lineWidth = 2.4; cx.beginPath(); cx.moveTo(0, 46); cx.quadraticCurveTo(2, 0, 2, -36); cx.stroke();
      cx.globalAlpha *= 0.4; cx.lineWidth = 1.6; cx.beginPath();
      for (let i = -24; i < 30; i += 9) { cx.moveTo(1.5, i); cx.lineTo(-9, i + 7); cx.moveTo(1.5, i); cx.lineTo(10, i + 6); }
      cx.stroke(); cx.restore(); return;
    }
    cx.beginPath(); cx.moveTo(0, 36); cx.bezierCurveTo(-11, 14, -10, -14, 0, -38); cx.bezierCurveTo(10, -14, 11, 14, 0, 36);
    cx.fillStyle = col; cx.fill();
    cx.strokeStyle = line; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(0, 40); cx.lineTo(0, -32); cx.stroke();
    cx.globalAlpha *= 0.35; cx.beginPath(); cx.moveTo(-4, 26); cx.lineTo(-4, -20); cx.moveTo(4, 26); cx.lineTo(4, -20);
    cx.stroke(); cx.restore();
  }
  function feathers({ from, to, dir, onReveal }) {
    const cv = document.getElementById('fx-canvas'), cx = cv.getContext('2d');
    const W = innerWidth, H = innerHeight, dpr = Math.min(1.25, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const T = theme(to), FL = (window.DeckConfig && window.DeckConfig.flurry) || {};
    const cols = FL.colors || ['#9CCB6E', '#6FAE52', '#4F8C3E', '#C8E6A0', '#B7DC8E', '#86BF68'], shapes = FL.shapes || ['leaf'];
    const D = 1650, band = 1.7 * W, start = 1.2 * W, travel = start + band + 0.3 * W;
    const flock = Array.from({ length: Math.round(22 + W / 64) }, () => ({
      o: rnd(-0.12, 0.42) * W, y: rnd(-0.05, 1.05) * H, s: rnd(28, 78), r: rnd(0, 6.28), vr: rnd(-4, 4), c: cols[(Math.random() * cols.length) | 0],
      lag: rnd(0, 0.12), sw: rnd(0.6, 2), ph: rnd(0, 6.28), back: Math.random() < 0.35, k: shapes[(Math.random() * shapes.length) | 0],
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
        drawFeather(cx, X(x), y, f.s, f.r + (t / 1000) * f.vr * (dir > 0 ? 1 : -1), f.c, 'rgba(40,30,50,.28)', f.k);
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
      ? [{ transform: 'none', opacity: 1 }, { transform: 'scale(.92)', opacity: 0.55 }]
      : [{ transform: 'scale(.92)', opacity: 0.55 }, { transform: 'none', opacity: 1 }], { duration: D, easing: ease, fill: 'both' });
    const r = ring.animate([{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(16)', opacity: 0 }],
      { duration: D * 0.9, delay: dir > 0 ? 120 : D * 0.35, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
    return Promise.all([a.finished, b.finished, r.finished]).then(() => { ring.remove(); finish(from, to); });
  }

  /* ───────── wave ───────── */
  /* a tall two-tone curtain with wavy edges rises (or falls, going back) across the screen; the slides swap while it
     covers everything. Only transforms are animated: the curtain itself and a sideways drift of its wave pattern. */
  function curtainSVG(id, top, bottom) {
    const edge = (y, amp, ph) => { let d = ''; for (let i = 0; i <= 16; i++) { const x = i * 125; d += `${i ? 'L' : 'M'}${x} ${(y + Math.sin(i * 1.1 + ph) * amp + Math.sin(i * 2.3 + ph) * amp * 0.35).toFixed(1)}`; } return d; };
    const up = edge(120, 46, 0), down = edge(1280, 46, 2).replace(/^M/, 'L').split('L').filter(Boolean).reverse().map(p => 'L' + p).join('');
    return `<svg viewBox="0 0 2000 1400" preserveAspectRatio="none" style="position:absolute;left:0;top:0;width:200%;height:100%"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><path d="${up}${down}Z" fill="url(#${id})"/></svg>`;
  }
  function wave({ from, to, dir, onReveal }) {
    const T = theme(to), H = innerHeight, CH = H * 1.45;
    const host = document.createElement('div');
    host.className = 'wave-layer';
    const mk = (cls, a, b, lead) => {
      const c = document.createElement('div');
      c.style.cssText = `position:absolute;left:0;top:0;width:100%;height:${CH}px;overflow:hidden;will-change:transform;transform:translateY(${dir > 0 ? H : -CH}px)`;
      c.innerHTML = `<div style="position:absolute;inset:0;will-change:transform">${curtainSVG(cls, dir > 0 ? a : b, dir > 0 ? b : a)}</div>`;
      host.appendChild(c);
      return { c, inner: c.firstChild, lead };
    };
    const back = mk('wv-b', T.b1, T.b2 || T.b1, 0), front = mk('wv-f', T.accent, T.bg, 1);
    document.body.appendChild(host);
    const D = 1500, ease = 'cubic-bezier(.65,0,.35,1)';
    const s0 = dir > 0 ? H : -CH, s1 = dir > 0 ? -CH : H;
    const anims = [];
    [[back, 0], [front, 130]].forEach(([L, delay]) => {
      anims.push(L.c.animate([{ transform: `translateY(${s0}px)` }, { transform: `translateY(${s1}px)` }], { duration: D, delay, easing: ease, fill: 'both' }));
      anims.push(L.inner.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${dir > 0 ? -25 : 25}%)` }], { duration: D + delay, easing: 'linear', fill: 'both' }));
    });
    to.animate([{ transform: `translateY(${dir > 0 ? 60 : -60}px) scale(.98)` }, { transform: 'none' }], { duration: 900, delay: D * 0.5 + 130, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    return new Promise(res => setTimeout(res, D * 0.5 + 130)).then(() => {
      begin(from, to); onReveal(); from.classList.remove('is-active');
      return Promise.all(anims.map(a => a.finished));
    }).then(() => { host.remove(); finish(from, to); });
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
    const a = from.animate([{ transform: 'none', opacity: 1 }, { transform: `scale(${dir > 0 ? 1.14 : 0.86})`, opacity: 0 }],
      { duration: 850, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'both' });
    const b = to.animate([{ transform: `scale(${dir > 0 ? 0.86 : 1.14})`, opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 1200, delay: 180, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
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
