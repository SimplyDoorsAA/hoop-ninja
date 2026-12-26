// The Rot Ghoul's sculpted body: its files are whole, small and kept offline; and the test mode's fights begin in every land.
// Plain node, no browser:  node tests/wickdelve/ghoul3d.mjs
import fs from 'fs'; import os from 'os'; import path from 'path';
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), DIR = path.join(REPO, 'wickdelve/rot-ghoul'); let bad = 0;
const ok = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + JSON.stringify(x))); if (!c) bad++; };
// 1 the body: every list lies inside the file, every triangle points at a real point, every point hangs on real joints
{ const b = fs.readFileSync(path.join(DIR, 'body.bin')), n = b.readUInt32LE(0), H = JSON.parse(b.subarray(4, 4 + n)), arr = (k, A) => { const [at, len] = H.at[k], q = b.subarray(4 + n + at, 4 + n + at + len); return new A(new Uint8Array(q).buffer); };
  ok('every list lies inside the file', Object.values(H.at).every(([at, len]) => at >= 0 && 4 + n + at + len <= b.length), H.at); ok('lists start where their numbers can be read', Object.values(H.at).every(([at]) => (4 + n + at) % 4 === 0), H.at);
  const pos = arr('pos', Int16Array), count = pos.length / 4, ji = arr('ji', Uint8Array), jw = arr('jw', Uint8Array), ix = arr('idx', Uint16Array);
  ok('three lists of whole triangles', ix.length === H.near + H.low + H.far && [H.near, H.low, H.far].every(q => q > 0 && q % 3 === 0), [ix.length, H.near, H.low, H.far]); ok('every triangle points at a real point', ix.every(i => i < count), count);
  ok('every point hangs on real joints', ji.length === count * 4 && ji.every((j, i) => !jw[i] || j < H.names.length)); let off = 0; for (let i = 0; i < count; i++) if (Math.abs(jw[i * 4] + jw[i * 4 + 1] + jw[i * 4 + 2] + jw[i * 4 + 3] - 255) > 3) off++; ok('every point is held fully', off === 0, off);
  ok('every joint has a place', H.names.every(k => Array.isArray(H.piv[k]) && H.piv[k].length === 3 && H.piv[k].every(Number.isFinite)), H.names); }
// 2 the files: small, and in the list kept for playing offline
{ const names = ['body.bin', 'colour.webp', 'normal.webp', 'rough.webp'], size = names.reduce((s, f) => s + fs.statSync(path.join(DIR, f)).size, 0), sw = fs.readFileSync(path.join(REPO, 'sw.js'), 'utf8'); ok('under 3 MB in all', size < 3e6, size); ok('all kept offline', [...names.map(f => 'wickdelve/rot-ghoul/' + f), 'wickdelve/rotghoul.js'].every(f => sw.includes(JSON.stringify(f)))); }
// 3 the test mode: another land loads behind a fade, and the fight is set up only after that
{ const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-ghoul-')); for (const f of fs.readdirSync(path.join(REPO, 'wickdelve'))) if (f.endsWith('.js')) fs.copyFileSync(path.join(REPO, 'wickdelve', f), path.join(tmp, f)); fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const node = () => ({ append() {}, setAttribute() {}, style: {}, hidden: true }); globalThis.document = { createElement: node, head: node(), body: node(), getElementById: node }; globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  const { makeTest } = await import(path.join(tmp, 'testmode.js'));
  for (const late of [false, true]) for (const meet of ['mud', 'mire']) { const R = { phase: 'menu', test: null }, log = [], packs = { off: false, drop() {} }; let after = null;
    const load = then => () => { R.phase = 'in'; log.push('land'); then(); }, X = makeTest({ R, P: { hp: 0 }, mobs: [], world: { maps: { rooms: [{ type: 'fight', mile: 8, x: 0, z: 0 }], freeNear: (x, z) => [x, z], plan: { ring: 0 } }, put() { log.push('put'); } }, say() {}, HEROES: [], CLASSES: {}, RODS: {}, save: () => ({ best: 1, gate: 1, rods: {}, beaten: {} }), enter() {}, begin: (f, then) => { const go = load(then); if (late) after = go; else go(); }, land: { packs }, guardian: () => { log.push('guardian'); R.phase = 'fight'; }, maxLife: () => 100, dirty() {}, rod() {} });
    Object.assign(X.set, { mile: 8, meet, power: 'mine' }); X.go(); if (after) { ok(`${meet}: nothing is set up before the land is there`, !log.length, log); after(); } ok(`${meet}, ${late ? 'another land' : 'the same land'}: the fight begins`, log[0] === 'land' && log.includes('put') && R.phase === 'fight' && (meet === 'mire' ? log.includes('guardian') : R.test.only === 'mud'), [log, R]); }
  fs.rmSync(tmp, { recursive: true, force: true }); }
console.log(bad ? `${bad} failed` : 'All good'); process.exit(bad ? 1 : 0);
