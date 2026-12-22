// shapes.js — the stationery shapes of the deck (ARCH, SCALLOP, moulded PLAQUE) and paper(): turns any element into a
// sheet of letterpress paper with a real shadow and hairline brass rules that run parallel to its outline.
import {svg,h,unit} from './dom.js';

const n=v=>Math.round(v*100)/100;

/** window arch: elliptical head of height `rise`, soft lower corners r; d = inset (parallel rule) */
export function arch(w,ht,{rise=w/2,r=12,d=0}={}){
  rise=Math.min(rise,ht-r-2);const rx=w/2-d,ry=Math.max(1,rise-d),q=Math.max(.5,r-d*.7),R=w-d,B=ht-d;
  return `M${n(d)} ${n(rise)}A${n(rx)} ${n(ry)} 0 0 1 ${n(R)} ${n(rise)}V${n(B-q)}A${n(q)} ${n(q)} 0 0 1 ${n(R-q)} ${n(B)}H${n(d+q)}A${n(q)} ${n(q)} 0 0 1 ${n(d)} ${n(B-q)}Z`;
}
/** wall-panel plaque: concave corners c, optional arch rising from the middle of the top edge (bw wide, bump high) */
export function plaque(w,ht,{c=18,bump=0,bw=150,d=0}={}){
  const k=Math.sqrt((c+d)**2-d*d)||0,T=bump+d,R=w-d,B=ht-d,q=c+d;let top=`H${n(w-k)}`;
  if(bump>2){const Rr=(bw*bw/4+bump*bump)/(2*bump),r=Rr-d,half=Math.sqrt(Math.max(0,r*r-(Rr-bump-d)**2));top=`H${n(w/2-half)}A${n(r)} ${n(r)} 0 0 1 ${n(w/2+half)} ${n(T)}H${n(w-k)}`}
  return `M${n(k)} ${n(T)}${top}A${n(q)} ${n(q)} 0 0 0 ${n(R)} ${n(bump+k)}V${n(ht-k)}A${n(q)} ${n(q)} 0 0 0 ${n(w-k)} ${n(B)}H${n(k)}A${n(q)} ${n(q)} 0 0 0 ${n(d)} ${n(ht-k)}V${n(bump+k)}A${n(q)} ${n(q)} 0 0 0 ${n(k)} ${n(T)}Z`;
}
export function round(w,ht,{r=14,d=0}={}){
  const q=Math.max(.5,Math.min(r,ht/2,w/2)-d),R=w-d,B=ht-d;
  return `M${n(d+q)} ${n(d)}H${n(R-q)}A${n(q)} ${n(q)} 0 0 1 ${n(R)} ${n(d+q)}V${n(B-q)}A${n(q)} ${n(q)} 0 0 1 ${n(R-q)} ${n(B)}H${n(d+q)}A${n(q)} ${n(q)} 0 0 1 ${n(d)} ${n(B-q)}V${n(d+q)}A${n(q)} ${n(q)} 0 0 1 ${n(d+q)} ${n(d)}Z`;
}

// — perimeter of an arch as evenly spaced points (for scallops) —
function archPoints(w,ht,{rise,r,d},size){
  const pts=[],rx=w/2-d,ry=Math.max(1,rise-d),q=Math.max(1,r-d*.5),R=w-d,B=ht-d,P=(x,y)=>pts.push([x,y]);
  for(let i=0;i<=160;i++){const a=Math.PI+Math.PI*i/160;P(w/2+rx*Math.cos(a),rise+ry*Math.sin(a))}
  P(R,B-q);for(let i=0;i<=10;i++){const a=Math.PI/2*i/10;P(R-q+q*Math.cos(a),B-q+q*Math.sin(a))}
  for(let i=0;i<=10;i++){const a=Math.PI/2+Math.PI/2*i/10;P(d+q+q*Math.cos(a),B-q+q*Math.sin(a))}
  P(d,rise);
  const len=[0];for(let i=1;i<pts.length;i++)len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  const L=len.at(-1),N=Math.max(8,Math.round(L/size)),out=[];let j=1;
  for(let i=0;i<N;i++){const t=L*i/N;while(len[j]<t)j++;const f=(t-len[j-1])/((len[j]-len[j-1])||1);out.push([pts[j-1][0]+(pts[j][0]-pts[j-1][0])*f,pts[j-1][1]+(pts[j][1]-pts[j-1][1])*f])}
  return out;
}
/** arch with a scalloped edge; bumps of width `size` stay inside w×h */
export function scallopArch(w,ht,{rise=w/2,r=16,size=26,d=0}={}){
  const depth=size*.34,p=archPoints(w,ht,{rise,r:r+depth,d:d+depth},size);let s=`M${n(p[0][0])} ${n(p[0][1])}`;
  for(let i=1;i<=p.length;i++){const a=p[i-1],b=p[i%p.length],q=Math.hypot(b[0]-a[0],b[1]-a[1])*.535;s+=`A${n(q)} ${n(q)} 0 0 1 ${n(b[0])} ${n(b[1])}`}
  return s+'Z';
}
/** straight strip whose lower edge is scalloped (awning) */
export function awning(w,ht,{size=30}={}){const N=Math.max(3,Math.round(w/size)),s=w/N,q=s*.52;let p=`M0 0H${n(w)}V${n(ht-s*.42)}`;for(let i=N;i>0;i--)p+=`A${n(q)} ${n(q)} 0 0 1 ${n((i-1)*s)} ${n(ht-s*.42)}`;return p+'Z'}

