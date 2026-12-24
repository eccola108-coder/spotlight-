/* Small files: numbers are stored as differences between neighbours, byte by byte, so they squeeze well. */
const zz = d => (d << 1) ^ (d >> 31), uz = v => (v >>> 1) ^ -(v & 1);
const SIZE = { nrm: 2, col: 4, mat: 2, si: 4, sw: 4 };
export function pack(m, z) {
  const N = m.nv, I = m.ni, idx = m.idx, parts = [], q = {}; const put = u => parts.push(u);
  for (const [k, n] of [['pos', 3], ['uv', 2]]) { const a = m[k], lo = Array(n).fill(1e9), hi = Array(n).fill(-1e9); for (let i = 0; i < N * n; i++) { lo[i % n] = Math.min(lo[i % n], a[i]); hi[i % n] = Math.max(hi[i % n], a[i]); } const Q = k === 'pos' ? 16383 : 4095; q[k] = [lo, hi.map((h, i) => (h - lo[i]) / Q || 1e-9)]; for (let c = 0; c < n; c++) { const L = new Uint8Array(N), H = new Uint8Array(N); let p = 0; for (let i = 0; i < N; i++) { const v = Math.round((a[i * n + c] - lo[c]) / q[k][1][c]), d = zz(v - p); p = v; L[i] = d; H[i] = d >> 8; } put(L); put(H); } }
  for (const [k, n] of Object.entries(SIZE)) if (m[k]) for (let c = 0; c < n; c++) { const L = new Uint8Array(N); let p = 0; for (let i = 0; i < N; i++) { const v = m[k][i * n + c]; L[i] = v - p; p = v; } put(L); }
  { const L = new Uint8Array(I), H = new Uint8Array(I); let top = 0; for (let i = 0; i < I; i++) { const d = top - idx[i]; if (d < 0 || d > 65535) throw Error('order'); if (d === 0) top++; L[i] = d; H[i] = d >> 8; } put(L); put(H); }
  const head = new TextEncoder().encode(JSON.stringify({ nv: N, ni: I, q, k: Object.keys(SIZE).filter(k => m[k]), inv: m.inv ? [...m.inv].map(v => +v.toFixed(5)) : 0 })), n = parts.reduce((s, p) => s + p.length, 4 + head.length), o = new Uint8Array(n); new DataView(o.buffer).setUint32(0, head.length, true); o.set(head, 4); let at = 4 + head.length; for (const p of parts) { o.set(p, at); at += p.length; } return z(o);
}
export function unpack(u) {
  const n = new DataView(u.buffer, u.byteOffset).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + n))), N = h.nv, I = h.ni, o = { nv: N, ni: I }; let at = 4 + n; const get = l => u.subarray(at, at += l);
  for (const [k, c] of [['pos', 3], ['uv', 2]]) { const a = o[k] = new Float32Array(N * c), [lo, st] = h.q[k]; for (let j = 0; j < c; j++) { const L = get(N), H = get(N); let p = 0; for (let i = 0; i < N; i++) { p += uz(L[i] | H[i] << 8); a[i * c + j] = lo[j] + p * st[j]; } } }
  for (const k of h.k) { const c = SIZE[k], a = o[k] = k === 'nrm' ? new Int8Array(N * c) : new Uint8Array(N * c); for (let j = 0; j < c; j++) { const L = get(N); let p = 0; for (let i = 0; i < N; i++) { p = p + L[i] & 255; a[i * c + j] = p; } } }
  { const L = get(I), H = get(I), a = o.idx = N > 65535 ? new Uint32Array(I) : new Uint16Array(I); let top = 0; for (let i = 0; i < I; i++) { const d = L[i] | H[i] << 8; a[i] = top - d; if (d === 0) top++; } } if (h.inv) o.inv = new Float32Array(h.inv); return o;
}
