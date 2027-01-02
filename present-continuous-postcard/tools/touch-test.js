// node tools/touch-test.js FILE.html : the exercise itself, the voice, finger, palm, Apple Pencil and two-finger checks (Playwright, Chromium)
const { chromium } = require('playwright');
const res = [], errors = [], lines = require('../assets/voice/lines.json');
async function open(b) {
  const c = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true }), p = await c.newPage();
  p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(() => { window.said = []; const was = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { said.push(GAME.s.saying); return was.call(this); }; });
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(400);
  const cdp = await c.newCDPSession(p), wait = ms => p.waitForTimeout(ms);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id = 0, r = 10]) => ({ x, y, id, radiusX: r, radiusY: r })) });
  const pen = (type, x, y, buttons = 1) => cdp.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons, pointerType: 'pen', clickCount: 1 });
  const at = async q => { const r = await p.locator(q).first().boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const tap = async (q, r) => { const [x, y] = Array.isArray(q) ? q : await at(q); await touch('touchStart', [[x, y, 0, r]]); await wait(40); await touch('touchEnd', []); await wait(60); };
  const carry = async (from, to) => { await touch('touchStart', [from]); for (let k = 1; k <= 8; k++) { await touch('touchMove', [[from[0] + (to[0] - from[0]) * k / 8, from[1] + (to[1] - from[1]) * k / 8]]); await wait(16); } await touch('touchEnd', []); await wait(40); };
  const st = () => p.evaluate(() => GAME.s), act = a => p.evaluate(a => { const e = document.createElement('button'); e.dataset.act = a; GAME.press(e); }, a);
  const red = () => p.evaluate(() => { const k = document.querySelector('#ink'); if (k.hidden) return 0; const d = k.getContext('2d').getImageData(0, 0, k.width, k.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
  const ok = (n, v) => res.push([v ? 'ok  ' : 'FAIL', n]);
  const w = i => `[data-act="word:${i}"]`, fresh = async () => { await act('again'); await wait(60); };
  const solve = async k => { await tap(w(KEY[k].startsWith('am') ? 0 : KEY[k].startsWith('is') ? 1 : 2)); await wait(620); await tap(w(2)); await wait(1200); };
  return { p, touch, pen, at, tap, carry, wait, st, act, red, ok, w, fresh, solve };
}
const KEY = ['are enjoying', 'are enjoying', 'are not visiting', 'are relaxing', 'are walking', 'are having', 'is resting', 'is drinking', 'am writing', 'are you planning'];

/* the parts do not depend on each other and run side by side */
const parts = [async ({ p, touch, at, tap, carry, wait, st, act, ok, w, fresh, solve }) => {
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
    await solve(k);
    if (before !== await box()) still = false;
    const t = await p.evaluate(k => document.querySelector(`[data-k="${k}"]`).innerText.replace(/\s+/g, ' ').trim(), k); // innerText keeps the hidden e of have / write
    const seen = await p.evaluate(k => [...document.querySelectorAll(`[data-k="${k}"] > span`)].map(e => [...(e.children.length ? e.children : [e])].filter(c => !c.classList.contains('cut')).map(c => c.textContent).join('')).join(' '), k);
    ok(`gap ${k + 1}: ${seen}`, seen === KEY[k]);
    if (k % 2) { await tap('.fin .primary'); await wait(80); }
  }
  ok('the lines do not jump when a word lands', still);
  const letter = await p.evaluate(() => document.querySelector('.letter').innerText.replace(/\s+/g, ' ')); ok('the letter opens with all ten answers', (await st()).page === 7 && KEY.every(a => letter.includes(a)) && letter.includes('so many families are walking in the woods and are having picnics on the grass. Betty is resting. She is drinking'));
  ok('10 of 10 at the first try', await p.evaluate(() => document.querySelector('.top').innerText.includes('10 из 10')));

}, async ({ p, touch, pen, at, tap, wait, st, act, red, ok, w, fresh }) => {
  await fresh(); const [x, y] = await at(w(2)), none = async () => { await wait(300); const s = await st(); return !s.be.some(Boolean) && !s.wrong.length; }; let s;
  await pen('mousePressed', 300, 250); for (let k = 1; k <= 10; k++) await pen('mouseMoved', 300 + k * 12, 250 + k * 5); await wait(40); ok('the Pencil writes at once', await red() > 200);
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
}, async ({ p, touch, pen, at, tap, wait, st, act, red, ok, fresh, solve }) => {
  const said = () => p.evaluate(() => said.splice(0).join()), on = () => p.evaluate(() => [...new Set([...document.querySelectorAll('.on[data-say]')].map(e => e.dataset.say))].join());
  const plain = t => t.replace(/[’']/g, "'").replace(/\s+/g, ' ').trim(), sent = id => `[data-say="${id}"]`;
  const left = async id => { const r = await p.evaluate(id => { const r = document.querySelector(`[data-say="${id}"]`).getClientRects()[0]; return [r.x + Math.min(12, r.width / 2), r.y + r.height / 2]; }, id); return r; };
  const len = await p.evaluate(ids => Promise.all(ids.map(id => new Promise(k => { const a = new Audio(); a.onloadedmetadata = () => k(a.duration); a.onerror = () => k(0); a.src = 'data:audio/mpeg;base64,' + VOICE[id]; }))), Object.keys(lines));
  ok('all ' + len.length + ' recordings open', len.every(d => d > .8 && d < 7));
  const rule = await p.evaluate(() => { const r = {}; GAME.go(1); for (const m of [0, 1, 2]) for (const s of [0, 1, 2]) { GAME.press(document.querySelector(`[data-act="mode:${m}"]`)); GAME.press(document.querySelector(`[data-act="subject:${s}"]`)); const e = document.querySelector('.say1'); r[e.dataset.say] = [...e.children].map(x => x.textContent).join(' '); } return r; });
  ok('every sentence of the rule has its own recording', Object.keys(rule).length === 9 && Object.entries(rule).every(([id, t]) => plain(t) === lines[id]));
  ok('the rule is silent until a tap', await said() === ''); await tap('.say1'); ok('a tap says the sentence of the rule and marks it', await said() === 'r22' && await on() === 'r22');
  await tap('[data-act="subject:0"]'); ok('another sentence stops the voice', await p.evaluate(() => !GAME.s.saying) && await said() === '');
  await fresh(); await tap(await left('s1')); ok('a sentence with an empty gap is silent', await said() === '');
  await solve(0); ok('a right answer does not start the voice by itself', await said() === '');
  await tap(await left('s1')); ok('a tap on the finished sentence says it', await said() === 's1' && await on() === 's1' && await p.evaluate(() => GAME.s.cur === 1));
  await wait(500); await tap('.gap[data-k="0"]'); ok('one more tap, also on the answer, says it again', await said() === 's1');
  await tap(await left('s2')); ok('the next sentence is still silent', await said() === '');
  await wait(len[Object.keys(lines).indexOf('s1')] * 1000 + 500); ok('the mark goes when the sentence is over', await on() === '' && !(await st()).saying);
  const [x, y] = await left('s1');
  await touch('touchStart', [[x, y, 0], [500, 600, 1]]); await wait(40); await touch('touchEnd', []); ok('two fingers do not start the voice', await said() === '');
  await pen('mousePressed', x, y); await pen('mouseReleased', x, y); await wait(60); ok('a tap with the Pencil says it', await said() === 's1');
  await pen('mousePressed', x, y); for (let k = 1; k <= 8; k++) await pen('mouseMoved', x + k * 12, y); await pen('mouseReleased', x + 96, y); await wait(40); const n = await red(); ok('the Pencil underlines without the voice', n > 200 && await said() === '');
  await touch('touchStart', [[x, y, 5, 60]]); await wait(30); await touch('touchEnd', []); ok('the palm after it is silent', await said() === '');
  await pen('mousePressed', x + 40, y - 14); await pen('mouseReleased', x + 40, y - 14); await wait(40); ok('a dot of the same note stays ink', await said() === '' && await red() > n);
  await wait(600); await tap('#pen'); await tap([x, y]); ok('with the red pen on a finger writes and the voice is silent', await said() === ''); await tap('#pen'); await tap('#wipe');
  await solve(1); await tap('.fin .primary'); await solve(2); await solve(3); await tap('.fin .primary'); await solve(4); await tap('.gap[data-k="4"]'); await tap(await left('s5')); ok('half of the picnic sentence is silent', await said() === '');
  await solve(5); await tap('.gap[data-k="5"]'); ok('the whole picnic sentence is said from either line', await said() === 's5' && await p.evaluate(() => document.querySelectorAll('.s.on').length === 2));
  await tap('.fin .primary'); ok('the next page stops the voice', await p.evaluate(() => !GAME.s.saying)); await said();
  for (const k of [6, 7, 8, 9]) { await solve(k); if (k % 2) await tap('.fin .primary'); }
  await wait(200); const text = await p.evaluate(() => { const r = {}; for (const e of document.querySelectorAll('.letter .s')) r[e.dataset.say] = e.innerText; return r; });
  ok('the letter opens in silence', await said() === '' && (await st()).page === 7);
  ok('every sentence of the letter has its own recording', Object.keys(text).length === 14 && Object.entries(text).every(([id, t]) => plain(t).replace(/Ann$/, 'Ann.') === lines[id]));
  ok('nothing of the letter is left without a voice', await p.evaluate(() => { const c = document.querySelector('.letter').cloneNode(true); c.querySelectorAll('.s').forEach(e => e.remove()); return !c.textContent.trim(); }));
  const heard = []; for (const id of Object.keys(text)) { await tap(await left(id)); heard.push(await said()); } ok('each of them is said after its tap', heard.join() === Object.keys(text).join());
}];
(async () => {
  const b = await chromium.launch();
  await Promise.all(parts.map(async f => f(await open(b))));
  for (const r of res) console.log(...r); console.log(res.filter(r => r[0] === 'FAIL').length, 'failed of', res.length, '| page errors:', errors.length ? errors : 'none');
  await b.close();
})();
