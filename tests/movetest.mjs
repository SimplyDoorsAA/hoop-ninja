// The one-file move of every game's saves (move.js).   node tests/movetest.mjs
import fs from 'fs'; import vm from 'vm';
const g = { JSON, Object, Array, Date, Error }; g.globalThis = g; vm.runInNewContext(fs.readFileSync(new URL('../move.js', import.meta.url), 'utf8'), g); const M = g.HG_move;
let bad = 0; const ok = (c, n) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
const house = JSON.stringify({ v: 2, order: ['pa', 'pb'], profiles: { pa: { id: 'pa', name: 'TANER', t: 100, dojo: { coins: 900 } }, pb: { id: 'pb', name: 'ELA', t: 90, dojo: { coins: 20 } }, pd: { deleted: true } } });
const old = { 'hoopninja-household': house, 'hoopninja-current': 'pa', 'hoopninja-muted': '1', 'lanternfall_save_v1': JSON.stringify({ hero: { name: 'Mira' }, level: 7, best: 12 }), 'lanternfall_feats_v1': '{"a":1}',
  'wickdelve_save_v1': JSON.stringify({ level: 9, best: 14, epics: { x: true } }), 'other-site-key': 'secret', 'hoopninja-bad key': 'x' };
const f = M.make(old, new Date('2026-12-23T10:00:00Z'));
ok(M.fileName(new Date(2026, 11, 23)) === 'heat-games-saves-2026-12-23.json', 'file name has the date');
ok(f.has.length === 3 && f.count === 6 && !f.text.includes('secret'), 'the file holds all three games and nothing else on the device');
let r = M.read(f.text);
ok(!r.error && Object.keys(r.keys).length === 6 && r.made === '2026-12-23T10:00:00.000Z', 'reads its own file');
for (const [t, n] of [['', 'empty'], ['{', 'broken'], ['[]', 'a list'], ['{"app":"heat-games","kind":"saves","keys":[]}', 'keys as a list'], ['x'.repeat(6000001), 'a huge file'], [JSON.stringify({ app: 'hoop-ninja', household: {} }), 'a Hoop Ninja backup']])
  ok(!!M.read(t).error, 'refuses ' + n);
r = M.read(JSON.stringify({ app: 'heat-games', kind: 'saves', keys: { '__proto__x': 'a', 'evil': 'b', 'wickdelve_save_v1': 5, 'lanternfall_ok': 'c' } }));
ok(Object.keys(r.keys).join() === 'lanternfall_ok', 'takes only the games\' own keys, as text');
const store = init => { const m = new Map(Object.entries(init)); return { m, full: false, getItem: k => m.has(k) ? m.get(k) : null, setItem(k, v) { if (this.full && k.startsWith('wick')) throw new Error('full'); m.set(k, v); }, removeItem: k => m.delete(k), all: () => Object.fromEntries(m) }; };
// a brand-new icon: everything comes over exactly
let s = store({}), p = M.plan(s.all(), M.read(f.text).keys);
ok(p.brought === 3 && M.apply(s, p.set), 'a new icon takes all three games');
ok(['hoopninja-household', 'hoopninja-current', 'hoopninja-muted', 'lanternfall_save_v1', 'lanternfall_feats_v1', 'wickdelve_save_v1'].every(k => s.getItem(k) === old[k]) && s.m.size === 6, 'every save is letter-for-letter the same');
p = M.plan(s.all(), M.read(f.text).keys);
ok(p.brought === 0 && p.lines.every(l => /already here/.test(l) || /^(Wicked Guide|Wickdelve V2|Stay Down, Wren): nothing in the file\.$/.test(l)), 'loading the same file twice changes nothing');
// an icon that opened Hoop Ninja once (blank household) and has a different Wickdelve hero
const blank = JSON.stringify({ v: 2, order: ['x'], profiles: { x: { id: 'x', blank: true, t: 0, dojo: {} } } }), mineW = JSON.stringify({ level: 30, best: 40 });
s = store({ 'hoopninja-household': blank, 'wickdelve_save_v1': mineW, 'wickdelve_save_v1_x': 'keep' }); p = M.plan(s.all(), M.read(f.text).keys);
ok(p.brought === 2 && M.apply(s, p.set) && s.getItem('hoopninja-household') === house && s.getItem('lanternfall_save_v1') === old.lanternfall_save_v1, 'an empty starter makes way');
ok(s.getItem('wickdelve_save_v1') === mineW && s.getItem('wickdelve_save_v1_x') === 'keep' && p.lines.some(l => /Wickdelve: NOT changed/.test(l)), 'a game with a player here is never replaced, and it says so');
// a file with only one game
p = M.plan({}, M.read(M.make({ 'wickdelve_save_v1': old.wickdelve_save_v1 }).text).keys);
ok(p.brought === 1 && Object.keys(p.set).join() === 'wickdelve_save_v1' && p.lines.filter(l => /nothing in the file/.test(l)).length === 5, 'a file with one game brings one game');
// Wickdelve and Wickdelve V2 are two games with two saves
{ const two = JSON.stringify({ v: 1, lvl: 4, bag: [{ id: 'watchsword' }] }), tf = M.make({ 'wickdelve2_save_v1': two, 'wickdelve2_options_v1': '{}' });
  ok(tf.has.join() === 'Wickdelve V2 (level 4)', 'V2 is in the file by its own name');
  let q = M.plan({ 'wickdelve_save_v1': mineW }, M.read(tf.text).keys); ok(q.brought === 1 && q.set['wickdelve2_save_v1'] === two && !('wickdelve_save_v1' in q.set), 'V2 comes over and leaves the first Wickdelve alone');
  q = M.plan({ 'wickdelve2_save_v1': JSON.stringify({ lvl: 9, bag: [] }) }, M.read(tf.text).keys); ok(q.brought === 0 && /V2: NOT changed/.test(q.lines.join()), 'a V2 game already here is never replaced'); }
