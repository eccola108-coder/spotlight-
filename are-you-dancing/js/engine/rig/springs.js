/* springs.js — hair, skirts, ribbons and earrings: chains of bones that swing.
   Position based dynamics in model space. Every bone tail is a small mass on an implicit (always stable) spring towards the place
   where the posed skeleton would carry it. Fixed small sub-steps make the result independent of the frame rate; body capsules push the
   chains out; neighbouring skirt chains are tied together. Gravity acts relative to the rest pose, so an upright character keeps the
   authored shape exactly. */
import { qmul, qimul, qmuli, qrot, qnlerp, qfromto, qnorm, qcopy, clamp, lerp, sat } from './mathx.js';

/* collision capsules on the shared skeleton: from bone a (offset along its own axis system, metres, model axes in rest pose) to b, radius */
export const CAPSULES = {
  Head: [['Head', [0, .085, .012], 'Head', [0, .058, .03], .083]], Neck: [['Neck', [0, .0, 0], 'Head', [0, .02, -.004], .053]],
  Spine2: [['Spine2', [.045, .045, .0], 'Spine2', [-.045, .045, .0], .098], ['Spine2', [.085, .125, -.005], 'Spine2', [-.085, .125, -.005], .062]], Spine: [['Spine', [.03, 0, 0], 'Spine', [-.03, 0, 0], .1]],
  Hips: [['Hips', [.045, .02, -.005], 'Hips', [-.045, .02, -.005], .112]],
  LeftArm: [['LeftArm', [0, 0, 0], 'LeftForeArm', [0, 0, 0], .046]], RightArm: [['RightArm', [0, 0, 0], 'RightForeArm', [0, 0, 0], .046]], LeftForeArm: [['LeftForeArm', [0, 0, 0], 'LeftHand', [0, 0, 0], .038]], RightForeArm: [['RightForeArm', [0, 0, 0], 'RightHand', [0, 0, 0], .038]],
  LeftUpLeg: [['LeftUpLeg', [0, -.02, .0], 'LeftLeg', [0, 0, 0], .078, .058]], RightUpLeg: [['RightUpLeg', [0, -.02, .0], 'RightLeg', [0, 0, 0], .078, .058]], LeftLeg: [['LeftLeg', [0, 0, 0], 'LeftFoot', [0, 0, 0], .058, .04]], RightLeg: [['RightLeg', [0, 0, 0], 'RightFoot', [0, 0, 0], .058, .04]],
};
const DEFAULTS = [[/^Hair/i, { stiffness: .3, damping: .35, gravity: .9, collide: ['Head', 'Neck', 'Spine2', 'LeftArm', 'RightArm'], limit: 85 }], [/^Skirt/i, { stiffness: .4, damping: .5, gravity: .6, collide: ['Hips', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg'], limit: 75, ring: 'skirt' }], [/./, { stiffness: .15, damping: .3, gravity: 1, collide: [], limit: 60 }]];
const H = 1 / 90, G = 9.81, t = new Float64Array(24), v = new Float64Array(24);

export class Springs {
  /** rig: main bones; specs: [{bones:[THREE.Bone…], stiffness, damping, gravity, radius, collide, ring, limit, wind}] */
  constructor(rig, specs) {
    this.rig = rig; this.chains = []; this.caps = []; const capOf = new Map();
    const caps = names => { const l = []; for (const n of names) for (const c of CAPSULES[n] || []) { const key = c; if (!capOf.has(key)) { if (rig.index[c[0]] === undefined || rig.index[c[2]] === undefined) continue; capOf.set(key, this.caps.length); this.caps.push(this._cap(c)); } l.push(capOf.get(key)); } return l; };
    let n = 0; for (const s of specs) { if (!s.bones.length) continue; const d = DEFAULTS.find(([r]) => r.test(s.bones[0].name))[1], o = { ...d, ...Object.fromEntries(Object.entries(s).filter(([, x]) => x !== undefined && x !== null)) }; const st = clamp(+o.stiffness, 0, 1), c = { bones: o.bones, at: n, n: o.bones.length, omega: 2.2 + 26 * Math.pow(st, 1.35), zeta: .12 + 1.05 * clamp(+o.damping, 0, 1), drag: .5 + 1.6 * clamp(+o.damping, 0, 1), g: G * clamp(+(o.gravity ?? 1), 0, 2), r: +(o.radius ?? .012), caps: caps(o.collide || []), ring: o.ring || null, cos: Math.cos((+o.limit || 80) * Math.PI / 180), lim: (+o.limit || 80) * Math.PI / 180, spec: o }; this.chains.push(c); n += c.n; }
    this.n = n; const A = k => new Float64Array(n * k); this.p = A(3); this.v = A(3); this.goal = A(3); this.head = A(3); this.q = A(4); this.q0 = A(4); this.o0 = A(3); this.dir = A(3); this.len = A(1); this.wq = A(4); this.rr = null; this.out = A(4); this.parent = new Int32Array(n);
    // rest data: local rotation, offset from the parent bone, direction and length to the tail
    for (const c of this.chains) c.bones.forEach((b, k) => { const i = c.at + k; b.quaternion.toArray(this.q0, i * 4); b.position.toArray(this.o0, i * 3); const ch = c.bones[k + 1]; let x = 0, y = 1, z = 0, l; if (ch) { x = ch.position.x; y = ch.position.y; z = ch.position.z; l = Math.hypot(x, y, z); } else l = +b.userData?.length || +c.spec.tail || (k ? this.len[i - 1] : .06); if (!(l > 1e-4)) { l = .03; x = 0; y = 1; z = 0; } else if (ch) { x /= l; y /= l; z /= l; } this.dir[i * 3] = x; this.dir[i * 3 + 1] = y; this.dir[i * 3 + 2] = z; this.len[i] = l; this.parent[i] = k ? i - 1 : -1; });
    for (const c of this.chains) { let p = c.bones[0].parent; while (p && rig.index[p.name] === undefined) p = p.parent; c.root = p ? rig.index[p.name] : rig.index.Hips ?? 0; }
    this._rest(); this.rootQ = new Float64Array(this.chains.length * 8); this.rootP = new Float64Array(this.chains.length * 6); this.capP = new Float64Array(this.caps.length * 12); this.first = true; this.acc = 0; this.energy = 0; this.max = 0; this.wind = 0; this.time = 0;
    const rings = new Map(); for (const c of this.chains) if (c.ring) (rings.get(c.ring) || rings.set(c.ring, []).get(c.ring)).push(c); this.links = []; for (const l of rings.values()) if (l.length > 2) l.forEach((a, i) => { const b = l[(i + 1) % l.length], m = Math.min(a.n, b.n); for (let k = 0; k < m; k++) { const x = (a.at + k) * 3, y = (b.at + k) * 3; this.links.push([a.at + k, b.at + k, Math.hypot(this.restP[x] - this.restP[y], this.restP[x + 1] - this.restP[y + 1], this.restP[x + 2] - this.restP[y + 2]), k]); } });
    this.depth = this.chains.reduce((m, c) => Math.max(m, c.n), 0);
  }
  _cap([a, oa, b, ob, r0, r1 = r0]) { const g = this.rig, I = g.index, loc = (n, o) => { const i = I[n], q = g.wq0, x = -q[i * 4], y = -q[i * 4 + 1], z = -q[i * 4 + 2], w = q[i * 4 + 3], tx = 2 * (y * o[2] - z * o[1]), ty = 2 * (z * o[0] - x * o[2]), tz = 2 * (x * o[1] - y * o[0]); return [i, o[0] + w * tx + y * tz - z * ty, o[1] + w * ty + z * tx - x * tz, o[2] + w * tz + x * ty - y * tx]; }; return { a: loc(a, oa), b: loc(b, ob), r0, r1 }; }
  _capAt(e, pose, o, oi) { const [i, x, y, z] = e; v[18] = x; v[19] = y; v[20] = z; qrot(o, oi, pose.wq, i * 4, v, 18); o[oi] += pose.wp[i * 3]; o[oi + 1] += pose.wp[i * 3 + 1]; o[oi + 2] += pose.wp[i * 3 + 2]; }
  /** tail positions in the rest pose; a mass that rests closer to a capsule than its radius keeps that distance (so nothing puffs up) */
  _rest() {
    const g = this.rig, R = { wq: g.wq0, wp: g.wp0 }; this.restP = new Float64Array(this.n * 3); this.rr = this.chains.map(c => new Float64Array(c.n * c.caps.length)); this.restQ = new Float64Array(this.n * 4);
    this.chains.forEach((c, ci) => { qcopy(t, 0, R.wq, c.root * 4); let hx = R.wp[c.root * 3], hy = R.wp[c.root * 3 + 1], hz = R.wp[c.root * 3 + 2]; for (let k = 0; k < c.n; k++) { const i = c.at + k; qrot(v, 0, t, 0, this.o0, i * 3); hx += v[0]; hy += v[1]; hz += v[2]; qmul(t, 0, t, 0, this.q0, i * 4); qcopy(this.restQ, i * 4, t, 0); qrot(v, 0, t, 0, this.dir, i * 3); const L = this.len[i]; this.restP[i * 3] = hx + v[0] * L; this.restP[i * 3 + 1] = hy + v[1] * L; this.restP[i * 3 + 2] = hz + v[2] * L;
      c.caps.forEach((m, j) => { const cap = this.caps[m]; this._capAt(cap.a, R, v, 3); this._capAt(cap.b, R, v, 6); const [d, s] = seg(this.restP, i * 3, v, 3, 6); this.rr[ci][k * c.caps.length + j] = Math.min(lerp(cap.r0, cap.r1, s) + c.r, d - .001); }); } });
  }
  /** rootDelta: how the character itself moved since the last frame (optional {q:[4], p:[3]} old model space → new model space) */
  update(dt, pose, rootDelta) {
    if (!this.n) return; const N = this.chains.length; this.time += dt;
    if (this.first || !(dt < .4)) { this._anchors(pose, 0); this._anchors(pose, 1); this._snap(); this.first = false; this._write(pose); return; }
    if (rootDelta) this._shift(rootDelta);
    this.rootQ.copyWithin(0, N * 4); this.rootP.copyWithin(0, N * 3); this.capP.copyWithin(0, this.caps.length * 6); this._anchors(pose, 1);
    const steps = clamp(Math.ceil(dt / H - .05), 1, 8), h = Math.min(dt, .09) / steps; for (let s = 1; s <= steps; s++) this._step(h, s / steps); this._write(pose);
  }
  /** anchor transforms and capsule ends of this frame are stored in the second half of the arrays, last frame's in the first */
  _anchors(pose, half) { const N = this.chains.length, M = this.caps.length; this.chains.forEach((c, i) => { qcopy(this.rootQ, (half * N + i) * 4, pose.wq, c.root * 4); for (let k = 0; k < 3; k++) this.rootP[(half * N + i) * 3 + k] = pose.wp[c.root * 3 + k]; }); for (let m = 0; m < M; m++) { this._capAt(this.caps[m].a, pose, this.capP, (half * M + m) * 6); this._capAt(this.caps[m].b, pose, this.capP, (half * M + m) * 6 + 3); } }
  _shift({ q, p }) { for (let i = 0; i < this.n; i++) { qrot(v, 0, q, 0, this.p, i * 3); for (let k = 0; k < 3; k++) { this.p[i * 3 + k] = v[k] + p[k]; } qrot(this.v, i * 3, q, 0, this.v, i * 3); qrot(v, 0, q, 0, this.goal, i * 3); for (let k = 0; k < 3; k++) this.goal[i * 3 + k] = v[k] + p[k]; } }
  _snap() { const N = this.chains.length; this.chains.forEach((c, ci) => { qcopy(t, 0, this.rootQ, (N + ci) * 4); let hx = this.rootP[(N + ci) * 3], hy = this.rootP[(N + ci) * 3 + 1], hz = this.rootP[(N + ci) * 3 + 2]; for (let k = 0; k < c.n; k++) { const i = c.at + k, o = i * 3; qrot(v, 0, t, 0, this.o0, o); hx += v[0]; hy += v[1]; hz += v[2]; qmul(t, 0, t, 0, this.q0, i * 4); qrot(v, 0, t, 0, this.dir, o); const L = this.len[i]; this.p[o] = this.goal[o] = hx + v[0] * L; this.p[o + 1] = this.goal[o + 1] = hy + v[1] * L; this.p[o + 2] = this.goal[o + 2] = hz + v[2] * L; qcopy(this.wq, i * 4, t, 0); hx -= 0; } }); this.v.fill(0); for (let i = 0; i < 24; i++) this._step(1 / 60, 1); this.v.fill(0); }
  _step(h, f) {
    const N = this.chains.length, M = this.caps.length, P = this.p, V = this.v, A = this.goal, Hd = this.head, cp = this.cap ||= new Float64Array(M * 6); for (let i = 0; i < M * 6; i++) cp[i] = lerp(this.capP[i], this.capP[M * 6 + i], f); const old = this.old ||= new Float64Array(this.n * 3); old.set(P); this.max = 0;
    for (let k = 0; k < this.depth; k++) {
      for (let ci = 0; ci < N; ci++) {
        const c = this.chains[ci]; if (k >= c.n) continue; const i = c.at + k, o = i * 3;
        // where the parent carries this bone
        if (k) { qcopy(t, 0, this.wq, (i - 1) * 4); Hd[o] = P[o - 3]; Hd[o + 1] = P[o - 2]; Hd[o + 2] = P[o - 1]; } else { qnlerp(t, 0, this.rootQ, ci * 4, this.rootQ, (N + ci) * 4, f); qrot(v, 0, t, 0, this.o0, o); for (let j = 0; j < 3; j++) Hd[o + j] = lerp(this.rootP[ci * 3 + j], this.rootP[(N + ci) * 3 + j], f) + v[j]; }
        qmul(t, 4, t, 0, this.q0, i * 4); qrot(v, 0, t, 4, this.dir, o); const L = this.len[i], gx = Hd[o] + v[0] * L, gy = Hd[o + 1] + v[1] * L, gz = Hd[o + 2] + v[2] * L;
        const vx = clamp((gx - A[o]) / h, -8, 8), vy = clamp((gy - A[o + 1]) / h, -8, 8), vz = clamp((gz - A[o + 2]) / h, -8, 8); A[o] = gx; A[o + 1] = gy; A[o + 2] = gz;
        // gravity relative to the rest pose: g − (rest→now)·g
        qmuli(t, 8, t, 4, this.restQ, i * 4); v[3] = 0; v[4] = -c.g; v[5] = 0; qrot(v, 6, t, 8, v, 3); const w2 = c.omega * c.omega, d = 2 * h * c.zeta * c.omega, det = 1 / (1 + d + h * h * w2), air = Math.exp(-c.drag * h);
        for (let j = 0; j < 3; j++) { const tv = j === 0 ? vx : j === 1 ? vy : vz, g = v[3 + j] - v[6 + j]; let q = V[o + j] * air + g * h; q = (q + d * tv + h * w2 * (A[o + j] - P[o + j])) * det; P[o + j] += q * h; }
        this._length(i); if (c.caps.length) this._collide(c, ci, k, i, cp);
      }
      for (const [a, b, d0, lv] of this.links) if (lv === k) { const x = a * 3, y = b * 3; let dx = P[y] - P[x], dy = P[y + 1] - P[x + 1], dz = P[y + 2] - P[x + 2]; const d = Math.hypot(dx, dy, dz) || 1e-6, e = d > d0 ? (d - d0) * .4 : (d - d0) * .22, m = e / d; dx *= m; dy *= m; dz *= m; P[x] += dx; P[x + 1] += dy; P[x + 2] += dz; P[y] -= dx; P[y + 1] -= dy; P[y + 2] -= dz; }
      for (let ci = 0; ci < N; ci++) {
        const c = this.chains[ci]; if (k >= c.n) continue; const i = c.at + k, o = i * 3; this._length(i);
        // orientation: the carried orientation, swung so that its axis meets the mass; swing is limited to a cone
        if (k) qcopy(t, 0, this.wq, (i - 1) * 4); else qnlerp(t, 0, this.rootQ, ci * 4, this.rootQ, (N + ci) * 4, f); qmul(t, 4, t, 0, this.q0, i * 4); qrot(v, 0, t, 4, this.dir, o); const L = this.len[i]; let x = (P[o] - Hd[o]) / L, y = (P[o + 1] - Hd[o + 1]) / L, z = (P[o + 2] - Hd[o + 2]) / L; const co = x * v[0] + y * v[1] + z * v[2];
        if (co < c.cos) { let ax = x - co * v[0], ay = y - co * v[1], az = z - co * v[2]; const l = Math.hypot(ax, ay, az) || 1, s = Math.sin(c.lim); x = v[0] * c.cos + ax / l * s; y = v[1] * c.cos + ay / l * s; z = v[2] * c.cos + az / l * s; P[o] = Hd[o] + x * L; P[o + 1] = Hd[o + 1] + y * L; P[o + 2] = Hd[o + 2] + z * L; }
        qfromto(t, 8, v[0], v[1], v[2], x, y, z); qmul(this.wq, i * 4, t, 8, t, 4); qnorm(this.wq, i * 4); for (let j = 0; j < 3; j++) { const q = clamp((P[o + j] - old[o + j]) / h, -7, 7); V[o + j] = q; const m = Math.abs(q); if (m > this.max) this.max = m; }
      }
    }
  }
  _length(i) { const o = i * 3, P = this.p, Hd = this.head; let x = P[o] - Hd[o], y = P[o + 1] - Hd[o + 1], z = P[o + 2] - Hd[o + 2]; const l = Math.hypot(x, y, z); if (!(l > 1e-7)) { P[o] = this.goal[o]; P[o + 1] = this.goal[o + 1]; P[o + 2] = this.goal[o + 2]; return; } const k = this.len[i] / l; P[o] = Hd[o] + x * k; P[o + 1] = Hd[o + 1] + y * k; P[o + 2] = Hd[o + 2] + z * k; }
  _collide(c, ci, k, i, cp) {
    const o = i * 3, P = this.p, Hd = this.head, m = c.caps.length, R = this.rr[ci]; for (let j = 0; j < m; j++) { const a = c.caps[j] * 6, r = R[k * m + j]; if (r <= 0) continue; const [d, s] = seg(P, o, cp, a, a + 3); if (d < r && d > 1e-6) { const q = a, cx = cp[q] + (cp[q + 3] - cp[q]) * s, cy = cp[q + 1] + (cp[q + 4] - cp[q + 1]) * s, cz = cp[q + 2] + (cp[q + 5] - cp[q + 2]) * s, e = (r - d) / d; P[o] += (P[o] - cx) * e; P[o + 1] += (P[o + 1] - cy) * e; P[o + 2] += (P[o + 2] - cz) * e; }
      if (this.len[i] > .07) { v[9] = (P[o] + Hd[o]) * .5; v[10] = (P[o + 1] + Hd[o + 1]) * .5; v[11] = (P[o + 2] + Hd[o + 2]) * .5; const rm = Math.min(r, k ? R[(k - 1) * m + j] : r) * .94, [e, u] = seg(v, 9, cp, a, a + 3); if (e < rm && e > 1e-6) { const cx = cp[a] + (cp[a + 3] - cp[a]) * u, cy = cp[a + 1] + (cp[a + 4] - cp[a + 1]) * u, cz = cp[a + 2] + (cp[a + 5] - cp[a + 2]) * u, g = 1.6 * (rm - e) / e; P[o] += (v[9] - cx) * g; P[o + 1] += (v[10] - cy) * g; P[o + 2] += (v[11] - cz) * g; } } }
  }
  /** simulated world rotations → local rotations of the bones */
  _write(pose) { for (const c of this.chains) for (let k = 0; k < c.n; k++) { const i = c.at + k, b = c.bones[k].quaternion; if (k) qimul(t, 0, this.wq, (i - 1) * 4, this.wq, i * 4); else qimul(t, 0, pose.wq, c.root * 4, this.wq, i * 4); qnorm(t, 0); b._x = t[0]; b._y = t[1]; b._z = t[2]; b._w = t[3]; } }
  reset() { this.first = true; }
}
const SEG = [0, 0];
/** distance of point p[pi] to the segment s[a]–s[b], and the position along it (0…1); returns a shared array */
function seg(p, pi, s, a, b) { const ax = s[a], ay = s[a + 1], az = s[a + 2], dx = s[b] - ax, dy = s[b + 1] - ay, dz = s[b + 2] - az, px = p[pi] - ax, py = p[pi + 1] - ay, pz = p[pi + 2] - az, l = dx * dx + dy * dy + dz * dz, k = l > 1e-12 ? sat((px * dx + py * dy + pz * dz) / l) : 0; SEG[0] = Math.hypot(px - dx * k, py - dy * k, pz - dz * k); SEG[1] = k; return SEG; }
