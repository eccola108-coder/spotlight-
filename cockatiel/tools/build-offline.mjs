/* Builds ONE self-contained HTML file: CSS, JS, the rig and both variable fonts inlined.
   Opens straight from disk (Files app, Safari, Chrome, USB stick) with no internet.
   usage:  npm i @fontsource-variable/fraunces@5.3.0 @fontsource-variable/manrope@5.3.0
           node tools/build-offline.mjs <node_modules dir> */
import fs from 'fs';
import path from 'path';

const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.resolve(here, '..');
const NM = path.resolve(process.argv[2] || path.join(root, 'node_modules'));
const OUT = path.join(root, process.argv[3] || 'Cockatiel_offline.html');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const b64 = p => fs.readFileSync(path.join(NM, p)).toString('base64');

const face = (family, file, style, weight) =>
  `@font-face{font-family:'${family}';font-style:${style};font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${b64(file)}) format('woff2-variations'),url(data:font/woff2;base64,${b64(file)}) format('woff2');}`;
const fonts = [
  face('Fraunces', '@fontsource-variable/fraunces/files/fraunces-latin-full-normal.woff2', 'normal', '100 900'),
  face('Fraunces', '@fontsource-variable/fraunces/files/fraunces-latin-full-italic.woff2', 'italic', '100 900'),
  face('Manrope', '@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2', 'normal', '200 800'),
].join('\n');

let html = read('index.html');
const safe = s => s.replace(/<\/script/gi, '<\\/script');
html = html
  .replace(/<link rel="preconnect"[^>]*>\n?/g, '')
  .replace(/<link href="https:\/\/fonts\.googleapis[^>]*>\n?/, '')
  .replace('<link rel="stylesheet" href="css/deck.css">', () => `<style>\n${fonts}\n${read('css/deck.css')}\n</style>`)
  .replace(/<script src="([^"]+)"><\/script>/g, (m, src) => `<script>\n/* ${src} */\n${safe(read(src))}\n</script>`);

fs.writeFileSync(OUT, html);
console.log('built', path.relative(process.cwd(), OUT), (html.length / 1024 / 1024).toFixed(2) + ' MB');
