// All full-screen shaders of the post chain. GLSL ES 3.00, scene-linear Rec.709 in, 8-bit sRGB out.
// Circles of confusion ("coc") are signed radii in HALF-resolution pixels: negative = nearer than the focus plane.

export const VERT = `
in vec3 position; out vec2 vUv;
void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy, 0., 1.); }`;

const DEPTH = `
uniform highp sampler2D tDepth; uniform vec2 uNearFar;
float viewZ(float d){ return uNearFar.x*uNearFar.y/(uNearFar.y-d*(uNearFar.y-uNearFar.x)); }
float zAt(ivec2 p){ return viewZ(texelFetch(tDepth, clamp(p, ivec2(0), textureSize(tDepth,0)-1), 0).r); }`;

const COC = `
uniform vec3 uLens;            // coc scale, focus distance (m), max radius
float cocOf(float z){ return clamp(uLens.x*(z-uLens.y)/z, -uLens.z, uLens.z); }`;

const AO_READ = `
uniform sampler2D tAO; uniform float uAO;
float aoAt(vec2 uv, float z){           // depth-aware upsampling of the half-resolution AO
  if(uAO <= 0.) return 1.;
  vec2 s = vec2(textureSize(tAO,0)), p = uv*s-.5, f = fract(p); ivec2 b = ivec2(floor(p));
  float a = 0., w = 0.;
  for(int i=0;i<4;i++){ ivec2 o = ivec2(i&1, i>>1);
    vec2 t = texelFetch(tAO, clamp(b+o, ivec2(0), ivec2(s)-1), 0).rg;
    vec2 m = mix(1.-f, f, vec2(o));
    float k = (m.x*m.y+1e-3)/(1e-3+abs(t.g-z)/z); a += t.r*k; w += k; }
  return mix(1., a/w, uAO); }`;

/* ---------- ambient occlusion (half resolution) ---------- */
export const AO = `${DEPTH}
uniform vec2 uTan; uniform float uRadius; in vec2 vUv; out vec4 o;
ivec2 full;
vec3 posAt(ivec2 p){ p = clamp(p, ivec2(0), full-1); float z = zAt(p); return vec3(((vec2(p)+.5)/vec2(full)*2.-1.)*uTan*z, -z); }
void main(){
  full = textureSize(tDepth,0); ivec2 p = min(ivec2(gl_FragCoord.xy)*2, full-1);
  vec3 P = posAt(p);
  vec3 r = posAt(p+ivec2(1,0))-P, l = P-posAt(p-ivec2(1,0)), u = posAt(p+ivec2(0,1))-P, d = P-posAt(p-ivec2(0,1));
  bool rx = p.x == 0 || p.x < full.x-1 && abs(r.z) < abs(l.z), uy = p.y == 0 || p.y < full.y-1 && abs(u.z) < abs(d.z);
  vec3 n = normalize(cross(rx?r:l, uy?u:d));
  float px = min(uRadius/(uTan.y*-P.z)*.5*float(full.y), .2*float(full.y));
  float rot = fract(52.9829189*fract(dot(floor(mod(gl_FragCoord.xy,4.)), vec2(.06711056,.00583715))))*6.2831853;
  float s = 0., r2 = uRadius*uRadius;
  if(px > 2.) for(int i=0;i<14;i++){
    float a = float(i)*2.3999632+rot, q = sqrt((float(i)+.5)/14.)*px;
    vec3 v = posAt(p+ivec2(q*vec2(cos(a),sin(a))))-P;
    float vv = dot(v,v), f = max(0., 1.-vv/r2);
    s += f*f*max(0., dot(v,n)/sqrt(vv+1e-9)-.08);
  }
  o = vec4(clamp(1.-s*2.4/14.,0.,1.), -P.z, 0., 1.); }`;

