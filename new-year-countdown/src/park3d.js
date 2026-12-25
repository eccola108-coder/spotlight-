/* Task 5: the rink, the slope, the snowman, the present, the song. The children really do what the sentence says, for as long as the pupil thinks. */
import { Mesh, Group, Scene, Vector2, Vector4, Matrix4, Euler, Quaternion, PlaneGeometry, PerspectiveCamera, WebGLRenderTarget, LinearFilter, Sphere, CatmullRomCurve3 } from 'three';
import * as SH from './shaders.js';
import { V3, rad, lerp, clamp, pause, quads, over, add } from './engine.js';
import { unpack, rnd } from './unpack.js';
import { makeKid, makeThing, palette, stand } from './kid.js';
import { LOOKS } from './looks.js';
import * as MV from './moves.js';
const { ss } = MV, TAU = Math.PI * 2;

export async function createPark(E, step) {
  const { U, R, cam, tex } = E, set = await E.place('park', { live: 4, snow: 760, uniforms: { tRef: { value: null }, uRefM: { value: new Matrix4() }, uRefK: { value: 1 }, uIce: { value: new Vector4() }, uRim: { value: V3(.10, .16, .34) }, uLen: { value: .034 } } }, p => step(p * .7)), { u, scene, H } = set, pack = unpack(E.A.bytes('kids')), net = E.lightNet(H.grid), geos = {};
  u.uIce.value.set(...H.ice); u.uFireAt.value.set(H.fires[0][0], H.fires[0][1] + .72, H.fires[0][2]); u.uShR.value = .014; u.uCatK.value = .55; const cast = E.shadowMap(u, 1024, 12), casters = new Scene(), pairs = []; await step(.76);
  const at = H.at, VIEWS = {
    ski: { c: [at.ski[0], 1.85, at.ski[2]], w: 5.0, h: 4.3, yaw: at.ski[3], pitch: 8 }, skate: { c: [at.skate[0], .84, at.skate[2]], w: 4.5, h: 2.5, yaw: at.skate[3], pitch: 8 }, snowman: { c: [at.snowman[0], at.snowman[1] + .72, at.snowman[2]], w: 2.5, h: 1.75, yaw: at.snowman[3], pitch: 7 },
    gift: { c: [at.gift[0] + .10 * Math.cos(at.gift[3] * rad), at.gift[1] + .62, at.gift[2] - .10 * Math.sin(at.gift[3] * rad)], w: 2.0, h: 1.6, yaw: at.gift[3], pitch: 11 }, sing: { c: [at.sing[0], at.sing[1] + .76, at.sing[2]], w: 2.3, h: 1.75, yaw: at.sing[3], pitch: 6 }, wide: { c: [-0.20, 1.95, -2.6], w: 13.1, h: 7.4, yaw: -3, pitch: 13, more: 1 }
  };

  // ---------- who is here ----------
  const lampOf = () => ({ uR: { value: Array.from({ length: 6 }, () => V3()) }, uFB: { value: Array.from({ length: 6 }, () => new Vector2()) }, uKeyV: { value: 1 } });
  function lit(l, x, z, h = .75, g = 1.12) { const L = net(x, h, z); for (let i = 0; i < 6; i++) { l.uR.value[i].set(L.r[i * 3] * g, L.r[i * 3 + 1] * g, L.r[i * 3 + 2] * g); l.uFB.value[i].set(L.f[i], L.b[i]); } l.uKeyV.value = L.k; }
  const Q = {}, kids = {}; for (const k in at) { const g = Q[k] = new Group(), a = at[k]; if (k !== 'ski' && k !== 'skate') { g.position.set(a[0], a[1], a[2]); g.rotation.y = (a[3] - (k === 'gift' ? 30 : 0)) * rad; } scene.add(g); }
  const enter = (o, group) => { group.add(o.root); for (const c of o.casters) { casters.add(c[0]); pairs.push(c); } E.mats.push(...o.mats); return o; }, w3 = V3();
  async function kid(name, kind, group, x, z, turn, wear, look = name) { const l = lampOf(), k = enter(makeKid(pack, geos, kind, palette(LOOKS[look]), u, l, E.taps), group); if (wear) { const n = k.mats.length, m = k.casters.length; k.wear(wear); E.mats.push(...k.mats.slice(n)); for (const c of k.casters.slice(m)) { casters.add(c[0]); pairs.push(c); } } k.root.position.set(x, 0, z); k.root.rotation.y = turn * rad; k.light = l; k.ball = new Sphere(V3(), 1.0); k.name = name; k.kind = kind; k.glad = -99; k.sad = -99; kids[name] = k; group.updateMatrixWorld(true); k.root.getWorldPosition(w3); lit(l, w3.x, w3.z); await pause(); return k; }
  function thing(name, look, group, p = [0, 0, 0], turn = 0) { const l = lampOf(), t = enter(makeThing(pack, geos, name, palette(LOOKS[look]), u, l, E.taps), group); t.root.position.set(...p); t.root.rotation.y = turn * rad; group.updateMatrixWorld(true); t.root.getWorldPosition(w3); lit(l, w3.x, w3.z, .5); t.light = l; return t; }
  await kid('ski', 'boy', Q.ski, 0, 0, 0, 'skis'); await kid('skate', 'girl', Q.skate, 0, 0, 0, 'skates'); await step(.84); await kid('build', 'boy', Q.snowman, -.57, .12, 62); await kid('roll', 'girl', Q.snowman, .72, .16, -56); await kid('gift', 'girl', Q.gift, 0, -.42, 0); await step(.92); await kid('singA', 'boy', Q.sing, -.36, 0, 10, 'book'); await kid('singB', 'girl', Q.sing, .36, .02, -10, 'book');
  const man = thing('man', 'snow', Q.snowman), scoop = thing('ball', 'snow', Q.snowman), head = thing('ball', 'snow', Q.snowman), box = thing('gift', 'box', Q.gift), bear = thing('bear', 'box', Q.gift);
  E.onQuality.push(q => { for (const k in kids) kids[k].fur.instanceCount = Math.max(3, q.sh - 1); U.uShells.value = q.sh; });

  // ---------- fire, notes, warm light from the box, snow from under the skis ----------
  const F = H.fires[0]; for (const [w, h, y, s, d] of [[.52, .62, .26, 0, 0], [.40, .46, .28, .37, .08]]) { const m = new Mesh(new PlaneGeometry(w, h), over(SH.fireVS, SH.fireFS, { ...U, tD1: { value: tex.d1 }, uS: { value: s } })); m.position.set(F[0] + Math.sin(at.sing[3] * rad) * d, F[1] + y + h / 2, F[2] + Math.cos(at.sing[3] * rad) * d); m.rotation.y = at.sing[3] * rad; add(scene, m, 8 + s); }
  const halo = (p, r, c, o) => { const v = { uO: { value: V3(...p) }, uR: { value: r }, uCol: { value: V3(...c) }, uG: { value: 1 } }, m = add(scene, new Mesh(new PlaneGeometry(1, 1), over(SH.haloVS, SH.haloFS, v)), o); return v; }, fireGlow = halo([F[0], F[1] + .62, F[2]], .95, [1, .42, .12], 11);
  Q.gift.updateMatrixWorld(true); const boxGlow = halo(V3(0, .36, 0).applyMatrix4(Q.gift.matrixWorld).toArray(), .55, [1, .66, .26], 11), song = V3(0, 1.0, .1).applyMatrix4(Q.sing.matrixWorld), notes = add(scene, new Mesh(quads(9, { iS: [rnd(9).map((x, i) => i % 4 === 0 ? (i / 36 + x * .05) % 1 : x), 4] }), over(SH.noteVS, SH.noteFS, { ...U, uO: { value: song }, uOn: { value: 1 } })), 14);
  const NP = 40, pg = quads(NP, { iA: [new Float32Array(NP * 4).fill(-99), 4], iB: [new Float32Array(NP * 4), 4] }), puffs = add(scene, new Mesh(pg, over(SH.puffVS, SH.puffFS, U)), 13); let pn = 0; const puff = (x, y, z, vx, vy, vz) => { const i = pn++ % NP; pg.attributes.iA.setXYZW(i, x, y, z, E.T); pg.attributes.iB.setXYZW(i, vx, vy, vz, Math.random()); pg.attributes.iA.needsUpdate = pg.attributes.iB.needsUpdate = true; };

  // ---------- the way of the skier (from models/park.py) and of the skater ----------
  const TR = H.ski, SL = [0]; for (let i = 1; i < TR.length; i++) SL.push(SL[i - 1] + Math.hypot(TR[i][0] - TR[i - 1][0], TR[i][1] - TR[i - 1][1], TR[i][2] - TR[i - 1][2])); const LEN = SL.at(-1), REST = 1.5;
  function onTrack(s) { let a = 0, b = SL.length - 1; while (b - a > 1) { const m = (a + b) >> 1; SL[m] <= s ? a = m : b = m; } const t = clamp((s - SL[a]) / (SL[b] - SL[a])), p = TR[a].map((x, i) => lerp(x, TR[b][i], t)), i0 = Math.max(0, a - 1), i1 = Math.min(TR.length - 1, b + 1); return { p, yaw: Math.atan2(TR[i1][0] - TR[i0][0], TR[i1][2] - TR[i0][2]) }; }
  const loop = new CatmullRomCurve3([[0, .50], [.95, .74], [1.72, .10], [1.25, -.92], [0, -1.20], [-1.25, -.92], [-1.72, .10], [-.95, .74]].map(([x, z]) => V3(at.skate[0] + x, 0, at.skate[2] + z)), true, 'centripetal'); loop.arcLengthDivisions = 400; const LAP = loop.getLength(), tg = V3(), tg2 = V3();
  const S = { ski: 1.2, skiV: 1.6, skate: 1.5, spin: -9, done: { snowman: -99, gift: -99 }, look: { x: 0, y: 0, on: 0 }, now: 'ski', hold: false }, still = new Quaternion(), eu = new Euler(), one = V3(1, 1, 1);
  const pop = (m, t, p, from = [0, 0, 0]) => { const q = clamp(t), s = q <= 0 ? 1e-4 : 1 + 2.2 * Math.pow(q - 1, 3) + 1.2 * Math.pow(q - 1, 2), e = 1 - q; m.makeScale(s, s, s); m.setPosition(p[0] * (1 - s) + from[0] * e * e, p[1] * (1 - s) + from[1] * e * e, p[2] * (1 - s) + from[2] * e * e); };      // a part jumps out around the point p
  const eyes = (k, dt, o = {}) => { const a = E.T - k.glad, b = E.T - k.sad, g = a >= 0 && a < 2.0, n = b >= 0 && b < 1.1, l = S.look.on > E.T; MV.face(k, E.T, dt, { ...o, glad: g ? 1 : 0, sad: n ? 1 : 0, ...(l ? { x: S.look.x, y: S.look.y } : {}) }); };

  const DO = {
    ski(k, dt) {
      const T = E.T, end = S.ski >= LEN; if (end) { S.skiW = (S.skiW ?? 0) + dt; if (S.skiW > REST && !S.hold) { S.ski = 0; S.skiW = 0; } }
      const { p, yaw } = onTrack(Math.min(S.ski, LEN)), slope = -p[3], v = 1.25 + 1.6 * clamp(slope, -.1, .7); S.skiV += (v - S.skiV) * Math.min(1, dt * 2); if (!end) S.ski += S.skiV * dt; const turn = clamp(p[5] * .85, -1, 1), r = k.root; k.t5 = (k.t5 || 0) + (turn - (k.t5 || 0)) * Math.min(1, dt * 7);
      r.position.set(p[0], p[1] + .024, p[2]); r.rotation.set(Math.atan(slope), yaw, -Math.atan(p[4]) * .9, 'YXZ'); lit(k.light, p[0], p[2]); let P = stand(); MV.ski(P, T, { turn: k.t5, slope: .3 + slope, push: ss(.10, -.02, slope), look: clamp(-k.t5 * .3 + (S.now === 'ski' ? headTo(k) * .5 : 0), -.6, .6) });
      const a = T - k.glad; if (a >= 0 && a < 1.9) { const w = ss(0, .2, a) * ss(1.9, 1.5, a); for (const s of [0, 1]) { const g = s ? 1 : -1, h = P.hand[s]; h.p = [lerp(h.p[0], g * .40, w), lerp(h.p[1], .83 + .02 * Math.sin(a * 20), w), lerp(h.p[2], .10, w)]; h.up = [lerp(h.up[0], g * .5, w), lerp(h.up[1], .85, w), lerp(h.up[2], .35, w)]; h.dir = [lerp(h.dir[0], g * .5, w), lerp(h.dir[1], .1, w), h.dir[2]]; } P.hip[1] += .02 * w; P.head[0] += .1 * w; } k.set(MV.nod(P, T - k.sad)); eyes(k, dt, { mouth: .35, smile: 1 });
      if (!end && Math.abs(k.t5) > .28 && (S.pf = (S.pf || 0) + dt) > .035) { S.pf = 0; const c = Math.cos(yaw), s = Math.sin(yaw), o = -Math.sign(k.t5) * (.10 + Math.random() * .06), b = -.25 + Math.random() * .3; puff(p[0] + c * o + s * b, p[1] + .02, p[2] - s * o + c * b, c * o * 5 + s * .3 + (Math.random() - .5) * .3, .45 + Math.random() * .5, -s * o * 5 + c * .3 + (Math.random() - .5) * .3); }
    },
    skate(k, dt) {
      const T = E.T, D = 3.1, a = T - S.spin, sp = a >= 0 && a < D ? ss(0, .55, a) * ss(D, D - .55, a) : 0, turn = a >= 0 && a < D ? ss(.12, D - .12, a) * TAU * 3 : 0, v = 1.55 * (1 - .93 * sp); const s0 = S.skate; S.skate += v * dt; k.ph = (k.ph || 0) + v * dt / 1.02; if (Math.floor(s0 / LAP) !== Math.floor(S.skate / LAP) && a > 6) S.spin = T;
      const q = (S.skate / LAP) % 1; loop.getPointAt(q, w3); loop.getTangentAt(q, tg); loop.getTangentAt((q + .02) % 1, tg2); const yaw = Math.atan2(tg.x, tg.z), y2 = Math.atan2(tg2.x, tg2.z), lean = clamp(Math.atan2(Math.sin(y2 - yaw), Math.cos(y2 - yaw)) / (.02 * LAP) * .22, -.3, .3) * (1 - sp); k.root.position.set(w3.x, .049, w3.z); k.root.rotation.set(0, yaw + turn, 0); lit(k.light, w3.x, w3.z);
      let P = MV.skate(stand(), k.ph, { lean, spin: sp, t: T }); if (!sp && S.now === 'skate') P.head[1] = clamp(headTo(k) * .6, -.7, .7); k.set(MV.nod(P, T - k.sad)); eyes(k, dt, { mouth: sp * .5 });
    },
    snowman(dt) {
      const T = E.T, a = T - S.done.snowman, b = kids.build, g = kids.roll, hide = m => m.makeScale(1e-4, 1e-4, 1e-4); for (let i = 0; i < 9; i++) man.M[i].identity(); let P = stand(), O = stand();
      if (a > 50 || a < 0) for (const i of a < 0 || S.done.snowman < -50 ? [2, 3, 4, 5, 6, 7, 8] : []) hide(man.M[i]);
      if (S.done.snowman < -50) {
        const h = MV.build(P, T); b.set(MV.nod(P, T - b.sad)); scoop.root.visible = h.size > .02; scoop.root.position.copy(b.root.position); scoop.root.rotation.copy(b.root.rotation); scoop.M[0].compose(w3.set(...h.at), still, one).scale(w3.set(h.size, h.size, h.size)); const r = MV.round(O, T); g.set(MV.nod(O, T - g.sad)); head.root.visible = true; head.root.position.copy(g.root.position); head.root.rotation.copy(g.root.rotation); head.M[0].makeRotationX(r.roll).setPosition(...r.at); S.from = null;
      } else {
        scoop.root.visible = false; const t = clamp((a - .12) / .62); head.root.visible = t < 1; if (t >= 1) for (const [i, d, p, f] of [[8, .84, [0, 1.0, .15], [0, 0, .25]], [3, 1.06, [0, 1.0, .18], [0, 0, .5]], [4, 1.26, [0, 1.17, 0], [0, .7, 0]], [5, 1.48, [0, .86, .1], [0, 0, .4]], [6, 1.68, [-.2, .74, 0], [-.4, 0, 0]], [7, 1.80, [.2, .74, 0], [.4, 0, 0]]]) pop(man.M[i], (a - d) / .32, p, f); else for (const i of [2, 3, 4, 5, 6, 7, 8]) hide(man.M[i]);
        if (t < 1) { if (!S.from) S.from = V3(0, .535, .315).applyMatrix4(new Matrix4().compose(g.root.position, g.root.quaternion, one)); head.root.position.set(0, 0, 0); head.root.rotation.set(0, 0, 0); head.M[0].makeRotationX(t * 5).setPosition(lerp(S.from.x, 0, t), lerp(S.from.y, 1.015, t) + 1.1 * t * (1 - t), lerp(S.from.z, 0, t)); const w = ss(0, .5, t); for (const s of [0, 1]) { const q = s ? 1 : -1; O.hand[s] = { p: [q * .15, lerp(.55, .84, w), .27], dir: [-q * .1, lerp(.3, .8, w), .7], up: [-q * .7, .6, .1], pole: [q, -.6, -.2] }; } O.chest = [-.08 * w, 0, 0]; O.head = [-.18 * w, 0, 0]; }
        for (const [k, p, i] of [[b, P, 0], [g, t < 1 ? O : stand(), 1]]) { const y = Math.sin(T * 1.9 + i * 2); if (t >= 1 || !i) { p.hip[1] += .003 * y; p.chest = [.01 * y, 0, .02 * Math.sin(T * 1.1 + i)]; p.head = [-.06, (i ? .25 : -.25) * -1 + .1 * Math.sin(T * .7 + i), .04 * Math.sin(T * 1.3 + i)]; } k.set(MV.cheer(p, T - k.glad)); }
      } eyes(b, dt, { x: .5, smile: 1 }); eyes(g, dt, { x: -.5, y: -.2, smile: 1 });
    },
    gift(dt) {
      const T = E.T, k = kids.gift, a = T - S.done.gift; let P = stand(), up = 0, glow = 0;
      if (S.done.gift < -50) { const h = MV.unpack(P, T); P.head[1] += .24 * (1 - .6 * h.look); box.M[1].makeTranslation(0, h.lift, 0); glow = h.look; k.set(MV.nod(P, T - k.sad)); bear.root.visible = false; eyes(k, dt, { y: -.75, mouth: .25 * h.look, round: 1, brow: .5 * h.look }); }
      else {
        const t = clamp(a / .55), l = clamp((a - .28) / .85), e = ss(0, 1, t), hold = ss(.45, 1, l), y = Math.sin(T * 1.9), j = T - k.glad, hop = j >= 0 && j < 1.24 ? .085 * Math.abs(Math.sin(Math.PI * j / .62)) : 0, sw = .05 * Math.sin(T * 1.25);
        box.M[1].compose(w3.set(-.47 * e, lerp(.10, -.262, t * t) + .62 * Math.sin(Math.PI * Math.min(1, t * 1.02)) * (t < 1 ? 1 : 0), .36 * e), still.setFromEuler(eu.set(0, .5 * e, .0)), one); still.identity(); glow = Math.max(0, 1 - a * .5);
        // the bear flies out of the box, turns round once and lands in her arms
        bear.root.visible = a > .1; bear.root.position.set(sw * .4, lerp(.03, .352 + hop + .003 * y, ss(0, .8, l)) + .62 * Math.sin(Math.PI * l) * (l < 1 ? 1 : 0), lerp(0, -.185, ss(.3, 1, l))); bear.root.rotation.set(-.10 * hold, TAU * ss(0, .95, l), sw);
        P.hip[1] += .003 * y + hop; for (const f of P.foot) f.p[1] += hop; P.head = [.10 - .05 * hop * 10, .26, .09 * Math.sin(T * 1.25)]; P.chest = [.02 * y - .03, 0, sw]; for (const s of [0, 1]) { const g = s ? 1 : -1, w = ss(0, .5, l), m = (p, q) => p.map((x, i) => lerp(x, q[i], hold)); P.hand[s] = { p: m([g * .22, lerp(.46, .62, w), .24], [g * .150, .475, .205]), c: 1, dir: m([-g * .2, .75, .6], [-g * .72, .10, .68]), up: m([-g * .6, .3, .5], [-g * .1, .98, .05]), pole: [g, -.7, -.3] }; }
        k.set(P); eyes(k, dt, { x: .1, y: l < 1 ? -.1 : -.35, smile: 1, mouth: l < 1 ? .5 : 0, round: 1 - l });
      } boxGlow.uG.value = glow * .85;
    },
    sing(dt) { for (const [i, k] of [kids.singA, kids.singB].entries()) { let P = stand(); const s = MV.sing(P, E.T, i), a = E.T - k.glad; if (a >= 0 && a < 1.9) { P.hip[1] += .10 * Math.abs(Math.sin(Math.PI * a / .62)) * ss(1.9, 1.3, a) * (a < 1.24 ? 1 : 0); for (const f of P.foot) f.p[1] += P.hip[1] > .41 ? P.hip[1] - .405 : 0; } P.head[1] += (i ? -1 : 1) * .10; k.set(MV.nod(P, E.T - k.sad)); eyes(k, dt, { mouth: s.open, round: s.round, smile: 1 }); } }
  };
  const headTo = k => { const p = k.root.position, a = Math.atan2(cam.position.x - p.x, cam.position.z - p.z) - k.root.rotation.y, d = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(d) > 2.2 ? 0 : clamp(d, -1.1, 1.1); };

  // ---------- the mirror in the ice ----------
  const mirror = new PerspectiveCamera(), mt = new WebGLRenderTarget(8, 8, { minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: true, generateMipmaps: false }), bias = new Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), iceBall = new Sphere(V3(H.ice[0], 0, H.ice[1]), 3.7), plane = new Vector4(), qv = new Vector4(); u.tRef.value = mt.texture; let mk = 1, mn = 0;
  E.onQuality.push((q, lv) => { const [w, h] = E.size, s = [.5, .42, .34, 0][lv]; mk = lv; u.uRefK.value = s ? 1 : 0; if (s) mt.setSize(Math.round(Math.min(w * s * 1.4, 900)), Math.round(Math.min(h * s * 1.4, 900))); });
  function reflect() {
    if (!u.uRefK.value || !E.frustum.intersectsSphere(iceBall)) return; if (mk > 0 && mn++ % 2) return; const c = cam.position, d = cam.getWorldDirection(w3); mirror.position.set(c.x, -c.y, c.z); mirror.up.set(0, -1, 0); mirror.lookAt(c.x + d.x, -(c.y + d.y), c.z + d.z); mirror.near = cam.near; mirror.far = cam.far; mirror.projectionMatrix.copy(cam.projectionMatrix); mirror.updateMatrixWorld();
    // everything under the ice is cut off
    const m = mirror.matrixWorldInverse, n = V3(0, 1, 0).transformDirection(m), o = V3(0, .0, 0).applyMatrix4(m), pm = mirror.projectionMatrix.elements; plane.set(n.x, n.y, n.z, -n.dot(o)); qv.set((Math.sign(plane.x) + pm[8]) / pm[0], (Math.sign(plane.y) + pm[9]) / pm[5], -1, (1 + pm[10]) / pm[14]); plane.multiplyScalar(2 / plane.dot(qv)); pm[2] = plane.x; pm[6] = plane.y; pm[10] = plane.z + 1; pm[14] = plane.w; mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
    u.uRefM.value.copy(bias).multiply(mirror.projectionMatrix).multiply(m); const off = [set.parts.i[0], set.snow, set.spark, puffs, notes], was = off.map(o => o.visible), fur = Object.values(kids).map(k => k.root.children[2]), fw = fur.map(f => f.visible); off.forEach(o => { o.visible = false; }); fur.forEach(f => { f.visible = false; }); const z = u.uShK.value; U.uRaw.value = 1; R.setRenderTarget(mt); R.clear(); R.render(scene, mirror); R.setRenderTarget(null); U.uRaw.value = 0; off.forEach((o, i) => { o.visible = was[i]; }); fur.forEach((f, i) => { f.visible = fw[i]; });
  }

  // ---------- every frame ----------
  const WHO = { ski: ['ski'], skate: ['skate'], snowman: ['build', 'roll'], gift: ['gift'], sing: ['singA', 'singB'] }, mid = V3(); let shOf = 'ski', shK = 1, all = false;
  const seen = k => { k.root.getWorldPosition(k.ball.center); k.ball.center.y += .65; return !E.frustum || all || E.frustum.intersectsSphere(k.ball); };
  set.live = dt => {
    const T = E.T; for (const p in WHO) { const list = WHO[p].map(n => kids[n]), on = list.map(seen).some(Boolean) && (all || !(p === 'gift' && S.now === 'ski')); if (p === 'ski' || p === 'skate') DO[p](list[0], dt); else if (on) DO[p](dt); for (const k of list) { k.root.visible = on || p === 'ski' || p === 'skate'; k.u.uSway.value = Math.sin(T * 1.3 + k.root.position.x) * .12; k.u.uWind.value.set(0, p === 'ski' || p === 'skate' ? -.9 - .1 * Math.sin(T * 6) : -.05 * Math.sin(T * 1.7)); } }
    fireGlow.uG.value = .30 * U.uFire.value; notes.material.uniforms.uOn.value = T - Math.max(kids.singA.sad, 0) < 1 ? .2 : 1;
  };
  set.before = dt => {
    const want = S.now; if (shOf !== want) { shK -= dt * 3.2; if (shK <= 0) { shK = 0; shOf = want; } } else shK = Math.min(1, shK + dt * 3.2); const l = WHO[shOf].map(n => kids[n]); mid.set(0, 0, 0); for (const k of l) mid.add(k.ball.center); mid.multiplyScalar(1 / l.length); mid.y -= .15; u.uShK.value = shK;
    // soft dark spots under those who are in the picture
    const B = u.uCat.value; let i = 0; const spot = (o, r, x = 0, z = 0) => { if (i >= B.length) return; w3.set(x, 0, z).applyMatrix4(o.matrixWorld); B[i++].set(w3.x, w3.y, w3.z, r); }; if (E.flying) { const a = Object.values(kids).filter(k => k.root.visible && seen(k)).sort((p, q) => p.ball.center.distanceToSquared(cam.position) - q.ball.center.distanceToSquared(cam.position)); for (const k of a) spot(k.root, k.name === 'ski' ? .34 : .27); } else { for (const k of l) spot(k.root, k.name === 'ski' ? .34 : .27); if (shOf === 'snowman') spot(Q.snowman, .46); if (shOf === 'gift') spot(Q.gift, .42); } while (i < B.length) B[i++].w = 0;
    const A = u.uBody.value; if (shOf === 'sing') l.forEach((k, j) => A[j].set(k.ball.center.x, k.ball.center.y - .1, k.ball.center.z, .26)); else A[0].w = A[1].w = 0;
    if (E.taps) cast(casters, mid, pairs, 1.7, 5.5); else scene.updateMatrixWorld(true); reflect();
  };
  await step(1);
  return Object.assign(set, {
    views: VIEWS, S, kids, DO, steps() {}, setPose() {},
    /* who is looked at now; the skier starts in time */
    place(k, solved = {}) { S.now = k; for (const p of ['snowman', 'gift']) S.done[p] = solved[p] ? E.T - 40 : -99; if (k === 'ski') { S.hold = false; if (S.ski >= LEN || S.ski < .4) { S.ski = 1.0; S.skiW = 0; } } else if (k === 'gift') { S.hold = true; S.ski = LEN; } else S.hold = false; for (const n in kids) kids[n].glad = kids[n].sad = -99; },
    async travel(k, inset) { if (k === 'gift' && S.now !== 'ski') S.ski = LEN; S.now = k; S.hold = k === 'gift'; if (k === 'ski' && S.ski >= LEN) { S.skiW = 0; S.ski = 0; } await E.goto(VIEWS[k], 1.9, inset, { rise: .5 }); },
    wide() { S.hold = false; S.now = 'skate'; },
    async happy(first = true) { const T = E.T, w = WHO[S.now]; for (const n of w) kids[n].glad = S.now === 'snowman' && first ? T + 1.0 : S.now === 'gift' && first ? T + .75 : T; if (S.now === 'snowman' && S.done.snowman < -50) S.done.snowman = T; if (S.now === 'gift' && S.done.gift < -50) S.done.gift = T; if (S.now === 'skate' && T - S.spin > 3.2) S.spin = T + .15; const c = V3(); for (const n of w) c.add(kids[n].ball.center); c.multiplyScalar(1 / w.length); set.burst(c.x, c.y + .1, c.z); },
    async no() { for (const n of WHO[S.now]) kids[n].sad = E.T; }, clearHappy() { for (const n in kids) kids[n].glad = -99; },
    gaze(x, y) { const [W, HH] = E.size, c = kids[WHO[S.now][0]].ball.center.clone(); c.y += .2; const [cx, cy] = E.screen(c), m = Math.min(W, HH) * .45; S.look.x = clamp((x - cx) / m, -1, 1); S.look.y = clamp((cy - y) / m, -1, 1); S.look.on = E.T + 1.6; },
    showAll(v) { all = v; for (const n in kids) kids[n].root.visible = true; set.spark.visible = v; if (v) for (const t of [scoop, head, bear]) t.root.visible = true; }
  });
}
