/* The plan of the country: six lands, each one connected piece of ground five miles deep. A plan is only numbers and names (where the places lie,
   which trails join them, where the fires are), worked out the same way every time from the land's number, so the map can draw a land nobody is standing in.
   The guardian's ring always lies at (0, 0). The camp lies far to the south (+z) and the danger grows on the way north. */
import { holdOf, inHold, SHIFT, HX, HZ, COLS, ROWS as HROWS, TILE } from './holdplans.js';
export const SIZE = { W: 320, D: 270 + SHIFT, X0: -160, Z0: -40 };   /* the grid of one land, in metres, and its north-west corner */
export const PASS = -20.5, BACK = 219 + SHIFT;   /* walk north past the first, or south past the second, and you are in the next land */

const N = [
  { fight: ['Crowfoot Hollow', 'The Drowned Fold', 'Widow\u2019s Acre', 'Hangman\u2019s Rise', 'The Sunken Road', 'Cairnfield', 'Bleak Meadow', 'The Broken Plough'], glade: ['Fox\u2019s Hide', 'The Dry Well', 'Shepherd\u2019s Grave', 'A Quiet Hollow'], fire: ['Camp at Moorgate', 'Stile Fire', 'Ashbarrow Fire', 'The Last Hearth'], ring: 'The Birthing Stones' },
  { fight: ['Leech Pools', 'The Rope Walk', 'Black Sedge', 'Drownders\u2019 Reach', 'Rotting Jetty', 'The Eel Traps', 'Saltless Marsh', 'Fogmere'], glade: ['Heron\u2019s Nest', 'The Sunk Steps', 'Lantern Islet', 'Ferryman\u2019s Rest'], fire: ['Camp at Fenmouth', 'Causeway Fire', 'Reedcutters\u2019 Fire', 'The Green Hearth'], ring: 'The Drowned Ring' },
  { fight: ['The Char Pits', 'Cracked Causeway', 'Widowmaker Slope', 'The Smelting Yard', 'Burnt Hamlet', 'Slag Terraces', 'The Kiln Rows', 'Emberwash'], glade: ['The Cool Stone', 'Smith\u2019s Cache', 'The Unburnt Tree', 'Ash Cellar'], fire: ['Camp at Cindergate', 'Pilgrim\u2019s Coals', 'Slagside Fire', 'The Red Hearth'], ring: 'The Anvil Ring' },
  { fight: ['Windbreak Pines', 'The Frozen Column', 'Wolfless Pass', 'Snowblind Field', 'The Cracked Tarn', 'Hoarwood', 'Mourners\u2019 Drift', 'The White Toll'], glade: ['The Ice Cleft', 'Trapper\u2019s Store', 'A Still Grove', 'The Buried Sledge'], fire: ['Camp at Frostgate', 'Sentry\u2019s Fire', 'Lee Fire', 'The Pale Hearth'], ring: 'The Frozen Ring' },
  { fight: ['The Bitter Rows', 'Cider Press', 'Scarecrow Field', 'Waspwood', 'The Fallen Wall', 'Rotfruit Dell', 'Harvester\u2019s End', 'The Long Graft'], glade: ['The Root Cellar', 'Beekeeper\u2019s Hut', 'The One Good Tree', 'Picker\u2019s Hoard'], fire: ['Camp at Orchard Gate', 'Pickers\u2019 Fire', 'Windfall Fire', 'The Gold Hearth'], ring: 'The Harvest Ring' },
  { fight: ['Bellflower Bank', 'The Glass Brook', 'Moonsick Meadow', 'Sleepers\u2019 Row', 'The Violet Dark', 'Mothlight Steps', 'The Hollow Hymn', 'Nettle Choir'], glade: ['The Shut Eye', 'Dreamer\u2019s Cradle', 'The Lost Arch', 'A Ring of Caps'], fire: ['Camp at Valegate', 'Dew Fire', 'Watchers\u2019 Fire', 'The Violet Hearth'], ring: 'The Night Ring' }];

