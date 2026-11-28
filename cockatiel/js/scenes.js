/* Scenes — per-slide motion graphics & interactivity.
   Each scene: { init(slide), enter(slide), leave(slide), frame(t, dt) } — all optional. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const svgEl = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const hex = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join(''); };
  const spring = (k, d) => Motion.spring(k, d);

  /* timers bound to a slide, cleared on leave */
  const bag = new WeakMap();
  const hold = (slide, dispose) => { if (!bag.has(slide)) bag.set(slide, []); bag.get(slide).push(dispose); };
  const later = (slide, ms, fn) => { const id = setTimeout(fn, ms); hold(slide, () => clearTimeout(id)); return id; };
  const every = (slide, ms, fn) => { const id = setInterval(fn, ms); hold(slide, () => clearInterval(id)); return id; };
  const dispose = slide => { (bag.get(slide) || []).forEach(f => f()); bag.set(slide, []); };

  /* Catmull-Rom → cubic bezier path */
  function smoothPath(pts, closed, tension = 0.5) {
    const n = pts.length, P = i => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2), k = tension / 3;
      const c1 = [p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k];
      const c2 = [p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k];
      d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d + (closed ? 'Z' : '');
  }

  /* hi-dpi canvas sizing inside the scaled stage */
  function fitCanvas(cv) {
    const cssW = parseFloat(getComputedStyle(cv).width), cssH = parseFloat(getComputedStyle(cv).height);
    const r = clamp((window.devicePixelRatio || 1) * (window.Deck ? Deck.scale : 1), 0.5, 2);
    const w = Math.round(cssW * r), h = Math.round(cssH * r);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const cx = cv.getContext('2d'); cx.setTransform(r, 0, 0, r, 0, 0);
    return { cx, w: cssW, h: cssH };
  }

  const Scenes = {};

  /* ═════════ 1 · HERO ═════════ */
  Scenes['s-hero'] = {
    enter(slide) {
      const bird = $('#hero-bird');
      later(slide, 1700, () => { bird.chirp(); bird.emit('sparkle', 3); });
      const acts = [() => bird.bob(2.2), () => bird.chirp(), () => bird.wave(), () => bird.heartWings(1.6), () => { bird.chirp(); bird.hop(); }, () => bird.shake()];
      let i = 0;
      every(slide, 4200, () => acts[i++ % acts.length]());
    },
  };

  /* ═════════ 2 · MEET ═════════ */
  Scenes['s-meet'] = {
    enter(slide) {
      const bird = $('#meet-bird');
      const sp = spring(90, 10);
      Motion.track(slide, bird.animate([{ transform: 'translateY(520px)' }, { transform: 'none' }], { duration: sp.duration, easing: sp.easing, delay: 1300, fill: 'both' }));
      later(slide, 1900, () => { bird.chirp(); bird.wave(); });
      every(slide, 5200, () => (Math.random() < 0.5 ? bird.chirp() : bird.bob(1.8)));
      /* taxonomy line */
      const line = $('.taxo__line path', slide);
      if (line) Motion.draw(line, 600, 1400, slide);
    },
  };

  /* ═════════ 3 · ANATOMY ═════════ */
  Scenes['s-anatomy'] = {
    init(slide) {
      const svg = $('#ana-lines'), bird = $('#ana-bird');
      const bx = 700, by = 334, k = 520 / 500;
      this.items = $$('.callout', slide).map((c, i) => {
        const [ax, ay] = c.dataset.anchor.split(',').map(Number);
        const left = parseFloat(c.style.left), top = parseFloat(c.style.top), right = c.classList.contains('right');
        const sx = right ? left - 6 : left + 400 + 6, sy = top + 48;
        const ex = bx + ax * k, ey = by + ay * k;
        const dx = (ex - sx) * 0.55;
        const g = svgEl('g', {}, svg);
        const path = svgEl('path', { d: `M${sx} ${sy}C${sx + dx} ${sy} ${ex - dx * 0.4} ${ey} ${ex} ${ey}` }, g);
        const ring = svgEl('circle', { class: 'ring', cx: ex, cy: ey, r: 9 }, g);
        const dot = svgEl('circle', { class: 'dot', cx: ex, cy: ey, r: 7 }, g);
        const start = svgEl('circle', { cx: sx, cy: sy, r: 4.5, fill: 'currentColor', opacity: .5 }, g);
        const on = () => {
          this.items.forEach(it => { it.c.classList.remove('on'); it.path.classList.remove('on'); });
          c.classList.add('on'); path.classList.add('on');
          bird.highlight(c.dataset.part);
          bird.lookAt(right ? 0.55 : -0.55, (top - 560) / 700);
        };
        c.addEventListener('pointerenter', () => { this.manual = true; on(); });
        c.addEventListener('pointerleave', () => { c.classList.remove('on'); path.classList.remove('on'); bird.highlight(null); bird.lookAt(null); });
        return { c, path, ring, dot, start, on, g };
      });
    },
    enter(slide) {
      this.manual = false;
      this.items.forEach((it, i) => {
        it.c.classList.remove('on'); it.path.classList.remove('on');
        Motion.draw(it.path, 900 + i * 90, 900, slide);
        [it.dot, it.ring, it.start].forEach(el => Motion.track(slide, el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 1500 + i * 90, fill: 'both' })));
      });
      let i = 0;
      later(slide, 2600, () => {
        const step = () => { if (this.manual) return; this.items[i % this.items.length].on(); i++; };
        step(); every(slide, 1900, step);
      });
    },
    leave() { $('#ana-bird').highlight(null); $('#ana-bird').lookAt(null); },
  };

  /* ═════════ 4 · CREST MOOD ═════════ */
  const MOODS = {
    alert: ['Alert & curious', 'Crest shoots straight up: a new toy, a strange sound, or a cheery “hello!”.'],
    calm: ['Relaxed & content', 'Crest rests softly back at a gentle angle. All is well in the flock.'],
    happy: ['Happy & affectionate', 'Soft crest, squinty eyes, fluffed cheeks. Head scratches, please!'],
    angry: ['Upset or frightened', 'Crest pinned flat to the head, often with a hiss. Time to give space.'],
    sleepy: ['Sleepy', 'Crest droops, feathers puff up, a foot may tuck in. Lights out soon.'],
  };
  Scenes['s-mood'] = {
    init(slide) {
      const svg = $('#gauge');
      const cx = 218 + 251, cy = 360 + 104, R = 330;
      this.c = [cx, cy];
      const pt = (deg, r) => { const a = deg * Math.PI / 180; return [cx + Math.sin(a) * r, cy - Math.cos(a) * r]; };
      const arc = (a0, a1, r) => { const [x0, y0] = pt(a0, r), [x1, y1] = pt(a1, r); return `M${x0} ${y0}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`; };
      const zones = [[-42, -3, '#FFC94D', 'Alert'], [0, 40, '#7FD1AE', 'Relaxed'], [43, 92, '#FF6B6B', 'Upset']];
      this.zonePaths = zones.map(([a0, a1, col, label]) => {
        const p = svgEl('path', { class: 'zone', d: arc(a0, a1, R), stroke: col, 'stroke-opacity': .85 }, svg);
        const mid = (a0 + a1) / 2, [tx, ty] = pt(mid, R + 52);
        const t = svgEl('text', { x: tx, y: ty, 'text-anchor': 'middle', 'dominant-baseline': 'middle', transform: `rotate(${mid} ${tx} ${ty})` }, svg);
        t.textContent = label;
        return p;
      });
      for (let a = -40; a <= 90; a += 10) { const [x0, y0] = pt(a, R - 30), [x1, y1] = pt(a, R - 44); svgEl('line', { class: 'tick', x1: x0, y1: y0, x2: x1, y2: y1 }, svg); }
      this.needle = svgEl('g', {}, svg);
      svgEl('line', { class: 'needle', x1: cx, y1: cy - 150, x2: cx, y2: cy - R + 20 }, this.needle);
      svgEl('circle', { class: 'knob', cx, cy: cy - R, r: 15 }, this.needle);
      svgEl('circle', { cx, cy: cy - R, r: 6, fill: '#221C3D' }, this.needle);
      this.bird = $('#mood-bird');
      $$('.mood-chip', slide).forEach(b => b.addEventListener('click', () => { this.auto = false; this.set(b.dataset.mood, true); }));
    },
    set(m, user) {
      const slide = $('#s-mood');
      this.mood = m;
      this.bird.setMood(m);
      if (m === 'alert') this.bird.chirp();
      if (m === 'happy') { this.bird.bob(1.8); this.bird.emit('heart', 2); }
      if (m === 'angry') { this.bird.emit('puff', 3); }
      $$('.mood-chip', slide).forEach(b => b.setAttribute('aria-pressed', b.dataset.mood === m));
      const [title, text] = MOODS[m];
      const h = $('#mood-title'), p = $('#mood-text');
      [h, p].forEach((el, i) => {
        el.animate([{ opacity: 1, transform: 'none', filter: 'blur(0)' }, { opacity: 0, transform: 'translateY(-14px)', filter: 'blur(6px)' }], { duration: 220, easing: 'ease-in', fill: 'forwards' })
          .finished.then(() => {
            el.textContent = i ? text : title;
            el.animate([{ opacity: 0, transform: 'translateY(18px)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 600, delay: i * 70, easing: Motion.EASE.out, fill: 'forwards' });
          });
      });
      const bar = $('#mood-bar');
      bar.getAnimations().forEach(a => a.cancel());
      if (!user && this.auto) bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 3600, easing: 'linear', fill: 'forwards' });
    },
    enter(slide) {
      this.auto = true;
      this.zonePaths.forEach((p, i) => Motion.draw(p, 500 + i * 220, 900, slide));
      const order = ['alert', 'calm', 'happy', 'angry', 'sleepy'];
      let i = 0;
      later(slide, 1100, () => {
        this.set(order[i++]);
        every(slide, 3600, () => { if (this.auto) this.set(order[i++ % order.length]); });
      });
    },
    leave() { this.bird.setMood('calm'); },
    frame() {
      const v = this.bird._s ? this.bird._s.crest.v : 18;
      const ang = clamp(3 + v * 0.96, -48, 98);
      this.needle.setAttribute('transform', `rotate(${ang.toFixed(2)} ${this.c[0]} ${this.c[1]})`);
    },
  };

  /* ═════════ 5 · OUTBACK MAP ═════════ */
  const COAST = [[142.5, -10.7], [143.8, -14.0], [145.3, -15.0], [145.4, -16.9], [146.3, -19.0], [148.8, -20.3], [150.6, -22.4], [151.3, -23.9], [153.1, -25.4], [153.6, -28.2], [153.0, -31.0], [151.5, -32.9], [151.2, -33.9], [150.2, -35.8], [149.9, -37.5], [147.8, -37.9], [146.3, -39.1], [144.9, -38.1], [143.5, -38.8], [141.0, -38.1], [139.7, -37.2], [139.1, -35.7], [138.1, -35.6], [138.5, -34.8], [138.1, -34.2], [137.6, -35.0], [136.9, -35.2], [137.4, -34.0], [137.8, -32.6], [137.0, -33.6], [135.9, -34.7], [135.2, -33.6], [134.2, -32.9], [133.6, -32.1], [131.1, -31.5], [128.9, -31.7], [126.0, -32.3], [123.9, -33.6], [121.9, -33.9], [119.4, -34.4], [117.9, -35.0], [116.2, -34.9], [115.1, -34.4], [115.0, -33.5], [115.6, -33.3], [115.75, -32.0], [115.0, -30.0], [114.6, -28.8], [114.1, -27.7], [113.2, -26.1], [113.6, -24.9], [113.4, -23.0], [114.1, -21.8], [115.1, -21.6], [116.8, -20.7], [118.6, -20.3], [121.0, -19.5], [122.2, -18.0], [122.9, -16.4], [123.6, -17.2], [124.4, -16.2], [125.2, -15.0], [126.2, -13.9], [126.9, -13.8], [127.9, -14.5], [128.2, -14.9], [129.4, -14.9], [129.8, -13.8], [130.3, -12.9], [130.8, -12.4], [131.9, -11.3], [132.6, -11.5], [134.0, -11.9], [135.3, -12.1], [136.6, -11.9], [136.9, -12.4], [136.0, -13.4], [135.5, -14.6], [135.8, -15.3], [136.8, -15.9], [138.0, -16.7], [139.4, -17.4], [140.8, -17.5], [141.4, -16.4], [141.6, -14.5], [141.6, -12.6], [142.0, -11.0]];
  const TAS = [[144.6, -40.7], [146.0, -41.1], [148.3, -40.9], [148.3, -42.2], [147.9, -43.2], [146.8, -43.6], [145.9, -43.4], [145.2, -42.2], [144.7, -41.3]];
  const proj = ([lon, lat]) => [70 + (lon - 112) * 24.5 * 0.885, 40 + (-lat - 10) * 24.5];
  Scenes['s-outback'] = {
    init() {
      const svg = $('#map');
      const defs = svgEl('defs', {}, svg);
      const pat = svgEl('pattern', { id: 'dots', width: 13, height: 13, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(30)' }, defs);
      svgEl('circle', { cx: 6.5, cy: 6.5, r: 3.2, fill: '#C9531F' }, pat);
      const rg = svgEl('radialGradient', { id: 'rangefade', cx: proj([134.5, -25])[0], cy: proj([134.5, -25])[1], r: 470, gradientUnits: 'userSpaceOnUse' }, defs);
      svgEl('stop', { offset: 0, 'stop-color': '#fff' }, rg); svgEl('stop', { offset: .55, 'stop-color': '#fff', 'stop-opacity': .9 }, rg); svgEl('stop', { offset: .9, 'stop-color': '#fff', 'stop-opacity': 0 }, rg);
      const mask = svgEl('mask', { id: 'rangemask' }, defs);
      svgEl('rect', { x: 0, y: 0, width: 1060, height: 920, fill: 'url(#rangefade)' }, mask);
      const landD = smoothPath(COAST.map(proj), true, 0.5), tasD = smoothPath(TAS.map(proj), true, 0.6);
      const clip = svgEl('clipPath', { id: 'landclip' }, defs);
      svgEl('path', { d: landD }, clip);
      this.shadow = svgEl('path', { class: 'land-shadow', d: landD + tasD, transform: 'translate(10 16)' }, svg);
      this.land = svgEl('path', { class: 'land', d: landD }, svg);
      this.tas = svgEl('path', { class: 'land', d: tasD }, svg);
      this.range = svgEl('g', { 'clip-path': 'url(#landclip)', mask: 'url(#rangemask)' }, svg);
      svgEl('rect', { x: 0, y: 0, width: 1060, height: 920, fill: 'url(#dots)', opacity: .75 }, this.range);
      /* outback texture: soft dunes */
      const dunes = svgEl('g', { 'clip-path': 'url(#landclip)', opacity: .22, fill: 'none', stroke: '#C9531F', 'stroke-width': 2, 'stroke-linecap': 'round' }, svg);
      for (let i = 0; i < 9; i++) { const y = 330 + i * 34, x = 260 + (i % 3) * 60; svgEl('path', { d: `M${x} ${y}q40 -14 80 0t80 0t80 0`, }, dunes); }
      this.title = svgEl('text', { x: proj([133.5, -21.6])[0], y: proj([133.5, -21.6])[1], 'text-anchor': 'middle', class: 'label', style: 'font-size:22px;letter-spacing:.5em;fill:#3A2418;opacity:.55' }, svg);
      this.title.textContent = 'AUSTRALIA';
      /* waterholes */
      this.water = svgEl('g', {}, svg);
      [[137.3, -28.4], [134.4, -24.6], [145.5, -31.0], [119.6, -22.6], [136.6, -19.6], [143.2, -22.9]].forEach(([lo, la], i) => {
        const [x, y] = proj([lo, la]);
        for (let r = 0; r < 2; r++) svgEl('circle', { class: 'water', cx: x, cy: y, r: 14, style: `animation-delay:${-(i * 0.7 + r * 1.5)}s` }, this.water);
        svgEl('circle', { cx: x, cy: y, r: 5, fill: '#3E8FB0' }, this.water);
      });
      /* cities */
      this.cities = svgEl('g', {}, svg);
      [['Darwin', 130.84, -12.46, 1], ['Alice Springs', 133.88, -23.7, 1], ['Perth', 115.86, -31.95, 1], ['Sydney', 151.21, -33.87, -1], ['Melbourne', 144.96, -37.81, -1], ['Brisbane', 153.03, -27.47, -1]].forEach(([n, lo, la, side]) => {
        const [x, y] = proj([lo, la]);
        const g = svgEl('g', {}, this.cities);
        svgEl('circle', { class: 'city', cx: x, cy: y, r: 6 }, g);
        svgEl('circle', { cx: x, cy: y, r: 11, fill: 'none', stroke: '#3A2418', 'stroke-width': 1.5, opacity: .5 }, g);
        const t = svgEl('text', { class: 'label', x: x + side * 18, y: y + 6, 'text-anchor': side > 0 ? 'start' : 'end' }, g);
        t.textContent = n;
      });
      /* compass + scale */
      const [cx0, cy0] = [965, 760];
      const comp = svgEl('g', { transform: `translate(${cx0} ${cy0})` }, svg);
      svgEl('circle', { r: 46, fill: 'none', stroke: '#3A2418', 'stroke-width': 2, opacity: .35 }, comp);
      this.compass = svgEl('g', {}, comp);
      svgEl('path', { d: 'M0-40L9 0 0 40-9 0Z', fill: '#3A2418', opacity: .25 }, this.compass);
      svgEl('path', { d: 'M0-40L9 0H-9Z', fill: '#C9531F' }, this.compass);
      const nt = svgEl('text', { class: 'label', x: 0, y: -56, 'text-anchor': 'middle' }, comp); nt.textContent = 'N';
      const sb = svgEl('g', { transform: 'translate(780 870)' }, svg);
      svgEl('path', { d: 'M0 0H119M0-8V8M119-8V8', stroke: '#3A2418', 'stroke-width': 3, fill: 'none' }, sb);
      const st = svgEl('text', { class: 'label', x: 140, y: 6 }, sb); st.textContent = '500 km';
      /* flock flight path + birds */
      const loop = [[121.5, -21], [128, -17.8], [136, -18.6], [142.5, -23], [146, -29.5], [141, -32], [133.5, -29], [126.5, -27.5], [120.5, -24.8]].map(proj);
      this.route = svgEl('path', { d: smoothPath(loop, true, 0.55), fill: 'none', stroke: '#3A2418', 'stroke-width': 2, 'stroke-dasharray': '2 12', 'stroke-linecap': 'round', opacity: .35 }, svg);
      this.routeLen = this.route.getTotalLength ? this.route.getTotalLength() : 1;
      this.flockG = svgEl('g', { class: 'flock' }, svg);
      this.flock = Array.from({ length: 8 }, (_, i) => {
        const g = svgEl('g', {}, this.flockG);
        svgEl('path', { d: 'M-8 0L-30 3-29 7-6 4Z', fill: '#5C5E6A', stroke: '#3A2418', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, g);
        svgEl('ellipse', { cx: 0, cy: 0, rx: 13, ry: 8, fill: '#9294A0', stroke: '#3A2418', 'stroke-width': 1.8 }, g);
        svgEl('path', { d: 'M12-8Q15-17 9-20M14-7Q19-14 16-18', fill: 'none', stroke: '#E8B83A', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, g);
        svgEl('circle', { cx: 12, cy: -4, r: 7, fill: '#FFD64A', stroke: '#3A2418', 'stroke-width': 1.8 }, g);
        svgEl('circle', { cx: 13, cy: -1, r: 2.6, fill: '#FF8E3C' }, g);
        svgEl('circle', { cx: 14.5, cy: -5.5, r: 1.5, fill: '#1B1420' }, g);
        svgEl('path', { d: 'M18.5-4L22-2.5 18.5-1Z', fill: '#968B93' }, g);
        const wing = svgEl('path', { d: 'M5-3C2-14-6-22-14-24C-10-16-8-8-6-2Z', fill: '#83858F', stroke: '#3A2418', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, g);
        return { g, wing, off: i * 0.045 + (i % 3) * 0.008, dy: (i % 2 ? 1 : -1) * (8 + (i % 4) * 7), ph: rnd(0, 6), sc: rnd(1.25, 1.55) };
      });
    },
    enter(slide) {
      const sp = spring(120, 14);
      Motion.draw(this.land, 200, 1800, slide);
      Motion.draw(this.tas, 1500, 600, slide);
      Motion.track(slide, this.land.animate([{ fillOpacity: 0 }, { fillOpacity: 1 }], { duration: 900, delay: 1300, fill: 'both' }));
      Motion.track(slide, this.tas.animate([{ fillOpacity: 0 }, { fillOpacity: 1 }], { duration: 600, delay: 1800, fill: 'both' }));
      Motion.track(slide, this.shadow.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 1500, fill: 'both' }));
      Motion.track(slide, this.range.animate([{ opacity: 0, transform: 'scale(.6)', transformOrigin: '480px 460px' }, { opacity: 1, transform: 'none', transformOrigin: '480px 460px' }], { duration: sp.duration * 1.4, easing: sp.easing, delay: 1700, fill: 'both' }));
      [this.water, this.cities, this.title, this.flockG, this.route].forEach((el, i) => Motion.track(slide, el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 2000 + i * 150, fill: 'both' })));
      this.t0 = performance.now();
    },
    frame(t) {
      if (!this.route) return;
      const T = (performance.now() - (this.t0 || 0)) / 1000;
      this.compass.setAttribute('transform', `rotate(${(Math.sin(T * 0.9) * 8).toFixed(2)})`);
      this.flock.forEach(b => {
        const u = ((T * 0.035 + b.off) % 1 + 1) % 1, L = this.routeLen;
        const p = this.route.getPointAtLength(u * L), q = this.route.getPointAtLength(((u + 0.004) % 1) * L);
        const ang = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
        const bob = Math.sin(T * 3 + b.ph) * 4;
        const flip = Math.abs(ang) > 90 ? -1 : 1;
        b.g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${(p.y + b.dy + bob).toFixed(1)}) rotate(${(flip < 0 ? ang + 180 : ang).toFixed(1)}) scale(${(b.sc * flip).toFixed(2)} ${b.sc.toFixed(2)})`);
        b.wing.setAttribute('transform', `scale(1 ${Math.sin(T * 16 + b.ph).toFixed(3)})`);
      });
    },
  };

  /* ═════════ 6 · MORPHS ═════════ */
  Scenes['s-morphs'] = {
    init(slide) {
      const info = CockatielArt.MORPH_INFO, rail = $('#morph-rail');
      this.names = Object.keys(info);
      this.names.forEach(n => {
        const b = document.createElement('button');
        b.className = 'morph-pick'; b.dataset.morph = n; b.setAttribute('aria-pressed', 'false');
        b.innerHTML = `<chubby-cockatiel morph="${n}" perch="none" idle="low" mood="calm"></chubby-cockatiel><span>${info[n].name}</span>`;
        b.addEventListener('click', () => { this.auto = false; this.set(n, true); });
        rail.appendChild(b);
      });
      this.bird = $('#morph-bird');
      this.splash = $('#splash');
      this.cur = 'normal';
    },
    set(n, user) {
      const info = CockatielArt.MORPH_INFO[n], pal = CockatielArt.PALETTES[n];
      this.cur = n;
      this.bird.setMorph(n, 950);
      this.bird.chirp(); this.bird.emit('sparkle', 4);
      $$('.morph-pick', $('#s-morphs')).forEach(b => b.setAttribute('aria-pressed', b.dataset.morph === n));
      /* splash: a new colour disc blooms from the centre */
      const disc = document.createElement('i');
      const face = pal.cheekA ? pal.cheek : pal.face;
      disc.style.background = `radial-gradient(circle at 50% 42%, ${pal.faceLight} 0%, ${pal.face} 26%, ${face} 48%, ${pal.body} 72%, ${pal.bodyDark} 100%)`;
      this.splash.appendChild(disc);
      const sp = spring(70, 11);
      disc.animate([{ clipPath: 'circle(0% at 50% 45%)', opacity: .6 }, { clipPath: 'circle(72% at 50% 45%)', opacity: .55 }], { duration: sp.duration * 1.3, easing: sp.easing, fill: 'forwards' });
      [...this.splash.children].slice(0, -1).forEach(o => o.animate([{ opacity: .55 }, { opacity: 0 }], { duration: 700, delay: 300, fill: 'forwards' }).finished.then(() => o.remove()));
      /* rolling name */
      const nameEl = $('#morph-name');
      const mk = txt => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:0;top:0;white-space:nowrap'; d.textContent = txt; return Motion.split(d); };
      if (!this.nameNode) { const first = mk(nameEl.textContent.trim()); nameEl.textContent = ''; nameEl.appendChild(first); this.nameNode = first; }
      const old = this.nameNode;
      $$('.c', old).forEach((c, i) => c.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-110%) rotate(-10deg)', opacity: 0 }], { duration: 420, delay: i * 18, easing: 'cubic-bezier(.7,0,.84,0)', fill: 'forwards' }));
      setTimeout(() => old.remove(), 900);
      const next = mk(info.name);
      this.nameNode = next;
      nameEl.appendChild(next);
      const s2 = spring(160, 14);
      $$('.c', next).forEach((c, i) => c.animate([{ transform: 'translateY(115%) rotate(12deg)', opacity: 0 }, { opacity: 1, offset: .2 }, { transform: 'none', opacity: 1 }], { duration: s2.duration, delay: 180 + i * 30, easing: s2.easing, fill: 'both' }));
      nameEl.setAttribute('aria-label', info.name);
      const note = $('#morph-note');
      note.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-10px)' }], { duration: 200, fill: 'forwards' }).finished.then(() => {
        note.textContent = info.note;
        note.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: Motion.EASE.out, fill: 'forwards' });
      });
      const meter = $('#morph-meter');
      meter.getAnimations().forEach(a => a.cancel());
      if (!user && this.auto) meter.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 4200, easing: 'linear', fill: 'forwards' });
      else meter.style.transform = 'scaleX(0)';
    },
    enter(slide) {
      this.auto = true;
      this.bird.setMorph('normal', 0);
      $('#morph-name').textContent = 'Normal Grey'; this.nameNode = null;
      $$('.morph-pick', slide).forEach((b, i) => Motion.track(slide, b.animate([{ transform: 'translateY(90px) scale(.8)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], { ...spring(140, 13), delay: 700 + i * 70, fill: 'both' })));
      let i = 0;
      later(slide, 1200, () => { this.set(this.names[i++]); every(slide, 4200, () => { if (this.auto) this.set(this.names[i++ % this.names.length]); }); });
    },
  };

  /* ═════════ 7 · VOICE ═════════ */
  Scenes['s-voice'] = {
    init(slide) {
      this.bird = $('#voice-bird');
      this.ring = $('#voice-ring'); this.wave = $('#voice-wave');
      this.playing = null;
      $$('.voice-btn', slide).forEach(b => b.addEventListener('click', () => this.play(b)));
    },
    play(btn) {
      const dur = Whistle.play(btn.dataset.song);
      if (!dur) return;
      $$('.voice-btn').forEach(b => b.classList.remove('playing'));
      btn.classList.add('playing');
      this.bird.setMood('singing');
      clearTimeout(this.tid);
      this.tid = setTimeout(() => { btn.classList.remove('playing'); this.bird.setMood('calm'); this.bird.setAudioLevel(0); this.bird.emit('sparkle', 2); }, dur * 1000 + 250);
    },
    enter() { this.resize(); },
    resize() { this.c1 = fitCanvas(this.ring); this.c2 = fitCanvas(this.wave); },
    leave() { this.bird.setMood('calm'); $$('.voice-btn').forEach(b => b.classList.remove('playing')); },
    frame(t) {
      if (!this.c1) return;
      const lvl = Whistle.ready ? Whistle.level() : 0;
      if (this.bird.mood === 'singing') this.bird.setAudioLevel(clamp(lvl * 5, 0, 1));
      const spec = Whistle.ready ? Whistle.spectrum() : null;
      /* radial spectrum ring */
      const { cx, w, h } = this.c1;
      cx.clearRect(0, 0, w, h);
      const ox = 453, oy = 436, N = 120;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2 - Math.PI / 2;
        let v = 0.06 + 0.04 * Math.sin(t * 2 + i * 0.4);
        if (spec) { const bin = 40 + Math.floor((i < N / 2 ? i : N - i) * 3.2); v += (spec[bin] / 255) * 0.95; }
        const r0 = 300, r1 = r0 + 16 + v * 150;
        cx.strokeStyle = `hsla(${(i / N) * 80 + 30}, 100%, ${62 + v * 20}%, ${0.25 + v * 0.75})`;
        cx.lineWidth = 6; cx.lineCap = 'round';
        cx.beginPath(); cx.moveTo(ox + Math.cos(a) * r0, oy + Math.sin(a) * r0); cx.lineTo(ox + Math.cos(a) * r1, oy + Math.sin(a) * r1); cx.stroke();
      }
      const glow = cx.createRadialGradient(ox, oy, 120, ox, oy, 330);
      glow.addColorStop(0, `rgba(255,212,90,${0.08 + lvl * 1.2})`); glow.addColorStop(1, 'rgba(255,212,90,0)');
      cx.fillStyle = glow; cx.beginPath(); cx.arc(ox, oy, 330, 0, Math.PI * 2); cx.fill();
      /* waveform ribbon */
      const R = this.c2; const g = R.cx;
      g.clearRect(0, 0, R.w, R.h);
      const wave = Whistle.ready ? Whistle.wave() : null;
      const grad = g.createLinearGradient(600, 0, 2520, 0);
      grad.addColorStop(0, '#0E7C86'); grad.addColorStop(0.5, '#FFD45A'); grad.addColorStop(1, '#B5338A');
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        for (let x = 0; x <= R.w; x += 8) {
          let y = Math.sin(x / 160 + t * 1.6 + k) * 18 * (1 - k * 0.25) + Math.sin(x / 61 - t * 2.2) * 6;
          if (wave) { const idx = Math.floor((x / R.w) * wave.length) % wave.length; y += ((wave[idx] - 128) / 128) * 80 * (1 - k * 0.3); }
          x ? g.lineTo(x, R.h / 2 + y) : g.moveTo(x, R.h / 2 + y);
        }
        g.strokeStyle = grad; g.globalAlpha = 0.9 - k * 0.3; g.lineWidth = 4 - k; g.stroke();
      }
      g.globalAlpha = 1;
    },
  };

  /* ═════════ 8 · BODY LANGUAGE ═════════ */
  Scenes['s-body'] = {
    enter(slide) {
      $$('chubby-cockatiel[data-loop]', slide).forEach((b, i) => {
        const loop = b.dataset.loop;
        const run = () => {
          if (loop === 'bob') { b.bob(2.6); if (Math.random() < 0.6) b.emit('note', 1); }
          if (loop === 'wings') b.heartWings(2);
          if (loop === 'grind') b.grind(2.8);
          if (loop === 'hiss') b.hiss();
          if (loop === 'fluff') b.shake();
        };
        later(slide, 900 + i * 260, () => { run(); every(slide, loop === 'fluff' ? 4200 : 3300, run); });
      });
    },
  };

  /* ═════════ 9 · DIET ═════════ */
  const DIET = [
    { name: 'Pellets', v: 60, col: '#C97200', ink: '#1F2E1E', ex: 'Formulated bird pellets', n: 12, shape: 'pellet' },
    { name: 'Vegetables & greens', v: 25, col: '#1C8C6E', ink: '#fff', ex: 'Broccoli, carrot, kale, peas', n: 5, shape: 'leaf' },
    { name: 'Seeds', v: 10, col: '#7A5AD9', ink: '#fff', ex: 'Millet, canary seed', n: 2, shape: 'seed' },
    { name: 'Fruit', v: 5, col: '#E0457B', ink: '#fff', ex: 'Apple (no pips), berries', n: 1, shape: 'fruit' },
  ];
  const SHAPES = {
    pellet: c => `<rect x="-12" y="-7" width="24" height="14" rx="7" fill="${c}"/><rect x="-7" y="-4" width="9" height="3" rx="1.5" fill="#fff" opacity=".4"/>`,
    leaf: c => `<path d="M0-15C11-8 11 8 0 15C-11 8-11-8 0-15Z" fill="${c}"/><path d="M0-12V13" stroke="#fff" stroke-width="1.6" opacity=".5"/>`,
    seed: c => `<path d="M0-12C7-5 7 6 0 12C-7 6-7-5 0-12Z" fill="${c}"/><path d="M-2-6C-3 0-3 4-1 9" stroke="#fff" stroke-width="1.5" fill="none" opacity=".45"/>`,
    fruit: c => `<circle r="12" fill="${c}"/><path d="M0-12Q4-20 10-18Q6-13 0-12Z" fill="#1C8C6E"/><circle cx="-4" cy="-4" r="3" fill="#fff" opacity=".45"/>`,
  };
  Scenes['s-diet'] = {
    init(slide) {
      const track = $('#segtrack'), legend = $('#seglegend'), tip = $('#segtip'), card = $('.bowl-card', slide);
      this.segs = DIET.map(d => {
        const s = document.createElement('div');
        s.className = 'seg'; s.tabIndex = 0; s.style.flex = `${d.v} 1 0`; s.style.background = d.col; s.style.color = d.ink;
        s.setAttribute('aria-label', `${d.name}: ${d.v}%`);
        if (d.v >= 8) s.textContent = d.v + '%';
        const show = () => {
          const r = s.getBoundingClientRect(), cr = card.getBoundingClientRect(), k = Deck.scale;
          tip.innerHTML = `${d.name} · <b>${d.v}%</b><br><span style="opacity:.75;font-weight:600">${d.ex}</span>`;
          tip.style.left = ((r.left + r.width / 2 - cr.left) / k) + 'px'; tip.style.top = ((r.top - cr.top) / k) + 'px';
          tip.classList.add('show');
        };
        s.addEventListener('pointerenter', show); s.addEventListener('focus', show);
        s.addEventListener('pointerleave', () => tip.classList.remove('show')); s.addEventListener('blur', () => tip.classList.remove('show'));
        track.appendChild(s);
        legend.insertAdjacentHTML('beforeend', `<span><i style="background:${d.col}"></i>${d.name}${d.v < 8 ? `<small>${d.v}%</small>` : ''}</span>`);
        return s;
      });
      const tg = $('#diet-toggle'), table = $('#diet-table');
      tg.addEventListener('click', () => { const on = !table.classList.contains('show'); table.classList.toggle('show', on); tg.textContent = on ? 'View as chart' : 'View as table'; tg.setAttribute('aria-expanded', on); });
      /* bowl illustration */
      const bowl = $('#bowl');
      bowl.innerHTML = `<defs><linearGradient id="bowlg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9FD0F0"/><stop offset="1" stop-color="#5E9FCB"/></linearGradient></defs>
        <ellipse cx="260" cy="300" rx="190" ry="22" fill="#1F2E1E" opacity=".12"/>
        <ellipse cx="260" cy="150" rx="222" ry="48" fill="#DCEFFB"/><ellipse cx="260" cy="156" rx="200" ry="38" fill="#C3E2F5"/>
        <g id="bowl-items"></g>
        <path d="M38 150A222 48 0 0 0 482 150C474 262 380 300 260 300S46 262 38 150Z" fill="url(#bowlg)"/>
        <path d="M38 150A222 48 0 0 0 482 150" fill="none" stroke="#fff" stroke-width="5" opacity=".7"/>
        <g fill="#fff" opacity=".55"><circle cx="110" cy="220" r="9"/><circle cx="170" cy="252" r="7"/><circle cx="250" cy="236" r="10"/><circle cx="330" cy="256" r="7"/><circle cx="400" cy="222" r="9"/><circle cx="300" cy="206" r="5"/><circle cx="200" cy="208" r="5"/></g>
        <path d="M70 196C82 232 110 258 150 272" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".35"/>`;
      const items = $('#bowl-items', bowl);
      const list = [];
      DIET.forEach(d => { for (let i = 0; i < d.n; i++) list.push(d); });
      let seed = 7; const prand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
      list.sort(() => prand() - 0.5);
      this.items = list.map((d, i) => {
        const col = i % 5, row = Math.floor(i / 5);
        const x = 120 + col * 70 + (row % 2) * 35 + (prand() - 0.5) * 20, y = 168 - row * 17 + (prand() - 0.5) * 8 - Math.sin((x - 80) / 360 * Math.PI) * 26;
        const g = svgEl('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` }, items);
        const inner = svgEl('g', {}, g);
        svgEl('g', { transform: `rotate(${((prand() - 0.5) * 70).toFixed(0)})` }, inner).innerHTML = SHAPES[d.shape](d.col);
        return { g: inner, y };
      }).sort((a, b) => a.y - b.y);
      this.items.forEach(it => items.appendChild(it.g.parentNode));
    },
    enter(slide) {
      this.segs.forEach((s, i) => Motion.track(slide, s.animate([{ transform: 'scaleX(0)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 900, delay: 900 + i * 220, easing: Motion.EASE.out, fill: 'both' })));
      this.items.forEach((it, i) => Motion.track(slide, it.g.animate([
        { transform: 'translateY(-420px)', opacity: 0, offset: 0 }, { opacity: 1, offset: 0.2 }, { transform: 'translateY(0)', offset: 0.55, easing: 'ease-out' },
        { transform: 'translateY(-26px)', offset: 0.72, easing: 'ease-in' }, { transform: 'translateY(0)', offset: 0.86, easing: 'ease-out' }, { transform: 'translateY(-6px)', offset: 0.93 }, { transform: 'none', opacity: 1, offset: 1 },
      ], { duration: 1100, delay: 700 + i * 75, fill: 'both' })));
      $$('.strike', slide).forEach((s, i) => Motion.track(slide, s.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 500, delay: 1500 + i * 160, easing: Motion.EASE.io, fill: 'both' })));
      $$('#never-list li', slide).forEach((li, i) => Motion.track(slide, li.animate([{ opacity: 0, transform: 'translateX(40px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 800 + i * 110, easing: Motion.EASE.out, fill: 'both' })));
    },
  };

  /* ═════════ 10 · DAY CYCLE ═════════ */
  const SKY = [[0, '#0B1030', '#1E2452'], [5, '#141A44', '#3A3466'], [6, '#3B4B8F', '#FF9E7A'], [7.2, '#7FB8F0', '#FFD6A0'], [10, '#6EC0FF', '#CFEBFF'], [13, '#5DB6FF', '#D6F0FF'],
    [17, '#7AA8E8', '#FFD0A0'], [18.5, '#5A4C9A', '#FF8A5B'], [19.5, '#232A66', '#6A4C8A'], [21, '#0F1438', '#24204F'], [24, '#0B1030', '#1E2452']];
  const PHASES = [
    [0, 6, 'Fast asleep', 'Tucked in, one foot up, 10–12 hours of rest.', 'sleepy', '#2B2D63'],
    [6, 7, 'Sunrise chorus', 'Loud contact calls to wake the whole flock.', 'alert', '#FFB27A'],
    [7, 11, 'Breakfast & preening', 'Seeds, greens and a long, careful preen.', 'happy', '#FFD45A'],
    [11, 14, 'Midday siesta', 'Fluffed up, beak grinding, a quiet nap.', 'calm', '#9FD3F5'],
    [14, 18, 'Play & flock time', 'Climbing, chewing, whistling, cuddles.', 'happy', '#8ED1A5'],
    [18, 19, 'Sunset chatter', 'One last loud chat before bedtime.', 'alert', '#FF8B6B'],
    [19, 24, 'Lights out', 'Dark, quiet and covered. A dim night-light helps.', 'sleepy', '#2B2D63'],
  ];
  Scenes['s-day'] = {
    init(slide) {
      const sky = $('#sky');
      sky.innerHTML = `<defs>
          <radialGradient id="sunglow"><stop offset="0" stop-color="#FFF6C8"/><stop offset=".35" stop-color="#FFD45A" stop-opacity=".9"/><stop offset="1" stop-color="#FFB04F" stop-opacity="0"/></radialGradient>
          <radialGradient id="moonglow"><stop offset="0" stop-color="#F4F1FF" stop-opacity=".9"/><stop offset=".3" stop-color="#C9C2FF" stop-opacity=".35"/><stop offset="1" stop-color="#C9C2FF" stop-opacity="0"/></radialGradient>
        </defs>
        <g id="stars"></g>
        <g id="sun"><circle r="230" fill="url(#sunglow)"/><circle r="74" fill="#FFE07A"/><circle r="60" fill="#FFF0B0"/></g>
        <g id="moon"><circle r="200" fill="url(#moonglow)"/><path d="M28-62A64 64 0 1 0 60 38 52 52 0 1 1 28-62Z" fill="#F4F1FF"/></g>
        <g id="clouds"></g>
        <path id="hill2" d="M-3000 900C-1200 820 0 760 400 800S1200 900 1700 820 3000 760 4920 860V1080H-3000Z"/>
        <path id="hill1" d="M-3000 960C-1000 940 200 880 700 930S1400 1010 1900 940 3400 900 4920 980V1080H-3000Z"/>
        <g id="tree"><path d="M1850 1080C1846 980 1840 900 1810 856C1790 836 1760 832 1740 836L1742 848C1770 846 1796 860 1806 880C1824 930 1826 1000 1822 1080Z"/>
          <path d="M1812 880C1840 830 1870 800 1910 780L1914 790C1880 812 1850 840 1830 890Z"/>
          <g id="canopy"><ellipse cx="1880" cy="720" rx="150" ry="90"/><ellipse cx="1780" cy="760" rx="110" ry="60"/><ellipse cx="1950" cy="800" rx="100" ry="60"/></g></g>`;
      const stars = $('#stars', sky);
      for (let i = 0; i < 90; i++) {
        const x = rnd(-600, 2520), y = rnd(20, 640), r = rnd(1, 3.2);
        svgEl('circle', { cx: x.toFixed(0), cy: y.toFixed(0), r: r.toFixed(1), fill: '#fff', style: `animation:twinkle ${rnd(1.6, 4).toFixed(1)}s ${rnd(-4, 0).toFixed(1)}s ease-in-out infinite alternate` }, stars);
      }
      const clouds = $('#clouds', sky);
      this.clouds = [[200, 220, 1], [980, 140, 0.8], [1500, 300, 1.2], [-300, 380, 0.9]].map(([x, y, s]) => {
        const g = svgEl('g', { transform: `translate(${x} ${y}) scale(${s})` }, clouds);
        g.innerHTML = '<path d="M0 60C-40 60-50 20-20 10C-20-20 20-30 40-10C60-40 120-30 120 10C150 10 160 60 120 60Z" fill="#fff"/>';
        return { g, x, y, s, v: rnd(8, 18) };
      });
      if (!document.getElementById('twinkle-kf')) { const st = document.createElement('style'); st.id = 'twinkle-kf'; st.textContent = '@keyframes twinkle{from{opacity:.15}to{opacity:1}}'; document.head.appendChild(st); }
      this.el = { sun: $('#sun', sky), moon: $('#moon', sky), stars, hill1: $('#hill1', sky), hill2: $('#hill2', sky), tree: $('#tree', sky), canopy: $('#canopy', sky) };
      /* scrubber */
      const tr = $('#scrub-track');
      PHASES.forEach(([a, b, , , , col]) => tr.insertAdjacentHTML('beforeend', `<i style="flex:${b - a};background:${col}"></i>`));
      const scrub = $('#scrub'), thumb = $('#scrub-thumb');
      const setFromX = cx => { const r = scrub.getBoundingClientRect(); this.hour = clamp((cx - r.left) / r.width, 0, 0.9999) * 24; this.hold = performance.now() + 5000; };
      thumb.addEventListener('pointerdown', e => { e.stopPropagation(); this.drag = true; thumb.setPointerCapture(e.pointerId); });
      thumb.addEventListener('pointermove', e => { if (this.drag) setFromX(e.clientX); });
      thumb.addEventListener('pointerup', () => { this.drag = false; });
      scrub.addEventListener('pointerdown', e => { if (e.target === scrub || e.target.parentNode === tr) setFromX(e.clientX); });
      scrub.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.stopPropagation(); e.preventDefault(); this.hour = (this.hour + (e.key === 'ArrowRight' ? 1 : -1) + 24) % 24; this.hold = performance.now() + 5000; } });
      this.bird = $('#day-bird');
      this.hour = 6;
    },
    enter() { this.hour = 5.6; this.phase = -1; this.hold = 0; },
    leave() { this.bird.setMood('calm'); },
    frame(t, dt) {
      if (!this.el) return;
      if (!this.drag && performance.now() > this.hold) this.hour = (this.hour + dt * (24 / 22)) % 24;
      const h = this.hour, slide = $('#s-day');
      /* sky gradient */
      let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] <= h) i++;
      const [h0, a0, b0] = SKY[i], [h1, a1, b1] = SKY[i + 1], u = clamp((h - h0) / (h1 - h0), 0, 1);
      slide.style.setProperty('--sky-top', mix(a0, a1, u)); slide.style.setProperty('--sky-bot', mix(b0, b1, u));
      const night = h < 6 ? 1 - clamp((h - 5) / 1, 0, 1) : h > 18.5 ? clamp((h - 18.5) / 1.2, 0, 1) : 0;
      slide.style.setProperty('--day-ink', mix('#1D2340', '#F3F0FF', night));
      slide.style.setProperty('--day-muted', mix('#3E4766', '#C8C2E6', night));
      const tip = $('.night-tip', slide); tip.style.background = night > 0.5 ? 'rgba(255,255,255,.08)' : '';
      /* sun & moon arcs */
      const arcPos = u2 => [960 + u2 * 1060, 900 - Math.sin(u2 * Math.PI) * 720];
      const su = (h - 6) / 13, mu = ((h - 19 + 24) % 24) / 11;
      const [sx, sy] = arcPos(clamp(su, -0.1, 1.1)), [mx, my] = arcPos(clamp(mu, -0.1, 1.1));
      this.el.sun.setAttribute('transform', `translate(${sx.toFixed(1)} ${sy.toFixed(1)})`);
      this.el.sun.setAttribute('opacity', (su > -0.05 && su < 1.05 ? 1 : 0));
      this.el.moon.setAttribute('transform', `translate(${mx.toFixed(1)} ${my.toFixed(1)})`);
      this.el.moon.setAttribute('opacity', (mu > -0.05 && mu < 1.05 ? 1 : 0));
      this.el.stars.setAttribute('opacity', night.toFixed(3));
      this.el.hill2.setAttribute('fill', mix('#A6CF8F', '#26305A', night));
      this.el.hill1.setAttribute('fill', mix('#7DB36E', '#1A2245', night));
      this.el.tree.setAttribute('fill', mix('#6E4A32', '#1A1630', night));
      this.el.canopy.setAttribute('fill', mix('#5F9478', '#1E2A48', night));
      this.clouds.forEach(c => { c.x += c.v * dt; if (c.x > 2400) c.x = -700; c.g.setAttribute('transform', `translate(${c.x.toFixed(1)} ${c.y}) scale(${c.s})`); c.g.setAttribute('opacity', (1 - night * 0.8).toFixed(2)); });
      /* clock + phase */
      const hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 5) * 5;
      $('#clock-time').textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
      const pi = PHASES.findIndex(p => h >= p[0] && h < p[1]);
      if (pi !== this.phase) {
        this.phase = pi;
        const [, , title, text, mood] = PHASES[pi];
        const lab = $('#clock-label');
        lab.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-12px)' }], { duration: 200, fill: 'forwards' }).finished.then(() => {
          lab.innerHTML = `${title}<small>${text}</small>`;
          lab.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: Motion.EASE.out, fill: 'forwards' });
        });
        this.bird.setMood(mood);
        if (mood === 'alert') this.bird.chirp();
        if (pi === 4) this.bird.dance(2.6);
        if (pi === 3) this.bird.grind(3);
      }
      if ((this.phase === 1 || this.phase === 5) && Math.random() < dt * 1.4) this.bird.chirp();
      if (this.phase === 2 && Math.random() < dt * 0.3) this.bird.bob(1.6);
      const thumb = $('#scrub-thumb');
      thumb.style.left = (h / 24 * 100) + '%';
      thumb.style.setProperty('--thumb', night > 0.5 ? '#C9C2FF' : '#FFC83A');
      $('#scrub').setAttribute('aria-valuenow', h.toFixed(1));
    },
  };

  /* ═════════ 11 · LIFE CYCLE ═════════ */
  const STAGES = [
    ['Day 0–21', 'Egg', 'Incubated 18–21 days by both parents.'],
    ['Week 1', 'Hatchling', 'Blind, pink and dressed in yellow fluff.'],
    ['Weeks 2–4', 'Pin feathers', 'Eyes open; feathers sprout like tiny paintbrushes.'],
    ['~5 weeks', 'Fledgling', 'First wobbly flights out of the nest.'],
    ['~8 weeks', 'Weaned', 'Cracks seeds alone. No more baby food!'],
    ['6–12 months', 'First moult', 'Adult plumage; males get bright faces.'],
    ['15–25+ yrs', 'Golden years', 'A long life of whistles with good care.'],
  ];
  const ICONS = [
    '<g class="wob"><path d="M52 10C72 10 86 42 86 64a34 34 0 0 1-68 0C18 42 32 10 52 10Z" fill="#FFF7E6" stroke="#2B2140" stroke-width="4"/><path d="M30 58l9-7 8 8 9-9 8 8 9-6" fill="none" stroke="#2B2140" stroke-width="3.5" stroke-linejoin="round"/><circle cx="62" cy="34" r="3" fill="#E1C9A6"/><circle cx="40" cy="76" r="3.5" fill="#E1C9A6"/><circle cx="66" cy="80" r="2.5" fill="#E1C9A6"/></g>',
    '<path d="M22 74a30 30 0 0 0 60 0L74 66 66 74 58 66 50 74 42 66 34 74 26 66Z" fill="#FFF7E6" stroke="#2B2140" stroke-width="3.5" stroke-linejoin="round"/><g class="wob"><circle cx="52" cy="50" r="26" fill="#FFE58A" stroke="#2B2140" stroke-width="3.5"/><path d="M38 28l4 6M50 24v7M62 27l-3 6" stroke="#2B2140" stroke-width="3" stroke-linecap="round"/><path d="M38 48q4 3 8 0M58 48q4 3 8 0" fill="none" stroke="#2B2140" stroke-width="3" stroke-linecap="round"/><path d="M48 54h8l-4 7Z" fill="#C8A2A0"/><circle cx="38" cy="58" r="4" fill="#FFB0A0"/><circle cx="66" cy="58" r="4" fill="#FFB0A0"/></g>',
    '<g class="wob"><circle cx="52" cy="58" r="30" fill="#D9D3C8" stroke="#2B2140" stroke-width="3.5"/><path d="M28 40l-8-6M24 56H14M30 76l-8 6M76 40l8-6M80 56h10M74 76l8 6M44 30l-3-9M60 30l3-9" stroke="#2B2140" stroke-width="3.5" stroke-linecap="round"/><circle cx="52" cy="46" r="15" fill="#FFE58A"/><circle cx="46" cy="45" r="3.4" fill="#2B2140"/><circle cx="58" cy="45" r="3.4" fill="#2B2140"/><path d="M49 51h6l-3 6Z" fill="#968B93"/></g>',
    '<g class="wob"><path d="M20 46C30 30 42 34 46 46M84 46C74 30 62 34 58 46" fill="#9294A0" stroke="#2B2140" stroke-width="3.5" stroke-linejoin="round"/><ellipse cx="52" cy="60" rx="18" ry="22" fill="#9294A0" stroke="#2B2140" stroke-width="3.5"/><circle cx="52" cy="40" r="15" fill="#FFE58A" stroke="#2B2140" stroke-width="3.5"/><path d="M50 26C48 18 52 12 58 10" fill="none" stroke="#2B2140" stroke-width="3" stroke-linecap="round"/><circle cx="47" cy="39" r="3" fill="#2B2140"/><circle cx="57" cy="39" r="3" fill="#2B2140"/><circle cx="44" cy="46" r="3.5" fill="#FF8E3C"/><circle cx="60" cy="46" r="3.5" fill="#FF8E3C"/></g>',
    '<g class="wob"><circle cx="48" cy="50" r="26" fill="#FFD64A" stroke="#2B2140" stroke-width="3.5"/><path d="M44 24C42 14 46 8 54 4M50 25c2-8 8-12 16-12" fill="none" stroke="#2B2140" stroke-width="3" stroke-linecap="round"/><circle cx="40" cy="48" r="3.6" fill="#2B2140"/><circle cx="32" cy="58" r="6" fill="#FF8E3C"/><path d="M56 50l16 2-14 8Z" fill="#968B93" stroke="#2B2140" stroke-width="2.5" stroke-linejoin="round"/></g><path d="M78 64C84 58 92 60 92 66C92 72 84 76 78 70Z" fill="#E1B35A" stroke="#2B2140" stroke-width="3"/>',
    '<g class="wob"><path d="M52 92C30 74 26 40 52 10C78 40 74 74 52 92Z" fill="#B9BBC4" stroke="#2B2140" stroke-width="3.5"/><path d="M52 92V18" stroke="#2B2140" stroke-width="3"/><path d="M52 40l-12-8M52 52l-14-8M52 64l-14-8M52 40l12-8M52 52l14-8M52 64l14-8" stroke="#2B2140" stroke-width="2" opacity=".45"/></g><path d="M84 18l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#FFC93C"/>',
    'BIRD',
  ];
  Scenes['s-life'] = {
    init(slide) {
      const pts = [[230, 540], [470, 690], [710, 520], [950, 690], [1190, 520], [1430, 690], [1680, 540]];
      const svg = $('#life-path');
      const full = [[40, 600]].concat(pts, [[1880, 600]]);
      const d = smoothPath(full, false, 0.6);
      svgEl('path', { class: 'track', d }, svg);
      this.path = svgEl('path', { class: 'draw', d }, svg);
      this.marker = svgEl('circle', { r: 12, fill: '#E1771A', style: 'filter:drop-shadow(0 0 10px #FFC83A)' }, svg);
      const total = this.path.getTotalLength();
      const host = $('#life-nodes');
      this.nodes = pts.map((p, i) => {
        const el = document.createElement('div');
        el.className = 'life-node';
        el.style.left = p[0] + 'px'; el.style.top = (p[1] - 75) + 'px';
        const icon = ICONS[i] === 'BIRD' ? '<chubby-cockatiel perch="none" mood="happy" idle="low" style="width:116px;margin-top:6px"></chubby-cockatiel>' : `<svg viewBox="0 0 104 104">${ICONS[i]}</svg>`;
        el.innerHTML = `<div class="badge">${icon}</div><span class="when">${STAGES[i][0]}</span><h4>${STAGES[i][1]}</h4><p>${STAGES[i][2]}</p>`;
        host.appendChild(el);
        /* arc-length fraction of this node on the path (binary search) */
        let lo = 0, hi = total;
        for (let k = 0; k < 24; k++) { const mid = (lo + hi) / 2; (this.path.getPointAtLength(mid).x < p[0] ? (lo = mid) : (hi = mid)); }
        return { el, f: lo / total };
      });
      this.total = total;
      if (!document.getElementById('wob-kf')) { const st = document.createElement('style'); st.id = 'wob-kf'; st.textContent = '.life-node .wob{transform-box:fill-box;transform-origin:50% 90%;animation:wob 2.4s ease-in-out infinite}@keyframes wob{0%,100%{rotate:-5deg}50%{rotate:5deg}}'; document.head.appendChild(st); }
    },
    enter(slide) {
      const D = 3200;
      Motion.draw(this.path, 500, D, slide);
      this.t0 = performance.now() + 500; this.D = D;
      const sp = spring(150, 12);
      this.nodes.forEach((n, i) => {
        const b = n.el.querySelector('.badge'), rest = [...n.el.children].slice(1);
        const delay = 500 + n.f * D * 0.92;
        Motion.track(slide, b.animate([{ transform: 'scale(0) rotate(-40deg)' }, { transform: 'none' }], { duration: sp.duration, easing: sp.easing, delay, fill: 'both' }));
        rest.forEach((r, j) => Motion.track(slide, r.animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: Motion.EASE.out, delay: delay + 150 + j * 80, fill: 'both' })));
        later(slide, delay + 200, () => { const bird = n.el.querySelector('chubby-cockatiel'); if (bird) { bird.chirp(); bird.emit('heart', 3); } });
      });
    },
    frame() {
      if (!this.path || !this.t0) return;
      const p = clamp((performance.now() - this.t0) / this.D, 0, 1), e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      const pt = this.path.getPointAtLength(e * this.total);
      this.marker.setAttribute('cx', pt.x.toFixed(1)); this.marker.setAttribute('cy', pt.y.toFixed(1));
      this.marker.setAttribute('opacity', p > 0 && p < 1 ? 1 : 0);
    },
  };

  /* ═════════ 12 · FUN FACTS ═════════ */
  Scenes['s-facts'] = {
    init(slide) {
      $$('.fact', slide).forEach(card => card.addEventListener('click', () => this.flip(card)));
    },
    flip(card, force) {
      const open = force != null ? force : !card.classList.contains('open');
      if (open === card.classList.contains('open')) return;
      card.classList.toggle('open', open);
      const [front, back] = card.children, out = open ? front : back, inn = open ? back : front;
      const sp = spring(170, 15);
      out.animate([{ transform: 'none' }, { transform: 'scaleX(0) skewY(4deg)' }], { duration: 200, easing: 'cubic-bezier(.55,0,1,.45)', fill: 'forwards' }).finished.then(() => {
        inn.animate([{ transform: 'scaleX(0) skewY(-4deg)' }, { transform: 'none' }], { duration: sp.duration, easing: sp.easing, fill: 'forwards' });
      });
      card.animate([{ transform: 'none' }, { transform: 'translateY(-14px) scale(1.03)' }, { transform: 'none' }], { duration: 600, easing: Motion.EASE.out });
    },
    enter(slide) {
      $$('.fact', slide).forEach((c, i) => later(slide, 1700 + i * 650, () => this.flip(c, true)));
    },
    leave(slide) {
      $$('.fact', slide).forEach(c => {
        c.classList.remove('open');
        const [f, b] = c.children;
        f.getAnimations().forEach(a => a.cancel()); b.getAnimations().forEach(a => a.cancel());
      });
    },
  };

  /* ═════════ 13 · FINALE ═════════ */
  Scenes['s-finale'] = {
    init(slide) {
      this.cv = $('#confetti'); this.parts = [];
      this.bird = $('#fin-bird');
      $('#fin-party').addEventListener('click', e => { e.stopPropagation(); this.burst(960, 640, 160); this.bird.dance(4); Whistle.play('tune'); this.bird.setMood('singing'); later(slide, 4800, () => this.bird.setMood('happy')); });
      slide.addEventListener('pointerdown', e => {
        if (e.target.closest('button, chubby-cockatiel')) return;
        const r = $('#stage').getBoundingClientRect(), k = Deck.scale;
        this.burst((e.clientX - r.left) / k, (e.clientY - r.top) / k, 50);
      });
    },
    burst(x, y, n) {
      const cols = ['#FFD45A', '#FF8E3C', '#E2551E', '#B9BBC4', '#FFFFFF', '#8DB89C', '#FF6B8B', '#7A5AD9'];
      for (let i = 0; i < n; i++) {
        const a = rnd(-Math.PI * 0.95, -Math.PI * 0.05), v = rnd(380, 1100);
        this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(0, 6.28), vr: rnd(-8, 8), s: rnd(10, 24), c: cols[(Math.random() * cols.length) | 0], k: Math.random() < 0.45 ? 'f' : Math.random() < 0.5 ? 'd' : 's', life: rnd(2.4, 3.6), ph: rnd(0, 6) });
      }
    },
    enter(slide) {
      this.c = fitCanvas(this.cv);
      later(slide, 900, () => { this.burst(560, 700, 70); this.burst(1360, 700, 70); this.bird.chirp(); });
      later(slide, 1600, () => this.bird.dance(3.4));
      every(slide, 5200, () => (Math.random() < 0.5 ? this.bird.dance(3) : (this.bird.heartWings(1.6), this.bird.emit('heart', 3))));
    },
    leave() { this.parts = []; if (this.c) this.c.cx.clearRect(0, 0, this.c.w, this.c.h); },
    resize() { this.c = fitCanvas(this.cv); },
    frame(t, dt) {
      if (!this.c) return;
      const { cx, w, h } = this.c;
      cx.clearRect(0, 0, w, h);
      for (let i = this.parts.length - 1; i >= 0; i--) {
        const p = this.parts[i];
        p.life -= dt; if (p.life <= 0 || p.y > h + 60) { this.parts.splice(i, 1); continue; }
        const drag = p.k === 'f' ? 2.6 : 1.2;
        p.vx *= 1 - drag * dt; p.vy = p.vy * (1 - drag * dt) + (p.k === 'f' ? 260 : 900) * dt;
        if (p.k === 'f') p.vx += Math.sin(t * 3 + p.ph) * 140 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.globalAlpha = Math.min(1, p.life * 1.5); cx.fillStyle = p.c;
        if (p.k === 'f') { const k = p.s / 30; cx.scale(k, k * Math.cos(t * 4 + p.ph)); cx.beginPath(); cx.moveTo(0, 16); cx.bezierCurveTo(-8, 6, -7, -8, 0, -16); cx.bezierCurveTo(7, -8, 8, 6, 0, 16); cx.fill(); cx.strokeStyle = 'rgba(0,0,0,.2)'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(0, 18); cx.lineTo(0, -14); cx.stroke(); }
        else if (p.k === 'd') { cx.beginPath(); cx.arc(0, 0, p.s * 0.28, 0, 6.28); cx.fill(); }
        else { cx.scale(1, Math.cos(t * 6 + p.ph)); cx.fillRect(-p.s * 0.35, -p.s * 0.18, p.s * 0.7, p.s * 0.36); }
        cx.restore();
      }
    },
  };

  window.Scenes = Scenes;
  window.SceneUtil = { dispose, fitCanvas };
})();
