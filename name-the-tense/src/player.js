// The little worlds: bare wood → a wave of paint → movement. A clip is one whole picture and, for every frame, only the part that differs.
import { CLIPS } from './data.js';
const raw = {}, wait = {}, ready = {}, order = [];
window.D = (name, b64) => { raw[name] = b64; wait[name]?.(); };      // called by the data scripts at the end of the page
const arrived = n => raw[n] ? Promise.resolve() : new Promise(r => { const o = wait[n]; wait[n] = () => { o?.(); r(); }; });
const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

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
// decoded pictures are big: only as many clips stay as a tablet carries easily
const ROOM = 260e6, bytes = n => { const c = CLIPS[n]; return 4 * ((c.raw ? 4 : 2) * c.w * c.h + c.box.reduce((s, b) => s + (b ? b[2] * b[3] : 0), 0)); };
export function clip(name) {
  const at = order.indexOf(name);
  if (at >= 0) order.splice(at, 1);
  order.push(name);
  while (order.length > 3 && order.reduce((s, n) => s + bytes(n), 0) > ROOM) { const old = order.shift(), c = ready[old]; delete ready[old]; c?.then(c => c.rest).then(() => c).then(c => { c.fr.forEach(b => b?.close?.()); }).catch(() => {}); }
  return ready[name] ||= (async () => {
    await arrived(name);
    const L = parts(raw[name]), c = { name, ...CLIPS[name], fr: [] }, W = c.w, H = c.h;
    const whole = async (a, b) => {                                  // a picture on its soft shadow
      const [f, s] = await Promise.all([bitmap(a), bitmap(b)]), sh = sheet(W, H), x = sh.getContext('2d'), im = sheet(W, H), y = im.getContext('2d');
      x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, W, H); y.drawImage(sh, 0, 0); y.drawImage(f, 0, 0); f.close?.(); s.close?.(); return { im, sh };
    };
    let k = 2; c.still = await whole(L[0], L[1]);
    if (c.raw) { c.wood = await whole(L[2], L[3]); k = 4; }
    c.rest = (async () => { for (let i = 0; i < c.n; i++) c.fr[i] = await bitmap(L[k + i]); c.full = true; return c; })();
    return c;
  })();
}

export class Player {
  constructor(cv) { this.cv = cv; this.c = cv.getContext('2d'); this.mode = 'off'; this.tint = 0; }
  fit(c) { if (this.cv.width !== c.w || this.cv.height !== c.h) { this.cv.width = c.w; this.cv.height = c.h; } }
  async show(name, how, wood) {                     // how: 'wood' | 'live'
    const key = this.want = name + how + Math.random(); this.mode = 'off'; this.tint = this.tinted = 0;
    const c = await clip(how === 'wood' ? wood || name : name);
    if (this.want !== key) return;
    this.fit(c); this.clip = c; this.in0 = performance.now(); this.whole = true; this.list = null; this.name = name; this.paused = 0;
    if (how === 'wood') { this.mode = 'wood'; return; }
    this.play(c, c.mode === 'intro' ? c.intro : c.mode === 'loop' ? 0 : c.n - 1);
  }
  // the paint runs over the wood; then the clip itself begins
  async wake() {
    const a = this.clip, name = this.name, key = this.want; if (!a || this.mode !== 'wood') return;
    this.mode = 'wipe'; this.t0 = performance.now(); this.next = null;
    const c = await clip(name); if (this.want !== key) return;
    await c.rest; if (this.want === key) this.next = c;
  }
  play(c, from = 0) { this.clip = c; this.mode = 'live'; this.t0 = performance.now() - from / c.fps * 1000; this.last = -1; this.whole = true; this.back = false; }
  again() { if (this.mode === 'live' && this.clip.mode === 'replay' && !this.back) { this.snap(); this.play(this.clip, 0); } }
  // time runs backwards, then the thing happens once more
  rewind(ms, tint) { this.tint = tint; if (this.mode !== 'live') return; this.back = { t0: performance.now(), ms, n: this.clip.mode === 'replay' ? this.clip.n - 1 : Math.round(ms / 1000 * this.clip.fps * 1.7), f0: Math.max(0, this.last) }; this.last = -1; }
  // the same game in every season
  async seasons(names, rounds, turn) {
    const key = this.want, L = await Promise.all(names.map(n => clip(n).then(c => c.rest)));
    if (this.want !== key || this.mode !== 'live') return;
    this.list = { L, left: rounds * L.length, turn, i: 0 }; this.t0 = performance.now(); this.last = -1;
  }
  toggle() { if (this.mode !== 'live' || this.back || this.list) return; const n = performance.now(); if (this.paused) { this.t0 += n - this.paused; this.paused = 0; } else this.paused = n; }
  hide() { this.want = null; this.mode = 'off'; this.clip = null; this.c.clearRect(0, 0, this.cv.width, this.cv.height); }

