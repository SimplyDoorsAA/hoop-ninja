"""Writes wickdelve2/sw.js: every file Wickdelve V2 needs, with a fingerprint, so it opens with no internet. Run after any change in wickdelve2/. --check only compares.
Wickdelve V2 has a helper of its own, so its size can never hold up the saved copies of the other games."""
import hashlib, json, os, sys
G = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'wickdelve2'); SKIP = {'sw.js', 'look.html', 'pose.html', 'figs.html', 'package.json'}
names = sorted(os.path.relpath(os.path.join(d, f), G) for d, _, fs in os.walk(G) for f in fs if not f.startswith('.') and f not in SKIP)
files = {n: hashlib.sha256(open(os.path.join(G, n), 'rb').read()).hexdigest()[:12] for n in names}
h = hashlib.sha256(json.dumps(files).encode()).hexdigest()[:10]
out = """/* Wickdelve V2 offline. Made by tools/build_sw_wickdelve2.py */
const PRE = 'wickdelve2-', NAME = PRE + '%s', FILES = %s;
const bare = u => { const p = new URL(u, self.registration.scope); return p.origin + p.pathname; };
self.addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(NAME), old = []; for (const k of await caches.keys()) if (k.startsWith(PRE) && k !== NAME) old.push(await caches.open(k)); const get = async f => { const key = bare(f) + '?' + FILES[f]; for (const o of old) { const r = await o.match(key); if (r) return c.put(key, r); } const r = await fetch(f, { cache: 'reload' }); if (!r.ok || r.redirected) throw new Error(f); if (self.crypto && crypto.subtle) { const d = new Uint8Array(await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer())); if (Array.from(d.slice(0, 6), b => b.toString(16).padStart(2, '0')).join('') !== FILES[f]) throw new Error('not this version yet: ' + f); } await c.put(key, r); }; const q = Object.keys(FILES); await Promise.all([0, 1, 2, 3, 4, 5].map(async () => { while (q.length) await get(q.shift()); })); await self.skipWaiting(); })()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith(PRE) && k !== NAME) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET') return; const u = bare(e.request.url), s = self.registration.scope; if (!u.startsWith(s)) return; let f = u.slice(s.length) || 'index.html'; if (!(f in FILES)) return; e.respondWith((async () => { const c = await caches.open(NAME), r = await c.match(bare(f) + '?' + FILES[f]); return r || fetch(e.request); })()); });
""" % (h, json.dumps(files, indent=0))
p = os.path.join(G, 'sw.js')
if '--check' in sys.argv: ok = os.path.exists(p) and open(p).read() == out; print('PASS' if ok else 'FAIL', 'sw.js matches'); sys.exit(0 if ok else 1)
open(p, 'w').write(out); print('sw.js', h, len(files), 'files')
