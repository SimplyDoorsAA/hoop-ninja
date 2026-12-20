// Runs a built sw.js in a fake service-worker world: install online, then answer requests with the network OFF.
// node tests/swtest.mjs SITE_DIR SCOPE_PATH CACHE_PREFIX     e.g.  /tmp/b/preview /hoop-ninja/api/preview/ hoop-ninja-preview-
import fs from 'fs'; import vm from 'vm';
const [site, scopePath, prefix] = process.argv.slice(2), origin = 'https://simplydoorsaa.github.io', scope = origin + scopePath;
let online = true, redirectAll = false; const stores = {}; stores['other-app-cache'] = null; stores['hoop-ninja-offline-v1'] = null;
class Cache { constructor() { this.m = new Map(); }
  key(r) { const u = new URL(typeof r === 'string' ? r : r.url, scope); return u.origin + u.pathname; }
  async addAll(reqs) { for (const r of reqs) await this.add(r); }
  async add(r) { const res = await fakeFetch(r); if (!res.ok) throw new Error('add failed ' + r.url); this.m.set(this.key(r), res); }
  async match(r, o) { return this.m.get(this.key(r)); } async put(r, res) { if (!res || !res.ok) throw new Error('bad put'); this.m.set(this.key(r), res); } async delete(r) { return this.m.delete(this.key(r)); } }
for (const k of Object.keys(stores)) stores[k] = new Cache();
const caches = { async open(n) { return stores[n] ||= new Cache(); }, async keys() { return Object.keys(stores); }, async delete(n) { return delete stores[n]; } };
async function fakeFetch(r) {
  const url = new URL(typeof r === 'string' ? r : r.url, scope);
  if (!online) throw new TypeError('Failed to fetch (offline)');
  let p = url.pathname.slice(scopePath.length); if (p === '') p = 'index.html';
  const f = site + '/' + p; if (!fs.existsSync(f)) return { ok: false, status: 404, type: 'basic', clone() { return this; } };
  return { ok: true, status: 200, type: 'basic', redirected: redirectAll, body: f, clone() { return this; } };
}
class Request { constructor(u, o = {}) { this.url = new URL(u, scope).href; this.method = o.method || 'GET'; this.mode = o.mode || 'cors'; this.headers = new Map(Object.entries(o.headers || {})); this.headers.has = k => Map.prototype.has.call(this.headers, k); } }
class Response { constructor(body, o = {}) { this.body = body; this.status = o.status || 200; this.ok = this.status < 300; } }
const L = {}; const self = { addEventListener: (t, f) => (L[t] = f), registration: { scope }, skipWaiting: async () => {}, clients: { claim: async () => {} } };
const ctx = vm.createContext({ self, caches, fetch: fakeFetch, Request, Response, URL, Promise, console, location: new URL(scope + 'sw.js') });
vm.runInContext(fs.readFileSync(site + '/sw.js', 'utf8'), ctx);
let bad = 0; const ok = (c, n) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
const ev = () => { let p; return { waitUntil: x => (p = x), respondWith: x => (p = x), get p() { return p; } }; };
const ver = fs.readFileSync(site + '/sw.js', 'utf8').match(/VERSION = '(v\d+)'/)[1], mine = prefix + ver;
stores[prefix + 'v0'] = new Cache(); // an older copy of this same app
let e = ev(); L.install(e); await e.p; e = ev(); L.activate(e); await e.p;
ok(stores[mine] && stores[mine].m.size === 9, 'install saves every file (' + (stores[mine] ? stores[mine].m.size : 0) + ' entries)');
ok(!(prefix + 'v0' in stores), 'its own older cache is cleared');
ok('other-app-cache' in stores && (prefix === 'hoop-ninja-offline-' || 'hoop-ninja-offline-v1' in stores), 'other apps\u2019 caches (and the live copy\u2019s) are left alone');
const msg = type => new Promise(res => { const port = { postMessage: res }; let w; L.message({ data: { type }, ports: [port], waitUntil: x => (w = x) }); });
let s = await msg('status'); ok(s.have === s.total && s.total === 9 && s.version === ver, 'status: ' + s.have + '/' + s.total + ' saved');
online = false;
const fetchOk = async req => { let p = null; L.fetch({ request: req, respondWith: x => (p = x) }); if (!p) return 'network'; try { const r = await p; return r && r.ok ? 'served' : 'error ' + (r && r.status); } catch (err) { return 'failed'; } };
for (const [name, req, want] of [['open the game', new Request(scope, { mode: 'navigate' }), 'served'], ['open with ?installed=1', new Request(scope + '?installed=1', { mode: 'navigate' }), 'served'],
  ['open with #check', new Request(scope + 'index.html', { mode: 'navigate' }), 'served'], ['3D engine', new Request(scope + 'three.module.min.js'), 'served'],
  ['font', new Request(scope + 'fonts/lilita-one-latin.woff2'), 'served'], ['icon', new Request(scope + 'apple-touch-icon.png'), 'served'],
  ['intro.mp4 (not in this copy)', new Request(scope + 'intro.mp4'), 'failed'], ['api/health goes to the network', new Request(scope + 'api/health'), 'network'],
  ['a page outside this copy is left alone', new Request(origin + '/other-app/', { mode: 'navigate' }), 'network']]) {
  const got = await fetchOk(req); ok(got === want, name + ' -> ' + got); }
// a missing file: status says so, heal brings it back when online
await stores[mine].delete(new Request(scope + 'icon-512.png'));
s = await msg('status'); ok(s.have === 8 && s.missing.includes('icon-512.png'), 'status notices a missing file');
online = true; s = await msg('heal'); ok(s.have === 9, 'heal downloads it again');
// storage wiped (iOS can do this): opening offline shows the friendly page, not a browser error
stores[mine] = new Cache(); online = false;
let p; L.fetch({ request: new Request(scope, { mode: 'navigate' }), respondWith: x => (p = x) }); const r = await p;
ok(r && r.status === 503 && /Wi-Fi/.test(r.body), 'nothing saved + offline -> friendly "connect to Wi-Fi once" page');
// a Wi-Fi sign-in page (redirect) during install: nothing is saved
for (const k of Object.keys(stores)) delete stores[k]; online = true; redirectAll = true;
e = ev(); L.install(e); let failed = false; try { await e.p; } catch (err) { failed = true; }
ok(failed && (!stores[mine] || stores[mine].m.size === 0), 'a redirected download (Wi-Fi sign-in page) is refused, nothing saved');
process.exit(bad);
