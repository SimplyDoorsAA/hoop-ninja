// The No Rest for the Wicked guide: nothing half-written, every link lands, every tick has its own name.   node tests/guidetest.mjs
import fs from 'fs'; import vm from 'vm';
const w = {}; vm.runInNewContext(fs.readFileSync(new URL('../nrftw-guide/data.js', import.meta.url), 'utf8'), { window: w }); const D = w.NRFTW, raw = fs.readFileSync(new URL('../nrftw-guide/data.js', import.meta.url), 'utf8');
let bad = 0; const ok = (c, n) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
const dup = a => a.filter((x, i) => a.indexOf(x) !== i), ids = l => l.map(x => x.id), steps = D.path.flatMap(c => c.steps.map(s => s[0]));
ok(!dup(steps).length, 'step ids are all different ' + dup(steps)); ok(steps.every(s => /^[a-z0-9]+-[a-z0-9]+$/.test(s) && !s.startsWith('boss-')), 'step ids are well formed');
for (const k of ['path', 'quests', 'places', 'bosses', 'more']) ok(!dup(ids(D[k])).length && D[k].every(x => x.id), k + ' ids are all different');
const B = ids(D.bosses), P = ids(D.places), C = ids(D.path);
ok(D.path.every(c => !c.boss || B.includes(c.boss)), 'every boss link lands'); 
const g = {}; for (const f of ['routes', 'atlas', 'builds']) vm.runInNewContext(fs.readFileSync(new URL(`../nrftw-guide/${f}.js`, import.meta.url), 'utf8'), { window: g });
const [R, A, G] = [g.NRFTW_ROUTES, g.NRFTW_ATLAS, g.NRFTW_BUILDS], art = n => fs.existsSync(new URL(`../nrftw-guide/art/${n}.jpg`, import.meta.url)), stops = R.legs ? R.legs.flatMap(l => l.stops) : Object.values(R).flatMap(c => c.legs).flatMap(l => l.stops);
ok(P.every(p => A.places[p]) && Object.keys(A.places).every(p => P.includes(p)) && B.every(b => A.bosses[b] || b === 'darak'), 'every place and boss is on the map (Darak is under it)'); ok(!dup(A.marks.map(m => m[0])).length && A.marks.every(m => P.includes(m[3]) && m[4] >= 0 && m[4] <= 1000 && m[5] >= 0 && m[5] <= 1000), 'every map mark has its own id, a real place and sits on the map');
ok(stops.length > 100 && stops.every(s => steps.includes(s.id)) && steps.every(s => stops.some(t => t.id === s)), 'every step is on a route map, and only once ' + dup(stops.map(s => s.id))); ok(stops.every(s => !s.d || /^(N|NE|E|SE|S|SW|W|NW|up|down)$/.test(s.d)), 'every direction is real ' + [...new Set(stops.map(s => s.d))]);
ok(P.every(p => art('place-' + p)) && B.every(b => art('boss-' + b)) && art('atlas'), 'every painting is there'); ok(B.every(b => G.loadouts[b]) && !dup(ids(G.builds)).length && G.builds.length === 6, 'every boss says what to bring');
ok(D.quests.every(q => !q.ch || C.includes(q.ch)), 'every quest opens its steps'); ok(D.quests.every(q => q.ch || q.sure === 0), 'a quest without steps says it is not confirmed');
ok([...D.path, ...D.quests, ...D.places, ...D.bosses, ...D.gear.parts, ...D.more.filter(m => m.id !== 'about')].every(x => [0, 1, 2, 3].includes(x.sure)), 'every entry says how well it was checked');
const tables = []; JSON.stringify(D, (k, v) => { if (v && v.head && v.rows) tables.push(v); return v; }); ok(tables.length > 6 && tables.every(t => t.rows.every(r => r.length === t.head.length)), 'every table row is full');
ok(!/TODO|undefined|\?\?\?|lorem/i.test(raw), 'nothing half-written'); ok(!/—/.test(raw), 'plain punctuation'); ok((raw.match(/\*\*/g) || []).length % 2 === 0, 'bold marks are paired');
// ticks already saved must keep their names: this list only ever grows
const kept = JSON.parse(fs.readFileSync(new URL('./guide-steps.json', import.meta.url), 'utf8')); ok(kept.every(s => steps.includes(s)), 'no saved tick lost its step ' + kept.filter(s => !steps.includes(s)));
ok(steps.every(s => kept.includes(s)), 'new steps are in guide-steps.json ' + steps.filter(s => !kept.includes(s)));
// version 3: classes, the 100% walkthrough and the marks on the map
{ const w = {}; for (const f of ['classes', 'hundred', 'marks']) { const t = fs.readFileSync(new URL('../nrftw-guide/' + f + '.js', import.meta.url), 'utf8'); new Function('window', t)(w); ok(!/undefined|TODO|lorem|—/.test(t) && (t.match(/\*\*/g) || []).length % 2 === 0, f + ' is clean'); }
  const C = w.NRFTW_CLASSES.list, H = w.NRFTW_FULL, M = w.NRFTW_MARKS, ids = C.map(c => c.id), facs = ['born', 'hunters', 'guard', 'scuttlers', 'severed', 'unspoken'];
  ok(C.length === 24 && facs.every(f => C.filter(c => c.faction === f).length === 4), '24 classes, four in each faction');
  ok(C.every(c => c.traits.length >= 12 && c.runes.length >= 3 && c.how.length >= 3 && c.traits.every(t => t.length === 6 && 'odua'.includes(t[2]) && t[5] >= 100 && [1, 11, 17, 21].includes(t[3]) && t[4])), 'every class is filled in');
  ok(C.every(c => c.pairs.every(p => ids.includes(p[0]))) && w.NRFTW_CLASSES.tier.every(t => t[1].every(i => ids.includes(i))), 'class links lead somewhere');
  const ticks = [].concat(...Object.values(H.areas).map(a => a.map(x => x[0])), ...Object.values(H.side).map(s => s.steps.map(x => x[0])), ...H.systems.map(s => s[2].map(x => x[0]))), all = ticks.concat(C.flatMap(c => c.traits.map(t => c.id + '/' + t[0])), M.marks.map(m => 'm:' + m[0]));
  ok(new Set(all).size === all.length && !ticks.some(t => steps.includes(t)), 'every extra id is used once'); ok(Object.keys(H.areas).every(a => D.places.some(p => p.id === a)) && Object.keys(H.side).every(q => D.quests.some(x => x.id === q)), 'areas and side quests exist');
  ok(M.marks.length > 1500 && M.marks.every(m => m[3] >= 0 && m[3] <= 1000 && m[2] >= 0 && m[2] <= 1000), 'marks lie on the map');
  const f = new URL('./guide-extras.json', import.meta.url), keep = JSON.parse(fs.readFileSync(f, 'utf8')); ok(keep.every(i => all.includes(i)), 'no saved extra lost its id'); ok(all.every(i => keep.includes(i)), 'new extras are in guide-extras.json'); }
