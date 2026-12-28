// The looks of the petals, the wall and the glass.
const vShader=`
 attribute float kind;
 varying vec3 nrm,pos,rgb;
 varying vec2 coord;
 varying float plant;
 uniform mat4 shadowMatrix;
 varying vec4 lightSpace;
 void main(){
   vec4 model=modelMatrix*vec4(position,1.);
   pos=model.xyz;nrm=normalize(mat3(modelMatrix)*normal);
   coord=uv;plant=kind;rgb=color;
   lightSpace=shadowMatrix*model;
   gl_Position=projectionMatrix*viewMatrix*model;
 }`;
const fShader=`
 varying vec3 nrm,pos,rgb;
 varying vec2 coord;
 varying float plant;
 varying vec4 lightSpace;
 uniform sampler2D depthTex;
 uniform vec3 sunlight;
 uniform sampler2D nearTex;      // how far the flowers are from the eye, seen by the same camera
 uniform vec2 pixel,reach;        // one pixel; the size of the search on the screen
 uniform vec3 tone;               // exposure, contrast, how strong the soft shadows between the petals are
 float nook(){
  vec2 at=gl_FragCoord.xy*pixel;
  float here=gl_FragCoord.z,sum=0.,turn=6.2832*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
  for(int i=0;i<16;i++){
   float k=(float(i)+.5)/16.,a=float(i)*2.39996+turn;
   float gap=(here-texture2D(nearTex,at+vec2(cos(a),sin(a))*reach*sqrt(k)).r)*89.95;
   sum+=smoothstep(.015,.16,gap)*(1.-smoothstep(.45,1.3,gap));
  }
  return sum/16.;
 }
 float shade(){
  vec3 sc=lightSpace.xyz/lightSpace.w*.5+.5;
  float total=0.;
  float bias=.00083;
  for(int x=-1;x<=1;x++){
   for(int y=-1;y<=1;y++){
    vec2 samplePt=sc.xy+vec2(float(x),float(y))*.00105;
    total+=smoothstep(-.0014,.0014,sc.z-texture2D(depthTex,samplePt).r-bias);
   }
  }
  return total/9.;
 }
 void main(){
  vec3 n=normalize(nrm);if(!gl_FrontFacing)n*=-1.;
  vec3 v=normalize(cameraPosition-pos);
  vec3 l=normalize(sunlight);
  float nd=dot(n,l);
  float sh=shade();
  float face=clamp(dot(n,v),0.,1.);
  float rim=pow(1.-face,3.);
  vec3 col=rgb;
  float flesh=1.-step(.25,abs(plant-1.));
  float leaf=1.-step(.25,abs(plant-2.));
  float t=coord.x,x=coord.y*2.-1.;
  float streak=sin(x*42.+t*1.1)*.52+cos(x*79.-t*3.)*.28+sin(x*187.+4.*t)*.2;
  float fiber=sin(x*128.+t*.4)*sin(x*27.-t*.7);
  float midvein=exp(-abs(x)*63.);
  float vein=pow(.5+.5*cos((t-.155*abs(x)-.038*x*x)*50.),20.);
  float smallVein=pow(.5+.5*cos((t-.122*abs(x)+.0045*cos(x*18.))*150.),6.);
  float edge=smoothstep(.86,1.,t);
  float blush=flesh*smoothstep(.055,.18,col.b)*smoothstep(.078,.39,col.r-col.g+.08);
  float yellow=flesh*(1.-smoothstep(.02,.18,col.b))*smoothstep(.13,.41,col.g);
  float red=flesh*(1.-smoothstep(.13,.27,col.g))*smoothstep(.14,.41,col.r-col.g);
  col*=1.+flesh*(streak*.028+fiber*.013)*smoothstep(.06,.68,t)+leaf*(midvein*.12+vein*.126+smallVein*.057+streak*.018);
  col.g*=1.-yellow*.115*(1.-t);
  float light=clamp(.65+.26*nd+.19*n.y,.31,1.);
  float nl=max(0.,nd);
  float scatter=flesh*.155*max(-nd,0.)+leaf*.085*max(-nd,0.);
  vec3 radiance=col*(vec3(.57,.557,.564)+.246*light+vec3(.445,.39,.311)*nl*(1.-sh*.9)+scatter);
  float warm=flesh*smoothstep(.15,.55,col.r-col.g);
  radiance+=vec3(.099,.022,.006)*warm+vec3(.119,.019,.018)*blush;
  radiance+=vec3(.066,.011,.016)*flesh*sh+.021*leaf;
  radiance*=1.-sh*(.16-flesh*.04);
  radiance+=blush*vec3(.103,.023,.039)*(1.-sh*.42);
  radiance+=vec3(.045,.018,.006)*yellow;
  radiance*=1.-red*sh*.11;
  radiance+=flesh*edge*edge*(vec3(.048,.038,.023)+blush*vec3(.027,.043,.033));
  vec3 h=normalize(l+v);
  float spec=pow(max(0.,dot(n,h)),26.)*.108*(1.-sh);
  radiance+=vec3(1.,.992,.9)*(spec*(.66+.48*leaf)+rim*.048*(1.-sh*.7));
  radiance+=flesh*pow(max(0.,dot(v,-l)),3.)*.15*col;
  radiance+=vec3(.017,.015,.001)*leaf*max(0.,-nd);
  radiance*=1.-.085*leaf*abs(x);
  // A soft glow through the thin, backlit edge of the petals.
  radiance+=vec3(.062,.035,.01)*flesh*rim*max(0.,-nd);
  float satin=1.-step(.25,abs(plant-4.));
  radiance+=satin*(.196+pow(max(0.,dot(n,h)),12.)*.061)*col;
  radiance+=satin*(vec3(.076,.056,.042)-.05*sh);
  float ribbon=1.-step(.25,abs(plant-6.));
  float anisotropy=pow(1.-abs(dot(n,h)-.36),4.);
  radiance+=ribbon*(.122*col+vec3(.102,.079,.045)*anisotropy+vec3(.067,.042,.026)*rim);
  radiance*=1.-ribbon*pow(.5+.5*cos(x*271.),4.)*.044;
  float deep=nook()*tone.z;
  radiance*=mix(vec3(1.),vec3(.50,.27,.30),min(1.,deep));
  radiance*=tone.x;
  radiance=mix(radiance,radiance*radiance*(3.-2.*min(radiance,vec3(1.))),tone.y);
  radiance=mix(vec3(dot(radiance,vec3(.3,.59,.11))),radiance,1.02);
  gl_FragColor=vec4(radiance,1.);
 }`;
