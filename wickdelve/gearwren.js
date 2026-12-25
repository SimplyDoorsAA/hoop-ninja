/* Wren's five great sets: light, heavy, rare and two epics. Each has its own colours (pal, laid out as TIERS in gearkit.js) and its four pieces.
   Order of layers on the arm, from the skin out: the coat's sleeve (2), the coat's own guard (3 to 6), any glove's cuff (7 and more). So a glove always hides the guard and nothing pokes through. */
import { two, sleeve, fingers } from './gearlook.js';
import { S, n3, fbm, G, mix, step, path, clamp } from './gearkit.js';
const PI = Math.PI, TAU = PI * 2, abs = Math.abs, sin = Math.sin, cos = Math.cos, seq = (n, f) => Array.from({ length: n }, (_, i) => f(i, n > 1 ? i / (n - 1) : 0));

/* ==================== small tools ==================== */
/* a place on a surface, in picture units from a middle point: x along, y down, d out, turned by r */
const onTrunk = (D, t, y, o, r = 0) => (x, h, d = 0) => D.round(t + (x * cos(r) - h * sin(r)) / 128, y + x * sin(r) + h * cos(r), o + d);
const onLimb = (D, f, v, t, o, len, R, r = 0) => (x, h, d = 0) => f(v + (x * sin(r) + h * cos(r)) / len, t + (x * cos(r) - h * sin(r)) / R, (o + d) * D.U);
const onHead = (D, t, e, o) => (x, h, d = 0) => D.head(e - h / 92, t + x / (88 * cos(clamp(e, -1.1, 1.1))), (o + d) * D.U);
const area = (P, w, h) => (u, v) => P((u - .5) * w, (v - .5) * h);
const rivets = (F, P, L, r = .005, o = {}, mat = S.trim) => F.studs(mat, area(P, 400, 400), L.map(([x, y]) => [.5 + x / 400, .5 + y / 400]), r, o);
/* a square buckle with its tongue */
function buckle(F, P, w, h, o = {}) { const r = o.r || .0032, c = [[-1, -.55], [-1, .55], [-.86, 1], [.86, 1], [1, .55], [1, -.55], [.86, -1], [-.86, -1], [-1, -.55]]; F.tube(o.mat ?? S.glow, seq(17, (i, q) => { const a = path(c, q); return [...P(a[0] * w / 2, a[1] * h / 2, 3), r, r]; }), 5, 26, o); F.tube(o.mat ?? S.glow, [[...P(-w * .5, 0, 4), r * .8], [...P(0, 0, 6), r * .8], [...P(w * .55, 0, 4), r * .7]], 5, 4, o); }
/* a flat piece in the outline given by edge(v) = [left, right] over the height h */
const slab = (F, mat, P, edge, h, nu, nv, o = {}) => F.sheet(mat, (u, v) => { const [a, b, y] = edge(v, u); return P(mix(a, b, u), y ?? mix(-h / 2, h / 2, v), o.bulge ? o.bulge * (1 - (u * 2 - 1) ** 2) : 0); }, nu, nv, o);
/* the flame: five tongues, each [line of places, half width]; x to the right, y up, one unit high */
const TONGUES = [[[[0, -.5], [.03, -.2], [-.06, .1], [.02, .56]], .13], [[[-.1, -.5], [-.3, -.26], [-.24, .02], [-.36, .32]], .1], [[[.1, -.5], [.3, -.26], [.24, .02], [.38, .26]], .1], [[[-.2, -.4], [-.46, -.26], [-.5, -.06], [-.47, .06]], .065], [[[.2, -.4], [.46, -.28], [.5, -.1], [.48, 0]], .065]];
const tongue = ([L, w], v, a) => { const p = path(L, v), q = path(L, Math.min(1, v + .02)), r = path(L, Math.max(0, v - .02)), dx = q[0] - r[0], dy = q[1] - r[1], l = Math.hypot(dx, dy) || 1, k = w * (.35 + .65 * Math.min(1, v * 4)) * (1 - v) ** .75 * (1 + .25 * sin(v * 7)); return [p[0] - dy / l * k * a, p[1] + dx / l * k * a]; };
const flame = (F, mat, P, s, o = {}) => { for (const T of o.few ? TONGUES.slice(0, 3) : TONGUES) F.sheet(mat, (u, v) => { const a = u * 2 - 1, [x, y] = tongue(T, v, a); return P(x * s, -y * s, (o.up || 3) + (o.fat || 3) * (1 - a * a) * (1 - v * .6)); }, 4, 9, { plain: true, ...o }); };
/* the same, only its outline, beaten out from behind */
const embossed = (F, mat, P, s, o = {}) => { for (const T of TONGUES) F.tube(mat, seq(19, (i, q) => { const v = q < .5 ? q * 2 : 2 - q * 2, [x, y] = tongue(T, Math.min(.97, v), q < .5 ? -1 : 1); return [...P(x * s, -y * s, 1), .0042, .0036]; }), 5, 20, o); };
/* a jagged line of light: places in picture units on a surface */
const bolt = (F, P, L, r = .0035, o = {}) => F.tube(S.glow, L.map(([x, y], i) => [...P(x, y, 1.5), r * (i && i < L.length - 1 ? 1 : .25), r * .8 * (i && i < L.length - 1 ? 1 : .25)]), 5, (L.length - 1) * 4, { ...o, tiny: true });
/* a cut stone in a claw */
function gem(F, P, r, o = {}) { F.studs(S.glow, area(P, 100, 100), [[.5, .5]], r, { nu: 10, up: .8, lift: .002, ...o }); F.tube(S.trim, seq(13, (i, q) => { const a = q * TAU, k = r / .00138 * 1.18; return [...P(cos(a) * k, sin(a) * k, 2), r * .28, r * .34]; }), 6, 18, o); }

/* ---------- the whole arm as one tube: v 0 the shoulder, 1 the elbow, 2 the wrist; it bends with the elbow ---------- */
const armAt = (D, v, t, o) => { const O = o * D.U; if (v < .9) return sleeve(D, v, t, O); if (v > 1.1) return D.fore(v - 1, t, O); const a = D.arm(Math.min(1, v), t, O), b = D.fore(Math.max(0, v - 1), t, O), f = step(.9, 1.1, v); const y = v < 1 ? a[1] : b[1]; return [mix(a[0], b[0], f), y, mix(a[2], b[2], f)]; };
const bend = D => { const y = (D.M.GROUND - D.elb[1]) * D.U; return p => two('armL', 'foreL', step(y + .03, y - .035, p[1])); };
/* a cup over the point of the elbow: a ball round the joint, so that it covers the elbow however far it is bent */
const elbowAt = (D, r) => { const { at, F: E } = D; return (u, v) => { const t = 2.75 + (u * 2 - 1) * 1.75, e = mix(.95, -1.45, v), k = cos(e); return at(E[0] + 3 + sin(t) * k * r * .94, E[1] - sin(e) * r, E[2] - 4 - cos(t) * k * r); }; };
const elbow = (F, D, mat, r, o = {}) => F.sheet(mat, elbowAt(D, r), 20, 12, { both: true, bone: () => [['foreL', .5], ['armL', .5]], c: D.at(...D.F), rim: .002, rw: .009, shade: (u, v) => .85 + .2 * n3(u * 6, v * 6), ...o });
/* the bare arm turns stiffly at shoulder and elbow, so its two round ends each get their own close cover that turns with them */
const joints = (F, D, mat) => { const { at, U } = D, T = (L, g, bone) => F.tube(mat, L.map(([x, y, z, a, b]) => [...at(x, y, z), (a + g) * U, (b + g) * U]), 13, 7, { both: true, bone, shade: () => .7 }); T([[104, 292, 1032, 4, 8], [120, 304, 1033, 24, 36], [146, 324, 1036, 40, 54], [164, 356, 1041, 44, 64], [171, 396, 1046, 42, 65]], 5, 'armL'); T([[199, 520, 1046, 44, 48], [209, 542, 1045, 43, 45], [217, 574, 1040, 40, 43], [222, 600, 1032, 38, 40], [224, 616, 1028, 10, 10]], 5, 'armL'); T([[214, 556, 1035, 14, 16], [218, 568, 1030, 40, 42], [221, 584, 1024, 45, 48], [227, 612, 1013, 45, 48], [233, 640, 1005, 42, 47]], 4, 'foreL'); };
/* a round shoulder that lies down against the neck; g is how far it stands off */
const pad = (D, g, big = 1, o = {}) => { const { at, A } = D, ax = A[0] - 14, ay = A[1] + 20, az = A[2] - 4; return (u, v) => { const a = u * 2 - 1, t = a * 1.62, e = mix(o.top ?? 1.8, o.low ?? .04, v), q = abs(a), ce = cos(e), R = big * (1 + g / 90), in_ = step(.32, 0, v); return at(ax + 80 * ce * (ce > 0 ? cos(t) * R : .8 * big) + (o.out || 0) * step(.4, 1, v), ay - 88 * sin(e) * R + (15 * G(q - .8, .13) - 4) * step(.5, 1, v) * big + in_ * (14 + 16 * q * q) - (o.point || 0) * G(a, .3) * step(.6, 1, v) * -1, az + 93 * (ce > 0 ? mix(1, ce, .75) : 1) * sin(t) * (.5 + .5 * Math.min(1, v * 1.5)) * R); }; };
const armC = D => D.at((D.A[0] + D.wr[0]) / 2 + 14, 540, D.A[2] - 20);

/* ---------- the glove inside every gauntlet: palm, four fingers, thumb ---------- */
function glove(F, D, mat, g = 3, o = {}) {
  const { at, U } = D, k = (r, z) => [...at(r[2], r[1], r[0]), (r[3] + g) * U, ((r[4] ?? r[3]) + g) * U], sh = (u, v) => (.78 + .3 * n3(u * 5, v * 8, 2)), c = o;
  F.tube(mat, [[972, 720, 249, 27, 30], [963, 750, 250, 28, 35], [953, 780, 254, 26, 43], [946, 808, 258, 21, 45], [944, 826, 258, 16, 41], [944, 836, 257, 6, 28]].map(r => k(r)), 22, 18, { both: true, shade: (u, v) => sh(u, v) * (1 - .25 * G(v - .8, .06)), bump: (a, v) => .05 * sin(v * 22 + sin(a) * 2) * step(.5, .1, v) + .07 * G(v - .72, .07) * sin(a * 6) ** 2, ...c });
  for (const f of fingers(D)) F.tube(mat, [[f.P[0], 11], [f.P[1], 11.4], [f.P[2], 10.6], [f.P[3], 9.8], [f.P[4], 9], [[216, f.P[4][1] - 14], 7], [[217, f.P[4][1] - 21], 1]].map(([p, r]) => [...at(p[0], p[1], f.z), (r + g * .7) * U]), 10, 18, { both: true, side: [0, 0, 1], shade: (u, v) => .95 - .3 * G(v - .33, .03) - .3 * G(v - .55, .03), bump: (a, v) => .08 * G(v - .3, .05) + .05 * G(v - .6, .05), ...c });
  F.tube(mat, [[952, 756, 240, 14], [934, 782, 226, 13.4], [923, 804, 216, 11.6], [924, 822, 212, 10], [932, 836, 214, 7.5], [937, 842, 215, 1]].map(r => k(r)), 11, 14, { both: true, side: [0, 0, 1], shade: () => .9, ...c });
}
/* ---------- the shoe under every boot: a full upper and a thick notched sole ---------- */
function shoe(F, D, j, mat, o = {}) {
  const { at, U, foot, sx } = D, c = at(D.fx(940), 1395, 940); F.sheet(mat, (u, v) => { const p = foot(mix(.03, 1, v), u * TAU, (4 + (o.g || 0) + 1.2 * sin(v * 34) * step(.62, .5, v) * step(.3, .4, v)) * U); p[1] = Math.max(p[1], at(0, 1402, 0)[1]); return p; }, 28, 20, { wrap: true, both: true, plain: true, c, bone: j.foot, shade: (u, v) => .72 + .3 * n3(u * 7, v * 9) });
  const ring = (a, w, y) => { const z = 985 - cos(a) * 118 * w, k = Math.sign(sin(a)) * abs(sin(a)) ** .8; return at(sx + k * (z < 960 ? 57 : 50) * w + Math.max(0, 1042 - z) * .26 * step(1060, 1000, z), y, z); };
  F.sheet(o.soleOf ?? S.hide, (u, v) => { const n = v > .3 && v < .9 && sin(u * TAU * 23) > .5 ? -3 : 0; return ring(u * TAU, (v < .06 ? .94 : v > .94 ? .9 : 1) + n / 100, v < .06 ? 1386 : mix(1387, 1410, v)); }, 92, 6, { wrap: true, both: true, plain: true, c, bone: j.foot, shade: (u, v) => .5 - .2 * v });
}
/* fur in a ring round the neck, open at the throat; t0 is how far it opens */
function furRing(F, D, o = {}) {
  const { round } = D, t0 = o.open ?? .5, y0 = o.y || 292, h = o.h || 56, lay = (q, v) => { const t = PI + (q * 2 - 1) * (PI - t0), bk = G(t - PI, 1.1), fr = G(abs(t - PI) - PI + t0, .5); return [t, y0 - 12 * bk + 14 * fr + v * (h + 22 * bk + 16 * fr), (o.out || 24) + 10 * sin(Math.min(1, v * 1.1) * PI)]; };
  F.sheet(S.fur, (u, v) => { const [t, y, q] = lay(u, v); return round(t, y, q - 4); }, 44, 7, { bone: 'chest', plain: true, tile: 14, shade: (u, v) => .5 + .2 * v });
  const L = seq(o.n || 330, i => { const r = q => n3(i * 5.31 + .7, q * 7.7), [t, y, q] = lay((i % 66 + r(1)) / 66, r(2) ** .8), p = round(t, y, q - 3); return [p, [sin(t) * .42 + .4 * (r(7) - .5), -.6 - .4 * r(4) + .7 * step(.35, 0, r(2)), cos(t) * .42 + .4 * (r(8) - .5)], (o.len || .04) * (.75 + .6 * r(5)), .011 + .006 * r(6)]; }); F.tufts(L, { bone: 'chest', drop: .55 });
}
const pouch = (t, y) => 36 * step(706, 750, y) * step(930, 890, y) * G(((t % TAU) + TAU) % TAU - 4.48, .62);   /* room for the pouch on his right thigh */
/* skirts hang straight down from the widest part of the hips, they do not cling to the thighs */
const hem = (D, t, y, o) => { const p = D.round(t, Math.min(y, 830), o + 5 * step(700, 780, y)); return [p[0], (D.M.GROUND - y) * D.U, p[2]]; };
/* and over the pouch they swing with the leg it is strapped to */
const fall = (D, j, a) => { const soft = j.skirt(a), y = v => (D.M.GROUND - v) * D.U; return p => { const b = soft(p), k = step(-96 * D.U, -140 * D.U, p[0]) * step(y(672), y(744), p[1]), L = typeof b === 'string' ? [[b, 1]] : b; return k < .01 ? b : k > .99 ? 'legR' : [...L.filter(q => q[1] > .004).map(q => [q[0], q[1] * (1 - k)]), ['legR', k]].slice(-4); }; };
const quilt = (a, b) => { const p = a + b, q = a - b, e = Math.min(abs(p - Math.round(p)), abs(q - Math.round(q))); return step(0, .36, e); };
const ringed = (F, f, a, b, o, mat = S.hide, x = {}) => F.sheet(mat, (u, v) => f(mix(a, b, v), u * TAU, o), 26, 3, { wrap: true, both: true, rw: .004, fold: .003, rim: .001, shade: () => .9, ...x });

