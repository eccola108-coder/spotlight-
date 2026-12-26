/* All surfaces of the town share these programs. Light of the room is baked (four parts: rest, key lamp, fire, garlands),
   so the graphics card only mixes it; the cat is lit live from probes baked at each of its places. */
export const LIGHT = `
/* AgX film curve with a little contrast, straight to the screen */
uniform float uExp, uRaw, uDim; uniform vec3 uVg;
vec3 tone(vec3 c){
  if (uRaw > .5) return sqrt(clamp(c/3., 0., 1.));                                       // for the mirror in the ice: light as it is
  vec2 vq = gl_FragCoord.xy*uVg.xy-.5; c *= (1.-.5*uVg.z*smoothstep(.10, .62, dot(vq, vq)*1.25))*(1.-uDim*(.46+.26*smoothstep(.02, .30, dot(vq, vq))));
  c = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104)*max(c*uExp, vec3(1e-6));
  c = clamp((log2(c)+12.47393)/16.5, 0., 1.); vec3 a = c*c, b = a*a; c = 15.5*b*a-40.14*b*c+31.96*b-6.868*a*c+.4298*a+.1191*c-.00232;
  c = pow(max(c, 0.), vec3(1.34)); float l = dot(c, vec3(.2126, .7152, .0722)); c = l+1.04*(c-l);
  c = clamp(mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116)*c, 0., 1.);
  c = 1.-pow(1.-c, vec3(1.32)); c = mix(c, c*c*(3.-2.*c), .35); l = dot(c, vec3(.2126, .7152, .0722)); return clamp(l+1.24*(c-l), 0., 1.);   // lighter for the classroom, with deep shadows and full colours
}
const vec3 KEYC = vec3(1.0, .82, .60), FIREC = vec3(1.0, .36, .085), BULBC = vec3(1.0, .60, .27);
`;
export const CAST = `
uniform mat4 uSh; uniform highp sampler2DShadow tSh; uniform float uShK, uShR; uniform int uTaps;                // strength and softness of the cast shadow
float castSh(vec3 P){
  #if TAPS > 0
  if (uTaps < 1) return 1.;                                                                  // the number of samples is a uniform: a lower quality needs no new shaders
  vec4 q = uSh*vec4(P, 1.); q.xyz /= q.w; vec2 a = abs(q.xy-.5);
  if (max(a.x, a.y) > .48 || q.z > 1. || q.z < 0.) return 1.;
  float s = 0., r = 6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  for (int i = 0; i < TAPS; i++){ if (i >= uTaps) break; float k = float(i)+.5, t = r+k*2.39996; s += texture(tSh, vec3(q.xy+vec2(cos(t), sin(t))*sqrt(k/float(uTaps))*uShR, q.z-.0016)); }
  return mix(1., s/float(uTaps), uShK*smoothstep(.48, .40, max(a.x, a.y)));
  #else
  return 1.;
  #endif
}
`;
const SHADOW = CAST+`
uniform vec4 uCat[NC]; uniform float uCatK;                                                 // what stands on the ground: place and size of its contact shadow, strength
uniform vec3 uFireAt;
uniform vec4 uBody[2];                                                                      // body and head of the cat: they also stand in the way of the fire
float fireSh(vec3 P){ vec3 F = uFireAt, d = P-F; float l = length(d), o = 1.; d /= l; for (int i = 0; i < 2; i++){ vec4 b = uBody[i]; if (b.w <= 0.) continue; float t = dot(b.xyz-F, d); if (t > .05 && t < l+b.w*.3) { float h = length(F+d*t-b.xyz), s = .05+.30*max(0., l-t)/t; o *= mix(1., smoothstep(b.w-s, b.w+s, h), smoothstep(-b.w*.3, b.w*.7, l-t)); } } return o; }
float contact(vec3 P, vec3 N){ float o = 1.; for (int i = 0; i < NC; i++){ if (uCat[i].w <= 0.) continue; vec3 d = P-uCat[i].xyz; float r = length(d.xz)/uCat[i].w; o *= 1.-uCatK*smoothstep(1.15, .3, r)*smoothstep(.42, .0, abs(d.y))*smoothstep(-.3, .6, N.y+.45); } return o; }
`;
export const roomVS = `
attribute vec4 aM;
#ifdef LM
attribute vec2 aL; varying vec2 vL;
#else
attribute vec4 aL; varying vec3 vRest; varying vec3 vKFB;
#endif
uniform vec3 uLo, uSz; uniform sampler2D tMat; uniform vec4 uScale;
varying vec3 vP, vN; varying vec2 vUv; flat varying vec3 vA, vB, vW0, vW1; flat varying vec4 vG;
void main(){
  vec3 p = uLo+position*uSz, n = normal; float tint = 1.;
  #ifdef USE_INSTANCING
  mat4 im = instanceMatrix; p = (im*vec4(p, 1.)).xyz; n = mat3(im)*n; tint = .9+.2*fract(im[3].x*3.7);
  #endif
  int m = int(aM.x+.5); vec4 a = texelFetch(tMat, ivec2(0, m), 0), b = texelFetch(tMat, ivec2(1, m), 0), c = texelFetch(tMat, ivec2(2, m), 0); tint *= aM.y/200.;
  vA = a.rgb*tint; vB = b.rgb*tint; float k = a.w; vW0 = vec3(k == 0., k == 1., k == 2.); vW1 = vec3(k == 3., k == 4., k == 5.); vG = vec4(b.w, c.x, c.y, k);
  #ifdef LM
  vL = aL;
  #else
  vRest = aL.rgb*aL.rgb*uScale.x; vKFB = vec3(aL.a*aL.a*uScale.y, aM.zw*aM.zw/65025.*uScale.zw);
  #endif
  #ifdef MOVED
  p = (modelMatrix*vec4(p, 1.)).xyz; n = mat3(modelMatrix)*n;
  #endif
  vP = p; vN = n; vUv = uv/512.; gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.);
}`;
export const roomFS = `
varying vec3 vP, vN; varying vec2 vUv; flat varying vec3 vA, vB, vW0, vW1; flat varying vec4 vG;
uniform sampler2D tD0, tD1; uniform vec4 uScale; uniform vec3 uKey, uFog; uniform float uFire, uBulb;
#ifdef LM
varying vec2 vL; uniform sampler2D tRest, tKey, tFire, tBulb;
#else
varying vec3 vRest; varying vec3 vKFB;
#endif
${LIGHT}
#ifdef LIVE
${SHADOW}
#endif
void main(){
  vec3 N = normalize(vN), V = normalize(cameraPosition-vP); float d = dot(texture2D(tD0, vUv).rgb, vW0)+dot(texture2D(tD1, vUv).rgb, vW1);
  vec3 alb = mix(vA, vB, d);
  #ifdef LM
  vec3 rest = texture2D(tRest, vL).rgb; rest *= rest*uScale.x; vec3 kfb = vec3(texture2D(tKey, vL).r, texture2D(tFire, vL).r, texture2D(tBulb, vL).r); kfb *= kfb*uScale.yzw;
  #else
  vec3 rest = vRest, kfb = vKFB;
  #endif
  float sh = 1., ao = 1.;
  #ifdef LIVE
  sh = kfb.x > .004 ? castSh(vP) : 1.; ao = contact(vP, N); if (kfb.y > .01) kfb.y *= mix(1., fireSh(vP), .85);
  #endif
  #ifdef ROOM
  kfb.y *= mix(1., .30, smoothstep(-2.06, -2.30, vP.z)*step(abs(vP.x-.15), .72)*step(vP.y, 1.3));                 // inside the fireplace
  #endif
  vec3 L = (rest+BULBC*kfb.z*uBulb+FIREC*kfb.y*uFire*mix(1., ao, .6))*ao+KEYC*kfb.x*sh;
  float nv = max(dot(N, V), 0.); vec3 c = alb*L;
  c += alb*L*vG.y*.9*pow(1.-nv, 2.6);                                                    // soft edge of cloth and snow
  if (vG.x > .05) {                                                                        // glaze, metal, glass balls
    vec3 R = reflect(-V, N), K = normalize(uKey-vP), S = mix(vec3(1.), clamp(vB*1.7, 0., 1.4), .55*step(.5, vG.x)); float g = vG.x, F = .05+.95*pow(1.-nv, 5.), lum = dot(rest, vec3(.33));
    vec3 env = mix(vec3(.30, .19, .11), vec3(.72, .62, .55), smoothstep(-.5, .8, R.y))*(lum+.12)+BULBC*kfb.z*uBulb*.9+FIREC*kfb.y*uFire*.5;
    float win = smoothstep(.93, .97, dot(R, K))*(.25+kfb.x), soft = pow(max(dot(R, K), 0.), mix(8., 40., g))*kfb.x;
    c += S*(env*mix(F, 1., .34*g*g)*g*1.3+KEYC*(win*1.6*g*g+soft*.5*g)*sh);
  }
  if (vG.w == 3. && vG.y > .4) { float s = fract(sin(dot(floor(vP*62.), vec3(12.99, 78.23, 37.72)))*43758.5453); c += vec3(.9, .95, 1.)*step(.992, s)*pow(max(sin(s*900.+dot(V, vec3(40., 31., 53.))), 0.), 6.)*.55*smoothstep(26., 8., distance(cameraPosition, vP)); }   // snow glitter
  c += vA*vG.z;
  float far = smoothstep(3.6, 34., min(length(vP.xz*vec2(.8, 1.)), distance(vP, cameraPosition)))*.80; c = mix(c, uFog, far*far*(3.-2.*far));
  gl_FragColor = vec4(c, 1.);
  gl_FragColor.rgb = tone(gl_FragColor.rgb);
}`;
export const skyVS = `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*50., 1.); gl_Position = p.xyww; }`;
export const skyFS = `
varying vec3 vD; uniform vec3 uFog; uniform float uT;${LIGHT}
float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5453); }
void main(){ vec3 d = normalize(vD); float y = d.y; vec3 c = mix(uFog, vec3(.022, .042, .125), smoothstep(-.02, .42, y)); c = mix(c, vec3(.012, .02, .07), smoothstep(.4, 1., y));
  c += vec3(.34, .20, .15)*exp(-pow(abs(y)*8., 1.2))*.10;
  vec2 g = vec2(atan(d.x, -d.z)*34., y*36.); vec2 i = floor(g), f = fract(g)-.5; float s = h(i); vec2 o = vec2(h(i+3.1), h(i+7.7))*.6-.3; float r = length(f-o); c += vec3(.9, .95, 1.)*step(.80, s)*smoothstep(.10*fract(s*17.)+.03, .0, r)*(.75+.25*sin(uT*.6+s*60.))*smoothstep(.04, .2, y);
  vec3 m = normalize(vec3(.34, .30, -1.)); float a = acos(clamp(dot(d, m), -1., 1.)); c += vec3(1., .93, .78)*(smoothstep(.052, .046, a)*1.5+exp(-a*11.)*.22);
  gl_FragColor = vec4(c, 1.);
  gl_FragColor.rgb = tone(gl_FragColor.rgb);
}`;

