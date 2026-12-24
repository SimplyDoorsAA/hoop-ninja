/* Wickdelve builds: gear with random powers, Motes that change your moves, the Lantern Web and the workbench.
   Everything here is kept in the one Wickdelve save. Nothing costs real money. */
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
    trunk.forEach((add, i) => { put(k + 't' + i, 10 + i * 8, A, k, add); link(i ? k + 't' + (i - 1) : 'wick', k + 't' + i); });
    put(k + 'n', 34, A, k, note[1], note[0], 1); link(k + 't2', k + 'n');
    [[left, -1, 'l'], [right, 1, 'r']].forEach(([br, s, q]) => {
      put(k + q + '0', 39, A + s * 11, k, br[0][0]); put(k + q + '1', 43, A + s * 21, k, br[0][1]); put(k + q + 'n', 46, A + s * 32, k, br[1][1], br[1][0], 1); put(k + q + 'k', 32, A + s * 31, k, br[2][1], br[2][0], 2);
      link(k + 'n', k + q + '0'); link(k + q + '0', k + q + '1'); link(k + q + '1', k + q + 'n'); link(k + q + 'n', k + q + 'k'); });
    const nx = ARMS[(ai + 1) % 3][0];   /* the outer ring joins this arm's right branch to the next arm's left branch; the inner ring joins the trunks */
    BRIDGE[k].forEach((add, i) => put(k + 'b' + i, 45, A + 46 + i * 14, 'c', add)); RING[k].forEach((add, i) => put(k + 'i' + i, 18, A + 40 + i * 40, 'c', add));
    N[k + 'b0'].next = nx; });
  ARMS.forEach(([k], ai) => { const nx = ARMS[(ai + 1) % 3][0]; link(k + 'rn', k + 'b0'); link(k + 'b0', k + 'b1'); link(k + 'b1', k + 'b2'); link(k + 'b2', nx + 'ln'); link(k + 't1', k + 'i0'); link(k + 'i0', k + 'i1'); link(k + 'i1', nx + 't1'); delete N[k + 'b0'].next; });
  return N;
})();
const GLYPH = { life: '\u2665\ufe0e', dmg: '\u2726', less: '\u25c6', haste: '\u00bb', speed: '\u2192', crit: 'x2', glint: '\u25cf', xp: '\u2605', dash: '\u2248', art: '\u2600\ufe0e', boss: '\u265b', find: '\u25c8', regen: '+', ember: '\u2668\ufe0e' };
const SHORT = { life: 'Life', dmg: 'Damage', less: 'Armour', haste: 'Swift', speed: 'Speed', crit: 'Double', glint: 'Glints', xp: 'Learn', dash: 'Dash', art: 'Arts', boss: 'Slayer', find: 'Finder', regen: 'Mend', ember: 'Embers' };   /* one plain word under each light of the Web */
const sumText = add => Object.keys(add).map(k => STATS[k][2](add[k])).join(', ');
export const itemName = it => `${TIERS[it.r][0]} ${STATS[it.a[0][0]][3]} ${SLOTS[it.s]}`, itemText = it => it.a.map(([k, v]) => STATS[k][2](v)).join(' \u00b7 ');
const rollVal = (k, lvl, rnd = Math.random) => Math.max(1, Math.round(STATS[k][1] * (1 + Math.min(lvl, 60) * 0.03) * (0.7 + 0.3 * rnd())));
const topVal = (k, lvl) => Math.max(1, Math.round(STATS[k][1] * (1 + Math.min(lvl, 60) * 0.03)));
const rollKinds = n => { const bag = GEAR_STATS.slice(), out = []; while (out.length < n) out.push(bag.splice(Math.random() * bag.length | 0, 1)[0]); return out; };
export const makeItem = (lvl, r, s) => ({ s: s || Object.keys(SLOTS)[Math.random() * 4 | 0], r, l: lvl, a: rollKinds(r + 1).map(k => [k, rollVal(k, lvl)]) });
export const worth = it => it.a.reduce((n, [k, v]) => n + v / STATS[k][1], 0);
const rollTier = (f, bump = 0) => { const x = Math.random() * 100, deep = Math.min(f, 40), radiant = 1 + deep * 0.15 + bump * 6, gleam = 8 + deep * 0.4 + bump * 14, bright = 30 + deep * 0.3 + bump * 10; return x < radiant ? 3 : x < radiant + gleam ? 2 : x < radiant + gleam + bright ? 1 : 0; };

