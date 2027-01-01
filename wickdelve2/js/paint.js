/* The painted look. Every surface is lit by our own light rule (soft steps broken up by brush strokes), then the whole picture is laid down again in short dabs that follow its shapes. */
import * as T from '../three.module.min.js'; import { LOOK, GRADE, restyle } from './look.js';
export const U = {                         /* shared by every surface */
  uT: { value: 0 }, uSnow: { value: 0 }, uChalk: { value: 0 }, uIceY: { value: new T.Vector2(-99, -99) }, uHero: { value: new T.Vector3() }, uHeroV: { value: new T.Vector3() }, uFogC: { value: new T.Color(0x0b1524) }, uFogK: { value: 0.02 }, uMistY: { value: -1 }, uMistC: { value: new T.Color(0x24384f) }, uWet: { value: 0 }, uWind: { value: new T.Vector2(1, 0.3) }, uGust: { value: 0.5 },
  uRimC: { value: new T.Color(0x6f9be0) }, uBrush: { value: null }, uBrushN: { value: null }, uSee: { value: 1 }, uInside: { value: 0 } };
const TL = new T.TextureLoader(); export const tex = {}; const waits = [];
export function loadTex(name, srgb = true) {
  const t = TL.load(new URL(`../assets/${LOOK === 'blend' ? 'tex-grim' : 'tex'}/${name}.webp`, import.meta.url).href, () => done(), undefined, () => done(new Error(name))); let done; waits.push(new Promise((a, b) => { done = e => e ? b(e) : a(); }));
  t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = T.SRGBColorSpace; return t;
}
export function loadAll() { for (const k of ['rock', 'earth', 'moss', 'cobble', 'masonry', 'wood', 'bark', 'cloth', 'slate', 'brush']) { tex[k] = loadTex(k, k !== 'brush'); tex[k + 'N'] = loadTex(k + '-n', false); } U.uBrush.value = tex.brush; U.uBrushN.value = tex.brushN; return Promise.all(waits); }

