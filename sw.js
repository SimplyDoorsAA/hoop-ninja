/* Hoop Ninja offline copy: keeps every file on the device so the game plays with no internet.
   Change VERSION whenever a file changes, so devices pick up the new copy the next time they're online. */
const VERSION = 'v1';
const CACHE = 'hoop-ninja-offline-' + VERSION;
const FILES = ['./', 'index.html', 'three.module.min.js', 'fonts/lilita-one-latin.woff2', 'fonts/lilita-one-latin-ext.woff2',
               'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('hoop-ninja-offline-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  if (url.pathname.includes('/api/')) return; // the home-server save API isn't part of this copy
  if (req.mode === 'navigate') {
    e.respondWith(caches.open(CACHE).then(c => c.match('index.html')).then(r => r || fetch(req)));
    return;
  }
  e.respondWith(caches.open(CACHE).then(c => c.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
    if (res && res.ok && res.type === 'basic' && !req.headers.has('range')) c.put(req, res.clone());
    return res;
  }))));
});
