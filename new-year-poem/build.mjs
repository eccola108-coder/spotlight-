// Builds one offline page: styles, fonts, pictures and (when recorded) the voice are all inside.
// Usage: node build.mjs [folder with node_modules/@fontsource…]
import { readFileSync as rd, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const D = dirname(fileURLToPath(import.meta.url)), F = join(D, 'fonts'), b64 = f => rd(f).toString('base64'), src = f => rd(join(D, 'src', f), 'utf8');
const face = (fam, file, w, range) => `@font-face{font-family:${fam};font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${b64(join(F, file))}) format("woff2");unicode-range:${range}}`;
const LAT = 'U+0000-00FF,U+2010-2026,U+2192', CYR = 'U+0400-045F', IPA = 'U+0100-02FF,U+0300-036F';
const fonts = [face('Fraunces', 'fraunces.woff2', '100 900', LAT), face('Manrope', 'manrope-latin.woff2', '200 800', LAT), face('Manrope', 'manrope-cyrillic.woff2', '200 800', CYR), face('"Noto Sans"', 'noto-latin.woff2', 600, LAT), face('"Noto Sans"', 'noto-ipa.woff2', 600, IPA)].join('');
const pics = {}; for (const f of readdirSync(join(D, 'art')).sort()) if (f.endsWith('.webp')) pics[f.slice(0, -5)] = 'data:image/webp;base64,' + b64(join(D, 'art', f));
// voice/L01.mp3 … L20.mp3 (lines), W01.mp3 … W12.mp3 (words); voice/timings.json = {"L01": [[start, end], …one pair per word]}
const V = join(D, 'voice'), voice = {}, tm = existsSync(join(V, 'timings.json')) ? JSON.parse(rd(join(V, 'timings.json'), 'utf8')) : {};
if (existsSync(V)) for (const f of readdirSync(V).sort()) if (/^[LW]\d\d\.mp3$/.test(f)) { const id = f.slice(0, 3); voice[id] = { src: 'data:audio/mpeg;base64,' + b64(join(V, f)), ...(tm[id] ? { t: tm[id] } : {}) }; }
const put = (s, k, v) => s.replace(k, () => v);
let h = src('index.html'); h = put(h, '/*FONTS*/', fonts); h = put(h, '/*CSS*/', src('style.css')); h = put(h, '/*VOICE*/', 'const VOICE=' + JSON.stringify(voice) + ';'); h = put(h, '/*PICS*/', 'const PIC=' + JSON.stringify(pics) + ';');
h = put(h, '/*JS*/', ['paint.js', 'scenes.js', 'input.js', 'app.js'].map(src).join('\n').replace(/<\/script/g, '<\\/script'));
writeFileSync(join(D, 'New_Year_Poem_offline.html'), h); console.log((h.length / 1048576).toFixed(2) + ' MB,', Object.keys(pics).length, 'pictures,', Object.keys(voice).length, 'recordings');
