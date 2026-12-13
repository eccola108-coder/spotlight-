import {start,stageView,stopMotion} from './stage.js'
stageView({i:0,d:0,cover:true});stopMotion(true);
start().then(ok=>{
 window.change=(i,d)=>stageView({i:Math.max(i,0),d,cover:i<0});
 window.snap=()=>document.querySelector('canvas').toDataURL('image/webp',.84).split(',')[1];
 window.done=ok;
})