const LIGHT = `
varying vec3 vViewPosition;
struct LambertMaterial { vec3 diffuseColor; float specularStrength; float gloss; float br; vec3 thin; };
void RE_Direct_Lambert( const in IncidentLight L, const in vec3 P, const in vec3 N, const in vec3 V, const in vec3 cN, const in LambertMaterial m, inout ReflectedLight o ) {
  float nl = dot( N, L.direction ), w = nl * 0.86 + 0.14; w += ( m.br - 0.5 ) * 0.34 * ( 1.0 - abs( clamp( w, 0.0, 1.0 ) * 2.0 - 1.0 ) );
  float s = clamp( w, 0.0, 1.0 ); s = mix( s, smoothstep( 0.10, 0.62, s ), 0.55 );
  o.directDiffuse += s * L.color * m.diffuseColor * RECIPROCAL_PI;
  o.directDiffuse += m.thin * L.color * RECIPROCAL_PI * pow( max( dot( V, -L.direction ), 0.0 ) * 0.5 + 0.5, 2.0 ) * 0.5;
  vec3 h = normalize( L.direction + V ); float e = mix( 6.0, 90.0, m.gloss ), sp = pow( max( dot( N, h ), 0.0 ), e ) * step( 0.0, nl ); sp = smoothstep( 0.18, 0.72, sp + ( m.br - 0.5 ) * 0.3 ) * m.specularStrength;
  o.directSpecular += sp * L.color * RECIPROCAL_PI * mix( vec3( 1.0 ), m.diffuseColor * 2.0, 0.45 );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 P, const in vec3 N, const in vec3 V, const in vec3 cN, const in LambertMaterial m, inout ReflectedLight o ) { o.indirectDiffuse += irradiance * m.diffuseColor * RECIPROCAL_PI; }
#define RE_Direct RE_Direct_Lambert
#define RE_IndirectDiffuse RE_IndirectDiffuse_Lambert
`;
const PARS = `
uniform vec2 uIceY; uniform float uSnow, uChalk, uT, uFogK, uMistY, uWet, uSee, uInside, uGlow, uHide, uHideY; uniform vec3 uHero, uHeroV, uFogC, uMistC, uRimC, uGlowC, uTintB; uniform sampler2D uBrush, uBrushN;
varying vec3 vW, vO, vWN;
#ifdef PAINT_MAP
uniform sampler2D uC, uN; uniform vec3 uK;
#endif
#ifdef PAINT_TOP
uniform sampler2D uC2, uN2; uniform vec3 uTop;
#endif
#ifdef PAINT_GROUND
uniform sampler2D uEa, uEaN, uMo, uMoN, uCo, uCoN, uCN2; uniform float uPool; varying vec4 vS;
#endif
#ifdef PAINT_BODY
uniform sampler2D uC, uN; uniform vec3 uFlash; uniform float uBurn;
#endif
#ifdef PAINT_EDGE
varying vec2 vE;
#endif
#ifdef PAINT_GROUND
vec2 rnd2( vec2 p ) { return fract( sin( vec2( dot( p, vec2( 127.1, 311.7 ) ), dot( p, vec2( 269.5, 183.3 ) ) ) ) * 43758.5453 ); }
float lump( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( rnd2( i ).x, rnd2( i + vec2( 1.0, 0.0 ) ).x, f.x ), mix( rnd2( i + vec2( 0.0, 1.0 ) ).x, rnd2( i + 1.0 ).x, f.x ), f.y ); }
/* how far to the nearest crack: the edge between the two nearest plates */
float cellEdge( vec2 p ) { vec2 i = floor( p ), f = fract( p ); float a = 9.0, b = 9.0; for ( int y = -1; y <= 1; y++ ) for ( int x = -1; x <= 1; x++ ) { vec2 g = vec2( float( x ), float( y ) ); vec2 d = g + rnd2( i + g ) - f; float l = dot( d, d ); if ( l < a ) { b = a; a = l; } else if ( l < b ) b = l; } return sqrt( b ) - sqrt( a ); }
#endif
float hash2( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
/* one look at the picture from the side the surface faces; where sides meet, the brush decides */
vec4 side( sampler2D t, vec3 p, vec3 n, float j ) { vec3 a = abs( n ) + vec3( 0.0, 0.0, j ); vec2 u; if ( a.y > a.x && a.y > a.z ) u = p.xz; else if ( a.x > a.z ) u = p.zy; else u = p.xy;
  vec3 dx = dFdx( p ), dy = dFdy( p ); vec2 gx, gy; if ( a.y > a.x && a.y > a.z ) { gx = dx.xz; gy = dy.xz; } else if ( a.x > a.z ) { gx = dx.zy; gy = dy.zy; } else { gx = dx.xy; gy = dy.xy; } return textureGrad( t, u, gx, gy ); }
vec3 bend( vec3 n, vec2 s, float k ) { vec3 a = abs( n ); vec3 d = ( a.y > a.x && a.y > a.z ) ? vec3( s.x, 0.0, -s.y ) : ( a.x > a.z ? vec3( 0.0, s.y, s.x ) : vec3( s.x, s.y, 0.0 ) ); return normalize( n + d * k ); }
`;
/* o: map (name), scale, top: { map, from, to, tint }, ground, body: { c, n }, color, gloss, spec, edge, sway, glow, fade (melts away in front of the hero), side, crisp 0..1, rim, hide (own switch) */
export const FINE = { on: true };
export function paint(o = {}) {
  const m = new T.MeshLambertMaterial({ color: o.color ?? 0xffffff, side: o.side ?? T.FrontSide, vertexColors: !!o.vc, transparent: !!o.transparent, alphaTest: 0 }); const D = m.defines = { ...(m.defines || {}) };
  const u = m.userData.u = { uGlow: { value: o.glow || 0 }, uGlowC: { value: new T.Color(o.glowC ?? 0xffffff) }, uTintB: { value: new T.Color(o.tintB ?? 0xffffff) }, uHide: { value: 0 }, uHideY: { value: o.hideY ?? -99 } };
  if (o.map) { D.PAINT_MAP = 1; u.uC = { value: tex[o.map] }; u.uN = { value: tex[o.map + 'N'] }; u.uK = { value: new T.Vector3(o.scale || 0.4, o.bump ?? 0.9, o.stretch || 1) }; if (o.uv) D.PAINT_UV = 1; if (o.local) D.PAINT_LOCAL = 1; }
  if (o.top) { D.PAINT_TOP = 1; u.uC2 = { value: tex[o.top.map] }; u.uN2 = { value: tex[o.top.map + 'N'] }; u.uTop = { value: new T.Vector3(o.top.from ?? 0.55, o.top.to ?? 0.85, o.top.scale ?? 0.35) }; }
  if ((o.map || o.ground) && FINE.on) D.PAINT_FINE = 1; if (o.ground) { D.PAINT_GROUND = 1; u.uCN2 = { value: tex.rockN }; u.uPool = { value: o.pool ?? 1 }; for (const [a, b] of [['uEa', 'earth'], ['uMo', 'moss'], ['uCo', 'cobble']]) { u[a] = { value: tex[b] }; u[a + 'N'] = { value: tex[b + 'N'] }; } }
  if (o.body) { D.PAINT_BODY = 1; u.uC = { value: o.body.c }; u.uN = { value: o.body.n }; u.uFlash = { value: new T.Color(0, 0, 0) }; u.uBurn = { value: 0 }; if (o.body.eyes) { D.PAINT_EYES = 1; u.uEyA = { value: new T.Vector3(...o.body.eyes[0]) }; u.uEyB = { value: new T.Vector3(...o.body.eyes[1]) }; u.uEyC = { value: new T.Color(o.body.eyeC ?? 0xff5522) }; u.uEyR = { value: o.body.eyeR || 0.03 }; } if (o.body.scale) u.uObj = { value: o.body.scale }; D.OBJ = 1; }
  m.userData.o = o; if (o.hero) D.PAINT_HERO = 1; if (o.buried) D.PAINT_BURIED = 1; if (o.dry) D.PAINT_DRY = 1; if (o.edge) D.PAINT_EDGE = 1; if (o.fade) D.PAINT_FADE = 1; if (o.sway) D.PAINT_SWAY = o.sway.toFixed(3); if (o.leaf) { D.PAINT_LEAF = 1; u.uLeaf = { value: o.leaf }; } if (o.thin) { D.PAINT_THIN = o.thin.toFixed(3); } if (o.up) D.PAINT_UP = 1; if (o.cloth) D.PAINT_CLOTH = 1;
  const spec = (o.spec ?? 0.25).toFixed(3), gloss = (o.gloss ?? 0.25).toFixed(3), crisp = (o.crisp ?? 0).toFixed(3), rim = (o.rim ?? 0.35).toFixed(3);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
varying vec3 vW, vO, vWN; uniform float uT, uGust; uniform vec2 uWind; uniform vec3 uHero;
#ifdef OBJ
uniform float uObj;
#endif
#ifdef PAINT_GROUND
attribute vec4 splat; varying vec4 vS;
#endif
#ifdef PAINT_EDGE
attribute vec2 edge; varying vec2 vE;
#endif
#ifdef PAINT_LEAF
varying vec2 vUvL;
#endif
#ifdef PAINT_UV
varying vec2 vUvL;
#endif
#ifdef PAINT_BODY
varying vec2 vUvL;
#endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vO = position;
#ifdef OBJ
vO *= uObj;
#endif
#ifdef PAINT_GROUND
vS = splat;
#endif
#ifdef PAINT_EDGE
vE = edge;
#endif
#if defined( PAINT_LEAF ) || defined( PAINT_UV ) || defined( PAINT_BODY )
vUvL = uv;
#endif
#ifdef PAINT_SWAY
{ vec4 q0 = vec4( position, 1.0 );
#ifdef USE_INSTANCING
q0 = instanceMatrix * q0;
#endif
q0 = modelMatrix * q0; float h = PAINT_SWAY * 
#ifdef PAINT_LEAF
clamp( position.y, 0.0, 9.0 );
#else
max( position.y, 0.0 ) * max( position.y, 0.0 );
#endif
float g = sin( uT * 1.3 + q0.x * 0.25 + q0.z * 0.31 ) * 0.5 + sin( uT * 3.1 + q0.x * 1.1 - q0.z * 0.9 ) * 0.28 + sin( uT * 5.3 + q0.z * 2.3 + q0.x ) * 0.12; transformed.xz += ( uWind * ( 0.35 + g ) * uGust ) * h;
}
#endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 q = vec4( transformed, 1.0 ); vec3 wn = objectNormal;
#ifdef USE_INSTANCING
q = instanceMatrix * q; wn = mat3( instanceMatrix ) * wn;
#endif
vW = ( modelMatrix * q ).xyz; vWN = normalize( mat3( modelMatrix ) * wn );
#ifdef PAINT_PUSH
#endif
}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS + (o.leaf ? 'uniform sampler2D uLeaf;\n' : '') + (o.leaf || o.body || o.uv ? 'varying vec2 vUvL;\n' : '') + (o.body?.eyes ? 'uniform vec3 uEyA, uEyB, uEyC; uniform float uEyR;\n' : ''))
      .replace('#include <lights_lambert_pars_fragment>', LIGHT)
      .replace('#include <map_fragment>', `
#ifdef PAINT_FADE
{ vec3 p = -vViewPosition; float t = clamp( dot( p, uHeroV ) / dot( uHeroV, uHeroV ), 0.0, 1.0 ); float d = length( p - uHeroV * t ), r = 1.25 + 0.9 * t; float a = smoothstep( r * 0.62, r, d ); a = max( a, smoothstep( 0.90, 0.97, t ) ); a = min( a, 1.0 - uHide * step( uHideY, vW.y ) ); if ( a < 0.99 && a < hash2( floor( gl_FragCoord.xy ) ) * 0.96 + 0.02 ) discard; }
#endif
#ifdef PAINT_LEAF
{ float a = texture2D( uLeaf, vUvL ).a; if ( a < 0.42 ) discard; diffuseColor.rgb *= 0.55 + 0.9 * texture2D( uLeaf, vUvL ).r; }
#endif
float paintSky = 1.0; { vec2 w = vW.xz + vW.y * vec2( 0.42, 0.10 ); float a = texture2D( uBrush, w * 0.021 + vec2( uT * 0.0042, uT * 0.0016 ) ).r * 0.62 + texture2D( uBrush, w * 0.067 + vec2( uT * 0.0061, -uT * 0.0012 ) ).r * 0.38, b = texture2D( uBrush, w * 0.19 + vec2( sin( uT * 0.35 ), cos( uT * 0.28 ) ) * 0.006 ).r; paintSky = mix( mix( 0.34, 1.42, smoothstep( 0.36, 0.64, a ) ) * mix( 0.74, 1.10, smoothstep( 0.34, 0.56, b ) ), 1.0, uInside ); }
vec3 gN = normalize( vWN ); float paintGloss = ${gloss}, paintSpec = ${spec}, paintHi = 0.5, paintPool = 0.0; if ( ! gl_FrontFacing ) gN = -gN;
#ifdef PAINT_BODY
vec3 bP = vO * 1.5; vec3 bG = normalize( cross( dFdx( vO ), dFdy( vO ) ) );
#elif defined( PAINT_CLOTH )
vec3 bP = vec3( vUvL * 0.55, 0.0 ); vec3 bG = vec3( 0.0, 0.0, 1.0 );
#elif defined( PAINT_LOCAL )
vec3 bP = vO * 0.8; vec3 bG = gN;
#else
vec3 bP = vW * 0.33; vec3 bG = gN;
#endif
vec4 bB = side( uBrush, bP, bG, 0.0 ), bN = side( uBrushN, bP, bG, 0.0 ); float br = clamp( ( bB.r - 0.5 ) * 1.5 + 0.5, 0.0, 1.0 );
#ifdef PAINT_MAP
{
#ifdef PAINT_UV
vec2 uq = vUvL * vec2( uK.x, uK.x * uK.z ); vec4 c = texture2D( uC, uq ), n = texture2D( uN, uq ); vec3 tn = gN; vec3 q1 = dFdx( vW ), q2 = dFdy( vW ); vec2 s1 = dFdx( uq ), s2 = dFdy( uq ); vec3 tt = normalize( q1 * s2.y - q2 * s1.y + 1e-6 ), tb = normalize( -q1 * s2.x + q2 * s1.x + 1e-6 ); gN = normalize( gN + ( tt * ( n.r * 2.0 - 1.0 ) + tb * ( n.g * 2.0 - 1.0 ) ) * uK.y );
#else
#ifdef PAINT_LOCAL
vec3 sp = vO * uK.x; vec3 sn = normalize( cross( dFdx( vO ), dFdy( vO ) ) );
#else
vec3 sp = vW * uK.x; vec3 sn = gN;
#endif
vec4 c = side( uC, sp, sn, ( br - 0.5 ) * 0.3 ), n = side( uN, sp, sn, ( br - 0.5 ) * 0.3 );
#ifdef PAINT_LOCAL
gN = normalize( gN + ( dFdx( vW ) * 0.0 + bend( gN, n.rg * 2.0 - 1.0, uK.y ) - gN ) );
#else
gN = bend( gN, n.rg * 2.0 - 1.0, uK.y );
#endif
#endif
diffuseColor.rgb *= c.rgb; paintHi = n.b;
#ifdef PAINT_FINE
{ float nr = smoothstep( 34.0, 12.0, length( vViewPosition ) ); if ( nr > 0.0 ) {
#ifdef PAINT_UV
vec4 f = texture2D( uN, uq * 3.3 + 0.37 ); gN = normalize( gN + ( tt * ( f.r * 2.0 - 1.0 ) + tb * ( f.g * 2.0 - 1.0 ) ) * uK.y * 0.5 * nr );
#else
vec4 f = side( uN, sp * 3.3 + 0.37, sn, 0.0 ); gN = bend( gN, f.rg * 2.0 - 1.0, uK.y * 0.55 * nr );
#endif
diffuseColor.rgb *= mix( 1.0, 0.62 + 0.76 * f.b, nr ); paintHi = mix( paintHi, f.b, 0.25 * nr ); }
float cv = smoothstep( 0.12, 0.55, n.b ); diffuseColor.rgb *= mix( 0.50, 1.10, cv ); paintSpec *= 0.5 + 0.7 * cv; }
#endif
}
#endif
#ifdef PAINT_TOP
{ float t = smoothstep( uTop.x, uTop.y, normalize( vWN ).y + ( br - 0.5 ) * 0.35 + ( paintHi - 0.5 ) * 0.3 ); vec2 q = vW.xz * uTop.z; vec4 c = texture2D( uC2, q ); diffuseColor.rgb = mix( diffuseColor.rgb, c.rgb * 0.9, t ); paintGloss *= 1.0 - t; paintSpec *= 1.0 - 0.8 * t; }
#endif
#ifdef PAINT_GROUND
{ vec2 q = vW.xz; vec4 e = mix( texture2D( uEa, q * 0.22 ), texture2D( uEa, q * 0.22, 3.5 ), 0.62 ), eN = texture2D( uEaN, q * 0.22 ), mo = texture2D( uMo, q * 0.26 ), moN = texture2D( uMoN, q * 0.26 ), co = texture2D( uCo, q * 0.21 ), coN = texture2D( uCoN, q * 0.21 ); vec3 sp = vW * vec3( 0.24, 0.2, 0.24 ); vec4 r = side( uC, sp, normalize( vWN ), 0.0 ), rN = side( uN, sp, normalize( vWN ), 0.0 );
  vec4 w = vS * ( vec4( eN.b, moN.b, coN.b * 1.25, rN.b ) * 0.8 + 0.2 ); float mx = max( max( w.x, w.y ), max( w.z, w.w ) ) - 0.14; w = max( w - mx, 0.0 ); w /= w.x + w.y + w.z + w.w;
  diffuseColor.rgb *= e.rgb * w.x + mo.rgb * w.y + co.rgb * w.z + r.rgb * w.w; vec2 fl = ( ( eN.rg * w.x + moN.rg * w.y + coN.rg * w.z ) / max( 1.0 - w.w, 0.01 ) * 2.0 - 1.0 ) * ( 1.0 - w.w ); gN = normalize( gN + vec3( fl.x, 0.0, -fl.y ) * mix( 0.95, 0.62, w.x ) ); gN = bend( gN, rN.rg * 2.0 - 1.0, 0.9 * w.w ); paintHi = eN.b * w.x + moN.b * w.y + coN.b * w.z + rN.b * w.w; paintSpec = 0.10 + 0.35 * w.z + 0.25 * w.w; paintGloss = 0.22 + 0.25 * w.z;
  float cv = smoothstep( 0.10, 0.55, paintHi ); diffuseColor.rgb *= mix( 0.46, 1.10, cv );
#ifdef PAINT_FINE
  { vec4 f = texture2D( uEaN, q * 0.79 + 0.31 ), f2 = texture2D( uCN2, q * 1.9 ); gN = normalize( gN + vec3( f.r * 2.0 - 1.0, 0.0, 1.0 - f.g * 2.0 ) * ( 0.34 - 0.12 * w.z ) + vec3( f2.r * 2.0 - 1.0, 0.0, 1.0 - f2.g * 2.0 ) * 0.20 ); diffuseColor.rgb *= 0.84 + 0.38 * f.b + 0.24 * f2.b;
    /* broad stains, so no two steps of ground look alike */ float st = lump( q * 0.55 ) * 0.6 + lump( q * 1.7 + 9.0 ) * 0.4; diffuseColor.rgb *= mix( vec3( 0.66, 0.68, 0.74 ), vec3( 1.20, 1.12, 1.02 ), smoothstep( 0.25, 0.75, st ) );
    /* laid in with a wide brush first: cool where it is thin, warm where it is thick */ float an = ( lump( q * 0.11 + 31.0 ) - 0.5 ) * 2.2; vec2 bq = mat2( cos( an ), sin( an ), -sin( an ), cos( an ) ) * q; float wb = texture2D( uBrush, bq * vec2( 0.055, 0.13 ) ).r, wb2 = texture2D( uBrush, bq * vec2( 0.15, 0.36 ) + 0.4 ).r; float wd = smoothstep( 0.30, 0.70, wb * 0.6 + wb2 * 0.4 ); diffuseColor.rgb *= mix( vec3( 0.58, 0.68, 0.84 ), vec3( 1.30, 1.16, 0.96 ), wd ); }
  /* water lies where the ground is low */
  if ( uPool > 0.0 ) { float h = lump( q * 0.42 + 21.0 ) * 0.7 + lump( q * 1.3 + 4.0 ) * 0.3 + ( paintHi - 0.5 ) * 0.34; float pl = smoothstep( 0.265, 0.21, h ) * ( 1.0 - w.w ) * smoothstep( 0.965, 0.995, normalize( vWN ).y ) * uPool; float rim = smoothstep( 0.40, 0.25, h ) * uPool; diffuseColor.rgb *= 1.0 - 0.42 * rim; paintGloss = mix( paintGloss, 0.93, pl ); paintSpec = mix( paintSpec + 0.2 * rim, 1.25, pl ); vec2 rp = vec2( sin( q.x * 9.0 + uT * 1.1 + q.y * 3.0 ), cos( q.y * 8.0 - uT * 0.9 + q.x * 4.0 ) ) * 0.025; gN = normalize( mix( gN, normalize( vec3( rp.x, 1.0, rp.y ) ), pl * 0.96 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.020, 0.034, 0.055 ), pl * 0.85 ); paintPool = pl; }
#endif
 }
#endif
#ifdef PAINT_BODY
{ vec4 c = texture2D( uC, vUvL ), n = texture2D( uN, vUvL ); vec2 d = n.rg * 2.0 - 1.0; vec3 q1 = dFdx( vW ), q2 = dFdy( vW ); vec2 s1 = dFdx( vUvL ), s2 = dFdy( vUvL ); vec3 a = cross( q2, gN ), b = cross( gN, q1 ); vec3 tt = a * s1.x + b * s2.x, tb = a * s1.y + b * s2.y; float l = inversesqrt( max( max( dot( tt, tt ), dot( tb, tb ) ), 1e-12 ) ); gN = normalize( gN + ( tt * d.x + tb * d.y ) * l * 1.05 ); vec4 fw = texture2D( uBrushN, vUvL * 9.0 ); vec2 wv = sin( vUvL * vec2( 620.0, 620.0 ) ); float nrB = smoothstep( 22.0, 9.0, length( vViewPosition ) ), clothy = 1.0 - smoothstep( 0.30, 0.55, n.b ); gN = normalize( gN + ( tt * ( fw.r * 2.0 - 1.0 ) + tb * ( fw.g * 2.0 - 1.0 ) ) * l * 0.30 * nrB ); float lumB = dot( c.rgb, vec3( 0.3, 0.55, 0.15 ) ); c.rgb = mix( c.rgb, c.rgb * ( 0.70 + 0.62 * fw.b ), nrB ); c.rgb *= 1.0 + wv.x * wv.y * 0.07 * clothy * nrB; c.rgb = mix( vec3( lumB ), c.rgb, 1.10 ); c.rgb = max( c.rgb + ( c.rgb - 0.16 ) * 0.16, 0.0 );
 diffuseColor.rgb *= c.rgb; paintGloss = 0.15 + 0.7 * n.b; paintSpec = 0.10 + 1.5 * n.b * n.b; }
#endif
#ifdef PAINT_CLOTH
paintHi = 0.5;
#endif
gN = bend( gN, bN.rg * 2.0 - 1.0, ${(o.stroke ?? 0.34).toFixed(3)} ); diffuseColor.rgb *= 0.80 + 0.42 * br; diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * uTintB, smoothstep( 0.35, 0.75, br ) );
#ifdef PAINT_EDGE
{ float e = smoothstep( 0.35, 0.9, vE.x + ( br - 0.5 ) * 0.7 ); diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.55 + vec3( 0.028, 0.026, 0.022 ), e * 0.75 ); diffuseColor.rgb *= mix( 0.28, 1.0, vE.y ); }
#endif
#if !defined( PAINT_BODY ) && !defined( PAINT_CLOTH ) && !defined( PAINT_LOCAL ) && !defined( PAINT_LEAF )
#ifndef PAINT_BODY
/* white dust on everything that lies still, scuffed away where feet and water go */
if ( uChalk > 0.0 ) { float up = normalize( vWN ).y * ( gl_FrontFacing ? 1.0 : -1.0 ); vec2 q = vW.xz; float n1 = texture2D( uBrush, q * 0.05 + 0.6 ).r, n2 = texture2D( uBrush, q * vec2( 0.17, 0.09 ) ).r, c = smoothstep( 0.35, 0.8, up + ( br - 0.5 ) * 0.3 ); c = mix( 0.66, 0.60 + 0.37 * smoothstep( 0.34, 0.60, n1 * 0.6 + n2 * 0.4 ), c ) * uChalk; float l = dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.330, 0.300, 0.250 ) * ( 0.82 + 0.36 * br + 0.5 * min( l, 0.35 ) ), c ); paintGloss = mix( paintGloss, 0.2, c ); paintSpec = mix( paintSpec, 0.15, c ); }
#endif
if ( uSnow > 0.0 ) { float up = normalize( vWN ).y * ( gl_FrontFacing ? 1.0 : -1.0 ); vec2 q = vW.xz; float n1 = texture2D( uBrush, q * 0.045 + 0.3 ).r, n2 = texture2D( uBrush, q * 0.13 ).r, ice = 0.0, drift = 0.0;
#ifdef PAINT_GROUND
  /* the lake: dark, deep, and cracked all the way down */
  ice = max( smoothstep( uIceY.x + 0.06, uIceY.x - 0.02, vW.y ), smoothstep( 0.17, 0.11, abs( vW.y - uIceY.y ) ) * smoothstep( 0.90, 0.96, up ) ); if ( ice > 0.0 ) { drift = smoothstep( 0.60, 0.70, lump( q * 0.30 ) * 0.75 + lump( q * 0.85 + 5.0 ) * 0.25 + ( br - 0.5 ) * 0.16 ) * 0.9; vec2 qw = q + ( vec2( br, n2 ) - 0.5 ) * 0.22; float c1 = cellEdge( qw * 0.20 ), c2 = cellEdge( qw * 0.62 + 7.0 ); float far = clamp( length( vViewPosition ) * 0.0011, 0.01, 0.05 ); float cr = smoothstep( far * 0.6 + 0.012, far * 0.15, c1 ) + 0.42 * smoothstep( far * 1.6 + 0.012, far * 0.4, c2 ) * smoothstep( 0.42, 0.60, lump( q * 0.16 ) ); cr *= 0.6 + 0.6 * br; float deep = smoothstep( 0.30, 0.75, lump( q * 0.22 + 3.0 ) + ( br - 0.5 ) * 0.25 ); vec3 col = mix( vec3( 0.018, 0.050, 0.075 ), vec3( 0.060, 0.130, 0.170 ), deep ); col = mix( col, vec3( 0.16, 0.26, 0.32 ), smoothstep( 0.92, 0.55, up ) * 0.8 ); col = mix( col, vec3( 0.36, 0.47, 0.55 ), clamp( cr, 0.0, 1.0 ) * 0.75 ); diffuseColor.rgb = mix( diffuseColor.rgb, col * ( 0.75 + 0.5 * br ), ice ); paintGloss = mix( paintGloss, 0.82, ice ); paintSpec = mix( paintSpec, 0.85, ice ); gN = normalize( mix( gN, normalize( vWN ), ice * 0.8 ) ); }
#endif
  float sn = smoothstep( 0.52, 0.80, up + ( br - 0.5 ) * 0.34 + ( paintHi - 0.5 ) * 0.22 ); sn *= mix( smoothstep( 0.30, 0.52, n1 * 0.6 + n2 * 0.4 + 0.06 ) * 0.45 + 0.55, drift, ice ); sn *= uSnow; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.33, 0.39, 0.48 ) * ( 0.72 + 0.5 * br ), sn ); paintGloss = mix( paintGloss, 0.15, sn ); paintSpec = mix( paintSpec, 0.12, sn ); gN = normalize( mix( gN, normalize( vWN ), sn * 0.55 ) ); }
#endif
{ float wet = uWet * ( 0.35 + 0.65 * smoothstep( 0.55, 0.3, paintHi ) ) * clamp( gN.y * 1.4, 0.0, 1.0 ); diffuseColor.rgb *= 1.0 - 0.38 * wet; paintGloss = mix( paintGloss, 0.85, wet ); paintSpec = mix( paintSpec, 0.9, wet * 0.8 ); }`)
      .replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= paintSky;'))
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( ( viewMatrix * vec4( gN, 0.0 ) ).xyz ); vec3 nonPerturbedNormal = normal; float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;').replace('#include <normal_fragment_maps>', '')
      .replace('#include <lights_lambert_fragment>', 'LambertMaterial material; material.diffuseColor = diffuseColor.rgb; material.specularStrength = paintSpec * 2.2; material.gloss = paintGloss; material.br = br; material.thin = vec3( 0.0 );' + (o.thin ? 'material.thin = diffuseColor.rgb * PAINT_THIN;' : ''))
      .replace('#include <opaque_fragment>', `
{ vec3 V = normalize( vViewPosition ); float f = pow( 1.0 - clamp( dot( normal, V ), 0.0, 1.0 ), 2.6 ); f = smoothstep( 0.16, 0.62, f + ( br - 0.5 ) * 0.22 ); outgoingLight += uRimC * f * ${rim} * ( 0.35 + 0.65 * clamp( gN.y + 0.4, 0.0, 1.0 ) ) * ( 0.25 + diffuseColor.rgb * 1.6 );
#ifdef PAINT_BODY
  /* whoever is alive, or was, is drawn out of the dark along the edge */ outgoingLight = outgoingLight * 1.10 + uRimC * f * 0.42 * ( 0.35 + diffuseColor.rgb * 1.4 );
#endif
  outgoingLight += uRimC * paintPool * ( 0.022 + 0.16 * pow( 1.0 - clamp( dot( normal, V ), 0.0, 1.0 ), 2.0 ) ) * ( 0.6 + 0.8 * br );
  outgoingLight += uGlowC * uGlow * ( 0.6 + 0.8 * br );
#ifdef PAINT_EYES
  { float e = min( distance( vO, uEyA ), distance( vO, uEyB ) ); outgoingLight += uEyC * 5.0 * smoothstep( uEyR * 1.05, uEyR * 0.3, e ) * smoothstep( 0.02, 0.10, diffuseColor.r - diffuseColor.g * 0.9 + 0.05 ); }
#endif
#ifdef PAINT_BODY
  outgoingLight = mix( outgoingLight, uFlash * ( 0.5 + br ), clamp( max( uFlash.r, max( uFlash.g, uFlash.b ) ), 0.0, 1.0 ) * 0.75 );
  if ( uBurn > 0.0 ) { float k = bB.r * 0.75 + 0.25 * hash2( floor( vO.xy * 90.0 ) ) ; float z = uBurn * 1.25; if ( k < z - 0.12 ) discard; outgoingLight += vec3( 3.2, 1.1, 0.25 ) * smoothstep( z + 0.06, z - 0.06, k ); }
#endif
  float fd = length( vViewPosition ), fg = 1.0 - exp( -max( fd - 13.0, 0.0 ) * uFogK ); float ms = smoothstep( uMistY + 1.6, uMistY - 1.2, vW.y + ( br - 0.5 ) * 0.5 ) * ( 1.0 - uInside ); outgoingLight = mix( outgoingLight, uMistC * ( 0.55 + 0.7 * br ), ms * 0.42 ); outgoingLight = mix( outgoingLight, uFogC, clamp( fg, 0.0, 0.94 ) ); }
diffuseColor.a = ${crisp};
gl_FragColor = vec4( max( outgoingLight, vec3( 0.0 ) ), diffuseColor.a );`).replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', '').replace('#include <fog_fragment>', ''); restyle(s);
  };
  if (o.ground) { u.uC = { value: tex.rock }; u.uN = { value: tex.rockN }; s_fix(m); }
  m.customProgramCacheKey = () => JSON.stringify([D, spec, gloss, crisp, rim, o.stroke, !!o.ground]); m.fog = false; if (o.sway || o.leaf) m.userData.sway = true;
  return m;
}
/* the ground also needs the rock picture's names */
function s_fix(m) { const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('#ifdef PAINT_GROUND\nuniform', '#ifdef PAINT_GROUND\nuniform sampler2D uC, uN; uniform'); }; }
/* a light-only thing: fire, sparks, glow. It never touches the brush mask */
export function addMat(o) { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: o.soft ? T.SrcAlphaFactor : T.OneFactor, blendDst: o.soft ? T.OneMinusSrcAlphaFactor : T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, side: T.DoubleSide, ...o.mat, uniforms: { ...U, ...(o.uniforms || {}) }, vertexShader: o.vs, fragmentShader: o.fs }); m.toneMapped = false; return m; }

