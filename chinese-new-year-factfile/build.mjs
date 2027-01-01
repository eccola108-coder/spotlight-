// Puts everything into one file that works offline: node build.mjs [folder with the pictures] [output file]
// The article, the fonts and the voice are the ones of exercise 1 (../chinese-new-year).
import { readFileSync as r, writeFileSync as w, statSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const d = dirname(fileURLToPath(import.meta.url)), one = join(d, '..', 'chinese-new-year'), img = process.argv[2] || join(d, 'img'), out = process.argv[3] || join(d, 'Chinese_New_Year_Factfile.html');
const src = f => r(join(d, 'src', f), 'utf8'), b64 = f => r(f).toString('base64');
const uni = { latin: 'U+0000-00FF,U+2000-206F,U+20AC,U+2122', cyrillic: 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116' };
const fonts = Object.entries(uni).map(([k, u]) => `@font-face{font-family:'Golos';font-weight:400 900;font-display:swap;src:url(data:font/woff2;base64,${b64(join(one, `fonts/golos-${k}.woff2`))}) format('woff2');unicode-range:${u}}`).join('\n');
const text = r(join(one, 'src/data.js'), 'utf8').match(/const TEXT = \[[\s\S]*?\n\];/)[0].replace(/, look: (null|\[[^\]]*\])/g, '');
const pic = n => `<script>PIC('${n}','data:image/webp;base64,${b64(join(img, n + '.webp'))}')</script>`;
const put = (h, k, v) => { if (!h.includes(k)) throw Error(k); return h.replace(k, () => v); };
const voice = Object.fromEntries(Array.from({ length: 16 }, (_, i) => 's' + (i + 1)).filter(n => existsSync(join(one, 'voice', n + '.mp3'))).map(n => [n, 'data:audio/mpeg;base64,' + b64(join(one, 'voice', n + '.mp3'))]));
let h = src('index.html');
h = put(h, '/*FONTS*/', fonts);
h = put(h, '/*CSS*/', src('style.css'));
h = put(h, '/*DATA*/', `/* the article: ../chinese-new-year/src/data.js */\n${text}\nconst PANO = ${r(join(img, 'pano.json'), 'utf8').trim()};\n` + src('data.js'));
h = put(h, '/*INPUT*/', src('input.js'));
h = put(h, '/*FX*/', src('fx.js'));
h = put(h, '/*APP*/', src('app.js'));
// the page starts first; then a small scroll, the whole one, the voice, the seven places
const g = [1, 2, 3, 4, 5, 6, 7];
h = put(h, '<!--PICTURES-->', [...['pano0', 'pano', 'roller'].map(pic), `<script>Object.assign(VOICE, ${JSON.stringify(voice)})</script>`, ...g.map(n => pic('m' + n)), ...g.flatMap(n => [pic(`p${n}b`), pic(`p${n}a`)])].join('\n'));
w(out, h);
console.log(out, (statSync(out).size / 1e6).toFixed(2) + ' MB');
