// A picture that lives: dusk at first, every right word wakes its own part of it, the whole sentence wakes the rest and
// the people begin to move. A finger turns the view a little. Drawing is done in gl.js; small effects lie above it.
import { stage } from './stage.js';
import { el, clamp, RM } from './util.js';
import { picture, assetURL } from './assets.js';
import { makeEffect } from './fx.js';
import { initGL, texture, update, forget, addView, dropView, draw, place, ease, onRestored } from './gl.js';

export const SCENES = {};
export function initScenes(list) { list.forEach((s) => (SCENES[s.id] = s)); }
const U = 1600; // pictures are 1600 units wide
const BACK = { leaves: 0, fireworks: 1 }; // effects that are seen through the window, 1 = light is added
const frame = () => new Promise((r) => requestAnimationFrame(r));
const inline = async (src) => { const im = new Image(); im.src = src; try { await im.decode(); } catch (e) { return null; } return im; };
function small(im) { const c = document.createElement('canvas'); c.width = 240; c.height = 150; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 240, 150); return g.getImageData(0, 0, 240, 150).data; }

export class SceneView {
  constructor(id, host, { alive = false, fade = 480, lit = [] } = {}) {
    const s = (this.s = SCENES[id] || SCENES.cover); this.id = id; this.host = host; this.dead = false; this.isAlive = alive || !s.bw;
    this.U = U; this.PH = (U * s.pic[1]) / s.pic[0]; this.amp = (s.amp || 0) / U; this.d0 = s.d0 == null ? 0.5 : s.d0; this.zoom = 1;
    this.tex = null; this.cam = null; this.to = null; this.opacity = 0; this.fadeMs = RM ? 120 : fade; this.levels = new Float32Array(7); this.lamps = [null, null, null, null, null, null, null];
    this.wave = [0.5, 0.5, 0]; this.turnX = this.turnY = 0; this.aimX = this.aimY = 0; this.held = false; this.sway = null; this.flash = [0, 0, 0]; this.fx = []; this.loop = null; this.loopTex = null; this.last = 0; this.playing = false;
    if (this.isAlive) this.levels[0] = 1; else lit.forEach((k) => (this.levels[k] = 1));
    this.node = el('div', 'scene', host); this.node.style.transitionDuration = this.fadeMs + 'ms'; this.camEl = el('div', 'cam', this.node); this.camEl.style.width = U + 'px'; this.camEl.style.height = this.PH + 'px'; this.fxBox = el('div', 'layer fx', this.camEl);
    this.gl = initGL(); this.ready = this.load();
  }
  async load() {
    const s = this.s; if (!this.gl) return this.plain();
    const a = this.isAlive, list = a ? ['ba', 'fa', 'geo', 'mb', 'mf'] : ['bw', 'fw', 'geo', 'mb', 'mf'], full = Promise.all(list.map((k) => picture(s[k])));
    const quick = new Promise((r) => setTimeout(r, 240)); let done = false; full.then(() => (done = true)); await Promise.race([full, quick]);
    if (this.dead) return;
    if (!done) { const im = await inline((!a && s.dusk) || s.thumb); if (this.dead) return; if (im && !done) { this.tex = { ba: texture(im) }; this.appear(); } }
    const ims = await full; if (this.dead) return;
    const T = {}; list.forEach((k, i) => { if (ims[i]) T[k] = texture(ims[i], k === 'mb' || k === 'mf'); }); this.maps = [ims[3] && small(ims[3]), ims[4] && small(ims[4])];
    if (this.tex) forget(Object.values(this.tex)); this.tex = T; this.appear(); this.prepared = this.prepare();
  }
  appear() { if (this.shown) return draw(); this.shown = true; this.t0 = 0; this.node.classList.add('on'); addView(this); if (!RM && this.amp) this.sway = { t: 0, ms: 2600, a: 0.55, n: 0.5, end: 0 }; }
  // no WebGL: the two warm or dusky layers one over the other
  async plain() {
    const s = this.s, put = async (k, box) => { const im = await picture(s[k]); if (im && !this.dead) box.appendChild(im); };
    this.wait = el('div', 'layer'); this.warm = el('div', 'layer fadein' + (this.isAlive ? ' on now' : '')); this.camEl.insertBefore(this.warm, this.fxBox); this.camEl.insertBefore(this.wait, this.warm);
    if (!this.isAlive) { await put('bw', this.wait); await put('fw', this.wait); } this.node.classList.add('on'); this.shown = true; addView(this); await put('ba', this.warm); await put('fa', this.warm); this.prepared = this.prepare();
  }
  // warm picture, moving frames and effects are made ready before they are needed
  async prepare() {
    const s = this.s, T = this.tex;
    if (this.gl && !T.ba) { for (const k of ['ba', 'fa']) { const im = await picture(s[k]); if (this.dead) return; await frame(); if (this.dead) return; if (im) T[k] = texture(im); } draw(); }
    for (const e of s.effects || []) {
      const back = this.gl && e.type in BACK, f = makeEffect(e, { U, PH: this.PH, box: this.fxBox, lights: [], scene: s, gl: this.gl }); if (!f) continue;
      if (back) { f.cv.remove(); f.back = true; this.bbox = [f.x / U, f.y / this.PH, f.w / U, f.h / this.PH]; this.backAdd = BACK[e.type]; T.bk = texture(f.cv); this.backK = 1; } this.fx.push(f);
    }
    if (this.gl && s.loop) { const fr = []; for (const id of s.loop.frames) { const im = await picture(id); if (this.dead) return forget(fr); await frame(); if (this.dead) return forget(fr); if (im) fr.push(texture(im)); } this.loop = { fr, fps: s.loop.fps || 8, rounds: s.loop.rounds || 4, until: 0 }; this.box = s.loop.box; }
    if (this.isAlive && !this.playing) { this.fx.forEach((f) => f.still && f.still(true)); this.backs(); draw(); }
  }
  backs() { for (const f of this.fx) if (f.back && this.tex && this.tex.bk) update(this.tex.bk, f.cv); }

