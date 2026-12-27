// Saved games: every older kind of save loads with nothing lost, and damaged ones load without a crash and without wiping what was fine.
// Plain node, no browser:  node tests/wickdelve/saves.mjs
import fs from 'fs'; import os from 'os'; import path from 'path';
async function loader(dir) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-saves-'));
  for (const f of fs.readdirSync(dir)) if (f.endsWith('.js')) fs.copyFileSync(path.join(dir, f), path.join(tmp, f));
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  let src = fs.readFileSync(path.join(tmp, 'run.js'), 'utf8'); const mark = '  /* what still lies on the ground is saved as well';
  if (src.split(mark).length !== 2) throw new Error('run.js: the place where the save has been read was not found once (the test needs updating)');
  src = src.replace(mark, '  if (g.__load) return { save, locked, canSave };\n' + mark); fs.writeFileSync(path.join(tmp, 'run.js'), src);
  const store = { raw: null, blocked: false };
  globalThis.localStorage = { getItem: () => { if (store.blocked) throw new Error('blocked'); return store.raw; }, setItem: () => { throw new Error('the load must not write'); }, removeItem: () => { throw new Error('the load must not remove'); } };
  const node = () => ({ append() {}, setAttribute() {}, style: {} }); globalThis.document = { createElement: node, head: node(), body: node(), getElementById: () => node() };
  const run = await import(path.join(tmp, 'run.js')), build = await import(path.join(tmp, 'build.js')), gems = await import(path.join(tmp, 'gems.js')), quests = await import(path.join(tmp, 'quests.js')), feats = await import(path.join(tmp, 'feats.js')), items = await import(path.join(tmp, 'items.js')), elements = await import(path.join(tmp, 'elements.js'));
  const load = (raw, blocked = false) => { store.raw = raw; store.blocked = blocked; return run.makeRun({ __load: true }); };
  return { load, run, build, gems, quests, feats, items, elements, done: () => fs.rmSync(tmp, { recursive: true, force: true }) };
}
function eras(L) {
  const { makeItem, makeArm, WEB } = L.build, { CORES, SUPPORTS } = L.gems, { TASKS } = L.quests, { FEATS } = L.feats, { makeBrand } = L.elements;
  const e1 = { v: 1, level: 12, xp: 30, best: 9, gate: 6, glints: 400, rank: 3, diff: 'normal', beaten: { mud: 40, mire: 1 }, kills: 300 };
  const e2 = { v: 1, level: 16, xp: 5, best: 12, gate: 11, glints: 310, rank: 5, diff: 'gentle', kills: 150, mute: true, art: 'ward', beaten: { mire: 2, warden: 1, mud: 40, frog: 9 }, hero: 1, cls: 'archer', outfit: 'dusk', own: { fit_dusk: 1, pouch: 1 }, tree: { blows: 2, tough: 5, hide: 1, hands: 3 }, feats: { step: true, f10: true }, calm: true, daily: { day: '2026-01-03', best: 3, paid: true, streak: 4, last: '2026-01-03' }, featPaid: 2, pad: { at: { swing: [0.9, 0.8, 1.2] }, atP: {}, alpha: 0.7, fixed: true } };
  const e3 = { ...e2, level: 22, best: 21, gate: 21, beaten: { mire: 3, warden: 2, bell: 1, eel: 1, mud: 200, moth: 80, shell: 12 }, epics: { emberheart: true, fang: true, giant: true, stride: true }, wear: { charm: 'emberheart', ring: 'giant', relic: 'stride' },
    gear: { on: { cap: { s: 'cap', r: 1, l: 9, a: [['life', 7], ['dmg', 2]] }, boots: { s: 'boots', r: 3, l: 21, a: [['speed', 3], ['dash', 6], ['life', 9], ['find', 5]] } }, bag: [{ s: 'coat', r: 0, l: 3, a: [['less', 1]] }, { s: 'grips', r: 2, l: 15, a: [['crit', 2], ['haste', 2], ['boss', 6]], k: 1 }, { s: 'cap', r: 1, l: 20, a: [['xp', 6], ['glint', 7]], j: 1 }] },
    mats: { dust: 37, shuffle: 2, kindle: 1 }, motes: { kindle: true, arc: true, heavy: true, sip: true }, sock: { attack: ['kindle', null, null], special: ['arc', 'sip', null], art: ['heavy', null] }, web: { mt0: true, mt1: true, mt2: true, mn: true, gt0: true, gt1: true, mi0: true }, b19: true, arts: { skyfall: true, bloom: true }, art: 'skyfall', twists: ['shells', 'dry'] };
  const e4 = { ...e3, cls: 'mage', rods: { frost: true, gloom: true }, flask: { n: 4 }, bounty: { k: 'mud', n: 5, at: 120, pay: 60 }, cam: { at: {}, atP: {}, v2: { at: { dist: 5, left: true }, atP: {} } },
    gems: { v: 1, own: { full: { l: 2, r: 0, n: 1 }, cast: { l: 1, r: 0, n: 0 }, long: { l: 1, r: 0, n: 0 }, held: { l: 5, r: 1, n: 0 }, star: { l: 4, r: 2, n: 2 }, grave: { l: 1, r: 0, n: 0 }, split: { l: 3, r: 1, n: 0 }, kindle: { l: 1, r: 0, n: 0 }, arc: { l: 2, r: 0, n: 0 }, heavy: { l: 1, r: 0, n: 0 }, sip: { l: 1, r: 3, n: 4 } }, core: { sword: 'grave', axes: 'cast', bow: 'long', rod: 'star' }, sup: ['arc', 'split', 'sip', null], pick: { rod: true, sword: true }, gift: true },
    sock: { attack: ['kindle', null, null], special: ['arc', null, 'sip'], art: ['heavy', null] },
    arsenal: { on: { rod: { t: 'rod', r: 2, l: 20, a: [['dmg', 19], ['haste', 3], ['crit', 2]], b: 1 } }, bag: [{ t: 'sword', r: 0, l: 5, a: [['dmg', 11]], b: 0, n: 1 }] }, elites: { mud: 3, shell: 1 } };
  // the richest: everything the game can hold, at the top
  const best = 62, it = (r, s) => { const o = makeItem(best, r, s); return o; }, bag = []; for (let i = 0; i < 40; i++) { const o = it(i % 4); if (i % 7 === 0) o.k = 1; if (i % 9 === 0) o.j = 1; if (i % 5 === 0) o.n = 1; if (o.j && o.k) delete o.j; bag.push(o); }
  const abag = []; for (let i = 0; i < 20; i++) abag.push(makeArm(best - i, i % 4));
  const own = {}; for (const id of [...Object.keys(CORES), ...Object.keys(SUPPORTS)]) own[id] = { l: 10, r: 3, n: 7 }; own.grave = { l: 10, r: 3, n: 99 }; own.split = { l: 7, r: 2, n: 3 };
  const web = {}; for (const k of Object.keys(WEB)) if (k !== 'wick') web[k] = true;   // 51 lights for level 40 + 10 guardians + 1
  const bands = {}; for (let b = 0; b <= 12; b++) bands[b] = 1;
  const full = (bits) => Object.fromEntries(Object.keys(bands).map(b => [b, bits]));
  const rich = { v: 1, mute: false, music: false, level: 40, xp: 0, best, gate: 61, glints: 254321, rank: 10, diff: 'hard', kills: 48211,
    beaten: Object.fromEntries('mud moth frog puff shell tick chant soot dig twin mire warden bell eel dim bellows wright astro pilgrim tide'.split(' ').map((q, i) => [q, 900 - i * 40])),
    art: 'cinder', hero: 1, cls: 'reaver', outfit: 'shadow', own: { fit_moss: 1, fit_ember: 1, fit_dusk: 1, fit_frost: 1, fit_gold: 1, fit_shadow: 1, pouch: 1 }, tree: { blows: 3, finisher: 3, tough: 5, hide: 3, wind: 1, hands: 3, pockets: 3, scholar: 3 },
    feats: Object.fromEntries(FEATS.map(f => [f.id, true])), pad: { at: { swing: [0.88, 0.8, 1.3], stick: [0.12, 0.78, 1.1] }, atP: { dash: [0.8, 0.9, 0.9] }, alpha: 0.6, fixed: true }, calm: true, daily: { day: '2026-12-24', best: 5, paid: true, streak: 31, last: '2026-12-24' }, featPaid: FEATS.length,
    epics: { emberheart: true, moonveil: true, quickwick: true, cinderbloom: true, fang: true, twinspark: true, gale: true, giant: true, stride: true, purse: true, idol: true, horn: true }, wear: { charm: 'moonveil', ring: 'twinspark', relic: 'horn' },
    gear: { on: { cap: it(3, 'cap'), coat: it(3, 'coat'), grips: it(3, 'grips'), boots: it(2, 'boots') }, bag }, mats: { dust: 1234, shuffle: 17, kindle: 9 },
    motes: { kindle: true, rime: true, arc: true, heavy: true, sip: true, echo: true, burst: true, gilt: true, gust: true, keen: true }, sock: { attack: ['kindle', 'rime', 'gilt'], special: ['heavy', null, 'echo'], art: ['burst', 'gust'] }, web, b19: true,
    arts: { skyfall: true, gale: true, frost: true, cinder: true, bloom: true }, twists: ['shells', 'claws', 'dry', 'pack'], flask: { n: 5 }, bounty: { k: 'twin', n: 7, at: 880, pay: 240 }, rods: { frost: true, ember: true, storm: true, gloom: true },
    cam: { at: {}, atP: {}, v2: { at: { dist: 6, pitch: 20, left: true, hold: false }, atP: { dist: 7 } } },
    gems: { v: 1, own, core: { sword: 'answer', axes: 'red', bow: 'siege', rod: 'wraith' }, sup: ['heavy', 'quake', 'echo', 'thirst'], pick: { sword: true, axes: true, bow: true, rod: true }, gift: true },
    arsenal: { on: { sword: makeArm(best, 3, 'sword'), axes: makeArm(best, 3, 'axes'), bow: makeArm(best, 2, 'bow'), rod: makeArm(best, 3, 'rod') }, bag: abag }, elites: { mud: 31, moth: 12, frog: 9, shell: 22, twin: 4 },
    land: { old: 20, at: [12, 3], lit: full(30), seen: full(1073741823), given: full(4095), bless: { coals: 3, tallow: 3, wax: 2, swift: 2, coin: 1 }, gifts: 4, gates: { 0: 3, 5: 1, 12: 7 }, fell: { b: 12, x: -20.5, z: 88, bless: { coals: 2, swift: 1 }, gifts: 1, given: { 12: 9 } }, loot: { 58: 1798000000000, 61: 1798000001000 }, finds: full(1023), walked: bands, wide: 1, marks: full(3) },
    tasks: { on: { v4: { b: 5, n: 0 }, m1: { b: 6, n: 5 } }, done: TASKS.map(t => t.id).filter(id => id !== 'v4' && id !== 'm1'), track: 'm1' },
    brands: { on: makeBrand(best, 3, 'fire'), bag: Array.from({ length: 12 }, (_, i) => makeBrand(best - i, i % 4)), seen: true, met: true },
    hoard: [it(3), makeArm(best, 2)], loose: [['siege', 2], ['thirst', 0]],
    story: { open: true, new: false, falls: 41, read: ['keep', 'mire', 'cart', 'ferry', 'warden', 'bell'] } };
  rich.sets = [0, 0, 0, 0, 0];
  return { e1, e2, e3, e4, rich };
}

