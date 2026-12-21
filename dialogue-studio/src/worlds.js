/* ============ worlds: the five places of the party. One disc lives through all of them ============
   s = { k: entrance 0..1, a: action 0..1, m: mood -1..1, t: action clock (stands still while a = 0) } */
const FL = 930, TOP = 668;                         // the floor under the shoes; the counter line (= top of the tray)
const BLEED = 1100;
const V = { x0: -BLEED, y0: -BLEED, x1: 1600 + BLEED, y1: 1000 + BLEED };
const full = col => rect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0, col);
const floorBand = (y, col, line2) => { rect(V.x0, y, V.x1 - V.x0, V.y1 - y, col); if (line2) rect(V.x0, y, V.x1 - V.x0, 7, line2); };

/* the disc: eight rings [radius, colour] from the outside in */
const RINGS = {
  cover: [[352, '#E3B55E'], [336, '#FCF7ED'], [334, '#FCF7ED'], [332, '#FCF7ED'], [330, '#FCF7ED'], [328, '#FCF7ED'], [326, '#FCF7ED'], [324, '#FCF7ED']],
  music: [[236, '#2C2845'], [222, '#393459'], [200, '#2F2B49'], [174, '#3C375C'], [148, '#2F2B49'], [98, '#DB8067'], [70, '#F4C3AE'], [13, '#FCF7ED']],
  food: [[232, '#FFFCF4'], [222, '#E9DDC6'], [217, '#FFFCF4'], [166, '#E9DDC6'], [160, '#FBF4E6'], [150, '#FBF4E6'], [140, '#FBF4E6'], [130, '#FBF4E6']],
  costumes: [[240, '#C9984A'], [232, '#E3B55E'], [196, '#C9984A'], [188, '#DCD3EE'], [186, '#DCD3EE'], [184, '#DCD3EE'], [182, '#DCD3EE'], [180, '#DCD3EE']],
  activities: [[232, '#8E5B34'], [222, '#FCF7ED'], [184, '#DB8067'], [146, '#FCF7ED'], [108, '#DB8067'], [70, '#FCF7ED'], [36, '#E3B55E'], [10, '#B45C46']],
  guests: [[122, '#41588A'], [116, '#B9C9E2'], [112, '#B9C9E2'], [108, '#B9C9E2'], [104, '#B9C9E2'], [100, '#B9C9E2'], [96, '#B9C9E2'], [92, '#B9C9E2']],
  one: [[246, '#E3B55E'], [232, '#FCF7ED'], [230, '#FCF7ED'], [228, '#FCF7ED'], [226, '#FCF7ED'], [224, '#FCF7ED'], [222, '#FCF7ED'], [220, '#FCF7ED']],
  meter: [[414, '#35304E'], [404, '#FCF7ED'], [402, '#FCF7ED'], [302, '#35304E'], [294, '#EAD9BA'], [290, '#EAD9BA'], [286, '#EAD9BA'], [282, '#EAD9BA']],
  reel: [[150, '#E3B55E'], [140, '#F4DA9C'], [128, '#E3B55E'], [112, '#E3B55E'], [96, '#E3B55E'], [40, '#BE8D3D'], [28, '#F4DA9C'], [9, '#35304E']]
};
const DISC = { cover: [800, 420], music: [800, 474], food: [800, 474], costumes: [800, 474], activities: [800, 474], guests: [800, 392], one: [290, 420], meter: [800, 640], reel: [800, 210] };
const ringsAt = (x, y, R, s = 1) => { ell(x + 10, y + 14, R[0][0] * s, R[0][0] * s, alpha(C.ink, .16)); for (const [r, col] of R) circ(x, y, r * s, col); };
/* rings a -> b: the outside starts first, the heart follows */
const ringMix = (a, b, q) => a.map((v, i) => { const u = E.back(clamp((q - i * .055) / .6)), w = clamp((q - i * .055) / .45); return [Math.max(0, lerp(v[0], b[i][0], u)), mix(v[1], b[i][1], E.ioq(w))]; });

