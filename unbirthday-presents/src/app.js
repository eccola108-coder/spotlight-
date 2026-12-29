{
const $ = id => document.getElementById(id), stage = $('stage'), page = $('page'), text = $('text');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let at = -1, step = 0, busy = false, chosen = null, about = [], ru = false, penMode = false, W = 1648, H = 1008, tall = false, scale = 1;
let S; const fresh = () => ({heard:false, role:null, turn:0, right:{}, gifts:[], row:0, ink:{}}); S = fresh();     // what the pupil has done so far
const last = PAGES.length-1, P = () => PAGES[at], picOf = i => i<0 ? 'presents' : 'blank', stepsOf = p => p.steps?.length || 1;
const pics = {}; for(const n of ['presents','blank',...TALK.map(p=>p.pic)]){ pics[n] = new Image(); pics[n].src = IMG[n]; pics[n].decode?.().catch(()=>{}); }

/* ---------- size of the stage ---------- */
function fit(){
  const vw = innerWidth, vh = innerHeight; tall = vw/vh < .95;
  W = tall ? 900 : 1648; H = tall ? Math.max(1500, Math.min(1950, W*vh/vw)) : Math.max(1008, Math.min(1260, W*vh/vw));
  scale = Math.min(vw/W, vh/H); stage.classList.toggle('tall', tall);
  Object.assign(stage.style, {width:W+'px', height:H+'px', transform:`scale(${scale}) translate(-50%,-50%)`});
  const spare = H-1008, box = tall ? {left:24,top:24,width:852,height:H-124} : {left:24,top:24+spare*.42,width:1600,height:900};
  for(const k in box) page.style[k] = box[k]+'px'; $('bar').style.bottom = (tall ? 8 : spare*.24)+'px';
  ink.size(W,H,Math.min(scale*(devicePixelRatio||1),2)); lay();
}

/* ---------- sounds: quiet water drops ---------- */
let ac = null;
function drops(list){
  try { ac = ac || new (window.AudioContext||webkitAudioContext)(); ac.resume(); } catch(e){ return; }
  const t = ac.currentTime+.02, out = ac.createGain(), lp = ac.createBiquadFilter(); out.gain.value = .20; lp.type = 'lowpass'; lp.frequency.value = 1500; out.connect(lp); lp.connect(ac.destination);
  for(const [d,f,v] of list){ const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f*1.55,t+d); o.frequency.exponentialRampToValueAtTime(f,t+d+.07); g.gain.setValueAtTime(0,t+d); g.gain.linearRampToValueAtTime(v,t+d+.008); g.gain.exponentialRampToValueAtTime(.001,t+d+.5); o.connect(g); g.connect(out); o.start(t+d); o.stop(t+d+.55); }
}
const FALL = [[0,520,1],[.17,392,.55],[.42,587,.32]], GOOD = [[0,392,.7],[.13,523,.8]], WRONG = [[0,262,.6]];

/* ---------- voice, only when asked for ---------- */
const player = new Audio(); let queue = [], after = null, reading = false, later = 0, beat = 0;    // reading = more than one tapped sentence is being read
const ICON = {play:'<svg viewBox="0 0 24 24"><path d="M8 5.500v13l10.500-6.500z" fill="currentColor"/></svg>', pause:'<svg viewBox="0 0 24 24" stroke-width="3"><path d="M9 6v12M15 6v12"/></svg>'};
const showPlay = () => { const on = reading && !player.paused; $('play').innerHTML = on ? ICON.pause : ICON.play; $('play').classList.toggle('lit',on); text.querySelector('.turn.now')?.classList.toggle('speaking',on); };
function hush(){ clearTimeout(later); cancelAnimationFrame(beat); player.pause(); queue = []; after = null; reading = false; showPlay(); }
function speak(n){ player.src = VOICE[n]; player.play().catch(()=>{}); showPlay(); if(HEAR[n]) follow(HEAR[n]); else choose(n); }
function say(n, wait){ hush(); choose(n); wait ? later = setTimeout(()=>speak(n),wait) : speak(n); }
function run(list, then){ hush(); queue = list.slice(1); after = then; reading = true; speak(list[0]); }                  // reads the list, then does what comes next
function follow(marks){ cancelAnimationFrame(beat); const tick = () => { if(!reading) return; const n = marks.findLast(m=>m[0]<=player.currentTime+.05)?.[1]; if(n && n!==chosen) choose(n); beat = requestAnimationFrame(tick); }; tick(); }
player.addEventListener('ended', () => { if(!reading) return; if(queue.length){ const n = queue.shift(); later = setTimeout(()=>speak(n), 420); } else { cancelAnimationFrame(beat); const f = after; after = null; reading = false; showPlay(); f?.(); } });
// the textbook recording from this page to the end of the dialogue; the pages turn by themselves
function listen(){ run(['L'+(step+1)], async () => { if(step<P().steps.length-1){ await go(at,step+1); listen(); } else { S.heard = true; ready(); } }); }

