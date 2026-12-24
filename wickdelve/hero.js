/* The Lanternbearer, built in code. Shapes are measured from the four-view hero picture (hero.jpg) and the same
   picture is wrapped around them. All shape numbers below are pixel positions in that 2000 x 1125 picture. */
import * as T from './three.module.min.js';

export const U = 1.8 / 966;                     // one picture pixel in world units: the hero is 1.8 tall
const GROUND = 1066, CX = 300, CZ = 775;        // the soles, the middle of the front view, the middle of the left side view
const X = px => (px - CX) * U, Y = py => (GROUND - py) * U, Z = sx => (CZ - sx) * U;
const SEG = 40;

/* One ring: [left x, left y, right x, right y, front, back]. The first four come from the front view, the last two from the left side view. */
const HEAD = [[298, 99, 302, 99, 778, 786], [280, 102, 320, 102, 752, 812], [265, 108, 335, 108, 737, 828], [255, 122, 345, 122, 716, 842], [241, 140, 359, 140, 698, 862], [235, 160, 366, 160, 702, 856], [230, 180, 371, 180, 706, 853], [226, 200, 375, 200, 709, 857], [220, 220, 380, 220, 708, 862], [212, 240, 388, 240, 711, 870], [210, 250, 390, 250, 713, 872], [213, 260, 387, 260, 716, 868], [218, 272, 382, 272, 722, 860], [212, 288, 388, 288, 723, 866], [215, 312, 385, 312, 722, 864]];
const HEAD2 = [[299, 97, 301, 97, 761, 768], [280, 100, 315, 100, 753, 776], [275, 104, 323, 104, 745, 817], [262, 110, 336, 110, 736, 830], [255, 120, 346, 120, 728, 841], [244, 135, 355, 135, 720, 847], [239, 150, 360, 150, 720, 847], [237, 165, 363, 165, 717, 847], [238, 180, 360, 180, 715, 847], [236, 195, 364, 195, 717, 847], [237, 210, 362, 210, 712, 847], [245, 225, 355, 225, 707, 847], [248, 238, 351, 238, 715, 847], [253, 248, 349, 248, 719, 847], [258, 256, 341, 256, 724, 847], [253, 262, 346, 262, 724, 847], [226, 272, 374, 272, 737, 848], [218, 300, 382, 300, 730, 858]];
const CAPELET = [[222, 272, 378, 272, 735, 850], [207, 281, 393, 281, 729, 862], [192, 291, 408, 291, 726, 867], [175, 301, 425, 301, 722, 868], [160, 321, 440, 321, 715, 867], [152, 341, 448, 341, 708, 867], [142, 361, 458, 361, 701, 867], [131, 381, 469, 381, 696, 867], [123, 399, 477, 399, 692, 867]];
const COAT = [[222, 385, 378, 385, 710, 846], [212, 420, 388, 420, 702, 846], [210, 450, 390, 450, 700, 846], [213, 480, 387, 480, 698, 842], [217, 498, 383, 498, 699, 840], [212, 500, 388, 500, 692, 843], [211, 520, 389, 520, 691, 844], [212, 540, 388, 540, 693, 845], [213, 542, 387, 542, 700, 846], [203, 560, 397, 560, 698, 850], [195, 585, 405, 585, 696, 855], [188, 608, 412, 608, 694, 859], [182, 628, 418, 628, 693, 861]];
const THIGH = [[196, 590, 299, 590, 716, 836], [195, 630, 299, 630, 715, 834], [193, 660, 297, 660, 716, 831], [190, 685, 290, 685, 719, 831], [188, 710, 285, 710, 721, 831], [189, 740, 278, 740, 728, 828], [187, 765, 275, 765, 732, 829], [183, 782, 276, 782, 734, 831], [186, 800, 268, 800, 737, 834], [177, 820, 272, 820, 743, 842], [182, 836, 268, 836, 750, 842], [190, 850, 258, 850, 760, 836]];
const BOOT = [[186, 836, 262, 836, 760, 842], [176, 838, 267, 842, 753, 850], [175, 858, 267, 860, 753, 853], [170, 880, 269, 882, 753, 859], [170, 890, 269, 893, 755, 860], [181, 898, 258, 902, 766, 850], [183, 915, 254, 915, 769, 846], [186, 940, 245, 940, 773, 842], [186, 962, 241, 962, 775, 838], [182, 980, 243, 980, 773, 838], [184, 996, 241, 996, 764, 842], [176, 1010, 242, 1010, 742, 843], [168, 1022, 242, 1022, 716, 845], [156, 1032, 242, 1032, 695, 846], [150, 1045, 242, 1045, 686, 846], [148, 1056, 242, 1056, 683, 846], [150, 1066, 238, 1066, 686, 844]];
const SLEEVE = [[176, 318, 226, 326, 785, 838], [152, 345, 222, 362, 776, 850], [140, 375, 212, 396, 775, 853], [130, 405, 204, 425, 776, 853], [119, 435, 192, 455, 777, 855], [110, 460, 180, 480, 777, 852], [104, 480, 170, 505, 780, 848], [104, 500, 150, 520, 788, 836]];
const GLOVE = [[104, 492, 148, 514, 782, 832], [93, 484, 161, 520, 768, 845], [90, 502, 156, 533, 767, 843], [85, 528, 143, 556, 765, 828], [80, 554, 130, 573, 758, 812], [80, 568, 122, 583, 757, 806], [75, 588, 124, 598, 748, 804], [70, 606, 118, 612, 738, 802], [68, 622, 100, 624, 736, 801], [70, 642, 97, 643, 737, 798], [77, 660, 105, 662, 740, 794], [88, 675, 107, 675, 746, 784], [94, 681, 103, 681, 756, 774]];
const THUMB = [[100, 590, 124, 594, 735, 752], [107, 608, 127, 610, 727, 746], [111, 626, 127, 627, 724, 741], [115, 638, 126, 638, 727, 738]];

