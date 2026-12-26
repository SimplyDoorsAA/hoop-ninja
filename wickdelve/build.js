/* Wickdelve builds: gear with random powers, Motes that change your moves, the Lantern Web and the workbench.
   Everything here is kept in the one Wickdelve save. Nothing costs real money. */
import { relic, shrine as darkShrine } from './relics.js';
import { makeChests } from './chests.js';
import { pillar, mow } from './propkit.js';
import { cleanGems, makeGems, GEMS_CSS } from './gems.js';
import { SETS, ARMS, lookOf, baseName, setOf, setWearer, setName } from './items.js';
import { makeSetFight } from './setfight.js';
import { makeBag, BAG_CSS } from './bag.js';
import { rollWard, cleanWard, wardText, temperWard, cleanBrands } from './elements.js';
export const STATS = {
  life: ['life', 6, v => `+${v} life`, 'Hearty'], dmg: ['damage', 2, v => `+${v}% damage`, 'Fierce'], less: ['less damage taken', 1.5, v => (v < 0 ? `take ${-v}% more damage` : `${v}% less damage taken`), 'Sturdy'],
  haste: ['attack speed', 2, v => (v < 0 ? `attacks ${-v}% slower` : `attacks ${v}% faster`), 'Nimble'], speed: ['move speed', 2, v => (v < 0 ? `move ${-v}% slower` : `move ${v}% faster`), 'Fleet'], crit: ['double hits', 1.5, v => `+${v}% double hits`, 'Keen'],
  glint: ['Glints', 5, v => `+${v}% Glints`, 'Gilded'], xp: ['experience', 4, v => `+${v}% experience`, 'Wise'], dash: ['roll return', 4, v => `rolls return ${v}% faster`, 'Windy'], art: ['Art return', 4, v => `Arts return ${v}% faster`, 'Clever'],
  boss: ['guardian damage', 5, v => `+${v}% damage to guardians`, 'Bold'], find: ['gear found', 4, v => `+${v}% gear found`, 'Lucky'], regen: ['life back', 1, v => `+${v} life every 10 seconds`, 'Warm'], ember: ['ember healing', 20, v => `healing embers heal ${v}% more`, 'Glowing'] };
const GEAR_STATS = ['life', 'dmg', 'less', 'haste', 'speed', 'crit', 'glint', 'xp', 'dash', 'art', 'boss', 'find'];
/* powers that suit a weapon. Every weapon also adds plain damage, which is always the first line it shows */
const ARM_STATS = ['haste', 'crit', 'boss', 'art', 'life', 'regen'];
export const HAND = { blade: 'sword', reaver: 'axes', archer: 'bow', mage: 'rod' };   /* the weapon of each class */
export const SLOTS = { cap: 'Cap', coat: 'Coat', grips: 'Grips', boots: 'Boots' };
export const TIERS = [['Plain', '#d6e3e7', 0xd6e3e7], ['Bright', '#7fc4ff', 0x7fc4ff], ['Gleaming', '#ffd95a', 0xffd95a], ['Radiant', '#ff9a5a', 0xff9a5a]];
export const BAG = 40, ARMS_BAG = 20, COST = { polish: 3, temper: 6, shuffle: 10, kindle: 15 };
export const MOTES = {
  kindle: ['Kindling Mote', 'hits set monsters burning'], rime: ['Rime Mote', 'hits chill monsters, so they slow down'], arc: ['Arc Mote', 'each hit jumps to one more monster nearby'], heavy: ['Heavy Mote', 'this move hits 25% harder'],
  sip: ['Sip Mote', 'hits give back a little life'], echo: ['Echo Mote', 'one hit in five lands twice'], burst: ['Burst Mote', 'monsters beaten by this move burst and hurt others nearby'], gilt: ['Gilt Mote', 'monsters beaten by this move can drop Glints'],
  gust: ['Gust Mote', 'hits throw monsters much further back'], keen: ['Keen Mote', '+15% double hits with this move'] };
export const SKILLS = { attack: ['Attack', [1, 6, 12]], special: ['Special', [3, 9, 15]], art: ['Art', [4, 10]] };