const L = await loader(new URL('../../wickdelve', import.meta.url).pathname), E = eras(L); let bad = 0;
const ok = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + JSON.stringify(x).slice(0, 600))); if (!c) bad++; };
const J = JSON.stringify, lost = (a, b, p = '', out = []) => { if (a && typeof a === 'object') { if (!b || typeof b !== 'object') { out.push(p + ' gone'); return out; } for (const k of Object.keys(a)) lost(a[k], b[k], p + '.' + k, out); } else if (a !== b) out.push(`${p}: ${J(a)} -> ${J(b)}`); return out; };
// 1 every era: all that was saved is still there, and reading it a second time changes nothing more
for (const [n, s] of Object.entries(E)) { const r = L.load(J(s)), d = lost(s, r.save).filter(q => !/^\.sets\./.test(q));   /* the list of set pieces ever found only grows */
  ok(`${n}: loads, nothing lost`, r.locked === '' && r.canSave && !d.length, d); ok(`${n}: reading it again changes nothing`, J(L.load(J(r.save)).save) === J(r.save)); }
{ const s = L.load(J(E.e1)).save; ok('oldest save: keeps all four rods, starts at its farthest land', Object.keys(s.rods).length === 4 && s.land.at[0] === 1 && s.land.old === 9, [s.rods, s.land]); }
{ const s = L.load(J(E.e3)).save; ok('save from before gems: Motes become support gems in the same sockets', J(s.gems.sup) === J(['arc', 'sip', null, null]) && ['kindle', 'arc', 'heavy', 'sip'].every(k => s.gems.own[k]) && J(s.sock.attack) === J(['kindle', null, null]), [s.gems, s.sock]); }
{ const s = L.load(J(E.rich)).save; ok('rich save: 40 pieces in the bag, 20 weapons, 12 brands, 51 lights, all gems, 22 errands done', s.gear.bag.length === 40 && s.arsenal.bag.length === 20 && s.brands.bag.length === 12 && Object.keys(s.web).length === 51 && Object.keys(s.gems.own).length === Object.keys(L.gems.CORES).length + Object.keys(L.gems.SUPPORTS).length && s.tasks.done.length === 22 && s.level === 40 && s.glints === 254321); }
for (const f of [null, 'x', [], { b: 1 }, { b: 99, x: 1, z: 1, gifts: 1 }, { b: 1, x: null, z: 2, gifts: 1 }, { b: 1, x: 3, z: 2, bless: { nope: 4, constructor: 2 }, gifts: 0 }]) ok('a mark that makes no sense is dropped, the rest stays: ' + J(f), (r => !r.land.fell && r.land.gifts === 4 && r.glints === E.rich.glints)(L.load(J({ ...E.rich, land: { ...E.rich.land, fell: f } })).save));
// the story: older heroes are not sent back to the grave, what lies behind them can be read, and nonsense is dropped
{ const f = L.load(J({ v: 1, made: true })).save.story, o = L.load(J(E.e3)).save.story, r = L.load(J(E.rich)).save.story; ok('story: a new hero has not seen the opening, an older one is offered it once', !f.open && !f.new && !f.read.length && o.open && o.new && o.read.includes('mire') && o.read.includes('eel') && !o.read.includes('dim'), [f, o]); ok('story: pages, falls and the opening are kept', r.open && !r.new && r.falls === 41 && r.read.length === 6, r);
  for (const x of ['x', [], 7, { read: 'mire', falls: -3 }, { read: ['nope', 'mire', 'mire', 5], falls: 1e99, open: 'yes' }]) { const q = L.load(J({ ...E.rich, story: x })).save; ok('story: nonsense is dropped, the rest stays: ' + J(x), Array.isArray(q.story.read) && q.story.read.every(i => typeof i === 'string' && i !== 'nope') && new Set(q.story.read).size === q.story.read.length && q.story.falls >= 0 && q.glints === E.rich.glints, q.story); } }
