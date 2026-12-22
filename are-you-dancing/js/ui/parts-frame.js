// parts-frame.js — the parts around the game: loading arch, cover, caption, finale, bottom bar.
import {h,svg,words,typo,anim,enter,leave,writeOn,draw,fit,wait,calm} from './dom.js';
import {paper,arch} from './shapes.js';
import {icon} from './icons.js';
import {tap,gate} from './touch.js';

const pill=(label,ico,cls='',after=true)=>h('button.btn.is-pill'+(cls?'.'+cls:''),{type:'button'},after?null:ico&&icon(ico),h('span',label),after?ico&&icon(ico):null);

/** “Are you dancing?” → last word set in italic, unless the author marked *words* himself */
const titleWords=t=>words(t.includes('*')?t:t.replace(/(\S+?)([?!.]?)$/,'*$1$2*'));

// ————— loading: a brass arch is drawn as the files arrive; the title is readable from the first moment —————
export function makeLoading(ctx){
  let el=document.getElementById('loading'),shown=!!el,arc,p=0,seen=0;
  function build(){
    if(!el){el=h('div.loading',{id:'loading'});document.body.append(el)}
    if(!el.querySelector('.loading-in'))el.append(h('div.loading-in',h('p.loading-title',titleWords('Are you dancing?')),h('p.loading-sub','The party is getting ready')));
    if(!arc){const w=100,ht=138,d=arch(w,ht,{rise:50,r:2,d:.8}),q=svg('svg.loading-arch',{viewBox:`0 0 ${w} ${ht}`,'aria-hidden':'true'},svg('path.is-track',{d}),svg('path.is-line',{d:half(w,ht,-1),pathLength:1}),svg('path.is-line',{d:half(w,ht,1),pathLength:1}));
      el.querySelector('.loading-in').prepend(q);arc=[...q.querySelectorAll('.is-line')];arc.forEach(a=>a.setAttribute('stroke','url(#foil)'))}
  }
  // both halves rise from the floor and meet at the crown
  const half=(w,ht,s)=>{const m=.8,x=s<0?m:w-m,r=w/2-m;return `M${w/2} ${ht-m}H${x}V${50}A${r} ${r} 0 0 ${s<0?1:0} ${w/2} ${m}`};
  return {
    show(v=0){build();el.hidden=false;shown=true;p=Math.max(p,Math.min(1,v));if(v===0)p=0;seen||(seen=performance.now());
      for(const a of arc)a.style.strokeDashoffset=1-(.02+.98*p);el.setAttribute('aria-label',`Loading ${Math.round(p*100)}%`)},
    async hide(){if(!shown||!el)return;for(const a of arc||[])a.style.strokeDashoffset=0;await wait(calm()?60:420);
      const i=el.querySelector('.loading-in');anim(i,[{opacity:1,transform:'none'},{opacity:0,transform:'scale(1.12)'}],{dur:460,ease:'in',hold:true});
      await anim(el,[{opacity:1},{opacity:1,offset:.3},{opacity:0}],{dur:700,ease:'io',hold:true});el.hidden=true;shown=false;p=0},
    get el(){return el},
  };
}

// ————— cover —————
export function makeCover(ctx){
  const el=h('section.cover',{hidden:true});ctx.scene.append(el);let run=0;
  return {
    el,
    async show({kicker='',title='Are you dancing?',sub='',button='Start'}={}){
      const my=++run,k=kicker?h('p.cover-kick',words(kicker)):null,t=h('h1.cover-title',titleWords(title)),s=sub?h('p.cover-sub',words(sub)):null,b=pill(button,'next','is-start');
      const card=h('div.cover-card',h('div.cover-in',k,t,h('i.rule-orn'),s,b));el.replaceChildren(card);el.hidden=false;
      paper(card,{shape:'arch',rise:'round',r:16,rules:[14,20],mat:14,matSize:30});
      tap(b,()=>{ctx.sound.tap();ctx.emit('start')},{again:900});
      enter(card,{y:60,rot:-1.2,scale:.98,dur:760});if(k)enter(k,{y:10,delay:300});
      [...t.querySelectorAll('.w')].forEach((w,i)=>anim(w,[{opacity:0,transform:'translateY(.35em) rotate(3deg)'},{opacity:1,transform:'none'}],{dur:620,delay:380+i*130}));
      if(s)enter(s,{y:10,delay:820});await enter(b,{y:14,delay:940});return my===run;
    },
    async hide(){run++;const c=el.firstElementChild;if(el.hidden||!c)return;await leave(c,{y:40,scale:.98,dur:320});el.hidden=true;el.replaceChildren()},
    rect(){return el.hidden||!el.firstElementChild?null:el.firstElementChild.getBoundingClientRect()},
  };
}

