/* The Pale Astronomer's shape: a tall robed scholar with folded arms, iron rings behind his skull and a hole full of stars in his forehead.
   All numbers are places in his picture (px across in the view of his left side, py down, x out from his middle), turned into metres here.
   Robe, sleeves, collar, skull, hand and the numbered dial are painted from that picture; the other iron, horns and boots are made in code. */
import * as T from './three.module.min.js';
import { patch, tube, Pile, fbm, n3, G, mix, step, path, blend, atlas, plain, clamp } from './sculpt.js';

export const U = 0.00207, MID = 985, GROUND = 1356, SIZE = 1536, RY = 273, RZ = 1061;   /* RY, RZ: the middle of the rings */
const at = (x, py, px) => [x * U, (GROUND - py) * U, (MID - px) * U], row = (px, py, x, a, b) => [...at(x, py, px), a * U, (b ?? a) * U];
export const PIVOT = { skirt: at(0, 750, 1000), trunk: at(0, 750, 1000), head: at(0, 372, 1000), jaw: at(0, 330, 985), sleeveL: at(150, 470, 1022), sleeveR: at(-150, 470, 1022), hand: at(-30, 645, 850), fingers: at(56, 632, 826), dial: at(0, RY, RZ), inner: at(0, RY, RZ), cage: at(0, RY, RZ) };
const inHead = (x, py, px) => at(x, py, px).map((v, k) => v - PIVOT.head[k]);
export const HOLE = { at: inHead(0, 236, 906), r: 21.5 * U, tilt: -0.3 }, EYES = inHead(29.5, 281, 911);

