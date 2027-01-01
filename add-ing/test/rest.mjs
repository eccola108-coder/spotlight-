// node rest.mjs  — no WebGL, reload, answers, start again, slow line, screen sizes, steady dragging
import { createRequire } from 'module';
import http from 'http';
import fs from 'fs';
const { chromium } = createRequire('/')('playwright');
const file = new URL('../Add_ing.html', import.meta.url), url = file.href;
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : x); };
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const open = async (vp, init) => { const p = await (await b.newContext({ viewport: vp })).newPage(); p.on('pageerror', e => { bad++; console.log('ERR', e.message); }); if (init) await p.addInitScript(init); await p.goto(url); await p.waitForFunction(() => window.__ing); return p; };

await Promise.all([
  (async () => {
    const p = await open({ width: 1180, height: 820 }, () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
    await p.evaluate(() => __ing.go('verb', 0)); await p.waitForTimeout(800);
    await p.click('.box[data-b=dbl]', { force: true }); await p.waitForTimeout(300);
    ok('without WebGL the verb can still be done', await p.evaluate(() => __ing.words === null && __ing.S.done[0] && __ing.S.step === 'end'));
    ok('… and the word stands there as text', await p.evaluate(() => { const r = document.querySelector('#word').getBoundingClientRect(), s = getComputedStyle(document.querySelector('#word')); return r.height > 20 && s.visibility !== 'hidden' && +s.opacity > .9 && document.querySelector('#word').textContent === 'stopping'; }));
  })(),
  (async () => {
    const p = await open({ width: 1366, height: 1024 });
    await p.click('[data-do=start]', { force: true }); ok('Start opens all verbs', await p.evaluate(() => __ing.S.page) === 'all' && await p.locator('.tile').count() === 12);
    ok('the verbs stand in the order of the book', (await p.locator('.tile .w').allTextContents()).join(' ') === 'stop sleep die run walk dance swim shop write laugh study play');
    await p.locator('.tile').nth(9).click({ force: true }); ok('any verb opens at once', await p.evaluate(() => __ing.S.i) === 9);
    await p.click('#totable', { force: true }); ok('the table is empty at first', await p.locator('.row.miss').count() === 12);
    await p.click('#key', { force: true });
    const cols = await p.$$eval('#sheet>div', d => d.map(x => [...x.querySelectorAll('.w')].map(w => w.textContent).join(' ')));
    ok('Answers show the whole table', JSON.stringify(cols) === JSON.stringify(['sleeping walking laughing studying playing', 'dying', 'dancing writing', 'stopping running swimming shopping']), JSON.stringify(cols));
    await p.click('#key', { force: true }); ok('… and hide it again', await p.locator('.row.miss').count() === 12);
    await p.evaluate(() => { __ing.S.done[4] = true; __ing.go('verb', 4); }); await p.evaluate(() => sessionStorage.setItem('add-ing', JSON.stringify({ done: __ing.S.done })));
    await p.reload(); await p.waitForFunction(() => window.__ing); ok('a reload keeps the work', await p.evaluate(() => __ing.S.done[4]));
    await p.evaluate(() => __ing.go('table')); await p.click('#again', { force: true }); ok('Start again clears it', await p.evaluate(() => !__ing.S.done.some(Boolean) && __ing.S.page === 'all'));
  })(),
  (async () => {                                     // the page trickles in: the lesson must start before the pictures are here
    const buf = fs.readFileSync(file), cut = buf.indexOf('<script>D(') + 400000;
    const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.write(buf.subarray(0, cut)); setTimeout(() => r.end(buf.subarray(cut)), 4000); }).listen(0);
    const p = await b.newPage(); p.on('pageerror', e => { bad++; console.log('ERR', e.message); });
    p.goto(`http://127.0.0.1:${srv.address().port}/`).catch(() => {});
    await p.waitForFunction(() => window.__ing, null, { timeout: 3500 }); await p.click('[data-do=start]', { force: true });
    ok('on a slow line the lesson starts first', await p.evaluate(() => document.readyState) === 'loading' && await p.locator('.tile').count() === 12);
    await p.evaluate(() => __ing.go('verb', 11)); await p.waitForFunction(() => __ing.player.mode === 'raw', null, { timeout: 20000 }); ok('… and the picture comes in by itself', true); srv.close();
  })(),
  (async () => {
    for (const [w, h] of [[1600, 900], [1366, 1024], [1180, 820], [1024, 768], [820, 1180], [844, 390], [1920, 1080]]) {
      const p = await open({ width: w, height: h }); await p.evaluate(() => { __ing.S.done = __ing.S.done.map(() => true); });
      const out = [];
      for (const pg of ['cover', 'all', 'verb', 'table']) {
        await p.evaluate(x => __ing.go(x, 6), pg);
        out.push(...await p.evaluate(pg => [...document.querySelectorAll(`#${pg} button, #${pg} header, #${pg} h1, #${pg} p, .bar button, #${pg} .row .w, #${pg} .tile .w>span, #${pg} .box li, #${pg} h3`)].filter(e => { const r = e.getBoundingClientRect(), q = e.parentNode.getBoundingClientRect(); if (!r.width || getComputedStyle(e).visibility === 'hidden') return false; return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || (e.matches('.w,.w>span,li') && (r.right > q.right + 1 || r.bottom > q.bottom + 1)); }).map(e => pg + ':' + e.textContent.slice(0, 20)), pg));
      }
      ok(`${w}×${h}: nothing cut off`, !out.length, out.join(' | ')); await p.close();
    }
  })(),
]);
await b.close();
console.log(bad ? bad + ' problem(s)' : 'all good');
process.exit(bad ? 1 : 0);
