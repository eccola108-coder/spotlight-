// Flat pictures of all places, for devices without 3D: node flats.js <page.html> <folder for png> <4|5> [tree,box]
const { chromium } = require('playwright'); const [,, page, out, task, only] = process.argv, W = 1500, H = 860;
const LIST = { 4: ['tree', 'chair', 'box', 'next', 'behind', 'front', 'wide4', 'clock4'], 5: ['ski', 'skate', 'snowman', 'snowman2', 'gift', 'gift2', 'sing', 'wide5', 'clock5'] }, SEC = { ski: 1.9, skate: 5.8, snowman: 3.9, snowman2: 4.2, gift: 1.2, gift2: 3.4, sing: 2.2 };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 300, height: 220 } }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto(`file://${page}#one&q=0&t=${task}`); await p.waitForFunction('window.lesson && !lesson.S.busy', null, { timeout: 90000 }); await p.addStyleTag({ content: '#card,#garland,#tools,#clock,.btn{display:none!important}' }); await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(300);
  await p.evaluate(() => {
    const w = lesson.world, E = w.E, R = E.R, real = R.render.bind(R); window.requestAnimationFrame = () => 0; const open = () => E.set.scene.traverse(m => { const x = m.material?.uniforms?.uBlink; if (x && !x.set) { x.set = 1; Object.defineProperty(x, 'value', { get: () => 0, set() {} }); } });      // eyes stay open
    window.take = (k, sec) => { E.resize(innerWidth, innerHeight, { top: 0, bottom: 0, left: 0, right: 0 }); open(); const n = k.replace(/\d/, ''), done = /2$/.test(k), clock = n === 'clock', wide = n === 'wide'; w.place(wide || clock ? (lesson.S.task === 4 ? 'front' : 'skate') : n, {}); w.tower.set(570 + 15 * lesson.S.task); w.goto(clock ? 'tower' : n, 0); R.render = () => {}; const go = s => { for (let i = 0; i < s * 20; i++) w.frame(.05, 0); }; go(.3); if (done) w.happy(true); go(sec); R.render = real; w.frame(.02, 0); w.frame(.02, 0); return clock ? w.tower.where().map(Math.round) : 0; };
  });
  for (const k of only ? only.split(',') : LIST[task]) { const r = await p.evaluate(([k, s]) => take(k, s), [k, SEC[k] || .5]); if (r) console.log(k, r); await p.screenshot({ path: `${out}/flat-${k}.png` }); }
  await b.close();
})();
