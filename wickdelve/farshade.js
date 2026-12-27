/* Real shadows far out. The near map (light.js) follows the hero closely and is drawn anew for every picture; it holds the hero, his foes and what stands within 13 metres.
   This is a second, wider map of what never moves: trees, stones, ruins, walls. It reaches out to 55 metres (40 on a phone) and is drawn anew only when the hero has gone a few steps,
   so it costs next to nothing while one plays. Both look along the same light, so a place in the near map is the same place in the wide one, only moved and shrunk: that is all the shaders are told (uFarK, uFarO). */
import * as T from './three.module.min.js';
import { toSun } from './light.js';
import { PHONE } from './phone.js';
const HALF = PHONE ? 40 : 55, SIZE = PHONE ? 1024 : 2048, DEEP = 220, STEP = 5;
/* one and the same number or picture for every material: a copy of it is itself */
const one = v => { v.clone = () => v; return v; };
const K = one(new T.Vector4(1, 1, 1, 0)), O = one(new T.Vector3());   /* K: how much smaller, and whether it is in use */
const deep = one(new T.DepthTexture(SIZE, SIZE, T.UnsignedShortType)); deep.compareFunction = T.LessEqualCompare; deep.magFilter = deep.minFilter = T.LinearFilter;
for (const k of ['standard', 'physical']) Object.assign(T.ShaderLib[k].uniforms, { uFar: { value: deep }, uFarK: { value: K }, uFarO: { value: O } });
/* the shaders: how far the wide map holds (1 inside it, 0 at its rim), and what it says. Trees and stones ask only the wide one (FARONLY): in the near one they would lie in the shadow of their own plain stand-ins */
{ const C = T.ShaderChunk, call = 'getShadow( directionalShadowMap[ i ]', at = C.lights_fragment_begin.indexOf(call), end = C.lights_fragment_begin.indexOf(': 1.0;', at);
  if (at > 0 && !C.lights_fragment_begin.includes('farShade')) {
    C.shadowmap_pars_fragment += `
#if defined( STANDARD ) && defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  #define FARSHADE
  uniform mediump sampler2DShadow uFar; uniform vec4 uFarK; uniform vec3 uFarO;
  float farLit = 1.0;
  float farCover() { vec2 q = abs( vDirectionalShadowCoord[ 0 ].xy * uFarK.xy + uFarO.xy - 0.5 ); return uFarK.w * ( 1.0 - smoothstep( 0.40, 0.49, max( q.x, q.y ) ) ); }
  float farShade() { float c = farCover(); if ( c <= 0.0 ) return 1.0; vec3 p = vDirectionalShadowCoord[ 0 ].xyz * uFarK.xyz + uFarO;
    #ifdef FARONLY
    p.z -= ${(0.35 / DEEP).toFixed(6)};
    #else
    p.z -= ${(0.12 / DEEP).toFixed(6)};
    #endif
    const float e = ${(0.75 / SIZE).toFixed(6)}; float s = texture( uFar, p + vec3( e, e, 0.0 ) ) + texture( uFar, p + vec3( - e, e, 0.0 ) ) + texture( uFar, p + vec3( e, - e, 0.0 ) ) + texture( uFar, p - vec3( e, e, 0.0 ) );
    return 1.0 - c * ( 1.0 - s * 0.25 ); }
#endif`;
    const a = C.lights_fragment_begin.lastIndexOf('directLight.color *=', at), old = C.lights_fragment_begin.slice(a, end + 6);
    C.lights_fragment_begin = C.lights_fragment_begin.replace(old, `
#if defined( FARSHADE ) && UNROLLED_LOOP_INDEX == 0
  if ( receiveShadow ) { farLit = farShade(); directLight.color *= farLit; }
#endif
#ifndef FARONLY
${old}
#endif`);
    /* under a tree or behind a wall less of the sky is seen as well */
    C.lights_fragment_end += `
#ifdef FARSHADE
  reflectedLight.indirectDiffuse *= 0.68 + 0.32 * farLit;
#endif`; } }

