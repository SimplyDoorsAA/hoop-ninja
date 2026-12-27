/* The two fighters on their joints: puts Wren's and Sorrel's own bodies on the skeleton every move already drives,
   lets the scarf tail and the braid swing, dyes the scarf for each outfit, and fits found armour over them piece by piece. */
import { simplerBody } from './coarse.js';
import * as T from './three.module.min.js';
import * as W from './wren.js';
import * as S from './sorrel.js';
import { SKIN as WS } from './wren-skin.js';
import { SKIN as SS } from './sorrel-skin.js';
import { TAILS } from './tails.js';
import { tube, Pile, picture, n3, mix, step, blend, clamp } from './sculpt.js';
import { makeGear, openStudio, tendGear } from './gearlook.js';
import { dress, HEROES3D } from './hero3d.js';
import { time as gearTime, wind as gearWind } from './gearkit.js';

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
    const { p, q, v } = this, M = chest.matrixWorld, sub = 2, h = dt / sub; this.t += dt; this.inv.copy(M).invert(); this.k = k; const to = this.pins.map(a => { const b = a.clone(); b.z -= this.push || 0; return b.applyMatrix4(M); });
    if (this.fresh || (this.last && this.last[3].distanceTo(to[3]) > 1.5)) { for (let i = 0; i < this.n; i++) { v.copy(this.pins[i % CW]); v.z -= this.push || 0; v.y -= (i / CW | 0) * this.len / (CH - 1); v.z -= (i / CW | 0) * 0.004; v.applyMatrix4(M).toArray(p, i * 3); v.toArray(q, i * 3); } this.fresh = false; this.last = to.map(a => a.clone()); }
    if (dt <= 0) { this.draw(); return; }
    const from = this.last, go = [0, 1, 2].map(c => (to[3].getComponent(c) - from[3].getComponent(c)) / sub), pace = Math.hypot(...go) / h, blow = Math.min(1, 5 / (pace || 1));
    const L = this.flat || (this.flat = Float64Array.from(this.links.flat()));   /* plain numbers in a row: nothing is thrown away */
    for (let s = 1; s <= sub; s++) {
      for (let i = CW; i < this.n; i++) { const a = i * 3, row = (i / CW | 0) / (CH - 1), breeze = Math.sin(this.t * 1.7 + p[a] * 2.2 + p[a + 1] * 3) * 0.6 + Math.sin(this.t * 4.1 + p[a + 2] * 3.4 + i * 0.05) * 0.35;
        for (let c = 0; c < 3; c++) { const vel = clamp((p[a + c] - q[a + c]) * 0.975, -0.07, 0.07); q[a + c] = p[a + c]; p[a + c] += vel + (c === 1 ? -17 : breeze * (1 + Math.min(pace, 6) * 0.5) - go[c] / h * blow * 3 * row) * h * h; } }
      for (let i = 0; i < CW; i++) { v.lerpVectors(from[i], to[i], s / sub); v.toArray(p, i * 3); v.toArray(q, i * 3); }
      for (let it = 0; it < 6; it++) { for (let e = 0; e < L.length; e += 4) { const a = L[e], b = L[e + 1], l0 = L[e + 2], w0 = L[e + 3], x = a * 3, y = b * 3, dx = p[y] - p[x], dy = p[y + 1] - p[x + 1], dz = p[y + 2] - p[x + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, len = l0 * k; if (w0 < 0.3 && d > len) continue; const wa = a < CW ? 0 : 1, wb = b < CW ? 0 : 1, w = wa + wb; if (!w) continue; const f = (d - len) / d * w0 / w; p[x] += dx * f * wa; p[x + 1] += dy * f * wa; p[x + 2] += dz * f * wa; p[y] -= dx * f * wb; p[y + 1] -= dy * f * wb; p[y + 2] -= dz * f * wb; } if (it % 3 === 0) for (let i = CW; i < this.n; i++) keepOut(p, i * 3, M, this.inv, v, this.body, 0.012); }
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

/* the boot bends at the ankle: the shin's own shape is shared between two joints */
const ankleOf = (M, m) => [0.024 * m, M.SOLE.y + 62 * M.U, -0.05];
function booted(g, mat, leg, M, m) {
  const p = g.attributes.position, a = ankleOf(M, m), si = new Uint8Array(p.count * 4), sw = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { const f = step(a[1] + 0.05, a[1] - 0.035, p.getY(i) - 0.35 * Math.max(0, p.getZ(i) - a[2] - 0.05)); si[i * 4 + 1] = 1; sw[i * 4] = 1 - f; sw[i * 4 + 1] = f; }
  g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); const o = new T.SkinnedMesh(g, mat); o.frustumCulled = false; o.bind(new T.Skeleton([leg.e, leg.f], [new T.Matrix4(), new T.Matrix4().makeTranslation(-a[0], -a[1], -a[2])]), new T.Matrix4()); return o;
}
export function makeHeroes(K, hero, scene) {

  const slot = { body: K.body, chest: K.chest, head: K.head, armL: K.L.a, armR: K.R.a, foreL: K.L.e, foreR: K.R.e, legL: K.l.a, legR: K.r.a, shinL: K.l.e, shinR: K.r.e }, set = [null, null], gear = makeGear(K, hero); let now = -1, lit = [];
  const H = { ratio: 1, sole: null, scale: SIZE };
  function build(who) {
    const M = { ...MODELS[who] }, tex = picture(SKINS[who]), dye = { c: { value: new T.Color(1, 1, 1) }, a: { value: 0 } }, U = M.U, geo = who ? S.sorrelShapes() : W.wrenShapes(); M.piv = geo.pivot;
    const mk = (o, tint) => { const m = new T.MeshStandardMaterial({ vertexColors: true, map: tex, bumpMap: tex, bumpScale: 2, roughness: 0.74, side: T.DoubleSide, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.07, ...o }); m.color.setScalar(who ? 0.6 : 0.72); return own(tint ? dyed(m, who, dye) : m); };
    const flesh = mk({}), cloth = mk({}, true), metal = () => mk({ roughness: 0.42, metalness: 0.35 }), mm = { fore: metal(), shin: metal(), rest: metal() }, all = [flesh, cloth, ...Object.values(mm)], groups = {}, joints = {};
    for (const k of Object.keys(slot)) { const q = groups[k] = new T.Group(); joints[k] = q; q.visible = false; slot[k].add(q); q.userData.geo = geo[k]; for (const n of [k, k + '_m']) if (geo[n]) { const mat = n !== k ? mm[k.replace(/[LR]$/, '')] || mm.rest : k === 'chest' || k === 'body' ? cloth : flesh, o = n.startsWith('shin') ? booted(geo[n], mat, k === 'shinL' ? K.l : K.r, M, k === 'shinL' ? 1 : -1) : new T.Mesh(geo[n], mat); o.castShadow = o.receiveShadow = true; q.add(o); } }
    /* what hangs down the back stays outside this body */
    const cy = M.PIVOT.chest[1], cz = M.PIVOT.chest[2], C = M.TRUNK, hip = who ? [[640, 868, 1050, 122], [700, 868, 1068, 142], [780, 880, 1060, 146], [900, 900, 1050, 150]] : [[650, 876, 1090, 142], [730, 888, 1098, 152], [830, 900, 1085, 158], [900, 905, 1070, 160]], T2 = [...C.slice(0, -2), ...hip], scarf = y => 22 * step(who ? 330 : 350, who ? 290 : 310, y);
    const puff = { v: 0 }, body = y => { const py = M.GROUND - (y + cy) / U; let k = 0; while (k < T2.length - 2 && T2[k + 1][0] < py) k++; const a = T2[k], b = T2[k + 1], f = clamp((py - a[0]) / (b[0] - a[0])), F = mix(a[1], b[1], f), B = mix(a[2], b[2], f) + scarf(py), w = mix(a[3], b[3], f) + scarf(py); return [w * U + puff.v * 0.6, (B - F) / 2 * U + puff.v, (M.MID - (F + B) / 2) * U - cz]; };
    const trunk = y => { const py = M.GROUND - (y + cy) / U; let k = 0; while (k < T2.length - 2 && T2[k + 1][0] < py) k++; const a = T2[k], b = T2[k + 1], f = clamp((py - a[0]) / (b[0] - a[0])), F = mix(a[1], b[1], f), B = mix(a[2], b[2], f); return [mix(a[3], b[3], f) * U, (B - F) / 2 * U, (M.MID - (F + B) / 2) * U - cz, py < T2[0][0] ? 0 : 1]; };
    const tl = M.TAIL, y0 = tl.y0 + (who ? 16 : 26), pins = Array.from({ length: 7 }, (_, i) => { const x = mix(tl.x1 + (who ? 0 : 8), tl.x0 + (who ? 2 : -10), i / 6), y = (M.GROUND - y0) * U - cy, b = body(y), z = b[2] - (b[1] + 0.004) * Math.sqrt(Math.max(0.05, 1 - (x * U / (b[0] + 0.02)) ** 2)) + (i % 2 ? 0.008 : -0.004); return new T.Vector3(x * U, y, z); }), tt = picture(TAILS[who]);
    const tail = new Tail(tt, scene, pins, (tl.y1 - y0) * U, [(tl.x1 - tl.x0 + (who ? 0 : 20)) * U, (who ? 118 : 146) * U], body, who, dye), braid = who ? new Braid(scene, body) : null; all.push(tail.mat); if (braid) all.push(braid.mat);
    const had = new Set(K.rig.children); simplerBody(K.rig, { mid: 0, bit: 0, from: Object.values(groups) });   /* one simple shape for the body's shadow */
    const dark = K.rig.children.filter(o => !had.has(o));
    return { who, dark, M, groups, joints, geo, dye, all, tail, braid, trunk, pins, puff, ankle: m => ankleOf(M, m) };
  }
  H.use = (who, tint) => {
    const s = set[who] || (set[who] = build(who)), P = s.M.PIVOT, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], put = (o, a, m = 1) => o.position.set(a[0] * m, a[1], a[2]);
    if (now !== who) { if (now >= 0) { for (const g of Object.values(set[now].groups)) g.visible = false; set[now].tail.mesh.visible = false; if (set[now].braid) set[now].braid.mesh.visible = false; } now = who; for (const g of Object.values(s.groups)) g.visible = true; s.tail.fresh = true; if (s.braid) s.braid.fresh = true; H.at = null; }
    put(K.body, P.body); put(K.chest, sub(P.chest, P.body)); put(K.head, sub(P.head, P.chest)); for (const [A, L, m] of [[K.L, K.l, 1], [K.R, K.r, -1]]) { const f = a => [a[0] * m, a[1], a[2]]; put(A.a, sub(f(P.arm), P.chest)); put(A.e, sub(f(P.fore), f(P.arm))); put(A.hand, sub(f(s.M.HAND), f(P.fore))); put(L.a, f(P.leg)); put(L.e, sub(f(P.shin), f(P.leg))); put(L.f, ankleOf(s.M, m)); } H.ankle = [0, (62) * s.M.U, 0];
    for (const o of [K.head, K.chest, K.body]) o.scale.setScalar(1); hero.scale.setScalar(SIZE); H.ratio = P.leg[1] / 0.794; H.sole = s.M.SOLE;
    s.dye.a.value = tint === 0xffffff ? 0 : 0.92; s.dye.c.value.setHex(tint); lit = s.all; gear.use(who, s);
  };
  Object.defineProperty(H, 'who', { get: () => Math.max(0, now) });   /* 0 Wren, 1 Sorrel: each has a gait of their own, see moves.js */
  H.trunk = y => set[now].trunk(y);   /* half width, half depth, middle: the trunk and hips at a height, seen from the chest */
  /* what is worn, seen: { cap, coat, grips, boots: tier or -1, look: { ...0..2 }, arm }. The body's own shoulder plate, bracers, knee plates and braid make way for what covers them */
  H.coat = false; H.gear = gear; H.wear = w => { const s = set[now]; H.coat = (w.coat ?? -1) >= 0; if (K.arms && K.arms.wear) K.arms.wear(w.arm || null); if (!s || !gear.wear(w)) return; const L = w.look || {}, on = k => (w[k] ?? -1) >= 0, sub = (k, v) => { const o = s.groups[k].children[1]; if (o) o.visible = v; };
    sub('chest', !on('coat')); sub('armL', !on('coat')); for (const e of ['L', 'R']) { sub('fore' + e, !on('grips') && !(on('coat') && L.coat > 2)); sub('shin' + e, !on('boots') || !L.boots); } s.braidOn = !(on('cap') && !L.cap); s.puff.v = on('coat') ? ([0.03, 0.04, 0.05][L.coat || 0] ?? 0.05) : 0; s.tail.push = s.puff.v + (on('cap') && !L.cap ? 0.012 : 0); };
  /* the great sets (looks 3 to 7): what hangs behind lies over them, their sleeves cover her bracers, and her braid comes out through Thornrunner's hood */
  const wearPlain = H.wear; H.wear = w => { wearPlain(w); const s = set[now], L = (w && w.look) || {}; if (!s) return; if (H.coat && L.coat > 2) { s.puff.v = [0.04, 0.05, 0.045, 0.05, 0.05][L.coat - 3] || 0.045; for (const e of ['L', 'R']) { const o = s.groups['fore' + e].children[1]; if (o) o.visible = now === 0 && L.coat === 5 && (w.grips ?? -1) < 0; } } else if (!(s.puff.v >= 0)) s.puff.v = 0; if (now === 1 && (w.cap ?? -1) >= 0 && L.cap === 3) s.puff.v = Math.max(s.puff.v, 0.05); s.tail.push = s.puff.v + ((w.cap ?? -1) >= 0 && !L.cap ? 0.012 : 0); };
  /* Cragborn and The Drowned Crown have backs of their own to show (bare stone, a torn cloak in two halves), so his scarf's long tail is tucked away under them */
  const wearSets = H.wear; H.wear = w => { wearSets(w); const l = (w && w.look && w.look.coat) || 0; H.bareBack = now === 0 && H.coat && (l === 5 || l === 6); };
  /* how fast he moves, for the cloth of the gear */
  let bx = 0, bz = 0; const blow = dt => { const x = hero.position.x, z = hero.position.z, v = dt > 0 ? Math.hypot(x - bx, z - bz) / dt : 0; bx = x; bz = z; gearWind.value += (Math.min(1, v > 30 ? 0 : v / 7) - gearWind.value) * Math.min(1, dt * 5); };
  H.hurt = r => { gear.hurt.value = r; for (const m of lit) { m.emissive.setRGB(1, 1 - r * 0.7, 1 - r * 0.8); m.emissiveIntensity = (m.emissiveMap ? 0.07 : 0) + r * (m.emissiveMap ? 0.9 : 0.25); } };
  H.loose = () => { const s = set[now]; return s ? [s.tail.mesh, s.braid && s.braid.mesh].filter(Boolean) : []; };   /* what hangs free of the body, and does not sink into the ground with it: film.js */
  H.step = (dt, t) => { const s = set[now]; if (!s) return; gearTime.value = t; tendGear(); blow(dt); const vis = hero.visible; s.tail.mesh.visible = vis && !H.bareBack; if (s.braid) s.braid.mesh.visible = vis && s.braidOn !== false; s.tail.step(dt, K.chest, hero.scale.x); if (s.braid) s.braid.step(dt, K.head, K.chest, hero.scale.x); };
  gear.loose = () => { const s = set[now]; return s ? [...(H.bareBack ? [] : [s.tail.mesh]), ...(s.braid ? [s.braid.mesh] : [])] : []; };
  { const wear = H.wear, go = H.step; let own = false, scarf = false; H.wear = w => { wear(w); const s = set[now], l = (w && w.look) || {}; own = now === 1 && H.coat && l.coat > 3 && l.coat < 7; if (s) for (const g of ['chest', 'body']) { const o = s.groups[g].children[0]; if (o) o.visible = !own; } scarf = l.coat === 4; }; H.step = (dt, t) => { go(dt, t); if (own && !scarf && set[now]) set[now].tail.mesh.visible = false; }; }   /* Sorrel's Emberwing, Stormwarden and Crimson Queen have a collar, back and hips of their own: no scarf, vest or old belt under them */
  /* the sculpted bodies (hero3d.js) take over as soon as they are there, while nobody is fighting. No scarf tail and no braid hang from them */
  const change = () => { const s = set[now]; if (!s || s.new || !HEROES3D[now].body) return; s.new = dress(now, K, s.dye); s.all.push(s.new.mat); sculpt(); }, sculpt = () => { set.forEach((s, i) => { if (!s || !s.new) return; s.new.mesh.visible = i === now; for (const g of Object.values(s.groups)) g.visible = false; for (const o of s.dark) o.visible = false; s.tail.mesh.visible = false; if (s.braid) s.braid.mesh.visible = false; }); };
  { const use = H.use, wear = H.wear, go = H.step, loose = gear.loose, fresh = H.fresh; H.use = (who, tint) => { use(who, tint); change(); sculpt(); };
    H.wear = w => { wear(w); const s = set[now]; if (!s || !s.new) return; const L = (w && w.look) || {}, on = k => (w[k] ?? -1) >= 0; s.new.wear({ coat: H.coat, grips: on('grips') || (H.coat && L.coat > 2 && !(now === 0 && L.coat === 5)), boots: on('boots'), knee: on('boots') && !!L.boots, cap: on('cap'), helm: on('cap') && (L.cap === 2 || L.cap === 6), hollow: now === 1 && H.coat && L.coat > 3 && L.coat < 7 }); };
    H.mood = { hurt: 0, low: false, down: 0 };   /* what the face shows, see face.js */
    H.calmFace = () => { const s = set[now]; return s && s.new ? s.new.face.rest() : () => {}; };
    H.step = (dt, t) => { const s = set[now]; if (s && s.new) s.new.face.step(dt, H.mood); if (s && !s.new && HEROES3D[now].body && (!hero.visible || document.body.classList.contains('menuing'))) change(); go(dt, t); if (s && s.new) sculpt(); }; gear.loose = () => (set[now] && set[now].new ? [] : loose()); H.change = change; void fresh; }
  H.studio = renderer => { const s = openStudio(renderer, scene, K, hero, gear); s.calm = () => H.calmFace(); return s; };   /* readies the pictures for the bag; call once at the start */
  H.fresh = () => { H.change(); for (const s of set) if (s) { s.tail.fresh = true; if (s.braid) s.braid.fresh = true; } };
  return H;
}
