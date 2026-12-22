/* face.js — the facial mixer. Everything that wants to move the face ends up here, in this order:
   expression preset(s) → face track of the clip → micro-expressions → speech → eyelids (blink, squint, gaze) → morph targets.
   Channels carry ARKit names (+ viseme_*). A channel is only written to the meshes when it really changed. */
import { VISEMES } from './speech.js';
import { sat, clamp, smooth, lerp, approach, noise1, DEG } from './mathx.js';

/* L/R pairs are written once: "mouthSmile": [left, right]. head = [yaw, pitch, roll] in degrees added to the head. */
export const FACES = {
  neutral: { mouthSmile: [.13, .1], eyeSquint: [.03, .03], browInnerUp: .03, mouthDimple: [.03, .02] },
  smile: { mouthSmile: [.62, .55], cheekSquint: [.34, .3], eyeSquint: [.2, .18], mouthUpperUp: [.12, .1], mouthLowerDown: [.06, .05], mouthDimple: [.12, .1], browOuterUp: [.08, .05], browInnerUp: .07, jawOpen: .025, head: [0, -1, 1.5] },
  laugh: { mouthSmile: [.86, .8], cheekSquint: [.62, .58], eyeSquint: [.5, .46], mouthUpperUp: [.32, .3], mouthLowerDown: [.24, .22], mouthStretch: [.12, .1], jawOpen: .36, noseSneer: [.12, .1], browInnerUp: .16, browOuterUp: [.14, .12], head: [0, -5, 2], pulse: 1 },
  surprise: { browInnerUp: .72, browOuterUp: [.68, .62], eyeWide: [.62, .6], jawOpen: .3, mouthFunnel: .26, mouthStretch: [.06, .06], mouthUpperUp: [.08, .08], head: [0, -3, 0], blinkless: 1 },
  wow: { browInnerUp: .55, browOuterUp: [.6, .55], eyeWide: [.4, .38], jawOpen: .34, mouthSmile: [.42, .38], cheekSquint: [.22, .2], mouthUpperUp: [.16, .15], mouthFunnel: .1, head: [0, -4, 1] },
  think: { browDown: [.1, .3], browInnerUp: .2, browOuterUp: [.34, .04], eyeSquint: [.14, .22], mouthPucker: .22, mouthLeft: .22, mouthPress: [.18, .12], mouthShrugLower: .16, head: [3, -1, 4] },
  sad: { browInnerUp: .62, mouthFrown: [.42, .38], mouthShrugLower: .3, eyeSquint: [.1, .1], mouthPucker: .06, browDown: [.06, .06], head: [0, 5, 2] },
  proud: { mouthSmile: [.5, .42], cheekSquint: [.2, .18], browOuterUp: [.18, .14], eyeSquint: [.14, .12], mouthPress: [.12, .12], mouthDimple: [.22, .18], mouthClose: .02, head: [0, -4, 0] },
  sing: { mouthSmile: [.24, .2], browInnerUp: .3, browOuterUp: [.18, .16], cheekSquint: [.14, .12], eyeSquint: [.1, .1], head: [0, -3, 1], sing: 1 },
};
/* how much a talking mouth takes over from the expression */
const YIELD = [[/^jawOpen|^mouthClose/, 1], [/^mouth(Funnel|Pucker|Press|Roll|Shrug)/, .95], [/^mouth(UpperUp|LowerDown|Stretch)/, .65], [/^mouth(Smile|Dimple)/, .42], [/^mouth(Frown|Left|Right)/, .5]];
/* reaction time of the channel groups in seconds */
const TAU = n => (/^brow/.test(n) ? .055 : /^(eye|cheek|nose)/.test(n) ? .05 : .062);
/* if a head has no viseme morphs: rebuild them from ARKit shapes */
const REBUILD = { PP: { mouthClose: .1, mouthPressLeft: .5, mouthPressRight: .5, mouthRollLower: .25 }, FF: { mouthRollLower: .55, mouthUpperUpLeft: .3, mouthUpperUpRight: .3 }, TH: { jawOpen: .12, tongueOut: .25 }, DD: { jawOpen: .1, mouthLowerDownLeft: .2, mouthLowerDownRight: .2 }, kk: { jawOpen: .14 }, CH: { mouthFunnel: .5, jawOpen: .08 }, SS: { mouthStretchLeft: .25, mouthStretchRight: .25, jawOpen: .04 }, nn: { jawOpen: .1 }, RR: { mouthFunnel: .35, jawOpen: .1 }, aa: { jawOpen: .5 }, E: { jawOpen: .26, mouthStretchLeft: .25, mouthStretchRight: .25 }, I: { jawOpen: .12, mouthStretchLeft: .4, mouthStretchRight: .4 }, O: { mouthFunnel: .6, jawOpen: .28 }, U: { mouthPucker: .75, jawOpen: .08 } };

