// dom.js — tiny element helpers, typographic text, one family of motion. No dependencies.

const SVGNS='http://www.w3.org/2000/svg';

/** h('div.card.is-big',{title:'x',onclick(){}},child,'text',…) */
export function h(sel,props,...kids){
  const [tag,...cls]=sel.split('.');const el=document.createElement(tag||'div');if(cls.length)el.className=cls.join(' ');
  return fill(el,props,kids);
}
export function svg(sel,props,...kids){
  const [tag,...cls]=sel.split('.');const el=document.createElementNS(SVGNS,tag);if(cls.length)el.setAttribute('class',cls.join(' '));
  return fill(el,props,kids);
}
function fill(el,props,kids){
  if(props&&(props instanceof Node||typeof props!=='object'||Array.isArray(props))){kids.unshift(props);props=null}
  for(const k in props||{}){const v=props[k];if(v==null||v===false)continue;
    if(k==='style'&&typeof v==='object')for(const p in v)el.style.setProperty(p,v[p]);
    else if(k.startsWith('on')&&typeof v==='function')el.addEventListener(k.slice(2),v);
    else if(k==='html')el.innerHTML=v;
    else el.setAttribute(k,v===true?'':v)}
  for(const c of kids.flat(3))if(c!=null&&c!==false)el.append(c.nodeType?c:document.createTextNode(c));
  return el;
}

/** straight quotes → typographic ones; keeps “? !” glued to the word before */
export const typo=t=>String(t??'')
  .replace(/(\w)'(\w)/g,'$1’$2').replace(/(^|[\s(—–-])"/g,'$1“').replace(/"/g,'”').replace(/(^|[\s(“])'/g,'$1‘').replace(/'/g,'’')
  .replace(/\.\.\./g,'…').replace(/ - /g,' — ').replace(/ ([?!])/g,'\u00a0$1');

/**
 * Text → fragment of words. Every word is a <span class="w"> so it can be written on one by one.
 * *word* → italic; with {ing:true} the ending of the first …ing word is coloured.
 */
export function words(text,{ing=false}={}){
  const out=document.createDocumentFragment();let em=false,done=!ing;
  typo(text).split(/(\s+)/).forEach(tok=>{
    if(!tok)return;
    if(/^\s+$/.test(tok)){out.append(' ');return}
    const w=h('span.w');let host=w;
    for(const part of tok.split(/(\*)/)){
      if(part==='*'){em=!em;continue}
      if(!part)continue;
      host=em?h('em'):w;if(em)w.append(host);
      const m=!done&&part.match(/^(\w+?)(ing)(\W*)$/);
      if(m&&m[1].length>1){host.append(m[1],h('span.ing',m[2]),m[3]);done=true}else host.append(part);
    }
    out.append(w);
  });
  return out;
}

// ————— motion: one easing family, 200–500 ms —————
export const EASE={out:'cubic-bezier(.2,.8,.2,1)',in:'cubic-bezier(.55,0,.85,.35)',io:'cubic-bezier(.65,.03,.2,1)',lin:'linear'};
const rm=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
export const calm=()=>rm.matches;
export const wait=ms=>new Promise(r=>setTimeout(r,ms));
export const frame=()=>new Promise(r=>requestAnimationFrame(()=>r()));

/** Web-Animations wrapper; resolves when finished or cancelled, leaves no residue (final state = normal CSS). */
export function anim(el,frames,{dur=360,delay=0,ease='out',hold=false}={}){
  if(!el||!el.animate)return Promise.resolve();
  if(calm()){frames=frames.map(({opacity,strokeDashoffset,offset})=>Object.assign({},opacity!=null&&{opacity},strokeDashoffset!=null&&{strokeDashoffset},offset!=null&&{offset}));dur=Math.min(dur,180);delay=0;
    if(frames.every(f=>!Object.keys(f).filter(k=>k!=='offset').length))return Promise.resolve()}
  const a=el.animate(frames,{duration:dur,delay,easing:EASE[ease]||ease,fill:hold?'both':'backwards'});
  return a.finished.then(()=>a,()=>a);
}
export const enter=(el,{x=0,y=16,scale=1,rot=0,dur=440,delay=0,ease='out'}={})=>{el.hidden=false;
  return anim(el,[{opacity:0,transform:`translate(${x}px,${y}px) scale(${scale}) rotate(${rot}deg)`},{opacity:1,offset:.6},{opacity:1,transform:'none'}],{dur,delay,ease})};
export const leave=(el,{x=0,y=10,scale=1,dur=220,delay=0}={})=>{if(!el||el.hidden)return Promise.resolve();
  return anim(el,[{opacity:1,transform:'none'},{opacity:0,transform:`translate(${x}px,${y}px) scale(${scale})`}],{dur,delay,ease:'in',hold:true}).then(a=>{el.hidden=true;a&&a.cancel&&a.cancel()})};

/** writes the .w words of el on, one after another; returns a promise (and .skip()) */
export function writeOn(el,{gap=85,dur=320,delay=0}={}){
  const ws=[...el.querySelectorAll('.w')];
  if(calm())return anim(el,[{opacity:0},{opacity:1}],{dur:180});
  let t=delay;const all=ws.map(w=>{const p=anim(w,[{opacity:0,transform:'translateY(.18em)',filter:'blur(2px)'},{opacity:1,transform:'none',filter:'blur(0)'}],{dur,delay:t});
    t+=gap+Math.min(60,(w.textContent.length-3)*9)+(/[.,!?]$/.test(w.textContent)?90:0);return p});
  return Promise.all(all);
}

/** draws an SVG path (needs pathLength="1") */
export const draw=(path,{dur=520,delay=0,ease='io'}={})=>anim(path,[{strokeDashoffset:1,opacity:0},{opacity:1,offset:.05},{strokeDashoffset:0,opacity:1}],{dur,delay,ease});

/** lowers the font size step by step until the text fits its box (never below min) */
export function fit(el,box=el,{min=.72,step=.04}={}){
  el.style.fontSize='';const base=parseFloat(getComputedStyle(el).fontSize);let k=1;
  const over=()=>box.scrollHeight>box.clientHeight+1||box.scrollWidth>box.clientWidth+1;
  while(over()&&k>min){k-=step;el.style.fontSize=base*k+'px'}
  return k;
}

export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const css=name=>getComputedStyle(document.documentElement).getPropertyValue(name).trim();
let probe,uv=1,ut=-1e9;
/** current size of one design unit in CSS px (cached for a moment) */
export function unit(){
  const t=performance.now();if(t-ut<60)return uv;ut=t;
  if(!probe){probe=h('i',{'aria-hidden':'true',style:{position:'fixed',left:'0',top:'0',visibility:'hidden',width:'calc(100*var(--u))',height:'0'}});document.body.append(probe)}
  return uv=probe.getBoundingClientRect().width/100||1;
}
addEventListener('resize',()=>{ut=-1e9});
