/* Task 6: Santa's room. The calendar of the week shows on how many days he does it, and he really does it. */
import { Mesh, Group, Scene, BufferGeometry, BufferAttribute, DataTexture, RGBAFormat, FloatType, NearestFilter, Vector2, ShaderMaterial, Sphere } from 'three';
import * as SH from './shaders.js';
import { V3, rad, lerp, clamp, pause, quads, over, add } from './engine.js';
import { unpack } from './unpack.js';
import { makeKid, palette, stand } from './kid.js';
import { LOOKS } from './looks.js';
import * as MV from './moves.js';
const { ss } = MV, { PI, sin, cos, abs, min, max } = Math, TAU = PI * 2, mod = (a, n) => ((a % n) + n) % n, hump = (a, b, x) => sin(PI * clamp((x - a) / (b - a))) ** 2, v3 = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));

/* what stands in the pockets, Monday first */
const WEEK = { milk: ['tmilk', 1, 1, 1, 1, 1, 1, 1], biscuits: ['tbiscuit', 1, 1, 1, 1, 1, 1, 0], guitar: ['tguitar', 0, 1, 0, 0, 0, 1, 0], tv: [null, 0, 0, 0, 0, 0, 0, 0], happy: ['tsmile', 1, 1, 1, 1, 1, 1, 1] };
const AT = [0, 1.35], BIG = 1.12, KIND = ['tmilk', 'tbiscuit', 'tguitar', 'tsmile'];

/* ---------- what Santa does; every movement comes back to its start. o.hold = [thing, place, rotation] in his own space ---------- */
const feet = (P, y = 0) => { for (const s of [0, 1]) P.foot[s] = { p: [(s ? 1 : -1) * .100, .085, 0], pole: [(s ? 1 : -1) * .3, 0, 1] }; P.hip[1] -= y; }, BELLY = g => ({ p: [g * .150, .455, .235], dir: [-g * .55, -.10, .55], up: [-g * .3, .9, .35], pole: [g, -.35, -.5] });
const DO = {
  milk(P, t) {
    const c = mod(t, 5.2) / 5.2, up = ss(.10, .27, c) * ss(.74, .60, c), sip = ss(.27, .34, c) * ss(.62, .54, c), ah = ss(.70, .76, c) * ss(.97, .90, c), p = v3([-.175, .50, .285], [-.075, .775, .335], up); feet(P); P.chest = [-.02 - .05 * sip, .04 * up, 0]; P.head = [.03 - .20 * sip - .05 * ah, 0, .05 * sin(t * 1.2) * ah];
    P.hand[0] = { p, dir: [.35, .12, .92], up: [-.25, .95, -.05], pole: [-1, -.45, -.3], far: 1.3 }; P.hand[1] = BELLY(1); return { hold: ['glass', [p[0] + .062, p[1] + .045, p[2] + .045], [-1.02 * sip - .10 * up, 0, 0]], mouth: .35 * sip + .5 * ah, glad: ah > .5 ? 1 : 0, close: sip };
  },
  biscuits(P, t) {
    const c = mod(t, 4.6) / 4.6, up = ss(.08, .24, c) * ss(.42, .34, c), bite = hump(.24, .34, c), chew = ss(.32, .36, c) * ss(.88, .80, c), p = v3([-.165, .52, .295], [-.075, .715, .335], up); feet(P); P.chest = [0, .03 * up, 0]; P.head = [.04 + .07 * bite, .05 * sin(t * 1.1) * chew, .03 * sin(t * 7) * chew];
    P.hand[0] = { p, dir: [.40, .25, .88], up: [-.2, .9, -.3], pole: [-1, -.45, -.3], far: 1.3 }; P.hand[1] = BELLY(1); return { hold: [c > .285 && c < .97 ? 'biscuit2' : 'biscuit', [p[0] + .050, p[1] + .055, p[2] + .070], [-.25, .1, .1]], mouth: max(.8 * bite, chew * (.18 + .18 * sin(t * 15))), glad: 0 };
  },
  guitar(P, t) {
    const b = t * 1.75, a = sin(PI * b), sw = sin(PI * b * .5); feet(P, .010 * abs(cos(PI * b * .5))); P.hip[0] = .022 * sw; P.hip[5] = .03 * sw; P.chest = [-.03, .06 * sw, .03 * sw]; P.head = [.05, .16 + .08 * sin(t * .8), -.08 * sw]; P.foot[1].tilt = -.22 * max(0, a);
    const y = .455, x = .022 * sw; P.hand[0] = { p: [-.130 + x, y + .045 + .040 * a, .375], dir: [.75, -.45 + .3 * a, .10], up: [0, .5, .85], pole: [-1, .15, -.2], far: 1.3 }; P.hand[1] = { p: [.325 + x, y + .080 + .010 * sin(t * 3), .285], dir: [-.10, .75, .45], up: [-.6, .2, .6], pole: [1, -.75, -.2], far: 1.3 };
    return { hold: ['guitar', [-.025 + x, y, .300], [0, -.10, .30]], mouth: .30 + .30 * max(0, sin(PI * b * .5 + 1)), glad: 0 };
  },
  tv(P, t) {
    const c = mod(t, 5) / 5, no = ss(.12, .24, c) * ss(.86, .72, c), w = sin(t * 7.2) * no; feet(P); P.hip[4] = -.10; P.chest = [0, -.10, 0]; P.head = [.02, lerp(-.55, .30 * w, no), .03 * w];
    P.hand[0] = { p: v3([-.235, .40, .08], [-.265 + .030 * w, .735, .215], no), c: 0, dir: v3([-.4, -.9, .1], [.42 * w, .95, .12], no), up: [.2, .1, .95], pole: [-1, -.7, -.2], far: 1.2 }; P.hand[1] = { p: [.225, .415, .075], dir: [-.75, -.35, .25], up: [0, .2, .9], pole: [1, .2, -.35] }; return { mouth: 0, smile: .55, brow: -.15, x: lerp(-.9, 0, no) };
  },
  happy(P, t) {
    const c = mod(t, 5.4) / 5.4, open = ss(.50, .60, c) * ss(.98, .86, c), ho = 1 - open, k = abs(sin(t * 6.6)); feet(P, .012 * k * ho); P.chest = [-.05 - .035 * k * ho, 0, .035 * sin(t * 3) * open]; P.head = [-.09 - .05 * k, .12 * sin(t * 1.1), .06 * sin(t * 3)];
    for (const s of [0, 1]) { const g = s ? 1 : -1, B = BELLY(g), y = .010 * k; P.hand[s] = { p: v3([B.p[0], B.p[1] + y, B.p[2] + .008 * k], [g * .330, .80 + .02 * sin(t * 6 + s), .08], open), dir: v3(B.dir, [g * .5, .85, .15], open), up: v3(B.up, [0, 0, 1], open), pole: v3(B.pole, [g, -.4, -.4], open), far: 1.2 }; } return { mouth: .35 + .45 * k, glad: 1 };
  }
};

