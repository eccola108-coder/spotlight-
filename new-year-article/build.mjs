// Puts everything into one file that works offline: node build.mjs [folder with the pictures] [output file]
// The fonts are the ones of exercise 1 (../chinese-new-year). The recordings lie in voice/s1.mp3 ... s12.mp3 (a sentence without one is silent), the tune of the first page in voice/tune.mp3.
import { readFileSync as r, writeFileSync as w, statSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const d = dirname(fileURLToPath(import.meta.url)), one = join(d, '..', 'chinese-new-year'), img = process.argv[2] || join(d, 'img'), out = process.argv[3] || join(d, 'New_Year_in_Russia.html');
const src = f => r(join(d, 'src', f), 'utf8'), b64 = f => r(f).toString('base64');
const uni = { latin: 'U+0000-00FF,U+2000-206F,U+20AC,U+2122', cyrillic: 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116' };
const fonts = Object.entries(uni).map(([k, u]) => `@font-face{font-family:'Golos';font-weight:400 900;font-display:swap;src:url(data:font/woff2;base64,${b64(join(one, `fonts/golos-${k}.woff2`))}) format('woff2');unicode-range:${u}}`).join('\n');
const pic = n => existsSync(join(img, n + '.webp')) ? `<script>PIC('${n}','data:image/webp;base64,${b64(join(img, n + '.webp'))}')</script>` : (console.log('no picture', n), '');
const put = (h, k, v) => { if (!h.includes(k)) throw Error(k); return h.replace(k, () => v); };
const ids = Array.from({ length: 12 }, (_, i) => 's' + (i + 1));
const voice = Object.fromEntries(ids.filter(n => existsSync(join(d, 'voice', n + '.mp3'))).map(n => [n, 'data:audio/mpeg;base64,' + b64(join(d, 'voice', n + '.mp3'))]));
const tune = existsSync(join(d, 'voice', 'tune.mp3')) ? `<script>TUNE('data:audio/mpeg;base64,${b64(join(d, 'voice', 'tune.mp3'))}')</script>` : '';
let h = src('index.html');
h = put(h, '/*FONTS*/', fonts);
h = put(h, '/*CSS*/', src('style.css'));
h = put(h, '/*DATA*/', `const MODEL = ${JSON.stringify(JSON.parse(r(join(img, 'pics.json'), 'utf8')).model)};\n` + src('data.js'));
h = put(h, '/*INPUT*/', src('input.js'));
h = put(h, '/*FX*/', src('fx.js'));
h = put(h, '/*APP*/', src('app.js'));
// the page starts first; then the cover, the picture of Ex. 1, the first picture, the voice, the other pictures, dark and bright
h = put(h, '<!--PICTURES-->', [...['cover0', 'spark'].map(pic), tune, ...['cover', 'model', 's1o', 's1'].map(pic), Object.keys(voice).length ? `<script>Object.assign(VOICE, ${JSON.stringify(voice)})</script>` : '', ...ids.slice(1).flatMap(n => [n + 'o', n]).map(pic)].join('\n'));
w(out, h);
console.log(out, (statSync(out).size / 1e6).toFixed(2) + ' MB', Object.keys(voice).length + ' recordings');