/* ==================== 1. light: Moorwalker ==================== */
/* steel; worn leather edging; oxhide; moor-green wool; bone; mail; old brass; wolf fur; and for `dark` the ink-blue of the quilted coat */
const moor = { c: [0x7c8186, 0x4d3d2d, 0x33251e, 0x384a46, 0xa89878, 0x6a7078, 0x7d6a48, 0x5c5854, 0x3a3f4c], r: [.45, .8, .74, .95, .7, .45, .42, .95, .92], m: [.6, 0, 0, 0, 0, .6, .7, 0, 0], orn: 0, inlay: 0x8a6f4a, glow: 0, rust: .3 };
const light = {
  cap(F, D, j) {
    const { at, U, head } = D, R = [[24, 976, 990, 2], [31, 955, 1015, 22], [47, 924, 1046, 50], [76, 895, 1076, 77], [114, 877, 1096, 91], [160, 872, 1101, 95], [200, 872, 1098, 96], [235, 874, 1096, 100], [262, 876, 1106, 116], [284, 858, 1132, 148], [312, 836, 1154, 172], [346, 826, 1162, 180], [392, 830, 1166, 176]], open = [[0], [0], [.02], [.42], [.74], [.9], [.95], [.9], [.66], [.12], [0], [0], [0]];
    F.c = at(0, 190, 985); const f = (u, v) => { const [y, a, b, w] = path(R, v), o = Math.max(0, path(open, v)[0]), t = mix(o - .55 * step(.68, .74, v), TAU - o, u), s = sin(t), c = cos(t), k = v * 12, back = G(t - PI, .7), low = step(.62, .74, v), roll = low * (7 * step(.06, .0, u) + 6 * sin(v * 46 + 1.7 * cos(t) + .8 * sin(t * 2)) + 5 * sin(v * 30 - 2.2 * cos(t + .6))) * step(1.02, .9, v), wr = 2.4 * sin(t * 5 + sin(k * .9) * 1.6 + k * .5) * step(.12, .4, v) * (1 - low) + 3 * sin(t * 9 + 2) * step(.8, 1, v) + 2 * (n3(t * 3, k, 2) - .5) + roll, brim = 12 * G(Math.min(u, 1 - u), .06) * step(.2, .36, v) * step(.75, .6, v), h = step(.86, 1, v), hem = h * (18 * back + 12 * cos(t) + 34 * (n3(t * 3.3, 4.1) - .4) + 44 * Math.max(0, n3(t * 11, 2.2) - .45)); return at(s * (w + wr), y + hem - 12 * back * G(v - .16, .1) + low * 5 * sin(t * 2 + 1), (a + b) / 2 - c * ((b - a) / 2 + wr) - brim + 20 * back * G(v - .2, .13)); };
    F.sheet(S.cloth, f, 88, 58, { bone: j.hood, open: true, rim: .003, fold: .009, rw: .01, edge: 0, tile: 9, shade: (u, v) => { const t = u * TAU, low = step(.62, .74, v); return (.62 + .42 * fbm(u * 9, v * 7)) * (1 - low * .3 * (.5 - .5 * sin(v * 46 + 1.7 * cos(t) + .8 * sin(t * 2)))) * (1 - .35 * step(.93, 1, v)) * (1 + .12 * sin(t * 5)); } });
    /* the hem hangs in threads */
    for (let i = 0; i < 34; i++) { const h = q => n3(i * 3.7, q * 4.3), p = f((i + h(1)) / 34, .995), l = .012 + .026 * h(2) * h(3); F.tube(S.cloth, [[p[0], p[1] + .006, p[2], .0022], [p[0] * 1.004, p[1] - l * .5, p[2], .0016], [p[0] + .008 * (h(4) - .5), p[1] - l, p[2] + .006 * (h(5) - .5), .0003]], 3, 3, { bone: 'chest', tiny: true, shade: () => .75 }); }
    /* big stitches where it was torn, and leather patches */
    const sew = (a, b, n) => { for (let i = 0; i < n; i++) { const q = i / (n - 1), u = mix(a[0], b[0], q), v = mix(a[1], b[1], q), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx * 2.6, dy) || 1, x = -dy / l * .011, y = dx * 2.6 / l * .012; F.tube(S.trim, [-1, 0, 1].map(k => { const p = f(u + x * k, v + y * k), c = at(0, 190, 985), w = Math.hypot(p[0], p[2] - c[2]) || 1, e = .0045 * (1 - k * k * .8); return [p[0] + p[0] / w * e, p[1], p[2] + (p[2] - c[2]) / w * e, .0018]; }), 4, 4, { bone: j.hood, tiny: true, shade: () => 1 }); } };
    sew([.09, .2], [.13, .36], 6); sew([.91, .2], [.87, .36], 6); sew([.5, .3], [.36, .56], 11); sew([.12, .8], [.17, .9], 5); sew([.86, .79], [.9, .9], 5); sew([.6, .78], [.58, .9], 4);
    for (const [u, v, w, h] of [[.62, .42, .03, .05], [.6, .88, .032, .045], [.93, .92, .02, .03]]) F.sheet(S.hide, (a, b) => { const p = f(u + (a - .5) * 2 * w * (1 + .15 * sin(b * 5)), v + (b - .5) * 2 * h), c = at(0, 190, 985), l = Math.hypot(p[0], p[2] - c[2]) || 1; return [p[0] + p[0] / l * .003, p[1], p[2] + (p[2] - c[2]) / l * .003]; }, 6, 6, { bone: j.hood, rw: .005, rim: .001, fold: .003 });
    /* under the hood: a hide half-mask over the brow, steel-lined cheeks */
    F.bone = 'head'; F.c = at(...D.hc); const brow = t => .19 + .11 * step(.0, .42, abs(t)) - .02 * G(t, .1) - .42 * step(.72, 1.12, abs(t));
    F.sheet(S.hide, (u, v) => { const t = (u * 2 - 1) * 1.22; return head(mix(.86, brow(t), v), t, (6.5 + 4 * G(t, .07) + 2.5 * G(v - .8, .14)) * U); }, 34, 14, { edge: 1, rim: .0028, rw: .009, shade: (u, v) => .95 + .3 * fbm(u * 9, v * 6) - .12 });
    F.sheet(S.plate, (u, v) => { const e = mix(.2, -.92, v), t0 = .82 - .1 * G(v - .5, .25) - .16 * step(.66, 1, v); return head(e, mix(t0, 1.5, u), (6 + 2 * sin(v * PI)) * U); }, 8, 16, { both: true, edge: 1, rim: .003, rw: .008, shade: () => .95 });
    rivets(F, onHead(D, 0, .3, 9.5), [[-52, 2], [52, 2], [-28, -8], [28, -8]], .0042, {}, S.plate); rivets(F, onHead(D, .98, -.3, 9.5), [[0, -28], [0, 8], [-2, 38]], .0042, { both: true });
    F.sheet(S.hide, (u, v) => head(mix(-.72, -1.12, v), mix(-.95, .95, u), (5 + 6 * v) * U), 20, 5, { edge: 2, rw: .007, shade: () => .75 });
  },
  coat(F, D, j) {
    const { at, U, round, A } = D, y0 = 298, y1 = 604; F.c = at(0, 480, 980); F.bone = j.trunk;
    F.sheet(S.dark, (u, v) => { const y = mix(y0, y1, v), t = u * TAU; return round(t, y, 13 + 5 * quilt(u * 20, v * 7) - 5 * G(Math.min(u, 1 - u) * 16, .16)); }, 120, 42, { wrap: true, plain: true, shade: (u, v) => (.5 + .5 * quilt(u * 20, v * 7)) * (.8 + .3 * fbm(u * 12, v * 8)) });
    /* the skirts, slit before and behind */
    const end = 872, slit = v => .05 + .13 * step(.12, 1, v), skirt = b => (u, v) => { const t = b ? mix(PI / 2, TAU - slit(v) - PI, u) : 0; void t; return 0; }; void skirt;
    for (const s of [0, 1]) F.sheet(S.dark, (u, v) => { const y = mix(y1 - 14, end + 6 * sin(u * 9 + s), v), a = slit(v), c = .1 * step(.45, 1, v), t = (s ? PI : 0) + mix(s ? c : a, PI - (s ? a : c), u); return hem(D, t, y, 17 + 11 * G(y - 632, 26) + 13 * v + 4 * quilt(u * 9 + s, v * 6) + 3 * sin(t * 6 + 1) * v + pouch(t, y)); }, 54, 36, { bone: fall(D, j, .86), rw: .011, rim: .003, fold: .008, edge: 2, shade: (u, v) => (.5 + .5 * quilt(u * 9 + s, v * 6)) * (1 - .4 * step(.55, 1, v) * (.5 + n3(u * 7, v * 5, s))) });
    /* a standing collar, a leather edge down the front, three toggles */
    F.sheet(S.dark, (u, v) => { const t = mix(.16 + .16 * (1 - v), TAU - .16 - .16 * (1 - v), u); return round(t, mix(270, 312, v), 24 - 9 * v); }, 34, 5, { bone: 'chest', rw: .007, rim: .002, edge: 2, shade: () => .8 });
    F.band(S.hide, seq(9, (i, q) => round(0, mix(306, y1, q), 12)), .009, .004, { n: 18, shade: () => .85 });
    for (const y of [376, 478, 532]) { const P = onTrunk(D, 0, y, 17); slab(F, S.hide, P, v => { const w = 38 - 7 * abs(v * 2 - 1); return [-w, w]; }, 17, 8, 3, { rw: .004, rim: .0012, fold: .006, edge: 2 }); buckle(F, P, 17, 19); rivets(F, P, [[-30, 0], [30, 0]], .0034, {}, S.glow); }
    /* two belts crossed over the chest and the back */
    const cross = (b, s) => seq(13, (i, q) => { const w = mix(-1.02, 1.18, q); return round((b ? PI : 0) + s * w, mix(344, 516, q) + (b ? 4 : 0), 20 + (s > 0 ? 3.5 : 0)); });
    for (const b of [0, 1]) for (const s of [-1, 1]) F.band(S.hide, cross(b, s), .0145, .0055, { n: 24, edge: 2, shade: (u, v) => .8 + .3 * n3(v * 14, u * 2, s) });
    for (const [s, q] of [[1, .25], [-1, .25], [1, .84]]) { const P = onTrunk(D, s * mix(-1.02, 1.18, q), mix(344, 516, q), 25, s * .56); buckle(F, P, 26, 29); } rivets(F, onTrunk(D, .28, 452, 26, .56), [[0, 0], [12, 0], [24, 0], [36, 0]], .0024, {}, S.dark);
    /* the wide belt, the narrow one hung aslant, and their tails */
    F.sheet(S.hide, (u, v) => round(u * TAU, y1 - 40 + 46 * v, 21 + 2.5 * sin(v * PI)), 60, 5, { wrap: true, rw: .008, rim: .002, fold: .008, shade: (u, v) => .85 + .25 * n3(u * 16, v * 3) }); F.sheet(S.hide, (u, v) => round(u * TAU, y1 - 30 + 26 * v, 26 + sin(v * PI)), 60, 3, { wrap: true, rw: .006, rim: .0015, fold: .005 });
    buckle(F, onTrunk(D, 0, y1 - 17, 27), 34, 38, { r: .0042 }); for (const t of [-.42, .4]) F.sheet(S.hide, (u, v) => round(t + (u - .5) * .1, y1 - 34 + 34 * v, 30), 3, 3, { rw: .004, rim: .001, fold: .004 });
    F.band(S.hide, seq(25, (i, q) => { const t = q * TAU; return round(t, y1 + 20 + 13 * sin(t - .3), 31); }), .0135, .005, { n: 48, edge: 2 }); buckle(F, onTrunk(D, -.5, y1 + 13, 35, .1), 26, 28);
    const tail = (t, y, l, w) => { F.sheet(S.hide, (u, v) => round(t + (u - .5) * w / 128 * (v > .9 ? 1 - (v - .9) * 7 : 1), y + l * v, 35 + 2 * v), 4, 9, { bone: j.skirt(.6), rw: .004, rim: .001, fold: .004 }); F.sheet(S.glow, (u, v) => round(t + (u - .5) * (w + 2) / 128 * (1 - v * .85), y + l * (.82 + .2 * v), 37), 4, 4, { bone: j.skirt(.6), rw: .003, rim: .001, edge: 0 }); }; tail(.4, y1 - 14, 92, 19); tail(-.5, y1 + 20, 50, 15);
    /* sleeves of the same quilting, right down to the wrist */
    F.c = armC(D); F.sheet(S.dark, (u, v) => { const w = mix(-.01, 1.92, v), g = step(1.12, 1.24, w); return armAt(D, w, u * TAU, mix(7 + 4 * quilt(u * 8, v * 13) + 1.5 * sin(v * 40 + cos(u * TAU) * 2), 2, g)); }, 32, 52, { wrap: true, both: true, plain: true, bone: bend(D), shade: (u, v) => (.55 + .45 * quilt(u * 8, v * 13)) * (.85 + .25 * n3(u * 5, v * 12)) });
    joints(F, D, S.dark); elbow(F, D, S.hide, 66, { edge: 2 });
    /* the forearm: a hide guard, a steel splint, two straps */
    F.bone = 'foreL'; F.sheet(S.hide, (u, v) => D.fore(mix(.22, .97, v), u * TAU, (3.2 + 1.2 * G(v - .5, .3)) * U), 26, 10, { wrap: true, both: true, rw: .006, rim: .0014, edge: 2, shade: () => .85 });
    F.sheet(S.plate, (u, v) => { const a = u * 2 - 1; return D.fore(mix(.16, .92, v), PI / 2 + a * mix(.95, .8, v), (4.4 + 2.4 * G(a, .3) - .6 * abs(a)) * U); }, 12, 14, { both: true, edge: 0, rim: .002, rw: .008, shade: (u, v) => .72 + .28 * step(.3, .47, abs(u - .5)) }); for (const v of [.42, .74]) { ringed(F, D.fore, v, v + .09, 5.2 * U); rivets(F, onLimb(D, D.fore, v + .045, .35, 5.4, 164, 45), [[0, 0], [9, 0]], .0034, { both: true }, S.glow); }
    /* shoulders: three laps of boiled hide, cornered and riveted */
    const c = at(A[0] - 14, A[1] + 20, A[2]); F.bone = 'armL';
    ringed(F, (v, t, o) => armAt(D, v, t, o), .62, .7, 13);
    for (const i of [2, 1]) F.sheet(S.hide, (u, v) => { const a = u * 2 - 1, t = a * 1.62, q = 14 * step(.45, .0, abs(a) - .0) ; return at(A[0] + 8 + i * 3 + (62 - i * 3 + v * 9) * cos(t), A[1] + 8 + i * 30 + 44 * v + 12 * a * a * v - q * v * .6, A[2] + 2 + (80 - i * 2 + v * 5) * sin(t)); }, 20, 8, { both: true, bone: i === 1 ? p => two('armL', 'chest', .25) : 'armL', c, edge: 2, rw: .01, rim: .003, shade: (u, v) => (.6 + .4 * step(0, .4, v)) * (.85 + .3 * n3(u * 7, v * 5, i)) });
    const dm = pad(D, 9, 1.02); F.sheet(S.hide, dm, 30, 18, { both: true, bone: j.pad, c, edge: 2, rw: .012, rim: .0035, shade: (u, v) => .8 + .35 * fbm(u * 8, v * 8) }); F.studs(S.plate, dm, [[.14, .82], [.32, .86], [.68, .86], [.86, .82]], .0058, { both: true, bone: j.pad, c });
    F.c = at(0, 480, 980); furRing(F, D, { open: .52, len: .044, n: 320 });
  },
  grips(F, D, j) {
    const { at, U, fore, wr } = D; F.bone = 'foreL'; F.c = at((D.elb[0] + wr[0]) / 2, 650, (D.elb[2] + wr[2]) / 2); glove(F, D, S.hide, 3, { tile: 8 });
    const cuff = (u, v) => { const t = u * TAU; return fore(mix(.13, 1.0, v), t, (9 + 10 * (1 - v) ** 1.6 + 1.6 * sin(v * 15 + 2 * cos(t)) * step(.5, .9, v)) * U); }; F.sheet(S.hide, cuff, 32, 20, { wrap: true, both: true, edge: 2, rim: .003, rw: .009, shade: (u, v) => .8 + .35 * n3(u * 6, v * 7) });
    F.sheet(S.hide, (u, v) => D.hand(mix(-.06, .2, v), u * TAU, (8 - 3 * v + 2 * sin(v * 9)) * U), 24, 7, { wrap: true, both: true, plain: true, shade: (u, v) => .7 + .25 * sin(v * 9) });
    /* the steel splint, bent along its middle, with four bolts and a crack */
    const sp = (u, v) => { const a = u * 2 - 1; return fore(mix(.19, .9, v), PI / 2 + .1 + a * .74, (13 + 9 * (1 - v) ** 1.6 + 4 * (1 - abs(a))) * U); }; F.sheet(S.plate, sp, 12, 14, { both: true, edge: 0, rw: .009, rim: .002, shade: (u, v) => .72 + .28 * step(.36, .48, abs(u - .5)) }); F.studs(S.plate, sp, [[.13, .09], [.87, .09], [.13, .91], [.87, .91]], .0062, { both: true });
    F.tube(S.dark, [[.4, .5], [.5, .56], [.62, .54], [.78, .64], [.95, .66]].map(([u, v], i) => [...sp(u, v), .0014]), 4, 8, { both: true, tiny: true, shade: () => .1 });
    /* laced up the front edge, tied at the top */
    const P = onLimb(D, fore, .55, -.12, 11, 164, 52), g = y => 7 * (.5 - y / 164) ** 1.6 * 1; for (let i = 0; i < 6; i++) { const y = -58 + i * 23; for (const s of [1, -1]) F.tube(S.trim, [[-10 * s, y, 1 + g(y)], [0, y + 6, 4 + g(y)], [10 * s, y + 13, 1 + g(y)]].map(([x, h, d]) => [...P(x, h, d), .0021]), 4, 5, { both: true, tiny: true }); rivets(F, (x, h, d) => P(x, h, (d || 0) + g(y)), [[-11, y], [11, y]], .0034, { both: true }, S.glow); }
    for (const [x, h] of [[-13, -44], [15, -50], [-6, -24], [9, -20]]) F.tube(S.trim, [[0, -62, 10], [x * .8, (h - 62) / 2 - 6, 13], [x, h, 10], ...(abs(x) > 10 ? [[x * .5, -54, 12], [0, -60, 10]] : [])].map(q => [...P(...q), .002]), 4, 9, { both: true, tiny: true });
    /* a strap across the inside of the wrist */
    ringed(F, fore, .84, .95, 13 * U); buckle(F, onLimb(D, fore, .895, -PI / 2, 14, 164, 42), 20, 22, { both: true });
  },
  boots(F, D, j) {
    const { at, U, shin, foot, sx, sz } = D, vy = y => (y - 1010) / 330, on = (y, t, o, r) => onLimb(D, shin, vy(y), t, o, 330, 54, r); F.bone = j.foot; F.c = at(sx + 2, 1230, sz); shoe(F, D, j, S.hide);
    F.sheet(S.hide, (u, v) => { const t = u * TAU; return shin(vy(mix(1084, 1352, v)), t, (6 + 3 * sin(v * 24 + 1.6 * cos(t + v * 3)) * step(.45, .7, v) - 2 * G(cos(t) - 1, .02)) * U); }, 32, 30, { wrap: true, both: true, plain: true, shade: (u, v) => (.72 + .3 * n3(u * 6, v * 9)) * (1 - .25 * step(.6, .8, v) * (.5 - .5 * sin(v * 24 + 1.6 * cos(u * TAU + v * 3)))) });
    /* the top turned down, with a notch cut in front */
    F.sheet(S.hide, (u, v) => { const a = abs(u * 2 - 1), t = PI + (u * 2 - 1) * (PI - .015), nk = 58 * step(.86, 1, a); return shin(vy(mix(1080, 1176 - nk, v) - 5 * a * (1 - v)), t, (9 + 16 * step(0, .16, v) + 5 * v + 1.5 * sin(t * 3 + v * 2)) * U); }, 40, 12, { both: true, bone: 'shinL', edge: 2, rw: .01, rim: .003, fold: .012, shade: (u, v) => .85 + .3 * n3(u * 9, v * 4) });
    /* straps: two crossed below the turn-down, one round the calf, one over the instep */
    for (const s of [1, -1]) F.band(S.hide, seq(17, (i, q) => shin(vy(1206 + s * 19 * cos(q * TAU - PI / 2 + PI)), q * TAU, (12 + (s > 0 ? 3 : 0)) * U)), .0125, .004, { both: true, n: 34, edge: 2 }); buckle(F, on(1190, 1.5, 17), 20, 25, { both: true });
    ringed(F, shin, vy(1262), vy(1286), 11 * U, S.hide, { edge: 2 }); buckle(F, on(1274, 1.45, 13), 20, 27, { both: true });
    F.band(S.hide, seq(13, (i, q) => { const a = mix(-1.9, 1.9, q); return foot(.44 + .05 * cos(a), a, 10 * U); }), .014, .004, { both: true, n: 24, edge: 2, bone: j.foot, c: at(D.fx(980), 1400, 980) }); { const p0 = (x, y, d = 0) => foot(.45 + x / 220, 1.28 + y / 48, (12 + d) * U); buckle(F, p0, 20, 26, { both: true, c: at(D.fx(960), 1395, 960) }); }
    F.sheet(S.plate, (u, v) => foot(mix(.735, 1, v), mix(-1.72, 1.72, u), (7 + 3 * sin(v * 2.4)) * U), 20, 9, { both: true, edge: 0, rim: .001, rw: .006, c: at(D.fx(900), 1395, 900), shade: (u, v) => .5 + .5 * n3(u * 6, v * 6) });
    F.sheet(S.hide, (u, v) => foot(mix(.0, .26, v), mix(-1.75, 1.75, u), 7.5 * U), 18, 6, { both: true, edge: 2, rw: .006, rim: .0014, c: at(D.fx(1050), 1395, sz + 20), shade: () => .8 });
  } };

