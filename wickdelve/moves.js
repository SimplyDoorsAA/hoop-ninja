/* How the heroes move. Every pose is written as where the body, hands and feet should be, and the joints are worked out from that:
   feet stay where they are put down on the ground, both hands really hold a staff, a blade points where it should while the arm follows.
   Moves are lists of key poses in time; when one move cuts into another the difference melts away instead of jumping.
   Angles are degrees seen from the hero: az 0 is straight ahead, plus is to the hero's left; el is up. Distances are metres before the hero's own scale. */
import * as T from './three.module.min.js';
const PI = Math.PI, D = PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, bump = (t, a, b, f = 0.35) => soft((t - a) / f) * soft((b - t) / f), wrap = a => a - 360 * Math.round(a / 360);
/* p: where the hips are off their place. b: hips, c: chest on the hips. gy gx: where the eyes look. r / l: the hands, as a direction from between the shoulders and how far; rd / ld: where the weapon in that hand points; rk lk: how far the elbow is lifted.
   two: the other hand on the staff, at: how far along it. lf rf: the feet. turn: a whole turn of the body.
   For the emotes only: lfa rfa: the heading a foot is set down at, so a turn is walked and never slid. sit: 1 on the ground; lkn rkn: how far that knee falls out to the side. mo: the drinking hand goes to the mouth.
   For the staff only: stf 1 is a walking staff with its foot on the ground; slip: how far up the staff the hand has slid.
   For the roll only: ro: how far the whole body has gone head over heels; tk: 1 while the feet are tucked up under it instead of standing on the ground; bk: how far it lies over to its right side. */
const BASE = { px: 0, py: -0.02, pz: 0, bx: 0, by: 0, bz: 0, cx: 0, cy: 0, cz: 0, gy: 0, gx: 0, ra: -48, re: -62, rr: 0.56, rda: -10, rde: 0, rk: 0, la: 48, le: -62, lr: 0.56, lda: 10, lde: 0, lk: 0, two: 0, at: -0.4, lfx: 0.15, lfz: 0.05, lfy: 8, rfx: -0.15, rfz: -0.05, rfy: -14, turn: 0, cant: 0, pull: 0, heel: 0, lfh: 0, rfh: 0, lfp: 0, rfp: 0, lfa: 0, rfa: 0, sit: 0, lkn: 0, rkn: 0, mo: 0, stf: 0, slip: 0, ro: 0, tk: 0, bk: 0 }, NAMES = Object.keys(BASE), ANG = new Set(['ra', 'la', 'rda', 'lda']), SWING = new Set(['ra', 'la', 're', 'le', 'rda', 'lda', 'rde', 'lde']);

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
  sword: { px: 0.01, py: -0.075, pz: 0.01, bx: 6, by: -22, cx: 7, cy: -8, gy: 0, gx: -2, ra: -65, re: -46, rr: 0.51, rda: -14, rde: 33, rk: 0.15, la: 34, le: -34, lr: 0.5, lda: 0, lde: 0, lfx: 0.17, lfz: 0.24, lfy: 4, rfx: -0.18, rfz: -0.23, rfy: -48 },
  axes: { px: 0, py: -0.105, pz: 0.02, bx: 10, by: 14, cx: 12, cy: 2, gx: -6, ra: -56, re: -42, rr: 0.51, rda: -6, rde: 46, rk: 0.45, la: 50, le: -29, lr: 0.53, lda: 6, lde: 54, lk: 0.45, lfx: 0.2, lfz: -0.2, lfy: 42, rfx: -0.19, rfz: 0.24, rfy: -8 },
  bow: { px: -0.01, py: -0.06, pz: 0, bx: 4, by: -30, cx: 5, cy: -12, gx: -2, la: 26, le: -40, lr: 0.56, lda: -28, lde: 66, lk: 0.25, ra: -52, re: -58, rr: 0.44, rda: 40, rde: 10, rk: 0.35, lfx: 0.16, lfz: 0.22, lfy: 2, rfx: -0.17, rfz: -0.23, rfy: -56 },
  rod: { px: -0.01, py: -0.07, pz: 0, bx: 5, by: -26, cx: 6, cy: -14, gx: -2, la: 22, le: -27, lr: 0.48, lda: 52, lde: 44, lk: 0.2, two: 1, at: -0.42, ra: -50, re: -60, rr: 0.4, rk: 0.2, lfx: 0.17, lfz: 0.24, lfy: 4, rfx: -0.18, rfz: -0.24, rfy: -52 }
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
  [0.28, { pz: 0.03, bx: 2, by: -24, cx: 0, cy: -18, la: -2, le: 32, lr: 0.56, lda: -8, lde: 96 }],
  [0.38, { py: -0.12, pz: 0.13, bx: 13, by: -4, cx: 13, cy: 0, cz: -3, la: 0, le: 8, lr: 0.72, lda: 30, lde: 18, lk: 0.4 }],
  [0.5, { py: -0.18, pz: 0.14, bx: 16, by: 6, cx: 20, cy: 10, la: 10, le: -20, lr: 0.74, lda: 36, lde: -40 }],
  [0.66, { py: -0.17, la: 14, le: -27, lr: 0.7, lda: 38, lde: -44 }],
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
  [0.28, { pz: 0.04, by: 12, cy: 18, la: 78, le: 6, lr: 0.62, lda: 118, lde: 42 }],
  [0.38, { py: -0.12, pz: 0.12, bx: 9, by: -6, cx: 8, cy: -10, la: 16, le: -4, lr: 0.72, lda: 20, lde: 50, lk: 0.4, ra: -64, re: -36 }],
  [0.5, { px: -0.03, py: -0.14, pz: 0.13, by: -24, cy: -34, cz: 6, la: -26, le: -10, lr: 0.68, lda: -60, lde: 34, ra: -86, re: -40, rr: 0.5 }],
  [0.66, { by: -28, cy: -40, la: -38, le: -14, lr: 0.62, lda: -86, lde: 22 }],
  [1, { py: -0.1, pz: 0.05, bx: 6, by: -24, cx: 5, cy: -28, cz: 2, la: -26, le: -22, lr: 0.56, lda: -72, lde: 34, ra: -66, re: -46 }]];
const BOW2 = [[0, BOW1[BOW1.length - 1][1]],
  [0.2, { ...B0, px: -0.03, py: -0.13, pz: 0, bx: 8, by: -34, cx: 6, cy: -42, cz: 5, la: -44, le: -16, lr: 0.56, lda: -98, lde: 4, lk: 0.5, ra: -80, re: -40, rr: 0.48, lfx: 0.17, lfz: 0.34, lfy: 4, rfx: -0.18, rfz: -0.2, rfy: -48 }],
  [0.28, { pz: 0.05, by: -22, cy: -26, la: -30, le: -12, lr: 0.64, lda: -78, lde: 34 }],
  [0.38, { py: -0.1, pz: 0.12, bx: 6, by: 0, cx: 2, cy: 2, la: 12, le: 0, lr: 0.74, lda: -6, lde: 52, lk: 0.4, ra: -58 }],
  [0.5, { px: 0.03, py: -0.08, pz: 0.12, bx: 2, by: 20, cx: -4, cy: 28, cz: -6, la: 72, le: 16, lr: 0.68, lda: 92, lde: 42, ra: -40, re: -44 }],
  [0.66, { by: 24, cy: 34, la: 90, le: 20, lr: 0.6, lda: 136, lde: 48 }],
  [1, { py: -0.08, pz: 0.04, by: 6, cy: 12, cx: 2, cz: 0, la: 62, le: -12, lr: 0.52, lda: 50, lde: 66, ra: -46, re: -54 }]];
/* ---------- the rod's own spell. draw: the staff is swept back and up while light gathers in the crystal, the back leg loads. loose: it is driven at the target from the back foot, kicks, and comes to rest ---------- */
const CAST = [[0, R0],
  [0.1, { px: -0.04, py: -0.11, pz: -0.05, bx: -2, by: -30, cx: -3, cy: -16, cz: 5, la: -4, le: -12, lr: 0.34, lda: 2, lde: 82, lk: 0.5, two: 1, at: -0.32, rk: 0.35, lfz: 0.3 }],
  [0.2, { py: -0.12, pz: -0.08, bx: -5, by: -34, cx: -7, cy: -20, cz: 7, la: -16, le: -2, lr: 0.32, lda: -14, lde: 108, lk: 0.7 }],
  [0.7, { px: -0.06, py: -0.145, pz: -0.1, bx: -7, by: -38, cx: -10, cy: -24, cz: 9, la: -24, le: 4, lr: 0.32, lda: -30, lde: 124, lk: 0.8 }]];
const HURL = [[0, { ...R0, ...CAST[2][1], px: -0.05, lk: 0.7, two: 1, at: -0.32, rk: 0.8, lfz: 0.3 }],
  [0.07, { px: 0.0, py: -0.13, pz: 0.12, bx: 11, by: -18, cx: 10, cy: -12, cz: -2, la: -10, le: 2, lr: 0.7, lda: 1, lde: 16, lk: 0.35, lfz: 0.4, rfz: -0.26 }],
  [0.11, { py: -0.16, pz: 0.15, bx: 13, by: -16, cx: 12, cy: -10, la: -10, le: -4, lr: 0.74, lda: 1, lde: 7, at: -0.34 }],
  [0.21, { py: -0.12, pz: 0.06, bx: 3, by: -18, cx: 0, cy: -14, la: -10, le: 2, lr: 0.6, lda: 4, lde: 36 }],   // the kick
  [0.34, { py: -0.12, pz: 0.07, bx: 7, by: -16, cx: 6, cy: -12, cz: 0, la: -6, le: -10, lr: 0.6, lda: 4, lde: 22, lk: 0.3 }],
  [0.62, { ...R0, lfz: 0.32 }]];
/* ---------- the bow: side on, drawn to the cheek, then the string hand flies back ---------- */
const AIM = [[0, { ...B0, by: -38, cy: -16 }],
  [0.1, { px: -0.03, py: -0.08, pz: -0.01, bx: 0, by: -38, cx: 0, cy: -8, cz: 0, gx: 0, la: 0, le: 8, lr: 0.68, lda: 0, lde: 90, lk: 0.8, rk: 1, lfx: 0.13, lfz: 0.3, lfy: -4, rfx: -0.16, rfz: -0.27, rfy: -62, cant: 12, pull: 0.12 }],
  [0.3, { px: -0.045, py: -0.09, by: -40, cy: -7, cz: 3, la: -4, le: 8, lr: 0.73, pull: 0.72 }],
  [0.7, { px: -0.05, py: -0.1, by: -41, cy: -6, cz: 4, pull: 1 }]];
/* ---------- the roll, in seconds. The lead hand and shoulder go down, the body tucks in and goes right over along its back, the right foot finds the ground, and the left one takes the first step out of it.
   How high the body lies is not written here: whatever part is lowest lies on the ground (see tumble) ---------- */
const ROLL = w => { const A = READY[w];
  const arms = { sword: [{ ra: -34, re: -52, rr: 0.6, rda: -84, rde: 4, rk: 0.3, la: 76, le: -26, lr: 0.5 }, { ra: -100, re: -34, rr: 0.5, rda: -98, rde: 0, rk: 0.5, la: 112, le: -14, lr: 0.52, lk: 0.5 }, { ra: -84, re: -36, rr: 0.54, rda: -112, rde: -4, rk: 0.3, la: 62, le: -30, lr: 0.52, lk: 0.2 }],
    axes: [{ ra: -34, re: -52, rr: 0.6, rda: -84, rde: 4, rk: 0.3, la: 82, le: -24, lr: 0.52, lda: 90, lde: 0, lk: 0.4 }, { ra: -100, re: -34, rr: 0.5, rda: -98, rde: 0, rk: 0.5, la: 106, le: -14, lr: 0.54, lda: 98, lde: 0, lk: 0.5 }, { ra: -78, re: -34, rr: 0.54, rda: -70, rde: 6, rk: 0.4, la: 78, le: -34, lr: 0.54, lda: 70, lde: 6, lk: 0.4 }],
    bow: [{ la: 50, le: -48, lr: 0.42, lda: 84, lde: 4, lk: 0.3, ra: -30, re: -54, rr: 0.62, rk: 0.2 }, { la: 52, le: -62, lr: 0.32, lda: 90, lde: 0, lk: 0.4, ra: -64, re: -58, rr: 0.38, rk: 0.3 }, { la: 56, le: -40, lr: 0.48, lda: 40, lde: 14, lk: 0.2, ra: -62, re: -34, rr: 0.5 }],
    rod: [{ two: 0, at: -0.4, slip: 0.1, la: 50, le: -48, lr: 0.42, lda: 84, lde: 4, lk: 0.3, ra: -30, re: -54, rr: 0.62, rk: 0.2 }, { la: 52, le: -62, lr: 0.32, lda: 90, lde: 0, lk: 0.4, ra: -64, re: -58, rr: 0.38, rk: 0.3 }, { la: 50, le: -28, lr: 0.5, lda: 40, lde: 5, lk: 0.2, ra: -62, re: -34, rr: 0.5 }] }[w];
  return [[0, { ...A }],
  [0.075, { py: -0.31, pz: 0.1, bx: 31, by: 8, cx: 26, cy: 12, cz: 0, gx: 44, gy: 0, ro: 16, bk: 6, ...arms[0], lfx: 0.13, lfz: 0.24, lfy: 0, lfh: 0, lfp: 0.1, rfx: -0.13, rfz: -0.46, rfy: -8, rfh: 0.02, rfp: 0.8 }],
  [0.12, { py: -0.4, pz: 0.16, bx: 36, by: 10, cx: 40, cy: 20, gx: 96, ro: 62, bk: 12, tk: 0.3, lfz: -0.2, lfp: 0.9, rfz: -0.6, rfh: 0.2, rfp: 1.2 }],
  [0.165, { bx: 34, cx: 46, cy: 14, gx: 112, ro: 118, bk: 12, tk: 1, ...arms[1] }],
  [0.245, { ...(arms[1].ra < -90 ? { ra: -106, re: -16, rr: 0.54 } : {}), by: 0, cy: 0, gx: 112, ro: 212, bk: 0 }],
  [0.3, { bx: 38, cx: 42, gx: 100, ro: 284, bk: -6, tk: 1, lfx: 0.12, lfz: 0.1, lfh: 0.1, lfp: 0.4, rfx: -0.12, rfz: 0.4, rfy: -4, rfh: 0.03, rfp: -0.1 }],
  [0.335, { py: -0.45, pz: 0.02, bx: 42, cx: 34, gx: 52, ro: 318, tk: 0.35, rfz: 0.22, rfh: 0, rfp: 0 }],
  [0.37, { py: -0.45, pz: 0.05, bx: 42, by: -6, cx: 26, cy: -4, gx: 20, ro: 342, bk: 0, tk: 0.06, ...arms[2], lfz: 0.02, lfh: 0.14, lfp: 0.7, rfz: 0.05 }],
  [0.42, { py: -0.38, pz: 0.1, bx: 38, cx: 20, gx: 4, ro: 356, tk: 0, lfz: 0.2, lfh: 0.15, lfp: 0.2, rfz: -0.17, rfp: 0.35 }],
  [0.465, { py: -0.27, pz: 0.09, bx: 28, by: 4, cx: 15, cy: 2, gx: 0, ro: 360, lfz: 0.34, lfh: 0, lfp: 0, rfz: -0.35, rfh: 0, rfp: 0.8 }],
  [0.54, { ...A, py: -0.15, bx: 18, by: 6, cx: 12, cy: 4, ro: 360, lfz: 0.03, lfh: 0, lfp: 0, rfx: -0.12, rfz: -0.42, rfy: -4, rfh: 0.2, rfp: 1.3 }]]; };
