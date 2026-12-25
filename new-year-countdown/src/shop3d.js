/* Task 2: the window of the toy shop. The velvet curtain closes, the children cover their eyes, one toy goes away, the curtain opens again. */
import { Mesh, Group, Scene, BufferGeometry, BufferAttribute, DataTexture, RGBAFormat, FloatType, NearestFilter, Vector2, Sphere, ShaderMaterial, DynamicDrawUsage, Color } from 'three';
import * as SH from './shaders.js';
import { V3, rad, lerp, clamp, pause, quads, over, add } from './engine.js';
import { unpack } from './unpack.js';
import { makeKid, makeThing, palette, stand } from './kid.js';
import { LOOKS } from './looks.js';
import * as MV from './moves.js';
const { ss } = MV, { PI, sin, cos, abs, min, max } = Math, TAU = PI * 2;

/* from left to right: on the step, then in front of it. x, turn, size, how wide its shade is */
export const TOYS = ['bear', 'soldier', 'plane', 'doll', 'horse', 'ball', 'train', 'jack'];
const SPOT = { bear: [-1.40, 10, 2.06, .30], soldier: [-.50, 4, 1.10, .25], plane: [.46, 0, 1.06, .22], doll: [1.39, -8, 1.08, .28], horse: [-1.33, 14, .95, .42], ball: [-.50, 0, 1.0, .24], train: [.45, 9, .92, .48], jack: [1.45, -14, .96, .27] };
/* where the children stand: [x, z, turn to the window, turn to us]; low = lower edge of the picture */
const PLAN = {
  wide: { kids: [[-2.70, .66, 42, 20], [2.70, .66, -42, -20]], w: 6.0, h: 2.60, low: .20, pitch: 5 },
  tall: { kids: [[-1.88, 1.45, 44, 16], [1.88, 1.45, -44, -16]], w: 5.2, h: 4.45, low: -.30, pitch: 7 },
  narrow: { kids: [[-1.22, 2.45, 42, 12], [1.22, 2.45, -42, -12]], w: 4.24, h: 4.35, low: -1.12, pitch: 11 }
};
PLAN.flat = { ...PLAN.narrow, w: 4.3, h: 3.80, low: -.85 };                                             // for the flat pictures
const lin = h => { const c = new Color(h); return [c.r, c.g, c.b]; };

