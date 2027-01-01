// The word as real letters: extruded, glossy, with a shadow on the floor. World units = stage pixels, y upwards.
import * as THREE from 'three';
import GLYPHS from 'glyphs';

const COL = { base: '#2b3f78', mark: '#eda21c', ing: '#dd4b38', bad: '#d3281d' };
const geo = {};
function geometry(ch) {
  if (geo[ch]) return geo[ch];
  const sp = new THREE.ShapePath(), g = GLYPHS.g[ch], E = 1 / GLYPHS.upm;
  for (const c of g.c) {
    if (c[0] === 'M') sp.moveTo(c[1] * E, c[2] * E);
    else if (c[0] === 'L') sp.lineTo(c[1] * E, c[2] * E);
    else if (c[0] === 'Q') sp.quadraticCurveTo(c[1] * E, c[2] * E, c[3] * E, c[4] * E);
    else if (c[0] === 'C') sp.bezierCurveTo(c[1] * E, c[2] * E, c[3] * E, c[4] * E, c[5] * E, c[6] * E);
  }
  const G = new THREE.ExtrudeGeometry(sp.toShapes(GLYPHS.ccw), { depth: .15, bevelEnabled: true, bevelThickness: .038, bevelSize: .020, bevelOffset: -.004, bevelSegments: 5, curveSegments: 9 });
  G.translate(-g.w * E / 2, 0, -.075);
  return geo[ch] = G;
}
const adv = ch => GLYPHS.g[ch].w / GLYPHS.upm + .028;
export const width = s => [...s].reduce((a, c) => a + adv(c), 0);

export class Letters {
  constructor(cv) {
    this.cv = cv;
    this.L = [];
    this.fx = [];
    const r = this.r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' });
    r.setClearColor(0, 0);
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.VSMShadowMap;
    const s = this.s = new THREE.Scene();
    s.environment = this.env(r);
    s.environmentIntensity = .34;
    s.add(new THREE.HemisphereLight('#ffffff', '#aab4de', .75));
    const k = this.key = new THREE.DirectionalLight('#fff3e2', 2.3);
    k.castShadow = true;
    k.shadow.mapSize.set(1024, 768);
    k.shadow.radius = 9; k.shadow.blurSamples = 18; k.shadow.bias = -.0004;
    s.add(k, k.target);
    const fl = this.floor = new THREE.Mesh(new THREE.PlaneGeometry(3200, 1600), new THREE.ShadowMaterial({ color: '#1c2450', opacity: .24 }));
    fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true;
    s.add(fl);
    this.cam = new THREE.PerspectiveCamera();
    this.cam.matrixAutoUpdate = true;
  }
  env(r) {                                          // a soft studio: bright ceiling, two windows
    const s = new THREE.Scene(), box = (w, h, d, x, y, z, c, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
    box(30, 30, 30, 0, 0, 0, '#aeb6cf', .75);
    box(14, .2, 12, 0, 12, 2, '#fff', 5); box(.2, 9, 9, -13, 4, 5, '#fff2df', 7); box(.2, 9, 7, 13, 3, 3, '#e6efff', 3); box(20, 5, .2, 0, 5, 14, '#fff', 1.6);
    const p = new THREE.PMREMGenerator(r), t = p.fromScene(s, .03).texture; p.dispose(); return t;
  }
  // the camera looks from above with a shifted lens: z = 0 maps one to one onto the stage
  size(W, H, px, area) {
    this.W = W; this.H = H; this.area = area;
    this.r.setPixelRatio(px); this.r.setSize(W, H, false); this.cv.style.width = W + 'px'; this.cv.style.height = H + 'px';
    const D = 2700, h = D * Math.tan(13 * Math.PI / 180), n = 200, c = this.cam, y = -H / 2 + h;
    c.position.set(W / 2, y, D); c.updateMatrixWorld();
    c.projectionMatrix.makePerspective(-W / 2 * n / D, W / 2 * n / D, (0 - y) * n / D, (-H - y) * n / D, n, 6000);
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const k = this.key, cx = area.cx, fy = -(area.base + area.em * .30);
    this.floor.position.set(cx, fy, 0);
    k.target.position.set(cx, fy, 0); k.position.set(cx - 400, fy + 1040, 860); k.target.updateMatrixWorld();
    Object.assign(k.shadow.camera, { left: -560, right: 560, top: 430, bottom: -330, near: 200, far: 2600 }); k.shadow.camera.updateProjectionMatrix();
    this.slots(true);
  }
  make(ch, role, x, y) {
    const m = new THREE.Mesh(geometry(ch), new THREE.MeshPhysicalMaterial({ color: COL[role], roughness: .32, clearcoat: .75, clearcoatRoughness: .16 }));
    m.castShadow = true; m.receiveShadow = false;
    const l = { ch, role, m, home: new THREE.Color(COL[role]), p: { x, y, z: 0, rx: 0, ry: 0, rz: 0, s: 1 }, v: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 0 }, t: { x, y, z: 0, rx: 0, ry: 0, rz: 0, s: 1 } };
    this.s.add(m); this.live = true;
    return l;
  }
  kill(l) { this.s.remove(l.m); l.m.material.dispose(); }
  clear() { [...this.L, ...(this.tail || []), ...this.fx.map(f => f.l)].forEach(l => this.kill(l)); this.L = []; this.tail = null; this.fx = []; this.live = true; }

