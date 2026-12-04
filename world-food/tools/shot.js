// QA screenshot helper: node tools/shot.js <page relative to world-food> <out.png> [width] [height] [waitMs] [evalJs]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [page = 'playground.html', out = 'shot.png', w = 1600, h = 1000, wait = 1500, js = ''] = process.argv.slice(2);
  const browser = await chromium.launch();
  const p = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
  const url = 'file://' + path.resolve(__dirname, '..', page);
  await p.goto(url);
  await p.waitForTimeout(+wait);
  if (js) { await p.evaluate(js); await p.waitForTimeout(+wait); }
  await p.screenshot({ path: out });
  if (errs.length) console.log(errs.join('\n')); else console.log('no errors');
  await browser.close();
})();
