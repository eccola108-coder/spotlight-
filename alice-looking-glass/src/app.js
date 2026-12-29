{
const $ = id => document.getElementById(id), stage = $('stage'), page = $('page'), text = $('text'), gl = $('gl'), frame = $('frame');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const ease = t => t<.5 ? 4*t*t*t : 1-(-2*t+2)**3/2, mix = (a,b,t) => a+(b-a)*t;
let at = -1, busy = false, chosen = null, ru = false, penMode = false, W = 1648, H = 1008, tall = false, scale = 1;
const PIC = {x:24, y:24, w:1600, h:900}, inkOf = PAGES.map(()=>[]);

/* ---------- pictures ---------- */
const pics = {};
for(const p of new Set(PAGES.map(p=>p.pic))){ pics[p] = new Image(); pics[p].src = IMG[p]; pics[p].decode?.().catch(()=>{}); }
$('glassImg').src = $('picA').src = IMG.cravat; frame.src = IMG.mirror;

/* ---------- size of the stage ---------- */
const M = {x:0, y:0, w:860, h:690, r:190};                // the opening of the mirror
function fit(){
  const vw = innerWidth, vh = innerHeight; tall = vw/vh < .95;
  W = tall ? 900 : 1648; H = tall ? Math.max(1500, Math.min(1950, W*vh/vw)) : Math.max(1008, Math.min(1260, W*vh/vw));
  scale = Math.min(vw/W, vh/H);
  stage.classList.toggle('tall', tall);
  Object.assign(stage.style, {width:W+'px', height:H+'px', transform:`scale(${scale}) translate(-50%,-50%)`});
  const px = (id,o) => { for(const k in o) $(id).style[k] = o[k]+'px'; }, spare = H-1008;
  if(tall){
    Object.assign(PIC,{x:24,y:24,w:852,h:H-24-100}); Object.assign(M,{w:680,h:546,r:150,x:110,y:H*.055+640});
    px('title',{top:H*.055,fontSize:112}); px('under',{top:H*.055+470}); px('start',{top:M.y+M.h+118}); px('bar',{bottom:8});
  } else {
    Object.assign(PIC,{x:24,y:24+spare*.42,w:1600,h:900}); Object.assign(M,{w:860,h:690,r:190,x:W-860-W*.082,y:(H-690)/2-4});
    px('title',{top:H/2-330,fontSize:118}); px('under',{top:H/2+158}); px('start',{top:H/2+242}); px('bar',{bottom:spare*.24});
  }
  px('page',{left:PIC.x,top:PIC.y,width:PIC.w,height:PIC.h}); px('sub',{bottom:H-PIC.y-PIC.h+18});
  const z = M.w/860;                                       // mirror.webp is 1163.75 x 993.75 around an 860 x 690 opening
  px('frame',{left:M.x+M.w/2-1163.75*z/2, top:M.y+M.h/2-993.75*z/2, width:1163.75*z, height:993.75*z});
  px('glass',{left:M.x,top:M.y,width:M.w,height:M.h,borderRadius:M.r});
  const s = START(); px('glassImg',{left:s.x-M.x,top:s.y-M.y,width:s.w,height:s.h});
  const dpr = Math.min(scale*(devicePixelRatio||1), 2);
  ink.size(W,H,dpr); if(wet) wet.size(dpr);
  if(at<0) idle(); else layText();
}
// where the first painting lies behind the mirror: Alice and Humpty Dumpty fill the opening
const START = () => { const h = M.h*1.02, w = h*1672/941; return {x:M.x+M.w+6-w, y:M.y-M.h*.01, w, h}; };

/* ---------- the glass turns to water ---------- */
const wet = (() => {
  if(calm) return null;
  const g = gl.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false}); if(!g) return null;
  const sh = (t,s) => { const o = g.createShader(t); g.shaderSource(o,s); g.compileShader(o); if(!g.getShaderParameter(o,g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(o)); return o; };
  const vs = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const fs = `precision highp float;
uniform sampler2D A,B;uniform vec2 S,C;uniform float D,T,F,amp,still,sheen,Or,Pr,two;uniform vec4 O,P;
float box(vec2 p,vec4 r,float k){vec2 h=r.zw*.5,q=abs(p-r.xy-h)-h+k;return clamp(.5-(length(max(q,0.))+min(max(q.x,q.y),0.)-k)*D,0.,1.);}
void main(){
  vec2 p=vec2(gl_FragCoord.x,S.y*D-gl_FragCoord.y)/D,d=p-C;float r=length(d);
  float e=exp(-abs(r-F)*.0085)*smoothstep(0.,60.,r),wave=sin((r-F)*.052)*e;
  float slow=sin(r*.030-T*1.5)*.6+sin(p.x*.011+p.y*.017+T*.8)*.4;
  vec2 off=normalize(d+.001)*(wave*amp+slow*still);
  vec2 uv=clamp((p+off-P.xy)/P.zw,0.001,.999);
  vec3 a=texture2D(A,uv).rgb;
  if(two>.5)a=mix(a,texture2D(B,uv).rgb,smoothstep(F-60.,F-210.,r));
  a+=cos((r-F)*.052)*e*amp*.0062;
  float band=(p.x-O.x)*.8+(p.y-O.y)*.6-mod(T*105.,2600.)+500.;
  a+=sheen*(vec3(.10,.12,.16)*exp(-band*band*.00009)+vec3(.05,.06,.09)*smoothstep(500.,-100.,(p.x-O.x)+(p.y-O.y)));
  float m=box(p,O,Or)*box(p,P,Pr);
  gl_FragColor=vec4(a,1.)*m;}`;
  let pr; try { pr = g.createProgram(); g.attachShader(pr,sh(g.VERTEX_SHADER,vs)); g.attachShader(pr,sh(g.FRAGMENT_SHADER,fs)); g.linkProgram(pr); if(!g.getProgramParameter(pr,g.LINK_STATUS)) return null; } catch(e){ console.warn(e); return null; }
  g.useProgram(pr); g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer()); g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(pr,0,'a'); g.linkProgram(pr); g.useProgram(pr); g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
  const u = {}; for(const n of ['A','B','S','C','D','T','F','amp','still','sheen','Or','Pr','two','O','P']) u[n] = g.getUniformLocation(pr,n);
  const tex = {}; let dpr = 1, lost = false;
  gl.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; gl.hidden = true; });
  const texture = n => { if(tex[n]) return tex[n]; const t = tex[n] = g.createTexture(); g.bindTexture(g.TEXTURE_2D,t); g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,pics[n]); for(const [k,v] of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D,k,v); return t; };
  return {
    get ok(){ return !lost; },
    ready: n => pics[n].complete && pics[n].naturalWidth>0,
    warm: n => { if(!lost && pics[n].complete && pics[n].naturalWidth) texture(n); },
    size(d){ dpr = d; gl.style.width=W+'px'; gl.style.height=H+'px'; gl.width=Math.round(W*d); gl.height=Math.round(H*d); g.viewport(0,0,gl.width,gl.height); },
    draw(o){ const a = texture(o.A), b = o.B && texture(o.B);
      g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D,a); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D,b||a); g.uniform1i(u.A,0); g.uniform1i(u.B,1); g.activeTexture(g.TEXTURE0);
      g.uniform2f(u.S,W,gl.height/dpr); g.uniform2f(u.C,...o.C); g.uniform4f(u.O,o.O.x,o.O.y,o.O.w,o.O.h); g.uniform4f(u.P,o.P.x,o.P.y,o.P.w,o.P.h);
      for(const [n,v] of Object.entries({D:dpr,T:o.T||0,F:o.F??-900,amp:o.amp||0,still:o.still||0,sheen:o.sheen||0,Or:o.Or,Pr:o.Pr,two:b?1:0})) g.uniform1f(u[n],v);
      g.drawArrays(g.TRIANGLES,0,3); },
  };
})();
const run = (ms,fn) => new Promise(done => { const t0 = performance.now(); const f = () => { const t = Math.min(1,(performance.now()-t0)/ms); fn(t,(performance.now()-t0)/1000); t<1 ? requestAnimationFrame(f) : done(); }; f(); });

