/* assemble.js — body + hair + outfit become one character on one set of bones.
   Every skinned mesh keeps its own inverse bind matrices (packed files carry quantised, scaled ones), only the bones are shared.
   Spring chains (Hair_*, Skirt_*, Acc_*) are moved under the shared skeleton. */
import * as T from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { loadGLB, loadJSON } from '../gltf.js';

const parts = new Map();                                                 // url → Promise<gltf>, shared by all instances
const nameOf = o => o.userData?.name || o.name;

/** optional runtime shaders of the engine; plain glTF materials work as well */
let upgrade; const materials = () => (upgrade ||= import('../materials.js').then(m => m.upgradeMaterial || null).catch(() => null));

export async function loadPart(url, ctx, optional) {
  if (!parts.has(url)) parts.set(url, (async () => {
    const g = await loadGLB(url), up = await materials(); g.scene.traverse(o => { if (!o.isMesh) return; const m = o.material; o.userData.matName = (Array.isArray(m) ? m[0] : m)?.name || ''; if (up) { try { up(o, ctx); } catch (e) { console.warn('[rig] material', o.userData.matName, e.message); } } }); return g;
  })()); try { return await parts.get(url); } catch (e) { parts.delete(url); if (!optional) throw e; console.warn('[rig] missing', url, e.message); return null; }
}
export const forgetPart = url => parts.delete(url);
const optionalJSON = async url => { try { return await loadJSON(url); } catch { return null; } };

export async function loadParts(base, ctx) {
  const [body, hair, outfit, hj, oj] = await Promise.all([loadPart(base + 'body.glb', ctx), loadPart(base + 'hair.glb', ctx, true), loadPart(base + 'outfit.glb', ctx, true), optionalJSON(base + 'hair.json'), optionalJSON(base + 'outfit.json')]);
  return { base, list: [body, hair, outfit].filter(Boolean), chains: [...chainsOf(hj, hair), ...chainsOf(oj, outfit)] };
}
const chainsOf = (j, g) => (Array.isArray(j?.chains) ? j.chains : g?.scene.userData?.chains || []);

/** → { group, bones: Map, meshes, morphMeshes, chains } */
export function assemble(src) {
  const group = new T.Group(); group.name = 'rig'; const bones = new Map(), meshes = [], skeletons = []; let first = true;
  for (const g of src.list) {
    const scene = clone(g.scene), own = new Map(); scene.updateMatrixWorld(true); scene.traverse(o => { if (o.isBone) own.set(nameOf(o), o); });
    const mine = [], loose = []; scene.traverse(o => { if (o.isSkinnedMesh) mine.push(o); else if (o.isMesh) loose.push(o); });
    if (first) {                                                          // the body brings the skeleton; transforms above Root are folded into Root
      const root = own.get('Root') || [...own.values()].find(b => !b.parent?.isBone); const m = root.matrixWorld.clone(); group.add(root); m.decompose(root.position, root.quaternion, root.scale); for (const [n, b] of own) { b.name = n; bones.set(n, b); } first = false;
    } else for (const [n, b] of own) {
      if (bones.has(n)) continue; b.name = n; const p = b.parent && nameOf(b.parent), host = b.parent?.isBone ? bones.get(p) : null; if (host && host !== b.parent) host.add(b); else if (!host) { console.warn('[rig] chain bone without a parent on the skeleton:', n); (bones.get('Head') || group).add(b); } bones.set(n, b);
    }
    for (const o of mine) {
      const list = o.skeleton.bones.map(b => bones.get(nameOf(b)) || b), inv = o.skeleton.boneInverses; let s = skeletons.find(k => k.bones.length === list.length && k.bones.every((b, i) => b === list[i]) && k.boneInverses.every((x, i) => same(x, inv[i])));
      if (!s) { s = new T.Skeleton(list, inv); skeletons.push(s); } o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1); group.add(o); o.bind(s, new T.Matrix4()); o.boundingSphere = new T.Sphere(new T.Vector3(0, .85, 0), 1.35); o.boundingBox = new T.Box3(new T.Vector3(-1.3, -.2, -1.3), new T.Vector3(1.3, 2.3, 1.3)); prepare(o); meshes.push(o);
    }
    for (const o of loose) { let p = o.parent; while (p && !p.isBone) p = p.parent; const host = p && bones.get(nameOf(p)); if (host && host !== p) { o.updateWorldMatrix(true, false); const m = o.matrixWorld.clone().premultiply(p.matrixWorld.clone().invert()); host.add(o); m.decompose(o.position, o.quaternion, o.scale); } else if (!host) group.add(o); prepare(o); meshes.push(o); }
  }
  const morphMeshes = meshes.filter(o => o.morphTargetInfluences?.length), chains = []; for (const c of src.chains) { const l = (c.bones || []).map(n => bones.get(n)).filter(Boolean); if (l.length) chains.push({ ...c, bones: l }); else console.warn('[rig] spring chain without bones', (c.bones || []).join()); }
  // chains nobody described still move with sensible defaults
  const known = new Set(chains.flatMap(c => c.bones)); for (const [n, b] of bones) if (/^(Hair|Skirt|Acc)_/.test(n) && !known.has(b) && !(b.parent?.isBone && /^(Hair|Skirt|Acc)_/.test(b.parent.name))) { const l = []; let k = b; while (k) { l.push(k); k = k.children.find(x => x.isBone); } chains.push({ bones: l }); }
  return { group, bones, meshes, morphMeshes, chains, skeletons };
}
const same = (a, b) => { for (let i = 0; i < 16; i++) if (Math.abs(a.elements[i] - b.elements[i]) > 1e-6) return false; return true; };
function prepare(o) { const m = o.userData.matName || (Array.isArray(o.material) ? o.material[0] : o.material)?.name || ''; o.userData.isEye = /^(eye|cornea|iris)/i.test(m); if (o.userData.shadow === undefined) { o.castShadow = !/^(eye|cornea|tear|teeth|tongue|glass|lash)/i.test(m); o.receiveShadow = !/^(cornea|tear|glass)/i.test(m); } }

/** lowest point of the shoes in the rest pose (metres, normally ≤ 0): the character is lifted by it so that the soles stand on the floor */
export function soleHeight(meshes, bones, group) {
  group.updateMatrixWorld(true); const inv = new T.Matrix4().copy(group.matrixWorld).invert(), v = new T.Vector3(), p = new T.Vector3(); let low = 0;
  for (const o of meshes) { if (!o.isSkinnedMesh) continue; const g = o.geometry.attributes, J = o.skeleton.bones, foot = J.map(b => /Foot|ToeBase/.test(b.name)); if (!foot.includes(true)) continue; const M = J.map((b, i) => (foot[i] ? new T.Matrix4().multiplyMatrices(inv, b.matrixWorld).multiply(o.skeleton.boneInverses[i]) : null)); for (let i = 0; i < g.position.count; i++) { let best = 0, k = 0; for (let c = 0; c < 4; c++) { const w = g.skinWeight.getComponent(i, c); if (w > best) { best = w; k = g.skinIndex.getComponent(i, c); } } if (!foot[k]) continue; p.fromBufferAttribute(g.position, i); v.copy(p).applyMatrix4(M[k]); if (v.y < low) low = v.y; } }
  return low;
}
