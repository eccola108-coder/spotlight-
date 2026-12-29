/* Fingers, Apple Pencil and accidental touches.
   - a tap counts when the finger lifts, on the same thing it went down on, without moving;
   - two or more fingers at once do nothing; a palm does nothing while the Pencil writes and for half a second after;
   - the Pencil always writes; a finger or the mouse writes only while the red pen is switched on;
   - a short still tap on a sentence is always a tap, so the Pencil can point at sentences too;
   - no zoom, no page drift, no long-press menus. */
function startInput({stage, canvas, act, canDraw, penOn, onInk}) {
  const g = canvas.getContext('2d'), RED = '#d3202c';
  let k = 1, box = {left:0, top:0}, lines = [], cur = null, curId = null;
  let press = null, fingers = new Set(), many = false, penDown = false, penAt = -1e9;
  const at = e => ({x:(e.clientX-box.left)/k, y:(e.clientY-box.top)/k, w: e.pointerType==='pen' ? 2.6+5.2*(e.pressure||.5) : 5.2});
  function brush(){ const d = canvas.width/canvas.clientWidth; g.setTransform(d,0,0,d,0,0); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = RED; }
  function piece(s,i){ const a=s[Math.max(0,i-2)], b=s[i-1], c=s[i]; g.lineWidth=(b.w+c.w)/2; g.beginPath(); g.moveTo((a.x+b.x)/2,(a.y+b.y)/2); g.quadraticCurveTo(b.x,b.y,(b.x+c.x)/2,(b.y+c.y)/2); g.stroke(); }
  function tail(s){ const b=s[s.length-2], c=s[s.length-1]; if(!b){ g.beginPath(); g.arc(c.x,c.y,c.w/2+.6,0,7); g.fill(); return; } g.lineWidth=c.w; g.beginPath(); g.moveTo((b.x+c.x)/2,(b.y+c.y)/2); g.lineTo(c.x,c.y); g.stroke(); }
  function redraw(){ if(!canvas.clientWidth) return; brush(); g.clearRect(0,0,canvas.clientWidth,canvas.clientHeight); for(const s of lines){ for(let i=1;i<s.length;i++) piece(s,i); tail(s); } onInk(lines.length>0); }
  function dropLine(){ if(cur){ lines = lines.filter(l=>l!==cur); cur = null; curId = null; redraw(); } }
  function dropPress(){ press?.el?.classList.remove('down'); press = null; }
  const stop = e => { if(e.cancelable) e.preventDefault(); };

  document.addEventListener('pointerdown', e => {
    const kind = e.pointerType, pen = kind==='pen';
    if(kind==='touch'){
      if(e.isPrimary) fingers.clear();
      fingers.add(e.pointerId);
      if(fingers.size>1){ many = true; if(curId!==null && !penDown) dropLine(); if(!press?.pen) dropPress(); return; }
      many = false;
      if(penDown || performance.now()-penAt<500) return;
    }
    if(e.button>0) return;
    if(pen){ penDown = true; penAt = performance.now(); if(!press?.pen) dropPress(); if(curId!==e.pointerId) dropLine(); }   // a palm that landed first must not answer or write
    const el = e.target.closest?.('[data-do]');
    press = {id:e.pointerId, el, x:e.clientX, y:e.clientY, t:performance.now(), pen};
    const button = el && !el.matches('.say,#sheet');
    if(el) el.classList.toggle('down', !!button);
    if(!button && canDraw() && (pen || penOn())){ box = stage.getBoundingClientRect(); k = box.width/stage.offsetWidth; brush(); cur = [at(e)]; curId = e.pointerId; lines.push(cur); }
  }, true);

  document.addEventListener('pointermove', e => {
    if(e.pointerType==='pen') penAt = performance.now();
    if(press && press.id===e.pointerId && Math.hypot(e.clientX-press.x,e.clientY-press.y)>(press.pen?7:14)){ press.el?.classList.remove('down'); press.moved = true; }
    if(e.pointerId!==curId || !cur) return;
    const list = e.getCoalescedEvents?.() || [];
    for(const v of (list.length?list:[e])){ const p=at(v), l=cur[cur.length-1]; if(Math.hypot(p.x-l.x,p.y-l.y)<.8) continue; cur.push(p); piece(cur,cur.length-1); }
  }, true);

  function lift(e, cancelled){
    const pen = e.pointerType==='pen', wasMany = many;
    if(pen){ penDown = false; penAt = performance.now(); }
    if(e.pointerType==='touch'){ fingers.delete(e.pointerId); if(!fingers.size) many = false; }
    const p = press && press.id===e.pointerId ? press : null;
    if(p){ p.el?.classList.remove('down'); press = null; }
    const tap = p && p.el && !p.moved && !cancelled && !(wasMany && !pen) && (p.el.matches('.say,#sheet') ? performance.now()-p.t<700 : true);
    if(e.pointerId===curId){
      if(tap) dropLine(); else { brush(); tail(cur); cur = null; curId = null; onInk(true); }
    }
    if(tap){ const over = document.elementFromPoint(e.clientX,e.clientY); if(over && p.el.contains(over)) act(p.el); }
  }
  document.addEventListener('pointerup', e => lift(e,false), true);
  document.addEventListener('pointercancel', e => lift(e,true), true);
  // keyboard (Enter / Space on a focused button) comes as a click without a pointer
  document.addEventListener('click', e => { if(e.detail===0){ const el = e.target.closest('[data-do]'); if(el) act(el); } });

  const F = {passive:false, capture:true};
  document.addEventListener('touchstart', e => { if([...e.touches].filter(t=>t.touchType!=='stylus').length>1) stop(e); }, F);
  for(const t of ['touchmove','touchend','gesturestart','gesturechange','gestureend','contextmenu','dblclick','dragstart','selectstart']) document.addEventListener(t, stop, F);
  document.addEventListener('wheel', e => { if(e.ctrlKey) stop(e); }, F);
  addEventListener('scroll', () => scrollTo(0,0), {passive:true});

  return {
    size(w,h,dpr){ canvas.style.width=w+'px'; canvas.style.height=h+'px'; const W=Math.round(w*dpr), H=Math.round(h*dpr); if(canvas.width!==W||canvas.height!==H){ canvas.width=W; canvas.height=H; } redraw(); },
    get lines(){ return lines; },
    set lines(v){ lines = v; cur = null; curId = null; redraw(); },
  };
}
