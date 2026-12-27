/* What found armour looks like: caps, coats, grips and boots, three looks each, cut to the measure of each fighter and hung on the same joints as the body.
   Places are given the way the bodies' own pictures are measured: x out from the middle, y down, z towards the front in picture units (small numbers are in front). */
import { WREN_SETS } from './gearwren.js';
import { SORREL_SETS } from './gearsorrel.js';
import * as T from './three.module.min.js';
import { armShape, armWant, armTend } from './armlook.js';
import { lookOf } from './items.js';
import { Forge, S, stuff, shaded, field, ball, cupboard, time, n3, fbm, G, mix, step, path, clamp } from './gearkit.js';

export const BONES = ['body', 'chest', 'head', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR', 'footL', 'footR'], SLOTS = ['cap', 'coat', 'grips', 'boots'], PI = Math.PI;
const two = (a, b, f) => f <= .004 ? a : f >= .996 ? b : [[a, 1 - f], [b, f]];

/* the measures of one fighter, worked out once */
export function measure(M, geo, who) {
  const U = M.U, girl = !!who, at = (x, y, z) => [x * U, (M.GROUND - y) * U, (M.MID - z) * U], Y = y => M.GROUND - y / U, k = girl ? .8 : 1;
  /* the trunk down to the thighs: y, front, back, half width */
  const rows = [...M.TRUNK.slice(0, girl ? 13 : 12), ...(girl ? [[600, 851, 1048, 128], [645, 857, 1055, 136], [694, 861, 1066, 149], [756, 872, 1066, 156], [800, 880, 1058, 160], [900, 892, 1050, 164], [1000, 896, 1050, 166]] : [[646, 874, 1086, 139], [690, 884, 1093, 143], [730, 889, 1098, 149], [780, 895, 1096, 156], [830, 898, 1092, 163], [900, 906, 1080, 168], [1000, 914, 1080, 170]])];
  const slice = y => { let i = 0; while (i < rows.length - 2 && rows[i + 1][0] < y) i++; const a = rows[i], b = rows[i + 1], f = clamp((y - a[0]) / (b[0] - a[0])); return [1, 2, 3].map(c => mix(a[c], b[c], f)); };
  const round = (t, y, out) => { const [f, b, w] = slice(y), s = Math.sin(t), c = Math.cos(t); return at(Math.sign(s) * Math.abs(s) ** .87 * (w + out), y, (f + b) / 2 - Math.sign(c) * Math.abs(c) ** .87 * ((b - f) / 2 + out)); };
  const un = g => { return g; }, move = (g, q) => { const h = g.clone(); h.translate(...q); return h; }, P = k2 => M.piv(k2), G2 = {}; for (const n of ['chest', 'head', 'armL', 'foreL', 'legL', 'shinL', 'body']) G2[n] = move(geo[n], P(n)); void un;
  const px = p => [p[0] / U, M.GROUND - p[1] / U, M.MID - p[2] / U], A = px(M.PIVOT.arm), F = px(M.PIVOT.fore), H = px(M.HAND);
  const D = { U, at, Y, k, girl, round, slice, M, A, F, H };
  const head = girl ? [0, 168, 972] : [0, 172, 985]; D.hc = head; D.head = ball([G2.head], at(...head));
  D.arm = field([G2.armL], at(A[0] - 14, A[1] - 66, A[2] + 1), at(F[0], F[1], F[2]), [1, 0, 0], [0, 0, 1], 22, 32);
  const wr = girl ? [239, 716, 953] : [249, 736, 973]; D.wr = wr; D.elb = girl ? [198, 560, 1003] : [218, 572, 1029];
  D.fore = field([G2.foreL], at(...D.elb), at(...wr), [1, 0, 0], [0, 0, 1], 18, 32);
  D.hand = field([G2.foreL], at(...wr), at(wr[0] + 6, girl ? 800 : 830, wr[2] - 22), [1, 0, 0], [0, 0, 1], 10, 32);
  const sx = girl ? 104 : 108, sz = girl ? 990 : 1022; D.sx = sx; D.sz = sz; D.shin = field([G2.shinL], at(sx, 1010, sz - 26), at(sx + 4, 1340, sz + 12), [1, 0, 0], [0, 0, 1], 30, 36);
  const fx = z => sx + 6 + (sz + 18 - z) * .27 * .8; D.fx = fx; D.foot = field([G2.shinL], at(fx(sz + 60), 1380, sz + 60), at(fx(girl ? 850 : 878), 1380, girl ? 850 : 878), [1, 0, 0], [0, 1, 0], 22, 32, 58 * U);
  for (const g of Object.values(G2)) g.dispose(); return D;
}

/* ---------- which joint carries what ---------- */
const B = D => { const { U, M } = D, y = v => (M.GROUND - v) * U, ank = M.SOLE.y + M.PIVOT.shin[1] + 62 * U, side = (l, x) => step(-.05, .05, x) * l;
  return { trunk: p => two('body', 'chest', step(y(D.girl ? 640 : 650), y(D.girl ? 560 : 575), p[1])),
    skirt: (a = .8) => p => { const f = a * step(y(690), y(900), p[1]), l = side(f, p[0]), up = step(y(640), y(570), p[1]); return up > 0 ? two('body', 'chest', up) : f < .01 ? 'body' : [['body', 1 - f], ['legL', l], ['legR', f - l]]; },
    pad: p => two('armL', 'chest', .5), padR: p => two('armR', 'chest', .5),
    sleeve: 'armL',
    hood: p => two('chest', 'head', step(y(312), y(236), p[1])), foot: p => { const a = ank, f = step(a + .05, a - .035, p[1] - .35 * Math.max(0, p[2] + .05 - .05 - (M.PIVOT.shin[2]))); return two('shinL', 'footL', f); } }; };

/* ==================== caps ==================== */
const cap = [
  function hood(F, D, j) {   /* a deep hood of waxed cloth with a cowl over the shoulders */
    const { at, girl } = D, dz = girl ? -14 : 0, R = [[46, 986, 1004, 3], [50, 952, 1046, 34], [64, 918, 1074, 60], [88, 893, 1090, 79], [120, 878, 1096, 87], [160, 873, 1096, 90], [200, 876, 1093, 90], [235, 884, 1088, 89], [262, 892, 1100, 106], [284, 880, 1120, 134], [312, 866, 1130, 150], [346, 860, 1134, 156], [374, 864, 1136, 157]].map(r => girl ? [r[0] - 4, r[1] + dz, r[2] + dz - 2, r[3] * .94] : r), open = [[0], [0], [0], [.34], [.72], [.92], [.98], [.92], [.62], [.14], [0], [0], [0]];
    F.c = at(0, 190, 985); const f = (u, v) => { const [y, a, b, w] = path(R, v), o = Math.max(0, path(open, v)[0]), t = mix(o, 2 * PI - o, u), s = Math.sin(t), c = Math.cos(t), k = v * 12, back = G(t - PI, .7), wr = 2.6 * Math.sin(t * 5 + Math.sin(k * .9) * 1.6 + k * .5) * step(.12, .4, v) + 3.2 * Math.sin(t * 9 + 2) * step(.7, 1, v) + 2 * (n3(t * 3, k, 2) - .5), brim = 10 * G(Math.min(u, 1 - u), .06) * step(.16, .3, v) * step(.75, .6, v), hem = 9 * Math.sin(t * 3.5 + .7) * step(.86, 1, v) + 26 * back * step(.86, 1, v); return at(s * (w + wr), y + hem - 10 * back * G(v - .16, .1), (a + b) / 2 - c * ((b - a) / 2 + wr) - brim + 16 * back * G(v - .2, .13)); };
    F.sheet(S.cloth, f, 64, 46, { bone: j.hood, open: true, rim: .003, fold: .009, rw: .013, shade: (u, v) => { const t = u * 6.283; return (.7 + .5 * fbm(u * 8, v * 6)) * (1 - .45 * step(.6, .7, v) * step(.8, .7, v)) * (.75 + .35 * Math.sin(t * 5 + Math.sin(v * 10.8) * 1.6 + v * 6 + 1)); } });
    /* a hide band sewn round the opening, a clasp at the throat, and a seam of studs down the back */
    for (const s of [0, 1]) F.band(S.hide, Array.from({ length: 9 }, (_, i) => { const p = f(s ? 1 - .004 : .004, mix(.215, .7, i / 8)); return p; }), .009, .004, { n: 16, bone: j.hood, c: at(0, 190, 1000), edge: 2 });
    F.studs(S.trim, f, Array.from({ length: 8 }, (_, i) => [.5, .26 + i * .055]), .0052, { bone: j.hood });
    F.studs(S.trim, f, Array.from({ length: 16 }, (_, i) => [(i + .5) / 16, .955]), .0045, { bone: 'chest', need: 1 });
    F.c = at(0, 300, 985); F.studs(S.trim, f, [[.002, .8]], .02, { up: .3, nu: 14, bone: 'chest' }); F.studs(S.glow, f, [[.002, .8]], .009, { up: .6, nu: 10, lift: .004, bone: 'chest' });
  },
  function half(F, D, j) {   /* an open iron helm with a nose bar */
    const { at, U, girl, head } = D, o = 9 * U; F.bone = 'head'; F.c = at(...D.hc); const low = t => mix(girl ? .34 : .36, girl ? -.42 : -.5, step(.75, 1.7, Math.abs(t)));
    const f = (u, v) => { const t = u * 2 * PI - PI, r = o + 1.5 * U * Math.sin(v * 3); return head(mix(1.57, low(t), v), t, r); };
    F.sheet(S.plate, f, 60, 26, { wrap: true, open: true, rim: .0025, rw: .013, shade: (u, v) => .82 + .2 * fbm(u * 20, v * 9) });
    /* raised ribs: front to back over the crown, and side to side */
    F.band(S.trim, Array.from({ length: 17 }, (_, i) => { const a = mix(.42, PI + .3, i / 16); return a < 1.5708 ? head(a, 0, o + .001) : head(PI - a, PI, o + .001); }), .009, .006, { n: 34, up: 1, edge: 1 });
    for (const s of [1, -1]) F.band(S.trim, Array.from({ length: 9 }, (_, i) => head(mix(1.45, low(1.5) + .06, i / 8), s * 1.45, o + .001)), .0075, .004, { n: 16, up: 1 });
    F.sheet(S.plate, (u, v) => { const a = mix(.6, PI + .1, u), h = .024 * Math.sin(Math.min(1, u * 1.15) * PI) ** .6 * v, p = a < 1.5708 ? head(a, 0, o + .004 + h) : head(PI - a, PI, o + .004 + h); return [p[0] + .0035 * (1 - v), p[1], p[2]]; }, 26, 4, { need: 1, uOnly: false, fold: 0, rim: .001, rw: .006 });
    /* brow band and nose bar */
    F.sheet(S.trim, (u, v) => { const t = u * 2 * PI - PI; return head(low(t) + mix(.13, -.02, v), t, o + (.0025 + .002 * Math.sin(v * PI)) + .002 * G(t, .3)); }, 60, 3, { wrap: true, rw: .004, rim: .001, fold: .004 });
    F.studs(S.plate, (u, v) => { const t = u * 2 * PI - PI; return head(low(t) + .055, t, o + .004 + 0 * v); }, Array.from({ length: 16 }, (_, i) => [(i + .5) / 16, .5]), .0048);
    { const z = girl ? 886 : 902, N = [[140, z - 12, 15], [158, z - 15, 9], [178, z - 17, 7], [200, z - 25, 9], [216, z - 27, 12], [222, z - 25, 10]]; F.sheet(S.trim, (u, v) => { const [y, q, w] = path(N, v), a = u * 2 - 1; return at(a * w, y, q + 5 * a * a); }, 8, 14, { rw: .004, fold: .004, rim: .001, c: at(0, 180, 985), edge: 1 }); }
    /* cheek flaps on hinges, and a lobster tail over the neck */
    F.sheet(S.plate, (u, v) => { const t = mix(1.05, 1.95, u) + .1 * v, e = mix(low(1.5) + .12, girl ? -1.02 : -1.0, v) - .1 * G(u - .45, .3) * v; return head(e, t, o + .003 + .004 * v); }, 10, 12, { both: true, shade: (u, v) => .85 }); F.studs(S.trim, (u, v) => head(low(1.5) + .06, mix(1.1, 1.9, u), o + .005), [[.2, .5], [.8, .5]], .006, { both: true });
    for (const i of girl ? [0] : [0, 1, 2]) F.sheet(S.plate, (u, v) => { const t = PI + mix(-1.05, 1.05, u) * (1 - .05 * i), e = low(PI) + .06 - (i * .19) - v * (girl ? .2 : .25); return head(e, t, o + .002 + (i * 4 + 7 * v) * U + 3 * U * v * v); }, 24, 5, { shade: (u, v) => .6 + .4 * step(0, .4, v) });
    F.studs(S.glow, (u, v) => head(.52, 0, o + .004), [[.5, .5]], .009, { need: 2, nu: 12 });
  },
  function horned(F, D, j) {   /* a heavy closed helm with broken horns */
    const { at, U, girl, head } = D, o = 11 * U; F.bone = 'head'; F.c = at(...D.hc); const low = t => mix(girl ? -.93 : -.98, girl ? -.36 : -.62, step(.7, 2.2, Math.abs(t)));
    const f = (u, v) => { const t = u * 2 * PI - PI, e = mix(1.57, low(t), v), keel = (7 * G(t, .22) + 2 * G(t, .7)) * U * step(1.1, .5, e), brow = 4 * U * G(e - .17, .07) * step(1.3, .9, Math.abs(t)), jaw = 5 * U * G(t, .5) * step(-.4, -.9, e); return head(e, t, o + keel + brow + jaw); };
    F.sheet(S.plate, f, 72, 40, { wrap: true, open: true, rim: .003, rw: .014, shade: (u, v) => { const t = u * 2 * PI - PI; return (.8 + .25 * fbm(u * 22, v * 12)) * (1 - .35 * G(v - .56, .03) * step(1.3, 1, Math.abs(t))); } });
    const uv = (t, e) => [(t + PI) / (2 * PI), (1.57 - e) / (1.57 - low(t))], on = (t, e, d) => { const p = f(...uv(t, e)), c = at(...D.hc), l = Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]); return p.map((q, i) => q + (q - c[i]) / l * d); };
    /* the slit for the eyes with its raised lids, and breathing holes */
    for (const s of [1, -1]) { F.sheet(S.dark, (u, v) => { const t = s * mix(.05, .78, u), h = .05 * Math.sin(Math.min(1, u * 1.2) * PI) ** .5; return on(t, .02 + .03 * u + mix(h, -h, v), .0012); }, 12, 3, { plain: true }); for (const q of [1, -1]) F.tube(S.trim, Array.from({ length: 8 }, (_, i) => { const u = i / 7, h = .055 * Math.sin(Math.min(1, u * 1.2) * PI) ** .5 + .012; return [...on(s * mix(.02, .82, u), .02 + .03 * u + q * h, .001), .0032]; }), 6, 14); for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) F.studs(S.dark, (u, v) => on(s * (.26 + i * .13 + r * .05 + u * .1), -.36 - r * .13 + v * .1, .0008), [[.5, .5]], .0045, { up: .12 }); }
    F.band(S.trim, Array.from({ length: 25 }, (_, i) => { const a = mix(-.86, PI + (girl ? .25 : .5), i / 24); return a < 1.5708 ? on(0, a, .001) : on(PI, PI - a, .001); }), .008, .0055, { n: 48, up: 1, edge: 1 });
    F.sheet(S.trim, (u, v) => { const t = u * 2 * PI - PI; return on(t, mix(.34, .2, v) - .1 * step(.8, 2, Math.abs(t)), .001 + .0025 * Math.sin(v * PI)); }, 64, 3, { wrap: true, rw: .004, rim: .001, fold: .004 }); F.studs(S.plate, (u, v) => { const t = u * 2 * PI - PI; return on(t, .27 - .1 * step(.8, 2, Math.abs(t)), .003); }, Array.from({ length: 18 }, (_, i) => [(i + .5) / 18, .5]), .0052);
    if (!girl) for (const i of [0, 1]) F.sheet(S.plate, (u, v) => { const t = PI + mix(-1.1, 1.1, u); return on(t, low(PI) + .05 - i * .17 - v * .23, (2 + i * 4 + 7 * v) * U); }, 24, 5, { shade: (u, v) => .6 + .4 * step(0, .4, v) });
    /* horns: one whole, one snapped off */
    const k = girl ? .86 : 1, q = on(1.45, .5, 0), H = (l, r) => l.map(([a, b, c, w]) => [q[0] + a * k * U, q[1] + b * k * U, q[2] + c * k * U, w * k * U]), ring = (a, v) => .06 * Math.sin(v * 60) * step(.95, .5, v) + .08 * (n3(a * 2, v * 14) - .5), col = (u, v) => mix(.62, 1.1, step(0, .5, v)) * mix(1, .45, step(.6, 1, v));
    F.tube(S.bone, H([[-14, -4, 0, 25], [6, 2, 0, 23], [38, 14, 4, 20], [66, 42, 10, 16.5], [78, 80, 4, 12], [70, 118, -14, 7], [56, 142, -30, 1]]), 14, 40, { bump: ring, shade: col, tile: 9 });
    F.mark(); F.tube(S.bone, H([[-14, -4, 0, 25], [6, 2, 0, 23], [38, 14, 4, 20], [60, 34, 9, 17.5], [66, 46, 10, 16]]), 14, 26, { bump: (a, v) => ring(a, v) + (v > .9 ? .25 * Math.sin(a * 5) : 0), shade: (u, v) => mix(.62, 1.05, step(0, .7, v)), tile: 9 }); for (let i = 0; i < 6; i++) { const a = i * 1.05, c = H([[65, 44, 10, 1]])[0], x = Math.cos(a) * 10 * U, z = Math.sin(a) * 10 * U, l = (8 + 16 * n3(i, 3.3)) * U; F.spike(S.bone, [c[0] + x, c[1] + x * -.6, c[2] + z], [c[0] + x * 1.1 + l * .5, c[1] + x * -.6 + l, c[2] + z], 6 * U, { nu: 5, nv: 3, shade: () => .9 }); } F.flip();
    for (const s of [1, -1]) { const p = [s * q[0], q[1], q[2]]; F.tube(S.trim, [[p[0] - s * .012, p[1] - .004, p[2], .036 * k, .036 * k], [p[0] - s * .002, p[1] - .001, p[2], .037 * k, .037 * k], [p[0] + s * .008, p[1] + .002, p[2], .031 * k, .031 * k]], 16, 4); }
    F.studs(S.glow, (u, v) => on(0, .5, .007), [[.5, .5]], .011, { need: 2, nu: 12 });
  }];

