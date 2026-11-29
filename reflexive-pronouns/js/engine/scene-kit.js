/* ../motion-kit/engine/scene-kit.js */
/* Scene kit — helpers for per-slide motion graphics (load before your scenes.js).
   window.Kit: $, $$, clamp, lerp, rnd, mix, svgEl, smoothPath, fitCanvas, later, every, hold, dispose, star, spring
   A scene is registered as  Scenes['slide-id'] = { init(slide), enter(slide), leave(slide), frame(t, dt), resize() }
   · init   runs once at boot (build SVG, wire buttons)            · enter runs when the slide is revealed
   · leave  runs after the slide is gone (reset state)             · frame runs every animation frame while visible
   Timers made with Kit.later / Kit.every are cleared automatically when the slide leaves. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const hex = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join(''); };
  const svgEl = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };

  /* Catmull-Rom spline through points → smooth cubic path (great for maps, timelines, flight routes) */
  function smoothPath(pts, closed, tension = 0.5) {
    const n = pts.length, P = i => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2), k = tension / 3;
      d += `C${(p1[0] + (p2[0] - p0[0]) * k).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) * k).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) * k).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) * k).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d + (closed ? 'Z' : '');
  }

  /* size a canvas that lives inside the scaled stage; cap the pixel ratio (soft visuals don't need 2×) */
  function fitCanvas(cv, cap = 2) {
    const cs = getComputedStyle(cv), cssW = parseFloat(cs.width), cssH = parseFloat(cs.height);
    const r = clamp((window.devicePixelRatio || 1) * (window.Deck ? Deck.scale : 1), 0.5, cap);
    const w = Math.round(cssW * r), h = Math.round(cssH * r);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const cx = cv.getContext('2d'); cx.setTransform(r, 0, 0, r, 0, 0);
    return { cx, w: cssW, h: cssH };
  }

  /* timers bound to a slide */
  const bag = new WeakMap();
  const hold = (slide, fn) => { if (!bag.has(slide)) bag.set(slide, []); bag.get(slide).push(fn); };
  const later = (slide, ms, fn) => { const id = setTimeout(fn, ms); hold(slide, () => clearTimeout(id)); return id; };
  const every = (slide, ms, fn) => { const id = setInterval(fn, ms); hold(slide, () => clearInterval(id)); return id; };
  const dispose = slide => { (bag.get(slide) || []).forEach(f => f()); bag.set(slide, []); };

  /* 4-point sparkle path, handy for decorating illustrations */
  const star = (x, y, s, fill = '#FFC93C') => `<path d="M${x} ${y - s}C${x + s * .15} ${y - s * .3} ${x + s * .3} ${y - s * .15} ${x + s} ${y}C${x + s * .3} ${y + s * .15} ${x + s * .15} ${y + s * .3} ${x} ${y + s}C${x - s * .15} ${y + s * .3} ${x - s * .3} ${y + s * .15} ${x - s} ${y}C${x - s * .3} ${y - s * .15} ${x - s * .15} ${y - s * .3} ${x} ${y - s}Z" fill="${fill}"/>`;

  /* ── recipe: labelled callouts with self-drawing leader lines ──
     callouts: elements .callout with data-anchor="x,y" in the mascot's own viewBox units, data-part for highlight()
     mascot:   { el, left, top, width, viewW }  (its stage position and viewBox width, e.g. 500) */
  function leaders(svg, callouts, mascot) {
    const k = mascot.width / (mascot.viewW || 500);
    const items = callouts.map(c => {
      const [ax, ay] = c.dataset.anchor.split(',').map(Number);
      const left = parseFloat(c.style.left), top = parseFloat(c.style.top), right = left > 960;
      const sx = right ? left - 6 : left + (c.offsetWidth || 400) + 6, sy = top + 48;
      const ex = mascot.left + ax * k, ey = mascot.top + ay * k, dx = (ex - sx) * 0.55;
      const path = svgEl('path', { d: `M${sx} ${sy}C${sx + dx} ${sy} ${ex - dx * 0.4} ${ey} ${ex} ${ey}` }, svg);
      const start = svgEl('circle', { cx: sx, cy: sy, r: 4.5, fill: 'currentColor', opacity: 0.5 }, svg);
      const on = () => {
        items.forEach(it => { it.c.classList.remove('on'); it.path.classList.remove('on'); });
        c.classList.add('on'); path.classList.add('on');
        if (mascot.el && mascot.el.highlight) mascot.el.highlight(c.dataset.part || null);
        if (mascot.el && mascot.el.lookAt) mascot.el.lookAt(right ? 0.55 : -0.55, (top - 560) / 700);
      };
      const off = () => { c.classList.remove('on'); path.classList.remove('on'); if (mascot.el && mascot.el.highlight) mascot.el.highlight(null); if (mascot.el && mascot.el.lookAt) mascot.el.lookAt(null); };
      c.addEventListener('pointerenter', () => { items.manual = true; on(); });
      c.addEventListener('pointerleave', off);
      return { c, path, start, on, off };
    });
    /* call from scene.enter: draws the lines, then tours the labels until the presenter hovers one */
    items.enter = slide => {
      items.manual = false;
      items.forEach((it, i) => { it.off(); Motion.draw(it.path, 900 + i * 90, 900, slide); });
      let i = 0;
      later(slide, 2600, () => { const step = () => { if (!items.manual) items[i++ % items.length].on(); }; step(); every(slide, 1900, step); });
    };
    return items;
  }

  /* ── recipe: 2D flip card (scaleX squash, no 3D). card = .flip with two .flip__face children ── */
  function flip(card, force) {
    const open = force != null ? force : !card.classList.contains('open');
    if (open === card.classList.contains('open')) return;
    card.classList.toggle('open', open);
    const [front, back] = card.children, out = open ? front : back, inn = open ? back : front, sp = Motion.spring(170, 15);
    out.animate([{ transform: 'none' }, { transform: 'scaleX(0) skewY(4deg)' }], { duration: 200, easing: 'cubic-bezier(.55,0,1,.45)', fill: 'forwards' }).finished
      .then(() => inn.animate([{ transform: 'scaleX(0) skewY(-4deg)' }, { transform: 'none' }], { duration: sp.duration, easing: sp.easing, fill: 'forwards' }));
    card.animate([{ transform: 'none' }, { transform: 'translateY(-14px) scale(1.03)' }, { transform: 'none' }], { duration: 600, easing: Motion.EASE.out });
  }
  const unflip = card => { card.classList.remove('open'); [...card.children].forEach(f => f.getAnimations().forEach(a => a.cancel())); };

  /* ── recipe: physics confetti of feathers, dots and ribbons on a stage-sized canvas ── */
  function confetti(canvas, colors = ['#FFD45A', '#FF8E3C', '#E2551E', '#B9BBC4', '#FFFFFF', '#8DB89C', '#FF6B8B', '#7A5AD9']) {
    let parts = [], c = null, dirty = false;
    return {
      fit() { c = fitCanvas(canvas, 1.25); },
      burst(x, y, n = 60) {
        for (let i = 0; i < n; i++) {
          const a = rnd(-Math.PI * 0.95, -Math.PI * 0.05), v = rnd(380, 1100);
          parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(0, 6.28), vr: rnd(-8, 8), s: rnd(10, 24), c: colors[(Math.random() * colors.length) | 0], k: Math.random() < 0.45 ? 'f' : Math.random() < 0.5 ? 'd' : 's', life: rnd(2.4, 3.6), ph: rnd(0, 6) });
        }
      },
      clear() { parts = []; if (c) c.cx.clearRect(0, 0, c.w, c.h); },
      frame(t, dt) {
        if (!c) return;
        const { cx, w, h } = c;
        if (!parts.length) { if (dirty) { cx.clearRect(0, 0, w, h); dirty = false; } return; }
        dirty = true; cx.clearRect(0, 0, w, h);
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i];
          p.life -= dt; if (p.life <= 0 || p.y > h + 60) { parts.splice(i, 1); continue; }
          const drag = p.k === 'f' ? 2.6 : 1.2;
          p.vx *= 1 - drag * dt; p.vy = p.vy * (1 - drag * dt) + (p.k === 'f' ? 260 : 900) * dt;
          if (p.k === 'f') p.vx += Math.sin(t * 3 + p.ph) * 140 * dt;
          p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
          cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.globalAlpha = Math.min(1, p.life * 1.5); cx.fillStyle = p.c;
          if (p.k === 'f') { const k = p.s / 30; cx.scale(k, k * Math.cos(t * 4 + p.ph)); cx.beginPath(); cx.moveTo(0, 16); cx.bezierCurveTo(-8, 6, -7, -8, 0, -16); cx.bezierCurveTo(7, -8, 8, 6, 0, 16); cx.fill(); }
          else if (p.k === 'd') { cx.beginPath(); cx.arc(0, 0, p.s * 0.28, 0, 6.28); cx.fill(); }
          else { cx.scale(1, Math.cos(t * 6 + p.ph)); cx.fillRect(-p.s * 0.35, -p.s * 0.18, p.s * 0.7, p.s * 0.36); }
          cx.restore();
        }
      },
    };
  }

  window.Scenes = window.Scenes || {};
  window.Kit = { $, $$, clamp, lerp, rnd, mix, svgEl, smoothPath, fitCanvas, later, every, hold, dispose, star, leaders, flip, unflip, confetti, spring: (k, d) => Motion.spring(k, d) };
})();
