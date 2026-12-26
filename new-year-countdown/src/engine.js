/* What every place of the town needs: the renderer, the camera and its flights, baked scenes, light for those who move, shadows, quality. */
import { WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, InstancedBufferGeometry, BufferAttribute, InstancedBufferAttribute, ShaderMaterial, Mesh, InstancedMesh, DataTexture, Texture, DepthTexture, WebGLRenderTarget, Vector3, Vector4, Matrix4, Color, PlaneGeometry, SphereGeometry, Sphere, Frustum,
  RGBAFormat, RedFormat, FloatType, NearestFilter, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, ClampToEdgeWrapping, NoColorSpace, SRGBColorSpace, LessEqualCompare, BackSide, DoubleSide, CustomBlending, AddEquation, OneFactor, OneMinusSrcAlphaFactor, UnsignedIntType } from 'three';
import * as SH from './shaders.js';
import { unpack, rnd, furTexture } from './unpack.js';

export const V3 = (a = 0, b = 0, c = 0) => new Vector3(a, b, c), rad = Math.PI / 180, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), pause = () => new Promise(r => setTimeout(r));
const ease = t => t * t * t * (t * (6 * t - 15) + 10), BIAS = new Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);

/* many copies of one square */
export const quads = (n, attrs) => { const g = new InstancedBufferGeometry(), p = new PlaneGeometry(1, 1); g.index = p.index; g.setAttribute('position', p.attributes.position); g.setAttribute('uv', p.attributes.uv); for (const k in attrs) g.setAttribute(k, new InstancedBufferAttribute(attrs[k][0], attrs[k][1])); g.instanceCount = n; return g; };
export const over = (vs, fs, uniforms, defines = {}) => new ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms, defines, transparent: true, depthWrite: false, toneMapped: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor });
export const add = (scene, m, o) => { m.frustumCulled = false; m.renderOrder = o; scene.add(m); return m; };

