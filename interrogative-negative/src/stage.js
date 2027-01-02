// The toy theatre: a play on the stage, the velvet curtain, the shadows on it and the arch in front, all drawn on one canvas.
// A play is one whole picture and, for every frame, only the part that differs from it.
import { CLIPS } from './data.js';
const raw = {}, wait = {}, ready = {}, order = [], SET = CLIPS.set;
window.D = (name, b64) => { raw[name] = b64; wait[name]?.(); };      // called by the data scripts at the end of the page
const arrived = n => raw[n] ? Promise.resolve() : new Promise(r => { const o = wait[n]; wait[n] = () => { o?.(); r(); }; });
const clamp = x => Math.max(0, Math.min(1, x)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };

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
// decoded pictures are big: only as many plays stay as a tablet carries easily
const ROOM = 250e6, bytes = n => { const c = CLIPS[n]; return 4 * (c.w * c.h * (1 + c.sh * .16) + c.box.reduce((s, b) => s + (b ? b[2] * b[3] : 0), 0)); };
let used = () => [];
export function clip(name) {
  const at = order.indexOf(name); if (at >= 0) order.splice(at, 1); order.push(name);
  for (const old of order.filter(n => n !== name && !used().includes(n))) {          // never the play that stands on the stage or is just being put there
    if (order.length < 4 || order.reduce((s, n) => s + bytes(n), 0) < ROOM) break;
    order.splice(order.indexOf(old), 1); const c = ready[old]; delete ready[old]; c?.then(c => c.rest).then(c => { [c.still, ...c.fr, ...c.sh].forEach(b => b?.close?.()); }).catch(() => {});
  }
  return ready[name] ||= (async () => {
    await arrived(name); const L = parts(raw[name]), m = CLIPS[name], c = { ...m, name, fr: [], sh: [] };
    c.still = await bitmap(L[0]);
    c.rest = (async () => { for (let i = 1; i < L.length; i += 8) (await Promise.all(L.slice(i, i + 8).map(bitmap))).forEach((b, k) => { const j = i + k - 1; if (j < m.n) c.fr[j] = b; else c.sh[j - m.n] = b; }); c.full = true; return c; })();
    return c;
  })();
}

export class Theatre {
  constructor(cv) {
    this.cv = cv; this.c = cv.getContext('2d'); cv.width = SET.w; cv.height = SET.h;
    this.shut = { a: 1, b: 1, t0: 0, ms: 1 }; this.night = { a: 0, b: 0, t0: 0, ms: 1 }; this.flash = 0; this.dirty = true; this.cur = null; this.ghost = null; this.loops = 0;
    this.need = {}; used = () => [this.cur?.name, this.ghost?.c.name, this.need.play, this.need.shade];
    this.up = (async () => { await arrived('set'); const L = await Promise.all(parts(raw.set).map(bitmap)); this.arch = L[0]; this.cloth = L.slice(1); this.dirty = true; this.onUp?.(); })();
  }
  val(o, now) { return o.a + (o.b - o.a) * ease((now - o.t0) / o.ms); }
  move(o, to, ms) { const n = performance.now(); o.a = this.val(o, n); o.b = to; o.t0 = n; o.ms = Math.max(1, ms); this.dirty = true; }
  // which play stands on the stage; loops: how often it runs before it comes to rest (Infinity: on and on)
  async put(name, loops = 0) {
    const key = this.want = name + Math.random(); this.need.play = name; const c = await clip(name); if (this.want !== key) return;
    this.cur = c; this.loops = loops; this.t0 = performance.now(); this.f = -1; this.dirty = true;
    c.rest.then(() => { if (this.cur === c && this.want === key) { this.t0 = performance.now(); this.dirty = true; } });
  }
  again(loops = 2) { if (this.cur) { this.loops = loops; this.t0 = performance.now(); this.dirty = true; } }
  close(ms = 1100) { this.move(this.shut, 1, ms); this.move(this.night, 1, ms); }
  open(ms = 1100) { this.ghost = null; this.move(this.shut, 0, ms); this.move(this.night, 0, ms * .8); }
  set(shut) { Object.assign(this.shut, { a: shut, b: shut, t0: 0, ms: 1 }); Object.assign(this.night, { a: shut, b: shut, t0: 0, ms: 1 }); this.ghost = null; this.dirty = true; }
  // somebody is behind the curtain: the shadows move a few times, then stand still
  async shadows(name, loops = 3) { const key = this.sw = name + Math.random(); this.need.shade = name; const c = await clip(name); await c.rest; if (this.sw !== key || this.shut.b !== 1) return; this.ghost = { c, t0: performance.now(), loops }; this.dirty = true; }
  hide() { this.want = this.sw = null; this.need = {}; this.cur = this.ghost = null; this.dirty = true; }
  get moving() { const n = performance.now(); return n < this.shut.t0 + this.shut.ms; }

