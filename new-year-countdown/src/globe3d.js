/* Task 10: my snow globe. Every word that the pupil chooses puts something of his own New Year into the globe. */
import { Scene, Group, Mesh, BufferGeometry, BufferAttribute, DataTexture, RGBAFormat, FloatType, NearestFilter, ShaderMaterial, SphereGeometry, PlaneGeometry, Quaternion, Euler, Matrix4, Vector2, Color } from 'three';
import * as SH from './shaders.js';
import { V3, lerp, clamp, pause, quads, over, add } from './engine.js';
import { rnd } from './unpack.js';
import { makeKid, makeThing, palette, stand } from './kid.js';
import { sittingCat } from './cat.js';
import { LOOKS } from './looks.js';
import { LAMPS, MINE } from './mine.js';
import * as MV from './moves.js';
const { ss, mixP } = MV, { PI, sin, cos, abs, min, max, atan2, hypot, acos, exp } = Math;

export const ROUNDS = ['month', 'tree', 'deco', 'food', 'party', 'funny', 'must'];
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const R = 2.35, MID = V3(0, 1.35, 0);                                                               // the glass ball
const v = (x, y, w, h, yaw = 0, pitch = 7) => ({ c: [x, y, 0], w, h, yaw, pitch, more: .1 });
const VIEWS = { month: v(0, 1.02, 3.3, 2.75), tree: v(0, 1.20, 3.3, 3.2), deco: v(0, 1.20, 3.0, 2.9), food: v(-.58, .74, 2.75, 1.95, -8), party: v(.02, .82, 3.3, 2.2), funny: v(0, .92, 2.9, 2.25), must: v(-.40, .64, 2.9, 2.15, -6, 9), all: { c: [0, 1.0, 0], w: 5.2, h: 5.0, yaw: 0, pitch: 7, more: .1 }, wide: { c: [0, 1.05, 0], w: 5.6, h: 5.3, yaw: 0, pitch: 7, more: .2 }, final: { c: [-.9, 2.9, 0], w: 6.4, h: 9.2, yaw: 0, pitch: 4, more: .2 }, flat: { c: [0, .95, 0], w: 7.4, h: 5.0, yaw: 0, pitch: 7, more: .1 } };
/* where things stand [x, z, turned to] */
const AT = { tree: [0, -.95], table: [-1.30, .10], tv: [1.34, .06, -.72], funny: [0, .60, 0], prop: [-.72, 1.12], month: [.74, 1.16] }, SIZE = { big: 1.15, small: .55, beautiful: .95 };
/* little lights of the tree: the shine keeps the size of the tree */
const petalVS = `attribute vec4 iS; uniform float uFall, uTurn, uT; varying vec2 vE; varying float vA, vI; void main(){
  float y = mod(iS.y*3.9-uFall*(.7+.6*iS.w), 3.9)-.12, h = y-1.35, r = sqrt(max(0., 5.2-h*h))*.95*sqrt(iS.x), a = iS.z*6.2832+uTurn*(1.2-.5*iS.x)+.25*sin(uT*.5+iS.w*30.); vec3 p = vec3(cos(a)*r, y, sin(a)*r); vI = iS.w; vA = smoothstep(-.05, .15, y)*smoothstep(0., .5, 5.2-h*h); float q = uT*(1.+iS.x)+iS.w*40., c = cos(q), s = sin(q); vec2 e = position.xy*2.; vE = e;
  vec4 w = viewMatrix*vec4(p, 1.); w.xy += mat2(c, s, -s, c)*e*(.013+.017*fract(iS.w*7.3))*uSz; gl_Position = projectionMatrix*w; }`;
const petalFS = `uniform vec3 uColA, uColB; uniform float uLeaf; varying vec2 vE; varying float vA, vI; void main(){ vec2 e = vE; e.y *= 1.+uLeaf*.9; float r = length(e); if (r > 1. || vA < .01) discard; float a = mix(smoothstep(1., .30, r)*.9, smoothstep(1., .82, r), uLeaf)*vA; gl_FragColor = vec4(mix(uColA, uColB, step(.5, vI))*a, a); }`;
const glassVS = `varying vec3 vN, vV; void main(){ vec4 p = viewMatrix*modelMatrix*vec4(position, 1.); vV = normalize(-p.xyz); vN = normalize((viewMatrix*vec4(mat3(modelMatrix)*normal, 0.)).xyz); gl_Position = projectionMatrix*p; }`;
/* clear glass: cool rim, a tall soft window of light at the upper left, a small one at the lower right, a warm edge from the lamps below */
const glassFS = `varying vec3 vN, vV; uniform float uGl;
  float arc(vec2 p, float r, float w, float a, float s){ float d = abs(length(p)-r)/w, t = abs(atan(p.y, p.x)-a)/s; return smoothstep(1., .55, d)*smoothstep(1., .60, t); }
  void main(){ vec3 N = normalize(vN), V = normalize(vV); float f = 1.-max(dot(N, V), 0.); vec3 X = normalize(cross(vec3(0., 1., 0.), V)), Y = cross(V, X); vec2 p = vec2(dot(N, X), dot(N, Y)); float l = length(p);
    vec3 c = vec3(.50, .70, 1.)*(pow(f, 3.2)*.62+.035*f)+vec3(1., .66, .34)*pow(f, 2.6)*.34*smoothstep(.1, -.8, p.y);
    c += vec3(.92, .97, 1.)*(arc(p, .845, .058, 2.42, .36)*.62+arc(p, .845, .050, 1.86, .10)*.45+arc(p, .90, .022, -.72, .30)*.40);
    float a = smoothstep(.93, 1., l)*.30+pow(f, 4.)*.18; gl_FragColor = vec4(c*uGl, a*uGl); }`;