  // free = [top, bottom] of the visible part, cover = how far down the picture must reach
  setCamera({ W, H, free, cover, focus, ms = 0 }) {
    focus = focus || { x: 0.5, y: 0.5, zoom: 1 }; const s = Math.max(W / U, cover / this.PH) * (focus.zoom || 1), w = U * s, h = this.PH * s;
    const c = { s, tx: clamp(W / 2 - focus.x * w, W - w, 0), ty: clamp((free[0] + free[1]) / 2 - focus.y * h, Math.min(0, cover - h), 0) };
    place(this.host, W, H, Math.min(stage.q, 1.25)); if (ms && !RM && this.cam) this.to = { a: this.cam, b: c, t: 0, ms }; else { this.cam = c; this.to = null; } this.put(); draw();
  }
  put() { const c = this.cam; if (!c) return; const d = ((this.s.fxd == null ? this.d0 : this.s.fxd) - this.d0) * this.amp * U, z = this.zoom; this.camEl.style.transform = `translate3d(${(c.tx + (1 - z) * U * c.s / 2 + this.turnX * d * c.s * z).toFixed(2)}px,${(c.ty + (1 - z) * this.PH * c.s / 2 + this.turnY * d * 0.55 * c.s * z).toFixed(2)}px,0) scale(${(c.s * z).toFixed(5)})`; }

  light(k, strong = 1) { if (!k || this.dead) return; this.lamps[k] = { t: 0, from: this.levels[k] > 1 ? 1 : this.levels[k], up: 0.75 * strong }; draw(); }
  async wake(at) { // the rest of the picture grows warm from the last thing that woke, then the people move
    this.isAlive = true; await this.ready; await this.prepared; if (this.dead) return; if (!this.gl) { this.warm.classList.add('on'); setTimeout(() => this.play(), 900); return; }
    const c = at && this.s.centres && this.s.centres[at]; this.wave = [c ? c[0] : 0.5, c ? c[1] : 0.45, 0]; this.rise = { t: 0, ms: RM ? 200 : 1700 }; draw(); setTimeout(() => { if (!this.dead) this.play(); }, RM ? 200 : 1350);
  }
  async play() {
    if (this.dead) return; await this.ready; await this.prepared; if (this.dead) return; const t = performance.now(), L = this.loop;
    if (L && L.fr.length) { const len = (L.fr.length / L.fps) * 1000; L.start = t < L.until ? L.start : t; L.until = L.start + Math.ceil((t - L.start) / len + L.rounds) * len; }
    if (!RM) { this.fx.forEach((f) => f.start(t)); if (this.amp) this.sway = { t: 0, ms: 9000, a: 0.42, n: 1, end: 0 }; } this.playing = true; draw();
  }
  // the finger turns the view
  grab(p) { this.held = true; this.gx = p.x; this.gy = p.y; this.ox = this.turnX; this.oy = this.turnY; this.sway = null; }
  drag(p) { const k = (v) => Math.tanh(v) * 1.15; this.aimX = k(this.ox + (p.x - this.gx) / 300); this.aimY = k(this.oy + (p.y - this.gy) / 300); draw(); }
  drop() { this.held = false; this.aimX = this.aimY = 0; draw(); }
  // which region of the picture lies under the point (stage units inside the host)
  hit(p) {
    if (!this.maps || !this.cam) return 0; const x = Math.floor(((p.x - this.cam.tx) / (U * this.cam.s)) * 240), y = Math.floor(((p.y - this.cam.ty) / (this.PH * this.cam.s)) * 150); if (x < 0 || y < 0 || x > 239 || y > 149) return 0;
    const i = (y * 240 + x) * 4, [b, f] = this.maps; for (let k = 0; k < 3; k++) if (f && f[i + k] > 110) return k + 1; for (let k = 0; k < 3; k++) if (b && b[i + k] > 110) return k + 4; return 0;
  }

