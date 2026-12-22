// touch.js — one gate for every pointer on the page. Components only use tap(el,fn) and hold(el,{down,up}).
//
//  • one finger taps on LIFT (pointerup); two or more fingers never do anything, and drop the tap that was starting
//  • while the Pencil is down or hovering, and 500 ms after, fingers and palms are ignored
//  • when the Pencil lands, a finger/palm that was already resting is dropped (it must not answer)
//  • the Pencil always writes; a Pencil touch without movement on a button or card is still a tap
//  • with the red-pen button on, one finger writes the same way
//  • pinch, double-tap zoom, long-press menu, text selection, page drift and late clicks are blocked
// Contact size is never looked at: big fingertips are fingers, not palms.

const GUARD=500,BURST=900,now=()=>performance.now();
const taps=new WeakMap(),holds=new WeakMap(),last=new WeakMap();
const fingers=new Map();                       // touch pointers on the glass
let multi=false,penId=null,penUntil=-1,cur=null,ink=null,fingerInk=false,lastInk={t:-1e9,x:0,y:0},enabled=true,firstTap=null;

export const gate={
  get fingers(){return fingers.size},get penBusy(){return penId!==null||now()<penUntil},
  get fingerInk(){return fingerInk},set fingerInk(v){fingerInk=!!v},
  /** ink sink = {begin,move,commit,end,cancel,dot} (pen.js) */
  set ink(v){ink=v},
  /** called once, inside the first real gesture (unlocks sound) */
  set onFirst(fn){firstTap=fn},
  /** false = ignore all taps and holds (during a transition) */
  set enabled(v){enabled=!!v;if(!v)drop()},get enabled(){return enabled},
};

/** fn(event-like {x,y,type,el}) runs when el is tapped, clicked, or activated from the keyboard */
export function tap(el,fn,{again=320}={}){taps.set(el,{fn,again});el.setAttribute('data-tap','');return el}
/** press and hold: down() at once, up() on lift / second finger / Pencil / leaving */
export function hold(el,{down,up}){holds.set(el,{down,up});el.setAttribute('data-hold','');return el}
export function untap(el){taps.delete(el);holds.delete(el);el.removeAttribute('data-tap');el.removeAttribute('data-hold')}

const usable=el=>el&&el.isConnected&&!el.disabled&&el.getAttribute('aria-disabled')!=='true'&&!el.closest('[inert],[hidden]');
const press=(el,on)=>el&&el.classList.toggle('is-press',on);

function fire(el,e){
  const t=taps.get(el);if(!t||!enabled||!usable(el))return false;
  const n=now();if(n-(last.get(el)??-1e9)<t.again)return false;last.set(el,n);         // a double tap counts once
  t.fn({x:e.clientX??0,y:e.clientY??0,type:e.pointerType||'key',el});return true;
}
/** forget the gesture in progress */
function drop(){
  if(!cur)return;const c=cur;cur=null;press(c.el,false);if(c.hold)c.hold.up?.();
  if(c.ink){c.moved?ink.end():ink.cancel()}
}

