/* All surfaces of the town share these programs. Light of the room is baked (four parts: rest, key lamp, fire, garlands),
   so the graphics card only mixes it; the cat is lit live from probes baked at each of its places. */
export const LIGHT = `
/* AgX film curve with a little contrast, straight to the screen */
uniform float uExp; uniform vec3 uVg;
vec3 tone(vec3 c){
  vec2 vq = gl_FragCoord.xy*uVg.xy-.5; c *= 1.-uVg.z*smoothstep(.10, .62, dot(vq, vq)*1.25);
  c = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104)*max(c*uExp, vec3(1e-6));
  c = clamp((log2(c)+12.47393)/16.5, 0., 1.); vec3 a = c*c, b = a*a; c = 15.5*b*a-40.14*b*c+31.96*b-6.868*a*c+.4298*a+.1191*c-.00232;
  c = pow(max(c, 0.), vec3(1.34)); float l = dot(c, vec3(.2126, .7152, .0722)); c = l+1.04*(c-l);
  return clamp(mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116)*c, 0., 1.);
}
const vec3 KEYC = vec3(1.0, .82, .60), FIREC = vec3(1.0, .36, .085), BULBC = vec3(1.0, .60, .27);
`;
const SHADOW = `
uniform mat4 uSh; uniform highp sampler2DShadow tSh; uniform vec4 uCat; uniform vec2 uCatK;   // place of the cat, size of its contact shadow; strength of contact, strength of cast shadow
float castSh(vec3 P){
  #if TAPS > 0
  vec4 q = uSh*vec4(P, 1.); q.xyz /= q.w; vec2 a = abs(q.xy-.5);
  if (max(a.x, a.y) > .48 || q.z > 1. || q.z < 0.) return 1.;
  float s = 0., r = 6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  for (int i = 0; i < TAPS; i++){ float k = float(i)+.5, t = r+k*2.39996; s += texture(tSh, vec3(q.xy+vec2(cos(t), sin(t))*sqrt(k/float(TAPS))*.021, q.z-.0016)); }
  return mix(1., s/float(TAPS), uCatK.y*smoothstep(.48, .40, max(a.x, a.y)));
  #else
  return 1.;
  #endif
}
uniform vec4 uBody[2];                                                                      // body and head of the cat: they also stand in the way of the fire
float fireSh(vec3 P){ const vec3 F = vec3(.15, .56, -2.10); vec3 d = P-F; float l = length(d), o = 1.; d /= l; for (int i = 0; i < 2; i++){ vec4 b = uBody[i]; float t = dot(b.xyz-F, d); if (t > .05 && t < l+b.w*.3) { float h = length(F+d*t-b.xyz), s = .05+.30*max(0., l-t)/t; o *= mix(1., smoothstep(b.w-s, b.w+s, h), smoothstep(-b.w*.3, b.w*.7, l-t)); } } return o; }
float contact(vec3 P, vec3 N){ vec3 d = P-uCat.xyz; float r = length(d.xz)/uCat.w; return 1.-uCatK.x*smoothstep(1.15, .3, r)*smoothstep(.42, .0, abs(d.y))*smoothstep(-.3, .6, N.y+.45); }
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
${LIGHT}${SHADOW}
void main(){
  vec3 N = normalize(vN), V = normalize(cameraPosition-vP); float d = dot(texture2D(tD0, vUv).rgb, vW0)+dot(texture2D(tD1, vUv).rgb, vW1);
  vec3 alb = mix(vA, vB, d);
  #ifdef LM
  vec3 rest = texture2D(tRest, vL).rgb; rest *= rest*uScale.x; vec3 kfb = vec3(texture2D(tKey, vL).r, texture2D(tFire, vL).r, texture2D(tBulb, vL).r); kfb *= kfb*uScale.yzw;
  #else
  vec3 rest = vRest, kfb = vKFB;
  #endif
  float sh = kfb.x > .004 ? castSh(vP) : 1., ao = contact(vP, N);
  if (kfb.y > .01) kfb.y *= mix(1., fireSh(vP), .85)*mix(1., .30, smoothstep(-2.06, -2.30, vP.z)*step(abs(vP.x-.15), .72)*step(vP.y, 1.3));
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
  float far = smoothstep(3.6, 34., length(vP.xz*vec2(.8, 1.)))*.80; c = mix(c, uFog, far*far*(3.-2.*far));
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
  vec4 v = viewMatrix*vec4(iP, 1.); v.xyz += normalize(-v.xyz)*(k < 5. ? s*1.6 : .1); v.xy += position.xy*2.*R; gl_Position = projectionMatrix*v;
}`;
export const glowFS = `
varying vec2 vE; varying vec3 vCol; varying float vK, vI; uniform float uGlow, uT;
void main(){
  float r = length(vE); if (r > 1.) discard; vec3 c; float f = 1.-r;
  if (vK < 5.) { float core = smoothstep(.215, .165, r); vec3 b = mix(vCol*1.05, vec3(1., .97, .86), smoothstep(.17, .02, length(vE-vec2(-.03, .04)))); c = b*core*mix(.8, 1., vI)+vCol*(1.-core)*(pow(f, 3.2)*.52)*vI*uGlow; }
  else if (vK > 8.5) { vec2 q = vE*vec2(1., .62)-vec2(.03*sin(uT*5.)*max(vE.y, 0.), -.03); float fl = smoothstep(.13, .05, length(vec2(q.x*(1.+max(0., q.y)*5.), q.y*.62))); c = mix(vec3(1., .55, .15), vec3(1., .95, .75), smoothstep(.2, -.1, q.y))*fl+vCol*pow(f, 3.)*.34*vI*uGlow; }
  else if (vK > 7.5) c = vCol*pow(f, 2.4)*.30*uGlow;
  else if (vK > 6.5) c = vec3(.75, .88, 1.)*(smoothstep(.80, .97, r)*smoothstep(1., .97, r)*.55+smoothstep(.13, .05, length(vE-vec2(-.42, .46)))*.8+.05);
  else c = vCol*pow(f, 2.6)*.34*uGlow;
  gl_FragColor = vec4(c, 0.);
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
  vec3 p = vec3(iS.x*34.-17., 0., iS.z*20.-17.); float sp = .32+.30*iS.w; p.y = mod(iS.y*11.-uT*sp, 11.)-.4; p.x += sin(uT*.35+iS.w*40.)*.5; p.z += cos(uT*.28+iS.x*30.)*.35; vE = position.xy*2.;
  float s = .022+.034*fract(iS.w*7.3); bool inside = abs(p.x) < 4.9 && p.z > -3.6 && (p.y < 4.6 || p.z > 2.2); vA = inside || p.z > 2.6 ? 0. : smoothstep(-.4, .4, p.y)*(.55+.45*iS.w); vec4 v = viewMatrix*vec4(p, 1.); v.xy += position.xy*2.*s*step(.001, vA); gl_Position = projectionMatrix*v;
}`;
export const snowFS = `varying float vA; varying vec2 vE; void main(){ float r = length(vE); if (r > 1. || vA < .01) discard; float a = smoothstep(1., .35, r)*vA*.85; gl_FragColor = vec4(vec3(.90, .94, 1.)*a, a); }`;
export const sparkVS = `
attribute vec4 iS; uniform float uB, uSz; uniform vec3 uO; varying vec2 vE; varying float vA, vC;
void main(){ float a = iS.x*6.2832, t = uB; vec3 d = vec3(cos(a)*(.35+.65*iS.y), .75+.75*iS.z, sin(a)*.45*(.35+.65*iS.y)); vec3 p = uO+d*(1.-exp(-3.2*t))*uSz*1.05-vec3(0., 1.15*t*t*uSz*.75, 0.); vE = position.xy*2.; vC = iS.w; vA = smoothstep(0., .06, t)*smoothstep(1., .55, t);
  vec4 v = viewMatrix*vec4(p, 1.); float s = uSz*(.028+.030*fract(iS.w*9.))*vA, r = iS.w*30.+t*(3.+4.*iS.y); mat2 m = mat2(cos(r), sin(r), -sin(r), cos(r)); v.xy += m*position.xy*2.*s; gl_Position = projectionMatrix*v; }`;
export const sparkFS = `varying vec2 vE; varying float vA, vC; void main(){ float a = atan(vE.y, vE.x), r = length(vE)*(1.+.42*cos(a*5.)); float s = smoothstep(.92, .74, r); if (s < .02) discard; float k = fract(vC*5.); vec3 c = k < .3 ? vec3(.95, .72, .36) : k < .55 ? vec3(.80, .34, .36) : k < .8 ? vec3(.93, .56, .28) : vec3(.97, .93, .84); gl_FragColor = vec4(c*s*vA, s*vA); }`;
