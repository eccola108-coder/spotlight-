/* node render/cast.js  →  render/out/*.bin : Tony and Sam at the table, a pizza, a slice, a glass.
   The body, the hands and the way of sewing come from ../musical-statues/sculpt. */
import fs from 'node:fs';
import { Fig, MAT } from '../../musical-statues/sculpt/human.js';
import { bake, save } from '../../musical-statues/sculpt/bake.js';
import { SIT } from './poses.js';
import { sph, ell, cap, tube, box, tor, cyl, rot, both, cut, above, noise, rnd, ss, mix, rgb, cmix, smax, clamp } from '../../musical-statues/sculpt/sdf.js';
const { sin, cos, PI, abs, max, min, hypot, atan2 } = Math, SK = '#f0c4a3';

/* one eighth of a pizza: the tip at 0, the crust at y = -L, the toppings look to +z */
const L = .185, HALF = 24 * PI / 180;
const wedge = (g = 0) => (x, y, z) => { const r = hypot(x, y), a = Math.atan2(x, -y), side = (abs(a) - HALF) * min(r, .3); return smax(side - g, r - L - g, .006); };
const PEP = [[-.026, -.128, .021], [.034, -.146, .020], [.004, -.082, .019], [-.030, -.166, .012]], LEAF = [[.012, -.116, 40], [-.004, -.158, -30], [.030, -.102, 100]];
function slice(f, bone = 'prop', bite = 0) {
  const bend = (x, y) => -.9 * x * x - .10 * max(0, -y - .1) ** 2 + (bite ? 0 : 0);
  const S = d => (x, y, z) => d(x, y, z - bend(x, y));
  const base = f.part({ name: 'dough', mat: MAT.felt, vox: .0036, tris: 2600, k: .010, col: (X, Y, Z) => { const [x, y] = f.loc(bone, X, Y, Z), n = noise(x * 60, y * 60, 3); return cmix(rgb('#e2b06a'), rgb('#b0713a'), clamp(n * 1.2 - .1 + ss(L - .01, L + .012, hypot(x, y)) * .25)); } });
  base.add(bone, S((x, y, z) => smax(wedge()(x, y, z), abs(z) - .0062, .005) * .8)).add(bone, S((x, y, z) => { const r = hypot(x, y), a = Math.atan2(x, -y); return max((abs(a) - HALF) * r, hypot(r - L, (z - .004) * .95) - .0145 - .002 * noise(a * 30, 1, 2)) * .8; }), .008);
  const top = f.part({ name: 'cheese', mat: MAT.gloss, vox: .0032, tris: 2600, k: .006, col: (X, Y, Z) => { const [x, y] = f.loc(bone, X, Y, Z), n = noise(x * 48 + 4, y * 48, 7), r = hypot(x, y); return cmix(cmix(rgb('#f3d489'), rgb('#e0a04a'), ss(.45, .75, n)), rgb('#b8452c'), ss(L - .026, L - .014, r + .010 * n)); } });
  top.add(bone, S((x, y, z) => smax(smax(wedge(-.003)(x, y, z), hypot(x, y) - L + .010, .004), abs(z - .008) - .0045 - .0022 * noise(x * 60, y * 60, 1), .003) * .7));
  for (const a of [-.45, .05, .38]) { const r = .10 + .05 * abs(a), q = r + .012; if (abs(a) > .3) top.add(bone, S(cap([q * sin(a), -q * cos(a), .004], [q * sin(a) * 1.02, -q * cos(a) - .012, -.006], .006, .0045)), .008); }
  const pep = f.part({ name: 'salami', mat: MAT.gloss, vox: .0030, tris: 1500, k: .001, col: (X, Y, Z) => { const [x, y] = f.loc(bone, X, Y, Z), n = noise(x * 150, y * 150, 5); return cmix(rgb('#a83a32'), rgb('#d98a70'), ss(.62, .8, n)); } });
  for (const [x, y, r] of PEP) pep.add(bone, S((X, Y, Z) => { const q = hypot(X - x, Y - y); return smax(smax(q - r, abs(Z - .0135 - .10 * q * q / r) - .0028, .002), wedge(-.002)(X, Y, Z), .001) * .8; }));
  const bas = f.part({ name: 'basil', mat: MAT.rubber, vox: .0028, tris: 700, k: .001, col: '#4d7a45' }); for (const [x, y, a] of LEAF) bas.add(bone, S(rot((X, Y, Z) => ell(0, 0, 0, .0075, .0145, .0032)(X, Y, Z - 14 * X * X), [0, 12, a], [x, y, .0175])));
}
function boy(name, o) {
  const f = new Fig(name, SIT[name]);
  f.head({ skin: SK, ...o.head }); f.arm('R', { skin: SK, ...o.R }); f.arm('L', { skin: SK, ...o.L }); return f;
}
const CAST = {
  tony() {
    const f = boy('tony', { head: { hair: '#7c3b2b', mouth: 'open', mw: .030, mh: .030, my: .078, mup: .009, iris: '#7a8060', browCol: '#5f2c20', browT: .004 }, R: { curl: [26, 24, 26, 30], spread: 5, thumb: [.30, .85, .75], thumb2: [.004, .030, .006], tris: 3000 }, L: { curl: [10, 12, 16, 20], spread: 9, thumb: [.55, .75, .35] } });
    const h = f.part({ name: 'hair', mat: MAT.hair, soft: 1.4, cw: .15, vox: .0046, tris: 10000, k: .012, col: (X, Y, Z) => { const [x, y, z] = f.loc('head', X, Y, Z); return cmix(rgb('#6b3024'), rgb('#a85a3c'), ss(-.3, .5, noise(x * 34, y * 7, z * 34) + (y - .24) * 2)); } }); f.scalp(h, { g: .016, f: [0, .095, .120, .116, .140, .112], nape: .006 });
    const R = rnd(23); for (let i = 0; i < 22; i++) { const u = i / 21, x = -.11 + .22 * u; h.add('head', tube([[x * .55 - .02, .348 - abs(x) * .30, -.03], [x * .8 - .035, .366 - abs(x) * .42 + .008 * R(), .055], [x * 1.02 - .030, .322 - abs(x) * .32, .132 - abs(x) * .48], [x * 1.06 - .012, .285 - abs(x) * .22 - .014 * R(), .146 - abs(x) * .55]], [.017, .021, .017, .004]), .009); }
    for (let i = 0; i < 20; i++) { const a = PI * (.60 + .80 * i / 19), r = .142; h.add('head', tube([[r * .75 * sin(a), .315, r * .75 * cos(a) - .01], [r * 1.06 * sin(a), .215, r * 1.06 * cos(a) - .012], [r * 1.10 * sin(a), .115 - .012 * (i % 2), r * 1.12 * cos(a) - .016]], [.02, .023, .006]), .010); } f.strands(h, .0022, 24, 5);
    f.shirt({ col: '#a9b4d0', over: .074, hem: -.10, sleeve: 1.62, w: .008, flare: .016, sr: .054, tris: 7000 }); f.trousers({ col: '#4b5570', r: [.072, .053, .047] });
    const sc = f.part({ name: 'scarf', mat: MAT.felt, vox: .0044, tris: 3600, k: .012, col: '#8d6aa6' }); for (const [y, r, t] of [[.262, .074, 14], [.232, .092, 22], [.288, .064, 8]]) sc.add('chest', rot(tor(0, 0, 0, r, .0215, 'y'), [r * 900, t, 4], [0, y, .004]), .012); sc.add('chest', ell(0, .225, -.095, .075, .058, .036), .02); sc.disp((x, y, z) => .004 * noise(x * 30, y * 60, z * 30));
    slice(f); f.loose = ['armR', 'dough', 'cheese', 'salami', 'basil']; return f;
  },
  sam() {
    const f = boy('sam', { head: { soft: 1, hair: '#dba552', mouth: 'open', mw: .038, mh: .026, iris: '#5c7f96', browCol: '#b57f38', browY: .222 }, R: { curl: [26, 24, 26, 30], spread: 5, thumb: [.30, .85, .75], thumb2: [.004, .030, .006], tris: 3000 }, L: { curl: [10, 12, 16, 20], spread: 9, thumb: [.55, .75, .35] } });
    const h = f.part({ name: 'hair', mat: MAT.hair, soft: 1.4, cw: .15, vox: .0046, tris: 9000, k: .012, col: (X, Y, Z) => { const [x, y, z] = f.loc('head', X, Y, Z); return cmix(rgb('#c08a3c'), rgb('#e9be72'), ss(.14, .36, y + .05 * noise(x * 30, y * 9, z * 30))); } }); f.scalp(h, { g: .014, f: [0, .095, .118, .118, .140, .112], nape: .004 });
    const R = rnd(5); for (let i = 0; i < 26; i++) { const u = i / 25, x = -.105 + .21 * u, j = (R() - .5) * .02; h.add('head', tube([[x * .5, .345 - abs(x) * .35, -.02 + j], [x * .86 + .02, .352 - abs(x) * .45, .062 + j], [x * 1.05 + .038, .300 - abs(x) * .30 - .012 * R(), .135 - abs(x) * .50]], [.017, .021, .004]), .009); }
    for (let i = 0; i < 18; i++) { const a = PI * (.62 + .76 * i / 17), r = .138, y = .20 + .06 * sin(i * 2.4); h.add('head', tube([[r * .8 * sin(a), y + .10, r * .8 * cos(a) - .01], [r * 1.05 * sin(a), y + .02, r * 1.05 * cos(a) - .012], [r * 1.08 * sin(a), y - .07, r * 1.08 * cos(a) - .012]], [.02, .022, .005]), .010); } f.strands(h, .0022, 24, 5);
    f.shirt({ col: '#c98a5e', over: .074, hem: -.085, sleeve: .60, w: .006, flare: .012, sr: .054, tris: 6000 }); f.collar({ col: '#efe3d2' }); f.trousers({ col: '#a58d6c', mat: MAT.cloth, r: [.072, .053, .047] });
    slice(f); f.loose = ['armR', 'dough', 'cheese', 'salami', 'basil']; return f;
  },
};
/* the rest of the pizza on a round board: slices n of 8 */
const still = { hips: { p: [0, .757, 0], r: [0, 0, 0] }, chest: { r: [0, 0, 0] }, head: { r: [0, 0, 0] }, handL: { p: [.2, .7, 0], f: [0, -1, 0], n: [-1, 0, 0] }, handR: { p: [-.2, .7, 0], f: [0, -1, 0], n: [1, 0, 0] }, footL: { p: [.1, .07, 0] }, footR: { p: [-.1, .07, 0] } };
const THING = {
  slice() { const f = new Fig('slice', { ...still, prop: { p: [0, .4, 0], r: [0, 0, 0] } }); f.floor = false; slice(f); return f; },
  glass() { const f = new Fig('glass', still); f.floor = false;
    f.part({ name: 'straw', mat: MAT.rubber, vox: .0030, tris: 700, k: 0, col: (x, y, z) => (y * 46 + atan2(x - .1 * y, z) / PI) % 1 > .5 ? rgb('#c0605c') : rgb('#f6efe6') }).add(null, tube([[-.018, .02, 0], [.022, .150, -.012], [.030, .182, -.016], [.062, .198, -.020]], .0048, 5));
    const w = f.part({ name: 'wheel', mat: MAT.rubber, vox: .0026, tris: 1300, k: 0, col: (x, y, z) => { const r = hypot(x - .052, y - .136), a = atan2(x - .052, y - .136); return r > .0225 ? rgb('#e3bd3f') : r > .0200 ? rgb('#f7efc9') : cmix(rgb('#f0d873'), rgb('#f9f0c4'), ss(.85, 1, abs(cos(a * 4)))); } }); w.add(null, cut(cyl(.052, .136, 0, .026, .0035, .001, 'z'), box(.044, .118, 0, .0025, .018, .02, .001), 0)); return f; },
};
fs.mkdirSync(new URL('./out/', import.meta.url), { recursive: true });
for (const n of process.argv.slice(2).length ? process.argv.slice(2) : [...Object.keys(CAST), ...Object.keys(THING)]) save(bake((CAST[n] || THING[n])()), new URL('./out/' + n + '.bin', import.meta.url).pathname);
