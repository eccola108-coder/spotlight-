/* ------------------------------------------------------------------
   Drawing helpers + a jointed 2D child.
   Hands and feet are placed, arms and legs follow (inverse kinematics),
   sleeves and trousers are tapered shapes drawn along the limb.
   Everything is posed from JS through SVG attributes: no CSS animation on
   elements with a transform attribute (iPad Safari loses their position).
------------------------------------------------------------------- */
const INK = '#3d3552';
const NS = 'http://www.w3.org/2000/svg';
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix2 = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
const R = v => Math.round(v * 10) / 10;
const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const outBack = t => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

/* keyframes: kf(t, [[time, value], ...]); value = number or [x, y] */
function kf(t, k, ease = io) {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) {
    const u = ease((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])), a = k[i - 1][1], b = k[i][1];
    return Array.isArray(a) ? mix2(a, b, u) : lerp(a, b, u);
  }
  return k[k.length - 1][1];
}
function el(name, attrs, parent) {
  const e = document.createElementNS(NS, name);
  e._c = {};
  for (const k in attrs) { e.setAttribute(k, attrs[k]); e._c[k] = attrs[k]; }
  if (parent) parent.appendChild(e);
  return e;
}
/* set attributes, skipping the ones that did not change */
function at(e, o) {
  if (!e._c) e._c = {};
  for (const k in o) if (e._c[k] !== o[k]) { e._c[k] = o[k]; e.setAttribute(k, o[k]); }
}
function grp(parent, html, attrs) {
  const g = el('g', attrs || {}, parent);
  if (html) g.innerHTML = html;
  return g;
}
const tr = (x, y, r, sx, sy) => `translate(${R(x)} ${R(y)})` + (r ? ` rotate(${R(r)})` : '') +
  (sx !== undefined ? ` scale(${Math.round(sx * 1000) / 1000} ${Math.round((sy === undefined ? sx : sy) * 1000) / 1000})` : '');
function shade(hex, k) { // k<0 darker, k>0 lighter
  const n = parseInt(hex.slice(1), 16), f = c => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
  return '#' + [n >> 16, n >> 8 & 255, n & 255].map(c => f(c).toString(16).padStart(2, '0')).join('');
}
function rng(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }

/* ---------- limbs ---------- */
const quad = (l, t) => mix2(mix2(l.S, l.C, t), mix2(l.C, l.H, t), t);
function norm(l, t) { // unit normal of the curve
  const a = mix2(l.S, l.C, t), b = mix2(l.C, l.H, t), dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
  return [-dy / d, dx / d];
}
const along = (w, u) => { const k = u * (w.length - 1), i = Math.min(w.length - 2, Math.floor(k)); return w.length < 2 ? w[0] : lerp(w[i], w[i + 1], k - i); };
/* a tapered sleeve from t0 to t1; from/to = share of the width (-.5 … .5), for the shaded side */
function tube(l, t0, t1, w, from = -.5, to = .5, round) {
  const A = [], B = [], n = 11;
  for (let i = 0; i <= n; i++) {
    const u = i / n, t = lerp(t0, t1, u), p = quad(l, t), m = norm(l, t), k = along(w, u);
    A.push(R(p[0] + m[0] * k * from) + ' ' + R(p[1] + m[1] * k * from));
    B.push(R(p[0] + m[0] * k * to) + ' ' + R(p[1] + m[1] * k * to));
  }
  const r = R(along(w, 0) / 2);
  return 'M' + A.join('L') + 'L' + B.reverse().join('L') + (round ? `A${r} ${r} 0 0 1 ${A[0]}` : '') + 'Z';
}
/* leather fringe hanging straight down from one edge of the limb */
function fringe(l, t0, t1, w, side, len, n) {
  let d = '';
  for (let i = 0; i <= n; i++) { const t = lerp(t0, t1, i / n), p = quad(l, t), m = norm(l, t), x = p[0] + m[0] * w * side, y = p[1] + m[1] * w * side; d += `M${R(x)} ${R(y)}l${R(m[0] * side * 5)} ${R(len * (.85 + .3 * ((i * 7) % 3) / 2))}`; }
  return d;
}

