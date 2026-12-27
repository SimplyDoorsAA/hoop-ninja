/* The light of the open land. One low, strong light (moon, dusk or fire in the sky) comes in from the side in every land: it throws the shadows of the hero, his foes and whatever stands near him,
   and all painted shadows, the far hills and the rims of the trees reckon with the same direction. Near lamps are held back by themselves (LAMPCAP), so that the great light keeps its full contrast. */
import * as T from './three.module.min.js';
import { PHONE } from './phone.js';
/* az: degrees clockwise from north; el: degrees above the ground; k: its strength; amb: what fills the shade; dark: how black painted shade gets */
export const SUN = [
  { az: -66, el: 30, k: 2.0, amb: 0.88 },
  { az: 68, el: 24, k: 2.9, amb: 0.92 },
  { az: -70, el: 26, k: 2.0, amb: 0.7 },
  { az: 62, el: 27, k: 1.5, amb: 0.6 },
  { az: 64, el: 21, k: 1.7, amb: 0.66 },
  { az: -64, el: 34, k: 3.0, amb: 1.05 }];
export const toSun = (k, out = new T.Vector3()) => { const s = SUN[k], a = s.az * Math.PI / 180, e = s.el * Math.PI / 180; return out.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
/* where a shadow falls: metres along x and z for every metre of height. Very long ones are cut short, or they would cover everything */
export const fall = k => { const s = SUN[k], a = s.az * Math.PI / 180, l = Math.min(1.35, 1 / Math.tan(s.el * Math.PI / 180)); return [-Math.sin(a) * l, Math.cos(a) * l]; };
{ const C = T.ShaderChunk, mark = '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'; if (C.lights_fragment_begin.includes(mark) && !C.lights_fragment_begin.includes('LAMPCAP')) C.lights_fragment_begin = C.lights_fragment_begin.replace(mark, `#ifndef LAMPCAP
#if NUM_DIR_LIGHTS > 0
{ float rimK = pow( 1.0 - max( 0.0, dot( normal, geometryViewDir ) ), 3.0 ), rimS = 0.35 + 0.65 * smoothstep( -0.3, 0.7, dot( normal, directionalLights[ 0 ].direction ) ); reflectedLight.indirectDiffuse += material.diffuseColor * directionalLights[ 0 ].color * 0.045 + ( material.diffuseColor * 0.7 + 0.04 ) * directionalLights[ 0 ].color * rimK * rimS * 0.30; }
#endif
#endif
#ifdef LAMPCAP
{ vec3 lq = reflectedLight.directDiffuse; float lit = max( lq.r, max( lq.g, lq.b ) ), k = lit > 0.0001 ? LAMPCAP * ( 1.0 - exp( -lit / LAMPCAP ) ) / lit : 1.0; reflectedLight.directDiffuse *= k; reflectedLight.directSpecular *= k; lq = reflectedLight.directSpecular; lit = max( lq.r, max( lq.g, lq.b ) ); if (lit > 0.0001) reflectedLight.directSpecular *= LAMPCAP * 0.6 * ( 1.0 - exp( -lit / (LAMPCAP * 0.6) ) ) / lit; }
#endif
` + mark); }
/* one map of real shadows, laid close round the hero and moved with him in whole steps, so that its edges do not crawl */
const V = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
const NEAR = PHONE ? 1280 : 1536;   /* the sharp shadows close by; a phone's are a little smaller, which more than pays for the wide map in farshade.js */
export function castMoon(moon, scene) { const S = moon.shadow; moon.castShadow = true; S.mapSize.set(NEAR, NEAR); S.bias = -0.0012; S.normalBias = 0.035; S.radius = 2.4; const c = S.camera; c.left = -13; c.right = 13; c.top = 13; c.bottom = -13; c.near = 1; c.far = 96; c.updateProjectionMatrix(); scene.add(moon.target); }
export function followMoon(moon, k, x, z, fx = 0, fz = 0) { toSun(k, V); X.crossVectors(UP, V).normalize(); Y.crossVectors(V, X); const s = 26 / NEAR * 4, px = x + fx * 5, pz = z + fz * 5, a = Math.round((px * X.x + pz * X.z) / s) * s, b = Math.round((px * Y.x + pz * Y.z) / s) * s, d = -(a * X.y + b * Y.y) / V.y;
  const T0 = moon.target.position.copy(X).multiplyScalar(a).addScaledVector(Y, b).addScaledVector(V, d); moon.position.copy(T0).addScaledVector(V, 48); moon.target.updateMatrixWorld(); }
