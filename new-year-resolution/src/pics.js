/* The drawings of the lesson, stroke by stroke in the order a child would draw them */
import { Pic, oval, curve, poly, tube, box, heart, star, dark, mix, pale } from './crayon.js';
import { C, kid, head, face } from './kids.js';
const { PI, sin, cos, min } = Math;
const at = (ox, oy, s = 1, f = 1, r = 0) => p => p.map(([x, y]) => { x *= f; return [ox + (x * cos(r) - y * sin(r)) * s, oy + (x * sin(r) + y * cos(r)) * s]; });
/* a light ground under the feet */
const ground = (D, y, c = '#dcd3e6', x0 = 40, x1 = 960, h = 70) => D.fill(curve([[x0, y + 10], [x0 + 180, y - 6], [(x0 + x1) / 2, y + 2], [x1 - 190, y - 8], [x1, y + 12], [x1 - 60, y + h - 8], [(x0 + x1) / 2, y + h], [x0 + 70, y + h - 6]], true), c, { w: 20, gap: 13, ang: -.06, under: null, fast: .2, light: true });
const spark = (D, x, y, r, c = C.yellow) => [0, PI / 2, PI / 4, -PI / 4].forEach((a, i) => { const q = i < 2 ? r : r * .55; D.line([[x - cos(a) * q, y - sin(a) * q], [x + cos(a) * q, y + sin(a) * q]], c, 6, { amp: .2 }); });

