// The move in a real browser: an old icon and a new icon as two separate browsers.  Serve the repo on port 8931, then: node tests/movebrowser.mjs  (needs playwright and Chrome)
import { createRequire } from 'module'; const require = createRequire('/opt/node-tools/node_modules/'); 
let pw; try { pw = require('playwright'); } catch (e) { pw = (await import(process.env.PW)).default; }
const { chromium } = pw; import fs from 'fs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const U = 'http://127.0.0.1:8931/';
let bad = 0; const ok = (c, n) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
const seed = { 'hoopninja-household': JSON.stringify({ v: 2, order: ['pa', 'pb'], profiles: { pa: { id: 'pa', name: 'TANER', t: 100, dojo: { coins: 900 } }, pb: { id: 'pb', name: 'ELA', t: 90, dojo: { coins: 20 } } } }), 'hoopninja-current': 'pb',
  'lanternfall_save_v1': JSON.stringify({ hero: { name: 'Mira' }, level: 7, best: 12 }), 'wickdelve_save_v1': JSON.stringify({ level: 9, best: 14 }) };
const grab = p => p.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^(hoopninja-|lanternfall_|wickdelve_)/.test(k)) o[k] = localStorage.getItem(k); } return o; });
const A = await b.newContext({ viewport: { width: 1180, height: 820 }, acceptDownloads: true }), a = await A.newPage(); const errs = []; a.on('pageerror', e => errs.push(e.message));
await a.goto(U); await a.evaluate(s => { for (const k in s) localStorage.setItem(k, s[k]); }, seed); await a.reload();
await a.goto(U + 'lanternfall/'); await a.waitForSelector('.lf-camp'); await a.evaluate(() => { localStorage.removeItem('lanternfall_save_v1'); }); await a.reload(); await a.waitForSelector('[data-k=begin]'); await a.click('[data-k=begin]'); await a.waitForTimeout(1500); const realL = await a.evaluate(() => localStorage.getItem('lanternfall_save_v1')); console.log('real hero', JSON.parse(realL).hero && JSON.parse(realL).hero.name); seed['lanternfall_save_v1'] = realL; await a.evaluate(() => localStorage.removeItem('wickdelve_save_v1')); await a.goto(U + 'wickdelve/'); await a.waitForFunction(() => !!localStorage.getItem('wickdelve_save_v1'), null, { timeout: 20000 }).catch(() => {}); const W = lv => a.evaluate(lv => { const w = JSON.parse(localStorage.getItem('wickdelve_save_v1')); w.level = lv; w.best = lv + 5; w.glints = 123; return JSON.stringify(w); }, lv); seed['wickdelve_save_v1'] = await W(9); const W30 = await W(30); await a.evaluate(s => localStorage.setItem('wickdelve_save_v1', s), seed['wickdelve_save_v1']); await a.goto(U);
await a.click('#gu'); const [dl] = await Promise.all([a.waitForEvent('download'), a.click('#mvSave')]); await dl.saveAs('/tmp/mv/saves.json');
ok(/heat-games-saves-\d{4}-\d\d-\d\d\.json/.test(dl.suggestedFilename()), 'old icon: a file is saved, ' + dl.suggestedFilename());
ok(/Hoop Ninja \(2 ninjas\), Lanternfall \(.+, level \d+\), Wickdelve \(level 9\)/.test(await a.textContent('#mvMsg')), 'it says what is inside');
const before = await grab(a); ok(Object.keys(seed).every(k => before[k] === seed[k]), 'saving changed nothing in the old icon');
await a.locator('#mvSave').scrollIntoViewIfNeeded(); await a.screenshot({ path: '/tmp/mv/old.png' });
const B = await b.newContext({ viewport: { width: 1180, height: 820 } }), n = await B.newPage(); n.on('pageerror', e => errs.push(e.message));
await n.goto(U); ok(!(await n.textContent('#games')).includes('TANER'), 'new icon starts with no players'); await n.click('#gu');
ok(/127\.0\.0\.1:8931\/$/.test(await n.textContent('#addr')), 'shows the address to type');
await n.setInputFiles('#mvPick', '/tmp/mv/saves.json'); await n.waitForSelector('#mvMsg p');
const after = await grab(n); ok(JSON.stringify(Object.keys(after).sort().map(k => [k, after[k]])) === JSON.stringify(Object.keys(before).sort().map(k => [k, before[k]])), 'new icon: every save is letter-for-letter the same as the old icon');
const cards = await n.textContent('#games'); ok(/Ninjas: TANER, ELA/.test(cards) && /level \d/.test(cards) && /Level 9, deepest floor 14/.test(cards), 'the three cards show the players');
await n.locator('#mvMsg').scrollIntoViewIfNeeded(); await n.screenshot({ path: '/tmp/mv/new.png' });
await n.evaluate(s => localStorage.setItem('wickdelve_save_v1', s), W30); await n.evaluate(() => { document.getElementById('mvPick').value = ''; }); await n.setInputFiles('#mvPick', '/tmp/mv/saves.json'); await n.waitForFunction(() => /NOT changed/.test(document.getElementById('mvMsg').textContent));
ok((await grab(n))['wickdelve_save_v1'] === W30, 'a different hero already here is kept');
fs.writeFileSync('/tmp/mv/junk.json', '{"hello":1}'); await n.setInputFiles('#mvPick', '/tmp/mv/junk.json'); await n.waitForFunction(() => /isn.t a Heat Games/.test(document.getElementById('mvMsg').textContent)); ok(true, 'a wrong file is refused');
// the games still open with the carried saves
for (const g of ['hoop-ninja/', 'lanternfall/', 'wickdelve/']) { await n.goto(U + g); await n.waitForTimeout(2500); }
const end = await grab(n); console.log(Object.keys(end).join(), W30.slice(0,160), '\n', end['wickdelve_save_v1'].slice(0,160), JSON.parse(end['lanternfall_save_v1']).hero.name); ok(JSON.parse(end['hoopninja-household']).profiles.pa.dojo.coins === 900 && JSON.parse(end['lanternfall_save_v1']).hero.name === JSON.parse(seed['lanternfall_save_v1']).hero.name && JSON.parse(end['wickdelve_save_v1']).level === 30 && JSON.parse(end['wickdelve_save_v1']).glints >= 123, 'after opening each game the ninjas and hero are still there');
// phone size
const C = await b.newContext({ viewport: { width: 390, height: 844 } }), c = await C.newPage(); await c.goto(U); await c.click('#gu'); await c.locator('#mvSave').scrollIntoViewIfNeeded();
ok(await c.evaluate(() => document.getElementById('dlg').scrollWidth <= document.getElementById('dlg').clientWidth + 1), 'fits a phone with no sideways scroll'); await c.screenshot({ path: '/tmp/mv/phone.png' });
ok(errs.length === 0, 'no page errors ' + errs.join(' | ')); await b.close(); process.exit(bad ? 1 : 0);
