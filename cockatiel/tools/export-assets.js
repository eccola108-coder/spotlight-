/* Exports reusable art from the rig:
     assets/cockatiel/svg/       static SVGs: every colour morph, with and without the perch (Node only)
     assets/cockatiel/png/       transparent PNGs: every morph, every mood (1024 px wide)
     assets/cockatiel/sprites/   frame-exact sprite sheets (dance, flap, chirp loops) + JSON frame data
     assets/cockatiel/cockatiel-sheet.png   a contact sheet of everything
   usage:  node tools/export-assets.js          (needs Playwright + Chromium for the PNGs) */
const fs = require('fs');
const path = require('path');
const rig = require('../assets/cockatiel/cockatiel-rig.js');

const OUT = path.join(__dirname, '..', 'assets', 'cockatiel');
const mk = d => fs.mkdirSync(path.join(OUT, d), { recursive: true });
['svg', 'png/morphs', 'png/moods', 'sprites'].forEach(mk);

/* 1 · static SVGs straight from the generator */
Object.keys(rig.PALETTES).forEach(m => {
  fs.writeFileSync(path.join(OUT, 'svg', `cockatiel-${m}.svg`), rig.build({ id: `ck-${m}`, palette: m, viewBox: rig.EXPORT_VIEWBOX, width: 580 }));
  fs.writeFileSync(path.join(OUT, 'svg', `cockatiel-${m}-noperch.svg`), rig.build({ id: `ck-${m}-np`, palette: m, perch: 'none', viewBox: rig.EXPORT_VIEWBOX, width: 580 }));
  fs.writeFileSync(path.join(OUT, 'svg', `cockatiel-${m}-branch.svg`), rig.build({ id: `ck-${m}-tr`, palette: m, perch: 'tree', viewBox: '-280 -90 1120 740', width: 1120 }));
});
console.log('svg: ', Object.keys(rig.PALETTES).length * 3, 'files');

/* 2 · PNGs + sprites rendered by the live rig in Chromium */
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (e) { console.log('playwright not found: skipping PNG export'); return; }
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent('<!doctype html><body style="margin:0"></body>');
  await page.addScriptTag({ path: path.join(OUT, 'cockatiel-rig.js') });
  const save = (file, dataURL) => fs.writeFileSync(path.join(OUT, file), Buffer.from(dataURL.split(',')[1], 'base64'));

  const res = await page.evaluate(async () => {
    const make = (attrs) => {
      const b = document.createElement('chubby-cockatiel');
      Object.entries(Object.assign({ idle: 'none' }, attrs)).forEach(([k, v]) => b.setAttribute(k, v));
      b.style.width = '500px'; document.body.appendChild(b);
      b.paused = true; b._blinkAt = 1e9; b._saccadeAt = 1e9; b._tiltAt = 1e9;
      return b;
    };
    const settle = (b, n = 40) => { for (let i = 0; i < n; i++) b.step(1 / 30); };
    const out = { morphs: {}, moods: {}, sprites: {} };
    for (const m of Object.keys(CockatielArt.PALETTES)) {
      const b = make({ morph: m, mood: 'calm' }); settle(b); out.morphs[m] = await b.toPNG(1024); b.remove();
    }
    for (const mood of Object.keys(CockatielArt.MOODS)) {
      const b = make({ morph: 'normal', mood }); b.setMood(mood, true); settle(b, 36); out.moods[mood] = await b.toPNG(1024); b.remove();
    }
    /* sprite sheets: run an action and sample it frame by frame */
    const sheet = async (name, frames, fps, start, cell = 256, cols = 6) => {
      const b = make({ morph: 'normal', mood: name === 'chirp' ? 'happy' : 'calm', perch: 'none' });
      settle(b, 20); start(b);
      const imgs = [];
      for (let f = 0; f < frames; f++) {
        const url = await b.toPNG(cell);
        const img = new Image(); img.src = url; await img.decode(); imgs.push(img);
        b.step(1 / fps);
      }
      const rows = Math.ceil(frames / cols), ch = imgs[0].height;
      const c = document.createElement('canvas'); c.width = cell * cols; c.height = ch * rows;
      const x = c.getContext('2d');
      imgs.forEach((im, i) => x.drawImage(im, (i % cols) * cell, Math.floor(i / cols) * ch));
      b.remove();
      return { png: c.toDataURL('image/png'), meta: { frames, fps, cols, rows, frameWidth: cell, frameHeight: ch } };
    };
    out.sprites.dance = await sheet('dance', 24, 12, b => b.dance(2.2));
    out.sprites.flap = await sheet('flap', 12, 12, b => b.flap(1.2));
    out.sprites.chirp = await sheet('chirp', 6, 15, b => b.chirp());
    out.sprites.bob = await sheet('bob', 18, 12, b => b.bob(1.6));
    return out;
  });

  Object.entries(res.morphs).forEach(([m, d]) => save(`png/morphs/cockatiel-${m}.png`, d));
  Object.entries(res.moods).forEach(([m, d]) => save(`png/moods/cockatiel-${m}.png`, d));
  Object.entries(res.sprites).forEach(([n, s]) => {
    save(`sprites/cockatiel-${n}.png`, s.png);
    fs.writeFileSync(path.join(OUT, 'sprites', `cockatiel-${n}.json`), JSON.stringify(Object.assign({ image: `cockatiel-${n}.png` }, s.meta), null, 2));
  });
  console.log('png:  ', Object.keys(res.morphs).length, 'morphs,', Object.keys(res.moods).length, 'moods,', Object.keys(res.sprites).length, 'sprite sheets');

  /* contact sheet */
  const sheetHTML = `<body style="margin:0;background:#FFF3DC;font:700 15px system-ui;color:#2B2140">
    <div style="display:grid;grid-template-columns:repeat(8,200px);gap:8px;padding:24px">
    ${Object.keys(res.morphs).map(m => `<figure style="margin:0;text-align:center"><img src="${res.morphs[m]}" style="width:200px"><figcaption>${rig.MORPH_INFO[m].name}</figcaption></figure>`).join('')}
    <div></div>
    ${Object.keys(res.moods).map(m => `<figure style="margin:0;text-align:center"><img src="${res.moods[m]}" style="width:200px"><figcaption>${m}</figcaption></figure>`).join('')}
    </div></body>`;
  await page.setViewportSize({ width: 1700, height: 610 });
  await page.setContent(sheetHTML);
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT, 'cockatiel-sheet.png'), fullPage: true });
  console.log('sheet: cockatiel-sheet.png');
  await browser.close();
})();
