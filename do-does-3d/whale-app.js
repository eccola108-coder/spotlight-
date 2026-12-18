/* "A Whale of a Time!" — Spotlight 8a, ex. 4 "Read and answer the questions." as a 3D deck.
   One real-time ocean (Gerstner-wave shader, painted sky, underwater tint), a procedural grey whale (barnacles, mottled skin,
   swimming body wave in the vertex shader, blow spout), three moods (open sea, Arctic ice, warm Mexican lagoon with a calf)
   and a 3D Earth with the migration route. Fixed 1600×900 stage; fingers tap on lift, the Pencil writes red, the red-pen button
   lets a finger write too; palm / two-finger / zoom protection. Sounds: soft water drops only. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import EARTH from './whale-tex/earth.jpg';
import CLOUDS from './whale-tex/clouds.jpg';
import SPEC from './whale-tex/spec.jpg';

const gsap = window.gsap;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const q = new URLSearchParams(location.search);
const LOW = q.has('low') || (!q.has('high') && ((navigator.maxTouchPoints || 0) > 1 || /iPad|iPhone|Android/i.test(navigator.userAgent)));
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
const STAR0 = STAR.replace('#FFC531', '#e5edf6').replace('#E0A010', '#c3d0e0');

/* ======================= sound: soft water drops only ======================= */
let AC = null, master = null, verb = null;
function ac() {
  if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C();
    master = AC.createGain(); master.gain.value = .3; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; master.connect(lp); lp.connect(AC.destination);
    verb = AC.createConvolver(); const n = AC.sampleRate * 1.4, b = AC.createBuffer(2, n, AC.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
    verb.buffer = b; const vg = AC.createGain(); vg.gain.value = .22; verb.connect(vg); vg.connect(lp); }
  if (AC.state === 'suspended') AC.resume(); return AC;
}
function drop(f, at = 0, vol = .5) {
  const c = ac(); if (!c) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(f * 1.9, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); o.frequency.exponentialRampToValueAtTime(f * .92, t + .3);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + .32);
  o.connect(g); g.connect(master); g.connect(verb); o.start(t); o.stop(t + .36);
}
const SND = {
  tap: () => drop(620, 0, .35),
  right: () => [523, 659, 784].forEach((f, i) => drop(f, i * .1, .45)),
  wrong: () => { drop(330, 0, .4); drop(262, .14, .4); },
  win: () => [523, 587, 659, 784, 880].forEach((f, i) => drop(f, i * .11, .4)),
  splash: () => { for (let i = 0; i < 6; i++) drop(rnd(260, 520), i * .05 + rnd(0, .03), .22); },
  blow: () => { drop(392, 0, .25); drop(494, .12, .22); },
  count: i => drop(440 * Math.pow(2, i / 6), 0, .45)
};
document.addEventListener('pointerdown', () => ac(), { capture: true, once: true });

/* ======================= renderer + camera ======================= */
const canvas = $('#gl');
let R = null;
try { R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { console.warn('no WebGL', e); }
const maxPR = Math.min(window.devicePixelRatio || 1, LOW ? 1.5 : 1.75); let PR = LOW ? Math.min(1.25, maxPR) : maxPR;
const cam = new THREE.PerspectiveCamera(36, 1, .1, 4000);
if (R) { R.setPixelRatio(PR); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1; R.outputColorSpace = THREE.SRGBColorSpace; }
const view = { pos: new THREE.Vector3(0, 3, 26), tgt: new THREE.Vector3(0, 1, 0), fov: 36, sway: 1 };
const G = { uDeep: { value: new THREE.Color() }, uWL: { value: 0 }, uTime: { value: 0 } };   // shared by everything under water

/* ======================= the whale's flexible body ======================= */
/* One function bends the whole body (in whale space, head at +x): a travelling swim wave that grows toward the tail,
   flukes that pitch on their own (lagging the body), an arch (tail up / down), a sideways bend into turns and a lazy sway.
   In front of XH the head is rigid; the eyes, smile, blowholes and flippers ride on a head pivot that copies the same pose. */
const XH = 2.2;
const BEND_GLSL = `const float XH = ${XH.toFixed(2)};
  vec2 bendF(float x){ float t = clamp((XH - x) / (XH + 7.6), 0.0, 1.0); float env = .1 + .9 * pow(t, 1.4);
    float y = uA * env * sin(uT - x * uK) + uArch * t * t * 3.2;
    float z = uBend * t * t * 3.2 + uSway * t * sin(uT * .5 - x * .35);
    y += max(-5.9 - x, 0.0) * uA * 1.1 * cos(uT - x * uK); return vec2(y, z); }
  vec2 bendAt(float x){ if (x <= XH) return bendF(x); vec2 a = bendF(XH), b = bendF(XH - .1); return a + (a - b) / .1 * (x - XH); }
`;
function bendF(x, U) { const t = clamp((XH - x) / (XH + 7.6), 0, 1), env = .1 + .9 * Math.pow(t, 1.4), T = U.uT.value, A = U.uA.value, K = U.uK.value;
  let y = A * env * Math.sin(T - x * K) + U.uArch.value * t * t * 3.2; const z = U.uBend.value * t * t * 3.2 + U.uSway.value * t * Math.sin(T * .5 - x * .35);
  y += Math.max(-5.9 - x, 0) * A * 1.1 * Math.cos(T - x * K); return [y, z]; }
function bendAt(x, U) { if (x <= XH) return bendF(x, U); const a = bendF(XH, U), b = bendF(XH - .1, U); return [a[0] + (a[0] - b[0]) / .1 * (x - XH), a[1] + (a[1] - b[1]) / .1 * (x - XH)]; }

/* ======================= tint / swim shader injection ======================= */
function waterMat(mat, U, deform) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, G, U || {});
    let v = 'uniform float uT, uA, uK, uArch, uBend, uSway;\nvarying vec3 vWP2;\n' + (deform ? BEND_GLSL : '') + sh.vertexShader, f = sh.fragmentShader;
    if (deform) v = v.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        vec2 bnd = bendAt(position.x);
        vec2 dbn = (bendAt(position.x + .04) - bendAt(position.x - .04)) / .08;
        float ay = atan(dbn.x), az = atan(dbn.y);
        objectNormal = vec3(objectNormal.x * cos(ay) - objectNormal.y * sin(ay), objectNormal.x * sin(ay) + objectNormal.y * cos(ay), objectNormal.z);
        objectNormal = vec3(objectNormal.x * cos(az) - objectNormal.z * sin(az), objectNormal.y, objectNormal.x * sin(az) + objectNormal.z * cos(az));`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed.y += bnd.x; transformed.z += bnd.y;`);
    v = v.replace('#include <project_vertex>', '#include <project_vertex>\n  vWP2 = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    f = 'uniform vec3 uDeep; uniform float uWL, uTime; varying vec3 vWP2;\n' + f.replace('#include <opaque_fragment>', `#include <opaque_fragment>
      float dd = clamp((uWL - vWP2.y) / 2.8, 0.0, 1.0);
      vec2 cp = vWP2.xz * 1.3;
      float cs = sin(cp.x * 1.7 + uTime * 1.3 + sin(cp.y * 2.1 + uTime)) * sin(cp.y * 1.9 - uTime * 1.1 + sin(cp.x * 1.3));
      cs = pow(abs(cs), 6.0) * smoothstep(0.0, 0.15, dd) * (1.0 - dd) * 0.6;
      gl_FragColor.rgb = mix(gl_FragColor.rgb, uDeep, dd * 0.82) + vec3(0.55, 0.85, 1.0) * cs;`);
    sh.vertexShader = v; sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => (deform ? 'whaleSwim' : 'waterTint') + mat.type;
  return mat;
}
const Mat = (o, U, deform) => waterMat(LOW ? (() => { const p = Object.assign({}, o); ['clearcoat', 'clearcoatRoughness', 'sheen', 'sheenColor', 'sheenRoughness'].forEach(k => delete p[k]); return new THREE.MeshStandardMaterial(p); })() : new THREE.MeshPhysicalMaterial(o), U, deform);

/* ======================= sky ======================= */
const NOISE = `float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * vnoise(p); p = p * 2.03 + 17.1; a *= .5; } return s; }`;
const SKYFN = `uniform vec3 uZen, uHor, uSunCol, uSun; uniform float uHaze;
  vec3 skyCol(vec3 d){ float h = max(d.y, 0.0); vec3 c = mix(uHor, uZen, pow(h, uHaze));
    float s = max(dot(d, uSun), 0.0); c += uSunCol * (pow(s, 1400.0) * 40.0 + pow(s, 64.0) * .45 + pow(s, 6.0) * .18) ; return c; }`;
function makeSky(SU) {
  const m = new THREE.ShaderMaterial({ uniforms: SU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vDir; uniform float uCloud, uTimeS; uniform vec3 uCloudLit, uCloudDark;
      ${SKYFN} ${NOISE}
      void main(){ vec3 d = normalize(vDir); vec3 c = skyCol(d);
        if (d.y > 0.0) { vec2 p = d.xz / (d.y + .12) * 1.4 + vec2(uTimeS * .004, 0.0);
          float n = fbm(p * 1.3); float cl = smoothstep(.55 - uCloud * .35, .95 - uCloud * .2, n) * smoothstep(0.0, .18, d.y) * min(uCloud * 2.0, 1.0);
          float lit = fbm(p * 1.3 + uSun.xz * .35); vec3 cc = mix(uCloudDark, uCloudLit, smoothstep(.2, .8, lit)) + uSunCol * pow(max(dot(d, uSun), 0.), 8.) * .4;
          c = mix(c, cc, cl * .92); }
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1800, 48, 24), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}

/* ======================= ocean ======================= */
function makeOcean(SU) {
  const seg = LOW ? 230 : 330, size = 1400;
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  // densify the middle: pull vertices toward the centre (more detail near the camera / whale)
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (size / 2), z = p.getZ(i) / (size / 2);
    const f = t => Math.sign(t) * Math.pow(Math.abs(t), 2.2) * size / 2; p.setXYZ(i, f(x), 0, f(z)); }
  const U = Object.assign(SU, { uT: { value: 0 }, uDeepW: { value: new THREE.Color() }, uShal: { value: new THREE.Color() }, uFogD: { value: .004 },
    uW: { value: [new THREE.Vector4(1, .35, .085, 26), new THREE.Vector4(.6, -.8, .07, 15), new THREE.Vector4(-.4, 1, .06, 8.5), new THREE.Vector4(.9, .5, .05, 4.6)] } });
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, fog: false,
    vertexShader: `uniform float uT; uniform vec4 uW[4]; varying vec3 vWP; varying vec3 vN; varying float vH;
      vec3 gw(vec4 w, vec3 p, inout vec3 ta, inout vec3 bi){ float k = 6.28318 / w.w; float c = sqrt(9.8 / k); vec2 d = normalize(w.xy);
        float f = k * (dot(d, p.xz) - c * uT); float a = w.z / k;
        ta += vec3(-d.x * d.x * (w.z * sin(f)), d.x * (w.z * cos(f)), -d.x * d.y * (w.z * sin(f)));
        bi += vec3(-d.x * d.y * (w.z * sin(f)), d.y * (w.z * cos(f)), -d.y * d.y * (w.z * sin(f)));
        return vec3(d.x * (a * cos(f)), a * sin(f), d.y * (a * cos(f))); }
      void main(){ vec3 p = (modelMatrix * vec4(position, 1.0)).xyz; vec3 ta = vec3(1, 0, 0), bi = vec3(0, 0, 1), g = p;
        float fade = 1.0 - smoothstep(250.0, 650.0, length(p.xz - cameraPosition.xz));
        for (int i = 0; i < 4; i++) g += gw(uW[i], p, ta, bi) * fade;
        vN = normalize(cross(bi, ta)); vWP = g; vH = g.y; gl_Position = projectionMatrix * viewMatrix * vec4(g, 1.0); }`,
    fragmentShader: `uniform float uT, uFogD, uAlpha; uniform vec3 uDeepW, uShal; varying vec3 vWP; varying vec3 vN; varying float vH;
      ${SKYFN} ${NOISE}
      void main(){ vec2 q = vWP.xz; float t = uT;
        vec3 dn = vec3(sin(q.x * 1.9 + t * 2.1) * .5 + sin(q.x * 3.7 - q.y * 2.3 + t * 3.1) * .3 + sin(dot(q, vec2(5.1, 6.7)) + t * 4.0) * .15, 0.0,
                       sin(q.y * 2.3 - t * 1.7) * .5 + sin(q.y * 4.1 + q.x * 1.7 + t * 2.7) * .3 + sin(dot(q, vec2(-6.3, 4.9)) + t * 3.6) * .15);
        float dist = length(vWP - cameraPosition);
        vec3 n = normalize(vN + dn * .09 * (1.0 - smoothstep(30.0, 160.0, dist)));
        vec3 v = normalize(cameraPosition - vWP);
        float fr = .02 + .98 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
        vec3 r = reflect(-v, n); r.y = abs(r.y);
        vec3 sky = skyCol(r);
        float sss = pow(max(dot(v, -uSun), 0.0), 3.0) * smoothstep(-.2, .6, vH) * .5 + smoothstep(-.3, .7, vH) * .35;
        vec3 wat = mix(uDeepW, uShal, clamp(sss, 0.0, 1.0));
        vec3 c = mix(wat, sky * .9, clamp(fr * .95, 0.0, 1.0));
        float sp = max(dot(r, uSun), 0.0); c += uSunCol * (pow(sp, 900.0) * 6.0 + pow(sp, 90.0) * .25);
        float foam = smoothstep(.42, .7, vH + fbm(q * .7 + t * .2) * .4 - .2) * (1.0 - smoothstep(40.0, 200.0, dist));
        c = mix(c, vec3(.92, .96, 1.0), foam * .5);
        float fogF = 1.0 - exp(-dist * uFogD);
        c = mix(c, uHor, fogF);
        float a = mix(uAlpha, 1.0, clamp(fr * 2.2 + fogF + foam, 0.0, 1.0));
        gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  U.uAlpha = { value: .62 };
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 2; return o;
}

