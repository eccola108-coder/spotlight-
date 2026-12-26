/* Small tools for moving people. Metres and degrees; z looks at us, x is the person's own left; r = [turn, bend forward, lean]. */
export { TR } from '../../musical-statues/src/rig.js';
export const { sin, cos, PI, max, min, abs, hypot, floor, sqrt } = Math, D = PI / 180;
export const ss = (a, b, v) => { v = max(0, min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, L = (a, b, k) => typeof a === 'number' ? a + (b - a) * k : a.map((v, i) => v + (b[i] - v) * k), nor = a => { const l = hypot(...a) || 1; return a.map(v => v / l); };
/* key frames: [[time, value], …] with soft starts and stops */
export const key = (u, q) => { if (u <= q[0][0]) return q[0][1]; for (let i = 1; i < q.length; i++) if (u < q[i][0]) return L(q[i - 1][1], q[i][1], ss(q[i - 1][0], q[i][0], u)); return q[q.length - 1][1]; };
export const blink = (t, p = 3.9, s = 0) => { const u = (t + s) % p; return u < .17 ? sin(u / .17 * PI) : 0; }, bump = (u, a, w) => { const v = (u - a) / w; return v > 0 && v < 1 ? sin(v * PI) : 0; };
/* a hand that holds point c: f = where the fingers point, n = where the palm looks */
export const hold = (c, f, n, el, inn, d = .072, e = .034) => { f = nor(f); n = nor(n); return { in: inn, p: c.map((v, i) => v - f[i] * d - n[i] * e), f, n, el }; };
/* angles for a thing whose long side (y) looks along Y and whose face (z) looks along Z */
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const aim = (Y, Z) => { Y = nor(Y); const d = dot(Z, Y); Z = nor(Z.map((v, i) => v - Y[i] * d)); const X1 = Y[2] * Z[0] - Y[0] * Z[2]; return [Math.atan2(Z[0], Z[2]) / D, -Math.asin(max(-1, min(1, Z[1]))) / D, Math.atan2(X1, Y[1]) / D]; };
export const FL = (x = .105, z = .01, yaw = 16, o) => ({ p: [x, .07, z], yaw, ...o }), FR = (x = .105, z = .01, yaw = 16, o) => ({ p: [-x, .07, z], yaw: -yaw, ...o });
export const EL = [.75, -1, -.2], ER = [-.75, -1, -.2];
export const rest = (s, t) => { const b = .008 * sin(t * 1.6 + (s > 0 ? 0 : 1)); return { p: [s * .275, .735 + b, .045], f: [s * .10, -1, .16], n: [-s, 0, .15], el: [s * .5, 0, -1] }; };
export const calm = (t, q = 0) => ({ hips: { p: [.008 * sin(t * .8 + q), .757 + .002 * sin(t * 1.6), 0], r: [0, 0, 0] }, chest: { r: [0, -2 + .7 * sin(t * 1.6), 0] }, head: { r: [2 * sin(t * .7 + q), 0, 2 * sin(t * .5 + q)] }, hair: { r: [0, 0, 0] }, handL: rest(1, t), handR: rest(-1, t), footL: FL(), footR: FR(), lid: max(.10, blink(t, 3.9, q)), jaw: 0, gaze: [0, 0], hl: 'soft', hr: 'soft', T: [] });
/* sitting on something soft */
export const SITH = .475, lap = (s, t) => ({ p: [s * .115, .640, .235], f: [-s * .55, -.12, .85], n: [0, -1, -.1], el: [s, -.3, -.3] });
export const sit = (t, q = 0) => ({ ...calm(t, q), hips: { p: [.004 * sin(t * .8 + q), SITH, 0], r: [0, -3, 0] }, chest: { r: [0, 1 + .8 * sin(t * 1.6 + q), 0] }, handL: lap(1, t), handR: lap(-1, t), footL: { p: [.095, .07, .335], yaw: 10, kn: [.1, .5, 1] }, footR: { p: [-.095, .07, .335], yaw: -10, kn: [-.1, .5, 1] } });
/* between two hands that are given in the same place */
export const LH = (a, b, k) => k <= 0 ? a : k >= 1 ? b : { in: a.in, p: L(a.p, b.p, k), f: L(a.f, b.f, k), n: L(a.n, b.n, k), el: L(a.el, b.el, k) };
export const rnd = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
