/* Nine lit 3D sets for the Do / Does deck. Each builder returns
   { scene, exposure, bloom, grade, cams, update(dt,t), talk(who,s), react(yes), wrong(), mode(cam) } */
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createCharacter, createRobot, makeRacket, makeCamera, makeSpoon, makeApple, POSES } from './rig.js';
import { CAST } from './cast.js';
import { PhysMat, mergeStatic, LOW } from './quality.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const G = () => window.gsap;
const rand = (a, b) => a + Math.random() * (b - a);
let SEED = 7; const srand = () => (SEED = (SEED * 16807) % 2147483647) / 2147483647;

/* ---------------- textures (canvas) ---------------- */
function tex(w, h, draw, rep = [1, 1], srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t;
}
const shade = (hex, f) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, f); return '#' + c.getHexString(); };
function woodTex(base = '#b07a4f', rep = [3, 3]) {
  return tex(1024, 1024, (x, w, h) => { const rows = 8;
    for (let r = 0; r < rows; r++) { let xx = -((r * 397) % 600);
      while (xx < w) { const len = 380 + srand() * 420; x.fillStyle = shade(base, (srand() - .5) * .12); x.fillRect(xx, r * h / rows, len, h / rows);
        x.globalAlpha = .18; x.strokeStyle = shade(base, -.18);
        for (let k = 0; k < 9; k++) { x.beginPath(); const yy = r * h / rows + srand() * h / rows; x.moveTo(xx, yy);
          for (let s = 0; s <= len; s += 40) x.lineTo(xx + s, yy + Math.sin(s * .02 + k) * 3); x.stroke(); }
        x.globalAlpha = 1; x.fillStyle = 'rgba(40,20,10,.55)'; x.fillRect(xx, r * h / rows, 3, h / rows); xx += len; }
      x.fillStyle = 'rgba(40,20,10,.5)'; x.fillRect(0, r * h / rows, w, 3); } }, rep);
}
function tileTex(a, b, n = 8, rep = [4, 4]) { return tex(512, 512, (x, w) => { const s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? a : b; x.fillRect(i * s, j * s, s, s); } x.strokeStyle = 'rgba(0,0,0,.12)'; x.lineWidth = 3; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, w); x.stroke(); x.beginPath(); x.moveTo(0, i * s); x.lineTo(w, i * s); x.stroke(); } }, rep); }
function wallTex(base, motif = 'dots', rep = [4, 2]) {
  return tex(512, 512, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); x.fillStyle = shade(base, -.05);
    if (motif === 'stripes') for (let i = 0; i < 8; i++) x.fillRect(i * 64, 0, 28, h);
    else if (motif === 'dots') for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.beginPath(); x.arc(i * 64 + (j % 2) * 32 + 16, j * 64 + 16, 6, 0, 7); x.fill(); }
    else if (motif === 'stars') { x.font = '40px sans-serif'; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) x.fillText('★', i * 86 + (j % 2) * 40, j * 86 + 50); } }, rep);
}
function stoneTex(rep = [6, 1]) { return tex(1024, 512, (x, w, h) => { const rh = 128;
  for (let r = 0; r < h / rh; r++) { let xx = -(r % 2) * 120; while (xx < w) { const L = 200 + srand() * 160; x.fillStyle = shade('#9a918b', (srand() - .5) * .14); x.fillRect(xx, r * rh, L, rh);
    for (let k = 0; k < 160; k++) { x.fillStyle = `rgba(${srand() > .5 ? 255 : 0},${srand() > .5 ? 255 : 0},${srand() > .5 ? 255 : 0},.05)`; x.fillRect(xx + srand() * L, r * rh + srand() * rh, 3, 3); }
    x.fillStyle = 'rgba(30,25,25,.5)'; x.fillRect(xx, r * rh, 4, rh); xx += L; } x.fillRect(0, r * rh, w, 4); } }, rep); }
function grassTex(rep = [20, 20]) { return tex(512, 512, (x, w, h) => { x.fillStyle = '#4f9a3c'; x.fillRect(0, 0, w, h); x.fillStyle = '#58a845'; x.fillRect(0, 0, w / 2, h);
  for (let i = 0; i < 9000; i++) { x.fillStyle = `hsla(${95 + srand() * 25},${45 + srand() * 20}%,${28 + srand() * 22}%,.55)`; x.fillRect(srand() * w, srand() * h, 2, 5); } }, rep); }
