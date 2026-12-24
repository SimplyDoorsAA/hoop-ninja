/* Wickdelve builds: gear with random powers, Motes that change your moves, the Lantern Web and the workbench.
   Everything here is kept in the one Wickdelve save. Nothing costs real money. */
import { relic, shrine as darkShrine } from './relics.js';
import { rollWard, cleanWard, wardText, temperWard, cleanBrands } from './elements.js';
export const STATS = {
  life: ['life', 6, v => `+${v} life`, 'Hearty'], dmg: ['damage', 2, v => `+${v}% damage`, 'Fierce'], less: ['less damage taken', 1.5, v => (v < 0 ? `take ${-v}% more damage` : `${v}% less damage taken`), 'Sturdy'],
  haste: ['attack speed', 2, v => (v < 0 ? `attacks ${-v}% slower` : `attacks ${v}% faster`), 'Nimble'], speed: ['move speed', 2, v => (v < 0 ? `move ${-v}% slower` : `move ${v}% faster`), 'Fleet'], crit: ['double hits', 1.5, v => `+${v}% double hits`, 'Keen'],
  glint: ['Glints', 5, v => `+${v}% Glints`, 'Gilded'], xp: ['experience', 4, v => `+${v}% experience`, 'Wise'], dash: ['dash return', 4, v => `dashes return ${v}% faster`, 'Windy'], art: ['Art return', 4, v => `Arts return ${v}% faster`, 'Clever'],
  boss: ['guardian damage', 5, v => `+${v}% damage to guardians`, 'Bold'], find: ['gear found', 4, v => `+${v}% gear found`, 'Lucky'], regen: ['life back', 1, v => `+${v} life every 10 seconds`, 'Warm'], ember: ['ember healing', 20, v => `healing embers heal ${v}% more`, 'Glowing'] };
const GEAR_STATS = ['life', 'dmg', 'less', 'haste', 'speed', 'crit', 'glint', 'xp', 'dash', 'art', 'boss', 'find'];
export const SLOTS = { cap: 'Cap', coat: 'Coat', grips: 'Grips', boots: 'Boots' };
export const TIERS = [['Plain', '#d6e3e7', 0xd6e3e7], ['Bright', '#7fc4ff', 0x7fc4ff], ['Gleaming', '#ffd95a', 0xffd95a], ['Radiant', '#ff9a5a', 0xff9a5a]];
export const BAG = 30, COST = { polish: 3, temper: 6, shuffle: 10, kindle: 15 };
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
const SHORT = { life: 'Life', dmg: 'Damage', less: 'Armour', haste: 'Swift', speed: 'Speed', crit: 'Double', glint: 'Glints', xp: 'Learn', dash: 'Dash', art: 'Arts', boss: 'Slayer', find: 'Finder', regen: 'Mend', ember: 'Embers' };   /* one plain word under each light of the Web */
const sumText = add => Object.keys(add).map(k => STATS[k][2](add[k])).join(', ');
export const itemName = it => `${TIERS[it.r][0]} ${STATS[it.a[0][0]][3]} ${SLOTS[it.s]}`, itemText = it => it.a.map(([k, v]) => STATS[k][2](v)).concat(it.w ? wardText(it.w) : []).join(' \u00b7 ');
const rollVal = (k, lvl, rnd = Math.random) => Math.max(1, Math.round(STATS[k][1] * (1 + Math.min(lvl, 60) * 0.03) * (0.7 + 0.3 * rnd())));
const topVal = (k, lvl) => Math.max(1, Math.round(STATS[k][1] * (1 + Math.min(lvl, 60) * 0.03)));
const rollKinds = n => { const bag = GEAR_STATS.slice(), out = []; while (out.length < n) out.push(bag.splice(Math.random() * bag.length | 0, 1)[0]); return out; };
export const makeItem = (lvl, r, s) => ({ s: s || Object.keys(SLOTS)[Math.random() * 4 | 0], r, l: lvl, a: rollKinds(r + 1).map(k => [k, rollVal(k, lvl)]), ...(Math.random() < 0.55 ? { w: rollWard(lvl, r) } : {}) });
export const worth = it => it.a.reduce((n, [k, v]) => n + v / STATS[k][1], it.w ? 0.5 : 0);
const rollTier = (f, bump = 0) => { const x = Math.random() * 100, deep = Math.min(f, 40), radiant = 1 + deep * 0.15 + bump * 6, gleam = 8 + deep * 0.4 + bump * 14, bright = 30 + deep * 0.3 + bump * 10; return x < radiant ? 3 : x < radiant + gleam ? 2 : x < radiant + gleam + bright ? 1 : 0; };

