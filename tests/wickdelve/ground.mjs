// Ground that does something (groundfx.js): who is harmed by what, and what happens when patches meet.
// Needs playwright-core and Chrome, see lib.mjs:  node tests/wickdelve/ground.mjs
import { boot, page } from './lib.mjs';
let bad = 0; const ok = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + JSON.stringify(x))); if (!c) bad++; };
const k = await boot(), { p, errs } = await page(k, 700, 500, JSON.stringify({ v: 1, level: 12, best: 3, gate: 4, kills: 50, cls: 'blade' }));
const r = await p.evaluate(() => { const t = test, P = t.P, W = t.world, out = {}, step = (n, safe) => { for (let i = 0; i < n; i++) { if (safe) P.safe = 1e9; t.step(1 / 60); t.pose(1 / 60); } };
  t.run.begin(); step(10, 1); const M = W.maps, G = W.EL.elites.ground, q = M.rooms.find(e => e.type === 'fight'), [x, z] = M.freeNear(q.x, q.z); t.run.land.packs.drop(); t.run.land.packs.off = true; for (const m of t.mobs) m.gone();
  const land = G.list.filter(e => e.own === 2); out.land = [land.length, land.every(e => !W.blocked(e.x, e.z, 0.2)), [...new Set(land.map(e => e.type))]]; for (const e of land) e.away = 1e9;
  const put = (dx = 0, kind = 'mud') => { const m = W.spare(kind, true); m.spawn(x + dx, z, 0, 0.01); m.hp = m.top = 5000; return m; }, reset = () => { G.clear(); for (const m of t.mobs) m.gone(); P.hp = t.run.maxLife(); P.dash = P.dodge = 0; W.EL.H.burn = W.EL.H.chill = W.EL.H.shock = W.EL.H.pois = 0; W.put(x, z + 9, x, z); step(3, 1); }, hold = (m, n, there) => { for (let i = 0; i < n; i++) { if (there) { P.x = x; P.z = z; } else { P.x = x; P.z = z + 9; } P.safe = 1e9; m.x = x; m.z = z; m.kx = m.kz = 0; step(1, 1); } };
  /* the hero's own */
  for (const [type, seen] of [['fire', m => m.burn > 0], ['cold', m => m.chill > 0], ['light', m => m.E.shock > 0], ['chaos', m => m.hp < m.top]]) { reset(); const m = put(); step(30, 1); G.mine(type, x, z, 1.5, 9); hold(m, 90); out['mine ' + type] = !!seen(m); }
  reset(); G.mine('fire', x, z, 1.5, 9); P.x = x; P.z = z; step(120, 1); out.safe = P.hp === t.run.maxLife();
  /* a monster's */
  for (const type of ['fire', 'cold', 'light', 'chaos', 'phys']) { reset(); const m = put(4); m.alive && (m.x = x + 6); G.foe(m, x, z, 1.5, 9, type, 3); const n = m.hp; for (let i = 0; i < 90; i++) { P.x = x; P.z = z; P.safe = 0; m.x = x + 8; step(1); } out['foe ' + type] = P.hp < t.run.maxLife() && m.hp === n; }
  /* meeting */
  reset(); { const m = put(); step(120, 1); G.foe(m, x, z, 1.4, 20, 'chaos', 3); G.mine('fire', x + 1.5, z, 1.4, 20); const h = m.hp; hold(m, 40); out.burst = [m.hp < h - 10, G.list.filter(e => e.type === 'chaos').length]; }
  reset(); G.foe(null, x, z, 1.3, 20, 'fire', 3); G.mine('cold', x, z, 2.4, 20); step(80, 1); out.quench = G.list.filter(e => e.own !== 2).map(e => [e.type, +e.rad.toFixed(1)]);
  reset(); G.foe(null, x, z, 1.3, 20, 'fire', 3); G.foe(null, x + 3, z, 1.3, 20, 'chaos', 3); out.swept = [G.sweep(x, z, 5), (step(60, 1), G.list.filter(e => e.own === 1).length)];
  { reset(); const e = land[0]; e.away = 0; P.x = e.x; P.z = e.z + 8; G.mine('fire', e.x, e.z, 1, 5); step(40, 1); out.tar = [e.away > 0, G.list.some(f => f.type === 'fire' && f.own === 0 && f.rad > 1.2)]; }
  /* a foe that falls burning leaves its fire; at most so many at once; nothing is left after a rest */
  reset(); { const m = put(); step(30, 1); m.burn = 3; m.hp = 1; t.run.R.src = 'attack'; m.hit(50, x, z + 1, 1); out.fell = G.list.filter(e => e.own === 0).map(e => e.type); } step(5, 1); for (let i = 0; i < 60; i++) { G.mine('fire', x + (i % 8) * 3, z + (i / 8 | 0) * 3, 1, 9); G.foe(null, x + (i % 8) * 3, z + (i / 8 | 0) * 3, 1, 9, 'light', 3); } out.most = [0, 1].map(w => G.list.filter(e => e.own === w && !e.dead).length); W.fx.clear(); out.clear = G.list.filter(e => e.own !== 2).length;
  /* every land has its own */
  out.lands = []; for (let b = 0; b < 6; b++) { t.run.land.load(b, 0); step(2, 1); const L = G.list.filter(e => e.own === 2); out.lands.push([M.band, L[0] && L[0].type, L.length, L.every(e => !W.blocked(e.x, e.z, 0.2))]); }
  return out; });
ok('the first land has tar, on open ground', r.land[0] > 10 && r.land[1] && r.land[2].join() === 'tar', r.land);
for (const t of ['fire', 'cold', 'light', 'chaos']) ok(`the hero's ${t} works on a monster`, r['mine ' + t]); ok('and never on the hero', r.safe);
for (const t of ['fire', 'cold', 'light', 'chaos', 'phys']) ok(`a monster's ${t} harms the hero and not the monster`, r['foe ' + t]);
ok('fire makes blight burst', r.burst[0] && !r.burst[1], r.burst); ok('frost puts fire out', r.quench.length === 1 && r.quench[0][0] === 'cold', r.quench); ok('a gust sweeps foul ground away', r.swept[0] === 2 && r.swept[1] === 0, r.swept); ok('fire lights the tar', r.tar[0] && r.tar[1], r.tar);
ok('a burning foe leaves its fire behind', r.fell.join() === 'fire', r.fell); ok('never more than sixteen each', r.most[0] <= 16 && r.most[1] <= 16, r.most); ok('nothing is left after a rest', r.clear === 0, r.clear); ok('every land has its own ground', r.lands.every(([b, t, n, o], i) => b === i && t === ['tar', 'gas', 'fire', 'cold', 'chaos', 'light'][i] && n > 8 && o), r.lands);
ok('no errors', !errs.length, errs); await k.close(); console.log(bad ? `${bad} failed` : 'All good'); process.exit(bad ? 1 : 0);