/* ---------- the cat ---------- */
export const catVS = `
attribute vec4 aC; attribute vec2 aX; uniform vec3 uLo, uSz; uniform float uT, uShells, uLen, uWag, uSway; uniform vec2 uEar;
#ifdef SKIN
attribute vec4 aI, aW; uniform mat4 uB[14];
#endif
varying vec3 vP, vN, vO, vON; varying vec4 vC; varying float vH; varying vec2 vUv;
void main(){
  vec3 p = uLo+position*uSz, n = normalize(normal); vO = p; vON = n; vH = 0.;
  #ifdef HEAD
  float e = smoothstep(.40, .55, p.y), s = p.x > 0. ? uEar.y : uEar.x; p.x += e*e*s*.09*sign(p.x); p.z -= e*e*s*.05;
  #endif
  #ifdef TAIL
  float t = aX.y; t *= t; p.x += sin(uT*1.15-t*1.8)*.035*t*uWag; p.y += max(0., sin(uT*.9-t*2.4))*.05*t*uWag*smoothstep(.45, 1., aX.y);
  #endif
  #ifdef KNIT
  { float h = smoothstep(.36, .20, p.y); p.x += uSway*.16*h; p.z += abs(uSway)*.05*h; }
  #endif
  #ifdef SKIN
  mat4 sk = uB[int(aI.x+.5)]*aW.x+uB[int(aI.y+.5)]*aW.y+uB[int(aI.z+.5)]*aW.z+uB[int(aI.w+.5)]*aW.w; p = (sk*vec4(p, 1.)).xyz; n = normalize(mat3(sk)*n);
  #endif
  #ifdef FUR
  vH = (float(gl_InstanceID)+1.)/uShells; p += n*vH*uLen*aX.x; p.y -= vH*vH*uLen*.3;
  #endif
  vec4 w = modelMatrix*vec4(p, 1.); vP = w.xyz; vN = mat3(modelMatrix)*n; vC = vec4(aC.rgb*aC.rgb, aC.a);
  #ifdef KNIT
  vUv = uv*8.;
  #endif
  gl_Position = projectionMatrix*viewMatrix*w;
}`;
const CATLIGHT = `
uniform vec3 uR[6]; uniform vec2 uFB[6]; uniform float uKeyV, uFire, uBulb; uniform vec3 uKey;
vec3 around(vec3 N){ vec3 q = N*N; bvec3 b = greaterThan(N, vec3(0.)); vec3 r = q.x*(b.x ? uR[0] : uR[1])+q.y*(b.y ? uR[2] : uR[3])+q.z*(b.z ? uR[4] : uR[5]); vec2 f = q.x*(b.x ? uFB[0] : uFB[1])+q.y*(b.y ? uFB[2] : uFB[3])+q.z*(b.z ? uFB[4] : uFB[5]); return r+FIREC*f.x*uFire+BULBC*f.y*uBulb; }
`;
export const catFS = `
varying vec3 vP, vN, vO, vON; varying vec4 vC; varying float vH; varying vec2 vUv; uniform sampler2D tD0, tFur; uniform vec3 uTintA, uTintB; uniform float uLodK, uF;
${LIGHT}${CATLIGHT}
void main(){
  if (abs(uF) < 1.) { float h = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (uF >= 0. ? h > uF : h < 1.+uF) discard; }
  vec3 a = abs(vON); vec2 q = a.z > max(a.x, a.y) ? vO.xy : (a.x > a.y ? vO.zy : vO.xz); float px = max(length(dFdx(vO)), length(dFdy(vO)));
  #ifdef FUR
  vec4 fr = textureLod(tFur, q*5.2, max(0., log2(px*5.2*256.)-.6)); if (fr.r < vH*.96) discard; vec3 alb = vC.rgb*(.74+.42*vH)*(.90+.22*fr.g);
  #elif defined(KNIT)
  float k = texture2D(tD0, vUv).g; vec3 alb = vC.r > .5 ? mix(uTintA, uTintB, k) : vec3(.86, .76, .60)*(.7+.4*k);
  #else
  float k = textureLod(tD0, q*2.6, max(0., log2(px*2.6*1024.))).b; vec3 alb = vC.rgb*(FELT_LO+FELT_K*k);
  #endif
  vec3 N = normalize(vN), V = normalize(cameraPosition-vP), K = normalize(uKey-vP); float ao = vC.a, nv = max(dot(N, V), 0.);
  float kl = max(0., (dot(N, K)+.22)/1.22); vec3 L = around(N)*mix(ao, 1., .12)+KEYC*uKeyV*kl*mix(ao, 1., .35);
  vec3 c = alb*L+alb*vec3(1., .55, .32)*.10*uKeyV*smoothstep(.0, .5, .5-abs(dot(N, K)-.05))*ao; c += (alb*.6+.05)*around(-V*.35+N)*pow(1.-nv, 3.)*1.5*ao;
  #ifdef METAL
  { vec3 R = reflect(-V, N); c = vC.rgb*(around(R)*1.25+L*.40+vec3(.10, .07, .04))+vec3(1., .86, .62)*(KEYC*uKeyV*pow(max(dot(R, K), 0.), 22.)*1.5+.35*pow(1.-nv, 4.))*step(.1, vC.r-vC.b); }
  #endif
  #ifdef GLOSS
  c += KEYC*pow(max(dot(reflect(-V, N), K), 0.), 40.)*.5*uKeyV;
  #endif
  gl_FragColor = vec4(c, 1.);
  gl_FragColor.rgb = tone(gl_FragColor.rgb);
}`;
export const eyeVS = `attribute vec4 aC; uniform vec3 uLo, uSz; varying vec3 vP, vN; varying vec2 vE; varying float vS;
void main(){ vec3 p = uLo+position*uSz; vec4 w = modelMatrix*vec4(p, 1.); vP = w.xyz; vN = mat3(modelMatrix)*normalize(normal); vE = uv; vS = aC.r > .5 ? 1. : -1.; gl_Position = projectionMatrix*viewMatrix*w; }`;
export const eyeFS = `
varying vec3 vP, vN; varying vec2 vE; varying float vS; uniform float uBlink, uHappy; uniform vec2 uLook; uniform sampler2D tD0;
${LIGHT}${CATLIGHT}
void main(){
  vec2 e = vE; float r = length(e); if (r > 1.) discard; float x = e.x*vS, w = fwidth(e.y)*1.2+.012;
  vec3 N = normalize(vN), V = normalize(cameraPosition-vP), K = normalize(uKey-vP); vec3 L = around(N)+KEYC*uKeyV*max(0., (dot(N, K)+.22)/1.22);
  vec2 q = e-uLook*vec2(.20, .16); float ri = length(q/vec2(.90, .92)), rp = length(q/vec2(.50, .56));
  vec3 iris = mix(vec3(.115, .30, .105), vec3(.42, .60, .17), smoothstep(.55, -.75, q.y)); iris *= .8+.35*texture2D(tD0, vec2(atan(q.y, q.x)*1.2, ri*.25)).r; iris *= smoothstep(1.08, .74, ri);
  vec3 c = mix(vec3(.93, .90, .84), iris, smoothstep(1.02, .96, ri)); c = mix(c, vec3(.012, .009, .012), smoothstep(1.+w*2., 1.-w*2., rp)); c *= mix(.40, 1., smoothstep(.95, .25, e.y)); c *= .35+L*.95;
  c = mix(c, vec3(.035, .018, .014), smoothstep(.86, .93, r));                                              // dark rim
  vec2 g = uLook*.10; c = mix(c, vec3(1.9), smoothstep(.235, .20, length((e-g-vec2(-.27, .36))/vec2(1., 1.12)))); c = mix(c, vec3(1.3), smoothstep(.11, .08, length(e-g-vec2(.28, -.30))));
  float up = mix(1.25, -.30+.34*x*x, uBlink)-1.25*x*vS*uBlink*(1.-uBlink), lo = mix(-1.25, .30-.95*x*x, uHappy); vec3 fur = vec3(.745, .255, .05)*L*(.82+.3*texture2D(tD0, vE*.18).b); fur = mix(fur, vec3(.98, .87, .72)*L, smoothstep(-.45, -.95, e.x*vS)*.0);
  float lid = max(smoothstep(up-w, up+w, e.y), smoothstep(lo+w, lo-w, e.y)), ln = max(uBlink*smoothstep(.13+w, .13-w, abs(e.y-up)*1.05), uHappy*smoothstep(.13+w, .13-w, abs(e.y-lo)/(1.+1.1*abs(x)))); ln *= smoothstep(.86, .74, abs(x));
  c = mix(c, fur, lid); c = mix(c, vec3(.05, .022, .016), ln*step(.35, max(uBlink, uHappy)));
  gl_FragColor = vec4(c, 1.);
  gl_FragColor.rgb = tone(gl_FragColor.rgb);
}`;
export const depthVS = catVS;
export const depthFS = `void main(){ gl_FragColor = vec4(1.); }`;

