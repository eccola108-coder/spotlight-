/* The room, the cat, the camera. Everything heavy is prepared in models/, here it is only unpacked and drawn. */
import { WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, InstancedBufferGeometry, BufferAttribute, InstancedBufferAttribute, ShaderMaterial, Mesh, InstancedMesh, Group, DataTexture, Texture, DepthTexture, WebGLRenderTarget, Vector2, Vector3, Vector4, Matrix4, Color, PlaneGeometry, SphereGeometry,
  RGBAFormat, RedFormat, FloatType, UnsignedByteType, NearestFilter, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, ClampToEdgeWrapping, NoColorSpace, SRGBColorSpace, LessEqualCompare, BackSide, DoubleSide, CustomBlending, AddEquation, OneFactor, OneMinusSrcAlphaFactor, UnsignedIntType } from 'three';
import { inflateSync } from 'fflate';
import * as SH from './shaders.js';
import { POSE, mix, skeleton, track, gait, pace, ss } from './walk.js';

const V3 = (a, b, c) => new Vector3(a, b, c), rad = Math.PI / 180, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = t => t * t * t * (t * (6 * t - 15) + 10), pause = () => new Promise(r => setTimeout(r));

function unpack(zip) {
  const raw = inflateSync(zip), n = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n))), base = 4 + n;
  const T = { u8: Uint8Array, i8: Int8Array, u16: Uint16Array, i16: Int16Array, u32: Uint32Array }, B = { u8: 1, i8: 1, u16: 2, i16: 2, u32: 3 };
  return { head, get(name, pad = 0) {
    const [t, c, k, o] = head.a[name], b = B[t], w = pad || k, out = new T[t](c * w); let p = base + o;
    for (let j = 0; j < k; j++) {
      let a = 0;
      for (let i = 0, q = j; i < c; i++, q += w) { let z = raw[p + i]; if (b > 1) z |= raw[p + c + i] << 8; if (b > 2) z |= raw[p + 2 * c + i] << 16; a = (a + ((z >>> 1) ^ -(z & 1))) & 0xffffff; out[q] = a; }
      p += c * b;
    }
    return out;
  } };
}

/* where the camera looks for each place of the cat: middle, size of what must be seen, turn and height of the view */
export const VIEWS = {
  tree: { c: [-2.5, .90, -1.2], w: 2.7, h: 2.2, yaw: -1, pitch: 5 },
  chair: { c: [2.72, .98, .05], w: 2.35, h: 2.0, yaw: -13, pitch: 11 },
  box: { c: [-1.0, .68, 1.40], w: 2.15, h: 1.65, yaw: 9, pitch: 17 },
  next: { c: [.72, .92, -1.9], w: 3.1, h: 1.95, yaw: -13, pitch: 7 },
  behind: { c: [2.72, .92, -.45], w: 2.8, h: 1.95, yaw: -54, pitch: 13 },
  front: { c: [.15, .82, -1.35], w: 2.6, h: 1.85, yaw: 5, pitch: 10 },
  wide: { c: [0, 2.75, 0], w: 10.4, h: 7.6, yaw: -7, pitch: 6 }
};