/* ---------- things ---------- */
export function bear(D, x, y, s, c = '#c08a58') { const T = at(x, y, s), L = { w: 12 * s, lw: 5 * s }; [[-34, 74], [34, 74]].forEach(([a, b]) => D.shape(T(oval(a, b, 20, 17)), c, L)); D.shape(T(oval(0, 40, 40, 42)), c, L); D.fill(T(oval(0, 46, 22, 24)), pale(c, .5), { w: 10 * s, light: true }); [[-46, 26, .6], [46, 26, -.6]].forEach(([a, b, r]) => D.shape(T(oval(a, b, 14, 24, r)), c, L)); [[-30, -56], [30, -56]].forEach(([a, b]) => D.shape(T(oval(a, b, 15, 15)), c, L)); D.shape(T(oval(0, -26, 42, 38)), c, L); D.fill(T(oval(0, -14, 18, 14)), pale(c, .55), { w: 9 * s, light: true }); [[-15, -34], [15, -34]].forEach(([a, b]) => D.fill(T(oval(a, b, 4.5, 6)), C.eye, { gap: 3, w: 5 * s, under: C.eye })); D.fill(T(oval(0, -19, 6.5, 5)), '#5a3a34', { gap: 3, w: 5 * s, under: '#5a3a34' }); D.line(T(oval(0, -14, 9, 9, 0, .3, PI - .3, 8)), '#5a3a34', 4 * s, { amp: .2 }); }
export function ball(D, x, y, r, a = C.red, b = C.white) { D.shape(oval(x, y, r, r), b, { under: '#fffefa' }); D.shape(curve([[x - r * .95, y - r * .28], [x, y - r * .1], [x + r * .95, y - r * .28], [x + r * .93, y + r * .33], [x, y + r * .52], [x - r * .93, y + r * .33]], true), a, { lw: 4 }); D.line(oval(x, y, r, r), dark(a), 6, { taper: .2 }); }
export const book = (D, x, y, w, h, c, r = 0) => { const T = at(x, y, 1, 1, r); D.shape(T(box(-w / 2, -h / 2, w, h, 6)), c, { ang: w > h ? .1 : 1.4 }); if (w > h) [-.34, .34].forEach(k => D.line(T([[w * k, -h / 2 + 5], [w * k, h / 2 - 5]]), pale(c, .6), 6, { amp: .3 })); else [-.3, .3].forEach(k => D.line(T([[-w / 2 + 5, h * k], [w / 2 - 5, h * k]]), pale(c, .6), 6, { amp: .3 })); };
export function apple(D, x, y, r, c = C.red) { D.shape(curve([[x, y - r * .72], [x + r * .55, y - r * .95], [x + r, y - r * .2], [x + r * .62, y + r * .82], [x, y + r * .78], [x - r * .62, y + r * .82], [x - r, y - r * .2], [x - r * .55, y - r * .95]], true), c); D.line([[x, y - r * .7], [x + r * .1, y - r * 1.3]], '#7b5233', 6); D.shape(curve([[x + r * .12, y - r * 1.02], [x + r * .5, y - r * 1.42], [x + r * .86, y - r * 1.2], [x + r * .5, y - r * .96]], true), C.green, { lw: 4, w: 9 }); }
export function banana(D, x, y, s, r = 0) { const T = at(x, y, s, 1, r); D.shape(T(curve([[-74, -30], [-40, 12], [10, 28], [62, 8], [78, -22], [86, -14], [74, 30], [20, 58], [-44, 44], [-84, -14]], true)), C.yellow, { line: '#b98a2a' }); D.line(T([[-80, -22], [-88, -40]]), '#7b5233', 8 * s, { amp: .2 }); }
export const grapes = (D, x, y, r) => { D.line([[x + r, y - r * .8], [x + r * 1.1, y - r * 1.8], [x + r * 1.7, y - r * 2.6]], '#7b5233', 6); [[-1, 0], [1, 0], [3, 0], [0, 1.6], [2, 1.6], [1, 3.2]].forEach(([a, b]) => D.shape(oval(x + a * r, y + b * r, r * 1.05, r * 1.05), C.plum, { w: 9, gap: 6, lw: 4 })); };
export const orange = (D, x, y, r) => { D.shape(oval(x, y, r, r * .96), C.orange); D.fill(oval(x + 2, y - r * .82, 8, 5), C.pine, { gap: 3, w: 6 }); };
export const tree = (D, x, y, s, c = C.green) => { D.shape(poly([[x - 16 * s, y], [x - 12 * s, y - 130 * s], [x + 12 * s, y - 130 * s], [x + 18 * s, y]], 6), C.wood); D.shape(curve([[x - 92 * s, y - 130 * s], [x - 104 * s, y - 196 * s], [x - 62 * s, y - 258 * s], [x, y - 282 * s], [x + 66 * s, y - 252 * s], [x + 102 * s, y - 190 * s], [x + 84 * s, y - 126 * s], [x, y - 108 * s]], true), c, { w: 20 }); };
export const sun = (D, x, y, r) => { D.shape(oval(x, y, r, r), C.yellow, { line: '#d39a35' }); for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2; D.line([[x + cos(a) * r * 1.28, y + sin(a) * r * 1.28], [x + cos(a) * r * (i % 2 ? 1.62 : 1.85), y + sin(a) * r * (i % 2 ? 1.62 : 1.85)]], '#dfa63f', 8); } };
export const cloud = (D, x, y, s, c = '#c9dbe8') => D.shape(curve([[x - 80 * s, y + 24 * s], [x - 92 * s, y - 4 * s], [x - 58 * s, y - 28 * s], [x - 26 * s, y - 52 * s], [x + 18 * s, y - 46 * s], [x + 48 * s, y - 26 * s], [x + 86 * s, y - 8 * s], [x + 78 * s, y + 24 * s], [x, y + 30 * s]], true), c, { light: true, ang: -.1, lw: 5, line: '#8fb0c6' });
export function dog(D, x, y, s, c = '#cf9a62', f = 1) {
  const T = at(x, y, s, f), L = { w: 13 * s, lw: 5.4 * s }, ear = '#8a5a3a'; D.shape(T(tube([[-104, -28], [-140, -58], [-146, -104]], 20, 12)), c, L);
  [[-78, 0], [40, 0]].forEach(([a]) => D.shape(T(tube([[a, 20], [a - 6, 66], [a, 100]], 32, 28)), mix(c, '#7b5233', .22), L));
  D.shape(T(curve([[-112, -40], [-60, -58], [30, -56], [82, -44], [84, 10], [60, 42], [-60, 44], [-112, 26]], true)), c, L);
  D.fill(T(oval(-36, -14, 30, 24)), ear, { w: 12 * s });
  [[-52, 0], [66, 0]].forEach(([a]) => D.shape(T(tube([[a, 20], [a + 2, 66], [a + 8, 104]], 32, 30)), c, L));
  D.shape(T(curve([[60, -62], [66, -104], [104, -128], [146, -114], [160, -86], [196, -72], [198, -44], [160, -32], [104, -30], [70, -40]], true)), c, L);
  D.shape(T(curve([[74, -112], [52, -104], [44, -62], [58, -34], [80, -46], [90, -84]], true)), ear, L);
  D.fill(T(oval(130, -90, 6.500, 9)), C.eye, { gap: 3, w: 6 * s, under: C.eye }); D.fill(T(oval(196, -68, 12, 10)), '#4d3a3a', { gap: 4, w: 7 * s, under: '#4d3a3a' });
  D.line(T([[192, -50], [172, -40], [146, -46]]), '#6a4136', 5 * s, { amp: .3 }); D.shape(T(curve([[164, -40], [180, -44], [184, -22], [172, -14], [162, -24]], true)), C.red, { w: 8 * s, gap: 5, lw: 4 * s }); D.shape(T(poly([[58, -44], [74, -28], [98, -26], [96, -12], [66, -14], [48, -34]], 4)), C.blue, { w: 8 * s, lw: 4 * s });
}

