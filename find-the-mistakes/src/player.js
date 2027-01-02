// The pictures: one whole picture and, for every frame, only the part that differs from it. First the chain of events (once), then a loop.
// Frames are decoded a little ahead and thrown away behind, so that a tablet never holds more than it needs. (The same player as in correct-order/.)
import { CLIPS } from './data.js';
export const raw = {}, wait = {}, AHEAD = 8;
window.D = (name, b64) => { raw[name] = b64; wait[name]?.(); };      // called by the data scripts at the end of the page
export const arrived = n => raw[n] ? Promise.resolve() : new Promise(r => { const o = wait[n]; wait[n] = () => { o?.(); r(); }; });
export function parts(b64) {
  const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  const dv = new DataView(u.buffer), n = dv.getUint32(0, true), L = [];
  for (let i = 0, p = 4 + 4 * n; i < n; i++) { const k = dv.getUint32(4 + 4 * i, true); L.push(new Blob([u.subarray(p, p + k)], { type: 'image/webp' })); p += k; }
  return L;
}
export async function bitmap(blob) {
  if (window.createImageBitmap) try { return await createImageBitmap(blob); } catch (e) { /* below */ }
  const im = new Image(); im.src = URL.createObjectURL(blob); await im.decode(); return im;
}

class Clip {
  constructor(name) { this.name = name; this.m = CLIPS[name]; this.fr = new Map(); this.way = new Set(); }
  open() { return this.up ||= (async () => { await arrived(this.name); this.L = parts(raw[this.name]); delete raw[this.name]; this.still = await bitmap(this.L[0]); })(); }
  has(f) { return !f || !this.m.box[f] || this.fr.has(f); }
  need(f) { if (this.has(f) || this.way.has(f)) return; this.way.add(f); bitmap(this.L[f]).then(b => { this.way.delete(f); this.fr.set(f, b); }, () => this.way.delete(f)); }
  next(f) { return f + 1 < this.m.n ? f + 1 : this.m.nc; }
  ahead(f, n = AHEAD) { for (let i = 0; i <= n; i++, f = this.next(f)) this.need(f); }
  keep(ok) { for (const [f, b] of this.fr) if (!ok(f)) { b.close?.(); this.fr.delete(f); } }
}
const clips = {}, get = n => clips[n] ||= new Clip(n);
export const ready = name => get(name).open();                        // in advance: unpack, decode the still picture
export const warm = name => get(name).open().then(() => get(name).ahead(1));

export class Player {
  constructor(cv) { this.cv = cv; this.c = cv.getContext('2d'); this.f = 0; this.play = false; this.dirty = true; }
  // how: 'still' the quiet room, 'run' the chain of events and then the loop, 'loop' only the loop
  async put(name, how = 'still', loops = 8) {
    const key = this.key = {}, c = get(name); await c.open(); if (this.key !== key) return false;
    if (this.k && this.k !== c) this.k.keep(() => false);
    const m = c.m; if (this.cv.width !== m.w) { this.cv.width = m.w; this.cv.height = m.h; } this.k = c; this.how = how; this.loops = loops; this.dirty = true;
    this.f = how === 'loop' ? m.nc : 0; this.t = 0; this.last = 0; this.play = how !== 'still'; if (this.play) c.ahead(this.f); return true;
  }
  off() { this.key = null; this.play = false; this.k?.keep(() => false); this.k = null; }
  draw(now) {
    const k = this.k; if (!k) return;
    if (this.play) {
      const m = k.m; if (!this.last) { if (k.has(k.next(this.f))) this.last = now; } else {
        this.t += Math.min(.25, (now - this.last) / 1000) * m.fps; this.last = now;
        while (this.t >= 1) {
          const n = k.next(this.f); if (!k.has(n)) { k.ahead(this.f); this.t = Math.min(this.t, 1); break; }        // not decoded yet: this frame stays a moment longer
          this.t--; this.f = n; this.dirty = true; this.onFrame?.(n); if (n === m.nc) { this.loops--; k.keep(f => f >= m.nc); }
          k.ahead(n); if (n < m.nc) k.keep(f => f >= n || f >= m.nc);
          if (this.loops < 0 && n === m.nc + m.at) { this.play = false; break; }
        }
      }
    }
    if (!this.dirty || !k.has(this.f)) return; this.dirty = false;
    const c = this.c, b = k.m.box[this.f]; c.drawImage(k.still, 0, 0); if (this.f && b) c.drawImage(k.fr.get(this.f), b[0], b[1]); this.onDraw?.();
  }
}