/* the TV shows the fireworks over a dark blue sky */
const tvVS = `varying vec2 vE; void main(){ vE = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }`;
const tvFS = `varying vec2 vE; uniform float uT; float h(float n){ return fract(sin(n*91.7)*4375.5); }
  void main(){ vec2 p = (vE-.5)*vec2(1.54, 1.), q = abs(p)-vec2(.70, .43); float edge = smoothstep(.05, .0, length(max(q, 0.))); if (edge < .01) discard; vec3 c = mix(vec3(.10, .12, .36), vec3(.03, .05, .18), vE.y);
    for (int i = 0; i < 3; i++) { float f = float(i), t = uT*.55+f*.333, n = floor(t)+f*17., k = fract(t), r = .34*(1.-exp(-k*4.)), a; vec2 o = vec2(h(n)-.5, h(n+3.)*.34-.06)*vec2(.95, 1.), d = p-o; a = atan(d.y, d.x); vec3 w = .55+.45*cos(6.28*(h(n+7.)+vec3(0., .33, .67))); float ray = pow(.5+.5*cos(a*12.), 6.), l = length(d); c += w*(1.-k)*(ray*smoothstep(.10, .0, abs(l-r*.8)/(.4+r))*1.6+.25*smoothstep(.4, .0, l)); }
    c += vec3(1., .72, .35)*step(p.y, -.36+.07*h(floor(p.x*9.)))*.55; gl_FragColor = vec4(c*edge, edge); }`;

