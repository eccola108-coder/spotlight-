// node lesson.mjs [PICTURES_DIR]  — corrects all five sentences like a pupil: first a word that is right, then the mistake, a wrong form, the right form
import { createRequire } from 'module';
import { fast, places } from './fast.mjs';
const { chromium } = createRequire('/')('playwright');
const url = new URL('../Find_the_mistakes.html', import.meta.url).href, dir = process.argv[2];
// typed from the page: the corrected sentence; no: a word that is right; then for every mistake the word, a wrong form (turn: clicks on the lower button), the right one
const KEY = [
  { s: 'What classes are you taking this term?', no: 3, glass: true, fix: [{ k: 2, turns: [0, 1], by: 'pull' }] },
  { s: 'My little cousin still believes in Father Christmas.', no: 3, fix: [{ k: 5, keep: 5, out: 4 }], drag: true },
  { s: 'When I was 5, I didn’t celebrate New Year’s Eve with my family.', no: 6, the: 7, fix: [{ k: 5, turns: [1, 1], by: 'mallet' }] },
  { s: 'There wasn’t anybody to help mum to decorate the room before my birthday, so she did it herself.', no: 1, fix: [{ k: 17, turns: [2, 1] }, { k: 2, turns: [2, 2], by: 'mallet' }], glass: true },
  { s: 'Have we got anything cold to drink? I’m hot.', no: 4, fix: [{ k: 3, turns: [0, 1] }] },
];
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let bad = 0;
await Promise.all(KEY.map(async (K, i) => {
  const p = await b.newPage({ viewport: i % 2 ? { width: 960, height: 540 } : { width: 800, height: 600 } }), say = [], at = places(p);
  p.on('pageerror', e => { bad++; console.log('ERR', e.message); });
  await p.goto(url); await p.waitForFunction(() => window.__mend); await fast(p); await p.evaluate(i => __mend.go('play', i), i);
  const st = f => p.evaluate(f), calm = async w => { if (!await st('still()')) say.push('no rest ' + w); }, click = async q => p.mouse.click(...q), shot = n => dir && p.screenshot({ path: `${dir}/l${i}_${n}.png` });
  const pull = async (a, c) => { await p.mouse.move(...a); await p.mouse.down(); for (let s = 1; s <= 8; s++) await p.mouse.move(a[0] + (c[0] - a[0]) * s / 8, a[1] + (c[1] - a[1]) * s / 8); await p.mouse.up(); };
  await calm('start'); await click(await at.word(K.no)); if (!await st('until("w.B.some(b => b.look === \'bad\')")')) say.push('a right word did not turn red'); await shot(1); await calm('red'); if (await st(`__mend.words.b(${K.no}).look`) !== 'bad') say.push('the red has gone too soon');
  if (K.the) { await click(await at.word(K.the)); await calm('the'); if (await st(`!!__mend.words.b(${K.the})`) || await st('__mend.S.run.job') !== null) say.push('"the" has not gone'); }
  for (const F of K.fix) {
    if (K.glass) {                                     // the glass is pulled by its handle until it lies over the word
      const g = await at.grip(), m = await at.glass(), w = await at.word(F.k); await p.mouse.move(...g); await p.mouse.down(); let q = [...g]; for (let s = 0; s < 40; s++) { const c = await st('[__mend.words.L_.t.x, __mend.words.L_.t.y]').then(c => at.scr(...c)), dx = w[0] - (s ? c[0] : m[0]), dy = w[1] - (s ? c[1] : m[1]); if (s && Math.hypot(dx, dy) < 4) break; q = [q[0] + dx * .6, q[1] + dy * .6]; await p.mouse.move(...q); } await st('until("Math.abs(w.L_.p.x - w.L_.t.x) < 3")'); await shot(2); await p.mouse.up();
    } else await click(await at.word(F.k));
    await calm('open'); if (await st('__mend.S.run.job') === null) say.push('the mistake was not found');
    if (F.out) { await click(await at.word(F.keep)); await calm('keep'); if (await st(`__mend.words.b(${F.keep}).look`) !== 'bad') say.push('the wrong word to throw out is not red'); await shot(3); if (K.drag) await pull(await at.word(F.out), await at.bin()); else await click(await at.word(F.out)); }
    else for (const [n, t] of F.turns.entries()) {
      for (let j = 0; j < t; j++) { if (F.by === 'pull') await pull(await at.reel(0), await at.reel(.95)); else await click(await at.button(-1)); await calm('turn'); }
      await shot('3' + n); if (F.by === 'mallet') await click(await at.mallet()); else await p.click('#check', { force: true }); if (!n) { if (!await st('until("!w.busy && !S.busy")') || await st('__mend.words.unit.look') !== 'bad') say.push('the wrong form is not red'); await shot(4); }
    }
    const n = await st(`__mend.ITEMS[${i}].fix.findIndex(f => f.at.includes(${F.k}))`); if (!await st(`until("!S.run || S.run.fixed[${n}] && S.run.job === null || S.big")`)) say.push('not repaired'); if (F !== K.fix.at(-1)) { await calm('back'); await shot(5); }
  }
  await st('until("S.big")'); await p.waitForFunction(() => document.querySelector('#card.on') && !__mend.S.busy, null, { timeout: 60000 }).catch(() => say.push('no card at the end'));
  if (await p.textContent('#say') !== K.s) say.push('card: ' + await p.textContent('#say')); if (await st('!document.querySelector("#sub").hidden')) say.push('a note too early');
  await p.click('#pru', { force: true }); if (!/[а-я]/.test(await p.textContent('#sub'))) say.push('no Russian'); await p.click('#pwhy', { force: true }); if (await p.locator('#sub p').count() < 2) say.push('no reason');
  await p.waitForFunction(() => !__mend.words.state, null, { timeout: 30000 }).catch(() => say.push('the blocks are still there')); await p.waitForTimeout(400); await shot(6);
  if (!await st(`__mend.S.st[${i}].fixed.every(Boolean)`)) say.push('not kept'); if (say.length) bad++; console.log(say.length ? 'FAIL' : 'ok  ', K.s, say.join('; ')); await p.close();
}));
await b.close();
console.log(bad ? bad + ' problem(s)' : 'all five right');
process.exit(bad ? 1 : 0);
