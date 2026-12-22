/* textures.js — small look-up and detail textures, all computed in code at start-up (nothing is downloaded). */
import * as T from 'three';

const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function rng(seed = 1) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------------------------------------------------------------- skin: how light spreads under the surface
   x = N·L (−1…1), y = curvature (0 = flat … 1 = 4 mm radius). Diffusion profile of real skin as a sum of Gaussians (widths in mm² , rgb weights). */
const PROFILE = [[.0064, .233, .455, .649], [.0484, .1, .336, .344], [.187, .118, .198, 0], [.567, .113, .007, .007], [1.99, .358, .004, 0], [7.41, .078, 0, 0]];
export const CURV_MAX = .25;                                                  // 1/mm at y = 1
export function skinLUT(w = 96, h = 32) {
  const data = new Uint16Array(w * h * 4), H = T.DataUtils.toHalfFloat, S = 90;
  for (let y = 0; y < h; y++) {
    const r = 1 / Math.max(1e-3, CURV_MAX * Math.pow((y + .5) / h, 1.6)), span = Math.min(Math.PI, 9 / r), wt = [], sum = [0, 0, 0];   // radius in mm; the profile is over after ~9 mm
    for (let i = 0; i <= S; i++) { const a = -span + 2 * span * i / S, d = 2 * r * Math.sin(Math.abs(a) * .5), p = [0, 0, 0]; for (const [v, R, G, B] of PROFILE) { const g = Math.exp(-d * d / (2 * v)) / (2 * Math.PI * v); p[0] += R * g; p[1] += G * g; p[2] += B * g; } wt.push([a, p]); for (let k = 0; k < 3; k++) sum[k] += p[k]; }
    for (let x = 0; x < w; x++) { const th = Math.acos(Math.min(1, Math.max(-1, (x + .5) / w * 2 - 1))), o = [0, 0, 0]; for (const [a, p] of wt) { const c = Math.max(0, Math.cos(th + a)); if (c) for (let k = 0; k < 3; k++) o[k] += c * p[k]; } const i = (y * w + x) * 4; for (let k = 0; k < 3; k++) data[i + k] = H(o[k] / sum[k]); data[i + 3] = H(1); }
  }
  const t = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.generateMipmaps = false; t.needsUpdate = true; return t;
}

