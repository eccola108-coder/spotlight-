// node rest.mjs [0–7]  — 0 no WebGL · 1 the text of the book, reload, answers, start again · 2 a slow line · 3–6 screen sizes · 7 the judge (all without a number)
import { createRequire } from 'module';
import http from 'http';
import fs from 'fs';
import { find, fresh, done, key, sentence, word, built } from '../src/judge.js';
import { ITEMS } from '../src/data.js';
import { fast } from './fast.mjs';
const { chromium } = createRequire('/')('playwright');
const file = new URL('../Find_the_mistakes.html', import.meta.url), url = file.href;
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : x); };
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const open = async (vp, init) => { const p = await (await b.newContext({ viewport: vp })).newPage(); p.on('pageerror', e => { bad++; console.log('ERR', e.message); }); if (init) await p.addInitScript(init); await p.goto(url); await p.waitForFunction(() => window.__mend); await fast(p); return p; };
// typed from the page of the workbook, and the corrected sentences
const TASK = 'Find and correct the mistakes in the sentences below.';
const BOOK = ['What classes is you taking this term?', 'My little cousin still is believes in Father Christmas.', 'When I was 5, I don’t celebrate the New Year’s Eve with my family.', 'There wasn’t somebody to help mum to decorate the room before my birthday, so she did it myself.', 'Have we got something cold to drink? I’m hot.'];
const SAY = ['What classes are you taking this term?', 'My little cousin still believes in Father Christmas.', 'When I was 5, I didn’t celebrate (the) New Year’s Eve with my family.', 'There wasn’t anybody to help mum to decorate the room before my birthday, so she did it herself.', 'Have we got anything cold to drink? I’m hot.'];
const only = process.argv[2], same = (a, c) => JSON.stringify(a) === JSON.stringify(c), ALL = [0, 1, 2, 3, 4];
await Promise.all([
  async () => {
    const p = await open({ width: 1180, height: 820 }, () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; }), c = s => p.click(s, { force: true }), chip = (d, k) => c(`[data-do=${d}][data-k="${k}"]`), card = () => p.waitForFunction(() => document.querySelector('#card.on'), null, { timeout: 30000 });
    await p.evaluate(() => __mend.go('play', 3)); await chip('word', 1); ok('without WebGL: plain cards, a right word turns red', await p.evaluate(() => __mend.words === null) && await p.textContent('#line .bad') === 'wasn’t');
    await chip('word', 2); await c('#check'); ok('… a wrong form too', await p.textContent('#simple .bad') === 'somebody'); await chip('opt', 1); await c('#check'); await chip('word', 17); await chip('opt', 3); await c('#check'); await card(); ok('… and the sentence can be corrected', await p.textContent('#say') === SAY[3]);
    await p.evaluate(() => __mend.go('play', 1)); await chip('word', 5); await chip('toss', 5); ok('… the wrong word to throw out is red', /believes/.test(await p.textContent('#simple .bad'))); await chip('toss', 4); await card(); ok('… and the extra one goes', await p.textContent('#say') === SAY[1]);
  },
  async () => {
    const p = await open({ width: 1366, height: 1024 }), t = s => p.locator(s).allTextContents(), c = s => p.click(s, { force: true });
    await c('[data-do=start]'); ok('Start opens all five', await p.evaluate(() => __mend.S.page) === 'all' && await p.locator('.rw').count() === 5);
    ok('the sentences are those of the book', same(await t('.st'), BOOK) && (await t('.task')).every(x => x.replace(/\s+/g, ' ') === TASK), (await t('.st')).join('|')); ok('no answer and no Russian at first', !await p.locator('.st .h').count() && !/[а-я]/i.test(await p.textContent('#rows')));
    await c('#key'); ok('Answers show the corrected sentences', same(await t('.st'), SAY) && same(await t('.st .h'), ['are', 'believes', 'didn’t', 'anybody', 'herself', 'anything']), (await t('.st')).join('|')); await c('#key'); ok('… and hide them again', same(await t('.st'), BOOK));
    await c('#rus'); ok('the translation on request', /что-нибудь холодное/.test(await p.textContent('#rows')));
    await p.locator('.rm').nth(2).click({ force: true }); ok('a tap on a window opens its sentence', await p.evaluate(() => `${__mend.S.page}${__mend.S.i}`) === 'play2'); await c('#ru'); ok('the translation of one sentence on request', await p.locator('#cap.on').count() === 1);
    await p.evaluate(() => { __mend.S.st[0].fixed = [true]; __mend.S.st[3].fixed = [false, true]; __mend.S.st[2].cut = [7]; sessionStorage.setItem('find-the-mistakes', JSON.stringify(__mend.S.st)); });
    await p.reload(); await p.waitForFunction(() => window.__mend); await fast(p); ok('a reload keeps the work', await p.evaluate(() => __mend.S.st[0].fixed[0] && __mend.S.st[3].fixed[1] && !__mend.S.st[3].fixed[0]));
    await p.evaluate(() => __mend.go('all')); ok('half corrected sentences are shown as they are', /somebody.*herself\.$/.test((await t('.st'))[3]) && /celebrate New/.test((await t('.st'))[2]), (await t('.st'))[3]); await c('#next'); ok('Next goes to the first open sentence', await p.evaluate(() => __mend.S.i) === 1);
    await p.evaluate(() => __mend.go('play', 3)); ok('the corrected word stands in the row in gold, one wheel is of brass', await p.evaluate(() => { const w = __mend.words, b = w.b(17); return b.text === 'herself.' && b.look === 'h' && w.cogs.map(c => c.userData.ok).join() === 'false,true'; }));
    await p.evaluate(() => __mend.go('play', 0)); ok('a finished one opens with its picture and its card', await p.locator('#card.on').count() === 1 && await p.textContent('#say') === SAY[0] && !await p.locator('#check').isVisible());
    await p.evaluate(() => { __mend.S.st.forEach((s, i) => { s.fixed = s.fixed.map(() => i < 4 || null); }); __mend.S.st[4].fixed = [true]; __mend.S.fresh = true; __mend.go('play', 4); }); await c('#next'); ok('after the last one the alarm clock rings', await p.evaluate(() => __mend.S.page === 'all' && __mend.clock.bell > 0));
    await c('#again'); ok('Start again clears it', await p.evaluate(() => !__mend.S.st.some(s => s.fixed.some(Boolean) || s.cut.length) && __mend.S.page === 'all'));
  },
  async () => {                                     // the page trickles in: the lesson must start before the pictures are here
    const buf = fs.readFileSync(file), cut = buf.indexOf('<script>D(') + 20000;
    let go; const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.write(buf.subarray(0, cut)); go = () => r.end(buf.subarray(cut)); }).listen(0);
    const p = await b.newPage(); p.on('pageerror', e => { bad++; console.log('ERR', e.message); }); p.goto(`http://127.0.0.1:${srv.address().port}/`).catch(() => {});
    await p.waitForFunction(() => window.__mend, null, { timeout: 30000 }); await p.click('[data-do=start]', { force: true }); ok('on a slow line the lesson starts first', await p.evaluate(() => document.readyState) === 'loading' && await p.locator('.rw').count() === 5);
    await p.evaluate(() => __mend.go('play', 4)); go(); await p.waitForFunction(() => __mend.room.k?.name === 'hot', null, { timeout: 20000 }); await p.waitForTimeout(300); ok('… and the picture comes by itself', await p.evaluate(() => { const c = document.querySelector('#pic'), d = c.getContext('2d').getImageData(c.width / 2, c.height / 3, 1, 1).data; return d[3] > 0 && d[0] > 60; })); srv.close();
  },
  ...[[[1600, 900], [820, 1180]], [[1180, 820], [844, 390]], [[1366, 1024]], [[1024, 768], [1920, 1080]]].map(L => async () => { for (const [w, h] of L) {
      const p = await open({ width: w, height: h }), out = [];
      const look = tag => p.evaluate(tag => [...document.querySelectorAll('.page.on button, .page.on header, .page.on h1, .page.on p, .bar button, #cap.on, #card.on, #say, #sub, .st, .rw em, #clock.on')].filter(e => { const r = e.getBoundingClientRect(), c = e.closest('.rw, #card')?.getBoundingClientRect(); if (!r.width || getComputedStyle(e).visibility === 'hidden') return false; return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || (c && (r.right > c.right + 1 || r.bottom > c.bottom + 1 || r.top < c.top - 1)) || e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && !e.matches('#clock'); }).map(e => tag + ':' + (e.textContent.trim().slice(0, 24) || e.id)), tag);
      const over = (a, c, tag) => p.evaluate(([a, c, tag]) => { const A = document.querySelector(a)?.getBoundingClientRect(), C = document.querySelector(c)?.getBoundingClientRect(); return A && C && A.width && C.width && A.left < C.right - 1 && C.left < A.right - 1 && A.top < C.bottom - 1 && C.top < A.bottom - 1 ? [tag + ': ' + a + ' over ' + c] : []; }, [a, c, tag]);
      for (const i of ALL) { const tag = 'play' + i; await p.evaluate(i => { __mend.go('play', i); __mend.S.ru = false; }, i); await p.click('#ru', { force: true }); out.push(...await look(tag));
        // the words before and after the repair must fit their place, and every form on the reel the vice
        const r = await p.evaluate(() => { const w = __mend.words, A = w.area, R = A.row, say = [], it = __mend.ITEMS[__mend.S.i], rows = t => { for (const b of w.B) if (b.t.x + b.w / 2 > R.x1 + 1 || b.t.x - b.w / 2 < R.x0 - 1) say.push(t + ' too wide: ' + b.text); if (Math.max(...w.B.map(b => b.row)) + 1 !== w.F.n) say.push(t + ': an empty rail'); }; if (w.em < 46) say.push('small letters ' + w.em); rows('before');
          const s = document.querySelector('#stage').getBoundingClientRect(), k = s.width / 1600, bar = (document.querySelector('#back').getBoundingClientRect().top - s.top) / k; if (-w.Y.at(-1) + w.fh / 2 + 16 > bar - 4) say.push('the rail touches the bar'); if (-w.Y[0] - w.fh / 2 < A.P.y + A.P.h + 20) say.push('the words touch the picture');
          it.fix.forEach((f, n) => { w.open(n, null, true); const U = w.unit, C = A.cab; if (f.opts) { if (U.bx - 37 < -C.w / 2 + 4) say.push('the buttons leave the board'); if (U.x + U.w / 2 + 61 > w.mallet.userData.x - 58) say.push('the vice touches the mallet'); if (U.em < 66) say.push('small form ' + U.em); } else if (U.x - U.w / 2 < -C.w / 2 + 20 || U.x + U.w / 2 > U.bin.position.x - 70) say.push('the shelf touches the bin'); w.build(Object.assign(w.state, { job: null }), true); });
          return say; }); out.push(...r.map(x => tag + ': ' + x));
        const f = await p.evaluate(() => { const w = __mend.words, r = __mend.S.run, say = []; Object.assign(r, { fixed: r.fixed.map(() => true), cut: r.it.free || [] }); w.build(r, true); for (const b of w.B) if (b.t.x + b.w / 2 > w.area.row.x1 + 1) say.push('after too wide: ' + b.text); if (Math.max(...w.B.map(b => b.row)) + 1 !== w.F.n) say.push('after: an empty rail'); return say; }); out.push(...f.map(x => tag + ': ' + x));
        await p.evaluate(() => { document.querySelector('#check').hidden = false; }); out.push(...await over('#check', '#ru', tag), ...await over('#check', '#pen', tag)); }
      await p.evaluate(() => { __mend.S.st.forEach(s => { s.fixed = s.fixed.map(() => true); }); });
      for (const i of ALL) { await p.evaluate(i => __mend.go('play', i), i); for (const k of ['#pru', '#pwhy']) { await p.click(k, { force: true }); out.push(...await look('end' + i + k), ...await over('#card', '#back', 'end' + i), ...await over('#card', '.lamps.over', 'end' + i)); } }
      await p.evaluate(() => __mend.go('cover')); out.push(...await look('cover'), ...await over('#cover h1', '#clock', 'cover')); await p.evaluate(() => __mend.go('all')); out.push(...await look('all'), ...await over('#rows', '#clock', 'all')); await p.click('#rus', { force: true }); out.push(...await look('translation'));
      ok(`${w}×${h}: nothing cut off`, !out.length, out.join(' | ')); await p.close();
    } }),
  async () => {
    const plain = (it, s) => sentence(it, s).replace(/<[^>]+>/g, ''), f = (i, w) => { const it = ITEMS[i], r = find(it, fresh(it), it.w.indexOf(w)); return r ? r.free ? 'free' : r.n : null; };
    ok('the sentences before and after', ITEMS.every((t, i) => t.w.join(' ') === BOOK[i] && plain(t, fresh(t)) === BOOK[i] && plain(t, key(t)) === SAY[i]));
    ok('which words are mistakes', f(0, 'is') === 0 && f(0, 'you') === null && f(1, 'is') === 0 && f(1, 'believes') === 0 && f(1, 'still') === null && f(2, 'don’t') === 0 && f(2, 'the') === 'free' && f(2, 'New') === null && f(3, 'somebody') === 0 && f(3, 'myself.') === 1 && f(3, 'she') === null && f(4, 'something') === 0 && f(4, 'I’m') === null);
    ok('the reel begins with the word of the book', ITEMS.every(t => t.fix.every(x => !x.opts || built(x, x.from) === t.w[x.at[0]] && x.from !== x.to))); ok('"the" need not go', done({ fixed: [true], cut: [] }) && word(ITEMS[2], { fixed: [true], cut: [7] }, 7) === null);
    ok('two mistakes in sentence 4, one in the others', ITEMS.map(t => t.fix.length).join('') === '11121');
  },
].map((f, i) => only === undefined || +only === i ? f() : 0));
await b.close();
console.log(bad ? bad + ' problem(s)' : 'all good');
process.exit(bad ? 1 : 0);