/* ==================== coats ==================== */
/* where a coat's upper edge runs: narrow over the shoulders, wide under the arms */
/* a sleeve goes with the arm alone, and is closed over the shoulder */
const sleeve = (D, v, t, o) => { const p = D.arm(v, t, o), k = step(-.02, .09, v); if (k > .995) return p; const a = D.arm(v, 0, o), b = D.arm(v, PI, o), l = D.arm(v, PI / 2, o), r = D.arm(v, -PI / 2, o); return p.map((q, i) => mix((a[i] + b[i] + l[i] + r[i]) / 4 + (i === 1 ? .006 : 0), q, Math.sqrt(k))); };
const wide = (y, D) => { const t = D.girl ? 306 : 320; return y < 440 ? mix(.74, 1.14, step(t + 20, 440, y) ** 1.4) : mix(1.14, 1.62, step(440, 478, y)); };
function shell(F, D, mat, out, y0, y1, o = {}) { for (const b of [0, 1]) if (o.side == null || o.side === b) F.sheet(mat, (u, v) => { const a = u * 2 - 1, y = mix(y0 - (b ? 14 : 0), typeof y1 === 'function' ? y1(a, b) : y1, v); return D.round(a * wide(y, D) + b * PI, y, out + (o.f ? o.f(a, v, y, b) : 0)); }, o.nu || 34, o.nv || 24, { shade: o.shade, rw: o.rw, fold: o.fold ?? .011, rim: o.rim, edge: o.edge }); }
/* a shirt under it all, so that nothing is bare at the arm holes */
const under = (F, D, mat, out, y1) => F.sheet(mat, (u, v) => { const y = mix(D.girl ? 290 : 302, y1, v); return D.round(u * 2 * PI, y, out + 1.5 * Math.sin(u * 44 + v * 9)); }, 44, 12, { wrap: true, plain: true, shade: (u, v) => .5 + .2 * Math.sin(u * 44 + v * 9) });
const beltAt = (F, D, y, h, out, mat = S.hide) => F.sheet(mat, (u, v) => D.round(u * 2 * PI, y + h * v, out + 1.5 * Math.sin(v * PI)), 60, 4, { wrap: true, rw: .006, fold: .007, rim: .001 });
function buckle(F, D, t, y, out, r = 1) { const f = (u, v) => D.round(t + (u - .5) * .36 * r, y + (v - .5) * 42 * r, out); F.sheet(S.trim, f, 8, 6, { rw: .008, rim: .004, fold: .005 }); F.studs(S.glow, f, [[.5, .5]], .008 * r, { nu: 12, lift: .001 }); }
const coat = [
  function leathers(F, D, j) {   /* stitched hide and straps, a fur mantle and layered shoulder caps */
    const { at, U, girl, k, round, A } = D; F.c = at(0, 480, 980); F.bone = j.trunk; const y0 = girl ? 306 : 322, y1 = girl ? 566 : 590; under(F, D, S.cloth, 8, y1);
    shell(F, D, S.hide, 13, y0, y1, { nu: 40, nv: 28, f: (a, v, y, b) => 2.2 * Math.sin(v * 24) * step(.1, .3, v) * step(.95, .8, v) * G(Math.abs(a) - .62, .25) - 3 * G(Math.abs(a) - .42, .02) - (b ? 3 * G(a, .05) : 0) + 1.5 * (n3(a * 5, v * 7, b) - .5), shade: (u, v) => { const a = Math.abs(u * 2 - 1); return (.8 + .35 * fbm(u * 9, v * 9)) * (1 - .45 * G(a - .42, .025)) * (1 - .25 * step(.8, 1, v)); } });
    /* laces crossing down the back */
    for (let i = 0; i < 7; i++) { const y = mix(y0 + 78, y1 - 60, i / 6), a = .13, dy = 26; for (const s of [1, -1]) F.tube(S.cloth, [-1, -.5, 0, .5, 1].map(q => [...round(PI + s * q * a, y + q * dy / 2, 17 + 3 * (1 - q * q)), .0032]), 5, 8, { shade: () => 1.25 }); F.studs(S.trim, (u, v) => round(PI + (u - .5) * 2 * a * 1.12, y - dy / 2, 15), [[0, .5], [1, .5]], .0048); }
    /* the shoulder belt, front and back, with pouches; and the waist belts */
    const strap = b => Array.from({ length: 11 }, (_, i) => { const q = i / 10, s = b ? 1 : 1; return round((b ? PI : 0) + (b ? 1 : 1) * s * mix(.78, -1.25, q) * (b ? -1 : 1), mix(y0 + 6, y1 - 30, q), 19); }); F.band(S.hide, strap(0), .02, .006, { n: 20, shade: () => .7 }); F.band(S.hide, strap(1), .02, .006, { n: 20, shade: () => .7 });
    for (const [q, b] of [[.42, 1], [.62, 0]]) { const p = round((b ? PI : 0) + mix(.78, -1.25, q) * (b ? -1 : 1), mix(y0 + 6, y1 - 30, q), 25); F.sheet(S.trim, (u, v) => { const t = u * 2 * PI, r = mix(.02, .028, v); return [p[0] + Math.cos(t) * r, p[1] + Math.sin(t) * r, p[2] + (b ? -1 : 1) * .004 * Math.sin(v * PI)]; }, 16, 4, { wrap: true, plain: true }); }
    beltAt(F, D, y1 - 30, 44, 17); buckle(F, D, 0, y1 - 8, 24); beltAt(F, D, y1 + 18, 20, 22);
    /* hide flaps at the hips */
    for (const [t, w, l] of [[.52, .4, 150], [1.32, .4, 176], [2.2, .46, 168], [2.86, .34, 140]]) F.sheet(S.hide, (u, v) => { const a = u * 2 - 1, y = y1 + 22 + l * v * (1 - .16 * a * a * v); return round(t + a * w * (1 + .06 * v), y, 21 + 8 * v + 3 * (1 - a * a) + 2 * Math.sin(v * 9 + t * 5)); }, 10, 12, { both: true, bone: j.skirt(.85), rim: .003, shade: (u, v) => .75 + .3 * n3(u * 6 + t * 9, v * 7) });
    /* shoulder caps: three laps of boiled hide, sewn and studded */
    for (const [i, g] of [[2, 0], [1, 5], [0, 10]]) lap(F, D, j, S.hide, i, g, { shade: (u, v) => (.62 + .4 * step(0, .5, v)) * (.8 + .4 * n3(u * 9, v * 6, i)) });
    /* fur over the shoulders and round the back of the neck */
    const L = [], n = girl ? 230 : 280; for (let i = 0; i < n; i++) { const h = q => n3(i * 5.31, q * 7.7), t = PI + (h(1) * 2 - 1) * 2.35, y = y0 - 10 + 66 * h(2) * (.45 + .55 * G(Math.abs(t - PI), 1.2)), p = round(t, y, 12 + 7 * h(3)), d = [Math.sin(t) * .62 + .3 * (h(7) - .5), -.5 - .35 * h(4), Math.cos(t) * .62]; L.push([p, d, (.036 + .034 * h(5)) * (girl ? .85 : 1), .013 + .006 * h(6)]); } F.sheet(S.fur, (u, v) => { const t = PI + (u * 2 - 1) * 2.35; return round(t, y0 - 12 + (74 * v) * (.45 + .55 * G(Math.abs(t - PI), 1.2)), 14 + 9 * Math.sin(v * 3)); }, 36, 5, { bone: 'chest', plain: true, tile: 14, shade: () => .5 }); F.tufts(L, { bone: 'chest', drop: .5 });
  },
  function mail(F, D, j) {   /* a mail shirt under a torn tabard */
    const { at, U, girl, k, round, A } = D; F.c = at(0, 480, 980); F.bone = j.trunk; const y0 = girl ? 304 : 318, y1 = girl ? 600 : 620; under(F, D, S.mail, 9.5, y1);
    shell(F, D, S.mail, 12, y0, y1, { rim: .0015, edge: 0, f: (a, v) => 1.6 * Math.sin(v * 17 + a * 3) * step(.3, .6, v) });
    F.sheet(S.mail, (u, v) => { const t = u * 2 * PI, y = mix(y1 - 24, girl ? 850 : 868, v) + 9 * Math.abs(Math.sin(t * 9)) * step(.9, 1, v); return round(t, y, 13 + 9 * v + 4 * Math.sin(t * 8 + v * 2) * v + (girl ? 0 : 24 * step(.3, .6, v) * G(t - 4.6, .55))); }, 64, 18, { wrap: true, open: true, bone: j.skirt(.88), edge: 0, rim: .001, fold: .004, shade: (u, v) => .85 + .25 * Math.sin(u * 50.2 + v * 2) * v });
    /* sleeves to the elbow */
    F.sheet(S.mail, (u, v) => sleeve(D, mix(-.01, .97, v) + .02 * Math.sin(u * 40) * step(.9, 1, v), u * 2 * PI, (10 + 3 * v + 2.5 * Math.sin(v * 16 + Math.cos(u * 6.28) * 2)) * U), 28, 20, { wrap: true, both: true, bone: j.sleeve, edge: 0, rim: .001, c: at(A[0] + 14, 450, A[2]) });
    /* the tabard, front and back, with a hanging flame sewn on */
    const end = girl ? 936 : 962, tab = b => (u, v) => { const a = u * 2 - 1, tear = 26 * n3(a * 4.2 + b * 7, 3.3) * step(.8, 1, v) + 34 * Math.max(0, n3(a * 9 + b * 5, 9.1) - .55) * step(.86, 1, v), y = mix(y0 + (b ? -8 : 6), end - 18 * a * a, v) - tear, w = (girl ? 66 : 78) * mix(.92, 1.16, v), hip = y > 560 ? 1 : 0; void hip; const [f, q, W] = D.slice(y), x = a * w, e = Math.sqrt(Math.max(.05, 1 - (Math.abs(x) / (W + 20)) ** 2.3)), z = (f + q) / 2 + (b ? 1 : -1) * ((q - f) / 2 + 20 + 7 * step(.5, 1, v)) * e; return at(x + 3 * Math.sin(v * 7), y, z + (b ? 1 : -1) * (3.5 * Math.sin(a * 7 + v * 3) * step(.45, .9, v))); };
    for (const b of [0, 1]) { const f = tab(b); F.sheet(S.cloth, f, 22, 40, { bone: p => j.skirt(.8)(p), rim: .0012, fold: .003, rw: .01, shade: (u, v) => (.72 + .4 * fbm(u * 6, v * 14)) * (1 - .35 * step(.7, 1, v)) * (1 - .3 * G(v - .46, .02)) });
      const mid = b ? .2 : .19, lift = .0065, up = (x, y) => { const p = f(.5 + x, mid + y); return [p[0], p[1], p[2] + (b ? -1 : 1) * lift]; }; F.tube(S.trim, Array.from({ length: 25 }, (_, i) => { const a = i / 24 * 2 * PI; return [...up(Math.sin(a) * .3, Math.cos(a) * .072), .0052, .0035]; }), 6, 40, { bone: 'chest' });
      F.sheet(S.trim, (u, v) => { const w = Math.sin(v * PI) ** .8 * (1 - v * .15) * .15; return up((u - .5) * 2 * w + .05 * Math.sin(v * 5) * (1 - v), mix(-.062, .045, v)); }, 8, 12, { plain: true, bone: 'chest', shade: () => 1.1 }); F.studs(S.glow, (u, v) => up((u - .5) * .1, .015), [[.5, .5]], .011, { bone: 'chest', nu: 12 }); }
    beltAt(F, D, y1 - 34, 34, 27); buckle(F, D, 0, y1 - 17, 34); F.band(S.hide, [0, 1, 2, 3, 4].map(i => round(.42 + .02 * i, y1 - 10 + i * 36, 34 - 2 * i)), .013, .004, { n: 10, bone: j.skirt(.6) });
    /* round steel at the shoulders */
    for (const [i, g] of [[1, 6], [0, 11]]) lap(F, D, j, S.plate, i, g, { short: .8 });
    lapStuds(F, D, j, 11);
  },
  function plate(F, D, j) {   /* dented plates, bolted over padding */
    const { at, U, girl, k, round, A } = D; F.c = at(0, 480, 980); F.bone = j.trunk; const y0 = girl ? 306 : 320, y1 = girl ? 552 : 572;
    /* quilted padding on the arms and at the sides */
    F.sheet(S.cloth, (u, v) => sleeve(D, mix(-.01, .95, v), u * 2 * PI, (8 + 3.5 * Math.abs(Math.sin(v * 22)) + 2 * Math.abs(Math.cos(u * 25))) * U), 28, 26, { wrap: true, both: true, bone: j.sleeve, shade: (u, v) => .55 + .4 * Math.abs(Math.sin(v * 22)), c: at(A[0] + 14, 450, A[2]) });
    under(F, D, S.cloth, 9, y1); F.sheet(S.cloth, (u, v) => round(u * 2 * PI, mix(440, y1 + 40, v), 10 + 2 * Math.abs(Math.sin(u * 60))), 60, 6, { wrap: true, edge: 0, shade: (u) => .5 + .35 * Math.abs(Math.sin(u * 60)) });
    const dent = (a, v, b) => -5 * G(Math.hypot(a - .4, (v - .55) * 1.4), .1) - 3.5 * G(Math.hypot(a + .5, (v - .3) * 1.3), .08) * (b ? 1 : 0), blade = (a, v) => 6 * G(Math.abs(a) - .44, .24) * G(v - .3, .2);
    shell(F, D, S.plate, 16, y0, (a, b) => y1 + (b ? 6 : 22) * (1 - a * a), { nu: 44, nv: 30, rim: .0045, rw: .014, f: (a, v, y, b) => (b ? blade(a, v) - 3 * G(a, .12) : 9 * G(a, .08) * step(.08, .3, v) + 7 * G(Math.abs(a) - .4, .3) * G(v - .36, .2)) + dent(a, v, b), shade: (u, v) => (.8 + .3 * fbm(u * 14, v * 12)) * (1 - .3 * step(.85, 1, v)) });
    for (const b of [0, 1]) { const f = (u, v) => { const a = u * 2 - 1, y = mix(y0 - (b ? 14 : 0), y1, v); return round(a * wide(y, D) + b * PI, y, 17); }; F.studs(S.trim, f, [[.1, .1], [.9, .1], [.07, .5], [.93, .5], [.06, .88], [.94, .88], [.3, .93], [.7, .93]], .0068); }
    /* knuckled plates down the spine, each standing over the next */
    for (let i = 5; i >= 0; i--) { const y = mix(y0 + 58, y1 - 30, i / 5), w = mix(34, 22, i / 5) * k, h = 48 * k; F.sheet(S.plate, (u, v) => { const a = u * 2 - 1, q = round(PI + a * w / 130, y + (v - .35) * h + 12 * (1 - Math.abs(a)) * v, 20 + 7 * v + 9 * G(a, .3) * (.5 + v)); return q; }, 10, 8, { rim: .002, rw: .008, shade: (u, v) => .6 + .4 * step(0, .4, v) }); F.spike(S.trim, round(PI, y + h * .45, 34), round(PI, y + h * .72, 34 + 26 * k), .0085 * k, { need: 2, nv: 5 }); }
    /* hoops at the waist, and plates over the hips */
    for (const i of [2, 1, 0]) F.sheet(S.plate, (u, v) => round(u * 2 * PI, y1 + 4 + i * 23 + 34 * v, 17 + 3 * i + 5 * v), 60, 5, { wrap: true, rim: .002, rw: .008, shade: (u, v) => .6 + .4 * step(0, .4, v) });
    beltAt(F, D, y1 + 2, 26, 25); buckle(F, D, 0, y1 + 14, 32);
    for (const [t, w, l] of [[.5, .37, 170], [1.36, .4, 196], [2.24, .42, 188], [2.9, .22, 130]]) for (const i of [1, 0]) { const f = (u, v) => { const a = u * 2 - 1, y = y1 + 66 + l * (i ? mix(.42, 1, v) : mix(0, .56, v)) + 14 * v * (1 - a * a); return round(t + a * w * (1 - .1 * i * v), y, 27 + (i ? 4 : 10) + 7 * v + 5 * (1 - a * a)); }; F.sheet(S.plate, f, 11, 9, { both: true, bone: j.skirt(.85), rim: .003, rw: .01, shade: (u, v) => .7 + .3 * step(0, .4, v) }); if (!i) F.studs(S.trim, f, [[.2, .22], [.8, .22]], .006, { both: true, bone: j.skirt(.85) }); }
    /* great shoulders: four laps, bolts, and an upright guard for the neck */
    for (const [i, g] of [[3, 4], [2, 8], [1, 12], [0, 17]]) lap(F, D, j, S.plate, i, g, { big: 1.16 }); lapStuds(F, D, j, 18, 1.16);
    { const f = (u, v) => { const a = mix(-1.25, 1.25, u), r = (58 + 4 * v) * k, h = (Math.cos(a) * .6 + .4) * 44 * k * v; return at(A[0] - 62 * k + 12 * k * v + (1 - Math.cos(a)) * 34 * k, A[1] - 76 * k - h, A[2] + 2 + Math.sin(a) * r * 1.12); }; F.sheet(S.plate, f, 20, 6, { both: true, bone: j.pad, rim: .003, c: at(60, 330, 1000) }); }
    for (const [u, v] of [[.32, .45], [.5, .52], [.68, .45]]) { const d = dome(D, 17, 1.16), a = d(u, v), n = dome(D, 60, 1.16)(u, v), l = Math.hypot(n[0] - a[0], n[1] - a[1], n[2] - a[2]), b = [0, 1, 2].map(i => a[i] + (n[i] - a[i]) / l * .062 * k); b[1] += .012; F.spike(S.trim, a, b, .013 * k, { both: true, bone: j.pad, need: 2, nu: 8 }); }
  }];
