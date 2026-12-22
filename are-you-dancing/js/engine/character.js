/* character.js — a living person. API: loadCharacter(name,{engine}) → Character, ACTIONS, preloadClips().

   Order of work every frame (all on flat arrays, nothing is allocated):
     1 layers   base clip with inertial blending + masked overlays                      rig/layers.js
     2 life     personal posture, breathing, balance sway                               rig/life.js
     3 speech   timed mouth shapes, nods and brows of the sentence                      rig/speech.js
     4 gaze     head and neck towards the target, then both eyes                        rig/gaze.js
     5 feet     soles stay where the clip puts them; little steps between clips         rig/ik.js
     6 reach    hands that reach for a point (optional)                                 rig/ik.js
     7 twist    forearm / upper-arm twist bones                                         rig/life.js
     8 springs  hair, skirt, ribbons, earrings                                          rig/springs.js
     9 face     expressions, face track, micro-expressions, lips, lids → morph targets  rig/face.js
    10 props    follow the hands, in time with the body clip                            rig/props.js */
import * as T from 'three';
import { Rig, Pose, MASKS } from './rig/skeleton.js';
import { Layers } from './rig/layers.js';
import { Life, Twist } from './rig/life.js';
import { Speech } from './rig/speech.js';
import { Gaze } from './rig/gaze.js';
import { Feet, Reach } from './rig/ik.js';
import { Springs } from './rig/springs.js';
import { Face, FACES } from './rig/face.js';
import { Props } from './rig/props.js';
import { loadParts, assemble, soleHeight, forgetPart } from './rig/assemble.js';
import { library, ACTIONS, CLIP_FILES } from './rig/library.js';
import { makeRandom, hashName, approach, sat, qrot, qirot, qmuli } from './rig/mathx.js';

export { ACTIONS, library, FACES, MASKS };

/** clips that are played once unless asked otherwise */
const ONE_SHOT = new Set(['wave', 'nod_yes', 'shake_no', 'present_right', 'present_left', 'point_self', 'surprise', 'laugh', 'bow', 'step_in', 'jump_joy', 'thumbs_up', 'shrug']);
/** clips on which every person gets an own time offset and tempo (never the dances: those keep the beat) */
const VARIED = /^(idle|listen|think|talk|clap|cheer|party_sway)/;
/** face that belongs to a clip without a face track of its own */
const MOOD = { clap: ['smile', .8], cheer: ['laugh', .8], party_sway: ['smile', .7], wave: ['smile', .9], nod_yes: ['smile', .8], shake_no: ['smile', .5], laugh: ['laugh', 1], surprise: ['surprise', .9], jump_joy: ['laugh', .9], think: ['think', .8], thumbs_up: ['smile', .9], shrug: ['think', .5], bow: ['smile', .7], present_right: ['smile', .7], present_left: ['smile', .7] };

/** load all clip files (names + face tracks). Characters also fetch them on demand. */
export async function preloadClips(files = CLIP_FILES) { await Promise.all(files.map(f => library.file(f))); return library; }

let born = 0;
export async function loadCharacter(name, { engine = null, base = `characters/${name}/` } = {}) {
  const ctx = { engine, character: name, renderer: engine?.renderer }, [src] = await Promise.all([loadParts(base, ctx), library.file('core')]);
  return new Character(name, src, engine);
}

const mat = new T.Matrix4(), inv = new T.Matrix4(), vec = new T.Vector3(), quat = new T.Quaternion(), tmp = new Float64Array(16);

