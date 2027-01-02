// node rush.mjs — leaf through everything fast, several times, also in the middle of a throw; no error may come, and what is shown must be right at the end
import { createRequire } from 'module'; const { chromium } = createRequire('/')('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 800, height: 450 } }); let n = 0;
p.on('pageerror', e => { n++; console.log('ERR', e.message); }); p.on('console', m => m.type() === 'error' && console.log(m.text()));
await p.goto(new URL('../Correct_order.html', import.meta.url).href); await p.waitForFunction(() => window.__order);
await p.evaluate(() => { const O = __order; O.S.done = [2, 1, 2, 0]; O.S.row = O.ITEMS.map(t => t.orders[0]); });
for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) {
  await p.evaluate(i => { const O = __order, r = () => { O.go('play', i); if (i === 3) { O.ITEMS[3].orders[0].forEach(k => O.words.tap(O.words.b(k))); O.check(); } if (i === 1 && O.S.run) O.choose(O.ITEMS[1].tense); }; r(); }, i);
  await p.waitForTimeout([80, 500, 1100, 1700][r]); if (i === 2) { await p.evaluate(() => __order.go(['all', 'cover'][Math.random() * 2 | 0])); await p.waitForTimeout(150); }
}
await p.evaluate(() => { __order.S.done = [2, 2, 2, 0]; __order.go('play', 2); }); await p.waitForTimeout(3000);
const e = await p.evaluate(() => { const r = document.querySelector('#toy').getBoundingClientRect(); return [__order.room.k.name, document.querySelector('#say').textContent, r.width >= innerWidth - 1 && r.height >= innerHeight - 1, !__order.words.state, document.querySelector('#card').classList.contains('on')].join(); });
const ok = e === 'drums,Was there anybody to play the drums at the party?,true,true,true'; console.log(ok ? 'ok  ' : 'FAIL', e, 'errors', n); await b.close(); process.exit(n || !ok ? 1 : 0);
