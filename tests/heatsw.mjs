// Runs Heat Games' sw.js in a small stand-in for a browser: saving, updates, going offline, and never touching another address's saved copy.
// node tests/heatsw.mjs
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import { execFileSync } from 'child_process'; import os from 'os';
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), ORIGIN = 'https://simplydoorsaa.github.io';
let bad = 0, n = 0; const ok = (c, t) => { n++; console.log((c ? 'PASS ' : 'FAIL ') + t); if (!c) bad++; };
const TYPES = { html: 'text/html', js: 'text/javascript', mp4: 'video/mp4', png: 'image/png' };
class Cache {
  constructor() { this.m = new Map(); }
  k(r) { return new URL(typeof r === 'string' ? r : r.url).href; }
  async match(r) { const x = this.m.get(this.k(r)); return x && x.clone(); }
  async put(r, res) { if (!res.ok) throw new Error('bad put'); this.m.set(this.k(r), res.clone()); }
  async delete(r) { return this.m.delete(this.k(r)); }
  async keys() { return [...this.m.keys()].map(u => ({ url: u })); }
}
function world(scopePath) { // one browser (or one Home Screen icon) looking at one address
  const w = { stores: {}, online: true, site: REPO, gone: false, signIn: false, breakOn: null, asked: [], stale: null };
  w.caches = { open: async k => (w.stores[k] ||= new Cache()), keys: async () => Object.keys(w.stores), delete: async k => delete w.stores[k], match: async () => undefined };
  w.fetch = async r => {
    const u = new URL(typeof r === 'string' ? r : r.url); if (!w.online) throw new TypeError('offline');
    let p = u.pathname.slice(scopePath.length); if (p === '' || p.endsWith('/')) p += 'index.html'; w.asked.push(p);
    if (w.breakOn === p) throw new TypeError('connection dropped');
    const f = path.join(w.stale && w.stale.has(p) ? w.stale.get(p) : w.site, p);
    if (w.gone || !fs.existsSync(f)) return new Response('no', { status: 404 });
    const res = new Response(fs.readFileSync(f), { headers: { 'Content-Type': TYPES[p.split('.').pop()] || 'application/octet-stream' } });
    if (w.signIn) Object.defineProperty(res, 'redirected', { value: true }); return res;
  };
  w.load = () => {
    const L = {}, scope = ORIGIN + scopePath;
    class Req { constructor(u, o = {}) { this.url = new URL(u, scope).href; this.method = o.method || 'GET'; this.mode = o.mode || 'cors'; this.headers = new Headers(o.headers || {}); } }
    const self = { addEventListener: (t, f) => (L[t] = f), registration: { scope }, location: new URL(scope + 'sw.js'), skipWaiting: async () => {}, clients: { claim: async () => {} }, crypto };
    vm.runInContext(fs.readFileSync(w.site + '/sw.js', 'utf8'), vm.createContext({ self, caches: w.caches, fetch: w.fetch, Request: Req, Response, URL, Promise, Uint8Array, Array, Object, JSON, Blob, crypto, console }));
    const wait = async (t, extra = {}) => { let p; L[t]({ waitUntil: x => (p = x), ...extra }); await p; };
    const sw = {
      start: async () => { try { await wait('install'); } catch (e) { return false; } await wait('activate'); await new Promise(r => setTimeout(r, 60)); return true; },
      ask: type => new Promise(res => L.message({ data: { type }, ports: [{ postMessage: res }], waitUntil() {} })),
      get: async (rel, o = {}) => { let p = null; L.fetch({ request: new Req(scope + rel, o), respondWith: x => (p = x) }); if (!p) return 'not ours'; try { return await p; } catch (e) { return 'failed'; } },
      offline: async (rel, o) => { const was = w.online; w.online = false; try { return await sw.get(rel, o); } finally { w.online = was; } }
    };
    return sw;
  };
  return w;
}
const nav = { mode: 'navigate' }, body = async r => (r && r.text ? r.text() : String(r)), read = p => fs.readFileSync(path.join(REPO, p), 'utf8');