export class Character {
  constructor(name, src, engine) {
    this.name = name; this.engine = engine; this.src = src; const seed = hashName(name) + born++ * 7919; this.random = makeRandom(seed); this.object = new T.Group(); this.object.name = 'character_' + name;
    const a = assemble(src); this.group = a.group; this.meshes = a.meshes; this.skeletons = a.skeletons; this.boneMap = a.bones; this.bones = Object.fromEntries(a.bones); this.object.add(a.group);
    const rig = (this.rig = new Rig(a.bones)); this.pose = new Pose(rig); const low = soleHeight(a.meshes, a.bones, a.group); this.lift = low < -.0015 && low > -.09 ? -low : 0; a.group.position.y = this.lift;
    this.layers = new Layers(rig); this.life = new Life(rig, name, this.random); this.twist = new Twist(rig); this.speech = new Speech(this.random); this.gaze = new Gaze(rig, this.random); this.feet = new Feet(rig); this.hands = new Reach(rig); this.springs = new Springs(rig, a.chains); this.face_ = new Face(a.morphMeshes, this.random, src.tune); this.props = new Props(this);
    this.layers.onSwitch = (b, f) => { this.feet.plan?.(b, f); }; this.home = { clip: 'idle_a', opts: {} }; this.acting = null; this.mood = null; this.moodName = ''; this.time = 0; this.skip = 0; this.owed = 0; this.gap = false; this.visible = true; this.autoIdle = true; this.idleAt = 8 + this.random() * 8;
    this.camera = new Float64Array([0, 1.4, 5]); this.model = new T.Matrix4(); this.last = new T.Matrix4(); this.moved = { q: new Float64Array(4), p: new Float64Array(3) }; this.hasLast = false; this.mouth = new Float64Array(3); this.anchorP = new T.Vector3(); this.anchorOn = false; this._out = new T.Vector3(); this._eye = new T.Vector3();
    this.gazeCtx = { camera: this.camera, toModel: (x, y, z, o) => { vec.set(x, y, z).applyMatrix4(this.model); o[0] = vec.x; o[1] = vec.y; o[2] = vec.z; } }; this.lids = { pitch: 0, yaw: this.gaze.eyeYaw }; this._mouthPoint(a); this.fx = null; this.errors = 0; this.marks = 0;
    if (library.has('idle_a')) this.play('idle_a', { fade: 0 }); else this.pending = 'idle_a'; this.update(1 / 60);
  }
  /** mouth position in head space, found from the lip morphs (falls back to typical proportions) */
  _mouthPoint(a) {
    this.mouthLocal = new Float64Array([0, .062, .118]); const H = this.rig.index.Head; if (H === undefined) return; const m = a.morphMeshes.find(o => o.morphTargetDictionary.mouthPucker !== undefined && /skin/i.test(o.userData.matName)) || a.morphMeshes.find(o => o.morphTargetDictionary.mouthPucker !== undefined); if (!m) return;
    const d = m.geometry.morphAttributes.position?.[m.morphTargetDictionary.mouthPucker], P = m.geometry.attributes.position; if (!d) return; let best = 0; for (let i = 0; i < P.count; i++) best = Math.max(best, Math.hypot(d.getX(i), d.getY(i), d.getZ(i))); const c = new T.Vector3(), k = new T.Vector3(); let n = 0; for (let i = 0; i < P.count; i++) if (Math.hypot(d.getX(i), d.getY(i), d.getZ(i)) > best * .6) { k.fromBufferAttribute(P, i); c.add(k); n++; } if (!n) return; c.multiplyScalar(1 / n);
    const j = m.skeleton.bones.findIndex(b => b.name === 'Head'); if (j < 0) return; c.applyMatrix4(m.skeleton.boneInverses[j]); if (c.length() < .3) this.mouthLocal.set([c.x, c.y, c.z]);
  }

