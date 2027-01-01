// The red pen: strokes are kept for every page in stage units, so they survive a turn of the page and a resize.
export class Ink {
  constructor(cv, changed) { this.cv = cv; this.c = cv.getContext('2d'); this.pages = {}; this.key = ''; this.changed = changed; }
  get list() { return this.pages[this.key] ||= []; }
  size(w, h, k, x, y) { this.cv.width = w; this.cv.height = h; this.k = k; this.x = x; this.y = y; this.draw(); }
  page(key) { this.cur = null; this.key = key; this.draw(); this.changed(this.list.length > 0); }
  start(p) { this.cur = [p]; this.list.push(this.cur); this.dot(p); this.changed(true); }
  move(p) {
    const s = this.cur; if (!s) return;
    const q = s[s.length - 1];
    if (Math.hypot(p.x - q.x, p.y - q.y) < 1.2) return;
    s.push(p); this.seg(s, s.length - 1);
  }
  end() { this.cur = null; }
  cancel() { if (!this.cur) return; this.list.splice(this.list.indexOf(this.cur), 1); this.cur = null; this.draw(); this.changed(this.list.length > 0); }
  clear() { this.pages[this.key] = []; this.cur = null; this.draw(); this.changed(false); }
  clearAll() { this.pages = {}; this.cur = null; this.draw(); this.changed(false); }
  set() { const c = this.c; c.setTransform(this.k, 0, 0, this.k, this.x, this.y); c.strokeStyle = c.fillStyle = '#e0261c'; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round'; }
  dot(p) { this.set(); this.c.beginPath(); this.c.arc(p.x, p.y, 2.5, 0, 7); this.c.fill(); }
  seg(s, i) {
    this.set(); const c = this.c, a = s[i - 1], b = s[i], z = s[i - 2] || a;
    c.beginPath(); c.moveTo((z.x + a.x) / 2, (z.y + a.y) / 2); c.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2); c.lineTo(b.x, b.y); c.stroke();
  }
  draw() {
    this.c.setTransform(1, 0, 0, 1, 0, 0); this.c.clearRect(0, 0, this.cv.width, this.cv.height);
    for (const s of this.list) { this.dot(s[0]); for (let i = 1; i < s.length; i++) this.seg(s, i); }
  }
}
