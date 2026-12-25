/* Task 9: the porch of the party house. The boy, the girl and the cat show every rule: what one must do is done, what one mustn't do is stopped. */
import { Scene, Group, Mesh, Matrix4, Quaternion, Euler, Vector2, BufferGeometry, InstancedBufferGeometry, BufferAttribute, ShaderMaterial, Sphere } from 'three';
import * as SH from './shaders.js';
import { V3, lerp, clamp, pause } from './engine.js';
import { unpack } from './unpack.js';
import { makeKid, makeThing, palette, stand } from './kid.js';
import { sittingCat } from './cat.js';
import { LOOKS } from './looks.js';
import * as MV from './moves.js';
const { ss, mixP } = MV, { PI, sin, cos, abs, min, max, atan2, hypot } = Math;

export const RULES = ['lights', 'hat', 'gifts', 'choc', 'thanks'];
const VIEW = { c: [.06, .92, 0], w: 3.2, h: 2.05, yaw: 0, pitch: 8, more: .1 }, VIEWS = { wide: { c: [0, 1.75, -.4], w: 8.6, h: 5.0, yaw: -7, pitch: 9, more: .5 }, flat: { c: [.06, 1.10, 0], w: 6.6, h: 4.48, yaw: 0, pitch: 8, more: .1 } };
for (const k of RULES) VIEWS[k] = VIEW;
/* where they stand: [x, z, turned to]; the big present and the cat stay where they are */
const GIFT = [1.13, .16], TURN = 1.02, SPOT = { lights: [[-.65, -.14, -1.05], [.46, 0, -.55]], hat: [[-.42, .04, .14], [.46, 0, -.62]], gifts: [[-.44, .02, .72], [GIFT[0] - .33 * sin(TURN), GIFT[1] - .33 * cos(TURN), TURN]], choc: [[-.36, .10, -.86], [.44, 0, -.50]], thanks: [[-.40, .02, 1.16], [.40, .02, -1.16]] };
const CAT = [-1.0, .66, .70], NAPE = V3(0, 1.10, 0);

