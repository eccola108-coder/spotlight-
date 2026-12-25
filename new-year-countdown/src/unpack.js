/* Reads the packed models of models/pack.py, and small helpers for all scenes. */
import { DataTexture, RGBAFormat, UnsignedByteType, RepeatWrapping, LinearMipmapLinearFilter, LinearFilter } from 'three';
import { inflateSync } from 'fflate';

export function unpack(zip) {
  const raw = inflateSync(zip), n = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n))), base = 4 + n;
  const T = { u8: Uint8Array, i8: Int8Array, u16: Uint16Array, i16: Int16Array, u32: Uint32Array }, B = { u8: 1, i8: 1, u16: 2, i16: 2, u32: 3 };
  return { head, get(name, pad = 0) {
    const [t, c, k, o] = head.a[name], b = B[t], w = pad || k, out = new T[t](c * w); let p = base + o;
    for (let j = 0; j < k; j++) {
      let a = 0;
      for (let i = 0, q = j; i < c; i++, q += w) { let z = raw[p + i]; if (b > 1) z |= raw[p + c + i] << 8; if (b > 2) z |= raw[p + 2 * c + i] << 16; a = (a + ((z >>> 1) ^ -(z & 1))) & 0xffffff; out[q] = a; }
      p += c * b;
    }
    return out;
  } };
}
export const rnd = (n, k = 4) => { let s = 7; const a = new Float32Array(n * k); for (let i = 0; i < a.length; i++) { s = (s * 16807) % 2147483647; a[i] = s / 2147483647; } return a; };
export function furTexture() {                                                                      // tops of short hairs, seamless
  const n = 256, d = new Uint8Array(n * n * 4), g = 40, c = n / g, r = rnd(g * g);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let best = 0, tint = .5; const gx = Math.floor(x / c), gy = Math.floor(y / c); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = ((gx + i + g) % g + ((gy + j + g) % g) * g) * 4, cx = (gx + i + .15 + .7 * r[q]) * c, cy = (gy + j + .15 + .7 * r[q + 1]) * c, e = Math.hypot(x - cx, y - cy) / (c * .78), h = (.62 + .38 * r[q + 2]) * Math.sqrt(Math.max(0, 1 - e * e)); if (h > best) { best = h; tint = r[q + 3]; } } const o = (y * n + x) * 4; d[o] = best * 255; d[o + 1] = tint * 255; d[o + 3] = 255; }
  const t = new DataTexture(d, n, n, RGBAFormat, UnsignedByteType); t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