export const AO_BLUR = `
uniform sampler2D tMap; out vec4 o;
void main(){ ivec2 p = ivec2(gl_FragCoord.xy), m = textureSize(tMap,0)-1; vec2 c = texelFetch(tMap,p,0).rg; float a = 0., w = 0.;
  for(int y=-2;y<2;y++) for(int x=-2;x<2;x++){ vec2 t = texelFetch(tMap, clamp(p+ivec2(x,y),ivec2(0),m), 0).rg;
    float k = max(1e-4, 1.-abs(t.g-c.g)/(c.g*.01)); a += t.r*k; w += k; }
  o = vec4(a/w, c.g, 0., 1.); }`;

/* ---------- depth of field ---------- */
// colour + coc, half resolution. Only pixels of the same layer are averaged: a silhouette is never mixed into the blur.
export const DOF_PRE = `${DEPTH}${COC}${AO_READ}
uniform sampler2D tColor; out vec4 o;
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy)*2, m = textureSize(tColor,0)-1; vec2 inv = 1./vec2(m+1);
  vec3 c[4]; float k[4]; float pick = 0.;
  for(int i=0;i<4;i++){ ivec2 q = min(p+ivec2(i&1,i>>1), m); float z = zAt(q);
    c[i] = texelFetch(tColor,q,0).rgb*aoAt((vec2(q)+.5)*inv, z); k[i] = cocOf(z);
    if(abs(k[i]) > abs(pick)) pick = k[i]; }
  vec3 s = vec3(0.); float w = 1e-5;
  for(int i=0;i<4;i++){ float a = max(0., 1.-abs(k[i]-pick)/(1.+.25*abs(pick))); s += c[i]*a; w += a; }
  o = vec4(min(s/w, vec3(60.)), pick); }`;

// largest near / far radius of every tile, then of its neighbourhood
export const DOF_TILE = `
uniform sampler2D tMap; uniform int uTile; out vec4 o;
void main(){ ivec2 b = ivec2(gl_FragCoord.xy)*uTile, m = textureSize(tMap,0)-1; vec2 r = vec2(0.);
  for(int y=0;y<uTile;y++) for(int x=0;x<uTile;x++){ float c = texelFetch(tMap, min(b+ivec2(x,y),m), 0).a; r = max(r, vec2(-c,c)); }
  o = vec4(r,0.,1.); }`;
export const DOF_DILATE = `
uniform sampler2D tMap; out vec4 o;
void main(){ ivec2 p = ivec2(gl_FragCoord.xy), m = textureSize(tMap,0)-1; vec2 r = vec2(0.);
  for(int y=-3;y<=3;y++) for(int x=-3;x<=3;x++) r = max(r, texelFetch(tMap, clamp(p+ivec2(x,y),ivec2(0),m), 0).rg);
  o = vec4(r,0.,1.); }`;

// widens every point to the spacing of the spiral samples, inside its own layer: small highlights become clean discs
export const DOF_SOFTEN = `
uniform sampler2D tMap; uniform float uRing; out vec4 o;
void main(){ ivec2 p = ivec2(gl_FragCoord.xy), m = textureSize(tMap,0)-1; vec4 c = texelFetch(tMap,p,0); float k = abs(c.a), w = 1.; vec3 s = c.rgb;
  if(k > 2.) for(int i=0;i<16;i++){ float a = float(i)*2.39996323, r = sqrt((float(i)+1.)/16.)*k*uRing;
    ivec2 q = ivec2(gl_FragCoord.xy+r*vec2(cos(a),sin(a))); if(q != clamp(q,ivec2(0),m)) continue;
    vec4 t = texelFetch(tMap,q,0); float g = clamp(2.-abs(t.a-c.a)/(.1*k+.25),0.,1.); s += t.rgb*g; w += g; }
  o = vec4(s/w, c.a); }`;

