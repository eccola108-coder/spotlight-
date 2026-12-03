// Builds a single self-contained HTML file (kit + fonts inlined) that opens from disk with no internet.
// Usage (from sentence-trains/):  node build-offline.mjs [in.html] [out.html]
// Behind a proxy on Node >= 22.21:  NODE_USE_ENV_PROXY=1 node build-offline.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const IN = join(here, process.argv[2] || 'index.html');
const OUT = join(here, process.argv[3] || 'Some_Any_Trains_offline.html');
const FONTS = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito:wght@700;800;900&display=swap';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';

async function inlineFonts() {
  const css = await (await fetch(FONTS, { headers: { 'User-Agent': UA } })).text();
  // keep only the latin subsets (the lesson text is English)
  const blocks = css.split('/*').map(b => '/*' + b).filter(b => /\/\* latin \*\//.test(b));
  const out = [];
  for (const b of blocks) {
    const url = (b.match(/url\((https:[^)]+\.woff2)\)/) || [])[1];
    if (!url) continue;
    const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
    out.push(b.replace(url, 'data:font/woff2;base64,' + buf.toString('base64')).replace(/^\/\* latin \*\/\s*/, ''));
  }
  if (!out.length) throw new Error('no latin font faces found');
  return `<style>\n${out.join('\n')}\n</style>`;
}

let html = readFileSync(IN, 'utf8');
const kit = readFileSync(join(here, 'trainkit.js'), 'utf8');
html = html.replace('<script src="trainkit.js"></script>', () => `<script>\n${kit}\n</script>`);
try {
  const fonts = await inlineFonts();
  html = html.replace(/<!--FONTS-->[\s\S]*?<!--\/FONTS-->/, () => fonts);
  console.log('fonts embedded');
} catch (e) {
  console.warn('fonts NOT embedded (' + e.message + ') — the file will use web fonts when online, system fonts offline');
}
writeFileSync(OUT, html);
console.log('wrote', OUT, Math.round(html.length / 1024) + ' KB');
