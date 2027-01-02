// node touch.mjs [0|1|2|3]  — fingers, palm, two fingers, Pencil and red pen on the built page (Chromium)
import { createRequire } from 'module';
import { fast, places } from './fast.mjs';
const { chromium } = createRequire('/')('playwright');
const url = new URL('../Find_the_mistakes.html', import.meta.url).href;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : x); };
async function open(i = 0) {
  const cx = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true }), p = await cx.newPage(), c = await cx.newCDPSession(p), at = places(p);
  p.on('pageerror', e => { bad++; console.log('ERR', e.message); });
  await p.goto(url); await p.waitForFunction(() => window.__mend); await fast(p); await p.evaluate(i => __mend.go('play', i), i);
  const T = (type, ...pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id = 0, r = 10]) => ({ x, y, id, radiusX: r, radiusY: r })) });
  const pen = (type, x, y) => c.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'pen' });
  const mid = s => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, s);
  const st = f => p.evaluate(f), w = ms => p.waitForTimeout(ms), calm = () => st('still()'), tap = async q => { await T('touchStart', q); await w(30); await T('touchEnd'); await w(60); };
  const pull = async (a, c, n = 10, up = true) => { await T('touchStart', a); for (let i = 1; i <= n; i++) { await T('touchMove', [a[0] + (c[0] - a[0]) * i / n, a[1] + (c[1] - a[1]) * i / n]); await w(12); } if (up) { await T('touchEnd'); await w(50); } };
  await calm(); return { p, T, pen, mid, at, st, w, tap, calm, pull };
}
const red = '__mend.words.B.filter(b => b.look === "bad").map(b => b.id).join()', job = '__mend.S.run.job', lines = '__mend.ink.list.length', busy = '(__mend.S.busy || __mend.words.busy)', only = process.argv[2];
await Promise.all([
  async () => {
    const { T, mid, at, st, w, tap, calm, pull } = await open(3); let q = await at.word(1);
    await T('touchStart', [...q, 0, 45]); await T('touchMove', [q[0] + 5, q[1] + 6, 0, 45]); await T('touchEnd'); await w(50); await calm(); ok('a broad finger with a small slip is a tap: a right word turns red', await st(red) === '1', await st(red));
    await tap(await at.word(4)); await calm(); ok('the next one: the old red goes', await st(red) === '4', await st(red));
    await tap(await at.word(6)); await st('until("w.B.some(b => b.look === \\"bad\\")")'); await tap(await at.word(7)); await calm(); ok('a word is taken at once, also while the glass still lies over it', await st(red) === '7', await st(red));
    const r0 = await st('[__mend.words.L_.p.x, __mend.words.L_.p.y]'); await pull(await at.grip(), (q = await at.grip(), [q[0] - 60, q[1] + 10])); await calm(); ok('the glass let go on the wall hangs itself up again', await st(`Math.hypot(__mend.words.L_.p.x - ${r0[0]}, __mend.words.L_.p.y - ${r0[1]}) < 3`) && await st(job) === null);
    const g = await at.glass(); await pull(g, await at.word(2), 10, false); await st('until("Math.abs(w.L_.p.x - w.L_.t.x) < 3")'); ok('the glass follows the finger and lights the word under it', await st('__mend.words.near?.id ?? null') !== null, await st('__mend.words.near?.id ?? null'));
    await T('touchStart', [500, 500, 0], [700, 300, 5]); await T('touchEnd'); await w(60); await calm(); ok('a second finger lets the glass go, nothing is answered', await st('!__mend.words.held && __mend.S.run.job === null && !__mend.S.busy') && await st('__mend.words.L_.mode') === 'rest');
    await T('touchStart', [400, 300, 1], [700, 500, 2]); for (let i = 1; i < 6; i++) await T('touchMove', [400 - i * 20, 300 - i * 15, 1], [700 + i * 20, 500 + i * 15, 2]); await T('touchEnd'); await w(120); ok('pinch: no zoom, no drift', await st('visualViewport.scale') === 1 && await st('scrollY') === 0);
    q = await mid('#back'); await T('touchStart', q); await T('touchEnd'); await T('touchStart', q); await T('touchEnd'); await w(300); ok('a double tap on Back: two pages, no zoom', await st('__mend.S.i') === 1 && await st('visualViewport.scale') === 1, await st('__mend.S.i'));
    await T('touchStart', [300, 700]); await w(750); await T('touchEnd'); ok('long press: no menu, no selection', await st('String(getSelection())') === '');
  },
  async () => {                                       // the reel and the mallet
    const { T, mid, at, st, w, tap, calm, pull } = await open(3);
    await tap(await at.word(17)); ok('a tap on a mistake', await st(busy)); await calm(); ok('… opens the shop', await st(job) === 1); const v = () => st('__mend.words.value');
    await tap(await at.button(-1)); await calm(); ok('a tap on the lower button turns the reel', await v() === 1, await v()); await tap(await at.button(1)); await calm(); ok('the upper one turns it back', await v() === 0, await v());
    await pull(await at.reel(0), await at.reel(1.05)); await calm(); ok('the finger turns the reel', await v() === 1, await v()); await tap(await at.reel(0)); await calm(); ok('a tap on the reel: the next form', await v() === 2, await v());
    const chk = await mid('#check'); await T('touchStart', [...chk, 1], [chk[0] + 90, chk[1] - 200, 2]); await w(50); await T('touchEnd'); await w(50); ok('two fingers on the button do nothing', !await st(busy));
    await tap(chk); await calm(); ok('a wrong form is red', await st('__mend.words.unit.look') === 'bad'); await tap(await at.button(-1)); await calm(); ok('… until the reel turns', await st('__mend.words.unit.look') === 'wood'); await tap(await at.mallet()); ok('a tap on the mallet knocks', await st(busy)); await st('until("S.run.fixed[1] && !S.busy && !w.busy")'); ok('the right form stays', await st('__mend.words.b(17).text') === 'herself.' && await st(job) === null);
    await tap(await at.word(17)); await w(60); ok('a corrected word is left in peace', !await st(busy) && await st(red) === '');
  },
  async () => {
    const { T, pen, mid, at, st, w, tap, calm } = await open(4); let q = await at.word(4); const k = '__mend.words.B.length';
    await T('touchStart', [...q, 1, 40]); await w(40);                         // the palm first
    await pen('mousePressed', 300, 560); for (let i = 1; i < 9; i++) await pen('mouseMoved', 300 + i * 14, 560 + i * 3); await pen('mouseReleased', 412, 584); await T('touchEnd'); await w(60);
    ok('palm before the Pencil: the line stays, no answer', await st(lines) === 1 && !await st(busy) && await st(red) === '', await st(lines));
    await pen('mousePressed', 320, 600); await pen('mouseMoved', 380, 610); await T('touchStart', [...q, 1, 40]); await T('touchEnd'); await pen('mouseMoved', 440, 620); await pen('mouseReleased', 440, 620); await w(40); ok('palm while writing', await st(lines) === 2 && !await st(busy));
    await T('touchStart', q); await T('touchEnd'); await w(40); ok('palm just after the Pencil', !await st(busy)); await w(650); await tap(q); ok('0.6 s later the finger works again', await st(busy)); await calm();
    q = await at.word(3); await Promise.all([pen('mousePressed', ...q), pen('mouseReleased', ...q)]); await w(80); await calm(); ok('a dab of the Pencil points at a word', await st(job) === 0 && await st(lines) === 2, await st(job) + ' ' + await st(lines));
    await w(700); await tap(await mid('#pen')); const x = [600, 600]; await T('touchStart', x); for (let i = 1; i < 8; i++) await T('touchMove', [x[0] + i * 12, x[1] + i * 2]); await T('touchEnd'); await w(60); ok('red pen on: the finger writes', await st(lines) === 3);
    q = await at.reel(0); const v = await st('__mend.words.value'); await T('touchStart', q); for (let i = 1; i < 8; i++) await T('touchMove', [q[0] + i * 9, q[1] + i * 9]); await T('touchEnd'); await w(60); ok('… also across the reel, which stands still', await st(lines) === 4 && await st('__mend.words.value') === v);
    await T('touchStart', x); await T('touchMove', [x[0] + 30, x[1]]); await T('touchStart', [...x, 0], [x[0] + 90, x[1] + 60, 1]); await T('touchEnd'); await w(60); ok('a second finger cancels the finger line', await st(lines) === 4, await st(lines));
    await tap(await mid('#wipe')); ok('Erase clears the page and hides', await st(lines) === 0 && await st("document.querySelector('#wipe').hidden"));
    const n = await st(`(() => { const P = (t, id, type, x, y) => document.querySelector('#pic').dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: id, pointerType: type, clientX: x, clientY: y, buttons: 1 }));
      P('pointerdown', 50, 'touch', 600, 600); P('pointerdown', 51, 'pen', 300, 300); for (let i = 0; i < 9; i++) P('pointermove', 51, 'pen', 300 + i * 10, 300); P('pointerdown', 52, 'touch', 640, 610); P('pointercancel', 50, 'touch', 600, 600); P('pointermove', 51, 'pen', 420, 300); P('pointerup', 51, 'pen', 420, 300); P('pointerup', 52, 'touch', 640, 610); return __mend.ink.list.length; })()`); ok('palm + Pencil together keep the line', n === 1, n);
  },
  async () => {                                       // the word too many, and the finished page
    const { p, T, mid, at, st, w, tap, calm, pull } = await open(1); await tap(await at.word(4)); await calm(); ok('both words stand on the shelf', await st(job) === 0 && await st('[4, 5].every(k => __mend.words.b(k).up)'));
    let q = await at.word(4); await pull(q, [q[0] + 30, q[1] + 10]); await calm(); ok('pulled only a little it goes back to its place', await st('!!__mend.words.b(4) && Math.abs(__mend.words.b(4).p.x - __mend.words.b(4).home.x) < 3') && await st(job) === 0);
    await pull(await at.word(5), await at.bin()); await calm(); ok('the wrong word comes back red', await st(red) === '5' && await st('Math.abs(__mend.words.b(5).p.x - __mend.words.b(5).home.x) < 3'), await st(red));
    await pull(await at.word(4), await at.bin()); await st('until("S.big")'); await p.waitForFunction(() => document.querySelector('#card.on'), null, { timeout: 40000 }); ok('the extra word in the bin: the picture and the card', await p.textContent('#say') === 'My little cousin still believes in Father Christmas.'); await p.waitForFunction(() => !document.querySelector('#card').getAnimations().length, null, { timeout: 20000 });
    await tap(await mid('#pwhy')); ok('Why so on request', await st('document.querySelectorAll("#sub p").length') === 2); await tap(await mid('#pwhy')); ok('… and away again', await st('document.querySelector("#sub").hidden'));
    await st('__mend.room.put("santa", "still")'); await tap([500, 250]); ok('a tap on the picture plays it again', await st('__mend.room.how') === 'run', await st('__mend.room.how'));
  },
].map((f, i) => only === undefined || +only === i ? f() : 0));
await b.close();
console.log(bad ? bad + ' problem(s)' : 'all good');
process.exit(bad ? 1 : 0);
