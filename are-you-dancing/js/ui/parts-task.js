// parts-task.js — verb workbench, “You are the Leader!” panel, writing sheet.
import {h,svg,words,typo,anim,enter,leave,writeOn,draw,fit,wait,calm,frame} from './dom.js';
import {paper} from './shapes.js';
import {icon,emblem,hasEmblem} from './icons.js';
import {tap,hold} from './touch.js';

/** dance+dancing → {keep:'danc',drop:'e',add:'',}; put+putting → {keep:'put',drop:'',add:'t'} */
export function spelling(verb,ing){
  const stem=ing.replace(/ing$/,'');let i=0;while(i<verb.length&&i<stem.length&&verb[i]===stem[i])i++;
  return {keep:verb.slice(0,i),drop:verb.slice(i),add:stem.slice(i)};
}

// ————— verbs —————
export function makeVerbs(ctx){
  const el=h('section.verbs',{hidden:true});ctx.scene.append(el);let list=[],bench,tray,run=0,cur=null;const toks=new Map();
  function line(v){
    const s=spelling(v.verb,v.ing);
    const stem=h('span.vb-stem',s.keep,s.add?h('span.vb-add',s.add):null,s.drop?h('span.vb-drop',s.drop):null),ing=h('span.vb-ing','ing');
    const q=h('p.vb-q',{'aria-label':typo(`Are you ${v.ing}${v.rest?' '+v.rest:''}?`)},h('span.vb-are','Are you'),' ',h('span.vb-verb',stem,ing,v.rest?null:h('span.vb-mark','?')),v.rest?[' ',h('span.vb-rest',typo(v.rest),h('span.vb-mark','?'))]:null);
    const rule=h('p.vb-rule',h('span',v.verb),s.drop?h('span.vb-op.is-drop','– '+s.drop):null,s.add?h('span.vb-op.is-add','+ '+s.add):null,h('span.vb-op.is-ing','+ ing'));
    return {q,rule,s,stem,ing};
  }
  const api={
    el,
    async show(items){
      const my=++run;list=items;toks.clear();cur=null;
      bench=h('div.bench',h('div.bench-in',h('p.vb-q.is-empty',h('span.vb-are','Are you'),' ',h('span.vb-gap','…ing'),h('span.vb-mark','?'))),h('div.bench-ans',{'aria-live':'polite'}));
      tray=h('div.tray',items.map(v=>{const b=h('button.vtok',{type:'button','data-id':v.id},h('span',typo(v.verb+(v.rest?' '+v.rest:''))));toks.set(v.id,b);tap(b,()=>{ctx.sound.tap();ctx.emit('verb',v.id)});return b}));
      el.replaceChildren(bench,tray);el.dataset.n=items.length>9?'many':'few';el.hidden=false;paper(bench,{shape:'plaque',c:22,bump:16,bw:190,rules:[9,14]});
      enter(bench,{y:-24,dur:520});await Promise.all([...toks.values()].map((b,i)=>enter(b,{y:18,dur:380,delay:160+i*32})));return my===run;
    },
    /** assembles “Are you danc·ing?” and shows what happens to the spelling */
    async build(id){
      const v=list.find(x=>x.id===id);if(!v)return;const my=++run;cur=v;for(const [k,b] of toks){b.classList.toggle('is-on',k===id);if(k===id)b.classList.add('is-done')}
      const box=bench.querySelector('.bench-in'),ans=bench.querySelector('.bench-ans');anim(ans,[{opacity:1},{opacity:0}],{dur:140});ans.replaceChildren();
      const L=line(v);box.replaceChildren(L.q,L.rule);fit(L.q,box,{min:.55,step:.03});const u=ctx.unit(),S=L.stem,I=L.ing,add=S.querySelector('.vb-add'),dropL=S.querySelector('.vb-drop');
      if(calm()){dropL&&(dropL.hidden=true);return}
      const mark=L.q.querySelector('.vb-mark'),rest=L.q.querySelector('.vb-rest'),ops=[...L.rule.children],gap=dropL?dropL.getBoundingClientRect().width:0,iw=I.getBoundingClientRect().width;
      // 1 the plain verb  2 the letter that goes / the letter that doubles  3 -ing slides in  4 the question mark
      const tail=[rest||mark].filter(Boolean);tail.forEach(n=>n.style.opacity=0);I.style.opacity=0;if(add){add.style.opacity=0}ops.slice(1).forEach(o=>o.style.opacity=0);
      enter(L.q.querySelector('.vb-are'),{x:-18,y:0,dur:360});anim(ops[0],[{opacity:0},{opacity:1}],{dur:300,delay:120});
      await enter(S,{y:16,dur:400,delay:120});if(my!==run)return;await wait(260);if(my!==run)return;
      if(dropL){ctx.sound.tap();ops[1].style.opacity='';enter(ops[1],{y:6,dur:300});dropL.classList.add('is-out');
        await anim(dropL,[{transform:'none',opacity:1},{transform:`translate(${4*u}px,${-10*u}px) rotate(10deg)`,opacity:1,offset:.35},{transform:`translate(${16*u}px,${58*u}px) rotate(48deg)`,opacity:0}],{dur:640,ease:'io',hold:true});if(my!==run)return}
      if(add){ctx.sound.tap();add.style.opacity='';ops[1].style.opacity='';enter(ops[1],{y:6,dur:300});await anim(add,[{opacity:0,transform:`translateX(${-14*u}px) scale(.8)`},{opacity:1,transform:'none'}],{dur:420});if(my!==run)return}
      if(dropL){dropL.hidden=true}
      const last=ops.at(-1);last.style.opacity='';enter(last,{y:6,dur:300});I.style.opacity='';ctx.sound.tap();
      await anim(I,[{opacity:0,transform:`translateX(${(gap||0)+90*u}px)`},{opacity:1,offset:.4},{opacity:1,transform:'none'}],{dur:460});if(my!==run)return;
      tail.forEach((n,i)=>{n.style.opacity='';enter(n,{x:10,y:0,dur:340,delay:i*80})});await wait(300);return my===run;
    },
    async answer(kind){
      const ans=bench?.querySelector('.bench-ans');if(!ans)return;if(!kind){ans.replaceChildren();return}
      const yes=kind==='yes',p=h('p.vb-ans.is-'+(yes?'yes':'no'),icon(yes?'tick':'cross','a-ico'),h('span',words(yes?'Yes, I am.':"No, I'm not.")));
      ans.replaceChildren(p);ans.style.opacity='';p.querySelectorAll('.a-ico path').forEach((q,i)=>draw(q,{dur:300,delay:120+i*120}));enter(p,{y:12,dur:380});await writeOn(p.lastChild,{gap:110,delay:80});
    },
    done(id){toks.get(id)?.classList.add('is-done')},
    rect(){return el.hidden?null:el.getBoundingClientRect()},
    rects(){return el.hidden?[]:[bench,tray].map(n=>n.getBoundingClientRect())},
    async hide(){run++;if(el.hidden)return;leave(tray,{y:18});await leave(bench,{y:-18});el.hidden=true;el.replaceChildren()},
  };
  return api;
}

