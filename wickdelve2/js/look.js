/* Style tests (throwaway copy). ?style=wax | grim | cut. Nothing here is from any other game. */
import * as T from '../three.module.min.js'; import { n2 } from './shapes.js';
export const LOOK = new URLSearchParams(location.search).get('style') || '';
const F = `
vec2 lkR( vec2 p ) { return fract( sin( vec2( dot( p, vec2( 127.1, 311.7 ) ), dot( p, vec2( 269.5, 183.3 ) ) ) ) * 43758.5453 ); }
float lkN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( lkR( i ).x, lkR( i + vec2( 1.0, 0.0 ) ).x, f.x ), mix( lkR( i + vec2( 0.0, 1.0 ) ).x, lkR( i + 1.0 ).x, f.x ), f.y ); }
float lkPool( vec2 q ) { return lkN( q * 0.55 + 4.0 ) * 0.62 + lkN( q * 1.5 + 9.0 ) * 0.28 + lkN( q * 3.7 ) * 0.10; }
float lkW = 0.0;
${ LOOK === 'blend' ? `uniform vec4 uWaxP[ 6 ]; float lkNear( vec2 q ) { float c = 0.0;\n#ifdef PAINT_DRY\nreturn c;\n#endif\n for ( int i = 0; i < 6; i ++ ) c = max( c, uWaxP[ i ].w * smoothstep( uWaxP[ i ].z, uWaxP[ i ].z * 0.12, distance( q, uWaxP[ i ].xy ) ) ); return c; }` : '' }
`;
const WAXL = `float nl = dot( N, L.direction ); float hard = smoothstep( 0.0, 0.55, nl ), soft = clamp( nl * 0.55 + 0.45, 0.0, 1.0 ); vec3 s = mix( vec3( hard ), vec3( soft, mix( soft, soft * soft, 0.45 ), mix( soft, soft * soft, 0.8 ) ), lkW );
  o.directDiffuse += s * L.color * m.diffuseColor * RECIPROCAL_PI;
  vec3 h = normalize( L.direction + V ); float e = mix( 8.0, 120.0, m.gloss ), sp = pow( max( dot( N, h ), 0.0 ), e ) * step( 0.0, nl ); o.directSpecular += sp * L.color * RECIPROCAL_PI * m.specularStrength * mix( 0.8, 1.1, lkW ); }`;
const GRIML = `float nl = max( dot( N, L.direction ), 0.0 ); o.directDiffuse += nl * L.color * m.diffuseColor * RECIPROCAL_PI;
  vec3 h = normalize( L.direction + V ); float a = mix( 0.75, 0.16, m.gloss ); a *= a; float nh = max( dot( N, h ), 0.0 ), d = nh * nh * ( a * a - 1.0 ) + 1.0, D = a * a / ( 3.1416 * d * d ), fr = 0.04 + 0.96 * pow( 1.0 - max( dot( V, h ), 0.0 ), 5.0 ); o.directSpecular += min( D * fr * 0.9, 3.0 ) * nl * L.color * clamp( m.specularStrength, 0.0, 2.0 ); }`;
/* the blend: one rule. The world is mud, rain, stone and blood. Wax is what the broken sun does to whatever it touches, so it lies only round bosses, sun pieces, key doors and travel points, and thickens towards them */
export const WAXU = { uWaxP: { value: [...Array(6)].map(() => new T.Vector4(0, 0, 1, 0)) } }; let wn = 0; export const waxClear = () => { wn = 0; WAXU.uWaxP.value.forEach(v => v.set(0, 0, 1, 0)); }; export const waxAt = (x, z, r, k = 1) => { if (wn < 6) WAXU.uWaxP.value[wn++].set(x, z, r, k); };
const BLENDL = `float nl = max( dot( N, L.direction ), 0.0 ), wr = clamp( dot( N, L.direction ) * 0.6 + 0.4, 0.0, 1.0 ); o.directDiffuse += mix( vec3( nl ), vec3( wr, mix( wr, wr * wr, 0.5 ), mix( wr, wr * wr, 0.85 ) ), lkW ) * L.color * m.diffuseColor * RECIPROCAL_PI;
  vec3 h = normalize( L.direction + V ); float a = mix( 0.75, 0.16, m.gloss ); a *= a; float nh = max( dot( N, h ), 0.0 ), d = nh * nh * ( a * a - 1.0 ) + 1.0, D = a * a / ( 3.1416 * d * d ), fr = 0.04 + 0.96 * pow( 1.0 - max( dot( V, h ), 0.0 ), 5.0 ); o.directSpecular += min( D * fr * 0.9, 2.2 ) * nl * L.color * clamp( m.specularStrength, 0.0, 2.0 ); }`;
const ALB = {
  blend: `{ float l = dot( diffuseColor.rgb, vec3( 0.3, 0.55, 0.15 ) ), up = normalize( vWN ).y * ( gl_FrontFacing ? 1.0 : -1.0 ); vec2 q = vW.xz; vec3 tallow = vec3( 0.235, 0.205, 0.155 );
#if defined( PAINT_BODY )
  diffuseColor.rgb = mix( vec3( l ), diffuseColor.rgb, 0.85 ) * 1.35; if ( uTintB.b > 1.5 ) { float ru = lkN( vec2( ( vO.x + vO.z ) * 16.0, vO.y * 1.6 ) ); diffuseColor.rgb = tallow * ( 0.55 + 1.6 * l ) * ( 0.8 + 0.4 * ru ); gN = normalize( mix( gN, normalize( vWN ), 0.35 ) ); paintGloss = 0.72; paintSpec = 0.60; lkW = 1.0; }
#elif defined( PAINT_LOCAL ) || defined( PAINT_CLOTH )
  diffuseColor.rgb = mix( vec3( l ), diffuseColor.rgb, 0.85 ) * 1.1;
#elif defined( PAINT_GROUND )
  float flat1 = smoothstep( 0.6, 0.9, up ), mud = smoothstep( 0.42, 0.60, lkPool( q * 0.8 + 30.0 ) - ( paintHi - 0.5 ) * 0.25 ); diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.50, 0.44, 0.38 ), mud ); paintGloss = mix( paintGloss, 0.66, mud ); paintSpec = mix( paintSpec, 0.55, mud ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.022, 0.021, 0.019 ), paintPool * 0.9 );
  float bl = smoothstep( 0.70, 0.76, lkPool( q * 1.1 + 3.7 ) + ( lkN( q * 9.0 ) - 0.5 ) * 0.10 - ( paintHi - 0.4 ) * 0.16 ) * flat1; diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.50, 0.10, 0.08 ) + vec3( 0.010, 0.001, 0.001 ), bl * 0.9 ); paintGloss = mix( paintGloss, 0.74, bl ); paintSpec = mix( paintSpec, 0.7, bl );
{ float c = lkNear( q ), T0 = mix( 1.0, 0.40, smoothstep( 0.08, 0.85, c ) ), e = 0.05, n1 = ( 0.5 - paintHi ) * 0.16, a = lkPool( q ) + n1, ax = lkPool( q + vec2( e, 0.0 ) ) + n1, az = lkPool( q + vec2( 0.0, e ) ) + n1, w = smoothstep( T0, T0 + 0.022, a ) * step( 0.001, c ) * smoothstep( 0.6, 0.9, up ), lip = smoothstep( T0, T0 + 0.10, a );
  if ( c > 0.0 ) { vec3 wn = normalize( vec3( -( ax - a ) / e * ( 1.35 - lip ) * 1.7, 1.0, -( az - a ) / e * ( 1.35 - lip ) * 1.7 ) ); float r0 = lkN( q * 3.2 ), r1 = lkN( ( q + vec2( 0.06, 0.0 ) ) * 3.2 ), r2 = lkN( ( q + vec2( 0.0, 0.06 ) ) * 3.2 ); wn = normalize( wn + vec3( r0 - r1, 0.0, r0 - r2 ) * 2.2 ); float rip = lkN( q * 5.0 + 3.0 * lkN( q * 2.0 ) ), old = smoothstep( 0.60, 0.64, lkN( q * 1.3 + 5.0 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb * mix( 1.0, 0.45, smoothstep( T0 - 0.10, T0, a ) ), tallow * mix( 0.66, 1.0, uInside ) * ( 0.62 + 0.45 * lip ) * ( 0.70 + 0.45 * rip ) * mix( 1.0, 0.72, old ), w ); gN = normalize( mix( gN, wn, w * 0.85 ) ); paintGloss = mix( paintGloss, 0.74, w ); paintSpec = mix( paintSpec, 0.62, w ); paintPool *= 1.0 - w; lkW = w; } }
#elif defined( PAINT_SWAY ) || defined( PAINT_LEAF )
  float hh = clamp( vO.y / 0.34, 0.0, 1.0 ), v1 = lkR( floor( q * 3.0 ) ).x; diffuseColor.rgb = mix( vec3( 0.030, 0.024, 0.016 ), mix( vec3( 0.135, 0.110, 0.070 ), vec3( 0.095, 0.085, 0.058 ), v1 ), hh * hh ) * ( 0.55 + 3.0 * l );
#else
  if ( up > 0.70 ) { float c = lkNear( q ), T0 = mix( 1.0, 0.40, smoothstep( 0.08, 0.85, c ) ), e = 0.05, n1 = ( 0.5 - paintHi ) * 0.16, a = lkPool( q ) + n1, ax = lkPool( q + vec2( e, 0.0 ) ) + n1, az = lkPool( q + vec2( 0.0, e ) ) + n1, w = smoothstep( T0, T0 + 0.022, a ) * step( 0.001, c ) * smoothstep( 0.6, 0.9, up ), lip = smoothstep( T0, T0 + 0.10, a );
  if ( c > 0.0 ) { vec3 wn = normalize( vec3( -( ax - a ) / e * ( 1.35 - lip ) * 1.7, 1.0, -( az - a ) / e * ( 1.35 - lip ) * 1.7 ) ); float r0 = lkN( q * 3.2 ), r1 = lkN( ( q + vec2( 0.06, 0.0 ) ) * 3.2 ), r2 = lkN( ( q + vec2( 0.0, 0.06 ) ) * 3.2 ); wn = normalize( wn + vec3( r0 - r1, 0.0, r0 - r2 ) * 2.2 ); float rip = lkN( q * 5.0 + 3.0 * lkN( q * 2.0 ) ), old = smoothstep( 0.60, 0.64, lkN( q * 1.3 + 5.0 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb * mix( 1.0, 0.45, smoothstep( T0 - 0.10, T0, a ) ), tallow * mix( 0.66, 1.0, uInside ) * ( 0.62 + 0.45 * lip ) * ( 0.70 + 0.45 * rip ) * mix( 1.0, 0.72, old ), w ); gN = normalize( mix( gN, wn, w * 0.85 ) ); paintGloss = mix( paintGloss, 0.74, w ); paintSpec = mix( paintSpec, 0.62, w ); paintPool *= 1.0 - w; lkW = w; } }
  else { float c = lkNear( q ); if ( c > 0.0 ) { float n = lkN( vec2( ( vW.x + vW.z ) * 2.6, ( vW.x - vW.z ) * 2.6 ) ), n2 = lkN( vec2( ( vW.x - vW.z ) * 7.0, vW.y * 0.6 ) ), w = smoothstep( 0.82, 0.70, up ) * smoothstep( 0.0, 0.08, up * 0.75 + n * 0.55 + n2 * 0.95 - mix( 2.2, 0.98, c ) ); diffuseColor.rgb = mix( diffuseColor.rgb, tallow * ( 0.7 + 0.4 * n ), w ); gN = normalize( mix( gN, normalize( vWN ), w * 0.75 ) ); paintGloss = mix( paintGloss, 0.74, w ); paintSpec = mix( paintSpec, 0.6, w ); lkW = w; } }
#endif
}
`,
  wax: `{ vec2 q = vW.xz; float up = normalize( vWN ).y; float l = dot( diffuseColor.rgb, vec3( 0.3, 0.55, 0.15 ) ); vec3 tallow = vec3( 0.37, 0.36, 0.335 ), soot = vec3( 0.030, 0.026, 0.026 );
#ifdef PAINT_GROUND
  float a = lkPool( q ), e = 0.05, ax = lkPool( q + vec2( e, 0.0 ) ), az = lkPool( q + vec2( 0.0, e ) ); float w = smoothstep( 0.49, 0.525, a ) * smoothstep( 0.6, 0.9, up ); float lip = smoothstep( 0.49, 0.56, a ); vec3 wn = normalize( vec3( -( ax - a ) / e * ( 1.3 - lip ) * 2.2, 1.0, -( az - a ) / e * ( 1.3 - lip ) * 2.2 ) );
  diffuseColor.rgb = mix( soot * 0.9 + vec3( l ) * vec3( 0.50, 0.46, 0.45 ), tallow * ( 0.62 + 0.42 * lip ) * ( 0.88 + 0.24 * br ), w ); gN = normalize( mix( gN, wn, w * 0.92 ) ); paintGloss = mix( paintGloss, 0.62, w ); paintSpec = mix( paintSpec, 0.34, w ); paintPool *= 1.0 - w; lkW = w;
#elif defined( PAINT_SWAY ) || defined( PAINT_LEAF )
  diffuseColor.rgb = vec3( 0.020, 0.018, 0.018 ) + l * 0.25; paintSpec *= 0.5;
#elif defined( PAINT_BODY )
  float red = smoothstep( 0.03, 0.12, diffuseColor.r - max( diffuseColor.g, diffuseColor.b ) * 1.25 ); diffuseColor.rgb = mix( mix( vec3( l ), diffuseColor.rgb, 0.45 ) * vec3( 1.15, 1.04, 0.9 ), diffuseColor.rgb * vec3( 1.7, 0.75, 0.65 ), red ); lkW = 0.35;
#elif defined( PAINT_LOCAL ) || defined( PAINT_CLOTH )
  lkW = 0.15;
#else
  float c = lkN( vec2( ( vW.x + vW.z ) * 2.6, ( vW.x - vW.z ) * 2.6 ) ), c2 = lkN( vec2( ( vW.x - vW.z ) * 6.0, vW.y * 0.7 ) ); float w = smoothstep( 0.0, 0.10, up + c * 0.95 + c2 * 0.35 - 0.78 ); diffuseColor.rgb = mix( soot + vec3( l ) * vec3( 0.55, 0.50, 0.48 ), tallow * ( 0.72 + 0.4 * c ), w ); gN = normalize( mix( gN, normalize( vWN ), w * 0.8 ) ); paintGloss = mix( paintGloss, 0.6, w ); paintSpec = mix( paintSpec, 0.34, w ); lkW = w;
#endif
}
`,
  grim: `{ float l = dot( diffuseColor.rgb, vec3( 0.3, 0.55, 0.15 ) );
#if defined( PAINT_BODY )
  diffuseColor.rgb = mix( vec3( l ), diffuseColor.rgb, 0.72 ) * vec3( 1.0, 0.94, 0.88 ) * 0.95;
#elif defined( PAINT_LOCAL ) || defined( PAINT_CLOTH )
  diffuseColor.rgb = mix( vec3( l ), diffuseColor.rgb, 0.8 );
#elif defined( PAINT_GROUND )
  float mud = smoothstep( 0.40, 0.62, lkPool( vW.xz * 0.8 + 30.0 ) ); diffuseColor.rgb = mix( vec3( l ), diffuseColor.rgb, 0.28 ) * mix( vec3( 1.02, 0.94, 0.82 ), vec3( 0.52, 0.42, 0.32 ), mud * 0.8 ); paintGloss = mix( paintGloss, 0.72, mud * 0.8 ); paintSpec = mix( paintSpec, 0.85, mud * 0.8 );
#else
  diffuseColor.rgb = mix( vec3( l ), diffuseColor.rgb, 0.25 ) * vec3( 1.0, 0.93, 0.80 ) * 0.9;
#endif
#ifdef PAINT_GROUND
  float bl = smoothstep( 0.74, 0.82, lkPool( vW.xz * 1.1 + 3.7 ) ) * smoothstep( 0.6, 0.9, normalize( vWN ).y ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.045, 0.006, 0.005 ), bl * 0.85 ); paintGloss = mix( paintGloss, 0.8, bl ); paintSpec = mix( paintSpec, 1.0, bl );
#endif
#if defined( PAINT_SWAY ) && ! defined( PAINT_LEAF )
  diffuseColor.rgb = ( l * 0.75 + 0.012 ) * vec3( 1.10, 0.95, 0.72 );
#endif
}
`,
  cut: `gN = normalize( mix( gN, normalize( vWN ), 0.25 ) );
