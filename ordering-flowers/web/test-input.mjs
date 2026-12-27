// node web/test-input.mjs   - input rules on the built page (run web/build.mjs first), plus the quality ladder in plain node.
// Real CDP touch / pen events; CDP pens send no touch events, so the Safari case (Pencil also in TouchEvents,
// touchType 'stylus') is played with synthetic PointerEvent + TouchEvent pairs.
import { openPage, args } from './tools/browser.mjs'; import { createQuality, LEVELS } from './src/quality.js';
let failed = 0; const is = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `\n       got ${JSON.stringify(got)}\n      want ${JSON.stringify(want)}`}`); if (!ok) failed++; };

const { page, browser, context, errors } = await openPage(args().html ?? '/home/user/of-work/build/rose_test.html', { width: 1180, height: 820, touch: true });
await page.evaluate(() => window.__test.ready); await page.addStyleTag({ content: '.veil{display:none!important}' });
const cdp = await context.newCDPSession(page), wait = ms => page.waitForTimeout(ms);
const pt = (id, x, y, r = 5) => ({ id, x, y, radiusX: r, radiusY: r, force: .5 });
const touch = (type, ...p) => cdp.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints: p });
const pen = (type, x, y, force = .5) => cdp.send('Input.dispatchMouseEvent', { type: 'mouse' + type, x, y, pointerType: 'pen', button: type === 'Moved' && !force ? 'none' : 'left', buttons: type === 'Released' || !force ? 0 : 1, clickCount: 1, force });

// part 1: the page itself
const rosePoint = await page.evaluate(() => { const T = window.__test; T.setView('portrait'); T.renderNow(); const b = T.rose.object3d.position.clone(); b.y += .02; b.project(T.stage.camera); return [(b.x + 1) / 2 * innerWidth, (1 - b.y) / 2 * innerHeight]; });
const state = () => page.evaluate(() => window.__test.state()), centre = s => page.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, s);
await touch('Start', pt(1, ...rosePoint)); is('nothing happens before the finger lifts', (await state()).qTo, 0); await touch('End'); await wait(50); is('tap on the rose opens it', (await state()).qTo, 1);
await touch('Start', pt(1, 60, 60)); await touch('End'); await wait(50); is('tap beside the rose does nothing', (await state()).qTo, 1);
const b1 = await centre('.round:nth-child(1)'), b2 = await centre('.round:nth-child(2)');
await touch('Start', pt(1, ...b1)); await touch('End'); await wait(50); is('button: macro, one step only (no second click)', (await state()).view, 'macro'); await wait(500); is('... and no late click', (await state()).view, 'macro');
await touch('Start', pt(1, ...b1)); await touch('Move', pt(1, b1[0], b1[1] - 200)); await touch('End'); await wait(50); is('sliding off a button cancels it', (await state()).view, 'macro');
await pen('Pressed', ...b2); await pen('Released', ...b2); await wait(50); is('the Pencil presses buttons', (await state()).qTo, 0);
await wait(700); await page.focus('.round:nth-child(1)'); await page.keyboard.press('Enter'); await wait(50); is('keyboard presses buttons', (await state()).view, 'portrait');
await page.mouse.click(...b1); await wait(50); is('mouse: exactly one press', (await state()).view, 'macro');
await touch('Start', pt(1, 300, 300)); await touch('Move', pt(1, 330, 300)); await touch('Move', pt(1, 400, 302)); await touch('End'); is('drag turns the flower', (await state()).yaw > .1, true);

// part 2: the rules, with recorded calls
await page.evaluate(() => { const L = window.__log = []; window.__test.input.set({ onTap: (x, y) => L.push('tap'), onDrag: (dx, dy, p) => { if (p !== 'move' || L.at(-1) !== 'drag move') L.push('drag ' + p); }, onPen: (p, x, y, f) => { if (p !== 'move' || L.at(-1) !== 'pen move') L.push('pen ' + p); } }); window.__test.input.penWrites = true; });
const log = async () => { await wait(90); return page.evaluate(() => window.__log.splice(0)); }, calm = () => wait(600);
await touch('Start', pt(1, 300, 300)); await touch('End'); is('one finger', await log(), ['tap']);
await touch('Start', pt(1, 300, 300, 60)); await touch('End'); is('a big contact is still a tap', await log(), ['tap']);
await touch('Start', pt(1, 300, 300)); await wait(900); await touch('End'); is('long press is a tap, no menu', await log(), ['tap']);
await touch('Start', pt(1, 300, 300)); await touch('Move', pt(1, 306, 304)); await touch('End'); is('small tremble is a tap', await log(), ['tap']);
await touch('Start', pt(1, 300, 300)); await touch('Move', pt(1, 360, 300)); await touch('Move', pt(1, 420, 300)); await touch('End'); is('drag', await log(), ['drag start', 'drag move', 'drag end']);
await touch('Start', pt(1, 300, 300)); await touch('Start', pt(1, 300, 300), pt(2, 500, 300)); await touch('End', pt(1, 300, 300)); await touch('End'); is('two fingers: nothing', await log(), []);
await touch('Start', pt(1, 300, 300)); await touch('Start', pt(1, 300, 300), pt(2, 500, 300)); await touch('End', pt(1, 300, 300)); await touch('Move', pt(1, 400, 300)); await touch('End'); is('the finger that stays does nothing either', await log(), []);
await touch('Start', pt(1, 300, 300)); await touch('Move', pt(1, 380, 300)); await touch('Start', pt(1, 380, 300), pt(2, 500, 300)); await touch('Move', pt(1, 440, 300), pt(2, 700, 300)); await touch('End'); is('second finger cancels a drag', await log(), ['drag start', 'drag cancel']);
await touch('Start', pt(1, 300, 300), pt(2, 500, 300)); for (let i = 1; i < 6; i++) await touch('Move', pt(1, 300 - i * 20, 300), pt(2, 500 + i * 20, 300)); await touch('End'); is('pinch does not zoom', [await page.evaluate(() => visualViewport.scale), await log()], [1, []]);
for (let i = 0; i < 2; i++) { await touch('Start', pt(1, 300, 300)); await touch('End'); await wait(40); } is('double tap = two taps, no zoom', [await page.evaluate(() => visualViewport.scale), await log()], [1, ['tap', 'tap']]);
await touch('Start', pt(1, 300, 600)); for (let i = 1; i < 8; i++) await touch('Move', pt(1, 300, 600 - i * 50)); await touch('End'); await log(); is('the page does not scroll', await page.evaluate(() => [scrollY, visualViewport.offsetTop]), [0, 0]);
await touch('Start', pt(1, 300, 300)); await touch('Cancel'); is('a touch cancelled by the system', await log(), []);
await touch('Start', pt(1, 300, 300)); await touch('End'); is('works again afterwards', await log(), ['tap']);

await pen('Pressed', 300, 300); await pen('Moved', 340, 320); await pen('Moved', 380, 340); await pen('Released', 380, 340); is('Pencil stroke', await log(), ['pen down', 'pen move', 'pen up']);
await touch('Start', pt(1, 500, 500)); await touch('End'); is('finger just after the Pencil: nothing', await log(), []); await calm();
await touch('Start', pt(1, 500, 500)); await touch('End'); is('finger 0.6 s after the Pencil: tap', await log(), ['tap']);
await touch('Start', pt(1, 500, 500, 40)); await pen('Pressed', 300, 300); await pen('Moved', 340, 320); await touch('End'); await pen('Moved', 380, 340); await pen('Released', 380, 340); is('palm first, then the Pencil: only the stroke', await log(), ['pen down', 'pen move', 'pen up']); await calm();
await pen('Pressed', 300, 300); await touch('Start', pt(1, 500, 500, 40), pt(2, 560, 520, 40)); await pen('Moved', 340, 320); await touch('Move', pt(1, 505, 500, 40), pt(2, 565, 520, 40)); await touch('End'); await pen('Released', 340, 320); is('palm of two contacts during a stroke does not break it', await log(), ['pen down', 'pen move', 'pen up']); await calm();
await touch('Start', pt(1, 300, 300)); await touch('Move', pt(1, 380, 300)); await pen('Pressed', 600, 300); await touch('Move', pt(1, 480, 300)); await pen('Released', 600, 300); await touch('End'); is('a landing Pencil cancels a finger drag', await log(), ['drag start', 'drag cancel', 'pen down', 'pen up']); await calm();
await pen('Moved', 300, 300, 0); await touch('Start', pt(1, 500, 500)); await touch('End'); is('hovering Pencil blocks the finger', await log(), []); await calm();

// Safari: every contact comes as pointer event AND touch event, the Pencil with touchType 'stylus'
await page.evaluate(() => {
  const el = document.getElementById('view'), down = new Map();
  window.__safari = (type, id, kind, x, y) => {
    const P = { down: 'pointerdown', move: 'pointermove', up: 'pointerup' }[type], T = { down: 'touchstart', move: 'touchmove', up: 'touchend' }[type];
    el.dispatchEvent(new PointerEvent(P, { bubbles: true, cancelable: true, pointerId: 100 + id, pointerType: kind, clientX: x, clientY: y, pressure: type === 'up' ? 0 : .5, button: type === 'move' ? -1 : 0, buttons: type === 'up' ? 0 : 1, isPrimary: true }));
    const t = new Touch({ identifier: id, target: el, clientX: x, clientY: y }); Object.defineProperty(t, 'touchType', { value: kind === 'pen' ? 'stylus' : 'direct' });
    if (type === 'up') down.delete(id); else down.set(id, t); const all = [...down.values()];
    const e = new TouchEvent(T, { bubbles: true, cancelable: true, touches: all, targetTouches: all, changedTouches: [t] }); el.dispatchEvent(e); return e.defaultPrevented;
  };
});
const s = (...a) => page.evaluate(a => window.__safari(...a), a);
await s('down', 1, 'pen', 300, 300); await s('move', 1, 'pen', 330, 300); await s('down', 2, 'touch', 600, 600); await s('move', 1, 'pen', 360, 300); await s('move', 2, 'touch', 602, 600); await s('move', 1, 'pen', 390, 300); await s('up', 1, 'pen', 390, 300); await s('up', 2, 'touch', 602, 600); is('Safari: palm lands during a stroke', await log(), ['pen down', 'pen move', 'pen up']); await calm();
await s('down', 2, 'touch', 600, 600); await s('down', 1, 'pen', 300, 300); await s('move', 1, 'pen', 330, 300); await s('up', 2, 'touch', 600, 600); await s('move', 1, 'pen', 360, 300); await s('up', 1, 'pen', 360, 300); is('Safari: palm rests first, lifts during the stroke', await log(), ['pen down', 'pen move', 'pen up']); await calm();
await s('down', 1, 'pen', 300, 300); await s('down', 2, 'touch', 600, 600); await s('down', 3, 'touch', 640, 620); await s('move', 1, 'pen', 330, 300); await s('up', 3, 'touch', 640, 620); await s('up', 2, 'touch', 600, 600); await wait(100); await s('move', 1, 'pen', 360, 300); await s('up', 1, 'pen', 360, 300); is('Safari: two palm contacts come and go', await log(), ['pen down', 'pen move', 'pen up']); await calm();
await s('down', 4, 'touch', 300, 300); const prevented = await s('up', 4, 'touch', 300, 300); is('Safari: a finger alone taps, touchend is blocked for the browser', [await log(), prevented], [['tap'], true]);
await page.evaluate(() => { const el = document.getElementById('view'); el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 150, pointerType: 'touch', clientX: 10, clientY: 10 })); el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [] })); }); await wait(120);
await s('down', 5, 'touch', 300, 300); await s('up', 5, 'touch', 300, 300); is('a finger whose "up" was lost does not block the next tap', await log(), ['tap']);
is('menus, selection, gestures are blocked', await page.evaluate(() => ['contextmenu', 'selectstart', 'dblclick', 'gesturestart', 'dragstart'].map(t => { const e = new Event(t, { bubbles: true, cancelable: true }); document.getElementById('view').dispatchEvent(e); return e.defaultPrevented; })), [true, true, true, true, true]);
is('no console errors', errors, []); await browser.close();

// part 3: quality ladder
const run = (q, ms, n) => { for (let i = 0; i < n; i++) q.sample(typeof ms === 'function' ? ms(q.level) : ms); return q.level; };
let q = createQuality(() => {}); is('60 fps stays at full quality', run(q, 16.7, 2000), 0);
q = createQuality(() => {}); is('slow blur: goes down to "no blur" and stays there', [run(q, l => l < 2 ? 38 : 16.7, 300), run(q, l => l < 2 ? 38 : 16.7, 200)], [2, 2]);
let changes = 0; q = createQuality(() => changes++); run(q, l => l < 2 ? 38 : 16.7, 20000); is('tries again ever more seldom (5.5 minutes)', [q.level, changes < 14], [2, true]); console.log(`     ${changes} changes`);
q = createQuality(() => {}); run(q, l => l < 1 ? 38 : 16.7, 100); is('recovers when the load is gone', run(q, 16.7, 1000), 0);
q = createQuality(() => {}); is('30 Hz display (low-power mode), not measured before: found out, back to full', run(q, 33.3, 400), 0);
q = createQuality(() => {}); q.baseline(33.3); let low = 0; for (let i = 0; i < 400; i++) { q.sample(33.3); low = Math.max(low, q.level); } is('30 Hz display, measured: never goes down', low, 0);
q = createQuality(() => {}); is('single hitches are ignored', run(q, (n => () => ++n % 10 ? 16.7 : 90)(0), 1000), 0);
process.exitCode = failed ? 1 : 0; console.log(failed ? `${failed} FAILED` : 'all passed');