/* ---------- reading in roles ---------- */
const turns = () => P().steps[step].turns, mine = i => turns()[i]?.[0]===S.role;
function mark(i){ S.turn = i; text.querySelectorAll('.turn').forEach((e,k)=>e.classList.toggle('now',k===i)); choose(null, mine(i) ? turns()[i].slice(1) : []); ready(); }
// the partner speaks from the recording up to the pupil's next line; after the last line of a page the next one opens
async function cue(i){
  hush();
  if(i<turns().length){ mark(i); if(!mine(i)) run(turns()[i].slice(1), ()=>{ later = setTimeout(()=>cue(i+1),300); }); return; }
  if(step<P().steps.length-1){ await go(at,step+1); cue(0); } else { mark(i); drops(GOOD); }
}
const takeRole = async w => { S.role = w; S.turn = 0; drops(GOOD); await go(at,1); cue(0); };
// what the play button reads on the other pages, in order
function reads(){ const p = P(), s = p.steps?.[step]; return p.kind==='ask' ? (S.right[s.q] ? [s.q,s.o[s.ok],s.line[1]] : [s.q,...s.o]) : p.kind==='gifts' ? [p.task,...p.chips] : [p.task]; }

/* ---------- pages ---------- */
const SCREENS = PAGES.flatMap((p,i)=>Array.from({length:stepsOf(p)},(_,s)=>i+'.'+s));
$('dots').innerHTML = SCREENS.map(()=>'<i></i>').join('');
const say_ = (n,cls='') => `<span class="say soft ${cls}" data-do="say" data-n="${n}" role="button" tabindex="0">${SAY[n][0]}</span>`;
const task = p => p.task ? `<div class="task up"><b class="ex">${p.ex}</b><span>${say_(p.task)}</span></div>` : '';
const up = i => `class="up" style="--i:${i}"`, face = w => `<img alt="${w==='A'?'Alice':'Humpty Dumpty'}" src="${IMG[w==='A'?'f-alice':'f-humpty']}">`;
const TICK = '<svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
const SWAP = '<svg viewBox="0 0 24 24"><path d="M4 9h15M15 5l4 4-4 4M20 16H5M9 12l-4 4 4 4"/></svg>', ARROW = '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>', NAME = {A:'Alice',H:'Humpty Dumpty'};
const MAKE = {
  cover: () => `<div id="cover"><h1 id="title"><span>Un</span>birthday<br>Presents</h1><p>Through the<br>Looking Glass</p><button id="start" data-do="start">Start <svg width="26" height="26" viewBox="0 0 24 24" stroke-width="2.600"><path d="M9 5l7 7-7 7"/></svg></button></div>`,
  talk: p => { const s = p.steps[step]; return `<div id="plain"><div class="side wide_"><div class="left">${task(p)}${s.turns.map(([w,...l],i)=>`<div class="talk ${w} up" style="--i:${i+1}">${face(w)}<div>${l.map(n=>say_(n)).join(' ')}</div></div>`).join('')}</div>${shot(s.pic)}</div></div>`; },
  roles: p => { const s = p.steps[step]; return !s ?
    `<div id="plain">${task(p)}<div class="cast">${['A','H'].map((w,i)=>`<button class="card soft up ${w}" style="--i:${i+1}" data-do="role" data-w="${w}"><span class="win"><img alt="" src="${IMG.cravat}" style="${w==='A'?'height:1120px;left:-540px;top:-168px':'height:1120px;left:-1263px;top:-2px'}"></span><b>${NAME[w]}</b></button>`).join('')}</div></div>` :
    `<div id="plain"><div class="side wide_"><div class="left">${task(p)}${s.turns.map(([w,...l],i)=>`<div class="talk turn soft ${w} up${w===S.role?' mine':''}" style="--i:${i+1}" data-do="turn" data-i="${i}" role="button" tabindex="0">${face(w)}<div>${l.map(n=>`<span class="say" data-n="${n}">${SAY[n][0]}</span>`).join(' ')}</div><span class="go">${w===S.role?ARROW:ICON.play}</span></div>`).join('')}</div>${shot(s.pic).replace('</div>',`<button class="who soft ${S.role}" data-do="swap" aria-label="Change roles">${face(S.role)}${NAME[S.role]}${SWAP}</button></div>`)}</div></div>`; },
  ask: p => { const s = p.steps[step], ok = S.right[s.q]; return `<div id="plain"><div class="side"><div class="left${ok?' done':''}">${task(p)}<div class="steps up">${p.steps.map((x,i)=>`<i class="${i===step?'now':S.right[x.q]?'ok':''}">${i+1}</i>`).join('')}</div><div class="quest up" style="--i:1">${say_(s.q)}</div>`+
    s.o.map((o,i)=>`<button class="opt soft up${ok&&i===s.ok?' yes':''}" style="--i:${i+2}" data-do="answer" data-i="${i}" data-n="${o}"><span>${SAY[o][0]}</span>${TICK}</button>`).join('')+
    `<div class="talk quote ${s.line[0]}${ok?'':' wait'}">${face(s.line[0])}<div>${say_(s.line[1])}</div></div></div>${shot(s.pic,s.then,ok)}</div></div>`; },
  gifts: p => `<div id="plain">${task(p)}<div class="gift"><div class="card list up" style="--i:1"><div class="row top"><span>Name</span><span>Birthday</span><span>Present</span></div>${Array.from({length:p.rows},(_,i)=>`<div class="row"><span></span><span></span><span class="slot soft" data-do="slot" data-i="${i}" role="button" tabindex="0"></span></div>`).join('')}</div><div class="chips">${p.chips.map((c,i)=>`<button class="chip soft up" style="--i:${2+i*.4}" data-do="gift" data-n="${c}">${SAY[c][0]}</button>`).join('')}</div></div></div>`,
};
const shot = (a,b,done) => `<div class="shot up" style="--i:1"><img alt="" src="${IMG[a]}">${b?`<img id="then" alt="" src="${IMG[b]}" class="${done?'':'off'}">`:''}</div>`;
function draw(){
  const kind = at<0 ? 'cover' : P().kind; text.innerHTML = MAKE[kind](at<0?null:P()); page.classList.toggle('painted', kind==='cover');
  if(kind==='gifts') gifts(); lay(); if(kind==='roles' && step) mark(S.turn);
  $('dots').querySelectorAll('i').forEach((d,i)=>d.classList.toggle('now',SCREENS[i]===at+'.'+step));
  $('next').firstElementChild.textContent = at===last ? 'Again' : 'Next'; ready();
}
function ready(){ const p = at<0 ? {} : P(), end = step===stepsOf(p)-1; $('next').classList.toggle('ready', !!(p.kind==='ask' ? S.right[p.steps[step].q] : p.kind==='talk' ? end && S.heard : p.kind==='roles' && end && S.turn>=turns().length)); }
// the largest letters that fit
function lay(){
  const left = text.querySelector('.side .left'); if(!left) return; const room = $('plain').clientHeight-(tall?560:0);
  for(let fs = 50; fs>=30; fs--){ left.style.setProperty('--fs',fs+'px'); if(left.offsetHeight<=room) break; }
}
function choose(n, list){                                 // n = the highlighted sentence, list = what RU tells about
  chosen = n; about = list || (n ? [n] : []); text.querySelectorAll('.say[data-n],.chip').forEach(s=>s.classList.toggle('on',s.dataset.n===n));
  const show = ru && about.length>0; if(show) $('sub').firstElementChild.textContent = about.map(k=>SAY[k][1]).join(' '); $('sub').classList.toggle('on',show); $('bar').classList.toggle('ru',show);
}
function setRu(v){ ru = v; $('ru').classList.toggle('lit',v); $('ru').setAttribute('aria-pressed',v); const p = at<0 ? {} : P(); v && !about.length ? choose(p.kind==='ask' ? p.steps[step].q : p.task) : choose(chosen,about); }
function setPen(v){ penMode = v; $('pen').classList.toggle('lit',v); $('pen').setAttribute('aria-pressed',v); }
function gifts(){ text.querySelectorAll('.slot').forEach((s,i)=>{ const g = S.gifts[i]; s.textContent = g ? SAY[g][0] : ''; s.classList.toggle('now',!g && i===S.row); }); }

