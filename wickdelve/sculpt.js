/* The shape kit: cloth, skin, hair, wood and iron made in code. Everything is a bendable sheet of points ("patch");
   a sheet that closes on itself is a limb, a robe or a rope. Colour is painted on the points and fine grain comes from small painted pictures. */
import * as T from './three.module.min.js';
import { soon } from './soon.js';

const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export const n3 = (x, y, z = 0) => { const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), s = t => t * t * (3 - 2 * t), u = s(x - a), v = s(y - b), w = s(z - c), L = (p, q, t) => p + (q - p) * t; if (w === 0) return L(L(h3(a, b, c), h3(a + 1, b, c), u), L(h3(a, b + 1, c), h3(a + 1, b + 1, c), u), v); return L(L(L(h3(a, b, c), h3(a + 1, b, c), u), L(h3(a, b + 1, c), h3(a + 1, b + 1, c), u), v), L(L(h3(a, b, c + 1), h3(a + 1, b, c + 1), u), L(h3(a, b + 1, c + 1), h3(a + 1, b + 1, c + 1), u), v), w); };
export const fbm = (x, y, z = 0) => n3(x, y, z) * 0.55 + n3(x * 2.1, y * 2.1, z * 2.1) * 0.3 + n3(x * 4.3, y * 4.3, z * 4.3) * 0.15;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const G = (x, s) => Math.exp(-(x * x) / (s * s));
const cols = new Map();
export const hex = h => { if (Array.isArray(h)) return h; let c = cols.get(h); if (!c) { const k = new T.Color(h); cols.set(h, c = [k.r, k.g, k.b]); } return c; };
export const blend = (a, b, t) => { a = hex(a); b = hex(b); t = clamp(t); return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; };
export const dim = (a, k) => { a = hex(a); return [a[0] * k, a[1] * k, a[2] * k]; };
/* a smooth path through a list of numbers rows, read at t from 0 to 1 */
export const path = (P, t) => { const n = P.length - 1, x = clamp(t) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)]; return b.map((q, k) => 0.5 * (2 * q + (c[k] - a[k]) * f + (2 * a[k] - 5 * q + 4 * c[k] - d[k]) * f * f + (3 * q - a[k] - 3 * c[k] + d[k]) * f * f * f)); };

/* a sheet: at(u, v) gives the place, paint(u, v, place) the colour */
export function patch(nu, nv, at, paint, o = {}) {
  const pos = [], col = [], uv = [], idx = [], w = nu + 1, s = o.uv || [1, 1]; let base = paint;
  if (typeof paint !== 'function') { const c = hex(paint ?? 0xffffff); base = () => c; }
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = at(o.wrap && i === nu ? 0 : u, v); pos.push(...p); col.push(...hex(base(u, v, p))); uv.push(u * s[0], v * s[1]); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = a + w; if (o.flip) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  g.userData = { grid: [nu, nv], w: o.w || 1 };
  if (o.wrap) { const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * w, b = a + nu, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } }
  return g;
}
/* a limb, robe, rope or lock of hair: P rows are [x, y, z, half width, half depth]; side is the way its width points */
export function tube(P, nu, nv, o = {}) {
  P = P.map(p => p.length > 4 ? p : [p[0], p[1], p[2], p[3], p[3]]); const side = new T.Vector3(...(o.side || [1, 0, 0])), pow = 2 / (o.pow || 2), rows = [], A = new T.Vector3();
  let len = 0; for (let k = 1; k < P.length; k++) len += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1], P[k][2] - P[k - 1][2]);
  for (let j = 0; j <= nv; j++) { const v = j / nv, p = path(P, v), q = path(P, Math.min(1, v + 0.01)), r = path(P, Math.max(0, v - 0.01)); A.set(q[0] - r[0], q[1] - r[1], q[2] - r[2]).normalize(); const U = side.clone().addScaledVector(A, -side.dot(A)).normalize(), V = new T.Vector3().crossVectors(U, A); rows.push([p, U, V]); }
  const at = (u, v) => { const [p, U, V] = rows[Math.round(v * nv)], a = u * Math.PI * 2 + (o.turn || 0), c = Math.cos(a), s = Math.sin(a), k = 1 + (o.bump ? o.bump(a, v, p) : 0), x = Math.sign(c) * Math.abs(c) ** pow * Math.max(0, p[3]) * k, y = Math.sign(s) * Math.abs(s) ** pow * Math.max(0, p[4]) * k; return [p[0] + U.x * x + V.x * y, p[1] + U.y * x + V.y * y, p[2] + U.z * x + V.z * y]; };
  const r0 = Math.max(...P.map(p => (p[3] + p[4]) / 2)), sc = o.grain || 6, pc = o.col ?? 0xffffff;
  return patch(nu, nv, at, typeof pc === 'function' ? (u, v, p) => pc(u * Math.PI * 2 + (o.turn || 0), v, p) : pc, { wrap: true, flip: !!o.flip, uv: [Math.max(1, Math.round(6.283 * r0 * sc)), len * sc] });
}
/* lays every sheet of a model out on one square picture, so the model's own painting can be read back at full sharpness.
   The same list always gives the same layout, which is how the painting tool and the game agree. Painted-in-code pieces share one white corner. */
