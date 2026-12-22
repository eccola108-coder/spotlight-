/* skeleton.js — the PARTY RIG as flat arrays.
   A Rig is the constant part (names, parents, rest pose), a Pose is what changes every frame.
   All positions/rotations are in "model space": the character's own root (feet at 0, facing +Z, x = the character's left). */
import { qmul, qimul, qmuli, qrot, qcopy, qnorm } from './mathx.js';

export const MAIN_BONES = ['Root', 'Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftEye', 'RightEye',
  ...['Left', 'Right'].flatMap(s => ['Shoulder', 'Arm', 'ArmTwist', 'ForeArm', 'ForeArmTwist', 'Hand',
    ...['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'].flatMap(f => [1, 2, 3].map(i => 'Hand' + f + i))].map(b => s + b)),
  ...['Left', 'Right'].flatMap(s => ['UpLeg', 'Leg', 'Foot', 'ToeBase'].map(b => s + b))];

export class Rig {
  /** bones: Map name → THREE.Bone (unique names); base: THREE.Object3D that carries the armature (its transform is folded in) */
  constructor(bones, names = MAIN_BONES) {
    this.names = names.filter(n => bones.has(n)); this.n = this.names.length; this.index = Object.create(null); this.names.forEach((n, i) => (this.index[n] = i));
    const n = this.n; this.parent = new Int16Array(n); this.q0 = new Float64Array(n * 4); this.p0 = new Float64Array(n * 3); this.wq0 = new Float64Array(n * 4); this.wp0 = new Float64Array(n * 3);
    this.bones = this.names.map(k => bones.get(k));
    this.bones.forEach((b, i) => { let p = b.parent; while (p && !(p.isBone && this.index[p.name] !== undefined)) p = p.parent; this.parent[i] = p ? this.index[p.name] : -1; b.quaternion.toArray(this.q0, i * 4); b.position.toArray(this.p0, i * 3); });
    // descendants of every bone (for partial forward kinematics), parents always come first in `names`
    this.sub = this.names.map((_, i) => { const l = []; for (let j = i + 1; j < n; j++) { let k = this.parent[j]; while (k > i) k = this.parent[k]; if (k === i) l.push(j); } return Int16Array.from(l); });
    const rest = new Pose(this); this.fk(rest); this.wq0.set(rest.wq); this.wp0.set(rest.wp);
    // mirrored partner of every bone
    this.mirror = Int16Array.from(this.names, k => this.index[k.startsWith('Left') ? 'Right' + k.slice(4) : k.startsWith('Right') ? 'Left' + k.slice(5) : k] ?? this.index[k]);
  }
  has(...l) { return l.every(n => this.index[n] !== undefined); }
  /** forward kinematics of the whole body */
  fk(pose) { for (let i = 0; i < this.n; i++) this._one(pose, i); }
  /** after changing pose.q of bone i: refresh it and everything below it */
  fkFrom(pose, i) { this._one(pose, i); const s = this.sub[i]; for (let k = 0; k < s.length; k++) this._one(pose, s[k]); }
  _one(pose, i) {
    const p = this.parent[i], q = pose.q, wq = pose.wq, wp = pose.wp, l = pose.p;
    if (p < 0) { qcopy(wq, i * 4, q, i * 4); wp[i * 3] = l[i * 3]; wp[i * 3 + 1] = l[i * 3 + 1]; wp[i * 3 + 2] = l[i * 3 + 2]; return; }
    qmul(wq, i * 4, wq, p * 4, q, i * 4); qrot(wp, i * 3, wq, p * 4, l, i * 3); wp[i * 3] += wp[p * 3]; wp[i * 3 + 1] += wp[p * 3 + 1]; wp[i * 3 + 2] += wp[p * 3 + 2];
  }
  /** set the local rotation of bone i so that its model-space rotation becomes q[qi…], then refresh the subtree */
  setWorldRotation(pose, i, q, qi) { const p = this.parent[i]; if (p < 0) qcopy(pose.q, i * 4, q, qi); else qimul(pose.q, i * 4, pose.wq, p * 4, q, qi); qnorm(pose.q, i * 4); this.fkFrom(pose, i); }
  /** rotation of bone i relative to its rest orientation, in canonical axes (x left, y up, z forward) */
  delta(o, oi, pose, i) { qmuli(o, oi, pose.wq, i * 4, this.wq0, i * 4); }
}
export class Pose {
  constructor(rig) { const n = rig.n; this.q = Float64Array.from(rig.q0); this.p = Float64Array.from(rig.p0); this.wq = new Float64Array(n * 4); this.wp = new Float64Array(n * 3); }
  copy(b) { this.q.set(b.q); this.p.set(b.p); return this; }
}

/* ---------------------------------------------------------------- bone masks for overlays (feathered along the spine) */
const M = {
  full: () => 1,
  upper: n => ({ Spine: .2, Spine1: .55, Spine2: .9, Neck: 1, Head: 1 }[n] ?? (/Shoulder|Arm|Hand/.test(n) ? 1 : 0)),
  head: n => ({ Spine1: .15, Spine2: .35, Neck: 1, Head: 1 }[n] ?? 0),
  arms: n => (/Shoulder/.test(n) ? .85 : /Arm|Hand/.test(n) ? 1 : n === 'Spine2' ? .15 : 0),
  left: n => (/^LeftShoulder/.test(n) ? .85 : /^Left(Arm|ForeArm|Hand)/.test(n) ? 1 : 0),
  right: n => (/^RightShoulder/.test(n) ? .85 : /^Right(Arm|ForeArm|Hand)/.test(n) ? 1 : 0),
  hands: n => (/Hand/.test(n) ? 1 : 0),
  lower: n => (/Hips|UpLeg|Leg|Foot|Toe/.test(n) ? 1 : 0),
};
export const MASKS = Object.keys(M);
const cache = new Map();
export function mask(rig, name) {
  const key = rig.names.length + ':' + name; let m = cache.get(key);
  if (!m) { const f = M[name] || (console.warn('[rig] unknown mask', name), M.upper); m = Float32Array.from(rig.names, f); cache.set(key, m); } return m;
}
