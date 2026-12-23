/* ------------------------------------------------------------------
   Drawing helpers + a jointed 2D person (arms and legs follow the hands
   and feet by inverse kinematics, so hands always reach what they hold).
   All positions are set from JS as SVG attributes: no CSS animation on
   elements that carry a transform attribute (iPad Safari loses them).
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

/* ---------- hair (head centre = 0,0; face is 96 wide, top -54, chin 46) ---------- */
const HAIR = {
  short: c => ({ b: '', f: `<path fill="${c}" d="M-51 2C-62-46-36-74 2-73 42-74 62-44 51 2 48-12 44-20 37-27 18-20-8-22-24-35-30-24-44-18-51 2Z"/><path d="M-30-52Q-12-64 12-62" class="hl"/>` }),
  spiky: c => ({ b: '', f: `<path fill="${c}" d="M-51 2C-58-28-52-46-42-54L-46-68-28-64-22-82-6-70 8-86 18-70 36-78 36-62 52-62 48-46C56-34 56-16 51 2 47-12 43-20 36-26 20-18-8-20-26-34-34-24-46-16-51 2Z"/><path d="M-28-54Q-10-64 12-62" class="hl"/>` }),
  bob: c => ({ b: `<path fill="${shade(c, -.18)}" d="M-59-4C-64-62-32-78 0-78S64-62 59-4C62 24 60 40 50 52 20 60-20 60-50 52-60 40-62 24-59-4Z"/>`, f: `<path fill="${c}" d="M-52 26C-66-46-36-75 0-75S66-46 52 26C46 10 46-8 40-24 14-16-16-16-40-26-46-8-46 10-52 26Z"/><path d="M-32-52Q-12-65 14-63" class="hl"/>` }),
  pony: c => ({ b: `<path fill="${shade(c, -.15)}" d="M24-58C70-92 108-46 92 18 88 34 78 40 70 42 76 8 62-18 36-26Z"/>`, f: `<path fill="${c}" d="M-51 4C-62-46-36-74 0-74 40-74 62-46 51 4 48-10 44-20 36-28 24-40 6-46-8-46-20-34-42-24-51 4Z"/><circle cx="40" cy="-52" r="9" fill="#d98a8a"/><path d="M-32-50Q-14-64 10-63" class="hl"/>` }),
  tails: c => ({ b: `<path fill="${shade(c, -.12)}" d="M-44-34C-92-52-104 0-84 40-70 34-54 12-46-6ZM44-34C92-52 104 0 84 40 70 34 54 12 46-6Z"/>`, f: `<path fill="${c}" d="M-51 2C-62-46-36-74 0-74S62-46 51 2C46-14 40-24 30-30 16-24 4-34 0-46-4-34-16-24-30-30-40-24-46-14-51 2Z"/><circle cx="-52" cy="-30" r="8" fill="#e0b25e"/><circle cx="52" cy="-30" r="8" fill="#e0b25e"/><path d="M-34-48Q-20-62-6-64" class="hl"/>` }),
  curly: c => ({ b: `<g fill="${shade(c, -.16)}"><circle cx="-48" cy="-8" r="24"/><circle cx="48" cy="-8" r="24"/><circle cx="-50" cy="18" r="17"/><circle cx="50" cy="18" r="17"/></g>`, f: `<g fill="${c}"><circle cx="-44" cy="-34" r="22"/><circle cx="-22" cy="-54" r="24"/><circle cx="6" cy="-60" r="25"/><circle cx="32" cy="-48" r="23"/><circle cx="47" cy="-26" r="18"/><circle cx="-10" cy="-38" r="17"/><circle cx="16" cy="-38" r="16"/></g><path d="M-32-62Q-22-72-10-66M2-74Q14-80 24-70" class="hl"/>` }),
  bun: c => ({ b: `<circle cx="0" cy="-84" r="27" fill="${shade(c, -.12)}"/><path fill="${shade(c, -.16)}" d="M-54 0C-60-54-32-74 0-74S60-54 54 0C54 18 50 26 44 30L-44 30C-50 26-54 18-54 0Z"/>`, f: `<path fill="${c}" d="M-52 10C-62-46-36-75 0-75S62-46 52 10C48-10 40-26 14-46 4-34-30-30-42-14-48-6-50 2-52 10Z"/><path d="M-14-96Q0-106 14-96M-34-48Q-18-63 6-64" class="hl"/>` }),
  long: c => ({ b: `<path fill="${shade(c, -.15)}" d="M-57-6C-62-60-32-77 0-77S62-60 57-6C58 40 68 70 60 100 30 112-30 112-60 100-68 70-58 40-57-6Z"/>`, f: `<path fill="${c}" d="M-53 34C-66-46-36-75 0-75S66-46 53 34C49 4 44-22 18-46 8-32-30-28-42-12-48 0-50 18-53 34Z"/><path d="M-34-48Q-18-63 8-64" class="hl"/>` }),
  dad: c => ({ b: '', f: `<path fill="${c}" d="M-50 0C-60-42-40-70-2-72 40-74 60-46 50 0 47-14 44-24 38-32 14-40-20-28-34-44-42-32-46-18-50 0Z"/><path fill="${c}" d="M-24 22C-14 14-4 15 0 18 4 15 14 14 24 22 14 30 4 28 0 25-4 28-14 30-24 22Z"/><path d="M-28-52Q-12-62 10-61" class="hl"/>` })
};
const HEAD = 'M-48-6C-48-44-26-55 0-55S48-44 48-6C48 27 28 47 0 47S-48 27-48-6Z';
const JAW = 'M-48-6C-48 27-28 47 0 47S48 27 48-6C45 21 26 37 0 37S-45 21-48-6Z';
const MOUTH = {
  smile: 'M-11 24Q0 34 11 24',
  soft: 'M-8 26Q0 31 8 26',
  flat: 'M-7 28L7 28',
  wow: 'O', open: 'D', chew: 'M-9 27Q-3 32 1 27Q5 32 9 27'
};

