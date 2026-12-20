// Fair-play fixes (Dec 20), run on the real functions cut out of a built index.html.
// node tests/fairtest.mjs [BUILT_INDEX_HTML]
import fs from 'fs'; import vm from 'vm';
let bad = 0; const ok = (c, n) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
const page = fs.readFileSync(process.argv[2] || new URL('../api/preview/index.html', import.meta.url), 'utf8');
const cut = name => { const m = page.match(new RegExp('\\n\\s*function ' + name + '\\(')); if (!m) throw new Error('no ' + name); let i = page.indexOf('{', m.index), d = 0, k = i;
  for (; k < page.length; k++) { if (page[k] === '{') d++; else if (page[k] === '}' && --d === 0) break; } return page.slice(m.index + 1, k + 1); };

// 1. Express: every double wall leaves a free lane one move away at most (M2)
{
  const g = vm.createContext({ Math, LANES: [-1, 0, 1], V83: { BEAM: true }, EXP_TUN: [1000, 1001], expTrail: null, expRow: 0, expLastBar: -99, expT: 0, lane: 0, rows: [],
    calm: () => false, pickOne: a => a[Math.floor(Math.random() * a.length)] });
  vm.runInContext(cut('expSpawnRow') + cut('expBeam83') + '; function expPush(k, l) { rows.push([k, l]); return {}; }', g);
  let worst = 0, doubles = 0;
  for (let i = 0; i < 20000; i++) {
    g.lane = [-1, 0, 1][i % 3]; g.expT = 31 + (i % 50); g.expLastBar = -99; g.expTrail = null; g.rows = [];
    vm.runInContext('expSpawnRow()', g);
    const walls = g.rows.filter(r => r[0] === 'barrier').map(r => r[1]);
    if (walls.length === 2) { doubles++; const free = [-1, 0, 1].find(l => !walls.includes(l)); worst = Math.max(worst, Math.abs(free - g.lane)); }
    if (walls.length === 3) worst = 9;
  }
  ok(doubles > 1000 && worst <= 1, 'Express double walls (' + doubles + ' tried): the free lane is always at most one move away');
}
// 2. Conductor Goo's angry warning is 1.5 s (M1)
{
  const warns = []; const g = vm.createContext({ Math, LANES: [-1, 0, 1], lane: -1, cp: null, cGoo: { half: true, warns }, calm: () => false,
    pickOne: a => a[Math.floor(Math.random() * a.length)], tone() {}, noise() {} });
  vm.runInContext(cut('conductorThrow') + ';conductorThrow();', g);
  ok(warns.length === 2 && warns.every(w => w.dur === 1.5), 'angry Conductor Goo: two lanes, 1.5 s warning each');
}
// 3. unpause and a power card give a moment to get ready (H2)
{
  const g = vm.createContext({ Math, performance: { now: () => 5000 }, pauseAt: 1000, paused: true, pauseBtnsR: 1, player: { inv: 0 }, c2: { p: { inv: 0 } }, slowT: 0, tone() {} });
  vm.runInContext(cut('hnReady') + cut('unpause') + ';unpause();', g);
  ok(!g.paused && g.player.inv >= 1.2 && g.c2.p.inv >= 1.2 && g.slowT >= 0.6, 'unpause: 1.2 s safe for the rooftop ninja and Chapter 2, plus slow-mo');
  ok(/mode = 'play'; player\.inv = Math\.max\(player\.inv, 1\); hnReady\(\);/.test(page), 'a power card calls the same get-ready');
}
// 4. the game loop keeps going after an error (M8)
{
  let asked = 0, calls = 0; const g = vm.createContext({ console: { error() {} }, requestAnimationFrame: () => { asked++; } });
  vm.runInContext(page.match(/let hnErrs = 0;[^\n]*\nfunction frame\(now\)[^\n]*/)[0] + '; function frameBody() { calls++; if (calls === 2) throw new Error("boom"); }', Object.assign(g, { calls: 0 }));
  g.calls = 0; vm.runInContext('frame(0); frame(1); frame(2);', g);
  ok(asked === 3, 'a frame that throws still asks for the next frame');
}
// 5. boxes and falls respect the blink (H1)
ok(page.includes("else if (!hnSafe && !useShield()) { hearts--; p.hurtT") && page.includes("p.inv = hnSafe ? Math.max(p.inv, 0.6) : CONFIG.invulnerable;") && page.includes("else if (player.inv <= 0 && !useShield()) { hearts--; player.inv = CONFIG.invulnerable; player.hurtT = CONFIG.invulnerable; hurtFx(o.kind"),
  'alley falls and boxes cost no heart while he is blinking safe');
// 6. the small numbers
ok(page.includes("Math.max(40, gunDps()"), 'Bouncinator minimum health 40 (was 54)');
ok(page.includes("[8, 1e9, 2, [['shield', 0]]]"), 'Factory shield slimes from 8 s');
ok(page.includes('fpsQueued.age > 0.5'), 'Castle keeps a tap 0.5 s');
ok(page.includes("if (b.hintN % 3 === 0) say('Kick the valve!'"), 'the valve hint is spoken again');
ok(page.includes('window.HN_NO_EDIT = true') && page.includes('if (!window.HN_NO_EDIT) { const ed ='), 'no EDIT (delete) pill on WHO\'S PLAYING');
ok(page.includes("hnRestartArm <= performance.now()) { hnRestartArm = performance.now() + 3000;") && page.includes('restartBtn = { x: W - 186, y: H - 112'), 'START OVER moved and needs two taps');
ok(page.split('requestAnimationFrame(frame);').length === 3, 'exactly one loop request inside frame plus the first start');
process.exit(bad ? 1 : 0);
