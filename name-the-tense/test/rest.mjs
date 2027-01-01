// node rest.mjs [0|1|2|3]  — 0 no WebGL · 1 the text of the book, reload, answers, start again · 2 a slow line · 3 screen sizes (all four without a number)
import { createRequire } from 'module';
import http from 'http';
import fs from 'fs';
const { chromium } = createRequire('/')('playwright');
const file = new URL('../Name_the_tense.html', import.meta.url), url = file.href;
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : x); };
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const open = async (vp, init) => { const p = await (await b.newContext({ viewport: vp })).newPage(); p.on('pageerror', e => { bad++; console.log('ERR', e.message); }); if (init) await p.addInitScript(init); await p.goto(url); await p.waitForFunction(() => window.__tense); return p; };
// typed from the page of the workbook
const BOOK = ["A: Where’s Bob? B: In the park. He … (play) with his friends. He always … (play) in the park on Sundays.", "A: What … (she/do)? B: She has just done her homework and … (watch) TV.", "A: Where … (they/go) yesterday? B: To the supermarket. A: … (you/go) with them?", "A: Tim … (not/work) at present. He … (lose) his job last month. B: Really? … (he/look) for a job?"];
const DONE = ["A: Where’s Bob? B: In the park. He is playing (play) with his friends. He always plays (play) in the park on Sundays.", "A: What is she doing (she/do)? B: She has just done her homework and is watching (watch) TV.", "A: Where did they go (they/go) yesterday? B: To the supermarket. A: Did you go (you/go) with them?", "A: Tim isn’t working (not/work) at present. He lost (lose) his job last month. B: Really? Is he looking (he/look) for a job?"];
const read = p => p.$$eval('.card .tx', d => d.map(x => [...x.querySelectorAll('.ln')].map(l => { const c = l.cloneNode(true); c.querySelectorAll('.gp').forEach(g => { g.querySelector('i')?.remove(); g.textContent = (g.textContent || '…') + ' '; }); return c.children[0].textContent + ' ' + c.children[1].textContent.replace(/\s+/g, ' ').trim(); }).join(' ')));

