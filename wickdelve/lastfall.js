/* When a guardian falls, the land feels it. While it goes down the light sinks, the mist draws back and something pale leaves the body; the moment it hits the ground a wall of dust rolls out,
   the air is swept clear, and the light comes back a little warmer than it was before it settles. No glitter and nothing that bursts: Adem did not like that.
   Each guardian's own death (deaths.js) stays as it is; this only plays round it. */
const HITS = { mire: 3.35, warden: 3, bell: 2.3, eel: 2.95, dim: 3.8, bellows: 3.1, wright: 1.45, astro: 2.55, pilgrim: 0.95, tide: 0.95 };   /* the moment the body comes down, as in deaths.js */
const BREATH = { mire: 0x8a9a5a, warden: 0xffa860, bell: 0xff9a58, eel: 0x7ac8b4, dim: 0xb09ae8, bellows: 0xff8a50, wright: 0xd8d0b8, astro: 0x9fc4ff, pilgrim: 0xc8ecff, tide: 0x8ad0e0 };   /* what leaves it */
const soft = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, AFTER = 7;

export function makeLastFall({ mobs, bits, fx, tone }) {
  const F = { light: 1, on: null, runs: 0 }; let who = null, D = null, hit = false, puffT = 0;
  const drop = () => { who = D = null; F.on = null; F.light = 1; };
  F.clear = drop;
  F.step = dt => {
    if (!who) { for (const m of mobs) if (m.boss && m.on && m.state === 'die' && m.D && m.D !== D && m.D.u < 0.25) { who = m; D = m.D; hit = false; puffT = 0; F.on = m.kind; F.t = 0; F.runs++; bits.gust(m.x, m.z, 0.45, 7, 9); break; } if (!who) return; }
    if (!who.on || who.state !== 'die') { drop(); return; }   /* it was called up again, or the hero has gone elsewhere */
    F.t += dt; const u = F.t, at = HITS[who.kind] || 2, still = fx.calm || bits.calm, hex = BREATH[who.kind] || 0xe8dcc0, r = Math.max(0.6, who.r);
    if (!still) F.light = u < at ? 1 - 0.4 * soft(u / Math.min(1.6, at * 0.8)) : 0.6 + 0.52 * soft((u - at) / 0.7) - 0.12 * soft((u - at - 0.7) / 3.2);
    if ((puffT -= dt) <= 0 && u < at + AFTER - 1.5) { const past = u - at, k = past < 0 ? 0.5 : 1 - past / AFTER; puffT = still ? 0.6 : 0.17; bits.vapour(who.x, past < 0 ? 0.9 : 0.35, who.z, past > 0 && past < 2.5 && !still ? 2 : 1, hex, 1.1 + 0.4 * r, past < 0 ? 0.5 : 0.95, 0.4 * k, r * 0.9); }
    if (!hit && u >= at) { hit = true; const x = who.x, z = who.z, c = tone(); bits.roll(x, z, r * 0.8, still ? 3.5 : 7.5, still ? 12 : 30, c, still ? 1.3 : 1.9); if (!still) { bits.roll(x, z, r * 0.5, 3.4, 14, c, 2.2); bits.chips(x, 0.2, z, 0, 0, 22, bits.earth(), 1.5, 2); bits.gust(x, z, 1, 17, 10); } }
    if (u > at + AFTER) { F.light = 1; who = null; F.on = null; } };
  return F;
}
