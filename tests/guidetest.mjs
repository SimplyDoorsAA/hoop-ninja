// The No Rest for the Wicked guide: nothing half-written, every link lands, every tick has its own name.   node tests/guidetest.mjs
import fs from 'fs'; import vm from 'vm';
const w = {}; vm.runInNewContext(fs.readFileSync(new URL('../nrftw-guide/data.js', import.meta.url), 'utf8'), { window: w }); const D = w.NRFTW, raw = fs.readFileSync(new URL('../nrftw-guide/data.js', import.meta.url), 'utf8');
let bad = 0; const ok = (c, n) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
const dup = a => a.filter((x, i) => a.indexOf(x) !== i), ids = l => l.map(x => x.id), steps = D.path.flatMap(c => c.steps.map(s => s[0]));
ok(!dup(steps).length, 'step ids are all different ' + dup(steps)); ok(steps.every(s => /^[a-z0-9]+-[a-z0-9]+$/.test(s) && !s.startsWith('boss-')), 'step ids are well formed');
for (const k of ['path', 'quests', 'places', 'bosses', 'more']) ok(!dup(ids(D[k])).length && D[k].every(x => x.id), k + ' ids are all different');
const B = ids(D.bosses), P = ids(D.places), C = ids(D.path);
ok(D.path.every(c => !c.boss || B.includes(c.boss)), 'every boss link lands'); ok(D.map.nodes.every(n => P.includes(n.id)) && P.every(p => D.map.nodes.some(n => n.id === p)), 'map and places match');
ok(D.quests.every(q => !q.ch || C.includes(q.ch)), 'every quest opens its steps'); ok(D.quests.every(q => q.ch || q.sure === 0), 'a quest without steps says it is not confirmed');
ok([...D.path, ...D.quests, ...D.places, ...D.bosses, ...D.gear.parts, ...D.more.filter(m => m.id !== 'about')].every(x => [0, 1, 2, 3].includes(x.sure)), 'every entry says how well it was checked');
const tables = []; JSON.stringify(D, (k, v) => { if (v && v.head && v.rows) tables.push(v); return v; }); ok(tables.length > 10 && tables.every(t => t.rows.every(r => r.length === t.head.length)), 'every table row is full');
ok(!/TODO|undefined|\?\?\?|lorem/i.test(raw), 'nothing half-written'); ok(!/—/.test(raw), 'plain punctuation'); ok((raw.match(/\*\*/g) || []).length % 2 === 0, 'bold marks are paired');
// ticks already saved must keep their names: this list only ever grows
const kept = JSON.parse(fs.readFileSync(new URL('./guide-steps.json', import.meta.url), 'utf8')); ok(kept.every(s => steps.includes(s)), 'no saved tick lost its step ' + kept.filter(s => !steps.includes(s)));
ok(steps.every(s => kept.includes(s)), 'new steps are in guide-steps.json ' + steps.filter(s => !kept.includes(s)));
process.exit(bad ? 1 : 0);
