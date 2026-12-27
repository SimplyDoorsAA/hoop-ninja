/* The Glass Pilgrim: a hooded skeleton monk of cracked glass with a flame burning in the broken top of his head, shaped in pilgrim.js.
   Fans of glass shards, a pane under you that bursts, and two look-alikes that are the same in everything but the flame.
   Rules are in step(), movement of the parts is in pose(). He and his look-alikes hang on one set of bones, so each look-alike costs one draw.
   At half his life he bursts, and from then on only the fire holds his pieces together: he streams over the ground as a swarm of glass, his look-alikes throw as well, and the panes follow you.
   Beaten, he closes one last time and bows, the flame goes out, and he breaks into heavy pieces that fall, knock together and stay where they lie. */
import { SIGNS } from './monster.js';
import * as T from './three.module.min.js';
import { picture, thrift } from './sculpt.js';
import { Guardian } from './guardian.js';
import { SKINS } from './skins.js';
import { pilgrimShapes } from './pilgrim.js';
import { SKIN } from './pilgrim-skin.js';
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const freePoint = (w, x, z) => !w.blocked(x, z, 0.8) && !(Math.abs(x) > 8 && Math.abs(z) > 5);

export const PILGRIM = { r: 0.75, hp: 2900, walk: 1.4, fan: 5, spread: 0.6, fanWide: 0.5, fanLong: 8, fanWarn: 0.9, fanHit: 10, paneR: 1.6, paneWarn: 1.0, paneHit: 12, copyFor: 8,
  trace: 1.0, trace2: 0.8, lock: 0.5, stream: 17, wide: 1.5, streamHit: 9, form: 0.35, beam: 0.95, beamW: 0.8, beamL: 13, beamHit: 9, rest: 1.7 };
const BIG = 1.15, BREAK = 2.1, REST = 3.4;   /* his size, when he breaks, and when the pieces have come to rest (seconds after the last blow) */

/* glass without a second drawing of the room: a deep body colour, a made-up night room that shines back in hard-edged lights, bright worn edges, veils inside that slide as you walk round,
   and the flame seen through him, bent by every flat face */
function glass(map, U) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, map, bumpMap: map, bumpScale: 1.6, roughness: 0.4, metalness: 0, side: T.DoubleSide, emissive: 0x000000 }); m.userData.wound = { value: 0 };
  m.customProgramCacheKey = () => 'pilgrimglass';
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aK; varying vec4 vK; varying vec3 vGp, vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGp = position; vK = aK;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vK; varying vec3 vGp, vWp; uniform vec3 uFl; uniform vec2 uTurn; uniform float uFire, uCrack, uEye, uT, uLow;
float gH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float gN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(gH(i), gH(i + vec3(1, 0, 0)), f.x), mix(gH(i + vec3(0, 1, 0)), gH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(gH(i + vec3(0, 0, 1)), gH(i + vec3(1, 0, 1)), f.x), mix(gH(i + vec3(0, 1, 1)), gH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
/* cracks that spread as he loses life: x the split itself, y the bruise round it */
vec3 crk() { float w1 = gN(vGp * 7.0); vec2 p = vec2(atan(vGp.x, vGp.z) * 1.43240, vGp.y * 2.6) + (w1 - 0.5) * vec2(0.4, -0.35), i = floor(p), f = p - i; float a = 9.0, b = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), c = i + g; float k = mod(c.x + 18.0, 9.0); vec2 o = g + 0.12 + 0.76 * vec2(gH(vec3(k, c.y, 1.0)), gH(vec3(k, c.y, 2.0))) - f; float d = length(o); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
  float e = b - a, on = smoothstep(0.86 - uCrack * 0.8, 0.98 - uCrack * 0.8, gN(vGp * 2.4 + 5.0) * 0.85 + 0.15 * w1) * min(vK.x, 1.0), w = (0.006 + 0.022 * uCrack) * (0.35 + 1.3 * gN(vGp * 11.0 + 2.0)); float old = smoothstep(0.22, 0.34, gN(vGp * 3.1 + 11.0)) * min(vK.x, 1.0), wd = 0.03 + 0.09 * pow(gN(vGp * 9.0 + 4.0), 2.0); return vec3(vec2(1.0 - smoothstep(w * 0.4, w, e), 1.0 - smoothstep(0.0, 0.17, e)) * on, (1.0 - smoothstep(wd * 0.5, wd, e)) * old); }
/* the room that shines back in him: cold sky above, warm floor below, and a few hard-edged lights */
vec3 room(vec3 d) { float s = d.x * 2.3 + d.y * 1.5 + d.z * 1.9; vec3 c = mix(vec3(0.012, 0.009, 0.006), vec3(0.006, 0.018, 0.026), smoothstep(-0.25, 0.35, d.y));
  c += vec3(1.3, 1.9, 2.1) * smoothstep(0.952, 0.970, dot(d, vec3(-0.45, 0.80, 0.40))); c += vec3(0.8, 1.2, 1.3) * smoothstep(0.965, 0.973, dot(d, vec3(0.62, 0.60, -0.50)));
  c += vec3(0.045, 0.085, 0.095) * smoothstep(0.90, 0.93, sin(s * 4.3)) * smoothstep(-0.1, 0.25, d.y); c += vec3(0.20, 0.12, 0.05) * smoothstep(0.978, 0.990, dot(d, vec3(0.30, 0.10, 0.95))); return c; }
vec3 ck; float gG, gEdge;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
gG = min(vK.x, 1.0); ck = gG > 0.7 ? crk() : vec3(0.0); { gEdge = smoothstep(0.86, 1.0, vK.w) * gG;   /* the worn line where two flat faces meet */
  vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.3, 0.59, 0.11)); vec3 deep = pow(max(c, vec3(0.0)), vec3(1.45)) * vec3(0.92, 1.20, 1.16); deep = mix(deep, vec3(dot(deep, vec3(0.3, 0.59, 0.11))), 0.28) * 0.8; deep *= 0.72 + 0.56 * vK.z;   /* every flat face its own depth */
  c = mix(c, deep, gG); c = mix(c, vec3(0.42, 0.72, 0.70) * (0.4 + l), 0.13 * gEdge); c = mix(c, c * 0.35, ck.y * 0.6); c = mix(c, vec3(0.42, 0.70, 0.70), 0.85 * ck.x); c = mix(c, vec3(0.030, 0.018, 0.012), 0.92 * ck.z * (1.0 - ck.x)); diffuseColor.rgb = c; }   /* old dark splits he always had */`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.92, roughnessFactor, gG);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= diffuseColor.rgb * 2.2;')
      .replace('#include <opaque_fragment>', `{ vec3 gV = normalize(vViewPosition), gS = normalize(mix(nonPerturbedNormal, normal, 0.45)), wN = inverseTransformDirection(gS, viewMatrix), wV = normalize(vWp - cameraPosition), rl = reflect(wV, wN), rr = refract(wV, wN, 0.72);
  float nv = clamp(dot(gS, gV), 0.0, 1.0), fr = 0.07 + 0.93 * pow(1.0 - nv, 4.0); vec3 alb = diffuseColor.rgb, g = vec3(0.0);
  g += room(rl) * (0.16 + 0.84 * fr) * mix(0.55, 1.0, uLow) * 0.5 * (1.0 - ck.z);
  g += vec3(0.020, 0.062, 0.062) * pow(1.0 - nv, 3.2) * (0.45 + 0.55 * smoothstep(-0.6, 0.5, wN.y));   /* thin at the edges, so the night comes through */
  g += vec3(0.010, 0.026, 0.028) * gEdge * (0.25 + 0.75 * smoothstep(-0.4, 0.8, wN.y)) + vec3(0.004, 0.012, 0.012) * step(1.05, vK.x);
  vec3 q = vGp + vec3(uTurn.x * rr.x - uTurn.y * rr.z, rr.y, uTurn.y * rr.x + uTurn.x * rr.z) * 0.09; float n = gN(q * vec3(8.5, 5.5, 8.5) + 3.0);   /* what lies a hand's breadth inside */
  g += (vec3(0.004, 0.018, 0.018) * smoothstep(0.02, 0.0, abs(n - 0.5)) + alb * 0.10 * smoothstep(0.35, 0.8, n)) * nv + alb * vec3(0.16, 0.21, 0.23) * (0.6 + 0.4 * wN.y);
  { vec3 to = uFl - vWp; float k = max(dot(to, rr), 0.0), d2 = dot(to - rr * k, to - rr * k), far = length(to); vec3 hot = vec3(1.0, 0.50, 0.15);
    float lit = exp(-d2 * 26.0) * exp(-far * 2.3) * 0.9 + exp(-far * far * 14.0) * 0.07; vec3 ch = uFl - vec3(0.0, 0.92, 0.0) - vWp; k = max(dot(ch, rr), 0.0); d2 = dot(ch - rr * k, ch - rr * k); lit += exp(-d2 * 16.0) * exp(-length(ch) * 2.6) * 0.32;
    g += hot * lit * uFire * (0.35 + 1.5 * alb.g) + hot * vec3(1.0, 0.75, 0.55) * ck.x * uFire * (0.08 + 0.9 * exp(-far * 1.2)); }
  g += vec3(0.02, 0.04, 0.04) * ck.x;
  outgoingLight = mix(outgoingLight, outgoingLight * 0.92 + g, gG) + vec3(1.0, 0.045, 0.012) * vK.y * uEye; }
