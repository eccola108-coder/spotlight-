/* 3D sets for Spotlight 4 "Выбери нужное слово" (am / is / are): a day at the zoo and at the sea.
   sea       — the whale is having a lot of fun (spout, breach, splash, rainbow) · the dolphins are swimming (they leap in a row)
   lizards   — the lizards are sitting in the sun (warm rock, sunglasses, push-ups)
   monkeys   — I am looking at the funny animals (binoculars) · we are laughing at the zoo (a banana-peel slip)
   giraffes  — they are learning how to run (two wobbly calves, mum says "Go!") */
import * as THREE from 'three';
import { H } from './scenes.js';
import { LOW, mergeStatic } from './quality.js';
import { createDolphin, createWhale, createLizard, createMonkey, createGiraffe } from './zoo-animals.js';
import { bubbles, bursts, signSprite } from './tense-scenes.js';

const { V, G, tex, std, phy, emis, add, box, group, sunLight, addSky, kid, textTex, grassTex, GLOW, srand, setSeed } = H;
const sfx = n => window.__sfx && window.__sfx(n), tone = (...a) => window.__tone && window.__tone(...a);
const TAU = Math.PI * 2;
function timers() { const T = []; const later = (f, ms) => T.push(setTimeout(f, ms)); later.clear = () => T.splice(0).forEach(clearTimeout); return later; }
const kill = o => G() && G().killTweensOf(o);
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------------- sounds ---------------- */
const SND = {
  splash: () => { for (let i = 0; i < 9; i++) tone(300 + Math.random() * 900, .12 + Math.random() * .15, { at: i * .025, vol: .035, type: 'triangle', to: 120 + Math.random() * 200 }); },
  whale: () => { tone(180, 1.1, { to: 320, vol: .07, type: 'sine' }); tone(320, .8, { at: .9, to: 150, vol: .06, type: 'sine' }); },
  spout: () => { for (let i = 0; i < 10; i++) tone(1400 + Math.random() * 1400, .08, { at: i * .05, vol: .018, type: 'triangle', to: 600 }); },
  ooh: () => { [0, .32].forEach(t => tone(420, .26, { at: t, to: 760, vol: .07, type: 'sine' })); },
  click: () => { for (let i = 0; i < 6; i++) tone(2600 + i * 120, .03, { at: i * .045, vol: .03, type: 'triangle' }); },
  hoof: () => [0, .12, .24, .36].forEach(t => tone(160, .06, { at: t, vol: .05, type: 'triangle', to: 90 })),
  sun: () => [523, 784, 1047].forEach((f, i) => tone(f, .5, { at: i * .09, vol: .06 }))
};

/* ---------------- shared pieces ---------------- */
function leafyTree(sc, p, s = 1, hue = 0) { const g = group(sc, p); g.scale.setScalar(s);
  add(g, new THREE.CylinderGeometry(.14, .22, 2.4, 8), std('#7a5434'), [0, 1.2, 0]);
  const L = [std(hue ? '#4c9a3a' : '#3f8f3a', { roughness: .9 }), std(hue ? '#6bb24a' : '#56a447', { roughness: .9 })];
  for (let k = 0; k < 5; k++) add(g, new THREE.IcosahedronGeometry(.9 + srand() * .5, 1), L[k % 2], [(srand() - .5) * 1.3, 2.7 + srand() * 1.0, (srand() - .5) * 1.3]); return g; }
function acacia(sc, p, s = 1) { const g = group(sc, p); g.scale.setScalar(s); const bark = std('#6b4a2f');
  add(g, new THREE.CylinderGeometry(.12, .2, 2.6, 8), bark, [0, 1.3, 0], [0, 0, .08]);
  for (const a of [-.7, .6, 2.3]) add(g, new THREE.CylinderGeometry(.06, .09, 1.2, 6), bark, [Math.cos(a) * .35, 2.7, Math.sin(a) * .35], [Math.sin(a) * .6, 0, -Math.cos(a) * .6]);
  const leaf = std('#5f8f2e', { roughness: .95 });
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; add(g, new THREE.SphereGeometry(.9, 12, 8), leaf, [Math.cos(a) * 1.0, 3.25, Math.sin(a) * 1.0], [0, 0, 0], [1.2, .32, 1.2]); }
  add(g, new THREE.SphereGeometry(1.1, 14, 8), std('#6ea33a', { roughness: .95 }), [0, 3.4, 0], [0, 0, 0], [1.3, .3, 1.3]); return g; }
function bush(sc, p, s = 1) { const g = group(sc, p); g.scale.setScalar(s); const m = std(srand() > .5 ? '#3f8f3a' : '#4f9c3e', { roughness: .95 });
  for (let i = 0; i < 4; i++) add(g, new THREE.IcosahedronGeometry(.45 + srand() * .2, 1), m, [(srand() - .5) * .9, .35, (srand() - .5) * .5]); return g; }
function fenceLine(sc, a, b, n, h = .9, wood = '#a0703f') { const m = std(wood, { roughness: .8 }), d = new THREE.Vector3().subVectors(b, a), L = d.length(), ang = Math.atan2(d.x, d.z);
  for (let i = 0; i <= n; i++) { const p = a.clone().addScaledVector(d, i / n); box(sc, .09, h + .1, .09, m, [p.x, (h + .1) / 2, p.z], [0, ang, 0], .02); }
  const mid = a.clone().add(b).multiplyScalar(.5); for (const y of [h * .45, h * .9]) box(sc, .05, .08, L, m, [mid.x, y, mid.z], [0, ang, 0], .02); }
function signBoard(sc, text, p, ry = 0, color = '#166534') { const g = group(sc, p, [0, ry, 0]), wood = std('#8b5a2b');
  for (const x of [-.55, .55]) box(g, .08, 1.5, .08, wood, [x, .75, 0], [0, 0, 0], .02);
  add(g, new THREE.PlaneGeometry(1.5, .55), std('#ffffff', { map: textTex([text], { w: 1024, h: 376, bg: color, ink: '#fefce8', font: 'bold 150px sans-serif', frame: '#fbbf24' }), roughness: .6 }), [0, 1.25, .05]);
  box(g, 1.6, .62, .06, wood, [0, 1.25, 0], [0, 0, 0], .02); return g; }
