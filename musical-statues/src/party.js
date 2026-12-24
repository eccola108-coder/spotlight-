/* The party: who stands where, who is a statue, who is moving, and where the camera is. */
import * as THREE from 'three';
import { Figure, geometry } from './figure.js'; import { POSES, BPM } from './poses.js'; import { shared, clay } from './material.js'; import { studio, lights } from './light.js'; import { buildWorld, streamer } from './world.js'; import { Film } from './post.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), { sin, cos, PI, max, min, abs, exp } = Math, ss = (a, b, v) => { v = max(0, min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const PLACE = { sax: [-1.28, .42, -2.62, 16], bass: [-.02, .42, -2.72, 4], trumpet: [1.10, .42, -2.58, -14], sue: [2.28, 0, -1.30, -20], clownA: [-.52, 0, -.62, -14], clownB: [.52, 0, -.34, 10], steve: [-2.12, 0, -.20, 66], liz: [-2.0, 0, 1.02, 98], sam: [-.72, 0, 1.80, 58], tony: [1.02, 0, 1.62, 205], mary: [1.95, 0, .72, 238] };
export const GROUP = { sam: ['sam'], tony: ['tony'], sue: ['sue'], throwers: ['steve', 'liz'], band: ['sax', 'bass', 'trumpet'], clowns: ['clownA', 'clownB'], mary: ['mary'] };
/* camera: from p to the middle of the subject l; the subject is a box hw × hh (half sizes, metres) that must fit the free part of the screen */
export const CAMS = {
  cover: { p: [.95, 1.85, 6.3], l: [.12, 1.18, -.4], hw: 2.30, hh: 1.30, ap: .16 },
  wide: { p: [0, 2.45, 6.6], l: [0, .93, .1], hw: 2.92, hh: 1.50, ap: .2 },
  sam: { p: [.02, 1.42, 4.35], l: [-.60, 1.13, 1.80], hw: .60, hh: .62, ap: 1.0, cf: .4, fi: 1.1, hide: ['liz', 'steve'] },
  tony: { p: [-.42, 1.42, .30], l: [1.02, 1.10, 1.60], hw: .58, hh: .62, ap: 1.0, cf: .4, fi: 1.35, hide: ['mary'] },
  sue: { p: [1.10, 1.45, 1.75], l: [2.36, 1.42, -1.30], hw: .74, hh: .84, ap: 1.0, cf: .3, hide: ['trumpet', 'mary', 'tony', 'clownA', 'clownB'] },
  throwers: { p: [.75, 1.62, 1.35], l: [-1.90, 1.20, .40], hw: 1.12, hh: .88, ap: .75, cf: .5, fi: 1.05, hide: ['sam', 'clownA', 'clownB'] },
  sam2: { p: [.02, 1.42, 4.35], l: [-.60, 1.13, 1.80], hw: .60, hh: .62, ap: 1.0, cf: .4, fi: 1.1, hide: ['liz', 'steve'] },
  band: { p: [.25, 1.72, 2.2], l: [-.06, 1.34, -2.65], hw: 1.72, hh: 1.05, ap: .7, hide: ['clownA', 'clownB', 'sam', 'tony', 'steve', 'liz', 'mary'] },
  clowns: { p: [.12, 1.30, 3.6], l: [.02, 1.02, -.48], hw: 1.02, hh: 1.04, ap: .9, cf: .4, hide: ['sam', 'tony', 'mary', 'liz', 'steve'] },
  photo: { p: [-1.15, 1.35, -.75], l: [1.52, .92, 1.16], hw: 1.02, hh: .86, ap: .85, cf: .4, fi: 1.05, hide: ['clownA', 'clownB', 'sam', 'liz', 'steve'] },
  find: { p: [.15, 2.25, 6.5], l: [-.05, .98, -.1], hw: 2.62, hh: 1.30, ap: .25, cf: .5 },
  pairs: { p: [.55, 1.75, 5.6], l: [.06, 1.08, -.6], hw: 1.15, hh: 1.25, ap: .5, hide: ['sam', 'tony'] },
  end: { p: [.5, 1.9, 6.3], l: [0, 1.05, -.4], hw: 2.6, hh: 1.35, ap: .35 },
};
export class Party {
  constructor(canvas, B, o = {}) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace;
    const s = this.s = new THREE.Scene(); s.background = new THREE.Color('#d9b4b4'); s.environment = studio(r); s.environmentIntensity = .62; this.L = lights(s); this.W = buildWorld(s, B); this.film = new Film(r);
    this.A = {}; for (const [n, [x, y, z, yaw]] of Object.entries(PLACE)) { const f = new Figure(B[n], POSES[n]); f.root.position.set(x, y, z); f.root.rotation.y = yaw * PI / 180; s.add(f.root); f.gone = 0; f.live = 1; f.amp = 1; f.goal = 1; f.t0 = 0; f.u.uTop.value = n === 'clownA' ? 1.95 : n === 'sue' ? 2.25 : n === 'mary' ? 1.35 : 1.75; this.A[n] = f; }
    this.ribbons = { steve: streamer('#c0504a', 1), liz: streamer('#7fa85a', 4) }; for (const x of Object.values(this.ribbons)) s.add(x);
    /* soft shadows under the shoes */
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(40,28,40,.62)'); gr.addColorStop(.45, 'rgba(40,28,40,.28)'); gr.addColorStop(1, 'rgba(40,28,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const bm = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), bg = new THREE.PlaneGeometry(1, 1); bg.rotateX(-PI / 2); this.blobs = []; for (const f of Object.values(this.A)) for (const k of ['footL', 'footR']) { const m = new THREE.Mesh(bg, bm); m.renderOrder = 1; s.add(m); this.blobs.push([m, f, k]); }
    /* notes in the air */
    this.nm = clay({ top: 3 }); this.nm.userData.u.uTop.value = 4; this.notes = []; for (let i = 0; i < 11; i++) { const m = new THREE.Mesh(this.ng ? this.ng[i % 2] : (this.ng = [geometry(B.note), geometry(B.pair)])[i % 2], this.nm); m.castShadow = false; m.frustumCulled = false; s.add(m); this.notes.push(m); } this.nm2 = clay(); this.notes.forEach((m, i) => { if (i > 4) m.material = this.nm2; });
    this.cam = new THREE.PerspectiveCamera(33, 1, .12, 32); this.cs = { p: V(...CAMS.cover.p), l: V(...CAMS.cover.l), w: CAMS.cover.hw, h: CAMS.cover.hh, ap: .5, cf: 1, fi: .62 }; this.area = [0, 0, 1, 1]; this.ar = [0, 0, 1, 1]; this.from = null; this.k = 1; this.t = 0; this.flashV = 0; this.frost = 0; this.frostGoal = 0; this.conf = 1; this.confGoal = 1; this.drift = 1; this.W.conf.uT.value = 11; this.tmp = V(0, 0, 0); this.flashAt = -9;
  }
  size(w, h, dpr) { this.w = w; this.h = h; this.dpr = dpr; this.r.setPixelRatio(1); this.r.setSize(Math.round(w * dpr), Math.round(h * dpr), false); this.film.size(Math.round(w * dpr), Math.round(h * dpr)); this.cam.aspect = w / h; }
  /* statue: the pose snaps to the picture, the colour runs out */
  freeze(n, now = false) { const f = this.A[n]; f.goal = 0; f.wait = 0; if (now) { f.live = f.amp = 0; } } thaw(n, delay = 0) { const f = this.A[n]; if (f.goal === 1) return; f.goal = 1; f.wait = delay; } set(n, on) { const f = this.A[n]; f.goal = f.live = f.amp = on ? 1 : 0; f.wait = 0; }
  fly(c, time = 1.5) { const s = this.cs; this.to = { ...CAMS[c] || c }; this.from = { p: s.p.clone(), l: s.l.clone(), w: s.w, h: s.h, ap: s.ap, cf: s.cf, fi: s.fi }; this.k = 0; this.ft = time; if (!time) { this.k = 1; s.p.set(...this.to.p); s.l.set(...this.to.l); s.w = this.to.hw; s.h = this.to.hh; s.ap = this.to.ap; s.cf = this.to.cf ?? 1; s.fi = this.to.fi ?? .62; this.from = null; for (const [n, f] of Object.entries(this.A)) f.gone = (this.to.hide || []).includes(n) ? 1 : 0; this.ar = [...this.area]; } }
  flash(v = 1) { this.flashV = max(this.flashV, v); }
  hand(n, b, o) { const f = this.A[n], m = f.M[b]; const p = V(m[0] * o[0] + m[4] * o[1] + m[8] * o[2] + m[12], m[1] * o[0] + m[5] * o[1] + m[9] * o[2] + m[13], m[2] * o[0] + m[6] * o[1] + m[10] * o[2] + m[14]); return f.root.localToWorld(p); }
  update(dt) {
    this.t += dt; const T = this.t; let alive = 0, N = 0;
    for (const [n, f] of Object.entries(this.A)) { if (f.wait > 0) f.wait -= dt; else { f.live += (f.goal ? dt / 1.9 : -dt / .55); f.live = max(0, min(1, f.live)); const ag = f.goal && f.live > .62 && !f.hold ? 1 : 0; f.amp += (ag - f.amp) * (1 - exp(-dt * (ag ? 2.6 : 16))); if (!ag && f.amp < .002) f.amp = 0; } const gg = this.to && (this.to.hide || []).includes(n) ? 1 : 0; if (gg ? this.k > .35 : true) f.gone += Math.sign(gg - f.gone) * min(abs(gg - f.gone), dt / .45); f.u.uGone.value = f.gone; f.root.visible = f.gone < .999; f.mesh.castShadow = f.gone < .5; f.u.uThaw.value = f.live; f.set(T, f.amp); f.root.updateMatrixWorld(true); alive += f.live; N++; }
    this.alive = alive / N; const A = this.A;
    for (const [m, f, k] of this.blobs) { const q = this.tmp.set(f.M[k][12], 0, f.M[k][14] + .035).applyMatrix4(f.root.matrixWorld), h = max(0, f.M[k][13] - .07); m.position.set(q.x, f.root.position.y + .008, q.z); const s = .34 + h * .7; m.scale.set(s, 1, s); m.visible = h < .34 && f.gone < .5; }
    /* streamers: one throw every eight beats; a statue keeps its streamer in the air */
    for (const n of ['steve', 'liz']) { const f = A[n], u = this.ribbons[n].userData.u, b = (T * BPM / 60 + (n === 'liz' ? 4 : 0)) % 8 / 8, h = this.hand(n, 'handR', [0, -.10, .01]); let k = ss(.29, .50, b), w = ss(.55, .92, b); if (b < .29 || f.amp < .5) { k = 1; w = b < .29 && f.amp >= .5 ? 1 : 0; } const vis = f.amp < .5 ? 1 : b >= .29 && b < .95 ? 1 : 0; if (w < .02 || f.amp < .5) u.uA.value.copy(h); const tg = n === 'steve' ? V(-1.12, 1.88, .66) : V(-.95, 2.02, 1.30); u.uB.value.copy(tg); u.uK.value = f.amp < .5 ? 1 : k; u.uW.value = f.amp < .5 ? 0 : w; u.uStone.value = 1 - f.live; this.ribbons[n].visible = !!vis && f.gone < .5; }
    /* notes from Sue's song and from the band */
    const sue = A.sue, mouth = this.hand('sue', 'head', [0, .08, .16]); this.nm.userData.u.uThaw.value = max(.0, sue.live); const bandL = min(A.sax.live, A.bass.live, A.trumpet.live); this.nm2.userData.u.uThaw.value = bandL;
    this.notes.forEach((m, i) => { const band = i > 4, a = band ? A.sax.amp : sue.amp, base = band ? [.12, .62, .37, .87, .25, .75][i - 5] : [.14, .34, .52, .70, .88][i], ph = (base + (a > .02 ? T * .16 : 0)) % 1, s = ss(0, .14, ph) * ss(1, .80, ph) * (band ? 1.25 : 1); let o; if (band) { o = this.hand(i % 2 ? 'sax' : 'trumpet', 'prop', i % 2 ? [-.03, -.12, .26] : [0, .02, .5]); } else o = mouth; const q = i * 1.9; if (band) m.position.set(o.x + .30 * sin(q + ph * 3) * (.3 + ph), o.y + .10 + ph * .75, o.z + .12 * cos(q)); else m.position.set(o.x - .30 - .40 * ph - .06 * sin(q + ph * 6), o.y + .02 + .48 * ph + .03 * sin(q * 3), o.z + .16 + .06 * sin(q + ph * 5)); m.scale.setScalar(max(.0001, s)); m.rotation.set(0, .25 * sin(q + ph * 4) + (band ? 0 : -.2), .22 * sin(q + ph * 7)); });
    /* the ball, the lamps and the confetti wake up together with the people */
    const al = this.alive, go = ss(.75, 1, al); shared.uSpin.value += dt * .22 * go; this.W.ball.rotation.y -= dt * .22 * go; shared.uSpecks.value += ((.10 + .75 * go) - shared.uSpecks.value) * min(1, dt * 2); this.W.bulbs.emissiveIntensity = .35 + 2.7 * al * (1 + .10 * go * sin(T * BPM / 60 * PI)); this.W.conf.uT.value += dt * go * this.confGoal; this.frost += ((1 - al) * .9 - this.frost) * min(1, dt * 3); const ph = (T * 2 * PI / 3.4) % (2 * PI);
    /* Tony and Mary press the button */
    if (A.tony.amp > .9 && sin(T * 2 * PI / 3.4) > .985 && T - this.flashAt > 2) { this.flashAt = T; this.spark = .5; this.onflash && this.onflash('tony'); }
    /* camera */
    const s = this.cs; if (this.from) { this.k = min(1, this.k + dt / this.ft); const e = this.k < .5 ? 4 * this.k ** 3 : 1 - (-2 * this.k + 2) ** 3 / 2, F = this.from, Q = this.to; s.p.lerpVectors(F.p, V(...Q.p), e); s.l.lerpVectors(F.l, V(...Q.l), e); s.p.y += sin(e * PI) * .22 * min(1, F.p.distanceTo(V(...Q.p)) / 3); s.w = F.w + (Q.hw - F.w) * e; s.h = F.h + (Q.hh - F.h) * e; s.ap = F.ap + (Q.ap - F.ap) * e; s.cf = F.cf + ((Q.cf ?? 1) - F.cf) * e; s.fi = F.fi + ((Q.fi ?? .62) - F.fi) * e; if (this.k >= 1) this.from = null; }
    this.W.back.visible = s.p.z < 3.6; this.W.conf.uAmt.value = s.cf; this.L.fill.intensity = s.fi; const K = 1 - exp(-dt * 5); for (let i = 0; i < 4; i++) this.ar[i] += (this.area[i] - this.ar[i]) * K; const c = this.cam, d = this.drift; c.position.copy(s.p); c.position.x += .05 * sin(T * .31) * d; c.position.y += .025 * sin(T * .43 + 1) * d; c.lookAt(s.l); const [ax, ay, aw, ah] = this.ar, W = this.w, H = this.h, px = min(aw * W / (2 * s.w), ah * H / (2 * s.h)), dist = c.position.distanceTo(s.l); c.fov = 2 * Math.atan(H / px / 2 / dist) * 180 / PI; c.setViewOffset(W, H, -(ax + aw / 2 - .5) * W, -(ay + ah / 2 - .5) * H, W, H); c.updateProjectionMatrix(); this.L.fill.position.copy(c.position).add(this.tmp.set(.6, 1.1, 0)); this.L.fill.target.position.copy(s.l); this.film.f.uFocus.value = s.p.distanceTo(s.l) - .10; this.film.f.uAper.value = s.ap; this.film.u.uFrost.value = this.frost; this.flashV *= exp(-dt * 4.2); this.film.u.uFlash.value = min(1, this.flashV);
  }
  /* small square photos of the living party: [[camera, moment], …] → canvases */
  snap(list, px = 260) {
    const o = { w: this.w, h: this.h, dpr: this.dpr, area: this.area, t: this.t, to: this.to, cs: this.cs, drift: this.drift, frost: this.frost, F: Object.entries(this.A).map(([n, f]) => [f, f.goal, f.live, f.amp, f.hold, f.wait, f.gone]) }; this.cs = { p: V(0, 0, 0), l: V(0, 0, 0) }; this.drift = 0; this.area = [0, 0, 1, 1]; for (const f of Object.values(this.A)) { f.goal = f.live = f.amp = 1; f.hold = false; f.wait = 0; } this.size(px, px, 1);
    const out = list.map(([c, t]) => { this.fly(c, 0); this.t = t; this.frost = 0; this.flashV = 0; this.update(0); this.draw(); const v = document.createElement('canvas'); v.width = v.height = px; v.getContext('2d').drawImage(this.r.domElement, 0, 0, px, px); return v; });
    for (const [f, a, b, c, d, e, g] of o.F) { f.goal = a; f.live = b; f.amp = c; f.hold = d; f.wait = e; f.gone = g; } this.cs = o.cs; this.area = o.area; this.ar = [...o.area]; this.t = o.t; this.drift = o.drift; this.frost = o.frost; this.to = o.to; this.from = null; this.k = 1; this.size(o.w, o.h, o.dpr); return out;
  }
  draw() { this.film.render(this.s, this.cam); }
  project(p) { const v = p.clone().project(this.cam); return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h, z: v.z }; }
}