// Stay Down, Wren is a game of its own beside Wickdelve V2
{ const w = JSON.stringify({ v: 1, lvl: 3, bag: [] }), v2 = JSON.stringify({ v: 1, lvl: 9, bag: [] }), wf = M.make({ 'staydownwrenlook_save_v1': w, 'staydownwrenlook_options_v1': '{}', 'staydownwrenlook_save_v1_old1': w });
  ok(wf.has.join() === 'Stay Down, Wren (level 3)' && wf.count === 3, 'Wren is in the file by his own name, older games too');
  let q = M.plan({ 'wickdelve2_save_v1': v2 }, M.read(wf.text).keys); ok(q.brought === 1 && q.set['staydownwrenlook_save_v1'] === w && !('wickdelve2_save_v1' in q.set), 'Wren comes over and leaves Wickdelve V2 alone');
  q = M.plan({ 'staydownwrenlook_save_v1': v2 }, M.read(wf.text).keys); ok(q.brought === 0 && /Wren: NOT changed/.test(q.lines.join()), 'a Wren game already here is never replaced'); }
// the device fills up part-way: all back as it was
s = store({ 'hoopninja-household': blank }); s.full = true; p = M.plan(s.all(), M.read(f.text).keys);
ok(M.apply(s, p.set) === false && s.getItem('hoopninja-household') === blank && s.m.size === 1, 'a full device: nothing changed');
// the No Rest for the Wicked guide: ticks and notes travel too, and never replace what is here
const gd = JSON.stringify({ v: 1, done: { 'sac1-axe': 1, 'boss-warrick': 1 }, notes: 'x' }), gf = M.make({ 'nrftwguide_v1': gd });
ok(gf.has.join() === 'Wicked Guide (2 ticks)', 'the guide is in the file'); p = M.plan({}, M.read(gf.text).keys); ok(p.brought === 1 && p.set['nrftwguide_v1'] === gd, 'the guide comes over whole');
p = M.plan({ 'nrftwguide_v1': JSON.stringify({ done: { a: 1 } }) }, M.read(gf.text).keys); ok(p.brought === 0 && /NOT changed/.test(p.lines.join()), 'ticks already here are kept');
ok(M.plan({ 'nrftwguide_v1': JSON.stringify({ done: {}, notes: '' }) }, M.read(gf.text).keys).brought === 1, 'an empty guide makes way');
process.exit(bad ? 1 : 0);
