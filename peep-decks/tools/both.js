const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();await p.goto('http://localhost:8765/render.html');await p.waitForFunction('window.ready',null,{timeout:120000});
await p.evaluate(()=>{api.show('both');api.clip(-1);api.pose({});api.frame('both',1.1,-0.25)});
let d=await p.evaluate('api.shot()');fs.writeFileSync('final/zz_both.png',Buffer.from(d.split(',')[1],'base64'));
await p.evaluate(()=>{api.pose({Spark:{s:[.001,.001,.001]}});api.clip(0,2.4);api.frame('both',1.1,-0.25)});
d=await p.evaluate('api.shot()');fs.writeFileSync('final/zz_wave.png',Buffer.from(d.split(',')[1],'base64'));
await b.close();})();