/* a shoulder: laps are numbered from the top one down; g is how far it stands off */
function dome(D, g, big = 1) { const { at, A, k } = D, K = k * big, ax = A[0] - 14 * k, ay = A[1] + 20 * k, az = A[2] - 4 * k; return (u, v) => { const t = mix(-1.62, 1.62, u), e = mix(1.85, .04, v), q = Math.abs(u * 2 - 1), ce = Math.cos(e), R = K * (1 + g / 90), drop = (15 * G(q - .8, .13) - 4) * step(.5, 1, v) * K; return at(ax + 80 * ce * (ce > 0 ? Math.cos(t) * R : .55 * K), ay - 88 * Math.sin(e) * R + drop, az + 93 * (ce > 0 ? mix(1, Math.abs(ce), .75) : 1) * Math.sin(t) * (.55 + .45 * Math.min(1, v * 1.6)) * R); }; }
function lap(F, D, j, mat, i, g, o = {}) {
  const { at, A, k } = D, K = k * (o.big || 1), c = at(A[0] - 14 * k, A[1] + 20 * k, A[2]);
  if (i === 0) { F.sheet(mat, dome(D, g, o.big), 30, 20, { both: true, bone: j.pad, c, rim: .0035, rw: .012, shade: o.shade || ((u, v) => .85 + .2 * fbm(u * 9, v * 9)) }); return; }
  const y0 = A[1] - 6 + (i * 27 - 14) * K, r = (59 - i * 2) * K; F.sheet(mat, (u, v) => { const a = u * 2 - 1, t = a * 1.72, w = v; return at(A[0] + 10 * k + (y0 - A[1]) * .14 + (r + g * .8 + w * 5) * Math.cos(t), y0 + 40 * K * w + 8 * a * a - (o.short ? 0 : 0), A[2] + 4 * k + (r * 1.12 + g * .8 + w * 4) * Math.sin(t)); }, 22, 7, { both: true, bone: i === 1 ? p => two('armL', 'chest', .25) : 'armL', c, rim: .0025, rw: .009, shade: o.shade || ((u, v) => .55 + .45 * step(0, .45, v)) });
}
function lapStuds(F, D, j, g, big) { const { at, A, k } = D; F.studs(S.trim, dome(D, g, big), [[.12, .84], [.3, .87], [.5, .88], [.7, .87], [.88, .84]], .0064 * (k + .1), { both: true, bone: j.pad, c: at(A[0] - 14 * k, A[1] + 20 * k, A[2]) }); }

