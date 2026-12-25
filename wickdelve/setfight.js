/* What four pieces of a great set do in a fight. items.js holds the words and the numbers a player reads; build.js counts the pieces and calls in here.
   mul and landed: a blow of the hero's. wall: a blow that is about to land on him. tick: every frame. Nothing here is ever saved. */
import { SETS, heroNow } from './items.js';
export const AMBUSH = { more: 1, time: 2 }, WALL = { nth: 6, push: 7, dmg: 8, reach: 3 }, BELL = { nth: 5, share: 0.11, side: 0.35, reach: 2.4 }, FLAME = { below: 1 / 3, time: 6, rest: 25, first: 12, dmg: 6, reach: 2.9 }, STREAK = { each: 0.02, most: 0.2, time: 4 };
export function makeSetFight(o, sets) {
  const { P, mobs, pop, spark, world, sfx, maxLife, R } = o, X = {}, four = n => sets()[n] > 3, still = () => !!(world.fx && world.fx.calm), live = m => m.alive && m.on && m.state !== 'rise', W = () => world.EL && world.EL.elites;
  let ready = 0, wasDash = false, blows = 0, cueT = 0, hits = 0, pot = 0, flame = 0, rest = 0, beat = 0, puff = 0, streak = 0, streakT = 0; const near = [];
  const foes = (x, z, r, not) => { near.length = 0; for (const m of mobs) if (m !== not && live(m) && Math.hypot(m.x - x, m.z - z) < r + m.r) near.push(m); return near.slice(); };
  /* harm that is not itself one of the hero's blows, so it sets nothing else off */
  const plain = (m, dmg, x, z, kb, css) => { const s = R.src; R.src = ''; const r = m.hit(Math.max(1, dmg), x, z, kb); R.src = s; if (r.dmg) pop(m.x + (Math.random() - 0.5) * 0.4, 1.8, m.z, String(r.dmg), css); return r; };
  X.mul = () => (ready > 0 && R.src && !R.inMote && four(0) ? 1 + AMBUSH.more : 1) * (streak > 0 && R.src && !R.inMote && four(4) ? 1 + Math.min(STREAK.most, streak * STREAK.each) : 1);
  X.landed = (m, r, dmg) => { if (!r.dmg || !R.src || R.inMote) return;
    if (ready > 0 && four(0)) { ready = 0; pop(m.x, 2.3, m.z, 'Ambush!', SETS[0].css, true); if (world.fx) { world.fx.flash(m.x, 1, m.z, SETS[0].hex, 1.7, 0.18); world.fx.ring(m.x, m.z, m.r + 0.9, SETS[0].hex, 0.3); } spark(m.x, 1, m.z, m.x - P.x, m.z - P.z, still() ? 4 : 12, SETS[0].hex); }
    /* the fifth set: every blow that lands feeds the next. A burst at the top of the climb says it is full */
    if (four(4)) { streakT = STREAK.time; const top = STREAK.most / STREAK.each; if (streak < top && ++streak === top) { pop(P.x, 2.4, P.z, heroNow() ? 'In full stoop!' : 'Burning high!', SETS[4].css, true); if (world.fx) { world.fx.ring(P.x, P.z, 1.2, SETS[4].hex, 0.4); world.fx.flash(P.x, 1, P.z, SETS[4].hex, 1.6, 0.2); } spark(P.x, 1.2, P.z, 0, 0, still() ? 4 : 10, SETS[4].hex); } }
    if (four(2)) { pot += dmg; if (++hits >= BELL.nth) { const d = pot * BELL.share, e = W(), x = m.x, z = m.z; hits = 0; pot = 0; R.inMote = true;
      const crag = !heroNow(); if (e && crag) { e.spires(x, z, 0.9, still() ? 3 : 6, 'fire', 0.5, 0.5); e.plume(x, z, 0.7, 1.1, SETS[2].hex, 0.45); } if (e && !crag) { for (let i = 0; i < (still() ? 1 : 2); i++) e.arc(x + (Math.random() - 0.5) * 1.4, 6.5, z + (Math.random() - 0.5) * 1.4, x, 0.1, z, SETS[2].hex, i ? 0.03 : 0.06, 0.24); } if (world.fx) { world.fx.flash(x, crag ? 0.3 : 0.9, z, crag ? 0xffa050 : 0xa8fff4, 2.2, 0.16); world.fx.ring(x, z, BELL.reach, SETS[2].hex, 0.35); world.fx.scorch(x, z, 0.5); } sfx(crag ? 'slam' : 'thunder', 0.2, m);
      if (m.alive) plain(m, d, x, z, 0.5, SETS[2].css); for (const q of foes(x, z, BELL.reach, m)) { if (e) { if (crag) for (let i = 1; i < 4; i++) e.spires(x + (q.x - x) * i / 3, z + (q.z - z) * i / 3, 0.2, 1, 'fire', 0.45, 0.4); else e.arc(x, 1, z, q.x, 1, q.z, SETS[2].hex); } plain(q, d * BELL.side, x, z, 1, SETS[2].css); } R.inMote = false; } } };
  /* true: the blow breaks on the armour. index.html asks only about blows that would really land */
  X.wall = () => { if (!four(1)) { blows = 0; return false; } if (++blows < WALL.nth) return false; blows = 0; P.safe = Math.max(P.safe, 0.7); const e = W(); pop(P.x, 2.2, P.z, 'It breaks on you!', SETS[1].css, true); if (e) e.spires(P.x, P.z, 1.5, 12, 'phys', 0.6, 0.8); if (world.fx) { world.fx.ring(P.x, P.z, WALL.reach, SETS[1].hex, 0.4); world.fx.flash(P.x, 1, P.z, SETS[1].hex, 2.4, 0.2); } spark(P.x, 1.1, P.z, 0, 0, still() ? 5 : 16, SETS[1].hex); sfx('clang'); sfx('slam', 0, P);
    const was = R.inMote; R.inMote = true; for (const m of foes(P.x, P.z, WALL.reach)) plain(m, WALL.dmg, P.x, P.z, WALL.push, SETS[1].css); R.inMote = was; return true; };
  X.flaming = () => flame > 0; X.blows = () => blows; X.streak = () => streak; X.reset = () => { ready = blows = hits = pot = flame = rest = streak = 0; };
  X.tick = dt => { const d = P.dash > 0; if (d && !wasDash && four(0)) ready = AMBUSH.time + P.dash; wasDash = d; if (ready > 0) ready -= dt; if (streak > 0 && ((streakT -= dt) <= 0 || !four(4))) streak = 0; if (P.down) { flame = streak = 0; return; }
    /* the armour is ready to turn the next blow: a slow ring at the feet says so */
    if (blows === WALL.nth - 1 && four(1)) { if ((cueT -= dt) <= 0) { cueT = still() ? 3 : 1.3; if (world.fx) world.fx.ring(P.x, P.z, 0.95, SETS[1].hex, 0.8); } } else cueT = 0;
    if (rest > 0) rest -= dt;
    if (flame <= 0) { if (rest <= 0 && P.hp > 0 && P.hp < maxLife() * FLAME.below && four(3) && R.phase !== 'menu') { flame = FLAME.time; rest = FLAME.time + FLAME.rest; beat = puff = 0; pop(P.x, 2.4, P.z, heroNow() ? 'You burn!' : 'Cold fire!', SETS[3].css, true); sfx('blaze', 0.4, P); if (world.fx) { world.fx.flash(P.x, 1, P.z, heroNow() ? 0xff8090 : 0x90ffe8, 4, 0.3); world.fx.kick(P.x, 1.4, P.z, SETS[3].hex, 26); } burn(FLAME.first, 4); } return; }
    flame -= dt; if (!four(3)) flame = 0; if ((beat += dt) >= 0.5) { beat -= 0.5; burn(FLAME.dmg, 0.4); }
    if ((puff -= dt) <= 0) { puff = still() ? 0.5 : 0.22; const e = W(), a = Math.random() * 6.283, k = Math.random() < 0.4 ? 0 : 0.5 + Math.random() * 1.4; if (e) e.plume(P.x + Math.sin(a) * k, P.z + Math.cos(a) * k, k ? 0.42 : 0.75, k ? 1.3 : 2.3, SETS[3].hex, 0.55); if (!still()) spark(P.x + Math.sin(a) * 0.4, 1.2, P.z + Math.cos(a) * 0.4, 0, 0, 2, SETS[3].hex); } };
  function burn(dmg, kb) { const was = R.inMote; R.inMote = true; if (world.fx) world.fx.ring(P.x, P.z, FLAME.reach, SETS[3].hex, 0.42); for (const m of foes(P.x, P.z, FLAME.reach)) plain(m, dmg, P.x, P.z, kb, SETS[3].css); R.inMote = was; }
  return X;
}
