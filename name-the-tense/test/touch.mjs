// node touch.mjs  — fingers, palm, two fingers, Pencil and red pen on the built page (Chromium)
import { createRequire } from 'module';
const { chromium } = createRequire('/')('playwright');
const url = new URL('../Name_the_tense.html', import.meta.url).href;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : x); };

async function open(i = 0) {
  const cx = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true }), p = await cx.newPage(), c = await cx.newCDPSession(p);
  p.on('pageerror', e => { bad++; console.log('ERR', e.message); });
  await p.goto(url); await p.waitForFunction(() => window.__tense); await p.evaluate(i => __tense.go('gap', i), i);
  const T = (type, ...pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id = 0, r = 10]) => ({ x, y, id, radiusX: r, radiusY: r })) });
  const pen = (type, x, y) => c.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'pen' });
  const mid = s => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, s);
  const face = (id, dy = 0) => p.evaluate(([id, dy]) => { const w = __tense.words, f = w.face(id), s = document.querySelector('#stage').getBoundingClientRect(), k = s.width / 1600; return [s.left + f.x * k, s.top + (f.y + dy * w.area.fh) * k]; }, [id, dy]);
  const st = f => p.evaluate(f), w = ms => p.waitForTimeout(ms), tap = async q => { await T('touchStart', q); await w(30); await T('touchEnd'); await w(60); };
  const calm = () => p.waitForFunction(() => __tense.words.fold.p > .98 && __tense.words.parts.every(x => !x.axis || Math.abs(x.t - x.th) < .02), null, { timeout: 20000 });
  await calm(); return { p, T, pen, mid, face, st, w, tap, calm };
}
const reel = "__tense.S.reel.aux + '/' + __tense.S.reel.verb", lines = '__tense.ink.list.length', red = '!!__tense.S.reel?.bad';

