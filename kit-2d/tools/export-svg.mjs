// Export every Art2D item and character as a standalone .svg file (gradients included).
// Usage: node kit-2d/tools/export-svg.mjs   -> kit-2d/art/svg/*.svg
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const kit = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { window: {} }; ctx.globalThis = ctx.window; vm.createContext(ctx);
for (const f of ['art/food-drinks.js', 'art/characters.js']) vm.runInContext(readFileSync(resolve(kit, f), 'utf8'), ctx);
const A = ctx.window.Art2D;
const out = resolve(kit, 'art/svg'); mkdirSync(out, { recursive: true });
const head = '<?xml version="1.0" encoding="UTF-8"?>\n';
for (const n of A.names) {
  writeFileSync(resolve(out, `${n}.svg`), head + A.svg(n, { standalone: true, uid: n }).replace('<svg ', '<svg width="440" height="472" '));
  writeFileSync(resolve(out, `${n}-noface.svg`), head + A.svg(n, { standalone: true, face: false, uid: n + 'nf' }).replace('<svg ', '<svg width="440" height="472" '));
}
for (const k of A.characters) {
  const svg = A.characterSVG(k, { uid: k }).replace('<svg ', `<svg width="400" height="640" `).replace('>', `><defs>${A.defs()}</defs>`);
  writeFileSync(resolve(out, `character-${k}.svg`), head + svg);
}
console.log('exported', A.names.length * 2 + A.characters.length, 'files to', out);
