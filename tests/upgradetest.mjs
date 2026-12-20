// The live update: v1 sw.js (installed) -> v2 sw.js. Checks the update is all-or-nothing and offline play keeps working.
// node tests/upgradetest.mjs OLD_SITE NEW_SITE    (each a folder with sw.js + the files it caches)
import fs from 'fs'; import vm from 'vm';
const [oldSite, newSite] = process.argv.slice(2), origin = 'https://simplydoorsaa.github.io', scopePath = '/hoop-ninja/', scope = origin + scopePath;
let online = true, site = oldSite, failOn = null; const stores = {};
class Cache { constructor() { this.m = new Map(); } key(r) { const u = new URL(typeof r === 'string' ? r : r.url, scope); return u.pathname; }
  async addAll(rs) { const got = []; for (const r of rs) { const res = await fakeFetch(r); if (!res.ok) throw new Error('fail ' + r.url); got.push([r, res]); } for (const [r, res] of got) this.m.set(this.key(r), res); }
  async add(r) { return this.addAll([r]); } async match(r) { return this.m.get(this.key(r)); } async put(r, res) { if (!res || !res.ok) throw new Error('bad put'); this.m.set(this.key(r), res); } }
const caches = { async open(n) { return stores[n] ||= new Cache(); }, async keys() { return Object.keys(stores); }, async delete(n) { return delete stores[n]; } };
async function fakeFetch(r) { const url = new URL(typeof r === 'string' ? r : r.url, scope);
  if (!online) throw new TypeError('offline'); let p = url.pathname.slice(scopePath.length) || 'index.html';
  if (failOn && p === failOn) throw new TypeError('connection dropped');
  const f = site + '/' + p; if (!fs.existsSync(f)) return { ok: false, status: 404, clone() { return this; } };
  return { ok: true, status: 200, type: 'basic', from: site, body: f, clone() { return this; } }; }
class Request { constructor(u, o = {}) { this.url = new URL(u, scope).href; this.method = o.method || 'GET'; this.mode = o.mode || 'cors'; this.headers = { has: () => false }; } }
class Response { constructor(b, o = {}) { this.body = b; this.status = o.status || 200; this.ok = this.status < 300; } }
const load = dir => { const L = {}; const self = { addEventListener: (t, f) => (L[t] = f), registration: { scope }, skipWaiting: async () => {}, clients: { claim: async () => {} } };
  vm.runInContext(fs.readFileSync(dir + '/sw.js', 'utf8'), vm.createContext({ self, caches, fetch: fakeFetch, Request, Response, URL, Promise, console, location: new URL(scope + 'sw.js') })); return L; };
const ev = () => { let p; return { waitUntil: x => (p = x), get p() { return p; } }; };
const life = async L => { let e = ev(); L.install(e); try { await e.p; } catch (err) { return false; } e = ev(); L.activate(e); await e.p; return true; };
const openOffline = async (L, path) => { const was = online; online = false; let p = null; L.fetch({ request: new Request(scope + path, { mode: path ? 'cors' : 'navigate' }), respondWith: x => (p = x) }); try { const r = await p; return r && r.ok ? r.from : null; } catch (e) { return null; } finally { online = was; } };
const ov = fs.readFileSync(oldSite + '/sw.js', 'utf8').match(/VERSION = '(v\d+)'/)[1], oldC = 'hoop-ninja-offline-' + ov;
let bad = 0; const ok = (c, n) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
const v1 = load(oldSite); await life(v1); ok(await openOffline(v1, '') === oldSite, 'v1 installed and plays offline');
// update download breaks halfway (Wi-Fi drops): the old copy must still work
site = newSite; failOn = 'three.module.min.js'; let v2 = load(newSite); const done = await life(v2);
ok(!done && oldC in stores && stores[oldC].m.size === 9, 'interrupted update: install fails, old cache kept');
ok(await openOffline(v1, '') === oldSite && await openOffline(v1, 'three.module.min.js') === oldSite, 'interrupted update: v1 still plays offline');
// update completes
failOn = null; v2 = load(newSite); ok(await life(v2), 'update installs and activates'); await new Promise(r => setTimeout(r, 50)); // the movie downloads just after activation
const nv = fs.readFileSync(newSite + '/sw.js', 'utf8').match(/VERSION = '(v\d+)'/)[1];
ok(!(oldC in stores) && ('hoop-ninja-offline-' + nv) in stores && stores['hoop-ninja-offline-' + nv].m.size === 10, 'old cache replaced by the new one (9 files + the intro movie)');
for (const f of ['', 'three.module.min.js', 'fonts/lilita-one-latin.woff2', 'manifest.webmanifest', 'apple-touch-icon.png'])
  ok(await openOffline(v2, f) === newSite, 'v2 offline: ' + (f || 'open the game'));
process.exit(bad);
