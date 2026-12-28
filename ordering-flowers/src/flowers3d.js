// The 3D flowers: five vases and one bouquet that grows piece by piece. A finger turns them.
const Flowers = (() => {
  const T = window.THREE, box = document.getElementById('viewer'), canvas = document.getElementById('stage'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const NAMES = ['carnations', 'sunflowers', 'daisies', 'tulips', 'roses'], PARTS = [...NAMES, 'paper', 'ribbon'];
  // exposure, contrast, soft shadows between the petals
  const TONE = { carnations: [1.06, .18, .8], sunflowers: [1.02, .12, .9], daisies: [1.05, .16, .85], tulips: [.96, .27, 1.25], roses: [1.08, .18, .7], bouquet: [1.04, .18, .8] };
  const PAINT = { carnations: [.56, .73, .745, .42], sunflowers: [.60, .695, .80, .4], daisies: [.735, .775, .655, .4], tulips: [.915, .895, .87, .3], roses: [.90, .875, .85, .3], bouquet: [0, 0, 0, 0] };      // the walls have the colours of the photographs
  const TINT = { carnations: [1.03, 1.06, 1.12], tulips: [.94, 1, 1] };      // nearer to the photograph on the first page
  let R, cam, shadowCam, near, shadow, rt, wallScene, copyScene, flowers, glasses, mat, vaseMat, wallMat, depthMat, ready = null, failed = false, raf = 0, token = 0;
  let plant = null, vase = null, gift = false, lift = 1, angle = 0, pitch = 0, spin = 0, held = null, introAt = 0, bloomAt = 0, coarse = false, slow = 0, slowTill = 0, last = 0, smallShadow = null;
  const cache = new Map(), piece = PARTS.map(() => ({ at: 0, want: 0, t0: 0 }));

  async function decode(name, glass) {
    const b = Uint8Array.from(atob(MEDIA.models[name]), c => c.charCodeAt(0)), buf = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), data = new DataView(buf), bytes = new Uint8Array(buf);
    const count = data.getUint32(0, true), n = data.getUint32(4, true), parts = [], idx = [], P = new Float32Array(3 * n), N = new Float32Array(3 * n), C = new Uint8Array(3 * n), uv = new Float32Array(2 * n), kind = new Uint8Array(n); let v = 0;
    for (let a = 0; a < count; a++) {
      const o = 8 + a * 6, rows = data.getUint16(o, true), cols = data.getUint16(o + 2, true), flip = data.getUint8(o + 4), part = data.getUint8(o + 5); parts.push([rows, cols, flip]);
      for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const c = v++; kind[c] = part; uv[c * 2] = i / rows; uv[c * 2 + 1] = j / cols; if (i && j) { const A = c - cols - 2, B = c - 1, D = c - cols - 1; flip ? idx.push(D, c, B, D, B, A) : idx.push(A, B, c, A, c, D); } }
    }
    let o = 8 + count * 6; const tint = TINT[name.replace('bouquet_', '')];
    for (let j = 0; j < 3; j++) { let s = 0; for (let i = 0; i < n; i++) { s = ((s + bytes[o + i] + (bytes[o + n + i] << 8)) << 16) >> 16; P[i * 3 + j] = s / 6400; } o += 2 * n; }
    for (let j = 0; j < 3; j++) { let s = 0; for (let i = 0; i < n; i++) { s = ((s + bytes[o + i]) << 24) >> 24; N[i * 3 + j] = s / 127; } o += n; }
    if (!glass) for (let j = 0; j < 3; j++) { let s = 0; for (let i = 0; i < n; i++) { s = (s + bytes[o + i]) & 255; C[i * 3 + j] = tint && kind[i] === 1 ? Math.min(255, s * tint[j]) : s; } o += n; }
    const g = new T.BufferGeometry(); g.userData.parts = parts; g.setIndex(idx); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3));
    if (!glass) { g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('color', new T.BufferAttribute(C, 3, true)); g.setAttribute('kind', new T.BufferAttribute(kind, 1)); }
    return new T.Mesh(g, glass ? vaseMat : mat);
  }
  const depthRT = n => { const r = new T.WebGLRenderTarget(n, n, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }); r.depthTexture = new T.DepthTexture(n, n, T.UnsignedIntType); return r; };
  async function init() {
    if (!T || !window.DecompressionStream) throw Error('no 3D here');
    R = new T.WebGLRenderer({ canvas, alpha: false, antialias: true, powerPreference: 'high-performance' }); if (!R.capabilities.isWebGL2) throw Error('no WebGL2'); R.autoClear = false;
    R.debug.onShaderError = (gl, p, a, b) => { console.error(gl.getShaderInfoLog(a), gl.getShaderInfoLog(b)); fail(); };
    cam = new T.OrthographicCamera(-3, 3, 3, -3, .05, 90); cam.position.set(0, 3.98, 15); cam.lookAt(0, 2.1, 0);
    const sun = new T.Vector3(-4.3, 6.8, 4.2); shadowCam = new T.OrthographicCamera(-3.3, 3.3, 3.3, -3.3, .1, 18); shadowCam.position.copy(sun).add(new T.Vector3(0, 2.1, 0)); shadowCam.lookAt(0, 2.1, 0); shadowCam.updateMatrixWorld(true);
    shadow = depthRT(1536); near = depthRT(8); rt = new T.WebGLRenderTarget(8, 8, { depthBuffer: true, samples: Math.min(4, R.capabilities.maxSamples) });
    const wall = await new T.TextureLoader().loadAsync('data:image/webp;base64,' + MEDIA.pictures.wall), plane = m => { const s = new T.Scene(), q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); return s; }, flat = { vertexShader: quadVS, depthTest: false, depthWrite: false };
    wallMat = new T.ShaderMaterial({ ...flat, fragmentShader: wallFS, uniforms: { tex: { value: wall }, foot: { value: new T.Vector2() }, unit: { value: new T.Vector2() }, aspect: { value: 1 }, paint: { value: new T.Vector4() } } }); wallScene = plane(wallMat);
    copyScene = plane(new T.ShaderMaterial({ ...flat, fragmentShader: 'uniform sampler2D tex;varying vec2 coord;void main(){gl_FragColor=texture2D(tex,coord);}', uniforms: { tex: { value: rt.texture } } }));
    mat = new T.ShaderMaterial({ vertexShader: vShader, fragmentShader: fShader, vertexColors: true, side: T.DoubleSide, uniforms: { sunlight: { value: sun }, depthTex: { value: shadow.depthTexture }, nearTex: { value: near.depthTexture }, pixel: { value: new T.Vector2() }, reach: { value: new T.Vector2() }, tone: { value: new T.Vector3(1, .2, 1) }, shadowMatrix: { value: new T.Matrix4().multiplyMatrices(shadowCam.projectionMatrix, shadowCam.matrixWorldInverse) } } });
    depthMat = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false });
    vaseMat = new T.ShaderMaterial({ vertexShader: glassVS, fragmentShader: glassFS, side: T.DoubleSide, uniforms: { screen: { value: new T.Vector2() }, shift: { value: new T.Vector2() }, back: { value: rt.texture }, up: { value: new T.Vector3(0, 1, 0) } } });
    flowers = new T.Scene(); glasses = new T.Scene();
  }
  const start = () => ready ??= init(), fail = e => { if (e) console.warn(e); failed = true; plant = vase = null; box.classList.remove('live'); };
  const get = i => { if (!cache.has(i)) cache.set(i, i < 5 ? Promise.all([decode(NAMES[i], false), decode(NAMES[i] + '_vase', true)]) : Promise.all(PARTS.map(n => decode('bouquet_' + n, false)))); return cache.get(i); };

  // On a tablet that misses frames only the moving flowers are drawn with fewer triangles; a still picture is always full.
  const light = g => {
    if (g.userData.light) return; let off = 0; const ind = [];
    for (const [m, n, flip] of g.userData.parts) { const a = m >= 12 ? Math.ceil(m / 3) : m >= 8 ? Math.ceil(m / 2) : m >= 5 ? 3 : 2, b = n >= 70 ? Math.ceil(n / 3) : n >= 30 ? Math.ceil(n / 2.5) : n >= 14 ? Math.ceil(n / 2.7) : n >= 8 ? Math.ceil(n / 2) : n >= 5 ? 3 : 2; for (let i = 0; i < a; i++) { const p = off + Math.round(i * m / a) * (n + 1), q = off + Math.round((i + 1) * m / a) * (n + 1); for (let j = 0; j < b; j++) { const c = Math.round(j * n / b), d = Math.round((j + 1) * n / b); flip ? ind.push(p + d, q + d, q + c, p + d, q + c, p + c) : ind.push(p + c, q + c, q + d, p + c, q + d, p + d); } } off += (m + 1) * (n + 1); }
    g.userData.full = g.index; g.userData.light = new T.BufferAttribute(new (off > 65535 ? Uint32Array : Uint16Array)(ind), 1);
  };
  function quality(now, moving) {
    if (last && moving && now - last > 52 && now - last < 1600) slow++; else if (last && moving && now - last < 31) slow = Math.max(0, slow - .2); last = moving ? now : 0; if (slow >= 2) { slowTill = now + 38000; slow = 0; }
    const fast = moving && now < slowTill; for (const m of gift ? plant.children : [plant, vase]) { const g = m.geometry; if (fast) light(g); if (g.userData.light) g.setIndex(fast ? g.userData.light : g.userData.full); }
    if (fast && !smallShadow) smallShadow = depthRT(496); if (coarse !== fast) { coarse = fast; rt.samples = coarse ? 0 : Math.min(4, R.capabilities.maxSamples); rt.dispose(); pixels(); } return fast ? smallShadow : shadow;
  }
  function pixels() {
    if (!plant) return; const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; R.setPixelRatio(coarse ? Math.min(1, 530 / Math.max(w, h)) : Math.min(devicePixelRatio || 1, 2, 1400 / Math.max(w, h))); R.setSize(w, h, false); rt.setSize(canvas.width, canvas.height); near.setSize(Math.ceil(canvas.width * .7), Math.ceil(canvas.height * .7)); vaseMat.uniforms.screen.value.set(canvas.width, canvas.height); mat.uniforms.pixel.value.set(1 / canvas.width, 1 / canvas.height);
  }
  const ask = () => { if (!raf && plant && !failed && box.isConnected && !box.closest('[hidden]')) raf = requestAnimationFrame(paint); };
  const LEAN = [-.9, -.143, .54, 1.03, 1.3], ease = t => t * t * (3 - 2 * t), clamp = t => Math.max(0, Math.min(1, t));
  function place(now) {      // every piece of the bouquet on its way: a flower comes down into the paper, the paper opens, the ribbon ties itself
    let busy = false;
    plant.children.forEach((m, i) => {
      const p = piece[i], long = i < 5 ? 1000 : i === 5 ? 750 : 620; if (p.want && p.at < 1) { p.at = calm.matches ? 1 : clamp((now - p.t0) / long); if (p.at < 1) busy = true; }
      const e = ease(p.at), o = 1 - e; m.visible = p.at > .001;
      if (i < 5) { m.rotation.set(.12 * o, LEAN[i] * .16 * o, -LEAN[i] * .16 * o); m.position.set(LEAN[i] * .5 * o, 1.9 * o * (1 - .25 * Math.sin(p.at * Math.PI)), -.1 * o); m.scale.setScalar(1 - .22 * o); }
      else if (i === 5) { m.scale.set(1 - .86 * o, 1 - .46 * o, 1 - .86 * o); m.position.set(0, -.5 * o, 0); m.rotation.set(0, -.65 * o, 0); }
      else { const s = Math.max(.001, 1 - .96 * (1 - p.at) ** 2 + Math.sin(Math.PI * p.at) * .1); m.scale.setScalar(s); m.position.set(0, 1.12 * (1 - s), .56 * (1 - s)); }
    }); lift = ease(Math.max(...piece.slice(0, 5).map(p => p.at))); return busy;
  }
  function paint(now) {
    raf = 0; if (!plant || failed) return; let up = 0;
    if (bloomAt) { const t = clamp((now - bloomAt) / 870); up = Math.sin(t * Math.PI) * (1 - t * .26); if (t >= 1) bloomAt = 0; }
    const busy = gift && place(now), moving = !!(busy || bloomAt || held || (introAt && now - introAt < 1050) || (!calm.matches && Math.abs(spin) > .0009)), sh = quality(now, moving);
    const aspect = canvas.width / canvas.height, unit = Math.max(5.0, 3.86 / aspect) / (1 + .07 * up); let intro = 0; if (introAt) { const d = Math.min(1, (now - introAt) / 1050); intro = -.37 * (1 - d) ** 3; if (d >= 1) introAt = 0; }
    cam.top = unit / 2; cam.bottom = -unit / 2; cam.right = unit * aspect / 2; cam.left = -cam.right; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    const c = new T.Vector3(0, 2.12, 0); for (const m of [plant, vase]) { m.rotation.set(pitch, angle + intro + .11 * up, 0, 'XYZ'); m.position.copy(c).sub(c.clone().applyQuaternion(m.quaternion)); if (gift && m === plant) m.position.y -= .36 * (1 - lift); }
    const foot = vase.localToWorld(new T.Vector3(0, .018, 0)).project(cam); wallMat.uniforms.aspect.value = aspect; wallMat.uniforms.foot.value.set(.5 + .5 * foot.x, .5 + .5 * foot.y); wallMat.uniforms.unit.value.set(unit * aspect, unit); vaseMat.uniforms.shift.value.set(5 / (unit * aspect), 5 / unit);
    mat.uniforms.depthTex.value = sh.depthTexture; mat.uniforms.reach.value.set(.2 / (unit * aspect), .2 / unit);
    flowers.overrideMaterial = depthMat; R.setRenderTarget(sh); R.clear(); R.render(flowers, shadowCam); R.setRenderTarget(near); R.clear(); R.render(flowers, cam); flowers.overrideMaterial = null;
    R.setRenderTarget(rt); R.clear(); R.render(wallScene, cam); R.render(flowers, cam); R.setRenderTarget(null); R.clear(); R.render(copyScene, cam); if (!gift) R.render(glasses, cam);
    if (failed) return; box.classList.add('live'); if (!held && Math.abs(spin) > .0009 && !calm.matches) { angle += spin; spin *= .9; ask(); } if (busy || introAt || bloomAt || coarse) ask();
  }
  const rest = () => { angle = pitch = spin = introAt = bloomAt = 0; held = null; last = 0; if (raf) cancelAnimationFrame(raf); raf = 0; };
  async function show(i) {      // 0–4 a vase, 5 the bouquet
    const me = ++token; rest(); plant = vase = null; box.classList.remove('live'); if (failed) return;
    try {
      await start(); const got = await get(i); if (me !== token || failed) return; flowers.clear(); glasses.clear(); gift = i === 5;
      if (gift) { plant = new T.Group(); plant.add(...got); vase = new T.Group(); } else { [plant, vase] = got; glasses.add(vase); } flowers.add(plant); mat.uniforms.tone.value.set(...TONE[gift ? 'bouquet' : NAMES[i]]); wallMat.uniforms.paint.value.set(...PAINT[gift ? 'bouquet' : NAMES[i]]);
      introAt = calm.matches ? 0 : performance.now(); pixels(); ask();
    } catch (e) { fail(e); }
  }
  // a finger on the picture turns it, and it rolls on a little
  box.addEventListener('move', q => { const e = q.detail; if (!plant) return; if (e.type === 'pointerdown' || !held) { held = [e.clientX, e.clientY]; introAt = spin = 0; return ask(); } const dx = e.clientX - held[0], dy = e.clientY - held[1]; held = [e.clientX, e.clientY]; angle += dx * .012; spin = Math.max(-.09, Math.min(.09, dx * .005)); pitch = Math.max(-.35, Math.min(.5, pitch + dy * .005)); ask(); });
  box.addEventListener('drop', () => { held = null; ask(); });
  canvas.addEventListener('webglcontextlost', () => box.classList.remove('live')); canvas.addEventListener('webglcontextrestored', () => setTimeout(() => { pixels(); ask(); }, 60));
  new ResizeObserver(() => { pixels(); ask(); }).observe(box);
  return {
    show, bloom() { if (!calm.matches && plant) { bloomAt = performance.now(); ask(); } },
    piece(i, fast) { const p = piece[i]; if (p.want) return; p.want = 1; p.at = fast ? 1 : 0; p.t0 = performance.now(); ask(); }, empty() { piece.forEach(p => { p.at = p.want = p.t0 = 0; }); ask(); },
    async warm() { try { await start(); for (let i = 0; i < 6; i++) { await get(i); await new Promise(r => setTimeout(r, 30)); } } catch (e) { fail(e); } },
    get live() { return box.classList.contains('live'); }, get failed() { return failed; }, turn(a, p = 0) { angle = a; pitch = p; introAt = spin = 0; ask(); }, get angle() { return angle; }, tone(v) { mat.uniforms.tone.value.set(...v); ask(); }
  };
})();