export function atlas(list, size) {
  const it = list.map((g, k) => { const [nu, nv] = g.userData.grid, p = g.attributes.position, w = nu + 1; let a = 0, b = 0; const d = (i, j) => Math.hypot(p.getX(i) - p.getX(j), p.getY(i) - p.getY(j), p.getZ(i) - p.getZ(j)); for (let j = 0; j <= nv; j++) { let s = 0; for (let i = 0; i < nu; i++) s += d(j * w + i, j * w + i + 1); a = Math.max(a, s); } for (let i = 0; i < nu; i += Math.max(1, nu >> 3)) { let s = 0; for (let j = 0; j < nv; j++) s += d(j * w + i, (j + 1) * w + i); b = Math.max(b, s); } return { g, k, a: a * g.userData.w, b: b * g.userData.w }; });
  for (let q = 6000; q > 50; q *= 0.97) {
    for (const o of it) { o.w = Math.min(size, Math.ceil(o.a * q) + 6); o.h = Math.ceil(o.b * q) + 6; } const by = [...it].sort((m, n) => n.h - m.h || m.k - n.k); let x = 12, y = 0, row = 0, ok = true;
    for (const o of by) { if (x + o.w > size) { y += row; x = 0; row = 0; } if (y + o.h > size) { ok = false; break; } o.x = x; o.y = y; x += o.w; row = Math.max(row, o.h); }
    if (ok) break; }
  for (const o of it) { const [nu, nv] = o.g.userData.grid, u = o.g.attributes.uv, w = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) u.setXY(j * w + i, (o.x + 3 + i / nu * (o.w - 6)) / size, (o.y + 3 + j / nv * (o.h - 6)) / size); o.g.userData.rect = [o.x, o.y, o.w, o.h]; }
}
export const plain = (g, size) => { const u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, 5 / size, 5 / size); };
export const picture = data => { const t = new T.Texture(), i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; }; i.src = data; t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

/* a turned shape such as a pot or bottle: rows are [radius, height] */
export const turned = (P, nu = 18, nv = 24, col, bump) => tube(P.map(p => [0, p[1], 0, p[0]]), nu, nv, { col, bump });
/* a box with worn, uneven edges; long side can be sawn wood */
export const block = (w, h, d, col, rough = 0.02, seed = 1) => { const g = new T.BoxGeometry(w, h, d, 3, 3, 3), p = g.attributes.position, c = []; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), e = (Math.abs(x) > w * 0.49) + (Math.abs(y) > h * 0.49) + (Math.abs(z) > d * 0.49), q = 1 - (e > 1 ? rough : 0) - n3(x * 9 + seed, y * 9, z * 9) * rough; p.setXYZ(k, x * q, y * q, z * q); c.push(...dim(typeof col === 'function' ? col(x, y, z) : col ?? 0xffffff, e > 1 ? 1.25 : 0.8 + n3(x * 7 + seed, y * 7, z * 7) * 0.4)); } g.computeVertexNormals(); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; };