const MAKE={arch,plaque,round,scallop:scallopArch,awning};

// one observer for every sheet on the page
const sheets=new WeakMap();
const ro=typeof ResizeObserver==='function'?new ResizeObserver(es=>{for(const e of es)sheets.get(e.target)?.()}):null;

/**
 * paper(el,{shape,rise,r,c,rules:[inset,…],u,mat}) → {redraw,line}
 * Adds <i.sheet> layers behind the content of el (el gets class "paper"). Values are design units.
 * rise:'round' = half a circle; a number <1 = share of the height.
 */
export function paper(el,o={}){
  const shape=o.shape||'arch',rules=o.rules??[7,11.5],fn=MAKE[shape];
  const shadow=h('i.sheet-shadow'),face=h('i.sheet-face'),lines=svg('svg.sheet-lines',{'aria-hidden':'true'});
  const edge=svg('path.sheet-edge'),rule=rules.map((_,i)=>svg('path.sheet-rule'+(i?'.is-thin':''),{stroke:'url(#foil)'})),mark=svg('path.sheet-mark',{pathLength:1});
  lines.append(edge,...rule,mark);
  const back=o.mat?h('i.sheet-mat',h('i')):null,layer=h('i.sheet',{'aria-hidden':'true'},shadow,back,face,lines);
  el.classList.add('paper','paper-'+shape);el.prepend(layer);
  function redraw(){
    const w=el.offsetWidth,ht=el.offsetHeight;if(!w||!ht)return;
    const u=unit(),g={},rise=typeof o.rise==='function'?o.rise(w,ht,u):o.rise==='round'||o.rise==null?Math.min(w/2,ht*.46):o.rise<1?ht*o.rise:o.rise*u;
    Object.assign(g,{rise,r:(o.r??12)*u,c:(o.c??18)*u,bump:(o.bump??0)*u,bw:(o.bw??150)*u,size:(o.size??26)*u});
    const p=fn(w,ht,g);lines.setAttribute('viewBox',`0 0 ${w} ${ht}`);
    face.style.clipPath=`path("${p}")`;edge.setAttribute('d',p);
    rule.forEach((q,i)=>q.setAttribute('d',fn(w,ht,{...g,d:rules[i]*u})));
    mark.setAttribute('d',fn(w,ht,{...g,d:1.5*u}));
    const br=shape==='arch'||shape==='scallop'?`50% 50% ${n(g.r)}px ${n(g.r)}px / ${n(rise)}px ${n(rise)}px ${n(g.r)}px ${n(g.r)}px`:`${n((shape==='round'?g.r:g.c*.6))}px`;
    shadow.style.borderRadius=br;if(shape==='plaque'){shadow.style.top=g.bump+'px'}
    if(back){const m=o.mat*u,W=w+2*m,H=ht+2*m;back.style.inset=-m+'px';back.firstChild.style.clipPath=`path("${scallopArch(W,H,{rise:rise+m,r:g.r+m,size:(o.matSize??24)*u})}")`}
    o.onshape?.({w,h:ht,u,rise});
  }
  sheets.set(el,redraw);ro?.observe(el);redraw();
  return {redraw,mark,face,layer,rules:rule};
}
/** one hidden <svg> with the shared brass foil gradients */
export const defs=()=>svg('svg.ui-defs',{width:0,height:0,'aria-hidden':'true',html:`<defs>
<linearGradient id="foil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8A6836"/><stop offset=".16" stop-color="#C4A264"/><stop offset=".28" stop-color="#EBD5A3"/><stop offset=".4" stop-color="#B08D57"/><stop offset=".56" stop-color="#8E6C3A"/><stop offset=".7" stop-color="#CFAE72"/><stop offset=".8" stop-color="#F0DEB2"/><stop offset=".9" stop-color="#A9854C"/><stop offset="1" stop-color="#8A6836"/></linearGradient>
<linearGradient id="paper-fill" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#FFFDF9"/><stop offset=".45" stop-color="#FBF6EE"/><stop offset="1" stop-color="#F3E9DA"/></linearGradient>
<linearGradient id="foil-v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EBD5A3"/><stop offset=".35" stop-color="#B08D57"/><stop offset=".7" stop-color="#8E6C3A"/><stop offset="1" stop-color="#CFAE72"/></linearGradient></defs>`});