function glowTex() { return tex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }); }
const GLOW = glowTex();
function clockTex(h, m, face = '#ffffff', ink = '#1e293b') {
  return tex(256, 256, (x) => { x.fillStyle = face; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill(); x.fillStyle = ink;
    x.font = 'bold 34px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; x.fillText(i, 128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); }
    x.lineCap = 'round'; x.strokeStyle = ink; const ha = ((h % 12) + m / 60) / 12 * Math.PI * 2, ma = m / 60 * Math.PI * 2;
    x.lineWidth = 12; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.sin(ha) * 58, 128 - Math.cos(ha) * 58); x.stroke();
    x.lineWidth = 8; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.sin(ma) * 84, 128 - Math.cos(ma) * 84); x.stroke();
    x.fillStyle = '#ef4444'; x.beginPath(); x.arc(128, 128, 10, 0, 7); x.fill(); });
}
function skyBackdrop(kind) {
  return tex(1024, 512, (x, w, h) => {
    const G2 = x.createLinearGradient(0, 0, 0, h);
    const P = { sunrise: ['#5b8bd6', '#f6b27a', '#ffd9a0'], day: ['#5aa7f0', '#a9d6ff', '#e6f4ff'], night: ['#060b26', '#14205a', '#26346e'], dusk: ['#24306e', '#c06a8c', '#ffb277'] }[kind];
    G2.addColorStop(0, P[0]); G2.addColorStop(.6, P[1]); G2.addColorStop(1, P[2]); x.fillStyle = G2; x.fillRect(0, 0, w, h);
    if (kind === 'night') { for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${.3 + srand() * .7})`; x.fillRect(srand() * w, srand() * h * .8, 2, 2); }
      x.fillStyle = '#fff6cf'; x.beginPath(); x.arc(w * .72, h * .26, 46, 0, 7); x.fill(); x.fillStyle = P[0]; x.beginPath(); x.arc(w * .72 + 22, h * .26 - 10, 42, 0, 7); x.fill(); }
    if (kind === 'sunrise') { const s = x.createRadialGradient(w * .55, h * .78, 0, w * .55, h * .78, 220); s.addColorStop(0, 'rgba(255,250,220,1)'); s.addColorStop(.2, 'rgba(255,220,140,.9)'); s.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = s; x.fillRect(0, 0, w, h); }
    // skyline / hills
    x.fillStyle = kind === 'night' ? '#0b1033' : kind === 'sunrise' ? '#6d5a7c' : '#7fa7c7';
    if (kind === 'day' || kind === 'sunrise') { x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += 20) x.lineTo(i, h * .8 - Math.sin(i * .01) * 30 - Math.sin(i * .031) * 14); x.lineTo(w, h); x.fill(); }
    let xx = 0; while (xx < w) { const bw = 40 + srand() * 70, bh = 60 + srand() * (kind === 'night' ? 180 : 110); x.fillStyle = kind === 'night' ? '#101642' : kind === 'sunrise' ? '#7d6a8a' : '#9fb9d2';
      x.fillRect(xx, h - bh, bw, bh);
      if (kind === 'night') for (let a = xx + 6; a < xx + bw - 8; a += 14) for (let b = h - bh + 8; b < h - 6; b += 18) if (srand() > .45) { x.fillStyle = srand() > .3 ? '#ffd27a' : '#9fd8ff'; x.fillRect(a, b, 7, 9); }
      xx += bw + 4; }
  }, [1, 1]);
}
function posterTex(kind) {
  return tex(512, 700, (x, w, h) => {
    const bg = { rocket: '#1e1b4b', football: '#065f46', food: '#fef3c7', music: '#be185d', planets: '#0f172a' }[kind]; x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.fillStyle = '#ffffff22'; for (let i = 0; i < 40; i++) x.fillRect(srand() * w, srand() * h, 3, 3);
    if (kind === 'rocket') { x.fillStyle = '#f8fafc'; x.beginPath(); x.ellipse(256, 330, 70, 170, 0, 0, 7); x.fill(); x.fillStyle = '#ef4444'; x.beginPath(); x.moveTo(256, 140); x.lineTo(206, 230); x.lineTo(306, 230); x.fill();
      x.fillStyle = '#38bdf8'; x.beginPath(); x.arc(256, 300, 34, 0, 7); x.fill(); x.fillStyle = '#ef4444'; x.fillRect(170, 420, 40, 90); x.fillRect(302, 420, 40, 90);
      const f = x.createLinearGradient(0, 500, 0, 660); f.addColorStop(0, '#fde047'); f.addColorStop(1, 'rgba(249,115,22,0)'); x.fillStyle = f; x.beginPath(); x.moveTo(210, 500); x.lineTo(302, 500); x.lineTo(256, 670); x.fill(); }
    if (kind === 'planets') { [['#f59e0b', 150, 200, 80], ['#60a5fa', 360, 330, 60], ['#f472b6', 200, 520, 46]].forEach(([c, a, b, r]) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); });
      x.strokeStyle = '#fde68a'; x.lineWidth = 8; x.beginPath(); x.ellipse(150, 200, 130, 26, -.3, 0, 7); x.stroke(); }
    if (kind === 'football') { x.strokeStyle = '#ffffff'; x.lineWidth = 6; x.strokeRect(40, 60, w - 80, h - 120); x.beginPath(); x.arc(256, 350, 70, 0, 7); x.stroke(); x.beginPath(); x.moveTo(40, 350); x.lineTo(w - 40, 350); x.stroke(); }
    if (kind === 'food') { x.font = 'bold 64px sans-serif'; x.fillStyle = '#b45309'; x.textAlign = 'center'; x.fillText('Eat', 256, 120); x.fillText('well!', 256, 190);
      [['#ef4444', 150, 330], ['#22c55e', 330, 330], ['#f97316', 240, 480]].forEach(([c, a, b]) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, 70, 0, 7); x.fill(); }); }
    if (kind === 'music') { x.fillStyle = '#fde047'; x.font = 'bold 300px sans-serif'; x.textAlign = 'center'; x.fillText('♪', 256, 460); }
    x.strokeStyle = '#ffffff'; x.lineWidth = 14; x.strokeRect(0, 0, w, h);
  });
}
function textTex(lines, { w = 1024, h = 512, bg = '#1f4d3a', ink = '#f8fafc', font = 'bold 72px sans-serif', frame = '#8b5a2b' } = {}) {
  return tex(w, h, (x) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 400; i++) x.fillRect(srand() * w, srand() * h, 30, 2);
    x.fillStyle = ink; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; lines.forEach((l, i) => x.fillText(l, w / 2, h * (i + 1) / (lines.length + 1)));
    if (frame) { x.strokeStyle = frame; x.lineWidth = 30; x.strokeRect(0, 0, w, h); } });
}

/* ---------------- materials + mesh helpers ---------------- */
const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .78 }, o));
const phy = (color, o = {}) => PhysMat(Object.assign({ color, roughness: .5 }, o));
const emis = (color, k = 3) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: .4 });
function add(parent, geo, mat, p = [0, 0, 0], r = [0, 0, 0], s = null, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); if (s) m.scale.set(...s);
  m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}
const RB = (w, h, d, r = .04, s = LOW ? 2 : 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001));
const box = (parent, w, h, d, mat, p, r, rad = .03) => add(parent, RB(w, h, d, rad), mat, p, r);
function group(parent, p = [0, 0, 0], r = [0, 0, 0]) { const g = new THREE.Group(); g.position.set(...p); g.rotation.set(...r); parent.add(g); return g; }

/* volumetric light shaft (additive cone / beam) */
function shaft(color, rTop, rBot, len, opacity = .35, seg = 32) {
  const geo = new THREE.CylinderGeometry(rTop, rBot, len, seg, 1, true);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uOp: { value: opacity } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 uColor; uniform float uOp; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float e=pow(abs(dot(vN,vV)),1.6); float f=smoothstep(0.,.35,vUv.y)*mix(.25,1.,vUv.y); gl_FragColor=vec4(uColor*e*f*uOp,1.); }' });
  const m = new THREE.Mesh(geo, mat); m.renderOrder = 5; return m;
}
function aim(mesh, from, to) { const d = new THREE.Vector3().subVectors(from, to); mesh.position.copy(from).add(to).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); }
function dust(parent, center, size, n = 160, color = '#ffe2b0') {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p[i * 3] = center.x + (Math.random() - .5) * size.x; p[i * 3 + 1] = center.y + (Math.random() - .5) * size.y; p[i * 3 + 2] = center.z + (Math.random() - .5) * size.z; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: GLOW, size: .035, color, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending }));
  parent.add(pts); const base = p.slice();
  return (t) => { for (let i = 0; i < n; i++) { p[i * 3] = base[i * 3] + Math.sin(t * .3 + i) * .08; p[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * .21 + i * 1.7) * .1; } g.attributes.position.needsUpdate = true; };
}
function sunLight(sc, color, k, pos, target, box = 6, map = 2048) {
  const l = new THREE.DirectionalLight(color, k); l.position.copy(pos); l.target.position.copy(target); sc.add(l, l.target);
  l.castShadow = true; l.shadow.mapSize.set(map, map); Object.assign(l.shadow.camera, { left: -box, right: box, top: box, bottom: -box, near: .5, far: 80 });
  l.shadow.bias = -.0003; l.shadow.normalBias = .025; l.shadow.radius = 3; if (LOW) l.shadow.mapSize.set(1024, 1024); return l;
}
function addSky(world, sc, elev, azim, o = {}) {
  const sky = new Sky(); sky.scale.setScalar(4500); const u = sky.material.uniforms;
  u.turbidity.value = o.turbidity ?? 6; u.rayleigh.value = o.rayleigh ?? 2; u.mieCoefficient.value = o.mie ?? .005; u.mieDirectionalG.value = o.mieG ?? .8;
  const sun = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - elev), THREE.MathUtils.degToRad(azim)); u.sunPosition.value.copy(sun);
  if (!LOW) sc.add(sky);
  const es = new THREE.Scene(); const s2 = new Sky(); s2.scale.setScalar(4500); s2.material.uniforms.sunPosition.value.copy(sun);
  ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG'].forEach(k => s2.material.uniforms[k].value = u[k].value); es.add(s2);
  sc.environment = world.pmrem.fromScene(es).texture; sc.environmentIntensity = o.env ?? .6;
  if (LOW) sc.background = sc.environment;   // tablets: pre-baked sky instead of the per-pixel sky shader
  return sun;
}
function kid(sc, key, p, ry = 0, pose = 'rest') { const k = createCharacter(CAST[key]()); k.root.position.set(...p); k.root.rotation.y = ry; k.setPose(pose); sc.add(k.root); return k; }

/* furniture */
function windowFrame(parent, x, y, w, h, z, color = '#ffffff') {
  const m = std(color, { roughness: .4 }), g = group(parent, [x, y, z]);
  box(g, w + .16, .1, .14, m, [0, h / 2 + .03, 0]); box(g, w + .16, .1, .22, m, [0, -h / 2 - .03, .04]);
  box(g, .1, h + .1, .14, m, [-w / 2 - .03, 0, 0]); box(g, .1, h + .1, .14, m, [w / 2 + .03, 0, 0]);
  box(g, .06, h, .08, m, [0, 0, 0]); box(g, w, .06, .08, m, [0, 0, 0]);
  return g;
}
function curtain(parent, w, h, color, p) {
  const geo = new THREE.PlaneGeometry(w, h, 48, 1); const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) / w * Math.PI * 9) * .045);
  geo.computeVertexNormals(); return add(parent, geo, phy(color, { roughness: .8, sheen: 1, sheenColor: new THREE.Color(color).offsetHSL(0, 0, .2), side: THREE.DoubleSide }), p);
}
function roomShell(sc, o) {
  const { w = 8, d = 6, h = 3.2, wall = '#e9f1ec', wallMap = null, floor = null, holes = [], left = true, sideWall = null } = o;
  const shape = new THREE.Shape(); shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(w / 2, h); shape.lineTo(-w / 2, h); shape.lineTo(-w / 2, 0);
  holes.forEach(([x, y, hw, hh]) => { const p = new THREE.Path(); p.moveTo(x - hw / 2, y - hh / 2); p.lineTo(x - hw / 2, y + hh / 2); p.lineTo(x + hw / 2, y + hh / 2); p.lineTo(x + hw / 2, y - hh / 2); p.lineTo(x - hw / 2, y - hh / 2); shape.holes.push(p); });
  const wallM = std(wallMap ? '#ffffff' : wall, { map: wallMap, roughness: .92 });
  const back = add(sc, new THREE.ExtrudeGeometry(shape, { depth: .15, bevelEnabled: false }), wallM, [0, 0, -d / 2 - .15]);
  if (wallMap) { const uv = back.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2, uv.getY(i) / 2); }
  if (left) add(sc, new THREE.BoxGeometry(.15, h, d + .3), std(sideWall || wall, { map: wallMap ? wallMap.clone() : null, roughness: .92 }), [-w / 2 - .075, h / 2, 0]);
  const fl = add(sc, new THREE.PlaneGeometry(w + 6, d + 8), std('#ffffff', { map: floor, roughness: .62 }), [0, 0, 1], [-Math.PI / 2, 0, 0]);
  box(sc, w, .14, .05, std('#ffffff', { roughness: .5 }), [0, .07, -d / 2 + .02], [0, 0, 0], .01);
  if (left) box(sc, .05, .14, d, std('#ffffff', { roughness: .5 }), [-w / 2 + .02, .07, 0], [0, 0, 0], .01);
  const ceil = add(sc, new THREE.PlaneGeometry(w + 6, d + 8), std(shade(wall, .05)), [0, h, 1], [Math.PI / 2, 0, 0], null, false);
  return { back, fl, ceil };
}
function backdrop(sc, kind, p, w, h, k = 1.4) { const m = new THREE.MeshBasicMaterial({ map: skyBackdrop(kind) }); m.color.setScalar(k); return add(sc, new THREE.PlaneGeometry(w, h), m, p, [0, 0, 0], null, false); }
function bookshelf(sc, p, w = 1.2) { const g = group(sc, p); const wood = std('#8b5e3c', { roughness: .6 });
  box(g, w, .05, .25, wood, [0, 0, 0]); const cols = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f97316', '#14b8a6'];
  let x = -w / 2 + .06; while (x < w / 2 - .08) { const bw = .04 + srand() * .04, bh = .18 + srand() * .1; box(g, bw, bh, .17, std(cols[Math.floor(srand() * 7)], { roughness: .6 }), [x + bw / 2, .025 + bh / 2, 0], [0, 0, srand() > .85 ? .12 : 0], .008); x += bw + .006; } return g; }
function plant(sc, p, s = 1) { const g = group(sc, p); g.scale.setScalar(s);
  add(g, new THREE.CylinderGeometry(.16, .12, .3, 24), phy('#e07a5f', { roughness: .6 }), [0, .15, 0]);
  const lm = std('#2f8f4e', { roughness: .55 });
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const l = add(g, new THREE.SphereGeometry(.09, 12, 8), lm, [Math.cos(a) * .12, .45 + srand() * .25, Math.sin(a) * .12], [0, a, .6], [1.8, .35, .9]); }
  add(g, new THREE.SphereGeometry(.14, 16, 12), lm, [0, .55, 0]); return g; }
function lamp(sc, p, shadeColor = '#fff1d0', k = 2.5) { const g = group(sc, p);
  add(g, new THREE.CylinderGeometry(.08, .1, .04, 24), std('#334155', { metalness: .6, roughness: .3 }), [0, .02, 0]);
  add(g, new THREE.CylinderGeometry(.012, .012, .32, 8), std('#334155', { metalness: .6, roughness: .3 }), [0, .18, 0]);
  add(g, new THREE.CylinderGeometry(.09, .16, .18, 32, 1, true), new THREE.MeshStandardMaterial({ color: shadeColor, emissive: shadeColor, emissiveIntensity: k * .6, side: THREE.DoubleSide, roughness: .8 }), [0, .38, 0], [0, 0, 0], null, false);
  add(g, new THREE.SphereGeometry(.04, 12, 8), emis('#fff4d6', k * 2), [0, .35, 0], [0, 0, 0], null, false);
  return g; }
function wallClock(sc, p, h, m, r = .32, ry = 0, glow = 0) { const g = group(sc, p, [0, ry, 0]);
  add(g, new THREE.CylinderGeometry(r + .04, r + .04, .06, 48), phy('#ef4444', { roughness: .3, clearcoat: 1 }), [0, 0, 0], [Math.PI / 2, 0, 0]);
  const face = new THREE.MeshStandardMaterial({ map: clockTex(h, m), roughness: .4, emissive: '#ffffff', emissiveMap: clockTex(h, m), emissiveIntensity: glow });
  const f = add(g, new THREE.CircleGeometry(r, 48), face, [0, 0, .032], [0, 0, 0], null, false); g.userData.face = face; return g; }

/* =====================================================================
   SCENES
   ===================================================================== */
export const SCENES = {

/* ---------- 1. St Petersburg, golden hour on the Neva ---------- */
spb(world) {
  SEED = 11; const sc = new THREE.Scene(); sc.fog = new THREE.FogExp2('#d9a988', .0016);
  const sun = addSky(world, sc, 6, 228, { turbidity: 3.2, rayleigh: 1.6, mie: .0035, mieG: .8, env: .6 });
  const sunL = sunLight(sc, '#ffb36b', 3.4, sun.clone().multiplyScalar(60), V(0, 0, 0), 7);
  const fill = new THREE.DirectionalLight('#a9c6ff', 1.3); fill.position.set(3, 4, 9); sc.add(fill);
  sc.add(new THREE.HemisphereLight('#ffd8b8', '#3d4a66', .55));
  // embankment
  const granite = std('#ffffff', { map: stoneTex([8, 1]), roughness: .7 });
  box(sc, 40, .6, 7, granite, [0, -.3, 2.2], [0, 0, 0], .05);
  box(sc, 40, .5, .45, granite, [0, .25, -1.12], [0, 0, 0], .06);
  add(sc, new THREE.PlaneGeometry(40, 7), std('#ffffff', { map: stoneTex([14, 3]), roughness: .75 }), [0, .005, 2.2], [-Math.PI / 2, 0, 0]);
  const iron = std('#22262b', { metalness: .7, roughness: .4 });
  for (let x = -18; x <= 18; x += .5) add(sc, new THREE.CylinderGeometry(.018, .018, .5, 8), iron, [x, .75, -1.12]);
  box(sc, 40, .05, .06, iron, [0, 1.0, -1.12], [0, 0, 0], .01); box(sc, 40, .035, .05, iron, [0, .62, -1.12], [0, 0, 0], .01);
  // embankment lanterns
  const lamps = [];
  for (const x of [-4.2, 4.6]) { const g = group(sc, [x, .5, -1.12]);
    add(g, new THREE.CylinderGeometry(.07, .1, 3, 12), iron, [0, 1.5, 0]); add(g, new THREE.CylinderGeometry(.14, .14, .2, 12), iron, [0, .1, 0]);
    add(g, new THREE.TorusGeometry(.3, .025, 8, 24, Math.PI), iron, [0, 3.1, 0], [0, 0, 0]);
    for (const s of [-1, 1]) { add(g, new THREE.CylinderGeometry(.12, .08, .3, 6), new THREE.MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ffb45a', emissiveIntensity: 3, transparent: true, opacity: .95 }), [s * .3, 2.95, 0], [0, 0, 0], null, false);
      add(g, new THREE.ConeGeometry(.14, .14, 6), iron, [s * .3, 3.17, 0]); }
    const pl = new THREE.PointLight('#ffb35c', 4, 7, 1.6); pl.position.set(0, 2.9, .3); g.add(pl); lamps.push(pl); }
  // water
  const water = new THREE.Mesh(new THREE.PlaneGeometry(600, 400, 1, 1), new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uSun: { value: sun.clone().normalize() }, uDeep: { value: new THREE.Color('#123251') }, uSky: { value: new THREE.Color('#e9a983') }, uSunC: { value: new THREE.Color('#ffd7a0') }, uFog: { value: new THREE.Color('#d9a988') } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float uT; uniform vec3 uSun,uDeep,uSky,uSunC,uFog; varying vec3 vW;
      float h(vec2 p){ return sin(p.x*1.3+uT*1.1)*.5+sin(p.x*2.9-p.y*2.1+uT*1.7)*.3+sin(p.y*4.7+p.x*.7+uT*2.3)*.2+sin(p.x*7.1+p.y*5.3-uT*2.9)*.12; }
      void main(){ vec2 p=vW.xz*.6; float e=.05; vec3 n=normalize(vec3(h(p)-h(p+vec2(e,0.)), 1.4, h(p)-h(p+vec2(0.,e))));
        vec3 V=normalize(cameraPosition-vW); float fr=pow(1.-max(dot(n,V),0.),3.); vec3 R=reflect(-V,n);
        float sp=pow(max(dot(R,uSun),0.),220.)*14.+pow(max(dot(R,uSun),0.),24.)*.6;
        vec3 c=mix(uDeep,uSky,.18+.82*fr)+uSunC*sp; float d=length(cameraPosition-vW); c=mix(c,uFog,1.-exp(-d*.002)); gl_FragColor=vec4(c,1.); }` }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, -1.1, -190); sc.add(water);
  // far bank: Peter & Paul Fortress
  const brick = std('#b8735a', { roughness: .85 }), ochre = std('#f2c77d', { roughness: .7 }), white = std('#f8f4ea', { roughness: .6 }), roofM = std('#56665f', { roughness: .5, metalness: .3 });
  const gold = new THREE.MeshStandardMaterial({ color: '#ffc95a', metalness: 1, roughness: .18, envMapIntensity: 1.6 });
  box(sc, 160, 1.2, 8, std('#dcc29a'), [0, -.6, -70], [0, 0, 0], .2);
  box(sc, 120, 3.2, 6, brick, [-4, 1.4, -75], [0, 0, 0], .1);
  for (const x of [-48, -16, 16, 44]) box(sc, 10, 3.6, 10, brick, [x, 1.6, -73], [0, Math.PI / 4, 0], .1);
  box(sc, 160, .3, 30, std('#5d8a4a'), [0, 3.1, -92]);
  const cat = group(sc, [-3, 3.2, -88]);
  box(cat, 10, 8, 24, ochre, [0, 4, -6], [0, 0, 0], .05); box(cat, 10.6, .5, 24.6, white, [0, 8.1, -6], [0, 0, 0], .05);
  for (let z = -17; z <= 5; z += 3) { box(cat, .4, 7.6, .5, white, [-5.05, 4, z]); add(cat, new THREE.BoxGeometry(.1, 2.4, 1.1), std('#3a4656', { roughness: .3, metalness: .4 }), [-5.08, 4.6, z + 1.5]); }
  box(cat, 10.4, 1.4, 24.4, roofM, [0, 9.0, -6], [0, 0, 0], .3); box(cat, 6, 1.2, 24, roofM, [0, 10.1, -6], [0, 0, 0], .4);
  add(cat, new THREE.CylinderGeometry(1.4, 1.4, 2.6, 16), ochre, [0, 11.4, -12]); add(cat, new THREE.SphereGeometry(1.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), roofM, [0, 12.7, -12]);
  add(cat, new THREE.ConeGeometry(.35, 3.5, 8), gold, [0, 15.6, -12]);
  const tw = group(cat, [0, 0, 8]);
  box(tw, 7, 10, 7, ochre, [0, 5, 0], [0, 0, 0], .05); box(tw, 7.6, .5, 7.6, white, [0, 10.2, 0]);
  for (const s of [-1, 1]) for (const q of [-1, 1]) box(tw, .5, 10, .5, white, [s * 3.5, 5, q * 3.5]);
  add(tw, new THREE.BoxGeometry(1.4, 3, .1), std('#2d3748'), [0, 6.5, 3.52]);
  box(tw, 5.4, 6, 5.4, ochre, [0, 13.4, 0]); box(tw, 6, .4, 6, white, [0, 16.5, 0]);
  for (const s of [-1, 1]) for (const q of [-1, 1]) box(tw, .4, 6, .4, white, [s * 2.7, 13.4, q * 2.7]);
  add(tw, new THREE.BoxGeometry(1.2, 2.6, .1), std('#2d3748'), [0, 13.8, 2.72]);
  box(tw, 4, 4.4, 4, ochre, [0, 18.9, 0]); box(tw, 4.5, .35, 4.5, white, [0, 21.2, 0]);
  add(tw, new THREE.CylinderGeometry(1.6, 2, 2.6, 8), gold, [0, 22.7, 0]);
  add(tw, new THREE.CylinderGeometry(1.05, 1.5, 2.2, 8), gold, [0, 25.1, 0]);
  const spire = add(tw, new THREE.ConeGeometry(1.0, 30, 8), gold, [0, 41.2, 0]);
  const ang = group(tw, [0, 57, 0]); add(ang, new THREE.CylinderGeometry(.06, .06, 2.6, 6), gold, [0, 0, 0]); add(ang, new THREE.BoxGeometry(1.4, .12, .12), gold, [0, .6, 0]);
  add(ang, new THREE.SphereGeometry(.28, 16, 12), gold, [0, 1.6, 0]); for (const s of [-1, 1]) add(ang, new THREE.BoxGeometry(.9, .45, .06), gold, [s * .5, 1.75, 0], [0, 0, s * .4]);
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#fff3c4', blending: THREE.AdditiveBlending, depthWrite: false })); glint.scale.setScalar(5); glint.position.set(0, 1.6, 0); ang.add(glint);
  // trees + city skyline
  const tree = std('#2f5d3a', { roughness: .9 }), tree2 = std('#3d7a46', { roughness: .9 });
  for (let i = 0; i < 40; i++) { const x = -70 + srand() * 140; if (Math.abs(x + 3) < 9) continue; add(sc, new THREE.IcosahedronGeometry(2 + srand() * 2.2, 1), srand() > .5 ? tree : tree2, [x, 5.2 + srand(), -82 - srand() * 14], [0, 0, 0], [1, 1.2, 1]); }
  const facade = ['#f1d28a', '#a8d5c2', '#f2b8a2', '#e6e0d2', '#c9b6e4', '#f6e3a3'];
  for (let i = 0; i < 46; i++) { const w = 6 + srand() * 10, h = 6 + srand() * 12, x = -150 + i * 7 + srand() * 3; const b2 = box(sc, w, h, 8, std(facade[i % 6], { roughness: .9 }), [x, h / 2 + 1, -150 - srand() * 30], [0, 0, 0], .1);
    if (srand() > .7) add(sc, new THREE.SphereGeometry(2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), srand() > .5 ? gold : std('#3e7f6b'), [x, h + 1, -150 - 4]); }
  // Palace-bridge style drawbridge
  const bridge = group(sc, [-21, 0, -4]), green = std('#45605a', { metalness: .5, roughness: .45 });
  const piers = [-8, -24, -40, -56];
  piers.forEach(z => { box(bridge, 4, 3, 3, granite, [0, -.5, z], [0, 0, 0], .2); });
  [[-1.5, -8], [-8, -24], [-40, -56], [-56, -72]].forEach(([a, b]) => { const L = a - b; box(bridge, 5.2, .45, L, green, [0, 1.15, (a + b) / 2], [0, 0, 0], .05);
    add(bridge, new THREE.TorusGeometry(L / 2, .18, 8, 40, Math.PI), green, [2.1, 1.05 - 0, (a + b) / 2], [0, Math.PI / 2, Math.PI], [1, .35, 1]);
    add(bridge, new THREE.TorusGeometry(L / 2, .18, 8, 40, Math.PI), green, [-2.1, 1.05, (a + b) / 2], [0, Math.PI / 2, Math.PI], [1, .35, 1]); });
  const leafA = group(bridge, [0, 1.15, -24]), leafB = group(bridge, [0, 1.15, -40]);
  box(leafA, 5.2, .45, 8, green, [0, 0, -4]); box(leafB, 5.2, .45, 8, green, [0, 0, 4]);
  for (const L of [leafA, leafB]) for (const s of [-1, 1]) box(L, .08, .6, 8, iron, [s * 2.55, .5, L === leafA ? -4 : 4]);
  for (let z = -2; z > -72; z -= 6) for (const s of [-1, 1]) { if (z < -24 && z > -40) continue; add(bridge, new THREE.CylinderGeometry(.06, .06, 2, 8), iron, [s * 2.5, 2.3, z]);
    add(bridge, new THREE.SphereGeometry(.16, 12, 8), emis('#ffd08a', 5), [s * 2.5, 3.35, z], [0, 0, 0], null, false); }
  // tour boat
  const boat = group(sc, [-60, -1.1, -18]);
  box(boat, 9, 1.1, 2.6, phy('#f8fafc', { roughness: .3, clearcoat: .6 }), [0, .35, 0], [0, 0, 0], .35); box(boat, 9.05, .2, 2.65, std('#1d4ed8'), [0, .25, 0], [0, 0, 0], .05);
  box(boat, 5.4, .9, 2.1, phy('#9cc9ff', { roughness: .05, metalness: .2, transparent: true, opacity: .7 }), [-.4, 1.35, 0], [0, 0, 0], .2); box(boat, 5.6, .12, 2.3, std('#f8fafc'), [-.4, 1.85, 0]);
  add(boat, new THREE.ConeGeometry(1.25, 1.6, 4), phy('#f8fafc', { roughness: .3 }), [4.9, .35, 0], [0, Math.PI / 4, -Math.PI / 2], [1, 1, .7]);
  // gulls
  const gulls = []; for (let i = 0; i < 6; i++) { const g = group(sc, [0, 0, 0]); const wm = std('#f8fafc');
    const wl = add(g, new THREE.BoxGeometry(.6, .03, .18), wm, [-.3, 0, 0], [0, 0, 0], null, false), wr = add(g, new THREE.BoxGeometry(.6, .03, .18), wm, [.3, 0, 0], [0, 0, 0], null, false); wl.userData.keep = wr.userData.keep = true;
    add(g, new THREE.CapsuleGeometry(.07, .25, 4, 8), wm, [0, 0, 0], [Math.PI / 2, 0, 0], null, false); gulls.push({ g, wl, wr, r: 8 + srand() * 10, h: 7 + srand() * 6, s: .25 + srand() * .2, o: srand() * 6, cx: -10 + srand() * 20, cz: -25 - srand() * 20 }); }
  // clouds lit by the sun
  const cm = std('#ffe2cf', { emissive: '#ff9f7a', emissiveIntensity: .25, roughness: 1 });
  for (let i = 0; i < 9; i++) { const g = group(sc, [-260 + i * 65 + srand() * 30, 60 + srand() * 50, -420 - srand() * 120]); for (let k = 0; k < 6; k++) add(g, new THREE.SphereGeometry(10 + srand() * 12, 16, 12), cm, [k * 14 - 35, srand() * 6, srand() * 8], [0, 0, 0], [1.6, .55, 1], false); }
  // characters
  const mia = kid(sc, 'mia', [.6, 0, 1.25], .45), leo = kid(sc, 'leo', [2.05, 0, 1.0], -.4, 'holdR');
  const camProp = leo.attach(makeCamera(), 'R', [0, -.09, .05], [0, 0, 0]);
  mia.lookAt(leo.head); leo.lookAt(mia.head);
  const flash = new THREE.PointLight('#ffffff', 0, 4); camProp.add(flash); flash.position.set(0, 0, .2);
  let photoIn = 4;
  mergeStatic(sc);
  return { scene: sc, exposure: .58, bloom: { strength: .45, radius: .55, threshold: 2.2 }, grade: { vig: .4, tint: '#fff2e6', sat: 1.2 },
    cams: { cover: { pos: V(.2, 1.5, 9.5), tgt: V(-14, 8, -60), fov: 44, shift: 0, from: V(-1, 1.2, 7) }, task: { pos: V(1.6, 1.5, 6.6), tgt: V(.2, 1.9, -8), fov: 38, shift: .17 } },
    update(dt, t) { mia.update(dt, t); leo.update(dt, t); water.material.uniforms.uT.value = t;
      const cyc = (t % 16) / 16, up = cyc < .12 ? cyc / .12 : cyc < .55 ? 1 : cyc < .67 ? 1 - (cyc - .55) / .12 : 0, e = up * up * (3 - 2 * up);
      leafA.rotation.x = e * 1.05; leafB.rotation.x = -e * 1.05;
      boat.position.x = -60 + ((t * 2.4) % 130); boat.position.y = -1.1 + Math.sin(t * 1.3) * .05; boat.rotation.z = Math.sin(t * 1.1) * .02;
      gulls.forEach(q => { const a = t * q.s + q.o; q.g.position.set(q.cx + Math.cos(a) * q.r, q.h + Math.sin(t * .7 + q.o) * .6, q.cz + Math.sin(a) * q.r); q.g.rotation.y = -a; const f = Math.sin(t * 9 + q.o) * .5; q.wl.rotation.z = f; q.wr.rotation.z = -f; });
      glint.material.opacity = .6 + .4 * Math.sin(t * 2.1); lamps.forEach((l, i) => l.intensity = 4 + .4 * Math.sin(t * 13 + i * 3) * Math.sin(t * 3.1));
      photoIn -= dt; if (photoIn < 0 && !this.busy) { photoIn = 7 + Math.random() * 4; leo.setPose('photo', .5); leo.lookAt(null);
        setTimeout(() => { G() && G().fromTo(flash, { intensity: 40 }, { intensity: 0, duration: .35 }); }, 700); setTimeout(() => { leo.setPose('holdR', .6); leo.lookAt(mia.head); }, 1500); } },
    talk(w, s) { (w === 'A' ? mia : leo).say(s); },
    react(yes) { this.busy = true; leo.setPose('holdR', .3); setTimeout(() => { leo.act('shake'); mia.act('nod'); }, 300); setTimeout(() => { leo.act('point'); }, 1500); setTimeout(() => { leo.act('wave'); mia.act('wave', { side: 'L' }); this.busy = false; }, 3000); },
    wrong() { leo.act('think'); }
  };
},