/* ---------- turning the pages ---------- */
const GIFT = '74.2% 37.6%', play = (el,frames,ms,easing='ease-in-out') => el.animate(frames,{duration:ms,easing,fill:'both'});
async function go(to, st=0){
  if(busy) return; busy = true; hush(); const keep = ru && to>=0 && P()?.kind===PAGES[to].kind; if(!keep) setRu(false); choose(null); $('next').classList.remove('ready');
  if(at>=0) S.ink[at+'.'+step] = ink.lines; ink.lines = [];
  const from = at, a = picOf(at), b = picOf(to); if(to>=0 && PAGES[to].kind==='roles' && from>=0 && (from!==to || st!==step)) S.turn = 0; at = to; step = st;
  if(to<0){ setPen(false); $('bar').classList.add('away'); S = fresh(); }
  if(from===to){ draw(); }
  else if(calm || tall || a===b){ if(a!==b) $('picA').src = IMG[b]; draw(); }
  else if(from<0){                                        // into the green present: its warm light opens the first page
    drops(FALL); text.querySelectorAll('h1,p,#start').forEach(e=>e.classList.add('leaving'));
    const img = $('picA'), glow = $('glow'); img.style.transformOrigin = GIFT; glow.hidden = false;
    const z = play(img,[{transform:'none'},{transform:'scale(5)'}],1150,'cubic-bezier(.6,0,.85,.35)');
    const d = glow.animate([{transform:'scale(0)',offset:0},{transform:'scale(.3)',offset:.4},{transform:'scale(13)',offset:1}],{duration:1150,easing:'cubic-bezier(.6,0,.8,.5)',fill:'both'});
    await d.finished.catch(()=>{}); img.src = IMG[b]; await img.decode?.().catch(()=>{}); z.cancel(); draw();
    await play(glow,[{opacity:1},{opacity:0}],520).finished.catch(()=>{}); glow.hidden = true; glow.getAnimations().forEach(x=>x.cancel());
  } else { $('picA').src = IMG[b]; draw(); play($('picA'),[{opacity:0},{opacity:1}],500); }
  if(to>=0) $('bar').classList.remove('away');
  ink.lines = S.ink[at+'.'+step] || []; busy = false;
}
const next = () => at===last ? go(-1) : step<stepsOf(P())-1 ? go(at,step+1) : go(at+1);
const back = () => step>0 ? go(at,step-1) : go(at-1, at>0 ? stepsOf(PAGES[at-1])-1 : 0);

