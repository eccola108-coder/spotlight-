/* Task 8: the yard of the snowmen. Bob changes before our eyes (taller, bigger, happier, smaller, funnier), Tim stays as he is and looks at him. */
import { Scene, Matrix4, Quaternion, Euler, Vector2 } from 'three';
import { V3, lerp, clamp, pause } from './engine.js';
import { unpack } from './unpack.js';
import { makeThing, palette } from './kid.js';
import { LOOKS } from './looks.js';
import * as MV from './moves.js';
const { ss } = MV, { PI, sin, cos, abs, min, max, exp } = Math;

export const WAYS = ['taller', 'bigger', 'happier', 'smaller', 'funnier'];
/* the joints of a snowman, the same numbers as in models/snowmen.py */
const NECK = V3(0, .875, 0), HEAD = V3(0, 1.04, 0), HAT = V3(0, 1.15, 0), NOSE = V3(0, 1.004, .21), SHO = [V3(-.212, .772, .03), V3(.212, .772, .03)], EYES = V3(0, 1.058, .21), BROW = V3(0, 1.122, .21), MOUTH = V3(0, .965, .215), SEAT = V3(0, .53, 0), LIFT = .487, BALL = 1.2, BASE = 1.18;
/* what every word means: tall = the extra ball, size, glad = laughs and jumps, fun = glasses and silly hat, sad = Tim */
const NONE = { tall: 0, size: 1, glad: 0, fun: 0, sad: 0 }, HOW = { taller: { tall: 1 }, bigger: { size: 1.36 }, happier: { glad: 1, sad: 1 }, smaller: { size: .58 }, funnier: { fun: 1 } };
const VIEW = { c: [.04, 1.20, 0], w: 4.15, h: 2.72, yaw: 0, pitch: 8, more: .1 }, VIEWS = { wide: { c: [0, 1.7, .4], w: 8.6, h: 5.0, yaw: -8, pitch: 9, more: .5 }, flat: { c: [.04, 1.24, 0], w: 8.2, h: 5.57, yaw: 0, pitch: 8, more: .1 } };
for (const k of WAYS) VIEWS[k] = VIEW;

