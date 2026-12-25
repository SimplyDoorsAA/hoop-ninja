/* The Gloam Tide, last of the guardians: a drowned king with bones lashed to his back and a cold light in his ribs, shaped in tide.js.
   One side of the hall goes dark, so cross the line into the light. Rings of dark water with one gap each. Calls Ashwings at half life.
   He stands in his own swell: it rolls, climbs before he strikes and drags behind him, and drowned people reach up out of it. The warnings are always drawn over the water.
   Rules are in step(), movement of the parts is in pose(). Beaten, he sinks to his knees and stays there while the water runs out from under him. */
import * as T from './three.module.min.js';
import { grim } from './gore.js';
import { picture } from './sculpt.js';
import { Mob } from './monsters2.js';
import { tideShapes, waterSheet, EYES, HEART, SHOULDER } from './tide.js';
import { SKIN } from './tide-skin.js';
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export const TIDE = { r: 1.0, hp: 3200, walk: 1.0, darkWarn: 2.0, darkHit: 14, darkGap: 1.2, ringGo: 3.2, ringGap: 1.4, ringWait: 1.6, ringThick: 0.2, ringHit: 11, ringFar: 13, safeR: 1.5 };
const f3 = v => v.map(q => q.toFixed(4)).join(', ');
const NOISE = `float wH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wH(i), wH(i + vec2(1, 0)), f.x), mix(wH(i + vec2(0, 1)), wH(i + vec2(1, 1)), f.x), f.y); }
`;
/* his skin: things that hang swing, shoulder plates ride with the arms, ribs and eyes shine, and the light catches the torn edge */
function drowned(m, U) {
  const base = m.onBeforeCompile; m.customProgramCacheKey = () => 'tide-king';
  m.onBeforeCompile = (sh, r) => { base(sh, r); Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aFx; varying vec4 vFx; uniform vec2 uSway; uniform float uT, uBeard; uniform vec4 uPlate;
vec3 rideT(vec3 p, vec3 c) { float s = sign(c.x), a = s > 0.0 ? uPlate.x : uPlate.z, b = s > 0.0 ? uPlate.y : uPlate.w; a *= s; p = vec3(cos(a) * p.x - sin(a) * p.y, sin(a) * p.x + cos(a) * p.y, p.z); return vec3(p.x, cos(b) * p.y - sin(b) * p.z, sin(b) * p.y + cos(b) * p.z); }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
if (aFx.x < -0.5) objectNormal = rideT(objectNormal, position);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vFx = aFx;
if (aFx.x < -0.5) { vec3 c = vec3(sign(position.x) * ${SHOULDER[0].toFixed(4)}, ${f3(SHOULDER.slice(1))}); transformed = c + rideT(transformed - c, position); }
else if (aFx.x > 0.0) { float h = aFx.x; transformed.xz += uSway * h + 0.05 * h * vec2(sin(uT * 1.5 + position.y * 4.0 + position.x * 5.0), 0.6 * cos(uT * 1.2 + position.y * 5.0 + position.x * 3.0)); transformed.y += 0.45 * h * dot(uSway, uSway); if (aFx.w < -0.5) transformed.z += uBeard * h * smoothstep(0.0, 0.2, position.z); }`);
    sh.fragmentShader = sh.fragmentShader.replace('varying vec3 vGp;', 'varying vec3 vGp; varying vec4 vFx; uniform float uHeart, uEye, uT;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = 0.22 * clamp(vFx.w, 0.0, 1.0); roughnessFactor *= mix(1.0, 0.92, clamp(vFx.w, 0.0, 1.0));')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if (vFx.y > 1.5) totalEmissiveRadiance += vec3(0.62, 0.95, 1.1) * uEye;
else if (vFx.y > 0.01) { float n = gN(vec3(vGp.xy * 9.0, uT * 0.5)) * 0.7 + 0.6 * gN(vec3(vGp.xy * 21.0 + 5.0, uT * 0.9)); totalEmissiveRadiance += diffuseColor.rgb * vec3(0.8, 1.0, 1.1) * vFx.y * uHeart * (0.25 + n) * 2.1; }
totalEmissiveRadiance += vec3(0.05, 0.62, 0.72) * vFx.z * vFx.z * uHeart * (0.35 + diffuseColor.rgb) * 1.1;`).replace('#include <opaque_fragment>', 'outgoingLight *= 1.0 - 0.94 * clamp(-vFx.y, 0.0, 1.0);\n#include <opaque_fragment>'); };
  return m;
}
/* the drowned: one body, set out many times; the shader lifts the arms, claws with the hands and tips the head */
function crowd(m, U) {
  const base = m.onBeforeCompile; m.customProgramCacheKey = () => 'tide-crowd';
  m.onBeforeCompile = (sh, r) => { base(sh, r); Object.assign(sh.uniforms, U);
    const turn = (v, o) => `{ float ph = instanceMatrix[3][0] * 7.0 + instanceMatrix[3][2] * 13.0, e = aJ.y * (0.35 + 0.55 * sin(uT * 2.3 + ph + aJ.z * 1.9)), a = aJ.x * (0.62 + 0.42 * sin(uT * 1.5 + ph * 1.7 + aJ.z * 1.4)), h = aJ.w * 0.28 * sin(uT * 1.1 + ph * 2.0), y0; vec3 p = ${v};
p -= ${o}vec3(0.0, 0.121, 0.2145); y0 = p.y; p.y = cos(e) * y0 + sin(e) * p.z; p.z = cos(e) * p.z - sin(e) * y0; p += ${o}vec3(0.0, 0.044, 0.187); y0 = p.y; p.y = cos(a) * y0 + sin(a) * p.z; p.z = cos(a) * p.z - sin(a) * y0; p += ${o}vec3(0.0, 0.077, 0.0275);
if (aJ.w > 0.0) { p -= ${o}vec3(0.0, 0.18, 0.05); y0 = p.y; p.y = cos(h) * y0 + sin(h) * p.z; p.z = cos(h) * p.z - sin(h) * y0; float x0 = p.x; p.x = cos(h) * x0 + sin(h) * p.z; p.z = cos(h) * p.z - sin(h) * x0; p += ${o}vec3(0.0, 0.18, 0.05); } ${v} = p; }`;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aJ; uniform float uT, uUp;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + turn('objectNormal', '0.0 * '))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + turn('transformed', '') + '\ntransformed.y += 0.05 * sin(uT * 1.3 + instanceMatrix[3][0] * 9.0) - (1.0 - uUp) * 1.1;'); };
  return m;
}
/* the swell: raised, rolled and foamed on the graphics card alone */
function sea(U) {
  const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0, transparent: true, depthWrite: false }); m.customProgramCacheKey = () => 'tide-sea';
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
uniform float uT, uYaw, uSurge, uDrain; uniform vec2 uDrag; varying float vS, vC; varying vec2 vQ; varying vec2 vD;
${NOISE}
vec4 swell(vec2 d, float s) {   // d: which way (in the hall), s: 0 at his waist, 1 at the edge
  float sp = uSurge, r = 0.5 + s * (0.98 + 0.75 * sp) * (1.0 + 0.55 * uDrain); r += (wN(d * 2.3 + uT * 0.12) - 0.5) * 0.42 * s * s;
  float up = 1.12 * pow(1.0 - s, 1.7), a = atan(d.x, d.y); r += (0.05 * sin(a * 7.0 + 1.3 * sin(a * 3.0) - uT * 0.5) + 0.04 * sin(a * 13.0 + uT * 0.7)) * (1.0 - s);
  float env = smoothstep(0.12, 0.55, s) * smoothstep(1.0, 0.8, s), m = wN(d * 3.4 + vec2(uT * 0.32, -uT * 0.21)), w = pow(0.5 + 0.5 * sin(r * 7.0 - uT * 2.1 + 3.2 * wN(d * 2.1 + 7.0)), 2.6), cr = w * env * (0.25 + 1.3 * m * m);
  float h = up + cr * (0.24 + 0.34 * sp) + 0.05 * (wN(d * r * 5.0 + uT * 0.5) - 0.5) * smoothstep(1.0, 0.85, s); r -= cr * 0.10;
  h = h * (1.0 - uDrain) + 0.012; vec2 q = d * r - uDrag * s * s; return vec4(q.x, h, q.y, cr); }