#include <opaque_fragment>`); };
  return m;
}
const FIRE = `varying vec2 p; uniform float t, F, s;
float h(vec2 a){return fract(sin(dot(a,vec2(41.3,289.1)))*43758.5);} float n(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){ float y=p.y/max(F,.05), x=p.x+(n(vec2(p.y*3.-t*2.2,s))-.5)*.55*y+(n(vec2(p.y*8.-t*4.6,s+7.))-.5)*.22*y;
 float w=.62*pow(max(1.-y,0.),.75)*smoothstep(-.16,.22,y)+.02, d=abs(x)/w, tongue=n(vec2(x*5.,p.y*4.5-t*3.2)); float a=smoothstep(1.,.55,d+tongue*.55*y)*smoothstep(1.02,.75,y);
 float core=smoothstep(.95,.1,d+y*.75); vec3 c=mix(vec3(1.5,.32,.04),vec3(2.1,1.05,.26),smoothstep(0.,.5,core)); c=mix(c,vec3(2.4,1.95,1.15),smoothstep(.45,.95,core)); c=mix(c,vec3(.25,.55,1.1),.55*smoothstep(.12,-.05,y));
 gl_FragColor=vec4(c*a,a*.9);
#include <colorspace_fragment>
}`;
let kit = null;
function make() {
  const S = pilgrimShapes(), c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [s, a] of [[0, 1], [0.12, 0.55], [0.35, 0.2], [0.65, 0.05], [1, 0]]) q.addColorStop(s, `rgba(255,255,255,${a})`); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  thrift({ geometry: S.body }, S.rough);   /* the coarse skin for shadows lies behind the fine one in the same list */
  const n = S.body.index.count - S.rough.length, tall = new T.PlaneGeometry(1, 1, 1, 6).translate(0, 0.5, 0), sh = new T.OctahedronGeometry(1, 0).toNonIndexed(); sh.computeVertexNormals();
  return { ...S, cut: [n, S.rough.length], map: picture(SKIN), glow: new T.CanvasTexture(c), tall, shard: sh };
}
/* the sculpted skin cut into the older body's pieces: every triangle goes with the piece whose skin is nearest */
function shards({ g }, H) {
  const Q = H.scale, P = g.attributes.position, W = kit.broken.attributes.position, J = kit.broken.attributes.skinIndex, cell = 0.09, at = (x, y, z) => Math.floor(x / cell + 50) + 100 * (Math.floor(y / cell + 5) + 100 * Math.floor(z / cell + 50)), grid = new Map(), step = [1, 100, 10000];
  for (let i = 0; i < W.count; i++) { const k = at(W.getX(i), W.getY(i), W.getZ(i)); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); }
  const near = (x, y, z) => { let best = 1e9, on = -1; const k = at(x, y, z); for (let r = 1; r < 5 && on < 0; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) for (const i of grid.get(k + a * step[0] + b * step[1] + c * step[2]) || []) { const d = (W.getX(i) - x) ** 2 + (W.getY(i) - y) ** 2 + (W.getZ(i) - z) ** 2; if (d < best) { best = d; on = J.getX(i); } } return Math.max(0, on); };
  const seen = new Map(), from = [], own = [], ix = [], n = P.count; for (let i = 0; i < H.near; i += 3) { const t = [0, 1, 2].map(c => g.index.getX(i + c)), m = f => t.reduce((s, v) => s + f(v), 0) / 3 * Q, p = near(m(v => P.getX(v)), m(v => P.getY(v)), m(v => P.getZ(v))); for (const v of t) { const k = p * n + v; let j = seen.get(k); if (j === undefined) { seen.set(k, j = from.length); from.push(v); own.push(p); } ix.push(j); } }
  const o = new T.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'aK']) { const a = g.attributes[k], z = a.itemSize, A = new a.array.constructor(from.length * z); from.forEach((v, i) => { for (let c = 0; c < z; c++) A[i * z + c] = a.array[v * z + c]; }); o.setAttribute(k, new T.BufferAttribute(A, z, a.normalized)); }
  const I = new Uint8Array(from.length * 4), V = new Uint8Array(from.length * 4); own.forEach((p, i) => { I[i * 4] = p; V[i * 4] = 255; }); o.setAttribute('skinIndex', new T.BufferAttribute(I, 4)); o.setAttribute('skinWeight', new T.BufferAttribute(V, 4, true)); o.setIndex(ix); return o;
}
const _v = new T.Vector3(), _u = new T.Vector3(), _q = new T.Quaternion(), _m = new T.Matrix4(), _s = new T.Vector3(), Y = new T.Vector3(0, 1, 0), _e = new T.Euler();

