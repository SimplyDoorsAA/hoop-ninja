/* The Burrower's shape: a hump-backed digger with a star of pink feelers for a nose, spade claws and a row of bone studs down its spine.
   All numbers are places in its picture (px across in the view of its left side, py down, x out from its middle), turned into metres here.
   Its skin is read off that picture; feelers, teeth, claws, studs, mane and the inside of the mouth are made in code. */
import * as T from './three.module.min.js';
import { patch, tube, Pile, fbm, n3, G, mix, step, path, blend, atlas, plain } from './sculpt.js';

export const U = 0.0025, MID = 985, GROUND = 996, SIZE = 1280;
const LOD = 0.72, at = (x, py, px) => [x * U, (GROUND - py) * U, (MID - px) * U], row = (px, py, x, a, b) => [...at(x, py, px), a * U, (b ?? a) * U];
export const PIVOT = { body: at(0, 800, 1080), head: at(0, 735, 835), jaw: at(0, 790, 712), starA: at(0, 738, 604), starB: at(0, 738, 604), eyes: at(0, 735, 835), arm: at(118, 700, 925), fore: at(180, 852, 968), leg: at(100, 730, 1235), shin: at(118, 872, 1185), tail: at(0, 800, 1325) };

export function burrowShapes(forBake) {
  const names = ['body', 'head', 'jaw', 'starA', 'starB', 'eyes', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR', 'tail'], parts = {}, sheets = []; for (const k of names) parts[k] = [];
  const L = n => Math.max(4, Math.round(n * LOD)), T2 = (P, nu, nv, o) => tube(P, L(nu), L(nv), o), P2 = (nu, nv, ...r) => patch(L(nu), L(nv), ...r);
  const skin = (p, g, group, w = 1) => { g.userData.w = w; sheets.push({ p, g, group }); parts[p].push(g); return g; }, own = (p, g) => { plain(g, SIZE); parts[p].push(g); return g; }, white = () => [1, 1, 1], both = f => { for (const s of [1, -1]) f(s, s > 0 ? 'L' : 'R'); };
  const push = (g, f) => { const p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setXYZ(k, ...at(...f(p.getX(k) / U, GROUND - p.getY(k) / U, MID - p.getZ(k) / U))); g.computeVertexNormals(); const [nu, nv] = g.userData.grid, n = g.attributes.normal, w = nu + 1; for (let j = 0; j <= nv; j++) { const a = j * w, b = a + nu; const v = [n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)], l = Math.hypot(...v) || 1; n.setXYZ(a, v[0] / l, v[1] / l, v[2] / l); n.setXYZ(b, v[0] / l, v[1] / l, v[2] / l); } return g; };
  const horn = (a, v) => blend(blend(0x4a3520, 0xa88f5e, step(0, 0.35, v)), 0xe2d2a4, step(0.45, 1, v) * (0.7 + 0.3 * n3(a * 3, v * 4)));
  const lumps = (n, k, q = 0.1) => (a, v) => (fbm(Math.cos(a) * 1.6 + n, v * k, Math.sin(a) * 1.6) - 0.5) * q;

  /* ---- the great humped trunk ---- */
  const TR = [[782, 690, 800, 40], [795, 640, 850, 88], [830, 604, 880, 118], [870, 588, 894, 136], [910, 576, 904, 148], [960, 571, 912, 156], [1010, 573, 920, 160], [1060, 579, 926, 164], [1110, 591, 920, 165], [1150, 604, 907, 161], [1200, 627, 894, 152], [1250, 657, 884, 139], [1290, 692, 876, 122], [1318, 730, 868, 96], [1334, 770, 852, 60], [1340, 810, 812, 2]];
  const trunk = skin('body', push(T2(TR.map(([px, a, b, w]) => row(px, (a + b) / 2, 0, w, (b - a) / 2)), 84, 120, { col: white, pow: 2.15 }), (x, py, px) => { const m = Math.abs(x), s = Math.sign(x), side = step(60, 130, m); let X = x, y = py;
    X += s * 7 * Math.sin((px - 1000 + (py - 740) * 0.28) * 0.21) * side * step(985, 1010, px) * step(1165, 1140, px) * step(640, 700, py) * step(880, 830, py);   /* ribs under the hide */
    y -= 5 * G(m, 20) * step(900, 940, px) * step(700, 640, py); const f = 5 * Math.sin(px * 0.24 + Math.sin(py * 0.02) * 2) * step(875, 850, px); X += s * f * Math.min(1, m / 60); y += (py < 740 ? -1 : 1) * f * step(80, 20, m) * 0.8;
    const n = (fbm(x * 0.03 + 5, py * 0.03, px * 0.03) - 0.5) * 9; return [X + s * n, y + n * 0.6, px]; }), 'body', 1);
  /* bone studs down the spine */
  for (const [px, py, r] of [[927, 566, 10], [985, 568, 12], [1035, 573, 14], [1082, 581, 15], [1130, 593, 14], [1170, 608, 13], [1208, 626, 11.5], [1242, 648, 10], [1273, 675, 8.5], [1299, 702, 7], [1317, 730, 5.5]]) { const k = r / 14, t = step(1100, 1320, px), nx = t * 0.8, ny = 1; own('body', T2([row(px - nx * 12, py + 16, 0, r * 1.5, r * 1.7), row(px, py + 8, 0, r * 1.35, r * 1.6), row(px + 1, py + 3, 0, r, r * 1.25), row(px + 5 * k + nx * 3, py - 5 * ny * k, 0, r * 0.62, r * 0.8), row(px + 10 * k + nx * 7, py - 12 * ny * k, 0, r * 0.12, r * 0.15)], 12, 10, { col: (a, v) => horn(a, v) })); }
  /* the filthy mane across its shoulders */
  { const p = trunk.attributes.position, n = trunk.attributes.normal, V = []; for (let k = 0; k < p.count; k++) { const px = MID - p.getZ(k) / U, py = GROUND - p.getY(k) / U; if (px > 815 && px < 1075 && n.getY(k) > 0.42 && py < 690) V.push(k); }
    const N = 250; for (let i = 0; i < N; i++) { const k = V[Math.floor(n3(i * 7.7, 3.1) * 0.999 * V.length + i * 37) % V.length], b = [p.getX(k), p.getY(k), p.getZ(k)], q = [n.getX(k), n.getY(k), n.getZ(k)], h = (a, c) => n3(i * 3.3 + a, c), l = (0.05 + 0.1 * h(1, 7)) * (1 - 0.35 * step(1000, 1075, MID - b[2] / U)), back = 0.35 + 0.8 * h(5, 2), out = (h(9, 4) - 0.5) * 0.9, tone = 0.012 + 0.03 * h(2, 8);
      own('body', patch(1, 3, (u, v) => { const w = (u - 0.5) * 0.008 * (1 - v * 0.92), d = l * v, sag = l * 0.55 * v * v; return [b[0] + q[0] * (d - 0.012) + w + out * d * 0.5, b[1] + q[1] * (d * 0.8 - 0.01) - sag * 0.5, b[2] + q[2] * d - back * d - w * 0.5]; }, (u, v) => [tone * (1 + v * 1.5), tone * (0.86 + v * 1.3), tone * (0.72 + v)])); } }

  /* ---- head: a long blunt snout, split by the mouth ---- */
  const HD = [[600, 714, 764, 27], [612, 706, 768, 34], [626, 700, 769, 38], [640, 690, 768, 43], [655, 679, 768, 51], [670, 667, 772, 62], [686, 656, 784, 76], [702, 646, 806, 88], [718, 639, 830, 96], [738, 632, 846, 103], [762, 626, 852, 107], [785, 620, 858, 110], [808, 612, 866, 115], [832, 607, 870, 118], [852, 625, 855, 104], [868, 690, 790, 50], [870, 738, 742, 1]];
  skin('head', push(T2(HD.map(([px, a, b, w]) => row(px, (a + b) / 2, 0, w, (b - a) / 2)), 96, 118, { col: white, pow: 2.2 }), (x, py, px) => { const m = Math.abs(x), s = Math.sign(x); let X = x, y = py, z = px;
    const eye = G(px - 688, 15) * G(py - 710, 12) * step(35, 55, m), brow = G(px - 690, 26) * G(py - 690, 9) * step(30, 60, m), cheek = G(px - 735, 32) * G(py - 728, 17) * step(50, 80, m), hol = G(px - 725, 34) * G(py - 762, 15) * step(50, 80, m), ear = G(px - 772, 6) * G(py - 693, 8) * step(60, 85, m);
    X += s * (-eye * 17 + brow * 8 + cheek * 7 - hol * 8 - ear * 14); const ring = 2.6 * Math.sin(px * 0.42) * step(672, 655, px) * step(766, 750, py) + 4.5 * Math.sin(px * 0.25) * step(772, 790, px); X += s * ring * Math.min(1, m / 25); y += (py < 735 ? -1 : 1) * ring * step(50, 10, m);
    const n = (fbm(x * 0.05 + 2, py * 0.05, px * 0.05) - 0.5) * 5; return [X + s * n, y + n * 0.6, z]; }), 'head', 1.7);
  const nose = skin('head', push(T2([row(618, 737, 0, 31, 30), row(604, 738, 0, 36, 33), row(594, 739, 0, 34, 32), row(588, 740, 0, 28, 27), row(585, 740, 0, 18, 18), row(584, 740, 0, 1, 1)], 44, 30, { col: white }), (x, py, px) => { const m = Math.abs(x), h = G(m - 14.5, 7.5) * G(py - 741, 9.5) * step(596, 588, px); return [x, py, px + h * 15 - 4 * G(m - 14.5, 14) * G(py - 728, 6) * step(596, 588, px)]; }), 'nose', 1.8);
  own('head', P2(14, 8, (u, v) => { const a = u * 2 - 1; return at(a * mix(30, 62, v), 771 + 16 * v * v + 5 * (1 - v) * a * a, mix(612, 690, v)); }, (u, v) => blend(0x6a1a18, 0x140304, v * 1.5)));   /* roof of the mouth */
  own('head', T2([row(690, 808, 0, 60, 34), row(696, 808, 0, 52, 30), row(708, 806, 0, 34, 20), row(712, 805, 0, 1, 1)], 26, 8, { col: (a, v) => blend(0x3a0a0a, 0x050101, v * 2.2) }));   /* the throat */
  own('head', T2(Array.from({ length: 15 }, (_, k) => { const a = k / 14 * 2 - 1; return row(613 + a * a * 66, 769 + a * a * 9, a * 58, 6, 5.5); }), 8, 40, { col: (a, v) => blend(0x7c2a26, 0x3a0d0e, n3(a * 3, v * 40)), side: [0, 1, 0], bump: (a, v) => 0.2 * Math.sin(v * 80) }));
  const tooth = (p, x, py, px, l, r, d, lean = 0) => own(p, T2([row(px + 2, py - d * 5, x, r), row(px, py + d * l * 0.35, x, r * 0.95), row(px + lean * 0.5, py + d * l * 0.75, x * 0.98, r * 0.55), row(px + lean, py + d * l, x * 0.96, 0.4)], 8, 7, { col: (a, v) => blend(blend(0x7a2018, 0xa89058, step(0.05, 0.4, v)), 0xe4d6a6, v) }));
  both(s => { for (const [x, l, r] of [[6, 14, 3], [14, 20, 4], [23, 24, 4.4], [31, 15, 3.6], [38, 17, 3.8], [45, 12, 3.4], [51, 10, 3.2]]) tooth('head', s * x, 770 + (x / 58) ** 2 * 9, 612 + (x / 58) ** 2 * 66, l, r, 1, 3);
    for (const [x, l, r] of [[7, 22, 4.6], [17, 26, 4.8], [27, 22, 4.4], [35, 19, 4], [42, 15, 3.6], [48, 11, 3.2]]) tooth('jaw', s * x, 836 - (x / 52) ** 2 * 32, 659 + (x / 52) ** 2 * 34, l, r, -1, -9);
    /* whiskers */
    for (const [py, px, dx, dy] of [[735, 628, 34, 16], [744, 640, 36, 22], [728, 645, 40, 4]]) own('head', patch(1, 4, (u, v) => at(s * (40 + dx * v), py + dy * v * v + (u - 0.5) * 1.6 * (1 - v), px + 14 * v * v), () => [0.5, 0.42, 0.32]));
  });
  own('eyes', T2([row(686, 710, 0, 0.1, 0.1), row(686, 710, 0, 0.1, 0.1)], 4, 4, { col: 0xff3018 }));
  both(s => own('eyes', T2([row(685, 700, s * 63, 0.2), row(685, 703, s * 64, 7.5), row(685, 710, s * 64, 9.6), row(685, 717, s * 64, 7.5), row(685, 720, s * 63, 0.2)], 14, 12, { col: (a, v) => { const f = Math.max(0, s * Math.cos(a)) * 0.8 + Math.max(0, Math.sin(-a)) * 0.0, d = Math.hypot((v - 0.5) * 2.2, Math.sin(a) - 0.25); return blend([1.6, 0.42, 0.25], [0.42, 0.02, 0.015], step(0.1, 0.75, d)); } })));

  /* ---- the star: ten pink feelers in two sets, so they can twitch against each other ---- */
  both(s => [[24, 716, 38, 686, 562], [33, 726, 69, 716, 552], [35, 744, 77, 758, 568], [30, 760, 58, 789, 577], [18, 768, 29, 799, 590], [9, 712, 13, 690, 574]].forEach(([bx, by, tx, ty, tz], i) => { const r = i === 5 ? 4 : 7.4, P = t => [mix(bx, tx, t), mix(by, ty, t) + 3 * Math.sin(t * 3), mix(602, tz, t ** 1.4)]; own(i % 2 ? 'starB' : 'starA', T2([0, 0.14, 0.4, 0.7, 0.92, 1].map((t, k) => { const q = P(t); return row(q[2], q[1], s * q[0], r * [1.35, 1.05, 0.78, 0.6, 0.5, 0.1][k]); }), 10, 18, { side: [0, 1, 0.3], col: (a, v) => blend(blend(0x9c3c40, 0xd9777a, step(0, 0.5, v)), 0xf4bcae, step(0.6, 1, v)), bump: (a, v) => 0.09 * Math.sin(v * 44) * (1 - v) })); }));

  /* ---- the hanging jaw, wet with blood ---- */
  const J = [[0, 846, 657, 13, 12], [18, 844, 660, 13, 12], [33, 834, 670, 13, 13], [44, 820, 684, 13, 15], [53, 804, 702, 13, 18], [62, 792, 722, 12, 20], [66, 786, 742, 9, 16]], bow = [...J.slice(1).reverse().map(q => [-q[0], ...q.slice(1)]), ...J];
  skin('jaw', T2(bow.map(([x, py, px, a, b]) => row(px, py, x, b, a)), 30, 90, { col: white, side: [0, 1, 0], bump: (a, v) => (n3(Math.cos(a) * 2, v * 18, Math.sin(a) * 2) - 0.5) * 0.14 }), 'jaw', 1.6);
  skin('jaw', T2([row(653, 850, 0, 2, 2), row(660, 849, 0, 28, 9), row(676, 845, 0, 42, 13), row(698, 838, 0, 56, 18), row(724, 832, 0, 70, 22), row(750, 826, 0, 72, 22), row(764, 822, 0, 40, 14)], 44, 24, { col: white, pow: 2.2, bump: lumps(3, 6, 0.12) }), 'jaw', 1.3);
  own('jaw', P2(18, 12, (u, v) => { const a = u * 2 - 1; return at(a * mix(26, 54, v), mix(838, 806, v) + 4 * (1 - a * a), mix(664, 716, v) + a * a * 22 * (1 - v)); }, (u, v) => blend(blend(0x8c1414, 0x4a0808, n3(u * 9, v * 9)), 0x120202, step(0.4, 1, v))));
  own('jaw', T2([row(712, 806, 0, 22, 8), row(690, 812, 0, 22, 8), row(674, 822, 0, 16, 6), row(666, 827, 0, 5, 3)], 14, 12, { col: (a, v) => blend(blend(0x3a0c0c, 0xa04444, v), 0x5a1818, G(Math.cos(a), 0.15) * 0.6) }));
  for (const [x, px, py, l, r] of [[-34, 672, 846, 26, 2.2], [16, 664, 855, 40, 2.6], [31, 676, 850, 18, 2]]) own('jaw', T2([row(px, py - 6, x, r * 1.6), row(px, py + l * 0.4, x, r * 0.6), row(px + 1, py + l * 0.85, x, r), row(px + 1, py + l, x, 0.2)], 7, 10, { col: 0x5a0808 }));

  /* ---- digging arms with spade claws ---- */
  const claw = (p, A, B, r, lift) => own(p, T2([0, 0.1, 0.35, 0.65, 0.88, 1].map((t, k) => row(mix(A[1], B[1], t), mix(A[0], B[0], t ** 1.5) - lift * Math.sin(t * 3.14) * 0.5, mix(A[2], B[2], t), r * [0.95, 1.05, 0.95, 0.68, 0.36, 0.04][k], r * [0.9, 1, 0.9, 0.62, 0.32, 0.04][k])), 14, 18, { side: [1, 0, 0], col: (a, v) => blend(horn(a, v), 0x5a4630, 0.35 * Math.max(0, Math.sin(a * 6 + v)) * (1 - v)), bump: a => 0.05 * Math.sin(a * 5) }));
  both((s, e) => {
    skin('arm' + e, T2([row(918, 628, s * 78, 24, 34), row(920, 650, s * 104, 52, 70), row(922, 690, s * 134, 62, 82), row(930, 735, s * 158, 60, 82), row(940, 780, s * 172, 54, 74), row(952, 818, s * 178, 47, 62), row(966, 848, s * 180, 40, 46), row(976, 868, s * 180, 26, 28), row(980, 878, s * 180, 2, 2)], 56, 54, { col: white, bump: (a, v) => lumps(s, 7)(a, v) + 0.03 * Math.sin(v * 46) * step(0.45, 0.7, v) }), 'arm', 1);
    skin('fore' + e, T2([row(1003, 850, s * 180, 3, 3), row(998, 852, s * 180, 20, 18), row(982, 858, s * 181, 36, 36), row(955, 868, s * 182, 43, 47), row(922, 885, s * 180, 44, 48), row(890, 908, s * 174, 43, 44), row(865, 932, s * 164, 45, 40), row(850, 955, s * 156, 40, 30), row(846, 970, s * 152, 6, 6)], 50, 46, { col: white, bump: (a, v) => lumps(s + 4, 8)(a, v) + 0.03 * Math.sin(v * 60) * step(0.6, 0.8, v) }), 'arm', 1.1);
    skin('fore' + e, T2([row(910, 978, s * 156, 4, 4), row(905, 974, s * 156, 36, 16), row(885, 966, s * 154, 50, 27), row(852, 960, s * 152, 57, 34), row(822, 963, s * 150, 60, 30), row(800, 970, s * 149, 56, 23), row(788, 976, s * 148, 40, 14), row(786, 978, s * 148, 2, 2)], 48, 32, { col: white, pow: 2.3, bump: (a, v) => lumps(s + 9, 5)(a, v) + 0.12 * Math.sin(Math.cos(a) * 9.4) * step(0.45, 0.9, v) * Math.max(0, -Math.sin(a) + 0.4) }), 'hand', 1.1);
    for (const [x, px, py, tx, tpx, tpy, r] of [[196, 812, 966, 197, 752, 999, 14], [146, 796, 958, 140, 712, 997, 15], [94, 808, 962, 76, 722, 990, 13.5]]) { skin('fore' + e, T2([row(px + 26, py - 3, s * x, r * 0.8), row(px + 10, py - 2, s * x, r * 1.35), row(px - 6, py + 1, s * x, r * 1.38), row(px - 13, py + 3, s * x, r * 1.05), row(px - 11, py + 3, s * x, r * 0.7)], 18, 12, { col: white }), 'hand', 1.1); claw('fore' + e, [py + 1, px, s * x], [tpy, tpx, s * tx], r, 26); }
  });
  /* ---- heavy haunches ---- */
  both((s, e) => {
    skin('leg' + e, T2([row(1242, 668, s * 62, 20, 30), row(1242, 690, s * 88, 46, 66), row(1242, 725, s * 108, 58, 88), row(1238, 770, s * 118, 60, 96), row(1226, 812, s * 121, 57, 88), row(1206, 848, s * 121, 51, 66), row(1190, 874, s * 120, 40, 44), row(1184, 892, s * 120, 18, 20), row(1183, 896, s * 120, 1, 1)], 56, 50, { col: white, bump: lumps(s + 7, 6, 0.08) }), 'leg', 0.95);
    skin('shin' + e, T2([row(1148, 860, s * 119, 3, 3), row(1155, 862, s * 119, 24, 24), row(1175, 870, s * 120, 40, 38), row(1205, 890, s * 121, 45, 46), row(1235, 915, s * 122, 45, 44), row(1254, 942, s * 122, 43, 38), row(1262, 966, s * 122, 38, 34), row(1262, 985, s * 122, 10, 10)], 44, 40, { col: white, bump: (a, v) => lumps(s + 9, 7, 0.09)(a, v) + 0.03 * Math.sin(v * 50) }), 'leg', 1);
    skin('shin' + e, T2([row(1290, 978, s * 118, 3, 3), row(1286, 974, s * 119, 26, 16), row(1268, 971, s * 121, 41, 24), row(1236, 973, s * 126, 43, 23), row(1206, 979, s * 132, 46, 17), row(1186, 983, s * 134, 40, 12), row(1178, 986, s * 134, 2, 2)], 40, 26, { col: white, pow: 2.2, bump: (a, v) => 0.1 * Math.sin(Math.cos(a) * 9.4) * step(0.5, 0.9, v) }), 'foot', 1);
    for (const [x, px, tx, tpx] of [[104, 1186, 100, 1144], [136, 1182, 141, 1138], [166, 1200, 186, 1164]]) { skin('shin' + e, T2([row(px + 14, 980, s * x, 8), row(px + 2, 981, s * x, 12, 10), row(px - 8, 984, s * x, 11, 9), row(px - 10, 985, s * x, 5)], 14, 9, { col: white }), 'foot', 1); claw('shin' + e, [984, px, s * x], [995, tpx, s * tx], 7.5, 12); }
  });
  /* ---- ringed tail ---- */
  skin('tail', T2([row(1282, 772, 0, 60, 58), row(1305, 790, 0, 62, 58), row(1330, 818, 0, 50, 48), row(1360, 857, 0, 37, 36), row(1390, 893, 0, 28, 27), row(1420, 917, 0, 19, 19), row(1444, 929, 0, 11, 11), row(1455, 932, 0, 1, 1)], 40, 64, { col: white, bump: (a, v) => 0.045 * Math.sin(v * 130) * step(0.2, 0.4, v) }), 'tail', 1);

  atlas(sheets.map(o => o.g), SIZE); if (forBake) return sheets;
  const done = {}, piv = k => { const q = PIVOT[k] || PIVOT[k.replace(/[LR]$/, '')]; return k.endsWith('R') ? [-q[0], q[1], q[2]] : q; }, join = new Pile(); for (const k of names) { done[k] = join.one(parts[k]); const q = piv(k); done[k].translate(-q[0], -q[1], -q[2]); } done.pivot = piv; return done;
}
