/* Task 1: the big tree on the town square and eight presents. A tap opens a box: the lid jumps off, the thing flies out, grows and turns slowly in front of the tree. */
import { Mesh, Group, Scene, BufferGeometry, BufferAttribute, DataTexture, RGBAFormat, FloatType, NearestFilter, Vector2, Vector4, Matrix4, Quaternion, Euler, PlaneGeometry, Sphere, ShaderMaterial } from 'three';
import * as SH from './shaders.js';
import { V3, rad, lerp, clamp, pause, quads, over, add } from './engine.js';
import { unpack, rnd } from './unpack.js';
import { makeKid, makeThing, palette, stand } from './kid.js';
import { LOOKS } from './looks.js';
import * as MV from './moves.js';
const { ss } = MV, TAU = Math.PI * 2;

export const THINGS = ['star', 'lights', 'bauble', 'snowman', 'stocking', 'flake', 'sleigh', 'fireworks'];
/* where the boxes and the children stand: [x, z, turn]; x from the middle of the wooden floor. "narrow" = phones */
const PLAN = {
  wide: { box: [[-1.46, 1.90, 9], [-.49, 2.02, -7], [.49, 2.02, 6], [1.46, 1.90, -9], [-1.98, 1.02, 14], [-.99, 1.14, -5], [.99, 1.14, 8], [1.98, 1.02, -13]], kids: [[-2.72, .72, 26], [2.72, .72, -26]], hero: [1.55, .95, 1.27], w: 6.1, h: 2.72, pitch: 10 },
  tall: { box: [[-1.40, 1.90, 9], [-.47, 2.02, -7], [.47, 2.02, 6], [1.40, 1.90, -9], [-1.86, 1.06, 14], [-.94, 1.16, -5], [.94, 1.16, 8], [1.86, 1.06, -13]], kids: [[-2.24, .02, 24], [2.24, .02, -24]], hero: [1.88, 1.0, 1.60], w: 5.0, h: 4.8, pitch: 10 },
  narrow: { box: [[-.72, 2.02, 8], [0, 2.12, -5], [.72, 2.02, -8], [-.76, 1.24, 7], [0, 1.32, 4], [.76, 1.24, -7], [-.40, .52, -5], [.40, .52, 6]], kids: [[-1.31, .62, 22], [1.31, .62, -22]], hero: [1.98, .98, 1.50], w: 3.3, h: 4.6, pitch: 17, low: .56 }
};
PLAN.flat = { ...PLAN.narrow, hero: [1.44, .98, 1.16], fix: 3.3, w: 3, pitch: 14, low: .74 };                                  // for the flat pictures
const FW = [[1, .42, .30], [1, .74, .30], [.42, .90, .60], [.50, .70, 1], [1, .52, .78]];

