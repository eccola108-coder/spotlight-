// bubble.js — speech bubbles: a card with a soft tail that follows the mouth. The body stays calm (it only follows slow
// moves), avoids cards, panels, other bubbles, the screen edge and the speaker's face.
import {h,svg,words,typo,anim,writeOn,unit,clamp,calm,wait} from './dom.js';

const area=(a,b)=>Math.max(0,Math.min(a.r,b.r)-Math.max(a.l,b.l))*Math.max(0,Math.min(a.b,b.b)-Math.max(a.t,b.t));

/** outline of the bubble (0,0,w,h) with one tail; tail = {side:'l|r|t|b', at, tx, ty, bw} in local px */
export function outline(w,ht,r,t){
  const horn=(ax,ay,bx,by,nx,ny)=>{                                         // from base point a to tip to base point b
    const dx=bx-ax,dy=by-ay,mx=(ax+bx)/2,my=(ay+by)/2,vx=t.tx-mx,vy=t.ty-my;
    const f=(x)=>x.toFixed(1);
    return `L${f(ax)} ${f(ay)}C${f(ax+dx*.34)} ${f(ay+dy*.34)} ${f(mx+vx*.42-dx*.09+nx*Math.hypot(vx,vy)*.1)} ${f(my+vy*.42-dy*.09+ny*Math.hypot(vx,vy)*.1)} ${f(t.tx)} ${f(t.ty)}`+
           `C${f(mx+vx*.42+dx*.09+nx*Math.hypot(vx,vy)*.1)} ${f(my+vy*.42+dy*.09+ny*Math.hypot(vx,vy)*.1)} ${f(bx-dx*.34)} ${f(by-dy*.34)} ${f(bx)} ${f(by)}`;
  };
  const q=t?t.bw/2:0,s=t?.side,a=t?.at,A=(x,y)=>`A${r} ${r} 0 0 1 ${x} ${y}`;
  return `M${r} 0`+(s==='t'?horn(a-q,0,a+q,0,0,-1):'')+`L${w-r} 0`+A(w,r)+(s==='r'?horn(w,a-q,w,a+q,1,0):'')+`L${w} ${ht-r}`+A(w-r,ht)+
    (s==='b'?horn(a+q,ht,a-q,ht,0,1):'')+`L${r} ${ht}`+A(0,ht-r)+(s==='l'?horn(0,a+q,0,a-q,-1,0):'')+`L0 ${r}`+A(r,0)+'Z';
}

