/* How the heroes move. Every pose is written as where the body, hands and feet should be, and the joints are worked out from that:
   feet stay where they are put down on the ground, both hands really hold a staff, a blade points where it should while the arm follows.
   Moves are lists of key poses in time; when one move cuts into another the difference melts away instead of jumping.
   Angles are degrees seen from the hero: az 0 is straight ahead, plus is to the hero's left; el is up. Distances are metres before the hero's own scale. */
import * as T from './three.module.min.js';
const PI = Math.PI, D = PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, bump = (t, a, b, f = 0.35) => soft((t - a) / f) * soft((b - t) / f), wrap = a => a - 360 * Math.round(a / 360);
/* p: where the hips are off their place. b: hips, c: chest on the hips. gy gx: where the eyes look. r / l: the hands, as a direction from between the shoulders and how far; rd / ld: where the weapon in that hand points; rk lk: how far the elbow is lifted.
   two: the other hand on the staff, at: how far along it. lf rf: the feet. turn: a whole turn of the body. */
const BASE = { px: 0, py: -0.02, pz: 0, bx: 0, by: 0, bz: 0, cx: 0, cy: 0, cz: 0, gy: 0, gx: 0, ra: -48, re: -62, rr: 0.56, rda: -10, rde: 0, rk: 0, la: 48, le: -62, lr: 0.56, lda: 10, lde: 0, lk: 0, two: 0, at: -0.4, lfx: 0.15, lfz: 0.05, lfy: 8, rfx: -0.15, rfz: -0.05, rfy: -14, turn: 0, cant: 0, pull: 0, heel: 0, lfh: 0, rfh: 0, lfp: 0, rfp: 0 }, NAMES = Object.keys(BASE), ANG = new Set(['ra', 'la', 'rda', 'lda']);

/* ---------- key poses ---------- */
/* a table holds [time, {only what changes}]; a channel keeps its last value until it is named again. The curve through the keys never overshoots */
function table(base, keys) {
  const out = {}; for (const n of NAMES) { const xs = [], ys = []; let v = base[n] ?? BASE[n]; keys.forEach(([t, k], i) => { if (n in k || i === 0) { v = k[n] ?? v; xs.push(t); ys.push(v); } }); if (xs[xs.length - 1] < keys[keys.length - 1][0]) { xs.push(keys[keys.length - 1][0]); ys.push(v); }
    const m = xs.length, d = [], h = [], s = []; for (let i = 0; i < m - 1; i++) { h.push(xs[i + 1] - xs[i] || 1e-6); s.push((ys[i + 1] - ys[i]) / h[i]); } for (let i = 0; i < m; i++) d.push(i === 0 || i === m - 1 || s[i - 1] * s[i] <= 0 ? 0 : (() => { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; return (a + b) / (a / s[i - 1] + b / s[i]); })()); out[n] = { xs, ys, d }; }
  return out;
}
function read(tb, t, o) { for (const n of NAMES) { const { xs, ys, d } = tb[n], m = xs.length; if (t <= xs[0]) { o[n] = ys[0]; continue; } if (t >= xs[m - 1]) { o[n] = ys[m - 1]; continue; } let i = 0; while (t > xs[i + 1]) i++; const h = xs[i + 1] - xs[i], u = (t - xs[i]) / h, u2 = u * u, u3 = u2 * u; o[n] = ys[i] * (2 * u3 - 3 * u2 + 1) + d[i] * h * (u3 - 2 * u2 + u) + ys[i + 1] * (3 * u2 - 2 * u3) + d[i + 1] * h * (u3 - u2); } return o; }
/* the same move from the other side */
const FLIP = k => { const o = {}; for (const [n, v] of Object.entries(k)) { if (/^(px|by|bz|cy|cz|gy|turn|cant)$/.test(n)) o[n] = -v; else if (/^r(a|e|r|da|de|k)$/.test(n)) o['l' + n.slice(1)] = n === 'ra' || n === 'rda' ? -v : v; else if (/^l(a|e|r|da|de|k)$/.test(n)) o['r' + n.slice(1)] = n === 'la' || n === 'lda' ? -v : v; else if (/^[lr]f[xyz]$/.test(n)) o[(n[0] === 'l' ? 'r' : 'l') + n.slice(1)] = n[2] === 'z' ? v : -v; else o[n] = v; } return o; };

/* ---------- how each fighter stands: ready for a fight, and at ease ---------- */
const READY = {
  sword: { px: 0.01, py: -0.075, pz: 0.01, bx: 6, by: -22, cx: 7, cy: -8, gy: 0, gx: -2, ra: -58, re: -48, rr: 0.5, rda: 8, rde: 28, rk: 0.1, la: 34, le: -34, lr: 0.5, lda: 0, lde: 0, lfx: 0.17, lfz: 0.24, lfy: 4, rfx: -0.18, rfz: -0.23, rfy: -48 },
  axes: { px: 0, py: -0.105, pz: 0.02, bx: 10, by: 14, cx: 12, cy: 2, gx: -6, ra: -46, re: -42, rr: 0.5, rda: 14, rde: 48, rk: 0.45, la: 36, le: -30, lr: 0.52, lda: -14, lde: 56, lk: 0.45, lfx: 0.2, lfz: -0.2, lfy: 42, rfx: -0.19, rfz: 0.24, rfy: -8 },
  bow: { px: -0.01, py: -0.06, pz: 0, bx: 4, by: -30, cx: 5, cy: -12, gx: -2, la: 26, le: -40, lr: 0.56, lda: -28, lde: 66, lk: 0.25, ra: -52, re: -58, rr: 0.44, rda: 40, rde: 10, rk: 0.35, lfx: 0.16, lfz: 0.22, lfy: 2, rfx: -0.17, rfz: -0.23, rfy: -56 },
  rod: { px: -0.01, py: -0.07, pz: 0, bx: 5, by: -26, cx: 6, cy: -14, gx: -2, la: 24, le: -30, lr: 0.46, lda: 16, lde: 52, lk: 0.2, two: 1, at: -0.42, ra: -50, re: -60, rr: 0.4, rk: 0.2, lfx: 0.17, lfz: 0.24, lfy: 4, rfx: -0.18, rfz: -0.24, rfy: -52 }
};
const EASY = {
  sword: { px: -0.05, py: -0.04, pz: 0, bx: 2, by: -16, bz: -3, cx: 3, cy: 0, cz: 4, ra: -62, re: -62, rr: 0.58, rda: -34, rde: -46, rk: 0.15, la: 36, le: -40, lr: 0.5, lfx: 0.22, lfz: 0.2, lfy: 24, rfx: -0.15, rfz: -0.12, rfy: -34 },
  axes: { px: 0.05, py: -0.045, pz: 0, bx: 2, by: 12, bz: 3, cx: 4, cz: -4, ra: -50, re: -60, rr: 0.57, rda: -24, rde: -34, rk: 0.25, la: 60, le: -60, lr: 0.57, lda: 24, lde: -38, lk: 0.25, lfx: 0.17, lfz: -0.12, lfy: 34, rfx: -0.22, rfz: 0.2, rfy: -20 },
  bow: { px: -0.05, py: -0.04, pz: 0, bx: 2, by: -20, bz: -3, cx: 3, cz: 4, la: 34, le: -56, lr: 0.56, lda: -16, lde: 70, lk: 0.15, ra: -58, re: -58, rr: 0.5, rda: 40, rde: 0, rk: 0.4, lfx: 0.21, lfz: 0.2, lfy: 18, rfx: -0.14, rfz: -0.13, rfy: -38 },
  rod: { px: 0.045, py: -0.04, pz: 0.01, bx: 4, by: -18, bz: 3, cx: 4, cy: 0, cz: -4, la: 30, le: -24, lr: 0.48, lda: 24, lde: 76, lk: 0.15, two: 0, ra: -58, re: -58, rr: 0.5, rda: 40, rde: 0, rk: 0.4, lfx: 0.17, lfz: 0.18, lfy: 14, rfx: -0.19, rfz: -0.15, rfy: -40 }
};
/* ---------- the blows. Time runs from 0 to 1 through a blow; the edge bites between about 0.29 and 0.52 ---------- */
const S0 = READY.sword, CUT1 = [[0, { ...S0, px: -0.02, by: -34, cy: -26 }],
  [0.2, { px: -0.05, py: -0.09, pz: -0.05, bx: 2, by: -42, cx: 0, cy: -38, cz: 7, ra: -100, re: 26, rr: 0.48, rda: -176, rde: 52, rk: 0.85, la: 38, le: -18, lr: 0.52, lfx: 0.15, lfz: 0.34 }],
  [0.29, { px: -0.01, py: -0.11, pz: 0.04, by: -24, cy: -26, cz: 2, ra: -76, re: 24, rr: 0.6, rda: -122, rde: 44, rk: 0.7 }],
  [0.38, { pz: 0.12, bx: 9, by: 4, cx: 8, cy: 6, cz: -4, ra: -18, re: -6, rr: 0.73, rda: -20, rde: 4, rk: 0.35, la: 60, le: -34 }],
  [0.5, { px: 0.03, py: -0.15, pz: 0.14, bx: 11, by: 26, cx: 10, cy: 34, cz: -9, ra: 46, re: -40, rr: 0.62, rda: 78, rde: -34, rk: 0.25, la: 96, le: -46, lr: 0.5 }],
  [0.66, { py: -0.14, by: 32, cy: 42, ra: 70, re: -42, rr: 0.54, rda: 138, rde: -36, rk: 0.35 }],
  [1, { py: -0.11, pz: 0.08, bx: 8, by: 14, cx: 7, cy: 20, cz: -3, ra: 52, re: -38, rr: 0.48, rda: 128, rde: -12, la: 74, le: -44 }]];
