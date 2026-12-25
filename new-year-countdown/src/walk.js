/* The cat walks on its own four paws. A path is a list of positions and turns; every paw stands still on its print
   while the body passes over it, then it is carried to the next print, so nothing slides. The legs bend by themselves. */
import { Vector3, Matrix4, Quaternion } from 'three';
const V = (x, y, z) => new Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export { lerp, clamp, ss };

/* joints of the standing cat, the same numbers as in models/cat.py: front left, front right, hind left, hind right */
const LEGS = [[[-.088, .295, .145], [-.088, .172, .112], [-.088, .052, .145]], [[.088, .295, .145], [.088, .172, .112], [.088, .052, .145]], [[-.108, .275, -.165], [-.112, .168, -.118], [-.106, .052, -.195]], [[.108, .275, -.165], [.112, .168, -.118], [.106, .052, -.195]]].map(l => l.map(p => V(...p)));
const HIPS = V(0, .335, -.155), CHEST = V(0, .345, .06), HOCK = .052;
const foot = (x, y, z, p = 0) => [x, y, z, p];
/* poses: hips and chest [height, depth, nose up], four feet [x, y, z, tilt], neck [height, depth, tilt], tail [lift, side] */
export const POSE = {
  stand: { hip: [.335, -.155, 0], chest: [.345, .06, 0], feet: [foot(-.088, 0, .145), foot(.088, 0, .145), foot(-.106, 0, -.195), foot(.106, 0, -.195)], neck: [.425, .185, 0], tail: [0, 0] },
  sit: { hip: [.205, -.075, .80], chest: [.325, .015, .62], feet: [foot(-.083, 0, .150), foot(.083, 0, .150), foot(-.165, 0, .055), foot(.165, 0, .055)], neck: [.425, 0, 0], tail: [1.5, .9] },
  loaf: { hip: [.175, -.140, 0], chest: [.170, .050, 0], feet: [foot(-.080, 0, .195), foot(.080, 0, .195), foot(-.165, 0, -.09), foot(.165, 0, -.09)], neck: [.235, .10, 0], tail: [1.35, .9] },
  crouch: { hip: [.215, -.165, -.10], chest: [.235, .075, -.12], feet: [foot(-.090, 0, .165), foot(.090, 0, .165), foot(-.112, 0, -.150), foot(.112, 0, -.150)], neck: [.345, .215, .10], tail: [-.25, 0] }
};
const mixA = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));
export const mix = (a, b, t) => ({ hip: mixA(a.hip, b.hip, t), chest: mixA(a.chest, b.chest, t), feet: a.feet.map((f, i) => mixA(f, b.feet[i], t)), neck: mixA(a.neck, b.neck, t), tail: mixA(a.tail, b.tail, t) });

/* a pose -> fourteen matrices for the graphics card */
export function skeleton() {
  const M = Array.from({ length: 14 }, () => new Matrix4()), q = new Quaternion(), X = V(1, 0, 0), t = new Matrix4(), H = V(), W = V(), E = V(), d = V(), n = V(), u = V(), v = V(), one = V(1, 1, 1);
  const about = (m, from, to, rot) => m.compose(to, rot, one).multiply(t.makeTranslation(-from.x, -from.y, -from.z));
  return { M, set(P, sway = 0, roll = 0) {
    q.setFromAxisAngle(X, -P.hip[2]); q.multiply(new Quaternion().setFromAxisAngle(V(0, 1, 0), -sway * .8)).multiply(new Quaternion().setFromAxisAngle(V(0, 0, 1), roll)); about(M[0], HIPS, u.set(sway * .05, P.hip[0], P.hip[1]), q);
    q.setFromAxisAngle(X, -P.chest[2]); q.multiply(new Quaternion().setFromAxisAngle(V(0, 1, 0), sway * .5)).multiply(new Quaternion().setFromAxisAngle(V(0, 0, 1), -roll * .7)); about(M[1], CHEST, u.set(0, P.chest[0], P.chest[1]), q);
    for (let k = 0; k < 4; k++) {
      const [S0, E0, W0] = LEGS[k], f = P.feet[k], m = 2 + k * 3; H.copy(S0).applyMatrix4(M[k < 2 ? 1 : 0]); const lift = Math.sin(f[3]) * .05; W.set(f[0], f[1] + HOCK + Math.abs(lift), f[2] - lift * .5);
      let a = E0.distanceTo(S0), b = W0.distanceTo(E0), l = Math.max(.02, d.subVectors(W, H).length()); if (l > (a + b) * .998) { const s = l / (a + b) * 1.002; a *= s; b *= s; } else if (l < Math.abs(a - b) * 1.05 + .01) l = Math.abs(a - b) * 1.05 + .01;
      d.normalize(); n.set(f[0] * (k < 2 ? 0 : 1.2), 0, k < 2 ? -1 : 1).applyAxisAngle(X, k < 2 ? 0 : -P.hip[2] * .5); n.addScaledVector(d, -n.dot(d)).normalize(); const c = clamp((a * a + l * l - b * b) / (2 * a * l), -1, 1), s = Math.sqrt(1 - c * c); E.copy(H).addScaledVector(d, a * c).addScaledVector(n, a * s);
      q.setFromUnitVectors(u.subVectors(E0, S0).normalize(), v.subVectors(E, H).normalize()); about(M[m], S0, H, q); q.setFromUnitVectors(u.subVectors(W0, E0).normalize(), v.subVectors(W, E).normalize()); about(M[m + 1], E0, E, q); q.setFromAxisAngle(X, f[3]); about(M[m + 2], W0, W, q);
    }
  } };
}

