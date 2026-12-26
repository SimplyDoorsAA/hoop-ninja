/* The Rot Ghoul's sculpted body: one skin over the joints that monsters2.js already moves (trunk, head, jaw, arms, legs), so its walk, blows, fall and rules stay as they are.
   It is fetched quietly while the title shows. Until it is there, or if it never comes, the ghoul shaped in ghoul.js is used. A body changes over only while nobody can see it.
   rot-ghoul/body.bin: 4 bytes (length of the heading), a heading in JSON, then points, normals, places in the picture, joints, weights and three lists of triangles (near, shadow, far). */
import * as T from './three.module.min.js';
import { makeSoft } from './soft.js';
const R = { body: null, failed: false }, waiting = [], HERE = new URL('./rot-ghoul/', import.meta.url);
export const rotGhoul = () => R.body;
export const whenReady = f => { if (R.body) f(); else waiting.push(f); };
const get = async (name, how) => { const a = await fetch(new URL(name, HERE)); if (!a.ok) throw new Error(name + ' ' + a.status); return a[how](); };
const picture = async (name, colour) => { const url = URL.createObjectURL(await get(name, 'blob')), i = new Image(); i.src = url; try { await i.decode(); } finally { URL.revokeObjectURL(url); } const t = new T.Texture(i); t.flipY = false; if (colour) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };
/* the parts of the skin that belong to each joint, as plain shapes nobody sees: ragdoll.js feels the ground with them, deaths.js looks for the lowest point, elites.js grows ice on them */
function hulls(H, g) {
  const by = {}, P = g.attributes.position, N = g.attributes.normal, J = g.attributes.skinIndex, ix = g.index, home = { pelvis: 'bod', trunk: 'trunk', neck: 'trunk', clavL: 'trunk', clavR: 'trunk', head: 'head', jaw: 'jaw', handL: 'foreL', handR: 'foreR', footL: 'shinL', footR: 'shinR' }, base = k => (k === 'bod' ? [0, 0, 0] : H.piv[k]);
  for (let i = H.near; i < H.near + H.low; i += 3) { const n = H.names[J.getX(ix.getX(i))]; if (/^(rag|hair)/.test(n)) continue; const k = home[n] || n, q = by[k] || (by[k] = { at: new Map(), pos: [], nor: [], ix: [] }), b = base(k); for (let c = 0; c < 3; c++) { const v = ix.getX(i + c); let j = q.at.get(v); if (j === undefined) { q.at.set(v, j = q.pos.length / 3); q.pos.push(P.getX(v) * H.scale - b[0], P.getY(v) * H.scale - b[1], P.getZ(v) * H.scale - b[2]); q.nor.push(N.getX(v), N.getY(v), N.getZ(v)); } q.ix.push(j); } }
  const out = {}; for (const k in by) { const q = by[k], h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute(q.pos, 3)); h.setAttribute('normal', new T.Float32BufferAttribute(q.nor, 3)); h.setIndex(q.ix); h.userData.low = true; out[k] = h; } return out;
}
async function load() {
  const [bin, map, normalMap, rough] = await Promise.all([get('body.bin', 'arrayBuffer'), picture('colour.webp', true), picture('normal.webp'), picture('rough.webp')]), n = new DataView(bin).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, n))), arr = (k, A) => new A(bin, 4 + n + H.at[k][0], H.at[k][1] / A.BYTES_PER_ELEMENT);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(arr('pos', Int16Array), 4, true)); g.setAttribute('normal', new T.BufferAttribute(arr('nor', Int8Array), 4, true)); g.setAttribute('uv', new T.BufferAttribute(arr('uv', Uint16Array), 2, true)); g.setAttribute('skinIndex', new T.BufferAttribute(arr('ji', Uint8Array), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(arr('jw', Uint8Array), 4, true)); g.setIndex(new T.BufferAttribute(arr('idx', Uint16Array), 1)); g.setDrawRange(0, H.near); g.userData.low = true; g.boundingSphere = new T.Sphere(new T.Vector3(0, 0.95 / H.scale, 0), 1.5 / H.scale); g.boundingBox = new T.Box3(new T.Vector3(-1, 0, -1), new T.Vector3(1, 1, 1));
  R.body = { H, g, map, normalMap, rough, hulls: hulls(H, g) }; for (const f of waiting.splice(0)) f();
}
if (typeof document !== 'undefined') load().catch(e => { R.failed = true; console.warn('The new Rot Ghoul did not load, so the old one is used:', e.message); });
export const JAW = 0.24;   /* the mouth was sculpted this far open (radians) */
const EYES = `{ float e = min(distance(vGp, uEyeA), distance(vGp, uEyeB)), k = smoothstep(0.034, 0.012, e) * smoothstep(0.10, 0.32, texture2D(map, vMapUv).r - 1.3 * texture2D(map, vMapUv).g); totalEmissiveRadiance += uEyeC * k * 1.5; }\n`;
/* m: a Mudling whose joints stand at the places in H.piv. Puts the skin on them */
export function dressGhoul(m) {
  const { H, g, map, normalMap, rough, hulls } = R.body, mt = m.m, V = (k, o = new T.Vector3()) => o.fromArray(H.piv[k]);
  Object.assign(mt, { vertexColors: false, map, bumpMap: null, normalMap, roughnessMap: rough, metalnessMap: rough, roughness: 1, metalness: 0.25 }); mt.color.setRGB(0.65, 0.84, 0.54); mt.normalScale.set(1.25, 1.25);
  const U = { uEyeA: { value: new T.Vector3(...H.eyes[0]) }, uEyeB: { value: new T.Vector3(...H.eyes[1]) }, uEyeC: { value: m.eyeM.color } }, was = mt.onBeforeCompile, key = mt.customProgramCacheKey;
  mt.customProgramCacheKey = () => key.call(mt) + '|rot'; mt.onBeforeCompile = (sh, r) => { was.call(mt, sh, r); Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('vGp = position;', `vGp = position * ${H.scale.toFixed(5)};`); sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 uEyeA, uEyeB, uEyeC;\nvoid main() {').replace('#include <lights_physical_fragment>', EYES + '#include <lights_physical_fragment>'); }; mt.needsUpdate = true;
  /* joints of its own, worked out from the real ones each time it is drawn: hips and shoulders give a little, so the skin does not fold sharply */
  const real = { trunk: m.trunk, head: m.head, jaw: m.jaw, armL: m.arms[0], armR: m.arms[1], foreL: m.arms[0].low, foreR: m.arms[1].low, legL: m.legs[0], legR: m.legs[1], shinL: m.legs[0].low, shinR: m.legs[1].low, handL: m.hands[0], handR: m.hands[1], footL: m.feet[0], footR: m.feet[1] }, one = new T.Vector3(1, 1, 1), M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3();
  const soft = { pelvis: [m.bod, m.trunk, 0.4], neck: [m.trunk, m.head, 0.5], clavL: [m.trunk, m.arms[0], 0.3], clavR: [m.trunk, m.arms[1], 0.3] }, bones = H.names.map(n => real[n] || { matrixWorld: new T.Matrix4() }), loose = makeSoft(H, Object.fromEntries(H.names.map((n, i) => [n, bones[i]])), m), inv = H.names.map(n => { const p = V(n); return n === 'jaw' ? new T.Matrix4().makeRotationX(-JAW).multiply(M.makeTranslation(-p.x, -p.y, -p.z)) : new T.Matrix4().makeTranslation(-p.x, -p.y, -p.z); });
  const extra = H.names.map((n, i) => soft[n] && [bones[i], ...soft[n], n === 'pelvis' ? m.trunk.home.clone() : V(n).sub(V('trunk'))]).filter(Boolean), sk = new T.Skeleton(bones, inv), up = sk.update;
  sk.update = function () { for (const [b, on, by, k, at] of extra) { Q.identity().slerp(by.quaternion, k); b.matrixWorld.multiplyMatrices(on.matrixWorld, M.compose(P.copy(at), Q, one)); } loose(); up.call(this); };
  for (const i of inv) i.scale(new T.Vector3(H.scale, H.scale, H.scale));   /* the points are kept as whole numbers from -1 to 1 */
  const o = m.skinned = new T.SkinnedMesh(g, mt); o.name = 'rotghoul'; o.castShadow = o.receiveShadow = true; o.userData.only = true; o.boundingSphere = new T.Sphere(new T.Vector3(0, 0.95, 0), 1.6); o.boundingBox = new T.Box3(new T.Vector3(-1, 0, -1), new T.Vector3(1, 2, 1)); m.bod.add(o); o.bind(sk, new T.Matrix4());
  const far = H.near + H.low, full = () => g.setDrawRange(0, H.near); o.onBeforeRender = () => { if (m.lod && m.lod.far) g.setDrawRange(far, H.far); }; o.onAfterRender = full; o.onBeforeShadow = () => g.setDrawRange(H.near, H.low); o.onAfterShadow = full;
  const on = { bod: m.bod, ...real }; for (const k in hulls) { const h = new T.Mesh(hulls[k], mt); h.layers.disableAll(); h.userData.threw = true; h.name = 'hull'; on[k].add(h); on[k].children.unshift(on[k].children.pop()); }
}
