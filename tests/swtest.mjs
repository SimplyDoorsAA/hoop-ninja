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
  return { ok: true, status: 200, type: 'basic', redirected: redirectAll, body: f, headers: { get: k => /content-type/i.test(k) && f.endsWith('.mp4') ? 'video/mp4' : null }, clone() { return this; },
    async blob() { return new Blob([fs.readFileSync(f)], { type: f.endsWith('.mp4') ? 'video/mp4' : '' }); } };
}
class Request { constructor(u, o = {}) { this.url = new URL(u, scope).href; this.method = o.method || 'GET'; this.mode = o.mode || 'cors'; this.headers = new Map(Object.entries(o.headers || {})); this.headers.has = k => Map.prototype.has.call(this.headers, k); this.headers.get = k => Map.prototype.get.call(this.headers, k); } }
class Response { constructor(body, o = {}) { this.body = body; this.status = o.status || 200; this.ok = this.status < 300; this.h = o.headers || {}; } }
const L = {}; const self = { addEventListener: (t, f) => (L[t] = f), registration: { scope }, skipWaiting: async () => {}, clients: { claim: async () => {} } };
const ctx = vm.createContext({ self, caches, fetch: fakeFetch, Request, Response, URL, Promise, console, Blob, location: new URL(scope + 'sw.js') });
vm.runInContext(fs.readFileSync(site + '/sw.js', 'utf8'), ctx);
let bad = 0; const ok = (c, n) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
const ev = () => { let p; return { waitUntil: x => (p = x), respondWith: x => (p = x), get p() { return p; } }; };
const ver = fs.readFileSync(site + '/sw.js', 'utf8').match(/VERSION = '(v\d+)'/)[1], mine = prefix + ver;
stores[prefix + 'v0'] = new Cache(); // an older copy of this same app
const settle = () => new Promise(r => setTimeout(r, 50)); // the movie downloads just after activation
let e = ev(); L.install(e); await e.p; e = ev(); L.activate(e); await e.p; await settle();
ok(stores[mine] && stores[mine].m.size === 10, 'install saves every file and the intro movie (' + (stores[mine] ? stores[mine].m.size : 0) + ' entries)');
ok(!(prefix + 'v0' in stores), 'its own older cache is cleared');
ok('other-app-cache' in stores && (prefix === 'hoop-ninja-offline-' || 'hoop-ninja-offline-v1' in stores), 'other apps\u2019 caches (and the live copy\u2019s) are left alone');
const msg = type => new Promise(res => { const port = { postMessage: res }; let w; L.message({ data: { type }, ports: [port], waitUntil: x => (w = x) }); });
let s = await msg('status'); ok(s.have === s.total && s.total === 9 && s.version === ver && s.extrasMissing && s.extrasMissing.length === 0, 'status: ' + s.have + '/' + s.total + ' saved, movie saved');
online = false;
const fetchOk = async req => { let p = null; L.fetch({ request: req, respondWith: x => (p = x) }); if (!p) return 'network'; try { const r = await p; return r && r.ok ? 'served' : 'error ' + (r && r.status); } catch (err) { return 'failed'; } };
for (const [name, req, want] of [['open the game', new Request(scope, { mode: 'navigate' }), 'served'], ['open with ?installed=1', new Request(scope + '?installed=1', { mode: 'navigate' }), 'served'],
  ['open with #check', new Request(scope + 'index.html', { mode: 'navigate' }), 'served'], ['3D engine', new Request(scope + 'three.module.min.js'), 'served'],
  ['font', new Request(scope + 'fonts/lilita-one-latin.woff2'), 'served'], ['icon', new Request(scope + 'apple-touch-icon.png'), 'served'],
  ['intro movie (whole file)', new Request(scope + 'intro.mp4'), 'served'], ['api/health goes to the network', new Request(scope + 'api/health'), 'network'],
  ['a page outside this copy is left alone', new Request(origin + '/other-app/', { mode: 'navigate' }), 'network']]) {
  const got = await fetchOk(req); ok(got === want, name + ' -> ' + got); }
// the intro movie in pieces, the way iPad Safari asks for it, with the network off
const size = fs.statSync(site + '/intro.mp4').size;
const part = async range => { let p = null; L.fetch({ request: new Request(scope + 'intro.mp4', { headers: { range } }), respondWith: x => (p = x) }); return p ? p.catch(() => null) : null; };
let pr = await part('bytes=0-1'); ok(pr && pr.status === 206 && pr.body.size === 2 && pr.h['Content-Range'] === 'bytes 0-1/' + size && pr.h['Content-Type'] === 'video/mp4', 'movie: first 2 bytes -> 206 ' + (pr && pr.h['Content-Range']));
pr = await part('bytes=1000-'); ok(pr && pr.status === 206 && pr.body.size === size - 1000 && pr.h['Content-Length'] === String(size - 1000), 'movie: from byte 1000 to the end');
const want = fs.readFileSync(site + '/intro.mp4').subarray(5000, 5100); pr = await part('bytes=5000-5099');
ok(pr && Buffer.from(await pr.body.arrayBuffer()).equals(want), 'movie: a middle piece has the right bytes');
pr = await part('bytes=-500'); ok(pr && pr.status === 206 && pr.body.size === 500, 'movie: last 500 bytes');
pr = await part('bytes=0-'); ok(pr && pr.status === 206 && pr.body.size === size, 'movie: bytes=0- gives the whole file as a piece');
pr = await part('bytes=' + (size - 10) + '-' + (size + 999)); ok(pr && pr.status === 206 && pr.body.size === 10 && pr.h['Content-Range'] === 'bytes ' + (size - 10) + '-' + (size - 1) + '/' + size, 'movie: an end past the file is cut to the file');
pr = await part('bytes=0-1,5-9'); ok(pr && pr.status === 416, 'movie: a multi-piece request is refused (416), not misread');
pr = await part('bytes=' + (size + 10) + '-'); ok(pr && pr.status === 416, 'movie: a piece past the end -> 416');
// the movie fails to download: the game is still saved, status says the movie is missing, heal gets it later
{ const keep = stores[mine]; delete stores[mine]; online = true; const realFetch = ctx.fetch; let blockMovie = true;
  ctx.fetch = r => blockMovie && String(r.url || r).endsWith('intro.mp4') ? Promise.resolve({ ok: false, status: 500, type: 'basic', clone() { return this; } }) : realFetch(r);
  e = ev(); L.install(e); let threw = false; try { await e.p; e = ev(); L.activate(e); await e.p; await settle(); } catch (err) { threw = true; }
  let st = await msg('status'); ok(!threw && st.have === 9 && st.extrasMissing.length === 1, 'movie download fails: game still saved (9/9), movie listed as missing');
  online = false; pr = await part('bytes=0-1'); ok(pr === null || !pr.ok, 'movie missing + offline: the movie request fails, so the game skips it');
  online = true; blockMovie = false; st = await msg('heal'); ok(st.extrasMissing.length === 0, 'heal saves the movie later'); ctx.fetch = realFetch; stores[mine] = keep; online = false; }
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
