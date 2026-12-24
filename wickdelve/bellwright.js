/* The Bellwright's shape: a cracked bronze bell with a skull's face torn open in its front, horns, four crown loops, two crossed chains and armoured arms.
   All numbers are places in his picture (px across in the view of his left side, py down, x out from his middle), turned into metres here.
   Bronze, bone rims and armour are read off that picture; teeth, chains, sinew and the red hollow inside are made in code. */
import * as T from './three.module.min.js';
import { patch, tube, Pile, fbm, n3, G, mix, step, path, blend, atlas, plain } from './sculpt.js';

export const U = 0.005, MID = 788, GROUND = 807, SIZE = 1536;
const at = (x, py, px) => [x * U, (GROUND - py) * U, (MID - px) * U], row = (px, py, x, a, b) => [...at(x, py, px), a * U, (b ?? a) * U];
export const PIVOT = { body: at(0, 807, 788), jaw: at(0, 588, 728), arm: at(108, 505, 797), fore: at(178, 622, 814), clap: at(0, 470, 788) };
export const EYES = at(36, 505, 696);
/* the bell from crown plate to lip: [py, radius] */
const BELL = [[386, 2], [386.5, 30], [388, 52], [393, 57], [400, 68], [410, 82], [421, 91], [431, 97], [434, 102], [438, 102], [441, 99], [446, 100], [467, 102], [470, 107], [476, 107], [480, 103], [500, 104], [540, 106], [580, 110], [620, 117], [650, 124], [675, 133], [690, 141], [694, 147], [700, 147], [704, 146], [730, 157], [734, 162], [739, 162], [743, 160], [752, 169], [765, 178], [775, 183], [779, 187.5], [784, 187.5], [787, 184], [798, 187], [805, 185], [807, 179]];
const rad = y => { let k = 0; while (k < BELL.length - 2 && BELL[k + 1][0] < y) k++; const a = BELL[k], b = BELL[k + 1]; return mix(a[1], b[1], Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0])))); };
/* the mouth's torn edge, one half: [x, py] */
const MOUTH = [[0, 556], [54, 556], [62, 546], [76, 544], [90, 528], [98, 521], [93, 545], [84, 566], [80, 574], [94, 588], [82, 584], [73, 603], [70, 625], [66, 650], [0, 656]];
const EDGE = [...MOUTH, ...MOUTH.slice(1, -1).reverse().map(q => [-q[0], q[1]])];
const inside = (x, y) => { let c = false, d = 1e9; for (let i = 0, j = EDGE.length - 1; i < EDGE.length; j = i++) { const [a, b] = EDGE[i], [e, f] = EDGE[j]; if (b > y !== f > y && x < (e - a) * (y - b) / (f - b) + a) c = !c; const u = e - a, v = f - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))); d = Math.min(d, Math.hypot(x - a - u * t, y - b - v * t)); } return c ? d : -d; };