export const xmas = (D, x, y, s) => { D.shape(box(x - 17 * s, y - 40 * s, 34 * s, 44 * s, 5), C.wood); [[0, 128, 78], [-92, 106, 74], [-178, 80, 72], [-252, 52, 72]].forEach(([b, w, h]) => D.shape(poly([[x - w * s, y - 34 * s + b * s], [x + w * s, y - 34 * s + b * s], [x + w * .3 * s, y - 34 * s + (b - h - 26) * s], [x - w * .3 * s, y - 34 * s + (b - h - 26) * s]], 14 * s), C.pine, { w: 17 * s, gap: 9 * s })); [[-84, -58, C.red], [-30, -72, C.yellow], [34, -56, C.blue], [86, -66, C.orange], [-58, -146, C.blue], [2, -156, C.red], [56, -142, C.yellow], [-34, -230, C.orange], [26, -226, C.pink], [0, -300, C.blue]].forEach(([a, b, c]) => D.shape(oval(x + a * s, y + b * s, 12 * s, 12 * s), c, { gap: 5, w: 9 * s, lw: 4 * s })); D.shape(star(x, y - 372 * s, 38 * s), C.yellow, { line: '#d39a35' }); };
export const gift = (D, x, y, w, h, c, r) => { D.shape(box(x - w / 2, y - h, w, h, 6), c); D.fill(box(x - w * .09, y - h, w * .18, h, 2), r, { w: 9, gap: 6 }); [-1, 1].forEach(k => D.shape(oval(x + k * w * .17, y - h - 11, w * .17, 11, k * -.4), r, { w: 8, gap: 5, lw: 4 })); };
export const snowman = (D, x, y, s) => { D.shape(oval(x, y - 74 * s, 84 * s, 78 * s), '#f5f8fa', { under: '#ffffff', light: true, line: '#9db7ca' }); D.line([[x - 62 * s, y - 172 * s], [x - 112 * s, y - 214 * s], [x - 134 * s, y - 208 * s]], '#7b5233', 8 * s); D.line([[x - 112 * s, y - 214 * s], [x - 118 * s, y - 240 * s]], '#7b5233', 7 * s); D.line([[x + 62 * s, y - 172 * s], [x + 114 * s, y - 206 * s], [x + 138 * s, y - 196 * s]], '#7b5233', 8 * s); D.shape(oval(x, y - 202 * s, 62 * s, 58 * s), '#f5f8fa', { under: '#ffffff', light: true, line: '#9db7ca' }); [[0, -96], [0, -62]].forEach(([a, b]) => D.fill(oval(x + a, y + b * s, 7 * s, 7 * s), C.eye, { gap: 3, w: 6, under: C.eye })); D.shape(poly([[x - 54 * s, y - 160 * s], [x + 54 * s, y - 160 * s], [x + 50 * s, y - 136 * s], [x - 50 * s, y - 136 * s]], 8 * s), C.red); D.shape(poly([[x + 22 * s, y - 142 * s], [x + 48 * s, y - 142 * s], [x + 54 * s, y - 76 * s], [x + 28 * s, y - 74 * s]], 6 * s), C.red); [[-20, -214], [20, -214]].forEach(([a, b]) => D.fill(oval(x + a * s, y + b * s, 6 * s, 8 * s), C.eye, { gap: 3, w: 6, under: C.eye })); D.shape(poly([[x - 4 * s, y - 206 * s], [x + 46 * s, y - 194 * s], [x - 2 * s, y - 188 * s]], 4), C.orange, { lw: 4 }); D.line(oval(x - 2 * s, y - 190 * s, 26 * s, 18 * s, 0, .5, PI - .5, 10), C.eye, 5 * s, { amp: .3 }); D.shape(poly([[x - 40 * s, y - 252 * s], [x + 40 * s, y - 252 * s], [x + 34 * s, y - 322 * s], [x - 34 * s, y - 322 * s]], 8 * s), C.navy); D.shape(box(x - 62 * s, y - 260 * s, 124 * s, 16 * s, 6), C.navy); D.line([[x - 38 * s, y - 272 * s], [x + 38 * s, y - 272 * s]], C.red, 11 * s); };
export const burst = (D, x, y, R, c, d, n = 12) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + .13, r = R * (i % 2 ? .78 : 1); D.line([[x + cos(a) * R * .24, y + sin(a) * R * .24], [x + cos(a) * r * .8, y + sin(a) * r * .8]], i % 2 ? c : d, 8, { amp: .5 }); D.fill(oval(x + cos(a) * r, y + sin(a) * r, 6, 6), i % 2 ? d : c, { gap: 3, w: 6, fast: .8 }); } };

