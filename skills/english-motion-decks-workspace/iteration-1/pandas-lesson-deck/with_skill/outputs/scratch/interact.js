// Click through the interactive parts of the deck and screenshot the states.
const { chromium } = require('playwright');
const path = require('path');
const OUT = path.resolve(__dirname, 'interact');
require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../pandas/index.html'));
  await p.waitForTimeout(4500);
  const go = async (i, wait = 2600) => { await p.evaluate(i => Deck.go(i), i); await p.waitForTimeout(wait); };
  const shot = n => p.screenshot({ path: path.join(OUT, n + '.png') });
  const log = (...a) => console.log(...a);

  /* 2 · true / false */
  await go(1);
  await p.locator('#s-guess .tf').nth(0).click(); await p.waitForTimeout(900);
  await p.locator('#s-guess .tf').nth(2).click(); await p.waitForTimeout(1000);
  await shot('02-flipped');
  log('flipped cards:', await p.locator('#s-guess .tf.open').count());

  /* 3 · vocabulary tap */
  await go(2);
  await p.locator('#s-words1 .vocab').nth(2).click(); await p.waitForTimeout(400);
  log('vocab speaking class:', await p.locator('#s-words1 .vocab.speaking').count(), '| lit marks:', await p.locator('#s-words1 mark.on').allTextContents());
  await shot('03-vocab-tap');

  /* 6 · body: hover a callout */
  await go(5, 3200);
  await p.locator('#s-body .callout').nth(3).hover(); await p.waitForTimeout(600);
  await shot('06-hover-teeth');

  /* 7 · food: after the 24-hour hand has gone round */
  await go(6, 9500);
  log('food hours:', await p.locator('#food-hours').textContent());
  await shot('07-food-done');

  /* 10 · grammar: token mid-flight */
  await go(9, 1800);
  await p.waitForFunction(() => { const s = Scenes['s-grammar']; if (!s.ready) return false; const T = ((performance.now() - s.t0) / 1000) % 3.2; return T > 0.9 && T < 1.1; }, null, { timeout: 8000 });
  await shot('10-grammar-token');

  /* 11 · quiz: right, wrong, then finish */
  await go(10);
  const opt = t => p.locator('#s-quiz .quiz__opt', { hasText: t }).first();
  await opt('China').click(); await p.waitForTimeout(500); await shot('11-quiz-right');
  log('right state:', await p.locator('#s-quiz .quiz__opt.right').count(), '| why:', await p.locator('#s-quiz .quiz__why').textContent());
  await p.waitForTimeout(2000);
  await p.locator('#s-quiz .quiz__opt').filter({ hasText: /^Beat$/ }).count();
  await opt('eat').click(); await p.waitForTimeout(500); await shot('11-quiz-wrong');
  log('wrong state:', await p.locator('#s-quiz .quiz__opt.wrong').count(), '| right shown:', await p.locator('#s-quiz .quiz__opt.right').textContent());
  await p.waitForTimeout(2300);
  for (const t of ['cub', '12', 'climb']) {
    await p.locator('#s-quiz .quiz__opt').filter({ hasText: new RegExp('^[A-F]' + t + '$') }).first().click();
    await p.waitForTimeout(2500);
  }
  await p.waitForTimeout(600);
  log('quiz done:', (await p.locator('#s-quiz .quiz__done').textContent()).trim());
  await shot('11-quiz-done');
  await p.locator('#s-quiz .quiz__again').click(); await p.waitForTimeout(500);
  log('after play again:', (await p.locator('#s-quiz .quiz__meta span').first().textContent()).trim());

  /* 12 · finale */
  await go(11, 2500);
  await p.locator('#party').click(); await p.waitForTimeout(700);
  await p.locator('#word-chips .chip').nth(4).click(); await p.waitForTimeout(300);
  await shot('12-celebrate');

  /* back to start via the button */
  await p.locator('#s-finale [data-go="0"]').click(); await p.waitForTimeout(2600);
  log('index after Back to start:', await p.evaluate(() => Deck.index));
  log('errors:', errs.length, errs.slice(0, 6));
  await b.close();
})();