/* the cover: the mirror breathes a little */
let idling = 0;
function idle(){
  cancelAnimationFrame(idling); const canWet = wet && wet.ok && wet.ready('cravat'); gl.hidden = !canWet;
  if(!canWet){ if(wet && wet.ok) pics.cravat.decode?.().then(()=>{ if(at<0 && !busy) idle(); }).catch(()=>{}); return; }
  let last = 0; const f = t => { if(at>=0||busy) return; idling = requestAnimationFrame(f); if(t-last<31) return; last = t; wet.draw({A:'cravat',O:M,Or:M.r,P:START(),Pr:0,C:[M.x+M.w*.45,M.y+M.h*.5],T:t/1000,still:1.7,sheen:1}); };
  idling = requestAnimationFrame(f);
}

/* ---------- sounds ---------- */
let ac = null;
function drop(){            // one quiet water drop as the glass gives way
  try { ac = ac || new (window.AudioContext||webkitAudioContext)(); ac.resume(); } catch(e){ return; }
  const t = ac.currentTime+.02, out = ac.createGain(), lp = ac.createBiquadFilter(); out.gain.value = .22; lp.type='lowpass'; lp.frequency.value = 1500; out.connect(lp); lp.connect(ac.destination);
  for(const [d,f,v] of [[0,520,1],[.17,392,.55],[.42,587,.32]]){ const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f*1.55,t+d); o.frequency.exponentialRampToValueAtTime(f,t+d+.07); g.gain.setValueAtTime(0,t+d); g.gain.linearRampToValueAtTime(v,t+d+.008); g.gain.exponentialRampToValueAtTime(.001,t+d+.5); o.connect(g); g.connect(out); o.start(t+d); o.stop(t+d+.55); }
}
const player = new Audio(); let queue = [], reading = false;   // reading = the whole page is being read
const ICON = {play:'<svg viewBox="0 0 24 24"><path d="M8 5.500v13l10.500-6.500z" fill="currentColor"/></svg>', pause:'<svg viewBox="0 0 24 24" stroke-width="3"><path d="M9 6v12M15 6v12"/></svg>'};
const showPlay = () => { const on = reading && !player.paused; $('play').innerHTML = on ? ICON.pause : ICON.play; $('play').classList.toggle('lit',on); };
function hush(){ player.pause(); queue = []; reading = false; showPlay(); }
function speak(n){ if(n===18){ const el = $('sheet'); el.classList.remove('write'); void el.getBoundingClientRect(); el.classList.add('write'); }   // she writes while she says it
  if(!VOICE[n]) return; player.src = VOICE[n]; player.play().catch(()=>{}); showPlay(); }
