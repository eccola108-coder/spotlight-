// Re-export every drawing as standalone SVG + transparent PNG into art/.
// node tools/export-assets.js        (uses the pre-installed Playwright Chromium)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..');
const ART = path.join(ROOT, 'art');
const dir = d => { fs.mkdirSync(path.join(ART, d), { recursive: true }); return path.join(ART, d); };

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
  p.on('pageerror', e => console.log('pageerror', e.message));
  await p.goto('file://' + path.join(ROOT, 'playground.html'));
  await p.waitForTimeout(800);

  const chars = [
    ['chubby-penguin', 'penguin-pilot', { variant: 'pilot' }], ['chubby-penguin', 'penguin-chef', { variant: 'chef' }], ['chubby-penguin', 'penguin-plain', { variant: 'plain' }],
    ['food-rice', 'rice', { flag: 'cn' }], ['food-fish', 'fish-and-chips', { flag: 'uk' }], ['food-paella', 'paella', { flag: 'es' }], ['food-sushi', 'sushi', { flag: 'jp' }],
    ['food-rice', 'rice-noflag', {}], ['food-fish', 'fish-and-chips-noflag', {}], ['food-paella', 'paella-noflag', {}], ['food-sushi', 'sushi-noflag', {}],
  ];
  const moods = ['calm', 'happy', 'excited', 'surprised', 'thinking', 'sad', 'love', 'sleepy'];
  const out = await p.evaluate(async ({ chars, moods }) => {
    const res = {};
    document.body.innerHTML = '';
    for (const [tag, name, attrs] of chars) {
      for (const m of moods) {
        if (name.endsWith('noflag') && m !== 'happy' && m !== 'calm') continue;
        if (name.startsWith('penguin') && name !== 'penguin-pilot' && !['calm', 'happy'].includes(m)) continue;
        const el = document.createElement(tag);
        Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
        el.setAttribute('idle', 'none'); el.setAttribute('paused', ''); el.style.width = '400px';
        document.body.appendChild(el);
        el.setMood(m, true); el.lookAt(0, 0);
        el._blinkAt = 1e9;
        for (let i = 0; i < 40; i++) el.step(1 / 30);
        res[`${name}/${name}-${m}`] = { svg: el.toSVG(), png: await el.toPNG(600) };
        el.remove();
      }
    }
    return res;
  }, { chars, moods });
  for (const [k, v] of Object.entries(out)) {
    const [folder, file] = k.split('/');
    const d = dir('characters/' + folder);
    fs.writeFileSync(path.join(d, file + '.svg'), v.svg);
    fs.writeFileSync(path.join(d, file + '.png'), Buffer.from(v.png.split(',')[1], 'base64'));
  }
  console.log('characters:', Object.keys(out).length);

  /* flags + stamps (SVG from FlagKit, PNG through the browser) */
  const flags = await p.evaluate(async () => {
    const toPNG = (svg, w) => new Promise(res => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * im.height / im.width); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/png')); }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
    const food = { cn: 'rice', uk: 'fish and chips', es: 'paella', jp: 'sushi', ru: 'hello', us: 'hello', it: 'hello' };
    const ink = { cn: '#C8102E', uk: '#1F3A93', es: '#C2410C', jp: '#B0002A', ru: '#0039A6', us: '#3C3B6E', it: '#008C45' };
    const r = {};
    for (const c of Object.keys(FlagKit.FLAGS)) {
      const f = FlagKit.svg(c, 600), s = FlagKit.stamp(c, food[c], ink[c]).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" ');
      r[c] = { flag: f, flagPng: await toPNG(f, 600), stamp: s, stampPng: await toPNG(s, 400) };
    }
    return r;
  });
  const fd = dir('flags'), sd = dir('stamps');
  for (const [c, v] of Object.entries(flags)) {
    fs.writeFileSync(path.join(fd, `flag-${c}.svg`), v.flag); fs.writeFileSync(path.join(fd, `flag-${c}.png`), Buffer.from(v.flagPng.split(',')[1], 'base64'));
    fs.writeFileSync(path.join(sd, `stamp-${c}.svg`), v.stamp); fs.writeFileSync(path.join(sd, `stamp-${c}.png`), Buffer.from(v.stampPng.split(',')[1], 'base64'));
  }
  console.log('flags + stamps:', Object.keys(flags).length);

  /* world map PNG (2400 wide) */
  const map = await p.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 2400; c.height = 924;
    WorldMap.paint(c.getContext('2d'), 2400, 924, { lonMin: -170, lonMax: 190, latMin: -58, latMax: 82 });
    return c.toDataURL('image/png');
  });
  fs.writeFileSync(path.join(dir('map'), 'world-map-paper.png'), Buffer.from(map.split(',')[1], 'base64'));

  /* contact sheet of the characters */
  const sheet = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const files = fs.readdirSync(path.join(ART, 'characters')).flatMap(f => fs.readdirSync(path.join(ART, 'characters', f)).filter(x => x.endsWith('-happy.png')).map(x => path.join(ART, 'characters', f, x)));
  await sheet.setContent(`<body style="margin:0;background:#FFF4E4;display:flex;flex-wrap:wrap;gap:10px;padding:20px;font:16px sans-serif">${files.map(f => `<figure style="margin:0;width:250px;text-align:center"><img src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}" style="width:250px"><figcaption>${path.basename(f, '.png')}</figcaption></figure>`).join('')}</body>`);
  await sheet.waitForTimeout(500);
  await sheet.screenshot({ path: path.join(ART, '_preview.png'), fullPage: true });
  await b.close();
})();
