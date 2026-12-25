/* Task 4: the living room and the cat. It walks through the room on its own paws. */
import { BufferGeometry, InstancedBufferGeometry, BufferAttribute, ShaderMaterial, Mesh, Group, Scene, Vector2, Matrix4, Color, PlaneGeometry, DoubleSide } from 'three';
import * as SH from './shaders.js';
import { V3, rad, lerp, clamp, pause, quads, over, add } from './engine.js';
import { unpack } from './unpack.js';
import { POSE, mix, skeleton, track, gait, pace, ss } from './walk.js';

/* where the camera looks for each place of the cat: middle, size of what must be seen, turn and height of the view */
export const VIEWS = {
  tree: { c: [-2.5, .90, -1.2], w: 2.7, h: 2.2, yaw: -1, pitch: 5 },
  chair: { c: [2.72, .98, .05], w: 2.35, h: 2.0, yaw: -13, pitch: 11 },
  box: { c: [-1.0, .68, 1.40], w: 2.15, h: 1.65, yaw: 9, pitch: 17 },
  next: { c: [.72, .92, -1.9], w: 3.1, h: 1.95, yaw: -13, pitch: 7 },
  behind: { c: [2.72, .92, -.45], w: 2.8, h: 1.95, yaw: -54, pitch: 13 },
  front: { c: [.15, .82, -1.35], w: 2.6, h: 1.85, yaw: 5, pitch: 10 },
  wide: { c: [0, 2.75, 0], w: 10.4, h: 7.6, yaw: -7, pitch: 6, more: 2.6 }
};

const FIRS = [[2.6, -7.4, 1.0], [6.9, -4.2, 1.3], [1.4, -12.2, 1.4], [6.9, -14.2, 1.5], [3.4, -19.5, 1.9], [5.2, -8.4, .8], [-6.6, -4.6, 1.25], [-7.9, -2.0, .95], [8.3, -1.6, 1.0], [-5.6, -8.0, 1.1], [-10.6, -4.6, 1.5], [10.9, -4.4, 1.55], [-6.9, -13.4, 1.5], [-6.0, .9, .8], [6.4, 1.0, .72], [-14, -9, 1.9], [14.5, -8.6, 1.9], [-11, -16.5, 2], [10.6, -17, 2.1], [-16, -3, 1.6], [16, -2.5, 1.7]].map(([x, z, s]) => ({ p: [x, -.28 - (Math.abs(x) > 9 ? .1 : 0), z], s }));

