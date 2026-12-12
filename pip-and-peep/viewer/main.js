import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const $=s=>document.getElementById(s), canvas=$('viewport'), scene=new T.Scene();
function fail(){ $('status').textContent='This viewer needs WebGL 2. Open the GLB in a 3D app or watch the MP4.' }
const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
if(!gl)fail();
const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(2,window.devicePixelRatio));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
const camera=new T.PerspectiveCamera(29,1,.1,80);
const controls=new OrbitControls(camera,canvas);
controls.minDistance=5;controls.maxDistance=30;controls.maxPolarAngle=Math.PI*.509;
controls.enablePan=false;controls.enableDamping=true;
function frame(){
 const w=innerWidth,h=innerHeight,small=w<=1000&&h>540;
 renderer.setSize(w,h,false);camera.aspect=w/h;
 const visible=Math.max(small?9:7.94,6.45/camera.aspect);
 controls.target.set(.37,small?2.36:2.68,0);
 camera.position.set(1.48,controls.target.y+visible*.335,visible*1.912);
 controls.update();camera.updateProjectionMatrix()
}
window.onresize=$('home').onclick=frame;frame();
const hemi=new T.HemisphereLight(0xfff6e8,0xffd5b9,1.52);scene.add(hemi);
function sun(hex,power,x,y,z){
 const light=new T.DirectionalLight(hex,power);light.position.set(x,y,z);scene.add(light);return light
}
const key=sun(0xffedd5,2.13,-5,9,6),edge=sun(0xffdf8f,3.2,3,6,-5),fill=sun(0xfff3f1,.53,5,4,4);
key.castShadow=true;Object.assign(key.shadow.camera,{top:7,left:-5,right:5,bottom:-4,near:.2,far:28});
key.shadow.mapSize.set(1536,1536);key.shadow.bias=-.00032;key.shadow.normalBias=.018;key.shadow.intensity=.55;
$('theme').onclick=()=>{
 const dusk=document.body.classList.toggle('blue');$('theme').classList.toggle('on',dusk);
 hemi.color.set(dusk?0x8db6ff:0xfff6e8);hemi.groundColor.set(dusk?0xffab76:0xffd5b9);
 key.color.set(dusk?0xffcf96:0xffedd5);key.intensity=dusk?1.69:2.13;
 edge.color.set(dusk?0x91faff:0xffdf8f);edge.intensity=dusk?4.6:3.2
};
function item(geo,color,x,y,z){
 const o=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.82}));
 o.position.set(x,y,z);o.receiveShadow=true;scene.add(o);return o
}
function tier(r,h,y,c){return item(new T.CylinderGeometry(r,r-.022,h,120),c,.37,y,0)}
tier(3.13,.14,-.329,0x325d49);tier(3.174,.044,-.234,0xe29b3d);tier(3.19,.166,-.134,0x608362);
tier(3.127,.059,-.029,0xffe6ac);
for(let r of [2.91,2.966]){
 const ring=item(new T.TorusGeometry(r,.008,8,128),0xce8c44,.37,.004,0);ring.rotation.x=Math.PI/2
}
const contact=document.createElement('canvas');contact.width=contact.height=128;
const ctx=contact.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);
grad.addColorStop(0,'rgba(76,34,11,0.9)');grad.addColorStop(.52,'rgba(76,34,11,0.36)');grad.addColorStop(1,'rgba(76,34,11,0)');
ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
function shadow(x,z,w,h,opacity,y=.012){
 const m=new T.MeshBasicMaterial({map:new T.CanvasTexture(contact),transparent:true,opacity,depthWrite:false});
 const plane=new T.Mesh(new T.PlaneGeometry(w,h),m);scene.add(plane);
 plane.rotation.x=-Math.PI/2;plane.position.set(x,y,z);return plane
}
const under=shadow(0,.05,3,2.04,.46),duckShadow=shadow(2.12,.54,1.45,1.04,.57);
const feet=[shadow(.42,.06,1.21,1.5,.75),shadow(-.42,.06,1.21,1.5,.75)];
shadow(.46,.19,7.68,6.4,.43,-.42);
// Floating buttercup dust, generated once so the composition is repeatable.
const dust=new T.Group();scene.add(dust);
for(let i=0;i<51;i++){
 const a=i*2.4,r=2.37+i*.076;
 const o=new T.Mesh(new T.OctahedronGeometry(.019+.023*(i%4)),new T.MeshBasicMaterial({color:i%3===0?0xffbc47:0xffffec}));
 o.position.set(.35+Math.cos(a)*r,3.36+Math.sin(a)*r,-2-i%4);o.scale.set(.71,1.36,.71);dust.add(o)
}
const offsets={};
for(const [label,name,axis,range] of [
 ['Nod','Head','x',19],['Turn','Head','y',40],['Tilt','Head','z',17],
 ['Left paw','ArmL','z',38],['Right paw','ArmR','z',38],
 ['Left leaf','LeafL','z',30],['Right leaf','LeafR','z',30],
 ['Duck tilt','Peep','z',24]
]){
 const l=document.createElement('label'),input=document.createElement('input');
 Object.assign(input,{type:'range',min:-range,max:range,step:.5,value:0});
 l.append(label,input);$('panel').append(l);offsets[label]={input,name,axis}
}
$('reset').onclick=()=>Object.values(offsets).forEach(({input})=>input.value=0);
$('pose').onclick=()=>{$('panel').hidden=!$('panel').hidden;$('pose').classList.toggle('on',!$('panel').hidden)};
$('save').onclick=()=>{
 const link=document.createElement('a');link.download='Pip-and-Peep.png';link.href=canvas.toDataURL();link.click()
};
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
  if(m.name.includes('Apricot'))ao*=1-.28*gaussian(y-2.14,.36);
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
const loader=new GLTFLoader();
const bytes=Uint8Array.from(atob('MODEL_BYTES'),x=>x.charCodeAt(0));
loader.parse(bytes.buffer,'',({scene:model,animations})=>{
 const joints={};
 model.traverse(o=>{if(o.isMesh)surface(o);if(o.isBone)joints[o.name]=o});
 scene.add(model);const skeleton=new T.SkeletonHelper(model);scene.add(skeleton);
 skeleton.visible=false;skeleton.renderOrder=10;skeleton.material.depthTest=false;
 $('bones').onclick=()=>{$('bones').classList.toggle('on');skeleton.visible=!skeleton.visible};
 const mixer=new T.AnimationMixer(model),buttons=[...document.querySelectorAll('nav button')];
 let clip,action,t=0,playing=true,last=performance.now();
 function select(i){
  mixer.stopAllAction();clip=animations[i];t=i?0:1;action=mixer.clipAction(clip);action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();action.paused=true;
  buttons.forEach((b,j)=>b.classList.toggle('active',i===j))
 }
 buttons.forEach((b,i)=>b.onclick=()=>select(i));select(0);
 function play(v){
  playing=v;$('play').querySelector('svg').innerHTML=v?'<path d="M8 5v14m8-14v14" stroke-width="4"/>':'<path d="M6 4v16l13-8Z" fill="currentColor"/>'
 }
 $('play').onclick=()=>play(!playing);
 $('time').oninput=e=>{play(false);t=Number(e.target.value)*clip.duration};
 document.addEventListener('keydown',e=>{if(e.code==='Space'&&document.activeElement===document.body){e.preventDefault();play(!playing)}});
 const vec=new T.Vector3(),base={};
 function tick(now){
  const delta=Math.min(.1,(now-last)/1000);last=now;
  if(playing)t=(t+delta*Number($('rate').value))%clip.duration;
  for(const [name,q] of Object.entries(base))joints[name].quaternion.copy(q);
  action.time=t;mixer.update(0);
  for(const {name} of Object.values(offsets))base[name]=joints[name].quaternion.clone();
  for(const {name,axis,input} of Object.values(offsets))joints[name].rotation[axis]+=T.MathUtils.degToRad(+input.value);
  for(const [i,n] of ['FootL','FootR'].entries()){
   joints[n].getWorldPosition(vec);feet[i].position.x=vec.x;feet[i].position.z=vec.z+.07;
   feet[i].material.opacity=.8*Math.max(0,1-(vec.y-.29)*4)
  }
  under.material.opacity=.46-.31*joints.Pivot.position.y;
  duckShadow.material.opacity=.57-.72*joints.Duck.position.y;
  dust.rotation.y=.048*Math.sin(t*.92);
  $('time').value=t/clip.duration;$('count').value=t.toFixed(2)+' s';
  controls.update();renderer.render(scene,camera);$('status').hidden=true;requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
},error=>{console.error(error);fail()});