vec2 rotW(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x + s * p.y, -s * p.x + c * p.y); }`)
      .replace('#include <beginnormal_vertex>', `vec2 wd = rotW(position.xz, uYaw), wt = vec2(wd.y, -wd.x); vec4 w0 = swell(wd, position.y), w1 = swell(normalize(wd + wt * 0.045), position.y), w2 = swell(wd, min(1.0, position.y + 0.02)), w3 = swell(wd, max(0.0, position.y - 0.02));
vec3 objectNormal = normalize(cross(w1.xyz - w0.xyz, w2.xyz - w3.xyz)); if (objectNormal.y < 0.0) objectNormal = -objectNormal; objectNormal.xz = rotW(objectNormal.xz, -uYaw);`)
      .replace('#include <begin_vertex>', 'vS = position.y; vC = w0.w; vQ = w0.xz; vD = wd; vec3 transformed = w0.xyz; transformed.xz = rotW(w0.xz, -uYaw);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uT, uSurge, uDrain, uHeart; varying float vS, vC; varying vec2 vQ; varying vec2 vD; float gFoam = 0.0;
${NOISE}`)
      .replace('#include <color_fragment>', `float a0 = atan(vD.x, vD.y), n1 = wN(vQ * 7.0 + vec2(uT * 0.5, -uT * 0.3)), n2 = wN(vQ * 19.0 - uT * 0.6), vein = 1.0 - abs(2.0 * wN(vec2(a0 * 5.0 + 2.0 * n1, vS * 5.0 - uT * 0.9)) - 1.0), lace = 1.0 - abs(2.0 * wN(vQ * 9.0 + n2 + uT * 0.2) - 1.0);
gFoam = clamp(smoothstep(0.55, 1.0, vC * 1.1) * smoothstep(0.25, 0.9, lace * 0.7 + 0.5 * n2) + 0.5 * smoothstep(0.25, 0.8, vC) * smoothstep(0.8, 1.0, lace) + 0.75 * smoothstep(0.86, 1.0, vein) * n2 * smoothstep(0.0, 0.2, vS) * (1.0 - vS) + 0.55 * smoothstep(0.86, 1.0, lace) * smoothstep(0.35, 0.8, vS) * n1, 0.0, 1.0);
float edgeN = 0.90 - 0.20 * n1 - 0.05 * n2, al = smoothstep(edgeN + 0.09, edgeN - 0.02, vS); gFoam = max(gFoam, 0.55 * smoothstep(edgeN - 0.09, edgeN + 0.02, vS) * (0.3 + n2));
diffuseColor = vec4(mix(vec3(0.007, 0.017, 0.024) * (0.6 + 0.9 * n1), vec3(0.035, 0.045, 0.05), gFoam), al * (1.0 - uDrain));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.2, 0.9, gFoam);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor = vec3(0.010, 0.019, 0.027);')
      .replace('#include <normal_fragment_maps>', `{ float e = 0.06; vec2 p = vQ * 8.0 + vec2(uT * 0.7, uT * 0.4); float n0 = wN(p) + 0.5 * wN(p * 2.7); vec2 g = vec2(wN(p + vec2(e, 0)) + 0.5 * wN((p + vec2(e, 0)) * 2.7) - n0, wN(p + vec2(0, e)) + 0.5 * wN((p + vec2(0, e)) * 2.7) - n0) / e; normal = normalize(normal - 0.16 * (viewMatrix * vec4(g.x, 0.0, g.y, 0.0)).xyz); }`)
      .replace('#include <emissivemap_fragment>', `{ float fr = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0); totalEmissiveRadiance += vec3(0.035, 0.075, 0.10) * fr * (1.0 - gFoam) + vec3(0.13, 0.175, 0.20) * gFoam * (0.55 + 0.45 * clamp(normal.y + 0.4, 0.0, 1.0)) + vec3(0.0, 0.10, 0.12) * uHeart * 0.35 * fr * (1.0 - vS); }`); };
  return m;
}
const HALO = { v: `attribute vec3 aC; varying vec2 u; uniform float uSize; void main() { u = uv * 2.0 - 1.0; vec4 m = modelViewMatrix * vec4(aC, 1.0); m.xyz += normalize(-m.xyz) * 0.16; float k = length(modelMatrix[0].xyz); m.xy += u * position.xy * uSize * k; gl_Position = projectionMatrix * m; }`,
  f: `uniform vec3 uCol; uniform float uK; varying vec2 u; void main() { float r = length(u), a = max(0.0, 1.0 - r); gl_FragColor = vec4(uCol * uK * (0.75 * a * a * a + 0.9 * pow(a, 9.0)), 1.0);
#include <colorspace_fragment>
}` };
const halo = L => { const P = [], C = [], V = [], I = []; for (const [x, y, z, w, h] of L) { const b = P.length / 3; for (const [a, c] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { P.push(w, h, 0); C.push(x, y, z); V.push(a, c); } I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aC', new T.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(V, 2)); g.setIndex(I); return g; };
/* the ring of dark water: the same flat ring as ever, now with foam running along it */
const RINGF = `uniform float uA, uT, uR; varying vec2 p; ${NOISE} void main() { float r = length(p), a = atan(p.y, p.x), n = wN(vec2(a * 6.0 * max(1.0, uR * 0.6), r * 40.0 - uT * 2.0)), rim = smoothstep(0.965, 0.985, r) + smoothstep(0.925, 0.91, r) * 0.7, c = clamp(rim + 0.55 * smoothstep(0.55, 0.9, n), 0.0, 1.0);
gl_FragColor = vec4(mix(vec3(0.07, 0.19, 0.63), vec3(0.50, 0.78, 1.0), c * 0.75), uA * mix(0.9, 1.0, c));
#include <colorspace_fragment>
}`;
let kit = null;
function make() {
  const g = new T.RingGeometry(0.9, 1, 64, 1, TIDE.ringGap / 2, PI * 2 - TIDE.ringGap), S = tideShapes();
  return { shape: S, map: picture(SKIN), sea: waterSheet(), ring: g, eyes: halo([[EYES[0], EYES[1], EYES[2], 1, 0.8], [-EYES[0], EYES[1], EYES[2], 1, 0.8]]), heart: halo([[HEART[0], HEART[1], HEART[2], 1, 0.75]]) };
}
/* the drowned: [way round, how far out, height, size, 1 looks to him and 0 looks outward, lean] */
const MEN = [[0.78, 1.2, 0.50, 1.5, 1, 0.12], [-0.66, 1.17, 0.54, 1.46, 1, 0.15], [1.8, 1.2, 0.52, 1.5, 1, 0.15], [-1.75, 1.22, 0.50, 1.5, 1, 0.1], [2.75, 1.18, 0.52, 1.48, 1, 0.15], [-2.65, 1.22, 0.48, 1.5, 1, 0.12], [0.05, 1.3, 0.30, 1.4, 0, 0.3], [1.28, 1.32, 0.28, 1.38, 0, 0.3]];
export class GloamTide extends Mob {
  constructor(scene, calm) {
    super(scene, calm, TIDE, 5.1, 0.6); const k = kit = kit || make(), S = k.shape; this.boss = true; this.name = 'The Gloam Tide'; this.push = 0.03; this.glow = 0.05;
    this.U = { uT: { value: 0 }, uSway: { value: new T.Vector2() }, uPlate: { value: new T.Vector4() }, uHeart: { value: 0.6 }, uEye: { value: 1 }, uUp: { value: 1 }, uYaw: { value: 0 }, uSurge: { value: 0 }, uDrain: { value: 0 }, uDrag: { value: new T.Vector2() }, uBeard: { value: 0 } };
    this.m = drowned(grim(new T.MeshStandardMaterial({ vertexColors: true, map: k.map, bumpMap: k.map, bumpScale: 3, roughness: 0.7, alphaTest: 0.5, side: T.DoubleSide, emissive: 0x000000 }), 1.2, true), this.U);
    const O = [0, 0, 0], joint = (n, up, base, order) => { const o = new T.Group(), q = S.pivot(n), g = S[n]; o.position.set(q[0] - base[0], q[1] - base[1], q[2] - base[2]); o.home = o.position.clone(); o.base = q; if (order) o.rotation.order = order; const b = this.part(g, o); const { fine, rough } = g.userData; b.onBeforeShadow = () => g.setDrawRange(fine, rough); b.onAfterShadow = () => g.setDrawRange(0, fine); b.castShadow = /skirt|trunk|fore/.test(n);   /* the lamp draws every shadow several times over: these four tell the whole outline */ b.frustumCulled = false; up.add(o); o.skin = b; return o; };
    this.skirt = joint('skirt', this.bod, O); this.trunk = joint('trunk', this.bod, O, 'YXZ'); const B = this.trunk.base; this.head = joint('head', this.trunk, B, 'YXZ');
    this.arms = ['L', 'R'].map(e => { const o = joint('arm' + e, this.trunk, B, 'XZY'); o.low = joint('fore' + e, o, o.base, 'XYZ'); o.hand = joint('hand' + e, o.low, o.low.base, 'XYZ'); return o; });
    const glow = (g, col, size, up) => { const mt = new T.ShaderMaterial({ uniforms: { uCol: { value: new T.Color(...col) }, uK: { value: 0 }, uSize: { value: size } }, vertexShader: HALO.v, fragmentShader: HALO.f, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }), o = this.part(g, up, 0, 0, 0, mt); o.frustumCulled = false; o.renderOrder = 5; return mt.uniforms; };
    this.eyeU = glow(k.eyes, [0.42, 0.8, 1], 0.105, this.head); this.heartU = glow(k.heart, [0.1, 0.62, 0.72], 0.75, this.trunk);
    /* his water and the drowned lie in the hall, not on him, so they can lag behind */
    this.pool = new T.Group(); this.pool.visible = false; scene.add(this.pool); this.sea = new T.Mesh(k.sea, sea(this.U)); this.sea.frustumCulled = false; this.sea.renderOrder = 1; this.sea.receiveShadow = true; this.pool.add(this.sea);
    const M = this.crowdM = crowd(grim(new T.MeshStandardMaterial({ vertexColors: true, map: k.map, roughness: 0.62, side: T.DoubleSide }), 1.1, true), this.U); M.userData.wound.value = 0.2; M.emissive.setRGB(0.19, 0.20, 0.20); this.men = new T.InstancedMesh(S.man, M, MEN.length); this.men.frustumCulled = false; const d = new T.Object3D(); d.rotation.order = 'YXZ';
    MEN.forEach(([a, r, y, s, inw, lean], i) => { d.position.set(Math.sin(a) * r, y - 0.09, Math.cos(a) * r); d.rotation.set(lean, a + (inw ? PI : 0) + 0.25 * Math.sin(i * 5), 0.12 * Math.sin(i * 3)); d.scale.setScalar(s); d.updateMatrix(); this.men.setMatrixAt(i, d.matrix); this.men.setColorAt(i, new T.Color().setHSL(0.55 + 0.12 * Math.sin(i * 2.3), 0.25, 0.88 + 0.08 * Math.sin(i * 1.7))); }); this.pool.add(this.men);
    this.dark = [0, 1].map(() => ({ L: this.lane(0x1a2a50), t: 0, v: true, c: 0, sd: 1 })); for (const D of this.dark) { D.L.q[0].material.opacity = 0.5; D.L.q[1].material.opacity = 0.5; D.L.q[1].material.color.setHex(0x6a4ad0); }
    this.rings = [0, 1].map(() => { const o = new T.Mesh(k.ring, new T.ShaderMaterial({ uniforms: { uA: { value: 0.85 }, uT: this.U.uT, uR: { value: 1 } }, vertexShader: 'varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: RINGF, transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide })); o.rotation.x = -PI / 2; o.position.y = 0.07; o.renderOrder = 4; o.visible = false; scene.add(o); return { o, r: 0, a: 0, wait: 0, on: false, x: 0, z: 0, done: false }; });
  }
  quiet() { for (const D of this.dark) { D.t = 0; D.wait = 0; D.L.visible = false; } for (const R of this.rings) { R.on = false; R.wait = 0; R.o.visible = false; } }
  gone() { super.gone(); this.quiet(); this.pool.visible = false; }
  fell() { this.quiet(); }
  hit(dmg, hx, hz, kb) { const r = super.hit(dmg, hx, hz, kb); if (r.dead) { this.tum = 0; this.dead = 0; this.landed = false; } else this.blow = 1; return r; }   /* he is not knocked over: he goes to his knees */
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.turn = 0; this.called = false; this.dead = 0; this.landed = false; this.slam = this.sweep = this.blow = 0; this.was2 = null; this.pf = face; this.px = x; this.pz = z; this.sw = [0, 0, 0, 0]; this.root.rotation.set(0, face, 0); this.quiet(); }
  setDark(D, v, P, wait) { D.v = v; const p = v ? P.x : P.z; D.sd = Math.sign(p) || 1; D.c = p - D.sd * 1.5; D.wait = wait; D.t = 0; }   // the line is always 1.5 toward the middle of the hall, so the light side is never a sliver
  step(dt, w) {
    if (!this.on) return; const { P, d, off } = this.tick(dt, w), s = this.state, mad = this.hp < this.top * 0.35; let go = 0;
    if (w.calmDown) this.quiet();
    for (const D of this.dark) { if (D.wait > 0 && (D.wait -= dt) <= 0) D.t = TIDE.darkWarn; else if (D.t > 0 && (D.t -= dt) <= 0) { w.slam(P.x, P.z); if (((D.v ? P.x : P.z) - D.c) * D.sd > 0) w.hurt(TIDE.darkHit, P.x + (D.v ? D.sd : 0), P.z + (D.v ? 0 : D.sd), 3); } }
    for (const R of this.rings) { if (R.wait > 0 && (R.wait -= dt) <= 0) { R.on = true; R.r = 0.6; R.done = false; R.x = this.x; R.z = this.z; }
      if (R.on) { R.r += TIDE.ringGo * dt; const hd = Math.hypot(P.x - R.x, P.z - R.z); if (!R.done && R.r > TIDE.safeR + 0.9 && Math.abs(hd - R.r * 0.95) < TIDE.ringThick) { let a = Math.atan2(P.x - R.x, P.z - R.z) - R.a; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) > TIDE.ringGap / 2 + 0.04) { if (w.hurt(TIDE.ringHit, R.x, R.z, 4)) R.done = true; } } if (R.r > TIDE.ringFar) R.on = false; } }
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'cast') { if (this.st <= 0) { this.set('walk', 0); this.cd = mad ? 2.2 : 2.8; } }
    else {
      this.face += clamp(off, -2 * dt, 2 * dt); if (d > 3.6 && this.reel <= 0 && !w.calmDown) go = TIDE.walk;
      if (!this.called && this.hp < this.top * 0.5) { this.called = true; for (const sd of [1, -1]) w.summon('soot', this.x + sd * 2.5, this.z + 1); w.tell('The Gloam Tide calls its Ashwings!'); }
      if (!w.calmDown && this.cd <= 0 && w.inView(this) && this.dark.every(D => D.t <= 0 && D.wait <= 0) && this.rings.every(R => !R.on && R.wait <= 0)) {
        if (this.turn++ % 2 === 0) { this.setDark(this.dark[0], true, P, 0.01); if (mad) this.setDark(this.dark[1], false, P, TIDE.darkGap); w.tell('The dark is coming. Cross the line into the light!'); }
        else { const a0 = Math.atan2(P.x - this.x, P.z - this.z) + (Math.random() - 0.5) * 1.6; this.rings.forEach((R, i) => { R.a = a0 + (i ? (Math.random() - 0.5) * 0.5 : 0); R.wait = 0.6 + i * TIDE.ringWait; }); if (this.turn < 4) w.tell('Rings of dark water! Walk through the gap, or roll through.'); }
        this.set('cast', 0.9); }
    }
    this.v += (go - this.v) * (1 - Math.exp(-6 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v);
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), calm = this.calm, die = s === 'die', mad = !die && this.hp < this.top * 0.35, e = (n, to, r) => this.e(n, to, r, dt), W = this.w, P = W && W.P, go = clamp(this.v / TIDE.walk, 0, 1);
    this.clock = (this.clock || 0) + dt * (calm ? 0.4 : 1); const t = this.clock, br = Math.sin(t * (mad ? 2.6 : 1.5)), A = calm ? 0.35 : 1;
    /* what he is about to do, read from the rules themselves, so the body can never disagree with the warning */
    const dk = this.dark.find(D => D.t > 0), dw = this.dark.some(D => D.wait > 0), dp = dk ? 1 - dk.t / TIDE.darkWarn : 0, rw = this.rings.reduce((m, R) => R.wait > 0 ? Math.min(m, R.wait) : m, 9), rk = rw < 0.62 ? 1 - rw / 0.62 : 0;
    const non = this.rings.filter(R => R.on).length; if (this.was2 && !die) { if (this.was2[0] && !dk) { this.sweep = 1; } if (non > this.was2[1]) this.slam = 1; } this.was2 = [!!dk, non]; if (dk) this.side = dk; this.slam = Math.max(0, this.slam - dt / 0.75); this.sweep = Math.max(0, this.sweep - dt / 0.8); this.blow = Math.max(0, (this.blow || 0) - dt * 3.2);
    const ready = s === 'walk' && !(W && W.calmDown) && !dk && rw > 8 && !non ? soft(1 - this.cd / 1.1) : 0;
    let y = 0, pitch = 0.05 + 0.05 * go, roll = 0.03 * Math.sin(t * 0.7) * A + 0.045 * Math.sin(t * 1.9) * go * A, tw = 0.07 * Math.sin(t * 0.53) * A + 0.06 * Math.sin(t * 1.9 + 1) * go * A, look = 0.04, jaw = -0.55 + 0.25 * br * A, back = 0.35 * go, bill = 0.3 * A + 0.2 * br * A, rate = 7, surge = 0.10 + (mad ? 0.2 : 0), pow = 0.42 + 0.1 * br * A + (mad ? 0.25 : 0), eye = 1 + (mad ? 0.5 : 0);
    /* arms: ax forward and up, az out to the side, fx bend at the elbow, hx wrist, op open hand (+) or fist (-) */
    let ax = [-0.06 - 0.05 * br * A, -0.06 + 0.05 * br * A], az = [0.02 + 0.03 * br * A, 0.02 + 0.03 * br * A], fx = [-0.22, -0.22], hx = [0.05, 0.05], op = 0.1 + 0.15 * br * A; const sw = Math.sin(t * 1.9) * go * A; ax[0] += 0.16 * sw; ax[1] -= 0.16 * sw;
    if (mad) { pitch += 0.12; az = az.map(v => v + 0.22); fx = [-0.55 - 0.1 * br, -0.5 + 0.1 * br]; op = 0.6 + 0.3 * br * A; jaw = 0.1 + 0.4 * Math.max(0, br); if (!calm) { tw += 0.05 * Math.sin(t * 7.3) * Math.sin(t * 0.9); roll += 0.02 * Math.sin(t * 9.1); } }
    if (ready) { surge += 0.35 * ready; pow += 0.35 * ready; pitch -= 0.05 * ready; az = az.map(v => v + 0.2 * ready); jaw += 0.3 * ready; }
    let gaze = 1;
    if (s === 'rise') { const a = soft(q * 1.1); y = -4.6 * (1 - a); rate = 60; surge = 0.75 * (1 - soft((q - 0.4) / 0.6)) + 0.1; ax = [-2.2 * (1 - a), -1.8 * (1 - a)]; az = [0.5 * (1 - a), 0.6 * (1 - a)]; op = 1; jaw = 0.6; look = -0.3 * (1 - a); pow = 0.9; }   /* the water comes first, then his hands, then the king */
    if (dk || dw) {   /* the dark: both arms go up, the light in him builds, the sea climbs */
      const k = dk ? soft(dp / 0.3) : 0.6, trem = calm ? 0 : 0.03 * Math.sin(t * 34) * dp; pitch = -0.17 * k + trem * 0.4; look = -0.22 * k; jaw = -0.3 + 1.1 * k; ax = [-2.05 * k + trem, -1.95 * k - trem]; az = [0.62 * k, 0.62 * k]; fx = [-0.5 * k, -0.5 * k]; hx = [-0.35 * k, -0.35 * k]; op = k; surge = 0.25 + 0.65 * dp; pow = 0.6 + 1.3 * dp * dp + 0.4 * dp; eye = 1 + 1.1 * dp; bill = 0.8; rate = 9; tw = 0; roll *= 0.4; }
    if (this.sweep > 0 && !dk) {   /* and he brings it down on that side */
      const u = 1 - this.sweep, k = soft(u / 0.22) * (1 - soft((u - 0.6) / 0.4)), D = this.side, wx = D && D.v ? D.sd : 0, wz = D && !D.v ? D.sd : 0, lat = clamp(wx * Math.cos(this.face) - wz * Math.sin(this.face), -1, 1) || 0.3; pitch = 0.05 + 0.3 * k; tw = 0.75 * lat * k; roll = -0.12 * lat * k; look = 0.05; jaw = 0.7 * k; ax = [mix(-0.4, -0.95 - 0.35 * lat, k), mix(-0.4, -0.95 + 0.35 * lat, k)]; az = [0.35 * k + 0.35 * lat * k, 0.35 * k - 0.35 * lat * k]; fx = [-0.15, -0.15]; op = 1; surge = 0.9 * k + 0.1; pow = mix(0.5, 1.4, 1 - u); rate = 22; }
    if (rk > 0 && !dk) {   /* a ring: fists up over his head */
      const k = soft(rk * 1.7); pitch = -0.2 * k; look = -0.05; jaw = 0.7 * k; ax = [-2.4 * k, -2.4 * k]; az = [0.18 * k, 0.18 * k]; fx = [-0.55 * k, -0.55 * k]; op = -0.6 * k; surge = 0.2 + 0.6 * rk; pow = 0.6 + 0.9 * rk; eye = 1 + rk; rate = 13; bill = 0.6; tw = 0; }
    if (this.slam > 0 && !rk && !dk) {   /* and down: the ring runs out from under his hands */
      const u = 1 - this.slam, k = 1 - soft((u - 0.45) / 0.55); pitch = 0.05 + 0.5 * k; look = -0.32 * k; jaw = 0.8 * k; ax = [-0.95 * k, -0.95 * k]; az = [0.3 * k, 0.3 * k]; fx = [-0.12, -0.12]; hx = [-0.5 * k, -0.5 * k]; op = 1.1 * k; y = -0.16 * k; surge = 1.0 * k; pow = 0.5 + 1.0 * k; rate = 30; tw = 0; }
    if (this.blow > 0 && !dk && !rk && !die) { const k = this.blow * (s === 'walk' ? 1 : 0.4) * (this.slam > 0 || this.sweep > 0 ? 0.3 : 1); pitch -= 0.17 * k; look -= 0.16 * k; roll += 0.06 * k * (this.flinch = this.blow > 0.95 ? (Math.random() < 0.5 ? 1 : -1) : this.flinch || 1); tw += 0.12 * k * this.flinch; jaw = Math.max(jaw, 0.5 * k); az = az.map(v => v + 0.12 * k); rate = Math.max(rate, 18); }
    /* beaten: he reels, his knees go, he sits down on his heels and his head sinks. The light goes out and the water runs away */
    let kneel = 0, drop = 0, drain = 0, up = 1, out = 1;
    if (die) { const u = this.dead = (this.dead || 0) + dt, a = soft(u / 0.3), b = soft((u - 0.35) / 0.6), b2 = clamp((u - 0.35) / 0.6, 0, 1) ** 2, c = soft((u - 1.05) / 1.1), b3 = u > 0.95 ? Math.exp(-(u - 0.95) * 6) * Math.sin((u - 0.95) * 16) * 0.05 : 0; kneel = 0.5 * b2 + 0.14 * c; drop = 0.71 * b2 + 0.775 * kneel - 0.02; y = -drop - Math.abs(b3) * A; rate = 60;
      pitch = -0.24 * a * (1 - b) + 0.1 * b + 0.24 * c + b3 * A; roll = 0.05 * b + 0.09 * c; tw = 0.1 * a + 0.12 * c; look = -0.3 * a * (1 - b) + 0.06 * b + 0.22 * c; jaw = 0.8 * a - 0.75 * c; ax = [-0.35 * a + 0.12 * b, -0.25 * a - 0.18 * c]; az = [0.35 * a - 0.55 * b, 0.4 * a - 0.52 * b]; fx = [-0.4 * a + 0.22 * b, -0.45 * a + 0.1 * b]; hx = [-0.25 * c, 0.3 * c]; op = 0.8 * a - 0.7 * c; back = 0; bill = 0; gaze = 0; surge = 0.55 * b * (1 - c);
      drain = soft((u - 1.0) / 2.4); up = 1 - soft((u - 0.5) / 1.5); out = 1 - soft((u - 0.5) / 1.6); pow = 1.3 * out * (calm ? 1 : 0.8 + 0.2 * Math.sin(u * 31)); eye = 1.4 * out;
      if (!this.landed && u > 0.95) { this.landed = true; if (W) { for (let i = 0; i < 6; i++) { const f = i * 1.05; W.puff(this.x + Math.sin(f) * 1.2, this.z + Math.cos(f) * 1.2, 0, 0, 5); } if (W.thud) W.thud(this.x, this.z); if (W.gore) W.gore.pool(this.x + Math.sin(this.face) * 0.9, this.z + Math.cos(this.face) * 0.9, this.kind, 3.4); } } }
    const R = this.root; R.visible = true; R.position.set(this.x, 0, this.z); R.rotation.set(0, this.face, 0); const X = e('pitch', pitch, rate), Z = e('roll', roll, rate), Y = e('tw', tw, rate), yy = e('y', y, die ? 60 : rate);
    this.bod.position.set(e('slide', die ? 0 : (0.05 * Math.sin(t * 0.7) + 0.05 * Math.sin(t * 1.9) * go) * A, 5), yy, 0); this.bod.rotation.set(die ? 0 : X * 0.12, 0, Z * 0.4); this.bod.scale.set(1, 1, 1); this.trunk.rotation.set(X, Y, Z * 0.7); const bs = 1 + 0.008 * br * A * (die ? 0 : 1); this.trunk.scale.set(bs, 1, bs);
    const off = P && gaze ? clamp(wrap(Math.atan2(P.x - this.x, P.z - this.z) - this.face), -0.75, 0.75) : 0, near = P && gaze ? 0.1 * soft((4 - Math.hypot(P.x - this.x, P.z - this.z)) / 2.5) : 0;
    this.head.rotation.set(e('look', look + near, rate) - X * 0.55 * (die ? 0 : 1), e('gaze', gaze ? off - Y * 0.8 : -0.18, 6), e('tip', die ? 0.16 : 0.05 * Math.sin(t * 0.61 + 2) * A + (mad && !calm ? 0.05 * Math.sin(t * 5.1) * Math.max(0, Math.sin(t * 0.8)) : 0), 5) - Z * 0.5);
    const bow = clamp((this.head.rotation.x - 0.05) / 0.35, 0, 1); this.head.position.z = this.head.home.z + 0.15 * bow; this.head.position.y = this.head.home.y + 0.04 * bow; this.U.uBeard.value = Math.max(0, this.head.rotation.x * 1.15 + 0.12 * Math.max(0, jaw));   /* a bowed head lays the beard on the plate, not through it */
    this.head.skin.morphTargetInfluences[0] = e('jaw', jaw, Math.max(rate, 9));
    const pl = this.U.uPlate.value, OP = e('op', op, 8); this.arms.forEach((o, i) => { const k = i ? -1 : 1, a = e('ax' + i, ax[i], rate), b = e('az' + i, az[i], rate), f = e('fx' + i, fx[i], rate), h = e('hx' + i, hx[i], rate); o.rotation.set(a, 0, k * b); o.low.rotation.set(f, 0, 0); o.hand.rotation.set(h, 0, -k * 0.1 * OP); const m = o.hand.skin.morphTargetInfluences; m[0] = Math.max(0, OP); m[1] = Math.max(0, -OP); const ride = Math.max(0, b) * 0.6 + Math.max(0, -a) * 0.22, tip = a * 0.3; if (i) { pl.z = ride; pl.w = tip; } else { pl.x = ride; pl.y = tip; } });
    /* cloth, chains and beard: they follow a weight on a spring that is thrown about by his own movement */
    const D2 = Math.max(dt, 0.004), spin = clamp(wrap(this.face - this.pf) / D2, -4, 4), vx = (this.x - this.px) / D2, vz = (this.z - this.pz) / D2, cf = Math.cos(this.face), sf = Math.sin(this.face), lx = vx * cf - vz * sf, lz = vx * sf + vz * cf; this.pf = this.face; this.px = this.x; this.pz = this.z;
    const S = this.sw = this.sw || [0, 0, 0, 0], tx = clamp(-Z * 1.2 - 0.1 * lx + 0.12 * spin + 0.35 * (this.lastY === undefined ? 0 : clamp((this.lastY - Y) / D2, -3, 3)) * 0.3, -0.7, 0.7) * A, tz = clamp(X * 0.8 - 0.12 * lz + 0.12 * clamp((this.lastX === undefined ? 0 : this.lastX - X) / D2, -4, 4), -0.7, 0.7) * A; this.lastX = X; this.lastY = Y; const h = Math.min(dt, 0.033); S[2] += ((tx - S[0]) * 34 - S[2] * 2.6) * h; S[3] += ((tz - S[1]) * 34 - S[3] * 2.6) * h; S[0] = clamp(S[0] + S[2] * h, -0.8, 0.8); S[1] = clamp(S[1] + S[3] * h, -0.8, 0.8); this.U.uSway.value.set(S[0], S[1]);
    const I = this.skirt.skin.morphTargetInfluences; I[0] = e('rs', die ? 0 : -0.16 * spin - 0.5 * roll * 4 + 0.15 * Math.sin(t * 1.9 - 0.8) * go * A, 4); I[1] = e('rb', back, 5); I[2] = e('rw', bill, 6); I[3] = kneel;
    /* light and water */
    const U = this.U, H = e('pow', pow, 8), E = e('eye', eye, 10); U.uT.value = t; U.uHeart.value = H; U.uEye.value = (0.55 + 0.6 * E) * (die ? out : 1); this.eyeU.uK.value = (0.12 + 0.26 * E) * (die ? out : 1) * (calm ? 1 : 0.94 + 0.06 * Math.sin(t * 6)); this.heartU.uK.value = 0.16 * H + 0.16 * H * H; this.heartU.uSize.value = 0.62 + 0.22 * H;
    this.pool.visible = !(die && this.dead > 3.6); if (this.pool.visible) { const G = this.pool; G.position.set(this.x, 0, this.z); this.men.rotation.y = this.mf = (this.mf === undefined || s === 'rise' ? this.face : this.mf + wrap(this.face - this.mf) * (1 - Math.exp(-1.6 * dt)));
      const yaw = Math.atan2(cam.position.x - this.x, cam.position.z - this.z); this.sea.rotation.y = yaw; U.uYaw.value = yaw; U.uSurge.value = e('surge', surge * (calm ? 0.6 : 1), 5); U.uDrain.value = drain; U.uUp.value = s === 'rise' ? soft((q - 0.3) / 0.6) : up; const dg = U.uDrag.value; dg.set(mix(dg.x, clamp(vx, -3, 3) * 0.55, 1 - Math.exp(-2.5 * dt)), mix(dg.y, clamp(vz, -3, 3) * 0.55, 1 - Math.exp(-2.5 * dt))); this.men.position.set(-dg.x * 0.55, 0, -dg.y * 0.55); this.men.visible = U.uUp.value > 0.02; }
    for (const D of this.dark) { const on = D.t > 0; D.L.visible = on; if (on) { const half = D.v ? 11 : 8, lo = D.sd > 0 ? D.c : -half, hi = D.sd > 0 ? half : D.c, wd = Math.max(0.1, hi - lo), mid = (lo + hi) / 2, len = D.v ? 16 : 22, f = 1 - D.t / TIDE.darkWarn; D.L.position.set(D.v ? mid : -11, 0, D.v ? -8 : mid); D.L.rotation.y = D.v ? 0 : PI / 2; D.L.q.forEach((o, k) => { o.scale.set(wd, len, 1); o.position.z = len / 2; }); D.L.q[1].material.opacity = 0.05 + 0.45 * f * f; } }
    for (const R2 of this.rings) { R2.o.visible = R2.on; if (R2.on) { R2.o.position.set(R2.x, 0.07, R2.z); R2.o.scale.setScalar(R2.r); R2.o.rotation.z = R2.a - PI / 2; const u = R2.o.material.uniforms; u.uA.value = 0.85 * Math.min(1, (TIDE.ringFar - R2.r) / 2); u.uR.value = R2.r; } }
    this.end(dt, cam); this.bar.visible = false; R.position.y = 0; if (die) this.m.emissive.setScalar(0.035);   /* a little light stays on the body */
    this.m.userData.wound.value = Math.min(0.3, this.m.userData.wound.value);
  }
}