/* the cover: New Year's Eve, drawn in front of the class */
export function coverPic(port) {
  const W = port ? 1000 : 1600, H = port ? 900 : 660, D = new Pic(W, H, 97), y = H - 96;
  D.fill(curve([[-20, y - 8], [W * .2, y - 40], [W * .48, y - 14], [W * .76, y - 46], [W + 20, y - 6], [W + 20, H - 14], [W * .5, H - 4], [-20, H - 12]], true), '#cfe0ec', { w: 26, gap: 15, ang: -.05, under: '#edf4f8', fast: .14, light: true }); D.line(curve([[-20, y - 8], [W * .2, y - 40], [W * .48, y - 14], [W * .76, y - 46], [W + 20, y - 6]], false), '#9db9cf', 7);
  const [tx, sx, gx, bx] = port ? [500, 812, 200, 500] : [800, 1330, 330, 1070], ts = port ? 1.2 : 1.12;
  xmas(D, tx, y + 14, ts); gift(D, tx - 118, y + 46, 92, 70, C.red, C.yellow); gift(D, tx + 112, y + 50, 108, 58, C.blue, C.pink); gift(D, tx + 6, y + 62, 72, 50, C.yellow, C.red);
  const g = { top: C.red, bot: C.navy, tights: C.lilac, hem: 4, badge: 'star', backArm: [[-38, 78], [-88, 104], [-120, 62]], arms: [[[40, 80], [88, 92], [112, 44]]], head: { style: 'bob', hair: C.brown, mouth: 'open', dx: 4, clip: C.yellow } }, b = { top: C.green, bot: C.wood, pants: true, stripes: '#d7e6b4', backArm: [[-38, 78], [-88, 100], [-116, 54]], arms: [[[40, 80], [90, 96], [118, 52]]], head: { style: 'curly', hair: C.dark, mouth: 'open', dx: -4 } };
  const lit = (x, y, c) => { D.line([[x, y], [x + 5, y - 58]], '#8d8f9c', 5, { amp: .2 }); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; D.line([[x + 6 + cos(a) * 9, y - 70 + sin(a) * 9], [x + 6 + cos(a) * (i % 2 ? 22 : 30), y - 70 + sin(a) * (i % 2 ? 22 : 30)]], i % 2 ? C.orange : c, 5, { amp: .2 }); } };
  if (port) { kid(D, gx, y - 322, 1.16, g); lit(gx + 130, y - 276, C.yellow); snowman(D, sx, y + 26, 1.02); }
  else { kid(D, gx, y - 306, 1.12, g); lit(gx + 126, y - 262, C.yellow); lit(gx - 142, y - 240, C.yellow); kid(D, bx, y - 286, 1.06, b); lit(bx + 125, y - 236, C.yellow); snowman(D, sx, y + 26, 1.02); tree(D, 96, y + 6, .78, '#9fc4b4'); tree(D, 1514, y + 2, .7, '#9fc4b4'); }
  return D;
}

