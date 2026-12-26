// What is left at a fall, turned blows and blows from behind (souls.js).
// Needs playwright-core and Chrome, see lib.mjs:  node tests/wickdelve/souls.mjs
import { boot, page } from './lib.mjs';
let bad = 0; const ok = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + JSON.stringify(x))); if (!c) bad++; };
const k = await boot(); 
for (const cls of process.argv[2] ? [process.argv[2]] : ['blade', 'reaver', 'archer', 'mage']) {
  const { p, errs } = await page(k, 700, 500, JSON.stringify({ v: 1, level: 12, best: 7, gate: 8, kills: 50, cls }));
  const r = await p.evaluate(() => { const t = test, P = t.P, W = t.world, run = t.run, L = run.land, out = {}, step = (n, safe) => { for (let i = 0; i < n; i++) { if (safe) P.safe = 1e9; t.step(1 / 60); t.pose(1 / 60); } };
    run.begin(); step(10, 1); const M = W.maps, q = M.rooms.find(e => e.type === 'fight'), [x, z] = M.freeNear(q.x, q.z), full = () => run.maxLife(); L.packs.drop(); L.packs.off = true; for (const m of t.mobs) m.gone(); W.EL.elites.ground.clear();
    const put = (face = 0, kind = 'mud', dz = 1.6) => { for (const m of t.mobs) m.gone(); const m = W.spare(kind, true); m.spawn(x, z + dz, face, 0.01); m.step(0.3, W); m.hp = m.top = 5000; m.stag = m.stagRest = 0; m.state = 'bite'; return m; };
    const stand = () => { P.x = x; P.z = z; P.vx = P.vz = 0; P.face = 0; P.hp = full(); P.safe = 0; P.ward = 0; P.swing = P.draw = P.throw = P.dash = P.dodge = P.par = 0; P.idle = 1; };
    /* the attack button goes down, and so many ticks later a blow lands from in front */
    const blow = (wait, m, o = {}) => { stand(); if (o.idle !== undefined) P.idle = o.idle; if (o.press !== false) { t.press(o.press || (P.weapon === 'bow' ? 'throw' : 'swing')); if (P.weapon === 'bow') t.hold(true); } for (let i = 0; i < wait; i++) { m.state = 'bite'; m.x = x; P.safe = 0; t.step(1 / 60); m.stag = m.stagRest = 0; } P.safe = 0; m.x = x; m.z = z + (o.behind ? -1.6 : 1.6); if (o.behind) P.mark = null; const h = P.hp, n = W.hurt(o.dmg || 20, m.x, m.z, 3); t.hold(false); return [n, h - P.hp, +m.stag.toFixed(1)]; };
    out.turned = blow(5, put(Math.PI)); out.late = blow(40, put(Math.PI)); out.none = blow(5, put(Math.PI), { press: false }); out.hammer = blow(5, put(Math.PI), { idle: 0.1 }); out.behind = blow(5, put(Math.PI), { behind: true });
    { const m = put(Math.PI, 'mire', 3); m.state = 'slam'; stand(); P.par = 0.2; P.mark = m; const h = P.hp, n = W.hurt(30, m.x, m.z, 3); out.boss = [n, h - P.hp, +m.stag.toFixed(1)]; stand(); P.par = 0.2; const h2 = P.hp, far = m; m.stag = m.stagRest = 0; m.z = z + 12; W.hurt(30, x, z + 4, 3); out.thrown = h2 - P.hp; m.gone(); far.gone(); }
    { const m = put(Math.PI, 'dig', 0.1); stand(); P.par = 0.2; const h = P.hp, n = W.hurt(20, x, z + 0.01, 3); out.under = [n, h - P.hp, +m.stag.toFixed(1)]; }
    { const m = put(Math.PI, 'twin'); m.state = 'walk'; stand(); P.par = 0.2; W.hurt(20, m.x, m.z, 3); out.walk = +m.stag.toFixed(1); }
    /* the same blow from in front, from behind, on one that has not seen the hero, and on a staggered one */
    const hit = (face, o = {}) => { const m = put(face); stand(); m.nap = o.nap || null; if (o.stag) { m.stag = 2; m.open = false; } m.poise = 0; const r0 = Math.random; Math.random = () => 0.99; run.R.src = 'attack'; const q = m.hit(100, x, z, 0); run.R.src = ''; Math.random = r0; m.nap = null; return q.dmg; };
    out.back = [hit(Math.PI), hit(0), hit(Math.PI, { nap: {} }), hit(Math.PI, { stag: 1 }), hit(0, { stag: 1 })]; for (const m of t.mobs) m.gone();
    /* the fall */
    const land = () => run.save.land, die = () => { P.safe = P.par = P.dodge = 0; P.ward = 0; P.hp = 1; run.R.bless = run.R.bless; P.down = 0; W.hurt(999, P.x + 1, P.z, 0); for (let i = 0; i < 600 && P.down; i++) step(1); step(5, 1); }, B = o => { run.R.bless = { ...o }; land().bless = { ...o }; };
    stand(); B({ coals: 3, swift: 1 }); land().gifts = 1; land().given = { 0: 4 }; const g0 = run.save.glints; die(); out.pays = [L.fell.holds(land(), 0, 2), L.fell.holds(land(), 0, 3)]; out.fell = [land().fell, { ...run.R.bless }, land().gifts, run.save.glints === g0, M.hold && L.fell.at(L.band) !== null];
    { const saved = JSON.parse(localStorage.wickdelve_save_v1); out.kept = !!(saved.land || {}).fell || JSON.stringify(saved).includes('"fell"'); }
    B({ coals: 1, wax: 1 }); land().gifts = 2; const f = land().fell; if (f) { P.x = f.x + 5; P.z = f.z; step(3, 1); out.far = !!land().fell; P.x = f.x; step(3, 1); } out.back2 = [land().fell || null, { ...run.R.bless }, { ...land().bless }, land().gifts, land().given];
    stand(); B({ tallow: 3 }); die(); const one = land().fell && land().fell.bless; B({}); land().gifts = 0; stand(); die(); out.twice = [one, land().fell || null];
    B({ wax: 3 }); P.x = 0; P.z = 2; run.R.phase = 'in'; die(); out.ring = land().fell && [land().fell.x, land().fell.z, W.blocked(land().fell.x, land().fell.z, 0.3)];
    const home = land().fell ? land().fell.b : 0; L.load(1 - home, 0); step(2, 1); out.other = L.fell.at(1 - home); L.load(home, 0); step(2, 1); out.home = !!L.fell.at(home);
    run.glossary.open(() => {}, 'Pale flame'); out.page = document.querySelector('.ge.hit h3') && document.querySelector('.ge.hit h3').textContent; run.camp.landMap(home, () => {}); out.map = document.querySelector('.lmap').textContent.includes('Where you fell');
    return out; });
  const n = cls + ': '; ok(n + 'a blow met in time does no harm and staggers the foe', !r.turned[0] && r.turned[1] === 0 && r.turned[2] > 1.5, r.turned); ok(n + 'too late, not at all, hammered, or from behind: it lands', [r.late, r.none, r.hammer, r.behind].every(q => q[1] > 0), [r.late, r.none, r.hammer, r.behind]);
  ok(n + 'a guardian\u2019s blow still does a little', !r.boss[0] && r.boss[1] > 0 && r.boss[1] < r.none[1] * 0.6 && r.boss[2] > 1, r.boss);
  ok(n + 'also what it throws; a blow from under the feet; a lash on the move', r.thrown === r.boss[1] && r.under[1] === 0 && r.under[2] > 1.5 && r.walk > 1.5, [r.thrown, r.under, r.walk]); ok(n + 'a place whose gift is in the flame does not pay again', r.pays[0] && !r.pays[1], r.pays);
  ok(n + 'deeper from behind and unseen, but not twice over on a staggered foe', Math.abs(r.back[1] / r.back[0] - 1.4) < 0.03 && Math.abs(r.back[2] / r.back[0] - 1.4) < 0.03 && r.back[3] === r.back[4], r.back);
  ok(n + 'a fall takes the third step of a blessing, never the first two, and leaves it at that spot', r.fell[0] && r.fell[0].bless.coals === 3 && r.fell[0].gifts === 1 && JSON.stringify(r.fell[1]) === '{"coals":2,"swift":1}' && r.fell[2] === 0 && r.fell[3] && r.fell[4] && r.kept, [r.fell, r.kept]);
  ok(n + 'walking there gives them back, never more than either had', r.far && !r.back2[0] && r.back2[1].coals === 3 && r.back2[1].wax === 1 && r.back2[1].swift === 1 && JSON.stringify(r.back2[1]) === JSON.stringify(r.back2[2]) && r.back2[3] === 3 && r.back2[4][0] & 4, r.back2);
  ok(n + 'a second fall loses what was in the flame', r.twice[0] && r.twice[0].tallow === 3 && !r.twice[1], r.twice); ok(n + 'in the ring it waits outside', r.ring && r.ring[1] > 11 && !r.ring[2], r.ring); ok(n + 'it belongs to its own land', !r.other && r.home, [r.other, r.home]); ok(n + 'glossary and map show it', r.page === 'Pale flame' && r.map, [r.page, r.map]);
  ok(n + 'no errors', !errs.length, errs); await p.close(); }
await k.close(); console.log(bad ? `${bad} failed` : 'All good'); process.exit(bad ? 1 : 0);
