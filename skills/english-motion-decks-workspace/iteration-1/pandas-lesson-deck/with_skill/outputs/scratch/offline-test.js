// Open the single-file build with every network request blocked; check fonts, errors and a few slides.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  const blocked = [];
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file:') || u.startsWith('data:')) r.continue(); else { blocked.push(u); r.abort(); } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../pandas/Pandas_offline.html'));
  await p.waitForTimeout(5000);
  const fonts = await p.evaluate(() => ({ fraunces: document.fonts.check('600 64px Fraunces'), manrope: document.fonts.check('600 20px Manrope'), slides: Deck.slides.length }));
  console.log('fonts:', fonts);
  await p.screenshot({ path: path.join(__dirname, 'offline-01.png') });
  for (const i of [4, 10]) { await p.evaluate(i => Deck.go(i), i); await p.waitForTimeout(4500); await p.screenshot({ path: path.join(__dirname, `offline-${String(i + 1).padStart(2, '0')}.png`) }); }
  console.log('blocked requests:', blocked.length, blocked.slice(0, 3));
  console.log('errors:', errs.length, errs.slice(0, 3));
  await b.close();
})();