  // — layout —
  fit(full) { const a = this.area; this.em = Math.min(a.em, a.w / width(full)); }
  slots(jump) {
    if (!this.area || !this.L.length) return;
    this.fit(this.full);
    let w = this.L.reduce((a, l) => a + adv(l.ch) * this.em, 0), x = this.area.cx - w / 2;
    for (const l of this.L) { const k = adv(l.ch) * this.em; l.t.x = x + k / 2; l.t.y = -this.area.base; x += k; if (jump) Object.assign(l.p, { x: l.t.x, y: l.t.y }); }
    this.endX = x;
    if (this.tail && !this.held) this.park(jump);
    this.live = true;
  }
  park(jump) {
    let w = this.tail.reduce((a, l) => a + adv(l.ch) * this.em, 0), x = this.area.parkX - w / 2;
    for (const l of this.tail) { const k = adv(l.ch) * this.em; l.t.x = x + k / 2; l.t.y = -this.area.park; x += k; if (jump) Object.assign(l.p, { x: l.t.x, y: l.t.y }); }
  }
  word(base, full, roles) {
    this.clear(); this.full = full;
    [...base].forEach((ch, i) => this.L.push(this.make(ch, roles ? roles[i] : 'base', 0, 0)));
    this.slots(true);
    this.L.forEach((l, i) => { l.p.y += 420 + i * 95; l.p.rz = (i % 2 ? .25 : -.25); });
  }
  bringTail() {
    this.tail = [...'ing'].map(ch => this.make(ch, 'ing', 0, 0));
    this.park(true);
    this.tail.forEach((l, i) => { l.p.x += 520 + i * 60; l.p.rz = -1.2; });
  }

  // — touching —
  at(p, list = this.L) {
    const y = -p.y, e = this.em; let best = null, bd = 1e9;
    for (const l of list) {
      const w = Math.max(adv(l.ch) * e / 2, 30) + 6, dx = Math.abs(p.x - l.t.x);
      if (dx < w && y < l.t.y + e * .88 && y > l.t.y - e * .36 && dx < bd) { best = l; bd = dx; }
    }
    return best;
  }
  hold(list, p) { this.held = { list, p0: p, o: list.map(l => ({ x: l.t.x, y: l.t.y })) }; list.forEach(l => { l.t.z = 90; l.t.s = 1.06; }); this.live = true; }
  moveHeld(p) { const h = this.held; if (!h) return; h.list.forEach((l, i) => { l.t.x = h.o[i].x + p.x - h.p0.x; l.t.y = h.o[i].y - (p.y - h.p0.y); l.t.rz = Math.max(-.16, Math.min(.16, -l.v.x / 5200)); }); this.live = true; }
  letGo() { const h = this.held; this.held = null; if (!h) return; h.list.forEach(l => { l.t.z = 0; l.t.s = 1; l.t.rz = 0; }); this.slots(); }