// golden-spiral gather. oFar: everything behind the near layer, premultiplied, with holes behind sharp and near things
// filled from around them (so no dark or subject-coloured halo). oNear: the near layer with its true soft coverage.
export const DOF_GATHER = `
uniform sampler2D tMap, tTiles; uniform float uTile; in vec2 vUv;
layout(location=0) out vec4 oFar; layout(location=1) out vec4 oNear;
const float GA = 2.39996323;
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy), sz = textureSize(tMap,0), m = sz-1;
  vec2 T = texture(tTiles, gl_FragCoord.xy/(uTile*vec2(textureSize(tTiles,0)))).rg;
  vec4 c = texelFetch(tMap,p,0), F = vec4(0.), N = vec4(0.);
  if(c.a > -.5){
    if(T.y > .3){                                          // blur behind the focus; a sharp or less blurred pixel is never smeared over
      float cap = mix(1e3, c.a, smoothstep(.3, 1.2, c.a));
      if(c.a > 0.) F += vec4(c.rgb,1.)*smoothstep(0.,.6,c.a)/(1.+c.a*c.a);
      for(int i=0;i<SAMPLES;i++){
        float r = sqrt((float(i)+.5)/float(SAMPLES))*T.y, a = float(i)*GA;
        ivec2 q = ivec2(gl_FragCoord.xy+r*vec2(cos(a),sin(a))); if(q != clamp(q, ivec2(0), m)) continue;
        vec4 s = texelFetch(tMap,q,0); float e = min(s.a, cap);
        F += vec4(s.rgb,1.)*max(0., clamp(e-r+1.,0.,1.)*smoothstep(0.,.6,s.a)/(1.+e*e));
      }
    }
    if(T.x > .3) for(int i=0;i<SAMPLES;i++){               // near things spread their light over this pixel
      float r = sqrt((float(i)+.5)/float(SAMPLES))*T.x, a = float(i)*GA;
      vec4 s = texelFetch(tMap, clamp(ivec2(gl_FragCoord.xy+r*vec2(cos(a),sin(a))), ivec2(0), m), 0); float n = -s.a; if(n <= 0.) continue;
      N += vec4(s.rgb,1.)*(clamp(n-r+1.,0.,1.)*smoothstep(.25,1.,n)*T.x*T.x/(float(SAMPLES)*max(n*n,.5)));
    }
    float a = clamp(N.a,0.,1.); N = N.a > 1e-6 ? vec4(N.rgb/N.a,1.)*a : vec4(0.);
  } else {                                                 // a near pixel: its own layer, what lies behind it, and what is nearer still
    float n0 = -c.a, all = 1., open = 0.; vec4 A = vec4(0.); N = vec4(c.rgb,1.)*smoothstep(.25,1.,n0)/max(n0*n0,.5);
    for(int i=0;i<SAMPLES;i++){
      float r = sqrt((float(i)+.5)/float(SAMPLES))*T.x, a = float(i)*GA;
      vec4 s = texelFetch(tMap, clamp(ivec2(gl_FragCoord.xy+r*vec2(cos(a),sin(a))), ivec2(0), m), 0);
      float n = max(-s.a,0.), q = n/n0, behind = 1.-smoothstep(.5,.75,q), over = smoothstep(1.3,1.8,q), in0 = clamp(n0-r+1.,0.,1.);
      all += in0; open += in0*behind; F += vec4(s.rgb,1.)*behind/(1.+r*r);
      float w = clamp(n-r+1.,0.,1.)*smoothstep(.25,1.,n)*T.x*T.x/(float(SAMPLES)*max(n*n,.5));
      A += vec4(s.rgb,1.)*w*over; N += vec4(s.rgb,1.)*w*(1.-over)*(1.-behind);
    }
    float same = (1.-open/all)*smoothstep(.3,.8,n0), over = clamp(A.a,0.,1.);
    N = vec4(N.rgb/max(N.a,1e-6),1.)*same*(1.-over)+(A.a > 1e-6 ? vec4(A.rgb/A.a,1.)*over : vec4(0.));
  }
  F = F.a > 1e-6 ? vec4(F.rgb/F.a,1.) : vec4(0.);
  oFar = F; oNear = N; }`;

