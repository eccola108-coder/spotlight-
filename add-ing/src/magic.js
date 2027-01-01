// Sparks, paint drops, splinters, smoke, rings and streams of light. Everything is pooled: four instanced meshes, no garbage.
// World units are stage pixels, y upwards (the same space as the letters).
import * as THREE from 'three';
const MAX = { star: 240, ball: 240, chip: 110, soft: 260 };
export const rnd = (a, b) => a + Math.random() * (b - a);
const any = a => a[Math.random() * a.length | 0];
export const GOLD = ['#ffc93c', '#ffb01f', '#fff3c9', '#ffffff'];
export const PAINT = ['#f0a01e', '#1f8f83', '#e2466f', '#35508f', '#d93a2b', '#ffffff'];

function starGeometry() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? .48 : 1, a = Math.PI / 2 + i * Math.PI / 5; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const g = new THREE.ExtrudeGeometry(s, { depth: .22, bevelEnabled: true, bevelThickness: .14, bevelSize: .12, bevelSegments: 2, curveSegments: 2 });
  return g.translate(0, 0, -.11);
}
// glows and rings: one quad, drawn by a tiny shader
const SOFT = {
  vertexShader: 'attribute vec4 aCol; attribute float aRing; varying vec4 vC; varying float vR; varying vec2 vU; void main(){ vC=aCol; vR=aRing; vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',
  fragmentShader: 'varying vec4 vC; varying float vR; varying vec2 vU; void main(){ float d=length(vU), g=pow(max(0.,1.-d),1.7), r=smoothstep(1.-vR,1.-vR*.35,d)*(1.-smoothstep(.93,1.,d)); float a=vC.a*(vR>0.?r:g); if(a<.004) discard; gl_FragColor=vec4(vC.rgb,a); }',
};

export class Magic {
  constructor(scene) {
    this.p = []; this.scene = scene; this.floor = -1e4;
    const solid = () => new THREE.MeshStandardMaterial({ roughness: .34 });
    const geo = { star: starGeometry(), ball: new THREE.IcosahedronGeometry(1, 2), chip: new THREE.BoxGeometry(1.5, 1.5, 1.1), soft: new THREE.PlaneGeometry(2, 2) };
    this.m = {};
    for (const k in MAX) {
      const mat = k === 'soft' ? new THREE.ShaderMaterial({ ...SOFT, transparent: true, depthWrite: false }) : solid();
      const m = this.m[k] = new THREE.InstancedMesh(geo[k], mat, MAX[k]);
      m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (k === 'soft') {
        geo.soft.setAttribute('aCol', this.col = new THREE.InstancedBufferAttribute(new Float32Array(MAX.soft * 4), 4).setUsage(THREE.DynamicDrawUsage));
        geo.soft.setAttribute('aRing', this.ring_ = new THREE.InstancedBufferAttribute(new Float32Array(MAX.soft), 1).setUsage(THREE.DynamicDrawUsage));
        m.renderOrder = 5;
      } else { m.setColorAt(0, new THREE.Color('#fff')); m.castShadow = k === 'chip'; }
      m.count = 0; scene.add(m);
    }
    this.lamp = new THREE.PointLight('#fff0cf', 0, 0, 0); scene.add(this.lamp);
    this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.M = new THREE.Matrix4(); this.P = new THREE.Vector3(); this.Z = new THREE.Vector3(); this.C = {};
  }
  rgb(c) { if (!this.C[c]) { const k = new THREE.Color(c); this.C[c] = { c: k, s: [1, 3, 5].map(i => parseInt(c.length < 5 ? c[(i + 1) / 2].repeat(2) : c.slice(i, i + 2), 16) / 255) }; } return this.C[c]; }
  add(o) { if (this.p.length < 620) this.p.push({ t: 0, x: 0, y: 0, z: 40, vx: 0, vy: 0, vz: 0, s: 8, life: .8, g: 0, drag: 0, rx: rnd(0, 6), ry: rnd(0, 6), rz: rnd(0, 6), w: rnd(-7, 7), col: '#ffffff', ...o }); }
  clear() { this.p = []; this.lamp.intensity = 0; for (const k in this.m) this.m[k].count = 0; }

