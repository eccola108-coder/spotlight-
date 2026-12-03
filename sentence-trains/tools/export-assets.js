// Exports every TrainKit drawing as a standalone SVG + transparent PNG (@2x) into ../assets/.
// Usage (from sentence-trains/):  node tools/export-assets.js
// Needs Playwright with a Chromium (require('playwright')).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT_SVG = path.join(ROOT, 'assets', 'svg');
const OUT_PNG = path.join(ROOT, 'assets', 'png');
fs.mkdirSync(OUT_SVG, { recursive: true });
fs.mkdirSync(OUT_PNG, { recursive: true });

const JOBS = [
  ...['plus', 'minus', 'question'].map(t => ({ name: `loco-${t}`, make: `TK.createLoco({type:'${t}'})` })),
  ...['plus', 'minus', 'question'].map(t => ({ name: `loco-${t}-grin`, make: `(()=>{const l=TK.createLoco({type:'${t}'});l.expr('grin');return l;})()` })),
  ...['bunny', 'fox', 'owl'].map(k => ({ name: `driver-${k}`, make: `TK.createDriver('${k}')` })),
  ...['plus', 'minus', 'question'].map(t => ({ name: `wagon-${t}`, make: `(()=>{const w=TK.createWagon({type:'${t}',width:180});w.setSlot('filled');return w;})()` })),
  ...['plus', 'minus', 'question'].map(t => ({ name: `signpost-${t}`, make: `TK.createSignpost({type:'${t}',word:'${t === 'plus' ? 'some' : 'any'}'})` })),
  ...['some', 'any'].map(w => ({ name: `crate-${w}`, make: `TK.createCrate({text:'${w}',special:true})` })),
  { name: 'crate-word', make: `TK.createCrate({text:'word'})` },
  { name: 'track', make: `TK.createTrack({from:0,to:800})` },
  { name: 'platform', make: `TK.createPlatform()`, box: [0, -130, 1600, 460] },
  { name: 'scenery', make: `TK.createScenery()`, box: [0, 0, 1600, 900] },
  ...['rice', 'potatoes', 'fruit', 'pasta', 'cheese', 'vegetables', 'sausages', 'meat', 'juice', 'popcorn'].map(f => ({ name: `food-${f}`, make: `TK.createFood('${f}')` })),
];

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ deviceScaleFactor: 2 });
  await p.setContent('<!DOCTYPE html><html><head><link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&display=swap" rel="stylesheet"><style>body{margin:0;background:transparent}</style></head><body><div id="host"></div></body></html>');
  await p.addScriptTag({ path: path.join(ROOT, 'trainkit.js') });
  await p.evaluate(() => document.fonts.ready);
  for (const job of JOBS) {
    const res = await p.evaluate(({ make, box }) => {
      const TK = window.TrainKit;
      const host = document.getElementById('host'); host.innerHTML = '';
      const svg = TK.el('svg', { xmlns: TK.NS }); host.appendChild(svg);
      const item = eval(make);
      svg.appendChild(item.root);
      for (let i = 0; i < 3; i++) item.update && item.update(0.016, 1.2);
      const bb = box ? { x: box[0], y: box[1], width: box[2], height: box[3] } : item.root.getBBox();
      const pad = box ? 0 : 8;
      const vb = [bb.x - pad, bb.y - pad, bb.width + pad * 2, bb.height + pad * 2].map(v => Math.round(v * 10) / 10);
      svg.setAttribute('viewBox', vb.join(' '));
      svg.setAttribute('width', vb[2]); svg.setAttribute('height', vb[3]);
      return { svg: new XMLSerializer().serializeToString(svg), w: vb[2], h: vb[3] };
    }, job);
    fs.writeFileSync(path.join(OUT_SVG, job.name + '.svg'), '<?xml version="1.0" encoding="UTF-8"?>\n' + res.svg);
    await p.setViewportSize({ width: Math.ceil(res.w), height: Math.ceil(res.h) });
    await p.locator('#host svg').screenshot({ path: path.join(OUT_PNG, job.name + '.png'), omitBackground: true });
    console.log('✓', job.name, Math.round(res.w) + '×' + Math.round(res.h));
  }
  await b.close();
})();