/* helpers for the backs */
function rays(x, y, n, col, rot, k = 1, r = 2300) {
  c.beginPath();
  for (let i = 0; i < n; i++) { const a = rot + i * TAU / n, w = TAU / n / 2 * k; c.moveTo(x, y); c.lineTo(x + cos(a - w / 2) * r, y + sin(a - w / 2) * r); c.lineTo(x + cos(a + w / 2) * r, y + sin(a + w / 2) * r); }
  c.fillStyle = col; c.fill();
}
/* a hanging string: calls fn(x, y, slope, i) at n places */
function garland(x0, y0, x1, y1, sag, n, col, fn, k = 1) {
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2 * k, x1, y1); c.strokeStyle = col; c.lineWidth = 4; c.stroke();
  for (let i = 0; i < n; i++) { const u = (i + .5) / n, v = 1 - u, my = (y0 + y1) / 2 + sag * 2 * k, x = v * v * x0 + 2 * u * v * (x0 + x1) / 2 + u * u * x1, y = v * v * y0 + 2 * u * v * my + u * u * y1, sl = Math.atan2(2 * v * (my - y0) + 2 * u * (y1 - my), (x1 - x0)); fn(x, y, sl, i); }
}
const flags = (y, sag, cols, k, t, a) => { for (const [x0, x1] of [[-620, 20], [20, 800], [800, 1580], [1580, 2220]]) garland(x0, y, x1, y, sag, 9, alpha(C.ink, .35), (x, yy, sl, i) => at(x, yy, () => poly([-31, 0, 31, 0, 0, 58], cols[(i + (x0 > 700 ? 1 : 0)) % cols.length]), sl + sin(t * 3 + i) * .12 * a, k), k); };
const bulbs = (y, sag, k, t, a) => { for (const [x0, x1] of [[-620, 20], [20, 800], [800, 1580], [1580, 2220]]) garland(x0, y, x1, y, sag, 8, alpha(C.ink, .4), (x, yy, sl, i) => { const on = a > .05 ? .5 + .5 * sin(t * 6 - i * 1.6) : .35, q = [C.musL, '#F4C3AE', C.paper][i % 3]; rr(x - 7, yy - 2, 14, 14, 4, C.ink2); circ(x, yy + 26, 34 * on * a, alpha(C.musL, .22)); circ(x, yy + 25, 15 * k, q); circ(x - 5, yy + 20, 4 * k, alpha('#FFFFFF', .8)); }, k); };

/* theatre curtains on both sides with a scalloped top */
function drapes(k, t, a) {
  for (const s of [-1, 1]) { const e = 800 + s * (880 - 150 * k), w = 900; c.save(); c.beginPath(); c.moveTo(e + s * w, V.y0); c.lineTo(e - s * 30 * k, V.y0); c.lineTo(e - s * 30, -40); c.bezierCurveTo(e + s * 6, 300, e + s * 96, 480, e + s * 130, 640 + sin(t * 2) * 8 * a); c.bezierCurveTo(e + s * 60, 760, e + s * 30, 850, e + s * 24, 912); c.lineTo(e + s * w, 912); c.closePath(); c.fillStyle = '#B45C5E'; c.fill(); c.clip();
    for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(e + s * (i * 92 + 6), V.y0); c.lineTo(e + s * (i * 92 + 6), -40); c.bezierCurveTo(e + s * (i * 86 + 50), 300, e + s * (i * 78 + 118), 480, e + s * (i * 74 + 140), 640); c.bezierCurveTo(e + s * (i * 80 + 80), 760, e + s * (i * 88 + 50), 850, e + s * (i * 92 + 44), 912); c.strokeStyle = '#A04C50'; c.lineWidth = 34; c.stroke(); }
    c.restore(); rr(e + s * 130 - 60, 622, 130, 34, 17, C.mus); }
}
/* a counter: things stand on it; the tray covers its front while the child builds */
function counter(x, w, top, body, dark, legs, deco) {
  if (legs) for (const s of [-1, 1]) poly([x + s * (w / 2 - 70), FL - 60, x + s * (w / 2 - 40), FL - 60, x + s * (w / 2 - 22), FL, x + s * (w / 2 - 36), FL], legs);
  rr(x - w / 2 + 12, TOP + 24, w - 24, 200, 12, body); deco && clipTo(() => rrPath(x - w / 2 + 12, TOP + 24, w - 24, 200, 12), deco);
  rr(x - w / 2, TOP, w, 30, 10, top); rect(x - w / 2 + 12, TOP + 30, w - 24, 10, dark);
}

