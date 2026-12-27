/* Sculpted bodies: one skin over the joints that a monster already moves, so its walk, blows, fall and rules stay as they are.
   Each is fetched when it is needed and let go afterwards (herd.js). Until one is there, or if it never comes, the monster's own shaped body is used. A body changes over only while nobody can see it.
   FOLDER/body.bin: 4 bytes (length of the heading), a heading in JSON, then points, normals, places in the picture, joints, weights and three lists of triangles (near, shadow, far). */
import * as T from './three.module.min.js';
import { makeSoft } from './soft.js';
import { whole } from './deaths.js';
import { PHONE, smaller } from './phone.js';
const get = async (at, name, how) => { const a = await fetch(new URL(name, at)); if (!a.ok) throw new Error(name + ' ' + a.status); return a[how](); };
const picture = async (at, name, colour) => { const url = URL.createObjectURL(await get(at, name, 'blob')), i = new Image(); i.src = url; try { await i.decode(); } finally { URL.revokeObjectURL(url); } const t = PHONE ? smaller(new T.Texture(), i, colour ? 1024 : 512) : new T.Texture(i); t.flipY = false; if (colour) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };
/* the parts of the skin that belong to each joint, as plain shapes nobody sees: ragdoll.js feels the ground with them, deaths.js looks for the lowest point, elites.js grows ice on them. home: joints that only the skin has -> the real joint that carries them */
function hulls(H, g, home) {
  const by = {}, P = g.attributes.position, N = g.attributes.normal, J = g.attributes.skinIndex, ix = g.index, base = k => (k === 'bod' ? [0, 0, 0] : H.piv[k]);
  for (let i = H.near; i < H.near + H.low; i += 3) { const n = H.names[J.getX(ix.getX(i))]; if (/^(rag|hair|rope)/.test(n)) continue; const k = home[n] || n, q = by[k] || (by[k] = { at: new Map(), pos: [], nor: [], ix: [] }), b = base(k); for (let c = 0; c < 3; c++) { const v = ix.getX(i + c); let j = q.at.get(v); if (j === undefined) { q.at.set(v, j = q.pos.length / 3); q.pos.push(P.getX(v) * H.scale - b[0], P.getY(v) * H.scale - b[1], P.getZ(v) * H.scale - b[2]); q.nor.push(N.getX(v), N.getY(v), N.getZ(v)); } q.ix.push(j); } }
  const out = {}; for (const k in by) { const q = by[k], h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute(q.pos, 3)); h.setAttribute('normal', new T.Float32BufferAttribute(q.nor, 3)); h.setIndex(q.ix); h.userData.low = true; out[k] = h; } return out;
}
async function load(R) {
  const at = new URL(`./${R.dir}/`, import.meta.url), [bin, map, normalMap, rough] = await Promise.all([get(at, 'body.bin', 'arrayBuffer'), picture(at, 'colour.webp', true), picture(at, 'normal.webp'), picture(at, 'rough.webp')]), n = new DataView(bin).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, n))), arr = (k, A) => new A(bin, 4 + n + H.at[k][0], H.at[k][1] / A.BYTES_PER_ELEMENT);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(arr('pos', Int16Array), 4, true)); g.setAttribute('normal', new T.BufferAttribute(arr('nor', Int8Array), 4, true)); g.setAttribute('uv', new T.BufferAttribute(arr('uv', Uint16Array), 2, true)); g.setAttribute('skinIndex', new T.BufferAttribute(arr('ji', Uint8Array), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(arr('jw', Uint8Array), 4, true)); g.setIndex(new T.BufferAttribute(arr('idx', Uint16Array), 1)); g.setDrawRange(0, H.near); g.userData.low = true; g.boundingSphere = new T.Sphere(new T.Vector3(...(H.mid || [0, 0.95, 0])).divideScalar(H.scale), (H.wide || 1.5) / H.scale); g.boundingBox = new T.Box3(new T.Vector3(-1, -1, -1), new T.Vector3(1, 1, 1));
  const B = { H, g, map, normalMap, rough, hulls: R.plain ? {} : hulls(H, g, R.home || {}), spec: R }; if (H.at.tuk) B.tuk = arr('tuk', Int16Array);   /* tuk: the skin drawn in under armour (hero3d.js) */ return B;
}
const waiting = [];
/* f is called each time another body has arrived */
export const whenReady = f => { waiting.push(f); };
/* shapes and pictures leave the graphics chip, with everything that was made from them */
const letGo = (v, deep = 0) => { if (!v || typeof v !== 'object') return; if (v.isTexture || v.isBufferGeometry) v.dispose(); else if (deep < 2 && !v.isObject3D && !ArrayBuffer.isView(v)) for (const k in v) if (k !== 'H' && k !== 'spec') letGo(v[k], deep + 1); };
/* spec: { dir, name, home, soft, turn, tint, paint, eyes... }. Returns the place where the body will be. fetch() brings it, drop() lets it go; one that arrives after it was let go is thrown away */
export function sculpted(spec) {
  const R = { body: null, failed: false, ...spec }; let on = null;
  R.fetch = () => { if (on) return on; const me = on = load(R).then(B => { if (on !== me) { letGo(B); return; } R.body = B; for (const f of waiting) f(R); }, e => { if (on !== me) return; R.failed = true; console.warn(`The new ${R.name} did not load, so the old one is used:`, e.message); }); return me; };
  R.drop = () => { on = null; R.failed = false; const B = R.body; R.body = null; letGo(B); }; return R;
}
/* the eyes burn where the painted iris is red enough (seek: from, to), or blue enough (hue). mirror: a second pair, on the other side */
const EYES = (far, { glow = [1.5, 1.5, 1.5], seek: [lo, hi] = [0.1, 0.32], hue = 'red', mirror }) => `{ vec3 eP = ${mirror ? 'vec3(abs(vGp.x), vGp.yz)' : 'vGp'}, eT = texture2D(map, vMapUv).rgb; float e = min(distance(eP, uEyeA), distance(eP, uEyeB)), k = smoothstep(${far.toFixed(4)}, ${(far * 0.353).toFixed(4)}, e) * smoothstep(${lo.toFixed(3)}, ${hi.toFixed(3)}, ${hue === 'blue' ? 'eT.b - 1.12 * eT.r' : 'eT.r - 1.3 * eT.g'}); totalEmissiveRadiance += uEyeC * vec3(${glow.map(v => v.toFixed(3)).join()}) * k; }\n`;
/* patches of another colour, the same on both sides. Each: [x, y, z, full within, gone at, times this (a number, or red, green, blue)]. A darker one is dull too: under hair, say, where pale skin would shine through */
const PAINT = list => list.map(([x, y, z, near, far, by]) => { const c = Array.isArray(by) ? by : [by, by, by]; return `{ float k = 1.0 - smoothstep(${near.toFixed(3)}, ${far.toFixed(3)}, distance(vec3(abs(vGp.x), vGp.yz), vec3(${x.toFixed(3)}, ${y.toFixed(3)}, ${z.toFixed(3)}))); diffuseColor.rgb = min(diffuseColor.rgb * mix(vec3(1.0), vec3(${c.map(v => v.toFixed(3)).join()}), k), vec3(0.8)); ${Math.max(...c) < 1 ? 'roughnessFactor = max(roughnessFactor, k); ' : ''}}\n`; }).join('');
/* m: a monster whose joints (real: name -> joint) stand at the places in H.piv. Puts the skin on them. eyeC: the colour that makes its eyes burn */
export function wear(m, body, real, eyeC) {
  const { H, g, map, normalMap, rough, hulls, spec } = body, mt = m.m, V = (k, o = new T.Vector3()) => o.fromArray(H.piv[k]);
  Object.assign(mt, { vertexColors: false, map, bumpMap: null, normalMap, roughnessMap: rough, metalnessMap: rough, roughness: 1, metalness: spec.metal ?? 0.25 }); mt.color.setRGB(...(spec.tint || [1, 1, 1])); mt.normalScale.setScalar(spec.relief || 1.25);
  const eyes = H.eyes && eyeC, cut = H.fuse && (m.burntTo = { value: 9 }), U = eyes ? { uEyeA: { value: new T.Vector3(...H.eyes[0]) }, uEyeB: { value: new T.Vector3(...H.eyes[1]) }, uEyeC: { value: eyeC } } : {}, was = mt.onBeforeCompile, key = mt.customProgramCacheKey;
  mt.customProgramCacheKey = () => key.call(mt) + '|' + spec.dir; mt.onBeforeCompile = (sh, r) => { was.call(mt, sh, r); Object.assign(sh.uniforms, U, cut && { uCut: cut }); sh.vertexShader = sh.vertexShader.replace('vGp = position;', `vGp = position * ${H.scale.toFixed(5)};`); if (cut) sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uCut;\nvoid main() {\nif (vGp.y > uCut) discard;'); if (eyes) sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 uEyeA, uEyeB, uEyeC;\nvoid main() {').replace('#include <lights_physical_fragment>', EYES(H.eyeR || 0.034, spec) + '#include <lights_physical_fragment>'); if (spec.paint) sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + PAINT(spec.paint)); }; mt.needsUpdate = true;
  /* joints of its own, worked out from the real ones each time it is drawn: hips and shoulders give a little, so the skin does not fold sharply. soft: name -> [on which joint, whose turn it shares, how much] */
  const at = { bod: m.bod, ...real }, soft = spec.soft || {}, turn = spec.turn || {}, one = new T.Vector3(1, 1, 1), M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3();
  const bones = H.names.map(n => real[n] || { matrixWorld: new T.Matrix4() }), loose = H.rag || H.hair ? makeSoft(H, Object.fromEntries(H.names.map((n, i) => [n, bones[i]])), m) : null, inv = H.names.map(n => { const p = V(n), o = new T.Matrix4().makeTranslation(-p.x, -p.y, -p.z); if (turn[n]) o.premultiply(M.makeRotationX(turn[n])); return o.scale(new T.Vector3(H.scale, H.scale, H.scale)); });   /* the points are kept as whole numbers from -1 to 1 */
  const extra = H.names.map((n, i) => !real[n] && soft[n] && [bones[i], at[soft[n][0]], at[soft[n][1]], soft[n][2], soft[n][0] === 'bod' ? V(n) : V(n).sub(V(soft[n][0]))]).filter(Boolean), sk = new T.Skeleton(bones, inv), up = sk.update;
  sk.update = function () { for (const [b, on, by, k, p] of extra) { Q.identity().slerp(by.quaternion, k); b.matrixWorld.multiplyMatrices(on.matrixWorld, M.compose(P.copy(p), Q, one)); } if (loose) loose(); up.call(this); };
  const o = m.skinned = new T.SkinnedMesh(g, mt), mid = new T.Vector3(...(H.mid || [0, 0.95, 0])); o.name = spec.dir; o.castShadow = o.receiveShadow = true; o.userData.only = true; o.boundingSphere = new T.Sphere(mid, (H.wide || 1.5) + 0.1); o.boundingBox = new T.Box3(new T.Vector3(-1, -1, -1).multiplyScalar(H.wide || 1), new T.Vector3(1, 2, 1).multiplyScalar(H.wide || 1)); m.bod.add(o); o.bind(sk, new T.Matrix4());
  const far = H.near + H.low, full = () => g.setDrawRange(0, H.near); o.onBeforeRender = () => { if (m.lod && m.lod.far) g.setDrawRange(far, H.far); }; o.onAfterRender = full; o.onBeforeShadow = () => g.setDrawRange(H.near, H.low); o.onAfterShadow = full;
  for (const k in hulls) { const up = at[k]; if (!up) continue; const h = new T.Mesh(hulls[k], mt); h.layers.disableAll(); h.userData.threw = true; h.name = 'hull'; up.add(h); up.children.unshift(up.children.pop()); }
}
/* the painted skin of one joint once more, as a shape of its own that lies exactly on it: for light that shines through the cracks */
export function piece(B, n) {
  const { H, g } = B, P = B.patches || (B.patches = {}); if (!P[n]) {
    const at = new Map(), pos = [], nor = [], uv = [], ix = [], A = g.attributes, J = A.skinIndex, W = A.skinWeight, k = H.names.indexOf(n), b = H.piv[n], all = v => { let w = 0; for (let i = 0; i < 4; i++) if (J.getComponent(v, i) === k) w += W.getComponent(v, i); return w > 0.98; };
    for (let i = 0; i < H.near; i += 3) { const t = [0, 1, 2].map(c => g.index.getX(i + c)); if (!t.every(all)) continue; for (const v of t) { let j = at.get(v); if (j === undefined) { at.set(v, j = pos.length / 3); pos.push(A.position.getX(v) * H.scale - b[0], A.position.getY(v) * H.scale - b[1], A.position.getZ(v) * H.scale - b[2]); nor.push(A.normal.getX(v), A.normal.getY(v), A.normal.getZ(v)); uv.push(A.uv.getX(v), A.uv.getY(v)); } ix.push(j); } }
    const q = P[n] = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); q.setIndex(ix);
  }
  return P[n];
}
export function patch(m, B, n, on, mt) {
  mt.uniforms.map.value = B.map; const o = new T.Mesh(piece(B, n), mt); o.name = 'patch'; on.add(o); return o;
}
/* a monster (only while nobody can see it) puts its new body on, if that has arrived. True when ice or other growths have to be grown again */
export function change(m) { const B = m.wants && m.wants.body; if (m.skinned || !B) return false; const had = m.E && m.E.grown; whole(m); if (had) { for (const g of had) g.removeFromParent(); m.E.grown = null; } m.lump = null; m.form = 'new'; m.fit(B.H, B); return !!had; }
/* before a monster changes over: its old shapes come off */
export function strip(m, keep = () => false) { const drop = []; m.root.traverse(o => { if (o.isMesh && !keep(o)) drop.push(o); }); for (const o of drop) o.removeFromParent(); }
/* a soft red glow, w wide and h high, for a mouth that has fire in it. Teeth and lips before it hide it. Its colour is o.material.color */
let glowMap = null;
export function ember(x, y, z, w, h) {
  if (!glowMap) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [s, a] of [[0, 1], [0.35, 0.55], [0.7, 0.12], [1, 0]]) r.addColorStop(s, `rgba(255,${90 * a | 0},${20 * a | 0},${a})`); g.fillStyle = r; g.fillRect(0, 0, 64, 64); glowMap = new T.CanvasTexture(c); }
  const o = new T.Sprite(new T.SpriteMaterial({ map: glowMap, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); o.position.set(x, y, z); o.scale.set(w, h, 1); o.renderOrder = 4; return o;
}
/* a joint that closes to nothing while its part is hidden (a part that has broken off) */
export function breaks(g) { const up = g.updateMatrix; g.updateMatrix = () => { g.scale.setScalar(g.visible ? 1 : 0.001); up.call(g); }; return g; }
/* where glowing cracks may show on a body: at the points that belong almost wholly to these joints, and where here(x, y, z) says yes */
export function cracks(B, H, joints, here = () => true) {
  const A = B.g.attributes; if (A.aCrack) return; const P = A.position, S = H.scale, on = new Uint8Array(P.count), ks = joints.map(n => H.names.indexOf(n));
  for (let i = 0; i < P.count; i++) { let w = 0; for (let n = 0; n < 4; n++) if (ks.includes(A.skinIndex.getComponent(i, n))) w += A.skinWeight.getComponent(i, n); on[i] = w > 0.9 && here(P.getX(i) * S, P.getY(i) * S, P.getZ(i) * S) ? 255 : 0; }
  B.g.setAttribute('aCrack', new T.BufferAttribute(on, 1, true));
}
/* the painted skin as it is, for a part that has come off and lies about */
export const bare = (m, B, metal = 0.3) => new T.MeshStandardMaterial({ map: B.map, normalMap: B.normalMap, roughnessMap: B.rough, metalnessMap: B.rough, roughness: 1, metalness: metal, color: m.m.color.clone(), side: T.DoubleSide });
/* moves a joint to its place in the new body. up: the name of the joint it hangs on */
export function place(o, H, n, up) { const p = H.piv[n], q = up ? H.piv[up] : [0, 0, 0]; o.home = new T.Vector3(p[0] - q[0], p[1] - q[1], p[2] - q[2]); o.position.copy(o.home); o.base = p; return o; }
