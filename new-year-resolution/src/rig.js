/* One small skeleton for everybody (P.hs = size of the head). The same code poses the clay figures when they are sculpted
   (in Node) and when they move on the screen, so a frozen figure stands exactly as it was made. */
export const BONES = ['hips', 'chest', 'head', 'uarmL', 'farmL', 'handL', 'uarmR', 'farmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR', 'lidL', 'lidR', 'prop', 'hair', 'extra', 'eyeL', 'eyeR', 'jaw'];
export const BI = Object.fromEntries(BONES.map((b, i) => [b, i]));
export const DIM = { hipsY: .69, spine: .13, neck: .268, headS: 1.34, sw: .128, sy: .218, ua: .190, fa: .182, hw: .060, hy: -.03, th: .300, sh: .288, eye: [.0560, .163, .082], eyeR: .0430 };

const { sin, cos, sqrt, hypot } = Math;
export const mul = (a, b, o = new Float64Array(16)) => { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
export const at = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
export const dir = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]];
export const inv = m => { const o = new Float64Array(16), s2 = m[0] * m[0] + m[1] * m[1] + m[2] * m[2]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[j * 4 + i] = m[i * 4 + j] / s2; for (let i = 0; i < 3; i++) o[12 + i] = -(o[i] * m[12] + o[4 + i] * m[13] + o[8 + i] * m[14]); o[15] = 1; return o; };   // rotation, move and one scale
/* yaw about y, then pitch about x, then roll about z; degrees; pitch > 0 bends forward */
export const TR = (p, r = [0, 0, 0]) => { const d = Math.PI / 180, cy = cos(r[0] * d), sy = sin(r[0] * d), cx = cos(r[1] * d), sx = sin(r[1] * d), cz = cos(r[2] * d), sz = sin(r[2] * d); return Float64Array.of(cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz, 0, -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz, 0, sy * cx, -sx, cy * cx, 0, p[0], p[1], p[2], 1); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nor = a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const frame = (X, Y, Z, p) => Float64Array.of(X[0], X[1], X[2], 0, Y[0], Y[1], Y[2], 0, Z[0], Z[1], Z[2], 0, p[0], p[1], p[2], 1);

function limb(S, W, l1, l2, hint, sgn, out, a, b) {
  let v = sub(W, S), d = hypot(v[0], v[1], v[2]), over = d / (l1 + l2); const u = nor(v), dd = Math.min(d, (l1 + l2) * .9985);
  if (d > dd) W = [S[0] + u[0] * dd, S[1] + u[1] * dd, S[2] + u[2] * dd];
  const k = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd), h = sqrt(Math.max(0, l1 * l1 - k * k)), hd = dot(hint, u), pole = nor([hint[0] - u[0] * hd, hint[1] - u[1] * hd, hint[2] - u[2] * hd]);
  const E = [S[0] + u[0] * k + pole[0] * h, S[1] + u[1] * k + pole[1] * h, S[2] + u[2] * k + pole[2] * h];
  const X = nor(cross(u, [-pole[0] * sgn, -pole[1] * sgn, -pole[2] * sgn]));
  const Y1 = nor(sub(S, E)), Y2 = nor(sub(E, W)); out[a] = frame(X, Y1, cross(X, Y1), S); out[b] = frame(X, Y2, cross(X, Y2), E); out.reach = Math.max(out.reach || 0, over); return W;
}
/* pose = { hips:{p,r}, chest:{r}, head:{r}, prop:{in,p,r}, handL/R:{in,p,f,n,el}, footL/R:{p,yaw,pitch,kn}, lid:[l,r], hair:{r}, extra:{r}, gaze:[x,y] } */
export function solve(P, D = DIM) {
  const o = {}, root = TR([0, 0, 0]); o.root = root;
  const H = o.hips = TR(P.hips.p, P.hips.r), C = o.chest = mul(H, TR([0, D.spine, 0], P.chest.r)), He = o.head = mul(mul(C, TR([0, P.neck ?? D.neck, 0], P.head.r)), Float64Array.of(P.hs || D.headS, 0, 0, 0, 0, P.hs || D.headS, 0, 0, 0, 0, P.hs || D.headS, 0, 0, 0, 0, 1));
  o.hair = mul(He, TR([0, .14, -.07], (P.hair || {}).r)); o.jaw = mul(He, TR([0, .105, .005], [0, P.jaw || 0, 0])); 
  const pr = P.prop; o.prop = pr ? mul(o[pr.in || 'root'], TR(pr.p, pr.r)) : root;
  o.extra = P.extra && P.extra.in ? mul(o[P.extra.in], TR(P.extra.p, P.extra.r)) : mul(H, TR([0, 0, 0], (P.extra || {}).r));
  for (const s of ['L', 'R']) {
    const x = s === 'L' ? 1 : -1, h = P['hand' + s], f = P['foot' + s], sh = at(C, [x * D.sw, D.sy + (h.up || 0), h.fw || 0]);
    const M = o[h.in || 'root'], w = at(M, h.p), W = limb(sh, w, D.ua, D.fa, dir(C, h.el || [x * .5, -.4, -1]), -1, o, 'uarm' + s, 'farm' + s);
    const Y = nor(dir(M, h.f).map(v => -v)), pn = dir(M, h.n).map(v => v * -x), X = nor(sub(pn, Y.map(v => v * dot(pn, Y)))); o['hand' + s] = frame(X, Y, cross(X, Y), W);
    const hj = at(H, [x * D.hw, D.hy, 0]), A = limb(hj, f.p, D.th, D.sh, f.kn || [x * .15, 0, 1], 1, o, 'thigh' + s, 'shin' + s); o['foot' + s] = mul(TR(A), TR([0, 0, 0], [f.yaw || 0, f.pitch || 0, f.roll || 0]));
    const lid = P.lid || 0, e = [x * D.eye[0], D.eye[1], D.eye[2]], g = P.gaze || [0, 0];
    o['lid' + s] = mul(He, TR(e, [x * 6, -44 + lid * 78, x * (P.lidRoll || 0)])); o['eye' + s] = mul(He, TR(e, [x * 4 + g[0], g[1], 0]));
  }
  return o;
}

