// Snapshot actions mid-motion, frame-exact (paused rig + step)
const { chromium } = require('playwright');
const path = require('path');
const RIG = path.resolve(__dirname, '../pandas/mascot/mascot-rig.js');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1800, height: 820 } });
  p.on('pageerror', e => console.log('ERR', e.message));
  const cells = [['munch', 0.8, 'bamboo'], ['wave', 0.7, ''], ['heartWings', 0.6, ''], ['roll', 0.55, ''], ['roll', 0.8, ''], ['hop', 0.35, ''], ['dance', 0.9, ''], ['shake', 0.5, ''], ['hiss', 0.6, ''], ['flap', 0.5, '']];
  await p.setContent(`<!doctype html><body style="margin:0;background:#EEF6E4;font:700 16px system-ui"><div style="display:grid;grid-template-columns:repeat(5,340px);gap:10px;padding:20px">${cells.map(([a, t, x]) => `<figure style="margin:0;text-align:center;padding-top:40px"><chubby-panda data-a="${a}" data-t="${t}" ${x} idle="none" style="width:260px"></chubby-panda><figcaption>${a} @${t}s</figcaption></figure>`).join('')}</div></body>`);
  await p.addScriptTag({ path: RIG });
  await p.evaluate(() => {
    document.querySelectorAll('chubby-panda').forEach(el => {
      el.paused = true; el._blinkAt = 1e9; el._saccadeAt = 1e9; el._tiltAt = 1e9; el._nibbleAt = 1e9;
      for (let i = 0; i < 20; i++) el.step(1 / 30);
      el[el.dataset.a]();
      const n = Math.round(+el.dataset.t * 60); for (let i = 0; i < n; i++) el.step(1 / 60);
    });
  });
  await p.waitForTimeout(200);
  await p.screenshot({ path: process.argv[2] || 'actions.png' });
  await b.close();
})();