` };
const EDGE = k => `{ vec3 V = normalize( vViewPosition ); float f = pow( 1.0 - clamp( dot( normal, V ), 0.0, 1.0 ), 2.0 ); outgoingLight += vec3( 0.50, 0.58, 0.62 ) * smoothstep( 0.10, 0.85, f ) * ( 0.35 + 0.65 * smoothstep( -0.3, 0.6, dot( gN, normalize( vec3( -0.62, 0.9, -0.5 ) ) ) ) ) * ${k} * ( 0.35 + diffuseColor.rgb * 2.5 ); }
`;
const END = {
  blend: `
#if defined( PAINT_BODY )
  if ( lkW < 0.5 ) ${EDGE('0.85')}
#elif defined( PAINT_LOCAL ) || defined( PAINT_CLOTH )
  ${EDGE('0.55')}
#endif
  outgoingLight += vec3( 0.030, 0.012, 0.003 ) * lkW;
`,
  wax: `
#if defined( PAINT_SWAY ) && ! defined( PAINT_LEAF )
  outgoingLight += vec3( 2.6, 0.75, 0.12 ) * smoothstep( 0.86, 1.0, vO.y / 0.44 ) * step( 0.86, lkR( floor( vW.xz * 2.0 ) ).x );
#endif
`, grim: '',
  /* ink: the tone of each spot is turned into cut lines that lie on the thing itself, so they do not swim when the camera moves */
  cut: `{ float d = length( vViewPosition ); float lum = dot( outgoingLight, vec3( 0.34, 0.5, 0.16 ) ); float tone = clamp( pow( lum * 2.6, 0.55 ), 0.0, 1.0 ); vec3 paper = vec3( 0.80, 0.70, 0.50 ), ink = vec3( 0.011, 0.009, 0.010 ); vec3 n = normalize( vWN ); float body = 0.0, keep = 0.0;
  float c; 
#if defined( PAINT_BODY ) || defined( PAINT_LOCAL ) || defined( PAINT_CLOTH )
  body = 1.0; c = vO.y * 34.0 + ( vO.x + vO.z ) * 15.0; tone = clamp( tone * 0.90, 0.0, 1.0 );
#elif defined( PAINT_GROUND )
  c = ( vW.x * 0.83 + vW.z * 0.56 ) * 13.0 + lkN( vW.xz * 0.9 ) * 3.4; tone = clamp( tone * 1.15 + 0.16, 0.0, 1.0 ); tone = mix( tone, 1.0, smoothstep( 0.42, 0.60, tone ) ); tone *= mix( 0.42, 1.0, smoothstep( 0.10, 0.34, paintHi ) );
#else
  c = abs( n.y ) > 0.72 ? ( vW.x * 0.56 - vW.z * 0.83 ) * 14.0 : vW.y * 15.0 + ( vW.x - vW.z ) * 3.0; c += lkN( vW.xz * 1.7 + vW.y ) * 2.2;
#endif
  float fw = fwidth( c ); float s = abs( fract( c ) - 0.5 ) * 2.0; float wob = ( br - 0.5 ) * 0.35; float ln = smoothstep( -fw * 1.6, fw * 1.6, s - ( 1.0 - clamp( tone * 1.35 + wob, 0.0, 1.0 ) ) * 1.05 ); ln = mix( ln, tone, smoothstep( 0.55, 0.95, fw ) );
  float blk = smoothstep( 0.16, 0.22, tone + wob * 0.2 ); vec3 flat3 = paper;
  float red = diffuseColor.r - max( diffuseColor.g, diffuseColor.b ) * 1.30; if ( body > 0.5 ) { flat3 = mix( paper * 0.92, vec3( 0.52, 0.030, 0.018 ), smoothstep( 0.02, 0.06, red ) ); }
#ifdef PAINT_CLOTH
  flat3 = vec3( 0.56, 0.030, 0.018 ); ln = max( ln, step( 0.30, tone ) );
#endif
#if defined( PAINT_SWAY ) && ! defined( PAINT_LEAF )
  ln = smoothstep( 0.30, 0.36, tone + 0.18 * lkR( floor( vW.xz * 3.0 ) ).x ); blk = 1.0; flat3 = vec3( 0.40, 0.27, 0.13 ); ln = 1.0;
#endif
#ifdef PAINT_LEAF
  ln = 1.0; blk = 1.0; flat3 = vec3( 0.30, 0.19, 0.09 ) * ( 0.7 + 0.5 * tone );
#endif
  vec3 k = mix( ink, flat3, ln * blk );
#ifdef PAINT_BODY
  k = mix( k, vec3( 0.9, 0.8, 0.6 ), clamp( max( uFlash.r, max( uFlash.g, uFlash.b ) ), 0.0, 1.0 ) * 0.6 );
  if ( uBurn > 0.0 ) k += vec3( 0.9, 0.5, 0.05 ) * uBurn;
#endif
  if ( body > 0.5 && uTintB.r > 1.5 ) k = mix( ink, paper, step( 0.60, tone ) * ln );
  float warm = clamp( ( outgoingLight.r - outgoingLight.b * 1.6 ) * 2.4 - 0.10, 0.0, 1.0 ) * ( 1.0 - body ); k *= mix( vec3( 1.0 ), vec3( 1.10, 0.66, 0.16 ), warm * 0.85 ); outgoingLight = k; }
