// node touch.mjs  — fingers, palm, two fingers, Pencil and red pen on the built page (Chromium)
import { createRequire } from 'module';
import { fast } from './fast.mjs';
const { chromium } = createRequire('/')('playwright');
const url = new URL('../Correct_order.html', import.meta.url).href;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : x); };
async function open(i = 0) {
  const cx = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true }), p = await cx.newPage(), c = await cx.newCDPSession(p);
  p.on('pageerror', e => { bad++; console.log('ERR', e.message); });
  await p.goto(url); await p.waitForFunction(() => window.__order); await fast(p); await p.evaluate(i => __order.go('play', i), i);
  const T = (type, ...pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id = 0, r = 10]) => ({ x, y, id, radiusX: r, radiusY: r })) });
  const pen = (type, x, y) => c.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'pen' });
  const mid = s => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, s);
  const scr = (x, y) => p.evaluate(([x, y]) => { const s = document.querySelector('#stage').getBoundingClientRect(), k = s.width / 1600; return [s.left + x * k, s.top - y * k]; }, [x, y]);
  const at = async (id, dx = 0) => scr(...await p.evaluate(([id, dx]) => { const b = __order.words.b(id); return [b.t.x + dx * b.w, b.t.y]; }, [id, dx]));
  const st = f => p.evaluate(f), w = ms => p.waitForTimeout(ms), calm = () => p.evaluate(() => still()), tap = async q => { await T('touchStart', q); await w(30); await T('touchEnd'); await w(60); };
  const pull = async (a, c, n = 10) => { await T('touchStart', a); for (let i = 1; i <= n; i++) { await T('touchMove', [a[0] + (c[0] - a[0]) * i / n, a[1] + (c[1] - a[1]) * i / n]); await w(12); } await T('touchEnd'); await w(50); await calm(); };
  await calm(); return { p, T, pen, mid, at, scr, st, w, tap, calm, pull };
}
const row = '__order.S.run.place.join()', lines = '__order.ink.list.length', red = '__order.words.B.some(b => b.look === "bad")', busy = '__order.S.busy';
await Promise.all([
  (async () => {
    const { T, mid, at, scr, st, w, tap, calm, pull } = await open(0), chk = await mid('#check');
    await tap(await at(7)); await calm(); await tap(await at(2)); await calm(); ok('taps put words down one after the other', await st(row) === '7,2', await st(row));
    await pull(await at(3), await at(2, -.45)); ok('the finger pulls a word between two others', await st(row) === '7,3,2', await st(row));
    await pull(await at(3), await at(2, .48)); ok('… and to another place in the row', await st(row) === '7,2,3', await st(row));
    await pull(await at(3), await scr(1200, -300)); ok('pulled out it goes back to its shelf', await st(row) === '7,2' && await st('(b => b.p.x - b.home.x)(__order.words.b(3))') < 3, await st(row));
    let q = await at(2); await T('touchStart', [...q, 0, 45]); await T('touchMove', [q[0] + 5, q[1] + 6, 0, 45]); await T('touchEnd'); await w(50); await calm();
    ok('a broad finger with a small slip is a tap: the word goes back', await st(row) === '7', await st(row));
    q = await at(2); await T('touchStart', [...q, 1]); await T('touchMove', [q[0] - 40, q[1] + 40, 1]); await T('touchStart', [q[0] - 40, q[1] + 40, 1], [q[0] + 100, q[1], 2]); await T('touchEnd'); await w(50); await calm();
    ok('a second finger lets the word go, it finds a place', await st('!__order.words.held && __order.words.B.every(b => !b.held)'));
    await st('__order.go("play", 0)'); await calm(); await tap(await at(0)); await calm();
    await T('touchStart', [...chk, 1], [chk[0] + 90, chk[1] - 200, 2]); await w(50); await T('touchEnd'); await w(50); ok('two fingers on the button do nothing', !await st(busy));
    await tap(chk); await calm(); ok('a tap on the button: the wrong word is red', await st(red)); await tap(await at(0)); await calm(); ok('… and the red goes when it is moved', !await st(red) && await st(row) === '');
    await tap(await scr(...await st('[__order.words.padX, __order.words.padY + 20]'))); ok('a tap on the ball starts it as well', await st(busy)); await calm();
    await T('touchStart', [400, 300, 1], [700, 500, 2]); for (let i = 1; i < 6; i++) await T('touchMove', [400 - i * 20, 300 - i * 15, 1], [700 + i * 20, 500 + i * 15, 2]); await T('touchEnd'); await w(120);
    ok('pinch: no zoom, no drift', await st('visualViewport.scale') === 1 && await st('scrollY') === 0);
    q = await mid('#next'); await T('touchStart', q); await T('touchEnd'); await T('touchStart', q); await T('touchEnd'); await w(300);
    ok('a double tap on Next: two pages, no zoom', await st('__order.S.i') === 2 && await st('visualViewport.scale') === 1, await st('__order.S.i'));
    await T('touchStart', [300, 700]); await w(750); await T('touchEnd'); ok('long press: no menu, no selection', await st('String(getSelection())') === '');
  })(),
  (async () => {
    const { T, pen, mid, at, scr, st, w, tap, calm } = await open(3), chk = await mid('#check'); await tap(await at(0)); await calm();
    await T('touchStart', [...chk, 1, 40]); await w(40);                       // the palm first
    await pen('mousePressed', 300, 560); for (let i = 1; i < 9; i++) await pen('mouseMoved', 300 + i * 14, 560 + i * 3); await pen('mouseReleased', 412, 584);
    await T('touchEnd'); await w(60);
    ok('palm before the Pencil: the line stays, no answer', await st(lines) === 1 && !await st(busy), await st(lines));
    await pen('mousePressed', 320, 600); await pen('mouseMoved', 380, 610);
    await T('touchStart', [...chk, 1, 40]); await T('touchEnd'); await pen('mouseMoved', 440, 620); await pen('mouseReleased', 440, 620); await w(40);
    ok('palm while writing', await st(lines) === 2 && !await st(busy));
    await T('touchStart', chk); await T('touchEnd'); await w(40); ok('palm just after the Pencil', !await st(busy));
    await w(650); await tap(chk); ok('0.6 s later the finger works again', await st(busy)); await calm();
    let q = await at(1); await Promise.all([pen('mousePressed', ...q), pen('mouseReleased', ...q)]); await w(80); await calm();
    ok('a dab of the Pencil moves a word', await st(row) === '0,1' && await st(lines) === 2, await st(row) + ' ' + await st(lines));
    await w(700); await tap(await mid('#pen')); const x = [600, 600]; await T('touchStart', x); for (let i = 1; i < 8; i++) await T('touchMove', [x[0] + i * 12, x[1] + i * 2]); await T('touchEnd'); await w(60);
    ok('red pen on: the finger writes', await st(lines) === 3);
    q = await at(2); await T('touchStart', q); for (let i = 1; i < 8; i++) await T('touchMove', [q[0] + i * 9, q[1] + i * 9]); await T('touchEnd'); await w(60); ok('… also across the words, which stand still', await st(lines) === 4 && await st(row) === '0,1');
    await T('touchStart', x); await T('touchMove', [x[0] + 30, x[1]]); await T('touchStart', [...x, 0], [x[0] + 90, x[1] + 60, 1]); await T('touchEnd'); await w(60); ok('a second finger cancels the finger line', await st(lines) === 4, await st(lines));
    await tap(await mid('#wipe')); ok('Erase clears the page and hides', await st(lines) === 0 && await st("document.querySelector('#wipe').hidden"));
    const n = await st(`(() => { const P = (t, id, type, x, y) => document.querySelector('#pic').dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: id, pointerType: type, clientX: x, clientY: y, buttons: 1 }));
      P('pointerdown', 50, 'touch', 600, 600); P('pointerdown', 51, 'pen', 300, 300); for (let i = 0; i < 9; i++) P('pointermove', 51, 'pen', 300 + i * 10, 300); P('pointerdown', 52, 'touch', 640, 610); P('pointercancel', 50, 'touch', 600, 600); P('pointermove', 51, 'pen', 420, 300); P('pointerup', 51, 'pen', 420, 300); P('pointerup', 52, 'touch', 640, 610); return __order.ink.list.length; })()`);
    ok('palm + Pencil together keep the line', n === 1, n);
  })(),
  (async () => {                                    // What tense is it? and the finished page
    const { p, T, mid, scr, st, w, tap, calm } = await open(3); await st('__order.S.done = [0, 0, 0, 1]; __order.S.row[3] = [2, 3, 5, 4, 0, 1]; __order.go("play", 3)'); await calm();
    const plank = async n => scr(...await p.evaluate(n => { const k = __order.words.planks[n]; return [k.x, k.y]; }, n)); ok('a sentence already in order comes back with its planks', await st('__order.words.planks.length') === 4);
    await tap(await at2(st, scr)); ok('the words stand fast now', await st(row) === '2,3,5,4,0,1');
    await tap(await plank(3)); await calm(); ok('a wrong tense is red', await st('__order.words.planks[3].look') === 'bad' && await st('__order.S.done[3]') === 1);
    await tap(await plank(1)); await st('until("S.big")'); await p.waitForFunction(() => document.querySelector('#card.on'), null, { timeout: 40000 }); ok('the right one opens the room and the card', await st('__order.S.done[3]') === 2); await p.waitForFunction(() => !document.querySelector('#card').getAnimations().length, null, { timeout: 20000 });
    await tap(await mid('#pwhy')); ok('Why so on request', await st('document.querySelectorAll("#sub p").length') === 2); await tap(await mid('#pwhy')); ok('… and away again', await st('document.querySelector("#sub").hidden'));
    await st('__order.room.put("loud", "still")'); await tap([500, 250]); ok('a tap on the picture plays it again', await st('__order.room.how') === 'run', await st('__order.room.how'));
  })(),
]);
async function at2(st, scr) { return scr(...await st('(b => [b.t.x, b.t.y])(__order.words.b(0))')); }
await b.close();
console.log(bad ? bad + ' problem(s)' : 'all good');
process.exit(bad ? 1 : 0);
