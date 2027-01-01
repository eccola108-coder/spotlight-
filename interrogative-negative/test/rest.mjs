// node rest.mjs [0|1|2|3|4]  — 0 no WebGL · 1 the text of the book, reload, answers, start again · 2 a slow line · 3 screen sizes · 4 the judge (all five without a number)
import { createRequire } from 'module';
import http from 'http';
import fs from 'fs';
import { target, judge } from '../src/judge.js';
const { chromium } = createRequire('/')('playwright');
const file = new URL('../Interrogative_and_negative.html', import.meta.url), url = file.href;
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : x); };
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const open = async (vp, init) => { const p = await (await b.newContext({ viewport: vp })).newPage(); p.on('pageerror', e => { bad++; console.log('ERR', e.message); }); if (init) await p.addInitScript(init); await p.goto(url); await p.waitForFunction(() => window.__forms); return p; };
// typed from the page of the workbook
const TASK = 'Put the sentences below in the interrogative and negative form.', BOOK = ['The musicians are performing.', 'Mary is drinking Cola.', 'The clowns are holding balloons.', 'I’m taking pictures of my friends.', 'You’re feeling tired.'];
const Q = ['Are the musicians performing?', 'Is Mary drinking Cola?', 'Are the clowns holding balloons?', 'Am I taking pictures of my friends?', 'Are you feeling tired?'], N = ['The musicians aren’t performing.', 'Mary isn’t drinking Cola.', 'The clowns aren’t holding balloons.', 'I’m not taking pictures of my friends.', 'You aren’t feeling tired.'];
const only = process.argv[2], same = (a, c) => JSON.stringify(a) === JSON.stringify(c);
await Promise.all([
  async () => {
    const p = await open({ width: 1180, height: 820 }, () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; }), c = s => p.click(s, { force: true });
    await p.evaluate(() => __forms.go('play', 3, 0)); await c('#check'); ok('without WebGL: plain cards, a mistake is red', await p.evaluate(() => __forms.words === null) && await p.locator('#simple .bad').count() === 2);
    await c('[data-k="1"].chip'); await c('.slot[data-k="0"]'); await c('.mark'); ok('… ’m becomes am', /^amI/.test(await p.textContent('#simple')), await p.textContent('#simple')); await c('#check'); await p.waitForFunction(() => __forms.S.rail.done && !__forms.S.busy, null, { timeout: 15000 });
    ok('… and the question can be made', await p.textContent('#r0 .dots') === Q[3]); await c('#next'); await c('[data-k=not].chip'); await c('.slot[data-k="2"]'); await c('#check'); await p.waitForFunction(() => __forms.S.rail.done && !__forms.S.busy, null, { timeout: 15000 });
    ok('… and the negative', await p.textContent('#r1 .dots') === N[3]);
  },
  async () => {
    const p = await open({ width: 1366, height: 1024 }), t = s => p.locator(s).allTextContents();
    await p.click('[data-do=start]', { force: true }); ok('Start opens all five sentences', await p.evaluate(() => __forms.S.page) === 'all' && await p.locator('.row').count() === 5);
    ok('the text is the text of the book', same(await t('.st span'), BOOK) && (await t('.task')).every(x => x === TASK)); ok('no answer and no Russian at first', !(await t('.ln .dots')).join('') && !/[а-я]/i.test(await p.textContent('#cards')));
    await p.click('#key', { force: true }); ok('Answers show both forms', same(await t('.ln[data-f="0"] .dots'), Q) && same(await t('.ln[data-f="1"] .dots'), N), (await t('.ln .dots')).join('|')); await p.click('#key', { force: true }); ok('… and hide them again', !(await t('.ln .dots')).join(''));
    await p.click('#rus', { force: true }); ok('the translation on request', /Мэри не пьёт колу/.test(await p.textContent('#cards')));
    await p.locator('.ln').nth(7).click({ force: true }); ok('any task opens at once', await p.evaluate(() => `${__forms.S.page}${__forms.S.i}${__forms.S.f}`) === 'play31'); await p.click('#r0', { force: true }); ok('… the other line of the sheet too', await p.evaluate(() => __forms.S.f) === 0);
    await p.evaluate(() => { __forms.S.done = [3, 1, 0, 2, 0]; sessionStorage.setItem('interrogative-negative', JSON.stringify({ done: __forms.S.done })); });
    await p.reload(); await p.waitForFunction(() => window.__forms); ok('a reload keeps the work', await p.evaluate(() => __forms.S.done.join('')) === '31020');
    await p.evaluate(() => __forms.go('all')); await p.click('#next', { force: true }); ok('Next goes to the first open task', await p.evaluate(() => `${__forms.S.i}${__forms.S.f}`) === '11');
    await p.evaluate(() => __forms.go('play', 0, 0)); ok('a finished task shows its answer in wood', await p.evaluate(() => __forms.words.state.order.map(i => __forms.words.b(i).shown).join(' ')) === 'Are the musicians performing' && await p.locator('#check.on').count() === 0);
    await p.evaluate(() => __forms.go('all')); await p.click('#again', { force: true }); ok('Start again clears it', await p.evaluate(() => !__forms.S.done.some(Boolean) && __forms.S.page === 'all'));
  },
  async () => {                                     // the page trickles in: the lesson must start before the pictures are here
    const buf = fs.readFileSync(file), cut = buf.indexOf('<script>D(') + 200000;
    let go; const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.write(buf.subarray(0, cut)); go = () => r.end(buf.subarray(cut)); }).listen(0);
    const p = await b.newPage(); p.on('pageerror', e => { bad++; console.log('ERR', e.message); }); p.goto(`http://127.0.0.1:${srv.address().port}/`).catch(() => {});
    await p.waitForFunction(() => window.__forms, null, { timeout: 30000 }); await p.click('[data-do=start]', { force: true }); ok('on a slow line the lesson starts first', await p.evaluate(() => document.readyState) === 'loading' && await p.locator('.row').count() === 5);
    await p.evaluate(() => __forms.go('play', 4, 0)); go(); await p.waitForFunction(() => __forms.toy.cur?.name === 'tired' && __forms.toy.shut.b === 0, null, { timeout: 20000 }); ok('… and the theatre opens by itself', true); srv.close();
  },
  async () => {
    await Promise.all([[[1600, 900], [1366, 1024], [820, 1180]], [[1180, 820], [1024, 768], [844, 390], [1920, 1080]]].map(async L => { for (const [w, h] of L) {
      const p = await open({ width: w, height: h }), out = [];
      const look = tag => p.evaluate(tag => [...document.querySelectorAll('.page.on button, .page.on header, .page.on h1, .page.on p, .bar button, .page.on .dots span, .page.on .sub, #say, #say_ru, .st, .row em, #sheet, #toy')].filter(e => { const r = e.getBoundingClientRect(), c = e.closest('.row, .form, #sheet')?.getBoundingClientRect(); if (!r.width || getComputedStyle(e).visibility === 'hidden') return false; return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || (c && (r.right > c.right + 1 || r.bottom > c.bottom + 1 || r.top < c.top - 1)) || e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && !e.matches('.ln, .form'); }).map(e => tag + ':' + (e.textContent.slice(0, 24) || e.id)), tag);
      const over = (a, c, tag) => p.evaluate(([a, c, tag]) => { const A = document.querySelector(a)?.getBoundingClientRect(), C = document.querySelector(c)?.getBoundingClientRect(); return A && C && A.width && C.width && A.left < C.right - 1 && C.left < A.right - 1 && A.top < C.bottom - 1 && C.top < A.bottom - 1 ? [tag + ': ' + a + ' over ' + c] : []; }, [a, c, tag]);
      for (const [i, f] of [[0, 0], [3, 1], [2, 1]]) { const tag = `${i}${f}`; await p.evaluate(([i, f]) => __forms.go('play', i, f), [i, f]); out.push(...await look(tag), ...await over('#check', '.bar', tag), ...await over('#toy', '#sheet', tag));
        const r = await p.evaluate(() => { const w = __forms.words, A = w.area, L = w.B.map(b => [b.t.x - b.w / 2, b.t.x + b.w / 2]), c = document.querySelector('#check').getBoundingClientRect(), s = document.querySelector('#stage').getBoundingClientRect(), k = s.width / 1600; return [Math.min(...L.map(x => x[0])) + A.w / 2, A.w / 2 - Math.max(...L.map(x => x[1])), (c.top - s.top) / k - (A.y + A.fh / 2 + 34), A.y - w.drum.a - (__forms.T.y + __forms.T.h)]; }); if (r.some(x => x < 0)) out.push(tag + ': the rail does not fit ' + r.map(Math.round)); }
      await p.evaluate(() => { __forms.S.done = __forms.S.done.map(() => 3); });
      for (const i of [2, 3, 4]) { await p.evaluate(i => __forms.go('play', i, 1), i); for (const k of ['#ru', '#why']) { await p.click(k, { force: true }); out.push(...await look('end' + i + k)); } }
      await p.evaluate(() => __forms.go('cover')); out.push(...await look('cover'), ...await over('#cover h1', '#toy', 'cover')); await p.evaluate(() => __forms.go('all')); out.push(...await look('all')); await p.click('#rus', { force: true }); out.push(...await look('translation'));
      ok(`${w}×${h}: nothing cut off`, !out.length, out.join(' | ')); await p.close();
    } }));
  },
  async () => {
    const it = { w: ['You', '’re', 'feeling', 'tired'], aux: 1 }, j = (neg, o, m) => [...judge(it, neg, o, m)].join();
    ok('the judge', target(it, false).join() === '1,0,2,3' && target(it, true).join() === '0,1,not,2,3' && j(false, [1, 0, 2, 3], 1) === '' && j(false, [0, 1, 2, 3], 0) === '1,mark' && j(false, [1, 0, 3, 2], 1).length === 1 && j(true, ['not', 0, 1, 2, 3], 0) === 'not' && j(true, [0, 'not', 1, 2, 3], 0) === 'not' && j(true, [0, 1, 2, 'not', 3], 0) === 'not' && j(true, [0, 1, 2, 3], 1) === 'not,mark' && j(true, [0, 1, 'not', 2, 3], 0) === '', [j(false, [0, 1, 2, 3], 0), j(true, [0, 'not', 1, 2, 3], 0), j(true, [0, 1, 2, 'not', 3], 0)].join(' / '));
  },
].map((f, i) => only === undefined || +only === i ? f() : 0));
await b.close();
console.log(bad ? bad + ' problem(s)' : 'all good');
process.exit(bad ? 1 : 0);
