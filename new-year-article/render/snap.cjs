// Photographs the scenes: node snap.cjs <out folder> <file with the list of shots> [name ...]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1180, height: 820 } });
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('CON', m.text()));
  await p.goto('file://' + __dirname + '/live.html'); await p.waitForFunction(() => window.world, null, { timeout: 40000 });
  await p.addScriptTag({ path: __dirname + '/scenes.js' });
  const [out, list, ...only] = process.argv.slice(2), J = JSON.parse(fs.readFileSync(list, 'utf8')); fs.mkdirSync(out, { recursive: true });
  for (const [n, q] of Object.entries(J)) { if (only.length && !only.includes(n)) continue; const t = Date.now(), k = +process.env.K || 1; q.w = Math.round(q.w * k); q.h = Math.round(q.h * k);
    const u = await p.evaluate(q => shot(q), q); fs.writeFileSync(path.join(out, n + '.png'), Buffer.from(u.split(',')[1], 'base64')); console.log(n, Date.now() - t, 'ms'); }
  await b.close(); })();
