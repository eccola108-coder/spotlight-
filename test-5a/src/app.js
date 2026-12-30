const $=(q,r=document)=>r.querySelector(q),all=(q,r=document)=>[...r.querySelectorAll(q)];
const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const icon=(d,w=2.4)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';
const OK=icon('M5 13l4.5 4.5L19 7',3.4),NO=icon('M6.5 6.5l11 11M17.5 6.5l-11 11',3.4),PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 4.5v15l13-7.5z"/></svg>',PAUSE='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 4.5h4.2v15H6zM13.8 4.5H18v15h-4.2z"/></svg>';
const key=TEST.key,COVER=-1,SUM=9;
const pad=n=>String(n).padStart(2,'0'),fmt=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t%60));
const today=()=>{const d=new Date();return pad(d.getDate())+'.'+pad(d.getMonth()+1)+'.'+d.getFullYear()};
const defaults=()=>({a:Array(51).fill(''),f:{31:[],32:[],33:[],34:[],35:[]},page:COVER,at:0,started:false,finished:false,li:0,timed:true,deadline:0,left:2400,elapsed:false,date:today()});
let s=defaults(),on=0,told=0;

let saving=0;
function dump(){const ink={};for(const [k,b] of Object.entries(Input.book))if(b.lines.length)ink[k]={...b,lines:b.lines.map(l=>({...l,p:l.p.map(p=>[Math.round(p[0]*10)/10,Math.round(p[1]*10)/10])}))};return{s,ink}}
function save(){clearTimeout(saving);saving=setTimeout(()=>{try{sessionStorage.setItem(key,JSON.stringify(dump()))}catch(e){}},250)}

const cur=()=>chapters[s.page],chapterOf=n=>chapters.find(c=>c.ids.includes(n));
const tokens=n=>prompts[n-31].slice(0,-1).split('/');
const answered=n=>n>30&&n<36?s.f[n].length===tokens(n).length:!!s.a[n];
const correct=n=>!!s.a[n]&&(s.a[n]===solutions[n]||s.a[n]===also[n]);
const wrong=n=>answered(n)&&!correct(n);   // shown at once, while the pupil works
const points=c=>c.ids.filter(correct).length*c.per,score=()=>chapters.reduce((t,c)=>t+points(c),0);
const grade=c=>points(c)===c.max?'right':points(c)*2>=c.max?'some':'miss';
const filled=()=>solutions.filter((_,n)=>n&&answered(n)).length;
const missing=()=>solutions.findIndex((_,n)=>n&&!answered(n));
const follow=n=>{const ids=cur().ids,i=ids.indexOf(n),k=ids.length;for(let j=1;j<=k;j++){const m=ids[(i+j+k)%k];if(!answered(m))return m}return 0};

