// Renderer, scene, size, render-on-demand loop, context loss, statistics.
import * as THREE from 'three';
import { createPost } from './post.js';
import { createQuality } from './quality.js';

export function createStage({ canvas, agx, shadow = 'basic', maxPixelRatio = 2, maxPixels = 4.3e6 }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, depth: false, stencil: false, alpha: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;       // the final pass writes sRGB itself
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = { vsm: THREE.VSMShadowMap, pcf: THREE.PCFShadowMap, basic: THREE.BasicShadowMap }[shadow];   // basic = raw depth, light.js filters it itself (soft contact shadows)
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 4 / 3, .02, 40);
  const post = createPost(renderer, agx);
  const updaters = new Set(), resizers = new Set(), restorers = new Set(), contextListeners = new Set();
  let width = 0, height = 0, ratio = 1, sizeDirty = true, dirty = true, raf = 0, last = 0, drawnBefore = false, lost = false, paused = false, info = { calls: 0, triangles: 0 };

  const quality = createQuality(l => {
    post.limits.dof = l.dof; post.limits.ao = l.ao;
    scene.traverse(o => {
      if (!o.isLight || !o.castShadow) return;
      const full = o.userData.shadowSize ??= o.shadow.mapSize.x, s = full * l.shadow;
      if (o.shadow.mapSize.x !== s) { o.shadow.mapSize.setScalar(s); o.shadow.map?.dispose(); o.shadow.map = null; o.shadow.mapPass?.dispose(); o.shadow.mapPass = null; renderer.shadowMap.needsUpdate = true; }
    });
    stage.invalidate();
  });

  function resize() {
    sizeDirty = false;
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    const r = Math.min(devicePixelRatio || 1, maxPixelRatio, Math.sqrt(maxPixels / (w * h)));
    if (w === width && h === height && r === ratio) return;
    width = w; height = h; ratio = r;
    renderer.setPixelRatio(r); renderer.setSize(w, h, false);
    const s = renderer.getDrawingBufferSize(new THREE.Vector2()); post.setSize(s.x, s.y);
    for (const f of resizers) f(w, h);
  }
  function draw() {
    if (lost) return;
    if (sizeDirty) resize();
    dirty = false; info = post.render(scene, camera);
  }
  function frame(now) {
    raf = 0; if (lost || paused) return;
    const gap = now - last, dt = drawnBefore ? Math.min(gap / 1000, .05) : 1 / 60; last = now;
    let moving = post.update(dt);
    for (const f of updaters) moving = f(dt) || moving;
    if (moving || dirty || sizeDirty) { if (drawnBefore) quality.sample(gap); draw(); }
    drawnBefore = moving;
    if (moving || dirty) schedule(); else quality.rest();
  }
  const schedule = () => { if (!raf && !lost && !paused) raf = requestAnimationFrame(frame); };

  const onLost = e => { e.preventDefault(); lost = true; cancelAnimationFrame(raf); raf = 0; for (const f of contextListeners) f(false); };
  const onRestored = () => {                               // three has rebuilt its own state in an earlier listener
    lost = false; drawnBefore = false; renderer.shadowMap.needsUpdate = true;
    for (const f of restorers) f(); for (const f of contextListeners) f(true); stage.invalidate();
  };
  canvas.addEventListener('webglcontextlost', onLost); canvas.addEventListener('webglcontextrestored', onRestored);
  const ro = new ResizeObserver(() => { sizeDirty = true; schedule(); }); ro.observe(canvas);

  const stage = {
    renderer, scene, camera, post, quality,
    get size() { return { width, height, ratio }; },
    /** ask for one more frame; shadows: true also redraws the shadow maps (needed whenever a caster or light moved) */
    invalidate({ shadows = false } = {}) { dirty = true; if (shadows) renderer.shadowMap.needsUpdate = true; schedule(); },
    /** fn(dt) -> true while it still moves. Returns a remover. */
    addUpdater(fn) { updaters.add(fn); schedule(); return () => updaters.delete(fn); },
    onResize(fn) { resizers.add(fn); if (width) fn(width, height); return () => resizers.delete(fn); },
    /** GPU-only results (PMREM, baked targets) must be rebuilt here after a lost context */
    onRestore(fn) { restorers.add(fn); return () => restorers.delete(fn); },
    onContext(fn) { contextListeners.add(fn); },
    pause(on) { paused = on; drawnBefore = false; if (!on) stage.invalidate(); },
    renderNow() { draw(); },
    /** all programs ready before the first visible frame, for the output format they are really drawn in */
    async compile() {
      if (sizeDirty) resize();
      renderer.setRenderTarget(post.sceneTarget());
      const p = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); post.compile();
      await p; draw();                                     // behind the loading view: shadow programs, texture uploads
    },
    /** short dissolve from the present picture to whatever change() sets up */
    crossfade(change, ms = 380) {
      draw();                                              // same task: the drawing buffer is still readable
      const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; c.className = 'fade-copy';
      c.getContext('2d').drawImage(canvas, 0, 0); canvas.after(c); change(); draw(); stage.invalidate();
      const a = c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-in-out', fill: 'forwards' });
      const end = () => { c.width = c.height = 0; c.remove(); }; a.onfinish = end; a.oncancel = end;
    },
    stats() {
      const geo = new Set(), tex = new Set(); let shadowBytes = 0;
      const addTex = t => { if (t?.isTexture) tex.add(t); };
      const scan = m => { for (const k in m) addTex(m[k]); for (const k in m.uniforms ?? {}) [].concat(m.uniforms[k].value).forEach(addTex); for (const u of m.userData.textures ?? []) addTex(u); };
      addTex(scene.environment); addTex(scene.background);
      scene.traverse(o => {
        if (o.geometry) geo.add(o.geometry); if (o.material) [].concat(o.material).forEach(scan); addTex(o.boneTexture); addTex(o.skeleton?.boneTexture);
        if (o.isLight && o.castShadow && o.shadow) shadowBytes += o.shadow.mapSize.x * o.shadow.mapSize.y * (shadow === 'vsm' ? 12 : 4);
      });
      let geoBytes = 0, texBytes = 0; const seen = new Set();
      for (const g of geo) for (const a of [g.index, ...Object.values(g.attributes), ...Object.values(g.morphAttributes).flat()]) {
        const arr = a?.isInterleavedBufferAttribute ? a.data.array : a?.array; if (arr && !seen.has(arr)) { seen.add(arr); geoBytes += arr.byteLength; }
      }
      for (const t of tex) texBytes += textureBytes(t);
      const mb = b => +(b / 1048576).toFixed(1), s = renderer.getDrawingBufferSize(new THREE.Vector2());
      return { size: [s.x, s.y], triangles: info.triangles, drawCalls: info.calls, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries, programs: renderer.info.programs.length, quality: quality.level,
        gpuMB: { total: mb(geoBytes + texBytes + shadowBytes + post.memory() + s.x * s.y * 8), geometry: mb(geoBytes), textures: mb(texBytes), shadows: mb(shadowBytes), targets: mb(post.memory() + s.x * s.y * 8) } };
    },
    dispose() {
      cancelAnimationFrame(raf); lost = true; ro.disconnect(); canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', onRestored);
      disposeTree(scene); post.dispose(); renderer.dispose();
    },
  };
  return stage;
}

function textureBytes(t) {
  if (t.mipmaps?.length && t.mipmaps[0].data) return t.mipmaps.reduce((n, m) => n + m.data.byteLength, 0);
  const i = t.image ?? {}, d = i.data; if (d?.byteLength) return d.byteLength * (t.generateMipmaps ? 4 / 3 : 1);
  const per = t.type === THREE.HalfFloatType ? 8 : t.type === THREE.FloatType ? 16 : 4;
  return (i.width || 0) * (i.height || 0) * (i.depth || 1) * per * (t.generateMipmaps ? 4 / 3 : 1);
}

/** removes an object and frees its geometries, materials and textures (keep: textures shared with others) */
export function disposeTree(root, keep = new Set()) {
  root.traverse(o => {
    o.geometry?.dispose(); o.shadow?.dispose?.(); o.skeleton?.dispose();
    for (const m of o.material ? [].concat(o.material) : []) {
      for (const k in m) if (m[k]?.isTexture && !keep.has(m[k])) { m[k].dispose(); m[k].image?.close?.(); }
      for (const k in m.uniforms ?? {}) { const t = m.uniforms[k].value; if (t?.isTexture && !keep.has(t)) t.dispose(); }
      m.dispose();
    }
  });
  root.removeFromParent();
}