// version 4: my character, points, crafting, Sacrament, the Crucible
{ const t = fs.readFileSync(new URL('../nrftw-guide/me-data.js', import.meta.url), 'utf8'), w = {}; new Function('window', t)(w); const M = w.NRFTW_ME, kinds = M.kinds.map(k => k.id); ok(!/undefined|TODO|lorem|—/.test(t), 'me-data is clean');
  ok(kinds.length === 26 && M.kinds.every(k => k.stats.length && k.how.length && k.good.length && k.bad.length), 'every weapon kind is filled in'); ok(M.arms.every(a => kinds.includes(a[1]) && (!a[2] || Object.keys(a[2]).every(s => 'sdif'.includes(s)))) && !dup(M.arms.map(a => a[0])).length, 'every weapon has a kind');
  ok(M.gems.length > 15 && Object.values(M.look).every(l => l.gems.every(g => M.gems.some(x => x[0] === g)) && l.rings.every(r => M.rings.some(x => x[0] === r))), 'every gem and ring we recommend is explained');
  const e = M.echoes.map(x => x[0]); ok(!dup(e).length && Object.values(M.crucBy).every(c => c.first.every(f => e.includes(f))), 'every Echo we recommend is in the list ' + Object.values(M.crucBy).flatMap(c => c.first).filter(f => !e.includes(f)));
  const food = M.recipes.map(r => r[0]); ok(Object.values(M.craftBy).every(c => c.cook.concat(c.brew).every(n => food.includes(n))), 'every meal and brew we recommend has a recipe ' + Object.values(M.craftBy).flatMap(c => c.cook.concat(c.brew)).filter(n => !food.includes(n)));
  const all = M.town.map(x => x.id).concat(['y-cruc-forge', 'y-cruc-cleanse']), f = new URL('./guide-town.json', import.meta.url), keep = JSON.parse(fs.readFileSync(f, 'utf8')); ok(!dup(all).length && keep.every(i => all.includes(i)) && all.every(i => keep.includes(i)), 'no saved building lost its id'); }
process.exit(bad ? 1 : 0);
