import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {toy,group,box,ball,cyl,ring,line,star,rod,put,bake,mat,C} from './toys.js';
const {navy,walnut,gold,ivory,red,teal,coral,lav,mint,sky}=C,pi=Math.PI;
const canvas=document.querySelector('#stage'),scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.1,65);
let rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer,loaded=false,paused=false,playing=true,active=0,mode=0,kind=0,pending=0,pose=0,turn=0,spin=0,cheer=0,burst=0;
let pip,mixer,joints={},clip,clap,t=0,nav=0,basePose=[],shift=0;
const toys=[],dust=[],strings=[],stars=[],shadows=[],bases=[],slots=[];
const backdrop=group(scene),stage=group(scene),garden=group(scene),animal=group(scene);
const bulb=new T.MeshBasicMaterial({color:0xffe59b}),white=new T.MeshBasicMaterial({color:0xfffbdf});
const mix=T.MathUtils.lerp,clamp=T.MathUtils.clamp;
function planeTexture(draw,s=128){
 const c=document.createElement('canvas');c.width=c.height=s;
 draw(c.getContext('2d'),s);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}
const soft=planeTexture((c,s)=>{
 const gr=c.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);
 gr.addColorStop(0,'rgba(61,26,21,.93)');gr.addColorStop(.33,'rgba(61,26,21,.56)');gr.addColorStop(.73,'rgba(61,26,21,.12)');gr.addColorStop(1,'rgba(61,26,21,0)');
 c.fillStyle=gr;c.fillRect(0,0,s,s)
});
function shadow(g,x,z,a,b,alpha=.64,y=.021){
 const o=put(g,new T.PlaneGeometry(a,b),new T.MeshBasicMaterial({map:soft,transparent:true,opacity:alpha,depthWrite:false}),x,y,z);
 o.rotation.x=-pi/2;o.castShadow=o.receiveShadow=false;return o
}
function light(color,int,x,y,z){
 const o=new T.DirectionalLight(color,int);o.position.set(x,y,z);scene.add(o);return o
}
function day(){
 scene.add(new T.HemisphereLight(0xfffcf4,0xffd0ad,1.385));
 const key=light(0xfff0cf,2.52,-5,9,5);
 key.castShadow=true;Object.assign(key.shadow.camera,{top:6.8,left:-6,right:6,bottom:-4,near:.1,far:22});
 key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0003;key.shadow.normalBias=.021;key.shadow.intensity=.48;
 light(0xffe2b2,2.84,4,6,-5);light(0xfff5ff,.53,5,4,4);
 const glow=new T.PointLight(0xffc167,9,5,2);glow.position.set(1.93,4.52,-.8);scene.add(glow)
}
function world(){
 const c=group(stage),a=3.92,d=.767;
 function disk(y,h,r,color){const o=cyl(c,color,0,y,0,r,h,r,116);o.scale.z=d}
 function border(y,r,thick,color){const o=ring(c,color,0,y,0,r,thick);o.rotation.x=pi/2;o.scale.y=d}
 disk(-.36,.16,a-.105,0x864028);border(-.369,a-.08,.074,0xb0602c);
 disk(-.236,.25,a,0x1d7b76);border(-.324,a,.024,gold);border(-.13,a,.032,gold);
 disk(-.088,.139,a+.04,0xdf8848);border(-.076,a,.076,0xffcc79);
 disk(-.022,.05,a-.044,0xffdc98);border(.005,a-.232,.013,0xea985a);
 for(let i=0;i<36;i++){
  const u=i*pi/18;
  let o=star(c,0xffdf8d,Math.sin(u)*(a+.007),-.225,Math.cos(u)*(a+.007)*d,.059,.011);o.rotation.y=u
 }
 for(let i=-4;i<=4;i++){
  const z=i*.567,k=Math.sqrt(3.622**2-(z/d)**2);
  box(c,0xf6c385,0,.005,z,k*2,.004,.012,0)
 }
 bake(c);
 shadow(scene,.05,.01,9.97,7.36,.54,-.54);
 const arch=group(backdrop,0,.002,-1.92);
 function panel(r,h,z,dep,color){
  const s=new T.Shape();s.moveTo(-r,0);s.lineTo(-r,h);s.absarc(0,h,r,pi,0,true);s.lineTo(r,0);s.closePath();
  const o=put(arch,new T.ExtrudeGeometry(s,{depth:dep,bevelSegments:4,bevelSize:.038,bevelThickness:.045,curveSegments:44}),color,0,0,z);o.castShadow=false;return o
 }
 panel(3.568,2.474,-.232,.196,0x32766c);
 panel(3.48,2.474,-.068,.158,0x62baa2);
 panel(3.264,2.474,.084,.085,0xffc05c);
 panel(3.19,2.474,.172,.051,0x344263);
 const skyMap=planeTexture((ctx,s)=>{
  const grad=ctx.createLinearGradient(0,0,0,s);
  grad.addColorStop(0,'#1d2862');grad.addColorStop(.46,'#5657a4');grad.addColorStop(.8,'#ec91a0');grad.addColorStop(1,'#ffb986');
  ctx.fillStyle=grad;ctx.fillRect(0,0,s,s);
  for(let i=0;i<320;i++){
   ctx.beginPath();ctx.fillStyle=i%4?'#fff5cd99':'#fffbea';ctx.arc((i*97.72)%s,(i*183.414)%s,i%3+.45,0,pi*2);ctx.fill()
  }
 },1024);
 const plane=new T.Shape();plane.moveTo(-3.144,0);plane.lineTo(-3.144,2.474);plane.absarc(0,2.474,3.144,pi,0,true);plane.lineTo(3.144,0);
 const sh=new T.ShapeGeometry(plane,48),pts=sh.attributes.position;
 for(let i=0;i<pts.count;i++)sh.attributes.uv.setXY(i,pts.getX(i)/6.288+.5,pts.getY(i)/5.62);
 const night=put(arch,sh,new T.MeshBasicMaterial({map:skyMap,toneMapped:false}),0,0,.282);night.castShadow=night.receiveShadow=false;
 for(let i=0;i<=36;i++){
  const u=pi*i/36;
  ball(arch,i%3?ivory:gold,3.36*Math.cos(u),2.474+3.36*Math.sin(u),.14,.029)
 }
 for(let x of [-3.367,3.367])for(let i=1;i<=8;i++)ball(arch,ivory,x,i*.265,.14,.026);
 const moon=new T.Shape();moon.moveTo(.245,.537);moon.bezierCurveTo(-.667,.879,-.964,-.454,-.186,-.64);
 moon.bezierCurveTo(.218,-.747,.562,-.436,.591,-.146);moon.bezierCurveTo(-.067,-.322,-.25,.284,.245,.537);
 const m=put(arch,new T.ExtrudeGeometry(moon,{depth:.155,bevelSize:.034,bevelThickness:.04,bevelSegments:6}),gold,1.37,4.037,.501);
 m.rotation.z=-.33;
 function cloud(x,y,z,k){
  const g=group(arch,x,y,z);
  for(const [u,v,r] of [[-.61,.0,.312],[-.264,.132,.426],[.174,.261,.533],[.626,-.008,.315]]){
   ball(g,0xfff6f1,u,v,0,r,r*.924,r*.65)
  }
  box(g,0xfff6f1,0,-.126,0,1.42,.373,.338,.168);g.scale.setScalar(k)
 }
 cloud(-2.16,3.44,.46,.762);cloud(2.38,2.38,.47,.77);cloud(.98,3.161,.57,.324);
 for(let i=0;i<17;i++){
  const x=2.79*Math.sin(i*12.01),y=1.54+(i*1.623%1)*(1+Math.sqrt(9-x*x));
  if((x-1.37)**2+(y-4.04)**2<.87)continue;
  const s=star(arch,i%3?bulb:white,x,y,.35,.048+.045*(i%3),.015);stars.push(s);
 }
 for(let [x,h,r] of [[-2.95,2.89,.148],[-1.85,4.06,.182],[.342,4.66,.182],[2.43,3.41,.148]]){
  const g=group(arch,x,2.47+Math.sqrt(3.3**2-x*x),.855),len=g.position.y-h;
  rod(g,0xefaf4b,[0,0,0],[0,-len,0],.011);star(g,0xffca44,0,-len,0,r,.067);strings.push(g);g.userData.live=true;bake(g)
 }
 bake(arch);
 // Separate book spines and leaf blades keep the sides readable from different camera angles.
 function plant(x,z,n){
  const g=group(garden,x,0,z);g.scale.setScalar(n);if(x>0){g.userData.live=true;g.name="rightPot"}
  cyl(g,coral,0,.32,0,.381,.64,.26);cyl(g,ivory,0,.57,0,.406,.108);cyl(g,walnut,0,.654,0,.327,.023);
  for(let i=0;i<12;i++){
   const a=i*2.39,h=.14+.25*(i%4);
   const item=group(g,0,.623,0);item.rotation.y=a;item.rotation.z=h+.086;
   ball(item,[0x298861,0x4ab589,0x8ac953][i%3],0,.557,0,.183,.621,.097);
   line(item,0xb9db7a,[[0,.047,.01],[0,.58,.101],[0,.99,.063]],.011)
  }
  shadow(g,0,0,1.72,1.12)
 }
 plant(-2.964,-.818,.94);plant(3.026,-1.051,.865);
 for(let i=0;i<3;i++){
  const g=group(garden,-2.945,.106+i*.183,-.016);g.rotation.y=.24-i*.2;
  for(let y of [-.076,.076])box(g,[red,teal,gold][i],0,y,0,.713,.041,.526);
  box(g,ivory,0,0,0,.647,.136,.488);box(g,[red,teal,gold][i],-.336,0,0,.09,.179,.517)
 }
 bake(garden);
 for(let i=0;i<35;i++){
  const s=put(scene,new T.OctahedronGeometry(.021+i%3*.009),i%4?bulb:white);s.castShadow=false;
  s.position.set(Math.sin(3.72*i)*3.95,.4+(1.101*i%5.021),Math.cos(i*2.4)*1.6);dust.push(s)
 }
 for(let i=0;i<2;i++){
  const s=group(scene);slots.push(s);
  const mark=group(scene);bases.push(mark);
  const disk=cyl(mark,teal,0,.043,0,1.16,.077,1.16,64);disk.scale.z=.734;
  const top=cyl(mark,ivory,0,.093,0,1.105,.037,1.105,64);top.scale.z=.734;
  shadow(mark,0,0,2.33,1.54,.63,.117);
  shadow(mark,0,0,3.33,2.37,.39,.013);
 }
 for(let i=0;i<10;i++){
  const one=toy(i);toys.push([one,one.clone(true)])
 }
 shadows.push(shadow(animal,0,0,2.3,1.6,.68),shadow(animal,1.539,.383,1.18,.89,.73));
 for(let d of [-1,1])shadow(animal,d*.34,.066,.949,.968,.654);
}
function surface(o){
 o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;
 const m=o.material;
 if(/espresso|maple|glints/.test(m.name)){m.roughness=.235;return}
 // Bind-space nap stays attached during deformation. Soft occlusion near the collar and seams.
 const pos=o.geometry.attributes.position,arr=new Float32Array(pos.count*3),old=o.geometry.attributes.color;
 const gaussian=(v,s)=>Math.exp(-v*v/(s*s));
 for(let k=0;k<pos.count;k++){
  const x=pos.getX(k),y=pos.getY(k),z=pos.getZ(k);let ao=1;
  if(m.name.includes('Vanilla')){
   ao*=1-.43*gaussian(y-2.04,.22);
   ao*=1-.29*gaussian(x,.21)*gaussian(y-.4,.44);
   ao*=1-.26*gaussian(Math.abs(x)-.765,.19)*gaussian(y-1.42,.47);
   if(z>.3)ao*=1-.34*gaussian(x+.56,.54)*gaussian(y-1.19,.43)
  }
  if(m.name.includes('Apricot'))ao*=1-.22*gaussian(y-2.14,.36);
  if(m.name.includes('Buttercup'))ao*=1-.28*gaussian(y-.7,.127);
  arr.set([ao*(old?old.getX(k):1),ao*(old?old.getY(k):1),ao*(old?old.getZ(k):1)],k*3)
 }
 o.geometry.setAttribute('color',new T.BufferAttribute(arr,3));m.vertexColors=true;
 if(!/Vanilla|Apricot|felt|wool|canvas|knit|Buttercup|Marigold/.test(m.name))return;
 m.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 rest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrest=position;');
  shader.fragmentShader='varying vec3 rest;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 cotton=fract(floor(rest*185.0)*vec3(.1031,.103,.0973));
   cotton+=dot(cotton,cotton.yxz+33.33);
   float thread=fract((cotton.x+cotton.y)*cotton.z);
   diffuseColor.rgb*=0.86+thread*0.245;
  `).replace('#include <opaque_fragment>',`
   float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
   outgoingLight+=rim*(.12+thread*.21)*vec3(1.,.86,.52);
   #include <opaque_fragment>`)
 }
}
const pathDots=[];const trackDuck={};
let distance=0,plural=0,entry=0,shrink=0,old=0;
function choose(i){
 slots.forEach((g,k)=>{g.clear();g.add(toys[i][k])});active=i
}
function pop(){burst=1;cheer=1;t=0;clip?.stop();clap?.reset().play()}
function apply(next){
 const swap=kind!==next.i;mode=next.d;kind=next.i;pose=next.cover?1:0;pending=next.end?1:0;
 if(swap||next.animate){shrink=1;turn=0}
 if(!loaded)return;
 if(next.success)pop();
 if(rm||paused){choose(kind);plural=+(mode>=2);distance=mode%2;nav=pose;shrink=0;shift=pending}
}
function resize(){
 if(!renderer)return;
 const w=Math.max(2,canvas.clientWidth),h=Math.max(2,canvas.clientHeight);
 camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);if(paused||rm)frame()
}
function smooth(x){x=clamp(x,0,1);return x*x*(3-2*x)}
let drag=null;
export function cancelStageGesture(){
 if(!drag)return;
 turn=drag.initial;drag=null;
 if(paused||rm)frame()
}
canvas.addEventListener('pointerdown',e=>{
 if(!loaded||!e.isPrimary||e.button!==0||drag)return;
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,initial:turn,time:performance.now(),moved:false};
 canvas.setPointerCapture(e.pointerId)
});
canvas.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.moved&&Math.hypot(dx,dy)<9)return;
 if(!drag.moved&&Math.abs(dy)>Math.abs(dx))return cancelStageGesture();
 drag.moved=true;
 turn=drag.initial+dx*.017;
 if(paused||rm)frame()
});
canvas.addEventListener('pointerup',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9&&performance.now()-drag.time<620){
  if(e.offsetX>canvas.clientWidth*.506){turn=0;spin=1}
  else pop()
 }
 drag=null
});
for(const name of ['pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{
 if(drag?.id===e.pointerId)cancelStageGesture()
});
const clock=new T.Clock();
function frame(){
 if(!loaded)return;
 const dt=Math.min(.25,clock.getDelta()),k=1-Math.exp(-dt*6.8),anim=!(rm||paused);
 if(anim)t+=dt;nav=mix(nav,pose,k);shift=mix(shift,pending,k);
 distance=mix(distance,mode%2,k*.838);plural=mix(plural,+(mode>=2),k);
 shrink=Math.max(0,shrink-dt*2.85);
 if(active!==kind&&(shrink<=.54||!anim))choose(kind);
 burst=Math.max(0,burst-dt*.72);
 spin=Math.max(0,spin-dt*.94);
 const far=distance*(1-nav),p=plural*(1-nav);
 const view=Math.max(8.13,8.78/camera.aspect);
 const radius=view/Math.tan(camera.fov*pi/360)/2,angle=.263-.094*nav+.096*far;
 const target=2.29+.02*nav+.019*far;
 camera.position.set(.13+Math.sin(t*.39)*.126,target+radius*Math.sin(angle),radius*Math.cos(angle));
 camera.lookAt(0,target,0);
 const actorX=mix(-1.846,-1.069,nav),s=mix(.626,.793,nav);
 animal.position.set(actorX,.013,.78+.32*far-.38*nav);
 pip.scale.setScalar(s);
 // The action is evaluated on the skinned mesh, then the gaze follows the demonstration.
 for(const [bone,base] of basePose)bone.quaternion.copy(base);
 for(const [name,v] of Object.entries(trackDuck))joints[name].position.copy(v);
 if(anim){
  if(cheer>0){
   mixer.setTime(t%3);if(t>=3){cheer=0;clap.stop();clip.reset().play();t=1.93}
  }else mixer.setTime((1.245+t*.804)%5)
 }else mixer.setTime(1);
 basePose=['Head','ArmL','ArmR'].map(name=>[joints[name],joints[name].quaternion.clone()]);
 if(!cheer){
  joints.Head.rotation.y+=.21*(1-nav)+far*.083;
  joints.Head.rotation.z-=.054*(1-nav);
  joints.ArmL.rotation.z+=.17*(1-nav);
 }
 shadows[0].material.opacity=.67-joints.Pivot.position.y*.67;
 const move=(1-nav)*(1-.68*far);
 for(const name of ['Duck','WebL','WebR','Spark']){
  const b=joints[name];trackDuck[name]=b.position.clone();b.position.x-=.33*move;b.position.z+=.692*move
 }
 shadows[1].position.x=(2.091-.33*move)*s;shadows[1].position.z=(.54+.692*move)*s;shadows[1].material.opacity=.69-joints.Duck.position.y;
 garden.position.y=-.018+nav*.006;garden.getObjectByName("rightPot").scale.setScalar(.865*(1-.999*smooth(far*1.9)));
 const x0=mix(.565,1.574,nav)+far*1.396-p*(.42+.965*far);
 const z0=mix(.912,.027,nav)-far*1.992;
 const factor=mix(1.026,1.122,nav)-far*.18-p*.269;
 const propSize=(1-.92*Math.sin(shrink*pi)**3);
 for(let i=0;i<2;i++){
  const g=slots[i],mark=bases[i],x=x0+i*(1.747+.227*far),z=z0-i*(.44-.5*far);
  const a=factor*(i?smooth(p):1);g.visible=mark.visible=a>.014;
  if(!g.visible)continue;
  const scale=a*propSize;
  mark.position.set(x,.004,z);mark.scale.setScalar(a);
  mark.children[0].material=mat(mode%2?0x814fcf:0x11a491);
  g.position.set(x,.12*a+(i?.374*Math.sin(p*pi):0)+.21*Math.sin(pi*shrink),z);
  g.rotation.y=turn+smooth(spin)*pi*2+.123*Math.sin(t*1.164)-i*.104;
  g.scale.setScalar(scale);
  const prop=g.getObjectByName('prop'),dancer=g.getObjectByName('dancer'),screen=g.getObjectByName('screen');
  if(prop){prop.rotation.z=6.01*t;g.position.y+=a*(.159+.137*Math.sin(t*2.84))}
  if(dancer)dancer.rotation.y=t*1.414;
  if(screen)screen.rotation.z=.137*Math.sin(t*2.5);
 }
 pathDots.forEach((dot,i)=>{
  const u=(i+1)/13;
  dot.position.set(mix(-1.409,x0,u),.035,mix(animal.position.z-.53,z0-.25,u)-.49*Math.sin(u*pi));
  dot.visible=far>.14&&u<far;dot.material=mat(0x8750bc);dot.scale.setScalar(.063+.014*Math.cos(i*.72-t*4.2))
 });
 strings.forEach((g,i)=>g.rotation.z=Math.sin(t*1.135+i*1.739)*.123);
 stars.forEach((g,i)=>g.scale.setScalar(.767+Math.sin(i+t*2.18)*.284));
 dust.forEach((o,i)=>{
  o.position.y=.32+(1.101*i%5.021)+Math.sin(i+t*.744)*.128;
  if(burst>.01&&anim){
   o.position.y+=3.8*Math.sin(pi*burst);o.position.z=2;
   o.scale.setScalar(1+2*burst)
  }else{o.position.z=Math.cos(i*2.4)*1.6;o.scale.setScalar(.75+.46*Math.cos(t*1.24+i))}
 });
 renderer.render(scene,camera)
}
function loop(){
 if(!playing)return;if(!paused&&!rm&&!document.hidden)frame();requestAnimationFrame(loop)
}
export function stageView(v){apply(v);if(paused||rm)frame()}
export function stopMotion(off){rm=false;paused=off;apply({i:kind,d:mode,cover:pose,end:pending})}
export function celebrate(){if(loaded&&!rm&&!paused)pop()}
export async function start(){
 try{
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
  if(!context){canvas.hidden=true;return false}
  renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(1.8,devicePixelRatio,1400/canvas.clientWidth));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.014;
  resize();new ResizeObserver(resize).observe(canvas);
  const bytes=Uint8Array.from(atob('MODEL_BYTES'),x=>x.charCodeAt(0));
  const gltf=await new GLTFLoader().parseAsync(bytes.buffer,'');pip=gltf.scene;
  pip.traverse(o=>{if(o.isMesh)surface(o);if(o.isBone)joints[o.name]=o});animal.add(pip);
  mixer=new T.AnimationMixer(pip);clip=mixer.clipAction(gltf.animations[0]);clap=mixer.clipAction(gltf.animations[2]);clip.play();
  day();world();choose(kind);
  for(let i=0;i<12;i++)pathDots.push(ball(scene,gold,0,.026,0,.062,.025,.062));
  nav=pose;distance=mode%2;plural=+(mode>=2);shrink=0;
  loaded=true;
  frame();requestAnimationFrame(loop);
  canvas.classList.add('visible');
  document.body.classList.add('ready');
  canvas.addEventListener('webglcontextlost',()=>{playing=false;document.body.classList.remove('ready')});
  return true
 }catch(err){console.error(err);canvas.hidden=true;return false}
}
