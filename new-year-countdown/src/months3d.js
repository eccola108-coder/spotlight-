/* Task 3: the house with twelve windows. A right answer lights a window, inside is a tiny scene of that month. */
import { Mesh, Group, Scene, BufferGeometry, BufferAttribute, DataTexture, RGBAFormat, FloatType, NearestFilter, Vector2, Sphere, ShaderMaterial, InstancedBufferGeometry, InstancedBufferAttribute, Color, DynamicDrawUsage } from 'three';
import * as SH from './shaders.js';
import { V3, rad, lerp, clamp, pause, quads, over, add } from './engine.js';
import { unpack } from './unpack.js';
import { makeKid, palette, stand } from './kid.js';
import { LOOKS } from './looks.js';
import * as MV from './moves.js';
const { ss } = MV, { PI, sin, cos, abs, min, max } = Math, TAU = PI * 2;

export const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/* back wall of each lit window: colour of the air in that month */
const AIR = ['#9fc3e6', '#b9b8e4', '#bcdcdd', '#f3c6cd', '#a9d6b4', '#f6dd97', '#8fd0e2', '#f7c874', '#eebb7c', '#e9a266', '#a9b4c6', '#e58f72'];
const PLAN = {
  wide: { kids: [[-3.40, .95, 40, 16], [3.40, .95, -40, -16]], w: 8.0, h: 5.10, low: .26, pitch: 3 },
  tall: { kids: [[-2.35, 2.5, 30, 12], [2.35, 2.5, -30, -12]], w: 6.4, h: 6.1, low: -.30, pitch: 5 },
  narrow: { kids: [[-1.70, 2.9, 30, 10], [1.70, 2.9, -30, -10]], w: 5.9, h: 6.1, low: -.40, pitch: 6 }
};
PLAN.flat = { ...PLAN.narrow, w: 6.4, h: 5.7 };
const lin = h => { const c = new Color(h); return [c.r, c.g, c.b]; };

/* the inside of all windows: one box without a front, twelve times */
const nicheVS = `attribute vec4 iP; attribute vec3 iC; uniform vec3 uBox; varying vec3 vL, vC, vN; varying float vOn; void main(){ vL = position; vC = iC; vOn = iP.w; vN = normal; gl_Position = projectionMatrix*viewMatrix*vec4(iP.xyz+position*uBox, 1.); }`;
const nicheFS = `varying vec3 vL, vC, vN; varying float vOn; ${SH.LIGHT}
void main(){
  float back = 1.+vL.z, up = vL.y+.5, r = length(vec2(vL.x, (vL.y-.05)*.9)), edge = min(.5-abs(vL.x), min(up, 1.-up)), wall = step(.5, abs(vN.z));
  float ao = mix(.62+.38*smoothstep(0., .8, 1.-back), .70+.30*smoothstep(0., .22, edge), wall);
  vec3 warm = mix(vC, vec3(1., .74, .40), mix(.62, .22+.30*smoothstep(.2, 1., 1.-r), wall)), on = warm*ao*(1.25+1.0*smoothstep(.75, .0, r)), off = vec3(.020, .030, .075)*(.55+.9*up)*ao;
  gl_FragColor = vec4(tone(mix(off, on, vOn)), 1.);
}`;
function openBox() {                                                                                 // x, y -.5 to .5, z -1 (back) to 0
  const g = new BufferGeometry(), P = [], N = [], I = []; const face = (n, q) => { const k = P.length / 3; for (const p of q) { P.push(...p); N.push(...n); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); }, a = .5;
  face([0, 0, 1], [[-a, -a, -1], [a, -a, -1], [a, a, -1], [-a, a, -1]]); face([0, 1, 0], [[-a, -a, 0], [a, -a, 0], [a, -a, -1], [-a, -a, -1]]); face([0, -1, 0], [[-a, a, -1], [a, a, -1], [a, a, 0], [-a, a, 0]]); face([1, 0, 0], [[-a, -a, 0], [-a, -a, -1], [-a, a, -1], [-a, a, 0]]); face([-1, 0, 0], [[a, -a, -1], [a, -a, 0], [a, a, 0], [a, a, -1]]);
  return { P: new Float32Array(P), N: new Float32Array(N), I };
}

