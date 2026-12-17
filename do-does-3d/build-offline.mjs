/* Builds ONE self-contained HTML file (all JS, CSS and fonts inlined, works offline / in HTML viewer apps).
   usage:  node build-offline.mjs <node_modules dir>
   needs in node_modules: esbuild three reveal.js gsap canvas-confetti @fontsource/baloo-2 @fontsource/nunito */
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const here = path.dirname(new URL(import.meta.url).pathname);
const NM = path.resolve(process.argv[2] || path.join(here, 'node_modules'));
const PAGE = process.argv[3] || 'index.html', APP = process.argv[4] || 'app.js', OUT = process.argv[5] || 'Do_or_Does_3D_offline.html';
const require = createRequire(path.join(NM, 'x.js'));
const esbuild = require('esbuild');

const entry = `import gsap from '${NM}/gsap/index.js'; import confetti from '${NM}/canvas-confetti/dist/confetti.module.mjs';
window.gsap = gsap; window.confetti = confetti;`;
fs.writeFileSync(path.join(here, '.globals.js'), entry);
fs.writeFileSync(path.join(here, '.entry.js'), `import './.globals.js'; import './${APP}';`);
const alias = { name: 'alias', setup(b) {
  b.onResolve({ filter: /^three$/ }, () => ({ path: `${NM}/three/build/three.module.js` }));
  b.onResolve({ filter: /^three\/addons\// }, a => ({ path: `${NM}/three/examples/jsm/${a.path.slice('three/addons/'.length)}` }));
  b.onResolve({ filter: /^reveal$/ }, () => ({ path: `${NM}/reveal.js/dist/reveal.esm.js` })); } };
const out = await esbuild.build({ entryPoints: [path.join(here, '.entry.js')], bundle: true, minify: true, format: 'iife', write: false, plugins: [alias], target: 'safari15', legalComments: 'none' });
fs.unlinkSync(path.join(here, '.globals.js')); fs.unlinkSync(path.join(here, '.entry.js'));
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const font = (fam, file, w, range) => `@font-face{font-family:'${fam}';font-weight:${w};font-style:normal;font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(`${NM}/@fontsource/${file}`).toString('base64')}) format('woff2');${range ? `unicode-range:${range};` : ''}}`;
const fonts = [600, 700, 800].map(w => font('Baloo 2', `baloo-2/files/baloo-2-latin-${w}-normal.woff2`, w)).join('') +
  [700, 800, 900].map(w => font('Nunito', `nunito/files/nunito-latin-${w}-normal.woff2`, w, 'U+0000-00FF,U+2000-206F,U+2190-21FF') + font('Nunito', `nunito/files/nunito-cyrillic-${w}-normal.woff2`, w, 'U+0400-04FF')).join('');
/* Baloo 2 has no Cyrillic: let Russian text in Baloo headings use Nunito instead of a serif fallback */
const fontsCyr = [[600, 700], [700, 800], [800, 900]].map(([w, n]) => font('Baloo 2', `nunito/files/nunito-cyrillic-${n}-normal.woff2`, w, 'U+0400-04FF')).join('');

let html = fs.readFileSync(path.join(here, PAGE), 'utf8');
/* handwriting font (red-pen corrections) — only for pages that use it */
const pp = `${NM}/@fontsource/playpen-sans/files/playpen-sans-latin-700-normal.woff2`;
const fontsHand = html.includes('Playpen Sans') && fs.existsSync(pp) ? font('Playpen Sans', 'playpen-sans/files/playpen-sans-latin-700-normal.woff2', 700) : '';
html = html.replace(/<link rel="preconnect"[^>]*>\n?/g, '').replace(/<link href="https:\/\/fonts\.googleapis[^>]*>\n?/, '')
  .replace('<link rel="stylesheet" href="reveal.css">', `<style>${fonts}${fontsCyr}${fontsHand}\n${fs.readFileSync(path.join(here, 'reveal.css'), 'utf8')}</style>`)
  .replace(/<script src="https:\/\/cdn\.jsdelivr[^>]*><\/script>\n?/g, '').replace(/<script type="importmap">[\s\S]*?<\/script>\n?/, '')
  .replace(`<script type="module" src="./${APP}"></script>`, () => `<script>${js}</script>`);
const dst = path.join(here, OUT); fs.writeFileSync(dst, html);
console.log('built', dst, (html.length / 1024 / 1024).toFixed(2) + ' MB');