/* ---------- the resolutions ---------- */
const P = (seed, f, w, h) => () => { const D = new Pic(w || 1000, h || 700, seed); f(D); return D; };
export const PICS = {
  tidy: P(11, D => {
    ground(D, 596); 
    D.shape(box(70, 170, 210, 20, 5), C.wood, { ang: .05 }); book(D, 100, 128, 30, 82, C.blue); book(D, 134, 122, 32, 94, C.red); book(D, 170, 130, 32, 78, C.yellow); book(D, 218, 134, 30, 82, C.pine, .32);
    /* the toy box */
    ball(D, 706, 402, 50); D.shape(box(842, 350, 74, 74, 8), C.orange); D.shape(heart(879, 386, 20), C.cream, { lw: 4 }); D.shape(star(796, 376, 42, -1.3), C.yellow);
    D.shape(poly([[610, 430], [936, 430], [914, 640], [632, 640]], 12), '#7fa6c9', { w: 20, gap: 12, ang: -.5 }); D.shape(box(598, 414, 350, 34, 10), C.blue, { ang: .03 }); D.shape(star(772, 542, 44), C.yellow);
    kid(D, 330, 214, 1.32, { top: C.red, bot: C.navy, pants: true, stripes: '#f0c8bb', backArm: [[36, 76], [84, 104], [128, 84]], arms: [[[-38, 78], [-10, 124], [44, 128], [112, 114]]], head: { style: 'pony', hair: C.brown, dx: 7, dy: 1, bow: C.yellow } });
    bear(D, 528, 316, .92);
    spark(D, 610, 236, 22); spark(D, 454, 120, 16); spark(D, 940, 330, 16);
  }),
  read: P(23, D => {
    ground(D, 592, '#d9e3cf');
    D.shape(curve([[210, 640], [178, 520], [262, 446], [500, 424], [738, 446], [822, 520], [790, 640], [500, 668]], true), '#d9b9c4', { w: 24, gap: 14, ang: -.3 });
    [[118, 610, 190, 42, C.red], [128, 568, 172, 40, C.blue], [112, 528, 180, 38, C.yellow], [126, 490, 150, 36, C.pine]].forEach(b => book(D, ...b)); [[884, 612, 184, 42, C.pine], [874, 570, 170, 40, C.orange], [890, 532, 160, 36, C.plum]].forEach(b => book(D, ...b));
    /* a boy with a big book */
    D.shape(tube([[380, 560], [470, 612], [590, 604]], 70, 54), C.navy, { w: 18 }); D.shape(tube([[620, 560], [530, 612], [410, 604]], 70, 54), C.navy, { w: 18 });
    kid(D, 500, 214, 1.38, { top: C.green, bot: C.navy, pants: true, legs: [], stripes: '#d7e6b4', arms: [[[-40, 80], [-84, 130], [-108, 196]], [[40, 80], [84, 130], [108, 196]]], head: { style: 'curly', hair: C.dark, dy: 6, eyes: 'open' } });
    const cv = [[330, 418], [420, 392], [500, 424], [580, 392], [670, 418], [662, 560], [578, 540], [500, 572], [422, 540], [338, 560]]; D.shape(poly(cv, 10), C.red, { w: 20 });
    [-1, 1].forEach(k => D.shape(poly([[500, 438], [500 + k * 78, 408], [500 + k * 154, 430], [500 + k * 148, 536], [500 + k * 76, 520], [500, 550]], 8), C.white, { under: '#fffefa', light: true, lw: 4.500, line: '#a99c93' }));
    [0, 1, 2, 3].forEach(i => D.line([[362, 452 + i * 22], [420, 438 + i * 22], [474, 456 + i * 22]], '#9aa0b8', 4.6)); D.shape(oval(592, 458, 26, 24), C.yellow, { lw: 4 }); D.line([[532, 520], [580, 498], [630, 510]], C.pine, 7); D.shape(heart(626, 486, 15), C.red, { lw: 3.6 });
    [[342, 500, 1], [658, 500, -1]].forEach(([x, y]) => D.shape(oval(x, y, 24, 20), C.skin, { lw: 6, line: dark(C.skin, .4) }));
    D.shape(curve([[676, 176], [730, 128], [794, 118], [856, 150], [868, 206], [822, 250], [752, 254], [700, 226]], true), '#dbe7f0', { light: true, lw: 5, line: '#8fb0c6' }); D.shape(poly([[742, 214], [782, 146], [826, 214]], 6), C.lilac, { w: 10, lw: 4.5 }); D.line([[782, 146], [782, 124], [806, 132], [783, 138]], C.red, 5); [[690, 268, 9], [672, 292, 6]].forEach(([x, y, r]) => D.line(oval(x, y, r, r), '#8fb0c6', 5));
  }),
  eat: P(37, D => {
    kid(D, 330, 208, 1.36, { top: C.yellow, bot: C.pine, hem: -8, badge: 'heart', badgeC: C.red, legs: [], backArm: [[-38, 76], [-84, 120], [-70, 168]], arms: [[[40, 82], [84, 82], [100, 32]]], head: { style: 'pig', hair: C.ginger, mouth: 'open', dx: 6, bow: C.pine } });
    apple(D, 478, 222, 46);
    D.shape(poly([[60, 506], [940, 506], [964, 566], [36, 566]], 12), '#c79a6c', { w: 22, gap: 13, ang: .03 }); [[120, 566], [846, 566]].forEach(([x, y]) => D.shape(box(x, y, 36, 104, 6), C.wood));
    banana(D, 672, 330, 1.35, -.2); orange(D, 580, 388, 50); apple(D, 764, 390, 54, C.green); apple(D, 670, 392, 48); 
    D.shape(poly([[488, 412], [852, 412], [796, 512], [546, 512]], 26), C.blue, { w: 20, ang: -.3 }); [0, 1, 2, 3, 4].forEach(i => D.shape(oval(550 + i * 60, 456, 13, 13), C.white, { under: '#fffefa', lw: 4 })); grapes(D, 878, 440, 18);
    orange(D, 166, 462, 42); D.shape(poly([[214, 505], [292, 505], [286, 420], [220, 420]], 8), '#bfdbe8', { light: true, line: '#7fa6c9' }); D.fill(box(226, 444, 56, 56, 4), C.orange, { w: 12 });
    spark(D, 556, 170, 20); spark(D, 880, 250, 18); spark(D, 640, 238, 14);
  }),
  swim: P(41, D => {
    sun(D, 846, 130, 56); cloud(D, 190, 120, 1.1); cloud(D, 520, 86, .8);
    /* a girl in the water */
    D.shape(tube([[430, 430], [350, 384], [276, 330]], 46, 36), C.skin, { line: dark(C.skin, .4) }); D.shape(tube([[570, 430], [650, 384], [724, 330]], 46, 36), C.skin, { line: dark(C.skin, .4) }); [[262, 318], [738, 318]].forEach(([x, y]) => D.shape(oval(x, y, 24, 24), C.skin, { line: dark(C.skin, .4) })); [[344, 382, .52], [656, 382, -.52]].forEach(([x, y, r]) => D.shape(oval(x, y, 40, 36, r), C.orange, { w: 14 }));
    D.shape(poly([[440, 334], [560, 334], [582, 560], [418, 560]], 26), C.red); [[466, 400], [534, 400], [500, 444]].forEach(([x, y]) => D.fill(oval(x, y, 12, 12), C.white, { gap: 5, under: '#fffefa' }));
    head(D, 500, 262, 1.42, { hair: C.blue, style: 'short', mouth: 'open' }); D.shape(curve([[414, 262], [418, 196], [462, 170], [500, 166], [538, 170], [582, 196], [586, 262], [500, 214]], true), C.blue, { ang: 1.3 }); D.line([[430, 206], [500, 178], [570, 206]], '#e9f0f3', 9);
    /* the sea */
    const wave = (y, c, k) => { const u = []; for (let i = 0; i <= 12; i++) u.push([20 + i * 80, y + (i % 2 ? -k : k)]); const b = min(690, y + 150); D.shape([...curve(u, false, 6), [972, (y + b) / 2], [984, b], [500, b - 5], [22, b + 3], [30, (y + b) / 2], u[0]], c, { w: 26, gap: 15, ang: .04, line: null }); D.line(curve(u, false, 6), dark(c), 8); }; wave(486, '#9cc7dc', 14); wave(548, '#7fb0d0', 15); wave(620, '#6a9dc4', 12);
    /* a rubber duck and a fish */
    D.shape(curve([[96, 470], [150, 496], [232, 486], [250, 448], [214, 462], [186, 444], [190, 420], [170, 392], [136, 396], [122, 424], [132, 448]], true), C.yellow, { line: '#c08f2c' }); D.shape(poly([[126, 418], [92, 428], [126, 438]], 5), C.orange, { lw: 4 }); D.fill(oval(148, 418, 5, 6), C.eye, { gap: 3, w: 5 });
    D.shape(curve([[760, 622], [806, 594], [858, 604], [886, 626], [856, 648], [804, 654]], true), C.orange); D.shape(poly([[764, 624], [724, 596], [728, 650]], 6), C.orange); D.fill(oval(850, 618, 5, 6), C.eye, { gap: 3, w: 5 });
  }),
  walk: P(53, D => {
    sun(D, 120, 120, 46); cloud(D, 640, 96, .9); tree(D, 880, 566, 1.15); tree(D, 108, 580, .86, C.pine);
    ground(D, 590, '#c9dcae', 20, 980, 84);
    D.line(curve([[356, 384], [470, 404], [580, 462], [632, 474]], false), C.red, 7);
    kid(D, 288, 212, 1.32, { top: C.blue, bot: C.wood, pants: true, badge: 'star', backArm: [[-38, 78], [-76, 120], [-96, 164]], legs: [[[-18, 190], [-40, 238], [-66, 284]], [[18, 190], [38, 240], [46, 288]]], arms: [[[40, 80], [58, 118], [62, 138]]], head: { style: 'spiky', hair: C.sand, dx: 7, mouth: 'open' } });
    dog(D, 620, 500, 1.02);
    [[470, 640], [760, 652], [196, 650]].forEach(([x, y]) => { [0, 1, 2, 3, 4].forEach(i => { const a = i / 5 * PI * 2; D.fill(oval(x + cos(a) * 11, y + sin(a) * 11, 8, 8), C.pink, { gap: 4, w: 7, under: C.pink }); }); D.fill(oval(x, y, 6, 6), C.yellow, { gap: 3, w: 6, under: C.yellow }); });
  }),
  brush: P(61, D => {
    /* the mirror and the washbasin */
    D.shape(oval(690, 236, 176, 190), '#cfe2ea', { light: true, w: 24, gap: 14, lw: 9, line: C.wood, ang: -.9 }); [[610, 150, 660, 100], [632, 176, 706, 100]].forEach(([a, b, c, d]) => D.line([[a, b], [c, d]], '#f4fafb', 9));
    kid(D, 330, 226, 1.4, { top: C.mint, bot: C.lilac, hem: 6, tights: C.pink, badge: 'star', badgeC: C.yellow, backArm: [[-38, 78], [-80, 124], [-66, 172]], arms: [[[40, 84], [92, 96], [94, 46]]], head: { style: 'long', hair: C.brown, mouth: 'teeth', dy: 2, clip: C.red } });
    D.shape(tube([[470, 288], [400, 268], [364, 258]], 15, 13), C.red, { w: 9, lw: 4.500 }); D.shape(box(346, 238, 40, 16, 4), C.white, { under: '#fffefa', lw: 4 }); D.shape(oval(462, 290, 22, 20), C.skin, { lw: 6, line: dark(C.skin, .4) }); [[366, 282, 10], [386, 290, 13], [404, 280, 8]].forEach(([x, y, r]) => D.shape(oval(x, y, r, r), '#eaf4f7', { lw: 3.4, line: '#8fb9cc', light: true }));
    D.shape(poly([[640, 630], [744, 630], [772, 690], [612, 690]], 10), '#dfe6ec', { light: true, lw: 7, line: '#8fa9ba' }); D.shape(poly([[430, 512], [950, 512], [912, 606], [796, 640], [584, 640], [468, 606]], 26), C.white, { under: '#fbfcfb', light: true, lw: 8, line: '#8fa9ba' }); D.line([[452, 540], [928, 540]], '#c3d4de', 7);
    D.shape(tube([[690, 510], [690, 446], [742, 440], [746, 474]], 24, 22), '#b4bfca', { lw: 6 }); D.shape(oval(690, 438, 26, 14), '#b4bfca', { lw: 5 }); D.fill(poly([[738, 484], [756, 484], [760, 512], [734, 512]], 4), '#9cc7dc', { w: 9 });
    D.shape(poly([[826, 420], [900, 420], [892, 512], [834, 512]], 8), C.yellow); D.shape(tube([[848, 420], [836, 366]], 12, 12), C.blue, { lw: 4, w: 8 }); D.shape(tube([[878, 420], [896, 360]], 12, 12), C.pine, { lw: 4, w: 8 }); [[832, 354], [900, 348]].forEach(([x, y]) => D.shape(box(x - 11, y - 12, 22, 26, 4), C.white, { under: '#fffefa', lw: 4 }));
    [[552, 330, 17], [588, 372, 11], [532, 384, 8], [800, 300, 14]].forEach(([x, y, r]) => D.line(oval(x, y, r, r), '#8fb9cc', 4.500));
  }),
  bed: P(71, D => {
    /* the window with the moon */
    D.shape(box(90, 70, 260, 230, 10), C.navy, { w: 24, gap: 13 }); D.shape(curve([[262, 112], [222, 118], [196, 154], [204, 200], [244, 222], [284, 208], [250, 192], [236, 160], [244, 130]], true), C.yellow, { line: '#d39a35', lw: 4 }); [[132, 118, 13], [306, 130, 11], [142, 214, 10], [310, 250, 12]].forEach(([x, y, r]) => D.fill(star(x, y, r), C.yellow, { gap: 4, w: 7, under: C.yellow })); D.line(box(90, 70, 260, 230, 10), C.wood, 14, { taper: 0 }); D.line([[220, 74], [220, 296]], C.wood, 9); 
    /* eight o'clock */
    D.shape(oval(560, 158, 78, 78), C.white, { under: '#fffefa', light: true, lw: 10, line: C.red }); [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].forEach(i => { const a = i / 12 * PI * 2; D.line([[560 + cos(a) * 60, 158 + sin(a) * 60], [560 + cos(a) * 66, 158 + sin(a) * 66]], C.eye, i % 3 ? 4 : 7, { amp: .1 }); }); D.line([[560, 158], [560, 110]], C.eye, 7, { amp: .3 }); D.line([[560, 158], [526, 178]], C.eye, 9, { amp: .3 });
    /* the bed */
    D.shape(poly([[70, 330], [140, 330], [140, 668], [70, 668]], 26), C.wood, { w: 20 }); D.shape(poly([[880, 440], [946, 440], [946, 668], [880, 668]], 26), C.wood, { w: 20 }); D.shape(box(136, 560, 748, 62, 8), mix(C.wood, '#ffffff', .15), { ang: .02 });
    D.shape(curve([[150, 440], [250, 404], [360, 420], [392, 480], [366, 556], [160, 560], [138, 500]], true), C.white, { under: '#fffefa', light: true, lw: 7, line: '#a9b5c4' });
    head(D, 292, 448, 1.24, { style: 'short', hair: C.brown, eyes: 'shut', mouth: 'small', rot: -.12 });
    D.shape(curve([[352, 512], [430, 474], [560, 440], [700, 462], [852, 452], [884, 500], [882, 588], [620, 604], [362, 596], [336, 556]], true), C.lilac, { w: 24, gap: 13 }); D.shape(curve([[346, 512], [372, 492], [402, 494], [412, 550], [400, 604], [360, 602], [340, 560]], true), pale(C.lilac, .5), { w: 16 }); [[500, 524], [610, 492], [716, 534], [812, 500], [586, 568], [460, 566], [800, 566]].forEach(([x, y]) => D.shape(star(x, y, 22), C.yellow, { lw: 3.500, gap: 5, w: 8 }));
    [[404, 372, 24], [448, 326, 32], [506, 270, 42]].forEach(([x, y, s]) => D.line(poly([[x, y], [x + s, y], [x, y + s * 1.1], [x + s, y + s * 1.1]], 2, false), C.navy, 7, { amp: .4 }));
    bear(D, 806, 392, .72);
  }),
  kind: P(83, D => {
    ground(D, 594, '#ecd9d0');
    kid(D, 330, 222, 1.3, { top: C.pink, bot: C.plum, tights: C.lilac, badge: 'star', badgeC: C.white, backArm: [[-38, 78], [-72, 122], [-62, 170]], arms: [[[40, 80], [88, 106], [128, 100]]], head: { style: 'bob', hair: C.brown, dx: 7, clip: C.yellow } });
    kid(D, 700, 330, .98, { flip: true, top: C.green, bot: C.blue, pants: true, stripes: '#d7e6b4', backArm: [[-38, 78], [-74, 112], [-84, 150]], arms: [[[40, 78], [84, 82], [128, 44]]], head: { style: 'spiky', hair: C.sand, dx: 7, mouth: 'open' } });
    /* half of the cake is for him */
    D.shape(poly([[476, 352], [576, 352], [560, 420], [494, 420]], 8), C.cream, { line: '#b98a5e' }); [510, 526, 542].forEach(x => D.line([[x, 362], [x, 414]], '#d8b98c', 4)); D.shape(curve([[468, 352], [476, 314], [510, 296], [546, 296], [578, 316], [586, 352], [528, 362]], true), C.pink); D.shape(oval(528, 286, 15, 15), C.red, { lw: 4, w: 8 });
    D.shape(heart(528, 186, 40), C.red); D.shape(heart(606, 132, 22, .25), C.pink, { lw: 5 }); D.shape(heart(456, 126, 18, -.25), C.pink, { lw: 5 });
    [[486, 398], [576, 394]].forEach(([x, y]) => D.shape(oval(x, y, 19, 18), C.skin, { lw: 6, line: dark(C.skin, .4) }));
  }),
  /* a promise for the new year */
  word: P(19, D => {
    D.shape(poly([[64, 160], [404, 160], [420, 560], [52, 560]], 14), C.white, { under: '#fffefa', light: true, lw: 7, line: '#8fa9ba' }); D.shape(poly([[60, 128], [408, 128], [410, 226], [58, 226]], 14), C.red, { w: 20 }); [130, 234, 338].forEach(x => D.line([[x, 100], [x, 152]], '#8d8f9c', 11, { amp: .3 })); D.text('January', 234, 200, 62, '#fdf3e4', { line: '#8d3f3c' }); D.text('1', 232, 480, 260, C.navy);
    ground(D, 598, '#e3dbea', 480, 960, 66);
    kid(D, 680, 282, 1.06, { top: C.yellow, bot: C.blue, badge: 'star', badgeC: C.orange, hem: 4, tights: C.pine, backArm: [[-38, 78], [-70, 124], [-54, 170]], arms: [[[40, 82], [78, 116], [44, 66]]], head: { style: 'pig', hair: C.brown, dx: 5, dy: -4, bow: C.red } });
    D.shape(curve([[508, 128], [470, 84], [514, 34], [590, 40], [650, 14], [742, 18], [806, 6], [884, 30], [952, 44], [972, 108], [926, 152], [850, 166], [760, 172], [660, 164], [580, 168]], true), '#dcebf2', { light: true, w: 24, gap: 14, lw: 6, line: '#8fb0c6' }); [[770, 200, 10], [752, 226, 7]].forEach(([x, y, r]) => D.line(oval(x, y, r, r), '#8fb0c6', 5));
    book(D, 570, 98, 92, 66, C.red, -.1); apple(D, 700, 98, 34); D.shape(heart(806, 92, 36), C.pink); D.shape(star(906, 94, 40), C.yellow);
  }),
};
/* a card like in the book: its sides bend in a little, the frame is rubbed with a crayon */
export const edge = (w, h, b = 16) => { const o = [], side = (x0, y0, x1, y1, nx, ny) => { for (let i = 0; i < 30; i++) { const t = i / 30, k = 4 * t * (1 - t) * b; o.push([x0 + (x1 - x0) * t + nx * k, y0 + (y1 - y0) * t + ny * k]); } }; side(0, 0, w, 0, 0, 1); side(w, 0, w, h, -1, 0); side(w, h, 0, h, 0, -1); side(0, h, 0, 0, 1, 0); o.push([0, 0]); return o; };
export function frame(w, h, kind) {
  const D = new Pic(w, h, kind === 'lulu' ? 5 : 8), E = edge(w, h), c = kind === 'lulu' ? '#8ecbd6' : '#ecc35c', r = D.r, z = [], cx = w / 2, cy = h / 2; let n = 0;
  for (let i = 0; i < E.length - 1; i++) for (let k = 0; k < 7; k++) { const t = k / 7, x = E[i][0] + (E[i + 1][0] - E[i][0]) * t, y = E[i][1] + (E[i + 1][1] - E[i][1]) * t, s = i / 30 | 0, nx = [0, -1, 0, 1][s], ny = [1, 0, -1, 0][s], d = (n++ % 2 ? 30 + 12 * sin(n * .11) + r() * 12 : -6); z.push([x + nx * d + ny * 5, y + ny * d + nx * 5]); }
  const path = new Path2D(); E.forEach((q, i) => i ? path.lineTo(q[0], q[1]) : path.moveTo(q[0], q[1])); D.line(z, c, 13, { taper: 0, amp: .8, fast: .3 }); D.ops[0].clip = path; D.line(E, kind === 'lulu' ? '#456b9a' : '#8a7f9c', 4, { taper: 0, amp: .5, fast: .5 });
  const st = (x, y, R, q, a) => D.shape(star(x, y, R, a), q, { lw: 3.6, w: 10, gap: 6 }), ht = (x, y, s, q, a) => { D.shape(heart(x, y, s, a), q, { lw: 3.6, w: 10, gap: 6 }); };
  if (kind === 'lulu') { [[96, 92, 48, C.orange, -1.7], [158, 66, 28, C.navy, -1.2], [112, 164, 34, C.mint, -1.45], [w - 116, 84, 46, C.yellow, -1.4], [w - 60, 56, 28, C.navy, -1.9], [w - 88, 156, 34, C.mint, -1.7], [90, h - 92, 46, C.yellow, -1.4], [106, h - 164, 26, C.navy, -1.8], [158, h - 66, 34, C.mint, -1.55], [w - 92, h - 96, 48, C.orange, -1.3], [w - 118, h - 168, 27, C.navy, -1.7], [w - 160, h - 68, 36, C.mint, -1.6]].forEach(q => st(...q)); }
  else { const tri = (x, y, m) => { ht(x, y + 14, 54, C.yellow, .06 * m); ht(x - 66 * m, y - 4, 42, C.plum, -.12 * m); ht(x + 58 * m, y + 44, 32, C.green, .14 * m); }; tri(w - 128, 78, 1); tri(134, h - 118, -1); tri(w - 132, h - 112, 1); }
  return D;
}
