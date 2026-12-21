/* ============ more places: cover, the band of the example, one or many, the opinion meter, the premiere ============ */
const HOLES = [0, 1, 2, 3, 4, 5].map(i => i * TAU / 6);
const digit = (s, x, y, size, col, w = 900) => { c.font = `${w} ${size}px Studio, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = col; c.fillText(s, x, y); };

/* a round token of a topic */
const TOK = { music: ['#5F9F9A', '#437F7D'], food: ['#E3B55E', '#CF9F48'], costumes: ['#8874A8', '#6B588A'], activities: ['#A9C7B4', '#7B9B71'], guests: ['#6D8FBD', '#4F6C9B'] };
function token(id, x, y, r, rim = C.paper, rot = 0) {
  at(x, y, () => {
    circ(0, 0, 60, rim); circ(0, 0, 53, TOK[id][0]); c.save(); c.beginPath(); c.arc(0, 0, 53, 0, TAU); c.clip();
    if (id === 'music') { rays(0, 0, 10, '#69A8A2', .2, 1, 80); note(-4, 26, .74, C.paper, 0, 1); }
    if (id === 'food') { circ(0, 40, 46, TOK.food[1]); at(0, 40, () => burger(0, 0, 0, 0, 0), 0, .66); }
    if (id === 'costumes') { poly([-60, 60, 0, -60, 60, 60], TOK.costumes[1]); at(0, 26, () => fillP('M-56 -48 C-34 -66 -14 -56 0 -46 C14 -56 34 -66 56 -48 C66 -20 44 0 22 -4 C8 -8 4 -18 0 -20 C-4 -18 -8 -8 -22 -4 C-44 0 -66 -20 -56 -48Z', C.cor), 0, .74); at(-19, 4, () => ell(0, 0, 10, 7, '#4B3C68', .2)); at(19, 4, () => ell(0, 0, 10, 7, '#4B3C68', -.2)); at(26, -14, () => { ell(0, -14, 7, 20, C.mus); }, .55); at(18, -16, () => { ell(0, -12, 6, 18, C.paper); }, .15); }
    if (id === 'activities') { circ(0, 62, 46, TOK.activities[1]); for (const [q, col] of [[35, '#8E5B34'], [32, C.paper], [24, C.cor], [16, C.paper], [8, C.mus]]) circ(0, 0, q, col); at(3, -1, () => arrow(0, 0, -2.6 + PI, .42)); }
    if (id === 'guests') { circ(-24, 58, 32, C.cor); circ(24, 60, 32, C.plum); at(-19, 10, () => guestHead(GUESTS[2], 2, 1, 0, .5), 0, .5); at(22, 12, () => guestHead(GUESTS[3], 3, 1, 0, .5), 0, .47); }
    c.restore();
  }, rot, r / 60);
}

/* the words of the cover: three lines cut to the shape of the disc */
const TITLE = [{ s: 'What', w: 400, ax: { w: .35, k: 1 } }, { s: 'do you', w: 500, ax: { w: .15, k: 1 } }, { s: 'think?', w: 452, ax: { w: .2, k: 1 } }];
const starburst = (x, y, r, col, n = 12) => { for (let i = 0; i < n; i++) { const b = i * TAU / n, q = i % 2 ? .58 : 1; line(x + cos(b) * r * .2, y + sin(b) * r * .2, x + cos(b) * r * q, y + sin(b) * r * q, col, 5); circ(x + cos(b) * r * q, y + sin(b) * r * q, i % 2 ? 4 : 8, col); } };

Object.assign(WORLDS, {
  /* ------------------------------------------------ cover */
  cover: {
    field: '#4A4070', accent: ['#DB8067', '#E3B55E', '#5F9F9A'], hats: [null, null],
    back(s) {
      full(this.field); const { k, T: t } = s, e = E.out(k);
      [[110, 190, 84], [1490, 236, 92], [420, 640, 60], [1196, 640, 58], [-250, 520, 90], [1850, 560, 90], [398, 92, 50], [1210, 96, 54], [70, 610, 54], [1540, 640, 50]].forEach(([x, y, r], i) => { const q = stag(k, i, 10, .5); if (q > 0) at(x, y, () => starburst(0, 0, r, '#5A5084'), i * .3 + t * .05 * (i % 2 ? 1 : -1), q); });
      // each hero has a big paper sun behind
      const b1 = E.back(clamp(t * 1.5 - .2)), b2 = E.back(clamp(t * 1.5 - .45)), z = Math.min(1, k * 1.3);
      circ(276, 560, 286 * b1 * z, '#5A5084'); circ(276, 560, 246 * b1 * z, '#CE8F9C'); circ(1324, 560, 286 * b2 * z, '#5A5084'); circ(1324, 560, 246 * b2 * z, '#5F9F9A');
      floorBand(862, '#3D345F', '#352D54'); ell(800, 966, 720 * e, 62, '#4B4173'); ell(800, 966, 640 * e, 50, '#564B80');
      bulbs(VIS.y0 - 26, 46, k, t, .55);
    },
    under(s, x, y, q) { // the tail of the big bubble goes to A
      const u = E.back(clamp(s.T * 1.6 - 1.5)); if (u > 0) at(x, y, () => { fillP('M-318 60 C-350 100 -366 96 -404 100 C-366 128 -300 150 -240 190Z', C.mus); }, 0, u * q);
    },
    over(s, x, y, q = 1) {
      if (q <= .01) return; const t = s.T;
      at(x, y, () => {
        const u = E.back(clamp(t * 1.6 - 1.5)); if (u > 0) fillP('M-318 74 C-344 98 -360 98 -388 101 C-356 118 -300 138 -250 160Z', C.paper);
        let yy = -178; TITLE.forEach((l, n) => {
          const z = 100 * l.w / kwidth(l.s, 100, l.ax); yy += z * .76; const j0 = n * 3;
          ktext(l.s, 0, yy, { size: z, ax: i => { const g = E.el(clamp((t - .75 - (i + j0) * .07) / 1.1)), wv = t > 3 ? .5 + .5 * sin(t * 1.5 - (i + j0) * .55) : 0; return { w: lerp(1.6, l.ax.w, g) - wv * .22, k: lerp(-1, 1, clamp(g)) - wv * .16 }; }, col: n === 2 ? '#B9543E' : C.ink, tf: (i, g) => { const p = clamp((t - .75 - (i + j0) * .07) / .5); return { a: clamp(p * 3), y: (1 - E.back(p)) * 150, sy: lerp(.2, 1, E.back(p)), sx: 1, r: g.ch === '?' ? sin(t * 2.2) * .07 : 0 }; } }); yy += z * .13;
        });
        // the topics go round like small planets
        for (let i = 0; i < 5; i++) { const g = E.back(clamp((t - 1.5 - i * .12) / .6)); if (g <= 0) continue; const b = -PI / 2 + (i - 2) * .5 + t * 0 + sin(t * .7) * .05 - (1 - clamp(g)) * 1.4; const R = 348; token(ORDER[i], cos(b) * R, sin(b) * R, 52 * g, C.mus, sin(t * 1.4 + i) * .09); }
      }, 0, q);
    },
    front(s) {
      const t = s.T, q = E.back(clamp((t - 2) / .6)), h = E.out(clamp(s.k * 1.2));
      if (q > .01 && h > .01) fade(clamp(h * 2 - .6), () => at(800, 806, () => { rr(-268 * q, -44, 536 * q, 88, 44, alpha(C.ink, .28)); rr(-274 * q, -50, 548 * q, 88, 44, C.mus); clipTo(() => rrPath(-274 * q, -50, 548 * q, 88, 44), () => ktext('Everyday English', 0, 14, { size: 54, ax: { w: .1, k: .55 }, col: C.ink, tf: i => { const p = E.back(letterIn(t - 2.15, i, .025, .4)); return { y: (1 - p) * 60, a: clamp(p * 2) }; } })); }));
      const p = t - 2.6; if (p > 0) fade(clamp(h * 2 - .6), () => ktext('Asking for/expressing opinions', 800, 906, { size: 45, ax: { w: 0, k: .1 }, col: C.paper, tf: i => { const g = E.out(letterIn(p, i, .018, .5)); return { a: g, y: (1 - g) * 26 }; } }));
    }
  },

  /* ------------------------------------------------ the band: the example of the book */
  band: {
    field: '#8E9666', accent: ['#C9CF9F', '#DB8067', '#E3B55E'], hats: [null, null],
    back(s) {
      full(this.field); const { k, a, m, t } = s, e = E.out(k);
      // light cones from above
      for (const [x, d, q] of [[-150, .42, 0], [470, .12, 1], [1130, -.12, 2], [1750, -.42, 3]]) { const b = PI / 2 - d + sin(t * 1.7 + q * 1.4) * .14 * a, w = .13 * e; poly([x, -260, x + cos(b - w) * 1900, -260 + sin(b - w) * 1900, x + cos(b + w) * 1900, -260 + sin(b + w) * 1900], '#99A171'); }
      for (let i = 0; i < 7; i++) { const x = 100 + i * 233, q = stag(k, i, 7, .5); at(x, 150 + (i % 2) * 60, () => { const r = 26 * q; poly([0, -r * 2, r * .8, 0, 0, r * 2, -r * .8, 0], '#99A171'); }, sin(t * 2 + i) * .2 * a); }
      floorBand(862, '#6F774C', '#646C43'); ell(800, 966, 720 * e, 62, '#7D8558'); ell(800, 966, 640 * e, 50, '#89915F');
      flags(VIS.y0 - 34, 40, [C.cor, C.paper, C.mus, C.teal], E.back(clamp(k)), t, a);
    },
    over(s, x, y, q = 1) {
      if (q <= .01) return; const { a, t } = s, beat = a * Math.max(0, sin(t * 9.4)) ** 3;
      at(x, y, () => { for (let i = 0; i < 10; i++) { const b = i * TAU / 10 + .16; at(cos(b) * 205, sin(b) * 205, () => rr(-8, -15, 16, 30, 6, '#F4DA9C'), b + PI / 2); } circ(0, 0, 152 + beat * 7, '#FCF7ED'); ringS(0, 0, 128, 7, C.mus); circ(0, 0, 100, C.tealM); digit('6', 0, 56, 160, C.paper); }, 0, q);
    },
    front(s) {
      const { k, a, m, t } = s, up = (i, fn) => { const q = stag(k, i, 6, .55, E.back); if (q > .01) at(0, (1 - q) * 640, fn); }, hit = (f, p) => a * Math.max(0, sin(t * f + p)) ** 4;
      const cym = (x, h, r, p, tilt) => { line(x, TOP, x, TOP - h, '#E6D3B4', 7); at(x, TOP - h, () => { ell(0, 0, r, r * .19, C.musD); ell(0, -4, r, r * .18, C.mus); ell(-r * .3, -7, r * .42, r * .06, C.musL); circ(0, -12, 9, C.musD); }, tilt + hit(9.4, p) * .3); };
      up(1, () => cym(510, 330, 92, 0, -.12)); up(2, () => cym(1090, 330, 92, 1.6, .12));
      const drum = (x, h, w, col, d, p) => { const y = TOP - hit(9.4, p) * 5; ell(x, y - 4, w / 2, 14, d); rect(x - w / 2, y - h, w, h - 4, col); rect(x + w * .2, y - h, w * .3, h - 4, d); for (let i = 0; i < 4; i++) rr(x - w / 2 + 12 + i * (w - 30) / 3, y - h + 14, 7, h - 32, 3, '#F4DA9C'); ell(x, y - h, w / 2 + 5, 17, '#F4DA9C'); ell(x, y - h - 2, w / 2 - 4, 13, C.paper); };
      up(3, () => { line(560, TOP - 118 - hit(9.4, .8) * 34, 640, TOP - 170 - hit(9.4, .8) * 44, '#C9984A', 9); drum(566, 104, 172, C.teal, C.tealM, .8); }); up(4, () => { line(1040, TOP - 144 - hit(9.4, 2.4) * 34, 968, TOP - 196 - hit(9.4, 2.4) * 44, '#C9984A', 9); drum(1030, 128, 178, C.cor, C.corD, 2.4); });
      up(0, () => { counter(800, 780, '#E3B55E', '#B97C48', '#9A6335', null, () => { for (let i = 0; i < 13; i++) { rect(412 + i * 60, TOP + 40, 5, 200, '#A36C3B'); } for (let i = 0; i < 9; i++) { const on = a > .05 ? .5 + .5 * sin(t * 8 - i) : .5; circ(452 + i * 87, TOP + 74, 12, mix('#E8C67C', '#FFF7DC', on)); } }); });
      if (a > .05 && m > 0) for (let i = 0; i < 6; i++) { const u = (t * .42 + i / 6) % 1, x = 800 + (i % 2 ? 1 : -1) * (120 + u * 260 + (i % 3) * 30), y = 560 - u * 380 + sin(t * 3 + i) * 18; fade(a * sin(u * PI), () => note(x, y, .95, i % 3 ? C.paper : C.musL, sin(t * 4 + i) * .2, i % 2)); }
    }
  },

  /* ------------------------------------------------ one or many */
  one: {
    field: '#D4A0A6', accent: ['#F0CED3', '#7E6A9E', '#E3B55E'], hats: [null, null],
    back(s) {
      full(this.field); const { k, t } = s, e = E.io(clamp(k * 1.2));
      rect(800, V.y0, V.x1 - 800, V.y1 - V.y0, '#C98F98'); // left: one of everything, right: many
      ringS(290, 420, 330 * e, 46, '#DCAEB3'); ringS(290, 420, 470 * e, 30, '#DCAEB3');
      for (let j = -3; j < 9; j++) for (let i = 0; i < 12; i++) { const x = 880 + i * 124 + (j % 2 ? 62 : 0), y = 40 + j * 124, q = stag(k, i + j + 3, 20, .4); if (q > 0) circ(x, y, 31 * q, '#D09AA2'); }
      floorBand(862, '#B57C88', '#A8707C'); ell(800, 962, 420 * e, 56, '#C08893');
    },
    under(s, x, y, q = 1) {                        // the second disc comes out of the first
      const u = E.back(clamp((s.k - .3) / .7)) * q; if (u > .01) ringsAt(lerp(x, 1310, u), y, RINGS.one.map(([r, c2], i) => [r, i ? c2 : '#7E6A9E']), Math.min(1, u * 1.2));
    },
    over() {},
    front() {}
  },

  /* ------------------------------------------------ the opinion meter */
  meter: {
    field: '#EADBBE', accent: ['#DB8067', '#E3B55E', '#5F9F9A'], hats: [null, null],
    back(s) {
      full(this.field); const { k } = s, e = E.out(k);
      rays(DISC.meter[0], 640, 28, '#F0E4CC', PI / 28, e);
      floorBand(862, '#D9C49C', '#CBB48A'); ell(800, 966, 720 * e, 62, '#E3D0AB'); ell(800, 966, 640 * e, 50, '#EBDCBB');
    },
    over(s, x, y, q = 1) {                         // five zones with faces and a needle that swings
      if (q <= .01) return; const Z = ['#B9604E', '#DB8F72', '#E7C987', '#9FB98A', '#4F8E74'], v = s.v === undefined ? 0 : s.v, on = s.on === undefined ? -1 : s.on;
      at(x, y, () => {
        for (let i = 0; i < 5; i++) { const a0 = PI + i * PI / 5 + .012, e = E.back(clamp((s.k - i * .07) / .6)), a1 = a0 + (PI / 5 - .024) * Math.max(0, e), hot = on === i ? 1 : 0; c.beginPath(); c.arc(0, 0, 400 + hot * 12, a0, a1); c.arc(0, 0, 306, a1, a0, true); c.closePath(); c.fillStyle = Z[i]; c.fill(); if (e > .5) { const m = a0 + PI / 10; meterFace(cos(m) * 353, sin(m) * 353, 30 * (1 + hot * .22), i, s.T); } }
        const b = -PI / 2 + v * PI * .4; at(0, 0, () => { poly([-15, -200, 15, -200, 0, -296], C.ink); rr(-15, -206, 30, 40, 10, C.ink); }, b + PI / 2);
      }, 0, q);
    },
    front() {}
  },

  /* ------------------------------------------------ the premiere */
  reel: {
    field: '#4A4070', accent: ['#B45C5E', '#E3B55E', '#5F9F9A'], hats: [null, null],
    back(s) {
      full(this.field); const { k, T: t } = s;
      [[60, 70, 62], [1000, 640, 70], [1545, 560, 76], [-200, 500, 90], [1800, 460, 90]].forEach(([x, y, r], i) => { const q = stag(k, i, 4, .6); if (q > 0) at(x, y, () => starburst(0, 0, r, '#5A5084'), i * .3, q); });
      floorBand(748, '#3D345F', '#352D54');
    },
    over(s, x, y, q = 1) {
      if (q <= .01) return; at(x, y, () => { for (const b of HOLES) circ(cos(b) * 84, sin(b) * 84, 27, '#4A4070'); for (const b of HOLES) circ(cos(b + PI / 6) * 118, sin(b + PI / 6) * 118, 7, '#BE8D3D'); }, PRE.ang * .8, q);
    },
    front(s) { premiereView(s); }
  }
});
function meterFace(x, y, r, i, t) {
  at(x, y, () => {
    circ(0, 0, 34, C.paper); const I = C.ink;
    if (i === 0) { for (const s of [-1, 1]) { line(s * 17, -12, s * 6, -7, I, 4.5); circ(s * 11, -2, 4, I); } curve([-12, 17, 0, 5, 12, 17], I, 5); }
    if (i === 1) { for (const s of [-1, 1]) circ(s * 11, -5, 4.5, I); curve([-11, 14, 0, 7, 11, 14], I, 5); }
    if (i === 2) { for (const s of [-1, 1]) circ(s * 11, -5, 4.5, I); line(-10, 11, 10, 11, I, 5); }
    if (i === 3) { for (const s of [-1, 1]) circ(s * 11, -5, 4.5, I); curve([-12, 8, 0, 20, 12, 8], I, 5); }
    if (i === 4) { for (const s of [-1, 1]) star5(s * 12, -6, 9, C.musD); c.beginPath(); c.moveTo(-14, 5); c.quadraticCurveTo(0, 8, 14, 5); c.quadraticCurveTo(10, 23, 0, 23); c.quadraticCurveTo(-10, 23, -14, 5); c.fillStyle = '#5B2B41'; c.fill(); }
  }, 0, r / 34);
}
Object.assign(RINGS, {
  cover: [[366, '#E3B55E'], [330, '#FCF7ED'], [328, '#FCF7ED'], [326, '#FCF7ED'], [324, '#FCF7ED'], [322, '#FCF7ED'], [320, '#FCF7ED'], [318, '#FCF7ED']],
  band: [[232, '#8F4636'], [226, '#DB8067'], [188, '#B45C46'], [178, '#F4DA9C'], [166, '#FCF7ED'], [150, '#FCF7ED'], [130, '#FCF7ED'], [100, '#4C8B88']]
});
Object.assign(DISC, { cover: [800, 414], band: [800, 474], meter: [540, 640], reel: [1336, 64] });
const ORDER = ['music', 'food', 'costumes', 'activities', 'guests'];
