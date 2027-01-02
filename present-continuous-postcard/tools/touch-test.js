// node tools/touch-test.js FILE.html : the exercise itself, finger, palm, Apple Pencil and two-finger checks (Playwright, Chromium)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true }), p = await c.newPage();
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(400);
  const cdp = await c.newCDPSession(p), wait = ms => p.waitForTimeout(ms);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id = 0, r = 10]) => ({ x, y, id, radiusX: r, radiusY: r })) });
  const pen = (type, x, y, buttons = 1) => cdp.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons, pointerType: 'pen', clickCount: 1 });
  const at = async q => { const r = await p.locator(q).first().boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const tap = async (q, r) => { const [x, y] = Array.isArray(q) ? q : await at(q); await touch('touchStart', [[x, y, 0, r]]); await wait(40); await touch('touchEnd', []); await wait(60); };
  const carry = async (from, to) => { await touch('touchStart', [from]); for (let k = 1; k <= 8; k++) { await touch('touchMove', [[from[0] + (to[0] - from[0]) * k / 8, from[1] + (to[1] - from[1]) * k / 8]]); await wait(16); } await touch('touchEnd', []); await wait(40); };
  const st = () => p.evaluate(() => GAME.s), act = a => p.evaluate(a => { const e = document.createElement('button'); e.dataset.act = a; GAME.press(e); }, a);
  const red = () => p.evaluate(() => { const k = document.querySelector('#ink'); if (k.hidden) return 0; const d = k.getContext('2d').getImageData(0, 0, k.width, k.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
  const res = [], ok = (n, v) => res.push([v ? 'ok  ' : 'FAIL', n]);
  const w = i => `[data-act="word:${i}"]`, fresh = async () => { await act('again'); await wait(60); };
  const KEY = ['are enjoying', 'are enjoying', 'are not visiting', 'are relaxing', 'are walking', 'are having', 'is resting', 'is drinking', 'am writing', 'are you planning'];

  await tap('.primary'); ok('a finger tap opens the rule', (await st()).page === 1);
  ok('no hint, translation or «why» button and no numbers in the text', await p.evaluate(() => { let bad = 0; for (let i = 1; i < 8; i++) { GAME.go(i); if (/Подсказка|Перевод|Почему/.test(document.body.innerText) || /\d/.test(document.querySelector('.paper').innerText)) bad++; } return !bad; }));
  ok('there is no field to type in on any page', await p.evaluate(() => { let n = 0; for (let i = 0; i < 8; i++) { GAME.go(i); n += document.querySelectorAll('input,textarea,[contenteditable]').length; } return !n; }));
  const rules = await p.evaluate(() => { GAME.go(1); const r = []; for (const m of [0, 1, 2]) for (const s of [0, 1, 2]) { document.querySelector(`[data-act="mode:${m}"]`) && GAME.press(document.querySelector(`[data-act="mode:${m}"]`)); GAME.press(document.querySelector(`[data-act="subject:${s}"]`)); r.push([...document.querySelectorAll('.say1 span')].map(e => e.textContent).join(' ')); } return r.join(' | '); });
  ok('the rule builds nine right sentences', rules === 'I am writing a postcard. | Betty is drinking lemonade. | We are walking in the park. | I am not writing a postcard. | Betty is not drinking lemonade. | We are not walking in the park. | Am I writing a postcard? | Is Betty drinking lemonade? | Are we walking in the park?');

  await fresh(); await tap(w(0), 70); ok('a broad fingertip answers; the wrong card is red', (await st()).wrong[0] === 0 && await p.evaluate(() => document.querySelector('.word').classList.contains('bad')));
  await tap(w(2)); await wait(700); ok('it can be put right', (await st()).be[0]);
  await fresh(); const [x, y] = await at(w(2)), none = async () => { await wait(300); const s = await st(); return !s.be.some(Boolean) && !s.wrong.length; };
  await touch('touchStart', [[x, y, 0], [400, 300, 1]]); await wait(40); await touch('touchEnd', []); ok('two fingers answer nothing', await none());
  await touch('touchStart', [[x, y, 0]]); await wait(30); await touch('touchStart', [[x, y, 0], [500, 300, 1]]); await wait(30); await touch('touchEnd', []); ok('a second finger cancels the tap', await none());
  await carry([x, y], [900, 120]); ok('a card let go elsewhere goes back', await none() && await p.evaluate(() => !document.querySelector('.ghost,.lift')));
  await carry([x, y], await at('.gap .slot')); await wait(700); ok('a card can be carried to the gap', (await st()).be[0]);
  await fresh(); await carry([x, y], [x + 30, y + 20]); await wait(700); ok('a small slip is still a tap', (await st()).be[0]);
  await fresh(); await tap(w(2)); await tap([x, y]); await tap([x, y]); await wait(700); let s = await st(); ok('quick extra taps do not answer step 2', s.be[0] && !s.vb[0] && !s.wrong.length);
  await fresh(); await tap('[data-act="gap:1"]'); s = await st(); ok('a tap on the other gap starts it', s.cur === 1);

  const box = () => p.evaluate(() => [...document.querySelectorAll('.paper p')].map(e => e.getBoundingClientRect().height + '').join());
  await fresh(); let still = true;
  for (let k = 0; k < 10; k++) {
    if (k % 2 === 0) { ok('page ' + (await st()).page + ' starts at gap ' + (k + 1), (await st()).cur === k); }
    const before = await box();
    await tap(w(KEY[k].startsWith('am') ? 0 : KEY[k].startsWith('is') ? 1 : 2)); await wait(620); await tap(w(2)); await wait(1200);
    if (before !== await box()) still = false;
    const t = await p.evaluate(k => document.querySelector(`[data-k="${k}"]`).innerText.replace(/\s+/g, ' ').trim(), k); // innerText keeps the hidden e of have / write
    const seen = await p.evaluate(k => [...document.querySelectorAll(`[data-k="${k}"] > span`)].map(e => [...(e.children.length ? e.children : [e])].filter(c => !c.classList.contains('cut')).map(c => c.textContent).join('')).join(' '), k);
    ok(`gap ${k + 1}: ${seen}`, seen === KEY[k]);
    if (k % 2) { await tap('.fin .primary'); await wait(80); }
  }
  ok('the lines do not jump when a word lands', still);
  const letter = await p.evaluate(() => document.querySelector('.letter').innerText.replace(/\s+/g, ' ')); ok('the letter opens with all ten answers', (await st()).page === 7 && KEY.every(a => letter.includes(a)) && letter.includes('so many families are walking in the woods and are having picnics on the grass. Betty is resting. She is drinking'));
  ok('10 of 10 at the first try', await p.evaluate(() => document.querySelector('.top').innerText.includes('10 из 10')));

  await fresh(); await pen('mousePressed', 300, 250); for (let k = 1; k <= 10; k++) await pen('mouseMoved', 300 + k * 12, 250 + k * 5); await wait(40); ok('the Pencil writes at once', await red() > 200);
  await touch('touchStart', [[x, y, 5, 60]]); await wait(30); await touch('touchEnd', []); ok('the palm answers nothing while the Pencil writes', await none());
  const n0 = await red(); for (let k = 1; k <= 5; k++) await pen('mouseMoved', 420 + k * 12, 300 + k * 5); await wait(40); ok('and the line goes on', await red() > n0);
  await pen('mouseReleased', 480, 325); await touch('touchStart', [[x, y, 5, 60]]); await wait(30); await touch('touchEnd', []); ok('nor just after it', await none());
  await wait(400); await act('next'); ok('the next page has no ink', await red() === 0); await act('prev'); ok('and the notes are kept on their page', await red() > 200);
  await tap('#wipe'); ok('«Стереть» clears the ink', await red() === 0);
  await touch('touchStart', [[x, y, 5, 60]]); await wait(30); await pen('mousePressed', 300, 320); await pen('mouseMoved', 340, 330); await touch('touchEnd', []); await pen('mouseReleased', 340, 330); ok('a palm that lay there before the Pencil answers nothing', await none());
  // Safari also reports the Pencil as a touch: palm and Pencil together must not rub out the line
  await act('wipe'); await wait(600); await pen('mousePressed', 300, 300); for (let k = 1; k <= 8; k++) await pen('mouseMoved', 300 + k * 12, 300);
  await p.evaluate(() => { const e = new Event('touchstart', { bubbles: true, cancelable: true }); Object.defineProperty(e, 'touches', { value: [{ touchType: 'stylus' }, { touchType: 'direct' }] }); document.body.dispatchEvent(e); }); await pen('mouseReleased', 396, 300); ok('palm and Pencil in one touch event keep the line', await red() > 200);
  await act('wipe'); await wait(600); await tap('#pen'); await touch('touchStart', [[300, 300]]); for (let k = 1; k <= 6; k++) await touch('touchMove', [[300 + k * 15, 300]]); await touch('touchEnd', []); ok('with the red pen on a finger writes', await red() > 200);
  await tap(w(2)); ok('and does not answer by accident', await none());
  await touch('touchStart', [[300, 400]]); await touch('touchMove', [[340, 400]]); await wait(40); const n1 = await red(); await touch('touchStart', [[340, 400, 0], [600, 300, 1]]); await wait(30); await touch('touchEnd', []); ok('two fingers leave no stray line', await red() < n1);
  await tap('#pen'); await tap('#wipe'); await touch('touchStart', [[x, y]]); await wait(900); await touch('touchEnd', []); await wait(700); ok('a long press opens no menu and still counts', (await st()).be[0]);
  await tap([300, 300]); await tap([300, 300]); ok('a double tap does not enlarge the page', await p.evaluate(() => visualViewport.scale === 1 && scrollX === 0 && scrollY === 0));
  await tap('.post'); await wait(700); ok('a tap turns the postcard over', await p.evaluate(() => document.querySelector('.post').classList.contains('back')));
  await tap('[data-act=menu]'); await tap('.item[data-act="go:5"]'); ok('the contents open a page', (await st()).page === 5 && await p.evaluate(() => document.querySelector('#menu').hidden));
  await act('go:7'); await tap('.letter .gap[data-k="6"]'); s = await st(); ok('an empty gap in the letter leads back to it', s.page === 5 && s.cur === 6);
  for (const r of res) console.log(...r); console.log(res.filter(r => r[0] === 'FAIL').length, 'failed of', res.length, '| page errors:', errors.length ? errors : 'none');
  await b.close();
})();