/* ---------------------------------------------------------------- tiling detail maps: rg = normal, b = cavity (1 = open), a = fibre/colour variation */
const N = 256;
function pack(height, strength, extra) {
  const d = new Uint8Array(N * N * 4), at = (x, y) => height[((y + N) % N) * N + (x + N) % N]; let lo = 1e9, hi = -1e9; for (const v of height) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const gx = (at(x + 1, y) - at(x - 1, y)) * strength, gy = (at(x, y + 1) - at(x, y - 1)) * strength, l = 1 / Math.hypot(gx, gy, 1), i = (y * N + x) * 4;
    d[i] = 127.5 - gx * l * 127.5; d[i + 1] = 127.5 - gy * l * 127.5; d[i + 2] = 255 * (at(x, y) - lo) / (hi - lo + 1e-9); d[i + 3] = 255 * Math.min(1, Math.max(0, extra ? extra[y * N + x] : .5));
  }
  return tex(d);
}
function tex(d, n = N) { const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
/** periodic value noise, several octaves */
export function tileNoise(n, cells, oct, seed) {
  const o = new Float32Array(n * n), r = rng(seed); let amp = 1, tot = 0;
  for (let k = 0; k < oct; k++, cells *= 2, amp *= .5) {
    const g = Float32Array.from({ length: cells * cells }, r); tot += amp;
    for (let y = 0; y < n; y++) { const fy = y / n * cells, iy = fy | 0, ty = fy - iy, sy = ty * ty * (3 - 2 * ty); for (let x = 0; x < n; x++) { const fx = x / n * cells, ix = fx | 0, tx = fx - ix, sx = tx * tx * (3 - 2 * tx), a = g[iy * cells + ix], b = g[iy * cells + (ix + 1) % cells], c = g[((iy + 1) % cells) * cells + ix], e = g[((iy + 1) % cells) * cells + (ix + 1) % cells]; o[y * n + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + e) * sx * sy); } }
  }
  for (let i = 0; i < o.length; i++) o[i] /= tot; return o;
}
const DETAIL = {
  /** plain weave with uneven yarns: cotton, linen, chino (twill = shifted) */
  weave(twill = 0) {
    const h = new Float32Array(N * N), e = new Float32Array(N * N), T1 = 32, r = rng(5), wa = Array.from({ length: T1 }, () => .75 + .5 * r()), wb = Array.from({ length: T1 }, () => .75 + .5 * r()), f = tileNoise(N, 64, 2, 9);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N * T1, v = y / N * T1, i = u | 0, j = v | 0, fu = u - i - .5, fv = v - j - .5, over = twill ? ((i + j) % 4) < 2 : (i + j) % 2 === 0;
      const warp = Math.sqrt(Math.max(0, 1 - Math.pow(fu * 2 / Math.min(1, wa[i]), 2))) * (over ? 1 : .35) * (.8 + .2 * Math.cos(fv * Math.PI)), weft = Math.sqrt(Math.max(0, 1 - Math.pow(fv * 2 / Math.min(1, wb[j]), 2))) * (over ? .35 : 1) * (.8 + .2 * Math.cos(fu * Math.PI));
      h[y * N + x] = Math.max(warp, weft) + .12 * f[y * N + x]; e[y * N + x] = .5 + .5 * ((over ? wa[i] : wb[j]) - 1) + .35 * (f[y * N + x] - .5);
    } return pack(h, 1.5, e);
  },
  /** knitted stitches: columns of little V-shaped loops */
  knit() {
    const h = new Float32Array(N * N), e = new Float32Array(N * N), C = 8, R = 10, f = tileNoise(N, 32, 3, 3);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N * C, v = y / N * R, i = Math.floor(u), fu = u - i, side = fu < .5 ? 0 : 1, a = side ? 1 - fu : fu; const q = v + (a - .25) * 1.9, fq = q - Math.floor(q) - .5, dx = (a - .25) / .25;
      const body = Math.sqrt(Math.max(0, 1 - dx * dx)) * Math.pow(Math.max(0, Math.cos(fq * Math.PI)), .55), fib = .5 + .5 * Math.sin((q * 2 + a * 9) * Math.PI * 2 * 1.5);
      h[y * N + x] = body + .10 * fib * body + .16 * f[y * N + x]; e[y * N + x] = .3 + .45 * body + .35 * (f[y * N + x] - .5);
    } return pack(h, 3.4, e);
  },
  /** velvet pile: soft lying fibres in patches */
  pile() { const a = tileNoise(N, 64, 2, 21), b = tileNoise(N, 6, 3, 22), h = new Float32Array(N * N); for (let i = 0; i < h.length; i++) h[i] = a[i] * .5 + b[i] * .8; return pack(h, 1.3, b); },
  /** satin: long fine floats */
  satin() { const h = new Float32Array(N * N), n = tileNoise(N, 8, 3, 31), L = 128, r = rng(3), g = Array.from({ length: L }, () => r()); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (x / N * L) | 0; h[y * N + x] = g[i] * .5 + .25 * Math.sin((y / N * 16 + g[i] * 5) * Math.PI * 2) + n[y * N + x] * 1.2; } return pack(h, .55, n); },
  /** leather grain */
  leather() {
    const r = rng(7), C = 26, pts = Array.from({ length: C * C }, (_, i) => [(i % C + r()) / C, (((i / C) | 0) + r()) / C]), h = new Float32Array(N * N), f = tileNoise(N, 16, 3, 8);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, cx = (u * C) | 0, cy = (v * C) | 0; let a = 9, b = 9; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const p = pts[((cy + j + C) % C) * C + (cx + i + C) % C]; let dx = Math.abs(p[0] - u), dy = Math.abs(p[1] - v); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const d = Math.hypot(dx, dy) * C; if (d < a) { b = a; a = d; } else if (d < b) b = d; } h[y * N + x] = smooth(0, .35, b - a) + .3 * f[y * N + x]; } return pack(h, 1.8, f);
  },
  /** skin pores and fine lines (used when a character has no own detail map) */
  skin() {
    const r = rng(17), h = new Float32Array(N * N).fill(1), f = tileNoise(N, 24, 3, 18); for (let i = 0; i < 900; i++) { const cx = r() * N, cy = r() * N, s = 1.6 + r() * 1.6, d = .5 + .5 * r(); for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) h[((cy + y + N) | 0) % N * N + ((cx + x + N) | 0) % N] -= d * Math.exp(-(x * x + y * y) / (s * s)); }
    for (let i = 0; i < h.length; i++) h[i] += f[i] * .9; return pack(h, .9, f);
  },
};
const made = new Map();
export function detail(kind) {
  const key = { cotton: 'weave', linen: 'weave', chino: 'twill', denim: 'twill', wool: 'knit', velvet: 'pile' }[kind] || kind;
  if (!made.has(key)) made.set(key, key === 'twill' ? DETAIL.weave(1) : (DETAIL[key] || DETAIL.weave)()); return made.get(key);
}
/** physical size of one detail tile in metres */
export const DETAIL_SIZE = { weave: .022, twill: .02, knit: .034, pile: .06, satin: .03, leather: .035, skin: .028 };
export const detailSize = kind => DETAIL_SIZE[{ cotton: 'weave', linen: 'weave', chino: 'twill', denim: 'twill', wool: 'knit', velvet: 'pile' }[kind] || kind] || .022;

/** rgba tiling noise: r coarse, g middle, b fine, a random per texel */
let noiseTex; export function noise() {
  if (noiseTex) return noiseTex; const n = 128, a = tileNoise(n, 4, 4, 41), b = tileNoise(n, 8, 4, 42), c = tileNoise(n, 24, 2, 43), r = rng(44), d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = b[i] * 255; d[i * 4 + 2] = c[i] * 255; d[i * 4 + 3] = r() * 255; } return noiseTex = tex(d, n);
}
export const white = (() => { const t = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; })();
export function disposeTextures() { made.forEach(t => t.dispose()); made.clear(); noiseTex?.dispose(); noiseTex = null; }
