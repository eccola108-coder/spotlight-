/* Builds ONE self-contained HTML file (fonts + rig inlined) that opens from disk on an iPad.
   usage: node build-offline.mjs            → Dodo_Island_demo_offline.html */
import fs from 'fs'; import path from 'path';
const here = path.dirname(new URL(import.meta.url).pathname);
let html = fs.readFileSync(path.join(here, 'index.html'), 'utf8');
html = html.replace(/url\((fonts\/[^)]+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(here, f)).toString('base64')})`);
html = html.replace('<script src="dodo.js"></script>', () => `<script>${fs.readFileSync(path.join(here, 'dodo.js'), 'utf8').replace(/<\/script/gi, '<\\/script')}</script>`);
const out = path.join(here, 'Dodo_Island_demo_offline.html'); fs.writeFileSync(out, html);
console.log('built', out, (html.length / 1024).toFixed(0) + ' KB');
