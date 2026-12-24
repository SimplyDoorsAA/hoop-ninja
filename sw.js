/* Heat Games: keeps every game on the device so they all play with no internet.
   Built by tools/build_sw.py from tools/sw.heat.template.js. Don't edit sw.js by hand: the file list and the version come from the files themselves. */
const RELEASE = '1.21.0', HASH = '2ef7ebdba2';
const FILES = {
 "apple-touch-icon.png": "f3f043dde26a",
 "art/hoop-ninja.jpg": "11ca3efbc840",
 "art/lanternfall.jpg": "f4de624d4e46",
 "art/wickdelve.jpg": "80cde1d58d6c",
 "fonts/lilita-one-latin-ext.woff2": "159522b82d65",
 "fonts/lilita-one-latin.woff2": "8d6cd0f29873",
 "hoop-ninja/apple-touch-icon.png": "ecd86d7abc58",
 "hoop-ninja/fonts/lilita-one-latin-ext.woff2": "159522b82d65",
 "hoop-ninja/fonts/lilita-one-latin.woff2": "8d6cd0f29873",
 "hoop-ninja/icon-192.png": "38c84494aedb",
 "hoop-ninja/icon-512.png": "2f7a0e424650",
 "hoop-ninja/index.html": "49757f2901cd",
 "hoop-ninja/manifest.webmanifest": "85f75f3cd822",
 "hoop-ninja/three.module.min.js": "08fd7545d13d",
 "icon-192.png": "d43a82639c3f",
 "icon-512.png": "f4a8556d2735",
 "index.html": "b6fa228e581c",
 "lanternfall/apple-touch-icon.png": "8d4a35454784",
 "lanternfall/icon-192.png": "7cf719fd6a21",
 "lanternfall/icon-512.png": "6718203b1c73",
 "lanternfall/index.html": "c4ea1b973f50",
 "lanternfall/lanternfall.js": "1b16aec45584",
 "lanternfall/manifest.webmanifest": "e22018fe7c02",
 "manifest.webmanifest": "717a382c1012",
 "move.js": "b493bea69b80",
 "wickdelve/apple-touch-icon.png": "4358353ceb25",
 "wickdelve/art.js": "f55a5bd38bb7",
 "wickdelve/bosses.js": "44c372f4f0f1",
 "wickdelve/build.js": "27046966f16b",
 "wickdelve/camp.js": "ffe705dcb6b7",
 "wickdelve/feats.js": "58fc54e82d1d",
 "wickdelve/fx.js": "d2f313a385f0",
 "wickdelve/gamepad.js": "2184d3c8ef7e",
 "wickdelve/gore.js": "5850ec44f8bf",
 "wickdelve/hero.js": "8a1b5cd91b00",
 "wickdelve/icon-192.png": "885107db2811",
 "wickdelve/icon-512.png": "94a6776d3aeb",
 "wickdelve/index.html": "1fea9735f97b",
 "wickdelve/manifest.webmanifest": "e49792057d8a",
 "wickdelve/monster.js": "7a58c383d56c",
 "wickdelve/monsters2.js": "f86a42b1b582",
 "wickdelve/pad.js": "a8c325ebf760",
 "wickdelve/run.js": "f84b3f89a7f7",
 "wickdelve/scenery.js": "08f7359f099f",
 "wickdelve/sound.js": "e515cd36fe9e",
 "wickdelve/three.module.min.js": "08fd7545d13d",
 "wickdelve/wilds.js": "5b6aeecc8770"
};
const EXTRAS = {"hoop-ninja/intro.mp4": "7c66c4dc0a45"}; // nice to have: if Hoop Ninja's 6 MB movie can't download, everything else is still saved
const SCOPE = new URL(self.registration.scope).pathname;
const PREFIX = 'heat-games' + SCOPE + '@', CACHE = PREFIX + HASH; // the folder is in the name, so a copy at another address is never touched
const MARK = '__files.json'; // each saved copy lists its files, so an update only downloads what changed
const at = p => new URL(p, self.registration.scope).href;
const LEGACY = 'hoop-ninja-offline-'; // the saved copy from before Heat Games, when Hoop Ninja was the whole site

