#!/usr/bin/env node
/* Build one self-contained HTML file (all CSS, JS and fonts inlined) that opens from the iPad Files app,
   a USB stick or an e-mail attachment, with no network.
   usage: node tools/build_offline.mjs [deckDir] [out.html] */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const deck = path.resolve(process.argv[2] || path.join(here, '..'));
const out = path.resolve(process.argv[3] || path.join(deck, 'Reflexive_Pronouns_offline.html'));
let html = fs.readFileSync(path.join(deck, 'index.html'), 'utf8');
const read = rel => fs.readFileSync(path.join(deck, rel), 'utf8');

html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => `<style>/* ${href} */\n${read(href)}\n</style>`);
html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => `<script>/* ${src} */\n${read(src).replace(/<\/script/gi, '<\\/script')}\n</script>`);
if (/<link rel="stylesheet"|<script src=/.test(html)) throw new Error('something was not inlined');
fs.writeFileSync(out, html);
console.log(`${path.relative(process.cwd(), out)}  ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
