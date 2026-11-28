/* QA for a motion deck: screenshots every slide, a contact sheet, console errors, layout warnings, optional frame times
   and mid-transition frames. Needs Playwright with Chromium (preinstalled in Claude cloud sessions).

   usage: node check_deck.js <deck-dir | file.html> [--out qa] [--slides 1,3,5] [--wait 5500] [--fps] [--transitions]
                             [--width 1600 --height 900]
   Look at qa/contact.png first, then the single slides that need a closer look. Fix every error and every warning
   you agree with, then run again. Warnings:
     · chrome-zone   text below y≈985 (the progress bar sits there) or above y≈90 (top bar)
     · off-stage     text outside the 1920×1080 stage
     · overlap       two separate text blocks intersect, or a mascot sits on top of text */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const flag = k => args.includes(k);
const positional = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--') && !['--fps', '--transitions'].includes(args[i - 1])));
let target = path.resolve(positional[0] || '.');
if (fs.statSync(target).isDirectory()) target = path.join(target, 'index.html');
const OUT = path.resolve(path.dirname(target), opt('--out', 'qa'));
fs.mkdirSync(OUT, { recursive: true });
const W = +opt('--width', 1600), H = +opt('--height', 900), WAIT = +opt('--wait', 5500);
const only = opt('--slides') ? opt('--slides').split(',').map(Number) : null;

const layoutProbe = () => {
  const slide = Deck.slides[Deck.index], stage = document.getElementById('stage').getBoundingClientRect(), k = Deck.scale;
  const toStage = r => ({ x: (r.left - stage.left) / k, y: (r.top - stage.top) / k, w: r.width / k, h: r.height / k });
  const visible = el => { const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05; };
  const texts = [...slide.querySelectorAll('h1,h2,h3,h4,p,li,button,.word,.chip,.stat__num,.stat__label,.callout,.quiz__opt,.tile')]
    .filter(el => visible(el) && el.textContent.trim() && !el.closest('.loader') && !el.closest('[aria-hidden="true"]'));
  const leaf = texts.filter(el => !texts.some(o => o !== el && el.contains(o)));
  const warns = [];
  const name = el => (el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : '')) + ' "' + el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40) + '"';
  const R = leaf.map(el => ({ el, r: toStage(el.getBoundingClientRect()) }));
  R.forEach(({ el, r }) => {
    if (r.w < 2) return;
    if (r.y + r.h > 985 || r.y < 88) warns.push(`chrome-zone: ${name(el)} spans y ${r.y.toFixed(0)}–${(r.y + r.h).toFixed(0)}`);
    if (r.x < 0 || r.x + r.w > 1920 || r.y < 0 || r.y + r.h > 1080) warns.push(`off-stage: ${name(el)}`);
  });
  const inter = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
    const a = R[i], b = R[j]; if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const ov = inter(a.r, b.r), small = Math.min(a.r.w * a.r.h, b.r.w * b.r.h);
    if (small > 0 && ov / small > 0.12) warns.push(`overlap: ${name(a.el)} ↔ ${name(b.el)}`);
  }
  [...slide.querySelectorAll('[data-mascot]')].filter(visible).forEach(m => {
    const r = toStage(m.getBoundingClientRect()), core = { x: r.x + r.w * 0.2, y: r.y + r.h * 0.12, w: r.w * 0.6, h: r.h * 0.7 };
    R.forEach(({ el, r: t }) => { if (m.contains(el)) return; if (inter(core, t) / Math.max(1, t.w * t.h) > 0.15) warns.push(`overlap: mascot ${name(m)} covers ${name(el)}`); });
  });
  return warns;
};

const frameTimes = p => p.evaluate(() => new Promise(res => { const ts = []; let last = performance.now(); const f = now => { ts.push(now - last); last = now; if (ts.length < 90) requestAnimationFrame(f); else res(ts.slice(5)); }; requestAnimationFrame(f); }));

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('requestfailed', r => { if (!/fonts\.(googleapis|gstatic)/.test(r.url())) errors.push('request failed: ' + r.url()); });
  await page.goto('file://' + target);
  await page.waitForTimeout(4200);
  const n = await page.evaluate(() => Deck.slides.length);
  const report = { file: target, slides: [], errors };
  const shots = [];
  for (let i = 0; i < n; i++) {
    if (only && !only.includes(i + 1)) continue;
    if (i > 0 || only) {
      await page.evaluate(i => { Deck.go(i); }, i);
      if (flag('--transitions') && i > 0) {
        for (const t of [250, 600]) { await page.waitForTimeout(t === 250 ? 250 : 350); await page.screenshot({ path: path.join(OUT, `transition-${String(i + 1).padStart(2, '0')}-${t}.png`) }); }
      }
      await page.waitForTimeout(WAIT);
    }
    const id = await page.evaluate(() => Deck.slides[Deck.index].id);
    const file = path.join(OUT, `slide-${String(i + 1).padStart(2, '0')}.png`);
    await page.screenshot({ path: file });
    shots.push(file);
    const warnings = await page.evaluate(layoutProbe);
    const row = { n: i + 1, id, warnings };
    if (flag('--fps')) { const ts = (await frameTimes(page)).sort((a, b) => a - b); row.avgFrameMs = +(ts.reduce((a, b) => a + b, 0) / ts.length).toFixed(1); row.p95FrameMs = +ts[Math.floor(ts.length * 0.95)].toFixed(1); }
    report.slides.push(row);
  }
  /* contact sheet */
  const cols = 3, tw = 560, th = Math.round(tw * H / W);
  const sheet = `<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(${cols},${tw}px);gap:6px;padding:6px;font:700 13px system-ui;color:#eee">${shots.map((s, k) => `<figure style="margin:0"><img src="file://${s}" style="width:${tw}px;height:${th}px;display:block"><figcaption style="padding:3px 4px">${path.basename(s)} · ${report.slides[k].id}${report.slides[k].warnings.length ? ' · ⚠ ' + report.slides[k].warnings.length : ''}</figcaption></figure>`).join('')}</body>`;
  await page.setViewportSize({ width: cols * (tw + 6) + 6, height: 400 });
  await page.setContent(sheet);
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, 'contact.png'), fullPage: true });
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
  console.log(`slides: ${report.slides.length} · errors: ${errors.length} · screenshots in ${path.relative(process.cwd(), OUT)}/`);
  errors.forEach(e => console.log('  ✖', e));
  report.slides.forEach(s => {
    const fps = s.avgFrameMs ? `  avg ${s.avgFrameMs}ms p95 ${s.p95FrameMs}ms` : '';
    console.log(`  ${String(s.n).padStart(2)} ${s.id}${fps}${s.warnings.length ? '' : '  ✓'}`);
    s.warnings.forEach(w => console.log('     ⚠', w));
  });
  await browser.close();
})();
