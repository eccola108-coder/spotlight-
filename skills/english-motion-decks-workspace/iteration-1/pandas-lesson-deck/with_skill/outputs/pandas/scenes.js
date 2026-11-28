/* Scenes for "Pandas" — one entry per slide id that needs motion graphics or interactivity.
   Helpers: Kit.* (engine/scene-kit.js). Entrances (data-in) and lesson components (vocab, quiz) need no code. */
(function () {
  'use strict';
  const { $, $$, later, every, confetti, smoothPath, svgEl, clamp } = Kit;
  const say = t => { try { if (window.Sfx) Sfx.speak(t); } catch (e) { /* no speech */ } };
  const sfx = n => { try { if (window.Sfx) Sfx[n](); } catch (e) { /* audio blocked */ } };

  /* brand mark + favicon: cut from the mascot itself (head and shoulders) */
  const MARK_VB = '60 56 380 380';
  window.DeckConfig = {
    mark: () => (window.PandaArt ? PandaArt.build({ id: 'mark', palette: 'normal', perch: 'bare', viewBox: MARK_VB }) : ''),
    favicon: () => (window.PandaArt ? PandaArt.build({ id: 'fav', palette: 'normal', perch: 'bare', viewBox: MARK_VB }) : ''),
  };

  /* ambient layer: drifting bamboo leaves instead of feathers */
  document.addEventListener('DOMContentLoaded', () => {
    const leaf = '<svg viewBox="-12 -26 24 52"><path d="M0 24C-7 9-7-10 0-25C7-10 7 9 0 24Z" fill="#8CC46A"/><path d="M0 22V-20" stroke="rgba(40,90,40,.35)" stroke-width="1.4"/></svg>';
    $$('#ambient .plume').forEach(p => { p.innerHTML = leaf; });
  });

  /* a mascot that keeps doing small things while its slide is up */
  const liven = (slide, m, acts, ms = 4200) => { let i = 0; every(slide, ms, () => { const a = acts[i++ % acts.length]; if (typeof m[a] === 'function') m[a](); }); };

  /* ═════════ 1 · HERO ═════════ */
  Scenes['s-hero'] = {
    enter(slide) {
      const m = $('#hero-panda');
      later(slide, 1700, () => { m.chirp(); m.emit('sparkle', 3); });
      later(slide, 2300, () => m.wave());
      liven(slide, m, ['munch', 'bob', 'heartWings', 'wave', 'munch', 'hop'], 4400);
    },
  };

  /* ═════════ 2 · TRUE OR FALSE ═════════ */
  Scenes['s-guess'] = {
    init(slide) {
      this.m = $('#guess-panda');
      $$('.tf', slide).forEach(card => card.addEventListener('click', () => {
        const opening = !card.classList.contains('open');
        Kit.flip(card);
        if (!opening) return;
        const yes = card.dataset.truth === 'true';
        say(yes ? 'True!' : 'False!');
        if (yes) { sfx('correct'); this.m.setMood('happy'); this.m.bob(1.6); this.m.emit('heart', 3); }
        else { sfx('pop'); this.m.shake(); }
        clearTimeout(this.tid); this.tid = setTimeout(() => this.m.setMood('curious'), 2200);
      }));
    },
    enter(slide) {
      /* invite the class to guess: the next closed card gives a little wiggle now and then */
      every(slide, 6500, () => {
        const c = $$('.tf', slide).find(x => !x.classList.contains('open'));
        if (c) c.animate([{ transform: 'none' }, { transform: 'rotate(-2deg) translateY(-8px)' }, { transform: 'rotate(2deg) translateY(-8px)' }, { transform: 'none' }], { duration: 700, easing: 'ease-in-out' });
        else this.m.dance(2.4);
      });
      every(slide, 5200, () => this.m.chirp());
    },
    leave(slide) { $$('.tf', slide).forEach(c => Kit.unflip(c)); this.m.setMood('curious'); },
  };

  /* ═════════ 3–4 · KEY WORDS: a gentle tour lifts each card and lights its word in the sentence ═════════ */
  const wordTour = {
    init(slide) {
      this.cards = $$('.vocab', slide);
      this.marks = $$('.sentence-strip mark', slide);
      this.cards.forEach(c => c.addEventListener('click', () => { this.manual = true; this.light(c); }));
    },
    light(card) {
      this.cards.forEach(c => c.classList.toggle('peek', c === card && !this.manual));
      const w = card ? card.dataset.say : '';
      this.marks.forEach(m => m.classList.toggle('on', !!w && m.textContent.toLowerCase().startsWith(w)));
    },
    enter(slide) {
      this.manual = false;
      let i = 0;
      later(slide, 2000, () => { const step = () => { if (!this.manual) this.light(this.cards[i++ % this.cards.length]); }; step(); every(slide, 2000, step); });
    },
    leave() { this.light(null); },
  };
  Scenes['s-words1'] = Object.create(wordTour);
  Scenes['s-words2'] = Object.create(wordTour);

  /* ═════════ 5 · MAP OF CHINA ═════════
     Outline from real longitude/latitude points (simplified), equirectangular projection at ~35°N. */
  const CHINA = [[73.6, 39.4], [75.0, 40.4], [76.8, 41.0], [78.5, 41.5], [80.2, 42.1], [80.4, 43.1], [80.0, 44.9], [82.6, 45.3], [82.4, 46.3], [83.1, 47.2], [85.2, 47.0], [85.7, 48.3], [87.0, 49.0], [87.8, 49.2],
    [88.9, 48.1], [90.3, 47.6], [91.0, 46.6], [90.8, 45.4], [93.5, 44.9], [95.3, 44.3], [96.4, 42.8], [99.5, 42.5], [101.8, 42.5], [103.4, 41.9], [105.0, 41.6], [107.5, 42.4], [109.3, 42.4], [110.4, 42.9], [111.9, 43.7], [113.6, 44.8],
    [115.5, 45.4], [116.7, 46.4], [118.2, 46.7], [119.9, 46.7], [118.9, 47.4], [117.4, 47.6], [115.8, 47.9], [116.7, 49.8], [117.9, 49.6], [119.3, 50.3], [120.1, 51.7], [121.7, 53.0], [123.5, 53.5], [125.6, 53.1], [126.6, 51.8],
    [127.5, 49.8], [129.5, 49.4], [130.6, 48.6], [131.0, 47.7], [132.5, 47.7], [134.7, 48.3], [134.0, 47.0], [133.1, 45.1], [131.9, 45.3], [131.0, 44.8], [131.2, 43.4], [130.6, 42.4], [129.6, 42.4], [128.1, 42.0], [126.9, 41.7],
    [125.4, 40.6], [124.3, 39.9], [123.0, 39.6], [121.7, 39.0], [121.2, 38.8], [121.6, 39.5], [122.2, 40.4], [121.0, 40.8], [119.6, 39.9], [118.4, 39.1], [117.7, 38.9], [118.0, 38.2], [118.9, 37.7], [119.3, 37.1], [120.4, 37.6],
    [121.5, 37.5], [122.5, 37.3], [121.6, 36.8], [120.4, 36.1], [119.4, 35.2], [119.2, 34.6], [120.3, 33.6], [120.9, 32.6], [121.9, 31.7], [121.9, 30.9], [121.0, 30.6], [121.6, 29.9], [121.9, 29.3], [121.4, 28.6], [120.9, 27.9],
    [120.4, 27.2], [119.7, 26.3], [119.6, 25.6], [118.7, 24.8], [118.1, 24.4], [117.2, 23.6], [116.5, 23.0], [115.4, 22.7], [114.3, 22.4], [113.6, 22.2], [112.4, 21.8], [111.0, 21.5], [110.4, 21.1], [110.3, 20.3], [109.9, 20.6],
    [109.7, 21.4], [109.1, 21.5], [108.5, 21.7], [108.0, 21.55], [106.7, 22.0], [106.6, 22.9], [105.8, 23.0], [105.3, 23.3], [104.4, 22.8], [103.0, 22.5], [102.2, 22.4], [101.7, 21.2], [101.2, 21.4], [100.2, 21.5], [99.3, 22.1],
    [99.5, 22.9], [98.7, 23.9], [97.7, 23.9], [97.6, 24.8], [98.4, 25.6], [98.7, 27.5], [97.4, 28.2], [95.6, 28.9], [93.8, 28.3], [92.0, 27.9], [90.0, 28.2], [88.9, 27.9], [88.1, 27.9], [86.9, 28.0], [85.0, 28.6], [83.5, 29.2],
    [81.9, 30.3], [81.0, 30.2], [79.3, 31.3], [78.7, 32.6], [79.4, 33.0], [78.4, 34.3], [78.0, 35.4], [77.8, 35.5], [76.2, 35.8], [75.5, 36.6], [74.9, 37.2], [75.1, 37.4], [74.4, 38.6]];
  const HAINAN = [[108.6, 19.2], [109.5, 18.25], [110.5, 18.4], [111.0, 19.6], [110.4, 20.1], [109.2, 20.0]];
  const TAIWAN = [[121.0, 25.1], [121.9, 25.0], [121.5, 23.4], [120.85, 21.95], [120.1, 23.0], [120.3, 24.4]];
  /* where giant pandas live today: the Minshan, Qionglai, Xiangling and Liangshan ranges (Sichuan, Gansu) + the Qinling (Shaanxi) */
  const RANGE_A = [[102.2, 28.5], [103.3, 28.3], [103.6, 29.6], [103.5, 30.5], [104.1, 31.4], [104.9, 32.4], [105.2, 33.2], [104.4, 33.8], [103.4, 33.3], [103.0, 32.1], [102.6, 31.0], [102.3, 29.8]];
  const RANGE_B = [[106.2, 33.35], [107.6, 33.2], [108.8, 33.6], [108.4, 34.1], [107.0, 34.05], [106.1, 33.8]];
  const YANGTZE = [[91.5, 33.6], [94.5, 33.2], [97.3, 32.1], [99.0, 29.6], [100.1, 27.4], [101.6, 26.5], [103.1, 26.9], [104.6, 28.8], [106.6, 29.6], [108.4, 30.8], [111.3, 30.7], [112.6, 29.9], [114.3, 30.6], [116.0, 29.8], [117.6, 30.9], [118.8, 32.0], [120.4, 32.1], [121.6, 31.5]];
  const YELLOW = [[96.2, 34.9], [98.6, 34.7], [100.6, 34.9], [102.6, 35.6], [103.8, 36.1], [105.4, 37.5], [106.4, 39.1], [107.2, 40.6], [108.9, 40.8], [110.4, 40.4], [111.1, 39.1], [110.5, 37.4], [110.4, 35.2], [111.6, 34.8], [113.6, 34.9], [115.6, 35.7], [117.0, 36.7], [118.7, 37.7]];
  const MOUNTAINS = [[82.5, 32.0], [86.0, 30.4], [89.0, 31.8], [92.5, 32.3], [95.5, 33.5], [85.0, 35.2], [80.5, 34.6], [101.2, 34.4], [101.0, 27.6], [84.0, 43.6], [88.6, 43.8]];
  const proj = ([lon, lat]) => [20 + (lon - 73) * 15.25, 20 + (53.8 - lat) * 18.6];
  const MAP_X = 860, MAP_Y = 170;
  Scenes['s-home'] = {
    init(slide) {
      const svg = $('#map'), fx = $('#map-fx');
      const defs = svgEl('defs', {}, svg);
      const pat = svgEl('pattern', { id: 'pdots', width: 9, height: 9, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(30)' }, defs);
      svgEl('rect', { width: 9, height: 9, fill: '#CBE8C0' }, pat);
      svgEl('circle', { cx: 4.5, cy: 4.5, r: 2.2, fill: '#2F8A4E' }, pat);
      const glow = svgEl('radialGradient', { id: 'pglow' }, defs);
      svgEl('stop', { offset: 0, 'stop-color': '#7DBA5A', 'stop-opacity': 0.55 }, glow); svgEl('stop', { offset: 1, 'stop-color': '#7DBA5A', 'stop-opacity': 0 }, glow);
      const land = smoothPath(CHINA.map(proj), true, 0.5), hn = smoothPath(HAINAN.map(proj), true, 0.6), tw = smoothPath(TAIWAN.map(proj), true, 0.6);
      this.shadow = svgEl('path', { class: 'land-shadow', d: land + hn + tw, transform: 'translate(10 14)' }, svg);
      this.land = svgEl('path', { class: 'land', d: land }, svg);
      this.isles = [svgEl('path', { class: 'land', d: hn }, svg), svgEl('path', { class: 'land', d: tw }, svg)];
      this.country = svgEl('text', { class: 'country', x: proj([86.0, 38.6])[0], y: proj([86.0, 38.6])[1], 'text-anchor': 'middle' }, svg);
      this.country.textContent = 'CHINA';
      this.mtns = svgEl('g', {}, svg);
      MOUNTAINS.forEach(([lo, la], i) => {
        const [x, y] = proj([lo, la]), s = i % 3 ? 0.8 : 1;
        svgEl('path', { class: 'mtn', d: `M${x - 18 * s} ${y + 10 * s}L${x} ${y - 16 * s}L${x + 18 * s} ${y + 10 * s}Z` }, this.mtns);
        svgEl('path', { class: 'mtn-cap', d: `M${x - 6 * s} ${y - 7 * s}L${x} ${y - 16 * s}L${x + 6 * s} ${y - 7 * s}L${x + 2 * s} ${y - 5 * s}L${x} ${y - 8 * s}L${x - 3 * s} ${y - 5 * s}Z` }, this.mtns);
      });
      this.rivers = [YANGTZE, YELLOW].map(r => svgEl('path', { class: 'river', d: smoothPath(r.map(proj), false, 0.5) }, svg));
      /* panda range */
      const c = proj([104.0, 31.4]);
      this.glow = svgEl('ellipse', { cx: c[0] + 20, cy: c[1] - 10, rx: 120, ry: 110, fill: 'url(#pglow)' }, svg);
      this.range = svgEl('g', {}, svg);
      [RANGE_A, RANGE_B].forEach(r => svgEl('path', { d: smoothPath(r.map(proj), true, 0.5), fill: 'url(#pdots)', stroke: '#2F8A4E', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, this.range));
      /* cities */
      this.cities = svgEl('g', {}, svg);
      [['Beijing', 116.4, 39.9, 1, true], ['Chengdu', 104.07, 30.67, 1, false], ['Shanghai', 121.47, 31.23, -1, false]].forEach(([n, lo, la, side, cap]) => {
        const [x, y] = proj([lo, la]);
        const g = svgEl('g', {}, this.cities);
        if (cap) svgEl('path', { d: `M${x} ${y - 9}l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6-4.5-4.2 6.1-.7z`, fill: '#E5484D', stroke: '#fff', 'stroke-width': 1.5 }, g);
        else svgEl('circle', { class: 'city', cx: x, cy: y, r: 5.5 }, g);
        const t = svgEl('text', { class: 'label', x: x + side * 16, y: y + 6, 'text-anchor': side > 0 ? 'start' : 'end' }, g);
        t.textContent = n;
      });
      /* compass + scale bar (1° of latitude ≈ 111 km → 1000 km ≈ 167 px) */
      const comp = svgEl('g', { transform: 'translate(930 610)' }, fx);
      svgEl('circle', { r: 40, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 2, opacity: 0.3 }, comp);
      this.compass = svgEl('g', {}, comp);
      svgEl('path', { d: 'M0-34L8 0 0 34-8 0Z', fill: '#2B2140', opacity: 0.22 }, this.compass);
      svgEl('path', { d: 'M0-34L8 0H-8Z', fill: '#E5484D' }, this.compass);
      const nt = svgEl('text', { class: 'label', x: 0, y: -50, 'text-anchor': 'middle' }, comp); nt.textContent = 'N';
      const kmPx = 1000 / 111.2 * 18.6;
      const sb = svgEl('g', { transform: 'translate(40 690)' }, svg);
      svgEl('path', { d: `M0 0H${kmPx.toFixed(1)}M0-8V8M${kmPx.toFixed(1)}-8V8`, stroke: 'var(--ink)', 'stroke-width': 3, fill: 'none' }, sb);
      const st = svgEl('text', { class: 'label', x: kmPx + 16, y: 6 }, sb); st.textContent = '1000 km';
      /* ripple marks the answer once, when the range appears */
      this.ripples = [0, 1].map(() => svgEl('circle', { class: 'ripple', cx: c[0], cy: c[1], r: 46, opacity: 0 }, fx));
      /* the little panda stands on its home, with a label above */
      this.m = $('#map-panda');
      const w = 118, h = w * 1.28;
      /* it stands just west of the range so the green area stays visible */
      this.m.style.left = (MAP_X + c[0] - 92 - w / 2) + 'px';
      this.m.style.top = (MAP_Y + c[1] + 34 - h * 0.88) + 'px';
      this.pill = document.createElement('div');
      this.pill.className = 'abs map-pill';
      this.pill.innerHTML = '<i><svg viewBox="0 0 24 24" width="18" height="18" fill="#2F8A4E"><path d="M12 22s7-6.3 7-12a7 7 0 0 0-14 0c0 5.7 7 12 7 12z"/></svg></i>Pandas live here!';
      slide.appendChild(this.pill);
      const top = proj([104.4, 33.9]);
      this.pillAt = [MAP_X + top[0], MAP_Y + top[1] - 16];
    },
    enter(slide) {
      const sp = Kit.spring(120, 14), T = (el, kf, o) => Motion.track(slide, el.animate(kf, Object.assign({ fill: 'both' }, o)));
      Motion.draw(this.land, 200, 1800, slide);
      this.isles.forEach((p, i) => Motion.draw(p, 1300 + i * 150, 600, slide));
      [this.land].concat(this.isles).forEach(p => T(p, [{ fillOpacity: 0 }, { fillOpacity: 1 }], { duration: 900, delay: 1300 }));
      T(this.shadow, [{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 1500 });
      T(this.country, [{ opacity: 0 }, { opacity: 0.18 }], { duration: 900, delay: 1600 });
      T(this.mtns, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: 1700 });
      this.rivers.forEach((r, i) => Motion.draw(r, 1800 + i * 250, 1300, slide));
      T(this.cities, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 2300 });
      T(this.glow, [{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 2500 });
      const c = proj([104.0, 31.4]);
      T(this.range, [{ opacity: 0, transform: 'scale(.2)', transformOrigin: `${c[0]}px ${c[1]}px` }, { opacity: 1, transform: 'none', transformOrigin: `${c[0]}px ${c[1]}px` }], { duration: sp.duration * 1.3, easing: sp.easing, delay: 2500 });
      this.ripples.forEach((r, i) => T(r, [{ opacity: 0.9, transform: 'scale(.3)' }, { opacity: 0, transform: 'scale(2.4)' }], { duration: 1600, delay: 2700 + i * 500, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' }));
      const sp2 = Kit.spring(140, 12);
      T(this.m, [{ transform: 'translateY(-260px) scale(.8, 1.1)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: 'none', opacity: 1 }], { duration: sp2.duration, easing: sp2.easing, delay: 3000 });
      this.pill.style.left = this.pillAt[0] + 'px'; this.pill.style.top = this.pillAt[1] + 'px';
      this.pill.style.transform = 'translate(-50%, -100%)';
      T(this.pill, [{ opacity: 0, transform: 'translate(-50%, -80%) scale(.6)' }, { opacity: 1, transform: 'translate(-50%, -100%)' }], { duration: sp2.duration, easing: sp2.easing, delay: 3500 });
      later(slide, 3600, () => { this.m.chirp(); this.m.wave(); });
      every(slide, 4800, () => (Math.random() < 0.5 ? this.m.wave() : this.m.hop()));
      this.t0 = performance.now();
    },
    frame() {
      const T = (performance.now() - (this.t0 || 0)) / 1000;
      this.compass.setAttribute('transform', `rotate(${(Math.sin(T * 0.9) * 8).toFixed(2)})`);
    },
  };

  /* ═════════ 6 · BODY: labelled panda with drawing leader lines and a tour ═════════ */
  Scenes['s-body'] = {
    init(slide) {
      this.m = $('#body-panda');
      this.items = Kit.leaders($('#body-lines'), $$('.callout', slide), { el: this.m, left: 700, top: 300, width: 520, viewW: 500 });
    },
    enter(slide) {
      this.items.enter(slide);
      every(slide, 6000, () => this.m.chirp());
    },
    leave() { this.m.highlight(null); this.m.lookAt(null); },
  };

  /* ═════════ 7 · FOOD: a 24-hour clock fills with meals while the panda munches ═════════ */
  const BOUTS = [[0.5, 2.5], [4.5, 6.5], [8, 10], [12, 14], [16, 18], [20, 22]];   // about 12 h of eating in a day
  const RC = 350, RR = 280;
  const at = (h, r) => { const a = (h / 24) * Math.PI * 2 - Math.PI / 2; return [RC + Math.cos(a) * r, RC + Math.sin(a) * r]; };
  Scenes['s-food'] = {
    init() {
      const svg = $('#food-ring');
      svgEl('circle', { class: 'track', cx: RC, cy: RC, r: RR }, svg);
      for (let h = 0; h < 24; h++) {
        const big = h % 6 === 0, [x0, y0] = at(h, RR + 30), [x1, y1] = at(h, RR + (big ? 48 : 40));
        svgEl('line', { class: 'tick' + (big ? ' big' : ''), x1: x0, y1: y0, x2: x1, y2: y1 }, svg);
      }
      [[0, 'midnight'], [6, '6 am'], [12, 'midday'], [18, '6 pm']].forEach(([h, txt]) => {
        const [x, y] = at(h, RR + 76);
        const t = svgEl('text', { class: 'hour', x, y: y + 7, 'text-anchor': 'middle' }, svg); t.textContent = txt;
      });
      this.bouts = BOUTS.map(([h0, h1]) => {
        const [x0, y0] = at(h0, RR), [x1, y1] = at(h1, RR);
        const p = svgEl('path', { class: 'bout', d: `M${x0.toFixed(1)} ${y0.toFixed(1)}A${RR} ${RR} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}` }, svg);
        const L = p.getTotalLength ? p.getTotalLength() || 1 : 1;
        p.style.strokeDasharray = `${L} ${L}`; p.style.strokeDashoffset = L; p.style.opacity = 0;
        return { p, L, h0, h1, shown: -1 };
      });
      this.hand = svgEl('g', {}, svg);
      svgEl('circle', { class: 'halo', cx: RC, cy: RC - RR, r: 26 }, this.hand);
      svgEl('circle', { class: 'hub', cx: RC, cy: RC - RR, r: 13 }, this.hand);
      this.hours = $('#food-hours');
      this.m = $('#food-panda');
    },
    enter(slide) {
      this.t0 = performance.now() + 1300; this.D = 7000; this.done = false; this.last = -1; this.inBout = -1;
      this.bouts.forEach(b => { b.p.style.strokeDashoffset = b.L; b.p.style.opacity = 0; b.shown = -1; });
      this.hours.textContent = '0';
      const bar = $('.mb-b', slide);
      Motion.track(slide, bar.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 1400, delay: 900, easing: Motion.EASE.out, fill: 'both' }));
      every(slide, 5200, () => { if (this.done) (Math.random() < 0.5 ? this.m.munch(2.4) : this.m.bob(1.6)); });
    },
    frame() {
      if (!this.bouts || this.done) return;
      const p = clamp((performance.now() - this.t0) / this.D, 0, 1), h = p * 24;
      this.hand.setAttribute('transform', `rotate(${(p * 360).toFixed(2)} ${RC} ${RC})`);
      let total = 0, inside = -1;
      this.bouts.forEach((b, i) => {
        const f = clamp((h - b.h0) / (b.h1 - b.h0), 0, 1);
        if (f !== b.shown) { b.shown = f; b.p.style.strokeDashoffset = (b.L * (1 - f)).toFixed(1); b.p.style.opacity = f > 0 ? 1 : 0; }
        total += f * (b.h1 - b.h0);
        if (h > b.h0 && h < b.h1) inside = i;
      });
      if (inside !== this.inBout) { this.inBout = inside; if (inside >= 0) this.m.munch(1.6); }
      const shown = Math.round(total);
      if (shown !== this.last) { this.last = shown; this.hours.textContent = shown; }
      if (p >= 1) { this.done = true; this.m.heartWings(1.6); this.m.emit('sparkle', 4); }
    },
  };

  /* ═════════ 8 · WHAT DO PANDAS DO ═════════ */
  Scenes['s-do'] = {
    enter(slide) {
      /* the playing cub rolls over and over; the sleeping one just snores (its sleepy mood breathes and sends up Zzz) */
      $$('chubby-panda[data-loop="roll"]', slide).forEach(m => later(slide, 1100, () => { m.roll(); every(slide, 3400, () => m.roll()); }));
    },
  };

  /* ═════════ 9 · LIFE CYCLE: a path draws and the stages pop in as it reaches them ═════════ */
  const STAGES = [
    ['Day 1', 'Newborn', 'Pink and tiny: as heavy as an apple!'],
    ['1 month', 'Black and white', 'Now it is black and white.'],
    ['6–8 weeks', 'Eyes open', 'Now it can see its mum.'],
    ['6 months', 'First bamboo', 'It starts to eat bamboo.'],
    ['1½–2 years', 'Bye, mum!', 'It leaves its mum and lives alone.'],
    ['Adult', 'Gentle giant', 'It lives about 20 years in the wild.'],
  ];
  Scenes['s-life'] = {
    init() {
      const pts = [[240, 520], [530, 676], [820, 520], [1110, 676], [1400, 520], [1690, 676]];
      const svg = $('#life-path');
      const d = smoothPath([[40, 600]].concat(pts, [[1880, 600]]), false, 0.6);
      svgEl('path', { class: 'track', d }, svg);
      this.path = svgEl('path', { class: 'draw', d }, svg);
      this.marker = svgEl('g', {}, svg);
      svgEl('circle', { r: 24, fill: '#FFC83A', opacity: 0.35 }, this.marker);
      svgEl('circle', { r: 12, fill: 'var(--accent)' }, this.marker);
      const total = this.path.getTotalLength();
      const host = $('#life-nodes');
      this.nodes = pts.map((p, i) => {
        const el = document.createElement('div');
        el.className = 'node';
        el.style.left = p[0] + 'px'; el.style.top = (p[1] - 88) + 'px';
        const art = PandaArtwork.life[i];
        const icon = art ? PandaArtwork.svg(art, STAGES[i][1]) : '<chubby-panda data-mascot perch="none" bamboo mood="happy" idle="low"></chubby-panda>';
        el.innerHTML = `<div class="badge">${icon}</div><span class="when">${STAGES[i][0]}</span><h4>${STAGES[i][1]}</h4><p>${STAGES[i][2]}</p>`;
        host.appendChild(el);
        let lo = 0, hi = total;
        for (let k = 0; k < 24; k++) { const mid = (lo + hi) / 2; (this.path.getPointAtLength(mid).x < p[0] ? (lo = mid) : (hi = mid)); }
        return { el, f: lo / total };
      });
      this.total = total;
    },
    enter(slide) {
      this.done = false;
      const D = 3400;
      Motion.draw(this.path, 500, D, slide);
      this.t0 = performance.now() + 500; this.D = D;
      const sp = Kit.spring(150, 12);
      this.nodes.forEach(n => {
        const b = n.el.querySelector('.badge'), rest = [...n.el.children].slice(1);
        const delay = 500 + n.f * D * 0.92;
        Motion.track(slide, b.animate([{ transform: 'scale(0) rotate(-40deg)' }, { transform: 'none' }], { duration: sp.duration, easing: sp.easing, delay, fill: 'backwards' }));
        rest.forEach((r, j) => Motion.track(slide, r.animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: Motion.EASE.out, delay: delay + 150 + j * 80, fill: 'backwards' })));
        later(slide, delay + 200, () => { const m = n.el.querySelector('chubby-panda'); if (m) { m.paused = false; m.chirp(); m.emit('heart', 3); } });
      });
    },
    frame() {
      if (!this.path || !this.t0) return;
      const p = clamp((performance.now() - this.t0) / this.D, 0, 1);
      if (p >= 1 && this.done) return;
      this.done = p >= 1;
      const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      const pt = this.path.getPointAtLength(e * this.total);
      this.marker.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
      this.marker.setAttribute('opacity', p > 0 && p < 1 ? 1 : 0);
    },
  };

  /* ═════════ 10 · GRAMMAR: the "s" jumps from the noun (Pandas) to the verb (eats) ═════════ */
  Scenes['s-grammar'] = {
    init(slide) { this.card = $('#s-card', slide); this.token = $('#s-token', slide); this.svg = $('#s-path', slide); this.m = $('#grammar-panda'); this.verb = $('.s-verb', this.card); this.noun = $('.s-noun', this.card); },
    measure() {
      const k = Deck.scale, cr = this.card.getBoundingClientRect();
      const box = el => { const r = el.getBoundingClientRect(); return { x: (r.left - cr.left) / k + r.width / k / 2, top: (r.top - cr.top) / k, bottom: (r.bottom - cr.top) / k }; };
      const a = box(this.noun), b = box(this.verb);
      this.a = [a.x, a.bottom - 6]; this.b = [b.x, b.top + 10];
      const mx = (this.a[0] + this.b[0]) / 2 + 40, my = (this.a[1] + this.b[1]) / 2;
      this.svg.innerHTML = '';
      this.curve = svgEl('path', { d: `M${this.a[0].toFixed(1)} ${this.a[1].toFixed(1)}Q${mx.toFixed(1)} ${(my - 10).toFixed(1)} ${this.b[0].toFixed(1)} ${this.b[1].toFixed(1)}` }, this.svg);
      this.L = this.curve.getTotalLength();
    },
    enter(slide) {
      this.ready = false;
      later(slide, 1500, () => {
        this.measure(); this.ready = true; this.t0 = performance.now();
        Motion.track(slide, this.curve.animate([{ opacity: 0 }, { opacity: 0.7 }], { duration: 700, fill: 'both' }));
      });
      every(slide, 5600, () => this.m.chirp());
    },
    leave() { this.ready = false; this.token.style.opacity = 0; },
    resize() { if (this.ready) this.measure(); },
    frame() {
      if (!this.ready) return;
      const T = ((performance.now() - this.t0) / 1000) % 3.2;
      const verb = this.verb, noun = this.noun;
      if (T < 0.35) {             /* the s on "Pandas" lights up */
        const q = T / 0.35;
        this.token.style.opacity = q.toFixed(3);
        this.token.style.transform = `translate(${this.a[0].toFixed(1)}px, ${(this.a[1] - 30).toFixed(1)}px) scale(${(0.5 + q * 0.5).toFixed(3)})`;
      } else if (T < 1.55) {      /* it travels along the dashed curve */
        const q = (T - 0.35) / 1.2, e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
        const pt = this.curve.getPointAtLength(e * this.L);
        this.token.style.opacity = 1;
        this.token.style.transform = `translate(${pt.x.toFixed(1)}px, ${(pt.y - 30 * (1 - e)).toFixed(1)}px) scale(${(1 + Math.sin(q * Math.PI) * 0.18).toFixed(3)})`;
        if (!this.landed && e > 0.98) { this.landed = true; verb.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.6) translateY(-6px)' }, { transform: 'scale(1)' }], { duration: 600, easing: Motion.EASE.back }); }
      } else if (T < 1.9) {       /* lands on "eats" and fades */
        this.token.style.opacity = (1 - (T - 1.55) / 0.35).toFixed(3);
      } else { this.token.style.opacity = 0; this.landed = false; if (!this.nounPulse) { this.nounPulse = true; noun.animate([{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }], { duration: 900 }); } }
      if (T < 1.9) this.nounPulse = false;
    },
  };

  /* ═════════ 11 · QUIZ ═════════ */
  Scenes['s-quiz'] = {
    init(slide) {
      this.m = $('#quiz-panda');
      slide.addEventListener('lesson:answer', e => { if (e.detail.correct) this.m.setMood('happy'); else this.m.setMood('curious'); clearTimeout(this.tid); this.tid = setTimeout(() => this.m.setMood('curious'), 1800); });
      slide.addEventListener('lesson:done', e => { if (e.detail.score === e.detail.total) this.m.setMorph('party', 700); });
    },
    enter(slide) { this.m.setMorph('normal', 0); every(slide, 6000, () => this.m.chirp()); },
  };

  /* ═════════ 12 · FINALE + RECAP ═════════ */
  Scenes['s-finale'] = {
    init(slide) {
      this.fx = confetti($('#confetti'), ['#9CCB6E', '#6FAE52', '#3F9A55', '#FFD45A', '#FF8E3C', '#FFFFFF', '#2F2A39', '#FF6B8B']);
      this.m = $('#fin-panda');
      $('#party').addEventListener('click', e => { e.stopPropagation(); this.fx.burst(960, 700, 160); this.m.dance(4); sfx('correct'); });
      $$('#word-chips .chip', slide).forEach(c => c.addEventListener('click', e => {
        e.stopPropagation(); say(c.dataset.say); this.m.chirp();
        c.classList.add('on'); setTimeout(() => c.classList.remove('on'), 900);
      }));
      slide.addEventListener('pointerdown', e => {
        if (e.target.closest('button, [data-mascot], .card')) return;
        const r = $('#stage').getBoundingClientRect(), k = Deck.scale;
        this.fx.burst((e.clientX - r.left) / k, (e.clientY - r.top) / k, 50);
      });
    },
    enter(slide) {
      this.fx.fit();
      later(slide, 900, () => { this.fx.burst(560, 760, 70); this.fx.burst(1360, 760, 70); this.m.chirp(); });
      later(slide, 1600, () => this.m.dance(3.4));
      liven(slide, this.m, ['heartWings', 'roll', 'dance', 'wave'], 4600);
    },
    leave() { this.fx.clear(); },
    resize() { this.fx.fit(); },
    frame(t, dt) { this.fx.frame(t, dt); },
  };
})();
