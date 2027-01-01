/* The lie of the land: heights, what can be stood on, what is in the way. Everything that walks asks here. */
import { clamp, mix, smooth, fbm, n2 } from './shapes.js';
const sdf = (P, x, z) => { let d = 1e9, s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, az] = P[i], [bx, bz] = P[j], ex = bx - ax, ez = bz - az, t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)), qx = x - ax - ex * t, qz = z - az - ez * t; d = Math.min(d, qx * qx + qz * qz); if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) s = !s; } return Math.sqrt(d) * (s ? 1 : -1); };
export const YARD = 4.4;
let LAY = [], X0 = 0, Z0 = 0, W = 1, D = 1, NX = 2, NZ = 2, GR = new Float32Array(4), OK = new Uint8Array(4), BASE = () => 0; const S = .25;
function raw(x, z) {
  let h = BASE(x, z);
  for (const [P, H, soft, kind] of LAY) { const d = sdf(P, x, z) + (kind === 'hill' ? 1.5 : .5) * (fbm(x * .55 + 9, z * .55) - .5); if (d < -soft) continue; h = mix(h, (typeof H === 'function' ? H(x, z) : H) + .16 * (fbm(x * .4, z * .4 + 5) - .5), smooth(-soft, 0, d)); }
  return h;
}
export let HALL = null, BOX = { X0, Z0, W, D };
export function field(x, z) { const u = clamp((x - X0) / S, 0, NX - 1.001), v = clamp((z - Z0) / S, 0, NZ - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * NX + i; return mix(mix(GR[k], GR[k + 1], f), mix(GR[k + NX], GR[k + NX + 1], f), g); }
export const firm = (x, z) => { const i = Math.round((x - X0) / S), j = Math.round((z - Z0) / S); return i >= 0 && j >= 0 && i < NX && j < NZ && OK[j * NX + i] === 1; };
/* floors above the ground: bridge. { x0, x1, z0, z1, y } */
export const decks = [], rounds = [], walls = [], ladders = [];
/* lay out a place. P.box: [x0, z0, width, depth]; P.base: the bare ground; P.lay: what lies on it; P.hall: a flat indoor floor; P.seeds: spots that feet can reach */
export function setLand(P) {
  decks.length = rounds.length = walls.length = ladders.length = 0; [X0, Z0, W, D] = P.box; NX = W / S + 1; NZ = D / S + 1; GR = new Float32Array(NX * NZ); OK = new Uint8Array(NX * NZ); LAY = P.lay; BASE = P.base; HALL = P.hall || null; BOX = { X0, Z0, W, D };
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + i * S, z = Z0 + j * S; GR[j * NX + i] = HALL && x > HALL.x0 - 1 && x < HALL.x1 + .8 && z > HALL.z0 - 1 && z < HALL.z1 + 1 ? HALL.y : raw(x, z); }
  /* where feet may go: gentle ground that joins up with the seeds. Cliffs and steep banks are out, so nobody can run off the edge or get wedged in a dip */
  const calm = k => { const i = k % NX, j = k / NX | 0; if (i < 2 || j < 2 || i > NX - 3 || j > NZ - 3) return false; const gx = (GR[k + 1] - GR[k - 1]) / (2 * S), gz = (GR[k + NX] - GR[k - NX]) / (2 * S); return Math.hypot(gx, gz) < 1.25 && !(P.shut && P.shut(X0 + i * S, Z0 + j * S)); }, q = []; for (const [x, z] of P.seeds) q.push(Math.round((z - Z0) / S) * NX + Math.round((x - X0) / S)); for (const k of q) OK[k] = 1; while (q.length) { const k = q.pop(); for (const n of [k + 1, k - 1, k + NX, k - NX]) if (!OK[n] && calm(n)) { OK[n] = 1; q.push(n); } }
}
export const addRound = (x, z, r, y0 = -99, y1 = 99, tag) => { const o = { x, z, r, y0, y1, tag }; rounds.push(o); return o; };
export const addWall = (x, z, hx, hz, a = 0, y0 = -99, y1 = 99, tag) => { const o = { x, z, hx, hz, c: Math.cos(a), s: Math.sin(a), y0, y1, tag, on: true }; walls.push(o); return o; };
export const STEP = .55;
/* the highest thing at or a small step above y */
export function floorAt(x, z, y = 99) { let h = field(x, z); for (const d of decks) if (x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1) { const t = d.rise ? d.rise(x, z) : d.y; if (t <= y + STEP && t > h) h = t; } return h; }
/* pushes a round body out of whatever it stands in. Returns true if it touched something */
export function push(p, r, y, skip) {
  let hit = false; for (const o of rounds) { if (o.off || o.tag && o.tag === skip || y + 1.4 < o.y0 || y > o.y1) continue; const dx = p.x - o.x, dz = p.z - o.z, R = o.r + r, d = dx * dx + dz * dz; if (d < R * R && d > 1e-6) { const l = Math.sqrt(d); p.x = o.x + dx / l * R; p.z = o.z + dz / l * R; hit = true; } }
  for (const o of walls) { if (!o.on || y + 1.4 < o.y0 || y > o.y1) continue; const dx = p.x - o.x, dz = p.z - o.z, u = dx * o.c - dz * o.s, v = dx * o.s + dz * o.c, cu = clamp(u, -o.hx, o.hx), cv = clamp(v, -o.hz, o.hz); let eu = u - cu, ev = v - cv, d = eu * eu + ev * ev; if (d >= r * r) continue; hit = true; let nu = u, nv = v; if (d > 1e-8) { const l = Math.sqrt(d); nu = cu + eu / l * r; nv = cv + ev / l * r; } else if (o.hx - Math.abs(u) < o.hz - Math.abs(v)) nu = Math.sign(u || 1) * (o.hx + r); else nv = Math.sign(v || 1) * (o.hz + r); p.x = o.x + nu * o.c + nv * o.s; p.z = o.z - nu * o.s + nv * o.c; }
  return hit;
}
const onDeck = (x, z, y) => decks.some(d => x > d.x0 - .3 && x < d.x1 + .3 && z > d.z0 && z < d.z1 && Math.abs((d.rise ? d.rise(x, z) : d.y) - y) < .7);
/* one step of walking. b: { x, y, z, r }. drop: how far it may step down. Returns what stopped it: '' | 'wall' | 'edge' */
export function walk(b, dx, dz, drop = .75, skip) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .12)); let why = ''; dx /= n; dz /= n;
  for (let i = 0; i < n; i++) { const go = (ax, az) => { const q = { x: b.x + ax, z: b.z + az }; if (push(q, b.r, b.y, skip)) why = why || 'wall'; const l = Math.hypot(ax, az) || 1, f = floorAt(q.x, q.z, b.y), lost = !firm(b.x, b.z) && !onDeck(b.x, b.z, b.y), g = floorAt(q.x + ax / l * b.r * .6, q.z + az / l * b.r * .6, b.y); if (lost) { /* somehow off the firm ground: let them climb back */ if (f > b.y + 1.6) { why = 'wall'; return false; } b.x = q.x; b.z = q.z; b.y = f; return true; } if (!firm(q.x, q.z) && !onDeck(q.x, q.z, f)) { why = 'edge'; return false; } if (f > b.y + STEP || g > b.y + STEP + .35) { why = 'wall'; return false; } if (f < b.y - drop || g < b.y - drop) { why = 'edge'; return false; } b.x = q.x; b.z = q.z; b.y = f; return true; }; if (!go(dx, dz)) { const w = why; if (!go(dx, 0)) go(0, dz); why = w; } }
  return why;
}
/* is the way between two points clear of walls and drops? */
export function clear(a, b, r = .3) { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / .5), p = { x: 0, z: 0 }; let y = a.y; for (let i = 1; i < n; i++) { const t = i / n, x = p.x = mix(a.x, b.x, t), z = p.z = mix(a.z, b.z, t); if (push(p, r, y)) return false; const f = floorAt(x, z, y); if (Math.abs(f - y) > .8) return false; y = f; } return Math.abs(y - b.y) < 1; }