player.addEventListener('ended', () => { if(queue.length){ const n = queue.shift(); setTimeout(()=>{ if(reading){ choose(n); speak(n); } }, 420); } else { reading = false; showPlay(); } });
const onPage = () => PAGES[at].turns.flatMap(t=>t.slice(1));
$('play').hidden = !Object.keys(VOICE).length; showPlay();

/* ---------- a page of the story ---------- */
$('dots').innerHTML = PAGES.map(()=>'<i></i>').join('');
function sheet(){
  let x, d = .35, out = ''; const put = (ch,X,Y,k) => { for(const s of PENCIL[ch]){ const t = {'−':.18,'=':.15,1:.25}[ch]||.34; out += `<path pathLength="1" d="${s}" transform="translate(${X} ${Y}) scale(${k})" style="--d:${d.toFixed(2)}s;--t:${t}s"/>`; d += t+.05; } };
  x = 40; for(const [ch,w] of [['3',74],['6',76],['5',94],['−',86],['1',50]]){ put(ch,x,48,1.24); x += w; }
  x = 66; d += .15; for(const [ch,w] of [['=',104],['3',78],['6',80],['4',70]]){ put(ch,x,196,1.24); x += w; }
  return `<span id="sheet" data-do="say" data-n="18" role="button" tabindex="0" aria-label="${SAY[18][0]}" class="write"><svg viewBox="0 0 452 352">${out}</svg></span>`;
}
const nb = s => s.replace(/\|/g,' <br>').replace(/[A-Za-z]+-[A-Za-z]+/g, w=>`<span class="nb">${w}</span>`);      // sixty-four stays on one line
function setText(){
  const p = PAGES[at];
  text.innerHTML = '<div id="flow"></div><div id="lead"></div><div id="body">'+p.turns.map(([who,...ns],i) => `<div class="turn ${who}" style="animation-delay:${.08+i*.16}s"><div class="who"><img alt="" src="${IMG[who==='A'?'face-alice':'face-humpty']}">${who==='A'?'Alice':'Humpty Dumpty'}</div>`+
    (ns[0]===18 ? `<div class="how">(writing on a piece of paper)</div>${sheet()}` : ns.map(n=>`<p><span class="say" data-do="say" data-n="${n}" role="button" tabindex="0">${nb(SAY[n][0])}</span></p>`).join(''))+'</div>').join('')+'</div>';
  layText();
  $('dots').querySelectorAll('i').forEach((d,i)=>d.classList.toggle('now',i===at));
  $('next').firstElementChild.textContent = at===PAGES.length-1 ? 'Again' : 'Next';
}
// the largest letters that fit beside the figures, set in the middle of the free paper
function layText(){
  if(at<0 || !$('body')) return;
  const k = 1600/1672, gap = 34, room = 640, lead = $('lead'), body = $('body');
  $('flow').style.shapeOutside = 'polygon('+[...OUTLINE[PAGES[at].pic].map(([x,y])=>`${Math.min(room,x*k-52-gap).toFixed(0)}px ${(y*k).toFixed(0)}px`),'760px 900px','760px 0px'].join(',')+')';
  const top = tall ? 34 : 46, end = tall ? text.clientHeight-34 : 770;
  const wraps = () => !tall && [...body.querySelectorAll('.say')].some(e => { const y = new Set(); for(const q of e.getClientRects()) if(q.width>4) y.add(Math.round(q.top/scale/20)); return y.size > e.querySelectorAll('br').length+1; });
  for(const strict of [true,false]) for(let fs = tall ? 62 : 57; fs>=(strict?46:36); fs--){
    text.style.setProperty('--fs',fs+'px'); lead.style.height = top+'px';
    if(top+body.offsetHeight>end) continue;
    for(let y = (top+end-body.offsetHeight)/2; ; y = Math.max(top,y-12)){          // from the middle upwards: higher on the page there is more free paper
      lead.style.height = y+'px'; if(y+body.offsetHeight<=end && !(strict && wraps())) return; if(y<=top) break;
    }
  }
}
function choose(n){
  chosen = n; text.querySelectorAll('[data-n]').forEach(s=>s.classList.toggle('on',+s.dataset.n===n));
  const show = ru && n; if(show) $('sub').firstElementChild.textContent = SAY[n][1]; $('sub').classList.toggle('on',!!show);
}
function setRu(v){ ru = v; $('ru').classList.toggle('lit',v); $('ru').setAttribute('aria-pressed',v); choose(v && !chosen ? onPage()[0] : chosen); }
function setPen(v){ penMode = v; $('pen').classList.toggle('lit',v); $('pen').setAttribute('aria-pressed',v); }