export async function createGlobe(E, step) {
  const { U } = E, set = await E.place('globe', { live: 8, snow: 420, uniforms: { uRim: { value: V3(.10, .15, .30) }, uLen: { value: .034 } } }, p => step(p * .6)), { u, scene, H } = set, { pack, geos } = E.figures(), mine = E.pack('mine'), own = {}, net = E.lightNet(H.grid);
  u.uShR.value = .012; u.uCatK.value = .5; const cast = E.shadowMap(u, 1024, 21), casters = new Scene(), pairs = [], zero = { value: 0 }; await step(.66); await pause();
  const lampOf = () => ({ uR: { value: Array.from({ length: 6 }, () => V3()) }, uFB: { value: Array.from({ length: 6 }, () => new Vector2()) }, uKeyV: { value: 1 }, uDim: zero });
  function lit(l, x, z, h = .75, g = 1.1) { const L = net(x, h, z); for (let i = 0; i < 6; i++) { l.uR.value[i].set(L.r[i * 3] * g, L.r[i * 3 + 1] * g, L.r[i * 3 + 2] * g); l.uFB.value[i].set(L.f[i], L.b[i]); } l.uKeyV.value = L.k; return l; }
  const enter = (o, into = scene) => { into.add(o.root); for (const c of o.casters) { casters.add(c[0]); pairs.push(c); } E.mats.push(...o.mats); return o; };
  let all = false, say = () => {}, pops = [];

  // ---------- people: the two children, dad and mum ----------
  const people = {}; let pn = 0;
  for (const [n, kind, look, size] of [['girl', 'girl', 'me', 1], ['boy', 'boy', 'friend', 1], ['dad', 'boy', 'dad', 1.2], ['mum', 'girl', 'mum', 1.2]]) {
    const l = lampOf(), k = enter(makeKid(pack, geos, kind, palette(LOOKS[look]), u, l, E.taps)); Object.assign(k, { n, light: l, i: pn, size, glad: -99, x: 0, z: 0, yaw: 0, path: 0, go: 0, ha: 0, hu: 0 }); k.root.scale.setScalar(size); people[n] = k; await step(.68 + .03 * pn++); await pause();
  }
  const { girl, boy, dad, mum } = people, kids = [girl, boy];
  E.onQuality.push(q => { for (const n in people) people[n].fur.instanceCount = max(3, q.sh - 1); U.uShells.value = q.sh; });

  // ---------- things: each one grows when it is chosen ----------
  const I = {}, grow = (x, k = 1.5) => { const t = clamp(x); return t <= 0 ? 0 : 1 + (k + 1) * (t - 1) ** 3 + k * (t - 1) ** 2; };
  const item = (n, root, base = 1) => I[n] = { n, root, base, on: false, t: -99, s: 0 };
  const thing = (n, look = n, into = scene, l = lampOf()) => { const t = enter(makeThing(mine, own, n, palette(MINE[look] || MINE.fir), u, l, E.taps), into); t.root.frustumCulled = false; t.light = l; return t; };
  const put = (o, x, z, h, yaw = 0, y = 0) => { o.root.position.set(x, y, z); o.root.rotation.y = yaw; lit(o.light, x, z, h); return o; };
  const tree = new Group(), treeL = lit(lampOf(), AT.tree[0], AT.tree[1] + .55, 1.0, 1.16); tree.position.set(AT.tree[0], 0, AT.tree[1]); scene.add(tree); item('tree', tree); const T3 = {}; for (const n of ['fir', 'tbaubles', 'tlights', 'tstars', 'ttop']) { T3[n] = thing(n, n, tree, treeL); if (n !== 'fir') item(n, T3[n].root); } await step(.82); await pause();
  const glowP = new Float32Array(LAMPS.length / 4 * 3), glowK = new Float32Array(LAMPS.length / 4 * 2); for (let i = 0; i < LAMPS.length / 4; i++) { glowP.set(LAMPS.slice(i * 4, i * 4 + 3), i * 3); glowK.set([LAMPS[i * 4 + 3], .030], i * 2); } const shine = new Mesh(quads(LAMPS.length / 4, { iP: [glowP, 3], iK: [glowK, 2] }), over(SH.lampVS, SH.lampFS, U)); shine.frustumCulled = false; shine.renderOrder = 12; T3.tlights.root.add(shine);
  const table = put(thing('table'), ...AT.table, .5), topL = lit(lampOf(), AT.table[0] + .1, AT.table[1] + .15, .9, 1.14); item('table', table.root); for (const n of ['cake', 'salad']) { const o = thing(n, n, scene, topL); o.root.position.set(AT.table[0] - .02, MINE.top, AT.table[1] + .02); item(n, o.root, 1.12); }
  const tv = put(thing('tv'), AT.tv[0], AT.tv[1], .5, AT.tv[2]); item('tv', tv.root, 1.05); { const m = new Mesh(new PlaneGeometry(.485, .315), over(tvVS, tvFS, { uT: U.uT })); m.position.set(-.082, .345, .222); m.renderOrder = 12; tv.root.add(m); } const box = put(thing('toybox'), ...AT.prop, .3, .25); item('toybox', box.root); const bowl = put(thing('bowl'), AT.prop[0] + .10, AT.prop[1] + .24, .2); item('bowl', bowl.root, 1.1); const plates = thing('plates'); item('plates', plates.root); await step(.88); await pause();
  const clown = {}; for (const k of [dad, mum]) { clown[k.n] = thing('funny', 'funny', k.root, k.light); if (k === dad) clown.face = thing('dadface', 'dadface', k.root, k.light); }
  const cat = sittingCat(E, u); enter(cat); const catHat = thing('funnycat', 'funny', cat.neck, { uR: cat.C.uR, uFB: cat.C.uFB, uKeyV: cat.C.uKeyV, uDim: zero }); item('cat', cat.root, .82); await step(.93); await pause();
  /* tangerines from the kitchen, the tiny scenes of the months from the house */
  const sheet = B => { const t = new DataTexture(new Float32Array(B.mats), 3, B.mats.length / 12, RGBAFormat, FloatType); t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; return t; }, sheets = {};
  function toy(from, n, l) {
    const box = E.pack(from), h = box.head.geo[n], g = new BufferGeometry(); g.setIndex(new BufferAttribute(box.get(n + 'I'), 1)); g.setAttribute('position', new BufferAttribute(box.get(n + 'P', 4), 4, true)); g.setAttribute('normal', new BufferAttribute(box.get(n + 'N', 4), 4, true)); g.setAttribute('uv', new BufferAttribute(box.get(n + 'U'), 2)); g.setAttribute('aM', new BufferAttribute(box.get(n + 'M', 4), 4));
    const w = { ...u, ...l, tMat: { value: sheets[from] ||= sheet(box.head) }, uLo: { value: V3(...h.lo) }, uSz: { value: V3(...h.sz) }, uEm: { value: 1 } }, m = new Mesh(g, new ShaderMaterial({ vertexShader: SH.toyVS, fragmentShader: SH.toyFS, uniforms: w, defines: { TAPS: E.taps }, side: 2 })), s = new Mesh(g, new ShaderMaterial({ vertexShader: SH.toyVS, fragmentShader: SH.depthFS, uniforms: w, colorWrite: false, side: 2 })); m.frustumCulled = s.frustumCulled = false; s.matrixAutoUpdate = false;
    return { root: m, mats: [m.material], casters: [[s, m]] };
  }
  const tang = enter(toy('food', 'tangerines', topL)); tang.root.position.set(AT.table[0] - .02, MINE.top, AT.table[1] + .02); item('tangerines', tang.root, 1.12);
  const monthL = lampOf(), months = {}, month = m => { const n = MON[FULL.indexOf(m)]; if (n && !months[m]) { months[m] = enter(toy('months', n, monthL)); item(m, months[m].root); } return months[m]; }; month('December');

  // ---------- the glass and the snow in it ----------
  const FL = { uFall: { value: 0 }, uTurn: { value: 0 }, uSz: { value: 1 }, uLeaf: { value: 0 }, uColA: { value: new Color(.95, .97, 1) }, uColB: { value: new Color(.85, .91, 1) }, uT: U.uT };
  const flakes = add(scene, new Mesh(quads(300, { iS: [rnd(300), 4] }), over(petalVS.replace('uniform float uFall', 'uniform float uSz, uFall'), petalFS, FL)), 13);
  const glass = new Mesh(new SphereGeometry(R, 72, 44, 0, PI * 2, 0, acos(-(MID.y + .02) / R)), over(glassVS, glassFS, { uGl: { value: 1 } })); glass.position.copy(MID); add(scene, glass, 16);
  const SEASON = { w: [[.95, .97, 1], [.85, .91, 1], 0, 1], s: [[1, .62, .72], [1, .82, .86], 1, 1.25], u: [[1, .84, .40], [1, .93, .66], 0, .8], a: [[.93, .42, .10], [.86, .22, .08], 1, 1.35] }; let stir = 0, drift = 0;

  // ---------- what is chosen, and what is seen in this sentence ----------
  const S = { key: 'month', t0: -99, at: -99, look: { x: 0, y: 0, on: 0 } }, C = () => E.mine || {}, upTo = k => { const i = ROUNDS.indexOf(S.key); return i < 0 || ROUNDS.indexOf(k) <= i; }, has = k => upTo(k) ? C()[k] : undefined, end = () => S.key === 'all';
  const show = (n, on, quick, late = 0) => { const q = I[n]; if (!q) return; on = !!on; if (q.on !== on || quick) { q.on = on; q.t = quick ? -99 : E.T + late; } };
  function arrange(quick) {
    const m = has('month'), t = has('tree') || (has('deco') ? 'big' : ''), d = has('deco'), f = has('food'), p = has('party'), w = has('funny'), h = has('must'); if (m) month(m);
    for (const n of FULL) show(n, n === m, quick, .15); show('tree', t, quick, .1); S.size = SIZE[t] || S.size || 1; if (quick || !S.sz) S.sz = S.size; show('ttop', t === 'beautiful', quick, .45); show('tbaubles', d === 'baubles', quick, .15); show('tlights', d === 'lights', quick, .15); show('tstars', d === 'stars', quick, .15);
    show('table', f || S.key === 'food', quick); for (const n of ['tangerines', 'cake', 'salad']) show(n, f === n, quick, .2); show('tv', p === 'watch TV', quick, .1);
    show('toybox', h === 'tidy my room', quick, .1); show('bowl', h === 'feed the cat', quick, .1); show('plates', h === 'help Mum', quick, .1); show('cat', w === 'cat' || h === 'feed the cat', quick, .1); S.who = w; if (quick) S.seen = w; S.whoT = quick ? -99 : S.was !== w ? E.T : S.whoT ?? -99; S.was = w; S.must = h; S.party = p;
  }
  /* places of the children: [x, z, turned to] */
  function spots() {
    const k = S.key, F = S.who || S.flat, p = S.party, tv = p === 'watch TV', i = ROUNDS.indexOf(k);
    if (k === 'month') return S.now ? [[-1.18, .30, .72], [1.18, .30, -.72]] : [[-.52, .45, .16], [.52, .45, -.16]]; if (k === 'tree' || k === 'deco') return [[-1.02, .10, 1.05], [1.06, .02, -1.05]]; if (k === 'food') return [[-.60, .24, -.92], [.34, .34, -.62]];
    const g = F ? [-.76, .12, .30] : [-.46, .36, .22], b = F ? [.76, .08, -.30] : [.42, .36, -.22]; if (tv) { g[2] = .80; b[2] = .85; if (!F) { g[0] = -.55; b[0] = .30; } else b[0] = .62; if (k === 'funny') g[2] = .5, b[2] = -.5; }
    if (S.must && (k === 'must' || end())) { if (S.must === 'help Mum' && k === 'must') return [[-.68, .46, -1.0], b]; if (S.must === 'tidy my room' && k === 'must') return [[-.72 - .02, .72, .1], b]; if (S.must === 'feed the cat' && k === 'must' && F !== 'cat') return [[-1.30, .86, 1.0], b]; }
    return [g, b];
  }
  const turnTo = (a, b) => a + atan2(sin(b - a), cos(b - a));
  function move(k, to, dt) {
    const [x, z, yaw] = to, f = 1 - exp(-dt * 4.5), dx = (x - k.x) * f, dz = (z - k.z) * f, dy = (turnTo(k.yaw, yaw) - k.yaw) * f; k.x += dx; k.z += dz; k.yaw += dy; const d = hypot(dx, dz) + abs(dy) * .16; k.path += d; k.go += (min(1, d / max(dt, .001) * 2.4) - k.go) * min(1, dt * 14); k.root.position.set(k.x, 0, k.z); k.root.rotation.y = k.yaw; lit(k.light, k.x, k.z);
  }
  const both = (P, f) => { for (const s of [0, 1]) P.hand[s] = { ...P.hand[s], ...f(s ? 1 : -1, s) }; };

  // ---------- what they do ----------
  function dance(P, t, w) {
    const b = t * 1.9 + w * .5, a = sin(PI * b), j = abs(sin(PI * b)), four = Math.floor(b / 4) % 2; P.hip = [.05 * a, .392 + .022 * j, 0, .02, .20 * a, -.07 * a]; P.chest = [-.03, -.16 * a, .09 * a]; P.head = [-.05, .10 * a, -.12 * a];
    for (const s of [0, 1]) { const g = s ? 1 : -1, h = max(0, g * a), up = four ? .5 + .5 * g * a : 1; P.hand[s] = { p: [g * (.31 + .03 * a * g), lerp(.46, .80, up) + .03 * j, .10], c: 1, dir: [g * .45, lerp(.1, .9, up), .3], up: [0, .2, 1], pole: [g, -.6, -.3] }; P.foot[s] = { p: [g * .10 + .03 * a, .085 + .07 * h, .02 * h], tilt: .5 * h }; } return P;
  }
  function silly(P, t) {
    const b = t * 1.5, a = sin(PI * b), h = max(0, a), l = max(0, -a); P.hip = [.05 * a, .402 + .03 * abs(a), 0, 0, .10 * a, .12 * a]; P.chest = [0, .1 * a, -.16 * a]; P.head = [-.04, .16 * sin(PI * b * .5), .24 * sin(PI * b + .5)];
    for (const s of [0, 1]) { const g = s ? 1 : -1, m = s ? h : l; P.hand[s] = { p: [g * .20, .80 + .03 * sin(t * 11 + s), .10], c: 1, dir: [g * .30, .95, .1], up: [0, 0, 1], pole: [g, .3, -.2] }; P.foot[s] = { p: [g * (.10 + .10 * m), .085 + .14 * m, .03 * m], roll: -g * .4 * m, pole: [g * .8, 0, 1] }; } return P;
  }
  const p1 = V3();
  function person(k, dt, T) {
    const y = sin(T * 1.9 + k.i * 2), go = (p, b, s) => p + (b - p) * min(1, dt * s), K = S.key, me = k === girl, two = k === boy, act = T - S.at, F = { x: 0, y: 0, smile: 1, mouth: 0, brow: 0, close: 0 }; let P = stand(), to = [0, .9, 3], free = 1, G = 0, bob = 0;
    const has = C()[K] !== undefined && C()[K] !== null, jaw = () => max(0, sin(T * 7 + k.i)) * .5, laugh = () => { G = 1; bob = abs(sin(T * 9 + k.i)); };
    if (k.size > 1) { P = silly(P, T); free = 0; F.round = .5; F.mouth = .5 + .4 * sin(T * 4); F.x = sin(T * 2.4); F.brow = .6; k.yaw = .22 * sin(T * .8); }
    else if (K === 'month') to = has ? [0, .7, .5] : [1.5 * sin(T * .4 + k.i), 1.7, 2.2]; else if (K === 'tree' || K === 'deco') to = [0, has ? 1.35 * (S.sz || 1) : 1.6, AT.tree[1]];
    else if (K === 'food') { to = [AT.table[0], .8, AT.table[1]]; if (has) { const w = ss(0, .3, sin(T * .9 + k.i * 2.2)); F.mouth = jaw() * w; const h = me ? 0 : 1; P.hand[h] = { p: [lerp(h ? .255 : -.255, h ? .10 : -.10, w), lerp(.37, .60, w), lerp(.05, .20, w)], c: 1, dir: [h ? -.5 : .5, .6 * w, .5], up: [0, .2, 1], pole: [h ? 1 : -1, -.6, 0] }; } }
    else if ((K === 'party' || end()) && S.party) { if (S.party === 'dance') { P = dance(P, T, k.i); free = .3; F.mouth = .4; } else if (S.party === 'sing') { const s = MV.sing(P, T, k.i); F.mouth = s.open; F.round = s.round; free = .4; } else { to = [AT.tv[0], .5, AT.tv[1]]; const h = max(0, sin(T * .7 + k.i * 1.5) - .55) * 2.2; both(P, g => ({ p: [g * lerp(.255, .30, h), lerp(.37, .78, h), .06], c: 1, dir: [g * .3, h, .2], up: [0, 0, 1], pole: [g, -.3, -.3] })); F.mouth = .5 * h; } }
    else if (K === 'funny' && S.who) { to = [0, 1.1, .6]; laugh(); both(P, (g, s) => ({ p: [g * .13, .40 + .01 * bob, .20], c: 1, dir: [-g * .8, .1, .2], up: [0, .3, 1], pole: [g, -.4, -.2] })); }
    else if (K === 'must' && S.must) {
      if (S.must === 'help Mum') { if (me) { to = [AT.table[0], .7, AT.table[1]]; const h = [0, .47 + .006 * y, .275]; both(P, g => ({ p: [g * .125, h[1], h[2]], dir: [-g * .25, .10, .95], up: [-g * .9, .4, 0], pole: [g, -.6, -.4], far: 1.12 })); P.hip[1] -= .01; free = .7; } }
      else if (S.must === 'tidy my room') { if (me) { to = [AT.prop[0], .3, AT.prop[1]]; MV.unpack(P, T * .8); free = .1; F.y = -.6; } else to = [AT.prop[0], .4, AT.prop[1]]; }
      else { const c = S.who === 'cat' ? AT.funny : AT.prop; to = [c[0], .35, c[1]]; if (me && S.who !== 'cat') { P.hip = [.02, .30, -.02, .28, .04, 0]; P.chest = [.16, 0, 0]; const h = .5 + .5 * sin(T * 1.6); P.hand[1] = { p: [.12, .40 + .03 * h, .36], dir: [0, -.2, 1], up: [-.4, 1, 0], pole: [1, -.4, -.2], far: 1.14 }; P.hand[0] = { p: [-.16, .33, .20], dir: [.2, -.7, .7], up: [-1, .2, 0], pole: [-1, 0, -.3] }; P.foot = [{ p: [-.10, .085, .07], pole: [-.3, 0, 1] }, { p: [.10, .10, -.10], tilt: .35, pole: [.3, 0, 1] }]; F.y = -.4; } }
    }
    const L = S.look.on > T; if (L) to = [S.look.x * 3, 1 + S.look.y * 1.5, 2.8]; const b = atan2(to[0] - k.x, to[2] - k.z) - k.yaw, A = atan2(sin(b), cos(b)), up = atan2(to[1] - .92, hypot(to[0] - k.x, to[2] - k.z)), glad = T - k.glad, J = glad >= 0 && glad < 1.9; k.ha = go(k.ha, J ? 0 : clamp(A, -.95, .95) * free, 5); k.hu = go(k.hu, J ? 0 : clamp(up, -.5, .5) * free, 5);
    P.hip[0] += .008 * sin(T * .8 + k.i); P.hip[1] += -.004 + .003 * y + .006 * bob; P.hip[4] += .10 * k.ha; P.chest[0] += .012 * y - .02 - .08 * k.hu; P.chest[1] += .18 * k.ha; P.head = [P.head[0] - k.hu * .75, P.head[1] + .58 * k.ha, P.head[2] + .04 * sin(T * .9 + k.i * 1.7)];
    if (k.go > .02) for (const s of [0, 1]) { const m = max(0, sin(k.path * 26 + s * PI)) * k.go; P.foot[s] = { ...P.foot[s], p: [P.foot[s].p[0], P.foot[s].p[1] + .045 * m, P.foot[s].p[2]] }; }
    k.set(MV.cheer(P, glad)); MV.face(k, T, dt, { ...F, glad: J || G ? 1 : 0, sad: 0, x: L ? S.look.x * .8 : clamp(F.x + A * .4, -1, 1), y: L ? S.look.y * .8 : F.y || clamp(up, -.4, .4) }); k.u.uSway.value = sin(T * 1.3 + k.i) * .08 + .1 * k.go; k.u.uWind.value.set(0, 0);
  }

  // ---------- one frame ----------
  const M0 = new Matrix4(), lamps = []; for (const n in T3) T3[n].M[0].identity();
  set.live = dt => {
    const T = E.T; for (const p of pops) if (T > p[0] && !p[2]) { p[2] = 1; p[1](); } pops = pops.filter(p => !p[2]);
    for (const n in I) { const q = I[n], a = T - q.t; q.s = q.on ? grow(a / .5) : 1 - clamp(a / .22); q.root.visible = all || q.s > .01; q.root.scale.setScalar(max(.01, all ? 1 : q.s) * q.base); }
    S.sz = lerp(S.sz || 1, S.size || 1, min(1, dt * 7)); tree.scale.multiplyScalar(S.sz);
    const sp = spots(); kids.forEach((k, i) => { k.root.visible = true; move(k, sp[i], dt); person(k, dt, T); });
    /* the funny one comes after the other has gone */
    const wa = T - S.whoT; if (S.seen !== S.who && wa > .24) S.seen = S.who; const ws = S.seen === S.who ? grow((wa - .24) / .5) : 1 - clamp(wa / .22);
    for (const k of [dad, mum]) { const on = S.seen === k.n; k.root.visible = all || on && ws > .01; k.root.scale.setScalar(k.size * max(.01, all ? 1 : ws)); if (!k.root.visible) continue; k.x = AT.funny[0]; k.z = AT.funny[1]; k.root.position.set(k.x, 0, k.z); k.root.rotation.y = k.yaw; lit(k.light, k.x, k.z, .9); person(k, dt, T); clown[k.n].M[0].copy(k.bones.M[14]); if (k === dad) clown.face.M[0].copy(k.bones.M[14]); }
    /* month: big in its own sentence, later a small model in the snow */
    const big = S.key === 'month' ? 1 : 0; S.mb = lerp(S.mb ?? big, big, min(1, dt * 4)); const side = S.key === 'tree' || S.key === 'deco' ? 1 : 0; S.ms = lerp(S.ms ?? side, side, min(1, dt * 4)); const mx = lerp(lerp(AT.month[0], .44, S.ms), 0, S.mb), mz = lerp(lerp(AT.month[1], 1.02, S.ms), .45, S.mb), ms = lerp(S.flat ? .9 : .60, 1.78, S.mb); lit(monthL, mx, mz + .2, lerp(.3, .8, S.mb), 1.15); for (const n in months) { const r = months[n].root; r.position.set(mx, 0, mz); r.rotation.y = lerp(-.28, 0, S.mb); r.scale.multiplyScalar(ms); }
    /* cat: the funny one in the middle, or the hungry one next to its bowl */
    const fc = S.who === 'cat', feed = S.must === 'feed the cat', eat = feed ? ss(-.2, .2, sin(T * .8)) : 0, cx = fc ? AT.funny[0] : AT.prop[0], cz = fc ? AT.funny[1] : AT.prop[1] - .10, cs = fc ? 1.45 : .82, j = fc && !eat ? abs(sin(T * 4.2)) : 0; I.cat.base = cs; cat.root.position.set(cx, 0, cz); cat.root.rotation.y = fc ? .22 * sin(T * 1.1) : .35; catHat.root.visible = all || fc; cat.light(net(cx, .35, cz)); if (cat.root.visible) cat.live(T, dt, { ry: 0, rx: eat ? .42 * eat + .06 * sin(T * 9) * eat : -.05, x: fc ? sin(T * 2.4) : 0, y: eat ? -.5 : .15, glad: fc && sin(T * .9) > -.2 ? 1 : 0, half: 0, hop: j * .6, tilt: fc ? .22 * sin(T * 4.2) : 0, shake: 0 });
    bowl.root.position.set(cx + (fc ? .05 : .10), 0, cz + (fc ? .62 : .36));
    /* plates in the girl's hands; later they stand on the table */
    if (S.must === 'help Mum') { if (S.key === 'must') { const a = girl.yaw; plates.root.position.set(girl.x + sin(a) * .30, .435 + .005 * sin(T * 1.9), girl.z + cos(a) * .30); lit(plates.light, girl.x, girl.z, .6); } else plates.root.position.set(AT.table[0] + .24, MINE.top, AT.table[1] + .20); }
    if (I.tv.s > .01) { const p = tv.u.uPal.value[MINE.screen]; p.set(.05, .06, .18); tv.u.uPal2.value[MINE.screen].copy(p); }
    shine.visible = I.tlights.s > .5;
    stir = max(0, stir - dt * .55); drift += dt * (.10 + 1.5 * stir * stir); FL.uTurn.value = drift; FL.uFall.value += dt * (.13 - .34 * stir); const mi = FULL.indexOf(C().month), sn = SEASON[S.key === 'month' && mi >= 0 ? mi < 2 || mi > 10 ? 'w' : mi < 5 ? 's' : mi < 8 ? 'u' : 'a' : 'w']; FL.uColA.value.setRGB(...sn[0]); FL.uColB.value.setRGB(...sn[1]); FL.uLeaf.value = sn[2]; FL.uSz.value = sn[3];
  };
  const mid = V3(0, .9, .1); let alone = null, bare = false;
  /* flat pictures: one piece alone in the globe */
  const part = { tree: [tree], girl: [girl.root], boy: [boy.root], tv: [tv.root], table: [table.root], food: [I.cake.root, I.salad.root, tang.root], funny: [dad.root, mum.root, cat.root], must: [box.root, bowl.root, plates.root, cat.root] }, hideOthers = () => { if (!alone) return; const keep = new Set(alone.flatMap(n => n === 'month' ? Object.values(months).map(m => m.root) : part[n])); if (bare) keep.delete(cat.root); for (const o of [...Object.values(part).flat(), ...Object.values(months).map(m => m.root)]) if (!keep.has(o)) o.visible = false; };
  set.before = () => { hideOthers(); const c = u.uCat.value; kids.forEach((k, i) => c[i].set(k.x, 0, k.z, .27)); c[2].set(AT.tree[0], 0, AT.tree[1], .42 * I.tree.s * (S.sz || 1)); c[3].set(AT.table[0], 0, AT.table[1], .34 * I.table.s); c[4].set(AT.tv[0], 0, AT.tv[1], .40 * I.tv.s); const f = S.seen === 'dad' || S.seen === 'mum'; c[5].set(AT.funny[0], 0, AT.funny[1], f ? .32 : 0); c[6].set(cat.root.position.x, 0, cat.root.position.z, .33 * I.cat.s * I.cat.base); const m = months[C().month], ms = m && I[C().month].s || 0; m && ms > .3 ? c[7].set(m.root.position.x, 0, m.root.position.z, .42 * m.root.scale.x) : c[7].set(AT.prop[0], 0, AT.prop[1], .30 * I.toybox.s); if (alone) { const has = n => alone.includes(n); [has('girl'), has('boy'), has('tree'), has('table'), has('tv'), has('funny'), (has('must') || has('funny')) && !bare, has('month') || has('must')].forEach((v, i) => { if (!v) c[i].w = 0; }); } for (const q of c) if (q.w < .02) q.w = 0; if (E.taps) cast(casters, mid, pairs, 2.6, 4.2); else scene.updateMatrixWorld(true); };
  function now(key, quick) { S.key = VIEWS[key] ? key : 'month'; S.t0 = E.T; S.now = !!C()[S.key]; for (const k of kids) k.glad = -99; pops = []; arrange(quick); if (quick) { const p = spots(); kids.forEach((k, i) => { [k.x, k.z, k.yaw] = p[i]; k.go = 0; k.root.position.set(k.x, 0, k.z); k.root.rotation.y = k.yaw; lit(k.light, k.x, k.z); }); S.mb = S.key === 'month' ? 1 : 0; } }
  const SPARK = { month: [0, 1.0, .9, 1.0], tree: [0, 1.5, -.3, 1.2], deco: [0, 1.3, -.2, 1.2], food: [-1.28, .95, .35, .7], party: [0, 1.5, .5, 1.0], funny: [0, 1.6, .9, .9], must: [-.72, .7, 1.2, .8] };
  now('month', true); set.live(0); await step(1);
  return Object.assign(set, {
    views: VIEWS, S, kids, steps(f) { say = f; }, force() {}, boxes: () => [],
    place(key) { now(key, true); S.t0 = E.T - 9; },
    async travel(key, inset) { now(key, false); stir = .5; await E.goto(VIEWS[S.key], 1.3, inset); }, wide() { now('all', S.key === 'month'); },
    /* a word is chosen: its thing comes, the snow whirls */
    pick(key) { S.now = true; S.at = E.T; stir = 1; arrange(); const s = SPARK[key]; pops.push([E.T + .32, () => { set.burst(...s); say(1); }]); kids.forEach((k, i) => { k.glad = E.T + (key === 'party' || key === 'funny' ? -99 : .55 + .1 * i); }); },
    async happy(fresh) { if (end()) stir = .9; else if (!fresh && S.key !== 'party' && S.key !== 'funny' && S.key !== 'must') kids.forEach((k, i) => { k.glad = E.T + .1 * i; }); }, async no() {}, clearHappy() { for (const k of kids) k.glad = -99; },
    gaze(x, y) { const [W, h] = E.size, [cx, cy] = E.screen(p1.set(0, .95, .3)), m = min(W, h) * .45; S.look.x = clamp((x - cx) / m, -1, 1); S.look.y = clamp((cy - y) / m, -1, 1); S.look.on = E.T + 1.6; },
    only(a, b) { alone = a; bare = !!b; }, flakes(v) { flakes.visible = v; set.snow.visible = v; },
    showAll(x) { all = x; set.spark.visible = x; if (x) set.live(0); else arrange(true); }
  });
}