export async function createSquare(E, step) {
  const { U, cam, tex } = E, set = await E.place('square', { live: 4, snow: 620, uniforms: { uRim: { value: V3(.10, .16, .34) }, uLen: { value: .034 } } }, p => step(p * .6)), { u, scene, H } = set, { pack, geos } = E.figures(), net = E.lightNet(H.grid), [CX, DY] = H.deck, box = unpack(E.A.bytes('toys')), B = box.head;
  u.uFireAt.value.set(H.fires[0][0], H.fires[0][1] + .72, H.fires[0][2]); u.uShR.value = .009; u.uCatK.value = .55; const cast = E.shadowMap(u, 1024, 19), casters = new Scene(), pairs = []; await step(.68); await pause();

  // ---------- light ----------
  const lampOf = dim => ({ uR: { value: Array.from({ length: 6 }, () => V3()) }, uFB: { value: Array.from({ length: 6 }, () => new Vector2()) }, uKeyV: { value: 1 }, uDim: dim }), dimBox = { value: 0 }, none = { value: 0 };
  function lit(l, x, z, h = .75, g = 1.12) { const L = net(x, h, z); for (let i = 0; i < 6; i++) { l.uR.value[i].set(L.r[i * 3] * g, L.r[i * 3 + 1] * g, L.r[i * 3 + 2] * g); l.uFB.value[i].set(L.f[i], L.b[i]); } l.uKeyV.value = L.k; }

  // ---------- the children ----------
  const kids = [], w3 = V3(), one = V3(1, 1, 1);
  for (const [i, [kind, look]] of [['girl', 'gift'], ['boy', 'build']].entries()) {
    const l = lampOf(dimBox), k = makeKid(pack, geos, kind, palette(LOOKS[look]), u, l, E.taps); scene.add(k.root); for (const c of k.casters) { casters.add(c[0]); pairs.push(c); } E.mats.push(...k.mats); Object.assign(k, { light: l, name: kind, kind, glad: -99, sad: -99, i, ball: new Sphere(V3(), 1) }); kids.push(k); await step(.72 + .05 * i); await pause();
  }
  E.onQuality.push(q => { for (const k of kids) k.fur.instanceCount = Math.max(3, q.sh - 1); U.uShells.value = q.sh; });

  // ---------- presents and what is in them ----------
  const mt = new DataTexture(new Float32Array(B.mats), 3, B.mats.length / 12, RGBAFormat, FloatType); mt.minFilter = mt.magFilter = NearestFilter; mt.needsUpdate = true;
  function toy(name, l, shade = true) {
    const h = B.geo[name], g = new BufferGeometry(); g.setIndex(new BufferAttribute(box.get(name + 'I'), 1)); g.setAttribute('position', new BufferAttribute(box.get(name + 'P', 4), 4, true)); g.setAttribute('normal', new BufferAttribute(box.get(name + 'N', 4), 4, true)); g.setAttribute('uv', new BufferAttribute(box.get(name + 'U'), 2)); g.setAttribute('aM', new BufferAttribute(box.get(name + 'M', 4), 4));
    const v = { ...u, ...l, tMat: { value: mt }, uLo: { value: V3(...h.lo) }, uSz: { value: V3(...h.sz) }, uEm: { value: 1 } }, m = new Mesh(g, new ShaderMaterial({ vertexShader: SH.toyVS, fragmentShader: SH.toyFS, uniforms: v, defines: { TAPS: E.taps }, side: 2 })), s = new Mesh(g, new ShaderMaterial({ vertexShader: SH.toyVS, fragmentShader: SH.depthFS, uniforms: v, colorWrite: false, side: 2 }));
    m.frustumCulled = s.frustumCulled = false; s.matrixAutoUpdate = false; if (shade) { casters.add(s); pairs.push([s, m]); } E.mats.push(m.material); return m;
  }
  const G = [];
  for (const [i, n] of THINGS.entries()) {
    const l = lampOf(dimBox), hl = lampOf(none), root = new Group(), b = toy('box' + i, l), lid = toy('lid' + i, l), paper = toy('paper' + i, l, false); let item, k = 1, mid = 0; lid.matrixAutoUpdate = false; root.add(b, lid, paper); scene.add(root);
    if (n === 'snowman') { const t = makeThing(pack, geos, 'man', palette(LOOKS.snow), u, hl, E.taps); casters.add(t.casters[0][0]); pairs.push(t.casters[0]); E.mats.push(...t.mats); item = new Group(); t.root.position.y = -.70; item.add(t.root); k = .74; } else { item = toy(n, hl); k = { star: .98, lights: .98, bauble: .98, stocking: 1.0, flake: .94, sleigh: 1.06, fireworks: .92 }[n]; }
    scene.add(item); G.push({ i, n, root, b, lid, paper, item, k, light: l, hot: hl, size: B.box[i], t: -99, back: -99, open: false, from: 0 }); await step(.82 + .02 * i); await pause();
  }
  const lights = G[1].item, NL = B.lamps.length, lp = new Float32Array(NL * 3), lk = new Float32Array(NL * 2); B.lamps.forEach((q, i) => { lp.set(q.slice(0, 3), i * 3); lk.set(q.slice(3), i * 2); }); const glow = new Mesh(quads(NL, { iP: [lp, 3], iK: [lk, 2] }), over(SH.lampVS, SH.lampFS, U)); glow.frustumCulled = false; glow.renderOrder = 12; lights.add(glow);
  const spots = new Float32Array(32), under = add(scene, new Mesh(quads(8, { iP: [spots, 4] }), over(SH.blotVS, SH.blotFS, U)), 1);

  // ---------- fire in the basket, warm light from a box, fireworks ----------
  const F = H.fires[0]; for (const [w, h, y, s, d] of [[.52, .62, .26, 0, 0], [.40, .46, .28, .37, .08]]) { const m = new Mesh(new PlaneGeometry(w, h), over(SH.fireVS, SH.fireFS, { ...U, tD1: { value: tex.d1 }, uS: { value: s } })); m.position.set(F[0] + .35 * d, F[1] + y + h / 2, F[2] + d); m.rotation.y = 18 * rad; add(scene, m, 8 + s); }
  const halo = (p, r, c, o, fs = SH.haloFS) => { const v = { uO: { value: V3(...p) }, uR: { value: r }, uCol: { value: V3(...c) }, uG: { value: 0 } }; add(scene, new Mesh(new PlaneGeometry(1, 1), over(SH.haloVS, fs, v)), o); return v; }, fireGlow = halo([F[0], F[1] + .62, F[2]], .95, [1, .42, .12], 11), boxGlow = halo([0, 0, 0], .62, [1, .66, .26], 11), heroGlow = halo([0, 0, 0], 1.45, [1, .56, .24], 7, SH.calmFS);
  const NS = 72, sp = rnd(NS * 4); for (let i = 0; i < NS * 4; i++) sp[i * 4] = i % 4; const fw = { uF: { value: Array.from({ length: 4 }, () => new Vector4(0, 0, 0, -99)) }, uFC: { value: Array.from({ length: 4 }, () => V3(1, 1, 1)) }, uFR: { value: .55 }, uT: U.uT }, rockets = add(scene, new Mesh(quads(NS * 4, { iS: [sp, 4] }), over(SH.fwVS, SH.fwFS, fw)), 14); rockets.visible = false; let fn = 0, fnext = 0;

  // ---------- where everything stands ----------
  let cls = '', force = null, plan = PLAN.wide; const region = () => { const [W, HH] = E.size, n = E.inset; return [W, W / Math.max(80, HH - n.top - n.bottom)]; }, kind = () => { if (force) return force; const [W, a] = region(); return W < 560 || a < .8 ? 'narrow' : a < 1.62 ? 'tall' : 'wide'; };
  const hero = V3(), HK = { v: 1 };
  const MAIN = { get w() { return PLAN[kind()].w; }, get h() { const p = PLAN[kind()]; return p.fix || clamp(p.w / region()[1], 2.5, p.h); }, get c() { return [CX, DY + this.h / 2 - (PLAN[kind()].low || .42), 1.0]; }, yaw: 0, get pitch() { return PLAN[kind()].pitch; }, more: .1 }, VIEWS = { wide: { c: [CX, 2.5, -.2], w: 7.6, h: 5.2, yaw: -4, pitch: 9, more: .6 } }; for (const n of THINGS) VIEWS[n] = MAIN;
  function arrange() {
    const c = kind(); if (c === cls) return; cls = c; plan = PLAN[c]; hero.set(CX, DY + plan.hero[0] - .16, plan.hero[1]); HK.v = plan.hero[2];
    G.forEach((g, i) => { const [x, z, t] = plan.box[i], s = Math.max(g.size[0], g.size[1]); g.root.position.set(CX + x, DY, z); g.root.rotation.y = t * rad; spots.set([CX + x, DY + .004, z, s * .5 + .16], i * 4); lit(g.light, CX + x, z, .55, 1.1); lit(g.hot, hero.x, hero.z, 1.4, .92); g.root.updateMatrixWorld(true); }); under.geometry.attributes.iP.needsUpdate = true;
    kids.forEach((k, i) => { const [x, z, t] = plan.kids[i]; k.root.position.set(CX + x, DY, z); k.root.rotation.y = t * rad; lit(k.light, CX + x, z); k.ball.center.set(CX + x, DY + .65, z); });
  }

  // ---------- one present: what it does at every moment ----------
  const POP = .40, UP = 1.05, DOWN = .72, q1 = new Quaternion(), q2 = new Quaternion(), eu = new Euler(), p0 = V3(), p1 = V3(), S = { hero: -1, t: -99, look: { x: 0, y: 0, on: 0 } };
  const smooth = t => t * t * (3 - 2 * t), backOut = t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
  function lidAt(g, a) {                                                                               // a: seconds since the tap
    const [w, d, h, hl] = g.size, D = d + .02, shut = h - hl + .012, L = 22 * rad, t = clamp((a - POP) / .62), e = smooth(t), wob = a > 0 && a < POP ? Math.sin(a / POP * Math.PI * 5) * Math.sin(a / POP * Math.PI) : 0; g.b.rotation.z = .055 * wob; g.b.position.x = 0; const sq = a > 0 && a < POP + .25 ? Math.sin(clamp((a - POP + .12) / .30) * Math.PI) : 0; g.b.scale.set(1 + .05 * sq, 1 - .09 * sq, 1 + .05 * sq); const low = h / (h + .13), pt = clamp((a - POP - .04) / .5), pe = pt <= 0 ? 0 : 1 - Math.exp(-6 * pt) * Math.cos(9 * pt); g.paper.rotation.z = g.b.rotation.z; g.paper.scale.set(1, lerp(low, 1, pe) * (1 - .09 * sq), 1);
    if (t <= 0) { g.lid.matrix.compose(p0.set(-.055 * wob * shut, shut + .012 * Math.abs(wob) - .09 * h * sq, 0), q1.setFromEuler(eu.set(0, 0, .075 * wob)), one); return; }
    const al = -(Math.PI / 2 - L), up = D / 2 * Math.cos(L); p0.set(0, lerp(shut, up + .004, e) + .62 * Math.sin(Math.PI * Math.min(1, t * 1.04)) * (t < .96 ? 1 : 0), lerp(0, -d / 2 - .014 - D / 2 * Math.sin(L), smooth(clamp(t * 1.15)))); q1.setFromEuler(eu.set(al * e, .5 * Math.sin(Math.PI * t), .22 * Math.sin(Math.PI * t))); g.lid.matrix.compose(p0, q1, one);
  }
  function itemAt(g, T) {
    const a = T - g.t; if (!g.open || a < POP) { g.item.visible = false; g.v = 0; return; } const away = T - g.back, isHero = S.hero === g.i, up = clamp((a - POP) / UP), dn = isHero ? 0 : clamp(away / DOWN), v = isHero ? up : g.from * (1 - smooth(dn)), [, , h] = g.size, fly = clamp(v), e = isHero ? 1 - (1 - fly) ** 3 : smooth(fly); g.v = v; g.item.visible = true;
    p0.set(0, h + (g.n === 'fireworks' ? .10 : .07), .02).applyMatrix4(g.root.matrixWorld); const bob = .018 * Math.sin(T * 1.5), arc = Math.sin(Math.PI * fly) * (isHero ? .30 : .16); p1.set(hero.x, hero.y + bob, hero.z); g.item.position.lerpVectors(p0, p1, e); g.item.position.y += arc; if (!isHero) g.item.position.z += .28 * Math.sin(Math.PI * fly); g.item.scale.setScalar(Math.max(.001, lerp(.34 * Math.min(1, (a - POP) / .18 + .2), HK.v, isHero && up > .3 ? lerp(e, backOut(clamp((up - .3) / .7)), .35) : e) * g.k));
    const f = Math.max(0, T - g.t - POP) * .62, turn = f - .30 * Math.sin(2 * f); if (isHero) g.spin = turn + TAU * (1 - (1 - up) ** 3) - TAU; const rest = plan.box[g.i][2] * rad * .5, s = Math.atan2(Math.sin(g.spin), Math.cos(g.spin)); q2.setFromEuler(eu.set(g.n === 'sleigh' ? .10 * e : 0, isHero ? g.spin + rest * (1 - e) : lerp(rest, s, e), (1 - e) * (g.i % 2 ? -.10 : .10))); g.item.quaternion.copy(q2);
  }

  // ---------- the children look and are glad ----------
  function child(k, dt) {
    const T = E.T, P = stand(), y = Math.sin(T * 1.9 + k.i * 2), sg = k.i ? -1 : 1, h = S.hero >= 0 && T - S.t > POP, to = h ? hero : p1.set(CX + sg * -.3, DY + .35, 1.5), r = k.root.position, a = Math.atan2(to.x - r.x, to.z - r.z) - k.root.rotation.y, dist = Math.hypot(to.x - r.x, to.z - r.z), up = Math.atan2(to.y - r.y - .92, dist);
    k.ha = (k.ha ?? 0) + (clamp(a, -.46, .46) - (k.ha ?? 0)) * Math.min(1, dt * 4); k.hu = (k.hu ?? 0) + (clamp(up, -.42, .30) - (k.hu ?? 0)) * Math.min(1, dt * 4); P.hip = [.010 * Math.sin(T * .8 + k.i), .405 - .004 + .003 * y, 0, 0, .10 * k.ha, .015 * Math.sin(T * .8 + k.i)]; P.chest = [.012 * y - .02, .25 * k.ha, 0]; P.head = [-k.hu * .85, .60 * k.ha, .05 * Math.sin(T * .9 + k.i * 1.7)];
    if (k.i === 0) for (const s of [0, 1]) { const g = s ? 1 : -1; P.hand[s] = { p: [g * .060, .500 + .006 * y, .235], c: 1, dir: [-g * .35, .88, .30], up: [g * .1, -.3, .95], pole: [g, -.8, -.2] }; }                                              // the girl holds her hands together
    k.set(MV.nod(MV.cheer(P, T - k.glad), T - k.sad)); const g = T - k.glad, L = S.look.on > T; MV.face(k, T, dt, { glad: g >= 0 && g < 2 ? 1 : 0, x: L ? S.look.x * .8 : .35 * Math.sign(a) * Math.min(1, Math.abs(a - k.ha * .85) * 3 + .4), y: L ? S.look.y * .8 : h ? .15 : -.35, smile: 1, mouth: h && T - S.t < 1.7 ? .7 : 0, round: h && T - S.t < 1.2 ? 1 : 0 }); k.u.uSway.value = Math.sin(T * 1.3 + k.i) * .10; k.u.uWind.value.set(0, -.05 * Math.sin(T * 1.7));
  }

  const mid = V3(CX, .7, .9); let all = false;
  set.live = dt => {
    arrange(); const T = E.T; if (S.pop && T >= S.pop[0]) { set.burst(S.pop[1], S.pop[2], S.pop[3], .8); S.pop = null; } for (const g of G) { lidAt(g, g.open ? T - g.t : -1); itemAt(g, T); if (all) { g.item.visible = true; } } for (const k of kids) { k.root.visible = all || !E.frustum || E.frustum.intersectsSphere(k.ball); if (k.root.visible) child(k, dt); }
    const g = G[S.hero], v = g ? g.v : 0, was = G.reduce((m, q) => Math.max(m, q.v || 0), 0), on = g ? smooth(clamp(v * 1.4)) : 0; S.dim = (S.dim || 0) + ((g && T - g.t > POP ? 1 : 0) - (S.dim || 0)) * Math.min(1, dt * 3.4); U.uDim.value = S.dim; dimBox.value = S.dim * .40;
    heroGlow.uG.value = (S.dim || 0) * Math.max(on, Math.min(1, was)); heroGlow.uR.value = HK.v * 1.12; heroGlow.uO.value.copy(hero).setZ(hero.z - .45); fireGlow.uG.value = .30 * U.uFire.value; const b = G[S.box ?? 0], a = T - b.t; boxGlow.uG.value = b.open ? .9 * ss(POP - .05, POP + .12, a) * ss(2.0, .9, a) : 0; boxGlow.uO.value.set(b.root.position.x, DY + b.size[2] + .06, b.root.position.z);
    // the fireworks go up as long as the rockets are shown
    if (g?.n === 'fireworks' && v > .92 && T > fnext) { const i = fn++ % 4, sd = fn % 2 ? -1 : 1, W = plan === PLAN.narrow || plan.fix ? 1.02 : plan === PLAN.tall ? 1.60 : 1.85, top = MAIN.h + DY - .42; fw.uF.value[i].set(CX + sd * (W + .28 * Math.sin(fn * 2.3)), Math.min(top - .62, 3.3) + .22 * Math.sin(fn * 1.7) - (fn % 3 === 0 ? .25 : 0), .55, T); fw.uFC.value[i].set(...FW[fn % 5]); fnext = T + (fn === 1 ? .30 : .52 + .30 * Math.sin(fn * 3.1) ** 2); }
    fw.uFR.value = plan === PLAN.narrow ? .58 : plan === PLAN.tall ? .92 : .74; rockets.visible = all || fw.uF.value.some(q => T - q.w < 2.5); glow.visible = lights.visible;
  };
  set.before = () => { const C = u.uCat.value; kids.forEach((k, i) => C[i].set(k.root.position.x, DY, k.root.position.z, .27)); C[2].w = C[3].w = 0; if (E.taps) cast(casters, mid, pairs, 3.6, 6); else scene.updateMatrixWorld(true); };
  arrange(); await step(1);

  const wrap = (g, T) => { g.from = g.v ?? 1; g.back = T; };
  return Object.assign(set, {
    views: VIEWS, S, kids, G, steps() {}, force(k) { force = k; arrange(); },
    /* solved = which presents are open already */
    place(k, solved = {}) { arrange(); S.hero = -1; S.dim = 0; U.uDim.value = 0; for (const g of G) { g.open = !!solved[g.n]; g.t = g.open ? E.T - 60 : -99; g.back = -99; g.from = 0; } for (const k of kids) k.glad = k.sad = -99; },
    /* opens box i (or takes the thing out once more) */
    show(i) { const T = E.T, g = G[i], again = g.open; if (S.hero === i) return 0; if (S.hero >= 0) wrap(G[S.hero], T); S.hero = i; S.box = i; g.open = true; g.t = again ? T - POP - .7 : T; g.spin = 0; fnext = 0; fn = 0; S.t = g.t; const p = g.root.position; if (!again) { kids.forEach((k, j) => { k.glad = T + 1.05 + .10 * j; }); } S.pop = [T + (again ? 0 : POP), p.x, DY + g.size[2] + .25, p.z]; return again ? .5 : POP; },
    put() { if (S.hero >= 0) wrap(G[S.hero], E.T); S.hero = -1; },
    /* the boxes on the screen, for the buttons over them */
    boxes() { return G.map(g => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const [w, dd, h] = g.size; for (const x of [-w / 2, w / 2]) for (const y of [0, h + .02]) for (const z of [-dd / 2, dd / 2]) { const [X, Y] = E.screen(p0.set(x, y, z).applyMatrix4(g.root.matrixWorld)); a = Math.min(a, X); b = Math.min(b, Y); c = Math.max(c, X); d = Math.max(d, Y); } return [a, b, c - a, d - b]; }); },
    async travel(k, inset) { await E.goto(MAIN, 1.2, inset); }, wide() { this.put(); },
    async happy() { kids.forEach((k, j) => { k.glad = E.T + .1 * j; }); }, async no() { for (const k of kids) k.sad = E.T; }, clearHappy() { this.put(); for (const k of kids) k.glad = -99; },
    gaze(x, y) { const [W, HH] = E.size, [cx, cy] = E.screen(p1.set(CX, 1.0, .7)), m = Math.min(W, HH) * .45; S.look.x = clamp((x - cx) / m, -1, 1); S.look.y = clamp((cy - y) / m, -1, 1); S.look.on = E.T + 1.6; },
    showAll(v) { all = v; for (const k of kids) k.root.visible = true; for (const g of G) g.item.visible = v; rockets.visible = v; set.spark.visible = v; if (!v) U.uDim.value = 0; }
  });
}