/* ---------- pages ---------- */
const eg=h=>'<div class="eg"><i>e.g.</i><div>'+h+'</div></div>';
const q=(n,h)=>'<div class="q" id="q'+n+'"'+(s.finished?' data-t data-why="'+n+'"':'')+'><b class="num">'+n+'</b><div>'+h+'</div></div>';
const badge=n=>s.finished?'<span class="mark'+(correct(n)?'':' no')+'">'+(correct(n)?OK:NO)+'</span>':'';
const halves=(a,k)=>'<div class="two" style="--r:'+k+'">'+a.join('')+'</div>';   // k lines in the left column
const tail=(t,b)=>b?t.replace(/(\S+)$/,'<span class="nb">$1'+b+'</span>'):t;   // the mark stays with the last word
// a gap with the sign that follows it, never torn apart
function gap(n,after='',tag='span'){
 if(s.finished){const ok=correct(n);return '<'+tag+' class="nb"><span class="gap '+(ok?'good':'bad')+'">'+(s.a[n]?esc(s.a[n]):'—')+'</span>'+(ok?'':'<ins>'+esc(solutions[n])+'</ins>')+after+badge(n)+'</'+tag+'>'}
 return '<span class="nb"><button class="gap" data-t data-g="'+n+'"></button>'+after+'</span>'
}
const put1=(t,n)=>{const [a,b]=t.split('_'),m=b.match(/^[.!?,]*/)[0];return a+gap(n,m)+b.slice(m.length)};
const pick=(n,v,l,cls,extra='')=>'<button class="'+cls+(s.finished&&v===solutions[n]?' key':'')+'" data-t '+(s.finished?'data-why="'+n+'"':'data-n="'+n+'" data-v="'+v+'"')+' aria-pressed="'+(s.a[n]===v)+'"'+extra+'>'+l+'</button>';
const views=[
()=>eg('Everyone is getting ready to <em>celebrate</em> New Year’s Day.')+halves(blanks.map((t,i)=>q(i+1,put1(t,i+1))),5),
()=>pairs('He is <b>doing/<u>making</u></b> the decorations for the party.'),
()=>eg('It’s a great party! Come …… and have some fun.<span class="egopt"><b class="ring">A</b>over</span><span class="egopt"><b>B</b> under</span><span class="egopt"><b>C</b> to</span>')+
 halves(three.map(([t,...o],j)=>q(16+j,'<div>'+tail(t,badge(16+j))+'</div><div class="opts">'+o.map((x,k)=>pick(16+j,letters[k],'<b>'+letters[k]+'</b>'+x,'opt')).join('')+'</div>')),3),
()=>pairs('It <b><u>is</u>/are</b> raining today.'),
()=>'<div class="swing"><div class="story">'+TEST.story.replace(/\{(\d+)\}/g,(_,n)=>verb(+n))+'</div>'+photo('E','photo')+'</div>',
()=>eg('to/Peter/going/the/festival/is. &ensp;<em>Peter is going to the festival.</em>')+halves(prompts.map((t,j)=>{const n=31+j,ok=correct(n);
 return q(n,'<div class="set">'+t.split('/').join('/<wbr>')+'</div>'+(s.finished?'<div class="ln '+(ok?'good':'bad')+'"><span>'+tail(esc(s.a[n])||'—',badge(n))+'</span></div>'+(ok?'':'<ins class="fix">'+solutions[n]+'</ins>'):'<div class="ln" data-t data-g="'+n+'" role="button" tabindex="0"></div>'))}),3),
()=>'<div class="match"><div><div class="q eg"><i>e.g.</i><div>Are you having fun?<span class="letterF">F</span></div></div>'+matchQ.map((t,j)=>q(36+j,t+gap(36+j))).join('')+'</div><div>'+
 matchA.map((t,i)=>'<button class="tile reply'+(i===5?' used':'')+'" data-t '+(i===5||s.finished?'disabled':'data-w="'+letters[i]+'"')+'><b>'+letters[i]+'</b><span>'+t+'</span></button>').join('')+'</div></div>',
()=>'<div class="passage"><p>'+story.replace(/\[(\d+):(.+?)\]/g,'<mark data-h="$1">$2</mark>')+'</p>'+photo('H')+'</div>'+
 halves(['<div class="q eg"><i>e.g.</i><div>'+TEST.example[0]+'<br><em>'+TEST.example[1]+'</em></div></div>',...reading.map((t,j)=>q(41+j,'<div>'+t+'</div>'+gap(41+j)))],3),
()=>sounds()
];
// the photos come after the page has opened: each has its room from the start
const photo=(k,cls='')=>'<img'+(cls?' class="'+cls+'"':'')+' data-img="'+k+'" style="aspect-ratio:'+TEST[k].size+'"'+(IMG[k]?' src="'+IMG[k]+'"':'')+' alt="'+(IMG[k]?TEST[k].alt:'')+'">';
const ready=[];   // unpacked beforehand, so that a photo is there as soon as its page opens
function arrived(k){const i=new Image();i.src=IMG[k];i.decode?.().catch(()=>{});ready.push(i);all('[data-img="'+k+'"]').forEach(e=>{e.src=IMG[k];e.alt=TEST[k].alt})}
const verb=n=>'<span class="nb" id="q'+n+'"'+(s.finished?' data-t data-why="'+n+'"':'')+'><b>'+n+')</b> '+gap(n)+'</span> <b>('+verbs[n-26]+')</b>';
const pairs=e=>eg(e)+cur().ids.map(n=>{const [t,a,b]=two[n],[x,y]=t.split('_');return q(n,'<span class="s">'+x+'<span class="nb">'+pick(n,a,a,'pick')+'<span class="slash">/</span>'+pick(n,b,b,'pick')+'</span>'+tail(y,badge(n))+'</span>')}).join('');