/* a shape's shadow does not need every fold: each sheet also gets a coarse skin (every third row and column), kept behind the fine one in the same list,
   and only the coarse part is drawn when the lamp's shadow is taken */
export function lean(list, k = 3) { const out = []; let o = 0; for (const g of list) { const q = g.userData.grid, n = g.attributes.position.count; if (q && g.index && (q[0] + 1) * (q[1] + 1) === n) { const [nu, nv] = q, w = nu + 1, cut = (m, s) => { const r = []; for (let i = 0; i < m; i += s) r.push(i); r.push(m); return r; }, I = cut(nu, nu < 9 ? 2 : k), J = cut(nv, nv < 6 ? 2 : nv > 60 ? 5 : k); for (let b = 0; b < J.length - 1; b++) for (let a = 0; a < I.length - 1; a++) { const p = o + J[b] * w, r = o + J[b + 1] * w; out.push(p + I[a], r + I[a], p + I[a + 1], p + I[a + 1], r + I[a], r + I[a + 1]); } } else if (g.index) for (let i = 0; i < g.index.count; i++) out.push(o + g.index.getX(i)); else for (let i = 0; i < n; i++) out.push(o + i); o += n; } return out; }
export function thrift(m, rough) { const g = m.geometry, a = g.index.array, n = a.length, I = new a.constructor(n + rough.length); I.set(a); I.set(rough, n); g.setIndex(new T.BufferAttribute(I, 1)); g.setDrawRange(0, n); m.onBeforeShadow = () => g.setDrawRange(n, rough.length); m.onAfterShadow = () => g.setDrawRange(0, n); return m; }

/* gathers many shapes and joins those of one stuff into one mesh, so a whole figure costs a handful of draws */
const E = new T.Euler(), Q = new T.Quaternion(), S = new T.Vector3(), V3 = new T.Vector3();
export class Pile {
  constructor() { this.bins = new Map(); }
  add(stuff, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { const m = new T.Matrix4().compose(V3.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), Array.isArray(s) ? S.set(...s) : S.setScalar(s)); geo.applyMatrix4(m); if (!this.bins.has(stuff)) this.bins.set(stuff, []); this.bins.get(stuff).push(geo); return this; }
  /* takes in another pile, moved by a matrix */
  take(from, m) { for (const [stuff, list] of from.bins) { if (!this.bins.has(stuff)) this.bins.set(stuff, []); for (const g of list) { g.applyMatrix4(m); this.bins.get(stuff).push(g); } } return this; }
  one(list) { let n = 0, q = 0; for (const g of list) { n += g.attributes.position.count; q += g.index ? g.index.count : g.attributes.position.count; }
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3).fill(1), U = new Float32Array(n * 2), I = n > 65535 ? new Uint32Array(q) : new Uint16Array(q); let o = 0, i = 0;
      for (const g of list) { const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.attributes.color) C.set(g.attributes.color.array, o * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2); if (g.index) for (let k = 0; k < g.index.count; k++) I[i++] = g.index.getX(k) + o; else for (let k = 0; k < c; k++) I[i++] = k + o; o += c; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setIndex(new T.BufferAttribute(I, 1)); return g; }
  build(mats, up = new T.Group(), shadow = true) {
    for (const [stuff, list] of this.bins) { const rough = shadow ? lean(list) : null, g = this.one(list), m = new T.Mesh(g, mats[stuff]); if (rough) thrift(m, rough); m.castShadow = shadow && !mats[stuff].transparent && !mats[stuff].isMeshBasicMaterial; m.receiveShadow = true; up.add(m); }
    return up; }
}