#if defined( PAINT_SWAY ) || defined( PAINT_LEAF )
diffuseColor.a = 0.0;
#else
diffuseColor.a = 1.0;
#endif

` };
export function restyle(s) { if (!LOOK) return; let f = s.fragmentShader; const R = (a, b) => { if (typeof a === 'string' ? !f.includes(a) : !a.test(f)) throw Error('look: no ' + a); f = f.replace(a, b); };
  R('#define RE_Direct RE_Direct_Lambert', '#define RE_Direct RE_Direct_Lambert'); R('float hash2( vec2 p )', F + 'float hash2( vec2 p )');
  R('{ float wet = uWet', ALB[LOOK] + '{ float wet = uWet'); R('gl_FragColor = vec4( max( outgoingLight', END[LOOK] + 'gl_FragColor = vec4( max( outgoingLight');
  R('directLight.color *= paintSky;', LOOK === 'wax' ? 'directLight.color *= mix( 1.0, paintSky, 0.35 );' : '');
  if (LOOK === 'blend') { f = f.replace(/diffuseColor\.a = [\d.]+;/, '\n#ifdef PAINT_HERO\ndiffuseColor.a = 1.0;\n#else\ndiffuseColor.a = 0.0;\n#endif\n'); Object.assign(s.uniforms, WAXU);
    /* Wren's own cloth counts as a hand's breadth nearer the eye than it is, so a knee or a hip just under it never shows through */
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n#if defined( PAINT_HERO ) && defined( PAINT_CLOTH )\n{ vec4 n = projectionMatrix * vec4( mvPosition.xyz - normalize( mvPosition.xyz ) * 0.085, 1.0 ); gl_Position.z = n.z / n.w * gl_Position.w; }\n#endif`);
    /* grass and litter are buried where wax has run over them: the whole thing goes, so nothing is left sticking through */
    s.vertexShader = s.vertexShader.replace('void main() {', `#if defined( USE_INSTANCING ) && ( defined( PAINT_BURIED ) || ( defined( PAINT_SWAY ) && ! defined( PAINT_LEAF ) ) )\n#define BURY\n${F}\n#endif\nvoid main() {`).replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef BURY\n{ vec2 q = ( modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xz; float c = lkNear( q ); if ( c > 0.0 && lkPool( q ) > mix( 1.0, 0.40, smoothstep( 0.08, 0.85, c ) ) - 0.03 ) transformed *= 0.0; }\n#endif`); R('float wd = smoothstep( 0.30, 0.70, wb * 0.6 + wb2 * 0.4 ); diffuseColor.rgb *= mix( vec3( 0.58, 0.68, 0.84 ), vec3( 1.30, 1.16, 0.96 ), wd );', 'diffuseColor.rgb *= 0.95;'); f = f.replaceAll('outgoingLight += uRimC * f *', 'outgoingLight += ( 1.0 - 0.85 * lkW ) * uRimC * f *').replace('outgoingLight * 1.10 + uRimC * f * 0.42', 'outgoingLight * 1.10 + uRimC * f * 0.42 * ( 1.0 - 0.9 * lkW )'); R('vec3( fl.x, 0.0, -fl.y )', 'vec3( fl.x, 0.0, fl.y )'); }
  if (LOOK !== 'cut') R(/float nl = dot\( N, L\.direction \), w = [\s\S]*?0\.45 \);\n}/, LOOK === 'wax' ? WAXL : LOOK === 'blend' ? BLENDL : GRIML);
  f = f.replace(/gN = bend\( gN, bN\.rg \* 2\.0 - 1\.0, ([\d.]+) \); diffuseColor\.rgb \*= 0\.80 \+ 0\.42 \* br;/, LOOK === 'grim' || LOOK === 'blend' ? 'diffuseColor.rgb *= 0.92 + 0.16 * br;' : 'gN = bend( gN, bN.rg * 2.0 - 1.0, $1 * 0.35 ); diffuseColor.rgb *= 0.88 + 0.24 * br;'); s.fragmentShader = f; }