  // ---------------------------------------------------------------- acting
  /** play a full-body clip. One-shots resolve when they end (then the last loop comes back by itself), loops when they have blended in. */
  play(name, opts = {}) {
    const clip = library.clip(name, this.rig); if (!clip) { library.warn(`clip "${name}" is not loaded`); if (!this.layers.base) this.pending = name; const s = opts.loop === false || ONE_SHOT.has(name) ? 1.6 : .1; return new Promise(r => setTimeout(() => r(false), s * 1000)); }
    const track = library.face(name), loop = opts.loop ?? (track ? track.loop : !ONE_SHOT.has(name)), vary = opts.vary ?? (loop && VARIED.test(name)), o = { ...opts, loop, tag: name }; if (vary) { const e = this.life.p.energy; o.speed = (opts.speed ?? 1) * (.985 + .05 * (e - 1) + .03 * this.random()); if (opts.at === undefined) o.at = this.random() * clip.dur; }
    if (this.returning) o.at = opts.at ?? 0;
    if (loop) this.home = { clip: name, opts: { ...opts, at: undefined, fade: undefined } }; if (!opts.keepProps && this.acting && name !== this.acting.clip) this.props.hideAll(); if (!this.acting || name !== this.acting.clip) this.acting = null; this.idleAt = this.time + 9 + this.random() * 8;
    this.face_.setTrack(track && track.keys.length ? track : null, Math.max(.12, o.fade ?? .35)); this.track = track; this.lastMark = -1; const mood = track && track.keys.length ? null : MOOD[name]; this._setMood(mood, o.fade ?? .35);
    return this.layers.play(clip, o);
  }
  _setMood(m, fade) { this.mood = m || null; if (this.faceSet) return; if (m) this.face_.set(m[0], { weight: m[1], fade: Math.max(.2, fade) }); else this.face_.set('neutral', { weight: 1, fade: .5 }); }
  /** nod, shake, clap … on top of whatever plays. mask: 'head' | 'upper' | 'arms' | 'left' | 'right' | 'full' */
  overlay(name, opts = {}) { const clip = library.clip(name, this.rig); if (!clip) { library.warn(`overlay "${name}" is not loaded`); return Promise.resolve(false); } return this.layers.overlay(clip, opts); }
  /** perform one of the ACTIONS; without props it is a mime */
  action(id, { props = false, fade = .45, at = 0, speed = 1, fx = true } = {}) {
    const a = ACTIONS[id]; if (!a) { library.warn(`unknown action "${id}"`); return Promise.resolve(false); } const token = (this.token = {}), run = () => {
      if (this.token !== token) return Promise.resolve(false); this.acting = { id, clip: a.clip, on: false }; const p = this.play(a.clip, { loop: true, fade, at, speed, vary: false }); this.acting = { id, clip: a.clip, on: false };
      if (a.props) this.props.prepare(id, a.props).then(s => { if (s && this.acting?.id === id && (this.wantProps ?? props)) this.showProps(true, { fx }); else if (this.acting?.id === id) this.props.show(id, false); }); return p;
    }; this.wantProps = props; if (!props) this.props.hideAll(); return library.has(a.clip) ? run() : library.file(a.file).then(run);
  }
  /** things in the hands appear / disappear, in time with the clip */
  showProps(on = true, { fx = true, instant = false } = {}) { this.wantProps = on; if (!this.acting) { if (!on) this.props.hideAll(instant); return; } this.acting.on = on; this.props.show(this.acting.id, on, { fx, instant }); }
  /** lips, small nods and brows for a sentence (no sound). Resolves when the mouth closes. */
  say(text, opts = {}) { return this.speech.say(text, opts); }
  /** expression: neutral smile laugh surprise think sad proud sing wow; null = back to what the clip suggests */
  face(name, opts = {}) { if (!name) { this.faceSet = false; this._setMood(this.mood, opts.fade ?? .35); return; } this.faceSet = true; this.face_.set(name, opts); }
  /** 'camera' | Vector3 (world) | Character | null = the clip (or a calm, wandering look) decides */
  look(target, opts) { this.gaze.look(target, opts); }
  /** move a hand to a world point: side 'Left'|'Right', point Vector3 or null */
  reach(side, point, opts) { if (!point) return this.hands.set(side, null, opts); this.object.updateWorldMatrix(true, true); vec.copy(point).applyMatrix4(inv.copy(this.group.matrixWorld).invert()); this.hands.set(side, vec, opts); }
  /** everything back to a relaxed, friendly start (used between slides) */
  resetPose() {
    this.token = null; this.speech.stop(); this.layers.reset(); this.props.hideAll(true); this.acting = null; this.wantProps = false; this.gaze.look(null); this.gaze.reset(); this.face_.reset(); this.faceSet = false; this.mood = null; this.track = null; this.hands.set('Left', null, { fade: .01 }); this.hands.set('Right', null, { fade: .01 }); this.life.want = 0; this.anchorOn = false; this.hasLast = false; this.springs.reset();
    if (library.has('idle_a')) this.play('idle_a', { fade: 0 }); this.home = { clip: 'idle_a', opts: {} };
  }