/* the dog has the same number of bones, but walks on four of them: front legs = arms, back legs = legs, tail = hair, ears = lids are its own */
export const DOG = { len: .235, y: .345, ua: .125, fa: .130, th: .130, sh: .135 };
export function solveDog(P) {
  const o = {}, root = o.root = TR([0, 0, 0]), H = o.hips = TR(P.hips.p, P.hips.r), C = o.chest = mul(H, TR([0, .012, DOG.len], P.chest.r)); o.head = mul(C, TR([0, .115, .085], P.head.r)); o.jaw = mul(o.head, TR([0, .005, .05], [0, P.jaw || 0, 0])); o.hair = mul(H, TR([0, .055, -.105], P.tail || [0, 0, 0])); o.prop = root; o.extra = mul(o.head, TR([0, .1, 0], [0, 0, 0]));
  for (const s of ['L', 'R']) { const x = s === 'L' ? 1 : -1, f = P['f' + s], b = P['b' + s], sh = at(C, [x * .062, -.045, .015]), W = limb(sh, f.p, DOG.ua, DOG.fa, [0, 0, -1], 1, o, 'uarm' + s, 'farm' + s); o['hand' + s] = mul(TR(W), TR([0, 0, 0], [0, f.pitch || 0, 0])); const hj = at(H, [x * .058, -.030, -.045]), A = limb(hj, b.p, DOG.th, DOG.sh, [0, 0, 1], 1, o, 'thigh' + s, 'shin' + s); o['foot' + s] = mul(TR(A), TR([0, 0, 0], [0, b.pitch || 0, 0]));
    const e = [x * .043, .062, .062]; o['eye' + s] = mul(o.head, TR(e, [x * 14, 0, 0])); o['lid' + s] = mul(o.head, TR([x * .062, .118, -.005], [x * (P.ear || 0), 0, x * -(P.flop || 0)])); }
  return o;
}