class Person {
  constructor(parent, o) {
    o = this.o = Object.assign({
      s: 1, leg: 80, torso: 84, sw: 35, ww: 32, armU: 44, armL: 42, armW: 21, legW: 25, headS: 1,
      skin: '#f0c5a4', hair: '#6d4c41', hs: 'short', top: '#7d9cc4', bottom: '#5f6a92', shoe: '#8a5a55',
      sleeve: .55, pants: 1, deco: '', skirt: '', extra: '', cape: '', armsTop: false
    }, o);
    this.p = { x: 0, y: 0, flip: 1, px: 0, py: 0, lean: 0, tilt: 0, lx: 0, ly: 0, sq: 1,
      hl: [-o.sw - 13, -o.leg * .87], hr: [o.sw + 13, -o.leg * .87], fl: [-17, 0], fr: [17, 0], bl: 1, br: -1, kl: 1, kr: -1, ra: 0, la: 0,
      eye: 'open', mouth: 'smile', wind: 0 };
    const sk2 = shade(o.skin, -.12), t2 = shade(o.top, -.13), b2 = shade(o.bottom, -.13);
    const g = this.g = el('g', {}, parent);
    const cap = { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' };
    this.shadow = o.shadow === false ? null : el('ellipse', { cx: 0, cy: 4, rx: 48, ry: 9, fill: '#3d3552', opacity: .16 }, g);
    if (o.cape) { this.cape2 = el('path', { fill: o.cape }, g); this.cape = el('path', { fill: 'none', stroke: shade(o.cape, -.16), 'stroke-width': 5, 'stroke-linecap': 'round' }, g); }
    const H = HAIR[o.hs](o.hair);
    this.hb = grp(g, H.b);
    const mkLeg = far => {
      const a = el('path', { stroke: far ? shade(o.skin, -.06) : o.skin, 'stroke-width': o.legW - 5, ...cap }, g);
      const b = el('path', { stroke: far ? b2 : o.bottom, 'stroke-width': o.legW, ...cap }, g);
      const f = grp(g, `<path fill="${far ? shade(o.shoe, -.12) : o.shoe}" d="M-13-10C-12-19 9-20 13-11 23-9 30-3 29 4L-13 4Z"/><path fill="#fff" opacity=".55" d="M-13 1L29 1 29 5-13 5Z"/>`);
      return { a, b, f };
    };
    this.L = mkLeg(true); this.Rg = mkLeg(false);
    if (o.legs === false) [this.L, this.Rg].forEach(l => [l.a, l.b, l.f].forEach(e => { e.style.display = 'none'; }));
    const w = o.ww, s = o.sw, T = o.torso;
    this.body = grp(g, `<path fill="${o.bottom}" d="M${-w}-12L${w}-12 ${w - 1} 8Q${w - 3} 17 0 16-${w - 3} 17 ${-w + 1} 8Z"/>` +
      `<path fill="${o.skin}" d="M-10${-T - 16}L10${-T - 16} 11${-T + 6}-11${-T + 6}Z"/><path fill="${sk2}" d="M-10${-T - 8}Q0${-T + 3} 10${-T - 8}L11${-T + 6}-11${-T + 6}Z"/>` +
      `<path fill="${o.top}" d="M${-w} 0C${-w - 2} ${-T * .4} ${-s - 1} ${-T + 34} ${-s} ${-T + 17}C${-s} ${-T + 4} ${-s + 12} ${-T - 3}-13${-T - 5}Q0${-T + 7} 13${-T - 5}C${s - 12} ${-T - 3} ${s} ${-T + 4} ${s} ${-T + 17}C${s + 1} ${-T + 34} ${w + 2} ${-T * .4} ${w} 0Q0 7 ${-w} 0Z"/>` +
      `<path fill="${t2}" opacity=".55" d="M${-w} 0C${-w - 2} ${-T * .4} ${-s - 1} ${-T + 34} ${-s} ${-T + 17}C${-s + 12} ${-T * .55} ${-w + 12}-22 ${w}-6L${w} 0Q0 7 ${-w} 0Z"/>` +
      o.deco + (o.skirt ? `<path fill="${o.skirt}" d="M${-w} -16L${w}-16C${w + 8} 6 ${w + 16} 22 ${w + 19} 36Q0 48 ${-w - 19} 36C${-w - 16} 22 ${-w - 8} 6 ${-w}-16Z"/><path fill="${shade(o.skirt, -.14)}" opacity=".6" d="M${-w - 19} 36Q0 48 ${w + 19} 36L${w + 16} 27Q0 38 ${-w - 16} 27Z"/>` : ''));
    const mkArm = far => {
      const G = el('g', {}, o.armsTop ? null : g);
      const a = el('path', { stroke: far ? shade(o.skin, -.05) : o.skin, 'stroke-width': o.armW - 4, ...cap }, G);
      const b = el('path', { stroke: far ? t2 : shade(o.top, -.05), 'stroke-width': o.armW, ...cap }, G);
      const h = grp(G, `<circle r="${o.armW * .56}" fill="${far ? shade(o.skin, -.05) : o.skin}"/><path d="M-3${-o.armW * .5}Q${o.armW * .62}${-o.armW * .78} ${o.armW * .58}${-o.armW * .05}" fill="none" stroke="${far ? shade(o.skin, -.05) : o.skin}" stroke-width="7" stroke-linecap="round"/>`);
      return { G, a, b, h };
    };
    this.AL = mkArm(true); this.AR = mkArm(false);
    const hd = this.head = el('g', {}, g);
    grp(hd, `<circle cx="-47" cy="4" r="10" fill="${sk2}"/><circle cx="47" cy="4" r="10" fill="${o.skin}"/><path d="${HEAD}" fill="${o.skin}"/><path d="${JAW}" fill="${sk2}" opacity=".7"/>`);
    const fc = this.face = el('g', {}, hd);
    grp(fc, `<ellipse cx="-29" cy="19" rx="9.5" ry="6.5" fill="#e08a7f" opacity=".42"/><ellipse cx="29" cy="19" rx="9.5" ry="6.5" fill="#e08a7f" opacity=".42"/>`);
    this.eo = grp(fc, `<g fill="${INK}"><ellipse cx="-18" cy="4" rx="5.6" ry="7.6"/><ellipse cx="18" cy="4" rx="5.6" ry="7.6"/></g><g fill="#fff"><circle cx="-16" cy="1" r="2.1"/><circle cx="20" cy="1" r="2.1"/></g>`);
    this.ec = grp(fc, `<path d="M-25 4Q-18 11-11 4M11 4Q18 11 25 4" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`);
    this.eh = grp(fc, `<path d="M-25 7Q-18-3-11 7M11 7Q18-3 25 7" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`);
    this.br = grp(fc, `<path d="M-26-10Q-18-15-11-11M11-11Q18-15 26-10" fill="none" stroke="${shade(o.hair, -.15)}" stroke-width="4" stroke-linecap="round"/>`);
    grp(fc, `<path d="M-3 14Q1 18 5 14" fill="none" stroke="${shade(o.skin, -.28)}" stroke-width="3.4" stroke-linecap="round"/>`);
    this.ml = el('path', { fill: 'none', stroke: shade(o.skin, -.55), 'stroke-width': 3.8, 'stroke-linecap': 'round', d: MOUTH.smile }, fc);
    this.mo = grp(fc, `<path d="M-13 22Q0 26 13 22 12 38 0 38-12 38-13 22Z" fill="#8a3f46"/><path d="M-7 34Q0 28 7 34 4 38 0 38-4 38-7 34Z" fill="#e08a86"/>`);
    this.mw = grp(fc, `<ellipse cx="0" cy="29" rx="6.5" ry="7.5" fill="#8a3f46"/>`);
    this.hf = grp(hd, H.f + o.extra);
    if (o.armsTop) { g.appendChild(this.AL.G); g.appendChild(this.AR.G); }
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
    const M = mix2(S, H, .5), C = [E[0] + (E[0] - M[0]) * .55, E[1] + (E[1] - M[1]) * .55];
    return { S, H, C, E };
  }
  q(l, t) { // first part (0..t) of the quadratic S-C-H
    const c = mix2(l.S, l.C, t), e = mix2(c, mix2(l.C, l.H, t), t);
    return `M${R(l.S[0])} ${R(l.S[1])}Q${R(c[0])} ${R(c[1])} ${R(e[0])} ${R(e[1])}`;
  }
  set(n, now) {
    const p = Object.assign(this.p, n), o = this.o;
    at(this.g, { transform: tr(p.x, p.y, 0, o.s * p.flip, o.s) });
    const pel = [p.px, -o.leg + p.py], a = p.lean * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const T = (x, y) => [pel[0] + x * c - y * s, pel[1] + x * s + y * c];
    at(this.body, { transform: `translate(${R(pel[0])} ${R(pel[1])}) rotate(${R(p.lean)})` + (p.sq !== 1 ? ` scale(${R(2 - p.sq)} ${p.sq})` : '') });
    if (this.shadow) at(this.shadow, { cy: R(4 - (p.lift || 0)), opacity: R(clamp(.17 + (p.lift || 0) / 1200, .05, .17) * 100) / 100, cx: R(p.px) });
    const bone = (o.leg - 11) / 2;
    const leg = (L, x, f, k, fl, ang) => {
      const S = [pel[0] + x, pel[1] + 4], knee = x < 0 ? p.knL : p.knR; // knL/knR: knee placed by hand (sitting on the ground)
      const l = knee ? { S, H: [f[0], f[1] - 8], C: knee } : this.limb(S, [f[0], f[1] - 8], bone, bone, k);
      at(L.a, { d: this.q(l, 1) }); at(L.b, { d: this.q(l, o.pants) });
      at(L.f, { transform: tr(l.H[0], l.H[1] + 5, ang, fl, 1) });
    };
    leg(this.L, -o.ww * .5, p.fl, p.kl, p.fdl || -1, p.la); leg(this.Rg, o.ww * .5, p.fr, p.kr, p.fdr || 1, p.ra);
    const arm = (A, x, h, b, f) => {
      const S = T(x, -o.torso + 15); if (p.elbow) b = clamp((h[0] - S[0]) / 34, -1, 1); // elbow: 1 = elbows always hang down
      const l = this.limb(S, h, o.armU, o.armL, b);
      at(A.a, { d: this.q(l, 1) }); at(A.b, { d: this.q(l, o.sleeve) });
      const an = Math.atan2(l.H[1] - l.C[1], l.H[0] - l.C[0]) * 180 / Math.PI + 90;
      at(A.h, { transform: tr(l.H[0], l.H[1], an, f, 1) });
      return l.H;
    };
    this.HL = arm(this.AL, -o.sw + 7, p.hl, p.bl, 1); this.HR = arm(this.AR, o.sw - 7, p.hr, p.br, -1);
    const n0 = T(0, -o.torso - 8), rt = p.lean * .6 + p.tilt, hk = o.headS, r2 = rt * Math.PI / 180;
    const hc = this.hc = [n0[0] + Math.sin(r2) * 44 * hk, n0[1] - Math.cos(r2) * 44 * hk];
    const ht = tr(hc[0], hc[1], rt, hk, hk);
    at(this.head, { transform: ht }); at(this.hb, { transform: ht });
    at(this.face, { transform: tr(p.lx * 9, p.ly * 7) });
    let eye = p.eye;
    if (eye === 'open' && now !== undefined && ((now + this.blinkAt * 3) % (3.4 + this.blinkAt * .4)) < .13) eye = 'closed';
    const vis = (e, v) => at(e, { display: v ? 'inline' : 'none' });
    vis(this.eo, eye === 'open'); vis(this.ec, eye === 'closed'); vis(this.eh, eye === 'happy');
    const m = MOUTH[p.mouth];
    vis(this.mo, m === 'D'); vis(this.mw, m === 'O'); vis(this.ml, m.length > 2);
    if (m.length > 2) at(this.ml, { d: m });
    if (this.cape) {
      const A = T(-o.sw + 6, -o.torso + 6), B = T(o.sw - 6, -o.torso + 6), w = p.wind, z = p.cw || 0, dn = o.torso + o.leg * .62;
      const q = k => [Math.sin(z * 6 + k) * 9 * w, Math.cos(z * 5 + k) * 6 * w];
      const L = [A[0] - 24 - 62 * w + q(0)[0], A[1] + dn - 44 * w + q(0)[1]], M = [A[0] + 28 - 58 * w + q(1.3)[0], A[1] + dn + 8 - 30 * w + q(1.3)[1]], N = [B[0] + 22 - 46 * w + q(2.6)[0], B[1] + dn - 16 * w + q(2.6)[1]];
      const P = (v, dx = 0, dy = 0) => `${R(v[0] + dx)} ${R(v[1] + dy)}`;
      at(this.cape2, { d: `M${P(A)}C${P(A, -26 - 20 * w, 46)} ${P(L, -4, -50)} ${P(L)}Q${P(M, -16, 12)} ${P(M)}T${P(N)}C${P(N, 4, -50)} ${P(B, 14, 40)} ${P(B)}Z` });
      at(this.cape, { d: `M${P(A, 6, 30)}Q${P(mix2(A, M, .5), -14, 0)} ${P(mix2(A, M, .93))}M${P(A, 30, 40)}Q${P(mix2(B, N, .5), -30, 0)} ${P(mix2(M, N, .72), 0, -10)}` });
    }
  }
  /* hand position (person's own units) of a point given in scene units */
  loc(X, Y) { const p = this.p, s = this.o.s; return [(X - p.x) / s / p.flip, (Y - p.y) / s]; }
  world(q) { const p = this.p, s = this.o.s; return [p.x + q[0] * s * p.flip, p.y + q[1] * s]; }
}

/* ---------- the cast: the same people through the whole deck ---------- */
const apron = (T, w) => `<path fill="#f4ead9" d="M-20${-T + 14}L20${-T + 14} 24-24 ${w + 1}-18 ${w + 6} 22-${w + 6} 22-${w + 1}-18-24-24Z"/><path d="M-20${-T + 14}L-26${-T}M20${-T + 14}L26${-T}" stroke="#f4ead9" stroke-width="5"/><path d="M-14-30Q0-22 14-30" fill="none" stroke="#d8c7ac" stroke-width="3"/>`;
const stripes = (c, T, w) => [.28, .5, .72].map(k => `<path d="M${-w - 1} ${-T * k}Q0 ${-T * k + 7} ${w + 1} ${-T * k}" fill="none" stroke="${c}" stroke-width="8"/>`).join('');
const CAST = {
  marge: { leg: 130, torso: 112, sw: 42, ww: 38, armU: 62, armL: 60, armW: 24, skin: '#f2c9a9', hair: '#a5603f', hs: 'bun', top: '#c07f86', bottom: '#7a5a78', skirt: '#7a5a78', sleeve: .5, deco: apron(112, 38) },
  ben: { skin: '#eebd98', hair: '#54403c', hs: 'spiky', top: '#5b7fb2', bottom: '#5b7fb2', shoe: '#bf5f5a', sleeve: 1, cape: '#c4635d', deco: `<path fill="#ecc873" d="M-19-66L19-66 23-54 0-30-23-54Z" stroke="#c4635d" stroke-width="4" stroke-linejoin="round"/><path d="M-6-60L-6-42M-6-60Q7-60 5-54 4-51-5-51 8-51 6-45 4-41-6-42" fill="none" stroke="#c4635d" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M-33-9L33-9 33 2-33 2Z" fill="#ecc873"/>` },
  mia: { skin: '#f3cbad', hair: '#d6a35f', hs: 'tails', top: '#7fa48f', bottom: '#7fa48f', skirt: '#7fa48f', pants: 0, shoe: '#a5466f', sleeve: .42, deco: '<circle cx="0" cy="-58" r="3.4" fill="#f4ead9"/><circle cx="0" cy="-42" r="3.4" fill="#f4ead9"/><path d="M-16-84Q0-70 16-84" stroke="#f4ead9" stroke-width="9" fill="none" stroke-linecap="round"/>' },
  leo: { skin: '#c98f68', hair: '#3f3236', hs: 'curly', top: '#dfa862', bottom: '#5c6a84', shoe: '#f0e6d8', pants: .55, sleeve: .42, deco: stripes('#f3dcae', 84, 34) },
  zoe: { skin: '#e8b48e', hair: '#3e3340', hs: 'bob', top: '#b06a86', bottom: '#5a6189', shoe: '#e0b25e', sleeve: 1, deco: '<path d="M0-44C-9-56-22-44 0-28 22-44 9-56 0-44Z" fill="#f2d3cf"/>' },
  sam: { skin: '#f5d0b2', hair: '#c4713f', hs: 'short', top: '#6f9a9c', bottom: '#8a6a58', shoe: '#5d5470', pants: .5, sleeve: .45, deco: '<path d="M-12-48L0-68 12-48ZM-3-48L3-48 3-38-3-38Z" fill="#f4ead9"/>' },
  dad: { leg: 132, torso: 116, sw: 47, ww: 40, armU: 64, armL: 62, armW: 27, legW: 32, skin: '#eebf9c', hair: '#5d463f', hs: 'dad', top: '#7f9bb8', bottom: '#8c7560', shoe: '#6a5563', sleeve: .45 },
  mum: { leg: 126, torso: 108, sw: 40, ww: 36, armU: 60, armL: 58, armW: 23, legW: 28, skin: '#f2cbb0', hair: '#8a5a44', hs: 'long', top: '#d59a86', bottom: '#d59a86', skirt: '#d59a86', pants: 0, shoe: '#8d6f9a', sleeve: .4 }
};
for (const k of ['ben', 'mia', 'leo', 'zoe', 'sam']) CAST[k].s = 1.12;
