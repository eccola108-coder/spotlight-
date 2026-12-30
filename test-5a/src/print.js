/* The paper: the blank of the test as in the booklet and the pupil's result */
function sheet([cls,html]){const p=$('#paper');p.className=cls;p.innerHTML=html;p.hidden=false;
 Promise.all(all('img',p).map(i=>i.decode().catch(()=>{}))).then(()=>window.print())}
addEventListener('beforeprint',()=>{const p=$('#paper');if(!p.innerHTML){const [c,h]=s.finished?report():blank();p.className=c;p.innerHTML=h;p.hidden=false}});
addEventListener('afterprint',()=>{const p=$('#paper');p.innerHTML='';p.hidden=true});
// NAME and CLASS written by hand on the cover
function hand(){
 const b=Input.book[COVER];if(!b||!b.lines.length)return '';
 const pts=b.lines.flatMap(l=>l.p),x=Math.min(...pts.map(p=>p[0]))-6,y=Math.min(...pts.map(p=>p[1]))-6,w=Math.max(...pts.map(p=>p[0]))+6-x,h=Math.max(...pts.map(p=>p[1]))+6-y;
 const c=document.createElement('canvas');c.width=w*2;c.height=h*2;const g=c.getContext('2d');g.setTransform(2,0,0,2,-x*2,-y*2);g.lineCap=g.lineJoin='round';b.lines.forEach(l=>Input.draw(g,l));
 return '<img style="max-width:80mm;max-height:22mm" src="'+c.toDataURL()+'">'
}
function report(){
 const show=(n,v)=>v?letters.includes(v)?v+' · '+(n<21?three[n-16][letters.indexOf(v)+1]:n<41?matchA[letters.indexOf(v)]:soundQ[n-45][letters.indexOf(v)+1]):v:'—';
 return ['report','<h1>Spotlight 6 · Test 5 A</h1><p>'+hand()+' '+s.date+'</p><h2>Результат: '+score()+' / 80</h2>'+[0,25].map(o=>'<table><thead><tr><th>№</th><th>Ответ</th><th>Верный ответ</th><th>Балл</th></tr></thead><tbody>'+Array.from({length:25},(_,j)=>{const n=o+j+1;return '<tr><td>'+n+'</td><td>'+esc(show(n,s.a[n]))+'</td><td>'+(correct(n)?'✓':esc(show(n,solutions[n])))+'</td><td>'+(correct(n)?chapterOf(n).per:0)+'</td></tr>'}).join('')+'</tbody></table>').join('')]
}
function blank(){
 const foot='<span>Spotlight 6 · Test Booklet · Module 5 · Test 5 A<br>© Express Publishing · © Prosveshcheniye Publishers</span>';
 const top=(n,h)=>'<section class="leaf page'+n+'"><div class="printBand">'+(n===1?'TEST 5 A <small>(Module 5)</small>':'Test 5 A')+'</div><div class="printmain">'+h+'</div><div class="sourceFoot">'+foot+'<b>'+(34+n)+'</b></div></section>';
 const part=i=>'<div class="printTask"><strong>'+chapters[i].id+'</strong><b>'+chapters[i].task+'</b></div>',value=i=>'<div class="scoreline"><span>Marks &nbsp;____ / '+chapters[i].max+'</span><span>'+chapters[i].ids.length+' × '+chapters[i].per+'</span></div>',head=i=>'<h3>'+chapters[i].title+'</h3>';
 const p=(n,t)=>'<div class="pq"><b>'+n+'</b><div>'+t+'</div></div>',cols=(r,k)=>'<div class="twoCols"><div>'+r.slice(0,k).join('')+'</div><div>'+r.slice(k).join('')+'</div></div>',e=t=>'<div class="peq"><i>e.g.</i> <div>'+t+'</div></div>',dots='<span class="dots"></span>',rule='<div class="answerRule"></div>';
 const bin=i=>cols(chapters[i].ids.map(n=>p(n,two[n][0].replace('_','<b>'+two[n][1]+'/'+two[n][2]+'</b>'))),3),g=n=>'<span class="pgap"><b>'+n+')</b> '+dots+' <b>('+verbs[n-26]+')</b></span>';
 let a='<div class="printID"><div>NAME <i></i></div><div>DATE <i></i></div><div>CLASS <i></i></div><div>MARK &nbsp; ____ / 80</div><span>(Time: 40 minutes)</span></div>'+head(0)+part(0)+'<div class="wordList">'+bank.map((x,i)=>(i===6?'<br>':'')+'<span>• '+x+'</span>').join('')+'</div>'+e('Everyone is getting ready to <em>celebrate</em> New Year’s Day.')+cols(blanks.map((t,i)=>p(i+1,t.replace('_',dots))),5)+value(0);
 a+=part(1)+e('He is <b>doing/<u>making</u></b> the decorations for the party.')+bin(1)+value(1)+part(2)+e('It’s a great party! Come …… and have some fun.<div class="abc"><span><b class="circled">A</b> over</span><span><b>B</b> under</span><span><b>C</b> to</span></div>')+cols(three.map(([t,...o],j)=>p(16+j,t+'<div class="abc">'+o.map((x,k)=>'<span><b>'+letters[k]+'</b> '+x+'</span>').join('')+'</div>')),3)+value(2);
 const b=head(3)+part(3)+e('It <b><u>is</u>/are</b> raining today.')+bin(3)+value(3)+part(4)+'<div class="photoBlock"><div>This <i>e.g.</i> <em>is</em> <b>(be)</b> Craig Bellows and his mother, Claire. They '+g(26)+' from Scunthorpe. Craig and Claire '+g(27)+' the same blond hair and blue eyes. In the picture, Craig '+g(28)+' on a swing and Claire '+g(29)+' him. They '+g(30)+' a great time.</div><img src="'+IMG.craig+'"></div>'+value(4)+part(5)+e('to/Peter/going/the/festival/is.<br><em>Peter is going to the festival.</em>')+cols(prompts.map((t,i)=>p(31+i,t+rule)),3)+value(5)+head(6)+part(6)+'<div class="printMatch"><div>'+e('Are you having fun? <em>F</em>')+matchQ.map((x,i)=>p(36+i,x+dots)).join('')+'</div><div>'+matchA.map((x,i)=>p(letters[i],x)).join('')+'</div></div>'+value(6);
 const c=head(7)+part(7)+'<div class="photoBlock readBlock"><div>'+story.replace(/\[\d+:|\]/g,'')+'</div><img src="'+IMG.paul+'"></div>'+cols([e('What is Paul wearing?<br><em>His favourite T-shirt.</em>'),...reading.map((t,i)=>p(41+i,t+rule))],3)+value(7);
 const d=head(8)+part(8)+soundQ.map(([t,...o],i)=>'<div class="printSound">'+p(i?45+i:'e.g.',t)+'<div class="printChoices">'+o.map((x,k)=>'<div>'+(i?art(i-1,k):'<div class="exOpt">'+x+'</div>')+'<span class="tick"><b>'+letters[k].toLowerCase()+'</b><i>'+(!i&&k===1?'✓':'')+'</i></span></div>').join('')+'</div></div>').join('')+value(8);
 return ['blankPaper',top(1,a)+top(2,b)+top(3,c)+top(4,d)]
}