const EXTRA = ['jawOpen', 'eyeBlinkLeft', 'eyeBlinkRight', 'eyeLookUpLeft', 'eyeLookUpRight', 'eyeLookDownLeft', 'eyeLookDownRight', 'eyeLookInLeft', 'eyeLookInRight', 'eyeLookOutLeft', 'eyeLookOutRight', 'browInnerUp', 'browOuterUpLeft', 'browOuterUpRight', 'browDownLeft', 'browDownRight', 'eyeSquintLeft', 'eyeSquintRight', 'mouthSmileLeft', 'mouthSmileRight', 'mouthPressLeft', 'mouthPressRight', 'mouthDimpleLeft', 'mouthDimpleRight', 'cheekPuff', 'mouthPucker'];

export class Face {
  /** meshes with morph targets; tune = optional per-character corrections {blink, smile, jaw, …} multiplying single channels */
  constructor(meshes, random, tune = {}) {
    this.random = random; this.index = Object.create(null); this.names = []; const add = n => (this.index[n] ??= this.names.push(n) - 1); this.bind = [];
    for (const m of meshes) for (const [n, i] of Object.entries(m.morphTargetDictionary || {})) if (!(m.userData.isEye && n.startsWith('eyeLook'))) { const c = add(n); (this.bind[c] ||= []).push(m.morphTargetInfluences, i); }
    this.real = this.names.length; for (const n of EXTRA) add(n); const N = (this.N = this.names.length); this.E = new Float32Array(N); this.F = new Float32Array(N); this.out = new Float32Array(N); this.sent = new Float32Array(N).fill(-1); this.trk = new Float32Array(N); this.gain = new Float32Array(N).fill(1);
    for (const [k, v] of Object.entries(tune)) for (const n of [k, k + 'Left', k + 'Right']) if (this.index[n] !== undefined) this.gain[this.index[n]] = v;
    this.yield = Float32Array.from(this.names, n => YIELD.find(([r]) => r.test(n))?.[1] ?? 0); this.tau = Float32Array.from(this.names, TAU); this.presets = Object.create(null); for (const [k, p] of Object.entries(FACES)) this.presets[k] = this._compile(p);
    this.vis = VISEMES.map(v => this.index['viseme_' + v] ?? -1); this.rebuild = this.vis.map((i, k) => (i >= 0 ? null : Object.entries(REBUILD[VISEMES[k]]).map(([n, w]) => [add2(this, n), w]).filter(([c]) => c >= 0)));
    this.active = [{ p: this.presets.neutral, w: 1, goal: 1, rate: 5 }]; this.head = new Float64Array(3); this.time = random() * 40; this.seed = 11 + Math.floor(random() * 991);
    this.blink = { next: 1 + random() * 2.5, t: -1, amp: 1, twice: false, hold: .03 }; this.micro = { next: 3 + random() * 6, t: 9, kind: 0, side: 0 }; this.track = null; this.trackW = 0; this.trackGoal = 0; this.closed = 0; this.weight = 1; this.changed = 0;
  }
  _compile(p) { const l = []; for (const [k, v] of Object.entries(p)) { if (Array.isArray(v) && k !== 'head') { for (const [s, x] of [['Left', v[0]], ['Right', v[1]]]) if (this.index[k + s] !== undefined) l.push(this.index[k + s], x); } else if (typeof v === 'number' && this.index[k] !== undefined) l.push(this.index[k], v); } return { list: Float32Array.from(l), head: (p.head || [0, 0, 0]).map(x => x * DEG), pulse: p.pulse || 0, sing: p.sing || 0, blinkless: p.blinkless || 0 }; }
  set(name, { weight = 1, fade = .35 } = {}) { const p = this.presets[name]; if (!p) { console.warn('[face] unknown expression', name); return; } const rate = 1 / Math.max(.03, fade); for (const a of this.active) { a.goal = 0; a.rate = rate; } let a = this.active.find(x => x.p === p); if (!a) this.active.push((a = { p, w: 0 })); a.goal = weight; a.rate = rate; }
  /** compiled face track of a clip (see library.js) or null */
  setTrack(track, fade = .25) { if (track === this.track) { this.trackGoal = track ? 1 : 0; return; } if (this.track && this.trackW > .02) { this.trk.fill(0); } this.track = track; this.trackGoal = track ? 1 : 0; if (!track) this.trackW = Math.min(this.trackW, .999); this.trackRate = 1 / Math.max(.05, fade); }
  requestBlink() { if (this.blink.t < 0) { this.blink.t = 0; this.blink.amp = 1; } }
  update(dt, { speech, lids, clipTime = 0, calm = 0 }) {
    this.time += dt; const T = this.time, E = this.E, N = this.N, r = this.random, sd = this.seed, I = this.index; E.fill(0); let hy = 0, hp = 0, hr = 0, noBlink = 0, sing = 0, pulse = 0;
    for (let i = this.active.length - 1; i >= 0; i--) { const a = this.active[i], d = a.goal - a.w; a.w += clamp(d, -dt * a.rate, dt * a.rate); if (a.w <= 0 && a.goal <= 0) { this.active.splice(i, 1); continue; } const w = smooth(a.w / Math.max(1, a.goal)) * Math.max(1, a.goal), l = a.p.list; for (let j = 0; j < l.length; j += 2) E[l[j]] += l[j + 1] * w; hy += a.p.head[0] * w; hp += a.p.head[1] * w; hr += a.p.head[2] * w; noBlink = Math.max(noBlink, a.p.blinkless * w); sing += a.p.sing * w; pulse += a.p.pulse * w; }
    if (pulse > .01) { const k = pulse * (.5 + .5 * noise1(T * .6, sd)), q = Math.sin(T * 2 * Math.PI * 4.4) * k; E[I.jawOpen] = Math.max(0, E[I.jawOpen] * (.72 + .3 * noise1(T * .9, sd + 1)) + .07 * q); hp += q * .9 * DEG; }          // laughter comes in little waves
    this.trackW += clamp(this.trackGoal - this.trackW, -dt * (this.trackRate || 4), dt * (this.trackRate || 4)); const tw = smooth(this.trackW);
    if (this.track) { this.track.sample(clipTime, this.trk, I); if (this.trackGoal === 0 && this.trackW <= 0) { this.track = null; this.trk.fill(0); } } if (tw > .001) { for (let i = 0; i < N; i++) { const x = this.trk[i] * tw; E[i] = Math.max(E[i] * (1 - .45 * tw), x); } sing *= 1 - tw; }
    // micro-expressions: nothing in a living face is ever completely still
    const live = this.weight; E[I.browInnerUp] += Math.max(0, noise1(T * .21, sd + 2)) * .07 * live; E[I.browOuterUpLeft] += Math.max(0, noise1(T * .27, sd + 3)) * .05 * live; E[I.browOuterUpRight] += Math.max(0, noise1(T * .24, sd + 4)) * .05 * live; E[I.mouthSmileLeft] += noise1(T * .33, sd + 5) * .035 * live; E[I.mouthSmileRight] += noise1(T * .29, sd + 6) * .035 * live; E[I.eyeSquintLeft] += noise1(T * .37, sd + 7) * .03 * live; E[I.eyeSquintRight] += noise1(T * .35, sd + 8) * .03 * live;
    const m = this.micro; m.t += dt; if (T > m.next) { m.next = T + 5 + r() * 9; m.t = 0; m.kind = Math.floor(r() * 4); m.side = r() < .5 ? 0 : 1; } if (m.t < 1.1) { const e = smooth(m.t / .16) * smooth((1.0 - m.t) / .5) * live * (1 - (speech?.talk || 0)); if (m.kind === 0) { E[I.browOuterUpLeft] += .16 * e; E[I.browOuterUpRight] += .15 * e; E[I.browInnerUp] += .1 * e; } else if (m.kind === 1) { E[I.mouthPressLeft] += .22 * e; E[I.mouthPressRight] += .2 * e; } else if (m.kind === 2) E[m.side ? I.mouthDimpleLeft : I.mouthDimpleRight] += .2 * e; else { E[I.mouthPucker] += .1 * e; } }
    // speech
    const talk = speech ? speech.talk : 0; if (talk > .001) { for (let i = 0; i < N; i++) if (this.yield[i]) E[i] *= 1 - this.yield[i] * talk; E[I.browInnerUp] += speech.brow; E[I.browOuterUpLeft] += speech.browOut; E[I.browOuterUpRight] += speech.browOut * .9; } else if (speech && (speech.brow > .001 || speech.browOut > .001)) { E[I.browInnerUp] += speech.brow; E[I.browOuterUpLeft] += speech.browOut; E[I.browOuterUpRight] += speech.browOut * .9; }
    const F = this.F; for (let i = 0; i < N; i++) { const x = E[i] < 0 ? 0 : E[i] > 1.1 ? 1.1 : E[i]; F[i] += (x - F[i]) * approach(dt, this.tau[i]); this.out[i] = F[i] < .0015 ? 0 : F[i]; }
    const O = this.out; if (sing > .01 && talk < .5) { const b = T * 1.7 + .35 * noise1(T * .4, sd + 12), k = Math.floor(b), f = b - k, sh = ((k * 7 + sd) % 5 + 5) % 5, e = smooth(f / .22) * smooth((1 - f) / .2) * sing * (1 - talk), v = sh === 0 ? 9 : sh === 1 ? 12 : sh === 2 ? 10 : sh === 3 ? 9 : 13; this._vis(v, (v === 9 ? .8 : .85) * e); O[I.jawOpen] += .12 * e; }
    if (speech && (talk > .001 || speech.vis.some(x => x > 0))) { for (let i = 0; i < 14; i++) if (speech.vis[i] > 0) this._vis(i, speech.vis[i]); O[I.jawOpen] += speech.jaw; }
    // eyelids: follow the vertical gaze, blink over everything
    const down = lids ? sat(lids.pitch / (27 * DEG)) : 0, up = lids ? sat(-lids.pitch / (24 * DEG)) : 0; if (lids) { O[I.eyeLookDownLeft] = O[I.eyeLookDownRight] = down; O[I.eyeLookUpLeft] = O[I.eyeLookUpRight] = up; const y = lids.yaw; O[I.eyeLookOutLeft] = sat(y[0] / (34 * DEG)); O[I.eyeLookInLeft] = sat(-y[0] / (34 * DEG)); O[I.eyeLookInRight] = sat(y[1] / (34 * DEG)); O[I.eyeLookOutRight] = sat(-y[1] / (34 * DEG)); }
    const c = this._blink(dt, noBlink), sq = I.eyeSquintLeft, k = 1 - .3 * down; O[I.eyeBlinkLeft] = Math.max(O[I.eyeBlinkLeft], c * k * (1 - .12 * O[sq])); O[I.eyeBlinkRight] = Math.max(O[I.eyeBlinkRight], (this.closed2 ?? c) * k * (1 - .12 * O[I.eyeSquintRight])); const cl = Math.max(O[I.eyeBlinkLeft], O[I.eyeBlinkRight]); if (cl > .01) { const o = 1 - .9 * cl; O[I.eyeWideLeft] !== undefined && (O[I.eyeWideLeft] *= o, O[I.eyeWideRight] *= o); }
    this.head[0] = hy; this.head[1] = hp; this.head[2] = hr; this._write();
  }
  _vis(i, x) { const c = this.vis[i]; if (c >= 0) this.out[c] = Math.max(this.out[c], x); else for (const [ch, w] of this.rebuild[i] || []) this.out[ch] = Math.max(this.out[ch], w * x); }
  /** natural blinking: fast down, slow up, every 2–7 s, sometimes twice */
  _blink(dt, off) {
    const b = this.blink, r = this.random; if (b.t < 0) { b.next -= dt * (off > .5 ? .15 : 1); if (b.next <= 0) { b.t = 0; b.amp = r() < .08 ? .62 : 1; b.hold = .02 + r() * .035; } } if (b.t < 0) { this.closed = 0; this.closed2 = 0; return 0; }
    b.t += dt; const f = t => (t < 0 ? 0 : t < .075 ? smooth(t / .075) : t < .075 + b.hold ? 1 : 1 - smooth(Math.pow(sat((t - .075 - b.hold) / .185), .8))); this.closed = f(b.t) * b.amp; this.closed2 = f(b.t - .008) * b.amp;
    if (b.t > .3) { b.t = -1; if (!b.twice && r() < .14) { b.twice = true; b.next = .09 + r() * .1; } else { b.twice = false; b.next = Math.min(8, 1.5 - Math.log(1 - r() * .97) * 2.3); } } return this.closed;
  }
  _write() { let n = 0; const O = this.out, S = this.sent; for (let i = 0; i < this.real; i++) { const x = O[i] * this.gain[i]; if (x === S[i] || (Math.abs(x - S[i]) < .0012 && x !== 0)) continue; S[i] = x; n++; const b = this.bind[i]; if (b) for (let j = 0; j < b.length; j += 2) b[j][b[j + 1]] = x; } this.changed = n; }
  reset() { this.active.length = 0; this.active.push({ p: this.presets.neutral, w: 1, goal: 1, rate: 5 }); this.setTrack(null); this.trk.fill(0); this.trackW = 0; this.blink.t = -1; }
}
function add2(f, n) { return f.index[n] ?? -1; }