// closes the gaps between the spiral samples: a small ring, as wide as the sample spacing
export const DOF_FILL = `
uniform sampler2D tMap, tFar, tNear, tTiles; uniform float uTile, uRing;
layout(location=0) out vec4 oFar; layout(location=1) out vec4 oNear;
void main(){
  vec2 sz = vec2(textureSize(tMap,0)), inv = 1./sz; ivec2 p = ivec2(gl_FragCoord.xy), m = ivec2(sz)-1;
  vec2 T = texture(tTiles, gl_FragCoord.xy/(uTile*vec2(textureSize(tTiles,0)))).rg;
  float c = texelFetch(tMap,p,0).a, rf = (c > .5 ? c : c < -.5 ? T.x : T.y)*uRing, rn = T.x*uRing;
  vec4 F = texelFetch(tFar,p,0), N = texelFetch(tNear,p,0); float w = 1.;
  for(int i=0;i<12;i++){
    float a = float(i)*2.39996323, q = sqrt((float(i)+1.)/12.); vec2 d = q*vec2(cos(a),sin(a));
    ivec2 pf = clamp(ivec2(gl_FragCoord.xy+d*rf),ivec2(0),m); float cs = texelFetch(tMap,pf,0).a;
    if(!(cs > .5 && cs < .6*c) && !(cs < -.5 && c > .5)) F += texelFetch(tFar,pf,0);
    N += texture(tNear,(gl_FragCoord.xy+d*rn)*inv); w += 1.; }
  oFar = F.a > 1e-4 ? F/F.a : vec4(0.); oNear = N/w; }`;

/* ---------- full-resolution composite: scene * AO, far blur, near blur ---------- */
export const COMPOSE = `${DEPTH}${COC}${AO_READ}
uniform sampler2D tColor, tFar, tNear; uniform bool uDof; in vec2 vUv; out vec4 o;
vec3 col(ivec2 p){ return texelFetch(tColor, clamp(p, ivec2(0), textureSize(tColor,0)-1), 0).rgb; }
vec4 smoothTap(sampler2D t, vec2 uv){ vec2 h = .75/vec2(textureSize(t,0)); return .25*(texture(t,uv+h)+texture(t,uv-h)+texture(t,uv+vec2(h.x,-h.y))+texture(t,uv+vec2(-h.x,h.y))); }
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy); float z = zAt(p);
  vec3 c = col(p);
  if(uDof){
    vec2 uv = gl_FragCoord.xy*.5/vec2(textureSize(tFar,0));
    float k = cocOf(z), kn = k, blur = smoothstep(.25,1.,abs(k)); ivec2 d = ivec2(0);
    vec4 F = smoothTap(tFar,uv), N = smoothTap(tNear,uv);
    for(int i=0;i<4;i++){ ivec2 e = i==0?ivec2(1,0):i==1?ivec2(-1,0):i==2?ivec2(0,1):ivec2(0,-1); float q = cocOf(zAt(p+e)); if(abs(q-k) > abs(kn-k)){ kn = q; d = e; } }
    if(abs(kn-k) > 1.){
      // Silhouette pixel: MSAA has already mixed front and back here, the depth knows only one of them.
      // The share of the front is recovered from the colours on both sides and laid over the BLURRED back: a clean soft edge.
      bool front = k < kn; float kf = min(k,kn);
      vec3 A = col(front ? p-d*2 : p+d*2), B = col(front ? p+d*2 : p-d*2), ab = A-B; float len = dot(ab,ab), ref = dot(A+B,A+B)+1e-6;
      if(kf < -1.) c = B;                                     // the near layer brings its own colour
      else if(F.a > 1e-3){ float cov = mix(front ? 1. : 0., clamp(dot(c-B,ab)/max(len,1e-9),0.,1.), smoothstep(.002,.02,len/ref));
        vec3 f = F.rgb/F.a; c = mix(f, mix(front ? c : A, A, smoothstep(.002,.02,len/ref)), cov); blur = smoothstep(.25,1.,abs(kf)); }
    }
    c *= aoAt(vUv,z);
    if(F.a > 1e-3) c = mix(c, F.rgb/F.a, blur*F.a);
    c = c*(1.-N.a)+N.rgb;
  } else c *= aoAt(vUv,z);
  o = vec4(c,1.); }`;