function down(e){
  const type=e.pointerType;
  if(type==='touch'){
    fingers.set(e.pointerId,1);
    if(fingers.size>1){multi=true;drop();return}
    if(multi||penId!==null||now()<penUntil)return;
  }else if(type==='pen'){
    penId=e.pointerId;penUntil=now()+GUARD;
    if(cur)drop();if(fingers.size)multi=true;                                            // the resting palm stays dead until it lifts
  }else if(e.button!==0||cur)return;
  const el=e.target.closest?.('[data-tap],[data-hold]')||null,chrome=e.target.closest?.('[data-noink]');
  const writes=ink&&!chrome&&(type==='pen'||(type==='touch'&&fingerInk));
  cur={id:e.pointerId,type,el:usable(el)?el:null,x:e.clientX,y:e.clientY,moved:false,ink:writes,hold:null};
  if(cur.el&&enabled){press(cur.el,true);const q=holds.get(cur.el);if(q){cur.hold=q;cur.ink=false;q.down?.()}}
  if(cur.ink)ink.begin(e);
}
function move(e){
  if(e.pointerType==='pen'){penUntil=now()+GUARD;if(penId===null&&cur&&cur.type==='touch'&&!cur.moved)drop()}   // hovering Pencil: that finger was a palm
  if(!cur||cur.id!==e.pointerId)return;
  const d=Math.hypot(e.clientX-cur.x,e.clientY-cur.y),slop=cur.type==='pen'?6:cur.ink?8:cur.hold?70:18;
  if(!cur.moved&&d>slop){cur.moved=true;press(cur.el,false);if(cur.hold){cur.hold.up?.();cur.hold=null}if(cur.ink)ink.commit()}
  if(cur.ink)ink.move(e);
}
function up(e){
  if(firstTap){firstTap();firstTap=null}
  const type=e.pointerType,c=cur&&cur.id===e.pointerId?cur:null;
  if(type==='touch'){fingers.delete(e.pointerId);if(!fingers.size)multi=false}
  if(type==='pen'){penId=null;penUntil=now()+GUARD}
  if(!c)return;cur=null;press(c.el,false);
  if(c.hold){c.hold.up?.();return}
  if(c.moved){if(c.ink){ink.end(e);lastInk={t:now(),x:e.clientX,y:e.clientY}}return}
  const writing=c.ink&&now()-lastInk.t<BURST&&Math.hypot(e.clientX-lastInk.x,e.clientY-lastInk.y)<180;     // dot of an “i” in the middle of a word
  if(c.el&&!writing&&(taps.has(c.el))){if(c.ink)ink.cancel();fire(c.el,e)}
  else if(c.ink){ink.dot(e);lastInk={t:now(),x:e.clientX,y:e.clientY}}
}
function cancel(e){
  if(e.pointerType==='touch'){fingers.delete(e.pointerId);if(!fingers.size)multi=false}
  if(e.pointerType==='pen'){penId=null;penUntil=now()+GUARD}
  if(cur&&cur.id===e.pointerId)drop();
}

let on=false;
/** installs the gate once for the whole document */
export function installTouch(){
  if(on)return;on=true;const D=document,cap={capture:true},act={capture:true,passive:false},stop=e=>{if(e.cancelable)e.preventDefault()};
  D.addEventListener('pointerdown',down,cap);D.addEventListener('pointermove',move,cap);D.addEventListener('pointerup',up,cap);D.addEventListener('pointercancel',cancel,cap);
  D.addEventListener('pointerleave',e=>{if(e.pointerType==='pen'&&penId===null)penUntil=now()+GUARD},cap);
  const sync=e=>{if(![...e.touches].some(t=>t.touchType!=='stylus')){fingers.clear();multi=false}};                       // never get stuck after a lost pointerup
  D.addEventListener('touchstart',e=>{if(e.touches.length>1)stop(e)},act);
  D.addEventListener('touchmove',stop,act);
  D.addEventListener('touchend',e=>{stop(e);setTimeout(()=>e.touches.length||sync(e),0);if(firstTap){firstTap();firstTap=null}},act);
  D.addEventListener('touchcancel',e=>setTimeout(()=>sync(e),0),act);
  for(const t of ['gesturestart','gesturechange','gestureend','contextmenu','dblclick','dragstart','selectstart'])D.addEventListener(t,stop,act);
  D.addEventListener('wheel',e=>{if(e.ctrlKey)stop(e)},act);
  D.addEventListener('click',e=>{                                    // keyboard / VoiceOver activation only; pointer clicks were handled on lift
    if(e.detail===0&&!e.pointerType){const el=e.target.closest?.('[data-tap]');if(el)fire(el,e)}
    if(e.target.closest?.('a[href]'))return;stop(e)},act);
  const reset=()=>{drop();fingers.clear();multi=false;penId=null;penUntil=-1};
  addEventListener('blur',reset);D.addEventListener('visibilitychange',()=>D.hidden&&reset());
}
