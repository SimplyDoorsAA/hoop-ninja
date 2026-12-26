/* The chests of the wider lands: one in every settlement, held shut until its monsters are beaten; one in each of the new glades; one at the end of every other side path.
   Each opens once and never again. Kept in save.land.finds, a small number for each land: bits 0-1 the glades, 2-4 the settlements, 5-9 the side paths, 12-17 the stronghold.
   Only the nearest are really there: two plain chests and one chained one are moved about. */
export function makeFinds(g) {
  const { P, R, world, build, save, packs, land, keep, say, sfx, pop } = g, M = world.maps, C = {}, box = { common: [], rare: [] }; let all = [], told = null, look = 0;
  const has = f => !!(((save().land.finds || {})[land.band] || 0) & (1 << f.bit)), put = f => { const l = save().land, o = l.finds || (l.finds = {}); o[land.band] = (o[land.band] || 0) | (1 << f.bit); };
  C.list = () => all; C.left = () => all.filter(f => !has(f)).length;
  C.hide = () => { for (const k of ['common', 'rare']) for (const b of box[k]) { b.hide(); b.at = null; } };
  C.set = () => { if (!box.rare.length) { box.common.push(build.chests.more('common'), build.chests.more('common')); box.rare.push(build.chests.more('rare')); for (const k of ['common', 'rare']) for (const b of box[k]) b.hide(); }
    C.hide(); all = []; look = 0; if (!M.on || !M.plan || R.guest) return; const mile = i => M.plan.places[i].mile;
    for (const f of M.finds || []) all.push({ bit: f.k - 4, x: f.x, z: f.z, a: Math.atan2(M.rooms[f.k + 17].x - f.x, M.rooms[f.k + 17].z - f.z), kind: 'common', mile: mile(f.k + 17) });
    for (const o of M.boxes || []) { const t = M.plan.trails[o.t]; all.push({ bit: o.bit, x: o.x, z: o.z, a: o.a, kind: o.rare || o.site !== undefined ? 'rare' : 'common', place: o.site, mile: o.hold !== undefined ? mile(o.hold) : o.site !== undefined ? mile(o.site) : t ? Math.max(mile(t[0]), mile(t[1])) : land.band * 5 + 1 }); } };
  /* the nearest places get a chest before anyone can see them */
  function deal() { const near = all.filter(f => (f.d = Math.hypot(f.x - P.x, f.z - P.z)) < 52).sort((a, b) => a.d - b.d); for (const [kind, n] of [['common', 2], ['rare', 1]]) { const want = near.filter(f => f.kind === kind).slice(0, n), l = box[kind]; for (const b of l) if (b.at && (!want.includes(b.at) || b.state === 'off')) { b.hide(); b.at = null; } for (const f of want) { if (l.some(b => b.at === f)) continue; const b = l.find(o => !o.at); if (!b) continue; b.at = f; b.place(f.x, f.z, f.a); b.root.visible = true; if (has(f)) b.opened(); } } }
  C.tick = () => { if (!all.length || R.phase === 'menu' || R.guest) return;
    if (--look < 0 || box.common.some(b => b.at && b.state === 'off') || box.rare.some(b => b.at && b.state === 'off')) { look = 15; deal(); }
    for (const kind of ['common', 'rare']) for (const b of box[kind]) { const f = b.at; if (!f) continue; const d = Math.hypot(P.x - f.x, P.z - f.z); if (d < 4) build.block(b); if (P.down || b.state !== 'shut' || d > 2.4) continue;
      const left = f.place !== undefined && packs.left(f.place); if (left || R.phase === 'fight') { if (told !== f) { told = f; say(left ? 'The chains hold. Beat the monsters of this place first.' : 'Deal with the monsters first.'); } continue; }
      if (d < 1.42 && b.open()) { const big = kind === 'rare', n = big ? 15 + f.mile * 3 : 6 + f.mile * 2, out = { angle: b.angle, y: b.mouth, far: 1.4, wait: b.popAt }; put(f); told = null; save().glints += n; sfx('chest'); if (world.fx) world.fx.kick(b.x, 1, b.z, 0xffcf6b, big ? 12 : 8); pop(b.x, 2.4, b.z, `+${n} Glints`, '#ffd27a', true); build.drop(build.make(f.mile, big ? 1 : 0, big ? 1 : 0), b.x, b.z, out); if (big || f.bit % 2) build.gems.drop({ chest: true, x: b.x, z: b.z }); keep(); } } };
  return C;
}
