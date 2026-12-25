/* Task 7: the festive table. Eight kinds of food wait on the shelf; the right one hops off, falls on the table and stays there. */
import { Mesh, Group, Scene, BufferGeometry, BufferAttribute, DataTexture, RGBAFormat, FloatType, NearestFilter, Vector2, ShaderMaterial, Sphere } from 'three';
import * as SH from './shaders.js';
import { V3, rad, lerp, clamp, pause, quads, over, add } from './engine.js';
import { unpack } from './unpack.js';
import { makeKid, palette, stand } from './kid.js';
import { LOOKS } from './looks.js';
import * as MV from './moves.js';
const { ss } = MV, { PI, sin, cos, abs, min, max } = Math;

/* the food in the order of the sentences = from left to right on the shelf; then its place on the table (0-3 back row, 4-7 front row) */
export const FOOD = ['tangerines', 'lemons', 'sugar', 'pineapples', 'butter', 'milk', 'tomatoes', 'flour'], PLACE = [4, 5, 1, 0, 6, 2, 7, 3];
const BIG = 1.22, FALL = 1.0, HOP = .22, VIEW = { c: [0, 1.34, -.2], w: 4.1, h: 2.86, yaw: 0, pitch: 8, more: .1 }, VIEWS = { wide: { c: [0, 1.6, -.4], w: 8.6, h: 4.7, yaw: -7, pitch: 8, more: .5 }, flat: { c: [0, 1.34, -.2], w: 8.2, h: 5.57, yaw: 0, pitch: 8, more: .1 } };
for (const k of FOOD) VIEWS[k] = VIEW;