export async function createPorch(E, step) {
  const { U } = E, set = await E.place('porch', { live: 4, snow: 520, uniforms: { uRim: { value: V3(.10, .15, .30) }, uLen: { value: .034 } } }, p => step(p * .62)), { u, scene, H } = set, { pack, geos } = E.figures(), box = unpack(E.A.bytes('party')), own = {}, net = E.lightNet(H.grid), TOUCH = V3(...H.touch);
  u.uShR.value = .011; u.uCatK.value = .52; const cast = E.shadowMap(u, 1024, 19), casters = new Scene(), pairs = [], zero = { value: 0 }; await step(.68); await pause();
  const lampOf = () => ({ uR: { value: Array.from({ length: 6 }, () => V3()) }, uFB: { value: Array.from({ length: 6 }, () => new Vector2()) }, uKeyV: { value: 1 }, uDim: zero });
  function lit(l, x, z, h = .75, g = 1.1) { const L = net(x, h, z); for (let i = 0; i < 6; i++) { l.uR.value[i].set(L.r[i * 3] * g, L.r[i * 3 + 1] * g, L.r[i * 3 + 2] * g); l.uFB.value[i].set(L.f[i], L.b[i]); } l.uKeyV.value = L.k; }
  const enter = (o, into = scene) => { into.add(o.root); for (const c of o.casters) { casters.add(c[0]); pairs.push(c); } E.mats.push(...o.mats); return o; };

  // ---------- the children ----------
  const kids = [];
  for (const [i, [kind, look]] of [['boy', 'roll'], ['girl', 'guest']].entries()) {
    const l = lampOf(), k = makeKid(pack, geos, kind, palette(LOOKS[look]), u, l, E.taps), [x, z, yaw] = SPOT.lights[i]; if (i) enter(k); Object.assign(k, { light: l, i, kind, glad: -99, sad: -99, ball: new Sphere(V3(x, .65, z), 1), x, z, yaw, path: 0, go: 0, ha: 0, hu: 0 }); kids.push(k); await step(.72 + .05 * i); await pause();
  }
  const [boy, girl] = kids;
  /* the boy's hat comes off: the same triangles, but with bones of their own */
  const HM = Array.from({ length: 15 }, () => new Matrix4()), hat = [], hatGroup = new Group();
  {
    const [body, base, fur] = boy.root.children, g = body.geometry, C = g.getAttribute('aC').array, I = g.getAttribute('aI').array, ix = g.index.array, on = [], off = [], share = (n, from) => { for (const a in from.attributes) n.setAttribute(a, from.attributes[a]); n.boundingSphere = from.boundingSphere; return n; };
    for (let t = 0; t < ix.length; t += 3) { const v = ix[t] * 4; ((C[v] === 7 || C[v] === 8) && I[v] === 14 ? on : off).push(ix[t], ix[t + 1], ix[t + 2]); }
    const cut = a => { const n = share(new BufferGeometry(), g); n.setIndex(new BufferAttribute(new Uint32Array(a), 1)); return n; }, mat = m => new ShaderMaterial({ vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, uniforms: { ...m.uniforms, uB: { value: HM } }, defines: { ...m.defines } });
    body.geometry = cut(off); boy.casters[0][0].geometry = body.geometry; const h = new Mesh(cut(on), mat(body.material)), s = new Mesh(h.geometry, new ShaderMaterial({ vertexShader: SH.kidVS, fragmentShader: SH.depthFS, uniforms: h.material.uniforms, colorWrite: false })); s.matrixAutoUpdate = s.frustumCulled = false; boy.casters.push([s, h]); hatGroup.add(h); boy.mats.push(h.material); h.frustumCulled = false;
    for (const m of [base, fur]) { boy.mats.splice(boy.mats.indexOf(m.material), 1); m.material = mat(m.material); boy.mats.push(m.material); hatGroup.add(m); m.frustumCulled = false; } boy.root.add(hatGroup); enter(boy);
  }
  const thing = (n, look, l, into) => { const t = enter(makeThing(box, own, n, look, u, l, E.taps), into); t.root.frustumCulled = false; return t; }, hair = thing('hair', palette(LOOKS.roll), boy.light, boy.root), P9 = palette(LOOKS.party), lamp = lampOf(), choco = thing('choco', P9, boy.light), small = thing('pack', P9, lamp), bubble = thing('bubble', P9, lampOf()); await step(.86); await pause();
  const bigL = lampOf(), big = makeThing(pack, geos, 'gift', palette(LOOKS.box), u, bigL, E.taps); enter(big); big.root.position.set(GIFT[0], 0, GIFT[1]); big.root.rotation.y = TURN; lit(bigL, ...GIFT, .3); lit(lamp, 0, .1, .7);
  const cat = sittingCat(E, u); enter(cat); cat.root.position.set(CAT[0], 0, CAT[1]); cat.root.rotation.y = .3; cat.root.scale.setScalar(CAT[2]); { const L = net(CAT[0], .3, CAT[1]); cat.light(L); } await step(.95); await pause();
  E.onQuality.push(q => { for (const k of kids) k.fur.instanceCount = max(3, q.sh - 1); U.uShells.value = q.sh; });

  // ---------- where everything is ----------
  const S = { key: 'lights', on: false, at: -99, t0: -99, hat: false, look: { x: 0, y: 0, on: 0 } }, q = new Quaternion(), e = new Euler(), v = V3(), w = V3(), t0 = new Matrix4(), t1 = new Matrix4(), one = V3(1, 1, 1); let say = () => {}, pops = [], all = false;
  const local = (k, x, y, z) => { const a = k.root.rotation.y, p = k.root.position, dx = x - p.x, dz = z - p.z; return [dx * cos(a) - dz * sin(a), y - p.y, dx * sin(a) + dz * cos(a)]; }, world = (k, x, y, z) => { const a = k.root.rotation.y, p = k.root.position; return [p.x + x * cos(a) + z * sin(a), p.y + y, p.z - x * sin(a) + z * cos(a)]; };
  const turnTo = (a, b) => a + atan2(sin(b - a), cos(b - a)), since = () => S.on ? S.at < -50 ? 99 : E.T - S.at : -1, both = (P, f) => { for (const s of [0, 1]) P.hand[s] = { ...P.hand[s], ...f(s ? 1 : -1, s) }; };
  const behind = P => { both(P, g => ({ p: [g * .13, .425, -.185], c: 1, dir: [-g * .8, -.35, -.25], up: [0, .4, -1], pole: [g, .1, -.5] })); return P; };
  /* the children go to their new places with small steps */
  function move(k, dt) {
    const [x, z, yaw] = SPOT[S.key][k.i], f = 1 - Math.exp(-dt * 5.5), dx = (x - k.x) * f, dz = (z - k.z) * f, y1 = turnTo(k.yaw, yaw), dy = (y1 - k.yaw) * f; k.x += dx; k.z += dz; k.yaw += dy; const d = hypot(dx, dz) + abs(dy) * .16; k.path += d; k.go += (min(1, d / max(dt, .001) * 2.4) - k.go) * min(1, dt * 14); k.root.position.set(k.x, 0, k.z); k.root.rotation.y = k.yaw; k.ball.center.set(k.x, .65, k.z); lit(k.light, k.x, k.z);
  }
  const put = (k, key) => { [k.x, k.z, k.yaw] = SPOT[key][k.i]; k.go = 0; k.root.position.set(k.x, 0, k.z); k.root.rotation.y = k.yaw; lit(k.light, k.x, k.z); };

  // ---------- what the boy does ----------
  function doBoy(P, T, a) {
    const n = T - S.t0, near = ss(.25, .9, n), F = { x: 0, y: 0, smile: 1, mouth: 0, brow: 0, close: 0 };
    if (S.key === 'lights') {
      const r = near * (a < 0 ? 1 : 1 - ss(.05, .42, a)), h = .5 + .5 * sin(T * 2.1), to = local(boy, TOUCH.x, TOUCH.y, TOUCH.z), l = hypot(to[0], to[2]), s = (l - .075 - .07 * (1 - h)) / l, tip = [to[0] * s, to[1] - .015 + .02 * h, to[2] * s], Q = stand(); Q.hip = [.02, .40, .035 + .02 * h, .10 + .03 * h, 0, -.04]; Q.chest = [.06, -.28, -.04]; Q.head = [-.04, .22, .06 + .03 * h]; Q.hand[1] = { p: tip, dir: [to[0], .10, to[2]], up: [0, 1, .2], pole: [.6, -1, -.3], far: 1.2 }; Q.foot[0] = { p: [-.10, .085 + .02 * h, -.05], tilt: .25 + .15 * h };
      const B = behind(stand()); P = mixP(mixP(P, B, ss(.25, .7, a)), Q, r); F.round = .7 * r; F.mouth = .35 * r; F.brow = .5 * r; F.x = -.5 * r; F.y = .1; if (a > .5) { P.head[1] += sin(min(1, (a - .5) / .9) * PI * 4) * .16 * ss(1.5, 1.1, a); F.x = .2; }
    } else if (S.key === 'hat' && a < .75) {
      const c = near, r = sin(T * 7.5), sh = sin(T * 31) * .006 * (sin(T * 1.7) > -.2 ? 1 : 0); P.hip = [sh, .392, 0, .05, 0, sh * 2]; P.chest = [.10, 0, 0]; both(P, (g, s) => ({ p: [-g * .055 + .012 * r * g, .515 + .035 * s + .022 * r * g, .205 + .03 * s], c: 1, dir: [-g * .95, .25, .12], up: [0, .5, 1], pole: [g * .8, -.8, .1] })); P = mixP(stand(), P, c); const up = a >= 0 ? ss(0, .3, a) : 0; P.head = [.06 - .34 * up, .05 * sin(T * .9), .05 * sin(T * 1.3)]; F.smile = -.1 + up; F.brow = -.35 + 1.1 * up; F.y = .8 * up; F.mouth = .3 * up;
    } else if (S.key === 'choc') {
      const r = near * (a < 0 ? 1 : 1 - ss(.10, .55, a)), h = .5 + .5 * sin(T * 1.8), t = local(boy, CAT[0] + .30 + .03 * h, .40, CAT[1] - .02), Q = stand(); Q.hip = [.03, .405 - .13, -.02, .30, .04, -.03]; Q.chest = [.20, .10, 0]; Q.head = [-.12, .05, -.06]; Q.hand[1] = { p: t, dir: [t[0], -.1, t[2]], up: [-.4, 1, 0], pole: [1, -.4, -.2], far: 1.14 }; Q.hand[0] = { p: [-.17, .34, .21], dir: [.2, -.7, .7], up: [-1, .2, 0], pole: [-1, 0, -.3] }; Q.foot = [{ p: [-.10, .085, .07], pole: [-.3, 0, 1] }, { p: [.10, .10, -.10], tilt: .35, pole: [.3, 0, 1] }];
      P = mixP(mixP(P, behind(stand()), ss(.25, .8, a)), Q, r); F.y = -.5 * r; F.x = .35 * r; F.mouth = .15 * r; S.bar = near * (a < 0 ? 1 : ss(.95, .6, a));
    } else if (S.key === 'thanks') {
      const g = a < 0 ? 0 : ss(.45, .85, a), r = near * (1 - g), c = S.pc = [0, .60 + .012 * sin(T * 2), .31 + .03 * near]; const Q = stand(); Q.hip = [0, .40, .02, .07, 0, 0]; Q.chest = [.05, 0, 0]; Q.head = [-.05, 0, .06]; both(Q, k => ({ p: [k * .115, c[1] - .03, c[2]], dir: [-k * .2, .15, .95], up: [-k * .9, .4, 0], pole: [k, -.6, -.4], far: 1.12 })); P = mixP(P, Q, r); F.y = .05;
    }
    return [P, F];
  }
  // ---------- what the girl does ----------
  function doGirl(P, T, a) {
    const n = T - S.t0, near = ss(.35, 1.0, n), F = { x: 0, y: 0, smile: 1, mouth: 0, brow: 0, close: 0 }; S.lid = 0;
    if (S.key === 'gifts') {
      const r = near * (a < 0 ? 1 : 1 - ss(.35, .8, a)), Q = stand(), h = MV.unpack(Q, max(0, n - .5) * .9), shut = a < 0 ? 1 : 1 - ss(.0, .35, a); for (const s of [0, 1]) Q.hand[s].p[1] -= h.lift * (1 - shut); S.lid = h.lift * shut * near; S.glow = h.look * shut * near; P = mixP(mixP(P, behind(stand()), ss(.5, 1.0, a)), Q, r); F.y = -.7 * r; F.mouth = .3 * h.look * r; F.round = r; F.brow = .5 * h.look * r;
    } else if (S.key === 'thanks') {
      const g = a < 0 ? 0 : ss(.35, .8, a), out = near * .75, c = [0, .575, .285], bow = a < 0 ? 0 : ss(1.15, 1.5, a) * ss(2.7, 2.2, a), talk = a > 1.2 && a < 2.4 ? max(0, sin((a - 1.2) * 13)) : 0, Q = stand(); Q.chest = [.03, 0, 0]; both(Q, k => ({ p: [k * lerp(.15, .115, g), c[1] - .03 + .02 * g, lerp(.33, c[2], g)], dir: [-k * .15, .25, .95], up: [-k * .9, .4, 0], pole: [k, -.6, -.4], far: 1.12 })); P = mixP(P, Q, max(out, g)); P.chest[0] += .26 * bow; P.head[0] += .16 * bow; P.hip[3] += .06 * bow; F.mouth = max(.25 * near * (1 - g), .8 * talk); F.brow = .5 * g; F.round = .4 * (1 - g) * near;
    } else if (S.key === 'choc' && a < .4 && a > -2) { P.head[1] += sin(T * 5.2) * .14 * ss(.2, .5, sin(T * .9)); F.smile = -.05; F.brow = -.3; both(P, g => ({ p: [g * .15, .60, .20], c: 1, dir: [-g * .5, .85, .2], up: [0, .1, 1], pole: [g, -.7, -.2] })); }
    return [P, F];
  }
  const p1 = V3(), HEADS = { lights: [[TOUCH.x, TOUCH.y + .1, TOUCH.z], [-.8, .9, .1]], hat: [[0, 1.0, 3], [-.4, 1.1, .1]], gifts: [[.9, .7, .3], [GIFT[0], .3, GIFT[1]]], choc: [[CAT[0], .45, CAT[1]], [-.2, .5, .5]], thanks: [[.36, .9, 0], [-.36, .9, 0]] };
  function child(k, dt) {
    move(k, dt); const T = E.T, a = since(), y = sin(T * 1.9 + k.i * 2), go = (p, b, s) => p + (b - p) * min(1, dt * s), L = S.look.on > T, after = a > 1.3, to = L ? p1.set(S.look.x * 3, 1.0 + S.look.y * 1.5, 2.6) : after && S.key !== 'thanks' ? p1.set(0, 1.05, 3) : p1.set(...HEADS[S.key][k.i]), b = atan2(to.x - k.x, to.z - k.z) - k.yaw, A = atan2(sin(b), cos(b)), up = atan2(to.y - .92, hypot(to.x - k.x, to.z - k.z)), glad = T - k.glad, J = glad >= 0 && glad < 1.9;
    k.ha = go(k.ha, J ? 0 : clamp(A, -.85, .85), 5); k.hu = go(k.hu, J ? 0 : clamp(up, -.5, .45), 5); let P = stand(); P.hip = [.010 * sin(T * .8 + k.i), .401 + .003 * y, 0, 0, .10 * k.ha, .015 * sin(T * .8 + k.i)]; P.chest = [.012 * y - .02 - .08 * k.hu, .18 * k.ha, 0]; P.head = [0, 0, .04 * sin(T * .9 + k.i * 1.7)];
    let F; [P, F] = (k.i ? doGirl : doBoy)(P, T, a); P.head[0] -= k.hu * .75; P.head[1] += .55 * k.ha; if (k.go > .02) for (const s of [0, 1]) { const m = max(0, sin(k.path * 26 + s * PI)) * k.go; P.foot[s] = { ...P.foot[s], p: [P.foot[s].p[0], P.foot[s].p[1] + .045 * m, P.foot[s].p[2]] }; P.hip[1] -= .004 * m; }
    k.set(MV.nod(MV.cheer(P, glad), T - k.sad)); const no = T - k.sad; MV.face(k, T, dt, { ...F, glad: J || F.glad ? 1 : 0, sad: no >= 0 && no < 1.1 ? 1 : 0, x: L ? S.look.x * .8 : clamp(F.x + A * .4, -1, 1), y: L ? S.look.y * .8 : F.y || clamp(up, -.4, .4) }); k.u.uSway.value = sin(T * 1.3 + k.i) * .08 + .1 * k.go; k.u.uWind.value.set(0, 0);
  }
  const about = (m, p, s, rx = 0, ry = 0, rz = 0, d = [0, 0, 0]) => m.compose(v.set(p.x + d[0], p.y + d[1], p.z + d[2]), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), w.set(s, s, s)).multiply(t0.makeTranslation(-p.x, -p.y, -p.z));
  const grow = (x, k = 1.7) => { const t = clamp(x); return t <= 0 ? 0 : 1 + (k + 1) * (t - 1) ** 3 + k * (t - 1) ** 2; }, seen = (o, s) => { o.root.visible = all || s > .02; o.root.scale.setScalar(max(s, .02)); };
  /* the hat, the bar of chocolate, the present and the bubble go with the children */
  function things(T, dt) {
    const a = since(), M = boy.bones.M, fall = S.key === 'hat' && a >= 0 && a < 1.5, wears = S.hat && !(S.key === 'hat' && a < 0); for (let i = 0; i < 15; i++) HM[i].copy(M[i]);
    hatGroup.visible = all || wears || fall; if (fall) { const t = clamp(a / .55), d = 1.15 * (1 - t * t), b = a > .55 ? Math.exp(-(a - .55) * 9) * sin((a - .55) * 26) * .035 : 0; HM[14].copy(M[14]).multiply(about(t1, NAPE, a < .12 ? .4 + 5 * a : 1 + b, 0, (1 - t) * 1.4, (1 - t) * .5 * cos(a * 9), [.10 * (1 - t) * sin(a * 8), d + max(0, b), 0])); }
    hair.root.visible = all || (fall ? a < .50 : !wears); hair.M[0].copy(M[14]);
    const bar = S.key === 'choc' ? S.bar || 0 : 0; seen(choco, bar * 1.35); if (bar > .02) { boy.root.updateMatrixWorld(true); t1.multiplyMatrices(boy.root.matrixWorld, M[7]); v.set(.458, .485, .012).applyMatrix4(t1); choco.root.position.copy(v); e.setFromRotationMatrix(t0.extractRotation(t1)); const c = p1.set(CAT[0] - v.x, 0, CAT[1] - v.z).normalize(); choco.root.quaternion.setFromUnitVectors(w.set(0, 1, 0), p1.set(c.x * .8, .62, c.z * .8).normalize()); if (a > .3) choco.root.quaternion.setFromEuler(e.set(0, boy.yaw, 0)); }
    const near = ss(.25, .9, T - S.t0), g = S.key === 'thanks' ? a < 0 ? 0 : ss(.35, .85, a) : 0, sz = S.key === 'thanks' ? grow((T - S.t0 - .2) / .5) : 0; seen(small, sz); if (sz > .02) { const c = S.pc || [0, .6, .33], A = world(boy, c[0], c[1] - .005, c[2] + .03), B = world(girl, 0, .575, .305); small.root.position.set(lerp(A[0], B[0], g), lerp(A[1], B[1], g) + .06 * sin(PI * g), lerp(A[2], B[2], g)); small.root.rotation.set(0, lerp(.35, -.35, g), .05 * sin(T * 2)); }
    const o = S.key === 'thanks' && a >= 0 ? grow((a - 1.05) / .45, 2) : 0; seen(bubble, o); if (o > .02) { bubble.root.position.set(.60, 1.24 + .008 * sin(T * 1.6), .16); bubble.root.rotation.set(-.06, 0, .015 * sin(T * 1.3)); }
    big.M[0].identity(); big.M[1].makeTranslation(0, S.lid || 0, 0);
  }
  function meow(T, dt) {
    const a = since(), n = T - S.no, g = T - S.catGlad, L = S.look.on > T, c = S.key === 'choc' && a < .5, want = c ? ss(.4, 1, T - S.t0) : 0, J = g >= 0 && g < 1.24, to = L ? S.look.x * .5 : c ? .55 * want : { lights: .1, hat: .35, gifts: .5, thanks: .4, choc: 0 }[S.key] * (a > 1.3 ? .2 : 1);
    cat.live(T, dt, { ry: to, rx: L ? -S.look.y * .2 : S.key === 'thanks' && a < 1.3 ? -.22 : c ? .04 * sin(T * 4) * want : -.05, x: L ? S.look.x : clamp(to, -1, 1) * .8, y: L ? S.look.y : .2, glad: g >= 0 && g < 2 ? 1 : 0, half: n >= 0 && n < .95 ? 1 : 0, hop: J ? abs(sin(PI * g / .62)) : 0, tilt: c ? .10 * want : 0, shake: n >= 0 && n < .95 ? sin(n / .95 * PI * 5) * .30 * (1 - n / .95) : 0 });
  }
  const mid = V3(.1, .7, .1); S.no = S.catGlad = -99;
  set.live = dt => { const T = E.T; for (const p of pops) if (T > p[0] && !p[2]) { p[2] = 1; p[1](); } pops = pops.filter(p => !p[2]); for (const k of kids) { k.root.visible = all || !E.frustum || E.frustum.intersectsSphere(k.ball); child(k, dt); } things(T, dt); meow(T, dt); };
  set.before = () => { const c = u.uCat.value; kids.forEach((k, i) => c[i].set(k.x, 0, k.z, .27)); c[2].set(CAT[0], 0, CAT[1], .30); c[3].set(GIFT[0], 0, GIFT[1], .34); if (E.taps) cast(casters, mid, pairs, 2.4, 4); else scene.updateMatrixWorld(true); };
  /* he wears the hat as soon as that rule is ready, and in all the rules after it */
  function now(key, done, fresh) { const k = RULES.includes(key) ? key : S.key; if (k !== S.key || fresh) S.t0 = E.T; S.key = k; S.on = !!done?.[k]; S.at = -99; S.hat = S.on && k === 'hat' || !!done?.hat || RULES.indexOf(k) > 1; for (const c of kids) c.glad = c.sad = -99; S.no = S.catGlad = -99; pops = []; S.bar = 0; }
  now('lights', {}, true); for (const k of kids) put(k, 'lights'); set.live(0); await step(1);
  return Object.assign(set, {
    views: VIEWS, S, kids, cat, steps(f) { say = f; }, force() {}, boxes: () => [],
    /* done = which rules are ready: a ready one shows how it ended */
    place(key, done) { now(key, done, true); S.t0 = E.T - 9; for (const k of kids) put(k, S.key); },
    async travel(key, inset, done) { now(key, done); await E.goto(VIEW, 1.1, inset); }, wide() {},
    async happy(fresh) {
      const T = E.T, k = S.key, cheer = (a, b = a, c = a) => { boy.glad = T + a; girl.glad = T + b; S.catGlad = T + c; }, burst = (t, x, y, z, s = .6) => pops.push([T + t, () => { set.burst(x, y, z, s); say(1); }]); if (!fresh || S.on) { if (k === 'thanks') { S.on = true; S.at = T - .9; S.catGlad = T + .2; } else cheer(0, .1, .2); return; }
      S.on = true; S.at = T; if (k === 'hat') { S.hat = true; say(9); burst(.55, boy.x, 1.3, boy.z + .2, .75); cheer(.95, 1.05, 1.0); } else if (k === 'lights') { burst(.35, TOUCH.x, TOUCH.y, TOUCH.z + .1, .55); cheer(1.35, 1.2, 1.3); } else if (k === 'gifts') { pops.push([T + .36, () => say(1)]); burst(1.0, GIFT[0], .5, GIFT[1] + .1, .55); cheer(1.25, 1.35, 1.2); } else if (k === 'choc') { burst(.9, CAT[0], .55, CAT[1], .6); cheer(1.35, 1.25, 1.1); } else { say(9); burst(1.15, .95, 1.55, .25, .75); S.catGlad = T + 1.5; }
    },
    async no() { for (const k of kids) k.sad = E.T; S.no = E.T; }, clearHappy() { for (const k of kids) k.glad = -99; S.catGlad = -99; },
    gaze(x, y) { const [W, h] = E.size, [cx, cy] = E.screen(v.set(0, .95, .3)), m = min(W, h) * .45; S.look.x = clamp((x - cx) / m, -1, 1); S.look.y = clamp((cy - y) / m, -1, 1); S.look.on = E.T + 1.6; },
    showAll(x) { all = x; for (const k of kids) k.root.visible = true; set.spark.visible = x; if (x) things(E.T, 0); }
  });
}