function go(n){
 if(n===SUM&&!s.finished||n<COVER||n>SUM)return;
 shut();if(s.page===8&&n!==8)pause();
 s.page=n;if(n>=0&&n<9)s.at=n;
 const c=cur();on=0;
 page.className=(c?c.id:n===COVER?'cover':'results')+(s.finished?' done':'');
 $('header').hidden=n===COVER;$('#sect').textContent=c?c.title:'Итоги';
 if(n===COVER)page.innerHTML=cover();
 else if(n===SUM)page.innerHTML=results();
 else{
  const tray=s.finished?(n===8?'':'<div class="tray after"></div>'):'ADEFH'.includes(c.id)&&c.id!=='D'?'<div class="tray"></div>':'';
  page.innerHTML='<div class="head"><b class="letter">'+c.id+'</b><h2>'+c.task+'</h2>'+'<button class="soft" id="why" data-t lang="ru">Почему так?</button>'+
  (n===8?'<div class="bar"><button id="play" data-t aria-label="Слушать"></button><button id="again" class="pill" data-t lang="ru">Ещё раз</button></div>':'')+'<div class="marks"><span>Marks:\n'+c.ids.length+'×'+c.per+'</span><span><b>'+(s.finished?points(c):'&nbsp;')+'</b>'+c.max+'</span></div></div>'+(s.finished?'':tray)+'<div class="body">'+views[n]()+'</div>';
  if(!s.finished)on=follow(c.to);
  if(n===8)sync();
 }
 paint();Input.page(n);fit();save()
}
/* what changes while the pupil works; the page itself stays in place */
function paint(fresh){
 const c=cur();
 if(c&&!s.finished){
  const tray=$('.tray'),v=c.ids.map(n=>s.a[n]);
  all('.gap').forEach(g=>{const n=+g.dataset.g;g.classList.toggle('on',n===on);flag(g,wrong(n),n===fresh);g.innerHTML=s.a[n]?'<span'+(n===fresh?' class="new" style="display:inline-block"':'')+'>'+esc(s.a[n])+'</span>':'';g.setAttribute('aria-label','Пропуск '+n+': '+(s.a[n]||'пусто')+(wrong(n)?', неверно':''))});
  all('.ln').forEach(l=>{const n=+l.dataset.g,w=tokens(n),a=s.f[n];l.classList.toggle('on',n===on);flag(l,wrong(n),n===fresh);l.setAttribute('aria-label','Предложение '+n+': '+(s.a[n]||'пусто')+(wrong(n)?', неверно':''));
   l.innerHTML=a.map((k,i)=>'<button data-t data-x="'+n+'-'+i+'"'+(n===fresh&&i===a.length-1?' class="new"':'')+'>'+(i?w[k]:w[k][0].toUpperCase()+w[k].slice(1))+(a.length===w.length&&i===a.length-1?prompts[n-31].slice(-1):'')+'</button>').join('')});
  all('[data-n]').forEach(b=>{const n=+b.dataset.n,my=s.a[n]===b.dataset.v;b.setAttribute('aria-pressed',my);flag(b,my&&wrong(n),n===fresh)});
  if(c.id==='A')tray.innerHTML=bank.map(w=>w==='celebrate'?'<del>celebrate</del>':tile(w,v.includes(w))).join('');
  if(c.id==='H')tray.innerHTML=answersH.map(w=>tile(w,v.includes(w))).join('');
  if(c.id==='E')tray.innerHTML=answersE.map(w=>tile(w,v.includes(w))).join('');
  if(c.id==='F'){const n=on||lastF;tray.innerHTML=tokens(n).map((w,k)=>'<button class="tile'+(s.f[n].includes(k)?' used':'')+'" data-t data-k="'+k+'">'+w+'</button>').join('');if(on)lastF=on}
  if(c.id==='G')all('.reply[data-w]').forEach(b=>b.classList.toggle('used',v.includes(b.dataset.w)));
  if(tray)tray.classList.toggle('wait',!on);
  $('#why').style.visibility=c.ids.some(answered)?'':'hidden'   // there is something to explain
 }
 $('#count').textContent=s.finished?score()+' / 80':filled()+' / 50';
 $('#count').title=s.finished?'Баллы':'Ответов';
 $('#tabs').innerHTML=s.page===COVER?'':chapters.map((c,i)=>{const k=c.ids.filter(answered).length;return '<button data-t data-go="'+i+'"'+(i===s.page?' aria-current="page"':'')+' class="'+(s.finished?grade(c):k===c.ids.length?'full':k?'part':'')+'" aria-label="'+c.id+'. '+c.title+'">'+c.id+'</button>'}).join('')+(s.finished?'<button data-t data-go="9" lang="ru"'+(s.page===SUM?' aria-current="page"':'')+'>Итоги</button>':'');
 const next=$('#next');next.hidden=s.page===COVER||s.page===SUM;$('#prev').hidden=s.page===COVER;
 next.textContent=s.page===8?s.finished?'Итоги':'Сдать тест':'Дальше';
 clock()
}
let lastF=31;
// a wrong answer: red, with a cross; it moves a little only at the moment when it is given
function flag(e,no,now){e.classList.toggle('wrong',no);e.classList.remove('shake');if(no&&now){void e.offsetWidth;e.classList.add('shake')}}
const tile=(w,used)=>'<button class="tile'+(used?' used':'')+'" data-t data-w="'+esc(w)+'">'+w+'</button>';