/* ---------- buttons ---------- */
const shake = el => { el.classList.remove('no','up'); void el.offsetWidth; el.classList.add('no'); };
const DO = {
  start: () => at<0 && go(0), back, next,
  ru: () => setRu(!ru), pen: () => setPen(!penMode), erase: () => { ink.lines = []; },
  say: el => say(el.dataset.n),
  play: () => {
    if(reading){ player.paused ? player.play().catch(()=>{}) : player.pause(); showPlay(); return; }
    const p = P(); if(p.kind==='talk') return listen(); if(p.kind!=='roles' || !step) return run(reads());
    const i = S.turn<turns().length ? S.turn : 0; mine(i) ? (mark(i), run(turns()[i].slice(1), ()=>mark(i))) : cue(i);       // the pupil's own line: how it sounds
  },
  role: el => takeRole(el.dataset.w), swap: () => takeRole(S.role==='A' ? 'H' : 'A'),
  turn: el => { const i = +el.dataset.i; cue(mine(i) ? i+1 : i); },
  answer: el => { const s = P().steps[step], i = +el.dataset.i, n = s.o[i]; if(S.right[s.q]){ if(i===s.ok) say(n); return; }
    hush(); choose(n); if(i!==s.ok){ drops(WRONG); el.classList.add('bad'); shake(el); setTimeout(()=>el.classList.remove('bad'),900); return; }
    S.right[s.q] = true; el.classList.add('yes'); el.parentElement.classList.add('done'); text.querySelector('.quote').classList.remove('wait'); $('then')?.classList.remove('off'); drops(GOOD); say(n,350); ready(); },
  gift: el => { say(el.dataset.n); if(S.row>=P().rows) return; S.gifts[S.row] = el.dataset.n; const free = [...Array(P().rows).keys()].filter(i=>!S.gifts[i]); S.row = free.length ? (free.find(i=>i>S.row) ?? free[0]) : P().rows; gifts(); },
  slot: el => { const i = +el.dataset.i; if(S.gifts[i]) S.gifts[i] = null; S.row = i; gifts(); },
};
const ink = startInput({stage, canvas:$('ink'), act:el=>{ if(!busy) DO[el.dataset.do](el); }, canDraw:()=>at>=0&&!busy, penOn:()=>penMode, onInk:v=>{ $('erase').hidden = !v; }});
addEventListener('keydown', e => {
  if(e.key==='ArrowRight'||e.key==='PageDown'){ e.preventDefault(); at<0 ? go(0) : (at<last||step<stepsOf(P())-1) && next(); }
  else if(e.key==='ArrowLeft'||e.key==='PageUp'){ e.preventDefault(); at>=0 && back(); }
  else if((e.key==='Enter'||e.key===' ') && document.activeElement?.matches?.('span[data-do]')){ e.preventDefault(); if(!busy) DO[document.activeElement.dataset.do](document.activeElement); }
});
let ft = 0; const refit = () => { cancelAnimationFrame(ft); ft = requestAnimationFrame(fit); }; addEventListener('resize',refit); visualViewport?.addEventListener('resize',refit);
$('picA').src = IMG.presents; showPlay(); draw(); fit(); document.fonts?.ready.then(lay);
}
