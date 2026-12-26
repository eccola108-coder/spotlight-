/* Everybody at the party and everything they can do. An act = where it happens, how the person moves in time, which things are used (T), and signals for the effects. */
import { ACTS as G, BPM } from '../../guess-game/src/acts.js'; import { POSES } from '../../musical-statues/src/poses.js'; import { solve, at } from '../../musical-statues/src/rig.js'; import { SIZE } from './rest.js';
import { sin, cos, PI, max, min, abs, floor, D, ss, L, nor, key, blink, bump, hold, aim, cross, FL, FR, EL, ER, rest, calm, sit, LH } from './kit.js';
export { BPM };
export const TABLE = { x: 0, y: .70, z: -.28 }, CAKE = [0, .702, -.42], SOFA = { x: -2.34, z: -1.04, yaw: 27 };
const beat = t => t * BPM / 60, seat = s => { const a = SOFA.yaw * D, x = s * .405, z = .055; return [SOFA.x + x * cos(a) + z * sin(a), SOFA.z - x * sin(a) + z * cos(a)]; };
/* "hello": a guest has come and waves; what everybody is doing is chosen later */
const wave = (t, q = 0) => { const u = (t + q) % 9.6, k = ss(.35, .8, u) * (1 - ss(3.0, 3.6, u)), w = sin(t * 9 + q); return { k, hand: LH(rest(-1, t), { p: [-.315 - .02 * w, 1.235, .13], f: [-.10 - .34 * w, 1, .04], n: [.10, .05, 1], el: [-1, -.9, -.1] }, k), w: w * k }; };
const hello = (t, q = 0, o = {}) => { const { k, hand, w } = wave(t, q); return { ...calm(t, q), chest: { r: [0, -2 - 2 * k, 1.5 * w] }, head: { r: [2 * sin(t * .7 + q), -2 * k, 3 * w * .5 + 4 * k] }, hair: { r: [0, 0, 2 * w] }, handR: hand, jaw: 1 + 2 * k, hr: k > .3 ? 'open' : 'soft', flame: 1, smoke: 0, ...o }; };

/* ---------- Lucy ---------- */
const lucy = {
  hi: { at: [0, -.92], yaw: 0, pose: t => hello(t) },
  candles: { at: [0, -.92], yaw: 0, pose(t) {
    const u = t % 10, wish = ss(.5, 1.0, u) * (1 - ss(2.1, 2.5, u)), inn = ss(2.3, 2.9, u) * (1 - ss(3.0, 3.3, u)), blow = ss(3.0, 3.35, u) * (1 - ss(5.0, 5.4, u)), joy = ss(5.5, 5.9, u) * (1 - ss(8.4, 9.0, u)), b = abs(sin(t * 5.4)) * joy, low = max(.35 * (1 - joy), blow);
    const palm = s => hold([s * .245, .706, .30], [-s * .28, 0, 1], [0, -1, 0], [s, .1, -.5], undefined, .072, .024), clap = s => ({ p: [s * (.055 + .075 * (.5 + .5 * cos(t * 10.8))), 1.075, .235], f: [-s * .18, 1, .45], n: [-s, 0, 0], el: [s, -.7, -.1] });
    return { ...calm(t), hips: { p: [0, .752 + .022 * b, .010 * low], r: [0, 3 + 15 * blow - 2 * inn, 0] }, chest: { r: [0, 3 + 12 * blow - 8 * inn - 4 * joy, 0] }, head: { r: [3 * sin(t * 2) * joy, 9 * (1 - joy) - 10 * blow - 6 * inn, 3 * sin(t * 2.7) * joy] }, hair: { r: [0, -7 * blow + 5 * sin(t * 10.8) * joy, 0] }, handL: LH(palm(1), clap(1), joy), handR: LH(palm(-1), clap(-1), joy), lid: max(blink(t), .97 * wish, .35 * blow), jaw: 3 * joy, gaze: [0, 10 * (1 - joy)], hl: 'open', hr: 'open', mouth: inn > .4 || blow > .25 ? 'O' : 'A', flame: 1 - ss(3.6, 4.0, u) + ss(9.0, 9.6, u), blow, smoke: u > 3.8 && u < 7 ? u - 3.8 : 0 }; } },
  cut: { at: [0, -.92], yaw: 0, cut: 1, pose(t) {
    const u = t % 7, d = key(u, [[.4, 0], [3.4, 1], [4.0, 1], [4.6, 0], [7, 0]]), sw = ss(.4, .7, u) * (1 - ss(3.2, 3.6, u)), s = .022 * sin(t * 9) * sw, look = ss(4.5, 5.1, u) * (1 - ss(6.5, 7, u)), r = aim([.10, 1, -.34], [1, -.04, .08]);
    return { ...calm(t), hips: { p: [0, .754, .012], r: [0, 5 - 2 * look, 0] }, chest: { r: [4 * sin(t * 9) * sw * .4, 7 - 5 * look, -2] }, head: { r: [-6 * look, 15 * (1 - look), 6 * look] }, prop: { p: [-.045, 1.085 - .105 * d, .395 + s], r }, handR: hold([0, .038, 0], [-1, 0, 0], [0, 0, 1], [-1, -.35, -.3], 'prop', .066, .026), handL: hold([.215, .706, .33], [-.45, 0, 1], [0, -1, 0], [1, .1, -.4], undefined, .072, .024), lid: max(blink(t), .10), gaze: [0, 14 * (1 - look)], jaw: 2 * look, hl: 'open', hr: 'grip', T: [['knife', 'prop']], flame: 0, smoke: 0 }; } },
  present: { at: [-.34, .56], yaw: 8, pose(t) { return { ...G.present.pose(t + .4), flame: 1, smoke: 0 }; } },
};