export class GlassPilgrim extends Guardian {
  constructor(scene, calm) {
    super(scene, calm, PILGRIM, 3.0, 0.25); const k = kit = kit || make(); this.boss = true; this.name = 'The Glass Pilgrim'; this.push = 0.03; this.glow = 0.02;
    const U = () => ({ uFl: { value: new T.Vector3() }, uTurn: { value: new T.Vector2(1, 0) }, uFire: { value: 1 }, uCrack: { value: 0 }, uEye: { value: 1 }, uT: { value: 0 }, uLow: { value: 1 } });
    this.U = U(); this.m = glass(k.map, this.U);
    /* bones: a loose tree that is never in the room itself. Every body that hangs on it brings its own place */
    this.rig = new T.Group(); this.B = {}; this.plates = []; this.hem = []; const bones = k.bones.map(o => { const b = new T.Bone(), up = o.up < 0 ? null : k.bones[o.up]; b.rotation.order = 'YXZ'; b.position.set(...o.at.map((v, i) => v - (up ? up.at[i] : 0))); b.home = b.position.clone(); b.rotation.y = b.turn = o.turn; return b; });
    k.bones.forEach((o, i) => { (o.up < 0 ? this.rig : bones[o.up]).add(bones[i]); if (o.name === 'plate') this.plates.push(Object.assign(bones[i], o.info, { f: 5 + (i * 2.7) % 4, p: i * 1.9 })); else if (o.name.startsWith('hem')) this.hem.push(bones[i]); else this.B[o.name] = bones[i]; });
    this.rig.updateMatrixWorld(true); const sk = this.sk = new T.Skeleton(bones, bones.map(b => b.matrixWorld.clone().invert()));
    const hang = (geo, mt, up, skel) => { const o = new T.SkinnedMesh(geo, mt); o.bindMode = T.DetachedBindMode; o.bind(skel, new T.Matrix4()); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; up.add(o); return o; };
    const lean1 = o => { o.onBeforeShadow = () => k.body.setDrawRange(k.cut[0], k.cut[1]); o.onAfterShadow = () => k.body.setDrawRange(0, k.cut[0]); return o; };
    this.skin = lean1(hang(k.body, this.m, this.bod, sk));
    /* the pieces, each on a bone of its own */
    this.lot = new T.Group(); this.bits = k.pieces.map(p => { const b = new T.Bone(); b.position.copy(p.at); this.lot.add(b); return Object.assign(b, { info: p, vel: new T.Vector3(), spin: new T.Vector3() }); }); this.lot.updateMatrixWorld(true);
    this.heap = hang(k.broken, this.m, this.bod, new T.Skeleton(this.bits, this.bits.map(b => b.matrixWorld.clone().invert()))); this.heap.visible = false;
    /* flame: a tongue of fire that always turns to you, and a soft light round it */
    this.fireM = new T.ShaderMaterial({ uniforms: { t: { value: 0 }, F: { value: 1 }, s: { value: 1 } }, vertexShader: 'varying vec2 p; void main(){ p=vec2(position.x*2.,position.y); vec4 m=modelViewMatrix*vec4(0.,position.y,0.,1.); m.x+=position.x*length(modelMatrix[0].xyz); gl_Position=projectionMatrix*m; }', fragmentShader: FIRE, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, toneMapped: false, side: T.DoubleSide });
    this.flame = new T.Mesh(k.tall, this.fireM); this.flame.frustumCulled = false; this.flame.renderOrder = 6; this.bod.add(this.flame);
    this.halo = new T.Sprite(new T.SpriteMaterial({ map: k.glow, color: 0xff9a40, transparent: true, opacity: 0.4, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); this.halo.renderOrder = 5; this.bod.add(this.halo);
    /* look-alikes: the same body on the same bones, in the same glass, with no fire in it */
    this.U2 = U(); for (const n of ['uCrack', 'uEye', 'uT', 'uLow']) this.U2[n] = this.U[n]; this.U2.uFire.value = 0;
    this.copies = [0, 1].map(() => { const g = new T.Group(), V = { ...this.U2, uTurn: { value: new T.Vector2(1, 0) } }, mt = glass(k.map, V); g.visible = false; scene.add(g); lean1(hang(k.body, mt, g, sk)); return { g, x: 0, z: 0, mt, V }; });
    this.fanL = Array.from({ length: PILGRIM.fan }, () => this.lane(0xa8f0f0)); this.pane = this.disc(0xa8f0f0, 0xe0ffff);
    /* splinters that gather in front of him, fly out along the warned lines, and stand up out of the burst pane: for the eye only */
    this.flyM = new T.MeshStandardMaterial({ color: 0x5fb4b0, roughness: 0.1, metalness: 0.1, emissive: 0x1d6a6a, emissiveIntensity: 0.75, flatShading: true }); this.fly = new T.InstancedMesh(k.shard, this.flyM, 14); this.fly.frustumCulled = false; this.fly.visible = false; scene.add(this.fly);
    /* which bone each piece belongs to while the fire holds him together */
    const on = n => n === 'head' || n === 'cowl' ? 2 : n === 'jaw' ? 3 : /^slab/.test(n) ? 10 : /^(shoulder|sleeve)L(a?)$/.test(n) ? 4 : n === 'sleeveLb' ? 5 : n === 'handL' ? 6 : /^(shoulder|sleeve)R(a?)$/.test(n) ? 7 : n === 'sleeveRb' ? 8 : n === 'handR' ? 9 : /^robe[0-4]$/.test(n) ? 1 : 0; for (const b of this.bits) b.on = on(b.info.name);
    this.core = new T.Sprite(new T.SpriteMaterial({ map: k.glow, color: 0xff7a24, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); this.core.renderOrder = 5; this.bod.add(this.core);
    this.beams = [0, 1, 2].map(() => ({ L: this.lane(0xa8f0f0), t: 0, x: 0, z: 0, a: 0, from: 0 }));
    this.halves({ title: 'The Glass Pilgrim, Shattered', veins: 0xff5a10, says: ['The glass cannot hold him any longer!', 'Only the fire holds him together now. Step off the line before he streams along it.'] });
    this.path = this.lane(0xffb070);
    this.wants = SKINS.pilgrim; this.reskin();
  }
  /* his sculpted body. It hangs on the very bones the older one hung on, and so do the look-alikes; the bones are found by name; the pieces are the sculpted skin again, cut where the older pieces were */
  fit(H, B) {
    const one = o => { const mt = o.mt, was = mt.onBeforeCompile; Object.assign(mt, { vertexColors: false, map: B.map, bumpMap: null, normalMap: B.normalMap, roughnessMap: B.rough, roughness: 0.75 }); mt.normalScale.setScalar(1.1); mt.color.setRGB(1.25, 1.3, 1.3); mt.customProgramCacheKey = (k => () => k.call(mt) + '|sculpted')(mt.customProgramCacheKey); mt.onBeforeCompile = (sh, r) => { was.call(mt, sh, r); sh.vertexShader = sh.vertexShader.replace('vGp = position;', `vGp = position * ${H.scale.toFixed(5)};`); }; mt.needsUpdate = true; };
    const big = new T.Matrix4().makeScale(H.scale, H.scale, H.scale), mine = H.names.map(n => kit.bones.findIndex(o => o.name === n)), on = (sk, list) => new T.Skeleton(list.map(i => sk.bones[i]), list.map(i => sk.boneInverses[i].clone().multiply(big))), g = B.g, far = H.near + H.low, full = () => g.setDrawRange(0, H.near);
    if (!g.attributes.aK) { const P = g.attributes.position, A = new Float32Array(P.count * 4), Q = H.scale; for (let i = 0; i < P.count; i++) { const x = P.getX(i) * Q, y = P.getY(i) * Q, z = P.getZ(i) * Q, d = Math.min(...H.eyes.map(e => Math.hypot(x - e[0], y - e[1], z - e[2]))); A[i * 4] = 1; A[i * 4 + 1] = clamp(1.6 - d / 0.026, 0, 1); A[i * 4 + 2] = 0.5 + 0.5 * Math.sin(x * 23 + Math.sin(y * 17) * 2 + z * 19); } const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, arm = new Set(H.names.map((n, i) => /^(fore|hand)/.test(n) ? i : -1)); for (let i = 0; i < P.count; i++) { let w = 0; for (let c = 0; c < 4; c++) if (arm.has(SI.getComponent(i, c))) w += SW.getComponent(i, c); A[i * 4 + 2] += 2.6 * w; }   /* the sleeves are paler, so that raised arms read against the dark robe */ g.setAttribute('aK', new T.BufferAttribute(A, 4)); }
    const hang = (geo, mt, up, sk, lod) => { const o = new T.SkinnedMesh(geo, mt); o.bindMode = T.DetachedBindMode; o.bind(sk, new T.Matrix4()); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; if (lod) { o.onBeforeRender = () => { if (this.lod && this.lod.far) g.setDrawRange(far, H.far); }; o.onAfterRender = full; o.onBeforeShadow = () => g.setDrawRange(H.near, H.low); o.onAfterShadow = full; } up.add(o); return o; }, swap = (old, o) => { o.visible = old.visible; old.removeFromParent(); return o; };
    one({ mt: this.m }); const sk = on(this.sk, mine); this.skin = this.skinned = swap(this.skin, hang(g, this.m, this.bod, sk, true)); for (const c of this.copies) { one(c); const old = c.g.children[0]; swap(old, hang(g, c.mt, c.g, sk, true)); }
    this.heap = swap(this.heap, hang(B.broken ??= shards(B, H), this.m, this.bod, on(this.heap.skeleton, this.bits.map((_, i) => i))));
  }
  bursts(w) { this.blast = 1; if (w.fx) { w.fx.flash(this.x, 1.8, this.z, 0xffa050, 4, 0.3); w.fx.ring(this.x, this.z, 3, 0xa8f0f0, 0.4); } w.cloud(this.x, this.z, 1.6, 0xa8f0f0); }
  /* one line of glass, thrown by him (0) or by a look-alike (1, 2) */
  beam(i, P, wait) { const o = this.beams[i], c = i ? this.copies[i - 1] : this; o.x = c.x; o.z = c.z; o.from = i; o.t = PILGRIM.beam + wait; o.a = Math.atan2(P.x - c.x, P.z - c.z); }
  quiet() { if (this.path) { this.path.visible = false; for (const o of this.beams) { o.t = 0; o.L.visible = false; } this.panes = 0; this.swarm = 0; } for (const L of this.fanL) L.visible = false; this.pane.visible = false; this.paneT = 0; this.copyT = 0; for (const c of this.copies) c.g.visible = false; this.fly.visible = false; this.flyT = this.upT = 9; }
  gone() { super.gone(); this.quiet(); }
  fell() { this.quiet(); this.snuffed = false; this.deadT = 0; this.stage = 0; }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.turn = 0; this.splits = 0; this.hits = 0; this.deadT = 0; this.stage = 0; this.root.rotation.set(0, face, 0); this.f0 = face; this.U.uCrack.value = 0; this.quiet(); }
  hit(dmg, hx, hz, kb) { const r = super.hit(dmg, hx, hz, kb); if (this.copyT > 0 && ++this.hits >= 3) this.shatter(); return r; }
  shatter() { if (this.copyT > 0 && this.w) for (const c of this.copies) this.w.cloud(c.x, c.z, 0.9, 0xa8f0f0); this.copyT = 0; }
  split(w) {   // step to a new spot and leave two look-alikes; only the real one has a flame inside
    const near = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), wayTo = q => Math.atan2(q[0] - w.P.x, q[1] - w.P.z); let spots = [];
    for (let go = 0; go < 24 && spots.length < 3; go++) { spots = []; const wide = go < 12 ? 1.0 : go < 18 ? 1.7 : 9;   /* all three on one side of the hero where there is room, so they fit in one look */
      for (let n = 0; n < 60 && spots.length < 3; n++) { const q = [-8 + Math.random() * 16, -5.5 + Math.random() * 9], far = Math.hypot(q[0] - w.P.x, q[1] - w.P.z); if (freePoint(w, q[0], q[1]) && far > (wide < 2 ? 4 : 3) && spots.every(o => Math.hypot(o[0] - q[0], o[1] - q[1]) > (wide < 2 ? 2.4 : 3.5) && near(wayTo(o), wayTo(q)) < wide)) spots.push(q); } }
    if (spots.length < 3) return; w.cloud(this.x, this.z, 1.2, 0xa8f0f0); [this.x, this.z] = spots[0]; this.kx = this.kz = 0; this.copies.forEach((c, i) => { [c.x, c.z] = spots[i + 1]; }); this.copyT = PILGRIM.copyFor; this.hits = 0; w.tell('The Glass Pilgrim splits! Only the real one has a flame inside.');
  }
  step(dt, w) {
    if (!this.on) return; this.w = w; const { P, d, off } = this.tick(dt, w), s = this.state, two = this.half === 2, mad = !two && this.hp < this.top * 0.62; let go = 0;
    for (const o of this.beams) if (o.t > 0) { if (o.from && !(this.copyT > 0)) { o.t = 0; continue; } const was = o.t; o.t -= dt; if (was > PILGRIM.beam && o.t <= PILGRIM.beam) o.a = Math.atan2(P.x - o.x, P.z - o.z); if (o.t <= 0) { const X = P.x - o.x, Z = P.z - o.z, al = X * Math.sin(o.a) + Z * Math.cos(o.a), sd = Math.abs(X * Math.cos(o.a) - Z * Math.sin(o.a)); w.slam(o.x + Math.sin(o.a), o.z + Math.cos(o.a)); if (al > 0.3 && al < PILGRIM.beamL && sd < PILGRIM.beamW / 2 + 0.1) w.hurt(PILGRIM.beamHit, o.x, o.z, 5); } }
    if (w.calmDown) { this.paneT = 0; this.copyT = 0; }
    if (this.copyT > 0 && (this.copyT -= dt) <= 0) { this.copyT = 0.001; this.shatter(); }
    if (this.paneT > 0 && (this.paneT -= dt) <= 0) { w.cloud(this.paneX, this.paneZ, PILGRIM.paneR, 0xa8f0f0); w.slam(this.paneX, this.paneZ); if (Math.hypot(P.x - this.paneX, P.z - this.paneZ) < PILGRIM.paneR) w.hurt(PILGRIM.paneHit, this.paneX, this.paneZ, 4); if (this.panes > 0 && this.alive) { this.panes--; this.nextPane = 0.3; } }
    if (this.nextPane > 0 && (this.nextPane -= dt) <= 0 && this.alive && two) { this.paneX = P.x; this.paneZ = P.z; this.paneT = PILGRIM.paneWarn; }
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (this.turning(dt, w, d)) { }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'trace') { if (this.q() < PILGRIM.lock) { this.face += clamp(off, -7 * dt, 7 * dt); this.long = this.free(w, clamp(d + 2.5, 4, 10)); } if (this.st <= 0) { this.x0 = this.x; this.z0 = this.z; this.cut = false; w.cloud(this.x, this.z, 1, 0xa8f0f0); this.set('stream', Math.max(0.12, this.long / PILGRIM.stream)); if (w.growl) w.growl(this); } }
    else if (s === 'stream') { const r = this.q() * this.long, fx = Math.sin(this.face), fz = Math.cos(this.face); this.x = this.x0 + fx * r; this.z = this.z0 + fz * r; this.kx = this.kz = 0; const X = P.x - this.x, Z = P.z - this.z; if (!this.cut && Math.abs(X * fx + Z * fz) < 0.8 && Math.abs(X * fz - Z * fx) < PILGRIM.wide / 2) { this.cut = true; w.hurt(PILGRIM.streamHit, this.x - fx, this.z - fz, 6); } if (this.st <= 0) this.set('form', PILGRIM.form); }
    else if (s === 'form') { this.face += clamp(off, -6 * dt, 6 * dt); if (this.st <= 0) { if (--this.left > 0) this.set('trace', PILGRIM.trace2); else this.set('rest', PILGRIM.rest); } }
    else if (s === 'cross') { this.face += clamp(off, -2.4 * dt, 2.4 * dt); const u = this.st0 - this.st; for (const [i, at] of [[0, 0.8], [1, 2.5]]) if (this.sent === i && u > at) { this.sent++; for (let k = 0; k < 3; k++) if (!k || this.copyT > 0) this.beam(k, P, k * 0.35); } if (this.st <= 0) this.set('rest', 0.9); }
    else if (s === 'rest') { if (this.st <= 0) { this.set('walk', 0); this.cd = 0.6; } }
    else if (s === 'fan') { if (this.st <= 0) { const rx = P.x - this.x, rz = P.z - this.z; w.slam(this.x, this.z); for (let i = 0; i < PILGRIM.fan; i++) { const a = this.face + (i - 2) * PILGRIM.spread / 2, fx = Math.sin(a), fz = Math.cos(a), along = rx * fx + rz * fz, side = Math.abs(rx * fz - rz * fx); if (along > 0.3 && along < PILGRIM.fanLong && side < PILGRIM.fanWide / 2 + 0.12) { w.hurt(PILGRIM.fanHit, this.x, this.z, 5); break; } } if (two && --this.fans > 0) { this.flyT = 0; this.face += PILGRIM.spread / 4 * (Math.random() < 0.5 ? 1 : -1); this.set('fan', PILGRIM.fanWarn * 0.9); return; } if (two) { this.panes = 2; this.paneX = P.x; this.paneZ = P.z; this.paneT = PILGRIM.paneWarn; this.set('cast', 2.9); return; } this.set('walk', 0); this.cd = mad ? 1.3 : 2.1; } }
    else if (s === 'cast') { if (this.st <= 0) { this.set(two ? 'rest' : 'walk', two ? 0.9 : 0); this.cd = mad ? 1.3 : 2.1; } }
    else {
      this.face += clamp(off, -2.4 * dt, 2.4 * dt); if (d > 3.4 && this.reel <= 0 && !w.calmDown) go = PILGRIM.walk;
      if (!w.calmDown && !two && this.splits < 1 && this.hp < this.top * 0.78) { this.splits++; this.split(w); }
      else if (!w.calmDown && this.cd <= 0 && w.inView(this)) {
        if (two) { const n = this.turn++ % 3; if (n === 0) { this.left = 3; this.set('trace', PILGRIM.trace); } else if (n === 1) { this.fans = 2; this.face += off; this.set('fan', PILGRIM.fanWarn); } else { this.split(w); this.sent = 0; this.set('cross', 4.4); } }
        else if (this.turn++ % 2 === 0) { this.face += off; this.set('fan', PILGRIM.fanWarn); }
        else { this.paneX = P.x; this.paneZ = P.z; this.paneT = PILGRIM.paneWarn; this.set('cast', 0.7); } }
    }
    this.v += (go - this.v) * (1 - Math.exp(-6 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v);
  }

  /* ---- how he moves ---- */
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, calm = this.calm, die = s === 'die', two = this.half === 2, mad = two || this.hp < this.top * 0.62, B = this.B, U = this.U, e = (n, to, r) => this.e(n, to, r, dt), go = clamp(this.v / PILGRIM.walk, 0, 1), W = this.w, H = W && W.P; if (die) this.deadT += dt; const u = this.deadT;
    /* what he is doing: hands apart, arms raised, hands pressed down, bowed forward */
    if (this.was === 'fan' && s === 'walk') this.flyT = 0; this.flyT += dt; if (this.hadPane && this.paneT <= 0 && !die && !(W && W.calmDown)) this.upT = 0; this.hadPane = this.paneT > 0; this.upT += dt;
    const beat = mad ? 1.6 : 1, T1 = this.tt = (this.tt || 0) + (die ? 0 : dt * beat), br = calm ? 0.25 : 1;
    let open = 0, cross = 0, up = 0, down = 0, pitch = 0.085 * go, look = 0.02, jaw = 0.1 + 0.03 * br * Math.sin(T1 * 1.3), roll = 0.022 * br * Math.sin(T1 * 0.9), twist = 0, rate = 9, y = 0.012 * br * Math.sin(T1 * 1.7), chink = 0.05 + 0.10 * go, flare = 1, back = 0.16 * go, bow = 0;
    if (s === 'fan') { const a = soft(q / 0.4), b = soft((q - 0.3) / 0.5); cross = a * (1 - b); open = b; up = 0.25 * a + 0.2 * b; pitch = 0.09 * a - 0.16 * b; look = 0.08 * a - 0.05 * b; jaw = 0.1 + 0.26 * b; chink = 0.10 + 0.3 * b; flare = 1 + 0.4 * b; rate = 14; twist = calm ? 0 : 0.12 * b * Math.sin(t * 2); }   /* hands draw together, then part and sweep wide: five splinters hang between them */
    else if (this.flyT < 0.42) { const a = 1 - soft((this.flyT - 0.12) / 0.3); open = 0.28 * a; up = 0.85 * a; pitch = 0.27 * a; look = -0.12 * a; jaw = 0.42 * a; chink = 0.7 * a; flare = 1 + 0.3 * a; rate = 24; }   /* and he throws them */
    else if (s === 'cast' || this.paneT > 0) { const p = this.paneT > 0 ? 1 - this.paneT / PILGRIM.paneWarn : 1, a = soft(p / 0.3), b = soft((p - 0.42) / 0.4); up = 1.15 * a * (1 - b); open = 0.42 * a - 0.12 * b; down = b; pitch = -0.13 * a * (1 - b) + 0.26 * b; look = -0.2 * a * (1 - b) + 0.12 * b; jaw = 0.1 + 0.2 * a; chink = 0.1 + 0.3 * b; rate = 13; y -= 0.07 * b; }   /* lifts his hands, then presses them down as the pane fills */
    let gap = two ? 0.10 + (calm ? 0 : 0.03 * Math.sin(t * 3.1)) : 0, swarm = 0, gapR = 7;
    if (s === 'split') { const b = !this.did, k = soft(q * 2.2); pitch = b ? 0.3 * k : -0.2; look = b ? 0.3 * k : -0.35; jaw = b ? 0.2 : 0.6; open = b ? 0 : 0.9; up = b ? 0 : 0.6; chink = b ? 1 : 0; flare = b ? 1 + 0.7 * k : 1.7; gap = b ? 0 : 0.12; rate = b ? 7 : 16; }
    if (s === 'trace') { const k = soft(q * 1.6); pitch = 0.42 * k; look = -0.3 * k; jaw = 0.5 * k; open = 0.35 * k; up = 0.4 * k; gap = 0.12 + 0.3 * q * q; flare = 1.35; rate = 13; twist = calm ? 0 : 0.05 * Math.sin(t * 30) * q; }
    if (s === 'stream') { swarm = 1; gap = 0.3; pitch = 0.6; flare = 1.5; rate = 26; }
    if (s === 'form') { pitch = 0.1; open = 0.5; up = 0.5; gap = 0.16; flare = 1.2; rate = 16; }
    if (s === 'cross') { const near = this.beams.reduce((m, o) => o.t > 0 && !o.from && o.t < PILGRIM.beam ? 1 - o.t / PILGRIM.beam : m, 0), k = soft(near * 1.4); open = 0.9 * k; up = 0.5 * k; pitch = -0.12 * k; jaw = 0.1 + 0.4 * k; rate = 14; flare = 1.2; }
    if (s === 'rest') { pitch = 0.24; look = 0.3; jaw = 0.05; gap = 0.06; flare = 0.7; rate = 5; }
    if (this.reel > 0 && !die && s === 'walk') { pitch = -0.2; look = -0.22; roll = 0.06; jaw = 0.36; open = Math.max(open, 0.3); chink = 0.8; rate = 22; }
    if (die) { const a = soft(u / 0.35); pitch = -0.02 * a; look = -0.10 * (1 - soft((u - 0.3) / 0.2)); const b = soft((u - 0.45) / 0.9); if (two) { pitch = -0.12 * a * (1 - b) + 0.20 * b; look = -0.25 * a * (1 - b) + 0.42 * b; } else if (u > BREAK - 0.22) look = pitch = 0; jaw = 0.5 * a * (1 - b); roll = down = cross = twist = 0; open = 0.5 * a * (1 - b); up = 0.4 * a * (1 - b); y = 0; gap = 0; gapR = 4.5; chink = u < 0.3 ? 0.6 : 0; back = 0; rate = u < 0.4 ? 20 : 7; flare = u < 1.2 ? 1.1 : u < 1.55 ? 1.1 + 0.6 * soft((u - 1.2) / 0.3) : Math.max(0, 1.7 * (1 - (u - 1.55) / 0.22)); }   /* he closes, folds his hands and bows; the flame leaps up once more, and it is out */
    if (calm) chink *= 0.35;
    const X = e('pitch', pitch, rate), R = e('roll', roll, rate), O = e('open', open, rate), C = e('cross', cross, rate), L = e('up', up, rate), D = e('down', down, rate), K = e('chink', chink, 10), yaw = e('yaw', die || !H || s === 'rise' ? 0 : clamp(Math.atan2(Math.sin(Math.atan2(H.x - this.x, H.z - this.z) - this.face), Math.cos(Math.atan2(H.x - this.x, H.z - this.z) - this.face)), -0.85, 0.85), 6);
    const turn = clamp(Math.atan2(Math.sin(this.face - (this.f0 ?? this.face)), Math.cos(this.face - (this.f0 ?? this.face))) / Math.max(dt, 0.004), -4, 4); this.f0 = this.face; const lag = e('lag', die ? 0 : turn, 4), trail = e('back', back + X * 0.35, 4);
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.set(0, this.face, 0); this.bod.position.set(0, 0, 0);
    B.hips.position.y = B.hips.home.y + e('y', y, rate); B.hips.rotation.set(X * 0.3, 0, R * 0.5); B.chest.rotation.set(X * 0.7, e('twist', twist, rate) - 0.03 * lag, R * 0.7); const still = die ? 0 : br;
    B.head.rotation.set(e('look', look, rate) - X * 0.45 + 0.015 * still * Math.sin(T1 * 1.1 + 1), yaw * 0.85, e('tip', die ? 0 : 0.07 * br * Math.sin(T1 * 0.55 + 2) + (mad && !calm ? 0.03 * Math.sin(t * 23) * Math.max(0, Math.sin(t * 1.9)) : 0), 8)); B.jaw.rotation.x = e('jaw', jaw, rate);
    for (const [k, E] of [[1, 'L'], [-1, 'R']]) { const w = 0.018 * still * Math.sin(T1 * 1.7 + 0.6);
      B['arm' + E].rotation.set(-0.62 * L + 0.16 * D - 0.06 * O + w, 0, k * (0.72 * O + 0.10 * L + 0.05 * D - 0.03 * C)); B['fore' + E].rotation.set(-0.42 * L + 0.52 * D + w, k * ((this.skinned ? 1.0 : 1.28) * O + 0.22 * D - 0.03 * C), 0); B['hand' + E].rotation.set(-0.25 * O + 0.95 * D + 0.25 * L, k * ((this.skinned ? 0.5 : 0.35) * O), -k * 0.35 * O); }
    B.slab.rotation.set(0.03 * K * Math.sin(t * 9), 0, 0.03 * K * Math.sin(t * 7.3) + 0.012 * lag);
    /* the hem trails behind him and swings out when he turns; a slow wave runs round it */
    this.hem.forEach((b, i) => { const a = b.turn, wave = still * (0.022 + 0.03 * go) * Math.sin(T1 * 2.3 - i * 1.57), dx = -0.075 * lag, dz = -trail, on = Math.max(-0.05, dx * Math.sin(a) + dz * Math.cos(a)); b.rotation.set(-(on + wave + 0.03 * still * Math.abs(lag) * 0.3), a, dx * Math.cos(a) - dz * Math.sin(a) + 0.5 * wave); });
    /* the plates lift and fall back against each other */
    this.plates.forEach(b => { const j = K * (0.10 + 0.30 * Math.max(0, Math.sin(t * b.f * (mad ? 1.3 : 1) + b.p)) ** 3), side = b.tier === 2 ? Math.max(0, Math.abs(Math.sin(b.t)) - 0.2) * (0.40 * O + 0.12 * L) : 0; b.quaternion.setFromAxisAngle(_v.set(-Math.cos(b.t), 0, Math.sin(b.t)), (die && u > 0.3 ? 0 : j + side)); });
    this.rig.updateMatrixWorld(true);
    /* cracks, eyes and the flame */
    const lost = clamp(1 - Math.max(0, this.hp) / (this.top || PILGRIM.hp), 0, 1); U.uCrack.value = die ? (u < BREAK ? mix(U.uCrack.value, 1, soft(u / 0.4)) : 0.55) : e('crack', two ? 0.95 : 0.06 + 0.8 * lost + (mad ? 0.06 : 0), 5); U.uT.value = t; U.uLow.value = die ? 1 - 0.8 * soft((u - 1.6) / 1.5) : 1; U.uEye.value = die ? clamp(1 - (u - 1.5) / 0.3, 0, 1) : 0.75 + 0.25 * br * Math.sin(T1 * 1.5);
    const F = s === 'rise' ? soft((q - 0.75) / 0.25) : e('flare', flare, die ? 30 : 8), blink = calm ? 1 : 0.9 + 0.1 * Math.sin(t * 17) * Math.sin(t * 5.3); let gut = 1; if (die && u > 0.8 && u < 1.2) gut = calm ? 1 : clamp(0.55 + 0.6 * Math.sin(u * 31) * Math.sin(u * 13), 0.12, 1);
    U.uTurn.value.set(Math.cos(this.face), Math.sin(this.face));

    /* ---- whole, or in pieces ---- */
    const parts = s === 'rise' || (die && u >= BREAK) || (two && (s !== 'split' || !!this.did)); this.skin.visible = !parts; this.heap.visible = parts;
    if (s === 'rise') this.gather(q); else if (die && u >= BREAK) { if (this.stage === 0) this.crack(); if (this.stage === 1) this.tumble(Math.min(dt, 0.05), u - BREAK); } else if (parts) this.held(e('gap', gap, gapR), e('swarm', swarm, 16), dt, t);
    { const k = two && !die ? this.torn : die && two ? Math.max(0, 1 - u / 1.6) : 0, S = this.core; S.visible = k > 0.02; S.position.set(0, mix(1.35, 0.5, this.J.swarm || 0), 0); S.scale.setScalar(1.7 + 0.15 * Math.sin(t * 5)); S.material.opacity = 0.5 * k * blink; }
    /* the flame sits in the broken crown, and falls with it */
    if (parts) { const b = this.bits[this.crownAt ??= this.bits.findIndex(o => o.info.name === 'head')]; _v.fromArray(kit.flame).sub(b.info.at).applyQuaternion(b.quaternion).add(b.position); } else _v.fromArray(kit.flame).applyMatrix4(_m.multiplyMatrices(B.head.matrixWorld, this.sk.boneInverses[2]));
    if (die && !this.snuffed && u > 1.62) { this.snuffed = true; if (W && W.fx && W.fx.wisp) W.fx.wisp(this.x, 2.4, this.z, 5); if (W && W.snd) W.snd('slump', 0.5, this); }
    const lit = F * gut; this.flame.visible = this.halo.visible = F > 0.03; this.flame.position.copy(_v); this.flame.scale.set(0.33 * (0.75 + 0.25 * F), 0.56, 1); this.fireM.uniforms.t.value = calm ? t * 0.35 : t * (mad ? 1.25 : 1) + (die ? u : 0); this.fireM.uniforms.F.value = clamp(lit * 0.82 * blink, 0.05, 1.15);
    this.halo.position.copy(_v).y += 0.17; this.halo.scale.setScalar(1.05 * (0.6 + 0.4 * lit)); this.halo.material.opacity = clamp(0.26 * lit * blink, 0, 0.5);
    /* where the light stands in the room, for the glass */
    U.uFl.value.set(this.x + (_v.x * Math.cos(this.face) + _v.z * Math.sin(this.face)) * BIG, (_v.y + 0.12) * BIG, this.z + (-_v.x * Math.sin(this.face) + _v.z * Math.cos(this.face)) * BIG); U.uFire.value = lit * blink * (die && u > BREAK ? 0.8 : 1);

    /* ---- warnings: size, place and time as the rules have them ---- */
    this.fanL.forEach((L, i) => { const on = s === 'fan'; L.visible = on; if (on) { L.position.set(this.x, 0, this.z); L.rotation.y = this.face + (i - 2) * PILGRIM.spread / 2; L.q.forEach((o, k) => { const l = Math.max(0.05, PILGRIM.fanLong * (k ? q : 1)); o.scale.set(PILGRIM.fanWide, l, 1); o.position.z = l / 2; }); } });
    this.showDisc(this.pane, this.paneT > 0, this.paneX || 0, this.paneZ || 0, PILGRIM.paneR, 1 - this.paneT / PILGRIM.paneWarn);
    this.splinters(s, q, t); this.showLane(this.path, (SIGNS.strips && s === 'trace') || s === 'stream', PILGRIM.wide, (this.long || 1) + 0.8, s === 'stream' ? 1 : q); if (s === 'stream') this.path.position.set(this.x0, 0, this.z0);   /* the line reaches as far as he can hurt, and stays until he is through */ this.glows(dt, 0.35);
    for (const o of this.beams) { const on = o.t > 0 && o.t <= PILGRIM.beam; o.L.visible = on; if (on) { o.L.position.set(o.x, 0, o.z); o.L.rotation.y = o.a; const f = 1 - o.t / PILGRIM.beam; o.L.q.forEach((m, k) => { const l = Math.max(0.05, PILGRIM.beamL * (k ? f : 1)); m.scale.set(PILGRIM.beamW, l, 1); m.position.z = l / 2; }); } }

    if (die) {   /* he breaks in his own way, so the shared fall (going over in one piece) is left out */
      this.flash = Math.max(0, this.flash - dt * 7); this.m.emissive.setRGB(1, 0.95, 0.9).multiplyScalar(this.flash * 0.12 + 0.05); this.was = s; this.bar.visible = false; this.root.scale.setScalar(BIG); for (const c of this.copies) c.g.visible = false; return; }
    const fl = this.flash; this.end(dt, cam); this.bar.visible = false; this.root.scale.multiplyScalar(BIG);
    const hot = s === 'fan' ? 0 : s === 'cast' ? q * 0.3 : 0, own = Math.max(0, fl - dt * 7) * 0.12;
    for (const c of this.copies) { c.g.visible = this.copyT > 0 && !die; if (c.g.visible) { c.g.position.set(c.x, 0, c.z); const a = c.g.rotation.y = H ? Math.atan2(H.x - c.x, H.z - c.z) : 0; c.g.scale.setScalar(BIG); c.V.uTurn.value.set(Math.cos(a), Math.sin(a)); c.mt.emissive.copy(this.m.emissive).multiplyScalar((this.glow + hot) / (this.glow + hot + own)); } }   /* they do all he does, but only he lights up when he is struck */
  }
  /* five splinters over the warned lines, and the burst pane's edge */
  splinters(s, q, t) {
    const F = this.fly, fan = s === 'fan', let1 = this.flyT < 0.26, pop = this.upT < 0.5; F.visible = fan || let1 || pop; if (!F.visible) return; const put = (i, x, y, z, rx, ry, w, l) => F.setMatrixAt(i, _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, 0, 'YXZ')), _s.set(w, l, w * 0.45)));
    for (let i = 0; i < 5; i++) { if (!fan && !let1) { put(i, 0, -9, 0, 0, 0, 0.001, 0.001); continue; } const a = this.face + (i - 2) * PILGRIM.spread / 2, k = fan ? soft((q - 0.12 - i * 0.05) / 0.45) : 1, r = fan ? mix(0.5, 1.05, k) - 0.18 * soft((q - 0.85) / 0.15) : mix(1.0, PILGRIM.fanLong - 0.4, this.flyT / 0.26); put(i, this.x + Math.sin(a) * r, 1.78 + (fan && !this.calm ? 0.03 * Math.sin(t * 7 + i) : 0) - (fan ? 0 : 0.95 * this.flyT / 0.26), this.z + Math.cos(a) * r, fan ? mix(0.1, 0.62, k) + 0.75 * soft((q - 0.85) / 0.15) : PI / 2 - 0.12, a, 0.065 * k + 0.001, 0.34 * k + 0.001); }
    for (let i = 0; i < 9; i++) { if (!pop) { put(5 + i, 0, -9, 0, 0, 0, 0.001, 0.001); continue; } const a = i * 0.698 + 0.3, h = soft(this.upT / 0.07) * (1 - soft((this.upT - 0.16) / 0.34)), r = PILGRIM.paneR * (i % 3 ? 0.78 : 0.4), l = (0.42 + 0.2 * (i % 3)) * (this.calm ? 0.6 : 1); put(5 + i, this.paneX + Math.sin(a) * r, (h - 0.75) * l * 1.2, this.paneZ + Math.cos(a) * r, 0.42, a, 0.13, l); }
    F.instanceMatrix.needsUpdate = true;
  }

  /* ---- pieces ---- */
  gather(q) {   /* he comes up as he will one day go down: the pieces slide together, lowest first */
    for (const [i, b] of this.bits.entries()) { const c = b.info.at, wait = 0.42 * clamp(c.y / 2.5, 0, 1), k = soft((q - wait) / 0.5), a = i * 2.4, r = 0.55 + 0.5 * ((i * 0.37) % 1); b.position.set(mix(Math.sin(a) * r, c.x, k), mix(b.info.r * 0.45 - 0.5 * (1 - soft(q / 0.15)), c.y, k), mix(Math.cos(a) * r, c.z, k)); b.quaternion.setFromEuler(_e.set((1 - k) * (1.4 + i % 3), (1 - k) * i, (1 - k) * 0.6, 'YXZ')); }
    this.lot.updateMatrixWorld(true);
  }
  held(gap, S, dt, t) {   /* the pieces hang in the air where his body was, and the fire shows between them. S: how far he has come apart into a swarm that rushes along the ground */
    this.blast = Math.max(0, (this.blast || 0) - dt / 1.1); const B = this.blast, out = B > 0 ? Math.sin(Math.min(1, (1 - B) * 1.6) * PI / 2) * (1 - soft((1 - B) / 1)) * 2.6 : 0, still = this.calm ? 0.3 : 1;
    this.bits.forEach((b, i) => { const c = b.info.at, bone = this.sk.bones[b.on]; _m.multiplyMatrices(bone.matrixWorld, this.sk.boneInverses[b.on]); _v.copy(c).applyMatrix4(_m); b.quaternion.setFromRotationMatrix(_m); const l = Math.hypot(c.x, c.z + 0.05) || 1, k = gap * (0.7 + 0.5 * Math.sin(t * 2.1 + i * 1.7) * still) + out * (0.7 + 0.3 * ((i * 0.37) % 1)), face = b.info.name === 'head' || b.info.name === 'jaw' || b.info.name === 'cowl' ? 0.3 : 1; _v.x += c.x / l * k * face; _v.z += (c.z + 0.05) / l * k * face; _v.y += (c.y - 1.1) * k * 0.5;
      const a = i * 2.4 + t * 11, r = 0.25 + 0.3 * ((i * 0.37) % 1); _u.set(Math.sin(a) * r, 0.35 + Math.abs(Math.cos(a)) * 0.45, -0.09 * i + 0.9); _v.lerp(_u, S); b.position.copy(_v); if (S > 0.01 || gap > 0.02 || out) { const w = S * (i % 2 ? 1 : -1); b.quaternion.multiply(_q.setFromEuler(_e.set(gap * 0.5 * Math.sin(t * 1.7 + i) * still + w * t * 9 + out * (i % 3 - 1), out * 1.2 + w * 2, gap * 0.4 * Math.sin(t * 1.3 + i * 2) * still, 'YXZ'))); } });
    this.lot.updateMatrixWorld(true);
  }
  crack() {   /* the moment he gives way: everything lets go at once, the legs first */
    this.stage = 1; this.popped = true; this.simT = 0; let z = 7; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647, slow = this.calm ? 0.5 : 1;
    for (const b of this.bits) { const c = b.info.at, l = Math.hypot(c.x, c.z) || 1, out = (0.25 + 0.55 * rnd()) * slow; if (this.half !== 2) { b.position.copy(c); b.quaternion.identity(); } b.vel.set(c.x / l * out, -0.4 * rnd() * (c.y < 1 ? 1 : 0), c.z / l * out); b.spin.set((rnd() - 0.5) * 2.4 * slow, (rnd() - 0.5) * 1.2 * slow, (rnd() - 0.5) * 2.4 * slow); b.hit = false;
      if (b.info.name === 'head') { b.vel.set(0.25, 0.3, 0.85); b.spin.set(-0.35, 0.2, 0.1); } if (b.info.name === 'jaw') b.vel.set(-0.1, 0, 0.7); if (b.info.name.startsWith('slab')) { b.vel.z = -0.75; b.spin.set(-0.5, 0, 0.2); } if (b.info.name.startsWith('hand')) b.vel.z = 0.6; }
    if (this.w) { this.w.puff(this.x, this.z, 0, 0, 4); }
  }
  tumble(dt, u) {
    this.simT += dt; const n = Math.max(1, Math.ceil(dt / 0.009)), h = dt / n; let loud = 0;
    for (let k = 0; k < n; k++) this.fall(h, this.simT - dt + k * h, v => { loud = Math.max(loud, v); });
    if (loud > 1.6 && this.w) { this.thuds = this.simT < 0.1 ? 0 : this.thuds || 0; if (!(this.nextThud > this.simT) || this.nextThud > REST + 1) { this.nextThud = this.simT + 0.3; if (this.thuds++ < 3) { if (this.w.thud && !this.calm) this.w.thud(this.x, this.z); else this.w.puff(this.x, this.z, 0, 0, 6); } } }
    if (this.simT > REST) { this.stage = 2; this.nextThud = 0; this.thuds = 0; } this.lot.updateMatrixWorld(true);
  }
  fall(h, u, thump) {
    const A = this.bits, calmly = u > 1.7 ? Math.exp(-h * 5 * (u - 1.7)) : 1;
    for (const b of A) { b.vel.y -= 9.8 * h; b.position.addScaledVector(b.vel, h); const w = b.spin.length(); if (w > 1e-4) b.quaternion.premultiply(_q.setFromAxisAngle(_v.copy(b.spin).multiplyScalar(1 / w), w * h)).normalize();
      let low = 0, I = 0.45 * b.info.r * b.info.r, n = 0; for (const f of b.info.feet) { _v.copy(f).applyQuaternion(b.quaternion); const y = b.position.y + _v.y; if (y < 0) { low = Math.min(low, y); n++; } }
      if (n) for (const f of b.info.feet) { _v.copy(f).applyQuaternion(b.quaternion); if (b.position.y + _v.y >= 0) continue; _u.crossVectors(b.spin, _v).add(b.vel); if (_u.y >= 0) continue; if (!b.hit) { b.hit = true; thump(-_u.y * b.info.r * 3); }
        const arm = _v.x * _v.x + _v.z * _v.z, j = -(1 + (_u.y < -1.2 ? 0.16 : 0)) * _u.y / (1 + arm / I) / Math.sqrt(n), vt = Math.hypot(_u.x, _u.z), fr = vt > 1e-3 ? Math.min(0.55 * j, vt * 0.5) / vt : 0; _u.set(-_u.x * fr, j, -_u.z * fr); b.vel.add(_u); b.spin.addScaledVector(_v.cross(_u), 1 / I); }
      if (low < 0) { b.position.y -= low * 0.5; const k = Math.exp(-h * 3.5); b.spin.multiplyScalar(k); b.vel.x *= k; b.vel.z *= k; } if (calmly < 1) { b.spin.multiplyScalar(calmly); b.vel.x *= calmly; b.vel.z *= calmly; }
      const far = Math.hypot(b.position.x, b.position.z); if (far > 1.45) { b.position.x *= 1.45 / far; b.position.z *= 1.45 / far; } if (b.spin.length() > 7) b.spin.setLength(7); }
    if (u > 0.12) for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const a = A[i], b = A[j]; _v.subVectors(b.position, a.position); const d = _v.length() || 0.01, m = (a.info.r + b.info.r) * 0.68; if (d >= m) continue; _v.multiplyScalar(1 / d); const p = (m - d) * 0.5 * Math.min(1, h * 22); a.position.addScaledVector(_v, -p); b.position.addScaledVector(_v, p); const c = _u.subVectors(b.vel, a.vel).dot(_v); if (c < 0) { a.vel.addScaledVector(_v, c * 0.5); b.vel.addScaledVector(_v, -c * 0.5); } }   /* heavy pieces shove each other aside and pile up */
  }
}
