/* The monsters of the open land. They stand about in packs, unaware, until the hero comes close, strikes one or is seen; then the whole pack gives chase.
   Run far enough and they lose heart and walk home. A beaten pack stays beaten until the hero rests, travels or falls.
   Only the packs near the hero are really there: the rest are a few numbers in a list. */
const SEE = 42, DROP = 56, MOST = 7, CONE = 10.5, NEAR = 5.6, LOSE = 24;

export function makePacks(g) {
  const { P, R, mobs, world, pop, build, run, pool } = g, maps = world.maps, C = { list: [], off: false }, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), rnd = (a, b) => a + Math.random() * (b - a);

  /* who is out there: two packs in every fighting place, and now and then one on the road between */
  C.fill = () => { C.drop(); C.list = []; if (!maps.plan) return; for (const q of maps.rooms) if (q.type === 'fight') { const p = pool(q.mile), theme = [p[Math.random() * p.length | 0], p[Math.random() * p.length | 0]], a = Math.random() * 6.28, two = q.rad > 9.5 || q.mile > 2; for (let k = 0; k < (two ? 2 : 1); k++) add(q.k, q.x + Math.sin(a + k * 3.14) * q.rad * (two ? 0.46 : 0.15), q.z + Math.cos(a + k * 3.14) * q.rad * (two ? 0.46 : 0.15), q.mile, theme, 0); }
    for (const q of maps.rooms) if (q.type === 'site') { const p = pool(q.mile), a = Math.random() * 6.28; add(q.k, q.x + Math.sin(a) * 2.5, q.z + Math.cos(a) * 2.5, q.mile, [p[Math.random() * p.length | 0], p[Math.random() * p.length | 0]], 1); }   /* a small pack has moved into every settlement */
    { const H = maps.hold && maps.hold.h, q = maps.rooms[maps.plan.keep]; if (H && q) { const p = pool(q.mile); for (const s of H.spots) if (s.c === 'P') add(q.k, s.x, s.z, q.mile, [p[Math.random() * p.length | 0], p[Math.random() * p.length | 0]], 0); else if (s.c === 'A') add(q.k, s.x, s.z, q.mile, ['frog'], 9); else if (s.c === 'G') add(q.k, s.x, s.z, q.mile, [p[Math.random() * p.length | 0]], 9, true); } }   /* the stronghold: a pack in every yard, and its keeper before the ring */
    for (const w of maps.roads || []) if (Math.random() < 0.4) { const p = pool(w.mile); add(-1, w.x, w.z, w.mile, [p[Math.random() * p.length | 0]], 1); } };
  function add(place, x, z, mile, theme, less, keeper) { [x, z] = maps.freeNear(x, z); const n = Math.max(1, Math.min(4, 1 + Math.ceil(mile / 4) - less)), who = [], rare = keeper ? 0 : mile >= 3 && Math.random() < (R.twist.includes('pack') ? 0.5 : 0.18) ? Math.random() * n | 0 : -1; for (let i = 0; i < n; i++) who.push({ k: theme[i % theme.length], rare: i === rare, mark: i !== rare && mile >= 2 && Math.random() < 0.12, dead: false, m: null }); C.list.push({ place, x, z, mile, who, awake: false, here: false, beat: false, lost: 0 }); }
  C.left = place => C.list.filter(p => p.place === place && !p.beat).length;

  /* a monster that knows nothing of the hero runs its own clock against a stand-in: a spot on the ground it strolls to, and a world where nothing can be hurt */
  const naps = new WeakMap(); function nap(m) { let w = naps.get(m); if (!w) { w = Object.create(world); w.P = { x: 0, z: 0, vx: 0, vz: 0, down: 0, hp: 1, safe: 1, dash: 0 }; w.hurt = () => false; w.mayCharge = () => false; w.inView = () => false; w.shield = () => false; w.growl = w.tell = w.toll = () => {}; w.summon = () => {}; w.keepIn = o => { const px = o.px === undefined ? o.x : o.px, pz = o.pz === undefined ? o.z : o.pz; for (const q of mobs) if (q !== o && q.on && q.alive) { const dx = o.x - q.x, dz = o.z - q.z, d = Math.hypot(dx, dz) || 1, r = o.r + q.r + 0.25; if (d < r) { o.x += dx / d * (r - d) * 0.3; o.z += dz / d * (r - d) * 0.3; } } maps.move(o, px, pz, Math.min(o.r, 0.42)); o.px = o.x; o.pz = o.z; }; Object.defineProperty(w, 'calmDown', { get: () => w.rest, set() {} }); naps.set(m, w); } return w; }
  /* a monster acts in a film: it goes for a spot and can hurt nobody */ C.act = (m, dt, x, z, rest) => { const w = nap(m); w.rest = !!rest; w.P.x = x; w.P.z = z; m.step(dt, w); };
  const free = (k, last) => world.spare(k, last);
  function come(p) { const f = p.mile, was = R.floor; R.floor = f; world.hush = true; let i = 0; for (const s of p.who) { if (s.dead) continue; let m = free(s.k); if (!m) for (const k of pool(f)) if ((m = free(k))) break; if (!m) for (const k of [s.k, ...pool(f)]) if ((m = free(k, true))) break;   /* rather a body less than a foe less */ if (!m) continue; const a = i * 2.3 + p.x, d = i ? 1.7 + i * 0.35 : 0, [x, z] = maps.freeNear(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d), w = nap(m); i++;
      const keepW = m.w; m.w = {}; m.spawn(x, z, Math.random() * 6.28, 0.4); m.w = keepW || world; m.px = x; m.pz = z; m.hp = m.top = Math.round(m.spec.hp * run.hpMul(f) * 1.7); if (s.rare) build.rare(m); else if (s.mark) world.EL.mark(m);
      w.rest = true; w.P.x = x; w.P.z = z; m.nap = { p, s, x, z, t: rnd(1, 5), go: false, home: 0 }; s.m = m; for (let q = 0; q < 8 && m.state === 'rise'; q++) m.step(0.2, w); }
    R.floor = was; world.hush = false; p.here = i > 0; if (!i && p.who.every(s => s.dead)) p.beat = true; }
  const leave = p => { for (const s of p.who) if (s.m) { if (s.m.alive) { s.m.nap = null; s.m.gone(); } s.m = null; } p.here = p.awake = false; p.lost = 0; };
  C.drop = () => { for (const p of C.list) leave(p); for (const m of mobs) m.nap = null; };
  C.wake = (p, first) => { if (p.awake || !p.here) return; p.awake = true; p.lost = 0; for (const s of p.who) if (s.m && s.m.alive) { s.m.nap = null; s.m.cd = Math.max(s.m.cd || 0, rnd(0.3, 1)); s.m.px = s.m.x; s.m.pz = s.m.z; if (s.m.rare || (s.m.E && s.m.E.mark)) world.EL.elites.greet(s.m); } if (first) { world.growl(first); pop(first.x, 2.5, first.z, '!', '#ffb060', true); } if (g.woken) g.woken(p); };
  const calmDown = p => { p.awake = false; p.lost = 0; for (const s of p.who) if (s.m && s.m.alive) { const m = s.m, w = nap(m); m.hp = m.top; m.nap = { p, s, x: p.x, z: p.z, t: 9, go: true, home: 9 }; w.rest = false; w.P.x = p.x; w.P.z = p.z; } };

  /* one unaware monster, one moment. The page calls this in place of the monster's own turn */
  C.nap = (m, dt) => { const n = m.nap, w = nap(m), D = w.P; if (m.hp < m.top || m.stag > 0) { C.wake(n.p, m); return; }
    n.t -= dt; const d = Math.hypot(D.x - m.x, D.z - m.z), fly = m.kind === 'moth' || m.kind === 'soot';
    if (n.home > 0) { n.home -= dt; if (d < 2.6 || n.home <= 0) { if (d > 6 && (dist(m, P) > 22 || !world.inView(m))) { const [x, z] = maps.freeNear(n.x, n.z); m.x = m.px = x; m.z = m.pz = z; } n.home = 0; n.t = 0; } }
    else if (n.t <= 0) { n.go = !n.go && !fly; n.t = n.go ? rnd(1.5, 3.5) : rnd(2.5, 7); if (n.go) { const a = Math.random() * 6.28, r = rnd(4, 6), q = maps.freeNear(n.x + Math.sin(a) * r, n.z + Math.cos(a) * r); D.x = q[0]; D.z = q[1]; } else { D.x = m.x + Math.sin(m.face) * 3; D.z = m.z + Math.cos(m.face) * 3; } }
    w.rest = !n.go || d < 3.4; const x0 = m.x, z0 = m.z; m.step(dt * (n.home > 0 ? 1.1 : 0.55), w); if (!isFinite(m.x)) { m.x = x0; m.z = z0; }
    if (n.p.busy && Math.hypot(P.x - m.x, P.z - m.z) > n.p.busy) return;   /* it feeds, and does not look up until one is very close: roads.js */
    if (P.down || world.calmDown || C.blind) return; const dx = P.x - m.x, dz = P.z - m.z, h = Math.hypot(dx, dz); if (h > CONE || n.home > 7) return; const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - m.face), Math.cos(Math.atan2(dx, dz) - m.face))); if ((h < NEAR || off < 1.15) && maps.sees(m.x, m.z, P.x, P.z, 0.12, m.alt, P.alt)) C.wake(n.p, m); };

  let look = 0; C.tick = dt => { if (C.off || !maps.on) return; let live = 0; for (const m of mobs) if (m.on && m.alive) live++;
    for (const p of C.list) { if (p.beat) continue;
      if (p.here) { let any = false, near = 1e9; for (const s of p.who) { if (s.dead) continue; if (!s.m) { any = true; continue; } if (!s.m.alive || !s.m.on) { s.dead = true; s.m.nap = null; s.m = null; if (!p.awake) C.wake(p); continue; } any = true; near = Math.min(near, dist(s.m, P)); }
        if (!any) { p.beat = true; p.here = p.awake = false; if (g.beaten) g.beaten(p); continue; }
        if (p.awake) { if (near > LOSE && !P.down) { if ((p.lost += dt) > 2.5) calmDown(p); } else p.lost = 0; if (near === 1e9) { p.awake = p.here = false; } } } }
    if ((look -= dt) > 0) return; look = 0.25; for (const p of C.list) if (!p.beat) p.d = Math.hypot(p.x - P.x, p.z - P.z); for (const p of C.list) if (p.here && !p.awake && p.d > DROP) { leave(p); }
    live = 0; for (const m of mobs) if (m.on && m.alive) live++; for (const p of C.list.filter(p => !p.beat && !p.here && p.d < SEE).sort((a, b) => a.d - b.d)) { const n = p.who.filter(s => !s.dead).length; if (live + n > MOST && live) { if (p.d > 26) break; const far = C.list.filter(q => q.here && !q.awake && q.d > p.d + 8).sort((a, b) => b.d - a.d)[0]; if (far) { live -= far.who.filter(s => s.m && s.m.alive).length; leave(far); } else if (p.d > 17) break; } come(p); live += n; }   /* the nearest packs come first; one far off makes room for one the hero is walking into */
    world.clearBodies(); };
  C.near = () => C.list.some(p => p.awake);
  C.lead = (m, x, z, go) => { const n = m.nap; if (!n) return; const D = nap(m).P; D.x = x; D.z = z; n.x = m.x; n.z = m.z; n.go = go; n.t = 2; };   /* a pack on a walk is told where to go next: roads.js */
  return C;
}