/* ----- the Lantern Web: 51 lights around the Wick, in three arms joined by rings ----- */
export const WEB = (() => {
  const N = { wick: { x: 50, y: 50, name: 'The Wick', big: 2, arm: 'c', add: {}, to: [] } }, rad = a => a * Math.PI / 180;
  const put = (id, r, a, arm, add, name, big = 0) => { N[id] = { x: 50 + Math.cos(rad(a)) * r, y: 50 + Math.sin(rad(a)) * r, arm, add, name: name || '', big, to: [] }; }, link = (a, b) => { N[a].to.push(b); N[b].to.push(a); };
  const ARMS = [
    ['m', -90, [{ dmg: 3 }, { dmg: 3 }, { crit: 2 }], ['Whetstone', { dmg: 8 }],
      [[{ haste: 2 }, { haste: 2 }], ['Quick Wrists', { haste: 6, dmg: 3 }], ['Storm Hands', { haste: 18, dmg: -8 }]], [[{ boss: 5 }, { crit: 2 }], ['Giantbreaker', { boss: 15 }], ['Glass Wick', { dmg: 25, less: -15 }]]],
    ['w', 30, [{ glint: 4 }, { xp: 4 }, { art: 5 }], ['Bright Idea', { art: 12 }],
      [[{ speed: 2 }, { dash: 5 }], ['Fleet Foot', { speed: 5, dash: 8 }], ['Wind Runner', { speed: 12, dash: 25, life: -20 }]], [[{ find: 4 }, { glint: 4 }], ['Sharp Eyes', { find: 12 }], ['Hoarder', { glint: 40, find: 15, dmg: -8 }]]],
    ['g', 150, [{ life: 8 }, { life: 8 }, { less: 2 }], ['Oak Heart', { life: 25 }],
      [[{ less: 2 }, { less: 2 }], ['Thick Skin', { less: 6 }], ['Stone Heart', { life: 60, speed: -8 }]], [[{ regen: 1 }, { regen: 1 }], ['Warm Hearth', { regen: 3 }], ['Ember Eater', { ember: 100, dmg: -5 }]]]];
  const BRIDGE = { m: [{ crit: 2 }, { speed: 2 }, { art: 4 }], w: [{ xp: 4 }, { life: 8 }, { glint: 4 }], g: [{ life: 8 }, { less: 2 }, { dmg: 3 }] }, RING = { m: [{ dmg: 3 }, { glint: 4 }], w: [{ xp: 4 }, { life: 8 }], g: [{ life: 8 }, { dmg: 3 }] };
  ARMS.forEach(([k, A, trunk, note, left, right], ai) => {
    trunk.forEach((add, i) => { put(k + 't' + i, 11.5 + i * 9, A, k, add); link(i ? k + 't' + (i - 1) : 'wick', k + 't' + i); });
    put(k + 'n', 39, A, k, note[1], note[0], 1); link(k + 't2', k + 'n');
    [[left, -1, 'l'], [right, 1, 'r']].forEach(([br, s, q]) => {
      put(k + q + '0', 42.5, A + s * 13, k, br[0][0]); put(k + q + '1', 45, A + s * 25, k, br[0][1]); put(k + q + 'n', 45, A + s * 37.5, k, br[1][1], br[1][0], 1); put(k + q + 'k', 32, A + s * 31, k, br[2][1], br[2][0], 2);
      link(k + 'n', k + q + '0'); link(k + q + '0', k + q + '1'); link(k + q + '1', k + q + 'n'); link(k + q + 'n', k + q + 'k'); });
    const nx = ARMS[(ai + 1) % 3][0];   /* the outer ring joins this arm's right branch to the next arm's left branch; the inner ring joins the trunks */
    BRIDGE[k].forEach((add, i) => put(k + 'b' + i, 45, A + 49 + i * 11, 'c', add)); RING[k].forEach((add, i) => put(k + 'i' + i, 20.5, A + 40 + i * 40, 'c', add));
    N[k + 'b0'].next = nx; });
  ARMS.forEach(([k], ai) => { const nx = ARMS[(ai + 1) % 3][0]; link(k + 'rn', k + 'b0'); link(k + 'b0', k + 'b1'); link(k + 'b1', k + 'b2'); link(k + 'b2', nx + 'ln'); link(k + 't1', k + 'i0'); link(k + 'i0', k + 'i1'); link(k + 'i1', nx + 't1'); delete N[k + 'b0'].next; });
  return N;
})();
/* small drawings for the lights, on a 24 by 24 square */
const ICON = { life: 'M12 21C5 15.5 2.5 12 2.5 8.3 2.5 5.4 4.7 3.4 7.2 3.4c2 0 3.7 1 4.8 3 1.1-2 2.8-3 4.8-3 2.5 0 4.7 2 4.7 4.900C21.5 12 19 15.5 12 21z', dmg: 'M20.5 2.500l-2 6.5-8.3 8.3-2.5-2.500L16 6.500zM6.3 13.300l4.4 4.4-1.5 1.5-1.7-1.3-3.3 3.3-1.4-1.4 3.3-3.3-1.3-1.700z', less: 'M12 2l8.5 3v6.500c0 5-3.5 8.6-8.5 10.5-5-1.9-8.5-5.5-8.5-10.500V5z', haste: 'M14 1.500L4.5 13.500h6L9 22.500l10.5-13h-6.700z', speed: 'M3 4h5l8 8-8 8H3l8-8zM11.5 4h4l7 8-7 8h-4l7-8z', crit: 'M12 1l2.3 7.200L21.5 5l-3.8 6.500L23 15l-7 .8L16.5 23 12 17.5 7.5 23l.5-7.200L1 15l5.3-3.500L2.5 5l7.2 3.200z', glint: 'M7 3h10l5 6-10 12.500L2 9zM8.5 9L12 17l3.5-8z', xp: 'M2.5 4.500c3.5-1 6.5-.5 9 1.500v14.500c-2.5-2-5.5-2.4-9-1.500zM21.5 4.500c-3.5-1-6.5-.5-9 1.500v14.500c2.5-2 5.5-2.4 9-1.500z', dash: 'M2 7h11a2.3 2.3 0 1 0-2.3-2.300H8.500A4.5 4.5 0 1 1 13 9.200H2zM2 11h16a4 4 0 1 1-4 4.200h2.200A1.9 1.9 0 1 0 18 13.200H2zM2 15.500h9v2.200H2z', art: 'M12 6.500a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM11 1h2v3.500h-2zM11 19.500h2V23h-2zM1 11h3.500v2H1zM19.5 11H23v2h-3.500zM3.5 5l1.4-1.4 2.5 2.500L6 7.500zM16.6 18l1.4-1.4 2.5 2.5-1.4 1.400zM19 3.500L20.5 5 18 7.5 16.6 6zM6 16.500L7.4 18 5 20.5 3.5 19z', boss: 'M2 6l5.5 5L12 3.5 16.5 11 22 6l-2.3 11H4.300zM4.5 19h15v2.200h-15z', find: 'M12 5c5 0 8.8 3.5 10.5 7-1.7 3.5-5.5 7-10.5 7S3.2 15.5 1.5 12C3.2 8.5 7 5 12 5zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0 2.200a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.600z', regen: 'M9.5 2.500h5v7h7v5h-7v7h-5v-7h-7v-5h7z', ember: 'M12.5 1.500c.8 4.2 6.7 6.8 6.7 13A7.3 7.3 0 0 1 12 22a7.3 7.3 0 0 1-7.2-7.500c0-3.2 1.7-5 3-6.8.4 1.7 1.1 2.7 2.2 3.3-.3-3.5.5-6.7 2.5-9.500z' };
const icon = k => { const NS = 'http://www.w3.org/2000/svg', v = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); v.setAttribute('viewBox', '0 0 24 24'); v.setAttribute('aria-hidden', 'true'); v.setAttribute('class', 'ico'); p.setAttribute('d', ICON[k] || ICON.dmg); p.setAttribute('fill-rule', 'evenodd'); v.append(p); return v; };
export { icon as statIcon };
const SHORT = { life: 'Life', dmg: 'Damage', less: 'Armour', haste: 'Swift', speed: 'Speed', crit: 'Double', glint: 'Glints', xp: 'Learn', dash: 'Roll', art: 'Arts', boss: 'Slayer', find: 'Finder', regen: 'Mend', ember: 'Embers' };   /* one plain word under each light of the Web */
const sumText = add => Object.keys(add).map(k => STATS[k][2](add[k])).join(', ');
export const itemName = it => { if (setOf(it) >= 0) return `${TIERS[it.r][0]} ${baseName(it).replace(/^The /, '')}`; const k = it.a[it.t ? 1 : 0]; return `${TIERS[it.r][0]} ${k ? STATS[k[0]][3] + ' ' : ''}${baseName(it)}`; };
export const itemText = it => it.a.map(([k, v]) => STATS[k][2](v)).concat(it.w ? wardText(it.w) : []).join(' \u00b7 ');
const rollVal = (k, lvl, rnd = Math.random) => Math.max(1, Math.round(STATS[k][1] * (1 + Math.min(lvl, 60) * 0.03) * (0.7 + 0.3 * rnd())));
const topVal = (k, lvl) => Math.max(1, Math.round(STATS[k][1] * (1 + Math.min(lvl, 60) * 0.03)));
const armTop = (l, r) => Math.round((12 + 3.5 * r) * (1 + Math.min(l, 60) * 0.003));   /* a weapon's own damage: from +10% to about +27% */
export const topOf = (it, k, lvl = it.l) => (it.t && k === 'dmg' ? armTop(lvl, it.r) : topVal(k, lvl));
const rollFor = (it, k) => (it.t && k === 'dmg' ? Math.max(1, Math.round(armTop(it.l, it.r) * (0.84 + 0.16 * Math.random()))) : rollVal(k, it.l));
const kindsOf = it => (it.t ? ARM_STATS : GEAR_STATS);
/* how it looks: the brighter the find, the grimmer the shape is likely to be */
const rollLook = (r, gear) => { if (gear && Math.random() < [0.3, 0.5, 0.75, 0.85][r]) { const l = SETS.map((q, i) => (r >= q.min && r <= q.max ? i + 3 : 0)).filter(Boolean); return l[l.length > 1 && Math.random() < 0.6 ? 1 + (Math.random() * (l.length - 1) | 0) : 0]; } const x = Math.random(), a = [0.62, 0.4, 0.22, 0.1][r], b = [0.3, 0.4, 0.43, 0.35][r]; return x < a ? 0 : x < a + b ? 1 : 2; };
const rollKinds = (n, from = GEAR_STATS) => { const bag = from.slice(), out = []; while (out.length < n) out.push(bag.splice(Math.random() * bag.length | 0, 1)[0]); return out; };
export const makeItem = (lvl, r, s) => ({ s: s || Object.keys(SLOTS)[Math.random() * 4 | 0], r, l: lvl, a: rollKinds(r + 1).map(k => [k, rollVal(k, lvl)]), ...(Math.random() < 0.55 ? { w: rollWard(lvl, r) } : {}), b: rollLook(r, true) });
export const makeArm = (lvl, r, t) => { const it = { t: t || Object.keys(ARMS)[Math.random() * 4 | 0], r, l: lvl, a: [], b: rollLook(r) }; it.a = ['dmg', ...rollKinds(r, ARM_STATS)].map(k => [k, rollFor(it, k)]); return it; };
export const worth = it => it.a.reduce((n, [k, v]) => n + v / STATS[k][1], it.w ? 0.5 : 0);
/* how fast the hero is fitted out. The first five miles give Plain and Bright; Gleaming comes in slowly after that and Radiant only from mile 8, so there is always something better ahead. A hero who has gone deep finds nearly as much as ever.
   drop: a plain monster leaves gear. elite, arm: an elite leaves a piece, and a weapon besides. second: a second piece in a chest. kept: the least a guarded chest gives, by mile. stones: what kindling to the next colour costs */
export const PACE = { drop: 0.07, first: 0.14, elite: 0.75, arm: 0.2, second: 0.3, stone: 0.2, shuf: 0.01, kind: 0.004, kept: f => (f < 8 ? 1 : 2), stones: [1, 2, 4] };
export const rollTier = (f, bump = 0) => { const x = Math.random() * 100, deep = Math.min(f, 40), ramp = Math.min(1, Math.max(0, f - 3) / 22), radiant = f < 8 ? 0 : 0.4 + (deep - 8) * 0.16 + bump * 5 * ramp, gleam = (f < 3 ? 0 : 2 + deep * 0.42) + bump * (2 + 10 * ramp), bright = 20 + deep * 0.5 + bump * 12; return x < radiant ? 3 : x < radiant + gleam ? 2 : x < radiant + gleam + bright ? 1 : 0; };

