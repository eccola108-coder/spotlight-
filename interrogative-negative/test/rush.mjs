// node rush.mjs — leaf through everything fast, several times; no error may come, and what is shown must be right at the end
import { createRequire } from 'module'; const { chromium } = createRequire('/')('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1024, height: 576 } }); let n = 0;
p.on('pageerror', e => { n++; console.log('ERR', e.message); }); p.on('console', m => m.type() === 'error' && console.log(m.text()));
await p.goto(new URL('../Interrogative_and_negative.html', import.meta.url).href); await p.waitForFunction(() => window.__forms);
await p.evaluate(() => { __forms.S.done = [3, 1, 2, 0, 3]; });
for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) for (const f of [0, 1]) { await p.evaluate(([i, f]) => __forms.go('play', i, f), [i, f]); await p.waitForTimeout([120, 900, 1900][r]); if (i === 2 && f) { await p.evaluate(() => __forms.go(['all', 'cover'][Math.random() * 2 | 0])); await p.waitForTimeout(200); } }
await p.waitForTimeout(2500); console.log(await p.evaluate(() => { const t = __forms.toy; return [t.cur?.name, t.shut.b, t.ghost?.c.name].join(); }), 'errors', n); await b.close(); process.exit(n ? 1 : 0);