const WORLDS = {
  /* ------------------------------------------------ music */
  music: {
    field: '#5F9F9A', accent: ['#ABD3CA', '#E3B55E', '#DB8067'], hats: ['phones', null],
    back(s) {
      full(this.field); const { k, a, m, t } = s, [dx, dy] = DISC.music;
      rays(dx, dy, 18, '#69A8A2', t * .1, E.out(k));
      // equalizer on the wall
      for (let i = -14; i < 40; i++) {
        const h0 = 70 + hash(i * 3) * 170, q = m < -.2 ? hash(i + Math.floor(t * 12)) : .5 + .5 * sin(t * 7 + i * .9) * cos(t * 3.1 + i * 1.7), h = lerp(h0, 60 + q * 330, a) * stag(k, i + 14, 54, .5, E.out);
        rect(i * 62 - 270, 862 - h, 44, h, '#549590');
      }
      floorBand(862, '#437F7D', '#3A7371');
      ell(800, 962, 720 * E.out(k), 62, '#4F8E8B'); ell(800, 962, 640 * E.out(k), 52, '#5A9995');
      bulbs(VIS.y0 - 26, 46, k, t, a);
      this.stave(s);
    },
    stave({ k, a, m, t }) {
      const bad = m < 0 ? a * -m : 0, A = lerp(17, 40 + 12 * m, a), y0 = 548;
      const Y = (x, i) => y0 + (i - 2) * 23 + sin(x * .0062 + t * 3.1 + .6) * A * (1 - bad) + (bad ? (abs(((x + i * 9) / 46 + t * 5) % 2 - 1) - .5) * 74 * bad : 0);
      for (let i = 0; i < 5; i++) { c.beginPath(); const x1 = lerp(V.x0, V.x1, E.io(clamp(k * 1.3 - i * .07))); for (let x = V.x0; x <= x1; x += 18) x === V.x0 ? c.moveTo(x, Y(x, i)) : c.lineTo(x, Y(x, i)); c.strokeStyle = 'rgba(252,247,237,.62)'; c.lineWidth = 4; c.lineJoin = 'round'; c.stroke(); }
      const N = [[-330, 1, 0], [-120, 3, 1], [62, 1, 0], [132, 3, 1], [470, 0, 0], [1130, 3, 1], [1466, 0, 0], [1540, 2, 1], [1720, 1, 0], [1900, 3, 1]];
      N.forEach(([x, i, two], n) => { const q = stag(k, n, N.length, .4), hop = a * Math.max(0, m) * abs(sin(t * 6 + n * 1.3)) * 44, drop = bad * ((t * 160 + n * 90) % 260); note(x, Y(x, i) - hop + drop, 1.06 * q, n % 3 === 1 ? C.musL : C.paper, sin(t * 4 + n) * .16 * a + bad * (n % 2 ? .6 : -.7), two); });
    },
    over(s, x, y, q = 1) {                          // what lies on the disc
      const { a, m, t } = s; if (q <= .01) return;
      at(x, y, () => {
        const rot = t * (m < 0 ? 5.4 : 3.4) * (m === 0 ? .45 : 1) + (m < 0 ? sin(t * 21) * .35 * a : 0);
        for (const r of [211, 187, 161, 122]) ringS(0, 0, r, 2.4, 'rgba(252,247,237,.13)');
        for (const h of [0, PI]) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 222, rot * .0 + h - .95, h - .5); c.closePath(); c.fillStyle = 'rgba(252,247,237,.10)'; c.fill(); }
        c.save(); c.rotate(rot); circ(0, 0, 98, C.cor); c.beginPath(); c.arc(0, 0, 98, 0, PI); c.fillStyle = C.corD; c.fill(); circ(0, 0, 70, C.corL); note(-3, 60, .52, C.ink, 0, 1); at(0, 0, () => note(3, 58, .5, C.corD, 0), PI); c.restore(); circ(0, 0, 11, C.paper); circ(0, 0, 5, C.ink);
      }, 0, q);
      // the arm of the record player
      const sw = lerp(-.36, .25, E.ioq(a)) + (a > .5 ? sin(t * 9) * .012 : 0);
      at(x + 268, y - 196, () => { circ(0, 0, 32 * q, '#E6D3B4'); circ(0, 0, 21 * q, C.mus); c.save(); c.rotate(sw); line(0, -34 * q, 0, 172 * q, '#FCF7ED', 11); line(0, 172 * q, -44 * q, 268 * q, '#FCF7ED', 11); at(-48 * q, 276 * q, () => rr(-15, -20, 30, 50, 7, C.ink2), .43, q); rr(-15, -56 * q, 30, 30, 8, C.ink2); c.restore(); circ(0, 0, 8, C.ink2); });
    },
    front(s) {
      const { k, a, m, t } = s, up = (i, fn) => { const q = stag(k, i, 4, .6, E.back); if (q > .01) at(0, (1 - q) * 640, fn); };
      up(0, () => counter(800, 780, '#C08F50', '#A8763F', '#8F6231', '#7A5530', () => { for (let i = 0; i < 4; i++) { rr(436 + i * 184, TOP + 52, 172, 154, 9, '#96652F'); if (i === 0 || i === 3) for (let j = 0; j < 9; j++) rect(450 + i * 184 + j * 17, TOP + 64, 8, 130, '#7F5426'); else circ(i === 1 ? 780 : 820, TOP + 128, 9, C.musL); } }));
      const p = a * (m >= 0 ? Math.max(0, sin(t * 12.6)) ** 2 : hash(Math.floor(t * 16)));
      up(1, () => at(486, TOP, () => speaker(0, 0, 146, 322, p), 0, .8 + p * .012)); up(2, () => at(1114, TOP, () => speaker(0, 0, 146, 322, p), 0, .8 + p * .012));
    }
  },

  /* ------------------------------------------------ food */
  food: {
    field: '#E3B55E', accent: ['#F4DA9C', '#DB8067', '#5F9F9A'], hats: [null, 'chef'],
    back(s) {
      full(this.field); const { k, a, t } = s;
      const slice = (x, y, r, i) => { const q = stag(k, i, 8, .5); at(x, y, () => { circ(0, 0, r, '#EBC26F'); circ(0, 0, r * .86, '#E3B55E'); for (let j = 0; j < 8; j++) { c.beginPath(); const b = j * PI / 4 + .09, e = (j + 1) * PI / 4 - .09; c.moveTo(cos((b + e) / 2) * r * .13, sin((b + e) / 2) * r * .13); c.arc(0, 0, r * .74, b, e); c.closePath(); c.fillStyle = '#EBC26F'; c.fill(); } }, i * .4 + t * .16 * (i % 2 ? 1 : -1), Math.max(0, q)); };
      [[60, 560, 128], [250, 178, 96], [520, 236, 78], [1090, 210, 88], [1420, 170, 110], [1560, 590, 122], [-260, 220, 130], [1860, 260, 130], [640, 60, 62], [930, 40, 58]].forEach((p, i) => slice(...p, i));
      floorBand(862, '#CF9F48', '#C1913C');
      for (let i = -8; i < 26; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) rect(i * 110 - 60, 869 + j * 110, 110, 110, '#C99841');
      flags(VIS.y0 - 34, 40, [C.cor, C.paper, C.teal], E.back(clamp(k)), t, a);
      // fork and knife
      const bob = i => a * (s.m >= 0 ? abs(sin(t * 6.4 + i)) * -34 * Math.max(.2, s.m) : 0), dr = a * Math.max(0, -s.m) * .5;
      at(0, (1 - stag(k, 0, 2, .7)) * -900, () => fork(536, 452 + bob(0), 340, '#FCF7ED', '#E6D3B4', -.06 - dr)); at(0, (1 - stag(k, 1, 2, .7)) * -900, () => knife(1064, 452 + bob(1.5), 340, '#FCF7ED', '#E6D3B4', .06 + dr));
    },
    over(s, x, y, q = 1) {
      if (q <= .01) return; at(x, y, () => { for (let i = 0; i < 20; i++) { const b = i * TAU / 20; at(cos(b) * 192, sin(b) * 192, () => ell(0, 0, 15, 7, i % 2 ? '#DB8067' : '#5F9F9A'), b + PI / 2 + .5); } }, s.t * .12, q);
    },
    front(s) {
      const { k, a, m, t } = s, up = (i, fn) => { const q = stag(k, i, 7, .5, E.back); if (q > .01) at(0, (1 - q) * 760, fn); };
      up(0, () => { // the table
        for (const q of [-1, 1]) poly([800 + q * 300, 830, 800 + q * 326, 830, 800 + q * 346, FL, 800 + q * 332, FL], '#8E5B34');
        c.save(); c.beginPath(); c.moveTo(404, TOP + 4); c.lineTo(1196, TOP + 4); c.lineTo(1214, 858); for (let i = 11; i >= 0; i--) { const x1 = 386 + i * 69; c.quadraticCurveTo(x1 + 34, 896, x1, 858); } c.closePath(); c.fillStyle = C.paper; c.fill(); c.clip();
        for (let i = 0; i < 14; i++) poly([410 + i * 58, TOP, 438 + i * 58, TOP, 430 + i * 60, 900, 400 + i * 60, 900], 'rgba(219,128,103,.34)'); for (let j = 0; j < 4; j++) rect(380, TOP + 32 + j * 58, 840, 28, 'rgba(219,128,103,.34)'); c.restore();
        rr(396, TOP - 4, 808, 16, 8, '#FFFDF6');
      });
      up(1, () => burger(492, TOP - 2, a, m, t)); up(5, () => jar(1106, TOP - 2, a, m, t));
      up(2, () => jelly(646, TOP - 2, a, m, t)); up(4, () => popcorn(980, TOP - 2, a, m, t)); up(3, () => cake(808, TOP - 2, a, m, t));
      if (m < -.2 && a > .05) for (let i = 0; i < 6; i++) { const q = t * (1.6 + hash(i)) + i * 2, x = 800 + sin(q * 1.3 + i) * 330, y = 470 + sin(q * 2.1 + i * 2) * 90; fade(a, () => at(x, y, () => { const w = sin(t * 60 + i) * .5; ell(-6, -7, 9, 5, 'rgba(255,255,255,.8)', -.6 + w); ell(6, -7, 9, 5, 'rgba(255,255,255,.8)', .6 - w); ell(0, 0, 8, 6, C.ink); circ(8, -1, 4.5, C.ink2); })); }
      if (m >= .3 && a > .05) for (let i = 0; i < 5; i++) { const u = (t * .45 + i / 5) % 1, x = 600 + i * 100 + sin(t * 2 + i) * 14; fade(a * sin(u * PI) * .8, () => curve([x, 420 - u * 150, x + 16, 402 - u * 150, x, 384 - u * 150, x - 16, 366 - u * 150, x, 348 - u * 150], C.paper, 6)); }
    }
  },

  /* ------------------------------------------------ costumes */
  costumes: {
    field: '#7E6A9E', accent: ['#CFC1E4', '#DB8067', '#E3B55E'], hats: ['witch', 'pirate'],
    back(s) {
      full(this.field); const { k, a, t } = s;
      c.beginPath(); for (let i = -9; i < 28; i++) for (let j = -7; j < 12; j++) { if (i % 2 || j % 2) continue; const x = i * 74, y = j * 104 - 20, q = clamp(k * 2.4 - (i + j + 16) * .034); if (q <= 0) continue; c.moveTo(x, y - 104 * q); c.lineTo(x + 74 * q, y); c.lineTo(x, y + 104 * q); c.lineTo(x - 74 * q, y); c.closePath(); } c.fillStyle = '#8874A8'; c.fill();
      floorBand(862, '#5F4E82', '#544573'); ell(800, 966, 700 * E.out(k), 62, '#6C5A90'); ell(800, 966, 620 * E.out(k), 50, '#7967A0');
      drapes(E.io(clamp(k * 1.3)), t, a);
      // the rail
      const rl = E.io(clamp(k * 1.6)); line(800 - 420 * rl, 262, 800 + 420 * rl, 262, '#E3B55E', 13); if (rl > .98) for (const q of [-1, 1]) circ(800 + q * 424, 262, 14, C.musL);
      ['hero', 'wizard', 'bones', 'pirate'].forEach((n, i) => { const x = [468, 596, 1006, 1132][i], q = stag(k, i, 4, .5); if (q > .01) at(x, 270 - (1 - q) * 460, () => hanger(sin(t * 5 + i * 1.4) * .13 * a, () => COSTUME[n]()), 0, 1.02); });
    },
    over(s, x, y, q = 1) {
      if (q <= .01) return; const { a, m, t } = s;
      at(x, y, () => {
        c.save(); c.beginPath(); c.arc(0, 0, 186, 0, TAU); c.clip(); circ(0, 0, 188, '#DCD3EE');
        // costumes fly past in the mirror
        const N = ['pirate', 'hero', 'bones', 'wizard'], pos = t * (m >= 0 ? 1.15 : .8), i = Math.floor(pos), v = clamp((pos - i) * 1.5 - .25), u = E.ioexpo(lerp(v > .5 ? 1 : 0, v, clamp(a * 1.6)));   // when the film stops, the costume comes to rest in the middle
        const show = (j, dx) => at(dx, 0, () => { c.save(); c.translate(0, -152); c.scale(1.24, 1.24); hanger(sin(t * 4) * .05 * a + (m < 0 ? sin(t * 30) * .05 * a : 0), () => COSTUME[N[j % 4]]()); c.restore(); }, m < 0 ? .1 * a * sin(t * 9) : 0);
        show(i, -430 * u); if (u > 0) show(i + 1, 430 * (1 - u));
        poly([-190, -40, -40, -190, 0, -190, -190, 0], 'rgba(255,255,255,.34)'); poly([-190, 26, 26, -190, 48, -190, -190, 48], 'rgba(255,255,255,.34)'); poly([60, 190, 190, 60, 190, 92, 92, 190], 'rgba(255,255,255,.24)');
        c.restore();
        for (let i = 0; i < 14; i++) { const b = i * TAU / 14 - PI / 2, on = a > .05 ? (m < 0 ? hash(i + Math.floor(t * 9)) : .5 + .5 * sin(t * 7 - i * .9)) : .4, px = cos(b) * 214, py = sin(b) * 214; circ(px, py, 27 * on * a, 'rgba(255,244,205,.35)'); circ(px, py, 14, mix('#F1DDA6', '#FFFBEA', on)); circ(px - 4, py - 4, 4.4, '#FFFFFF'); }
      }, 0, q);
    },
    front(s) {
      const { k, a, m, t } = s, up = (i, fn) => { const q = stag(k, i, 6, .55, E.back); if (q > .01) at(0, (1 - q) * 640, fn); };
      up(0, () => counter(800, 780, '#F0CED3', '#CE8F9C', '#B57987', '#7E4E5C', () => { for (let i = 0; i < 3; i++) { rr(436 + i * 246, TOP + 54, 234, 62, 9, '#BE7D8C'); rr(436 + i * 246, TOP + 126, 234, 80, 9, '#BE7D8C'); circ(553 + i * 246, TOP + 85, 9, C.musL); circ(553 + i * 246, TOP + 165, 9, C.musL); } }));
      const j = i => m >= 0 ? -abs(sin(t * 6 + i)) * 22 * a * Math.max(.1, m) : 0, tl = m < 0 ? a * .5 : 0;
      const stand = (x, h, hat, i, sc) => up(i, () => at(x, TOP, () => { ell(0, -4, 34, 9, '#6C4A5C'); rr(-5, -h, 10, h, 5, '#8E6272'); circ(0, -h - 18, 30, '#E6C3A8'); at(0, -h - 40 + j(i), () => HATS[hat]({}), tl * (i % 2 ? .5 : -.5) + .06, sc); }));
      stand(472, 46, 'crown', 1, .72); stand(1128, 46, 'party', 2, .72);
      up(3, () => at(602, TOP, () => { rr(-46, -58, 92, 58, 10, '#5F9F9A'); rr(-46, -58, 92, 16, 8, '#ABD3CA'); star5(0, -22, 13, C.musL); for (const [x, q, w] of [[-24, C.cor, 0], [2, C.paper, .1], [26, C.mus, .22]]) at(x, -56, () => { rr(-4, -46 + j(4) * .5, 8, 50, 4, '#8E5B34'); ell(0, -50 + j(4) * .5, 9, 15, q); }, w); }));
      up(4, () => at(1000, TOP + j(5), () => { // the mask
        fillP('M-56 -48 C-34 -66 -14 -56 0 -46 C14 -56 34 -66 56 -48 C66 -20 44 0 22 -4 C8 -8 4 -18 0 -20 C-4 -18 -8 -8 -22 -4 C-44 0 -66 -20 -56 -48Z', C.cor); ell(-26, -30, 13, 9, '#5B3E52', .2); ell(26, -30, 13, 9, '#5B3E52', -.2); for (const [q, x, b] of [[C.mus, 40, .5], [C.teal, 48, .9], [C.paper, 30, .15]]) at(x, -50, () => ell(0, -26, 9, 30, q), b); circ(0, -46, 6, C.musL); }, tl * .4));
    }
  },

  /* ------------------------------------------------ activities */
  activities: {
    field: '#A9C7B4', accent: ['#CFE0C0', '#DB8067', '#E3B55E'], hats: ['cap', 'cap'],
    back(s) {
      full(this.field); const { k, a, t } = s, e = E.out(k);
      circ(1290, 250 + (1 - e) * 500, 120, '#F1DFA6'); circ(1290, 250 + (1 - e) * 500, 92, '#F6E9BC');
      const cl = (x, y, z, i) => fade(e, () => at(x + sin(t * .3 + i) * 20 * a - (1 - e) * 200 * (i % 2 ? 1 : -1), y, () => { rr(-96, -26, 192, 52, 26, '#C3DACB'); circ(-28, -26, 40, '#C3DACB'); circ(30, -22, 32, '#C3DACB'); }, 0, z)); cl(210, 300, 1.1, 0); cl(1500, 390, 1, 1); cl(640, 150, .8, 2); cl(-220, 260, 1.3, 3); cl(1880, 240, 1.2, 4);
      const hill = (x, y, a1, b1, col, i) => ell(x, y + b1 + (1 - stag(k, i, 5, .5, E.out)) * 420, a1, b1, col);
      hill(180, 556, 640, 420, '#9DBB92', 0); hill(1420, 540, 660, 430, '#97B68B', 1); hill(-520, 560, 600, 420, '#97B68B', 1); hill(2140, 560, 600, 420, '#9DBB92', 0); hill(820, 604, 700, 380, '#8BAC7E', 2);
      floorBand(800 + (1 - e) * 300, '#7B9B71'); ell(800, 830 + (1 - e) * 300, 1500, 60, '#7B9B71');
      ell(800, 962, 700 * e, 58, '#87A77B');
      { const q = stag(k, 0, 3, .6); if (q > 0) { tent(506, 652, .98 * q); } }
      // a little big wheel far away
      { const q = stag(k, 1, 3, .6); if (q > 0) at(1112, 520, () => { poly([-62, 146, -46, 146, 4, 0, -4, 0], '#7A5530'); poly([62, 146, 46, 146, -4, 0, 4, 0], '#7A5530'); ringS(0, 0, 112, 9, C.paper); ringS(0, 0, 92, 4, C.paper); for (let i = 0; i < 8; i++) { const b = i * PI / 4 + t * .55; line(0, 0, cos(b) * 112, sin(b) * 112, C.paper, 4); } for (let i = 0; i < 8; i++) { const b = i * PI / 4 + t * .55, x = cos(b) * 112, y = sin(b) * 112; circ(x, y, 6, C.ink2); rr(x - 17, y + 4, 34, 25, 8, [C.cor, C.mus, C.plum, C.teal][i % 4]); rect(x - 17, y + 10, 34, 5, C.paper); } circ(0, 0, 15, C.mus); }, 0, q); }
      flags(VIS.y0 - 34, 40, [C.cor, C.paper, C.mus, C.teal], E.back(clamp(k)), t, a);
    },
    under(s, x, y, q) { for (const [d, w] of [[-150, 16], [150, 16], [0, 14]]) line(x + d * .3, y + 166, x + d * 1.25, y + 166 + 285 * q, d ? '#8E5B34' : '#7A4D26', w); },
    over(s, x, y, q = 1) {
      if (q <= .01) return; const { a, m, t } = s;
      // arrows: they fly in one by one while the scene plays
      const hits = m > .3 ? [[6, -4, -2.75], [-20, 16, -2.9], [22, 20, -2.6]] : m >= -.1 ? [[-96, 60, -2.8]] : [[-170, 118, -2.5]];
      hits.forEach(([hx, hy, r], i) => { const u = (t - .35 - i * .55) / .22; if (u <= 0 || a <= .01 && t === 0) return; const p = clamp(u), sh = u > 1 ? Math.exp(-(u - 1) * 1.3) * sin(u * 9) * .16 : 0, X = lerp(-1500, hx, p), Y = lerp(-420, hy, p) - sin(p * PI) * 90, fall = m < -.1 && u > 1 ? Math.min(1, (u - 1) * .35) : 0; fade(q, () => arrow(x + X - fall * 24, y + Y + fall * fall * 330, r + PI + sh + (1 - p) * .12 + fall * 1.1, 1.05)); });
    },
    front(s) {
      const { k, a, m, t } = s, up = (i, fn) => { const q = stag(k, i, 7, .5, E.back); if (q > .01) at(0, (1 - q) * 640, fn); };
      up(0, () => counter(800, 780, '#F4DA9C', C.paper, '#D9C6A2', null, () => { for (let i = 0; i < 9; i++) rect(412 + i * 92, TOP, 46, 260, i % 2 ? C.cor : C.teal); }));
      up(0, () => { for (let i = 0; i < 17; i++) { c.beginPath(); c.arc(433 + i * 46, TOP + 28, 23, 0, PI); c.fillStyle = i % 2 ? C.paper : C.cor; c.fill(); } rr(410, TOP, 780, 30, 10, '#F4DA9C'); });
      // skittles: a ball rolls in; how many fall depends on the mood
      const bt = t - .5, bx = clamp(bt / .7), falls = m > .3 ? 3 : m >= -.1 ? 1 : 0;
      [[452, 0], [500, 1], [548, 2]].forEach(([x, i]) => up(1 + i, () => { const f = i < falls ? E.bounce(clamp((bt - .28 - i * .1) / .6)) : m < -.1 ? sin(clamp((bt - .2) / 1.2) * PI * 5) * .07 * (1 - clamp((bt - .2) / 1.2)) : 0; const j = i < falls ? sin(clamp((bt - .28 - i * .1) / .6) * PI) * 50 : 0; pin(x + (i < falls ? f * 18 : 0), TOP - j, f * 1.5, 1.02); }));
      if (t > .5 && bx < 1 && a > .02) { const X = lerp(330, 640, bx); at(X, TOP - 24, () => { circ(0, 0, 24, C.plumM); circ(-7, -8, 4, C.ink); circ(3, -11, 4, C.ink); circ(-1, -2, 4, C.ink); }, bx * 12); }
      // tin cans
      [[1046, 0], [1098, 0], [1150, 0], [1072, 1], [1124, 1], [1098, 2]].forEach(([x, r], i) => up(4 + r * .6, () => { const u = m > .3 ? clamp(t - 1.5 - (2 - r) * .05, 0, 2.4) : 0, vx = (hash(i * 5) - .5) * 700, vy = -520 - hash(i * 7) * 420, X = x + vx * u, Y = TOP - r * 58 + vy * u + 900 * u * u; if (Y < 1500) at(X, Y, () => { rr(-24, -56, 48, 56, 5, [C.plum, C.teal, C.cor][(i + r) % 3]); rect(-24, -42, 48, 9, C.paper); rect(-24, -18, 48, 9, C.paper); rect(9, -56, 9, 56, 'rgba(53,48,78,.16)'); }, vx * u * .012); }));
      // balloons
      const bl = [[446, 330, .96, C.cor, C.corD], [1158, 322, .96, C.mus, C.musD], [566, 262, .8, C.plum, C.plumM], [1044, 246, .8, C.teal, C.tealM]];
      bl.forEach(([x, y, z, q, d], i) => { const e = stag(k, i, 4, .5, E.out), fly = m > .3 ? Math.max(0, t - 2.1 - i * .12) ** 2 * 260 : 0, dn = m < -.1 ? a * 90 : 0; balloon(x, y + (1 - e) * 700 - fly + dn, z * (1 - (m < -.1 ? a * .22 : 0)), q, d, [x < 800 ? 424 + i * 24 : 1176 - i * 8, fly ? y + 190 - fly : TOP + 6 + (1 - e) * 500], t, a); });
    }
  },

  /* ------------------------------------------------ guests */
  guests: {
    field: '#6D8FBD', accent: ['#C4D6EE', '#E3B55E', '#DB8067'], hats: ['party', 'party'],
    back(s) {
      full(this.field); const { k, a, m, t } = s, [dx, dy] = DISC.guests, e = E.out(k);
      rays(dx, dy, 11, '#7898C5', PI / 22 + sin(t * .5) * .3 * a, e * .8);
      // dots of light run over the walls
      for (let i = 0; i < 44; i++) { const r0 = 220 + (i % 11) * 118, b = i * 2.399 + t * .42 * (m < 0 ? .3 : 1), x = dx + cos(b) * r0 * 1.25, y = dy + 60 + sin(b) * r0 * .82, q = stag(k, i % 11, 11, .4); if (y < 868) ell(x, y, 17 * q, 13 * q, i % 5 === 0 ? 'rgba(244,218,156,.55)' : 'rgba(196,214,238,.55)', b); }
      floorBand(862, '#4F6C9B', '#435E8C');
      for (let j = 0; j < 5; j++) for (let i = -9; i < 10; i++) if ((i + j) % 2) { const y0 = 869 + j * j * 16 + j * 24, y1 = 869 + (j + 1) ** 2 * 16 + (j + 1) * 24, z0 = 130 + (y0 - 869) * .62, z1 = 130 + (y1 - 869) * .62; const lit = a > .05 ? .5 + .5 * sin(t * 5 + i * 1.7 + j * 2.3) : 0; poly([800 + i * z0, y0, 800 + (i + 1) * z0, y0, 800 + (i + 1) * z1, y1, 800 + i * z1, y1], mix('#5876A7', '#E3B55E', lit * a * Math.max(0, m) * .55)); }
      flags(VIS.y0 - 34, 40, [C.mus, C.paper, C.cor, C.tealL], E.back(clamp(k)), t, a);
    },
    under(s, x, y, q) { line(x, y - 118, x, y - 118 - 1600 * q, '#35507F', 6); },
    over(s, x, y, q = 1) {
      if (q <= .01) return; const { a, t } = s;
      at(x, y, () => {
        rr(-20, -138, 40, 26, 8, '#35507F'); c.save(); c.beginPath(); c.arc(0, 0, 116, 0, TAU); c.clip();
        for (let j = 0; j < 9; j++) { const la0 = (j - 4.5) / 4.5 * PI / 2, la1 = (j - 3.5) / 4.5 * PI / 2, y0 = sin(la0) * 116, y1 = sin(la1) * 116, w0 = cos(la0) * 116, w1 = cos(la1) * 116; for (let i = 0; i < 20; i++) { const lo0 = i * TAU / 20 + t * .9, lo1 = lo0 + TAU / 20; if (cos((lo0 + lo1) / 2) < 0) continue; const v = hash(i * 7 + j * 13), gl = a > .05 && hash(i * 3 + j * 5 + Math.floor(t * 5)) > .86; poly([sin(lo0) * w0, y0, sin(lo1) * w0, y0, sin(lo1) * w1, y1, sin(lo0) * w1, y1], gl ? '#FFFDF0' : mix(mix('#8FA9D0', '#DCE7F6', v), '#5877A6', clamp((sin((lo0 + lo1) / 2) + sin(la0)) * .32))); } }
        for (let j = 1; j < 9; j++) { const la = (j - 4.5) / 4.5 * PI / 2; line(-116, sin(la) * 116, 116, sin(la) * 116, 'rgba(65,88,138,.55)', 3); }
        for (let i = 0; i < 20; i++) { const lo = i * TAU / 20 + t * .9; if (cos(lo) > 0) { c.beginPath(); c.ellipse(0, 0, Math.max(.1, abs(sin(lo)) * 116), 116, 0, sin(lo) > 0 ? -PI / 2 : PI / 2, sin(lo) > 0 ? PI / 2 : PI * 1.5); c.strokeStyle = 'rgba(65,88,138,.55)'; c.lineWidth = 3; c.stroke(); } }
        ell(-44, -50, 30, 18, 'rgba(255,255,255,.4)', -.7); c.restore();
        const sp = i => a * Math.max(0, sin(t * 4 + i * 2)); spark(-70, -60, 54 * (sp(0) + .5), '#FFFDF0', .2); spark(58, 26, 40 * sp(1), '#FFFDF0'); spark(20, -86, 36 * sp(2), '#FFFDF0');
      }, 0, q);
    },
    front(s) {
      const { k, a, m, t } = s, ord = [0, 2, 3, 5, 1, 4].sort((p, q) => GUESTS[p].y - GUESTS[q].y);
      for (const i of ord) { const g = GUESTS[i], q = stag(k, i, 6, .55, E.back); if (q <= .01) continue; const tip = (s.low || 0) * (i === 2 ? 74 : i === 3 ? 66 : 0); at(tip * (i === 3 ? -.2 : 0), (1 - q) * 640 - tip, () => { ell(g.x, g.y + 3, g.w * .62, 12, 'rgba(53,48,78,.2)'); guest(g, i, k, a, m, t); });   // the two small ones look over the bricks
      }
      if (abs(m) < .15 && a > .02) { const u = (t % 5) / 4.2; if (u < 1.05) tumble(lerp(-260, 1860, u), 890 - abs(sin(u * 17)) * 70, 58, u * 26); }
    }
  }
};