/* Wraps rings into a mesh. seam/back: the angles (0 = straight ahead) where the picture changes from front to side to back view. */
function loft(rings, { pivot, mirror = false, seam = 90, back = 90, hem, nose, cap = 0, pow = 2.2, under }) {
  const rows = rings.length + (hem ? 1 : 0), P = [], px = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < SEG; i++) {
    const [xl, yl, xr, yr, zf, zb] = rings[Math.min(j, rings.length - 1)], a = i / SEG * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
    const e = 2 / pow, sx = Math.sign(s) * Math.abs(s) ** e, sz = Math.sign(c) * Math.abs(c) ** e;
    const x = (xl + xr) / 2 + (xr - xl) / 2 * sx; let y = yl + (yr - yl) * (sx + 1) / 2, d = (zf + zb) / 2 - (zb - zf) / 2 * sz;
    if (hem && j === rows - 1) y = hem(c);
    if (nose && c > 0) d -= 9 * Math.exp(-(((x - 300) / 9) ** 2) - ((y - 214) / 13) ** 2) - 7 * Math.exp(-(((Math.abs(x - 300) - 25) / 13) ** 2) - ((y - 194) / 9) ** 2);
    P.push([X(x), Y(y), Z(d)]); px.push([x, y, d, sx, a]);
  }
  const at = (j, i) => j * SEG + (i + SEG) % SEG, N = [], A = new T.Vector3(), B = new T.Vector3(), v = q => new T.Vector3(...q);
  for (let j = 0; j < rows; j++) for (let i = 0; i < SEG; i++) {
    A.copy(v(P[at(j, i + 1)])).sub(v(P[at(j, i - 1)])); B.copy(v(P[at(Math.min(j + 1, rows - 1), i)])).sub(v(P[at(Math.max(j - 1, 0), i)]));
    const n = B.clone().cross(A); if (n.lengthSq() < 1e-14) n.set(0, cap, 0); n.normalize(); N.push(n);
  }
  const pos = [], nor = [], uv = [], idx = [], S = Math.round(seam / 360 * SEG), K = Math.round(back / 360 * SEG), inset = 0.955;
  // four strips, each looking at its own drawing: front, the hero's left (+x), back, the hero's right (-x)
  const strips = [[-S, S, 'F'], [S, K, 'L'], [K, SEG - K, 'B'], [SEG - K, SEG - S, 'R']].filter(q => q[1] > q[0]);
  for (const [i0, i1, view] of strips) {
    const start = pos.length / 3, w = i1 - i0 + 1;
    for (let j = 0; j < rows; j++) for (let i = i0; i <= i1; i++) {
      const k = at(j, i + SEG), [x, y, d] = px[k], r = rings[Math.min(j, rings.length - 1)], mid = (r[0] + r[2]) / 2, hx = mid + (x - mid) * inset, md = (r[4] + r[5]) / 2, hd = md + (d - md) * inset;
      let p = [...P[k]], n = N[k], u;
      if (view === 'B' && under) u = under[0] + (under[1] - under[0]) * (i - i0) / (w - 1);   // plain cloth where the drawing shows the cape
      else if (view === 'F') u = mirror ? 600 - hx : hx; else if (view === 'B') u = mirror ? 961 + hx : 1561 - hx; else u = (view === 'L') !== mirror ? hd : 2520 - hd;
      p[0] = (mirror ? -p[0] : p[0]) - pivot[0]; p[1] -= pivot[1]; p[2] -= pivot[2];
      pos.push(...p); nor.push(mirror ? -n.x : n.x, n.y, n.z); uv.push(u / 2000, 1 - y / 1125);
    }
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < w - 1; i++) { const a = start + j * w + i, b = a + w; if (mirror) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}

