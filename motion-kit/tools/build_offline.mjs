#!/usr/bin/env node
/* Build one self-contained HTML file from a deck: inlines every <link rel=stylesheet> and <script src>,
   and turns url(...) references inside CSS (fonts, images) into data: URIs. Opens offline from Files, USB or e-mail.
   usage: node build_offline.mjs <deck-dir> [--out Name_offline.html] */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const dir = path.resolve(args[0] || '.');
const oi = args.indexOf('--out');
const html0 = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const title = (html0.match(/<title>([^<]*)<\/title>/) || [, 'Deck'])[1].trim().replace(/[^\w]+/g, '_');
const out = path.resolve(dir, oi >= 0 ? args[oi + 1] : `${title}_offline.html`);
const MIME = { '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp' };

const inlineCssUrls = (css, base) => css.replace(/url\((['"]?)([^'")]+)\1\)/g, (m, q, u) => {
  if (/^(data:|https?:|#|%23)/.test(u)) return m;
  const f = path.resolve(base, u);
  if (!fs.existsSync(f)) { console.warn('missing', f); return m; }
  return `url(data:${MIME[path.extname(f)] || 'application/octet-stream'};base64,${fs.readFileSync(f).toString('base64')})`;
});

let html = html0.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => {
  const f = path.resolve(dir, href);
  return `<style>/* ${href} */\n${inlineCssUrls(fs.readFileSync(f, 'utf8'), path.dirname(f))}</style>`;
});
html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => {
  const f = path.resolve(dir, src);
  return `<script>/* ${src} */\n${fs.readFileSync(f, 'utf8').replace(/<\/script/gi, '<\\/script')}</script>`;
});
fs.writeFileSync(out, html);
console.log(`wrote ${out} (${(fs.statSync(out).size / 1024).toFixed(0)} KB)`);
