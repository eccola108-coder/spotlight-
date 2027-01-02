// node rush.mjs — leaf through everything fast, several times, also in the middle of a repair; no error may come, and what is shown must be right at the end
import { createRequire } from 'module'; const { chromium } = createRequire('/')('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 800, height: 450 } }); let n = 0;
p.on('pageerror', e => { n++; console.log('ERR', e.message); }); p.on('console', m => m.type() === 'error' && (n++, console.log(m.text())));
await p.goto(new URL('../Find_the_mistakes.html', import.meta.url).href); await p.waitForFunction(() => window.__mend); await p.evaluate(() => { __mend.S.st[2].fixed = [true]; });
for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) {
  await p.evaluate(i => { const O = __mend; O.go('play', i); if (i !== 2) O.pick([2, 4, 0, 17, 3][i]); }, i); await p.waitForTimeout([60, 400, 900, 1500][r]);
  await p.evaluate(([i, r]) => { const O = __mend; if (r > 1 && i === 1) O.toss(4); else if (r > 1 && O.S.run?.job != null) { O.words.spin(1); O.check(); } }, [i, r]); await p.waitForTimeout([20, 150, 300, 500][r]);
  if (r === 1 && i === 3) { await p.setViewportSize({ width: 800, height: 600 }); await p.waitForTimeout(150); } if (i === 2) { await p.evaluate(() => __mend.go(['all', 'cover'][Math.random() * 2 | 0])); await p.waitForTimeout(150); }
}
await p.evaluate(() => { __mend.S.st[3] = { fixed: [true, true], cut: [] }; __mend.go('play', 3); }); await p.waitForTimeout(3000);
const e = await p.evaluate(() => { const r = document.querySelector('#toy').getBoundingClientRect(); return [__mend.room.k.name, document.querySelector('#say').textContent, r.width >= innerWidth - 1 && r.height >= innerHeight - 1, !__mend.words.state, document.querySelector('#card').classList.contains('on')].join('|'); });
const ok = e === 'mum|There wasn’t anybody to help mum to decorate the room before my birthday, so she did it herself.|true|true|true'; console.log(ok ? 'ok  ' : 'FAIL', e, 'errors', n); await b.close(); process.exit(n || !ok ? 1 : 0);