/* ---------- lights, fire, snow ---------- */
export const glowVS = `
attribute vec3 iP; attribute vec2 iK; uniform float uT, uBulb, uGlow; varying vec2 vE; varying vec3 vCol; varying float vK, vI;
void main(){
  float k = iK.x, s = iK.y; vE = position.xy*2.; vK = k; vec3 c = k < .5 ? vec3(1., .62, .24) : k < 1.5 ? vec3(1., .30, .22) : k < 2.5 ? vec3(1., .86, .55) : k < 3.5 ? vec3(.36, .90, .56) : vec3(1., .52, .16);
  if (k > 5.) c = vec3(1., .60, .26); vCol = c; float ph = dot(iP, vec3(3.1, 5.7, 4.3)); vI = k < 5. ? (.82+.18*sin(uT*.8+ph))*uBulb : 1.;
  float R = k < 5. ? s*5.2 : k > 8.5 ? s*5.5 : k > 7.5 ? s*4.2 : k > 6.5 ? s*1.0 : s*2.6; if (k > 8.5) vI = .92+.08*sin(uT*7.+ph)*sin(uT*3.1+ph*2.);
  vec4 v = viewMatrix*modelMatrix*vec4(iP, 1.); v.xyz += normalize(-v.xyz)*(k < 5. ? s*1.6 : .1); v.xy += position.xy*2.*R; gl_Position = projectionMatrix*v;
}`;
export const glowFS = `
varying vec2 vE; varying vec3 vCol; varying float vK, vI; uniform float uGlow, uT, uDim;
void main(){
  float r = length(vE); if (r > 1.) discard; vec3 c; float f = 1.-r;
  if (vK < 5.) { float core = smoothstep(.215, .165, r); vec3 b = mix(vCol*1.05, vec3(1., .97, .86), smoothstep(.17, .02, length(vE-vec2(-.03, .04)))); c = b*core*mix(.8, 1., vI)+vCol*(1.-core)*(pow(f, 3.2)*.52)*vI*uGlow; }
  else if (vK > 8.5) { vec2 q = vE*vec2(1., .62)-vec2(.03*sin(uT*5.)*max(vE.y, 0.), -.03); float fl = smoothstep(.13, .05, length(vec2(q.x*(1.+max(0., q.y)*5.), q.y*.62))); c = mix(vec3(1., .55, .15), vec3(1., .95, .75), smoothstep(.2, -.1, q.y))*fl+vCol*pow(f, 3.)*.34*vI*uGlow; }
  else if (vK > 7.5) c = vCol*pow(f, 2.4)*.30*uGlow;
  else if (vK > 6.5) c = vec3(.75, .88, 1.)*(smoothstep(.80, .97, r)*smoothstep(1., .97, r)*.55+smoothstep(.13, .05, length(vE-vec2(-.42, .46)))*.8+.05);
  else c = vCol*pow(f, 2.6)*.34*uGlow;
  gl_FragColor = vec4(c*(1.-.55*uDim), 0.);
}`;
export const airVS = `attribute vec3 aP; attribute vec4 aK; varying vec2 vE; varying vec4 vK; void main(){ vE = position.xy*2.; vK = aK; vec4 v = viewMatrix*vec4(aP, 1.); v.xy += position.xy*2.*vec2(aK.y, aK.z); gl_Position = projectionMatrix*v; }`;
export const airFS = `varying vec2 vE; varying vec4 vK; uniform float uFire, uBulb; void main(){ float r = length(vE); if (r > 1.) discard; float f = 1.-r; f = f*f*(3.-2.*f); vec3 c = vK.x < .5 ? vec3(1., .42, .12)*uFire : vK.x < 1.5 ? vec3(1., .66, .34) : vec3(1., .70, .38)*uBulb; gl_FragColor = vec4(c*f*f*vK.w, 0.); }`;
export const beamVS = `varying vec2 vE; varying vec3 vP; void main(){ vE = uv; vP = position; gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.); }`;
export const beamFS = `varying vec2 vE; varying vec3 vP; uniform float uT; void main(){ float a = smoothstep(0., .16, vE.x)*smoothstep(1., .84, vE.x)*smoothstep(1.02, .55, vE.y)*smoothstep(.0, .05, vE.y); a *= .72+.28*sin(vE.x*17.+sin(uT*.21+vE.x*5.)*1.2); gl_FragColor = vec4(vec3(.40, .56, 1.)*a*.016, 0.); }`;
export const fireVS = `varying vec2 vE; varying float vS; uniform float uS; void main(){ vE = uv; vS = uS; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }`;
export const fireFS = `
varying vec2 vE; varying float vS; uniform float uT; uniform sampler2D tD1;
float n(vec2 p){ return texture2D(tD1, p).r; }
void main(){
  vec2 u = vec2(vE.x*2.-1., vE.y); float t = uT*.42+vS*7.; float w = (n(vec2(vE.x*.32+vS*.37, vE.y*.22-t*.30))-.5)*1.1+(n(vec2(vE.x*.75-vS*.2, vE.y*.45-t*.62))-.5)*.55; u.x += w*(.10+.75*u.y);
  float tongues = 0.; for (int i = 0; i < 5; i++){ float k = float(i), x = (k-2.)*.33+.05*sin(t*2.+k*2.1), h = (.62+.30*sin(k*2.4+vS*5.+t*1.7)*.5+.10*sin(t*5.3+k*1.7))*(1.-.34*abs(k-2.)/2.); float y = u.y/h, wd = .23*pow(max(0., 1.-y), .62)*(.55+1.1*smoothstep(0., .22, y)*(1.-y)+.35); tongues = max(tongues, smoothstep(wd, wd*.18, abs(u.x-x))*step(y, 1.)); }
  float a = tongues*smoothstep(.0, .05, u.y+.02), heat = tongues*(1.-u.y*.85); vec3 c = mix(vec3(.85, .16, .02), vec3(1., .46, .07), smoothstep(.15, .55, heat)); c = mix(c, vec3(1., .83, .38), smoothstep(.55, .95, heat));
  vec2 g = vec2(vE.x*9., vE.y*6.-uT*.9); vec2 id = floor(g); float sd = fract(sin(dot(id, vec2(12.9, 78.2))+vS)*43758.5); float sp = step(.93, sd)*smoothstep(.10, .0, length(fract(g)-.5-vec2(sin(uT*3.+sd*40.)*.2, 0.)))*(1.-vE.y);
  float al = a*.94; gl_FragColor = vec4(c*al+vec3(1., .55, .18)*sp, al);
}`;
export const snowVS = `
attribute vec4 iS; uniform float uT, uPx; varying float vA; varying vec2 vE;
void main(){
  #ifdef ROOM
  vec3 p = vec3(iS.x*34.-17., 0., iS.z*20.-17.);
  #else
  vec3 p = vec3(iS.x*40.-20., 0., iS.z*30.-20.);
  #endif
  float sp = .32+.30*iS.w; p.y = mod(iS.y*11.-uT*sp, 11.)-.4; p.x += sin(uT*.35+iS.w*40.)*.5; p.z += cos(uT*.28+iS.x*30.)*.35; vE = position.xy*2.;
  float s = .022+.034*fract(iS.w*7.3);
  #ifdef ROOM
  bool inside = abs(p.x) < 4.9 && p.z > -3.6 && (p.y < 4.6 || p.z > 2.2); vA = inside || p.z > 2.6 ? 0. : 1.;
  #else
  vA = smoothstep(2.2, 5., distance(p, cameraPosition));
  #endif
  vA *= smoothstep(-.4, .4, p.y)*(.55+.45*iS.w); vec4 v = viewMatrix*vec4(p, 1.); v.xy += position.xy*2.*s*step(.001, vA); gl_Position = projectionMatrix*v;
}`;
export const snowFS = `varying float vA; varying vec2 vE; void main(){ float r = length(vE); if (r > 1. || vA < .01) discard; float a = smoothstep(1., .35, r)*vA*.85; gl_FragColor = vec4(vec3(.90, .94, 1.)*a, a); }`;
export const sparkVS = `
attribute vec4 iS; uniform float uB, uSz; uniform vec3 uO; varying vec2 vE; varying float vA, vC;
void main(){ float a = iS.x*6.2832, t = uB; vec3 d = vec3(cos(a)*(.35+.65*iS.y), .75+.75*iS.z, sin(a)*.45*(.35+.65*iS.y)); vec3 p = uO+d*(1.-exp(-3.2*t))*uSz*1.05-vec3(0., 1.15*t*t*uSz*.75, 0.); vE = position.xy*2.; vC = iS.w; vA = smoothstep(0., .06, t)*smoothstep(1., .55, t);
  vec4 v = viewMatrix*vec4(p, 1.); float s = uSz*(.028+.030*fract(iS.w*9.))*vA, r = iS.w*30.+t*(3.+4.*iS.y); mat2 m = mat2(cos(r), sin(r), -sin(r), cos(r)); v.xy += m*position.xy*2.*s; gl_Position = projectionMatrix*v; }`;
