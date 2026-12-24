/* The two fighters on their joints: puts Wren's and Sorrel's own bodies on the skeleton every move already drives,
   lets the scarf tail and the braid swing, dyes the scarf for each outfit, and fits found armour over them piece by piece. */
import * as T from './three.module.min.js';
import * as W from './wren.js';
import * as S from './sorrel.js';
import { SKIN as WS } from './wren-skin.js';
import { SKIN as SS } from './sorrel-skin.js';
import { TAILS } from './tails.js';
import { patch, tube, Pile, picture, n3, fbm, G, mix, step, path, blend, clamp } from './sculpt.js';

const MODELS = [W, S], SKINS = [WS, SS], SIZE = 1.07;

/* cloth keeps its own colour until an outfit dyes it: only the scarf's hue (teal, red) is dyed, never skin, leather or the gold flame */
function dyed(m, who, dye) {
  m.onBeforeCompile = s => { s.uniforms.uDye = dye.c; s.uniforms.uAmt = dye.a; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uDye; uniform float uAmt;').replace('#include <map_fragment>', `#include <map_fragment>
  { vec3 q = diffuseColor.rgb; float l = dot(q, vec3(.3, .59, .11)); float k = ${who ? 'smoothstep(2.4, 3.8, q.r / (q.g + .004))' : 'smoothstep(.12, .4, (max(q.g, q.b) - q.r) / (max(q.g, q.b) + .002))'}; diffuseColor.rgb = mix(q, uDye * (l * ${who ? '3.4' : '2.4'} + .004), uAmt * k); }`); };
  m.customProgramCacheKey = () => 'dye' + who; return m;
}
/* the faint light that keeps the night side readable must carry a piece's own colour, or parts painted in code would glow white */
function own(m) { const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = s => { was(s); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vColor;'); }; m.customProgramCacheKey = () => key + 'own'; return m; }

/* ---------- a strip of cloth: points joined by threads, pinned along its top edge under the scarf ---------- */
const CW = 7, CH = 15;
class Tail {
  constructor(tex, scene, pins, len, wide, body, who, dye) {
    this.n = CW * CH; this.p = new Float32Array(this.n * 3); this.q = new Float32Array(this.n * 3); this.links = []; this.pins = pins; this.body = body; this.t = 0; this.fresh = true; this.len = len;
    const rest = []; for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const v = j / (CH - 1); rest.push([(i / (CW - 1) - 0.5) * mix(wide[0], wide[1], v), -v * len]); }
    const id = (j, i) => j * CW + i, link = (a, b, k) => this.links.push([a, b, Math.hypot(rest[a][0] - rest[b][0], rest[a][1] - rest[b][1]), k]);
    for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { if (i + 1 < CW) link(id(j, i), id(j, i + 1), 1); if (j + 1 < CH) link(id(j, i), id(j + 1, i), 1); if (i + 1 < CW && j + 1 < CH) { link(id(j, i), id(j + 1, i + 1), 0.5); link(id(j, i + 1), id(j + 1, i), 0.5); } if (i + 2 < CW) link(id(j, i), id(j, i + 2), 0.29); if (j + 2 < CH) link(id(j, i), id(j + 2, i), 0.2); }
    for (let j = 1; j < CH; j++) for (const [a, b] of [[0, 3], [3, 6], [0, 6], [1, 5]]) { link(id(j, a), id(j, b), 0.28); this.links[this.links.length - 1][2] *= 0.86; }   /* a woven strip folds, but never shrinks to a string */
    /* drawn finer than it is reckoned: each square of threads becomes nine, smoothed, with soft folds */
    const F = 2, nu = (CW - 1) * F, nv = (CH - 1) * F; this.F = F; this.nu = nu; this.nv = nv; const g = this.geo = new T.PlaneGeometry(1, 1, nu, nv); g.attributes.position.setUsage(T.DynamicDrawUsage);
    this.mat = dyed(new T.MeshStandardMaterial({ map: tex, roughness: 0.92, side: T.DoubleSide, alphaTest: 0.5, color: 0xb8b8b8 }), who, dye);
    const m = this.mesh = new T.Mesh(g, this.mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); this.v = new T.Vector3(); this.inv = new T.Matrix4();
  }
  step(dt, chest, k) {
    const { p, q, v } = this, M = chest.matrixWorld, sub = 2, h = dt / sub; this.t += dt; this.inv.copy(M).invert(); this.k = k; const to = this.pins.map(a => a.clone().applyMatrix4(M));
    if (this.fresh || (this.last && this.last[3].distanceTo(to[3]) > 1.5)) { for (let i = 0; i < this.n; i++) { v.copy(this.pins[i % CW]); v.y -= (i / CW | 0) * this.len / (CH - 1); v.z -= (i / CW | 0) * 0.004; v.applyMatrix4(M).toArray(p, i * 3); v.toArray(q, i * 3); } this.fresh = false; this.last = to.map(a => a.clone()); }
    if (dt <= 0) { this.draw(); return; }
    const from = this.last, go = [0, 1, 2].map(c => (to[3].getComponent(c) - from[3].getComponent(c)) / sub), pace = Math.hypot(...go) / h, blow = Math.min(1, 5 / (pace || 1));
    for (let s = 1; s <= sub; s++) {
      for (let i = CW; i < this.n; i++) { const a = i * 3, row = (i / CW | 0) / (CH - 1), breeze = Math.sin(this.t * 1.7 + p[a] * 2.2 + p[a + 1] * 3) * 0.6 + Math.sin(this.t * 4.1 + p[a + 2] * 3.4 + i * 0.05) * 0.35;
        for (let c = 0; c < 3; c++) { const vel = clamp((p[a + c] - q[a + c]) * 0.975, -0.07, 0.07); q[a + c] = p[a + c]; p[a + c] += vel + (c === 1 ? -17 : breeze * (1 + Math.min(pace, 6) * 0.5) - go[c] / h * blow * 3 * row) * h * h; } }
      for (let i = 0; i < CW; i++) { v.lerpVectors(from[i], to[i], s / sub); v.toArray(p, i * 3); v.toArray(q, i * 3); }
      for (let it = 0; it < 6; it++) { for (const [a, b, l0, w0] of this.links) { const x = a * 3, y = b * 3, dx = p[y] - p[x], dy = p[y + 1] - p[x + 1], dz = p[y + 2] - p[x + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, len = l0 * k; if (w0 < 0.3 && d > len) continue; const wa = a < CW ? 0 : 1, wb = b < CW ? 0 : 1, w = wa + wb; if (!w) continue; const f = (d - len) / d * w0 / w; p[x] += dx * f * wa; p[x + 1] += dy * f * wa; p[x + 2] += dz * f * wa; p[y] -= dx * f * wb; p[y + 1] -= dy * f * wb; p[y + 2] -= dz * f * wb; } if (it % 3 === 0) for (let i = CW; i < this.n; i++) keepOut(p, i * 3, M, this.inv, v, this.body, 0.012); }
      let top = -9; for (let i = 0; i < CW; i++) top = Math.max(top, p[i * 3 + 1]);
      for (let i = CW; i < this.n; i++) { const a = i * 3, r = i / CW | 0, lim = top + 0.02 - r * 0.02; if (p[a + 1] > lim) { p[a + 1] = lim; q[a + 1] = Math.min(q[a + 1], lim); } }
    }
    to.forEach((a, i) => from[i].copy(a)); this.draw();
  }
  draw() {
    const { p, F, nu, nv } = this, a = this.geo.attributes.position, o = a.array, w = nu + 1, t = this.tmp || (this.tmp = new Float32Array(CH * w * 3)), C = this.cr || (this.cr = Array.from({ length: F }, (_, i) => { const f = i / F; return [(-f + 2 * f * f - f ** 3) / 2, (2 - 5 * f * f + 3 * f ** 3) / 2, (f + 4 * f * f - 3 * f ** 3) / 2, (f ** 3 - f * f) / 2]; }));
    const bend = (src, dst, s0, d0, n, ss, ds, last) => { for (let i = 0; i <= last; i++) { const x = i / F | 0, c = C[i % F], q0 = s0 + Math.max(0, x - 1) * ss, q1 = s0 + x * ss, q2 = s0 + Math.min(n - 1, x + 1) * ss, q3 = s0 + Math.min(n - 1, x + 2) * ss, d = d0 + i * ds; for (let k = 0; k < 3; k++) dst[d + k] = src[q0 + k] * c[0] + src[q1 + k] * c[1] + src[q2 + k] * c[2] + src[q3 + k] * c[3]; } };
    for (let j = 0; j < CH; j++) bend(p, t, j * CW * 3, j * w * 3, CW, 3, 3, nu); for (let i = 0; i < w; i++) bend(t, o, i * 3, i * 3, CH, w * 3, w * 3, nv);
    a.needsUpdate = true; this.geo.computeVertexNormals();
  }
}
/* keeps a hanging point outside the trunk, hips and thighs */
function keepOut(p, a, M, inv, v, body, r) {
  v.fromArray(p, a).applyMatrix4(inv); const b = body(v.y), rx = b[0] + r, rz = b[1] + r, z = v.z - b[2], e = (v.x / rx) ** 2 + (z / rz) ** 2;
  if (e < 1) { if (z < 0.04) v.z = b[2] - rz * Math.sqrt(Math.max(0, 1 - (v.x / rx) ** 2)); else { const s = 1 / Math.sqrt(e || 1); v.x *= s; v.z = b[2] + z * s; } v.applyMatrix4(M).toArray(p, a); }
  if (p[a + 1] < 0.03) p[a + 1] = 0.03;
}

/* ---------- Sorrel's braid: three copper strands woven, a leather band and a loose end, hung on a chain of nine links ---------- */
class Braid {
  constructor(scene, body) {
    const U = S.U, L = 350 * U, N = 9; this.N = N; this.seg = L / (N - 1); this.body = body; this.at = new T.Vector3(...S.BRAID).sub(new T.Vector3(...S.PIVOT.head));
    const hair = k => (a, v) => { const f = Math.cos(a * 7 + n3(v * 30, k * 5) * 2.4) * 0.5 + 0.5, s = n3(a * 1.2, v * 40, k); return blend(blend(0x3a0f06, 0x9a3a16, f * 0.75 + s * 0.3), 0xc8622c, clamp(f * s * 1.5 - 0.35)); }, list = [], end = 0.67;
    for (let k = 0; k < 3; k++) { const P = Array.from({ length: 46 }, (_, i) => { const t = i / 45, f = t * 6.28319 * 2.7 + k * 2.0944, w = mix(21, 13, t) * (0.55 + 0.45 * step(0, 0.1, t)), r = mix(15.5, 9.5, t); return [Math.sin(f) * w * 0.86 * U, -t * end * L, Math.sin(f * 2) * w * 0.42 * U, r * U, r * 0.86 * U]; }); list.push(tube(P, 14, 130, { col: hair(k), side: [1, 0, 0], bump: (a, v) => 0.07 * Math.cos(a * 7 + n3(v * 30, k * 5) * 2.4) })); }
    list.push(tube([[0, -end * L + 0.012, 0, 0.016], [0, -end * L + 0.006, 0, 0.0195], [0, -end * L - 0.018, 0, 0.0195], [0, -end * L - 0.024, 0, 0.016]], 18, 14, { col: (a, v) => blend(0x24140c, 0x6e4a2c, 0.4 + 0.5 * Math.cos(v * 38)), bump: (a, v) => 0.06 * Math.cos(v * 38) }));
    for (let i = 0; i < 26; i++) { const h = c => n3(i * 3.7, c * 2.3), a = i * 2.4, r = 0.012 * Math.sqrt(i / 26), l = L * (1 - end) * (0.75 + 0.35 * h(1)), x = Math.cos(a) * r, z = Math.sin(a) * r, o = 1 + 1.3 * h(2); list.push(tube([[x * 0.8, -end * L - 0.015, z * 0.8, 0.005], [x * 1.9 * o, -end * L - l * 0.4, z * 1.7 * o, 0.0062], [x * 1.7 * o, -end * L - l * 0.75, z * 1.6 * o, 0.0042], [x * 1.2, -end * L - l, z, 0.0006]], 5, 12, { col: (q, v) => blend(blend(0x4c150a, 0xb04a1e, h(3)), 0xd07438, v * 0.4 * h(4)) })); }
    const g = new Pile().one(list), pos = g.attributes.position, si = [], sw = []; for (let k = 0; k < pos.count; k++) { const t = clamp(-pos.getY(k) / this.seg, 0, N - 1.001), i = Math.floor(t), f = t - i; si.push(i, i + 1, 0, 0); sw.push(1 - f, f, 0, 0); } g.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4));
    this.bones = Array.from({ length: N }, (_, i) => { const b = new T.Bone(); b.position.set(0, -i * this.seg, 0); scene.add(b); b.updateMatrixWorld(true); return b; });
    this.mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }); const m = this.mesh = new T.SkinnedMesh(g, this.mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); m.bind(new T.Skeleton(this.bones), new T.Matrix4());
    this.p = new Float32Array(N * 3); this.q = new Float32Array(N * 3); this.v = new T.Vector3(); this.inv = new T.Matrix4(); this.fresh = true; this.X = new T.Vector3(); this.Y = new T.Vector3(); this.Z = new T.Vector3(); this.M = new T.Matrix4();
  }
  step(dt, head, chest, k) {
    const { p, q, v, N } = this, M = chest.matrixWorld, l = this.seg * k; this.inv.copy(M).invert(); const root = this.at.clone().applyMatrix4(head.matrixWorld), back = new T.Vector3(0, -0.35, -0.94).transformDirection(head.matrixWorld);
    if (this.fresh || (this.last && this.last.distanceTo(root) > 1.5)) { for (let i = 0; i < N; i++) { v.copy(root); v.y -= i * l; v.toArray(p, i * 3); v.toArray(q, i * 3); } this.fresh = false; this.last = root.clone(); }
    const sub = 2, h = dt / sub, go = root.clone().sub(this.last).divideScalar(sub); if (dt > 0) for (let s = 1; s <= sub; s++) {
      for (let i = 1; i < N; i++) for (let c = 0; c < 3; c++) { const a = i * 3 + c, g = go.getComponent(c), vel = clamp(g + (p[a] - q[a] - g) * 0.95, -0.08, 0.08); q[a] = p[a]; p[a] += vel + (c === 1 ? -20 : -g / h * 1.5 * i / N) * h * h; }   /* it is heavy: it moves with her, and only trails a little */
      v.lerpVectors(this.last, root, s / sub).toArray(p, 0); v.toArray(q, 0); v.addScaledVector(back, l); for (let c = 0; c < 3; c++) p[3 + c] = mix(p[3 + c], v.getComponent(c), 0.5);
      for (let it = 0; it < 10; it++) { for (let i = 0; i < N - 1; i++) { const a = i * 3, b = a + 3, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d = Math.hypot(dx, dy, dz) || 1e-6, f = (d - l) / d, wa = i ? 0.5 : 0, wb = i ? 0.5 : 1; p[a] += dx * f * wa; p[a + 1] += dy * f * wa; p[a + 2] += dz * f * wa; p[b] -= dx * f * wb; p[b + 1] -= dy * f * wb; p[b + 2] -= dz * f * wb; }
        if (it % 3 === 0) for (let i = 1; i < N; i++) { const top = p[1] - (0.3 + 0.35 * i / N) * i * l + 0.01, b = i * 3 + 1; if (p[b] > top) { p[b] = mix(p[b], top, 0.6); q[b] = Math.max(q[b], p[b]); } keepOut(p, i * 3, M, this.inv, v, this.body, 0.03 - 0.012 * i / N); } }
    }
    this.last.copy(root);
    for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1) * 3, b = Math.min(N - 1, i + 1) * 3; this.Y.set(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]).normalize(); this.X.setFromMatrixColumn(M, 0).normalize(); this.X.addScaledVector(this.Y, -this.X.dot(this.Y)).normalize(); this.Z.crossVectors(this.X, this.Y); this.M.makeBasis(this.X, this.Y, this.Z); const o = this.bones[i]; o.quaternion.setFromRotationMatrix(this.M); o.position.fromArray(p, i * 3); o.scale.setScalar(k); o.updateMatrixWorld(true); }
  }
}

/* ---------- found armour, fitted over each body: coat, grips, boots, cap. Leather first, then steel, gilt steel, and black iron with embers in it ---------- */
const KIT = [{ c: 0x3d2717, r: 0.8, m: 0, t: 0x5e4a30, e: 0 }, { c: 0x565c63, r: 0.5, m: 0.4, t: 0x3a281a, e: 0 }, { c: 0x5f666e, r: 0.44, m: 0.45, t: 0x8c6424, e: 0 }, { c: 0x1d1d22, r: 0.46, m: 0.45, t: 0x35211d, e: 0xff3a0a }];
function kit(M, joints) {
  const U = M.U, at = (x, y, z) => [x * U, (M.GROUND - y) * U, (M.MID - z) * U], mats = {}, on = {}, g = {}, pile = {};
  for (const s of ['coat', 'grips', 'boots', 'cap']) { mats[s] = { p: new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }), t: new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }) }; on[s] = []; }
  const wear = (x, y, z, e) => { const a = fbm(x * 26, y * 26, z * 26), b = n3(x * 110, y * 110, z * 110); return (0.5 + 0.55 * a) * (0.82 + 0.3 * b) * (e || 1); };
  /* a plate bent from a sheet: rim is how thick its raised edge is */
  const plate = (slot, joint, stuff, nu, nv, f, tier = 0, edge) => { const paint = (u, v, p) => { const k = wear(...p, edge ? edge(u, v) : 1); return [k, k, k]; }, geo = patch(Math.max(6, Math.round(nu * 0.72)), nv > 6 ? Math.max(6, Math.round(nv * 0.72)) : nv, f, paint), q = M.piv(joint); geo.translate(-q[0], -q[1], -q[2]); const key = [slot, joint, stuff, tier].join(); (pile[key] || (pile[key] = [])).push(geo); };
  const slice = y => { const C = M.TRUNK; let k = 0; while (k < C.length - 2 && C[k + 1][0] < y) k++; const a = C[k], b = C[k + 1], f = clamp((y - a[0]) / (b[0] - a[0])); return [1, 2, 3].map(c => mix(a[c], b[c], f)); };
  const round = (t, y, out) => { const [f, b, w] = slice(y), s = Math.sin(t), c = Math.cos(t); return at(Math.sign(s) * Math.abs(s) ** 0.87 * (w + out), y, (f + b) / 2 - Math.sign(c) * Math.abs(c) ** 0.87 * ((b - f) / 2 + out)); };
  const wide = y => y < 440 ? mix(0.62, 1.1, step(top + 26, 440, y) ** 1.5) : mix(1.12, 1.6, step(440, 475, y)), girl = M.TAIL === S.TAIL, top = girl ? 306 : 322, low = girl ? 520 : 536;
  for (const back of [0, 1]) {
    const E = (u, v) => Math.min(Math.min(u, 1 - u) * 3.4, v * 1.6, 1 - v), rim = (u, v) => step(0.075, 0.05, E(u, v));
    plate('coat', 'chest', 'p', 72, 46, (u, v) => { const a = u * 2 - 1, y = mix(top - (back ? 14 : 0), low + 14 * (1 - a * a), v), e = rim(u, v), o = 13 + (back ? 0 : 5 * G(a, 0.07) * step(0.05, 0.3, v) + 9 * G(Math.abs(a) - 0.4, 0.3) * G(v - 0.4, 0.2) - 4 * G(v - 0.62, 0.05) * step(0.95, 0.7, Math.abs(a))) - 2 * G(v - 0.72, 0.012) - 2 * G(v - 0.86, 0.012); return round(a * wide(y) + back * Math.PI, y, o - 3 * e); }, 0, (u, v) => { const a = Math.abs(u * 2 - 1), c = 0.32 + 0.16 * Math.cos(a * 4.5), d = v - c, l = G(d, 0.008) + G(d - 0.05, 0.008) + 0.8 * G(Math.hypot(a, (v - 0.3) * 1.2) - 0.12, 0.012); return (1 - 0.6 * G(v - 0.72, 0.012) - 0.6 * G(v - 0.86, 0.012) - 0.35 * step(0.14, 0.05, E(u, v)) - 0.45 * Math.min(1, l) * step(0.95, 0.85, a)) * (0.75 + 0.35 * G(a - 0.35, 0.3) * G(v - 0.4, 0.25)); });
    /* its raised border */
    const loop = (q, side) => { const s = q * 4 % 4; return s < 1 ? [mix(0.02, 0.98, s), 0.03] : s < 2 ? [0.98, mix(0.03, 0.97, s - 1)] : s < 3 ? [mix(0.98, 0.02, s - 2), 0.97] : [0.02, mix(0.97, 0.03, s - 3)]; };
    plate('coat', 'chest', 't', 260, 5, (u, v) => { const [x, y0] = loop(u), a = (x - 0.5) * (1 + 0.012) * 2, h = (v - 0.5) * 9, y = mix(top - (back ? 14 : 0), low + 14 * (1 - a * a), y0), s = u * 4 % 4, vert = s >= 1 && s < 2 || s >= 3; return round((a + (vert ? h / 105 * (s < 2 ? 1 : -1) : 0)) * wide(y) + back * Math.PI, y + (vert ? 0 : h), 15 + 3.5 * Math.sin(v * Math.PI)); });
  }
  /* bands round the waist */
  for (const [y, l, o] of [[girl ? 530 : 546, 26, 9], [girl ? 552 : 568, 26, 12]]) { plate('coat', 'chest', 'p', 90, 8, (u, v) => round(u * 6.28319, y + l * v, o + 3 * v), 1, (u, v) => 0.6 + 0.4 * step(0, 0.35, v)); plate('coat', 'chest', 't', 90, 3, (u, v) => round(u * 6.28319, y + l + 5 * v - 3, o + 4.5 + 1.5 * Math.sin(v * 3.14)), 1); }
  /* shoulders. Wren already wears a great plate on his left; the new one answers it on his right */
  const k = girl ? 0.78 : 1, ap = M.PIVOT.arm, ax = ap[0] / U - 15 * k, ay = M.GROUND - ap[1] / U + 22 * k, az = M.MID - ap[2] / U - 10 * k;
  for (const s of girl ? [1, -1] : [-1]) {
    const dome = grow => (u, v) => { const t = mix(-1.62, 1.62, u), e = mix(1.95, 0.02, v), q = Math.abs(u * 2 - 1), ce = Math.cos(e), R = (1 + grow / 90) * k, drop = (16 * G(q - 0.8, 0.13) - 4) * step(0.5, 1, v) * k; return at(s * (ax + 84 * ce * (ce > 0 ? Math.cos(t) * R : 0.5 * k)), ay - 92 * Math.sin(e) * R + drop, az + 97 * (ce > 0 ? mix(1, Math.abs(ce), 0.75) : 1) * Math.sin(t) * (0.55 + 0.45 * Math.min(1, v * 1.6)) * R); };
    plate('coat', 'chest', 'p', 50, 36, (u, v) => dome(3 * G(v - 0.55, 0.03) - 1)(u, v), 0, (u, v) => 1 - 0.4 * G(v - 0.6, 0.03));
    plate('coat', 'chest', 't', 60, 5, (u, v) => dome(2 + 5 * Math.sin(v * 3.14))(u, mix(0.9, 1.0, v)), 0); plate('coat', 'chest', 't', 40, 5, (u, v) => dome(1 + 4 * Math.sin(v * 3.14))(mix(0.44, 0.56, v), mix(0.2, 0.9, u)), 1);
    const arm = s > 0 ? 'armL' : 'armR'; for (const [i, y] of [ay - 2, ay + 30 * k, ay + 60 * k].entries()) { const r = (61 - i * 2) * k, band = (grow, a, b) => (u, v) => { const t = mix(-1.45, 1.45, u), q = u * 2 - 1, w = mix(a, b, v); return at(s * (ax + 26 * k + (y - ay) * 0.13 + (r * 0.94 + w * 4 + grow) * Math.cos(t)), y + 38 * k * w + 6 * q * q, az + 15 * k + (r * 1.08 + w * 3 + grow) * Math.sin(t)); }; plate('coat', arm, 'p', 34, 7, band(0, 0, 1), i ? 1 : 0, (u, v) => 0.55 + 0.45 * step(0, 0.4, v)); if (i === 2 || i === 0) plate('coat', arm, 't', 34, 4, (u, v) => band(1 + 3 * Math.sin(v * 3.14), 0.84, 1.02)(u, v), i ? 2 : 1); }
    for (const [a, h, l] of [[0.5, 0.62, 44], [0.32, 0.55, 30], [0.68, 0.55, 30]]) plate('coat', 'chest', 'p', 10, 12, (u, v) => { const c = dome(0)(a, h), n = dome(10)(a, h).map((q, i) => q - c[i]), len = Math.hypot(...n) || 1, d = n.map(q => q / len), r = (1 - v) * 0.016 * k, t = u * 6.283; return [c[0] + d[0] * v * l * U * k, c[1] + d[1] * v * l * U * k + Math.cos(t) * r + v * v * 0.012, c[2] + d[2] * v * l * U * k + Math.sin(t) * r]; }, 3);
  }
  /* pieces that hug a limb: the farthest skin in every direction round an axis, level by level */
  const hug = (geos, x0, z0, y0, y1, n = 26) => { const A = 40, R = Array.from({ length: n }, () => new Float32Array(A)); for (const geo of geos) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = (y0 - p.getY(i)) / (y0 - y1) * (n - 1), j = Math.round(y); if (j < 0 || j >= n) continue; const dx = p.getX(i) - x0, dz = p.getZ(i) - z0, a = Math.round((Math.atan2(dx, dz) / 6.28319 + 1) * A) % A; R[j][a] = Math.max(R[j][a], Math.hypot(dx, dz)); } } const sm = (j, a) => { let s = 0, w = 0; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const q = R[clamp(j + y, 0, n - 1)][(a + x + A) % A]; if (q > 0) { s += q; w++; } } return w ? s / w : 0.05; }, B = R.map((_, j) => Array.from({ length: A }, (_, a) => sm(j, a))); return (t, v) => { const a = ((t / 6.28319 + 2) % 1) * A, i = Math.floor(a), f = a - i, y = clamp(v) * (n - 1), j = Math.min(n - 2, Math.floor(y)), h = y - j; return mix(mix(B[j][i % A], B[j][(i + 1) % A], f), mix(B[j + 1][i % A], B[j + 1][(i + 1) % A], f), h); }; };
  for (const [s, e] of [[1, 'L'], [-1, 'R']]) {
    /* greaves: a ridged plate down each shin over the boot */
    const q = M.piv('shin' + e), x0 = s * 0.005, z0 = 0, py = y => (M.GROUND - y) * U - q[1], Y0 = py(1176), Y1 = py(1346), H = hug([g['shin' + e] = joints['shin' + e].userData.geo], x0, z0, Y0, Y1), put = (t, v, o) => [x0 + Math.sin(t) * (H(t, v) + o * U) + q[0], mix(Y0, Y1, v) + q[1], z0 + Math.cos(t) * (H(t, v) + o * U) + q[2]];
    plate('boots', 'shin' + e, 'p', 34, 30, (u, v) => { const a = u * 2 - 1; return put(a * mix(1.35, 1.05, v) , v - 0.06 * (1 - a * a) * (1 - v) + 0.1 * (1 - a * a) * v, 9 + 6 * G(a, 0.1) - 3 * step(0.86, 0.96, Math.abs(a))); }, 0, (u, v) => 1 - 0.35 * step(0.12, 0.03, Math.min(u, 1 - u, v, 1 - v)));
    for (const v0 of [0, 1]) plate('boots', 'shin' + e, 't', 34, 4, (u, v) => { const a = u * 2 - 1, b = v0 ? 0.97 : 0.02; return put(a * mix(1.37, 1.07, b), b + (v - 0.5) * 0.06 - 0.06 * (1 - a * a) * (1 - b) + 0.1 * (1 - a * a) * b, 11 + 3 * Math.sin(v * 3.14)); }, 1);
    for (const h of [0.2, 0.5]) plate('boots', 'shin' + e, 't', 8, 8, (u, v) => { const c = put(0, h, 12), t = u * 6.283, r = (1 - v) * 0.012; return [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r + v * 0.012, c[2] + v * 0.045]; }, 3);
    /* grips: a ridge of overlapping scales down the outside of the bracer, and studs over the knuckles */
    const f = M.piv('fore' + e), f0 = (M.GROUND - f[1] / U), F0 = -30 * U, F1 = -148 * U, ff = joints['fore' + e].userData.geo, hx = M.HAND[0] * s - f[0], hz = M.HAND[2] - f[2], hy = M.HAND[1] - f[1];
    const lean = y => [hx * y / hy, hz * y / hy]; void f0;
    for (let i = 0; i < 4; i++) { const y0 = mix(F0, F1, i / 4), y1 = mix(F0, F1, (i + 1.35) / 4), F = hugLean(ff, lean, y0, y1), put2 = (t, v, o) => { const y = mix(y0, y1, v), l = lean(y), r = F(t, v) + o * U; return [l[0] + Math.sin(t) * r + f[0], y + f[1], l[1] + Math.cos(t) * r + f[2]]; };
      plate('grips', 'fore' + e, 'p', 22, 8, (u, v) => { const a = u * 2 - 1; return put2(s * 1.5708 + a * 1.05, v * (1 - 0.35 * a * a), 4 + 7 * v); }, i % 2 ? 1 : 0, (u, v) => 0.5 + 0.5 * step(0, 0.5, v)); plate('grips', 'fore' + e, 't', 22, 3, (u, v) => { const a = u * 2 - 1; return put2(s * 1.5708 + a * 1.05, (0.9 + 0.1 * v) * (1 - 0.35 * a * a), 11 + 2.5 * Math.sin(v * 3.14)); }, 2);
      if (i < 3) plate('grips', 'fore' + e, 't', 8, 8, (u, v) => { const c = put2(s * 1.5708, 0.7, 11), t = u * 6.283, r = (1 - v) * 0.011; return [c[0] + s * v * 0.05, c[1] + Math.cos(t) * r + v * 0.015, c[2] + Math.sin(t) * r]; }, 3); }
  }
  function hugLean(geo, lean, y0, y1) { const p = geo.attributes.position, A = 32, R = new Float32Array(A); for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > y0 + 0.01 || y < y1 - 0.01) continue; const l = lean(y), dx = p.getX(i) - l[0], dz = p.getZ(i) - l[1], a = Math.round((Math.atan2(dx, dz) / 6.28319 + 1) * A) % A; R[a] = Math.max(R[a], Math.hypot(dx, dz)); } return t => { const a = ((t / 6.28319 + 2) % 1) * A, i = Math.floor(a), f = a - i; return mix(R[i % A], R[(i + 1) % A], f); }; }
  { /* cap: a band round the brow, plain leather at first, a spiked iron crown at the end */
    const q = M.piv('head'), z0 = 0, base = (M.GROUND - (girl ? 141 : 137)) * U - q[1], H = hug([joints.head.userData.geo], 0, z0, base + 0.03, base - 0.03, 12), tilt = t => -0.012 + 0.02 * Math.cos(t), put = (t, y, o) => { const r = H(t, 0.5 - (y + tilt(t)) / 0.06) + o * U; return [Math.sin(t) * r + q[0], base + y + tilt(t) + q[1], z0 + Math.cos(t) * r + q[2]]; };
    plate('cap', 'head', 'p', 90, 8, (u, v) => { const t = u * 6.28319 - 3.14159, f = G(t, 0.32); return put(t, mix(0.012 + 0.016 * f, -0.012 - 0.008 * f, v), 3 + 2.5 * Math.sin(v * 3.14)); }, 0); for (const w of [0, 1]) plate('cap', 'head', 't', 90, 3, (u, v) => { const t = u * 6.28319 - 3.14159, f = G(t, 0.32); return put(t, (w ? -0.012 - 0.008 * f : 0.012 + 0.016 * f) + (v - 0.5) * 0.007, 5 + 2 * Math.sin(v * 3.14)); }, 1);
    plate('cap', 'head', 't', 14, 10, (u, v) => { const t = u * 6.283, c = put(0, 0.003, 5), r = Math.sin(v * 1.5708) * 0.013; return [c[0] + Math.cos(t) * r * 0.75, c[1] + Math.sin(t) * r * 1.2, c[2] + Math.cos(v * 1.5708) * 0.009]; }, 2);
    for (let i = -2; i <= 2; i++) plate('cap', 'head', 'p', 8, 8, (u, v) => { const c = put(i * 0.42, 0.012 + 0.012 * G(i * 0.42, 0.32), 4), t = u * 6.283, r = (1 - v) * 0.010, a = i * 0.42; return [c[0] + Math.sin(a) * v * 0.012 + Math.cos(t) * r, c[1] + v * (i ? 0.045 : 0.075), c[2] + Math.cos(a) * v * 0.012 + Math.sin(t) * r * 0.7]; }, 3);
  }
  for (const key of Object.keys(pile)) { const [slot, joint, stuff, tier] = key.split(','), o = new T.Mesh(new Pile().one(pile[key]), mats[slot][stuff]); o.castShadow = o.receiveShadow = true; o.visible = false; joints[joint].add(o); on[slot].push([o, +tier]); }
  let was = ''; const ember = [];
  return { wear(w, mine) { const key = Object.keys(on).map(s => w[s]).join(); if (key === was) return; was = key; ember.length = 0;
    for (const s of Object.keys(on)) { const t = Math.min(3, w[s] ?? -1), K = KIT[Math.max(0, t)]; for (const [o, need] of on[s]) o.visible = t >= need; const { p, t: b } = mats[s]; p.color.setHex(K.c).multiplyScalar(1.25); p.roughness = K.r; p.metalness = K.m; b.color.setHex(K.t).multiplyScalar(1.3); b.roughness = K.r * 0.95; b.metalness = t > 0 ? 0.5 : 0.1; b.emissive.setHex(K.e); b.emissiveIntensity = K.e ? 0.06 : 0; if (K.e) ember.push(b);
      for (const m of mine[s] || []) m.color.setHex([0xc8c8c8, 0xd8d8d8, 0xd8b880, 0x4a4a54][t < 0 ? 0 : t]); } }, glow(t) { for (const b of ember) b.emissiveIntensity = 0.05 + 0.035 * Math.sin(t * 2.3); } };
}

/* the boot bends at the ankle: the shin's own shape is shared between two joints */
const ankleOf = (M, m) => [0.024 * m, M.SOLE.y + 62 * M.U, -0.05];
function booted(g, mat, leg, M, m) {
  const p = g.attributes.position, a = ankleOf(M, m), si = new Uint8Array(p.count * 4), sw = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { const f = step(a[1] + 0.05, a[1] - 0.035, p.getY(i) - 0.35 * Math.max(0, p.getZ(i) - a[2] - 0.05)); si[i * 4 + 1] = 1; sw[i * 4] = 1 - f; sw[i * 4 + 1] = f; }
  g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); const o = new T.SkinnedMesh(g, mat); o.frustumCulled = false; o.bind(new T.Skeleton([leg.e, leg.f], [new T.Matrix4(), new T.Matrix4().makeTranslation(-a[0], -a[1], -a[2])]), new T.Matrix4()); return o;
}
export function makeHeroes(K, hero, scene) {

  const slot = { body: K.body, chest: K.chest, head: K.head, armL: K.L.a, armR: K.R.a, foreL: K.L.e, foreR: K.R.e, legL: K.l.a, legR: K.r.a, shinL: K.l.e, shinR: K.r.e }, set = [null, null]; let now = -1, lit = [];
  const H = { ratio: 1, sole: null, scale: SIZE };
  function build(who) {
    const M = { ...MODELS[who] }, tex = picture(SKINS[who]), dye = { c: { value: new T.Color(1, 1, 1) }, a: { value: 0 } }, U = M.U, geo = who ? S.sorrelShapes() : W.wrenShapes(); M.piv = geo.pivot;
    const mk = (o, tint) => { const m = new T.MeshStandardMaterial({ vertexColors: true, map: tex, bumpMap: tex, bumpScale: 2, roughness: 0.74, side: T.DoubleSide, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.07, ...o }); m.color.setScalar(who ? 0.6 : 0.72); return own(tint ? dyed(m, who, dye) : m); };
    const flesh = mk({}), cloth = mk({}, true), metal = () => mk({ roughness: 0.42, metalness: 0.35 }), mm = { fore: metal(), shin: metal(), rest: metal() }, all = [flesh, cloth, ...Object.values(mm)], groups = {}, joints = {};
    for (const k of Object.keys(slot)) { const q = groups[k] = new T.Group(); joints[k] = q; q.visible = false; slot[k].add(q); q.userData.geo = geo[k]; for (const n of [k, k + '_m']) if (geo[n]) { const mat = n !== k ? mm[k.replace(/[LR]$/, '')] || mm.rest : k === 'chest' || k === 'body' ? cloth : flesh, o = n.startsWith('shin') ? booted(geo[n], mat, k === 'shinL' ? K.l : K.r, M, k === 'shinL' ? 1 : -1) : new T.Mesh(geo[n], mat); o.castShadow = o.receiveShadow = true; q.add(o); } }
    /* what hangs down the back stays outside this body */
    const cy = M.PIVOT.chest[1], cz = M.PIVOT.chest[2], C = M.TRUNK, hip = who ? [[640, 868, 1050, 122], [700, 868, 1068, 142], [780, 880, 1060, 146], [900, 900, 1050, 150]] : [[650, 876, 1090, 142], [730, 888, 1098, 152], [830, 900, 1085, 158], [900, 905, 1070, 160]], T2 = [...C.slice(0, -2), ...hip], scarf = y => 22 * step(who ? 330 : 350, who ? 290 : 310, y);
    const body = y => { const py = M.GROUND - (y + cy) / U; let k = 0; while (k < T2.length - 2 && T2[k + 1][0] < py) k++; const a = T2[k], b = T2[k + 1], f = clamp((py - a[0]) / (b[0] - a[0])), F = mix(a[1], b[1], f), B = mix(a[2], b[2], f) + scarf(py), w = mix(a[3], b[3], f) + scarf(py); return [w * U, (B - F) / 2 * U, (M.MID - (F + B) / 2) * U - cz]; };
    const trunk = y => { const py = M.GROUND - (y + cy) / U; let k = 0; while (k < T2.length - 2 && T2[k + 1][0] < py) k++; const a = T2[k], b = T2[k + 1], f = clamp((py - a[0]) / (b[0] - a[0])), F = mix(a[1], b[1], f), B = mix(a[2], b[2], f); return [mix(a[3], b[3], f) * U, (B - F) / 2 * U, (M.MID - (F + B) / 2) * U - cz, py < T2[0][0] ? 0 : 1]; };
    const tl = M.TAIL, y0 = tl.y0 + (who ? 16 : 26), pins = Array.from({ length: 7 }, (_, i) => { const x = mix(tl.x1 + (who ? 0 : 8), tl.x0 + (who ? 2 : -10), i / 6), y = (M.GROUND - y0) * U - cy, b = body(y), z = b[2] - (b[1] + 0.004) * Math.sqrt(Math.max(0.05, 1 - (x * U / (b[0] + 0.02)) ** 2)) + (i % 2 ? 0.008 : -0.004); return new T.Vector3(x * U, y, z); }), tt = picture(TAILS[who]);
    const tail = new Tail(tt, scene, pins, (tl.y1 - y0) * U, [(tl.x1 - tl.x0 + (who ? 0 : 20)) * U, (who ? 118 : 146) * U], body, who, dye), braid = who ? new Braid(scene, body) : null; all.push(tail.mat); if (braid) all.push(braid.mat);
    return { M, groups, joints, dye, all, tail, braid, mm, trunk, kit: kit(M, joints) };
  }
  H.use = (who, tint) => {
    const s = set[who] || (set[who] = build(who)), P = s.M.PIVOT, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], put = (o, a, m = 1) => o.position.set(a[0] * m, a[1], a[2]);
    if (now !== who) { if (now >= 0) { for (const g of Object.values(set[now].groups)) g.visible = false; set[now].tail.mesh.visible = false; if (set[now].braid) set[now].braid.mesh.visible = false; } now = who; for (const g of Object.values(s.groups)) g.visible = true; s.tail.fresh = true; if (s.braid) s.braid.fresh = true; H.at = null; }
    put(K.body, P.body); put(K.chest, sub(P.chest, P.body)); put(K.head, sub(P.head, P.chest)); for (const [A, L, m] of [[K.L, K.l, 1], [K.R, K.r, -1]]) { const f = a => [a[0] * m, a[1], a[2]]; put(A.a, sub(f(P.arm), P.chest)); put(A.e, sub(f(P.fore), f(P.arm))); put(A.hand, sub(f(s.M.HAND), f(P.fore))); put(L.a, f(P.leg)); put(L.e, sub(f(P.shin), f(P.leg))); put(L.f, ankleOf(s.M, m)); } H.ankle = [0, (62) * s.M.U, 0];
    for (const o of [K.head, K.chest, K.body]) o.scale.setScalar(1); hero.scale.setScalar(SIZE); H.ratio = P.leg[1] / 0.794; H.sole = s.M.SOLE;
    s.dye.a.value = tint === 0xffffff ? 0 : 0.92; s.dye.c.value.setHex(tint); lit = s.all;
  };
  H.trunk = y => set[now].trunk(y);   /* half width, half depth, middle: the trunk and hips at a height, seen from the chest */
  H.coat = false; H.wear = w => { const s = set[now]; H.coat = (w.coat ?? -1) >= 0; if (s) s.kit.wear(w, { grips: [s.mm.fore], boots: [s.mm.shin], coat: [s.mm.rest] }); };
  H.hurt = r => { for (const m of lit) { m.emissive.setRGB(1, 1 - r * 0.7, 1 - r * 0.8); m.emissiveIntensity = (m.emissiveMap ? 0.07 : 0) + r * (m.emissiveMap ? 0.9 : 0.25); } };
  H.step = (dt, t) => { const s = set[now]; if (!s) return; const vis = hero.visible; s.tail.mesh.visible = vis; if (s.braid) s.braid.mesh.visible = vis; s.tail.step(dt, K.chest, hero.scale.x); if (s.braid) s.braid.step(dt, K.head, K.chest, hero.scale.x); s.kit.glow(t); };
  H.fresh = () => { for (const s of set) if (s) { s.tail.fresh = true; if (s.braid) s.braid.fresh = true; } };
  return H;
}