/* ==================== grips ==================== */
/* fingers as they close round a weapon, from the body's own picture: z of each, and how far each is pushed along */
const fingers = D => (D.girl ? [[904, -1], [922, 3], [940, 1], [957, -5]] : [[914, -1], [934, 3], [954, 1], [973, -5]]).map(([z, d]) => ({ z, d, P: D.girl ? [[250, 780], [250, 799 + d], [243, 814 + d], [230, 821 + d], [217, 815 + d]] : [[258, 808], [258, 829 + d], [250, 846 + d], [235, 854 + d], [221, 847 + d]] }));
function handPlate(F, D, o = {}) {   /* the back of the hand and the joints of the fingers */
  const { at, U, k } = D, hx = D.wr[0] + 2, w = D.girl ? 40 : 47;
  F.sheet(S.plate, (u, v) => D.hand(mix(.04, .86, v) - .08 * (1 - (u * 2 - 1) ** 2) * (1 - v) * 0, 1.5708 + (u * 2 - 1) * mix(1.05, 1.25, v), (7 + 2 * v + 3 * G(u - .5, .16)) * U), 14, 9, { both: true, rim: .002, rw: .008, c: at(hx - 20, D.wr[1] + 40, D.wr[2] - 10) });
  for (const f of fingers(D)) for (const i of [0, 1, 2]) { const a = f.P[i], b = f.P[i + 1], r = (D.girl ? 9.6 : 11.4) + 2.5; F.sheet(S.plate, (u, v) => { const t = mix(-1.35, 1.35, u), x = mix(a[0], b[0], v * 1.12), y = mix(a[1], b[1], v * 1.12), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l, R = r + (1 - v) * 1.8 - i * .5; return at(x + nx * Math.cos(t) * R, y + ny * Math.cos(t) * R, f.z + Math.sin(t) * R * .95); }, 6, 3, { both: true, rw: .004, rim: .001, fold: .002, tiny: true, c: at(222, D.wr[1] + 90, f.z), shade: (u, v) => 1 - .3 * v }); if (i === 0) F.studs(S.trim, (u, v) => at(a[0] + r + 1.5, a[1] + 6 + v * 5, f.z + (u - .5) * 5), [[.5, .5]], .0058, { both: true, up: 1, need: o.kn || 0, c: at(222, a[1], f.z) }); }
}
const grips = [
  function wraps(F, D, j) {   /* bound cloth and studs */
    const { at, U, fore, hand, wr } = D; F.bone = 'foreL'; F.c = at((D.elb[0] + wr[0]) / 2, 650, (D.elb[2] + wr[2]) / 2);
    F.sheet(S.cloth, (u, v) => fore(mix(.1, 1, v), u * 2 * PI, (4 + 1.5 * Math.sin(v * 40 + u * 6.28)) * U), 24, 20, { wrap: true, both: true, shade: () => .6 });
    for (const [n, a, b, dir, o, w] of [[4.4, .12, 1.0, 1, 8, 12.5], [3.4, .2, .95, -1, 11, 10]]) { const N = 70, P = Array.from({ length: N }, (_, i) => { const q = i / (N - 1); return fore(mix(a, b, q) + .012 * Math.sin(q * 31), dir * q * n * 2 * PI + 1, o * U); }), Q = i => P[clamp(Math.round(i), 0, N - 1)]; F.sheet(S.cloth, (u, v) => { const x = v * (N - 1), p = Q(x); return [p[0], p[1] + (u - .5) * 2 * w * U * (D.girl ? .85 : 1), p[2]].map((c, i) => i === 1 ? c : c + (p[i] - mix(at(...D.elb)[i], at(...wr)[i], mix(a, b, v))) * .06 * (1 - (u * 2 - 1) ** 2)); }, 3, N - 1, { both: true, uOnly: true, rw: .003, fold: .003, rim: .0005, tile: 9, shade: (u, v) => (.8 + .35 * n3(v * 50, u * 2)) * (.75 + .35 * Math.sin(u * PI)) }); }
    const g = (u, v) => fore(mix(.17, .9, v), 1.5708 + (u * 2 - 1) * .62 * (1 - .25 * v), (15 + 2 * G(u - .5, .2)) * U); F.sheet(S.hide, g, 10, 14, { both: true, rim: .002, shade: (u, v) => .8 + .3 * n3(u * 5, v * 9) }); F.studs(S.trim, g, [.12, .32, .52, .72, .9].flatMap(v => [[.24, v], [.76, v]]), .0062, { both: true, up: 1 }); for (const v of [.22, .8]) { F.sheet(S.hide, (u, w) => fore(mix(.17, .9, v) + (w - .5) * .1, u * 2 * PI, 17 * U), 26, 2, { wrap: true, both: true, rw: .003, fold: .004, rim: .0008, shade: () => .65 }); }
    F.sheet(S.cloth, (u, v) => hand(mix(-.05, .62, v), u * 2 * PI, (4 + 1.4 * Math.sin(v * 26 + u * 9)) * U), 22, 12, { wrap: true, both: true, shade: (u, v) => .8 + .25 * Math.sin(v * 26 + u * 9) });
    F.studs(S.trim, (u, v) => hand(v, u * 2 * PI, 6 * U), [.1, .2, .3, .4].map(u => [u, .5]), .0062, { both: true, up: 1.1 });
  },
  function gauntlets(F, D, j) {   /* jointed iron over the hand with a wide bell cuff */
    const { at, U, fore, hand, wr, k } = D; F.bone = 'foreL'; F.c = at((D.elb[0] + wr[0]) / 2, 650, (D.elb[2] + wr[2]) / 2);
    F.sheet(S.hide, (u, v) => fore(mix(.08, 1, v), u * 2 * PI, 4 * U), 22, 8, { wrap: true, both: true, shade: () => .7 });
    const bell = (u, v) => fore(mix(.16, .98, v), u * 2 * PI, (7 + 17 * k * (1 - v) ** 2 + 2.5 * G(v - .55, .03) + 2.5 * G(v - .72, .03)) * U); F.sheet(S.plate, bell, 30, 20, { wrap: true, both: true, rim: .004, rw: .013, shade: (u, v) => (.85 + .2 * n3(u * 9, v * 8)) * (1 - .3 * G(v - .64, .05)) }); F.studs(S.trim, bell, [.0, .2, .4, .6, .8].map(u => [u + .05, .2]), .006, { both: true });
    F.band(S.trim, [.1, .3, .5, .7, .9].map(v => bell(.25, v)), .007, .005, { both: true, n: 12 });
    F.sheet(S.plate, (u, v) => hand(mix(-.14, .12, v), u * 2 * PI, (8 + 3 * Math.sin(v * PI)) * U), 24, 4, { wrap: true, both: true, rw: .006, rim: .0015 }); handPlate(F, D, { kn: 0 });
    F.studs(S.glow, bell, [[.25, .36]], .011, { both: true, need: 2, nu: 12, lift: .004 });
  },
  function clawed(F, D, j) {   /* spiked plates to the elbow */
    const { at, U, fore, hand, wr, k, elb } = D; F.bone = 'foreL'; F.c = at((elb[0] + wr[0]) / 2, 650, (elb[2] + wr[2]) / 2);
    F.sheet(S.hide, (u, v) => fore(mix(.02, 1, v), u * 2 * PI, 4 * U), 22, 8, { wrap: true, both: true, shade: () => .55 });
    for (let i = 3; i >= 0; i--) { const a = mix(.02, .74, i / 3); F.sheet(S.plate, (u, v) => { const t = u * 2 * PI, q = Math.max(0, Math.cos(t - 2.1)); return fore(a + .3 * v - .07 * q * (1 - v), t, (7 + 10 * (1 - v) + 5 * q * (1 - v)) * U); }, 28, 7, { wrap: true, both: true, rim: .003, rw: .009, shade: (u, v) => 1 - .4 * step(.5, 1, v) }); }
    /* the elbow: a cup with a long spur, shared by both halves of the arm */
    const E = at(elb[0] + 6, elb[1] - 4, elb[2] + 6), bend = p => two('foreL', 'armL', .5), cup = (u, v) => { const t = 2.15 + (u * 2 - 1) * 1.5, e = mix(1.0, -1.0, v), r = (56 * k + 5 * G(u - .5, .2)) * U; return [E[0] + Math.sin(t) * Math.cos(e) * r * .98, E[1] + Math.sin(e) * r * 1.05, E[2] + Math.cos(t) * Math.cos(e) * r * 1.04]; }; F.sheet(S.plate, cup, 18, 12, { both: true, bone: bend, c: E, rim: .003 });
    { const a = cup(.5, .45), d = [Math.sin(2.35), .25, Math.cos(2.35)]; F.spike(S.trim, a, a.map((q, i) => q + d[i] * .085 * k), .017 * k, { both: true, bone: bend, nu: 9, bend: [0, -.008, 0] }); }
    /* three blades swept back along the outside of the arm */
    for (const [v, l] of [[.3, 62], [.52, 52], [.74, 40]]) { const a = fore(v, 1.9, 11 * U), b = fore(v - .2, 1.9, (13 + l * k) * U); F.spike(S.plate, a, b, .015 * k, { both: true, flat: .32, side: [0, 1, 0], nu: 8, bend: [0, -.006, 0], edge: 0 }); }
    F.sheet(S.plate, (u, v) => hand(mix(-.14, .1, v), u * 2 * PI, (8 + 3 * Math.sin(v * PI)) * U), 24, 4, { wrap: true, both: true, rw: .006, rim: .0015 }); handPlate(F, D, { kn: 9 });
    for (const f of fingers(D)) { const a = f.P[0], r = (D.girl ? 9.6 : 11.4); F.spike(S.trim, at(a[0] + r, a[1] + 8, f.z), at(a[0] + r + 30 * k, a[1] + 26 * k, f.z - 3), .0075 * k, { both: true, c: at(222, a[1], f.z), bend: [.004, .004, 0] }); }
  }];