const CUT2 = [[0, CUT1[CUT1.length - 1][1]],
  [0.2, { ...S0, px: 0.04, py: -0.12, pz: 0.02, bx: 5, by: 36, cx: 4, cy: 44, cz: -6, ra: 80, re: -36, rr: 0.44, rda: 172, rde: -20, rk: 0.5, la: 104, le: -36, lr: 0.46, lfx: 0.18, lfz: -0.2, lfy: 40, rfx: -0.16, rfz: 0.32, rfy: -6 }],
  [0.29, { by: 24, cy: 30, ra: 62, re: -36, rr: 0.54, rda: 126, rde: -24 }],
  [0.38, { pz: 0.12, bx: 9, by: 0, cx: 6, cy: -2, cz: 2, ra: 10, re: -12, rr: 0.74, rda: 16, rde: 4, rk: 0.4, la: 84, le: -40 }],
  [0.5, { px: -0.03, py: -0.12, pz: 0.13, bx: 8, by: -22, cx: 2, cy: -26, cz: 6, ra: -52, re: 16, rr: 0.7, rda: -80, rde: 36, rk: 0.4, la: 58, le: -30, lr: 0.52 }],
  [0.66, { by: -28, cy: -34, ra: -72, re: 22, rr: 0.62, rda: -130, rde: 56 }],
  [1, { py: -0.1, pz: 0.05, bx: 6, by: -22, cx: 4, cy: -18, cz: 2, ra: -68, re: -18, rr: 0.51, rda: -74, rde: 46, la: 44, le: -32 }]];
const SPIN = [[0, CUT2[CUT2.length - 1][1]],
  [0.16, { ...S0, py: -0.2, pz: -0.03, bx: 12, by: -34, cx: 12, cy: -48, ra: -108, re: -16, rr: 0.52, rda: -170, rde: 4, rk: 0.6, la: 20, le: -14, lr: 0.5, lfx: 0.12, lfz: 0.26, rfx: -0.2, rfz: -0.2, turn: 0, heel: 0, gy: 30 }],
  [0.24, { py: -0.2, turn: -10, gy: 40 }],
  [0.34, { py: -0.08, by: -12, cx: 5, cy: -20, ra: -82, re: -6, rr: 0.72, rda: -104, rde: 0, rk: 0.3, la: 88, le: -4, lr: 0.6, lfx: 0.06, lfz: 0.06, rfx: -0.16, rfz: -0.3, turn: 80, heel: 0.6 }],
  [0.5, { py: -0.06, turn: 215, rda: -100, heel: 1, rfx: -0.24, rfz: -0.22 }],
  [0.7, { py: -0.17, pz: 0.08, bx: 10, by: 12, cx: 10, cy: 12, ra: -34, re: -20, rr: 0.7, rda: -30, rde: -14, la: 92, le: -20, lfx: 0.18, lfz: -0.26, lfy: 44, rfx: -0.16, rfz: 0.32, rfy: -4, turn: 360, heel: 0, gy: 0 }],
  [0.82, { py: -0.2, by: 24, cy: 26, ra: 34, re: -34, rr: 0.6, rda: 70, rde: -24 }],
  [1, { py: -0.15, pz: 0.05, by: 14, cy: 14, ra: 26, re: -36, rr: 0.54, rda: 60, rde: -10, la: 60, le: -34 }]];
/* the axes: over the shoulder and down through the target, right then left, then both together out of a short hop */
const A0 = READY.axes, CHOP1 = [[0, { ...A0, by: -8, cy: -12 }],
  [0.2, { px: -0.03, py: -0.05, pz: -0.05, bx: -5, by: -28, cx: -10, cy: -34, cz: 8, ra: -42, re: 42, rr: 0.46, rda: -20, rde: 138, rk: 0.8, la: 40, le: -10, lr: 0.52, lda: -20, lde: 60, lfx: 0.17, lfz: 0.32, lfy: 6, rfx: -0.18, rfz: -0.2, rfy: -44 }],
  [0.28, { pz: 0.03, bx: 2, by: -16, cx: -2, cy: -18, ra: -34, re: 50, rr: 0.56, rde: 116, rk: 0.7 }],
  [0.38, { pz: 0.13, py: -0.13, bx: 13, by: 6, cx: 14, cy: 8, cz: -5, ra: -10, re: 8, rr: 0.76, rda: 4, rde: 24, rk: 0.35, la: 66, le: -36, lda: 6, lde: 20 }],
  [0.5, { py: -0.19, pz: 0.14, bx: 17, by: 20, cx: 22, cy: 26, cz: -8, ra: 14, re: -40, rr: 0.66, rda: 22, rde: -58, rk: 0.3, la: 92, le: -46, lr: 0.52, lda: 40, lde: 0 }],
  [0.66, { py: -0.18, by: 24, cy: 30, ra: 30, re: -56, rr: 0.6, rda: 44, rde: -86 }],
  [1, { py: -0.14, pz: 0.06, bx: 12, by: 16, cx: 14, cy: 18, cz: -4, ra: 8, re: -50, rr: 0.54, rda: 40, rde: -30, la: 64, le: -20, lr: 0.5, lda: 10, lde: 60 }]];
const CHOP2 = CHOP1.map(([t, k], i) => [t, i ? FLIP({ ...A0, ...k }) : { ...A0, ...CHOP1[CHOP1.length - 1][1] }]); { let run = { ...FLIP({ ...A0, by: -8, cy: -12 }) }; for (let i = 1; i < CHOP1.length; i++) { run = { ...run, ...FLIP(CHOP1[i][1]) }; CHOP2[i][1] = { ...run }; } }
const HOP = [[0, CHOP2[CHOP2.length - 1][1]],
  [0.14, { ...A0, py: -0.24, pz: -0.02, bx: 20, by: 0, cx: 16, cy: 0, ra: -40, re: -52, rr: 0.5, rda: -30, rde: -20, la: 40, le: -52, lr: 0.5, lda: 30, lde: -20, lfx: 0.17, lfz: 0.02, lfy: 12, rfx: -0.17, rfz: 0.0, rfy: -12, heel: 0.2 }],
  [0.31, { py: 0.13, pz: 0.06, bx: -8, cx: -20, gx: -4, ra: -26, re: 58, rr: 0.5, rda: -10, rde: 146, rk: 0.7, la: 26, le: 58, lr: 0.5, lda: 10, lde: 146, lk: 0.7, lfz: -0.12, rfz: -0.02, heel: 1 }],
  [0.38, { py: 0.08, bx: 4, cx: -8, re: 52, rde: 112, le: 52, lde: 112 }],
  [0.47, { py: -0.26, pz: 0.12, bx: 26, cx: 26, gx: -14, ra: -12, re: -34, rr: 0.7, rda: 0, rde: -44, rk: 0.4, la: 12, le: -34, lr: 0.7, lda: 0, lde: -44, lk: 0.4, lfx: 0.2, lfz: -0.22, lfy: 32, rfx: -0.18, rfz: 0.3, rfy: -6, heel: 0 }],
  [0.62, { py: -0.29, bx: 28, cx: 28, ra: -14, re: -44, rr: 0.66, rde: -62, la: 14, le: -44, lr: 0.66, lde: -62 }],
  [1, { py: -0.15, pz: 0.05, bx: 14, cx: 14, gx: -6, ra: -36, re: -48, rr: 0.54, rda: 4, rde: 10, la: 34, le: -46, lr: 0.54, lda: -4, lde: 14 }]];
