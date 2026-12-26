/* The children of the cards, one by one. */
import { Fig, MAT, PAT } from './human.js';
import { BIND, DOGBIND } from '../src/poses.js';
import { solveDog, DIM } from '../src/rig.js';
import { sph, ell, cap, chain, tube, curve, box, tor, cyl, rot, both, cut, uni, above, below, grow, shell, noise, rnd, ss, mix, rgb, cmix, smin, smax, clamp } from './sdf.js';
const { sin, cos, PI, abs, atan2, hypot, max, min, sqrt } = Math;
const SK = { a: '#f4c9a9', b: '#ecb996', c: '#f8d4ba', d: '#d99f78' };
const two = (o, k) => (s => typeof o === 'function' ? o(s) : o)(k);
/* colour of the hair: darker near the skin, light on the locks */
const locks = (f, a, b, fy = 7, bias = .1) => (X, Y, Z) => { const [x, y, z] = f.loc('head', X, Y, Z); return cmix(rgb(a), rgb(b), ss(-.3, .55, noise(x * 30, y * fy, z * 30) + bias + (y - .22) * 1.2)); };
const hairOf = (f, a, b, o = {}) => f.part({ name: 'hair', mat: MAT.hair, soft: 1.4, cw: .15, vox: .0054, tris: 7000, k: .012, tau: .05, col: locks(f, a, b, o.fy, o.bias), ...o });
const hands = (f, sk, o = {}) => { for (const s of ['L', 'R']) f.arm(s, { skin: sk, curl: [20, 24, 28, 32], spread: 4, thumb: [.7, .7, .4], tris: 1900, ...o, ...(o[s] || {}) }); };
/* a boy's soft fringe to one side + short sides */
const boyHair = (h, seed, o = {}) => { const R = rnd(seed), lift = o.lift ?? 0; for (let i = 0; i < 22; i++) { const u = i / 21, x = -.11 + .22 * u, s = o.side ?? -.030; h.add('head', tube([[x * .55 + s * .6, .346 - abs(x) * .30, -.03], [x * .8 + s * 1.1, .364 + lift - abs(x) * .42 + .008 * R(), .055], [x * 1.02 + s, .322 + lift - abs(x) * .32, .132 - abs(x) * .48], [x * 1.06 + s * .4, .285 - abs(x) * .20 - .016 * R(), .146 - abs(x) * .55]], [.017, .021, .017, .004]), .009); }
  for (let i = 0; i < 24; i++) { const u = abs(i / 23 * 2 - 1), a = PI * (.42 + 1.16 * i / 23), r = .140, y = mix(.100, .178, ss(.70, 1, u)) - .012 * (i % 2); h.add('head', tube([[r * .72 * sin(a), .322, r * .72 * cos(a) - .012], [r * 1.05 * sin(a), .238, r * 1.03 * cos(a) - .012], [r * 1.045 * sin(a), y, r * 1.06 * cos(a) - .014]], [.02, .021, .006]), .012); } };
/* a girl's fringe: straight locks over the forehead */
const fringe = (h, o = {}) => { const n = o.n ?? 9, t = o.t ?? .002; for (let i = 0; i < n; i++) { const x = -.088 + i * .176 / (n - 1); h.add('head', tube([[x * .4 + t, .340 - abs(x) * .3, .05], [x * .92 + t * .5, .302 - abs(x) * .12, .118 - abs(x) * .35], [x * 1.10 - t, (o.y ?? .240) + abs(x) * .05 - .004 * (i % 2), .143 - abs(x) * .55]], [.012, .0168, .0070]), .010); } };