export async function createRoom(E, step) {
  const { U, tex, cam } = E, set = await E.place('room', { live: 1, fire: [.15, .56, -2.10], defines: { ROOM: 1 }, firs: FIRS, snow: 520 }, p => step(p * .8)), { u, scene } = set, catP = unpack(E.A.bytes('cat')), net = E.lightNet(set.H.grid);
  set.keep = i => i < 6 || E.flying || E.target === VIEWS.wide || E.target?.far;
  for (const [x, z, w, h, s] of [[.15, -2.52, 1.12, .92, 0], [.12, -2.40, .98, .70, .37]]) { const m = new Mesh(new PlaneGeometry(w, h), over(SH.fireVS, SH.fireFS, { ...U, tD1: { value: tex.d1 }, uS: { value: s } })); m.position.set(x, .20 + h / 2, z); add(scene, m, 8 + s); }
  // light in the air: around the fire, the lamp and the tree; the moon through the window
  let air; { const K = [[.15, .62, -1.95, 0, 2.1, 1.35, .20], [.15, .30, -1.45, 0, 1.9, .55, .10], [3.82, 2.12, -2.02, 1, 1.45, 1.25, .26], [-2.55, 1.5, -1.0, 2, 1.7, 1.9, .10], [-3.84, 1.08, 1.60, 1, .62, .62, .16]], n = K.length; air = add(scene, new Mesh(quads(n, { aP: [new Float32Array(K.flatMap(k => k.slice(0, 3))), 3], aK: [new Float32Array(K.flatMap(k => k.slice(3))), 4] }), over(SH.airVS, SH.airFS, U)), 11); E.onQuality.push((q, lv) => { air.visible = lv < 3; }); }
  { const p = [], q = [], ix = [], d = [-.42, -.60, 1], y0 = [3.05, 1.5]; for (let i = 0; i < 6; i++) { const y = lerp(y0[0], y0[1], (i + .5) / 6), t = y / .60; for (const [x, k] of [[2.05, 0], [3.6, 0], [2.05, 1], [3.6, 1]]) { p.push(x + d[0] * t * k, y * (1 - k), -2.98 + t * k); q.push((x - 2.05) / 1.55, k); } const a = i * 4; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(q), 2)); g.setIndex(ix); const m = over(SH.beamVS, SH.beamFS, U); m.side = DoubleSide; add(scene, new Mesh(g, m), 10); }

  // ---------- the cat ----------
    const C = { ...u, uR: { value: Array.from({ length: 6 }, () => V3()) }, uFB: { value: Array.from({ length: 6 }, () => new Vector2()) }, uKeyV: { value: 1 }, uLen: { value: .019 }, uWag: { value: 1 }, uEar: { value: new Vector2() }, uSway: { value: 0 }, uTintA: { value: new Color(.235, .012, .022) }, uTintB: { value: new Color(.64, .085, .098) }, uBlink: { value: 0 }, uHappy: { value: 0 }, uLook: { value: new Vector2() }, uLodK: { value: 1 } };
  const CG = catP.head.geo, cat = new Group(), body = new Group(), neck = new Group(), P = {}, furs = [], casters = new Scene(), pairs = [], bones = skeleton(); scene.add(cat); cat.add(body); body.add(neck);
  function part(k, into, o = {}) {
    const g = new BufferGeometry(); g.setIndex(new BufferAttribute(catP.get(k + 'I'), 1)); g.setAttribute('position', new BufferAttribute(catP.get(k + 'P', 4), 4, true)); g.setAttribute('normal', new BufferAttribute(catP.get(k + 'N', 4), 4, true)); g.setAttribute('aC', new BufferAttribute(catP.get(k + 'C'), 4, true)); g.setAttribute('aX', new BufferAttribute(catP.get(k + 'X'), 2, true));
    const u = { ...C, uLo: { value: V3(...CG[k].lo) }, uSz: { value: V3(...CG[k].sz) }, uF: { value: 1 }, ...(o.skin ? { uB: { value: bones.M } } : {}) }; if (o.skin) { g.setAttribute('aI', new BufferAttribute(catP.get(k + 'S'), 4)); g.setAttribute('aW', new BufferAttribute(catP.get(k + 'W'), 4, true)); } if (catP.head.a[k + 'U']) { const a = catP.get(k + 'U'), f = new Float32Array(a.length); for (let i = 0; i < a.length; i++) f[i] = a[i] / 8192; g.setAttribute('uv', new BufferAttribute(f, 2)); }
    const def = { ...(o.head ? { HEAD: 1 } : {}), ...(o.tail ? { TAIL: 1 } : {}), ...(o.knit ? { KNIT: 1 } : {}), ...(o.gloss ? { GLOSS: 1 } : {}), ...(o.metal ? { METAL: 1 } : {}), ...(o.skin ? { SKIN: 1 } : {}), FELT_LO: o.fur ? '.62' : '.9', FELT_K: o.fur ? '.18' : '.2' }, grp = new Group();
    const m = new Mesh(g, o.eye ? new ShaderMaterial({ vertexShader: SH.eyeVS, fragmentShader: SH.eyeFS, uniforms: u }) : new ShaderMaterial({ vertexShader: SH.catVS, fragmentShader: SH.catFS, uniforms: u, defines: def })); m.frustumCulled = false; grp.add(m);
    if (o.fur) { const ig = new InstancedBufferGeometry(); ig.index = g.index; for (const a in g.attributes) ig.setAttribute(a, g.attributes[a]); ig.instanceCount = 9; const f = new Mesh(ig, new ShaderMaterial({ vertexShader: SH.catVS, fragmentShader: SH.catFS, uniforms: u, defines: { ...def, FUR: 1 } })); f.frustumCulled = false; grp.add(f); furs.push(ig); }
    if (!o.eye && k !== 'face') { const s = new Mesh(g, new ShaderMaterial({ vertexShader: SH.depthVS, fragmentShader: SH.depthFS, uniforms: u, defines: def, colorWrite: false })); s.frustumCulled = false; s.matrixAutoUpdate = false; casters.add(s); pairs.push([s, m, grp]); }
    into.add(grp); P[k] = grp; grp.userData.F = u.uF; return grp;
  }
  part('head', neck, { fur: 1, head: 1 }); part('face', neck, { gloss: 1 }); part('eyes', neck, { eye: 1 }); await pause(); part('sit', body, { fur: 1 }); part('loaf', body, { fur: 1 }); part('tailS', body, { fur: 1, tail: 1 }); part('tailU', body, { fur: 1, tail: 1 }); part('tailL', body, { fur: 1, tail: 1 }); part('walk', body, { fur: 1, skin: 1 }); part('tailW', body, { fur: 1, tail: 1 }); part('scarfS', body, { knit: 1 }); part('scarfL', body, { knit: 1 }); part('bell', body, { metal: 1 }); const rim = new Group(); scene.add(rim); part('paws', rim, { fur: 1 }); P.paws.position.set(0, .565, .372);      // two paws on the edge of the box: they stay there when the cat hops
  await step(.95);
  const S = set.H.spots; rim.position.set(S.box.p[0], 0, S.box.p[2]); rim.rotation.y = S.box.yaw * rad; const BELL = { sit: V3(.068, .362, .222), loaf: V3(.080, .212, .322) }, TAIL = V3(0, .37, -.27); let pose = '', at = 'tree';
  // f: 1 = all there, 0 = not there; between them the part dissolves, and with a minus sign it is the other half of the dissolve
  const show = (k, f) => { P[k].visible = f !== 0; P[k].userData.F.value = f; };
  const tailOf = (p, spot) => p === 'loaf' ? 'tailL' : spot === 'box' || spot === 'chair' ? 'tailU' : 'tailS';
  /* w = how much of the cat stands (0 = it sits or lies, 1 = it stands on its paws) */
  function dress(p, spot, w = 0) {
    const old = w >= 1 ? 0 : 1 - w, up = w <= 0 ? 0 : w >= 1 ? 1 : -w, tl = tailOf(p, spot); for (const k of ['sit', 'loaf']) show(k, k === p ? old : 0); show('walk', up); for (const k of ['tailS', 'tailU', 'tailL']) show(k, k === tl ? old : 0); show('tailW', up); show('scarfL', p === 'loaf' ? old : 0); show('scarfS', p === 'loaf' ? up : 1); show('paws', spot === 'box' ? old : 0); show('bell', 1);
  }
  const nk = { y: 0, z: 0, p: 0 }, swing = { a: 0, v: 0 };
  function wear(q, sway = 0, roll = 0) {                                                       // puts the skeleton, the neck, the tail, the scarf and the bell into a pose
    bones.set(q, sway, roll); nk.y = q.neck[0]; nk.z = q.neck[1]; nk.p = q.neck[2]; neck.position.set(0, nk.y, nk.z);
    const t = P.tailW; t.matrixAutoUpdate = false; t.matrix.copy(bones.M[0]).multiply(new Matrix4().makeTranslation(TAIL.x, TAIL.y, TAIL.z)).multiply(new Matrix4().makeRotationZ(-q.tail[1] * 1.1)).multiply(new Matrix4().makeRotationX(-q.tail[0] * .9)).multiply(new Matrix4().makeTranslation(-TAIL.x, -TAIL.y, -TAIL.z)); t.matrixWorldNeedsUpdate = true;
    const d = nk.y - POSE.sit.neck[0]; P.scarfS.position.set(0, d, nk.z); const l = clamp((POSE.sit.neck[0] - nk.y) / .19) * (pose === 'loaf' ? 1 : 0); P.bell.position.set(lerp(BELL.sit.x, BELL.loaf.x, l), lerp(BELL.sit.y + d, BELL.loaf.y, l), lerp(BELL.sit.z + nk.z, BELL.loaf.z, l));
  }
  function setPose(p, spot) { pose = p; dress(p, spot, 0); wear(POSE[p]); }

  E.onQuality.push(q => { for (const g of furs) g.instanceCount = q.sh; });

  // the cat's own shadow in the light of the main lamp
  const cast = E.shadowMap(u, 512, 8.6), own3 = s => ({ r: s.rest.flat(), f: s.fire, b: s.bulb, k: s.key }), own = Object.fromEntries(Object.entries(S).map(([k, s]) => [k, own3(s)])), mid = V3();
  function lightOn(L) { const g = 1.14; for (let i = 0; i < 6; i++) { C.uR.value[i].set(L.r[i * 3] * g, L.r[i * 3 + 1] * g, L.r[i * 3 + 2] * g); C.uFB.value[i].set(L.f[i], L.b[i]); } C.uKeyV.value = L.k; }
  function lightAt(...near) {                                                                  // near: [place, how much of its own light]
    const p = cat.position, L = net(p.x, p.y + .3, p.z); for (const [k, w] of near) if (k && w > 0) { const O = own[k]; for (let j = 0; j < 18; j++) L.r[j] = lerp(L.r[j], O.r[j], w); for (let j = 0; j < 6; j++) { L.f[j] = lerp(L.f[j], O.f[j], w); L.b[j] = lerp(L.b[j], O.b[j], w); } L.k = lerp(L.k, O.k, w); } lightOn(L);
  }
  const rug = (x, z) => .060 * ss(1.045, .985, Math.hypot((x - .20) / 1.9, (z + .55) / 1.02));                                                     // height of the floor: the rug is thick
  function ground(x, y, z, r, k) { u.uCat.value[0].set(x, y, z, r); u.uCatK.value = k; }
  function place(k) { at = k; const s = S[k]; cat.position.set(...s.p); cat.rotation.set(0, s.yaw * rad, 0); setPose(s.pose, k); lightOn(own[k]); ground(...s.p, s.pose === 'loaf' ? .46 : .40, .62); }

  const q3 = V3(), q3b = V3();
  // ---------- moves ----------
  let act = null; const spring = { x: 0, v: 0 }, look = { x: 0, y: 0, tx: 0, ty: 0, on: 0 }, st = { blink: 0, next: 2.4, dbl: false, ear: 3.5, earT: -9, earS: 0, happy: 0, tHappy: 0, half: 0, tHalf: 0, cheer: 0 };
  const run = (dur, f) => new Promise(ok => { act = { t0: E.T, dur, f, ok }; });
  const happy = async () => {
    const y0 = cat.position.y; st.tHappy = 1; st.cheer = 1; set.burst(cat.position.x, cat.position.y + (pose === 'loaf' ? .5 : .75), cat.position.z + .1);
    const small = at === 'tree' ? .35 : at === 'box' ? .5 : 1;
    await run(1.25, t => { const n = t * 2.5, i = Math.floor(n), q = n - i, on = i < 2; const h = on ? 4 * q * (1 - q) : 0; cat.position.y = y0 + h * (i ? .10 : .17) * small; spring.x = on ? lerp(-.10, .06, clamp(q * 3)) * (q < .12 || q > .88 ? 1 : h) * (q < .12 || q > .88 ? 1.2 : 1) : spring.x * .8; neck.rotation.z = Math.sin(t * Math.PI * 3) * .10; u.uCatK.value = .62 - .35 * h; });
    cat.position.y = y0; neck.rotation.z = 0; u.uCatK.value = .62;
  };
  const no = async () => { st.tHalf = 1; await run(.95, t => { neck.rotation.y = Math.sin(t * Math.PI * 5) * .30 * (1 - t) * (1 - t * .3); }); neck.rotation.y = 0; st.tHalf = 0; };

  /* ways through the room: [x, z] points; a jump is only up to the chair, into the box and out of them */
  const OUT = { tree: [[-2.30, -.10]], next: [[1.74, -1.50]], behind: [[2.25, -1.24]], front: [] }, DOWN = { chair: [2.52, 1.28], box: [-.62, .10] }, FROM = { chair: [2.42, 1.22], box: [-.92, .16] }, IN = { tree: [[-1.95, .10]], next: [[1.68, -1.38]], behind: [[2.20, -1.26]], front: [] };
  function way(a, b) {
    const s = DOWN[a] || [S[a].p[0], S[a].p[2]], e = FROM[b] || [S[b].p[0], S[b].p[2]], pts = [s, ...(OUT[a] || []), ...(IN[b] || []), e]; const i = 1 + (OUT[a] || []).length, l = pts[i - 1], n = pts[i];
    if (a === 'tree' && b === 'chair' || a === 'chair' && b === 'tree') pts.splice(i, 0, [(l[0] + n[0]) / 2 + .1, .34]);
    if (a === 'chair' && b !== 'tree') pts.splice(1, 0, [1.75, b === 'box' ? .72 : .55]); if (b === 'chair' && a !== 'tree') pts.splice(-1, 0, [1.72, a === 'box' ? .62 : .45]); return pts;
  }
  const inside = k => k === 'chair' || k === 'box', faceTo = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]); let stepCb = null;
  const headTo = w => { const p = cat.position, a = Math.atan2(cam.position.x - p.x, cam.position.z - p.z) - cat.rotation.y, d = Math.atan2(Math.sin(a), Math.cos(a)); return clamp(d, -1.0, 1.0) * .50 * w; };
  let gazeY = 0, going = false; const turnHead = (y, x) => { gazeY += (y - gazeY) * (1 - Math.exp(-E.DT * 7.5)); neck.rotation.set(x, gazeY, 0); };
  /* on the paws along a track */
  async function walk(tr, v, y0, near, last) {
    const pc = pace(tr.U, v, .26, last ? .24 : .30), g = gait(tr, pc.v), rung = {}, hy = y0 === null ? rug : () => y0; 
    await run(pc.T, t => {
      const u = t >= 1 ? tr.U : pc.u(t * pc.T), [x, z, yaw] = tr.at(u), s = Math.sin(yaw), c = Math.cos(yaw), y = (hy(x + s * .15, z + c * .15) + hy(x - s * .18, z - c * .18)) / 2; cat.position.set(x, y, z); cat.rotation.set(0, yaw, 0);
      const b = u / g.stride, go = Math.min(1, Math.min(u, tr.U - u) / .16) * Math.min(1, tr.U / .5), f = g.feet(u, x, z, yaw, (a, d) => hy(a, d) - y, (k, n) => { if (k < 2 && n > 0 && rung[k] !== n) { rung[k] = n; if (u > .1 && u < tr.U - .1) stepCb?.(pc.v); } });
      const q = { ...POSE.stand, feet: f }, w2 = Math.cos(b * 4 * Math.PI + .6), w1 = Math.sin(b * 2 * Math.PI); q.hip = [.335 - (.016 + .010 * w2) * go, -.155, -.03 * w2 * go]; q.chest = [.345 - (.014 - .009 * w2) * go, .06, .03 * w2 * go]; q.neck = [.425 - (.012 - .006 * w2) * go, .185 + .008 * w1 * go, 0]; q.tail = [-.12 + .05 * w2 * go, .10 * w1 * go]; wear(q, .10 * w1 * go, .05 * w1 * go);
      turnHead(headTo(last ? ss(0, .3, t) : ss(0, .3, t) * ss(1, .8, t)), .02 * w2 * go); swing.v += w1 * go * .9; lightAt([near[0], ss(.55, .05, u)], [near[1], ss(tr.U - .55, tr.U - .05, u)]); ground(x, y, z, .36, .50);
    });
  }
  /* a jump: crouch, stretch, land on the front paws */
  async function leap(b, yb, turnTo, near, back) {
    const a = cat.position.clone(), ya = cat.rotation.y, dist = Math.hypot(b.x - a.x, b.z - a.z), yb_ = ya + Math.atan2(Math.sin(yb - ya), Math.cos(yb - ya)), h = .20 + .13 * dist + Math.max(0, b.y - a.y) * .25 + (back ? .16 : 0), tc = .15, tf = .29 + .09 * dist, tl = .13, D_ = tc + tf + tl; stepCb?.(9);
    await run(D_, t => {
      const s = t * D_; if (s < tc) { const k = ss(0, 1, s / tc); wear(mix(POSE.stand, POSE.crouch, k)); turnHead(0, -.10 * k); lightAt([near[0], 1]); return; }
      const q = clamp((s - tc) / tf); if (q < 1) {
        cat.position.set(lerp(a.x, b.x, q), lerp(a.y, b.y, q) + 4 * h * q * (1 - q), lerp(a.z, b.z, q)); cat.rotation.set(0, lerp(ya, yb_, ss(.1, .95, q)), 0, 'YXZ'); cat.rotation.x = lerp(-.55, .42, ss(.05, .95, q)) * Math.sin(Math.PI * clamp(q * 1.05 + .06)) ** .6;
        const p = mix(POSE.crouch, POSE.stand, ss(0, .25, q)), r = ss(0, .22, q) * ss(1, .84, q), hs = ss(0, .12, q) * ss(.62, .34, q), ht = ss(.36, .62, q) * ss(1, .88, q);
        p.feet = p.feet.map(([x, y, z, k], i) => i < 2 ? [x, y + .13 * r, z + .17 * r, k - .5 * r] : [x, y + .07 * hs + .13 * ht, z - .17 * hs + .13 * ht, k + 1.0 * hs + .3 * ht]); p.tail = [-.5 * hs + .5 * ht, 0]; wear(p); turnHead(0, .16 * ss(0, .3, q) - .10 * q); const near_ = q < .5 ? [near[0], ss(.5, 0, q)] : [near[1], ss(.5, 1, q)]; lightAt(near_); const g = q < .5 ? a : b, up = cat.position.y - g.y; ground(cat.position.x, g.y, cat.position.z, .36, .5 * Math.max(0, 1 - up * 2.2)); swing.v += Math.cos(q * 9) * .5;
      } else { if (cat.position.x !== b.x || cat.rotation.x) { cat.position.copy(b); cat.rotation.set(0, yb_, 0, 'XYZ'); stepCb?.(9); } const k = (s - tc - tf) / tl; wear(mix(POSE.stand, POSE.crouch, Math.sin(Math.PI * Math.min(1, k * .9 + .1)) * .75)); turnHead(0, .06 * (1 - k)); lightAt([near[1], 1]); ground(b.x, b.y, b.z, .36, .5); }
    });
    cat.position.copy(b); cat.rotation.set(0, yb_, 0);
  }
  async function change(p, spot, up) {                                                          // stand up or sit down
    const o = POSE[p], y0 = cat.rotation.y; await run(up ? .24 : .32, t => { const e = up ? t : 1 - t, w = up ? ss(.0, .5, t) : 1 - ss(.55, 1, t); dress(p, spot, w); pose = p; const q = mix(o, POSE.stand, ss(.1, 1, e)); wear(q); turnHead(up ? 0 : headTo(1 - t), 0); lightAt([spot, 1]); const c = cat.position; ground(c.x, c.y, c.z, lerp(p === 'loaf' ? .46 : .40, .36, e), lerp(.62, .50, e)); });
  }
  const tripTime = (a, b) => { const pts = way(a, b); let l = 0; for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return l; };
  /* the whole trip of the cat; the camera flies after it */
  async function travel(to, inset) {
    const from = at; if (from === to) return E.goto(VIEWS[to], 1.6, inset); st.tHappy = 0; going = true; const A = S[from], B = S[to], pts = way(from, to), first = cat.rotation.y, end = B.yaw * rad, len = tripTime(from, to), v = clamp(len / 1.75, 1.2, 2.5), all = len / v + .85 + (inside(from) ? 1.0 : 0) + (inside(to) ? 1.05 : 0); E.goto(VIEWS[to], clamp(all * .72, 1.7, 3), inset, { wait: all * (inside(from) ? .16 : .08), follow: () => q3b.set(cat.position.x, cat.position.y + .6, cat.position.z) });
    await change(A.pose, from, true); at = '';
    let yaw = first; if (inside(from)) { const d = DOWN[from], f = faceTo([A.p[0], A.p[2]], d); await walk(track([[A.p[0], A.p[2]]], first, f, .12), 2.1, A.p[1], [from, from]); yaw = f; const n = faceTo(pts[0], pts[1]), dy = Math.atan2(Math.sin(n - yaw), Math.cos(n - yaw)); await leap(V3(d[0], rug(...d), d[1]), yaw + dy * .5, 0, [from, ''], from === 'box'); yaw = cat.rotation.y; }
    const e = pts.at(-1), up = inside(to), face = up ? faceTo(e, [B.p[0], B.p[2]]) : end; await walk(track(pts, yaw, face), v, null, [inside(from) ? '' : from, up ? '' : to], !up);
    if (up) { const d = Math.atan2(Math.sin(end - face), Math.cos(end - face)); await leap(V3(...B.p), face + d * (to === 'chair' ? .42 : 1), 0, ['', to], to === 'box'); await walk(track([[B.p[0], B.p[2]]], cat.rotation.y, end, .12), 2.1, B.p[1], [to, to], true); }
    at = to; await change(B.pose, to, false); neck.rotation.set(0, 0, 0); gazeY = 0; going = false; place(to); if (E.flying) await new Promise(ok => { E.flight.also = ok; });
  }


  set.live = dt => {
    const T = E.T; st.cheer = Math.max(0, st.cheer - dt * .55); U.uBulb.value = 1 + .55 * Math.sin(Math.min(1, st.cheer) * Math.PI) ** 2;
    if (act) { const a = act, t = clamp((T - a.t0) / a.dur); a.f(t); if (t >= 1) { act = null; a.ok(); } }
    // breathing, blinking, ears, eyes
    const br = Math.sin(T * 1.9), s = spring.x; body.scale.set(1 - s * .55 + br * .004, 1 + s + br * .009, 1 - s * .55 + br * .006); st.happy += (st.tHappy - st.happy) * Math.min(1, dt * 10); st.half += (st.tHalf - st.half) * Math.min(1, dt * 12); C.uHappy.value = st.happy;
    if (T > st.next) { st.t = T; st.next = T + (st.dbl ? .32 : 2.6 + Math.random() * 3.4); st.dbl = !st.dbl && Math.random() < .22; } const bl = st.t ? T - st.t : 9; C.uBlink.value = Math.max(st.half * .45, bl < .26 ? Math.sin(clamp(bl / .26) * Math.PI) ** .6 : 0) * (1 - st.happy);
    if (T > st.ear) { st.earT = T; st.earS = Math.random() < .5 ? 0 : 1; st.ear = T + 4 + Math.random() * 5; } const er = T - st.earT, tw = er > 0 && er < .5 ? Math.sin(er * 25) * (1 - er * 2) : 0; C.uEar.value.set(st.earS ? 0 : tw, st.earS ? tw : 0).addScalar(st.half * -.5 + st.happy * .15);
    if (look.on < T) { look.tx = look.ty = 0; } const k = Math.min(1, dt * 7); look.x += (look.tx - look.x) * k; look.y += (look.ty - look.y) * k; C.uLook.value.set(look.x, look.y);
    if (!act) { neck.rotation.set(-look.y * .14 + br * .008, look.x * .26, 0); } else if (!going) neck.rotation.x = -look.y * .1;
    swing.v += (-swing.a * 90 - swing.v * 3.2) * Math.min(dt, .03); swing.a = clamp(swing.a + swing.v * dt, -.7, .7); P.bell.rotation.set(swing.a * .4, 0, swing.a); C.uSway.value = swing.a;
    { const y = body.scale.y; q3.set(0, (pose === 'loaf' && at ? .17 : .26) * y, 0).applyMatrix4(cat.matrixWorld); u.uBody.value[0].set(q3.x, q3.y, q3.z, .20); q3.copy(neck.position); q3.y += .235; q3.applyMatrix4(cat.matrixWorld); u.uBody.value[1].set(q3.x, q3.y, q3.z, .27); }
  };
  set.before = () => { cat.updateMatrixWorld(true); rim.updateMatrixWorld(true); if (E.taps) { const c = cat.position; cast(casters, mid.set(c.x + .05, c.y + .40, c.z - .05), pairs); } };
  return Object.assign(set, {
    views: VIEWS, place, happy, no, travel, steps(f) { stepCb = f; }, clearHappy() { st.tHappy = 0; }, wide: () => {}, cat, setPose,
    gaze(x, y) { const [W, HH] = E.size; q3.set(0, pose === 'loaf' ? .45 : .68, .2).applyMatrix4(cat.matrixWorld); const [cx, cy] = E.screen(q3), m = Math.min(W, HH) * .45; look.tx = clamp((x - cx) / m, -1, 1); look.ty = clamp((cy - y) / m, -1, 1); look.on = E.T + 1.6; },
    showAll(v) { for (const k in P) show(k, 1); set.spark.visible = v; if (!v) setPose(S[at].pose, at); }
  });
}
