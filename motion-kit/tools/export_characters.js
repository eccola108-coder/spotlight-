#!/usr/bin/env node
/* Export static art of the rigged characters: one SVG per look × mood, a PNG per look (happy mood), plus a preview sheet.
   usage: node export_characters.js [--png 1024]   → writes motion-kit/characters/<name>/export/
   Uses each element's own toSVG() / toPNG(), so the files match the live rig exactly. */
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const KIT = path.resolve(__dirname, '..');
const pngW = +(process.argv[process.argv.indexOf('--png') + 1] || 1024) || 1024;
const SETS = [
  { name: 'panda', tag: 'chubby-panda', rig: 'characters/panda/panda-rig.js',
    looks: [['normal', ''], ['teacher', ''], ['party', ''], ['winter', ''], ['qinling', ''], ['normal', 'mirror'], ['teacher', 'mirror'], ['normal', 'bamboo']],
    moods: ['calm', 'happy', 'curious', 'sleepy', 'love'] },
  { name: 'cockatiel', tag: 'chubby-cockatiel', rig: 'characters/cockatiel/cockatiel-rig.js',
    looks: [['normal', 'perch="none"'], ['lutino', 'perch="none" bow'], ['pearl', 'perch="none"'], ['whiteface', 'perch="none"'], ['cinnamon', 'perch="none"'], ['normal', ''], ['lutino', 'bow']],
    moods: ['calm', 'happy', 'curious', 'sleepy', 'love'] },
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  for (const set of SETS) {
    const out = path.join(KIT, 'characters', set.name, 'export');
    fs.mkdirSync(out, { recursive: true });
    await page.setContent(`<!doctype html><body style="margin:0"><script>${fs.readFileSync(path.join(KIT, set.rig), 'utf8')}</script><div id="h"></div></body>`);
    const files = [];
    for (const [morph, extra] of set.looks) {
      for (const mood of set.moods) {
        const flags = extra.replace(/perch="none"/, '').trim().split(/\s+/).filter(Boolean);
        if (set.name === 'cockatiel' && !/perch="none"/.test(extra)) flags.push('branch');
        const label = [set.name, morph, ...flags, mood].join('_');
        const r = await page.evaluate(async ({ tag, morph, extra, mood, pngW }) => {
          const h = document.getElementById('h');
          h.innerHTML = `<${tag} morph="${morph}" mood="${mood}" idle="none" ${extra} style="width:400px"></${tag}>`;
          const el = h.firstElementChild;
          el.paused = true;
          for (let i = 0; i < 90; i++) el.step(1 / 60);
          return { svg: el.toSVG(), png: await el.toPNG(pngW) };
        }, { tag: set.tag, morph, extra, mood, pngW });
        fs.writeFileSync(path.join(out, label + '.svg'), r.svg);
        if (mood === 'happy') fs.writeFileSync(path.join(out, label + '.png'), Buffer.from(r.png.split(',')[1], 'base64'));
        files.push(label);
      }
    }
    const sheet = `<body style="margin:0;background:#FFF7EA;font:12px sans-serif;display:grid;grid-template-columns:repeat(${set.moods.length},170px);gap:4px;padding:8px">${files.map(f => `<figure style="margin:0;text-align:center"><img src="${f}.svg" style="width:160px"><figcaption>${f.replace(set.name + '_', '')}</figcaption></figure>`).join('')}</body>`;
    fs.writeFileSync(path.join(out, 'index.html'), sheet);
    const sp = await browser.newPage({ viewport: { width: set.moods.length * 174 + 16, height: 400 } });
    await sp.goto('file://' + path.join(out, 'index.html')); await sp.waitForTimeout(300);
    await sp.screenshot({ path: path.join(out, '_preview.png'), fullPage: true }); await sp.close();
    console.log(`${set.name}: ${files.length} poses → ${out}`);
  }
  await browser.close();
})();