  which(c, t0, loops, now) {                        // the frame of a play at this moment; it comes to rest in its best pose
    const t = Math.max(0, now - t0) / 1000 * c.fps, rest = c.mode === 'once' ? c.n - 1 : c.at; if (!loops || !c.full) return [c.mode === 'once' && loops ? 0 : rest, !loops];
    if (c.mode === 'once') return [Math.min(c.n - 1, Math.floor(t)), t >= c.n - 1];
    const f = Math.floor(t) + c.at, end = loops * c.n; return Math.floor(t) >= end ? [rest, true] : [f % c.n, false];
  }
  draw(now) {
    const s = this.val(this.shut, now), dark = this.val(this.night, now), k = this.cur, g = this.ghost, c = this.c, S = SET;
    let f = -1, gf = -1; if (k && s < .999) [f] = this.which(k, this.t0, this.loops, now); if (g && s > .6) [gf] = this.which({ ...g.c, n: g.c.sh.length, mode: 'loop', at: 0 }, g.t0, g.loops, now);
    const ga = g ? clamp((now - g.t0) / 500) * clamp((s - .7) / .3) : 0, sig = `${s.toFixed(4)}|${dark.toFixed(3)}|${f}|${gf}|${ga.toFixed(2)}|${k?.name}|${k?.full}`;
    if (sig === this.sig && !this.dirty) return; this.sig = sig; this.dirty = false;
    if (!this.arch) return;
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    if (s < .999) {
      if (k) { c.drawImage(k.still, S.x, S.y); const b = k.box[f]; if (f >= 0 && b && k.fr[f]) c.drawImage(k.fr[f], S.x + b[0], S.y + b[1]); } else { c.fillStyle = '#3c2a3c'; c.fillRect(S.x, S.y, S.hw, S.hh); }
      if (dark > .002) { c.fillStyle = `rgba(28,18,58,${.50 * dark})`; c.fillRect(S.x, S.y, S.hw, S.hh); }
    }
    this.velvet(s);
    if (s > .5 && dark > .002) {                    // the house lights are down, one warm lamp burns behind the curtain
      const a = dark * clamp((s - .5) * 2), x = S.x + S.hw / 2, y = S.y + S.hh * .56;
      c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgba(92,62,120,${.52 * a})`; c.fillRect(S.x, S.y, S.hw, S.hh);
      if (g) {
        c.globalCompositeOperation = 'screen'; const L = c.createRadialGradient(x, y, 20, x, y, S.hw * .56); L.addColorStop(0, `rgba(255,190,112,${.72 * ga})`); L.addColorStop(.55, `rgba(246,140,80,${.50 * ga})`); L.addColorStop(1, 'rgba(200,70,50,0)'); c.fillStyle = L; c.fillRect(S.x, S.y, S.hw, S.hh);
        const b = g.c.sh[Math.max(0, gf)]; if (b) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = .70 * ga; c.imageSmoothingQuality = 'high'; const q = 1.05; c.drawImage(b, x - S.hw * q / 2, S.y + S.hh - S.hh * q + 6, S.hw * q, S.hh * q); c.globalAlpha = 1; }
      }
      c.globalCompositeOperation = 'source-over';
    }
    // the arch stands in front of everything; outside it the picture is clear
    c.globalCompositeOperation = 'source-over'; this.clearAround(); c.drawImage(this.arch, 0, 0);
  }
  clearAround() { const S = SET, c = this.c, x1 = S.x + S.hw, y1 = S.y + S.hh; c.clearRect(0, 0, S.w, S.y); c.clearRect(0, y1, S.w, S.h - y1); c.clearRect(0, 0, S.x, S.h); c.clearRect(x1, 0, S.w - x1, S.h); }
  // fourteen pictures of the cloth; between two of them each half is stretched a little, so that it glides
  velvet(s) {
    const L = this.cloth, n = L.length - 1, i = Math.round(s * n), im = L[i], S = SET, c = this.c, wide = t => .035 + .465 * ease(t) + .065 * (1 - ease(t)), q = wide(s) / wide(i / n), h = im.width / 2;
    const w = S.hw / 2 * q; c.drawImage(im, 0, 0, h, im.height, S.x, S.y, w, S.hh); c.drawImage(im, h, 0, h, im.height, S.x + S.hw - w, S.y, w, S.hh);
  }
}