  tick(t) {
    const dt = Math.min(120, this.last ? t - this.last : 16); this.last = t; let more = false;
    if (this.opacity < 1) { this.ft = (this.ft || 0) + dt; this.opacity = ease(this.ft / this.fadeMs); more = true; }
    if (this.to) { const m = this.to; m.t += dt; const k = ease(m.t / m.ms), q = (n) => m.a[n] + (m.b[n] - m.a[n]) * k; this.cam = { s: q('s'), tx: q('tx'), ty: q('ty') }; if (m.t >= m.ms) { this.cam = m.b; this.to = null; } more = true; }
    this.lamps.forEach((l, k) => { if (!l) return; l.t += dt; const a = ease(l.t / 620); this.levels[k] = l.from + (1 - l.from) * a + l.up * Math.sin(Math.PI * clamp(l.t / 1300, 0, 1)); if (l.t >= 1300) { this.levels[k] = 1; this.lamps[k] = null; } more = true; });
    if (this.rise) { const r = this.rise; r.t += dt; this.wave[2] = 2.4 * ease(r.t / r.ms); if (r.t >= r.ms) { this.levels[0] = 1; this.rise = null; } more = true; }
    if (this.sway && !this.held) { const s = this.sway; s.t += dt; const u = clamp(s.t / s.ms, 0, 1); this.aimX = s.n < 1 ? s.a * (1 - ease(u * 1.5)) : s.a * Math.sin(u * Math.PI * 2) * Math.sin(u * Math.PI); this.aimY = -0.3 * this.aimX; if (s.n < 1 && s.t === dt) { this.turnX = this.aimX; this.turnY = this.aimY; } if (u >= 1) { this.sway = null; this.aimX = this.aimY = 0; } more = true; }
    const k = 1 - Math.exp(-dt / (this.held ? 70 : 190)), dx = this.aimX - this.turnX, dy = this.aimY - this.turnY; if (Math.abs(dx) + Math.abs(dy) > 0.0015) { this.turnX += dx * k; this.turnY += dy * k; more = true; } else { this.turnX = this.aimX; this.turnY = this.aimY; }
    this.zoom = 1 + Math.min(0.075, Math.hypot(this.turnX, this.turnY * 0.8) * 2.1 * Math.abs(this.amp) * Math.max(this.d0, 1 - this.d0));
    const L = this.loop; if (L && L.until) { if (t < L.until) { this.loopTex = L.fr[Math.floor((Math.max(0, t - L.start) / 1000) * L.fps) % L.fr.length]; more = true; } else { L.until = 0; this.loopTex = null; } }
    let busy = false; for (const f of this.fx) if (f.on !== false && f.frame(t)) { busy = true; if (f.back && this.tex) update(this.tex.bk, f.cv); if (f.flashRGB) this.flash = f.flashRGB(); } if (busy) more = true; else if (this.playing && !(L && L.until)) { this.playing = false; this.flash = [0, 0, 0]; this.backs(); }
    this.put(); return more;
  }
  destroy(ms = 0) {
    if (this.dead) return; this.dead = true; this.node.classList.remove('on');
    const kill = () => { dropView(this); this.node.remove(); if (this.tex) forget(Object.values(this.tex)); if (this.loop) forget(this.loop.fr); this.tex = this.loop = null; this.fx.forEach((f) => f.free && f.free()); }; if (ms) setTimeout(kill, ms); else kill();
  }
}

// one full-window picture at a time; the new one fades in over the old one
let view = null, host = null, redo = null;
export const initHost = (n, again) => { host = n; redo = again; onRestored(() => redo && redo()); };
export const current = () => view;
export const leave = () => { if (view) view.destroy(); view = null; };
export function show(id, opt, cam) {
  const old = view; view = new SceneView(id, host, opt); view.setCamera(cam); const v = view;
  if (old) { old.node.classList.remove('on'); v.ready.then(() => old.destroy(RM ? 150 : 620)); setTimeout(() => old.destroy(), 2600); }
  return view;
}
export const warmIds = (id) => { const s = SCENES[id]; return s ? [s.bw, s.fw, s.geo, s.mb, s.mf, s.ba, s.fa].filter(Boolean) : []; };
export const preload = (ids) => ids.forEach((i) => assetURL(i));
