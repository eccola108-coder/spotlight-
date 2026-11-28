const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1300, height: 820 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../pandas/mascot/playground.html'));
  await p.waitForTimeout(500);
  for (const sel of ['#moods button', '#acts button', '#morphs button']) {
    const n = await p.locator(sel).count();
    for (let i = 0; i < n; i++) { await p.locator(sel).nth(i).click(); await p.waitForTimeout(250); }
  }
  await p.locator('#opt-bamboo').check(); await p.locator('#opt-perch').check();
  await p.locator('#moods button').first().click();
  await p.waitForTimeout(900);
  await p.screenshot({ path: 'playground.png' });
  console.log('errors:', errs.length, errs.slice(0, 5));
  await b.close();
})();