/* ---------- answers ---------- */
function choose(n){                         // a gap is tapped
 Snd.soft();
 if(n===on&&s.a[n]&&cur().id!=='F'){s.a[n]=''}
 on=n;paint();save()
}
function word(w){                           // a word card is tapped
 if(!on)return;
 const n=on,k=cur().ids.find(i=>s.a[i]===w);
 if(k===n||k&&correct(k))return;             // a word that stands in its right place stays there
 if(k)s.a[k]='';
 s.a[n]=w;if(!wrong(n))on=follow(n);         // after a mistake the same gap waits for another word
 said(n);paint(n);save()
}
const sentence=n=>{const w=tokens(n),a=s.f[n];s.a[n]=a.map((k,i)=>i?w[k]:w[k][0].toUpperCase()+w[k].slice(1)).join(' ')+(a.length===w.length?prompts[n-31].slice(-1):'')};
function token(k){
 if(!on)return;
 const n=on,a=s.f[n],i=a.indexOf(k);
 if(i>=0)a.splice(i,1);else a.push(k);
 sentence(n);if(correct(n))on=follow(n);said(n);paint(i<0?n:0);save()
}
function back(d){                           // a word in the line is tapped: it goes back to the cards
 const [n,i]=d.split('-').map(Number);Snd.soft();
 if(n===on||answered(n)&&!on){s.f[n].splice(i,1);sentence(n)}
 on=n;paint();save()
}
function choice(n,v){s.a[n]=s.a[n]===v?'':v;said(n);paint(n);save()}
const said=n=>wrong(n)?Snd.no():Snd.tap();

/* ---------- listening ---------- */
let asked=-1e9,want=false;
const seek=t=>{if(player.readyState)player.currentTime=t;else player.addEventListener('loadedmetadata',()=>{player.currentTime=t},{once:true})};
function play(){want=true;asked=performance.now();const p=player.play();if(p)p.catch(()=>{})}
// if Safari did not count the first sign of the touch, the end of the touch starts the recording
addEventListener('touchend',()=>{if(want&&player.paused&&performance.now()-asked<500)player.play().catch(()=>{})},true);
function pause(){want=false;player.pause()}
function part(i,start){s.li=i;seek(marks[i]);if(start&&player.src)play();sync();save()}
// all the questions with all their pictures on one sheet, as in the booklet
const sounds=()=>halves(soundQ.map(([t,...o],i)=>{const n=45+i;
 return '<div class="q sq"'+(i?' id="q'+n+'"':'')+' data-i="'+i+'"><button class="line" data-t data-part="'+i+'">'+(i?'<b class="num">'+n+'</b>':'<b class="num"><i>e.g.</i></b>')+'<span>'+tail(t,i?badge(n):'')+'</span><u></u></button><div class="cards'+(i?'':' words')+'">'+o.map((x,k)=>{const v=letters[k];
  return '<button class="card'+(s.finished&&(i?v===solutions[n]:k===1)?' key':'')+'" '+(i?s.finished?'data-t data-why="'+n+'"':'data-t data-n="'+n+'" data-v="'+v+'"':'disabled')+' aria-pressed="'+(i?s.a[n]===v:k===1)+'" aria-label="'+v+'. '+x+'"><span class="tick"><b>'+v.toLowerCase()+'</b><span>'+OK+'</span></span>'+(i?art(i-1,k):'<span>'+x+'</span>')+'</button>'}).join('')+'</div></div>'}),3);
