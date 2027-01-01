// node lesson.mjs [PICTURES_DIR]  — does all twelve verbs like a pupil (also every wrong box) and compares with the key
import { createRequire } from 'module';
const { chromium } = createRequire('/')('playwright');
const url = new URL('../Add_ing.html', import.meta.url).href, dir = process.argv[2];
const KEY = { stop: ['dbl', 'stopping'], sleep: ['ing', 'sleeping'], die: ['ie', 'dying'], run: ['dbl', 'running'], walk: ['ing', 'walking'], dance: ['e', 'dancing'], swim: ['dbl', 'swimming'], shop: ['dbl', 'shopping'], write: ['e', 'writing'], laugh: ['ing', 'laughing'], study: ['ing', 'studying'], play: ['ing', 'playing'] };
const words = Object.keys(KEY), TAP = { stop: 3, die: 1, run: 2, dance: 4, swim: 3, shop: 3, write: 4 };
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let bad = 0;
await Promise.all([0, 1, 2, 3].map(async g => {
  const p = await b.newPage({ viewport: g % 2 ? { width: 1180, height: 820 } : { width: 1366, height: 1024 } });
  p.on('pageerror', e => { bad++; console.log('ERR', e.message); });
  await p.goto(url); await p.waitForFunction(() => window.__ing);
  const at = (i, tail) => p.evaluate(([i, tail]) => { const w = __ing.words, l = (tail ? w.tail : w.L)[i], s = document.querySelector('#stage').getBoundingClientRect(), k = s.width / 1600; return [s.left + l.t.x * k, s.top + (-l.t.y - w.em * .25) * k]; }, [i, tail]);
  for (let i = g; i < 12; i += 4) {
    const w = words[i], [box, full] = KEY[w];
    await p.evaluate(i => __ing.go('verb', i), i); await p.waitForFunction(() => __ing.player.mode === 'raw'); await p.waitForTimeout(700);
    const base = await p.evaluate(() => __ing.words.L.map(l => l.ch).join(''));
    for (const x of ['ing', 'ie', 'e', 'dbl'].filter(x => x !== box)) await p.click(`.box[data-b=${x}]`, { force: true });
    const red = await p.evaluate(() => document.querySelectorAll('.box.bad').length + __ing.S.step);
    const asleep = await p.evaluate(() => __ing.player.mode);
    await p.click(`.box[data-b=${box}]`, { force: true });
    await p.waitForFunction(() => __ing.player.mode === 'live', null, { timeout: 15000 });     // the child is alive before -ing is there
    const early = asleep === 'raw' && await p.evaluate(() => !__ing.S.done[__ing.S.i]);
    if (w in TAP) {
      const q = await at(TAP[w]); await p.mouse.click(...q);
    }
    await p.waitForFunction(() => __ing.S.step === 'ing' && !__ing.S.busy && __ing.words.tail?.[1].bob); await p.waitForTimeout(250);
    await p.mouse.click(...await at(1, true));
    await p.waitForFunction(() => __ing.S.done[__ing.S.i] && document.querySelector('.fly') === null && __ing.player.mode === 'live' && !document.querySelector('li.wait'), null, { timeout: 20000 });
    const got = await p.evaluate(() => [__ing.words.L.map(l => l.ch).join(''), document.querySelector('.box.sel').dataset.b, document.querySelector('.box.sel li[data-i="' + __ing.S.i + '"]').textContent, document.querySelector('#word').textContent]);
    const good = early && base === w && red === '3box' && got[0] === full && got[1] === box && got[2] === full && got[3] === full;
    if (!good) bad++;
    console.log(good ? 'ok  ' : 'FAIL', w, '→', full, good ? '' : JSON.stringify([base, red, got]));
    if (dir) { await p.click('#why', { force: true }); await p.waitForTimeout(900); await p.screenshot({ path: `${dir}/v_${String(i).padStart(2, 0)}.png` }); }
  }
}));
await b.close();
console.log(bad ? bad + ' problem(s)' : 'all twelve right');
process.exit(bad ? 1 : 0);