/* ---------- parts shared by the three plated sets; `e` is the edge: 0 plain steel, 1 with the set's trim ---------- */
/* steel is darker in its middle than along its rim, so that its shape reads at night */
const lit = (k = .7, s = 0) => (u, v) => mix(k, 1, step(.13, .02, Math.min(u, 1 - u, v, 1 - v))) * (.86 + .28 * fbm(u * 7 + s, v * 7));
const gash = (F, P, x, y, l, r = .5, o = {}) => { const c = cos(r), s = sin(r); F.sheet(S.dark, (u, v) => { const a = (v - .5) * l, b = (u - .5) * 5 * sin(v * PI) ** .7; return P(x + a * c - b * s, y + a * s + b * c, 1.4); }, 2, 7, { plain: true, tiny: true, ...o }); };
const chestO = (o, k = 1) => (a, v, b) => o + k * (b ? 5 * G(abs(a) - .42, .26) * G(v - .3, .2) - 3 * G(a, .1) : 10 * G(a, .055) * step(.02, .2, v) + 9 * G(abs(a) - .4, .3) * G(v - .36, .2));
const wideAt = y => y < 440 ? mix(.74, 1.14, step(340, 440, y) ** 1.4) : mix(1.14, 1.62, step(440, 478, y));
/* breast and back plate; gives back a way to lay things on them: on(b, t, y, d) */
function cuirass(F, D, j, y0, y1, o, x = {}) {
  const h = chestO(o, x.k ?? 1), P = b => (u, v) => { const a = u * 2 - 1, y = mix(y0 - (b ? 14 : 0), y1 + (b ? 4 : x.point ?? 24) * (1 - abs(a)) ** .8, v); return D.round(a * wideAt(y) + b * PI, y, h(a, v, b)); };
  for (const b of [0, 1]) F.sheet(S.plate, P(b), 40, 24, { bone: j.trunk, rim: .004, rw: .012, edge: x.e ?? 0, shade: x.shade || lit(.74, b) });
  return (b, t, y, d, r = 0) => (p, q, e = 0) => { const Y = y + p * sin(r) + q * cos(r), T = t + (p * cos(r) - q * sin(r)) / 128; return D.round(T + b * PI, Y, h(T / wideAt(Y), (Y - y0) / (y1 - y0), b) + d + e); };
}
/* the belly plate that laps over the breast, its upper edge an arch */
const belly = (F, D, j, y0, y1, o, e, x = {}) => { for (const b of [0, 1]) F.sheet(S.plate, (u, v) => { const a = u * 2 - 1, y = mix(y0 + 46 * abs(a) ** 1.4 * (x.arch ?? 1), y1 + (x.point ?? 26) * (1 - abs(a)) ** .8 * (b ? .3 : 1), v); return D.round(a * 1.56 + b * PI, y, o + (b ? 0 : 9 * G(a, .06)) + 2 * sin(v * PI)); }, 40, 12, { bone: j.trunk, rim: .003, rw: .01, edge: e, shade: lit(.7, 3) }); };
/* an upright guard between shoulder and neck */
const guard = (F, D, j, hgt, e, x = {}) => F.sheet(S.plate, (u, v) => { const { A } = D, a = mix(-1.2, 1.2, u), h = (cos(a) * .7 + .3 + (x.peak || 0) * G(a, .25)) * hgt * v; return D.at(A[0] - 60 + 16 * v * (x.lean ?? 1) + (1 - cos(a)) * 34, A[1] - 66 - h, A[2] + 2 + sin(a) * 66); }, 22, 7, { both: true, bone: j.pad, rim: .003, rw: .01, edge: e, c: D.at(60, 330, 1000), shade: lit(.7, 5) });
/* smaller laps down the upper arm */
const lames = (F, D, n, y, dy, r, e, x = {}) => { const { at, A } = D, c = at(A[0] - 14, A[1] + 20, A[2]); for (let i = n - 1; i >= 0; i--) F.sheet(S.plate, (u, v) => { const a = u * 2 - 1, t = a * 1.55, q = (x.point || 0) * G(a, .3); return at(A[0] + 8 + (y + i * dy) * .16 + (r - i * 2 + v * 7) * cos(t), A[1] + y + i * dy + (dy + 13) * v + 8 * a * a * v + q * v, A[2] + 2 + (r * 1.32 - i * 2 + v * 5) * sin(t)); }, 20, 6, { both: true, bone: i ? 'armL' : p => two('armL', 'chest', .25), c, rim: .0025, rw: .008, edge: e, shade: (u, v) => (.55 + .45 * step(0, .5, v)) * (.9 + .2 * n3(u * 7, v * 4, i)) }); };
/* finger and knuckle plates over a glove */
function handPlates(F, D, e, x = {}) {
  const { at, U } = D, hc = at(D.wr[0] - 18, D.wr[1] + 40, D.wr[2] - 10); for (const i of [2, 1, 0]) F.sheet(S.plate, (u, v) => { const a = u * 2 - 1; return D.hand(mix(-.1, .84, (i + v * 1.15) / 3) + .06 * (1 - abs(a)) * v, PI / 2 + a * mix(1.0, 1.3, (i + v) / 3), (9 - i + 3 * v + 4 * G(a, .22)) * U); }, 16, 5, { both: true, rim: .002, rw: .007, edge: e, c: hc, shade: (u, v) => .62 + .38 * step(0, .45, v) });
  for (const f of fingers(D)) for (const i of [0, 1, 2]) { const a = f.P[i], b = f.P[i + 1], r = 14.6 - i * .5; F.sheet(S.plate, (u, v) => { const t = mix(-1.3, 1.3, u), p = mix(a[0], b[0], v * 1.14), q = mix(a[1], b[1], v * 1.14), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l, R = r + (1 - v) * 2.4 + 2 * G(t, .3); return at(p + nx * cos(t) * R, q + ny * cos(t) * R, f.z + sin(t) * R * .92); }, 6, 3, { both: true, rw: .004, rim: .001, fold: .002, tiny: true, edge: e && !i ? 1 : 0, c: at(222, D.wr[1] + 90, f.z), shade: (u, v) => 1 - .4 * v }); if (x.knuckle && !i) x.knuckle([a[0] + r - 2, a[1] + 4, f.z]); }
  F.sheet(S.plate, (u, v) => { const t = mix(-1.3, 1.3, u); return at(mix(237, 217, v) + 15 * sin(t), mix(764, 806, v), mix(946, 924, v) - 17 * cos(t) - 1.5); }, 7, 5, { both: true, rw: .005, rim: .0012, edge: e, c: at(230, 785, 950), shade: () => .85 });
}
/* a long splint on the outside of the forearm, its top drawn up to a point */
const splint = (F, D, v0, v1, o, half, e, x = {}) => { const f = (u, v) => { const a = u * 2 - 1, top = v0 + (x.drop ?? .12) * abs(a) ** 1.2; return D.fore(mix(top, v1 + .03 * (1 - abs(a)), v), PI / 2 + (x.turn || 0) + a * half, (o + (x.flare ?? 9) * (1 - v) ** 1.7 + (x.keel ?? 5) * G(a, .14)) * D.U); }; F.sheet(S.plate, f, 24, 16, { both: true, edge: e, rim: .0035, rw: x.rw || .01, shade: lit(x.dark ?? .74, o) }); return f; };
/* the shin plate and the calf plate; gives back a way to lay things on the shin */
const greave = (F, D, e, x = {}) => { const { U } = D, vy = y => (y - 1010) / 330, o = x.o || 12, out = (a, v) => o + 11 * G(a, .09) + 5 * G(v - .18, .16);
  F.sheet(S.plate, (u, v) => { const a = u * 2 - 1, y = mix(1104, 1338, v) + 16 * (1 - abs(a)) * (v - .3); return D.shin(vy(y), a * mix(1.5, 1.28, v), out(a, v) * U); }, 26, 26, { both: true, edge: e, rim: .0032, rw: .01, shade: lit(.74, 9) });
  F.sheet(S.plate, (u, v) => { const a = u * 2 - 1; return D.shin(vy(mix(1118, 1306, v) + 10 * (1 - a * a) * v), PI + a * mix(1.35, 1.1, v), (o - 1 + 5 * G(a, .12) + 4 * sin(v * PI)) * U); }, 20, 16, { both: true, edge: e, rim: .003, rw: .01, shade: lit(.72, 11) });
  return (y, t, d, r = 0) => (p, q, k = 0) => { const Y = y + p * sin(r) + q * cos(r), T = t + (p * cos(r) - q * sin(r)) / 52, v = (Y - 1104) / 234; return D.shin(vy(Y), T, (d + k + out(T / mix(1.5, 1.28, clamp(v)), v)) * U); }; };
/* the cup over the knee with its upper and lower wing and a fan at the side */
const cop = (F, D, e, big = 1, x = {}) => {
  const { at } = D, X = 103, y = 1046, z = 986, c = at(X, y, z), bone = () => [['shinL', .5], ['legL', .5]], O = { both: true, bone, c, rim: .003, rw: .009, edge: e };
  for (const [y0, y1, p0, p1, r] of [[978, 1024, 30, 0, 64], [1072, 1112, 0, 32, 62]]) F.sheet(S.plate, (u, v) => { const a = u * 2 - 1, t = a * 1.28; return at(X + sin(t) * r * big, mix(y0 - p0 * (1 - abs(a)) ** .9 + 18 * a * a, y1 + p1 * (1 - abs(a)) ** .9 - 8 * a * a, v), z - cos(t) * (r + 6 + 5 * G(a, .12)) * big - 2); }, 18, 5, { ...O, shade: lit(.68, y0) });
  const f = (u, v) => { const a = u * 2 - 1, b = v * 2 - 1, t = a * 1.3, k = 1 - abs(b) ** 2.2 * .8; return at(X + sin(t) * 58 * big * (1 - .25 * b * b), y + 2 + b * 44 * big, z - cos(t) * (62 + 13 * k * (1 - .8 * abs(a))) * big - 6 - (x.beak || 0) * G(a, .3) * G(b, .4)); }; F.sheet(S.plate, f, 18, 12, { ...O, shade: lit(.8, 2) });
  F.sheet(S.plate, (u, v) => { const a = mix(-1.45, 1.45, u), q = mix(16, 50 + (x.fan || 0) * G(a - .5, .5), v) * big; return at(X + (62 + 10 * v) * big, y - sin(a) * q, z + 4 + cos(a) * q * .8); }, 12, 5, { ...O, rw: .006, shade: lit(.7, 4) }); rivets(F, (p, q, d = 0) => at(X + 66 * big + d, y + q, z + 12 + p), [[0, 0]], .01, { both: true, bone, c, nu: 10, up: .5 }); return f; };
/* laps over the foot down to the toe */
const sabaton = (F, D, j, e, x = {}) => { const { foot, U } = D, c = D.at(D.fx(930), 1396, 930); for (let i = 3; i >= 0; i--) F.sheet(S.plate, (u, v) => { const a = u * 2 - 1, q = mix(.32, .72, i / 3) + (i === 3 ? .285 : .17) * v, p = foot(Math.min(1, q - .02 * abs(a)), a * 1.6, (8 + 4 * v - i * .5 + 5 * G(a, .12)) * U); if (i === 3 && x.toe) p[2] += x.toe * v ** 3 * (1 - abs(a)) * U; return p; }, 18, i === 3 ? 9 : 5, { both: true, bone: j.foot, rw: .007, rim: .002, edge: e, c, shade: (u, v) => .62 + .38 * step(0, .5, v) }); F.sheet(S.plate, (u, v) => foot(mix(0, .27, v), mix(-1.75, 1.75, u), 8 * U), 18, 6, { both: true, bone: j.foot, edge: e, rw: .007, rim: .002, c: D.at(D.fx(1050), 1395, D.sz + 20), shade: lit(.7, 6) }); };
/* helmets: hang() drops a plate straight down from the skull instead of tucking it under the chin; crown() follows the middle line from the brow (0) over the top to the nape (PI) */
const hang = (D, t, y, o) => { const q = Math.min(y, 204), p = D.head(Math.atan2(172 - q, 92), t, (o + Math.max(0, y - 204) * .12) * D.U); return [p[0], (D.M.GROUND - y) * D.U, p[2]]; };
const crown = (D, a, x, d) => { const p = a < PI / 2 ? D.head(a, 0, d * D.U) : D.head(PI - a, PI, d * D.U); return [x * D.U, p[1] - x * x / 190 * D.U * step(.2, .9, sin(a)), p[2]]; };
/* a torn strip of cloth hanging from a line */
const rag = (F, P, w, l, seed, o = {}) => F.sheet(S.cloth, (u, v) => { const a = u * 2 - 1, tear = l * (.32 * n3(u * 4 + seed, 1.7) + .3 * Math.max(0, n3(u * 9 + seed, 5.1) - .5)) * step(.4, 1, v); return P(a * w * (1 - .25 * v) + 4 * sin(v * 5 + seed), l * v - tear, 3 * sin(a * 6 + v * 4 + seed) * step(0, .4, v)); }, 10, 10, { plain: true, edge: 0, tile: 9, shade: (u, v) => (.7 + .3 * sin(u * 12 + v * 4 + seed)) * (1 - .4 * v), ...o });
/* teeth on loops along a belt */
const teeth = (F, D, j, L, o) => { for (const [t, y, l] of L) { F.spike(S.bone, D.round(t, y + 10, o), D.round(t + .05, y + 10 + l, o + 3), .0085, { nu: 8, nv: 9, bone: j.skirt(.5), bend: [.004, 0, .003], shade: (u, v) => mix(.55, 1.05, step(0, .4, v)) }); F.sheet(S.hide, (u, v) => { const p = D.round(t, y + 12, o), a = u * TAU, r = .0112; return [p[0] + cos(a) * r, p[1] - (v - .5) * .012, p[2] + sin(a) * r]; }, 8, 2, { wrap: true, plain: true, bone: j.skirt(.5), c: D.round(t, y, o) }); } };
/* laps of plate over the hips: [angle, half width, how many] */
const tassets = (F, D, j, L, e, x = {}) => { const soft = fall(D, j, .86), with_ = p => soft([p[0] * .86, p[1], p[2]]);   /* a plate swings with the very cloth it lies on, not with the leg beneath: so it cannot sink into it */
  for (const [t0, w, n] of L) for (const t of [t0, -t0]) for (let i = n - 1; i >= 0; i--) { const f = (u, v) => { const a = u * 2 - 1, y = 612 + i * (x.dy || 46) + 62 * v + 10 * a * a * v + (x.point || 0) * (1 - abs(a)) * v * (i === n - 1 ? 1.6 : 1); return hem(D, t + a * w * (1 + .05 * i), y, 40 + 7 * v + i * 2.5 + 5 * G(a, .1) + pouch(t, y) * 1.12); }; F.sheet(S.plate, f, 14, 7, { bone: with_, edge: e, rim: .003, rw: .009, shade: (u, v) => (.55 + .45 * step(0, .45, v)) * lit(.8, i + t)(u, v) }); if (!x.bare) F.studs(e ? S.trim : S.plate, f, [[.1, .3], [.9, .3]], .0048, { bone: with_ }); } };
const elbowWing = (F, D, e, big = 1) => { const q = D.F; F.sheet(S.plate, (u, v) => { const a = mix(-1.3, 2.5, u), r = mix(20, (58 + 8 * cos(a * 4)) * big, v); return D.at(q[0] + 54 + 12 * v, q[1] - sin(a) * r * .8, q[2] + 2 + cos(a) * r * .8); }, 14, 5, { both: true, edge: e, bone: () => [['foreL', .5], ['armL', .5]], c: D.at(...q), rim: .002, rw: .007, shade: lit(.7, 6) }); };
const innerStraps = (F, D, mat) => { for (const v of [.34, .78]) { F.sheet(S.hide, (u, w) => D.fore(v + w * .1, -PI / 2 + (u * 2 - 1) * 1.75, (12.5 + 5 * (1 - v) ** 1.6) * D.U), 18, 3, { both: true, rw: .004, rim: .0012 }); buckle(F, onLimb(D, D.fore, v + .05, -PI / 2, 15 + 5 * (1 - v) ** 1.6, 164, 44), 20, 21, { both: true, mat }); } };
const shaft = (F, D, j) => F.sheet(S.hide, (u, v) => D.shin((mix(1092, 1352, v) - 1010) / 330, u * TAU, 6 * D.U), 28, 14, { wrap: true, both: true, plain: true, bone: j.foot, shade: () => .8 });
const shinStraps = (F, D, mat = S.glow) => { for (const y of [1138, 1284]) { ringed(F, D.shin, (y - 1010) / 330, (y - 989) / 330, 10.5 * D.U); for (const s of [1.62, -1.62]) { const P = onLimb(D, D.shin, (y - 1000) / 330, s, 16, 330, 52); F.sheet(S.hide, area(P, 30, 24), 4, 3, { both: true, rw: .004, rim: .001 }); rivets(F, P, [[-8, 0], [8, 0]], .0042, { both: true }, mat); } } };

