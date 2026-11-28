/* WebGL world: renderer, post-processing (bloom + grade), cinematic camera, scene switching */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LOW, pruneShadows } from './quality.js';

const Grade = {
  uniforms: { tDiffuse: { value: null }, uVig: { value: .32 }, uTint: { value: new THREE.Color(1, 1, 1) }, uTime: { value: 0 }, uGrain: { value: .025 }, uSat: { value: 1.08 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uVig,uTime,uGrain,uSat; uniform vec3 uTint; varying vec2 vUv;
    void main(){ vec4 c=texture2D(tDiffuse,vUv); vec2 d=(vUv-.5)*vec2(1.15,1.); float v=smoothstep(.85,.25,length(d));
      c.rgb*=mix(1.-uVig,1.,v); c.rgb*=uTint; float l=dot(c.rgb,vec3(.2126,.7152,.0722)); c.rgb=mix(vec3(l),c.rgb,uSat);
      float n=fract(sin(dot(vUv*vec2(1273.1,927.7)+uTime*7.,vec2(12.9898,78.233)))*43758.5453); c.rgb+=(n-.5)*uGrain; gl_FragColor=c; }`
};

export class World {
  constructor(canvas, builders) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: LOW, powerPreference: 'high-performance' }); this.direct = LOW;
    this.maxPR = Math.min(window.devicePixelRatio || 1, LOW ? 1.4 : 1.5); this.pr = LOW ? Math.min(1.1, this.maxPR) : this.maxPR; r.setPixelRatio(this.pr);
    /* production: don't stall on getProgramInfoLog after every shader link (very slow in Safari on iPad) */
    r.debug.checkShaderErrors = new URLSearchParams(location.search).has('debug');
    r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = true; r.shadowMap.type = LOW ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
    this.shadowEvery = LOW ? 3 : 2;   /* shadow map is redrawn every N-th frame (only the kids move) */
    this.cam = new THREE.PerspectiveCamera(36, 1, .05, 3000);
    if (!LOW) {   /* desktop: HDR composer with bloom + colour grade; iPad renders in one direct pass */
      const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: LOW ? 2 : 4 });
      this.composer = new EffectComposer(r, rt);
      this.rp = new RenderPass(new THREE.Scene(), this.cam); this.composer.addPass(this.rp);
      this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .5, .55, .9); this.composer.addPass(this.bloom);
      this.composer.addPass(new OutputPass());
      this.grade = new ShaderPass(Grade); this.composer.addPass(this.grade); if (LOW) this.grade.uniforms.uGrain.value = 0;
    }
    this.pmrem = new THREE.PMREMGenerator(r);
    /* iPad: no PBR environment map — smaller shaders that compile and draw faster */
    this.roomEnv = LOW ? null : this.pmrem.fromScene(new RoomEnvironment(), .04).texture;
    this.builders = builders; this.cache = {}; this.cur = null; this.curKey = null;
    this.view = { pos: new THREE.Vector3(0, 1.5, 6), tgt: new THREE.Vector3(0, 1, 0), fov: 36, shift: 0 };
    this.ptr = new THREE.Vector2(); this.ptrS = new THREE.Vector2();
    addEventListener('pointermove', e => { this.ptr.set(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5); }, { passive: true });
    addEventListener('resize', () => this.resize()); this.resize();
    this.clock = new THREE.Clock(); this.t = 0; this.running = true;
    document.addEventListener('visibilitychange', () => { this.running = !document.hidden; if (this.running) this.clock.getDelta(); });
    r.setAnimationLoop(() => this.frame());
  }
  resize() {
    const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    if (this.direct) return;
    this.composer.setPixelRatio(this.pr); this.composer.setSize(w, h);
    const bw = Math.round(w * this.pr / (LOW ? 2 : 1)), bh = Math.round(h * this.pr / (LOW ? 2 : 1)); this.bloom.setSize(bw, bh); this.bloom.resolution.set(bw / 2, bh / 2); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  get(key) { if (!this.cache[key]) { const S = this.cache[key] = this.builders[key](this); pruneShadows(S.scene);
      /* iPad has no environment map: replace its soft fill light with a plain ambient light */
      if (LOW) S.scene.add(new THREE.AmbientLight('#ffffff', (S.scene.environmentIntensity ?? 1) * 4.2)); }
    return this.cache[key]; }
  /* compile a scene's shaders without blocking the page (KHR_parallel_shader_compile where available) */
  warm(S) {
    if (!S._warm) S._warm = (this.r.compileAsync ? this.r.compileAsync(S.scene, this.cam) : Promise.resolve(this.r.compile(S.scene, this.cam)))
      .catch(() => {}).then(() => new Promise(res => setTimeout(res, 30))).then(() => { S._ready = true; });
    return S._warm;
  }
  prewarm(keys) {   // build + compile scenes in idle time so slide changes stay smooth
    const next = () => { if (this.cur && !this.cur._ready) return later(next, 300);   // let the visible scene finish first
      const k = keys.shift(); if (!k) return; const S = this.get(k); this.warm(S).then(() => later(next, 200)); };
    const later = (f, ms) => window.requestIdleCallback ? requestIdleCallback(f, { timeout: ms * 10 }) : setTimeout(f, ms);
    later(next, 400);
  }
  show(key, camKey = 'task', instant = false) {
    const S = this.get(key), C = S.cams[camKey] || S.cams.task, G = window.gsap;
    const changed = key !== this.curKey;
    if (changed) {
      if (this.cur && this.cur.leave) this.cur.leave();
      this.cur = S; this.curKey = key; if (this.rp) this.rp.scene = S.scene;
      this.r.toneMappingExposure = S.exposure ?? 1;
      if (this.bloom) { const b = S.bloom || {}; this.bloom.strength = b.strength ?? .5; this.bloom.radius = b.radius ?? .55; this.bloom.threshold = b.threshold ?? .9;
      const gr = S.grade || {}; this.grade.uniforms.uVig.value = gr.vig ?? .32; this.grade.uniforms.uTint.value.set(gr.tint || '#ffffff'); this.grade.uniforms.uSat.value = gr.sat ?? 1.08; }
      if (S.enter) S.enter(camKey); this.r.shadowMap.needsUpdate = true; this.warm(S);
      const from = C.from || C.pos.clone().add(new THREE.Vector3(.6, .35, 1.6));
      this.view.pos.copy(instant ? C.pos : from); this.view.tgt.copy(C.tgt); this.view.fov = C.fov || 36; this.view.shift = C.shift ?? .14;
    }
    if (G && !instant) {
      G.to(this.view.pos, { x: C.pos.x, y: C.pos.y, z: C.pos.z, duration: changed ? 2.4 : 1.8, ease: 'power3.out', overwrite: true });
      G.to(this.view.tgt, { x: C.tgt.x, y: C.tgt.y, z: C.tgt.z, duration: changed ? 2.4 : 1.8, ease: 'power3.out', overwrite: true });
      G.to(this.view, { fov: C.fov || 36, shift: C.shift ?? .14, duration: 1.6, ease: 'power2.out', overwrite: true });
    } else { this.view.pos.copy(C.pos); this.view.tgt.copy(C.tgt); this.view.fov = C.fov || 36; this.view.shift = C.shift ?? .14; }
    if (S.mode) S.mode(camKey);
    return S;
  }
  frame() {
    if (!this.running || !this.cur || !this.cur._ready) { this.last = 0; this.acc = this.frames = 0; return; }   // keep the last picture until the new scene's shaders are ready
    if (!this.shown) { this.shown = true; this.r.domElement.classList.add('on'); }
    /* tablets: 30 fps cap + adaptive resolution (drops pixel ratio when frames get slow) */
    const now = performance.now(); if (LOW && now - (this.last || 0) < 31) return;
    const real = now - (this.last || now); this.last = now;
    this.acc = (this.acc || 0) + real; this.frames = (this.frames || 0) + 1;
    if (this.acc > 2000) { const avg = this.acc / this.frames; this.acc = 0; this.frames = 0;
      const lo = LOW ? .75 : .7, target = LOW ? 34 : 24;
      if (avg > target * 1.25 && this.pr > lo) { this.pr = Math.max(lo, this.pr - .15); this.resize(); }
      /* still too slow at the lowest resolution: drop bloom/grade post-processing and redraw shadows less often */
      else if (avg > target * 1.25 && !this.direct) { this.direct = true; this.shadowEvery = 3; this.r.setPixelRatio(this.pr); }
      else if (avg > target * 1.25 && this.shadowEvery < 4) this.shadowEvery++;
      else if (avg < target * .8 && this.pr < this.maxPR) { this.pr = Math.min(this.maxPR, this.pr + .1); this.resize(); } }
    const dt = Math.min(this.clock.getDelta(), .05); this.t += dt; const t = this.t;
    this.cur.update && this.cur.update(dt, t);
    const cam = this.cam, v = this.view;
    this.ptrS.lerp(this.ptr, 1 - Math.exp(-dt * 2.5));
    const side = new THREE.Vector3().subVectors(v.tgt, v.pos).cross(cam.up).normalize();
    cam.position.copy(v.pos).addScaledVector(side, this.ptrS.x * .18 + .05 * Math.sin(t * .23)).add(new THREE.Vector3(0, -this.ptrS.y * .1 + .03 * Math.sin(t * .31), 0));
    cam.lookAt(v.tgt);
    cam.fov = v.fov;
    const a = cam.aspect, s = a > 1.15 ? v.shift + (this.shiftAdd || 0) : 0;
    cam.filmOffset = -s * 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * a * cam.filmGauge * Math.min(a, 1);
    cam.updateProjectionMatrix();
    this.fc = (this.fc || 0) + 1; if (this.fc % this.shadowEvery === 0) this.r.shadowMap.needsUpdate = true;
    if (this.direct) { this.r.render(this.cur.scene, cam); return; }
    this.grade.uniforms.uTime.value = t;
    this.composer.render(dt);
  }
}