/* a save that was damaged or edited must still load, and an old save simply starts with nothing here */
export function cleanBuild(save, points) {
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), num = (v, lo, hi) => { v = Math.floor(Number(v)); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo; };
  const item = it => { if (!it || typeof it !== 'object' || !Object.prototype.hasOwnProperty.call(SLOTS, it.s) || !Array.isArray(it.a)) return null; const r = num(it.r, 0, 3), l = num(it.l, 1, (Math.floor((Number(save.best) || 0) / 5) + 1) * 5), seen = {}, a = [];   /* a find can come from any mile of the land the hero has reached */
    for (const p of it.a) { if (!Array.isArray(p) || typeof p[0] !== 'string' || !GEAR_STATS.includes(p[0]) || seen[p[0]] || a.length > r) continue; seen[p[0]] = 1; a.push([p[0], num(p[1], 1, topVal(p[0], l))]); } if (!a.length) return null; const o = { s: it.s, r: Math.min(r, 3), l, a, ...cleanWard(it.w, l, r) }; return marks(o, it); };
  const marks = (o, it) => { o.b = lookOf({ ...o, b: it.b }); if (it.k) o.k = 1; else if (it.j) o.j = 1; if (it.n) o.n = 1; return o; };   /* how it looks, and whether it is locked, marked as junk or not looked at yet */
  const arm = it => { if (!it || typeof it !== 'object' || !Object.prototype.hasOwnProperty.call(ARMS, it.t)) return null; const r = num(it.r, 0, 3), l = num(it.l, 1, (Math.floor((Number(save.best) || 0) / 5) + 1) * 5), src = Array.isArray(it.a) ? it.a.filter(p => Array.isArray(p) && typeof p[0] === 'string') : [], o = { t: it.t, r, l, a: [] }, d = src.find(p => p[0] === 'dmg'), seen = {}; o.a.push(['dmg', num(d && d[1], 1, armTop(l, r))]); for (const p of src) { if (!ARM_STATS.includes(p[0]) || seen[p[0]] || o.a.length > r) continue; seen[p[0]] = 1; o.a.push([p[0], num(p[1], 1, topVal(p[0], l))]); } return marks(o, it); };
  { const src = obj(save.arsenal), on = {}, bag = []; for (const t of Object.keys(ARMS)) { const it = arm(obj(src.on)[t]); if (it && it.t === t) on[t] = it; } if (Array.isArray(src.bag)) for (const q of src.bag) { const it = arm(q); if (it && bag.length < ARMS_BAG) bag.push(it); } save.arsenal = { on, bag }; const e = {}, es = obj(save.elites); for (const k of Object.keys(es).slice(0, 40)) if (/^[a-z]{2,8}$/.test(k)) { const n = num(es[k], 0, 1e9); if (n) e[k] = n; } save.elites = e; }
  const g = obj(save.gear), on = {}, bag = []; for (const s of Object.keys(SLOTS)) { const it = item(obj(g.on)[s]); if (it && it.s === s) on[s] = it; } if (Array.isArray(g.bag)) for (const q of g.bag) { const it = item(q); if (it && bag.length < BAG) bag.push(it); } save.gear = { on, bag };
  const m = obj(save.mats); save.mats = { dust: num(m.dust, 0, 99999), shuffle: num(m.shuffle, 0, 9999), kindle: num(m.kindle, 0, 9999) };
  const mo = {}, src = obj(save.motes); for (const k of Object.keys(MOTES)) if (src[k] === true) mo[k] = true; save.motes = mo;
  const sock = {}, used = {}, ss = obj(save.sock); for (const k of Object.keys(SKILLS)) { const arr = Array.isArray(ss[k]) ? ss[k] : []; sock[k] = SKILLS[k][1].map((need, i) => { const id = arr[i]; if (typeof id === 'string' && mo[id] && !used[id] && save.level >= need) { used[id] = 1; return id; } return null; }); } save.sock = sock;
  const web = {}, ws = obj(save.web); for (const k of Object.keys(WEB)) if (k !== 'wick' && ws[k] === true) web[k] = true;
  { const ok = { wick: true }; let grew = true; while (grew) { grew = false; for (const k of Object.keys(web)) if (!ok[k] && WEB[k].to.some(t => ok[t])) { ok[k] = true; grew = true; } } for (const k of Object.keys(web)) if (!ok[k]) delete web[k]; }   /* every light must reach the Wick */
  if (Object.keys(web).length > points) for (const k of Object.keys(web)) delete web[k];   /* more lights than the hero has earned: all are handed back */
  save.twists = Array.isArray(save.twists) ? [...new Set(save.twists.filter(k => ['shells', 'claws', 'dry', 'pack'].includes(k)))] : [];
  save.hoard = Array.isArray(save.hoard) ? save.hoard.slice(0, 30).map(q => item(q) || arm(q)).filter(Boolean) : [];   /* what lies in a guardian's coffer that was not opened yet */
  save.sets = foundSets(save); stowArms(save);
  cleanBrands(save); save.web = web; save.b19 = save.b19 === true;
  cleanGems(save);
}

/* a hero whose weapon is settled holds only that kind. One of another kind that was once in hand goes into the bag, if there is room */
export function stowArms(save) { const a = save.arsenal; if (save.made === true && a) for (const t of Object.keys(a.on)) if (t !== HAND[save.cls] && a.bag.length < ARMS_BAG) { a.bag.push(a.on[t]); delete a.on[t]; } }

/* the great sets: which pieces have ever been found, one little mask each, one bit for each slot in the order of SLOTS */
const SLOT_KEYS = Object.keys(SLOTS), bitOf = it => 1 << SLOT_KEYS.indexOf(it.s);
function foundSets(save) { const src = Array.isArray(save.sets) ? save.sets : [], out = SETS.map((_, i) => { const v = src[i]; return Number.isInteger(v) && v > 0 && v < 16 ? v : 0; }); for (const it of [...Object.values(save.gear.on), ...save.gear.bag]) { const n = setOf(it); if (n >= 0) out[n] |= bitOf(it); } return out; }
/* how many pieces of each set are worn, and what that is worth beside the pieces' own powers: used to say which find is better */
export const setCounts = on => { const c = SETS.map(() => 0); for (const k in on) { const n = on[k] ? setOf(on[k]) : -1; if (n >= 0) c[n]++; } return c; };
const SET4 = 5, setWorth = c => c.reduce((t, n, i) => t + (n > 1 ? Object.entries(SETS[i].add).reduce((q, [k, v]) => q + v / STATS[k][1], 0) : 0) + (n > 3 ? SET4 : 0), 0);
export const strength = on => Object.values(on).reduce((n, it) => n + (it ? worth(it) : 0), 0) + setWorth(setCounts(on));

