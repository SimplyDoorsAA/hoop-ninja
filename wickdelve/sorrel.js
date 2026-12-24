/* Sorrel's shape: a hunter in a crimson leather vest, bare arms, steel bracers and knee plates, a red scarf and a long braid.
   All numbers are places in her picture (px across in the view of her left side, py down, x out from her middle), turned into metres here.
   Her skin, leather and steel are read off that picture; the braid, loose hair, pouch and the front of the scarf are made in code. */
import * as T from './three.module.min.js';
import { patch as patch0, tube as tube0, Pile, fbm, n3, G, mix, step, path, blend, atlas, plain } from './sculpt.js';
/* the shapes are written fine and built a little coarser: the picture carries what the points no longer do. The same numbers must be used when the skin is painted */
const thin = (nu, nv) => nu * nv >= 24000 ? 0.68 : nu * nv >= 1500 ? 0.55 : 1, fewer = (n, k) => k === 1 ? n : Math.max(6, Math.round(n * k)), patch = (nu, nv, ...r) => { const k = thin(nu, nv); return patch0(fewer(nu, k), fewer(nv, k), ...r); }, tube = (P, nu, nv, o) => { const k = thin(nu, nv); return tube0(P, fewer(nu, k), fewer(nv, k), o); };

export const U = 0.00134, MID = 975, GROUND = 1412, SIZE = 2048;
const at = (x, py, px) => [x * U, (GROUND - py) * U, (MID - px) * U], row = (px, py, x, a, b) => [...at(x, py, px), a * U, (b ?? a) * U];
/* where her joints are; the same moves drive both heroes */
export const PIVOT = { body: at(0, 752, 975), chest: at(0, 592, 968), head: at(0, 262, 985), arm: at(148, 342, 1008), fore: at(195, 566, 1008), leg: at(80, 772, 968), shin: at(95, 1040, 972) };
export const HAND = at(230, 804, 931), SOLE = { y: (1040 - 1412) * U, z: [(972 - 852) * U, (972 - 1052) * U] };
export const BRAID = at(0, 224, 1046), TAIL = { x0: 48, x1: 132, y0: 296, y1: 722 };   /* where the braid leaves her head, and the hanging end of the scarf in the picture */