/* the great building of each land. It stands beside one of the fighting places, and that place bears its name */
export const MARKS = ['The Crow Watch', 'The Leaning Chapel', 'Chainhold', 'The Giant\u2019s Ribs', 'Millstone Farm', 'The Fallen Sleeper'];
/* Three places of a new kind in each land: whole little settlements and ruins one can walk through (sites.js builds them). And the names of what the bigger land added: fights, a fire, glades */
export const KINDS = [['hamlet', 'barrows', 'mill'], ['stilts', 'ferry', 'yard'], ['forge', 'minehead', 'street'], ['outpost', 'ship', 'sleds'], ['press', 'chapel', 'fair'], ['cloister', 'garden', 'bridge']];
const MORE = [
  { fight: ['Gibbet Cross', 'The Peat Cuttings', 'Magpie Knoll'], fire: 'Tollgate Fire', glade: ['The Leaning Stile', 'Pedlar\u2019s Rest'], site: ['Nettlewick', 'The Seven Barrows', 'Grindle Mill'] },
  { fight: ['The Bone Weir', 'Candle Marsh', 'Netmenders\u2019 Flat'], fire: 'Punters\u2019 Fire', glade: ['The Dry Hummock', 'Bittern Hide'], site: ['Heronstead', 'The Last Ferry', 'The Drowned Yard'] },
  { fight: ['Bellows Gulch', 'The Broken Carts', 'Clinker Field'], fire: 'Colliers\u2019 Fire', glade: ['The Quench Pool', 'Tinker\u2019s Ledge'], site: ['The Cold Forge', 'Gallowdeep Mine', 'Cooper\u2019s Row'] },
  { fight: ['The Tusk Field', 'Icefall Shelf', 'Gravediggers\u2019 Rest'], fire: 'Lantern Post Fire', glade: ['The Blue Hollow', 'Snow Hare\u2019s Form'], site: ['The Last Outpost', 'The Winter Gull', 'Sledmakers\u2019 Camp'] },
  { fight: ['Crookback Lane', 'The Spilled Harvest', 'Blackberry Bank'], fire: 'Cartwheel Fire', glade: ['The Swing Tree', 'Hen Hollow'], site: ['Oldmash Cider House', 'The Reapers\u2019 Chapel', 'The Hushed Fair'] },
  { fight: ['Whisper Terraces', 'The Fallen Choir', 'Moth Lanterns'], fire: 'Starlit Fire', glade: ['The Still Basin', 'Glow-worm Bank'], site: ['The Sleeping Cloister', 'The Garden of Faces', 'The Singing Bridge'] }];

/* the stronghold before the guardian's ring (holdplans.js), and the bonfire inside its south gate */
export const HOLDS = [['Mournwall Keep', 'The Gatehouse Fire'], ['The Sunken Priory', 'The Cloister Fire'], ['Slagmaw Works', 'The Stokers\u2019 Fire'], ['Hoarfast', 'The Portcullis Fire'], ['Harrowgate', 'The Threshing Fire'], ['The Stair of Sleep', 'The Sleepless Fire']];

