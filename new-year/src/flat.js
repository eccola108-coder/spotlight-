/* No WebGL on this device: the same slides with still pictures of the globe. */
import { MOOD, WORLDS } from './worlds.js';
export class FlatGlobe {
  constructor(cv, pics) { this.im = new Image(); this.im.style.cssText = 'position:absolute;pointer-events:none'; cv.replaceWith(this.im); this.pics = pics; this.flat = true; this.r = {}; this.cache = {}; }
  make(id) { const tl = { play() {}, pause() {}, duration: () => 1, progress: () => 1, isActive: () => false }; return this.cache[id] = this.cache[id] || { id, tl, toggle() {}, set() {} }; }
  put(id) { this.id = id; this.cur = this.make(id); this.im.src = this.pics[id] || this.pics.village; return this.cur; }
  show(id, o = {}) { this.put(id); o.after && o.after(); } replay() {} prepare() {} jolt() {} setPlate() {} mood() {} orbit() {} resize() {} busy() { return false; }
  slot(x, y, s) { Object.assign(this.im.style, { left: x + 'px', top: y + 'px', width: s + 'px', height: s + 'px' }); this.s = { x, y, s }; }
  circle() { const { x, y, s } = this.s; return { x: x + s / 2, y: y + s * .437, r: s * .4, s }; } hit(px, py) { const c = this.circle(); return Math.hypot(px - c.x, py - c.y) < c.r; }
  collar() { return [[-1.3, .74], [-.8, .74], [0, .92], [.8, .74], [1.3, .74]]; }
}
