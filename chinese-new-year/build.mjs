// Puts everything into one file that works offline: node build.mjs
import { readFileSync as r, writeFileSync as w, statSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const d = dirname(fileURLToPath(import.meta.url)), src = f => r(join(d, 'src', f), 'utf8'), b64 = f => r(join(d, f)).toString('base64');
const uni = { latin: 'U+0000-00FF,U+2000-206F,U+20AC,U+2122', cyrillic: 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116' };
const fonts = Object.entries(uni).map(([k, u]) => `@font-face{font-family:'Golos';font-weight:400 900;font-display:swap;src:url(data:font/woff2;base64,${b64(`fonts/golos-${k}.woff2`)}) format('woff2');unicode-range:${u}}`).join('\n');
const json = f => JSON.parse(r(join(d, 'img', f), 'utf8'));
const pic = n => `<script>PIC('${n}','data:image/webp;base64,${b64(`img/${n}.webp`)}')</script>`;
const names = ['cover', 'dragon', 'lid', 'garden', 'door', 'table', 'parade', 'feast', 'lan', 'l1', 'l2', 'l3', 'l4'];
const put = (h, k, v) => { if (!h.includes(k)) throw Error(k); return h.replace(k, () => v); };
// voice/s1.mp3 ... s16.mp3 (sentences): spoken after a tap as soon as the files are there
const voice = existsSync(join(d, 'voice')) ? Object.fromEntries(readdirSync(join(d, 'voice')).filter(f => /^s\d+\.mp3$/.test(f)).map(f => [f.slice(0, -4), 'data:audio/mpeg;base64,' + b64('voice/' + f)])) : {};
let h = src('index.html');
h = put(h, '/*FONTS*/', fonts);
h = put(h, '/*CSS*/', src('style.css'));
h = put(h, '/*DATA*/', `const LAYERS = ${JSON.stringify(json('layers.json'))}, LAMPX = [.146, .382, .618, .854];\nconst DRAGON = ${JSON.stringify(json('dragon.json'))};\n` + src('data.js'));
h = put(h, '/*INPUT*/', src('input.js'));
h = put(h, '/*DRAGON*/', src('dragon.js'));
h = put(h, '/*APP*/', src('app.js'));
// the page starts first; then the cover, the first room, the voice, the other pictures
h = put(h, '<!--PICTURES-->', names.map(n => pic(n) + (n === 'garden' ? `\n<script>Object.assign(VOICE, ${JSON.stringify(voice)})</script>` : '')).join('\n'));
w(join(d, 'Chinese_New_Year.html'), h);
console.log('Chinese_New_Year.html', (statSync(join(d, 'Chinese_New_Year.html')).size / 1e6).toFixed(2) + ' MB');
