/* shaders.js — GLSL building blocks for materials.js (injected into three's standard material, r187). */

export const BODIES = 4, PARTS = 6;            // contact shadows: up to 4 people, 6 spheres each

/** functions every runtime material may use */
export const COMMON = /* glsl */`
uniform vec4 uBody[${BODIES * PARTS}]; uniform vec4 uBound[${BODIES}]; uniform float uTime;
#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
  #ifdef SOFT_SHADOW
    uniform highp sampler2D tKeyDepth; uniform vec4 uKeyLens; /* near, far, radius of the lamp (m), texels per metre at distance 1 */
    float lensZ( float inv ) { return uKeyLens.x * uKeyLens.y / ( uKeyLens.y - ( 1. - inv ) * ( uKeyLens.y - uKeyLens.x ) ); }
  #endif
  /* soft shadow of the key light; spread 1 = sharp enough for a face, larger = softer */
  float keyShadow( float spread ) {
    if ( ! receiveShadow ) return 1.;
    vec4 c = vSpotLightCoord[ 0 ]; if ( c.w <= 0. ) return 1.; c.xyz /= c.w; SpotLightShadow s = spotLightShadows[ 0 ]; float zr = c.z; c.z += s.shadowBias;
    if ( c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1. ) return 1.;
    vec2 texel = 1. / s.shadowMapSize; float r = s.shadowRadius * spread, phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
    #ifdef SOFT_SHADOW
      /* look for what stands in the way: the farther the blocker, the softer the edge */
      float z = lensZ( 1. - zr ), sum = 0., cnt = 0.;
      for ( int i = 0; i < 8; i ++ ) { float b = texture( tKeyDepth, c.xy + vogelDiskSample( i, 8, phi ) * texel * min( uKeyLens.z * uKeyLens.w / z * .4 * spread, 60. ) ).r; if ( b > 1. - zr + .0012 && b < .9995 ) { sum += lensZ( b ); cnt += 1.; } }
      if ( cnt < .5 ) return 1.;
      float zb = sum / cnt; r = clamp( uKeyLens.z * ( z - zb ) / zb * uKeyLens.w / z * spread, r * .55, 46. );
    #endif
    float o = 0.; for ( int i = 0; i < SHADOW_TAPS; i ++ ) o += texture( spotShadowMap[ 0 ], vec3( c.xy + vogelDiskSample( i, SHADOW_TAPS, phi ) * texel * r, c.z ) );
    return mix( 1., o / float( SHADOW_TAPS ), s.shadowIntensity );
  }
#else
  float keyShadow( float spread ) { return 1.; }
#endif
/* where people touch or almost touch a surface it gets darker (feet on the floor, a hand near a table) */
float bodyAO( vec3 p, vec3 n ) {
  float o = 1.;
  for ( int c = 0; c < ${BODIES}; c ++ ) { vec4 b = uBound[ c ]; vec3 d = p - b.xyz; if ( b.w <= 0. || dot( d, d ) > b.w * b.w ) continue;
    for ( int i = 0; i < ${PARTS}; i ++ ) { vec4 s = uBody[ c * ${PARTS} + i ]; vec3 v = s.xyz - p; float q = max( dot( v, v ), 1e-4 ), h = clamp( dot( n, v ) * inversesqrt( q ) * .85 + .15, 0., 1. ); o *= 1. - min( h * s.w * s.w / q, .82 ); } }
  return o;
}
vec3 toWorld( vec3 v ) { return normalize( ( vec4( v, 0. ) * viewMatrix ).xyz ); }
mat3 frameFrom( vec3 p, vec3 n, vec2 uv ) { vec3 q0 = dFdx( p ), q1 = dFdy( p ); vec2 s0 = dFdx( uv ), s1 = dFdy( uv ); vec3 q1p = cross( q1, n ), q0p = cross( n, q0 ); vec3 t = q1p * s0.x + q0p * s1.x, b = q1p * s0.y + q0p * s1.y; float d = max( dot( t, t ), dot( b, b ) ), k = d == 0. ? 0. : inversesqrt( d ); return mat3( t * k, b * k, n ); }
float gloss( float a, float ndh, float ndl, float ndv ) { float a2 = a * a, d = ndh * ndh * ( a2 - 1. ) + 1.; float vis = .5 / max( mix( 2. * ndl * ndv, ndl + ndv, a ), 1e-3 ); return a2 / ( PI * d * d ) * vis; }
float schlick( float f0, float c ) { return f0 + ( 1. - f0 ) * pow5( 1. - c ); }
`.replace(/pow5\(/g, 'pow5_(').replace('float gloss', 'float pow5_( float x ) { float y = x * x; return y * y * x; }\nfloat gloss');

/** replaces lights_fragment_begin … lights_fragment_maps for everything that is lit live (people, props, DYN_*) */
export const LIVE_LIGHTS = /* glsl */`
vec3 geometryPosition = - vViewPosition, geometryNormal = normal, geometryViewDir = normalize( vViewPosition ), geometryClearcoatNormal = vec3( 0. );
#ifdef USE_CLEARCOAT
  geometryClearcoatNormal = clearcoatNormal;
#endif
float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) ); material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg; { float e = material.dfg.x + material.dfg.y; material.multiScatteringCompensation = 1. + material.specularColorBlended * ( 1. / e - 1. ); }
vec3 iblIrradiance = vec3( 0. ), irradiance = getAmbientLightIrradiance( ambientLightColor ), radiance = vec3( 0. ), clearcoatRadiance = vec3( 0. );
BEFORE_LIGHTS
IncidentLight L;
#if NUM_SPOT_LIGHTS > 0
  getSpotLightInfo( spotLights[ 0 ], geometryPosition, L ); { float sh = L.visible ? keyShadow( SHADOW_SPREAD ) : 0.; SHADE( L, sh ); }
#endif
#if NUM_SPOT_LIGHTS > 1
  getSpotLightInfo( spotLights[ 1 ], geometryPosition, L ); if ( L.visible ) { SHADE( L, 1. ); }
#endif
#if NUM_POINT_LIGHTS > 0
  getPointLightInfo( pointLights[ 0 ], geometryPosition, L ); if ( L.visible ) { SHADE( L, 1. ); }
#endif
`;

/** baked surfaces: both light states come from lightmaps; people only take light away */
export const LM_PARS = /* glsl */`
uniform sampler2D tLmB; uniform vec4 uLm; /* scale mime·π, scale party·π, mix, reflection strength */ uniform vec4 uBoxMin, uBoxMax; uniform vec3 uProbe;
varying vec3 vWp;
#ifdef PLANAR
  uniform sampler2D tMirror; uniform mat4 uMirror; uniform vec4 uMirrorK; /* strength, blur, height */
#endif
vec3 roomReflection( vec3 p, vec3 r ) { if ( uBoxMin.w < .5 ) return r; vec3 a = ( uBoxMax.xyz - p ) / r, b = ( uBoxMin.xyz - p ) / r, m = max( a, b ); float t = min( min( m.x, m.y ), m.z ); return p + r * max( t, 0. ) - uProbe; }
`;
export const LM_LIGHTS = /* glsl */`
vec3 geometryPosition = - vViewPosition, geometryNormal = normal, geometryViewDir = normalize( vViewPosition ), geometryClearcoatNormal = vec3( 0. );
#ifdef USE_CLEARCOAT
  geometryClearcoatNormal = clearcoatNormal;
#endif
float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) ); material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg; { float e = material.dfg.x + material.dfg.y; material.multiScatteringCompensation = 1. + material.specularColorBlended * ( 1. / e - 1. ); }
vec3 E = mix( texture2D( lightMap, vLightMapUv ).rgb * uLm.x, texture2D( tLmB, vLightMapUv ).rgb * uLm.y, uLm.z );
vec3 Nw = toWorld( normal ), Ng = toWorld( nonPerturbedNormal );
IncidentLight L; float sh = 1.; vec3 Ek = vec3( 0. );
#if NUM_SPOT_LIGHTS > 0
  getSpotLightInfo( spotLights[ 0 ], geometryPosition, L );
  if ( L.visible ) { float g = saturate( dot( nonPerturbedNormal, L.direction ) ), d = saturate( dot( normal, L.direction ) ); sh = keyShadow( 1. ); Ek = min( L.color * g, E * .94 ); vec3 rest = E - Ek; E = rest + Ek * sh * min( d / max( g, .08 ), 1.6 ); }
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) && defined( ENVMAP_TYPE_PMREM )
  { /* fine relief also in the soft light: compare the room's light along the bumped and the plain normal */ vec3 a = textureLod( envMap, Nw, ENVMAP_MAX_LOD - .6 ).rgb, b = textureLod( envMap, Ng, ENVMAP_MAX_LOD - .6 ).rgb; E *= clamp( ( dot( a, vec3( .333 ) ) + .02 ) / ( dot( b, vec3( .333 ) ) + .02 ), .55, 1.5 ); }
#endif
float contact = bodyAO( vWp, Ng ); E *= mix( vec3( contact ), vec3( 1. ), vec3( .06, .03, .02 ) * ( 1. - contact ) );
vec3 irradiance = vec3( 0. ), iblIrradiance = E, radiance = vec3( 0. ), clearcoatRadiance = vec3( 0. );
#ifdef ENVMAP_TYPE_PMREM
  { vec3 r = reflect( - geometryViewDir, normal ); r = normalize( mix( r, normal, pow4( material.roughness ) ) ); r = transformDirectionByInverseViewMatrix( r, viewMatrix );
    vec3 q = roomReflection( vWp, r ); float occ = clamp( dot( E, vec3( .333 ) ) / ( dot( textureLod( envMap, Ng, ENVMAP_MAX_LOD ).rgb, vec3( .333 ) ) * PI + .05 ) * 1.4 + .12, 0., 1.15 ) * mix( .5, 1., contact );
    radiance = textureLod( envMap, q, roughnessToMip( material.roughness ) ).rgb * envMapIntensity * occ * uLm.w;
    #ifdef PLANAR
      if ( Ng.y > .9 && abs( vWp.y - uMirrorK.z ) < .03 ) { vec4 m = uMirror * vec4( vWp, 1. ); vec2 uv = m.xy / m.w + ( Nw.xz - Ng.xz ) * .12; float lod = clamp( material.roughness * uMirrorK.y, 0., 6. ); vec4 c = textureLod( tMirror, uv, lod ); radiance = mix( radiance, c.rgb, uMirrorK.x * c.a ); }
    #endif
    #ifdef USE_CLEARCOAT
      vec3 rc = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, clearcoatNormal ), viewMatrix ); clearcoatRadiance = textureLod( envMap, roomReflection( vWp, rc ), roughnessToMip( material.clearcoatRoughness ) ).rgb * envMapIntensity * occ * uLm.w;
    #endif
  }
#endif
RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#if NUM_SPOT_LIGHTS > 0
  if ( L.visible ) { float d = saturate( dot( normal, L.direction ) ); reflectedLight.directSpecular += d * L.color * sh * BRDF_GGX_Multiscatter( L.direction, geometryViewDir, normal, material );
    #ifdef USE_CLEARCOAT
      clearcoatSpecularDirect += saturate( dot( clearcoatNormal, L.direction ) ) * L.color * sh * BRDF_GGX_Clearcoat( L.direction, geometryViewDir, clearcoatNormal, material );
    #endif
  }
#endif
`;

export const SKIN_PARS = /* glsl */`
uniform sampler2D tSkin; uniform vec4 uSkin; /* scatter, gloss, glow through thin parts, fuzz */ uniform vec4 uPores; /* repeat, strength, on */ uniform sampler2D tDetail; varying float vCurv; varying vec2 vUvD;
float thin = 0.;
void shadeSkin( const in IncidentLight L, float sh, const in vec3 N, const in vec3 Ng, const in vec3 V, const in PhysicalMaterial m, float gl, inout ReflectedLight o ) {
  vec3 l = L.direction; float g = dot( Ng, l ), n = dot( N, l ); vec3 ndl = vec3( mix( n, g, .8 ), mix( n, g, .45 ), n ) * .5 + .5; float y = clamp( vCurv * uSkin.x, .02, .98 );
  vec3 D = vec3( texture2D( tSkin, vec2( ndl.r, y ) ).r, texture2D( tSkin, vec2( ndl.g, y ) ).g, texture2D( tSkin, vec2( ndl.b, y ) ).b );
  float s = mix( 1., sh, smoothstep( -.12, .22, g ) ); vec3 S = pow( vec3( s ), vec3( .68, 1.05, 1.2 ) );   /* light creeps red into the shadow edge */
  o.directDiffuse += L.color * D * S * BRDF_Lambert( m.diffuseContribution );
  float t = pow( saturate( dot( V, - normalize( l + N * .3 ) ) ), 3. ) * thin * uSkin.z; o.directDiffuse += L.color * t * vec3( .95, .22, .10 ) * mix( sh, 1., .5 );
  float nl = saturate( n ); if ( nl > 0. ) { vec3 h = normalize( l + V ); float nh = saturate( dot( N, h ) ), nv = saturate( dot( N, V ) ) + 1e-3, vh = saturate( dot( V, h ) ), a = m.roughness * m.roughness;
    float sp = gloss( a, nh, nl, nv ) * .82 + gloss( a * .38, nh, nl, nv ) * .18; o.directSpecular += L.color * nl * sh * sp * schlick( .028, vh ) * gl * uSkin.y; }
}
`;

export const HAIR_PARS = /* glsl */`
varying vec3 vStrand; varying vec2 vUvD; uniform vec4 uHair; /* roughness, gloss, shift, backlight */ uniform vec3 uHairTip;
float hg( float b, float t ) { return exp( - .5 * t * t / ( b * b ) ) / ( 2.50662827 * b ); }
float hf( float c ) { const float f0 = .0465; float x = 1. - c, y = x * x; return f0 + ( 1. - f0 ) * y * y * x; }
/* light on a strand (T = strand direction): surface reflection, transmission, inner reflection, scattering between strands (after Marschner / Karis 2016) */
vec3 strandLight( vec3 base, float rough, float spec, float shift, vec3 l, vec3 V, vec3 T, vec3 Nn, float sh, float back ) {
  float vl = dot( V, l ), sl = dot( T, l ), sv = dot( T, V ); float cd = cos( .5 * abs( asin( clamp( sv, -1., 1. ) ) - asin( clamp( sl, -1., 1. ) ) ) ); vec3 lp = l - sl * T, vp = V - sv * T; float cp = dot( lp, vp ) * inversesqrt( dot( lp, lp ) * dot( vp, vp ) + 1e-4 ), ch = sqrt( saturate( .5 + .5 * cp ) );
  float np = 1.19 / cd + .36 * cd, b = rough * rough; vec3 o = vec3( 0. );
  { float a = - 2. * shift, s = sin( a ), c = cos( a ), q = 2. * s * ( c * ch * sqrt( max( 0., 1. - sv * sv ) ) + s * sv ); o += spec * 2. * hg( b * 1.414 * max( ch, .05 ), sl + sv - q ) * .25 * ch * hf( sqrt( saturate( .5 + .5 * vl ) ) ) * mix( 1., back, saturate( - vl ) ); }
  { float M = hg( b * .5, sl + sv - shift ), a = 1. / np, h = ch * ( 1. + a * ( .6 - .8 * cp ) ), f = hf( cd * sqrt( saturate( 1. - h * h ) ) ); vec3 t = pow( base, vec3( .5 * sqrt( max( 0., 1. - h * h * a * a ) ) / cd ) ); o += M * exp( - 3.65 * cp - 3.98 ) * ( 1. - f ) * ( 1. - f ) * t * back; }
  { float M = hg( b * 2., sl + sv - 4. * shift ), f = hf( cd * .5 ); vec3 t = pow( base, vec3( .8 / cd ) ); o += M * exp( 17. * cp - 16.78 ) * ( 1. - f ) * ( 1. - f ) * f * t * spec; }
  { float k = 1. - abs( sl ); vec3 n = normalize( mix( normalize( V - T * sv ), Nn, .55 ) ); float d = RECIPROCAL_PI * mix( saturate( ( dot( n, l ) + 1. ) * .25 ), k, .33 ); vec3 tint = pow( base / max( luminance( base ), .02 ), vec3( 1. - sh ) ); o += sqrt( base ) * d * tint * .85; }
  return max( o, 0. );
}
`;

export const EYE_PARS = /* glsl */`
varying vec3 vEye, vEyeV; varying vec2 vUvD; uniform vec4 uIris; /* radius (of the ball), depth, spec on, refraction */ uniform vec4 uIrisUv; uniform vec2 uIrisC; varying vec3 vEx, vEy, vEz;
vec3 eyeOut( vec3 v ) { return normalize( vEx * v.x + vEy * v.y + vEz * v.z ); }
vec3 eyeIn( vec3 v ) { return vec3( dot( normalize( vEx ), v ), dot( normalize( vEy ), v ), dot( normalize( vEz ), v ) ); }
`;

export const CLOTH_PARS = /* glsl */`
varying vec3 vStrand; varying vec2 vUvD; uniform sampler2D tDetail; uniform vec4 uCloth; /* detail repeat u, v, normal strength, cavity */ uniform vec4 uFibre; /* fuzz, wrap, sheen/aniso, colour variation */ uniform vec3 uSheen;
void shadeCloth( const in IncidentLight L, float sh, const in vec3 N, const in vec3 V, vec3 T, const in PhysicalMaterial m, inout ReflectedLight o ) {
  vec3 l = L.direction, h = normalize( l + V ); float n = dot( N, l ), w = uFibre.y, nl = saturate( n ), nv = saturate( dot( N, V ) ) + 1e-3, nh = saturate( dot( N, h ) ), vh = saturate( dot( V, h ) ), d = saturate( ( n + w ) / ( ( 1. + w ) * ( 1. + w ) ) ); float s = mix( 1., sh, smoothstep( - w, w + .05, n ) );
  vec3 dif = m.diffuseContribution;
  #if CLOTH == 2 /* velvet: dark where we look into the pile, bright at the edges */
    float si = sqrt( max( 0., 1. - nh * nh ) ), ia = 1. / .32, D = ( 2. + ia ) * pow( si, ia ) / ( 2. * PI ), vi = 1. / ( 4. * ( nl + nv - nl * nv ) + 1e-3 ); o.directSpecular += L.color * nl * sh * D * vi * uSheen * uFibre.z; dif *= .62;
    o.directSpecular += L.color * nl * sh * gloss( .3, nh, nl, nv ) * schlick( .03, vh ) * uSheen * .8;
  #elif CLOTH == 1 /* satin: highlight stretched across the threads */
    vec3 t = normalize( T - N * dot( T, N ) ), b = cross( N, t ); float a = m.roughness * m.roughness, at = max( .02, a * ( 1. + uFibre.z ) ), ab = max( .02, a * ( 1. - uFibre.z * .75 ) ), ht = dot( h, t ) / at, hb = dot( h, b ) / ab, q = ht * ht + hb * hb + nh * nh; float vis = .5 / max( mix( 2. * nl * nv, nl + nv, a ), 1e-3 );
    o.directSpecular += L.color * nl * sh / ( PI * at * ab * q * q ) * vis * mix( vec3( schlick( .05, vh ) ), uSheen, .45 );
  #else
    o.directSpecular += L.color * nl * sh * gloss( m.roughness * m.roughness, nh, nl, nv ) * schlick( .035, vh ) * ( 1. - uFibre.x * .7 );
  #endif
  o.directDiffuse += L.color * d * s * BRDF_Lambert( dif );
  o.directDiffuse += L.color * pow( 1. - nv, 3. ) * saturate( n + .4 ) * mix( sh, 1., .3 ) * uSheen * uFibre.x * .22;      /* tiny fibres catch the light at the outline */
}
`;