export function astroShapes(forBake) {
  const names = ['skirt', 'trunk', 'head', 'jaw', 'sleeveL', 'sleeveR', 'hand', 'fingers', 'dial', 'inner', 'cage'], parts = {}, sheets = []; for (const k of names) parts[k] = [];
  const skin = (p, g, group, w = 1) => { g.userData.w = w; sheets.push({ p, g, group }); parts[p].push(g); return g; }, own = (p, g) => { plain(g, SIZE); parts[p].push(g); return g; }, white = () => [1, 1, 1], both = f => { for (const s of [1, -1]) f(s, s > 0 ? 'L' : 'R'); };
  const face = (g, f) => { const p = g.attributes.position, n = g.attributes.normal; let s = 0; for (let k = 0; k < p.count; k += 3) { const d = f(p.getX(k), p.getY(k), p.getZ(k)); s += n.getX(k) * d[0] + n.getY(k) * d[1] + n.getZ(k) * d[2]; } if (s < 0) { const i = g.index; for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, a); } for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k)); } return g; };
  const out = c => { const q = at(0, 0, c)[2]; return (x, y, z) => [x, 0, z - q]; }, into = c => { const q = at(0, 0, c)[2]; return (x, y, z) => [-x, 0, q - z]; };
  const IRON = (a, v) => { const n = n3(a * 2.3, v * 31, 4), r = n3(a * 1.3 + 9, v * 13); return blend(blend(0x1c1b1a, 0x67625a, n * 0.85), 0x4a2c18, step(0.6, 0.85, r) * 0.6); }, DARK = () => [0.008, 0.009, 0.016], HORN = (a, v) => blend(blend(0x3a302c, 0x17120f, step(0.1, 0.8, v)), 0x6a5a50, 0.35 * n3(a * 1.6, v * 24)), PALE = (a, v) => blend(blend(0x8a7f78, 0xc9c0b6, n3(a * 1.4, v * 7)), 0x4a3230, 0.6 * G(n3(a * 2, v * 11, 3) - 0.5, 0.05));
  /* widths at any height: rows are [py, front px, back px, half width] */
  const tab = (R, y) => { let k = 0; while (k < R.length - 2 && R[k + 1][0] < y) k++; const a = R[k], b = R[k + 1], f = clamp((y - a[0]) / (b[0] - a[0])); return [1, 2, 3].map(c => mix(a[c], b[c], f)); };
  const round = (R, t, y, o = 0, pw = 0.9) => { const [f, b, w] = tab(R, y), s = Math.sin(t), c = Math.cos(t); return [Math.sign(s) * Math.abs(s) ** pw * (w + o), y, (f + b) / 2 - Math.sign(c) * Math.abs(c) ** pw * ((b - f) / 2 + o)]; };
  const jag = (u, n, s) => Math.abs(((u * n + n3(u * 9, s) * 2) % 1) - 0.5) * 2;

  /* ---- the robe: skirt below the waist, trunk above, one passing under the other where they meet ---- */
  const RB = [[425, 960, 1062, 60], [445, 930, 1090, 112], [480, 915, 1100, 128], [550, 901, 1102, 130], [620, 897, 1102, 127], [700, 895, 1102, 126], [800, 892, 1106, 137], [900, 888, 1116, 150], [1000, 885, 1128, 160], [1100, 877, 1142, 175], [1200, 867, 1160, 192], [1260, 861, 1175, 202], [1310, 857, 1200, 213], [1338, 853, 1232, 230], [1356, 850, 1250, 242]];
  const TAU = 6.28319, cloth = (t, y, k) => k * (5.5 * Math.sin(t * 11 + 2 * n3(Math.sin(t) * 2 + 4, 1)) + 7 * (fbm(Math.sin(t) * 3 + 5, Math.cos(t) * 3 + 5, y / 260) - 0.5)), hem = t => { const u = ((t / TAU) % 1 + 1) % 1; return 1352 - 26 * jag(u, 17, 3) ** 3 - 8 * jag(u, 53, 6) + 6 * G(((u * TAU + Math.PI) % TAU) - Math.PI, 0.6) * 0; };
  skin('skirt', face(patch(116, 58, (u, v) => { const t = u * TAU + Math.PI, y = mix(705, hem(t), v ** 0.92), k = step(0.1, 0.95, v); return at(...round(RB, t, y, -5 * step(780, 715, y) + cloth(t, y, k) + 5 * k * step(0.9, 1, v))); }, white, { wrap: true }), out(1000)), 'skirt', 1);
  own('skirt', face(patch(80, 6, (u, v) => { const t = u * TAU + Math.PI, y = mix(1040, hem(t) - 3, v), k = step(0.1, 0.95, (y - 705) / 647); return at(...round(RB, t, y, cloth(t, y, k) - 5)); }, (u, v) => [0.012 + 0.02 * v, 0.01 + 0.014 * v, 0.012 + 0.01 * v], { wrap: true }), into(1000)));
  both(s => own('skirt', tube([row(985, 1330, s * 122, 18, 12), row(960, 1328, s * 124, 30, 24), row(920, 1333, s * 128, 35, 21), row(888, 1341, s * 130, 33, 14), row(872, 1346, s * 131, 21, 8), row(868, 1348, s * 131, 1)], 14, 16, { col: (a, v) => blend(0x17120e, 0x4a3c30, n3(a * 2, v * 9)), bump: (a, v) => 0.04 * Math.sin(v * 40) })));
  skin('trunk', face(patch(76, 34, (u, v) => { const t = u * TAU + Math.PI, y = mix(425, 792, v); return at(...round(RB, t, y, 3 - 8 * step(738, 785, y) + 3 * Math.sin(t * 9 + 3 * n3(Math.sin(t) + 2, 2)) * G(y - 700, 60) + 6 * (fbm(Math.sin(t) * 2 + 4, Math.cos(t) * 2 + 4, y / 90) - 0.5) * step(425, 470, y))); }, white, { wrap: true }), out(1000)), 'trunk', 1.05);

  /* ---- sleeves: each a bag of cloth from shoulder to a hanging mouth before his belly. Rows: middle, back-and-down side, outer side ---- */
  const SL = [[112, 484, 1022, 0, 0, 50, -6, -40, 0], [132, 484, 1022, 0, 0, 60, 14, -46, 0], [150, 512, 1020, 0, 3, 63, 36, -34, 0], [158, 562, 1014, 0, 10, 65, 47, -8, 4], [163, 618, 994, 0, 24, 64, 54, 0, 4], [158, 668, 955, 0, 64, 60, 57, 0, -8], [124, 705, 906, 0, 106, 38, 50, 0, -30], [82, 722, 876, 0, 123, 20, 27, 0, -35], [44, 725, 862, 0, 125, 13, 9, 0, -36]];
  both((s, e) => {
    const sl = (u, v, k = 1) => { const q = path(SL, v), a = u * TAU, c = Math.cos(a), n = Math.sin(a), sg = (x, p) => Math.sign(x) * Math.abs(x) ** p, w = k * (1 + 0.035 * Math.sin(v * 34 + 3 * n3(c * 2 + 3, v * 4, n * 2 + 3) + s) * step(0.12, 0.3, v) * step(0.99, 0.8, v) + 0.07 * (fbm(c * 1.6 + 5, v * 7, n * 1.6 + 5 + s) - 0.5) + 0.02 * step(0.965, 0.99, v)), C = sg(c, 0.92) * w, N = sg(n, 0.92) * w, r = v > 0.98 ? 7 * jag(u, 9, 4 + s) ** 2 : 0; return at(s * (q[0] + q[3] * C + q[6] * N + r), q[1] + q[4] * C + q[7] * N, q[2] + q[5] * C + q[8] * N); };
    const mid = (u, v) => { const q = path(SL, v); return at(s * q[0], q[1], q[2]); };
    const g = skin('sleeve' + e, patch(56, 60, (u, v) => sl(u, v), white, { wrap: true }), 'sleeve' + e, 1.1); { const p = g.attributes.position, n = g.attributes.normal; let d = 0; for (let j = 5; j < 56; j++) for (let i = 0; i < 56; i += 5) { const k = j * 57 + i, m = mid(0, j / 60); d += (p.getX(k) - m[0]) * n.getX(k) + (p.getY(k) - m[1]) * n.getY(k) + (p.getZ(k) - m[2]) * n.getZ(k); } if (d < 0) face(g, (x, y, z) => [0, 0, 0]), flip(g); }
    own('sleeve' + e, patch(36, 10, (u, v) => sl(u, 1 - v * 0.34, 0.95 - 0.1 * v), (u, v) => blend(0x1c1a22, 0x030306, step(0, 0.25, v)), { wrap: true }));
  });
  function flip(g) { const i = g.index, n = g.attributes.normal; for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, a); } for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k)); }

  /* ---- his right hand, laid over the left sleeve ---- */
  skin('hand', tube([row(872, 640, -70, 26, 36), row(852, 642, -40, 22, 36), row(836, 638, -8, 17, 35), row(824, 636, 24, 13, 34), row(822, 634, 48, 11, 30), row(824, 634, 60, 7, 22), row(827, 634, 66, 1, 8)], 20, 22, { col: white, side: [0, 0, 1], bump: (a, v) => 0.1 * Math.sin(a * 7) * Math.max(0, Math.cos(a)) * step(0.3, 0.7, v) }), 'hand', 1.6);
  for (const P of [[[50, 610, 822], [84, 614, 821], [116, 630, 838], [143, 656, 868]], [[56, 624, 820], [92, 636, 820], [120, 658, 836], [139, 688, 862]], [[54, 638, 820], [84, 656, 820], [104, 678, 830], [115, 703, 846]], [[46, 652, 823], [66, 672, 822], [80, 688, 828], [89, 704, 838]]]) { const n = 13, Q = Array.from({ length: n }, (_, i) => { const v = i / (n - 1), [x, y, p] = path(P, v), r = (9.2 - 3.4 * v) * (1 + 0.2 * G(v - 0.38, 0.07) + 0.18 * G(v - 0.7, 0.06)) * (v > 0.86 ? mix(1, 0.12, ((v - 0.86) / 0.14) ** 1.5) : 1) * (v < 0.05 ? 0.7 : 1); return row(p, y, x, r); }); skin('fingers', tube(Q, 9, 22, { col: white, side: [0, 0, 1] }), 'hand', 1.7); }
  skin('hand', tube([row(856, 668, -40, 8), row(842, 676, -14, 9), row(836, 678, 8, 8), row(836, 676, 26, 7), row(838, 672, 38, 1)], 9, 14, { col: white }), 'hand', 1.5);

  /* ---- iron mantle, cloth collar, neck ---- */
  const lerpA = (R, a) => path(R, a / Math.PI), ANG = u => { const t = u * TAU; return [t > Math.PI ? TAU - t : t, t > Math.PI ? -1 : 1]; };
  const MO = [[0, 494, 902], [62, 478, 914], [112, 430, 962], [128, 411, 1018], [116, 420, 1068], [66, 446, 1096], [0, 458, 1105]], MI = [[0, 446, 934], [34, 428, 938], [62, 402, 964], [74, 389, 1004], [70, 386, 1044], [40, 387, 1066], [0, 388, 1072]];
  const mant = (u, v, o = 0) => { const [a, s] = ANG(u), O = lerpA(MO, a), I = lerpA(MI, a), h = Math.sin(v * 3.14159) * 7 + (v < 0.1 ? 4 * (1 - v / 0.1) : 0) + (v > 0.9 ? 4 : 0) + o; return at(s * (mix(I[0], O[0], v) + h * 0.5 * Math.sin(a)), mix(I[1], O[1], v) - h * 0.8, mix(I[2], O[2], v) - h * 0.45 * Math.cos(a)); };
  skin('trunk', face(patch(84, 14, (u, v) => mant(u, v), white, { wrap: true }), (x, y, z) => [x, 0.25, z]), 'mantle', 1.3);
  own('trunk', patch(84, 2, (u, v) => { const p = mant(u, 1); return [p[0] * (1 - 0.03 * v), p[1] - 9 * v * U, p[2] - (p[2] - at(0, 0, 1005)[2]) * 0.03 * v]; }, (u, v) => IRON(u * 40, v), { wrap: true }));
  const CT = [[20, 420, 925], [40, 398, 940], [62, 366, 968], [69, 350, 1004], [63, 336, 1036], [36, 327, 1056], [0, 324, 1062]], CB = [[8, 450, 934], [36, 428, 942], [64, 402, 968], [73, 392, 1004], [68, 390, 1042], [38, 390, 1062], [0, 392, 1067]];
  const coll = (u, v, k) => { const [a, s] = ANG(u), t = lerpA(CT, a), b = lerpA(CB, a); return at(s * (mix(b[0], t[0], v) - k), mix(b[1], t[1], v), mix(b[2], t[2], v) + k * Math.cos(a)); };
  const open = (v, f) => patch(72, 10, (u, w) => f(mix(0.0001, 0.9999, u), w), v);
  skin('trunk', face(open(white, (u, v) => coll(u, v, 0)), (x, y, z) => [x, 0, z]), 'collar', 1.3); own('trunk', face(open((u, v) => blend(0x030408, 0x141a2c, v * v), (u, v) => coll(u, v, 5)), (x, y, z) => [-x, 0, -z]));
  own('trunk', tube(Array.from({ length: 41 }, (_, i) => { const p = coll(i / 40 * 0.9998 + 0.0001, 1, 2.5); return [...p, 4 * U]; }), 7, 80, { col: (a, v) => blend(0x2c2620, 0x5a5146, n3(a * 2, v * 60)) }));
  own('trunk', tube([row(990, 340, 0, 40, 40), row(990, 375, 0, 38, 38), row(985, 410, 0, 36, 37), row(980, 450, 0, 40, 40)], 22, 14, { col: (a, v) => blend(PALE(a, v), 0x2a2226, 0.35 + 0.4 * v), bump: (a, v) => 0.05 * Math.sin(a * 9 + v * 3) }));

  /* ---- the skull ---- */
  const HD = [[177, 975, 1000, 6], [181, 950, 1016, 24], [188, 934, 1030, 36], [200, 917, 1044, 48], [212, 908, 1050, 56], [225, 902, 1054, 61], [238, 898, 1056, 64], [250, 895, 1056, 65], [262, 893, 1055, 65], [274, 894, 1053, 63], [286, 896, 1050, 60], [300, 899, 1045, 58], [314, 899, 1040, 55], [326, 898, 1038, 53], [336, 898, 1034, 50], [346, 899, 1020, 47]];
  const JW = [[345, 899, 992, 47], [352, 900, 990, 44], [360, 903, 985, 39.5], [368, 905, 976, 33], [375, 907, 966, 25], [381, 911, 955, 17], [385, 922, 945, 5]];
  const lump = (x, py, px) => { const m = Math.abs(x), s = Math.sign(x), f = step(985, 945, px); let z = px, X = x;
    z += f * (26 * step(23, 17, Math.hypot(x, (py - 236) * 0.98)) - 3.5 * G(Math.hypot(x, py - 236) - 25, 5) + 12 * G(m - 29.5, 15) * G(py - 281, 10) - 8 * G(m - 27, 20) * G(py - 262, 7) - 7 * G(m - 36, 14) * G(py - 300, 7) - 5 * G(m, 7) * G(py - 292, 12) + 13 * G(m, 7.5) * G(py - 308, 9) + 5 * G(m - 40, 12) * G(py - 326, 13) - 4 * G(m, 24) * G(py - 345, 14) - 3 * G(m, 14) * G(py - 374, 9)); X -= s * (7 * G(py - 325, 16) * G(px - 955, 24) + 4 * G(py - 284, 14) * G(px - 935, 18)); X += s * 4 * G(py - 300, 6) * G(px - 945, 25); return [X, py, z]; };
  const loft = (R, nu, nv) => face(patch(nu, nv, (u, v) => { const [y, a, b, w] = path(R, v), t = u * TAU + Math.PI, r = Math.abs(Math.sin(t)) * 0 + 1; return at(...lump(Math.sin(t) * Math.max(0, w) * r, y, (a + b) / 2 - Math.cos(t) * Math.max(0, b - a) / 2)); }, white, { wrap: true }), out(975));
  skin('head', loft(HD, 104, 66), 'head', 1.75); skin('jaw', loft(JW, 60, 16), 'head', 1.75);
  const lid = (p, R, y, k) => own(p, patch(24, 4, (u, v) => { const t = u * TAU, q = v * 0.95; return at(Math.sin(t) * R[3] * q, y + k * (1 - v * v) * 6, (R[1] + R[2]) / 2 - Math.cos(t) * (R[2] - R[1]) / 2 * q); }, () => [0.03, 0.004, 0.006], { wrap: true })); lid('head', HD[15], 345.5, -1); lid('jaw', JW[0], 346, 1);
  both(s => {
    own('head', tube([row(934, 226, s * 38, 15, 13), row(925, 214, s * 46, 13, 11.5), row(913, 198, s * 59, 10.5, 10), row(907, 180, s * 66, 7.5, 7.5), row(911, 162, s * 66, 4.5, 4.5), row(921, 146, s * 58, 0.5)], 12, 26, { col: HORN, bump: (a, v) => 0.07 * Math.sin(v * 70) * (1 - v) }));
    own('head', patch(18, 8, (u, v) => { const a = u * TAU, r = 1 - v, lob = 1 + 0.12 * Math.cos(a), c = Math.cos(a), n = Math.sin(a); return at(s * (62 + 12 * Math.sin(v * 2.4) * (0.6 + 0.4 * n) - 9 * step(0.5, 1, v)), 291 - c * 25 * r * lob, 994 + n * 14 * r + 3 * c * r); }, (u, v) => blend(blend(0xb8aca2, 0x7a5a54, step(0.3, 0.7, v)), 0x1c0c0c, step(0.7, 1, v)), { wrap: true }));
  });

  /* ---- the rings: a numbered dial, a plain inner ring and an open cage of hoops, each its own piece; the yoke that holds them stays still ---- */
  const hoop = (p, R, a0, a1, w, d, n, f = (x, y, z) => [x, y, z], side = [0, 0, 1], full = false) => own(p, tube(Array.from({ length: 33 }, (_, i) => { const a = mix(a0, a1, i / 32), q = f(Math.sin(a) * R, -Math.cos(a) * R, 0); return row(RZ + q[2], RY + q[1], q[0], d, w); }), 8, n, { col: (a, v) => IRON(a, v * 3), side, pow: 5, bump: (a, v) => 0.1 * (n3(a * 2, v * 60) - 0.5) }));
  const bolt = (p, x, y, px, dir, r = 5) => { const P = (o, k) => [...at(x + dir[0] * o, y + dir[1] * o, px + dir[2] * o), k * U]; own(p, tube([P(-6, r), P(0, r), P(3, r * 0.95), P(5, r * 0.6), P(5.6, 0.2)], 9, 8, { col: (a, v) => blend(IRON(a, v), 0x8a7348, 0.45), side: dir[2] ? [1, 0, 0] : [0, 0, 1] })); };
  hoop('dial', 155, 0, TAU, 10.5, 4.5, 72); skin('dial', face(patch(120, 3, (u, v) => { const a = u * TAU, r = mix(144.6, 166, v); return at(Math.sin(a) * r, RY - Math.cos(a) * r, RZ - 5.4 - (v < 0.2 || v > 0.8 ? 0.8 : 0)); }, white, { wrap: true }), () => [0, 0, 1]), 'dial', 1.25);
  own('dial', tube([row(RZ, RY - 164, 0, 6, 9), row(RZ, RY - 172, 0, 4, 6), row(RZ, RY - 184, 0, 0.3)], 8, 8, { col: (a, v) => blend(IRON(a, v), 0x9a8a60, 0.5) }));
  for (const a of [0.8, -0.8, 2.4, -2.4]) { const P = (r, w, d) => row(RZ - 8, RY - Math.cos(a) * r, Math.sin(a) * r, d, w); own('dial', tube([P(134, 1, 1), P(135, 8, 4), P(150, 8.5, 4), P(174, 8.5, 4), P(175, 1, 1)], 8, 10, { col: IRON, side: [0, 0, 1], pow: 5 })); for (const r of [141, 166]) bolt('dial', Math.sin(a) * r, RY - Math.cos(a) * r, RZ - 11, [0, 0, -1], 3.6); }
  hoop('inner', 124, 0, TAU, 5.5, 4, 72); for (let i = 0; i < 8; i++) bolt('inner', Math.sin(i * 0.7854) * 124, RY - Math.cos(i * 0.7854) * 124, RZ - 3, [0, 0, -1], 3.2); for (const s of [1, -1]) own('inner', tube([row(RZ, RY, s * 118, 4), row(RZ, RY, s * 134, 4), row(RZ, RY, s * 140, 0.5)], 7, 6, { col: IRON }));
  for (const [tip, R] of [[Math.PI / 2, 138], [0.5, 142], [-0.55, 142]]) { const up = tip > 1; hoop('cage', R, -Math.PI / 2, Math.PI / 2, 8, 2.8, 40, up ? (x, y) => [0, x, -y * 0.68] : (x, y) => [x, y * Math.sin(tip) * 0.68, -y * Math.cos(tip) * 0.68], up ? [0, 0, 1] : [0, 1, 0]); }
  bolt('cage', 0, RY - 46, RZ + 82, [0, 0, 1], 5); bolt('cage', 0, RY + 50, RZ + 80, [0, 0, 1], 5); both(s => bolt('cage', s * 140, RY, RZ + 2, [s, 0, 0], 7));
  /* yoke */
  own('trunk', tube(Array.from({ length: 25 }, (_, i) => { const a = mix(1.5708, 4.7124, i / 24); return row(RZ + 6, RY - Math.cos(a) * 176, Math.sin(a) * 174, 5, 3.2); }), 7, 44, { col: IRON, side: [0, 0, 1], pow: 4 })); both(s => own('trunk', tube([[158, 5], [164, 5], [166, 13], [174, 14], [178, 13], [179, 9], [185, 8.5], [187, 6], [188, 0.4]].map(([x, r]) => row(RZ + 4, RY, s * x, r)), 16, 20, { col: (a, v) => blend(IRON(a, v), 0x8a7040, 0.6) })));
  own('trunk', tube([row(1086, 448, 0, 14, 7), row(1084, 440, 0, 15, 8), row(1080, 408, 0, 15, 8), row(1078, 402, 0, 10, 5)], 8, 10, { col: IRON, pow: 5 }));

  atlas(sheets.map(o => o.g), SIZE); if (forBake) return sheets;
  const done = {}, join = new Pile(), piv = k => PIVOT[k]; for (const k of names) { const q = piv(k); let c = 0; const w = parts[k].map(g => [g.attributes.position.count, sheets.some(o => o.g === g && /skirt|trunk|sleeve/.test(o.group)) ? 1 : 0]); done[k] = join.one(parts[k]); const A = new Float32Array(done[k].attributes.position.count); for (const [n, v] of w) { if (v) A.fill(1, c, c + n); c += n; } done[k].setAttribute('aCrack', new T.BufferAttribute(A, 1)); done[k].translate(-q[0], -q[1], -q[2]); }
  { /* the skirt swings sideways, swings back, and billows */
    const g = done.skirt, p = g.attributes.position, L = PIVOT.skirt[1];
    g.morphAttributes.position = [0, 1, 2].map(k => { const m = new Float32Array(p.array); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = clamp(-y / L) ** 1.6, a = Math.atan2(x, z); if (k === 0) m[i * 3] += 0.25 * h; else if (k === 1) m[i * 3 + 2] -= 0.28 * h; else { const w = 0.08 * h * (0.5 + Math.sin(a * 5 + y * 4)); m[i * 3] += Math.sin(a) * w; m[i * 3 + 2] += Math.cos(a) * w; } } return new T.BufferAttribute(m, 3); }); }
  done.pivot = piv; return done;
}
