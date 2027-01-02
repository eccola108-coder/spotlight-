{
/* ---------- the exercise: '#' is a gap ---------- */
const titles=['Обложка','Правило','Golden autumn','The palace gardens','A Saturday picnic','By the fountain','A question for Sandy','Письмо целиком'];
const pairs=[
 {pic:'street',text:['Together with the residents, we # the last days of sunshine.','This is a quiet time of year, and so Betty and I # our stay.'],
  ru:'Вместе с местными жителями мы наслаждаемся последними солнечными днями. В это время года здесь тихо, и нам с Бетти очень нравится отдыхать здесь.'},
 {pic:'palace',text:['Today we # historical monuments.','We # in the gardens of Catherine’s Palace outside the city.'],
  ru:'Сегодня мы не осматриваем исторические памятники. Мы отдыхаем в садах Екатерининского дворца за городом.'},
 {pic:'picnic',text:['It is Saturday, so many families # in the woods','and # picnics on the grass.'],
  ru:'Сегодня суббота, и многие семьи гуляют в лесу и устраивают пикники на траве.'},
 {pic:'fountain',text:['Betty #.','She # a cool drink by one of the fountains.'],
  ru:'Бетти отдыхает. Она пьёт прохладный напиток у одного из фонтанов.'},
 {pic:'writing',text:['I # a few postcards.','When # to visit this wonderful city?'],
  ru:'Я пишу несколько открыток. Когда ты планируешь посетить этот чудесный город?'}];
/* be: 0 am, 1 is, 2 are; mid: the word that stands between; v: book verb, its -s form, its -ing form; cut / add: letters that change before -ing */
const gaps=[
 {be:2,v:['enjoy','enjoys','enjoying'],who:'<b>We</b> = мы.',how:'К enjoy просто добавляем -ing.',
  why:'<b>We</b> сочетается с <b>are</b>. К enjoy просто добавляем -ing.'},
 {be:2,v:['enjoy','enjoys','enjoying'],who:'<b>Betty and I</b> = мы (we).',how:'Буква y в enjoy остаётся.',
  why:'<b>Betty and I</b> означает «мы», поэтому <b>are</b>. Буква y остаётся.'},
 {be:2,mid:'not',v:['visit','visits','visiting'],who:'<b>We</b> = мы.',how:'В этом слове t не удваиваем.',
  why:'В отрицании <b>not</b> стоит после <b>are</b>. В visiting одна t.'},
 {be:2,v:['relax','relaxes','relaxing'],who:'<b>We</b> = мы.',how:'К relax просто добавляем -ing.',
  why:'<b>We</b> сочетается с <b>are</b>. К relax просто добавляем -ing.'},
 {be:2,v:['walk','walks','walking'],who:'<b>Many families</b> = они (they).',how:'К walk просто добавляем -ing.',
  why:'<b>Many families</b> — «многие семьи», это они, поэтому <b>are</b>.'},
 {be:2,v:['have','has','having'],cut:1,who:'<b>Many families</b> = они (they).',how:'В have убираем e перед -ing.',
  why:'Have теряет e. Можно и без второго are: <b>and having</b> picnics.'},
 {be:1,v:['rest','rests','resting'],who:'<b>Betty</b> = она (she).',how:'К rest просто добавляем -ing.',
  why:'<b>Betty</b> — это она (she), поэтому <b>is</b>.'},
 {be:1,v:['drink','drinks','drinking'],who:'<b>She</b> = она.',how:'К drink просто добавляем -ing.',
  why:'<b>She</b> сочетается с <b>is</b>. К drink просто добавляем -ing.'},
 {be:0,v:['write','writes','writing'],cut:1,who:'<b>I</b> = я.',how:'В write убираем e перед -ing.',
  why:'<b>I</b> сочетается с <b>am</b>, а write теряет e.'},
 {be:2,mid:'you',v:['plan','plans','planning'],add:'n',who:'<b>You</b> = ты. Это вопрос.',how:'В plan удваиваем n.',
  why:'В вопросе <b>are</b> стоит перед <b>you</b>. В planning две n.'}];
const BE=['am','is','are'];
/* the right form stands now first, now second, now third */
const ORDER=[[0,2,1],[2,0,1],[1,0,2],[0,2,1],[2,1,0],[0,1,2],[1,2,0],[2,0,1],[0,1,2],[1,2,0]];

const $=s=>document.querySelector(s),root=document.body,slide=$('#slide');
const I={mail:'M21.2 8.4c.5.4.8 1 .8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10c0-.6.3-1.2.8-1.6l8-6a2 2 0 0 1 2.4 0zM22 10l-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 10',
 menu:'M4 4h6v6H4zM14 4h6v6h-6zM14 14h6v6h-6zM4 14h6v6H4z',left:'M19 12H5M12 19l-7-7 7-7',right:'M5 12h14M12 5l7 7-7 7',
 full:'M15 3h6v6M21 3l-7 7M3 21l7-7M9 21H3v-6',shrink:'M14 10l7-7M20 10h-6V4M3 21l7-7M4 14h6v6',x:'M18 6 6 18M6 6l12 12',tick:'m4 12.5 5 5L20 6.5',
 again:'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5',turn:'M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3',
 bulb:'M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5M9 18h6M10 22h4',
 pen:'M4 20l1.2-4.6L16.6 4a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8 4 20zM14.5 6.1l3.4 3.4'};
const icon=n=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+I[n]+'"/></svg>';
const calm=matchMedia('(prefers-reduced-motion:reduce)');

/* ---------- pictures come after the page ---------- */
const pics={};
window.PIC=(n,src)=>{
 pics[n]=src;
 if(n==='cover'){const i=new Image();i.onload=()=>{$('#bg').style.backgroundImage='url('+src+')';$('#bg').classList.add('in')};i.src=src}
 document.querySelectorAll('img[data-pic="'+n+'"]').forEach(i=>i.src=src);
};
const img=(n,c='')=>'<img alt="" class="'+c+'" data-pic="'+n+'"'+(pics[n]?' src="'+pics[n]+'"':'')+'>';

/* ---------- what is done ---------- */
let page=0,subject=0,mode=0,cur=0,help=false,busy=false,turnNo=0;
const be=Array(10).fill(false),vb=Array(10).fill(false),slip=Array(10).fill(false);let wrong=[];
const own=p=>p>1&&p<7?[(p-2)*2,(p-2)*2+1]:[];
const ready=p=>own(p).length>0&&own(p).every(k=>vb[k]);
const left=()=>vb.filter(v=>!v).length;

/* ---------- pieces of a page ---------- */
const verb=(k,fresh)=>{const g=gaps[k],b=g.v[0];return '<span>'+(g.cut?b.slice(0,-1):b)+'</span>'+(g.cut?'<span class="cut">'+b.slice(-1)+'</span>':'')+(g.add?'<span class="add">'+g.add+'</span>':'')+'<span class="suf">ing</span>'};
function gapHTML(k){
 const g=gaps[k];
 return '<span class="gap" data-act="gap:'+k+'" data-k="'+k+'"><i>'+(k+1)+'</i><span class="slot b">?</span>'+(g.mid?'<span>'+g.mid+'</span>':'')+'<span class="slot v" style="width:'+(g.v[2].length*.6+.9).toFixed(2)+'em">'+g.v[0]+'</span></span>';
}
const line=(t,k,how)=>'<p>'+t.replace(/#(\S*)/,(m,end)=>'<span class="glue">'+how(k)+end+'</span>')+'</p>';
const postcard=(pic,ru)=>'<div class="card"><button class="post" data-act="flip" aria-label="Открытка: перевернуть"><span class="face f">'+img(pic)+'</span><span class="face r"><span>'+ru+'</span></span></button><button class="flip" data-act="flip">'+icon('turn')+'<span>Перевод</span></button></div>';

function go(n){
 if(n<0||n>7)return;
 page=n;help=false;busy=false;wrong=[];turnNo++;
 root.className=n===0?'cover':n===1?'rule':n===7?'end':'task';
 root.classList.toggle('pen',penOn);
 $('#menu').hidden=true;
 $('#title').innerHTML=icon('mail')+'<span>'+(n===0?'English Post':n===1?'Present Continuous':titles[n])+'</span>';
 $('#prev').disabled=!n;
 $('#next').innerHTML=icon(n===7?'again':'right');$('#next').setAttribute('aria-label',n===7?'На обложку':'Дальше');
 $('#counter').textContent=(n+1)+' / 8';
 if(n===0)cover();else if(n===1)rule();else if(n===7)letter();else exercise();
 bar();redraw();fit();leavesOn();
}
function bar(){
 $('#steps').innerHTML=titles.map((t,i)=>'<button data-act="go:'+i+'" aria-label="'+(i+1)+'. '+t+'" class="'+(i===page?'on ':'')+(ready(i)?'ok':'')+'"></button>').join('');
 $('#next').classList.toggle('ready',ready(page));
}
function cover(){
 slide.innerHTML='<section><p class="label">Упражнение 8</p><h1>Present<br><b>Continuous</b></h1><p class="sub">Открытка из Петербурга</p><p class="goal">Помоги Энн дописать открытку: поставь глаголы в Present Continuous. Печатать не нужно, выбирай готовые слова.</p><button class="primary" data-act="go:1">Начать урок'+icon('right')+'</button></section>';
}

/* ---------- the rule ---------- */
function rule(){
 const ru=[['Я пишу открытку.','Бетти пьёт лимонад.','Мы гуляем в парке.'],['Я не пишу открытку.','Бетти не пьёт лимонад.','Мы не гуляем в парке.'],['Я пишу открытку?','Бетти пьёт лимонад?','Мы гуляем в парке?']][mode][subject];
 const who=['I','Betty','We'][subject],rest=[['writing','a postcard'],['drinking','lemonade'],['walking','in the park']][subject];
 const a='<span class="be-c">'+(mode===2?BE[subject][0].toUpperCase()+BE[subject].slice(1):BE[subject])+'</span>',w='<span>'+(mode===2&&who==='We'?'we':who)+'</span>';
 const say='<p class="say1">'+(mode===2?a+w:w+a)+(mode===1?'<span class="be-c">not</span>':'')+'<span class="ing-c">'+rest[0]+'</span><span>'+rest[1]+(mode===2?'?':'.')+'</span></p>';
 const seg=(act,names,on)=>'<div class="seg">'+names.map((t,i)=>'<button data-act="'+act+':'+i+'" aria-pressed="'+(i===on)+'">'+t+'</button>').join('')+'</div>';
 slide.innerHTML='<section class="sheetpage r"><p class="todo">Энн пишет, что происходит сейчас:<b class="be">am / is / are</b>+<b class="in">глагол с -ing</b></p>'+
 '<div class="paper">'+say+'<p class="why">'+nb(['Сначала кто, потом am, is или are, потом глагол с -ing.','Говорим «не»: добавляем not после am, is или are.','Спрашиваем: am, is или are ставим в самое начало.'][mode])+'</p>'+
 '<div class="table">'+[['I'],['he, she, it'],['we, you, they']].map((t,i)=>'<div class="'+(i===subject?'on':'')+'">'+t+'<b>'+BE[i]+'</b></div>').join('')+'</div></div>'+
 postcard(['writing','fountain','street'][subject],ru)+
 '<div class="tray"><span>Герой</span>'+seg('subject',['I','Betty','We'],subject)+'<span>Фраза</span>'+seg('mode',['Утверждение','Отрицание','Вопрос'],mode)+'</div>'+
 '<div class="help"><button class="primary" data-act="go:2">К упражнению'+icon('right')+'</button></div></section>';
}

/* ---------- two gaps of the postcard ---------- */
function exercise(){
 const p=pairs[page-2],[a,b]=own(page);
 cur=vb[a]?vb[b]?-1:b:a;
 slide.innerHTML='<section class="sheetpage"><p class="todo">Поставь глаголы в Present Continuous:<b class="be">am / is / are</b>+<b class="in">глагол с -ing</b></p><div class="paper">'+p.text.map((t,i)=>line(t,a+i,gapHTML)).join('')+'</div>'+postcard(p.pic,p.ru)+'<div class="tray"></div><div class="help"></div></section>';
 paintGaps();tray();helper();
}
function paintGaps(fresh=-1){
 for(const e of slide.querySelectorAll('.gap')){
  const k=+e.dataset.k,[b,v]=e.querySelectorAll('.slot');
  b.textContent=be[k]?BE[gaps[k].be]:'?';b.classList.toggle('ok',be[k]);b.classList.toggle('now',!be[k]);
  if(vb[k]){if(!v.classList.contains('ok'))v.innerHTML=verb(k)}else v.textContent=gaps[k].v[0];
  v.classList.toggle('ok',vb[k]);v.classList.toggle('now',be[k]&&!vb[k]);v.classList.toggle('fresh',k===fresh);
  e.classList.toggle('cur',k===cur);e.classList.toggle('done',vb[k]);
  e.setAttribute('aria-label','Пропуск '+(k+1)+(vb[k]?': '+answer(k):''));
 }
}
const answer=k=>[BE[gaps[k].be],gaps[k].mid,gaps[k].v[2]].filter(Boolean).join(' ');
/* "-ing" never breaks at the end of a line */
const nb=t=>t.replace(/-ing/g,'<span class="glue">-ing</span>');
function tray(){
 const t=slide.querySelector('.tray');t.classList.remove('in');void t.offsetWidth;t.classList.add('in');
 t.classList.toggle('fin',cur<0);
 if(cur<0){t.innerHTML=help?'<div class="say">'+own(page).map(k=>'<p><i>'+(k+1)+'</i><span>'+nb(gaps[k].why)+'</span></p>').join('')+'</div>':'<p>'+icon('tick')+'Готово, всё верно!</p>';if(help)shrink(t.querySelector('.say'),3.1,2.4);return}
 const second=be[cur],g=gaps[cur],words=second?ORDER[cur].map(i=>[i,g.v[i]]):BE.map((w,i)=>[i,w]);
 t.innerHTML='<div class="step"><em>Шаг '+(second?2:1)+' из 2</em><span>'+(second?'Выбери форму глагола <b>'+g.v[0]+'</b>':'Выбери <b>am</b>, <b>is</b> или <b>are</b>')+'</span></div><div class="cards">'+
 words.map(([i,w])=>'<button class="word'+(wrong.includes(i)?' bad':'')+'" data-act="word:'+i+'">'+w+(wrong.includes(i)?icon('x'):'')+'</button>').join('')+'</div>';
}
const WHO='<div class="who"><span>I</span>'+icon('right')+'<b>am</b><span>he, she, it</span>'+icon('right')+'<b>is</b><span>we, you, they</span>'+icon('right')+'<b>are</b></div>';
function helper(){
 const h=slide.querySelector('.help'),fin=cur<0,open=help&&!fin;
 h.classList.toggle('open',open);
 h.innerHTML=(fin?'<button class="primary" data-act="next">'+(page===6?'Всё письмо':'Дальше')+icon('right')+'</button>':'')+'<button class="ask" data-act="help" aria-expanded="'+help+'">'+icon(help?'x':'bulb')+(fin?'Почему так?':'Подсказка')+'</button>'+
 (open?'<div class="say">'+nb(be[cur]?'<p>После am, is, are нужен глагол с <b>-ing</b>.</p><p>'+gaps[cur].how+'</p>':'<p>'+gaps[cur].who+'</p>'+WHO)+'</div>':'');
 const s=h.querySelector('.say');if(s)shrink(s,2.8,2.2);
}
function choose(i,from){
 if(busy||cur<0||wrong.includes(i))return;
 const k=cur,g=gaps[k],second=be[k],right=i===(second?2:g.be),word=second?g.v[i]:BE[i];
 const b=slide.querySelector('[data-act="word:'+i+'"]');
 $('#live').textContent=word+(right?': верно':': неверно');
 if(!right){
  if(from?.classList.contains('ghost'))from.remove();
  wrong.push(i);slip[k]=true;b.classList.add('bad');b.insertAdjacentHTML('beforeend',icon('x'));
  drop([330,262]);if(!help){help=true}helper();return;
 }
 busy=true;const no=turnNo;
 b.classList.add('good');
 const slot=slide.querySelector('.gap[data-k="'+k+'"] .slot.'+(second?'v':'b'));
 const land=()=>{
  if(no!==turnNo)return;
  if(second)vb[k]=true;else be[k]=true;
  paintGaps(second?k:-1);
  const fin=second&&ready(page);
  drop(fin?[523,659,784]:[523,784]);
  setTimeout(()=>{
   if(no!==turnNo)return;
   busy=false;wrong=[];help=false;
   if(second)cur=own(page).find(j=>!vb[j])??-1;
   paintGaps(second?k:-1);tray();helper();bar();
  },calm.matches?0:second?850:260);
 };
 if(calm.matches){from?.classList.contains('ghost')&&from.remove();land();return}
 const c=from?.classList.contains('ghost')?from:ghost(b),f=c.getBoundingClientRect(),to=slot.getBoundingClientRect();
 c.animate([{transform:'none',opacity:1},{transform:'translate('+(to.left+to.width/2-f.left-f.width/2)+'px,'+(to.top+to.height/2-f.top-f.height/2)+'px) scale(.6)',opacity:.85}],{duration:240,easing:'cubic-bezier(.3,.7,.3,1)'}).onfinish=()=>{c.remove();land()};
}
function ghost(t){
 const r=t.getBoundingClientRect(),c=t.cloneNode(true);
 c.classList.remove('lift','good');c.classList.add('ghost');c.removeAttribute('data-act');c.setAttribute('aria-hidden','true');
 Object.assign(c.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
 root.append(c);return c;
}

/* ---------- the finished letter ---------- */
function letter(){
 const first=vb.filter((v,k)=>v&&!slip[k]).length,rest=left();
 const shown=k=>vb[k]?'<mark class="'+(slip[k]?'slip':'')+'">'+answer(k)+'</mark>':gapHTML(k);
 const put=(p,i)=>p.text.map((t,j)=>t.replace(/#(\S*)/,(m,end)=>'<span class="glue">'+shown(i*2+j)+end+'</span>')).join(' ');
 slide.innerHTML='<section class="letterpage"><div class="top"><div><p>'+(rest?'Осталось пропусков: <b>'+rest+'</b>':'Верно с первого раза: <b>'+first+' из 10</b>')+'</p>'+
 (rest?'<p class="legend">Нажми на пропуск, чтобы вернуться к нему.</p>':first<10?'<p class="legend">Так отмечено, <mark>что повторить</mark></p>':'')+'</div><button class="pill" data-act="again">Пройти заново</button></div>'+
 '<div class="paper letter">'+'<div>'+img('palace','stamp')+'<p>Dear Sandy,</p><p>Greetings from St Petersburg! We are here for the lovely Golden Autumn. '+put(pairs[0],0)+'</p></div><p>'+pairs.slice(1).map((p,i)=>put(p,i+1)).join(' ')+'</p><p>I hope all is well back home.</p><p>Love, Ann</p></div></section>';
 for(const e of slide.querySelectorAll('.gap')){const k=+e.dataset.k;if(be[k]){const b=e.querySelector('.slot');b.textContent=BE[gaps[k].be];b.classList.add('ok')}}
}

/* ---------- text as large as the sheet allows ---------- */
function shrink(e,max,min){
 let s=max;const over=()=>e.scrollHeight>e.clientHeight+1||e.scrollWidth>e.clientWidth+1;
 e.style.fontSize=s+'rem';
 while(s>min&&over())e.style.fontSize=(s=Math.round((s-.1)*10)/10)+'rem';
}
function fit(){
 const tall=innerHeight>innerWidth,p=slide.querySelector('.paper'),r=slide.querySelector('.face.r');
 if(p&&page>1)shrink(p,page===7?(tall?3.6:3.5):(tall?4.6:4.7),2.2);
 const s=slide.querySelector('.say1');
 if(s){s.style.fontSize='';let n=5.6;s.style.fontSize=n+'rem';while(n>3&&s.offsetHeight>n*1.5*parseFloat(getComputedStyle(document.documentElement).fontSize))s.style.fontSize=(n=Math.round((n-.2)*10)/10)+'rem'}
 if(r)shrink(r,3.4,1.8);
 const h=slide.querySelector('.say');if(h)shrink(h,cur<0?3.1:2.8,2.2);
}

/* ---------- what a tap does ---------- */
let penOn=false;
function setPen(on){penOn=on;root.classList.toggle('pen',on);$('#pen').setAttribute('aria-pressed',on)}
function press(el){
 const b=el.closest('[data-act]');if(!b||b.disabled)return;
 const [act,n]=b.dataset.act.split(':'),i=+n;
 if(act==='close'){if(el===b||el.closest('.round'))$('#menu').hidden=true;return}
 if(act==='word')return choose(i,b);
 if(act==='go'){drop([440]);go(i)}
 else if(act==='next')go((page+1)%8);
 else if(act==='prev')go(page-1);
 else if(act==='gap'){
  if(page===7){go(2+Math.floor(i/2))}
  if(!busy&&!vb[i]&&cur!==i){cur=i;wrong=[];help=false;drop([440]);paintGaps();tray();helper()}
 }
 else if(act==='subject'||act==='mode'){if(act==='mode')mode=i;else subject=i;drop([440]);rule();fit()}
 else if(act==='flip'){const p=slide.querySelector('.post'),on=p.classList.toggle('back');slide.querySelector('.flip span').textContent=on?'Картинка':'Перевод'}
 else if(act==='help'){if(!busy){help=!help;helper();if(cur<0)tray()}}
 else if(act==='again'){for(const a of [be,vb,slip])a.fill(false);strokes.forEach(s=>s.length=0);setPen(false);go(2)}
 else if(act==='menu'){
  $('#menu>div').innerHTML='<h3>Содержание<button class="round" data-act="close" aria-label="Закрыть">'+icon('x')+'</button></h3>'+titles.map((t,j)=>'<button class="item'+(j===page?' on':'')+'" data-act="go:'+j+'"><b>'+(j+1)+'</b>'+t+(ready(j)?icon('tick'):'')+'</button>').join('');
  $('#menu').hidden=false}
 else if(act==='full'){const d=document;(d.fullscreenElement?d.exitFullscreen():d.documentElement.requestFullscreen())?.catch?.(()=>{})}
 else if(act==='pen')setPen(!penOn);
 else if(act==='wipe'){strokes[page].length=0;redraw()}
}

/* ---------- quiet water drops ---------- */
let ac,out;
function sound(){
 if(!ac)try{
  ac=new (window.AudioContext||window.webkitAudioContext)();out=ac.createGain();out.gain.value=.24;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=1500;out.connect(f);f.connect(ac.destination);
 }catch(e){ac=null}
 if(ac&&ac.state!=='running')ac.resume();
}
function drop(notes){
 if(!ac)return;
 notes.forEach((hz,i)=>{
  const t=ac.currentTime+.02+i*.13,o=ac.createOscillator(),g=ac.createGain();
  o.frequency.setValueAtTime(hz*1.35,t);o.frequency.exponentialRampToValueAtTime(hz,t+.05);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.6,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.32);
  o.connect(g);g.connect(out);o.start(t);o.stop(t+.35);
 });
}

/* ---------- red pen: every page keeps its own notes ---------- */
const cv=$('#ink'),cx=cv.getContext('2d'),strokes=Array.from({length:8},()=>[]);let ink=null,drawn=0;
const pt=e=>[e.clientX/innerWidth,e.clientY/innerHeight];
function trace(s){
 const W=cv.width,H=cv.height,p=s.map(([x,y])=>[x*W,y*H]);
 cx.beginPath();cx.moveTo(...p[0]);
 if(p.length<2)cx.lineTo(p[0][0]+.1,p[0][1]);
 for(let i=1;i<p.length-1;i++)cx.quadraticCurveTo(...p[i],(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2);
 if(p.length>1)cx.lineTo(...p[p.length-1]);
 cx.stroke();
}
function redraw(){
 const d=Math.min(devicePixelRatio||1,2),W=Math.round(innerWidth*d),H=Math.round(innerHeight*d);
 if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
 cx.clearRect(0,0,W,H);cx.strokeStyle='#d3222a';cx.lineCap=cx.lineJoin='round';
 cx.lineWidth=Math.max(2.6,.5*parseFloat(getComputedStyle(document.documentElement).fontSize))*d;
 strokes[page].forEach(trace);if(ink)trace(ink);
 cv.hidden=$('#wipe').hidden=!strokes[page].length&&!ink;
}
function extend(){
 if(!ink||ink.length-1<=drawn)return;
 const P=i=>[ink[i][0]*cv.width,ink[i][1]*cv.height],M=i=>{const a=P(i),b=P(i+1);return[(a[0]+b[0])/2,(a[1]+b[1])/2]};
 cx.beginPath();cx.moveTo(...(drawn?M(drawn-1):P(0)));
 for(let i=drawn;i<ink.length-1;i++)i?cx.quadraticCurveTo(...P(i),...M(i)):cx.lineTo(...M(0));
 cx.stroke();drawn=ink.length-1;
}
const begin=q=>{ink=[q];drawn=0;cv.hidden=false};
let queued=false;
const later=()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;if(g?.write)extend();else if(g?.ghost)carry()})}};

/* ---------- touches: one finger taps or carries a card, a palm does nothing, the Pencil writes ---------- */
let g=null,penId=null,penSeen=-1e4,crowd=false;const fingers=new Set();
const cancel=()=>{if(!g)return;g.ghost?.remove();g.word?.classList.remove('lift');const w=g.write;if(w)ink=null;g=null;if(w)redraw()};
const carry=()=>{g.ghost.style.transform='translate3d('+(g.px-g.x)+'px,'+(g.py-g.y)+'px,0)'};
const under=e=>{const el=document.elementFromPoint(e.clientX,e.clientY);return el&&el!==document.documentElement?el:root};
addEventListener('pointerdown',e=>{
 if(e.pointerType==='mouse'&&e.button)return;
 if(e.isPrimary&&e.pointerType==='touch'){fingers.clear();crowd=false;if(g&&!g.pen)cancel()}
 const pen=e.pointerType==='pen';
 if(pen){cancel();penId=e.pointerId;penSeen=performance.now()}
 else if(e.pointerType==='touch'){
  fingers.add(e.pointerId);
  if(penId!==null||performance.now()-penSeen<500)return;
  if(fingers.size>1){crowd=true;if(!g?.pen)cancel();return}
  if(crowd)return;
 }
 if(g)return;
 const el=under(e),b=el.closest('[data-act]'),word=b?.classList.contains('word')&&!b.classList.contains('bad')&&!busy?b:null;
 const writes=(pen||penOn)&&!el.closest('footer,#menu');
 g={id:e.pointerId,x:e.clientX,y:e.clientY,el,word,pen,may:writes,write:writes&&!(pen&&b)};
 if(g.write)begin(pt(e));
},true);
addEventListener('pointermove',e=>{
 if(e.pointerType==='pen')penSeen=performance.now();
 if(!g||e.pointerId!==g.id)return;
 const far=Math.hypot(e.clientX-g.x,e.clientY-g.y);
 if(g.may&&!g.write&&far>8){g.write=true;begin([g.x/innerWidth,g.y/innerHeight])}
 if(g.write){(e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]).forEach(c=>ink.push(pt(c)));later();return}
 if(g.word&&far>14&&!g.ghost){g.ghost=ghost(g.word);g.word.classList.add('lift')}
 if(g.ghost){g.px=e.clientX;g.py=e.clientY;later()}
},true);
const up=e=>{
 fingers.delete(e.pointerId);
 if(e.pointerId===penId){penId=null;penSeen=performance.now()}
 const many=crowd;if(!fingers.size)crowd=false;
 if(!g||e.pointerId!==g.id)return;
 const me=g;
 if(e.type==='pointercancel'||many&&!me.pen){cancel();return}
 g=null;sound();
 if(me.write){strokes[page].push(ink);ink=null;redraw();return}
 if(me.ghost){
  me.word.classList.remove('lift');
  const c=me.ghost;c.style.transform='translate3d('+(e.clientX-me.x)+'px,'+(e.clientY-me.y)+'px,0)';
  const box=c.getBoundingClientRect(),sheet=slide.querySelector('.paper').getBoundingClientRect();
  Object.assign(c.style,{transform:'',left:box.left+'px',top:box.top+'px'});
  /* a small slip of the finger is still a tap; a card let go over the sheet goes to its place */
  const near=Math.hypot(e.clientX-me.x,e.clientY-me.y)<70,over=e.clientX>sheet.left&&e.clientX<sheet.right&&e.clientY>sheet.top&&e.clientY<sheet.bottom;
  if(near||over)choose(+me.word.dataset.act.split(':')[1],c);
  if(c.isConnected&&!(near||over)){const h=me.word.getBoundingClientRect();c.animate([{transform:'none'},{transform:'translate('+(h.left-box.left)+'px,'+(h.top-box.top)+'px)'}],{duration:220,easing:'ease-out'}).onfinish=()=>c.remove()}
  return;
 }
 if(Math.hypot(e.clientX-me.x,e.clientY-me.y)<24){const b=me.el.closest('[data-act]');if(b&&under(e).closest('[data-act]')===b)press(me.el)}
};
addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true);
/* the native click is used only for the keyboard */
addEventListener('click',e=>{if(e.detail===0&&e.target.closest?.('button')){sound();press(e.target)}else e.preventDefault()},true);
const stop=e=>{if(e.cancelable)e.preventDefault()};
for(const t of ['touchmove','touchend','gesturestart','gesturechange','gestureend','contextmenu','dblclick','dragstart','selectstart','wheel'])document.addEventListener(t,stop,{passive:false});
document.addEventListener('touchstart',e=>{if(e.touches.length>1)stop(e)},{passive:false});
document.addEventListener('touchend',()=>{if(ac&&ac.state!=='running')ac.resume()},{passive:true});
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='Escape')$('#menu').hidden=true;
 if(!$('#menu').hidden)return;
 if(e.key==='ArrowRight'&&page<7)go(page+1);if(e.key==='ArrowLeft')go(page-1);
});
addEventListener('blur',()=>{fingers.clear();crowd=false;penId=null;cancel()});
addEventListener('resize',()=>{redraw();fit();size()});