export async function createFeast(E, step) {
  const { U } = E, set = await E.place('feast', { live: 2, snow: 380, defines: { ROOM: 1 }, uniforms: { uExp: { value: 1.12 }, uRim: { value: V3(.10, .10, .16) }, uLen: { value: .024 } } }, p => step(p * .62)), { u, scene, H } = set, { pack, geos } = E.figures(), box = unpack(E.A.bytes('food')), B = box.head, net = E.lightNet(H.grid), SHELF = H.shelf, TABLE = H.table;
  u.uShR.value = .010; u.uCatK.value = .5; const cast = E.shadowMap(u, 1024, 19), casters = new Scene(), pairs = []; await step(.68); await pause();
  const zero = { value: 0 }, lampOf = () => ({ uR: { value: Array.from({ length: 6 }, () => V3()) }, uFB: { value: Array.from({ length: 6 }, () => new Vector2()) }, uKeyV: { value: 1 }, uDim: zero });
  function lit(l, x, z, h = .75, g = 1.1) { const L = net(x, h, z); for (let i = 0; i < 6; i++) { l.uR.value[i].set(L.r[i * 3] * g, L.r[i * 3 + 1] * g, L.r[i * 3 + 2] * g); l.uFB.value[i].set(L.f[i], L.b[i]); } l.uKeyV.value = L.k; }

  // ---------- the children at the two ends of the table ----------
  const kids = [];
  for (const [i, [kind, look]] of [['girl', 'gift'], ['boy', 'roll']].entries()) {
    const l = lampOf(), k = makeKid(pack, geos, kind, palette(LOOKS[look]), u, l, E.taps), [x, , z] = H.kids[i]; scene.add(k.root); for (const c of k.casters) { casters.add(c[0]); pairs.push(c); } E.mats.push(...k.mats); k.root.position.set(x, 0, z); lit(l, x, z); Object.assign(k, { light: l, i, glad: -99, sad: -99, ball: new Sphere(V3(x, .65, z), 1), yaw: -Math.sign(x) * 24 * rad }); k.root.rotation.y = k.yaw; kids.push(k); await step(.72 + .05 * i); await pause();
  }
  E.onQuality.push(q => { for (const k of kids) k.fur.instanceCount = max(3, q.sh - 1); U.uShells.value = q.sh; });

  // ---------- the food ----------
  const NM = B.mats.length / 12, mt = new DataTexture(new Float32Array(B.mats), 3, NM, RGBAFormat, FloatType); mt.minFilter = mt.magFilter = NearestFilter; mt.needsUpdate = true; const G = {}, spots = new Float32Array(32);
  for (const [i, n] of FOOD.entries()) {
    const l = lampOf(), h = B.geo[n], g = new BufferGeometry(); g.setIndex(new BufferAttribute(box.get(n + 'I'), 1)); g.setAttribute('position', new BufferAttribute(box.get(n + 'P', 4), 4, true)); g.setAttribute('normal', new BufferAttribute(box.get(n + 'N', 4), 4, true)); g.setAttribute('uv', new BufferAttribute(box.get(n + 'U'), 2)); g.setAttribute('aM', new BufferAttribute(box.get(n + 'M', 4), 4));
    const v = { ...u, ...l, tMat: { value: mt }, uLo: { value: V3(...h.lo) }, uSz: { value: V3(...h.sz) }, uEm: { value: 1 } }, mat = new ShaderMaterial({ vertexShader: SH.toyVS, fragmentShader: SH.toyFS, uniforms: v, defines: { TAPS: E.taps }, side: 2 }), root = new Mesh(g, mat), s = new Mesh(g, new ShaderMaterial({ vertexShader: SH.toyVS, fragmentShader: SH.depthFS, uniforms: v, colorWrite: false, side: 2 }));
    root.frustumCulled = s.frustumCulled = false; s.matrixAutoUpdate = false; casters.add(s); pairs.push([s, root]); E.mats.push(mat); scene.add(root); G[n] = { n, i, root, l, a: SHELF[i], b: TABLE[PLACE[i]], t: 99, land: true, on: 0 }; await step(.82 + .02 * i); await pause();
  }
  const under = add(scene, new Mesh(quads(8, { iP: [spots, 4] }), over(SH.blotVS, SH.blotFS.replace('*.62', '*.32'), U)), 1);

  // ---------- one frame ----------
  const S = { key: FOOD[0], t0: -9, look: { x: 0, y: 0, on: 0 } }, p0 = V3(), p1 = V3(); let all = false, say = () => {}, pop = null;
  /* t = seconds since the hop; 99 = it lies on the table, -1 = it waits on the shelf */
  function food(g, T) {
    const t = g.t === 99 ? 99 : g.t === -1 ? -1 : T - g.t, [ax, ay, az] = g.a, [bx, by, bz] = g.b, r = g.root; let x = ax, y = ay, z = az, sx = 1, sy = 1, turn = 0, sh = 1, gy = ay;
    if (t < 0) { const me = g.n === S.key ? ss(.1, .5, T - S.t0) : 0, w = (T - S.t0) % 3.4, j = me * (w > .6 && w < 1.15 ? sin(PI * (w - .6) / .55) : 0); g.on += (me - g.on) * .12; z += .05 * g.on; y += .05 * j; sx = sy = 1.05 + .16 * g.on; sy *= 1 + .05 * j; turn = me * .10 * sin(T * 1.5); }
    else if (t < FALL) {
      if (t < HOP) { const q = sin(PI * t / HOP * .5); sy = 1.21 - .22 * q; sx = 1.21 + .08 * q; z += .05; }
      else { const q = (t - HOP) / (FALL - HOP), up = .34, v0 = 4 * up * (1 + Math.sqrt(1 + (ay - by) / up)) / 2, gr = v0 + ay - by; x = lerp(ax, bx, q * (2 - q) * .4 + q * .6); z = lerp(az + .05, bz, ss(0, .62, q)); y = ay + v0 * q - gr * q * q; sy = BIG * 1.05; sx = lerp(1.18, BIG, q); turn = .5 * sin(PI * q) * (bx > ax ? 1 : -1); sh = max(0, q - .55) / .45; gy = by; }
    } else { sx = sy = BIG; x = bx; y = by; z = bz; gy = by; const e = t - FALL; if (t !== 99) { if (e < .9) { const q = Math.exp(-e * 6) * cos(e * 19); sy = BIG * (1 - .17 * q); sx = BIG * (1 + .10 * q); } else g.t = 99; if (!g.land) { g.land = true; say(1); pop = [x, y + .30, z + .05, .55]; } } }
    r.position.set(x, y, z); r.rotation.y = turn; r.scale.set(sx, sy, sx); spots.set([x, gy + .003, z, sh > .02 ? .30 * sh : .001], g.i * 4); if (t !== g.was || t > 0 && t < 2) lit(g.l, x, z, y + .2, 1.08); g.was = t;
  }
  function child(k, dt) {
    const T = E.T, y = sin(T * 1.9 + k.i * 2), go = (a, b, s) => a + (b - a) * min(1, dt * s), { x, z } = k.root.position, glad = T - k.glad, P = stand(), L = S.look.on > T, g = G[S.key].root.position, to = L ? p1.set(S.look.x * 3, 1.3 + S.look.y * 1.5, 2) : p1.set(g.x, g.y + .2, g.z), a = Math.atan2(to.x - x, to.z - z) - k.yaw, A = Math.atan2(sin(a), cos(a)), up = Math.atan2(to.y - .92, Math.hypot(to.x - x, to.z - z)), J = glad >= 0 && glad < 2;
    k.ha = go(k.ha ?? 0, J ? 0 : clamp(A, -.9, .9), 5); k.hu = go(k.hu ?? 0, J ? 0 : clamp(up, -.35, .5), 5); P.hip = [.010 * sin(T * .8 + k.i), .401 + .003 * y, 0, 0, .12 * k.ha, .015 * sin(T * .8 + k.i)]; P.chest = [.012 * y - .02 - .10 * k.hu, .22 * k.ha, 0]; P.head = [-k.hu * .85, .55 * k.ha, .04 * sin(T * .9 + k.i * 1.7)];
    k.set(MV.nod(MV.cheer(P, glad), T - k.sad)); MV.face(k, T, dt, { glad: J ? 1 : 0, x: L ? S.look.x * .8 : .5 * Math.sign(A) * min(1, abs(A) * 2), y: L ? S.look.y * .8 : clamp(up, -.4, .4), smile: 1, close: 0, mouth: 0 }); k.u.uSway.value = sin(T * 1.3 + k.i) * .08; k.u.uWind.value.set(0, 0);
  }
  const mid = V3(0, 1.1, 1.1);
  set.live = dt => { const T = E.T; for (const n in G) food(G[n], T); under.geometry.attributes.iP.needsUpdate = true; if (pop) { set.burst(...pop); pop = null; } for (const k of kids) { k.root.visible = all || !E.frustum || E.frustum.intersectsSphere(k.ball); if (k.root.visible) child(k, dt); } };
  set.before = () => { const q = u.uCat.value; kids.forEach((k, i) => q[i].set(k.root.position.x, 0, k.root.position.z, .27)); if (E.taps) cast(casters, mid, pairs, 2.7, 4); else scene.updateMatrixWorld(true); };
  const put = (g, on) => { g.t = on ? 99 : -1; g.land = true; g.was = null; };
  function now(key) { if (key !== S.key) S.t0 = E.T; S.key = key; }
  for (const n of FOOD) put(G[n], false); set.live(0); await step(1);
  return Object.assign(set, {
    views: VIEWS, S, kids, G, steps(f) { say = f; }, force() {}, boxes: () => [],
    /* done = which sentences are ready: their food is on the table */
    place(key, done) { now(FOOD.includes(key) ? key : S.key); for (const n of FOOD) put(G[n], !!done?.[n]); for (const k of kids) k.glad = k.sad = -99; pop = null; },
    async travel(key, inset) { now(key); for (const k of kids) k.glad = k.sad = -99; await E.goto(VIEW, .55, inset); }, wide() {},
    async happy(fresh) { const g = G[S.key], T = E.T; if (fresh && g.t === -1) { g.t = T; g.land = false; say(9); kids.forEach((k, j) => { k.glad = T + FALL + .15 + .1 * j; }); } else { if (g.t === -1) put(g, true); kids.forEach((k, j) => { k.glad = T + .1 * j; }); } },
    async no() { for (const k of kids) k.sad = E.T; }, clearHappy() { for (const k of kids) k.glad = -99; },
    gaze(x, y) { const [w, h] = E.size, [cx, cy] = E.screen(p0.set(0, 1.0, 1.5)), m = min(w, h) * .45; S.look.x = clamp((x - cx) / m, -1, 1); S.look.y = clamp((cy - y) / m, -1, 1); S.look.on = E.T + 1.6; },
    showAll(v) { all = v; for (const k of kids) k.root.visible = true; set.spark.visible = v; }
  });
}