/* ==================== 2. heavy: Gravewall ==================== */
/* battered steel; old brass; dark hide; moor-green rags; bone; mail; brass; black bear; dried blood */
const grave = { c: [0x505254, 0x5f4f31, 0x2b201a, 0x2b403d, 0x978a70, 0x484a4c, 0x7d6840, 0x38312d, 0x240e0c], r: [.52, .48, .8, .95, .6, .5, .42, .95, .7], m: [.66, .7, 0, 0, 0, .68, .7, 0, 0], orn: 0, inlay: 0x5a4524, glow: 0, rust: .55 };
const heavy = {
  cap(F, D, j) {
    const { at, U, head } = D; F.bone = 'head'; F.c = at(...D.hc);
    F.sheet(S.plate, (u, v) => { const t = u * TAU - PI; return head(mix(1.57, mix(.3, -.12, step(.6, 1.6, abs(t))), v), t, (13 - 4 * G(Math.hypot(t - .9, mix(1.57, .2, v) - .85), .2)) * U); }, 56, 22, { wrap: true, plain: true, shade: (u, v) => .75 + .35 * fbm(u * 12, v * 7) });
    /* the comb: a riveted strip and plates of bone along it, their tips to the crown */
    F.sheet(S.plate, (u, v) => crown(D, mix(.5, 2.75, v), (u * 2 - 1) * 19, 17 - 2 * abs(u * 2 - 1)), 4, 34, { edge: 0, rw: .005, rim: .0015, shade: (u, v) => .6 + .4 * step(.3, .5, abs(u - .5)) }); for (const s of [-1, 1]) F.studs(S.plate, (u, v) => crown(D, mix(.5, 2.75, v), s * 14 + (u - .5) * 8, 17), seq(9, i => [.5, .06 + i * .11]), .0036);
    for (const [a, l, up] of [[.62, .42, 8], [.98, .5, 12], [1.38, .46, 26], [2.62, -.5, 8], [2.22, -.5, 12], [1.84, -.42, 16]]) F.sheet(S.bone, (u, v) => { const x = u * 2 - 1, w = (17 - 13 * v) * (1 + .35 * sin(v * 9) * (1 - v)); return crown(D, a + l * v, x * w, 19 + 9 * (1 - x * x) + up * v ** 1.6 + 2 * sin(v * 14 + x)); }, 8, 9, { plain: true, tile: 14, shade: (u, v) => mix(.6, 1.05, step(0, .7, v)) * (.75 + .25 * (1 - abs(u * 2 - 1))) });
    /* the brow, drawn up to a point, with the nose bar */
    const top = t => .4 + .36 * Math.max(0, 1 - abs(t) / .62) ** 1.1 - .24 * step(1, 2.4, abs(t)), bot = t => .1 + .05 * G(abs(t) - .42, .2) - .25 * step(1, 2.2, abs(t)), band = (t, e, d = 0) => head(e, t, (18 + 6 * G(t, .08) + d) * U);
    F.sheet(S.plate, (u, v) => { const t = u * TAU - PI; return band(t, mix(top(t), bot(t), v)); }, 72, 9, { wrap: true, edge: 0, rim: .0035, rw: .009, fold: .009, shade: (u, v) => .74 + .28 * step(.3, .46, abs(v - .5)) + .1 * (n3(u * 20, v * 4) - .5) }); F.studs(S.plate, (u, v) => { const t = u * TAU - PI; return band(t, bot(t) + .1 + (v - .5) * .05, 1); }, [.05, .14, .24, .33, .4, .44, .56, .6, .67, .76, .86, .95].map(u => [u, .5]), .0062);
    F.sheet(S.plate, (u, v) => { const [y, w, z] = path([[150, 18, 878], [168, 12, 876], [186, 10.5, 873], [204, 14, 869], [214, 16, 868], [230, 1.5, 871]], v), a = u * 2 - 1; return at(a * w, y, z + 8 * abs(a) ** 1.3); }, 10, 18, { edge: 0, rw: .004, rim: .0014, shade: (u, v) => .78 + .22 * G(u - .5, .2) });
    flame(F, S.glow, (x, y, d = 0) => band(x / 88, .37 - y / 92, d + 1), 58, { up: 1.5, fat: 2.5 });
    /* long cheek plates, a hinge bolt, a skirt over the neck */
    F.sheet(S.plate, (u, v) => { const y0 = mix(196, 160, step(0, .42, u)), y1 = mix(282, 240, u), t = mix(mix(.5, .4, v), 1.62, u); return hang(D, t, mix(y0, y1, v), 11 + 3 * sin(u * PI) + 3 * v * u); }, 18, 18, { both: true, edge: 0, rim: .0032, rw: .009, shade: lit(.72, 2) });
    const ck = (x, y, d = 0) => hang(D, 1 + x / 84, 215 + y, 14.5 + d); gash(F, ck, -14, -8, 34, 2.0, { both: true }); gash(F, ck, 16, 20, 40, 2.1, { both: true }); rivets(F, (x, y, d = 0) => hang(D, 1.5 + x / 84, 160 + y, 18 + d), [[0, 0]], .012, { both: true, nu: 10, up: .5 }, S.plate); rivets(F, (x, y, d = 0) => hang(D, 1 + x / 84, 180 + y, 14 + d), [[-22, 14], [34, -4], [36, 40]], .0045, { both: true }, S.plate);
    F.sheet(S.plate, (u, v) => { const a = u * 2 - 1, t = PI + a * 1.55; return hang(D, t, mix(158, 246 - 12 * a * a, v), 12 + 14 * v * v + 3 * G(a, .05)); }, 34, 9, { edge: 0, rim: .003, rw: .009, shade: lit(.7, 7) }); rivets(F, (x, y, d = 0) => hang(D, PI + x / 88, 200 + y, 17 + d), [[-100, 26], [-60, 28], [60, 28], [100, 26], [-100, -20], [100, -20]], .0052, {}, S.plate);
    const bk = (x, y, d = 0) => hang(D, PI + x / 88, 176 + y, 22 + d); gash(F, bk, -40, 10, 46, 1.2); gash(F, bk, 55, 25, 34, .6); gash(F, (x, y, d = 0) => head(.75 - y / 92, .7 + x / 70, (13.5 + d) * U), 20, 0, 30, 2.2); gash(F, (x, y, d = 0) => head(.7 - y / 92, -.8 + x / 70, (13.5 + d) * U), 0, 0, 36, .9);
    for (const [t, w, l, s] of [[1.75, 17, 74, 1], [-1.75, 17, 80, 4], [2.35, 22, 60, 7], [-2.35, 22, 56, 2], [PI, 30, 58, 9]]) rag(F, (x, y, d = 0) => hang(D, t + x / 92, 232 + y, 8 + d), w, l, s, { bone: p => two('chest', 'head', step(at(0, 312, 0)[1], at(0, 250, 0)[1], p[1])) });
  },
  coat(F, D, j) {
    const { at, U, round, A } = D, y0 = 318, y1 = 548; F.c = at(0, 480, 980); F.bone = j.trunk;
    F.sheet(S.mail, (u, v) => round(u * TAU, mix(298, 612, v), 10), 36, 8, { wrap: true, plain: true, shade: () => .6 });
    /* skirts: mail within, torn hide over it, green rags, then laps of plate */
    F.sheet(S.mail, (u, v) => { const t = u * TAU, y = mix(590, 838, v) + 12 * abs(sin(t * 7)) * step(.9, 1, v); return hem(D, t, y, 15 + 11 * G(y - 632, 26) + 6 * v + 2 * sin(t * 9) * v + pouch(t, y) * .6); }, 52, 11, { wrap: true, open: true, bone: fall(D, j, .88), edge: 0, rim: .001, fold: .004, shade: (u, v) => 1 - .25 * v });
    for (const s of [0, 1]) F.sheet(S.hide, (u, v) => { const t = mix(s ? PI + .1 : .24, s ? TAU - .24 : PI - .1, u), tear = (30 * n3(t * 3.1, 2.2) + 34 * Math.max(0, n3(t * 8, 7.1) - .5)) * step(.7, 1, v), y = mix(600, 884, v) - tear; return hem(D, t, y, 20 + 11 * G(y - 632, 26) + 10 * v + 3 * sin(t * 7) * v + pouch(t, y)); }, 38, 15, { bone: fall(D, j, .86), edge: 2, rw: .01, rim: .002, shade: (u, v) => (.85 + .3 * n3(u * 9, v * 6)) * (1 - .3 * step(.7, 1, v)) });
    for (const [t, w, l, s] of [[.4, 24, 215, 1], [-.44, 22, 190, 5], [PI - .42, 26, 190, 8], [PI + .42, 25, 215, 3]]) rag(F, (x, y, d = 0) => hem(D, t + x / 140, 604 + y, 33 + 5 * y / 200 + d), w, l, s, { bone: fall(D, j, .84) });
    tassets(F, D, j, [[1.0, .36, 3], [1.76, .36, 3]], 0);
    /* breast and back, keeled; the fire of his house beaten out of the steel */
    const on = cuirass(F, D, j, y0, y1, 16); belly(F, D, j, 446, y1 + 10, 21, 0);
    for (const b of [0, 1]) for (const s of [1, -1]) embossed(F, S.plate, on(b, s * .44, 404, 1, s * .1), 104, { nu: 5, shade: () => 1 });
    F.sheet(S.plate, (u, v) => { const a = u * 2 - 1; return round(a * .82, mix(296, 330 + 24 * (1 - abs(a)), v), 22 + 6 * G(a, .08) + 3 * v); }, 26, 7, { bone: 'chest', edge: 0, rim: .003, rw: .009, shade: lit(.74, 8) });
    for (const [x, y, l, r, b] of [[.18, 470, 60, .7, 0], [-.42, 500, 44, 2.3, 0], [.55, 430, 40, -.6, 0], [-.1, 380, 30, 1, 0], [.3, 480, 56, 2.2, 1], [-.5, 420, 44, .7, 1]]) gash(F, on(b, x, y, y > 455 ? 7 : 2), 0, 0, l, r);
    for (const s of [1, -1]) for (const y of [470, 524]) { F.sheet(S.hide, area(onTrunk(D, s * 1.57, y, 25), 74, 17), 6, 3, { rw: .004, rim: .001 }); buckle(F, onTrunk(D, s * 1.42, y, 28), 16, 20); }
    /* fur at the waist, the belt and what hangs from it */
    F.tufts(seq(80, i => { const h = q => n3(i * 3.1, q * 5.3), t = i / 80 * TAU; return [round(t, 566 + 10 * h(1), 21), [sin(t) * .5, .3 - .9 * h(2), cos(t) * .5], .028 + .014 * h(3), .011]; }), { drop: .5 });
    F.sheet(S.hide, (u, v) => round(u * TAU, 574 + 34 * v, 29 + 2 * sin(v * PI)), 60, 4, { wrap: true, rw: .007, rim: .002, fold: .012, shade: () => .95 }); F.band(S.hide, seq(25, (i, q) => { const t = q * TAU; return round(t, 604 + 12 * sin(t + .5), 35); }), .0125, .005, { n: 48, edge: 2 }); buckle(F, onTrunk(D, -.04, 592, 35), 38, 40, { r: .0046 });
    F.sheet(S.hide, (u, v) => round(.34 + (u - .5) * .17 * (v > .88 ? 1 - (v - .88) * 6 : 1), 592 + 118 * v, 41), 4, 9, { bone: j.skirt(.6), rw: .005, rim: .001, fold: .004 }); teeth(F, D, j, [[-.62, 596, 40], [-.78, 600, 30], [.66, 598, 44], [.8, 600, 36], [.93, 602, 42], [2.5, 602, 34], [-2.4, 602, 38]], 46);
    /* arms: mail, steel at the elbow, hide and a splint below */
    F.c = armC(D); F.sheet(S.mail, (u, v) => { const w = mix(-.01, 1.25, v); return armAt(D, w, u * TAU, 8 + 2.5 * sin(v * 22 + cos(u * TAU) * 2) * step(1.2, 1, w) - 4 * step(1.1, 1.2, w)); }, 24, 26, { wrap: true, both: true, plain: true, bone: bend(D), shade: () => .95 });
    joints(F, D, S.mail); elbow(F, D, S.plate, 61, { edge: 0, shade: lit(.72, 1) }); elbowWing(F, D, 0);
    F.bone = 'foreL'; F.sheet(S.hide, (u, v) => D.fore(mix(.24, .98, v), u * TAU, 3.2 * U), 26, 9, { wrap: true, both: true, rw: .006, rim: .0014, shade: () => .9 }); splint(F, D, .2, .92, 4.2, .98, 0, { drop: .03, flare: 1, keel: 1.6 }); for (const v of [.42, .76]) { ringed(F, D.fore, v, v + .09, 5 * U); rivets(F, onLimb(D, D.fore, v + .045, .3, 5.4, 164, 45), [[0, 0]], .004, { both: true }, S.glow); }
    /* shoulders bordered in brass, a guard for the neck, three laps, a strap */
    const c = at(A[0] - 14, A[1] + 20, A[2]); F.bone = 'armL'; ringed(F, (v, t, o) => armAt(D, v, t, o), .66, .74, 14); lames(F, D, 3, 50, 25, 60, 0); const dm = pad(D, 15, 1.12, { low: .02 }); F.sheet(S.plate, dm, 32, 20, { both: true, bone: j.pad, c, edge: 1, rim: .004, rw: .017, shade: lit(.8, 4) }); F.studs(S.plate, dm, [[.2, .74], [.8, .74], [.5, .8]], .0062, { both: true, bone: j.pad, c }); guard(F, D, j, 56, 0);
    F.c = at(0, 480, 980); furRing(F, D, { open: .62, out: 26, len: .042, n: 170 });
  },
  grips(F, D, j) {
    const { at, U, fore, wr } = D; F.bone = 'foreL'; F.c = at((D.elb[0] + wr[0]) / 2, 650, (D.elb[2] + wr[2]) / 2); glove(F, D, S.hide);
    F.sheet(S.hide, (u, v) => fore(mix(.14, 1, v), u * TAU, (8 + 6 * (1 - v) ** 1.6) * U), 28, 12, { wrap: true, both: true, edge: 2, rw: .008, rim: .002, shade: (u, v) => .8 + .3 * n3(u * 6, v * 6) });
    splint(F, D, .05, .5, 15, 1.12, 1, { flare: 12, drop: .13 }); const f = splint(F, D, .19, .97, 17, 1.12, 1, { flare: 8, drop: .13 }); F.studs(S.glow, f, [[.1, .3], [.9, .3], [.1, .8], [.9, .8]], .006, { both: true });
    const P = onLimb(D, fore, .6, PI / 2 + .3, 24, 164, 60); gash(F, P, 4, -14, 40, 2.1, { both: true }); gash(F, P, -40, 16, 30, 2.3, { both: true });
    innerStraps(F, D);
    F.sheet(S.plate, (u, v) => D.hand(mix(-.14, .08, v), u * TAU, (8 + 3 * sin(v * PI)) * U), 24, 4, { wrap: true, both: true, rw: .006, rim: .0015, edge: 0, shade: () => .8 });
    handPlates(F, D, 0, { knuckle: ([x, y, z]) => F.spike(S.bone, at(x, y, z), at(x + 27, y + 13, z), .0098, { both: true, nu: 8, c: at(222, y, z), shade: (u, v) => mix(.6, 1.05, step(0, .5, v)) }) });
  },
  boots(F, D, j) {
    const { at, U, shin, sx, sz } = D, vy = y => (y - 1010) / 330; F.bone = 'shinL'; F.c = at(sx + 2, 1230, sz); shoe(F, D, j, S.hide); shaft(F, D, j);
    const on = greave(F, D, 0); flame(F, S.glow, on(1216, 0, 0), 84, { both: true }); gash(F, on(1170, .5, 1), 0, 0, 40, 2.2, { both: true }); gash(F, on(1290, -.4, 1), 0, 0, 30, 2.3, { both: true });
    F.sheet(S.trim, (u, v) => { const a = u * 2 - 1; return shin(vy(1326 + 13 * v + 11 * (1 - abs(a))), a * 1.36, (17 + 11 * G(a, .1)) * U); }, 22, 2, { both: true, rw: .004, rim: .002 });
    shinStraps(F, D); cop(F, D, 0); sabaton(F, D, j, 0);
  } };