async function go(to){
  if(busy) return; busy = true; hush(); setRu(false); choose(null);
  if(at>=0) inkOf[at] = ink.lines; ink.lines = [];
  const from = at<0 ? null : PAGES[at].pic; at = to;
  if(to<0){ page.classList.add('away'); $('bar').classList.add('away'); $('cover').classList.remove('away','leaving'); frame.hidden = false; frame.style.transform = ''; frame.style.opacity = 1; text.innerHTML = ''; setPen(false); $('glass').style.visibility = ''; busy = false; idle(); return; }
  const pic = PAGES[to].pic, full = {...PIC};
  if(pic!==from){
    text.innerHTML = '';
    const canWet = !tall && wet && wet.ok && wet.ready(pic) && (!from || wet.ready(from));
    if(from===null){
      drop(); $('cover').classList.add('leaving'); cancelAnimationFrame(idling);
      $('picA').src = IMG[pic]; $('picA').classList.remove('off'); $('picB').classList.add('off');
      if(canWet){
        $('glass').style.visibility = 'hidden'; const s = START(), cx = M.x+M.w/2, cy = M.y+M.h/2;
        // first through the mirror until the painting fills the screen, then a step back to see the whole page
        const near = (k,mx,my) => ({x:mx+(s.x-cx)*k,y:my+(s.y-cy)*k,w:s.w*k,h:s.h*k}), full1 = Math.max(W/M.w,H/M.h)*1.02;
        await run(2600,(t,sec)=>{ const q = ease(Math.min(1,Math.max(0,(t-.08)/.60))), b = ease(Math.min(1,Math.max(0,(t-.52)/.48))), k = mix(1,full1*1.7,q), mv = Math.min(1,(k-1)/(full1-1)), mx = mix(cx,W/2,mv), my = mix(cy,H/2,mv);
          const O = {w:M.w*k,h:M.h*k,x:mx-M.w*k/2,y:my-M.h*k/2}, n = near(Math.min(k,full1),mx,my), P = {x:mix(n.x,full.x,b),y:mix(n.y,full.y,b),w:mix(n.w,full.w,b),h:mix(n.h,full.h,b)};
          wet.draw({A:pic,O,Or:M.r*k,P,Pr:26*b,C:[mx,my],T:sec+performance.now()/1e6,F:sec*760,amp:15*(1-t)**1.2,still:1.7*(1-q),sheen:1-q});
          frame.style.transform = `translate(${mx-cx}px,${my-cy}px) scale(${k})`; });
        page.style.transition = 'none'; page.classList.remove('away'); gl.hidden = true; void page.offsetWidth; page.style.transition = '';
      } else { page.classList.remove('away'); gl.hidden = true; }
      $('cover').classList.add('away'); frame.hidden = true; $('bar').classList.remove('away');
    } else if(canWet){
      gl.hidden = false; const C = [full.x+full.w*.60,full.y+full.h*.45];
      wet.draw({A:from,B:pic,O:full,Or:26,P:full,Pr:26,C,F:-900}); $('picA').src = IMG[pic];
      await run(1250,(t,sec)=>wet.draw({A:from,B:pic,O:full,Or:26,P:full,Pr:26,C,T:sec,F:mix(-60,1560,t<.5?t*t*1.2+t*.4:.5+(t-.5)),amp:13*Math.sin(Math.PI*Math.min(1,t*1.02+.02))}));
      await $('picA').decode?.().catch(()=>{}); gl.hidden = true;
    } else { const a = $('picA'), b = $('picB'); b.src = a.src; b.style.transition = 'none'; b.classList.remove('off'); a.src = IMG[pic]; void b.offsetWidth; b.style.transition = ''; b.classList.add('off'); await new Promise(r=>setTimeout(r,calm?0:350)); }
  }
  setText(); ink.lines = inkOf[at]; busy = false;
  const nx = PAGES[at+1]; if(nx && wet) setTimeout(()=>wet.warm(nx.pic),700);      // the next picture is ready before it is needed
}

