// The backup file helpers (tools/backup.js), with the game's own merge taken from a built index.html.
// node tests/backuptest.mjs [BUILT_INDEX_HTML]
import fs from 'fs'; import vm from 'vm';
const w = {}; vm.runInNewContext(fs.readFileSync(new URL('../tools/backup.js', import.meta.url), 'utf8'), { window: w, JSON, Number, Object, Array, Date });
let bad = 0; const ok = (c, n) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
const house = { v: 2, order: ['pa', 'pb', 'pdel', 'pblank'], profiles: {
  pa: { id: 'pa', name: 'TANER', t: 100, dojo: { coins: 900, chapter: 3 }, best: 50 },
  pb: { id: 'pb', name: 'ELA', t: 90, dojo: { coins: 20 } },
  pdel: { id: 'pdel', deleted: true, t: 999 },
  pblank: { id: 'pblank', blank: true, t: 0, dojo: {} } } };
const file = w.HN_makeBackup(house, 'root', new Date('2026-12-21T10:00:00Z'));
ok(w.HN_backupName(new Date(2026, 11, 21)) === 'hoop-ninja-backup-2026-12-21.json', 'file name has the date');
let r = w.HN_parseBackup(file);
ok(!r.error && r.count === 2 && r.household.order.join() === 'pa,pb', 'reads its own file: 2 ninjas, in order');
ok(!r.household.profiles.pdel && !r.household.profiles.pblank, 'a backup never brings in a deletion or a blank placeholder');
ok(r.household.profiles.pa.dojo.coins === 900 && r.made === '2026-12-21T10:00:00.000Z', 'progress and date kept');
ok(w.HN_parseBackup(JSON.stringify(house)).count === 2, 'also reads a bare household (as saved in the claude.ai version)');
for (const [t, n] of [['', 'empty'], ['{', 'broken JSON'], ['[]', 'a list'], ['{"profiles":[]}', 'profiles as a list'], ['{"app":"hoop-ninja","household":{"profiles":{}}}', 'no ninjas'],
  ['{"profiles":{"../x":{"dojo":{}}}}', 'a strange id'], ['{"profiles":{"a":{"name":"X"}}}', 'a ninja with no dojo'], ['x'.repeat(2000001), 'a 2 MB file']])
  ok(!!w.HN_parseBackup(t).error, 'refuses ' + n);
r = w.HN_parseBackup(JSON.stringify({ profiles: { a: { name: 'A VERY LONG NAME INDEED', dojo: { coins: 1 }, t: 'x' } } }));
ok(r.household.profiles.a.name === 'A VERY LONG ' && r.household.profiles.a.t === 0 && r.household.profiles.a.id === 'a', 'name cut to 12, bad date becomes 0, id set');
// the game's own merge functions, cut out of the built page
const page = fs.readFileSync(process.argv[2] || new URL('../api/preview/index.html', import.meta.url), 'utf8');
const cut = name => { const m = page.match(new RegExp('\\n\\s*function ' + name + '\\(')); if (!m) throw new Error('no ' + name); let i = page.indexOf('{', m.index), d = 0, k = i;
  for (; k < page.length; k++) { if (page[k] === '{') d++; else if (page[k] === '}' && --d === 0) break; } return page.slice(m.index + 1, k + 1); };
const g = vm.createContext({}); vm.runInContext(['mergeHousehold', 'mergeRescue', 'rescuePaid', 'troMerge', 'troClean', 'troKeys', 'troList', 'troGrant', 'starsOr', 'starsClean', 'starsFill', 'clampI'].map(cut).join('\n') + ';this.merge = mergeHousehold;', g);
const P = (id, name, t, coins, extra) => Object.assign({ id, name, t, dojo: { coins, chapter: 1 } }, extra || {});
const H = (...ps) => ({ v: 2, order: ps.map(p => p.id), profiles: Object.fromEntries(ps.map(p => [p.id, p])) });
let plan = w.HN_planRestore(H(P('pa', 'TANER', 200, 950)), w.HN_parseBackup(file).household, g.merge);
ok(!plan.tooMany && plan.count === 2 && /TANER: kept this device/.test(plan.lines[0]) && /ELA: added \(20 basketballs\)/.test(plan.lines[1]), 'newer device copy kept, new ninja added: ' + plan.lines.join(' | '));
plan = w.HN_planRestore(H(P('pa', 'TANER', 200, 100, { best: 5 })), w.HN_parseBackup(file).household, g.merge);
ok(plan.merged.profiles.pa.dojo.coins === 900 && plan.merged.profiles.pa.t === 200, 'never lower: a newer device copy with fewer balls (100) keeps the backup\'s 900');
plan = w.HN_planRestore(H(P('pa', 'TANER', 50, 10)), w.HN_parseBackup(file).household, g.merge);
ok(/TANER: updated from the backup \(900/.test(plan.lines[0]) && plan.merged.profiles.pa.dojo.coins === 900, 'older device copy updated from the backup');
const same = w.HN_parseBackup(file).household; plan = w.HN_planRestore(JSON.parse(JSON.stringify(same)), same, g.merge);
ok(plan.lines.every(l => /already up to date/.test(l)), 'loading the same file twice: "already up to date"');
plan = w.HN_planRestore(H({ id: 'pa', deleted: true, t: 500 }, P('px', 'X', 1, 1)), w.HN_parseBackup(file).household, g.merge);
ok(/TANER: not brought back/.test(plan.lines[0]) && plan.merged.profiles.pa.deleted && plan.count === 2, 'a ninja deleted on the device after the backup stays deleted, and is not counted');
plan = w.HN_planRestore(H(P('pblank', '', 0, 0, { blank: true })), w.HN_parseBackup(file).household, g.merge);
ok(!plan.merged.profiles.pblank && plan.count === 2, 'the empty starter ninja makes way for the backup');
const five = H(...['1', '2', '3', '4', '5'].map(i => P('p' + i, 'N' + i, 1, 1)));
ok(!w.HN_planRestore(five, { v: 2, order: ['p1', 'p6'], profiles: { p1: P('p1', 'N1', 2, 2), p6: P('p6', 'N6', 1, 1) } }, g.merge).tooMany, '5 + 1 new + 1 shared = 6: allowed');
plan = w.HN_planRestore(five, { v: 2, order: ['p6', 'p7'], profiles: { p6: P('p6', 'N6', 1, 1), p7: P('p7', 'N7', 1, 1) } }, g.merge);
ok(plan.tooMany && plan.count === 7, '5 + 2 new = 7: refused');
const fut = w.HN_parseBackup(JSON.stringify({ profiles: { a: { dojo: { coins: 1 }, t: Date.now() + 9e10 } }, made: 'nonsense' }));
ok(fut.household.profiles.a.t <= Date.now() && fut.made === '', 'a date in the future is capped at now; a bad file date is ignored');
ok(!!w.HN_parseBackup('{"profiles":{"__proto__":{"dojo":{}}}}').error && !!w.HN_parseBackup('{"profiles":{"constructor":{"dojo":{}}}}').error, 'refuses special ids like __proto__');
process.exit(bad);