const pt = (x, y, d) => [X(x), Y(y), Z(d)];
const HIP = 640, KNEE = 838, SHO = [178, 338, 812], ELB = [134, 494, 806];

export function makeHero(skin) {
  const rig = new T.Group(), K = { rig };
  const m = new T.MeshStandardMaterial({ map: skin, roughness: 0.88, side: T.DoubleSide, emissive: 0xffffff, emissiveMap: skin, emissiveIntensity: 0.1 });
  const group = (up, p, q = [0, 0, 0]) => { const g = new T.Group(); g.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); up.add(g); return g; };
  const add = (g, geo) => { const o = new T.Mesh(geo, m); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  const hip = pt(300, HIP, 775), neck = pt(300, 282, 790), chest = pt(300, 470, 775);
  K.body = group(rig, hip); K.chest = group(K.body, chest, hip); K.head = group(K.chest, neck, chest);
  add(K.body, loft(COAT, { pivot: hip, hem: c => 628 + 15 * Math.max(0, c) }));
  K.capelet = add(K.chest, loft(CAPELET, { pivot: chest, seam: 63, back: 117, hem: c => 401 + 5 * Math.abs(c) }));
  K.hood = add(K.head, loft(HEAD, { pivot: neck, seam: 63, back: 117, nose: true, cap: 1 }));
  K.bare = add(K.head, loft(HEAD2, { pivot: neck, seam: 70, back: 114, cap: 1 })); K.bare.visible = false;   /* the second hero's own bare head, measured from her picture */
  // eyelids: hidden until a blink
  const lidM = new T.MeshStandardMaterial({ color: 0x8f5a40, roughness: 1 }), lash = new T.MeshBasicMaterial({ color: 0x2a1812 });
  K.lids = [276, 324].map(x => { const g = group(K.head, pt(x, 188, 715), neck), l = new T.Mesh(new T.SphereGeometry(1, 14, 10), lidM); l.scale.set(13.5 * U, 9.5 * U, 5 * U); l.position.y = -8 * U; const b = new T.Mesh(new T.BoxGeometry(21 * U, 1.3 * U, 2 * U), lash); b.position.set(0, -15 * U, 4 * U); g.add(l, b); g.visible = false; return g; });
  const flip = p => [-p[0], p[1], p[2]];
  for (const [arm, leg, mirror] of [['R', 'r', false], ['L', 'l', true]]) {
    const f = p => mirror ? flip(p) : p, s = pt(...SHO), e = pt(...ELB), h = pt(240, HIP, 775), k = pt(224, KNEE, 795);
    const a = group(K.chest, f(s), chest), g = group(a, f(e), f(s)); a.rotation.order = 'YXZ';
    add(a, loft(SLEEVE, { pivot: f(s), mirror, seam: 90, back: 90 }));
    add(g, loft(GLOVE, { pivot: f(e), mirror, seam: 90, back: 90 })); add(g, loft(THUMB, { pivot: f(e), mirror }));
    const hand = new T.Group(); hand.position.set(f(pt(100, 640, 765))[0] - f(e)[0], Y(640) - e[1], Z(765) - e[2]); g.add(hand);
    K[arm] = { a, e: g, hand };
    const t = group(rig, f(h)), b = group(t, f(k), f(h));
    add(t, loft(THIGH, { pivot: f(h), mirror })); add(b, loft(BOOT, { pivot: f(k), mirror, seam: 54, back: 126 }));
    K[leg] = { a: t, e: b };
  }
  return K;
}

