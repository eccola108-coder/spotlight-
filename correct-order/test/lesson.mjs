// node lesson.mjs [PICTURES_DIR]  — answers all four like a pupil: a wrong order first, then the right one (by taps or by dragging), a wrong tense, the right tense
import { createRequire } from 'module';
import { fast } from './fast.mjs';
const { chromium } = createRequire('/')('playwright');
const url = new URL('../Correct_order.html', import.meta.url).href, dir = process.argv[2];
// typed from the key of the workbook: sentence, tense, the words as they are put down, a wrong order to begin with and the word that must turn red
const KEY = [
  { s: 'Somebody has sent us this wonderful Christmas greeting card.', t: 'Present Perfect', o: 'somebody|has|sent|us|this|wonderful|Christmas|greeting|card', w: 'somebody|has|sent|this|us|wonderful|Christmas|greeting|card', red: 'this', no: 2, drag: true },
  { s: 'Have we got anything to decorate the house with?', t: 'Present Simple', o: 'have|we|got|anything|to decorate|the|house|with', w: 'we|have|got', red: 'we', no: 1 },
  { s: 'Was there anybody to play the drums at the party?', t: 'Past Simple', o: 'was|there|anybody|to play|the drums|at the|party', w: 'was|there|anybody|to play|at the|the drums', red: 'at the', no: 0 },
  { s: 'Somebody is talking too loudly on the mobile.', t: 'Present Continuous', o: 'somebody|is|talking|too|loudly|on the mobile', w: 'somebody|is|too|talking', red: 'too', no: 0, drag: true },
];
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let bad = 0;
await Promise.all(KEY.map(async (K, i) => {
  const p = await b.newPage({ viewport: [{ width: 800, height: 600 }, { width: 960, height: 540 }, { width: 800, height: 600 }, { width: 960, height: 540 }][i] }), say = [];
  p.on('pageerror', e => { bad++; console.log('ERR', e.message); });
  await p.goto(url); await p.waitForFunction(() => window.__order); await fast(p); await p.evaluate(i => __order.go('play', i), i);
  const scr = (x, y) => p.evaluate(([x, y]) => { const s = document.querySelector('#stage').getBoundingClientRect(), k = s.width / 1600; return [s.left + x * k, s.top - y * k]; }, [x, y]);
  const spot = async t => scr(...await p.evaluate(t => { const b = __order.words.B.find(b => __order.ITEMS[__order.S.i].w[b.id] === t); return [b.t.x, b.t.y]; }, t));
  const calm = async () => { if (!await p.evaluate(() => still())) say.push('no rest'); };
  const row = () => p.evaluate(() => __order.S.run.place.map(k => __order.S.run.it.w[k]).join('|'));
  const check = async () => { await p.click('#check', { force: true }); await calm(); };
  await calm();
  for (const t of K.w.split('|')) { await p.mouse.click(...await spot(t)); await calm(); }
  if (await row() !== K.w) say.push('row: ' + await row()); await check();
  const red = await p.evaluate(() => __order.words.B.filter(b => b.look === 'bad').map(b => __order.ITEMS[__order.S.i].w[b.id]).join()); if (red !== K.red) say.push('red: ' + red); if (await p.evaluate(() => __order.S.run.step)) say.push('a wrong order was taken');
  if (dir) await p.screenshot({ path: `${dir}/l${i}_1.png` });
  const R = K.o.split('|');
  if (K.drag) {                                       // pull the red word to its place, add the rest
    for (let n = 0; n < R.length; n++) if ((await row()).split('|')[n] !== R[n]) {
      const a = await spot(R[n]), now = (await row()).split('|').filter(Boolean), c = now[n] ? await p.evaluate(t => { const b = __order.words.B.find(b => __order.ITEMS[__order.S.i].w[b.id] === t); return [b.t.x - b.w * .45, b.t.y]; }, now[n]).then(q => scr(...q)) : await p.evaluate(() => [1400, -__order.words.area.row.y2 + 40]).then(q => scr(...q));
      await p.mouse.move(...a); await p.mouse.down(); for (let s = 1; s <= 8; s++) await p.mouse.move(a[0] + (c[0] - a[0]) * s / 8, a[1] + (c[1] - a[1]) * s / 8); await p.mouse.up(); await calm();
    }
  } else { const now = (await row()).split('|'); let keep = 0; while (now[keep] === R[keep]) keep++; for (const t of now.slice(keep).reverse()) { await p.mouse.click(...await spot(t)); await calm(); } for (const t of R.slice(keep)) { await p.mouse.click(...await spot(t)); await calm(); } }
  if (await row() !== K.o) say.push('row at the end: ' + await row()); await check();
  if (!await p.evaluate(() => __order.S.run?.step)) say.push('the right order was not taken');
  const plank = n => p.evaluate(n => { const k = __order.words.planks[n]; return [k.x - k.w * .2, k.y]; }, n).then(q => scr(...q));
  await p.evaluate(() => until('w.planks.every(k => k.wait <= 0 && Math.abs(k.a.p) < .01)')); if (dir) await p.screenshot({ path: `${dir}/l${i}_2.png` });
  await p.mouse.click(...await plank(K.no)); await calm(); if (await p.evaluate(n => __order.words.planks[n].look, K.no) !== 'bad') say.push('the wrong tense did not turn red');
  const names = ['Present Simple', 'Present Continuous', 'Past Simple', 'Present Perfect']; await p.mouse.click(...await plank(names.indexOf(K.t)));
  await p.evaluate(() => until('S.big')); await p.waitForFunction(() => document.querySelector('#card.on') && !__order.S.busy, null, { timeout: 60000 }).catch(() => say.push('no card at the end'));
  if (await p.textContent('#say') !== K.s) say.push('card: ' + await p.textContent('#say')); if (await p.textContent('#tense') !== K.t) say.push('tense: ' + await p.textContent('#tense'));
  if (await p.evaluate(() => !document.querySelector('#sub').hidden)) say.push('a note too early'); await p.click('#pru', { force: true }); if (!/[а-я]/.test(await p.textContent('#sub'))) say.push('no Russian'); await p.click('#pwhy', { force: true }); if (await p.locator('#sub b').count() < 2) say.push('no reason');
  await p.waitForFunction(() => !__order.words.state, null, { timeout: 30000 }).catch(() => say.push('the blocks are still there'));
  await p.waitForTimeout(500); if (dir) await p.screenshot({ path: `${dir}/l${i}_3.png` });
  if (await p.evaluate(i => __order.S.done[i], i) !== 2) say.push('not kept');
  if (say.length) bad++; console.log(say.length ? 'FAIL' : 'ok  ', K.s, say.join('; ')); await p.close();
}));
await b.close();
console.log(bad ? bad + ' problem(s)' : 'all four right');
process.exit(bad ? 1 : 0);