// ————— you are the Leader —————
export function makeLeader(ctx){
  const el=h('section.leader',{hidden:true});ctx.scene.append(el);let box,body,run=0,tm=0,secretText='',pts={a:0,b:0},chosen=null,refs={};
  const kind=e=>e.emblem||(hasEmblem(e.id)?e.id:'party');
  function pointBtn(k){
    const plus=h('button.pt-plus',{type:'button','aria-label':`Team ${k.toUpperCase()} plus one`},h('i.seal.is-'+k),h('span','Team '+k.toUpperCase()),h('b','+1')),minus=h('button.pt-minus.is-gone',{type:'button','aria-label':`Team ${k.toUpperCase()} minus one`},icon('minus'));
    tap(plus,()=>{pts[k]++;minus.classList.remove('is-gone');ctx.sound.right();ctx.emit('point',k,1)});tap(minus,()=>{if(pts[k]<=0)return;pts[k]--;minus.classList.toggle('is-gone',pts[k]<=0);ctx.sound.tap();ctx.emit('point',k,-1)});
    return h('div.pt.is-'+k,plus,minus);
  }
  const api={
    el,
    async show({events=[],title='You are the *Leader!*',ask='Choose an event.',points=true}={}){
      const my=++run;pts={a:0,b:0};chosen=null;stop();
      const evs=h('div.evs',{'data-n':events.length},events.map(e=>{const b=h('button.ev',{type:'button','data-id':e.id},emblem(kind(e)),h('span',words(e.title)));tap(b,()=>{ctx.sound.tap();api.choose(e.id);ctx.emit('event',e.id)});return b}));
      body=h('div.leader-body',evs);refs={evs,head:h('h2.leader-title',words(title)),ask:h('p.leader-ask',words(ask))};
      box=h('div.leader-card',h('div.leader-in',refs.head,refs.ask,body));refs.points=points?h('div.pts',pointBtn('a'),pointBtn('b')):null;
      el.replaceChildren(box,refs.points||'');el.hidden=false;delete el.dataset.phase;paper(box,{shape:'plaque',c:22,bump:18,bw:200,rules:[9,14]});if(refs.points)refs.points.hidden=true;
      enter(box,{y:34,dur:520});await Promise.all([...evs.children].map((b,i)=>enter(b,{y:16,dur:360,delay:220+i*50})));return my===run;
    },
    choose(id){chosen=id;for(const b of refs.evs?.children||[])b.classList.toggle('is-on',b.dataset.id===id)},
    /** the secret card: press and hold the seal to read it, let go and it closes */
    async secret({text,title='Your secret action',tip='Press and hold to read.'}={}){
      if(!box)return;const my=++run;secretText=text;
      const front=h('div.sc-front',h('i.seal.is-q'),h('span',typo(tip))),back=h('div.sc-back',h('span.sc-small','You are…'),h('span.sc-text',words(text,{ing:true}))),card=h('button.sc',{type:'button','aria-label':'Secret card. Press and hold to read.'},h('span.sc-turn',back,front));
      hold(card,{down(){card.classList.add('is-open');ctx.sound.tap();ctx.emit('peek',true)},up(){card.classList.remove('is-open');ctx.emit('peek',false)}});
      card.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();card.classList.add('is-open');ctx.emit('peek',true)}});card.addEventListener('keyup',()=>{if(card.classList.contains('is-open')){card.classList.remove('is-open');ctx.emit('peek',false)}});
      const ring=h('div.ring',{hidden:true,role:'timer'},svg('svg',{viewBox:'0 0 120 120','aria-hidden':'true'},svg('circle.ring-track',{cx:60,cy:60,r:52}),svg('circle.ring-line',{cx:60,cy:60,r:52,pathLength:1,stroke:'url(#foil)'})),h('b','0'));
      await leave(body,{y:8,dur:180});if(my!==run)return;refs.head.replaceChildren(words(title));refs.ask.replaceChildren(words('Mime it. No words!'));body.replaceChildren(h('div.sc-row',card,ring));el.dataset.phase='secret';refs.ring=ring;
      enter(body,{y:14,dur:420});paper(front,{shape:'round',r:16,rules:[7,11]});paper(back,{shape:'round',r:16,rules:[7,11]});
      if(refs.points){refs.points.hidden=false;enter(refs.points,{y:18,dur:420,delay:160})}
      await wait(calm()?120:420);return my===run;
    },
    /** soft countdown ring; resolves true when it ran out, false when stopped */
    timer(sec){
      stop();const r=refs.ring;if(!r)return Promise.resolve(false);if(!sec){r.hidden=true;return Promise.resolve(false)}
      const line=r.querySelector('.ring-line'),num=r.querySelector('b');r.hidden=false;r.classList.remove('is-out');enter(r,{y:0,scale:.9,dur:360});
      const t0=performance.now();let lastN=null;
      return new Promise(res=>{const step=()=>{const left=Math.max(0,sec-(performance.now()-t0)/1000),n=Math.ceil(left);line.style.strokeDashoffset=1-left/sec;if(n!==lastN){num.textContent=n;if(n<=3&&n>0&&lastN!==null)ctx.sound.count();lastN=n}
        if(left<=0){tm=0;r.classList.add('is-out');res(true);return}tm=requestAnimationFrame(step)};stop.res=()=>res(false);step()});
    },
    rect(){return el.hidden||!box?null:box.getBoundingClientRect()},
    rects(){return el.hidden?[]:[box,refs.points].filter(n=>n&&!n.hidden).map(n=>n.getBoundingClientRect())},
    async hide(){run++;stop();if(el.hidden)return;if(refs.points)leave(refs.points,{y:16});await leave(box,{y:24});el.hidden=true;el.replaceChildren();box=null},
  };
  function stop(){if(tm){cancelAnimationFrame(tm);tm=0;stop.res?.()}}
  return api;
}