/* ---------- Mum ---------- */
const mum = {
  hi: { at: [-.92, -1.0], yaw: 8, pose: t => hello(t, .3) },
  photo: { at: [-.92, -1.0], yaw: 44, pose: t => G.photo.pose(t) },
  mobile: { at: [-.92, -1.0], yaw: -2, pose(t) { const P = G.phone.pose(t); P.prop = { ...P.prop, p: [-.166, .094, .046] }; return P; } },
  /* she lays the table: one plate after another from the pile in her left hand; the pile and the table are in her own metres (she is 1.15 times as big) */
  prep: { at: [-.57, -.955], yaw: 4, pose(t) {
    const u = t % 9.6, S0 = [.110, .800, .262], TOP = .6135, put = [[-.115, TOP, .372], [.085, TOP, .380], [-.012, TOP, .505]], N = 5, C = 2.05, k = min(2, floor(u / C)), v = u - k * C, end = u > 3 * C, done = i => !end && i === k ? v > 1.30 : i <= k, gone = ss(9.15, 9.45, u), back = ss(0, .10, u);
    const pile = [S0[0], S0[1] + .012 + .0115 * (N - 1 - k), S0[2]], a = end ? 1 : key(v, [[0, 0], [.42, 0], [1.22, 1], [2.05, 1]]), from = k ? put[k - 1] : [-.20, .80, .20], goal = put[k], arch = .085 * sin(PI * a), plate = L(pile, goal, a).map((x, i) => i === 1 ? x + arch : x);
    const free = [-.215, .690, .170], rel = end ? ss(3 * C, 3 * C + .6, u) : 0, reach = k || v > .4 ? ss(0, .40, v) : ss(0, .40, v), c = end ? L(put[2], free, rel) : v < .42 ? L(k ? put[k - 1] : free, pile, reach).map((x, i) => i === 1 ? x + .07 * sin(PI * reach) : x) : plate, low = end ? 1 - rel : max(ss(.75, 1.2, v), k ? 1 - reach : 0), far = (c[2] - .24) / .27, look = ss(3 * C + .5, 3 * C + 1.0, u) * (1 - ss(9.0, 9.5, u));
    const T = []; for (let i = 0; i < N; i++) { const n = 'saucer' + (i + 1); if (i < 3 && done(i)) T.push([n, 'root', put[i], [0, 0, 0], 1 - gone]); else if (!end && i === k && v >= .42) T.push([n, 'root', plate, [0, -5 * sin(PI * a), 0], 1]); else T.push([n, 'root', [S0[0], S0[1] + .012 + .0115 * (N - 1 - i), S0[2]], [i * 40, 0, 0], i < 3 ? back : 1]); }
    return { ...calm(t), apron: 1, hips: { p: [.006 * sin(t * .8), .752, -.004 - .020 * low], r: [0, 3 + 9 * low, 0] }, chest: { r: [6 * low - 4 * (1 - low), 2 + 10 * low - 3 * look, 0] }, head: { r: [2 * look + (1 - look) * (c[0] < 0 ? -8 : 6) * .8, 13 * (1 - look) - 2 * look, 4 * look] }, hair: { r: [0, -4 * low, 0] }, handL: hold([S0[0], S0[1], S0[2]], [-.72, .05, .70], [0, 1, 0], [1, -.7, -.3], undefined, .062, .014), handR: hold([c[0] - .030, c[1] + .012, c[2] - .040], L([.30, -.10, 1], [.05, -.6, .5], rel), [-.12, -1, -.05], [-1, -.10 - .4 * rel, -.45], undefined, .062, .016), lid: max(blink(t), .14 * (1 - look)), gaze: [0, 10 * (1 - look)], jaw: 1 + 3 * look, hl: 'cup', hr: end && rel > .3 ? 'soft' : 'open', T }; } },
  /* she comes in with a cake: the first seconds are real steps through the room (go = how far she still is from her place) */
  bring: { at: [-.92, -.96], yaw: 14, pose(t) {
    const T0 = .5, TW = 2.5, A = .090, C = .86, u = t - T0, far = 1.20 * max(0, min(1, 1 - u / TW)), wk = ss(-.1, .15, u) * (1 - ss(TW - .15, TW + .15, u)), f = u / C, off = 1 - wk, look = ss(3.2, 3.7, t) * (.5 + .5 * sin(t * .8 - 1.5)), show = ss(3.0, 3.7, t) * (.5 + .5 * sin(t * 1.5 + 2.9));
    const leg = (s, ph) => { const p = ((ph % 1) + 1) % 1, z = p < .5 ? A * (1 - 4 * p) : -A + 4 * A * (p - .5), h = p < .5 ? 0 : sin((p - .5) * 2 * PI); return { p: [s * .095, .07 + .055 * h * wk, .01 + z * wk / 1.0], yaw: s * 12, pitch: wk * (p < .5 ? 0 : 16 * h * (1.4 - 2 * (p - .5))), kn: [s * .15, 0, 1] }; }, b = abs(sin(f * 2 * PI)) * wk, sw = sin(f * 2 * PI) * wk, idle = sin(t * 1.5) * off;
    return { ...calm(t), go: far, hips: { p: [.012 * sw + .012 * idle, .750 + .008 * b, 0], r: [5 * sw, 0, 1.6 * sw + 1.5 * idle] }, chest: { r: [-4 * sw, -3, -1.2 * idle] }, head: { r: [16 * look, 7 * (1 - look) - 3 * show, 4 * idle] }, hair: { r: [0, 2 * b, 0] }, prop: { in: 'chest', p: [0, .012 + .012 * show + .003 * b, .300 + .040 * show], r: [0, 3 - 2 * show, 0] }, handL: hold([.120, -.004, -.010], [-.62, .02, .78], [0, 1, 0], [1, -.6, -.2], 'prop', .066, .014), handR: hold([-.120, -.004, -.010], [.62, .02, .78], [0, 1, 0], [-1, -.6, -.2], 'prop', .066, .014), footL: leg(1, f), footR: leg(-1, f + .5), lid: max(blink(t), .10), gaze: [0, 8 * (1 - look)], jaw: 2 + 2 * show, hl: 'cup', hr: 'cup', T: [['choc', 'prop', [0, 0, 0], [t * 6, 0, 0], .94]] }; } },
};