  // ---------------------------------------------------------------- places other people need
  /** world point beside the mouth, steady enough for a speech bubble. side: 'left' | 'right' as seen on screen (default: towards the emptier side) */
  anchor(out = this._out, side) {
    const M = this.group.matrixWorld, c = this.engine?.cameraObject, H = this.rig.index.Head; if (H === undefined) return out.setFromMatrixPosition(this.object.matrixWorld).setY(out.y + 1.45); qrot(tmp, 0, this.pose.wq, H * 4, this.mouthLocal, 0); vec.set(tmp[0] + this.pose.wp[H * 3], tmp[1] + this.pose.wp[H * 3 + 1], tmp[2] + this.pose.wp[H * 3 + 2]).applyMatrix4(M);
    if (c) { const s = side === 'left' ? -1 : side === 'right' ? 1 : this._side(c); out.setFromMatrixColumn(c.matrixWorld, 0).multiplyScalar(.075 * s); vec.add(out); } if (!this.anchorOn || this.anchorP.distanceTo(vec) > .5) { this.anchorP.copy(vec); this.anchorOn = true; this.anchorT = this.time; } else { this.anchorP.lerp(vec, approach(Math.min(.1, this.time - (this.anchorT || 0)), .16)); this.anchorT = this.time; } return out.copy(this.anchorP);
  }
  _side(c) { out2.setFromMatrixPosition(this.object.matrixWorld).project(c); if (out2.x > .12) this.sideS = -1; else if (out2.x < .02 || !this.sideS) this.sideS = 1; return this.sideS; }
  /** world position between the eyes (what others look at) */
  eyePoint(out = this._eye) { const e = this.gaze.eyes, W = this.pose.wp; if (e.length === 2) out.set((W[e[0] * 3] + W[e[1] * 3]) / 2, (W[e[0] * 3 + 1] + W[e[1] * 3 + 1]) / 2, (W[e[0] * 3 + 2] + W[e[1] * 3 + 2]) / 2); else out.set(0, 1.49, .1); return out.applyMatrix4(this.group.matrixWorld); }
  /** world position of a bone */
  point(bone, out = new T.Vector3()) { const i = this.rig.index[bone]; if (i === undefined) return this.object.getWorldPosition(out); return out.set(this.pose.wp[i * 3], this.pose.wp[i * 3 + 1], this.pose.wp[i * 3 + 2]).applyMatrix4(this.group.matrixWorld); }