/* a save that was damaged or edited must still load, and an old save simply starts with nothing here */
export function cleanBuild(save, points) {
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), num = (v, lo, hi) => { v = Math.floor(Number(v)); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo; };
  const item = it => { if (!it || typeof it !== 'object' || !Object.prototype.hasOwnProperty.call(SLOTS, it.s) || !Array.isArray(it.a)) return null; const r = num(it.r, 0, 3), l = num(it.l, 1, Math.max(1, (Number(save.best) || 0) + 1)), seen = {}, a = [];
    for (const p of it.a) { if (!Array.isArray(p) || typeof p[0] !== 'string' || !GEAR_STATS.includes(p[0]) || seen[p[0]] || a.length > r) continue; seen[p[0]] = 1; a.push([p[0], num(p[1], 1, topVal(p[0], l))]); } return a.length ? { s: it.s, r: Math.min(r, 3), l, a } : null; };
  const g = obj(save.gear), on = {}, bag = []; for (const s of Object.keys(SLOTS)) { const it = item(obj(g.on)[s]); if (it && it.s === s) on[s] = it; } if (Array.isArray(g.bag)) for (const q of g.bag) { const it = item(q); if (it && bag.length < BAG) bag.push(it); } save.gear = { on, bag };
  const m = obj(save.mats); save.mats = { dust: num(m.dust, 0, 99999), shuffle: num(m.shuffle, 0, 9999), kindle: num(m.kindle, 0, 9999) };
  const mo = {}, src = obj(save.motes); for (const k of Object.keys(MOTES)) if (src[k] === true) mo[k] = true; save.motes = mo;
  const sock = {}, used = {}, ss = obj(save.sock); for (const k of Object.keys(SKILLS)) { const arr = Array.isArray(ss[k]) ? ss[k] : []; sock[k] = SKILLS[k][1].map((need, i) => { const id = arr[i]; if (typeof id === 'string' && mo[id] && !used[id] && save.level >= need) { used[id] = 1; return id; } return null; }); } save.sock = sock;
  const web = {}, ws = obj(save.web); for (const k of Object.keys(WEB)) if (k !== 'wick' && ws[k] === true) web[k] = true;
  { const ok = { wick: true }; let grew = true; while (grew) { grew = false; for (const k of Object.keys(web)) if (!ok[k] && WEB[k].to.some(t => ok[t])) { ok[k] = true; grew = true; } } for (const k of Object.keys(web)) if (!ok[k]) delete web[k]; }   /* every light must reach the Wick */
  if (Object.keys(web).length > points) for (const k of Object.keys(web)) delete web[k];   /* more lights than the hero has earned: all are handed back */
  save.twists = Array.isArray(save.twists) ? [...new Set(save.twists.filter(k => ['shells', 'claws', 'dry', 'pack'].includes(k)))] : [];
  save.web = web; save.b19 = save.b19 === true;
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
  const orbs = [0, 1, 2, 3, 4, 5, 6, 7].map(() => { const grp = new T.Group(), ball = new T.Mesh(new T.OctahedronGeometry(0.2), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })), beam = new T.Mesh(new T.CylinderGeometry(0.05, 0.12, 2.6, 8, 1, true), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending })); beam.position.y = 1.3; grp.add(ball, beam); grp.visible = false; scene.add(grp); return { grp, ball, beam, on: false, x: 0, z: 0, t: 0, it: null }; });
  const give = (it, x, z) => { const s = S(); let note = itemName(it); if (!s.gear.on[it.s]) { s.gear.on[it.s] = it; note += ' (wearing it)'; dirty(); } else if (s.gear.bag.length < BAG) s.gear.bag.push(it); else { const d = 1 + it.r * 2; s.mats.dust += d; note = `Bag full: +${d} Wickdust`; } pop(x, 2.4, z, note, TIERS[it.r][1], true); sfx(it.r >= 2 ? 'level' : 'pick'); keep(); };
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
    const stone = new T.Mesh(new T.CylinderGeometry(0.34, 0.46, 0.9, 8), new T.MeshStandardMaterial({ color: 0x5a5f72, roughness: 0.9 })); stone.position.y = 0.45; const gem = new T.Mesh(new T.OctahedronGeometry(0.26), new T.MeshBasicMaterial({ color: 0xc9a0ff, toneMapped: false })); gem.position.y = 1.4; shrine.add(stone, gem); shrine.gem = gem; }
  const SHRINES = { glass: ['Shrine of Thorns', 'Until this mile is cleared, monsters hit 30% harder.', 'Reward: a Gleaming or Radiant piece of gear and a Kindle Stone.'], giant: ['Shrine of Giants', 'Until this mile is cleared, monsters have 40% more life.', 'Reward: double Glints for this mile and a Shuffle Stone.'] };
  B.floor = (f, boss) => { chest.visible = shrine.visible = false; R.chest = R.shrine = null; R.curse = '';
    const M = world.maps; if (boss || !M || !M.on) return;
    if (M.nook && !(R.looted && R.looted[f])) { const [x, z] = M.freeNear(M.nook[0], M.nook[1]); R.chest = { x, z, open: false, guard: f >= 4 && Math.random() < 0.55 }; chest.position.set(x, 0, z); chest.lid.visible = chest.beam.visible = true; chest.visible = true; }
    const dared = R.dared && R.dared[f]; if (R.dared) R.dared[f] = 1;
    if (f >= 2 && !dared && Math.random() < 0.35) { const [x, z] = M.freeNear(M.start[0] + 2.4, M.start[1]); if (Math.hypot(x - M.start[0], z - M.start[1]) > 1.6) { R.shrine = { x, z, used: false, kind: Math.random() < 0.5 ? 'glass' : 'giant' }; shrine.position.set(x, 0, z); shrine.gem.visible = true; shrine.visible = true; } } };
  B.rare = m => { m.rare = true; m.hp = m.top = Math.round(m.top * 2.6); m.seen = true; pop(m.x, 2.8, m.z, 'A rare one!', '#ffd95a', true); };
  let rareT = 0;
  B.surprises = dt => { if (P.down) return;
    if ((rareT += dt) > 0.7) { rareT = 0; if (world.fx && !world.fx.calm) for (const m of mobs) if (m.rare && m.alive) world.fx.ring(m.x, m.z, 1.1, 0xffd95a, 0.3); }
    const c = R.chest; if (c && c.guard && !c.open && R.phase === 'in' && Math.hypot(P.x - c.x, P.z - c.z) < 4.6) { c.guard = false; c.kept = true; c.shut = R.wake(c.x, c.z); }   /* something sleeps by some chests: it must be beaten first */
    if (c && !c.open && c.guard && R.phase === 'fight' && Math.hypot(P.x - c.x, P.z - c.z) < 2.2 && !c.said) { c.said = true; say('Something sleeps on this chest. Deal with the others first.'); }
    if (c && !c.open && !((c.shut || c.guard) && R.phase === 'fight') && Math.hypot(P.x - c.x, P.z - c.z) < 1.3) { c.open = true; if (R.looted) R.looted[R.floor] = 1; chest.lid.visible = chest.beam.visible = false; const f = R.floor, n = 10 + f * 2; S().glints += n; sfx('level'); if (world.fx) { world.fx.ring(c.x, c.z, 2, 0xffcf6b, 0.5); world.fx.beam(c.x, c.z, 0.6, 0xffcf6b, 0.7); } pop(c.x, 2.2, c.z, `Treasure! +${n} Glints`, '#ffd27a', true); drop(makeItem(f, Math.max(c.kept ? 2 : 1, rollTier(f, 1))), c.x, c.z); if (Math.random() < 0.5) drop(makeItem(f, rollTier(f, 1)), c.x, c.z); if (Math.random() < 0.3) mat(Math.random() < 0.5 ? 'kindle' : 'shuffle', 1, c.x, c.z); keep(); }
    const h = R.shrine; if (h && !h.used && R.wave === 0 && R.phase === 'in' && Math.hypot(P.x - h.x, P.z - h.z) < 1) { h.used = true; shrine.gem.visible = false; const d = SHRINES[h.kind]; show(d[0], [d[1], d[2]], [[btn('Walk away', 'nothing changes', () => { hide(); }, 'main'), btn('Take the dare', '', () => { R.curse = h.kind; sfx('boss'); hide(); say(`${d[0]}: ${d[1]} ${d[2]}`); })]]); }
    if (h && !h.used && R.wave > 0) { h.used = true; shrine.gem.visible = false; } };   /* a dare is only on offer before the first chamber */
  /* the floor is cleared: a dare that was taken pays out */
  B.reward = () => { const k = R.curse, f = R.floor; R.curse = ''; if (!k) return ''; if (k === 'glass') { drop(makeItem(f, Math.random() < 0.3 ? 3 : 2), P.x, P.z); mat('kindle', 1, P.x, P.z); return ' The Shrine of Thorns pays out.'; } mat('shuffle', 1, P.x, P.z); return ' The Shrine of Giants pays out: Glints doubled.'; };
  /* Twisted Delves: harder rules you pick yourself, for more and better loot */
  const TWISTS = { shells: ['Hard Shells', 'monsters have 50% more life', 0.3], claws: ['Sharp Claws', 'monsters hit 35% harder', 0.3], dry: ['No Embers', 'no healing embers drop', 0.2], pack: ['Rare Packs', 'three times as many rare monsters', 0.2] };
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
    if (where === 'bag') rows.push([btn('Wear it', worn ? 'the one you wear goes into the bag' : '', () => { s.gear.bag.splice(i, 1); if (worn) s.gear.bag.push(worn); s.gear.on[it.s] = it; dirty(); keep(); sfx('level'); P.hp = Math.min(P.hp, maxLife()); back(); }, 'main')]);
    rows.push([
      act('Polish', `roll the numbers again \u00b7 ${COST.polish} Wickdust`, m.dust >= COST.polish, () => { m.dust -= COST.polish; it.a = it.a.map(([k]) => [k, rollVal(k, it.l)]); again(); focusOn('[data-act=polish]'); }, 'polish'),
      act('Temper', !canTemper ? 'already as strong as your farthest mile' : `raise it to mile ${s.best} strength \u00b7 ${COST.temper} Wickdust`, m.dust >= COST.temper && canTemper, () => { m.dust -= COST.temper; const old = it.l; it.l = s.best; it.a = it.a.map(([k, v]) => [k, Math.min(topVal(k, it.l), Math.max(v + 1, Math.round(v * (1 + Math.min(it.l, 60) * 0.03) / (1 + Math.min(old, 60) * 0.03))))]); again(); focusOn('[data-act=temper]'); }, 'temper'),
      act('Shuffle', 'swap every power for new ones \u00b7 1 Shuffle Stone', m.shuffle >= 1, () => { m.shuffle--; it.a = rollKinds(it.r + 1).map(k => [k, rollVal(k, it.l)]); again(); focusOn('[data-act=shuffle]'); }, 'shuffle'),
      act('Kindle', it.r >= 3 ? 'already Radiant' : `make it ${TIERS[it.r + 1][0]}, with one more power \u00b7 1 Kindle Stone`, m.kindle >= 1 && it.r < 3, () => { m.kindle--; it.r++; const left = GEAR_STATS.filter(k => !it.a.some(p => p[0] === k)), k = left[Math.random() * left.length | 0]; it.a.push([k, rollVal(k, it.l)]); again(); focusOn('[data-act=kindle]'); }, 'kindle')]);
    const key = where + i, last = [btn('Back', '', back)];
    if (where === 'bag') last.unshift(btn(armed === key ? 'Tap again to break it down' : 'Break it down', `gives ${1 + it.r * 2} Wickdust`, () => { if (it.r >= 2 && (armed !== key || performance.now() - armedAt < 700)) { if (armed === key) return; armed = key; armedAt = performance.now(); again(); focusOn('[data-act=break]'); return; } armed = ''; s.gear.bag.splice(i, 1); m.dust += 1 + it.r * 2; keep(); sfx('pick'); back(); }));
    if (where === 'bag') last[0].dataset.act = 'break'; rows.push(last);
    show(itemName(it), lines, rows); sheet.querySelector('h2').style.color = TIERS[it.r][1]; P.hp = Math.min(P.hp, maxLife()); }
  /* the Gear screen: what you wear, the bag, and the workbench */
  B.gear = (back, tabs) => { const s = S(), again = () => B.gear(back, tabs), rows = tabs ? [tabs] : [], t = B.sum(); armed = '';
    const lines = ['Monsters drop gear. Brighter colours carry more powers. Tap a piece to wear it or change it.', matsLine()];
    const tot = Object.keys(STATS).filter(k => t[k]).map(k => STATS[k][2](t[k])); if (tot.length) lines.push('From gear and the Web: ' + tot.join(' \u00b7 '));
    rows.push(Object.keys(SLOTS).map(k => { const it = s.gear.on[k]; if (it) return itemBtn(it, 'wearing \u00b7 ' + itemText(it), () => itemScreen('on', k, again), 'on' + k); const b = btn(SLOTS[k], 'empty', () => {}, 'pick'); b.disabled = true; return b; }));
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
  B.web = tabs => { const s = S(), again = keepSel => { const y = sheet.scrollTop, w0 = sheet.querySelector('.webwrap'), x = w0 ? w0.scrollLeft : 0; B.web(tabs); if (keepSel) focusOn(`[data-w=${keepSel}]`); const w1 = sheet.querySelector('.webwrap'); if (w1) w1.scrollLeft = x; sheet.scrollTop = y; }, left = B.points() - B.spent(), can = k => !s.web[k] && k !== 'wick' && left > 0 && WEB[k].to.some(t => t === 'wick' || s.web[t]);
    show('Wickdelve', [`The Lantern Web. Each level and each kind of guardian you beat gives one light. Lights to place: ${left} (placed ${B.spent()} of ${Object.keys(WEB).length - 1}).`], [tabs]);
    const card = sheet.querySelector('.card'), NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), board = el('div', { className: 'web' }), wrap = el('div', { className: 'webwrap' }, [board]); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('aria-hidden', 'true'); board.append(svg);
    const lit = k => k === 'wick' || s.web[k], done = {}; for (const k of Object.keys(WEB)) for (const t of WEB[k].to) { const id = k < t ? k + t : t + k; if (done[id]) continue; done[id] = 1; const l = document.createElementNS(NS, 'line'); l.setAttribute('x1', WEB[k].x); l.setAttribute('y1', WEB[k].y); l.setAttribute('x2', WEB[t].x); l.setAttribute('y2', WEB[t].y); l.setAttribute('class', lit(k) && lit(t) ? 'on' : ''); svg.append(l); }
    const info = el('p', { className: 'webinfo' }), take = btn('Place a light here', '', () => { if (chosen && can(chosen)) { s.web[chosen] = true; dirty(); keep(); sfx('level'); again(chosen); } }, 'main'), say = () => { const n = WEB[chosen]; info.textContent = !n ? 'Tap a light to see what it does. White-ringed lights can be placed now. Red arm: hit harder. Gold arm: move, find and earn more. Blue arm: live longer.' : chosen === 'wick' ? 'The Wick: where every path begins.' : `${n.name ? n.name + ': ' : ''}${sumText(n.add)}.${s.web[chosen] ? ' Lit.' : can(chosen) ? '' : left > 0 ? ' Light one next to it first.' : ' No lights left to place.'}`; take.disabled = !(chosen && can(chosen)); };
    for (const k of Object.keys(WEB)) { const n = WEB[k], b = el('button', { type: 'button', className: `node a${n.arm} b${n.big}${lit(k) ? ' lit' : can(k) ? ' can' : ''}` }); b.textContent = k === 'wick' ? '' : GLYPH[Object.keys(n.add).sort((p, q) => n.add[q] / STATS[q][1] - n.add[p] / STATS[p][1])[0]] || ''; b.style.left = n.x + '%'; b.style.top = n.y + '%'; b.dataset.w = k; if (k !== 'wick') { const top = Object.keys(n.add).sort((p, q) => n.add[q] / STATS[q][1] - n.add[p] / STATS[p][1])[0], t = el('span', { className: 'wlab' + (n.big ? ' big' : '') }); t.textContent = n.name || SHORT[top] || ''; t.style.left = n.x + '%'; t.style.top = n.y + '%'; t.style.setProperty('--d', (n.big === 2 ? 5.9 : n.big ? 5 : 4) + 'cqw'); board.append(t); } b.setAttribute('aria-label', (n.name || sumText(n.add) || 'The Wick') + (lit(k) ? ', lit' : '')); b.setAttribute('aria-pressed', String(chosen === k));
      b.addEventListener('click', () => { if (chosen === k && can(k)) { take.click(); return; } chosen = k; for (const q of board.querySelectorAll('.node')) q.setAttribute('aria-pressed', String(q.dataset.w === k)); say(); }); board.append(b); }
    for (const [t, a, cls] of [['MIGHT', -90, 'am'], ['WITS', 30, 'aw'], ['GUARD', 150, 'ag']]) { const h = el('span', { className: 'warm ' + cls }); h.textContent = t; h.style.left = 50 + Math.cos(a * Math.PI / 180) * 22 + (a === -90 ? 14 : 0) + '%'; h.style.top = 50 + Math.sin(a * Math.PI / 180) * 22 + (a === -90 ? 0 : 7) + '%'; board.append(h); }   /* the three arms are named on the board */
    const reset = btn('Take back every light', 'free, as often as you like', () => { s.web = {}; chosen = ''; dirty(); keep(); sfx('pick'); P.hp = Math.min(P.hp, maxLife()); again(); }); reset.disabled = !B.spent();
    card.append(el('div', { className: 'webbar' }, [info, el('div', { className: 'row' }, [take, reset])]), wrap); wrap.scrollLeft = (wrap.scrollWidth - wrap.clientWidth) / 2; say(); };
  return B;
}
export const BUILD_CSS = `
.card button.gear{flex:1 1 150px;font-size:15px}.card button.gear small{color:#d6e3e7}
.webwrap{overflow:auto;max-width:100%}@media(max-width:900px){.web{min-width:780px!important}}.wlab{position:absolute;transform:translate(-50%,var(--d));font-size:1.55cqw;line-height:1;color:#b9c6c9;white-space:nowrap;pointer-events:none;text-shadow:0 1px 2px #000,0 0 4px #000}.wlab.big{color:#ffe2a0;font-weight:700;font-size:1.7cqw}.warm{position:absolute;transform:translate(-50%,-50%);font:700 2.3cqw Georgia,serif;letter-spacing:.2em;pointer-events:none;opacity:.8}.warm.am{color:#ff9a7a}.warm.aw{color:#ffd95a}.warm.ag{color:#8fd0ff}.web{container-type:inline-size;position:relative;width:100%;min-width:620px;aspect-ratio:1/1;margin:0 auto}
.web svg{position:absolute;inset:0;width:100%;height:100%}.web line{stroke:#3a4a52;stroke-width:.7}.web line.on{stroke:#ffcf6b;stroke-width:1.1}
.card .web button.node{position:absolute;transform:translate(-50%,-50%);min-height:0;width:6.2%;height:6.2%;padding:0;border-radius:50%;border:2px solid #56686f;background:#141d22;color:#9fb2b9;font-size:12px;font-size:2.5cqw;line-height:1;font-weight:700;display:grid;place-items:center}
.card .web button.node.b1{width:8%;height:8%}.card .web button.node.b2{width:9.8%;height:9.8%;border-radius:22%}
.card .web button.node.am{border-color:#8a4a3c}.card .web button.node.ag{border-color:#3f6f8a}.card .web button.node.aw{border-color:#8a7a3c}
.card .web button.node.can{border-color:#fff;box-shadow:0 0 0 3px rgba(255,255,255,.18)}
.card .web button.node.lit{background:#ffcf6b;border-color:#fff3c8;color:#1a1408}.card .web button.node.can{color:#fff}.card .web button.node.b2{font-size:3.6cqw}.card .web button.node.lit.am{background:#ff8a6a}.card .web button.node.lit.ag{background:#7fc4ff}.card .web button.node.lit.aw{background:#ffd95a}
.card .web button.node[aria-pressed=true]{outline:3px solid #9ff5d0;outline-offset:2px}
.webbar{position:sticky;top:0;z-index:2;display:grid;gap:8px;padding:8px 6px;border-radius:14px;background:rgba(8,12,18,.94)}.webinfo{min-height:2.6em}.card .webbar button{min-height:44px;padding:6px 16px;font-size:15px}`;
