/* Simpler versions of a body, for its shadow and for when it stands far off. They use the body's own points: points that lie close together become one, and what is left of the triangles is
   written behind the full list, so nothing new has to be kept but a few numbers. The picture, the bones and the skin stay the same. */
import * as T from './three.module.min.js';
const roots = new Map();
/* one list of triangles in which every small box of space (side: cell) keeps a single point. With fine: points with another place in the painted picture stay apart, so the skin does not smear */
export function coarse(g, cell, fine, from, count) {
  const P = g.attributes.position, U = fine && g.attributes.uv, ix = g.index ? g.index.array : Array.from({ length: P.count }, (_, i) => i), n = P.count; let size = 1; while (size < n * 2) size <<= 1;
  const own = new Int32Array(n), slot = new Int32Array(size).fill(-1), near = new Float32Array(n), key = new Float64Array(n), c = 1 / cell, a = P.array, s = P.stride || P.itemSize, offs = P.offset || 0;
  for (let i = 0; i < n; i++) { const o = i * s + offs, x = Math.floor(a[o] * c) + 500, y = Math.floor(a[o + 1] * c) + 500, z = Math.floor(a[o + 2] * c) + 500; key[i] = ((x * 2003 + y) * 2003 + z) * 65 + (U ? (Math.floor(U.getX(i) * 8) & 7) * 8 + (Math.floor(U.getY(i) * 8) & 7) : 0); const fx = a[o] * c - Math.floor(a[o] * c) - 0.5, fy = a[o + 1] * c - Math.floor(a[o + 1] * c) - 0.5, fz = a[o + 2] * c - Math.floor(a[o + 2] * c) - 0.5; near[i] = fx * fx + fy * fy + fz * fz; }
  for (let i = 0; i < n; i++) { let h = (Math.imul(key[i] % 1048573, 73856093) ^ Math.floor(key[i] / 1048573)) & (size - 1); while (slot[h] >= 0 && key[slot[h]] !== key[i]) h = (h + 1) & (size - 1); if (slot[h] < 0) slot[h] = i; else if (near[i] < near[slot[h]] - 1e-6) slot[h] = i; own[i] = h; }
  const out = [], seen = new Set(), end = from + count; for (let i = from; i < end; i += 3) { let p = slot[own[ix[i]]], q = slot[own[ix[i + 1]]], r = slot[own[ix[i + 2]]]; if (p === q || q === r || p === r) continue; while (p > q || p > r) { const t = p; p = q; q = r; r = t; } const k = (p * n + q) * n + r; if (seen.has(k)) continue; seen.add(k); out.push(p, q, r); }
  return out;
}
/* gives a mesh its two simpler lists, once for each geometry. small: the side of the boxes for the shadow, mid: for far off (0: none) */
export function simpler(m, small, mid, tag) {
  const g = m.geometry; if (!g || !g.index || m.isInstancedMesh || Array.isArray(m.material) || g.morphAttributes.position) return;
  let u = roots.get(g.uuid); if (!u) { if (g.drawRange.start || g.userData.low || Object.hasOwn(m, 'onBeforeShadow')) return; const a = g.index.array, n = g.drawRange.count === Infinity ? a.length : g.drawRange.count; if (n < 1500 || n !== a.length) return;
    const k = 1 / (m.matrixWorld.getMaxScaleOnAxis() || 1), low = small ? coarse(g, small * k, false, 0, n) : [], far = mid ? coarse(g, mid * k, true, 0, n) : null, useFar = far && far.length < n * 0.7; if (!low.length && !useFar) return; const all = new a.constructor(n + low.length + (useFar ? far.length : 0)); all.set(a); all.set(low, n); if (useFar) all.set(far, n + low.length);
    const I = g.index.clone(); I.array = all; I.count = all.length; g.setIndex(I); g.setDrawRange(0, n); u = { n, low: low.length, far: useFar ? far.length : 0 }; roots.set(g.uuid, u); g.addEventListener('dispose', () => roots.delete(g.uuid)); }
  if (u.low && m.castShadow) { m.onBeforeShadow = () => g.setDrawRange(u.n, u.low); m.onAfterShadow = () => g.setDrawRange(0, u.n); }
  if (u.far && tag && mid) { const was = m.onBeforeRender, after = m.onAfterRender; m.onBeforeRender = function (...a) { was.apply(this, a); if (tag.far) g.setDrawRange(u.n + u.low, u.far); }; m.onAfterRender = function (...a) { if (tag.far) g.setDrawRange(0, u.n); after.apply(this, a); }; }
}
/* One shadow for a whole jointed body: the simpler lists of all its stiff parts in one mesh that is never seen itself. Every part is a "bone" of it, and a part that is hidden is folded away */
const none = new T.Matrix4().makeScale(0, 0, 0), dark = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide });
function oneShadow(root, parts, small) {
  const pos = [], ix = [], si = [], sw = [], box = new T.Box3(), v = new T.Vector3(), inv = root.matrixWorld.clone().invert(); parts.forEach((o, b) => { const g = o.geometry, P = g.attributes.position, n = (g.index || P).count, low = lows.get(g.uuid) || coarse(g, small / (o.matrixWorld.getMaxScaleOnAxis() || 1), false, 0, n), at = new Map(); lows.set(g.uuid, low);
    for (const i of low) { let k = at.get(i); if (k === undefined) { k = pos.length / 3; at.set(i, k); v.fromBufferAttribute(P, i); pos.push(v.x, v.y, v.z); si.push(b, 0, 0, 0); sw.push(1, 0, 0, 0); box.expandByPoint(v.applyMatrix4(o.matrixWorld).applyMatrix4(inv)); } ix.push(k); } o.castShadow = false; o.userData.threw = true; });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('skinIndex', new T.BufferAttribute(new Uint16Array(si), 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4)); g.setIndex(pos.length / 3 > 65535 ? new T.Uint32BufferAttribute(ix, 1) : new T.Uint16BufferAttribute(ix, 1));
  const m = new T.SkinnedMesh(g, dark), bones = parts.map(() => ({ matrixWorld: none })), sk = new T.Skeleton(bones, parts.map(() => new T.Matrix4())), was = sk.update; sk.update = function () { for (let i = 0; i < parts.length; i++) { let o = parts[i], on = true; const w = o.matrixWorld; while (o && o !== root) { if (!o.visible) { on = false; break; } o = o.parent; } bones[i].matrixWorld = on ? w : none; } was.call(this); };
  m.boundingSphere = box.getBoundingSphere(new T.Sphere()); m.boundingSphere.radius *= 1.35; g.boundingSphere = m.boundingSphere.clone(); g.boundingBox = box; m.castShadow = true; m.userData.only = true; m.name = 'shadow'; const all = ix.length; m.onBeforeRender = () => g.setDrawRange(0, 0); m.onAfterRender = () => g.setDrawRange(0, all); root.add(m); m.bind(sk, new T.Matrix4()); return m;
}
const lows = new Map();
/* a whole body. Parts smaller than a hand (bit) throw no shadow, for no one can see it. Returns the tag whose "far" says which list is drawn */
export function simplerBody(root, { small = 0.055, mid = 0.018, bit = 0.1, from = [root] } = {}) {
  const tag = { far: false }, stiff = []; root.updateWorldMatrix(true, true); for (const q of from) q.traverse(o => { const g = o.geometry; if (!o.isMesh || !g || !g.attributes.position || g.attributes.position.isInterleavedBufferAttribute) return; if (!g.boundingSphere) g.computeBoundingSphere();
    const own = Object.hasOwn(o, 'onBeforeShadow'), plain = o.castShadow && !own && !o.isSkinnedMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.material.alphaTest && (g.drawRange.count === Infinity || lows.has(g.uuid)); if (plain && bit && g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() < bit) { o.castShadow = false; o.userData.threw = true; } else if (plain) stiff.push(o); });
  if (stiff.length > 1) oneShadow(root, stiff, small); for (const q of from) q.traverse(o => { if (o.isMesh && !o.userData.only) simpler(o, o.castShadow ? small : 0, mid, tag); }); return tag;
}
/* a body that stands so far off that it need not move: all parts of one material in one mesh. swap(true) shows it in place of the real one */
export function stillBody(root, mid = 0.02) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), kids = root.children.slice(), N = new T.Matrix3(), M4 = new T.Matrix4(), v = new T.Vector3(), out = [];
  root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || !o.geometry.attributes.normal) return; for (let p = o; p && p !== root; p = p.parent) if (!p.visible) return; const l = by.get(o.material) || by.set(o.material, []).get(o.material); l.push(o); });
  for (const [mat, list] of by) { const names = Object.keys(list[0].geometry.attributes).filter(n => list.every(o => { const a = o.geometry.attributes[n]; return a && !a.isInterleavedBufferAttribute && a.itemSize === list[0].geometry.attributes[n].itemSize; })), A = names.map(() => []), ix = []; let n0 = 0;
    for (const o of list) { const g = o.geometry, P = g.attributes.position, u = roots.get(g.uuid), low = coarse(g, mid / (o.matrixWorld.getMaxScaleOnAxis() || 1), true, 0, u ? u.n : (g.index || P).count), at = new Map(); M4.multiplyMatrices(inv, o.matrixWorld); N.getNormalMatrix(M4);
      for (const i of low) { let k = at.get(i); if (k === undefined) { k = n0++; at.set(i, k); names.forEach((n, j) => { const a = g.attributes[n]; if (n === 'position' || n === 'normal') { v.fromBufferAttribute(a, i); n === 'normal' ? v.applyMatrix3(N).normalize() : v.applyMatrix4(M4); A[j].push(v.x, v.y, v.z); } else for (let c = 0; c < a.itemSize; c++) A[j].push(a.getComponent(i, c)); }); } ix.push(k); } }
    const g = new T.BufferGeometry(); names.forEach((n, j) => g.setAttribute(n, new T.Float32BufferAttribute(A[j], list[0].geometry.attributes[n].itemSize))); g.setIndex(ix); const m = new T.Mesh(g, mat); m.renderOrder = list[0].renderOrder; m.receiveShadow = list[0].receiveShadow; m.visible = false; m.name = 'far'; root.add(m); out.push(m); }
  let now = false; const was = kids.map(() => true); return far => { if (far === now) return; now = far; kids.forEach((k, i) => { if (far) { was[i] = k.visible; k.visible = false; } else k.visible = was[i]; }); for (const m of out) m.visible = far; };
}
