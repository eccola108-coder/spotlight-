// ui.js — createUI(root): the whole HTML interface of the deck. Pure DOM/CSS, no three.js.
// API: see docs/API.md (§ js/ui/ui.js); extras are marked “+”.
import {h,unit,css} from './dom.js';
import {defs} from './shapes.js';
import {grain,wax} from './craft.js';
import {installTouch,tap,hold,gate} from './touch.js';
import {createPen} from './pen.js';
import {sound} from './sound.js';
import {makeBubbles} from './bubble.js';
import {makeInvite,makeCards,makeScore} from './parts-round.js';
import {makeLoading,makeCover,makeCaption,makeFinal,makeBar} from './parts-frame.js';
import {makeVerbs,makeLeader,makeWriting} from './parts-task.js';

export {tap,hold,gate,sound};

export function createUI(root){
  root.classList.add('ui');const listeners=new Map(),scene=h('div.scene'),ink=h('canvas.ink',{'aria-hidden':'true'});root.append(defs(),scene,ink);
  const emit=(ev,...a)=>{for(const fn of [...(listeners.get(ev)||[])])fn(...a)};
  installTouch();gate.onFirst=()=>sound.unlock();

  // materials made in code: paper tooth, wax seals (after the serif is there, the letters are pressed from it)
  const S=document.documentElement.style;S.setProperty('--grain',`url(${grain()})`);
  const seals=()=>{const size=Math.min(260,Math.round(96*unit()*Math.min(2,devicePixelRatio||1)));S.setProperty('--seal-a',`url(${wax('A',[176,102,112],{size,seed:3})})`);S.setProperty('--seal-b',`url(${wax('B',[88,104,142],{size,seed:11})})`);S.setProperty('--seal-q',`url(${wax('?',[128,72,92],{size:Math.min(320,size*1.5|0),seed:19})})`)};
  seals();document.fonts?.load?.('600 60px "Party Serif"').then(seals,()=>{});

  const ui={
    root,
    on(ev,fn){(listeners.get(ev)||listeners.set(ev,new Set()).get(ev)).add(fn);return()=>listeners.get(ev).delete(fn)},
    emit,sound,tap,hold,gate,
  };
  const ctx={ui,root,scene,emit,sound,unit,
    get pen(){return ui.pen},
    /** screen area free for bubbles, in px */
    safe(){const u=unit(),r=root.getBoundingClientRect(),b=ui.bar.rect();return {l:16*u,t:16*u,r:r.width-16*u,b:(b?b.top:r.height)-10*u}},
    /** boxes a bubble must not cover */
    obstacles(b){const out=[];const add=r=>r&&r.width&&out.push({l:r.left,t:r.top,r:r.right,b:r.bottom});
      for(const p of [ui.cards,ui.score,ui.caption,ui.writing,ui.cover,ui.final])add(p.rect());[...ui.verbs.rects(),...ui.leader.rects()].forEach(add);
      return out.concat(ui.bubble.rects(b))},
  };
  ui.loading=makeLoading(ctx);ui.cover=makeCover(ctx);ui.caption=makeCaption(ctx);ui.invite=makeInvite(ctx);ui.cards=makeCards(ctx);ui.score=makeScore(ctx);
  ui.verbs=makeVerbs(ctx);ui.leader=makeLeader(ctx);ui.writing=makeWriting(ctx);ui.final=makeFinal(ctx);ui.bubble=makeBubbles(ctx);ui.bar=makeBar(ctx);
  ui.pen=createPen(ink,{onchange:on=>ui.bar.ink(on)});gate.ink=ui.pen;
  ui.cover.el.parentNode.append(ui.bubble.layer);

  let last=performance.now();
  /** call once per frame (after the camera moved) */
  ui.update=dt=>{const t=performance.now();if(!(dt>0))dt=Math.min(.1,(t-last)/1000);last=t;ui.bubble.update(dt);ui.writing.update()};
  /** + hides every component of a slide (bar and score stay unless all=true) */
  ui.clear=async({all=false}={})=>{ui.pen.clear();await Promise.all([ui.cover,ui.caption,ui.invite,ui.cards,ui.verbs,ui.leader,ui.writing,ui.final].map(p=>p.hide()).concat(ui.bubble.hideAll(),all?ui.score.hide():null))};
  /** + free picture area {x,y,w,h} in CSS px (for engine.camera.shift) */
  ui.free=()=>{const r=root.getBoundingClientRect(),land=r.width>r.height;let x0=0,x1=r.width,y0=0,y1=ui.bar.rect()?.top??r.height;
    for(const q of [ui.cards.rect(),ui.verbs.rect(),ui.leader.rect(),ui.writing.rect(),ui.cover.rect(),ui.final.rect()]){if(!q||!q.width)continue;if(land){(q.left+q.right)/2>r.width/2?x1=Math.min(x1,q.left):x0=Math.max(x0,q.right)}else{(q.top+q.bottom)/2>r.height/2?y1=Math.min(y1,q.top):y0=Math.max(y0,q.bottom)}}
    return {x:x0,y:y0,w:Math.max(0,x1-x0),h:Math.max(0,y1-y0)}};

  addEventListener('resize',()=>setTimeout(()=>{ui.bubble.remeasure();seals()},120));
  addEventListener('keydown',e=>{if(e.repeat||e.metaKey||e.ctrlKey)return;                      // clicker / keyboard
    if(e.key==='ArrowRight'||e.key==='PageDown')ui.bar.key('next');else if(e.key==='ArrowLeft'||e.key==='PageUp')ui.bar.key('back')});
  return ui;
}
export default createUI;