/* colour and finish of the whole picture */
export const GRADE = {
  blend: 'vec3 k = vec3( dot( c, vec3( 0.3, 0.55, 0.15 ) ) ); c = mix( k, c, 0.90 ); c = mix( c, c * c * ( 3.0 - 2.0 * c ), 0.40 ); c *= mix( vec3( 0.93, 1.0, 0.98 ), vec3( 1.03, 1.0, 0.95 ), smoothstep( 0.03, 0.4, k.r ) );',
  wax: 'vec3 k = vec3( dot( c, vec3( 0.3, 0.55, 0.15 ) ) ); c = mix( k, c, 1.12 ); c = pow( c, vec3( 1.10 ) ) * 1.04;',
  grim: 'vec3 k = vec3( dot( c, vec3( 0.3, 0.55, 0.15 ) ) ); c = mix( k, c, 0.80 ); c = mix( c, c * c * ( 3.0 - 2.0 * c ), 0.45 ); c *= mix( vec3( 0.92, 1.0, 0.96 ), vec3( 1.03, 1.0, 0.95 ), smoothstep( 0.03, 0.4, k.r ) );' };
/* the sky's light, the same at every hour for these tests */
export const SKIES = {
  blend: { sun: 0xc8d2d2, k: 6.6, dir: [-.62, .74, -.42], up: 0x66737a, down: 0x2a2620, h: 2.0, fog: 0x14181a, mist: 0x39403f, rim: 0x6c7a80 },
  wax: { sun: 0xd4dccc, k: .95, dir: [-.75, .62, -.45], up: 0x302f2e, down: 0x1c120c, h: .42, fog: 0x0a0807, mist: 0x3a2a1c, rim: 0xd4dccc },
  grim: { sun: 0xc4d0d2, k: 7.5, dir: [-.62, .80, -.38], up: 0x5d6a70, down: 0x2a2620, h: 1.0, fog: 0x14181a, mist: 0x39403f, rim: 0x6c7a80 },
  cut: { sun: 0xfff2dc, k: 2.9, dir: [-.75, .60, .10], up: 0x8a8a8a, down: 0x3a3a3a, h: .70, fog: 0xa08a5c, mist: 0xa08a5c, rim: 0x707070 } };

