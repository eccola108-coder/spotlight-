/* Build ONE self-contained HTML file from a deck folder: every local stylesheet and script is inlined, and the
   Google Fonts used by the deck are embedded from @fontsource-variable packages, so it opens offline
   (iPad Files app, USB stick, email attachment).

   usage:  node build_offline.mjs <deck-dir> [--fonts <node_modules dir>] [--out Name_offline.html]
   fonts:  npm i --prefix <cache> @fontsource-variable/fraunces @fontsource-variable/manrope   (one package per family;
           the package name is the family in lowercase with hyphens, e.g. "Baloo 2" → @fontsource-variable/baloo-2)
   Without --fonts (or if a family is missing) the Google Fonts link is kept, so the file still works online. */
import fs from 'fs';
import path from 'path';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const positional = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
const deck = path.resolve(positional[0] || '.');
const NM = opt('--fonts') ? path.resolve(opt('--fonts')) : null;
let html = fs.readFileSync(path.join(deck, 'index.html'), 'utf8');
const title = (/<title>([^<]*)<\/title>/.exec(html) || [, 'Deck'])[1].replace(/[^\w]+/g, '_').replace(/^_|_$/g, '');
const OUT = path.resolve(deck, opt('--out', `${title || 'Deck'}_offline.html`));
const read = p => fs.readFileSync(path.join(deck, p), 'utf8');
const local = p => !/^(https?:)?\/\//.test(p) && !p.startsWith('data:');

/* fonts */
let fontCSS = '';
const gf = /<link href="(https:\/\/fonts\.googleapis\.com\/css2\?[^"]+)" rel="stylesheet">\n?/.exec(html);
if (gf && NM) {
  const families = [...gf[1].matchAll(/family=([^:&]+)(?::([^&]*))?/g)].map(m => ({ name: decodeURIComponent(m[1].replace(/\+/g, ' ')), axes: m[2] || '' }));
  let all = true;
  for (const f of families) {
    const slug = f.name.toLowerCase().replace(/\s+/g, '-');
    const dir = path.join(NM, '@fontsource-variable', slug, 'files');
    if (!fs.existsSync(dir)) { console.warn(`! font "${f.name}" not found in ${dir}; keeping the online link`); all = false; continue; }
    const files = fs.readdirSync(dir);
    for (const style of ['normal', 'italic']) {
      if (style === 'italic' && !/ital/.test(f.axes)) continue;
      const file = files.find(x => x === `${slug}-latin-full-${style}.woff2`) || files.find(x => x === `${slug}-latin-wght-${style}.woff2`);
      if (!file) { if (style === 'normal') { console.warn(`! no latin file for ${f.name}`); all = false; } continue; }
      const b64 = fs.readFileSync(path.join(dir, file)).toString('base64');
      fontCSS += `@font-face{font-family:'${f.name}';font-style:${style};font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${b64}) format('woff2-variations'),url(data:font/woff2;base64,${b64}) format('woff2');}\n`;
    }
  }
  if (all) html = html.replace(gf[0], '').replace(/<link rel="preconnect"[^>]*>\n?/g, '');
} else if (gf) console.warn('! no --fonts given: fonts will load from Google Fonts when online');

/* styles & scripts */
let first = true;
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => {
  if (!local(href)) return m;
  const css = read(href); const out = `<style>\n${first ? fontCSS : ''}/* ${href} */\n${css}\n</style>`; first = false; return out;
});
if (first && fontCSS) html = html.replace('</head>', `<style>${fontCSS}</style>\n</head>`);
html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => local(src) ? `<script>\n/* ${src} */\n${read(src).replace(/<\/script/gi, '<\\/script')}\n</script>` : m);

fs.writeFileSync(OUT, html);
console.log('built', path.relative(process.cwd(), OUT), (Buffer.byteLength(html) / 1024 / 1024).toFixed(2) + ' MB');
