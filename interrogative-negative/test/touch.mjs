// node touch.mjs  — fingers, palm, two fingers, Pencil and red pen on the built page (Chromium)
import { createRequire } from 'module';
const { chromium } = createRequire('/')('playwright');
const url = new URL('../Interrogative_and_negative.html', import.meta.url).href;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : x); };
async function open(i = 0, f = 0) {
  const cx = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true }), p = await cx.newPage(), c = await cx.newCDPSession(p);
  p.on('pageerror', e => { bad++; console.log('ERR', e.message); });
  await p.goto(url); await p.waitForFunction(() => window.__forms); await p.evaluate(([i, f]) => __forms.go('play', i, f), [i, f]);
  const T = (type, ...pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id = 0, r = 10]) => ({ x, y, id, radiusX: r, radiusY: r })) });
  const pen = (type, x, y) => c.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'pen' });
  const mid = s => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, s);
  const at = (id, dx = 0) => p.evaluate(([id, dx]) => { const w = __forms.words, s = document.querySelector('#stage').getBoundingClientRect(), k = s.width / 1600, b = id === 'drum' ? { t: { x: w.drum.tx }, w: w.drum.w } : w.b(id); return [s.left + (w.area.cx + b.t.x + dx * b.w) * k, s.top + w.area.y * k]; }, [id, dx]);
  const st = f => p.evaluate(f), w = ms => p.waitForTimeout(ms), tap = async q => { await T('touchStart', q); await w(30); await T('touchEnd'); await w(60); };
  const calm = () => p.waitForFunction(() => { const w = __forms.words; return w.fold.p > .98 && w.B.every(b => Math.abs(b.p.x - b.t.x) < 2 && Math.abs(b.p.y - b.t.y) < 2); }, null, { timeout: 20000 });
  await calm(); return { p, T, pen, mid, at, st, w, tap, calm };
}
const order = '__forms.S.rail.order.join()', mark = '__forms.S.rail.mark', lines = '__forms.ink.list.length', red = '!!__forms.S.rail.bad', up = '__forms.words.up?.id ?? "none"';
await Promise.all([
  (async () => {
    const { T, mid, at, st, w, tap, calm } = await open(2), chk = await mid('#check');
    await T('touchStart', [...chk, 1], [chk[0] + 90, chk[1] - 200, 2]); await w(60); await T('touchEnd'); await w(60);
    ok('two fingers do nothing', !await st(red));
    await tap(chk); ok('a tap on the button: wrong order is red at once', await st(red));
    await tap(await at('drum')); ok('a tap turns the mark, the red goes', await st(mark) === 1 && !await st(red)); await tap(await at('drum')); ok('… and turns it back', await st(mark) === 0);
    let q = await at(2); await T('touchStart', [...q, 0, 45]); await T('touchMove', [q[0] + 5, q[1] + 6, 0, 45]); await T('touchEnd'); await w(60);
    ok('a broad finger with a small slip is a tap: the word is lifted', await st(up) === 2, await st(up)); await tap(q); ok('… a second tap puts it back', await st(up) === 'none' && await st(order) === '0,1,2,3,4'); await calm();
    let a = await at(2), c = await at(0, -.4); await T('touchStart', a); for (let i = 1; i < 11; i++) { await T('touchMove', [a[0] + (c[0] - a[0]) * i / 10, a[1]]); await w(16); } await T('touchEnd'); await w(60);
    ok('the finger pulls a word to the front', await st(order) === '2,0,1,3,4', await st(order)); await calm();
    a = await at(2); await T('touchStart', [...a, 1]); await T('touchMove', [a[0] + 40, a[1] + 4, 1]); await T('touchStart', [a[0] + 40, a[1], 1], [a[0] + 200, a[1], 2]); await T('touchEnd'); await w(60); await calm();
    ok('a second finger lets the word go, it finds a place', await st('!__forms.words.grab && __forms.words.B.every(b => !b.held)'));
    await T('touchStart', [400, 300, 1], [700, 500, 2]); for (let i = 1; i < 6; i++) await T('touchMove', [400 - i * 20, 300 - i * 15, 1], [700 + i * 20, 500 + i * 15, 2]); await T('touchEnd'); await w(150);
    ok('pinch: no zoom, no drift', await st('visualViewport.scale') === 1 && await st('scrollY') === 0);
    q = await mid('#next'); await T('touchStart', q); await T('touchEnd'); await T('touchStart', q); await T('touchEnd'); await w(300);
    ok('a double tap on Next: two pages, no zoom', await st('__forms.S.i * 10 + __forms.S.f') === 30 && await st('visualViewport.scale') === 1, await st('__forms.S.i * 10 + __forms.S.f'));
    await T('touchStart', [300, 700]); await w(750); await T('touchEnd'); ok('long press: no menu, no selection', await st('String(getSelection())') === '');
  })(),
  (async () => {
    const { T, at, st, w, tap, calm } = await open(1, 1);
    let a = await at('not'), c = await at(1, .5); await T('touchStart', a); for (let i = 1; i < 11; i++) { await T('touchMove', [a[0] + (c[0] + 12 - a[0]) * i / 10, a[1]]); await w(16); } await T('touchEnd'); await w(60);
    ok('not is pulled into the row', await st(order) === '0,1,not,2,3', await st(order)); await calm();
    a = await at('not'); await T('touchStart', a); for (let i = 1; i < 11; i++) { await T('touchMove', [a[0], a[1] - i * 20]); await w(16); } await T('touchEnd'); await w(60);
    ok('… and out of it again', await st(order) === '0,1,2,3', await st(order)); await calm();
    await tap(await at('not')); await tap(await at(0, -.3)); ok('by taps: in front of the left half of a word', await st(order) === 'not,0,1,2,3', await st(order)); await calm();
    await tap(await at('not')); await tap(await at(1, .3)); ok('… and behind the right half', await st(order) === '0,1,not,2,3', await st(order)); await calm();
    await tap(await at('not')); await tap(await at(2, -.3)); ok('a word never stays where it was', await st(order) === '0,1,2,not,3', await st(order));
  })(),
  (async () => {
    const { T, at, st, w, tap, calm } = await open(3);
    ok('I’m is shown short', await st('__forms.words.b(1).shown') === '’m');
    let a = await at(1), c = await at(0, -.45); await T('touchStart', a); await T('touchMove', [a[0] + 20, a[1] - 20]); await w(120); ok('taken in the hand it is am', await st('__forms.words.b(1).shown') === 'am', await st('__forms.words.b(1).shown'));
    for (let i = 1; i < 11; i++) { await T('touchMove', [a[0] + (c[0] - a[0]) * i / 10, a[1]]); await w(16); } await T('touchEnd'); await w(60); await calm();
    ok('… and in front of I it stays am', await st(order) === '1,0,2,3,4,5,6' && await st('__forms.words.b(1).shown') === 'am', await st(order));
    await tap(await at(1)); await tap(await at(0, .3)); await calm(); ok('back behind I it is ’m again', await st(order) === '0,1,2,3,4,5,6' && await st('__forms.words.b(1).shown') === '’m', await st('__forms.words.b(1).shown'));
  })(),
  (async () => {
    const { T, pen, mid, at, st, w, tap } = await open(0), chk = await mid('#check');
    await T('touchStart', [...chk, 1, 40]); await w(40);                       // the palm first
    await pen('mousePressed', 600, 300); for (let i = 1; i < 9; i++) await pen('mouseMoved', 600 + i * 14, 300 + i * 6); await pen('mouseReleased', 712, 348);
    await T('touchEnd'); await w(60);
    ok('palm before the Pencil: the line stays, no answer', await st(lines) === 1 && !await st(red), await st(lines));
    await pen('mousePressed', 320, 420); await pen('mouseMoved', 380, 430);
    await T('touchStart', [...chk, 1, 40]); await T('touchEnd'); await pen('mouseMoved', 440, 440); await pen('mouseReleased', 440, 440); await w(40);
    ok('palm while writing', await st(lines) === 2 && !await st(red));
    await T('touchStart', chk); await T('touchEnd'); await w(40); ok('palm just after the Pencil', !await st(red));
    await w(650); await tap(chk); ok('0.6 s later the finger works again', await st(red));
    await w(100); let q = await at('drum'); await Promise.all([pen('mousePressed', ...q), pen('mouseReleased', ...q)]); await w(80);
    ok('a dab of the Pencil turns the mark', await st(mark) === 1 && await st(lines) === 2, await st(mark) + ' ' + await st(lines));
    await w(700); await tap(await mid('#pen'));
    const x = [600, 360]; await T('touchStart', x); for (let i = 1; i < 8; i++) await T('touchMove', [x[0] + i * 12, x[1] + i * 5]); await T('touchEnd'); await w(60);
    ok('red pen on: the finger writes', await st(lines) === 3);
    q = await at(1); await T('touchStart', q); for (let i = 1; i < 8; i++) await T('touchMove', [q[0] + i * 9, q[1] + i * 9]); await T('touchEnd'); await w(60);
    ok('… also across the words, which stand still', await st(lines) === 4 && await st(order) === '0,1,2,3');
    await T('touchStart', x); await T('touchMove', [x[0] + 30, x[1]]); await T('touchStart', [...x, 0], [x[0] + 90, x[1] + 60, 1]); await T('touchEnd'); await w(60);
    ok('a second finger cancels the finger line', await st(lines) === 4, await st(lines));
    await tap(await mid('#wipe')); ok('Erase clears the page and hides', await st(lines) === 0 && await st("document.querySelector('#wipe').hidden"));
    const n = await st(`(() => { const P = (t, id, type, x, y) => document.querySelector('#pic').dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: id, pointerType: type, clientX: x, clientY: y, buttons: 1 }));
      P('pointerdown', 50, 'touch', 600, 600); P('pointerdown', 51, 'pen', 300, 300); for (let i = 0; i < 9; i++) P('pointermove', 51, 'pen', 300 + i * 10, 300); P('pointerdown', 52, 'touch', 640, 610); P('pointercancel', 50, 'touch', 600, 600); P('pointermove', 51, 'pen', 420, 300); P('pointerup', 51, 'pen', 420, 300); P('pointerup', 52, 'touch', 640, 610); return __forms.ink.list.length; })()`);
    ok('palm + Pencil together keep the line', n === 1, n);
  })(),
]);
await b.close();
console.log(bad ? bad + ' problem(s)' : 'all good');
process.exit(bad ? 1 : 0);
