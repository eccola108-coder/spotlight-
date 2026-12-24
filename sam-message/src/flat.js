/* No WebGL on this device: the same pages with still pictures of the town. */
import gsap from 'gsap';
export class FlatTown {
  constructor(cv, pics) { this.im = new Image(); this.im.id = 'town'; this.im.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;pointer-events:none'; cv.replaceWith(this.im); this.cv = this.im; this.pics = pics; this.flat = true; this.S = {}; this.c = {}; this.p = Object.fromEntries(['lucy', 'sam', 'ben'].map(k => [k, { st: { s: .5 } }])); this.table = { brew() {} }; this.clock = { set() {} }; }
  pic(n) { this.im.src = this.pics[n] || this.pics.cover || ''; }
  shotOf() { return { at: [0, 0, 0], az: 0, el: 0, w: 1, h: 1 }; }
  tl() { return gsap.timeline(); } wave() { return gsap.timeline(); } jump() { return gsap.timeline(); } to() {} put() {} reset() {} stir() {} shot() {} slot(x, y, w, h) { this.win = [x + 14, y + 4, w - 28, h - 24]; this.frame(this.win, 34); } glide() {} halt() {} resize() {} act() {}
  frame(b, r) { if (b) Object.assign(this.im.style, { left: b[0] + 'px', top: b[1] + 'px', width: b[2] + 'px', height: b[3] + 'px', borderRadius: r + 'px' }); }
  inside() { return true; }
}
