// Marks belong to the current example, including its noun, distance and number.
export function installPen(cancelStage){
 const $=id=>document.getElementById(id);
 const board=$('writing'),ctx=board.getContext('2d'),pen=$('pen'),done=$('finish-ink');
 const undo=$('undo-ink'),clear=$('clear-ink'),main=document.querySelector('main');
 const sheets=new Map(),contacts=new Map();
 let active=false,key=null,sheet=null,current=null,view=null;
 let blocked=false,invalidTap=false,lastNav=null,stylusUntil=0,frame=0;
 const tools='#pen,#finish-ink,#undo-ink,#clear-ink';
 const fit=el=>{
  const r=el.getBoundingClientRect();
  return {x:r.left-view.left,y:r.top-view.top,w:r.width||1,h:r.height||1}
 };
 function anchors(){
  return {copy:fit(document.querySelector('#panel .copy')),theatre:fit(document.querySelector('.space')),page:fit(board)}
 }
 function setButtons(){
  undo.disabled=!sheet?.history.length;
  clear.disabled=!sheet?.lines.length
 }
 function segment(points,k,r){
  const c=points[k],b=points[k-1]||c,a=points[k-2]||b;
  const x=v=>r.x+v.x*r.w,y=v=>r.y+v.y*r.h;
  ctx.lineWidth=c.width;
  ctx.beginPath();
  if(!k){
   ctx.arc(x(c),y(c),c.width/2,0,Math.PI*2);ctx.fill();return
  }
  ctx.moveTo((x(a)+x(b))/2,(y(a)+y(b))/2);
  ctx.quadraticCurveTo(x(b),y(b),(x(b)+x(c))/2,(y(b)+y(c))/2);
  ctx.stroke()
 }
 function paint(){
  frame=0;if(!sheet)return;
  board.hidden=!active&&!current&&!sheet.lines.length;
  if(board.hidden)return;
  view=board.getBoundingClientRect();
  if(!view.width||!view.height)return;
  const ratio=Math.min(2,devicePixelRatio||1,4096/Math.max(view.width,view.height));
  const w=Math.round(view.width*ratio),h=Math.round(view.height*ratio);
  if(board.width!==w||board.height!==h){board.width=w;board.height=h}
  ctx.setTransform(w/view.width,0,0,h/view.height,0,0);
  ctx.clearRect(0,0,view.width,view.height);
  ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle=ctx.fillStyle='#df2035';
  const boxes=anchors();
  const lines=current?sheet.lines.concat([current.line]):sheet.lines;
  for(const line of lines){
   const r=boxes[line.anchor];
   for(let j=0;j<line.points.length;j++)segment(line.points,j,r)
  }
  if(current)current.rect=boxes[current.line.anchor]
 }
 function resize(){if(!frame)frame=requestAnimationFrame(paint)}
 function append(e,final=false){
  if(current?.id!==e.pointerId)return;
  const {rect:r,line:{points}}=current,prev=points[points.length-1];
  const unit=Math.max(2.9,Math.min(4.5,view.width/260));
  const width=final&&prev?prev.width:unit*(e.pointerType==='pen'?.64+1.18*(e.pressure||.32):1);
  const x=(e.clientX-view.left-r.x)/r.w,y=(e.clientY-view.top-r.y)/r.h;
  if(!final&&prev&&Math.hypot((x-prev.x)*r.w,(y-prev.y)*r.h)<.45)return;
  points.push({x,y,width});
  segment(points,points.length-1,r)
 }
 function discard(){
  if(!current)return;
  current=null;paint()
 }
 function begin(e){
  if(!active||e.button!==0||current||blocked&&e.pointerType!=='pen')return;
  e.preventDefault();
  view=board.getBoundingClientRect();
  const boxes=anchors(),x=e.clientX-view.left,y=e.clientY-view.top;
  const anchor=['copy','theatre','page'].find(k=>{
   const r=boxes[k];return x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h
  })||'page';
  current={type:e.pointerType,id:e.pointerId,rect:boxes[anchor],line:{anchor,points:[]}};
  if(board.hasPointerCapture?.(e.pointerId)===false){
   try{board.setPointerCapture(e.pointerId)}catch{}
  }
  append(e)
 }
 board.addEventListener('pointerdown',begin);
 board.addEventListener('pointermove',e=>{
  if(current?.id!==e.pointerId)return;
  e.preventDefault();
  const all=e.getCoalescedEvents?.();
  if(all)for(const p of all)append(p);
  append(e)
 });
 board.addEventListener('pointerup',e=>{
  if(current?.id!==e.pointerId)return;
  append(e,true);append(e,true);
  sheet.lines.push(current.line);sheet.history.push(null);
  current=null;setButtons()
 });
 for(const type of ['pointercancel','lostpointercapture'])board.addEventListener(type,e=>{
  if(current?.id===e.pointerId)discard()
 });
 function revert(){
  if(current){discard();return}
  if(!sheet.history.length)return;
  const prior=sheet.history.pop();
  if(prior)sheet.lines=prior;else sheet.lines.pop();
  paint();setButtons()
 }
 function toggle(on){
  discard();cancelStage();active=on;
  document.body.classList.toggle('inking',on);
  main.toggleAttribute('inert',on);
  pen.setAttribute('aria-pressed',String(on));
  pen.title=on?'Завершить рисование':'Красная ручка';
  if(!on&&document.activeElement===done)pen.focus({preventScroll:true});
  setButtons();paint()
 }
 pen.onclick=()=>toggle(!active);
 done.onclick=()=>toggle(false);
 undo.onclick=revert;
 clear.onclick=()=>{
  if(!sheet.lines.length)return;
  sheet.history.push(sheet.lines);sheet.lines=[];setButtons();paint()
 };
 window.addEventListener('keydown',e=>{
  if(!active)return;
  if(e.key==='Escape'){e.preventDefault();toggle(false)}
  else if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();revert()}
 },true);
 function intercept(e){if(e.cancelable)e.preventDefault();e.stopImmediatePropagation()}
 // Once a second finger appears, reject that whole gesture until every finger lifts.
 function reject(){
  blocked=true;invalidTap=true;cancelStage();
  if(current?.type!=='pen')discard()
 }
 const capture={capture:true,passive:false};
 window.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  if(!contacts.size){invalidTap=false;blocked=false}
  contacts.set(e.pointerId,{x:e.clientX,y:e.clientY,start:performance.now()});
  const palm=e.pointerType==='touch'&&(Math.min(e.width,e.height)>48||
    active&&e.target===board&&performance.now()<stylusUntil);
  if(contacts.size>1||palm)reject();
  if(e.pointerType==='pen'&&active&&e.target===board){
   if(current?.type==='touch')discard();
   stylusUntil=performance.now()+360;return
  }
  if(blocked)intercept(e)
 },capture);
 function drift(e){
  const a=contacts.get(e.pointerId);
  if(a&&(Math.hypot(e.clientX-a.x,e.clientY-a.y)>12||performance.now()-a.start>680))invalidTap=true
 }
 window.addEventListener('pointermove',e=>{
  drift(e);
  if(blocked&&e.pointerId!==current?.id)intercept(e)
 },capture);
 function release(e){
  drift(e);contacts.delete(e.pointerId);
  if(current?.type==='pen'&&current.id===e.pointerId)stylusUntil=performance.now()+300;
  if(e.type==='pointercancel')invalidTap=true;
  const ignore=blocked&&e.pointerId!==current?.id;
  if(!contacts.size)blocked=false;
  if(ignore)intercept(e)
 }
 window.addEventListener('pointerup',release,capture);
 window.addEventListener('pointercancel',release,capture);
 window.addEventListener('click',e=>{
  if(active&&!e.target.closest(tools))return intercept(e);
  if(e.detail===0)return;
  if(blocked||invalidTap||current)return intercept(e);
  const btn=e.target.closest('button');
  const action=btn?.dataset.do||'';
  if(/^(next|prev|flip|another|restart|noun:|goto:)/.test(action)||btn===pen||btn===done){
   const now=performance.now();
   const touch=e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents||e.pointerType==='pen';
   if((touch||e.detail>1)&&lastNav&&now-lastNav.time<400&&
      Math.hypot(e.clientX-lastNav.x,e.clientY-lastNav.y)<24)return intercept(e);
   lastNav={time:now,x:e.clientX,y:e.clientY}
  }
 },capture);
 // Safari also reports trackpad/iPad pinches as gesture events.
 for(const type of ['gesturestart','gesturechange','gestureend']){
  window.addEventListener(type,e=>{
   if(contacts.size)reject();intercept(e)
  },capture)
 }
 for(const type of ['touchstart','touchmove']){
  window.addEventListener(type,e=>{
   if(e.touches.length>1){
    if(contacts.size)reject();
    if(e.cancelable)e.preventDefault()
   }
  },capture)
 }
 window.addEventListener('wheel',e=>{if(e.ctrlKey||active)intercept(e)},capture);
 window.addEventListener('contextmenu',e=>{if(active||e.pointerType==='touch')intercept(e)},capture);
 window.addEventListener('blur',()=>{
  contacts.clear();blocked=false;invalidTap=true;discard();cancelStage()
 });
 window.addEventListener('resize',resize);
 main.addEventListener('animationend',resize);
 new ResizeObserver(resize).observe(document.body);
 document.fonts?.ready.then(resize);
 return {
  get active(){return active},
  select(next){
   if(next!==key){
    discard();key=next;
    // Drop the previous bitmap before any layout changes or queued paints.
    if(!board.hidden)board.width=board.width;
    if(!sheets.has(key))sheets.set(key,{lines:[],history:[]});
    sheet=sheets.get(key);setButtons()
   }
   paint();resize()
  }
 }
}