/* the quick step back from a foe: off the front foot, low over the ground, down on the back one, eyes on the foe all the while */
const STEPB = w => { const A = READY[w]; return [[0, { ...A }],
  [0.05, { py: -0.2, pz: 0.03, bx: 16, cx: 10, lfx: 0.16, lfz: 0.4, lfp: 0.5, rfx: -0.16, rfz: 0.02, rfh: 0.03, rfp: 0.2 }],
  [0.13, { py: -0.05, pz: -0.05, bx: -4, cx: 2, gx: 2, lfz: 0.36, lfh: 0.1, lfp: 0.6, rfz: -0.34, rfh: 0.12, rfp: 0.3 }],
  [0.21, { py: -0.14, pz: -0.03, bx: 6, cx: 10, lfz: 0.16, lfh: 0.09, lfp: 0.2, rfz: -0.4, rfh: 0, rfp: 0.35 }],
  [0.28, { py: -0.22, bx: 14, cx: 14, lfz: 0.3, lfh: 0, lfp: 0, rfz: -0.24, rfp: 0.1 }],
  [0.36, { ...A, py: -0.13, lfh: 0, lfp: 0, rfh: 0, rfp: 0 }]]; };
const TDASH = {}, THOP = {}; for (const w in READY) { TDASH[w] = table(BASE, ROLL(w)); THOP[w] = table(BASE, STEPB(w)); }
const CUTS = { sword: [CUT1, CUT2, SPIN], axes: [CHOP1, CHOP2, HOP], rod: [STAFF1, STAFF2], bow: [BOW1, BOW2] }, BLOW = {}; for (const w in CUTS) BLOW[w] = CUTS[w].map(k => table(BASE, k));
/* ---------- the emotes, in seconds. Each starts and ends at ease; the body and feet are one list, the arms another for each weapon ---------- */
const emo = (w, end, turn, ...lists) => { const rest = { ...BASE, ...EASY[w], turn, lfa: turn, rfa: turn }; return table(BASE, [[0, { ...BASE, ...EASY[w] }], ...lists.flat().sort((a, b) => a[0] - b[0]), [end, rest]]); };
/* one step: the foot n ('l' or 'r') leaves the ground, comes up to height h and is set down at time t */
const tread = (n, t, from, to, h = 0.09, air = 0.26) => { const o = k => Object.fromEntries(Object.entries(k).map(([a, v]) => [n + a, v])), mid = {}; for (const a in to) mid[a] = mix(from[a] ?? to[a], to[a], 0.55); return [[t - air, o({ ...from, fh: 0, fp: 0 })], [t - air * 0.75, o({ fh: h * 0.4, fp: 0.5 })], [t - air * 0.4, o({ ...mid, fh: h, fp: 0.35 })], [t, o({ ...to, fh: 0, fp: 0 })]]; };
const footOf = (w, n) => ({ fx: EASY[w][n + 'fx'], fz: EASY[w][n + 'fz'], fy: EASY[w][n + 'fy'] });
const both = (keys, side) => side < 0 ? keys.map(([t, k]) => [t, FLIP(k)]) : keys;
const EMOTE = {
  /* the free hand (or the lantern) comes up slowly, stays, and the head bows once to whoever it is */
  wave: w => { const own = w === 'bow' || w === 'rod', hand = [[0.28, { la: 58, le: -36, lr: 0.5, lk: 0.2 }], [0.78, { la: 62, le: 30, lr: 0.62, lda: 12, lde: 78, lk: 0.35 }], [1.1, { la: 51, le: 35 }], [1.42, { la: 70, le: 29, lde: 68 }], [1.75, { la: 54, le: 34, lde: 80 }], [2.0, { la: 63, le: 27, lr: 0.6 }], [2.4, { la: 56, le: -30, lr: 0.52, lk: 0.2 }]];
    return emo(w, 2.8, 0, both([[0.3, { py: -0.062, bx: 4, gx: 3 }], [0.8, { px: -0.055, py: -0.035, by: -4, bz: -3, bx: 0, cx: -4, cy: 12, cz: -5, gx: -7, gy: 5 }], [1.12, { gx: -8, cx: -3 }], [1.4, { gx: 20, cx: 9, bx: 5, py: -0.05 }], [1.62, { gx: 17 }], [1.95, { gx: -4, cx: 0, bx: 1, py: -0.04 }]], own ? -1 : 1), both(hand, own ? -1 : 1)); },
  /* sinks, then drives the weapon at the sky with the whole body behind it, head back; a stamp, and once more */
  cheer: w => { const L = footOf(w, 'l'), R = footOf(w, 'r'), W = { fx: -0.23, fz: -0.06, fy: -26 }, body = [[0.3, { py: -0.2, pz: -0.01, bx: 17, by: -14, cx: 18, cy: -12, gx: 10 }], [0.56, { py: 0.0, pz: 0.03, bx: -4, by: 4, cx: -17, cy: 10, cz: -5, gx: -26 }], [0.75, { py: -0.025 }], [0.98, { py: -0.045, cx: -14, gx: -25 }], [1.17, { py: -0.19, bx: 11, cx: 8, cy: -4, cz: 0, gx: -6 }], [1.38, { py: 0.0, bx: -5, by: 6, cx: -20, cy: 12, cz: -6, gx: -30 }], [1.56, { py: -0.09, cx: -8, gx: -20, gy: 7, cy: 4 }], [1.72, { py: -0.01, cx: -21, gx: -30, gy: -5, cy: 12 }], [1.88, { py: -0.08, cx: -10, gx: -22, gy: 4 }], [2.04, { py: -0.02, cx: -18, gx: -27, gy: 0 }]];
    const up = [[0.3, { ra: -46, re: -30, rr: 0.44, rda: -4, rde: 34, rk: 0.4 }], [0.44, { ra: -34, re: 10, rr: 0.46, rde: 72, rk: 0.6 }], [0.57, { ra: -34, re: 66, rr: 0.72, rda: -20, rde: 84, rk: 0.5 }], [0.98, { ra: -36, re: 63, rr: 0.7 }], [1.17, { ra: -36, re: 26, rr: 0.5, rde: 74 }], [1.38, { ra: -30, re: 69, rr: 0.74, rde: 88 }], [1.56, { re: 50, rr: 0.6, rda: 14, rde: 78 }], [1.72, { re: 70, rr: 0.74, rda: -20, rde: 88 }], [1.88, { re: 54, rr: 0.63, rda: 6, rde: 80 }], [2.04, { ra: -34, re: 67, rr: 0.73, rda: -20, rde: 86 }], [2.25, { ra: -52, re: -14, rr: 0.5, rda: -20, rde: 40, rk: 0.4 }]];
    const fist = [[0.3, { la: 40, le: -34, lr: 0.46, lk: 0.2 }], [0.57, { la: 92, le: -34, lr: 0.44, lk: 0.5 }], [1.17, { la: 50, le: -28, lr: 0.46 }], [1.38, { la: 98, le: -36, lr: 0.46, lk: 0.55 }], [2.0, { la: 92, le: -38 }]], feet = [...tread('r', 0.56, R, W, 0.07, 0.24), ...tread('l', 1.38, L, { ...L, fx: L.fx + 0.04 }, 0.17, 0.3), ...tread('r', 2.45, W, R, 0.06)], k = w === 'bow' || w === 'rod';
    return emo(w, 2.6, 0, body, feet, w === 'axes' ? [...up, ...both(up, -1)] : k ? [...both(up, -1).map(([t, o]) => w === 'rod' ? [t, { ...o, ...(o.la && { la: o.la + 26 }), ...(o.lda !== undefined && { lda: 60 }) }] : [t, o]), ...both(fist, -1)] : [...up, ...fist]); },
  /* a formal bow: a salute first, the right foot drawn back, down with a straight back, a breath at the bottom, and up */
  bow: w => { const L = footOf(w, 'l'), R = footOf(w, 'r'), B = { fx: -0.17, fz: -0.33, fy: -38 }, body = [[0.42, { py: -0.035, px: 0, bx: -2, by: -6, bz: 0, cx: -4, cy: 0, cz: 0, gx: -3 }], [0.62, { bx: 2 }], [1.12, { py: -0.13, pz: -0.09, bx: 40, by: -8, cx: 24, cy: 4, gx: 58 }], [1.42, { py: -0.14, bx: 43, cx: 27, gx: 66 }], [1.68, { py: -0.138, bx: 42, cx: 25, gx: 64 }], [2.12, { py: -0.06, pz: -0.03, bx: 9, cx: 7, gx: 8 }], [2.34, { bx: 1, cx: 1, gx: -3 }]], feet = [...tread('r', 0.86, R, B, 0.05, 0.36), ...tread('r', 2.5, B, R, 0.05, 0.36)];
    const heart = [[0.45, { la: -4, le: -10, lr: 0.33, lda: -60, lde: 40, lk: 0.35 }], [1.12, { la: -6, le: -60, lr: 0.36, lk: 0.5 }], [1.68, { le: -61 }], [2.1, { la: 10, le: -22, lr: 0.36 }]], out = [[0.42, { ra: -16, re: -16, rr: 0.36, rda: -12, rde: 86, rk: 0.35 }], [0.62, { rde: 88 }], [1.12, { ra: -96, re: -22, rr: 0.62, rda: -128, rde: -14, rk: 0.3 }], [1.68, { ra: -99, re: -19, rda: -132, rde: -10 }], [2.12, { ra: -72, re: -46, rr: 0.56, rda: -70, rde: -24 }]];
    const lamp = [[0.45, { la: 46, le: -32, lr: 0.5 }], [1.12, { la: 74, le: -34, lr: 0.6, lk: 0.2 }], [1.68, { la: 76, le: -32 }]];
    return emo(w, 2.6, 0, body, feet, ...(w === 'axes' ? [out, both(out, -1)] : w === 'sword' ? [out, lamp] : [both(heart, -1), w === 'rod' ? [[0.42, { la: 34, le: -14, lr: 0.46, lda: 20, lde: 86 }], [1.12, { la: 60, le: -10, lr: 0.62, lda: 80, lde: 74, lk: 0.2 }], [1.68, { la: 61, le: -8 }]] : [[0.42, { la: 24, le: -22, lr: 0.46, lda: 10, lde: 84 }], [1.12, { la: 92, le: -20, lr: 0.62, lda: 122, lde: 24, lk: 0.3 }], [1.68, { la: 95, le: -17, lde: 20 }]]])); },
  /* a rough stamping dance, a foot down on every beat; a kick across, then once round on the spot, and a last stamp with both arms thrown up */
  dance: w => { const Z = 0.4, body = [], feet = [], ar = [], al = [], at = { l: { ...footOf(w, 'l'), fa: 0 }, r: { ...footOf(w, 'r'), fa: 0 } }, own = w === 'bow' || w === 'rod';
    for (let b = 1; b <= 15; b++) { const t = b * Z, n = b % 2 ? 'r' : 'l', s = n === 'l' ? 1 : -1, round = b >= 8 && b <= 14, fa = clamp(b - 7, 0, 6) * 60, last = b === 15, kick = b === 3 || b === 4 || b === 7, big = kick || last, to = { fx: s * (kick ? 0.1 : 0.19), fz: kick ? 0.16 : round ? 0.03 : -0.02, fy: s * 22, fa };
      feet.push(...tread(n, t, at[n], to, big ? 0.3 : round ? 0.13 : 0.2, 0.34)); at[n] = to; const lean = round ? 0.6 : 1;
      if (!last) body.push([t - 0.2, { px: -s * 0.045 * lean, py: -0.025, bx: 3, bz: s * 5 * lean, cz: -s * 4 }], [t + 0.05, { px: s * 0.04 * lean, py: big ? -0.17 : -0.115, pz: 0.01, bx: big ? 13 : 8, by: -s * 14 * lean, bz: -s * 6 * lean, cx: big ? 12 : 7, cy: s * 24 * lean, cz: s * 9 * lean, gx: big ? 8 : 1, gy: round ? 14 : -s * 12, turn: clamp((b - 7.2) * 60, 0, 360) }]);
      const p = s > 0 ? 1 : 0;   /* the weapon goes up on one beat and the other fist on the next */
      if (!last) { ar.push([t + 0.02, round ? { ra: -72, re: 20 + p * 14, rr: 0.62, rda: -50, rde: 58, rk: 0.6 } : p ? { ra: -44, re: 40, rr: 0.6, rda: -24, rde: 74, rk: 0.7 } : { ra: -58, re: -8, rr: 0.48, rda: -8, rde: 62, rk: 0.6 }]); al.push([t + 0.02, round ? { la: 78, le: -4 - p * 12, lr: 0.6, lda: 50, lde: 44, lk: 0.6 } : p ? { la: 70, le: -34, lr: 0.48, lda: 20, lde: 40, lk: 0.6 } : { la: 48, le: 14, lr: 0.56, lda: 16, lde: 66, lk: 0.65 }]); } }
    body.push([5.8, { py: -0.03, px: 0, bx: 4, cx: 4 }], [6.02, { py: -0.16, bx: 12, by: 0, bz: 0, cy: 0, cz: 0, gx: 4 }], [6.16, { py: -0.03, bx: -2, cx: -10, gx: -16, gy: 0 }]); ar.push([5.85, { ra: -56, re: -26, rr: 0.46, rde: 40 }], [6.12, { ra: -46, re: 46, rr: 0.66, rda: -30, rde: 78, rk: 0.6 }]); al.push([5.85, { la: 56, le: -30, lr: 0.46, lde: 40 }], [6.12, { la: 60, le: 18, lr: 0.6, lda: 30, lde: 70, lk: 0.6 }]);
    return emo(w, 6.4, 360, body, feet, own ? [...both(ar, -1), ...both(al, -1)] : [...ar, ...al]); },
  /* one full turn on the ball of the left foot with the weapon out wide, then the blade is rolled over once and laid to rest */
  twirl: w => { const L = footOf(w, 'l'), R = footOf(w, 'r'), P0 = { fx: 0.03, fz: 0.0, fy: 10, fa: 0 }, P1 = { ...P0, fa: 345 };
    const body = [[0.26, { py: -0.15, px: -0.03, bx: 7, by: -24, cx: 6, cy: -26, gy: 22, gx: 0, turn: -8 }], [0.45, { py: -0.02, px: 0.03, bx: 0, by: -6, cx: -3, cy: -10, gy: 30, turn: 52 }], [0.8, { turn: 262, gy: 26 }], [1.04, { py: -0.13, px: 0, bx: 8, by: 10, cx: 8, cy: 14, gy: 0, turn: 352 }], [1.14, { turn: 360 }], [1.3, { py: -0.05, bx: 1, by: 0, cx: -2, cy: 4, gx: -3 }]];
    const feet = [...tread('l', 0.24, { ...L, fa: 0 }, P0, 0.05, 0.2), [0.34, { lfa: 0, lfh: 0, lfp: 0 }], [0.46, { lfa: 48, lfh: 0, lfp: 0.42 }], [0.8, { lfa: 258, lfp: 0.42 }], [1.02, { lfa: 345, lfp: 0 }], [1.12, { ...Object.fromEntries(Object.entries(P1).map(([a, v]) => ['l' + a, v])), lfh: 0 }], [1.24, { lfh: 0.05, lfp: 0.2 }], [1.38, { lfx: L.fx, lfz: L.fz, lfy: L.fy, lfa: 360, lfh: 0, lfp: 0 }],
      [0.3, { rfx: R.fx, rfz: R.fz, rfy: R.fy, rfa: 0, rfh: 0, rfp: 0.2 }], [0.42, { rfx: -0.17, rfz: -0.13, rfa: 40, rfh: 0.12, rfp: 0.9 }], [0.78, { rfx: -0.15, rfz: -0.1, rfa: 250, rfh: 0.15, rfp: 0.8 }], [1.02, { rfx: R.fx - 0.05, rfz: R.fz, rfy: R.fy, rfa: 360, rfh: 0, rfp: 0 }]];
    const wide = [[0.26, { ra: -96, re: -14, rr: 0.5, rda: -150, rde: 14, rk: 0.6 }], [0.46, { ra: -84, re: 6, rr: 0.68, rda: -104, rde: 6, rk: 0.5 }], [0.8, { ra: -78, re: 10, rda: -96, rde: 8 }], [1.0, { ra: -40, re: 0, rr: 0.62, rda: -34, rde: 30, rk: 0.6 }], [1.12, { ra: -44, re: -4, rr: 0.56, rda: -30, rde: 95 }], [1.42, { ra: -54, re: -26, rr: 0.54, rda: -34, rde: 290 }], [1.7, { rde: 360 + EASY[w].rde }]];
    const free = [[0.26, { la: 24, le: -18, lr: 0.46, lk: 0.3 }], [0.46, { la: 84, le: -14, lr: 0.56, lk: 0.4 }], [0.8, { la: 88, le: -10 }], [1.1, { la: 70, le: -32, lr: 0.5 }]];
    const staff = [[0.26, { la: 40, le: 6, lr: 0.5, lda: -30, lde: 30, lk: 0.5 }], [0.46, { la: 34, le: 58, lr: 0.68, lda: 30, lde: 6, lk: 0.6 }], [0.95, { la: 38, le: 58, lda: 560, lde: 6 }], [1.12, { la: 40, le: 30, lr: 0.6, lda: 690, lde: 30 }], [1.36, { la: 36, le: -12, lr: 0.5, lda: 738, lde: 66 }], [1.7, { lda: 744 }]];
    const bend = [[0.26, { la: 70, le: -18, lr: 0.5, lda: 70, lde: 40, lk: 0.5 }], [0.46, { la: 84, le: 4, lr: 0.68, lda: 90, lde: 60, lk: 0.5 }], [0.95, { la: 70, le: 6, lr: 0.68, lda: 90, lde: 330 }], [1.36, { la: 44, le: -30, lr: 0.56, lda: 60, lde: 428 }], [1.7, { lde: 430 }]];
    const t = emo(w, 1.7, 360, body, feet, w === 'axes' ? [...wide, ...both(wide, -1)] : w === 'sword' ? [...wide, ...free] : [...(w === 'rod' ? staff : bend), ...both(free, -1)]);
    for (const [n, m] of [['rde', w === 'sword' || w === 'axes' ? 360 : 0], ['lde', w === 'axes' ? 360 : w === 'bow' ? 360 : 0], ['lda', w === 'rod' ? 720 : 0]]) t[n].ys[t[n].ys.length - 1] = EASY[w][n] === undefined ? BASE[n] + m : EASY[w][n] + m; return t; },
  /* down on the ground: knees bend, the hips go back and down, one leg folds, the other knee stays up for an arm to rest on */
  sit: w => { const L = footOf(w, 'l'), R = footOf(w, 'r'), L1 = { fx: 0.19, fz: 0.17, fy: 26 }, R1 = { fx: -0.19, fz: 0.2, fy: -12 }, L2 = { fx: -0.01, fz: 0.1, fy: 52 };
    const body = [[0.32, { py: -0.1, px: 0, pz: -0.03, bx: 12, by: -4, bz: 0, cx: 10, cz: 0, gx: 22 }], [0.62, { py: -0.4, pz: -0.14, bx: 34, cx: 20, by: 0, gx: 20, sit: 0.35, lkn: 16, rkn: 14 }], [0.88, { py: -0.695, pz: -0.29, bx: 16, cx: 20, sit: 1, gx: 14 }], [1.0, { bx: -4, cx: 26, gx: 10 }], [1.35, { py: -0.695, pz: -0.29, bx: -7, by: -5, cx: 22, cy: -4, cz: 3, gx: 2, lkn: 68, rkn: 10 }], [1.8, { bx: -6, cx: 20, gx: 0 }]];
    const feet = [...tread('r', 0.34, R, R1, 0.06, 0.28), ...tread('l', 0.6, L, L1, 0.03, 0.2), ...tread('l', 1.3, L1, L2, 0.05, 0.36)];
    const knee = [[0.5, { ra: -50, re: -34, rr: 0.52, rda: -20, rde: 6, rk: 0.3 }], [0.9, { ra: -44, re: -30, rr: 0.5, rda: 0, rde: -10 }], [1.45, { ra: -27, re: -27, rr: 0.47, rda: 24, rde: -26, rk: 0.15 }]], lap = [[0.5, { la: 74, le: -40, lr: 0.56, lk: 0.2 }], [0.9, { la: 104, le: -52, lr: 0.62, lk: 0.2 }], [1.1, { la: 104, le: -50 }], [1.6, { la: 58, le: -34, lr: 0.5, lda: 20, lde: 10, lk: 0.2 }]];
    const lean = [[0.5, { la: 40, le: -20, lr: 0.5, lda: 20, lde: 100 }], [0.95, { la: 48, le: -24, lr: 0.5, lda: -6, lde: 140, lk: 0.2 }], [1.6, { la: 50, le: -30, lr: 0.5, lda: -16, lde: 146 }]];
    return table(BASE, [[0, { ...BASE, ...EASY[w] }], ...[body, feet, knee, w === 'bow' || w === 'rod' ? lean : lap].flat().sort((a, b) => a[0] - b[0])]); }
};
const TEMOTE = {}; for (const e in EMOTE) for (const w in READY) TEMOTE[e + w] = EMOTE[e](w);
/* a pull from the flask, laid over whatever the rest of the body is doing: the left hand here, the right one with a bow or staff. Down to the belt, up to the mouth, head back, and away */
const SIP = [[0, { la: 40, le: -52, lr: 0.5, lk: 0.1, cx: 0, gx: 0, mo: 0 }], [0.14, { la: 38, le: -66, lr: 0.5, lk: 0.2, cx: 5, gx: 12 }], [0.33, { la: 22, le: 4, lr: 0.4, lk: 0.25, cx: -2, gx: -2, mo: 1 }], [0.44, { lk: 0.12, cx: -7, gx: -24 }], [0.68, { cx: -9, gx: -28, lk: 0.15, mo: 1 }], [0.8, { la: 34, le: -30, lr: 0.48, lk: 0.3, cx: 2, gx: 6, mo: 0 }], [0.95, { la: 40, le: -62, lr: 0.52, lk: 0.1, cx: 0, gx: 0 }]], TSIP = table(BASE, SIP), TSIPR = table(BASE, SIP.map(([t, k]) => [t, FLIP(k)]));
const TCAST = table(BASE, CAST), THURL = table(BASE, HURL), TAIM = table(BASE, AIM);