export function makeBubbles(ctx){
  const layer=h('div.bubbles',{'aria-live':'polite'});ctx.scene.append(layer);const map=new Map();
  const NAMES={leader:'',a:'Team A',b:'Team B'};

  function candidates(a,b,u){
    const R=(a.r??b.radius??62)*(a.r?1:u),g=R+34*u,{w,h:H}=b,c=[];
    for(const s of b.side==='left'?['left','right']:['right','left'])for(const k of [.78,.5,1.05,.25,1.5])
      c.push({x:s==='right'?a.x+g:a.x-g-w,y:a.y-H*k,cost:(s===b.side?0:46)+Math.abs(k-.78)*16});
    for(const k of [.3,.7,.5,.1,.9])c.push({x:a.x-w*k,y:a.y-R*1.35-34*u-H,cost:58+Math.abs(k-.5)*10});
    for(const k of [.25,.75])c.push({x:a.x-w*k,y:a.y+R*1.5+40*u,cost:190});
    return c;
  }
  function choose(b,a){
    const u=ctx.unit(),V=ctx.safe(),R=(a.r??b.radius??62)*(a.r?1:u),face={l:a.x-R,r:a.x+R,t:a.y-R*1.25,b:a.y+R*.85},obs=ctx.obstacles(b);let best=null;
    for(const [i,c] of candidates(a,b,u).entries()){
      const x=clamp(c.x,V.l,Math.max(V.l,V.r-b.w)),y=clamp(c.y,V.t,Math.max(V.t,V.b-b.h)),box={l:x-8*u,t:y-8*u,r:x+b.w+8*u,b:y+b.h+8*u},A=b.w*b.h;let cost=c.cost;
      cost+=1500*area(box,face)/A+(area(box,face)>0?120:0);
      for(const o of obs){const k=area(box,o)/A;if(k>0)cost+=150+1400*k}
      const nx=clamp(a.x,x,x+b.w),ny=clamp(a.y,y,y+b.h);cost+=Math.hypot(nx-a.x,ny-a.y)/u*.35;
      if(b.x!=null)cost+=Math.hypot(x-b.x,y-b.y)/u*.12;
      if(!best||cost<best.cost)best={x:x-a.x,y:y-a.y,cost,i};
    }
    return best;
  }
  function layout(b,dt){
    const a=b.anchor?.();const off=!a||a.visible===false;b.el.classList.toggle('is-off',off);if(off)return;
    const u=ctx.unit(),V=ctx.safe(),t=performance.now();
    if(!b.slot)b.slot=choose(b,a);
    else if(t-b.tested>260){b.tested=t;const now=clash(b,a,b.slot);if(now>70){const n=choose(b,a);if(clash(b,a,n)<now-50)b.slot=n}}      // moves only when something is really in the way
    let tx=clamp(a.x+b.slot.x,V.l,Math.max(V.l,V.r-b.w)),ty=clamp(a.y+b.slot.y,V.t,Math.max(V.t,V.b-b.h));
    if(b.x==null){b.x=tx;b.y=ty}
    else{const d=Math.hypot(tx-b.x,ty-b.y),dead=9*u;                         // the body rests while the head only bobs
      if(d>dead||b.moving){b.moving=d>1.2;const k=1-Math.exp(-(dt||.016)*7);b.x+=(tx-b.x)*k;b.y+=(ty-b.y)*k}}
    b.el.style.transform=`translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px)`;
    // tail
    const r=b.r,cx=clamp(a.x-b.x,0,b.w),cy=clamp(a.y-b.y,0,b.h);let ax=a.x-b.x,ay=a.y-b.y;const dx=ax<0?-ax:ax>b.w?ax-b.w:0,dy=ay<0?-ay:ay>b.h?ay-b.h:0;
    const side=dx*1.15>=dy?(ax<b.w/2?'l':'r'):(ay<b.h/2?'t':'b'),bw=Math.min(30*u,(side==='l'||side==='r'?b.h:b.w)-2*r-6*u);
    const at=side==='l'||side==='r'?clamp(cy,r+bw/2+3*u,b.h-r-bw/2-3*u):clamp(cx,r+bw/2+3*u,b.w-r-bw/2-3*u);
    const ox=side==='l'?0:side==='r'?b.w:at,oy=side==='t'?0:side==='b'?b.h:at,L=Math.hypot(ax-ox,ay-oy)||1,len=Math.min(Math.max(16*u,L-12*u),104*u),px=ox+(ax-ox)/L*len,py=oy+(ay-oy)/L*len;
    if(b.sig&&b.sig[0]===side&&Math.abs(b.sig[1]-px)<.6&&Math.abs(b.sig[2]-py)<.6)return;b.sig=[side,px,py];
    const d=outline(b.w,b.h,r,{side,at,tx:px,ty:py,bw});b.face.setAttribute('d',d);b.shade.setAttribute('d',d);
    b.pop.style.transformOrigin=`${px.toFixed(0)}px ${py.toFixed(0)}px`;
  }
  function measure(b){                                                          // shrink the box to the real width of the wrapped lines
    const t=b.text,u=ctx.unit();t.style.width='';const rg=document.createRange();rg.selectNodeContents(t);let l=1e9,r=-1e9;for(const q of rg.getClientRects()){l=Math.min(l,q.left);r=Math.max(r,q.right)}
    if(r>l)t.style.width=Math.ceil(r-l+2)+'px';b.w=b.pop.offsetWidth;b.h=b.pop.offsetHeight;b.r=Math.min(24*u,b.h*.36);b.svg.setAttribute('viewBox',`0 0 ${b.w} ${b.h}`);b.sig=null;
  }

  const api={
    layer,
    async show(id,{text='',who='leader',label,anchor,side='right',type=true,radius}={}){
      const old=map.get(id);if(old){map.delete(id);drop(old,true)}
      const lab=label??NAMES[who]??'',p=h('p.bubble-text',words(text,{ing:/\?|ing\b/.test(text)&&who!=='leader'})),shade=svg('path.bubble-shade'),face=svg('path.bubble-face',{fill:'url(#paper-fill)',stroke:'url(#foil)'});
      const s=svg('svg.bubble-svg',{'aria-hidden':'true'},shade,face);
      const pop=h('div.bubble-pop',h('i.bubble-shadow'),s,who==='a'||who==='b'?h('i.seal.is-'+who):null,h('div.bubble-in',lab?h('div.bubble-label',typo(lab)):null,p));
      const el=h('div.bubble.is-'+who,{role:'status'},pop);layer.append(el);
      const b={id,el,pop,svg:s,face,shade,text:p,anchor,side,radius,tested:0,x:null,y:null,slot:null};
      map.set(id,b);measure(b);layout(b,0);
      anim(pop,[{opacity:0,transform:'scale(.82)'},{opacity:1,offset:.55},{opacity:1,transform:'none'}],{dur:360});
      if(lab)anim(pop.querySelector('.bubble-label'),[{opacity:0},{opacity:1}],{delay:160});
      if(type&&!calm())await writeOn(p,{delay:200,gap:95});else await wait(calm()?120:320);
      return map.get(id)===b;
    },
    async hide(id){const b=map.get(id);if(!b)return;map.delete(id);await drop(b)},
    async hideAll(){const l=[...map.values()];map.clear();await Promise.all(l.map(b=>drop(b)))},
    remeasure(){for(const b of map.values()){measure(b);b.slot=null;b.x=null}},
    rects(except){return [...map.values()].filter(b=>b!==except&&b.x!=null).map(b=>({l:b.x,t:b.y,r:b.x+b.w,b:b.y+b.h}))},
    update(dt){for(const b of map.values())layout(b,dt)},
    get count(){return map.size},
  };
  /** how much slot n collides with the face, cards, panels or other bubbles */
  function clash(b,a,n){
    const u=ctx.unit(),V=ctx.safe(),A=b.w*b.h,l=clamp(a.x+n.x,V.l,Math.max(V.l,V.r-b.w)),t=clamp(a.y+n.y,V.t,Math.max(V.t,V.b-b.h)),box={l,t,r:l+b.w,b:t+b.h},R=(a.r??b.radius??62)*(a.r?1:u);
    let c=1500*area(box,{l:a.x-R,r:a.x+R,t:a.y-R*1.25,b:a.y+R*.85})/A;for(const o of ctx.obstacles(b)){const k=area(box,o)/A;if(k>0)c+=60+1400*k}return c;
  }
  async function drop(b,fast){await anim(b.pop,[{opacity:1,transform:'none'},{opacity:0,transform:'scale(.92)'}],{dur:fast?120:190,ease:'in',hold:true});b.el.remove()}
  return api;
}