/* the staff in both hands: brought down on them with the crystal end, then swept up from below */
const R0 = READY.rod, STAFF1 = [[0, R0],
  [0.2, { px: -0.03, py: -0.05, pz: -0.06, bx: -4, by: -36, cx: -8, cy: -30, cz: 6, la: -8, le: 26, lr: 0.42, lda: -40, lde: 124, lk: 0.6, two: 1, at: -0.4, lfz: 0.34, rk: 0.4 }],
  [0.28, { pz: 0.03, bx: 2, by: -24, cx: 0, cy: -18, la: 0, le: 30, lr: 0.5, lda: -26, lde: 104 }],
  [0.38, { py: -0.12, pz: 0.13, bx: 13, by: -4, cx: 13, cy: 0, cz: -3, la: 8, le: 6, lr: 0.66, lda: 2, lde: 18, lk: 0.4 }],
  [0.5, { py: -0.18, pz: 0.14, bx: 16, by: 6, cx: 20, cy: 10, la: 12, le: -24, lr: 0.62, lda: 10, lde: -36 }],
  [0.66, { py: -0.17, la: 14, le: -32, lr: 0.58, lda: 14, lde: -46 }],
  [1, { py: -0.12, pz: 0.05, bx: 9, by: -4, cx: 10, cy: 0, cz: 0, la: 18, le: -34, lr: 0.5, lda: 26, lde: -14 }]];
const STAFF2 = [[0, STAFF1[STAFF1.length - 1][1]],
  [0.2, { ...R0, px: 0.03, py: -0.17, pz: -0.01, bx: 14, by: 22, cx: 12, cy: 26, cz: -8, la: 44, le: -48, lr: 0.52, lda: 96, lde: -34, two: 1, at: -0.4, lfx: 0.18, lfz: -0.22, lfy: 42, rfx: -0.16, rfz: 0.3, rfy: -6 }],
  [0.28, { py: -0.15, pz: 0.06, by: 16, cy: 18, la: 34, le: -42, lda: 60, lde: -30 }],
  [0.38, { py: -0.08, pz: 0.12, bx: 4, by: -2, cx: 0, cy: 0, cz: 0, la: 12, le: -14, lr: 0.62, lda: 8, lde: 12, lk: 0.4 }],
  [0.5, { px: -0.02, py: -0.04, pz: 0.12, bx: -2, by: -20, cx: -8, cy: -20, cz: 6, la: -4, le: 14, lr: 0.54, lda: -46, lde: 62, lk: 0.6 }],
  [0.66, { by: -26, cy: -24, la: -8, le: 18, lr: 0.48, lda: -70, lde: 80 }],
  [1, { py: -0.07, pz: 0.03, bx: 3, by: -22, cx: 2, cy: -16, cz: 2, la: 8, le: -10, lr: 0.46, lda: -20, lde: 70, lk: 0.3 }]];
/* the bow as a club, in the left hand alone */
const B0 = READY.bow, BOW1 = [[0, B0],
  [0.2, { px: 0.03, py: -0.08, pz: -0.03, bx: 2, by: 20, cx: 0, cy: 34, cz: -5, la: 104, le: 6, lr: 0.5, lda: 150, lde: 40, lk: 0.7, ra: -30, re: -30, rr: 0.44, lfx: 0.18, lfz: -0.2, lfy: 40, rfx: -0.16, rfz: 0.32, rfy: -6 }],
  [0.28, { pz: 0.04, by: 12, cy: 18, la: 78, le: 6, lr: 0.6, lda: 112, lde: 26 }],
  [0.38, { py: -0.12, pz: 0.12, bx: 9, by: -6, cx: 8, cy: -10, la: 16, le: -4, lr: 0.72, lda: 14, lde: 6, lk: 0.4, ra: -64, re: -36 }],
  [0.5, { px: -0.03, py: -0.14, pz: 0.13, by: -24, cy: -34, cz: 6, la: -48, le: -14, lr: 0.62, lda: -84, lde: -6, ra: -86, re: -40, rr: 0.5 }],
  [0.66, { by: -28, cy: -40, la: -66, le: -16, lr: 0.52, lda: -130, lde: 4 }],
  [1, { py: -0.1, pz: 0.05, bx: 6, by: -24, cx: 5, cy: -28, cz: 2, la: -46, le: -24, lr: 0.46, lda: -104, lde: 30, ra: -66, re: -46 }]];
const BOW2 = [[0, BOW1[BOW1.length - 1][1]],
  [0.2, { ...B0, px: -0.03, py: -0.13, pz: 0, bx: 8, by: -34, cx: 6, cy: -42, cz: 5, la: -72, le: -26, lr: 0.42, lda: -150, lde: -10, lk: 0.5, ra: -80, re: -40, rr: 0.48, lfx: 0.17, lfz: 0.34, lfy: 4, rfx: -0.18, rfz: -0.2, rfy: -48 }],
  [0.28, { pz: 0.05, by: -22, cy: -26, la: -46, le: -20, lr: 0.52, lda: -108, lde: -6 }],
  [0.38, { py: -0.1, pz: 0.12, bx: 6, by: 0, cx: 2, cy: 2, la: 12, le: 0, lr: 0.74, lda: 2, lde: 10, lk: 0.4, ra: -58 }],
  [0.5, { px: 0.03, py: -0.08, pz: 0.12, bx: 2, by: 20, cx: -4, cy: 28, cz: -6, la: 72, le: 16, lr: 0.68, lda: 96, lde: 34, ra: -40, re: -44 }],
  [0.66, { by: 24, cy: 34, la: 90, le: 20, lr: 0.6, lda: 136, lde: 48 }],
  [1, { py: -0.08, pz: 0.04, by: 6, cy: 12, cx: 2, cz: 0, la: 62, le: -12, lr: 0.52, lda: 50, lde: 66, ra: -46, re: -54 }]];
/* ---------- the rod's own spell. draw: the staff is swept back and up while light gathers in the crystal, the back leg loads. loose: it is driven at the target from the back foot, kicks, and comes to rest ---------- */
const CAST = [[0, R0],
  [0.1, { px: -0.04, py: -0.11, pz: -0.05, bx: -2, by: -30, cx: -3, cy: -16, cz: 5, la: -4, le: -12, lr: 0.34, lda: 2, lde: 82, lk: 0.5, two: 1, at: -0.32, rk: 0.35, lfz: 0.3 }],
  [0.2, { py: -0.12, pz: -0.08, bx: -5, by: -34, cx: -7, cy: -20, cz: 7, la: -16, le: -2, lr: 0.32, lda: -14, lde: 108, lk: 0.7 }],
  [0.7, { px: -0.06, py: -0.145, pz: -0.1, bx: -7, by: -38, cx: -10, cy: -24, cz: 9, la: -24, le: 4, lr: 0.32, lda: -30, lde: 124, lk: 0.8 }]];
