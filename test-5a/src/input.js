// Water drops: short, low and quiet; silent while the recording plays
const Snd=(()=>{
let c,out;
const on=()=>{try{if(!c){c=new(window.AudioContext||window.webkitAudioContext)();out=c.createGain();out.gain.value=.24;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=1700;out.connect(f);f.connect(c.destination)}if(c.state!=='running')c.resume()}catch(e){}return c};
const drop=(hz,at=0,v=1)=>{if(!player.paused||!on())return;const t=c.currentTime+at,o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(hz*1.7,t);o.frequency.exponentialRampToValueAtTime(hz,t+.05);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g);g.connect(out);o.start(t);o.stop(t+.33)};
['touchend','click','keydown'].forEach(n=>addEventListener(n,on,true));   // the iPad lets a page sound only after a touch
return{tap:()=>drop(330,0,.5),no:()=>{drop(247,0,.45);drop(185,.12,.45)},soft:()=>drop(262,0,.35),end:()=>[392,494,587,784].forEach((h,i)=>drop(h,.1+i*.14,.6))}
})();

/* One door for every touch. The Pencil always writes; a finger taps, or writes when the red pen is on.
   On the cover the lines NAME and CLASS are written by hand, with a finger too.
   Palms, two fingers, zoom and long presses do nothing. A touch is never judged by its size: on an iPad a finger can be as wide as a palm. Each page keeps its own ink. */
const Input=(()=>{
const ink=document.getElementById('ink'),g=ink.getContext('2d'),fingers=new Set();
let book={},penOn=false,penDown=false,penAt=-1e9,stroke=null,tap=null,sheet={lines:[]};
const draw=(c,l,from=0)=>{const pts=l.p;c.strokeStyle=l.c||'#d2303a';c.lineWidth=l.w||4.5;c.beginPath();const p=pts.slice(Math.max(0,from-2));if(p.length===1)c.arc(p[0][0],p[0][1],.6,0,7);else{c.moveTo(...p[0]);for(let i=1;i<p.length-1;i++)c.quadraticCurveTo(p[i][0],p[i][1],(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2);c.lineTo(...p[p.length-1])}c.stroke()};
const mark=()=>document.body.classList.toggle('inked',sheet.lines.length>0);
const redraw=()=>{g.clearRect(0,0,innerWidth,innerHeight);sheet.lines.forEach(l=>draw(g,l));mark()};
// when the screen or the letters change their size, the ink moves with the text
const size=()=>{const d=Math.min(2,devicePixelRatio||1),r=page.getBoundingClientRect(),n={f:parseFloat(getComputedStyle(page).fontSize),x:r.left+r.width/2,y:r.top};
 if(sheet.f&&(sheet.f!==n.f||sheet.x!==n.x||sheet.y!==n.y))sheet.lines.forEach(l=>l.p.forEach(p=>{p[0]=n.x+(p[0]-sheet.x)*n.f/sheet.f;p[1]=n.y+(p[1]-sheet.y)*n.f/sheet.f}));
 Object.assign(sheet,n);ink.width=innerWidth*d;ink.height=innerHeight*d;g.setTransform(d,0,0,d,0,0);g.lineCap=g.lineJoin='round';redraw()};
const keep=()=>{mark();save()};
const off=()=>{tap=null;press();if(stroke&&!stroke.pen){sheet.lines.splice(sheet.lines.indexOf(stroke.l),1);stroke=null;redraw()}};
const hit=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-t]');
const fire=t=>{if(t&&t.isConnected&&!t.disabled)hitOn(t)};
const press=t=>{document.querySelectorAll('.press').forEach(q=>q.classList.remove('press'));t&&t.tagName==='BUTTON'&&t.classList.add('press')};
const begin=(e,pen,t,hand)=>{const l={p:[[e.clientX,e.clientY]]};if(hand){l.c='#24507c';l.w=3.4}sheet.lines.push(l);stroke={id:e.pointerId,l,pen,t,at:performance.now()};draw(g,l);mark()};
addEventListener('pointerdown',e=>{
 const pen=e.pointerType==='pen';
 if(e.pointerType==='touch'){if(e.isPrimary)fingers.clear();fingers.add(e.pointerId);if(fingers.size>1)return off();if(penDown||performance.now()-penAt<500)return}
 if(e.pointerType==='mouse'&&e.button)return;
 const t=hit(e),bar=!veil.hidden||(t&&t.closest('nav,header')),hand=!penOn&&veil.hidden&&e.target.closest('[data-hand]');
 if(pen){off();penDown=true;penAt=performance.now();if(!bar)return begin(e,true,t,hand)}
 else if((penOn||hand)&&!bar)return begin(e,false,null,hand);
 tap={id:e.pointerId,t,x:e.clientX,y:e.clientY,at:performance.now()};press(t)
},true);
addEventListener('pointermove',e=>{
 if(e.pointerType==='pen')penAt=performance.now();
 if(stroke&&stroke.id===e.pointerId){const l=stroke.l.p,n=l.length;(e.getCoalescedEvents?e.getCoalescedEvents():[]).concat(e).forEach(q=>{const p=l[l.length-1];if(Math.hypot(q.clientX-p[0],q.clientY-p[1])>1.5)l.push([q.clientX,q.clientY])});if(l.length>n)draw(g,stroke.l,n);return}
 if(tap&&tap.id===e.pointerId&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>26){tap=null;press()}
},true);
const up=e=>{
 fingers.delete(e.pointerId);if(e.pointerType==='pen'){penDown=false;penAt=performance.now()}
 if(stroke&&stroke.id===e.pointerId){const s=stroke,p=s.l.p;stroke=null;
  // a short touch of the Pencil on a button is a tap, not a dot
  if(s.pen&&s.t&&performance.now()-s.at<350&&!p.some(q=>Math.hypot(q[0]-p[0][0],q[1]-p[0][1])>7)){sheet.lines.splice(sheet.lines.indexOf(s.l),1);redraw();fire(s.t)}else keep();return}
 if(tap&&tap.id===e.pointerId){const t=tap.t,rest=e.pointerType==='touch'&&performance.now()-tap.at>1000;tap=null;press();if(e.type==='pointerup'&&!rest)t?hit(e)===t&&fire(t):shut()}   // a hand that rests on the glass is not a tap
};
addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true);
const no=e=>e.cancelable&&e.preventDefault();
addEventListener('touchstart',e=>{const a=[...e.touches],s=a.filter(t=>t.touchType==='stylus').length;if(s||a.length-s>1)no(e)},{passive:false});
['touchmove','touchend','gesturestart','gesturechange','gestureend','contextmenu','dblclick','dragstart','selectstart','submit'].forEach(n=>addEventListener(n,no,{passive:false}));
addEventListener('wheel',e=>e.ctrlKey&&no(e),{passive:false});
addEventListener('click',e=>{if(e.detail===0)fire(e.target.closest('[data-t]'))});   // Enter and Space on a computer
return{size,draw,page(n){sheet=book[n]=book[n]||{lines:[]};stroke=null},clear(){sheet.lines.length=0;stroke=null;redraw();save()},burn(){book={};sheet={lines:[]};redraw()},
 pen(v){penOn=v;document.body.classList.toggle('pen',v)},get penOn(){return penOn},get book(){return book},
 load(b){book=b&&typeof b==='object'?b:{}}}
})();