function art(r,c){const Y=[6,354,689,1007,1332,1619],X=[0,325,640,971],w=X[c+1]-X[c],h=Y[r+1]-Y[r];return '<span class="art" style="aspect-ratio:'+w+'/'+h+';background-size:'+971/w*100+'% '+1619/h*100+'%;background-position:'+X[c]/(971-w)*100+'% '+Y[r]/(1619-h)*100+'%"></span>'}
// the question that sounds now is lit
function sync(){
 const b=$('#play');if(!b||s.page!==8)return;
 const t=player.currentTime;
 if(!player.paused&&!player.seeking)while(s.li<5&&t>=marks[s.li+1]-.05)s.li++;
 const end=marks[s.li+1]||player.duration||1e9;
 all('.sq').forEach((e,i)=>{e.classList.toggle('now',i===s.li);if(i===s.li)$('u',e).style.setProperty('--k',Math.max(0,Math.min(1,(t-marks[i])/(end-marks[i]))))});
 b.disabled=!player.src;   // the recording is the last to arrive
 const mode=player.paused?'play':'pause';
 if(b.dataset.m!==mode){b.dataset.m=mode;b.innerHTML=player.paused?PLAY:PAUSE;b.setAttribute('aria-label',player.paused?'Слушать':'Пауза')}
}
['play','pause','timeupdate','seeked','ended','loadedmetadata'].forEach(n=>player.addEventListener(n,()=>{if(n==='ended')want=false;sync()}));
function toggle(){
 if(!player.paused)return pause();
 if(player.ended)return part(0,true);
 play();sync()
}

/* ---------- time ---------- */
const left=()=>s.deadline?Math.max(0,Math.ceil((s.deadline-Date.now())/1000)):s.left;
const resume=()=>{if(s.timed&&!s.finished&&s.left>0&&!s.deadline)s.deadline=Date.now()+s.left*1000};
const hold=()=>{if(s.deadline){s.left=left();s.deadline=0}};
function clock(){
 const c=$('#clock');c.hidden=!s.timed||s.finished||!s.started;if(c.hidden)return;
 const t=left();
 if(!t&&!s.elapsed){s.elapsed=true;s.left=s.deadline=0;save();pause();
  ask('40 минут прошли','Ответы сохранены. Можно сдать тест или спокойно закончить работу.',[['Закончить работу','shut'],['Сдать тест','finish',1]])}
 c.disabled=s.elapsed;c.classList.toggle('off',!s.deadline&&!s.elapsed);c.classList.toggle('late',!!s.deadline&&t<=300||s.elapsed);
 $('#time').textContent=(s.deadline||s.elapsed?'':'стоп ')+fmt(t);
 c.setAttribute('aria-label',s.deadline?'Остановить время':'Продолжить время')
}
setInterval(clock,500);

/* ---------- windows ---------- */
function ask(h,p,b){veil.innerHTML='<div role="dialog" aria-modal="true" lang="ru"><h1>'+h+'</h1><p>'+p+'</p><div>'+b.map(([t,a,m])=>'<button class="pill'+(m?' main':'')+'" data-t data-do="'+a+'">'+t+'</button>').join('')+'</div></div>';veil.hidden=false;shut()}
function submit(){
 if(s.finished)return go(SUM);
 const n=filled(),m=missing();pause();
 ask('Сдать тест?','Готово ответов: '+n+' из 50.'+(n<50?' За пустые места баллов не будет.':'')+' Потом ответы изменить нельзя.',[['Вернуться','shut'],...(n<50?[['К № '+m,'miss']]:[]),['Сдать тест','finish',1]])
}
const acts={
 shut(){},
 miss(){jump(missing())},
 finish(){s.finished=true;hold();pause();go(SUM);Snd.end()},
 burn(){pause();seek(0);const d=s.date;s=defaults();s.date=d;lastF=31;Input.burn();try{sessionStorage.removeItem(key)}catch(e){}go(COVER)}
};
function jump(n){const c=chapterOf(n);if(c.ix===8){s.li=n-45;seek(marks[s.li])}go(c.ix);if(!s.finished&&c.ix!==8&&'AEFGH'.includes(c.id)){on=n;paint()}else if(s.finished)tell(n)}