const HURL = [[0, { ...R0, ...CAST[2][1], px: -0.05, lk: 0.7, two: 1, at: -0.32, rk: 0.35, lfz: 0.3 }],
  [0.07, { px: 0.0, py: -0.13, pz: 0.12, bx: 11, by: -14, cx: 10, cy: -10, cz: -2, la: 6, le: 2, lr: 0.7, lda: 1, lde: 16, lk: 0.35, lfz: 0.4, rfz: -0.26 }],
  [0.11, { py: -0.16, pz: 0.15, bx: 13, by: -8, cx: 12, cy: -4, la: 7, le: -4, lr: 0.74, lda: 1, lde: 7, at: -0.42 }],
  [0.21, { py: -0.12, pz: 0.06, bx: 3, by: -18, cx: 0, cy: -14, la: 8, le: 2, lr: 0.56, lda: 6, lde: 36 }],   // the kick
  [0.34, { py: -0.12, pz: 0.07, bx: 7, by: -16, cx: 6, cy: -12, cz: 0, la: 12, le: -12, lr: 0.58, lda: 6, lde: 22, lk: 0.3 }],
  [0.62, { ...R0, lfz: 0.32 }]];
/* ---------- the bow: side on, drawn to the cheek, then the string hand flies back ---------- */
const AIM = [[0, { ...B0, by: -38, cy: -16 }],
  [0.1, { px: -0.03, py: -0.08, pz: -0.01, bx: 0, by: -40, cx: 0, cy: -16, cz: 0, gx: 0, la: 8, le: 8, lr: 0.7, lda: 0, lde: 90, lk: 0.8, rk: 1, lfx: 0.13, lfz: 0.3, lfy: -4, rfx: -0.16, rfz: -0.27, rfy: -62, cant: 12, pull: 0.12 }],
  [0.3, { px: -0.045, py: -0.09, by: -42, cy: -18, cz: 3, la: 5, le: 8, lr: 0.76, pull: 0.72 }],
  [0.7, { px: -0.05, py: -0.1, by: -43, cy: -19, cz: 4, pull: 1 }]];
/* ---------- the dash, in seconds: push off, fly low, land on the leading foot, sink, come up ready ---------- */
const DASH = w => { const A = READY[w], arms = { sword: [{ ra: -104, re: -38, rr: 0.56, rda: -140, rde: 0, rk: 0.5, la: 20, le: -22, lr: 0.5 }, { ra: -96, re: -40, rr: 0.54, rda: -140, rde: -4, la: 70, le: -26, lr: 0.56 }], axes: [{ ra: -122, re: -38, rr: 0.54, rda: -166, rde: 0, rk: 0.5, la: 122, le: -38, lr: 0.54, lda: 166, lde: 0, lk: 0.5 }, { ra: -80, re: -34, rr: 0.56, rda: -60, rde: 10, la: 80, le: -34, lr: 0.56, lda: 60, lde: 10 }], bow: [{ la: 88, le: -40, lr: 0.52, lda: 60, lde: 14, ra: -110, re: -44, rr: 0.5 }, { la: 56, le: -36, lr: 0.56, lda: 10, lde: 40, ra: -70, re: -30, rr: 0.52 }], rod: [{ two: 1, at: -0.4, la: 52, le: -40, lr: 0.46, lda: 62, lde: 6, lk: 0.3 }, { two: 1, la: 34, le: -36, lr: 0.48, lda: 30, lde: 26 }] }[w];
  return [[0, { ...A }],
  [0.05, { py: -0.15, pz: 0.12, bx: 24, by: -12, cx: 12, cy: -4, cz: 0, gx: 4, lfx: 0.13, lfz: 0.42, lfy: 0, lfh: 0.2, lfp: 0.1, rfx: -0.13, rfz: -0.52, rfy: -8, rfh: 0.02, rfp: 0.8 }],
  [0.12, { py: -0.06, pz: 0.14, bx: 28, cx: 12, ...arms[0], lfz: 0.62, lfh: 0.26, lfp: -0.15, rfz: -0.66, rfh: 0.3, rfp: 1.25 }],
  [0.2, { py: -0.13, pz: 0.06, bx: 20, cx: 10, lfz: 0.56, lfh: 0.06, lfp: -0.3, rfz: -0.5, rfh: 0.3, rfp: 1.1 }],
  [0.27, { py: -0.25, pz: 0.0, bx: 12, by: -20, cx: 12, cy: -8, ...arms[1], lfz: 0.4, lfh: 0, lfp: 0, rfx: -0.17, rfz: -0.34, rfy: -30, rfh: 0.06, rfp: 0.6 }],
  [0.36, { py: -0.21, pz: -0.03, bx: 8, cx: 10, lfz: 0.32, rfz: -0.28, rfh: 0, rfp: 0.25 }],
  [0.5, { ...A, rfp: 0, rfh: 0, lfp: 0, lfh: 0 }]]; };
const TDASH = {}; for (const w in READY) TDASH[w] = table(BASE, DASH(w));
const CUTS = { sword: [CUT1, CUT2, SPIN], axes: [CHOP1, CHOP2, HOP], rod: [STAFF1, STAFF2], bow: [BOW1, BOW2] }, BLOW = {}; for (const w in CUTS) BLOW[w] = CUTS[w].map(k => table(BASE, k));
const TCAST = table(BASE, CAST), THURL = table(BASE, HURL), TAIM = table(BASE, AIM);

/* ---------- the joints, worked out from the hands and feet ---------- */
const X = new T.Vector3(1, 0, 0), v0 = new T.Vector3(), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), v4 = new T.Vector3(), v5 = new T.Vector3(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), e0 = new T.Euler(), m0 = new T.Matrix4(), m1 = new T.Matrix4();
function frame(a, b, m) { v3.copy(a).normalize(); v4.copy(b).addScaledVector(v3, -b.dot(v3)); if (v4.lengthSq() < 1e-8) v4.set(0, 0, 1).addScaledVector(v3, -v3.z); v4.normalize(); return m.makeBasis(v3, v4, v5.crossVectors(v3, v4)); }
/* two bones: a turns at its root, b hinges about its own x. at: the target from a's root; pole: where the joint between them should point; bend: which way the hinge goes */
function reach(a, b, end, at, pole, bend) {
  const E = b.position, h = end, d = clamp(at.length(), 0.12, (E.length() + h.length()) * 0.992), A = E.y * h.y + E.z * h.z, B = E.z * h.y - E.y * h.z, C = (d * d - E.lengthSq() - h.lengthSq()) / 2 - E.x * h.x, R = Math.hypot(A, B), th = Math.atan2(B, A) + bend * Math.acos(clamp(C / R, -1, 1));
  b.quaternion.setFromAxisAngle(X, th); v0.copy(h).applyQuaternion(b.quaternion).add(E); frame(v0, X, m0); v1.crossVectors(at, pole); frame(at, v1, m1); a.quaternion.setFromRotationMatrix(m1.multiply(m0.transpose()));
}

