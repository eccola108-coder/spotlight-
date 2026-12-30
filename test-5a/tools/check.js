// node tools/check.js Test_5A.html   (or ../test-5b/Test_5B.html)   real touches, the Pencil, palms, the recording, time, marks
// W[n] is the key to question n, so the same checks serve both variants
const {chromium}=require('playwright');const file='file://'+require('path').resolve(process.argv[2]);
let bad=0,W=[];const is=(n,a,b=true)=>{const ok=JSON.stringify(a)===JSON.stringify(b);if(!ok)bad++;console.log((ok?'ok   ':'FAIL ')+n+(ok?'':'  got '+JSON.stringify(a)+' want '+JSON.stringify(b)))};
(async()=>{
const br=await chromium.launch({args:['--autoplay-policy=user-gesture-required']});
async function open(vp={width:1180,height:820}){
 const cx=await br.newContext({viewport:vp,hasTouch:true}),p=await cx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
 await p.goto(file);await p.waitForFunction(()=>player.src&&!document.querySelector('main').hidden);await p.waitForTimeout(250);W=await p.evaluate(()=>solutions);
 const c=await cx.newCDPSession(p),T=(type,pts)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:pts}),
 M=(type,x,y)=>c.send('Input.dispatchMouseEvent',{type,x,y,button:type==='mouseMoved'?'none':'left',buttons:type==='mouseReleased'?0:1,clickCount:type==='mouseMoved'?0:1,pointerType:'pen'});
 p.at=async q=>{const b=await p.locator(q).first().boundingBox();if(!b)throw Error('no '+q);return{x:b.x+b.width/2,y:b.y+b.height/2}};
 p.tap2=async(q,r=8)=>{const a=typeof q==='string'?await p.at(q):q;await T('touchStart',[{...a,radiusX:r,radiusY:r,id:1}]);await T('touchEnd',[])};
 p.T=T;p.M=M;
 p.penLine=async(x,y,dx=120)=>{await M('mousePressed',x,y);for(let i=1;i<=6;i++)await M('mouseMoved',x+dx*i/6,y+(i%2)*6);await M('mouseReleased',x+dx,y)};
 p.S=(f,a)=>p.evaluate(f,a);return p
}
const word=w=>`.tray [data-w="${w}"]`,lines=p=>p.S(()=>(Input.book[s.page]?.lines||[]).length);
const jobs={
async whole(){                       // the whole test with a finger only
 const p=await open();is('no text fields, so no keyboard',await p.S(()=>document.querySelectorAll('input,select,textarea,[contenteditable]').length),0);
 await p.tap2('#begin');
 const sol=await p.S(()=>solutions);
 for(let n=1;n<=10;n++)await p.tap2(word(sol[n]));is('A filled',await p.S(()=>s.a.slice(1,11)),sol.slice(1,11));await p.tap2('#next');
 for(let n=11;n<=15;n++)await p.tap2(`[data-n="${n}"][data-v="${sol[n]}"]`);await p.tap2('#next');
 for(let n=16;n<=20;n++)await p.tap2(`[data-n="${n}"][data-v="${sol[n]}"]`);await p.tap2('#next');
 for(let n=21;n<=25;n++)await p.tap2(`[data-n="${n}"][data-v="${sol[n]}"]`);await p.tap2('#next');
 for(let n=26;n<=30;n++)await p.tap2(word(sol[n]));is('E filled',await p.S(()=>s.a.slice(26,31)),sol.slice(26,31));await p.tap2('#next');
 for(let n=31;n<=35;n++){const o=await p.evaluate(n=>solutions[n].slice(0,-1).split(' ').map(w=>tokens(n).findIndex(t=>t.toLowerCase()===w.toLowerCase())),n);for(const k of o)await p.tap2(`[data-k="${k}"]`)}
 is('F filled',await p.S(()=>s.a.slice(31,36)),sol.slice(31,36));await p.tap2('#next');
 for(let n=36;n<=40;n++)await p.tap2(`.reply[data-w="${sol[n]}"]`);await p.tap2('#next');
 for(let n=41;n<=45;n++)await p.tap2(word(sol[n]));await p.tap2('#next');
 is('all 15 pictures are in sight',await p.S(()=>{const P=page.getBoundingClientRect();return all('.art').filter(e=>{const r=e.getBoundingClientRect();return r.width>60&&r.top>=P.top&&r.bottom<=P.bottom&&r.left>=0&&r.right<=innerWidth}).length}),15);
 for(let n=46;n<=50;n++)await p.tap2(`.card[data-n="${n}"][data-v="${sol[n]}"]`);is('answers do not start the sound',await p.S(()=>player.paused))
 is('50 answers',await p.S(()=>filled()),50);await p.tap2('#next');is('window asks',await p.S(()=>!veil.hidden));
 await p.tap2('[data-do=finish]');is('80 of 80',await p.S(()=>[score(),s.page,s.finished]),[80,9,true]);
 is('cannot change after',await p.S(()=>{go(0);return document.querySelectorAll('[data-w],[data-g],[data-n]').length}),0);
 is('no errors',p.errs,[])
},
async words(){                       // words, mistakes shown at once
 const p=await open();await p.tap2('#begin');is('nothing to explain yet',await p.S(()=>document.querySelector('#why').style.visibility),'hidden');const red=n=>p.S(n=>[...document.querySelectorAll('.wrong')].map(e=>+(e.dataset.g||e.dataset.n)));
 await p.tap2(word(W[10]));is('a wrong word is red at once, its gap waits',[await red(),await p.S(()=>[s.a[1],on])],[[1],[W[10],1]]);
 await p.tap2('#why');is('why: at once, in the middle of the work',await p.S(()=>[told,!document.querySelector('#tip').hidden,on]),[1,true,1]);
 await p.tap2(word(W[1]));is('the next card closes the note',await p.S(()=>document.querySelector('#tip').hidden));is('another word takes its place',[await red(),await p.S(()=>[s.a[1],on])],[[],[W[1],2]]);
 await p.tap2(word(W[1]));is('a right word stays',await p.S(()=>[s.a[1],s.a[2]]),[W[1],'']);
 await p.tap2(word(W[10]));await p.tap2('[data-g="5"]');await p.tap2(word(W[10]));
 is('a wrong word moves',[await red(),await p.S(()=>[s.a[2],s.a[5],on])],[[5],['',W[10],5]]);
 await p.tap2('[data-g="5"]');is('a tap empties the gap',[await red(),await p.S(()=>s.a[5])],[[],'']);
 await p.S(()=>go(5));for(const k of [0,1,2])await p.tap2(`[data-k="${k}"]`);is('an unfinished sentence is not judged',await red(),[]);
 await p.tap2('[data-k="3"]');is('a wrong sentence is red',[await red(),await p.S(()=>on)],[[31],31]);
 await p.S(()=>{s.f[31]=[];sentence(31);paint()});
await p.tap2('[data-k="2"]');await p.tap2('[data-k="0"]');await p.tap2('[data-x="31-0"]');is('a word goes back',await p.S(()=>s.a[31]),W[31].split(' ')[1].replace(/^./,q=>q.toUpperCase()));
 is('Today … counts too',await p.S(()=>{const n=+Object.keys(also)[0];s.f[n]=also[n].slice(0,-1).split(' ').map(q=>tokens(n).findIndex(t=>t.toLowerCase()===q.toLowerCase()));sentence(n);return[s.a[n]===also[n],s.a[n].startsWith('Today'),correct(n)]}),[true,true,true]);
 await p.S(()=>go(1));const no=W[11]==='do'?'make':'do';await p.tap2(`[data-n="11"][data-v="${no}"]`);is('a wrong choice is red',await red(),[11]);await p.tap2(`[data-n="11"][data-v="${W[11]}"]`);is('red is gone',await red(),[]);is('choice changes',await p.S(()=>s.a[11]),W[11]);
 await p.tap2('#home');await p.tap2('#begin');is('comes back to the same page',await p.S(()=>s.page),1);
 await p.waitForTimeout(400);await p.reload();await p.waitForTimeout(500);is('answers live after a reload',await p.S(()=>[s.page,s.a[11],s.started]),[1,W[11],true]);
 is('no errors',p.errs,[])
},
async touch(){
 const p=await open();await p.tap2('#begin');const a=await p.at(word(W[1])),b=await p.at(word(W[2])),n=()=>p.S(()=>s.a.filter(Boolean).length);
 await p.T('touchStart',[{...a,id:1},{...b,id:2}]);await p.T('touchEnd',[]);is('two fingers do nothing',await n(),0);
 await p.T('touchStart',[{...a,id:1}]);await p.T('touchMove',[{x:a.x+60,y:a.y+10,id:1}]);await p.T('touchEnd',[]);is('a slide is not a tap',await n(),0);
 await p.tap2({x:20,y:600},70);is('a palm on empty paper',await n(),0);
 await p.tap2(word(W[1]),45);is('a big finger still taps',await n(),1);
 for(const [k,r] of [[2,64],[3,90]]){await p.tap2(word(W[k]),r);is('a touch '+r*2+' wide taps too, as on the iPad',await p.S(k=>s.a[k],k),W[k])}await p.S(()=>{s.a[2]=s.a[3]='';on=2;paint()});
 {const h=await p.at(word(W[5]));await p.T('touchStart',[{...h,id:1,radiusX:45,radiusY:45}]);await p.waitForTimeout(1150);await p.T('touchEnd',[]);is('a hand that rests on a card does not answer',await n(),1)}
 {const h=await p.at(word(W[5]));await p.T('touchStart',[{...h,id:1}]);await p.waitForTimeout(600);await p.T('touchEnd',[]);is('a slow finger still taps',await n(),2);await p.S(()=>{s.a[2]='';on=2;paint()})}
 await p.tap2(word(W[2]));await p.tap2(word(W[2]));is('double tap: no zoom',await p.S(()=>[visualViewport.scale,scrollY]),[1,0]);
 const k=await n();
 await p.M('mousePressed',500,500);await p.M('mouseMoved',540,505);await p.tap2(word(W[3]),30);await p.M('mouseMoved',600,510);await p.M('mouseReleased',600,510);
 is('palm while the Pencil writes',[await n(),await lines(p)],[k,1]);
 await p.tap2(word(W[3]),30);is('palm just after the Pencil',await n(),k);await p.waitForTimeout(600);await p.tap2(word(W[3]));is('later a finger taps again',await n(),k+1);
 const d=await p.at(word(W[4]));await p.T('touchStart',[{...d,id:1,radiusX:40,radiusY:40}]);await p.penLine(300,640);await p.T('touchEnd',[]);is('palm lies before the Pencil',[await n(),await lines(p)],[k+1,2]);
 await p.waitForTimeout(600);const g=await p.at(word(W[4]));await p.M('mousePressed',g.x,g.y);await p.M('mouseReleased',g.x,g.y);is('Pencil taps a card, no dot',[await n(),await lines(p)],[k+2,2]);
 // Safari tells of the Pencil in touch events too
 is('Pencil and palm as in Safari',await p.S(()=>{const P=(t,o)=>document.elementFromPoint(600,560).dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,...o})),pen={pointerType:'pen',pointerId:77,clientX:600,clientY:560,isPrimary:true},palm={pointerType:'touch',pointerId:78,clientX:900,clientY:700,isPrimary:true},c=Input.book[0].lines.length;
  P('pointerdown',pen);P('pointermove',{...pen,clientX:640});P('pointerdown',palm);P('pointermove',{...pen,clientX:700});P('pointerup',palm);P('pointerup',{...pen,clientX:700});return[Input.book[0].lines.length-c,Input.book[0].lines.at(-1).p.length>=3]}),[1,true]);
 await p.waitForTimeout(600);await p.T('touchStart',[{x:500,y:400,id:1}]);await p.waitForTimeout(900);await p.T('touchEnd',[]);is('long press: nothing selected',await p.S(()=>String(getSelection())),'');
 is('no errors',p.errs,[])
},
async pen(){
 const p=await open();
 const nm=await p.at('.id [data-hand]');await p.T('touchStart',[{x:nm.x-40,y:nm.y,id:1}]);for(let i=1;i<6;i++)await p.T('touchMove',[{x:nm.x-40+i*20,y:nm.y+(i%2)*10,id:1}]);await p.T('touchEnd',[]);
 is('NAME is written with a finger, blue',await p.S(()=>[Input.book[-1].lines.length,Input.book[-1].lines[0].c]),[1,'#24507c']);
 await p.tap2('#begin');is('each page has its own ink',[await lines(p),await p.S(()=>document.body.classList.contains('inked'))],[0,false]);
 await p.tap2('#pen');const a=await p.at(word(W[10]));await p.T('touchStart',[{...a,id:1}]);for(let i=1;i<6;i++)await p.T('touchMove',[{x:a.x+i*20,y:a.y+30,id:1}]);await p.T('touchEnd',[]);
 is('red pen on: a finger writes, no answer',[await lines(p),await p.S(()=>s.a.filter(Boolean).length)],[1,0]);
 await p.tap2(word(W[10]));is('red pen on: a tap does not answer',await p.S(()=>s.a.filter(Boolean).length),0);
 await p.tap2('#next');await p.tap2('#prev');is('ink stays on its page',await lines(p),2);
 const q=()=>p.S(()=>{const l=Input.book[0].lines[0].p[0],r=document.querySelector('.tray').getBoundingClientRect(),f=parseFloat(getComputedStyle(page).fontSize);return[(l[0]-r.left-r.width/2)/f,(l[1]-r.top)/f].map(x=>Math.round(x*2)/2)}),was=await q();
 await p.setViewportSize({width:1180,height:760});await p.waitForTimeout(200);is('ink moves with the text',await q(),was);
 await p.waitForTimeout(400);await p.reload();await p.waitForTimeout(500);is('ink lives after a reload',await lines(p),2);
 await p.tap2('#wipe');is('wiped',[await lines(p),await p.S(()=>Input.book[-1].lines.length)],[0,1]);
 is('no errors',p.errs,[])
},
async sound(){
 const p=await open();await p.tap2('#begin');await p.S(()=>go(8));
 is('recording is ready',await p.S(()=>new Promise(r=>{const t=()=>player.readyState>0?r(Math.round(player.duration)):setTimeout(t,50);t()})),225);
 const st=()=>p.S(()=>[s.li,player.paused,all('.sq').findIndex(e=>e.classList.contains('now'))]);
 await p.tap2('#play');await p.waitForTimeout(500);is('plays after a tap',await p.S(()=>!player.paused&&player.currentTime>0));
 await p.S(()=>{player.currentTime=42.6});await p.waitForTimeout(1400);is('after the example comes 46',await st(),[1,false,1]);
 await p.S(()=>{player.currentTime=86.2});await p.waitForTimeout(1300);is('no answer: the recording goes on to 47',await st(),[2,false,2]);
 await p.tap2('.card[data-n="46"][data-v="C"]');is('a wrong picture is red',await p.S(()=>all('.card.wrong').map(e=>e.dataset.n+e.dataset.v)),['46C']);await p.tap2('.card[data-n="46"][data-v="B"]');is('46 can still be answered',await p.S(()=>[s.a[46],s.a[47],player.paused]),['B','',false]);
 await p.S(()=>{player.currentTime=122.3});await p.waitForTimeout(1300);is('then 48',await st(),[3,false,3]);
 await p.tap2('#play');await p.waitForTimeout(100);is('pause',(await st())[1]);
 await p.tap2('#again');await p.waitForTimeout(500);is('once more from the start of 48',await p.S(()=>!player.paused&&player.currentTime>122.7&&player.currentTime<124.4));
 await p.tap2('[data-part="5"]');await p.waitForTimeout(400);is('tap 50: the recording jumps there',await p.S(()=>s.li===5&&!player.paused&&player.currentTime>189.8));
 await p.tap2('#prev');await p.waitForTimeout(100);is('leaving the page stops it',await p.S(()=>player.paused));
 is('no errors',p.errs,[])
},
async paper(){                       // the blank: four sheets, nothing runs over the foot of a page
 const p=await open({width:688,height:1040});await p.S(()=>{window.print=()=>{}});await p.emulateMedia({media:'print'});await p.S(()=>sheet(blank()));await p.waitForTimeout(200);
 is('blank: every sheet has room',await p.S(()=>[...document.querySelectorAll('.leaf')].map(l=>l.querySelector('.printmain').getBoundingClientRect().bottom+8<l.querySelector('.sourceFoot').getBoundingClientRect().top)),[true,true,true,true]);
 is('no errors',p.errs,[])
},
async time(){
 const p=await open();await p.tap2('#begin');await p.waitForTimeout(1300);is('clock runs',await p.S(()=>left()<2400));
 await p.tap2('#clock');const a=await p.S(()=>left());await p.waitForTimeout(1300);is('clock stands',await p.S(()=>[left(),document.querySelector('#time').textContent.slice(0,4)]),[a,'стоп']);
 await p.tap2('#clock');is('and goes on',await p.S(()=>s.deadline>0));
 // notes in the middle of the work: inside the sheet, the word cards stay free
 const keep=await p.S(()=>JSON.stringify(s));
 for(const v of [[1180,820],[1024,690],[820,1180],[1600,900]]){await p.setViewportSize({width:v[0],height:v[1]});await p.waitForTimeout(80);
  const out=await p.S(()=>{const o=[],bad={A:'phone',E:'are having',H:'Happy music.'};for(let i=0;i<9;i++){const c=chapters[i];for(const n of c.ids){for(const m of c.ids)s.a[m]=solutions[m];if(i===5)c.ids.forEach(m=>{s.f[m]=tokens(m).map((_,k)=>k);sentence(m)});s.a[n]=bad[c.id]||s.a[n];go(i);tell(n);const T=document.querySelector('#tip');T.style.animation='none';const r=T.getBoundingClientRect(),P=page.getBoundingClientRect(),y=document.querySelector('.tray')?.getBoundingClientRect().bottom||0;if(T.hidden||r.left<0||r.right>innerWidth+1||r.top<Math.max(P.top,y)-1||r.bottom>P.bottom+1||page.scrollHeight>page.clientHeight+1)o.push(n)}}return o});is('notes at work '+v,out,[])}
 await p.S(k=>{s=JSON.parse(k);go(0)},keep);await p.setViewportSize({width:1180,height:820});
 await p.S(()=>{s.deadline=Date.now()+600});await p.waitForTimeout(1400);is('time is over: a window',await p.S(()=>[!veil.hidden,s.elapsed]),[true,true]);
 await p.tap2('[data-do=shut]');await p.tap2(word(W[1]));is('work goes on',await p.S(()=>s.a[1]),W[1]);
 await p.S(()=>submit());await p.tap2('[data-do=miss]');is('to the first empty place',await p.S(()=>[s.page,on]),[0,2]);
 await p.S(()=>{submit()});await p.tap2('[data-do=finish]');await p.tap2('[data-jump]');is('first mistake is explained',await p.S(()=>[s.page,told,!document.querySelector('#tip').hidden]),[0,2,true]);
 let c=0;await p.tap2('#tip');for(let i=0;i<12;i++){await p.tap2('#why');if(await p.S(()=>told))c++}is('why: every mistake in turn',c>=9);
 // every note stands inside the sheet on every page and at every size
 for(const v of [[1180,820],[1024,690],[820,1180],[1600,900],[390,844]]){await p.setViewportSize({width:v[0],height:v[1]});await p.waitForTimeout(120);
  const out=await p.S(()=>{const o=[];for(let i=0;i<9;i++){go(i);for(const n of cur().ids){shut();for(const w of ['',...(why[n][3]?Object.keys(why[n][3]):[])]){s.a[n]=w;shut();tell(n);const T=document.querySelector('#tip');T.style.animation='none';const r=T.getBoundingClientRect(),P=page.getBoundingClientRect();if(r.left<0||r.right>innerWidth+1||r.top<P.top-1||r.bottom>P.bottom+1)o.push(n+':'+w)}}}return o});is('notes inside the sheet '+v,out,[])}
 await p.S(()=>{go(9)});await p.setViewportSize({width:1180,height:820});await p.waitForTimeout(250);await p.tap2('#new');await p.tap2('[data-do=burn]');is('new test is clean',await p.S(()=>[s.page,s.a.join(''),s.finished,s.left]),[-1,'',false,2400]);
 is('no errors',p.errs,[])
}};
const res=await Promise.allSettled(Object.entries(jobs).map(([n,f])=>f().catch(e=>{throw Error(n+': '+e.message)})));
res.forEach(r=>{if(r.status==='rejected'){bad++;console.log('FAIL',r.reason.message.slice(0,400))}});
console.log(bad?bad+' problems':'all good');await br.close();process.exit(bad?1:0)
})();
