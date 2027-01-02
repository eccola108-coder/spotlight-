// The wooden reel: an eight-sided drum of light wood between two lacquered cheeks, hung on the string by two pegs.
// pos = which face is in front (endless; face number modulo number of forms = the form). Turning has weight: the drum
// follows the finger on a stiff damped spring and rolls into the next face.
import { stage } from './stage.js';
import { el, clamp, RM } from './util.js';
import { sheet, plank, roundRect, peg } from './paper.js';
import { sfx } from './audio.js';

const FACE = 84, STEP = 45, R = FACE / 2 / Math.tan((Math.PI / 180) * (STEP / 2));
export const DRUM_H = 216, CAP = 26, AXLE = 16;
const mod = (a, n) => ((a % n) + n) % n;
let woods = [], cheeks = [], madeQ = 0;
// wood and lacquer are painted once; warm() does it bit by bit in a quiet moment
function parts(all) {
  if (madeQ !== stage.q) { woods = []; cheeks = []; madeQ = stage.q; }
  do { if (woods.length < 4) woods.push(plank(560, FACE + 1.6, woods.length * 13 + 18)); else if (cheeks.length < 2) cheeks.push(cheek(cheeks.length)); else return true; } while (all);
  return false;
}
export function warm(scope) { if (!parts(false)) scope.after(60, () => warm(scope)); }
function cheek(s) { // a turned, lacquered cheek
  return sheet(CAP, DRUM_H, (x, W, h, q) => {
    x.save(); x.shadowColor = 'rgba(50,24,30,.5)'; x.shadowBlur = 8 * q; x.shadowOffsetX = (s ? -2 : 2) * q; x.shadowOffsetY = 3 * q; x.fillStyle = '#8f3d54'; roundRect(x, 0, 0, W, h, 9); x.fill(); x.restore();
    const g = x.createLinearGradient(0, 0, 0, h); [[0, '#6d2a3e'], [0.05, '#a04a62'], [0.2, '#d98a9c'], [0.3, '#cd7388'], [0.52, '#b4506a'], [0.82, '#84354b'], [1, '#54202f']].forEach(([p, k]) => g.addColorStop(p, k));
    x.fillStyle = g; roundRect(x, 0, 0, W, h, 9); x.fill(); x.save(); roundRect(x, 0, 0, W, h, 9); x.clip();
    const e = x.createLinearGradient(0, 0, W, 0); e.addColorStop(0, 'rgba(50,14,26,.5)'); e.addColorStop(0.18, 'rgba(255,214,214,.28)'); e.addColorStop(0.5, 'rgba(255,220,220,.06)'); e.addColorStop(0.84, 'rgba(60,16,30,.12)'); e.addColorStop(1, 'rgba(50,14,26,.55)'); x.fillStyle = e; x.fillRect(0, 0, W, h);
    for (const gx of [W * 0.36, W * 0.64]) { const b = x.createLinearGradient(0, 0, 0, h); b.addColorStop(0, '#7d5320'); b.addColorStop(0.24, '#ffeab8'); b.addColorStop(0.5, '#d9a23f'); b.addColorStop(1, '#6e4618'); x.fillStyle = b; x.fillRect(gx - 1.5, 0, 3, h); x.fillStyle = 'rgba(50,14,26,.4)'; x.fillRect(gx + 1.5, 0, 1, h); }
    x.restore();
  }, 'cheek', 12);
}
const copy = (src) => { const c = src.cloneNode(); c.getContext('2d').drawImage(src, 0, 0); return c; };