// a file only counts if it came straight from this site (no Wi-Fi sign-in page) and is exactly the file this version was built with
async function get(p, hash) {
  const r = await fetch(new Request(at(p) + '?h=' + hash, { cache: 'reload' }));
  if (!r || !r.ok || r.redirected) throw new Error('bad download: ' + p);
  if (self.crypto && crypto.subtle) {
    const d = new Uint8Array(await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer()));
    const got = Array.from(d.slice(0, 6), b => b.toString(16).padStart(2, '0')).join('');
    if (got !== hash) throw new Error('not this version yet: ' + p);
  }
  return r;
}
async function older() { // what earlier saved copies of this same site already hold
  const have = {};
  for (const k of await caches.keys()) {
    if (!k.startsWith(PREFIX) || k === CACHE) continue;
    const c = await caches.open(k), m = await c.match(at(MARK)); if (!m) continue;
    let list = {}; try { list = await m.json(); } catch (e) {}
    for (const p in list) have[p] = { hash: list[p], c };
  }
  return have;
}
async function fetchOrCopy(p, hash, have) {
  if (have[p] && have[p].hash === hash) { const r = await have[p].c.match(at(p)); if (r) return r; }
  return get(p, hash);
}
self.addEventListener('install', e => { // all or nothing: every file is ready before any is saved, so an update cut short changes nothing
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE && !(await (await caches.open(k)).match(at(MARK)))) await caches.delete(k); // left by a download that was cut short
    const have = await older(), again = !!(await (await caches.open(CACHE)).match(at(MARK)));
    const got = await Promise.all(Object.keys(FILES).map(async p => [p, await fetchOrCopy(p, FILES[p], have)]));
    try {
      const c = await caches.open(CACHE);
      await Promise.all(got.map(([p, r]) => c.put(at(p), r)));
      await c.put(at(MARK), new Response(JSON.stringify(Object.assign({}, FILES, EXTRAS)), { headers: { 'Content-Type': 'application/json' } }));
    } catch (err) { if (!again) await caches.delete(CACHE); throw err; } // no room: leave nothing half-saved, the version before keeps working
    try { // the movie last: if there's no room for it, the games are still saved
      const c = await caches.open(CACHE);
      for (const p in EXTRAS) if (have[p] && have[p].hash === EXTRAS[p]) { const r = await have[p].c.match(at(p)); if (r) await c.put(at(p), r); }
    } catch (err) {}
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) {
      if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
      else if (k.startsWith(LEGACY)) { // only clears files saved from this same address; a Hoop Ninja saved from another address keeps working
        const c = await caches.open(k); let left = 0;
        for (const r of await c.keys()) { if (new URL(r.url).pathname.startsWith(SCOPE)) await c.delete(r); else left++; }
        if (!left) await caches.delete(k);
      }
    }
    await self.clients.claim();
    extras(); // the movie downloads after the games are ready, without holding them up
  })());
});

const OFFLINE_PAGE = '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>Heat Games</title><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#1c0f1d;color:#fff;font:20px system-ui,-apple-system,sans-serif;text-align:center;padding:24px;box-sizing:border-box">' +
  '<main><h1 style="font-size:28px">Heat Games isn\'t saved on this device yet</h1><p>Connect to Wi-Fi and open it again. After that the games play with no internet.</p></main></html>';

function fileFor(rel, navigate) { // the saved file an address means, or null
  if (navigate && (rel === '' || rel.endsWith('/'))) rel += 'index.html';
  if (rel in FILES || rel in EXTRAS) return rel;
  if (!navigate && 'hoop-ninja/' + rel in Object.assign({}, FILES, EXTRAS)) return 'hoop-ninja/' + rel; // a Hoop Ninja left open from before Heat Games still finds its files
  return null;
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return;
  const rel = url.pathname.slice(SCOPE.length);
  if (rel.startsWith('api/') || rel.includes('/api/')) return; // test copies and a home server's save API aren't part of this
  if (req.mode === 'navigate') {
    if (rel + '/index.html' in FILES) { e.respondWith(Response.redirect(at(rel + '/') + url.search, 302)); return; } // "/lanternfall" -> "/lanternfall/"
    const p = fileFor(rel, true);
    e.respondWith(saved(p).then(r => r || fetch(req))
      .catch(() => new Response(OFFLINE_PAGE, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
    return;
  }
  const p = fileFor(rel, false);
  if (!p) return;
  if (req.headers.has('range')) e.respondWith(saved(p).then(hit => hit ? piece(req, hit) : fetch(req))); // iPad Safari asks for a movie in pieces
  else e.respondWith(saved(p).then(hit => hit || fetch(req)));
});
const saved = p => p ? caches.open(CACHE).then(c => c.match(at(p))).catch(() => undefined) : Promise.resolve(undefined);

async function piece(req, res) { // a 206 'partial content' answer for a Range request, cut from the saved file
  const blob = await res.blob(), size = blob.size, m = /^bytes=(\d*)-(\d*)$/.exec((req.headers.get('range') || '').trim());
  let start = 0, end = size - 1;
  if (m && m[1] !== '') { start = +m[1]; if (m[2] !== '') end = Math.min(+m[2], size - 1); }
  else if (m && m[2] !== '') start = Math.max(0, size - +m[2]);
  if (!m || start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
  return new Response(blob.slice(start, end + 1), { status: 206, statusText: 'Partial Content', headers: { 'Content-Type': res.headers.get('Content-Type') || 'video/mp4',
    'Content-Range': 'bytes ' + start + '-' + end + '/' + size, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
}
let extrasP = null; // one movie download at a time
const extras = () => extrasP || (extrasP = caches.open(CACHE).then(c => Promise.all(Object.keys(EXTRAS).map(p => c.match(at(p))
  .then(hit => hit || get(p, EXTRAS[p]).then(r => c.put(at(p), r)).catch(() => {}))))).catch(() => {}).then(() => { extrasP = null; }));
async function status() {
  const c = await caches.open(CACHE), missing = [], extrasMissing = [], all = Object.keys(FILES);
  for (const p of all) if (!(await c.match(at(p)))) missing.push(p);
  for (const p in EXTRAS) if (!(await c.match(at(p)))) extrasMissing.push(p);
  return { version: RELEASE, total: all.length, have: all.length - missing.length, missing, extrasMissing };
}
async function heal() {
  const c = await caches.open(CACHE);
  for (const p of (await status()).missing) { try { await c.put(at(p), await get(p, FILES[p])); } catch (err) {} }
  await extras();
  return status();
}
self.addEventListener('message', e => { // a page asks: is everything saved? / download what's missing
  const port = e.ports && e.ports[0], type = e.data && e.data.type;
  if (!port || (type !== 'status' && type !== 'heal')) return;
  e.waitUntil((type === 'heal' ? heal() : status()).then(s => port.postMessage(s), err => port.postMessage({ error: String(err) })));
});
