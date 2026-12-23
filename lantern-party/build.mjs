// node build.mjs <folder with node_modules/@fontsource-variable> -> Lantern_party.html (one file, works offline)
import { readFileSync as rd, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), src = f => rd(join(here, 'src', f), 'utf8');
const fonts = join(process.argv[2] || here, 'node_modules/@fontsource-variable');
const face = (fam, file, w, range) => `@font-face{font-family:${fam};font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${rd(join(fonts, file)).toString('base64')}) format("woff2");unicode-range:${range}}`;
const LATIN = 'U+0000-00FF,U+2000-206F,U+2212';
const css = [face('Fredoka', 'fredoka/files/fredoka-latin-wght-normal.woff2', '300 700', LATIN), face('Nunito', 'nunito/files/nunito-latin-wght-normal.woff2', '200 1000', LATIN), face('Nunito', 'nunito/files/nunito-cyrillic-wght-normal.woff2', '200 1000', 'U+0301,U+0400-045F,U+0490-0491,U+2116')].join('\n');
const js = ['rig.js', 'props.js', 'scenes.js', 'sound.js', 'input.js', 'deck.js'].map(src).join('\n');
writeFileSync(join(here, 'Lantern_party.html'), src('index.html').replace('/*FONTS*/', () => css).replace('/*CSS*/', () => src('style.css')).replace('/*JS*/', () => js));
console.log('Lantern_party.html');