/* ---------- hands: wrist = 0,0, fingers point down (+y) ---------- */
const HANDS = {
  relax: (s, d) => `<path d="M-3 8Q-13 13-12 25" fill="none" stroke="${d}" stroke-width="9.5" stroke-linecap="round"/><path d="M-11-5C-14 8-13 20-9 30-6 38 7 38 10 30 14 20 14 8 11-5Z" fill="${s}"/><path d="M-3 22L-3 33M4 22L4 33" stroke="${d}" stroke-width="2.4" stroke-linecap="round"/>`,
  open: (s, d) => `<g fill="none" stroke="${s}" stroke-width="8.4" stroke-linecap="round"><path d="M-7 12L-15 36M-2 14L-4.500 42M4 14L6.500 41M8 11L16 33"/><path d="M-9 6Q-19 8-24 17"/></g><path d="M-10-5C-15 6-14 18-7 23L8 23C14 17 14 6 10-5Z" fill="${s}"/><path d="M-5 14Q1 18 7 13" fill="none" stroke="${d}" stroke-width="2.4" stroke-linecap="round"/>`,
  fist: (s, d) => `<path d="M-11-5C-17 6-17 18-13 24-8 30 9 30 13 24 17 17 15 5 11-5Z" fill="${s}"/><path d="M-13 14Q-4 10 3 14" fill="none" stroke="${d}" stroke-width="9" stroke-linecap="round" opacity=".55"/><path d="M-5 19L-5 27M2 19L2 28M9 18L9 26" stroke="${d}" stroke-width="2.4" stroke-linecap="round"/>`,
  thumb: (s, d) => `<path d="M-6 8L-22 5" stroke="${s}" stroke-width="10" stroke-linecap="round"/><path d="M-11-5C-17 6-16 18-12 24-8 29 9 29 13 24 17 17 15 5 11-5Z" fill="${s}"/><path d="M-9 13L10 13M-8 20L10 20" stroke="${d}" stroke-width="2.4" stroke-linecap="round"/>`
};

/* ---------- face (head centre 0,0; half width 48, top -54, chin 46) ---------- */
const HEAD = 'M-48-8C-48-44-27-55 0-55S48-44 48-8C48 22 30 47 0 47S-48 22-48-8Z';
const MOUTH = { smile: 'M-11 25Q0 35 11 25', soft: 'M-8 27Q0 32 8 27', flat: 'M-7 29L7 29', sad: 'M-8 31Q0 25 8 31', wow: 'O', open: 'D' };