/* ---------- for the two finest sets ---------- */
/* a blade standing up from a place: up and side are directions, bend is where it leans to as it rises. With a core it burns inside; sway makes it a flame, not a feather */
const add = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k], unit = q => { const l = Math.hypot(...q) || 1; return q.map(x => x / l); }, crossed = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function blade(F, D, mat, p, up, side, h, w, o = {}) {
  const Up = unit(up), Sd = unit(side), N = unit(crossed(Up, Sd)), B = o.bend || [0, 0, 0], sw = o.sway || 0, U = D.U, line = v => add(add(add(p, Up, h * v * U), B, h * v * v * U), Sd, sw * h * sin(v * 5.2) * U), wide = v => w * (sw ? (.55 + .75 * v) * (1 - v) ** .7 * 1.35 : (1 - v ** 2.2) * (.75 + .5 * v)), g = { both: o.both ?? true, bone: o.bone, c: add(p, N, -.05) };
  F.sheet(mat, (u, v) => { const a = u * 2 - 1; return add(add(line(v), Sd, a * wide(v) * U), N, (1 - abs(a)) * 3 * (1 - v * .6) * U); }, 6, o.nv || 11, { ...g, plain: true, edge: 0, tile: 9, shade: (u, v) => (.5 + .5 * abs(u * 2 - 1)) * mix(.75, 1.05, v) });
  if (o.core) for (const s of [1, -1]) F.sheet(S.glow, (u, v) => { const q = mix(.06, .72, v), a = u * 2 - 1; return add(add(line(q), Sd, a * wide(q) * .42 * sin(Math.min(1, v * 1.4) * PI * .95 + .1) ** .6 * U), N, ((1 - abs(a * .4)) * 3 * (1 - q * .6) * (s > 0 ? 1 : .2) + s * 1.3) * U); }, 2, 7, { ...g, plain: true, edge: 0, tiny: true, c: add(p, N, -s * .05) });
}
/* a standing collar of plate round the neck, outside the scarf, open at the throat */
const collar = (F, D, o = {}) => F.sheet(S.plate, (u, v) => { const t = mix(o.open ?? .62, TAU - (o.open ?? .62), u), b = G(t - PI, 1), q = (o.wave || 0) * abs(sin((u * (o.n || 6)) * PI)) * (1 - v); return D.round(t, mix((o.y || 268) - 14 * b - q, 330, v), 36 + (o.flare ?? 10) * (1 - v)); }, o.nu || 48, 9, { bone: 'chest', edge: 1, rim: .003, rw: .011, shade: lit(.62, 4) });
/* a close sleeve of dark hide, sewn across, for under the fine plate */
const hideArm = (F, D, mat = S.hide) => { F.c = armC(D); F.sheet(mat, (u, v) => { const w = mix(-.01, 1.9, v); return armAt(D, w, u * TAU, mix(7 + 2.5 * abs(sin(v * 38)), 2, step(1.06, 1.2, w))); }, 22, 34, { wrap: true, both: true, plain: true, bone: bend(D), shade: (u, v) => .6 + .4 * abs(sin(v * 38)) }); joints(F, D, mat); };
/* long skirts of cloth with a woven border, [from, to] in angles, ending in a point or straight */
const cloths = (F, D, j, L, o = {}) => { for (const [a0, b0, y1, pt, both, d = 0] of L) for (const [a, b] of both ? [[a0, b0], [-b0, -a0]] : [[a0, b0]]) F.sheet(S.cloth, (u, v) => { const k = u * 2 - 1, t = mix(a, b, u), y = mix(600, y1 + pt * (1 - abs(k)), v); return hem(D, t, y, 19 + d + 11 * G(y - 632, 26) + 10 * v + 4 * sin(t * 9) * v + pouch(t, y) * .95); }, 22, 18, { bone: fall(D, j, .86), edge: 2, rw: .014, rim: .002, shade: (u, v) => (.85 + .25 * sin(u * 16 + v * 2)) * (1 - .3 * v) }); };

/* ---------- for the stone set and the crowned set ---------- */
/* the skull from the crown (e 1.57) down past the ears: below the cheekbones it drops straight */
const skull = (D, t, e, o) => e >= -.33 ? D.head(e, t, o * D.U) : hang(D, t, 172 - 92 * Math.tan(e), o);
/* how near a place is to a line of places: 1 on it, 0 further off than r */
const nearTo = (L, r) => (x, y) => { let m = 1e9; for (let i = 0; i < L.length - 1; i++) { const [a, b] = L[i], [c, d] = L[i + 1], p = c - a, q = d - b, k = clamp(((x - a) * p + (y - b) * q) / (p * p + q * q || 1)); m = Math.min(m, Math.hypot(x - a - p * k, y - b - q * k)); } return step(r, r * .35, m); };
const most = (...f) => (x, y) => Math.max(...f.map(q => q(x, y)));
/* a cut crystal: a long six-sided stone with a flat table, each facet its own */
function crystal(F, P, w, h, d, o = {}) {
  const R = [[0, -1], [.92, -.36], [.92, .3], [0, 1], [-.92, .3], [-.92, -.36]].map(([x, y]) => [x * w / 2, y * h / 2]), L = [.95, .72, .5, .62, .85, 1], K = .46, q = (F2, sh) => F.sheet(S.glow, F2, 1, 1, { plain: true, edge: 0, tiny: true, ...o, shade: sh });
  R.forEach((a, i) => { const b = R[(i + 1) % 6]; q((u, v) => { const x = mix(a[0], b[0], u), y = mix(a[1], b[1], u), k = mix(1, K, v); return P(x * k, y * k, mix(1, d, v)); }, (u, v) => L[i] * (.7 + .3 * v)); });
  for (const s of [1, -1]) q((u, v) => { const a = R[0], b = R[s > 0 ? 1 : 5], c = R[s > 0 ? 2 : 4], e = R[3], y = v < .5 ? 0 : 1, p = y ? e : a, r = y ? c : b; return P(mix(p[0], r[0], u) * K, mix(p[1], r[1], u) * K, d); }, () => s > 0 ? .8 : .98);
  if (o.set !== 0) F.tube(S.trim, seq(7, (i) => [...P(R[i % 6][0] * 1.1, R[i % 6][1] * 1.08, 1.5), .0034, .0034]), 5, 24, { ...o, shade: () => 1 });
}
/* a plate with a peaked top and a pointed foot over the knee; gives back a way to lay things on it */
const kneeShield = (F, D, e, x = {}) => { const { at } = D, X = 103, z = 986, c = at(X, 1046, z), bone = () => [['shinL', .5], ['legL', .5]], g = (a, y, d) => { const t = a * 1.32, k = (y - 1040) / 60, r = 64 + 8 * Math.max(0, 1 - k * k) + 6 * step(0, -1.2, k); return at(X + sin(t) * r, y, z - cos(t) * (r + 7 + 8 * (1 - abs(a))) - 2 - 0 * d + 0) .map((q, i) => i === 2 ? q + d * D.U : i === 0 ? q + d * D.U * sin(t) : q); };
  const y0 = a => 1000 - 56 * (1 - abs(a)) ** .9, y1 = a => 1082 + 40 * (1 - abs(a)) ** .9; F.sheet(S.plate, (u, v) => { const a = u * 2 - 1; return g(a, mix(y0(a), y1(a), v), 0); }, 22, 16, { both: true, bone, c, edge: e, rim: .004, rw: x.rw || .009, shade: x.shade || lit(.6, 2), mark: x.mark });
  return { P: (p, q, d = 0) => g(p / 82, 1040 + q, d), bone, c }; };
/* cloth torn to points along its foot: how much is gone at u */
const torn = (u, n, s) => { const k = u * n + s, i = Math.floor(k), f = k - i, h = q => n3(q * 7.31 + s, 3.7 + s); return mix(h(i), h(i + 1), f) * .5 + abs(f - .5 - .2 * (h(i + .5) - .5)) * (.5 + 1.1 * h(i + .3)); };

/* ==================== 3. rare: Cragborn ==================== */
/* black stone, pale where it is chipped; worn iron; dark hide; burnt hide; horn; mail; fire; fur; and for `dark` the pale canvas of the straps */
const crag = { c: [0x47464b, 0x5c5a5a, 0x33271f, 0x2b221d, 0xa68b62, 0x4a4a4e, 0xff6a1c, 0x2a2320, 0xa08e6c], r: [.5, .5, .78, .92, .62, .5, .4, .95, .86], m: [.42, .6, 0, 0, 0, .6, 0, 0, 0], orn: 0, inlay: 0xff6a1c, glow: 1, stone: 2.5, calm: 1 };
const slate = (k = .62, s = 0) => (u, v) => mix(k, 1, step(.085, .015, Math.min(u, 1 - u, v, 1 - v))) * (.84 + .3 * fbm(u * 6 + s, v * 6));
/* a horn with its rings, thick and pale at the foot and dark towards the tip */
const horn = (F, L, nu, nv, o = {}) => F.tube(S.bone, L, nu, nv, { roll: true, tile: 9, bump: (a, v) => .075 * abs(sin(v * (o.rings || 74))) * step(.97, .6, v) + .05 * (n3(a * 2, v * 18) - .5), shade: (u, v) => (.72 + .3 * abs(sin(v * (o.rings || 74)))) * mix(1, .62, step(.6, 1, v)) * mix(.62, 1, step(0, .1, v)), ...o });
const rare = {
  cap(F, D, j) {
    const { at, U } = D; F.bone = 'head'; F.c = at(...D.hc);
    /* the stone skull with a keel over the brow; its front edge is cut out over each eye, its back runs down to the nape */
    const brow = t => mix(.02, .15, step(.1, .52, abs(t))) - .13 * step(.52, .92, abs(t)), foot = t => mix(brow(t), -.62, step(.9, 1.02, abs(t))), out = (t, e) => 13 + (10 * Math.max(0, 1 - abs(t) / .42) + 5 * Math.max(0, 1 - abs(t) / .9)) * step(1.45, .5, e) + 5 * G(e - .2, .14) * step(1.2, .8, abs(t)) + 4 * G(abs(t) - PI, .12);
    const fire = most(nearTo([[.24, .12], [.3, .34], [.42, .5], [.36, .72]], .2), nearTo([[.42, .5], [.62, .62]], .16), nearTo([[2.2, .2], [2.5, .5], [2.75, .4]], .2)), S1 = (t, e, d = 0) => skull(D, t, e, out(t, e) + d);
    F.sheet(S.plate, (u, v) => { const t = u * TAU - PI, x = abs(t) < .02 ? .02 : t; return S1(x, mix(1.57, foot(x), v)); }, 96, 34, { wrap: true, open: true, rim: .003, rw: .009, shade: (u, v) => { const t = u * TAU - PI; return (.72 + .28 * fbm(u * 14, v * 7)) * (1 + .4 * G(t, .035) * step(.1, .4, v)) * mix(1, 1.25, step(.95, 1, v)); }, mark: (u, v) => { const t = u * TAU - PI; return .85 * fire(abs(t), mix(1.57, foot(t), v)); } });
    /* the nose bar comes out of the brow */
    F.sheet(S.plate, (u, v) => { const [y, w, z] = path([[118, 30, 878], [142, 24, 872], [164, 15, 868], [186, 12, 863], [206, 15, 858], [222, 12, 859], [240, 1.5, 864]], v), a = u * 2 - 1; return at(a * w, y, z + 13 * abs(a) ** 1.1); }, 10, 22, { rw: .005, rim: .0015, shade: (u, v) => mix(.7, 1, G(u - .5, .14)) });
    /* fire along the inside of the eye holes */
    for (const s of [1, -1]) F.tube(S.glow, seq(11, (i, q) => { const t = s * mix(.13, .95, q); return [...S1(t, brow(t) - .012, -5), .0044 * sin(.25 + q * 2.6), .003]; }), 5, 22, { tiny: true, shade: (u, v) => .95 - .3 * v });
    /* long cheek plates, straight down in front and cut to a point */
    F.sheet(S.plate, (u, v) => { const k = 1 - u, y0 = mix(200, 172, step(0, .5, u)), y1 = 306 - 60 * u ** .8, t = mix(mix(.43, .33, v), 1.42, u); return hang(D, t, mix(y0, y1, v), 13 + 5 * sin(u * PI) + 3 * v * u + 4 * k); }, 18, 22, { both: true, rim: .004, rw: .0085, shade: slate(.62, 2) });
    F.tube(S.glow, seq(9, (i, q) => [...hang(D, mix(.52, 1.12, q), mix(202, 178, q), 9), .003 * sin(.3 + q * 2.5), .0024]), 5, 14, { both: true, tiny: true, shade: () => .55 });
    F.sheet(S.plate, (u, v) => hang(D, mix(1.2, 1.78, u), mix(166 + 12 * abs(u * 2 - 1), 262 - 22 * abs(u * 2 - 1), v), 21 + 3 * v), 7, 12, { both: true, rim: .003, rw: .008, shade: slate(.6, 5) });
    /* a flared neck guard, and burnt hide hanging in rags below it */
    F.sheet(S.plate, (u, v) => { const a = u * 2 - 1, t = PI + a * 1.42; return hang(D, t, mix(222, 258, v), 15 + 17 * v * v); }, 40, 7, { rim: .0035, rw: .008, shade: slate(.7, 7) });
    F.sheet(S.cloth, (u, v) => { const a = u * 2 - 1, t = PI + a * 2.2, y = mix(246, 372 - 26 * abs(a) - 74 * torn(u, 11, 1.3), v); return hang(D, t, y, 14 + 42 * sin(Math.min(1, v * 1.25) * PI / 2) - 12 * step(.7, 1, v) + 5 * sin(t * 9) * v); }, 88, 14, { plain: true, tile: 9, mark: (u, v) => .45 * v * v * step(.7, .45, abs(u * 2 - 1)), bone: p => two('chest', 'head', step(at(0, 340, 0)[1], at(0, 262, 0)[1], p[1])), shade: (u, v) => (.7 + .4 * sin(u * 41 + 1)) * (1 - .3 * v) + .15 });
    /* the horns: up out of the temples, round and down past the jaw, the tips turned out */
    const q = D.head(.62, 1.18, 4 * U), k = U, H = [[-14, -8, 0, 31], [6, 6, 2, 31], [32, 24, 10, 29.5], [60, 25, 20, 27.5], [82, 2, 28, 25], [91, -34, 26, 22], [86, -70, 14, 18.5], [80, -96, -4, 14.5], [90, -110, -16, 10.5], [110, -100, -22, 6.4], [126, -78, -24, .8]];
    horn(F, H.map(([a, b, c, w]) => [q[0] + a * k, q[1] + b * k, q[2] - c * k, w * k]), 14, 88, { both: true, side: [0, 0, 1] });
    F.tube(S.hide, [[q[0] - .016, q[1] - .012, q[2], .05], [q[0] - .002, q[1] - .001, q[2], .0465], [q[0] + .012, q[1] + .009, q[2], .038]], 16, 4, { both: true, shade: () => .7 });
  },
  coat(F, D, j) {
    const { at, U, round, A } = D; F.c = at(0, 480, 980); F.bone = j.trunk;
    /* the back of cracked stone; the ribs; and over them two breast plates with fire between */
    const broad = y => Math.max(wideAt(y), mix(.96, 1.14, step(320, 430, y))), hemF = a => 472 + 56 * step(.1, .78, abs(a)) - 26 * step(.8, 1, abs(a)), hemB = a => 500 + 40 * step(.15, .8, abs(a)) - 26 * step(.82, 1, abs(a));
    const backFire = most(nearTo([[-62, 330], [-40, 372], [-52, 410], [-28, 446], [-50, 486]], 20), nearTo([[-28, 446], [2, 470], [0, 430]], 17), nearTo([[58, 350], [36, 392], [64, 432], [40, 480]], 20), nearTo([[64, 432], [98, 446]], 16), nearTo([[-52, 410], [-98, 392]], 16), nearTo([[2, 470], [20, 508]], 15));
    F.sheet(S.plate, (u, v) => { const a = u * 2 - 1, y = mix(300 + 6 * a * a, hemB(a), v); return round(PI + a * broad(y), y, 18 + 6 * G(abs(a) - .42, .26) * G(v - .35, .24) - 4 * G(a, .08)); }, 46, 28, { rim: .0045, rw: .011, shade: slate(.62, 1), mark: (u, v) => { const a = u * 2 - 1, y = mix(300, hemB(a), v); return backFire(a * broad(y) * 128, y); } });
    const ribFire = nearTo([[52, 486], [66, 500], [82, 492]], 26), ribs = (t, y, d = 0) => round(t, y, 16 + 3 * sin((y - 430) / 30) + d);
    F.sheet(S.plate, (u, v) => { const a = u * 2 - 1, y = mix(424, hemF(a), v); return ribs(a * wideAt(y), y); }, 44, 14, { rim: .0045, rw: .01, shade: slate(.6, 3), mark: (u, v) => { const a = u * 2 - 1, y = mix(424, hemF(a), v); return ribFire(abs(a * wideAt(y) * 128), y); } });
    const pecO = (a, v) => 20 + 15 * sin(clamp(v) * PI) ** .7 * sin(clamp(.12 + a * .9) * PI) ** .7, pecFire = most(nearTo([[4, 330], [8, 460]], 11), nearTo([[60, 336], [40, 350], [8, 356]], 13), nearTo([[8, 446], [38, 452], [62, 440]], 12)), pecY = (a, v) => mix(318 + 16 * step(.2, 0, a) - 8 * step(.4, 1, a), 452 + 8 * sin(a * PI) - 26 * step(.6, 1, a) + 10 * step(.25, 0, a), v);
    for (const s of [1, -1]) F.sheet(S.plate, (u, v) => { const y = pecY(u, v); return round(s * mix(.032, broad(y), u), y, pecO(u, v)); }, 24, 22, { rim: .0045, rw: .011, shade: slate(.62, 5 + s), mark: (u, v) => { const y = pecY(u, v); return pecFire(mix(.032, broad(y), u) * 128, y); } });
    F.tube(S.glow, seq(12, (i, q) => [...round(.018 * sin(i * 2.4), mix(334, 470, q), 19 + 2 * sin(q * PI)), .0062 * (.55 + .45 * sin(q * PI) + (i === 10 ? .3 : 0)), .003]), 5, 26, { tiny: true, shade: (u, v) => .75 + .25 * sin(v * 9) });
    F.sheet(S.hide, (u, v) => round(u * TAU, mix(296, 330, v), 13), 40, 4, { wrap: true, plain: true, bone: 'chest', shade: () => .55 });
    F.tube(S.trim, seq(41, (i, q) => { const t = q * TAU; return [...round(t, 304 + 22 * G(cos(t) - 1, .5), 20), .0056, .005]; }), 6, 60, { bone: 'chest', shade: () => .8 });
    /* two dark braces and the belt; the pale straps over all */
    const over = (y, b) => mix(27, 9, step(b ? 505 : 486, b ? 545 : 530, y)) + 8 * G(y - 392, 44) * (b ? .2 : 1);
    for (const b of [0, 1]) for (const s of [1, -1]) F.band(S.hide, seq(7, (i, q) => round(b * PI + s * mix(.62, .4, q), mix(484, 590, q), 6 + 7 * q)), .014, .004, { n: 14, edge: 2, shade: () => .85 });
    F.sheet(S.hide, (u, v) => round(u * TAU, 572 + 38 * v, 15 + 3 * sin(v * PI)), 60, 4, { wrap: true, rw: .007, rim: .0025, fold: .008, edge: 2, shade: (u, v) => .8 + .3 * n3(u * 15, v * 3) });
    const strap = (b, L, n) => F.band(S.dark, L.map(([x, y]) => { const p = round(b * PI + (b ? -1 : 1) * x / 128, y, over(y, b)); return p; }), .0185, .005, { n: n * 3, edge: 2, shade: (u, v) => .82 + .3 * n3(v * 13, u * 2, n) });
    const lineF = [[-104, 316], [-82, 350], [-56, 388], [-32, 420]], lineB = [[104, 316], [78, 344], [44, 376], [12, 404]];
    strap(0, lineF, 5); strap(0, [[-36, 414], [-8, 456], [22, 500], [50, 540], [76, 580], [86, 606]], 7); strap(0, [[-28, 420], [14, 402], [58, 382], [108, 356]], 6);
    strap(1, lineB.map(([x, y]) => [-x, y]), 5); strap(1, [[2, 398], [24, 440], [48, 490], [70, 540], [88, 606]].map(([x, y]) => [-x * -1, y]), 7); strap(1, [[14, 396], [50, 372], [104, 340]], 5);
    { const P = (b, x, y, d, r) => (p, q, e = 0) => round(b * PI + (b ? -1 : 1) * (x + p * cos(r) - q * sin(r)) / 128, y + p * sin(r) + q * cos(r), d + e); buckle(F, P(0, -32, 422, 41, .95), 44, 34, { mat: S.trim, r: .0042 }); rivets(F, P(0, -60, 384, 39, .95), [[0, 0]], .006); rivets(F, P(0, -16, 446, 37, .95), [[0, 0]], .006); rivets(F, P(0, -8, 412, 41, -.35), [[0, 0]], .006); rivets(F, P(0, 84, 598, 22, 1), [[0, -14], [0, 6]], .0062);
      const R = P(1, 6, 402, 33, 0); F.tube(S.trim, seq(13, (i, q) => [...R(cos(q * TAU) * 17, sin(q * TAU) * 17, 0), .0048, .0048]), 7, 24, { shade: () => 1 }); rivets(F, P(1, -22, 384, 34, 0), [[0, 0]], .006); rivets(F, P(1, 32, 384, 34, 0), [[0, 0]], .006); rivets(F, P(1, 14, 426, 32, 0), [[0, 0]], .006); }
    /* arms: a strap under the laps; below it his own arms and bracers */
    F.c = armC(D); F.bone = 'armL'; F.sheet(S.hide, (u, v) => armAt(D, mix(-.01, .36, v), u * TAU, 6 + 2 * sin(v * PI)), 24, 9, { wrap: true, both: true, edge: 2, rw: .007, rim: .002, shade: (u, v) => .6 + .25 * n3(u * 7, v * 5) }); ringed(F, (v, t, o) => armAt(D, v, t, o), .58, .68, 7);
    /* shoulders: a great slab drawn out to a point, laps of stone under it, and a blade of stone beside the neck */
    const c = at(A[0] - 14, A[1] + 20, A[2]); F.bone = 'armL'; lames(F, D, 2, 58, 27, 58, 0, { point: 16 });
    const lap2 = pad(D, 7, 1.1, { low: -.22, out: 10 }); F.sheet(S.plate, (u, v) => { const p = lap2(u, v), a = u * 2 - 1, k = Math.max(0, 1 - abs(a) / .55) * step(.7, 1, v); return [p[0] + 16 * k * U, p[1] + 6 * k * U, p[2]]; }, 26, 16, { both: true, bone: p => two('armL', 'chest', .3), c, rim: .0045, rw: .011, shade: slate(.6, 4) });
    const top = pad(D, 17, 1.14, { low: .3, out: 6, top: 2.2 }), slab2 = (u, v) => { const p = top(u, v), a = u * 2 - 1, k = Math.max(0, 1 - abs(a) / .62) ** 1.15 * Math.max(0, 1 - abs(v - .74) / .4) ** 1.1, e = Math.max(0, 1 - abs(abs(a) - .62) / .3) * step(.6, 1, v); return [p[0] + (60 * k - 4 * e) * U, p[1] + (54 * k - 30 * e) * U, p[2] - 4 * k * U]; };
    F.sheet(S.plate, slab2, 40, 26, { both: true, bone: j.pad, c, rim: .005, rw: .012, shade: slate(.62, 6), mark: (u, v) => .8 * most(nearTo([[.18, .8], [.26, .5], [.4, .3]], .1), nearTo([[.82, .82], [.74, .5], [.6, .28]], .1))(u, v) });
    F.sheet(S.plate, (u, v) => { const a = u * 2 - 1, h = 30 + 78 * Math.max(0, 1 - abs(a + .1)) ** 1.2; return at(A[0] - 62 + 10 * v + 12 * v * v + a * a * 16, A[1] - 58 - h * v, A[2] + 2 + a * mix(70, 40, v)); }, 20, 12, { both: true, bone: j.pad, c: at(60, 330, 1000), rim: .004, rw: .01, shade: slate(.65, 8), mark: (u, v) => .7 * step(.3, 0, v) });
  },
  grips(F, D, j) {
    const { at, U, fore, wr } = D; F.bone = 'foreL'; F.c = at((D.elb[0] + wr[0]) / 2, 650, (D.elb[2] + wr[2]) / 2); glove(F, D, S.hide, 3);
    F.sheet(S.hide, (u, v) => fore(mix(.12, 1, v), u * TAU, (8 + 8 * (1 - v) ** 1.6 + 1.5 * sin(v * 17 + cos(u * TAU)) * step(.6, .9, v)) * U), 28, 14, { wrap: true, both: true, edge: 2, rw: .008, rim: .003, shade: (u, v) => .75 + .35 * n3(u * 6, v * 6) }); innerStraps(F, D, S.trim);
    /* one long slab from the wrist to past the elbow, split by fire */
    const F1 = (u, v) => { const a = u * 2 - 1, t = .03 + .2 * abs(a - .25) ** 1.1; return fore(mix(t, .97 + .04 * (1 - abs(a)), v), PI / 2 + a * 1.3, (17 + 13 * (1 - v) ** 1.5 + 5 * Math.max(0, 1 - abs(a) / .6) + 3 * step(.85, 1, v)) * U); }, line = most(nearTo([[.72, .06], [.58, .24], [.64, .4], [.46, .56], [.55, .74], [.44, .96]], .11), nearTo([[.46, .56], [.24, .48], [.12, .3]], .08), nearTo([[.55, .74], [.8, .84]], .08));
    F.sheet(S.plate, F1, 26, 28, { both: true, rim: .0045, rw: .009, shade: slate(.62, 2), mark: line }); rivets(F, (x, y, d = 0) => { const p = F1(.5 + x / 100, .5 + y / 100); return p; }, [[-42, -28], [42, -30], [-42, 40], [42, 40]], .005, { both: true });
    F.sheet(S.hide, (u, v) => D.hand(mix(-.12, .06, v), u * TAU, (8 + 3 * sin(v * PI)) * U), 24, 4, { wrap: true, both: true, rw: .006, rim: .0015, edge: 2, shade: () => .7 });
    /* a plate on the back of the hand, a claw on each knuckle, one at the thumb */
    F.sheet(S.plate, (u, v) => { const a = u * 2 - 1; return D.hand(mix(.0, .72 + .05 * (1 - abs(a)), v), PI / 2 + a * mix(1.0, 1.24, v), (12 + 4 * Math.max(0, 1 - abs(a) / .5) + 3 * v) * U); }, 14, 12, { both: true, rim: .0035, rw: .008, c: at(wr[0] - 18, wr[1] + 40, wr[2] - 10), shade: slate(.62, 9) });
    for (const f of fingers(D)) { const [x, y] = f.P[0]; F.spike(S.bone, at(x + 9, y - 8, f.z), at(x + 22, y + 30, f.z), .0128, { both: true, nu: 9, nv: 8, bend: [.012, 0, 0], c: at(222, y, f.z), shade: (u, v) => mix(.62, 1.05, step(0, .35, v)) }); } F.spike(S.bone, at(238, 768, 938), at(222, 800, 912), .0115, { both: true, nu: 8, bend: [.004, 0, .008], shade: () => .95 });
  },
  boots(F, D, j) {
    const { at, U, shin, foot, sx, sz } = D, vy = y => (y - 1010) / 330; F.bone = 'shinL'; F.c = at(sx + 2, 1230, sz); shoe(F, D, j, S.hide, { g: 2 }); shaft(F, D, j);
    /* one stone shin and one stone calf, fire in the seam between them, a flared foot */
    const fr = (u, v) => { const a = u * 2 - 1, y = mix(1096, 1336 + 14 * (1 - abs(a)), v); return shin(vy(y), a * mix(1.62, 1.5, v), (13 + 10 * Math.max(0, 1 - abs(a) / .5) + 7 * step(.86, 1, v)) * U); };
    F.sheet(S.plate, fr, 26, 28, { both: true, rim: .004, rw: .009, shade: slate(.62, 3), mark: (u, v) => .55 * step(.16, .02, Math.min(u, 1 - u)) * step(1, .8, v) });
    F.sheet(S.plate, (u, v) => { const a = u * 2 - 1; return shin(vy(mix(1100, 1328, v)), PI + a * 1.5, (12 + 5 * sin(v * PI) + 3 * (1 - abs(a)) + 7 * step(.86, 1, v)) * U); }, 22, 22, { both: true, rim: .004, rw: .009, shade: slate(.62, 11), mark: (u, v) => .9 * step(.2, .04, Math.min(u, 1 - u)) * step(.02, .2, v) * step(1, .8, v) });
    for (const s of [1.6, -1.6]) F.tube(S.glow, seq(9, (i, q) => [...shin(vy(mix(1150, 1318, q)), s + .03 * sin(i * 2.3), 13.5 * U), .0034 * (.5 + .5 * abs(sin(i * 1.9))), .0026]), 5, 16, { both: true, tiny: true, shade: () => .7 });
    F.sheet(S.hide, (u, v) => shin(vy(mix(1090, 1122, v)), u * TAU, 20 * U), 28, 3, { wrap: true, both: true, edge: 2, rw: .006, rim: .002, shade: () => .9 });
    const { P, bone, c } = kneeShield(F, D, 0, { rw: .01, shade: slate(.64, 6) }); void P;
    horn(F, [[156, 1086, 990, 17], [172, 1078, 992, 16.5], [186, 1056, 992, 14.5], [195, 1026, 988, 11], [196, 996, 984, 6.5], [192, 966, 982, .8]].map(([x, y, z, r]) => [...at(x, y, z), r * U]), 10, 30, { both: true, bone, c, rings: 24, side: [0, 0, 1] }); F.tube(S.hide, [[146, 1090, 990, 21], [156, 1086, 990, 20.5], [166, 1080, 991, 18.5]].map(([x, y, z, r]) => [...at(x, y, z), r * U]), 12, 3, { both: true, bone, c, side: [0, 0, 1], shade: () => .8 });
    /* two laps of stone over the ankle; the toe is plain worn hide */
    for (const i of [1, 0]) F.sheet(S.plate, (u, v) => { const a = u * 2 - 1; return foot(mix(.3, .46, i) + .17 * v + .03 * (1 - abs(a)) * v, a * 1.55, (11 + 5 * v - i * 2 + 4 * Math.max(0, 1 - abs(a) / .5)) * U); }, 18, 6, { both: true, bone: j.foot, rim: .003, rw: .007, c: at(D.fx(940), 1395, 940), shade: slate(.62, i) });
  } };