/* ---------- autumn leaves: on the cover and over the finished letter, never during the work ---------- */
let sky,fall,view,leaves=[],time=0,then=0,until=0,running=false;
function size(){if(!sky)return;sky.setPixelRatio(Math.min(1.4,devicePixelRatio));sky.setSize(innerWidth,innerHeight,false);view.aspect=innerWidth/innerHeight;view.updateProjectionMatrix()}
window.LEAVES=()=>{
 const T=window.THREE;
 try{
  sky=new T.WebGLRenderer({canvas:$('#wind'),alpha:true,antialias:true});
  fall=new T.Scene();view=new T.PerspectiveCamera(45,1,.1,40);view.position.z=9;
  const shape=new T.Shape();shape.moveTo(0,-.8);shape.lineTo(-.035,-.35);
  for(const sign of [-1,1]){
   const path=[[.47,-.42],[.4,-.23],[.84,.12],[.59,.16],[.58,.44],[.26,.24],[.31,.74],[.14,.62],[0,1.06]];
   for(const [x,y] of sign===-1?path:path.reverse())shape.lineTo(x*sign,y)}
  shape.lineTo(.035,-.35);shape.lineTo(.03,-.8);shape.closePath();
  const geo=new T.ShapeGeometry(shape),at=geo.attributes.position;
  for(let i=0;i<at.count;i++)at.setZ(i,.26*Math.abs(at.getX(i))+.06*at.getY(i)**2);
  geo.computeVertexNormals();
  const light=new T.DirectionalLight(0xffebc6,2.3);light.position.set(3,6,4);fall.add(light,new T.AmbientLight(0xffe6d3,1.65));
  for(let i=0;i<24;i++){
   const leaf=new T.Mesh(geo,new T.MeshStandardMaterial({color:[0xf57722,0xffbc38,0xc44111,0xf19525][i%4],side:T.DoubleSide,transparent:true}));
   leaf.scale.setScalar(.038+Math.random()*.104);leaf.position.z=-3+Math.random()*6;leaves.push(leaf);fall.add(leaf)}
 }catch(e){sky=null}
 size();leavesOn();
};
function leavesOn(){
 const on=sky&&!calm.matches&&(page===0||page===7&&!left());
 $('#wind').hidden=!on;until=page===7?performance.now()+6500:Infinity;
 if(on&&!running){running=true;then=performance.now();requestAnimationFrame(draw)}
}
function draw(now){
 if($('#wind').hidden){running=false;return}
 const end=Math.min(1,Math.max(0,(until-now)/1500));
 if(!end){$('#wind').hidden=true;running=false;return}
 requestAnimationFrame(draw);
 if(now-then<30)return;
 time+=Math.min(.06,(now-then)/1000);then=now;
 leaves.forEach((l,i)=>{
  const h=2*(9-l.position.z)*Math.tan(Math.PI/8),w=h*view.aspect,phase=i*2.39,u=(time*(.028+.005*(i%6))+i*.618)%1;
  l.position.y=h*(.57-u*1.14);
  l.position.x=w*((i*.382+.05*Math.sin(time*.6+phase)+.12*u)%1-.5);
  l.rotation.set(.7*Math.sin(phase+time),phase+time*.97,.85*Math.cos(phase+time*.72)+phase);
  l.material.opacity=page===7?.8*end:(l.position.x<-.05*w&&Math.abs(l.position.y)<.29*h?.07:.91);
 });
 sky.render(fall,view);
}

/* ---------- start ---------- */
document.querySelector('[data-act=menu]').innerHTML=icon('menu');$('#full').innerHTML=icon('full');$('#prev').innerHTML=icon('left');$('#pen').innerHTML=icon('pen');
if(!document.fullscreenEnabled)$('#full').hidden=true;
document.addEventListener('fullscreenchange',()=>{$('#full').innerHTML=icon(document.fullscreenElement?'shrink':'full')});
go(0);
document.fonts?.ready.then(fit);
window.GAME={go,press,get s(){return{page,cur,help,busy,be:be.slice(),vb:vb.slice(),slip:slip.slice(),wrong:wrong.slice(),pen:penOn}}};
}
