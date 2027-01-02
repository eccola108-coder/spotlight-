// The living picture behind the page: dusk picture, warm picture, stop-motion loop, light of the fireworks, small effects.
import { stage } from './stage.js';
import { el, clamp, RM } from './util.js';
import { picture, assetURL } from './assets.js';
import { makeEffect } from './fx.js';

export const SCENES = {};
export function initScenes(list) { list.forEach((s) => (SCENES[s.id] = s)); }
const U = 1600; // pictures are 1600 units wide

export class SceneView {
  constructor(id, host, { alive = false, still = true, fade = 480 } = {}) {
    const s = (this.s = SCENES[id] || SCENES.cover); this.id = id; this.dead = false; this.isAlive = alive || !s.waiting;
    this.PH = (U * s.pic[1]) / s.pic[0]; this.cam = null; this.raf = 0; this.fx = null; this.loop = null; this.playing = false; this.showStill = still;
    this.node = el('div', 'scene', host); this.node.style.transitionDuration = (RM ? 120 : fade) + 'ms';
    this.camEl = el('div', 'cam', this.node); this.camEl.style.width = U + 'px'; this.camEl.style.height = this.PH + 'px';
    { const t = el('img', 'layer thumb', this.camEl); t.alt = ''; t.src = (!this.isAlive && s.dusk) || s.thumb; }
    this.wait = el('div', 'layer', this.camEl); this.alive = el('div', 'layer fadein', this.camEl);
    this.ready = this.load();
  }
  async load() {
    const s = this.s;
    const first = picture(this.isAlive ? s.alive : s.waiting);
    const slow = new Promise((r) => setTimeout(r, 260));
    const put = first.then((im) => {
      if (this.dead || !im) return;
      if (this.isAlive) { this.alive.appendChild(im); this.alive.classList.add('on', 'now'); } else this.wait.appendChild(im);
    });
    await Promise.race([put, slow]);
    if (this.dead) return;
    requestAnimationFrame(() => { if (!this.dead) this.node.classList.add('on'); });
    await put;
    this.prepared = this.prepare();
    if (this.isAlive) { await this.prepared; if (!this.dead && this.showStill && !this.playing) this.fx.forEach((f) => f.still && f.still(true)); }
  }
  // warm picture, loop and effects are decoded before they are needed
  async prepare() {
    const s = this.s;
    if (!this.isAlive) { const im = await picture(s.alive); if (this.dead) return; if (im) this.alive.appendChild(im); }
    const mask = s.mask ? await picture(s.mask) : null;
    if (this.dead) return;
    const lights = []; for (const l of s.lights || []) { const im = await picture(l.src); if (im) lights.push({ im, at: l.at || [0.5, 0.4] }); }
    if (this.dead) return;
    this.fxBox = el('div', 'layer fx', this.camEl);
    this.fx = (s.effects || []).map((e) => makeEffect(e, { U, PH: this.PH, box: this.fxBox, mask, lights, scene: s })).filter(Boolean);
    if (s.loop && s.loop.frames.length > 1) await this.loadLoop(s.loop);
  }
  async loadLoop(L) {
    const x = L.x * U, y = L.y * this.PH, w = L.w * U, h = L.h * this.PH;
    const frames = [];
    for (const id of L.frames) {
      const im = await picture(id); if (this.dead) { frames.forEach((f) => (f.width = 0)); return; } if (!im) continue;
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
      const g = c.getContext('2d'); g.drawImage(im, 0, 0); feather(g, c.width, c.height, L); frames.push(c);
    }
    if (frames.length < 2) return;
    const cv = el('canvas', 'loop', this.camEl); cv.width = frames[0].width; cv.height = frames[0].height;
    this.camEl.insertBefore(cv, this.fxBox);
    Object.assign(cv.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    const g = cv.getContext('2d'); g.drawImage(frames[0], 0, 0);
    const n = frames.length, seq = [...Array(n).keys()]; if (L.mode !== 'loop') for (let i = n - 2; i > 0; i--) seq.push(i);
    this.loop = { cv, g, frames, seq, fps: L.fps || 8, rounds: L.rounds || 4, at: -1, until: 0 };
  }
  // camera: free = [top, bottom] of the visible part, cover = how far down the picture must reach
  setCamera({ W, H, free, cover, focus = { x: 0.5, y: 0.5, zoom: 1 }, ms = 0 }) {
    const s = Math.max(W / U, cover / this.PH) * (focus.zoom || 1), w = U * s, h = this.PH * s;
    const tx = clamp(W / 2 - focus.x * w, W - w, 0), ty = clamp((free[0] + free[1]) / 2 - focus.y * h, Math.min(0, cover - h), 0);
    this.cam = { s, tx, ty };
    this.camEl.style.transition = ms && !RM ? `transform ${ms}ms cubic-bezier(.45,.02,.2,1)` : 'none';
    this.camEl.style.transform = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0) scale(${s.toFixed(5)})`;
  }
  async wake() { // dusk -> warm light, then the picture moves
    this.isAlive = true;
    await this.ready; await this.prepared; if (this.dead) return;
    this.alive.classList.add('on');
    setTimeout(() => { if (!this.dead) this.play(); }, RM ? 200 : 1150);
  }
  async play() {
    if (this.dead) return;
    await this.ready; await this.prepared; if (this.dead || !this.fx) return;
    const t = performance.now(), L = this.loop;
    if (L) { const len = (L.seq.length / L.fps) * 1000; L.start = L.at >= 0 && t < L.until ? L.start : t; L.until = L.start + Math.ceil((t - L.start) / len + L.rounds) * len; L.cv.style.opacity = 1; }
    if (!RM) this.fx.forEach((f) => f.start(t));
    this.playing = true;
    if (!this.raf) this.raf = requestAnimationFrame((n) => this.frame(n));
  }
  frame(t) {
    this.raf = 0; if (this.dead) return;
    const t0 = window.__js ? performance.now() : 0;
    let busy = false; const L = this.loop;
    if (L && L.until) {
      if (t < L.until) { busy = true; const i = L.seq[Math.floor(Math.max(0, t - L.start) / 1000 * L.fps) % L.seq.length]; if (i !== L.at) { L.at = i; L.g.clearRect(0, 0, L.cv.width, L.cv.height); L.g.drawImage(L.frames[i], 0, 0); } } else { L.until = 0; L.at = -1; L.g.clearRect(0, 0, L.cv.width, L.cv.height); L.g.drawImage(L.frames[0], 0, 0); L.cv.style.opacity = 0; }
    }
    for (const f of this.fx) if (f.frame(t)) busy = true;
    if (window.__js) window.__js.push(performance.now() - t0);
    if (busy) this.raf = requestAnimationFrame((n) => this.frame(n)); else this.playing = false;
  }
  destroy(ms = 0) {
    if (this.dead) return; this.dead = true; cancelAnimationFrame(this.raf);
    const kill = () => { this.node.remove(); if (this.loop) { this.loop.frames.forEach((c) => (c.width = c.height = 0)); this.loop = null; } if (this.fx) this.fx.forEach((f) => f.free && f.free()); };
    if (ms) setTimeout(kill, ms); else kill();
  }
}
// soft edges, so that the crop never shows as a rectangle on the still picture
function feather(g, w, h, L) {
  const f = Math.min(18, w * 0.06, h * 0.06); g.globalCompositeOperation = 'destination-in';
  const a = (x0, y0, x1, y1, on0, on1) => { const q = g.createLinearGradient(x0, y0, x1, y1), len = x1 - x0 || y1 - y0, e = f / len; q.addColorStop(0, on0 ? 'rgba(0,0,0,0)' : '#000'); q.addColorStop(e, '#000'); q.addColorStop(1 - e, '#000'); q.addColorStop(1, on1 ? 'rgba(0,0,0,0)' : '#000'); g.fillStyle = q; g.fillRect(0, 0, w, h); };
  a(0, 0, w, 0, L.x > 0.002, L.x + L.w < 0.998); a(0, 0, 0, h, L.y > 0.002, L.y + L.h < 0.998); g.globalCompositeOperation = 'source-over';
}

// one full-window picture at a time
let view = null, host = null;
export const initHost = (n) => { host = n; };
export const current = () => view;
export function show(id, opt, cam) {
  const old = view; view = new SceneView(id, host, opt); view.setCamera(cam);
  if (old) { old.frozen = true; view.ready.then(() => old.destroy(RM ? 150 : 620)); cancelAnimationFrame(old.raf); setTimeout(() => old.destroy(), 1600); }
  return view;
}
export const warmIds = (id) => { const s = SCENES[id]; return s ? [s.waiting, s.alive].filter(Boolean) : []; };
export const preload = (ids) => ids.forEach((i) => assetURL(i));
