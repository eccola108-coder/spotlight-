/* No WebGL on this device: the same lesson with still pictures of the house and its little worlds. */
import { PerspectiveCamera, Vector3 } from 'three';
import { House, SPOTS } from './house.js';
import { RECIPE, homeOf } from './data.js';
export class FlatHouse {
  constructor(cv, pics, place) {
    this.im = new Image(); this.im.style.cssText = 'position:absolute;pointer-events:none;object-fit:cover'; cv.replaceWith(this.im); document.body.classList.add('flat'); Object.assign(this, { pics, place, flat: true, spots: SPOTS, cam: new PerspectiveCamera(20.18, 1, .3, 160), WW: innerWidth, HH: innerHeight, cur: null, ft: null, cache: {} });
  }
  make(id) { const tl = { play() {}, pause() {}, time: () => 1, duration: () => 1, isActive: () => false }; return this.cache[id] = this.cache[id] || { id, tl, mood: 'near', loop: 0, act: tl, ...(id === 'kitchen' ? { show() {}, level() {}, oven() {}, add() {}, item: k => { const n = RECIPE.find(r => r.id === k).n; return [...Array(n)].map((_, i) => ({ home: homeOf(n, i), visible: true })); } } : {}) }; }
  put(id) { this.id = id; this.cur = this.make(id); if (this.sl) this.draw(); return this.cur; }
  leave() { this.cur = this.id = null; }
  clear() {}
  /* the same camera as in the 3D house, only to know where things are */
  aim() { const v = this.v, D = 6.6 * v.span / 2.35, c = this.cam; c.position.set(v.x, v.y + Math.sin(v.el) * D, v.z + Math.cos(v.el) * D); c.lookAt(v.x, v.y, v.z); c.setViewOffset(v.ss, v.ss, -v.sx, -v.sy, this.WW, this.HH); c.updateMatrixWorld(); }
  px(p) { const q = p.clone().project(this.cam); return [(q.x + 1) / 2 * this.WW, (1 - q.y) / 2 * this.HH]; }
  rect(id) { return House.prototype.rect.call(this, id); }
  local(id, x, y, z = 0) { const s = this.spots[id]; return this.px(new Vector3(s.x + x, s.y + y, (s.z || 0) + z)); }
  go(id, [sx, sy, ss], d, done) { this.sl = { id, sx, sy, ss }; this.v = { ...House.prototype.shot.call(this, id), sx, sy, ss }; this.aim(); this.draw(); done && done(); return 0; }
  draw() { const { id, sx, sy, ss } = this.sl, s = this.spots[id], win = s && s.leaf, r = win || s && s.blind ? this.rect(id) : { x: sx, y: sy, w: ss, h: ss }; this.im.src = this.pics[this.id && s ? this.id : 'house'] || this.pics.house || ''; Object.assign(this.im.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px', borderRadius: s ? '26px' : '0' }); }
  resize(w, h) { this.WW = w; this.HH = h; if (this.sl) { this.aim(); this.draw(); } }
  replay() {} mood() {} prepare() {} open() {} shut() {} fold() {} blindDown() {} closeAll() {} rest() {} fire() {} busy() { return false; }
}
