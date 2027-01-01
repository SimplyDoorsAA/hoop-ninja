/* Those with names of their own, one in every land, and the work that is pinned up in Moorgate. */
import { floorAt } from './land.js'; import { play as snd } from './sound.js';
const FIRE = { kind: 'fire', c: [1.25, .24, .03], dmg: 20, free: true }, ICE = { kind: 'glass', c: [.16, .34, .50], dmg: 18, free: true }, ROT = { kind: 'rot', c: [.19, .25, .03], g: [.09, .11, .02], dmg: 9, stay: 2.6, free: true }, PALE = { kind: 'rot', c: [.34, .40, 1.3], g: [.16, .18, .60], dmg: 11, stay: 2.8, free: true }, DEEP = { kind: 'hands', c: [.05, .30, .38], dmg: 20, free: true };
const GRAVE = { kind: 'grave', c: [.42, .40, .34], dmg: 18, stay: 2.4, free: true };
/* what each adds to the blows of its kind: seen on the ground before it bites */
const ring = (o, n, r, size, wait) => (f, W) => { for (let i = 0; i < n; i++) { const a = f.yaw + i / n * 6.2832; W.fireAt(f.b.x + Math.sin(a) * r, f.b.z + Math.cos(a) * r, size, wait + (i % 2) * .16, o); } };
const line = (o, n, size) => (f, W) => { for (let i = 1; i <= n; i++) W.fireAt(f.b.x + Math.sin(f.yaw) * (.9 + i * 1.3), f.b.z + Math.cos(f.yaw) * (.9 + i * 1.3), size, .40 + i * .11, o); };
const fan = (o, n, size) => (f, W) => { for (const e of [-.55, 0, .55]) for (let i = 1; i <= n; i++) W.fireAt(f.b.x + Math.sin(f.yaw + e) * (1 + i * 1.4), f.b.z + Math.cos(f.yaw + e) * (1 + i * 1.4), size, .46 + i * .12, o); };
const quake = (f, W) => { snd('stone'); W.view.shake = Math.max(W.view.shake, .5); W.shock(f.b.x, f.b.y, f.b.z, f, { r: 6, t: .85, dmg: 18 }); };
/* k: size, hp and dmg: times those of its kind, on: which blows carry the extra, was: whose place it takes, when: not before */
export const NAMED = {
  toller: { land: 'harrow', kind: 'ghoul', at: [-22.6, 6.8, 2.4], was: 1, when: s => s.boss, name: 'Old Haddick', say: 'Who rang for the dead, and kept on', k: 1.28, hp: 2.3, dmg: 1.15, tint: 0xc8a890, eyes: [1, .35, .08], on: ['slam'], sig: quake, loot: 'haddick', gold: 60 },
  jory: { land: 'moor', kind: 'rot', at: [-28.1, 3.3, 1.5], name: 'Ashen Jory', say: 'Who went back for his boots', k: 1.3, hp: 2.3, dmg: 1.15, tint: 0xd09078, on: ['swipe', 'back'], sig: fan(FIRE, 2, .85), loot: 'cindertooth', gold: 90 },
  marrow: { land: 'fen', kind: 'stalker', at: [11.6, 12.6, -1.4], name: 'Long Marrow', say: 'Who has never once been heard', k: 1.3, hp: 2.6, dmg: 1.2, tint: 0x9ac0a0, on: ['leap'], sig: ring(ROT, 5, 1.9, .8, .5), loot: 'marrowpike', gold: 100 },
  dray: { land: 'quarry', kind: 'hewer', at: [26.6, 5.4, -1.6], name: 'Foreman Dray', say: 'Who says it is not time to go home', k: 1.26, hp: 2.3, dmg: 1.15, tint: 0xf0dcb8, on: ['slam', 'back'], sig: line(GRAVE, 4, .62), loot: 'pitching', gold: 110 },
  sow: { land: 'cinder', kind: 'burrower', at: [-25.8, 7.7, 1.5], name: 'The Kiln Sow', say: 'Who eats the coals, and asks for more', k: 1.3, hp: 2.2, dmg: 1.2, tint: 0xe08868, on: ['claw2', 'snap'], sig: ring(FIRE, 6, 2.3, .9, .55), loot: 'kilnsplitter', gold: 130 },
  winterhide: { land: 'frost', kind: 'bonehide', at: [10.8, 19.9, -2.4], name: 'Winterhide', say: 'Whom eleven hunters found', k: 1.22, hp: 2.1, dmg: 1.2, tint: 0xa8ccf0, on: ['gore2', 'stomp'], sig: line(ICE, 5, .85), loot: 'hoarfrost', gold: 140 },
  brothers: { land: 'orchard', kind: 'twinwick', at: [-9, -1.3, .6], name: 'The Brothers Pell', say: 'Who still do not agree', k: 1.3, hp: 2.3, dmg: 1.2, tint: 0xe8c070, on: ['butt', 'slash'], sig: ring(FIRE, 5, 2.0, .85, .5), loot: 'windfall', gold: 170 },
  cap: { land: 'vale', kind: 'nightcap', at: [-11, -.8, 1.4], name: 'Grandmother Cap', say: 'Who was here before the vale was', k: 1.3, hp: 2.3, dmg: 1.2, tint: 0xa0a8ff, on: ['butt'], sig: ring(PALE, 6, 2.2, .9, .5), loot: 'sleepers', gold: 180 },
  undertow: { land: 'wall', kind: 'drowned', at: [-.2, -1.6, .2], name: 'Sergeant Ebb', say: 'Who was told to hold the gate', k: 1.25, hp: 2.2, dmg: 1.15, tint: 0x88b8c8, on: ['slam'], sig: quake, loot: 'ebbgate', gold: 220 },
  heron: { land: 'shore', kind: 'wader', at: [1.2, 2.3, .4], name: 'The Grey Heron', say: 'Who stands so still, and so close', k: 1.3, hp: 2.4, dmg: 1.15, tint: 0xb0c0d8, on: ['rake', 'leap'], sig: line(DEEP, 4, .85), loot: 'heronbill', gold: 240 } };