/* ---------- bloom ---------- */
export const BLOOM_DOWN = `
uniform sampler2D tMap; uniform float uThreshold; in vec2 vUv; out vec4 o;
void main(){ vec2 t = 1./vec2(textureSize(tMap,0)); vec3 c = vec3(0.); float w = 0.;
  for(int y=0;y<2;y++) for(int x=0;x<2;x++){ vec3 s = min(texture(tMap, vUv+(vec2(x,y)*2.-1.)*t).rgb, vec3(60.));
    float l = max(s.r,max(s.g,s.b)), k = 1.;
    if(uThreshold > 0.){ float q = clamp(l-uThreshold*.5, 0., uThreshold); s *= max(q*q/(2.*uThreshold), l-uThreshold)/max(l,1e-4); k = 1./(1.+l); }
    c += s*k; w += k; }
  o = vec4(c/w,1.); }`;
export const BLOOM_UP = `
uniform sampler2D tMap, tAdd; uniform float uMix; in vec2 vUv; out vec4 o;
void main(){ vec2 t = 1./vec2(textureSize(tMap,0)); vec3 c = texture(tMap,vUv).rgb*4.;
  for(int i=0;i<4;i++){ vec2 d = vec2(i&1,i>>1)*2.-1.; c += texture(tMap,vUv+d*t).rgb + 2.*texture(tMap,vUv+vec2(i<2?d.x:0., i<2?0.:d.x)*t).rgb; }
  o = vec4(mix(texture(tAdd,vUv).rgb, c/16., uMix),1.); }`;

/* ---------- final: HDR edge smoothing, bloom, exposure, AgX, dither ---------- */
export const AGX = `
uniform highp usampler3D tAgx; uniform vec2 uLook;     // contrast, saturation (same meaning as Blender's AgX looks)
const mat3 TO_E = mat3(0.55937113, 0.07622072, 0.06552671, 0.30478333, 0.78797178, 0.16454674, 0.13584555, 0.13580750, 0.76992650);
const mat3 TO_AGXLOG = mat3(0.54481475, 0.14041695, 0.08881042, 0.37378740, 0.75413755, 0.17887176, 0.08139786, 0.10544550, 0.73231782);
const mat3 AGXLOG_TO_E = mat3(1.04731080, -0.15331496, -0.05016576, -0.13598181, 1.11076220, -0.00790403, 0.08867101, 0.04255275, 1.05806974);
vec3 agxLog(vec3 c){ return clamp((log2(max(c,1e-9))+12.47393)/25., 0., 1.); }
vec3 agxTexel(ivec3 p){ uint v = texelFetch(tAgx,p,0).r; return vec3(v&1023u, (v>>10)&1023u, v>>20)/1023.; }
vec3 agx(vec3 c){                                      // scene-linear Rec.709 -> display-linear sRGB
  if(uLook != vec2(1.)){
    vec3 v = (agxLog(TO_AGXLOG*c)-.4)*uLook.x+.4;
    v = mix(vec3(dot(v,vec3(.2126,.7152,.0722))), v, uLook.y);
    c = AGXLOG_TO_E*exp2(v*25.-12.47393);
  } else c = TO_E*c;
  vec3 x = agxLog(c)*56.; ivec3 b = min(ivec3(x), 55); vec3 f = x-vec3(b);
  // tetrahedral interpolation, as OpenColorIO does it
  ivec3 hi = f.r >= f.g ? (f.r >= f.b ? ivec3(1,0,0) : ivec3(0,0,1)) : (f.g >= f.b ? ivec3(0,1,0) : ivec3(0,0,1));
  ivec3 lo = f.r < f.g ? (f.r < f.b ? ivec3(1,0,0) : ivec3(0,0,1)) : (f.g < f.b ? ivec3(0,1,0) : ivec3(0,0,1));
  float M = max(f.r,max(f.g,f.b)), m = min(f.r,min(f.g,f.b)), d = f.r+f.g+f.b-M-m;
  vec3 e = agxTexel(b)*(1.-M)+agxTexel(b+hi)*(M-d)+agxTexel(b+1-lo)*(d-m)+agxTexel(b+1)*m;
  return pow(e, vec3(2.4)); }`;