export function makeMoves({ K, hero, heroes, P, look, legacy, calm }) {
  for (const o of [K.sword, K.axR, K.axL, K.bow]) o.userData.q = new T.Quaternion();
  const cur = { ...BASE }, want = { ...BASE }, off = {}, tmp = { ...BASE }, tmp2 = { ...BASE }; let dtNow = 0, ouchA = 0, ouchS = 1, ouchW = 0, waitT = 0, coolWas = 0, dashN = 0, key = '', bt = 1, bT = 0.2, wasOld = false, oldW = 0, fight = 0, lull = 9, phase = 0, go = 0, shotT = 9, shotWas = 0, ax = 0, az = 0, edgeR = new T.Vector3(0, -0.4, 1), edgeL = new T.Vector3(0, -0.4, 1), turnWas = 0, first = true;
  const JOINTS = [K.body, K.chest, K.head, K.l.a, K.l.e, K.l.f, K.r.a, K.r.e, K.r.f, K.L.a, K.L.e, K.R.a, K.R.e, K.sword, K.axR, K.axL, K.bow], keep = JOINTS.map(() => new T.Quaternion()), rig = new T.Vector3(), rigK = new T.Vector3();
  const F = ['l', 'r'].map((n, i) => ({ n, s: i ? -1 : 1, x: 0, z: 0, y: 0, yaw: 0, pitch: 0, on: 1, x0: 0, z0: 0, yaw0: 0, T: 0.2, ox: 0, oy: 0, oz: 0, op: 0, ow: 0, gone: true }));
  const inv = new T.Quaternion(), hy = new T.Quaternion(), C = new T.Vector3(), tR = new T.Vector3(), tL = new T.Vector3(), dR = new T.Vector3(), dL = new T.Vector3(), pR = new T.Vector3(), pL = new T.Vector3(), pw = new T.Vector3(), lastR = new T.Vector3(), lastL = new T.Vector3(), sh = new T.Vector3(), tip = new T.Vector3();
  const ball = (o, az, el, r) => o.set(Math.sin(az * D) * Math.cos(el * D) * r, Math.sin(el * D) * r, Math.cos(az * D) * Math.cos(el * D) * r);
  const kind = () => P.weapon === 'bow' ? (P.rod ? 'rod' : 'bow') : P.weapon || 'sword';
  /* where a hinge joint sits, in the hero's own space, from the rotations set so far */
  const chestQ = new T.Quaternion(), chestP = new T.Vector3();
  function trunk(t) {
    e0.set(t.bx * D, t.by * D, t.bz * D, 'YXZ'); K.body.quaternion.setFromEuler(e0); e0.set(t.cx * D, t.cy * D, t.cz * D, 'YXZ'); K.chest.quaternion.setFromEuler(e0);
    chestQ.copy(K.body.quaternion).multiply(K.chest.quaternion); chestP.copy(K.chest.position).applyQuaternion(K.body.quaternion).add(K.body.position).add(K.rig.position);
    e0.set(t.gx * D, t.gy * D, -t.cz * 0.3 * D, 'YXZ'); q0.setFromEuler(e0); q1.copy(chestQ).invert().multiply(q0); K.head.quaternion.identity().slerp(q1, 0.86);
  }
  function arm(A, s, at, pole, dir, edge, W, hold) {   // at, dir, edge in hero space
    inv.copy(chestQ).invert(); pw.copy(at).sub(v0.copy(A.a.position).applyQuaternion(chestQ).add(chestP)).applyQuaternion(inv); reach(A.a, A.e, A.hand.position, pw, v2.copy(pole).applyQuaternion(inv), -1);
    /* the forearm rolls until the fist lies along the grip, as far as an arm can */
    q0.copy(chestQ).multiply(A.a.quaternion).multiply(A.e.quaternion).invert(); const d = v2.copy(dir).applyQuaternion(q0), h = v3.copy(A.hand.position).normalize(), z = v4.set(0, 0, 1).addScaledVector(h, -h.z).normalize(), y = v5.crossVectors(h, z), a = d.dot(z), b = d.dot(y), m = Math.hypot(a, b); let roll = clamp(Math.atan2(b, a), -1.7, 1.7) * soft(m * 1.6) * hold;
    if (A.roll === undefined) A.roll = roll; A.roll += (roll - A.roll) * A.k; A.e.quaternion.multiply(q1.setFromAxisAngle(h, A.roll));
    if (W) { q0.copy(chestQ).multiply(A.a.quaternion).multiply(A.e.quaternion).invert(); m0.makeBasis(v1.crossVectors(v0.copy(dir).normalize(), v2.copy(edge).addScaledVector(v0, -edge.dot(v0)).normalize()), v0, v2); W.quaternion.copy(q0).multiply(q1.setFromRotationMatrix(m0)); }
  }
  const ank = heroes.ankle;
  function leg(L, f, t) {   // f: ankle place in hero space, its turn and pitch
    pw.set(f.hx, f.hy, f.hz).sub(K.rig.position).sub(L.a.position); const yw = f.hyaw * 0.75; v2.set(-Math.sin(yw) - f.s * 0.1, -0.05, -Math.cos(yw)); reach(L.a, L.e, L.f.position, pw, v2, 1);
    e0.set(f.hpitch, f.hyaw, 0, 'YXZ'); q1.setFromEuler(e0); q0.copy(L.a.quaternion).multiply(L.e.quaternion).invert(); L.f.quaternion.copy(q0).multiply(q1); const a = 2 * Math.acos(clamp(Math.abs(L.f.quaternion.w), 0, 1)); if (a > 1.0) L.f.quaternion.slerp(q2.identity(), 1 - 1.0 / a);
  }
  const api = {
    get cast() { return key; }, F, cur, tables: { BLOW, TCAST, THURL, TAIM },
    /* true while the crystal gathers light, 0..1, and how long since it let go */
    glow: 0, since: 9,
    set(dt, near) {
      dtNow = dt;
      const w = kind(), sc = hero.scale.x, sp = Math.hypot(P.vx, P.vz), swing = P.swing > 0, dash = P.dash > 0, q = swing ? 1 - P.swing / P.dur : 0, sf = Math.sin(P.face), cf = Math.cos(P.face);
      if (P.shot > shotWas) shotT = 0; else shotT += dt; shotWas = P.shot; const bow = P.weapon === 'bow', away = P.weapon === 'axes' && (P.throw > 0 || P.away || P.grab > 0 || P.gt > 0);
      lull = near || swing || P.draw > 0 || P.ouch > 0 || away ? 0 : lull + dt; fight += (soft((P.camp ? 3.2 : 14) - lull) - fight) * (1 - Math.exp(-5 * dt));
      /* which move is on */
      const dashing = P.cool > 0.29 && !swing && !P.emote && (dash || sp < 2.6 || 0.75 - P.cool < 0.27), old = P.down || P.emote; let mode, T_ = 0.2;
      if (P.down) mode = 'down'; else if (swing) { mode = 'cut' + P.cut; T_ = P.hit ? 0.1 : 0.1; } else if (P.emote) mode = 'emote'; else if (dashing && P.draw <= 0) { mode = 'dash' + (P.cool > coolWas ? ++dashN : dashN); T_ = 0.075; } coolWas = P.cool; if (mode) ; else if (bow && P.draw > 0) { mode = 'draw'; T_ = 0.12; } else if (bow && P.rod && shotT < 0.62 && sp < 2.8) { mode = 'hurl'; T_ = 0.05; } else if (bow && !P.rod && (P.shot > 0 || shotT < 0.34 && sp < 2.8)) { mode = 'shot'; T_ = 0.1; } else if (away) { mode = P.throw > 0 ? 'throw' : 'wait'; T_ = P.throw > 0 ? 0.07 : 0.12; } else { mode = 'free'; T_ = key.startsWith('cut') ? (sp > 1 ? 0.24 : 0.36) : key.startsWith('dash') ? 0.18 : 0.26; }
      const change = mode !== key; if (change) { key = mode; }
      /* walking: the ground carries each planted foot back exactly as fast as the hero goes forward */
      go += ((sp > 0.3 && !swing && !dash ? 1 : 0) - go) * (1 - Math.exp(-14 * dt)); const R = soft((sp - 1.7) / 1.7), slow = P.draw > 0 || away ? 0.8 : 1, stride = mix(1.22, 2.35, R) * slow, duty = mix(0.6, 0.4, R); if (sp > 0.3) phase = (phase + sp * dt / stride) % 1;
      const vx = sp > 0.05 ? (P.vx * cf - P.vz * sf) / sp : 0, vz = sp > 0.05 ? (P.vx * sf + P.vz * cf) / sp : 1;
      const k = 1 - Math.exp(-9 * dt); ax += (clamp((P.ax * cf - P.az * sf) / 14, -1, 1) - ax) * k; az += (clamp((P.ax * sf + P.az * cf) / 14, -1, 1) - az) * k;
      if (old) { api.glow += (0 - api.glow) * k; legacy(dt, false); settle(dt, true); return; }
      const t = want; Object.assign(t, BASE);
      free(t, w, sp, R, vx, vz, duty, dt);
      if (key.startsWith('cut')) read(BLOW[w][Math.min(P.hit, BLOW[w].length - 1)], q, t);
      else if (key.startsWith('dash')) { read(TDASH[w], 0.75 - P.cool, tmp); Object.assign(t, tmp); }
      else if (key === 'draw' || key === 'shot') { if (P.rod) read(TCAST, P.draw, tmp); else { read(TAIM, key === 'draw' ? P.draw : 0.7, tmp); if (key === 'shot') { const s = soft(shotT / 0.12), e = soft((shotT - 0.16) / 0.18); tmp.pull = 0; tmp.ra = mix(-46, -98, s); tmp.re = 6; tmp.rr = mix(0.36, 0.5, s); tmp.rk = 1; tmp.cx -= 4 * s * (1 - e); tmp.lda -= 14 * s; tmp.lde -= 26 * s; tmp.le -= 5 * s; tmp.free = s; } } upper(t, tmp, sp); }
      else if (key === 'hurl') { read(THURL, shotT, tmp); upper(t, tmp, sp); }
      else if (key === 'throw' || key === 'wait') toss(t, sp);
      if (P.ouch > ouchW + 0.05) ouchS = -ouchS; ouchW = P.ouch; ouchA += ((P.ouch > 0 ? soft(P.ouch / 0.2) : 0) - ouchA) * (1 - Math.exp(-32 * dt)); if (ouchA > 0.01) { const a = ouchA; const y = ouchS * a; t.bx -= 20 * a; t.cx -= 22 * a; t.by += 14 * y; t.cy += 24 * y; t.bz += 7 * y; t.gx += 18 * a; t.gy += 26 * y; t.pz -= 0.16 * a; t.px -= 0.05 * y; t.py -= 0.1 * a; t.rr -= 0.05 * a; t.ra -= 30 * a; t.re += 14 * a; t.la += 30 * a; t.le += 18 * a; }
      /* leaning into starts, stops and turns */
      if (!swing && !key.startsWith('dash')) { t.bx += az * 7; t.bz -= ax * 7; t.pz += az * 0.035; t.px += ax * 0.03; }
      if (change) { for (const n of NAMES) { let d = cur[n] - want[n]; if (ANG.has(n)) d = wrap(d); off[n] = n === 'turn' ? 0 : wasOld ? 0 : d; } bt = 0; bT = T_; if (first) { bt = bT; first = false; } }
      bt += dt; const u = clamp(bt / bT, 0, 1), left = (1 - u) ** 2 * (1 + u * 0.6); for (const n of NAMES) cur[n] = want[n] + (off[n] || 0) * left;
      /* put the body there */
      const r = heroes.ratio / 1.08; K.rig.position.set(cur.px, cur.py, cur.pz); trunk(cur); hero.rotation.set(0, P.face + cur.turn * D, 0);
      feet(dt, sp, R, stride, duty, vx, vz, w); drop(); trunk(cur);
      C.set(0, 0.3, 0).applyQuaternion(chestQ).add(chestP); C.x *= 0.5;
      ball(tR, cur.ra, cur.re, cur.rr * r).add(C); ball(tL, cur.la, cur.le, cur.lr * r).add(C); ball(dR, cur.rda, cur.rde, 1); ball(dL, cur.lda, cur.lde, 1);
      const up = (at, dir, L, pad) => { const lim = Math.min(0.9, (pad - at.y) / L); if (dir.y < lim) { const h = Math.hypot(dir.x, dir.z) || 1e-3, m = Math.sqrt(1 - lim * lim) / h; dir.set(dir.x * m, lim, dir.z * m); } }; if (P.weapon === 'sword') up(tR, dR, 1.0, 0.05); else if (P.weapon === 'axes') { up(tR, dR, 0.72, 0.2); up(tL, dL, 0.72, 0.2); } else if (P.rod) up(tL, dL, 1.1, 0.16);   /* nothing goes into the ground */
      const pole = (o, s, at, lift, el) => { const up = soft((at.y - C.y + 0.05) / 0.35); o.set(s * mix(mix(0.45, 1, lift), 1, up), mix(-0.8, 0, Math.max(lift * 0.75, up * 0.8)), mix(-0.65, -0.1, up)); }; pole(pR, -1, tR, cur.rk); pole(pL, 1, tL, cur.lk);
      /* a blade's edge leads the way the blade is going; at rest it hangs towards the ground ahead */
      const lead = (edge, at, dir, last) => { tip.copy(at).addScaledVector(dir, 0.6); if (dt > 0) { v0.copy(tip).sub(last).divideScalar(dt); const m = v0.length(); last.copy(tip); v1.set(0, -0.75, 0.65); if (m > 0.01) v1.lerp(v0.divideScalar(m), soft((m - 1.5) / 4)); edge.lerp(v1, 1 - Math.exp(-(swing ? 60 : 12) * dt)); if (edge.lengthSq() < 0.01) edge.set(0, -0.7, 0.7); edge.normalize(); } else last.copy(tip); };
      lead(edgeR, tR, dR, lastR); K.L.k = K.R.k = 1 - Math.exp(-30 * dt); let W2;
      if (bow) { const c = cur.cant * D; W2 = v2.set(0, 0, 1); if (!P.rod) { /* the bow's back faces where the arrow goes */ e0.set(0, 0, 0); W2 = tip.set(-Math.sin(cur.by * 0 * D), 0, 1); dL.x += Math.sin(-c) * (1 - Math.min(1, Math.abs(90 - cur.lde) / 60)); dL.normalize(); } else W2 = tip.set(0, 0, 1); edgeL.copy(W2); } else lead(edgeL, tL, dL, lastL);
      if (bow || P.weapon === 'axes') arm(K.L, 1, tL, pL, dL, edgeL, bow ? K.bow : K.axL, 1); else arm(K.L, 1, tL, pL, dL.set(0, 0, 1), edgeL, null, 0.4);
      let hold = 0.5; if (bow && P.rod && cur.two > 0.01) {   // the right hand goes to the staff itself
        v0.copy(K.L.hand.position).applyQuaternion(K.L.e.quaternion).add(K.L.e.position).applyQuaternion(K.L.a.quaternion).add(K.L.a.position).applyQuaternion(chestQ).add(chestP); v0.addScaledVector(dL, cur.at);
        if (cur.two > 0.5) for (let n = 0; n < 3; n++) { const most = (K.R.e.position.length() + K.R.hand.position.length()) * 0.965; sh.copy(K.R.a.position).applyQuaternion(chestQ).add(chestP).sub(v0); const gap = sh.length() - most; if (gap < 0.003) break; tL.addScaledVector(sh.normalize(), gap); arm(K.L, 1, tL, pL, dL, edgeL, K.bow, 1); v0.copy(K.L.hand.position).applyQuaternion(K.L.e.quaternion).add(K.L.e.position).applyQuaternion(K.L.a.quaternion).add(K.L.a.position).applyQuaternion(chestQ).add(chestP).addScaledVector(dL, cur.at); }   /* too far for the second hand: the whole staff comes nearer */
        tR.lerp(v0, cur.two); dR.lerp(dL, cur.two).normalize(); hold = 1; }
      else if (bow && !P.rod && cur.pull > 0.01) { v0.copy(K.L.hand.position).applyQuaternion(K.L.e.quaternion).add(K.L.e.position).applyQuaternion(K.L.a.quaternion).add(K.L.a.position).applyQuaternion(chestQ).add(chestP); v0.z -= 0.127 + 0.40 * cur.pull; v0.y += 0.005; tR.lerp(v0, soft(cur.pull * 9)); dR.set(0.5, 0.8, 0); }
      const rw = P.weapon === 'sword' ? K.sword : P.weapon === 'axes' ? K.axR : null; arm(K.R, -1, tR, pR, dR, edgeR, rw, rw ? 1 : hold);
      settle(dt, false);
      { const g = P.rod && P.draw > 0 ? 0.35 + 0.65 * soft((P.draw - 0.05) / 0.62) : key === 'hurl' ? Math.max(0, 1 - shotT * 3.2) : 0; api.glow += (g - api.glow) * (1 - Math.exp(-(g > api.glow ? 18 : 12) * dt)); api.since = shotT; }
    },
    pull: () => key === 'draw' && !P.rod ? cur.pull : 0
  };
  /* standing and going. upright and easy when nothing is near, low and ready when something is */
  function free(t, w, sp, R, vx, vz, duty, dt) {
    const A = READY[w], B = EASY[w], b = calm ? 0 : Math.sin(P.t * 1.7), s2 = calm ? 0 : Math.sin(P.t * 0.6), f = fight; for (const n of NAMES) t[n] = mix(B[n] ?? BASE[n], A[n] ?? BASE[n], f); if (Math.abs((A.rda ?? 0) - (B.rda ?? 0)) > 180) t.rda = f > 0.5 ? A.rda : B.rda;
    t.py += b * 0.006 - 0.004; t.cx += b * 1.6; t.re += b * 1.2; t.le += b * 1.4; t.lde += b * 1.5; t.rde -= b * 1.5; t.px += s2 * mix(0.012, 0.018, f); t.bz += s2 * 1.2; t.cy += s2 * 2.5; t.gy += s2 * 4;
    const c = P.still - 5, u = c > 0 && !calm && f < 0.1 ? c % 7 : -1, n = Math.floor(c / 7) % 2; if (u >= 0) { const l = bump(u, 0.3, 2.0, 0.5), r = bump(u, 2.0, 3.8, 0.5); t.gy += (n ? -1 : 1) * (l * 44 - r * 40); t.cy += (n ? -1 : 1) * (l * 12 - r * 10); if (w === 'sword' && n) { const a = bump(u, 0.3, 3.8, 0.6); t.la = mix(t.la, 20 + (l - r) * 22, a); t.le = mix(t.le, 8, a); t.lr = mix(t.lr, 0.58, a); t.gx -= 4 * a; } }
    if (go < 0.01) return; const G = go, ph = phase * 2 * PI, s = Math.cos(ph - duty * PI + PI / 2 - PI / 2), co = Math.cos(ph), fw = vz, sd = vx, walk = 1 - R, hf = Math.max(f, 0.25);
    /* co is 1 as the left foot lands ahead, -1 as the right one does */
    const mid = 2 * (ph - duty * PI), bob = Math.cos(mid), o = tmp2; Object.assign(o, t);
    o.px = Math.cos(ph - duty * PI) * mix(0.028, 0.012, R); o.py = mix(-0.045 - 0.02 * f + bob * 0.014, -0.075 - bob * 0.034, R); o.pz = 0.02 + 0.05 * R * fw; o.bx = mix(4, 12, R) * fw; o.bz = -mix(2, 9, R) * sd - Math.cos(ph - duty * PI) * mix(2.5, 3, R); o.by = -co * mix(7, 11, R) * fw + Math.asin(clamp(sd, -1, 1)) / D * 0.42 * (fw < -0.3 ? -1 : 1); o.cx = mix(3, 8, R) * Math.max(0, fw) - bob * 1.5 * R; o.cy = co * mix(13, 24, R) * fw - o.by * 0 - Math.asin(clamp(sd, -1, 1)) / D * 0.3 * (fw < -0.3 ? -1 : 1); o.cz = -o.bz * 0.7; o.gx = -3 * R; o.gy = 0;
    const sw = co;   // right hand forward with the left foot
    if (w === 'sword') { Object.assign(o, { ra: mix(-60 + sw * 8, -84 + sw * 30, R), re: mix(-54, -48 + sw * 7, R), rr: mix(0.54, 0.54 - sw * 0.03, R), rda: mix(-8 + sw * 5, -132 + sw * 20, R), rde: mix(-8, -4 + sw * 17, R), rk: mix(0, 0.4, R), la: mix(38, 52, R) - sw * 9, le: mix(-38, -32, R) + bob * 2 * R, lr: 0.5 }); }
    else if (w === 'axes') { Object.assign(o, { ra: mix(-56, -72, R) + sw * mix(10, 22, R), re: mix(-56, -44, R) + sw * 4, rr: mix(0.55, 0.52, R), rda: mix(-6, -30, R) + sw * 6, rde: mix(6, -4, R) + sw * 14, rk: 0.4 * R, la: mix(56, 72, R) + sw * mix(10, 22, R), le: mix(-56, -44, R) - sw * 4, lr: mix(0.55, 0.52, R), lda: mix(6, 30, R) + sw * 6, lde: mix(6, -4, R) - sw * 14, lk: 0.4 * R }); }
    else if (w === 'bow') { Object.assign(o, { la: mix(42, 58, R) + sw * mix(5, 10, R), le: mix(-52, -46, R), lr: 0.54, lda: mix(-14, -8, R), lde: mix(50, 22, R) - sw * 4, lk: 0.2, ra: mix(-52, -50, R) + sw * mix(12, 38, R), re: mix(-60, -38, R) + sw * mix(3, 12, R), rr: mix(0.56, 0.4, R), rda: 20, rde: 20, rk: mix(0.1, 0.25, R) }); }
    else { Object.assign(o, { two: 0, la: mix(40, 60, R) + sw * mix(5, 9, R), le: mix(-46, -50, R), lr: mix(0.52, 0.54, R), lda: mix(8, 4, R), lde: mix(68, 24, R) - sw * 5, lk: 0.1, ra: mix(-52, -50, R) + sw * mix(12, 38, R), re: mix(-60, -38, R) + sw * mix(3, 12, R), rr: mix(0.56, 0.4, R), rda: 20, rde: 20, rk: mix(0.1, 0.25, R) }); }
    if (f > 0.02) { const g = f * walk * 0.85; for (const n of ['ra', 're', 'rr', 'rda', 'rde', 'la', 'le', 'lr', 'lda', 'lde', 'two', 'at', 'rk', 'lk']) o[n] = mix(o[n], A[n] ?? BASE[n], g); o.py -= 0.025 * f * walk; }
    for (const n of NAMES) if (!/f[xyz]$/.test(n)) t[n] = mix(t[n], o[n], G);
  }
  /* a move of the arms and chest, over legs that may still be walking */
  function upper(t, m, sp) { const k = go * soft((sp - 0.3) / 1.2); for (const n of NAMES) { const legs = /^(px|py|pz)$/.test(n); if (/f[xyz]$/.test(n)) { t[n] = m[n]; continue; } t[n] = legs ? mix(m[n], t[n] + (m[n]) * 0.4, k) : n === 'by' ? mix(m.by, m.by * 0.6, k) : n === 'cy' ? mix(m.cy, m.cy + m.by * 0.4, k) : m[n]; } }
  function toss(t, sp) {   // the left axe comes up as a guard while the right arm throws, waits open-handed and catches
    const w = 1 - P.throw / 0.2, whip = P.throw > 0 ? soft((w - 0.4) / 0.4) : 1, a = soft(w / 0.45), g = soft(P.grab / 0.2), h = soft(P.block / 0.3); Object.assign(tmp, A0, { la: 14 - h * 8, le: -8 - h * 6, lr: 0.5 - h * 0.08, lda: -62, lde: 48 + h * 20, lk: 0.7, by: 0, cy: 0, bx: 8, cx: 6, py: -0.12, lfx: 0.17, lfz: 0.32, lfy: 4, rfx: -0.18, rfz: -0.24, rfy: -44 });
    const back = { by: -30 * a, cy: -40 * a, cx: 6 - 12 * a, ra: mix(-46, -60, a), re: mix(-42, 44, a), rr: 0.5, rda: -10, rde: mix(48, 142, a), rk: 0.8, pz: -0.05 * a }, thrown = { by: 12, cy: 16, cx: 9, pz: 0.09, ra: -16, re: mix(-2, -20, g), rr: mix(0.68, 0.5, g), rda: 0, rde: mix(30, 70, g), rk: 0.3 };
    waitT = P.throw > 0 ? 0 : waitT + dtNow; { const e = soft((waitT - 0.08) / 0.3) * (1 - g), b = Math.sin(P.t * 5) * e; thrown.by -= 8 * e; thrown.cy -= 12 * e; thrown.cx -= 3 * e; thrown.pz -= 0.05 * e; thrown.ra -= 14 * e; thrown.re -= (16 - b * 2) * e; thrown.rr -= 0.13 * e; thrown.rde += 26 * e; }   /* the arm drops back from the throw and waits, open-handed */
    for (const n in back) tmp[n] = mix(back[n], thrown[n], whip); upper(t, tmp, sp);
  }
  /* ---------- feet ---------- */
  const toHero = (f, x, z) => { const a = P.face + cur.turn * D, s = Math.sin(a), c = Math.cos(a), k = hero.scale.x, dx = (x - P.x) / k, dz = (z - P.z) / k; f.hx = dx * c - dz * s; f.hz = dx * s + dz * c; };
  function feet(dt, sp, R, stride, duty, vx, vz) {
    const a = P.face + cur.turn * D, s = Math.sin(a), c = Math.cos(a), k = hero.scale.x, spin = cur.heel > 0.02 || Math.abs(cur.turn % 360) > 1, walking = go > 0.5 && !key.startsWith('cut') && !key.startsWith('dash'), AY = heroes.ankle[1];
    F.forEach((f, i) => {
      const L = i ? 'r' : 'l', ix = cur[L + 'fx'], iz = cur[L + 'fz'], iy = cur[L + 'fy'] * D; let x, y, z, yaw, pitch, m;
      if (key.startsWith('dash')) { m = 3; x = ix; z = iz; yaw = iy; pitch = cur[L + 'fp']; y = AY + cur[L + 'fh'] + Math.max(0, Math.sin(pitch)) * 0.13 * (cur[L + 'fh'] < 0.1 ? 1 : 0.3); } else
      if (spin) { m = 2; x = ix; z = iz; yaw = iy; pitch = cur.heel * (i ? 0.7 : 0.35); y = AY + Math.max(0, cur.py) * 1.0 + cur.heel * (i ? 0.07 : 0.03) + (cur.py > 0 ? 0.05 : 0); }
      else if (walking) { m = 1; const p = (phase + i * 0.5) % 1, ha = duty * stride / 2 / k, wd = mix(0.1, 0.055, R) + Math.abs(vx) * 0.05; let along, up = 0; pitch = 0;
        if (p < duty) { const u = p / duty; along = ha * (1 - 2 * u); pitch = u < 0.14 ? -mix(0.3, 0.12, R) * (1 - u / 0.14) : u > 0.62 ? mix(0.55, 0.75, R) * ((u - 0.62) / 0.38) ** 1.6 : 0; }
        else { const u = (p - duty) / (1 - duty); along = -ha + 2 * ha * (u * u * (3 - 2 * u)) * 1 + 0.06 * Math.sin(u * PI) * (u < 0.5 ? -1 : 1) * 0; up = mix(0.075, 0.2, R) * Math.sin(PI * u ** 0.8) + 0.16 * R * Math.sin(PI * Math.min(1, u * 1.5)) ** 2; pitch = mix(mix(0.55, 0.75, R), -mix(0.3, 0.12, R), soft(u * 1.1)) + mix(0.25, 0.75, R) * Math.sin(PI * Math.min(1, u * 1.35)) ** 2; }
        pitch *= vz >= -0.2 ? Math.max(0.35, Math.abs(vz)) : -0.3; if (pitch < 0 && p > duty) pitch *= 0.8; const back = pitch > 0 ? Math.sin(pitch) * 0.13 : Math.sin(-pitch) * 0.06; x = f.s * wd + vx * along; z = vz * along + mix(0.0, -0.03, R); y = AY + up + (p < duty ? back : back * 0.5); yaw = f.s * 0.12 + Math.asin(clamp(vx, -1, 1)) * 0.45 * (vz < -0.3 ? -1 : 1); }
      else { m = 0; const wx = P.x + (ix * c + iz * s) * k, wz = P.z + (-ix * s + iz * c) * k, o = F[1 - i], blow = key.startsWith('cut') || key === 'hurl' || key === 'draw';
        if (f.m !== 0) { const X0 = f.hx, Z0 = f.hz; f.x = f.gone ? wx : P.x + (X0 * c + Z0 * s) * k; f.z = f.gone ? wz : P.z + (-X0 * s + Z0 * c) * k; f.yaw = f.gone ? a + iy : a + (f.hyaw || 0); f.on = 1; f.gone = false; }
        const d = Math.hypot(wx - f.x, wz - f.z), da = Math.abs(Math.atan2(Math.sin(a + iy - f.yaw), Math.cos(a + iy - f.yaw)));
        if (f.on >= 1 && (d > 0.55 || (d > (blow ? 0.1 : 0.07) || da > 0.45) && (o.on >= 1 || o.on > 0.6 || o.m !== 0))) { f.on = 0; f.x0 = f.x; f.z0 = f.z; f.yaw0 = f.yaw; f.T = blow ? 0.11 : 0.2; f.h = clamp(d * 0.3, 0.03, 0.09); }
        if (f.on < 1) { f.on = Math.min(1, f.on + dt / f.T); const u = soft(f.on), g = 0.05; f.x = mix(f.x0, wx + P.vx * g * (1 - f.on), u); f.z = mix(f.z0, wz + P.vz * g * (1 - f.on), u); f.yaw = f.yaw0 + Math.atan2(Math.sin(a + iy - f.yaw0), Math.cos(a + iy - f.yaw0)) * u; }
        toHero(f, f.x, f.z); x = f.hx; z = f.hz; const air = f.on < 1 ? Math.sin(PI * f.on) : 0; y = AY + air * (f.h || 0.05); yaw = f.yaw - a; pitch = air * 0.25; /* a foot far behind comes up on its toes */ const far = Math.hypot(x - cur.px, z - cur.pz - 0.0), hh = 0.857 + cur.py, stretch = clamp((-(z - cur.pz) - 0.2) * 2.6, 0, 0.75); if (f.on >= 1) { pitch = stretch; y += Math.sin(stretch) * 0.13; z += (1 - Math.cos(stretch)) * 0.1; } }
      if (f.m !== undefined && f.m !== m) { f.ox = f.hx0 - x; f.oy = f.hy0 - y; f.oz = f.hz0 - z; f.op = f.p0 - pitch; f.ow = Math.atan2(Math.sin(f.w0 - yaw), Math.cos(f.w0 - yaw)); f.bt = 0; } f.m = m; f.bt = (f.bt ?? 1) + dt / 0.15; const l = f.bt < 1 ? 1 - soft(f.bt) : 0;
      f.hx = x + f.ox * l; f.hy = Math.max(AY * 0.98, y + f.oy * l); f.hz = z + f.oz * l; f.hpitch = pitch + f.op * l; f.hyaw = yaw + f.ow * l; f.hx0 = f.hx; f.hy0 = f.hy; f.hz0 = f.hz; f.p0 = f.hpitch; f.w0 = f.hyaw;
    });
  }
  function drop() {   // the hips come down as far as the legs need, never further than a leg can fold
    let low = K.rig.position.y; for (const [i, L] of [K.l, K.r].entries()) { const f = F[i], M = (L.e.position.length() + L.f.position.length()) * 0.985, dx = f.hx - L.a.position.x - K.rig.position.x, dz = f.hz - L.a.position.z - K.rig.position.z, h = Math.sqrt(Math.max(0.05, M * M - dx * dx - dz * dz)); low = Math.min(low, f.hy + h - L.a.position.y); }
    K.rig.position.y = Math.max(low, K.rig.position.y - 0.16); leg(K.l, F[0]); leg(K.r, F[1]);
  }
  /* between the old joint-by-joint moves (dash, emotes, falling) and these, the joints themselves are blended */
  function settle(dt, old) {
    if (old !== wasOld) { oldW = 1; JOINTS.forEach((o, i) => keep[i].copy(o.userData.last || o.quaternion)); rigK.copy(rig); wasOld = old; if (old) { for (const f of F) { f.m = undefined; f.gone = true; } } }
    if (oldW > 0) { oldW = Math.max(0, oldW - dt / (old ? 0.1 : 0.2)); const w = oldW * oldW * (3 - 2 * oldW); JOINTS.forEach((o, i) => o.quaternion.slerp(keep[i], w)); K.rig.position.lerp(rigK, w); }
    JOINTS.forEach(o => (o.userData.last || (o.userData.last = new T.Quaternion())).copy(o.quaternion)); rig.copy(K.rig.position);
  }
  return api;
}