// ————— caption: instruction / book text —————
export function makeCaption(ctx){
  const el=h('section.caption',{hidden:true,'aria-live':'polite'});ctx.scene.append(el);let run=0,card=null;
  const html=s=>{const d=h('div',{html:s}),w=n=>{for(const c of [...n.childNodes])c.nodeType===3?c.replaceWith(words(c.data)):w(c)};w(d);return [...d.childNodes]};
  return {
    el,
    /** place: 'top' (default) | 'bottom' | 'left' | 'right' */
    async show({text,html:raw,step,steps,place='top',title,write=false}={}){
      const my=++run,first=!card;
      const body=h('div.caption-text',raw!=null?html(raw):words(text||'')),head=title?h('h2.caption-title',words(title)):null;
      const pips=steps?h('div.pips',{'aria-label':`Step ${step} of ${steps}`},Array.from({length:steps},(_,i)=>h('i'+(i+1===step?'.is-on':i+1<step?'.is-done':'')))):null;
      if(card&&el.dataset.place!==place){await leave(card,{y:-12});if(my!==run)return false}
      const old=card,next=h('div.caption-card',h('div.caption-in',head,body,pips));el.dataset.place=place;
      el.append(next);card=next;el.hidden=false;paper(next,{shape:'plaque',c:20,rules:[8,12.5]});
      if(old){old.classList.add('is-old');anim(old,[{opacity:1},{opacity:0}],{dur:200,hold:true}).then(()=>old.remove());anim(next,[{opacity:0},{opacity:1}],{dur:260,delay:120});enter(body,{y:8,dur:360,delay:140})}
      else await enter(next,{y:place==='bottom'?24:-24,dur:480});
      if(write)await writeOn(body,{gap:70});return my===run;
    },
    rect(){return el.hidden||!card?null:card.getBoundingClientRect()},
    async hide(){run++;if(el.hidden||!card)return;const c=card;card=null;await leave(c,{y:-14});if(!card){el.hidden=true;el.replaceChildren()}},
  };
}

// ————— finale —————
export function makeFinal(ctx){
  const el=h('section.final',{hidden:true,'aria-live':'polite'});ctx.scene.append(el);let run=0;
  return {
    el,
    async show({a=0,b=0,title,sub}={}){
      const my=++run,win=a>b?'a':b>a?'b':null,t=h('h1.final-title',words(title||(win?`Team ${win.toUpperCase()} *wins!*`:'It’s a *draw!*')));
      const side=(k,v)=>h('div.final-team.is-'+k+(win===k?'.is-win':''),h('i.seal.is-'+k),h('span.tname','Team '+k.toUpperCase()),h('b.tnum',h('span',String(v))));
      const btn=pill('Play again','again','is-start',true),teams=h('div.final-teams',side('a',a),h('i.score-sep'),side('b',b)),s=sub?h('p.final-sub',words(sub)):null;
      const card=h('div.final-card',h('div.final-in',t,teams,s,btn));el.replaceChildren(card);el.hidden=false;
      paper(card,{shape:'arch',rise:'round',r:16,rules:[13,19],mat:13,matSize:28});
      tap(btn,()=>{ctx.sound.tap();ctx.emit('start')},{again:900});
      enter(card,{y:60,rot:1,scale:.97,dur:700});enter(t,{y:16,delay:300,dur:520});
      [...teams.querySelectorAll('.final-team')].forEach((n,i)=>enter(n,{y:18,delay:460+i*110}));if(s)enter(s,{y:8,delay:700});await enter(btn,{y:12,delay:760});return my===run;
    },
    rect(){return el.hidden||!el.firstElementChild?null:el.firstElementChild.getBoundingClientRect()},
    async hide(){run++;const c=el.firstElementChild;if(el.hidden||!c)return;await leave(c,{y:30,dur:300});el.hidden=true;el.replaceChildren()},
  };
}

// ————— bottom bar —————
export function makeBar(ctx){
  const round=(ico,label,cls='')=>h('button.btn.is-round'+(cls?'.'+cls:''),{type:'button','aria-label':label,title:label},icon(ico));
  const back=round('back','Back','b-back'),again=pill('Again','again','b-again',false),pen=round('pen','Red pen','b-pen'),erase=pill('Erase','erase','b-erase',false),next=pill('Next','next','b-next');
  const fillp=h('i.track-fill'),track=h('div.track',{role:'progressbar','aria-label':'Progress','aria-valuemin':0,'aria-valuemax':100},fillp);
  const el=h('nav.bar',{'data-noink':true,'aria-label':'Slides'},h('div.bar-l',back,again),track,h('div.bar-r',erase,pen,next));ctx.root.append(el);
  const vis=(b,on)=>{if(b.classList.contains('is-gone')!==!on){b.classList.toggle('is-gone',!on);b.inert=!on}};
  erase.classList.add('is-gone');erase.inert=true;
  const go=(b,ev)=>()=>{if(b.inert||el.hidden)return;ctx.sound.tap();ctx.pen.clear();if(b===next)next.classList.remove('is-pulse');ctx.emit(ev)};
  const goBack=go(back,'back'),goNext=go(next,'next');
  tap(back,goBack,{again:500});tap(again,go(again,'again'),{again:500});tap(next,goNext,{again:700});
  tap(pen,()=>{gate.fingerInk=!gate.fingerInk;pen.classList.toggle('is-on',gate.fingerInk);pen.setAttribute('aria-pressed',gate.fingerInk);ctx.sound.tap()});
  tap(erase,()=>{ctx.pen.clear()});
  return {
    el,
    set({back:b,next:n,again:a,progress}={}){
      if(b!==undefined)vis(back,!!b);if(a!==undefined)vis(again,!!a);
      if(n!==undefined){vis(next,!!n);next.classList.toggle('is-pulse',n==='pulse')}
      if(progress!==undefined){fillp.style.transform=`scaleX(${Math.max(0,Math.min(1,progress))})`;track.setAttribute('aria-valuenow',Math.round(progress*100))}
    },
    ink(on){vis(erase,on)},
    key(k){k==='next'?goNext():goBack()},
    async show(){if(el.hidden)await enter(el,{y:30})},async hide(){await leave(el,{y:30})},
    rect:()=>el.hidden?null:el.getBoundingClientRect(),
  };
}
