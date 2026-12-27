// Screenshot of the built page.
//   node web/shot.mjs --out a.png [--view portrait|macro] [--bloom 0..1] [--yaw rad] [--dpr 1|2] [--size 1366x1024]
//                     [--quality 0..4] [--html file-or-url] [--no-ui]
// Prints statistics; exits with code 1 on any console error, WebGL warning or outside request.
import { openPage, args } from './tools/browser.mjs';
const a = args(), [width, height] = (a.size ?? '1366x1024').split('x').map(Number);
const { page, browser, check } = await openPage(a.html ?? '/home/user/of-work/build/rose_test.html', { width, height, dpr: +(a.dpr ?? 1), query: `test&quality=${a.quality ?? 0}` });
try {
  const ok = await page.evaluate(() => window.__test.ready.catch(e => String(e.stack))); await check(); if (ok !== true) throw new Error('not ready: ' + ok);
  const t = await page.evaluate(({ view, bloom, yaw }) => { const T = window.__test; T.setView(view); T.setBloom(bloom); T.setYaw(yaw); const t0 = performance.now(); T.renderNow(); return performance.now() - t0; }, { view: a.view ?? 'portrait', bloom: +(a.bloom ?? 1), yaw: +(a.yaw ?? 0) });
  await page.addStyleTag({ content: `.veil{display:none!important}${a['no-ui'] ? '.bar{display:none!important}' : ''}` });
  await page.waitForTimeout(700);
  await page.screenshot({ path: a.out ?? '/home/user/of-work/renders/viewer/shot.png' });
  console.log(JSON.stringify({ ...await page.evaluate(() => window.__test.stats()), renderCallMs: Math.round(t) })); await check();
} catch (e) { console.error(e.message); process.exitCode = 1; }
await browser.close();