/** face/gaze/fx track of a clip in the CONTRACT format, prepared for quick sampling */
export class FaceTrack {
  constructor(j) {
    this.dur = j.dur; this.loop = j.loop !== false; this.keys = Object.entries(j.face || {}).filter(([, k]) => k?.length).map(([n, k]) => ({ n, c: -2, t: Float32Array.from(k, x => x[0]), v: Float32Array.from(k, x => x[1]), i: 0 }));
    this.gaze = (j.gaze || []).slice().sort((a, b) => a[0] - b[0]); this.fx = (j.fx || []).slice().sort((a, b) => a[0] - b[0]);
  }
  sample(t, out, index) { for (const k of this.keys) { if (k.c === -2) k.c = index[k.n] ?? -1; if (k.c < 0) continue; const T = k.t, V = k.v, n = T.length; let i = k.i; if (i >= n || T[i] > t) i = 0; while (i < n - 1 && T[i + 1] <= t) i++; k.i = i; out[k.c] = i >= n - 1 ? V[n - 1] : t <= T[0] ? V[0] : lerp(V[i], V[i + 1], smooth((t - T[i]) / Math.max(1e-4, T[i + 1] - T[i]))); } }
  gazeAt(t) { const g = this.gaze; if (!g.length) return null; let r = this.loop ? g[g.length - 1][1] : g[0][1]; for (const [a, v] of g) { if (a > t) break; r = v; } return r; }
}
