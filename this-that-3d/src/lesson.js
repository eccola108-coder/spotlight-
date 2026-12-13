import words from './words.json';
import {stageView,start,stopMotion,celebrate} from './stage.js';
const $=id=>document.getElementById(id);
const symbols={
 arrow:'<path d="M4 12h16M13 5l7 7-7 7"/>',
 back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
 down:'<path d="M6 9l6 6 6-6"/>',
 prev:'<path d="M14 5l-7 7 7 7"/>',next:'<path d="M10 5l7 7-7 7"/>',
 volume:'<path d="M3 9h4l5-4v14l-5-4H3ZM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
 muted:'<path d="M3 9h4l5-4v14l-5-4H3Zm13 1 5 5m0-5-5 5"/>',
 expand:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/>',
 shrink:'<path d="M4 9h5V4m11 5h-5V4M9 20v-5H4m11 5v-5h5"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
 close:'<path d="M6 6l12 12M6 18 18 6"/>',
 spark:'<path d="M10 1c1.4 8.6 3.2 10.1 10 11-7.7 1.5-8.8 2.7-10 11-1.6-8.5-2.6-9.4-10-11C7 10.8 8.6 9 10 1M20 0c.6 3.6 1.3 4.1 4 5-2.8.8-3.4 1.4-4 5-.9-3.4-1.3-4.1-4-5 2.7-1 3.3-1.3 4-5"/>',
 pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0"/><circle cx="12" cy="10" r="2.6"/>',
 replay:'<path d="M3 12a9 9 0 1 1 2.2 6M3 5v7h7"/>',
 turn:'<path d="M6 8a9 4.5 0 1 0 12 0m-9 10 3-3-3-3"/><path d="m8 7 4-2 4 2v4l-4 2-4-2z"/>',
 check:'<path d="M4 12l5 5L20 6"/>',
 print:'<path d="M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6Z"/>',
 pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',run:'<path d="M6 4v16l13-8Z"/>'
};
const ico=k=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+symbols[k]+'</svg>';
const names=['Начало','This','That','These','Those','Два вопроса','Мастерская','A, an или без?','Упражнение 7','Игра с Пипом','Памятка'];
const terms=['This','That','These','Those'],rus=['этот, эта, это','тот, та, то','эти','те'];
const audio=new Audio();let audioEl=null,ac=null,muted=false,frozen=matchMedia('(prefers-reduced-motion: reduce)').matches,rate=1,translations=true,alive=false;
let slide=0,i=0,d=0,modeIndex=[0,0,0,1,1,2,4,5,0,0,0],demo=2,lab=0,summary=0,article=0;
let messageTimer;
function notify(s){clearTimeout(messageTimer);$('toast').hidden=false;$('toast').textContent=s;messageTimer=setTimeout(()=>$('toast').hidden=true,2400)}
function hush(){audio.pause();audioEl?.classList.remove('active');audioEl=null}
function voice(code,element){
 if(!window.sounds[code])return;
 const stop=element===audioEl&&!audio.paused;hush();if(stop)return;
 muted=false;audioIcon();audioEl=element;element?.classList.add('active');
 audio.src='data:audio/mpeg;base64,'+window.sounds[code];audio.playbackRate=rate;
 audio.onended=hush;audio.play().catch(e=>{if(e.name!=='AbortError'){hush();notify('Не удалось начать воспроизведение.')}})
}
function tone(success=true){
 if(muted||!window.AudioContext)return;
 if(!ac)ac=new AudioContext();
 ac.resume().catch(()=>{});
 (success?[523,659,784]:[392,330]).forEach((hz,j)=>{
  const at=ac.currentTime+j*.083,o=ac.createOscillator(),gain=ac.createGain();
  o.frequency.value=hz;o.type='sine';gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.052,at+.013);gain.gain.exponentialRampToValueAtTime(.0001,at+.335);
  o.connect(gain);gain.connect(ac.destination);o.start(at);o.stop(at+.36)
 })
}
function audioIcon(){
 $('audio').innerHTML=ico(muted?'muted':'volume');
 const s=muted?'Включить звуковые эффекты':'Выключить звуковые эффекты';
 $('audio').title=s;$('audio').setAttribute('aria-label',s)
}
function btn(act,label,cls='',extra=''){return '<button data-do="'+act+'" class="'+cls+'" '+extra+'>'+label+'</button>'}
function listen(code){return btn('play:'+code,ico('volume'),'listen','title="Послушать" aria-label="Послушать по-английски"')}
function kicker(text){return '<div class="kicker">'+ico('spark')+text+'</div>'}
function question(k){return 'What '+(k<2?'is ':'are ')+terms[k].toLowerCase()+'?'}
function sentence(k,n){return terms[k]+(k<2?' is '+words[n][4]+' '+words[n][0]:' are '+words[n][1])+'.'}
function answer(k,n){
 const w=words[n];return '<strong>'+terms[k]+'</strong>'+(k<2?' <em>is</em> '+w[4]+' '+w[0]:' <em>are</em> '+w[1])+'.'
}
function russian(k,n){
 return (k%2?'Вон там ':'Вот здесь ')+words[n][k<2?2:3]+'.'
}
function example(k,n,ask=true){
 return '<div class="example">'+(ask?'<div class="qrow"><span class="eng" lang="en">'+question(k)+'</span>'+listen('q'+k)+'</div>':'')+'<div class="row"><div class="sentence" lang="en">'+answer(k,n)+'</div>'+listen(k+'-'+n)+'</div>'+(translations?'<div class="translation">'+russian(k,n)+'</div>':'')+'</div>'
}
function selector(n){
 return '<div class="selector">'+btn('noun:-1',ico('prev'),'circle','aria-label="Предыдущий предмет"')+'<select id="noun" aria-label="Предмет из упражнения 7">'+words.map((w,j)=>'<option value="'+j+'" '+(n===j?'selected':'')+'>'+(j+1)+'. '+w[0]+(translations?' — '+w[2]:'')+'</option>').join('')+'</select>'+btn('noun:1',ico('next'),'circle','aria-label="Следующий предмет"')+'</div>'
}
function toggle(k){
 return '<div class="duo">'+[['Близко','Далеко'],['Один','Два']].map((pair,j)=>'<div class="choice">'+pair.map((txt,l)=>{
  const n=j?k%2+2*l:k-k%2+l;
  return btn('mode:'+n,txt,n===k?'on':'','aria-pressed="'+(n===k)+'"')
 }).join('')+'</div>').join('')+'</div>'
}
function table(k){
 return '<div class="grid">'+[0,2,1,3].map(n=>btn('mode:'+n,'<span>'+(n%2?'Далеко':'Близко')+' · '+(n<2?'один':'несколько')+'</span><b lang="en" class="'+(n%2?'away':'near')+'">'+terms[n]+(n<2?' is':' are')+'</b><small>'+rus[n]+'</small>','tile'+(k===n?' on':''),'aria-pressed="'+(k===n)+'"')).join('')+'</div>'
}
const cover=kicker('Английский с Пипом')+'<h1 lang="en" aria-label="This, That, These, Those"><span class="line"><span class="near">This</span><i></i><span class="away">That</span></span><span class="line"><span class="near">These</span><i></i><span class="away">Those</span></span><svg class="under" viewBox="0 0 300 24"><path d="M5 18Q143 -1 293 13"/></svg></h1><p class="lead">Этот или тот? Эти или те?<br>Загляни в комнату Пипа!</p>'+btn('next','Начать урок '+ico('arrow'),'cta launch');
function teach(k){
 const rules=[
  'Телевизор стоит у лапки Пипа. Для одного предмета рядом выбери <b>this</b>.',
  'Телевизор остался один, но теперь он далеко от Пипа. Скажи <b>that</b>. Глагол <b>is</b> остаётся.',
  'Рядом с Пипом два радиоприёмника. Выбери <b>these</b>. Для нескольких предметов нужен глагол <b>are</b>.',
  'Оба радиоприёмника далеко от Пипа. Для нескольких предметов вдали выбери <b>those</b> и <b>are</b>.'
 ];
 return kicker('Правило · '+(k+1)+' из 4')+'<div class="row"><h2 class="big" lang="en">'+terms[k]+'</h2>'+listen('d'+k)+'</div><p class="def">'+rus[k]+'</p><div class="facts"><span class="tag">'+ico('pin')+(k%2?'Далеко от Пипа':'Рядом с Пипом')+'</span><span class="tag count">'+(k<2?'Один предмет':'Несколько предметов')+'</span></div><p class="explain">'+rules[k]+'</p>'+example(k,i)
}
function labView(){
 return kicker('Мастерская Пипа')+'<h2>Поменяй сцену</h2><p class="note">Выбери предмет. Передвинь его ближе или дальше, затем добавь второй.</p>'+selector(i)+toggle(d)+example(d,i)+'<p class="hint">'+(d<2?'Один предмет. После <b>is</b> нужен артикль <b>'+words[i][4]+'</b>.':'Предметов два. Используй <b>are</b> и форму <b>'+words[i][1]+'</b> без артикля.')+'</p>'
}
function explainArticle(){
 const w=words[i],vowel=w[4]==='an';
 let memo='Если предмет один, послушай первый <b>звук</b> слова. Перед гласным ставь <b>an</b>, перед согласным — <b>a</b>.';
 return kicker('Форма слова')+'<h2>A, an или без артикля?</h2><p class="note">'+memo+'</p>'+selector(i)+toggle(d)+example(d,i,false)+'<p class="hint">'+(d<2?'Первый звук в слове <b>'+w[0]+'</b> — '+(vowel?'гласный':'согласный')+'. Выбираем <b>'+w[4]+'</b>.':'Во множественном числе <b>a</b> и <b>an</b> не нужны. '+(i===8?'После x добавляем <b>-es</b>.':i===9?'Изменяется слово <b>set → sets</b>. Один поднос с посудой — один сервиз.':'Добавляем <b>-s</b>.'))+'</p><div class="row" style="margin-top:.7em"><div class="formula">'+w[4]+' '+w[0]+' → <strong>'+w[1]+'</strong></div></div>'
}
const newWork=()=>({tokens:[],status:'',note:'',help:false,solved:false});
let work=words.map(newWork),task=0;
const quizNouns=[2,4,5,6,8,7,9,0,3,1], quizModes=[1,2,0,3,2,1,3,0,1,2];
const newGame=()=>quizNouns.map(()=>({attempts:[],solved:false}));
let game=newGame(),round=0;
function track(at,state,act){
 return '<div class="numpad">'+state.map((x,j)=>btn(act+':'+j,j+1,(j===at?'on ':'')+(x.solved?'solved':''),'aria-label="Задание '+(j+1)+(x.solved?', выполнено':'')+'"')).join('')+'</div>'
}
function taskTiles(){
 const w=words[i][0];
 const all=[w,'an','is','a','This','are'];
 const orders=[[0,1,4,2,5,3],[3,2,5,4,0,1],[1,4,0,5,2,3],[5,0,1,2,3,4]];
 return orders[i%4].map(t=>all[t])
}
function exercise(){
 const state=work[i],w=words[i],end=work.every(x=>x.solved);
 let copy=kicker('Упражнение 7 · '+(i+1)+' из 10')+'<h2>Собери ответ</h2>'+track(task,work,'task')+'<div class="qrow"><span class="sentence" lang="en">What is this?</span>'+listen('q0')+'</div>';
 if(state.solved){
  copy+='<div style="margin:1em 0">'+example(0,i,false)+'</div><p class="response good">'+(state.help?'Ответ открыт. Повтори вслух и попробуй собрать его самостоятельно.':'Верно! Прочитай ответ и запиши его в тетрадь.')+'</p>';
 }else{
  const tokens=state.tokens;
  copy+='<div class="answerline eng">'+(tokens.length?tokens.map((s,l)=>btn('remove:'+l,s,'','title="Убрать слово"')).join('')+(tokens.length===4?'.':''):'<small>Выбери слова в нужном порядке</small>')+'</div>';
  copy+='<div class="keys">'+taskTiles().map((s,j)=>btn('token:'+j,s,'key',tokens.includes(s)||tokens.length===4?'disabled':'')).join('')+'</div><div class="response '+state.status+'">'+(state.note||'Подсказка из учебника — '+w[0]+(translations?' ('+w[2]+')':'')+'.')+'</div>'
 }
 return copy+'<div class="actions">'+(state.solved?btn(end?'next':'another',(end?'К игре':'Следующий пример')+ico('arrow'),'cta'):btn('verify','Проверить '+ico('check'),'cta'))+btn('erase','Заново','text')+(!state.solved?btn('reveal','Показать ответ','text'):'')+'</div>'
}
function verify(){
 const state=work[task],w=words[i];
 const expected=['This','is',w[4],w[0]];
 const index=expected.findIndex((s,j)=>state.tokens[j]!==s);
 if(index<0){state.solved=true;celebrate();tone()}
 else{
  state.status='bad';state.note=state.tokens.length<4?'В ответе четыре части. Добавь недостающие слова.':[
   'Начни с This. Предмет рядом с Пипом.',
   'После This нужен глагол is.',
   w[4]==='an'?'Слово начинается с гласного звука. Нужен an.':'Слово начинается с согласного звука. Нужен a.',
   'В конце поставь название предмета.'
  ][index]+' Нажми на ошибку и продолжи с этого места.';tone(false)
 }
 render()
}
function firstTry(){return game.filter(s=>s.solved&&s.attempts.length===1).length}
function quiz(){
 const state=game[round],n=game.filter(x=>x.solved).length;
 let wrong=state.attempts.at(-1),hint='Посмотри, сколько предметов на подставках и где они стоят.';
 if(wrong!==undefined){
  hint=(wrong<2)!==(d<2)?(d<2?'Предмет один. С ним нужен is.':'Предметов несколько. С ними нужен are.'):(d%2?'Дорожка ведёт вдаль. Какое слово подходит для того, что далеко?':'Всё рядом с Пипом. Попробуй слово для близких предметов.');
 }
 const left='<div class="headrow">'+kicker('Игра · '+(round+1)+' из 10')+'<span class="tag count">'+ico('spark')+' '+n+' / 10</span></div><h2>Как скажет Пип?</h2>';
 const questionText='<div class="facts"><span class="tag count">'+ico('pin')+(d%2?'Далеко':'Близко')+'</span><span class="tag count">'+(d<2?'Один предмет':'Два предмета')+'</span></div>';
 const gap='<div class="sentence" lang="en">_____ '+sentence(d,i).split(' ').slice(1).join(' ')+'</div>';
 return left+questionText+(state.solved?example(d,i,false):gap)+'<div class="grid">'+terms.map((s,j)=>btn('answer:'+j,'<span class="optword" lang="en">'+s+'</span>','option '+(state.attempts.includes(j)?j===d?'correct':'wrong':''),(state.solved||state.attempts.includes(j))?'disabled':'')).join('')+'</div>'+
 '<div class="response '+(state.solved?'good':wrong!==undefined?'bad':'')+'">'+(state.solved?'Верно! '+terms[d]+' — '+rus[d]+'. '+(d<2?'Один предмет, поэтому is.':'Предметов несколько, поэтому are.'):hint)+'</div><div class="subnext">'+(state.solved?btn('round',round===9?'Посмотреть результат '+ico('arrow'):'Дальше '+ico('arrow'),'cta'):'')+'</div>'
}
function result(){
 const n=game.filter(x=>x.solved).length;
 return kicker(n===10?'Игра завершена':'Памятка')+'<h2>Где? Сколько?</h2><p class="note">'+(n===10?'С первой попытки — <b>'+firstTry()+' из 10</b>. Все десять примеров разобраны.':'Близко или далеко от того, кто говорит? Один предмет или несколько?')+'</p>'+table(d)+example(d,i,false)+'<div class="actions">'+btn('restart',ico('replay')+(n===10?'Сыграть ещё':'К игре'),'cta')+btn('print',ico('print')+'Задания и ключ','text')+'</div>'
}
function settings(){
 i=modeIndex[slide];d=0;
 if(slide>=1&&slide<=4)d=slide-1;
 if(slide===5)d=summary;
 if(slide===6)d=lab;
 if(slide===7)d=article;
 if(slide===8)i=task;
 if(slide===9){i=quizNouns[round];d=quizModes[round]}
 if(slide===10)d=demo;
}
function render(fresh=false){
 settings();
 document.body.classList.toggle('cover',slide===0);document.body.classList.toggle('far',!!(d%2)&&slide!==9);
 let html;
 switch(slide){
 case 0:html=cover;break;
 case 5:html=kicker('Всё правило')+'<h2>Два вопроса</h2><p class="note">Где предметы? Сколько их? Нажми на любую из четырёх карточек.</p>'+table(d)+example(d,i,false);break;
 case 6:html=labView();break;
 case 7:html=explainArticle();break;
 case 8:html=exercise();break;
 case 9:html=quiz();break;
 case 10:html=result();break;
 default:html=teach(d)
 }
 const top=$('panel');
 top.className=(slide===6||slide===7?'lab ':slide===9?'game ':slide===10?'finish ':'')+(fresh&&!frozen?'pop':'');
 top.innerHTML='<div class="copy">'+html+'</div>';
 $('progress').innerHTML=names.map((s,j)=>btn('goto:'+j,'',j===slide?'current':j<slide?'done':'','aria-label="'+(j+1)+'. '+s+'" title="'+s+'"')).join('');
 $('counter').textContent=(slide+1)+' / '+names.length;
 $('prev').innerHTML=ico('back')+'Назад';
 $('prev').disabled=!slide;
 $('next').innerHTML=(slide===10?'В начало':slide===9?(game[round].solved?'Дальше':'Памятка'):slide===8?'К игре':'Далее')+ico(slide===10?'replay':'arrow');
 const info=slide===0?'':(slide===9&&!game[round].solved?'<span class="wafer">'+words[i][d<2?0:1]+(translations?' · '+words[i][d<2?2:3]:'')+'</span>':
 slide===5||slide===10||slide===6||slide===7?'<span class="wafer">'+(d%2?'Далеко':'Близко')+' · <b>'+(d<2?'1':'2')+'</b></span>':
 slide<5&&slide>0?btn('flip',ico('replay')+(d%2?'Показать ближе':'Показать дальше'),'wafer'):'');
 $('caption').innerHTML=info;
 const image=window.stills[slide?d+'-'+i:'cover'];
 if(image)$('still').src='data:image/webp;base64,'+image;
 $('still').alt=$('stage').ariaLabel=slide?'Пип и '+words[i][d<2?2:3]+(d%2?' вдали':' рядом'):'Пип с утёнком и телевизором в игрушечной комнате';
 stageView({i,d,cover:slide===0,end:slide===10});
 if(fresh){hush();if(window.scrollY)window.scrollTo(0,0)}
}
function go(n){
 if(n<0)return;slide=n%names.length;render(true)
}
function next(){
 if(slide===9&&game[round].solved&&round<9){round++;render(true)}
 else go(slide+1)
}
function map(){
 const ui=$('dialog');
 ui.innerHTML='<div class="dlgtitle"><h2>Слайды урока</h2>'+btn('close',ico('close'),'circle','aria-label="Закрыть"')+'</div><div class="grid">'+names.map((s,j)=>btn('goto:'+j,'<span>'+String(j+1).padStart(2,'0')+'</span>'+s,'pick '+(j===slide?'on':''))).join('')+btn('print',ico('print')+'Распечатать','pick')+'</div><div class="actions">'+btn('translate',translations?'Скрыть перевод':'Показать перевод','text')+btn('motion',ico(frozen?'run':'pause')+(frozen?'Анимация':'Пауза'),'text')+btn('rate','Голос ×'+rate,'text')+'</div><p class="hint">← → листают слайды. Нажми на динамик, чтобы услышать пример.'+(alive?' Поверни предмет пальцем или мышью. Нажми на Пипа, и он подпрыгнет.':'')+'</p>';
 if(!ui.open)ui.showModal()
}
function preparePrint(){
 $('print').innerHTML='<div><h2>This · That · These · Those</h2><p>Имя ________________________ &nbsp; Дата __________</p><h3>1. What is this? Напиши ответы.</h3><ol>'+words.map(w=>'<li>('+w[0]+') _____________________________________</li>').join('')+'</ol><h3>2. Вставь this, that, these или those.</h3><ol>'+quizNouns.slice(0,4).map((w,j)=>'<li>'+(quizModes[j]%2?'Далеко':'Близко')+' — ________ '+sentence(quizModes[j],w).split(' ').slice(1).join(' ')+'</li>').join('')+'</ol></div><div><h2>Ключ · Pip &amp; Peep</h2><table><tr><th></th><th>Один</th><th>Несколько</th></tr><tr><td>Близко</td><td>This is a TV.</td><td>These are TVs.</td></tr><tr><td>Далеко</td><td>That is a TV.</td><td>Those are TVs.</td></tr></table><h3>1. What is this?</h3><ol>'+words.map((w,j)=>'<li>'+sentence(0,j)+'</li>').join('')+'</ol><h3>2. Выбор слова</h3><ol>'+quizNouns.slice(0,4).map((w,j)=>'<li>'+sentence(quizModes[j],w)+'</li>').join('')+'</ol></div>'
}
window.addEventListener('beforeprint',preparePrint);
function printPage(){$('dialog').close();preparePrint();window.print()}
document.addEventListener('click',async e=>{
 const target=e.target.closest('[data-do]');
 if(!target||target.disabled)return;
 const [act,v]=target.dataset.do.split(':'),a=+v;
 if(act!=='play')hush();
 switch(act){
 case 'play':voice(v,target);return;
 case 'audio':muted=!muted;audioIcon();notify(muted?'Звуковые эффекты выключены':'Звуковые эффекты включены');return;
 case 'full':
  try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else throw Error()}
  catch{notify('Используй полноэкранный режим браузера')};return;
 case 'map':map();return;
 case 'close':$('dialog').close();return;
 case 'translate':translations=!translations;render();map();return;
 case 'motion':frozen=!frozen;stopMotion(frozen);map();return;
 case 'rate':rate=rate===1?.8:rate===.8?.65:1;map();return;
 case 'print':printPage();return;
 case 'goto':$('dialog').close();go(a);return;
 case 'home':go(0);return;
 case 'next':next();return;
 case 'prev':go(slide-1);return;
 case 'flip':go(slide%2?slide+1:slide-1);return;
 case 'mode':if(slide===5)summary=a;if(slide===6)lab=a;if(slide===7)article=a;if(slide===10)demo=a;break;
 case 'noun':modeIndex[slide]=(i+a+words.length)%words.length;break;
 case 'task':task=a;break;
 case 'token':{
  const w=work[task],s=taskTiles()[a];
  if(w.tokens.length<4&&!w.tokens.includes(s)){w.tokens.push(s);w.status=w.note=''}
  break}
 case 'remove':work[task].tokens.splice(a);work[task].status=work[task].note='';break;
 case 'verify':verify();return;
 case 'reveal':work[task].solved=work[task].help=true;break;
 case 'erase':work[task]=newWork();break;
 case 'another':for(let x=1;x<=10;x++){const q=(task+x)%10;if(!work[q].solved){task=q;break}}break;
 case 'answer':{
  const s=game[round];if(s.solved||s.attempts.includes(a))return;
  s.attempts.push(a);s.solved=a===d;tone(s.solved);if(s.solved)celebrate();break}
 case 'round':next();return;
 case 'restart':if(game.every(x=>x.solved)){game=newGame();round=0}else round=game.findIndex(x=>!x.solved);go(9);return;
 }
 render()
});
document.addEventListener('change',e=>{if(e.target.id==='noun'){hush();modeIndex[slide]=+e.target.value;render();$('noun').focus({preventScroll:true})}});
document.addEventListener('fullscreenchange',()=>{$('fullscreen').innerHTML=ico(document.fullscreenElement?'shrink':'expand')});
document.addEventListener('keydown',e=>{
 if($('dialog').open||e.target.matches('select,input')||e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.key==='ArrowRight'||e.key==='PageDown'){e.preventDefault();next()}
 if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();go(slide-1)}
 if(e.key==='Home')go(0);if(e.key==='End')go(10);
 if(e.key===' '&&e.target===document.body){e.preventDefault();next()}
 if(slide===9&&/^[1234]$/.test(e.key))document.querySelectorAll('.option')[+e.key-1]?.click();
 if(e.key.toLowerCase()==='m')map()
});
$('dialog').addEventListener('click',e=>{if(e.target===$('dialog')&&(e.clientX<e.target.getBoundingClientRect().left||e.clientX>e.target.getBoundingClientRect().right))e.target.close()});
$('slides').innerHTML=ico('grid')+'<span>Слайды</span>';
$('fullscreen').innerHTML=ico('expand');audioIcon();render(true);
if(frozen)stopMotion(true);
requestAnimationFrame(()=>setTimeout(()=>start().then(ok=>{alive=ok}),60));
