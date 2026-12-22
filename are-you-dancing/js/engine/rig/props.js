/* props.js — what somebody holds. A prop file has groups ATTACH_<Bone> (children in that bone's space) and ATTACH_World (relative to the mark).
   The groups follow the posed bones by matrix, an optional clip in the file runs exactly in time with the body clip,
   and everything grows out of the hand with a little sparkle when it is revealed.
   Children of ATTACH_<Bone> are numbers in the bone's own axes (+Y along the bone). A file exported from Blender with "Y up" has turned
   them; give the ATTACH_ empty the custom property space = "blender" and author in Blender's bone-local axes, this module turns them back. */
import * as T from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { library } from './library.js';
import { backOut, smooth, clamp, sat } from './mathx.js';

let upgrade; const materials = () => (upgrade ||= import('../materials.js').then(m => m.upgradeMaterial || null).catch(() => null));
const ready = new WeakSet(), m0 = new T.Matrix4(), m1 = new T.Matrix4(), q0 = new T.Quaternion(), p0 = new T.Vector3(), one = new T.Vector3(1, 1, 1), box = new T.Box3();

export class Props {
  constructor(char) { this.c = char; this.sets = new Map(); this.cur = null; this.want = null; }
  /** load + attach (hidden) so that the reveal does not wait for anything */
  async prepare(id, url) {
    if (!url) return null; if (this.sets.has(id)) return this.sets.get(id); const g = await library.prop(url); if (!g || this.dead) return null; if (this.sets.has(id)) return this.sets.get(id);
    if (!ready.has(g)) { ready.add(g); const up = await materials(); g.scene.traverse(o => { if (o.isMesh) { const n = o.material?.name || ''; o.castShadow = !/^(glass|GLOW|ALPHA|cornea)/i.test(n); o.receiveShadow = !/^(glass|GLOW)/i.test(n); if (up) { try { up(o, { engine: this.c.engine, prop: id }); } catch (e) { console.warn('[rig] prop material', n, e.message); } } } }); }
    const root = clone(g.scene), groups = []; root.name = 'props_' + id; root.traverse(o => { const n = o.userData?.name || o.name; if (/^ATTACH_/.test(n)) { let b = n.slice(7); if (this.c.rig.index[b] === undefined && b !== 'World') b = b.replace(/[._]?\d+$/, ''); groups.push({ o, bone: /^World/.test(b) ? -1 : this.c.rig.index[b] ?? null, s: 0, d: 0 }); } });
    if (!groups.length) { library.warn(`${url}: no ATTACH_* groups`); groups.push({ o: root, bone: -1, s: 0, d: 0, whole: true }); }
    root.updateMatrixWorld(true); groups.forEach((e, i) => { if (e.bone === null) { library.warn(`${url}: unknown bone in ${e.o.name}`); e.bone = -1; } if (!e.whole) root.attach(e.o); e.rest = e.o.matrix.clone(); if (e.o.userData?.space === 'blender' && e.bone >= 0) e.rest.premultiply(new T.Matrix4().makeRotationX(Math.PI / 2)); if (e.bone < 0) { box.setFromObject(e.o); e.pivot = box.isEmpty() ? new T.Vector3() : new T.Vector3((box.min.x + box.max.x) / 2, box.min.y, (box.min.z + box.max.z) / 2); } else e.pivot = new T.Vector3(); e.o.matrixAutoUpdate = false; e.d = i * .09; e.size = box.setFromObject(e.o).getSize(p0).length(); });
    const s = { id, root, groups, mixer: null, on: 0, t: 0, shown: false }; if (g.animations.length) { s.mixer = new T.AnimationMixer(root); for (const a of g.animations) s.mixer.clipAction(a).play(); s.dur = g.animations[0].duration; } root.visible = false; this.c.group.add(root); root.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); this.sets.set(id, s); return s;
  }
  /** on: grow in · off: shrink away. fx = sparkle at every group */
  show(id, on, { fx = true, instant = false } = {}) {
    for (const s of this.sets.values()) if (s.id !== id && s.on) { s.on = 0; s.t = 0; s.quick = true; } const s = this.sets.get(id); this.cur = s || null; if (!s) return; if (!!s.on === !!on && s.shown === !!on) return;
    s.on = on ? 1 : 0; s.t = instant ? 9 : 0; s.quick = instant; if (on) { s.root.visible = true; s.shown = true; s.fx = fx && !instant; for (const e of s.groups) e.spark = false; }
  }
  hideAll(instant = false) { for (const s of this.sets.values()) if (s.on || s.shown) { s.on = 0; s.t = instant ? 9 : 0; } this.cur = null; }
  update(dt, pose, time) {
    for (const s of this.sets.values()) {
      if (!s.shown) continue; s.t += dt; if (s.mixer && time >= 0 && s === this.cur) s.mixer.setTime(s.dur ? Math.min(time, s.dur - 1e-4) : time); let vis = false;
      for (const e of s.groups) {
        const k = s.on ? backOut(sat((s.t - e.d) / .5)) : 1 - smooth(s.t / .22), z = Math.max(1e-4, k); if (k > .001) vis = true; e.o.visible = k > .001;
        if (e.bone >= 0) { const w = e.bone * 4, p = e.bone * 3; q0.set(pose.wq[w], pose.wq[w + 1], pose.wq[w + 2], pose.wq[w + 3]); p0.set(pose.wp[p], pose.wp[p + 1], pose.wp[p + 2]); m0.compose(p0, q0, one); } else m0.makeTranslation(0, -this.c.group.position.y, 0);
        if (z !== 1) { m1.makeTranslation(e.pivot.x, e.pivot.y, e.pivot.z); m0.multiply(m1); m1.makeScale(z, z, z); m0.multiply(m1); m1.makeTranslation(-e.pivot.x, -e.pivot.y, -e.pivot.z); m0.multiply(m1); }
        e.o.matrix.multiplyMatrices(m0, e.rest); e.o.matrixWorldNeedsUpdate = true;
        if (s.on && s.fx && !e.spark && s.t > e.d + .06) { e.spark = true; try { box.setFromObject(e.o); const c = new T.Vector3(); if (box.isEmpty()) e.o.getWorldPosition(c); else box.getCenter(c); this.c.engine?.fx?.sparkle?.(c, { size: clamp(e.size * .55, .18, .8), count: 16 }); } catch { /* sparkle is only decoration */ } }
      }
      if (!s.on && !vis) { s.shown = false; s.root.visible = false; }
    }
  }
  dispose() { this.dead = true; for (const s of this.sets.values()) { s.mixer?.stopAllAction(); s.root.removeFromParent(); } this.sets.clear(); }
}