export function makeFar(renderer, scene, moon, root) {
  const X = { on: true, tris: 0, times: 0 }, to = new T.WebGLRenderTarget(SIZE, SIZE, { format: T.RedFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }); to.depthTexture = deep; renderer.initRenderTarget(to);   /* it must be on the chip before the first thing is drawn that asks for it */
  const eye = new T.OrthographicCamera(-HALF, HALF, HALF, -HALF, 1, DEEP), S = new T.Scene(), plain = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide }), sets = new Map(); S.matrixAutoUpdate = false;
  const V = new T.Vector3(), A = new T.Vector3(), B = new T.Vector3(), UP = new T.Vector3(0, 1, 0), N = new T.Matrix4(), F = new T.Matrix4(), half = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  let ax = 1e9, az = 1e9, seen = '', drawn = false;
  /* the crowds of trees and stones of the land: [mesh, shape, material]; they share their places with the ones that are seen */
  X.crowds = list => { for (const o of S.children.slice()) if (o.crowd) { S.remove(o); } for (const [m, geo, mat] of list) { const o = new T.InstancedMesh(geo, mat || plain, 0); o.instanceMatrix = m.instanceMatrix; o.count = m.count; o.crowd = m; o.matrixAutoUpdate = false; o.boundingSphere = m.boundingSphere; S.add(o); } ax = 1e9; };
  /* the walls: every building brings plain hidden boxes for its shadow already, and they may turn up late, when it has been built */
  const walls = () => { let id = ''; const now = new Set(); root.traverseVisible(m => { if (m.isMesh && m.castShadow && m.material.colorWrite === false && !m.userData.near) { now.add(m); id += m.id + ','; } }); if (id === seen) return false; seen = id;
    for (const [m, o] of sets) if (!now.has(m)) { S.remove(o); sets.delete(m); }
    for (const m of now) if (!sets.has(m)) { let o; if (m.isInstancedMesh) { o = new T.InstancedMesh(m.geometry, plain, 0); o.instanceMatrix = m.instanceMatrix; o.count = m.count; } else o = new T.Mesh(m.geometry, plain); o.frustumCulled = false; o.matrixAutoUpdate = false; m.updateWorldMatrix(true, false); o.matrix.copy(m.matrixWorld); o.matrixWorld.copy(m.matrixWorld); sets.set(m, o); S.add(o); } return true; };
  X.again = () => { ax = 1e9; };
  let tick = 0;
  X.follow = (k, x, z) => {
    if (!X.on) { K.w = 0; return; } if (++tick % 20 === 0 && walls()) ax = 1e9; toSun(k, V); A.crossVectors(UP, V).normalize(); B.crossVectors(V, A);
    if (Math.hypot(x - ax, z - az) > STEP) { if (ax > 1e8) walls(); ax = x; az = z; const s = HALF * 2 / SIZE, a = Math.round((x * A.x + z * A.z) / s) * s, b = Math.round((x * B.x + z * B.z) / s) * s, d = -(a * A.y + b * B.y) / V.y;   /* whole steps, so the edges do not crawl */
      V.multiplyScalar(DEEP / 2); eye.position.copy(A).multiplyScalar(a).addScaledVector(B, b).addScaledVector(V, d * 2 / DEEP); F.lookAt(V, new T.Vector3(), UP); eye.quaternion.setFromRotationMatrix(F); eye.position.add(V); eye.updateMatrixWorld();
      for (const o of S.children) if (o.crowd) o.visible = Math.hypot(Math.max(0, Math.abs(o.crowd.boundingSphere.center.x - x) - 21), Math.max(0, Math.abs(o.crowd.boundingSphere.center.z - z) - 21)) < HALF * 1.45;
      const was = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; try { renderer.setRenderTarget(to); renderer.render(S, eye); drawn = true; X.times++; X.tris = renderer.info.render.triangles; } finally { renderer.setRenderTarget(was); renderer.shadowMap.autoUpdate = auto; } }
    /* where the near map lies in the wide one */
    moon.updateMatrixWorld(); moon.target.updateMatrixWorld(); const sh = moon.shadow; sh.updateMatrices(moon); N.copy(sh.matrix).invert(); F.multiplyMatrices(half, eye.projectionMatrix).multiply(eye.matrixWorldInverse).multiply(N); const e = F.elements; K.set(e[0], e[5], e[10], drawn ? 1 : 0); O.set(e[12], e[13], e[14]); };
  /* only the open land knows this map; portraits and other small stages have a light of their own */
  let keep = 0; const b0 = scene.onBeforeRender, a0 = scene.onAfterRender; scene.onBeforeRender = function (...q) { K.w = keep; b0.apply(this, q); }; scene.onAfterRender = function (...q) { a0.apply(this, q); K.w = 0; };
  const go = X.follow; X.follow = (...q) => { go(...q); keep = K.w; K.w = 0; }; X.rest = () => { keep = K.w = 0; };
  return X;
}
