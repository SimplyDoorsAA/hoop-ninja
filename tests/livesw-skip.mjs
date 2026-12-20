// The live v1 sw.js (repo root) must not answer, or cache, anything under /hoop-ninja/api/preview/.  node tests/livesw-skip.mjs ROOT_SW_JS
import fs from 'fs'; import vm from 'vm';
const scope = 'https://simplydoorsaa.github.io/hoop-ninja/'; const L = {}; let puts = 0;
const caches = { async open() { return { match: async () => null, put: async () => { puts++; } }; } };
const ctx = vm.createContext({ self: { addEventListener: (t, f) => (L[t] = f), registration: { scope } }, caches, fetch: async () => ({ ok: true, type: 'basic', clone() { return this; } }), URL, location: new URL(scope + 'sw.js') });
vm.runInContext(fs.readFileSync(process.argv[2], 'utf8'), ctx);
let bad = 0;
for (const [p, mode] of [['api/preview/', 'navigate'], ['api/preview/index.html', 'navigate'], ['api/preview/three.module.min.js', 'cors'], ['api/preview/sw.js', 'cors'], ['api/preview/fonts/lilita-one-latin.woff2', 'cors']]) {
  let took = false; L.fetch({ request: { url: scope + p, method: 'GET', mode, headers: { has: () => false } }, respondWith: () => (took = true) });
  console.log((took ? 'FAIL ' : 'PASS ') + 'live sw leaves ' + p + ' alone'); if (took) bad++; }
console.log((puts ? 'FAIL ' : 'PASS ') + 'live cache never written'); process.exit(bad + (puts ? 1 : 0));