  // — what the rules do to the letters —
  red(l) { l.badAt = performance.now(); this.live = true; }
  double(i, from) {
    const a = this.L[i], b = this.make(a.ch, 'mark', a.p.x, a.p.y);
    if (from) Object.assign(b.p, from);
    this.L.splice(i + 1, 0, b); this.slots();
    b.v.y = 900; b.p.z = 60; b.v.ry = from ? 0 : 10; b.p.ry = from ? 0 : -Math.PI * 2; a.v.x = -420; a.v.s = -3;
  }
  cut(i, kick = 0) {
    const l = this.L.splice(i, 1)[0];
    l.m.material.color.set(COL.bad);
    this.fx.push({ l, vx: 210 + kick, vy: 820, vr: -5.2, vz: 420 });
    this.slots();
  }
  merge(i, ch) {                                    // i + e whirl together and come out as y
    const [a, b] = this.L.splice(i, 2), y = this.make(ch, 'mark', (a.p.x + b.p.x) / 2, a.p.y);
    for (const l of [a, b]) this.fx.push({ l, to: y.p.x, whirl: 0 });
    y.p.s = .01; y.t.s = .01; y.p.ry = -Math.PI * 3;
    this.L.splice(i, 0, y); this.slots();
    setTimeout(() => { y.t.s = 1; y.v.y = 700; this.live = true; }, 260);
  }
  join() {                                          // -ing clicks on
    this.held = null;
    const n = this.L.length;
    this.tail.forEach(l => { l.t.z = 0; l.t.s = 1; l.t.rz = 0; });
    this.L.push(...this.tail); this.tail = null; this.slots();
    this.L.slice(0, n).forEach((l, i) => { l.v.x -= 260 * (i + 1) / n; });
    setTimeout(() => this.hop(), 260);
  }
  hop() { this.L.forEach((l, i) => setTimeout(() => { l.v.y += 620; this.live = true; }, i * 45)); }

  // — one step of time —
  tick(now) {
    const dt = Math.min(.05, (now - (this.t || now)) / 1000); this.t = now;
    if (!this.live) return;
    let busy = !!this.held;
    const all = this.tail ? [...this.L, ...this.tail] : this.L, n = Math.max(1, Math.ceil(dt / .0084)), h = dt / n;
    for (const l of all) {
      for (let j = 0; j < n; j++) for (const k in l.p) {
        const stiff = k === 's' || k[0] === 'r' ? 190 : 230, damp = k === 's' ? 20 : k[0] === 'r' ? 15 : 22;
        l.v[k] += ((l.t[k] - l.p[k]) * stiff - l.v[k] * damp) * h; l.p[k] += l.v[k] * h;
      }
      for (const k in l.p) if (Math.abs(l.v[k]) > (k === 's' || k[0] === 'r' ? .01 : 1.5) || Math.abs(l.t[k] - l.p[k]) > (k === 's' || k[0] === 'r' ? .002 : .25)) busy = true;
      if (l.badAt) {
        const u = (now - l.badAt) / 750;
        l.m.material.color.copy(l.home).lerp(new THREE.Color(COL.bad), u < 1 ? Math.min(1, (1 - u) * 2.4) : 0);
        if (u >= 1) l.badAt = 0; else busy = true;
      }
      this.place(l);
    }
    for (const f of [...this.fx]) {
      const l = f.l, p = l.p; busy = true;
      if (f.to !== undefined) {
        f.whirl += dt / .30; const u = Math.min(1, f.whirl);
        p.x += (f.to - p.x) * Math.min(1, dt * 12); p.ry += dt * 22; p.s = Math.max(.001, 1 - u * u); l.t.s = p.s;
        if (u >= 1) { this.kill(l); this.fx.splice(this.fx.indexOf(f), 1); continue; }
      } else {
        f.vy -= 2900 * dt; p.x += f.vx * dt; p.y += f.vy * dt; p.z += f.vz * dt; p.rz += f.vr * dt; p.rx += 2.4 * dt;
        if (p.y < -this.H - 300) { this.kill(l); this.fx.splice(this.fx.indexOf(f), 1); continue; }
      }
      this.place(l);
    }
    this.r.render(this.s, this.cam);
    this.live = busy;
  }
  place(l) { const p = l.p, k = this.em * Math.max(.001, p.s); l.m.position.set(p.x, p.y, p.z); l.m.rotation.set(p.rx, p.ry, p.rz); l.m.scale.setScalar(k); }
}