export const GRASS = { blend: [.8, 1.0], wax: [.45, 1.15], grim: [.55, .85], cut: [.16, 1.25] }[LOOK] || [1, 1];
/* things only this look has, set round the place of the test fight */
export function props(K) { const { rr, R, cluster, lights, I, W, X, beam } = K, y = (x, z) => K.field(x, z);
  if (LOOK === 'wax') { for (const [x, z, n, w, k] of [[5.3, .9, 16, .7, 15], [10.9, .2, 18, .8, 17], [11.6, 4.3, 14, .7, 12], [4.6, 4.9, 15, .8, 13], [8.2, -2.2, 12, .7, 10]]) { cluster(x, y(x, z), z, n, w, .75); lights.push({ x, y: y(x, z) + 1.1, z, c: new T.Color(0xffc890), k, range: 6.5, p: x }); } }
  if (LOOK === 'grim') { for (const [x, z, a, h] of [[10.6, -.6, .3, 2.3], [11.2, -.2, -.25, 1.9], [11.7, .5, .15, 2.5], [4.5, .6, -.3, 2.1], [4.1, 1.3, .25, 1.7], [12.3, 3.4, -.2, 2.0], [3.9, 4.6, .3, 1.8]]) { const b = y(x, z); X.add(K.tube([[x, b - .2, z, .085], [x + a * h * .25, b + h * .5, z + .1, .07], [x + a * h * .5, b + h, z + .2, .006]], 6, { edge: () => .5 }), { col: 0x3a2c20 }); } for (const [x, z] of [[10.9, 1.2], [4.6, 2.2]]) lights.push({ x, y: y(x, z) + 1.6, z: z - 1.5, c: new T.Color(0xff7a30), k: 16, range: 6, p: x }); } }

