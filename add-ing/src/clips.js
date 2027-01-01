// The pictures: bare wood → a wave of paint → movement. The frames arrive as one packed block per verb.
import { CLIPS } from './data.js';
const raw = {}, wait = {}, ready = {}, order = [];
window.D = (name, b64) => { raw[name] = b64; wait[name]?.(); };      // called by the data scripts at the end of the page
const arrived = n => raw[n] ? Promise.resolve() : new Promise(r => { const o = wait[n]; wait[n] = () => { o?.(); r(); }; });

function parts(b64) {
  const s = atob(b64), u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  const dv = new DataView(u.buffer), n = dv.getUint32(0, true), L = [];
  for (let i = 0, p = 4 + 4 * n; i < n; i++) { const k = dv.getUint32(4 + 4 * i, true); L.push(new Blob([u.subarray(p, p + k)], { type: 'image/webp' })); p += k; }
  return L;
}
async function bitmap(blob) {
  if (window.createImageBitmap) try { return await createImageBitmap(blob); } catch (e) { /* below */ }
  const im = new Image(); im.src = URL.createObjectURL(blob); await im.decode(); return im;
}
export function clip(name) {
  const at = order.indexOf(name);
  if (at >= 0) order.splice(at, 1);
  order.push(name);
  while (order.length > 3) { const old = order.shift(); ready[old]?.then(c => c.all.forEach(b => b.close?.())); delete ready[old]; }
  return ready[name] ||= (async () => {
    await arrived(name);
    const L = parts(raw[name]), c = { name, ...CLIPS[name], all: [], frames: [] };
    // every picture is a pair: the toy and, as a small soft layer, its shadow
    const m = L.length / 2, pair = async i => { const [f, s] = await Promise.all([bitmap(L[i]), bitmap(L[i + m])]); c.all.push(f, s); return { f, s }; };
    c.raw = await pair(0);
    c.first = pair(c.still + 1).then(p => { c.frames[c.still] = p; });            // the still of the painted toy comes first
    c.rest = (async () => { await c.first; for (let i = 0; i < c.n; i++) c.frames[i] ||= await pair(i + 1); c.full = true; })();
    return c;
  })();
}

export class Player {
  constructor(cv) { this.cv = cv; this.c = cv.getContext('2d'); this.a = document.createElement('canvas'); this.b = document.createElement('canvas'); this.mode = 'off'; }
  async show(name, live) {
    this.mode = 'off'; this.want = name;
    const c = await clip(name);
    if (this.want !== name) return;
    if (live) await c.first;
    if (this.want !== name) return;
    this.clip = c; this.mode = live ? 'live' : 'raw'; this.t0 = performance.now() - (live ? c.still / c.fps * 1000 : 0); this.held = live && !c.full; this.in0 = performance.now(); this.paused = false; this.dirty = true;
  }
  async wake() {
    const c = this.clip; if (!c) return;
    await c.first;
    if (this.clip !== c) return;
    this.held = !c.full;
    this.mode = 'wipe'; this.t0 = performance.now();
  }
  again() {                                       // the full action once more, from its beginning
    const n = performance.now(); this.paused = 0;
    if (this.mode === 'live' && !this.held && this.clip.mode !== 'loop') { this.t0 = n; this.last = -1; }
  }
  toggle() { if (this.mode !== 'live') return; const n = performance.now(); if (this.paused) { this.t0 += n - this.paused; this.paused = 0; } else this.paused = n; }
  hide() { this.want = null; this.mode = 'off'; this.clip = null; this.c.clearRect(0, 0, this.cv.width, this.cv.height); }
  put(ctx, im, al = 1) { ctx.globalAlpha = al; ctx.drawImage(im.s, 0, 0, this.cv.width, this.cv.height); ctx.drawImage(im.f, 0, 0, this.cv.width, this.cv.height); ctx.globalAlpha = 1; }
  draw(now) {
    const { c, cv, clip: k } = this;
    if (!k || this.mode === 'off') return false;
    const fade = Math.min(1, (now - this.in0) / 260), W = cv.width, H = cv.height;
    if (this.mode === 'raw') {
      if (!this.dirty && fade >= 1 && this.full) return false;
      c.clearRect(0, 0, W, H); this.put(c, k.raw, fade); this.full = fade >= 1; this.dirty = false; return true;
    }
    this.full = false;
    if (this.mode === 'wipe') {
      const u = Math.min(1, (now - this.t0) / 850), R = (u * u * (3 - 2 * u)) * W * 1.25 + 1, ox = W * .98, oy = H * .52;
      for (const m of [this.a, this.b]) if (m.width !== W || m.height !== H) { m.width = W; m.height = H; }
      const A = this.a.getContext('2d'), B = this.b.getContext('2d');
      const g = B.createRadialGradient(ox, oy, Math.max(0, R - W * .10), ox, oy, R);
      g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
      for (const [x, im, op] of [[A, k.frames[k.still], 'destination-in'], [B, k.raw, 'destination-out']]) {
        x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); this.put(x, im);
        x.globalCompositeOperation = op; x.fillStyle = g; x.fillRect(0, 0, W, H);
      }
      c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'lighter'; c.drawImage(this.a, 0, 0); c.drawImage(this.b, 0, 0); c.globalCompositeOperation = 'source-over';
      if (u >= 1) { this.mode = 'live'; this.in0 = 0; this.t0 = now - (k.mode === 'loop' ? k.still : k.n - 1) / k.fps * 1000; }
      return true;
    }
    if (this.held) {                             // not every frame is here yet: wait on the still
      if (!k.full) { if (this.last !== -2 || fade < 1) { c.clearRect(0, 0, W, H); this.put(c, k.frames[k.still], fade); } this.last = fade < 1 ? -1 : -2; return true; }
      this.held = false; this.t0 = now - (k.mode === 'loop' ? k.still : k.n - 1) / k.fps * 1000;
    }
    const t = ((this.paused || now) - this.t0) / 1000;
    let f, al = 1;
    if (k.mode === 'loop') f = Math.floor(t * k.fps) % k.n;
    else {                                       // play once, rest, begin again
      const dur = k.n / k.fps, full = dur + 2.1, u = t % full;
      f = Math.min(k.n - 1, Math.floor(u * k.fps));
      if (t > full - .3) al = Math.min(1, u / .25, 1);
      al = Math.min(al, Math.max(0, (full - u) / .25));
    }
    if (f === this.last && al === 1 && this.lastAl === 1 && fade >= 1) return false;
    this.last = f; this.lastAl = al;
    c.clearRect(0, 0, W, H); this.put(c, k.frames[f] || k.raw, al * fade);
    return true;
  }
}
