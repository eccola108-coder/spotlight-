/* post.js — from the HDR scene to the finished picture.
   scene (half float, MSAA) → screen-space contact occlusion → bloom chain → optional soft depth of field → ONE composite pass:
   occlusion, bloom + halation, vignette, portal/fade between two places, tone curve (grade.js), grain, dither.
   Alpha of the scene target is the "live" mask: 1 = characters/props (receive full occlusion), 0 = baked set (only darkened by live things). */
import * as T from 'three';
import { makeLUT, LUT_SIZE, LUT_LO, LUT_HI } from './grade.js';

const VERT = `in vec3 position; out vec2 vUv; void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy,0.,1.); }`;
const HEAD = `precision highp float; precision highp int; in vec2 vUv; out vec4 o; const float PI=3.14159265359; float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.boundingSphere = new T.Sphere(new T.Vector3(), 1e9);
const flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);

export class Pass {
  constructor(frag, uniforms = {}, { blending = T.NoBlending, defines = {} } = {}) {
    this.u = {}; for (const k in uniforms) this.u[k] = { value: uniforms[k] };
    this.material = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: 'precision highp float;' + VERT, fragmentShader: HEAD + frag, uniforms: this.u, defines, depthTest: false, depthWrite: false, blending });
    this.mesh = new T.Mesh(tri, this.material); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false;
  }
  render(renderer, target) { const a = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(target); renderer.render(this.mesh, flatCam); renderer.autoClear = a; }
  dispose() { this.material.dispose(); }
}
const rt = (w, h, o = {}) => new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false, ...o });

const DEPTH = `uniform highp sampler2D tDepth; uniform vec4 uProj; uniform vec2 uNF; float viewZ(vec2 uv){ float d=texture(tDepth,uv).r; return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)); } vec3 viewPos(vec2 uv,float z){ return vec3((uv*2.-1.+uProj.zw)*uProj.xy*z,-z); }`;

const AO = `${DEPTH} uniform sampler2D tScene; uniform vec2 uPx; uniform float uRadius, uScale;
void main(){ float z=viewZ(vUv); if(z>14.){ o=vec4(1.,z,0.,1.); return; } vec3 p=viewPos(vUv,z);
  vec2 e=uPx; float zr=viewZ(vUv+vec2(e.x,0)),zl=viewZ(vUv-vec2(e.x,0)),zu=viewZ(vUv+vec2(0,e.y)),zd=viewZ(vUv-vec2(0,e.y));
  vec3 dx=abs(zr-z)<abs(zl-z)?viewPos(vUv+vec2(e.x,0),zr)-p:p-viewPos(vUv-vec2(e.x,0),zl), dy=abs(zu-z)<abs(zd-z)?viewPos(vUv+vec2(0,e.y),zu)-p:p-viewPos(vUv-vec2(0,e.y),zd);
  vec3 n=normalize(cross(dx,dy)); float live=texture(tScene,vUv).a, a0=ign(gl_FragCoord.xy)*6.2832, r=uRadius*uScale/z, s=0., r2=uRadius*uRadius; r=min(r,90.);
  for(int i=0;i<TAPS;i++){ float t=(float(i)+.5)/float(TAPS), a=a0+float(i)*2.39996; vec2 uv=vUv+vec2(cos(a),sin(a))*(t*r+1.)*uPx; float zi=viewZ(uv); vec3 v=viewPos(uv,zi)-p; float vv=dot(v,v), vn=dot(v,n)-.0035*z*.4; float f=max(r2-vv,0.); float k=mix(texture(tScene,uv).a,1.,live); s+=k*f*f*f*max(vn/(vv+1e-4),0.); }
  float ao=max(0.,1.-s*uStrength()/(r2*r2*r2)*5./float(TAPS)*uRadius*1.0); o=vec4(ao,z,live,1.); }`;
const AOBLUR = `uniform sampler2D tAO; uniform vec2 uDir; void main(){ vec4 c=texture(tAO,vUv); float s=c.r*.2, w=.2; for(int i=1;i<=3;i++){ float g=exp(-float(i*i)*.18)*.2; for(int k=-1;k<=1;k+=2){ vec4 t=texture(tAO,vUv+uDir*float(i*k)); float q=g*max(0.,1.-abs(t.g-c.g)*18./max(1.,c.g*.6)); s+=t.r*q; w+=q; } } o=vec4(s/w,c.gba); }`;

const BRIGHT = `uniform sampler2D tScene; uniform vec2 uPx; uniform float uThreshold,uExposure; vec3 s(vec2 d){ return min(texture(tScene,vUv+d*uPx).rgb*uExposure,vec3(60.)); } float kw(vec3 c){return 1./(1.+lum(c));}
void main(){ vec3 a=s(vec2(-1,-1)),b=s(vec2(1,-1)),c=s(vec2(-1,1)),d=s(vec2(1,1)),e=s(vec2(0)); float wa=kw(a),wb=kw(b),wc=kw(c),wd=kw(d),we=kw(e)*2.; vec3 h=(a*wa+b*wb+c*wc+d*wd+e*we)/(wa+wb+wc+wd+we); float l=max(h.r,max(h.g,h.b)), k=uThreshold*.6, q=clamp(l-uThreshold+k,0.,2.*k); q=q*q/(4.*k+1e-4); o=vec4(h*max(q,l-uThreshold)/max(l,1e-4)+h*.012,1.); }`;
const DOWN = `uniform sampler2D tSrc; uniform vec2 uPx; vec3 s(vec2 d){return texture(tSrc,vUv+d*uPx).rgb;}
void main(){ o=vec4(s(vec2(0))*.125+(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125+(s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2))+s(vec2(0,2)))*.0625+(s(vec2(-2,-2))+s(vec2(2,-2))+s(vec2(-2,2))+s(vec2(2,2)))*.03125,1.); }`;
const UP = `uniform sampler2D tSrc,tAdd; uniform vec2 uPx; uniform float uW; vec3 s(vec2 d){return texture(tSrc,vUv+d*uPx).rgb;}
void main(){ vec3 b=s(vec2(0))*4.+(s(vec2(-1,0))+s(vec2(1,0))+s(vec2(0,-1))+s(vec2(0,1)))*2.+s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)); o=vec4(texture(tAdd,vUv).rgb+b/16.*uW,1.); }`;

const COC = `${DEPTH} uniform vec4 uFocus; /* z, sharp range, falloff, max px */ float coc(float z){ float f=(z-uFocus.x); float a=max(abs(f)-uFocus.y,0.)/uFocus.z; return sign(f)*min(a/(1.+a)*1.35,1.)*uFocus.w; }`;
const DOFPRE = `${COC} uniform sampler2D tScene; uniform vec2 uPx; void main(){ vec3 c=vec3(0.); float w=0.,m=0.; for(int i=0;i<4;i++){ vec2 d=vec2(float(i&1)-.5,float(i>>1)-.5)*uPx; vec3 t=min(texture(tScene,vUv+d).rgb,vec3(40.)); float k=1./(1.+lum(t)*.35); c+=t*k; w+=k; float q=coc(viewZ(vUv+d)); m+=q*.25; } o=vec4(c/w,m); }`;
const DOFGATHER = `uniform sampler2D tPre; uniform vec2 uPx; uniform float uMax; void main(){ vec4 c=texture(tPre,vUv); vec3 s=c.rgb; float w=1.; float a0=ign(gl_FragCoord.xy)*.9;
  for(int i=1;i<TAPS;i++){ float t=sqrt(float(i)/float(TAPS)), a=a0+float(i)*2.39996323, d=t*uMax; vec4 q=texture(tPre,vUv+vec2(cos(a),sin(a))*d*uPx); float r=q.a<c.a-.05?abs(q.a):min(abs(q.a),abs(c.a)); float k=smoothstep(d-1.,d+.6,r)*(.75+.5*t); s+=q.rgb*k; w+=k; } o=vec4(s/w,c.a); }`;
const DOFFILL = `uniform sampler2D tPre; uniform vec2 uPx; void main(){ vec4 c=texture(tPre,vUv); vec4 s=c*2.; float w=2.; for(int i=0;i<8;i++){ float a=float(i)*.785398; vec4 q=texture(tPre,vUv+vec2(cos(a),sin(a))*1.4*uPx); float k=1.-min(1.,abs(q.a-c.a)*.5); s+=q*k; w+=k; } o=vec4(s.rgb/w,c.a); }`;

const COMPOSITE = `precision highp sampler3D; ${COC} uniform sampler2D tScene,tBloom,tHalo,tAO,tDof,tSnap; uniform sampler3D tLut; uniform vec2 uRes; uniform vec4 uGrade; /* exposure bloom halation vignette */ uniform vec4 uFilm; /* grain sharpen aoStrength time */ uniform vec3 uTint; uniform float uDim;
uniform vec4 uPortal; /* halfwidth, springline above centre, base below centre, rim */ uniform vec4 uTrans; /* mode 0 none 1 fade 2 arch, k, snapZoom, aspect */ uniform vec2 uCentre;
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 look(vec3 c){ c=(log2(max(c,vec3(1e-7)))-(${LUT_LO.toFixed(1)}))/${(LUT_HI - LUT_LO).toFixed(1)}; return texture(tLut,clamp(c,0.,1.)*${((LUT_SIZE - 1) / LUT_SIZE).toFixed(6)}+${(.5 / LUT_SIZE).toFixed(6)}).rgb; }
vec3 live(vec2 uv){ vec4 s=texture(tScene,uv); vec3 c=s.rgb;
#ifdef SHARPEN
  vec2 e=1./uRes; vec3 a=texture(tScene,uv+vec2(e.x,0)).rgb,b=texture(tScene,uv-vec2(e.x,0)).rgb,d=texture(tScene,uv+vec2(0,e.y)).rgb,f=texture(tScene,uv-vec2(0,e.y)).rgb; vec3 mn=min(c,min(min(a,b),min(d,f))),mx=max(c,max(max(a,b),max(d,f))); c=clamp(c+(c-(a+b+d+f)*.25)*uFilm.y,mn,mx);
#endif
#ifdef DOF
  float z=viewZ(uv), k=coc(z); vec4 q=texture(tDof,uv); c=mix(c,q.rgb,smoothstep(.35,1.6,max(abs(k),q.a<0.?-q.a:0.)));
#endif
#ifdef AO
  float ao=mix(1.,texture(tAO,uv).r,uFilm.z); c*=mix(vec3(ao),sqrt(vec3(ao))*vec3(1.,.94,.9),.35*s.a);
#endif
  c+=texture(tBloom,uv).rgb*uGrade.y; c+=texture(tHalo,uv).rgb*vec3(1.,.32,.12)*uGrade.z; return c*uGrade.x*uTint; }
