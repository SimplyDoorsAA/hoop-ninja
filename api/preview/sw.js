/* Hoop Ninja offline copy: keeps every file on the device so the game plays with no internet.
   Built by tools/build.py from tools/sw.template.js. A new VERSION makes devices pick up the new copy the next time they're online. */
const VERSION = 'v11';
const PREFIX = 'hoop-ninja-preview-';
const CACHE = PREFIX + VERSION;
const FILES = ['./', 'index.html', 'three.module.min.js', 'fonts/lilita-one-latin.woff2', 'fonts/lilita-one-latin-ext.woff2',
               'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const EXTRAS = ['intro.mp4']; // nice to have: if the 6 MB movie can't download, the game still saves and the story cards play instead
const SCOPE_PATH = () => new URL(self.registration.scope).pathname;

// a file only counts if it came straight from this site: no redirect (a hotel or airport Wi-Fi sign-in page) and no error
const get = f => fetch(new Request(f, { cache: 'reload' })).then(r => { if (!r || !r.ok || r.redirected) throw new Error('bad download: ' + f); return r; });
self.addEventListener('install', e => { // all or nothing: every file downloads before any is saved, and the page (6.9 MB) downloads once
  const all = Promise.all(FILES.filter(f => f !== './').map(f => get(f).then(r => [f, r])));
  e.waitUntil(all.then(got => caches.open(CACHE).then(c => Promise.all(got.flatMap(([f, r]) =>
    f === 'index.html' ? [c.put('index.html', r.clone()), c.put('./', r)] : [c.put(f, r)]))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => { // only ever clears this copy's own older caches
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()).then(() => { extras(); })); // the movie downloads after the game is ready, without holding it up
});

const OFFLINE_PAGE = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>Hoop Ninja</title><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#1E2A44;color:#fff;font:20px system-ui,-apple-system,sans-serif;text-align:center;padding:24px;box-sizing:border-box">' +
  '<main><h1 style="font-size:28px">Hoop Ninja isn\'t saved on this device yet</h1><p>Connect to Wi-Fi and open it again. After that it plays with no internet.</p></main>';

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url), scope = SCOPE_PATH();
  if (url.origin !== location.origin || !url.pathname.startsWith(scope)) return;
  if (url.pathname.slice(scope.length).startsWith('api/')) return; // the home-server save API isn't part of this copy
  if (req.mode === 'navigate') {
    e.respondWith(caches.open(CACHE).then(c => c.match('index.html')).then(r => r || fetch(req))
      .catch(() => new Response(OFFLINE_PAGE, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
    return;
  }
  if (req.headers.has('range')) { // the intro movie: iPad Safari asks for it in pieces, so answer each piece from the saved copy
    e.respondWith(caches.open(CACHE).then(c => c.match(req.url, { ignoreSearch: true })).then(hit => hit ? piece(req, hit) : fetch(req)));
    return;
  }
  e.respondWith(caches.open(CACHE).then(c => c.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
    if (res && res.ok && res.type === 'basic' && !req.headers.has('range')) c.put(req, res.clone());
    return res;
  }))));
});

async function piece(req, res) { // a 206 'partial content' answer for a Range request, cut from the saved file
  const blob = await res.blob(), size = blob.size, m = /^bytes=(\d*)-(\d*)$/.exec((req.headers.get('range') || '').trim());
  let start = 0, end = size - 1;
  if (m && m[1] !== '') { start = +m[1]; if (m[2] !== '') end = Math.min(+m[2], size - 1); }
  else if (m && m[2] !== '') start = Math.max(0, size - +m[2]);
  if (!m || start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
  return new Response(blob.slice(start, end + 1), { status: 206, statusText: 'Partial Content', headers: { 'Content-Type': res.headers.get('Content-Type') || 'video/mp4',
    'Content-Range': 'bytes ' + start + '-' + end + '/' + size, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
}
// the intro movie, after the game itself is saved; a failed download is fine (heal tries again later)
let extrasP = null; // one movie download at a time
const extras = () => extrasP || (extrasP = caches.open(CACHE).then(c => Promise.all(EXTRAS.map(f => c.match(new Request(f))
  .then(hit => hit || get(f).then(r => c.put(f, r)).catch(() => {}))))).catch(() => {}).then(() => { extrasP = null; }));
async function status() {
  const c = await caches.open(CACHE), missing = [], extrasMissing = [];
  for (const f of FILES) if (!(await c.match(new Request(f)))) missing.push(f);
  for (const f of EXTRAS) if (!(await c.match(new Request(f)))) extrasMissing.push(f);
  return { version: VERSION, total: FILES.length, have: FILES.length - missing.length, missing, extrasMissing };
}
async function heal() {
  const c = await caches.open(CACHE);
  for (const f of (await status()).missing) { try { const r = await get(f === './' ? 'index.html' : f); await c.put(f, r); } catch (err) {} }
  await extras();
  return status();
}
self.addEventListener('message', e => { // the page asks: is everything saved? / download what's missing
  const port = e.ports && e.ports[0], type = e.data && e.data.type;
  if (!port || (type !== 'status' && type !== 'heal')) return;
  e.waitUntil((type === 'heal' ? heal() : status()).then(s => port.postMessage(s), err => port.postMessage({ error: String(err) })));
});