function rock(sc, p, s, color = '#a8a29e', seed = 1) { const geo = new THREE.IcosahedronGeometry(1, 2), pos = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const n = 1 + .12 * Math.sin(v.x * 5 + seed) * Math.cos(v.z * 4 + seed * 2) + .06 * Math.sin(v.y * 9 + seed); v.multiplyScalar(n); pos.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals(); return add(sc, geo, std(color, { roughness: .92, flatShading: false }), p, [0, seed, 0], s); }
function sandTex(base = '#e8cf9a', rep = [30, 30]) { return tex(512, 512, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { const c = srand(); x.fillStyle = c > .5 ? 'rgba(255,255,255,.18)' : 'rgba(120,80,30,.14)'; x.fillRect(srand() * w, srand() * h, 2, 2); }
  for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(150,110,50,.12)'; x.lineWidth = 3; x.beginPath(); const y = srand() * h; x.moveTo(0, y); x.bezierCurveTo(w * .3, y + 20, w * .6, y - 20, w, y); x.stroke(); } }, rep); }
function pathTex(rep = [1, 12]) { return tex(256, 512, (x, w, h) => { x.fillStyle = '#d9c7a7'; x.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { x.fillStyle = srand() > .5 ? 'rgba(255,255,255,.2)' : 'rgba(90,70,40,.12)'; x.fillRect(srand() * w, srand() * h, 3, 3); }
  x.fillStyle = '#b9a586'; x.fillRect(0, 0, 10, h); x.fillRect(w - 10, 0, 10, h); }, rep); }
function cloudTex() { return tex(256, 128, (x, w, h) => { for (let i = 0; i < 9; i++) { const cx = 40 + i * 22 + Math.sin(i) * 10, cy = 74 - Math.sin(i / 8 * Math.PI) * 26, r = 26 + Math.sin(i * 1.7) * 10 + Math.sin(i / 8 * Math.PI) * 14;
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.6, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); } }); }
function clouds(sc, n, box3, sc0 = 1) { const t = cloudTex(), list = [];
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, opacity: .95 })); const k = (8 + srand() * 10) * sc0;
    s.scale.set(k, k * .5, 1); s.position.set(box3[0] + srand() * (box3[1] - box3[0]), box3[2] + srand() * (box3[3] - box3[2]), box3[4] + srand() * (box3[5] - box3[4])); sc.add(s); list.push(s); }
  return dt => list.forEach(s => { s.position.x += dt * .25; if (s.position.x > box3[1]) s.position.x = box3[0]; }); }
function binoculars() { const g = new THREE.Group(), b = phy('#1f2937', { roughness: .35, clearcoat: .6 }), glass = phy('#60a5fa', { roughness: .05, clearcoat: 1, metalness: .3 });
  for (const x of [-.045, .045]) { add(g, new THREE.CylinderGeometry(.03, .034, .11, 16), b, [x, 0, 0], [Math.PI / 2, 0, 0]); add(g, new THREE.CircleGeometry(.026, 16), glass, [x, 0, .056]); }
  box(g, .07, .025, .04, b, [0, .012, -.01], [0, 0, 0], .008); g.traverse(m => { if (m.isMesh) m.userData.keep = true; }); return g; }
function banana() { const g = new THREE.Group(), y = phy('#fde047', { roughness: .4, clearcoat: .5 });
  const c = new THREE.CatmullRomCurve3([V(-.07, .025, 0), V(-.025, -.01, 0), V(.03, -.006, 0), V(.075, .03, 0)]); add(g, new THREE.TubeGeometry(c, 16, .022, 10), y); add(g, new THREE.SphereGeometry(.012, 8, 6), std('#3f2a14'), [-.07, .028, 0]); g.traverse(m => { if (m.isMesh) m.userData.keep = true; }); return g; }