const VIEW = { get c() { return [0, 1.47, -.4]; }, w: 4.02, h: 3.34, yaw: 0, pitch: 2, more: .1 }, VIEWS = { wide: { c: [0, 1.75, -.6], w: 8.6, h: 4.7, yaw: -7, pitch: 7, more: .5 } };
for (const k in WEEK) VIEWS[k] = VIEW;
VIEWS.flat = { c: [0, 1.47, -.4], w: 8.2, h: 5.57, yaw: 0, pitch: 2, more: .1 };                          // for the flat picture: the calendar and Santa in its middle 720 x 600

export async function createSanta(E, step) {
  const { U } = E, set = await E.place('santahouse', { live: 1, snow: 380, defines: { ROOM: 1 }, uniforms: { uRim: { value: V3(.10, .10, .16) }, uLen: { value: .030 } } }, p => step(p * .66)), { u, scene, H } = set, pack = unpack(E.A.bytes('nick')), box = unpack(E.A.bytes('things')), B = box.head, net = E.lightNet(H.grid), POCK = H.pockets, PLATE = H.plates;
  u.uShR.value = .010; u.uCatK.value = .55; const cast = E.shadowMap(u, 1024, 19), casters = new Scene(), pairs = []; await step(.74); await pause();
  const zero = { value: 0 }, lampOf = () => ({ uR: { value: Array.from({ length: 6 }, () => V3()) }, uFB: { value: Array.from({ length: 6 }, () => new Vector2()) }, uKeyV: { value: 1 }, uDim: zero });
  function lit(l, x, z, h = .8, g = 1.12) { const L = net(x, h, z); for (let i = 0; i < 6; i++) { l.uR.value[i].set(L.r[i * 3] * g, L.r[i * 3 + 1] * g, L.r[i * 3 + 2] * g); l.uFB.value[i].set(L.f[i], L.b[i]); } l.uKeyV.value = L.k; }

  // ---------- Santa ----------
  const l = lampOf(), k = makeKid(pack, {}, 'santa', palette(LOOKS.santa), u, l, E.taps); scene.add(k.root); for (const c of k.casters) { casters.add(c[0]); pairs.push(c); } E.mats.push(...k.mats); k.root.position.set(AT[0], 0, AT[1]); k.root.scale.setScalar(BIG); lit(l, ...AT); k.ball = new Sphere(V3(AT[0], .8, AT[1]), 1.1); k.glad = k.sad = -99; await step(.84); await pause();
  E.onQuality.push(q => { k.fur.instanceCount = max(3, q.sh - 1); U.uShells.value = q.sh; });

  // ---------- the things in his hands and in the pockets ----------
  const NM = B.mats.length / 12, mt = new DataTexture(new Float32Array(B.mats), 3, NM, RGBAFormat, FloatType); mt.minFilter = mt.magFilter = NearestFilter; mt.needsUpdate = true; const wall = lampOf(); lit(wall, 0, .75, 1.5, 1.22);
  function thing(name, lamp, shadow) {
    const h = B.geo[name], g = new BufferGeometry(); g.setIndex(new BufferAttribute(box.get(name + 'I'), 1)); g.setAttribute('position', new BufferAttribute(box.get(name + 'P', 4), 4, true)); g.setAttribute('normal', new BufferAttribute(box.get(name + 'N', 4), 4, true)); g.setAttribute('uv', new BufferAttribute(box.get(name + 'U'), 2)); g.setAttribute('aM', new BufferAttribute(box.get(name + 'M', 4), 4));
    const v = { ...u, ...lamp, tMat: { value: mt }, uLo: { value: V3(...h.lo) }, uSz: { value: V3(...h.sz) }, uEm: { value: 1 } }, mat = new ShaderMaterial({ vertexShader: SH.toyVS, fragmentShader: SH.toyFS, uniforms: v, defines: { TAPS: E.taps }, side: 2 }), m = new Mesh(g, mat); m.frustumCulled = false; E.mats.push(mat);
    if (shadow) { const s = new Mesh(g, new ShaderMaterial({ vertexShader: SH.toyVS, fragmentShader: SH.depthFS, uniforms: v, colorWrite: false, side: 2 })); s.frustumCulled = false; s.matrixAutoUpdate = false; casters.add(s); pairs.push([s, m]); m.userData.s = s; } return m;
  }
  const held = {}; for (const n of ['glass', 'biscuit', 'biscuit2', 'guitar']) { held[n] = thing(n, l, true); held[n].visible = false; held[n].rotation.order = 'YXZ'; k.root.add(held[n]); } await step(.91); await pause();
  const T = {}; for (const n of KIND) { const a = thing(n, wall); T[n] = POCK.map((p, i) => { const m = i ? new Mesh(a.geometry, a.material) : a; m.frustumCulled = false; m.position.set(...p); m.visible = false; scene.add(m); return { m, i, y: p[1], on: 0, t: -99, off: -99 }; }); }
  await step(.97);

  // ---------- one frame ----------
  const S = { key: 'milk', t0: 0, was: null, look: { x: 0, y: 0, on: 0 }, count: -99 }; let all = false;
  const back = t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
  function week(now, quick) { const W = WEEK[S.key]; for (const n of KIND) for (const q of T[n]) { const on = n === W[0] && W[q.i + 1] ? 1 : 0; if (on === q.on) continue; q.on = on; q[on ? 't' : 'off'] = quick ? -99 : now + (on ? .28 + .09 * q.i : 0); } }
  function pockets(now) { for (const n of KIND) for (const q of T[n]) { const a = (now - q.t) / .42, b = (now - q.off) / .22, s = all ? 1 : q.on ? (a <= 0 ? 0 : a >= 1 ? 1 : max(0, back(a))) : b < 1 ? 1 - max(0, b) : 0, c = now - S.count - .16 * q.i, j = q.on && c > 0 && c < .42 ? sin(PI * c / .42) : 0; q.m.visible = s > .01; q.m.scale.set(s * (1 - .05 * j), s * (1 + .08 * j), s); q.m.position.y = q.y + .075 * j; q.m.rotation.z = q.on ? .025 * sin(now * 1.1 + q.i * 1.7) + .10 * j * (q.i % 2 ? 1 : -1) : 0; } }
  function santa(dt) {
    const now = E.T, a = now - S.t0, w = S.was ? ss(.10, .42, a) : 1, key = S.was && a < .10 ? S.was : S.key, P = stand(), o = DO[key](P, now), W = S.was && a < .10 ? ss(.10, 0, a) : w, Q = stand(); feet(Q); const cheer = now - k.glad, L = S.look.on > now; for (const s of [0, 1]) Q.hand[s] = BELLY(s ? 1 : -1);
    const R = W < 1 ? MV.mixP(Q, P, W) : P, g = cheer >= 0 && cheer < 1.9; if (g && S.key !== 'guitar') { R.hip[1] += .05 * abs(sin(PI * cheer / .62)) * ss(1.9, 1.3, cheer); for (const f of R.foot) f.p[1] += .05 * abs(sin(PI * cheer / .62)) * ss(1.9, 1.3, cheer); } if (L) { R.head[0] -= S.look.y * .18; R.head[1] += S.look.x * .35; }
    const no = now - k.sad; k.set(MV.nod(R, no)); MV.face(k, now, dt, { glad: g ? 1 : o.glad || 0, sad: no >= 0 && no < .9 ? .8 : 0, x: L ? S.look.x * .8 : o.x || 0, y: L ? S.look.y * .8 : .1, smile: o.smile ?? 1, close: (o.close || 0) * W, mouth: (o.mouth || 0) * W, brow: o.brow || 0 }); k.u.uSway.value = sin(now * 1.2) * .06; k.u.uWind.value.set(0, 0);
    for (const n in held) { const m = held[n], on = !!(all || o.hold && o.hold[0] === n && W > .25); m.visible = on; if (m.userData.s) m.userData.s.visible = on; if (on && o.hold && o.hold[0] === n) { m.position.set(o.hold[1][0], o.hold[1][1], o.hold[1][2]); m.rotation.set(...o.hold[2]); m.scale.setScalar(ss(.25, .6, W) || .001); } }
  }
  const mid = V3(AT[0], .9, AT[1]), p0 = V3();
  set.live = dt => { pockets(E.T); santa(dt); };
  set.before = () => { u.uCat.value[0].set(AT[0], 0, AT[1], .40); if (E.taps) cast(casters, mid, pairs, 2.6, 4); else scene.updateMatrixWorld(true); };
  function act(key, quick) { if (key !== S.key) { S.was = quick ? null : S.key; S.key = key; S.t0 = E.T; } week(E.T, quick); }
  week(E.T, true); await step(1);
  return Object.assign(set, {
    views: VIEWS, S, k, held, T, steps() {}, force() {}, boxes: () => [],
    place(key) { act(WEEK[key] ? key : S.key, true); k.glad = k.sad = -99; S.count = -99; },
    /* the plates over the pockets: the page writes the days on them [x, y of the middle, width, height] */
    days() { return PLATE.map(([x, y]) => { const [a, b] = E.screen(p0.set(x - .2, y + .1, .08)), [c, d] = E.screen(p0.set(x + .2, y - .1, .08)); return [(a + c) / 2, (b + d) / 2, c - a, d - b]; }); },
    async travel(key, inset) { act(key); k.glad = k.sad = -99; S.count = -99; await E.goto(VIEW, .95, inset); }, wide() {},
    async happy(fresh) { k.glad = E.T; if (fresh) S.count = E.T + .15; }, async no() { k.sad = E.T; }, clearHappy() { k.glad = -99; },
    gaze(x, y) { const [w, h] = E.size, [cx, cy] = E.screen(p0.set(AT[0], 1.05, AT[1])), m = min(w, h) * .45; S.look.x = clamp((x - cx) / m, -1, 1); S.look.y = clamp((cy - y) / m, -1, 1); S.look.on = E.T + 1.6; },
    showAll(v) { all = v; k.root.visible = true; set.spark.visible = v; }
  });
}