await Promise.all([
  (async () => {
    const { T, mid, face, st, w, tap, calm } = await open(2), chk = await mid('#check');
    await T('touchStart', [...chk, 1], [chk[0] + 90, chk[1] - 200, 2]); await w(60); await T('touchEnd'); await w(60);
    ok('two fingers do nothing', !await st(red));
    await tap(chk); ok('a tap on the button: wrong reels are red at once', await st(red));
    await tap(await face('aux', .9)); ok('a tap on the lower word turns one on, the red goes', await st(reel) === '1/0' && !await st(red), await st(reel));
    await tap(await face('aux', -.9)); ok('a tap on the upper word turns back', await st(reel) === '0/0', await st(reel)); await calm();
    let q = await face('verb'); await T('touchStart', [...q, 0, 45]); await T('touchMove', [q[0] + 5, q[1] + 6, 0, 45]); await T('touchEnd'); await w(60);
    ok('a broad finger with a small slip is a tap', await st(reel) === '0/1', await st(reel)); await calm();
    await T('touchStart', q); for (let i = 1; i < 9; i++) { await T('touchMove', [q[0], q[1] - i * 8]); await w(16); } await w(150); await T('touchEnd'); await w(40);
    ok('the finger turns the reel', await st('__tense.S.reel.verb') === 2, await st(reel)); await calm();
    await T('touchStart', [q[0], q[1], 1]); await T('touchMove', [q[0], q[1] - 30, 1]); await T('touchStart', [q[0], q[1] - 30, 1], [q[0] - 90, q[1], 2]); await T('touchEnd'); await w(60); await calm();
    ok('a second finger lets the reel go, it snaps to a word', Number.isInteger(await st('__tense.S.reel.verb')) && await st('Math.abs(__tense.words.part("verb").t / (Math.PI / 4) % 1)') < 1e-6);
    await tap(await face('sub')); ok('a tap on "she" changes the two over', await st("__tense.S.reel.order[0]") === 'aux');
    q = await face('sub'); await T('touchStart', q); for (let i = 1; i < 8; i++) await T('touchMove', [q[0] - i * 12, q[1]]); await T('touchEnd'); await w(60);
    ok('pushing "she" to the left changes them back', await st("__tense.S.reel.order[0]") === 'sub');
    await T('touchStart', [400, 300, 1], [700, 500, 2]); for (let i = 1; i < 6; i++) await T('touchMove', [400 - i * 20, 300 - i * 15, 1], [700 + i * 20, 500 + i * 15, 2]); await T('touchEnd'); await w(150);
    ok('pinch: no zoom, no drift', await st('visualViewport.scale') === 1 && await st('scrollY') === 0);
    q = await mid('#next'); await T('touchStart', q); await T('touchEnd'); await T('touchStart', q); await T('touchEnd'); await w(200);
    ok('a double tap on Next: two pages, no zoom', await st('__tense.S.i') === 4 && await st('visualViewport.scale') === 1, await st('__tense.S.i'));
    await T('touchStart', [300, 700]); await w(750); await T('touchEnd'); ok('long press: no menu, no selection', await st('String(getSelection())') === '');
  })(),
  (async () => {
    const { T, pen, mid, face, st, w, tap } = await open(0), chk = await mid('#check');
    await T('touchStart', [...chk, 1, 40]); await w(40);                       // the palm first
    await pen('mousePressed', 300, 300); for (let i = 1; i < 9; i++) await pen('mouseMoved', 300 + i * 14, 300 + i * 6); await pen('mouseReleased', 412, 348);
    await T('touchEnd'); await w(60);
    ok('palm before the Pencil: the line stays, no answer', await st(lines) === 1 && !await st(red), await st(lines));
    await pen('mousePressed', 320, 420); await pen('mouseMoved', 380, 430);
    await T('touchStart', [...chk, 1, 40]); await T('touchEnd'); await pen('mouseMoved', 440, 440); await pen('mouseReleased', 440, 440); await w(40);
    ok('palm while writing', await st(lines) === 2 && !await st(red));
    await T('touchStart', chk); await T('touchEnd'); await w(40); ok('palm just after the Pencil', !await st(red));
    await w(650); await tap(chk); ok('0.6 s later the finger works again', await st(red));
    await w(100); let q = await face('verb', .9); await pen('mousePressed', ...q); await pen('mouseReleased', ...q); await w(80);
    ok('a dab of the Pencil turns the reel', await st('__tense.S.reel.verb') === 1 && await st(lines) === 2, await st(reel) + ' ' + await st(lines));
    await st("addEventListener('pointerdown', () => { const t = performance.now(); while (performance.now() - t < 500); }, { once: true, capture: true })");
    await Promise.all([pen('mousePressed', ...q), pen('mouseReleased', ...q)]); await w(80);
    ok('… even on a busy page', await st('__tense.S.reel.verb') === 2 && await st(lines) === 2, await st(reel) + ' ' + await st(lines));
    await w(700); await tap(await mid('#pen'));
    const x = [300, 360]; await T('touchStart', x); for (let i = 1; i < 8; i++) await T('touchMove', [x[0] + i * 12, x[1] + i * 5]); await T('touchEnd'); await w(60);
    ok('red pen on: the finger writes', await st(lines) === 3);
    q = await face('verb'); await T('touchStart', q); for (let i = 1; i < 8; i++) await T('touchMove', [q[0] + i * 9, q[1] + i * 9]); await T('touchEnd'); await w(60);
    ok('… also across the reels, which stand still', await st(lines) === 4 && await st('__tense.S.reel.verb') === 2);
    await T('touchStart', x); await T('touchMove', [x[0] + 30, x[1]]); await T('touchStart', [...x, 0], [x[0] + 90, x[1] + 60, 1]); await T('touchEnd'); await w(60);
    ok('a second finger cancels the finger line', await st(lines) === 4, await st(lines));
    await tap(await mid('#wipe')); ok('Erase clears the page and hides', await st(lines) === 0 && await st("document.querySelector('#wipe').hidden"));
    // Safari reports the Pencil in touch events too: palm + stylus must not cancel the line
    const n = await st(`(() => { const P = (t, id, type, x, y) => document.querySelector('#pic').dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: id, pointerType: type, clientX: x, clientY: y, buttons: 1 }));
      P('pointerdown', 50, 'touch', 600, 600); P('pointerdown', 51, 'pen', 300, 300); for (let i = 0; i < 9; i++) P('pointermove', 51, 'pen', 300 + i * 10, 300); P('pointerdown', 52, 'touch', 640, 610); P('pointercancel', 50, 'touch', 600, 600); P('pointermove', 51, 'pen', 420, 300); P('pointerup', 51, 'pen', 420, 300); P('pointerup', 52, 'touch', 640, 610); return __tense.ink.list.length; })()`);
    ok('palm + Pencil together keep the line', n === 1, n);
  })(),
]);
await b.close();
console.log(bad ? bad + ' problem(s)' : 'all good');
process.exit(bad ? 1 : 0);
