// Builds (1) On_The_Shelf_offline.html — one file with fonts, art, rig, voice clips inlined
//        (2) art/svg/*.svg — every character and category icon as a standalone SVG
// Usage: node tools/build.mjs        (run tools/build-audio.py first if audio/ changed)
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const rd = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let css = rd('style.css').replace(/url\((fonts\/[^)]+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(root, f)).toString('base64')})`);
let html = rd('index.html').replace('<link rel="stylesheet" href="style.css">', `<style>${css}</style>`);
for (const s of ['audio/audio-data.js', 'art/food-art.js', 'art/rig.js', 'app.js'])
  html = html.replace(`<script src="${s}"></script>`, () => `<script>${rd(s).replace(/<\/script/g, '<\\/script')}</script>`);
fs.writeFileSync(path.join(root, 'On_The_Shelf_offline.html'), html);
// standalone SVGs
const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(rd('art/food-art.js'), ctx);
const FA = ctx.window.FoodArt; fs.mkdirSync(path.join(root, 'art/svg'), { recursive: true });
for (const f of FA.FOODS) fs.writeFileSync(path.join(root, `art/svg/${f.id}.svg`), FA.svg(f.id).replace('overflow="visible" ', ''));
for (const c of Object.keys(FA.CATS)) fs.writeFileSync(path.join(root, `art/svg/icon-${c}.svg`), FA.icon(c));
console.log('offline:', (html.length / 1024).toFixed(0) + ' KB; svgs:', fs.readdirSync(path.join(root, 'art/svg')).length);