const only = process.argv[2];
await Promise.all([
  async () => {
    const p = await open({ width: 1180, height: 820 }, () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
    await p.evaluate(() => __tense.go('gap', 2)); await p.waitForTimeout(900);
    await p.click('#check', { force: true }); ok('without WebGL: plain reels, a mistake is red', await p.evaluate(() => __tense.words === null) && await p.locator('#simple .col.bad').count() === 3);
    for (let k = 0; k < 2; k++) for (const r of ['aux', 'verb']) await p.click(`#simple [data-r=${r}][data-d="1"]`, { force: true });
    await p.click('#swap', { force: true }); await p.click('#check', { force: true }); await p.waitForFunction(() => __tense.S.step === 'tense', null, { timeout: 15000 });
    ok('… and the gap can be done', await p.evaluate(() => document.querySelector('.gp.now').textContent) === 'is she doing');
  },
  async () => {
    const p = await open({ width: 1366, height: 1024 });
    await p.click('[data-do=start]', { force: true }); ok('Start opens all four dialogues', await p.evaluate(() => __tense.S.page) === 'all' && await p.locator('.card').count() === 4);
    let t = await read(p); ok('the text is the text of the book', JSON.stringify(t) === JSON.stringify(BOOK), t.join('\n'));
    await p.click('#key', { force: true }); t = await read(p); ok('Answers show every form', JSON.stringify(t) === JSON.stringify(DONE), t.join('\n'));
    const tags = (await p.locator('.card .gp i').allTextContents()).join(', '); ok('… and every tense', tags === 'Present Continuous, Present Simple, Present Continuous, Present Continuous, Past Simple, Past Simple, Present Continuous, Past Simple, Present Continuous', tags);
    await p.click('#key', { force: true }); ok('… and hide them again', await p.locator('.card .gp.ok').count() === 0);
    ok('no Russian until it is asked for', !/[а-я]/i.test(await p.textContent('#cards'))); await p.click('#rus', { force: true }); ok('the translation on request', /Тим сейчас не работает/.test(await p.textContent('#cards')));
    await p.click('#rus', { force: true }); await p.locator('.card .gp').nth(6).click({ force: true }); ok('any gap opens at once', await p.evaluate(() => __tense.S.page + __tense.S.i) === 'gap6');
    await p.evaluate(() => { __tense.S.done = [2, 1, 0, 2, 0, 0, 0, 0, 0]; sessionStorage.setItem('name-the-tense', JSON.stringify({ done: __tense.S.done })); });
    await p.reload(); await p.waitForFunction(() => window.__tense); ok('a reload keeps the work', await p.evaluate(() => __tense.S.done.join('')) === '210200000');
    await p.evaluate(() => __tense.go('gap', 1)); ok('a half done gap goes on with its tense', await p.evaluate(() => __tense.S.step) === 'tense' && await p.locator('#tenses.on').count() === 1);
    await p.evaluate(() => __tense.go('all')); await p.click('#again', { force: true }); ok('Start again clears it', await p.evaluate(() => !__tense.S.done.some(Boolean) && __tense.S.page === 'all'));
  },
  async () => {                                     // the page trickles in: the lesson must start before the pictures are here
    const buf = fs.readFileSync(file), cut = buf.indexOf('<script>D(') + 400000;
    let go; const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.write(buf.subarray(0, cut)); go = () => r.end(buf.subarray(cut)); }).listen(0);
    const p = await b.newPage(); p.on('pageerror', e => { bad++; console.log('ERR', e.message); });
    p.goto(`http://127.0.0.1:${srv.address().port}/`).catch(() => {});
    await p.waitForFunction(() => window.__tense, null, { timeout: 30000 }); await p.click('[data-do=start]', { force: true });
    ok('on a slow line the lesson starts first', await p.evaluate(() => document.readyState) === 'loading' && await p.locator('.card').count() === 4);
    await p.evaluate(() => __tense.go('gap', 8)); go(); await p.waitForFunction(() => __tense.player.mode === 'wood', null, { timeout: 20000 }); ok('… and the picture comes in by itself', true); srv.close();
  },
  async () => {
    for (const [w, h] of [[1600, 900], [1366, 1024], [1180, 820], [1024, 768], [820, 1180], [844, 390], [1920, 1080]]) {
      const p = await open({ width: w, height: h }), out = [];
      const look = tag => p.evaluate(tag => [...document.querySelectorAll('.page.on button, .page.on header, .page.on h1, .page.on p, .page.on h2, .page.on h3, .bar button, .page.on .gp, .page.on .ln, .card .ru div, #note.on div, #line svg, #time.on')].filter(e => { const r = e.getBoundingClientRect(), c = e.closest('.card, #talk')?.getBoundingClientRect(); if (!r.width || getComputedStyle(e).visibility === 'hidden') return false; return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || (c && (r.right > c.right + 1 || r.bottom > c.bottom + 1 || r.top < c.top - 1)); }).map(e => tag + ':' + (e.textContent.slice(0, 24) || e.id)), tag);
      const over = (a, c, tag) => p.evaluate(([a, c, tag]) => { const A = document.querySelector(a)?.getBoundingClientRect(), C = document.querySelector(c)?.getBoundingClientRect(); return A && C && A.width && C.width && A.left < C.right - 1 && C.left < A.right - 1 && A.top < C.bottom - 1 && C.top < A.bottom - 1 ? [tag + ': ' + a + ' over ' + c] : []; }, [a, c, tag]);
      for (const i of [0, 2, 4, 6]) { await p.evaluate(i => __tense.go('gap', i), i); out.push(...await look('gap' + i), ...await over('#talk', '#ask', 'gap' + i), ...await over('#check', '.bar', 'gap' + i)); const top = await p.evaluate(() => { const w = __tense.words, r = document.querySelector('#ask').getBoundingClientRect(), s = document.querySelector('#stage').getBoundingClientRect(), k = s.width / 1600; return s.top + (w.area.reel - w.ap(w.area.fh) - 6) * k - (r.top + 36 * k); }); if (top < 0) out.push('gap' + i + ': reels under the heading ' + top.toFixed(0)); }
      await p.evaluate(() => { __tense.S.done = __tense.S.done.map(() => 2); });
      for (const i of [1, 5, 7, 8]) { await p.evaluate(i => __tense.go('gap', i), i); for (const k of ['#ru', '#why']) { await p.click(k, { force: true }); out.push(...await look('end' + i + k), ...await over('#note div', '.bar', 'end' + i + k), ...await over('#talk', '#end', 'end' + i)); } }
      await p.evaluate(() => __tense.go('cover')); out.push(...await look('cover'));
      await p.evaluate(() => __tense.go('all')); out.push(...await look('all')); await p.click('#rus', { force: true }); out.push(...await look('translation'));
      ok(`${w}×${h}: nothing cut off`, !out.length, out.join(' | ')); await p.close();
    }
  },
].map((f, i) => only === undefined || +only === i ? f() : 0));
await b.close();
console.log(bad ? bad + ' problem(s)' : 'all good');
process.exit(bad ? 1 : 0);