// 2 sockets open at the stated levels
for (const [lv, want] of [[2, 0], [3, 1], [8, 1], [9, 2], [14, 2], [15, 3], [21, 3], [22, 4]]) { const s = L.load(J({ ...E.rich, level: lv, web: {} })).save; ok(`level ${lv}: ${want} support sockets hold their gem`, s.gems.sup.filter(Boolean).length === want, s.gems.sup); }
// 3 a find from any mile of the farthest land reached keeps its level and numbers
{ const s = { v: 1, level: 9, best: 5, gate: 6, kills: 90, beaten: { mire: 1 }, gear: { on: { cap: { s: 'cap', r: 2, l: 9, a: [['life', 7], ['dmg', 2], ['xp', 5]], w: ['phys', 34], b: 1 } }, bag: [] }, arsenal: { on: { sword: { t: 'sword', r: 3, l: 10, a: [['dmg', 23], ['haste', 3], ['crit', 2], ['life', 8]], b: 0 } }, bag: [] }, brands: { on: { t: 'fire', r: 3, l: 10, v: 25 }, bag: [] } }, r = L.load(J(s)).save;
  ok('finds from ahead of the farthest mile are not weakened', !lost(s.gear, r.gear).length && !lost(s.arsenal, r.arsenal).length && !lost(s.brands.on, r.brands.on).length, [r.gear.on.cap, r.arsenal.on.sword, r.brands.on]); }
