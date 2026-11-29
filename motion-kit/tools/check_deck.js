#!/usr/bin/env node
/* QA for a motion deck: screenshots of every slide (after its entrance), a contact sheet, console errors,
   text-vs-edge warnings, and optional mid-transition frames.
   usage: node check_deck.js <deck-dir | file.html> [--out qa] [--slides 1,3] [--wait 3200] [--transitions]
   needs: playwright (pre-installed in Claude cloud sessions: require('playwright')) */
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const target = path.resolve(args[0] || '.');
const file = fs.statSync(target).isDirectory() ? path.join(target, 'index.html') : target;
const out = path.resolve(opt('out', path.join(path.dirname(file), 'qa')));
const wait = +opt('wait', 3200);
fs.mkdirSync(out, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto('file://' + file);
  await page.waitForFunction(() => window.Deck && !document.getElementById('loader'), null, { timeout: 15000 });
  const N = await page.evaluate(() => Deck.slides.length);
  let list = [...Array(N).keys()];
  if (opt('slides')) list = String(opt('slides')).split(',').map(n => +n - 1);
  const shots = [];
  for (const i of list) {
    await page.evaluate(n => Deck.go(n), i);
    if (opt('transitions')) for (const ms of [250, 600, 950]) { await page.waitForTimeout(ms === 250 ? 250 : 350); await page.screenshot({ path: path.join(out, `t${String(i + 1).padStart(2, '0')}-${ms}.png`) }); }
    await page.waitForTimeout(wait);
    const p = path.join(out, `s${String(i + 1).padStart(2, '0')}.png`);
    await page.screenshot({ path: p }); shots.push(p);
    /* warnings: text blocks that cross the stage edge or the chrome zones */
    const warn = await page.evaluate(() => {
      const s = Deck.slides[Deck.index], k = Deck.scale, st = document.getElementById('stage').getBoundingClientRect(), w = [];
      s.querySelectorAll('h1,h2,h3,h4,p,li,button,.word,.q').forEach(el => {
        const r = el.getBoundingClientRect(); if (!r.width || getComputedStyle(el).visibility === 'hidden') return;
        const x0 = (r.left - st.left) / k, y0 = (r.top - st.top) / k, x1 = (r.right - st.left) / k, y1 = (r.bottom - st.top) / k;
        if (x0 < 40 || x1 > 1880 || y0 < 70 || y1 > 1000) w.push(`${el.tagName.toLowerCase()}.${el.className || ''} "${el.textContent.trim().slice(0, 30)}" at ${x0 | 0},${y0 | 0}–${x1 | 0},${y1 | 0}`);
        if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible') w.push(`overflow: ${el.className} "${el.textContent.trim().slice(0, 30)}"`);
      });
      return { id: s.id, w };
    });
    console.log(`slide ${i + 1} ${warn.id}: ${warn.w.length ? '\n  ! ' + warn.w.join('\n  ! ') : 'ok'}`);
  }
  /* contact sheet */
  const imgs = shots.map(p => `<figure><img src="file://${p}"><figcaption>${path.basename(p)}</figcaption></figure>`).join('');
  const sheet = path.join(out, 'contact.html');
  fs.writeFileSync(sheet, `<body style="margin:0;background:#222;font:14px sans-serif;color:#ddd;display:grid;grid-template-columns:repeat(4,480px);gap:8px;padding:8px">${imgs.replace(/<img /g, '<img style="width:480px;display:block" ')}</body>`);
  const sp = await browser.newPage({ viewport: { width: 4 * 488 + 8, height: 400 } });
  await sp.goto('file://' + sheet); await sp.waitForTimeout(400);
  await sp.screenshot({ path: path.join(out, 'contact.png'), fullPage: true });
  console.log(errors.length ? 'ERRORS:\n' + [...new Set(errors)].join('\n') : 'no console errors');
  await browser.close();
})();
