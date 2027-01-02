// node tools/touch-test.js FILE.html : finger, palm, Apple Pencil and two-finger checks (Playwright, Chromium)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true }), p = await c.newPage();
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(400);
  const cdp = await c.newCDPSession(p), wait = ms => p.waitForTimeout(ms);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id = 0, r = 10]) => ({ x, y, id, radiusX: r, radiusY: r })) });
  const pen = (type, x, y, buttons = 1) => cdp.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', buttons, pointerType: 'pen', clickCount: 1 });
  const at = async q => { const r = await p.locator(q).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const tap = async (q, r) => { const [x, y] = Array.isArray(q) ? q : await at(q); await touch('touchStart', [[x, y, 0, r]]); await wait(40); await touch('touchEnd', []); await wait(60); };
  const st = () => p.evaluate(() => ({ page: GAME.S.page, i: GAME.S.i, done: GAME.S.done.slice(), tried: GAME.S.tried.slice(), to: GAME.drum.to, p: GAME.drum.p, inked: document.querySelector('#stage').classList.contains('inked'), pen: GAME.S.pen }));
  const red = () => p.evaluate(() => { const k = document.querySelector('#ink'), d = k.getContext('2d').getImageData(0, 0, k.width, k.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
  const res = [], ok = (n, v) => res.push([v ? 'ok  ' : 'FAIL', n]);
  const fresh = i => p.evaluate(i => { GAME.S.done.fill(0); GAME.S.tried.fill(0); if (GAME.S.pen) GAME.act('pen'); GAME.open('play', i); }, i);

  await tap('.start'); ok('a finger tap opens the next page', (await st()).page === 'rule');
  await fresh(0); await tap('.key.t', 70); ok('a broad fingertip still answers', (await st()).done[0] > 0);
  await fresh(0); let [x, y] = await at('.key.n');
  await touch('touchStart', [[x, y, 0], [400, 300, 1]]); await wait(40); await touch('touchEnd', []); await wait(80); ok('two fingers answer nothing', !(await st()).tried[0]);
  await touch('touchStart', [[x, y, 0]]); await wait(30); await touch('touchStart', [[x, y, 0], [500, 300, 1]]); await wait(30); await touch('touchEnd', []); await wait(80); ok('a second finger cancels the tap', !(await st()).tried[0]);
  await touch('touchStart', [[x, y, 0]]); await touch('touchMove', [[x + 14, y + 8, 0]]); await touch('touchEnd', []); await wait(80); ok('a small slip is still a tap', (await st()).tried[0] === 1);
  ok('the wrong letter stands in red', await p.evaluate(() => document.querySelector('#mark').classList.contains('bad') && document.querySelector('#mark').textContent === 'N'));
  await tap('.key.t'); ok('it can be put right', (await st()).done[0] === 1);

  await fresh(1); [x, y] = await at('.key.n'); const s = await at('#slot');
  await touch('touchStart', [[x, y]]); for (let k = 1; k <= 8; k++) { await touch('touchMove', [[x + (s[0] - x) * k / 8, y + (s[1] - y) * k / 8]]); await wait(16); } await touch('touchEnd', []); await wait(80);
  ok('a letter can be carried to the dotted line', (await st()).done[1] === 2);
  await fresh(1); await touch('touchStart', [[x, y]]); for (let k = 1; k <= 8; k++) { await touch('touchMove', [[x - 60 * k, y - 50 * k]]); await wait(16); } await touch('touchEnd', []); await wait(80);
  ok('dropped elsewhere it goes back', !(await st()).done[1] && await p.evaluate(() => !document.querySelector('.lift') && document.querySelector('.key.n').style.visibility === ''));

  const reel = await at('#reel'); await fresh(0);
  await touch('touchStart', [reel]); for (let k = 1; k <= 10; k++) { await touch('touchMove', [[reel[0], reel[1] - 22 * k]]); await wait(16); } await wait(140); await touch('touchEnd', []); await wait(900);
  let q = await st(); ok('the drum turns with the finger and stops at a name (' + q.p.toFixed(2) + ')', q.to === 2 && Math.abs(q.p - 2) < .02);
  await tap([reel[0], reel[1] + 105]); await wait(900); q = await st(); ok('a tap on the next name turns to it', q.to === 3);
  await touch('touchStart', [reel]); await touch('touchMove', [[reel[0], reel[1] - 60]]); await touch('touchStart', [[reel[0], reel[1] - 60, 0], [300, 300, 1]]); await wait(40); ok('a second finger lets the drum go', !(await p.evaluate(() => GAME.drum.held))); await touch('touchEnd', []); await wait(900);
  q = await st(); ok('and it does not hang between two names', Math.abs(q.p - Math.round(q.p)) < .02);

  await fresh(0); await pen('mousePressed', 300, 300); for (let k = 1; k <= 10; k++) await pen('mouseMoved', 300 + k * 12, 300 + k * 5); ok('the Pencil writes at once', await red() > 200);
  await touch('touchStart', [[x, y, 5, 60]]); await wait(30); await touch('touchEnd', []); ok('the palm answers nothing while the Pencil writes', !(await st()).tried[0] && !(await st()).done[0]);
  const before = await red(); for (let k = 1; k <= 5; k++) await pen('mouseMoved', 420 + k * 12, 350 + k * 5); ok('and the line goes on', await red() > before);
  await pen('mouseReleased', 480, 375); await touch('touchStart', [[x, y, 5, 60]]); await wait(30); await touch('touchEnd', []); await wait(30); ok('nor just after it', !(await st()).tried[0] && !(await st()).done[0]);
  await wait(600); await tap('#wipe'); ok('«Стереть» clears the ink', await red() === 0 && !(await st()).inked);
  await touch('touchStart', [[x, y, 5, 60]]); await wait(30); await pen('mousePressed', 300, 320); await pen('mouseMoved', 340, 330); await touch('touchEnd', []); await pen('mouseReleased', 340, 330); await wait(60); ok('a palm that lay there before the Pencil answers nothing', !(await st()).tried[0] && !(await st()).done[0]);
  // Safari also reports the Pencil as a touch: palm and Pencil together must not rub out the line
  await p.evaluate(() => GAME.act('wipe')); await wait(600); await pen('mousePressed', 300, 300); for (let k = 1; k <= 8; k++) await pen('mouseMoved', 300 + k * 12, 300);
  await p.evaluate(() => { const e = new Event('touchstart', { bubbles: true, cancelable: true }); Object.defineProperty(e, 'touches', { value: [{ touchType: 'stylus' }, { touchType: 'direct' }] }); document.body.dispatchEvent(e); }); await pen('mouseReleased', 396, 300); ok('palm and Pencil in one touch event keep the line', await red() > 200);
  await wait(600); await p.evaluate(() => GAME.act('wipe'));
  await tap('#pen'); await touch('touchStart', [[300, 300]]); for (let k = 1; k <= 6; k++) await touch('touchMove', [[300 + k * 15, 300]]); await touch('touchEnd', []); ok('with the red pen on a finger writes', await red() > 200);
  await tap('.key.n'); ok('and does not answer by accident', !(await st()).tried[0] && !(await st()).done[0]);
  await touch('touchStart', [[300, 400]]); await touch('touchMove', [[340, 400]]); const n1 = await red(); await touch('touchStart', [[340, 400, 0], [600, 300, 1]]); await wait(30); await touch('touchEnd', []); ok('two fingers leave no stray line', await red() < n1);
  await tap('#pen'); await tap('#wipe'); await fresh(0); await touch('touchStart', [[x, y]]); await wait(900); await touch('touchEnd', []); await wait(60); ok('a long press opens no menu and still counts', (await st()).tried[0] === 1 || (await st()).done[0] > 0);
  await tap([300, 300]); await tap([300, 300]); ok('a double tap does not enlarge the page', await p.evaluate(() => visualViewport.scale === 1 && scrollX === 0 && scrollY === 0));
  await p.evaluate(() => { GAME.S.done.fill(2); GAME.open('clock'); }); for (let i = 0; i < 5; i++) { await tap(`[data-act=put${i}]`); await wait(80); } await wait(1700); ok('quick taps put in all five gears and the clock runs', await p.evaluate(() => GAME.S.run && GAME.S.placed.every(Boolean)));
  await tap('#again'); q = await st(); ok('«Ещё раз» starts again in a new order', q.page === 'play' && q.done.every(v => !v) && await p.evaluate(() => GAME.S.order.join('') !== '01234'));
  for (const r of res) console.log(...r); console.log(res.filter(r => r[0] === 'FAIL').length, 'failed of', res.length, '| page errors:', errors.length ? errors : 'none');
  await b.close();
})();
