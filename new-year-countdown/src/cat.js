/* The ginger cat when it only sits and looks: the same model as in room3d.js, without the walk. */
import { BufferGeometry, InstancedBufferGeometry, BufferAttribute, ShaderMaterial, Mesh, Group, Vector2, Color } from 'three';
import * as SH from './shaders.js';
import { V3, clamp } from './engine.js';
import { POSE } from './walk.js';

export function sittingCat(E, u0) {
  const pack = E.cat(), CG = pack.head.geo, cat = new Group(), body = new Group(), neck = new Group(), furs = [], casters = [], mats = []; cat.add(body); body.add(neck);
  const C = { ...u0, uR: { value: Array.from({ length: 6 }, () => V3()) }, uFB: { value: Array.from({ length: 6 }, () => new Vector2()) }, uKeyV: { value: 1 }, uLen: { value: .019 }, uWag: { value: 1 }, uEar: { value: new Vector2() }, uSway: { value: 0 }, uTintA: { value: new Color(.235, .012, .022) }, uTintB: { value: new Color(.64, .085, .098) }, uBlink: { value: 0 }, uHappy: { value: 0 }, uLook: { value: new Vector2() }, uLodK: { value: 1 } };
  function part(k, into, o = {}) {
    const g = new BufferGeometry(); g.setIndex(new BufferAttribute(pack.get(k + 'I'), 1)); g.setAttribute('position', new BufferAttribute(pack.get(k + 'P', 4), 4, true)); g.setAttribute('normal', new BufferAttribute(pack.get(k + 'N', 4), 4, true)); g.setAttribute('aC', new BufferAttribute(pack.get(k + 'C'), 4, true)); g.setAttribute('aX', new BufferAttribute(pack.get(k + 'X'), 2, true));
    if (pack.head.a[k + 'U']) { const a = pack.get(k + 'U'), f = new Float32Array(a.length); for (let i = 0; i < a.length; i++) f[i] = a[i] / 8192; g.setAttribute('uv', new BufferAttribute(f, 2)); }
    const u = { ...C, uLo: { value: V3(...CG[k].lo) }, uSz: { value: V3(...CG[k].sz) }, uF: { value: 1 } }, def = { ...(o.head ? { HEAD: 1 } : {}), ...(o.tail ? { TAIL: 1 } : {}), ...(o.knit ? { KNIT: 1 } : {}), ...(o.gloss ? { GLOSS: 1 } : {}), ...(o.metal ? { METAL: 1 } : {}), FELT_LO: o.fur ? '.62' : '.9', FELT_K: o.fur ? '.18' : '.2' }, grp = new Group(), put = m => { m.frustumCulled = false; grp.add(m); mats.push(m.material); return m; };
    const m = put(new Mesh(g, o.eye ? new ShaderMaterial({ vertexShader: SH.eyeVS, fragmentShader: SH.eyeFS, uniforms: u }) : new ShaderMaterial({ vertexShader: SH.catVS, fragmentShader: SH.catFS, uniforms: u, defines: def })));
    if (o.fur) { const ig = new InstancedBufferGeometry(); ig.index = g.index; for (const a in g.attributes) ig.setAttribute(a, g.attributes[a]); ig.instanceCount = 9; put(new Mesh(ig, new ShaderMaterial({ vertexShader: SH.catVS, fragmentShader: SH.catFS, uniforms: u, defines: { ...def, FUR: 1 } }))); furs.push(ig); }
    if (!o.eye && k !== 'face') { const s = new Mesh(g, new ShaderMaterial({ vertexShader: SH.depthVS, fragmentShader: SH.depthFS, uniforms: u, defines: def, colorWrite: false })); s.frustumCulled = false; s.matrixAutoUpdate = false; casters.push([s, m]); } into.add(grp); return grp;
  }
  part('head', neck, { fur: 1, head: 1 }); part('face', neck, { gloss: 1 }); part('eyes', neck, { eye: 1 }); part('sit', body, { fur: 1 }); part('tailS', body, { fur: 1, tail: 1 }); part('scarfS', body, { knit: 1 }); const bell = part('bell', body, { metal: 1 }); bell.position.set(.068, .362, .222); neck.position.set(0, POSE.sit.neck[0], POSE.sit.neck[1]);
  E.onQuality.push(q => { for (const g of furs) g.instanceCount = Math.max(3, q.sh - 1); });
  const S = { next: 2, at: -9, ear: 3.5, earT: -9, side: 0, happy: 0, half: 0, x: 0, y: 0, ry: 0, rx: 0 };
  return { root: cat, neck, C, mats, casters,
    light(L, g = 1.14) { for (let i = 0; i < 6; i++) { C.uR.value[i].set(L.r[i * 3] * g, L.r[i * 3 + 1] * g, L.r[i * 3 + 2] * g); C.uFB.value[i].set(L.f[i], L.b[i]); } C.uKeyV.value = L.k; },
    /* o: ry, rx = where the head turns, x, y = where the eyes look, glad, half = eyes half closed, hop = 0..1 in a jump, shake = the head says no */
    live(T, dt, o) {
      const go = (a, b, s) => a + (b - a) * Math.min(1, dt * s), br = Math.sin(T * 1.9), h = o.hop || 0; S.happy = go(S.happy, o.glad || 0, 10); S.half = go(S.half, o.half || 0, 12); S.x = go(S.x, o.x || 0, 7); S.y = go(S.y, o.y || 0, 7); S.ry = go(S.ry, o.ry || 0, 5); S.rx = go(S.rx, o.rx || 0, 5);
      if (T > S.next) { S.at = T; S.next = T + 2.6 + Math.random() * 3.4; } const b = (T - S.at) / .26; C.uBlink.value = Math.max(S.half * .45, b < 1 ? Math.sin(clamp(b) * Math.PI) ** .6 : 0) * (1 - S.happy); C.uHappy.value = S.happy; C.uLook.value.set(S.x, S.y);
      if (T > S.ear) { S.earT = T; S.side ^= 1; S.ear = T + 4 + Math.random() * 5; } const e = T - S.earT, w = e > 0 && e < .5 ? Math.sin(e * 25) * (1 - e * 2) : 0; C.uEar.value.set(S.side ? 0 : w, S.side ? w : 0).addScalar(S.half * -.5 + S.happy * .15);
      body.position.y = h * .13; body.scale.set(1 - h * .03 + br * .004, 1 + h * .05 + br * .009, 1 - h * .03 + br * .006); neck.rotation.set(S.rx + .02 * Math.sin(T * .7), S.ry + (o.shake || 0), .03 * Math.sin(T * .6) + (o.tilt || 0));
    } };
}
