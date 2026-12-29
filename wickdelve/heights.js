/* Real height, in the strongholds with open ledges (marked high in holdplans.js). Everywhere else nothing in here does anything.
   The game reckons on the level (relief.js), so a body's place is still x and z; what is new is that it also carries alt, the height its feet are at. On a floor alt is the height of that floor.
   One step more than 0.9 m up is a wall (wilds.js, move). Down is open: the hero walks or rolls off an edge and falls, foes that dare jump after him, archers stay up there and shoot.
   A blow only lands on what stands about as high as the one who strikes; what flies climbs or sinks from the height it left to the height it was meant for. */
const G = 21, LEVEL = 1.6, LOW = 2.1, HURTS = 5.2, STAY = /^(frog|chant|dig)$/, WING = /^(moth|soot)$/;
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));

export function makeHeights(I) {
  const { P, mobs, maps, relief, world, K, A, hero, heroes, arrows, puff, sfx, pop, spark, fx, trails } = I, H = {}, floor = (x, z) => maps.stand(x, z); let falls = 0, px = 0, pz = 0;
  H.on = () => maps.on && maps.high && maps.high(); const on = H.on;
  P.fallT = 0; P.landT = 0; P.landK = 0;

  /* ---- the hero ---- */
  H.reset = () => { P.alt = undefined; P.fallT = P.landT = 0; P.plunge = false; P.brink = 0; };
  /* before he moves: how far down he may step. He stops at a deep edge unless he keeps pushing, and a blow or a cast never carries him over it; a roll, a leap or a foe's blow does */
  H.mind = dt => { if (!on()) { if (P.alt !== undefined) H.reset(); P.deep = undefined; return; } if (P.alt === undefined || Math.hypot(P.x - px, P.z - pz) > 2.5) { P.alt = floor(P.x, P.z); P.fallT = 0; P.vy = 0; }
    const s = Math.hypot(P.vx, P.vz), free = P.fallT > 0 || P.dash > 0 || P.air > 0 || P.ouch > 0; let edge = false; if (!free && P.push > 0.3 && P.swing <= 0 && P.draw <= 0) { const a = P.want === undefined ? Math.atan2(P.vx, P.vz) : P.want; edge = maps.isOpen(P.x + Math.sin(a) * 0.62, P.z + Math.cos(a) * 0.62) && floor(P.x + Math.sin(a) * 0.62, P.z + Math.cos(a) * 0.62) < P.alt - LOW; } P.brink = edge ? (P.brink || 0) + dt : 0; P.deep = free || P.brink > 0.32 ? 1e9 : P.swing > 0 || P.draw > 0 ? 0.9 : LOW; void s; };
  /* after he moved: he stands, or he falls */
  H.hero = dt => { px = P.x; pz = P.z; P.landT = Math.max(0, P.landT - dt); if (!on() || P.alt === undefined) return; const F = floor(P.x, P.z);
    if (P.fallT > 0) { P.vy -= G * dt; P.alt += P.vy * dt; P.fallT += dt; if (P.alt <= F) land(F); }
    else if (F < P.alt - 0.75) { P.fallT = dt; P.vy = P.air > 0 ? 1 : 0; P.top = P.alt; P.sip = 0; const s = Math.hypot(P.vx, P.vz) || 1, a = s > 0.4 ? [P.vx / s, P.vz / s] : [Math.sin(P.face), Math.cos(P.face)]; P.out = [a[0], a[1]]; sfx('dash'); }
    else P.alt = F; };
  /* in the air he keeps going the way he left, clear of the wall, with a little steering */
  H.glide = dt => { if (!(P.fallT > 0) || !P.out) return; const [x, z] = P.out, v = P.vx * x + P.vz * z; if (v < 2.6) { P.vx += x * (2.6 - v); P.vz += z * (2.6 - v); } void dt; };
  function land(F) { const h = P.top - F, deep = Math.max(0, h - HURTS); P.alt = F; P.fallT = 0; P.vy = 0; P.landT = 0.3; P.landK = Math.min(1, h / 5); P.vx *= 0.35; P.vz *= 0.35; falls++; puff(P.x, P.z, 0, 0, h > 2 ? 9 : 4); sfx('thud'); if (h > 2.5) I.shake(Math.min(0.3, 0.06 * h));
    if (P.plunge && !P.down) plunge(h); P.plunge = false;
    if (deep > 0 && !P.down) { const top = I.maxLife(), d = Math.min(P.hp - 1, Math.round(top * Math.min(0.45, 0.07 * deep + 0.05))); if (d > 0) { P.hp -= d; P.ouch = 0.3; pop(P.x, 1.9, P.z, '-' + d, '#ff9a86', true); sfx('hurt'); } } }   /* a very deep fall hurts, but never kills */
  /* a blow called for in the air comes down with him */
  function plunge(h) { const x = P.x + Math.sin(P.face) * 0.5, z = P.z + Math.cos(P.face) * 0.5; I.cutNow(2); P.swing = P.dur * 0.42; sfx('slam', 0, { x, z }); fx.ring(x, z, 2.1, 0xffe0a8, 0.35); fx.scorch(x, z, 0.8); let n = 0; for (const m of mobs) if (m.alive && m.on && m.state !== 'rise' && Math.hypot(m.x - x, m.z - z) < 1.9 + m.r && Math.abs((m.alt === undefined ? P.alt : m.alt) - P.alt) < LEVEL) { m.cut = P.cut; const r = I.strike(m, 1.5 + Math.min(1.4, h * 0.3)); n++; pop(m.x, 1.6, m.z, String(r.dmg), '#ffe08a', true); spark(m.x, 0.9, m.z, 0, 0, 14, 0xffb050); if (!r.dead && !m.boss) I.reel(m, 1.4); } if (n) { pop(P.x, 2.5, P.z, 'From above!', '#ffd27a', true); I.hold(0.13); } }

  /* ---- the foes ---- */
  const wing = m => WING.test(m.kind), dares = m => !m.boss && !STAY.test(m.kind) && !m.keeper;
  H.mob = (m, dt) => { if (!on() || !m.on) { m.alt = m.deep = undefined; m.fallV = 0; m.airy = false; return; } const F = floor(m.x, m.z); if (m.alt === undefined || m.state === 'rise' || m.hx0 === undefined || Math.hypot(m.x - m.hx0, m.z - m.hz0) > 2.2) { m.alt = F; m.airy = false; m.fallV = 0; }
    if (wing(m) && m.alive) { const up = P.alt !== undefined && !m.nap && Math.hypot(m.x - P.x, m.z - P.z) < 12 ? Math.max(F, P.alt) : F; m.alt += Math.max(-4 * dt, Math.min(5 * dt, up - m.alt)); m.deep = 1e9; m.high0 = true; }
    else if (m.airy) { m.fallV -= G * dt; m.alt += m.fallV * dt; if (m.out) { m.x += m.out[0] * dt; m.z += m.out[1] * dt; } m.deep = 1e9; if (m.alt <= F && m.fallV <= 0) touch(m, F); }
    else if (F < m.alt - 0.75) { m.airy = true; m.fallV = 0; m.from = m.alt; m.out = null; m.deep = 1e9; }
    else { m.alt = F; m.deep = !m.alive || Math.hypot(m.kx || 0, m.kz || 0) > 3.4 ? 1e9 : 0.9; }   /* a hard blow, or death, may throw it off an edge */
    m.hx0 = m.x; m.hz0 = m.z; };
  function touch(m, F) { const h = m.from - F; m.alt = F; m.airy = false; m.fallV = 0; m.out = null; m.px = m.x; m.pz = m.z; puff(m.x, m.z, 0, 0, 6); if (Math.hypot(m.x - P.x, m.z - P.z) < 18) sfx('thud', 0, m); if (m.alive && !m.leapt && h > 2 && !m.boss) { const r = I.hurtMob(m, Math.max(1, Math.round(m.top * Math.min(0.5, 0.07 * h)))); if (r.dmg) pop(m.x, 1.5, m.z, String(r.dmg), '#ffc890'); if (!r.dead) I.reel(m, 1.1); } m.leapt = false; }
  H.jump = (m, x, z) => { const dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz) || 1; m.airy = m.leapt = true; m.from = m.alt; m.fallV = 3.4; m.out = [dx / d * 3, dz / d * 3]; m.deep = 1e9; m.face = Math.atan2(dx, dz); if (world.growl) world.growl(m); };
  /* may it walk straight at the hero? */
  H.direct = m => (STAY.test(m.kind) && apart(m) ? true : wing(m) ? maps.sees(m.x, m.z, P.x, P.z, 0.46) : maps.level(m.x, m.z, P.x, P.z, 0.46));
  H.route = (m, x, z) => { if (wing(m) || m.airy) return null; const a = dares(m) && m.alt > P.alt + LEVEL ? null : maps.toHero(x, z); if (a || !dares(m)) return a; const b = maps.dropTo(x, z, P.x, P.z); if (b && floor(b[0], b[1]) < m.alt - 0.75) { if (m.alive && m.state === 'walk' || m.state === 'run') H.jump(m, b[0], b[1]); return null; } return b; };
  /* a foe whose hero is far above or below does not strike at the air: it goes for a spot on its way to him instead, or waits. An archer that can see him shoots */
  const eyes = new WeakMap(), apart = m => m.alt !== undefined && P.alt !== undefined && Math.abs(m.alt - P.alt) > LEVEL;
  H.sees = m => maps.sees(m.x, m.z, P.x, P.z, 0.1, m.alt, P.alt);
  H.view = (m, w) => { if (!on() || !m.alive || wing(m) || m.boss || m.alt === undefined) return w; const far = apart(m), bow = !!m.shots, look = far && !(bow && H.sees(m)); if (!far && !bow) return w;
    let e = eyes.get(m); if (!e || e.w !== w) { const v = Object.create(w), p = Object.create(P); e = { w, v, p, wait: false, look: false }; Object.defineProperty(v, 'P', { get: () => (e.look ? p : P) }); Object.defineProperty(v, 'calmDown', { get: () => (e.look && e.wait) || w.calmDown, set: q => { w.calmDown = q; } }); v.mayCharge = q => !e.look && w.mayCharge(q); v.blocked = (x, z, r) => w.blocked(x, z, r) || (r > 0.1 && maps.edge(x, z, 0.2, m.alt, 0.9)); eyes.set(m, e); }
    e.look = look; if (look) { const down = dares(m) && m.alt > P.alt + LEVEL; let to = bow || down ? null : maps.toHero(m.x, m.z); if (!to && dares(m)) to = maps.dropTo(m.x, m.z, P.x, P.z); e.wait = !to && !bow; const dx = to ? to[0] - m.x : P.x - m.x, dz = to ? to[1] - m.z : P.z - m.z, d = Math.hypot(dx, dz) || 1, l = bow ? 18 : 7; e.p.x = m.x + dx / d * l; e.p.z = m.z + dz / d * l; } return e.v; };

  /* ---- blows ---- */
  H.level = m => !on() || m.alt === undefined || P.alt === undefined || Math.abs(m.alt - P.alt) < LEVEL + (P.fallT > 0 ? 0.5 : 0);
  H.near = (m, x, z) => !on() || m.alt === undefined || Math.abs(m.alt - floor(x, z)) < LEVEL;   /* for what bursts at a spot */
  /* does a foe's blow reach him? by: whose turn it is. A shot counts at the height it flies at */
  H.reaches = by => { if (!on() || !by || by.alt === undefined || P.alt === undefined) return true; if (by.shots) { let best = null, bd = 1.2; for (const o of by.shots) if (o.on && o.arc) { const d = Math.hypot(o.x - P.x, o.z - P.z); if (d < bd) { bd = d; best = o; } } if (best) return Math.abs(at(best) - P.alt) < 1.7; } return Math.abs(by.alt - P.alt) < LEVEL + 0.2; };
  /* what flies: from the height it left to the height it was meant for, and on along that line; never into the floor */
  const at = o => { const q = o.arc; return Math.max(q.a + (q.b - q.a) * Math.min(1.6, (o.trav || 0) / q.d), Math.min(floor(o.x, o.z), q.a + 1.2)); };
  H.arc = (o, a, m) => { o.arc = on() && a !== undefined ? { a, b: m && m.alt !== undefined ? m.alt : a, d: m ? Math.max(1, Math.hypot(m.x - o.x, m.z - o.z)) : 10 } : null; };
  H.misses = (o, m) => !!(on() && o.arc && m.alt !== undefined && Math.abs(at(o) - m.alt) > 1.7);
  H.stops = (o, x, z) => !!(on() && o.arc && floor(x, z) > o.arc.a + (o.arc.b - o.arc.a) * Math.min(1.6, (o.trav || 0) / o.arc.d) + 1.2);
  /* a glowing trail is drawn from the ground under it: what must be added for a shot that is higher or lower */
  H.over = (x, z) => { if (!on()) return 0; let best = null, bd = 0.6; const ask = o => { if (o.on && o.arc) { const d = Math.hypot(o.x - x, o.z - z); if (d < bd) { bd = d; best = o; } } }; for (const o of arrows) ask(o); if (world.by && world.by.shots) for (const o of world.by.shots) ask(o); return best ? at(best) - floor(x, z) : 0; };
  /* the thrown axe */
  H.axe = (dt, out) => { if (!on() || P.alt === undefined) { A.alt = undefined; return; } if (A.alt === undefined) A.alt = P.alt; const m = P.mark && P.mark.alive && P.mark.alt !== undefined ? P.mark : null, x = out && m ? m : P, d = Math.max(0.4, Math.hypot(x.x - A.x, x.z - A.z)), to = out && !m ? A.alt : x.alt; A.alt += (to - A.alt) * Math.min(1, 18 * dt / d); };
  H.axeMisses = m => !!(on() && A.alt !== undefined && m.alt !== undefined && Math.abs(A.alt - m.alt) > 1.7);
  H.axeStops = (x, z) => !!(on() && A.alt !== undefined && floor(x, z) > A.alt + 1.2);
  /* the first shot a foe looses is given its line here, the moment it flies */
  H.shots = m => { if (!on() || !m.shots) return; for (const o of m.shots) { if (!o.on) { o.arc = null; continue; } if (!o.arc) H.arc(o, m.alt, P); if (H.stops(o, o.x, o.z)) { o.on = false; puff(o.x, o.z, 0, 0, 1); } } };

  /* ---- the picture: at the lip of a ledge, and in the air, a body is lifted as one piece (relief.js, ride) ---- */
  const bent = (x, z, alt, r) => { if (Math.abs(relief.raw(x, z) - alt) > 0.02 && Math.abs(relief.raw(x, z) - alt) > 0.4) return true; for (let i = 0; i < 8; i++) if (Math.abs(relief.raw(x + Math.sin(i * 0.785) * r, z + Math.cos(i * 0.785) * r) - alt) > 1.05) return true; return false; };
  H.pose = () => { if (relief.rest) relief.rest(); if (!on() || !relief.fine || P.alt === undefined) return; const ride = relief.ride;
    if (P.fallT > 0 || bent(P.x, P.z, P.alt, 1.5)) { ride(hero, P.alt); for (const o of heroes.loose()) ride(o, P.alt); for (const o of trails) ride(o, P.alt); }
    if (K.fly.visible && A.alt !== undefined) ride(K.fly, A.alt);
    arrows.forEach((o, i) => { if (o.on && o.arc) ride(K.arrows[i], at(o)); });
    for (const m of mobs) if (m.on && m.root && m.alt !== undefined) { if (m.shots) for (const o of m.shots) if (o.on && o.arc) ride(o.g, at(o)); if (Math.hypot(m.x - P.x, m.z - P.z) > 45) continue; if (m.airy || bent(m.x, m.z, m.alt, m.r + 0.8)) { ride(m.root, m.alt); if (m.bar) ride(m.bar, m.alt); } } };
  H.falls = () => falls; H.at = at; H.lerp = lerp; return H;
}