/* ---------- Dad ---------- */
const DR = { S: [.300, .522, .385], TL: [.118, .612, .555], TR: [-.118, .612, .555], F: [-.305, .474, .385], RC: [-.330, .850, .555], CC: [.330, .850, .555] }, BAR = { L: ['S', 'S', 'TL', 'S', 'S', 'TL', 'S', 'CC'], R: ['RC', 'RC', 'TR', 'F', 'RC', 'TR', 'F', 'RC'] }, EI = 60 / BPM / 2;
/* where the end of a drumstick is: each hand hits one drum every second eighth */
const tipAt = (s, t) => { const q = t / (2 * EI) - (s > 0 ? .5 : 0), k = floor(q), v = q - k, B = BAR[s > 0 ? 'L' : 'R'], a = DR[B[((k % 8) + 8) % 8]], b = DR[B[(((k + 1) % 8) + 8) % 8]], h = sin(PI * v ** .85) ** .8; return { p: L(a, b, ss(.12, .80, v)).map((x, i) => i === 1 ? x + .150 * h : x), h, hit: B[((k % 8) + 8) % 8], v: v * 2 * EI }; };
const dad = {
  hi: { at: [1.28, -.86], yaw: -10, pose: t => hello(t, .6) },
  /* a party horn: a paper tongue runs out at every blow */
  horn: { at: [1.32, -.88], yaw: -70, pose(t) {
    const u = t % 5.2, on = ss(.1, .55, u) * (1 - ss(3.55, 4.0, u)), inn = ss(.45, .85, u) * (1 - ss(.95, 1.1, u)), puff = (a, b) => ss(a, a + .16, u) * (1 - ss(b, b + .22, u)), toot = max(puff(1.0, 1.35), puff(1.72, 2.05), puff(2.42, 3.30)), joy = ss(3.9, 4.2, u) * (1 - ss(4.9, 5.2, u)), w = sin(t * 12) * joy;
    return { ...calm(t), hips: { p: [0, .755 - .012 * toot, .012 * toot], r: [0, 1 + 3 * toot, 0] }, chest: { r: [6, -3 - 7 * inn + 5 * toot, 0] }, head: { r: [10 + 26 * joy, -4 - 6 * inn - 2 * toot, 6 * joy + 2 * w] }, prop: { in: 'head', p: L([-.150, -.130, .200], [0, .068, .152], on), r: L([14, 34, 0], [0, -6 - 4 * toot, 0], on) }, handR: hold([0, 0, .050], [.42, .80, .42], [.88, -.46, 0], [-1, -.75, .1], 'prop', .064, .024), handL: { p: [.215, .800, -.005], f: [-.45, -.55, .70], n: [-1, 0, -.3], el: [1, .05, -.55] }, footL: FL(.12, .05), footR: FR(.12, -.03), lid: max(blink(t), .50 * toot, .55 * joy * .4), jaw: 3 * joy, hl: 'soft', hr: 'grip', mouth: on > .75 ? 'O' : 'A', T: [['horn', 'prop']], toot, notes: toot > .2 ? 1 : 0, notesAt: [0, .06, .42] }; } },
  drums: { at: [1.50, -1.02], yaw: -12, pose(t) {
    const B = beat(t), n = abs(sin(B * PI)), q = sin(B * PI / 2), T = [['kit', 'root', [0, 0, 0], [0, 0, 0]]], H = {};
    for (const s of [1, -1]) { const { p, h } = tipAt(s, t), d = nor([-s * .20, -.46 + .74 * h, .88]), c = p.map((v, i) => v - d[i] * .172); H[s] = hold(c, [-s * .22, -.30 + .45 * h, 1], [-s * .42, -1, 0], [s, -.45, -.35], undefined, .064, .026); T.push(['stick' + (s > 0 ? 0 : 1), 'root', c, aim(d, [0, 1, 0])]); }
    for (const [i, x, k] of [[0, .372, 'CC'], [1, -.372, 'RC']]) { let a = 9; for (const s of [1, -1]) for (let j = 0; j < 3; j++) { const e = tipAt(s, t - j * 2 * EI); if (e.hit === k) { a = min(a, e.v + j * 2 * EI); break; } } const w = a < 9 ? 9 * Math.exp(-a * 2.6) * sin(a * 19) : 0; T.push(['cym' + i, 'root', [x, .822, .600], [0, -13 + w, (i ? 5 : -5) + w * .5], .98]); }
    return { ...sit(t), hips: { p: [.006 * q, .478 + .004 * n, 0], r: [0, 2, 1.5 * q] }, chest: { r: [5 * q, 3 + 2 * n, 2.5 * q] }, head: { r: [9 * sin(B * PI / 4), 2 + 6 * n, 5 * q] }, handL: H[1], handR: H[-1], footL: { p: [.120, .07, .300], yaw: 12, kn: [.2, .5, 1] }, footR: { p: [-.105, .07 + .02 * max(0, q), .320], yaw: -10, kn: [-.2, .5, 1] }, lid: max(blink(t), .14), jaw: 2 + 2 * n, gaze: [0, 6], hl: 'grip', hr: 'grip', T, notes: 1, notesAt: [.26, 1.16, .30], notesIn: 'root' }; } },
  tricks: { at: [1.30, -.86], yaw: -10, pose(t) {
    const Dw = .34, F = .84, C = 2 * (Dw + F), H = C / 3, bs = []; /* three oranges, two hands */
    const hand = (s, ph) => { const k = ((ph % 1) + 1) % 1, d = Dw / H; let x, y; if (k < d) { const v = k / d; x = L(.235, .115, ss(0, 1, v)); y = .955 - .055 * sin(v * PI); } else { const v = (k - d) / (1 - d); x = L(.115, .235, ss(0, 1, v)); y = .955 + .010 * sin(v * PI); } return [s * x, y, .285]; };
    const hp = (s, tt) => hand(s, tt / H + (s > 0 ? 0 : .5));
    for (let i = 0; i < 3; i++) { const u = (t + i * H) % C, h2 = u >= C / 2, s = h2 ? -1 : 1, v = u - (h2 ? C / 2 : 0), t0 = t - v; if (v < Dw) { const p = hp(s, t); bs.push([p[0], p[1] + .052, p[2]]); } else { const k = (v - Dw) / F, a = hp(s, t0 + Dw - 1e-4), b = hp(-s, t0 + Dw + F + 1e-4); bs.push([L(a[0], b[0], k), L(a[1], b[1], k) + .052 + 4 * .285 * k * (1 - k) * 2.45, .285 + .02 * s * sin(k * PI)]); } }
    const hd = s => { const p = hp(s, t); return hold([p[0], p[1], p[2]], [-s * .30, .26, 1], [0, 1, -.26], [s, -.9, -.2], undefined, .070, -.012); }, m = bs.reduce((a, b) => b[1] > a[1] ? b : a);
    return { ...calm(t), hips: { p: [.008 * sin(t * 6), .750 + .004 * sin(t * 12), 0], r: [0, 0, 0] }, chest: { r: [0, -3, 0] }, head: { r: [16 * m[0], -13 - 5 * (m[1] - 1.3), 0] }, handL: hd(1), handR: hd(-1), footL: FL(.13), footR: FR(.13), lid: max(blink(t), .02), gaze: [12 * m[0], -14], jaw: 1, hl: 'open', hr: 'open', T: bs.map((b, i) => ['orange' + i, 'root', b, [t * 160 + i * 90, 40, 0], 1.0]) }; } },
};

