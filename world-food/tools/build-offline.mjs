// Builds one self-contained file (fonts, kit, lesson, voice inlined) for iPad Files / Safari with no internet.
// node tools/build-offline.mjs  →  Where_Is_It_From_offline.html
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let html = rd('index.html');

/* fonts → data URIs */
let fonts = rd('kit/fonts.css').replace(/url\(\.\.\/fonts\/([^)]+)\)/g, (m, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, 'fonts', f)).toString('base64')})`);
html = html.replace('<link rel="stylesheet" href="kit/fonts.css">', `<style>${fonts}</style>`);
html = html.replace('<link rel="stylesheet" href="deck.css">', () => `<style>${rd('deck.css')}</style>`);

/* voice: embed the ElevenLabs take as base64 if it is there */
const take = path.join(ROOT, 'audio', 'elliot_take.mp3');
const voice = fs.existsSync(take) ? `<script>window.VOICE_DATA="${fs.readFileSync(take).toString('base64')}";</script>\n` : '';
if (!voice) console.warn('audio/elliot_take.mp3 not found: the offline file will use the device voice');

html = html.replace(/<script src="([^"]+)"><\/script>\n?/g, (m, src) => (src === 'audio/clips.js' ? voice : '') + `<script>\n${rd(src).replace(/<\/script/gi, '<\\/script')}\n</script>\n`);
const out = path.join(ROOT, 'Where_Is_It_From_offline.html');
fs.writeFileSync(out, html);
console.log('wrote', path.basename(out), (fs.statSync(out).size / 1024).toFixed(0) + ' KB');
