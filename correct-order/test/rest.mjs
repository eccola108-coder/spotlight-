// node rest.mjs [0|1|2|3|4|5]  — 0 no WebGL · 1 the text of the book, reload, answers, start again · 2 a slow line · 3, 4 screen sizes · 5 the judge (all without a number)
import { createRequire } from 'module';
import http from 'http';
import fs from 'fs';
import { judge } from '../src/judge.js';
import { ITEMS } from '../src/data.js';
import { fast } from './fast.mjs';
const { chromium } = createRequire('/')('playwright');
const file = new URL('../Correct_order.html', import.meta.url), url = file.href;
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : x); };
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const open = async (vp, init) => { const p = await (await b.newContext({ viewport: vp })).newPage(); p.on('pageerror', e => { bad++; console.log('ERR', e.message); }); if (init) await p.addInitScript(init); await p.goto(url); await p.waitForFunction(() => window.__order); await fast(p); return p; };
// typed from the page of the workbook
const TASK = 'Put the words in the correct order. What tense is it?';
const WORDS = ['wonderful this has sent Christmas us greeting somebody card', 'anything house got have to decorate we the with', 'party to play was at the anybody the drums there', 'loudly on the mobile somebody is too talking'];
const SAY = ['Somebody has sent us this wonderful Christmas greeting card.', 'Have we got anything to decorate the house with?', 'Was there anybody to play the drums at the party?', 'Somebody is talking too loudly on the mobile.'], TENSE = ['Present Perfect', 'Present Simple', 'Past Simple', 'Present Continuous'];
const only = process.argv[2], same = (a, c) => JSON.stringify(a) === JSON.stringify(c);
await Promise.all([
  async () => {
    const p = await open({ width: 1180, height: 820 }, () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; }), c = s => p.click(s, { force: true }), chip = k => c(`[data-do=word][data-k="${k}"]`);
    await p.evaluate(() => __order.go('play', 3)); for (const k of [2, 3, 4, 5]) await chip(k); await c('#check'); ok('without WebGL: plain cards, the wrong word is red', await p.evaluate(() => __order.words === null) && await p.textContent('#line .bad') === 'too');
    await chip(4); await chip(4); await chip(0); await chip(1); await c('#check'); await c('[data-do=tense][data-k="0"]'); ok('… a wrong tense too', await p.textContent('#simple .bad') === 'Present Simple');
    await c('[data-do=tense][data-k="1"]'); await p.waitForFunction(() => document.querySelector('#card.on'), null, { timeout: 30000 }); ok('… and the sentence can be made', await p.textContent('#say') === SAY[3]);
  },
  async () => {
    const p = await open({ width: 1366, height: 1024 }), t = s => p.locator(s).allTextContents(), c = s => p.click(s, { force: true });
    await c('[data-do=start]'); ok('Start opens all four', await p.evaluate(() => __order.S.page) === 'all' && await p.locator('.rw').count() === 4);
    ok('the words are the words of the book in its order', same((await t('.st')).map(x => x.replace(/[.?]$/, '').split(/\s*\/\s*/).join(' ')), WORDS) && (await t('.task')).every(x => x.replace(/\s+/g, ' ') === TASK), (await t('.st')).join('|')); ok('no answer and no Russian at first', !(await t('.rw i')).join('') && !/[а-я]/i.test(await p.textContent('#rows')));
    await c('#key'); ok('Answers show the sentences and the tenses', same(await t('.st'), SAY) && same(await t('.rw i'), TENSE), (await t('.st')).join('|')); await c('#key'); ok('… and hide them again', !(await t('.rw i')).join(''));
    await c('#rus'); ok('the translation on request', /чем украсить дом/.test(await p.textContent('#rows')));
    await p.locator('.rm').nth(2).click({ force: true }); ok('a tap on a room opens its sentence', await p.evaluate(() => `${__order.S.page}${__order.S.i}`) === 'play2');
    await c('#ru'); ok('the translation of one sentence on request', await p.locator('#cap.on').count() === 1);
    await p.evaluate(() => { __order.S.done = [2, 0, 1, 0]; __order.S.row = [[7, 2, 3, 5, 1, 0, 4, 6, 8], null, [2, 5, 7, 1, 6, 3, 4, 0], null]; sessionStorage.setItem('correct-order', JSON.stringify({ done: __order.S.done, row: __order.S.row })); });
    await p.reload(); await p.waitForFunction(() => window.__order); await fast(p); ok('a reload keeps the work', await p.evaluate(() => __order.S.done.join('')) === '2010');
    await p.evaluate(() => __order.go('all')); ok('the pupil’s own right order is shown', (await t('.st'))[2] === 'Was anybody there to play the drums at the party?' && (await t('.rw i'))[2] === '', (await t('.st'))[2]); await c('#next'); ok('Next goes to the first open sentence', await p.evaluate(() => __order.S.i) === 1);
    await p.evaluate(() => __order.go('play', 0)); ok('a finished one opens with its picture and its card', await p.locator('#card.on').count() === 1 && await p.textContent('#say') === SAY[0] && !await p.locator('#check').isVisible());
    await p.evaluate(() => __order.go('all')); await c('#again'); ok('Start again clears it', await p.evaluate(() => !__order.S.done.some(Boolean) && __order.S.page === 'all'));
  },
  async () => {                                     // the page trickles in: the lesson must start before the pictures are here
    const buf = fs.readFileSync(file), cut = buf.indexOf('<script>D(') + 20000;
    let go; const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.write(buf.subarray(0, cut)); go = () => r.end(buf.subarray(cut)); }).listen(0);
    const p = await b.newPage(); p.on('pageerror', e => { bad++; console.log('ERR', e.message); }); p.goto(`http://127.0.0.1:${srv.address().port}/`).catch(() => {});
    await p.waitForFunction(() => window.__order, null, { timeout: 30000 }); await p.click('[data-do=start]', { force: true }); ok('on a slow line the lesson starts first', await p.evaluate(() => document.readyState) === 'loading' && await p.locator('.rw').count() === 4);
    await p.evaluate(() => __order.go('play', 3)); go(); await p.waitForFunction(() => __order.room.k?.name === 'loud' || __order.room.name === 'loud', null, { timeout: 20000 }); await p.waitForTimeout(300); ok('… and the picture comes by itself', await p.evaluate(() => { const c = document.querySelector('#pic'), d = c.getContext('2d').getImageData(c.width / 2, c.height / 3, 1, 1).data; return d[3] > 0 && d[2] > 60; })); srv.close();
  },
  ...[[[1600, 900], [1366, 1024], [820, 1180]], [[1180, 820], [1024, 768], [844, 390], [1920, 1080]]].map(L => async () => { for (const [w, h] of L) {
      const p = await open({ width: w, height: h }), out = [];
      const look = tag => p.evaluate(tag => [...document.querySelectorAll('.page.on button, .page.on header, .page.on h1, .page.on p, .bar button, #cap.on, #card.on, #say, #sub, .st, .rw em, .rw i, #house.on')].filter(e => { const r = e.getBoundingClientRect(), c = e.closest('.rw, #card')?.getBoundingClientRect(); if (!r.width || getComputedStyle(e).visibility === 'hidden') return false; return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || (c && (r.right > c.right + 1 || r.bottom > c.bottom + 1 || r.top < c.top - 1)) || e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && !e.matches('#house'); }).map(e => tag + ':' + (e.textContent.trim().slice(0, 24) || e.id)), tag);
      const over = (a, c, tag) => p.evaluate(([a, c, tag]) => { const A = document.querySelector(a)?.getBoundingClientRect(), C = document.querySelector(c)?.getBoundingClientRect(); return A && C && A.width && C.width && A.left < C.right - 1 && C.left < A.right - 1 && A.top < C.bottom - 1 && C.top < A.bottom - 1 ? [tag + ': ' + a + ' over ' + c] : []; }, [a, c, tag]);
      for (const i of [0, 1, 2, 3]) { const tag = 'play' + i; await p.evaluate(i => { __order.go('play', i); __order.S.ru = false; }, i); await p.click('#ru', { force: true }); out.push(...await look(tag), ...await over('#check', '#ru', tag), ...await over('#check', '#wipe', tag));
        // whatever order the pupil chooses, the words must fit the two rails and the shelves
        const r = await p.evaluate(() => { const w = __order.words, A = w.area, n = w.B.length, say = []; if (w.em < 46) say.push('small letters ' + w.em); for (const b of w.B) if (b.home.x - b.w * .43 < A.cab.x || b.home.x + b.w * .43 > A.cab.x + A.cab.w) say.push('shelf');
          for (let k = 0; k < 300; k++) { const o = [...Array(n).keys()].sort(() => Math.random() - .5); __order.S.run.place.splice(0, 99, ...o); w.seat(true); for (const b of w.B) if (b.t.x + b.w / 2 > (b.row ? w.mark.t.x - w.mark.w / 2 : A.row.x1) + 1) { say.push('rail ' + o); break; } } __order.S.run.place.length = 0; w.seat(true);
          const c = document.querySelector('#check').getBoundingClientRect(), s = document.querySelector('#stage').getBoundingClientRect(), k = s.width / 1600; if ((c.top - s.top) / k < A.row.y2 + 22) say.push('the rail touches the bar'); if (A.row.y1 - A.row.fh < A.P.y + A.P.h + 20) say.push('the words touch the picture'); return say.slice(0, 3); }); out.push(...r.map(x => tag + ': ' + x)); }
      await p.evaluate(() => { __order.S.done = [2, 2, 2, 2]; });
      for (const i of [0, 1, 2, 3]) { await p.evaluate(i => __order.go('play', i), i); for (const k of ['#pru', '#pwhy']) { await p.click(k, { force: true }); out.push(...await look('end' + i + k), ...await over('#card', '#back', 'end' + i)); } }
      await p.evaluate(() => __order.go('cover')); out.push(...await look('cover'), ...await over('#cover h1', '#house', 'cover')); await p.evaluate(() => __order.go('all')); out.push(...await look('all'), ...await over('#rows', '#house', 'all')); await p.click('#rus', { force: true }); out.push(...await look('translation'));
      ok(`${w}×${h}: nothing cut off`, !out.length, out.join(' | ')); await p.close();
    } }),
  async () => {
    const j = (i, s) => { const t = ITEMS[i], u = []; for (const x of s.split('|')) u.push(t.w.findIndex((v, k) => v === x && !u.includes(k))); const r = judge(t, u); return r.ok ? 'ok' : r.bad; };
    ok('the judge', j(0, 'somebody|has|sent|us|this|wonderful|Christmas|greeting|card') === 'ok' && j(0, 'somebody|has|sent|this') === 3 && j(0, 'somebody|has') === -1 && j(0, 'this|has') === 0
      && j(1, 'have|we|got|anything|to decorate|the|house|with') === 'ok' && j(1, 'we|have') === 0 && j(1, 'have|we|got|anything|with') === 4 && j(2, 'was|there|anybody|to play|the drums|at|the|party') === 'ok' && j(2, 'was|anybody|there|to play|the drums|at|the|party') === 'ok' && j(2, 'there|was') === 0
      && j(3, 'somebody|is|talking|too|loudly|on the mobile') === 'ok' && j(3, 'somebody|is|talking|on the mobile|too|loudly') === 'ok' && j(3, 'somebody|is|talking|loudly') === 3 && j(3, 'is|somebody') === 0);
    ok('every word of every key is there once', ITEMS.every(t => t.orders.every(o => [...o].sort((a, c) => a - c).join() === t.w.map((_, i) => i).join())));
  },
].map((f, i) => only === undefined || +only === i ? f() : 0));
await b.close();
console.log(bad ? bad + ' problem(s)' : 'all good');
process.exit(bad ? 1 : 0);
