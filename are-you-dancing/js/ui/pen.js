// pen.js — red ink on a canvas above the pictures and cards, below the button bar.
// Pressure-sensitive with the Pencil, speed-sensitive with a finger. Which pointer may write is decided in touch.js.
import {unit,css,calm} from './dom.js';

export function createPen(canvas,{onchange=()=>{}}={}){
  const g=canvas.getContext('2d');let W=0,H=0,R=1,strokes=[],cur=null,color=css('--ink-red')||'#C2403C',fade=0;
  function size(){
    const r=canvas.getBoundingClientRect(),d=Math.min(2,globalThis.devicePixelRatio||1);if(!r.width)return;
    if(Math.abs(r.width-W)<1&&Math.abs(r.height-H)<1&&d===R)return;
    const kx=W?r.width/W:1,ky=H?r.height/H:1;for(const s of strokes)for(const p of s)p.x*=kx,p.y*=ky;          // ink keeps its place when the iPad is turned
    W=r.width;H=r.height;R=d;canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);redraw();
  }
  const brush=()=>{g.setTransform(R,0,0,R,0,0);g.strokeStyle=g.fillStyle=color;g.lineCap=g.lineJoin='round'};
  function redraw(){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,canvas.width,canvas.height);brush();for(const s of strokes)paint(s,1)}
  // smooth curve through the midpoints, width interpolated along it
  function seg(a,b,c,last){
    const x0=(a.x+b.x)/2,y0=(a.y+b.y)/2,x1=last?c.x:(b.x+c.x)/2,y1=last?c.y:(b.y+c.y)/2,w0=(a.w+b.w)/2,w1=last?c.w:(b.w+c.w)/2;
    const n=Math.max(2,Math.ceil((Math.hypot(b.x-x0,b.y-y0)+Math.hypot(x1-b.x,y1-b.y))/2.5));let px=x0,py=y0;
    for(let i=1;i<=n;i++){const t=i/n,q=1-t,x=q*q*x0+2*q*t*b.x+t*t*x1,y=q*q*y0+2*q*t*b.y+t*t*y1;g.lineWidth=w0+(w1-w0)*t;g.beginPath();g.moveTo(px,py);g.lineTo(x,y);g.stroke();px=x;py=y}
  }
  function paint(s,from){
    if(s.length===1){g.beginPath();g.arc(s[0].x,s[0].y,s[0].w*.62,0,7);g.fill();return}
    if(from<=1){const a=s[0],b=s[1];g.lineWidth=(a.w+b.w)/2;g.beginPath();g.moveTo(a.x,a.y);g.lineTo((a.x+b.x)/2,(a.y+b.y)/2);g.stroke()}
    for(let i=Math.max(2,from);i<s.length;i++)seg(s[i-2],s[i-1],s[i],false);
  }
  function close(s){if(s.length>2)seg(s.at(-3),s.at(-2),s.at(-1),true);else if(s.length===2){g.lineWidth=s[1].w;g.beginPath();g.moveTo(s[0].x,s[0].y);g.lineTo(s[1].x,s[1].y);g.stroke()}}
  function add(e){
    const r=canvas.getBoundingClientRect(),u=unit(),x=e.clientX-r.left,y=e.clientY-r.top,l=cur.pts.at(-1),pen=e.pointerType==='pen',t=e.timeStamp;let w;
    if(pen&&e.pressure>0)w=u*(1.7+6.2*Math.pow(e.pressure,.85));else{const v=l?Math.hypot(x-l.x,y-l.y)/Math.max(4,t-l.t):0;w=u*(5.4-Math.min(2.7,v*1.25))}
    if(!l){cur.pts.push({x,y,w,t});return}
    const k=pen?.72:.58,p={x:l.x+(x-l.x)*k,y:l.y+(y-l.y)*k,w:l.w+(w-l.w)*.3,t};if(Math.hypot(p.x-l.x,p.y-l.y)<.7)return;
    cur.pts.push(p);if(cur.live){brush();paint(cur.pts,cur.pts.length-1)}
  }
  const changed=()=>onchange(strokes.length>0);
  function stopFade(){if(fade){clearTimeout(fade);fade=0;canvas.style.transition='none';canvas.style.opacity='';strokes=[];redraw()}}

  const api={
    canvas,get has(){return strokes.length>0},size,
    begin(e){size();cur={pts:[],live:false};add(e)},
    commit(){if(!cur)return;stopFade();cur.live=true;strokes.push(cur.pts);changed();brush();if(cur.pts.length>1)paint(cur.pts,1)},
    move(e){if(!cur)return;const l=e.getCoalescedEvents?.();if(l&&l.length)for(const q of l)add(q);else add(e)},
    end(){if(cur&&cur.live){brush();close(cur.pts)}cur=null},
    cancel(){if(cur&&cur.live){strokes.pop();redraw();changed()}cur=null},
    dot(){if(!cur)return;stopFade();const p=cur.pts[0];strokes.push([p]);brush();paint([p],0);cur=null;changed()},
    /** wipes the page; quick fade unless now=true */
    clear(now=false){
      cur=null;if(!strokes.length)return;
      if(now||calm()){strokes=[];redraw();changed();return}
      canvas.style.transition='opacity .22s linear';canvas.style.opacity='0';strokes.length&&onchange(false);
      fade=setTimeout(()=>{fade=0;strokes=[];redraw();canvas.style.transition='none';canvas.style.opacity=''},240);
    },
  };
  addEventListener('resize',()=>setTimeout(size,60));size();
  return api;
}
