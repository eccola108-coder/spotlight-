// Flat pictures of the seven views, for devices without 3D: node flats.js <page.html> <folder for png> [tree,box]
const { chromium } = require('playwright'); const [,, page, out, only] = process.argv;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 300, height: 220 } }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('file://' + page + '#q=1'); await p.waitForFunction('window.lesson && !lesson.S.busy', null, { timeout: 90000 }); await p.addStyleTag({ content: '#card,#garland,#tools,.btn{display:none!important}' });
  await p.setViewportSize({ width: 1500, height: 860 });
  await p.evaluate(() => lesson.world.scene.traverse(m => { const x = m.material?.uniforms?.uBlink; if (x && !x.set) { x.set = 1; Object.defineProperty(x, 'value', { get: () => 0, set() {} }); } }));      // eyes stay open
  for (const k of only ? only.split(',') : ['tree', 'chair', 'box', 'next', 'behind', 'front', 'wide']) { await p.evaluate(k => { const W = lesson.world; W.resize(1500, 860, { top: 0, bottom: 0, left: 0, right: 0 }); W.place(k === 'wide' ? 'front' : k); return W.goto(k, 0); }, k); await p.waitForTimeout(700); await p.screenshot({ path: `${out}/flat-${k}.png` }); }
  await b.close();
})();
