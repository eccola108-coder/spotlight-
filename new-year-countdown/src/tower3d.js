/* The clock tower. It stands in the middle of the town and belongs to every place; its hands are moved here. */
import { Group, Mesh, Shape, ExtrudeGeometry, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';
import * as SH from './shaders.js';
import { over, V3, lerp, clamp } from './engine.js';

const AT = V3(-2.3, 0, -17.5), YAW = 4, K = .98, FACE = V3(0, 8.16, 1.42), R0 = 1.12;                 // the same numbers as in models/tower.py
const world = p => p.clone().multiplyScalar(K).applyAxisAngle(V3(0, 1, 0), YAW * Math.PI / 180).add(AT), CLOCK = world(V3(0, 8.32, 1.42));
export const TOWER = { c: [CLOCK.x, CLOCK.y, CLOCK.z], w: 3.5, h: 3.6, yaw: YAW, pitch: -2.5, more: .2, tele: 23 };

function hand(len, w, tail) {                                                                          // a wooden hand with a leaf at its end
  const s = new Shape(), a = w * .5, l = len; s.moveTo(-a * .8, -tail); s.quadraticCurveTo(0, -tail - a * 1.6, a * .8, -tail); s.lineTo(a, 0); s.lineTo(a * .72, l * .60); s.bezierCurveTo(a * 1.2, l * .62, a * 2.5, l * .68, a * 2.1, l * .78); s.bezierCurveTo(a * 1.7, l * .87, a * .5, l * .90, 0, l); s.bezierCurveTo(-a * .5, l * .90, -a * 1.7, l * .87, -a * 2.1, l * .78); s.bezierCurveTo(-a * 2.5, l * .68, -a * 1.2, l * .62, -a * .72, l * .60); s.lineTo(-a, 0); s.closePath();
  return new ExtrudeGeometry(s, { depth: .022, bevelEnabled: true, bevelThickness: .010, bevelSize: .010, bevelSegments: 3, curveSegments: 14 });
}
export async function createTower(E, step) {
  const set = await E.place('tower', { defines: { MOVED: 1 } }, step), root = new Group(); root.position.copy(AT); root.rotation.y = YAW * Math.PI / 180; root.scale.setScalar(K); for (const k in set.parts) root.add(...set.parts[k]); root.add(set.bulbs);
  set.u.uKey.value.copy(world(set.u.uKey.value)); const pin = [], hands = [[hand(.56, .105, .15), .052, '#4a2a26'], [hand(.86, .078, .19), .092, '#8e2531']].map(([g, z, c]) => {
    const col = new Vector3(...[1, 3, 5].map(i => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2)), m = new Mesh(g, new ShaderMaterial({ vertexShader: SH.handVS, fragmentShader: SH.handFS, uniforms: { ...E.U, uCol: { value: col }, uKey: set.u.uKey, uA: { value: 1 } } })), s = new Mesh(g, over(SH.handVS, SH.handFS, { ...E.U, uCol: { value: V3() }, uKey: { value: V3(0, -99, 0) }, uA: { value: .20 } }));
    m.position.set(FACE.x, FACE.y, FACE.z + z); s.position.set(FACE.x + .022, FACE.y - .034 - z * .2, FACE.z - .034); s.scale.set(1, 1, .02); s.renderOrder = 3; m.frustumCulled = s.frustumCulled = false; root.add(s, m); return [m, s];
  });
  const dark = new Mesh(new PlaneGeometry(2.1, 3.5), new ShaderMaterial({ vertexShader: SH.handVS, fragmentShader: SH.handFS, uniforms: { ...E.U, uCol: { value: V3(.075, .035, .022) }, uKey: { value: V3(0, -99, 0) }, uA: { value: 1 } } })); dark.position.set(0, 7.83, 1.19); root.add(dark);      // behind the boards: no sky between them
  let now = 570, anim = null, pulse = 0; const turn = t => { for (const [i, a] of [t / 720, (t % 60) / 60].entries()) for (const m of hands[i]) m.rotation.z = -a * Math.PI * 2; };
  const T = {
    root, view: TOWER,
    /* behind a high house the tower stands higher, and its view goes up with it */
    lift(y) { const d = y - AT.y; if (!d) return; AT.y = y; root.position.y = y; TOWER.c[1] += d; if (E.target === TOWER && !E.flying) E.view.c.y += d; }, get time() { return now; }, set(t) { anim = null; now = t; turn(t); },
    /* the hands run from one time to another; tick is called on the way */
    run(from, to, dur, tick) { T.set(from); return new Promise(ok => { anim = { from, to, t0: E.T, dur, ok, tick, n: 0 }; }); },
    live() { if (!anim) return; const a = anim, t = clamp((E.T - a.t0) / a.dur), n = Math.floor(t * 15 + .001); let e = t * t * (3 - 2 * t); e += .035 * Math.sin(Math.PI * clamp((t - .80) / .20)) * (1 - t) * 6; if (n > a.n) { a.n = n; if (n % 3 === 0) a.tick?.(n); } now = lerp(a.from, a.to, e); turn(now); if (t >= 1) { anim = null; now = a.to; turn(now); a.ok(); } },
    /* the clock on the screen: middle and radius */
    where() { const [x, y] = E.screen(CLOCK_ = world(FACE)), [a, b] = E.screen(world(V3(FACE.x + R0, FACE.y, FACE.z))); return [x, y, Math.hypot(a - x, b - y)]; }
  }; let CLOCK_; turn(now); return T;
}