  // ---------------------------------------------------------------- every frame
  update(dt) { try { this._update(dt); } catch (e) { if (this.errors++ < 3) console.warn('[rig] update', this.name, e); } }
  _update(dt) {
    if (!(dt > 0)) dt = 0; if (dt > .5) { this.gap = true; dt = 1 / 30; } else if (dt > .12) dt = .12; const cam = this.engine?.cameraObject; this.object.updateWorldMatrix(true, false); this.group.updateMatrix(); this.group.matrixWorld.multiplyMatrices(this.object.matrixWorld, this.group.matrix);
    if (cam && !this.gap) { this.visible = this._onScreen(cam); if (!this.visible && (this.skip ^= 1)) { this.owed += dt; return; } dt += this.owed; this.owed = 0; } this.time += dt; this.model.copy(this.group.matrixWorld).invert();
    if (cam) { vec.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(this.model); this.camera[0] = vec.x; this.camera[1] = vec.y; this.camera[2] = vec.z; } if (this.gap) { this.springs.reset(); this.gaze.reset(); }
    const L = this.layers, rig = this.rig, pose = this.pose, b0 = L.base; if (this.pending && library.has(this.pending)) { const p = this.pending; this.pending = null; this.play(p, { fade: 0 }); }
    if (b0 && b0.ended && !b0.hold && !b0.left) { if (b0.wait) { b0.left = true; const h = this.home; this.returning = true; this.play(library.has(h.clip) ? h.clip : 'idle_a', { ...h.opts, fade: .4 }); this.returning = false; } else b0.wait = true; }
    else if (this.autoIdle && b0 && /^idle_[ab]$/.test(b0.tag) && !this.speech.cur && this.time > this.idleAt && L.s >= 1) { const other = b0.tag === 'idle_a' && library.has('idle_b') ? 'idle_b' : 'idle_a'; this.play(other, { fade: 1.1, mirror: this.random() < .5 }); this.home.opts = {}; }
    const base = L.base, tag = base ? base.tag : '', head = Math.max(L.busy('head'), /^(nod_yes|shake_no|laugh|surprise|bow)$/.test(tag) ? .8 : 0), exact = this.acting ? .6 : 0; this.life.want = /^dance|jump|cheer|play_drums/.test(tag) ? 1 : 0;
    L.update(dt, pose); this.life.apply(dt, pose, exact); rig.fk(pose);
    this.speech.update(dt, head); const E = this.gaze.extra, S = this.speech.head, F = this.face_.head, fh = 1 - head * .7; E[0] = S[0] + F[0] * fh; E[1] = S[1] + F[1] * fh; E[2] = S[2] + F[2] * fh; const tr = this.track, gz = tr && tr.gaze.length ? tr.gazeAt(base.time) : null; this.gaze.weight = 1 - head * .5; this.gaze.solve(dt, pose, this.gazeCtx, gz); if (this.gaze.blink) this.face_.requestBlink();
    this.feet.solve?.(dt, pose, L); this.hands.solve(dt, pose); this.twist.apply(pose); this._write(pose); this.springs.update(dt, pose, this._rootDelta());
    this.lids.pitch = (this.gaze.eyePitch[0] + this.gaze.eyePitch[1]) * .5; this.face_.update(dt, { speech: this.speech, lids: this.lids, clipTime: base ? base.time : 0 }); this.props.update(dt, pose, base && this.acting && base.tag === this.acting.clip ? base.time : -1); if (tr && tr.fx.length && base) this._marks(tr, base); this.gap = false;
  }
  /** fx marks of a clip ([time, name] in the face json): only when the props are real, not while miming */
  _marks(tr, b) { const t = b.time, l = this.lastMark; this.lastMark = t; if (l < 0 || !this.acting?.on) return; for (const [k, n] of tr.fx) if (l <= t ? k > l && k <= t : k > l || k <= t) { this.marks++; this.onMark?.(n, this); try { this.engine?.fx?.mark?.(n, this); } catch (e) { library.warn('fx mark', n, e.message); } } }
  _write(pose) { const B = this.rig.bones, q = pose.q; for (let i = 0; i < B.length; i++) { const r = B[i].quaternion, o = i * 4; r._x = q[o]; r._y = q[o + 1]; r._z = q[o + 2]; r._w = q[o + 3]; } const h = this.rig.index.Hips, p = B[h].position; p.x = pose.p[h * 3]; p.y = pose.p[h * 3 + 1]; p.z = pose.p[h * 3 + 2]; }
  /** when the whole character is moved, its hair and skirt must feel it: old model space → new model space */
  _rootDelta() {
    const W = this.group.matrixWorld, had = this.hasLast; if (!had) { this.last.copy(W); this.hasLast = true; return null; } let d = 0; for (let i = 0; i < 16; i++) d += Math.abs(W.elements[i] - this.last.elements[i]); if (d < 1e-6) return null; mat.multiplyMatrices(this.model, this.last); this.last.copy(W); mat.decompose(vec, quat, out2); if (vec.length() > .5) { this.springs.reset(); return null; }
    const m = this.moved; m.q[0] = quat.x; m.q[1] = quat.y; m.q[2] = quat.z; m.q[3] = quat.w; m.p[0] = vec.x; m.p[1] = vec.y; m.p[2] = vec.z; return m;
  }
  _onScreen(cam) { const e = this.object.matrixWorld.elements; vec.set(e[12], e[13] + .85, e[14]).applyMatrix4(cam.matrixWorldInverse); if (vec.z > 1) return false; const z = Math.max(.1, -vec.z), p = cam.projectionMatrix.elements, r = 1.15; return Math.abs(vec.x) * p[0] < z + r * p[0] + Math.abs(p[8]) * z && Math.abs(vec.y) * p[5] < z + r * p[5] + Math.abs(p[9]) * z; }
  /** numbers for tests and the debug page */
  get info() { const b = this.layers.base; return { clip: b?.tag, time: +(b?.time ?? 0).toFixed(3), blend: +this.layers.s.toFixed(2), overlays: this.layers.overlays.map(o => o.clip.name + ':' + o.w.toFixed(2)), morphs: this.face_.changed, springs: this.springs.n, max: +this.springs.max.toFixed(2), lift: +this.lift.toFixed(4), visible: this.visible, props: this.acting }; }
  dispose({ files = false } = {}) {
    this.token = null; this.speech.stop(); this.layers.reset(); this.props.dispose(); this.object.removeFromParent(); for (const s of this.skeletons) s.dispose();
    if (files) { const seen = new Set(); for (const o of this.meshes) { o.geometry.dispose(); for (const m of [].concat(o.material)) { if (seen.has(m)) continue; seen.add(m); for (const k in m) if (m[k]?.isTexture) m[k].dispose(); m.dispose(); } } for (const f of ['body', 'hair', 'outfit']) forgetPart(`${this.src.base}${f}.glb`); }
  }
}
const out2 = new T.Vector3();