  snap() { const o = this.old ||= sheet(1, 1); if (o.width !== this.cv.width || o.height !== this.cv.height) { o.width = this.cv.width; o.height = this.cv.height; } const x = o.getContext('2d'); x.clearRect(0, 0, o.width, o.height); x.drawImage(this.cv, 0, 0); this.mix0 = performance.now(); this.whole = true; }
  warm(x, y, w, h) { if (!this.tinted) return; const c = this.c; c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(226,158,82,${this.tinted})`; c.fillRect(x, y, w, h); c.globalCompositeOperation = 'source-over'; }
  full(im, al = 1) { const c = this.c; c.clearRect(0, 0, this.cv.width, this.cv.height); c.globalAlpha = al; c.drawImage(im, 0, 0); c.globalAlpha = 1; }
  frame(k, f) {
    const c = this.c, b = k.box[f], o = this.was;
    if (this.whole || this.wasOf !== k) { this.full(k.still.im); this.warm(0, 0, k.w, k.h); this.whole = false; }
    else if (o) { c.clearRect(...o); c.drawImage(k.still.im, ...o, ...o); this.warm(...o); }
    this.was = null; this.wasOf = k;
    if (b && k.fr[f]) { c.clearRect(...b); c.drawImage(k.still.sh, ...b, ...b); c.drawImage(k.fr[f], b[0], b[1]); this.warm(...b); this.was = b; }
  }
  draw(now) {
    const k = this.clip, c = this.c; if (!k || this.mode === 'off') return;
    const fade = Math.min(1, (now - this.in0) / 260), W = this.cv.width, H = this.cv.height;
    if (this.mode === 'wood') { if (!this.whole) return; this.full((k.wood || k.still).im, fade); this.whole = fade < 1; return; }
    if (this.mode === 'wipe') {
      const u = Math.min(1, (now - this.t0) / 900), R = (u * u * (3 - 2 * u)) * W * 1.25 + 1, ox = W * .98, oy = H * .52;
      const A = this.a ||= sheet(1, 1), B = this.b ||= sheet(1, 1); for (const m of [A, B]) if (m.width !== W || m.height !== H) { m.width = W; m.height = H; }
      const g = c.createRadialGradient(ox, oy, Math.max(0, R - W * .10), ox, oy, R); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
      for (const [m, im, op] of [[A, k.still.im, 'destination-in'], [B, (k.wood || k.still).im, 'destination-out']]) { const x = m.getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(im, 0, 0); x.globalCompositeOperation = op; x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; }
      c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'lighter'; c.drawImage(A, 0, 0); c.drawImage(B, 0, 0); c.globalCompositeOperation = 'source-over';
      if (u >= 1 && this.next) { const n = this.next; if (n !== k) this.fit(n); this.snap(); this.play(n, n === k && n.mode === 'loop' ? n.at : 0); }
      return;
    }
    if (!k.full) { if (this.whole || fade < 1) { this.full(k.still.im, fade); this.whole = fade < 1; } this.t0 = now - (k.mode === 'intro' ? k.intro : 0) / k.fps * 1000; return; }
    // — live —
    if (this.tinted !== this.tint) { this.tinted += Math.max(-.02, Math.min(.02, this.tint - this.tinted)); this.whole = true; }
    const t = ((this.paused || now) - this.t0) / 1000; let f, q = k;
    if (this.back) {
      const b = this.back, u = (now - b.t0) / b.ms;
      if (u >= 1) { this.back = null; this.snap(); this.t0 = now; this.last = -1; f = k.mode === 'intro' ? k.intro : 0; if (f) this.t0 -= f / k.fps * 1000; }
      else { const e = u * u * (3 - 2 * u); f = k.mode === 'replay' ? Math.round(b.n * (1 - e)) : ((Math.round(b.f0 - b.n * e) - (k.intro || 0)) % (k.n - (k.intro || 0)) + (k.n - (k.intro || 0)) * 9) % (k.n - (k.intro || 0)) + (k.intro || 0); }
    } else if (this.list) {
      const s = this.list, j = Math.floor(t * k.fps / 12);
      if (j !== s.i) { this.snap(); s.i = j; if (j >= s.left) { this.list = null; this.t0 = now - s.L[0].from / k.fps * 1000; this.last = -1; s.turn(0, true); return; } s.turn(j % s.L.length); }
      q = s.L[s.i % s.L.length]; f = q.from + Math.floor(t * k.fps) % 12;
    } else if (k.mode === 'loop') f = Math.floor(t * k.fps) % k.n;
    else if (k.mode === 'intro') { f = Math.floor(t * k.fps); if (f >= k.n) f = k.intro + (f - k.intro) % (k.n - k.intro); }
    else { const dur = k.n / k.fps + 3.2, u = t % dur, r = Math.floor(t / dur); if (r !== this.round) { if (r > (this.round || 0) && this.last >= 0) this.snap(); this.round = r; } f = Math.min(k.n - 1, Math.floor(u * k.fps)); }
    const mix = this.mix0 ? 1 - (now - this.mix0) / 300 : 0;
    if (f === this.last && q === this.lastOf && !this.whole && mix <= 0 && fade >= 1 && !this.mixed) return;
    if (mix > 0 || this.mixed) this.whole = true;
    this.last = f; this.lastOf = q; this.frame(q, f); this.mixed = mix > 0;
    if (mix > 0) {                                  // the old picture melts away over the new one
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = mix; c.drawImage(this.old, 0, 0); c.globalAlpha = 1;
    } else this.mix0 = 0;
  }
}
