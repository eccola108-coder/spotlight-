/* The family of clay party people: the same body, face, hands and way of sewing clothes for everyone. */
import { Part } from './part.js';
import { solve, inv, at, DIM } from '../src/rig.js';
import { sph, ell, cap, chain, tube, curve, box, tor, cyl, rot, both, cut, uni, above, below, grow, shell, noise, ss, mix, rgb, cmix, smin, smax, clamp } from './sdf.js';
const { abs, sin, cos, sqrt, atan2, PI, max, min, hypot } = Math;
export const MAT = { skin: 0, cloth: 1, denim: 2, hair: 3, rubber: 4, brass: 5, gloss: 6, wood: 7, eye: 8, felt: 9, paper: 10, screen: 11, metal: 12, bulb: 13 };
export const PAT = { none: 0, plaid: 1, check: 2, stripes: 3, dots: 4, knit: 5 };

const headF = (o = {}) => { const fat = o.fat || 0, jw = o.jaw || 0, S = [[ell(0, .200, -.012, .128, .135, .140), 0], [ell(0, .125, .022, .104 + fat, .108, .108), .05], [ell(0, .060 - (o.chin || 0), .064, .040 + jw, .034, .040), .055], [sph(-.058, .106, .064, .046 + fat), .04], [sph(.058, .106, .064, .046 + fat), .04]]; return (x, y, z) => { let d = 9; for (const [f, k] of S) d = smin(d, f(x, y, z), k); return d; }; };

export class Fig {
  constructor(name, pose) { this.name = name; this.parts = []; this.spec = pose; this.M = solve(pose); this.inv = Object.fromEntries(Object.entries(this.M).filter(([, m]) => m.length === 16).map(([k, m]) => [k, inv(m)])); if (this.M.reach > 1) console.warn(name, 'reach', this.M.reach.toFixed(3)); }
  part(o) { return new Part(this, o); }
  loc(b, x, y, z) { return at(this.inv[b], [x, y, z]); }

