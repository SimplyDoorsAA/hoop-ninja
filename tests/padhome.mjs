// The main page with a pretend game controller: the frame moves over every card and button, A opens, B closes.  node tests/padhome.mjs  (needs playwright and Chrome; PW_DIR=folder/ that holds node_modules)
import http from 'http'; import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
let chromium; for (const base of ['/opt/node-tools/node_modules/', process.env.PW_DIR || import.meta.url]) { try { ({ chromium } = createRequire(base)('playwright')); break; } catch (e) { try { ({ chromium } = createRequire(base)('playwright-core')); break; } catch (e2) {} } }
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), types = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p.endsWith('/')) p += 'index.html'; try { const b = fs.readFileSync(root + p); r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } }).listen(0);
await new Promise(r => srv.on('listening', r));
const exe = ['/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find(f => fs.existsSync(f) && fs.statSync(f).isFile());
const b = await chromium.launch(exe ? { executablePath: exe, args: ['--no-sandbox'] } : { args: ['--no-sandbox'] }); let bad = 0; const ok = (name, v, extra = '') => { console.log((v ? 'PASS ' : 'FAIL ') + name + (v ? '' : ' ' + extra)); if (!v) bad = 1; };
for (const [w, h] of [[1180, 820], [844, 390], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } }), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { const pad = { connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false })), axes: [0, 0, 0, 0] }; window.__pad = pad; navigator.getGamepads = () => [pad]; window.__went = []; });
  await p.goto(`http://localhost:${srv.address().port}/index.html`); await p.waitForSelector('a.game');
  await p.evaluate(() => { document.addEventListener('click', e => { const a = e.target.closest('a[href]'); if (a) { e.preventDefault(); window.__went.push(a.getAttribute('href')); } }, true); dispatchEvent(new Event('gamepadconnected')); });
  const press = async n => { await p.evaluate(n => { window.__pad.buttons[n].pressed = true; }, n); await p.waitForTimeout(60); await p.evaluate(n => { window.__pad.buttons[n].pressed = false; }, n); await p.waitForTimeout(60); };
  const cur = () => p.evaluate(() => { const e = document.querySelector('.gpf'); if (!e) return null; const r = e.getBoundingClientRect(); const vis = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)); return { id: e.id || e.getAttribute('href') || e.textContent.trim().slice(0, 20), seen: vis >= Math.min(r.height, innerHeight) * 0.6 }; });
  await p.waitForFunction(() => !/Not saved|Saving/.test(document.body.innerText), null, { timeout: 8000 }).catch(() => {});   // the offline note grows a line when it is done
  await p.waitForTimeout(100);   // every button starts as "held", so nothing is pressed by a button still down from a game
  const seen = new Set(); let allSeen = true; for (const dir of [13, 15, 13, 15, 13, 13, 13, 14, 12, 12, 12, 14, 13, 15, 13, 13, 12, 12, 12, 12, 15, 15, 13, 13]) { await press(dir); const c = await cur(); if (c) { seen.add(c.id); if (!c.seen) allSeen = false; } }
  const want = await p.evaluate(() => [...document.querySelectorAll('a.game')].map(a => a.getAttribute('href')).concat(['gu']));
  ok(`${w}x${h} frame reaches every card and the grown-ups button`, want.every(k => seen.has(k)), JSON.stringify([...seen])); ok(`${w}x${h} framed thing is on screen`, allSeen);
  const goTo = async (id) => { for (const dir of [12, 12, 12, 12, 12, 12, 14, 14, 14, 13, 15, 13, 15, 13, 15, 13, 13, 13]) { const c = await cur(); if (c && c.id === id) return true; await press(dir); } const c = await cur(); return !!c && c.id === id; };
  const firstId = want[0]; await goTo(firstId); const first = await cur(); await press(0); const went = await p.evaluate(() => window.__went);
  ok(`${w}x${h} A opens the framed game`, went.length === 1 && went[0] === firstId && first.id === firstId, JSON.stringify([first, went]));
  await goTo('gu'); let c = await cur(); await press(0); await p.waitForTimeout(150);
  ok(`${w}x${h} A opens For grown-ups`, await p.evaluate(() => document.getElementById('dlg').open), JSON.stringify(c));
  const inside = new Set(); for (let i = 0; i < 14; i++) { await press(13); const q = await p.evaluate(() => { const e = document.querySelector('.gpf'); return e ? [!!e.closest('dialog'), e.id || e.textContent.trim().slice(0, 16)] : null; }); if (q) inside.add(q.join(':')); }
  ok(`${w}x${h} frame stays inside the box`, [...inside].every(k => k.startsWith('true')) && inside.size >= 3, JSON.stringify([...inside]));
  await press(1); await p.waitForTimeout(100); ok(`${w}x${h} B closes it`, await p.evaluate(() => !document.getElementById('dlg').open)); ok(`${w}x${h} no page errors`, !errs.length, errs.join('; '));
  if (w === 1180) { await press(12); await p.screenshot({ path: '/tmp/padhome.jpg', type: 'jpeg', quality: 70 }); }
  await p.close(); }
await b.close(); srv.close(); process.exit(bad);