  // — the vocabulary —
  burst(x, y, { n = 24, kinds = ['star', 'ball'], cols = GOLD, v = [180, 620], up = 160, g = 1100, life = [.7, 1.25], s = [5, 12], z = 50, half = false } = {}) {
    for (let i = 0; i < n; i++) {
      const a = half ? rnd(.15, Math.PI - .15) : rnd(0, Math.PI * 2), q = rnd(...v);
      this.add({ k: any(kinds), x, y, z: z + rnd(-20, 30), vx: Math.cos(a) * q, vy: Math.sin(a) * q + up, vz: rnd(-120, 260), s: rnd(...s), life: rnd(...life), g, drag: 1.1, col: any(cols), bounce: true });
    }
  }
  glow(x, y, size, col = '#fff6d8', life = .5, a = .9, grow = .6, z = -60) { this.add({ k: 'soft', x, y, z, s: size, life, a, grow, col, rz: 0 }); }
  ring(x, y, size, col = '#ffffff', life = .6, thick = .22, flat = false) { this.add({ k: 'soft', x, y: flat ? this.floor + 3 : y, z: flat ? 0 : -45, s: size, life, a: .95, grow: 9, col, thick, flat, rz: 0 }); }
  flash(x, y, power = 5, z = 230) { this.lamp.position.set(x, y, z); this.lamp.intensity = Math.max(this.lamp.intensity, power); }
  smoke(x, y, n = 8, size = 46) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.3), q = rnd(40, 190); this.add({ k: 'soft', x, y, z: rnd(20, 90), vx: Math.cos(a) * q, vy: Math.sin(a) * q + 50, drag: 3, s: size * rnd(.7, 1.2), life: rnd(.6, 1), a: .75, grow: 1.1, col: '#ffffff', rz: 0 }); } }
  implode(x, y, n = 18, cols = GOLD, R = 190, d = .26) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.3), r = rnd(.6, 1) * R; this.fly({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r }, { x, y }, { dur: d * rnd(.7, 1), bend: 50, col: any(cols), s: rnd(4, 9) }); } }
  // a spark that flies from a to b along a bent path and tells when it is there
  fly(a, b, { dur = .5, bend = 160, col = any(GOLD), s = rnd(5, 11), k = any(['star', 'star', 'ball']), wait = 0, hit } = {}) {
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, o = rnd(-bend, bend);
    this.add({ k, s, col, life: dur, wait, hit, trail: k !== 'soft', x: a.x, y: a.y, path: { a, b, c: { x: mx - dy / L * o, y: my + dx / L * o + bend * .5 } } });
  }
  stream(a, targets, { n = 26, spread = .22, dur = [.36, .55], cols = GOLD, bend = 170, from = 60, hit } = {}) {
    for (let i = 0; i < n; i++) { const b = targets[i % targets.length]; this.fly({ x: a.x + rnd(-from, from), y: a.y + rnd(-12, 12) }, { x: b.x + rnd(-16, 16), y: b.y + rnd(-24, 24) }, { dur: rnd(...dur), bend, col: any(cols), wait: rnd(0, spread), hit: hit && (() => hit(i % targets.length)) }); }
  }
  // sparks that circle round the word
  vortex(x, y, rx, ry, n = 34, cols = GOLD, life = .85) { for (let i = 0; i < n; i++) { const a0 = rnd(0, 6.3), h = rnd(-1, 1), q = rnd(.75, 1.12); this.add({ k: any(['star', 'ball', 'star']), s: rnd(5, 11), col: any(cols), life: life * rnd(.75, 1), wait: rnd(0, .12), trail: true, orbit: (u, o) => { const a = a0 + u * 7.5; o.x = x + Math.cos(a) * rx * q * (1 - u * .35); o.y = y + h * ry + Math.sin(a) * ry * .35 + u * 40; o.z = Math.sin(a) * 150; } }); } }
  // a gust of wind across the word
  wind(x0, x1, y, h, n = 18) { for (let i = 0; i < n; i++) this.add({ k: 'soft', x: x0 - rnd(120, 320), y: y + rnd(-h, h), z: rnd(30, 120), vx: rnd(1300, 2100), vy: rnd(-30, 60), s: rnd(3, 5), sx: rnd(18, 34), life: rnd(.42, .7), wait: rnd(0, .25), a: .95, grow: 0, col: '#ffffff', rz: 0 }); }

  update(dt) {
    const n = { star: 0, ball: 0, chip: 0, soft: 0 }, L = this.p, { P, Z, q, e, M } = this;
    let w = 0;
    for (let i = 0; i < L.length; i++) {
      const o = L[i];
      if (o.wait > 0) { o.wait -= dt; L[w++] = o; continue; }
      o.t += dt;
      const u = o.t / o.life;
      if (u >= 1) { o.hit?.(); continue; }
      L[w++] = o;
      if (o.path) { const { a, b, c } = o.path, v = u * u * (2.2 - 1.2 * u), m = 1 - v; o.x = m * m * a.x + 2 * m * v * c.x + v * v * b.x; o.y = m * m * a.y + 2 * m * v * c.y + v * v * b.y; }
      else if (o.orbit) o.orbit(u, o);
      else {
        const k = Math.exp(-o.drag * dt); o.vx *= k; o.vz *= k; if (o.drag > 2) o.vy *= k;
        o.vy -= o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
        if (o.bounce && o.y < this.floor + o.s && o.vy < 0) { o.y = this.floor + o.s; o.vy *= -.42; o.vx *= .72; o.w *= .6; }
      }
      if (n[o.k] >= MAX[o.k]) continue;
      const j = n[o.k]++, m = this.m[o.k], c = this.rgb(o.col);
      if (o.k === 'soft') {
        const g = o.s * (1 + (o.thick ? (1 - Math.pow(1 - u, 2.6)) * o.grow : u * o.grow)) / (o.thick ? 1 + o.grow : 1);
        this.soft(j, o.x, o.y, o.z, o.sx ? g * o.sx : g, g, c.s, o.a * (o.thick ? 1 - u * u : Math.min(1, u * 8 + .25) * (1 - u) * (o.sx ? 1.6 : 1)), o.thick || 0, o.flat);
      } else {
        o.rx += o.w * dt; o.ry += o.w * .8 * dt; o.rz += o.w * .6 * dt;
        const s = o.s * Math.min(1, u * 9 + .2) * Math.min(1, (1 - u) * (o.path ? 6 : 3.2));
        M.compose(P.set(o.x, o.y, o.z), q.setFromEuler(e.set(o.k === 'star' ? Math.sin(o.rx) * .6 : o.rx, o.k === 'star' ? Math.sin(o.ry) * .7 : o.ry, o.rz)), Z.set(s, s, s));
        m.setMatrixAt(j, M); m.setColorAt(j, c.c);
        if (o.trail && n.soft < MAX.soft) this.soft(n.soft++, o.x, o.y, o.z - 4, o.s * 2.7, o.s * 2.7, this.rgb('#fff0b8').s, .55 * Math.min(1, (1 - u) * 4), 0, false);
      }
    }
    L.length = w;
    for (const k in this.m) { const m = this.m[k]; m.count = n[k]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    this.col.needsUpdate = this.ring_.needsUpdate = true;
    this.lamp.intensity *= Math.exp(-dt * 7); if (this.lamp.intensity < .03) this.lamp.intensity = 0;
    return w > 0 || this.lamp.intensity > 0;
  }
  soft(j, x, y, z, sx, sy, c, a, ring, flat) {
    this.M.compose(this.P.set(x, y, z), this.q.setFromEuler(this.e.set(flat ? -Math.PI / 2 : 0, 0, 0)), this.Z.set(sx, sy, 1));
    this.m.soft.setMatrixAt(j, this.M); this.col.setXYZW(j, c[0], c[1], c[2], a); this.ring_.setX(j, ring);
  }
}