export async function createShop(E, step) {
  const { U } = E, set = await E.place('shop', { live: 4, snow: 480, uniforms: { uRim: { value: V3(.08, .12, .26) }, uLen: { value: .034 } } }, p => step(p * .6)), { u, scene, H } = set, { pack, geos } = E.figures(), net = E.lightNet(H.grid), [W, Z0, Z1, FL, SF, SH_] = H.win, box = unpack(E.A.bytes('window')), B = box.head;
  u.uShR.value = .010; u.uCatK.value = .5; const cast = E.shadowMap(u, 1024, 19), casters = new Scene(), pairs = []; await step(.68); await pause();

  // ---------- light ----------
  const zero = { value: 0 }, lampOf = () => ({ uR: { value: Array.from({ length: 6 }, () => V3()) }, uFB: { value: Array.from({ length: 6 }, () => new Vector2()) }, uKeyV: { value: 1 }, uDim: zero });
  function lit(l, x, z, h = .75, g = 1.1) { const L = net(x, h, z); for (let i = 0; i < 6; i++) { l.uR.value[i].set(L.r[i * 3] * g, L.r[i * 3 + 1] * g, L.r[i * 3 + 2] * g); l.uFB.value[i].set(L.f[i], L.b[i]); } l.uKeyV.value = L.k; }

  // ---------- the children ----------
  const kids = [];
  for (const [i, [kind, look]] of [['girl', 'gift'], ['boy', 'build']].entries()) {
    const l = lampOf(), k = makeKid(pack, geos, kind, palette(LOOKS[look]), u, l, E.taps); scene.add(k.root); for (const c of k.casters) { casters.add(c[0]); pairs.push(c); } E.mats.push(...k.mats); Object.assign(k, { light: l, name: kind, kind, glad: -99, sad: -99, i, ball: new Sphere(V3(), 1), yaw: 0, eyes: 0 }); kids.push(k); await step(.72 + .05 * i); await pause();
  }
  E.onQuality.push(q => { for (const k of kids) k.fur.instanceCount = max(3, q.sh - 1); U.uShells.value = q.sh; });

  // ---------- the toys ----------
  const NM = B.mats.length / 12, extra = [...lin('#7a1b1f'), 2, ...lin('#c43c3b'), 0, .95, .03, 0, 0, ...lin('#b98a3c'), 2, ...lin('#ecc97c'), .35, .4, 0, 0, 0], mt = new DataTexture(new Float32Array([...B.mats, ...extra]), 3, NM + 2, RGBAFormat, FloatType); mt.minFilter = mt.magFilter = NearestFilter; mt.needsUpdate = true;
  const toyMat = (l, lo, sz) => { const v = { ...u, ...l, tMat: { value: mt }, uLo: { value: V3(...lo) }, uSz: { value: V3(...sz) }, uEm: { value: 1 } }; return [new ShaderMaterial({ vertexShader: SH.toyVS, fragmentShader: SH.toyFS, uniforms: v, defines: { TAPS: E.taps }, side: 2 }), v]; };
  function toy(name, l) {
    const h = B.geo[name], g = new BufferGeometry(); g.setIndex(new BufferAttribute(box.get(name + 'I'), 1)); g.setAttribute('position', new BufferAttribute(box.get(name + 'P', 4), 4, true)); g.setAttribute('normal', new BufferAttribute(box.get(name + 'N', 4), 4, true)); g.setAttribute('uv', new BufferAttribute(box.get(name + 'U'), 2)); g.setAttribute('aM', new BufferAttribute(box.get(name + 'M', 4), 4));
    const [mat, v] = toyMat(l, h.lo, h.sz), m = new Mesh(g, mat), s = new Mesh(g, new ShaderMaterial({ vertexShader: SH.toyVS, fragmentShader: SH.depthFS, uniforms: v, colorWrite: false, side: 2 })); m.frustumCulled = s.frustumCulled = false; s.matrixAutoUpdate = false; casters.add(s); pairs.push([s, m]); E.mats.push(mat); return m;
  }
  const G = {}, spots = new Float32Array(32);
  for (const [i, n] of TOYS.entries()) {
    const [x, t, k, r] = SPOT[n], up = i < 4, l = lampOf(), root = new Group(), z = up ? -1.18 : -.52, y = FL + (up ? SH_ : 0) + .006; let lo, sz;
    if (n === 'bear') { const q = makeThing(pack, geos, 'bear', palette({ ...LOOKS.box, hair: '#a9683a', trim: '#efd9b4' }), u, l, E.taps); casters.add(q.casters[0][0]); pairs.push(q.casters[0]); E.mats.push(...q.mats); root.add(q.root); q.root.position.y = .018; ({ lo, sz } = pack.head.geo.bear); } else { root.add(toy(n, l)); ({ lo, sz } = B.geo[n]); }
    lit(l, x, z, y + .3, 1); scene.add(root); G[n] = { n, i, root, x, y, z, turn: t * rad, k, lo, sz, r, back: -99, tap: -99, gone: false }; await step(.82 + .018 * i); await pause();
  }
  const under = add(scene, new Mesh(quads(8, { iP: [spots, 4] }), over(SH.blotVS, SH.blotFS.replace('*.62', '*.40'), U)), 1);

  // ---------- the curtain: two halves of velvet with folds and a golden edge ----------
  const NX = 74, NV = 9, ROWS = NV + 3, OUT = 2.31, TOP = Z1 - .02, LOW = Z0 + .075, cl = lampOf(); lit(cl, 0, .4, 1.4, 1.0);
  function half(sg) {
    const n = NX * ROWS, P = new Float32Array(n * 3), N = new Float32Array(n * 3), uv = new Float32Array(n * 2), aM = new Float32Array(n * 4), I = [], g = new BufferGeometry(), at = (i, j) => j * NX + i;
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < NX; i++) { const k = at(i, j); uv[k * 2] = i / NX * 2.3 * 512 * 1.5; uv[k * 2 + 1] = j / NV * 1.9 * 512 * 1.5; aM[k * 4] = j < NV ? NM : NM + 1; aM[k * 4 + 1] = 200; if (i < NX - 1 && j < ROWS - 1 && j !== NV - 1) I.push(k, k + NX, k + 1, k + 1, k + NX, k + NX + 1); }
    for (const [name, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', uv, 2], ['aM', aM, 4]]) g.setAttribute(name, new BufferAttribute(a, s).setUsage(DynamicDrawUsage)); g.setIndex(I); const m = new Mesh(g, toyMat(cl, [0, 0, 0], [1, 1, 1])[0]); m.frustumCulled = false; E.mats.push(m.material); scene.add(m);
    /* c(v) = how far it is closed at the height v (0 = top): the lower edge comes a little later */
    return { m, shape(c, T, sway) {
      for (let j = 0; j < ROWS; j++) {
        const e = max(0, j - NV), v = j < NV ? j / (NV - 1) : 1, q = clamp(c(v)), wo = .56 - .16 * sin(PI * min(1, v * 1.25)) ** 2 + .05 * v, w = lerp(wo, OUT + .035, q), A = lerp(.050, .036, q) * (.55 + .45 * v), y = lerp(TOP, LOW, v) - e * .028, sh = .5 * sway * v;
        for (let i = 0; i < NX; i++) { const a = i / (NX - 1), k = at(i, j) * 3, f = TAU * 9.5 * a + .5 * sin(v * 3 + a * 9), h = sin(f) + .22 * sin(f * 2 + 1 + v); P[k] = sg * (OUT - w * a) + sg * sh * .06 * sin(PI * a); P[k + 1] = y + (e ? .010 * sin(TAU * a * 40) : 0) - .010 * h * v; P[k + 2] = -.165 + A * h + (sg > 0 ? .012 : 0) + .05 * sway * v * sin(PI * a); aM[(k / 3) * 4 + 2] = 255 * Math.sqrt(clamp(.60 + .34 * h, .22, 1) * lerp(.80, 1, v)); }
      }
      for (let j = 0; j < ROWS; j++) for (let i = 0; i < NX; i++) {
        const a = at(max(0, i - 1), j) * 3, b = at(min(NX - 1, i + 1), j) * 3, c0 = at(i, max(0, j - 1)) * 3, d = at(i, min(ROWS - 1, j + 1)) * 3, k = at(i, j) * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[c0], vy = P[d + 1] - P[c0 + 1], vz = P[d + 2] - P[c0 + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const s = (z < 0 ? -1 : 1) / (Math.hypot(x, y, z) || 1); N[k] = x * s; N[k + 1] = y * s; N[k + 2] = z * s;
      }
      for (const t of ['position', 'normal', 'aM']) g.attributes[t].needsUpdate = true;
    } };
  }
  const halves = [half(-1), half(1)], C = { from: 0, to: 0, t: -99, dur: 1.1, drawn: '' };
  const ease = t => t * t * (3 - 2 * t), shut = (T, late = 0) => lerp(C.from, C.to, ease(clamp((T - C.t - late) / C.dur)));
  function curtain(T) { const a = T - C.t, still = a > C.dur + .9, key = still ? 'c' + C.to : ''; if (still && C.drawn === key) return; C.drawn = key; const s = still ? 0 : sin(min(1, a / C.dur) * PI) * (C.to > C.from ? 1 : -1) + .35 * sin((a - C.dur) * 9) * clamp((a - C.dur) * 4) * Math.exp(-3 * max(0, a - C.dur)); for (const h of halves) h.shape(v => shut(T, .16 * v * v), T, s); }
  const draw = (to, dur) => { C.from = shut(E.T); C.to = to; C.t = E.T; C.dur = dur; C.drawn = ''; };

  // ---------- where everything stands ----------
  let cls = '', force = null, plan = PLAN.wide, all = false; const region = () => { const [w, h] = E.size, n = E.inset; return [w, w / max(80, h - n.top - n.bottom)]; }, kind = () => { if (force) return force; const [w, a] = region(); return w < 560 || a < .8 ? 'narrow' : a < 1.62 ? 'tall' : 'wide'; };
  const S = { key: 'train', phase: 'look', look: { x: 0, y: 0, on: 0 } }, MAIN = { get w() { return PLAN[kind()].w; }, get h() { return PLAN[kind()].h; }, get c() { const p = PLAN[kind()]; return [0, p.low + p.h / 2, 0]; }, yaw: 0, get pitch() { return PLAN[kind()].pitch; }, more: .1 }, VIEWS = { wide: { c: [0, 2.35, 0], w: 6.4, h: 5.5, yaw: -5, pitch: 7, more: .6 } }; for (const n of TOYS) VIEWS[n] = MAIN;
  function arrange() {
    const c = kind(); if (c === cls) return; cls = c; plan = PLAN[c]; kids.forEach((k, i) => { const [x, z, t] = plan.kids[i]; k.root.position.set(x, 0, z); k.yaw = t * rad; k.root.rotation.y = k.yaw; lit(k.light, x, z, .95, 1.12); k.ball.center.set(x, .65, z); });
  }

  // ---------- a toy: comes back with a jump, then makes its own little movement; a tap wakes it too ----------
  const back = t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2, hops = (a, n, d, h) => a > 0 && a < n * d ? abs(sin(PI * a / d)) * h * (1 - .28 * Math.floor(a / d)) : 0;
  function pose(g, T) {
    const a = T - g.back, r = g.root; r.visible = all || !g.gone; let k = g.k, y = g.y, x = g.x, rx = 0, ry = g.turn, rz = 0; if (a < .5) { const t = clamp(a / .42); k *= max(.001, back(t)); y += .16 * sin(PI * t); }
    const b = min(a > .4 ? a - .4 : 99, T - g.tap); if (b < 2.4) {
      const w = ss(0, .15, b) * ss(2.3, 1.5, b), s = sin(b * TAU / .9);
      if (g.n === 'horse') { rz = .15 * s * w; x -= .10 * s * w; y += .012 * abs(s) * w; } else if (g.n === 'train') { x += -.15 * sin(PI * clamp(b / 2.3)) ** 2; y += .006 * abs(sin(b * 22)) * w; } else if (g.n === 'plane') { rz = .13 * s * w; rx = .06 * sin(b * TAU / 1.3) * w; }
      else if (g.n === 'ball') { y += hops(b, 4, .48, .20); rz = -.25 * sin(PI * clamp(b / 1.92)); } else if (g.n === 'jack') { const q = sin(b * 17) * Math.exp(-2.2 * b); r.scale.y = 1; rz = .06 * q; y += hops(b, 2, .40, .09); } else { y += hops(b, 3, .42, g.n === 'soldier' ? .07 : .11); ry += .30 * sin(b * TAU / 1.26) * w; }
    }
    r.position.set(x, y, g.z); r.rotation.set(rx, ry, rz); r.scale.setScalar(k); spots.set([x, g.y + .002, g.z, r.visible ? g.r * clamp(k / g.k) + .05 : .001], g.i * 4);
  }

  // ---------- the children: they look at the window, cover their eyes with the mittens, are glad ----------
  const p1 = V3();
  function child(k, dt) {
    const T = E.T, y = sin(T * 1.9 + k.i * 2), hide = S.phase === 'shut' ? 1 : 0, go = (a, b, s) => a + (b - a) * min(1, dt * s), sg = k.i ? -1 : 1; k.eyes = go(k.eyes, hide, 7); const e = ss(.05, .95, k.eyes), [x, z, t0, t1] = plan.kids[k.i], glad = T - k.glad, want = (hide || glad >= 0 && glad < 2.1 ? t1 : t0) * rad, was = k.yaw; k.yaw = go(k.yaw, want, 6); k.root.rotation.y = k.yaw;
    const P = stand(), mv = clamp(abs(want - k.yaw) * 3), L = S.look.on > T, to = L ? p1.set(S.look.x * W, 1.5 + S.look.y, -.6) : p1.set(1.2 * sin(T * .42 + k.i * 1.3), 1.45 + .30 * sin(T * .31 + k.i), -.7), a = Math.atan2(to.x - x, to.z - z) - k.yaw, A = Math.atan2(sin(a), cos(a)), up = Math.atan2(to.y - .92, Math.hypot(to.x - x, to.z - z));
    k.ha = go(k.ha ?? 0, clamp(A, -.95, .95) * (1 - hide), 4); k.hu = go(k.hu ?? 0, clamp(up, -.4, .35) * (1 - hide), 4); P.hip = [.010 * sin(T * .8 + k.i), .401 + .003 * y, 0, 0, .12 * k.ha, .015 * sin(T * .8 + k.i)]; P.chest = [.012 * y - .02 + .10 * e, .25 * k.ha, 0]; P.head = [-k.hu * .85 + .36 * e, .62 * k.ha, .05 * sin(T * .9 + k.i * 1.7) * (1 - e) + .05 * sin(T * 2.4 + k.i * 2) * e];
    if (k.i === 0) for (const s of [0, 1]) { const g = s ? 1 : -1; P.hand[s] = { p: [g * .060, .500 + .006 * y, .235], c: 1, dir: [-g * .35, .88, .30], up: [g * .1, -.3, .95], pole: [g, -.8, -.2] }; }
    for (const s of [0, 1]) { const f = P.foot[s]; f.p = [f.p[0], .085 + .035 * max(0, sin(T * 15 + s * PI)) * mv, f.p[2]]; }
    if (e > .001) for (const s of [0, 1]) { const g = s ? 1 : -1, h = P.hand[s], m = (a, b) => a.map((v, i) => lerp(v, b[i], e)); P.hand[s] = { far: 1.45, p: m(h.p, [g * .082, .812, .345]), c: 1, dir: m(h.dir || [g * .3, -.9, .2], [-g * .16, .97, -.06]), up: m(h.up || [0, .1, 1], [g, .10, .10]), pole: m(h.pole || [g * .5, -.6, -.7], [g, -.35, .1]) }; }
    k.set(MV.nod(MV.cheer(P, glad), T - k.sad)); MV.face(k, T, dt, { glad: glad >= 0 && glad < 2 ? 1 : 0, x: L ? S.look.x * .8 : .5 * Math.sign(A) * min(1, abs(A) * 2), y: L ? S.look.y * .8 : .25, smile: 1, close: e, mouth: 0 }); k.u.uSway.value = sin(T * 1.3 + k.i) * .10; k.u.uWind.value.set(0, -.05 * sin(T * 1.7));
  }

  const mid = V3(0, 1.25, .2), p0 = V3(); let pop = null;
  set.live = dt => { arrange(); const T = E.T; if (pop && T >= pop[0]) { set.burst(...pop[1]); pop = null; } curtain(T); for (const n in G) pose(G[n], T); under.geometry.attributes.iP.needsUpdate = true; for (const k of kids) { k.root.visible = all || !E.frustum || E.frustum.intersectsSphere(k.ball); if (k.root.visible) child(k, dt); } };
  set.before = () => { const q = u.uCat.value; kids.forEach((k, i) => q[i].set(k.root.position.x, 0, k.root.position.z, .27)); q[2].w = q[3].w = 0; if (E.taps) cast(casters, mid, pairs, 3.3, 5); else scene.updateMatrixWorld(true); };
  arrange(); draw(0, .01); await step(1);

  const wait = s => new Promise(r => { const t = E.T + s, f = () => E.T >= t || E.set !== set ? r() : setTimeout(f, 30); f(); }), calm = () => { for (const n in G) { G[n].gone = false; G[n].back = -99; G[n].tap = -99; } }; let run = 0;
  return Object.assign(set, {
    views: VIEWS, S, kids, G, steps() {}, force(k) { force = k; arrange(); },
    /* k = the toy of this round; solved = which rounds are done already */
    place(k) { arrange(); ++run; S.key = k; S.phase = 'look'; calm(); draw(0, .01); C.t = E.T - 9; for (const c of kids) c.glad = c.sad = -99; },
    /* the curtain closes, the toy of this round goes away, the curtain opens; quick = 0: only for the tests and the flat pictures */
    async hide(moved) { const me = ++run; S.phase = 'shut'; draw(1, 1.15); moved?.(0); await wait(1.5); if (me !== run) return; G[S.key].gone = true; await wait(1.35); if (me !== run) return; draw(0, 1.2); moved?.(1); await wait(.45); if (me !== run) return; S.phase = 'ask'; await wait(.85); },
    still(phase) { ++run; S.phase = phase; draw(phase === 'shut' ? 1 : 0, .01); C.t = E.T - 9; calm(); G[S.key].gone = phase === 'ask'; for (const k of kids) { k.eyes = phase === 'shut' ? 1 : 0; k.yaw = plan.kids[k.i][phase === 'shut' ? 3 : 2] * rad; } },
    wake(n) { const g = G[n]; if (!g || g.gone) return false; if (E.T - g.tap > 1.6) g.tap = E.T; return true; },
    /* the toys on the screen, for the buttons over them */
    boxes() { return TOYS.map(n => { const g = G[n]; if (g.gone) return null; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; g.root.updateMatrixWorld(true); for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) { const [X, Y] = E.screen(p0.set(g.lo[0] + x * g.sz[0], g.lo[1] + y * g.sz[1], g.lo[2] + z * g.sz[2]).applyMatrix4(g.root.matrixWorld)); a = min(a, X); b = min(b, Y); c = max(c, X); d = max(d, Y); } return [a, b, c - a, d - b]; }); },
    async travel(k, inset) { this.place(k); await E.goto(MAIN, 1.0, inset); }, wide() { ++run; if (S.phase !== 'look') { S.phase = 'look'; calm(); draw(0, 1); } },
    /* a right answer: the toy is back; an old one (fresh = false): everybody is only glad */
    async happy(fresh) { const T = E.T, g = G[S.key]; kids.forEach((k, j) => { k.glad = T + (fresh ? .35 : 0) + .1 * j; }); if (fresh && g.gone) { g.gone = false; g.back = T + .05; S.phase = 'look'; pop = [T + .12, [g.x, g.y + .40, g.z + .30, .9]]; } }, async no() { for (const k of kids) k.sad = E.T; }, clearHappy() { for (const k of kids) k.glad = -99; },
    gaze(x, y) { const [w, h] = E.size, [cx, cy] = E.screen(p1.set(0, 1.6, 0)), m = min(w, h) * .45; S.look.x = clamp((x - cx) / m, -1, 1); S.look.y = clamp((cy - y) / m, -1, 1); S.look.on = E.T + 1.6; },
    showAll(v) { all = v; for (const k of kids) k.root.visible = true; set.spark.visible = v; }
  });
}