export const CAST = {
  /* tidy my room, eat more fruit */
  mia() {
    const f = new Fig('mia', BIND()), sk = SK.b, a = '#3b2622', b = '#74493a';
    f.head({ skin: sk, hair: a, mouth: 'open', mw: .036, mh: .029, teeth: .0085, iris: '#5a3a2a', lash: 1, browCol: '#4a2f28', browW: .85, blush: 1.1 }); hands(f, sk);
    const h = hairOf(f, a, b, { tris: 7600 }); f.scalp(h, { g: .014, f: [0, .100, .122, .110, .140, .110], nape: .010 }); fringe(h, { y: .244 });
    for (const x of [1, -1]) { h.add('head', tube([[x * .100, .285, .055], [x * .131, .205, .062], [x * .132, .125, .056], [x * .126, .085, .054]], [.016, .014, .010, .003]), .008); const R = rnd(x > 0 ? 5 : 9); for (let i = 0; i < 20; i++) { const q = i * 2.4, y = 1 - 2 * (i + .5) / 20, r = sqrt(1 - y * y); h.add('head', rot(tor(0, 0, 0, .021, .0115, 'z', 1.3), [q * 57, R() * 80, R() * 90], [x * .108 + r * cos(q) * .030, .352 + y * .028, -.030 + r * sin(q) * .030]), .006); } h.add('head', sph(x * .108, .352, -.030, .038), .01); } f.strands(h, .0018, 26, 5);
    const t = f.part({ name: 'ties', mat: MAT.felt, vox: .004, tris: 700, k: .002, col: '#d9a441' }); for (const x of [1, -1]) t.add('head', rot(tor(0, 0, 0, .029, .0085), [0, 0, x * -28], [x * .092, .322, -.028]));
    f.shirt({ col: '#c9594f', pat: PAT.stripes, over: .070, hem: -.05, sleeve: .50, w: .012, flare: .012, sr: .050, tris: 3600 }); f.collar({ col: '#efe6d6', r: .0085, R: .0525 });
    f.trousers({ col: '#5579a6', r: [.070, .051, .043], hem: -.238, tris: 3800 }); f.shoes({ col: '#e2b24a', laces: '#fbf5ea' }); return f;
  },
  /* read more books, be kind to my brother */
  tom() {
    const f = new Fig('tom', BIND()), sk = SK.a, a = '#6b3a26', b = '#a8683f';
    f.head({ skin: sk, hair: a, mouth: 'smile', mw: .034, iris: '#4f6f58', browCol: '#5b3222' }); hands(f, sk, { curl: [30, 32, 36, 40] });
    const h = hairOf(f, a, b); f.scalp(h, { g: .016, f: [0, .095, .120, .116, .140, .112], nape: .006 }); boyHair(h, 23); f.strands(h, .0022, 24, 5);
    const g = f.part({ name: 'glasses', mat: MAT.gloss, vox: .0030, tris: 1500, k: .003, col: '#3f4f6b' }); for (const x of [1, -1]) { g.add('head', rot(tor(0, 0, 0, .0445, .0042, 'z'), [x * 12, 2, 0], [x * .0555, .158, .1370])); g.add('head', tube([[x * .099, .166, .124], [x * .126, .170, .070], [x * .131, .166, .000]], .0036, 4)); } g.add('head', tube([[-.014, .166, .146], [0, .171, .149], [.014, .166, .146]], .0036, 4));
    f.shirt({ col: '#4c8a72', pat: PAT.knit, mat: MAT.felt, over: .073, hem: -.075, sleeve: 1.74, w: .016, flare: .008, sr: .055, tris: 4600, fold: .0042 }); f.collar({ col: '#3f7561', r: .0115, R: .0535 }); const rb = f.part({ name: 'rib', mat: MAT.felt, vox: .0052, tris: 1500, k: .010, col: '#3f7561' }); for (const s of ['L', 'R']) rb.add('farm' + s, tor(0, -.128, 0, .0325, .0105, 'y', 1.6), .004);
    f.trousers({ col: '#b7986e', mat: MAT.cloth, r: [.072, .053, .046], hem: -.245, tris: 3800 }); f.shoes({ col: '#7d4d3a', laces: '#f3e3c4' }); return f;
  },
  /* brush my teeth, go to bed early: pyjamas */
  leo() {
    const f = new Fig('leo', BIND()), sk = SK.c, a = '#bf8a3c', b = '#ecc47c';
    f.head({ skin: sk, hair: a, mouth: 'smile', mw: .034, iris: '#4f7f9c', browCol: '#a8742f', soft: 0 }); hands(f, sk, { R: { curl: [58, 60, 62, 64], spread: 1, thumb: [.9, .7, .1], thumb2: [.022, .012, -.012] } });
    const h = hairOf(f, a, b, { bias: .2 }); f.scalp(h, { g: .016, f: [0, .095, .120, .116, .140, .112], nape: .006 }); boyHair(h, 41, { side: .026, lift: .010 }); const R = rnd(3); for (let i = 0; i < 9; i++) h.add('head', tube([[-.05 + i * .012, .345, -.05], [-.06 + i * .015, .385 + .014 * R(), -.055], [-.075 + i * .019, .402 + .02 * R(), -.075 - .02 * R()]], [.016, .012, .002]), .008); f.strands(h, .0022, 24, 5);
    f.shirt({ col: '#7fa6cf', pat: PAT.dots, over: .076, hem: -.105, sleeve: 1.72, w: .018, flare: .018, sr: .056, cuffw: .004, tris: 4600 }); f.points({ col: '#5f86b4' }); const bt = f.part({ name: 'buttons', mat: MAT.gloss, vox: .004, tris: 300, col: '#f6efe2', k: 0 }); for (const y of [.185, .120, .055, -.010]) bt.add('chest', sph(0, y, .1055 - abs(y - .08) * .06, .0088));
    f.trousers({ col: '#7fa6cf', pat: PAT.dots, mat: MAT.cloth, r: [.076, .060, .056], g: .012, hem: -.238, calf: .004, tris: 3800 }); f.shoes({ col: '#d98a7c', mat: MAT.felt, sole: '#efe0c8', closed: 0, toe: .006 }); return f;
  },
  /* learn to swim */
  ann() {
    const f = new Fig('ann', BIND()), sk = SK.c;
    f.head({ skin: sk, hair: '#8a5a3c', mouth: 'open', mw: .038, mh: .031, teeth: .0085, iris: '#4f7f6c', lash: 1, browCol: '#8a5a3c', browW: .85, blush: 1.2 }); hands(f, sk, { curl: [10, 12, 14, 18], spread: 3 });
    const c = f.part({ name: 'hair', mat: MAT.gloss, vox: .0052, tris: 2400, k: .01, col: (X, Y, Z) => { const [x, y, z] = f.loc('head', X, Y, Z); return abs(abs(x) - .062) < .0105 ? rgb('#f7efe0') : rgb('#cf5f58'); } }); c.add('head', cut(ell(0, .206, -.014, .140, .147, .152), (x, y, z) => y - .205 - z * .30, .006));
    const g = f.part({ name: 'goggles', mat: MAT.rubber, vox: .0040, tris: 1500, k: .005, col: '#3a4a6e' }); for (const x of [1, -1]) g.add('head', rot(tor(0, 0, 0, .0285, .0085, 'z', 1.3), [x * 18, -34, 0], [x * .043, .287, .108])); g.add('head', cap([-.012, .291, .120], [.012, .291, .120], .006)); g.add('head', both(shell(ell(0, .206, -.014, .1425, .1495, .1545), .0035), (x, y, z) => abs(y - .262 - z * .18) - .0085, .003), .003);
    const gl = f.part({ name: 'glass', mat: MAT.screen, vox: .0044, tris: 500, k: 0, col: '#8fcfe0' }); for (const x of [1, -1]) gl.add('head', rot(ell(0, 0, 0, .027, .027, .010), [x * 18, -34, 0], [x * .043, .287, .108]));
    const s = f.part({ name: 'suit', mat: MAT.cloth, pat: 0, vox: .0056, tris: 3000, k: .03, col: (X, Y, Z) => { const [x, y] = f.loc('chest', X, Y, Z); return abs(y - .07 - .02 * sin(x * 60)) < .011 ? rgb('#f7efe0') : rgb('#3f9a9a'); } }); f.torso(s, .009); s.sub('chest', cap([0, .20, .09], [0, .40, .03], .050, .09), .008).sub('chest', cap([0, .20, -.10], [0, .40, -.04], .055, .10), .008); for (const q of [1, -1]) { s.sub('chest', cap([q * .118, .205, 0], [q * .3, .2, 0], .050, .08), .008); s.sub('hips', rot(ell(0, 0, 0, .080, .110, .3), [0, 0, q * 34], [q * .125, -.085, 0]), .008); } 
    const bd = f.part({ name: 'body', mat: MAT.skin, vox: .0062, tris: 1500, k: .03, col: sk }); f.torso(bd, .001); f.legs({ skin: sk }); const ft = f.part({ name: 'feet', mat: MAT.skin, vox: .005, tris: 900, k: .015, col: sk }); for (const q of ['L', 'R']) ft.add('foot' + q, cap([0, -.038, -.02], [0, -.050, .092], .028, .020, 1)).add('foot' + q, ell(0, -.052, .098, .034, .015, .030)); return f;
  },
  /* walk my dog */
  dan() {
    const f = new Fig('dan', BIND()), sk = SK.d, a = '#2a1c1b', b = '#4f3630';
    f.head({ skin: sk, hair: a, mouth: 'open', mw: .036, mh: .029, teeth: .0085, iris: '#4a2f22', browCol: '#2a1c1b', blush: .9 });
    f.glove('L', { col: '#d9a441', curl: [16, 18, 20, 24], spread: 1, tris: 1700 }); f.glove('R', { col: '#d9a441', curl: [62, 62, 62, 60], spread: 0, thumb: [.8, .7, .1], thumb2: [.022, .012, -.012], tris: 1700 });
    const h = hairOf(f, a, b, { tris: 3200 }); f.scalp(h, { g: .012, f: [0, .095, .118, .116, .140, .112], nape: .004 }); for (let i = 0; i < 9; i++) { const x = -.08 + i * .02; h.add('head', tube([[x, .300, .100 - abs(x) * .4], [x * 1.1 + .012, .262, .137 - abs(x) * .5], [x * 1.12 + .022, .232 + abs(x) * .1, .146 - abs(x) * .6]], [.012, .013, .004]), .008); } f.strands(h, .0020, 24, 6);
    const zig = (X, Y, Z) => { const [x, y, z] = f.loc('head', X, Y, Z), q = atan2(x, z) * 11, e = abs(y - .318 - .012 * abs(((q / PI) % 2 + 2) % 2 - 1) * 2); return e < .0085 ? rgb('#f4ead6') : rgb('#3f7f7a'); }, k = f.part({ name: 'hat', mat: MAT.felt, vox: .0052, tris: 3000, k: .012, col: zig }); k.add('head', both(ell(0, .235, -.018, .156, .168, .166), (x, y, z) => .262 - z * .10 - y, .006)); k.disp((X, Y, Z, d) => { const [x, y, z] = f.loc('head', X, Y, Z); return .0016 * sin(atan2(x, z + .018) * 46) * ss(.02, .08, hypot(x, z)); });
    const cf = f.part({ name: 'hatcuff', mat: MAT.felt, vox: .0052, tris: 2000, k: .008, col: '#f1e6d0' }); cf.add('head', both(shell(ell(0, .235, -.018, .162, .172, .172), .0095), (x, y, z) => abs(y - .272 + z * .10) - .024, .010)); cf.disp((X, Y, Z) => { const [x, y, z] = f.loc('head', X, Y, Z); return .0022 * sin(atan2(x, z + .018) * 40); }); const pp = f.part({ name: 'pompom', mat: MAT.felt, vox: .0052, tris: 1300, k: .004, col: '#f1e6d0' }); pp.add('head', sph(0, .428, -.026, .036)); pp.disp((x, y, z) => .010 * noise(x * 70, y * 70, z * 70));
    /* a quilted jacket */
    f.shirt({ name: 'jacket', col: '#cf6b3a', over: .086, hem: -.085, sleeve: 1.76, w: .022, g: .022, flare: .010, sr: .066, tris: 6200, fold: .002, after: p => p.disp((x, y, z) => -.0085 * abs(sin(y * 34)) ** .6 + .004) }); f.part({ name: 'zip', mat: MAT.metal, vox: .0042, tris: 400, k: .002, col: '#e9e1d2' }).add('chest', tube([[0, .235, .112], [0, .12, .134], [0, 0, .128], [0, -.10, .124]], .0045, 6));
    const sc = f.part({ name: 'scarf', mat: MAT.felt, vox: .0052, tris: 2600, k: .012, col: '#8a3f52' }); for (const [y, r, t] of [[.262, .080, 14], [.232, .098, 20], [.288, .070, 8]]) sc.add('chest', rot(tor(0, 0, 0, r, .0225, 'y'), [r * 900, t, 4], [0, y, .004]), .012); sc.add('chest', tube([[.045, .235, .110], [.058, .16, .155], [.060, .06, .162], [.062, -.01, .152]], [.022, .026, .028, .028], 6), .012); sc.disp((x, y, z) => .004 * noise(x * 30, y * 60, z * 30));
    f.trousers({ col: '#4f5f86', r: [.075, .056, .050], g: .012, hem: -.195, tris: 3600 }); const bo = f.shoes({ col: '#7a4a35', mat: MAT.rubber, sole: '#efe0c8', high: .085, closed: 1, toe: .006, tris: 2200 }); for (const s of ['L', 'R']) bo.add('foot' + s, cap([0, .10, -.012], [0, -.02, -.006], .052, .046), .02); const fr = f.part({ name: 'fur', mat: MAT.felt, vox: .0052, tris: 1400, k: .004, col: '#f1e6d0' }); for (const s of ['L', 'R']) fr.add('foot' + s, tor(0, .125, -.012, .052, .017)); fr.disp((x, y, z) => .005 * noise(x * 80, y * 80, z * 80)); return f;
  },
  /* the little brother */
  bro() {
    const f = new Fig('bro', { ...BIND(), hs: 1.46 }), sk = SK.a, a = '#7a4429', b = '#b9784a';
    f.head({ skin: sk, hair: a, mouth: 'open', mw: .034, mh: .028, teeth: .008, iris: '#4f6f58', browCol: '#6b3a26', fat: .006, blush: 1.3 }); hands(f, sk, { size: 1.0 });
    const h = hairOf(f, a, b, { tris: 6400 }), R = rnd(11); f.scalp(h, { g: .010, f: [0, .100, .118, .116, .140, .112], nape: .0 }); for (let i = 0; i < 84; i++) { const v = i / 84, y = 1 - v * 1.12, r = sqrt(max(0, 1 - y * y)), q = i * 2.39996, dx = r * cos(q), dz = r * sin(q); if (dz > .45 && y < .42) continue; const w = .017 + .008 * R(); h.add('head', rot(tor(0, 0, 0, w * .62, w * .50, 'z', 1.5), [q * 57 + R() * 90, R() * 90, 0], [dx * .132, .205 + y * .142, -.018 + dz * .146]), .006); }
    f.shirt({ col: '#e0b04c', over: .074, hem: -.07, sleeve: .55, w: .018, flare: .014, sr: .053, tris: 3400 }); f.collar({ col: '#c98f35', r: .009, R: .053 }); f.part({ name: 'star', mat: MAT.felt, vox: .004, tris: 500, k: .001, col: '#5f86b4' }).add('chest', (x, y, z) => { const a0 = atan2(x, y - .115), r = hypot(x, y - .115), q = abs(((a0 / (2 * PI / 5)) % 1 + 1.5) % 1 - .5) * 2; return max(r - mix(.021, .046, q ** 1.4), abs(z - .100) - .010) * .7; });
    f.trousers({ col: '#5f7f9f', mat: MAT.cloth, r: [.074, .060, .054], g: .012, hem: .10, hemL: -.02, hemR: -.02, tris: 2600 }); f.legs({ skin: sk }); f.shoes({ col: '#b9544c', laces: '#fbf5ea' }); return f;
  },
  /* By Lulu */
  lulu() {
    const f = new Fig('lulu', BIND()), sk = SK.c, a = '#b34a26', b = '#e8874a';
    f.head({ skin: sk, hair: a, mouth: 'smile', mw: .034, iris: '#4f7f5c', lash: 1, lip: '#cf6a66', browCol: '#a04a28', browW: .8, blush: 1.2 }); hands(f, sk, { curl: [24, 26, 30, 34] });
    const h = hairOf(f, a, b, { tris: 9000, vox: .0056, fy: 5, bias: .2 }); f.scalp(h, { g: .017, f: [0, .100, .125, .106, .132, .110], nape: .02 }); fringe(h, { t: .012 });
    h.add('head', ell(0, .09, -.085, .120, .17, .066), .03); h.add('hair', ell(0, -.16, -.040, .122, .14, .050), .03); for (let i = 0; i < 9; i++) { const x = -.12 + i * .030, w = (i % 2 ? 1 : -1) * .008; h.add('hair', tube([[x, -.04, -.03], [x * 1.05 + w, -.16, -.045], [x * 1.05 - w, -.25, -.04], [x * 1.0, -.315 - .010 * (i % 2), -.030]], [.028, .029, .024, .008]), .012); } for (const x of [1, -1]) { h.add('head', tube([[x * .06, .325, .03], [x * .125, .245, .055], [x * .138, .13, .045], [x * .134, .02, .040]], [.018, .024, .027, .025]), .016); h.add('hair', tube([[x * .134, -.10, .096], [x * .138, -.18, .100], [x * .122, -.265, .104]], [.025, .025, .009]), .012); } f.strands(h, .0028, 26, 3);
    const cl = f.part({ name: 'clip', mat: MAT.gloss, vox: .0036, tris: 500, k: .002, col: '#8b6bb0' }); cl.add('head', rot(uni(ell(-.018, 0, 0, .017, .012, .006), ell(.018, 0, 0, .017, .012, .006)), [44, -20, 24], [.104, .285, .092])).add('head', sph(.104, .285, .094, .007));
    f.shirt({ name: 'top', col: '#4f9a63', hem: .035, sleeve: .62, sflare: .006, w: .006, sr: .049, tris: 3200, neck: .046 }); f.collar({ col: '#f1e8d6', r: .0080, R: .0535 }); f.skirt({ col: '#a98bc9', top: .060, hem: -.265, R: .200, pleats: 11, A: .012, tris: 3800 }); f.belt({ col: '#8b6bb0', y: .054, h: .012, g: .004, mat: MAT.cloth });
    const lg = f.legs({ skin: '#f3ead9', mat: MAT.cloth }); lg.disp(() => -.003); f.shoes({ col: '#8b6bb0', mat: MAT.gloss, sole: '#6b4f8c', high: -.020 }); return f;
  },
  mum() {
    const f = new Fig('mum', { ...BIND(), hs: 1.10, neck: .285 }), sk = SK.a, a = '#7a3f28', b = '#b36a42';
    f.head({ skin: sk, hair: a, mouth: 'smile', mw: .038, iris: '#5f7d62', lash: 1, lip: '#c4625f', browCol: '#6b3a28', browW: .75, blush: .9, chin: .004 }); hands(f, sk, { curl: [14, 18, 22, 26] });
    const h = hairOf(f, a, b, { tris: 7000, fy: 5 }); f.scalp(h, { g: .016, f: [.012, .102, .125, .108, .150, .110], nape: .012 }); for (const [s, q] of [[1, .012], [-1, .020]]) h.add('head', tube([[q, .338, .055], [q + s * .055, .315, .105], [s * .112, .245, .092], [s * .134, .165, .040], [s * .100, .130, -.060]], [.016, .024, .026, .024, .016]), .014); const R = rnd(8); for (let i = 0; i < 26; i++) { const q = i * 2.4, y = 1 - 2 * (i + .5) / 26, r = sqrt(1 - y * y); h.add('head', rot(tor(0, 0, 0, .024, .0125, 'z', 1.3), [q * 57, R() * 80, R() * 90], [r * cos(q) * .036, .330 + y * .032, -.130 + r * sin(q) * .034]), .006); } h.add('head', sph(0, .330, -.130, .044), .01); f.strands(h, .0022, 26, 4);
    f.shirt({ name: 'jumper', col: '#d7b48a', mat: MAT.felt, pat: PAT.knit, over: .072, hem: -.05, sleeve: 1.74, w: .006, flare: .006, sr: .052, tris: 4200, neck: .046 }); f.collar({ col: '#c39f74', r: .011, R: .0540 }); f.skirt({ col: '#5f6f9c', top: .03, hem: -.42, R: .185, pleats: 7, A: .009, tris: 3600 }); f.legs({ skin: '#5a4a5c', mat: MAT.cloth }); f.shoes({ col: '#7a4a4a', mat: MAT.gloss, sole: '#5a3535', high: -.022 }); return f;
  },
  /* Betsy in her blue blanket: a head and a bundle that hangs on the chest bone */
  betsy() {
    const f = new Fig('betsy', { ...BIND(), hs: 1.34, neck: .205 }), sk = SK.c, a = '#dba552', b = '#f6dc9c'; f.floor = false;
    f.head({ skin: sk, hair: a, mouth: 'smile', mw: .026, my: .078, iris: '#4f7f9c', browCol: '#d9b06a', browW: .7, fat: .012, blush: 1.7, tris: 5200 });
    const h = hairOf(f, a, b, { tris: 2600, bias: .3 }); f.scalp(h, { g: .006, f: [0, .105, .110, .126, .165, .118], nape: -.004 }); for (let i = 0; i < 9; i++) { const x = -.05 + i * .0125; h.add('head', tube([[x * .5, .345, -.01], [x * .8 + .010, .352 - abs(x) * .3, .050], [x * 1.0 + .024, .322 - abs(x) * .3, .092]], [.013, .013, .003]), .008); } f.strands(h, .0016, 26, 6);
    const B = (X, Y, Z) => { const [x, y, z] = f.loc('chest', X, Y, Z); return cmix(rgb('#5f93c6'), rgb('#86b4dc'), .5 + .5 * noise(x * 8, y * 14, z * 8)); }, w = f.part({ name: 'blanket', mat: MAT.felt, vox: .0066, tris: 5200, k: .03, col: B }); w.add('chest', ell(0, -.02, -.004, .150, .245, .125)).add('chest', ell(0, -.235, .0, .100, .110, .088), .06).add('chest', cut(ell(0, .330, -.052, .222, .235, .190), ell(0, .385, .075, .186, .222, .190), .018), .04);
    w.add('chest', tube([[-.150, .16, .060], [-.07, .075, .128], [.05, -.02, .142], [.135, -.10, .095]], [.016, .020, .020, .012], 6), .016); w.disp((x, y, z) => .0065 * noise(x * 10 + y * 8, y * 13 - x * 7, z * 11)); const tr = f.part({ name: 'hem', mat: MAT.felt, vox: .0052, tris: 1500, k: .004, col: '#f4ead6' }); tr.add('chest', both(shell(ell(0, .385, .070, .196, .232, .190), .0100), (x, y, z) => abs(z - .070) - .014, .010), .004).int('chest', (x, y, z) => .185 - y, .01); return f;
  },
  dog() {
    const f = new Fig('dog', DOGBIND(), solveDog), W = rgb('#f3e6d2'), O = rgb('#c9834a'), D = rgb('#2b2226'); f.box = [-.4, -.05, -.4, .4, .9, .7];
    const fur = (X, Y, Z) => { const [x, y, z] = f.loc('head', X, Y, Z), H = f.loc('hips', X, Y, Z), hd = hypot(x, y - .05, z - .02) < .16 && y > -.05; if (hd) { const pt = ss(.020, .034, abs(x) + .10 * max(0, .03 - y)) * ss(.105, .085, z + .3 * max(0, .06 - y)); return cmix(W, O, pt * ss(-.02, .02, y)); } const s = ss(-.02, .10, noise(H[0] * 7 + 4, H[1] * 8, H[2] * 6 + 1.5) + .16) * ss(-.07, .0, H[1]); return cmix(W, O, s); };
    const p = f.part({ name: 'fur', mat: MAT.felt, vox: .0056, tris: 8600, k: .03, tau: .025, soft: 1.1, col: fur });
    p.add('hips', ell(0, 0, -.03, .082, .088, .105), .05).add('chest', ell(0, .002, -.045, .088, .097, .115), .06).add('chest', cap([0, .02, .02], [0, .115, .085], .062, .058), .05).add('head', ell(0, .058, .005, .088, .082, .084), .04).add('head', cap([0, .024, .060], [0, .018, .118], .044, .034), .035).add('hair', tube([[0, 0, .01], [0, .055, -.045], [0, .135, -.055], [0, .185, -.030]], [.022, .024, .021, .009], 6), .02);
    for (const s of ['L', 'R']) { const x = s === 'L' ? 1 : -1; p.add('uarm' + s, cap([0, .02, 0], [0, -.125, 0], .040, .028), .04).add('farm' + s, cap([0, 0, 0], [0, -.130, 0], .028, .025), .02).add('hand' + s, ell(0, -.012, .016, .031, .026, .042), .02).add('thigh' + s, cap([0, .0, 0], [0, -.130, 0], .052, .032), .045).add('shin' + s, cap([0, 0, 0], [0, -.135, 0], .031, .025), .02).add('foot' + s, ell(0, -.012, .016, .031, .026, .042), .02);
      const e = f.part({ name: 'ear' + s, mat: MAT.felt, vox: .0050, tris: 700, k: .01, tau: .002, col: '#a8652f' }); e.add('lid' + s, rot(ell(0, -.050, .004, .036, .068, .013), [x * 14, -10, x * 14])); const y = f.part({ name: 'eye' + s, mat: MAT.gloss, vox: .0032, tris: 420, k: 0, tau: .001, col: '#2a1b18' }); y.add('eye' + s, sph(0, 0, .004, .0195)); f.part({ name: 'glint' + s, mat: MAT.gloss, vox: .0022, tris: 120, k: 0, tau: .001, col: '#ffffff' }).add('eye' + s, sph(.004 * x, .008, .0195, .0052)); }
    p.disp((x, y, z) => .0028 * noise(x * 42, y * 30, z * 42) + .0016 * noise(x * 90, y * 60, z * 90)); f.part({ name: 'nose', mat: MAT.gloss, vox: .0034, tris: 420, k: .004, col: '#2b2226' }).add('head', ell(0, .036, .150, .020, .014, .012)); f.part({ name: 'mouth', mat: MAT.hair, vox: .0024, tris: 500, k: 0, col: '#5a3530' }).add('head', tube([[-.030, .008, .128], [-.016, -.002, .146], [0, .008, .152], [.016, -.002, .146], [.030, .008, .128]], .0026, 5)); f.part({ name: 'tongue', mat: MAT.gloss, vox: .0036, tris: 420, k: 0, col: '#d9767c' }).add('jaw', ell(0, -.022, .088, .015, .024, .006));
    const c = f.part({ name: 'collar', mat: MAT.rubber, vox: .0046, tris: 900, k: 0, col: '#b9443f' }); c.add('chest', rot(tor(0, 0, 0, .064, .0098, 'y', 1.4), [0, 38, 0], [0, .062, .048])); f.part({ name: 'tag', mat: MAT.brass, vox: .004, tris: 200, k: 0, col: '#d9b36a' }).add('chest', sph(0, .020, .106, .0135)); return f;
  },
};
export const THINGS = {};