// ————— writing sheet —————
export function makeWriting(ctx){
  const el=h('section.writing',{hidden:true});ctx.scene.append(el);let sheet,lines,run=0,people=[],hot=new Map();
  const api={
    el,
    /** frames: sentence starters printed on the ruled lines, e.g. ["I’m at …","… is …ing."]; people: [{id,name,anchor}] = tappable name cards in the picture */
    async show({title='At the *party*',ask='',frames=[],lines:count,people:pp=[]}={}){
      const my=++run;people=pp;hot.clear();const n=Math.max(count||0,frames.length,4);
      lines=h('ol.wr-lines',Array.from({length:n},(_,i)=>h('li.wr-line',frames[i]?h('span.wr-hint',words(frames[i])):null)));
      sheet=h('div.wr-sheet',h('div.wr-in',h('h2.wr-title',words(title)),ask?h('p.wr-ask',words(ask)):null,lines));el.replaceChildren(sheet);el.hidden=false;paper(sheet,{shape:'plaque',c:22,bump:18,bw:200,rules:[9,14]});
      for(const p of pp){const b=h('button.person',{type:'button','data-id':p.id},h('span',typo(p.name)));tap(b,()=>{ctx.sound.tap();b.classList.add('is-done');ctx.emit('person',p.id)});el.append(b);hot.set(p.id,{b,p});enter(b,{y:12,dur:360,delay:420})}
      api.update();await enter(sheet,{y:30,dur:540});return my===run;
    },
    /** writes a sentence on the next free line */
    async sentence(text,{at}={}){
      if(!lines)return;let li=at!=null?lines.children[at]:[...lines.children].find(l=>!l.classList.contains('is-full'));if(!li){li=h('li.wr-line');lines.append(li)}
      li.classList.add('is-full');const s=h('span.wr-text',words(text,{ing:true}));const hint=li.querySelector('.wr-hint');if(hint)await anim(hint,[{opacity:1},{opacity:0}],{dur:160,hold:true});li.replaceChildren(s);
      await writeOn(s,{gap:120});
    },
    update(){for(const {b,p} of hot.values()){const a=p.anchor?.();b.classList.toggle('is-off',!a||a.visible===false);if(a)b.style.translate=`${a.x.toFixed(1)}px ${a.y.toFixed(1)}px`}},
    rect(){return el.hidden||!sheet?null:sheet.getBoundingClientRect()},
    async hide(){run++;if(el.hidden)return;for(const {b} of hot.values())leave(b,{});await leave(sheet,{y:24});el.hidden=true;el.replaceChildren();hot.clear();lines=null},
  };
  return api;
}