/* ---------- why it is so ---------- */
const full=n=>{const c=chapterOf(n).id,v=solutions[n];
 return why[n][0]||(c==='A'?blanks[n-1].replace('_',v):two[n]?two[n][0].replace('_',v):c==='C'?three[n-16][0].replace('……',three[n-16][letters.indexOf(v)+1]):c==='F'?correct(n)?s.a[n]:v:c==='G'?matchQ[n-36]+' — '+matchA[letters.indexOf(v)]:reading[n-41]+' — '+v)};
const rule=n=>n>10&&n<16?doMake:n>20&&n<26?beRule:n>30&&n<36?now:'';
function shut(){told=0;const t=$('#tip');t.hidden=true;all('.told').forEach(e=>e.classList.remove('told'));all('.lit').forEach(e=>e.classList.remove('lit'))}
function tell(n){
 if(!s.finished&&!answered(n))return;
 if(told===n)return shut();
 shut();if(!s.finished&&$('[data-g]')){on=n;paint()}
 told=n;
 const [,ru,text,own]=why[n],t=$('#tip'),note=!correct(n)&&s.a[n]&&own&&own[s.a[n]],r=rule(n);
 t.innerHTML='<p class="say" lang="en">'+(n>45?'«'+why[n][0]+'»':esc(full(n)))+'</p><p>'+ru+'</p>'+(r?'<p class="rule">'+r.replace(/<b>-ing/g,'<b class="nb">-ing')+'</p>':'')+(note?'<p class="own">'+note+'</p>':'')+(n>40?'':'<p>'+text.replace(/<b>-ing/g,'<b class="nb">-ing')+'</p>');   // for the reading the place in the text is lit
 t.hidden=false;t.removeAttribute('style');
 const a=$('#q'+n),A=a.getBoundingClientRect(),P=page.getBoundingClientRect(),f=parseFloat(getComputedStyle(page).fontSize);
 $('.num',a)?.classList.add('told');if(!$('.num',a))a.classList.add('told');
 $('mark[data-h="'+n+'"]')?.classList.add('lit');
 // beside the sentence: on the free part of the sheet or on the other column, so that the sentence itself stays in sight
 const box=$('.two,.match,.swing')?.getBoundingClientRect(),c=cur().id,R=Math.max(0,...all('.two>.q').map(e=>e.getBoundingClientRect().left));
 const L='BD'.includes(c)?Math.max(...all('.s').map(e=>e.getBoundingClientRect().right))+f:'GE'.includes(c)?box.left+box.width*(c==='G'?.585:.61):A.left<R-9?R-.3*f:box.left-.3*f;
 const W='BDGE'.includes(c)||A.left<R-9?P.right-.5*f-L:R-L-.8*f;
 if(innerWidth>innerHeight&&W>8*f)for(const k of [.88,.82,.76,.7]){
  t.style.fontSize=k*f+'px';t.style.width=Math.min(W,22*f)+'px';const h=t.offsetHeight,lo=top0();
  if(lo+h<=P.bottom-10){t.style.left=L+'px';t.style.top=Math.max(lo,Math.min(A.top+A.height/2-h/2,P.bottom-h-10))+'px';return}
 }
 t.removeAttribute('style');
 // below its sentence or above it; the text for reading stays in sight
 const top=top0();
 for(const k of [.92,.86,.8,.74,.68]){
  t.style.fontSize=k*f+'px';
  for(const w of [23,30,38]){
   t.style.maxWidth=Math.min(P.width-20,w*k*f)+'px';const h=t.offsetHeight,wd=t.offsetWidth;
   const x=Math.max(P.left+10,Math.min(A.left+1.6*f,P.right-wd-10));
   if(A.bottom+h+.3*f<=P.bottom-10){t.style.left=x+'px';t.style.top=A.bottom+.3*f+'px';return}
   if(A.top-h-.3*f>=top){t.style.left=x+'px';t.style.top=A.top-h-.3*f+'px';return}
   if(k===.68&&w===38){t.style.left=x+'px';t.style.top=Math.max(P.top+4,P.bottom-h-10)+'px'}
  }
 }
}
const top0=()=>($('.passage')||$('.tray:not(.after)')||$('.head')).getBoundingClientRect().bottom+4;   // the word cards and the text for reading stay in sight
// first the mistakes one by one; without mistakes every answer in turn
function explain(){
 Snd.soft();
 const ids=cur().ids.filter(n=>s.finished||answered(n)),bad=ids.filter(n=>!correct(n)),list=bad.length?bad:ids,n=list.find(x=>x>told);
 n?tell(n):shut()
}

