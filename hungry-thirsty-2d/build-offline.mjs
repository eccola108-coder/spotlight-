// Build one self-contained HTML file (fonts, GSAP, kit-2d, voice clips all inlined).
// Usage: node build-offline.mjs            -> Hungry_Thirsty_2D_offline.html
// Works from disk (Files app, Safari, AirDrop, USB) with no internet and no server.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const read = p => readFileSync(resolve(here, p));
const b64 = p => read(p).toString('base64');
let html = read('index.html').toString();

// fonts preload -> drop (fonts get inlined in the CSS)
html = html.replace(/<link rel="preload"[^>]*>\n?/g, '');

// stylesheet -> <style> with fonts as data: URLs
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, href) => {
  let css = read(href).toString();
  css = css.replace(/url\((\.\.\/kit-2d\/vendor\/fonts\/[^)]+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${b64(f)})`);
  return `<style>\n${css}\n</style>`;
});

// scripts -> inline; voice clips -> data: URLs
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, src) => {
  let js = read(src).toString();
  if (src.endsWith('/clips.js')) {
    const dir = src.replace(/[^/]*$/, '');
    js = js.replace(/"file":"([^"]+\.mp3)"/g, (_, f) => `"file":"${f}","src":"data:audio/mpeg;base64,${b64(dir + f)}"`);
  }
  return `<script>\n${js.replace(/<\/script/gi, '<\\/script')}\n</script>`;
});

const out = resolve(here, 'Hungry_Thirsty_2D_offline.html');
writeFileSync(out, html);
console.log('wrote', out, (html.length / 1024).toFixed(0) + ' KB');
