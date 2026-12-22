/* library.js — clips, face tracks and props: found once, shared by everybody. Missing files are reported and skipped. */
import * as T from 'three';
import { loadGLB, loadJSON } from '../gltf.js';
import { Clip } from './clip.js';
import { FaceTrack } from './face.js';

export const CLIP_FILES = ['core', 'actions_a', 'actions_b'];

/** what the Leader can do: body clip + face track + props. (dance has no prop) */
export const ACTIONS = Object.fromEntries([
  ['dance', 'b'], ['sing', 'b', 1], ['blow_candles', 'a', 1], ['open_present', 'a', 1], ['eat_cake', 'a', 1], ['take_photos', 'a', 1], ['throw_petals', 'a', 1], ['make_speech', 'a', 1], ['drink_juice', 'a', 1],
  ['play_guitar', 'b', 1], ['play_violin', 'b', 1], ['play_drums', 'b', 1], ['put_on_mask', 'b', 1], ['decorate_tree', 'b', 1], ['watch_fireworks', 'b', 1],
].map(([id, f, props]) => [id, { clip: id, file: 'actions_' + f, props: props ? `props/${id}.glb` : null, face: `face_actions_${f}` }]));

class Library {
  constructor() { this.src = new Map(); this.baked = new Map(); this.faces = new Map(); this.props = new Map(); this.files = new Map(); this.warned = new Set(); this.base = 'anims/'; }
  warn(...a) { const k = a.join(' '); if (!this.warned.has(k)) { this.warned.add(k); console.warn('[rig]', ...a); } }
  /** load one clip file (GLB with armature + clips) and its face json; safe to call many times */
  file(name) {
    if (!this.files.has(name)) this.files.set(name, (async () => {
      const [g, f] = await Promise.allSettled([loadGLB(`${this.base}${name}.glb`), loadJSON(`${this.base}face_${name}.json`)]);
      if (g.status === 'fulfilled') this.add(g.value.animations); else { this.warn(`clips ${name}.glb not available`); this.files.delete(name); }
      if (f.status === 'fulfilled') this.addFaces(f.value); else this.warn(`face_${name}.json not available`);
      return this;
    })()); return this.files.get(name);
  }
  add(animations) { for (const a of animations) { this.src.set(a.name, a); for (const k of [...this.baked.keys()]) if (k.startsWith(a.name + '|')) this.baked.delete(k); } }
  addFaces(json) { for (const [n, t] of Object.entries(json || {})) { try { this.faces.set(n, new FaceTrack(t)); } catch (e) { this.warn('face track', n, 'ignored:', e.message); } } }
  names() { return [...this.src.keys()]; }
  has(name) { return this.src.has(name); }
  /** baked clip for a rig (all characters share one table because the skeleton is the same) */
  clip(name, rig) { const k = name + '|' + rig.n; let c = this.baked.get(k); if (!c) { const s = this.src.get(name); if (!s) return null; c = new Clip(s, rig); this.baked.set(k, c); } return c; }
  face(name) { return this.faces.get(name) || null; }
  /** props of an action: resolves to a gltf or null */
  prop(url) { if (!this.props.has(url)) this.props.set(url, loadGLB(url).then(g => { g.scene.updateMatrixWorld(true); return g; }).catch(e => { this.warn(`${url} not available (${e.message})`); this.props.delete(url); return null; })); return this.props.get(url); }
}
export const library = new Library();
export { T };
