import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const geom=new Map(), mats=new Map();
export const C={navy:0x233359,walnut:0x975031,gold:0xffb52c,ivory:0xffefc6,red:0xef4947,teal:0x2ab599,coral:0xff8461,lav:0x9b7bd5,mint:0x93e2ce,sky:0x72cde9};
const {navy,walnut,gold,ivory,red,teal,coral,lav,mint,sky}=C,PI=Math.PI;
function geo(key,f){if(!geom.has(key))geom.set(key,f());return geom.get(key)}
export function mat(c){
 if(c.isMaterial)return c;
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.65}));
 return mats.get(c)
}
export function group(g,x=0,y=0,z=0){const a=new T.Group();a.position.set(x,y,z);g?.add(a);return a}
export function put(g,shape,c,x=0,y=0,z=0){
 const o=new T.Mesh(shape,mat(c));g.add(o);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o
}
export function box(g,c,x,y,z,w,h,d,r=.04){
 r=Math.min(w/2,h/2,d/2,r);
 return put(g,geo([w,h,d,r].join(),()=>r?new RoundedBoxGeometry(w,h,d,3,r):new T.BoxGeometry(w,h,d)),c,x,y,z)
}
export function ball(g,c,x,y,z,w,h=w,d=w){
 const o=put(g,geo('b',()=>new T.SphereGeometry(1,24,16)),c,x,y,z);o.scale.set(w,h,d);return o
}
export function cyl(g,c,x,y,z,r,h,b=r,n=40){
 return put(g,geo('c'+[r,h,b,n],()=>new T.CylinderGeometry(r,b,h,n)),c,x,y,z)
}
export function ring(g,c,x,y,z,r,t){
 return put(g,geo('r'+[r,t],()=>new T.TorusGeometry(r,t,9,48)),c,x,y,z)
}
export function rod(g,c,a,b,r){
 const v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v),p=v.addScaledVector(d,.5);
 const o=cyl(g,c,...p.toArray(),r,d.length(),r,12);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o
}
export function line(g,c,pts,r){
 const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
 return put(g,new T.TubeGeometry(curve,Math.max(20,pts.length*3),r,8,false),c)
}
export function star(g,c,x,y,z,r,depth=.055){
 const shape=new T.Shape();
 for(let i=0;i<10;i++){
  const a=i*PI/5, k=i%2?r*.56:r;
  shape[i?'lineTo':'moveTo'](k*Math.sin(a),k*Math.cos(a))
 }
 shape.closePath();
 return put(g,geo('st'+[r,depth],()=>new T.ExtrudeGeometry(shape,{depth,bevelSegments:4,bevelSize:.093*r,bevelThickness:.11*r})),c,x,y,z)
}
export function lathe(g,c,pts,x,y,z){
 return put(g,new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),44),c,x,y,z)
}
// Bake static parts under each moving pivot into a single coloured mesh.
const baked=new T.MeshStandardMaterial({vertexColors:true,roughness:.64});
export function bake(root){
 root.updateWorldMatrix(true,true);
 const inv=root.matrixWorld.clone().invert(),parts=[],used=[];
 root.traverse(o=>{
  if(!o.isMesh||o.material===baked||o.material.isMeshBasicMaterial||o.material.map||o.material.transparent||o.material.emissive.getHex()!==0)return;
  for(let a=o;a!==root;a=a.parent)if(a.userData.live)return;
  const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
  g.applyMatrix4(inv.clone().multiply(o.matrixWorld));
  g.deleteAttribute('uv');
  const cols=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<cols.length;i+=3)o.material.color.toArray(cols,i);
  g.setAttribute('color',new T.BufferAttribute(cols,3));parts.push(g);used.push(o)
 });
 if(parts.length){const m=mergeGeometries(parts,false);if(m){used.forEach(o=>o.removeFromParent());put(root,m,baked)}}
 return root
}
function feet(g,w,h,d,r=.062){
 for(let a of [-1,1])for(let b of [-1,1]){
  const o=cyl(g,walnut,a*w,h/2,b*d,r*1.35,h,r);o.rotation.z=.14*a;o.rotation.x=-b*.14;
  cyl(g,gold,a*(w+.07*h),.039,b*(d+.07*h),r*1.04,.074)
 }
}
function dial(g,c,x,y,z,r){
 cyl(g,walnut,x,y,z,r+.016,.05).rotation.x=PI/2;
 cyl(g,c,x,y,z+.04,r,.067).rotation.x=PI/2;
 box(g,ivory,x,y,z+.08,.024,r*1.3,.014,.006).rotation.z=-.66
}
function happy(g,x,y,z,r){
 for(let s of [-1,1]){
  ball(g,navy,x+s*r*.275,y,z,r*.065,r*.093,r*.04);
  ball(g,coral,x+s*r*.41,y-.14*r,z,r*.075,r*.04,.008)
 }
 line(g,navy,[[x-.1*r,y-.07*r,z],[x,y-.128*r,z],[x+.1*r,y-.07*r,z]],r*.021)
}
function tv(g){
 feet(g,.68,.28,.284,.081);
 box(g,0xb73427,0,.837,0,1.99,1.31,.94,.18);
 box(g,red,0,.87,.032,2,1.31,.95,.165);
 box(g,0xffac59,-.193,.868,.5,1.484,1.112,.126,.06);
 box(g,0x542a36,-.193,.868,.56,1.401,1.026,.095,.044);
 box(g,0x17465f,-.193,.868,.611,1.32,.94,.083,.041);
 box(g,0x2a667f,-.193,.886,.645,1.247,.842,.029,.016);
 const badge=group(g,-.195,.9,.688);badge.userData.live=true;badge.name='screen';
 star(badge,gold,0,0,0,.363,.035);happy(badge,0,.002,.083,.46);bake(badge);
 for(const [x,y,r] of [[-.66,1.055,.046],[.27,1.175,.031],[.212,.644,.043],[-.565,.605,.024]])
  star(g,ivory,x,y,.666,r,.01);
 for(const h of [1.207,.89])dial(g,gold,.75,h,.512,.117);
 for(let i=0;i<4;i++)box(g,0x7d3031,.75,.66-i*.069,.515,.237,.03,.021,.01);
 ball(g,navy,0,1.527,0,.23,.118,.123);
 for(const s of [-1,1]){rod(g,walnut,[0,1.55,0],[.44*s,1.96,0],.024);ball(g,gold,.44*s,1.96,0,.057)}
}
function radio(g){
 feet(g,.69,.14,.235);
 line(g,walnut,[[-.56,1.28,0],[-.56,1.62,0],[0,1.67,0],[.56,1.62,0],[.56,1.28,0]],.064);
 box(g,teal,0,.735,0,1.97,1.269,.774,.17);
 box(g,mint,0,.725,.383,1.825,1.097,.094,.047);
 cyl(g,navy,-.348,.73,.445,.471,.055).rotation.x=PI/2;
 ring(g,ivory,-.348,.73,.484,.445,.04);
 for(let i=-5;i<=5;i++)box(g,teal,-.348,.731+i*.072,.491,Math.sqrt(.41**2-(i*.072)**2)*2,.024,.021);
 box(g,ivory,.494,1.037,.459,.62,.261,.075);
 box(g,navy,.494,1.037,.507,.53,.172,.028);
 for(let i=-5;i<=5;i++)box(g,gold,.495+i*.042,1.059,.525,.009,.05+(i%2===0?.025:0),.011);
 box(g,red,.41,1.026,.542,.021,.135,.014);
 for(let i of [.322,.657])dial(g,coral,i,.652,.47,.136);
 for(let i=0;i<4;i++)box(g,i?ivory:red,.309+i*.125,1.38,.096,.098,.1,.132,.02)
}
function seat(g,sofa=false){
 const w=sofa?2.7:1.55, c=sofa?lav:0xf99830, c2=sofa?0xc0a1f2:0xffbf50;
 feet(g,w*.416,.29,.45,.08);
 box(g,c,0,.525,0,w,.54,1.25,.182);
 box(g,c,0,1.08,-.469,w,1.49,.532,.209).rotation.x=-.097;
 for(let a of [-1,1]){
  box(g,c,a*(w/2-.121),.804,.041,.396,.85,1.31,.193);
  box(g,c2,a*(w/2-.119),1.103,.04,.377,.298,1.254,.149);
  if(sofa){
   box(g,c2,a*.51,.826,.151,1,.32,1.037,.144);
   box(g,c2,a*.51,1.356,-.251,1.009,.862,.394,.156).rotation.x=-.16;
   box(g,a===1?gold:coral,a*.734,1.21,.117,.516,.521,.279,.12).rotation.z=a*-.315
  }else{
   ball(g,0xd97521,.204*a,1.377,-.12,.054,.054,.042)
  }
 }
 if(!sofa){
  box(g,c2,0,.794,.151,1.083,.311,1.023,.13);
  box(g,c2,0,1.357,-.243,1.054,.86,.302,.138).rotation.x=-.137
 }
}
function desk(g){
 feet(g,.797,1.17,.374,.079);
 box(g,walnut,0,1.212,0,2.214,.185,1.161,.076);
 box(g,0xf5ab55,0,1.282,0,2.23,.126,1.18,.06);
 for(let i of [-1,1]){
  box(g,teal,.477*i,.975,0,.91,.307,.973,.036);
  ball(g,gold,.477*i,.985,.525,.063,.061,.05)
 }
 cyl(g,lav,.684,1.527,-.24,.14,.372,.119);
 for(let i=-1;i<=1;i++){
  const a=group(g,.684+i*.08,1.736,-.24);a.rotation.z=-i*.164;
  cyl(a,[gold,red,sky][i+1],0,0,0,.029,.399+i*.124);
  cyl(a,ivory,0,.241+i*.062,0,0,.103,.029)
 }
 box(g,red,-.491,1.387,.088,.729,.073,.485,.024).rotation.y=.19;
 box(g,ivory,-.491,1.43,.088,.68,.022,.459).rotation.y=.19
}
function plane(g){
 ball(g,coral,0,.669,0,.386,.362,1.137);
 ball(g,sky,0,.975,.174,.259,.215,.409);
 box(g,red,0,.626,.168,2.706,.122,.56,.061);
 box(g,red,0,.683,-.922,1.117,.106,.363);
 ball(g,red,0,.857,-.948,.076,.409,.241);
 for(let s of [-1,1]){
  box(g,ivory,1.068*s,.631,.168,.13,.123,.574);
  rod(g,navy,[s*.234,.519,.23],[s*.386,.17,.265],.034);
  cyl(g,navy,.387*s,.142,.267,.143,.092).rotation.z=PI/2;
  cyl(g,ivory,.398*s,.142,.267,.063,.09).rotation.z=PI/2;
  star(g,gold,s*.383,.685,.084,.093,.027).rotation.y=s*PI/2
 }
 cyl(g,ivory,0,.68,.899,.256,.139).rotation.x=PI/2;
 const p=group(g,0,.68,1.095);p.name='prop';p.userData.live=true;
 for(let s of [-1,1])ball(p,navy,0,s*.276,0,.08,.314,.048);
 ball(p,gold,0,0,.024,.122);bake(p)
}
function umbrella(g){
 line(g,walnut,[[0,1.78,0],[0,.49,0],[0,.179,0],[-.086,.072,0],[-.213,.072,0],[-.283,.174,0],[-.283,.252,0]],.047);
 ball(g,gold,0,1.939,0,.064,.125,.064);
 for(let i=0;i<10;i++){
  const c=[0xff5655,ivory,gold,teal,lav][i%5];
  const fn=(u,t)=>{
   const a=(i+u)*PI*.2,d=t*1.31,r=Math.sin(d)*1.03;
   return [Math.sin(a)*r,1.205+.71*Math.cos(d)-.134*Math.sin(u*PI)*t**4,Math.cos(a)*r]
  };
  const pts=[],idx=[];
  for(let j=0;j<=12;j++)for(let k=0;k<=9;k++){
   let l=pts.length/3;pts.push(...fn(k/9,j/12));if(j&&k)idx.push(l-11,l-1,l,l-11,l,l-10)
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(idx);geo.computeVertexNormals();
  put(g,geo,c);
  line(g,ivory,Array.from({length:11},(_,j)=>fn(j*.1,1)),.013);
  ball(g,gold,...fn(0,1),.033)
 }
}
function egg(g){
 const pts=[];for(let i=0;i<=36;i++){
  const a=i*PI/36;pts.push([.564*Math.sin(a)*(1+.184*Math.cos(a)),.816-.816*Math.cos(a)])
 }
 lathe(g,0xffde9d,pts,0,0,0);
 for(let i=0;i<10;i++){
  const a=i*2.39,y=.24+1.05*(i%4)/3,r=.566*Math.sin(Math.acos(1-y/.816))*(1+.184*(1-y/.816));
  ball(g,0xd99966,r*Math.sin(a),y,r*Math.cos(a),.018,.027,.02)
 }
}
function musical(g){
 feet(g,.631,.191,.412,.069);
 box(g,0xb24767,0,.443,0,1.602,.564,1.134,.124);
 box(g,0xf57792,0,.511,0,1.619,.337,1.139,.083);
 for(let h of [.266,.715])box(g,gold,0,h,0,1.643,.073,1.152,.036);
 box(g,0xfed7b0,0,.759,0,1.501,.063,1.026);
 star(g,ivory,0,.487,.591,.154,.038);
 const lid=group(g,0,.75,-.511);lid.rotation.x=-1.876;
 box(lid,coral,0,0,.518,1.635,.19,1.105,.09);
 box(lid,0xffeecc,0,-.093,.518,1.487,.077,.962);
 box(lid,sky,0,-.146,.52,1.305,.047,.769,.023);
 const dancer=group(g,0,.781,.045);dancer.name='dancer';dancer.userData.live=true;
 cyl(dancer,lav,0,.054,0,.412,.107);
 cyl(dancer,gold,0,.312,0,.035,.467);
 ball(dancer,ivory,0,.681,0,.25,.23,.214);
 for(const s of [-1,1]){
  ball(dancer,ivory,s*.11,.885,0,.087,.213,.069).rotation.z=-s*.136;
  ball(dancer,0xff9a9d,s*.11,.927,.048,.045,.12,.02);
  ball(dancer,navy,s*.079,.692,.209,.022);
 }
 ball(dancer,0xe97687,0,.622,.21,.03,.021,.018);
 cyl(dancer,lav,0,.397,0,.116,.218,.268);bake(dancer);
 rod(g,gold,[.787,.443,0],[1,.443,0],.04);ring(g,gold,1,.443,0,.128,.03).rotation.y=PI/2
}
function tea(g){
 cyl(g,0x367988,0,.047,0,1.122,.087,1.057).scale.z=.716;
 ring(g,gold,0,.093,0,1.094,.019).rotateX(PI/2).scale.y=.715;
 const pot=group(g,-.053,.091,-.147);
 ball(pot,mint,0,.472,0,.468,.453,.453);
 cyl(pot,teal,0,.103,0,.321,.135,.302);
 cyl(pot,gold,0,.815,0,.317,.062,.322);
 ball(pot,teal,0,.867,0,.34,.138,.34);
 ball(pot,gold,0,1.057,0,.097);
 ring(pot,teal,.46,.535,0,.271,.068).scale.x=.892;
 line(pot,mint,[[-.311,.36,0],[-.554,.45,0],[-.683,.728,0],[-.786,.798,0]],.092);
 cyl(pot,gold,-.785,.807,0,.119,.047).rotation.z=.923;
 star(pot,ivory,0,.493,.45,.123,.019);
 for(let s of [-1,1]){
  const mug=group(g,s*.569,.089,.349);
  cyl(mug,ivory,0,.039,0,.274,.062,.209);
  cyl(mug,ivory,0,.215,0,.2,.293,.123);
  ring(mug,teal,.193*s,.234,0,.079,.03);
  cyl(mug,walnut,0,.362,0,.181,.009);
  ring(mug,gold,0,.366,0,.194,.013).rotation.x=PI/2;
  ball(mug,teal,0,.223,.166,.045)
 }
}
const toys=[tv,radio,seat,desk,plane,umbrella,egg,g=>seat(g,true),musical,tea];
export function toy(i){
 const g=group();toys[i](g);bake(g);
 const size=new T.Box3().setFromObject(g).getSize(new T.Vector3());
 g.scale.setScalar(Math.min(2.12/size.x,2.19/size.y,2.03/size.z)*(i===6?.84:1));
 g.rotation.y=i===4?-.965:i===8?-.2:-.163;
 return g
}