class Kid {
  constructor(parent, o) {
    o = this.o = Object.assign({ s: 1, leg: 172, torso: 138, sw: 43, hip: 20, armU: 62, armL: 60, legW: 40, headS: 1.42, bootY: 13 }, o);
    this.p = Object.assign({ x: 0, y: 0, flip: 1, px: 0, py: 0, lean: 0, tilt: 0, lx: 0, ly: 0, turn: 1,
      hl: [-74, -186], hr: [74, -186], fl: [-24, 0], fr: [24, 0], bl: 1, br: -1, gl: 'relax', gr: 'relax', rl: 0, rr: 0, lift: 0,
      eye: 'open', mouth: 'smile', brow: 0, hat: [0, 0, 0], sway: 0, ph: 0 }, o.pose);
    this.p0 = Object.assign({}, this.p);
    const sk = o.skin, sd = this.sd = shade(sk, -.13);
    const g = this.g = el('g', { class: 'kid' }, parent);
    this.shadow = el('ellipse', { cx: 0, cy: 6, rx: 74, ry: 12, fill: INK, opacity: .17 }, g);
    const H = o.head;
    this.hb = grp(g, H.back || '');
    this.parts = {};
    const limb = (L, G) => {
      const r = { G, layers: L.map(y => {
        const q = el('g', y.id ? { 'data-w': y.id } : {}, G);
        const a = el('path', y.fr ? { fill: 'none', stroke: y.c, 'stroke-width': y.sw || 3.4, 'stroke-linecap': 'round' } : { fill: y.c, stroke: y.edge || y.c, 'stroke-width': 3, 'stroke-linejoin': 'round' }, q);
        const b = y.sh ? el('path', { fill: y.sh === true ? shade(y.base || y.c, -.17) : y.sh, opacity: y.so || .55 }, q) : null;
        return { y, q, a, b };
      }) };
      return r;
    };
    const mk = {
      cape: () => { this.cape = grp(g, o.cape || ''); },
      legs: () => { ['l', 'r'].forEach(k => { const G = el('g', {}, g), q = this['L' + k] = limb(o.legs, G); q.f = grp(G, o.foot); }); },
      body: () => { this.body = grp(g, `<path fill="${sd}" d="M-15${-o.torso - 22}L15${-o.torso - 22} 17${-o.torso + 14}Q0${-o.torso + 24}-17${-o.torso + 14}Z"/><path fill="${sk}" d="M-15${-o.torso - 2}Q0${-o.torso + 12} 15${-o.torso - 2}L17${-o.torso + 14}Q0${-o.torso + 24}-17${-o.torso + 14}Z"/>` + o.body); },
      armL: () => mkArm('l'), armR: () => mkArm('r'),
      board: () => { this.board = grp(g, o.board || ''); },
      over: () => { this.over = grp(g, o.over || ''); },
      head: () => mkHead()
    };
    const mkArm = k => {
      const G = el('g', {}, g), q = this['A' + k] = limb([{ t: [0, 1], w: [25, 23, 21, 18], c: sk, sh: true }, ...o.arms], G); q.arm = true;
      q.pb = grp(G, (o.hold || {})[k + 'b'] || '');
      q.h = {}; q.hg = el('g', {}, G); for (const n in HANDS) q.h[n] = grp(q.hg, HANDS[n](sk, sd));
      q.pf = grp(G, (o.hold || {})[k] || '');
      q.top = el('g', {}, G);
    };
    const mkHead = () => {
      const hd = this.head = el('g', {}, g);
      grp(hd, `<circle cx="-48" cy="4" r="10.500" fill="${sk}"/><circle cx="48" cy="4" r="10.500" fill="${sd}"/><path d="M-52 2Q-46 3-47 10M52 2Q46 3 47 10" fill="none" stroke="${shade(sk, -.26)}" stroke-width="2.400" stroke-linecap="round"/><path d="${HEAD}" fill="${sk}"/><path d="M48-8C48 22 30 47 0 47-14 47-26 41-34 32-20 38-4 40 10 34 32 26 41 4 40-34 46-26 48-18 48-8Z" fill="${sd}" opacity=".5"/>` + (H.under || ''));
      const fc = this.face = el('g', {}, hd), iris = o.iris || '#7a4f3a', ld = o.lash;
      grp(fc, `<ellipse cx="-30" cy="20" rx="10" ry="7" fill="${o.blush || '#dd8577'}" opacity=".38"/><ellipse cx="30" cy="20" rx="10" ry="7" fill="${o.blush || '#dd8577'}" opacity=".38"/>` + (o.freckles ? `<g fill="${shade(sk, -.3)}" opacity=".6"><circle cx="-33" cy="15" r="1.300"/><circle cx="-28" cy="18" r="1.300"/><circle cx="-24" cy="14.500" r="1.300"/><circle cx="33" cy="15" r="1.300"/><circle cx="28" cy="18" r="1.300"/><circle cx="24" cy="14.500" r="1.300"/></g>` : ''));
      const eye = s => `<ellipse cx="${19 * s}" cy="4" rx="7.200" ry="9.400" fill="#35293c"/><ellipse cx="${19 * s}" cy="7.600" rx="5" ry="5" fill="${iris}" opacity=".85"/><circle cx="${19 * s + 2.4}" cy="0" r="2.800" fill="#fff"/><circle cx="${19 * s - 2.6}" cy="8" r="1.400" fill="#fff" opacity=".85"/>` +
        `<path d="M${19 * s - 9} ${s < 0 && ld ? -4 : -2}Q${19 * s}-10.500 ${19 * s + 9} ${s > 0 && ld ? -4 : -2}${ld ? (s < 0 ? `M-27.500-3.500L-31.500-7` : `M27.500-3.500L31.500-7`) : ''}" fill="none" stroke="#35293c" stroke-width="3" stroke-linecap="round"/>`;
      this.eo = grp(fc, eye(-1) + eye(1));
      this.ec = grp(fc, `<path d="M-27 5Q-19 12-11 5M11 5Q19 12 27 5" fill="none" stroke="#35293c" stroke-width="3.800" stroke-linecap="round"/>`);
      this.eh = grp(fc, `<path d="M-27 7Q-19-4-11 7M11 7Q19-4 27 7" fill="none" stroke="#35293c" stroke-width="3.800" stroke-linecap="round"/>`);
      this.bw = grp(fc, `<path d="M-28-13Q-19-19-11-14M11-14Q19-19 28-13" fill="none" stroke="${o.brow || shade(o.hair, -.1)}" stroke-width="3.800" stroke-linecap="round"/>`);
      grp(fc, `<path d="M-4 15Q1 20 6 15" fill="none" stroke="${shade(sk, -.3)}" stroke-width="3" stroke-linecap="round"/>`);
      this.ml = el('path', { fill: 'none', stroke: shade(sk, -.55), 'stroke-width': 3.4, 'stroke-linecap': 'round', d: MOUTH.smile }, fc);
      this.mo = grp(fc, `<path d="M-14 23Q0 28 14 23 13 39 0 39-13 39-14 23Z" fill="#7d3a44"/><path d="M-12 24.500Q0 28.500 12 24.500L11 28.500Q0 32-11 28.500Z" fill="#fff"/><path d="M-7 36.500Q0 31 7 36.500 4 39 0 39-4 39-7 36.500Z" fill="#dd8580"/>`);
      this.mw = grp(fc, `<ellipse cx="0" cy="30" rx="6.500" ry="7.500" fill="#7d3a44"/>`);
      this.hf = grp(hd, H.front || '');
      this.hat = grp(hd, H.hat || '');
    };
    (o.order || ['cape', 'legs', 'body', 'armL', 'armR', 'over', 'head']).forEach(k => mk[k]());
    this.mv = {}; g.querySelectorAll('[data-m]').forEach(e => { (this.mv[e.dataset.m] = this.mv[e.dataset.m] || []).push(e); });
    this.blinkAt = 1 + Math.random() * 4;
    this.set({});
  }
  /* two-bone limb: start S, wanted end H, bone lengths, bend side */
  limb(S, H, a, b, bend) {
    let dx = H[0] - S[0], dy = H[1] - S[1], d = Math.hypot(dx, dy) || .01;
    const max = (a + b) * .995;
    if (d > max) { H = [S[0] + dx / d * max, S[1] + dy / d * max]; dx = H[0] - S[0]; dy = H[1] - S[1]; d = max; }
    const k = clamp((a * a - b * b + d * d) / (2 * d), -a, a), h = Math.sqrt(Math.max(0, a * a - k * k));
    const E = [S[0] + dx / d * k - dy / d * h * bend, S[1] + dy / d * k + dx / d * h * bend];
    const M = mix2(S, H, .5), C = [E[0] + (E[0] - M[0]) * .62, E[1] + (E[1] - M[1]) * .62];
    return { S, H, C, E };
  }
  dress(L, l, side) {
    for (const { y, a, b } of L.layers) {
      if (y.fr) { at(a, { d: fringe(l, y.t[0], y.t[1], y.w[0] / 2, y.out ? -side : side, y.fr, y.n || 12) }); continue; }
      at(a, { d: tube(l, y.t[0], y.t[1], y.w, -.5, .5, L.arm && !y.t[0]) });
      if (b) at(b, { d: side > 0 ? tube(l, y.t[0], y.t[1], y.w, -.5, -.12) : tube(l, y.t[0], y.t[1], y.w, -.5, -.16) });
    }
  }
  set(n, now) {
    const p = Object.assign(this.p, n), o = this.o;
    at(this.g, { transform: tr(p.x, p.y, 0, o.s * p.flip * p.turn, o.s) });
    const pel = [p.px, -o.leg + p.py], a = p.lean * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const T = (x, y) => [pel[0] + x * c - y * s, pel[1] + x * s + y * c];
    const bt = { transform: `translate(${R(pel[0])} ${R(pel[1])}) rotate(${R(p.lean)})` };
    [this.body, this.cape, this.over].forEach(e => e && at(e, bt));
    if (this.board) at(this.board, { transform: bt.transform + (p.board ? ` translate(${R(p.board[0])} ${R(p.board[1])}) rotate(${R(p.board[2] || 0)}) scale(${Math.round((p.board[3] === undefined ? 1 : p.board[3]) * 1000) / 1000} 1)` : '') });
    at(this.shadow, { opacity: R(clamp(.17 + p.lift / 900, .05, .17) * 100) / 100, cx: R(p.px), cy: R(6 - p.lift) });
    const bone = (o.leg - o.bootY) / 2 + 3;
    const leg = (L, x, f, k, fl, ang) => {
      const l = this.limb([pel[0] + x, pel[1] - 4], [f[0], f[1] - o.bootY], bone, bone, k);
      this.dress(L, l, fl);
      at(L.f, { transform: tr(l.H[0], l.H[1], ang, fl, 1) });
    };
    leg(this.Ll, -o.hip, p.fl, 1, -1, p.rl); leg(this.Lr, o.hip, p.fr, -1, 1, p.rr);
    const arm = (A, x, h, b, f, grip, rot) => {
      const S = T(x, -o.torso + 17), l = this.limb(S, h, o.armU, o.armL, b);
      this.dress(A, l, f);
      const an = (rot !== undefined ? rot : Math.atan2(l.H[1] - l.C[1], l.H[0] - l.C[0]) * 180 / Math.PI - 90);
      const m = { transform: tr(l.H[0], l.H[1], an, (f > 0 ? p.tl : p.tr) || -f, 1) }; // tl, tr: which way the thumb looks
      at(A.hg, m); at(A.pf, m); at(A.pb, m);
      for (const n in A.h) at(A.h[n], { display: n === grip ? 'inline' : 'none' });
      return l;
    };
    this.HL = arm(this.Al, -o.sw, p.hl, p.bl, 1, p.gl, p.wl); this.HR = arm(this.Ar, o.sw, p.hr, p.br, -1, p.gr, p.wr);
    const n0 = T(0, -o.torso - 6), rt = p.lean * .6 + p.tilt, hk = o.headS, r2 = rt * Math.PI / 180;
    const hc = this.hc = [n0[0] + Math.sin(r2) * 45 * hk, n0[1] - Math.cos(r2) * 45 * hk], ht = tr(hc[0], hc[1], rt, hk, hk);
    at(this.head, { transform: ht }); at(this.hb, { transform: ht });
    at(this.face, { transform: tr(p.lx * 8, p.ly * 6) });
    at(this.hat, { transform: tr(p.hat[0], p.hat[1], p.hat[2]) });
    at(this.bw, { transform: tr(0, -p.brow * 5) });
    let eye = p.eye;
    if (eye === 'open' && now !== undefined && ((now + this.blinkAt * 3) % (3.4 + this.blinkAt * .4)) < .13) eye = 'closed';
    const vis = (e, v) => at(e, { display: v ? 'inline' : 'none' });
    vis(this.eo, eye === 'open'); vis(this.ec, eye === 'closed'); vis(this.eh, eye === 'happy');
    const m = MOUTH[p.mouth];
    vis(this.mo, m === 'D'); vis(this.mw, m === 'O'); vis(this.ml, m.length > 2);
    if (m.length > 2) at(this.ml, { d: m });
    if (o.live) o.live(this, p);
  }
  rest() { this.set(Object.assign({}, this.p0, { x: this.p.x, y: this.p.y })); }
}
