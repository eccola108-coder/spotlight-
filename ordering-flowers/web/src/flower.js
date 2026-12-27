// Reads a flower GLB (pack_flower.py + squeeze.mjs) and its soft-light file, returns ready blooms.
import * as THREE from 'three';
import { Bloom } from './petals.js';

export function readLight(buf) {
  const n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), { S, P, LV, LU, K } = h; let o = 4 + n;
  const f = c => { const a = new Float32Array(buf.slice(o, o + c * 4)); o += c * 4; return a; }, basis = f(K * 36), mean = f(36), m = S * P * 2 * LV * LU;
  const coef = new Int8Array(buf, o, m * K); o += m * K; return { ...h, basis, mean, coef, vis: new Uint8Array(buf, o, m) };
}

/** all petal nets of a gltf scene: {petals: {net, patches}, sepals: {...}} */
export function readNets(scene) {
  const out = {}, find = n => { let r = null; scene.traverse(o => { if (o.name === n) r = o; }); return r; };
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    const info = o.userData.net; if (!info) return;
    const I = JSON.parse(info), g = o.geometry, base = g.attributes.position, n = base.count, data = new Float32Array(I.S * n * 3), e = o.matrixWorld.elements, sx = e[0], sy = e[5], sz = e[10], T = [e[12], e[13], e[14]];
    if (n !== I.P * I.NV * I.NU) throw new Error('net size ' + n);
    for (let s = 0; s < I.S; s++) { const M = s && g.morphAttributes.position[s - 1]; for (let i = 0; i < n; i++) {
      data[(s * n + i) * 3] = (base.getX(i) + (M ? M.getX(i) : 0)) * sx + T[0]; data[(s * n + i) * 3 + 1] = (base.getY(i) + (M ? M.getY(i) : 0)) * sy + T[1]; data[(s * n + i) * 3 + 2] = (base.getZ(i) + (M ? M.getZ(i) : 0)) * sz + T[2]; } }
    const patches = []; for (const k of new Set(I.variant)) {
      const p = find(`${o.name}_patch${k}`).geometry, a = p.attributes, G = new THREE.BufferGeometry();
      G.setIndex(p.index); G.setAttribute('position', a.position); G.setAttribute('normal', a.position); G.setAttribute('uv', a.uv); G.setAttribute('aDom', a._dom); G.setAttribute('aLit', a._lit); G.setAttribute('aH', a._h); patches[k] = G;
    }
    out[o.name] = { net: { ...I, data, tone: new Float32Array(I.tone), variant: I.variant }, patches };
  });
  return out;
}

export const makeBloom = (light, part, tr, material, rects) => new Bloom(light, part.net, tr, part.patches, material, rects);