export function makeBuild(o) {
  const { T, scene, P, mobs, pop, spark, world, sfx, show, hide, btn, el, keep, R, sheet, guardians, maxLife, say } = o, S = () => o.save();
  const gems = makeGems(o); setWearer(() => S().hero);
  let worn4 = SETS.map(() => 0);
  let sums = null, sumCls = ''; const dirty = () => { sums = null; gems.dirty(); };
  const arms = () => { const s = S(); return s.arsenal && s.arsenal.on ? s.arsenal : (s.arsenal = { on: {}, bag: [] }); }, hand = () => HAND[S().cls] || 'sword', homeOf = it => (it.t ? arms() : S().gear), slotOf = it => it.t || it.s;
  const shown = { cap: -1, coat: -1, grips: -1, boots: -1, look: { cap: 0, coat: 0, grips: 0, boots: 0 }, arm: null }, armShown = { t: '', r: 0, b: 0 };   /* asked for every frame, so the same object is filled again */
  const B = {
    /* the tier of what is worn in each slot (-1 for nothing), so the hero can be shown wearing it */
    worn() { const on = S().gear.on; for (const k in SLOTS) { const it = on[k]; shown[k] = it ? it.r : -1; shown.look[k] = it ? lookOf(it) : 0; } const a = arms().on[hand()]; if (a) { armShown.t = a.t; armShown.r = a.r; armShown.b = lookOf(a); } shown.arm = a ? armShown : null; return shown; },
    /* everything gear and the Web add up to, worked out once and kept until something changes */
    sum() { if (sums && sumCls === S().cls) return sums; const s = S(), t = {}; sumCls = s.cls; for (const k of Object.keys(STATS)) t[k] = 0; for (const it of Object.values(s.gear.on)) for (const [k, v] of it.a) t[k] += v; { const w = arms().on[hand()]; if (w) for (const [k, v] of w.a) t[k] += v; } for (const k of Object.keys(s.web)) for (const [q, v] of Object.entries(WEB[k].add)) t[q] += v; worn4 = setCounts(s.gear.on); worn4.forEach((n, i) => { if (n > 1) for (const k in SETS[i].add) t[k] += SETS[i].add[k]; }); t.less = Math.min(30, t.less); sums = t; return t; },
    points: () => S().level + guardians() + 1, spent: () => Object.keys(S().web).length, dirty,
    gems, has: (skill, id) => gems.has(skill, id),
    /* older players get one Mote for every guardian kind they have already beaten */
    welcome() { const s = S(), gift = gems.welcome(); if (gift) return gift; if (s.b19) return ''; s.b19 = true; let n = 0; const left = Object.keys(MOTES); for (let i = guardians(); i > 0 && left.length; i--) { s.motes[left.splice(Math.random() * left.length | 0, 1)[0]] = true; n++; } keep(); return n ? `New: you start with ${n} ${n === 1 ? 'Mote' : 'Motes'} for the guardians you have beaten. See the Gems tab.` : ''; }
  };
  /* the great sets: pieces worn of each (kept with the sums), pieces owned, and what they do in a fight */
  B.sets = () => { B.sum(); return worn4; }; B.setFound = n => (S().sets || [])[n] || 0; const fight = makeSetFight(o, B.sets); B.fight = fight; B.wall = () => fight.wall();
  B.setHave = n => { let b = 0; const g = S().gear; for (const k in g.on) if (setOf(g.on[k]) === n) b |= bitOf(g.on[k]); for (const it of g.bag) if (setOf(it) === n) b |= bitOf(it); return b; };
  const noteSet = it => { const n = setOf(it); if (n < 0) return null; const s = S(); if (!Array.isArray(s.sets)) s.sets = SETS.map(() => 0); const had = B.setHave(n), first = !(s.sets[n] & bitOf(it)); s.sets[n] |= bitOf(it); const have = had | bitOf(it); let k = 0; for (let b = have; b; b >>= 1) k += b & 1; return { n, first, fresh: have !== had, k }; };
  /* ----- gear lying on the floor ----- */
  const fade = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, '#000'); q.addColorStop(0.55, '#555'); q.addColorStop(0.92, '#fff'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 4, 64); return new T.CanvasTexture(c); })();   /* the light over a find thins out as it rises */
  const orbs = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(() => { const grp = new T.Group(), ball = relic(), beam = pillar(0.55, 2.3); grp.add(ball, beam); grp.visible = false; scene.add(grp); return { grp, ball, beam, on: false, x: 0, z: 0, t: 0, it: null }; });
  /* how much stronger (or weaker) the hero would be with this on. For gear it counts what the great sets would gain or lose */
  const gain = it => { const on = homeOf(it).on, w = on[slotOf(it)]; if (it.t) return worth(it) - (w ? worth(w) : 0); return strength({ ...on, [it.s]: it }) - strength(on); }; B.gain = gain;
  const fitsHand = it => !it.t || it.t === hand(); B.fitsHand = fitsHand;
  const up = it => { if (!fitsHand(it)) return false; const w = homeOf(it).on[slotOf(it)]; return !w || gain(it) > 0.01; }, room = it => (it.t ? ARMS_BAG : BAG), dustOf = it => 1 + it.r * 2;
  /* a find goes into the bag, or straight on if that place is empty. With a full bag the poorest piece makes room, but never a locked one and never for something worse */
  const keepsake = it => worth(it) + (setOf(it) >= 0 ? 3 : 0) - (fitsHand(it) ? 0 : 99);   /* what this hero cannot use is the first to go, a piece of a great set the last */
  const give = (it, x, z) => { const s = S(), g = homeOf(it), k = slotOf(it), set = noteSet(it); let how = up(it) ? 'better' : '', lost = null; if (!g.on[k] && fitsHand(it)) { g.on[k] = it; how = 'worn'; dirty(); }
    else { it.n = 1; if (g.bag.length >= room(it)) { lost = it; for (const q of g.bag) if (!q.k && (q.r <= it.r || !fitsHand(q)) && (q.j && !lost.j ? true : keepsake(q) < keepsake(lost) && !lost.j)) lost = q; s.mats.dust += dustOf(lost); if (lost !== it) g.bag.splice(g.bag.indexOf(lost), 1); } if (lost !== it) g.bag.push(it); }
    if (lost === it) pop(x, 2.4, z, `Bag full: +${dustOf(it)} Wickdust`, '#c9f0ff', true); else B.bag.got(it, how, lost, set); sfx('gear'); if (it.r >= 2 || (set && set.fresh)) sfx('level');
    if (set && set.fresh && lost !== it) { const q = SETS[set.n]; sfx('kindle'); if (world.fx) { world.fx.ring(P.x, P.z, 2.4, q.hex, 0.6); world.fx.ring(P.x, P.z, 1.3, 0xffffff, 0.4); world.fx.wisp(P.x, 1, P.z, 5, q.hex); } spark(P.x, 1.2, P.z, 0, 0, 14, q.hex); pop(P.x, 2.6, P.z, set.k > 3 ? `${setName(set.n)}: all four!` : `${setName(set.n)} ${set.k} of 4`, q.css, true); } keep(); };
  /* weapons of every kind turn up, two in five of them the kind this hero carries. The others cannot be used: they are for selling or breaking down */
  const anyHand = () => { if (Math.random() < 0.4) return hand(); const l = Object.keys(ARMS).filter(t => t !== hand()); return l[Math.random() * l.length | 0]; }, mainGet = (f, r) => (Math.random() < 0.26 ? makeArm(f, r, anyHand()) : makeItem(f, r)), armGet = (f, r) => makeArm(f, r, anyHand());
  const drop = (it, x, z, from) => { const q = orbs.find(e => !e.on); if (!q) return give(it, x, z); const a = from ? from.angle + (Math.random() < 0.5 ? -1 : 1) * (0.3 + Math.random() * 0.75) : Math.random() * 6.283, d = (from ? from.far : 0.5) + Math.random() * 0.7; q.sx = x; q.sz = z; q.sy = from ? from.y : 0.8; q.wait = from ? from.wait : 0; q.hold = from ? 1.5 : 0.85; q.spin = 5 + Math.random() * 4; let nx = x + Math.sin(a) * d, nz = z + Math.cos(a) * d; if (world.blocked(nx, nz, 0.3)) { nx = x; nz = z; } q.on = true; q.x = nx; q.z = nz; q.t = 0; q.it = it; q.ball.material.color.setHex(TIERS[it.r][2]); q.beam.material.color.setHex(TIERS[it.r][2]); q.beam.visible = it.r > 0; { const n = setOf(it); if (n >= 0) { q.beam.material.color.setHex(SETS[n].hex); q.beam.visible = true; } } B.bag.label(q); };   /* it flies out in an arc and lands: see B.pose */
  const mat = (k, n, x, z) => { S().mats[k] += n; pop(x, 2.8, z, `+${n} ${{ dust: 'Wickdust', shuffle: n === 1 ? 'Shuffle Stone' : 'Shuffle Stones', kindle: n === 1 ? 'Kindle Stone' : 'Kindle Stones' }[k]}`, '#c9f0ff', true); };
  /* a monster was beaten */
  B.kill = m => { const f = R.floor, s = S(), luck = (1 + B.sum().find / 100) * (1 + (R.loot || 0));
    if (m.E && m.E.type) { const e = s.elites || (s.elites = {}); e[m.kind] = (e[m.kind] || 0) + 1; }
    if (m.rare) { if (Math.random() < Math.min(1, PACE.elite * luck)) drop(mainGet(f, Math.max(1, rollTier(f, 1))), m.x, m.z); if (Math.random() < PACE.arm * luck) drop(armGet(f, rollTier(f, 1)), m.x, m.z); mat('dust', 2, m.x, m.z); const n = 5 + f; s.glints += n; pop(m.x, 2, m.z, `+${n} Glints`, '#ffd27a'); if (world.fx) world.fx.ring(m.x, m.z, 2.2, 0xffd95a, 0.5); }
    if (m.boss) { const goods = [makeItem(f, Math.max(1, rollTier(f, 1))), armGet(f, Math.max(1, rollTier(f, 1)))]; if (R.test) for (const it of goods) drop(it, m.x, m.z); else { s.hoard = (s.hoard || []).concat(goods); hoard = { m, t: 0, up: false, box: chests.pick('guardian') }; }   /* a guardian leaves a coffer beside its body, with its gear inside */ mat(Math.random() < 0.5 ? 'kindle' : 'shuffle', 1, m.x, m.z); gems.drop(m); keep(); return; }
    if (!arms().on[hand()] && Math.random() < PACE.first) drop(makeArm(f, rollTier(f), hand()), m.x, m.z);   /* a first weapon is never long in coming */
    else if (Math.random() < PACE.drop * luck) drop(mainGet(f, rollTier(f, (R.loot || 0) >= 0.6 ? 0.5 : 0)), m.x, m.z);
    gems.drop(m);
    const x = Math.random(); if (x < PACE.shuf) mat('shuffle', 1, m.x, m.z); else if (x < PACE.shuf + PACE.kind) mat('kindle', 1, m.x, m.z); else if (x < 0.07) mat('dust', 1, m.x, m.z);
    if (R.src && B.has(R.src, 'gilt') && Math.random() < 0.3) { const n = 2 + Math.floor(f / 5); s.glints += n; pop(m.x, 2, m.z, `+${n} Glints`, '#ffd27a'); }
    if (R.src && B.has(R.src, 'burst') && !R.inMote) { R.inMote = true; const src = R.src; if (world.fx) world.fx.ring(m.x, m.z, 2.4, 0xff9a50, 0.35); for (const q of mobs) if (q !== m && q.alive && q.state !== 'rise' && Math.hypot(q.x - m.x, q.z - m.z) < 2.4) { R.src = ''; const r = q.hit(8, m.x, m.z, 3); if (r.dmg) pop(q.x, 1.5, q.z, String(r.dmg), '#ff9a50'); } R.src = src; R.inMote = false; } };
  /* Motes: what a slotted Mote does to a hit. pre() runs before the blow lands, post() after it */
  B.pre = m => { const k = R.src; if (!k || !(S().sock[k] || k === 'special')) return null; const pw = k === 'special' ? gems.pow : () => 1; return { mul: (B.has(k, 'heavy') ? 1 + 0.25 * pw('heavy') : 1) * (k === 'special' ? gems.mul(m) : 1), crit: B.has(k, 'keen') ? 0.15 * pw('keen') : 0, kb: B.has(k, 'gust') ? 2.2 : 1 }; };
  let sipAt = 0;
  B.post = (m, r, dmg, hx, hz) => { const k = R.src; if (!k || R.inMote || !(S().sock[k] || k === 'special') || !r.dmg) return; R.inMote = true; const pw = k === 'special' ? gems.pow : () => 1;
    if (k === 'special' && gems.landed) gems.landed(m, r, hx, hz);
    if (B.has(k, 'sip') && !P.down && performance.now() - sipAt > 350) { sipAt = performance.now(); if (P.hp < maxLife()) { P.hp = Math.min(maxLife(), P.hp + 1); spark(P.x, 1.2, P.z, 0, 0, 2, 0x8ee59a); } }
    if (!r.dead) { if (B.has(k, 'kindle')) { m.burn = 3; m.burnT = m.burnT > 0 ? m.burnT : 0.6; } if (B.has(k, 'rime')) m.chill = 3;
      if (B.has(k, 'echo') && Math.random() < 0.2 * pw('echo')) { R.src = ''; const r2 = m.hit(Math.max(1, Math.round(dmg * 0.6)), hx, hz, 0.5); R.src = k; pop(m.x, 2.3, m.z, 'Echo! ' + (r2.dmg || ''), '#d8c8ff'); } }
    if (B.has(k, 'arc')) { let n = null, nd = 4.2; for (const q of mobs) if (q !== m && q.alive && q.state !== 'rise') { const d = Math.hypot(q.x - m.x, q.z - m.z); if (d < nd) { nd = d; n = q; } } if (n) { R.src = ''; const r2 = n.hit(Math.max(1, Math.round(dmg * 0.4 * pw('arc'))), m.x, m.z, 1); R.src = k; for (let i = 1; i < 6; i++) spark(m.x + (n.x - m.x) * i / 6, 1, m.z + (n.z - m.z) * i / 6, 0, 0, 1, 0xc9a0ff); if (r2.dmg) pop(n.x, 1.5, n.z, String(r2.dmg), '#e6d0ff'); } }
    R.inMote = false; };
  { const pre = B.pre, post = B.post; B.pre = m => { const q = pre(m), k = fight.mul(); if (k === 1) return q; if (!q) return { mul: k, crit: 0, kb: 1 }; q.mul *= k; return q; }; B.post = (m, r, dmg, hx, hz) => { fight.landed(m, r, dmg); post(m, r, dmg, hx, hz); }; }   /* the great sets act on a blow too */
  let regenT = 0;
  B.tick = dt => { gems.step(dt); fight.tick(dt); const rg = B.sum().regen; if (rg && !P.down && P.hp < maxLife() && (regenT += dt * rg / 10) >= 1) { regenT = 0; P.hp++; }
    for (const q of orbs) if (q.on) { q.t += dt; if (q.t - dt < q.wait + 0.7 && q.t >= q.wait + 0.7 && world.fx) { if (q.it.r >= 2) world.fx.ring(q.x, q.z, 1.2, TIERS[q.it.r][2], 0.4); if (world.puff) world.puff(q.x, q.z, 0, 0, 5); } if (!P.down && q.t > q.wait + q.hold && Math.hypot(P.x - q.x, P.z - q.z) < 1.2) { q.on = false; give(q.it, q.x, q.z); spark(q.x, 0.7, q.z, 0, 0, 8, TIERS[q.it.r][2]); } }
    chests.tick(dt, P); coffer(dt); B.bag.tick(dt); };
  /* ----- surprises on a floor: a rare monster, a chest in a side nook, a shrine by the entrance ----- */
  const shrine = new T.Group(); scene.add(shrine); shrine.visible = false;
  const chests = makeChests(T, scene, { calm: () => !!(world.fx && world.fx.calm) }); B.chests = chests;
  darkShrine(shrine);
  /* a chest looks down the path the hero will come by, and is solid */
  const towards = (x, z, to) => { let a = x, b = z; for (let k = 0; k < 6; k++) { const n = world.maps.pathTo && world.maps.pathTo(a, b, to[0], to[1]); if (!n) break; a = n[0]; b = n[1]; } return Math.atan2(a - x || to[0] - x, b - z || to[1] - z); };
  const block = c => { const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz), r = c.solid + 0.34; if (d < r && d > 0.01) { const x = c.x + dx / d * r, z = c.z + dz / d * r; if (!world.blocked(x, z, 0.3)) { P.x = x; P.z = z; } } };
  /* the guardian's coffer: it heaves up out of the ground beside the body once the guardian has fallen. Gear that is never taken out still comes with you */
  let hoard = null; const payHoard = () => { const s = S(), h = s && s.hoard, l = s && s.loose; hoard = null; if (h && h.length) { s.hoard = []; for (const it of h) give(it, P.x, P.z); } if (l && l.length) { s.loose = []; for (const [id, r] of l) gems.give(id, r, P.x, P.z); } };
  B.lying = () => orbs.filter(q => q.on).map(q => q.it);   /* finds that lie on the ground: they are saved with the coffer's */
  const coffer = dt => { const h = hoard; if (!h) return; h.t += dt; if (!h.up) { if (h.t < 2.3) return; const m = h.m, M = world.maps, a0 = Math.atan2(-m.x, -m.z); let best = null, bs = 1e9; for (const k of [1, -1, 1.4, -1.4, 0.7, -0.7, 2, -2]) for (const far of [2.1, 2.8]) { const a = a0 + k * 1.5708, x = m.x + Math.sin(a) * (m.r + far), z = m.z + Math.cos(a) * (m.r + far), sc = Math.hypot(P.x - x, P.z - z), w = (sc < 1.6 ? 9 : sc) + Math.abs(Math.abs(k) - 1) * 3 + (Math.cos(a - m.face) > 0.1 && Math.abs(Math.sin(a - m.face)) * (m.r + far) < 2 ? 20 : 0);   /* never where the body falls: most go down forwards */
        if (!world.blocked(x, z, 0.9) && w < bs) { bs = w; best = [x, z]; } } if (!best) best = M.on ? M.freeNear(m.x, m.z) : [m.x * 0.5, m.z * 0.5];
      h.up = true; h.box.place(best[0], best[1], Math.atan2(P.x - best[0], P.z - best[1]), true); sfx('slam'); if (world.fx) world.fx.ring(best[0], best[1], 2.4, 0xff7a2c, 0.6); pop(best[0], 1.9, best[1], 'Guardian\u2019s Coffer', '#ffb070', true); return; }
    if (!P.down && h.t > 3.4 && Math.hypot(P.x - h.box.x, P.z - h.box.z) < 1.95 && h.box.open()) { const s = S(), b = h.box; sfx('chest'); if (world.fx) world.fx.kick(b.x, 1, b.z, 0xff8a3c, 12); (s.hoard || []).forEach((it, k) => drop(it, b.x, b.z, { angle: b.angle, y: b.mouth, far: 1.5, wait: b.popAt + k * 0.2 })); s.hoard = []; hoard = null; keepSolid = b; keep(); } };
  let keepSolid = null;
  const SHRINES = { glass: ['Shrine of Thorns', 'Until you clear a place, monsters hit 30% harder.', 'Reward: a Gleaming or Radiant piece of gear and a Kindle Stone.'], giant: ['Shrine of Giants', 'Until you clear a place, monsters have 40% more life.', 'Reward: double Glints for that place and a Shuffle Stone.'] };
  /* where the chest of a mile stands and whether something sleeps by it: settled once for each stay in a land, so it can be seen from afar as well */
  B.nook = f => { const M = world.maps, l = R.nk || (R.nk = {}); if (l[f]) return l[f]; const [x, z] = M.freeNear(M.nooks[f][0], M.nooks[f][1]); return (l[f] = { x, z, guard: f >= 4 && Math.random() < 0.55, angle: towards(x, z, M.start) }); };
  B.floor = (f, boss) => { chests.hide(); payHoard(); shrine.visible = false; R.chest = R.shrine = null; R.curse = '';
    const M = world.maps; if (boss || !M || !M.on) return;
    if (M.nook && !(R.looted && R.looted[f])) { const { x, z, guard, angle } = B.nook(f); R.chest = { x, z, open: false, guard }; const c = R.chest; c.box = chests.pick(guard ? 'rare' : 'common'); c.angle = angle; c.box.place(x, z, c.angle); }
    const dared = R.dared && R.dared[f]; if (R.dared) R.dared[f] = 1;
    if (f >= 2 && !dared && Math.random() < 0.35) { const [x, z] = M.freeNear(M.start[0] + 2.4, M.start[1]); if (Math.hypot(x - M.start[0], z - M.start[1]) > 1.6) { R.shrine = { x, z, used: false, kind: Math.random() < 0.5 ? 'glass' : 'giant' }; shrine.position.set(x, 0, z); mow(scene, x, z, 0.85); shrine.gem.visible = true; shrine.visible = true; } } };
  B.block = block;
  B.rare = m => world.EL.elite(m);   /* the strong form of its kind, with its own element and attack: elites.js */
  let rareT = 0;
  B.surprises = dt => { if (P.down) return;
    if (R.chest && R.chest.box) block(R.chest.box); if (hoard && hoard.up) block(hoard.box); else if (keepSolid && keepSolid.state !== 'off') block(keepSolid);
    if ((rareT += dt) > 0.7) { rareT = 0; if (world.fx && !world.fx.calm) for (const m of mobs) if (m.rare && m.alive) world.fx.ring(m.x, m.z, 1.1, 0xffd95a, 0.3); }
    const c = R.chest; if (c && c.guard && !c.open && R.phase === 'in' && Math.hypot(P.x - c.x, P.z - c.z) < 4.6) { c.guard = false; c.kept = true; { let wx = c.x + Math.sin(c.angle) * 1.5, wz = c.z + Math.cos(c.angle) * 1.5; if (world.blocked(wx, wz, 0.4)) { wx = c.x; wz = c.z; } c.shut = R.wake(wx, wz); } }   /* something sleeps by some chests: it must be beaten first */
    if (c && !c.open && c.guard && R.phase === 'fight' && Math.hypot(P.x - c.x, P.z - c.z) < 2.2 && !c.said) { c.said = true; say('Something sleeps on this chest. Deal with the others first.'); }
    if (c && !c.open && !((c.shut || c.guard) && R.phase === 'fight') && Math.hypot(P.x - c.x, P.z - c.z) < 1.3) { c.open = true; if (R.looted) R.looted[R.floor] = 1; c.box.open(); const from = c.box, out = { angle: c.angle, y: from.mouth, far: 1.3, wait: from.popAt }; const f = R.floor, n = 10 + f * 2; S().glints += n; sfx('chest'); if (world.fx) { world.fx.kick(c.x, 1, c.z, 0xffcf6b, 9); } pop(c.x, 2.2, c.z, `Treasure! +${n} Glints`, '#ffd27a', true); drop(mainGet(f, Math.max(c.kept ? PACE.kept(f) : 1, rollTier(f, 1))), c.x, c.z, out); if (Math.random() < PACE.second) drop(mainGet(f, rollTier(f, 1)), c.x, c.z, { ...out, wait: out.wait + 0.16 }); if (Math.random() < PACE.stone) mat(Math.random() < 0.4 ? 'kindle' : 'shuffle', 1, c.x, c.z); world.findRod?.(c.kept ? 0.35 : 0.15, null, c.x, c.z); gems.drop({ chest: true, x: c.x, z: c.z }); keep(); }
    const h = R.shrine; if (h && !h.used && R.wave === 0 && R.phase === 'in' && Math.hypot(P.x - h.x, P.z - h.z) < 1) { h.used = true; shrine.gem.visible = false; const d = SHRINES[h.kind]; show(d[0], [d[1], d[2]], [[btn('Walk away', 'nothing changes', () => { hide(); }, 'main'), btn('Take the dare', '', () => { R.curse = h.kind; sfx('boss'); hide(); say(`${d[0]}: ${d[1]} ${d[2]}`); })]]); }
    if (h && !h.used && R.wave > 0) { h.used = true; shrine.gem.visible = false; } };   /* a dare is only on offer before the first chamber */
  /* the floor is cleared: a dare that was taken pays out */
  B.reward = () => { const k = R.curse, f = R.floor; R.curse = ''; if (!k) return ''; if (k === 'glass') { drop(mainGet(f, f >= 8 && Math.random() < 0.2 ? 3 : 2), P.x, P.z); mat('kindle', 1, P.x, P.z); return ' The Shrine of Thorns pays out.'; } mat('shuffle', 1, P.x, P.z); return ' The Shrine of Giants pays out: Glints doubled.'; };
  /* Twisted Delves: harder rules you pick yourself, for more and better loot */
  const TWISTS = { shells: ['Hard Shells', 'monsters have 50% more life', 0.3], claws: ['Sharp Claws', 'monsters hit 35% harder', 0.3], dry: ['No Embers', 'no healing embers drop', 0.2], pack: ['Rare Packs', 'three times as many elites', 0.2] };
  B.TWISTS = TWISTS; B.lootOf = ids => ids.reduce((n, k) => n + (TWISTS[k] ? TWISTS[k][2] : 0), 0);
  B.twisted = (back, start) => { const s = S(), again = k => { B.twisted(back, start); focusOn(`[data-tw=${k}]`); }, on = s.twists, bonus = Math.round(B.lootOf(on) * 100);
    const rows = [Object.keys(TWISTS).map(k => { const t = TWISTS[k], b = btn((on.includes(k) ? '\u2713 ' : '') + t[0], `${t[1]} \u00b7 +${Math.round(t[2] * 100)}% loot`, () => { s.twists = on.includes(k) ? on.filter(q => q !== k) : on.concat(k); keep(); sfx('pick'); again(k); }, 'pick'); b.dataset.tw = k; b.setAttribute('aria-pressed', String(on.includes(k))); return b; })];
    const go = btn(`Start at mile ${s.gate}`, on.length ? `${bonus}% more gear and ${Math.round(bonus / 2)}% more Glints` : 'pick at least one twist', () => { if (s.twists.length) start(s.twists.slice()); }, on.length ? 'main' : ''); go.disabled = !on.length; rows.push([go, btn('Back', '', back)]);
    show('Twisted Hunt', ['Pick the twists you dare. Each one makes the hunt harder and the loot better.' + (bonus >= 60 ? ' With this many, gear also comes in brighter colours.' : '')], rows); };
  B.pose = t => { gems.pose(t); if (shrine.visible && shrine.gem.visible) { shrine.gem.position.y = 1.4 + Math.sin(t * 2) * 0.1; shrine.gem.rotation.y = t * 1.5; } for (const m of mobs) if (m.rare && m.alive && m.root) { const sc = m.root.scale; if (m.rareK !== sc.x) { sc.multiplyScalar(1.28); m.rareK = sc.x; } }   /* each kind keeps its own size, times 1.28, and a size that was not set afresh is not grown twice */ for (const q of orbs) { const f = q.on ? Math.min(1, (q.t - q.wait) / 0.7) : -1; q.grp.visible = f > 0; if (f > 0) { const k = 1 - f; q.grp.position.set(q.sx + (q.x - q.sx) * f, 0, q.sz + (q.z - q.sz) * f); q.ball.position.y = 0.05 + q.sy * k + 5.2 * f * k * 0.7; q.ball.rotation.set(k * q.spin, q.spin * 9 + k * 3, k * q.spin * 0.6); q.ball.scale.setScalar(0.45 + 0.7 * Math.min(1, f * 1.6)); q.beam.material.uniforms.uK.value = f < 1 ? 0 : Math.min(1, (q.t - q.wait - 0.7) * 3) * (q.it.r > 2 ? 1.15 : q.it.r > 1 ? 0.85 : 0.6); q.beam.material.uniforms.uT.value = world.fx && world.fx.calm ? 0 : t; } } B.bag.pose(orbs); };
  B.sweep = () => { gems.sweep(); for (const q of orbs) if (q.on) { q.on = false; give(q.it, P.x, P.z); } if (!(hoard && R.phase === 'fight')) payHoard(); };   /* gear left on the floor comes with you */
  B.clear = () => { gems.clear(); fight.reset(); for (const q of orbs) q.on = false; payHoard(); chests.hide(); shrine.visible = false; };
  B.make = (f, min, bump = 1) => mainGet(f, Math.max(min, rollTier(f, bump))); B.gift = (f, min) => { let it; do it = B.make(f, min); while (!fitsHand(it)); return it; };   /* what is bought or given in thanks is always something the hero can use */ B.full = () => S().gear.bag.length >= BAG && arms().bag.length >= ARMS_BAG; B.arms = arms; B.hand = hand; B.drop = drop; B.give = give; B.orbs = orbs;

  /* ----- screens ----- */
  const focusOn = sel => { const q = sheet.querySelector(sel); if (q) q.focus({ preventScroll: true }); };
  /* ----- the bag: what can be done with one piece. bag.js draws it all ----- */
  const canTemper = it => Math.min(it.l, 60) < Math.min(S().best, 60) && (it.a.some(([k, v]) => v < topOf(it, k, S().best)));
  let undo = null;
  const done = snd => { dirty(); keep(); sfx(snd || 'pick'); P.hp = Math.min(P.hp, maxLife()); };
  Object.assign(B, { up, homeOf, slotOf, dustOf, priceOf: it => Math.round((3 + Math.min(it.l, 60) * 0.35) * [1, 2, 4, 8][it.r]),
    wear(it) { if (!fitsHand(it)) return false; const g = homeOf(it), i = g.bag.indexOf(it), k = slotOf(it); if (i < 0) return false; const old = g.on[k]; if (old) g.bag[i] = old; else g.bag.splice(i, 1); g.on[k] = it; delete it.n; delete it.j; done('gear'); return true; },
    takeOff(it) { const g = homeOf(it), k = slotOf(it); if (g.on[k] !== it || g.bag.length >= room(it)) return false; delete g.on[k]; g.bag.push(it); done('gear'); return true; },
    remove(list, sell) { let n = 0; for (const it of list) { const g = homeOf(it), i = g.bag.indexOf(it); if (i < 0 || it.k) continue; g.bag.splice(i, 1); n += sell ? B.priceOf(it) : dustOf(it); } if (sell) S().glints += n; else S().mats.dust += n; done(sell ? 'coin' : 'pick'); return n; },
    /* the strongest of what was found, all four places and the weapon. With the great sets the best four are not always the four best, so every mix of sets is tried */
    best() { const g = S().gear, by = SLOT_KEYS.map(k => { const top = {}; for (const it of [g.on[k], ...g.bag]) { if (!it || it.s !== k || (it.j && it !== g.on[k])) continue; const n = setOf(it); if (!top[n] || worth(it) > worth(top[n]) + 0.01) top[n] = it; } const L = Object.values(top); return L.length ? L : [null]; });
      let top = null, most = strength(g.on) + 0.01; for (const a of by[0]) for (const b of by[1]) for (const c of by[2]) for (const d of by[3]) { const on = { cap: a, coat: b, grips: c, boots: d }, v = strength(on); if (v > most) { most = v; top = on; } }
      const out = top ? SLOT_KEYS.map(k => top[k]).filter((it, i) => it && it !== g.on[SLOT_KEYS[i]]) : [], h = arms().on[hand()]; let w = h || null; for (const it of arms().bag) if (it.t === hand() && !it.j && (!w || worth(it) > worth(w) + 0.01)) w = it; if (w && w !== h) out.push(w); return out; },
    wearBest() { const L = B.best(), was = L.map(it => [it, homeOf(it).on[slotOf(it)] || null]); for (const it of L) B.wear(it); undo = L.length ? was : null; return L.length; },
    canUndo: () => !!undo && undo.every(([it, old]) => homeOf(it).on[slotOf(it)] === it && (old ? homeOf(it).bag.includes(old) : homeOf(it).bag.length < room(it))),
    undoBest() { if (!B.canUndo()) { undo = null; return false; } for (const [it, old] of undo) if (old) B.wear(old); else B.takeOff(it); undo = null; return true; },
    /* a Plain piece of a great set is not swept away while it is the only one of its kind */
    lone: it => { const n = setOf(it); if (n < 0) return false; const g = S().gear; return ![g.on[it.s], ...g.bag].some(q => q && q !== it && q.s === it.s && setOf(q) === n && (worth(q) > worth(it) || (worth(q) === worth(it) && (q === g.on[it.s] || g.bag.indexOf(q) < g.bag.indexOf(it))))); },
    /* the workbench */
    ops(it) { const m = S().mats, best = S().best, o = (id, label, small, ok, fn) => ({ id, label, small, ok, fn: () => { if (!ok) return; fn(); done(); } }), L = [
      o('polish', 'Polish', `roll the numbers again \u00b7 ${COST.polish} Wickdust`, m.dust >= COST.polish, () => { m.dust -= COST.polish; it.a = it.a.map(([k]) => [k, rollFor(it, k)]); }),
      o('temper', 'Temper', !canTemper(it) ? 'already as strong as the farthest you have been' : `raise it from level ${it.l} to ${best} \u00b7 ${COST.temper} Wickdust`, m.dust >= COST.temper && canTemper(it), () => { m.dust -= COST.temper; const old = it.l; it.a = it.a.map(([k, v]) => [k, Math.min(topOf(it, k, best), Math.max(v + 1, Math.round(v * topOf(it, k, best) / topOf(it, k, old))))]); it.l = best; if (it.w) it.w = temperWard(it.w, old, it.l, it.r); }),
      o('shuffle', 'Shuffle', it.t && it.r < 1 ? 'a Plain weapon has no powers to swap' : `swap every power for new ones \u00b7 1 Shuffle Stone`, m.shuffle >= 1 && !(it.t && it.r < 1), () => { m.shuffle--; it.a = it.t ? [it.a[0], ...rollKinds(it.r, ARM_STATS).map(k => [k, rollFor(it, k)])] : rollKinds(it.r + 1).map(k => [k, rollVal(k, it.l)]); }),
      o('kindle', 'Kindle', it.r >= 3 ? 'already Radiant' : `make it ${TIERS[it.r + 1][0]}, with one more power \u00b7 ${PACE.stones[it.r]} Kindle ${it.r ? 'Stones' : 'Stone'}`, it.r < 3 && m.kindle >= PACE.stones[it.r], () => { m.kindle -= PACE.stones[it.r]; const was = topOf(it, 'dmg'); it.r++; if (it.t) it.a[0][1] = Math.min(topOf(it, 'dmg'), Math.round(it.a[0][1] * topOf(it, 'dmg') / was)); const left = kindsOf(it).filter(k => !it.a.some(p => p[0] === k)), k = left[Math.random() * left.length | 0]; it.a.push([k, rollVal(k, it.l)]); })];
      if (it.s) L.push(o('attune', 'Attune', `${it.w ? 'swap its ward for a new one' : 'give it a ward against one kind of damage'} \u00b7 8 Wickdust`, m.dust >= 8, () => { m.dust -= 8; it.w = rollWard(it.l, it.r); })); return L; },
    stones() { const m = S().mats, mk = (id, label, key) => ({ id, label, small: `${COST[key]} Wickdust`, ok: m.dust >= COST[key], fn: () => { if (m.dust < COST[key]) return; m.dust -= COST[key]; m[key]++; done(); } }); return [mk('mks', 'Make a Shuffle Stone', 'shuffle'), mk('mkk', 'Make a Kindle Stone', 'kindle')]; } });
  B.bag = makeBag({ T, el, btn, show, hide, sheet, S, P, R, keep, sfx, say, maxLife, world, B, SLOTS, TIERS, STATS, BAG, ARMS_BAG, worth, itemName, itemText, guard: () => o.guard && o.guard() });
  B.gear = (back, tabs) => B.bag.open(back, tabs);
  /* the Motes screen: slot what you have found into your two moves */
  B.motes = tabs => gems.screen(null, tabs);
  /* the Lantern Web */
  let chosen = '';
  B.web = tabs => { const s = S(), again = keepSel => { const y = sheet.scrollTop, w0 = sheet.querySelector('.webwrap'), x = w0 ? w0.scrollLeft : 0, yy = w0 ? w0.scrollTop : 0; B.web(tabs); if (keepSel) focusOn(`[data-w=${keepSel}]`); const w1 = sheet.querySelector('.webwrap'); if (w1) { w1.scrollLeft = x; w1.scrollTop = yy; } sheet.scrollTop = y; }, left = B.points() - B.spent(), can = k => !s.web[k] && k !== 'wick' && left > 0 && WEB[k].to.some(t => t === 'wick' || s.web[t]);
    show('Wickdelve', [], [tabs]);
    const card = sheet.querySelector('.card'), NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), board = el('div', { className: 'web' }), wrap = el('div', { className: 'webwrap' }, [board]); card.classList.add('wide'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('class', 'lines'); board.append(svg);
    const lit = k => k === 'wick' || s.web[k], done = {}; for (const k of Object.keys(WEB)) for (const t of WEB[k].to) { const id = k < t ? k + t : t + k; if (done[id]) continue; done[id] = 1; const l = document.createElementNS(NS, 'line'); l.setAttribute('x1', WEB[k].x); l.setAttribute('y1', WEB[k].y); l.setAttribute('x2', WEB[t].x); l.setAttribute('y2', WEB[t].y); l.setAttribute('class', lit(k) && lit(t) ? 'on' : (lit(k) && can(t)) || (lit(t) && can(k)) ? 'near' : ''); svg.append(l); }
    const info = el('div', { className: 'webinfo' }), take = btn('Place a light here', '', () => { if (chosen && can(chosen)) { s.web[chosen] = true; dirty(); keep(); sfx('level'); again(chosen); } }, 'main');
    const say = () => { const n = WEB[chosen]; info.replaceChildren(); const add = (cls, t) => info.append(el('p', { className: cls, textContent: t }));
      if (!n) { add('wname', 'Choose a light'); add('', 'Tap any light to see what it does. The bright ringed ones can be placed now.'); } else if (chosen === 'wick') { add('wname', 'The Wick'); add('', 'Where every path begins.'); }
      else { const main = Object.keys(n.add); add('wname', n.name || SHORT[main[0]]); for (const k of main) add(n.add[k] < 0 ? 'bad' : 'good', STATS[k][2](n.add[k])); add('note', s.web[chosen] ? 'Lit.' : can(chosen) ? 'Ready to place.' : left > 0 ? 'Light one next to it first.' : 'No lights left to place.'); }
      take.disabled = !(chosen && can(chosen)); take.hidden = !left; };
    for (const k of Object.keys(WEB)) { const n = WEB[k], b = el('button', { type: 'button', className: `node a${n.arm} b${n.big}${lit(k) ? ' lit' : can(k) ? ' can' : ''}` }), top = Object.keys(n.add).sort((p, q) => n.add[q] / STATS[q][1] - n.add[p] / STATS[p][1])[0]; b.append(icon(k === 'wick' ? 'ember' : top)); b.style.left = n.x + '%'; b.style.top = n.y + '%'; b.dataset.w = k;
      if (k !== 'wick') { const side = ['mt0', 'mt1', 'mt2', 'mi0'].includes(k), over = k === 'mln' || k === 'mrn', t = el('span', { className: 'wlab' + (n.big ? ' big' : '') + (side ? ' side' : '') + (lit(k) ? ' lit' : '') }); t.textContent = n.name || SHORT[top] || ''; t.style.left = n.x + '%'; t.style.top = n.y + '%'; t.style.setProperty('--d', over ? '-6.4cqw' : (n.big === 2 ? 6.6 : n.big ? 4.3 : 3.5) + 'cqw'); if (over) t.style.marginLeft = (k === 'mln' ? -3 : 3) + 'cqw'; board.append(t); } b.setAttribute('aria-label', (n.name || sumText(n.add) || 'The Wick') + (lit(k) ? ', lit' : '')); b.setAttribute('aria-pressed', String(chosen === k));
      b.addEventListener('click', () => { if (chosen === k && can(k)) { take.click(); return; } chosen = k; for (const q of board.querySelectorAll('.node')) q.setAttribute('aria-pressed', String(q.dataset.w === k)); say(); }); board.append(b); }
    for (const [t, a, cls] of [['MIGHT', -90, 'am'], ['WITS', 30, 'aw'], ['GUARD', 150, 'ag']]) { const h = el('span', { className: 'warm ' + cls }); h.textContent = t; h.style.left = 50 + Math.cos(a * Math.PI / 180) * 49 + '%'; h.style.top = 50 + Math.sin(a * Math.PI / 180) * 48 + (a === -90 ? 0.5 : 5) + '%'; board.append(h); }   /* the three arms are named at the edge of the board */
    const all = {}; for (const k of Object.keys(s.web)) if (WEB[k]) for (const q in WEB[k].add) all[q] = (all[q] || 0) + WEB[k].add[q]; const sum = el('p', { className: 'websum' }); sum.textContent = B.spent() ? 'Your lights so far: ' + sumText(all) + '.' : 'Each level, and each kind of guardian you beat, gives one light. Red makes you hit harder, gold finds and moves, blue lives longer.';
    const reset = btn('Take back every light', 'free, as often as you like', () => { s.web = {}; chosen = ''; dirty(); keep(); sfx('pick'); P.hp = Math.min(P.hp, maxLife()); again(); }); reset.disabled = !B.spent();
    card.append(el('div', { className: 'webgrid' }, [el('div', { className: 'webbar' }, [el('p', { className: 'webcount' }, [el('b', { textContent: String(left) }), left === 1 ? ' light to place' : ' lights to place']), info, take, sum, reset]), wrap])); wrap.scrollTop = (wrap.scrollHeight - wrap.clientHeight) / 2; wrap.scrollLeft = (wrap.scrollWidth - wrap.clientWidth) / 2; say(); };
  return B;
}
export const BUILD_CSS = GEMS_CSS + BAG_CSS + `
.card button.gear{flex:1 1 150px;font-size:15px}.card button.gear small{color:#d6e3e7}
.sheet .card.wide{width:min(1240px,100%)}@media(min-width:900px) and (min-height:700px){.sheet .card.wide{zoom:1}.sheet .card.wide button.tab{font-size:19px}}
.webgrid{display:grid;grid-template-columns:minmax(230px,300px) minmax(0,1fr);gap:16px;align-items:start;text-align:left}
.webwrap{overflow:auto;max-width:100%;border-radius:16px;border:1px solid #4a3c26;background:#0c0b0d;-webkit-overflow-scrolling:touch;height:max(300px,calc(100dvh - 190px))}
.web{container-type:inline-size;position:relative;width:max(700px,min(100%,calc(100dvh - 192px)));aspect-ratio:1/1;margin:0 auto;background:radial-gradient(circle,rgba(255,190,90,.2),transparent 26%),radial-gradient(circle,transparent 52%,#0c0b0d 71%),conic-gradient(from 300deg,transparent,rgba(190,62,40,.3) 60deg,transparent 120deg,rgba(200,160,50,.24) 180deg,transparent 240deg,rgba(60,130,190,.28) 300deg,transparent)}
.web svg.lines{position:absolute;inset:0;width:100%;height:100%}.web line{stroke:#54483a;stroke-width:.45}.web line.near{stroke:#c9b48a;stroke-width:.55;stroke-dasharray:1.2 .8}.web line.on{stroke:#ffcf6b;stroke-width:1}
.wlab{position:absolute;transform:translate(-50%,var(--d));font-size:max(11px,1.75cqw);line-height:1;color:#cfc6b4;white-space:nowrap;pointer-events:none;text-shadow:0 1px 2px #000,0 0 5px #000,0 0 5px #000}.wlab.side{transform:translate(4cqw,-50%)}.wlab.lit{color:#fff}.wlab.big{color:#ffe2a0;font-weight:700;font-size:max(12px,1.95cqw)}
.warm{position:absolute;transform:translate(-50%,-50%);font:700 2.4cqw Georgia,serif;letter-spacing:.16em;pointer-events:none}.warm.am{color:#ff9a7a}.warm.aw{color:#ffd95a}.warm.ag{color:#8fd0ff}
.card .web button.node{position:absolute;transform:translate(-50%,-50%);min-height:0;min-width:0;width:6.4%;height:6.4%;padding:0;border-radius:50%;border:2px solid #6a5c48;background:radial-gradient(circle at 40% 30%,#2a2622,#100e0e);color:#a99e8c;display:grid;place-items:center;box-shadow:inset 0 0 8px #000}
.card .web button.node .ico{width:52%;height:52%;fill:currentColor;display:block}
.card .web button.node.b1{width:7.8%;height:7.8%;border-width:3px}.card .web button.node.b2{width:9.4%;height:9.4%;border-width:3px;border-radius:24%;transform:translate(-50%,-50%) rotate(45deg)}.card .web button.node.b2 .ico{transform:rotate(-45deg)}
.card .web button.node.am{border-color:#a04a36}.card .web button.node.ag{border-color:#3f7ba6}.card .web button.node.aw{border-color:#a68a34}
.card .web button.node.can{border-color:#fff;color:#fff;box-shadow:0 0 0 4px rgba(255,255,255,.16),0 0 16px rgba(255,220,150,.55)}
.card .web button.node.lit{background:radial-gradient(circle at 45% 35%,#fff0c0,#ffb93f 60%,#c9781c);border-color:#fff3c8;color:#2a1604;box-shadow:0 0 18px rgba(255,180,70,.65)}.card .web button.node.lit.am{background:radial-gradient(circle at 45% 35%,#ffd2bd,#ff7a55 60%,#a82e18)}.card .web button.node.lit.ag{background:radial-gradient(circle at 45% 35%,#d6efff,#69b4f0 60%,#23609a)}.card .web button.node.lit.aw{background:radial-gradient(circle at 45% 35%,#fff6c4,#ffd23f 60%,#a87c10)}
.card .web button.node[aria-pressed=true]{outline:3px solid #9ff5d0;outline-offset:3px}
.webbar{display:grid;gap:10px;padding:14px;border-radius:16px;border:1px solid #4a3c26;background:rgba(10,9,11,.92)}.card .webbar p{margin:0;text-align:left;font-size:16px;line-height:1.35}.card .webbar .webcount{font-size:18px}.webcount b{font-size:28px;color:#ffcf6b}.webinfo{min-height:118px;display:grid;gap:5px;align-content:start}.card .webinfo .wname{font:700 22px Georgia,serif;color:#ffe2a0}.card .webinfo .good{color:#a6e59b;font-size:18px}.card .webinfo .bad{color:#ff9384;font-size:18px}.card .webinfo .note{color:#b9b0a0}.card .webbar .websum{font-size:14px;color:#c9c0b0}.card .webbar button{min-height:46px;width:100%;padding:8px 12px;font-size:16px}
@media(max-height:560px) and (min-width:640px){.webgrid{grid-template-columns:240px minmax(0,1fr);gap:10px}.webbar{gap:7px;padding:10px;max-height:calc(100dvh - 118px);overflow:auto}.webinfo{min-height:78px}.webwrap{height:calc(100dvh - 118px)}.card .webinfo .wname{font-size:18px}.card .webinfo .good,.card .webinfo .bad{font-size:15px}.card .webbar p{font-size:14px}}
@media(max-width:639px){.webgrid{grid-template-columns:minmax(0,1fr)}.webbar{position:sticky;top:0;z-index:2;gap:8px;padding:10px}.webinfo{min-height:82px}.webwrap{height:62dvh}.card .webinfo .wname{font-size:18px}}`;