/* finds the clearest spot for the great building: 22 metres wide and 20 deep, its front on the edge of the place, away from every fire and other place. The places themselves never move */
function site(p, i) {
  let best = null; const E = [[-11, 1], [0, 1], [11, 1], [-11, -6], [11, -6], [-11, -13], [11, -13], [-11, -20], [0, -20], [11, -20], [-5.5, -20], [5.5, -20]], q = p.places[i];
  for (const [fx, fz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) for (let sh = -6; sh <= 6; sh += 3) {
    const off = Math.sqrt(Math.max(0, q.rad * q.rad - sh * sh)); if (off < q.rad * 0.6) continue; const X = Math.round(q.x - fx * (off + 0.5) + fz * sh), Z = Math.round(q.z - fz * (off + 0.5) - fx * sh); let m = 30;
    for (const [u, v] of E) { const x = X + fx * v + fz * u, z = Z + fz * v - fx * u; m = Math.min(m, 154 - Math.abs(x), z + 34, 212 - z); if (Math.abs(x) < 30 && z < 24) m = Math.min(m, Math.hypot(x, z) - 24); for (const o of p.places) if (o !== q) m = Math.min(m, Math.hypot(o.x - x, o.z - z) - o.rad * 1.22 - 2); }
    m -= Math.abs(sh) * 0.1; if (!best || m > best.m) best = { m, i, x: X, z: Z, fx, fz }; }
  return best;
}

/* north to south: how many of each kind of place lie in each mile. F fight, f fire, g hidden glade */
const ROWS = [['F', 'F', 'g'], ['F', 'f', 'F', 'g'], ['F', 'F', 'f', 'g'], ['F', 'f', 'F', 'g']];
/* the fight place whose name each landmark replaces */
const GONE = ["Cairnfield","The Eel Traps","Cracked Causeway","Hoarwood","Scarecrow Field","The Hollow Hymn"];
const plans = new Map();
export const seeded = seed => { let a = (seed * 2654435761) >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
/* which place each land's great building stands by, one letter for each land, as saves have always known it */
const MARKED = 'cc17ff1cff7cf33ff338c3f3f11f13c7c11f3c31cffcfc1cfffc1ffff11e31ecc1ccffc3cc3cf1431c333f73338cf17ff1f8c33fffff1c48cc1cf1ffc471cf4c7c1ff7311ff7838f3c384fc33f1cb11cccf3feffcfcfffc1cfc873ff1f3cc1fc1c1fce113cfbffc11f7f1fcf3111cfcccf74fc711cc1cc3fccc13c3c4f7fc33c3fcffc11ccfc1fc3ff317fc33111ffff17f14c3ff1c3';

/* the first seventeen places, in the order, with the names and roughly in the spots they have had since the country was first drawn: every save and every errand counts on them */
function first(band) {
  const r = seeded(band * 7919 + 131), names = N[band % N.length], P = [], deck = names.fight.slice(), hides = names.glade.slice(), take = l => l.splice(r() * l.length | 0, 1)[0];
  const add = (type, name, x, z, rad, off) => { P.push({ i: P.length, type, name, x, z, rad, off, mile: band * 5 + off, links: [] }); return P[P.length - 1]; };
  const side = r() < 0.5 ? -1 : 1; add('camp', names.fire[0], side * (12 + r() * 34), 117, 8.5, 1); let nf = 1, big = r() * 8 | 0, fights = 0;
  ROWS.forEach((row, k) => { const kinds = row.slice(); for (let i = kinds.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    kinds.forEach((t, i) => { const n = kinds.length, x = -84 + 168 * (i + 0.5) / n + (r() - 0.5) * 16, z = [93, 69, 46, 25][k] + (r() - 0.5) * 13; if (t === 'F') { add('fight', take(deck), x, z, fights++ === big ? 14 : 8.5 + r() * 3, k + 1); } else if (t === 'f') add('fire', names.fire[nf++], x, z, 5.4, k + 1); else add('glade', take(hides), x, z, 3.8, k + 1); }); });
  add('ring', names.ring, 0, 0, 10, 5); return { P, side };
}
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), HI = 146, bound = q => { q.x = Math.max(-HI + q.rad, Math.min(HI - q.rad, q.x)); q.z = Math.max(Math.abs(q.x) > 58 ? -14 + q.rad : 34, Math.min(180 - q.rad, q.z)); };
/* places that would touch are eased apart; the great building's ground is kept free */
function ease(P, yard, n = 80, gap = 13) { const ring = P[16]; for (let t = 0; t < n; t++) { for (const a of P) for (const b of P) if (a.i < b.i) { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, want = a.rad + b.rad + (a === ring || b === ring ? 18 : gap); if (d < want) { const s = (want - d) * 0.25; for (const [q, e] of [[a, -1], [b, 1]]) if (q !== ring && q.type !== 'camp' && !(yard && q.i === yard.i)) { q.x += dx / d * s * e; q.z += dz / d * s * e; bound(q); } } }
    if (yard) for (const q of P) if (q !== ring && q.type !== 'camp' && q.i !== yard.i) { const dx = q.x - yard.cx, dz = q.z - yard.cz, d = Math.hypot(dx, dz) || 1, want = q.rad + 20; if (d < want) { q.x += dx / d * (want - d) * 0.5; q.z += dz / d * (want - d) * 0.5; bound(q); } } } }

/* a road from one place to another: it bends like something people wore into the ground, and swings wide of whatever is not its business */
function curve(p, a, b, r, yard, sway = 1) {
  const ring = b.type === 'ring', bx = b.x, bz = ring ? 14 : b.z, len = Math.hypot(bx - a.x, bz - a.z) || 1, n = Math.max(3, Math.round(len / 3)), px = -(bz - a.z) / len, pz = (bx - a.x) / len, s1 = (r() < 0.5 ? -1 : 1) * (0.55 + r() * 0.45) * Math.min(10, len * 0.15) * sway, s2 = (r() - 0.5) * Math.min(9, len * 0.13) * sway, T = [];
  for (let k = 0; k <= n; k++) { const t = k / n, w = Math.sin(t * Math.PI) * s1 + Math.sin(t * Math.PI * 2) * s2 + Math.sin(t * Math.PI * 3) * s2 * 0.3; T.push([a.x + (bx - a.x) * t + px * w, a.z + (bz - a.z) * t + pz * w]); }
  const shy = p.places.filter(q => q !== a && q !== b).map(q => [q.x, q.z, q.rad + (q.type === 'ring' ? 14 : 6)]); if (yard) for (const v of [-4, -11, -17]) for (const u of [-6, 6]) shy.push([yard.x + yard.fx * v + yard.fz * u, yard.z + yard.fz * v - yard.fx * u, 10.5]);
  for (let t = 0; t < 36; t++) { for (let k = 1; k < n; k++) { const q = T[k]; for (const [x, z, w] of shy) { const dx = q[0] - x, dz = q[1] - z, d = Math.hypot(dx, dz) || 0.1; if (d < w) { q[0] += dx / d * (w - d) * 0.5; q[1] += dz / d * (w - d) * 0.5; } } q[0] = Math.max(-151, Math.min(151, q[0])); q[1] = Math.max(-30, Math.min(208, q[1])); }
    if (t % 3 === 0) for (let k = 1; k < n; k++) { const q = T[k], u = T[k - 1], v = T[k + 1]; q[0] = q[0] * 0.8 + (u[0] + v[0]) * 0.1; q[1] = q[1] * 0.8 + (u[1] + v[1]) * 0.1; } }
  return T.map(q => [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10]);
}

export function plan(band) {
  if (plans.has(band)) return plans.get(band); const { P, side } = first(band), L = band % N.length, r = seeded(band * 6151 + 77), ring = P[16], more = MORE[L], o = { band, places: P, trails: [], ring: 16, side };
  for (const q of P) if (q !== ring) { if (q.type === 'camp') { q.x *= 1.5; q.z = 197; } else { q.x *= 1.62; q.z = 48 + (q.z - 25) * 1.62; bound(q); } } ease(P, null, 60, 20);
  /* the great building always takes the same name off the land's list, on every turn of the country */
  const gone = P.find(q => q.name === GONE[L]), mi = parseInt(MARKED[band] || 'x', 16) || P.find(q => q.type === 'fight').i, was = P[mi].name; if (gone && gone.i !== mi) gone.name = was; P[mi].name = MARKS[L]; P[mi].mark = true;
  const yard = site(o, mi); yard.name = MARKS[L]; yard.cx = yard.x - yard.fx * 10; yard.cz = yard.z - yard.fz * 10; o.mark = yard;
  /* what came with the bigger land: always after the first seventeen, always in this order */
  const fresh = [...more.fight.map(n => ['fight', n]), ['fire', more.fire], ...more.glade.map(n => ['glade', n]), ...more.site.map((n, k) => ['site', n, KINDS[L][k]])].map(([type, name, kind]) => ({ i: 0, type, name, kind, x: 0, z: 0, rad: type === 'site' ? 13 + r() * 2 : type === 'fire' ? 5.4 : type === 'glade' ? 3.8 : 9 + r() * 3, off: 1, mile: 0, links: [] }));
  const put = [...fresh.slice(6), fresh[3], ...fresh.slice(0, 3), ...fresh.slice(4, 6)], set = P.slice(), sites = [];
  for (const q of put) { let best = null; const same = set.filter(e => e.type === q.type); for (let t = 0; t < 240; t++) { const x = (r() - 0.5) * 2 * (HI - q.rad), z = Math.abs(x) > 60 ? -8 + q.rad + r() * (182 - 2 * q.rad) : 34 + r() * (146 - q.rad); let m = Math.min(40, Math.hypot(x - yard.cx, z - yard.cz) - q.rad - 16); for (const e of set) m = Math.min(m, Math.hypot(e.x - x, e.z - z) - e.rad - q.rad); for (const e of same) m = Math.min(m, Math.hypot(e.x - x, e.z - z) * 0.45); m += r() * 3; if (!best || m > best[0]) best = [m, x, z]; } q.x = best[1]; q.z = best[2]; set.push(q); }
  for (const q of fresh) { q.i = P.length; P.push(q); if (q.type === 'site') sites.push(q.i); } ease(P, yard);
  for (const q of fresh) { q.off = q.z > 140 ? 1 : q.z > 102 ? 2 : q.z > 64 ? 3 : 4; q.mile = band * 5 + q.off; }
  for (const q of P) { q.x = Math.round(q.x * 10) / 10; q.z = Math.round(q.z * 10) / 10; }
  /* the roads: neighbours that nobody else stands between are joined, so one can walk in rounds and never far without a turning */
  const T = o.trails, sway = L === 1 ? 0.8 : 1, join = (a, b, wide) => { if (a.links.includes(b.i)) return; a.links.push(b.i); b.links.push(a.i); const t = [a.i, b.i, wide]; t.pts = curve(o, a, b, r, yard, sway); T.push(t); }, main = P.filter(q => q.type !== 'glade' && q !== ring), camp = P[0];
  const pairs = []; for (const a of main) for (const b of main) if (a.i < b.i) { const d = far(a, b); let k = 0; for (const c of main) if (c !== a && c !== b) { const m = Math.max(far(a, c), far(b, c)); if (m < d) k++; } if (Math.abs(a.x) < 40 && a.z < 60 && b.z < 60 && a.x * b.x < 0) k++; if (!k || k === 1 && d < 74 && r() < 0.35) pairs.push([a, b, d, k]); } pairs.sort((x, y) => x[2] - y[2]);
  { const c = main.filter(q => q !== camp && q.type !== 'site').sort((a, b) => far(a, camp) - far(b, camp)); join(camp, c[0], 3.1); }
  for (const [a, b, , k] of pairs) join(a, b, k ? 2.4 : a.type === 'fire' || b.type === 'fire' || a === camp ? 3.1 : 2.7);
  for (const q of P) if (q.type === 'glade') join(q, main.filter(e => e !== camp).sort((a, b) => far(a, q) - far(b, q))[0], 1.7);
  { const n = main.filter(q => q.z > 22 && q !== camp && q.type !== 'site').sort((a, b) => far(a, ring) - far(b, ring)); join(n[0], ring, 3.2); const m = n.find(q => q !== n[0] && q.x * n[0].x < 0) || n[1]; join(m, ring, 2.8); }
  for (const i of sites) { const q = P[i], b = P[q.links[0]] || P[0], t = T.find(e => e[0] === i && e[1] === b.i || e[1] === i && e[0] === b.i), e = t ? (t[0] === i ? t.pts[Math.min(6, t.pts.length - 1)] : t.pts[Math.max(0, t.pts.length - 7)]) : [b.x, b.z]; q.turn = Math.atan2(e[0] - q.x, e[1] - q.z); }
  /* a settlement has one way in: every other road that comes to it goes round the outside to the front */
  for (const i of sites) { const q = P[i], R = 14.6; for (const t of T) { if (t[0] !== i && t[1] !== i) continue; const p = t[0] === i ? t.pts.slice().reverse() : t.pts.slice(); while (p.length > 2 && Math.hypot(p[p.length - 1][0] - q.x, p[p.length - 1][1] - q.z) < R + 0.8) p.pop();
    const e = p[p.length - 1], a0 = Math.atan2(e[0] - q.x, e[1] - q.z), d = Math.atan2(Math.sin(q.turn - a0), Math.cos(q.turn - a0)), n = Math.floor(Math.abs(d) * R / 3); for (let k = 1; k < n; k++) p.push([q.x + Math.sin(a0 + d * k / n) * R, q.z + Math.cos(a0 + d * k / n) * R]); for (const u of [12.6, 9.6, 6.6, 3.4, 0]) p.push([q.x + Math.sin(q.turn) * u, q.z + Math.cos(q.turn) * u]);
    t.pts = (t[0] === i ? p.reverse() : p).map(w => [Math.round(w[0] * 10) / 10, Math.round(w[1] * 10) / 10]); } }
  o.spurs = spurs(o, r, yard); o.sites = sites; o.fires = P.filter(q => q.type === 'camp' || q.type === 'fire').map(q => q.i); o.glades = P.filter(q => q.type === 'glade').map(q => q.i);
  fort(o); plans.set(band, o); return o;
}

/* the land was laid out with the ring at its northern foot. Now all of it but the ring moves south, and the stronghold stands in the gap: the roads that went to the ring end at its gate, and any other goes round it.
   Its fire and the stronghold itself come last in the list of places, so that everything a save remembers keeps its number */
function fort(o) {
  const P = o.places, ring = P[o.ring], h = o.hold = holdOf(o.band); for (const q of P) if (q !== ring) q.z = Math.round((q.z + SHIFT) * 10) / 10; o.mark.z += SHIFT; o.mark.cz += SHIFT; for (const q of o.spurs) { q.z += SHIFT; for (const w of q.pts) w[1] += SHIFT; }
  const names = HOLDS[o.band % N.length], add = (type, name, x, z, rad) => { const q = { i: P.length, type, name, x, z, rad, off: 4, mile: o.band * 5 + 4, links: [] }; P.push(q); return q; }, foot = add('fire', names[1], h.fire.x, h.fire.z, 5.4), keep = add('hold', names[0], 0, HZ + HROWS * TILE / 2, 24);
  for (const q of P) if (q !== ring && q !== foot && q !== keep) { const m = q.rad + 3 - Math.max(HX - q.x, q.x - HX - COLS * TILE, HZ - q.z, q.z - HZ - HROWS * TILE); if (m > 0) { const dx = Math.sign(q.x) * m; q.x += dx; for (const t of o.trails) for (const [a, e, f] of [[t[0], 0, 1], [t[1], t.pts.length - 1, -1]]) if (a === q.i) for (let k = 0; k < 3; k++) t.pts[e + f * k][0] += dx * (1 - k / 3); } }   /* a place that would lie under the walls stands beside them */
  const south = HZ + HROWS * TILE, west = HX, east = HX + COLS * TILE, pad = 6; for (const t of o.trails) { for (const w of t.pts) w[1] += SHIFT; const up = t[1] === o.ring; if (up) { t[1] = foot.i; const a = P[t[0]]; a.links[a.links.indexOf(o.ring)] = foot.i; foot.links.push(a.i); }
    const n = t.pts.length, T = t.pts; for (let r = 0; r < 14; r++) { for (let k = 1; k < n - 1; k++) { const w = T[k]; if (up && k > n - 4 || !inHold(w[0], w[1], pad)) continue; const s = south + pad - w[1], l = w[0] - west + pad, e = east + pad - w[0], m = Math.min(s, l, e); if (m === s) w[1] = south + pad; else w[0] = m === l ? west - pad : east + pad; } for (let k = 1; k < n - 1; k++) for (const e of [0, 1]) T[k][e] = T[k][e] * 0.7 + (T[k - 1][e] + T[k + 1][e]) * 0.15; }
    for (const w of T) { w[0] = Math.round(w[0] * 10) / 10; w[1] = Math.round(w[1] * 10) / 10; } }
  /* a road that would run through the great building goes round it instead */
  { const m = o.mark, side = w => (w[0] - m.x) * m.fz - (w[1] - m.z) * m.fx, deep = w => (w[0] - m.x) * m.fx + (w[1] - m.z) * m.fz, within = (w, g) => Math.abs(side(w)) < 10 + g && deep(w) < g - 1 && deep(w) > -20 - g; for (const t of o.trails) { const T = t.pts, n = T.length; if (!T.slice(1, -1).some(w => within(w, 0))) continue; const e = Math.sign(side(T[0]) + side(T[n - 1])) || 1; for (let r = 0; r < 14; r++) { for (let k = 1; k < n - 1; k++) if (within(T[k], 3)) { const d = 13.5 * e - side(T[k]); T[k][0] += d * m.fz; T[k][1] -= d * m.fx; } for (let k = 1; k < n - 1; k++) for (const q of [0, 1]) T[k][q] = T[k][q] * 0.7 + (T[k - 1][q] + T[k + 1][q]) * 0.15; } for (const w of T) { w[0] = Math.round(w[0] * 10) / 10; w[1] = Math.round(w[1] * 10) / 10; } } }
  o.fires.push(foot.i); ring.links = [keep.i]; keep.links = [foot.i, o.ring]; foot.links.push(keep.i); o.keep = keep.i; o.foot = foot.i;
}

/* paths that leave the road for no reason one can see from it. There is always something at the end */
function spurs(o, r, yard) {
  const out = [], pts = o.trails.flatMap(t => (t.pts || []).map(q => [q[0], q[1], t[2]])), free = (x, z, d) => Math.abs(x) < 146 && z > -28 && z < 200 && Math.hypot(x, z) > 32 && Math.hypot(x - yard.cx, z - yard.cz) > 20 + d && o.places.every(q => Math.hypot(q.x - x, q.z - z) > q.rad + 5 + d) && out.every(q => Math.hypot(q.x - x, q.z - z) > 34);
  for (let t = 0; t < 900 && out.length < 9; t++) { const tr = o.trails[r() * o.trails.length | 0]; if (tr[2] < 2 || tr.pts.length < 9) continue; const k = 3 + (r() * (tr.pts.length - 6) | 0), a = tr.pts[k], b = tr.pts[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, e = r() < 0.5 ? -1 : 1, d = 17 + r() * 10, lean = (r() - 0.5) * 12, x = a[0] - (b[1] - a[1]) / l * e * d + (b[0] - a[0]) / l * lean, z = a[1] + (b[0] - a[0]) / l * e * d + (b[1] - a[1]) / l * lean;
    if (!free(x, z, 4.5) || !free(a[0], a[1], -2) || pts.some(q => Math.hypot(q[0] - x, q[1] - z) < 12.5)) continue; const way = [], bow = (r() - 0.5) * 9; for (let i = 0; i <= 8; i++) { const u = i / 8, w = Math.sin(u * Math.PI) * bow; way.push([Math.round((a[0] + (x - a[0]) * u + (z - a[1]) / d * w) * 10) / 10, Math.round((a[1] + (z - a[1]) * u - (x - a[0]) / d * w) * 10) / 10]); }
    out.push({ x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, rad: 4, pts: way, k: out.length, t: o.trails.indexOf(tr) }); }
  return out;
}