/* ==================== boots ==================== */
const boots = [
  function road(F, D, j) {   /* soft boots with wrapped shins and a turned-down fur cuff */
    const { at, U, shin, foot, sx, sz, k } = D, vy = y => (y - 1010) / 330; F.bone = j.foot; F.c = at(sx + 2, 1230, sz);
    F.sheet(S.hide, (u, v) => shin(vy(mix(1140, 1346, v)), u * 2 * PI, (5 + 1.5 * Math.sin(v * 14)) * U), 26, 14, { wrap: true, both: true, shade: (u, v) => .75 + .25 * n3(u * 6, v * 8) });
    for (const [n, dir, o] of [[3.6, 1, 9], [3.2, -1, 12]]) { const N = 64; F.sheet(S.cloth, (u, v) => { const q = Math.round(v * (N - 1)) / (N - 1), p = shin(vy(mix(1172, 1334, q)), dir * q * n * 2 * PI + 2, (o + 2.5 * (1 - (u * 2 - 1) ** 2)) * U); p[1] += (u - .5) * 24 * U * (D.girl ? .9 : 1); return p; }, 3, N - 1, { both: true, uOnly: true, rw: .003, fold: .004, rim: .0005, tile: 9, shade: (u, v) => (.8 + .35 * n3(v * 46, u * 2, dir)) * (.75 + .35 * Math.sin(u * PI)) }); }
    const cuff = (u, v) => shin(vy(mix(1124, 1182, v) + 8 * Math.sin(u * 19)), u * 2 * PI, (8 + 17 * Math.sin(Math.min(1, v * 1.25) * 2.2)) * U); F.sheet(S.hide, cuff, 30, 7, { wrap: true, both: true, rim: .002, bone: 'shinL', shade: () => .85 });
    const L = []; for (let i = 0; i < 64; i++) { const h = q => n3(i * 3.93, q * 5.1), t = i / 64 * 2 * PI + h(1) * .2, p = shin(vy(1120 + 34 * h(2)), t, (12 + 8 * h(3)) * U); L.push([p, [Math.sin(t) * .75, .1 - .5 * h(4), Math.cos(t) * .75], .032 + .02 * h(5), .0085 + .004 * h(6)]); } F.tufts(L, { both: true, bone: 'shinL', drop: .7 });
    /* a strap and buckle over the ankle, and a toe cap */
    F.sheet(S.hide, (u, v) => shin(vy(mix(1318, 1342, v)), u * 2 * PI, 13 * U), 26, 3, { wrap: true, both: true, rw: .004, rim: .001, shade: () => .6 }); F.studs(S.trim, (u, v) => shin(vy(1330), 1.4 + (u - .5) * .4, 15 * U + v * 0), [[.5, .5]], .013, { both: true, up: .35, nu: 10 });
    sole(F, D);
    F.sheet(S.hide, (u, v) => foot(mix(.74, 1.0, v), mix(-1.75, 1.75, u), 4 * U), 16, 6, { both: true, uOnly: false, rim: .0015, c: at(D.fx(900), 1390, 900), shade: () => .8 });
  },
  function greaves(F, D, j) {   /* iron over the shin, a plate behind the calf, straps between */
    const { at, U, shin, foot, sx, sz, k } = D, vy = y => (y - 1010) / 330; F.bone = 'shinL'; F.c = at(sx + 2, 1230, sz);
    const f = (u, v) => { const a = u * 2 - 1, y = mix(1122, 1338, v) - 16 * (1 - a * a) * (1 - v) + 14 * (1 - a * a) * v; return shin(vy(y), a * mix(1.42, 1.2, v), (10 + 9 * G(a, .12) + 3 * G(v - .12, .05)) * U); }; F.sheet(S.plate, f, 24, 24, { both: true, rim: .0035, rw: .012, shade: (u, v) => .85 + .2 * fbm(u * 6, v * 10) });
    const b = (u, v) => { const a = u * 2 - 1, y = mix(1132, 1300, v) + 12 * (1 - a * a) * v; return shin(vy(y), PI + a * mix(1.2, 1.05, v), (10 + 5 * G(a, .14)) * U); }; F.sheet(S.plate, b, 20, 18, { both: true, rim: .0035, rw: .012, shade: (u, v) => .85 + .2 * fbm(u * 6, v * 10) }); F.studs(S.trim, b, [[.12, .12], [.88, .12], [.12, .88], [.88, .88], [.5, .1]], .006, { both: true });
    for (const y of [1160, 1268]) F.sheet(S.hide, (u, v) => shin(vy(y + 22 * v), u * 2 * PI, 8.5 * U), 26, 2, { wrap: true, both: true, rw: .004, rim: .001, shade: () => .7 }); 
    F.sheet(S.trim, (u, v) => { const a = u * 2 - 1; return shin(vy(1146 + 9 * v - 12 * (1 - a * a)), a * 1.35, (15 + 7 * G(a, .12)) * U); }, 20, 2, { both: true, rw: .004, rim: .0015 });
    sole(F, D); knee(F, D, 1.0); F.studs(S.glow, f, [[.5, .2]], .01, { both: true, need: 2, nu: 12 });
    /* two laps over the instep */
    for (const i of [0, 1]) F.sheet(S.plate, (u, v) => foot(mix(.36, .58, (i + v) / 1.6 + i * .02), mix(-1.2, 1.2, u), (7 + 4 * v - i) * U), 14, 5, { both: true, bone: j.foot, rw: .007, rim: .0015, c: at(D.fx(940), 1395, 940), shade: (u, v) => .7 + .3 * v });
  },
  function sabatons(F, D, j) {   /* plated from toe to knee */
    const { at, U, shin, foot, sx, sz, k } = D, vy = y => (y - 1010) / 330; F.bone = 'shinL'; F.c = at(sx + 2, 1230, sz);
    for (let i = 3; i >= 0; i--) { const y0 = mix(1124, 1286, i / 3); F.sheet(S.plate, (u, v) => { const t = u * 2 * PI, q = Math.max(0, -Math.cos(t)), g = Math.max(0, Math.cos(t)); return shin(vy(y0 + 60 * v + 10 * g * v - 8 * g * (1 - v)), t, (9 + 9 * (1 - v) + 7 * G(Math.sin(t), .16) * (g > 0 ? 1 : .5) + (i === 0 ? 12 * q * (1 - v) ** 2 : 0)) * U); }, 32, 8, { wrap: true, both: true, rim: .003, rw: .009, shade: (u, v) => 1 - .4 * step(.55, 1, v) }); }
    for (const [i, l] of [[0, 54], [1, 46], [2, 38]]) { const y = 1150 + i * 54, a = shin(vy(y), PI, 14 * U), b = shin(vy(y - 14), PI, (18 + l * k) * U); F.spike(S.plate, a, b, .014 * k, { both: true, flat: .4, side: [0, 1, 0], nu: 8 }); }
    knee(F, D, 1.12, true);
    /* hoops over the foot down to a pointed toe, a heel cup and a spur */
    for (let i = 4; i >= 0; i--) F.sheet(S.plate, (u, v) => { const q = mix(.3, .84, i / 4) + .2 * v, p = foot(Math.min(1, q), mix(-1.62, 1.62, u), (6 + 5 * (1 - v)) * U); if (i === 4) { const e = v * v; p[2] += .022 * e * Math.cos(mix(-1.62, 1.62, u)); } return p; }, 16, 5, { both: true, bone: j.foot, rw: .007, rim: .002, c: at(D.fx(920), 1395, 920), shade: (u, v) => 1 - .35 * v });
    F.sheet(S.plate, (u, v) => foot(mix(.0, .22, v), mix(-1.7, 1.7, u), 7 * U), 16, 5, { both: true, bone: j.foot, rw: .007, c: at(D.fx(1050), 1395, sz + 20) });
    { const p = at(D.fx(D.girl ? 1052 : 1090), 1362, D.girl ? 1052 : 1090); F.spike(S.trim, p, [p[0], p[1] + .012, p[2] - .05 * k], .009, { both: true, bone: 'footL' }); }
  }];