export function bellShapes(forBake) {
  const names = ['body', 'jaw', 'armL', 'armR', 'foreL', 'foreR', 'chainA', 'chainB', 'glow', 'clap'], parts = {}, sheets = []; for (const k of names) parts[k] = [];
  const skin = (p, g, group, w = 1) => { g.userData.w = w; sheets.push({ p, g, group }); parts[p].push(g); return g; }, own = (p, g) => { plain(g, SIZE); parts[p].push(g); return g; }, white = () => [1, 1, 1], both = f => { for (const s of [1, -1]) f(s, s > 0 ? 'L' : 'R'); };
  const face = (g, f) => { const p = g.attributes.position, n = g.attributes.normal; let s = 0; for (let k = 0; k < p.count; k += 3) { const d = f(p.getX(k), p.getY(k), p.getZ(k)); s += n.getX(k) * d[0] + n.getY(k) * d[1] + n.getZ(k) * d[2]; } if (s < 0) { const i = g.index; for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, a); } for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k)); } return g; };
  const outward = (x, y, z) => [x, 0, z];

  /* ---- bronze: every sheet of the bell uses the same dents and reliefs, so the joins do not show ---- */
  const NOTCH = [[-0.53, 756, 0.085], [0.5, 752, 0.09], [-0.24 + 3.14, 772, 0.07], [2.62, 764, 0.06], [-2.2, 782, 0.05], [1.95, 784, 0.05], [0.02, 797, 0.05], [-1.2, 790, 0.06]];
  const wrap = a => { a = (a + 9.42478) % 6.28319 - 3.14159; return a; };
  const skullBump = (t, py, y, n, r) => { const st = 6.28319 / n, a = (wrap(t) / st - Math.round(wrap(t) / st)) * st * r, d = py - y; return 5.5 * step(1.15, 0.75, Math.hypot(a / 9.5, d / (d > 0 ? 15 : 13))) - 3 * G(Math.abs(a) - 4, 2.4) * G(d - 1, 3) ; };
  const bronze = (t, py) => { let r = rad(py), y = py; r += 2.4 * (fbm(Math.sin(t) * 3 + 4, py * 0.02, Math.cos(t) * 3) - 0.5) * step(387, 400, py);
    if (py > 440 && py < 468) r += skullBump(t, py, 454, 20, 101); if (py > 703 && py < 731) r += skullBump(t, py, 718, 24, 151);
    if (py > 745) for (const [a, top, w] of NOTCH) { const d = Math.abs(wrap(t - a)) / w; if (d < 1) y = Math.min(y, mix(top, 812, d ** 0.8 + 0.1 * (n3(d * 6, a * 9) - 0.5))); } if (y < py) r = Math.min(r, rad(y)) - 1.5 * step(0, 14, py - y); y += (py > 800 ? 3 * (n3(Math.sin(t) * 7, Math.cos(t) * 7) - 0.5) : 0); return [r, y]; };
  const put = (t, r, y) => at(Math.sin(t) * r, y, MID - Math.cos(t) * r);
  const rowsOf = (a, b, n) => { const L = [a]; for (const [y] of BELL) if (y > a && y < b) L.push(y); L.push(b); while (L.length < n + 1) { let k = 0; for (let i = 1; i < L.length - 1; i++) if (L[i + 1] - L[i] > L[k + 1] - L[k]) k = i; L.splice(k + 1, 0, (L[k] + L[k + 1]) / 2); } return L; };   /* rows sit on every edge of the profile, then fill the widest gaps */
  const ring = (a, b, nu, n) => { const L = rowsOf(a, b, n), nv = L.length - 1; return face(patch(nu, nv, (u, v) => { const t = u * 6.28319 - 3.14159, [r, y] = bronze(t, L[Math.round(v * nv)]); return put(t, r, y); }, white, { wrap: true }), outward); };
  skin('body', ring(386, 478, 190, 34), 'top', 1.15); skin('body', ring(696, 807, 200, 36), 'skirt', 1.05);
  skin('body', ring(656, 697, 150, 8), 'low', 0.8);
  { const A = 1.42, L = rowsOf(478, 657, 22); skin('body', face(patch(56, L.length - 1, (u, v) => { const t = mix(A - 0.01, 6.28319 - A + 0.01, u), [r, y] = bronze(t, L[Math.round(v * (L.length - 1))]); return put(t, r, y); }, white), outward), 'back', 1); }
  /* the face: sockets, heavy brows, nose hole, cheekbones and the torn mouth */
  { const A = 1.42, nu = 176, nv = 118, hole = [];
    const g = patch(nu, nv, (u, v) => { const t = mix(-A, A, u), py = mix(478, 657, v); let [r] = bronze(t, py); const x = Math.sin(t) * r, m = Math.abs(x);
      r -= 15 * G(m - 37, 17) * G(py - 505 + (m - 37) * 0.08, 10); r += 9 * G(py - (499 - (m - 8) * 0.42), 6.5) * step(3, 12, m) * step(54, 40, m); r -= 3 * G(m, 5) * G(py - 498, 8);
      r += 13 * Math.min(1, 1.5 * G(m, 44)) * G(py - 543, 21); r -= 13 * G(m - 6.5, 5.5) * G(py - 527, 8) * step(506, 516, py); r += 3 * G(m - 14, 4) * G(py - 528, 12);
      r += 9 * G(m - 68, 13) * G(py - 531, 11); r += 1.6 * Math.cos(x * 0.46) * step(533, 545, py) * step(562, 556, py) * step(56, 48, m);
      const d = inside(x, py + 2 * (n3(x * 0.25, py * 0.25) - 0.5) * 3); if (d > -3) r += 2.5 * G(d + 1, 2.5); if (d > 0) r -= Math.min(11, d * 3.2); hole.push(d > 4 ? 1 : 0); return put(t, r, py); }, white);
    const I = []; for (let k = 0; k < g.index.count; k += 3) { const a = g.index.getX(k), b = g.index.getX(k + 1), c = g.index.getX(k + 2); if (hole[a] && hole[b] && hole[c]) continue; I.push(a, b, c); } g.setIndex(I); skin('body', face(g, outward), 'face', 2); }
  /* inside: a dark hollow and the red heat in its throat (drawn unlit) */
  { const g = patch(40, 26, (u, v) => { const a = u * 6.28319, k = Math.sin(v * 1.5708), d = Math.cos(v * 1.5708); const x = Math.cos(a) * 100 * k ** 0.8, y = 592 + Math.sin(a) * 84 * k; return at(x, y, MID - Math.min(36 + 48 * (1 - d) ** 0.8, Math.sqrt(Math.max(0, (rad(y) - 9) ** 2 - x * x)))); }, (u, v, p) => { const h = G(p[0] / U, 46) * G((GROUND - p[1] / U) - 612, 40), n = 0.7 + 0.6 * n3(p[0] * 9, p[1] * 9); return [0.012 + 0.95 * h * n, 0.001 + 0.075 * h * h * n, 0.001 + 0.01 * h]; }); parts.glow.push(face(g, () => [0, 0, 1])); }
  { const g = patch(80, 6, (u, v) => put(u * 6.28319, mix(178, 60, v), mix(806, 640, v ** 0.6)), (u, v) => blend(0x0c0807, 0x3a0805, v), { wrap: true }); own('body', face(g, () => [0, -1, 0])); }

  /* ---- teeth ---- */
  const tooth = (p, x, y0, y1, r, px, lean) => own(p, tube([row(px + 3, y0 - Math.sign(y1 - y0) * 4, x, r * 0.8), row(px, y0 + (y1 - y0) * 0.12, x, r), row(px - 3, y0 + (y1 - y0) * 0.5, x + lean * 0.3, r * 0.78), row(px - 2, y0 + (y1 - y0) * 0.85, x + lean * 0.85, r * 0.34), row(px + 0.5, y1, x + lean * 1.2, 0.3)], 9, 12, { col: (a, v) => blend(blend(0x4a2a18, 0x8f7848, step(0, 0.35, v)), 0xd2c08a, step(0.4, 1, v) * (0.6 + 0.4 * n3(a * 2, v * 6, x))), bump: (a, v) => 0.12 * (n3(Math.cos(a) * 2 + x, v * 5, Math.sin(a) * 2) - 0.5) }));
  const lip = x => MID - Math.sqrt(Math.max(0, 119 ** 2 - x * x)) + 2; both(s => {
    for (const [x, a, b, r, l] of [[7, 552, 572, 4, -0.5], [20, 550, 578, 4.8, -1.5], [38, 546, 590, 7, -5], [51, 551, 575, 4, -2.5]]) tooth('body', s * x, a, b, r, lip(x), s * l);
    for (const [x, a, b, r, l] of [[7, 632, 615, 4, 0.5], [20, 633, 606, 4.8, 0], [38, 634, 591, 7.5, -3], [52, 624, 600, 4.6, -3]]) tooth('jaw', s * x, a, b, r, lip(x) - 1, s * l);
    /* sinew strung across the corners of the mouth */
    for (const [x, y0, y1, r, q] of [[66, 538, 612, 2.2, 0], [72, 538, 600, 1.7, 3], [79, 534, 590, 2.6, 5], [84, 530, 578, 1.6, 7]]) { const px = z => MID - Math.sqrt(Math.max(0, z * z - x * x)); own('body', tube([row(px(104), y0 - 6, s * x, r * 2.4), row(px(100), mix(y0, y1, 0.3), s * (x - 2), r), row(px(98), mix(y0, y1, 0.65), s * (x - 3), r * 0.8), row(px(102), y1 + 5, s * (x - 3), r * 2.4)], 7, 14, { col: (a, v) => blend(0x2a0808, 0x7c2c28, n3(a * 2, v * 9, q)) })); } });
  /* ---- the jaw: its own piece of bronze, hinged at the corners of the mouth ---- */
  { const J = (off, top) => (u, v) => { const a = u * 2 - 1, t = a * 0.74, x0 = Math.sin(t) * 116, m = Math.abs(x0), edge = mix(637, 606, step(48, 76, m)) - 4.5 * Math.abs(Math.sin(x0 * 0.235 + 1.57)) * step(58, 50, m) + 2 * (n3(a * 14, 3) - 0.5), py = mix(edge - top, 668, v), r = rad(py) + mix(14 * step(80, 30, m) + 2, -3, step(0, 1, v)) + 2.5 * G(v, 0.1) + off; return put(t, r, py); };
    skin('jaw', face(patch(70, 20, J(0, 0), white), outward), 'jaw', 1.8); own('jaw', face(patch(50, 8, J(-9, -1), (u, v) => blend(0x5a1814, 0x1a0505, v * 2)), (x, y, z) => [-x, 0, -z])); own('jaw', face(patch(70, 2, (u, v) => { const a = J(0, 0)(u, 0), b = J(-9, -1)(u, 0); return a.map((q, i) => mix(q, b[i], v)); }, 0x6a2a22), () => [0, 1, 0]));
    own('jaw', face(patch(16, 14, (u, v) => { const a = u * 2 - 1; return at(a * mix(30, 15, v ** 2), 640 - 12 * (1 - a * a) - 7 * Math.sin(v * 3), mix(742, 690, v)); }, (u, v) => blend(0x2a0505, 0x7a1512, v * (1 - Math.abs(u - 0.5)))), () => [0, 1, 0])); }

  /* ---- crown loops and horns ---- */
  for (let k = 0; k < 4; k++) { const a = k * 1.5708, c = Math.cos(a), s = Math.sin(a), q = (o, y, w, d) => [...at(c * o, y, MID + s * o), w * U, d * U]; skin('body', tube([q(0, 341, 9, 7), q(20, 339, 9, 7), q(36, 342, 9, 7.5), q(46, 352, 9, 7.5), q(45, 364, 9, 7), q(37, 375, 9, 6.5), q(35, 384, 9, 7), q(35, 390, 10, 9)], 12, 26, { col: white, side: [-s, 0, c], pow: 4, bump: (u, v) => 0.12 * (n3(Math.cos(u) + k * 5, v * 14, Math.sin(u)) - 0.5) }), 'crown', 1.1); }
  skin('body', tube([row(788, 315, 0, 3), row(788, 316, 0, 10), row(788, 330, 0, 10.5), row(788, 352, 0, 10), row(788, 356, 0, 8.5), row(788, 390, 0, 10)], 16, 14, { col: white, pow: 6 }), 'crown', 1.1);
  both(s => { skin('body', tube([row(789, 419, s * 74, 18), row(789, 411, s * 90, 17.5), row(789, 397, s * 106, 16.5), row(789, 377, s * 118, 15), row(788, 352, s * 122, 12.5), row(787, 328, s * 116, 9), row(786, 309, s * 104, 5), row(785, 296, s * 89, 0.6)], 20, 44, { col: white, bump: (a, v) => 0.05 * Math.sin(v * 70 + Math.sin(a) * 1.5) * step(0.9, 0.5, v) + 0.12 * (n3(Math.cos(a) * 2, v * 7, Math.sin(a) * 2) - 0.5) }), 'horn', 1.2);
    own('body', tube(Array.from({ length: 25 }, (_, i) => { const a = i / 24 * 6.28319, e = 0.72; return row(789 + Math.sin(a) * 20, 413 + Math.cos(a) * 20 * e, s * (85 + Math.cos(a) * 20 * 0.68), 3.6); }), 8, 30, { col: (a, v) => blend(0x241c18, 0x5a4a3c, n3(a, v * 20)), side: [0, 0, 1] })); });

  /* ---- arms ---- */
  both((s, e) => {
    skin('arm' + e, tube([row(797, 492, s * 92, 12, 20), row(798, 512, s * 108, 24, 27), row(800, 548, s * 130, 23, 27), row(804, 582, s * 150, 22, 26), row(810, 612, s * 170, 21, 25), row(814, 632, s * 183, 19, 23), row(814, 640, s * 188, 8, 10)], 26, 34, { col: white, side: [0.85, 0.5, 0], bump: (a, v) => 0.09 * Math.sin(a * 7 + n3(v * 4, s) * 5) * step(0.1, 0.3, v) }), 'flesh', 1);
    const dome = patch(36, 24, (u, v) => { const t = (u * 2 - 1) * 1.75, k = Math.sin(v * 1.5708), y = 520 - 45 * Math.cos(v * 1.5708) * 1 + 26 * v * v + 8 * G(t, 0.4) * step(0.7, 1, v), o = 1 + 0.07 * step(0.9, 0.97, v) + 0.03 * G(t, 0.12) * step(0.2, 0.6, v); return at(s * (104 + 46 * k * o * Math.max(-0.35, Math.cos(t)) + 20 * v * v), y + 6 * step(1.2, 1.75, Math.abs(t)) * v, 797 + 52 * k * o * Math.sin(t)); }, white); skin('arm' + e, face(dome, (x, y, z) => [s, 0.6, 0]), 'plate', 1.15);
    for (const [cx, y, l, w] of [[137, 534, 28, 38], [146, 556, 28, 36]]) skin('arm' + e, face(patch(28, 7, (u, v) => { const t = (u * 2 - 1) * 1.5, o = 1 + 0.06 * v + 0.05 * step(0.8, 0.95, v); return at(s * (cx - 6 + v * 13 + 30 * o * Math.cos(t)), y + l * v + 9 * G(t, 0.5) * v - 3 + 9 * Math.cos(t), 802 + (w + 4) * o * Math.sin(t)); }, white), () => [s, 0.3, 0]), 'plate', 1);
    /* gauntlet */
    skin('fore' + e, tube([row(816, 598, s * 176, 20, 24), row(815, 608, s * 182, 27, 33), row(810, 630, s * 192, 27.5, 33), row(800, 655, s * 206, 25, 30), row(788, 680, s * 219, 24, 28), row(782, 692, s * 225, 28, 31), row(781, 696, s * 227, 27, 30), row(781, 697, s * 226, 17, 22)], 24, 32, { col: white, pow: 2.6, side: [0.9, 0.42, 0], bump: (a, v) => 0.05 * Math.max(0, Math.cos(a - (s > 0 ? 0 : 3.14))) ** 8 }), 'fore', 1.15);
    skin('fore' + e, tube([row(781, 690, s * 224, 14, 21), row(776, 706, s * 229, 16, 27), row(768, 730, s * 236, 16, 32), row(763, 748, s * 238, 14, 32), row(761, 760, s * 236, 8, 27)], 22, 20, { col: white, pow: 2.8, bump: (a, v) => 0.08 * Math.sin(v * 12) }), 'hand', 1.2);
    [[731, 712, 7.5, -4], [749, 738, 8, 6], [768, 764, 8, 4], [785, 786, 7, -6]].forEach(([p0, p1, r, l], i) => { const px = t => mix(p0, p1, t); skin('fore' + e, tube([row(px(0), 748, s * 236, r), row(px(0.35), 768 + l * 0.3, s * 243, r * 1.02), row(px(0.37), 770 + l * 0.3, s * 243, r * 0.84), row(px(0.7), 789 + l * 0.7, s * 241, r * 0.86), row(px(0.72), 791 + l * 0.7, s * 241, r * 0.74), row(px(0.9), 806 + l, s * 234, r * 0.5), row(px(1), 822 + l, s * 221, 0.5)], 10, 22, { col: white, side: [0, 0, 1], bump: (a, v) => 0.06 * Math.sin(v * 30 + i) }), 'finger', 1.2); });
    skin('fore' + e, tube([row(752, 706, s * 216, 9), row(740, 722, s * 205, 9), row(729, 742, s * 197, 7.5), row(725, 755, s * 196, 5.5), row(723, 773, s * 202, 0.5)], 10, 18, { col: white, side: [0, 0, 1] }), 'finger', 1.2);
  });

  /* ---- two chains thrown round him, crossing in front and behind ---- */
  for (const [k, s] of [['chainA', 1], ['chainB', -1]]) { const n = 50, P = i => { const t = i / n * 6.28319, y = 652 + 24 * s * Math.sin(t) + 12 * Math.cos(t) ** 2; return new T.Vector3(...put(t, rad(y) + 8, y)); };
    for (let i = 0; i < n; i++) { const a = P(i - 0.5), b = P(i + 0.5), c = P(i), d = b.clone().sub(a).normalize(), o = new T.Vector3(c.x, 0, c.z).normalize(), x = new T.Vector3().crossVectors(o, d).normalize(), side = i % 2 ? o : x, l = 11.5, w = 5.6; own(k, tube(Array.from({ length: 13 }, (_, j) => { const q = j / 12 * 6.28319, r = c.clone().addScaledVector(d, Math.sin(q) * l * U).addScaledVector(side, Math.sign(Math.cos(q)) * Math.abs(Math.cos(q)) ** 0.6 * w * U); return [r.x, r.y, r.z, 2.5 * U, 2.5 * U]; }), 5, 14, { col: (u, v) => blend(blend(0x140e0b, 0x4a3226, n3(u, v * 7, i)), 0x6e4a32, 0.6 * n3(v * 3, i * 2, 5)), side: side === o ? x.toArray() : o.toArray() })); } }
  own('clap', tube([[0, 0, 0, 0.03], [0, -0.7, 0, 0.035], [0, -0.95, 0, 0.09], [0, -1.12, 0, 0.17], [0, -1.24, 0, 0.12], [0, -1.27, 0, 0.01]], 14, 20, { col: (a, v) => blend(0x1b1410, 0x4c3a2c, n3(a, v * 9)) }));

  atlas(sheets.map(o => o.g), SIZE); if (forBake) return sheets;
  const done = {}, piv = k => { const q = PIVOT[k] || PIVOT[k.replace(/[LR]$/, '')] || PIVOT.body; return k.endsWith('R') ? [-q[0], q[1], q[2]] : q; }, join = new Pile(); for (const k of names) { done[k] = join.one(parts[k]); if (k !== 'clap') { const q = piv(k); done[k].translate(-q[0], -q[1], -q[2]); } }
  { const g = done.body, p = g.attributes.position, n = p.count, a = new Float32Array(n); for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = Math.abs(Math.hypot(x, z) - rad(GROUND - y / U) * U); a[i] = step(0.09, 0.04, d) * step(2.1, 2.0, y); } g.setAttribute('aCrack', new T.BufferAttribute(a, 1)); }   /* where the glowing cracks may run: on the bell's own wall */
  done.pivot = piv; return done;
}
/* the chain he throws: links along +z, as many as are asked for are drawn */
export function throwChain() { const L = [], n = 46, p = 0.21; for (let i = 0; i < n; i++) { const s = i % 2, q = tube(Array.from({ length: 9 }, (_, j) => { const a = j / 8 * 6.28319, c = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.6 * 0.062; return [s ? c : 0, s ? 0 : c, (i + 0.5) * p + Math.sin(a) * 0.135, 0.026, 0.026]; }), 5, 8, { col: (u, v) => blend(0x2a1c14, 0x8a6a4a, n3(u, v * 6, i)), side: s ? [0, 1, 0] : [1, 0, 0] }); L.push(q); } const g = new Pile().one(L); g.userData = { each: g.index.count / n, pitch: p, n }; return g; }