/* fine grain: small grey pictures that repeat without a join, used for light and for bumps */
let grain = null;
function grains() {
  if (grain) return grain; const make = (s, f) => { const c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'), d = g.createImageData(s, s); g.fillStyle = '#999'; g.fillRect(0, 0, s, s); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; soon(function* () { for (let y = 0; y < s; y++, y % 24 || (yield)) for (let x = 0; x < s; x++) { const v = clamp(f(x / s, y / s)) * 255, k = (y * s + x) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = v; d.data[k + 3] = 255; } g.putImageData(d, 0, 0); t.needsUpdate = true; }); return t; };
  /* noise that meets itself at the edges */
  const lat = (i, j, n, s) => h3(((i % n) + n) % n + s * 17.3, ((j % n) + n) % n + s * 5.1, s), tn = (x, y, n, s = 1) => { const a = Math.floor(x * n), b = Math.floor(y * n), u = step(0, 1, x * n - a), v = step(0, 1, y * n - b); return mix(mix(lat(a, b, n, s), lat(a + 1, b, n, s), u), mix(lat(a, b + 1, n, s), lat(a + 1, b + 1, n, s), u), v); }, tf = (x, y, n, s) => tn(x, y, n, s) * 0.55 + tn(x, y, n * 2, s + 1) * 0.3 + tn(x, y, n * 4, s + 2) * 0.15;
  const cell = (x, y, n, s) => { let a = 9, b = 9; const X = x * n, Y = y * n, i = Math.floor(X), j = Math.floor(Y); for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const d = Math.hypot(i + p + lat(i + p, j + q, n, s) - X, j + q + lat(i + p, j + q, n, s + 3) - Y); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; };
  grain = {
    cloth: make(256, (x, y) => { const X = Math.sin(x * 6.283 * 42), Y = Math.sin(y * 6.283 * 42); return 0.62 + (((Math.floor(x * 42) + Math.floor(y * 42)) % 2) ? X * X : Y * Y) * 0.2 + (tf(x, y, 6, 3) - 0.5) * 0.5; }),
    hide: make(256, (x, y) => 0.5 + step(0, 0.14, cell(x, y, 34, 2)) * 0.25 + (tf(x, y, 4, 8) - 0.5) * 0.7 - (tn(x, y, 60, 5) > 0.93 ? 0.2 : 0)),
    skin: make(256, (x, y) => 0.72 + step(0, 0.25, cell(x, y, 40, 4)) * 0.14 + (tf(x, y, 5, 12) - 0.5) * 0.3 - (tn(x, y, 80, 6) > 0.9 ? 0.12 : 0)),
    wood: make(256, (x, y) => { const w = x + (tn(x, y, 3, 9) - 0.5) * 0.09; return 0.55 + Math.sin(w * 6.283 * 11 + tn(x, y, 2, 4) * 5) * 0.12 + (tn(x, y * 0.125, 64, 3) - 0.5) * 0.35 + (tf(x, y, 8, 7) - 0.5) * 0.3; }),
    rock: make(256, (x, y) => 0.5 + (tf(x, y, 7, 21) - 0.5) * 0.7 + (tn(x, y, 48, 5) - 0.5) * 0.25 - step(0.05, 0.0, cell(x, y, 5, 9)) * 0.22),
    iron: make(256, (x, y) => 0.55 + step(0.02, 0.5, cell(x, y, 9, 6)) * 0.25 + (tf(x, y, 8, 5) - 0.5) * 0.5 - (tn(x, y, 50, 2) > 0.92 ? 0.25 : 0)),
    hair: make(256, (x, y) => 0.45 + (tn(x, y * 0.25, 64, 2) - 0.3) * 0.75 + (tn(x, y, 8, 6) - 0.5) * 0.2) };
  return grain;
}
export function stuffs() {
  const g = grains(), m = (map, rough, bump, o = {}) => new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: bump, roughness: rough, vertexColors: true, ...o });
  return { cloth: m(g.cloth, 0.96, 1.4, { side: T.DoubleSide }), hide: m(g.hide, 0.7, 1.5, { side: T.DoubleSide }), skin: m(g.skin, 0.6, 1.1, { side: T.DoubleSide }), wood: m(g.wood, 0.85, 3), iron: m(g.iron, 0.44, 1.1, { metalness: 0.62 }), hair: m(g.hair, 0.6, 3, { side: T.DoubleSide }), stone: m(g.rock, 0.95, 3.5, { side: T.DoubleSide }), snow: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: T.DoubleSide }), glow: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), glass: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.72 }), wet: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.12 }) };
}