export class Drum {
  constructor(parent, { forms, right, width, home, scope, onRight, onWrong }) {
    this.forms = forms; this.right = right; this.scope = scope; this.onRight = onRight; this.onWrong = onWrong;
    this.home = home; this.pos = home; this.v = 0; this.target = home; this.mode = 'rest'; this.check = false; this.locked = false; this.closed = false;
    this.faceW = width; this.w = width + 2 * CAP + 2 * AXLE; this.h = DRUM_H; this.raf = 0; this.lastTick = home;
    const d = (this.node = el('div', 'drum', parent));
    d.style.width = this.w + 'px'; d.style.height = this.h + 'px'; d.dataset.turn = ''; d.turner = this;
    this.build(); this.draw();
    scope.onEnd(() => { cancelAnimationFrame(this.raf); this.raf = 0; this.closed = true; });
  }
  build() {
    const d = this.node, fw = this.faceW, H = this.h;
    d.appendChild(sheet(this.w, H, (x, W, h, q) => { // soft shadow behind the drum
      x.save(); x.shadowColor = 'rgba(64,36,44,.42)'; x.shadowBlur = 30 * q; x.shadowOffsetY = 20 * q; x.fillStyle = '#5b3a33'; roundRect(x, AXLE + 3, 10, W - 2 * AXLE - 6, h - 20, 18); x.fill(); x.restore();
    }, 'bg', 48));
    d.appendChild(sheet(this.w, 30, (x, W, h) => { // brass axle
      const g = x.createLinearGradient(0, 2, 0, h - 2); g.addColorStop(0, '#a8742c'); g.addColorStop(0.25, '#ffe9b4'); g.addColorStop(0.5, '#dba446'); g.addColorStop(1, '#7c5220');
      x.fillStyle = g; roundRect(x, 0, 3, W, h - 6, 9); x.fill();
      x.fillStyle = 'rgba(90,50,20,.35)'; x.fillRect(AXLE - 3, 3, 3, h - 6); x.fillRect(W - AXLE, 3, 3, h - 6);
    }, 'axle'));
    const view = el('div', 'view', d); view.style.left = AXLE + CAP - 3 + 'px'; view.style.width = fw + 6 + 'px'; view.style.height = H + 'px';
    const rotor = (this.rotor = el('div', 'rotor', view));
    parts(true);
    this.faces = [];
    for (let k = 0; k < 8; k++) {
      const f = el('div', 'face', rotor); f.style.width = fw + 6 + 'px'; f.style.height = FACE + 1.6 + 'px'; f.style.marginTop = -(FACE + 1.6) / 2 + 'px';
      f.style.transform = `rotateX(${-k * STEP}deg) translateZ(${R}px)`;
      const src = woods[k % 4], c = document.createElement('canvas'); c.width = Math.round(src.width * (fw + 6) / 560); c.height = src.height; c.className = 'wood'; c.style.width = fw + 6 + 'px'; c.style.height = FACE + 1.6 + 'px';
      const off = ((k * 37) % 100) / 100 * (src.width - c.width); c.getContext('2d').drawImage(src, off, 0, c.width, src.height, 0, 0, c.width, src.height);
      f.appendChild(c);
      const word = el('span', 'word', f), shade = el('i', 'shade', f), lit = el('i', 'gloss', f), bad = el('i', 'bad', f), good = el('i', 'good', f), cross = el('b', 'cross', f, '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>');
      this.faces.push({ f, word, shade, lit, bad, good, cross, v: null });
    }
    el('div', 'sheen', view);
    for (const s of [0, 1]) { // lacquered cheeks with a turned profile
      const c = copy(cheeks[s]);
      const box = el('div', 'cap', d); box.style.left = (s ? this.w - AXLE - CAP : AXLE) + 'px'; box.style.width = CAP + 'px'; box.appendChild(c);
      const m = el('div', 'mark ' + (s ? 'r' : 'l'), d, '<svg viewBox="0 0 18 24"><path d="M2 2.5 L16 12 L2 21.5 Z"/></svg>'); m.style.left = (s ? this.w - AXLE - CAP - 15 : AXLE + CAP - 3) + 'px';
      const p = peg(); const ph = el('div', 'hang', d); ph.style.left = (s ? this.w - AXLE - CAP / 2 : AXLE + CAP / 2) - 7 + 'px'; ph.appendChild(p);
    }
  }
  draw() {
    const pos = this.pos; this.rotor.style.transform = `translateZ(${-R}px) rotateX(${pos * STEP}deg)`;
    for (let k = 0; k < 8; k++) {
      const F = this.faces[k], v = k + 8 * Math.round((pos - k) / 8), a = (pos - v) * STEP; // a > 0: above the middle
      if (F.v !== v) { F.v = v; F.word.textContent = this.forms[mod(v, this.forms.length)]; }
      const vis = Math.abs(a) < 92; if (F.vis !== vis) { F.vis = vis; F.f.style.visibility = vis ? 'visible' : 'hidden'; }
      if (!vis) continue;
      const l = Math.cos(((a - 16) * Math.PI) / 180);
      F.shade.style.opacity = clamp(0.64 - 0.66 * l, 0, 0.72).toFixed(3);
      F.lit.style.opacity = (Math.pow(Math.max(0, Math.cos(((a - 24) * Math.PI) / 180)), 10) * 0.42).toFixed(3);
    }
    const r = Math.round(pos); if (r !== this.lastTick) { this.lastTick = r; sfx.tick(clamp(0.35 + Math.abs(this.v) * 0.09, 0.35, 1)); }
  }
  run() {
    if (this.raf || this.closed) return;
    let last = performance.now();
    const step = (t) => {
      this.raf = 0; if (this.closed) return;
      let dt = clamp((t - last) / 1000, 0, 0.05); last = t;
      const [k, c] = this.mode === 'drag' ? [520, 42] : this.mode === 'open' ? [26, 8.6] : [92, 15.5];
      while (dt > 0) { const h = Math.min(dt, 0.004); this.v += (-k * (this.pos - this.target) - c * this.v) * h; this.pos += this.v * h; dt -= h; }
      const still = this.mode !== 'drag' && Math.abs(this.v) < 0.03 && Math.abs(this.pos - this.target) < 0.0015;
      if (still) { this.pos = this.target; this.v = 0; }
      this.draw();
      if (still) { this.mode = 'rest'; this.settled(); } else this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }
  rollIn() { if (RM) return; this.pos = this.home - 7; this.lastTick = Math.round(this.pos); this.target = this.home; this.mode = 'open'; this.run(); }
  // --- the finger
  start(p) {
    this.grab = null; if (this.locked || this.closed) return;
    this.grab = { y: p.y, pos: this.pos, moved: false, s: [[performance.now(), p.y]], tapAt: Math.round(this.mode === 'rest' ? this.pos : this.target) };
  }
  move(p, far) {
    const G = this.grab; if (!G || this.locked || this.closed) return;
    G.s.push([performance.now(), p.y]); if (G.s.length > 8) G.s.shift();
    if (!far) return;
    if (!G.moved) { G.moved = true; G.pos = this.pos; G.y = p.y; }
    this.mode = 'drag'; this.check = false; this.target = clamp(G.pos - (p.y - G.y) / (R * Math.PI / 4), this.home - 6, this.home + 6); this.run();
  }
  end(p, tap) {
    const G = this.grab; this.grab = null; if (!G || this.locked || this.closed) return;
    if (tap && !(G.moved && Math.abs(this.target - G.pos) > 0.3)) {
      const dy = p.y - this.cy; // cy (stage units) is set by the board
      this.choose(G.tapAt + (dy < -FACE * 0.47 ? -1 : dy > FACE * 0.47 ? 1 : 0), true); return;
    }
    const a = G.s[0], b = G.s[G.s.length - 1], dt = Math.max(16, b[0] - a[0]), v = dt > 400 || performance.now() - b[0] > 90 ? 0 : -((b[1] - a[1]) / dt) * 1000 / (R * Math.PI / 4);
    let t = Math.round(this.target + clamp(v * 0.13, -1.1, 1.1));
    if (t === this.home && Math.abs(this.target - this.home) > 0.28) t = this.home + Math.sign(this.target - this.home); // a short clear swipe turns one face
    this.choose(t, t !== this.home);
  }
  cancel() { this.grab = null; if (this.locked || this.closed) return; if (this.mode === 'drag') this.choose(this.home, false); }
  choose(t, check) { this.target = t; this.check = check; this.locked = check; this.mode = 'settle'; if (RM) { this.pos = t; this.draw(); } this.run(); }
  settled() {
    if (!this.check) { this.locked = false; return; }
    this.check = false;
    const F = this.faces[mod(this.target, 8)];
    if (mod(this.target, this.forms.length) === this.right) {
      F.good.style.opacity = 1; this.node.classList.add('ok'); sfx.latch();
      this.scope.after(RM ? 120 : 620, () => { this.closed = true; this.onRight(); });
      return;
    }
    F.bad.style.opacity = 1; F.cross.style.opacity = 1; F.f.classList.add('isbad'); sfx.wrong(); this.onWrong && this.onWrong();
    this.scope.after(760, () => { F.bad.style.opacity = 0; F.cross.style.opacity = 0; F.f.classList.remove('isbad'); this.locked = false; if (!this.grab) this.choose(this.home, false); });
  }
}