export async function createEngine(canvas, A, progress) {
  const R = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false });
  if (!R.capabilities.isWebGL2) throw Error('no webgl2');
  R.outputColorSpace = SRGBColorSpace; R.debug.checkShaderErrors = false; R.info.autoReset = true; R.autoClear = true;
  const cam = new PerspectiveCamera(28, 1, .3, 120), U = { uT: { value: 0 }, uExp: { value: 1.42 }, uRaw: { value: 0 }, uFire: { value: 1 }, uBulb: { value: 1 }, uGlow: { value: 1 }, uTaps: { value: 10 }, uFog: { value: new Color(.050, .092, .225) }, uVg: { value: V3(1, 1, .3) }, uShells: { value: 9 }, uDim: { value: 0 } };

  // ---------- pictures ----------
  const tex = {}; let taps = 10;
  async function picture(n, o = {}) {
    const im = await A.image(n), t = new Texture(im); t.colorSpace = NoColorSpace; t.flipY = false; t.format = o.one ? RedFormat : RGBAFormat; t.wrapS = t.wrapT = o.tile ? RepeatWrapping : ClampToEdgeWrapping; t.minFilter = o.tile ? LinearMipmapLinearFilter : LinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = !!o.tile; t.anisotropy = o.tile ? Math.min(8, R.capabilities.getMaxAnisotropy()) : 1; t.needsUpdate = true; await pause(); R.initTexture(t); im.close?.(); return t;                     // it is on the graphics card now: the unpacked picture is let go
  }
  await progress(.04); tex.d0 = await picture('d0', { tile: 1 }); await progress(.08); tex.d1 = await picture('d1', { tile: 1 }); await progress(.12); const fur = furTexture(), onQuality = [];

  /* one baked place: s = with a light map, v = light in the points, i = the rink, f = a fir that is planted many times.
     o: defines, uniforms, live (somebody walks here and throws a shadow), firs, both (sides) */
  async function place(name, o = {}, step = () => {}) {
    const pack = unpack(A.bytes(name)), H = pack.head, scene = new Scene(); await step(.25); await pause(); const maps = {}, lm = H.geo.s || H.geo.i;
    if (lm) for (const [i, k] of ['rest', 'key', 'fire', 'bulb'].entries()) { maps[k] = await picture(`${name}-${k}`, { one: k !== 'rest' }); await step(.25 + .1 * (i + 1)); }
    const mt = new DataTexture(new Float32Array(H.mats), 3, H.mats.length / 12, RGBAFormat, FloatType); mt.minFilter = mt.magFilter = NearestFilter; mt.needsUpdate = true;
    const u = { ...U, tMat: { value: mt }, tD0: { value: tex.d0 }, tD1: { value: tex.d1 }, tFur: { value: fur }, uKey: { value: V3(...H.key) }, uScale: { value: new Vector4(H.scale.rest, H.scale.key, H.scale.fire, H.scale.bulb) }, ...(lm ? { tRest: { value: maps.rest }, tKey: { value: maps.key }, tFire: { value: maps.fire }, tBulb: { value: maps.bulb } } : {}), ...o.uniforms }, set = { name, H, u, scene, mats: [], parts: {}, bulbs: null };
    if (o.live) Object.assign(u, { uSh: { value: new Matrix4() }, tSh: { value: null }, uShK: { value: 1 }, uShR: { value: .021 }, uCat: { value: Array.from({ length: o.live }, () => new Vector4()) }, uCatK: { value: .6 }, uBody: { value: [new Vector4(), new Vector4()] }, uFireAt: { value: V3(...(o.fire || [0, -9, 0])) } });
    const geo = k => {
      const g = new BufferGeometry(); g.setIndex(new BufferAttribute(pack.get(k + 'I'), 1)); g.setAttribute('position', new BufferAttribute(pack.get(k + 'P', 4), 4, true)); g.setAttribute('normal', new BufferAttribute(pack.get(k + 'N', 4), 4, true)); g.setAttribute('uv', new BufferAttribute(pack.get(k + 'U'), 2));
      const m = pack.get(k + 'M', 4), l = k === 's' || k === 'i'; if (!l) { const f = pack.get(k + 'F'); for (let i = 0; i < f.length / 2; i++) { m[i * 4 + 2] = f[i * 2]; m[i * 4 + 3] = f[i * 2 + 1]; } } g.setAttribute('aM', new BufferAttribute(m, 4)); g.setAttribute('aL', new BufferAttribute(pack.get(k + 'L'), l ? 2 : 4, true)); g.boundingSphere = new Sphere(V3(), 60); for (const q of [g.index, ...Object.values(g.attributes)]) q.onUpload(function () { this.array = null; }); return g;        // once on the graphics card, the copy in the memory is let go
    };
    const mat = (k, fs = SH.roomFS) => {
      const q = H.geo[k], l = k === 's' || k === 'i', m = new ShaderMaterial({ vertexShader: SH.roomVS, fragmentShader: fs, side: l ? 0 : DoubleSide, defines: { TAPS: o.live ? 10 : 0, ...(o.live ? { LIVE: 1, NC: o.live } : {}), ...(l ? { LM: 1 } : {}), ...o.defines }, uniforms: { ...u, uLo: { value: V3(...q.lo) }, uSz: { value: V3(...q.sz) } } }); set.mats.push(m); return m;
    };
    for (const k of ['s', 'v']) if (H.geo[k]) {
      const g = geo(k), m = mat(k), C = H.geo[k].cells; await pause();
      if (!C) { const q = new Mesh(g, m); q.frustumCulled = false; scene.add(q); set.parts[k] = [q]; }
      else set.parts[k] = C.map(([a, n, x, y, z, r]) => { const c = new BufferGeometry(); c.index = g.index; for (const t in g.attributes) c.setAttribute(t, g.attributes[t]); c.setDrawRange(a, n); c.boundingSphere = new Sphere(V3(x, y, z), r); const q = new Mesh(c, m); scene.add(q); return q; });
    }
    if (H.geo.i) { const q = new Mesh(geo('i'), mat('i', SH.iceFS)); q.frustumCulled = false; scene.add(q); set.parts.i = [q]; }
    await step(.8);
    const F = o.firs || H.firs?.map(f => ({ p: [f[0], f[1], f[2]], s: f[3] }));
    if (F) {                                                                                        // the fir was modelled at z = -60: it comes to the middle first
      const m = mat('f'), n = F.length, fir = new InstancedMesh(geo('f'), m, n), M = F.map(({ p, s }, i) => { const q = new Matrix4().makeRotationY(i * 1.9).scale(V3(s, s * (1 + .12 * Math.sin(i * 5)), s)); q.setPosition(...p); return q; }), B = F.map(({ p, s }) => new Sphere(V3(p[0], p[1] + 1.35 * s, p[2]), 1.75 * s)); m.uniforms.uLo.value.z += 60; fir.frustumCulled = false; scene.add(fir); let last = '';
      set.firs = (fr, keep) => { let k = 0, id = ''; for (let i = 0; i < n; i++) if ((!keep || keep(i)) && fr.intersectsSphere(B[i])) id += i + ','; if (id === last) return; last = id; for (const i of id.split(',')) if (i) fir.setMatrixAt(k++, M[i]); fir.count = k; fir.visible = k > 0; fir.instanceMatrix.needsUpdate = true; };
    }
    const nb = H.bulbs.length / 5; if (nb) { const iP = new Float32Array(nb * 3), iK = new Float32Array(nb * 2); for (let i = 0; i < nb; i++) { iP.set(H.bulbs.slice(i * 5, i * 5 + 3), i * 3); iK.set(H.bulbs.slice(i * 5 + 3, i * 5 + 5), i * 2); } set.bulbs = add(scene, new Mesh(quads(nb, { iP: [iP, 3], iK: [iK, 2] }), over(SH.glowVS, SH.glowFS, U)), 12); }
    if (o.snow) set.snow = add(scene, new Mesh(quads(o.snow, { iS: [rnd(o.snow), 4] }), over(SH.snowVS, SH.snowFS, U, o.defines)), 13);
    set.spark = add(scene, new Mesh(quads(46, { iS: [rnd(46), 4] }), over(SH.sparkVS, SH.sparkFS, { uB: { value: 2 }, uSz: { value: 1 }, uO: { value: V3() } })), 14); set.spark.visible = false; set.burst = (x, y, z, s = 1) => { const q = set.spark.material.uniforms; q.uO.value.set(x, y, z); q.uB.value = 0; q.uSz.value = s; set.spark.visible = true; set.sparkT = E.T; };
    await step(1); return set;
  }
  const sky = new Mesh(new SphereGeometry(1, 32, 20), new ShaderMaterial({ vertexShader: SH.skyVS, fragmentShader: SH.skyFS, uniforms: U, side: BackSide, depthWrite: false })); sky.frustumCulled = false; sky.renderOrder = 5;

  // ---------- light around those who move: a net of probes baked over the ground ----------
  function lightNet(G) {
    const L = { r: new Float32Array(18), f: new Float32Array(6), b: new Float32Array(6), k: 0 };
    return (x, h, z) => {
      const [nx, nz, ny] = G.n, fx = clamp((x - G.o[0]) / G.d, 0, nx - 1.001), fz = clamp((z - G.o[2]) / G.d, 0, nz - 1.001), fy = clamp((h - G.o[1]) / G.h, 0, .999), ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz; let sum = 0; L.r.fill(0); L.f.fill(0); L.b.fill(0); L.k = 0;
      for (let q = 0; q < 8; q++) { const a = q & 1, b = q >> 1 & 1, c = q >> 2, i = (c * nz + iz + b) * nx + ix + a, w = (a ? tx : 1 - tx) * (b ? tz : 1 - tz) * (c ? fy : 1 - fy) * G.ok[i] + 1e-6; sum += w; for (let j = 0; j < 18; j++) L.r[j] += w * G.rest[i * 18 + j]; for (let j = 0; j < 6; j++) { L.f[j] += w * G.fire[i * 6 + j]; L.b[j] += w * G.bulb[i * 6 + j]; } L.k += w * G.key[i]; }
      for (let j = 0; j < 18; j++) L.r[j] /= sum; for (let j = 0; j < 6; j++) { L.f[j] /= sum; L.b[j] /= sum; } L.k /= sum; return L;
    };
  }

  // ---------- cast shadows: the main lamp looks at the figures ----------
  function shadowMap(u, size, fov) {
    const t = new WebGLRenderTarget(size, size, { depthBuffer: true, minFilter: NearestFilter, magFilter: NearestFilter }); t.depthTexture = new DepthTexture(size, size, UnsignedIntType); t.depthTexture.compareFunction = LessEqualCompare; t.depthTexture.minFilter = t.depthTexture.magFilter = LinearFilter; u.tSh.value = t.depthTexture; R.setRenderTarget(t); R.clear(); R.setRenderTarget(null);        // it exists from the start: the shaders read it even when the quality leaves shadows out
    const c = new PerspectiveCamera(fov, 1, 6, 60);
    return (casters, at, pairs, r = 1.4, deep = 3.2) => {
      c.position.copy(u.uKey.value); c.lookAt(at); c.updateMatrixWorld(); const d = c.position.distanceTo(at); c.near = d - r - .4; c.far = d + deep; c.updateProjectionMatrix(); u.uSh.value.copy(BIAS).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
      for (const [s, m] of pairs) { let v = true; for (let o = m; o; o = o.parent) v = v && o.visible; s.visible = v; if (v) { s.matrix.copy(m.matrixWorld); s.matrixWorldNeedsUpdate = true; } } R.setRenderTarget(t); R.clear(); R.render(casters, c); R.setRenderTarget(null);
    };
  }

  // ---------- camera ----------
  const view = { c: V3(), yaw: 0, pitch: 0, d: 10, z: 1 }; let fly = null, W = 1, HH = 1, ins = { top: 0, bottom: 0, left: 0, right: 0 }, target = null, off = { x: 0, y: 0 };
  const dist = (w, h) => { const t = Math.tan(cam.fov * rad / 2), fh = Math.max(.25, (HH - ins.top - ins.bottom) / HH), fw = Math.max(.25, (W - ins.left - ins.right) / W); return Math.max(h / 2 / (t * fh), w / 2 / (t * W / HH * fw)); };
  /* a view with "tele" is seen from that far away through a longer lens */
  const goal = v => { const d = dist(v.w, v.h) + (v.more ?? .4); return { c: V3(...v.c), yaw: v.yaw * rad, pitch: v.pitch * rad, d: v.tele || d, z: v.tele ? v.tele / d : 1 }; }, offOf = i => ({ x: (i.right - i.left) / 2, y: (i.bottom - i.top) / 2 }), setView = v => { Object.assign(view, { yaw: v.yaw, pitch: v.pitch, d: v.d, z: v.z }); view.c.copy(v.c); };
  function aim(sway) { sway /= view.z; cam.zoom = view.z; const y = view.yaw + Math.sin(E.T * .31) * .0045 * sway, p = view.pitch + Math.sin(E.T * .23 + 1) * .003 * sway; cam.position.set(view.c.x + Math.sin(y) * Math.cos(p) * view.d, view.c.y + Math.sin(p) * view.d, view.c.z + Math.cos(y) * Math.cos(p) * view.d); cam.position.y = Math.max(.35, cam.position.y); cam.lookAt(view.c); cam.setViewOffset(W, HH, off.x, off.y, W, HH); cam.updateMatrixWorld(); }
  /* v: where to look; o: wait (seconds before the start), follow (gives a point that the camera keeps in sight), rise (how much higher the way goes) */
  function goto(v, dur = 1.8, inset, o = {}) {
    target = v; if (inset) ins = inset; const g = goal(v); if (!dur) { fly = null; off = offOf(ins); setView(g); return Promise.resolve(); } const far = view.c.distanceTo(g.c); return new Promise(ok => { fly = { a: { off: { ...off }, c: view.c.clone(), yaw: view.yaw, pitch: view.pitch, d: view.d, z: view.z }, v, t0: E.T + (o.wait || 0), dur, ok, follow: o.follow, rise: o.rise || 0, soft: o.soft || 0, up: Math.min(1.6, far * .30) }; });
  }
  /* to the tower and back the camera goes like a crane: straight through the air, first up (or last down), so that it passes over the roofs */
  const eye = v => V3(v.c.x + Math.sin(v.yaw) * Math.cos(v.pitch) * v.d, v.c.y + Math.sin(v.pitch) * v.d, v.c.z + Math.cos(v.yaw) * Math.cos(v.pitch) * v.d);
  function crane(a, b, e) {
    const p = eye(a), q = eye(b), up = q.y > p.y, y = lerp(p.y, q.y, up ? 1 - (1 - e) ** 1.9 : e ** 1.9); p.lerp(q, e); p.y = y; view.c.lerpVectors(a.c, b.c, e); view.c.y = lerp(a.c.y, b.c.y, up ? e ** 1.15 : 1 - (1 - e) ** 1.15); p.sub(view.c); view.d = p.length(); view.yaw = Math.atan2(p.x, p.z); view.pitch = Math.asin(p.y / view.d); view.z = view.d / Math.exp(lerp(Math.log(a.d / a.z), Math.log(b.d / b.z), e));
  }
  function flyStep() {
    if (!fly) return; const t = clamp((E.T - fly.t0) / fly.dur), e = ease(t) * .82 + t * t * (3 - 2 * t) * .18, a = fly.a, b = goal(fly.v), s = Math.sin(Math.PI * e), high = a.z !== b.z; if (high) crane(a, b, e); else { view.c.lerpVectors(a.c, b.c, e); view.c.y += s * fly.rise; if (fly.follow) { const w = .5 * s, p = fly.follow(); view.c.x = lerp(view.c.x, p.x, w); view.c.y = lerp(view.c.y, p.y, w * .6); view.c.z = lerp(view.c.z, p.z, w); }
    view.yaw = lerp(a.yaw, b.yaw, e); view.pitch = lerp(a.pitch, b.pitch, e) + s * .03; view.d = Math.exp(lerp(Math.log(a.d), Math.log(b.d), e)) + s * fly.up; view.z = b.z; } const o = offOf(ins); off = { x: lerp(a.off.x, o.x, e), y: lerp(a.off.y, o.y, e) }; if (t >= 1) { const f = fly; fly = null; f.ok(); f.also?.(); }
  }

  // ---------- quality: watches the real time of a frame ----------
  const LV = [{ px: 2, sh: 9, taps: 10, glow: 1 }, { px: 1.6, sh: 7, taps: 8, glow: 1 }, { px: 1.3, sh: 5, taps: 5, glow: .9 }, { px: 1, sh: 3, taps: 0, glow: .8 }]; let lv = 0, fixed = false, times = [], calm = 0;
  const vg = () => { const p = R.getPixelRatio(); U.uVg.value.set(1 / (W * p), 1 / (HH * p), U.uVg.value.z); };
  function quality(n) { lv = clamp(n, 0, 3); const q = LV[lv]; R.setPixelRatio(Math.min(q.px, window.devicePixelRatio || 1)); R.setSize(W, HH, false); vg(); U.uShells.value = q.sh; U.uGlow.value = q.glow; U.uTaps.value = taps = q.taps; for (const f of onQuality) f(q, lv); times = []; calm = E.T + .8; }
  /* children, snowman: one pack for all places */
  const packs = {}, pack = n => packs[n] ||= unpack(A.bytes(n));              // things that two places need are unpacked once
  let people = null, tom = null; const cat = () => tom ||= unpack(A.bytes('cat')); const figures = () => people ||= { pack: unpack(A.bytes('kids')), geos: {} };
  const seen = []; let slowCb = null, slowN = 0;
  function watch(dt) {
    if (fixed || E.T < calm || dt > 1.2) return; times.push(dt); if (times.length < 45 && (times.length < 7 || times.reduce((a, x) => a + x, 0) < 1.6)) return;
    const s = times.slice().sort((a, b) => a - b), m = s[s.length >> 1]; times = []; seen[lv] = m; const cap = x => x > .0315 && x < .0352;
    if (lv === 2 && cap(seen[0]) && cap(seen[1]) && cap(m)) { fixed = true; return quality(0); }                 // the iPad itself shows 30 frames (low power mode): keep the best picture
    if (m > .0215 && lv < 3) quality(lv + (m > .034 ? 2 : 1)); else if (lv === 3) { slowN = m > .13 ? slowN + 1 : 0; if (slowN > 1 && slowCb) { fixed = true; slowCb(); } }      // hopelessly slow: flat pictures
  }
  function resize(w, h, inset) { W = w; HH = h; ins = inset; const a = w / h; cam.aspect = a; cam.fov = a >= 1.15 ? 27 : lerp(40, 27, clamp((a - .45) / .7)); cam.updateProjectionMatrix(); R.setPixelRatio(Math.min(LV[lv].px, window.devicePixelRatio || 1)); R.setSize(w, h, false); vg(); for (const f of onQuality) f(LV[lv], lv); if (!fly && target) { off = offOf(ins); setView(goal(target)); } }

  const fr = new Frustum(), pm = new Matrix4(), E = {
    R, cam, U, A, tex, mats: [], onQuality, place, figures, cat, pack, lightNet, shadowMap, view, goto, goal, dist, quality, resize, watch, sky, T: 0, DT: 1 / 60, set: null,
    get taps() { return taps; }, get level() { return lv; }, get flying() { return !!fly; }, get flight() { return fly; }, get size() { return [W, HH]; }, get inset() { return ins; }, get target() { return target; }, calm(s) { calm = Math.max(calm, E.T + s); times = []; },
    fix(n) { fixed = true; quality(n); }, slow(f) { slowCb = f; },
    show(set) { E.set = set; set.scene.add(sky); },
    screen(p) { const q = p.clone().project(cam); return [(q.x * .5 + .5) * W, (-q.y * .5 + .5) * HH, q.z]; },
    frame(dt, real = dt) {
      const T = E.T += dt, set = E.set; E.DT = dt; U.uT.value = T; U.uFire.value = 1 + .07 * Math.sin(T * 7.3) * Math.sin(T * 2.9 + 1) + .05 * Math.sin(T * 12.7 + 2) * Math.sin(T * 4.1);
      if (set.spark.visible) { const b = (T - set.sparkT) / 1.5; set.spark.material.uniforms.uB.value = b; if (b > 1) set.spark.visible = false; }
      set.live?.(dt); flyStep(); aim(fly ? 0 : 1); fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); E.frustum = fr; set.firs?.(fr, set.keep); set.before?.(dt); R.render(set.scene, cam); watch(real);
    }
  };
  return E;
}
