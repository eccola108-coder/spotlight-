/* Performance helpers: device tier, cheap materials on tablets, static-mesh merging (fewer draw calls) */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const q = new URLSearchParams(location.search);
/* iPad / phones (iPadOS reports “Macintosh” but has touch points) → light mode */
export const LOW = q.has('low') || (!q.has('high') && ((navigator.maxTouchPoints || 0) > 1 || /iPad|iPhone|Android/i.test(navigator.userAgent)));

const STRIP = ['sheen', 'sheenRoughness', 'sheenColor', 'clearcoat', 'clearcoatRoughness', 'transmission', 'thickness', 'ior', 'specularIntensity'];
/* MeshPhysicalMaterial on desktop, MeshStandardMaterial (much cheaper shader) on tablets */
export function PhysMat(o = {}) {
  if (!LOW) return new THREE.MeshPhysicalMaterial(o);
  const p = Object.assign({}, o); STRIP.forEach(k => delete p[k]); return new THREE.MeshStandardMaterial(p);
}

/* Merge child meshes that share a material and never move on their own into one mesh.
   Meshes with userData.keep (eyelids, brows, mouth, wings…) are left alone. */
export function mergeStatic(root) {
  const ok = c => c.isMesh && !c.isInstancedMesh && c.children.length === 0 && !c.userData.keep && !Array.isArray(c.material) &&
    !c.material.isShaderMaterial && c.geometry.index && ['position', 'normal', 'uv'].every(a => c.geometry.attributes[a]) && Object.keys(c.geometry.attributes).length === 3;
  const walk = o => {
    const groups = new Map();
    for (const c of o.children) if (ok(c)) { const k = c.material.uuid + '|' + c.visible; (groups.get(k) || groups.set(k, []).get(k)).push(c); }
    for (const list of groups.values()) {
      if (list.length < 2) continue;
      const geos = list.map(m => { m.updateMatrix(); return m.geometry.clone().applyMatrix4(m.matrix); });
      const g = mergeGeometries(geos, false); geos.forEach(x => x.dispose()); if (!g) continue;
      const mm = new THREE.Mesh(g, list[0].material);
      mm.castShadow = list.some(m => m.castShadow); mm.receiveShadow = list.some(m => m.receiveShadow); mm.renderOrder = list[0].renderOrder; mm.visible = list[0].visible;
      list.forEach(m => o.remove(m)); o.add(mm);
    }
    for (const c of [...o.children]) if (!c.isMesh) walk(c);
  };
  walk(root); return root;
}

/* Rigid skinning: every mesh of a character that shares a material is merged into ONE SkinnedMesh;
   each vertex is bound (weight 1) to the bone the part used to hang from, so the rig still animates,
   but a kid draws in ~12 calls instead of ~45. Parts with userData.keep / inside userData.noskin stay as they are. */
export function rigidSkin(root) {
  root.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const groups = new Map(), bones = [], bIdx = new Map();
  const okm = c => c.isMesh && !c.isSkinnedMesh && !c.userData.keep && c.children.length === 0 && !Array.isArray(c.material) && !c.material.isShaderMaterial &&
    c.geometry.index && ['position', 'normal', 'uv'].every(a => c.geometry.attributes[a]) && Object.keys(c.geometry.attributes).length === 3;
  const visit = o => { for (const c of [...o.children]) { if (c.userData.noskin) continue;
    if (okm(c)) { const k = c.material.uuid + '|' + c.castShadow; (groups.get(k) || groups.set(k, []).get(k)).push(c); }
    if (c.children.length) visit(c); } };
  visit(root);
  const M = new THREE.Matrix4(); let made = 0;
  for (const list of groups.values()) {
    const geos = list.map(c => { let i = bIdx.get(c.parent); if (i === undefined) { i = bones.length; bones.push(c.parent); bIdx.set(c.parent, i); }
      const g = c.geometry.clone().applyMatrix4(M.multiplyMatrices(rootInv, c.matrixWorld)); const n = g.attributes.position.count;
      const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let v = 0; v < n; v++) { si[v * 4] = i; sw[v * 4] = 1; }
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); return g; });
    const geo = mergeGeometries(geos, false); geos.forEach(g => g.dispose()); if (!geo) continue;
    const sm = new THREE.SkinnedMesh(geo, list[0].material); sm.castShadow = list[0].castShadow; sm.receiveShadow = true; sm.frustumCulled = false;
    sm.userData.parts = list; root.add(sm); list.forEach(c => c.parent.remove(c)); made++;
  }
  if (!made) return root;
  const skeleton = new THREE.Skeleton(bones); root.updateMatrixWorld(true);
  root.children.forEach(c => { if (c.isSkinnedMesh && c.userData.parts) { c.bind(skeleton); delete c.userData.parts; } });
  return root;
}