/* ---------- Grandma and Grandpa ---------- */
const pair = (f, y0 = SOFA.yaw) => ({ grandpa: { at: seat(-1), yaw: y0, pose: t => f(t, 0) }, grandma: { at: seat(1), yaw: y0, pose: t => f(t + .35, 1) } });
const grand = {
  hi: pair((t, g) => { const { k, w } = wave(t, .5 + g * .5), P = sit(t, g * 2); return { ...P, chest: { r: [0, 1 - 2 * k, 1.5 * w] }, head: { r: [(g ? -5 : 5) * k, -2 * k, 3 * k + w] }, handR: LH(P.handR, { p: [-.305 - .02 * w, .965, .15], f: [-.10 - .34 * w, 1, .04], n: [.10, .05, 1], el: [-1, -.9, -.1] }, k), lid: max(blink(t, 4.1, g), .12), jaw: 1 + 2 * k, hr: k > .3 ? 'open' : 'soft' }; }),
  clap: pair((t, g) => { const w = beat(t) * 2 * PI, o = .040 + .085 * (.5 + .5 * cos(w)), k = sin(w / 4 + g), y = g ? .785 : .770; return { ...sit(t, g * 2), hips: { p: [.006 * k, .475 + .004 * abs(sin(w / 2)), 0], r: [0, -2, 1.5 * k] }, chest: { r: [2 * k, 2, 2.5 * k] }, head: { r: [6 * k + (g ? -6 : 8), 2 * abs(sin(w / 2)), 5 * k] }, handL: { p: [o, y, .285], f: [-.16, .80, .70], n: [-1, 0, .05], el: [1, -.8, -.1] }, handR: { p: [-o, y, .285], f: [.16, .80, .70], n: [1, 0, .05], el: [-1, -.8, -.1] }, lid: max(blink(t, 4.3, g), .14), jaw: 1.5 + 1.5 * abs(k), hl: 'open', hr: 'open' }; }),
  tea: pair((t, g) => { const u = (t + g * 3.6) % 7.2, k = key(u, [[.6, 0], [1.5, 1], [3.2, 1], [4.1, 0], [7.2, 0]]), th = key(u, [[1.4, 4], [2.1, 34], [3.0, 40], [3.4, 6]]), sc = [.075, .715, .245], nod = ss(4.4, 4.8, u) * (1 - ss(6.4, 6.9, u)); const M = [0, .078, .150], hi = [M[0], M[1] + .010 - .022 * cos(th * D), M[2] + .036 * cos(th * D)];
    const p0 = [sc[0] - .002, sc[1] + .046, sc[2]]; return { ...sit(t, g), chest: { r: [0, 2 - 3 * k, 0] }, head: { r: [(g ? -12 : 14) * nod + 2 * sin(t * 2.4) * nod, 6 - 10 * k - 4 * nod, 3 * sin(t * 1.9) * nod] }, lift: { a: p0, b: hi, k, th }, handL: hold([sc[0], sc[1] - .008, sc[2]], [-.75, .05, .65], [0, 1, 0], [1, -.4, -.2], undefined, .068, .010), lid: max(blink(t, 4.1, g), .85 * ss(1.4, 1.8, u) * (1 - ss(3.0, 3.4, u)), .12), jaw: -1 + 2.5 * nod * (.5 + .5 * sin(t * 9)), hl: 'cup', hr: 'grip', T: [['saucer' + g, 'root', sc, [0, 0, 0]], ['cup' + g, 'prop', [0, 0, 0], [0, 0, 0]]] }; }),
  cake: pair((t, g) => { const u = (t + g * 2.6) % 5.2, k = key(u, [[.4, 0], [1.0, 0], [1.9, 1], [2.3, 1], [3.1, 0], [5.2, 0]]), mm = ss(2.3, 2.7, u) * (1 - ss(4.6, 5.0, u)), pl = [.085, .660, .285]; return { ...sit(t, g), chest: { r: [0, 4 - 4 * k, 0] }, head: { r: [2 * sin(t * 3) * mm, 12 - 12 * k - 8 * mm, 5 * sin(t * 2.2) * mm] }, fork: { k, pl, dig: bump(u, .5, .6) }, handL: hold([pl[0] + .055, pl[1] - .012, pl[2]], [-.80, .05, .60], [0, 1, 0], [1, -.4, -.2], undefined, .060, .014), lid: max(blink(t, 4.4, g), .75 * mm, .12), jaw: 5 * bump(u, 1.6, .9) + 1.6 * mm * abs(sin(t * 7)), hl: 'cup', hr: 'grip', T: [['slice' + g, 'root', pl, [g ? -30 : 30, 0, 0], .90], ['fork' + g, 'prop', [0, 0, 0], [0, 0, 0]]], crumb: u > 1.1 && u < 2.2 }; }),
};
/* cups and forks go from the hand to the mouth, so their place depends on the head */
function toMouth(P) {
  if (P.lift) { const { a, b, k, th } = P.lift, m = at(solve({ ...P, handR: rest(-1, 0) }).head, b), p = L(a, m, k); P.prop = { p, r: aim(L([0, 1, 0], nor([0, cos(th * D), -sin(th * D)]), k), [0, 0, -1]) }; /* the ear of the cup looks to the right hand */ P.handR = hold([p[0] - .056, p[1] + .002, p[2] + .004], [.45, .12, .88], [.88, 0, -.45], [-1, -.55, -.1], undefined, .060, .028); }
  if (P.fork) { const { k, pl, dig } = P.fork, H = solve({ ...P, handR: rest(-1, 0) }).head, m = at(H, [.004, .080, .158]), tip = L([pl[0] - .020, pl[1] + .105 - .030 * dig, pl[2] + .01], m, k), F = nor(L([.72, -.52, .10], [.80, .36, -.48], k)), c = tip.map((v, i) => v - F[i] * .094); P.prop = { p: c, r: aim(F, L([0, .6, 1], [0, 1, .2], k)) }; const g = c.map((v, i) => v - F[i] * .050); P.handR = hold(g, L([.75, -.25, .60], [.62, .50, -.60], k), L([.20, -.90, -.35], [.62, -.10, -.60], k), [-1, -.6, -.1], undefined, .070, .018); }
  return P;
}
for (const n of ['tea', 'cake']) for (const w of ['grandma', 'grandpa']) { const a = grand[n][w], f = a.pose; a.pose = t => toMouth(f(t)); }