/* ---------------- the whole picture, painted over ---------------- */
/* smooth edges in the blend: done on the finished picture (cheap), or by drawing edges more than once (?aa=2, dear) */
const AA = LOOK === 'blend' ? +(new URLSearchParams(location.search).get('aa') || 0) : 0;
const SMOOTH = `vec3 tq( vec2 p ) { vec3 c = texture2D( t, p ).rgb; return c / ( 1.0 + c ); } float lq( vec3 c ) { return dot( sqrt( c ), vec3( 0.3, 0.55, 0.15 ) ); }
vec3 smoothed( vec2 p ) { vec3 m = tq( p ); float a = lq( tq( p - 0.5 * px ) ), b = lq( tq( p + vec2( 0.5, -0.5 ) * px ) ), d = lq( tq( p + vec2( -0.5, 0.5 ) * px ) ), e = lq( tq( p + 0.5 * px ) ), o = lq( m ), lo = min( o, min( min( a, b ), min( d, e ) ) ), hi = max( o, max( max( a, b ), max( d, e ) ) );
  if ( hi - lo > max( 0.02, hi * 0.10 ) ) { vec2 g = vec2( ( d + e ) - ( a + b ), ( a + d ) - ( b + e ) ); g = clamp( g / ( min( abs( g.x ), abs( g.y ) ) + max( ( a + b + d + e ) * 0.03125, 0.0078 ) ), -6.0, 6.0 ) * px; vec3 s1 = 0.5 * ( tq( p - g * 0.1667 ) + tq( p + g * 0.1667 ) ), s2 = s1 * 0.5 + 0.25 * ( tq( p - g * 0.5 ) + tq( p + g * 0.5 ) ); float l2 = lq( s2 ); m = l2 < lo || l2 > hi ? s1 : s2; } return m / max( 1.0 - m, 0.002 ); }
`;
/* the cold line round Wren: outside his edge only, and only as strong as the dark behind it needs */
const RIM = `{ float me = texture2D( t, v ).a, n = 0.0; vec2 w = px * max( 1.0, 0.00125 / px.y ); for ( int i = 0; i < 8; i ++ ) { float a = float( i ) * 0.7854; n = max( n, texture2D( t, v + vec2( cos( a ), sin( a ) ) * w ).a ); } float lb = dot( c, vec3( 0.3, 0.55, 0.15 ) ); c = mix( c, vec3( 0.52, 0.62, 0.68 ), clamp( n - me, 0.0, 1.0 ) * mix( 0.22, 0.95, press ) * smoothstep( 0.55, 0.25, lb ) ); }`;
const VS = 'varying vec2 v; void main() { v = position.xy * 0.5 + 0.5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
export class Painter {
  constructor(r) {
    this.r = r; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.q = new T.Mesh(g); this.q.frustumCulled = false; this.s = new T.Scene(); this.s.add(this.q);
    const M = (fs, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
    this.m = {
      /* which way the shapes run */
      flow: M(`uniform sampler2D t; uniform vec2 px; float L( vec2 o ) { vec3 c = texture2D( t, v + o * px ).rgb; c = c / ( 1.0 + c ); return dot( sqrt( c ), vec3( 0.35, 0.5, 0.15 ) ); }
void main() { float a = L( vec2( -1, -1 ) ), b = L( vec2( 0, -1 ) ), c = L( vec2( 1, -1 ) ), d = L( vec2( -1, 0 ) ), f = L( vec2( 1, 0 ) ), g = L( vec2( -1, 1 ) ), h = L( vec2( 0, 1 ) ), i = L( vec2( 1, 1 ) ); vec2 G = vec2( c + 2.0 * f + i - a - 2.0 * d - g, g + 2.0 * h + i - a - 2.0 * b - c ); gl_FragColor = vec4( G.x * G.x - G.y * G.y, 2.0 * G.x * G.y, dot( G, G ), 1.0 ); }`, { t: { value: null }, px: { value: new T.Vector2() } }),
      soft: M(`uniform sampler2D t; uniform vec2 px; void main() { vec4 s = texture2D( t, v ) * 0.2; for ( int i = 0; i < 8; i ++ ) { float a = float( i ) * 0.7854; s += texture2D( t, v + vec2( cos( a ), sin( a ) ) * px * ( i % 2 == 0 ? 1.5 : 2.9 ) ) * 0.1; } gl_FragColor = s; }`, { t: { value: null }, px: { value: new T.Vector2() } }),
      /* dabs: of the four corners round each dot, the calmest one gives the colour */
      dab: M(`uniform sampler2D t, f; uniform vec2 px; uniform float R; 
void main() { vec4 c0 = texture2D( t, v ); vec3 fl = texture2D( f, v ).xyz; float l = length( fl.xy ), an = l / ( fl.z + 1e-5 ); float th = 0.5 * atan( fl.y, fl.x ) + 1.5708; float r = R * mix( 1.0, 0.32, c0.a ); float e = 1.0 + 1.25 * clamp( an * smoothstep( 0.0, 0.01, fl.z ), 0.0, 1.0 ); vec2 U = vec2( cos( th ), sin( th ) ) * px * r * e * 0.5, W = vec2( -sin( th ), cos( th ) ) * px * r / e * 0.72;
 vec3 m0 = vec3( 0 ), m1 = m0, m2 = m0, m3 = m0, s0 = m0, s1 = m0, s2 = m0, s3 = m0;
 for ( int j = -2; j <= 2; j ++ ) for ( int i = -2; i <= 2; i ++ ) { vec3 c = ( i == 0 && j == 0 ) ? c0.rgb : texture2D( t, v + U * float( i ) + W * float( j ) ).rgb; c = c / ( 1.0 + c ); vec3 q = c * c; if ( i <= 0 && j <= 0 ) { m0 += c; s0 += q; } if ( i >= 0 && j <= 0 ) { m1 += c; s1 += q; } if ( i <= 0 && j >= 0 ) { m2 += c; s2 += q; } if ( i >= 0 && j >= 0 ) { m3 += c; s3 += q; } }
 vec4 k; m0 /= 9.0; m1 /= 9.0; m2 /= 9.0; m3 /= 9.0; s0 = abs( s0 / 9.0 - m0 * m0 ); s1 = abs( s1 / 9.0 - m1 * m1 ); s2 = abs( s2 / 9.0 - m2 * m2 ); s3 = abs( s3 / 9.0 - m3 * m3 ); k = vec4( s0.r + s0.g + s0.b, s1.r + s1.g + s1.b, s2.r + s2.g + s2.b, s3.r + s3.g + s3.b ); k = 1.0 / ( 1e-5 + k * k * 9000.0 + k ); k *= k; 
 vec3 c = ( m0 * k.x + m1 * k.y + m2 * k.z + m3 * k.w ) / ( k.x + k.y + k.z + k.w ); gl_FragColor = vec4( c / max( 1.0 - c, 0.002 ), c0.a ); }`, { t: { value: null }, f: { value: null }, px: { value: new T.Vector2() }, R: { value: 2 } }),
      /* how closed in each spot is, from the depth of the picture */
      ao: M(`uniform sampler2D t; uniform vec2 px; uniform vec4 pj; uniform vec2 nf; uniform float R;
float Z( vec2 p ) { float d = texture2D( t, p ).r * 2.0 - 1.0; return 2.0 * nf.x * nf.y / ( nf.y + nf.x - d * ( nf.y - nf.x ) ); }
vec3 P( vec2 p ) { float z = Z( p ); return vec3( ( ( p * 2.0 - 1.0 ) + pj.zw ) * pj.xy * z, -z ); }
void main() { vec3 p = P( v ); vec3 a = P( v + vec2( px.x, 0.0 ) ) - p, a2 = p - P( v - vec2( px.x, 0.0 ) ), b = P( v + vec2( 0.0, px.y ) ) - p, b2 = p - P( v - vec2( 0.0, px.y ) ); if ( abs( a2.z ) < abs( a.z ) ) a = a2; if ( abs( b2.z ) < abs( b.z ) ) b = b2; vec3 n = normalize( cross( a, b ) );
 float j = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) * 6.2831853, o = 0.0; vec2 k = R / ( pj.xy * -p.z ) * 0.5;
 for ( int i = 0; i < 12; i ++ ) { float f = ( float( i ) + 0.5 ) / 12.0, g = j + float( i ) * 2.399963; vec3 d = P( v + vec2( cos( g ), sin( g ) ) * sqrt( f ) * k ) - p; float l = dot( d, d ); o += max( dot( d, n ) - 0.025, 0.0 ) / ( l + 0.035 ) * max( 1.0 - l / ( R * R * 1.6 ), 0.0 ); }
 gl_FragColor = vec4( clamp( 1.0 - o * 0.105, 0.0, 1.0 ), -p.z, 0.0, 1.0 ); }`, { t: { value: null }, px: { value: new T.Vector2() }, pj: { value: new T.Vector4() }, nf: { value: new T.Vector2() }, R: { value: .75 } }),
      aos: M(`uniform sampler2D t; uniform vec2 px; void main() { vec4 c = texture2D( t, v ); float s = c.r, w = 1.0; for ( int y = -2; y <= 2; y ++ ) for ( int x = -2; x <= 2; x ++ ) { if ( x == 0 && y == 0 ) continue; vec2 q = texture2D( t, v + vec2( float( x ), float( y ) ) * px ).rg; float k = max( 0.0, 1.0 - abs( q.y - c.g ) * 2.5 ); s += q.x * k; w += k; } gl_FragColor = vec4( s / w, c.g, 0.0, 1.0 ); }`, { t: { value: null }, px: { value: new T.Vector2() } }),
      hot: M(`uniform sampler2D t; uniform vec2 px; void main() { vec3 c = vec3( 0 ); for ( int i = 0; i < 4; i ++ ) { vec3 q = texture2D( t, v + px * vec2( i % 2 == 0 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0 ) ).rgb; c += min( q, vec3( 9.0 ) ) / ( 1.0 + 0.25 * max( q.r, max( q.g, q.b ) ) ); } c *= 0.25; float l = max( c.r, max( c.g, c.b ) ); gl_FragColor = vec4( c * smoothstep( 0.45, 1.5, l ), 1.0 ); }`, { t: { value: null }, px: { value: new T.Vector2() } }),
      down: M(`uniform sampler2D t; uniform vec2 px; void main() { vec3 c = texture2D( t, v ).rgb * 4.0; c += texture2D( t, v + px * vec2( -1, -1 ) ).rgb + texture2D( t, v + px * vec2( 1, -1 ) ).rgb + texture2D( t, v + px * vec2( -1, 1 ) ).rgb + texture2D( t, v + px ).rgb; gl_FragColor = vec4( c / 8.0, 1.0 ); }`, { t: { value: null }, px: { value: new T.Vector2() } }),
      up: M(`uniform sampler2D t, b; uniform vec2 px; uniform float k; void main() { vec3 c = vec3( 0 ); for ( int i = 0; i < 8; i ++ ) { float a = float( i ) * 0.7854; c += texture2D( t, v + vec2( cos( a ), sin( a ) ) * px * 1.4 ).rgb; } gl_FragColor = vec4( texture2D( b, v ).rgb + c / 8.0 * k, 1.0 ); }`, { t: { value: null }, b: { value: null }, px: { value: new T.Vector2() }, k: { value: 1 } }),
      last: M(`uniform sampler2D t, b, g, ao; uniform vec2 asp, px; uniform float aoK, crisp, thick; uniform float expo, hurt, dim, bloom, uT, warm, press; uniform vec2 mid;
vec3 film( vec3 x ) { return clamp( ( x * ( 2.35 * x + 0.05 ) ) / ( x * ( 2.25 * x + 0.62 ) + 0.13 ), 0.0, 1.0 ); }
${ LOOK === 'cut' ? `
void main() { vec3 c = texture2D( t, v ).rgb; vec2 e = px * 1.25; float z = texture2D( ao, v ).g, a1 = texture2D( ao, v + vec2( e.x, 0. ) ).g, a2 = texture2D( ao, v - vec2( e.x, 0. ) ).g, b1 = texture2D( ao, v + vec2( 0., e.y ) ).g, b2 = texture2D( ao, v - vec2( 0., e.y ) ).g; float k = abs( a1 + a2 - 2. * z ) + abs( b1 + b2 - 2. * z ); float ed = smoothstep( .16, .34, k ) * step( .5, texture2D( t, v ).a ); c = mix( c, vec3( .011, .009, .010 ), ed );
 c += texture2D( b, v ).rgb * bloom * .10; vec2 q = ( v - .5 ) * asp; float g1 = texture2D( g, v * asp * 1.7 ).b - .5, g2 = texture2D( g, v * asp * 5.1 ).r - .5; c *= 1. + g1 * .10 + g2 * .10; float r = length( q * vec2( .95, 1.1 ) ); c *= mix( 1., .62, smoothstep( .45, 1., r ) ); c = mix( c, vec3( .5, .02, .01 ), hurt * smoothstep( .3, .9, r ) ); c *= 1. - dim; gl_FragColor = vec4( pow( clamp( c, 0., 1. ), vec3( 1. / 2.2 ) ), 1. ); }
void old() {` : LOOK === 'blend' ? SMOOTH + 'void main() {' : 'void main() {' } vec3 c = ${ LOOK === 'blend' && !AA ? 'smoothed( v )' : 'texture2D( t, v ).rgb' };
 if ( crisp > 0.0 ) { vec3 m1 = texture2D( t, v + vec2( px.x, 0.0 ) ).rgb, m2 = texture2D( t, v - vec2( px.x, 0.0 ) ).rgb, m3 = texture2D( t, v + vec2( 0.0, px.y ) ).rgb, m4 = texture2D( t, v - vec2( 0.0, px.y ) ).rgb, m = ( m1 + m2 + m3 + m4 ) * 0.25; ${ LOOK === 'blend' ? 'c = min( c, max( max( m1, m2 ), max( m3, m4 ) ) * 1.1 + 0.004 );' : '' } float ht = dot( m1 + m4 - m2 - m3, vec3( 0.3, 0.5, 0.2 ) ) / ( dot( m, vec3( 0.3, 0.5, 0.2 ) ) + 0.03 ); c = max( c + clamp( ( c - m ) * crisp, -0.45 * c, 0.6 * c ), 0.0 ); c *= 1.0 + clamp( ht * 0.55, -0.20, 0.26 ) * thick; }
 if ( aoK > 0.0 ) { float o = texture2D( ao, v ).r, lm = max( c.r, max( c.g, c.b ) ); c *= mix( mix( vec3( 1.0 ), vec3( o * o, o * mix( o, 1.0, 0.10 ), o * mix( o, 1.0, 0.22 ) ), aoK ), vec3( 1.0 ), smoothstep( 0.7, 2.4, lm ) ); }
 c += texture2D( b, v ).rgb * bloom; vec2 q = ( v - 0.5 ) * asp; float r = length( q * vec2( 0.95, 1.1 ) ); c *= expo * mix( 1.0, 0.30, smoothstep( 0.34, 0.98, r ) );
 float gr = texture2D( g, v * asp * 2.6 ).b - 0.5; c *= 1.0 + gr * 0.13; c = film( c ); float l = dot( c, vec3( 0.3, 0.55, 0.15 ) ); c = mix( vec3( l ), c, 1.10 ); c = mix( c * vec3( 0.86, 0.97, 1.13 ) + vec3( 0.0, 0.0015, 0.006 ), c * vec3( 1.06, 1.0, 0.90 ), smoothstep( 0.05, 0.55, l + warm * 0.18 ) );
 ${ GRADE[LOOK] ? '{ ' + GRADE[LOOK] + ' }' : '' } ${ LOOK === 'blend' ? RIM : '' }
 c = mix( c, vec3( 0.30, 0.01, 0.01 ) * ( 0.4 + l ), hurt * smoothstep( 0.3, 0.9, r ) ); c *= 1.0 - dim; gl_FragColor = vec4( pow( max( c, 0.0 ), vec3( 1.0 / 2.2 ) ), 1.0 ); }`, { t: { value: null }, b: { value: null }, g: { value: null }, ao: { value: null }, aoK: { value: 0 }, crisp: { value: 0 }, thick: { value: 1 }, px: { value: new T.Vector2() }, asp: { value: new T.Vector2(1, 1) }, expo: { value: 1 }, hurt: { value: 0 }, dim: { value: 0 }, bloom: { value: 0.5 }, uT: { value: 0 }, warm: { value: 0 }, press: { value: 0 }, mid: { value: new T.Vector2() } }) };
    this.opt = { dab: 1.9, bloom: true, ao: 1, crisp: .55 }; this.look = { wax: .45, grim: 0, blend: 0, cut: 0 }[LOOK]; this.w = 0;
  }
  size(w, h, scale) {
    w = Math.max(2, Math.round(w * scale)); h = Math.max(2, Math.round(h * scale)); if (w === this.w && h === this.h) return; this.w = w; this.h = h; for (const k in this.t || {}) [].concat(this.t[k]).forEach(x => { x.depthTexture?.dispose(); x.dispose(); });
    const R = (w, h, o = {}) => new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false, ...o });
    this.t = { scene: R(w, h, { depthBuffer: true, samples: AA, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType) }), ao: R(w / 2, h / 2), ao2: R(w / 2, h / 2), flow: R(w / 2, h / 2), flow2: R(w / 2, h / 2), dab: R(w, h), b: [4, 8, 16, 32].map(k => R(w / k, h / k)), u: [4, 8, 16].map(k => R(w / k, h / k)) }; this.m.last.uniforms.asp.value.set(w > h ? w / h : 1, w > h ? 1 : h / w);
  }
  pass(m, from, to, px) { const u = this.m[m].uniforms; if (from) u.t.value = from.texture; if (px) u.px.value.set(1 / px.width, 1 / px.height); this.q.material = this.m[m]; this.r.setRenderTarget(to); this.r.render(this.s, this.cam); }
  draw(scene, cam) { if (this.look !== undefined) this.opt.dab = this.look; if (LOOK === 'grim') this.opt.crisp = .8; if (LOOK === 'blend') this.opt.crisp = .45;
    const t = this.t, r = this.r, M = this.m; r.setRenderTarget(t.scene); r.clear(); r.render(scene, cam); const auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; let out = t.scene;
    if (this.opt.dab > 0) { this.pass('flow', t.scene, t.flow, t.flow); this.pass('soft', t.flow, t.flow2, t.flow); M.dab.uniforms.f.value = t.flow2.texture; M.dab.uniforms.R.value = this.opt.dab * this.h / 1000; this.pass('dab', t.scene, t.dab, t.scene); out = t.dab; }
    M.last.uniforms.aoK.value = this.opt.ao; M.last.uniforms.crisp.value = this.opt.crisp; M.last.uniforms.px.value.set(1 / this.w, 1 / this.h);
    if (this.opt.ao > 0) { const e = cam.projectionMatrix.elements, u = M.ao.uniforms; u.pj.value.set(1 / e[0], 1 / e[5], e[8], e[9]); u.nf.value.set(cam.near, cam.far); u.t.value = t.scene.depthTexture; u.px.value.set(1 / this.w, 1 / this.h); this.pass('ao', null, t.ao, null); this.pass('aos', t.ao, t.ao2, t.ao); M.last.uniforms.ao.value = t.ao2.texture; }
    this.pass('hot', t.scene, t.b[0], t.scene); for (let i = 1; i < 4; i++) this.pass('down', t.b[i - 1], t.b[i], t.b[i - 1]); let up = t.b[3]; for (let i = 2; i >= 0; i--) { M.up.uniforms.b.value = t.b[i].texture; M.up.uniforms.k.value = 0.9; this.pass('up', up, t.u[i], up); up = t.u[i]; }
    M.last.uniforms.b.value = up.texture; M.last.uniforms.g.value = tex.brushN; this.pass('last', out, null); r.shadowMap.autoUpdate = auto;
  }
}