export const TRUNK = [[268, 945, 1012, 36], [276, 936, 1022, 54], [286, 928, 1032, 78], [296, 921, 1040, 102], [308, 915, 1047, 119], [330, 906, 1056, 126], [362, 890, 1060, 126], [400, 869, 1060, 123], [436, 857, 1057, 122], [476, 858, 1049, 119], [510, 860, 1041, 112], [545, 862, 1037, 107], [580, 864, 1036, 105], [622, 868, 1036, 103], [632, 905, 1000, 60], [633, 950, 960, 5]];   /* slices of the trunk: py, front, back, half width */
export function sorrelShapes(forBake) {
  const names = ['body', 'chest', 'head', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR'], parts = {}, sheets = []; for (const k of names) { parts[k] = []; parts[k + '_m'] = []; }
  const skin = (p, g, group, w = 1) => { g.userData.w = w; sheets.push({ p, g, group }); parts[p].push(g); return g; }, own = (p, g) => { plain(g, SIZE); parts[p].push(g); return g; }, white = () => [1, 1, 1], both = f => { for (const s of [1, -1]) f(s, s > 0 ? 'L' : 'R'); };
  const face = (g, f) => { const p = g.attributes.position, n = g.attributes.normal; let s = 0; for (let k = 0; k < p.count; k += 3) { const d = f(p.getX(k), p.getY(k), p.getZ(k)); s += n.getX(k) * d[0] + n.getY(k) * d[1] + n.getZ(k) * d[2]; } if (s < 0) { const i = g.index; for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, a); } for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k)); } return g; };
  const seam = g => { const p = g.attributes.position, [nu, nv] = g.userData.grid, n = g.attributes.normal, w = nu + 1; for (let j = 0; j <= nv; j++) { const a = j * w, b = a + nu; if (Math.hypot(p.getX(a) - p.getX(b), p.getY(a) - p.getY(b), p.getZ(a) - p.getZ(b)) < 1e-4) { const v = [n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)], l = Math.hypot(...v) || 1; n.setXYZ(a, v[0] / l, v[1] / l, v[2] / l); n.setXYZ(b, v[0] / l, v[1] / l, v[2] / l); } } return g; };
  const push = (g, f) => { const p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setXYZ(k, ...at(...f(p.getX(k) / U, GROUND - p.getY(k) / U, MID - p.getZ(k) / U))); g.computeVertexNormals(); return seam(g); };
  /* level slices stacked up: rows are [py, front px, back px, half width, middle x]; the join runs down the back */
  const loft = (R, nu, nv, pow, col = white) => patch(nu, nv, (u, v) => { const [py, a, b, w, xc = 0] = path(R.map(r => r.length > 4 ? r : [...r, 0]), v), t = u * 6.28319 - 1.5708, c = Math.cos(t), s = Math.sin(t), k = 2 / pow; return at(xc + Math.sign(c) * Math.abs(c) ** k * Math.max(0, w), py, (a + b) / 2 - Math.sign(s) * Math.abs(s) ** k * Math.max(0, (b - a) / 2)); }, col, { wrap: true });
  const mid = c => (x, y, z) => [x - c[0], 0, z - c[2]];

  /* ---- the head: hair drawn back, a straight nose, paint across the eyes ---- */
  const HD = [[74, 958, 972, 2], [76, 938, 992, 20], [82, 916, 1008, 32], [92, 903, 1026, 45], [104, 893, 1038, 56], [118, 889.5, 1047, 63], [132, 888.5, 1051, 67], [146, 885.5, 1055, 69], [160, 884, 1058, 69], [174, 887, 1059, 68], [188, 890, 1058, 66], [202, 890, 1054, 63], [214, 890, 1048, 58.5], [224, 888.5, 1040, 54], [234, 888.5, 1030, 49], [244, 890.5, 1019, 44], [254, 892, 1012, 38], [261, 897, 1000, 29], [265, 910, 980, 17], [266, 935, 950, 1]];
  const neckW = 38.5;
  const head = skin('head', push(face(loft(HD, 150, 170, 2.05), (x, y, z) => [x, 0, z]), (x, py, px) => {
    const m = Math.abs(x), s = Math.sign(x), f = step(985, 915, px); let z = px, X = x;
    /* below the jaw line it is throat, not cheek */
    const jaw = 263 - (px - 898) * 0.72, under = step(-7, 13, py - jaw) * step(925, 962, px) * step(1000, 990, px); X = s * mix(m, Math.min(m, neckW * Math.sqrt(Math.max(0, 1 - ((px - 975) / 60) ** 2)) + 4), under);
    /* cheeks fall straight in front of the ears, the temples dip */
    X -= s * 4 * G(px - 925, 22) * G(py - 214, 20); X -= s * 2.5 * G(px - 925, 18) * G(py - 158, 14); X += s * 2.4 * G(px - 918, 16) * G(py - 192, 11);
    if (f > 0) {
      const ridge = path([[0], [1.8], [5], [10], [15], [16.5], [11.5], [0]], (py - 176) / 39)[0], on = step(174, 178, py) * step(217, 212, py), wide = mix(5.5, 11, step(182, 206, py));
      z -= on * ridge * Math.exp(-((m / wide) ** 2)) * f; z -= 6.5 * G(m - 10, 4.6) * G(py - 208, 4.6) * f; z += 5 * G(m - 5.5, 2.6) * G(py - 213.5, 1.8) * f;   // the nose, its wings and nostrils
      z += 7.5 * G(m - 25, 15) * G(py - 177, 8.5) * f; z -= 4.4 * G(m - 25.5, 9.5) * G(py - 177.5, 5) * f; z -= 0.8 * G(m - 25, 11) * G(py - 171.5, 1.3) * f; z -= 2.6 * G(m - 24, 16) * G(py - 163, 5) * f;   // sockets, eyes, lids, brows
      z += 2.2 * m / 24 * G(m - 24, 10) * G(py - 230, 14) * f; z -= 3.6 * G(m, 15) * G(py - 225.5, 3.2) * f; z -= 4.2 * G(m, 13) * G(py - 235, 3.6) * f; z += 1.7 * G(m, 20) * G(py - 230.3, 1.4) * f; z += 1.6 * G(m, 16) * G(py - 242, 3) * f; z -= 1.4 * G(m, 14) * G(py - 252, 6) * f; z += 0.9 * G(m, 2.6) * G(py - 219, 4) * f;   // lips and chin
    }
    /* hair: fine combed ridges, a rolled edge along the hairline, braids that stand out above the ears */
    const hair = Math.max(step(121, 116, py + m * 0.05 - m * m * 0.0), step(926, 946, px) * step(212, 200, py + (px < 990 ? 20 : 0)), step(991, 1000, px) * step(238, 226, py)); { const r = Math.hypot(X, z - 972) || 1, h = hair * (0.35 * Math.sin((py * 0.9 + (px - 900) * 0.18) * 1.3 + 2 * n3(px * 0.06, py * 0.06, x * 0.05)) * step(1045, 1010, px) + 1.6 * G(py - (134 + (px - 960) * 0.27), 9) * step(945, 965, px)); X += X / r * h; z += (z - 972) / r * h; }
    return [X, py, z];
  }), 'head', 2.1); void head;
  /* the neck runs down into the collar */
  skin('head', face(loft([[232, 940, 1009, 36], [252, 934, 1011, 38], [272, 933, 1014, 38.5], [296, 930, 1020, 42], [312, 928, 1024, 46]], 40, 16, 2), mid(at(0, 0, 975))), 'neck', 1.1);
  both((s) => {
    /* ears */
    skin('head', push(tube([row(979, 166, s * 64, 3, 7), row(980, 170, s * 66, 6, 12), row(979, 182, s * 67, 7, 14), row(975, 196, s * 65, 6.5, 12), row(969, 208, s * 61, 5.5, 8), row(966, 214, s * 58, 2, 3)], 28, 26, { col: white }), (x, py, px) => { const o = Math.abs(x) - 66, d = Math.hypot((px - 978) / 10, (py - 184) / 14); return [x - s * (o > 0 ? 5 * step(1, 0.3, d) : 0) - s * Math.max(0, (px - 978)) * -0.25, py, px]; }), 'head', 2);
    /* loose strands by the ears and at the nape */
    for (const [P, r] of [[[[930, 128, 52], [945, 165, 62], [952, 200, 64], [954, 236, 58], [957, 262, 55]], 1.5], [[[934, 130, 54], [950, 170, 66], [956, 208, 67], [954, 246, 62]], 1.1], [[[990, 208, 58], [996, 226, 52], [990, 244, 48], [986, 254, 47]], 1], [[[925, 124, 48], [938, 150, 60], [950, 184, 67], [960, 222, 65], [952, 252, 60]], 0.8]]) own('head', tube(P.map(([px, py, x], i) => row(px, py, s * (x + 2), r * (i === P.length - 1 ? 0.3 : 1))), 6, 26, { col: (a, v) => blend(0x6a2410, 0x2c0d06, n3(a, v * 6) * 0.8) }));
  });
  /* short flyaway hairs over the crown */
  for (let i = 0; i < 46; i++) { const h = k => n3(i * 7.31, k * 3.7), u = h(1) * 2 - 1, v = h(2), px = mix(905, 1040, v), py = mix(96, 104, v) - 26 * Math.sin(Math.min(1, v * 1.1) * 2.6) * Math.sqrt(1 - u * u * 0.8) + 14 * u * u + 1, x = u * 46; own('head', tube([row(px, py + 3, x, 0.7), row(px + 7, py - 1 - 3 * h(3), x + 3 * (h(4) - 0.5), 0.55), row(px + 15, py + 1 - 3 * h(5), x + 8 * (h(6) - 0.5), 0.2)], 4, 6, { col: 0x5c1f0e })); }

  /* ---- the vest ---- */
  const CH = TRUNK;
  skin('chest', push(face(loft(CH, 130, 130, 2.35), mid(at(0, 0, 960))), (x, py, px) => {
    const m = Math.abs(x), s = Math.sign(x), f = step(930, 880, px); let X = x, z = px;
    X -= s * 7 * step(112, 124, m) * G(py - 372, 46) * G(px - 1000, 60);   // the armholes cut in a little
    z += 5 * G(m, 26) * G(py - 440, 60) * f; z -= 2 * G(m, 3.5) * step(318, 326, py) * f;   // the closing strip down the front
    for (const y of [334, 384, 439, 498, 557]) z -= 3 * step(41, 38, m) * step(8, 6, Math.abs(py - y)) * f;   // five buckles
    { const cx = mix(98, 111, step(300, 400, py)), w = step(17, 14, Math.abs(m - cx)) * step(404, 398, py) * step(292, 300, py); z -= 3 * w * f; }   // shoulder straps
    const d = Math.hypot(X, z - 960) || 1, w = 1.3 * (fbm(x * 0.03 + 4, py * 0.05, px * 0.03) - 0.5) + 1.6 * Math.sin(py * 0.24 + x * 0.02) * step(490, 560, py) * step(60, 100, m); return [X + X / d * w, py, z + (z - 960) / d * w];
  }), 'vest', 1.15);
  /* a stiff standing collar, open at the throat */
  skin('chest', face(patch(80, 14, (u, v) => { const a = mix(0.2, 6.083, u), c = Math.cos(a), s = Math.sin(a), k = (1 + c) / 2, r = mix(1, 1.12, v), top = 249 + 24 * k ** 1.5, y = mix(top, 304 + 6 * k, v); return at(s * 47 * r, y, 973 - c * (c > 0 ? 45 : 44) * r + 6 * k * v * -1); }, white), mid(at(0, 0, 973))), 'collar', 1.2);
  own('chest', face(patch(60, 6, (u, v) => { const a = mix(0.22, 6.063, u), c = Math.cos(a), s = Math.sin(a), k = (1 + c) / 2; return at(s * 44.5, mix(250 + 24 * k ** 1.5, 290, v), 973 - c * 42.5); }, 0x1c090a), (x, y, z) => [-x, 0, -z]));

  /* ---- the scarf, three loose turns round the neck ---- */
  const turn = (A, fr, bk, ys, yf, yb, ra, rb, seed, k) => { const P = Array.from({ length: 33 }, (_, i) => { const a = i / 32 * 6.28319 + 3.14159, c = Math.cos(a), s = Math.sin(a), y = c > 0 ? mix(ys, yf, c ** 1.3) : mix(ys, yb, (-c) ** 1.4), w = 4 * Math.sin(a * 3 + seed); return row(c > 0 ? 985 - (985 - fr) * c : 985 + (bk - 985) * -c, y + w, s * (A + 2 * Math.sin(a * 5 + seed * 2)), ra, rb); });
    skin('chest', seam(tube(P, 30, 150, { col: [1, 0.62, 0.6], side: [0, 1, 0], turn: 3.1, bump: (a, v) => { const e = v * 6.28319; return 0.2 * Math.sin(a * 3 + Math.sin(e * 2 + seed) * 1.6 + e) + 0.12 * Math.sin(a * 5 - e * 3 + seed) + 0.25 * (n3(Math.cos(a) * 1.4 + 7, v * 22, seed) - 0.5); } })), 'scarf', k); };
  turn(66, 922, 1040, 272, 296, 276, 15, 11, 1.3, 1); turn(88, 903, 1062, 283, 318, 300, 18, 12, 4.1, 1); turn(101, 893, 1074, 296, 342, 326, 19, 9.5, 2.2, 1);

  /* ---- belts and the skirt of the vest ---- */
  const SK = [[566, 872, 1036, 102], [570, 856, 1043, 118], [576, 852, 1047, 126], [600, 851, 1048, 128], [622, 853, 1050, 130], [645, 857, 1055, 136], [672, 860, 1062, 144], [694, 861, 1066, 149]];
  skin('body', push(face(loft(SK, 130, 60, 2.3), mid(at(0, 0, 955))), (x, py, px) => {
    const m = Math.abs(x), f = step(935, 885, px), t = step(640, 694, py); let z = px, X = x, y = py; y += t * f * 40 * step(150, 20, m); const d = Math.hypot(x, px - 955) || 1; let h = 0;
    h += 4 * step(574, 578, py) * step(612, 606, py); h += 3 * step(17, 14, Math.abs(py - mix(645, 625, f * 0 + step(-140, 140, x) * -1 + 1))) * 0; h += 2.6 * Math.sin(Math.atan2(x, 955 - px) * 11) * t * 0.8;
    X += x / d * h; z += (px - 955) / d * h; z -= 5 * f * step(33, 30, m) * step(29, 26, Math.abs(py - 605)) * step(17, 20, Math.max(m - 3, Math.abs(py - 605)));   // the big square buckle
    return [X, y, z];
  }), 'skirt', 1.1);
  own('body', face(loft([[620, 862, 1046, 128], [660, 868, 1054, 136], [694, 872, 1058, 141]], 60, 6, 2.3, 0x1b0808), (x, y, z) => [-x, 0, -z]));   // the lining
  /* the strap end that hangs from the buckle, with its fox-head tip */
  skin('body', push(face(patch(16, 40, (u, v) => { const X = mix(61, 89, u), y = mix(622, 757, v); return at(X, y, 846 + 10 * (X / 90) ** 2 + 4 * v); }, white), () => [0, 0, 1]), (x, py, px) => { const e = Math.min(x - 61, 89 - x); return [py > 726 ? 75 + (x - 75) * Math.sqrt(Math.max(0, 1 - ((py - 726) / 32) ** 2)) * 1.12 : x, py, px - 2.5 * step(0, 4, e) - 3 * step(724, 730, py) * step(0, 6, e)]; }), 'strap', 1.3);
  /* pouch on her left hip */
  { const L = (a, v) => blend(blend(0x1a110c, 0x3c2a1c, n3(a * 2, v * 8)), 0x5a4028, G(v - 0.42, 0.025) + G(v - 0.06, 0.03)); own('body', tube([row(985, 648, 156, 4, 14), row(985, 652, 158, 12, 21), row(985, 684, 164, 15, 23), row(985, 688, 166, 13, 22), row(985, 725, 170, 16, 23), row(985, 742, 171, 13, 21), row(985, 746, 171, 3, 10)], 24, 26, { col: L, pow: 4, bump: (a, v) => v < 0.4 ? 0.12 : 0 })); }
  /* seat of the trousers */
  skin('body', push(face(loft([[636, 886, 1042, 122], [680, 882, 1056, 139], [720, 882, 1062, 146], [756, 884, 1062, 149], [786, 888, 1052, 147], [806, 898, 1040, 132], [818, 920, 1020, 92], [822, 960, 985, 20]], 90, 44, 2.25), mid(at(0, 0, 970))), (x, py, px) => { const m = Math.abs(x), b = step(985, 1030, px), f = step(930, 890, px); return [x, py + 0, px - 8 * G(m, 9) * step(742, 800, py) * b + 7 * G(m, 12) * step(760, 806, py) * f]; }), 'seat', 0.9);

  /* ---- arms ---- */
  both((s, e) => {
    skin('arm' + e, tube([row(1006, 298, s * 104, 6, 12), row(1006, 305, s * 116, 21, 30), row(1007, 322, s * 137, 33, 43), row(1008, 352, s * 149, 35.5, 50), row(1010, 400, s * 154, 33, 48.5), row(1011, 440, s * 157, 32, 43.5), row(1013, 480, s * 167, 32.5, 39), row(1015, 520, s * 182, 32.5, 35.5), row(1010, 555, s * 193, 34, 38), row(1006, 582, s * 199, 33, 35), row(1004, 598, s * 203, 14, 14)], 48, 60, { col: white, bump: (a, v) => 0.05 * G(v - 0.52, 0.12) * Math.max(0, Math.sin(a)) - 0.04 * G(v - 0.33, 0.05) * Math.abs(Math.cos(a)) + 0.04 * G(v - 0.88, 0.05) * Math.max(0, -Math.sin(a)) }), 'arm', 1.15);
    /* wrapped leather under a steel plate */
    const FO = [row(1006, 552, s * 196, 26, 28), row(1002, 562, s * 199, 38, 42), row(995, 600, s * 208, 38.5, 43), row(978, 650, s * 222, 33, 37), row(960, 698, s * 235, 28.5, 31), row(953, 718, s * 239, 28, 30), row(950, 724, s * 240, 19, 22)];
    skin('fore' + e, tube(FO, 44, 60, { col: white, bump: (a, v) => 0.03 * Math.sin(v * 46 + a) * step(0.1, 0.2, v) }), 'fore', 1.2);
    const plate = (u, v) => { const [x, y, z, a, b] = path(FO.slice(1, 6), v), t = mix(-1.5, 1.5, u), k = 1.1 + 0.03 * (Math.abs(u - 0.5) > 0.46 ? 1 : 0) + (v < 0.07 || v > 0.93 ? 0.09 : 0) + 0.05 * G(u - 0.5, 0.02), drop = (v < 0.12 ? 1 - v / 0.12 : 0) * -0.013 * Math.cos(t); return [x + s * Math.cos(t) * a * k, y - drop * 1 + (v < 0.12 ? 0.012 * Math.cos(t) : 0), z + Math.sin(t) * b * k]; };
    { const g = patch(36, 44, plate, white); face(g, () => [s, 0, 0]); g.userData.w = 1.25; sheets.push({ p: 'fore' + e, g, group: 'fore' }); parts['fore' + e + '_m'].push(g); }
    /* the gloved hand, closed round whatever it holds */
    skin('fore' + e, tube([row(951, 706, s * 239, 20, 23), row(946, 726, s * 241, 23, 29), row(938, 752, s * 246, 21, 37), row(933, 778, s * 250, 17, 38), row(931, 794, s * 250, 13, 35), row(931, 800, s * 249, 5, 24)], 30, 30, { col: white, bump: (a, v) => 0.06 * G(v - 0.86, 0.06) * Math.sin(a * 1) ** 2 }), 'fore', 1.3);
    [[904, -1], [922, 3], [940, 1], [957, -5]].forEach(([px, d]) => skin('fore' + e, tube([row(px + 2, 782, s * 250, 9.5), row(px, 799 + d, s * 250, 9.6), row(px, 814 + d, s * 243, 8.8), row(px, 821 + d, s * 230, 8.2), row(px, 815 + d, s * 217, 7.6), row(px + 1, 803 + d, s * 213, 6.4), row(px + 1, 797 + d, s * 214, 2)], 12, 24, { col: white, side: [0, 0, 1], bump: (a, v) => 0.08 * G(v - 0.3, 0.05) + 0.06 * G(v - 0.62, 0.05) }), 'fing', 1.4));
    skin('fore' + e, tube([row(934, 738, s * 232, 12), row(921, 756, s * 221, 11.5), row(912, 775, s * 212, 10), row(913, 792, s * 209, 8.6), row(920, 804, s * 211, 6.5), row(923, 808, s * 212, 2)], 14, 22, { col: white, side: [0, 0, 1] }), 'thumb', 1.4);

    /* ---- legs ---- */
    skin('leg' + e, tube([row(968, 742, s * 76, 30, 44), row(968, 758, s * 77, 62, 78), row(967, 784, s * 78, 71, 84), row(962, 820, s * 80, 71, 79), row(959, 862, s * 83, 66.5, 73), row(960, 905, s * 85, 60.5, 67), row(962, 950, s * 87, 55, 61), row(964, 990, s * 90, 52, 58), row(967, 1022, s * 93, 49, 54), row(970, 1046, s * 95, 42, 46), row(972, 1062, s * 96, 16, 18)], 48, 70, { col: white, bump: (a, v) => 0.03 * (fbm(Math.cos(a) * 1.4, v * 9, Math.sin(a) * 1.4 + s) - 0.5) + 0.025 * Math.sin(v * 70 + a * 1.4) * step(0.6, 0.8, v) }), 'leg', 0.95);
    const BT = [[1012, 936, 1008, 30, 94], [1022, 922, 1025, 45, 95], [1050, 918, 1031, 50, 97], [1080, 926, 1040, 50, 100], [1100, 933, 1048, 50, 102], [1106, 933, 1052, 51.5, 102.5], [1130, 940, 1054, 51, 104], [1165, 948, 1055, 49, 105], [1205, 953, 1052, 44.5, 107], [1245, 957, 1046, 36.5, 110], [1275, 961, 1045, 35.5, 112], [1300, 958, 1046, 36, 114], [1322, 944, 1048, 36.5, 112], [1342, 921, 1051, 38, 108], [1358, 888, 1053, 40.5, 105], [1372, 862, 1054, 43, 104], [1385, 853, 1055, 44, 104], [1390, 850, 1056, 47, 104], [1409, 849, 1056, 47, 104], [1412, 853, 1053, 44, 104], [1412.4, 930, 975, 5, 104]];
    skin('shin' + e, push(face(loft(BT.map(r => [r[0], r[1], r[2], r[3], s * r[4]]), 70, 110, 2.3), mid(at(s * 104, 0, 980))), (x, py, px) => { const k = step(1312, 1368, py) * (1012 - px), d = px - 990; let h = 0; h += 2.4 * step(13, 10, Math.abs(py - 1157)) + 2.2 * step(10, 7, Math.abs(py - 1290)) + 2 * step(1096, 1103, py) * step(1116, 1110, py); h += 1.4 * Math.sin(py * 0.19 + x * 0.02) * step(1215, 1240, py) * step(1330, 1300, py); const r = Math.hypot(x - s * 106, d) || 1; let X = x + (x - s * 106) / r * h, z = px + d / r * h, y = py; if (py > 1400 && px > 985 && px < 1000) y -= 7; return [X + s * k * 0.25, y - 6 * step(885, 850, px) * step(1400, 1412, py), z]; }), 'boot', 1.05);
    /* the knee plate, two pieces, riveted to straps */
    const pad = (R, y0, y1, k) => { const g = patch(40, 26, (u, v) => { const [py, f, b, w] = path(R, v), t = (u * 2 - 1) * 1.5, c = Math.cos(t), q = Math.abs(u * 2 - 1); return at(s * 97 + w * Math.sin(t) + s * 0, py + q * mix(y0, y1, v), b - (b - f) * c - 4 * G(u - 0.5, 0.03) * k); }, white); face(g, () => [0, 0, 1]); g.userData.w = 1.25; sheets.push({ p: 'shin' + e, g, group: 'knee' }); parts['shin' + e + '_m'].push(g); };
    pad([[984, 894, 958, 52], [992, 901, 960, 54], [1008, 902, 962, 55], [1016, 903, 963, 54]], 14, 12, 0); pad([[1088, 915, 973, 52], [1100, 918, 976, 52], [1114, 926, 976, 46], [1129, 934, 974, 38]], -18, -40, 0.4); pad([[1008, 899, 962, 55], [1030, 896, 965, 57], [1056, 899, 968, 58], [1082, 911, 971, 53], [1102, 922, 973, 46]], 6, -24, 1);
  });

  atlas(sheets.map(o => o.g), SIZE); if (forBake) return sheets;
  const done = {}, piv = k => { k = k.replace('_m', ''); const q = PIVOT[k] || PIVOT[k.replace(/[LR]$/, '')]; return k.endsWith('R') ? [-q[0], q[1], q[2]] : q; }, join = new Pile(); for (const k of Object.keys(parts)) if (parts[k].length) { done[k] = join.one(parts[k]); const q = piv(k); done[k].translate(-q[0], -q[1], -q[2]); }
  done.pivot = piv; return done;
}