/* ---------- Ben and Amy ---------- */
const duo = f => ({ steve: { at: [1.90, .42], yaw: 12, pose: t => f(t, 0) }, liz: { at: [2.66, .30], yaw: -26, pose: t => f(t, 1) } });
const friends = {
  hi: duo((t, a) => hello(t, .2 + a * .5)),
  dance: duo((t, a) => ({ ...G.dance.pose(t + a * 2 * 60 / BPM + a * 4.6), notes: 0 })),
  sing: duo((t, a) => { const B = beat(t), q = sin(B * PI / 2 + a), la = .5 + .5 * sin(t * 6.1 + a), hi = ss(.2, .8, sin(t * .9 + a * 2)); return { ...calm(t, a), hips: { p: [.022 * q, .752 + .006 * abs(sin(B * PI)), 0], r: [5 * q, 0, 3 * q] }, chest: { r: [-3 * q, -5, -4 * q] }, head: { r: [4 * q + (a ? 10 : -10) * (1 - hi), -5 - 5 * hi, 7 * q] }, prop: { in: 'head', p: [-.012, .030, .205], r: aim([.18, .55, -.82], [0, .8, .55]) }, handR: hold([0, -.100, 0], [.92, .12, .36], [.30, -.30, -.90], [-1, -.9, 0], 'prop', .066, .026), handL: { p: L([.31, 1.00 + .04 * q, .20], [.36, 1.34, .13], hi), f: L([.75, .35, .55], [.55, .82, .10], hi), n: L([-.2, .95, .1], [-.3, .1, .95], hi), el: [1, -.8, -.2] }, hair: { r: [0, 0, 4 * q] }, footL: FL(.12, .03, 18, { pitch: 8 * max(0, sin(B * PI)) }), footR: FR(.12, -.01), lid: max(blink(t, 3.4, a), .55 * hi), jaw: 1 + 9 * la * (.55 + .45 * sin(t * 2.7)), hl: 'open', hr: 'grip', T: [['mic' + a, 'prop']], notes: 1 }; }),
  /* the same throw as in Musical Statues; Amy is a little later than Ben */
  streamers: duo((t, a) => { const q = a ? t + 2.8 * 60 / BPM : t, P = POSES[a ? 'liz' : 'steve'](q, 1), u = ((beat(q) + 4 * a) % 8) / 8; return { ...calm(t, a), ...P, jaw: 1 + 4 * ss(.26, .4, u) * (1 - ss(.7, .95, u)), hl: 'soft', hr: u > .24 && u < .9 ? 'open' : 'cup', rib: u }; }),
};

