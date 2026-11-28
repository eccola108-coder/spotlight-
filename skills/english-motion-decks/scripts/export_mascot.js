/* Export a rigged mascot as reusable assets (for other decks, games, worksheets, stickers):
     <out>/svg/     static SVG of every palette (if the rig exports build() for Node)
     <out>/png/     1024 px transparent PNGs: every palette (calm) and every mood
     <out>/sprites/ frame-exact sprite sheets + JSON for each action the mascot has (dance, bob, flap, chirp, wave, hop)
     <out>/sheet.png  contact sheet
   The rig must follow the cockatiel pattern: a custom element with setMood(m, instant), setMorph(name, ms), step(dt),
   toPNG(width), a `paused` property, and a global Art object { build, PALETTES, MOODS, EXPORT_VIEWBOX }.

   usage: node export_mascot.js --rig mascot/mascot-rig.js --tag chubby-panda --global PandaArt --out assets/panda [--actions munch,roll]
   --actions adds sprite sheets for the mascot's own extra actions (18 frames at 12 fps each). */
const fs = require('fs');
const path = require('path');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const RIG = path.resolve(opt('--rig', 'mascot/mascot-rig.js')), TAG = opt('--tag'), G = opt('--global'), OUT = path.resolve(opt('--out', 'mascot-assets'));
if (!TAG || !G) { console.error('need --tag <custom-element-name> and --global <Art object name>'); process.exit(1); }
['svg', 'png', 'sprites'].forEach(d => fs.mkdirSync(path.join(OUT, d), { recursive: true }));

/* static SVGs straight from the generator (Node) */
try {
  const art = require(RIG);
  if (art && art.build && art.PALETTES) {
    Object.keys(art.PALETTES).forEach(p => fs.writeFileSync(path.join(OUT, 'svg', `${TAG}-${p}.svg`), art.build({ id: `x-${p}`, palette: p, viewBox: art.EXPORT_VIEWBOX, width: 600 })));
    console.log('svg:', Object.keys(art.PALETTES).length);
  }
} catch (e) { console.warn('static SVG export skipped:', e.message); }

(async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent('<!doctype html><body style="margin:0"></body>');
  await page.addScriptTag({ path: RIG });
  const EXTRA = (opt('--actions', '') || '').split(',').filter(Boolean);
  const res = await page.evaluate(async ({ TAG, G, EXTRA }) => {
    const Art = window[G];
    const make = attrs => {
      const b = document.createElement(TAG);
      Object.entries(Object.assign({ idle: 'none' }, attrs)).forEach(([k, v]) => b.setAttribute(k, v));
      b.style.width = '500px'; document.body.appendChild(b);
      b.paused = true; b._blinkAt = 1e9; b._saccadeAt = 1e9; b._tiltAt = 1e9;
      return b;
    };
    const settle = (b, n = 40) => { for (let i = 0; i < n; i++) b.step(1 / 30); };
    const out = { palettes: {}, moods: {}, sprites: {} };
    for (const p of Object.keys(Art.PALETTES || { default: 1 })) { const b = make(Art.PALETTES ? { morph: p } : {}); settle(b); out.palettes[p] = await b.toPNG(1024); b.remove(); }
    for (const m of Object.keys(Art.MOODS || {})) { const b = make({ mood: m }); b.setMood(m, true); settle(b, 36); out.moods[m] = await b.toPNG(1024); b.remove(); }
    const sheet = async (name, frames, fps, cell = 256, cols = 6) => {
      const b = make({ mood: name === 'chirp' ? 'happy' : 'calm', perch: 'none' });
      if (typeof b[name] !== 'function') { b.remove(); return null; }
      settle(b, 20); b[name]();
      const imgs = [];
      for (let f = 0; f < frames; f++) { const img = new Image(); img.src = await b.toPNG(cell); await img.decode(); imgs.push(img); b.step(1 / fps); }
      const rows = Math.ceil(frames / cols), ch = imgs[0].height, c = document.createElement('canvas');
      c.width = cell * cols; c.height = ch * rows;
      imgs.forEach((im, i) => c.getContext('2d').drawImage(im, (i % cols) * cell, Math.floor(i / cols) * ch));
      b.remove();
      return { png: c.toDataURL('image/png'), meta: { frames, fps, cols, rows, frameWidth: cell, frameHeight: ch } };
    };
    for (const [n, f, fps] of [['dance', 24, 12], ['bob', 18, 12], ['flap', 12, 12], ['chirp', 6, 15], ['wave', 18, 12], ['hop', 9, 12]].concat(EXTRA.map(a => [a, 18, 12]))) { const s = await sheet(n, f, fps); if (s) out.sprites[n] = s; }
    return out;
  }, { TAG, G, EXTRA });
  const save = (f, d) => fs.writeFileSync(path.join(OUT, f), Buffer.from(d.split(',')[1], 'base64'));
  Object.entries(res.palettes).forEach(([k, d]) => save(`png/${TAG}-${k}.png`, d));
  Object.entries(res.moods).forEach(([k, d]) => save(`png/${TAG}-mood-${k}.png`, d));
  Object.entries(res.sprites).forEach(([k, s]) => { save(`sprites/${TAG}-${k}.png`, s.png); fs.writeFileSync(path.join(OUT, 'sprites', `${TAG}-${k}.json`), JSON.stringify(Object.assign({ image: `${TAG}-${k}.png` }, s.meta), null, 2)); });
  const imgs = [...Object.entries(res.palettes), ...Object.entries(res.moods).map(([k, v]) => ['mood: ' + k, v])];
  await page.setViewportSize({ width: 1700, height: 300 });
  await page.setContent(`<body style="margin:0;background:#FFF3DC;font:700 15px system-ui;color:#2B2140"><div style="display:grid;grid-template-columns:repeat(8,200px);gap:8px;padding:24px">${imgs.map(([k, v]) => `<figure style="margin:0;text-align:center"><img src="${v}" style="width:200px"><figcaption>${k}</figcaption></figure>`).join('')}</div></body>`);
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT, 'sheet.png'), fullPage: true });
  console.log(`png: ${Object.keys(res.palettes).length} palettes, ${Object.keys(res.moods).length} moods · sprites: ${Object.keys(res.sprites).join(', ') || 'none'} · ${path.relative(process.cwd(), OUT)}`);
  await browser.close();
})();