// 4 what cannot be read is left alone, never replaced
for (const [n, raw] of [['not JSON', '{"v":1,"level":12'], ['5 MB of junk', 'x'.repeat(5e6)], ['the word null', 'null'], ['a list', '[1,2]'], ['a number', '7'], ['a newer version', '{"v":2,"level":30}'], ['no version', '{"level":30}']]) { const r = L.load(raw); ok(`unreadable (${n}): held back, not replaced`, r.locked === 'unread', r.locked); }
{ const r = L.load(null); ok('no save: a fresh game', r.locked === '' && r.save.level === 1 && r.canSave); const b = L.load('{}', true); ok('storage blocked: plays on without saving', b.locked === '' && b.canSave === false && b.save.level === 1); }
{ const r = L.load(J({ ...E.rich, junk: 'y'.repeat(5e6), more: { deep: [1, { a: null }] } })); ok('a save carrying 5 MB of unknown extras still loads whole', r.locked === '' && !lost(E.rich, r.save).filter(q => !/^\.sets\./.test(q)).length); }
// 5 damage: each field in turn is replaced by each kind of junk. It must load, must settle, and must leave every other field as it was (but for the few that hang on the damaged one)
{ const base = J(E.rich), clean = L.load(base).save, JUNK = [null, 'x', 'NaN', -1, -1e308, 1e308, 1.5, 0, '', [], {}, [1, 2], true, false, { a: { b: {} } }, [[[]]], '__proto__', 'constructor', { length: 5 }, '9'.repeat(400), [null], { toString: 1 }, { valueOf: 'x', toString: null }];
  const HANGS = { level: ['gems', 'sock', 'web', 'art', 'xp'], best: ['gate', 'gear', 'land', 'arsenal', 'brands', 'hoard', 'sets'], gate: ['land'], beaten: ['web', 'bounty'], own: ['outfit'], epics: ['wear'], gear: ['sets'], motes: ['gems', 'sock'], sock: ['gems'], arts: ['art'], kills: [], glints: [] };
  const paths = [], walk = (o, p, wide) => { if (p.length) paths.push(p); if (o && typeof o === 'object') for (const k of Object.keys(o).slice(0, p.length ? wide : 999)) walk(o[k], p.concat(k), wide); }; walk(E.rich, [], 3);
  let n = 0; const threw = [], locked = [], spread = [], unsettled = [];
  for (const p of paths) for (const j of JUNK) { const s = JSON.parse(base); let o = s; for (const k of p.slice(0, -1)) o = o[k]; o[p[p.length - 1]] = j; n++; let r; const at = p.join('.') + ' = ' + J(j).slice(0, 24);
    try { r = L.load(J(s)); } catch (e) { threw.push(at + ' ' + e.message); continue; } if (r.locked) { if (p[0] !== 'v') locked.push(at); continue; }
    for (const k of Object.keys(clean)) if (k !== p[0] && !(HANGS[p[0]] || []).includes(k) && J(r.save[k]) !== J(clean[k])) spread.push(at + ' changed ' + k);
    const twice = L.load(J(L.load(J(r.save)).save)).save; if (J(twice) !== J(L.load(J(r.save)).save)) unsettled.push(at); }
  ok(`damage: ${n} damaged saves all load`, !threw.length && !locked.length, threw.concat(locked).slice(0, 8)); ok('damage: one bad field does not wipe the others', !spread.length, spread.slice(0, 8)); ok('damage: a repaired save stays as it is', !unsettled.length, unsettled.slice(0, 8));
  // and every single spot in the save, with the values most likely to trip a number
  const all = []; walk2(E.rich, []); function walk2(o, p) { if (p.length) all.push(p); if (o && typeof o === 'object') for (const k of Object.keys(o)) walk2(o[k], p.concat(k)); } let m = 0; const t2 = [];
  for (const p of all) for (const j of [{ toString: 1 }, 'x', null, -5, 1e300, []]) { const s = JSON.parse(base); let o = s; for (const k of p.slice(0, -1)) o = o[k]; o[p[p.length - 1]] = j; m++; try { L.load(J(s)); } catch (e) { t2.push(p.join('.') + ' ' + e.message); } }
  ok(`damage: ${m} more, one for every spot in a rich save, none crashes`, !t2.length, t2.slice(0, 8)); }
// 6 numbers out of range are brought back in, never to NaN
{ const s = L.load(J({ v: 1, level: 99, xp: 1e9, best: 1e12, gate: 1e12, glints: -50, rank: 9999, kills: -3, flask: { n: 99 }, mats: { dust: -9, shuffle: 1e99, kindle: 'many' }, featPaid: 1e9, gems: { own: { full: { l: 99, r: 9, n: 1e6 } } }, daily: { streak: -4, best: 1e99, day: '2026-13-45', last: 'yesterday' } })).save;
  ok('out of range numbers are clamped', s.level === 40 && s.xp >= 0 && s.xp < 6040 && s.best === 9999 && s.gate === 9996 && s.glints === 0 && s.rank === 200 && s.kills === 0 && s.flask.n === 5 && s.mats.dust === 0 && s.mats.shuffle === 9999 && s.mats.kindle === 0 && s.gems.own.full.l === 10 && s.gems.own.full.r === 3 && s.gems.own.full.n === 99 && s.daily.streak === 0 && s.daily.last === '' && !/NaN|null,"xp"/.test(J(s)), s); }
L.done(); console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