const quadVS=`varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const wallFS=`
uniform sampler2D tex;uniform float aspect;uniform vec2 foot;uniform vec2 unit;uniform vec4 paint;      // paint: the colour of the background in the photograph, and how much of the sunlight stays
varying vec2 coord;
void main(){
 vec2 uv=coord;
 if(aspect>1.)uv.y=(uv.y-.245)/aspect+.245;else uv.x=(uv.x-.5)*aspect+.5;
 vec3 bg=texture2D(tex,uv).rgb;
 if(paint.a>0.)bg=paint.rgb*(1.+(dot(bg,vec3(.3,.59,.11))/.72-1.)*paint.a);
 vec2 p=(coord-foot)*unit;
 float s1=dot(p/vec2(.71,.079),p/vec2(.71,.079));
 vec2 q=p-vec2(.52,.086);q.y-=q.x*.065;
 float s2=dot(q/vec2(1.05,.175),q/vec2(1.05,.175));
 bg*=1.-.49*exp(-s1*1.64)-.225*exp(-s2*1.32);
 vec2 d=(p-vec2(.54,.048))/vec2(.65,.097);
 float caustic=exp(-pow((length(d)-.81)*5.,2.));
 bg+=vec3(.17,.14,.08)*caustic;
 gl_FragColor=vec4(bg,1.);
}`;
const glassVS=`
 varying vec3 np,world;
 varying float ht;
 void main(){
 vec4 model=modelMatrix*vec4(position,1.);
 np=normalize(mat3(modelMatrix)*normal);
 ht=position.y;world=model.xyz;
 gl_Position=projectionMatrix*viewMatrix*model;}`;
const glassFS=`
 varying vec3 np,world;varying float ht;
 uniform sampler2D back;
 uniform vec2 screen,shift;
 uniform vec3 up;
 float pow2(float x){return x*x;}
 void main(){
  vec3 n=normalize(np);
  vec3 v=normalize(cameraPosition-world);
  if(dot(n,v)<0.)n=-n;
  float edge=pow(1.-clamp(dot(v,n),0.,1.),1.92);
  vec3 r=reflect(-v,n);
  float wet=1.-smoothstep(.629,.638,ht);
  vec2 p=gl_FragCoord.xy/screen;
  vec2 q=p-(n.xy*.09+vec2(n.x,n.y*.3)*wet*.28)*shift;
  vec3 orig=texture2D(back,p).rgb,col=texture2D(back,q).rgb;
  col=mix(col,orig,.12);
  float stripes=(.65+.35*sin(11.*n.x+8.*n.y));
  col*=vec3(.998,.997,.986)-vec3(.086,.048,.045)*wet;
  float frame=smoothstep(.03,.095,ht);
  col*=.82+.18*frame;
  col=mix(col,vec3(.23,.177,.105),edge*.56);
  vec3 env=vec3(.8,.755,.66)+.22*r.y;
  float window=(1.-smoothstep(.197,.28,abs(r.x+.51)))*smoothstep(-.21,.06,r.y);
  window*=.68+.32*smoothstep(.015,.05,abs(r.y-.3));
  window*=.71+.29*smoothstep(.03,.065,abs(r.x+.61));
  env=mix(env,vec3(1.,.992,.965),window);
  col=mix(col,env,.041+edge*.34+.24*window);
  float shine=pow(max(0.,dot(r,normalize(vec3(-.72,.46,.508)))),34.);
  float shine2=pow(max(0.,dot(r,normalize(vec3(.82,.46,.34)))),85.);
  col+=.244*window*vec3(.88,.9,.93)*stripes+.52*shine+.42*shine2;
  col+=.19*pow(max(0.,r.y),6.)+.22*edge*edge;
  col*=1.-.29*exp(-pow2((ht-.63)*92.));
  col+=.36*exp(-pow2((ht-.645)*147.));
  col+=.2*exp(-pow2((ht-.07)*56.));
  gl_FragColor=vec4(col,1.);
 }`;
