// Makes the small font files next to this script from the npm packages @fontsource/fredoka and @fontsource/nunito.
// Only needed again when other letters or weights are wanted:
//   npm i subset-font @fontsource/fredoka @fontsource/nunito   (in any work folder)
//   node subset.mjs <work folder>/node_modules
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const nm = path.resolve(process.argv[2] || 'node_modules'), here = path.dirname(new URL(import.meta.url).pathname);
const subset = createRequire(nm + '/x.js')('subset-font');
let latin = ''; for (let i = 32; i < 127; i++) latin += String.fromCharCode(i);
latin += '’‘“”…–—·«»\u00a0×';
let cyr = 'Ёё—–«»'; for (let i = 0x410; i < 0x450; i++) cyr += String.fromCharCode(i);
for (const [fam, set, w, chars] of [['fredoka', 'latin', 500, latin], ['fredoka', 'latin', 600, latin], ['nunito', 'latin', 700, latin], ['nunito', 'latin', 800, latin], ['nunito', 'cyrillic', 700, cyr], ['nunito', 'cyrillic', 800, cyr]]) {
  const out = await subset(fs.readFileSync(`${nm}/@fontsource/${fam}/files/${fam}-${set}-${w}-normal.woff2`), chars, { targetFormat: 'woff2' });
  fs.writeFileSync(`${here}/${fam}-${set}-${w}.woff2`, out); console.log(fam, set, w, out.length);
}