function peel() { const g = new THREE.Group(), y = phy('#facc15', { roughness: .5, side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; const m = add(g, new THREE.SphereGeometry(.07, 10, 6, 0, Math.PI * .5, 0, Math.PI * .5), y, [Math.cos(a) * .03, .01, Math.sin(a) * .03], [0, -a, 0], [1, .3, 1.6]); m.userData.keep = true; }
  add(g, new THREE.CylinderGeometry(.012, .015, .05, 8), std('#a16207'), [0, .03, 0]).userData.keep = true; return g; }
function outdoor(world, sc, o = {}) {
  sc.fog = new THREE.Fog(o.fog || '#d8ecfa', o.fogNear ?? 40, o.fogFar ?? 150);
  const sun = addSky(world, sc, o.elev ?? 36, o.azim ?? 150, { turbidity: 3.2, rayleigh: 1.4, env: o.env ?? .65 });
  const L = sunLight(sc, '#fff1d6', o.sunK ?? 3.3, sun.clone().multiplyScalar(40).add(o.focus || V(0, 0, 0)), o.focus || V(0, 0, 0), o.box ?? 9);
  sc.add(new THREE.HemisphereLight('#d6ecff', '#6b5a3a', .75)); return { sun, L };
}

/* ======================================================================
   SEA — waves (shader), whale, three dolphins, splashes, rainbow
   ====================================================================== */
const WAVES = [[.92, .38, .075, 7.0], [-.45, .89, .05, 4.6], [.62, -.78, .028, 2.7], [.15, .99, .018, 1.6]];
const waveH = (x, z, t) => { let h = 0; for (const [dx, dz, a, L] of WAVES) { const k = TAU / L, w = Math.sqrt(9.8 * k) * .7; h += a * Math.sin(k * (dx * x + dz * z) - w * t); } return h; };
function makeSea(sc, sunDir) {
  const terms = WAVES.map(([dx, dz, a, L]) => { const k = TAU / L, w = Math.sqrt(9.8 * k) * .7; return `{ float ph=${(k).toFixed(4)}*(${dx.toFixed(3)}*p.x+${dz.toFixed(3)}*p.z)-${w.toFixed(4)}*uT; h+=${a.toFixed(4)}*sin(ph); gx+=${(a * k * dx).toFixed(5)}*cos(ph); gz+=${(a * k * dz).toFixed(5)}*cos(ph); }`; }).join('\n');
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: true, fog: false,
    uniforms: { uT: { value: 0 }, uSun: { value: sunDir.clone().normalize() }, uDeep: { value: new THREE.Color('#0a5a94') }, uShal: { value: new THREE.Color('#1fb2cf') },
      uSkyH: { value: new THREE.Color('#c4e2f6') }, uSkyZ: { value: new THREE.Color('#5aa4e0') } },
    vertexShader: `uniform float uT; varying vec3 vW; varying vec3 vN; varying float vH;
      void main(){ vec3 p=(modelMatrix*vec4(position,1.)).xyz; float h=0.,gx=0.,gz=0.; ${terms}
        p.y+=h; vH=h; vN=normalize(vec3(-gx,1.,-gz)); vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform float uT; uniform vec3 uSun,uDeep,uShal,uSkyH,uSkyZ; varying vec3 vW; varying vec3 vN; varying float vH;
      void main(){ vec3 N=normalize(vN+vec3(sin(vW.x*2.7+uT*1.6)*.045+sin(vW.z*6.1-uT*2.3)*.025, 0., cos(vW.z*3.1+uT*1.2)*.045+sin(vW.x*5.3+uT*1.9)*.025));
        vec3 Vd=normalize(cameraPosition-vW); float fr=.03+.97*pow(1.-max(dot(N,Vd),0.),5.);
        vec3 R=reflect(-Vd,N); vec3 sky=mix(uSkyH,uSkyZ,clamp(R.y*1.8,0.,1.));
        vec3 water=mix(uDeep,uShal,clamp(.45+vH*4.,0.,1.));
        vec3 c=mix(water,sky,fr*.7);
        float sd=max(dot(R,uSun),0.); c+=vec3(1.,.95,.85)*(pow(sd,260.)*7.+pow(sd,28.)*.22);
        float foam=smoothstep(.12,.16,vH)*(.55+.45*sin(vW.x*11.+vW.z*8.+uT*2.)); c=mix(c,vec3(.96,.98,1.),foam*.35);
        float d=length(vW.xz-cameraPosition.xz); c=mix(c,uSkyH,smoothstep(70.,240.,d));
        gl_FragColor=vec4(c,mix(.84,1.,max(fr,smoothstep(30.,90.,d))));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  add(sc, new THREE.PlaneGeometry(600, 600), new THREE.MeshBasicMaterial({ color: '#0b4f7d', fog: false }), [0, -2.2, 0], [-Math.PI / 2, 0, 0], null, false);
  const seg = LOW ? 150 : 240, mesh = new THREE.Mesh(new THREE.PlaneGeometry(520, 520, seg, seg), m); mesh.rotation.x = -Math.PI / 2; mesh.renderOrder = 2; mesh.frustumCulled = false; sc.add(mesh);
  return { mesh, m, update: t => { m.uniforms.uT.value = t; } };
}
/* water droplets (instanced), mist, ripples */
function splashes(sc) {
  const N = LOW ? 260 : 420, geo = new THREE.SphereGeometry(1, 8, 6), m = phy('#eaf7ff', { roughness: .08, clearcoat: 1, transparent: true, opacity: .9 });
  const im = new THREE.InstancedMesh(geo, m, N); im.frustumCulled = false; im.castShadow = false; sc.add(im); im.renderOrder = 3;
  const P = Array.from({ length: N }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 0, life: 0, max: 1 })), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  let k = 0; const hide = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < N; i++) im.setMatrixAt(i, hide);
  const rings = Array.from({ length: 10 }, () => { const r = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 48), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    r.rotation.x = -Math.PI / 2; r.visible = false; r.renderOrder = 4; sc.add(r); return r; }); let rk = 0;
  const api = {
    emit(at, n, o = {}) { for (let i = 0; i < n; i++) { const d = P[k++ % N]; d.on = true; d.p.copy(at).add(V((Math.random() - .5) * (o.r ?? .3), 0, (Math.random() - .5) * (o.r ?? .3)));
      const a = Math.random() * TAU, sp = (o.out ?? 2) * (.4 + Math.random() * .8); d.v.set(Math.cos(a) * sp + (o.vx || 0), (o.up ?? 4) * (.55 + Math.random() * .6), Math.sin(a) * sp + (o.vz || 0));
      d.s = (o.size ?? .07) * (.5 + Math.random()); d.life = 0; d.max = .8 + Math.random() * .9; } },
    ring(at, size = 2.5, dur = 1.6) { const r = rings[rk++ % rings.length], g = G(); r.visible = true; r.position.set(at.x, .06, at.z); r.scale.setScalar(.2); r.material.opacity = .75; if (!g) return;
      kill(r.scale); kill(r.material); g.to(r.scale, { x: size, y: size, z: size, duration: dur, ease: 'power2.out' }); g.to(r.material, { opacity: 0, duration: dur, ease: 'power1.in', onComplete: () => { r.visible = false; } }); },
    update(dt, t) { for (let i = 0; i < N; i++) { const d = P[i]; if (!d.on) continue; d.life += dt; d.v.y -= 9.8 * dt; d.p.addScaledVector(d.v, dt);
      if (d.life > d.max || (d.p.y < waveH(d.p.x, d.p.z, t) - .05 && d.v.y < 0)) { d.on = false; im.setMatrixAt(i, hide); continue; }
      const s = d.s * (1 - d.life / d.max * .6); S.set(s, s * (1 + Math.min(1.5, d.v.length() * .08)), s); Q.setFromUnitVectors(V(0, 1, 0), d.v.clone().normalize()); M4.compose(d.p, Q, S); im.setMatrixAt(i, M4); }
      im.instanceMatrix.needsUpdate = true; }
  };
  return api;
}
function rainbow(sc) { const R = 3.4, geo = new THREE.TorusGeometry(R, .32, 10, 80, Math.PI);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uO: { value: 0 } },
    vertexShader: 'varying float vR; void main(){ vR=(length(position.xy)-' + (R - .32).toFixed(3) + ')/.64; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uO; varying float vR; vec3 hue(float h){ return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); }
      void main(){ float e=smoothstep(0.,.18,vR)*smoothstep(1.,.82,vR); gl_FragColor=vec4(hue(mix(.0,.78,1.-vR))*e*uO*.75,1.); }` });
  const mesh = new THREE.Mesh(geo, m); mesh.visible = false; mesh.renderOrder = 6; sc.add(mesh);
  return { mesh, show(at, ry = 0) { const g = G(); mesh.visible = true; mesh.position.copy(at); mesh.rotation.y = ry; if (!g) { m.uniforms.uO.value = 1; return; }
    kill(m.uniforms.uO); g.to(m.uniforms.uO, { value: 1, duration: 1.0 }); g.to(m.uniforms.uO, { value: 0, duration: 1.4, delay: 3.6, onComplete: () => { mesh.visible = false; } }); }, hide() { kill(m.uniforms.uO); m.uniforms.uO.value = 0; mesh.visible = false; } };
}
function seagull(sc) { const g = new THREE.Group(), w = std('#ffffff', { roughness: .6 }), grey = std('#94a3b8');
  add(g, new THREE.CapsuleGeometry(.07, .22, 4, 8), w, [0, 0, 0], [Math.PI / 2, 0, 0]); add(g, new THREE.ConeGeometry(.025, .08, 6), std('#f59e0b'), [0, 0, .2], [Math.PI / 2, 0, 0]);
  const wings = [-1, 1].map(s => { const p = group(g, [s * .05, .02, 0]); add(p, new THREE.BoxGeometry(.42, .015, .14), grey, [s * .21, 0, 0]); add(p, new THREE.BoxGeometry(.18, .016, .1), std('#1e293b'), [s * .45, 0, -.01]); return p; });
  g.traverse(m => { if (m.isMesh) { m.userData.keep = true; m.castShadow = false; } }); sc.add(g); return { g, wings }; }
