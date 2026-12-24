/* A part of a figure = clay of one material. It is built from shapes that hang on bones, then turned into a mesh. */
import { MeshoptSimplifier } from 'meshoptimizer';
import { BI, inv, at } from '../src/rig.js';
import { smin, smax, rgb } from './sdf.js';
await MeshoptSimplifier.ready;
const { min, max, abs, sqrt, exp, round, ceil, floor } = Math;

export class Part {
  constructor(fig, o) { Object.assign(this, { mat: 1, pat: 0, vox: .007, k: .018, tris: 2000, tau: .02, err: .02, ops: [], ds: [], col: '#ffffff', uvBone: null }, o); this.fig = fig; if (typeof this.col === 'string') { const c = rgb(this.col); this.col = () => c; } fig.parts.push(this); }
  op(t, bone, f, k = this.k, wb) { const m = bone ? this.fig.inv[bone] : null; if (bone && !m) throw Error('no bone ' + bone); this.ops.push({ t, m, f, k, b: BI[wb || bone] ?? 0 }); return this; }
  add(b, f, k, wb) { return this.op(0, b, f, k, wb); } sub(b, f, k) { return this.op(1, b, f, k); } int(b, f, k) { return this.op(2, b, f, k); }
  disp(f) { this.ds.push(f); return this; }
  d(x, y, z) { let d = 9; for (const o of this.ops) { const m = o.m; let v; if (m) v = o.f(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]); else v = o.f(x, y, z); d = o.t === 0 ? smin(d, v, o.k) : o.t === 1 ? smax(d, -v, o.k) : smax(d, v, o.k); } if (d < .05) for (const f of this.ds) d += f(x, y, z, d); return d; }
  weights(x, y, z) { const w = new Map(); let lo = 9; const L = []; for (const o of this.ops) if (o.t === 0) { const m = o.m, v = m ? o.f(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]) : o.f(x, y, z); lo = min(lo, v); L.push([o.b, v]); } for (const [b, v] of L) w.set(b, max(w.get(b) || 0, exp(-(v - lo) / this.tau))); const a = [...w].sort((p, q) => q[1] - p[1]).slice(0, 4), s = a.reduce((t, e) => t + e[1], 0); return a.map(e => [e[0], e[1] / s]); }
  mesh() {
    const h = this.vox, B = 8, R = this.fig.box || [-1.1, -.05, -1.1, 1.1, 2.4, 1.1], cs = h * B, keep = [], n = [0, 1, 2].map(i => ceil((R[i + 3] - R[i]) / cs)); let lo = [1e9, 1e9, 1e9], hi = [-1, -1, -1];
    /* find the blocks with a surface: first every 4th block, then closer */
    const c4 = cs * 4, T = [0, 1, 2].map(i => ceil(n[i] / 4));
    for (let k = 0; k < T[2]; k++) for (let j = 0; j < T[1]; j++) for (let i = 0; i < T[0]; i++) { if (abs(this.d(R[0] + (i + .5) * c4, R[1] + (j + .5) * c4, R[2] + (k + .5) * c4)) > c4 * 1.25 + .03) continue; for (let c = 0; c < 64; c++) { const a = i * 4 + (c & 3), b = j * 4 + ((c >> 2) & 3), e = k * 4 + (c >> 4), v = this.d(R[0] + (a + .5) * cs, R[1] + (b + .5) * cs, R[2] + (e + .5) * cs); if (abs(v) < cs * 1.25 + .012) { keep.push([a, b, e]); lo = [min(lo[0], a), min(lo[1], b), min(lo[2], e)]; hi = [max(hi[0], a), max(hi[1], b), max(hi[2], e)]; } } }
    if (!keep.length) { console.warn('empty part', this.fig.name, this.name); return null; }
    const N = [0, 1, 2].map(i => (hi[i] - lo[i] + 1) * B + 1), O = [0, 1, 2].map(i => R[i] + lo[i] * cs), V = new Float32Array(N[0] * N[1] * N[2]).fill(NaN), sx = 1, sy = N[0], sz = N[0] * N[1];
    for (const [a, b, e] of keep) { const i0 = (a - lo[0]) * B, j0 = (b - lo[1]) * B, k0 = (e - lo[2]) * B; for (let k = k0; k <= k0 + B; k++) for (let j = j0; j <= j0 + B; j++) for (let i = i0; i <= i0 + B; i++) { const q = i + j * sy + k * sz; if (V[q] !== V[q]) V[q] = this.d(O[0] + i * h, O[1] + j * h, O[2] + k * h); } }
    const id = new Int32Array(V.length).fill(-1), P = [], idx = [];
    for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) { const q = i + j * sy + k * sz; let m = 0, bad = false; const c = []; for (let e = 0; e < 8; e++) { const v = V[q + (e & 1) + ((e >> 1) & 1) * sy + (e >> 2) * sz]; if (v !== v) { bad = true; break; } c.push(v); if (v < 0) m |= 1 << e; } if (bad || m === 0 || m === 255) continue; let x = 0, y = 0, z = 0, s = 0; for (let e = 0; e < 8; e++) for (const ax of [1, 2, 4]) { if (e & ax) continue; const f = e | ax; if ((c[e] < 0) === (c[f] < 0)) continue; const t = c[e] / (c[e] - c[f]); x += (e & 1) + (ax === 1 ? t : 0); y += ((e >> 1) & 1) + (ax === 2 ? t : 0); z += (e >> 2) + (ax === 4 ? t : 0); s++; } id[q] = P.length / 3; P.push(O[0] + (i + x / s) * h, O[1] + (j + y / s) * h, O[2] + (k + z / s) * h); }
    const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (f) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
    for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) { const q = i + j * sy + k * sz, v = V[q]; if (v !== v) continue; const s = v < 0; let w = V[q + 1]; if (w === w && (w < 0) !== s) quad(id[q - sy - sz], id[q - sz], id[q], id[q - sy], s); w = V[q + sy]; if (w === w && (w < 0) !== s) quad(id[q - sx - sz], id[q - sx], id[q], id[q - sz], s); w = V[q + sz]; if (w === w && (w < 0) !== s) quad(id[q - sx - sy], id[q - sy], id[q], id[q - sx], s); }
    let pos = new Float32Array(P); const G = (x, y, z, e) => [this.d(x + e, y, z) - this.d(x - e, y, z), this.d(x, y + e, z) - this.d(x, y - e, z), this.d(x, y, z + e) - this.d(x, y, z - e)].map(v => v / (2 * e));
    for (let it = 0; it < 2; it++) for (let i = 0; i < pos.length; i += 3) { const x = pos[i], y = pos[i + 1], z = pos[i + 2], d = this.d(x, y, z), g = G(x, y, z, h * .4), l = g[0] * g[0] + g[1] * g[1] + g[2] * g[2]; if (l < .05) continue; const s = max(-h * .6, min(h * .6, d / l * .8)); pos[i] -= g[0] * s; pos[i + 1] -= g[1] * s; pos[i + 2] -= g[2] * s; }
    let ix = new Uint32Array(idx); const target = Math.round(this.tris * (this.keep ?? .72)) * 3;
    const colr = new Float32Array(pos.length); for (let i = 0; i < pos.length; i += 3) { const c = this.colour(pos[i], pos[i + 1], pos[i + 2]); colr.set(c, i); }
    if (ix.length > target) { const [r] = MeshoptSimplifier.simplifyWithAttributes(ix, pos, 3, colr, 3, [this.cw ?? .6, this.cw ?? .6, this.cw ?? .6], null, target, this.err, []); ix = r; }
    const map = new Map(), out = [], ti = new Uint32Array(ix.length); ix.forEach((v, i) => { let n = map.get(v); if (n === undefined) { n = out.length / 3; map.set(v, n); out.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); } ti[i] = n; });
    const nv = out.length / 3, nrm = new Float32Array(nv * 3), col = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), w = [], ub = this.uvBone && this.fig.inv[this.uvBone];
    for (let i = 0; i < nv; i++) { const x = out[i * 3], y = out[i * 3 + 1], z = out[i * 3 + 2], g = G(x, y, z, h * (this.soft || .8)), l = sqrt(g[0] * g[0] + g[1] * g[1] + g[2] * g[2]) || 1; nrm.set([g[0] / l, g[1] / l, g[2] / l], i * 3); col.set(this.colour(x, y, z), i * 3); { let W = this.weights(x, y, z); if (this.wmix) { const [b, k] = this.wmix(x, y, z); if (k > .004) { W = W.map(e => [e[0], e[1] * (1 - k)]).filter(e => e[1] > .004).slice(0, 3); W.push([BI[b], k]); } } w.push(W); } const q = ub ? at(ub, [x, y, z]) : [x, y, z]; uv.set(this.uv ? this.uv(q) : [q[0], q[1]], i * 2); }
    return { part: this, pos: out, nrm, col, uv, w, idx: ti, raw: idx.length / 3 };
  }
  colour(x, y, z) { return this.col(x, y, z); }
}