/* ---------- running. Each hero has a gait: how long the stride is, how much weight comes down with it, how far shoulders turn against hips, how wide the feet fall ---------- */
const GAIT = [{ len: 1, drop: 1, twist: 1, wide: 1, lean: 1 }, { len: 0.94, drop: 0.8, twist: 1.12, wide: 0.75, lean: 0.92 }];
/* the way of a foot through the air at a run, as [how far through, along, up, pitch]: it trails off the toes, the heel whips up behind, the knee drives through, the shin reaches out and the foot is drawn back to meet the ground at the ground's own speed.
   along runs from -1 (where it left) to 1 (where it lands) */
const AIR = [[0, -1, 0, 0.8], [0.14, -1.13, 0.15, 1.3], [0.36, -0.55, 0.42, 1.45], [0.58, 0.42, 0.4, 0.75], [0.78, 1.22, 0.24, 0.0], [0.91, 1.3, 0.09, -0.24], [1, 1, 0, -0.1]];
function airborne(u, slope, o) {   // slope: how fast the ground runs back, in the same measure
  let i = 0; while (i < AIR.length - 2 && u > AIR[i + 1][0]) i++; const A = AIR[i], B = AIR[i + 1], h = B[0] - A[0], v = (u - A[0]) / h, v2 = v * v, v3 = v2 * v, a = 2 * v3 - 3 * v2 + 1, b = v3 - 2 * v2 + v, c = 3 * v2 - 2 * v3, d = v3 - v2;
  for (let k = 1; k < 4; k++) { const t = j => j === 0 ? (k === 1 ? -slope : k === 2 ? 0.6 : 3) : j === AIR.length - 1 ? (k === 1 ? -slope : k === 2 ? -0.35 : 0) : (AIR[j + 1][k] - AIR[j - 1][k]) / (AIR[j + 1][0] - AIR[j - 1][0]); o[k] = a * A[k] + b * h * t(i) + c * B[k] + d * h * t(i + 1); }
}
const airO = [0, 0, 0, 0];

/* ---------- the joints, worked out from the hands and feet ---------- */
const X = new T.Vector3(1, 0, 0), v0 = new T.Vector3(), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), v4 = new T.Vector3(), v5 = new T.Vector3(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), e0 = new T.Euler(), m0 = new T.Matrix4(), m1 = new T.Matrix4();
function frame(a, b, m) { v3.copy(a).normalize(); v4.copy(b).addScaledVector(v3, -b.dot(v3)); if (v4.lengthSq() < 1e-8) v4.set(0, 0, 1).addScaledVector(v3, -v3.z); v4.normalize(); return m.makeBasis(v3, v4, v5.crossVectors(v3, v4)); }
/* two bones: a turns at its root, b hinges about its own x. at: the target from a's root; pole: where the joint between them should point; bend: which way the hinge goes */
export function reach(a, b, end, at, pole, bend) {
  const E = b.position, h = end, d = clamp(at.length(), 0.12, (E.length() + h.length()) * 0.992), A = E.y * h.y + E.z * h.z, B = E.z * h.y - E.y * h.z, C = (d * d - E.lengthSq() - h.lengthSq()) / 2 - E.x * h.x, R = Math.hypot(A, B), th = Math.atan2(B, A) + bend * Math.acos(clamp(C / R, -1, 1));
  b.quaternion.setFromAxisAngle(X, th); v0.copy(h).applyQuaternion(b.quaternion).add(E); frame(v0, X, m0); v1.crossVectors(at, pole); frame(at, v1, m1); a.quaternion.setFromRotationMatrix(m1.multiply(m0.transpose()));
}