  /* ---------- head ---------- */
  head(o) {
    const E = DIM.eye, r = DIM.eyeR, F0 = headF(o), ew = o.ew || .0375, eu = o.eu || .0290, el = o.el || .0215, tilt = o.tilt ?? .10, F = this.F = (x, y, z) => { const ax = abs(x) - E[0], q = sqrt(ax * ax + (y - E[1]) ** 2 + (z - E[2]) ** 2) - r - .0042; return smin(F0(x, y, z), q, .020); };
    /* the opening between the lids: two arcs */
    const upY = u => { const v = clamp(1 - u * u); return eu * v ** .62 + tilt * u * ew * .55; }, loY = u => { const v = clamp(1 - u * u); return -el * v ** .75 + tilt * u * ew * .55; };
    const almond = (x, y) => { const s = x < 0 ? -1 : 1, u = (abs(x) - E[0]) / ew, v = y - E[1]; if (abs(u) >= 1) return hypot((abs(u) - 1) * ew, v - tilt * (u < 0 ? -1 : 1) * ew * .55); return max(v - upY(u), loY(u) - v) * .86; };
    const skin = rgb(o.skin), deep = cmix(skin, rgb(o.blushCol || '#cf6656'), .55), my = o.my ?? .074, w = o.mw ?? .038, H = o.mh ?? .024, up = o.mup ?? .011;
    this.surf = (x, y) => { let z = .26; for (let i = 0; i < 60; i++) { const d = F(x, y, z); if (d < .0004) break; z -= d * .8; } return z; };
    const yT = x => my + up * (x / w) ** 2, open = o.mouth === 'open', pat = (x, y) => { const ax = abs(x) / w; if (ax >= 1) return hypot((ax - 1) * w, y - yT(w)); const u = 1 - ax * ax; return max(y - yT(x), yT(x) - H * u ** .65 - y) * .8; }, D = (x, y, z) => smax(pat(x, y), .080 - z, .004);
    const line = curve([-1, -.5, 0, .5, 1].map(t => { const x = t * w, y = yT(x); return [x, y, this.surf(x, y)]; }), 5), lineF = chain(line, .0001, 0), rl = o.lip && rgb(o.lip), O = o.mouth === 'o', oc = [o.mx || 0, my, 0];
    const s = this.part({ name: 'face', mat: MAT.skin, vox: .0034, tris: o.tris || 8200, k: .012, soft: 1, col: (X, Y, Z) => {
      const [x, y, z] = this.loc('head', X, Y, Z); let c = skin; const f = F(x, y, z), ck = hypot(abs(x) - .070, (y - .108) * 1.2, z - .088); c = cmix(c, deep, .55 * (o.blush ?? 1) * ss(.050, .012, ck)); c = cmix(c, deep, .35 * ss(.024, .006, hypot(x, y - .116, z - .140))); if (abs(x) > .118) c = cmix(c, deep, .30); if (z > .09) { const q = almond(x, y); if (q < .004) c = cmix(c, rgb('#8a4a42'), .55 * ss(.004, .0, q)); if (o.shadow && y > E[1]) c = cmix(c, rgb(o.shadow), .6 * ss(.020, .004, q)); }
      if (z > .05) { if (open) { if (pat(x, y) < .003 && f < -.0035) c = rgb('#74292f'); else c = cmix(c, rl || deep, (rl ? 1 : .5) * ss(.0066, .0042, pat(x, y))); } else if (O) { const q = hypot(x - oc[0], y - oc[1]); c = q < .008 ? rgb('#6b2a2c') : cmix(c, rl || deep, .8 * ss(.021, .015, q)); } else { const q = lineF(x, y, z); if (rl) c = cmix(c, rl, ss(.012, .0085, q)); c = cmix(c, rgb('#7d3a35'), ss(.0056, .0034, q)); } }
      if (o.paint) c = o.paint(x, y, z, c, pat) || c; return c; } });
    if (open || O) s.wmix = (X, Y, Z) => { const [x, y, z] = this.loc('head', X, Y, Z); return ['jaw', ss(my + .006, my - .012, y - up * (x / w) ** 2 * .8) * ss(.0, .06, z) * ss(-.02, .02, y)]; };
    s.add('head', F, 0); for (const x of [-1, 1]) s.add('head', cut(rot(ell(0, 0, 0, .013, .037, .025), [x * 22, 0, x * -8], [x * .127, .150, -.012]), ell(x * .143, .152, -.004, .012, .023, .014), .006), .010);
    s.sub('head', (x, y, z) => smax(almond(x, y), E[2] + .012 - z, .003), .0028);
    s.add('head', cap([0, .160, .108], [0, .126, .124], .007, .011), .022).add('head', ell(0, .117, .130, .018 + (o.nose || 0), .0145, .018 + (o.nose || 0)), .014);
    for (const x of [-1, 1]) s.sub('head', sph(x * .0085, .106, .140, .0040), .005);
    if (open) { s.add('head', (x, y, z) => max(abs(pat(x, y) - .0012) - .0032, F(x, y, z) - .0018, .06 - z), .007); s.sub('head', D, .004); }
    else if (O) { s.add('head', tor(oc[0], oc[1], this.surf(oc[0], oc[1]) - .001, .0125, .0070, 'z'), .010).sub('head', cap([oc[0], oc[1], .09], [oc[0], oc[1], .2], .0062), .004); }
    else { if (rl) { s.add('head', tube([[-w * .85, my + up * .72 + .003, 0], [-w * .35, my + .0085, 0], [0, my + .006, 0], [w * .35, my + .0085, 0], [w * .85, my + up * .72 + .003, 0]].map(p => [p[0], p[1], this.surf(p[0], p[1]) - .002]), [.002, .0055, .005, .0055, .002]), .006); s.add('head', tube([[-w * .7, my + up * .3 - .002, 0], [0, my - .0085, 0], [w * .7, my + up * .3 - .002, 0]].map(p => [p[0], p[1], this.surf(p[0], p[1]) - .002]), [.002, .0068, .002]), .006); } s.sub('head', chain(line.map(p => [p[0], p[1], p[2] + .0015]), .0036, 0), .004); for (const e of [line[0], line[line.length - 1]]) s.sub('head', sph(e[0] * 1.06, e[1] + .001, e[2] + .004, .0065), .009); }
    s.add('head', cap([0, -.030, -.020], [0, .075, -.012], .034, .040), .026); s.add('chest', cap([0, .225, -.012], [0, .300, -.018], .042, .037), .030);
    if (open) {
      this.part({ name: 'teeth', mat: MAT.gloss, vox: .0028, tris: 260, col: '#f7f2ea', k: .002 }).add('head', (x, y, z) => max(abs(F(x, y, z) + .0085) - .0035, pat(x, y) - .003, yT(x) - (o.teeth ?? .0105) - y, .06 - z), 0);
      this.part({ name: 'tongue', mat: MAT.gloss, vox: .0032, tris: 200, col: '#d0686b', k: .002 }).add('jaw', (x, y, z) => { y += .105; z += .005; return max(pat(x, y) - .003, .06 - z, ell(0, my - H * 1.02, .100, .024, .013, .022)(x, y, z)); }, 0);
    }
    /* eyes: a real ball, an iris drawn by the shader, lids that open and close */
    for (const e of ['L', 'R']) this.part({ name: 'eye' + e, mat: MAT.eye, vox: .005, tris: 420, col: o.iris || '#6b4a32', uvBone: 'eye' + e, uv: q => q[2] > 0 ? [q[0] / r, q[1] / r] : [1.5, 1.5] }).add('eye' + e, sph(0, 0, 0, r));
    const lc = o.lidCol ? rgb(o.lidCol) : o.shadow ? cmix(skin, rgb(o.shadow), .6) : cmix(skin, deep, .22), L = this.part({ name: 'lids', mat: MAT.skin, vox: .0036, tris: 900, tau: .001, k: 0, col: () => lc }), lcol = o.lashCol || (o.lash ? '#2a1c1c' : '#5a3b30'), la = this.part({ name: 'lash', mat: MAT.hair, vox: .0026, tris: o.lash ? 1500 : 800, tau: .001, k: 0, col: lcol });
    for (const x of [1, -1]) { const b = x > 0 ? 'L' : 'R'; L.add('lid' + b, both(both(sph(0, 0, 0, r + .0026), above(0), .0015), (a, b, c) => -c - .004, .002));
      const arc = [], q = r + .0024; for (let a = -66; a <= 66; a += 11) arc.push([q * sin(a * PI / 180), .0004, q * cos(a * PI / 180)]); la.add('lid' + b, chain(arc, o.lash ? .0026 : .0018, .001));
      const P = [], R = [], n = 12; for (let i = 0; i <= n; i++) { const u = -.97 + 1.95 * i / n, X = E[0] + u * ew, Y = E[1] + upY(min(u, .985)) + .0006; P.push([x * X, Y, this.surf(x * X, Y) - .0004]); R.push((o.lash ? .0024 : .0015) + (o.lash ? .0024 : .0011) * sin(PI * clamp(i / n * .72 + .14))); }
      la.add('head', chain(P, R, .001)); if (o.lash) for (const [i, l] of [[12, .017], [11, .015], [9, .012]]) { const p = P[i], d = (i - 6) / 6; la.add('head', cap(p, [p[0] + x * l * (.55 + .4 * d), p[1] + l * .62, p[2] - l * .30 * d], .0029, .0009)); } }
    const by = o.browY ?? .216, bt = o.browT || 0, bc = o.browCol || o.hair, br = this.part({ name: 'brows', mat: MAT.hair, vox: .003, tris: 420, col: bc || '#4a3226', k: .001 });
    for (const x of [1, -1]) br.add('head', tube([[.024, by + .002 + bt], [.052, by + .008 + bt * .2], [.088, by - .006 - bt * .6]].map(([a, b]) => [x * a, b, this.surf(x * a, b) + .0005]), [.0058 * (o.browW || 1), .0066 * (o.browW || 1), .0026]));
    return s;
  }
  /* ---------- arms and hands ---------- */
  hand(p, side, o = {}) {
    const b = 'hand' + side, s = side === 'L' ? -1 : 1, z = o.size || 1.08, C = Array.isArray(o.curl) ? o.curl : [0, 1, 2, 3].map(i => (o.curl ?? 14) + i * (o.fan ?? 3)), S = o.spread ?? 5, g = o.g || 0;
    p.add(b, (x, y, zz) => ell(0, -.045 * z, .001, .0185 * z + g, .050 * z + g, .0385 * z + g)(x, y, zz), .012); p.add(b, cap([0, .012, 0], [0, -.03 * z, 0], .0235 + g, .026 * z + g), .016);
    const F = [[.0275, -.076, .066], [.0095, -.083, .073], [-.0090, -.080, .068], [-.0262, -.070, .054]];
    F.forEach(([fz, fy, len], i) => { const P = [[0, fy * z + .012, fz * z]]; let a = 0, q = P[0]; [.42, .32, .28].forEach((k, j) => { a += C[i] * (j ? 1.15 : 1); const A = a * PI / 180, sp = (1.4 - i) * S * PI / 180, l = (len + (j ? 0 : .02)) * k * z; q = [q[0] + s * sin(A) * l, q[1] - cos(A) * l * cos(sp), q[2] + sin(sp) * l * cos(A)]; P.push(q); }); p.add(b, chain(P, [.0125 * z + g, .0118 * z + g, .0112 * z + g, .0098 * z + g], .003), .005); });
    const t = o.thumb || [.35, .75, .55], T0 = [s * .004, -.020 * z, .024 * z], n1 = hypot(t[0], t[1], t[2]), T1 = [T0[0] + s * t[0] / n1 * .042 * z, T0[1] - t[1] / n1 * .042 * z, T0[2] + t[2] / n1 * .042 * z], T2 = o.thumb2 ? [T1[0] + s * o.thumb2[0] * z, T1[1] - o.thumb2[1] * z, T1[2] + o.thumb2[2] * z] : [T1[0] + s * (t[0] + .25) / n1 * .024 * z, T1[1] - (t[1] + .35) / n1 * .030 * z, T1[2] + (t[2] - .45) / n1 * .026 * z];
    p.add(b, chain([T0, T1, T2], [.0165 * z + g, .0138 * z + g, .0108 * z + g], .004), .012); return p;
  }
  arm(side, o) { const c = rgb(o.skin), d = cmix(c, rgb('#c9705f'), .32), p = this.part({ name: 'arm' + side, mat: MAT.skin, vox: .0042, tris: o.tris || 2600, k: .02, tau: .012, col: (X, Y, Z) => { const [x, y, z] = this.loc('hand' + side, X, Y, Z); return cmix(c, d, ss(-.085, -.13, y) * .8); } }), u = 'uarm' + side, f = 'farm' + side, a = DIM.ua, l = DIM.fa; if (!o.only) { p.add(u, cap([0, .0, 0], [0, -a, 0], .039, .0315)); } p.add(f, cap([0, o.only ? -.10 : 0, 0], [0, -l, 0], t => .0315 + .004 * sin(PI * min(1, t * 1.7)) - .0085 * t)); this.hand(p, side, o); return p; }
  glove(side, o) { const p = this.part({ name: 'glove' + side, mat: MAT.felt, vox: .0044, tris: o.tris || 2400, k: .018, tau: .012, col: o.col || '#f4f0e8' }); this.hand(p, side, { size: 1.12, g: .0012, ...o }); p.add('farm' + side, cap([0, -DIM.fa + .035, 0], [0, -DIM.fa, 0], .034, .028), .012); p.add('farm' + side, tor(0, -DIM.fa + .036, 0, .033, .0085), .004); return p; }
  /* ---------- clothes ---------- */
  torso(p, g = 0, o = {}) { const w = o.w || 0; const hg = o.hipg || 0; p.add('hips', ell(0, .005, 0, .100 + g + w + hg, .090 + g + hg, .080 + g + hg), .04); p.add('chest', ell(0, -.02, 0, .086 + g + w, .10 + g, .068 + g + w * .6), .05, o.soft ? 'chest' : undefined); p.add('chest', ell(0, .11, .002, .110 + g + w, .135 + g, .080 + g + w * .5), .05); p.add('chest', cap([-.098, .218, -.006], [.098, .218, -.006], .048 + g, .048 + g), .035); return p; }
  shirt(o) {
    const p = this.part({ name: o.name || 'shirt', mat: o.mat ?? MAT.cloth, pat: o.pat || 0, vox: .0058, tris: o.tris || 4200, k: .03, col: o.col, uvBone: 'chest' }), g = o.g ?? .012; this.torso(p, g, o);
    if (o.flare !== undefined) p.add(o.tail || 'hips', cap([0, .05, 0], [0, o.hem - .04, 0], .094 + g, .098 + g + o.flare, .84), .03);
    if (o.hem < 0 && o.over !== 0) for (const s of ['L', 'R']) p.add('thigh' + s, cap([0, .02, 0], [0, o.hem - .06, 0], (o.over || .070) + .020, (o.over || .070) + .022 + (o.flare || 0) * .5), .035);
    const v = o.neck ?? .041; p.sub('chest', cap([0, .262 - (o.deep || 0), .030], [0, .42, .050], v, v + .02), .008); if (o.vneck) p.sub('chest', rot(cap([0, .0, .0], [0, .14, 0], .004, .052), [0, 6, 0], [0, .262 - o.vneck, .105]), .006);
    if (o.hem !== undefined) { p.int('hips', above(o.hem), .006); p.sub('hips', ell(0, o.hem - .012, 0, .100 + (o.flare || 0), .022, .070 + (o.flare || 0) * .84), .004); }
    for (const s of ['L', 'R']) { const n = o['sleeve' + s] ?? o.sleeve ?? .5, r = o.sr ?? .050, u = 'uarm' + s, f = 'farm' + s; if (!n) continue; if (n <= 1) { const l = n * DIM.ua; p.add(u, cut(both(cap([0, .0, 0], [0, -l - .04, 0], r, r + (o.sflare ?? .006)), above(-l), .005), cap([0, -l - .03, 0], [0, -l + .004, 0], r - .011), .004), .030); } else { const l = (n - 1) * DIM.fa; p.add(u, cap([0, 0, 0], [0, -DIM.ua, 0], r, r - .007), .030); p.add(f, cut(both(cap([0, 0, 0], [0, -l - .03, 0], r - .007, r - .013 + (o.cuffw || 0)), above(-l), .004), cap([0, -l - .02, 0], [0, -l + .002, 0], r - .024 + (o.cuffw || 0)), .004), .022); } }
    const am = o.fold ?? .0052; p.disp((x, y, z) => am * (noise(x * 9 + 3, y * 21, z * 9) * .9 + noise(x * 22, y * 34 + 7, z * 20) * .35)); if (o.after) o.after(p); return p;
  }
  collar(o) { const p = this.part({ name: 'collar', mat: o.mat ?? MAT.cloth, pat: 0, vox: .004, tris: 700, col: o.col, k: .004 }); p.add('chest', rot(tor(0, 0, 0, o.R || .047, o.r || .0085, 'y', o.sq || 1), [0, 20, 0], [0, o.y || .266, -.004])); return p; }
  points(o) { const p = this.part({ name: 'points', mat: MAT.cloth, vox: .004, tris: 800, col: o.col, k: .006 }); for (const x of [1, -1]) { p.add('chest', rot(box(0, 0, 0, .034, .020, .0045, .004), [x * 28, -32, x * -34], [x * .034, .262, .070])); p.add('chest', rot(both(tor(0, 0, 0, .056, .012, 'y', 1.6), (a, b, c) => c - .035), [0, 14, 0], [0, .272, -.004]), .008); } return p; }
  trousers(o) {
    const p = this.part({ name: 'trousers', mat: o.mat ?? MAT.denim, pat: o.pat || 0, vox: .006, tris: o.tris || 4600, k: .03, col: o.col, uvBone: 'hips' }), g = o.g ?? .010, h = o.hem ?? -.295, R = o.r || [.070, .050, .043]; p.add('hips', ell(0, -.005, 0, .100 + g, .088 + g, .080 + g)); p.add('chest', cap([-.03, -.075, 0], [.03, -.075, 0], .070 + g, .070 + g, .95), .03);
    for (const s of ['L', 'R']) { const e = o['hem' + s] ?? h; p.add('thigh' + s, cap([0, .0, 0], [0, -DIM.th, 0], t => mix(R[0], R[1], t) + g * .3), .035); p.add('shin' + s, cut(both(cap([0, 0, 0], [0, -DIM.sh, 0], t => mix(R[1], R[2], t) + g * .3 + (o.calf ?? .006) * sin(PI * clamp(t * 1.5))), above(e), .005), cap([0, e - .02, 0], [0, e + .004, 0], R[2] + g * .3 - .011), .004), .024); }
    p.int('hips', below(o.top ?? .075), .006); const am = o.fold ?? .0045; p.disp((x, y, z) => am * (noise(x * 12, y * 24, z * 12 + 5) * .8 + noise(x * 26, y * 40, z * 24) * .4)); if (o.after) o.after(p); return p;
  }
  skirt(o) { const p = this.part({ name: 'skirt', mat: MAT.cloth, pat: o.pat || 0, soft: 1.2, vox: .0056, tris: o.tris || 3600, k: .02, tau: .05, col: o.col, uvBone: 'extra' }), t = o.top ?? .055, h = o.hem ?? -.20, R = o.R || .175, n = o.pleats || 13, A = o.A ?? .011; const f = g => (x, y, z) => { const u = clamp((t - y) / (t - h)), a = atan2(x, z), r = mix(.104, R, u ** .8) + A * u * sin(a * n + 1.6 * sin(a * 2)) - g; return (hypot(x, z / .86) - r) * .78; }; p.add('extra', both(f(0), below(t), .004)); for (const q of ['L', 'R']) p.add('thigh' + q, cap([0, -.06, 0], [0, h - .10, 0], .072, .078), .05); p.int('extra', above(h), .006); return p; }
  ball(o) { return this.part({ name: 'nose', mat: MAT.gloss, vox: .005, tris: 420, col: o.col }).add('head', ell(0, .118, .146, o.r || .027, o.r || .027, (o.r || .027) * (o.long || 1))); }
  belt(o) { const p = this.part({ name: 'belt', mat: o.mat ?? MAT.rubber, vox: .005, tris: 700, col: o.col, k: .004 }), y = o.y ?? .070; p.add('hips', both(shell(ell(0, .0, 0, .113 + (o.g || 0), .30, .092 + (o.g || 0)), .006), both(above(y - (o.h || .012)), below(y + (o.h || .012)), .003), .004)); if (o.buckle) this.part({ name: 'buckle', mat: MAT.brass, vox: .0036, tris: 260, col: o.buckle, k: .002 }).add('hips', cut(box(0, y, .096 + (o.g || 0), .017, .015, .006, .004), box(0, y, .1, .010, .008, .02, .003), .002)); return p; }
  legs(o) { const c = rgb(o.skin), p = this.part({ name: 'legs', mat: o.mat ?? MAT.skin, vox: .0058, tris: 2400, k: .024, col: () => c }); for (const s of ['L', 'R']) { p.add('thigh' + s, cap([0, 0, 0], [0, -DIM.th, 0], .060, .042)); p.add('shin' + s, cap([0, 0, 0], [0, -DIM.sh, 0], t => .042 + .010 * sin(PI * clamp(t * 1.6)) - .016 * t)); p.add('foot' + s, cap([0, .02, 0], [0, -.035, .03], .028, .026)); } return p; }
  shoes(o) {
    const up = this.part({ name: 'shoes', mat: o.mat ?? MAT.cloth, vox: .0052, tris: o.tris || 2600, k: .02, col: o.col }), so = this.part({ name: 'soles', mat: MAT.rubber, vox: .0052, tris: 1200, k: .006, col: o.sole || '#f3ede2' }), L = o.len || .098, W = o.wide || .040;
    for (const s of ['L', 'R']) { const f = 'foot' + s, x = s === 'L' ? 1 : -1; const foot = cap([0, 0, -.022], [x * .006, 0, L], W, W + .004 + (o.toe || 0)); so.add(f, both((a, b, c) => foot(a, 0, c) - .004, both(above(-.071), below(-.050 + (o.soleH || 0)), .004), .004));
      up.add(f, both(uni(cap([0, -.030, -.020], [x * .006, -.044, L], .041, .034 + (o.toe || 0)), cap([0, o.high ?? .012, -.012], [0, -.030, .002], .038, .040), .030), above(-.056), .003)); if (!o.closed) up.sub(f, cap([0, (o.high ?? .012) + .055, -.012], [0, (o.high ?? .012) + .028, -.012], .034, .030), .006); }
    if (o.laces) { const la = this.part({ name: 'laces', mat: MAT.felt, vox: .003, tris: 900, k: .002, col: o.laces }); for (const s of ['L', 'R']) for (let i = 0; i < 4; i++) { const z = .026 + i * .017, y = .010 - i * .0085; la.add('foot' + s, tube([[-.021, y - .012, z], [0, y + .001, z + .002], [.021, y - .012, z]], .0036, 4)); } const t = this.part({ name: 'toecap', mat: MAT.rubber, vox: .0045, tris: 700, k: .004, col: o.sole || '#f3ede2' }); for (const s of ['L', 'R']) { const x = s === 'L' ? 1 : -1; t.add('foot' + s, both(both(cap([0, -.030, -.020], [x * .006, -.044, L], .0425, .0360 + (o.toe || 0)), above(-.054), .003), (a, b, c) => L + .006 - c, .004)); } }
    return up;
  }
  /* hair helpers: the scalp cap with the face left open, and strands */
  scalp(p, o = {}) { const g = o.g ?? .016, f = o.f || [0, .105, .125, .112, .118 + (o.high || 0), .110]; p.add('head', cut(ell(0, .204, -.016, .128 + g, .135 + g, .142 + g), ell(...f), .014), .02); if (o.nape !== undefined) p.add('head', cut(ell(0, .13, -.052, .108 + g * .6, .095 + o.nape, .088 + g * .6), ell(0, .09, .075, .16, .17, .10), .012), .03); return p; }
  strands(p, A = .0026, f = 30, fy = 7) { p.disp((X, Y, Z, d) => { const [x, y, z] = this.loc('head', X, Y, Z), a = atan2(x, z + .02) + .35 * noise(x * 9, y * fy, z * 9); const q = ss(.02, .09, hypot(x, z + .02)); return q * (A * sin(a * f + 2.4 * noise(x * 14, y * 5, z * 14)) + A * .5 * noise(x * 34, y * 9, z * 34)); }); return p; }
}