/* ==================== 4. epic: The Drowned Crown ==================== */
/* black steel; old gold; brown hide; sea-green cloth; pale gold; mail; teal light; fur; black */
const drown = { c: [0x46474d, 0x86673a, 0x33251d, 0x1d4144, 0x8a6a3a, 0x3a3b40, 0x1fd6bb, 0x222222, 0x030506], r: [.4, .42, .7, .93, .4, .4, .22, .95, .9], m: [.68, .8, 0, 0, .8, .72, 0, 0, 0], orn: 1, inlay: 0x1fd6bb, glow: 1, calm: 1 };
/* a spike of the crown: broad where it stands, drawn in, a barb, then a long point. h high, w half wide, k leans the tip */
const spire = (F, D, p, up, sd, h, w, o = {}) => { const Up = unit(up), at = (v, x = 0) => add(add(p, Up, h * v * D.U), o.bend || [0, 0, 0], (v * v) * h * D.U).map((q, i) => q + sd[i] * x * D.U), row = L => L.map(([v, r, x = 0]) => [...at(v, x), r * w * D.U, r * w * .62 * D.U]); F.tube(S.trim, row(o.kite ? [[0, .9], [.08, .8], [.2, .62], [.3, .95], [.36, 1], [.5, .72], [.75, .34], [1, .02]] : [[0, 1.5], [.1, 1], [.3, .66], [.44, .72], [.47, 1.0], [.5, .8], [.62, .62], [.8, .4, w * .16], [1, .03]]), 8, 22, { pow: 1.15, side: sd, both: o.both ?? true, bone: 'head', tile: 9, shade: (u, v) => mix(.72, 1, v) * (.75 + .25 * abs(cos(u * TAU))) }); };
/* a curl of gold on a surface: a line of places, thick in the middle */
const curl = (F, P, L, r = .005, o = {}) => F.tube(S.trim, L.map(([x, y], i) => { const q = i / (L.length - 1), k = r * (.22 + .78 * sin(clamp(.12 + q * .86) * PI)); return [...P(x, y, 1.5), k, k * .7]; }), 6, L.length * 5, { ...o, tile: 9 });
const vein = (F, P, L, r = .0026, o = {}) => F.tube(S.glow, L.map(([x, y], i) => [...P(x, y, .4), r * (i && i < L.length - 1 ? 1 : .3), r * .55]), 5, L.length * 4, { ...o, tiny: true, shade: (u, v) => .55 + .4 * sin(v * PI) });
const drowned = {
  cap(F, D, j) {
    const { at, U, head } = D; F.bone = 'head'; F.c = at(...D.hc); const brow = t => mix(-.06, .1, step(.06, .5, abs(t))) - .04 * step(.6, .95, abs(t)), foot = t => mix(brow(t), -.8, step(.94, 1.04, abs(t))), out = (t, e) => 13 + 5 * G(t, .1) * step(1.4, .6, e) + 7 * step(-.35, -.8, e) ** 2;
    /* a black skull with raised seams, open at the eyes, flared at the nape */
    F.sheet(S.plate, (u, v) => { const t = u * TAU - PI, e = mix(1.57, foot(t), v); return skull(D, t, e, out(t, e)); }, 96, 34, { wrap: true, open: true, edge: 1, rim: .0035, rw: .009, shade: (u, v) => { const t = u * TAU - PI; return (.62 + .34 * fbm(u * 16, v * 8)) * (1 - .4 * G(abs(abs(t) - .9), .02) * step(.5, .3, v)); } });
    for (const t of [.45, 1.0, 2.14, 2.7]) F.tube(S.plate, seq(7, (i, q) => [...head(mix(1.35, .6, q), t, 13.5 * U), .0034, .003]), 5, 10, { both: true, shade: () => 1 });
    /* nothing to be seen inside but the dark, and two eyes */
    F.sheet(S.dark, (u, v) => hang(D, (u * 2 - 1) * 1.1, mix(128, 296, v), 5), 16, 14, { plain: true, shade: () => .3 });
    for (const s of [1, -1]) { F.sheet(S.glow, (u, v) => { const q = u, t = s * mix(.13, .62, q), w = sin(clamp(q * .96 + .04) ** .8 * PI) ** .8, y = 177 - 11 * q + (v - .5) * 15 * w; return hang(D, t, y, 8.5 + 1.5 * sin(v * PI)); }, 10, 4, { plain: true, shade: (u, v) => .55 + .45 * sin(v * PI) }); }
    /* the visor: two halves with a slot between them, bordered broadly in gold */
    const vis = (u, v) => { const y0 = mix(194, 166, step(0, .8, u)), y1 = 304 - 58 * u ** .75, t = mix(mix(.2, .17, v), 1.56, u); return hang(D, t, mix(y0, y1, v), 14 + 5 * Math.max(0, 1 - u / .5) + 3 * sin(u * PI) + 5 * v * u); };
    F.sheet(S.plate, vis, 26, 24, { both: true, edge: 1, rim: .004, rw: .0085, shade: lit(.62, 2) }); F.sheet(S.trim, (u, v) => { const p = vis(u * mix(.34, .12, v ** .7) + .02 + .5 * u * step(.12, 0, v), mix(.035, .9, v)), n = unit([p[0], 0, p[2] - at(0, 0, 985)[2]]); return add(p, n, .003); }, 8, 22, { both: true, edge: 1, rim: .0016, rw: .005, shade: (u, v) => .7 + .3 * step(.2, .45, abs(u - .5)) });
    { const P = (x, y, d = 0) => { const p = vis(x, y); return add(p, unit([p[0], 0, p[2] - at(0, 0, 985)[2]]), (4.5 + d) * U); }; curl(F, P, [[.12, .14], [.26, .16], [.24, .3], [.1, .3], [.12, .2]], .0034, { both: true }); curl(F, P, [[.1, .4], [.17, .46], [.12, .6], [.07, .7]], .003, { both: true }); }
    for (const [x, y, l, r] of [[30, 6, 44, 1.9], [46, 20, 30, 1.2]]) gash(F, (p, q, d = 0) => hang(D, .75 + p / 84, 215 + q, 19 + d), x, y, l, r, { both: true });
    /* the crown: a gold ring, scooped between its spikes, drawn down in front between the eyes */
    const SP = [[0, 150, 22, 1], [.56, 84, 14], [1.12, 126, 16], [1.72, 80, 14], [2.3, 114, 15.5], [2.78, 78, 14], [PI, 94, 18]], near = t => Math.min(...SP.map(q => abs(abs(t) - q[0]))), ring = (t, e, d = 0) => { const p = head(e, t, (19 + 5 * Math.max(0, 1 - abs(t) / .4) + d) * U); return p; }, rt = t => .56 + .16 * step(.24, .02, near(t)) ** 1.3 + .05 * G(t, .2), rb = t => .3 - .3 * Math.max(0, 1 - abs(t) / .3) ** 1.2 - .06 * step(.18, 0, near(t));
    F.sheet(S.trim, (u, v) => { const t = u * TAU - PI, e = mix(rt(t), rb(t), v); return ring(t, e, 3 * sin(v * PI) + 3 * step(.25, 0, v)); }, 130, 9, { wrap: true, edge: 1, rim: .003, rw: .007, fold: .012, shade: (u, v) => .68 + .32 * step(.25, .48, abs(v - .5)) });
    for (const [t, h, w, k] of SP) spire(F, D, ring(t, rt(t) - .07, 2), [sin(t) * .1, 1, cos(t) * .1], [cos(t), 0, -sin(t)], h, w, { both: t > 0 && t < 3, kite: k, bend: [sin(t) * .06, 0, cos(t) * .06 - .05] });
    crystal(F, (x, y, d = 0) => ring(x / 88, .42 - y / 92, 6 + d), 17, 30, 7);
    /* gold along the nape, with a point */
    F.sheet(S.trim, (u, v) => { const a = u * 2 - 1, t = PI + a * .62; return skull(D, t, mix(-.52 - .06 * abs(a) + .2 * Math.max(0, 1 - abs(a) / .3) ** 1.5 + .05 * abs(sin(a * 9)), -.72, v), 20 + 3 * v); }, 34, 5, { edge: 1, rim: .002, rw: .005 });
    /* a torn sea-green cloth round the neck */
    F.sheet(S.cloth, (u, v) => { const a = u * 2 - 1, t = PI + a * 2.5, y = mix(242, 392 - 40 * step(.3, .8, abs(a)) - 74 * torn(u, 13, 2.1), v), f = 7 * sin(t * 8 + v) * v; return hang(D, t, y, 14 + 48 * sin(Math.min(1, v * 1.25) * PI / 2) - 10 * step(.7, 1, v) + f); }, 100, 16, { plain: true, tile: 9, mark: (u, v) => .45 * v * v * step(.7, .45, abs(u * 2 - 1)), bone: p => two('chest', 'head', step(at(0, 345, 0)[1], at(0, 262, 0)[1], p[1])), shade: (u, v) => (.72 + .3 * sin((PI + (u * 2 - 1) * 2.5) * 8 + v)) * (1 - .35 * step(.5, 1, v)) });
  },
  coat(F, D, j) {
    const { at, U, round, A } = D; F.c = at(0, 480, 980); F.bone = j.trunk;
    F.sheet(S.hide, (u, v) => round(u * TAU, mix(298, 612, v), 9), 48, 12, { wrap: true, plain: true, shade: () => .45 });
    /* the breast: beaten into muscle, teal light in every groove */
    const g2 = (x, y, a, b, r, s) => Math.exp(-(((x - a) / r) ** 2 + ((y - b) / s) ** 2)), rel = (x, y) => { const X = abs(x); let h = 16 * clamp(1.35 * g2(X, y, 54, 392, 46, 42)) * step(456, 434, y - 16 * (X / 100) ** 2 * -1 + 0) ; for (const [b, k] of [[468, 1], [503, .95], [537, .8]]) h = Math.max(h, 9 * k * clamp(1.5 * g2(X, y, 25, b, 21, 16))); for (const [a, b] of [[74, 462], [80, 492], [86, 440]]) h = Math.max(h, 8 * clamp(1.4 * g2(X, y + (X - a) * .45, a, b, 26, 13))); return h; };
    const front = (x, y, d = 0) => round(x / 128, y, 16 + rel(x, y) + d), yF = (a, v) => mix(316 + 10 * (1 - abs(a)) ** 3, 566, v);
    F.sheet(S.plate, (u, v) => { const a = u * 2 - 1, y = yF(a, v); return front(a * wideAt(y) * 128, y); }, 66, 50, { edge: 0, rim: .003, rw: .009, shade: (u, v) => { const a = u * 2 - 1, y = yF(a, v), r = rel(a * wideAt(y) * 128, y); return (.4 + .6 * step(1, 9, r)) * (.82 + .3 * fbm(u * 9, v * 11)); } });
    const V = L => { for (const s of [1, -1]) vein(F, front, L.map(([x, y]) => [x * s, y]), .0029); }; [[[26, 352], [46, 362], [58, 350], [80, 338]], [[34, 398], [58, 396], [70, 384], [96, 374]], [[16, 448], [44, 440], [76, 432], [106, 408]], [[34, 474], [56, 462], [82, 452], [114, 430]], [[50, 494], [72, 484], [98, 470]], [[2, 452], [24, 452], [46, 474], [52, 504], [46, 534], [38, 556]], [[2, 486], [24, 484], [48, 490]], [[2, 520], [26, 522], [50, 516]]].forEach(V); vein(F, front, [[0, 446], [2, 480], [-1, 520], [0, 556]], .0033);
    /* the crystal over the heart, held in gold thorns */
    const H = (x, y, d = 0) => round(x / 128, 392 + y, 27 + d); crystal(F, H, 36, 66, 15, { bone: 'chest' }); for (const s of [1, -1]) for (const L of [[[17, -14], [30, -20], [36, -34], [31, -46]], [[20, -4], [38, -8], [54, -22]], [[19, 8], [32, 8], [42, -2], [50, 0]], [[14, 22], [22, 26], [34, 22]], [[6, 34], [10, 44], [4, 60]]]) curl(F, H, L.map(([x, y]) => [x * s, y]), .0058, { bone: 'chest' }); slab(F, S.trim, (x, y, d = 0) => H(x, y + 48, d + 1), v => { const w = 11 * (1 - v) + .4; return [-w, w]; }, 44, 6, 8, { plain: true, bone: 'chest', bulge: 5 });
    /* the back: smooth black plate, gold at the neck, a gold star with a crystal in it, and light running out from it so that it is seen from behind */
    const bk = (x, y, d = 0) => round(PI + x / 128, y, 17 + 7 * G(abs(x) - 52, 30) * G(y - 386, 50) - 4 * G(x, 9) + d); F.sheet(S.plate, (u, v) => { const a = u * 2 - 1, y = mix(302, 566, v); return bk(a * wideAt(y) * 128, y); }, 44, 32, { edge: 0, rim: .003, rw: .009, shade: (u, v) => .58 + .34 * fbm(u * 8, v * 9) });
    F.tube(S.trim, seq(17, (i, q) => { const x = (q * 2 - 1) * 92; return [...bk(x, 372 - abs(x) * .56 - 7 * abs(sin(q * PI * 4)), 3), .0058, .004]; }), 6, 48, { bone: 'chest' }); for (const s of [1, -1]) { curl(F, bk, [[8, 474], [34, 490], [64, 480], [104, 452]].map(([x, y]) => [x * s, y]), .0055); curl(F, bk, [[60, 566], [56, 530], [76, 500], [100, 488]].map(([x, y]) => [x * s, y]), .004); gash(F, bk, 40 * s, 400, 60, 1.2); }
    for (let i = 0; i < 4; i++) { const a = i * PI / 2, L = [52, 34, 40, 34][i]; F.sheet(S.trim, (u, v) => { const w = (u * 2 - 1) * 16 * (1 - v) ** 1.25, r = L * v; return bk(sin(a) * r + cos(a) * w, 468 - cos(a) * r + sin(a) * w, 3 + 7 * (1 - abs(u * 2 - 1)) * (1 - v)); }, 4, 8, { plain: true, shade: (u, v) => .75 + .25 * abs(u * 2 - 1) }); } crystal(F, (x, y, d = 0) => bk(x, 468 + y, 8 + d), 20, 34, 9);
    for (const L of [[[10, 446], [22, 424], [14, 404], [28, 380], [22, 356]], [[22, 424], [46, 414], [58, 394], [82, 388]], [[14, 404], [2, 390], [0, 350]], [[12, 492], [24, 512], [14, 534], [26, 556]], [[24, 512], [50, 520], [66, 508]]]) for (const s of [1, -1]) vein(F, bk, L.map(([x, y]) => [x * s, y]), .0031);
    /* a high collar engraved in gold */
    F.sheet(S.trim, (u, v) => { const t = mix(.03, TAU - .03, u), q = Math.min(t, TAU - t), fr = step(1.3, .1, q); return round(t, mix(262 - 12 * G(t - PI, 1) + 58 * step(.75, .05, q), 322 + 42 * fr, v), 33 + 7 * (1 - v) - 8 * fr * v); }, 56, 9, { bone: 'chest', edge: 1, rim: .003, rw: .007, shade: (u, v) => mix(.42, .95, step(1.7, .8, Math.min(u, 1 - u) * TAU)) });
    /* a brown belt with gold plates; below it a short point of plate before and behind */
    for (const b of [0, 1]) F.sheet(S.plate, (u, v) => { const a = u * 2 - 1; return round(b * PI + a * .8, mix(590, 624 + 40 * (1 - abs(a)), v), 18 + 6 * v); }, 20, 8, { bone: j.skirt(.35), edge: 1, rim: .003, rw: .009, shade: lit(.55, 3) });
    F.sheet(S.hide, (u, v) => round(u * TAU, 562 + 42 * v, 26 + 3 * sin(v * PI)), 64, 5, { wrap: true, edge: 1, rw: .007, rim: .0025, fold: .012, shade: (u, v) => .85 + .3 * n3(u * 22, v * 5) }); { const B = onTrunk(D, 0, 586, 31); slab(F, S.trim, B, (v, u) => { const w = 34 + 8 * sin(v * PI); return [-w, w, mix(-27 - 5 * abs(u * 2 - 1), 24 + 16 * (1 - abs(u * 2 - 1)), v)]; }, 60, 14, 9, { edge: 1, rw: .008, rim: .003, bulge: 6 }); for (const a of [-1.1, -.55, 0, .55, 1.1]) curl(F, B, [[0, 26], [sin(a) * 12, 8], [sin(a) * 26, -20 + 6 * abs(a)]].map(q => q), .003, {}); for (const s of [1, -1]) slab(F, S.trim, onTrunk(D, s * .56, 583, 30), v => { const w = 26 - 9 * abs(v * 2 - 1); return [-w, w]; }, 36, 8, 6, { edge: 1, rw: .007, rim: .002, bulge: 3 }); }
    /* arms: dark hide, black plate at elbow and forearm */
    hideArm(F, D, S.mail); elbow(F, D, S.plate, 61, { edge: 1, shade: lit(.6, 1) }); F.bone = 'foreL'; splint(F, D, .2, .94, 4.4, 1.05, 1, { drop: .05, flare: 1, keel: 1.6, dark: .6 }); for (const v of [.44, .78]) ringed(F, D.fore, v, v + .08, 4 * U);
    /* the torn cloak, in two halves that leave the back free: over each shoulder from a gold button, and down behind */
    const c = at(A[0] - 14, A[1] + 20, A[2]); F.sheet(S.cloth, (u, v) => { const t = mix(.5, PI - .42, v), k = u * 2 - 1; return round(t, 318 + 16 * G(t - .5, .5) - 14 * sin(v * PI) + k * 17, 27 + 5 * sin(k * 6 + v * 3) - 4 * k * k); }, 10, 22, { both: true, plain: true, bone: 'chest', tile: 9, shade: (u, v) => .65 + .35 * sin(u * 19) }); rivets(F, onTrunk(D, .5, 342, 34), [[0, 0]], .0135, { both: true, bone: 'chest', nu: 12, up: .45 });
    const wear = v => step(.72, 1, v), hole = (u, v) => 0; void hole; F.sheet(S.cloth, (u, v) => { const t = PI - mix(.3 - .06 * v, 1.2 + .1 * v, u), y = mix(312, 960 + 40 * u - 120 * torn(u, 8, 4.4), v), f = (5 * sin(u * 17 + .8 + 1.4 * sin(v * 3 + u * 4)) + 3 * sin(u * 31 + v * 2)) * step(0, .3, v), o = 27 + 10 * step(0, .3, v) + f; if (y < 560) return round(t, y, o); const p = round(t, 560 + (Math.min(y, 830) - 560) * .5, o + 6 * v), q = round(t, 560, o); return [mix(q[0], p[0], .8) * (1 + .12 * v), (D.M.GROUND - y) * U, p[2] - .03 * step(.4, 1, v)]; }, 36, 32, { both: true, plain: true, tile: 9, mark: (u, v) => .85 * step(.12, 1, v), bone: p => { const f = .3 * step(at(0, 700, 0)[1], at(0, 900, 0)[1], p[1]), up = step(at(0, 640, 0)[1], at(0, 560, 0)[1], p[1]), l = p[0] > 0 ? 'legL' : 'legR'; return up > 0 ? two('body', 'chest', up) : f > .01 ? [['body', 1 - f], [l, f]] : 'body'; }, shade: (u, v) => (.8 + .17 * sin(u * 17 + .8 + 1.4 * sin(v * 3 + u * 4)) + .08 * sin(u * 31 + v * 2)) * (1 - .45 * wear(v) * (.6 + .6 * n3(u * 9, v * 14))) });
    /* the shoulders: a gold plate with three spikes and black windows in it, black laps bordered in gold below */
    lames(F, D, 2, 60, 27, 60, 1, { point: 18 }); const l2 = pad(D, 7, 1.1, { low: -.2, out: 10 }); F.sheet(S.plate, (u, v) => { const p = l2(u, v), a = u * 2 - 1, k = Math.max(0, 1 - abs(a) / .5) * step(.7, 1, v); return [p[0] + 20 * k * U, p[1] + 8 * k * U, p[2]]; }, 28, 16, { both: true, bone: p => two('armL', 'chest', .3), c, edge: 1, rim: .0045, rw: .013, shade: lit(.62, 4) });
    const g0 = pad(D, 17, 1.14, { low: .3, out: 6, top: 2.1 }), pk = (a, v, m, n, w, h) => Math.max(0, 1 - abs(a - m) / w) ** 1.5 * Math.max(0, 1 - abs(v - n) / h) ** 1.4, gold = (u, v) => { const p = g0(u, v), a = u * 2 - 1, k = pk(a, v, 0, .76, .5, .36), e = Math.max(0, 1 - abs(abs(a) - .66) / .28) * step(.55, 1, v), n = .05 * abs(sin(a * 14)) * step(.8, 1, v); return [p[0] + (62 * k - 6 * e) * U, p[1] + (56 * k - 34 * e) * U + n * .2, p[2] - 4 * k * U]; };
    F.sheet(S.trim, gold, 44, 26, { both: true, bone: j.pad, c, edge: 1, rim: .005, rw: .009, shade: (u, v) => .62 + .38 * step(.3, .47, Math.max(abs(u - .5), abs(v - .5))) }); for (const s of [1, -1]) for (const [a0, v0, w, h] of [[.42, .48, .2, .22], [.5, .8, .15, .12]]) F.sheet(S.plate, (u, v) => { const an = u * TAU, r = v, a = s * (a0 + cos(an) * w * r * (1 + .3 * sin(an))), p = gold(.5 + a / 2, clamp(v0 + sin(an) * h * r)); return add(p, unit(add(p, c, -1)), (3.5 + 2.5 * (1 - r * r)) * U); }, 18, 4, { wrap: true, plain: true, both: true, bone: j.pad, c, shade: (u, v) => .9 - .3 * step(.6, 1, v) });
    for (const [x, y, z, h, w, u2, b2] of [[A[0] - 34, 300, A[2] - 26, 96, 30, [.18, 1, .12], [.1, 0, .05]], [A[0] - 56, 304, A[2] + 12, 70, 26, [-.02, 1, .02], [.05, 0, 0]], [A[0] - 26, 302, A[2] + 46, 76, 28, [.24, 1, -.3], [.1, 0, -.1]]]) F.tube(S.trim, [[-.1, 1.5], [.1, 1.2], [.35, .86], [.65, .5], [1, .03]].map(([v, r]) => { const Up = unit(u2), p = at(x, y, z); return [...p.map((q, i) => q + (Up[i] * h * v + b2[i] * h * v * v) * U), r * w * U, r * w * .34 * U]; }), 8, 14, { both: true, bone: j.pad, c, pow: 1.2, side: [0, 0, 1], shade: (u, v) => mix(.65, 1, v) });
  },
  grips(F, D, j) {
    const { at, U, fore, wr } = D; F.bone = 'foreL'; F.c = at((D.elb[0] + wr[0]) / 2, 650, (D.elb[2] + wr[2]) / 2); glove(F, D, S.hide);
    F.sheet(S.plate, (u, v) => fore(mix(.12, 1, v), u * TAU, (9 + 9 * (1 - v) ** 1.6) * U), 30, 14, { wrap: true, both: true, edge: 1, rw: .009, rim: .003, shade: (u, v) => .6 + .3 * fbm(u * 8, v * 8) }); innerStraps(F, D, S.trim);
    /* the long plate, drawn up past the elbow round a crystal; flames of gold, and light in the slots beside them */
    const f = (u, v) => { const a = u * 2 - 1, t = -.06 + .3 * abs(a) ** 1.1; return fore(mix(t, .95 + .05 * (1 - abs(a)), v), PI / 2 + a * mix(1.0, 1.15, v), (18 + 16 * (1 - v) ** 1.5 + 5 * Math.max(0, 1 - abs(a) / .6)) * U); }, P = (x, y, d = 0) => { const p = f(.5 + x / 118, .5 + y / 180); return add(p, unit([p[0] - F.c[0], 0, p[2] - F.c[2]]), d * U); }, B = { both: true };
    F.sheet(S.plate, f, 24, 24, { both: true, edge: 1, rim: .004, rw: .0105, shade: lit(.6, 3) }); slab(F, S.trim, (x, y, d = 0) => P(x, y - 42, d + 1.5), v => { const w = 34 * sin(clamp(.18 + v * .82) * PI) ** .8 + 1; return [-w, w]; }, 86, 10, 14, { both: true, edge: 1, rw: .006, rim: .002 }); crystal(F, (x, y, d = 0) => P(x, y - 48, d + 3), 26, 56, 9, B);
    curl(F, P, [[2, 62], [-8, 40], [6, 22], [-4, 8], [8, -2]], .0055, B); curl(F, P, [[-6, 34], [-18, 22], [-14, 8]], .004, B); for (const s of [1, -1]) vein(F, P, [[s * 27, 60], [s * 24, 36], [s * 30, 14], [s * 26, -4]], .0036, B);
    F.sheet(S.plate, (u, v) => { const a = u * 2 - 1; return D.hand(mix(-.2 + .1 * abs(a), .1 + .06 * (1 - abs(a)), v), PI / 2 + a * 1.7, (13 + 5 * sin(v * PI)) * U); }, 22, 6, { both: true, edge: 1, rw: .008, rim: .003, shade: lit(.6, 4) });
    handPlates(F, D, 1); for (const q of fingers(D)) { const [x, y] = q.P[0]; crystal(F, (a, b, d = 0) => at(x + 25 + d, y - 4 + b, q.z + a), 17, 28, 7, { both: true, c: at(222, y, q.z) }); const [x1, y1] = q.P[1]; F.spike(S.trim, at(x1 + 14, y1 - 4, q.z), at(x1 + 26, y1 + 5, q.z), .0076, { both: true, nu: 6, nv: 4, c: at(222, y1, q.z) }); }
  },
  boots(F, D, j) {
    const { at, U, shin, sx, sz } = D, vy = y => (y - 1010) / 330; F.bone = 'shinL'; F.c = at(sx + 2, 1230, sz); shoe(F, D, j, S.hide); shaft(F, D, j); const on = greave(F, D, 1), P = on(1222, 0, 0);
    /* gold: a point hanging from the knee, a flame at each side, a lip over the ankle, a band behind */
    slab(F, S.trim, (x, y, d = 0) => P(x, y - 52, d + 1), v => { const w = 30 * (1 - v) ** .9 + 7 * sin(v * 9) * (1 - v) + .5; return [-w, w]; }, 100, 8, 14, { both: true, plain: true, bulge: 3 }); for (const s of [1, -1]) { curl(F, P, [[s * 20, 88], [s * 30, 60], [s * 18, 34], [s * 32, 8], [s * 26, -18], [s * 40, -48]], .0072, { both: true }); curl(F, P, [[s * 26, 44], [s * 42, 22], [s * 40, 2]], .0048, { both: true }); vein(F, P, [[s * 11, 84], [s * 10, 56], [s * 6, 30]], .0026, { both: true }); }
    F.sheet(S.trim, (u, v) => { const a = u * 2 - 1; return shin(vy(1326 + 14 * v + 14 * (1 - abs(a))), a * 1.5, (19 + 9 * Math.max(0, 1 - abs(a) / .4)) * U); }, 24, 3, { both: true, rw: .005, rim: .002, edge: 1 }); F.sheet(S.trim, (u, v) => { const a = u * 2 - 1; return shin(vy(mix(1108, 1124 + 26 * Math.max(0, 1 - abs(a) / .3), v)), PI + a * 1.4, 19 * U); }, 26, 5, { both: true, rw: .005, rim: .002, edge: 1 });
    vein(F, (x, y, d = 0) => shin(vy(y), PI + x / 52, (18.5 + d) * U), [[0, 1156], [5, 1186], [-4, 1214], [2, 1252], [0, 1290]], .0034, { both: true });
    for (const y of [1160, 1276]) { F.sheet(S.hide, (u, v) => shin(vy(y + 22 * v), mix(.9, PI - .5, u), 19 * U), 12, 3, { both: true, edge: 2, rw: .004, rim: .0012 }); buckle(F, onLimb(D, shin, vy(y + 11), 1.5, 21, 330, 52), 22, 26, { both: true, mat: S.trim }); }
    /* the pointed plate at the knee with its crystal, a second lap under it */
    F.sheet(S.plate, (u, v) => { const a = u * 2 - 1; return shin(vy(mix(1078, 1112, v) + 42 * (1 - abs(a)) ** .9), a * 1.45, (21 + 9 * Math.max(0, 1 - abs(a) / .5)) * U); }, 22, 6, { both: true, edge: 1, rim: .0035, rw: .008, shade: lit(.62, 8) }); const k = kneeShield(F, D, 1, { rw: .0095, shade: lit(.6, 2) }); crystal(F, (x, y, d = 0) => k.P(x, y - 12, 2 + d), 30, 62, 10, { both: true, bone: k.bone, c: k.c }); sabaton(F, D, j, 1, { toe: 4 });
  } };

