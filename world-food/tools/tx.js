// capture mid-transition frames: node tools/tx.js outDir  (slide i → i+1 for each i)
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
(async () => {
  const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const list = (process.argv[3] || '1,2,3,4,7,8').split(',').map(Number);
  for (const i of list) {
    await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?s=' + i); await p.waitForTimeout(1800);
    await p.evaluate(() => Deck.next());
    for (const ms of [250, 550]) { await p.waitForTimeout(ms === 250 ? 250 : 300); await p.screenshot({ path: path.join(out, `t${i}_${ms}.png`) }); }
  }
  await b.close();
})();