/* ---- water, the same for every land: two sheets of ripples, the sky lying on it, the moon broken up in it, and rings where Wren stands ----
   o: deep, shallow (linear colours), flow [x, z] metres a second, size: how big the ripples are, edge: glsl for how solid it is (may use w, uv, r), foam: glsl for white water */
export function water(o = {}) {
  const c = k => `vec3( ${k.map(q => q.toFixed(4)).join(', ')} )`, f = o.flow || [.05, .03];
  return addMat({ soft: true, uniforms: o.uniforms, vs: 'varying vec3 w; varying vec2 v; void main() { v = uv; w = ( modelMatrix * vec4( position, 1.0 ) ).xyz; gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 ); }', fs: `varying vec3 w; varying vec2 v; uniform float uT; uniform sampler2D uBrush, uBrushN; uniform vec3 uRimC, uHero;
  void main() { vec2 p = w.xz * ${(o.size || 1).toFixed(3)}, f = vec2( ${f[0].toFixed(3)}, ${f[1].toFixed(3)} ) * uT; vec3 V = normalize( cameraPosition - w );
    vec2 n = ( texture2D( uBrushN, p * .085 - f * .5 ).xy - .5 ) * 1.1 + ( texture2D( uBrushN, p.yx * .23 - f.yx * 1.1 + .37 ).xy - .5 ).yx * .9 + ( texture2D( uBrushN, p * .61 + vec2( f.y, -f.x ) * 1.6 ).xy - .5 ) * .28;
    vec2 h = w.xz - uHero.xz; float d = length( h ), near = smoothstep( 2.6, .3, d ) * step( abs( uHero.y - w.y ), 1.1 ); n += h / ( d + .001 ) * sin( d * 11. - uT * 6. ) * .55 * near;
    vec3 N = normalize( vec3( n.x * ${(o.rough ?? .55).toFixed(2)}, 1., n.y * ${(o.rough ?? .55).toFixed(2)} ) ); float r = texture2D( uBrush, p * .05 + f * .08 + 2. ).r, b = texture2D( uBrush, p * .19 - f * .3 ).r, fr = pow( 1. - max( dot( N, V ), 0. ), 3. );
    vec3 c = mix( ${c(o.deep || [.006, .014, .022])}, ${c(o.shallow || [.020, .038, .046])}, smoothstep( .4, .75, r + n.x * .25 ) );
    c += uRimC * ( .035 + ${(o.sky ?? .5).toFixed(2)} * fr ) * ( .25 + .95 * smoothstep( .40, .85, r * .6 + b * .4 ) );
    /* crests catch the light in short strokes */ float cr = smoothstep( .30, .62, n.y + ( b - .5 ) * .9 ) * smoothstep( .42, .72, r ); c += uRimC * cr * ${(o.crest ?? .12).toFixed(3)};
    vec3 R = reflect( -V, N ); float g = max( dot( R, normalize( vec3( -.42, .62, -.66 ) ) ), 0. ); c += vec3( .75, .88, 1.1 ) * ( pow( g, 160. ) * .55 * smoothstep( .48, .78, b ) + pow( g, 10. ) * .016 ) * ${(o.glint ?? 1).toFixed(2)};
    c += uRimC * near * .10 * smoothstep( .5, 1., sin( d * 11. - uT * 6. ) );
    float foam = clamp( ${o.foam || '0.'}, 0., 1. ); c = mix( c, uRimC * ( .28 + .3 * b ), foam ); ${o.more || ''}
    gl_FragColor = vec4( c, ${o.edge || '.94'} ); }` });
}