function palmIsland(sc, p, s = 1) { const g = group(sc, p); g.scale.setScalar(s);
  add(g, new THREE.SphereGeometry(6, 24, 12, 0, TAU, 0, Math.PI / 2), std('#f0d9a4', { roughness: .95 }), [0, -1.8, 0], [0, 0, 0], [1.6, .55, 1]);
  add(g, new THREE.SphereGeometry(4, 18, 10, 0, TAU, 0, Math.PI / 2), std('#4f9a3c', { roughness: .95 }), [0, -.6, -.6], [0, 0, 0], [1.6, .55, 1]);
  for (const [x, z, h, lean] of [[-2, 0, 5, -.25], [1.4, .6, 6, .2], [3.6, -.6, 4.5, .35]]) { const t = group(g, [x, .8, z], [0, 0, lean]);
    for (let i = 0; i < 6; i++) add(t, new THREE.CylinderGeometry(.16 - i * .012, .18 - i * .012, h / 6, 8), std(i % 2 ? '#8b6b45' : '#7a5c3a'), [Math.sin(i * .3) * .1, h / 12 + i * h / 6, 0]);
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; add(t, new THREE.SphereGeometry(1, 10, 6), std('#2f8a3a', { roughness: .9 }), [Math.cos(a) * 1.2, h + .1 - .3, Math.sin(a) * 1.2], [0, -a, .5], [1.5, .08, .35]); } }
  return g; }

function seaScene(world) {
  setSeed(404); const sc = new THREE.Scene(), later = timers();
  const { sun } = outdoor(world, sc, { elev: 24, azim: 205, sunK: 3.0, box: 14, focus: V(0, 0, -3), fog: '#d6ecfa', fogNear: 60, fogFar: 260, env: .7 });
  const sea = makeSea(sc, sun), fx = splashes(sc), bow = rainbow(sc), say = bubbles(sc), spark = bursts(sc, 50);
  palmIsland(sc, [-40, 0, -95], 1.6); palmIsland(sc, [55, 0, -120], 1.1);
  const cl = clouds(sc, 10, [-120, 120, 22, 40, -180, -90], 1.6);
  const gulls = [seagull(sc), seagull(sc), seagull(sc)];
  /* the whale */
  const whale = createWhale(); sc.add(whale.root); const W = { x: 2.2, z: -4.5, y: .1, ry: Math.PI / 2 + .45, spout: 0 }; whale.root.position.set(W.x, W.y, W.z); whale.root.rotation.y = W.ry;
  /* three dolphins */
  const dol = [createDolphin({ back: '#2f7fd8' }), createDolphin({ back: '#3b8be0' }), createDolphin({ back: '#2a72c4' })]; dol.forEach(d => { d.root.scale.setScalar(.95); sc.add(d.root); });
  const D = dol.map((d, i) => ({ d, a: -i * .55, base: .06, jump: -1, jt: 0, jh: 1.1, jd: 1.15, spin: 0, next: 1 + i * .9 }));
  const loop = { cx: 3, cz: -2, rx: 4.6, rz: 2.2 };
  let mode = 'cover', T = 0, dSpeed = 3.4, whaleBusy = false, spouting = 0;
  function spout(dur = 1.6, big = false) { spouting = dur; SND.spout(); if (big) later(() => SND.whale(), 200); }
  function leap(s, h = 1.1, d = 1.15, spin = 0) { if (s.jump >= 0) return; s.jump = 0; s.jh = h; s.jd = d; s.spin = spin; const p = s.d.root.position; fx.emit(V(p.x, 0, p.z), 18, { up: 3.2, out: 1.4, size: .05 }); fx.ring(V(p.x, 0, p.z), 1.6); }
  /* dolphins: swim left → right along their lane, leap every few seconds, wrap around out of view */
  function updDolphins(dt, t) {
    D.forEach((s, i) => { const d = s.d, p = d.root.position; const sp = mode === 'whale' ? dSpeed * .6 : dSpeed, rr = (loop.rx + loop.rz) / 2;
      s.a += sp * dt / rr; const ca = Math.cos(s.a), sa = Math.sin(s.a), lane = i * .45;
      let y = s.base + Math.sin(t * 1.4 + i) * .06, pitch = Math.cos(t * 1.4 + i) * .06, roll = 0;
      if (s.jump >= 0) { s.jump += dt / s.jd; const u = s.jump; y = s.base + (4 * s.jh + .4) * u * (1 - u); const vy = (4 * s.jh + .4) * (1 - 2 * u) / s.jd; pitch = Math.atan2(vy, sp) * .95; roll = s.spin * Math.min(1, u * 1.2) * TAU;
        if (u >= 1) { s.jump = -1; fx.emit(V(p.x, 0, p.z), 26, { up: 3.4, out: 1.6, size: .06 }); fx.ring(V(p.x, 0, p.z), 2.2); if (mode !== 'whale') SND.splash(); } }
      else if (mode !== 'whale' && t > s.next && sa > -.2) { s.next = t + 2.6 + Math.random() * 2.2; leap(s); }
      p.set(loop.cx + (loop.rx + lane) * ca, y, loop.cz + (loop.rz + lane) * sa);
      const tx = -(loop.rx + lane) * sa, tz = (loop.rz + lane) * ca; d.root.rotation.set(0, Math.atan2(tx, tz), 0); d.body.rotation.set(-pitch, 0, roll); d.st.swim = s.jump >= 0 ? .35 : 1; d.update(dt, t); });
  }
  function updWhale(dt, t) {
    if (!whaleBusy) { whale.root.position.set(W.x, W.y + Math.sin(t * .9) * .06 + waveH(W.x, W.z, t) * .6, W.z); whale.root.rotation.set(Math.sin(t * .7) * .02, W.ry, Math.sin(t * .9) * .03); }
    whale.update(dt, t);
    if (spouting > 0) { spouting -= dt; const hp = whale.hole.getWorldPosition(V(0, 0, 0)); fx.emit(hp, LOW ? 4 : 7, { up: 7.5, out: .55, r: .12, size: .06 }); }
  }
  let gT = 0; function updGulls(dt, t) { gulls.forEach((g, i) => { const a = t * .18 + i * 2.1, r = 9 + i * 3; g.g.position.set(Math.cos(a) * r, 8 + i * 1.2 + Math.sin(t + i) * .3, -14 + Math.sin(a) * r * .5); g.g.rotation.set(0, -a + Math.PI, Math.sin(a) * .2); g.wings.forEach((w, k) => w.rotation.z = (k ? -1 : 1) * Math.sin(t * 6 + i) * .45); }); gT += dt; }
  const S = {
    scene: sc, whale, dol, exposure: .78, bloom: { strength: .3, radius: .5, threshold: 1.6 }, grade: { vig: .25, tint: '#fffaf2', sat: 1.12 },
    cams: { cover: { pos: V(3.2, 2.0, 8.2), tgt: V(1.4, .9, -2.5), fov: 44, shift: .17, from: V(4, 4, 15) },
      whale: { pos: V(5.6, 1.7, 3.4), tgt: V(1.3, .7, -2.6), fov: 44, shift: .17 },
      dolphins: { pos: V(3.0, 1.9, 4.6), tgt: V(1.3, .35, -1.6), fov: 46, shift: .17 } },
    update(dt, t) { T = t; sea.update(t); cl(dt); updDolphins(dt, t); updWhale(dt, t); updGulls(dt, t); fx.update(dt, t); },
    enter() { whaleBusy = false; },
    mode(m) { mode = m; later.clear(); say.clear(); bow.hide(); whaleBusy = false;
      if (m === 'whale') { W.x = 1.2; W.z = -2.6; Object.assign(loop, { cx: -6, cz: -16, rx: 5, rz: 2.5 }); later(() => spout(1.4, true), 1400); }
      else if (m === 'dolphins') { W.x = -9; W.z = -18; Object.assign(loop, { cx: 1.7, cz: -2.0, rx: 1.3, rz: 2.0 }); D.forEach((s, i) => { s.a = .9 - i * .55; s.next = T + .8 + i * .8; }); }
      else { W.x = 3.4; W.z = -6.5; Object.assign(loop, { cx: 2, cz: -1, rx: 4.6, rz: 2 }); D.forEach((s, i) => { s.a = .9 - i * .55; s.next = T + .5 + i * .7; }); later(() => spout(1.2), 2600); } },
    react() { const g = G(); later.clear();
      if (mode === 'whale') { if (!g) return; whaleBusy = true; spout(1.2, true); const r = whale.root, p0 = r.position.clone();
        const tl = g.timeline();
        tl.to(r.position, { y: -2.6, x: p0.x - .8, duration: 1.1, ease: 'power2.in', delay: 1.3 }).to(r.rotation, { x: .5, duration: 1.1 }, '<')
          .call(() => { fx.emit(V(p0.x - .5, 0, p0.z), 30, { up: 3, out: 2, size: .07 }); fx.ring(V(p0.x - .5, 0, p0.z), 3); SND.splash(); })
          .to(r.position, { y: 2.3, x: p0.x + .6, duration: .9, ease: 'power2.out' }).to(r.rotation, { x: -.9, z: TAU, duration: 1.6, ease: 'power1.inOut' }, '<')
          .call(() => { say(whale.head, 'Wheee!', 1.8, { dy: .9, k: 1.6 }); SND.whale(); spark(V(p0.x + .6, 3.2, p0.z), '#fde68a', 16, { spread: 1.4, up: 1.2, size: .22 }); }, null, '<.5')
          .to(r.position, { y: -1.4, x: p0.x + 1.4, duration: .75, ease: 'power2.in' }).to(r.rotation, { x: .6, duration: .75 }, '<')
          .call(() => { const at = V(p0.x + 1.2, 0, p0.z); fx.emit(at, LOW ? 110 : 180, { up: 6.5, out: 3.8, r: 1.6, size: .1 }); fx.ring(at, 4.5, 2); fx.ring(at, 3, 1.6); SND.splash(); later(() => SND.splash(), 180); })
          .set(r.rotation, { z: 0 }).to(r.position, { y: W.y, x: p0.x, duration: 1.6, ease: 'power2.out' }).to(r.rotation, { x: 0, duration: 1.6 }, '<')
          .call(() => { whaleBusy = false; spout(2.2); later(() => bow.show(V(p0.x + .4, 1.2, p0.z - .3), .9), 500); later(() => say(whale.head, 'So much fun!', 2.4, { dy: .9, k: 1.5 }), 900); });
      } else if (mode === 'dolphins') { D.forEach((s, i) => { later(() => { s.jump = -1; leap(s, 1.35, 1.4, i === 1 ? 1 : 0); }, 200 + i * 320); });
        later(() => say(dol[1].head, 'Splash!', 2.0, { dy: .45, k: 1.6 }), 2300); later(() => SND.click(), 400); later(() => SND.click(), 1600); }
      else { spout(1.4, true); D.forEach((s, i) => later(() => leap(s, 1.6, 1.4), i * 300)); } }
  };
  S.mode('cover'); return S;
}

