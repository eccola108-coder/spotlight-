/* What the children do. Every movement is a function of time and comes back to its start, so it can go on as long as the pupil thinks. */
import { stand } from './kid.js';
const { PI, sin, cos, min, max, abs, floor, exp, sqrt, atan2 } = Math, TAU = 2 * PI, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hump = (a, b, x) => { const t = clamp((x - a) / (b - a)); return sin(PI * t) ** 2; }, mod = (a, n) => ((a % n) + n) % n, v3 = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));
export const mixP = (A, B, t) => { const f = (a, b) => a === undefined ? b : b === undefined ? a : typeof a === 'number' ? lerp(a, b, t) : Array.isArray(a) ? a.map((x, i) => f(x, b[i])) : Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, f(a[k], b[k])])); return f(A, B); };

/* face: blinking, glad and sad looks. k.mood: 1 = glad (right answer), k.shake: 1..0 while the head says no */
export function face(k, t, dt, o = {}) {
  const f = k.f || (k.f = { next: 1 + Math.random() * 3, at: -9, glad: 0, sad: 0, mouth: 0, brow: 0, x: 0, y: 0 }), u = k.u; if (t > f.next) { f.at = t; f.next = t + 2.2 + Math.random() * 3.2; } const q = (t - f.at) / .20, ease = (a, b, s) => a + (b - a) * (1 - exp(-dt * s));
  f.glad = ease(f.glad, o.glad || 0, 9); f.sad = ease(f.sad, o.sad || 0, 9); f.mouth = ease(f.mouth, o.mouth || 0, 22); f.x = ease(f.x, o.x || 0, 6); f.y = ease(f.y, o.y || 0, 6);
  u.uBlink.value = max(q > 0 && q < 1 ? sin(PI * q) ** .6 : 0, .30 * f.sad, o.close || 0) * (1 - f.glad); u.uHappy.value = f.glad; u.uMouth.value = max(f.mouth, .75 * f.glad); u.uSmile.value = lerp(o.smile ?? 1, -.25, f.sad); u.uRound.value = (o.round || 0) * (1 - f.glad); u.uBrow.value = .9 * f.glad - .7 * f.sad + (o.brow || 0); u.uLook.value.set(f.x, f.y);
}
/* a right answer: a little jump with the arms up; a wrong one: the head says no */
export function cheer(P, a) {                                                                      // a: seconds since the right answer
  if (a < 0 || a > 1.9) return P; const w = ss(0, .16, a) * ss(1.9, 1.45, a), j = a < 1.24 ? abs(sin(PI * a / .62)) : 0, sq = a < 1.24 ? max(0, cos(TAU * a / .62)) ** 4 : 0, h = .13 * j;
  const Q = stand(); Q.hip = [0, .405 + h - .045 * sq, 0, .03, 0, 0]; Q.chest = [-.06, 0, .05 * sin(a * 10)]; Q.head = [-.10, 0, .06 * sin(a * 10)]; for (const s of [0, 1]) { const g = s ? 1 : -1; Q.hand[s] = { p: [g * (.30 + .02 * sin(a * 22)), .835 + .02 * sin(a * 22 + s), .06], c: 1, dir: [g * .35, .92, .1], up: [0, 0, 1], pole: [g, -.3, -.4] }; Q.foot[s] = { p: [g * .10, .085 + h * 1.0, .01], tilt: .55 * j }; }
  return mixP(P, Q, w);
}
export const nod = (P, a) => { if (a >= 0 && a < .95) { const t = a / .95; P.head = [P.head[0] + .10 * sin(PI * t), P.head[1] + sin(t * PI * 5) * .34 * (1 - t) * (1 - t * .3), P.head[2]]; } return P; };

export function idle(k, t, i = 0) { const P = stand(), b = sin(t * 2 + i); P.hip[1] += .003 * b; P.chest = [.01 * b, 0, 0]; P.head = [0, 0, .02 * sin(t)]; k.set(P); return P; }
export function rest(k) { const P = stand(); for (const s of [0, 1]) P.hand[s] = { p: [(s ? 1 : -1) * .401, .507, 0], c: 1 }; k.set(P); return P; }