/* its kind's numbers, made its own */
export function own(C, N) { const acts = {}; for (const [n, a] of Object.entries(C.acts)) { const q = acts[n] = { ...a, hit: a.hit.map(h => [h[0], { ...h[1], reach: h[1].reach * (1 + (N.k - 1) * .8), dmg: Math.round(h[1].dmg * N.dmg) }, ...h.slice(2)]) }; if (N.on.includes(n)) { const t = a.hit[0]?.[0] ?? a.cast?.[0]?.[0] ?? .9; q.cast = [...(a.cast || []), [t + .03, N.sig]].sort((x, y) => x[0] - y[0]); } } return { ...C, name: N.name, hp: C.hp * N.hp, poise: C.poise * 1.7, tall: C.tall * N.k, r: C.r * (1 + (N.k - 1) * .7), heavy: true, loot: C.loot, acts }; }
/* bigger, and another colour */
export function mark(r, N) { r.k *= N.k; r.root.scale.setScalar(r.k); r.mat?.color.multiply({ r: (N.tint >> 16) / 255, g: (N.tint >> 8 & 255) / 255, b: (N.tint & 255) / 255 }); }
/* who stands in this land today */
export const standing = (s, land, foes = []) => { let F = foes.map(f => [...f]); for (const id in NAMED) { const N = NAMED[id]; if (N.land !== land || N.when && !N.when(s)) continue; if (s.named?.[id]) continue; if (N.was) F = F.filter(f => Math.hypot(f[1] - N.at[0], f[2] - N.at[1]) > 1); F.push([N.kind, ...N.at, { named: id }]); } return F; };
/* ---- work for hire. The count starts when it is taken down from the board ---- */
export const JOBS = [
  { id: 'graves', land: 'harrow', t: 'Put them back', s: 'Dirge Ghouls on Harrow Stair will not stay buried.', kinds: ['ghoul'], n: 4, gold: 45, give: [['oak', 4]] },
  { id: 'reeds', land: 'harrow', t: 'Something in the reeds', s: 'Bog Stalkers have learned where the children play.', kinds: ['stalker'], n: 5, gold: 50, give: [['herb', 6]] },
  { id: 'wings', land: 'moor', t: 'Dust on the washing', s: 'Grave Moths. Odda has done the sheets three times.', kinds: ['moth'], n: 6, gold: 75, give: [['tear', 1]] },
  { id: 'rots', land: 'moor', t: 'The smell from the causeway', s: 'It walks, and there is more than one of it.', kinds: ['rot'], n: 6, gold: 75, give: [['stone', 6]] },
  { id: 'spores', land: 'fen', t: 'A clean breath', s: 'Sporemaws are upwind of the town.', kinds: ['sporemaw', 'nightcap'], n: 6, gold: 90, give: [['cap', 12]] },
  { id: 'hewers', land: 'quarry', t: 'Stone walks', s: 'The quarrymen have not stopped. They do not seem to know what for.', kinds: ['hewer'], n: 6, gold: 110, give: [['stone', 12]] },
  { id: 'kilns', land: 'cinder', t: 'Pests in the kilns', s: 'Anything with more legs than manners.', kinds: ['tick', 'burrower'], n: 9, gold: 120, give: [['scrap', 8]] },
  { id: 'hides', land: 'frost', t: 'Bone for buttons', s: 'Quill will not say what the buttons are for.', kinds: ['bonehide', 'rime'], n: 7, gold: 140, give: [['ember', 2]] },
  { id: 'apples', land: 'orchard', t: 'Not fit to pick', s: 'The orchard is full of heads, and thread.', kinds: ['twinwick', 'threadwright'], n: 7, gold: 170, give: [['oak', 10], ['stone', 6]] },
  { id: 'night', land: 'vale', t: 'Lights that fly', s: 'Ashwings. They come down where it is warm, and that is us.', kinds: ['ashwing'], n: 7, gold: 180, give: [['tear', 2]] },
  { id: 'relief', land: 'wall', t: 'Relieve the watch', s: 'The king\u2019s men are still on duty. Somebody ought to tell them.', kinds: ['drowned', 'wader', 'bellows'], n: 12, gold: 260, give: [['ember', 2], ['tear', 2]] } ];
const done = (s, j) => j.kinds.reduce((a, k) => a + (s.slain?.[k] || 0), 0);
/* 0: not yet taken, 1: under way, 2: finished and not paid, 3: paid */
export function state(s, j) { const q = s.jobs?.[j.id]; if (q === undefined) return { st: 0, n: 0 }; if (q === 'paid') return { st: 3, n: j.n }; const n = Math.min(j.n, done(s, j) - q); return { st: n >= j.n ? 2 : 1, n }; }
export function takeJob(s, j) { (s.jobs ||= {})[j.id] = done(s, j); }
export function payJob(s, j) { s.jobs[j.id] = 'paid'; }
export const owed = s => JOBS.filter(j => state(s, j).st === 2).length + Object.keys(NAMED).filter(id => s.named?.[id] === 1).length;
