// node lesson.mjs [PICTURES_DIR]  — does all nine gaps like a pupil (also wrong answers) and compares them with the key
import { createRequire } from 'module';
const { chromium } = createRequire('/')('playwright');
const url = new URL('../Name_the_tense.html', import.meta.url).href, dir = process.argv[2];
// how often each reel has to be turned on from its first word, and what must stand in the gap
const KEY = [[2, 2, 'is playing', 'pc', 'pc'], [0, 1, 'plays', 'ps', 'ps'], [2, 2, 'is she doing', 'pc'], [2, 2, 'is watching', 'pc'], [7, 0, 'did they go', 'past'], [7, 0, 'Did you go', 'past'], [2, 2, 'isn’t working', 'pc'], [0, 3, 'lost', 'past'], [2, 2, 'Is he looking', 'pc']];
const NAME = { pc: 'Present Continuous', ps: 'Present Simple', past: 'Past Simple' }, SUB = { 2: 'she', 4: 'they', 5: 'you', 6: 'not', 8: 'he' };
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let bad = 0;
await Promise.all([0, 1, 2].map(async q => {
  const p = await b.newPage({ viewport: q % 2 ? { width: 1180, height: 820 } : { width: 1366, height: 1024 } });
  p.on('pageerror', e => { bad++; console.log('ERR', e.message); });
  await p.goto(url); await p.waitForFunction(() => window.__tense);
  const face = (id, dy = 0) => p.evaluate(([id, dy]) => { const w = __tense.words, f = w.face(id), s = document.querySelector('#stage').getBoundingClientRect(), k = s.width / 1600; return [s.left + f.x * k, s.top + (f.y + dy * w.area.fh) * k, k * w.ap(w.area.fh)]; }, [id, dy]);
  const calm = () => p.waitForFunction(() => { const w = __tense.words; return w.parts.every(x => !x.axis || Math.abs(x.t - x.th) < .02) && w.parts.every(x => Math.abs(x.tx - x.x) < 1) && w.fold.p > .98; }, null, { timeout: 20000 });
  for (let i = q; i < 9; i += 3) {
    const [na, nv, full, t] = KEY[i], say = [];
    await p.evaluate(i => __tense.go('gap', i), i); await p.waitForFunction(() => __tense.player.mode === 'wood', null, { timeout: 30000 }); await calm();
    // a wrong answer first: red at once, and nothing in the gap
    await p.click('#check', { force: true });
    const red = await p.evaluate(() => [...(__tense.S.reel.bad || [])].sort().join()), empty = await p.evaluate(i => document.querySelector(`.gp[data-i="${i}"]`).textContent, i);
    const want = [na ? 'aux' : '', SUB[i] ? 'sub' : '', nv ? 'verb' : ''].filter(Boolean).join();
    if (red !== want || empty) say.push('red ' + red + ' instead of ' + want);
    // the helper reel by taps, the verb reel by dragging, the two words changed over by the button or by pushing
    const up = na === 7; for (let k = 0; k < (up ? 1 : na); k++) { await p.mouse.click(...(await face('aux', up ? -.9 : .9)).slice(0, 2)); await p.waitForTimeout(60); }
    if (nv) { const [x, y, ap] = await face('verb'); await p.mouse.move(x, y); await p.mouse.down(); for (let s = 1; s <= 12; s++) await p.mouse.move(x, y - ap * Math.PI / 4 * nv * s / 12); await p.waitForTimeout(160); await p.mouse.up(); }
    if (SUB[i]) { if (i % 2) await p.click('#swap', { force: true }); else { const [x, y] = await face('aux'); await p.mouse.move(x, y); await p.mouse.down(); for (let s = 1; s <= 8; s++) await p.mouse.move(x - s * 14, y); await p.mouse.up(); } }
    await calm(); if (dir) await p.screenshot({ path: `${dir}/g${i}_1.png` });
    await p.click('#check', { force: true });
    await p.waitForFunction(() => __tense.player.mode === 'live', null, { timeout: 20000 }).catch(() => say.push('the picture does not wake up'));
    await p.waitForFunction(() => __tense.S.step === 'tense' && !__tense.S.busy, null, { timeout: 30000 });
    const word = await p.evaluate(i => document.querySelector(`.gp[data-i="${i}"]`).textContent, i); if (word !== full) say.push('word: ' + word);
    await p.waitForTimeout(500);
    for (const x of ['pc', 'ps', 'past'].filter(x => x !== t)) await p.click('.tn.' + x, { force: true });
    if (await p.locator('.tn.bad').count() !== 2 || await p.evaluate(i => __tense.S.done[i], i) !== 1) say.push('wrong tenses not red');
    await p.click('.tn.' + t, { force: true }); await p.waitForFunction(() => __tense.S.step === 'end', null, { timeout: 20000 });
    const tag = await p.evaluate(i => document.querySelector(`.gp[data-i="${i}"] i`).textContent, i), head = await p.textContent('#end h3'); if (tag !== NAME[t] || head !== NAME[t]) say.push('tense: ' + tag);
    await p.click('#why', { force: true }); if (await p.locator('#note.on b').count() < 1) say.push('no reason'); await p.waitForTimeout(t === 'past' ? 3400 : 900);
    if (!await p.locator('#line svg.on').count()) say.push('no time line');
    if (t === 'past' && !await p.locator('#shot.past').count()) say.push('no photo of the past');
    if (dir) await p.screenshot({ path: `${dir}/g${i}_2.png` });
    if (say.length) bad++; console.log(say.length ? 'FAIL' : 'ok  ', full, '–', NAME[t], say.join('; '));
  }
}));
await b.close();
console.log(bad ? bad + ' problem(s)' : 'all nine right');
process.exit(bad ? 1 : 0);