/* ---------- cover and results ---------- */
const framed=(()=>{try{return self!==top}catch(e){return true}})();   // printing works only in the file itself
const HAND=icon('M4 20l1.2-4.6L16.4 4.2a1.9 1.9 0 0 1 2.7 0l.7.7a1.9 1.9 0 0 1 0 2.7L8.6 18.8zM14.4 6.2l3.4 3.4',1.8);
function cover(){
 return '<div class="band">TEST 5 '+TEST.letter+' <small>(Module 5)</small></div><div class="id"><div data-hand>NAME:<span class="dots">'+HAND+'</span></div><div>DATE:<span class="dots">'+s.date+'</span></div><div data-hand>CLASS:<span class="dots">'+HAND+'</span></div><div>MARK:<span class="frac"><b>'+(s.finished?score():'')+'</b>80</span></div><div class="time">(Time: 40 minutes)</div></div>'+
 '<div class="low"><div class="list">'+[['A–C','Vocabulary','1–20'],['D–F','Grammar','21–35'],['G','Everyday English','36–40'],['H','Reading','41–45'],['I','Listening','46–50']].map(r=>'<div><b>'+r[0]+'</b><span>'+r[1]+'</span><span>'+r[2]+'</span></div>').join('')+'</div>'+photo('H')+'</div>'+
 '<div class="start" lang="ru"><button class="pill main" id="begin" data-t>'+(s.finished?'К результатам':s.started?'Продолжить':'Начать тест')+'</button>'+(s.finished?'':'<button class="check" id="timed" role="checkbox" data-t aria-checked="'+s.timed+'"><i>'+OK+'</i>40 минут на время</button>')+(framed?'':'<button class="quiet" id="blank" data-t>Печать бланка</button>')+'</div>'
}
function results(){
 const bad=solutions.findIndex((_,n)=>n&&!correct(n)),k=solutions.filter((_,n)=>n&&correct(n)).length;
 return '<div class="body"><div class="sum"><div lang="ru"><h1>Результат</h1><div class="grade">'+score()+'<small> / 80</small></div><div>Верных ответов: '+k+' из 50</div><div class="acts">'+
 (bad>0?'<button class="pill main" data-t data-jump="'+bad+'">К первой ошибке</button>':'<button class="pill main" data-t data-go="0">Посмотреть ответы</button>')+(framed?'':'<button class="quiet" id="print" data-t>Распечатать</button>')+'<button class="quiet" id="new" data-t>Новый тест</button></div></div><div>'+
 chapters.map(c=>'<button class="row '+grade(c)+'" data-t data-go="'+c.ix+'"><b>'+c.id+'</b><span>'+c.title+'</span><small>'+c.from+'–'+c.to+'</small><strong>'+points(c)+' / '+c.max+'</strong></button>').join('')+'</div></div></div>'
}