/* ---------- the cape: a small cloth of linked points that hangs from the shoulders ---------- */
const CW = 13, CH = 14;
export class Cape {
  constructor(tex, scene, calm) {
    this.n = CW * CH; this.p = new Float32Array(this.n * 3); this.q = new Float32Array(this.n * 3); this.links = []; this.pins = []; this.calm = calm; this.t = 0;
    const rest = [], len = 292 * U; this.rowLen = Math.hypot(len / (CH - 1), 50 * U * 1.06 / (CH - 1));
    for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const v = j / (CH - 1), u = i / (CW - 1) * 2 - 1; rest.push([u * (100 + 50 * v) * U * 1.06, -v * len]); }
    const link = (a, b, k) => this.links.push([a, b, Math.hypot(rest[a][0] - rest[b][0], rest[a][1] - rest[b][1]), k]), id = (j, i) => j * CW + i;
    for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) {
      if (i + 1 < CW) link(id(j, i), id(j, i + 1), 1); if (j + 1 < CH) link(id(j, i), id(j + 1, i), 1);
      if (i + 1 < CW && j + 1 < CH) { link(id(j, i), id(j + 1, i + 1), 0.5); link(id(j, i + 1), id(j + 1, i), 0.5); }
      if (i + 2 < CW) link(id(j, i), id(j, i + 2), 0.12); if (j + 2 < CH) link(id(j, i), id(j + 2, i), 0.2);
    }
    // the top edge follows the back of the shoulders (chest space)
    for (let i = 0; i < CW; i++) { const u = i / (CW - 1) * 2 - 1; this.pins.push(new T.Vector3(-u * 104 * U, Y(293 + 9 * u * u) - Y(470), Z(877 - 36 * u * u))); }   // seen from behind, picture left is the hero's left
    const g = this.geo = new T.PlaneGeometry(1, 1, CW - 1, CH - 1); g.setAttribute('position', new T.BufferAttribute(this.p, 3)); g.attributes.position.setUsage(T.DynamicDrawUsage);
    const front = new T.Mesh(g, new T.MeshStandardMaterial({ map: tex, roughness: 0.85, side: T.FrontSide, shadowSide: T.DoubleSide, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.1 }));
    const lining = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0x1b333a, roughness: 1, side: T.BackSide }));
    front.castShadow = true; front.receiveShadow = lining.receiveShadow = true; front.frustumCulled = lining.frustumCulled = false; scene.add(front, lining); this.cloth = [front, lining];
    this.v = new T.Vector3(); this.inv = new T.Matrix4(); this.fresh = true;
  }
  step(dt, chest) {
    const { p, q, v } = this, W = chest.matrixWorld, sub = 2, h = dt / sub; this.t += dt; this.inv.copy(W).invert();
    if (this.fresh) { for (let i = 0; i < this.n; i++) { v.copy(this.pins[i % CW]); v.y -= (i / CW | 0) * 0.04; v.z -= (i / CW | 0) * 0.006; v.applyMatrix4(W); v.toArray(p, i * 3); v.toArray(q, i * 3); } this.fresh = false; }
    const from = this.last || (this.last = this.pins.map(a => a.clone().applyMatrix4(W))), to = this.pins.map(a => a.clone().applyMatrix4(W)), mid = CW >> 1;
    // on a sudden stop the cloth slows along with the hero for a moment and drops, instead of bunching up behind the neck
    const go = v.copy(to[mid]).sub(from[mid]).divideScalar(sub).toArray(), pace = Math.hypot(...go) / h; this.hush = Math.max((this.hush || 0) * Math.exp(-5 * dt), Math.min(1, ((this.pace || 0) - pace - 0.4) / 1.5)); this.pace = pace; const hush = Math.max(0, this.hush) * 0.3;
    for (let s = 1; s <= sub; s++) {
      for (let i = CW; i < this.n; i++) {
        const k = i * 3, row = (i / CW | 0) / (CH - 1), air = Math.min(pace, 6), blow = Math.min(1, 5 / (pace || 1)), breeze = this.calm ? 0 : Math.sin(this.t * 1.7 + p[k] * 2.2 + p[k + 1] * 3) * 0.55 + Math.sin(this.t * 4.1 + p[k + 2] * 3.4 + i * 0.05) * 0.3;
        for (let c = 0; c < 3; c++) { let vel = (p[k + c] - q[k + c]) * 0.975; vel = Math.max(-0.07, Math.min(0.07, vel)); if (c !== 1) vel += (go[c] - vel) * hush; q[k + c] = p[k + c]; p[k + c] += vel + (c === 1 ? -17 : breeze * (1 + air * 0.5) - go[c] / h * blow * 3.2 * row * (1 - hush)) * h * h; }   // the air pushes the cloth back as he runs, most at the hem
      }
      for (let i = 0; i < CW; i++) { v.lerpVectors(from[i], to[i], s / sub); v.toArray(p, i * 3); v.toArray(q, i * 3); }
      for (let it = 0; it < 7; it++) {
        for (const [a, b, len, k] of this.links) {
          const x = a * 3, y = b * 3, dx = p[y] - p[x], dy = p[y + 1] - p[x + 1], dz = p[y + 2] - p[x + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
          if (k < 0.3 && d > len) continue;                         // these only stop sharp creases
          const wa = a < CW ? 0 : 1, wb = b < CW ? 0 : 1, w = wa + wb; if (!w) continue;
          const f = (d - len) / d * k / w; p[x] += dx * f * wa; p[x + 1] += dy * f * wa; p[x + 2] += dz * f * wa; p[y] -= dx * f * wb; p[y + 1] -= dy * f * wb; p[y + 2] -= dz * f * wb;
        }
        if (it % 3 === 0) this.collide(W);
      }
      let top = -9; for (let i = 0; i < CW; i++) top = Math.max(top, p[i * 3 + 1]);
      for (let i = CW; i < this.n; i++) {   // it can whip out behind him, but each row hangs a little lower than the one above, and no thread stretches
        const k = i * 3, r = i / CW | 0, lim = top + 0.02 - r * 0.017; if (p[k + 1] > lim) { p[k + 1] = lim; q[k + 1] = Math.min(q[k + 1], lim); }
        const t = (i % CW) * 3, dx = p[k] - p[t], dy = p[k + 1] - p[t + 1], dz = p[k + 2] - p[t + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz), max = r * this.rowLen * 1.12; if (d > max) { const f = max / d; p[k] = p[t] + dx * f; p[k + 1] = p[t + 1] + dy * f; p[k + 2] = p[t + 2] + dz * f; }
      }
    }
    to.forEach((a, i) => from[i].copy(a)); this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals();
  }
  collide(W) {   // keep the cloth outside the back and off the floor
    const { p, v } = this;
    for (let i = CW; i < this.n; i++) {
      const k = i * 3; v.fromArray(p, k).applyMatrix4(this.inv);
      const lid = 178 * U; if (v.y > lid) { v.y = lid; v.applyMatrix4(W).toArray(p, k); v.fromArray(p, k).applyMatrix4(this.inv); }   // never flips up over the shoulders
      const down = -v.y / U + 470, rx = (down < 440 ? 120 + (down - 293) * 0.38 : 118) * U, rz = (down < 445 ? 104 : down < 640 ? 97 : 80) * U, e = (v.x / rx) ** 2 + (v.z / rz) ** 2;
      if (e < 1 && down < 860) { if (v.z < 0.02) v.z = -rz * Math.sqrt(Math.max(0, 1 - (v.x / rx) ** 2)); else { const s = 1 / Math.sqrt(e || 1); v.x *= s; v.z *= s; } v.applyMatrix4(W).toArray(p, k); }
      if (p[k + 1] < 0.03) p[k + 1] = 0.03;
    }
  }
}

