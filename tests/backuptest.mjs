// The backup file helpers (tools/backup.js).  node tests/backuptest.mjs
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
const six = { profiles: Object.fromEntries(['1', '2', '3', '4', '5'].map(i => ['p' + i, { id: 'p' + i, t: 1, dojo: {} }])) };
ok(!w.HN_backupTooMany(six, { profiles: { p1: { t: 2, dojo: {} }, p6: { t: 1, dojo: {} } } }), '5 + 1 new + 1 shared = 6: allowed');
ok(w.HN_backupTooMany(six, { profiles: { p6: { t: 1, dojo: {} }, p7: { t: 1, dojo: {} } } }), '5 + 2 new = 7: refused');
const before = { profiles: { pa: { id: 'pa', name: 'TANER', t: 200, dojo: { coins: 950 } } } };
const after = { profiles: { pa: before.profiles.pa, pb: { id: 'pb', name: 'ELA', t: 90, dojo: { coins: 20 } } } };
const lines = w.HN_backupReport(before, after, w.HN_parseBackup(file).household);
ok(lines.length === 2 && /TANER: kept this device/.test(lines[0]) && /ELA: added \(20 basketballs\)/.test(lines[1]), 'report says what happened per ninja: ' + lines.join(' | '));
process.exit(bad);
