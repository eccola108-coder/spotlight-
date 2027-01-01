// node touch.mjs  — fingers, palm, two fingers, Pencil and red pen on the built page (Chromium)
import { createRequire } from 'module';
const { chromium } = createRequire('/')('playwright');
const url = new URL('../Add_ing.html', import.meta.url).href;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : x); };

async function open(i = 0) {
  const cx = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true }), p = await cx.newPage(), c = await cx.newCDPSession(p);
  p.on('pageerror', e => { bad++; console.log('ERR', e.message); });
  await p.goto(url); await p.waitForFunction(() => window.__ing); await p.evaluate(i => __ing.go('verb', i), i); await p.waitForTimeout(900);
  const T = (type, ...pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id = 0, r = 10]) => ({ x, y, id, radiusX: r, radiusY: r })) });
  const pen = (type, x, y) => c.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'pen' });
  const mid = s => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, s);
  const let_ = (i, tail) => p.evaluate(([i, tail]) => { const w = __ing.words, l = (tail ? w.tail : w.L)[i], s = document.querySelector('#stage').getBoundingClientRect(), k = s.width / 1600; return [s.left + l.t.x * k, s.top + (-l.t.y - w.em * .25) * k]; }, [i, tail]);
  const st = f => p.evaluate(f), w = ms => p.waitForTimeout(ms);
  return { p, T, pen, mid, let_, st, w };
}
const step = '__ing.S.step', lines = '__ing.ink.list.length';

