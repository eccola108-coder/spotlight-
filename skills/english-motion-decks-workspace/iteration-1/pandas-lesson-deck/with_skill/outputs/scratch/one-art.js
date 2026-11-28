const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [name, out] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 520, height: 520 } });
  await p.setContent('<body style="margin:0;background:#E9F6FF"><div id="g"></div></body>');
  await p.addScriptTag({ path: path.resolve(__dirname, '../pandas/mascot/mascot-rig.js') });
  await p.addScriptTag({ path: path.resolve(__dirname, '../pandas/art.js') });
  await p.evaluate(n => { const A = window.PandaArtwork; document.getElementById('g').innerHTML = A.svg(A.vocab[n] || A[n] || A.life[+n], n).replace('<svg ', '<svg style="width:500px;height:500px;margin:10px" '); }, name);
  await p.waitForTimeout(300);
  await p.screenshot({ path: out });
  await b.close();
})();
