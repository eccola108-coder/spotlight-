const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1700, height: 900 } });
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  await p.setContent(`<!doctype html><body style="margin:0;background:#FFF3DC;font:700 14px system-ui"><div id="g" style="display:grid;grid-template-columns:repeat(7,230px);gap:12px;padding:16px"></div></body>`);
  await p.addScriptTag({ path: path.resolve(__dirname, '../pandas/mascot/mascot-rig.js') });
  await p.addScriptTag({ path: path.resolve(__dirname, '../pandas/art.js') });
  await p.evaluate(() => {
    const A = window.PandaArtwork, g = document.getElementById('g');
    const items = [...Object.entries(A.vocab), ...A.life.map((f, i) => ['life' + i, f]), ['swim', A.swim]];
    items.forEach(([k, f]) => { const d = document.createElement('figure'); d.style.cssText = 'margin:0;text-align:center;background:radial-gradient(circle at 50% 40%,#fff,#FCEBD2);border-radius:24px;padding:8px'; d.innerHTML = A.svg(f, k).replace('<svg ', '<svg style="width:210px;height:210px" ') + `<figcaption>${k}</figcaption>`; g.appendChild(d); });
    const s = document.createElement('style'); s.textContent = A.css; document.head.appendChild(s);
  });
  await p.waitForTimeout(600);
  await p.screenshot({ path: 'art1.png' });
  await b.close();
})();