export const sparkFS = `varying vec2 vE; varying float vA, vC; void main(){ float a = atan(vE.y, vE.x), r = length(vE)*(1.+.42*cos(a*5.)); float s = smoothstep(.92, .74, r); if (s < .02) discard; float k = fract(vC*5.); vec3 c = k < .3 ? vec3(.95, .72, .36) : k < .55 ? vec3(.80, .34, .36) : k < .8 ? vec3(.93, .56, .28) : vec3(.97, .93, .84); gl_FragColor = vec4(c*s*vA, s*vA); }`;

/* ---------- the rink: baked light, a mirror that is a little blurred, scratches of skates ---------- */
export const iceFS = `
varying vec3 vP, vN; varying vec2 vUv, vL; flat varying vec3 vA, vB, vW0, vW1; flat varying vec4 vG; uniform sampler2D tD0, tD1, tRest, tKey, tFire, tBulb, tRef; uniform vec4 uScale, uIce; uniform vec3 uKey, uFog; uniform float uFire, uBulb, uRefK; uniform mat4 uRefM;
${LIGHT}${SHADOW}
void main(){
  vec3 V = cameraPosition-vP; float dist = length(V); V /= dist; float nv = max(V.y, 0.), d = texture2D(tD1, vUv*1.3).r, f = texture2D(tD0, vP.xz*.9).b;
  vec3 rest = texture2D(tRest, vL).rgb; rest *= rest*uScale.x; vec3 k = vec3(texture2D(tKey, vL).r, texture2D(tFire, vL).r, texture2D(tBulb, vL).r); k *= k*uScale.yzw; float sh = castSh(vP), ao = contact(vP, vec3(0., 1., 0.));
  vec3 L = (rest+BULBC*k.z*uBulb+FIREC*k.y*uFire)*ao+KEYC*k.x*sh; vec2 q = (vP.xz-uIce.xy)/uIce.zw; float edge = smoothstep(.70, 1.02, length(q)), sc = 0.;
  for (int i = 0; i < 9; i++){ float a = float(i)*2.4, r = .55+.17*mod(a*1.7, 5.); vec2 c = uIce.xy+vec2(cos(a), sin(a)*.62)*(1.0+.12*float(i)); float w = fwidth(vP.x)*.8+.004, e = abs(length(vP.xz-c)-r); sc += smoothstep(w+.004, w*.3, e)*smoothstep(-.3, .5, sin(atan(vP.z-c.y, vP.x-c.x)*1.5+a))*.5; }
  sc *= .4+.8*f; vec3 alb = mix(vec3(.30, .46, .60), vec3(.62, .76, .86), d*.55+edge*.6+sc*.35);
  vec3 r = vec3(.05, .09, .2); if (uRefK > 0.) { vec4 p = uRefM*vec4(vP, 1.); vec2 u = p.xy/p.w+(vec2(d, f)-.5)*vec2(.012, .02); r = vec3(0.); float s = .010; for (int i = 0; i < 6; i++){ float t = float(i)-2.5; vec3 x = textureLod(tRef, u+vec2(mod(float(i), 2.)*.004-.002, t*s), 0.).rgb; r += x*x; } r *= .5; }
  float F = (.13+.80*pow(1.-nv, 3.2))*(1.-.55*edge)*(1.-.4*min(sc, 1.)); vec3 c = alb*L*(1.-F*.8)+r*vec3(.86, .95, 1.05)*F+vec3(.9, .96, 1.)*sc*L*.10;
  vec3 K = normalize(uKey-vP), R = reflect(-V, normalize(vec3((d-.5)*.05, 1., (f-.5)*.05))); c += KEYC*k.x*sh*pow(max(dot(R, K), 0.), 60.)*.5;
  float far = smoothstep(3.6, 34., min(length(vP.xz*vec2(.8, 1.)), dist))*.80; c = mix(c, uFog, far*far*(3.-2.*far)); gl_FragColor = vec4(tone(c), 1.);
}`;
/* clock hands, notes of the song, snow from under the skis, a warm glow */
export const handVS = `varying vec3 vN, vP; void main(){ vec4 w = modelMatrix*vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix)*normal; gl_Position = projectionMatrix*viewMatrix*w; }`;
export const handFS = `varying vec3 vN, vP; uniform vec3 uCol, uKey; uniform float uA;${LIGHT} void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition-vP), K = normalize(uKey-vP), R = reflect(-V, N); vec3 L = vec3(.42, .40, .42)*(.75+.25*N.y)+KEYC*max(dot(N, K), 0.)*.75; vec3 c = uCol*L+KEYC*pow(max(dot(R, K), 0.), 24.)*.18+vec3(.4, .5, .8)*pow(1.-max(dot(N, V), 0.), 3.)*.05; gl_FragColor = vec4(tone(c)*uA, uA); }`;
export const noteVS = `
attribute vec4 iS; uniform float uT, uOn; uniform vec3 uO; varying vec2 vE; varying float vA, vC;
void main(){ float t = fract(uT*.16+iS.x), a = iS.y*6.28; vec3 p = uO+vec3((iS.y-.5)*1.1+sin(uT*1.1+a)*.10, .25+t*1.05, (iS.z-.5)*.3); vE = position.xy*2.; vC = iS.w; vA = smoothstep(0., .15, t)*smoothstep(1., .65, t)*uOn; float r = sin(uT*1.7+a)*.22, s = .085+.03*iS.z; vec4 v = viewMatrix*vec4(p, 1.); v.xy += mat2(cos(r), sin(r), -sin(r), cos(r))*position.xy*2.*s*(.6+.4*vA); gl_Position = projectionMatrix*v; }`;
export const noteFS = `varying vec2 vE; varying float vA, vC; float el(vec2 p, vec2 c, vec2 r){ p -= c; p = mat2(.94, -.34, .34, .94)*p; return length(p/r)-1.; }
void main(){ vec2 e = vE; float w = fwidth(e.x)*1.5, d; if (vC < .5) d = max(-1., min(el(e, vec2(-.22, -.62), vec2(.27, .20))*.2, max(abs(e.x-.0)-.055, abs(e.y-.05)-.68))); else d = min(min(el(e, vec2(-.50, -.60), vec2(.25, .19))*.2, el(e, vec2(.42, -.45), vec2(.25, .19))*.2), min(max(abs(e.x+.30)-.05, abs(e.y-.02)-.62), min(max(abs(e.x-.62)-.05, abs(e.y-.16)-.62), max(abs(e.x-.16)-.50, abs(e.y-.70-.15*(e.x-.16))-.11))));
  if (vC < .5) d = min(d, max(max(abs(length(e-vec2(.0, .20))-.50)-.07, -e.x), .12-e.y)); float a = smoothstep(w, -w*.2, d)*vA; if (a < .01) discard; float k = fract(vC*7.); vec3 c = k < .3 ? vec3(.95, .74, .40) : k < .6 ? vec3(.88, .42, .44) : k < .8 ? vec3(.96, .62, .34) : vec3(.97, .94, .86); gl_FragColor = vec4(c*a, a); }`;