/* a save that was damaged or edited must still load, and an old save simply starts with nothing here */
export function cleanBuild(save, points) {
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), num = (v, lo, hi) => { v = Math.floor(Number(v)); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo; };
  const item = it => { if (!it || typeof it !== 'object' || !Object.prototype.hasOwnProperty.call(SLOTS, it.s) || !Array.isArray(it.a)) return null; const r = num(it.r, 0, 3), l = num(it.l, 1, Math.max(1, (Number(save.best) || 0) + 1)), seen = {}, a = [];
    for (const p of it.a) { if (!Array.isArray(p) || typeof p[0] !== 'string' || !GEAR_STATS.includes(p[0]) || seen[p[0]] || a.length > r) continue; seen[p[0]] = 1; a.push([p[0], num(p[1], 1, topVal(p[0], l))]); } return a.length ? { s: it.s, r: Math.min(r, 3), l, a, ...cleanWard(it.w, l, r) } : null; };
  const g = obj(save.gear), on = {}, bag = []; for (const s of Object.keys(SLOTS)) { const it = item(obj(g.on)[s]); if (it && it.s === s) on[s] = it; } if (Array.isArray(g.bag)) for (const q of g.bag) { const it = item(q); if (it && bag.length < BAG) bag.push(it); } save.gear = { on, bag };
  const m = obj(save.mats); save.mats = { dust: num(m.dust, 0, 99999), shuffle: num(m.shuffle, 0, 9999), kindle: num(m.kindle, 0, 9999) };
  const mo = {}, src = obj(save.motes); for (const k of Object.keys(MOTES)) if (src[k] === true) mo[k] = true; save.motes = mo;
  const sock = {}, used = {}, ss = obj(save.sock); for (const k of Object.keys(SKILLS)) { const arr = Array.isArray(ss[k]) ? ss[k] : []; sock[k] = SKILLS[k][1].map((need, i) => { const id = arr[i]; if (typeof id === 'string' && mo[id] && !used[id] && save.level >= need) { used[id] = 1; return id; } return null; }); } save.sock = sock;
  const web = {}, ws = obj(save.web); for (const k of Object.keys(WEB)) if (k !== 'wick' && ws[k] === true) web[k] = true;
  { const ok = { wick: true }; let grew = true; while (grew) { grew = false; for (const k of Object.keys(web)) if (!ok[k] && WEB[k].to.some(t => ok[t])) { ok[k] = true; grew = true; } } for (const k of Object.keys(web)) if (!ok[k]) delete web[k]; }   /* every light must reach the Wick */
  if (Object.keys(web).length > points) for (const k of Object.keys(web)) delete web[k];   /* more lights than the hero has earned: all are handed back */
  save.twists = Array.isArray(save.twists) ? [...new Set(save.twists.filter(k => ['shells', 'claws', 'dry', 'pack'].includes(k)))] : [];
  cleanBrands(save); save.web = web; save.b19 = save.b19 === true;
}