float arch(vec2 p,vec4 g){ if(p.y>g.y) return length(p-vec2(0.,g.y))-g.x; vec2 q=vec2(abs(p.x)-g.x,-g.z-p.y); return max(q.x,q.y)>0.?length(max(q,0.)):max(q.x,q.y); }
void main(){ vec2 uv=vUv; vec3 c;
  if(uTrans.x<.5) c=live(uv);
  else if(uTrans.x<1.5){ vec3 a=texture(tSnap,(uv-.5)/(1.+uTrans.z)+.5).rgb; float k=uTrans.y; c=mix(a,live(uv),smoothstep(0.,1.,k))*(1.-.55*pow(4.*k*(1.-k),1.5)); }
  else { vec2 p=(uv-uCentre)*vec2(uTrans.w,1.); float d=arch(p,uPortal), rim=uPortal.w, aa=1.2/uRes.y; vec2 g=normalize(vec2(arch(p+vec2(.0015,0.),uPortal)-d,arch(p+vec2(0.,.0015),uPortal)-d)+1e-6);
    vec3 a=texture(tSnap,(uv-.5)/(1.+uTrans.z)+.5).rgb; float sh=smoothstep(rim*9.,0.,d-rim); a*=mix(1.,.42,uTrans.y)*(1.-.55*sh); c=a;
    float inside=smoothstep(aa,-aa,d+rim*.1); if(inside>0.){ vec3 b=live(uv); float gl=exp(d/(rim*3.2))*.42+exp(d/(rim*16.))*.22; b=b*(1.-.35*exp(d/(rim*2.2)))+vec3(1.,.62,.3)*gl*(1.-uTrans.y*.7); c=mix(a,b,inside); }
    /* brass moulding: outer bead, groove, inner bead */ float t=d/rim; float body=smoothstep(aa,-aa,abs(d-rim*.45)-rim*.62); if(body>0.){ float x=(t-.45)/.62; float pr=abs(x)<.38?x/.38*.8:(abs(x)-.69)/.31*sign(x); vec3 n=normalize(vec3(g*pr*1.15,sqrt(max(.08,1.-min(1.,pr*pr))))); float up=n.y*.5+.5; vec3 e=mix(vec3(.16,.10,.06),vec3(1.45,1.12,.78),smoothstep(.35,.95,up))+vec3(2.6,1.9,1.2)*pow(max(dot(n,normalize(vec3(-.45,.62,.64))),0.),26.)+vec3(.5,.62,.9)*pow(max(dot(n,normalize(vec3(.8,-.1,.55))),0.),9.)*.35; e*=vec3(.86,.62,.34)*(abs(abs(x)-.38)<.05?.35:1.); c=mix(c,e,body); }
    c+=vec3(1.,.6,.28)*.05*exp(-abs(d)/(rim*6.)); }
  vec2 v=(uv-.5)*vec2(min(uRes.x/uRes.y,1.6)/1.3,1.); c*=1.-uGrade.w*smoothstep(.18,.95,dot(v,v)*1.9); c*=1.-uDim;
  c=look(c); float n=h1(gl_FragCoord.xy+fract(uFilm.w)*vec2(61.7,113.1))+h1(gl_FragCoord.xy+17.3+fract(uFilm.w)*vec2(91.3,47.9))-1.; float l=lum(c); c+=n*(uFilm.x*(1.-abs(l*2.-1.)*.6)+.7/255.); o=vec4(c,1.); }`;
const COPY = `uniform sampler2D tScene; void main(){ o=texture(tScene,vUv); }`;

export class Post {
  /** opts: { samples, ao, dof, bloomLevels, aoTaps, dofTaps } — set by quality.js */
  constructor(renderer, opts) {
    this.r = renderer; this.opts = { samples: 4, ao: true, dof: true, sharpen: 0, aoTaps: 11, dofTaps: 30, bloomLevels: 6, ...opts };
    this.settings = { exposure: 1, bloom: .055, halation: .02, vignette: .3, grain: .012, ao: .85, focus: { z: 5, range: 1.1, falloff: 5.5, max: 7 }, tint: new T.Color(1, 1, 1), dim: 0, threshold: 1.1 };
    this.lut = makeLUT({ print: .5 }); this.w = this.h = 0; this.trans = { mode: 0, k: 0 }; this.build();
  }
  build() {
    const o = this.opts, D = { tDepth: null, uProj: new T.Vector4(), uNF: new T.Vector2() };
    this.passes?.forEach(p => p.dispose());
    this.pAO = new Pass(AO.replace('uStrength()', '2.2'), { ...D, tScene: null, uPx: new T.Vector2(), uRadius: .16, uScale: 1 }, { defines: { TAPS: o.aoTaps } }); this.pBlur = new Pass(AOBLUR, { tAO: null, uDir: new T.Vector2() });
    this.pBright = new Pass(BRIGHT, { tScene: null, uPx: new T.Vector2(), uThreshold: 1, uExposure: 1 }); this.pDown = new Pass(DOWN, { tSrc: null, uPx: new T.Vector2() }); this.pUp = new Pass(UP, { tSrc: null, tAdd: null, uPx: new T.Vector2(), uW: 1 });
    this.pPre = new Pass(DOFPRE, { ...D, tScene: null, uPx: new T.Vector2(), uFocus: new T.Vector4() }); this.pGather = new Pass(DOFGATHER, { tPre: null, uPx: new T.Vector2(), uMax: 1 }, { defines: { TAPS: o.dofTaps } }); this.pFill = new Pass(DOFFILL, { tPre: null, uPx: new T.Vector2() });
    const def = {}; if (o.ao) def.AO = 1; if (o.dof) def.DOF = 1; if (o.sharpen > 0) def.SHARPEN = 1;
    this.pOut = new Pass(COMPOSITE, { ...D, uFocus: new T.Vector4(), tScene: null, tBloom: null, tHalo: null, tAO: null, tDof: null, tSnap: null, tLut: this.lut, uRes: new T.Vector2(), uGrade: new T.Vector4(), uFilm: new T.Vector4(), uTint: new T.Color(1, 1, 1), uDim: 0, uPortal: new T.Vector4(), uTrans: new T.Vector4(), uCentre: new T.Vector2(.5, .5) }, { defines: def });
    this.pCopy = new Pass(COPY, { tScene: null }); this.passes = [this.pAO, this.pBlur, this.pBright, this.pDown, this.pUp, this.pPre, this.pGather, this.pFill, this.pOut, this.pCopy];
  }
  setOptions(o) { Object.assign(this.opts, o); this.build(); const w = this.w, h = this.h; this.w = 0; this.setSize(w, h); }
  setSize(w, h) {
    w = Math.max(2, w | 0); h = Math.max(2, h | 0); if (w === this.w && h === this.h) return; this.freeTargets(); this.w = w; this.h = h; const o = this.opts, hw = w >> 1, hh = h >> 1;
    this.scene = rt(w, h, { samples: o.samples, depthBuffer: true }); if (o.ao || o.dof) { this.scene.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); }
    this.targets = [this.scene]; const add = t => (this.targets.push(t), t);
    if (o.ao) { this.ao1 = add(rt(hw, hh)); this.ao2 = add(rt(hw, hh)); }
    if (o.dof) { this.dof0 = add(rt(hw, hh)); this.dof1 = add(rt(hw, hh)); this.dof2 = add(rt(hw, hh)); }
    this.mips = []; let mw = hw, mh = hh; for (let i = 0; i < o.bloomLevels && Math.min(mw, mh) > 6; i++) { this.mips.push([add(rt(mw, mh)), add(rt(mw, mh))]); mw >>= 1; mh >>= 1; }
  }
  /** keep the last picture as a still (outgoing place of a transition). colour is stored finished (bloom etc. included), scene-linear */
  snapshot() {
    if (!this.snap || this.snap.width !== this.w || this.snap.height !== this.h) { this.snap?.dispose(); this.snap = rt(this.w, this.h); }
    this.pCopy.u.tScene.value = this.scene.texture; const mode = this.trans.mode; if (mode === 0 && this.hasFrame) { this.pSnap ??= new Pass(SNAP, { tScene: null, tBloom: null, uGrade: this.pOut.u.uGrade.value }); this.pSnap.u.tScene.value = this.scene.texture; this.pSnap.u.tBloom.value = this.mips[0][1].texture; this.pSnap.render(this.r, this.snap); } this.r.setRenderTarget(null);
  }
  setCamera(cam) {
    const e = cam.projectionMatrix.elements; for (const p of [this.pAO, this.pPre, this.pOut]) { p.u.uProj.value.set(1 / e[0], 1 / e[5], e[8], e[9]); p.u.uNF.value.set(cam.near, cam.far); p.u.tDepth.value = this.scene.depthTexture; }
  }
  /** everything after the scene has been drawn into this.scene; target null = canvas */
  finish(cam, time, target = null) {
    const r = this.r, s = this.settings, o = this.opts, w = this.w, h = this.h, sc = this.scene.texture; this.setCamera(cam); this.hasFrame = true;
    const f = s.focus, px = f.max * h / 820;
    if (o.ao) { const p = this.pAO.u; p.tScene.value = sc; p.uPx.value.set(2 / w, 2 / h); p.uScale.value = cam.projectionMatrix.elements[5] * h * .25; this.pAO.render(r, this.ao1); const b = this.pBlur.u; b.tAO.value = this.ao1.texture; b.uDir.value.set(2 / w, 0); this.pBlur.render(r, this.ao2); b.tAO.value = this.ao2.texture; b.uDir.value.set(0, 2 / h); this.pBlur.render(r, this.ao1); }
    { const p = this.pBright.u; p.tScene.value = sc; p.uPx.value.set(1 / w, 1 / h); p.uThreshold.value = s.threshold; p.uExposure.value = 1; this.pBright.render(r, this.mips[0][0]); }
    for (let i = 1; i < this.mips.length; i++) { const a = this.mips[i - 1][0]; this.pDown.u.tSrc.value = a.texture; this.pDown.u.uPx.value.set(1 / a.width, 1 / a.height); this.pDown.render(r, this.mips[i][0]); }
    let last = this.mips.at(-1)[0]; for (let i = this.mips.length - 2; i >= 0; i--) { const u = this.pUp.u; u.tSrc.value = last.texture; u.tAdd.value = this.mips[i][0].texture; u.uPx.value.set(1 / last.width, 1 / last.height); u.uW.value = .92; this.pUp.render(r, this.mips[i][1]); last = this.mips[i][1]; }
    if (o.dof) { const p = this.pPre.u; p.tScene.value = sc; p.uPx.value.set(1 / w, 1 / h); p.uFocus.value.set(f.z, f.range, f.falloff, px * .5); this.pPre.render(r, this.dof0); const g = this.pGather.u; g.tPre.value = this.dof0.texture; g.uPx.value.set(2 / w, 2 / h); g.uMax.value = px * .5; this.pGather.render(r, this.dof1); this.pFill.u.tPre.value = this.dof1.texture; this.pFill.u.uPx.value.set(2 / w, 2 / h); this.pFill.render(r, this.dof2); }
    const u = this.pOut.u, t = this.trans; u.tScene.value = sc; u.tBloom.value = this.mips[0][1].texture; u.tHalo.value = this.mips[Math.min(3, this.mips.length - 1)][0].texture; u.tAO.value = o.ao ? this.ao1.texture : null; u.tDof.value = o.dof ? this.dof2.texture : null; u.tSnap.value = this.snap?.texture ?? sc; u.uRes.value.set(w, h);
    u.uGrade.value.set(s.exposure, s.bloom, s.halation, s.vignette); u.uFilm.value.set(s.grain, o.sharpen, s.ao, time * 7.13 % 1); u.uTint.value.copy(s.tint); u.uDim.value = s.dim; u.uFocus.value.set(f.z, f.range, f.falloff, px * .5);
    if (t.mode) this.portal(t.k, t.mode); else u.uTrans.value.x = 0; this.pOut.render(r, target); r.setRenderTarget(null);
  }
  portal(k, mode) {
    const u = this.pOut.u, a = this.w / this.h; if (mode === 1) { u.uTrans.value.set(1, k, .02 * k, a); return; }
    /* the arch keeps its proportion while small, then opens past the corners */ const need = Math.hypot(a * .5, .62) * 1.12, w = .012 + (need - .012) * k, base = (.55 + .75 * k) * w + .02; u.uPortal.value.set(w, w * .42, base * 1.35, .012 + .010 * k); u.uTrans.value.set(2, k, .07 * k, a); u.uCentre.value.set(.5, .5 - .05 * (1 - k));
  }
  freeTargets() { this.targets?.forEach(t => { t.depthTexture?.dispose(); t.dispose(); }); this.targets = []; }
  dispose() { this.freeTargets(); this.snap?.dispose(); this.lut.dispose(); this.passes.forEach(p => p.dispose()); }
}
const SNAP = `uniform sampler2D tScene,tBloom; uniform vec4 uGrade; void main(){ o=vec4((texture(tScene,vUv).rgb+texture(tBloom,vUv).rgb*uGrade.y)*uGrade.x,1.); }`;
