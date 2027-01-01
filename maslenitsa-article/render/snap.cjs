// Photographs the 3D scenes of "Happy Maslenitsa!" (live.html made by patch.py) with transparent ground.
// node snap.cjs <out folder> '<json {name: {k: scene, w, h, rot, tilt, span, cx, cy, t, hide: [parts], clip: [[x, y, z, constant]]}}>'
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1180, height: 820 } });
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('CON', m.text()));
  await p.goto('file://' + __dirname + '/live.html'); await p.waitForFunction(() => window.world, null, { timeout: 40000 });
  const J = JSON.parse(process.argv[3]); fs.mkdirSync(process.argv[2], { recursive: true });
  if (J.table) { console.log(JSON.stringify(await p.evaluate(() => world.table()))); delete J.table; }
  for (const [n, q] of Object.entries(J)) { const t = Date.now(); const u = await p.evaluate(q => world.shot(q.k, q), q); fs.writeFileSync(`${process.argv[2]}/${n}.png`, Buffer.from(u.split(',')[1], 'base64')); console.log(n, Date.now() - t, 'ms'); }
  await b.close(); })();
