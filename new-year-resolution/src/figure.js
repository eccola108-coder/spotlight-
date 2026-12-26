import * as THREE from 'three';
import { BONES, solve, inv } from './rig.js';
import { clay } from './material.js';
const AT = { Float32Array, Uint8Array, Int8Array, Uint16Array, Uint32Array };
export function parse(buf) { const dv = new DataView(buf), n = dv.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), o = {}; for (const [k, [t, off, len]] of Object.entries(h.a)) { const C = AT[t]; o[k] = new C(buf.slice(4 + n + off, 4 + n + off + len * C.BYTES_PER_ELEMENT)); } return { ...h, ...o }; }
export function geometry(b) {
  const g = new THREE.BufferGeometry(), N = b.nv, nr = new Float32Array(N * 3); for (let i = 0; i < N; i++) { let x = b.nrm[i * 2] / 127, y = b.nrm[i * 2 + 1] / 127; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = (1 - Math.abs(y)) * (x < 0 ? -1 : 1), c = (1 - Math.abs(x)) * (y < 0 ? -1 : 1); x = a; y = c; } const l = Math.hypot(x, y, z) || 1; nr[i * 3] = x / l; nr[i * 3 + 1] = y / l; nr[i * 3 + 2] = z / l; }
  g.setAttribute('position', new THREE.BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(b.col, 4, true)); g.setAttribute('aUv', new THREE.BufferAttribute(b.uv, 2)); g.setAttribute('aMat', new THREE.BufferAttribute(b.mat, 2)); if (b.si) { g.setAttribute('skinIndex', new THREE.BufferAttribute(b.si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(b.sw, 4, true)); } g.setIndex(new THREE.BufferAttribute(b.idx, 1)); return g;
}
export class Figure {
  constructor(b, pose, how = solve) { this.how = how;
    this.name = b.name; this.pose = pose; this.root = new THREE.Group(); const bones = BONES.map(() => { const x = new THREE.Bone(); x.matrixAutoUpdate = false; return x; }); this.bones = bones; const holder = new THREE.Group(); bones.forEach(x => holder.add(x)); this.root.add(holder);
    this.mat = clay(); this.mesh = new THREE.SkinnedMesh(geometry(b), this.mat); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.root.add(this.mesh); const iv = BONES.map((_, i) => new THREE.Matrix4().fromArray(b.inv, i * 16)); this.set(0, 0); this.root.updateMatrixWorld(true); this.mesh.bind(new THREE.Skeleton(bones, iv), new THREE.Matrix4()); this.u = this.mat.userData.u;
  }
  set(t, a) { const M = this.M = this.how(this.pose(t, a)); BONES.forEach((n, i) => { this.bones[i].matrix.fromArray(M[n]); this.bones[i].matrixWorldNeedsUpdate = true; }); return M; }
}
