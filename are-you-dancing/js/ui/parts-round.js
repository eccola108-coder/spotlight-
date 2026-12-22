// parts-round.js — everything used while guessing: invitation, question cards, score.
import {h,svg,words,typo,anim,enter,leave,writeOn,draw,fit,wait,calm,EASE} from './dom.js';
import {paper} from './shapes.js';
import {icon,emblem,hasEmblem} from './icons.js';
import {tap} from './touch.js';

/** “Are you blowing out the candles?” → head “Are you”, tail “*blowing* out the candles?” with the ending -ing coloured */
export function question(text){
  const t=typo(text),m=t.match(/^((?:Are|Is|Am)\s+\S+)\s+(.+)$/);
  const mark=s=>s.replace(/^(\S*?ing)(\W*)/,'*$1*$2').replace(/^(\S*?ing)(\W*)$/,'*$1*$2');
  return m?[h('span.q-head',words(m[1])),' ',h('span.q-tail',words(mark(m[2]),{ing:true}))]:[h('span.q-tail',words(t))];
}

// ————— arch invitation —————
export function makeInvite(ctx){
  const el=h('section.invite',{hidden:true,'aria-live':'polite'});ctx.scene.append(el);let run=0;
  const kind=t=>{t=t.toLowerCase();for(const [k,re] of [['birthday',/birth/],['wedding',/wedd/],['concert',/concert|music/],['costume',/costume|mask|fancy/],['newyear',/new\s*year/]])if(re.test(t))return k;return hasEmblem(t)?t:'party'};
  return {
    el,
    async show({event='',line='',kicker='You are invited to',id}={}){
      const my=++run,k=id&&hasEmblem(id)?id:kind(event);
      const em=emblem(k),title=h('h2.invite-event',words(event)),kick=h('p.invite-kick',typo(kicker)),say=line?h('p.invite-line',words('“'+typo(line).replace(/^[“"]|[”"]$/g,'')+'”')):null;
      const card=h('div.invite-card',h('div.invite-in',em,kick,title,h('i.rule-orn'),say));
      el.replaceChildren(card);el.hidden=false;el.dataset.event=k;
      paper(card,{shape:'arch',rise:'round',r:14,rules:[12,18],mat:12,matSize:26});
      fit(title,title,{min:.6});
      [...em.querySelectorAll('[pathLength]')].forEach((p,i)=>{p.style.strokeDasharray='1';if(!p.classList.contains('dots'))draw(p,{dur:620,delay:260+i*45})});
      enter(card,{y:46,rot:-1.6,scale:.97,dur:620});
      enter(kick,{y:8,delay:300});enter(title,{y:14,delay:380,dur:480});if(say)writeOn(say,{delay:760,gap:90});
      await wait(calm()?200:900);return my===run;
    },
    async hide(){run++;const c=el.firstElementChild;if(el.hidden||!c)return;await leave(c,{y:-26,scale:1.03,dur:300});el.hidden=true;el.replaceChildren()},
  };
}

