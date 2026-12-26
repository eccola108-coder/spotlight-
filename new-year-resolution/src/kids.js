/* Children drawn by a child: round heads, small oval eyes, one long smile (as in Lulu's card). */
import { oval, curve, poly, tube, box, heart, star, dark, mix, pale } from './crayon.js';
const { PI, sin, cos } = Math;
export const C = { skin: '#f3d3b8', cheek: '#e79a94', mouth: '#b9525a', eye: '#4d4b63', brown: '#84452b', dark: '#4b3a3c', sand: '#e0b04c', ginger: '#c8713a', red: '#c25a53', green: '#8fb552', pine: '#4f8a6b', blue: '#5d90bd', navy: '#41618f', sky: '#a9cfe0', lilac: '#a6a5d3', plum: '#8a6aa6', pink: '#dc9aa9', yellow: '#edc654', orange: '#dc8f48', wood: '#b98a5e', grey: '#a9adb8', mint: '#8fc7b0', cream: '#f3e4c5', white: '#fdfaf2' };

/* the place, the size and the side of a figure */
const at = (ox, oy, s = 1, f = 1, rot = 0) => { const c = cos(rot), n = sin(rot); return p => p.map(([x, y]) => { x *= f; return [ox + (x * c - y * n) * s, oy + (x * n + y * c) * s]; }); };

export function face(D, T, s, o = {}) {
  const e = o.eyes || 'open', dx = o.dx || 0, dy = o.dy || 0, m = o.mouth || 'smile';
  [[-19, 1], [19, 1]].forEach(([x]) => { const X = x + dx, Y = -4 + dy; if (e === 'open') D.fill(T(oval(X, Y, 5.6, 9)), C.eye, { gap: 3.5, w: 6, under: C.eye, fast: .8 }); else if (e === 'shut') D.line(T(oval(X, Y - 2, 10, 8, 0, .25, PI - .25, 10)), C.eye, 5 * s, { amp: .3 }); else if (e === 'happy') D.line(T(oval(X, Y + 5, 10, 9, 0, PI + .3, 2 * PI - .3, 10)), C.eye, 5 * s, { amp: .3 }); });
  D.line(T([[dx * 1.3 - 2, 9 + dy], [dx * 1.3 + 4, 11 + dy], [dx * 1.3 + 1, 14 + dy]]), mix(C.skin, C.mouth, .55), 4 * s, { amp: .2 });
  [-34, 34].forEach(x => D.fill(T(oval(x + dx * .9, 17 + dy, 11, 9)), C.cheek, { gap: 6, w: 9, under: pale(C.cheek, .35), light: true, fast: .6 }));
  if (m === 'smile') D.line(T(oval(dx, 12 + dy, 25, 20, 0, PI - .35, .35, 16)), C.mouth, 5.4 * s, { amp: .4 });
  else if (m === 'open') { const p = T([...oval(dx, 18 + dy, 19, 18, 0, 0, PI, 14), [dx - 19, 18 + dy], [dx + 19, 18 + dy]]); D.shape(p, C.mouth, { gap: 4, w: 8, lw: 4 * s, under: C.mouth, fast: .8 }); }
  else if (m === 'teeth') { const p = T(poly([[dx - 25, 15 + dy], [dx + 25, 15 + dy], [dx + 18, 34 + dy], [dx - 18, 34 + dy]], 8)); D.fill(p, C.white, { under: '#fffefa', fast: .8 }); D.line(p, C.mouth, 4.6 * s, { taper: 0, amp: .3 }); [-10, 0, 10].forEach(x => D.line(T([[dx + x, 17 + dy], [dx + x, 32 + dy]]), '#c9b9b4', 2.4 * s, { amp: .1 })); }
  else if (m === 'small') D.line(T(oval(dx, 17 + dy, 12, 8, 0, PI - .3, .3, 10)), C.mouth, 5 * s, { amp: .2 });
  else if (m === 'o') D.shape(T(oval(dx, 25 + dy, 7, 9)), C.mouth, { gap: 4, w: 6, lw: 3.4 * s, fast: .8 });
}