/* ---------- one place for every tap ---------- */
function hitOn(t){
 const d=t.dataset;
 if(!d.why&&t.id!=='why'&&t.id!=='tip'&&told)shut();
 if(d.do){veil.hidden=true;Snd.soft();return acts[d.do]()}
 if(d.go){Snd.soft();return go(+d.go)}
 if(d.jump){Snd.soft();return jump(+d.jump)}
 if(d.why){Snd.soft();return tell(+d.why)}
 if(d.g)return choose(+d.g);
 if(d.w)return word(d.w);
 if(d.k)return token(+d.k);
 if(d.x)return back(d.x);
 if(d.n)return choice(+d.n,d.v);
 if(d.part)return part(+d.part,true);
 switch(t.id){
 case 'play':return toggle();
 case 'again':return part(s.li,true);
 case 'tip':return shut();
 case 'why':return explain();
 case 'pen':Input.pen(!Input.penOn);return t.setAttribute('aria-pressed',Input.penOn);
 case 'wipe':return Input.clear();
 case 'full':{const r=document.documentElement;return void(document.fullscreenElement?document.exitFullscreen():r.requestFullscreen()).catch(()=>{t.hidden=true})}
 case 'print':return sheet(report());
 case 'blank':return sheet(blank())
 }
 Snd.soft();
 switch(t.id){
 case 'begin':if(!s.finished){s.started=true;resume()}return go(s.finished?SUM:s.at);
 case 'timed':s.timed=!s.timed;if(!s.timed)hold();t.setAttribute('aria-checked',s.timed);return save();
 case 'home':return go(COVER);
 case 'prev':return go(s.page-1);
 case 'next':return s.page===8?submit():go(s.page+1);
 case 'clock':if(s.deadline){hold();pause()}else resume();save();return clock();
 case 'new':return ask('Начать новый тест?','Все ответы, баллы и записи ручкой сотрутся.',[['Отмена','shut'],['Начать заново','burn',1]])
 }
}
addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||s.page<0)return;
 if(e.key==='Escape')return veil.hidden?shut():void(veil.hidden=true);
 if(!veil.hidden)return;
 if(e.key==='ArrowRight'&&s.page<8)go(s.page+1);if(e.key==='ArrowLeft')go(s.page-1);
 if((e.key==='Enter'||e.key===' ')&&e.target.matches('.ln')){e.preventDefault();hitOn(e.target)}});

// the page never scrolls: the letters are as big as the sheet allows
function fit(){
 shut();const upright=innerHeight>innerWidth;
 let f=Math.min(upright?innerHeight*.03:innerHeight*.043,innerWidth*(upright?.044:.031),64);
 if(!upright&&/^[BD]/.test(page.className))f*=.9;   // room for the note beside the sentences
 if(!upright&&/^G/.test(page.className))f*=.88;   // fewer broken lines
 const set=()=>page.style.fontSize=f+'px',over=()=>page.scrollHeight>page.clientHeight+1||page.scrollWidth>page.clientWidth+1||all('.body>*,.q>div,.passage p,.cards,.line,.row,.opts,.list div,.start,.id>div',page).some(e=>e.scrollWidth>e.clientWidth+1);
 // F: there is room for whole sentences from the start
 const lines=s.finished?[]:all('.ln');lines.forEach(l=>{l.innerHTML=solutions[l.dataset.g].split(' ').map(w=>'<button>'+w+'</button>').join('')});
 for(set();over()&&f>8;set())f-=.5;
 if(lines.length)paint();
 Input.size()
}
addEventListener('resize',fit);

/* ---------- start ---------- */
// The page opens as soon as the test itself is here; the photos, the pictures and the recording follow.
let touched=false;
function restore(o){
 if(!o||!o.s||!Array.isArray(o.s.a)||o.s.a.length!==51)return false;
 s=Object.assign(defaults(),o.s);Input.load(o.ink);
 if(!s.finished)for(const c of [chapters[4],chapters[7]])c.ids.forEach(n=>{if(!(c.id==='E'?answersE:answersH).includes(s.a[n]))s.a[n]=''});   // cards that an earlier version had
 return true
}
function show(){seek(marks[s.li]);go(s.page)}
function start(){
 let o=null;try{o=JSON.parse(sessionStorage.getItem(key))}catch(e){}
 $('#full').hidden=!document.fullscreenEnabled;$('main').hidden=false;
 try{restore(o);show()}catch(e){s=defaults();Input.load({});show()}   // a spoilt memory never keeps the test shut
 $('#plain').remove();document.fonts?.ready.then(fit);
 addEventListener('pointerdown',()=>{touched=true},{once:true,capture:true})
}
// after an update of the page the viewer hands the answers over; they are taken if nobody has begun to work
function handed(d){if(!touched&&d&&d.s)try{if(restore(d))show()}catch(e){s=defaults();Input.load({});show()}}