/* ---------- 1. skiing: turn = how sharp the curve is (-1..1, + to the child's left), slope = how steep, push = 1 on the flat part, where the sticks work ---------- */
export function ski(P, t, { turn = 0, slope = .3, push = 0, look = 0 }) {
  const b = sin(t * 5.2), low = .085 + .03 * abs(turn) + .010 * b, r = turn * .34; P.hip = [turn * .055, .405 - low, -.035 - .02 * push, .30 + .10 * push, 0, -r * .55]; P.chest = [.22 + .10 * push, turn * .16, r * .45]; P.head = [-.42 - slope * .15 - .1 * push, look, r * .30];
  const c = push ? mod(t / 1.15, 1) : 0, sw = push * (ss(0, .38, c) - ss(.55, 1, c));                     // sticks: forward, down, back
  for (const s of [0, 1]) {
    const g = s ? 1 : -1, w = clamp(g * turn), pl = w > .2 ? hump(.2, 1, w) : 0; P.foot[s] = { p: [g * .078, .085, .035 * g * turn], roll: -r * .55, pole: [g * .05, 0, 1] };
    P.hand[s] = { p: [g * (.300 - .015 * sw), .475 + .05 * pl - .10 * sw + .012 * b, .235 + .05 * pl - .30 * sw], dir: [-g * .55, -.10, .80], up: [-g * .26, .74 - .10 * sw, .52 + .42 * sw - .34 * pl], pole: [g, -.25, -.7] };
  }
  return P;
}
/* ---------- 2. skating: ph = strokes (one leg, then the other), lean = into the curve, spin = 0..1 pirouette ---------- */
export function skate(P, ph, { lean = 0, spin = 0, t = 0 }) {
  const c = mod(ph, 1), s0 = floor(mod(ph, 2)), g = s0 ? 1 : -1, back = ss(.10, .55, c) * ss(1.0, .72, c), side = sin(TAU * ph / 2);                       // g: the side of the leg that glides
  P.hip = [g * .045 * back, .405 - .035 - .022 * ss(.0, .2, c) * ss(1, .6, c), 0, .20 + .10 * back, -g * .12 * back, -lean * .6 - g * .05 * back]; P.chest = [.02 - .06 * back, g * .22 * back, lean * .15 + g * .03 * back]; P.head = [-.26 - .06 * back, 0, lean * .35];
  const G = { p: [g * .040, .085, .03], pole: [g * .1, 0, 1], turn: g * .10 }, B = { p: [-g * (.086 + .115 * back), .085 + .125 * back, -.02 - .26 * back], tilt: .95 * back, turn: -g * .5 * back, pole: [-g * .35, -.2, 1] }; P.foot = s0 ? [B, G] : [G, B];
  for (const s of [0, 1]) { const q = s ? 1 : -1, w = q * side; P.hand[s] = { p: [q * (.345 - .02 * w), .545 + .045 * w, .04 + .13 * w], dir: [q * .92, .16, .25 * w], up: [0, .3, 1], pole: [q * .3, -1, -.35] }; }
  if (spin > 0) {
    const Q = stand(), u = ss(0, 1, spin); Q.hip = [0, .405 - .008, 0, 0, 0, 0]; Q.chest = [-.03, 0, 0]; Q.head = [-.10, 0, 0]; Q.foot = [{ p: [-.028, .085, .0], pole: [-.1, 0, 1] }, { p: [.050, .245, .075], tilt: .75, pole: [.55, .1, 1] }];
    for (const s of [0, 1]) { const q = s ? 1 : -1; Q.hand[s] = { p: [q * .375, .800, .06], dir: [q * .50, .85, .05], up: [0, .1, 1], pole: [q * .6, -.6, -.2] }; } return mixP(P, Q, u);
  }
  return P;
}
/* ---------- 3. making a snowman. The boy takes snow from the ground and pats it onto the big ball (6 s); returns how much snow is in his hands ---------- */
export function build(P, t) {
  const c = mod(t, 6) / 6, down = ss(.02, .17, c) * ss(.44, .28, c), carry = ss(.20, .24, c) * ss(.60, .46, c), pats = [.50, .59, .68, .77, .86], pat = pats.reduce((a, x) => a + hump(x - .045, x + .045, c), 0), alt = pats.map((x, i) => (i % 2 ? -1 : 1) * hump(x - .045, x + .045, c)).reduce((a, b) => a + b, 0), up = ss(.40, .50, c) * ss(1.0, .92, c);
  P.hip = [0, .405 - .165 * down - .012 * up, -.03 - .10 * down + .02 * up, .16 + .42 * down, 0, 0]; P.chest = [.08 + .52 * down - .04 * pat, .06 * alt, 0]; P.head = [-.02 - .22 * down + .05 * pat, .05 * sin(t * .9), .03 * sin(t * 1.3)];
  const G = g => [g * .085, .13, .34], C = g => [g * .085, .60, .27], S = g => [g * .13, .66 + g * alt * .035, .285 - .055 * clamp(-g * alt) + .02 * clamp(g * alt)], I = g => [g * .24, .44, .17];
  for (const s of [0, 1]) { const g = s ? 1 : -1; let p = v3(I(g), G(g), down); p = v3(p, C(g), clamp(carry - down)); p = v3(p, S(g), up * (1 - carry * .4)); P.hand[s] = { p, dir: v3([-g * .15, -.5, .85], [-g * .20, .62, .75], up), up: [-g * .8, .5, .3], pole: [g, -.6, -.4] }; P.foot[s] = { p: [g * .10, .085, s ? .03 : -.03], pole: [g * .35, 0, 1] }; }
  return { hold: carry, at: [0, lerp(.115, .60, ss(.22, .42, c)), lerp(.40, .36, ss(.22, .42, c))], size: .42 * ss(.18, .26, c) * ss(.62, .50, c) };
}
/* the girl turns the snowball for the head in her hands and pats it round */
export function round(P, t) {
  const c = t * TAU / 2.4, a = sin(c), b = sin(c * 2); P.hip = [.012 * a, .405 - .02 - .008 * b, -.02, .06, 0, .03 * a]; P.chest = [-.02, .05 * a, -.03 * a]; P.head = [.14 + .04 * b, .10 * sin(c * .5), .05 * a];
  const B = [0, .535 + .010 * b, .315]; for (const s of [0, 1]) { const g = s ? 1 : -1, w = g * a; P.hand[s] = { p: [g * (.150 + .022 * max(0, w)), B[1] - .045 + .075 * w, B[2] - .055 + .03 * w], dir: [-g * .10, .30 + .3 * w, .92], up: [-g * .75, .65, .1], pole: [g, -.7, -.3] }; P.foot[s] = { p: [g * .095, .085, s ? .02 : -.02], pole: [g * .3, 0, 1] }; }
  return { at: B, roll: t * 1.05 };
}
/* ---------- 4. opening a present (5 s): she lifts the lid, looks in, puts it down; open = how high the lid is (metres) ---------- */
export function unpack(P, t, held = 0) {
  const c = mod(t, 5) / 5, L = max(held, ss(.06, .26, c) * ss(.94, .72, c)), look = max(held, ss(.18, .34, c) * ss(.80, .66, c)), wob = .006 * sin(t * 9) * L, lift = .115 * L + wob;
  P.hip = [0, .405 - .045 + .025 * L, -.03, .10, 0, 0]; P.chest = [.08 + .02 * look, .05 * sin(t * 1.2) * L, 0]; P.head = [.20 + .10 * look, .06 * sin(t * 1.4), .10 * look * sin(t * .8 + 1)];
  for (const s of [0, 1]) { const g = s ? 1 : -1; P.hand[s] = { p: [g * .262, .345 + lift, .325], dir: [-g * .18, .10, .95], up: [-g * .8, .6, 0], pole: [g, -.2, -.5] }; P.foot[s] = { p: [g * .10, .085, 0], pole: [g * .4, 0, 1] }; }
  return { lift, look };
}
/* ---------- 5. singing: beat = 96 a minute; v = which child ---------- */
const TUNE = [.9, .5, 1, .35, .8, .55, 1, 1, .7, .45, .9, .4, 1, .8, .6, .15], VOW = [0, .8, .2, 1, 0, .7, .3, .3, 1, .2, .6, 0, .2, .9, .5, 0];
export function sing(P, t, v = 0) {
  const b = t * 1.6, a = sin(PI * b / 2 + v * .35), n = floor(b * 1) % 16, f = b % 1, open = TUNE[(n + 16) % 16] * ss(0, .14, f) * ss(1, .74, f), hold = n === 7 || n === 15;
  P.hip = [.028 * a, .405 - .010 - .010 * abs(cos(PI * b / 2)), 0, 0, .04 * a, .045 * a]; P.chest = [-.03 - .03 * open, 0, .05 * a]; P.head = [.05 - .16 * open - (hold ? .05 : 0), .08 * sin(PI * b / 4 + v * 2), -.10 * a];
  for (const s of [0, 1]) { const g = s ? 1 : -1; P.hand[s] = { p: [g * .118, .425, .235], c: 1, dir: [-g * .10, .45, .80], up: [g * .85, .45, .1], pole: [g, -.8, -.2] }; P.foot[s] = { p: [g * .090, .085 + (s ? .03 * max(0, sin(PI * b * 2)) * 0 : 0), 0] }; }
  return { open, round: VOW[(n + 16) % 16] };
}