export async function createMonths(E, step) {
  const { U } = E, set = await E.place('house', { live: 4, snow: 480, uniforms: { uRim: { value: V3(.08, .12, .26) }, uLen: { value: .034 } } }, p => step(p * .6)), { u, scene, H } = set, { pack, geos } = E.figures(), net = E.lightNet(H.grid), box = unpack(E.A.bytes('months')), B = box.head, WIN = H.win, WW = H.w || .94, WH = H.h || .98, DEEP = H.depth || .5;
  u.uShR.value = .010; u.uCatK.value = .5; const cast = E.shadowMap(u, 1024, 19), casters = new Scene(), pairs = []; await step(.68); await pause();
  const zero = { value: 0 }, lampOf = () => ({ uR: { value: Array.from({ length: 6 }, () => V3()) }, uFB: { value: Array.from({ length: 6 }, () => new Vector2()) }, uKeyV: { value: 1 }, uDim: zero });
  function lit(l, x, z, h = .95, g = 1.12) { const L = net(x, h, z); for (let i = 0; i < 6; i++) { l.uR.value[i].set(L.r[i * 3] * g, L.r[i * 3 + 1] * g, L.r[i * 3 + 2] * g); l.uFB.value[i].set(L.f[i], L.b[i]); } l.uKeyV.value = L.k; }

  // ---------- the children ----------
  const kids = [];
  for (const [i, [kind, look]] of [['girl', 'gift'], ['boy', 'build']].entries()) {
    const l = lampOf(), k = makeKid(pack, geos, kind, palette(LOOKS[look]), u, l, E.taps); scene.add(k.root); for (const c of k.casters) { casters.add(c[0]); pairs.push(c); } E.mats.push(...k.mats); Object.assign(k, { light: l, i, glad: -99, sad: -99, ball: new Sphere(V3(), 1), yaw: 0 }); kids.push(k); await step(.72 + .05 * i); await pause();
  }
  E.onQuality.push(q => { for (const k of kids) k.fur.instanceCount = max(3, q.sh - 1); U.uShells.value = q.sh; });

  // ---------- the windows ----------
  const NM = B.mats.length / 12, mt = new DataTexture(new Float32Array(B.mats), 3, NM, RGBAFormat, FloatType); mt.minFilter = mt.magFilter = NearestFilter; mt.needsUpdate = true;
  const iP = new Float32Array(48), iC = new Float32Array(36), G = [];
  for (const [i, n] of MONTHS.entries()) {
    const [x, z] = WIN[i], h = B.geo[n], g = new BufferGeometry(), a = lin(AIR[i]), l = lampOf(); iP.set([x, z, .055, 0], i * 4); iC.set(a, i * 3);
    // light inside a lit window: a warm lamp above, the colour of the month from the walls
    l.uKeyV.value = 0; for (let k = 0; k < 6; k++) { const f = k === 2 ? 1.25 : k === 3 ? .55 : k === 4 ? 1.0 : .82; l.uR.value[k].set((a[0] * .30 + 1.00) * f, (a[1] * .30 + .80) * f, (a[2] * .30 + .56) * f); }
    g.setIndex(new BufferAttribute(box.get(n + 'I'), 1)); g.setAttribute('position', new BufferAttribute(box.get(n + 'P', 4), 4, true)); g.setAttribute('normal', new BufferAttribute(box.get(n + 'N', 4), 4, true)); g.setAttribute('uv', new BufferAttribute(box.get(n + 'U'), 2)); g.setAttribute('aM', new BufferAttribute(box.get(n + 'M', 4), 4));
    const m = new Mesh(g, new ShaderMaterial({ vertexShader: SH.toyVS, fragmentShader: SH.toyFS, uniforms: { ...u, ...l, tMat: { value: mt }, uLo: { value: V3(...h.lo) }, uSz: { value: V3(...h.sz) }, uEm: { value: 1 } }, defines: { TAPS: E.taps }, side: 2 })), root = new Group(); m.frustumCulled = false; E.mats.push(m.material); root.add(m); scene.add(root);
    root.position.set(x, z - WH / 2 + .004, -DEEP * .36); G.push({ i, n, x, y: z, root, on: 0, goal: 0, t: -99 }); await step(.82 + .014 * i); if (i % 3 === 2) await pause();
  }
  const ob = openBox(), ng = new InstancedBufferGeometry(); ng.setIndex(ob.I); ng.setAttribute('position', new BufferAttribute(ob.P, 3)); ng.setAttribute('normal', new BufferAttribute(ob.N, 3)); ng.instanceCount = 12; const aP = new InstancedBufferAttribute(iP, 4); aP.setUsage(DynamicDrawUsage); ng.setAttribute('iP', aP); ng.setAttribute('iC', new InstancedBufferAttribute(iC, 3));
  const niche = new Mesh(ng, new ShaderMaterial({ vertexShader: nicheVS, fragmentShader: nicheFS, side: 2, uniforms: { ...U, uBox: { value: V3(WW - .012, WH - .012, DEEP + .032) } } })); niche.frustumCulled = false; scene.add(niche);
  /* warm shine round a lit window */
  const glowP = new Float32Array(48), halo = add(scene, new Mesh(quads(12, { iP: [glowP, 4] }), over(`attribute vec4 iP; varying vec2 vE; varying float vA; void main(){ vE = position.xy*2.; vA = iP.w; gl_Position = projectionMatrix*viewMatrix*vec4(iP.xyz+vec3(vE*vec2(1.02, 1.04), 0.), 1.); }`, `varying vec2 vE; varying float vA; void main(){ vec2 q = max(abs(vE)-.46, 0.)/.54; float r = length(q); if (r > 1. || vA < .01) discard; float f = 1.-r; gl_FragColor = vec4(vec3(1., .62, .28)*f*f*f*.46*vA*step(.001, r), 0.); }`, {})), 3);

  // ---------- where everything stands ----------
  let cls = '', force = null, plan = PLAN.wide, all = false; const region = () => { const [w, h] = E.size, n = E.inset; return [w, w / max(80, h - n.top - n.bottom)]; }, kind = () => { if (force) return force; const [w, a] = region(); return w < 560 || a < .8 ? 'narrow' : a < 1.35 ? 'tall' : 'wide'; };
  const S = { look: { x: 0, y: 0, on: 0 }, eye: -1 }, MAIN = { get w() { return PLAN[kind()].w; }, get h() { return PLAN[kind()].h; }, get c() { const p = PLAN[kind()]; return [0, p.low + p.h / 2, 0]; }, yaw: 0, get pitch() { return PLAN[kind()].pitch; }, more: .1 }, VIEWS = { house: MAIN, wide: { c: [0, 3.3, 0], w: 9.4, h: 7.4, yaw: -6, pitch: 7, more: .6 } };
  G.forEach(g => { VIEWS['win' + g.i] = { c: [g.x, g.y, -.1], w: 1.75, h: 1.42, yaw: g.x < 0 ? 5 : -5, pitch: 4, more: .5 }; VIEWS[g.n] = MAIN; });
  function arrange() { const c = kind(); if (c === cls) return; cls = c; plan = PLAN[c]; kids.forEach((k, i) => { const [x, z, t] = plan.kids[i]; k.root.position.set(x, 0, z); k.yaw = t * rad; k.root.rotation.y = k.yaw; lit(k.light, x, z); k.ball.center.set(x, .65, z); }); }

  const back = t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
  function windows(T, dt) {
    for (const g of G) { g.on += (g.goal - g.on) * min(1, dt * 5); if (abs(g.goal - g.on) < .004) g.on = g.goal; const a = T - g.t, v = all || g.on > .02, t = clamp((a - .10) / .5); g.root.visible = v; g.root.scale.setScalar(all ? 1 : g.goal && a < .7 ? max(.001, back(t)) : max(.001, g.goal ? 1 : g.on)); const e = a - .6; g.root.rotation.y = g.goal && e > 0 && e < 1.8 ? .16 * sin(e * TAU / .9) * ss(1.8, .8, e) : 0; iP[g.i * 4 + 3] = g.on; glowP.set([g.x, g.y, .16, g.on], g.i * 4); }
    aP.needsUpdate = true; halo.geometry.attributes.iP.needsUpdate = true;
  }
  const p1 = V3();
  function child(k, dt) {
    const T = E.T, y = sin(T * 1.9 + k.i * 2), go = (a, b, s) => a + (b - a) * min(1, dt * s), [x, z, t0, t1] = plan.kids[k.i], glad = T - k.glad, want = (glad >= 0 && glad < 2.1 ? t1 : t0) * rad; k.yaw = go(k.yaw, want, 6); k.root.rotation.y = k.yaw;
    const P = stand(), mv = clamp(abs(want - k.yaw) * 3), L = S.look.on > T, g0 = G[S.eye], to = L ? p1.set(S.look.x * 3, 3 + S.look.y * 2, 0) : g0 ? p1.set(g0.x, g0.y, 0) : p1.set(1.8 * sin(T * .42 + k.i * 1.3), 2.6 + 1.0 * sin(T * .31 + k.i), 0), a = Math.atan2(to.x - x, to.z - z) - k.yaw, A = Math.atan2(sin(a), cos(a)), up = Math.atan2(to.y - .92, Math.hypot(to.x - x, to.z - z));
    k.ha = go(k.ha ?? 0, clamp(A, -1, 1), 4); k.hu = go(k.hu ?? 0, clamp(up, -.3, .50), 4); P.hip = [.010 * sin(T * .8 + k.i), .401 + .003 * y, 0, 0, .12 * k.ha, .015 * sin(T * .8 + k.i)]; P.chest = [.012 * y - .02 - .10 * k.hu, .25 * k.ha, 0]; P.head = [-k.hu * .85, .62 * k.ha, .05 * sin(T * .9 + k.i * 1.7)];
    for (const s of [0, 1]) { const f = P.foot[s]; f.p = [f.p[0], .085 + .035 * max(0, sin(T * 15 + s * PI)) * mv, f.p[2]]; }
    k.set(MV.nod(MV.cheer(P, glad), T - k.sad)); MV.face(k, T, dt, { glad: glad >= 0 && glad < 2 ? 1 : 0, x: L ? S.look.x * .8 : .5 * Math.sign(A) * min(1, abs(A) * 2), y: L ? S.look.y * .8 : .3, smile: 1, close: 0, mouth: 0 }); k.u.uSway.value = sin(T * 1.3 + k.i) * .10; k.u.uWind.value.set(0, -.05 * sin(T * 1.7));
  }

  const mid = V3(0, 1.2, 1.5), p0 = V3(); let pop = null;
  set.live = dt => { arrange(); const T = E.T; if (pop && T >= pop[0]) { set.burst(...pop[1]); pop = null; } windows(T, dt); for (const k of kids) { k.root.visible = all || !E.frustum || E.frustum.intersectsSphere(k.ball); if (k.root.visible) child(k, dt); } };
  set.before = () => { const q = u.uCat.value; kids.forEach((k, i) => q[i].set(k.root.position.x, 0, k.root.position.z, .27)); q[2].w = q[3].w = 0; if (E.taps) cast(casters, mid, pairs, 3.9, 5); else scene.updateMatrixWorld(true); };
  arrange(); windows(E.T, 1); await step(1);
  const set1 = (g, on, quick) => { g.goal = on ? 1 : 0; if (quick) { g.on = g.goal; g.t = -99; } };
  return Object.assign(set, {
    views: VIEWS, lift: 3.4, S, kids, G, steps() {}, force(k) { force = k; arrange(); },
    place() { arrange(); S.eye = -1; for (const c of kids) c.glad = c.sad = -99; },
    light(i, on) { const g = G[i]; if (on && !g.goal) { g.t = E.T; S.eye = i; pop = [E.T + .18, [g.x, g.y, .25, .55]]; } set1(g, on); },
    all(v) { for (const g of G) set1(g, v, true); if (!v) S.eye = -1; },
    focus(i, inset) { if (i >= 0) S.eye = i; const v = i < 0 ? MAIN : VIEWS['win' + i]; return E.target === v ? Promise.resolve() : E.goto(v, 1.7, inset, { wait: i < 0 ? 0 : .35 }); },
    boxes() { return G.map(g => { const [a, b] = E.screen(p0.set(g.x - WW / 2, g.y + WH / 2, 0)), [c, d] = E.screen(p0.set(g.x + WW / 2, g.y - WH / 2, 0)); return [a, b, c - a, d - b]; }); },
    async travel(k, inset) { this.place(k); await E.goto(MAIN, 1.2, inset); }, wide() { S.eye = -1; },
    async happy(fresh) { const T = E.T; kids.forEach((k, j) => { k.glad = T + (fresh ? .2 : 0) + .1 * j; }); }, async no() { for (const k of kids) k.sad = E.T; }, clearHappy() { for (const k of kids) k.glad = -99; },
    gaze(x, y) { const [w, h] = E.size, [cx, cy] = E.screen(p1.set(0, 3, 0)), m = min(w, h) * .45; S.look.x = clamp((x - cx) / m, -1, 1); S.look.y = clamp((cy - y) / m, -1, 1); S.look.on = E.T + 1.6; },
    showAll(v) { all = v; for (const k of kids) k.root.visible = true; set.spark.visible = v; }
  });
}