export async function createYard(E, step) {
  const { U } = E, set = await E.place('yard', { live: 2, snow: 620, uniforms: { uRim: { value: V3(.10, .15, .30) }, uLen: { value: .03 } } }, p => step(p * .7)), { u, scene, H } = set, pack = unpack(E.A.bytes('snowmen')), geos = {}, net = E.lightNet(H.grid);
  u.uShR.value = .012; u.uCatK.value = .55; const cast = E.shadowMap(u, 1024, 19), casters = new Scene(), pairs = []; await step(.76); await pause();
  const q = new Quaternion(), e = new Euler(), one = V3(1, 1, 1), t0 = new Matrix4(), v = V3(), sc = V3();
  /* out = parent, then turned and scaled about the point p, moved by up */
  const joint = (out, parent, p, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, up = 0, dx = 0) => { q.setFromEuler(e.set(rx, ry, rz, 'YXZ')); out.compose(v.set(p.x + dx, p.y + up, p.z), q, sc.set(sx, sy, sx)).multiply(t0.makeTranslation(-p.x, -p.y, -p.z)); return parent ? out.premultiply(parent) : out; };
  const tiny = x => max(1e-4, x), men = [];
  for (const [i, n] of ['bob', 'tim'].entries()) {
    const at = H[n], l = { uR: { value: Array.from({ length: 6 }, () => V3()) }, uFB: { value: Array.from({ length: 6 }, () => new Vector2()) }, uKeyV: { value: 1 }, uDim: { value: 0 } }, L = net(at[0], .95, at[2] + .1);
    for (let j = 0; j < 6; j++) { l.uR.value[j].set(L.r[j * 3], L.r[j * 3 + 1], L.r[j * 3 + 2]); l.uFB.value[j].set(L.f[j], L.b[j]); } l.uKeyV.value = L.k;
    const m = makeThing(pack, geos, n, palette(LOOKS[n]), u, l, E.taps); m.root.frustumCulled = false; m.root.position.set(...at); m.root.scale.setScalar(BASE); scene.add(m.root); for (const c of m.casters) { casters.add(c[0]); pairs.push(c); } E.mats.push(...m.mats);
    men.push(Object.assign(m, { i, n, light: l, R: new Matrix4(), now: { ...NONE }, vel: { ...NONE, size: 0 }, goal: { ...NONE }, glad: -99, sadAt: -99, blink: 2 + i, shut: -9, ex: 0, ey: 0, ry: 0, rx: 0, hop: 0 })); await step(.84 + .06 * i); await pause();
  }
  const [bob, tim] = men, S = { key: WAYS[0], on: false, look: { x: 0, y: 0, on: 0 }, at: -99 }; let say = () => {}, pop = null, all = false;

  // ---------- one frame of one snowman ----------
  function man(m, dt) {
    const T = E.T + m.i * 1.7, N = m.now, M = m.M, go = (a, b, s) => a + (b - a) * min(1, dt * s);
    for (const k in N) { let left = min(dt, .1); while (left > 1e-5) { const h = min(left, 1 / 90); left -= h; m.vel[k] += ((m.goal[k] - N[k]) * 95 - m.vel[k] * (k === 'size' || k === 'tall' ? 9.5 : 15)) * h; N[k] += m.vel[k] * h; } }      // a soft spring: it swings a little over its goal
    const a = E.T - m.glad, no = E.T - m.sadAt, joy = a >= 0 && a < 1.9 ? ss(0, .15, a) * ss(1.9, 1.5, a) : 0, laugh = clamp(N.glad), fun = clamp(N.fun), sad = clamp(N.sad), tall = max(0, N.tall), c = (E.T * .62) % 1;
    const j = joy ? abs(sin(PI * a / .62)) : 0, jump = .10 * j * joy + laugh * (1 - joy) * .11 * (c < .5 ? sin(PI * c / .5) : 0), land = max(joy ? max(0, cos(2 * PI * a / .62)) ** 6 * joy : 0, laugh * (1 - joy) * (c > .5 && c < .72 ? sin(PI * (c - .5) / .22) : 0)), breathe = .008 * sin(T * 1.7), w = fun * sin(E.T * 3.4);
    joint(m.R, null, V3(), 0, m.ry * .25, .03 * w, N.size * (1 + .05 * land), N.size * (1 - .07 * land + breathe * .5), jump);
    joint(M[0], m.R, V3(), 0, 0, 0, 1 - breathe * .5, 1); joint(M[8], m.R, SEAT, 0, 0, -.05 * w, tiny(BALL * clamp(tall, 0, 1.12)), tiny(BALL * clamp(tall, 0, 1.12)));
    const up = LIFT * tall, side = .035 * w, L = S.look.on > E.T, o = men[1 - m.i], toO = m.i ? -1 : 1;
    joint(M[1], m.R, SEAT, .01 * sin(T * .9), 0, .012 * sin(T * .8) + .07 * w, 1 + breathe, 1 + breathe, up, side);
    /* each looks at the other from time to time; when Bob has changed, Tim looks at him, up or down */
    const seen = (T % 6.4) > 4.2 || S.on || E.T - S.at < 2, gy = L ? S.look.x * .5 : seen && !joy ? toO * (m.i ? .55 : .28) : 0, gx = L ? -S.look.y * .3 : seen && m.i ? clamp(-(o.now.size * (1.04 + LIFT * o.now.tall) - 1.04) * .42, -.32, .28) : seen && !m.i ? clamp((N.size * (1.04 + LIFT * N.tall) - 1.04) * .3, -.2, .25) : 0;
    m.ry = go(m.ry, gy, 4); m.rx = go(m.rx, gx, 4); const shake = no >= 0 && no < .95 ? sin(no / .95 * PI * 5) * .34 * (1 - no / .95) : 0;
    joint(M[2], m.R, NECK, m.rx - .10 * joy + .10 * sad, m.ry + shake, .03 * sin(T * .75) + .10 * joy * sin(a * 10) - .13 * w + .06 * laugh * sin(E.T * 3.9), 1, 1, up + .012 * breathe, side * 1.3);
    joint(M[5], m.R, NECK, m.rx * .3, m.ry * .35, .03 * w, 1, 1, up, side * 1.15);
    const h = M[2], big = max(laugh, fun, joy > .3 ? joy : 0), open = m.i ? 0 : clamp(big), flat = clamp(sad); joint(M[3], h, NOSE, 0, 0, 0, tiny(1 - fun), tiny(1 - fun)); joint(M[4], h, HAT, 0, 0, 0, tiny(1 - fun), tiny(1 - fun)); if (M[14]) joint(M[14], h, HEAD, 0, 0, .04 * w, tiny(fun), tiny(fun));
    joint(M[9], h, MOUTH, 0, 0, 0, tiny((1 - open) * (1 - flat) * (1 + .22 * (m.i ? joy : 0))), tiny((1 - open) * (1 - flat))); joint(M[10], h, MOUTH, 0, 0, 0, tiny(flat), tiny(flat)); joint(M[11], h, MOUTH, 0, 0, 0, tiny(open), tiny(open * (1 + .10 * sin(E.T * 9) * big)));
    if (E.T > m.blink) { m.shut = E.T; m.blink = E.T + 2.2 + Math.random() * 3; } const b = (E.T - m.shut) / .2, lid = max(b > 0 && b < 1 ? sin(PI * b) ** .6 : 0, .25 * sad); m.ex = go(m.ex, L ? S.look.x : clamp(gy * 1.6, -1, 1), 7);
    joint(M[12], h, EYES, 0, 0, 0, 1 + .10 * joy, max(.14, 1 - lid), 0, .012 * m.ex); joint(M[13], h, BROW, 0, 0, 0, 1, 1, .011 * max(joy, laugh, fun * (1 + sin(E.T * 6)) * .5) - .014 * sad);
    for (const s of [0, 1]) { const g = s ? 1 : -1, wave = joy * (.55 + .16 * sin(a * 20 + s)) + laugh * (1 - joy) * (.5 + .22 * sin(E.T * 9 + s * 2)) + fun * .55 * (.5 + .5 * sin(E.T * 6.8 + s * PI)); joint(M[6 + s], M[1], SHO[s], 0, 0, g * (wave + .04 * sin(T * 1.3 + s) - .38 * sad)); }
    m.u.uSway.value = sin(T * 1.2) * .08 + .3 * w; m.u.uWind.value.set(0, 0);
  }
  const want = (key, on) => { bob.goal = { ...NONE, ...(on ? HOW[key] : {}), sad: 0 }; tim.goal = { ...NONE, sad: on ? HOW[key].sad || 0 : 0 }; }, jumpTo = () => { for (const m of men) { Object.assign(m.now, m.goal); for (const k in m.vel) m.vel[k] = 0; } };
  const mid = V3(0, .95, 0);
  set.live = dt => { if (pop && E.T > pop[0]) { set.burst(...pop[1]); say(1); pop = null; } for (const m of men) man(m, dt); };
  set.before = () => { const c = u.uCat.value; men.forEach((m, i) => c[i].set(m.root.position.x, 0, m.root.position.z, .40 * BASE * m.now.size)); if (E.taps) cast(casters, mid, pairs, 2.7, 4); else scene.updateMatrixWorld(true); };
  function now(key, on) { S.key = WAYS.includes(key) ? key : S.key; S.on = !!on; want(S.key, S.on); }
  now(S.key, false); set.live(0); await step(1);
  return Object.assign(set, {
    views: VIEWS, S, men, steps(f) { say = f; }, force() {}, boxes: () => [],
    /* done = which sentences are ready: a ready one shows Bob as the sentence says */
    place(key, done) { now(key, done?.[key]); jumpTo(); for (const m of men) m.glad = m.sadAt = -99; pop = null; S.at = -99; },
    async travel(key, inset, done) { now(key, done?.[key]); for (const m of men) m.glad = m.sadAt = -99; pop = null; await E.goto(VIEW, .55, inset); }, wide() {},
    async happy(fresh) { const T = E.T; if (fresh && !S.on) { S.at = T; say(9); now(S.key, true); pop = [T + .32, [bob.root.position.x, S.key === 'smaller' ? .7 : 1.25, bob.root.position.z + .35, .75]]; tim.glad = S.key === 'happier' ? -99 : T + .75; if (S.key === 'taller' || S.key === 'bigger') bob.glad = T + .6; } else { now(S.key, true); bob.glad = S.key === 'happier' || S.key === 'funnier' ? -99 : T; tim.glad = S.key === 'happier' ? -99 : T + .1; } },
    async no() { for (const m of men) m.sadAt = E.T; }, clearHappy() { for (const m of men) m.glad = -99; },
    gaze(x, y) { const [w, h] = E.size, [cx, cy] = E.screen(v.set(0, 1.05, .3)), m = min(w, h) * .45; S.look.x = clamp((x - cx) / m, -1, 1); S.look.y = clamp((cy - y) / m, -1, 1); S.look.on = E.T + 1.6; },
    showAll(x) { all = x; set.spark.visible = x; }
  });
}