export const FINAL = `${AGX}
uniform sampler2D tMap, tBloom; uniform float uExposure, uBloom, uEdge; in vec2 vUv; out vec4 o;
// 4x MSAA averages linear light, so an edge against a very bright window still looks stepped after tone mapping.
// Only such extreme edges (> uEdge) are redrawn here, with an edge search along the steps (after FXAA quality);
// petal and wood texture never reaches the threshold.
vec3 squeeze(vec3 c){ return c/(1.+max(c.r,max(c.g,c.b))); }
vec3 at(ivec2 p){ return squeeze(texelFetch(tMap, clamp(p, ivec2(0), textureSize(tMap,0)-1), 0).rgb*uExposure); }
float L(ivec2 p){ return sqrt(dot(at(p),vec3(.3,.6,.1))); }
vec3 edge(vec3 c){
  ivec2 p = ivec2(gl_FragCoord.xy); float M = L(p), N = L(p+ivec2(0,1)), S = L(p-ivec2(0,1)), E = L(p+ivec2(1,0)), W = L(p-ivec2(1,0));
  float hi = max(M,max(max(N,S),max(E,W))), lo = min(M,min(min(N,S),min(E,W))); if(hi-lo < uEdge) return c;
  float NW = L(p+ivec2(-1,1)), NE = L(p+ivec2(1,1)), SW = L(p+ivec2(-1,-1)), SE = L(p+ivec2(1,-1));
  bool hz = abs(NW+SW-2.*W)+2.*abs(N+S-2.*M)+abs(NE+SE-2.*E) >= abs(NW+NE-2.*N)+2.*abs(W+E-2.*M)+abs(SW+SE-2.*S);
  float l1 = hz ? S : W, l2 = hz ? N : E; bool first = abs(l1-M) >= abs(l2-M);
  ivec2 n = (hz ? ivec2(0,1) : ivec2(1,0))*(first ? -1 : 1), t = hz ? ivec2(1,0) : ivec2(0,1);
  float mid = .5*(M+(first ? l1 : l2)), g = .25*max(abs(l1-M),abs(l2-M)), da = 0., db = 0., ea = 0., eb = 0.;
  for(int i=1;i<=24;i++){ ea = .5*(L(p-t*i)+L(p-t*i+n))-mid; da = float(i)-.5; if(abs(ea) >= g) break; }
  for(int i=1;i<=24;i++){ eb = .5*(L(p+t*i)+L(p+t*i+n))-mid; db = float(i)-.5; if(abs(eb) >= g) break; }
  bool a = da < db; if(abs(a ? ea : eb) < g || ((a ? ea : eb) < 0.) == (M < mid)) return c;
  vec3 r = mix(squeeze(c), at(p+n), .5-min(da,db)/(da+db));
  return r/max(1.-max(r.r,max(r.g,r.b)), 1e-3); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
void main(){
  vec3 c = texture(tMap,vUv).rgb*uExposure;
  if(uEdge > 0.) c = edge(c);
  if(uBloom > 0.) c += texture(tBloom,vUv).rgb*uExposure*uBloom;
  c = agx(max(c,0.));
  c = mix(c*12.92, 1.055*pow(c,vec3(1./2.4))-.055, step(.0031308,c));
  vec3 n = vec3(ign(gl_FragCoord.xy), ign(gl_FragCoord.xy+vec2(47.,17.)), ign(gl_FragCoord.xy+vec2(13.,71.)));
  o = vec4(c+(n-.5)/255., 1.); }`;
