/* The Grave Moth's shape: a skull-headed moth with a ragged fur collar, a grey ringed body and torn wings marked with skulls.
   Places are picture px: across in the view of its left side, down, and x out from its middle. The wings come from the view from above. */
import * as T from './three.module.min.js';
import { patch, tube, Pile, fbm, n3, G, mix, step, path, blend, dim, atlas, plain } from './sculpt.js';

export const U = 0.0034, MID = 690, GROUND = 548, SIZE = 1024;
const at = (x, py, px) => [x * U, (GROUND - py) * U, (MID - px) * U], row = (px, py, x, a, b) => [...at(x, py, px), a * U, (b ?? a) * U];
export const PIVOT = { body: at(0, 548, 690), head: at(0, 545, 634), jaw: at(0, 583, 616), tail: at(0, 556, 772), wingL: at(44, 522, 690), wingR: at(-44, 522, 690), legs: at(0, 585, 690) };

export function mothShapes(forBake) {
  const parts = {}, sheets = []; for (const k of ['body', 'head', 'jaw', 'tail', 'wingL', 'wingR', 'legs']) parts[k] = [];
  const skin = (p, g, group, w = 1) => { g.userData.w = w; sheets.push({ p, g, group }); parts[p].push(g); return g; }, own = (p, g) => { plain(g, SIZE); parts[p].push(g); }, white = () => [1, 1, 1];
  const push = (g, f) => { const p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setXYZ(k, ...at(...f(p.getX(k) / U, GROUND - p.getY(k) / U, MID - p.getZ(k) / U))); g.computeVertexNormals(); return g; };
  /* ---- the furry chest ---- */
  const B = [[622, 545, 20, 22], [630, 543, 42, 42], [645, 538, 54, 53], [675, 534, 59, 53], [710, 534, 58, 51], [745, 539, 53, 47], [772, 546, 47, 42], [790, 551, 36, 34], [798, 552, 10, 10]];
  skin('body', tube(B.map(([px, py, a, b]) => row(px, py, 0, a, b)), 44, 40, { col: white, bump: (a, v) => (n3(Math.cos(a) * 7, v * 9, Math.sin(a) * 7) - 0.5) * 0.12 }), 'body', 1.1);
  /* locks of fur, lying backwards, longest at the collar */
  for (let k = 0; k < 720; k++) { const v = (k / 720) ** 1.25 * 0.86 + 0.09, a = k * 2.39996, [px, py, w, h] = path(B, v), c = Math.cos(a), s = Math.sin(a), l = mix(30, 17, v) * (0.75 + n3(k * 3.1, 2) * 0.6), out = mix(13, 5, v), j = (n3(k * 1.7, 9) - 0.5) * 9, bald = s > 0.72 && px > 688 && px < 740 && Math.abs(c) > 0.12 && Math.abs(c) < 0.5; if (bald) continue;
    const base = 0.55 + n3(k * 2.2, 4) * 0.5, y = -s; own('body', tube([row(px - 3, py + y * h * 0.93, c * w * 0.93, 2.6, 1.3), row(px + l * 0.35, py + y * (h + out * 0.7) + 1, c * (w + out * 0.7) + j * 0.3, 2.3, 1.1), row(px + l * 0.75, py + y * (h + out) + 3, c * (w + out) + j * 0.7, 1.2, 0.7), row(px + l * 1.05, py + y * (h + out * 0.9) + 5, c * (w + out * 0.9) + j, 0.1)], 3, 4, { side: [-s, c, 0], col: (q, t) => dim(blend(0x57503f, 0xb3a78a, t * 1.1 + 0.1), base) })); }
  /* ---- ringed tail ---- */
  const TL = [[762, 556, 30, 34], [772, 560, 43, 42], [800, 572, 46, 45], [830, 585, 47, 47], [858, 596, 45, 43], [884, 606, 39, 36], [906, 615, 29, 27], [924, 624, 18, 17], [936, 631, 8, 8], [941, 634, 1, 1]];
  skin('tail', tube(TL.map(([px, py, a, b]) => row(px, py, 0, a, b)), 48, 84, { col: white, bump: (a, v) => { const k = (path(TL, v)[0] - 772) / 21.5, f = k - Math.floor(k); return 0.1 * (f - 0.45) * step(1, 0.9, v); } }), 'tail', 1.2);
  /* ---- skull ---- */
  const S = [[583, 578, 614, 24], [577, 573, 622, 30], [570, 574, 628, 34], [561, 577, 632, 39], [551, 578, 636, 38], [541, 579, 637, 36], [531, 583, 636, 34], [522, 590, 632, 28], [516, 598, 625, 19], [512.5, 607, 615, 6], [512, 610, 612, 1]];
  skin('head', push(tube(S.map(([py, a, b, w]) => row((a + b) / 2, py, 0, w, (b - a) / 2)), 72, 72, { col: white, pow: 2.2 }), (x, py, px) => { const m = Math.abs(x), s = Math.sign(x), f = step(625, 605, px); let z = px, X = x; const eye = G(m - 26, 11) * G(py - 549, 13) * f, nose = Math.max(G(m - 2.8, 2.6) * G(py - 562, 5), G(m, 3) * G(py - 557, 4)) * f, brow = G(m - 21, 14) * G(py - 535, 4) * f, cheek = G(m - 34, 9) * G(py - 564, 4) * f, hollow = G(m - 33, 9) * G(py - 576, 6);
    z += eye * 9 + nose * 11 - brow * 3 - cheek * 4; X -= s * (eye * 4 + hollow * 8); return [X, py, z]; }), 'head', 2.6);
  for (const s of [1, -1]) {   /* great wet eyes */
    own('head', patch(20, 14, (u, v) => { const a = u * 6.2832, b = v * 3.1416; return at(s * (26 + 12.4 * Math.sin(b) * Math.cos(a)), 549 - 14.8 * Math.cos(b), 594.5 - 13 * Math.sin(b) * Math.sin(a)); }, (u, v) => { const q = Math.sin(v * 3.1416); return blend(blend(0x3a0306, 0xa80f14, q ** 2 * 0.8 + 0.1), 0x1c0104, n3(u * 26, v * 16) * 0.4); }, { wrap: true, flip: true }));
    /* feathered feelers */ const A = [[599, 527, 18, 2.6], [600, 512, 30, 2.3], [604, 498, 45, 1.9], [610, 486, 60, 1.4], [614, 477, 72, 0.7]]; own('head', tube(A.map(([px, py, x, r]) => row(px, py, s * x, r)), 7, 16, { col: 0x3c3024 }));
    for (let k = 0; k < 15; k++) { const [px, py, x] = path(A, 0.12 + k * 0.06), l = 11 * Math.sin((0.14 + k * 0.058) * 3); for (const d of [1, -1]) own('head', tube([row(px, py, s * x, 0.9), row(px + d * l * 0.8, py + 1.5, s * (x + l * 0.35), 0.6), row(px + d * l * 1.3, py + 0.5, s * (x + l * 0.7), 0.15)], 3, 3, { col: 0x54452f })); } }
  const fang = (p, x, py, px, l, r, dir) => own(p, tube([row(px + 1, py - dir * 2.5, x, r), row(px, py + dir * l * 0.4, x, r * 0.9), row(px + 0.5, py + dir * l, x * 0.97, 0.25)], 6, 5, { col: (a, v) => blend(blend(0x5a0a0a, 0xb8a47c, step(0.1, 0.55, v)), 0xd8caa0, v) }));
  for (const s of [1, -1]) { for (const [x, l, r] of [[1.8, 7, 1.5], [5.4, 7.5, 1.6], [10.5, 14, 2.4], [14.8, 7, 1.6], [18.5, 6, 1.5]]) fang('head', s * x, 576, 576 + (x / 20) ** 2 * 12, l, r, 1); for (const [x, l, r] of [[1.6, 6, 1.4], [5, 7, 1.6], [9.5, 12, 2.2], [13.5, 7, 1.6], [17, 6, 1.4]]) fang('jaw', s * x, 603, 580 + (x / 20) ** 2 * 13, l, r, -1); }
  own('head', tube(Array.from({ length: 13 }, (_, k) => { const a = k / 6 - 1; return row(577 + a * a * 13, 574.5, a * 21, 3, 2.6); }), 7, 26, { side: [0, 1, 0], col: (a, v) => blend(0x7a0d0e, 0x36060a, n3(a * 3, v * 30)), bump: (a, v) => 0.2 * Math.sin(v * 60) }));
  own('head', patch(14, 8, (u, v) => at((u * 2 - 1) * mix(20, 24, v), 576 - v * 2, 580 + v * 36 + (u * 2 - 1) ** 2 * 10 * (1 - v)), (u, v) => blend(0x2a0406, 0x080102, v * 2)));
  /* jaw */ const J = [[0, 607, 580, 3.6, 5.5], [9, 606, 583, 3.6, 5.5], [17, 603, 590, 3.8, 5.8], [23, 597, 601, 4, 6.5], [27, 589, 612, 4, 7.5], [28, 580, 618, 3, 5.5]], bow = [...J.slice(1).reverse().map(q => [-q[0], ...q.slice(1)]), ...J];
  skin('jaw', tube(bow.map(([x, py, px, a, b]) => row(px, py, x, b, a)), 18, 60, { col: white, side: [0, 1, 0] }), 'head', 1.8); own('jaw', patch(12, 8, (u, v) => at((u * 2 - 1) * mix(14, 25, v), 604 - v * 16, 584 + v * 32), (u, v) => blend(0x4a0608, 0x090102, v * 1.8)));
  /* ---- wings: flat sheets cut out by the picture itself ---- */
  for (const s of [1, -1]) { const w = 'wing' + (s > 0 ? 'L' : 'R'), z = t => MID + 6 + (t - 540) * 1.0;
    const bend = (x, t) => 524 - 10 * Math.sin(Math.max(0, x - 40) / 205 * 2.6) + 0.00012 * (x - 40) ** 2 + (t - 500) * 0.05 + 1.4 * Math.sin((t - 440) * 0.18 + x * 0.05);
    skin(w, patch(26, 16, (u, v) => { const x = mix(28, 246, u), t = mix(437, 575, v); return at(s * x, bend(x, t), z(t)); }, white, { flip: s < 0 }), 'fore', 1.15); skin(w, patch(18, 12, (u, v) => { const x = mix(24, 166, u), t = mix(550, 654, v); return at(s * x, bend(x, t) + 5 + (x - 30) * 0.12, z(t)); }, white, { flip: s < 0 }), 'rear', 1.1); }
  /* ---- six black legs, hanging ---- */
  const seg = (P, r0, r1, n = 8) => own('legs', tube(P.map(([px, py, x], k) => row(px, py, x, mix(r0, r1, k / (P.length - 1)))), n, 5 * P.length, { col: (a, v) => blend(blend(0x1a171a, 0x3c363a, Math.max(0, Math.sin(a * 1.0 + 1)) * 0.8), 0x5a2822, (step(0.12, 0, v) + step(0.9, 1, v)) * 0.7), bump: (a, v) => 0.16 * (G(v, 0.1) + G(v - 1, 0.1)) }));
  for (const s of [1, -1]) for (const [h, k, a, f, t] of [[[660, 572, 32], [680, 616, 40], [634, 612, 62], [646, 648, 50], [678, 670, 36]], [[700, 582, 36], [716, 626, 46], [698, 622, 74], [724, 654, 62], [758, 676, 46]], [[738, 586, 34], [752, 622, 44], [790, 604, 76], [792, 654, 64], [846, 680, 50]]]) { const S1 = q => [q[0], q[1], s * q[2]], m = (p, q, b) => [(p[0] + q[0]) / 2 + b, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]; seg([h, m(h, k, -2), k].map(S1), 8, 7); seg([k, m(k, a, 0), a].map(S1), 7, 5.6); seg([a, m(a, f, -2), f].map(S1), 5.8, 4); seg([f, m(f, t, -4), t].map(S1), 3.6, 1.8);
    for (let i = 0; i < 4; i++) { const g = 0.25 + i * 0.2; own('legs', tube([row(mix(a[0], f[0], g), mix(a[1], f[1], g), s * mix(a[2], f[2], g), 1.3), row(mix(a[0], f[0], g) + 9, mix(a[1], f[1], g) + 5, s * (mix(a[2], f[2], g) + 1), 0.2)], 4, 2, { col: 0x141014 })); }
    for (const d of [-4, 4]) own('legs', tube([row(t[0] - 2, t[1], s * t[2], 1.6), row(t[0] + 5, t[1] + 1, s * (t[2] + d), 1.2), row(t[0] + 9, t[1] + 7, s * (t[2] + d * 1.3), 0.2)], 5, 4, { col: 0x100c10 })); }

  atlas(sheets.map(o => o.g), SIZE); if (forBake) return sheets;
  const out = {}, join = new Pile(); for (const k in parts) { out[k] = join.one(parts[k]); const q = PIVOT[k]; out[k].translate(-q[0], -q[1], -q[2]); } out.pivot = k => PIVOT[k]; return out;
}
