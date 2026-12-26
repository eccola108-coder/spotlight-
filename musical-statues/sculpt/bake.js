/* node sculpt/bake.js [names…]  →  out/<name>.bin : positions, normals, colours + soft shadows, bones */
import fs from 'node:fs';
import { CAST, THINGS } from './cast.js';
import { BONES, at } from '../src/rig.js';
const names = process.argv.slice(2), dir = new URL('../out/', import.meta.url).pathname; fs.mkdirSync(dir, { recursive: true });
const oct = n => { const s = Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]); let x = n[0] / s, y = n[1] / s; if (n[2] < 0) { const a = (1 - Math.abs(y)) * (x < 0 ? -1 : 1), b = (1 - Math.abs(x)) * (y < 0 ? -1 : 1); x = a; y = b; } return [Math.round(x * 127), Math.round(y * 127)]; };
export function bake(f) {
  const t0 = Date.now(), ms = f.parts.filter(p => !p.ghost).map(p => p.mesh()).filter(Boolean), nv = ms.reduce((s, m) => s + m.pos.length / 3, 0), ni = ms.reduce((s, m) => s + m.idx.length, 0);
  const pos = new Float32Array(nv * 3), nrm = new Int8Array(nv * 2), col = new Uint8Array(nv * 4), uv = new Float32Array(nv * 2), mat = new Uint8Array(nv * 2), si = new Uint8Array(nv * 4), sw = new Uint8Array(nv * 4), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, q = 0; const rep = [];
  const occ = f.parts.filter(p => !p.noAO); /* a ghost part only throws its soft shadow (another face is worn there) */
  /* the soft shadow is baked in the pose of the picture, so a hand that later moves away must leave no shadow on the face (and the face none on the hand) */
  const HEAD = /^(face|teeth|tongue|eye|lids|lash|brows|hair|shades|band)/, loose = f.loose || [], LID = /^(lids|lash|eye)/, free = p => /^(lids|lash)/.test(p.name) ? [p] : /^(face|eye|crease)/.test(p.name) ? occ.filter(o => !loose.includes(o.name) && !LID.test(o.name)) : loose.includes(p.name) ? occ.filter(o => !HEAD.test(o.name)) : occ.filter(o => !loose.includes(o.name));
  for (const m of ms) { const n = m.pos.length / 3, p = m.part, occP = free(p); rep.push(p.name + ':' + (m.idx.length / 3 | 0) + '/' + (m.raw | 0));
    for (let i = 0; i < n; i++) { const P = m.pos.slice(i * 3, i * 3 + 3), N = m.nrm.slice(i * 3, i * 3 + 3); let ao = 0, w = 1, W = 0; for (const h of [.012, .03, .06, .11]) { const x = P[0] + N[0] * h, y = P[1] + N[1] * h, z = P[2] + N[2] * h; let d = h; for (const o of occP) { const e = o.d(x, y, z); if (e < d) d = e; } if (f.floor !== false && p.noFloor !== true) d = Math.min(d, y + .001); ao += w * Math.max(0, h - Math.max(d, 0)) / h; W += w; w *= .78; } ao = Math.max(p.aoMin || 0, Math.pow(1 - Math.min(1, ao / W), 1.15));
      pos.set(P, (v + i) * 3); nrm.set(oct(N), (v + i) * 2); for (let k = 0; k < 3; k++) col[(v + i) * 4 + k] = Math.round(Math.max(0, Math.min(1, m.col[i * 3 + k])) * 255); col[(v + i) * 4 + 3] = Math.round(ao * 255); uv.set([m.uv[i * 2], m.uv[i * 2 + 1]], (v + i) * 2); mat[(v + i) * 2] = p.mat; mat[(v + i) * 2 + 1] = p.pat;
      let rest = 255; m.w[i].forEach(([b, wt], k) => { si[(v + i) * 4 + k] = b; const u = k === m.w[i].length - 1 ? rest : Math.min(rest, Math.round(wt * 255)); sw[(v + i) * 4 + k] = u; rest -= u; }); }
    for (let i = 0; i < m.idx.length; i++) idx[q + i] = m.idx[i] + v; v += n; q += m.idx.length; }
  const inv = new Float32Array(BONES.length * 16); BONES.forEach((b, i) => inv.set(f.inv[b], i * 16));
  console.log(f.name, nv + 'v', ni / 3 + 't', ((Date.now() - t0) / 1000).toFixed(1) + 's', rep.join(' '));
  return { name: f.name, nv, ni, arrays: f.name in THINGS ? { pos, uv, idx, nrm, col, mat } : { pos, uv, inv, idx, nrm, col, mat, si, sw } };
}
export function save(b, file) { const head = { name: b.name, nv: b.nv, ni: b.ni, a: {} }, bufs = []; let o = 0; for (const [k, a] of Object.entries(b.arrays)) { const u = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - u.length % 4) % 4; head.a[k] = [a.constructor.name, o, a.length]; bufs.push(u, Buffer.alloc(pad)); o += u.length + pad; } const h = Buffer.from(JSON.stringify(head)), hp = (4 - h.length % 4) % 4, l = Buffer.alloc(4); l.writeUInt32LE(h.length + hp); fs.writeFileSync(file, Buffer.concat([l, h, Buffer.alloc(hp, 32), ...bufs])); }
if (process.argv[1].endsWith('bake.js')) for (const n of names.length ? names : [...Object.keys(CAST), ...Object.keys(THINGS)]) save(bake((CAST[n] || THINGS[n])()), dir + n + '.bin');
