{
const $ = id => document.getElementById(id), stage = $('stage'), page = $('page'), text = $('text');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let at = -1, step = 0, busy = false, chosen = null, ru = false, penMode = false, W = 1648, H = 1008, tall = false, scale = 1;
let S; const fresh = () => ({open:{}, turned:{}, found:false, right:{}, gifts:[], row:0, ink:{}}); S = fresh();     // what the pupil has done so far
const last = PAGES.length-1, P = () => PAGES[at], picOf = i => i<0 ? 'rabbit' : PAGES[i].pic || 'blank', stepsOf = p => p.kind==='ask' ? p.steps.length : p.kind==='find' ? 2 : 1;
const pics = {}; for(const n of ['rabbit','blank',...PAGES.map(p=>p.pic).filter(Boolean)]){ pics[n] = new Image(); pics[n].src = IMG[n]; pics[n].decode?.().catch(()=>{}); }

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
const player = new Audio(); let queue = [], reading = false, later = 0;    // reading = the whole page is being read
const ICON = {play:'<svg viewBox="0 0 24 24"><path d="M8 5.500v13l10.500-6.500z" fill="currentColor"/></svg>', pause:'<svg viewBox="0 0 24 24" stroke-width="3"><path d="M9 6v12M15 6v12"/></svg>'};
const showPlay = () => { const on = reading && !player.paused; $('play').innerHTML = on ? ICON.pause : ICON.play; $('play').classList.toggle('lit',on); };
function hush(){ clearTimeout(later); player.pause(); queue = []; reading = false; showPlay(); }
function speak(n){ if(!VOICE[n]) return; player.src = VOICE[n]; player.play().catch(()=>{}); showPlay(); }
function say(n, wait){ hush(); choose(n); wait ? later = setTimeout(()=>speak(n),wait) : speak(n); }
player.addEventListener('ended', () => { if(queue.length){ const n = queue.shift(); later = setTimeout(()=>{ if(reading){ choose(n); speak(n); } }, 420); } else { reading = false; showPlay(); } });
// what ▶ reads on this page, in order
function reads(){
  const p = P(), s = p.steps?.[step];
  if(p.kind==='read') return p.list || [p.head,...p.text].filter(Boolean);
  if(p.kind==='check') return p.rows.flatMap(([q,a],i)=>S.open[a]?[q,a]:[q]);
  if(p.kind==='books') return p.books.flatMap(b=>[b[2],b[3]]);
  if(p.kind==='find') return step ? ['u0','u1',...(S.open.u1a?['u1a']:[]),'u2',...(S.open.u2a?['u2a']:[])] : ['d6','d7','d8'];
  if(p.kind==='cards') return [...p.words.map(w=>S.turned[w]?'un'+w:w),'inaccurate','independent'];
  if(p.kind==='ask') return S.right[s.q] ? [s.q,s.o[s.ok],s.line[1]] : [s.q,...s.o];
  return [p.task,...p.chips];
}

/* ---------- pages ---------- */
$('dots').innerHTML = PAGES.map(()=>'<i></i>').join('');
const say_ = (n,cls='') => `<span class="say soft ${cls}" data-do="say" data-n="${n}" role="button" tabindex="0">${SAY[n][0]}</span>`;
const task = p => p.task ? `<div class="task up"><b class="ex">${p.ex}</b><span>${say_(p.task)}</span></div>` : '';
const up = i => `class="up" style="--i:${i}"`, face = w => `<img alt="${w==='A'?'Alice':'Humpty Dumpty'}" src="${IMG[w==='A'?'f-alice':'f-humpty']}">`;
const TICK = '<svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
const reveal = (a,pic) => `<div class="ans ${S.open[a]?'':'shut'}"><p>${say_(a)}</p>${pic?`<img alt="" src="${IMG['f-'+pic]}">`:''}<button class="ask soft" data-do="open" data-n="${a}" aria-label="Check the answer">?</button></div>`;
const MAKE = {
  cover: () => `<div id="cover"><h1 id="title">Lewis<br>Carroll<br><span>and Alice</span></h1><button id="start" data-do="start">Start <svg width="26" height="26" viewBox="0 0 24 24" stroke-width="2.600"><path d="M9 5l7 7-7 7"/></svg></button></div>`,
  read: p => `<div id="read"><div id="flow"></div><div id="lead"></div><div id="body">${p.study?'<div class="up"><span class="kicker">Study skills</span></div>':''}${p.head?`<h2 class="up">${say_(p.head)}</h2>`:''}${task(p)}`+
    (p.list || p.text).map((n,i)=>`<p class="up${p.list?' q':''}" style="--i:${i+1}">${p.list?`<b class="n">${i+1}</b>`:''}${say_(n)}</p>`).join('')+'</div></div>',
  check: p => `<div id="plain">${task(p)}<div class="four">${p.rows.map(([q,a,pic],i)=>`<div class="card up" style="--i:${i+1}"><div class="qq"><p><b class="n">${i+1}</b>${say_(q)}</p></div>${reveal(a,pic)}</div>`).join('')}</div></div>`,
  books: p => `<div id="plain"><div class="two">${p.books.map(([pic,year,t,s],i)=>`<div class="card up" style="--i:${i}"><div class="win"><img alt="" src="${IMG[pic]}" style="${pic==='cat'?'width:117%;top:-1%':'width:117%;right:-1%'}"><span class="year">${year}</span></div><h2>${say_(t)}</h2><p>${say_(s)}</p></div>`).join('')}</div></div>`,
  find: p => step===0 ?
    `<div id="plain"><div class="side"><div class="left">${task(p)}${[['H','d6'],['A','d7'],['H','d8']].map(([w,n],i)=>`<div class="talk ${w} up" style="--i:${i+1}">${face(w)}<div data-n="${n}" class="line">${SAY[n][0].split(' ').map(x=>`<span class="word soft${/^un/.test(x)&&S.found?' yes':''}" data-do="word">${/^un/.test(x)&&S.found?SAY.u0[0]:x}</span>`).join(' ')}</div></div>`).join('')}</div>${shot(p.pics[0])}</div></div>` :
    `<div id="plain"><div class="side"><div class="left"><div class="big up">${say_('u0')}</div>${[['u1','u1a'],['u2','u2a']].map(([q,a],i)=>`<div class="card reveal up" style="--i:${i+1}"><div class="qq">${say_(q)}</div>${reveal(a)}</div>`).join('')}</div>${shot(p.pics[0])}</div></div>`,
  cards: p => `<div id="plain">${task(p)}<div class="six">${p.words.map((w,i)=>`<button class="card flip soft up${S.turned[w]?' turned':''}" style="--i:${i+1}" data-do="turn" data-w="${w}"><span class="pic"><img alt="" src="${IMG['w-'+w]}"><img alt="" src="${IMG['w-un'+w]}"></span><span class="w">${un(w)}</span></button>`).join('')}<div class="card but up" style="--i:6"><small>but:</small><p>${say_('inaccurate')}</p><p>${say_('independent')}</p></div></div></div>`,
  ask: p => { const s = p.steps[step], ok = S.right[s.q]; return `<div id="plain"><div class="side"><div class="left${ok?' done':''}">${task(p)}<div class="steps up">${p.steps.map((x,i)=>`<i class="${i===step?'now':S.right[x.q]?'ok':''}">${i+1}</i>`).join('')}</div><div class="quest up" style="--i:1">${say_(s.q)}</div>`+
    s.o.map((o,i)=>`<button class="opt soft up${ok&&i===s.ok?' yes':''}" style="--i:${i+2}" data-do="answer" data-i="${i}" data-n="${o}"><span>${SAY[o][0]}</span>${TICK}</button>`).join('')+
    `<div class="talk quote ${s.line[0]}${ok?'':' wait'}">${face(s.line[0])}<div>${say_(s.line[1])}</div></div></div>${shot(s.pic,s.then,ok)}</div></div>`; },
  gifts: p => `<div id="plain">${task(p)}<div class="gift"><div class="card list up" style="--i:1"><div class="row top"><span>Name</span><span>Birthday</span><span>Present</span></div>${Array.from({length:p.rows},(_,i)=>`<div class="row"><span></span><span></span><span class="slot soft" data-do="slot" data-i="${i}" role="button" tabindex="0"></span></div>`).join('')}</div><div class="chips">${p.chips.map((c,i)=>`<button class="chip soft up" style="--i:${2+i*.4}" data-do="gift" data-n="${c}">${SAY[c][0]}</button>`).join('')}</div></div></div>`,
};
const shot = (a,b,done) => `<div class="shot up" style="--i:1"><img alt="" src="${IMG[a]}">${b?`<img id="then" alt="" src="${IMG[b]}" class="${done?'':'off'}">`:''}</div>`;
function draw(){
  const kind = at<0 ? 'cover' : P().kind; text.innerHTML = MAKE[kind](at<0?null:P()); page.classList.toggle('painted', kind==='cover'||kind==='read');
  if(kind==='gifts') gifts(); lay(); ring();
  $('dots').querySelectorAll('i').forEach((d,i)=>d.classList.toggle('now',i===at));
  $('next').firstElementChild.textContent = at===last ? 'Again' : 'Next'; ready();
}
function ready(){ const p = at<0 ? {} : P(), v = p.kind==='ask' ? S.right[p.steps[step].q] : p.kind==='find' ? (step ? S.open.u1a&&S.open.u2a : S.found) : p.kind==='check' ? p.rows.every(r=>S.open[r[1]]) : p.kind==='cards' ? p.words.every(w=>S.turned[w]) : false; $('next').classList.toggle('ready',!!v); }
// the largest letters that fit
function lay(){
  if(at<0) return; const p = P(), body = $('body');
  if(body){
    const k = 1600/1672, gap = 32, lead = $('lead'), room = 800;
    $('flow').style.shapeOutside = 'polygon('+[...OUTLINE[p.pic].map(([x,y])=>`${Math.min(room,x*k-52-gap).toFixed(0)}px ${(y*k).toFixed(0)}px`),'800px 900px','800px 0px'].join(',')+')';
    const top = tall ? 34 : 46, end = tall ? $('read').clientHeight-34 : 862;
    for(let fs = 58; fs>=30; fs--){ $('read').style.setProperty('--fs',fs+'px'); lead.style.height = top+'px'; if(top+body.offsetHeight>end) continue;
      for(let y = (top+end-body.offsetHeight)/2.2; ; y = Math.max(top,y-12)){ lead.style.height = y+'px'; if(y+body.offsetHeight<=end || y<=top) return; } }
  } else { const left = text.querySelector('.side .left'), room = tall ? $('plain').clientHeight-500 : $('plain').clientHeight; if(left) for(let fs = 50; fs>=30; fs--){ left.style.setProperty('--fs',fs+'px'); if(left.offsetHeight<=room) break; } }
}
function ring(){ const r = at>=0 && P().pic==='boat' && RING[chosen], c = $('ring').firstElementChild; if(r){ c.setAttribute('cx',r[0]); c.setAttribute('cy',r[1]); c.setAttribute('r',r[2]); } $('ring').classList.toggle('on',!!r); }
function choose(n){
  chosen = n; text.querySelectorAll('.say[data-n],.chip').forEach(s=>s.classList.toggle('on',s.dataset.n===n));
  text.querySelectorAll('.flip').forEach(f=>f.classList.toggle('on',n===f.dataset.w||n==='un'+f.dataset.w));
  const show = ru && n; if(show) $('sub').firstElementChild.textContent = SAY[n][1]; $('sub').classList.toggle('on',!!show); $('bar').classList.toggle('ru',!!show); ring();
}
function setRu(v){ ru = v; $('ru').classList.toggle('lit',v); $('ru').setAttribute('aria-pressed',v); const p = at<0 ? {} : P(); choose(v && !chosen ? (p.kind==='ask' ? p.steps[step].q : p.kind==='find'&&step ? 'u0' : p.task || reads()[0]) : chosen); }
function setPen(v){ penMode = v; $('pen').classList.toggle('lit',v); $('pen').setAttribute('aria-pressed',v); }
function gifts(){ text.querySelectorAll('.slot').forEach((s,i)=>{ const g = S.gifts[i]; s.textContent = g ? SAY[g][0] : ''; s.classList.toggle('now',!g && i===S.row); }); }

/* ---------- turning the pages ---------- */
const HOLE = '92.500% 68.500%', play = (el,frames,ms,easing='ease-in-out') => el.animate(frames,{duration:ms,easing,fill:'both'});
async function iris(pic, from, ms){                       // the next picture opens like the way out of the rabbit hole
  const b = $('picB'); b.src = IMG[pic]; await b.decode?.().catch(()=>{}); b.hidden = false;
  const a = play(b,[{clipPath:`circle(0% at ${from})`},{clipPath:`circle(118% at ${from})`}],ms,'cubic-bezier(.45,.05,.35,1)'); await a.finished.catch(()=>{});
  $('picA').src = IMG[pic]; await $('picA').decode?.().catch(()=>{}); a.cancel(); b.hidden = true;
}
async function go(to, st=0){
  if(busy) return; busy = true; hush(); setRu(false); choose(null); $('next').classList.remove('ready');
  if(at>=0) S.ink[at+'.'+step] = ink.lines; ink.lines = [];
  const from = at, a = picOf(at), b = picOf(to); at = to; step = st;
  if(to<0){ setPen(false); $('bar').classList.add('away'); S = fresh(); }
  if(from===to){ draw(); }
  else if(calm || tall || a===b){ if(a!==b) $('picA').src = IMG[b]; draw(); }
  else {
    page.classList.toggle('painted',true);
    if(from<0){
      drops(FALL); text.querySelectorAll('h1,#start').forEach(e=>e.classList.add('leaving'));
      const img = $('picA'), hole = $('hole'); img.style.transformOrigin = HOLE; hole.hidden = false;
      const z = play(img,[{transform:'none'},{transform:'scale(6.500)'}],1250,'cubic-bezier(.6,0,.85,.35)');
      const d = hole.animate([{transform:'scale(0)',offset:0},{transform:'scale(.32)',offset:.38},{transform:'scale(15)',offset:1}],{duration:1250,easing:'cubic-bezier(.6,0,.8,.5)',fill:'both'});
      await d.finished.catch(()=>{}); text.innerHTML = ''; z.cancel(); await iris(b,'50% 46%',900); d.cancel(); hole.hidden = true;
    } else { text.innerHTML = ''; ring(); await iris(b, to>from ? '62% 50%' : '38% 50%', 700); }
    draw();
  }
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
  play: () => { if(reading){ player.paused ? player.play().catch(()=>{}) : player.pause(); showPlay(); return; } hush(); const l = reads().filter(n=>VOICE[n]); if(!l.length) return; queue = l.slice(1); reading = true; choose(l[0]); speak(l[0]); },
  open: el => { S.open[el.dataset.n] = true; el.parentElement.classList.remove('shut'); drops(GOOD); say(el.dataset.n,350); ready(); },
  word: el => { hush(); if(!/^un/.test(el.textContent)){ drops(WRONG); shake(el); return; } S.found = true; el.innerHTML = SAY.u0[0]; el.classList.add('yes'); drops(GOOD); say('u0',350); ready(); },
  turn: el => { const w = el.dataset.w, v = S.turned[w] = !S.turned[w]; el.classList.toggle('turned',v); say(v?'un'+w:w); ready(); },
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
$('picA').src = IMG.rabbit; showPlay(); draw(); fit(); document.fonts?.ready.then(lay);
}
