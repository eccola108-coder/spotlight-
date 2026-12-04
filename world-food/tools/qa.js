// QA: screenshots every slide (1920x1080) + contact sheet. node tools/qa.js [outDir] [slides e.g. 1,2,3] [waitMs]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const out = process.argv[2] || 'qa'; fs.mkdirSync(out, { recursive: true });
  const only = process.argv[3] ? process.argv[3].split(',').map(Number) : null;
  const wait = +(process.argv[4] || 3500);
  const page = process.env.PAGE || 'index.html';
  const browser = await chromium.launch();
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  const n = 9;
  for (let i = 1; i <= n; i++) {
    if (only && !only.includes(i)) continue;
    await p.goto('file://' + path.resolve(__dirname, '..', page) + '?s=' + i);
    await p.waitForTimeout(wait);
    if (process.env.EVAL) await p.evaluate(process.env.EVAL), await p.waitForTimeout(+(process.env.EVALWAIT || 1500));
    await p.screenshot({ path: path.join(out, `s${i}.png`) });
  }
  console.log(errs.length ? [...new Set(errs)].join('\n') : 'no errors');
  await browser.close();
})();