export function makeMoves({ K, hero, heroes, P, look, legacy, calm }) {
  for (const o of [K.sword, K.axR, K.axL, K.bow]) o.userData.q = new T.Quaternion();
  const cur = { ...BASE }, want = { ...BASE }, off = {}, tmp = { ...BASE }, tmp2 = { ...BASE }; let dtNow = 0, ouchA = 0, ouchS = 1, ouchW = 0, waitT = 0, run2 = 0, kk = 1, wasDash = false, key = '', bt = 1, bT = 0.2, wasOld = false, oldW = 0, fight = 0, lull = 9, alert = 0, goA = 0, lo = 0, thud = 0, plant = 0, pace = 0, faceWas = 0, tipLift = 0, sink = 0, runU = 0, hands = 1, goX = 0, goZ = 1, phase = 0, go = 0, shotT = 9, shotWas = 0, ax = 0, az = 0, edgeR = new T.Vector3(0, -0.4, 1), edgeL = new T.Vector3(0, -0.4, 1), turnWas = 0, first = true, melt = false, emoT = 0, emoN = 0, etWas = 0, rise = 0, sipU = 0, sipW = 0;
  const JOINTS = [K.body, K.chest, K.head, K.l.a, K.l.e, K.l.f, K.r.a, K.r.e, K.r.f, K.L.a, K.L.e, K.R.a, K.R.e, K.sword, K.axR, K.axL, K.bow], keep = JOINTS.map(() => new T.Quaternion()), rig = new T.Vector3(), rigK = new T.Vector3();
  const F = ['l', 'r'].map((n, i) => ({ n, s: i ? -1 : 1, x: 0, z: 0, y: 0, yaw: 0, pitch: 0, on: 1, x0: 0, z0: 0, yaw0: 0, T: 0.2, ox: 0, oy: 0, oz: 0, op: 0, ow: 0, gone: true }));
  const inv = new T.Quaternion(), hy = new T.Quaternion(), C = new T.Vector3(), tR = new T.Vector3(), tL = new T.Vector3(), dR = new T.Vector3(), dL = new T.Vector3(), pR = new T.Vector3(), pL = new T.Vector3(), pw = new T.Vector3(), lastR = new T.Vector3(), lastL = new T.Vector3(), sh = new T.Vector3(), tip = new T.Vector3();
  /* weight. A weapon's head is heavy: it lags behind the hand, swings past and settles; the same for the hands and the chest. Each is a spring that is pulled to where the pose wants it */
  const heft = () => ({ s: new T.Vector3(), v: new T.Vector3(), was: new T.Vector3(), on: false }), hR = heft(), hL = heft(), sway = { p: new T.Vector3(), v: new T.Vector3() }, bodyS = { yaw: 0, yv: 0, bx: 0, xv: 0, bz: 0, zv: 0 }, ADD = ['bx', 'by', 'bz', 'cx', 'cy', 'cz', 'py', 'pz'], add = {}, UP = new T.Vector3(0, 1, 0), acc = new T.Vector3(); for (const n of ADD) add[n] = 0; let heftW = '';
  const HEFT = { sword: [13.5, 0.42, 0.42], axes: [12.5, 0.4, 0.5], bow: [17, 0.5, 0.22], rod: [16, 0.55, 0.2] };   /* how fast it answers, how soon it settles, how much starting and stopping throws it */
  function hang(H, dir, side, w, dt, dy, k) {   // dir is changed to where the weapon really points
    if (!H.on || k < 0.02) { H.v.copy(dir); if (H.on && dt > 0) H.v.sub(H.was).divideScalar(dt).clampLength(0, 7); else H.v.set(0, 0, 0); H.s.copy(dir); H.was.copy(dir); H.on = true; return; } H.was.copy(dir);
    const [f, z, d] = HEFT[w], n = Math.ceil(dt / 0.009), h = dt / n, c = calm ? 0.4 : 1; H.s.applyAxisAngle(UP, -dy * 0.7 * c); H.v.applyAxisAngle(UP, -dy * 0.7 * c);
    for (let i = 0; i < n; i++) { acc.copy(dir).sub(H.s).multiplyScalar(f * f).addScaledVector(H.v, -2 * z * f); acc.x -= ax * d * f * f * c; acc.z -= az * d * f * f * c; acc.y -= thud * 46 * c; if (H.s.y < -0.68) acc.x += side * (-0.68 - H.s.y) * 900; H.v.addScaledVector(acc, h).clampLength(0, 14); H.s.addScaledVector(H.v, h).normalize(); H.v.addScaledVector(H.s, -H.v.dot(H.s)); }
    dir.lerp(H.s, k); if (dir.lengthSq() < 0.01) dir.copy(H.s); dir.normalize();
  }
  const spr = (o, n, v, to, f, z, dt) => { const m = Math.ceil(dt / 0.012), h = dt / m; for (let i = 0; i < m; i++) { o[v] += ((to - o[n]) * f * f - 2 * z * f * o[v]) * h; o[n] += o[v] * h; } };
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
  /* ---------- nothing goes through the body. The trunk is an oval at every height, the head a ball, the thighs two rods; whatever is inside is pushed out the short way ---------- */
  const nrm = new T.Vector3(), z0 = new T.Vector3(), z1 = new T.Vector3(), z2 = new T.Vector3(), z3 = new T.Vector3(), pe = new T.Vector3(), ph = new T.Vector3(), elb = new T.Vector3(), fist = new T.Vector3(), at2 = new T.Vector3(), at3 = new T.Vector3(), rawL = new T.Vector3(), offL = new T.Vector3(), pR2 = new T.Vector3(), headAt = new T.Vector3(), flat = new T.Vector3(), foot = new T.Vector3(), chestI = new T.Quaternion();
  function inside(z, r) {   // z in hero space; how deep it is, and in nrm the way out
    z3.copy(z).sub(chestP).applyQuaternion(chestI); const b = heroes.trunk(z3.y); if (!b[3]) { nrm.copy(z).sub(headAt); const l = nrm.length() || 1e-3; nrm.divideScalar(l); const h = 0.105 + r - l; const nx = z3.x, nz = z3.z - b[2] * 0.5, m = Math.hypot(nx, nz) || 1e-3, k = 0.1 + r - m; if (k <= h || z.y > headAt.y) return h; nrm.set(nx / m, 0, nz / m).applyQuaternion(chestQ); return k; }   /* above the shoulders: the head, and the neck with its scarf */
    const pad = heroes.coat ? 0.035 : 0, w = b[0] + pad, d = b[1] + pad, x = z3.x, y = z3.z - b[2], e = Math.hypot(x / w, y / d) || 1e-3; nrm.set(x / w / w, 0, y / d / d); const g = nrm.length() || 1e-3; nrm.divideScalar(g).applyQuaternion(chestQ); return (1 - e) * e / g + r;
  }
  const legIn = (L, z, r) => { z0.copy(L.a.position).add(K.rig.position); z1.copy(L.e.position).applyQuaternion(L.a.quaternion); const u = clamp(z2.copy(z).sub(z0).dot(z1) / z1.lengthSq(), 0, 1); nrm.copy(z).sub(z0).addScaledVector(z1, -u); const l = nrm.length() || 1e-3; nrm.divideScalar(l); return r - l; };
  const shinIn = (L, z, r) => { z0.copy(L.e.position).applyQuaternion(L.a.quaternion).add(L.a.position).add(K.rig.position); z1.copy(L.f.position).applyQuaternion(L.e.quaternion).applyQuaternion(L.a.quaternion); const u = clamp(z2.copy(z).sub(z0).dot(z1) / z1.lengthSq(), 0, 1); nrm.copy(z).sub(z0).addScaledVector(z1, -u); const l = nrm.length() || 1e-3; nrm.divideScalar(l); return r - l; };
  /* a weapon held at `at` and pointing along `dir`, from lo to hi: it is turned in the hand and moved until it is clear */
  function clearRod(at, dir, lo, hi, r, k) {
    if (k < 0.01) return; const c = 7; for (let n = 0; n < 9; n++) { let worst = 0; const N = Math.ceil((hi - lo) / 0.09); for (let i = 0; i <= N; i++) { const y = mix(lo, hi, i / N); for (let j = 0; j < 5; j++) { ph.copy(at).addScaledVector(dir, y); if (j > 2 && ph.y > 0.7) break; const D_ = j === 0 ? inside(ph, r) : j < 3 ? legIn(j === 1 ? K.l : K.r, ph, 0.075 + r) : shinIn(j === 3 ? K.l : K.r, ph, 0.065 + r); if (D_ <= 0.002) continue; worst = Math.max(worst, D_); const q = D_ * k * 0.8 / (1 + y * y * c); at.addScaledVector(nrm, q); dir.addScaledVector(nrm, q * y * c).normalize(); } } if (worst < 0.004) break; }
  }
  /* an arm: solved, looked at, and if the elbow or the hand is inside, both are moved out and it is solved again */
  function armOut(A, s, at, pole, dir, edge, W, hold, hand = 1) {
    const roll = A.roll; arm(A, s, at, pole, dir, edge, W, hold);
    for (let n = 0; n < 5; n++) {
      sh.copy(A.a.position).applyQuaternion(chestQ).add(chestP); q2.copy(chestQ).multiply(A.a.quaternion); elb.copy(A.e.position).applyQuaternion(q2).add(sh); fist.copy(A.hand.position).applyQuaternion(q2.multiply(A.e.quaternion)).add(elb); pe.set(0, 0, 0); tip.set(0, 0, 0); let worst = 0;
      for (let i = 0; i < 9; i++) { const u = i < 3 ? 0.5 + i * 0.25 : (i - 3) / 5; if (i < 3) ph.lerpVectors(sh, elb, u); else ph.lerpVectors(elb, fist, u); const D_ = inside(ph, i < 3 ? 0.035 : 0.04); if (D_ <= 0.003) continue; worst = Math.max(worst, D_); const e = i < 3 ? 1 : 1 - u, h = i < 3 ? 0.45 : 0.45 + 0.55 * u; if (D_ * e > pe.length()) pe.copy(nrm).multiplyScalar(D_ * e); if (D_ * h > tip.length()) tip.copy(nrm).multiplyScalar(D_ * h); }
      if (worst < 0.006) return; pole.normalize().addScaledVector(pe, 7); at.addScaledVector(tip, hand); A.roll = roll; arm(A, s, at, pole, dir, edge, W, hold);
    }
  }
  const ank = heroes.ankle; let first2 = true;
  function leg(L, f, tk = 0) {   // f: ankle place in hero space, its turn and pitch
    if (tum) pw.set(f.vx, f.vy, f.vz); else pw.set(f.hx, f.hy, f.hz); pw.sub(K.rig.position).sub(L.a.position); const yw = f.hyaw * 0.75; v2.set(-Math.sin(yw) - f.s * 0.1, -0.05, -Math.cos(yw)); if (cur.sit > 0.01) { const kn = (f.s > 0 ? cur.lkn : cur.rkn) * D; v2.lerp(v3.set(-f.s * Math.sin(kn), -Math.cos(kn), -0.25), cur.sit); } reach(L.a, L.e, L.f.position, pw, v2, 1);
    e0.set(f.hpitch, f.hyaw, 0, 'YXZ'); q1.setFromEuler(e0); if (tum) { q1.premultiply(Qi); e0.set(0.75, f.s * 0.1, 0); q1.slerp(qf.setFromEuler(e0), tk); } q0.copy(L.a.quaternion).multiply(L.e.quaternion).invert(); L.f.quaternion.copy(q0).multiply(q1); if (cur.sit > 0.01) L.f.quaternion.slerp(q2.identity(), cur.sit * soft((f.s > 0 ? cur.lkn : cur.rkn) / 60) * 0.75);   /* a folded leg's boot lies on its side */ const a = 2 * Math.acos(clamp(Math.abs(L.f.quaternion.w), 0, 1)); if (a > 1.0) L.f.quaternion.slerp(q2.identity(), 1 - 1.0 / a);
  }
  const api = {
    get cast() { return key; }, F, cur, tables: { BLOW, TCAST, THURL, TAIM, TEMOTE },
    /* true while the crystal gathers light, 0..1, and how long since it let go */
    glow: 0, since: 9, tumble: 0,
    set(dt, near) {
      dtNow = dt;
      const w = kind(), sc = hero.scale.x, sp = Math.hypot(P.vx, P.vz), swing = P.swing > 0, dash = P.dash > 0, q = swing ? 1 - P.swing / P.dur : 0, sf = Math.sin(P.face), cf = Math.cos(P.face);
      if (P.shot > shotWas) shotT = 0; else shotT += dt; shotWas = P.shot; const bow = P.weapon === 'bow', away = P.weapon === 'axes' && (P.throw > 0 || P.away || P.grab > 0 || P.gt > 0);
      lull = near || swing || P.draw > 0 || P.ouch > 0 || away ? 0 : lull + dt; fight += (soft((P.camp ? 3.2 : 5) - lull) - fight) * (1 - Math.exp(-5 * dt));
      for (const n of ADD) { cur[n] -= add[n]; add[n] = 0; }
      alert += (soft((1.6 - lull) / 0.8) - alert) * (1 - Math.exp(-6 * dt)); let dy = P.face - faceWas; faceWas = P.face; dy -= 2 * PI * Math.round(dy / (2 * PI)); if (Math.abs(dy) > 1.2 || first) dy = 0; thud *= Math.exp(-22 * dt);
      /* which move is on */
      const dashing = dash && !swing && !P.emote, old = P.down; let mode, T_ = 0.2; const was = key;
      if (P.emote) { if (P.et < etWas || !was.startsWith('emote')) { if (P.emote !== 'sit' || was !== 'emotesit' + emoN) { emoN++; emoT = 0; } } else emoT += dt; etWas = P.et; if (P.emote !== 'sit') emoT = P.et; } else etWas = 0;
      if (P.down) mode = 'down'; else if (swing) { mode = 'cut' + P.cut; T_ = P.hit ? 0.1 : 0.1; } else if (P.emote) { mode = 'emote' + P.emote + emoN; T_ = 0.24; } else if (dashing && P.draw <= 0) { mode = 'dash' + P.rolls; T_ = 0.08; } if (mode) ; else if (bow && P.draw > 0) { mode = 'draw'; T_ = 0.12; } else if (bow && P.rod && shotT < 0.62 && sp < 2.8) { mode = 'hurl'; T_ = 0.05; } else if (bow && !P.rod && (P.shot > 0 || shotT < 0.34 && sp < 2.8)) { mode = 'shot'; T_ = 0.1; } else if (away) { mode = P.throw > 0 ? 'throw' : 'wait'; T_ = P.throw > 0 ? 0.07 : 0.12; } else { mode = 'free'; T_ = key.startsWith('cut') ? (sp > 1 ? 0.24 : 0.36) : key.startsWith('dash') ? 0.2 : 0.26; }
      if (wasDash && !dash && !P.hop && P.push > 0.12 && !swing) { phase = 0.13; go = 1; goA = 0.6; runU = 0.7; } wasDash = dash;   /* out of a roll the left foot is already down: the run takes it from there */
      const change = mode !== key; if (change) { key = mode; melt = was.startsWith('emote'); if (was.startsWith('emote')) { const low = cur.sit > 0.3; T_ = Math.max(T_, key.startsWith('emote') || key === 'free' ? (low ? 0.75 : 0.34) : low ? 0.2 : 0); rise = low ? T_ : 0; } else rise = 0; }
      /* walking: the ground carries each planted foot back exactly as fast as the hero goes forward */
      go += ((sp > 0.3 && !swing && !dash ? 1 : 0) - go) * (1 - Math.exp(-14 * dt)); goA += (go - goA) * (1 - Math.exp(-9 * dt)); { const top = sp > 0.3 && !swing && !dash ? sp : 0; if (pace > 2.7 && (sp < 1.5 || P.push <= 0.12) && key === 'free' && plant <= 0) { plant = 1; pace = 0; } if (plant > 0 && P.push <= 0.12) go = 0; else if (P.push > 0.3) plant *= Math.exp(-12 * dt); pace = Math.max(top, pace * Math.exp(-5 * dt)); plant = Math.max(0, plant - dt / 0.6); } const R = soft((sp - 1.7) / 1.7), slow = P.draw > 0 || away ? 0.8 : 1, G = GAIT[heroes.who], fore = R * soft((goZ - 0.1) / 0.6), stride = (mix(1.22, 2.35, R) + 0.58 * fore + 0.55 * fore * soft((sp - 4.4) / 0.9)) * slow * G.len * (1 - (0.1 + 0.14 * R) * soft((Math.abs(goX) - 0.35) / 0.5)), duty = mix(mix(0.6, 0.4, R), 0.3 - 0.04 * soft((sp - 4.4) / 0.9), fore); run2 += (soft((sp - 4.5) / 0.7) * fore - run2) * (1 - Math.exp(-6 * dt)); if (sp > 0.3) phase = (phase + sp * dt / stride) % 1;
      if (sp > 0.05) { const j = go < 0.1 ? 1 : 1 - Math.exp(-13 * dt); goX += ((P.vx * cf - P.vz * sf) / sp - goX) * j; goZ += ((P.vx * sf + P.vz * cf) / sp - goZ) * j; } const vx = goX, vz = goZ;   /* which way the steps go, seen from the hero; it comes round, it never snaps */
      runU += ((sp > 0.3 ? R : 0) - runU) * (1 - Math.exp(-11 * dt));   /* the legs answer at once, the body and the arms a little later */
      const k = 1 - Math.exp(-9 * dt); ax += (clamp((P.ax * cf - P.az * sf) / 14, -1, 1) - ax) * k; az += (clamp((P.ax * sf + P.az * cf) / 14, -1, 1) - az) * k;
      if (old) { api.glow += (0 - api.glow) * k; K.rig.quaternion.slerp(qf.identity(), 1 - Math.exp(-16 * dt)); legacy(dt); cur.turn = wrap(cur.turn) * Math.exp(-9 * dt); hero.rotation.y += cur.turn * D; settle(dt, true); return; }
      const t = want; Object.assign(t, BASE);
      free(t, w, sp, runU, vx, vz, duty, dt);
      if (key.startsWith('cut')) read(BLOW[w][Math.min(P.hit, BLOW[w].length - 1)], q, t);
      else if (key.startsWith('dash')) { read((P.hop ? THOP : TDASH)[w], P.da - P.dash, tmp); Object.assign(t, tmp); }
      else if (key.startsWith('emote')) emoting(t, w);
      else if (key === 'draw' || key === 'shot') { if (P.rod) read(TCAST, P.draw, tmp); else { read(TAIM, key === 'draw' ? P.draw : 0.7, tmp); if (key === 'shot') { const s = soft(shotT / 0.12), e = soft((shotT - 0.16) / 0.18); tmp.pull = 0; tmp.ra = mix(-46, -98, s); tmp.re = 6; tmp.rr = mix(0.36, 0.5, s); tmp.rk = 1; tmp.cx -= 4 * s * (1 - e); tmp.lda -= 14 * s; tmp.lde -= 26 * s; tmp.le -= 5 * s; tmp.free = s; } } upper(t, tmp, sp); }
      else if (key === 'hurl') { read(THURL, shotT, tmp); upper(t, tmp, sp); }
      else if (key === 'throw' || key === 'wait') toss(t, sp);
      sipping(t, bow, dt);
      if (P.fallT > 0.05) { const f = soft((P.fallT - 0.05) / 0.22); t.bx += 12 * f; t.cx += 8 * f; t.gx += 14 * f; t.ra = mix(t.ra, -78, f); t.re = mix(t.re, 8, f); t.la = mix(t.la, 80, f); t.le = mix(t.le, 14, f); t.rr = mix(t.rr, 0.56, f); t.lr = mix(t.lr, 0.56, f); if (P.plunge) { t.ra = mix(t.ra, -20, f); t.re = mix(t.re, 74, f); t.rda = 0; t.rde = 70; } } else if (P.landT > 0) { const f = Math.sin(Math.PI * Math.min(1, P.landT / 0.3)) * P.landK; t.py -= 0.3 * f; t.bx += 22 * f; t.cx += 12 * f; }   /* off a ledge: the arms go wide, and the knees take the landing (heights.js) */
      if (P.ouch > ouchW + 0.05) ouchS = -ouchS; ouchW = P.ouch; ouchA += ((P.ouch > 0 ? soft(P.ouch / 0.2) : 0) - ouchA) * (1 - Math.exp(-32 * dt)); if (ouchA > 0.01) { const a = ouchA; const y = ouchS * a; t.bx -= 20 * a; t.cx -= 22 * a; t.by += 14 * y; t.cy += 24 * y; t.bz += 7 * y; t.gx += 18 * a; t.gy += 26 * y; t.pz -= 0.16 * a; t.px -= 0.05 * y; t.py -= 0.1 * a; t.rr -= 0.05 * a; t.ra -= 30 * a; t.re += 14 * a; t.la += 30 * a; t.le += 18 * a; }
      /* leaning into starts, stops and turns */
      if (!swing && !key.startsWith('dash')) { t.pz += az * 0.05; t.px += ax * 0.04; }
      if (change) { for (const n of NAMES) { let d = cur[n] - want[n]; if (ANG.has(n)) d = wrap(d); off[n] = n === 'turn' && !was.startsWith('emote') ? 0 : wasOld ? 0 : /^(turn|[lr]fa|[lr]de|ro)$/.test(n) ? wrap(d) : d; } bt = 0; bT = T_; if (first) { bt = bT; first = false; } }
      bt += dt; const u = clamp(bt / bT, 0, 1), left = (1 - u) ** 2 * (1 + u * 0.6); const calmly = /^(free|dash|wait)/.test(key); for (const n of NAMES) { let l = left; if (calmly && SWING.has(n)) { const v = clamp(bt / Math.max(bT, Math.abs(off[n] || 0) / 560), 0, 1); l = (1 - v) ** 2 * (1 + 2 * v); } cur[n] = want[n] + (off[n] || 0) * l; }   /* a long blade is carried round to its new place, never flicked there */
      if (rise > 0 && bt < rise) { const b = Math.sin(PI * u); cur.bx += 26 * b; cur.cx += 10 * b; }   /* getting up off the ground: the weight goes forward over the feet first */
      if (bow && P.rod && cur.two > 0) { const over = -30 - cur.by - cur.cy; if (over > 0) cur.cy += over * cur.two; }   /* both hands on the staff: the chest stays turned to the front enough for the far arm to reach round it */
      /* the weight of the body: it leans into a start and a turn, rocks back over a stop, and the chest comes round after the hips */
      { const b = bodyS, on = key === 'free' ? 1 : 0, c = calm ? 0.5 : 1; lo += (on - lo) * (1 - Math.exp(-(on ? 7 : 24) * dt)); spr(b, 'bx', 'xv', (az * 10 - (plant > 0.6 ? 1 : 0) * 8) * c, 13, 0.42, dt); spr(b, 'bz', 'zv', -ax * 12 * c, 12, 0.5, dt); b.yaw = clamp(b.yaw - dy / D * 0.42 * c, -30, 30); spr(b, 'yaw', 'yv', 0, 11, 0.5, dt);
        const kt = /^(cut|dash)/.test(key) ? lo : 1; if (dash) { const q = Math.exp(-14 * dt); b.bx *= q; b.bz *= q; b.xv *= q; b.zv *= q; } kk += (kt - kk) * (1 - Math.exp(-(kt < kk ? 30 : 9) * dt)); const k = kk; add.bx = b.bx * 0.75 * k; add.cx = b.bx * 0.4 * k; add.bz = b.bz * 0.8 * k; add.cz = b.bz * 0.15 * k; add.by = b.yaw * 0.3 * lo; add.cy = b.yaw * 0.7 * lo; { brace += ((plant > 0 ? Math.sin(PI * (1 - plant) ** 0.55) : 0) - brace) * (1 - Math.exp(-15 * dt)); const q = brace * 1.12 * k * (calm ? 0.6 : 1); add.py = -0.13 * q; add.pz = -0.07 * q; add.cx += 9 * q; }   /* stopping: the knees give, the hips stay behind the feet, and he comes up again */ for (const n of ADD) cur[n] += add[n]; }
      /* put the body there */
      const r = heroes.ratio / 1.08; K.rig.position.set(cur.px, cur.py, cur.pz); trunk(cur); hero.rotation.set(0, P.face + cur.turn * D, 0);
      feet(dt, sp, R, stride, duty, vx, vz, w); tum = Math.abs(cur.ro) > 0.05 && Math.abs(cur.ro - 360) > 0.05 || cur.tk > 0.002 || Math.abs(cur.bk) > 0.05; api.tumble = tum ? cur.tk : 0; if (tum) { sink *= Math.exp(-13 * dt); K.rig.position.y -= sink; tumble(); } else { K.rig.quaternion.identity(); drop(); trunk(cur); }   /* hips that hung low in a long stride go on from there into the roll */
      C.set(0, 0.3, 0).applyQuaternion(chestQ).add(chestP); C.x *= 0.5;
      ball(tR, cur.ra, cur.re, cur.rr * r).add(C); ball(tL, cur.la, cur.le, cur.lr * r).add(C); ball(dR, cur.rda, cur.rde, 1); ball(dL, cur.lda, cur.lde, 1);
      { const c = calm ? 0.4 : 1, S = sway, n = Math.ceil(dt / 0.012), h = dt / n; for (let i = 0; i < n; i++) { acc.set(-ax * 0.05 * c, -thud * 0.035 * c, -az * 0.06 * c).sub(S.p).multiplyScalar(170).addScaledVector(S.v, -14); S.v.addScaledVector(acc, h); S.p.addScaledVector(S.v, h); }   /* the hands are left behind a little, and drop as a foot comes down */
        const y = bodyS.yaw * 0.75 * lo * D; tR.sub(C).applyAxisAngle(UP, y).add(C).addScaledVector(S.p, lo); tL.sub(C).applyAxisAngle(UP, y).add(C).addScaledVector(S.p, lo); if (heftW !== w) { heftW = w; hR.on = hL.on = false; } if (!bow) hang(hR, dR, -1, w, dt, dy, lo); if (bow || w === 'axes') hang(hL, dL, 1, w, dt, dy, lo * (1 - 0.4 * cur.two)); }
      if (P.rod) K.rodG.position.y = -cur.slip; if (cur.stf > 0.002) walkingStaff(cur.stf, R, stride, vx, vz);
      const up = (at, dir, L, pad) => { if (tum) return; const lim = Math.min(0.9, (pad - at.y) / L); if (dir.y < lim) { const h = Math.hypot(dir.x, dir.z) || 1e-3, m = Math.sqrt(1 - lim * lim) / h; dir.set(dir.x * m, lim, dir.z * m); } }; if (P.weapon === 'sword') up(tR, dR, 1.0, 0.05); else if (P.weapon === 'axes') { up(tR, dR, 0.72, 0.2); up(tL, dL, 0.72, 0.2); } else if (P.rod) up(tL, dL, 1.1, 0.16);   /* nothing goes into the ground */
      if (tum) { off_(tR, 0.11); off_(tL, P.weapon === 'sword' ? 0.2 : 0.09); if (P.weapon === 'sword') flatOut(tR, dR, -0.14, 0.95, 0.17); else if (P.weapon === 'axes') { flatOut(tR, dR, -0.14, 0.7, 0.24); flatOut(tL, dL, -0.14, 0.7, 0.24); } else if (P.rod) flatOut(tL, dL, -0.75 - cur.slip, 0.98 - cur.slip, 0.12); else flatOut(tL, dL, -0.64, 0.64, 0.05); }
      if (bow && key.startsWith('emote')) { const lo = P.rod ? 0.95 : 0.66, m = (tL.y - 0.03) / lo; if (dL.y > m && m < 1) { const h = Math.hypot(dL.x, dL.z) || 1e-3, k = Math.sqrt(1 - m * m) / h; dL.set(dL.x * k, m, dL.z * k); } }
      if (cur.mo > 0.001) { v0.set(0, 0.035, 0.135).applyQuaternion(K.head.quaternion).add(K.head.position).applyQuaternion(chestQ).add(chestP); v0.add(v1.set((bow ? -1 : 1) * 0.035, -0.035, 0.125).applyQuaternion(chestQ)); (bow ? tR : tL).lerp(v0, cur.mo); }   /* the flask finds the mouth wherever the head is */
      chestI.copy(chestQ).invert(); headAt.set(0, 0.13, 0.02).applyQuaternion(K.head.quaternion).add(K.head.position).applyQuaternion(chestQ).add(chestP);
      if (P.weapon === 'sword') clearRod(tR, dR, -0.14, 0.9, 0.02, 1); else if (P.weapon === 'axes') { if (!P.away) clearRod(tR, dR, -0.14, 0.56, 0.03, 1); clearRod(tL, dL, -0.14, 0.56, 0.03, 1); } else if (P.rod) clearRod(tL, dL, -0.75 - cur.slip, 0.98 - cur.slip, 0.035, 1); else clearRod(tL, dL, -0.6, 0.6, 0.03, 1 - soft(cur.pull * 4));
      const pole = (o, s, at, lift, el) => { const up = soft((at.y - C.y + 0.05) / 0.35) * (at === (bow ? tR : tL) ? 1 - 0.8 * cur.mo : 1); o.set(s * mix(mix(0.45, 1, lift), 1, up), mix(-0.8, 0, Math.max(lift * 0.75, up * 0.8)), mix(-0.65, -0.1, up)); }; pole(pR, -1, tR, cur.rk); pole(pL, 1, tL, cur.lk); if (tum) { const k = clamp(cur.tk, 0, 1); pR.lerp(v0.set(-0.9, 0.1, 0.5), k); pL.lerp(v0.set(0.9, 0.1, 0.5), k); }   /* on the back the elbows come forward, off the ground */
      /* a blade's edge leads the way the blade is going; at rest it hangs towards the ground ahead */
      const lead = (edge, at, dir, last) => { tip.copy(at).addScaledVector(dir, 0.6); if (dt > 0) { v0.copy(tip).sub(last).divideScalar(dt); const m = v0.length(); last.copy(tip); v1.set(0, -0.75, 0.65); const hl = Math.max(0.05, Math.hypot(dir.x, dir.z)); v1.lerp(v2.set(dir.x / hl * dir.y, -hl, dir.z / hl * dir.y), lo); if (m > 0.01) v1.lerp(v0.divideScalar(m), soft((m - 1.5) / 4) * (1 - lo)); edge.lerp(v1, 1 - Math.exp(-(swing ? 60 : 12) * dt)); if (edge.lengthSq() < 0.01) edge.set(0, -0.7, 0.7); edge.normalize(); } else last.copy(tip); };
      lead(edgeR, tR, dR, lastR); K.L.k = K.R.k = 1 - Math.exp(-30 * dt); let W2;
      if (bow) { const e = Math.asin(clamp(dL.y, -1, 1)); flat.set(0, -Math.cos(e), Math.sin(e)).lerp(v1.set(0, 0, 1), 1 - lo); }   /* the bow's back faces ahead when it is upright, and the ground when it is carried flat */
      if (bow) { const c = cur.cant * D; W2 = v2.set(0, 0, 1); if (lo > 0.01) W2 = flat; else if (!P.rod) { /* the bow's back faces where the arrow goes */ e0.set(0, 0, 0); W2 = tip.set(-Math.sin(cur.by * 0 * D), 0, 1); dL.x += Math.sin(-c) * (1 - Math.min(1, Math.abs(90 - cur.lde) / 60)); dL.normalize(); } else W2 = tip.set(0, key.startsWith('emotetwirl') ? bump(emoT, 0.2, 1.4, 0.2) * 3 : 0, 1).normalize(); edgeL.copy(W2); } else lead(edgeL, tL, dL, lastL);
      if (bow || P.weapon === 'axes') armOut(K.L, 1, tL, pL, dL, edgeL, bow ? K.bow : K.axL, 1); else armOut(K.L, 1, tL, pL, dL.set(0, 0, 1), edgeL, null, 0.4);
      let hold = 0.5; if (!(P.rod && cur.two > 0.01)) hands = 1; if (bow && P.rod && cur.two > 0.01) {   // the right hand goes to the staff itself
        rawL.copy(tL);
        const grip = () => v0.copy(K.L.hand.position).applyQuaternion(K.L.e.quaternion).add(K.L.e.position).applyQuaternion(K.L.a.quaternion).add(K.L.a.position).applyQuaternion(chestQ).add(chestP).addScaledVector(dL, cur.at); grip();
        if (cur.two > 0.5) for (let n = 0; n < 4; n++) { const most = (K.R.e.position.length() + K.R.hand.position.length()) * 0.965; sh.copy(K.R.a.position).applyQuaternion(chestQ).add(chestP).sub(v0); const gap = sh.length() - most; let moved = false; if (gap > 0.003) { tL.addScaledVector(sh.normalize(), gap); moved = true; }   /* too far for the second hand: the whole staff comes nearer */
          else { at2.copy(v0); at3.copy(v0); pR2.copy(pR); armOut(K.R, -1, at2, pR2, dL, edgeR, null, 1); at2.sub(at3); if (at2.length() > 0.006) { tL.add(at2); moved = true; } }   /* the second arm would go through the chest: the whole staff is held further out */
          if (!moved) break; clearRod(tL, dL, -0.75, 0.98, 0.035, 1); armOut(K.L, 1, tL, pL, dL, edgeL, K.bow, 1); grip(); }
        { at3.copy(tL).sub(rawL); const l = at3.sub(offL).length(), m = first2 ? 9 : 5 * dt + 0.004; if (l > m) at3.multiplyScalar(m / l); offL.add(at3); first2 = false; tL.copy(rawL).add(offL); arm(K.L, 1, tL, pL, dL, edgeL, K.bow, 1); }   /* it is moved out of the way at the speed of a hand, never in one jump */
        grip();
        at3.copy(v0); { const deep = inside(at3, 0.03), z = z3.copy(at3).sub(chestP).applyQuaternion(chestI).z, to = soft((z + 0.03) / 0.09) * soft((0.07 - deep) / 0.05); hands += (to - hands) * (1 - Math.exp(-(to < hands ? 40 : 13) * dt)); }   /* while the staff whips across the body the second hand lets go, and takes hold again on the other side */
        const firm = cur.two * hands; tR.lerp(at3, firm); dR.lerp(dL, firm).normalize(); hold = 1; }
      else if (bow && !P.rod && cur.pull > 0.01) { v0.copy(K.L.hand.position).applyQuaternion(K.L.e.quaternion).add(K.L.e.position).applyQuaternion(K.L.a.quaternion).add(K.L.a.position).applyQuaternion(chestQ).add(chestP); v0.z -= 0.127 + 0.40 * cur.pull; v0.y += 0.005; tR.lerp(v0, soft(cur.pull * 9)); dR.set(0.5, 0.8, 0); }
      const rw = P.weapon === 'sword' ? K.sword : P.weapon === 'axes' ? K.axR : null; if (bow && !P.rod && cur.pull > 0.01) pR.lerp(v0.set(-1, 0.4, -0.2), soft(cur.pull * 6)); armOut(K.R, -1, tR, pR, dR, edgeR, rw, rw ? 1 : hold, bow && cur.pull > 0.1 ? 0 : P.rod && bow ? 1 - soft(cur.two * hands) : 1);
      lay(); settle(dt, false);
      { const g = P.rod && P.draw > 0 ? 0.35 + 0.65 * soft((P.draw - 0.05) / 0.62) : key === 'hurl' ? Math.max(0, 1 - shotT * 3.2) : 0; api.glow += (g - api.glow) * (1 - Math.exp(-(g > api.glow ? 18 : 12) * dt)); api.since = shotT; }
    },
    pull: () => key === 'draw' && !P.rod ? cur.pull : 0
  };
  /* standing and going. upright and easy when nothing is near, low and ready when something is */
  function free(t, w, sp, R, vx, vz, duty, dt) {
    const A = READY[w], B = EASY[w], b = calm ? 0 : Math.sin(P.t * 1.7), s2 = calm ? 0 : Math.sin(P.t * 0.6), f = fight; for (const n of NAMES) t[n] = mix(B[n] ?? BASE[n], A[n] ?? BASE[n], f); if (Math.abs((A.rda ?? 0) - (B.rda ?? 0)) > 180) t.rda = f > 0.5 ? A.rda : B.rda;
    t.py += b * 0.006 - 0.004; t.cx += b * 1.6; t.re += b * 1.2; t.le += b * 1.4; t.lde += b * 1.5; t.rde -= b * 1.5; t.px += s2 * mix(0.014, 0.022, f); t.bz += s2 * mix(1.2, 2, f); t.cy += s2 * 2.5; t.gy += s2 * 4;
    if (!calm) { const c = Math.sin(P.t * 1.15), d = Math.cos(P.t * 1.15); if (w === 'sword') { t.rda += f * c * 5; t.rde += f * d * 4; } else if (w === 'axes') { t.rde += f * c * 6; t.lde -= f * c * 6; t.re += f * c * 2; t.le -= f * c * 2; } else { t.lda += f * c * 3; t.lde += f * d * 3; } t.py -= f * 0.012 * (1 + Math.sin(P.t * 2.3)); }   /* on guard nothing is ever quite still: the point wanders, the weight moves from foot to foot */
    t.stf = w === 'rod' ? 1 - f : 0; t.slip = 0.27 * t.stf; fidget(t, w, f);
    if (go < 0.01 && goA < 0.01) return; const ph = phase * 2 * PI, co = Math.cos(ph), fw = vz, sd = vx, walk = 1 - R;
    /* co is 1 as the left foot lands ahead, -1 as the right one does */
    const mid = 2 * (ph - duty * PI), bob = Math.cos(mid), roll = Math.cos(ph - duty * PI), o = tmp2, side = Math.asin(clamp(sd, -1, 1)) / D * (fw < -0.3 ? -1 : 1), tw = TWIST[w]; Object.assign(o, t);
    /* on guard: when a foe is near, and whenever the feet go sideways or back */
    const g = Math.max(mix(f, alert, R), soft((0.75 - fw) / 0.6)), amp = mix(0.35, 1, Math.max(0, fw)) * (fw < -0.2 ? 0.6 : 1), s = Math.cos(ph - 0.35) * amp, up = Math.sin(ph - 0.35) * amp;   // the arms come a little after the legs: s is 1 with the right hand ahead
    const G = GAIT[heroes.who], fr = R * soft((fw - 0.1) / 0.6), rr = run2;
    o.px = roll * mix(0.03, 0.012, R); o.py = mix(-0.045 - 0.025 * g + bob * 0.014, mix(-0.075 - 0.03 * g - bob * 0.034, -0.088 - 0.02 * g - 0.012 * rr - bob * 0.05 * G.drop, fr), R); o.pz = 0.02 + mix(0.05, 0.035, fr) * R * fw; o.bx = mix(4, mix(mix(13, 16, g), 14 + 3 * g + 6 * rr, fr) * G.lean, R) * fw - 2.5 * bob * fr; o.bz = -mix(2, 9, R) * sd - roll * mix(3.2, 4.6, R); o.by = -co * mix(8, mix(12, 15, fr), R) * fw * Math.max(0.85, tw) + side * 0.82;
    o.cx = mix(3, mix(8, 7 + 4 * rr, fr), R) * Math.max(0, fw) - bob * 1.8 * R + g * R * 4 + fr * 3 * Math.cos(mid - 0.9); o.cy = Math.cos(ph - 0.2) * mix(14, mix(27, (36 + 4 * rr) * G.twist, fr), R) * fw * tw - side * 0.64; o.cz = -o.bz * 0.75 + roll * 1.6 + s * 2.4 * R; o.gx = -3 * R - g * R * 5 + 2 * rr; o.gy = 0;
    const ahead = R * soft((fw - 0.2) / 0.6); CARRY[w](cW, 0, s, up, bob); CARRY[w](cR, 1, s, up, bob, rr); const A2 = GUARD[w]; A2(cG, s, up, bob);
    for (const n of ARMS) { const v = mix(A[n] ?? BASE[n], cG[n] ?? A[n] ?? BASE[n], ahead); o[n] = mix(mix(cW[n] ?? BASE[n], cR[n] ?? BASE[n], R), v, g); }
    { const q = g * (1 - ahead), s1 = Math.cos(ph - 0.35), u1 = Math.sin(ph - 0.35); o.ra += q * 13 * s1; o.re += q * (6 * u1 - 5 * bob); o.la += q * 12 * s1; o.le += q * (-6 * u1 - 5 * bob); o.rde += q * (8 * u1 + 4 * bob); o.lde += q * (4 * bob - 8 * u1); o.rda += q * 13 * s1; o.lda += q * 11 * s1; o.rr += q * 0.035 * s1; o.lr -= q * 0.035 * s1; o.cy += q * 9 * s1; o.cx += q * 2.5 * bob; if (w === 'bow') { o.le += q * 10; o.la += q * 9; } }   /* stalking: the guard rides on the steps */
    if (w === 'rod') { o.stf = (1 - g) * soft(1 - R * 1.7); o.slip = 0.27 * o.stf + 0.115 * ahead * (1 - g); }
    for (const n of NAMES) if (!/f[xyz]$/.test(n)) t[n] = mix(t[n], o[n], goA);
  }
  const TWIST = { sword: 0.95, axes: 1.1, bow: 1, rod: 0.9 }, cW = {}, cR = {}, cG = {}, ARMS = ['ra', 're', 'rr', 'rda', 'rde', 'rk', 'la', 'le', 'lr', 'lda', 'lde', 'lk', 'two', 'at'];
  /* a hand put at a place: sideways, up and ahead of the point between the shoulders */
  const put = (o, n, x, y, z) => { const r = Math.hypot(x, y, z), l = n === 'L'; if (l) { o.la = Math.atan2(x, z) / D; o.le = Math.asin(y / r) / D; o.lr = r; } else { o.ra = Math.atan2(x, z) / D; o.re = Math.asin(y / r) / D; o.rr = r; } }, aim = (o, n, a, e, k) => { if (n === 'L') { o.lda = a; o.lde = e; o.lk = k; } else { o.rda = a; o.rde = e; o.rk = k; } };
  /* how each weapon is carried when nothing is near, at a walk (run 0) and at a run (run 1). s: 1 with the right hand ahead; up: a quarter step later; bob: 1 as the feet pass */
  const freeArm = (o, n, run, s, up, rr = 0) => { const m = n === 'L' ? 1 : -1; if (run) put(o, n, m * (0.235 - 0.075 * s), -0.33 + 0.12 * s + 0.03 * up + 0.02 * rr, 0.07 + (0.29 + 0.05 * rr) * s); else put(o, n, m * 0.31, -0.56 + 0.025 * s * s, 0.03 + 0.17 * s); aim(o, n, m * -20, run ? 30 : 10, run ? 0.02 : 0.05); };
  const CARRY = {
    /* a jog: the great blade trails low behind, its weight dragging at the arm, and the point rises and dips a beat after the hand. At full stretch it is hauled up over the shoulder */
    sword(o, run, s, up, bob, rr = 0) { if (run) { put(o, 'R', mix(-0.29 - 0.015 * s, -0.25 - 0.02 * s, rr), mix(-0.47 - 0.04 * s - 0.015 * bob, -0.13 - 0.05 * bob - 0.03 * s, rr), mix(-0.08 + 0.17 * s, 0.17 + 0.09 * s, rr)); aim(o, 'R', mix(-166 + 9 * s, -171 + 7 * s, rr), mix(-13 - 9 * up - 4 * bob, 38 + 7 * bob + 5 * up, rr), mix(0.02, 0.3, rr)); put(o, 'L', 0.25 + 0.04 * s, -0.35 - 0.1 * s + 0.02 * bob, 0.14 - (0.24 + 0.04 * rr) * s); aim(o, 'L', 0, 0, 0.02); } else { put(o, 'R', -0.34, -0.54, -0.01 + 0.13 * s); aim(o, 'R', -140 + 9 * s, -41 - 5 * s, 0.1); put(o, 'L', 0.31, -0.45, 0.17 - 0.1 * s); aim(o, 'L', 0, 0, 0); } },
    /* at a run the axes hang low, one at each side: the arms swing from the shoulder, and the heads trail down and behind the hand, a beat late */
    axes(o, run, s, up, bob, rr = 0) { for (let i = 0; i < 2; i++) { const n = i ? 'L' : 'R', m = i ? 1 : -1, q = i ? -s : s, u = i ? -up : up; if (run) { put(o, n, m * (0.3 - 0.02 * q), -0.47 + 0.03 * q * q + 0.01 * u, -0.05 + (0.22 + 0.04 * rr) * q); aim(o, n, m * (161 - 6 * q), -36 + 9 * q + 5 * u, 0.02); } else { put(o, n, m * 0.35, -0.55 + 0.02 * q * q, 0.03 + 0.16 * q); aim(o, n, m * 24, -26 + 15 * q + 5 * u, 0.1); } } },
    /* the bow is carried level beside the left hip and hardly moves; the other arm pumps */
    bow(o, run, s, up, bob, rr = 0) { if (run) { put(o, 'L', 0.29 + 0.01 * s, -0.42 - 0.05 * s - 0.012 * bob, 0.08 - 0.2 * s); aim(o, 'L', 4 - 4 * s, 24 - 9 * s - 6 * up - 3 * bob, 0.02); } else { put(o, 'L', 0.35, -0.54, 0.05 - 0.13 * s); aim(o, 'L', -5, 22 - 5 * s, 0.1); } freeArm(o, 'R', run, s, up, rr); },
    /* the staff is gripped at its middle and goes with the arm like a spear at the trail; at a walk it is a walking staff, see walkingStaff */
    rod(o, run, s, up, bob, rr = 0) { o.two = 0; o.at = -0.42; if (run) { put(o, 'L', 0.29 + 0.01 * s, -0.41 - 0.05 * s - 0.012 * bob, 0.08 - 0.2 * s); aim(o, 'L', 4 - 4 * s, 27 - 8 * s - 6 * up, 0.02); freeArm(o, 'R', 1, s, up, rr); } else { put(o, 'L', 0.32, -0.4, 0.26 - 0.08 * s); aim(o, 'L', 0, 80, 0.1); freeArm(o, 'R', 0, s, up); } }
  };
  /* and running with a foe near: held where it can strike, but the arms still work and the weapon still weighs */
  const GUARD = {
    sword(o, s, up, bob) { put(o, 'R', -0.36 + 0.03 * s, -0.34 + 0.05 * s + 0.03 * bob, 0.05 + 0.2 * s); aim(o, 'R', -50 + 22 * s, 14 + 14 * s - 6 * up, 0.35); put(o, 'L', 0.31 + 0.03 * s, -0.31 - 0.06 * s, 0.2 - 0.15 * s); aim(o, 'L', 0, 0, 0.15); },
    axes(o, s, up) { for (let i = 0; i < 2; i++) { const n = i ? 'L' : 'R', m = i ? 1 : -1, q = i ? -s : s, u = i ? -up : up; put(o, n, m * (0.33 - 0.02 * q), -0.42 + 0.03 * q * q, -0.03 + 0.19 * q); aim(o, n, m * (155 - 7 * q), -31 + 8 * q + 5 * u, 0.08); } },
    bow(o, s, up, bob) { put(o, 'L', 0.26, -0.32 + 0.03 * bob - 0.02 * s, 0.3 - 0.09 * s); aim(o, 'L', -30 + 5 * s, 48 + 6 * up, 0.25); put(o, 'R', -0.17 - 0.06 * s, -0.31 + 0.03 * s, 0.17 + 0.15 * s); aim(o, 'R', 40, 10, 0.4); },
    rod(o, s, up, bob) { put(o, 'L', 0.17 + 0.02 * s, -0.27 + 0.03 * bob, 0.38 + 0.04 * s); aim(o, 'L', 52 + 9 * s, 32 + 7 * up, 0.2); o.two = 1; o.at = -0.42; put(o, 'R', -0.15, -0.4, 0.2); aim(o, 'R', 0, 0, 0.2); }
  };
  /* now and then, at ease: a look about, or something small with the weapon in hand */
  function fidget(t, w, f) {
    tipLift = 0; const c = P.still - 5, u = c > 0 && !calm && f < 0.1 ? c % 7 : -1, n = Math.floor(c / 7) % 3; if (u < 0) return;
    if (n !== 1) { const m = n ? -1 : 1, l = bump(u, 0.3, 2.0, 0.5), r = bump(u, 2.0, 3.8, 0.5); t.gy += m * (l * 44 - r * 40); t.cy += m * (l * 12 - r * 10); if (w === 'sword' && n) { const a = bump(u, 0.3, 3.8, 0.6); t.la = mix(t.la, 20 + (l - r) * 22, a); t.le = mix(t.le, 8, a); t.lr = mix(t.lr, 0.58, a); t.gx -= 4 * a; } return; }
    const a = bump(u, 0.3, 3.4, 0.6);
    if (w === 'sword') { const y = bump(u, 0.9, 2.7, 0.5); t.ra = mix(t.ra, -50, a); t.re = mix(t.re, -34, a); t.rr = mix(t.rr, 0.52, a); t.rda = mix(t.rda, -18 + 26 * Math.sin((u - 0.9) * 3.4) * y, a); t.rde = mix(t.rde, 40, a); t.rk = mix(t.rk, 0.2, a); t.gx += 6 * a; t.gy -= 24 * a; t.cx += 3 * a; }   /* the blade is raised and turned to the light */
    else if (w === 'axes') { const y = bump(u, 0.5, 0.95, 0.2) + bump(u, 1.05, 1.5, 0.2), z = bump(u, 1.9, 3.2, 0.5); t.rde += 62 * y; t.re += 8 * y; t.rr -= 0.05 * y; t.rk += 0.3 * y; t.gy -= 16 * a; t.gx += 8 * a; t.cz += 5 * z * Math.sin((u - 1.9) * 5); t.ra -= 8 * z; t.la += 8 * z; t.cx -= 5 * z; }   /* one axe is weighed in the hand, then the shoulders are rolled */
    else if (w === 'bow') { t.la = mix(t.la, 16, a); t.le = mix(t.le, -30, a); t.lr = mix(t.lr, 0.5, a); t.lda = mix(t.lda, -40, a); t.lde = mix(t.lde, 58, a); const y = bump(u, 1.0, 2.6, 0.35); t.ra = mix(t.ra, -8 - 10 * Math.sin((u - 1) * 5) * y, a); t.re = mix(t.re, -28, a); t.rr = mix(t.rr, 0.38, a); t.gx += 14 * a; t.cx += 4 * a; }   /* a thumb along the string */
    else { tipLift = 0.11 * (bump(u, 0.7, 1.05, 0.16) + bump(u, 1.25, 1.6, 0.16)); t.gy += 16 * a; t.gx -= 6 * a; t.cx += 3 * a * Math.sin(u * 3); }   /* the staff is knocked twice on the ground */
  }
  /* the walking staff: its foot is set down as the right foot lands and stays there while the body goes by, then it is lifted and swung ahead */
  function walkingStaff(k, R, stride, vx, vz) {
    const len = 0.75 + cur.slip, sc = hero.scale.x, p = (phase + 0.5) % 1, dn = 0.56, run = stride / sc, A = dn * run / 2, G = goA; let al, up = 0; if (p < dn) al = A - p * run; else { const u = (p - dn) / (1 - dn), u2 = u * u, u3 = u2 * u, m = -run * (1 - dn); al = -A * (2 * u3 - 3 * u2 + 1) + m * (u3 - 2 * u2 + u) + A * (3 * u2 - 2 * u3) + m * (u3 - u2); up = 0.13 * Math.sin(PI * u); }
    foot.set(mix(0.42, 0.41 + vx * al, G), up * G + 0.2 * G * (1 - G) + tipLift + 0.012, mix(0.24, 0.12 + vz * al, G)); v0.copy(tL); v0.z += (foot.z - 0.2) * 0.25 * G; const dx = v0.x - foot.x, dz = v0.z - foot.z; v0.y = foot.y + Math.sqrt(Math.max(0.2, len * len - dx * dx - dz * dz)); v1.copy(v0).sub(foot).normalize(); v0.copy(foot).addScaledVector(v1, len); tL.lerp(v0, k); dL.lerp(v1, k).normalize();
  }
  /* a move of the arms and chest, over legs that may still be walking */
  function upper(t, m, sp) { const k = go * soft((sp - 0.3) / 1.2); for (const n of NAMES) { const legs = /^(px|py|pz)$/.test(n); if (/f[xyz]$/.test(n)) { t[n] = m[n]; continue; } t[n] = legs ? mix(m[n], t[n] + (m[n]) * 0.4, k) : n === 'by' ? mix(m.by, m.by * 0.6, k) : n === 'cy' ? mix(m.cy, m.cy + m.by * 0.4, k) : m[n]; } }
  /* an emote: the whole body, from its own table; sitting goes on for as long as it likes, breathing and looking about */
  function emoting(t, w) {
    read(TEMOTE[P.emote + w], emoT, t); if (calm) return; const b = Math.sin(P.t * 1.7); t.cx += b * 1.4; if (P.emote !== 'sit') return;
    const k = soft((emoT - 1.6) / 1.2), u = (emoT - 1.6) % 12, n = Math.floor((emoT - 1.6) / 12) % 2 ? -1 : 1, l = bump(u, 0.8, 4.2, 0.9), r = bump(u, 4.4, 7.6, 1.1), sky = bump(u, 8.4, 11.2, 0.9); if (k <= 0) return;
    t.cx += k * (b * 1.6 - sky * 8); t.gy += k * n * (l * 46 - r * 42); t.cy += k * n * (l * 9 - r * 8); t.gx += k * (l * 3 + r * 6 - sky * 24); t.cz += k * Math.sin(P.t * 0.5) * 1.6; t.re += k * (b * 1.2 + sky * 5); t.le += k * b * 1.4; t.rda += k * r * 12; t.rde += k * Math.sin(P.t * 0.9) * 3;
  }
  /* drinking: the hand, chest and head go over to the flask and back; the legs and the other arm carry on */
  function sipping(t, bow, dt) {
    const on = P.sip > 0; if (on) sipU = 0.95 - P.sip; sipW = on ? soft(sipU / 0.12) * soft((0.95 - sipU) / 0.16) : sipW * Math.exp(-16 * dt); if (sipW < 0.004) return;
    read(bow ? TSIPR : TSIP, sipU, tmp); for (const n of bow ? ['ra', 're', 'rr', 'rk'] : ['la', 'le', 'lr', 'lk']) t[n] = mix(t[n], tmp[n], sipW); if (bow) t.two *= 1 - sipW; t.mo = tmp.mo * sipW; t.cx += tmp.cx * sipW; t.gx = mix(t.gx, tmp.gx, sipW); t.gy *= 1 - sipW; t.cy *= 1 - sipW * 0.4;
  }
  function toss(t, sp) {   // the left axe comes up as a guard while the right arm throws, waits open-handed and catches
    const w = 1 - P.throw / 0.2, whip = P.throw > 0 ? soft((w - 0.4) / 0.4) : 1, a = soft(w / 0.45), g = soft(P.grab / 0.2), h = soft(P.block / 0.3); Object.assign(tmp, A0, { la: 14 - h * 8, le: -8 - h * 6, lr: 0.5 - h * 0.08, lda: -62, lde: 48 + h * 20, lk: 0.7, by: 0, cy: 0, bx: 8, cx: 6, py: -0.12, lfx: 0.17, lfz: 0.32, lfy: 4, rfx: -0.18, rfz: -0.24, rfy: -44 });
    const back = { by: -30 * a, cy: -40 * a, cx: 6 - 12 * a, ra: mix(-46, -60, a), re: mix(-42, 44, a), rr: 0.5, rda: -10, rde: mix(48, 142, a), rk: 0.8, pz: -0.05 * a }, thrown = { by: 12, cy: 16, cx: 9, pz: 0.09, ra: -16, re: mix(-2, -20, g), rr: mix(0.68, 0.5, g), rda: 0, rde: mix(30, 70, g), rk: 0.3 };
    waitT = P.throw > 0 ? 0 : waitT + dtNow; { const e = soft((waitT - 0.08) / 0.3) * (1 - g), b = Math.sin(P.t * 5) * e; thrown.by -= 8 * e; thrown.cy -= 12 * e; thrown.cx -= 3 * e; thrown.pz -= 0.05 * e; thrown.ra -= 14 * e; thrown.re -= (16 - b * 2) * e; thrown.rr -= 0.13 * e; thrown.rde += 26 * e; }   /* the arm drops back from the throw and waits, open-handed */
    for (const n in back) tmp[n] = mix(back[n], thrown[n], whip); upper(t, tmp, sp);
  }
  /* ---------- feet ---------- */
  const toHero = (f, x, z) => { const a = P.face + cur.turn * D, s = Math.sin(a), c = Math.cos(a), k = hero.scale.x, dx = (x - P.x) / k, dz = (z - P.z) / k; f.hx = dx * c - dz * s; f.hz = dx * s + dz * c; };
  function feet(dt, sp, R, stride, duty, vx, vz) {
    const a = P.face + cur.turn * D, s = Math.sin(a), c = Math.cos(a), k = hero.scale.x, spin = cur.heel > 0.02 || Math.abs(wrap(cur.turn)) > 1 && !melt, walking = go > 0.5 && !key.startsWith('cut') && !key.startsWith('dash'), AY = heroes.ankle[1], rises = q => { q = Math.min(1.5, q); return AY * (Math.cos(q) - 1) + (q > 0 ? 0.13 : 0.05) * Math.abs(Math.sin(q)); }, goes = q => q > 0 ? 0.13 * (1 - Math.cos(q)) + AY * Math.sin(q) : AY * Math.sin(q) - 0.05 * (1 - Math.cos(q));   /* how much higher and further on the ankle is when the foot is up on its toes, or back on its heel */
    F.forEach((f, i) => {
      const L = i ? 'r' : 'l', ix = cur[L + 'fx'], iz = cur[L + 'fz'], iy = cur[L + 'fy'] * D; let x, y, z, yaw, pitch, m; const fr = R * soft((vz - 0.1) / 0.6), G = GAIT[heroes.who];
      if (key.startsWith('emote')) { m = 4; const h = (cur[L + 'fa'] - cur.turn) * D, ch = Math.cos(h), sh_ = Math.sin(h); x = ix * ch + iz * sh_; z = -ix * sh_ + iz * ch; yaw = iy + h; pitch = cur[L + 'fp']; y = AY + cur[L + 'fh'] + Math.max(0, Math.sin(pitch)) * 0.13 * (cur[L + 'fh'] < 0.1 ? 1 : 0.4); } else
      if (key.startsWith('dash')) { m = 3; x = ix; z = iz; yaw = iy; pitch = cur[L + 'fp']; y = AY + cur[L + 'fh'] + Math.max(0, Math.sin(pitch)) * 0.13 * (cur[L + 'fh'] < 0.1 ? 1 : 0.3); } else
      if (spin) { m = 2; x = ix; z = iz; yaw = iy; pitch = cur.heel * (i ? 0.7 : 0.35); y = AY + Math.max(0, cur.py) * 1.0 + cur.heel * (i ? 0.07 : 0.03) + (cur.py > 0 ? 0.05 : 0); }
      else if (walking) { m = 1; const p = (phase + i * 0.5) % 1, ha = duty * stride / 2 / k, wd = mix(0.1, 0.055, R) * G.wide + Math.abs(vx) * 0.05; let along, up = 0; pitch = 0;
        if (p < duty !== f.dn) { f.dn = p < duty; if (f.dn) { thud = mix(0.45, 1, R); if (api.onStep) api.onStep(thud); } } if (p < duty) { const u = p / duty; along = ha * (1 - 2 * u); pitch = u < 0.14 ? -mix(0.3, 0.12, R) * (1 - u / 0.14) : u > 0.62 ? mix(0.55, 0.75, R) * ((u - 0.62) / 0.38) ** 1.6 : 0; }
        else { const u = (p - duty) / (1 - duty); along = -ha + 2 * ha * (u * u * (3 - 2 * u)) * 1 + 0.06 * Math.sin(u * PI) * (u < 0.5 ? -1 : 1) * 0; up = mix(0.075, 0.2, R) * Math.sin(PI * u ** 0.8) + 0.16 * R * Math.max(0.25, vz) * Math.sin(PI * Math.min(1, u * 1.5)) ** 2; pitch = mix(mix(0.55, 0.75, R), -mix(0.3, 0.12, R), soft(u * 1.1)) + mix(0.25, 0.75, R) * Math.sin(PI * Math.min(1, u * 1.35)) ** 2; }
        if (fr > 0.001) {   /* a true run: longer behind than ahead, and both feet off the ground between one step and the next */
          const len = 2 * ha, a0 = len * 0.41, a1 = a0 - len, pw_ = pitch; let al, uy = 0, pt; if (p < duty) { const u = p / duty; al = a0 - len * u; pt = u < 0.16 ? -0.1 * (1 - u / 0.16) : u > 0.5 ? 0.8 * ((u - 0.5) / 0.5) ** 1.7 : 0; } else { airborne((p - duty) / (1 - duty), 2 * (1 - duty) / duty, airO); al = (a0 + a1) / 2 + airO[1] * len / 2; uy = airO[2] * (0.92 + 0.16 * run2); pt = airO[3]; }
          along = mix(along, al, fr); up = mix(up, uy, fr); pitch = mix(pw_, pt, fr); }
        pitch *= vz >= -0.2 ? Math.max(0.35, Math.abs(vz)) : -0.3; if (pitch < 0 && p > duty) pitch *= 0.8; const back = rises(pitch); x = f.s * wd + vx * along; z = vz * along + mix(0.0, -0.03, R); y = AY + up + (p < duty ? back : back * mix(1, 0.5, soft((p - duty) / 0.12))); yaw = f.s * 0.12 + Math.asin(clamp(vx, -1, 1)) * 0.62 * (vz < -0.3 ? -1 : 1);
        /* a foot that is down stays exactly where it was put, however the body turns or changes its pace; one that lifts flies from there to its next place */
        if (p < duty) { if (!f.hold && f.wx !== undefined) { f.hold = true; f.px = f.wx - (f.m === 1 ? f.rx || 0 : 0); f.pz = f.wz - (f.m === 1 ? f.rz || 0 : 0); f.pw = f.ww; } if (f.hold) { const nx = x, nz = z; toHero(f, f.px, f.pz); let ex = f.hx - nx, ez = f.hz - nz; const e = Math.hypot(ex, ez), lim = 0.26; if (e > lim) { ex *= lim / e; ez *= lim / e; f.px = P.x + ((nx + ex) * c + (nz + ez) * s) * k; f.pz = P.z + (-(nx + ex) * s + (nz + ez) * c) * k; } x = nx + ex; z = nz + ez; const w0 = f.pw - a - yaw, dw = clamp(Math.atan2(Math.sin(w0), Math.cos(w0)), -0.7, 0.7); f.sx = ex; f.sz = ez; f.sw = dw; yaw += dw; f.pw = yaw + a; } }
        else { if (f.m !== 1) f.sx = f.sz = f.sw = 0; f.hold = false; const l = 1 - soft((p - duty) / (1 - duty) * 1.15); x += (f.sx || 0) * l; z += (f.sz || 0) * l; yaw += (f.sw || 0) * l; }
        /* a foot rolls over the ground from heel to toe: the spot it stands on stays put and the ankle goes round it */
        { let q; if (p < duty) f.se = q = goes(pitch); else { const u = (p - duty) / (1 - duty); q = (f.se || 0) * (1 - soft(u / 0.45)) + goes(f.sl || 0) * soft((u - 0.6) / 0.4); } if (p < 0.03 * duty) f.sl = pitch; const sx = Math.sin(yaw) * q, sz = Math.cos(yaw) * q; x += sx; z += sz; f.rx = (sx * c + sz * s) * k; f.rz = (-sx * s + sz * c) * k; } }
      else { m = 0; f.hold = false; const wx = P.x + (ix * c + iz * s) * k, wz = P.z + (-ix * s + iz * c) * k, o = F[1 - i], blow = key.startsWith('cut') || key === 'hurl' || key === 'draw';
        if (f.m !== 0) { const X0 = f.hx, Z0 = f.hz; f.x = f.gone ? wx : P.x + (X0 * c + Z0 * s) * k; f.z = f.gone ? wz : P.z + (-X0 * s + Z0 * c) * k; f.yaw = f.gone ? a + iy : a + (f.hyaw || 0); f.on = 1; f.gone = false; }
        const d = Math.hypot(wx - f.x, wz - f.z), da = Math.abs(Math.atan2(Math.sin(a + iy - f.yaw), Math.cos(a + iy - f.yaw)));
        if (f.on >= 1 && (d > 0.55 || (d > (blow ? 0.1 : 0.07) || da > 0.45) && (o.on >= 1 || o.on > 0.6 || o.m !== 0))) { f.on = 0; f.x0 = f.x; f.z0 = f.z; f.yaw0 = f.yaw; f.T = blow ? 0.11 : plant > 0.7 ? 0.13 : 0.2; f.h = clamp(d * 0.3, 0.03, 0.09); }
        if (f.on < 1) { f.on = Math.min(1, f.on + dt / f.T); const u = soft(f.on), g = plant > 0 ? 0.11 : 0.05; f.x = mix(f.x0, wx + P.vx * g * (1 - f.on), u); f.z = mix(f.z0, wz + P.vz * g * (1 - f.on), u); f.yaw = f.yaw0 + Math.atan2(Math.sin(a + iy - f.yaw0), Math.cos(a + iy - f.yaw0)) * u; }
        toHero(f, f.x, f.z); x = f.hx; z = f.hz; const air = f.on < 1 ? Math.sin(PI * f.on) : 0; y = AY + air * (f.h || 0.05); yaw = f.yaw - a; pitch = air * 0.25; /* a foot far behind comes up on its toes */ const far = Math.hypot(x - cur.px, z - cur.pz - 0.0), hh = 0.857 + cur.py, stretch = clamp((-(z - cur.pz) - 0.2) * 2.6, 0, 0.75); if (f.on >= 1) { pitch = stretch; y += Math.sin(stretch) * 0.13; z += (1 - Math.cos(stretch)) * 0.1; } }
      if (f.m !== undefined && f.m !== m) { f.ox = f.hx0 - x; f.oy = f.hy0 - y; f.oz = f.hz0 - z; f.op = f.p0 - pitch; f.ow = Math.atan2(Math.sin(f.w0 - yaw), Math.cos(f.w0 - yaw)); f.bt = 0; } f.m = m; f.bt = (f.bt ?? 1) + dt / 0.15; const l = f.bt < 1 ? 1 - soft(f.bt) : 0;
      f.hx = x + f.ox * l; f.hy = Math.max(AY * 0.98, y + f.oy * l); f.hz = z + f.oz * l; f.hpitch = pitch + f.op * l; f.hyaw = yaw + f.ow * l; f.hx0 = f.hx; f.hy0 = f.hy; f.hz0 = f.hz; f.p0 = f.hpitch; f.w0 = f.hyaw; f.wx = P.x + (f.hx * c + f.hz * s) * k; f.wz = P.z + (-f.hx * s + f.hz * c) * k; f.ww = a + f.hyaw; if (m !== 1) f.hold = false;
    });
  }
  /* ---------- head over heels. Everything is still worked out as if the hero sat upright, and then he is turned as a whole about the middle of the ball he has made of himself.
     What stands on the ground (a foot not yet tucked up) is turned the other way first, so that it stays where it is; and whatever part of him comes lowest is what he lies on ---------- */
  const Q = new T.Quaternion(), Qi = new T.Quaternion(), piv = new T.Vector3(), low3 = new T.Vector3(), dn = new T.Vector3(); let tum = false, lift = 0, brace = 0;
  const under = (v, r) => v3.copy(v).sub(piv).applyQuaternion(Q).y + piv.y - r;   /* how high the underside of a ball at v lies, before the lift */
  function lowest() {   // the lowest point of back, shoulders, head, seat, knees and boots
    const pad = heroes.coat ? 0.05 : 0.015; let m = 9; dn.set(0, -1, 0).applyQuaternion(Qi); v5.copy(dn).applyQuaternion(v4q.copy(chestQ).invert());
    for (let y = -0.27; y < 0.36; y += 0.09) { const b = heroes.trunk(y); if (!b[3]) continue; const w = b[0] + pad, d = b[1] + pad, e = Math.hypot(w * v5.x, d * v5.z) || 1e-3; low3.set(w * w * v5.x / e, y, b[2] + d * d * v5.z / e); if (y > -0.05) low3.applyQuaternion(chestQ).add(chestP); else { const c = v2.copy(dn).applyQuaternion(v4q.copy(K.body.quaternion).invert()), g = Math.hypot(w * c.x, d * c.z) || 1e-3; low3.set(w * w * c.x / g, y, b[2] + d * d * c.z / g).add(K.chest.position).applyQuaternion(K.body.quaternion).add(K.body.position).add(K.rig.position); } m = Math.min(m, under(low3, 0)); }
    low3.set(0, 0.13, 0.02).applyQuaternion(K.head.quaternion).add(K.head.position).applyQuaternion(chestQ).add(chestP); m = Math.min(m, under(low3, 0.115));
    for (const A of [K.L, K.R]) { low3.copy(A.a.position).applyQuaternion(chestQ).add(chestP); m = Math.min(m, under(low3, 0.07 + pad)); }
    [K.l, K.r].forEach((L, i) => { q0.copy(L.a.quaternion); low3.copy(L.e.position).applyQuaternion(q0).add(L.a.position).add(K.rig.position); m = Math.min(m, under(low3, 0.065)); q0.multiply(L.e.quaternion); v2.copy(L.f.position).applyQuaternion(q0).add(low3); q0.multiply(L.f.quaternion); for (const z of [0.2, -0.08]) { low3.set(0, -heroes.ankle[1], z).applyQuaternion(q0).add(v2); m = Math.min(m, under(low3, 0) + (1 - cur.tk) * 0.06); } });
    return m;
  }
  const v4q = new T.Quaternion(), qf = new T.Quaternion();
  function tumble() {
    trunk(cur); q0.setFromAxisAngle(X, cur.ro * D); Q.setFromAxisAngle(nrm.set(0, 0, 1), cur.bk * D).multiply(q0); Qi.copy(Q).invert(); const H = K.body.position, p = K.rig.position, tk = clamp(cur.tk, 0, 1); piv.set(p.x, p.y + H.y + 0.05, p.z + H.z + 0.17);
    lift = 0; const legs = () => F.forEach((f, i) => { v0.set(p.x + f.s * 0.1, p.y + H.y - 0.36, p.z + (i ? 0.1 : 0.05));   /* where a tucked foot is */
      v1.set(f.hx, f.hy - lift, f.hz).sub(piv).applyQuaternion(Qi).add(piv).lerp(v0, tk); f.vx = v1.x; f.vy = v1.y; f.vz = v1.z; leg(i ? K.r : K.l, f, tk); });
    legs(); let l = lowest(); lift = l < 0 ? -l : -l * soft(tk * 1.3); legs(); l = lowest() + lift; if (l < 0) { lift -= l; legs(); }
    K.rig.quaternion.copy(Q); /* the rig itself goes round the middle of the ball at the very end, see lay */
  }
  const lay = () => { if (!tum) return; const p = K.rig.position; v0.copy(p).sub(piv).applyQuaternion(Q).add(piv); p.copy(v0); p.y += lift; };
  const highOf = v => v3.copy(v).sub(piv).applyQuaternion(Q).y + piv.y + lift;
  const off_ = (v, pad) => { const h = highOf(v); if (h < pad) v.addScaledVector(v4.set(0, 1, 0).applyQuaternion(Qi), pad - h); };   /* a hand is never under the ground */
  const flatOut = (at, dir, lo, hi, pad) => { const h = highOf(at); v4.copy(dir).applyQuaternion(Q); const a = (pad - h) / hi, b = lo < -0.3 ? (pad - h) / lo : 9, y = clamp(v4.y, Math.min(0.9, a), Math.max(-0.9, b)); if (y === v4.y) return; const m = Math.sqrt(1 - y * y) / (Math.hypot(v4.x, v4.z) || 1e-3); dir.set(v4.x * m, y, v4.z * m).applyQuaternion(Qi); };   /* nor is a blade */
  function drop() {   // the hips come down as far as the legs need, never further than a leg can fold
    let low = K.rig.position.y; for (const [i, L] of [K.l, K.r].entries()) { const f = F[i], M = (L.e.position.length() + L.f.position.length()) * 0.985, dx = f.hx - L.a.position.x - K.rig.position.x, dz = f.hz - L.a.position.z - K.rig.position.z, h = Math.sqrt(Math.max(0.05, M * M - dx * dx - dz * dz)); low = Math.min(low, f.hy + h - L.a.position.y); }
    { const y = K.rig.position.y, d = Math.min(y - low, 0.16); sink += (d - sink) * (1 - Math.exp(-(d > sink ? 34 : 11) * dtNow)); K.rig.position.y = y - sink; } leg(K.l, F[0]); leg(K.r, F[1]);
  }
  /* between the old joint-by-joint moves (only falling is left) and these, the joints themselves are blended */
  function settle(dt, old) {
    if (old !== wasOld) { oldW = 1; JOINTS.forEach((o, i) => keep[i].copy(o.userData.last || o.quaternion)); rigK.copy(rig); wasOld = old; if (old) { for (const f of F) { f.m = undefined; f.gone = true; } } }
    if (oldW > 0) { oldW = Math.max(0, oldW - dt / (old ? (cur.sit > 0.3 ? 0.4 : 0.1) : 0.2)); const w = oldW * oldW * (3 - 2 * oldW); JOINTS.forEach((o, i) => o.quaternion.slerp(keep[i], w)); K.rig.position.lerp(rigK, w); }
    JOINTS.forEach(o => (o.userData.last || (o.userData.last = new T.Quaternion())).copy(o.quaternion)); rig.copy(K.rig.position);
  }
  return api;
}
