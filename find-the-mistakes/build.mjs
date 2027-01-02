// node build.mjs NODE_MODULES PACK_DIR FONT_TTF  → Find_the_mistakes.html (one file, works offline)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const [nm, pack, ttf] = process.argv.slice(2), here = path.dirname(new URL(import.meta.url).pathname), OUT = 'Find_the_mistakes.html';
const req = createRequire(path.join(nm, 'x.js')), esbuild = req('esbuild'), opentype = req('opentype.js');
const read = f => fs.readFileSync(f, 'utf8'), own = path.join(here, 'src/data.js');

// letter outlines from the font: every letter of the words and of the forms on the reels; ing and o for the shared code
const buf = fs.readFileSync(ttf), font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length));
const { ITEMS } = await import(own), g = {};
for (const ch of new Set([...ITEMS.flatMap(t => [...t.w, ...t.fix.flatMap(f => [...(f.opts || []), f.tail || '', f.mark || ''])]), 'ingo'].join('')) ) {
  const q = font.charToGlyph(ch);
  g[ch] = { w: q.advanceWidth, c: q.path.commands.map(c => c.type === 'Z' ? ['Z'] : [c.type, ...(c.type === 'Q' ? [c.x1, c.y1] : c.type === 'C' ? [c.x1, c.y1, c.x2, c.y2] : []), c.x, c.y]) };
}
const glyphs = { upm: font.unitsPerEm, ccw: false, g }, clips = JSON.parse(read(path.join(pack, 'clips.json'))), clock = JSON.parse(read(path.join(pack, 'clock.json')));
const out = await esbuild.build({
  entryPoints: [path.join(here, 'src/app.js')], bundle: true, minify: true, write: false, format: 'iife', target: 'safari15', legalComments: 'none',
  plugins: [{ name: 'x', setup(b) {
    b.onResolve({ filter: /^glyphs$/ }, () => ({ path: 'glyphs', namespace: 'g' }));
    b.onLoad({ filter: /.*/, namespace: 'g' }, () => ({ contents: JSON.stringify(glyphs), loader: 'json' }));
    b.onResolve({ filter: /^three$/ }, () => ({ path: path.join(nm, 'three/build/three.module.js') }));
    b.onLoad({ filter: /data\.js$/ }, a => a.path === own ? { contents: read(own).replace('/*CLIPS*/{}', JSON.stringify(clips)).replace('/*CLOCK*/{}', JSON.stringify(clock)), loader: 'js' } : undefined);
  } }],
});
const js = out.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const b64 = f => fs.existsSync(f) ? fs.readFileSync(f).toString('base64') : '';
const face = ['latin', 'cyrillic'].map(s => `@font-face{font-family:Rubik;font-weight:300 900;font-display:swap;src:url(data:font/woff2;base64,${b64(path.join(nm, `@fontsource-variable/rubik/files/rubik-${s}-wght-normal.woff2`))}) format("woff2");unicode-range:${s === 'latin' ? 'U+0000-00FF,U+2000-206F,U+2190-2193,U+2212' : 'U+0301,U+0400-045F,U+2116'}}`).join('\n');
const css = read(path.join(here, 'src/style.css')).replace('/*FONTS*/', face);
// the clock first, then its five small pictures, then the pictures in full size in the order of the lesson
const names = ['clock', ...ITEMS.map(t => 's_' + t.pic), ...ITEMS.map(t => t.pic)], data = names.map(n => `<script>D('${n}','${b64(path.join(pack, n + '.bin'))}')</script>`);
const page = read(path.join(here, 'src/index.html')).replace('/*CSS*/', () => css).replace('/*JS*/', () => js).replace('<!--DATA-->', () => data.join('\n'));
fs.writeFileSync(path.join(here, OUT), page);
console.log(OUT, (page.length / 1e6).toFixed(2), 'MB; code', (js.length / 1e3).toFixed(0), 'KB');