await Promise.all([
  (async () => {
    const { T, mid, let_, st, w } = await open(0);
    const wrong = await mid('.box[data-b=e]'), right = await mid('.box[data-b=dbl]');
    await T('touchStart', [...right, 1], [...wrong, 2]); await w(60); await T('touchEnd'); await w(60);
    ok('two fingers do nothing', await st(step) === 'box' && !await st("document.querySelector('.box.bad')"));
    await T('touchStart', [...wrong]); await w(50); await T('touchEnd'); await w(60);
    ok('a tap on the wrong box: red', await st("!!document.querySelector('.box.bad')"));
    await T('touchStart', [...right]); await T('touchMove', [right[0] + 90, right[1]]); await T('touchEnd'); await w(60);
    ok('a finger that slides away is no tap', await st(step) === 'box');
    await T('touchStart', [right[0], right[1], 0, 45]); await T('touchMove', [right[0] + 9, right[1] + 4, 0, 45]); await T('touchEnd'); await w(60);
    ok('a broad finger with a small slip is a tap', await st(step) === 'letters');
    let q = await let_(0); await T('touchStart', q); await T('touchEnd'); await w(80);
    ok('wrong letter: nothing doubled', await st('__ing.words.L.length') === 4 && await st('!!__ing.words.L[0].badAt'));
    q = await let_(3); await T('touchStart', q); for (let i = 1; i < 6; i++) await T('touchMove', [q[0] + i * 16, q[1] - 8]); await T('touchEnd'); await w(80);
    ok('pull the p: a second p', await st('__ing.words.L.length') === 5);
    await w(2600);
    q = await let_(1, true); await T('touchStart', q); await T('touchMove', [q[0] + 40, q[1] + 70]); await T('touchEnd'); await w(300);
    ok('-ing dropped elsewhere comes back', await st(step) === 'ing' && await st('!!__ing.words.tail'));
    q = await let_(1, true); await T('touchStart', q); await T('touchEnd'); await w(100);
    ok('a tap on -ing: done', await st('__ing.S.done[0]') && await st(step) === 'end');
    q = await mid('#next'); await T('touchStart', q); await T('touchEnd'); await T('touchStart', q); await T('touchEnd'); await w(200);
    ok('a double tap on Next: two pages, no zoom', await st('__ing.S.i') === 2 && await st('visualViewport.scale') === 1, await st('__ing.S.i'));
    await T('touchStart', [400, 300, 1], [700, 500, 2]); for (let i = 1; i < 6; i++) await T('touchMove', [400 - i * 20, 300 - i * 15, 1], [700 + i * 20, 500 + i * 15, 2]); await T('touchEnd'); await w(150);
    ok('pinch: no zoom, no drift', await st('visualViewport.scale') === 1 && await st('scrollY') === 0);
    await T('touchStart', [300, 300]); await w(750); await T('touchEnd'); ok('long press: no menu, no selection', await st("String(getSelection())") === '');
  })(),
  (async () => {
    const { T, pen, mid, let_, st, w } = await open(3);
    const wrong = await mid('.box[data-b=e]'), right = await mid('.box[data-b=dbl]');
    await T('touchStart', [...wrong, 1, 40]); await w(40);                     // the palm first
    await pen('mousePressed', 300, 300); for (let i = 1; i < 9; i++) await pen('mouseMoved', 300 + i * 14, 300 + i * 6); await pen('mouseReleased', 412, 348);
    await T('touchEnd'); await w(60);
    ok('palm before the Pencil: the line stays, no answer', await st(lines) === 1 && !await st("document.querySelector('.box.bad')"), await st(lines));
    await pen('mousePressed', 320, 420); await pen('mouseMoved', 380, 430);
    await T('touchStart', [...wrong, 1, 40]); await T('touchEnd'); await pen('mouseMoved', 440, 440); await pen('mouseReleased', 440, 440); await w(40);
    ok('palm while writing', await st(lines) === 2 && !await st("document.querySelector('.box.bad')"));
    await T('touchStart', wrong); await T('touchEnd'); await w(40);
    ok('palm just after the Pencil', !await st("document.querySelector('.box.bad')"));
    await w(650); await T('touchStart', wrong); await T('touchEnd'); await w(40);
    ok('0.6 s later the finger works again', await st("!!document.querySelector('.box.bad')"));
    await w(100); await pen('mousePressed', ...right); await pen('mouseReleased', ...right); await w(80);
    ok('a dab of the Pencil presses the box', await st(step) === 'letters' && await st(lines) === 2, await st(step) + await st(lines));
    // the page is busy for half a second just as the Pencil touches the letter: still a dab, not a dot
    await st("addEventListener('pointerdown', () => { const t = performance.now(); while (performance.now() - t < 500); }, { once: true, capture: true })");
    const q = await let_(2); await Promise.all([pen('mousePressed', ...q), pen('mouseReleased', ...q)]); await w(80);
    ok('a dab of the Pencil on the n doubles it, even on a busy page', await st('__ing.words.L.length') === 4 && await st(lines) === 2);
    await w(700);
    const pb = await mid('#pen'); await T('touchStart', pb); await T('touchEnd'); await w(60);
    const x = await mid('#pic'); await T('touchStart', x); for (let i = 1; i < 8; i++) await T('touchMove', [x[0] + i * 12, x[1] + i * 5]); await T('touchEnd'); await w(60);
    ok('red pen on: the finger writes', await st(lines) === 3);
    await T('touchStart', x); await T('touchMove', [x[0] + 30, x[1]]); await T('touchStart', [...x, 0], [x[0] + 90, x[1] + 60, 1]); await T('touchEnd'); await w(60);
    ok('a second finger cancels the finger line', await st(lines) === 3, await st(lines));
    const e = await mid('#wipe'); await T('touchStart', e); await T('touchEnd'); await w(60);
    ok('Erase clears the page and hides', await st(lines) === 0 && await st("document.querySelector('#wipe').hidden"));
    // Safari reports the Pencil in touch events too: palm + stylus must not cancel the line
    const n = await st(`(() => { const P = (t, id, type, x, y) => document.querySelector('#pic').dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: id, pointerType: type, clientX: x, clientY: y, buttons: 1 }));
      P('pointerdown', 50, 'touch', 600, 600); P('pointerdown', 51, 'pen', 300, 300); for (let i = 0; i < 9; i++) P('pointermove', 51, 'pen', 300 + i * 10, 300); P('pointerdown', 52, 'touch', 640, 610); P('pointercancel', 50, 'touch', 600, 600); P('pointermove', 51, 'pen', 420, 300); P('pointerup', 51, 'pen', 420, 300); P('pointerup', 52, 'touch', 640, 610); return __ing.ink.list.length; })()`);
    ok('palm + Pencil together keep the line', n === 1, n);
  })(),
]);
await b.close();
console.log(bad ? bad + ' problem(s)' : 'all good');
process.exit(bad ? 1 : 0);
