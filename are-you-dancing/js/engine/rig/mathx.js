/* mathx.js — small allocation-free maths on flat arrays.
   Quaternions are x,y,z,w at an offset, vectors x,y,z at an offset. "o" is always the output and may alias an input. */

export const TAU = Math.PI * 2, DEG = Math.PI / 180;
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const sat = x => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = sat(t); return t * t * (3 - 2 * t); };
export const smoother = t => { t = sat(t); return t * t * t * (t * (6 * t - 15) + 10); };
/** share of the remaining distance covered in dt by an exponential approach with time constant tau */
export const approach = (dt, tau) => (tau <= 1e-5 ? 1 : 1 - Math.exp(-dt / tau));
/** ease that overshoots a little, for things that pop into place */
export const backOut = (t, s = 1.4) => { t = sat(t) - 1; return t * t * ((s + 1) * t + s) + 1; };
export const wrapPi = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };

/** small seeded random generator (mulberry32): every character gets its own reproducible life */
export function makeRandom(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const hashName = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
/** smooth 1-D value noise in -1…1, cheap enough to call a few dozen times per frame */
export function noise1(x, seed = 0) {
  const i = Math.floor(x), f = x - i, h = n => { let q = Math.imul((n + seed * 7919) ^ 0x27d4eb2d, 1597334677); q ^= q >>> 15; q = Math.imul(q, 0x85ebca6b); return ((q ^ (q >>> 13)) >>> 0) / 2147483648 - 1; };
  const u = f * f * f * (f * (f * 6 - 15) + 10); return h(i) * (1 - u) + h(i + 1) * u;
}

// ---------------------------------------------------------------- quaternions
export function qmul(o, oi, a, ai, b, bi) {
  const ax = a[ai], ay = a[ai + 1], az = a[ai + 2], aw = a[ai + 3], bx = b[bi], by = b[bi + 1], bz = b[bi + 2], bw = b[bi + 3];
  o[oi] = aw * bx + ax * bw + ay * bz - az * by; o[oi + 1] = aw * by - ax * bz + ay * bw + az * bx;
  o[oi + 2] = aw * bz + ax * by - ay * bx + az * bw; o[oi + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
/** o = conj(a) * b */
export function qimul(o, oi, a, ai, b, bi) {
  const ax = -a[ai], ay = -a[ai + 1], az = -a[ai + 2], aw = a[ai + 3], bx = b[bi], by = b[bi + 1], bz = b[bi + 2], bw = b[bi + 3];
  o[oi] = aw * bx + ax * bw + ay * bz - az * by; o[oi + 1] = aw * by - ax * bz + ay * bw + az * bx;
  o[oi + 2] = aw * bz + ax * by - ay * bx + az * bw; o[oi + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
/** o = a * conj(b) */
export function qmuli(o, oi, a, ai, b, bi) {
  const ax = a[ai], ay = a[ai + 1], az = a[ai + 2], aw = a[ai + 3], bx = -b[bi], by = -b[bi + 1], bz = -b[bi + 2], bw = b[bi + 3];
  o[oi] = aw * bx + ax * bw + ay * bz - az * by; o[oi + 1] = aw * by - ax * bz + ay * bw + az * bx;
  o[oi + 2] = aw * bz + ax * by - ay * bx + az * bw; o[oi + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
export function qset(o, oi, x, y, z, w) { o[oi] = x; o[oi + 1] = y; o[oi + 2] = z; o[oi + 3] = w; }
export function qcopy(o, oi, a, ai) { o[oi] = a[ai]; o[oi + 1] = a[ai + 1]; o[oi + 2] = a[ai + 2]; o[oi + 3] = a[ai + 3]; }
export function qnorm(o, oi) {
  const x = o[oi], y = o[oi + 1], z = o[oi + 2], w = o[oi + 3], l = x * x + y * y + z * z + w * w;
  if (!(l > 1e-20)) { o[oi] = o[oi + 1] = o[oi + 2] = 0; o[oi + 3] = 1; return; }
  const k = 1 / Math.sqrt(l); o[oi] = x * k; o[oi + 1] = y * k; o[oi + 2] = z * k; o[oi + 3] = w * k;
}
/** normalised lerp on the shorter arc */
export function qnlerp(o, oi, a, ai, b, bi, t) {
  const d = a[ai] * b[bi] + a[ai + 1] * b[bi + 1] + a[ai + 2] * b[bi + 2] + a[ai + 3] * b[bi + 3], s = d < 0 ? -t : t, r = 1 - t;
  const x = a[ai] * r + b[bi] * s, y = a[ai + 1] * r + b[bi + 1] * s, z = a[ai + 2] * r + b[bi + 2] * s, w = a[ai + 3] * r + b[bi + 3] * s;
  const l = x * x + y * y + z * z + w * w, k = l > 1e-20 ? 1 / Math.sqrt(l) : 0; o[oi] = x * k; o[oi + 1] = y * k; o[oi + 2] = z * k; o[oi + 3] = k ? w * k : 1;
}
/** proper slerp for large angles */
export function qslerp(o, oi, a, ai, b, bi, t) {
  let d = a[ai] * b[bi] + a[ai + 1] * b[bi + 1] + a[ai + 2] * b[bi + 2] + a[ai + 3] * b[bi + 3]; const g = d < 0 ? -1 : 1; d *= g;
  if (d > .9995) { qnlerp(o, oi, a, ai, b, bi, t); return; }
  const th = Math.acos(d), k = 1 / Math.sin(th), r = Math.sin((1 - t) * th) * k, s = Math.sin(t * th) * k * g;
  for (let i = 0; i < 4; i++) o[oi + i] = a[ai + i] * r + b[bi + i] * s;
}
export function qaxis(o, oi, x, y, z, ang) { const h = ang * .5, s = Math.sin(h); o[oi] = x * s; o[oi + 1] = y * s; o[oi + 2] = z * s; o[oi + 3] = Math.cos(h); }
/** rotation vector (axis*angle, shorter arc) of a quaternion */
export function qlog(o, oi, q, qi) {
  const s = q[qi + 3] < 0 ? -1 : 1, x = q[qi] * s, y = q[qi + 1] * s, z = q[qi + 2] * s, w = q[qi + 3] * s, l = Math.sqrt(x * x + y * y + z * z), k = l < 1e-7 ? 2 : 2 * Math.atan2(l, w) / l;
  o[oi] = x * k; o[oi + 1] = y * k; o[oi + 2] = z * k;
}
export function qexp(o, oi, x, y, z) {
  const l = Math.sqrt(x * x + y * y + z * z), h = l * .5, k = l < 1e-7 ? .5 : Math.sin(h) / l; o[oi] = x * k; o[oi + 1] = y * k; o[oi + 2] = z * k; o[oi + 3] = Math.cos(h);
}
/** shortest rotation that turns unit vector (ax,ay,az) into unit vector (bx,by,bz) */
export function qfromto(o, oi, ax, ay, az, bx, by, bz) {
  const d = ax * bx + ay * by + az * bz;
  if (d < -.99999) { let x = -ay, y = ax, z = 0; if (x * x + y * y < 1e-6) { x = 0; y = -az; z = ay; } const l = Math.hypot(x, y, z) || 1; o[oi] = x / l; o[oi + 1] = y / l; o[oi + 2] = z / l; o[oi + 3] = 0; return; }
  const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, w = 1 + d, k = 1 / Math.sqrt(x * x + y * y + z * z + w * w); o[oi] = x * k; o[oi + 1] = y * k; o[oi + 2] = z * k; o[oi + 3] = w * k;
}
/** yaw about +Y, then pitch about +X (positive pitch = look down), then roll about +Z, in the canonical frame (x left, y up, z forward) */
export function qypr(o, oi, yaw, pitch, roll = 0) {
  const cy = Math.cos(yaw * .5), sy = Math.sin(yaw * .5), cx = Math.cos(pitch * .5), sx = Math.sin(pitch * .5), cz = Math.cos(roll * .5), sz = Math.sin(roll * .5);
  const x = cy * sx, y = sy * cx, z = -sy * sx, w = cy * cx; o[oi] = x * cz + y * sz; o[oi + 1] = y * cz - x * sz; o[oi + 2] = w * sz + z * cz; o[oi + 3] = w * cz - z * sz;
}
/** rotate vector v by quaternion q */
export function qrot(o, oi, q, qi, v, vi) {
  const qx = q[qi], qy = q[qi + 1], qz = q[qi + 2], qw = q[qi + 3], x = v[vi], y = v[vi + 1], z = v[vi + 2], tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
  o[oi] = x + qw * tx + qy * tz - qz * ty; o[oi + 1] = y + qw * ty + qz * tx - qx * tz; o[oi + 2] = z + qw * tz + qx * ty - qy * tx;
}
/** rotate vector v by the inverse of q */
export function qirot(o, oi, q, qi, v, vi) {
  const qx = -q[qi], qy = -q[qi + 1], qz = -q[qi + 2], qw = q[qi + 3], x = v[vi], y = v[vi + 1], z = v[vi + 2], tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
  o[oi] = x + qw * tx + qy * tz - qz * ty; o[oi + 1] = y + qw * ty + qz * tx - qx * tz; o[oi + 2] = z + qw * tz + qx * ty - qy * tx;
}
/** a critically damped spring step (exact), state s = [x, v] at offset i. halflife in seconds */
export function springTo(s, i, goal, halflife, dt) {
  const y = (4 * .69314718056) / (halflife + 1e-5) * .5, j0 = s[i] - goal, j1 = s[i + 1] + j0 * y, e = Math.exp(-y * dt); s[i] = e * (j0 + j1 * dt) + goal; s[i + 1] = e * (s[i + 1] - j1 * y * dt); return s[i];
}