/* ======================= procedural grey whale ======================= */
function hermite(xs, ys) {
  const n = xs.length, m = ys.map((y, i) => i === 0 ? (ys[1] - y) / (xs[1] - xs[0]) : i === n - 1 ? (y - ys[n - 2]) / (xs[n - 1] - xs[n - 2]) : (ys[i + 1] - ys[i - 1]) / (xs[i + 1] - xs[i - 1]));
  return u => { let i = 0; while (i < n - 2 && u > xs[i + 1]) i++; const h = xs[i + 1] - xs[i], t = clamp((u - xs[i]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]; };
}
const PU = [0, .05, .12, .22, .36, .5, .64, .76, .85, .92, .955];
const RY = hermite(PU, [.24, .36, .58, .88, 1.14, 1.28, 1.26, 1.13, .95, .76, .58]);
const RZ = hermite(PU, [.1, .16, .36, .72, 1.08, 1.27, 1.25, 1.08, .88, .68, .52]);
const CY = hermite([0, .12, .3, .5, .7, .85, .95, 1], [.3, .22, .1, 0, -.03, -.1, -.2, -.26]);
const L = 12, X0 = -6;
function prof(u) {   // half-height, half-width and centre of the body at u (0 tail → 1 snout), with round caps at both ends
  let ry, rz;
  if (u > .955) { const k = Math.sqrt(Math.max(0, 1 - Math.pow((u - .955) / .045, 2))); ry = RY(.955) * k; rz = RZ(.955) * k; }
  else if (u < .015) { const k = Math.sqrt(Math.max(0, 1 - Math.pow((.015 - u) / .015, 2))); ry = RY(.015) * (.4 + .6 * k); rz = RZ(.015) * (.4 + .6 * k); }
  else { ry = RY(u); rz = RZ(u); }
  return { ry, rz, cy: CY(u) };
}
function surf(u, th, out = 0) {   // a point on the skin; th = 0 on top, π underneath
  const { ry, rz, cy } = prof(u), c = Math.cos(th), s = Math.sin(th);
  const belly = c < 0 ? .86 : 1;
  let bump = 0; for (let k = 0; k < 9; k++) { const uk = .13 + k * .026; bump += Math.exp(-Math.pow((u - uk) / .009, 2)) * (.075 - k * .005); }
  bump *= Math.exp(-Math.pow(Math.atan2(s, c) / .3, 2));
  return new THREE.Vector3(X0 + L * u, cy + (ry * c * belly + bump) * (1 + out), rz * s * (1 + .05 * Math.cos(2 * th)) * (1 + out));
}
function bodyGeo() {
  const NU = 150, NT = 56, pos = [], uv = [], idx = [];
  for (let i = 0; i <= NU; i++) { const sI = i / NU, u = .5 - .5 * Math.cos(Math.PI * sI);
    for (let j = 0; j <= NT; j++) { const th = j / NT * Math.PI * 2, p = surf(u, th); pos.push(p.x, p.y, p.z); uv.push(u, j / NT); } }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NT; j++) { const a = i * (NT + 1) + j, b = a + NT + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  // the seam along the back: average the duplicated normals so no line shows
  const n = g.attributes.normal; for (let i = 0; i <= NU; i++) { const a = i * (NT + 1), b = a + NT; const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1;
    n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  return g;
}
function flukeGeo() {
  const s = new THREE.Shape();
  s.moveTo(.16, 0); s.quadraticCurveTo(.9, .15, 2.35, 1.35); s.quadraticCurveTo(1.6, 1.55, .9, 1.3); s.quadraticCurveTo(.35, 1.32, 0, 1.05);
  s.quadraticCurveTo(-.35, 1.32, -.9, 1.3); s.quadraticCurveTo(-1.6, 1.55, -2.35, 1.35); s.quadraticCurveTo(-.9, .15, -.16, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: .07, bevelEnabled: true, bevelThickness: .07, bevelSize: .07, bevelSegments: 4, curveSegments: 22, steps: 1 });
  g.translate(0, 0, -.035); const sl = .66, sb = .8;
  g.applyMatrix4(new THREE.Matrix4().set(0, -sb, 0, X0 + .35, 0, 0, 1, prof(0).cy + .02, -sl, 0, 0, 0, 0, 0, 0, 1));
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); const p = g.attributes.position, uv = []; for (let i = 0; i < p.count; i++) uv.push(.03, .08 + p.getY(i) * .04); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = mergeVertices(g, 1e-4); m.computeVertexNormals(); return m;
}
function flipperGeo() {
  const s = new THREE.Shape(); s.moveTo(0, -.3); s.quadraticCurveTo(1.3, -.42, 2.1, -.04); s.quadraticCurveTo(1.25, .34, 0, .3); s.quadraticCurveTo(-.1, 0, 0, -.3);
  const g = new THREE.ExtrudeGeometry(s, { depth: .06, bevelEnabled: true, bevelThickness: .06, bevelSize: .05, bevelSegments: 3, curveSegments: 16 }); g.translate(0, 0, -.03);
  g.deleteAttribute('uv'); const p = g.attributes.position, uv = []; for (let i = 0; i < p.count; i++) uv.push(.7, .3 + p.getY(i) * .05); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
function skinTex(calf) {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const b = document.createElement('canvas'); b.width = W; b.height = H; const bx = b.getContext('2d'); bx.fillStyle = '#808080'; bx.fillRect(0, 0, W, H);
  const gr = x.createLinearGradient(0, 0, 0, H);
  const top = calf ? '#46515d' : '#525d68', side = calf ? '#636f7b' : '#76818c', bel = calf ? '#8c97a2' : '#aeb6be';
  [[0, top], [.22, side], [.4, bel], [.5, bel], [.6, bel], [.78, side], [1, top]].forEach(([o, col]) => gr.addColorStop(o, col)); x.fillStyle = gr; x.fillRect(0, 0, W, H);
  const blob = (cx, cy, r, col, a, sx = 1.6) => { for (const dy of [0, -H, H]) { const g = x.createRadialGradient(cx, cy + dy, 0, cx, cy + dy, r);
    g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); x.save(); x.translate(cx, cy + dy); x.scale(sx, 1); x.translate(-cx, -cy - dy); x.fillStyle = g; x.beginPath(); x.arc(cx, cy + dy, r, 0, 7); x.fill(); x.restore(); } };
  for (let i = 0; i < (calf ? 120 : 520); i++) blob(rnd(0, W), rnd(0, H), rnd(5, calf ? 18 : 30), Math.random() < .7 ? '235,242,248' : '40,52,66', rnd(.06, calf ? .12 : .28));
  if (!calf) {   // barnacle clusters + whale lice + scratches
    const cl = (cx, cy, n, s) => { for (let i = 0; i < n; i++) { const a = rnd(0, 7), d = Math.pow(Math.random(), .6) * s, px = cx + Math.cos(a) * d * 1.4, py = cy + Math.sin(a) * d, r = rnd(1.5, 5);
      for (const dy of [0, -H, H]) { x.fillStyle = `rgba(${Math.random() < .25 ? '214,170,120' : '242,236,220'},${rnd(.6, .95)})`; x.beginPath(); x.arc(px, py + dy, r, 0, 7); x.fill();
        x.fillStyle = 'rgba(70,70,70,.5)'; x.beginPath(); x.arc(px, py + dy, r * .35, 0, 7); x.fill();
        const bg = bx.createRadialGradient(px, py + dy, 0, px, py + dy, r * 1.4); bg.addColorStop(0, '#fff'); bg.addColorStop(1, 'rgba(255,255,255,0)'); bx.fillStyle = bg; bx.beginPath(); bx.arc(px, py + dy, r * 1.4, 0, 7); bx.fill(); } } };
    for (let i = 0; i < 26; i++) cl(rnd(.8, .99) * W, rnd(-.13, .13) * H + (Math.random() < .5 ? 0 : H) + rnd(-.05, .05) * H, 26, rnd(8, 22));
    for (let i = 0; i < 16; i++) cl(rnd(.25, .8) * W, rnd(.05, .95) * H, 14, rnd(6, 14));
    x.strokeStyle = 'rgba(240,244,248,.35)'; x.lineCap = 'round'; for (let i = 0; i < 40; i++) { x.lineWidth = rnd(1, 2.5); x.beginPath(); const sx = rnd(0, W), sy = rnd(0, H); x.moveTo(sx, sy); x.quadraticCurveTo(sx + rnd(-30, 30), sy + rnd(-10, 10), sx + rnd(-60, 60), sy + rnd(-15, 15)); x.stroke(); }
    for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(222,140,70,${rnd(.4, .8)})`; x.beginPath(); x.arc(rnd(.55, 1) * W, rnd(0, H), rnd(1.2, 2.6), 0, 7); x.fill(); }
  }
  // throat grooves underneath the head
  x.strokeStyle = 'rgba(60,72,88,.35)'; x.lineWidth = 3; for (const yy of [.45, .5, .55]) { x.beginPath(); x.moveTo(.8 * W, yy * H); x.lineTo(.93 * W, (yy - .5) * .6 * H + .5 * H); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapT = THREE.RepeatWrapping;
  const bt = new THREE.CanvasTexture(b); bt.wrapT = THREE.RepeatWrapping;
  return { t, bt };
}
let SKIN = null, CALFSKIN = null;
function makeWhale({ calf = false } = {}) {
  if (!SKIN) { SKIN = skinTex(false); CALFSKIN = skinTex(true); }
  const sk = calf ? CALFSKIN : SKIN;
  const U = { uT: { value: rnd(0, 6) }, uA: { value: .36 }, uK: { value: .46 }, uArch: { value: 0 }, uBend: { value: 0 }, uSway: { value: .12 } };
  const skin = Mat({ map: sk.t, bumpMap: sk.bt, bumpScale: calf ? 0 : 3, roughness: .42, metalness: 0, clearcoat: .55, clearcoatRoughness: .3, envMapIntensity: .55 }, U, true);
  const flipM = Mat({ map: sk.t, roughness: .45, clearcoat: .5, clearcoatRoughness: .3, color: 0xdde6ee }, null, false);
  const root = new THREE.Group(), tilt = new THREE.Group(); root.add(tilt); tilt.scale.set(1, 1.17, 1.22);   // a stout, heavy body
  const body = new THREE.Mesh(mergeGeometries([bodyGeo(), flukeGeo()], false), skin);
  tilt.add(body);
  const headPiv = new THREE.Group(), head = new THREE.Group(); headPiv.position.x = XH; head.position.x = -XH; headPiv.add(head); tilt.add(headPiv);
  // flippers
  const fl = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(), p = surf(.72, Math.PI * .66, -.06); piv.position.set(p.x, p.y, p.z * s);
    const m = new THREE.Mesh(flipperGeo(), flipM); m.rotation.set(-Math.PI / 2, 0, 0); const holder = new THREE.Group(); holder.add(m);
    const tip = new THREE.Vector3(-.5, -.42, .76 * s).normalize(); holder.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), tip);
    holder.rotateX(s * .45); piv.add(holder); head.add(piv); fl.push(piv); piv.userData.base = piv.rotation.clone(); piv.userData.s = s; }
  // eyes: friendly, glossy, with a lid that blinks
  const eyes = [], eR = calf ? .3 : .25;
  const scl = new THREE.MeshPhysicalMaterial({ color: 0xf5f8fc, roughness: .25, clearcoat: 1 }), iris = new THREE.MeshPhysicalMaterial({ color: 0x1b2330, roughness: .08, clearcoat: 1 }),
    hiM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const s of [1, -1]) { const p = surf(.865, Math.PI * .56, -.02), n = new THREE.Vector3(.18, -.08, s).normalize();
    const g = new THREE.Group(); g.position.set(p.x, p.y, p.z * s); g.lookAt(g.position.clone().add(n));
    const lid = new THREE.Group(); g.add(lid);
    const sc = new THREE.Mesh(new THREE.SphereGeometry(eR, 24, 16), scl); sc.scale.set(1, .9, .6); lid.add(sc);
    const ir = new THREE.Mesh(new THREE.SphereGeometry(eR * .64, 20, 14), iris); ir.position.set(eR * .12, -eR * .02, eR * .32); ir.scale.set(1, 1, .7); lid.add(ir);
    const hi = new THREE.Mesh(new THREE.SphereGeometry(eR * .17, 10, 8), hiM); hi.position.set(eR * .3, eR * .25, eR * .7); lid.add(hi);
    const hi2 = new THREE.Mesh(new THREE.SphereGeometry(eR * .08, 8, 6), hiM); hi2.position.set(-eR * .05, -eR * .2, eR * .72); lid.add(hi2);
    // a soft brow ridge above the eye
    const br = new THREE.Mesh(new THREE.TorusGeometry(eR * 1.05, eR * .2, 8, 20, Math.PI * .9), flipM); br.rotation.z = Math.PI * .05; br.position.z = -eR * .05; br.scale.set(1, .95, .6); g.add(br);
    head.add(g); eyes.push(lid); }
  // the smile: a dark line from the snout back, curling up at the corner
  for (const s of [1, -1]) { const pts = []; for (let i = 0; i <= 30; i++) { const k = i / 30, u = .992 - k * .17, th = Math.PI * (.64 - .07 * Math.pow(k, 2.2));
    const p = surf(u, th, .006); pts.push(new THREE.Vector3(p.x, p.y, p.z * s)); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, calf ? .03 : .034, 6), new THREE.MeshStandardMaterial({ color: 0x1e2935, roughness: .5 })); head.add(m);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 10), new THREE.MeshStandardMaterial({ color: 0xf2a7b8, roughness: .8, transparent: true, opacity: .45 }));
    const cp = surf(.83, Math.PI * .62, .005); cheek.position.set(cp.x, cp.y, cp.z * s); cheek.scale.set(1, .6, .15); if (calf) head.add(cheek); }
  // blowholes
  const bh = new THREE.MeshStandardMaterial({ color: 0x1f2a36, roughness: .6 });
  for (const s of [1, -1]) { const p = surf(.83, 0, -.03); const m = new THREE.Mesh(new THREE.SphereGeometry(.11, 12, 8), bh); m.position.set(p.x, p.y + .02, s * .1); m.scale.set(1.6, .4, .55); m.rotation.y = s * .35; head.add(m); }
  const blow = new THREE.Object3D(); const bp = surf(.83, 0); blow.position.set(bp.x, bp.y + .15, 0); head.add(blow);
  // 3D barnacles on the head
  if (!calf) { const geo = new THREE.IcosahedronGeometry(.05, 0), mat = new THREE.MeshStandardMaterial({ color: 0xe9e2d0, roughness: .95, flatShading: true });
    const n = 70, im = new THREE.InstancedMesh(geo, mat, n), d = new THREE.Object3D(), col = new THREE.Color();
    for (let i = 0; i < n; i++) { const u = rnd(.8, .975), th = (Math.random() < .5 ? 1 : -1) * Math.pow(Math.random(), 1.3) * Math.PI * .4, p = surf(u, th, -.01);
      d.position.copy(p); d.scale.setScalar(rnd(.6, 1.6)); d.scale.y *= .55; d.lookAt(p.clone().add(new THREE.Vector3(0, Math.cos(th), Math.sin(th)))); d.rotateX(Math.PI / 2); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
      im.setColorAt(i, col.set(Math.random() < .2 ? 0xd9a777 : 0xefe9da)); }
    head.add(im); }
  if (calf) root.scale.setScalar(.42);
  const W = { root, tilt, body, U, blow, fl, eyes, calf, wave: 0, blinkT: rnd(1, 4), speed: 1.5, tempo: calf ? .7 : .58,
    lift: 0, pitch: 0, roll: 0, yawX: 0, pk: 1, ph: 0, turn: 0, path: null, base: null, busy: false,
    point(x, y, z) { const b = bendAt(x, U); return tilt.localToWorld(new THREE.Vector3(x, y + b[0], z + b[1])); },
    update(dt, t) {
      U.uT.value += dt * this.speed * this.tempo;
      const a = bendF(XH, U), b = bendF(XH - .1, U); headPiv.position.set(XH, a[0], a[1]); headPiv.rotation.set(0, -Math.atan((a[1] - b[1]) / .1), Math.atan((a[0] - b[0]) / .1));
      this.blinkT -= dt; if (this.blinkT < 0) { this.blinkT = rnd(2.5, 5.5); eyes.forEach(e => gsap.to(e.scale, { y: .08, duration: .09, yoyo: true, repeat: 1, ease: 'power1.in' })); }
      const ph = U.uT.value;
      fl.forEach(f => { const s = f.userData.s; f.rotation.x = s * (.22 * Math.sin(ph + 1.2) + s * this.turn * 1.4) - s * this.wave * (.9 + .35 * Math.sin(t * 4.5)); f.rotation.z = .12 * Math.sin(ph + .6); f.rotation.y = .1 * Math.sin(ph); });
    } };
  return W;
}

/* ======================= particles: blow spout + splashes ======================= */
function makeSpray(n = 900) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), A = new Float32Array(n), S = new Float32Array(n);
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.BufferAttribute(A, 1)); g.setAttribute('aS', new THREE.BufferAttribute(S, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uScale: { value: 600 }, uCol: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: 'attribute float aA, aS; varying float vA; uniform float uScale; void main(){ vA = aA; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aS * uScale / -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying float vA; uniform vec3 uCol; void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .05, d) * vA; if (a < .01) discard; gl_FragColor = vec4(uCol, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5;
  const parts = Array.from({ length: n }, () => ({ life: 0, max: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 1, g: 6, drag: 1 })); let k = 0;
  const sp = { pts, clear() { parts.forEach(q => q.life = 0); }, emit(pos, vel, o = {}) { const q = parts[k = (k + 1) % n]; q.p.copy(pos); q.v.copy(vel); q.life = q.max = o.life || rnd(1.2, 2); q.s0 = o.size || rnd(.25, .5); q.s1 = o.grow || q.s0 * 3; q.g = o.g ?? 6; q.drag = o.drag ?? 1.2; q.a = o.a ?? .85; },
    blow(pos, heading = 0, big = 1) { for (let i = 0; i < 300 * big; i++) { const lobe = Math.random() < .5 ? 1 : -1, sp2 = rnd(5, 9.5) * Math.sqrt(big);
        const v = new THREE.Vector3(rnd(-.25, .25), 1, lobe * rnd(.12, .32)).normalize().multiplyScalar(sp2).applyAxisAngle(new THREE.Vector3(0, 1, 0), heading);
        this.emit(pos.clone().add(new THREE.Vector3(rnd(-.06, .06), 0, rnd(-.06, .06))), v, { life: rnd(1.2, 2.4), size: rnd(.08, .2) * big, grow: rnd(.5, 1.1) * big, g: 4, drag: 1.5, a: rnd(.25, .5) }); } SND.blow(); },
    splash(pos, r = 2, big = 1) { for (let i = 0; i < 380 * big; i++) { const a = rnd(0, 6.283), d = rnd(0, r), up = rnd(4, 12) * big;
        this.emit(pos.clone().add(new THREE.Vector3(Math.cos(a) * d, rnd(0, .3), Math.sin(a) * d)), new THREE.Vector3(Math.cos(a) * rnd(1, 5), up, Math.sin(a) * rnd(1, 5)), { life: rnd(.7, 1.4), size: rnd(.06, .16) * big, grow: rnd(.2, .5) * big, g: 16, drag: .4, a: .85 }); }
      for (let i = 0; i < 60 * big; i++) { const a = rnd(0, 6.283), d = rnd(0, r * 1.2);   // soft mist close to the water
        this.emit(pos.clone().add(new THREE.Vector3(Math.cos(a) * d, rnd(.2, 1.2), Math.sin(a) * d)), new THREE.Vector3(Math.cos(a) * rnd(.5, 2), rnd(.5, 2.5), Math.sin(a) * rnd(.5, 2)), { life: rnd(1.2, 2.2), size: rnd(.4, .8) * big, grow: rnd(1.5, 2.6) * big, g: .6, drag: 1.5, a: .28 }); }
      SND.splash(); },
    update(dt) { for (let i = 0; i < n; i++) { const q = parts[i]; if (q.life > 0) { q.life -= dt; q.v.y -= q.g * dt; q.v.multiplyScalar(Math.exp(-q.drag * dt)); q.p.addScaledVector(q.v, dt);
        const k2 = 1 - q.life / q.max; P[i * 3] = q.p.x; P[i * 3 + 1] = q.p.y; P[i * 3 + 2] = q.p.z; A[i] = q.life > 0 && q.p.y > -.2 ? q.a * Math.min(1, q.life * 2) * (1 - k2 * .4) : 0; S[i] = q.s0 + (q.s1 - q.s0) * k2; } else A[i] = 0; }
      g.attributes.position.needsUpdate = g.attributes.aA.needsUpdate = g.attributes.aS.needsUpdate = true; } };
  return sp;
}
function makeRings() {
  const m = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uA: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform float uA; void main(){ float d = length(vUv - .5) * 2.0; float r = smoothstep(.72, .86, d) * smoothstep(1.0, .9, d) + smoothstep(.9, .0, d) * .25; gl_FragColor = vec4(vec3(.95, .98, 1.0), r * uA); }' });
  const list = Array.from({ length: 8 }, () => { const r = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m()); r.rotation.x = -Math.PI / 2; r.visible = false; r.renderOrder = 3; return r; });
  let k = 0;
  return { list, ring(pos, size = 8, dur = 2.4) { const r = list[k = (k + 1) % list.length]; r.visible = true; r.position.set(pos.x, .25, pos.z); r.scale.setScalar(1);
    gsap.killTweensOf(r.scale); gsap.killTweensOf(r.material.uniforms.uA);
    gsap.fromTo(r.scale, { x: size * .2, y: size * .2, z: 1 }, { x: size, y: size, duration: dur, ease: 'power2.out' });
    gsap.fromTo(r.material.uniforms.uA, { value: .9 }, { value: 0, duration: dur, ease: 'power1.in', onComplete: () => r.visible = false }); } };
}

/* ======================= OCEAN WORLD (three moods) ======================= */
const MOODS = {
  day: { zen: '#1a5fc4', hor: '#a6d6f2', sun: [-.45, .42, -.8], sunCol: '#fff1d6', haze: .55, cloud: .38, cLit: '#ffffff', cDark: '#a9bccf', deep: '#03304c', shal: '#0d8c9e', under: '#0a4a68', fog: .0022, exp: 1.0, hemi: ['#cfe8ff', '#1d5b7a'], sunI: 2.6 },
  arctic: { zen: '#40699a', hor: '#c6d7e6', sun: [.5, .16, -.85], sunCol: '#ffe6cf', haze: .65, cloud: .75, cLit: '#f4f7fb', cDark: '#9aaabd', deep: '#082a42', shal: '#2c7f93', under: '#123f57', fog: .003, exp: 1.02, hemi: ['#e8f1fb', '#24506a'], sunI: 1.8 },
  mexico: { zen: '#2e3f8f', hor: '#ffb27a', sun: [-.25, .07, -.97], sunCol: '#ffb25e', haze: .38, cloud: .35, cLit: '#ffd2a8', cDark: '#7d5f8f', deep: '#0d3150', shal: '#2a8e8c', under: '#11425a', fog: .004, exp: 1.05, hemi: ['#ffd9b8', '#1b4a63'], sunI: 2.4 }
};
function buildOcean() {
  const scene = new THREE.Scene();
  const SU = { uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0, .4, -1).normalize() }, uHaze: { value: .5 },
    uCloud: { value: .4 }, uTimeS: { value: 0 }, uCloudLit: { value: new THREE.Color() }, uCloudDark: { value: new THREE.Color() } };
  const sky = makeSky(SU); scene.add(sky);
  const ocean = makeOcean(Object.assign({}, { uZen: SU.uZen, uHor: SU.uHor, uSunCol: SU.uSunCol, uSun: SU.uSun, uHaze: SU.uHaze })); scene.add(ocean);
  const deep = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshBasicMaterial({ color: 0x06304d, fog: false })); deep.rotation.x = -Math.PI / 2; deep.position.y = -16; scene.add(deep);
  const sun = new THREE.DirectionalLight(0xffffff, 2.5); scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x1d5b7a, .9); scene.add(hemi);
  scene.fog = new THREE.FogExp2(0xc4e4f4, .004);
  // env map from a sky-only scene (re-baked per mood)
  const envScene = new THREE.Scene(); const envSky = makeSky(SU); envSky.scale.setScalar(.01); envScene.add(envSky);
  const pmrem = R ? new THREE.PMREMGenerator(R) : null; let envRT = null;

  const whale = makeWhale(); scene.add(whale.root);
  const calf = makeWhale({ calf: true }); scene.add(calf.root); calf.root.visible = false; calf.speed = 2.2; calf.U.uA.value = .38;
  const spray = makeSpray(LOW ? 1100 : 1600); scene.add(spray.pts);
  const rings = makeRings(); rings.list.forEach(r => scene.add(r));

  // icebergs (Arctic)
  const ice = new THREE.Group(); scene.add(ice);
  const iceM = waterMat(new THREE.MeshStandardMaterial({ color: 0xeaf4fb, roughness: .25, metalness: 0, flatShading: true, emissive: 0x2f7fb8, emissiveIntensity: .16 }), null, false);
  const berg = (w, h, seed, det = 3) => { const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = .22 * Math.sin(v.x * 3.1 + seed) * Math.cos(v.z * 2.7 + seed * 1.3) + .12 * Math.sin(v.y * 6 + v.x * 4 + seed * 2);
      v.multiplyScalar(1 + n); if (v.y > .35) v.y = .35 + (v.y - .35) * .35; v.x *= w; v.z *= w * rnd(.6, 1); v.y = v.y * h; p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return new THREE.Mesh(g, iceM); };
  [[-38, -70, 14, 9], [13, -20, 6, 5], [30, -60, 12, 9], [55, -120, 22, 13], [-120, -260, 40, 20], [140, -300, 34, 18], [22, -42, 4, 3], [-16, -22, 2.2, 1.5], [30, 6, 2.8, 1.8], [-48, -8, 3.6, 2.4], [90, -60, 9, 6], [-75, -140, 12, 9]].forEach(([x, z, w, h], i) => {
    const b = berg(w, h, i * 1.7); b.position.set(x, -.15 * h, z); b.rotation.y = rnd(0, 6); b.userData.ph = rnd(0, 6); ice.add(b); });
  // floe pieces
  for (let i = 0; i < 26; i++) { const b = berg(rnd(.6, 1.7), rnd(.35, .6), i * 3.1, 1); const a = rnd(0, 6.28), d = rnd(14, 70); b.position.set(Math.cos(a) * d, -.08, Math.sin(a) * d - 10); b.userData.ph = rnd(0, 6); ice.add(b); }
  // snow
  const snowN = LOW ? 900 : 1600, snowG = new THREE.BufferGeometry(), snowP = new Float32Array(snowN * 3);
  for (let i = 0; i < snowN; i++) { snowP[i * 3] = rnd(-40, 40); snowP[i * 3 + 1] = rnd(-2, 26); snowP[i * 3 + 2] = rnd(-50, 25); }
  snowG.setAttribute('position', new THREE.BufferAttribute(snowP, 3));
  const flake = document.createElement('canvas'); flake.width = flake.height = 64; { const g = flake.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.5, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
  const snow = new THREE.Points(snowG, new THREE.PointsMaterial({ color: 0xffffff, size: .16, map: new THREE.CanvasTexture(flake), transparent: true, opacity: .95, depthWrite: false })); snow.frustumCulled = false; scene.add(snow);
  // Mexican coast: warm desert hills + a few palms
  const coast = new THREE.Group(); scene.add(coast);
  const hills = (z, h, col, seed) => { const g = new THREE.PlaneGeometry(1400, 1, 220, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i); if (p.getY(i) > 0) p.setY(i, h * (.45 + .35 * Math.sin(x * .012 + seed) + .2 * Math.sin(x * .041 + seed * 2) + .08 * Math.sin(x * .13)) ); else p.setY(i, -2); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: col, roughness: 1 })); m.position.set(0, 0, z); return m; };
  coast.add(hills(-330, 38, 0xb4683d, 1), hills(-250, 22, 0xc98a56, 4));
  const palmM = new THREE.MeshStandardMaterial({ color: 0x3b2a26, roughness: 1 }), leafM = new THREE.MeshStandardMaterial({ color: 0x2f4a2a, roughness: 1, side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) { const pg = new THREE.Group(), h = rnd(9, 14); const tr = new THREE.Mesh(new THREE.CylinderGeometry(.25, .4, h, 6), palmM); tr.position.y = h / 2; tr.rotation.z = rnd(-.12, .12); pg.add(tr);
    for (let k = 0; k < 7; k++) { const lf = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.1), leafM); lf.geometry.translate(2.5, 0, 0); lf.position.y = h; lf.rotation.set(rnd(-.3, .3), k / 7 * 6.28, -.35); pg.add(lf); }
    pg.position.set(rnd(-140, 140), 0, -240 + rnd(-6, 6)); coast.add(pg); }

  // travel things (paragraph 3)
  const things = new THREE.Group(); scene.add(things);
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const suitcase = new THREE.Group();
  { const leather = new THREE.MeshStandardMaterial({ color: 0x2f9c95, roughness: .45 }), strap = new THREE.MeshStandardMaterial({ color: 0x6b3b1f, roughness: .6 }), gold = new THREE.MeshStandardMaterial({ color: 0xf4c04e, roughness: .25, metalness: .8 });
    const b = new THREE.Mesh(new RoundedBoxGeometry(2.6, 1.9, .95, 5, .18), leather); suitcase.add(b);
    for (const x of [-.7, .7]) { const s = new THREE.Mesh(new THREE.BoxGeometry(.2, 1.96, 1.0), strap); s.position.x = x; suitcase.add(s); const bk = new THREE.Mesh(new THREE.BoxGeometry(.26, .2, .06), gold); bk.position.set(x, .2, .5); suitcase.add(bk); }
    const hd = new THREE.Mesh(new THREE.TorusGeometry(.38, .07, 10, 24, Math.PI), strap); hd.position.y = .95; suitcase.add(hd);
    const st = (txt, col, x, y, r) => { const m = new THREE.Mesh(new THREE.CircleGeometry(.34, 28), new THREE.MeshStandardMaterial({ roughness: .6, map: tex(256, 256, (g, w, h) => { g.fillStyle = col; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.font = 'bold 56px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 132); }) }));
      m.position.set(x, y, .49); m.rotation.z = r; suitcase.add(m); };
    st('ARCTIC', '#0284c7', -.05, .42, -.2); st('MEXICO', '#ea580c', .05, -.4, .15); }
  const passport = new THREE.Group();
  { const cover = tex(512, 700, (g, w, h) => { g.fillStyle = '#7a1730'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8c36a'; g.fillStyle = '#e8c36a'; g.textAlign = 'center'; g.font = 'bold 74px Fredoka, sans-serif'; g.fillText('PASSPORT', w / 2, 150);
      g.lineWidth = 9; g.beginPath(); g.arc(w / 2, 380, 120, 0, 7); g.stroke(); g.beginPath(); g.ellipse(w / 2, 380, 52, 120, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(w / 2 - 120, 380); g.lineTo(w / 2 + 120, 380); g.stroke();
      g.beginPath(); g.moveTo(w / 2 - 104, 320); g.lineTo(w / 2 + 104, 320); g.moveTo(w / 2 - 104, 440); g.lineTo(w / 2 + 104, 440); g.stroke(); g.font = 'bold 46px Fredoka, sans-serif'; g.fillText('🐋', w / 2, 620); });
    const red = new THREE.MeshStandardMaterial({ color: 0x7a1730, roughness: .5 }), page = new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: .9 }), front = new THREE.MeshStandardMaterial({ map: cover, roughness: .5 });
    passport.add(new THREE.Mesh(new RoundedBoxGeometry(1.25, 1.7, .16, 3, .04), [page, red, red, red, front, red])); }
  const ticket = new THREE.Group();
  { const t = tex(1024, 440, (g, w, h) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); g.fillStyle = '#0ea5e9'; g.fillRect(0, 0, w, 96); g.fillStyle = '#fff'; g.font = 'bold 60px Fredoka, sans-serif'; g.fillText('✈  TICKET', 40, 70);
      g.fillStyle = '#0f2440'; g.font = 'bold 74px Fredoka, sans-serif'; g.fillText('ARCTIC', 40, 220); g.fillStyle = '#ea580c'; g.fillText('→ MEXICO', 40, 320);
      g.strokeStyle = '#94a3b8'; g.setLineDash([16, 14]); g.lineWidth = 6; g.beginPath(); g.moveTo(760, 110); g.lineTo(760, 430); g.stroke(); g.setLineDash([]);
      for (let i = 0; i < 26; i++) { g.fillStyle = '#0f2440'; g.fillRect(800 + i * 7.5, 150, Math.random() < .5 ? 3 : 5, 200); } });
    ticket.add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.03, .03), [new THREE.MeshStandardMaterial({ color: 0xfffaf0 }), new THREE.MeshStandardMaterial({ color: 0xfffaf0 }), new THREE.MeshStandardMaterial({ color: 0xfffaf0 }), new THREE.MeshStandardMaterial({ color: 0xfffaf0 }), new THREE.MeshStandardMaterial({ map: t, roughness: .6 }), new THREE.MeshStandardMaterial({ color: 0xf1e7d0 })])); }
  const crossTex = tex(256, 256, (g) => { g.strokeStyle = '#e5232b'; g.lineCap = 'round'; g.lineWidth = 34; g.beginPath(); g.moveTo(50, 50); g.lineTo(206, 206); g.moveTo(206, 50); g.lineTo(50, 206); g.stroke(); });
  const TH = [['ticket', ticket, [.1, 4.9, 5.5]], ['passport', passport, [2.0, 3.2, 6.8]], ['suitcase', suitcase, [4.1, 4.6, 3]]].map(([k, o, p]) => {
    const cr = new THREE.Sprite(new THREE.SpriteMaterial({ map: crossTex, depthTest: false, transparent: true })); cr.scale.setScalar(2.2); cr.visible = false; cr.renderOrder = 9; o.add(cr);
    o.userData = { key: k, home: new THREE.Vector3(...p), ph: rnd(0, 6), gone: false, cross: cr }; o.position.set(...p); o.traverse(m => { if (m.isMesh) m.userData.thing = o; }); things.add(o); return o; });

  const S = { scene, whale, calf, spray, rings, ice, snow, coast, things, TH, mood: 'day', mode: 'cover', t: 0, auto: null };
  const TM = [], later = (f, ms) => TM.push(setTimeout(f, ms)), every = (f, ms) => { clearInterval(S.auto); S.auto = setInterval(f, ms); };
  const TLS = [], track = tl => (TLS.push(tl), tl.timeScale(.72), tl);   // slow, heavy moves
  S.setMood = key => { const M = MOODS[key]; S.mood = key;
    SU.uZen.value.set(M.zen); SU.uHor.value.set(M.hor); SU.uSunCol.value.set(M.sunCol); SU.uSun.value.set(...M.sun).normalize(); SU.uHaze.value = M.haze; SU.uCloud.value = M.cloud;
    SU.uCloudLit.value.set(M.cLit); SU.uCloudDark.value.set(M.cDark);
    ocean.material.uniforms.uDeepW.value.set(M.deep); ocean.material.uniforms.uShal.value.set(M.shal); ocean.material.uniforms.uFogD.value = M.fog;
    G.uDeep.value.set(M.under); deep.material.color.set(M.under).multiplyScalar(.75);
    scene.fog.color.set(M.hor); scene.fog.density = M.fog * .9;
    sun.position.copy(SU.uSun.value).multiplyScalar(100); sun.color.set(M.sunCol); sun.intensity = M.sunI; hemi.color.set(M.hemi[0]); hemi.groundColor.set(M.hemi[1]);
    if (R) R.toneMappingExposure = M.exp;
    ice.visible = key === 'arctic'; snow.visible = false; coast.visible = key === 'mexico'; calf.root.visible = key === 'mexico';
    if (pmrem) { if (envRT) envRT.dispose(); envRT = pmrem.fromScene(envScene, 0, .1, 100); scene.environment = envRT.texture; } };
  S.setMood('day');

  /* whale behaviours: actions tween offsets (lift, pitch, roll, yaw, arch); update() composes them with the swim path */
  const W = whale;
  const fig8 = (cx, cz, A, B, w) => ({ w, at: th => [cx + A * Math.sin(th), cz + B * Math.sin(2 * th)] });
  const offs = w => { w.lift = w.pitch = w.roll = w.yawX = w.wave = 0; w.pk = 1; w.U.uArch.value = 0; w.U.uBend.value = 0; };
  S.place = (x, y, z, yaw, path) => { TLS.splice(0).forEach(tl => tl.kill()); [W, W.U.uArch, W.U.uBend, W.U.uA, W.root.position, W.root.rotation, W.tilt.rotation].forEach(o => gsap.killTweensOf(o));
    offs(W); W.base = { x, y, z, yaw }; W.path = path || null; W.ph = rnd(0, 6); W.busy = false; W.lastYaw = null; W.turn = 0; W.tilt.rotation.set(0, 0, 0); W.root.rotation.set(0, yaw, 0); W.root.position.set(x, y, z); };
  S.blowNow = (w = W, big = 1) => { w.root.updateMatrixWorld(true); const p = new THREE.Vector3(); w.blow.getWorldPosition(p); S.spray.blow(p, w.root.rotation.y, big * (w.calf ? .45 : 1)); };
  S.surfaceBlow = (w = W) => { if (w.busy) return; w.busy = 'act';
    track(gsap.timeline({ onComplete: () => w.busy = false })).to(w, { lift: .45, pitch: .06, duration: 1.1, ease: 'sine.inOut' }).add(() => S.blowNow(w)).to(w, { lift: 0, pitch: 0, duration: 1.6, ease: 'sine.inOut' }, '+=.9'); };
  S.waveHello = () => { if (W.busy) return; W.busy = 'act'; track(gsap.timeline({ onComplete: () => W.busy = false })).to(W, { pk: .25, roll: -.5, lift: .25, duration: .8, ease: 'sine.inOut' }).to(W, { wave: 1, duration: .4 }, '<.3')
    .to(W, { wave: 0, duration: .4 }, '+=1.8').to(W, { pk: 1, roll: 0, lift: 0, duration: 1, ease: 'sine.inOut' }, '<'); };
  S.spyhop = () => { if (W.busy) return; W.busy = 'act'; const U = W.U;   // the grey whale pokes its head straight up and looks around
    track(gsap.timeline({ onComplete: () => W.busy = false }))
      .to(W, { pk: 0, duration: .8 }).to(W, { lift: -1.4, duration: .8, ease: 'sine.in' }, 0)
      .to(W, { pitch: 1.32, lift: -2.2, duration: 1.8, ease: 'power2.out' }, .7).to(U.uArch, { value: -.25, duration: 1.8 }, .7).to(W, { speed: 2.4, duration: .6 }, .7)
      .add(() => { const p = W.root.position.clone(); S.rings.ring(p, 9); S.spray.splash(p.setY(0), 1.2, .45); }, 1.4)
      .to(W, { yawX: .45, duration: 1.1, ease: 'sine.inOut' }, 2.6).to(W, { yawX: -.4, duration: 1.4, ease: 'sine.inOut' }).to(W, { yawX: 0, duration: .9, ease: 'sine.inOut' })
      .to(W, { pitch: 0, lift: -1.2, duration: 1.7, ease: 'power2.inOut' }).to(U.uArch, { value: 0, duration: 1.7 }, '<').add(() => S.rings.ring(W.root.position, 12), '<.4')
      .to(W, { lift: 0, pk: 1, speed: 1.5, duration: 1.6, ease: 'sine.out' }); };
  S.flukeUp = () => { if (W.busy) return; W.busy = 'act'; const U = W.U; let drip = null;   // dives head first, the tail rises out of the water and waves
    track(gsap.timeline({ onComplete: () => { W.busy = false; clearInterval(drip); } }))
      .to(W, { lift: .35, pitch: .1, duration: .9, ease: 'sine.inOut' }).to(W, { pk: .35, duration: .9 }, 0)
      .to(W, { pitch: -.95, lift: -2.4, duration: 1.6, ease: 'power2.in' }).to(U.uArch, { value: .5, duration: 1.6, ease: 'power1.in' }, '<')
      .add(() => { drip = setInterval(() => { const p = W.point(-7, .3, rnd(-1.4, 1.4)); if (p.y > .3) for (let k = 0; k < 6; k++) S.spray.emit(p, new THREE.Vector3(rnd(-.4, .4), rnd(-.5, .5), rnd(-.4, .4)), { life: rnd(.6, 1.1), size: rnd(.05, .1), grow: .12, g: 9, drag: .2, a: .8 }); }, 90); }, '-=.5')
      .to(U.uA, { value: .55, duration: .5 }, '-=.6').to(W, { speed: 2.6, duration: .5 }, '<')
      .to(W, { pitch: -1.25, lift: -3.4, duration: 2.0, ease: 'sine.inOut' })
      .add(() => { clearInterval(drip); const p = W.point(-6.5, 0, 0).setY(0); S.spray.splash(p, 1.5, .55); S.rings.ring(p, 11); })
      .to(U.uArch, { value: 0, duration: 1.4 }).to(U.uA, { value: .3, duration: 1.4 }, '<').to(W, { speed: 1.5, duration: 1.4 }, '<')
      .to(W, { pitch: .18, lift: -1.5, duration: 1.6, ease: 'sine.inOut' }, '<').to(W, { pitch: 0, lift: 0, pk: 1, duration: 1.8, ease: 'sine.out' }); };
  S.breach = (onDone) => { if (W.busy) return; W.busy = 'breach'; const U = W.U; const st = W.root.position.clone(); const p = { k: 0 }; let s1 = false, s2 = false; const D = 13, H = 11;
    const yaw = W.root.rotation.y, dir = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)); st.addScaledVector(dir, -D * .3);
    W.speed = 3.4; U.uA.value = .5;
    track(gsap.timeline({ onComplete: () => { W.busy = false; W.speed = 1.5; U.uA.value = .3; W.tilt.rotation.set(0, 0, 0); W.lift = -6; track(gsap.to(W, { lift: 0, duration: 2.8, ease: 'power2.out' })); onDone && onDone(); } }))
      .to(U.uArch, { value: -.35, duration: 1.2, ease: 'sine.out' }, .3).to(U.uArch, { value: .3, duration: 1.0, ease: 'sine.inOut' }, 1.5).to(U.uArch, { value: 0, duration: .8 }, 2.6)
      .to(U.uBend, { value: .25, duration: 1.2, ease: 'sine.inOut' }, .8).to(U.uBend, { value: 0, duration: 1 }, 2.2)
      .to(p, { k: 1, duration: 3.4, ease: 'sine.inOut', onUpdate: () => { const k = p.k, y = -7.5 + 4 * H * k * (1 - k), x = k * D;
        W.root.position.set(st.x + dir.x * x, y, st.z + dir.z * x); W.root.rotation.y = yaw; W.tilt.rotation.z = Math.atan2(4 * H * (1 - 2 * k), D) * .95; W.tilt.rotation.x = -smooth((k - .35) / .45) * 1.35;
        const nose = W.root.position.clone().addScaledVector(dir, Math.cos(W.tilt.rotation.z) * 5);
        if (!s1 && k > .17) { s1 = true; S.spray.splash(nose.setY(0), 1.6, .7); S.rings.ring(nose, 10); }
        if (!s2 && k > .8) { s2 = true; const c = W.root.position.clone().setY(0); S.spray.splash(c, 4, 1.35); S.rings.ring(c, 22, 3); later(() => S.rings.ring(c, 14, 2.4), 300); } } }, 0); };
  S.calfPlay = () => { const c = calf; if (c.busy) return; c.busy = 'act'; track(gsap.timeline({ onComplete: () => c.busy = false })).to(c, { lift: .5, pitch: .25, roll: .3, duration: .8, ease: 'sine.out' }).add(() => S.blowNow(c, .8))
    .to(c, { lift: 0, pitch: -.15, roll: -.2, duration: 1.0, ease: 'sine.inOut' }, '+=.5').to(c, { pitch: 0, roll: 0, duration: .8 }); };
  const cycle = list => { let k = 0; return () => { const f = list[k++ % list.length]; f(); }; };

  S.setMode = mode => {   // where the whale is and what it does on each slide
    S.mode = mode; spray.clear(); clearInterval(S.auto); S.auto = null; TM.splice(0).forEach(clearTimeout); gsap.killTweensOf(calf); offs(calf); calf.busy = false;
    things.visible = mode === 'items'; snow.visible = mode === 'arctic';
    W.speed = 1.5; W.U.uA.value = .38; W.U.uSway.value = .2; const calm = mode.startsWith('q');
    if (mode === 'cover' || mode === 'final') { S.place(2.4, -.5, -2.5, -.15); every(() => S.breach(), 12500); later(() => S.breach(), mode === 'final' ? 600 : 2200); }
    else if (mode === 'hello') { S.place(1.5, -.35, -3, 0, fig8(1, -2.5, 1.6, 2.4, .12)); const go = cycle([S.waveHello, S.surfaceBlow, S.spyhop, S.waveHello, S.flukeUp]); later(go, 1500); every(go, 10500); }
    else if (mode === 'arctic') { S.place(1, -.45, -5, 0, fig8(.8, -2.5, 1.6, 2.4, .11)); const go = cycle([S.surfaceBlow, S.flukeUp, S.spyhop]); later(go, 1800); every(go, 11000); }
    else if (mode === 'mexico') { S.place(-.5, -.45, -4, 0, fig8(.6, -2.5, 1.5, 2.2, .095)); const go = cycle([() => { S.calfPlay(); later(() => S.surfaceBlow(), 1600); }, S.spyhop, S.calfPlay, S.flukeUp]); later(go, 1800); every(go, 11500); }
    else if (mode === 'items') { S.place(3, -.45, -9, 0, fig8(6.5, -11.5, 1.6, 2.4, .11)); TH.forEach(o => { o.userData.gone = false; o.visible = true; o.userData.cross.visible = false; o.position.copy(o.userData.home); o.rotation.set(0, 0, 0); });
      const go = cycle([S.surfaceBlow, S.spyhop, S.flukeUp]); later(go, 2500); every(go, 12000); }
    else if (calm) { const m = { q1: [1.4, -.12, -3, -.45], q2: [1, -.15, -3, .35], q3: [-.5, -.2, -4, -.25] }[mode]; S.place(...m); W.speed = 1.2; W.U.uA.value = .26; W.U.uSway.value = .1; }
  };
  S.cheer = () => { if (S.mode === 'q3') { S.calfPlay(); later(() => S.surfaceBlow(), 1200); } else S.surfaceBlow(); };
  S.tapThing = (o, onAll) => { const u = o.userData; if (u.gone) return false; u.gone = true; u.cross.visible = true; SND.tap();
    gsap.fromTo(u.cross.scale, { x: .2, y: .2 }, { x: 2.2, y: 2.2, duration: .45, ease: 'back.out(3)' });
    gsap.timeline({ delay: .7 }).to(o.rotation, { x: rnd(-1.4, 1.4), z: rnd(-1, 1), duration: 1.2, ease: 'power1.in' }, 0)
      .to(o.position, { y: -.2, duration: 1.0, ease: 'power2.in', onComplete: () => { u.cross.visible = false; S.spray.splash(o.position.clone().setY(0), 1, .5); S.rings.ring(o.position, 6); } }, 0)
      .to(o.position, { y: -5, duration: 2.5, ease: 'power1.out', onComplete: () => o.visible = false });
    if (TH.every(t => t.userData.gone)) later(() => { S.surfaceBlow(); onAll && onAll(); }, 1800); return true; };
  S.update = (dt, t) => {
    S.t = t; SU.uTimeS.value = t; G.uTime.value = t; const calm = S.mode.startsWith('q');
    ocean.material.uniforms.uT.value += dt * (calm ? .45 : .7);
    sky.position.copy(cam.position);
    if (W.busy !== 'breach' && W.base) {   // compose: swim path + bob + action offsets; bend and bank into turns
      const b = W.base; let x = b.x, z = b.z, yaw = b.yaw;
      if (W.path) { W.ph += dt * W.path.w * W.pk; const p0 = W.path.at(W.ph), p1 = W.path.at(W.ph + .02); x = p0[0]; z = p0[1]; yaw = Math.atan2(-(p1[1] - p0[1]), p1[0] - p0[0]);
        let d = W.lastYaw == null ? 0 : yaw - W.lastYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); W.lastYaw = yaw; W.turn += ((dt > 0 ? d / dt : 0) - W.turn) * (1 - Math.exp(-dt * 1.2)); }
      else W.turn = .05 * Math.sin(t * .23);   // in place: a slow, lazy curl of the body
      if (!gsap.isTweening(W.U.uBend)) W.U.uBend.value += (clamp(-W.turn * 3.6, -.52, .52) - W.U.uBend.value) * (1 - Math.exp(-dt * 1.6));
      W.root.position.set(x, b.y + .1 * Math.sin(t * .55) + W.lift, z); W.root.rotation.y = yaw + W.yawX;
      W.tilt.rotation.set(W.roll + clamp(-W.turn * 2.2, -.3, .3) + .03 * Math.sin(t * .4), 0, W.pitch + .03 * Math.sin(t * .55 + 1)); }
    if (calf.root.visible) {   // the calf keeps close to its mother: at her side, a little ahead, copying her turns
      const hy = W.root.rotation.y - W.yawX, off = new THREE.Vector3(1.4, 0, 2.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), hy);
      calf.root.position.set(W.root.position.x + off.x, -.3 + .1 * Math.sin(t * 1.1) + calf.lift, W.root.position.z + off.z);
      calf.root.rotation.y = hy + .15 * Math.sin(t * .7); calf.U.uBend.value = W.U.uBend.value * 1.2 + .1 * Math.sin(t * .9);
      calf.tilt.rotation.set(calf.roll + .05 * Math.sin(t * 1.3), 0, calf.pitch + .05 * Math.sin(t * 1.1)); }
    for (const w of [whale, calf]) if (w.root.visible) w.update(dt, t);
    if (ice.visible) ice.children.forEach((b, i) => { b.rotation.z = calm ? 0 : .015 * Math.sin(t * .5 + b.userData.ph); });
    if (snow.visible) { const p = snow.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - dt * (.9 + (i % 7) * .12); if (y < -1) y = 26; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t * .7 + i) * dt * .3); } p.needsUpdate = true; }
    if (things.visible) TH.forEach(o => { if (o.userData.gone) return; const ph = o.userData.ph; o.position.y = o.userData.home.y + .25 * Math.sin(t * 1.3 + ph); o.rotation.set(.12 * Math.sin(t * .9 + ph), .5 * Math.sin(t * .5 + ph), .1 * Math.sin(t * 1.1 + ph)); });
    spray.update(dt);
  };
  return S;
}

/* ======================= GLOBE with the migration route ======================= */
function ll(lat, lon, r) { const phi = (lon + 180) / 360 * Math.PI * 2, th = (90 - lat) / 180 * Math.PI; return new THREE.Vector3(-r * Math.cos(phi) * Math.sin(th), r * Math.cos(th), r * Math.sin(phi) * Math.sin(th)); }
const ROUTE = [[70.5, -166], [68, -168.4], [65.8, -168.8], [62.5, -167.5], [58.5, -164], [55, -164.6], [55.6, -158], [57.2, -152.5], [58.8, -146], [57.5, -139.5], [54.5, -134], [51, -129.5], [47.5, -125.4], [43.8, -125.1], [40, -124.9], [36.5, -122.6], [34, -120.6], [31.6, -117.9], [29.6, -116.4], [27.8, -115.3], [26.8, -113.7]];
function buildGlobe() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020814);
  const loader = new THREE.TextureLoader();
  const map = loader.load(EARTH); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const spec = loader.load(SPEC), clouds = loader.load(CLOUDS);
  const earth = new THREE.Mesh(new THREE.SphereGeometry(5, 128, 64), new THREE.MeshPhongMaterial({ map, specularMap: spec, specular: new THREE.Color(0x4a6a8a), shininess: 22 }));
  scene.add(earth);
  const cl = new THREE.Mesh(new THREE.SphereGeometry(5.06, 96, 48), new THREE.MeshLambertMaterial({ color: 0xffffff, alphaMap: clouds, transparent: true, opacity: .55, depthWrite: false })); scene.add(cl);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(5.55, 64, 32), new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec3 vN; varying vec3 vV; void main(){ float f = pow(clamp(1.0 - abs(dot(vN, vV)), 0.0, 1.0), 2.2); float rim = smoothstep(.0, .55, f) * (1.0 - smoothstep(.75, 1.0, f) * .8); gl_FragColor = vec4(vec3(.35, .65, 1.0) * rim * 1.6, rim); }' }));
  scene.add(atm);
  const inner = new THREE.Mesh(new THREE.SphereGeometry(5.02, 64, 32), new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - max(dot(vN, vV), 0.0), 3.0); gl_FragColor = vec4(vec3(.4, .7, 1.0) * f * .9, f); }' }));
  scene.add(inner);
  const sun = new THREE.DirectionalLight(0xffffff, 2.6); scene.add(sun); scene.add(new THREE.AmbientLight(0x6b86b5, .9));
  // stars
  const sg = new THREE.BufferGeometry(), sp = []; for (let i = 0; i < 2600; i++) { const v = new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(300, 600)); sp.push(v.x, v.y, v.z); }
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xdfe8ff, size: 1.6, sizeAttenuation: true, transparent: true, opacity: .85 })));
  // route: a glowing line that draws itself, cold blue in the Arctic → warm orange in Mexico
  const pts = ROUTE.map(([a, b]) => ll(a, b, 5.075)); const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const N = 300, proj = Array.from({ length: N + 1 }, (_, i) => curve.getPoint(i / N).normalize().multiplyScalar(5.08));
  const route = new THREE.CatmullRomCurve3(proj);
  const tg = new THREE.TubeGeometry(route, 400, .045, 10), cols = [], c1 = new THREE.Color('#7dd3fc'), c2 = new THREE.Color('#fb923c'), cc = new THREE.Color();
  const tp = tg.attributes.position; const ends = [ll(70.5, -166, 1), ll(26.8, -113.7, 1)];
  for (let i = 0; i < tp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(tp, i).normalize(); const a = v.distanceTo(ends[0]), b = v.distanceTo(ends[1]); cc.copy(c1).lerp(c2, a / (a + b)); cols.push(cc.r * 1.6, cc.g * 1.6, cc.b * 1.6); }
  tg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const tube = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); scene.add(tube);
  const glowT = new THREE.Mesh(new THREE.TubeGeometry(route, 400, .12, 10), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: .18, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(glowT);
  const total = tg.index.count; tg.setDrawRange(0, 0); glowT.geometry.setDrawRange(0, 0);
  // pins
  const pin = (lat, lon, col) => { const g = new THREE.Group(); const p = ll(lat, lon, 5.08); g.position.copy(p);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(.13, 20, 14), new THREE.MeshBasicMaterial({ color: col, toneMapped: false })); g.add(dot);
    const halo = new THREE.Mesh(new THREE.RingGeometry(.18, .26, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .8, side: THREE.DoubleSide, toneMapped: false, depthWrite: false }));
    halo.lookAt(p.clone().multiplyScalar(2)); g.add(halo); g.userData.halo = halo; scene.add(g); return g; };
  const pA = pin(70.5, -166, 0x7dd3fc), pM = pin(26.8, -113.7, 0xfdba74);
  // a little whale swimming along the route
  const mini = makeWhale(); mini.U.uA.value = .36; mini.speed = 1.1; mini.root.scale.setScalar(.1); scene.add(mini.root);
  const gc = document.createElement('canvas'); gc.width = gc.height = 128; { const g = gc.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.35, 'rgba(160,220,255,.45)'); gr.addColorStop(1, 'rgba(120,200,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  const glowW = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glowW.scale.setScalar(1.5); scene.add(glowW);
  const look = ll(47, -139, 1).normalize();
  const camPos = look.clone().multiplyScalar(16.5).add(new THREE.Vector3(0, 1.0, 0));
  sun.position.copy(look.clone().multiplyScalar(60).add(new THREE.Vector3(-40, 25, 0)));
  // HTML labels
  const lab = $('#labels'); lab.innerHTML = '<div class="pin cold">❄️ Arctic</div><div class="pin warm">☀️ Mexico</div>'; const [lA, lM] = $$('.pin', lab);
  const S = { scene, cams: { pos: camPos, tgt: look.clone().multiplyScalar(4.6) }, month: 4, play: true, drawn: 0, labels: [lA, lM],
    pos(m) { // route position 0 (Arctic) → 1 (Mexico) for a month value m in [0,12)
      if (m < 3) return 1; if (m < 4) return 1 - smooth(m - 3); if (m < 10.6) return 0; if (m < 11.4) return smooth((m - 10.6) / .8); return 1; } };
  const up = new THREE.Vector3(), tan = new THREE.Vector3(), mtx = new THREE.Matrix4(), side = new THREE.Vector3();
  S.enter = () => { S.drawn = 0; S.month = 4; S.play = true; lA.classList.remove('show'); lM.classList.remove('show'); gsap.to(S, { drawn: 1, duration: 3.2, ease: 'power2.inOut', delay: .6, onComplete: () => { lA.classList.add('show'); lM.classList.add('show'); } }); };
  S.leave = () => { lA.classList.remove('show'); lM.classList.remove('show'); };
  S.update = (dt, t) => {
    cl.rotation.y += dt * .006;
    const n = Math.floor(S.drawn * total / 3) * 3; tg.setDrawRange(0, n); glowT.geometry.setDrawRange(0, n);
    [pA, pM].forEach((p, i) => { const s = 1 + .35 * Math.sin(t * 3 + i * 2); p.userData.halo.scale.setScalar(s); p.userData.halo.material.opacity = .9 - (s - 1) * 1.8; });
    if (S.play && S.drawn >= 1) { const k0 = S.pos(S.month); S.month = (S.month + dt / (k0 > 0 && k0 < 1 ? 6.5 : 1.6)) % 12; }   // the whale travels slowly
    // mini whale: along the route, small loops at the ends
    let k = S.pos(S.month); const idle = k === 0 || k === 1; const kk = clamp(k, .001, .999);
    const p = route.getPointAt(kk); route.getTangentAt(kk, tan); const dirSign = (S.month >= 3 && S.month < 4) ? -1 : 1;
    if (idle) { up.copy(p).normalize(); side.crossVectors(up, tan).normalize(); const a = t * .35, rr = .2; p.addScaledVector(tan, (k ? -.3 : .3) + Math.cos(a) * rr).addScaledVector(side, Math.sin(a) * rr); tan.multiplyScalar(-Math.sin(a)).addScaledVector(side, Math.cos(a)).normalize(); }
    else tan.multiplyScalar(dirSign);
    up.copy(p).normalize(); p.copy(up).multiplyScalar(5.13);
    side.crossVectors(tan, up).normalize(); const fwd = tan.clone().crossVectors(up, side).normalize();
    mtx.makeBasis(fwd, up, side); mini.root.quaternion.setFromRotationMatrix(mtx); mini.root.position.copy(p);
    mini.root.visible = glowW.visible = S.drawn >= 1; glowW.position.copy(p).multiplyScalar(.995); mini.update(dt, t);
    // labels follow the pins on screen
    [[pA, lA], [pM, lM]].forEach(([pp, l]) => { const v = pp.position.clone().project(cam); l.style.left = ((v.x * .5 + .5) * innerWidth) + 'px'; l.style.top = ((-v.y * .5 + .5) * innerHeight) + 'px'; });
    S.onMonth && S.onMonth(Math.floor(S.month));
  };
  return S;
}

/* ======================= slides ======================= */
const stage = $('#stage');
const Q = [
  { q: 'What are Grey whales often called?', opts: [['😜', '‘funny whales’'], ['🥰', '‘friendly whales’', 1], ['💙', '‘blue whales’']], a: 'They are often called <span class="f">‘friendly whales’</span>.' },
  { q: 'Where are the whales from April to November?', opts: [['☀️', 'in the warmer waters of Mexico'], ['✈️', 'at the airport'], ['❄️', 'in the cold waters of the Arctic', 1]], a: 'They are in <span class="c">the cold waters of the Arctic</span>.' },
  { q: 'How many months do they stay in Mexico?', opts: [['3', 'three months'], ['5', 'five months', 1], ['8', 'eight months']], a: 'They stay in Mexico for <span class="w">five months</span>.' }
];
const SL = [];
const mk = (cls, html, o) => { const s = document.createElement('section'); s.className = 'slide ' + cls; s.innerHTML = html; stage.appendChild(s); SL.push(Object.assign({ el: s }, o)); return s; };
mk('cover', `<div class="card"><div class="kicker">Spotlight · 8a · Ex. 4</div>
  <div class="title"><span>A</span> <span>Whale</span><br><span>of a</span> <span>Time!</span></div>
  <div class="sub"><span class="num">4</span> Read and answer the questions.</div>
  <div class="start tappable" data-go="next">Start <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></div></div>`, { scene: 'ocean', mood: 'day', mode: 'cover', cam: 'cover' });
mk('read', `<div class="card"><div class="hd"><span class="num">4</span> Read 📖</div>
  <p class="ptxt">Grey whales, often called <span class="hl f">‘friendly whales’</span>, make the same amazing journey every year!</p></div>`, { scene: 'ocean', mood: 'day', mode: 'hello', cam: 'hello', read: true });
mk('read', `<div class="card"><div class="hd"><span class="num">4</span> Read 📖 ❄️</div>
  <p class="ptxt"><span class="hl c">From April to November</span> the whales stay in <span class="hl c">the cold waters of the Arctic</span> looking for food.</p></div>`, { scene: 'ocean', mood: 'arctic', mode: 'arctic', cam: 'arctic', read: true });
mk('read', `<div class="card"><div class="hd"><span class="num">4</span> Read 📖 ☀️</div>
  <p class="ptxt">Then, <span class="hl w">from December to April</span> they go to <span class="hl w">the warmer waters of Mexico</span> to have their babies!</p></div>`, { scene: 'ocean', mood: 'mexico', mode: 'mexico', cam: 'mexico', read: true });
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const mcls = i => i === 3 ? 'cw' : (i >= 4 && i <= 10) ? 'c' : 'w';
const journey = mk('journey', `<div class="card"><div class="hd"><span class="num">4</span> The amazing journey</div>
  <div class="leg"><div class="c"><em>❄️</em>Arctic: April → November</div><div class="w"><em>☀️</em>Mexico: December → April</div></div></div>
  <div class="months">${MON.map((m, i) => `<div class="mo ${mcls(i)} tappable" data-m="${i}">${m}</div>`).join('')}</div>`, { scene: 'globe', read: true });
const items = mk('read', `<div class="card"><div class="hd"><span class="num">4</span> Read 📖</div>
  <p class="ptxt" style="font-size:44px">The Grey whale travels more miles than any other mammal on earth. They don’t need <span class="x" data-k="ticket">tickets</span>, <span class="x" data-k="passport">passports</span> or <span class="x" data-k="suitcase">suitcases</span> – and I’m sure they all have a whale of a time!</p>
  <div class="tapme"><i>👆</i> Tap the ticket, the passport and the suitcase!</div>
  <div class="pill"><b>have a whale of a time</b> = отлично провести время</div></div>`, { scene: 'ocean', mood: 'day', mode: 'items', cam: 'items' });
const qs = Q.map((d, i) => mk('q q' + (i + 1), `<div class="card"><div class="hd"><span class="num">${i + 1}</span> Read and answer. <span class="star">${STAR0}</span></div>
  <div class="qq">${d.q}</div><div class="opts">${d.opts.map(([e, t, ok]) => `<div class="opt tappable" ${ok ? 'data-ok="1"' : ''}><em>${e}</em><span>${t}</span></div>`).join('')}</div>
  ${i === 2 ? `<div class="cnt">${['Dec', 'Jan', 'Feb', 'Mar', 'Apr'].map((m, k) => `<span>${m}<b>${k + 1}</b></span>`).join('')}</div>` : ''}
  <div class="ans">${d.a}</div></div>`, { scene: 'ocean', mood: ['day', 'arctic', 'mexico'][i], mode: 'q' + (i + 1), cam: 'q' + (i + 1), qi: i }));
qs[2].querySelector('.cnt').style.display = 'none';
const fin = mk('fin', `<div class="card"><div class="ftop"><h2>Well done!</h2><span class="fstars"></span><div class="again tappable">Play again</div></div>
  <div class="fl">${Q.map((d, i) => `<div class="fi"><div class="fq"><b>${i + 1}</b>${d.q}</div><div class="fa">${d.a}</div></div>`).join('')}</div></div>`, { scene: 'ocean', mood: 'day', mode: 'final', cam: 'final' });

/* camera presets (ocean: whale near the origin) */
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const CAMS = {
  cover: { pos: V3(-1, 2.8, 25), tgt: V3(3, 3, -4), fov: 40 }, final: { pos: V3(-1, 2.8, 25), tgt: V3(3, 3, -4), fov: 40 },
  hello: { pos: V3(-3.5, 5.6, 20.5), tgt: V3(1, .1, -3), fov: 38 }, arctic: { pos: V3(-3, 4.4, 21), tgt: V3(1, .4, -4), fov: 38 },
  mexico: { pos: V3(-3.5, 4.2, 20.5), tgt: V3(.6, .3, -3.5), fov: 38 }, items: { pos: V3(-1, 3.6, 21), tgt: V3(1, 2.4, 2), fov: 40 },
  q1: { pos: V3(-4, 5.2, 17), tgt: V3(1.4, -.2, -3), fov: 36 }, q2: { pos: V3(-3, 5.4, 20), tgt: V3(1, 0, -3), fov: 38 }, q3: { pos: V3(-4, 4.6, 17.5), tgt: V3(.2, -.1, -3), fov: 38 }
};

/* ======================= world loop ======================= */
let OC = null, GL = null, curScene = null, cur = -1, slowUntil = 0;
const fade = $('#fade');
if (R) { OC = buildOcean(); GL = buildGlobe(); curScene = OC; }
const spraySize = () => { if (OC) OC.spray.pts.material.uniforms.uScale.value = innerHeight * PR * .9; };
function layout() {
  const W = innerWidth, H = innerHeight, bar = Math.round(clamp(H * .12, 84, 118)); const s = Math.min(W / 1600, (H - bar) / 900);
  stage.style.transform = `translate(${(W - 1600 * s) / 2}px, ${Math.max(0, (H - bar - 900 * s) / 2)}px) scale(${s})`;
  $('#bar').style.height = bar + 'px';
  if (R) { R.setPixelRatio(PR); R.setSize(W, H, false); cam.aspect = W / H; viewOff(); spraySize(); }
}
function viewOff() {   // move the 3D subject into the free part of the screen (right in landscape, below in portrait)
  const W = innerWidth, H = innerHeight, sl = SL[cur]; const card = !!(sl && sl.el.querySelector('.card'));
  if (W / H > 1.15) cam.setViewOffset(W, H, card ? -W * (curScene === GL ? .2 : .17) : 0, 0, W, H);
  else cam.setViewOffset(W, H, 0, card ? -H * .2 : 0, W, H);
  cam.updateProjectionMatrix();
}
let last = performance.now(), acc = 0, frames = 0, T = 0;
function frame() {
  requestAnimationFrame(frame); if (!R || document.hidden) { last = performance.now(); return; }
  const now = performance.now(); if (now < slowUntil && now - last < 90) return;   // the pencil is writing: give it the main thread
  if (LOW && now - last < 30) return;
  const dt = Math.min((now - last) / 1000, .05); last = now; T += dt;
  acc += dt; frames++; if (acc > 2.5) { const avg = acc / frames * 1000; acc = 0; frames = 0; const target = LOW ? 36 : 22;
    if (avg > target * 1.2 && PR > .8) { PR = Math.max(.8, PR - .15); layout(); } else if (avg < target * .75 && PR < maxPR) { PR = Math.min(maxPR, PR + .1); layout(); } }
  const sl = SL[cur], calm = sl && (sl.qi !== undefined);
  const sw = calm ? 0 : 1;
  cam.position.copy(view.pos).add(new THREE.Vector3(Math.sin(T * .21) * .25 * sw, Math.sin(T * .37) * .12 * sw + (curScene === OC ? Math.sin(T * .8) * .04 * sw : 0), 0));
  cam.lookAt(view.tgt); cam.fov = view.fov; cam.updateProjectionMatrix();
  curScene.update(dt, T);
  R.render(curScene.scene, cam);
}
function goCam(c, instant) {
  if (instant || !gsap) { view.pos.copy(c.pos); view.tgt.copy(c.tgt); view.fov = c.fov || 36; return; }
  gsap.to(view.pos, { x: c.pos.x, y: c.pos.y, z: c.pos.z, duration: 2.2, ease: 'power3.inOut', overwrite: true });
  gsap.to(view.tgt, { x: c.tgt.x, y: c.tgt.y, z: c.tgt.z, duration: 2.2, ease: 'power3.inOut', overwrite: true });
  gsap.to(view, { fov: c.fov || 36, duration: 2, ease: 'power2.inOut', overwrite: true });
}
function setWorld(sl, first) {
  if (!R) return;
  const target = sl.scene === 'globe' ? GL : OC, sceneChange = target !== curScene, moodChange = target === OC && (OC.mood !== sl.mood || OC.mode !== sl.mode);
  const apply = () => {
    if (curScene === GL && target !== GL) GL.leave();
    curScene = target;
    if (target === OC) { if (OC.mood !== sl.mood) OC.setMood(sl.mood); OC.setMode(sl.mode); }
    else GL.enter();
    const c = target === GL ? Object.assign({ fov: 34 }, GL.cams) : CAMS[sl.cam];
    if (sceneChange || moodChange || first) { const from = c.pos.clone().add(V3(2.5, 1.2, 6)); if (target === GL) from.copy(c.pos).multiplyScalar(1.6); view.pos.copy(from); view.tgt.copy(c.tgt); view.fov = c.fov || 36; }
    goCam(c); viewOff();
  };
  if ((sceneChange || moodChange) && !first) { gsap.to(fade, { opacity: 1, duration: .35, onComplete: () => { apply(); gsap.to(fade, { opacity: 0, duration: .6, delay: .05 }); } }); }
  else apply();
}

/* ======================= slide flow ======================= */
const state = { stars: [0, 0, 0], tried: [false, false, false], solved: [false, false, false], things: 0 };
const nextBtn = $('#next'), prevBtn = $('#prev');
const glow = on => nextBtn.classList.toggle('glow', !!on);
let readTimer = 0;
function show(i, first) {
  i = clamp(i, 0, SL.length - 1); if (i === cur) return; cur = i; const sl = SL[i];
  SL.forEach((s, k) => s.el.classList.toggle('on', k === i)); clearInk(); glow(false); clearTimeout(readTimer);
  prevBtn.classList.toggle('off', i === 0); nextBtn.classList.toggle('off', i === SL.length - 1);
  $('#prog i').style.width = (i / (SL.length - 1) * 100) + '%';
  setWorld(sl, first);
  // per-slide entry
  $$('.hl', sl.el).forEach(h => h.classList.remove('lit')); $$('.hl', sl.el).forEach((h, k) => setTimeout(() => h.classList.add('lit'), 900 + k * 700));
  if (sl.read && sl.el !== items) readTimer = setTimeout(() => glow(true), 2600);
  if (sl.el === items) { state.things = 0; $$('.x', items).forEach(x => x.classList.remove('done')); }
  if (sl.qi !== undefined) enterQ(sl);
  if (sl.el === fin) enterFin();
}
function enterQ(sl) { const k = sl.qi, el = sl.el;
  if (state.solved[k]) { glow(true); return; }
  $$('.opt', el).forEach(o => { o.classList.remove('ok', 'bad', 'dim'); const m = o.querySelector('.mk'); m && m.remove(); }); $('.ans', el).classList.remove('show');
  const cnt = $('.cnt', el); if (cnt) { cnt.style.display = 'none'; $$('span', cnt).forEach(s => s.classList.remove('lit')); } }
function answer(o) {
  const sl = SL[cur], k = sl.qi; if (k === undefined || state.solved[k] || o.classList.contains('bad')) return;
  if (o.dataset.ok) { state.solved[k] = true; if (!state.tried[k]) state.stars[k] = 1; o.classList.add('ok'); o.insertAdjacentHTML('beforeend', '<span class="mk">✓</span>');
    $$('.opt', sl.el).forEach(x => x !== o && x.classList.add('dim')); SND.right(); if (state.stars[k]) $('.star', sl.el).innerHTML = STAR;
    const done = () => { $('.ans', sl.el).classList.add('show'); glow(true); celebrate(.25); OC && OC.cheer(); };
    if (k === 2) { const cnt = $('.cnt', sl.el); cnt.style.display = 'flex'; $$('span', cnt).forEach((s, i) => setTimeout(() => { s.classList.add('lit'); SND.count(i); }, 500 + i * 520)); setTimeout(done, 500 + 5 * 520 + 200); }
    else setTimeout(done, 350);
  } else { state.tried[k] = true; o.classList.remove('bad'); void o.offsetWidth; o.classList.add('bad'); SND.wrong(); }
}
function enterFin() { const n = state.stars.reduce((a, b) => a + b, 0); $('.fstars', fin).innerHTML = `${STAR}<span>${n} / 3</span>`; setTimeout(() => { SND.win(); celebrate(1); }, 1200); }
function celebrate(power) { if (!window.confetti) return; window.confetti({ zIndex: 25, particleCount: Math.round((LOW ? 70 : 140) * power + 30), spread: 90, startVelocity: 45, origin: { x: .72, y: .45 }, colors: ['#7dd3fc', '#38bdf8', '#fdba74', '#f9a8d4', '#ffffff', '#4ade80'], disableForReducedMotion: true }); }
function resetGame() { state.stars = [0, 0, 0]; state.tried = [false, false, false]; state.solved = [false, false, false]; qs.forEach(s => $('.star', s).innerHTML = STAR0); show(SL.findIndex(s => s.qi === 0)); }

/* ======================= input: taps on lift, palm / multi-touch protection, red pen ======================= */
const ink = $('#ink'), ig = ink.getContext('2d'), dot = $('#dot'), clr = $('#clr'), penBtn = $('#pen');
let strokes = [], stroke = null, penMode = false;
function sizeInk() { const d = Math.min(window.devicePixelRatio || 1, 2); ink.width = Math.round(innerWidth * d); ink.height = Math.round(innerHeight * d); redraw(); }
function styleInk() { const d = ink.width / innerWidth; ig.setTransform(d, 0, 0, d, 0, 0); ig.lineCap = ig.lineJoin = 'round'; ig.strokeStyle = ig.fillStyle = '#e5232b'; }
function seg(s, i) { const a = s[Math.max(0, i - 2)], b = s[i - 1], c = s[i]; ig.lineWidth = (b.w + c.w) / 2; ig.beginPath(); ig.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2); ig.quadraticCurveTo(b.x, b.y, (b.x + c.x) / 2, (b.y + c.y) / 2); ig.stroke(); }
function redraw() { styleInk(); ig.clearRect(0, 0, innerWidth, innerHeight); strokes.forEach(s => { if (s.length === 1) { ig.beginPath(); ig.arc(s[0].x, s[0].y, s[0].w / 2, 0, 7); ig.fill(); } for (let i = 1; i < s.length; i++) seg(s, i); }); clr.classList.toggle('show', strokes.length > 0); }
function clearInk() { strokes = []; stroke = null; redraw(); }
const P = e => ({ x: e.clientX, y: e.clientY, w: e.pointerType === 'pen' ? 1.8 + 4.2 * (e.pressure > 0 ? e.pressure : .5) : 5 });
const touches = new Set(); let multi = false, penDown = false, penSeen = 0, pending = null;
const press = (el, on) => el && el.classList.toggle('press', on);
function cancelPending() { if (pending) { press(pending.el, false); pending = null; } }
function dropFingerStroke() { if (stroke && stroke.type !== 'pen') { strokes.splice(strokes.indexOf(stroke.pts), 1); stroke = null; redraw(); } }
document.addEventListener('pointerdown', e => {
  const now = performance.now();
  if (e.pointerType === 'touch') { touches.add(e.pointerId); if (touches.size > 1) { multi = true; cancelPending(); dropFingerStroke(); return; }
    if (penDown || now - penSeen < 500) return; }                 // a palm while (or just after) the Pencil writes
  if (multi) return;
  if (e.pointerType === 'pen') { penDown = true; penSeen = now; if (pending && pending.type !== 'pen') cancelPending(); dropFingerStroke(); }
  const el = e.target.closest('.tappable');
  if (el) { cancelPending(); pending = { id: e.pointerId, el, x: e.clientX, y: e.clientY, type: e.pointerType }; press(el, true); return; }
  if (e.pointerType === 'pen' || penMode) { const pts = [P(e)]; strokes.push(pts); stroke = { id: e.pointerId, pts, type: e.pointerType }; styleInk(); ig.beginPath(); ig.arc(pts[0].x, pts[0].y, pts[0].w / 2, 0, 7); ig.fill(); slowUntil = now + 700; clr.classList.add('show'); return; }
  if (e.target === canvas || e.target === document.body || e.target.closest('#stage')) pending = { id: e.pointerId, el: null, x: e.clientX, y: e.clientY, type: e.pointerType };
}, true);
document.addEventListener('pointermove', e => {
  if (e.pointerType === 'pen' || e.pointerType === 'mouse') { if (e.pointerType === 'pen') penSeen = performance.now(); dot.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; dot.classList.add('show'); clearTimeout(dot._h); dot._h = setTimeout(() => dot.classList.remove('show'), 2500); }
  if (multi) return;
  if (stroke && stroke.id === e.pointerId) { const list = e.getCoalescedEvents ? e.getCoalescedEvents() : null; styleInk();
    for (const ev of (list && list.length ? list : [e])) { const p = P(ev), l = stroke.pts[stroke.pts.length - 1]; if (Math.hypot(p.x - l.x, p.y - l.y) < .7) continue; stroke.pts.push(p); seg(stroke.pts, stroke.pts.length - 1); }
    slowUntil = performance.now() + 700; return; }
  if (pending && pending.id === e.pointerId && Math.hypot(e.clientX - pending.x, e.clientY - pending.y) > 18) cancelPending();
}, true);
function lift(e, fire) {
  if (e.pointerType === 'touch') { touches.delete(e.pointerId); }
  if (e.pointerType === 'pen') { penDown = false; penSeen = performance.now(); }
  if (stroke && stroke.id === e.pointerId) { stroke = null; }
  if (pending && pending.id === e.pointerId) { const p = pending; pending = null; press(p.el, false); if (fire && !multi) tap(p, e); }
  if (e.pointerType === 'touch' && touches.size === 0) multi = false;
}
document.addEventListener('pointerup', e => lift(e, true), true);
document.addEventListener('pointercancel', e => lift(e, false), true);
const stop = e => { if (e.cancelable) e.preventDefault(); };
document.addEventListener('touchstart', e => { if (e.touches.length > 1) stop(e); }, { passive: false, capture: true });
['touchmove', 'touchend', 'gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu', 'dragstart', 'selectstart'].forEach(t => document.addEventListener(t, stop, { passive: false, capture: true }));
document.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); }, true);   // taps fire on lift; the late native click is dropped
document.addEventListener('wheel', e => { if (e.ctrlKey) stop(e); }, { passive: false });
addEventListener('scroll', () => { if (scrollX || scrollY) scrollTo(0, 0); }, { passive: true });
const ray = new THREE.Raycaster();
function tap(p, e) {
  const el = p.el;
  if (!el) { // a tap on the 3D world
    if (R && curScene === OC && OC.mode === 'items') { const v = new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(v, cam);
      const hit = ray.intersectObjects(OC.things.children, true).find(h => h.object.userData.thing && !h.object.userData.thing.userData.gone); if (hit) hitThing(hit.object.userData.thing.userData.key); }
    return; }
  if (el === nextBtn) { SND.tap(); show(cur + 1); return; }
  if (el === prevBtn) { SND.tap(); show(cur - 1); return; }
  if (el === penBtn) { penMode = !penMode; penBtn.classList.toggle('on', penMode); SND.tap(); return; }
  if (el === clr) { clearInk(); SND.tap(); return; }
  if (el.dataset.go === 'next') { SND.tap(); show(cur + 1); return; }
  if (el.classList.contains('opt')) { answer(el); return; }
  if (el.classList.contains('again')) { SND.tap(); resetGame(); return; }
  if (el.classList.contains('mo') && GL) { GL.month = +el.dataset.m + .5; GL.play = false; SND.tap(); clearTimeout(GL._r); GL._r = setTimeout(() => GL.play = true, 5000); return; }
  if (el.classList.contains('x')) { hitThing(el.dataset.k); return; }
}
function hitThing(k) {
  const x = $(`.x[data-k="${k}"]`, items); if (!x || x.classList.contains('done')) return; x.classList.add('done'); state.things++;
  if (OC) { const o = OC.TH.find(t => t.userData.key === k); OC.tapThing(o); } else SND.tap();
  if (state.things === 3) setTimeout(() => { SND.right(); celebrate(.3); glow(true); }, 1600);
}
$$('.x', items).forEach(x => x.classList.add('tappable'));
[nextBtn, prevBtn, penBtn, clr].forEach(b => b.classList.add('tappable'));
addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === ' ') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1); });
GL && (GL.onMonth = m => { if (SL[cur] && SL[cur].el === journey) $$('.mo', journey).forEach((x, i) => x.classList.toggle('now', i === m)); });

/* ======================= start ======================= */
addEventListener('resize', () => { layout(); sizeInk(); }); window.visualViewport && visualViewport.addEventListener('resize', () => { layout(); sizeInk(); });
addEventListener('orientationchange', () => setTimeout(() => { layout(); sizeInk(); }, 300));
layout(); sizeInk();
if (!R) document.body.style.background = 'linear-gradient(180deg,#5aa7e0,#0b4f7a)';
const start = q.has('s') ? +q.get('s') : 0;
show(start, true); layout();
if (R) { try { R.compile(OC.scene, cam); R.compile(GL.scene, cam); } catch (e) {} }
requestAnimationFrame(frame);
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(() => { const l = $('#loader'); l.style.opacity = 0; setTimeout(() => l.remove(), 800); }, 400));
window.__deck = { show, SL, state, OC, GL, get cur() { return cur; }, view }; window.__cam = cam;