export function makeBuild(o) {
  const { T, scene, P, mobs, pop, spark, world, sfx, show, hide, btn, el, keep, R, sheet, guardians, maxLife, say } = o, S = () => o.save();
  let sums = null; const dirty = () => { sums = null; };
  const B = {
    /* the tier of what is worn in each slot (-1 for nothing), so the hero can be shown wearing it */
    worn() { const on = S().gear.on, w = {}; for (const k of Object.keys(SLOTS)) w[k] = on[k] ? on[k].r : -1; return w; },
    /* everything gear and the Web add up to, worked out once and kept until something changes */
    sum() { if (sums) return sums; const s = S(), t = {}; for (const k of Object.keys(STATS)) t[k] = 0; for (const it of Object.values(s.gear.on)) for (const [k, v] of it.a) t[k] += v; for (const k of Object.keys(s.web)) for (const [q, v] of Object.entries(WEB[k].add)) t[q] += v; t.less = Math.min(30, t.less); sums = t; return t; },
    points: () => S().level + guardians() + 1, spent: () => Object.keys(S().web).length, dirty,
    has: (skill, id) => !!S().sock[skill] && S().sock[skill].includes(id),
    /* older players get one Mote for every guardian kind they have already beaten */
    welcome() { const s = S(); if (s.b19) return ''; s.b19 = true; let n = 0; const left = Object.keys(MOTES); for (let i = guardians(); i > 0 && left.length; i--) { s.motes[left.splice(Math.random() * left.length | 0, 1)[0]] = true; n++; } keep(); return n ? `New: you start with ${n} ${n === 1 ? 'Mote' : 'Motes'} for the guardians you have beaten. See the Motes tab.` : ''; }
  };
  /* ----- gear lying on the floor ----- */
  const orbs = [0, 1, 2, 3, 4, 5, 6, 7].map(() => { const grp = new T.Group(), ball = relic(), beam = new T.Mesh(new T.CylinderGeometry(0.05, 0.12, 2.6, 8, 1, true), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending })); beam.position.y = 1.3; grp.add(ball, beam); grp.visible = false; scene.add(grp); return { grp, ball, beam, on: false, x: 0, z: 0, t: 0, it: null }; });
  const give = (it, x, z) => { const s = S(); let note = itemName(it); if (!s.gear.on[it.s]) { s.gear.on[it.s] = it; note += ' (wearing it)'; dirty(); } else if (s.gear.bag.length < BAG) s.gear.bag.push(it); else { const d = 1 + it.r * 2; s.mats.dust += d; note = `Bag full: +${d} Wickdust`; } pop(x, 2.4, z, note, TIERS[it.r][1], true); sfx('gear'); if (it.r >= 2) sfx('level'); keep(); };
  const drop = (it, x, z) => { const q = orbs.find(e => !e.on); if (!q) return give(it, x, z); const a = Math.random() * 6.283, d = 0.5 + Math.random() * 0.7; let nx = x + Math.sin(a) * d, nz = z + Math.cos(a) * d; if (world.maps && world.maps.on && world.maps.blocked(nx, nz, 0.3)) { nx = x; nz = z; } q.on = true; q.x = nx; q.z = nz; q.t = 0; q.it = it; q.ball.material.color.setHex(TIERS[it.r][2]); q.beam.material.color.setHex(TIERS[it.r][2]); q.beam.visible = it.r > 0; if (world.fx && it.r >= 2) world.fx.ring(nx, nz, 1.2, TIERS[it.r][2], 0.4); };
  const mat = (k, n, x, z) => { S().mats[k] += n; pop(x, 2.8, z, `+${n} ${{ dust: 'Wickdust', shuffle: n === 1 ? 'Shuffle Stone' : 'Shuffle Stones', kindle: n === 1 ? 'Kindle Stone' : 'Kindle Stones' }[k]}`, '#c9f0ff', true); };
  const newMote = (x, z) => { const s = S(), left = Object.keys(MOTES).filter(k => !s.motes[k]); if (!left.length) return false; const id = left[Math.random() * left.length | 0]; s.motes[id] = true; pop(x, 3.6, z, MOTES[id][0] + '!', '#9ff5d0', true); sfx('level'); R.moteNote = (R.moteNote || '') + ` New Mote: ${MOTES[id][0]} (${MOTES[id][1]}). Slot it in on the Motes tab.`; return true; };
  /* a monster was beaten */
  B.kill = m => { const f = R.floor, s = S(), luck = (1 + B.sum().find / 100) * (1 + (R.loot || 0));
    if (m.rare) { drop(makeItem(f, Math.max(1, rollTier(f, 1))), m.x, m.z); mat('dust', 2, m.x, m.z); const n = 5 + f; s.glints += n; pop(m.x, 2, m.z, `+${n} Glints`, '#ffd27a'); if (world.fx) world.fx.ring(m.x, m.z, 2.2, 0xffd95a, 0.5); }
    if (m.boss) { drop(makeItem(f, Math.max(1, rollTier(f, 1))), m.x, m.z); drop(makeItem(f, rollTier(f, 1)), m.x, m.z); mat(Math.random() < 0.5 ? 'kindle' : 'shuffle', 1, m.x, m.z); newMote(m.x, m.z); keep(); return; }
    if (Math.random() < 0.085 * luck) drop(makeItem(f, rollTier(f, (R.loot || 0) >= 0.6 ? 0.5 : 0)), m.x, m.z);
    const x = Math.random(); if (x < 0.012) mat('shuffle', 1, m.x, m.z); else if (x < 0.02) mat('kindle', 1, m.x, m.z); else if (x < 0.07) mat('dust', 1, m.x, m.z); else if (x < 0.078 && Object.keys(s.motes).length < 3) newMote(m.x, m.z);
    if (R.src && B.has(R.src, 'gilt') && Math.random() < 0.3) { const n = 2 + Math.floor(f / 5); s.glints += n; pop(m.x, 2, m.z, `+${n} Glints`, '#ffd27a'); }
    if (R.src && B.has(R.src, 'burst') && !R.inMote) { R.inMote = true; const src = R.src; if (world.fx) world.fx.ring(m.x, m.z, 2.4, 0xff9a50, 0.35); for (const q of mobs) if (q !== m && q.alive && q.state !== 'rise' && Math.hypot(q.x - m.x, q.z - m.z) < 2.4) { R.src = ''; const r = q.hit(8, m.x, m.z, 3); if (r.dmg) pop(q.x, 1.5, q.z, String(r.dmg), '#ff9a50'); } R.src = src; R.inMote = false; } };
  /* Motes: what a slotted Mote does to a hit. pre() runs before the blow lands, post() after it */
  B.pre = () => { const k = R.src; if (!k || !S().sock[k]) return null; return { mul: B.has(k, 'heavy') ? 1.25 : 1, crit: B.has(k, 'keen') ? 0.15 : 0, kb: B.has(k, 'gust') ? 2.2 : 1 }; };
  let sipAt = 0;
  B.post = (m, r, dmg, hx, hz) => { const k = R.src; if (!k || R.inMote || !S().sock[k] || !r.dmg) return; R.inMote = true;
    if (B.has(k, 'sip') && !P.down && performance.now() - sipAt > 350) { sipAt = performance.now(); if (P.hp < maxLife()) { P.hp = Math.min(maxLife(), P.hp + 1); spark(P.x, 1.2, P.z, 0, 0, 2, 0x8ee59a); } }
    if (!r.dead) { if (B.has(k, 'kindle')) { m.burn = 3; m.burnT = m.burnT > 0 ? m.burnT : 0.6; } if (B.has(k, 'rime')) m.chill = 3;
      if (B.has(k, 'echo') && Math.random() < 0.2) { R.src = ''; const r2 = m.hit(Math.max(1, Math.round(dmg * 0.6)), hx, hz, 0.5); R.src = k; pop(m.x, 2.3, m.z, 'Echo! ' + (r2.dmg || ''), '#d8c8ff'); } }
    if (B.has(k, 'arc')) { let n = null, nd = 4.2; for (const q of mobs) if (q !== m && q.alive && q.state !== 'rise') { const d = Math.hypot(q.x - m.x, q.z - m.z); if (d < nd) { nd = d; n = q; } } if (n) { R.src = ''; const r2 = n.hit(Math.max(1, Math.round(dmg * 0.4)), m.x, m.z, 1); R.src = k; for (let i = 1; i < 6; i++) spark(m.x + (n.x - m.x) * i / 6, 1, m.z + (n.z - m.z) * i / 6, 0, 0, 1, 0xc9a0ff); if (r2.dmg) pop(n.x, 1.5, n.z, String(r2.dmg), '#e6d0ff'); } }
    R.inMote = false; };
  let regenT = 0;
  B.tick = dt => { const rg = B.sum().regen; if (rg && !P.down && P.hp < maxLife() && (regenT += dt * rg / 10) >= 1) { regenT = 0; P.hp++; }
    for (const q of orbs) if (q.on) { q.t += dt; if (!P.down && q.t > 0.5 && Math.hypot(P.x - q.x, P.z - q.z) < 1) { q.on = false; give(q.it, q.x, q.z); spark(q.x, 0.7, q.z, 0, 0, 8, TIERS[q.it.r][2]); } } };
  /* ----- surprises on a floor: a rare monster, a chest in a side nook, a shrine by the entrance ----- */
  const chest = new T.Group(), shrine = new T.Group(); scene.add(chest, shrine); chest.visible = shrine.visible = false;
  { const wood = new T.MeshStandardMaterial({ color: 0x6b4a2a, roughness: 0.8 }), gold = new T.MeshBasicMaterial({ color: 0xffcf6b, toneMapped: false }); const box = new T.Mesh(new T.BoxGeometry(0.9, 0.5, 0.6), wood); box.position.y = 0.25; const lid = new T.Mesh(new T.BoxGeometry(0.96, 0.16, 0.66), gold); lid.position.y = 0.58; const lock = new T.Mesh(new T.BoxGeometry(0.16, 0.2, 0.05), gold); lock.position.set(0, 0.36, 0.32);
    const beam = new T.Mesh(new T.CylinderGeometry(0.1, 0.3, 3, 10, 1, true), new T.MeshBasicMaterial({ color: 0xffcf6b, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending })); beam.position.y = 1.7; chest.add(box, lid, lock, beam); chest.lid = lid; chest.beam = beam;
    darkShrine(shrine); }
  const SHRINES = { glass: ['Shrine of Thorns', 'Until this mile is cleared, monsters hit 30% harder.', 'Reward: a Gleaming or Radiant piece of gear and a Kindle Stone.'], giant: ['Shrine of Giants', 'Until this mile is cleared, monsters have 40% more life.', 'Reward: double Glints for this mile and a Shuffle Stone.'] };
  B.floor = (f, boss) => { chest.visible = shrine.visible = false; R.chest = R.shrine = null; R.curse = '';
    const M = world.maps; if (boss || !M || !M.on) return;
    if (M.nook && !(R.looted && R.looted[f])) { const [x, z] = M.freeNear(M.nook[0], M.nook[1]); R.chest = { x, z, open: false, guard: f >= 4 && Math.random() < 0.55 }; chest.position.set(x, 0, z); chest.lid.visible = chest.beam.visible = true; chest.visible = true; }
    const dared = R.dared && R.dared[f]; if (R.dared) R.dared[f] = 1;
    if (f >= 2 && !dared && Math.random() < 0.35) { const [x, z] = M.freeNear(M.start[0] + 2.4, M.start[1]); if (Math.hypot(x - M.start[0], z - M.start[1]) > 1.6) { R.shrine = { x, z, used: false, kind: Math.random() < 0.5 ? 'glass' : 'giant' }; shrine.position.set(x, 0, z); shrine.gem.visible = true; shrine.visible = true; } } };
  B.rare = m => world.EL.elite(m);   /* the strong form of its kind, with its own element and attack: elites.js */
  let rareT = 0;
  B.surprises = dt => { if (P.down) return;
    if ((rareT += dt) > 0.7) { rareT = 0; if (world.fx && !world.fx.calm) for (const m of mobs) if (m.rare && m.alive) world.fx.ring(m.x, m.z, 1.1, 0xffd95a, 0.3); }
    const c = R.chest; if (c && c.guard && !c.open && R.phase === 'in' && Math.hypot(P.x - c.x, P.z - c.z) < 4.6) { c.guard = false; c.kept = true; c.shut = R.wake(c.x, c.z); }   /* something sleeps by some chests: it must be beaten first */
    if (c && !c.open && c.guard && R.phase === 'fight' && Math.hypot(P.x - c.x, P.z - c.z) < 2.2 && !c.said) { c.said = true; say('Something sleeps on this chest. Deal with the others first.'); }
    if (c && !c.open && !((c.shut || c.guard) && R.phase === 'fight') && Math.hypot(P.x - c.x, P.z - c.z) < 1.3) { c.open = true; if (R.looted) R.looted[R.floor] = 1; chest.lid.visible = chest.beam.visible = false; const f = R.floor, n = 10 + f * 2; S().glints += n; sfx('chest'); if (world.fx) { world.fx.ring(c.x, c.z, 2, 0xffcf6b, 0.5); world.fx.beam(c.x, c.z, 0.6, 0xffcf6b, 0.7); } pop(c.x, 2.2, c.z, `Treasure! +${n} Glints`, '#ffd27a', true); drop(makeItem(f, Math.max(c.kept ? 2 : 1, rollTier(f, 1))), c.x, c.z); if (Math.random() < 0.5) drop(makeItem(f, rollTier(f, 1)), c.x, c.z); if (Math.random() < 0.3) mat(Math.random() < 0.5 ? 'kindle' : 'shuffle', 1, c.x, c.z); world.findRod?.(c.kept ? 0.35 : 0.15, null, c.x, c.z); keep(); }
    const h = R.shrine; if (h && !h.used && R.wave === 0 && R.phase === 'in' && Math.hypot(P.x - h.x, P.z - h.z) < 1) { h.used = true; shrine.gem.visible = false; const d = SHRINES[h.kind]; show(d[0], [d[1], d[2]], [[btn('Walk away', 'nothing changes', () => { hide(); }, 'main'), btn('Take the dare', '', () => { R.curse = h.kind; sfx('boss'); hide(); say(`${d[0]}: ${d[1]} ${d[2]}`); })]]); }
    if (h && !h.used && R.wave > 0) { h.used = true; shrine.gem.visible = false; } };   /* a dare is only on offer before the first chamber */
  /* the floor is cleared: a dare that was taken pays out */
  B.reward = () => { const k = R.curse, f = R.floor; R.curse = ''; if (!k) return ''; if (k === 'glass') { drop(makeItem(f, Math.random() < 0.3 ? 3 : 2), P.x, P.z); mat('kindle', 1, P.x, P.z); return ' The Shrine of Thorns pays out.'; } mat('shuffle', 1, P.x, P.z); return ' The Shrine of Giants pays out: Glints doubled.'; };
  /* Twisted Delves: harder rules you pick yourself, for more and better loot */
  const TWISTS = { shells: ['Hard Shells', 'monsters have 50% more life', 0.3], claws: ['Sharp Claws', 'monsters hit 35% harder', 0.3], dry: ['No Embers', 'no healing embers drop', 0.2], pack: ['Rare Packs', 'three times as many elites', 0.2] };
  B.TWISTS = TWISTS; B.lootOf = ids => ids.reduce((n, k) => n + (TWISTS[k] ? TWISTS[k][2] : 0), 0);
  B.twisted = (back, start) => { const s = S(), again = k => { B.twisted(back, start); focusOn(`[data-tw=${k}]`); }, on = s.twists, bonus = Math.round(B.lootOf(on) * 100);
    const rows = [Object.keys(TWISTS).map(k => { const t = TWISTS[k], b = btn((on.includes(k) ? '\u2713 ' : '') + t[0], `${t[1]} \u00b7 +${Math.round(t[2] * 100)}% loot`, () => { s.twists = on.includes(k) ? on.filter(q => q !== k) : on.concat(k); keep(); sfx('pick'); again(k); }, 'pick'); b.dataset.tw = k; b.setAttribute('aria-pressed', String(on.includes(k))); return b; })];
    const go = btn(`Start at mile ${s.gate}`, on.length ? `${bonus}% more gear and ${Math.round(bonus / 2)}% more Glints` : 'pick at least one twist', () => { if (s.twists.length) start(s.twists.slice()); }, on.length ? 'main' : ''); go.disabled = !on.length; rows.push([go, btn('Back', '', back)]);
    show('Twisted Delve', ['Pick the twists you dare. Each one makes the delve harder and the loot better.' + (bonus >= 60 ? ' With this many, gear also comes in brighter colours.' : '')], rows); };
  B.pose = t => { if (chest.visible && chest.beam.visible) chest.beam.material.opacity = 0.18 + 0.08 * Math.sin(t * 3); if (shrine.visible && shrine.gem.visible) { shrine.gem.position.y = 1.4 + Math.sin(t * 2) * 0.1; shrine.gem.rotation.y = t * 1.5; } for (const m of mobs) if (m.rare && m.alive && m.root) { const sc = m.root.scale; if (m.rareK !== sc.x) { sc.multiplyScalar(1.28); m.rareK = sc.x; } }   /* each kind keeps its own size, times 1.28, and a size that was not set afresh is not grown twice */ for (const q of orbs) { q.grp.visible = q.on; if (q.on) { q.grp.position.set(q.x, 0, q.z); q.ball.position.y = 0.6 + Math.sin(q.t * 3) * 0.1; q.ball.rotation.y = t * 2; } } };
  B.sweep = () => { for (const q of orbs) if (q.on) { q.on = false; give(q.it, P.x, P.z); } };   /* gear left on the floor comes with you */
  B.clear = () => { for (const q of orbs) q.on = false; chest.visible = shrine.visible = false; };
  B.make = (f, min) => makeItem(f, Math.max(min, rollTier(f, 1))); B.drop = drop; B.give = give; B.orbs = orbs;

  /* ----- screens ----- */
  const focusOn = sel => { const q = sheet.querySelector(sel); if (q) q.focus({ preventScroll: true }); };
  const matsLine = () => { const m = S().mats; return `Wickdust ${m.dust} \u00b7 Shuffle Stones ${m.shuffle} \u00b7 Kindle Stones ${m.kindle}`; };
  const itemBtn = (it, small, fn, tag) => { const b = btn(itemName(it), small, fn, 'pick gear'); b.style.borderColor = TIERS[it.r][1]; b.firstChild.textContent = itemName(it); b.style.color = TIERS[it.r][1]; b.dataset.g = tag; return b; };
  let armed = '', armedAt = 0;
  /* one piece of gear: wear it, change it at the workbench, or break it down */
  function itemScreen(where, i, back) { const s = S(), it = where === 'on' ? s.gear.on[i] : s.gear.bag[i]; if (!it) return back(); const worn = s.gear.on[it.s], again = () => itemScreen(where, i, back);
    const lines = [itemText(it), `Made on mile ${it.l}.` + (where === 'bag' && worn ? ` You are wearing: ${itemName(worn)} (${itemText(worn)}).` : where === 'bag' ? ' That slot is empty.' : ' You are wearing this.'), matsLine()];
    const canTemper = Math.min(it.l, 60) < Math.min(s.best, 60) && it.a.some(([k, v]) => v < topVal(k, s.best)); const act = (label, small, ok, fn, tag) => { const b = btn(label, small, () => { if (!ok) return; armed = ''; fn(); dirty(); keep(); sfx('pick'); }); b.disabled = !ok; b.dataset.act = tag; return b; }, m = s.mats, rows = [];
    if (where === 'bag') rows.push([btn('Wear it', worn ? 'the one you wear goes into the bag' : '', () => { s.gear.bag.splice(i, 1); if (worn) s.gear.bag.push(worn); s.gear.on[it.s] = it; dirty(); keep(); sfx('gear'); P.hp = Math.min(P.hp, maxLife()); back(); }, 'main')]);
    rows.push([
      act('Polish', `roll the numbers again \u00b7 ${COST.polish} Wickdust`, m.dust >= COST.polish, () => { m.dust -= COST.polish; it.a = it.a.map(([k]) => [k, rollVal(k, it.l)]); again(); focusOn('[data-act=polish]'); }, 'polish'),
      act('Temper', !canTemper ? 'already as strong as your farthest mile' : `raise it to mile ${s.best} strength \u00b7 ${COST.temper} Wickdust`, m.dust >= COST.temper && canTemper, () => { m.dust -= COST.temper; const old = it.l; it.l = s.best; it.a = it.a.map(([k, v]) => [k, Math.min(topVal(k, it.l), Math.max(v + 1, Math.round(v * (1 + Math.min(it.l, 60) * 0.03) / (1 + Math.min(old, 60) * 0.03))))]); if (it.w) it.w = temperWard(it.w, old, it.l, it.r); again(); focusOn('[data-act=temper]'); }, 'temper'),
      act('Shuffle', 'swap every power for new ones \u00b7 1 Shuffle Stone', m.shuffle >= 1, () => { m.shuffle--; it.a = rollKinds(it.r + 1).map(k => [k, rollVal(k, it.l)]); again(); focusOn('[data-act=shuffle]'); }, 'shuffle'),
      act('Kindle', it.r >= 3 ? 'already Radiant' : `make it ${TIERS[it.r + 1][0]}, with one more power \u00b7 1 Kindle Stone`, m.kindle >= 1 && it.r < 3, () => { m.kindle--; it.r++; const left = GEAR_STATS.filter(k => !it.a.some(p => p[0] === k)), k = left[Math.random() * left.length | 0]; it.a.push([k, rollVal(k, it.l)]); again(); focusOn('[data-act=kindle]'); }, 'kindle')]);
    rows.push([act('Attune', `${it.w ? 'swap its ward for a new one' : 'give it a ward against one kind of damage'} \u00b7 8 Wickdust`, m.dust >= 8, () => { m.dust -= 8; it.w = rollWard(it.l, it.r); again(); focusOn('[data-act=attune]'); }, 'attune')]);
    const key = where + i, last = [btn('Back', '', back)];
    if (where === 'bag') last.unshift(btn(armed === key ? 'Tap again to break it down' : 'Break it down', `gives ${1 + it.r * 2} Wickdust`, () => { if (it.r >= 2 && (armed !== key || performance.now() - armedAt < 700)) { if (armed === key) return; armed = key; armedAt = performance.now(); again(); focusOn('[data-act=break]'); return; } armed = ''; s.gear.bag.splice(i, 1); m.dust += 1 + it.r * 2; keep(); sfx('pick'); back(); }));
    if (where === 'bag') last[0].dataset.act = 'break'; rows.push(last);
    show(itemName(it), lines, rows); sheet.querySelector('h2').style.color = TIERS[it.r][1]; P.hp = Math.min(P.hp, maxLife()); }
  /* the Gear screen: what you wear, the bag, and the workbench */
  B.gear = (back, tabs) => { const s = S(), again = () => B.gear(back, tabs), rows = tabs ? [tabs] : [], t = B.sum(); armed = '';
    const lines = ['Monsters drop gear. Brighter colours carry more powers. Tap a piece to wear it or change it.', matsLine()];
    const tot = Object.keys(STATS).filter(k => t[k]).map(k => STATS[k][2](t[k])); if (tot.length) lines.push('From gear and the Web: ' + tot.join(' \u00b7 '));
    rows.push(Object.keys(SLOTS).map(k => { const it = s.gear.on[k]; if (it) return itemBtn(it, 'wearing \u00b7 ' + itemText(it), () => itemScreen('on', k, again), 'on' + k); const b = btn(SLOTS[k], 'empty', () => {}, 'pick'); b.disabled = true; return b; }));
    rows.push(world.EL.rows(again));
    const order = s.gear.bag.map((it, i) => [it, i]).sort((a, b) => b[0].r - a[0].r || worth(b[0]) - worth(a[0]));
    lines[1] += ` \u00b7 Bag ${order.length} of ${BAG}`; if (order.length) { for (let i = 0; i < order.length; i += 3) rows.push(order.slice(i, i + 3).map(([it, j]) => { const w = s.gear.on[it.s]; return itemBtn(it, (w && worth(it) > worth(w) ? 'stronger \u00b7 ' : '') + itemText(it), () => itemScreen('bag', j, again), 'b' + j); })); }
    const m = s.mats, weak = it => it.r === 0 && !!s.gear.on[it.s] && worth(it) <= worth(s.gear.on[it.s]), plain = s.gear.bag.filter(weak).length, bench = [];
    if (plain) bench.push(btn(`Break down ${plain} weak Plain`, `gives ${plain} Wickdust`, () => { s.gear.bag = s.gear.bag.filter(it => !weak(it)); m.dust += plain; keep(); sfx('pick'); again(); }));
    { const a = btn('Make a Shuffle Stone', `${COST.shuffle} Wickdust`, () => { if (m.dust < COST.shuffle) return; m.dust -= COST.shuffle; m.shuffle++; keep(); sfx('pick'); again(); focusOn('[data-mk=s]'); }); a.disabled = m.dust < COST.shuffle; a.dataset.mk = 's'; const k = btn('Make a Kindle Stone', `${COST.kindle} Wickdust`, () => { if (m.dust < COST.kindle) return; m.dust -= COST.kindle; m.kindle++; keep(); sfx('pick'); again(); focusOn('[data-mk=k]'); }); k.disabled = m.dust < COST.kindle; k.dataset.mk = 'k'; bench.push(a, k); }
    rows.push(bench); if (!tabs) rows.push([btn('Back', '', back, 'main')]);
    show(tabs ? 'Wickdelve' : 'Gear', lines, rows); };
  /* the Motes screen: slot what you have found into your two moves */
  B.motes = (tabs, names) => { const s = S(), again = () => B.motes(tabs, names), owned = Object.keys(MOTES).filter(k => s.motes[k]), rows = [tabs];
    const lines = [owned.length ? `Motes change how a move works. Slot them into Attack (${names[0]}), Special (${names[1]}) or your Art (${names[2]}; only Arts that hit use them). You have ${owned.length} of ${Object.keys(MOTES).length}.` : 'Motes change how a move works. Guardians drop them, and now and then a monster does.'];
    for (const k of Object.keys(SKILLS)) rows.push(SKILLS[k][1].map((need, i) => { const id = s.sock[k][i], open = s.level >= need, b = btn(`${SKILLS[k][0]} ${i + 1}: ${id ? MOTES[id][0] : open ? 'empty' : 'locked'}`, id ? MOTES[id][1] : open ? (owned.length ? 'tap to slot a Mote' : 'find a Mote first') : `opens at level ${need}`, () => pick(k, i), 'pick'); b.disabled = !open || !owned.length; b.dataset.s = k + i; if (id) b.style.borderColor = '#9ff5d0'; return b; }));
    function pick(k, i) { const cur = s.sock[k][i], where = id => { for (const q of Object.keys(SKILLS)) { const j = s.sock[q].indexOf(id); if (j >= 0) return `in ${SKILLS[q][0]} ${j + 1}`; } return ''; }, done = () => { dirty(); keep(); sfx('pick'); again(); focusOn(`[data-s=${k}${i}]`); };
      const list = owned.map(id => { const b = btn((cur === id ? '\u2713 ' : '') + MOTES[id][0], MOTES[id][1] + (where(id) && cur !== id ? ` \u00b7 now ${where(id)}` : ''), () => { for (const q of Object.keys(SKILLS)) s.sock[q] = s.sock[q].map(v => (v === id ? null : v)); s.sock[k][i] = id; done(); }, 'pick'); return b; }), rows2 = []; for (let n = 0; n < list.length; n += 2) rows2.push(list.slice(n, n + 2));
      rows2.push([btn('Leave it empty', '', () => { s.sock[k][i] = null; done(); }), btn('Back', '', () => { again(); focusOn(`[data-s=${k}${i}]`); })]); show(`${SKILLS[k][0]}, socket ${i + 1}`, ['Pick a Mote for this socket. A Mote can sit in one socket at a time.'], rows2); }
    show('Wickdelve', lines, rows); };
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
export const BUILD_CSS = `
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
