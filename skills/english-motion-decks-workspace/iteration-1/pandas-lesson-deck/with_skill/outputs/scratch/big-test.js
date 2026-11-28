// Large frame-exact renders of chosen poses: node big-test.js out.png "action@t[,attrs]" ...
const { chromium } = require('playwright');
const path = require('path');
const RIG = path.resolve(__dirname, '../pandas/mascot/mascot-rig.js');
const out = process.argv[2], specs = process.argv.slice(3);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 560 * specs.length + 40, height: 760 } });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.setContent(`<!doctype html><body style="margin:0;background:#EEF6E4;font:700 16px system-ui"><div style="display:flex;gap:20px;padding:20px">${specs.map(s => { const [at, attrs] = s.split('|'); const [a, t] = at.split('@'); return `<figure style="margin:0;text-align:center;padding-top:60px"><chubby-panda data-a="${a}" data-t="${t || 0}" ${attrs || ''} idle="none" style="width:520px"></chubby-panda><figcaption>${s}</figcaption></figure>`; }).join('')}</div></body>`);
  await p.addScriptTag({ path: RIG });
  await p.evaluate(() => {
    document.querySelectorAll('chubby-panda').forEach(el => {
      el.paused = true; el._blinkAt = 1e9; el._saccadeAt = 1e9; el._tiltAt = 1e9; el._nibbleAt = 1e9;
      for (let i = 0; i < 30; i++) el.step(1 / 30);
      if (el.dataset.a && el[el.dataset.a]) el[el.dataset.a]();
      const n = Math.round(+el.dataset.t * 60); for (let i = 0; i < n; i++) el.step(1 / 60);
    });
  });
  await p.waitForTimeout(200);
  await p.screenshot({ path: out });
  await b.close();
})();