/* ---------- buttons ---------- */
const DO = {
  start: () => at<0 && go(0),
  back: () => go(at-1),
  next: () => go(at===PAGES.length-1 ? -1 : at+1),
  ru: () => setRu(!ru),
  pen: () => setPen(!penMode),
  erase: () => { ink.lines = []; },
  say: el => { const n = +el.dataset.n; hush(); choose(n); speak(n); },
  play: () => { if(reading){ player.paused ? player.play().catch(()=>{}) : player.pause(); showPlay(); return; } const l = onPage().filter(n=>VOICE[n]); if(!l.length) return; queue = l.slice(1); reading = true; choose(l[0]); speak(l[0]); },
};
const ink = startInput({stage, canvas:$('ink'), act:el=>{ if(!busy) DO[el.dataset.do](el); }, canDraw:()=>at>=0&&!busy, penOn:()=>penMode, onInk:v=>{ $('erase').hidden = !v; }});
addEventListener('keydown', e => {
  if(e.key==='ArrowRight'||e.key==='PageDown'){ e.preventDefault(); at<0 ? DO.start() : at<PAGES.length-1 && go(at+1); }
  else if(e.key==='ArrowLeft'||e.key==='PageUp'){ e.preventDefault(); at>=0 && go(at-1); }
  else if((e.key==='Enter'||e.key===' ') && document.activeElement?.matches?.('span[data-do]')){ e.preventDefault(); DO.say(document.activeElement); }
});
let ft = 0; addEventListener('resize', () => { cancelAnimationFrame(ft); ft = requestAnimationFrame(fit); });
visualViewport?.addEventListener('resize', () => { cancelAnimationFrame(ft); ft = requestAnimationFrame(fit); });
fit();
}
