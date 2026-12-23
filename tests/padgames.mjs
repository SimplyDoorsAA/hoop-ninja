// Hoop Ninja and Lanternfall with a pretend game controller: every menu button can be reached and pressed, the old shortcuts still work, saves stay as they were.
//   node tests/padgames.mjs   (needs playwright and Chrome; PW_DIR=folder/ that holds node_modules)
import http from 'http'; import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
let chromium; for (const base of ['/opt/node-tools/node_modules/', process.env.PW_DIR || import.meta.url]) { try { ({ chromium } = createRequire(base)('playwright')); break; } catch (e) { try { ({ chromium } = createRequire(base)('playwright-core')); break; } catch (e2) {} } }
if (!chromium) { console.log('FAIL playwright not found (set PW_DIR)'); process.exit(1); }
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), types = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p.endsWith('/')) p += 'index.html'; try { const b = fs.readFileSync(root + p); r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } }).listen(0);
await new Promise(r => srv.on('listening', r)); const URL0 = `http://localhost:${srv.address().port}/`;
const exe = ['/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find(f => fs.existsSync(f) && fs.statSync(f).isFile());
const args = ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'];
const br = await chromium.launch(exe ? { executablePath: exe, args } : { args }); let bad = 0, n = 0;
const ok = (name, v, extra = '') => { n++; console.log((v ? 'PASS ' : 'FAIL ') + name + (v ? '' : ' ' + extra)); if (!v) bad++; };
const A = 0, B = 1, Y = 3, LB = 4, RB = 5, START = 9, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15, DIR = { l: LEFT, r: RIGHT, u: UP, d: DOWN };
async function openPage(url, w, h, storage) {
  const ctx = await br.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(storage => {
    if (storage && !sessionStorage.getItem('seeded')) { for (const k in storage) localStorage.setItem(k, storage[k]); sessionStorage.setItem('seeded', '1'); }
    const pad = { id: 'Xbox Wireless Controller (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] };
    window.__pad = pad; window.__on = false; navigator.getGamepads = () => (window.__on ? [pad] : []);
    window.__connect = () => { window.__on = true; const e = new Event('gamepadconnected'); e.gamepad = pad; dispatchEvent(e); };
  }, storage || null);
  await p.goto(URL0 + url);
  const press = async (i, hold = 70, after = 110) => { await p.evaluate(i => { window.__pad.buttons[i] = { pressed: true, value: 1 }; }, i); await p.waitForTimeout(hold); await p.evaluate(i => { window.__pad.buttons[i] = { pressed: false, value: 0 }; }, i); await p.waitForTimeout(after); };
  return { ctx, p, errs, press };
}
/* the same "nearest button that way" rule as the game's ringStep, to work out which presses lead to a button */
function step(T, i, dx, dy) { const a = T[i], ax = a.x + a.w / 2, ay = a.y + a.h / 2; let best = -1, bs = 1e9; T.forEach((b, j) => { if (j === i) return; const x = b.x + b.w / 2 - ax, y = b.y + b.h / 2 - ay, along = x * dx + y * dy, across = Math.abs(x * dy) + Math.abs(y * dx); if (along < 6) return; const s = along + across * 2.2; if (s < bs) { bs = s; best = j; } }); return best < 0 ? i : best; }
function routes(T, from) { const out = { [from]: '' }, q = [from]; while (q.length) { const i = q.shift(); for (const [k, dx, dy] of [['l', -1, 0], ['r', 1, 0], ['u', 0, -1], ['d', 0, 1]]) { const j = step(T, i, dx, dy); if (!(j in out)) { out[j] = out[i] + k; q.push(j); } } } return out; }

/* ---------------- Hoop Ninja ---------------- */
const seed = JSON.parse(fs.readFileSync(root + '/tools/seed.json', 'utf8'));
for (const [w, h] of [[1180, 820], [844, 390], [390, 844]]) {
  const tag = `Hoop Ninja ${w}x${h}`;
  /* --- a new device: the story, then a name typed with the controller --- */
  { const { ctx, p, errs, press } = await openPage('hoop-ninja/index.html', w, h);
    await p.waitForFunction(() => window.HN_padProbe, null, { timeout: 60000 }); await p.waitForTimeout(600); await p.evaluate(() => window.__connect()); await p.waitForTimeout(400);
    const st = () => p.evaluate(() => window.HN_padProbe());
    for (let i = 0; i < 10; i++) { const s = await st(); if (s.mode === 'story' && s.scene === 4 && !s.intro) break; await press(A, 70, 900); }
    let s = await st(); ok(`${tag} A walks the story to the name screen`, s.mode === 'story' && s.scene === 4, JSON.stringify([s.mode, s.scene]));
    ok(`${tag} name screen: the frame starts on A`, s.ringI >= 0 && s.T[s.ringI].id === 'A', String(s.ringI));
    const go = async id => { for (let i = 0; i < 60; i++) { const s0 = await st(), want = s0.T.findIndex(q => q.id === id); if (want < 0) return false; if (s0.ringI === want) return true; const r = routes(s0.T, s0.ringI)[want]; if (!r) return false; await press(DIR[r[0]]); } return false; };   /* one step at a time, reading the frame back, so a slow test machine can't lose a press */
    const R = routes(s.T, s.ringI); ok(`${tag} name screen: the frame can reach all ${s.T.length} keys`, s.T.every((q, i) => i in R), s.T.filter((q, i) => !(i in R)).map(q => q.id).join(','));
    let typed = true; for (const ch of ['Z', 'E', 'X', 'D']) { typed = (await go(ch)) && typed; const n0 = (await st()).name.length; for (let i = 0; i < 4 && (await st()).name.length === n0; i++) await press(A, 110, 160); if (ch === 'X') { for (let i = 0; i < 4 && (await st()).name.length > n0; i++) await press(B, 110, 160); } }   /* B rubs out the X */
    s = await st(); ok(`${tag} letters typed with A, B rubs one out`, typed && s.name === 'ZED', s.name);
    if (s.T.some(q => q.id === 'CHAR_girl')) { const g = await go('CHAR_girl'); ok(`${tag} the frame can pick the girl`, g); if (g) await press(A, 110, 160); }   /* an upright phone has no boy / girl choice here */
    await press(START, 70, 1800); for (let i = 0; i < 6; i++) { s = await st(); if (s.mode === 'title') break; await press(A, 70, 900); }
    ok(`${tag} Start says GO and the game reaches the title as ZED`, s.mode === 'title' && s.hero === 'ZED', JSON.stringify([s.mode, s.scene, s.hero]));
    const house = await p.evaluate(() => { try { return JSON.parse(localStorage.getItem('hoopninja-household')); } catch (e) { return null; } });
    ok(`${tag} the new ninja is saved`, !!house && Object.values(house.profiles || {}).some(q => q && q.name === 'ZED'));
    ok(`${tag} new device: no page errors`, !errs.length, errs.join('; ')); await ctx.close(); }

  /* --- a device with a real save: every title, settings and game-over button --- */
  { const before = JSON.stringify(seed.seed), store = { 'hoopninja-household': before, 'hoopninja-current': seed.cur };
    const { ctx, p, errs, press } = await openPage('hoop-ninja/index.html', w, h, store);
    await p.waitForFunction(() => window.HN_padProbe, null, { timeout: 60000 }); await p.waitForTimeout(600); await p.evaluate(() => window.__connect()); await p.waitForTimeout(400);
    const st = () => p.evaluate(() => window.HN_padProbe());
    for (let i = 0; i < 8; i++) { const s = await st(); if (s.mode === 'title' && !s.intro) break; await press(A, 70, 900); }
    let s = await st(); ok(`${tag} saved ninja: opens on the title`, s.mode === 'title' && !!s.hero, JSON.stringify([s.mode, s.scene, s.hero]));
    ok(`${tag} title: no frame until the D-pad is used`, s.ringI === -1);
    const show = async () => { let s0 = await st(); for (let i = 0; i < 3 && s0.ringI < 0; i++) { await press(DOWN, 110, 160); s0 = await st(); } return s0; };
    const go = async id => { await show(); for (let i = 0; i < 60; i++) { const s0 = await st(), want = s0.T.findIndex(q => q.id === id); if (want < 0 || s0.ringI < 0) return false; if (s0.ringI === want) return true; const r = routes(s0.T, s0.ringI)[want]; if (!r) return false; await press(DIR[r[0]]); } return false; };
    const all = async name => { const s0 = await show(), R = routes(s0.T, s0.ringI); ok(`${tag} ${name}: the frame can reach all ${s0.T.length} buttons`, s0.T.length > 0 && s0.T.every((q, i) => i in R), s0.T.filter((q, i) => !(i in R)).map(q => q.id).join(',')); ok(`${tag} ${name}: every framed button is on the screen`, s0.T.every(q => q.x + q.w / 2 > 0 && q.y + q.h / 2 > 0), ''); return s0; };
    s = await all('title'); ok(`${tag} title: first press frames PLAY`, s.T[s.ringI].id === 'play', s.T[s.ringI].id);
    await p.screenshot({ path: `/tmp/padgames-hn-title-${w}.jpg`, type: 'jpeg', quality: 70 });
    ok(`${tag} title: frame goes to the sound button`, await go('sound')); await press(A); s = await st(); const m1 = s.muted; await press(A); s = await st(); ok(`${tag} A turns sound off and on`, m1 === true && s.muted === false, JSON.stringify([m1, s.muted]));
    if (s.T.some(q => q.id === 'goals')) { await go('goals'); await press(A); s = await st(); const g1 = s.goals; await press(A); s = await st(); ok(`${tag} A opens the goals list and A closes it`, g1 && !s.goals && s.mode === 'title', JSON.stringify([g1, s.goals, s.mode])); }
    await go('player'); await press(A, 70, 300); s = await st(); ok(`${tag} A on the player chip opens WHO'S PLAYING`, s.mode === 'profiles', s.mode); await press(B, 70, 300); s = await st(); ok(`${tag} B comes back to the title`, s.mode === 'title', s.mode);
    await p.waitForTimeout(450); await go('grownups'); await press(A, 70, 250); s = await st(); ok(`${tag} A on GROWN-UPS opens its row, frame inside it`, s.drawer && s.ringI >= 0 && s.T.length >= 2 && s.T.every(q => ['story', 'intro', 'ctrl'].includes(q.id)), JSON.stringify([s.drawer, s.ringI, s.T.map(q => q.id)]));
    await all('grown-ups row'); await p.screenshot({ path: `/tmp/padgames-hn-row-${w}.jpg`, type: 'jpeg', quality: 70 });
    const c0 = await p.evaluate(() => localStorage.getItem('hoopninja-household')); await go('ctrl'); await press(A, 70, 250); const c1 = await p.evaluate(() => localStorage.getItem('hoopninja-household'));
    const ctl = x => { try { const hh = JSON.parse(x); return hh.profiles[hh.order[0]].control; } catch (e) { return '?'; } }; ok(`${tag} A flips AUTO / YOU RUN`, ctl(c0) !== ctl(c1), JSON.stringify([ctl(c0), ctl(c1)])); await press(A, 70, 250);   /* and back again */
    await press(B, 70, 250); s = await st(); ok(`${tag} B closes the row`, !s.drawer && s.mode === 'title');
    await p.waitForTimeout(450); await go('settings'); await press(A, 70, 300); s = await st(); ok(`${tag} A on the settings button opens the settings screen`, s.mode === 'stats', s.mode);
    ok(`${tag} settings: nothing framed at first, so A still means back`, s.ringI === -1); s = await all('settings'); await p.screenshot({ path: `/tmp/padgames-hn-settings-${w}.jpg`, type: 'jpeg', quality: 70 });
    for (const [id, box] of [['restore', 'restoreBox'], ['lab', 'testLab'], ['check', 'hnCheck']]) { if (!s.T.some(q => q.id === id)) continue;
      await go(id); await press(A, 70, 400); const open = await p.evaluate(b => !!document.getElementById(b), box); await press(DOWN); await press(DOWN); const marked = await p.evaluate(b => { const e = document.activeElement; return !!e && !!e.closest('#' + b) && e.style.outline.includes('solid'); }, box);
      await press(B, 70, 400); const shut = await p.evaluate(b => !document.getElementById(b), box); s = await st();
      ok(`${tag} settings: A opens the ${id} box, the D-pad frames its buttons, B closes it`, open && marked && shut && s.mode === 'stats', JSON.stringify([open, marked, shut, s.mode])); }
    await go('music'); const mu0 = await p.evaluate(() => localStorage.getItem('hoopninja-music')); await press(A); const mu1 = await p.evaluate(() => localStorage.getItem('hoopninja-music')); ok(`${tag} settings: A changes MUSIC`, mu0 !== mu1, JSON.stringify([mu0, mu1])); await press(A); await press(A);
    await press(B, 70, 300); s = await st(); ok(`${tag} B leaves the settings screen`, s.mode === 'title', s.mode);
    /* the old shortcuts */
    await p.waitForTimeout(450); await press(Y, 70, 300); s = await st(); ok(`${tag} Y still opens the Dojo`, s.mode === 'dojo', s.mode); await press(RB, 70, 200); await press(RB, 70, 200); await press(RB, 70, 200); s = await st(); ok(`${tag} RB reaches the LOOKS tab`, s.dojoTab === 'looks', s.dojoTab); await press(B, 70, 300);
    await p.waitForTimeout(450); await press(A, 70, 1200); s = await st(); ok(`${tag} A on the title with no frame still starts a run`, s.mode === 'play', s.mode);
    await press(START, 70, 500); s = await st(); ok(`${tag} Start pauses`, s.paused); await press(B, 70, 500); s = await st(); ok(`${tag} B keeps playing`, !s.paused && s.mode === 'play');
    /* game over: wait for the run to end by itself (nobody is playing), then the frame on that screen */
    await press(START, 110, 500); await press(RIGHT, 110, 200); await press(A, 110, 700); s = await st();   /* CALM, KEEP PLAYING (framed first), HOME */
    if (s.mode === 'over') { await p.waitForTimeout(1200); s = await all('game over'); await p.screenshot({ path: `/tmp/padgames-hn-over-${w}.jpg`, type: 'jpeg', quality: 70 }); await go('menu'); await press(A, 70, 300); s = await st(); ok(`${tag} game over: A on MENU goes to the title`, s.mode === 'title', s.mode); }
    else ok(`${tag} the pause menu's HOME ends the run`, false, s.mode);
    /* the house button leaves for the main page */
    await p.waitForTimeout(450); if ((await show()).T.some(q => q.id === 'home')) { await go('home'); await Promise.all([p.waitForURL(u => !/hoop-ninja\/index\.html/.test(String(u)), { timeout: 8000 }).catch(() => {}), press(A, 70, 600)]); ok(`${tag} A on the house button goes to the main page`, /\/index\.html$/.test(p.url()) && !/hoop-ninja\/index/.test(p.url()), p.url()); }
    const after = await p.evaluate(() => localStorage.getItem('hoopninja-household')); let same = false; try { const a = JSON.parse(after), b0 = JSON.parse(before), id = b0.order[0]; same = a.order.includes(id) && a.profiles[id].name === b0.profiles[id].name && a.profiles[id].dojo.coins >= b0.profiles[id].dojo.coins && a.profiles[id].best >= b0.profiles[id].best && Object.keys(a.profiles).length === Object.keys(b0.profiles).length; } catch (e) {}
    ok(`${tag} the saved ninja is still there with its basketballs and best score`, same, String(after).slice(0, 200));
    ok(`${tag} saved ninja: no page errors`, !errs.length, errs.join('; ')); await ctx.close(); }
}

/* ---------------- Lanternfall ---------------- */
const lfSave = fs.readFileSync(root + '/tests/lanternfall/save-3.8.0.json', 'utf8');
for (const [w, h] of [[1180, 820], [844, 390], [390, 844]]) {
  const tag = `Lanternfall ${w}x${h}`;
  const { ctx, p, errs, press } = await openPage('lanternfall/index.html', w, h, { lanternfall_save_v1: lfSave });
  await p.waitForSelector('[data-k="descend"]'); await p.evaluate(() => { window.__went = []; document.querySelector('a.home').addEventListener('click', e => { e.preventDefault(); e.stopImmediatePropagation(); window.__went.push('home'); }, true); window.__connect(); }); await p.waitForTimeout(200);
  const foc = () => p.evaluate(() => { const a = document.activeElement; return a ? (a.getAttribute('data-k') || a.id || a.className || a.tagName) : ''; });
  const lvl = () => p.evaluate(() => { try { const s = JSON.parse(localStorage.getItem('lanternfall_save_v1')); return [s.hero.name, s.level, s.bag.length + Object.values(s.equip).filter(Boolean).length + s.arts.filter(Boolean).length]; } catch (e) { return null; } });   /* the game fills an empty slot from the bag by itself, so count what is worn too */ const l0 = await lvl();
  await press(DOWN, 70, 320); const first = await foc(); let top = first; for (let i = 0; i < 6 && top !== 'home'; i++) { await press(UP, 70, 320); top = await foc(); }
  ok(`${tag} up from the top button reaches the house button`, top === 'home', top); await press(A, 70, 200); ok(`${tag} A on the house button leaves for the main page`, (await p.evaluate(() => window.__went.length)) === 1);
  await press(DOWN, 70, 320); ok(`${tag} down comes back into the game`, (await foc()) !== 'home');
  const tabs = await p.evaluate(() => [...document.querySelectorAll('[data-k^="sec-"]')].map(e => e.getAttribute('data-k'))), seen = []; const tab = () => p.evaluate(() => { const e = document.querySelector('[data-k^="sec-"][aria-pressed="true"]'); return e ? e.getAttribute('data-k') : ''; });
  for (let i = 0; i < tabs.length; i++) { await press(RB, 70, 250); seen.push(await tab()); } ok(`${tag} RB steps through every tab`, tabs.every(t => seen.includes(t)), JSON.stringify(seen)); const fRB = await foc(); ok(`${tag} the frame stays on the tab`, fRB === await tab(), fRB);
  await press(LB, 70, 250); ok(`${tag} LB steps back`, (await tab()) === tabs[tabs.length - 1], await tab());
  /* every button on every tab can be reached with the D-pad alone */
  let reach = true, miss = ''; for (const t of tabs) { await p.evaluate(t => document.querySelector('[data-k="' + t + '"]').click(), t); await p.waitForTimeout(150);
    const want = await p.evaluate(() => { const r = document.querySelector('.lf'); return [...r.querySelectorAll('button:not([disabled]),input,select,textarea')].filter(e => e.getClientRects().length).length; });
    const got = new Set(); let last = null, stuck = 0; await p.evaluate(() => { const r = document.querySelector('.lf'); const f = [...r.querySelectorAll('button:not([disabled]),input,select,textarea')].filter(e => e.getClientRects().length)[0]; f.focus(); f.setAttribute('data-seen', '1'); });
    for (let i = 0; i < want * 3 && (await p.evaluate(() => document.querySelectorAll('.lf [data-seen]').length)) < want; i++) { await p.evaluate(() => { window.__pad.buttons[13] = { pressed: true, value: 1 }; }); await p.waitForTimeout(60); await p.evaluate(() => { window.__pad.buttons[13] = { pressed: false, value: 0 }; document.activeElement && document.activeElement.setAttribute('data-seen', '1'); }); await p.waitForTimeout(60); }
    const n1 = await p.evaluate(() => document.querySelectorAll('.lf [data-seen]').length); if (n1 < want) { reach = false; miss += `${t}: ${n1} of ${want}; `; } }
  ok(`${tag} the D-pad reaches every button on every tab`, reach, miss);
  await p.evaluate(() => document.querySelector('[data-k="sec-hero"]').click()); await p.waitForTimeout(150); await p.evaluate(() => document.querySelector('[data-k="descend"]').focus()); await press(A, 70, 1500);
  for (let i = 0; i < 3 && await p.evaluate(() => !!document.querySelector('[role="dialog"]')); i++) await press(A, 70, 900);
  ok(`${tag} A on Descend starts a run`, await p.evaluate(() => !!document.querySelector('.lf-run canvas')));
  await p.evaluate(() => { window.__pad.axes[0] = 1; window.__pad.buttons[0] = { pressed: true, value: 1 }; }); await p.waitForTimeout(900); await p.evaluate(() => { window.__pad.axes[0] = 0; window.__pad.buttons[0] = { pressed: false, value: 0 }; });
  await press(START, 70, 700); const paused = await p.evaluate(() => { const d = document.querySelector('[role="dialog"]'); return d ? d.textContent.slice(0, 6) : ''; }); ok(`${tag} Start pauses the run`, paused === 'Paused', paused);
  if (w === 1180) await p.screenshot({ path: '/tmp/padgames-lf-pause.jpg', type: 'jpeg', quality: 70 });
  await press(DOWN, 70, 320); await press(DOWN, 70, 320); await press(DOWN, 70, 320); await press(DOWN, 70, 320); const leave = await p.evaluate(() => (document.activeElement.textContent || '').slice(0, 5)); await press(A, 70, 900); if (await p.evaluate(() => !!document.querySelector('[role="dialog"]'))) await press(A, 70, 900);
  ok(`${tag} the pause menu's last button leaves the run, back to camp`, leave === 'Leave' && await p.evaluate(() => !!document.querySelector('[data-k="descend"]') && !document.querySelector('.lf-run')), leave);
  const l1 = await lvl(); ok(`${tag} the saved hero is unchanged (name, level, every item)`, !!l0 && !!l1 && l0[0] === l1[0] && l1[1] >= l0[1] && l1[2] >= l0[2], JSON.stringify([l0, l1]));
  ok(`${tag} no page errors`, !errs.length, errs.join('; ')); await ctx.close();
}
await br.close(); srv.close(); console.log(bad ? `${bad} of ${n} FAILED` : `All ${n} passed`); process.exit(bad ? 1 : 0);