/* back = what hangs behind the head, front = the fringe */
const HAIR = {
  bob: { back: [[-20, -62], [-56, -44], [-74, 0], [-78, 40], [-66, 62], [-40, 60], [0, 48], [40, 60], [66, 62], [78, 40], [74, 0], [56, -44], [20, -62]], front: [[-55, 14], [-56, -24], [-34, -56], [0, -64], [34, -56], [56, -24], [55, 14], [44, -8], [26, -30], [2, -18], [-24, -28], [-44, -6]] },
  long: { back: [[-20, -64], [-58, -46], [-76, 0], [-86, 60], [-82, 112], [-56, 122], [0, 100], [56, 122], [82, 112], [86, 60], [76, 0], [58, -46], [20, -64]], front: [[-56, 20], [-56, -24], [-34, -58], [0, -66], [34, -58], [56, -24], [56, 20], [47, -6], [30, -28], [10, -38], [-14, -24], [-40, -6]] },
  short: { front: [[-57, 2], [-60, -26], [-44, -54], [-16, -68], [18, -68], [46, -52], [60, -24], [57, 2], [48, -16], [34, -28], [14, -24], [-6, -32], [-28, -22], [-46, -16]] },
  pony: { back: [[-50, -30], [-84, -42], [-112, -14], [-116, 34], [-98, 66], [-86, 30], [-72, 6], [-50, 0]], front: [[-57, 8], [-58, -26], [-38, -58], [0, -66], [38, -58], [58, -26], [57, 8], [46, -12], [26, -34], [0, -40], [-26, -26], [-46, -8]] },
};
export function head(D, x, y, s, o = {}) {
  const T = at(x, y, s, o.flip ? -1 : 1, o.rot || 0), h = o.hair || C.brown, st = o.style || 'short', H = HAIR[st === 'curly' || st === 'pig' || st === 'spiky' ? 'short' : st];
  if (st === 'pig') [-1, 1].forEach(k => D.shape(T(curve([[k * 48, -18], [k * 78, -34], [k * 98, -2], [k * 92, 40], [k * 78, 58], [k * 70, 26], [k * 56, 6]], true)), h, { w: 13 * s, lw: 5.5 * s }));
  if (st === 'curly') { const q = []; for (let i = 0; i <= 11; i++) { const a = PI * .93 + i / 11 * PI * 1.14; q.push([cos(a) * 60, -4 + sin(a) * 60]); } q.forEach(([a, b]) => D.shape(T(oval(a, b, 19, 19)), h, { w: 12 * s, lw: 5 * s })); }
  if (H.back && o.part !== 'front') D.shape(T(curve(H.back, true)), h, { w: 16 * s, lw: 6 * s, ang: PI / 2 - .15 });
  if (o.part === 'back') return T;
  if (o.ears !== false && !H.back) [-1, 1].forEach(k => D.shape(T(oval(k * 57, 4, 11, 14)), C.skin, { gap: 7, w: 10, lw: 4.6 * s, line: dark(C.skin, .4) }));
  D.shape(T(oval(0, 0, 56, 54)), C.skin, { lw: 5.4 * s, line: dark(C.skin, .4), pale: .3, ang: .2 });
  if (!o.back) face(D, T, s, o);
  if (st === 'curly') [[-44, -34], [-22, -46], [2, -50], [26, -46], [46, -32]].forEach(([a, b]) => D.shape(T(oval(a, b, 17, 16)), h, { w: 11 * s, lw: 4.6 * s }));
  else D.shape(T(curve(H.front, true)), h, { w: 14 * s, lw: 5.6 * s, ang: PI / 2 + .3 });
  if (st === 'spiky') [[-30, -58, -.5], [-6, -68, -.1], [20, -64, .3]].forEach(([a, b, r]) => D.line(T([[a, b + 6], [a + r * 22, b - 16]]), dark(h, .2), 9 * s));
  if (st === 'pony' || st === 'pig') (st === 'pig' ? [-1, 1] : [-1]).forEach(k => D.shape(T(oval(k * 57, -20, 8, 9)), o.bow || C.red, { gap: 5, w: 8, lw: 3.6 * s }));
  if (o.clip) D.shape(T(star(34, -44, 14)), o.clip, { gap: 5, w: 8, lw: 3.2 * s });
  return T;
}
/* T-shirt, skirt or trousers, arms and legs given by points */
export function kid(D, x, y, s, o = {}) {
  const f = o.flip ? -1 : 1, T = at(x, y, s, f, o.rot || 0), top = o.top || C.green, bot = o.bot || C.lilac, sk = dark(C.skin, .4), lw = 5.6 * s, arm = (p, c = top) => { const q = T(p), e = q[q.length - 1]; D.shape(oval(e[0], e[1], 15 * s, 14 * s), C.skin, { gap: 7, w: 10, lw: 4.6 * s, line: sk }); D.shape(tube(q.slice(0, -1).concat([[(e[0] * 3 + q[q.length - 2][0]) / 4, (e[1] * 3 + q[q.length - 2][1]) / 4]]), 33 * s, 27 * s), c, { w: 12 * s, lw }); }, leg = p => { const q = T(p), e = q[q.length - 1], g = o.socks; D.shape(tube(q, (o.pants ? 40 : 27) * s, (o.pants ? 34 : 24) * s), o.pants ? bot : o.tights || C.skin, { w: 12 * s, lw: 5 * s, line: o.pants || o.tights ? undefined : sk }); if (o.shoes !== null) D.shape(curve([[-17, -8], [6, -14], [30, 2], [22, 14], [-18, 14]].map(([a, b]) => [e[0] + a * s * f, e[1] + b * s]), true), o.shoes || C.navy, { w: 11 * s, lw: 5 * s }); };
  const H = o.head || {}, doHead = part => head(D, ...T([[H.x || 0, H.y || 0]])[0], s * (H.s || 1), { flip: o.flip, rot: (o.rot || 0) + (H.rot || 0), ...H, part });
  if (HAIR[H.style] && HAIR[H.style].back) doHead('back');
  if (o.backArm) arm(o.backArm);
  (o.legs || [[[-20, 190], [-22, 240], [-22, 288]], [[20, 190], [22, 240], [22, 288]]]).forEach(leg);
  const hem = o.hem || 0; if (!o.pants) D.shape(T(poly([[-42, 146], [42, 146], [66 + hem, 226], [-66 - hem, 226]], 12)), bot, { w: 14 * s, lw, ang: 1.45 }); else D.shape(T(poly([[-44, 140], [44, 140], [46, 196], [4, 200], [0, 192], [-4, 200], [-46, 196]], 10)), bot, { w: 14 * s, lw });
  D.shape(T(poly([[-24, 46], [24, 46], [46, 66], [52, 158], [-52, 158], [-46, 66]], 16)), top, { w: 15 * s, lw });
  if (o.stripes) [84, 108, 132].forEach((b, i) => D.line(T([[-46 - i * 1.5, b], [0, b + 5], [46 + i * 1.5, b]]), o.stripes, 8 * s)); if (o.badge) D.shape(T(o.badge === 'heart' ? heart(0, 108, 20) : star(0, 108, 24)), o.badgeC || C.yellow, { gap: 5, w: 9, lw: 4 * s });
  if (o.headLast) { (o.arms || []).forEach(a => arm(a)); doHead('front'); } else { doHead('front'); (o.arms || []).forEach(a => arm(a)); }
  return T;
}
