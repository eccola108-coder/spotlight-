/* Builds ONE self-contained HTML file (fonts, styles, rig, art, audio, code inlined) that opens from disk on an iPad.
   usage: node build-offline.mjs   →  The_Dodo_offline.html */
import fs from 'fs'; import path from 'path';
const here = path.dirname(new URL(import.meta.url).pathname);
const read = f => fs.readFileSync(path.join(here, f), 'utf8');
let html = read('index.html');
html = html.replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${read('style.css')}</style>`);
html = html.replace(/url\((fonts\/[^)]+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(here, f)).toString('base64')})`);
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${read(f).replace(/<\/script/gi, '<\\/script')}\n</script>`);
const out = path.join(here, 'The_Dodo_offline.html'); fs.writeFileSync(out, html);
console.log('built', out, (html.length / 1024).toFixed(0) + ' KB');