/* ======================================================================
   LIZARDS — a sunny desert corner: three lizards bask on a warm rock
   ====================================================================== */
function lizardScene(world) {
  setSeed(77); const sc = new THREE.Scene(), later = timers();
  const { sun, L } = outdoor(world, sc, { elev: 42, azim: 160, sunK: 3.6, box: 6, focus: V(0, .5, -1), env: .6 });
  add(sc, new THREE.PlaneGeometry(260, 260), std('#ffffff', { map: grassTex([60, 60]), roughness: .95 }), [0, -.02, 0], [-Math.PI / 2, 0, 0]);
  add(sc, new THREE.CircleGeometry(7.5, 48), std('#ffffff', { map: sandTex('#ecd39f', [10, 10]), roughness: .95 }), [0, .005, -1], [-Math.PI / 2, 0, 0]);
  /* low stone wall + glass around the enclosure */
  const wall = std('#c8b89a', { roughness: .9 });
  for (let i = 0; i < 26; i++) { const a = Math.PI * .1 + i / 25 * Math.PI * 1.8, r = 7.6; box(sc, 1.9, .5, .4, wall, [Math.cos(a) * r, .25, -1 + Math.sin(a) * r], [0, -a + Math.PI / 2, 0], .06); }
  /* the big warm rock */
  const big = rock(sc, [1.35, .05, -1.1], [1.05, .42, .8], '#c29a6b', 3);
  rock(sc, [-2.3, 0, -2.6], [.9, .5, .8], '#b98f62', 5); rock(sc, [2.6, 0, -2.9], [1.1, .7, .9], '#c7a27a', 8); rock(sc, [1.9, 0, .6], [.4, .25, .35], '#bf9466', 2); rock(sc, [-1.4, 0, .4], [.35, .2, .3], '#b48b5f', 9);
  /* cacti */
  const cac = std('#4d9a4a', { roughness: .7 }), cacD = std('#3f8a40', { roughness: .7 });
  function cactus(p, s) { const g = group(sc, p); g.scale.setScalar(s); add(g, new THREE.CapsuleGeometry(.22, 1.4, 6, 14), cac, [0, .9, 0]);
    for (const [x, y, h, sd] of [[.38, .9, .55, 1], [-.36, 1.15, .45, -1]]) { add(g, new THREE.CapsuleGeometry(.12, .3, 4, 10), cacD, [x * .7, y, 0], [0, 0, sd * Math.PI / 2]); add(g, new THREE.CapsuleGeometry(.13, h, 4, 10), cac, [x, y + h / 2, 0]); }
    add(g, new THREE.SphereGeometry(.1, 10, 8), std('#f472b6'), [0, 1.85, 0], [0, 0, 0], [1, .6, 1]); return g; }
  cactus([-3.6, 0, -3.8], 1.2); cactus([3.9, 0, -2.0], .9); cactus([-4.8, 0, -.6], .8);
  for (let i = 0; i < 14; i++) { const a = srand() * TAU, r = 2 + srand() * 4.5; const g = group(sc, [Math.cos(a) * r, 0, -1 + Math.sin(a) * r]); for (let k = 0; k < 5; k++) add(g, new THREE.ConeGeometry(.03, .35, 4), std('#c4a95a'), [(srand() - .5) * .15, .15, (srand() - .5) * .15], [(srand() - .5) * .6, 0, (srand() - .5) * .6]); }
  signBoard(sc, 'LIZARDS', [-3.0, 0, 1.6], .35, '#b45309');
  for (let i = 0; i < 8; i++) leafyTree(sc, [-16 + i * 4.6 + srand() * 2, 0, -12 - srand() * 4], .9 + srand() * .4, i % 2);
  for (let i = 0; i < 6; i++) bush(sc, [-10 + i * 4, 0, -8.6 - srand()], 1.2);
  /* the sun: a glowing disc with slow rays, placed to sit in the top-right of the shot */
  const sunG = group(sc, [5.5, 7.2, -9]);
  const disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#fff3b0', transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); disc.scale.set(4.4, 4.4, 1); sunG.add(disc);
  const core = add(sunG, new THREE.CircleGeometry(.9, 40), new THREE.MeshBasicMaterial({ color: '#ffe066', fog: false }), [0, 0, 0], [0, -.5, 0], null, false);
  const rays = tex(512, 512, (x, w) => { x.translate(w / 2, w / 2); for (let i = 0; i < 12; i++) { x.rotate(TAU / 12); const g = x.createLinearGradient(0, 0, w / 2, 0); g.addColorStop(0, 'rgba(255,230,120,.9)'); g.addColorStop(1, 'rgba(255,230,120,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(60, -14); x.lineTo(w / 2, 0); x.lineTo(60, 14); x.closePath(); x.fill(); } });
  const ray = new THREE.Sprite(new THREE.SpriteMaterial({ map: rays, transparent: true, depthWrite: false, fog: false, opacity: .6, blending: THREE.AdditiveBlending })); ray.scale.set(5.5, 5.5, 1); sunG.add(ray);
  core.lookAt(V(6, 2, 8)); core.rotation.y += 0;
  const say = bubbles(sc), spark = bursts(sc, 50);
  /* lizards on the rock: two big, one little */
  const liz = [createLizard({ back: '#3fae49', belly: '#e2fbb0', spot: '#fde047', iris: '#d97706', side: 1 }), createLizard({ back: '#1aa3b5', belly: '#d5fbff', spot: '#fb923c', iris: '#c2410c', toe: '#1aa3b5', shades: '#facc15', side: -1 }), createLizard({ back: '#f59e0b', belly: '#fef3c7', spot: '#dc2626', iris: '#65a30d', shades: '#22c55e', side: 1, curl: .8 })];
  const seat = [[.95, .62, -.95, .5, 1.4], [1.9, .6, -1.2, -.25, 1.4], [2.45, .86, -2.75, -.9, 1.1]];
  liz.forEach((l, i) => { const [x, y, z, ry, s] = seat[i]; l.root.position.set(x, y, z); l.root.rotation.y = ry; l.root.scale.setScalar(s); sc.add(l.root); });
  let heat = 0, T = 0;
  mergeStatic(sc);
  const S = {
    scene: sc, liz, exposure: .78, bloom: { strength: .4, radius: .55, threshold: 1.4 }, grade: { vig: .25, tint: '#fff6e6', sat: 1.15 },
    cams: { task: { pos: V(2.5, 1.45, 2.2), tgt: V(1.3, .66, -1.2), fov: 40, shift: .17 } },
    update(dt, t) { T = t; liz.forEach((l, i) => { l.update(dt, t); if (Math.random() < dt * .25) l.flick(); });
      ray.material.rotation = t * .12; const k = 1 + heat * .5 + Math.sin(t * 2) * .03; disc.scale.set(4.4 * k, 4.4 * k, 1); ray.scale.set(5.5 * k, 5.5 * k, 1); L.intensity = 3.6 + heat * 1.6; },
    mode() { later.clear(); say.clear(); heat = 0; liz.forEach(l => { l.shades.visible = false; l.blink.squint(0); }); },
    react() { const g = G(); SND.sun(); if (g) g.to({ v: 0 }, { v: 1, duration: .6, onUpdate() { heat = this.targets()[0].v; } });
      spark(V(5.5, 7.2, -9), '#fde68a', 20, { spread: 3, up: 2, size: .4, dur: 1.4 });
      liz.forEach((l, i) => { later(() => { l.glasses(true); tone(880 + i * 220, .12, { vol: .06 }); }, 700 + i * 450); later(() => l.pushups(3), 2300 + i * 200); });
      later(() => say(liz[1].head, 'Ahh… sunny!', 2.6, { dy: .3, k: 1.5 }), 2500);
      later(() => { if (g) g.to({ v: 1 }, { v: .3, duration: 1.5, onUpdate() { heat = this.targets()[0].v; } }); }, 4200); }
  };
  return S;
}

/* ======================================================================
   MONKEYS — enclosure with a big tree and a rope swing; kids watch from the path
   ====================================================================== */
function monkeyScene(world) {
  setSeed(9); const sc = new THREE.Scene(), later = timers();
  const { L } = outdoor(world, sc, { elev: 38, azim: 140, sunK: 3.3, box: 8, focus: V(0, 0, -1), env: .62 });
  add(sc, new THREE.PlaneGeometry(260, 260), std('#ffffff', { map: grassTex([60, 60]), roughness: .95 }), [0, -.02, 0], [-Math.PI / 2, 0, 0]);
  add(sc, new THREE.PlaneGeometry(40, 2.6), std('#ffffff', { map: pathTex([12, 1]), roughness: .9 }), [0, .006, 2.4], [-Math.PI / 2, 0, Math.PI / 2]);
  /* fence between the path and the monkeys */
  fenceLine(sc, V(-7, 0, 1.0), V(7, 0, 1.0), 14, .95);
  const net = std('#334155', { roughness: .6, metalness: .3 });
  /* the big tree with a branch and a rope swing */
  const bark = std('#7a5434', { roughness: .85 }); add(sc, new THREE.CylinderGeometry(.32, .45, 5.2, 12), bark, [-1.8, 2.6, -2.8]);
  add(sc, new THREE.CylinderGeometry(.13, .2, 3.6, 10), bark, [-.1, 3.5, -2.6], [0, 0, -1.25]);
  const leaf = [std('#3f8f3a', { roughness: .9 }), std('#56a447', { roughness: .9 })];
  for (let k = 0; k < 7; k++) add(sc, new THREE.IcosahedronGeometry(1.1 + srand() * .5, 1), leaf[k % 2], [-1.8 + (srand() - .5) * 3, 5.6 + srand() * 1.1, -2.8 + (srand() - .5) * 2]);
  /* a plank swing on two ropes (one rope per side, tied to the branch) — the monkey sits between them */
  const swing = group(sc, [.9, 3.85, -2.6]); const ropeM = std('#d6b36a', { roughness: .9 });
  for (const [x, top] of [[-.42, -.13], [.42, .13]]) { const len = top + 2.4; add(swing, new THREE.CylinderGeometry(.025, .025, len, 6), ropeM, [x, top - len / 2, 0]);
    add(swing, new THREE.TorusGeometry(.05, .02, 6, 12), ropeM, [x, -2.36, 0], [0, Math.PI / 2, 0]); }
  box(swing, 1.02, .07, .34, std('#b7793f', { roughness: .8 }), [0, -2.42, 0], [0, 0, 0], .025);
  swing.children.forEach(m => m.userData.keep = true);
  /* wooden platform, rocks, banana bunch */
  const wood = std('#a0703f', { roughness: .8 });
  box(sc, 2, .14, 1.3, wood, [2.6, 1.0, -2.4], [0, 0, 0], .03); for (const x of [1.75, 3.45]) for (const z of [-2.95, -1.85]) box(sc, .1, 1, .1, wood, [x, .5, z], [0, 0, 0], .02);
  rock(sc, [-.5, 0, -1.2], [.7, .35, .55], '#9ca3af', 4); rock(sc, [3.6, 0, -.6], [.5, .3, .45], '#a8a29e', 7);
  for (let i = 0; i < 4; i++) { const b = banana(); b.position.set(2.2 + i * .1, 1.12, -2.2); b.rotation.set(0, i * .5, .3); sc.add(b); }
  for (let i = 0; i < 9; i++) leafyTree(sc, [-18 + i * 4.5 + srand() * 2, 0, -10 - srand() * 4], 1 + srand() * .4, i % 2);
  for (let i = 0; i < 6; i++) bush(sc, [-7 + i * 2.8, 0, -5.6 - srand() * .6], 1.1);
  signBoard(sc, 'MONKEYS', [-3.6, 0, 1.3], .25, '#7c2d12');
  /* monkeys */
  const mA = createMonkey({ fur: '#8a5531' }), mB = createMonkey({ fur: '#6f4426', face: '#f0c9a0', sheen: '#c98a55' }), mC = createMonkey({ fur: '#9a6139', pose: 'sit' });
  [mA, mB, mC].forEach(m => { m.root.scale.setScalar(1.15); sc.add(m.root); });
  const pe = peel(); pe.position.set(.2, .01, -.55); pe.scale.setScalar(1.6); sc.add(pe);
  /* kids */
  const mia = kid(sc, 'mia', [1.2, 0, 2.7], Math.PI), leo = kid(sc, 'leo', [-.9, 0, 2.6], Math.PI), zoe = kid(sc, 'zoe', [.2, 0, 2.75], Math.PI), sam = kid(sc, 'sam', [1.6, 0, 2.6], Math.PI);
  const bino = binoculars(); mia.bones.head.add(bino); bino.position.set(0, .2, .31); bino.scale.setScalar(1.5); bino.visible = false;
  const say = bubbles(sc), spark = bursts(sc, 50);
  let mode = 'look', swingOn = true, T = 0;
  mergeStatic(sc);
  function place() { mA.root.position.set(.9, 1.54, -2.6); mA.setPose('swing'); mA.root.rotation.y = 0;
    mB.root.position.set(2.5, 1.07, -2.3); mB.setPose('sit'); mB.root.rotation.y = -.4;
    mC.root.position.set(-.4, 0, -.65); mC.setPose('stand'); mC.root.rotation.set(0, .5, 0); mC.rig.position.set(0, 0, 0); }
  const S = {
    scene: sc, kids: { mia, leo, zoe, sam }, monkeys: [mA, mB, mC], exposure: .78, bloom: { strength: .35, radius: .55, threshold: 1.6 }, grade: { vig: .26, tint: '#fffaf0', sat: 1.12 },
    cams: { look: { pos: V(3.6, 1.5, -4.2), tgt: V(2.05, 1.15, 1.4), fov: 38, shift: .17 },
      laugh: { pos: V(3.0, 1.55, -2.2), tgt: V(1.9, 1.0, 2.0), fov: 50, shift: .17 },
      rule: { pos: V(2.8, 2.0, 3.6), tgt: V(1.3, 1.6, -2.4), fov: 44, shift: .2 },
      final: { pos: V(3.0, 2.1, 3.9), tgt: V(1.4, 1.6, -2.2), fov: 46, shift: .22 } },
    update(dt, t) { T = t; [mA, mB, mC, mia, leo, zoe, sam].forEach(k => k.update(dt, t));
      const sw = swingOn ? Math.sin(t * 1.6) * .32 : 0; swing.rotation.x = sw; mA.root.position.set(.9, 3.85 - Math.cos(sw) * 2.31, -2.6 - Math.sin(sw) * 2.31); mA.root.rotation.x = sw; },
    mode(m) { mode = m; later.clear(); say.clear(); place(); mA.root.rotation.x = 0;
      [mia, leo, zoe, sam].forEach(k => { k.setPose('rest'); k.lookAt(null); k.expr && k.expr('smile'); }); bino.visible = false;
      [mia, leo, zoe, sam].forEach(k => k.root.visible = false); pe.visible = false;
      if (m === 'look') { mia.root.visible = true; mia.root.position.set(1.7, 0, 1.55); mia.root.rotation.y = Math.PI + .12;
        mia.setPose('photo'); bino.visible = true; mia.lookAt(mB.head); mC.lookAt(mia.head); mB.lookAt(mia.head); }
      else if (m === 'laugh') { [leo, zoe, sam].forEach(k => k.root.visible = true);
        leo.root.position.set(.5, 0, 2.2); zoe.root.position.set(1.4, 0, 2.35); sam.root.position.set(2.3, 0, 2.2); leo.root.rotation.y = Math.PI - .3; zoe.root.rotation.y = Math.PI - .45; sam.root.rotation.y = Math.PI - .6;
        mC.root.position.set(3.4, 0, .1); mC.root.rotation.y = -1.9; pe.position.set(2.6, .01, .4); [leo, zoe, sam].forEach(k => k.lookAt(mC.head)); mC.lookAt(zoe.head); }
      pe.visible = m === 'laugh'; mB.lookAt(m === 'look' ? mia.head : null); },
    react() {
      if (mode === 'look') { SND.ooh(); mB.act('juggle'); later(() => { mC.act('scratch'); }, 300); later(() => { mC.act('flip'); SND.ooh(); }, 2900);
        later(() => { mia.setPose('rest', .4); bino.visible = false; mia.act('laugh'); say(mia.head, 'So funny!', 2.4, { dy: .42, k: 1.5 }); }, 2000); }
      else if (mode === 'laugh') { const g = G(); if (!g) return; mC.busy = true; const r = mC.root;
        g.timeline().to(r.position, { x: 2.65, z: .42, duration: .6, ease: 'none', onStart: () => mC.act('wave') })
          .call(() => { mC.act('slip'); pe.visible = true; }).to({}, { duration: 1.6 }).call(() => { mC.act('cheer'); SND.ooh(); mC.busy = false; });
        later(() => { [leo, zoe, sam].forEach((k, i) => later(() => { k.act('laugh'); }, i * 160)); say(zoe.head, 'Ha-ha-ha!', 2.6, { dy: .42, k: 1.5 }); later(() => say(leo.head, 'Ha-ha!', 2, { dy: .42, k: 1.3 }), 500); spark(V(2.6, .6, .4), '#fde68a', 12, { spread: .6, up: .8, size: .15 }); }, 1000);
        later(() => mA.act('clap'), 1300); later(() => mB.act('laugh'), 1200); }
      else { mA.act('cheer'); mB.act('clap'); mC.act('flip'); SND.ooh(); } }
  };
  place(); return S;
}

/* ======================================================================
   GIRAFFES — mum and two calves; the calves wobble, then run a lap round mum
   ====================================================================== */
function giraffeScene(world) {
  setSeed(31); const sc = new THREE.Scene(), later = timers();
  outdoor(world, sc, { elev: 34, azim: 135, sunK: 3.3, box: 10, focus: V(0, 1, -2), env: .62 });
  add(sc, new THREE.PlaneGeometry(260, 260), std('#ffffff', { map: grassTex([60, 60]), roughness: .95 }), [0, -.02, 0], [-Math.PI / 2, 0, 0]);
  add(sc, new THREE.CircleGeometry(9, 56), std('#ffffff', { map: sandTex('#dcc08a', [12, 12]), roughness: .95 }), [0, .005, -2.5], [-Math.PI / 2, 0, 0]);
  const track = add(sc, new THREE.RingGeometry(3.1, 3.9, 64), std('#c9a971', { roughness: .95 }), [0, .01, -2.5], [-Math.PI / 2, 0, 0]);
  acacia(sc, [0, 0, -2.5], 1.25);
  for (let i = 0; i < 18; i++) { const a = Math.PI * .08 + i / 17 * Math.PI * 1.84; fenceLine(sc, V(Math.cos(a) * 9.4, 0, -2.5 + Math.sin(a) * 9.4), V(Math.cos(a + .17) * 9.4, 0, -2.5 + Math.sin(a + .17) * 9.4), 1, 1.0); }
  for (let i = 0; i < 9; i++) leafyTree(sc, [-20 + i * 5 + srand() * 2, 0, -15 - srand() * 4], 1.1 + srand() * .4, i % 2);
  for (let i = 0; i < 5; i++) bush(sc, [-8 + i * 4, 0, -12 - srand()], 1.3);
  const feeder = group(sc, [4.2, 0, -5.5]); const wood = std('#8b5a2b'); box(feeder, .14, 3.2, .14, wood, [0, 1.6, 0]); box(feeder, .9, .6, .6, wood, [0, 3.1, 0], [0, 0, 0], .05);
  add(feeder, new THREE.IcosahedronGeometry(.4, 1), std('#65a30d', { roughness: .9 }), [0, 3.5, 0]);
  signBoard(sc, 'GIRAFFES', [-4.2, 0, 3.6], .4, '#92400e');
  const mum = createGiraffe(), calves = [createGiraffe({ baby: true }), createGiraffe({ baby: true, coat: '#e09a4a' })];
  [mum, ...calves].forEach(g => sc.add(g.root));
  const say = bubbles(sc), spark = bursts(sc, 50);
  let run = null, T = 0;
  mergeStatic(sc);
  const RX = 1.9, RZ = 1.35, C = V(2.4, 0, -1.4);
  function place() { run = null; mum.root.position.set(2.9, 0, -1.6); mum.root.rotation.y = -1.6; mum.st.walk = 0; mum.st.neck = .1;
    calves.forEach((c, i) => { c.root.position.set(.1 + i * 1.3, 0, .6 - i * .3); c.root.rotation.y = 1.4 + i * .3; c.root.rotation.z = 0; c.st.run = 0; c.st.walk = 0; c.st.wobble = .55; c.rig.position.y = 0; c.rig.rotation.set(0, 0, 0); }); }
  const S = {
    scene: sc, mum, calves, exposure: .8, bloom: { strength: .3, radius: .55, threshold: 1.6 }, grade: { vig: .25, tint: '#fff8ec', sat: 1.12 },
    cams: { task: { pos: V(4.6, 2.3, 6.8), tgt: V(1.4, 1.3, -1.0), fov: 46, shift: .17 }, rule: { pos: V(2.6, 2.8, 8.4), tgt: V(0, 1.4, -1.6), fov: 46, shift: .2 } },
    update(dt, t) { T = t; mum.update(dt, t); calves.forEach(c => c.update(dt, t));
      if (run) { run.t += dt; calves.forEach((c, i) => { const s = run.s[i]; const sp = Math.min(1, run.t / 1.2) * (1 - sstep(run.dur - 1.2, run.dur, run.t));
        if (run.trip === i && run.t > 2.4 && run.t < 3.3) { const k = (run.t - 2.4) / .9; c.rig.rotation.x = Math.sin(k * Math.PI) * .45; c.rig.position.y = -Math.sin(k * Math.PI) * .25; c.st.run = .2; c.st.wobble = .8; s.a += dt * .2; }
        else { c.rig.rotation.x = 0; c.rig.position.y = 0; c.st.run = sp; c.st.wobble = Math.max(0, .5 - run.t * .25); s.a += dt * sp * 1.6; }
        const x = C.x + Math.cos(s.a) * (RX + i * .4), z = C.z + Math.sin(s.a) * (RZ + i * .4); c.root.position.lerp(V(x, 0, z), run.t < 1.2 ? Math.min(1, dt * 3) : 1);
        const tx = -Math.sin(s.a) * (RX + i * .4), tz = Math.cos(s.a) * (RZ + i * .4); c.root.rotation.y = Math.atan2(tx, tz); });
        if (run.t > run.dur) { const done = run.done; run = null; calves.forEach(c => { c.st.run = 0; c.st.wobble = 0; }); done && done(); } } },
    mode() { later.clear(); say.clear(); place(); },
    react() { mum.st.nod = 0; const g = G();
      say(mum.head, 'Ready… GO!', 2.2, { dy: .5, k: 2.4 }); if (g) g.timeline().to(mum.st, { nod: .35, duration: .2, yoyo: true, repeat: 3 });
      later(() => { SND.hoof(); const s = calves.map(c => ({ a: Math.atan2((c.root.position.z - C.z) / RZ, (c.root.position.x - C.x) / RX) }));
        run = { t: 0, dur: 7.5, s, trip: 1, done: () => { spark(calves[0].head.getWorldPosition(V(0, 0, 0)), '#fde68a', 14, { spread: .8, up: .8, size: .2 }); say(calves[0].head, 'We can run!', 2.4, { dy: .4, k: 1.4 }); calves.forEach(c => { c.st.wobble = .2; }); } };
        for (let i = 1; i < 9; i++) later(() => SND.hoof(), i * 800); }, 1200); }
  };
  place(); return S;
}

export const ZOO_SCENES = { sea: seaScene, lizards: lizardScene, monkeys: monkeyScene, giraffes: giraffeScene };
export { leafyTree, acacia, bush, fenceLine, signBoard, rock, sandTex, pathTex, clouds, banana, outdoor, splashes, waveH, timers, SND };