for (const addr of ['/heat-games/', '/hoop-ninja/']) { // the same files must work at the new address and at the old one
  const w = world(addr), sw = w.load(); ok(await sw.start(), addr + ' installs');
  let s = await sw.ask('status'); for (let i = 0; i < 100 && s.extrasMissing.length; i++) { await new Promise(r => setTimeout(r, 50)); s = await sw.ask('status'); }   // the movie is fetched after the rest: a slow test machine gets up to 5 seconds
  ok(s.total > 15 && s.have === s.total && !s.extrasMissing.length, addr + ' everything saved (' + s.have + '/' + s.total + ' and the movie)');
  ok(await body(await sw.offline('', nav)) === read('index.html'), addr + ' offline: main page');
  ok(await body(await sw.offline('hoop-ninja/', nav)) === read('hoop-ninja/index.html'), addr + ' offline: Hoop Ninja');
  ok(await body(await sw.offline('lanternfall/', nav)) === read('lanternfall/index.html'), addr + ' offline: Lanternfall');
  ok(await body(await sw.offline('lanternfall/lanternfall.js')) === read('lanternfall/lanternfall.js'), addr + ' offline: Lanternfall\'s game file');
  const files = Object.keys(JSON.parse(read('sw.js').match(/const FILES = (\{[\s\S]*?\n\});/)[1])); let miss = [];
  for (const f of files) { const r = await sw.offline(f); if (!r.ok) miss.push(f); } ok(!miss.length, addr + ' offline: every one of the ' + files.length + ' files ' + miss);
  const r = await sw.offline('lanternfall', nav); ok(r.status === 302 && r.headers.get('location') === ORIGIN + addr + 'lanternfall/', addr + ' an address without its last slash is fixed');
  ok(await sw.get('api/preview/', nav) === 'not ours' && await sw.get('hoop-ninja/api/health') === 'not ours', addr + ' test copies and the save API are left alone');
}
{ // the movie in pieces, as iPad Safari asks
  const w = world('/heat-games/'), sw = w.load(); await sw.start(); const all = fs.readFileSync(REPO + '/hoop-ninja/intro.mp4'), size = all.length;
  const part = range => sw.offline('hoop-ninja/intro.mp4', { headers: { range } });
  let r = await part('bytes=0-1'); ok(r.status === 206 && r.headers.get('content-range') === 'bytes 0-1/' + size && (await r.arrayBuffer()).byteLength === 2, 'movie: first two bytes');
  r = await part('bytes=5000-5099'); ok(Buffer.from(await r.arrayBuffer()).equals(all.subarray(5000, 5100)), 'movie: a middle piece is right');
  r = await part('bytes=' + (size + 5) + '-'); ok(r.status === 416, 'movie: past the end is refused');
}
{ // bad downloads never get saved
  let w = world('/heat-games/'); w.signIn = true; ok(!(await w.load().start()) && !Object.values(w.stores).some(c => c.m.size), 'a Wi-Fi sign-in page is refused, nothing saved');
  w = world('/heat-games/'); const old = fs.mkdtempSync(os.tmpdir() + '/stale-'); fs.mkdirSync(old + '/lanternfall'); fs.writeFileSync(old + '/lanternfall/lanternfall.js', 'an older file');
  w.stale = new Map([['lanternfall/lanternfall.js', old]]); ok(!(await w.load().start()), 'a file from another version is refused');
  w.stale = null; ok(await w.load().start(), 'and the next try works');
  w = world('/heat-games/'); w.breakOn = 'hoop-ninja/intro.mp4'; const sw = w.load(); ok(await sw.start(), 'a movie that can\'t download doesn\'t stop the games being saved');
  let s = await sw.ask('status'); ok(s.have === s.total && s.extrasMissing.length === 1, 'the missing movie is reported'); w.breakOn = null; s = await sw.ask('heal'); ok(!s.extrasMissing.length, 'and fetched later');
  const c = Object.values(w.stores)[0]; await c.delete(ORIGIN + '/heat-games/lanternfall/lanternfall.js'); s = await sw.ask('status'); ok(s.missing[0] === 'lanternfall/lanternfall.js', 'a lost file is noticed');
  s = await sw.ask('heal'); ok(s.have === s.total, 'and fetched again');
}
{ // an update: only what changed is downloaded, and a cut-short update changes nothing
  const next = fs.mkdtempSync(os.tmpdir() + '/next-'); fs.cpSync(REPO, next, { recursive: true, filter: f => !/\/(\.git|node_modules|api)(\/|$)/.test(f) });
  fs.appendFileSync(next + '/lanternfall/lanternfall.js', '\n// next version\n'); fs.writeFileSync(next + '/VERSION', '9.9.9\n'); execFileSync('python3', [next + '/tools/build_sw.py']);
  const w = world('/heat-games/'), one = w.load(); await one.start(); w.site = next; w.asked = []; w.breakOn = 'lanternfall/lanternfall.js'; let two = w.load();
  ok(!(await two.start()) && await body(await one.offline('lanternfall/lanternfall.js')) === read('lanternfall/lanternfall.js'), 'an update cut short: the old version still plays offline');
  w.breakOn = null; w.asked = []; two = w.load(); ok(await two.start(), 'the update installs'); ok(w.asked.length === 1 && w.asked[0] === 'lanternfall/lanternfall.js', 'and downloads only the changed file (' + w.asked + ')');
  const s = await two.ask('status'); ok(s.version === '9.9.9' && s.have === s.total && !s.extrasMissing.length, 'everything is there after the update'); ok(/next version/.test(await body(await two.offline('lanternfall/lanternfall.js'))), 'the new file is used');
  ok(Object.keys(w.stores).length === 1, 'the older copy is cleared'); fs.rmSync(next, { recursive: true });
}
{ // Hoop Ninja saved from the old address, in the same browser
  const seed = async (w, base) => { const c = await w.caches.open('hoop-ninja-offline-v5'); for (const f of ['', 'index.html', 'three.module.min.js']) await c.put(ORIGIN + base + f, new Response('old ' + f)); return c; };
  let w = world('/heat-games/'); let c = await seed(w, '/hoop-ninja/'); await w.caches.open('poe2-companion-v4.37.0'); await w.load().start();
  ok(w.stores['hoop-ninja-offline-v5'] && c.m.size === 3, 'new address: the old address\'s saved Hoop Ninja is not touched'); ok('poe2-companion-v4.37.0' in w.stores, 'the leveling app\'s saved copy is not touched');
  w = world('/hoop-ninja/'); await seed(w, '/hoop-ninja/'); const sw = w.load(); await sw.start(); ok(!('hoop-ninja-offline-v5' in w.stores), 'same address: the old copy is cleared once everything new is saved');
  ok(await body(await sw.offline('three.module.min.js')) === read('hoop-ninja/three.module.min.js'), 'same address: a Hoop Ninja still open from before finds its 3D engine');
  w = world('/hoop-ninja/'); c = await seed(w, '/hoop-ninja/'); w.breakOn = 'lanternfall/index.html'; await w.load().start(); ok(c.m.size === 3, 'same address, download cut short: the old copy stays');
}
{ // no room left on the device
  const next = fs.mkdtempSync(os.tmpdir() + '/room-'); fs.cpSync(REPO, next, { recursive: true, filter: f => !/\/(\.git|node_modules|api)(\/|$)/.test(f) }); fs.writeFileSync(next + '/VERSION', '9.9.8\n'); execFileSync('python3', [next + '/tools/build_sw.py']);
  const w = world('/heat-games/'), one = w.load(); await one.start(); w.site = next; const real = Cache.prototype.put; let full = 'lanternfall/lanternfall.js';
  Cache.prototype.put = async function (r, res) { if (full && this.k(r).endsWith(full)) throw new Error('QuotaExceededError'); return real.call(this, r, res); };
  ok(!(await w.load().start()) && Object.keys(w.stores).length === 1 && (await one.ask('status')).have > 15, 'no room for an update: nothing half-saved, the old version stays whole');
  full = 'intro.mp4'; const two = w.load(); ok(await two.start(), 'no room for the movie only: the update still installs'); const s = await two.ask('status'); ok(s.version === '9.9.8' && s.have === s.total && s.extrasMissing.length === 1, 'and the games are complete'); Cache.prototype.put = real;
  w.caches.open = async () => { throw new Error('storage broken'); }; ok((await two.get('', nav)).status === 200, 'storage broken but online: the page comes from the internet'); fs.rmSync(next, { recursive: true }); }
{ const w = world('/heat-games/'), sw = w.load(); await sw.start(); w.stores = {}; const r = await sw.offline('', nav); ok(r.status === 503 && /Wi-Fi/.test(await r.text()), 'nothing saved and no internet: a friendly page'); }
{ const w = world('/heat-games/'), sw = w.load(); await sw.start(); w.gone = true; ok(await body(await sw.get('hoop-ninja/', nav)) === read('hoop-ninja/index.html'), 'the site disappears: the saved games still open'); }
console.log(bad ? bad + ' FAILED' : 'All ' + n + ' offline checks passed'); process.exit(bad ? 1 : 0);