// ————— four arch cards —————
export function makeCards(ctx){
  const el=h('div.cards',{hidden:true,role:'group','aria-label':'Questions'});ctx.scene.append(el);
  const map=new Map();let locked=false,run=0;
  const api={
    el,
    async show(list,{turn}={}){
      const my=++run;map.clear();locked=false;el.replaceChildren();el.dataset.n=list.length;el.hidden=false;
      if(turn&&!ctx.ui.score.el.hidden)ctx.ui.score.set({turn});
      list.forEach((q,i)=>{                                                    // always in the order given
        const st=h('span.qcard-top',h('b.qcard-n',String(i+1)),h('span.qcard-ico',icon('tick','tick'),icon('cross','cross')));
        const c=h('button.qcard',{type:'button','data-id':q.id,'aria-label':typo(q.text)},st,h('span.qcard-text',question(q.text)));
        el.append(c);const p=paper(c,{shape:'arch',rise:(w,ht)=>Math.min(w/2,ht*.4),r:11,rules:[7,11]});
        tap(c,()=>{if(locked||c.dataset.state)return;ctx.sound.tap();ctx.emit('pick',q.id)});
        map.set(q.id,{c,p,text:c.querySelector('.qcard-text')});
      });
      api.fit();
      await Promise.all([...map.values()].map(({c},i)=>enter(c,{y:34,scale:.96,dur:480,delay:60+i*70})));
      return my===run;
    },
    /** one common text size for all cards */
    fit(){let k=1;for(const {text} of map.values()){text.style.fontSize='';k=Math.min(k,fit(text,text,{min:.6,step:.03}))}
      for(const {text} of map.values()){text.style.fontSize='';if(k<1)text.style.fontSize=parseFloat(getComputedStyle(text).fontSize)*k+'px'}},
    async mark(id,state){
      const it=map.get(id);if(!it)return;const {c,p}=it;if(c.dataset.state===state)return;
      c.dataset.state=state;c.setAttribute('aria-disabled','true');
      if(state==='wrong'){
        ctx.sound.wrong();draw(p.mark,{dur:300});
        await anim(c,[0,-7,6,-4,2,0].map(x=>({transform:`translateX(${x*ctx.unit()}px)`})),{dur:380,ease:'lin'});
        await wait(260);c.classList.add('is-used');
      }else if(state==='right'){
        ctx.sound.right();for(const o of map.values())if(o.c!==c)o.c.classList.add('is-rest');
        c.classList.add('is-right');draw(p.mark,{dur:640});draw(c.querySelector('.tick path'),{dur:360,delay:260});
        await wait(calm()?200:760);
      }
    },
    lock(on=true){locked=on;el.classList.toggle('is-locked',on)},
    rect(){return el.hidden?null:el.getBoundingClientRect()},
    async hide(){run++;if(el.hidden)return;await Promise.all([...map.values()].map(({c},i)=>leave(c,{y:18,dur:200,delay:i*28})));el.hidden=true;el.replaceChildren();map.clear()},
  };
  addEventListener('resize',()=>setTimeout(()=>el.hidden||api.fit(),80));
  return api;
}

// ————— score: two wax seals on a strip of card, a satin ribbon marks whose turn it is —————
export function makeScore(ctx){
  const num=()=>h('b.tnum',h('span','0')),A=num(),B=num(),ribbon=h('i.turn',h('span','Your turn'));
  const strip=h('div.score-strip',
    h('div.team.is-a',h('i.seal.is-a'),h('span.tname','Team A'),A),h('i.score-sep'),h('div.team.is-b',B,h('span.tname','Team B'),h('i.seal.is-b')));
  const el=h('div.score',{hidden:true,'aria-live':'polite'},strip,ribbon);ctx.scene.append(el);
  paper(strip,{shape:'round',r:16,rules:[5,8.5]});
  const st={a:0,b:0,turn:null};
  function roll(box,v){
    const o=box.firstElementChild;if(o.textContent===String(v))return false;const nn=h('span',String(v));box.append(nn);
    anim(o,[{transform:'none',opacity:1},{transform:'translateY(-70%)',opacity:0}],{dur:260,ease:'in',hold:true}).then(()=>o.remove());
    anim(nn,[{transform:'translateY(70%)',opacity:0},{transform:'none',opacity:1}],{dur:380,delay:170});return true;
  }
  const stamp=k=>anim(strip.querySelector('.seal.is-'+k),[{transform:'none'},{transform:'scale(1.22) rotate(-8deg)',offset:.35},{transform:'scale(.95)',offset:.7},{transform:'none'}],{dur:560,ease:'io'});
  const api={
    el,
    set({a,b,turn}={}){
      if(a!=null){st.a=a;if(roll(A,a))stamp('a')}if(b!=null){st.b=b;if(roll(B,b))stamp('b')}
      if(turn!==undefined)st.turn=turn;el.dataset.turn=st.turn||'';
      strip.setAttribute('aria-label',`Team A ${st.a}, Team B ${st.b}`+(st.turn?`. Team ${st.turn.toUpperCase()}’s turn`:''));
    },
    get(){return {...st}},
    async show(v={}){const was=el.hidden;if(was){A.firstElementChild.textContent=v.a??st.a;B.firstElementChild.textContent=v.b??st.b;el.hidden=false}api.set(v);if(was)await enter(el,{y:-22,dur:460})},
    rect(){return el.hidden?null:el.getBoundingClientRect()},
    async hide(){await leave(el,{y:-16})},
  };
  return api;
}