/* ==================== 5. epic: The Last Flame ==================== */
/* black steel; bright gold; black hide; ember-dark cloth; gold blades; black mail; living fire; soot fur; black */
const last = { c: [0x26252b, 0xb07f34, 0x1c1513, 0x451310, 0xbe8a3a, 0x3c352e, 0xff8a2c, 0x1c1614, 0x070404], r: [.26, .24, .62, .88, .26, .34, .3, .95, .8], m: [.75, .85, 0, 0, .82, .74, 0, 0, 0], orn: 1, inlay: 0xff7a1e, glow: 1, calm: 1 };
/* his sign: a flame of gold with fire inside it */
const mark = (F, P, s, o = {}) => { flame(F, S.trim, P, s, { ...o, up: 2, fat: 3 }); flame(F, S.glow, (x, y, d) => P(x, y + s * .07, d), s * .66, { ...o, up: 4, fat: 3, few: true }); };
const epic = {
  cap(F, D, j) {
    const { at, U, head } = D; F.bone = 'head'; F.c = at(...D.hc); const low = t => mix(.3, -.2, step(.6, 1.5, abs(t)));
    F.sheet(S.plate, (u, v) => { const t = u * TAU - PI, e = mix(1.57, low(t), v); return head(e, t, (12 + 6 * G(t, .1) * step(0, .6, e)) * U); }, 56, 22, { wrap: true, plain: true, shade: (u, v) => .8 + .3 * fbm(u * 12, v * 7) });
    for (const t of [.5, 1.1, 1.75, 2.45]) F.tube(S.trim, seq(9, (i, q) => [...head(mix(1.3, .45, q), t, 13 * U), .0038, .0034]), 5, 14, { both: true }); 
    /* the crown: a gold band, a line of fire under it, eleven flames standing on it */
    const top = t => .56 + .2 * Math.max(0, 1 - abs(t) / .5) - .1 * step(1, 2.6, abs(t)), bot = t => .14 - .2 * Math.max(0, 1 - abs(t) / .24) ** 1.4 - .3 * step(.9, 2, abs(t)), band = (t, e, d = 0) => { const p = head(e, t, (17 + 6 * G(t, .1) + d) * U); p[2] += .01 * G(t, .2) * step(.1, -.1, e); return p; };
    F.sheet(S.plate, (u, v) => { const t = u * TAU - PI; return band(t, mix(top(t) - .1, bot(t), v)); }, 76, 9, { wrap: true, edge: 1, rim: .0035, rw: .012, fold: .009 });
    F.sheet(S.trim, (u, v) => { const t = u * TAU - PI; return band(t, top(t) + .02 - .16 * v, 4 + 3 * sin(v * PI)); }, 76, 4, { wrap: true, rim: .002, rw: .005, fold: .01, edge: 1 }); F.tube(S.glow, seq(49, (i, q) => { const t = q * TAU - PI; return [...band(t, top(t) - .17, 3), .0032, .0028]; }), 5, 80, { tiny: true });
    for (let i = 0; i < 6; i++) { const t = i * .52, h = [128, 84, 104, 74, 88, 66][i], p = band(t, top(t) - .06, 1), o = [sin(t), 0, cos(t)]; blade(F, D, S.bone, p, [o[0] * .3, 1, o[2] * .3 - .1], [cos(t), 0, -sin(t)], h, i ? 17 : 21, { both: i > 0, core: true, sway: i ? .055 : .0001, bend: [o[0] * .12, 0, o[2] * .1 - .12], nv: 12 }); }
    blade(F, D, S.bone, band(PI, top(PI) - .06, 1), [0, 1, -.3], [1, 0, 0], 82, 18, { both: false, core: true, sway: .05, bend: [0, 0, -.1] });
    gem(F, (x, y, d = 0) => band(x / 88, .47 - y / 92, d + 9), .015);
    /* cheeks and neck */
    F.sheet(S.plate, (u, v) => { const y0 = mix(188, 158, u), y1 = mix(272, 222, u), t = mix(.5 - .1 * sin(v * 5), 1.66, u); return hang(D, t, mix(y0, y1, v), 11 + 4 * sin(u * PI) + 4 * v * u); }, 18, 18, { both: true, edge: 1, rim: .003, rw: .012, shade: lit(.75, 2) }); flame(F, S.glow, (x, y, d = 0) => hang(D, 1.12 + x / 84, 212 + y, 14 + d), 46, { both: true, few: true });
    F.sheet(S.plate, (u, v) => { const a = u * 2 - 1; return hang(D, PI + a * 1.5, mix(160, 246 + 14 * (1 - abs(a)), v), 12 + 15 * v * v + 4 * G(a, .06)); }, 34, 9, { edge: 1, rim: .003, rw: .012, shade: lit(.7, 7) }); flame(F, S.glow, (x, y, d = 0) => hang(D, PI + x / 90, 206 + y, 20 + d), 56);
    for (const [i, h] of [[0, 84], [1, 62]]) blade(F, D, S.bone, hang(D, 1.55 + i * .16, 158 + i * 20, 17), [.5, .7 - i * .35, -.6], [0, .7, .6], h, 14, { bend: [.05, .3, -.1], sway: .05, core: true });
  },
  coat(F, D, j) {
    const { at, U, round, A } = D, y0 = 316, y1 = 540; F.c = at(0, 480, 980); F.bone = j.trunk;
    F.sheet(S.mail, (u, v) => round(u * TAU, mix(298, 612, v), 10), 36, 8, { wrap: true, plain: true, shade: () => .8 });
    cloths(F, D, j, [[.62, 1.6, 860, 24, true], [1.5, 2.7, 900, 34, true], [PI - .42, PI + .42, 946, 40, false], [-.36, .36, 930, 46, false]]);
    { const T = (b, y) => (x, h, d = 0) => { const Y = y + h, v = (Y - 600) / 340; return hem(D, b * PI + x / 150, Y, 21 + 10 * v + 4 * sin((b * PI + x / 150) * 9) * v + d); }; mark(F, T(0, 800), 118, { bone: fall(D, j, .86) }); mark(F, T(1, 800), 130, { bone: fall(D, j, .86) }); }
    tassets(F, D, j, [[.92, .33, 3], [1.62, .33, 3], [2.3, .3, 3]], 1, { point: 20, dy: 50, bare: true });
    const on = cuirass(F, D, j, y0, y1, 16, { e: 1, point: 10 }); for (const [y, k] of [[500, 0], [470, 1]]) belly(F, D, j, y, y1 + 14 - k * 32, 20 + k * 4, 1, { arch: -.7, point: 34 });
    /* the heart: fire behind gold, with rays about it and fire running out along the cracks */
    const P = on(0, 0, 404, 0); F.sheet(S.trim, (u, v) => { const a = u * TAU, r = mix(20, 34, v); return P(cos(a) * r, sin(a) * r, 9 * sin(v * PI) + 3); }, 40, 5, { wrap: true, plain: true, bone: 'chest' }); gem(F, P, .0265, { bone: 'chest', lift: .008, nu: 16, up: .7 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + PI / 12, l = [58, 44, 52][i % 3] + (sin(a) < -.2 ? 12 : 0), c = cos(a), s = sin(a); F.sheet(S.trim, (u, v) => { const w = (u * 2 - 1) * 8 * (1 - v) ** .8 * (1 + .3 * sin(v * 6)), r = mix(31, 31 + l, v), k = 5 * sin(v * 5) * (i % 2 ? 1 : -1); return P(c * r - s * (w + k), s * r + c * (w + k), 3 + 4 * (1 - abs(u * 2 - 1)) * (1 - v)); }, 4, 9, { plain: true, bone: 'chest', shade: (u, v) => .7 + .3 * abs(u * 2 - 1) }); }
    for (const s of [1, -1]) for (const L of [[[38, -16], [58, -34], [70, -34], [88, -54], [104, -58]], [[40, 8], [62, 6], [74, 16], [96, 14], [112, 24]], [[30, 30], [42, 50], [54, 52], [62, 72]]]) bolt(F, P, L.map(([x, y]) => [x * s, y]), .0034, { bone: 'chest' });
    flame(F, S.trim, on(1, 0, 420, 0), 190, { up: 2, fat: 5, bone: 'chest' }); flame(F, S.glow, on(1, 0, 428, 0), 116, { up: 7, fat: 3, bone: 'chest', few: true });
    collar(F, D, { flare: 18, y: 262, wave: 20, n: 9, nu: 60 });
    F.sheet(S.trim, (u, v) => round(u * TAU, 560 + 38 * v, 29 + 3 * sin(v * PI)), 60, 4, { wrap: true, rw: .008, rim: .003, fold: .012, edge: 1 }); { const B = onTrunk(D, 0, 580, 34); slab(F, S.plate, B, v => { const w = 50 - 30 * abs(v * 2 - 1); return [-w, w]; }, 58, 12, 8, { edge: 1, rw: .01, rim: .003, bulge: 5 }); gem(F, (x, y, d = 0) => B(x, y, d + 5), .015); }
    hideArm(F, D, S.mail); elbow(F, D, S.plate, 62, { edge: 1, shade: lit(.75, 1) }); blade(F, D, S.bone, add(at(...D.F), [.03, 0, -.045]), [.4, .3, -1], [0, 1, .3], 70, 13, { bone: () => [['foreL', .5], ['armL', .5]], sway: .05, bend: [0, .35, 0], core: true });
    F.bone = 'foreL'; splint(F, D, .2, .94, 4.4, 1.05, 1, { drop: .05, flare: 1, keel: 1.6 }); for (const v of [.44, .78]) ringed(F, D.fore, v, v + .08, 4 * U, S.trim, { shade: () => 1 });
    /* the shoulders: two great laps bordered in gold, the flame laid on each, and five flames burning up from behind */
    const c = at(A[0] - 14, A[1] + 20, A[2]); lames(F, D, 3, 54, 27, 62, 1, { point: 16 });
    const d0 = pad(D, 12, 1.2, { low: -.04, point: 24, out: 16 }), d1 = pad(D, 21, 1.18, { low: .56, point: 20, out: 14 }); F.sheet(S.plate, d0, 34, 20, { both: true, bone: j.pad, c, edge: 1, rim: .005, rw: .017, shade: lit(.75, 1) }); F.sheet(S.plate, d1, 30, 14, { both: true, bone: j.pad, c, edge: 1, rim: .005, rw: .015, shade: lit(.75, 2) });
    { const lay = (d, v0) => (x, y, k = 0) => { const p = d(clamp(.5 + x / 210), clamp(v0 + y / 140)); return add(p, unit(add(p, c, -1)), k * U); }; mark(F, lay(d0, .76), 58, { both: true, bone: j.pad, c }); gem(F, lay(d1, .5), .0145, { both: true, bone: j.pad, c }); }
    for (const [x, y, z, h, a] of [[186, 286, 1034, 118, .55], [176, 282, 1072, 136, .4], [176, 284, 996, 92, .5], [196, 316, 1100, 100, .75], [150, 276, 1052, 84, .1]]) blade(F, D, S.bone, at(x, y, z), [a, 1, (1036 - z) / 130], [.75, -.2, .66], h, 20, { bone: j.pad, core: true, sway: .07, bend: [-.08, 0, (1036 - z) / 500], nv: 10 });
  },
  grips(F, D, j) {
    const { at, U, fore, wr } = D; F.bone = 'foreL'; F.c = at((D.elb[0] + wr[0]) / 2, 650, (D.elb[2] + wr[2]) / 2); glove(F, D, S.hide);
    F.sheet(S.mail, (u, v) => fore(mix(.14, 1, v), u * TAU, (8 + 6 * (1 - v) ** 1.6) * U), 28, 12, { wrap: true, both: true, edge: 1, rw: .008, rim: .002 });
    splint(F, D, .02, .5, 14, 1.25, 1, { flare: 17, drop: .17 }); splint(F, D, .2, .97, 17, 1.25, 1, { flare: 9, drop: .17 }); innerStraps(F, D, S.trim);
    mark(F, onLimb(D, fore, .62, PI / 2, 21, 164, 58), 96, { both: true });
    for (const [v, h] of [[.22, 74], [.42, 60], [.6, 46]]) blade(F, D, S.bone, fore(v, 2.2, 20 * U), [.6, .7, -.55], [.2, -.6, -.4], h, 13, { bend: [-.15, .3, 0], sway: .06, core: h > 50, nv: 9 });
    F.sheet(S.trim, (u, v) => D.hand(mix(-.14, .08, v), u * TAU, (8 + 4 * sin(v * PI)) * U), 24, 4, { wrap: true, both: true, rw: .007, rim: .0015, edge: 1 });
    handPlates(F, D, 1, { knuckle: ([x, y, z]) => F.spike(S.bone, at(x, y, z), at(x + 22, y + 12, z), .0088, { both: true, nu: 7, c: at(222, y, z) }) }); gem(F, (x, y, d = 0) => D.hand(.34 + y / 100, PI / 2 + x / 44, (15 + d) * U), .0105, { both: true });
  },
  boots(F, D, j) {
    const { at, U, sx, sz } = D, knee = () => [['shinL', .5], ['legL', .5]], kc = at(103, 1046, 986); F.bone = 'shinL'; F.c = at(sx + 2, 1230, sz); shoe(F, D, j, S.hide); shaft(F, D, j); const on = greave(F, D, 1);
    flame(F, S.trim, on(1222, 0, 0), 128, { both: true, up: 1.5, fat: 3 }); flame(F, S.glow, on(1228, 0, 0), 84, { both: true, up: 4, few: true }); shinStraps(F, D, S.trim);
    const f = cop(F, D, 1, 1.06, { beak: 8, fan: 12 }); gem(F, (x, y, d = 0) => { const p = f(.5 + x / 150, .5 + y / 96); return [p[0], p[1], p[2] + d * U]; }, .0125, { both: true, bone: knee, c: kc });
    for (const [a, h] of [[.2, 62], [.9, 48], [-.5, 44]]) blade(F, D, S.bone, at(166, 1046 - 26 * cos(a), 990 + 30 * sin(a)), [.45, cos(a), -sin(a)], [0, sin(a), cos(a)], h, 13, { bone: knee, sway: .06, core: h > 50, bend: [-.1, .1, -.1], nv: 9 });
    blade(F, D, S.bone, D.shin((1140 - 1010) / 330, 2.2, 14 * U), [.35, .7, -.7], [0, -.6, -.7], 66, 13, { bend: [0, .35, 0], sway: .06, core: true, nv: 9 }); sabaton(F, D, j, 1, { toe: 12 });
  } };

export const WREN_SETS = [
  { tier: 1, pal: moor, ...light },    /* Moorwalker */
  { tier: 2, pal: grave, ...heavy },   /* Gravewall */
  { tier: 3, pal: crag, ...rare },    /* Cragborn */
  { tier: 3, pal: drown, ...drowned }, /* The Drowned Crown */
  { tier: 3, pal: last, ...epic }];    /* The Last Flame */
