// Plays with the guide in Chrome at phone, iPad and desktop sizes: every page, ticks, undo, search, notes, reset, controller, offline.   node tests/guidebrowser.mjs [folder for pictures]
import http from 'http'; import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
let chromium; for (const base of ['/opt/node-tools/node_modules/', process.env.PW_DIR || import.meta.url]) { try { ({ chromium } = createRequire(base)('playwright')); break; } catch (e) {} } if (!chromium) ({ chromium } = createRequire(import.meta.url)('playwright'));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), pics = process.argv[2], types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p.endsWith('/')) p += 'index.html'; try { const b = fs.readFileSync(root + p); r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } }).listen(0); await new Promise(r => srv.on('listening', r));
const U = `http://localhost:${srv.address().port}/`, b = await chromium.launch({ args: ['--no-sandbox'] }); let bad = 0; const ok = (n, v, x = '') => { console.log((v ? 'PASS ' : 'FAIL ') + n + (v ? '' : ' ' + x)); if (!v) bad = 1; };
await Promise.all([[390, 844], [844, 390], [820, 1180], [1180, 820], [1440, 900]].map(async ([w, h]) => {
  const n = `${w}x${h} `, ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(U + 'nrftw-guide/'); await p.waitForSelector('#nextbox');
  for (const t of ['path', 'quests', 'places', 'bosses', 'gear', 'more']) {
    await p.click(`#tabs [data-go=${t}]`); await p.waitForTimeout(60); if (pics) await p.screenshot({ path: `${pics}/${w}-${t}.png` });
    await p.evaluate(() => document.querySelectorAll('main details').forEach(d => { d.open = true; })); await p.waitForTimeout(40);
    const r = await p.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('button,summary,.steps label,.tick')].filter(e => { const q = e.getBoundingClientRect(); return q.width && q.height < 43; }).length, tables: [...document.querySelectorAll('.tablewrap')].filter(e => e.scrollWidth > e.clientWidth + 1).length }));
    ok(n + t + ' fits the screen, buttons are big enough', r.wide <= 0 && !r.small, JSON.stringify(r)); if (pics && w === 390) await p.screenshot({ path: `${pics}/${w}-${t}-open.png`, fullPage: true });
  }
  await p.click('#tabs [data-go=path]'); const first = await p.textContent('#nextbox .big'); await p.click('[data-tick]'); ok(n + 'next step moves on', await p.textContent('#nextbox .big') !== first); ok(n + 'count goes up', /^1 of/.test(await p.evaluate(() => document.getElementById('overall').textContent)));
  await p.click('#toast button'); ok(n + 'undo brings it back', await p.textContent('#nextbox .big') === first); await p.click('[data-tick]');
  await p.reload(); ok(n + 'ticks survive a reload', await p.textContent('#nextbox .big') !== first);
  await p.fill('#q', 'pickaxe'); ok(n + 'search finds the pickaxe', await p.locator('.hit').count() >= 2); await p.fill('#q', '<img src=x>'); ok(n + 'odd search is safe', await p.locator('main img').count() === 0); await p.fill('#q', 'twins'); await p.click('.hit'); await p.waitForTimeout(80); ok(n + 'a result opens its entry', await p.evaluate(() => !!document.querySelector('main details[open]')));
  await p.goBack(); ok(n + 'Back works', await p.evaluate(() => !!document.querySelector('#tabs')));
  await p.goto(U + 'nrftw-guide/#more/notes'); await p.fill('#notes', 'my </textarea><b>note'); await p.reload(); ok(n + 'notes are kept exactly', await p.inputValue('#notes') === 'my </textarea><b>note');
  await p.goto(U + 'nrftw-guide/#more/reset'); await p.click('#reset'); ok(n + 'one tap does not clear', (await p.evaluate(() => Object.keys(JSON.parse(localStorage.nrftwguide_v1).done).length)) === 1); await p.click('#reset');
  ok(n + 'two taps clear, notes stay', await p.evaluate(() => { const s = JSON.parse(localStorage.nrftwguide_v1); return !Object.keys(s.done).length && s.notes.length > 0; })); await p.click('#toast button'); ok(n + 'clearing can be undone', (await p.evaluate(() => Object.keys(JSON.parse(localStorage.nrftwguide_v1).done).length)) === 1);
  for (const junk of ['{', '[]', '{"done":[]}', '5']) { await p.evaluate(j => { localStorage.nrftwguide_v1 = j; }, junk); await p.goto(U + 'nrftw-guide/'); await p.reload(); if (!await p.locator('#nextbox').count()) ok(n + 'opens with a broken save ' + junk, false); }
  ok(n + 'no page errors', !errs.length, errs.join('; '));
  // the main page
  await p.evaluate(() => { localStorage.nrftwguide_v1 = '{"done":{"a-b":1,"c-d":1}}'; }); await p.goto(U); await p.waitForSelector('a.game'); ok(n + 'main page shows the guide and its ticks', /2 steps ticked/.test(await p.textContent('#games')) && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); if (pics) await p.screenshot({ path: `${pics}/${w}-home.png`, fullPage: true });
  await ctx.close(); }));
{ // controller
  const p = await b.newPage({ viewport: { width: 1180, height: 820 } }); await p.addInitScript(() => { const pad = { connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false })), axes: [0, 0, 0, 0] }; window.__pad = pad; navigator.getGamepads = () => [pad]; });
  await p.goto(U + 'nrftw-guide/'); await p.waitForTimeout(150); const press = async k => { await p.evaluate(k => { __pad.buttons[k].pressed = true; }, k); await p.waitForTimeout(60); await p.evaluate(k => { __pad.buttons[k].pressed = false; }, k); await p.waitForTimeout(60); };
  await press(13); ok('controller: a frame appears', await p.locator('.gpf').count() === 1); await press(0); ok('controller: A ticks the step', /^1 of/.test(await p.textContent('#overall')), await p.textContent('#overall'));
  for (let i = 0; i < 4; i++) await press(13); await press(0); ok('controller: A opens a chapter', await p.locator('details[open]').count() >= 1); const y = await p.evaluate(() => scrollY); for (let i = 0; i < 8; i++) await press(13); ok('controller: moving down scrolls', await p.evaluate(() => scrollY) > y);
  await press(5); ok('controller: RB changes section', /quests/.test(p.url())); await press(1); ok('controller: B goes back', !/quests/.test(p.url())); await p.close(); }
{ // offline, served by the shared helper
  const c = await b.newContext(), p = await c.newPage(); await p.goto(U + 'nrftw-guide/'); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 60000 }); await c.setOffline(true); srv.closeAllConnections(); srv.close();
  await p.reload(); ok('works with no internet', await p.locator('#nextbox').count() === 1); }
await b.close(); process.exit(bad);
