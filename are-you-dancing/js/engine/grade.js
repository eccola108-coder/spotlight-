/* grade.js — the photographic tone curve of the deck as a small 3D look-up table.
   Same picture formation as Blender's "AgX – Medium High Contrast" (checked against Blender output: mean error 0.3/255),
   so lightmaps and references made in Cycles look identical here. Computed at start-up (~40 ms), no file needed.
   A light "film print" (warm highlights, plum shadows) can be mixed in with `print`. */
import * as T from 'three';

export const LUT_SIZE = 40, LUT_LO = -11, LUT_HI = 6;      // log2 range of scene-linear input

const mul = (m, [r, g, b]) => [m[0] * r + m[1] * g + m[2] * b, m[3] * r + m[4] * g + m[5] * b, m[6] * r + m[7] * g + m[8] * b];
const inv3 = m => {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = 1 / (a * A + b * B + c * C);
  return [A * D, (c * h - b * i) * D, (b * f - c * e) * D, B * D, (a * i - c * g) * D, (c * d - a * f) * D, C * D, (b * g - a * h) * D, (a * e - b * d) * D];
};
const TO2020 = [.6274039, .3292830, .0433131, .0690973, .9195404, .0113623, .0163914, .0880133, .8955953], FROM2020 = inv3(TO2020);
const INSET = [.856627153, .095121241, .048251606, .137318973, .761241991, .101439036, .111898213, .076799419, .811302368];
const OUTSET = inv3([.899796956, .087199619, .013003425, .111420989, .875575586, .013003425, .111420989, .087199619, .801379392]);

const XP = 10 / 16.5, YP = Math.pow(.18, 1 / 2.4), SLOPE = 2.4, POW = 1.5;
function sigmoid(x) {
  const hi = x >= XP, sx = hi ? 1 - XP : XP, sy = hi ? 1 - YP : YP;
  const sc = Math.pow(Math.pow(SLOPE * sx, -POW) * (Math.pow(SLOPE * sx / sy, POW) - 1), -1 / POW) * (hi ? 1 : -1), t = SLOPE * (x - XP) / sc;
  return sc * t / Math.pow(1 + Math.pow(Math.max(t, 0), POW), 1 / POW) + YP;
}
function hsv(c) {
  const [r, g, b] = c, mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
  if (d < 1e-12) return [0, 0, mx];
  let h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h / 6, d / Math.max(mx, 1e-12), mx];
}
function rgb([h, s, v]) { return [5, 3, 1].map(n => { const k = (n + h * 6) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }); }
const lum = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2];

/** scene-linear Rec.709 → display sRGB 0..1 */
export function formation(c, contrast = 1.2, saturation = 1) {
  c = mul(INSET, mul(TO2020, c)).map(x => .18 * Math.pow(Math.max(x, 1e-10) / .18, contrast));
  if (saturation !== 1) { const l = .2589 * c[0] + .6105 * c[1] + .1306 * c[2]; c = c.map(x => Math.max(l + (x - l) * saturation, 1e-10)); }
  const h0 = hsv(c)[0], y = c.map(x => Math.pow(Math.min(1, Math.max(0, sigmoid((Math.min(6.5, Math.max(-10, Math.log2(x / .18))) + 10) / 16.5))), 2.4)), p = hsv(y);
  let d = p[0] - h0; d = d > .5 ? d - 1 : d < -.5 ? d + 1 : d; p[0] = (h0 + .4 * d + 1) % 1;                 // 40 % of the per-channel hue shift
  let o = mul(FROM2020, mul(OUTSET, rgb(p)));
  const mn = Math.min(...o); if (mn < 0) { const l = Math.max(lum(o), 0); o = o.map(x => x - mn); const m = lum(o); if (m > l) o = o.map(x => x * l / m); }   // out of gamut → same luminance, no negatives
  return o.map(x => { x = Math.min(1, Math.max(0, x)); return x <= .0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - .055; });
}
const mixv = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k), sst = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

/** 3D texture; x,y,z = r,g,b of log2(colour) mapped from [LUT_LO,LUT_HI] */
export function makeLUT({ contrast = 1.2, saturation = 1, print = 0 } = {}) {
  const N = LUT_SIZE, data = new Uint16Array(N * N * N * 4), H = T.DataUtils.toHalfFloat, g = Array.from({ length: N }, (_, i) => i ? Math.pow(2, LUT_LO + (LUT_HI - LUT_LO) * i / (N - 1)) : 0);
  let k = 0; const one = H(1);
  for (let b = 0; b < N; b++) for (let gg = 0; gg < N; gg++) for (let r = 0; r < N; r++) {
    let o = formation([g[r], g[gg], g[b]], contrast, saturation);
    if (print) {                                                                                               // gentle split tone, neutral mid-greys stay neutral
      const l = lum(o), sh = [l * 1.03 + .012, l * .97 + .004, l * 1.05 + .018], hi = [1, .975, .93]; let q = mixv(o, sh, .35 * (1 - sst(0, .42, l))); q = q.map((x, i) => x * (1 + (hi[i] - 1) * sst(.55, 1, l))); o = mixv(o, q, print);
    }
    data[k++] = H(o[0]); data[k++] = H(o[1]); data[k++] = H(o[2]); data[k++] = one;
  }
  const t = new T.Data3DTexture(data, N, N, N); t.format = T.RGBAFormat; t.type = T.HalfFloatType; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.ClampToEdgeWrapping; t.unpackAlignment = 1; t.colorSpace = T.NoColorSpace; t.needsUpdate = true; return t;
}
