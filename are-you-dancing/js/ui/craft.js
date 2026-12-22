// craft.js — materials made in code at start-up (no image files): paper grain and pressed sealing wax.
// Both are small height fields lit by the same warm key light as the 3D scene (from the upper left).

const cv=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const rng=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};

/** separable box blur, three passes ≈ gaussian; wrap=true gives a tileable result */
function blur(a,w,h,r,wrap=false){
  if(r<1)return a;let s=a,d=new Float32Array(a.length);const W=2*r+1;
  for(let p=0;p<3;p++){
    for(let y=0;y<h;y++){let sum=0;const o=y*w,at=x=>s[o+(wrap?(x+w*4)%w:x<0?0:x>=w?w-1:x)];for(let x=-r;x<=r;x++)sum+=at(x);for(let x=0;x<w;x++){d[o+x]=sum/W;sum+=at(x+r+1)-at(x-r)}}
    [s,d]=[d,s===a?new Float32Array(a.length):s];
    for(let x=0;x<w;x++){let sum=0;const at=y=>s[(wrap?(y+h*4)%h:y<0?0:y>=h?h-1:y)*w+x];for(let y=-r;y<=r;y++)sum+=at(y);for(let y=0;y<h;y++){d[y*w+x]=sum/W;sum+=at(y+r+1)-at(y-r)}}
    [s,d]=[d,s];
  }
  return s;
}

/** tileable cotton-paper grain: fine tooth + soft clouds + a few fibres, as a transparent overlay */
export function grain(size=220,seed=7){
  const R=rng(seed),N=size*size,a=new Float32Array(N),b=new Float32Array(N);
  for(let i=0;i<N;i++){a[i]=R()-.5;b[i]=R()-.5}
  const fine=blur(a,size,size,1,true),cloud=blur(b,size,size,9,true),H=new Float32Array(N);
  for(let i=0;i<N;i++)H[i]=fine[i]*2.4+cloud[i]*7;
  for(let k=0;k<46;k++){let x=R()*size,y=R()*size,t=R()*6.283;const l=8+R()*26,s=(R()-.5)*.9;for(let i=0;i<l;i++){const q=(((y|0)%size+size)%size)*size+(((x|0)%size+size)%size);H[q]+=s*Math.sin(3.14*i/l);x+=Math.cos(t);y+=Math.sin(t);t+=(R()-.5)*.22}}
  const c=cv(size),g=c.getContext('2d'),im=g.createImageData(size,size),D=im.data;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x,r=y*size+(x+1)%size,u=((y+1)%size)*size+x,s=(H[r]-H[i])*.75+(H[u]-H[i]),j=i*4;     // relief lit from the upper left
    const v=Math.max(-1,Math.min(1,s*1.25));
    if(v>0){D[j]=112;D[j+1]=84;D[j+2]=52;D[j+3]=v*34}else{D[j]=D[j+1]=D[j+2]=255;D[j+3]=-v*92}
  }
  g.putImageData(im,0,0);return c.toDataURL('image/png');
}

/**
 * pressed sealing wax → data URL. glyph = letter or '' ; rgb = wax colour [r,g,b]; size in device px.
 * Height field: poured blob with an uneven rim, flat pressed field, bead ring, raised glyph.
 */
export function wax(glyph,rgb,{size=200,seed=3,font='600 120px "Party Serif",Georgia,serif',italic=false,draw=null}={}){
  const N=size,H=new Float32Array(N*N),A=new Float32Array(N*N),R=rng(seed),C=N/2,ph=[...Array(7)].map(()=>R()*6.283),am=[0,0,.02,.016,.011,.008,.006];
  const edge=a=>{let r=.445;for(let k=2;k<7;k++)r+=am[k]*Math.sin(k*a+ph[k]);return r*N};
  const gl=cv(N),g=gl.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.strokeStyle='#fff';
  if(draw)draw(g,N);else if(glyph){g.font=(italic?'italic ':'')+font.replace(/\d+px/,Math.round(N*.46)+'px');g.textAlign='center';g.textBaseline='alphabetic';const m=g.measureText(glyph),hh=m.actualBoundingBoxAscent-m.actualBoundingBoxDescent;
    g.fillText(glyph,C-(m.actualBoundingBoxRight-m.actualBoundingBoxLeft)/2,C+hh/2)}
  const gd=g.getImageData(0,0,N,N).data;let G=new Float32Array(N*N);for(let i=0;i<G.length;i++)G[i]=gd[i*4+3]/255;
  G=blur(G,N,N,Math.max(1,Math.round(N*.006)));
  const press=.318*N;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const dx=x-C+.5,dy=y-C+.5,r=Math.hypot(dx,dy),a=Math.atan2(dy,dx),e=edge(a),i=y*N+x;
    A[i]=sm(e+.6,e-.9,r);
    const t=Math.min(1,Math.max(0,(e-r)/(N*.075)));                       // rounded outer lip
    let z=Math.sqrt(Math.max(0,1-(1-t)*(1-t)))*.082*N;
    z+=.012*N*Math.sin(a*5+ph[1])*sm(press,e,r)*(1-sm(e*.93,e,r));      // slow unevenness of the poured rim
    z-=sm(press+.028*N,press-.012*N,r)*.043*N;                            // field pressed by the stamp
    z+=Math.exp(-(((r-press*.86)/(N*.0085))**2))*.012*N;                 // bead ring
    z+=G[i]*.026*N*sm(press*.9,press*.8,r);
    H[i]=z;
  }
  const Z=blur(H,N,N,Math.max(1,Math.round(N*.005))),AO=blur(H,N,N,Math.max(2,Math.round(N*.03)));
  const out=cv(N),o=out.getContext('2d'),im=o.createImageData(N,N),D=im.data,L=[-.5,-.62,.6],lh=[-.27,-.36,.9];
  const nl=Math.hypot(...lh);for(let k=0;k<3;k++)lh[k]/=nl;
  for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){
    const i=y*N+x,j=i*4;if(A[i]<=0)continue;
    let nx=-(Z[i+1]-Z[i-1])*.5,ny=-(Z[i+N]-Z[i-N])*.5,nz=1;const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;
    const df=Math.max(0,nx*L[0]+ny*L[1]+nz*L[2]),wrap=Math.max(0,(nx*L[0]+ny*L[1]+nz*L[2]+.45)/1.45),nh=Math.max(0,nx*lh[0]+ny*lh[1]+nz*lh[2]);
    const spec=Math.pow(nh,70)*.42+Math.pow(nh,14)*.10,rim=Math.pow(1-nz,2)*.25,occ=Math.max(-.22,Math.min(.16,(Z[i]-AO[i])/(N*.05)));
    const li=.42+wrap*.52+df*.2+occ;
    for(let k=0;k<3;k++){const base=rgb[k]/255,sss=k===0?.05:k===1?.012:.016;let v=base*li+sss*(1-df)+spec*[1,.95,.87][k]+rim*base*.6;D[j+k]=255*Math.min(1,Math.max(0,v))}
    D[j+3]=255*A[i];
  }
  o.putImageData(im,0,0);return out.toDataURL('image/png');
}
