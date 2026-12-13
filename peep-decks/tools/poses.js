const {chromium}=require('playwright');const fs=require('fs');
const POSES=JSON.parse(process.argv[2]);const out=process.argv[3]||'pose';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1400,height:1400}});p.on('pageerror',e=>console.log('E',e.message));
await p.goto('http://localhost:8765/render.html');await p.waitForFunction('window.ready',null,{timeout:120000});
await p.evaluate(()=>{api.show('duck');api.clip(-1);api.pose({});});
const [c]=await p.evaluate(()=>api.frame('duck',1.3,0));
fs.mkdirSync(out,{recursive:true});
for(const [name,pose,yaw] of POSES){await p.evaluate(([pose,c,yaw])=>{api.clip(-1);api.pose(pose);api.fixcam([c[0],c[1]+0.12,c[2]],6.4,yaw??-0.75,0.13)},[pose,c,yaw]);
 const d=await p.evaluate('api.shot()');fs.writeFileSync(`${out}/${name}.png`,Buffer.from(d.split(',')[1],'base64'));}
await b.close();})();