/* ---------- a glowing ribbon that follows two points, for the blade and the dash ---------- */
export class Ribbon {
  constructor(scene, color, n = 14, glow = 0.55) {
    this.n = n; this.sub = 5; this.m = (n - 1) * this.sub + 1; this.glow = glow; this.pts = []; this.g = new T.BufferGeometry(); this.p = new Float32Array(this.m * 6); this.c = new Float32Array(this.m * 6); this.col = new T.Color(color);
    this.g.setAttribute('position', new T.BufferAttribute(this.p, 3)); this.g.setAttribute('color', new T.BufferAttribute(this.c, 3)); const ix = []; for (let i = 0; i < this.m - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); this.g.setIndex(ix);
    this.mesh = new T.Mesh(this.g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false })); this.mesh.frustumCulled = false; scene.add(this.mesh);
  }
  step(on, a, b, dt) {
    const L = this.pts; for (const q of L) q[6] -= dt * 60 / this.n; while (L.length && L[L.length - 1][6] <= 0) L.pop();
    if (on) L.unshift([a.x, a.y, a.z, b.x, b.y, b.z, 1]); if (L.length > this.n) L.length = this.n;
    this.mesh.visible = L.length > 1; if (!this.mesh.visible) return;
    const at = i => L[Math.max(0, Math.min(L.length - 1, i))], C = this.col;
    for (let i = 0; i < this.m; i++) {   // a smooth curve through the recorded points
      const s = Math.min(i / this.sub, L.length - 1), j = Math.floor(s), t = s - j, A = at(j - 1), B = at(j), D = at(j + 1), E = at(j + 2);
      for (let k = 0; k < 6; k++) this.p[i * 6 + k] = 0.5 * (2 * B[k] + (D[k] - A[k]) * t + (2 * A[k] - 5 * B[k] + 4 * D[k] - E[k]) * t * t + (3 * B[k] - A[k] - 3 * D[k] + E[k]) * t * t * t);
      const f = Math.max(0, B[6] + (D[6] - B[6]) * t) ** 1.8 * this.glow * (s >= L.length - 1 ? 0 : 1); this.c.set([0, 0, 0, C.r * f, C.g * f, C.b * f], i * 6);
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.color.needsUpdate = true;
  }
}
