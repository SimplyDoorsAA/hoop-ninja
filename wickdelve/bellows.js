/* The Great Bellows' shape: a huge stitched hide bag on two stump legs, with a wide-open maw, horns, riveted brass bands and an iron nozzle under the chin.
   All numbers are places in its picture (px across in the view of its left side, py down, x out from its middle), turned into metres here.
   Hide, brass, horn and iron are read off that picture; teeth, claws, raw flesh, rivets and the burning throat are made in code.
   The body carries three bends: 0 the side folds swell with air, 1 they are squeezed flat, 2 the lower lip comes up. */
import * as T from './three.module.min.js';
import { patch, tube, Pile, fbm, n3, G, mix, step, path, blend, atlas, plain } from './sculpt.js';

export const U = 0.005, MID = 785, GROUND = 812, SIZE = 1536;
const at = (x, py, px) => [x * U, (GROUND - py) * U, (MID - px) * U], row = (px, py, x, a, b) => [...at(x, py, px), a * U, (b ?? a) * U];
export const PIVOT = { body: at(0, 812, 785), jaw: at(0, 812, 785), noz: at(0, 688, 622), spit: at(0, 688, 622), leg: at(112, 705, 786), glow: at(0, 812, 785) };
export const EYES = at(53, 476, 632), LIFT = 45 * U;   /* how far the lower lip rises when bend 2 is full */
/* slices from its face to its back: [px, top, bottom, half width] */
const CUTS = [[586, 512, 640, 52], [592, 500, 646, 62], [599, 482, 653, 76], [605, 460, 668, 86], [612, 444, 690, 93], [632, 425, 716, 108], [660, 400, 745, 128], [690, 386, 762, 148], [715, 380, 770, 166], [760, 373, 776, 190], [800, 371, 774, 197], [840, 376, 764, 192], [875, 394, 748, 177], [900, 415, 732, 160], [920, 438, 713, 140], [938, 465, 690, 114], [952, 497, 664, 84], [962, 527, 628, 50], [967, 552, 588, 22], [968.5, 566, 572, 3]];
const cut = px => { let k = 0; while (k < CUTS.length - 2 && CUTS[k + 1][0] < px) k++; const a = CUTS[k], b = CUTS[k + 1], t = Math.max(0, Math.min(1, (px - a[0]) / (b[0] - a[0]))); const [, p, q, w] = [0, 1, 2, 3].map(i => mix(a[i], b[i], t)); return [(p + q) / 2, (q - p) / 2, w]; };
const POW = 2.15, sp = (c, k) => Math.sign(c) * Math.abs(c) ** k;
/* the three brass bands lie in flat planes: height at a place along the side */
const BANDS = [px => 429 + (904 - px) * 0.572, px => 570 - (px - 715) * 0.046, px => 608 + (px - 705) * 0.352];
/* the folds between the bands: how strong, how far across the gap, and which gap */
const folds = (x, py, px) => { const y = BANDS.map(f => f(px)), X = Math.abs(x); if (px < 706 || py < y[0] || py > y[2]) return [0, 0]; const k = py < y[1] ? 0 : 1, f = (py - y[k]) / (y[k + 1] - y[k]); return [step(706, 850, px) * step(70, 135, X), f]; };
const seg = (x, y, a, b, c, d) => { const u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v))); return [Math.hypot(x - a - u * t, y - b - v * t), t]; };