/* one huge thing a long way off: a candle the size of a mountain, and it is burning */
export function landmark({ T, G, paint, lathe, rock, Pile }) {
  const P = new Pile(), add = (x, z, r, h, s) => P.add(lathe([[1.9, 0, .1], [1.55, .08, .1], [1.25, .2, .1], [1.08, .4, .1], [1, .7, .1], [1.04, .9, .2], [1.10, .97, .6], [.98, 1, .6], [.6, .975, 0], [.05, .96, 0]], 40, { bump: (e, v) => .10 * Math.max(0, Math.sin(e * 5 + s)) * (1.2 - v) + .07 * Math.sin(e * 11 + v * 6 + s) + .03 * Math.sin(e * 23) }), { at: [x, -4, z], size: [r, h, r], col: 0xffffff });
  add(4, -62, 8.5, 66, 1); add(-9, -60, 4.6, 40, 2.4); add(17, -64, 5.2, 47, 4.2); add(23, -58, 2.8, 30, 5); add(-15, -66, 2.6, 27, .6);
  const m = P.mesh(paint({ color: 0xb9a684, vc: true, edge: true, spec: .3, gloss: .5 })); m.castShadow = m.receiveShadow = false; m.frustumCulled = false; G.add(m);
  const C = { wax: [[.004, .004, .004], [.040, .038, .033], [1.05, 1.08, .92]], grim: [[.020, .024, .027], [.085, .095, .097], [2.2, 1.15, .5]], cut: [[.80, .70, .50], [.80, .70, .50], [.9, .42, .04]] }[LOOK] || [[.006, .012, .03], [.03, .05, .1], [2.2, 1.1, .4]], v3 = c => `vec3( ${c.map(q => q.toFixed(4)).join(', ')} )`;
  const sky = new T.Mesh(new T.PlaneGeometry(700, 420), new T.ShaderMaterial({ depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v; void main() { v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }', fragmentShader: `varying vec2 v; void main() { vec2 p = v - vec2( -14., 32. ) + vec2( 14. - ${'4.'} + 4., 0. ); p = v - vec2( 4., 34. ); float d = length( p * vec2( 1., .9 ) ); vec3 c = mix( ${v3(C[1])}, ${v3(C[0])}, smoothstep( -40., 60., v.y ) );
    ${LOOK === 'cut' ? `float wv = v.y + 2.2 * sin( v.x * .045 + 1. ) + 1.1 * sin( v.x * .11 + v.y * .09 ), ln = abs( fract( wv * .42 ) - .5 ) * 2., w = fwidth( wv * .42 ) * 2.; float t = smoothstep( 22., 120., d ); c = mix( c, vec3( .011, .009, .010 ), smoothstep( -w, w, ln - ( 1. - t * .95 ) ) * step( 24., d ) ); c = mix( c, vec3( .86, .40, .03 ), step( d, 20. ) ); c = mix( c, vec3( .011, .009, .010 ), step( abs( d - 21.2 ), .45 ) );` : `c += ${v3(C[2])} * ( .34 * exp( -d / 9. ) + .07 * exp( -d / 34. ) );`} gl_FragColor = vec4( c, 1. ); }` })); sky.position.set(0, 28, -84); sky.renderOrder = -5; sky.frustumCulled = false; G.add(sky);
  const fl = new T.Mesh(new T.PlaneGeometry(15, 26), new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }', fragmentShader: `varying vec2 v; void main() { float w = .34 * sqrt( smoothstep( -.02, .22, v.y ) ) * pow( 1. - v.y, .75 ) * ( 1. + .25 * sin( v.y * 3.1 ) ), x = abs( v.x - .5 - .05 * sin( v.y * 5. ) ); float a = smoothstep( w, w * .55, x ); ${LOOK === 'cut' ? 'gl_FragColor = vec4( mix( vec3( .011, .009, .010 ), vec3( .95, .88, .7 ), step( x, w * .62 ) ), step( x, w ) );' : `gl_FragColor = vec4( mix( ${v3(C[2])}, vec3( 3. ), smoothstep( w * .7, 0., x ) * ( 1. - v.y ) ) * 1.6, a );`} }` })); fl.position.set(4, 71, -60); G.add(fl); }

/* ---- shapes that hold up in sharp detail ---- */
const f3 = (x, y, z) => (n2(x + z * .7, y) + n2(y + 5 + x * .3, z) + n2(z + 9, x + y * .5)) / 3;
/* weather a shape: ridges, chips and cracks, the same for points that share a place, so nothing tears open */
export function weather(g, k = .08, fine = 1) { const P = g.attributes.position, N = g.attributes.normal, E = g.attributes.edge; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.abs(f3(x * 2.1 * fine, y * 2.1 * fine, z * 2.1 * fine) - .5) * 2, b = f3(x * 6 * fine + 3, y * 6 * fine, z * 6 * fine) - .5, c = Math.abs(f3(x * 11 * fine, y * 11 * fine + 7, z * 11 * fine) - .5), l = Math.hypot(x, y, z) || 1, d = -k * (1 - a) ** 3 * 1.3 + k * b * .9 - k * c * .5; P.setXYZ(i, x + x / l * d, y + y / l * d, z + z / l * d); if (E) E.setY(i, E.getY(i) * (1 - .45 * (1 - a) ** 4)); } g.computeVertexNormals(); return g; }
/* a cut stone with knocked corners and pitted sides */
export function hewn(seed, rough = .10) { const g = new T.BoxGeometry(1, 1, 1, 4, 3, 4), P = g.attributes.position, e = []; for (let i = 0; i < P.count; i++) { let p = [P.getX(i), P.getY(i), P.getZ(i)]; const near = p.map(v => Math.max(0, Math.abs(v) - .24) / .26), s = near[0] + near[1] + near[2], m = Math.max(...near), rim = s - m; const n = f3(p[0] * 3 + seed * 7, p[1] * 3, p[2] * 3 + seed), n1 = f3(p[0] * 9 + seed, p[1] * 9, p[2] * 9); const d = 1 - rim * .05 * (1 + 2.6 * Math.max(0, n - .5) * 2) - (n1 - .5) * rough; p = p.map(v => v * d); P.setXYZ(i, ...p); e.push(Math.min(1, rim * .8), .5 + .5 * Math.min(1, (p[1] + .5) * 2)); } g.setAttribute('edge', new T.Float32BufferAttribute(e, 2)); g.computeVertexNormals(); return g; }
/* dead grass: many thin blades, some broken over */
export function deadGrass(q) { const pos = [], nor = [], idx = []; for (let b = 0; b < 14; b++) { const a = q() * 6.28, r = .03 + Math.sqrt(q()) * .20, l = .12 + q() * q() * .42, w = .0045 + q() * .0055, bx = Math.cos(a) * r, bz = Math.sin(a) * r, lean = .05 + q() * .30, da = a + (q() - .5) * 1.8, br = q() < .28 ? .45 + q() * .3 : 2, s = pos.length / 3, sx = Math.cos(da + 1.57) * w, sz = Math.sin(da + 1.57) * w; for (const t of [0, .4, .75, 1]) { const o = t > br ? (t - br) * .9 : 0, X = bx + Math.cos(da) * (lean * t * t + o * l), Z = bz + Math.sin(da) * (lean * t * t + o * l), Y = l * (t > br ? br - (t - br) * .35 : t), k = 1 - t * .9; pos.push(X - sx * k, Y, Z - sz * k, X + sx * k, Y, Z + sz * k); nor.push(Math.cos(da) * .4, .9, Math.sin(da) * .4, Math.cos(da) * .4, .9, Math.sin(da) * .4); } for (let i = 0; i < 3; i++) { const c = s + i * 2; idx.push(c, c + 1, c + 3, c, c + 3, c + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); g.normalizeNormals(); return g; }
