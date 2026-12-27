// Bundles the lesson into one offline HTML file.
//   node web/build.mjs                          -> /home/user/of-work/build/rose_test.html
//   node web/build.mjs --dev [--port 5180]      serves it unbundled: every reload rebuilds the code, assets are plain files
//   --entry web/test/post-test.js --assets web/assets.json --out file.html --no-minify
// assets.json: { "name": { "file": path, "optional": true? } }; path relative to web/, or @build/..., @modules/...
// Needs node_modules in $OF_MODULES (default /home/user/of-work/js/node_modules).
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';

const web = path.dirname(fileURLToPath(import.meta.url));
const MODULES = process.env.OF_MODULES ?? '/home/user/of-work/js/node_modules', BUILD = process.env.OF_BUILD ?? '/home/user/of-work/build';
const esbuild = createRequire(path.join(MODULES, 'x.js'))('esbuild');

const locate = f => f.startsWith('@modules/') ? path.join(MODULES, f.slice(9)) : f.startsWith('@build/') ? path.join(BUILD, f.slice(7)) : path.resolve(web, f);
export function readAssets(file) {
  const out = [];
  for (const [name, a] of Object.entries(JSON.parse(fs.readFileSync(file, 'utf8')))) {
    const p = locate(a.file);
    if (fs.existsSync(p)) out.push({ name, path: p, ext: path.extname(p).slice(1) });
    else if (a.optional) console.warn(`  (missing, optional) ${name}: ${p}`);
    else throw new Error(`asset ${name}: no file ${p}`);
  }
  return out;
}
const bundle = async (entry, minify, sourcemap = false) => {
  const r = await esbuild.build({ entryPoints: [entry], bundle: true, write: false, format: 'esm', target: ['safari16', 'chrome110'], minify, sourcemap: sourcemap && 'inline',
    nodePaths: [MODULES], legalComments: 'none', define: { 'import.meta.url': '"https://embedded.invalid/"' }, loader: { '.css': 'text' }, logLevel: 'warning' });
  return r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
};
const template = () => fs.readFileSync(path.join(web, 'index.template.html'), 'utf8');
const fill = (html, assets, code) => html.replace('<!--ASSETS-->', () => assets).replace('<!--CODE-->', () => `<script type="module">${code}</script>`);

export async function build({ entry = path.join(web, 'src/main.js'), assets = path.join(web, 'assets.json'), out = path.join(BUILD, 'rose_test.html'), minify = true } = {}) {
  const list = readAssets(assets), code = await bundle(entry, minify);
  const tags = list.map(a => `<script type="application/octet-stream" data-asset="${a.name}" data-ext="${a.ext}">${fs.readFileSync(a.path).toString('base64')}</script>`).join('\n');
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, fill(template(), tags, code));
  console.log(`${out}  ${(fs.statSync(out).size / 1e6).toFixed(2)} MB (code ${(code.length / 1e6).toFixed(2)} MB, ${list.length} assets)`);
  return out;
}

function serve({ entry, assets, port }) {
  createServer(async (q, s) => {
    const url = new URL(q.url, 'http://x');
    try {
      const list = readAssets(assets);
      if (url.pathname === '/') {
        const map = Object.fromEntries(list.map(a => [a.name, `/asset/${encodeURIComponent(a.name)}?.${a.ext}`]));
        s.setHeader('content-type', 'text/html; charset=utf-8'); s.setHeader('cache-control', 'no-store');
        return s.end(fill(template(), `<script>window.__ASSET_URLS__=${JSON.stringify(map)}</script>`, await bundle(entry, false, true)));
      }
      const a = url.pathname.startsWith('/asset/') && list.find(a => a.name === decodeURIComponent(url.pathname.slice(7)));
      if (!a) { s.statusCode = 404; return s.end(); }
      s.setHeader('cache-control', 'no-store'); fs.createReadStream(a.path).pipe(s);
    } catch (e) { s.statusCode = 500; s.end(String(e.message)); console.error(e.message); }
  }).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}/`));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
  const o = { entry: path.resolve(arg('entry', path.join(web, 'src/main.js'))), assets: path.resolve(arg('assets', path.join(web, 'assets.json'))) };
  if (process.argv.includes('--dev')) serve({ ...o, port: +arg('port', 5180) });
  else await build({ ...o, out: path.resolve(arg('out', path.join(BUILD, 'rose_test.html'))), minify: !process.argv.includes('--no-minify') });
}
