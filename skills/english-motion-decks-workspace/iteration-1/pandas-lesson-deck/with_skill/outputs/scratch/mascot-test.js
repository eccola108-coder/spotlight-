// Render the panda rig in several palettes / moods / sizes for visual review
const { chromium } = require('playwright');
const path = require('path');
const RIG = path.resolve(__dirname, '../pandas/mascot/mascot-rig.js');
const out = process.argv[2] || 'mascot.png';
const acts = process.argv[3] || '';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1800, height: 1100 } });
  p.on('pageerror', e => console.log('ERR', e.message));
  p.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  await p.setContent(`<!doctype html><body style="margin:0;background:#FFF3DC;font:700 14px system-ui">
  <div style="display:flex;flex-wrap:wrap;gap:10px;padding:20px;align-items:flex-end">
   <div><chubby-panda id="big" style="width:520px" mood="calm" perch="ground" idle="none"></chubby-panda></div>
   <div><chubby-panda style="width:300px" morph="qinling" mood="happy" idle="none"></chubby-panda></div>
   <div><chubby-panda style="width:300px" morph="winter" mood="calm" idle="none"></chubby-panda></div>
   <div><chubby-panda style="width:300px" morph="party" mood="love" idle="none"></chubby-panda></div>
   <div style="background:#221C3D;padding:10px"><chubby-panda style="width:200px" mood="alert" idle="none"></chubby-panda></div>
   <div><chubby-panda style="width:200px" mood="angry" idle="none"></chubby-panda></div>
   <div><chubby-panda style="width:200px" mood="sleepy" idle="none"></chubby-panda></div>
   <div><chubby-panda style="width:200px" mood="curious" idle="none" bamboo></chubby-panda></div>
   <div><chubby-panda style="width:120px" mood="happy" idle="none"></chubby-panda></div>
   <div><chubby-panda style="width:120px" mood="calm" idle="none" morph="qinling"></chubby-panda></div>
  </div></body>`);
  await p.addScriptTag({ path: RIG });
  await p.waitForTimeout(400);
  if (acts) await p.evaluate(a => { document.querySelectorAll('chubby-panda').forEach((el, i) => { const n = a.split(',')[i % a.split(',').length]; if (el[n]) el[n](); }); }, acts);
  await p.waitForTimeout(acts ? 700 : 1500);
  await p.screenshot({ path: out });
  await b.close();
})();