/* ---------- 2. bedroom at sunrise ---------- */
wake(world) {
  SEED = 21; const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .18; sc.background = new THREE.Color('#1b1d2e');
  roomShell(sc, { w: 8, d: 6, h: 3.2, wallMap: wallTex('#dfeee8', 'stripes', [6, 2]), floor: woodTex('#b98457', [3, 3]), holes: [[-.3, 1.75, 1.7, 1.5]] });
  windowFrame(sc, -.3, 1.75, 1.7, 1.5, -3.07);
  backdrop(sc, 'sunrise', [-.5, 1.8, -7], 12, 6, 1.6);
  const sunDisc = add(sc, new THREE.SphereGeometry(.5, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff1c4').multiplyScalar(8) }), [-1.6, .9, -6.8], [0, 0, 0], null, false);
  curtain(sc, .9, 2.3, '#fcd34d', [-1.55, 1.85, -2.86]); curtain(sc, .9, 2.3, '#fcd34d', [.95, 1.85, -2.86]);
  box(sc, 2.9, .06, .08, std('#a16207', { metalness: .4, roughness: .3 }), [-.3, 3.0, -2.84]);
  const sunL = sunLight(sc, '#ffcf8a', 7.5, V(-6.5, 4.6, -9.5), V(1.6, .5, -1.2), 6);
  sc.add(new THREE.HemisphereLight('#9fb6ff', '#5b4636', .35));
  const fill = new THREE.PointLight('#8fb0ff', 4, 9, 1.5); fill.position.set(2, 2.4, 2.5); sc.add(fill);
  const beam = shaft('#ffd9a0', .95, 1.6, 6.2, .22, 4); aim(beam, V(-.3, 1.8, -3.1), V(2.0, .55, -.3)); beam.rotation.y += Math.PI / 4; sc.add(beam);
  const dustU = dust(sc, V(.8, 1.3, -1.8), V(2.4, 1.6, 2.2));
  // bed
  const wood = std('#8b5a3c', { roughness: .55 }), bed = group(sc, [1.75, 0, -1.75]);
  box(bed, 1.35, .3, 2.4, wood, [0, .22, 0], [0, 0, 0], .05); box(bed, 1.4, 1.2, .12, wood, [0, .6, -1.2], [0, 0, 0], .05); box(bed, 1.4, .55, .1, wood, [0, .3, 1.2], [0, 0, 0], .05);
  box(bed, 1.25, .22, 2.25, phy('#f8fafc', { roughness: .9, sheen: .5 }), [0, .48, 0], [0, 0, 0], .08);
  box(bed, .9, .16, .42, phy('#ffffff', { roughness: .9, sheen: .8 }), [0, .66, -.88], [.25, 0, 0], .08);
  const blanket = box(bed, 1.32, .22, 1.5, phy('#ffffff', { map: tex(256, 256, (x) => { x.fillStyle = '#3b82f6'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#60a5fa'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * 32, j * 32, 32, 32); }, [3, 3]), roughness: .85, sheen: 1, sheenColor: new THREE.Color('#bfdbfe') }), [0, .66, .38], [0, 0, 0], .1);
  box(bed, 1.34, .08, .24, phy('#ffffff', { roughness: .9 }), [0, .78, -.38], [0, 0, 0], .04);
  const tom = createCharacter(CAST.tom()); tom.root.position.set(0, .2, -.6); tom.setPose({ thighL: [-1.5, 0, .02], thighR: [-1.5, 0, -.02], kneeL: [0, 0, 0], kneeR: [0, 0, 0], armL: [-.35, 0, .2], armR: [-.35, 0, -.2], elbowL: [-.6, 0, 0], elbowR: [-.6, 0, 0] }); bed.add(tom.root);
  tom.expr('neutral'); tom.state.squint = .55;
  // nightstand + alarm clock
  const ns = group(sc, [2.95, 0, -2.55]); box(ns, .55, .55, .45, wood, [0, .275, 0], [0, 0, 0], .04); box(ns, .45, .14, .02, std('#a87554'), [0, .38, .23]);
  const alarm = group(ns, [-.08, .64, .02], [0, .35, 0]);
  add(alarm, new THREE.CylinderGeometry(.09, .09, .06, 32), phy('#ef4444', { roughness: .25, clearcoat: 1 }), [0, 0, 0], [Math.PI / 2, 0, 0]);
  add(alarm, new THREE.CircleGeometry(.075, 32), new THREE.MeshStandardMaterial({ map: clockTex(7, 0), emissive: '#ffffff', emissiveMap: clockTex(7, 0), emissiveIntensity: .25 }), [0, 0, .032], [0, 0, 0], null, false);
  for (const s of [-1, 1]) { add(alarm, new THREE.SphereGeometry(.035, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), phy('#fbbf24', { metalness: .8, roughness: .2 }), [s * .06, .085, 0], [0, 0, s * .5]); add(alarm, new THREE.CylinderGeometry(.008, .008, .05), std('#334155'), [s * .05, -.09, 0], [0, 0, s * .3]); }
  const lmp = lamp(ns, [.14, .55, -.05], '#ffe7b0', 1.2);
  // desk, shelf, posters, rug, plant, slippers, globe
  const desk = group(sc, [-2.6, 0, -2.45]); box(desk, 1.6, .06, .7, std('#e7d3b5', { roughness: .5 }), [0, .76, 0]); for (const s of [-1, 1]) box(desk, .06, .76, .66, std('#cbb08d'), [s * .76, .38, 0]);
  const globe = group(desk, [-.45, .79, -.05]); add(globe, new THREE.CylinderGeometry(.06, .08, .04, 16), std('#7c5c3b'), [0, .02, 0]);
  const gl = add(globe, new THREE.SphereGeometry(.15, 32, 24), std('#ffffff', { roughness: .4, map: tex(512, 256, (x) => { x.fillStyle = '#3b82f6'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#22c55e'; for (let i = 0; i < 14; i++) { x.beginPath(); x.ellipse(srand() * 512, 40 + srand() * 176, 20 + srand() * 50, 14 + srand() * 30, srand() * 3, 0, 7); x.fill(); } }) }), [0, .22, 0]);
  for (let i = 0; i < 4; i++) box(desk, .3, .05, .22, std(['#ef4444', '#3b82f6', '#22c55e', '#eab308'][i]), [.15, .81 + i * .05, -.05], [0, i * .2, 0], .01);
  lamp(desk, [.55, .79, -.12], '#bfdbfe', 0);
  box(desk, .5, .5, .5, std('#2563eb', { roughness: .5 }), [-.1, .45, .55], [0, .3, 0], .06); add(desk, new THREE.CylinderGeometry(.03, .03, .45), std('#334155'), [-.1, .22, .55]);
  bookshelf(sc, [1.75, 2.35, -2.85], 1.4); box(sc, 1.5, .04, .3, std('#8b5e3c'), [1.75, 2.33, -2.85]);
  add(sc, new THREE.PlaneGeometry(.75, 1.02), std('#ffffff', { map: posterTex('rocket'), roughness: .6 }), [3.4, 1.85, -2.92], [0, 0, .04]);
  add(sc, new THREE.PlaneGeometry(.6, .82), std('#ffffff', { map: posterTex('planets'), roughness: .6 }), [-3.92, 1.75, .3], [0, Math.PI / 2, -.05]);
  add(sc, new THREE.CircleGeometry(1.2, 64), std('#ffffff', { map: tex(512, 512, (x) => { for (let r = 256; r > 0; r -= 32) { x.fillStyle = ['#f472b6', '#fde68a', '#93c5fd', '#a7f3d0'][(r / 32) % 4]; x.beginPath(); x.arc(256, 256, r, 0, 7); x.fill(); } }), roughness: 1 }), [.6, .01, -.2], [-Math.PI / 2, 0, 0]);
  plant(sc, [-1.6, 0, -2.7], 1.1);
  for (const s of [-1, 1]) add(sc, new THREE.CapsuleGeometry(.06, .14, 6, 12), phy('#60a5fa', { sheen: 1, roughness: .9 }), [.9 + s * .1, .05, -.2], [Math.PI / 2, 0, .2]);
  mergeStatic(sc);
  return { scene: sc, exposure: 1.0, bloom: { strength: .45, radius: .6, threshold: 1.1 }, grade: { vig: .4, tint: '#fff2e2' },
    cams: { task: { pos: V(.1, 1.55, 2.4), tgt: V(1.35, 1.1, -2.1), fov: 40, shift: .17 } },
    update(dt, t) { tom.update(dt, t); dustU(t); gl.rotation.y = t * .3;
      const ring = this.ring !== false; alarm.rotation.z = ring ? Math.sin(t * 60) * .12 : 0; alarm.position.y = .64 + (ring ? Math.abs(Math.sin(t * 30)) * .01 : 0);
      sunDisc.position.y = .9 + Math.min(t * .02, .6); },
    enter() { this.ring = true; },
    talk(w, s) { if (w === 'B') tom.say(s); },
    react() { this.ring = false; tom.state.squint = 0; tom.act('stretch', { then: () => { tom.expr('big'); tom.act('wave'); setTimeout(() => tom.expr('happy'), 1400); } });
      G() && G().to(sunL, { intensity: 10, duration: 2 }); },
    wrong() { tom.act('think'); }
  };
},

/* ---------- 3. sports ground: they play chess, not football ---------- */
ball(world) {
  SEED = 31; const sc = new THREE.Scene(); sc.fog = new THREE.Fog('#cfe3f5', 30, 120);
  const sun = addSky(world, sc, 32, 150, { turbidity: 4, rayleigh: 1.4, env: .55 });
  sunLight(sc, '#fff1d6', 3.2, sun.clone().multiplyScalar(40).add(V(0, 0, 0)), V(0, 0, -1), 9);
  sc.add(new THREE.HemisphereLight('#bfe0ff', '#4a6b3a', .8));
  const grass = add(sc, new THREE.PlaneGeometry(300, 300), std('#ffffff', { map: grassTex([60, 60]), roughness: .95 }), [0, 0, 0], [-Math.PI / 2, 0, 0]);
  const pitch = add(sc, new THREE.PlaneGeometry(24, 16), new THREE.MeshStandardMaterial({ map: tex(1024, 683, (x, w, h) => { for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#55a944' : '#4c9c3d'; x.fillRect(i * w / 12, 0, w / 12, h); }
      x.strokeStyle = '#f8fafc'; x.lineWidth = 6; x.strokeRect(20, 20, w - 40, h - 40); x.beginPath(); x.moveTo(w / 2, 20); x.lineTo(w / 2, h - 20); x.stroke(); x.beginPath(); x.arc(w / 2, h / 2, 80, 0, 7); x.stroke(); x.strokeRect(20, h / 2 - 140, 150, 280); }), roughness: .95 }), [-9, .01, -6], [-Math.PI / 2, 0, Math.PI / 2]);
  // goal with net
  const goal = group(sc, [-3.6, 0, -5.8], [0, .35, 0]), wm = std('#f8fafc', { roughness: .35 });
  for (const s of [-1, 1]) add(goal, new THREE.CylinderGeometry(.06, .06, 2.1, 12), wm, [s * 1.8, 1.05, 0]);
  add(goal, new THREE.CylinderGeometry(.06, .06, 3.66, 12), wm, [0, 2.1, 0], [0, 0, Math.PI / 2]);
  const netT = tex(256, 256, (x) => { x.strokeStyle = '#ffffff'; x.lineWidth = 3; for (let i = 0; i <= 256; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); } }, [6, 4]);
  const netM = new THREE.MeshStandardMaterial({ map: netT, transparent: true, alphaTest: .4, side: THREE.DoubleSide, roughness: .8 });
  add(goal, new THREE.PlaneGeometry(3.6, 2.1), netM, [0, 1.05, -1], [-.3, 0, 0]); for (const s of [-1, 1]) add(goal, new THREE.PlaneGeometry(1.1, 2.1), netM, [s * 1.8, 1.05, -.5], [0, Math.PI / 2, 0]);
  // football
  const ballT = tex(512, 256, (x) => { x.fillStyle = '#fafafa'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#111827'; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const cx = i * 86 + (j % 2) * 43 + 20, cy = j * 90 + 40; x.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; x.lineTo(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22); } x.fill(); } });
  const ball = add(sc, new THREE.SphereGeometry(.11, 32, 24), phy('#ffffff', { map: ballT, roughness: .35, clearcoat: .5 }), [-2.2, .11, -3.4]);
  // picnic table + chess
  const tb = group(sc, [1.25, 0, -1.4]), wood = std('#9a6b46', { roughness: .65, map: woodTex('#9a6b46', [1, 1]) });
  box(tb, 1.6, .07, .8, wood, [0, .74, 0], [0, 0, 0], .02); for (const s of [-1, 1]) { box(tb, .08, .74, .7, wood, [s * .7, .37, 0], [0, 0, s * .12]); }
  box(tb, 1.7, .06, .32, wood, [0, .44, -.65], [0, 0, 0], .02); for (const s of [-1, 1]) box(tb, .07, .44, .26, wood, [s * .7, .22, -.65]);
  add(tb, new THREE.BoxGeometry(.5, .025, .5), std('#ffffff', { map: tex(256, 256, (x) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#6b4226' : '#f5deb3'; x.fillRect(i * 32, j * 32, 32, 32); } }), roughness: .4 }), [0, .79, .02]);
  const pieces = []; for (let i = 0; i < 10; i++) { const w = i < 5; const p = add(tb, new THREE.CylinderGeometry(.018, .026, .07, 12), phy(w ? '#f8fafc' : '#1f2937', { roughness: .25, clearcoat: 1 }), [-.2 + (i % 5) * .1, .84, w ? .18 : -.15]); add(p, new THREE.SphereGeometry(.02, 12, 8), p.material, [0, .045, 0]); pieces.push(p); }
  const sam = kid(sc, 'sam', [.82, .5 - .52 + .12, -2.05], 0, 'sitHands'), zoe = kid(sc, 'zoe', [1.68, .5 - .52 + .12, -2.05], 0, 'sitHands');
  [sam, zoe].forEach(k => { k.state.neckX = .25; k.lookAt(null); });
  // trees, fence, bleachers, buildings
  const leaf = [std('#3f8f3a', { roughness: .9 }), std('#56a447', { roughness: .9 }), std('#2f7a3a', { roughness: .9 })], trunk = std('#6b4a2f');
  for (let i = 0; i < 16; i++) { const x = -16 + i * 2.4 + srand(), z = -11 - srand() * 4; const g = group(sc, [x, 0, z]); add(g, new THREE.CylinderGeometry(.14, .2, 2.2, 8), trunk, [0, 1.1, 0]);
    for (let k = 0; k < 4; k++) add(g, new THREE.IcosahedronGeometry(.9 + srand() * .5, 1), leaf[k % 3], [(srand() - .5) * 1.1, 2.6 + srand() * .9, (srand() - .5) * 1.1]); }
  const fenceT = tex(128, 128, (x) => { x.strokeStyle = '#d1d5db'; x.lineWidth = 3; for (let i = -128; i < 256; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 128, 128); x.stroke(); x.beginPath(); x.moveTo(i + 128, 0); x.lineTo(i, 128); x.stroke(); } }, [30, 2]);
  add(sc, new THREE.PlaneGeometry(40, 2.6), new THREE.MeshStandardMaterial({ map: fenceT, transparent: true, alphaTest: .35, side: THREE.DoubleSide, metalness: .6, roughness: .4 }), [0, 1.3, -9.5]);
  for (let x = -20; x <= 20; x += 2.5) add(sc, new THREE.CylinderGeometry(.04, .04, 2.7, 8), std('#9ca3af', { metalness: .7, roughness: .3 }), [x, 1.35, -9.5]);
  for (let r = 0; r < 4; r++) box(sc, 8, .3, .7, std(['#ef4444', '#3b82f6', '#facc15', '#22c55e'][r]), [7.5, .3 + r * .4, -6 - r * .7], [0, -.25, 0], .04);
  for (let i = 0; i < 9; i++) { const h = 4 + srand() * 5; box(sc, 6, h, 6, std(['#fde68a', '#bfdbfe', '#fecaca', '#ddd6fe', '#d9f99d'][i % 5], { roughness: .9 }), [-24 + i * 6.5, h / 2, -45 - srand() * 8]); }
  let pieceT = 3, ballTl = null;
  mergeStatic(sc);
  return { scene: sc, exposure: .7, bloom: { strength: .3, radius: .5, threshold: 2.2 }, grade: { vig: .3, tint: '#fffaf0' },
    cams: { task: { pos: V(2.6, 1.55, 2.6), tgt: V(.35, .9, -2.2), fov: 38, shift: .17 } },
    update(dt, t) { sam.update(dt, t); zoe.update(dt, t);
      pieceT -= dt; if (pieceT < 0) { pieceT = 3.5; const k = (Math.random() * 2) | 0; (k ? zoe : sam).act('point'); const p = pieces[(Math.random() * 10) | 0]; G() && G().to(p.position, { z: p.position.z + (Math.random() > .5 ? .1 : -.1), duration: .4, delay: .3, ease: 'back.out(2)' }); }
      if (!this.rolling) { ball.position.y = .11 + Math.abs(Math.sin(t * 2.2)) * .25; } },
    talk() {},
    react() { const g = G(); if (!g) return; this.rolling = true; ball.position.y = .11;
      g.to(ball.position, { x: .6, z: -1.0, duration: 1.4, ease: 'power2.out' }); g.to(ball.rotation, { x: -12, duration: 1.4, ease: 'power2.out' });
      setTimeout(() => { sam.state.neckX = .1; zoe.state.neckX = .1; sam.lookAt(ball); zoe.lookAt(ball); }, 700);
      setTimeout(() => { sam.act('shake'); zoe.act('refuse'); }, 1500);
      setTimeout(() => { g.to(ball.position, { x: -2.2, z: -3.4, duration: 1.6, ease: 'power2.out' }); g.to(ball.rotation, { x: 0, duration: 1.6 }); }, 2500);
      setTimeout(() => { sam.lookAt(null); zoe.lookAt(null); sam.state.neckX = .25; zoe.state.neckX = .25; sam.expr('big'); zoe.expr('big'); setTimeout(() => { sam.expr('happy'); zoe.expr('happy'); this.rolling = false; }, 1500); }, 4000); },
    wrong() { sam.act('think'); }
  };
},

/* ---------- 4. school canteen at lunchtime ---------- */
lunch(world) {
  SEED = 41; const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .15; sc.background = new THREE.Color('#dbeafe');
  roomShell(sc, { w: 10, d: 7, h: 3.4, wallMap: wallTex('#fdf0d5', 'dots', [8, 3]), floor: tileTex('#e5e7eb', '#cbd5e1', 8, [6, 6]), holes: [[-2.6, 1.9, 1.6, 1.8], [0, 1.9, 1.6, 1.8], [2.6, 1.9, 1.6, 1.8]], sideWall: '#bfe3d0' });
  [-2.6, 0, 2.6].forEach(x => windowFrame(sc, x, 1.9, 1.6, 1.8, -3.57));
  backdrop(sc, 'day', [0, 2, -9], 26, 9, 1.8);
  sunLight(sc, '#fff3d6', 4.5, V(4, 7, -10), V(0, 0, 0), 7);
  sc.add(new THREE.HemisphereLight('#ffffff', '#c7b9a6', .45));
  for (const x of [-2.5, 0, 2.5]) { add(sc, new THREE.BoxGeometry(1.4, .06, .5), emis('#fffbeb', 2.2), [x, 3.36, -.5], [0, 0, 0], null, false); const p = new THREE.PointLight('#fff7e6', 1.6, 6, 1.4); p.position.set(x, 3.1, -.5); sc.add(p); }
  [[-2.6, 0], [2.6, 0]].forEach(([x]) => { const b = shaft('#fff4d8', .9, 1.4, 5, .12, 4); aim(b, V(x, 1.9, -3.6), V(x - .9, .1, .6)); b.rotation.y += Math.PI / 4; sc.add(b); });
  // long table + bench
  const tableM = std('#f3e7d3', { roughness: .4 }), legM = std('#64748b', { metalness: .6, roughness: .3 });
  box(sc, 4.2, .07, 1.0, tableM, [0, .76, -.45], [0, 0, 0], .03); for (const s of [-1, 1]) box(sc, .07, .76, .8, legM, [s * 1.9, .38, -.45]);
  box(sc, 4.0, .07, .38, std('#3b82f6', { roughness: .5 }), [0, .45, -1.25], [0, 0, 0], .03); for (const s of [-1, 1]) box(sc, .06, .45, .3, legM, [s * 1.8, .22, -1.25]);
  const anna = kid(sc, 'anna', [0, .45 - .52 + .13, -1.22], 0, 'sitHands');
  const spoon = anna.attach(makeSpoon(), 'R', [0, -.07, .03], [1.3, 0, 0]);
  const tray = group(sc, [0, .8, -.25]); box(tray, .7, .03, .45, phy('#fb923c', { roughness: .35, clearcoat: .6 }), [0, 0, 0], [0, 0, 0], .015);
  const bowl = add(tray, new THREE.LatheGeometry([[0, 0], [.1, 0], [.13, .04], [.15, .1], [.145, .1]].map(p => new THREE.Vector2(p[0], p[1])), 40), phy('#ffffff', { roughness: .2, clearcoat: 1, side: THREE.DoubleSide }), [-.12, .015, .02]);
  add(tray, new THREE.CircleGeometry(.135, 32), phy('#f59e0b', { roughness: .2, clearcoat: .8 }), [-.12, .1, .02], [-Math.PI / 2, 0, 0]);
  for (let i = 0; i < 5; i++) add(tray, new THREE.SphereGeometry(.02, 10, 8), std(i % 2 ? '#16a34a' : '#ea580c'), [-.12 + (srand() - .5) * .14, .105, .02 + (srand() - .5) * .14]);
  box(tray, .14, .03, .1, std('#e0b070'), [.12, .03, .1], [0, .3, 0], .01); box(tray, .14, .03, .1, std('#e0b070'), [.15, .06, .08], [0, .1, .1], .01);
  const apple = makeApple(.055); apple.position.set(.25, .07, -.1); tray.add(apple);
  const juice = box(tray, .07, .13, .05, std('#ffffff', { map: tex(128, 256, (x) => { x.fillStyle = '#fde047'; x.fillRect(0, 0, 128, 256); x.fillStyle = '#f97316'; x.beginPath(); x.arc(64, 150, 40, 0, 7); x.fill(); x.fillStyle = '#16a34a'; x.fillRect(58, 90, 12, 30); }) }), [.25, .08, .1], [0, -.4, 0], .01);
  const steam = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#ffffff', transparent: true, opacity: .0, depthWrite: false })); s.scale.setScalar(.12); tray.add(s); steam.push({ s, o: i / 14 }); }
  // background kids + counter + boards
  box(sc, 3.2, .07, .9, tableM, [-1.5, .76, -2.6], [0, 0, 0], .03); for (const s of [-1, 1]) box(sc, .07, .76, .7, legM, [-1.5 + s * 1.4, .38, -2.6]);
  const k1 = kid(sc, 'max', [-2.3, .45 - .52 + .13, -3.05], 0, 'sitHands'), k2 = kid(sc, 'zoe', [-.9, .45 - .52 + .13, -3.05], 0, 'sitHands');
  box(sc, 3.2, .07, .38, std('#22c55e'), [-1.5, .45, -3.05], [0, 0, 0], .03);
  k1.lookAt(k2.head); k2.lookAt(k1.head);
  const counter = group(sc, [3.8, 0, -1.6], [0, -Math.PI / 2, 0]); box(counter, 3, .95, .8, std('#94a3b8', { metalness: .5, roughness: .3 }), [0, .475, 0], [0, 0, 0], .04);
  box(counter, 3.1, .05, .85, std('#e2e8f0', { metalness: .7, roughness: .2 }), [0, .97, 0]);
  ['#ef4444', '#22c55e', '#f59e0b', '#a855f7'].forEach((c, i) => box(counter, .55, .12, .4, std(c, { roughness: .5 }), [-1.1 + i * .72, 1.05, 0], [0, 0, 0], .04));
  add(sc, new THREE.PlaneGeometry(2.2, 1.1), std('#ffffff', { map: textTex(['MENU', 'soup · salad · juice'], { font: 'bold 92px sans-serif' }), roughness: .9 }), [-4.92, 2.1, -1.2], [0, Math.PI / 2, 0]);
  add(sc, new THREE.PlaneGeometry(.7, .96), std('#ffffff', { map: posterTex('food'), roughness: .7 }), [-4.92, 1.9, 1.0], [0, Math.PI / 2, 0]);
  wallClock(sc, [1.3, 2.95, -3.45], 12, 30, .25);
  plant(sc, [-4.4, 0, -3.1], 1.3); plant(sc, [4.4, 0, -3.1], 1.1);
  mergeStatic(sc);
  return { scene: sc, exposure: .78, bloom: { strength: .35, radius: .5, threshold: 1.4 }, grade: { vig: .32, tint: '#fffaf2', sat: 1.12 },
    cams: { task: { pos: V(.9, 1.5, 1.55), tgt: V(-.15, 1.05, -1.25), fov: 40, shift: .17 } },
    update(dt, t) { anna.update(dt, t); k1.update(dt, t); k2.update(dt, t);
      steam.forEach(q => { const f = (t * .35 + q.o) % 1; q.s.position.set(-.12 + Math.sin(t + q.o * 9) * .04, .12 + f * .45, .02 + Math.cos(t * .7 + q.o * 5) * .03); q.s.material.opacity = Math.sin(f * Math.PI) * .45; q.s.scale.setScalar(.08 + f * .16); });
      if (Math.sin(t * .6) > .995) k1.say(.8); if (Math.sin(t * .6 + 2) > .995) k2.say(.8); },
    talk() {},
    react() { anna.lookAt(null); anna.act('eat', { times: 3, then: () => { anna.expr('big'); anna.act('cheer', { jumps: 0 }); setTimeout(() => anna.expr('happy'), 1500); } }); },
    wrong() { anna.act('think'); }
  };
},

/* ---------- 5. living room in the evening, TV glow ---------- */
tv(world) {
  SEED = 51; const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .08; sc.background = new THREE.Color('#090b1a');
  roomShell(sc, { w: 9, d: 7, h: 3.2, wallMap: wallTex('#3b3f6b', 'stripes', [8, 2]), floor: woodTex('#6b4a33', [3, 3]), holes: [[2.6, 1.8, 1.6, 1.5]], sideWall: '#34375f' });
  windowFrame(sc, 2.6, 1.8, 1.6, 1.5, -3.57, '#d6d3d1'); backdrop(sc, 'night', [2.8, 1.8, -8], 12, 6, 1.3);
  const moon = new THREE.DirectionalLight('#8fa8ff', 1.4); moon.position.set(5, 6, -10); sc.add(moon);
  sc.add(new THREE.HemisphereLight('#3a4580', '#1a1410', .25));
  // floor lamp (warm key with shadows)
  const fl = group(sc, [-3.3, 0, -2.6]); add(fl, new THREE.CylinderGeometry(.18, .2, .05, 24), std('#1f2937', { metalness: .6 }), [0, .03, 0]); add(fl, new THREE.CylinderGeometry(.02, .02, 1.7, 8), std('#1f2937', { metalness: .6 }), [0, .85, 0]);
  add(fl, new THREE.CylinderGeometry(.2, .32, .36, 32, 1, true), new THREE.MeshStandardMaterial({ color: '#ffe2b3', emissive: '#ffb86b', emissiveIntensity: 1.6, side: THREE.DoubleSide }), [0, 1.75, 0], [0, 0, 0], null, false);
  const lampL = new THREE.SpotLight('#ffb866', 22, 9, .95, .6, 1.5); lampL.position.set(-3.3, 1.7, -2.6); lampL.target.position.set(-1, 0, -1); lampL.castShadow = true; lampL.shadow.mapSize.set(1024, 1024); lampL.shadow.bias = -.0005; sc.add(lampL, lampL.target);
  const lampUp = new THREE.PointLight('#ffb866', 3, 4, 1.5); lampUp.position.set(-3.3, 2.1, -2.6); sc.add(lampUp);
  // sofa
  const sofaM = phy('#c2416a', { roughness: .85, sheen: 1, sheenColor: new THREE.Color('#ff9ab8') });
  const sofa = group(sc, [-.9, 0, -1.9], [0, .45, 0]);
  box(sofa, 2.5, .42, .95, sofaM, [0, .32, 0], [0, 0, 0], .12); box(sofa, 2.5, .7, .3, sofaM, [0, .75, -.38], [-.08, 0, 0], .13);
  for (const s of [-1, 1]) box(sofa, .3, .62, .95, sofaM, [s * 1.2, .45, 0], [0, 0, 0], .13);
  for (const s of [-1, 1]) box(sofa, .9, .2, .82, sofaM, [s * .48, .58, .04], [0, 0, 0], .09);
  box(sofa, .45, .4, .14, phy('#facc15', { sheen: 1, roughness: .9 }), [-.85, .82, -.18], [-.2, .2, .1], .12);
  const sam = createCharacter(CAST.sam()); sam.root.position.set(-.45, .68 - .52 + .1, .05); sam.setPose('sitHands'); sofa.add(sam.root);
  const zoe = createCharacter(CAST.zoe()); zoe.root.position.set(.45, .68 - .52 + .1, .05); zoe.setPose('sitHands'); sofa.add(zoe.root);
  const bowl = group(sofa, [0, .7, .2]); add(bowl, new THREE.LatheGeometry([[0, 0], [.12, 0], [.16, .1], [.17, .12]].map(p => new THREE.Vector2(p[0], p[1])), 32), phy('#ef4444', { side: THREE.DoubleSide, clearcoat: 1, roughness: .3 }), [0, 0, 0]);
  const pop = []; for (let i = 0; i < 26; i++) pop.push(add(bowl, new THREE.IcosahedronGeometry(.028, 0), std('#fff7d6', { roughness: .9 }), [(srand() - .5) * .22, .1 + srand() * .05, (srand() - .5) * .22]));
  // TV + stand (screen = animated canvas, also a light source)
  const tvG = group(sc, [2.0, 0, .9], [0, -2.25, 0]);
  box(tvG, 1.7, .5, .45, std('#4b3b2f', { roughness: .5 }), [0, .25, 0], [0, 0, 0], .04);
  box(tvG, 1.55, .9, .07, phy('#0b0f19', { roughness: .2, clearcoat: 1 }), [0, 1.0, 0], [0, 0, 0], .02);
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180; const cx = cv.getContext('2d'); const tvT = new THREE.CanvasTexture(cv); tvT.colorSpace = THREE.SRGBColorSpace;
  const scr = add(tvG, new THREE.PlaneGeometry(1.45, .8), new THREE.MeshBasicMaterial({ map: tvT }), [0, 1.0, .037], [0, 0, 0], null, false); scr.material.color.setScalar(2.2);
  const tvL = new THREE.SpotLight('#88ccff', 14, 7, 1.1, .8, 1.2); tvG.add(tvL); tvL.position.set(0, 1, .2); const tvTgt = new THREE.Object3D(); tvG.add(tvTgt); tvTgt.position.set(0, .7, 3); tvL.target = tvTgt;
  const tvGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#7cc6ff', blending: THREE.AdditiveBlending, depthWrite: false, opacity: .35 })); tvGlow.scale.set(3, 1.8, 1); tvGlow.position.set(0, 1, .1); tvG.add(tvGlow);
  // coffee table, rug, shelf, plant
  add(sc, new THREE.CircleGeometry(1.6, 64), std('#ffffff', { map: tex(512, 512, (x) => { x.fillStyle = '#1e3a8a'; x.fillRect(0, 0, 512, 512); x.strokeStyle = '#fbbf24'; x.lineWidth = 10; for (let r = 40; r < 256; r += 46) { x.beginPath(); x.arc(256, 256, r, 0, 7); x.stroke(); } }), roughness: 1 }), [.2, .01, -.4], [-Math.PI / 2, 0, 0]);
  const ct = group(sc, [.55, 0, -.25]); add(ct, new THREE.CylinderGeometry(.45, .45, .05, 40), phy('#e5e7eb', { roughness: .15, clearcoat: 1 }), [0, .42, 0]); add(ct, new THREE.CylinderGeometry(.05, .12, .42, 16), std('#334155', { metalness: .6 }), [0, .21, 0]);
  for (const s of [-1, 1]) add(ct, new THREE.CylinderGeometry(.04, .035, .12, 20), phy('#93c5fd', { transmission: .6, roughness: .05, thickness: .1, transparent: true, opacity: .8 }), [s * .15, .51, .05]);
  box(ct, .2, .03, .06, std('#111827'), [.05, .46, -.15], [0, .4, 0], .01);
  bookshelf(sc, [-1.2, 2.0, -3.4], 1.6); box(sc, 1.7, .04, .3, std('#5b4636'), [-1.2, 1.98, -3.4]);
  add(sc, new THREE.PlaneGeometry(.6, .82), std('#ffffff', { map: posterTex('music'), roughness: .7 }), [-4.42, 1.8, -.6], [0, Math.PI / 2, 0]);
  plant(sc, [3.8, 0, -2.9], 1.3);
  let laugh = 0;
  function drawTV(t) { const g = cx.createLinearGradient(0, 0, 0, 180); g.addColorStop(0, laugh > 0 ? '#1e1b4b' : '#38bdf8'); g.addColorStop(1, laugh > 0 ? '#7c3aed' : '#bae6fd'); cx.fillStyle = g; cx.fillRect(0, 0, 320, 180);
    if (laugh > 0) { for (let i = 0; i < 6; i++) { const a = t * 2 + i; cx.fillStyle = `hsl(${(i * 60 + t * 90) % 360},90%,65%)`; for (let k = 0; k < 12; k++) { const r = ((t * 60 + i * 30) % 70); cx.beginPath(); cx.arc(60 + i * 45 + Math.cos(k / 12 * 6.28) * r, 60 + Math.sin(i) * 20 + Math.sin(k / 12 * 6.28) * r, 3, 0, 7); cx.fill(); } } }
    else { cx.fillStyle = '#fde047'; cx.beginPath(); cx.arc(250, 40, 22, 0, 7); cx.fill(); cx.fillStyle = '#22c55e'; cx.beginPath(); cx.moveTo(0, 180); for (let i = 0; i <= 320; i += 10) cx.lineTo(i, 130 - Math.sin(i * .02 + 1) * 20); cx.lineTo(320, 180); cx.fill();
      const x = (t * 70) % 380 - 30, y = 120 - Math.abs(Math.sin(t * 5)) * 40; cx.fillStyle = '#f97316'; cx.beginPath(); cx.arc(x, y, 16, 0, 7); cx.fill(); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(x + 6, y - 4, 5, 0, 7); cx.fill(); cx.fillStyle = '#111'; cx.beginPath(); cx.arc(x + 7, y - 4, 2.5, 0, 7); cx.fill(); }
    tvT.needsUpdate = true; }
  let tvAcc = 0;
  mergeStatic(sc);
  return { scene: sc, exposure: 1.0, bloom: { strength: .6, radius: .65, threshold: 1.0 }, grade: { vig: .45, tint: '#f2f0ff', sat: 1.15 },
    cams: { task: { pos: V(.15, 1.35, 2.1), tgt: V(-1.55, .85, -1.8), fov: 40, shift: .15 } },
    update(dt, t) { sam.update(dt, t); zoe.update(dt, t); tvAcc += dt; if (tvAcc > 1 / 20) { tvAcc = 0; drawTV(t); }
      const flick = .85 + .15 * Math.sin(t * 7) * Math.sin(t * 3.3); tvL.intensity = 14 * flick; tvL.color.setHSL(laugh > 0 ? (t * .25) % 1 : .56, .7, .65); tvGlow.material.color.copy(tvL.color);
      if (laugh > 0) laugh -= dt; [sam, zoe].forEach(k => k.lookAt(scr)); },
    talk() {},
    react() { laugh = 6; sam.act('laugh'); zoe.act('laugh'); setTimeout(() => { sam.act('clap'); zoe.act('cheer', { jumps: 0 }); }, 1300);
      const g = G(); if (g) pop.slice(0, 12).forEach((p, i) => g.to(p.position, { y: '+=.5', duration: .35, yoyo: true, repeat: 1, ease: 'power2.out', delay: .4 + i * .05 })); },
    wrong() { zoe.act('think'); }
  };
},

/* ---------- 6. kitchen: he doesn’t eat pizza ---------- */
pizza(world) {
  SEED = 61; const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .25; sc.background = new THREE.Color('#e0f2fe');
  roomShell(sc, { w: 9, d: 7, h: 3.2, wallMap: tileTex('#fef9c3', '#fefce8', 10, [8, 3]), floor: tileTex('#7c2d12', '#9a3412', 6, [6, 6]), holes: [[1.6, 1.85, 1.5, 1.2]], sideWall: '#fde68a' });
  windowFrame(sc, 1.6, 1.85, 1.5, 1.2, -3.57); backdrop(sc, 'day', [1.6, 1.8, -8], 12, 6, 1.7);
  sunLight(sc, '#fff1d6', 3.6, V(4, 6, -9), V(0, 0, -.5), 6);
  sc.add(new THREE.HemisphereLight('#ffffff', '#b45309', .55));
  // cabinets
  const cab = std('#5eead4', { roughness: .45 }), top = phy('#f5f5f4', { roughness: .25, clearcoat: .6 });
  for (let i = 0; i < 6; i++) { const x = -3.9 + i * .7; if (Math.abs(x - 1.6) < .8) continue; box(sc, .66, .85, .6, cab, [x, .43, -3.2], [0, 0, 0], .03); box(sc, .2, .03, .03, std('#e5e7eb', { metalness: 1, roughness: .2 }), [x, .75, -2.89]); box(sc, .66, .7, .38, cab, [x, 2.4, -3.3], [0, 0, 0], .03); }
  box(sc, 4.8, .06, .64, top, [-2.1, .88, -3.2]); box(sc, 1.6, .85, .6, cab, [1.6, .43, -3.2]); box(sc, 1.7, .06, .64, top, [1.6, .88, -3.2]);
  const fridge = box(sc, .9, 2.1, .75, phy('#e2e8f0', { metalness: .6, roughness: .25, clearcoat: .8 }), [3.7, 1.05, -3.1], [0, 0, 0], .06);
  box(sc, .04, .5, .04, std('#64748b', { metalness: 1 }), [3.3, 1.4, -2.7]);
  ['#ef4444', '#f59e0b', '#22c55e'].forEach((c, i) => add(sc, new THREE.SphereGeometry(.06, 16, 12), phy(c, { clearcoat: 1, roughness: .3 }), [-2.6 + i * .16, .97, -3.1]));
  plant(sc, [1.15, .9, -3.2], .7);
  // pendant lamp (spot light with shadows + visible cone)
  const pend = group(sc, [0, 0, -.6]); add(pend, new THREE.CylinderGeometry(.008, .008, 1.1), std('#111827'), [0, 2.65, 0]);
  add(pend, new THREE.ConeGeometry(.32, .3, 40, 1, true), phy('#0f766e', { side: THREE.DoubleSide, roughness: .3, metalness: .3 }), [0, 2.0, 0]);
  add(pend, new THREE.SphereGeometry(.07, 16, 12), emis('#fff1cc', 4), [0, 1.9, 0], [0, 0, 0], null, false);
  const sp = new THREE.SpotLight('#ffd9a0', 9, 6, .75, .6, 1.4); sp.position.set(0, 1.9, -.6); sp.target.position.set(0, 0, -.6); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0005; sc.add(sp, sp.target);
  const cone = shaft('#ffcf8a', .25, 1.1, 1.85, .07, 40); cone.position.set(0, 1.85 - .93, -.6); cone.rotation.x = Math.PI; sc.add(cone);
  // table + pizza
  box(sc, 1.8, .07, 1.0, std('#ffffff', { map: woodTex('#c08552', [1, 1]), roughness: .45 }), [0, .76, -.6], [0, 0, 0], .03);
  for (const s of [-1, 1]) for (const q of [-1, 1]) add(sc, new THREE.CylinderGeometry(.035, .03, .76, 10), std('#7c4a2a'), [s * .8, .38, -.6 + q * .4]);
  const pz = group(sc, [.25, .8, -.5]);
  add(pz, new THREE.CylinderGeometry(.36, .36, .03, 48), std('#b7794a', { roughness: .6 }), [0, 0, 0]);
  add(pz, new THREE.CylinderGeometry(.3, .3, .03, 48), std('#e7b067', { roughness: .7 }), [0, .03, 0]);
  add(pz, new THREE.TorusGeometry(.29, .03, 12, 48), std('#d9984f', { roughness: .7 }), [0, .045, 0], [Math.PI / 2, 0, 0]);
  add(pz, new THREE.CircleGeometry(.27, 48), phy('#fcd34d', { roughness: .35, clearcoat: .5 }), [0, .048, 0], [-Math.PI / 2, 0, 0]);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + srand(), r = .07 + srand() * .15; add(pz, new THREE.CylinderGeometry(.035, .035, .01, 20), phy('#b91c1c', { roughness: .3, clearcoat: .7 }), [Math.cos(a) * r, .055, Math.sin(a) * r]); }
  for (let i = 0; i < 5; i++) { const a = srand() * 6.28, r = srand() * .2; add(pz, new THREE.SphereGeometry(.025, 10, 8), std('#15803d', { roughness: .5 }), [Math.cos(a) * r, .056, Math.sin(a) * r], [0, a, 0], [1.4, .2, .8]); }
  const slice = group(pz, [.12, .07, .08], [0, -.6, 0]);
  add(slice, new THREE.CylinderGeometry(.27, .27, .03, 24, 1, false, 0, .7), std('#e7b067'), [0, 0, 0]); add(slice, new THREE.CylinderGeometry(.27, .27, .012, 24, 1, false, 0, .7), phy('#fcd34d', { clearcoat: .5, roughness: .35 }), [0, .02, 0]);
  const plate = group(sc, [-.45, .8, -.45]); add(plate, new THREE.CylinderGeometry(.18, .14, .03, 40), phy('#ffffff', { clearcoat: 1, roughness: .15 }), [0, .015, 0]);
  const apple = makeApple(.06); apple.position.set(0, .09, 0); plate.add(apple);
  const max = kid(sc, 'max', [-.2, 0, -1.45], .1); max.lookAt(pz);
  mergeStatic(sc);
  return { scene: sc, exposure: .85, bloom: { strength: .4, radius: .55, threshold: 1.3 }, grade: { vig: .34, tint: '#fff6ea', sat: 1.12 },
    cams: { task: { pos: V(.9, 1.38, 1.5), tgt: V(-.2, 1.05, -1.0), fov: 40, shift: .17 } },
    update(dt, t) { max.update(dt, t); if (!this.taken) slice.position.y = .07 + Math.max(0, Math.sin(t * 1.4)) * .06; },
    talk() {},
    react() { const g = G(); max.act('refuse'); setTimeout(() => { max.lookAt(apple); }, 1300);
      setTimeout(() => { max.attach(apple, 'R', [0, -.09, .05]); max.setPose('holdR', .4); max.lookAt(null); max.expr('big'); }, 1900);
      setTimeout(() => { max.act('eat', { times: 2 }); }, 2500); setTimeout(() => { max.expr('happy'); }, 4500); this.taken = true; },
    wrong() { max.act('think'); }
  };
},

/* ---------- 7. bedroom at night ---------- */
bed(world) {
  SEED = 71; const sc = new THREE.Scene(); sc.environment = world.roomEnv; sc.environmentIntensity = .04; sc.background = new THREE.Color('#05071a');
  roomShell(sc, { w: 8, d: 6, h: 3.2, wallMap: wallTex('#283069', 'stars', [6, 2]), floor: woodTex('#5a4031', [3, 3]), holes: [[1.9, 1.85, 1.5, 1.4]], sideWall: '#232a5e' });
  windowFrame(sc, 1.9, 1.85, 1.5, 1.4, -3.07, '#c7d2fe'); backdrop(sc, 'night', [2, 1.8, -7], 12, 6, 1.5);
  curtain(sc, .7, 2.2, '#6366f1', [.85, 1.9, -2.86]); curtain(sc, .7, 2.2, '#6366f1', [2.95, 1.9, -2.86]);
  const moonL = sunLight(sc, '#9db4ff', 3.2, V(5, 5.5, -9), V(-1, .4, -1), 5);
  sc.add(new THREE.HemisphereLight('#4b5cc0', '#1a120d', .7));
  const mbeam = shaft('#a5b8ff', .85, 1.4, 5.5, .12, 4); aim(mbeam, V(1.9, 1.85, -3.1), V(-.6, .6, .1)); mbeam.rotation.y += Math.PI / 4; sc.add(mbeam);
  // glow-in-the-dark stars on the walls
  const starShape = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? .04 : .1; i ? starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const stars = []; for (let i = 0; i < 16; i++) { const m = add(sc, new THREE.ShapeGeometry(starShape), new THREE.MeshStandardMaterial({ color: '#d9f99d', emissive: '#bef264', emissiveIntensity: 2.5 }), [-3.5 + srand() * 4.5, 2.2 + srand() * .9, -2.98], [0, 0, srand() * 3], null, false); m.scale.setScalar(.6 + srand() * .8); stars.push(m); }
  // bed
  const wood = std('#6d4c41', { roughness: .55 }), bed = group(sc, [-1.0, 0, -2.0]);
  box(bed, 2.5, .3, 1.35, wood, [0, .22, 0], [0, 0, 0], .05); box(bed, .12, 1.15, 1.4, wood, [-1.26, .58, 0], [0, 0, 0], .05); box(bed, .1, .62, 1.4, wood, [1.26, .32, 0], [0, 0, 0], .05);
  box(bed, 2.35, .22, 1.25, phy('#e0e7ff', { roughness: .9 }), [0, .48, 0], [0, 0, 0], .08);
  box(bed, .5, .16, .8, phy('#ffffff', { roughness: .9, sheen: .8 }), [-.92, .66, 0], [0, 0, .12], .08);
  const kate = createCharacter(CAST.kate()); kate.root.rotation.set(0, 0, Math.PI / 2); kate.root.position.set(.28, .8, -.05); kate.setPose('lie'); kate.sleep(true); bed.add(kate.root);
  kate.state.lockNeck = true; kate.bones.neck.rotation.set(0, .15, -.12);
  const blanketT = tex(256, 256, (x) => { x.fillStyle = '#f472b6'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#fbcfe8'; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { x.beginPath(); x.arc(i * 44 + 20 + (j % 2) * 22, j * 44 + 20, 9, 0, 7); x.fill(); } }, [3, 2]);
  const blanket = box(bed, 1.8, .36, 1.32, phy('#ffffff', { map: blanketT, roughness: .9, sheen: 1, sheenColor: new THREE.Color('#ffd1e8') }), [.35, .88, 0], [0, 0, 0], .16);
  // teddy
  const ted = group(bed, [.95, .95, .3], [0, -.6, 0]), fur = phy('#b45309', { roughness: .95, sheen: 1, sheenColor: new THREE.Color('#fcd34d') });
  add(ted, new THREE.SphereGeometry(.13, 20, 16), fur, [0, 0, 0], [1, 1.1, .9]); add(ted, new THREE.SphereGeometry(.1, 20, 16), fur, [0, .19, 0]);
  for (const s of [-1, 1]) { add(ted, new THREE.SphereGeometry(.04, 12, 8), fur, [s * .07, .28, 0]); add(ted, new THREE.SphereGeometry(.012, 8, 6), std('#111'), [s * .035, .21, .088]); }
  add(ted, new THREE.SphereGeometry(.035, 12, 8), phy('#fde68a'), [0, .17, .09]);
  // nightstand + night light
  const ns = group(sc, [-2.75, 0, -2.4]); box(ns, .55, .55, .45, wood, [0, .275, 0], [0, 0, 0], .04);
  const nl = group(ns, [0, .55, 0]); add(nl, new THREE.CylinderGeometry(.05, .07, .1, 16), std('#e0e7ff'), [0, .05, 0]);
  const shadeM = new THREE.MeshStandardMaterial({ color: '#ffd59a', emissive: '#ffb35c', emissiveIntensity: 3 }); add(nl, new THREE.SphereGeometry(.14, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), shadeM, [0, .1, 0], [0, 0, 0], null, false);
  const nlL = new THREE.PointLight('#ffb35c', 6, 5, 1.4); nlL.position.set(-2.75, .85, -2.2); sc.add(nlL);
  const clock = wallClock(sc, [-.3, 1.95, -2.95], 9, 0, .28, 0, .35);
  const face = new THREE.PointLight('#c4b5fd', 2.2, 3.2, 1.5); face.position.set(-1.2, 1.4, -.9); sc.add(face);
  // rug, slippers, books
  add(sc, new THREE.CircleGeometry(1, 48), std('#a78bfa', { roughness: 1 }), [-.6, .01, -.3], [-Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) add(sc, new THREE.CapsuleGeometry(.06, .14, 6, 12), phy('#f9a8d4', { sheen: 1, roughness: .9 }), [-.2 + s * .1, .05, -.9], [Math.PI / 2, 0, .2]);
  bookshelf(sc, [-1.0, 2.05, -2.88], 1.1); box(sc, 1.2, .04, .3, wood, [-1.0, 2.03, -2.88]);
  const zt = tex(128, 128, (x) => { x.fillStyle = '#e0e7ff'; x.font = 'bold 110px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('z', 64, 64); });
  const zz = []; for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zt, transparent: true, depthWrite: false })); sc.add(s); zz.push({ s, o: i / 3 }); }
  let calm = 0;
  mergeStatic(sc);
  return { scene: sc, exposure: 1.35, bloom: { strength: .6, radius: .65, threshold: .9 }, grade: { vig: .45, tint: '#eef0ff', sat: 1.1 },
    cams: { task: { pos: V(-.5, 1.7, .75), tgt: V(-1.6, .85, -2.0), fov: 40, shift: .16 } },
    update(dt, t) { kate.update(dt, t);
      blanket.scale.y = 1 + .04 * Math.sin(t * 1.6); stars.forEach((s, i) => s.material.emissiveIntensity = 2 + .8 * Math.sin(t * 1.5 + i));
      zz.forEach(q => { const f = (t * .25 + q.o) % 1; q.s.position.set(-1.75 + f * .5 + Math.sin(t + q.o * 6) * .08, 1.0 + f * 1.1, -1.85); q.s.material.opacity = Math.sin(f * Math.PI) * (calm > 0 ? 1 : .75); q.s.scale.setScalar(.12 + f * (calm > 0 ? .4 : .22)); });
      if (calm > 0) calm -= dt; clock.userData.face.emissiveIntensity = calm > 0 ? .9 + .5 * Math.sin(t * 6) : .35; },
    talk() {},
    react() { calm = 6; kate.expr('happy'); const g = G(); if (g) { g.to(kate.root.rotation, { x: .1, duration: 1.2, yoyo: true, repeat: 1, ease: 'sine.inOut' }); g.to(nlL, { intensity: 6, duration: 1, yoyo: true, repeat: 1 }); } },
    wrong() {}
  };
},

/* ---------- 8. sunny tennis court ---------- */
tennis(world) {
  SEED = 81; const sc = new THREE.Scene(); sc.fog = new THREE.Fog('#d7ecff', 30, 140);
  const sun = addSky(world, sc, 48, 140, { turbidity: 3, rayleigh: 1.2, env: .6 });
  sunLight(sc, '#fff4dc', 3.4, sun.clone().multiplyScalar(40), V(0, 0, -2), 9);
  sc.add(new THREE.HemisphereLight('#cfe8ff', '#3f6b45', .85));
  add(sc, new THREE.PlaneGeometry(300, 300), std('#ffffff', { map: grassTex([60, 60]), roughness: .95 }), [0, -.01, 0], [-Math.PI / 2, 0, 0]);
  const courtT = tex(1024, 1024, (x, w, h) => { x.fillStyle = '#2f8a57'; x.fillRect(0, 0, w, h); x.fillStyle = '#2563eb'; x.fillRect(150, 80, w - 300, h - 160);
    x.strokeStyle = '#ffffff'; x.lineWidth = 8; x.strokeRect(150, 80, w - 300, h - 160); x.strokeRect(220, 80, w - 440, h - 160); x.beginPath(); x.moveTo(220, h / 2 - 220); x.lineTo(w - 220, h / 2 - 220); x.moveTo(220, h / 2 + 220); x.lineTo(w - 220, h / 2 + 220); x.moveTo(w / 2, h / 2 - 220); x.lineTo(w / 2, h / 2 + 220); x.stroke(); });
  add(sc, new THREE.PlaneGeometry(14, 26), std('#ffffff', { map: courtT, roughness: .7 }), [0, .005, -5], [-Math.PI / 2, 0, 0]);
  // net
  for (const s of [-1, 1]) add(sc, new THREE.CylinderGeometry(.05, .05, 1.07, 12), std('#1f2937', { metalness: .6 }), [s * 5.6, .53, -5]);
  const netT = tex(256, 64, (x) => { x.strokeStyle = '#111827'; x.lineWidth = 2; for (let i = 0; i <= 256; i += 8) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.stroke(); } for (let i = 0; i <= 64; i += 8) { x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); } }, [12, 2]);
  add(sc, new THREE.PlaneGeometry(11.2, .92), new THREE.MeshStandardMaterial({ map: netT, transparent: true, alphaTest: .3, side: THREE.DoubleSide }), [0, .46, -5]);
  box(sc, 11.2, .07, .03, std('#ffffff'), [0, .93, -5], [0, 0, 0], .01);
  // fence + windscreen + trees + bench + umbrella
  add(sc, new THREE.PlaneGeometry(30, 3.2), std('#14532d', { roughness: .9 }), [0, 1.6, -18]);
  for (let x = -14; x <= 14; x += 3) add(sc, new THREE.CylinderGeometry(.05, .05, 3.3, 8), std('#6b7280', { metalness: .6 }), [x, 1.65, -17.9]);
  const leaf = [std('#3f8f3a', { roughness: .9 }), std('#56a447', { roughness: .9 })];
  for (let i = 0; i < 14; i++) { const g = group(sc, [-20 + i * 3 + srand(), 0, -21 - srand() * 4]); add(g, new THREE.CylinderGeometry(.15, .22, 2.6, 8), std('#6b4a2f'), [0, 1.3, 0]);
    for (let k = 0; k < 4; k++) add(g, new THREE.IcosahedronGeometry(1 + srand() * .6, 1), leaf[k % 2], [(srand() - .5) * 1.2, 3.1 + srand(), (srand() - .5) * 1.2]); }
  const bench = group(sc, [-3.4, 0, -.6], [0, .5, 0]); box(bench, 1.8, .06, .45, std('#ffffff', { map: woodTex('#a16207', [1, 1]) }), [0, .45, 0], [0, 0, 0], .02); for (const s of [-1, 1]) box(bench, .06, .45, .4, std('#374151', { metalness: .6 }), [s * .8, .22, 0]);
  box(bench, .45, .3, .25, phy('#7c3aed', { roughness: .5, clearcoat: .3 }), [-.45, .63, 0], [0, .3, 0], .08);
  for (let i = 0; i < 2; i++) add(bench, new THREE.CylinderGeometry(.04, .04, .22, 16), phy(i ? '#38bdf8' : '#f472b6', { clearcoat: 1, roughness: .2 }), [.3 + i * .12, .59, .05]);
  const um = group(sc, [-4.6, 0, -2.3]); add(um, new THREE.CylinderGeometry(.03, .03, 2.4, 8), std('#e5e7eb'), [0, 1.2, 0]);
  add(um, new THREE.ConeGeometry(1.3, .5, 12, 1, true), phy('#ffffff', { side: THREE.DoubleSide, map: tex(512, 64, (x) => { for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#ef4444' : '#ffffff'; x.fillRect(i * 512 / 12, 0, 512 / 12, 64); } }), roughness: .6 }), [0, 2.35, 0]);
  const basket = group(sc, [1.6, 0, -1.6]); add(basket, new THREE.CylinderGeometry(.22, .2, .4, 16, 1, true), std('#9ca3af', { metalness: .8, wireframe: true }), [0, .5, 0]);
  for (let i = 0; i < 18; i++) add(basket, new THREE.SphereGeometry(.035, 12, 10), phy('#d9f99d', { sheen: 1, sheenColor: new THREE.Color('#fef08a'), roughness: .9 }), [(srand() - .5) * .3, .38 + srand() * .22, (srand() - .5) * .3]);
  add(basket, new THREE.CylinderGeometry(.015, .015, .7, 6), std('#6b7280'), [0, .35, 0]);
  const ema = kid(sc, 'ema', [.2, 0, -.1], -.35, 'racket'); ema.attach(makeRacket(), 'R', [0, -.08, .02], [.2, 0, -.3]);
  const mia = kid(sc, 'mia', [-3.25, .45 - .52 + .13, -.75], .5, 'sitHands'); mia.lookAt(ema.head);
  const tball = add(sc, new THREE.SphereGeometry(.036, 16, 12), phy('#d9f99d', { sheen: 1, sheenColor: new THREE.Color('#fef08a'), roughness: .9, emissive: '#a3e635', emissiveIntensity: .15 }), [0, 1, 0]);
  const trail = []; for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#ecfccb', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(.12 - i * .008); sc.add(s); trail.push(s); }
  const hist = []; let rally = 0;
  mergeStatic(sc);
  return { scene: sc, exposure: .72, bloom: { strength: .3, radius: .5, threshold: 2.2 }, grade: { vig: .28, tint: '#fffbf2' },
    cams: { task: { pos: V(2.1, 1.45, 3.2), tgt: V(-.3, 1.0, -1.2), fov: 38, shift: .17 } },
    update(dt, t) { ema.update(dt, t); mia.update(dt, t);
      if (rally > 0) { rally -= dt; const f = 1 - rally / 2.2; const p0 = V(-.1, 1.0, .1), p1 = V(-1.2, 3.2, -5), p2 = V(-2.2, .05, -11);
        const a = p0.clone().lerp(p1, f), b = p1.clone().lerp(p2, f); tball.position.copy(a.lerp(b, f)); }
      else { tball.position.set(.42, 1.0 + Math.abs(Math.sin(t * 2.6)) * .5, .2); }
      hist.unshift(tball.position.clone()); if (hist.length > 10) hist.pop(); trail.forEach((s, i) => { if (hist[i]) s.position.copy(hist[i]); s.material.opacity = rally > 0 ? .5 * (1 - i / 10) : 0; }); },
    talk(w, s) { if (w === 'B') ema.say(s); else mia.say(s); },
    react() { ema.act('swing'); setTimeout(() => { rally = 2.2; }, 520); setTimeout(() => { ema.act('cheer'); mia.act('clap'); }, 1500); },
    wrong() { ema.act('think'); }
  };
},

/* ---------- 9. theatre stage (rule + finale) ---------- */
stage(world) {
  SEED = 91; const sc = new THREE.Scene(); sc.background = new THREE.Color('#07050d'); sc.fog = new THREE.Fog('#07050d', 10, 26); sc.environment = world.roomEnv; sc.environmentIntensity = .06;
  add(sc, new THREE.PlaneGeometry(16, 8), std('#ffffff', { map: woodTex('#8a5a3b', [4, 2]), roughness: .45 }), [0, 0, -1], [-Math.PI / 2, 0, 0]);
  box(sc, 16, .6, .3, std('#2a0f12'), [0, -.3, 3.05], [0, 0, 0], .05);
  add(sc, new THREE.PlaneGeometry(40, 30), std('#05040a'), [0, -.6, 10], [-Math.PI / 2, 0, 0]);
  // velvet curtains with folds
  const vel = (c) => phy(c, { roughness: .85, sheen: 1, sheenRoughness: .4, sheenColor: new THREE.Color('#ff6a7a'), side: THREE.DoubleSide });
  function drape(w, h, folds, amp) { const g = new THREE.PlaneGeometry(w, h, folds * 8, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / w * Math.PI * 2 * folds) * amp); g.computeVertexNormals(); return g; }
  add(sc, drape(16, 6.5, 18, .14), vel('#8b1024'), [0, 3.25, -4.5]);
  for (const s of [-1, 1]) add(sc, drape(3, 6.5, 5, .18), vel('#a3122c'), [s * 6.6, 3.25, 1.6]);
  add(sc, drape(16, 1.1, 22, .1), vel('#a3122c'), [0, 5.9, 2.2]);
  const goldM = new THREE.MeshStandardMaterial({ color: '#f5c04f', metalness: 1, roughness: .3 });
  add(sc, new THREE.BoxGeometry(16, .1, .1), goldM, [0, 5.35, 2.25]);
  for (let i = 0; i < 40; i++) add(sc, new THREE.CylinderGeometry(.012, .012, .2, 6), goldM, [-7.8 + i * .4, 5.25, 2.27]);
  const bulbs = []; for (let i = 0; i < 18; i++) bulbs.push(add(sc, new THREE.SphereGeometry(.045, 12, 8), emis('#ffd58a', 2), [-6.8 + i * .8, .05, 2.9], [0, 0, 0], null, false));
  sc.add(new THREE.HemisphereLight('#4b3a6b', '#1a0f0f', .35));
  const front = new THREE.DirectionalLight('#ffe8d0', .9); front.position.set(0, 4, 10); sc.add(front);
  // spotlights with visible beams
  const spots = [['#4f8cff', -2.4], ['#ffffff', 0], ['#ff9a3c', 2.4]].map(([c, x], i) => {
    const s = new THREE.SpotLight(c, i === 1 ? 14 : 38, 14, .32, .5, 1.2); s.position.set(x * 1.3, 6.5, 3.2); s.target.position.set(x, 0, -.6);
    if (i !== 1) { s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -.0004; } sc.add(s, s.target);
    const b = shaft(c, .08, 2.0, 7.2, i === 1 ? .1 : .2, 40); sc.add(b); return { s, b, x, base: s.intensity, color: new THREE.Color(c) };
  });
  const aimBeam = q => { aim(q.b, q.s.position, q.s.target.position.clone()); q.b.scale.y = q.s.position.distanceTo(q.s.target.position) / 7.2; };
  spots.forEach(aimBeam);
  // performers
  const L = ['mia', 'leo', 'sam', 'zoe'].map((k, i) => kid(sc, k, [-3.6 + i * .75, 0, -.6 - (i % 2) * .4], .15));
  const Rk = ['tom', 'anna'].map((k, i) => kid(sc, k, [1.7 + i * .8, 0, -.6 - (i % 2) * .4], -.15));
  const bot = createRobot(); bot.root.position.set(3.4, 0, -.7); bot.root.rotation.y = -.3; sc.add(bot.root);
  const extra = ['max', 'kate', 'ema'].map((k, i) => { const c = kid(sc, k, [-1.2 + i * 1.2, 0, -1.6], 0); c.root.visible = false; return c; });
  const everyone = [...L, ...Rk, ...extra];
  // 3D confetti
  const N = LOW ? 140 : 260, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(.06, .1), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .5, metalness: .3 }), N);
  const cd = []; const dummy = new THREE.Object3D(), cols = ['#f43f5e', '#facc15', '#22c55e', '#3b82f6', '#a855f7', '#fb923c', '#ffffff'];
  for (let i = 0; i < N; i++) { cd.push({ p: V(rand(-6, 6), rand(6, 14), rand(-3, 2.5)), v: rand(.6, 1.3), r: V(rand(0, 6), rand(0, 6), rand(0, 6)), w: rand(1, 4) }); conf.setColorAt(i, new THREE.Color(cols[i % 7])); }
  conf.visible = false; sc.add(conf);
  let mode = 'rule';
  mergeStatic(sc);
  return { scene: sc, exposure: 1.1, bloom: { strength: .55, radius: .6, threshold: 1.0 }, grade: { vig: .5, tint: '#fff4f0', sat: 1.12 },
    cams: { rule: { pos: V(0, 1.6, 7.0), tgt: V(0, 1.0, -.6), fov: 40, shift: 0 }, final: { pos: V(0, 2.0, 11.2), tgt: V(-1.5, 1.1, -1), fov: 40, shift: .1 } },
    mode(m) { mode = m; const fin = m === 'final'; extra.forEach(e => e.root.visible = fin); conf.visible = fin;
      if (fin) { [...L, ...Rk, ...extra].forEach((c, i) => { c.root.position.set(-2.75 + i * .6, 0, -.7 - (i % 2) * .45); c.root.rotation.y = 0; }); bot.root.position.set(2.75, 0, -1.3);
        cd.forEach(c => c.p.y = rand(5, 14)); everyone.forEach((c, i) => setTimeout(() => c.act('cheer'), 600 + i * 180)); setTimeout(() => bot.act('cheer'), 1200); }
      else { L.forEach((c, i) => c.root.position.set(-3.6 + i * .75, 0, -.6 - (i % 2) * .4)); Rk.forEach((c, i) => c.root.position.set(1.7 + i * .8, 0, -.6 - (i % 2) * .4)); bot.root.position.set(3.4, 0, -.7); } },
    update(dt, t) { everyone.forEach(c => c.root.visible && c.update(dt, t)); bot.update(dt, t);
      bulbs.forEach((b, i) => b.material.emissiveIntensity = 1.5 + 1.5 * Math.max(0, Math.sin(t * 4 - i * .6)));
      if (mode === 'final') { spots.forEach((q, i) => { q.s.target.position.x = q.x + Math.sin(t * .8 + i * 2) * 1.8; q.s.color.setHSL((t * .1 + i * .33) % 1, .8, .6); q.b.material.uniforms.uColor.value.copy(q.s.color); aimBeam(q); });
        for (let i = 0; i < N; i++) { const c = cd[i]; c.p.y -= c.v * dt; c.p.x += Math.sin(t * c.w + i) * dt * .3; if (c.p.y < 0) c.p.y = rand(7, 10); dummy.position.copy(c.p); dummy.rotation.set(c.r.x + t * c.w, c.r.y + t, c.r.z); dummy.updateMatrix(); conf.setMatrixAt(i, dummy.matrix); }
        conf.instanceMatrix.needsUpdate = true;
        if (Math.random() < dt * .6) everyone[(Math.random() * everyone.length) | 0].act(Math.random() > .5 ? 'cheer' : 'wave'); }
      else spots.forEach(q => { q.s.target.position.x = q.x + Math.sin(t * .5 + q.x) * .3; aimBeam(q); }); },
    sorted(fam) { const grp = fam === 'do' ? L : Rk; const c = grp[(Math.random() * grp.length) | 0]; c.act('jump'); c.say(.6);
      if (fam === 'does' && Math.random() > .5) bot.act('cheer');
      const q = spots[fam === 'do' ? 0 : 2]; const g = G(); g && g.fromTo(q.s, { intensity: q.base * 2.2 }, { intensity: q.base, duration: .9 }); },
    allSorted() { [...L, ...Rk].forEach((c, i) => setTimeout(() => c.act('wave', { side: i % 2 ? 'L' : 'R' }), i * 120)); bot.act('wave'); },
    talk() {}, react() {}, wrong() {}
  };
}
};

/* shared building blocks, reused by other decks (match-scenes.js) */
export const H = { V, G, rand, srand: () => srand(), setSeed: v => { SEED = v; }, tex, shade, woodTex, tileTex, wallTex, stoneTex, grassTex, GLOW, clockTex, skyBackdrop, posterTex, textTex,
  std, phy, emis, add, RB, box, group, shaft, aim, dust, sunLight, addSky, kid, windowFrame, curtain, roomShell, backdrop, bookshelf, plant, lamp, wallClock };
