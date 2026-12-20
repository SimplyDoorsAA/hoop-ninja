// Runs the head script of a built index.html against a fake localStorage.  node tests/storetest.mjs ROOT_INDEX PREVIEW_INDEX
import fs from 'fs'; import vm from 'vm';
const head = f => { const h = fs.readFileSync(f, 'utf8'); const i = h.indexOf('<script>', h.indexOf('<meta name="theme-color"')); return h.slice(i + 8, h.indexOf('</script>', i)); };
const R = head(process.argv[2]), P = head(process.argv[3]);
const fakeLS = init => { const m = new Map(Object.entries(init)), writes = [];
  return { m, writes, ls: { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { writes.push(k); m.set(k, String(v)); }, removeItem: k => m.delete(k), key: i => [...m.keys()][i] ?? null, get length() { return m.size; } } }; };
const run = (src, init) => { const f = fakeLS(init); const w = {}; vm.runInNewContext(src, { window: w, localStorage: f.ls, JSON, Object, String }); return { ...f, w }; };
let bad = 0; const ok = (c, n) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
const kidHouse = { v: 2, order: ['pkid'], profiles: { pkid: { id: 'pkid', name: 'TANER', t: 9e12, dojo: { coins: 1234, chapter: 3 } } } };
const live = { 'hoopninja-household': JSON.stringify(kidHouse), 'hoopninja-current': '"pkid"', 'hoopninja-seeded': '1', 'hoopninja-calm': '{"pkid":true}', 'other-app-key': 'x' };
// ROOT: same keys as v1, same behaviour
let a = run(R, {}); let h = JSON.parse(a.m.get('hoopninja-household'));
ok(a.w.HN_TARGET === 'root' && Object.values(h.profiles).some(p => p.name === 'ADEM' && p.dojo.coins === 540), 'root: fresh device gets the ADEM ninja');
ok(a.writes.every(k => k.startsWith('hoopninja-')), 'root: only hoopninja-* keys written');
a = run(R, live); ok(a.writes.length === 0 && a.m.get('hoopninja-household') === live['hoopninja-household'], 'root: a device with saves (already seeded) is not touched at all');
a.w.HNLS.setItem('hoopninja-test', 1); ok(a.m.get('hoopninja-test') === '1', 'root: HNLS writes the real key (identity)');
ok(a.w.HN_importFromLive() === 0, 'root: import does nothing');
// PREVIEW: copies the real saves once, never writes them
a = run(P, live);
ok(a.writes.every(k => k.startsWith('hnpreview-')), 'preview: writes only hnpreview-* keys (' + a.writes.join(', ') + ')');
ok(a.m.get('hoopninja-household') === live['hoopninja-household'] && a.m.get('hoopninja-current') === '"pkid"', 'preview: real saves unchanged');
h = JSON.parse(a.m.get('hnpreview-household'));
ok(h.profiles.pkid && h.profiles.pkid.dojo.coins === 1234 && a.m.get('hnpreview-calm') === '{"pkid":true}', 'preview: starts with this browser\u2019s real progress and settings');
ok(Object.values(h.profiles).some(p => p.name === 'ADEM'), 'preview: the ADEM seed is merged in too (as the live copy did)');
ok(a.m.get('hnpreview-imported') === '1' && a.m.get('hnpreview-seeded') === '1', 'preview: import and seed both marked done');
a.w.HNLS.setItem('hoopninja-household', 'X'); ok(a.m.get('hnpreview-household') === 'X' && a.m.get('hoopninja-household') === live['hoopninja-household'], 'preview: the game\u2019s saves go to the preview keys');
a.w.HNLS.setItem('stray', 1); ok(a.m.get('hnpreview-x-stray') === '1' && !a.m.has('stray'), 'preview: even a stray key is prefixed');
// second launch: no re-import, the preview's own progress stays
const after = Object.fromEntries(a.m); after['hnpreview-household'] = JSON.stringify({ v: 2, order: ['pkid'], profiles: { pkid: { id: 'pkid', name: 'TANER', t: 9.5e12, dojo: { coins: 5 } } } });
a = run(P, after); ok(JSON.parse(a.m.get('hnpreview-household')).profiles.pkid.dojo.coins === 5 && a.writes.length === 0, 'preview: second launch keeps its own progress, writes nothing');
// "copy progress again" button
a.w.HN_importFromLive(); ok(JSON.parse(a.m.get('hnpreview-household')).profiles.pkid.dojo.coins === 1234 && a.m.get('hoopninja-household') === live['hoopninja-household'], 'preview: copy-again replaces the preview saves from the real ones');
// "copy again" in replace mode clears preview-only leftovers, keeps the real saves, and does nothing when there is nothing to copy
const withExtra = Object.fromEntries(a.m); withExtra['hnpreview-testlab'] = '{"x":1}';
a = run(P, withExtra); a.w.HN_importFromLive(true);
ok(!a.m.has('hnpreview-testlab') && !a.m.has('hnpreview-seeded') && a.m.get('hnpreview-imported') === '1' && JSON.parse(a.m.get('hnpreview-household')).profiles.pkid.dojo.coins === 1234 && a.m.get('hoopninja-household') === live['hoopninja-household'], 'preview: copy-again (replace) clears preview leftovers, real saves untouched');
a = run(P, { 'hnpreview-household': '{"v":2,"order":[],"profiles":{"a":{"id":"a","t":1}}}', 'hnpreview-imported': '1', 'hnpreview-seeded': '1' });
ok(a.w.HN_importFromLive(true) === 0 && a.m.has('hnpreview-household'), 'preview: copy-again with no real saves leaves the preview alone');
// a browser with no real saves gets the seed
a = run(P, { 'other-app-key': 'x' }); h = JSON.parse(a.m.get('hnpreview-household'));
ok(Object.values(h.profiles).some(p => p.name === 'ADEM' && p.dojo.coins === 540) && a.writes.every(k => k.startsWith('hnpreview-')), 'preview: empty browser gets the ADEM seed, preview keys only');
process.exit(bad);
