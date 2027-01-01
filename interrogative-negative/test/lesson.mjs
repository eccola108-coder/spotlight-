// node lesson.mjs [PICTURES_DIR]  — does all ten answers like a pupil (wrong first, then by dragging or by taps) and compares them with the key
import { createRequire } from 'module';
const { chromium } = createRequire('/')('playwright');
const url = new URL('../Interrogative_and_negative.html', import.meta.url).href, dir = process.argv[2];
const KEY = [
  ['Are the musicians performing?', 'The musicians aren’t performing.', 'Are|the|musicians|performing', 'The|musicians|are|n’t|performing'],
  ['Is Mary drinking Cola?', 'Mary isn’t drinking Cola.', 'Is|Mary|drinking|Cola', 'Mary|is|n’t|drinking|Cola'],
  ['Are the clowns holding balloons?', 'The clowns aren’t holding balloons.', 'Are|the|clowns|holding|balloons', 'The|clowns|are|n’t|holding|balloons'],
  ['Am I taking pictures of my friends?', 'I’m not taking pictures of my friends.', 'Am|I|taking|pictures|of|my|friends', 'I|’m|not|taking|pictures|of|my|friends'],
  ['Are you feeling tired?', 'You aren’t feeling tired.', 'Are|you|feeling|tired', 'You|are|n’t|feeling|tired'],
];
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let bad = 0;
await Promise.all([0, 1, 2].map(async q => {
  const p = await b.newPage({ viewport: [{ width: 1180, height: 820 }, { width: 1024, height: 768 }, { width: 1200, height: 675 }][q] });
  p.on('pageerror', e => { bad++; console.log('ERR', e.message); });
  await p.goto(url); await p.waitForFunction(() => window.__forms);
  const at = (id, dx = 0) => p.evaluate(([id, dx]) => { const w = __forms.words, s = document.querySelector('#stage').getBoundingClientRect(), k = s.width / 1600, c = id === 'drum' ? { x: w.area.cx + w.drum.tx, y: -w.area.y, w: w.drum.w } : (b => ({ ...w.spotOf(b), x: w.area.cx + b.t.x, w: b.w }))(w.b(id)); return [s.left + (c.x + dx * c.w) * k, s.top - c.y * k]; }, [id, dx]);
  const calm = () => p.waitForFunction(() => { const w = __forms.words; return w.fold.p > .98 && w.B.length && w.B.every(b => Math.abs(b.p.x - b.t.x) < 2 && Math.abs(b.p.y - b.t.y) < 2) && Math.abs(w.drum.t - w.drum.th) < .02; }, null, { timeout: 25000 });
  const pull = async (a, c) => { await p.mouse.move(...a); await p.mouse.down(); for (let s = 1; s <= 10; s++) await p.mouse.move(a[0] + (c[0] - a[0]) * s / 10, a[1] + (c[1] - a[1]) * s / 10); await p.mouse.up(); };
  for (let n = q; n < 10; n += 3) {
    const i = n >> 1, f = n & 1, say = [], aux = await p.evaluate(i => __forms.ITEMS[i].aux, i);
    await p.evaluate(([i, f]) => __forms.go('play', i, f), [i, f]); await calm();
    await p.click('#check', { force: true });
    const red = await p.evaluate(() => [...(__forms.S.rail.bad || [])].join()); if (red !== (f ? 'not' : aux + ',mark')) say.push('red: ' + red);
    if (await p.textContent(`#r${f} .dots`)) say.push('an answer too early');
    if (!f) {
      if (i % 2) { await p.mouse.click(...await at(aux)); await p.waitForTimeout(120); await p.mouse.click(...await at(0, -.3)); } else await pull(await at(aux), await at(0, -.45));
      await calm(); if (i % 2) await p.mouse.click(...await at('drum')); else { const d = await at('drum'); await pull(d, [d[0], d[1] - 40]); }
    } else if (i % 2) { await p.mouse.click(...await at('not')); await p.waitForTimeout(120); await p.mouse.click(...await at(aux, .3)); } else { const c = await at(aux, .5), a = await at('not'); await pull(a, [c[0] + 24, c[1]]); }
    await calm(); if (dir) await p.screenshot({ path: `${dir}/l${i}${f}_1.png` });
    await p.click('#check', { force: true });
    await p.waitForFunction(() => __forms.S.rail.done && !__forms.S.busy, null, { timeout: 30000 }).catch(async () => say.push('not solved: ' + await p.evaluate(() => JSON.stringify([__forms.S.rail.order, __forms.S.rail.mark, [...(__forms.S.rail.bad || [])]]))));
    const line = await p.textContent(`#r${f} .dots`); if (line !== KEY[i][f]) say.push('line: ' + line);
    const wood = await p.evaluate(() => __forms.words.state.order.map(id => __forms.words.b(id).shown).join('|')); if (wood !== KEY[i][2 + f]) say.push('blocks: ' + wood);
    await p.waitForFunction(f => { const t = __forms.toy; return f ? t.shut.b === 0 && t.cur?.name.endsWith('_no') : t.shut.b === 1 && !!t.ghost; }, f, { timeout: 25000 }).catch(() => say.push('the theatre does not follow'));
    await p.click('#why', { force: true }); if (await p.locator(`#r${f} .note b`).count() < 1) say.push('no reason'); await p.click('#ru', { force: true }); if (!/[а-я]/.test(await p.textContent(`#r${f} .sub`))) say.push('no Russian');
    await p.waitForTimeout(f ? 1500 : 900); if (dir) await p.screenshot({ path: `${dir}/l${i}${f}_2.png` });
    if (say.length) bad++; console.log(say.length ? 'FAIL' : 'ok  ', KEY[i][f], say.join('; '));
  }
}));
await b.close();
console.log(bad ? bad + ' problem(s)' : 'all ten right');
process.exit(bad ? 1 : 0);