/* ---------- Tom ---------- */
const tom = {
  hi: { at: [-1.16, .56], yaw: 14, pose: t => hello(t, .15) },
  sandwich: { at: [-1.16, .56], yaw: 14, pose(t) {
    const u = t % 5.4, k = key(u, [[.3, 0], [1.1, 1], [1.7, 1], [2.4, 0], [5.4, 0]]), bite = bump(u, 1.05, .8), mm = ss(2.0, 2.4, u) * (1 - ss(4.8, 5.2, u)), w = sin(t * 8) * mm;
    return { ...calm(t), hips: { p: [.01 * sin(t * 4) * mm, .755, 0], r: [0, 0, 3 * sin(t * 2.6) * mm] }, chest: { r: [0, 1 - 3 * mm, -2 * sin(t * 2.6) * mm] }, head: { r: [3 * sin(t * 2.6) * mm, 5 + 5 * bite - 7 * mm, 5 * sin(t * 2.6) * mm] }, prop: { in: 'head', p: L([0, -.175, .235], [0, .020, .186], k), r: [0, L(24, -12, k), 0] }, handL: hold([.056, -.018, 0], [-.35, .40, 1], [-1, -.35, -.1], [.9, -.9, 0], 'prop', .064, .020), handR: hold([-.056, -.018, 0], [.35, .40, 1], [1, -.35, -.1], [-.9, -.9, 0], 'prop', .064, .020), lid: max(blink(t), .80 * mm, .4 * bite), gaze: [0, 10 * (1 - mm)], jaw: 1.4 * abs(w), hl: 'cup', hr: 'cup', mouth: k > .72 && u < 1.75 ? 'O' : 'A', T: [['sandwich', 'prop', [0, 0, 0], [0, 0, 0], 1.12]] }; } },
  bubbles: { at: [-1.16, .56], yaw: 26, pose(t) {
    const u = t % 6, k = key(u, [[.5, 0], [1.3, 1], [3.9, 1], [4.7, 0], [6, 0]]), blow = ss(1.6, 1.8, u) * (1 - ss(3.5, 3.8, u)), wow = ss(4.6, 5.0, u) * (1 - ss(5.7, 6, u)); const bt = [.105, .845, .235];
    return { ...calm(t), hips: { p: [0, .757, .01 * blow], r: [0, 2 * blow, 0] }, chest: { r: [0, -4 * ss(1.0, 1.5, u) * (1 - blow) * k + 3 * blow, 0] }, head: { r: [6 * wow, 7 * (1 - k) - 9 * wow, 6 * wow] }, prop: { in: 'head', p: L([-.060, -.150, .240], [0, -.046, .255], k), r: L([10, 24, 24], [0, 10, 4], k) }, handR: hold([0, -.060, 0], [.75, .30, .55], [.55, 0, -.80], [-1, -.9, 0], 'prop', .064, .024), handL: hold(bt, [-.45, .02, .9], [-.9, .05, -.45], [1, -.6, -.2], undefined, .070, .034), lid: max(blink(t), .30 * blow, .03), jaw: 3 * wow, hl: 'grip', hr: 'grip', mouth: k > .6 && u < 4.1 ? 'O' : 'A', T: [['wand', 'prop'], ['bottle', 'root', bt, [0, 0, 0]]], bubbles: blow > .2 ? 1 : 0 }; } },
  balloon: { at: [-1.16, .56], yaw: 12, pose(t) {
    const P = 1.9, u = t % P, v = u / P, fly = max(0, (v - .16) / .84), y = v < .16 ? 0 : 4 * fly * (1 - fly), push = 1 - ss(0, .16, v), dn = ss(.78, .96, v) * (1 - ss(.97, 1, v)), h = v < .16 ? L(-.03, .055, ss(0, .16, v)) : v < .5 ? L(.055, 0, ss(.16, .5, v)) : L(0, -.03, ss(.8, 1, v)), hop = bump(u, .20, .40);
    const by = 1.375 + (v < .16 ? h : L(.055, -.03, fly)) + .46 * y, hd = s => ({ p: [s * .125, 1.215 + h, .200], f: [s * .20, .55, .80], n: [-s * .15, .80, -.45], el: [s, -.9, 0] });
    return { ...calm(t), hips: { p: [0, .738 + .02 * (1 - dn) + .05 * hop, 0], r: [0, 0, 0] }, chest: { r: [0, -7, 2 * sin(t * 3.3)] }, head: { r: [3 * sin(t * 1.65), -13 - 7 * y, 0] }, handL: hd(1), handR: hd(-1), footL: FL(.12, .01, 16, { p: [.12, .07 + .05 * hop, .01], pitch: 14 * hop }), footR: FR(.12, .01, 16, { p: [-.12, .07 + .05 * hop, .01], pitch: 14 * hop }), lid: max(blink(t), .02), gaze: [0, -16], jaw: 3 * y, hl: 'open', hr: 'open', T: [['balloon', 'root', [.015 * sin(t * 1.65), by, .270], [t * 30, 6 * sin(t * 3), 9 * sin(t * 2.3)], .98]] }; } },
};