/* the soft boot itself, a shade over the one in the fighter's own picture */
const sole = (F, D) => { const c = D.at(D.fx(940), 1395, 940), k = [['footL', 1]]; F.sheet(S.hide, (u, v) => { const p = D.foot(mix(.06, 1, v), u * 2 * PI, 2.2 * D.U); p[1] = Math.max(p[1], D.at(0, D.M.GROUND - 2, 0)[1]); return p; }, 24, 12, { wrap: true, both: true, plain: true, c, bone: () => k, shade: (u, v) => .6 + .3 * n3(u * 7, v * 7) }); };
function knee(F, D, big, horn) {   /* a cup over the knee with a fan at its outer side */
  const { at, U, k } = D, z = D.girl ? 958 : 984, x = D.girl ? 97 : 103, y = 1050, c = at(x, y, z), f = (u, v) => { const t = (u * 2 - 1) * 1.62, e = mix(.98, -.98, v), w = Math.cos(e), r = 1 + .05 * G(u - .5, .06); return at(x + Math.sin(t) * (w * .7 + .3) * 63 * k * big + 2, y - Math.sin(e) * 64 * k * big, z - Math.cos(t) * w * 66 * k * big * r - 6); }, b = [['shinL', .5], ['legL', .5]], bone = () => b;
  F.sheet(S.plate, f, 22, 14, { both: true, bone, c, rim: .0035, shade: (u, v) => .85 + .2 * n3(u * 6, v * 6) }); F.sheet(S.trim, (u, v) => f(u, .5 + (v - .5) * .1).map((q, i) => q + (i === 2 ? .003 : 0)), 20, 2, { both: true, bone, c, rw: .004, rim: .001 });
  F.sheet(S.plate, (u, v) => { const a = mix(-1.2, 1.2, u), r = mix(20, 50 + 5 * Math.cos(a * 6), v) * k * big; return at(x + (60 + 9 * v) * k * big, y + 4 - Math.sin(a) * r, z + 2 + Math.cos(a) * r * .95); }, 14, 6, { both: true, bone, c, rim: .002, rw: .007 }); F.studs(S.trim, (u, v) => at(x + 63 * k * big, y + 4 + (u - .5) * 5, z + 10 + (v - .5) * 5), [[.5, .5]], .012, { both: true, bone, c, nu: 10, up: .5 });
  if (horn) { const p = f(.5, .44); F.spike(S.trim, p, [p[0], p[1] + .02, p[2] + .06 * k], .014 * k, { both: true, bone, c }); }
}
export const LOOK = { cap, coat, grips, boots };
/* the great sets have their own file for each fighter: SET[n] = { tier (0..3: which extra parts and light are shown), pal (as TIERS in gearkit.js), cap, coat, grips, boots } */
const GREAT = [WREN_SETS, SORREL_SETS], greatMats = {}, greatMat = (who, n, hurt) => greatMats[who + '.' + n] || (greatMats[who + '.' + n] = stuff((GREAT[who][n] || GREAT[who][3]).tier, { hurt, pal: (GREAT[who][n] || GREAT[who][3]).pal }));