export const puffVS = `
attribute vec4 iA, iB; uniform float uT; varying vec2 vE; varying float vA; void main(){ float t = (uT-iA.w)/(.45+.35*iB.w); vE = position.xy*2.; vA = t > 0. && t < 1. ? (1.-t)*.75 : 0.; vec3 p = iA.xyz+iB.xyz*t*.8-vec3(0., .55*t*t, 0.); vec4 v = viewMatrix*vec4(p, 1.); v.xy += position.xy*2.*(.03+.10*t)*(.6+iB.w*.6)*step(.001, vA); gl_Position = projectionMatrix*v; }`;
export const puffFS = `varying vec2 vE; varying float vA; void main(){ float r = length(vE); if (r > 1. || vA < .01) discard; float a = pow(1.-r, 1.4)*vA; gl_FragColor = vec4(vec3(.86, .90, 1.)*a, a); }`;
export const haloVS = `uniform vec3 uO; uniform float uR; varying vec2 vE; void main(){ vE = position.xy*2.; vec4 v = viewMatrix*vec4(uO, 1.); v.xy += position.xy*2.*uR; gl_Position = projectionMatrix*v; }`;
export const haloFS = `varying vec2 vE; uniform vec3 uCol; uniform float uG; void main(){ float r = length(vE); if (r > 1.) discard; float f = 1.-r; gl_FragColor = vec4(uCol*f*f*(3.-2.*f)*f*uG, 0.); }`;

