// Measure hero frame times while switching individual layers off
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  await p.goto('file://' + path.resolve(__dirname, '../pandas/index.html'));
  await p.waitForTimeout(6000);
  const ft = () => p.evaluate(() => new Promise(res => { const ts = []; let last = performance.now(); const f = now => { ts.push(now - last); last = now; if (ts.length < 120) requestAnimationFrame(f); else { ts.splice(0, 5); ts.sort((a, b) => a - b); res([(ts.reduce((a, c) => a + c, 0) / ts.length).toFixed(1), ts[Math.floor(ts.length * 0.95)].toFixed(1)]); } }; requestAnimationFrame(f); }));
  console.log('baseline', await ft());
  const steps = [
    ['bamboo off', '.bam { display:none !important }'],
    ['mist off', '.mist { display:none !important }'],
    ['ring off', '.hero-ring { display:none !important }'],
    ['floaty off', '.leaf-f { display:none !important }'],
    ['ambient off', '#ambient { display:none !important }'],
    ['blobs off', '#s-hero .blob { display:none !important }'],
  ];
  for (const [name, css] of steps) { await p.addStyleTag({ content: css }); await p.waitForTimeout(300); console.log(name, await ft()); }
  await p.evaluate(() => { document.querySelector('#hero-panda').paused = true; });
  console.log('panda paused', await ft());
  await b.close();
})();