export async function createWorld(canvas, A, progress) {
  const R = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false });
  if (!R.capabilities.isWebGL2) throw Error('no webgl2');
  R.outputColorSpace = SRGBColorSpace; R.autoClear = true; R.info.autoReset = true;
  const gl = R.getContext(), scene = new Scene(), cam = new PerspectiveCamera(28, 1, .3, 120), U = {
    uT: { value: 0 }, uExp: { value: 1.42 }, uFire: { value: 1 }, uBulb: { value: 1 }, uGlow: { value: 1 }, uFog: { value: new Color(.050, .092, .225) }, uKey: { value: V3() }, uScale: { value: new Vector4() }, uSh: { value: new Matrix4() }, tSh: { value: null }, uCat: { value: new Vector4(0, 0, 0, .5) }, uCatK: { value: new Vector2(.6, 1) }, uBody: { value: [new Vector4(), new Vector4()] }, uVg: { value: V3(1, 1, .3) }
  };

  // ---------- unpack ----------
  await progress(.06); const room = unpack(A.bytes('room')); await progress(.16); const catP = unpack(A.bytes('cat')); await progress(.2);
  const H = room.head; U.uKey.value.set(...H.key); U.uScale.value.set(H.scale.rest, H.scale.key, H.scale.fire, H.scale.bulb);
  const names = ['d0', 'd1', 'lrest', 'lkey', 'lfire', 'lbulb'], tex = {}; let done = 0;
  await Promise.all(names.map(async n => {
    const im = await A.image(n), t = new Texture(im); t.colorSpace = NoColorSpace; t.flipY = false; const d = n[0] === 'd';
    t.format = d || n === 'lrest' ? RGBAFormat : RedFormat; t.wrapS = t.wrapT = d ? RepeatWrapping : ClampToEdgeWrapping; t.minFilter = d ? LinearMipmapLinearFilter : LinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = d; t.anisotropy = d ? Math.min(8, R.capabilities.getMaxAnisotropy()) : 1; t.needsUpdate = true; tex[n] = t; await progress(.2 + .25 * ++done / names.length);
  }));
  for (const n of names) { R.initTexture(tex[n]); await pause(); }
  await progress(.5);
  const mt = new DataTexture(new Float32Array(H.mats), 3, H.mats.length / 12, RGBAFormat, FloatType); mt.minFilter = mt.magFilter = NearestFilter; mt.needsUpdate = true;

  // ---------- the room, the town ----------
  const common = { ...U, tMat: { value: mt }, tD0: { value: tex.d0 }, tD1: { value: tex.d1 } }; let taps = 10; const roomMats = [];
  function roomGeo(k, g = new BufferGeometry()) {
    g.setIndex(new BufferAttribute(room.get(k + 'I'), 1)); g.setAttribute('position', new BufferAttribute(room.get(k + 'P', 4), 4, true)); g.setAttribute('normal', new BufferAttribute(room.get(k + 'N', 4), 4, true)); g.setAttribute('uv', new BufferAttribute(room.get(k + 'U'), 2));
    const m = room.get(k + 'M', 4), lm = k === 's'; if (!lm) { const f = room.get(k + 'F'); for (let i = 0; i < f.length / 2; i++) { m[i * 4 + 2] = f[i * 2]; m[i * 4 + 3] = f[i * 2 + 1]; } }
    g.setAttribute('aM', new BufferAttribute(m, 4)); g.setAttribute('aL', new BufferAttribute(room.get(k + 'L'), lm ? 2 : 4, true)); return g;
  }
  function roomMat(k) {
    const q = H.geo[k], m = new ShaderMaterial({ vertexShader: SH.roomVS, fragmentShader: SH.roomFS, side: k === 'f' || k === 'v' ? DoubleSide : 0, defines: { TAPS: taps, ...(k === 's' ? { LM: 1 } : {}) }, uniforms: { ...common, uLo: { value: V3(...q.lo) }, uSz: { value: V3(...q.sz) }, ...(k === 's' ? { tRest: { value: tex.lrest }, tKey: { value: tex.lkey }, tFire: { value: tex.lfire }, tBulb: { value: tex.lbulb } } : {}) } }); roomMats.push(m); return m;
  }
  for (const k of ['s', 'v']) { const m = new Mesh(roomGeo(k), roomMat(k)); m.frustumCulled = false; scene.add(m); await pause(); }
  await progress(.62);
  const firs = [[2.6, -7.4, 1.0], [6.9, -4.2, 1.3], [1.4, -12.2, 1.4], [6.9, -14.2, 1.5], [3.4, -19.5, 1.9], [5.2, -8.4, .8], [-6.6, -4.6, 1.25], [-7.9, -2.0, .95], [8.3, -1.6, 1.0], [-5.6, -8.0, 1.1], [-10.6, -4.6, 1.5], [10.9, -4.4, 1.55], [-6.9, -13.4, 1.5], [-6.0, .9, .8], [6.4, 1.0, .72], [-14, -9, 1.9], [14.5, -8.6, 1.9], [-11, -16.5, 2], [10.6, -17, 2.1], [-16, -3, 1.6], [16, -2.5, 1.7]];
  const fir = new InstancedMesh(roomGeo('f'), roomMat('f'), firs.length), M = new Matrix4(); firs.forEach(([x, z, s], i) => { M.makeRotationY(i * 1.9).scale(V3(s, s * (1 + .12 * Math.sin(i * 5)), s)); M.setPosition(x, -.28 - (Math.abs(x) > 9 ? .1 : 0), z + 60 * 0); fir.setMatrixAt(i, M); });
  // the fir was modelled at z = -60: bring it to the middle first
  fir.geometry.userData = {}; { const q = H.geo.f; roomMats[2].uniforms.uLo.value.set(q.lo[0], q.lo[1], q.lo[2] + 60); } fir.frustumCulled = false; scene.add(fir);
  const sky = new Mesh(new SphereGeometry(1, 32, 20), new ShaderMaterial({ vertexShader: SH.skyVS, fragmentShader: SH.skyFS, uniforms: U, side: BackSide, depthWrite: false })); sky.frustumCulled = false; sky.renderOrder = 5; scene.add(sky);

  // ---------- small lights, fire, snow, sparks: many copies of one square ----------
  const quads = (n, attrs) => { const g = new InstancedBufferGeometry(), p = new PlaneGeometry(1, 1); g.index = p.index; g.setAttribute('position', p.attributes.position); g.setAttribute('uv', p.attributes.uv); for (const k in attrs) g.setAttribute(k, new InstancedBufferAttribute(attrs[k][0], attrs[k][1])); g.instanceCount = n; return g; };
  const over = (vs, fs, uniforms) => new ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms, transparent: true, depthWrite: false, toneMapped: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor });
  const add = (m, o) => { m.frustumCulled = false; m.renderOrder = o; scene.add(m); return m; }, rnd = (n, k = 4) => { let s = 7; const a = new Float32Array(n * k); for (let i = 0; i < a.length; i++) { s = (s * 16807) % 2147483647; a[i] = s / 2147483647; } return a; };
  const nb = H.bulbs.length / 5, iP = new Float32Array(nb * 3), iK = new Float32Array(nb * 2); for (let i = 0; i < nb; i++) { iP.set(H.bulbs.slice(i * 5, i * 5 + 3), i * 3); iK.set(H.bulbs.slice(i * 5 + 3, i * 5 + 5), i * 2); }
  add(new Mesh(quads(nb, { iP: [iP, 3], iK: [iK, 2] }), over(SH.glowVS, SH.glowFS, U)), 12);
  for (const [x, z, w, h, s] of [[.15, -2.52, 1.12, .92, 0], [.12, -2.40, .98, .70, .37]]) { const m = new Mesh(new PlaneGeometry(w, h), over(SH.fireVS, SH.fireFS, { ...U, tD1: { value: tex.d1 }, uS: { value: s } })); m.position.set(x, .20 + h / 2, z); add(m, 8 + s); }
  // light in the air: around the fire, the lamp and the tree; the moon through the window
  let air; { const K = [[.15, .62, -1.95, 0, 2.1, 1.35, .20], [.15, .30, -1.45, 0, 1.9, .55, .10], [3.82, 2.12, -2.02, 1, 1.45, 1.25, .26], [-2.55, 1.5, -1.0, 2, 1.7, 1.9, .10], [-3.84, 1.08, 1.60, 1, .62, .62, .16]], n = K.length; air = add(new Mesh(quads(n, { aP: [new Float32Array(K.flatMap(k => k.slice(0, 3))), 3], aK: [new Float32Array(K.flatMap(k => k.slice(3))), 4] }), over(SH.airVS, SH.airFS, U)), 11); }
  { const p = [], q = [], ix = [], d = [-.42, -.60, 1], y0 = [3.05, 1.5]; for (let i = 0; i < 6; i++) { const y = lerp(y0[0], y0[1], (i + .5) / 6), t = y / .60; for (const [x, k] of [[2.05, 0], [3.6, 0], [2.05, 1], [3.6, 1]]) { p.push(x + d[0] * t * k, y * (1 - k), -2.98 + t * k); q.push((x - 2.05) / 1.55, k); } const a = i * 4; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(q), 2)); g.setIndex(ix); const m = over(SH.beamVS, SH.beamFS, U); m.side = DoubleSide; add(new Mesh(g, m), 10); }
  const snow = add(new Mesh(quads(520, { iS: [rnd(520), 4] }), over(SH.snowVS, SH.snowFS, U)), 9);
  const spark = add(new Mesh(quads(46, { iS: [rnd(46), 4] }), over(SH.sparkVS, SH.sparkFS, { uB: { value: 2 }, uSz: { value: 1 }, uO: { value: V3() } })), 14); spark.visible = false;
  await progress(.7);

  // ---------- the cat ----------
  const furT = (() => {                                                                      // tops of short hairs, seamless
    const n = 256, d = new Uint8Array(n * n * 4), g = 40, c = n / g, r = rnd(g * g);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let best = 0, tint = .5; const gx = Math.floor(x / c), gy = Math.floor(y / c); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = ((gx + i + g) % g + ((gy + j + g) % g) * g) * 4, cx = (gx + i + .15 + .7 * r[q]) * c, cy = (gy + j + .15 + .7 * r[q + 1]) * c, e = Math.hypot(x - cx, y - cy) / (c * .78), h = (.62 + .38 * r[q + 2]) * Math.sqrt(Math.max(0, 1 - e * e)); if (h > best) { best = h; tint = r[q + 3]; } } const o = (y * n + x) * 4; d[o] = best * 255; d[o + 1] = tint * 255; d[o + 3] = 255; }
    const t = new DataTexture(d, n, n, RGBAFormat, UnsignedByteType); t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  })();
  const C = { ...U, uR: { value: Array.from({ length: 6 }, () => V3()) }, uFB: { value: Array.from({ length: 6 }, () => new Vector2()) }, uKeyV: { value: 1 }, tD0: { value: tex.d0 }, tFur: { value: furT }, uShells: { value: 9 }, uLen: { value: .019 }, uWag: { value: 1 }, uEar: { value: new Vector2() }, uSway: { value: 0 }, uTintA: { value: new Color(.235, .012, .022) }, uTintB: { value: new Color(.64, .085, .098) }, uBlink: { value: 0 }, uHappy: { value: 0 }, uLook: { value: new Vector2() }, uLodK: { value: 1 } };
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
  await progress(.78);
  const S = H.spots; rim.position.set(S.box.p[0], 0, S.box.p[2]); rim.rotation.y = S.box.yaw * rad; const BELL = { sit: V3(.068, .362, .222), loaf: V3(.080, .212, .322) }, TAIL = V3(0, .37, -.27); let pose = '', at = 'tree';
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

  // the cat's own shadow in the light of the main lamp
  const shT = new WebGLRenderTarget(512, 512, { depthBuffer: true, minFilter: NearestFilter, magFilter: NearestFilter }); shT.depthTexture = new DepthTexture(512, 512, UnsignedIntType); shT.depthTexture.compareFunction = LessEqualCompare; shT.depthTexture.minFilter = shT.depthTexture.magFilter = LinearFilter; U.tSh.value = shT.depthTexture;
  const shC = new PerspectiveCamera(8.6, 1, 6, 20), bias = new Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  function shadow() {
    const c = cat.position; shC.position.copy(U.uKey.value); shC.lookAt(c.x + .05, c.y + .40, c.z - .05); shC.updateMatrixWorld(); const d = shC.position.distanceTo(c); shC.near = d - 1.4; shC.far = d + 3.2; shC.updateProjectionMatrix();
    U.uSh.value.copy(bias).multiply(shC.projectionMatrix).multiply(shC.matrixWorldInverse); cat.updateMatrixWorld(true); rim.updateMatrixWorld(true);
    for (const [s, m] of pairs) { let v = true; for (let o = m; o; o = o.parent) v = v && o.visible; s.visible = v; if (v) { s.matrix.copy(m.matrixWorld); s.matrixWorldNeedsUpdate = true; } }
    R.setRenderTarget(shT); R.clear(); R.render(casters, shC); R.setRenderTarget(null);
  }

  // light around the cat: at its places from their own probes, on the way from a net of probes over the floor
  const GR = H.grid, L6 = { r: new Float32Array(18), f: new Float32Array(6), b: new Float32Array(6), k: 0 };
  function lightOn(L) { const g = 1.14; for (let i = 0; i < 6; i++) { C.uR.value[i].set(L.r[i * 3] * g, L.r[i * 3 + 1] * g, L.r[i * 3 + 2] * g); C.uFB.value[i].set(L.f[i], L.b[i]); } C.uKeyV.value = L.k; }
  const flat3 = s => ({ r: s.rest.flat(), f: s.fire, b: s.bulb, k: s.key }), own = Object.fromEntries(Object.entries(S).map(([k, s]) => [k, flat3(s)]));
  function lightNet(x, y, z) {
    const [nx, nz, ny] = GR.n, fx = clamp((x - GR.o[0]) / GR.d, 0, nx - 1.001), fz = clamp((z - GR.o[2]) / GR.d, 0, nz - 1.001), fy = clamp((y - GR.o[1]) / GR.h, 0, .999), ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz; let sum = 0; L6.r.fill(0); L6.f.fill(0); L6.b.fill(0); L6.k = 0;
    for (let q = 0; q < 8; q++) { const a = q & 1, b = q >> 1 & 1, c = q >> 2, i = (c * nz + iz + b) * nx + ix + a, w = (a ? tx : 1 - tx) * (b ? tz : 1 - tz) * (c ? fy : 1 - fy) * GR.ok[i] + 1e-6; sum += w; for (let j = 0; j < 18; j++) L6.r[j] += w * GR.rest[i * 18 + j]; for (let j = 0; j < 6; j++) { L6.f[j] += w * GR.fire[i * 6 + j]; L6.b[j] += w * GR.bulb[i * 6 + j]; } L6.k += w * GR.key[i]; }
    for (let j = 0; j < 18; j++) L6.r[j] /= sum; for (let j = 0; j < 6; j++) { L6.f[j] /= sum; L6.b[j] /= sum; } L6.k /= sum; return L6;
  }
  function lightAt(...near) {                                                                  // near: [place, how much of its own light]
    const p = cat.position, L = lightNet(p.x, p.y + .3, p.z); for (const [k, w] of near) if (k && w > 0) { const O = own[k]; for (let j = 0; j < 18; j++) L.r[j] = lerp(L.r[j], O.r[j], w); for (let j = 0; j < 6; j++) { L.f[j] = lerp(L.f[j], O.f[j], w); L.b[j] = lerp(L.b[j], O.b[j], w); } L.k = lerp(L.k, O.k, w); } lightOn(L);
  }
  const rug = (x, z) => .060 * ss(1.045, .985, Math.hypot((x - .20) / 1.9, (z + .55) / 1.02));                                                     // height of the floor: the rug is thick
  function ground(x, y, z, r, k) { U.uCat.value.set(x, y, z, r); U.uCatK.value.set(k, 1); }
  function place(k) { at = k; const s = S[k]; cat.position.set(...s.p); cat.rotation.set(0, s.yaw * rad, 0); setPose(s.pose, k); lightOn(own[k]); ground(...s.p, s.pose === 'loaf' ? .46 : .40, .62); }

  const q3 = V3();
  // ---------- moves ----------
  let act = null, T = 0; const spring = { x: 0, v: 0 }, look = { x: 0, y: 0, tx: 0, ty: 0, on: 0 }, st = { blink: 0, next: 2.4, dbl: false, ear: 3.5, earT: -9, earS: 0, happy: 0, tHappy: 0, half: 0, tHalf: 0, cheer: 0 };
  const run = (dur, f) => new Promise(ok => { act = { t0: T, dur, f, ok }; });
  const happy = async () => {
    const y0 = cat.position.y; st.tHappy = 1; st.cheer = 1; spark.material.uniforms.uO.value.set(cat.position.x, cat.position.y + (pose === 'loaf' ? .5 : .75), cat.position.z + .1); spark.material.uniforms.uB.value = 0; spark.visible = true; st.spark = T;
    const small = at === 'tree' ? .35 : at === 'box' ? .5 : 1;
    await run(1.25, t => { const n = t * 2.5, i = Math.floor(n), q = n - i, on = i < 2; const h = on ? 4 * q * (1 - q) : 0; cat.position.y = y0 + h * (i ? .10 : .17) * small; spring.x = on ? lerp(-.10, .06, clamp(q * 3)) * (q < .12 || q > .88 ? 1 : h) * (q < .12 || q > .88 ? 1.2 : 1) : spring.x * .8; neck.rotation.z = Math.sin(t * Math.PI * 3) * .10; U.uCatK.value.x = .62 - .35 * h; });
    cat.position.y = y0; neck.rotation.z = 0; U.uCatK.value.x = .62;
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
  let gazeY = 0, DT = 1 / 60, going = false; const turnHead = (y, x) => { gazeY += (y - gazeY) * (1 - Math.exp(-DT * 7.5)); neck.rotation.set(x, gazeY, 0); };
  /* on the paws along a track */
  async function walk(tr, v, y0, near, last) {
    const pc = pace(tr.U, v, .26, last ? .24 : .30), g = gait(tr, pc.v), rung = {}, hy = y0 === null ? rug : () => y0; let t0 = T;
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
    const from = at; if (from === to) return goto(to, 1.6, inset); st.tHappy = 0; going = true; const A = S[from], B = S[to], pts = way(from, to), first = cat.rotation.y, end = B.yaw * rad, len = tripTime(from, to), v = clamp(len / 1.75, 1.2, 2.5), all = len / v + .85 + (inside(from) ? 1.0 : 0) + (inside(to) ? 1.05 : 0); goto(to, clamp(all * .72, 1.7, 3), inset, all * (inside(from) ? .16 : .08), true);
    await change(A.pose, from, true); at = '';
    let yaw = first; if (inside(from)) { const d = DOWN[from], f = faceTo([A.p[0], A.p[2]], d); await walk(track([[A.p[0], A.p[2]]], first, f, .12), 2.1, A.p[1], [from, from]); yaw = f; const n = faceTo(pts[0], pts[1]), dy = Math.atan2(Math.sin(n - yaw), Math.cos(n - yaw)); await leap(V3(d[0], rug(...d), d[1]), yaw + dy * .5, 0, [from, ''], from === 'box'); yaw = cat.rotation.y; }
    const e = pts.at(-1), up = inside(to), face = up ? faceTo(e, [B.p[0], B.p[2]]) : end; await walk(track(pts, yaw, face), v, null, [inside(from) ? '' : from, up ? '' : to], !up);
    if (up) { const d = Math.atan2(Math.sin(end - face), Math.cos(end - face)); await leap(V3(...B.p), face + d * (to === 'chair' ? .42 : 1), 0, ['', to], to === 'box'); await walk(track([[B.p[0], B.p[2]]], cat.rotation.y, end, .12), 2.1, B.p[1], [to, to], true); }
    at = to; await change(B.pose, to, false); neck.rotation.set(0, 0, 0); gazeY = 0; going = false; place(to); if (fly) await new Promise(ok => { fly.also = ok; });
  }

  // ---------- camera ----------
  const view = { c: V3(), yaw: 0, pitch: 0, d: 10, w: 1, h: 1 }; let fly = null, W = 1, HH = 1, ins = { top: 0, bottom: 0, left: 0, right: 0 }, target = 'wide', off = { x: 0, y: 0 };
  const dist = (w, h) => { const t = Math.tan(cam.fov * rad / 2), fh = Math.max(.25, (HH - ins.top - ins.bottom) / HH), fw = Math.max(.25, (W - ins.left - ins.right) / W); return Math.max(h / 2 / (t * fh), w / 2 / (t * W / HH * fw)); };
  const goal = k => { const v = VIEWS[k]; return { c: V3(...v.c), yaw: v.yaw * rad, pitch: v.pitch * rad, d: dist(v.w, v.h) + (k === 'wide' ? 2.6 : .4) }; };
  function setView(v) { Object.assign(view, { yaw: v.yaw, pitch: v.pitch, d: v.d }); view.c.copy(v.c); }
  function aim(sway) {
    const y = view.yaw + Math.sin(T * .31) * .0045 * sway, p = view.pitch + Math.sin(T * .23 + 1) * .003 * sway; cam.position.set(view.c.x + Math.sin(y) * Math.cos(p) * view.d, view.c.y + Math.sin(p) * view.d, view.c.z + Math.cos(y) * Math.cos(p) * view.d); cam.position.y = Math.max(.35, cam.position.y); cam.lookAt(view.c); cam.setViewOffset(W, HH, off.x, off.y, W, HH);
  }
  const offOf = i => ({ x: (i.right - i.left) / 2, y: (i.bottom - i.top) / 2 });
  function goto(k, dur = 1.8, inset, wait = 0, follow = false) {
    target = k; if (inset) ins = inset; const wide = k === 'wide'; fir.count = firs.length; if (!dur) { fly = null; off = offOf(ins); setView(goal(k)); return Promise.resolve(); } const a = { off: { ...off }, c: view.c.clone(), yaw: view.yaw, pitch: view.pitch, d: view.d }; return new Promise(ok => { const g = goal(k), far = a.c.distanceTo(g.c); fly = { a, k, t0: T + wait, dur, ok, follow, up: Math.min(1.6, far * .30) }; }).then(() => { fir.count = wide ? firs.length : 6; });
  }
  function flyStep() {
    if (!fly) return; const t = clamp((T - fly.t0) / fly.dur), e = ease(t) * .82 + t * t * (3 - 2 * t) * .18, a = fly.a, b = goal(fly.k), s = Math.sin(Math.PI * e); view.c.lerpVectors(a.c, b.c, e); if (fly.follow) { const w = .5 * s, p = cat.position; view.c.x = lerp(view.c.x, p.x, w); view.c.y = lerp(view.c.y, p.y + .6, w * .6); view.c.z = lerp(view.c.z, p.z, w); } view.yaw = lerp(a.yaw, b.yaw, e); view.pitch = lerp(a.pitch, b.pitch, e) + s * .03; view.d = Math.exp(lerp(Math.log(a.d), Math.log(b.d), e)) + s * fly.up; const o = offOf(ins); off = { x: lerp(a.off.x, o.x, e), y: lerp(a.off.y, o.y, e) }; if (t >= 1) { const f = fly; fly = null; f.ok(); f.also?.(); }
  }

  // ---------- quality: watches the real time of a frame ----------
  const LV = [{ px: 2, sh: 9, taps: 10, glow: 1 }, { px: 1.6, sh: 7, taps: 8, glow: 1 }, { px: 1.3, sh: 5, taps: 5, glow: .9 }, { px: 1, sh: 3, taps: 0, glow: .8 }]; let lv = 0, fixed = false, times = [], calm = 0;
  function quality(n) { lv = clamp(n, 0, 3); const q = LV[lv]; R.setPixelRatio(Math.min(q.px, window.devicePixelRatio || 1)); R.setSize(W, HH, false); { const p = R.getPixelRatio(); U.uVg.value.set(1 / (W * p), 1 / (HH * p), U.uVg.value.z); } for (const g of furs) g.instanceCount = q.sh; C.uShells.value = q.sh; U.uGlow.value = q.glow; air.visible = lv < 3; if (q.taps !== taps) { taps = q.taps; for (const m of roomMats) { m.defines.TAPS = taps; m.needsUpdate = true; } } times = []; calm = T + .8; }
  const seen = []; let slowCb = null, slowN = 0;
  function watch(dt) {
    if (fixed || T < calm || dt > 1.2) return; times.push(dt); if (times.length < 45 && (times.length < 7 || times.reduce((a, x) => a + x, 0) < 1.6)) return;
    const s = times.slice().sort((a, b) => a - b), m = s[s.length >> 1]; times = []; seen[lv] = m; const cap = x => x > .0315 && x < .0352;
    if (lv === 2 && cap(seen[0]) && cap(seen[1]) && cap(m)) { fixed = true; return quality(0); }                 // the iPad itself shows 30 frames (low power mode): keep the best picture
    if (m > .0215 && lv < 3) quality(lv + (m > .034 ? 2 : 1)); else if (lv === 3) { slowN = m > .13 ? slowN + 1 : 0; if (slowN > 1 && slowCb) { fixed = true; slowCb(); } }      // hopelessly slow: flat pictures
  }

  function resize(w, h, inset) { const vg = () => { const p = R.getPixelRatio(); U.uVg.value.set(1 / (w * p), 1 / (h * p), U.uVg.value.z); }; W = w; HH = h; ins = inset; const a = w / h; cam.aspect = a; cam.fov = a >= 1.15 ? 27 : lerp(40, 27, clamp((a - .45) / .7)); cam.updateProjectionMatrix(); R.setPixelRatio(Math.min(LV[lv].px, window.devicePixelRatio || 1)); R.setSize(w, h, false); vg(); if (!fly) { off = offOf(ins); setView(goal(target)); } }

  function frame(dt, real = dt) {
    T += dt; DT = dt; U.uT.value = T; const fl = 1 + .07 * Math.sin(T * 7.3) * Math.sin(T * 2.9 + 1) + .05 * Math.sin(T * 12.7 + 2) * Math.sin(T * 4.1); U.uFire.value = fl;
    st.cheer = Math.max(0, st.cheer - dt * .55); U.uBulb.value = 1 + .55 * Math.sin(Math.min(1, st.cheer) * Math.PI) ** 2;
    if (act) { const a = act, t = clamp((T - a.t0) / a.dur); a.f(t); if (t >= 1) { act = null; a.ok(); } }
    // breathing, blinking, ears, eyes
    const br = Math.sin(T * 1.9), s = spring.x; body.scale.set(1 - s * .55 + br * .004, 1 + s + br * .009, 1 - s * .55 + br * .006); st.happy += (st.tHappy - st.happy) * Math.min(1, dt * 10); st.half += (st.tHalf - st.half) * Math.min(1, dt * 12); C.uHappy.value = st.happy;
    if (T > st.next) { st.t = T; st.next = T + (st.dbl ? .32 : 2.6 + Math.random() * 3.4); st.dbl = !st.dbl && Math.random() < .22; } const bl = st.t ? T - st.t : 9; C.uBlink.value = Math.max(st.half * .45, bl < .26 ? Math.sin(clamp(bl / .26) * Math.PI) ** .6 : 0) * (1 - st.happy);
    if (T > st.ear) { st.earT = T; st.earS = Math.random() < .5 ? 0 : 1; st.ear = T + 4 + Math.random() * 5; } const er = T - st.earT, tw = er > 0 && er < .5 ? Math.sin(er * 25) * (1 - er * 2) : 0; C.uEar.value.set(st.earS ? 0 : tw, st.earS ? tw : 0).addScalar(st.half * -.5 + st.happy * .15);
    if (look.on < T) { look.tx = look.ty = 0; } const k = Math.min(1, dt * 7); look.x += (look.tx - look.x) * k; look.y += (look.ty - look.y) * k; C.uLook.value.set(look.x, look.y);
    if (!act) { neck.rotation.set(-look.y * .14 + br * .008, look.x * .26, 0); } else if (!going) neck.rotation.x = -look.y * .1;
    if (spark.visible) { const b = (T - st.spark) / 1.5; spark.material.uniforms.uB.value = b; if (b > 1) spark.visible = false; }
    swing.v += (-swing.a * 90 - swing.v * 3.2) * Math.min(dt, .03); swing.a = clamp(swing.a + swing.v * dt, -.7, .7); P.bell.rotation.set(swing.a * .4, 0, swing.a); C.uSway.value = swing.a;
    { const y = body.scale.y; q3.set(0, (pose === 'loaf' && at ? .17 : .26) * y, 0).applyMatrix4(cat.matrixWorld); U.uBody.value[0].set(q3.x, q3.y, q3.z, .20); q3.copy(neck.position); q3.y += .235; q3.applyMatrix4(cat.matrixWorld); U.uBody.value[1].set(q3.x, q3.y, q3.z, .27); }
    flyStep(); aim(fly ? 0 : 1); if (taps) shadow(); else cat.updateMatrixWorld(true); R.render(scene, cam); watch(real);
  }
  return {
    S, R, scene, cam, view, cat, goto, resize, frame, place, happy, no, travel, quality, steps(f) { stepCb = f; }, clearHappy() { st.tHappy = 0; }, slow(f) { slowCb = f; }, watch,
    get level() { return lv; }, fix(n) { fixed = true; quality(n); }, setTime(t) { T = t; },
    gaze(x, y) { q3.set(0, pose === 'loaf' ? .45 : .68, .2).applyMatrix4(cat.matrixWorld).project(cam); const cx = (q3.x * .5 + .5) * W, cy = (-q3.y * .5 + .5) * HH, m = Math.min(W, HH) * .45; look.tx = clamp((x - cx) / m, -1, 1); look.ty = clamp((cy - y) / m, -1, 1); look.on = T + 1.6; },
    where() { q3.set(0, pose === 'loaf' ? .36 : .5, 0).applyMatrix4(cat.matrixWorld).project(cam); return [(q3.x * .5 + .5) * W, (-q3.y * .5 + .5) * HH]; },
    compile: () => R.compileAsync ? R.compileAsync(scene, cam) : Promise.resolve(R.compile(scene, cam)), showAll(v) { for (const k in P) show(k, 1); spark.visible = v; if (!v) setPose(S[at].pose, at); }, setPose, lost: f => canvas.addEventListener('webglcontextlost', f), gl
  };
}