/* ---------- the children: every point knows only the number of its colour, the palette is the child's own ---------- */
export const kidVS = `
attribute vec4 aC; attribute vec2 aX; attribute vec4 aI, aW; uniform vec3 uLo, uSz; uniform mat4 uB[15]; uniform vec3 uPal[14], uPal2[14]; uniform float uShells, uLen, uSway, uBrow; uniform vec2 uWind;
varying vec3 vP, vN, vO, vON; varying vec3 vA, vB; varying float vH, vAo, vMx; varying vec2 vUv; flat varying float vKind;
void main(){
  vec3 p = uLo+position*uSz, n = normalize(normal); vO = p; vON = n; vH = 0.; int s = int(aC.x*255.+.5); float ln = aX.x*2.-1.;       // ln: -1 an eyebrow, 0..1 hanging loose or length of the fur
  vA = uPal[s]*aC.y*1.25; vB = uPal2[s]*aC.y*1.25; vMx = aC.z; vAo = aC.w; vKind = floor(aX.y*255.+.5);
  if (ln < -.5) { p.y += uBrow*.020; p.z -= uBrow*.004; }
  #ifdef FUR
  vH = (float(gl_InstanceID)+1.)/uShells;
  #else
  else if (ln > 0.) { p.x += uSway*.10*ln*ln; p.z += uWind.y*.09*ln*ln+abs(uSway)*.02*ln; p.y += (abs(uSway)*.02+max(0., -uWind.y)*.05)*ln*ln; }
  #endif
  mat4 sk = uB[int(aI.x+.5)]*aW.x+uB[int(aI.y+.5)]*aW.y+uB[int(aI.z+.5)]*aW.z+uB[int(aI.w+.5)]*aW.w; p = (sk*vec4(p, 1.)).xyz; n = normalize(mat3(sk)*n);
  #ifdef FUR
  p += n*vH*uLen*max(ln, 0.); p.y -= vH*vH*uLen*.22;
  #endif
  vec4 w = modelMatrix*vec4(p, 1.); vP = w.xyz; vN = mat3(modelMatrix)*n; vUv = uv*8.; gl_Position = projectionMatrix*viewMatrix*w;
}`;
export const kidFS = `
varying vec3 vP, vN, vO, vON; varying vec3 vA, vB; varying float vH, vAo, vMx; varying vec2 vUv; flat varying float vKind; uniform sampler2D tD0, tFur; uniform vec3 uRim;
${LIGHT}${CATLIGHT}${CAST}
void main(){
  vec3 a = abs(vON); vec2 q = a.z > max(a.x, a.y) ? vO.xy : (a.x > a.y ? vO.zy : vO.xz); float px = max(length(dFdx(vO)), length(dFdy(vO))); vec3 N = normalize(vN), V = normalize(cameraPosition-vP), K = normalize(uKey-vP), alb; float gl = 0., bump = 0., k, mx = vMx;
  if (vKind == 5.) { float t = vUv.y/3.42, z = abs(fract(vUv.x)*2.-1.), w = fwidth(t)+.004; mx = max(smoothstep(.034+w, .034-w, abs(t-.30-.11*(z-.5))), max(smoothstep(.014+w, .014-w, abs(t-.43)), smoothstep(.014+w, .014-w, abs(t-.17)))); }
  else if (vKind == 6.) { float t = vUv.y/3.42, w = fwidth(t)*8.+.02; mx = smoothstep(-w, w, sin(t*25.-1.2)-.1)*step(t, .92); }
  else if (vKind != 2.) { float w = fwidth(mx)*.7+.001; mx = smoothstep(.5-w, .5+w, mx); }
  alb = mix(vA, vB, mx);
  #ifdef FUR
  vec4 fr = textureLod(tFur, q*4.4, max(0., log2(px*4.4*256.)-.6)); if (fr.r < vH*.94) discard; alb *= (.70+.42*vH)*(.90+.22*fr.g);
  #else
  if (vKind == 1. || vKind == 5. || vKind == 6.) { k = texture2D(tD0, vUv).g; alb *= .66+.52*k; bump = k*.0035; }
  else if (vKind == 2.) { k = textureLod(tD0, q*1.6, max(0., log2(px*1.6*1024.))).b; alb *= .965+.07*k; gl = .10; }
  else if (vKind == 3.) { k = textureLod(tD0, q*2.4, max(0., log2(px*2.4*1024.))).b; alb *= .92+.14*k; gl = .55; }
  else if (vKind == 4.) { k = textureLod(tD0, vec2(q.x*7., q.y*1.2), max(0., log2(px*7.*1024.))).b; alb *= .74+.46*k; gl = .16; bump = k*.0016; }
  else if (vKind == 7.) { k = textureLod(tD0, q*1.3, max(0., log2(px*1.3*1024.))).b; alb *= .90+.14*k; bump = k*.003; }
  else { k = textureLod(tD0, q*2.6, max(0., log2(px*2.6*1024.))).b; alb *= .84+.30*k; bump = k*.0012; }
  if (bump > 0.) { float h = bump; vec3 dx = dFdx(vP), dy = dFdy(vP), r1 = cross(dy, N), r2 = cross(N, dx); float det = dot(dx, r1); vec3 g = sign(det)*(dFdx(h)*r1+dFdy(h)*r2); N = normalize(abs(det)*N-g*smoothstep(.0045, .0015, px)); }
  #endif
  float ao = vAo, nv = max(dot(N, V), 0.), nk = dot(N, K), kl = max(0., (nk+.20)/1.20), sh = uKeyV > .02 ? mix(1., castSh(vP+normalize(vN)*.035), smoothstep(-.1, .25, nk)) : 1.; sh = mix(sh, 1., .22);
  vec3 L = around(N)*mix(ao, 1., .10)+KEYC*uKeyV*kl*sh*mix(ao, 1., .35); vec3 c = alb*L;
  float skin = vKind == 2. ? 1. : 0.; c += alb*vec3(1., .42, .25)*(.05+.13*skin)*uKeyV*smoothstep(.55, .0, abs(nk-.02))*ao;                               // light that goes through cheeks and wool
  c += (alb*.6+.05)*around(-V*.35+N)*pow(1.-nv, 3.)*1.4*ao; vec3 R = reflect(-V, N); c += uRim*pow(1.-nv, 2.6)*smoothstep(-.35, .55, dot(N, normalize(vec3(.35, .5, -.8))))*(alb*.7+.10)*mix(ao, 1., .3);          // moonlight on the edges
  if (gl > 0.) c += gl*(.35*KEYC*uKeyV*sh*pow(max(dot(R, K), 0.), mix(10., 34., gl))*(1.+gl)+around(R)*(.05+.5*pow(1.-nv, 4.))*.6*ao);
  gl_FragColor = vec4(c, 1.);
  gl_FragColor.rgb = tone(gl_FragColor.rgb);
}`;
/* eyes and mouth: two shallow lenses and a patch, painted here */
export const faceVS = `attribute float aK; uniform vec3 uLo, uSz; varying vec3 vP, vN; varying vec2 vE; flat varying float vK;
void main(){ vec3 p = uLo+position*uSz; vec4 w = modelMatrix*vec4(p, 1.); vP = w.xyz; vN = mat3(modelMatrix)*normalize(normal); vE = uv; vK = aK; gl_Position = projectionMatrix*viewMatrix*w; }`;
export const faceFS = `
varying vec3 vP, vN; varying vec2 vE; flat varying float vK; uniform float uBlink, uHappy, uMouth, uSmile, uRound; uniform vec2 uLook; uniform vec3 uIris, uPal[14]; uniform sampler2D tD0;
${LIGHT}${CATLIGHT}${CAST}
void main(){
  vec2 e = vE; float r = length(e); if (r > 1.) discard; vec3 N = normalize(vN), V = normalize(cameraPosition-vP), K = normalize(uKey-vP); float nk = dot(N, K), al = 1., sh = mix(1., castSh(vP+N*.035), .78); vec3 L = around(N)+KEYC*uKeyV*max(0., (nk+.20)/1.20)*sh, c, skin = uPal[0]; float w = fwidth(e.y)*1.1+.008;
  if (abs(vK-.5) < .2) {                                                                       // the mouth
    float W = mix(.70, .40, uRound*uMouth), x = e.x/W, up = mix(-.10, -.34, uSmile)+mix(-.10, .52, uSmile)*x*x*(1.-.35*uMouth), op = uMouth*(.95+.25*uRound), top = up+op*mix(.10, .42, uRound)*sqrt(max(0., 1.-x*x)), bot = up-op*mix(.80, .52, uRound)*sqrt(max(0., 1.-x*x));
    float line = smoothstep(.105+w, .105-w, abs(e.y-up)*(1.+.8*x*x))*smoothstep(1.02, .90, abs(x)), hole = smoothstep(-w, w, top-e.y)*smoothstep(-w, w, e.y-bot)*step(abs(x), 1.), rimd = hole*(1.-smoothstep(.02, .09, min(top-e.y, e.y-bot))); al = max(line, hole); if (al < .02) discard;
    vec3 in_ = vec3(.23, .030, .034); in_ = mix(in_, vec3(.74, .22, .20), smoothstep(.02, -.02, length((e-vec2(0., bot+.02))/vec2(W*.62, op*.42+.001))-1.)); in_ = mix(in_, vec3(.93, .90, .86), smoothstep(-w, w, e.y-(top-op*.24))*step(.25, uMouth)*(1.-uRound)*smoothstep(.96, .86, abs(x)));
    c = mix(vec3(.33, .085, .075), in_, hole*smoothstep(.05, .20, uMouth)); c = mix(c, vec3(.24, .05, .045), rimd*.8); c *= .30+L*.85;
  } else {
    float sd = vK < .5 ? -1. : 1., x = e.x*sd; vec2 q = e-uLook*vec2(.20, .14)-vec2(-sd*.05, -.02); float ri = length(q/vec2(.76, .80)), rp = length(q/vec2(.47, .52));
    vec3 ir = mix(uIris*1.9+.03, uIris*.55, smoothstep(-.55, .45, q.y)); ir *= .86+.28*texture2D(tD0, vec2(atan(q.y, q.x)*1.2, ri*.25)).r; ir *= smoothstep(1.06, .80, ri)*.8+.2;
    c = mix(vec3(.93, .91, .88), ir, smoothstep(1.03, .97, ri)); c = mix(c, vec3(.012, .010, .014), smoothstep(1.+w*2., 1.-w*2., rp)); c *= mix(.44, 1., smoothstep(.98, .28, e.y)); c *= .34+L*.95;
    vec2 g = uLook*.08; c = mix(c, vec3(1.9), smoothstep(.225, .19, length(e-g-vec2(-.22, .30)))); c = mix(c, vec3(1.15), smoothstep(.10, .07, length(e-g-vec2(.24, -.26)))); c = mix(c, vec3(.42, .20, .15)*(.3+L*.8), smoothstep(.87, .97, r)*smoothstep(.35, -.1, e.y));
    float lazy = .80-.42*x*x+.10*x, up = mix(lazy, -.36+.34*x*x, uBlink), lo = mix(-1.25, .20-.85*x*x, uHappy); vec3 lidc = skin*L*(.95+.05*texture2D(tD0, vE*.18).b);
    float lid = max(max(smoothstep(up-w, up+w, e.y), smoothstep(lo+w, lo-w, e.y)), smoothstep(.5, .9, uHappy)), ln = max(smoothstep(.5, .1, uHappy)*smoothstep(.095+w, .095-w, abs(e.y-up-.02)), uHappy*smoothstep(.13+w, .13-w, abs(e.y-lo)/(1.+1.1*abs(x)))); ln *= smoothstep(.98, .90, abs(x)); c = mix(c, lidc, lid); c = mix(c, vec3(.060, .028, .024)*(.5+L*.6), ln); al = smoothstep(1., 1.-fwidth(r)*1.5, r);
  }
  gl_FragColor = vec4(tone(c), al);
}`;