/* ---------- one shape, made the first time it is asked for (or quietly beforehand) and then kept ---------- */
const sizes = [null, null], shop = cupboard(k => { const [who, slot, look] = k.split(' '), D = sizes[+who], F = new Forge(BONES); F.jobs = []; (+look > 2 ? (GREAT[+who][+look - 3] || GREAT[+who][3])[slot] : LOOK[slot][+look])(F, D, B(D)); return F; });
export const size = (who, M, geo) => sizes[who] || (sizes[who] = measure(M, geo, who));
export function shape(who, slot, look, M, geo) { if (M) size(who, M, geo); return shop.get(who + ' ' + slot + ' ' + look); }

/* ---------- worn pieces: one drawn mesh for each slot, bent by the fighter's own joints ---------- */
export function makeGear(K, hero) {
  const joints = [K.body, K.chest, K.head, K.L.a, K.R.a, K.L.e, K.R.e, K.l.a, K.r.a, K.l.e, K.r.e, K.l.f, K.r.f], hurt = { value: 0 }, mats = [0, 1, 2, 3].map(t => stuff(t, { hurt })), X = { mats, hurt, who: 0, meshes: {} }, inv = [null, null], bare = new Forge(BONES).sheet(0, (u, v) => [u * .001, v * .001, 0], 1, 1, { plain: true, bone: 'body' }).done();
  const skel = new T.Skeleton(joints, joints.map(() => new T.Matrix4())); let who = -1, was = '';
  for (const s of SLOTS) { const m = X.meshes[s] = shaded(new T.SkinnedMesh(bare, mats[0])); m.frustumCulled = false; m.visible = false; m.bind(skel, new T.Matrix4()); hero.add(m); }
  X.use = (w, s) => { who = X.who = w; armWant(w); X.s = s; was = ''; if (!inv[w]) { const q = n => s.M.piv(n), m = n => (n === 'foot' ? 1 : 1); void m; inv[w] = BONES.map(n => { let p; if (n.startsWith('foot')) { const a = q('shin' + n[4]), d = n.endsWith('L') ? 1 : -1, k = s.ankle(d); p = [a[0] + k[0], a[1] + k[1], a[2] + k[2]]; } else p = q(n); return new T.Matrix4().makeTranslation(-p[0], -p[1], -p[2]); }); } size(w, s.M, s.geo); for (const k of SLOTS) for (const l of [0, 1, 2, 3, 4, 5, 6, 7]) shop.want(w + ' ' + k + ' ' + l); skel.boneInverses.forEach((m, i) => m.copy(inv[w][i])); };
  X.wear = w => { const L = w.look || {}, key = SLOTS.map(s => (w[s] ?? -1) + '.' + (L[s] || 0)).join(); if (key === was) return false; was = key;
    for (const s of SLOTS) { const t = Math.min(3, w[s] ?? -1), m = X.meshes[s], l = clamp(Math.round(L[s] || 0), 0, 7); m.visible = t >= 0; if (t < 0) continue; m.geometry = shape(who, s, l); m.material = l > 2 ? greatMat(who, l - 3, hurt) : mats[t]; } return true; };
  return X;
}

/* ==================== pictures for the bag ==================== */
/* itemIcon(item) gives a small canvas at once; the picture is taken from the real model and appears on it a moment later (two in each frame at most).
   heroPortrait(size, yaw) gives a canvas with the fighter as they stand, in what they wear, turned by yaw. Both are see-through round the figure. */