/* ---------- Rex the dog: a body, a head, a tail (and a hat) ---------- */
const rex = {
  hi: { at: [.72, .60], yaw: -16, body: 'dogsit', head: 'doghead', pose: t => ({ ...rex.hat.pose(t) }) },
  sleep: { at: [.44, .17], yaw: -52, body: 'doglie', head: 'dogdream', pose(t) { const b = sin(t * 1.5); return { breath: 1 + .022 * b, headP: [.205, .088 + .004 * b, .050], headR: [52, 14, -8], tailP: [-.315, .105, -.02], tailR: [-82 + 2 * sin(t * .8), 0, 96], zzz: 1 }; } },
  hat: { at: [.72, .60], yaw: -16, body: 'dogsit', head: 'doghead', hat: 1, pose(t) { const w = sin(t * 9), tl = ss(.3, .8, sin(t * .7)); return { breath: 1 + .012 * sin(t * 5), headP: [0, .400, .020], headR: [10 * sin(t * .6), -2 + 1.5 * sin(t * 5), 13 * tl], tailP: [0, .060, -.285], tailR: [30 * w, -58, 0] }; } },
  stand: { at: [.72, .58], yaw: -14, body: 'dogup', head: 'doghead', pose(t) { const w = sin(t * 3.1), h = abs(sin(t * 4.2)); return { breath: 1, y: .05 * h, sway: 5 * w, turn: 16 * sin(t * 1.1), headP: [0, .566, .034], headR: [8 * w, -12, -5 * w], tailP: [0, .130, -.100], tailR: [28 * sin(t * 11), -70, 0] }; } },
};
export const ACTS = { lucy, mum, dad, grand, friends, tom, rex };
/* who takes part in a step */
export const WHO = { lucy: ['lucy'], mum: ['mum'], dad: ['dad'], grand: ['grandma', 'grandpa'], friends: ['steve', 'liz'], tom: ['tom'], rex: [] };
export const actOf = (g, n, who) => WHO[g].length > 1 ? ACTS[g][n][who] : ACTS[g][n];
export { SIZE };