/* ---------- presents and the things in them: the materials of the town, but the light is live, because they fly and turn ---------- */
export const toyVS = `
attribute vec4 aM; uniform vec3 uLo, uSz; uniform sampler2D tMat; varying vec3 vP, vN; varying vec2 vUv; varying float vAo; flat varying vec3 vA, vB, vW0, vW1; flat varying vec4 vG;
void main(){
  int m = int(aM.x+.5); vec4 a = texelFetch(tMat, ivec2(0, m), 0), b = texelFetch(tMat, ivec2(1, m), 0), c = texelFetch(tMat, ivec2(2, m), 0); float tint = aM.y/200., k = a.w; vA = a.rgb*tint; vB = b.rgb*tint; vW0 = vec3(k == 0., k == 1., k == 2.); vW1 = vec3(k == 3., k == 4., k == 5.); vG = vec4(b.w, c.x, c.y, k); vAo = aM.z*aM.z/65025.;
  vec4 w = modelMatrix*vec4(uLo+position*uSz, 1.); vP = w.xyz; vN = mat3(modelMatrix)*normal; vUv = uv/512.; gl_Position = projectionMatrix*viewMatrix*w;
}`;
export const toyFS = `
varying vec3 vP, vN; varying vec2 vUv; varying float vAo; flat varying vec3 vA, vB, vW0, vW1; flat varying vec4 vG; uniform sampler2D tD0, tD1; uniform vec3 uRim; uniform float uEm;
${LIGHT}${CATLIGHT}${CAST}
void main(){
  vec3 N = normalize(vN), V = normalize(cameraPosition-vP), K = normalize(uKey-vP); float d = dot(texture2D(tD0, vUv).rgb, vW0)+dot(texture2D(tD1, vUv).rgb, vW1), nv = max(dot(N, V), 0.), nk = dot(N, K), kl = max(0., (nk+.12)/1.12), ao = vAo; vec3 alb = mix(vA, vB, d);
  float sh = uKeyV > .02 ? mix(1., castSh(vP+N*.02), smoothstep(-.1, .2, nk)) : 1.; vec3 L = around(N)*ao+KEYC*uKeyV*kl*sh*mix(ao, 1., .35), c = alb*L;
  c += alb*L*vG.y*.9*pow(1.-nv, 2.6); c += uRim*pow(1.-nv, 2.6)*smoothstep(-.35, .55, dot(N, normalize(vec3(.35, .5, -.8))))*(alb*.7+.10)*ao;
  if (vG.x > .05) {
    vec3 R = reflect(-V, N), S = mix(vec3(1.), clamp(vB*1.7, 0., 1.4), .55*step(.5, vG.x)), Q = normalize(vec3(.62, .55, .56)); float g = vG.x, F = .05+.95*pow(1.-nv, 5.);
    vec3 env = around(R)*1.15+vec3(.06, .05, .05); float met = step(.5, vB.g/max(vB.r, .01))*step(vB.b/max(vB.r, .01), .62)*step(.8, g); c = mix(c, c*.72, met); c += S*ao*(env*mix(F, 1., .30*met)*g*1.1+KEYC*uKeyV*sh*(smoothstep(.93, .97, dot(R, K))*.9*g*g+pow(max(dot(R, K), 0.), mix(8., 60., g))*.30*g)+vec3(.55, .68, 1.)*smoothstep(.90, .96, dot(R, Q))*.30*g*g);
  }
  c += vA*vG.z*uEm; gl_FragColor = vec4(tone(c), 1.);
}`;
/* the shine round the lamps of the string */
export const lampVS = `attribute vec3 iP; attribute vec2 iK; uniform float uT; varying vec2 vE; varying vec3 vCol; void main(){ float k = iK.x; vE = position.xy*2.; vCol = (k < .5 ? vec3(1., .20, .14) : k < 1.5 ? vec3(1., .66, .20) : k < 2.5 ? vec3(.24, .86, .44) : k < 3.5 ? vec3(.30, .56, 1.) : vec3(1., .46, .14))*(.70+.30*sin(uT*2.6+k*2.1+iP.y*5.)); float s = length(modelMatrix[0].xyz); vec4 v = viewMatrix*modelMatrix*vec4(iP, 1.); v.xyz += normalize(-v.xyz)*.06*s; v.xy += position.xy*2.*iK.y*3.6*s; gl_Position = projectionMatrix*v; }`;
export const lampFS = `varying vec2 vE; varying vec3 vCol; void main(){ float r = length(vE); if (r > 1.) discard; float f = 1.-r; gl_FragColor = vec4(vCol*(pow(f, 2.6)*.55+pow(f, 7.)*.6), 0.); }`;
/* quiet place behind the thing that is shown: the tree steps back, a little warm light comes round it */
export const calmFS = `varying vec2 vE; uniform vec3 uCol; uniform float uG; void main(){ float r = length(vE); if (r > 1.) discard; float a = .80*smoothstep(1., .30, r); gl_FragColor = vec4(vec3(.030, .034, .085)*a+uCol*smoothstep(1., .25, r)*smoothstep(.10, .55, r)*.13, a)*uG; }`;
/* soft dark spots under the boxes */
export const blotVS = `attribute vec4 iP; varying vec2 vE; void main(){ vE = position.xy*2.; gl_Position = projectionMatrix*viewMatrix*vec4(iP.x+vE.x*iP.w, iP.y, iP.z-vE.y*iP.w, 1.); }`;
export const blotFS = `varying vec2 vE; void main(){ float r = max(length(max(abs(vE)-.36, 0.))/.64, 0.); if (r > 1.) discard; float f = 1.-r; gl_FragColor = vec4(0., 0., 0., f*f*(3.-2.*f)*.62); }`;
/* fireworks: up to four flowers of sparks; uF = place and start of each, every spark draws a short line behind it */
export const fwVS = `
attribute vec4 iS; uniform vec4 uF[4]; uniform vec3 uFC[4]; uniform float uT, uFR; varying vec2 vE; varying vec3 vCol; varying float vA;
vec3 at(vec3 d, float t){ return d*(1.-exp(-2.7*t))*uFR-vec3(0., .20*t*t*uFR, 0.); }
void main(){
  int b = int(iS.x+.5); vec4 F = uF[b]; float t = (uT-F.w)/(1.+.25*iS.w), h = 2.*iS.z-1., a = iS.y*6.2832, q = sqrt(1.-h*h); vec3 d = vec3(q*cos(a), h, q*sin(a)*.6)*(.80+.25*fract(iS.w*7.)); vE = vec2(position.x*2., position.y+.5);
  vA = t > 0. && t < 1.9 ? smoothstep(1.9, .7, t)*(t > .9 ? .55+.45*sin(uT*22.+iS.w*60.) : 1.) : 0.; vCol = mix(uFC[b], vec3(1., .93, .78), .35*fract(iS.w*13.));
  vec4 v0 = viewMatrix*vec4(F.xyz+at(d, max(0., t)), 1.), v1 = viewMatrix*vec4(F.xyz+at(d, max(0., t-.13)), 1.); vec2 e = v0.xy-v1.xy; float l = length(e); e = l > 1e-5 ? e/l : vec2(0., 1.); float w = .0085*(1.+uFR)*step(.001, vA);
  vec4 v = mix(v1, v0, vE.y); v.xy += vec2(e.y, -e.x)*vE.x*w+e*(vE.y*2.-1.)*w; gl_Position = projectionMatrix*v;
}`;
export const fwFS = `varying vec2 vE; varying vec3 vCol; varying float vA; void main(){ float x = 1.-abs(vE.x), y = vE.y; if (vA < .01) discard; float a = x*smoothstep(0., .9, y)*smoothstep(1.03, .94, y); gl_FragColor = vec4((vCol*a*1.5+vec3(1., .95, .85)*pow(x, 3.)*smoothstep(.72, .92, y)*smoothstep(1.02, .95, y)*.8)*vA, 0.); }`;