/* ---------- a path: points on the floor -> smooth list of place and turn ---------- */
const D = .02, TURN = .17;                                                                    // metres between two samples; "metres" that one radian of turning is worth
const near = (y, ref) => y + Math.round((ref - y) / (2 * Math.PI)) * 2 * Math.PI;
export function track(pts, yaw0, yaw1, soft = .30) {
  const L = []; let yaw = yaw0; const turn = (x, z, to) => { to = near(to, yaw); const n = Math.ceil(Math.abs(to - yaw) * TURN / D); for (let i = 1; i <= n; i++) L.push([x, z, yaw + (to - yaw) * i / n]); yaw = to; };
  L.push([pts[0][0], pts[0][1], yaw]);
  if (pts.length > 1) {
    const P = [pts[0].map((v, i) => 2 * v - pts[1][i]), ...pts, pts.at(-1).map((v, i) => 2 * v - pts.at(-2)[i])], C = [];
    for (let i = 1; i < P.length - 2; i++) for (let j = 0; j < 40; j++) { const t = j / 40, [a, b, c, d] = P.slice(i - 1, i + 3); C.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); }
    C.push(pts.at(-1)); let rest = 0; const dir = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]); turn(...pts[0], dir(C[0], C[3]));
    for (let i = 1; i < C.length; i++) { const a = C[i - 1], b = C[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) continue; yaw = near(dir(a, b), yaw); for (let s = D - rest; s <= l; s += D) L.push([lerp(a[0], b[0], s / l), lerp(a[1], b[1], s / l), yaw]); rest = (rest + l) % D; }
    L.push([...pts.at(-1), yaw]);
  }
  if (yaw1 !== undefined) turn(...pts.at(-1), yaw1);
  // turning and walking melt into each other
  const w = Math.round(soft / D / 2), n = L.length, ext = Array.from({ length: n + 2 * w }, (_, i) => L[clamp(i - w, 0, n - 1)]); let A = ext;
  for (let pass = 0; pass < 2; pass++) { const h = Math.max(1, w >> 1); A = A.map((_, i) => { const s = [0, 0, 0]; let c = 0; for (let j = -h; j <= h; j++) { const q = A[clamp(i + j, 0, A.length - 1)]; s[0] += q[0]; s[1] += q[1]; s[2] += q[2]; c++; } return s.map(v => v / c); }); }
  const U = (A.length - 1) * D; return { U, end: L[n - 1], at(u) { const x = clamp(u / D, 0, A.length - 1), i = Math.min(A.length - 2, Math.floor(x)), t = x - i, a = A[i], b = A[i + 1]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; } };
}

/* how the paws take turns: between a slow walk (one paw after another) and a light trot (crosswise) */
export function gait(tr, v) {
  const fast = ss(.9, 2.1, v), duty = lerp(.62, .47, fast), stride = lerp(.40, .60, fast), off = [.25 + .25 * fast, .75 + .25 * fast, 0, .5], R = POSE.stand.feet;
  return { stride, off, duty, print(k, n) { const u = clamp((n + duty / 2 - off[k]) * stride, 0, tr.U), [x, z, y] = tr.at(u), s = Math.sin(y), c = Math.cos(y), fx = R[k][0] * .82, fz = R[k][2]; return [x + fx * c + fz * s, z - fx * s + fz * c]; },
    feet(u, x, z, yaw, high, landed) {
      const s = Math.sin(yaw), c = Math.cos(yaw); return R.map((_, k) => {
        const f = u / stride + off[k], n = Math.floor(f), p = f - n; let a = this.print(k, n), y = 0, tilt = 0; if (p > duty) { const t = (p - duty) / (1 - duty), b = this.print(k, n + 1), e = t * t * (3 - 2 * t), far = Math.hypot(b[0] - a[0], b[1] - a[1]), go = Math.min(1, far / .14); a = [lerp(a[0], b[0], e), lerp(a[1], b[1], e)]; y = Math.sin(Math.PI * Math.min(1, t * 1.08)) * lerp(.055, .085, fast) * go; tilt = (t < .5 ? Math.sin(t * 2 * Math.PI) * .75 : -Math.sin((t - .5) * 2 * Math.PI) * .22) * go; } else landed?.(k, n, p);
        const dx = a[0] - x, dz = a[1] - z; return [dx * c - dz * s, y + high(a[0], a[1]), dx * s + dz * c, tilt];
      });
    } };
}
/* time -> way: speeds up, keeps the speed, slows down */
export function pace(U, v, up = .30, down = .34) {
  const k = (up + down) / 2; if (U / v < k) { const s = Math.sqrt(U / v / k); up *= Math.max(.5, s); down *= Math.max(.5, s); v = U / ((up + down) / 2); } const T = U / v + (up + down) / 2, sm = x => x * x * x - x * x * x * x / 2;     // integral of a soft start
  return { T, v, u(t) { if (t < up) return v * up * sm(t / up); if (t > T - down) return U - v * down * sm(clamp((T - t) / down)); return v * (t - up / 2); } };
}