export function bellowsShapes(forBake) {
  const names = ['body', 'jaw', 'noz', 'legL', 'legR', 'glow', 'spit'], parts = {}, sheets = []; for (const k of names) parts[k] = [];
  const skin = (p, g, group, w = 1) => { g.userData.w = w; sheets.push({ p, g, group }); parts[p].push(g); return g; }, own = (p, g) => { plain(g, SIZE); parts[p].push(g); return g; }, both = f => { for (const s of [1, -1]) f(s, s > 0 ? 'L' : 'R'); };
  const face = (g, f) => { const p = g.attributes.position, n = g.attributes.normal; let s = 0; for (let k = 0; k < p.count; k += 3) { const d = f(p.getX(k), p.getY(k), p.getZ(k)); s += n.getX(k) * d[0] + n.getY(k) * d[1] + n.getZ(k) * d[2]; } if (s < 0) { const i = g.index; for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, a); } for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k)); } return g; };
  const C = at(0, 578, 785), out = (x, y, z) => [x - C[0], y - C[1], z - C[2]], dirOf = (x, py, px) => { const a = x, b = py - 578, c = (px - 785) * (px < 700 ? 1.25 : 1), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
  /* soot: burnt black round the mouth, the nozzle and in drifting patches */
  const soot = (u, v, p) => { const x = p[0] / U, py = GROUND - p[1] / U, px = MID - p[2] / U, n = fbm(x * 0.022 + 7, py * 0.026, px * 0.022), h = 0.62 * step(0.5, 0.68, n) + 0.75 * G(Math.hypot(x, (py - 692) * 0.9), 62) * step(690, 640, px) * (0.5 + n) + 0.35 * step(720, 780, py) + 0.3 * G(py - 640, 26) * step(690, 650, px), k = 1 - Math.min(0.78, h); return [k, k * 0.985, k * 0.97]; };

  /* ---- the bag: rows run from the lips, out over the face and all the way round to the middle of its back ---- */
  const lip = t => { const c = sp(Math.cos(t), 0.72), s = sp(Math.sin(t), 0.72), x = 76 * s; return [x, 579 - 60 * c, 591 + 62 * Math.min(1, Math.abs(x) / 76) ** 2.4]; };
  const relief = (x, py, px) => { const X = Math.abs(x), front = step(700, 655, px); let h = 3.2 * (fbm(x * 0.045, py * 0.045 + 9, px * 0.045) - 0.5);
    if (front > 0) { let f = 0; const [d, t] = seg(X, py, 14, 470, 84, 446); f += 15 * G(d, 14) * (0.8 + 0.35 * Math.sin(t * 3.1)); f -= 15 * G(X - 53, 21) * G(py - 477, 12); f += 5 * G(X - 58, 24) * G(py - 499, 7); f += 7 * G(X - 88, 18) * G(py - 500, 14);
      f += 9 * G(X, 17) * G(py - 487, 15) - 13 * G(X - 8 - (py - 480) * 0.12, 5.5) * G(py - 489, 11); f -= 5 * G(X, 7) * G(py - 455, 16); f += 3.5 * Math.sin(X * 0.42 + Math.sin(py * 0.03) * 2) * step(80, 96, X) * step(132, 116, X) * G(py - 585, 62); f -= 4 * G(py - 432 - X * 0.12, 4) * step(60, 20, X);
      f += 5 * G(py - 664, 6) * step(95, 60, X) - 4 * G(py - 653, 5) * step(95, 60, X); h += f * front; }
    { const [a, f] = folds(x, py, px); if (a > 0) h += a * (5 * Math.sin(f * 3.1416) + 7.5 * (Math.abs(Math.sin(f * 3.1416 * 3)) ** 0.8 - 0.55) * step(0, 0.1, f) * step(1, 0.9, f)); }
    { const d = Math.min(...BANDS.map(q => Math.abs(py - q(px)))); if (px > 712) h -= 3.5 * G(d, 13); }   /* the bands bite in */
    h -= 5 * G(X, 3.5) * step(800, 830, px) + 0; h += 2.5 * G(X - 10, 6) * step(800, 830, px);   /* the big seam up its back */
    h += 6 * G(Math.hypot(X - 112, (py - 690)), 66) * G(px - 786, 80) * step(660, 690, py);   /* hips */
    return h; };
  const LR = 0.05, bag = (u, v) => { const t = u * 6.28319 + 3.14159, [lx, ly, lz] = lip(t);
    if (v < LR) { const a = mix(-1.9, 1.25, v / LR), r = 8.5, l = Math.hypot(lx, ly - 579) || 1; const o = r * Math.sin(a), f = r * Math.cos(a); return at(lx + lx / l * o, ly + (ly - 579) / l * o, lz - f + 3); }
    const s = (v - LR) / (1 - LR), px = mix(lz + 1, 968.4, (1 - Math.cos(3.14159 * Math.min(1, 0.03 + 0.97 * s))) / 2), [cy, h, w] = cut(px), k = 2 / POW, X = w * sp(Math.sin(t), k), Y = cy - h * sp(Math.cos(t), k), b = step(-0.02, 0.24, s), l = Math.hypot(lx, ly - 579) || 1;
    let x = mix(lx + lx / l * 9, X, b), y = mix(ly + (ly - 579) / l * 9, Y, b); const z = px + (1 - step(0, 0.02, s)) * 0; const q = relief(x, y, z) * step(0, 0.05, s), D = dirOf(x, y, z); return at(x + D[0] * q, y + D[1] * q, z + D[2] * q); };
  const hide = skin('body', face(patch(212, 112, bag, soot, { wrap: true }), out), 'body', 0.8);

  /* ---- mouth: gums, teeth and the burning gullet ---- */
  const lifts = (x, py, px) => { const X = Math.abs(x); return step(574, 622, py) * G(Math.max(0, py - 640), 26) * step(705, 655, px) * step(150, 84, X); };
  const low = t => Math.cos(t) < 0;
  own('glow', face(patch(72, 26, (u, v) => { const t = u * 6.28319, [x, y, z] = lip(t), k = 1 - 0.5 * v ** 1.6; return at(x * 0.98 * k, 579 + (y - 579) * 0.98 * k + 6 * v, z + 4 + v * (735 - z)); }, (u, v, p) => { const py = GROUND - p[1] / U, b = step(585, 632, py), n = n3(p[0] * 30, p[2] * 14, 2); return blend(blend(0x120302, 0x3a0a04, v + 0.3 * n), blend(0xc23008, 0xff8a26, n), Math.min(1, b * (0.25 + 0.75 * step(0.05, 0.5, v)) * (0.6 + 0.6 * n) + 0.75 * step(0.72, 1, v))); }, { wrap: true }), () => [0, 0, 1]));
  own('glow', face(patch(20, 14, (u, v) => { const a = u * 6.28319, r = 40 * v; return at(Math.cos(a) * r, 586 + Math.sin(a) * r * 0.8, 734); }, (u, v) => blend(0xffb040, 0xb02a08, v + 0.4 * (n3(u * 9, v * 6) - 0.5)), { wrap: true }), () => [0, 0, 1]));
  own('glow', tube([[0, 634, 606, 26, 7], [0, 626, 628, 38, 12], [0, 616, 660, 40, 14], [0, 604, 700, 34, 14], [0, 594, 735, 26, 10]].map(q => row(q[2], q[1], q[0], q[3], q[4])), 18, 16, { col: (a, v) => blend(blend(0x5a1408, 0xe85414, step(0, 0.7, v)), 0xffa040, 0.6 * n3(Math.cos(a) * 3, v * 9)) }));
  const gum = (p, lowr) => own(p, tube(Array.from({ length: 25 }, (_, i) => { const t = (lowr ? 3.14159 : 0) + (i / 24 - 0.5) * 2.7, [x, y, z] = lip(t); return row(z + 7, 579 + (y - 579) * 0.93, x * 0.94, 7.5, 7); }), 8, 40, { side: [0, 0, 1], col: (a, v) => blend(0x2c0a0a, 0x7a2c2c, n3(a, v * 30)) })); gum('body', false); gum('jaw', true);
  const tooth = (p, x, y0, y1, r, sgn) => { const t = Math.atan2(x / 76, sgn) , z = 591 + 62 * Math.min(1, Math.abs(x) / 76) ** 2.4 + 4, lean = -4 - r * 0.25, w = n3(x, y0) - 0.5; own(p, tube([row(z + 3, y0 - sgn * r * 0.7, x, r * 0.85), row(z, mix(y0, y1, 0.12), x, r), row(z + lean, mix(y0, y1, 0.55), x + w * 2, r * 0.74), row(z + lean * 0.5, y1, x * 0.985 + w * 3, 0.5)], 9, 9, { side: [1, 0, 0], col: (a, v) => blend(blend(0x3a2412, 0x9a8052, step(0.05, 0.5, v)), 0xc8b892, step(0.6, 1, v) * n3(a, v * 5)) })); };
  both(s => { for (const [x, a, b, r] of [[9, 532, 553, 7], [25, 531, 555, 7], [42, 530, 577, 10.5], [55, 534, 556, 6.5], [64, 538, 555, 6]]) tooth('body', s * x, a, b, r, 1); for (const [x, a, b, r] of [[9, 630, 603, 7.5], [25, 630, 602, 7.5], [45.5, 629, 582, 11], [58, 624, 597, 7.5], [67, 616, 594, 6]]) tooth('jaw', s * x, a, b, r, -1); });

  /* ---- horns, each in a collar of raw flesh ---- */
  both(s => { const P = [[70, 432, 726, 23], [100, 426, 726, 27], [130, 411, 725, 27.5], [147, 385, 724, 22.5], [148, 358, 728, 17], [135, 334, 743, 9.5], [112, 315, 766, 1]];
    skin('body', tube(P.map(q => row(q[2], q[1], s * q[0], q[3])), 26, 34, { side: [0, 0, 1], bump: (a, v) => 0.07 * (fbm(Math.cos(a) * 4, Math.sin(a) * 4, v * 2.5) - 0.5) - 0.05 * (Math.sin(a * 9 + v * 3) > 0.75) * step(1, 0.6, v), col: (a, v) => { const k = mix(0.62, 1, step(0, 0.45, v)); return [k, k, k]; } }), 'horn', 0.9);
    own('body', tube(Array.from({ length: 21 }, (_, i) => { const a = i / 20 * 6.28319, r = 29 + 4 * n3(i % 20 * 0.7, s); return row(726 + Math.cos(a) * r, 428 + Math.sin(a) * r * 0.92 - 3, s * (99 + Math.sin(a) * 20 - 4 * Math.abs(Math.cos(a))), 7 + 3 * n3(i % 20, 4)); }), 9, 44, { side: [s, 0, 0], col: (a, v) => blend(blend(0x140807, 0x4a1c16, n3(Math.cos(a) * 2, v * 26)), 0x74382c, 0.45 * n3(a * 2, v * 60, 3)) })); });

  /* ---- riveted brass: three bands from cheek to cheek round the back, and an upright plate on each side ---- */
  const sideX = (py, px) => { const [cy, h, w] = cut(px), y = Math.abs((py - cy) / h); return y >= 1 ? 0 : w * (1 - y ** POW) ** (1 / POW); };
  const hit = (a, f, dy) => { let lo = 20, hi = 260; const F = r => { const x = Math.sin(a) * r, px = 800 + Math.cos(a) * r; if (px > 968 || px < 588) return 1; const [cy, h, w] = cut(px); return Math.abs(x / w) ** POW + Math.abs((f(px) + dy - cy) / h) ** POW - 1; }; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (F(m) > 0) hi = m; else lo = m; } return lo; };
  const onBand = (a, k, dy, up) => { const f = BANDS[k], r = hit(a, f, dy) + up, px = 800 + Math.cos(a) * r; return [Math.sin(a) * r, f(px) + dy, px]; }, END = [2.05, 2.05, 2.05];
  BANDS.forEach((f, k) => { const pro = [[-15, -4], [-14.5, 5], [-7, 7], [0, 7.5], [7, 7], [14.5, 5], [15, -4]]; skin('body', face(patch(150, 6, (u, v) => { const [dy, up] = pro[Math.round(v * 6)], a = mix(-END[k], END[k], u); return at(...onBand(a, k, dy, up)); }, (u, v, p) => { const c = 0.72 + 0.28 * step(0.42, 0.62, fbm(p[0] * 5, p[1] * 5, p[2] * 5)); return [c, c * 0.97, c * 0.92]; }), (x, y, z) => [x, 0, z - C[2]]), 'band', 0.9); });
  both(s => skin('body', face(patch(10, 24, (u, v) => { const py = mix(521, 627, v), c = Math.cos((py - 574) / 56 * 1.4), e = Math.min(1, Math.min(u, 1 - u) * 9, Math.min(v, 1 - v) * 14), px = mix(682 + 6 * c, 702 + 14 * c, u); return at(s * (sideX(py, Math.max(px, 694)) - (694 - Math.min(694, px)) * 0.9 + mix(-5, 11, e)), py, px); }, () => [0.8, 0.79, 0.76]), () => [s, 0, 0]), 'plate', 1));
  const rivet = (c, d, r = 6.5) => { const D = new T.Vector3(...d).normalize(), P = at(...c), o = t => P.map((q, i) => q + D.getComponent(i) * t * U); own('body', tube([[...o(-3), r * U], [...o(1), r * U], [...o(3.6), r * 0.7 * U], [...o(4.8), 0.5 * U]], 9, 5, { side: Math.abs(D.y) > 0.8 ? [1, 0, 0] : [0, 1, 0], col: (a, v) => blend(0x2a2622, 0x77706a, v) })); };
  BANDS.forEach((f, k) => { const n = [6, 6, 6][k]; for (let i = -n; i <= n; i++) { const a = i / n * 1.9, c = onBand(a, k, 0, 7), e = onBand(a, k, 0, 20); rivet(c, [e[0] - c[0], -(e[1] - c[1]), c[2] - e[2]]); } }); both(s => { for (const [px, py] of [[694, 541], [701, 575], [695, 608]]) rivet([s * (sideX(py, Math.max(694, px)) + 10), py, px], [s, 0, 0.45]); });
  /* the big stitches up its back stand proud */
  for (const [px, py, sl] of [[830, 373, 1], [860, 384, -1], [925, 452, 1], [938, 476, -1], [950, 502, 1], [958, 526, -1], [966, 592, 1], [963, 616, -1], [956, 642, 1], [950, 662, -1], [925, 716, 1], [903, 736, -1], [872, 752, 1]]) { const [cy, h] = cut(px), y0 = py < cy ? cy - h : cy + h, d = dirOf(0, y0, px), q = (x, o) => row(px + d[2] * o + sl * x * 0.1 * d[1], y0 + d[1] * o + sl * x * 0.28, x, 2.4); own('body', tube([q(-17, -7), q(-13, 0), q(0, 2.5), q(13, 0), q(17, -7)], 6, 12, { side: [0, d[2], d[1]].some(Math.abs) ? [0, 1, 0.3] : [0, 1, 0], col: (a, v) => blend(0x2a2018, 0x6a5a44, n3(a, v * 8)) })); }

  /* ---- the iron nozzle under the chin ---- */
  { const A = [0, 0.329, -0.944], O = [688, 612], q = (t, r) => row(O[1] + A[2] * t, O[0] + A[1] * t, 0, r), even = L => { const R = [], n = 4; for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < n; j++) R.push(L[i].map((a, k) => mix(a, L[i + 1][k], j / n))); R.push(L[L.length - 1]); return R; };   /* straight steps: a curved path would double back at the flange */
    skin('noz', tube(even([q(-34, 41), q(-14, 42), q(-13, 45), q(3, 45), q(4, 45), q(5, 38), q(14, 35), q(40, 33.5), q(52, 33.5), q(54, 37), q(56, 38), q(74, 38), q(77, 36.5), q(78, 32)]), 40, 56, { bump: (a, v) => 0.05 * (fbm(Math.cos(a) * 3, Math.sin(a) * 3, v * 5) - 0.5), col: (a, v) => { const k = mix(1, 0.5, step(0.75, 1, v) * (0.5 + 0.5 * n3(a * 2, v * 9))); return [k, k, k]; } }), 'noz', 1);
    own('noz', tube([q(78, 32), q(76, 29), q(72, 27.5), q(60, 27)], 32, 8, { col: (a, v) => blend(0x3a3836, 0x0b0908, step(0.1, 0.7, v)) }));
    own('spit', tube([q(66, 27.4), q(52, 26.5), q(36, 25), q(27, 18), q(25, 0.5)], 28, 14, { col: (a, v) => blend(blend(0x080302, 0x8a1c04, step(0, 0.4, v)), 0xffa838, step(0.35, 0.9, v)) }));
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28319 + 0.39, c = [Math.cos(a), Math.sin(a)], b = new T.Vector3(...at(c[0] * 45, O[0] - 5 * A[1] - c[1] * 45 * 0.944, O[1] - 5 * A[2] - c[1] * 45 * 0.329)), d = new T.Vector3(c[0], c[1] * 0.944, c[1] * 0.329), o = t => b.clone().addScaledVector(d, t * U).toArray(); own('noz', tube([[...o(-2), 5 * U], [...o(1.5), 5 * U], [...o(4), 0.5 * U]], 8, 4, { side: [0, 0.329, -0.944], col: () => [0.13, 0.125, 0.12] })); } }

  /* ---- legs: thick stumps with three claws ---- */
  both((s, e) => { const p = 'leg' + e; skin(p, tube([[96, 668, 786, 38, 44], [108, 695, 786, 50, 58], [117, 720, 786, 53, 62], [119, 742, 787, 49, 58], [120, 760, 787, 46, 54], [121, 776, 780, 52, 64], [122, 794, 774, 56, 73], [122, 808, 773, 55, 73], [122, 812, 773, 48, 66], [122, 812.5, 773, 2, 2]].map(q => row(q[2], q[1], s * q[0], q[3], q[4])), 44, 44, { pow: 2.4, side: [1, 0, 0], bump: (a, v) => 0.06 * (fbm(Math.cos(a) * 3 + s, Math.sin(a) * 3, v * 6) - 0.5) - 0.05 * G(v - 0.44, 0.02) - 0.04 * G(v - 0.53, 0.015), col: soot }), 'leg', 0.9);
    for (const [x, px, tx] of [[92, 712, 96], [128, 706, 130], [161, 724, 168]]) { const g = Math.sign(px - 715) * 0; skin(p, tube([[x, 792, px + 34, 15, 16], [x, 789, px + 14, 17, 17], [tx, 792, px - 2, 16, 16], [tx, 796, px - 10, 11, 12], [tx, 798, px - 14, 1, 1]].map(q => row(q[2], q[1], s * q[0], q[3], q[4])), 16, 14, { side: [1, 0, 0], col: () => [0.72, 0.7, 0.68] }), 'toe', 0.7);
      own(p, tube([row(px + 2, 790, s * tx, 9, 10), row(px - 10, 791, s * tx, 9, 10.5), row(px - 24, 800, s * (tx + 2), 6, 7), row(px - 34, 812, s * (tx + 3), 0.6)], 10, 12, { side: [1, 0, 0], col: (a, v) => blend(blend(0x0c0a09, 0x3a332c, n3(Math.cos(a) * 3, v * 3)), 0x8a7c66, step(0.6, 1, v) * 0.6) })); } });

  atlas(sheets.map(o => o.g), SIZE); if (forBake) return sheets;
  const done = {}, piv = k => { const q = PIVOT[k] || PIVOT[k.replace(/[LR]$/, '')]; return k.endsWith('R') ? [-q[0], q[1], q[2]] : q; }, join = new Pile();
  for (const k of names) { done[k] = join.one(parts[k]); const q = piv(k); done[k].translate(-q[0], -q[1], -q[2]); }
  /* the bends. Only the hide breathes; brass does not give, so the folds push out between the bands */
  for (const k of ['body', 'glow']) { const g = done[k], p = g.attributes.position, c = k === 'body' ? hide.attributes.position.count : 0, B = piv(k), M = [0, 1, 2].map(() => new Float32Array(p.array));
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / U, py = GROUND - (p.getY(i) + B[1]) / U, px = MID - (p.getZ(i) + B[2]) / U;
      if (i < c) { const [a, f] = folds(x, py, px), D = dirOf(x, py, px), top = BANDS[0](px), bot = BANDS[2](px), belly = px > 640 ? step(bot, bot + 40, py) * 9 + step(top, top - 40, py) * step(700, 760, px) * 5 : 0, arc = Math.sin(f * 3.1416), rid = Math.abs(Math.sin(f * 9.4248)), h0 = a * arc * (30 + 6 * rid) + belly, h1 = -a * arc * (30 - 16 * rid) - belly * 0.8; M[0][i * 3] += D[0] * h0 * U; M[0][i * 3 + 1] -= D[1] * h0 * U * 0.7; M[0][i * 3 + 2] -= D[2] * h0 * U * 0.8; M[1][i * 3] += D[0] * h1 * U; M[1][i * 3 + 1] -= D[1] * h1 * U * 0.7; M[1][i * 3 + 2] -= D[2] * h1 * U * 0.8; }
      M[2][i * 3 + 1] += lifts(x, py, px) * LIFT; }
    g.morphAttributes.position = M.map(m => new T.Float32BufferAttribute(m, 3)); }
  done.pivot = piv; return done;
}
