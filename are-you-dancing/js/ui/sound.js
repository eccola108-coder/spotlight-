// sound.js — quiet water drops only (WebAudio, no files, no voice). Everything stays below ~900 Hz.
let ctx,out,wet,noise;

function start(){
  if(ctx)return ctx;const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AC)return null;
  ctx=new AC();
  const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1500;lp.Q.value=.3;
  const master=ctx.createGain();master.gain.value=.3;lp.connect(master).connect(ctx.destination);out=lp;
  // light room: 0.9 s of decaying, softened noise
  const n=ctx.sampleRate*.9|0,ir=ctx.createBuffer(2,n,ctx.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);let v=0;for(let i=0;i<n;i++){v+=((Math.random()*2-1)-v)*.25;d[i]=v*Math.pow(1-i/n,3.2)}}
  const conv=ctx.createConvolver();conv.buffer=ir;wet=ctx.createGain();wet.gain.value=.55;wet.connect(conv).connect(lp);
  const b=ctx.createBuffer(1,ctx.sampleRate*1.2|0,ctx.sampleRate),q=b.getChannelData(0);let v=0;for(let i=0;i<q.length;i++){v+=((Math.random()*2-1)-v)*.12;q[i]=v*3}noise=b;
  return ctx;
}
/** one drop: a sine that glides down to `f` within ~60 ms and rings out softly */
function drop(f,at=0,vol=.5,len=.32){
  const t=ctx.currentTime+.005+at,o=ctx.createOscillator(),g=ctx.createGain(),top=Math.min(880,f*1.55);
  o.type='sine';o.frequency.setValueAtTime(top,t);o.frequency.exponentialRampToValueAtTime(f,t+.055);o.frequency.exponentialRampToValueAtTime(f*.985,t+len);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(g);g.connect(out);g.connect(wet);o.start(t);o.stop(t+len+.05);
}
const play=fn=>(...a)=>{if(!ctx||ctx.state==='closed')return;if(ctx.state!=='running')ctx.resume?.();if(document.hidden)return;fn(...a)};

export const sound={
  /** call from the first pointerup/touchend (iPadOS lets audio start only inside a gesture) */
  unlock(){if(start()&&ctx.state!=='running')ctx.resume?.()},
  tap:play(()=>drop(392,0,.16,.22)),
  right:play(()=>{drop(523.25,0,.42);drop(659.25,.13,.42);drop(783.99,.27,.46,.42)}),
  wrong:play(()=>{drop(329.63,0,.36);drop(261.63,.17,.36,.36)}),
  reveal:play(()=>{[392,523.25,587.33,783.99].forEach((f,i)=>drop(f,i*.24,.32+.03*i,.5))}),
  count:play(()=>drop(440,0,.2,.26)),
  whoosh:play((sec=1.1)=>{
    const t=ctx.currentTime+.01,s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;s.loop=true;f.type='bandpass';f.Q.value=.7;
    f.frequency.setValueAtTime(180,t);f.frequency.exponentialRampToValueAtTime(720,t+sec*.55);f.frequency.exponentialRampToValueAtTime(240,t+sec);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.2,t+sec*.5);g.gain.exponentialRampToValueAtTime(.0001,t+sec);
    s.connect(f).connect(g).connect(out);g.connect(wet);s.start(t);s.stop(t+sec+.05)}),
};
export default sound;