const N = 144, LAYER = 5; let studio = null, waiting = [], pics = new Map(), clock = 0;
export function openStudio(renderer, scene, K, hero, gear) {
  const room = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 20), eye = new T.PerspectiveCamera(20, 1, 0.1, 30), lights = new T.Group(), sky = new T.HemisphereLight(0xb9cbe0, 0x5a4430, 2), key = new T.DirectionalLight(0xffe2bd, 3.4), rim = new T.PointLight(0x86b8ff, 2.6, 0, 0), still = new T.PointLight(0, 0); still.castShadow = true;   /* the same lights in number as the open land has, so that no piece has to be readied twice */ rim.target = new T.Object3D(); room.fog = new T.Fog(0x05080d, 24, 46); eye.layers.set(LAYER);
  lights.add(sky, key, key.target, rim, rim.target, still); for (const o of [lights, ...lights.children]) o.layers.enable(LAYER); for (const l of [sky, key, rim, still]) l.layers.set(LAYER); room.add(lights); cam.layers.enable(LAYER);
  /* the last step: from light to picture colours, as the screen does it */
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `uniform sampler2D t; varying vec2 v; vec3 f(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); } void main(){ vec4 c=texture2D(t,v); vec3 q=f(c.rgb/max(c.a,.001)*.82); q=mix(q*12.92, 1.055*pow(max(q,vec3(.0001)),vec3(1./2.4))-.055, step(.0031308,q)); gl_FragColor=vec4(q,c.a); }` })), flat = new T.Scene(), fc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; flat.add(quad);
  const sets = new Map(), rt = s => { let r = sets.get(s); if (!r) { r = { a: new T.WebGLRenderTarget(s, s, { type: T.HalfFloatType, samples: 4 }), b: new T.WebGLRenderTarget(s, s, { depthBuffer: false }), d: new Uint8Array(s * s * 4) }; sets.set(s, r); } return r; }, clear = new T.Color();
  const shoot = (what, by, s, ctx, extra) => { const r = rt(s), was = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate, a0 = renderer.getClearAlpha(), bg = what.background; renderer.getClearColor(clear); renderer.shadowMap.autoUpdate = false; renderer.setClearColor(0, 0); what.background = null;
    renderer.setRenderTarget(r.a); renderer.clear(); renderer.render(what, by); quad.material.uniforms.t.value = r.a.texture; renderer.setRenderTarget(r.b); renderer.clear(); renderer.render(flat, fc); const got = extra && renderer.readRenderTargetPixelsAsync ? new Uint8Array(s * s * 4) : r.d, wait = got === r.d ? renderer.readRenderTargetPixels(r.b, 0, 0, s, s, r.d) : renderer.readRenderTargetPixelsAsync(r.b, 0, 0, s, s, got); what.background = bg; renderer.setRenderTarget(was); renderer.setClearColor(clear, a0); renderer.shadowMap.autoUpdate = auto;
    const paint = () => { const im = ctx.createImageData(s, s); for (let y = 0; y < s; y++) im.data.set(got.subarray((s - 1 - y) * s * 4, (s - y) * s * 4), y * s * 4); ctx.putImageData(im, 0, 0); }; if (got === r.d) paint(); else wait.then(() => { paint(); extra(); }).catch(() => {}); };   /* with a function at the end, the picture is fetched without holding up the game */
  const pose = new T.Group(); room.add(pose); const string = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([0, .47, -.1025, 0, -.47, -.1025]), 3)), new T.LineBasicMaterial({ color: 0xf0e8d0 })), halves = new Map(), box = new T.Box3(), p = new T.Vector3();
  /* one glove is enough for a picture */
  const half = g => { let h = halves.get(g); if (!h) { h = new T.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); const P = g.attributes.position, I = g.index.array, L = []; for (let i = 0; i < g.userData.n; i += 3) if (P.getX(I[i]) > 0) L.push(I[i], I[i + 1], I[i + 2]); h.setIndex(L); halves.set(g, h); } return h; };
  const TURN = { cap: [.12, .62, 0], coat: [.08, .42, 0], grips: [.1, -1.0, PI - .35], boots: [.32, .85, 0], sword: [0, 0, -.8], axe: [0, -1.35, 0], bow: [0, -1.4, 0], rod: [0, -.55, .1] };
  const model = it => { const look = lookOf(it), t = clamp(it.r | 0, 0, 3); pose.clear(); const add = (g, m) => { const o = new T.Mesh(g, m); o.frustumCulled = false; pose.add(o); return o; }; let undo = null, turn;
    if (it.t) { const f = { sword: 'sword', axes: 'axe', bow: 'bow', rod: 'rod' }[it.t], A = K.arms, h = gear.who; const mk = () => { if (!A.isPlain(f, look, h)) return add(armShape(f, look, h), A.forged(f, t)); const [, , m] = A.parts.find(q => q[1] === f), back = A.tone(m, t, look); undo = undo || back; return add(A.plain[f + h], m); }; const a = mk(); turn = TURN[f]; if (f === 'axe') { a.rotation.x = -.6; const b = mk(); b.rotation.x = .6; b.position.x = -.05; a.position.z = -.1; b.position.z = .1; } if (f === 'bow') pose.add(string); if (f === 'rod' && !(A.fine['rod' + h] && A.isPlain(f, look, h))) { const q = A.parts.find(q => q[1] === 'gem'); add(A.plain['gem' + h], q[2]); } }
    else { let g = shape(gear.who, it.s, look); if (it.s === 'grips') g = half(g); add(g, look > 2 ? greatMat(gear.who, look - 3, gear.hurt) : gear.mats[t]); turn = TURN[it.s]; }
    pose.rotation.set(0, 0, 0); const roll = it.t ? { sword: 0, axes: 0, bow: -.55, rod: -.7 }[it.t] : 0; pose.quaternion.setFromEuler(new T.Euler(turn[0], turn[1], 0)); const z = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), turn[2] + roll); pose.quaternion.premultiply(z); if (it.s === 'grips') { pose.quaternion.setFromEuler(new T.Euler(0, -1.15, 0)).premultiply(z); }
    pose.position.set(0, 0, 0); pose.updateMatrixWorld(true); box.makeEmpty(); for (const o of pose.children) { const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? (o.geometry.userData.n || I.count) : P.count; for (let i = 0; i < n; i += I ? 9 : 1) { p.fromBufferAttribute(P, I ? I.getX(i) : i); if (it.t !== 'rod' || p.y > .36) box.expandByPoint(p.applyMatrix4(o.matrixWorld)); } }
    const cx = (box.min.x + box.max.x) / 2, cy = (box.min.y + box.max.y) / 2, r = Math.max(box.max.x - box.min.x, box.max.y - box.min.y) / 2 * 1.07; cam.left = -r; cam.right = r; cam.top = r; cam.bottom = -r; cam.position.set(cx, cy, box.max.z + 2); cam.rotation.set(0, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); key.position.set(-2, 3, 3); rim.position.set(300, 150, -250); lights.updateMatrixWorld(true); return undo; };
  studio = {
    snap(it, cv, then) { const undo = model(it), heat = K.arms.quiet(); room.add(lights); shoot(room, cam, cv.width, cv.getContext('2d'), then); heat(); if (undo) undo(); pose.clear(); },
    hero(size, yaw, cv) { const parts = [hero, ...(gear.loose ? gear.loose() : [])], vis = hero.visible; hero.visible = true; for (const o of parts) o.traverse(m => m.layers.enable(LAYER)); const a = hero.rotation.y + yaw, x = hero.position.x, z = hero.position.z, y = hero.position.y; eye.position.set(x + Math.sin(a) * 6.6, y + 1.35, z + Math.cos(a) * 6.6); eye.lookAt(x, y + 1.04, z); eye.updateMatrixWorld(); const s = Math.sin(a), c = Math.cos(a); key.position.set(x + s * 3 - c * 2, y + 3.4, z + c * 3 + s * 2); key.target.position.set(x, y + 1, z); rim.position.set(x - s * 300 + c * 240, y + 140, z - c * 300 - s * 240); rim.target.position.set(x, y + 1, z); scene.add(lights); lights.updateMatrixWorld(true); const back = studio.calm ? studio.calm() : null; shoot(scene, eye, size, cv.getContext('2d')); if (back) back(); scene.remove(lights); key.target.position.set(0, 0, 0); rim.target.position.set(0, 0, 0); hero.visible = vis; },
    warm() { const was = renderer.getRenderTarget(); renderer.setRenderTarget(rt(N).a); /* readied the way they will be drawn */ room.add(lights); renderer.compile(hero, eye, room); for (const o of gear.loose()) renderer.compile(o, eye, room); const o = add0(); pose.add(o); renderer.compile(pose, cam, room); pose.clear(); renderer.compile(flat, fc); renderer.setRenderTarget(was); } };
  const add0 = () => { const g = new T.Group(), one = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3)); g.add(new T.Mesh(one, gear.mats[0])); for (const q of K.arms.parts) g.add(new T.Mesh(one, q[2])); g.add(string.clone()); return g; };
  studio.who = () => gear.who; studio.come = () => Object.keys(K.arms.fine).length; studio.ready = () => K.arms.ready(); studio.warm(); return studio;
}
const idOf = it => [it.t || it.s, clamp(it.r | 0, 0, 3), lookOf(it)].join('.');
const coming = new Map();   /* pictures on their way back from the graphics chip */
export function itemIcon(item) {
  const cv = document.createElement('canvas'); cv.width = cv.height = N; if (!item || !(item.t || SLOTS.includes(item.s))) return cv; const id = idOf(item) + '.' + (studio ? studio.who() + (item.t ? '.' + studio.come() : '') : 0), done = pics.get(id); if (done) cv.getContext('2d').drawImage(done, 0, 0); else waiting.push([id, item, cv]); return cv;
}
/* the same at any size, at once: for one large picture of a chosen item */
export function bigIcon(item, size = 320, cv = null) { cv = cv || document.createElement('canvas'); cv.width = cv.height = Math.min(1024, Math.round(size)); if (studio && studio.ready()) studio.snap(item, cv); return cv; }
export function heroPortrait(size = 512, yaw = 0, cv = null) { cv = cv || document.createElement('canvas'); size = Math.round(Math.min(1024, size)); if (cv.width !== size || cv.height !== size) cv.width = cv.height = size; if (studio) studio.hero(size, yaw, cv); return cv; }
/* once in every frame: a little work on shapes not made yet, and pictures that were asked for */
export function tendGear(quietly) {
  if (waiting.length && studio && studio.ready()) { let n = 0; while (waiting.length && n < (document.body.classList.contains('menuing') ? 2 : 1)) { const [id, it, cv] = waiting.shift(); let q = pics.get(id) || coming.get(id); if (!q) { q = document.createElement('canvas'); q.width = q.height = N; q.want = []; coming.set(id, q); n++; const mine = q; studio.snap(it, q, () => { pics.set(id, mine); coming.delete(id); for (const c of mine.want) c.getContext('2d').drawImage(mine, 0, 0); mine.want = null; }); } if (q.want) q.want.push(cv); else cv.getContext('2d').drawImage(q, 0, 0); } return; }
  if (quietly === false) return; if (!shop.tend(1.6)) armTend(1.6); void clock;
}

/* the bench's helpers, for the great sets */
export { two, sleeve, wide, shell, under, beltAt, buckle, dome, lap, lapStuds, handPlate, knee, fingers, sole };
