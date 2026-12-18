/* Builds the whale deck as ONE offline HTML file (three.js, GSAP, confetti, fonts, Earth textures inlined).
   usage:  node whale-build.mjs <node_modules dir>
   needs in node_modules: esbuild three@0.169.0 gsap canvas-confetti @fontsource/fredoka @fontsource/nunito */
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const here = path.dirname(new URL(import.meta.url).pathname);
const NM = path.resolve(process.argv[2] || path.join(here, 'node_modules'));
const OUT = process.argv[3] || 'Whale_of_a_Time_3D_offline.html';
const require = createRequire(path.join(NM, 'x.js'));
const esbuild = require('esbuild');

fs.writeFileSync(path.join(here, '.wentry.js'), `import gsap from '${NM}/gsap/index.js'; import confetti from '${NM}/canvas-confetti/dist/confetti.module.mjs';
window.gsap = gsap; window.confetti = confetti; import('./whale-app.js');`);
const alias = { name: 'alias', setup(b) {
  b.onResolve({ filter: /^three$/ }, () => ({ path: `${NM}/three/build/three.module.js` }));
  b.onResolve({ filter: /^three\/addons\// }, a => ({ path: `${NM}/three/examples/jsm/${a.path.slice('three/addons/'.length)}` })); } };
let out;
try { out = await esbuild.build({ entryPoints: [path.join(here, '.wentry.js')], bundle: true, minify: true, format: 'iife', write: false, plugins: [alias],
  target: 'safari15', legalComments: 'none', loader: { '.jpg': 'dataurl' } }); }
finally { fs.unlinkSync(path.join(here, '.wentry.js')); }
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const font = (fam, file, w, range) => `@font-face{font-family:'${fam}';font-weight:${w};font-style:normal;font-display:block;src:url(data:font/woff2;base64,${fs.readFileSync(`${NM}/@fontsource/${file}`).toString('base64')}) format('woff2');unicode-range:${range};}`;
const LAT = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD', CYR = 'U+0400-04FF';
const fonts = [500, 600, 700].map(w => font('Fredoka', `fredoka/files/fredoka-latin-${w}-normal.woff2`, w, LAT)).join('') +
  [[500, 700], [600, 800], [700, 900]].map(([w, n]) => font('Fredoka', `nunito/files/nunito-cyrillic-${n}-normal.woff2`, w, CYR)).join('') +
  [700, 800, 900].map(w => font('Nunito', `nunito/files/nunito-latin-${w}-normal.woff2`, w, LAT) + font('Nunito', `nunito/files/nunito-cyrillic-${w}-normal.woff2`, w, CYR)).join('');

let html = fs.readFileSync(path.join(here, 'whale.html'), 'utf8');
html = html.replace('/*FONTS*/', () => fonts).replace('<script type="module" src="./whale-app.js"></script>', () => `<script>${js}</script>`);
const dst = path.join(here, OUT); fs.writeFileSync(dst, html);
console.log('built', dst, (html.length / 1024 / 1024).toFixed(2) + ' MB');
