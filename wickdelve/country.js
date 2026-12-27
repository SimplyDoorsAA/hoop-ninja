/* The open country: which land and place the hero is in, which bonfires burn, what has been found, the guardian's ring, and the ways from one land to the next.
   What is kept for good lives in save.land; a Daily or Twisted run and the test mode use a sheet of their own that is thrown away. */
import { makePacks } from './packs.js';
import { makeRoads } from './roads.js';
import { PASS, BACK, plan } from './land.js';
import { makeGreat } from './landmarks.js';
import { makeFinds } from './finds.js';
import { makeMark, cleanFell, afterFall } from './souls.js';
const CHEST_WAIT = 30 * 60e3, DAYLIGHT = 1e13;
export const COUNTRY_CSS = `
#veil{position:fixed;inset:0;z-index:15;background:#050406;opacity:0;pointer-events:none;transition:opacity .36s;display:grid;place-items:center;color:#e8c98a;font:700 34px/1.2 Georgia,"Palatino Linotype",Palatino,serif;letter-spacing:.08em;font-variant:small-caps;text-align:center}
#veil.on{opacity:1;pointer-events:auto}
#veil small{display:block;margin-top:10px;font:500 16px/1.3 Georgia,serif;letter-spacing:.05em;color:#a89874;font-variant:normal}#veil i{display:block;width:min(300px,60vw);height:4px;margin:18px auto 0;border-radius:2px;background:#2c241a;overflow:hidden}#veil i::before{content:"";display:block;height:100%;background:#e0a050;transform:scaleX(var(--k,0));transform-origin:left;transition:transform .2s}
#place{position:fixed;left:0;right:0;top:calc(21% + env(safe-area-inset-top));text-align:center;pointer-events:none;z-index:4;opacity:0;transition:opacity .9s;color:#f0dcae;font:700 30px/1.15 Georgia,"Palatino Linotype",Palatino,serif;letter-spacing:.09em;font-variant:small-caps;text-shadow:0 2px 4px #000,0 0 22px rgba(0,0,0,.9)}
#place small{display:block;margin-top:4px;font:500 15px/1.2 Georgia,serif;letter-spacing:.05em;color:#c8b68e;font-variant:normal}
#place.on{opacity:1}body.menuing #place{opacity:0}
@media(max-height:480px){#more #map{grid-column:1;grid-row:2}#more #test{grid-row:3}}
@media(max-height:480px){#place{top:calc(16% + env(safe-area-inset-top));font-size:24px}}
@media(prefers-reduced-motion:reduce){#veil,#place{transition:none}}`;

/* an older or damaged save still loads: a game from before the open land already owns every land its guardians opened and every fire up to its farthest mile */
export function cleanLand(save, blessIds) {
  const num = (v, lo, hi) => { v = typeof v === 'number' ? Math.floor(v) : NaN; return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo; }, obj = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : null), src = obj(save.land), top = Math.floor((save.gate - 1) / 5);
  const masks = o => { const out = {}; if (obj(o)) for (const k of Object.keys(o).slice(0, 2000)) { const b = num(+k, 0, 1999), v = num(o[k], 0, 1073741823); if (String(b) === k && v) out[b] = v; } return out; };
  const l = save.land = { old: src && Number.isFinite(src.old) ? num(src.old, 0, 9999) : save.best, at: [0, 0], lit: masks(src && src.lit), seen: masks(src && src.seen), given: masks(src && src.given), bless: {}, gifts: num(src && src.gifts, 0, 99), loot: {} };
  l.finds = masks(src && src.finds); l.walked = masks(src && src.walked); if (!src || !src.wide) for (const b of Object.keys(l.seen)) if ((l.seen[b] & 131071) === 131071) l.walked[b] = 1; l.wide = 1;   /* a land that was walked to its last place before the lands grew stays walked */
  l.gates = masks(src && src.gates); for (const b of Object.keys(l.gates)) if (!(l.gates[b] &= 7)) delete l.gates[b];   /* the gates of the strongholds that were opened: holds.js */
  l.marks = masks(src && src.marks); for (const b of Object.keys(l.marks)) if (!(l.marks[b] &= 3)) delete l.marks[b];   /* the landmarks reached and their chests: landmarks.js */
  if (src && obj(src.bless)) for (const id of blessIds) { const n = num(src.bless[id], 0, 99); if (n) l.bless[id] = n; }
  { const f = src && cleanFell(src.fell, blessIds, top, num, masks); if (f) l.fell = f; }   /* the blessings left where the hero fell: souls.js */
  if (src && obj(src.loot)) for (const k of Object.keys(src.loot).slice(-80)) { const m = num(+k, 1, 9999), t = num(src.loot[k], 0, DAYLIGHT); if (String(m) === k && t) l.loot[m] = t; }
  const a = src && Array.isArray(src.at) ? src.at : [top, 0], b = num(a[0], 0, top), k = num(a[1], 0, 5); l.at = [b, isLit(l, top, b, k) ? k : 0];
}
const isLit = (l, top, b, k) => (k === 0 ? b <= top : !!((l.lit[b] || 0) & (1 << k)) || k < 4 && b * 5 + k + 1 <= l.old);

export function makeCountry(g) {
  const { P, R, mobs, world, save, keep, say, pop, sfx, build, el, maxLife, herd, pool } = g, wait = ms => new Promise(r => setTimeout(r, ms)), maps = world.maps, C = { band: -1 }, quick = typeof location !== 'undefined' && new URLSearchParams(location.search).has('still');
  const packs = C.packs = makePacks(Object.assign({ beaten: p => beaten(p), woken: p => { R.wave = 1; g.woke([...new Set(p.who.filter(s => s.m).map(s => s.m.kind))]); } }, g)), top = () => Math.floor((save().gate - 1) / 5), blank = () => ({ old: 0, at: [0, 0], lit: {}, seen: {}, given: {}, bless: {}, gifts: 0, loot: {} });
  const L = C.sheet = () => (R.guest ? R.own || (R.own = blank()) : save().land);
  C.lit = (b, k) => isLit(L(), R.guest ? Math.max(b === R.home ? b : 0, top()) : top(), b, k); C.litList = b => [0, 1, 2, 3, 4, 5].filter(k => C.lit(b, k)); C.top = top;
  C.seen = (b, i) => { const l = L(); return !!((l.seen[b] || 0) & (1 << i)) || (!R.guest && i < 17 && b * 5 + 5 <= l.old); };   /* who was here before the open land knows its first seventeen places; what came later is new to everyone */
  const mark = (o, b, i) => { const was = o[b] || 0; o[b] = was | (1 << i); return o[b] !== was; };

  /* ----- the dark that covers a journey, and the soft name of a place ----- */
  const veil = el('div', { id: 'veil' }), title = el('div', { id: 'place' }); title.setAttribute('aria-live', 'polite'); document.body.append(veil, title); let titleT = 0; C.fading = false;
  /* in the dark nothing answers: a button or key under it would start a second journey, and the first would still end */
  for (const n of ['click', 'keydown']) addEventListener(n, e => { if (C.fading) { e.stopImmediatePropagation(); if (n === 'click') e.preventDefault(); } }, true);
  const lift = () => requestAnimationFrame(() => requestAnimationFrame(() => { veil.classList.remove('on'); C.fading = false; if (document.body.classList.contains('menuing')) return; R.paused = false; }));
  /* the kinds a land needs: whoever may walk in its last mile, its guardian, and whoever the test mode asks for */
  C.extra = []; C.kinds = band => [...new Set([...pool(band * 5 + 5), g.bossFor(band * 5 + 5), ...C.extra])]; C.ready = band => !herd || herd.has(C.kinds(band));
  /* band: the journey ends in that land. Its name stands in the dark while its monsters are fetched, made and drawn once; those of the land left behind go first */
  C.fade = (go, words = '', hold = 0, band = -1) => { if (quick) { go(); return; } if (C.fading) return; C.fading = true; R.paused = true; const far = band >= 0 && (band !== C.band || !C.ready(band)), t0 = performance.now(); veil.replaceChildren(words || (far ? maps.lands[band % maps.lands.length].name : '')); veil.classList.add('on');
    if (!far) { setTimeout(() => { try { go(); } finally { lift(); } }, 400 + hold); return; }
    const line = el('i'), small = el('small', { textContent: 'Loading' }), bar = k => { k = Math.max(line.k || 0, Math.min(1, k)); line.k = k; line.style.setProperty('--k', k); line.setAttribute('aria-valuenow', Math.round(k * 100)); }, box = el('div', {}, [...veil.childNodes, small, line]); line.setAttribute('role', 'progressbar'); line.setAttribute('aria-label', 'Loading'); veil.replaceChildren(box); bar(0);
    setTimeout(async () => { try { if (herd) { for (const m of mobs) m.gone(); packs.drop(); R.boss = R.beast = null; herd.want(C.kinds(band)); while (herd.busy()) { bar(0.6 * herd.share()); await wait(50); } } go(); if (g.settled) await g.settled(k => bar(0.6 + 0.4 * k)); bar(1); await wait(Math.max(150, 1200 + hold - (performance.now() - t0))); } finally { lift(); } }, 400 + hold); };
  const name = (t, small) => { title.replaceChildren(t, el('small', { textContent: small || '' })); title.classList.add('on'); clearTimeout(titleT); titleT = setTimeout(() => title.classList.remove('on'), 2600); };
  C.hush = () => { clearTimeout(titleT); title.classList.remove('on'); };

  /* ----- arriving somewhere ----- */
  /* a land whose guardian was beaten before there were strongholds has its great doors open */
  maps.gatesOpen = b => ((L().gates || {})[b] || 0) | (C.beaten(b) ? 1 : 0);
  C.gatesOf = b => maps.gatesOpen(b); let hop = null; C.held = () => (R.phase === 'fight' && hop ? null : maps.on && !hop && !P.down && maps.hold ? maps.hold.near(P) : null);
  C.holdAct = () => { const o = C.held(); if (!o) return; if (o.drop) { const d = o.drop, x0 = P.x, z0 = P.z, side = d.dx ? 'z' : 'x', x1 = d.x + d.dx * 1.75, z1 = d.z + d.dz * 1.75; hop = { t: 0, long: 0.42 + 0.05 * (d.hi - d.lo), x0, z0, x1: d.dx ? x1 : x0, z1: d.dz ? z1 : z0 }; P.face = Math.atan2(d.dx, d.dz); sfx('dash'); return; } if (o.shut) { sfx('clang'); say('It does not open from this side.'); return; } maps.hold.open(o.gate.c); const l = L(); l.gates = l.gates || {}; l.gates[C.band] = (l.gates[C.band] || 0) | (1 << o.gate.k); sfx('kindle'); name('A way back', `${o.gate.name} will stay open`); keep(); };
  /* dropping off a broken edge: about half a second in which nothing else happens */
  C.hopStep = dt => { if (!hop) return false; hop.t += dt / hop.long; const k = Math.min(1, hop.t), e = k * k * (3 - 2 * k); P.x = hop.x0 + (hop.x1 - hop.x0) * e; P.z = hop.z0 + (hop.z1 - hop.z0) * e; P.vx = P.vz = 0; if (k >= 1) { hop = null; if (world.puff) world.puff(P.x, P.z, 0, 0, 8); sfx('thud'); } return true; };
  const roads = C.roads = makeRoads(Object.assign({}, g, { packs, land: C }));   /* life between the places: roads.js */
  C.load = (band, at = 0) => {   /* at: a fire's number, 'south', 'north' or 'ring' */
    g.sweep(); packs.drop(); for (const m of mobs) m.gone(); R.boss = null; R.again = false; R.beast = null; R.curse = ''; R.box = {}; R.nk = {}; if (herd) { herd.want(C.kinds(band)); if (quick) herd.now(C.kinds(band)); } if (maps.band !== band) world.layout(band, C.litList(band)); else { maps.seal(false); maps.light(C.litList(band), true); }
    hop = null; maps.hold.sync(maps.gatesOpen(band)); C.band = band; R.place = -1; R.floor = band * 5 + 1; R.wave = 0; R.phase = 'in'; R.windUsed = false; world.tint(band); g.camp(); const M = maps, f = M.fires[typeof at === 'number' ? at : 0], q = M.rooms[f.place], n = M.rooms[M.plan.places[f.place].links[0]];
    if (at === 'south') world.put(M.rooms[0].x, BACK - 4, M.rooms[0].x, 0); else if (at === 'north') world.put(0, PASS + 3.4, 0, 20); else if (at === 'ring') world.put(0, 13.5, 0, 0); else if (!at) world.put(M.start[0], M.start[1], f.x, f.z);   /* the first thing seen is the fire and the people round it */ else { const d = Math.hypot(n.x - q.x, n.z - q.z) || 1, [x, z] = M.freeNear(f.x - (n.x - q.x) / d * 1.9 + 0.6, f.z - (n.z - q.z) / d * 1.9); world.put(x, z, f.x, f.z); }
    packs.fill(); C.lay(); where(true);
    roads.load(band, maps.plan, maps);
    great.set(); finds.set(); };
  C.goTo = (band, at) => C.fade(() => { C.load(band, at); sayLand(); }, '', 0, band);
  const sayLand = () => { const s = save(); if (C.band === 0 && s.best < 1 && !R.guest) say('Talk to the people at the fire, then follow any trail. Drink from your flask when you are hurt.'); };

  /* ----- which place is this? It sets the danger of everything around ----- */
  function where(first) {
    const k = maps.placeAt(P.x, P.z, R.place); if (k !== R.place) { const q = maps.rooms[k]; R.place = k; R.wave = 0; if (q.mile !== R.floor || first) { const was = R.floor; R.floor = q.mile; mile(was, first); } g.paint(); C.inside = -1; }
    const q = maps.rooms[k]; if (C.inside !== k && Math.hypot(P.x - q.x, P.z - q.z) < q.rad + 1) { C.inside = k; const isNew = mark(L().seen, C.band, k); if (R.phase !== 'menu') name(q.name, k === 0 ? maps.name : q.type === 'ring' ? (C.beaten() ? 'the stones are quiet' : 'something waits inside') : isNew && q.type === 'glade' ? 'a hidden place' : ''); if (isNew) { keep(); if (q.type !== 'camp' && !first) sfx('pick'); } }
  }
  /* a new mile: its chest and, sometimes, a shrine are set out. A dare that was taken still holds until a place is cleared */
  function mile(was, first) {
    if (R.box && R.chest && !first) R.box[was] = { c: R.chest }; if (R.chest) note(); const curse = R.curse, f = R.floor, M = maps, start = M.start, l = L(); M.nook = M.nooks[f] || null; R.looted = {}; if (l.loot[f] && Math.abs(Date.now() - l.loot[f]) < CHEST_WAIT) R.looted[f] = 1;
    const q = M.rooms.find(o => o.type === 'fight' && o.mile === f && packs.left(o.k)); let dared = R.dared && R.dared[f]; if (!q && R.dared) R.dared[f] = 1; if (q) { const n = M.rooms[M.plan.places[q.k].links[0]], d = Math.hypot(n.x - q.x, n.z - q.z) || 1; M.start = [q.x + (n.x - q.x) / d * q.rad * 0.75 - 2.4, q.z + (n.z - q.z) / d * q.rad * 0.75]; }
    build.floor(f, f % 5 === 0); if (!q && R.dared && !dared) R.dared[f] = 0; M.start = start; R.curse = first ? '' : curse; const b = R.box && R.box[f]; if (b && R.chest) { const c = R.chest, rare = !!(b.c.guard || b.c.kept); c.kept = b.c.kept; if (c.box && !!c.guard !== rare) { c.box.hide(); c.box = build.chests.pick(rare ? 'rare' : 'common'); c.box.place(c.x, c.z, c.angle); } c.guard = b.c.guard; }
  }
  /* the chests of the other miles, so that one seen from afar does not appear out of nothing: one of each kind is moved about */
  const far = { common: null, rare: null }; let farT = 0;
  function nooks() {
    if (!far.rare) for (const k of ['common', 'rare']) { far[k] = build.chests.more(k); far[k].hide(); far[k].at = 0; }
    if (--farT > 0 && !['common', 'rare'].some(k => far[k].at && (far[k].state === 'off' || far[k].at === R.floor))) return; farT = 12; const l = L(), best = { common: null, rare: null };
    for (const m of Object.keys(maps.nooks)) { const f = +m; if (R.chest && (f === R.floor || Math.hypot(maps.nooks[m][0] - R.chest.x, maps.nooks[m][1] - R.chest.z) < 3)) continue; if ((l.loot[f] && Math.abs(Date.now() - l.loot[f]) < CHEST_WAIT) || (R.box && R.box[f] && R.box[f].c.open)) continue; const n = build.nook(f), d = Math.hypot(n.x - P.x, n.z - P.z), was = R.box && R.box[f] && R.box[f].c, k = (was ? was.guard || was.kept : n.guard) ? 'rare' : 'common'; if (d < 50 && (!best[k] || d < best[k].d)) best[k] = { f, n, d }; }
    for (const k of ['common', 'rare']) { const b = far[k], w = best[k]; if (!w) { if (b.at) { b.hide(); b.at = 0; } } else if (b.at !== w.f || b.state === 'off') { b.hide(); b.at = w.f; b.place(w.n.x, w.n.z, w.n.angle); b.root.visible = true; } }
  }
  function note() { if (R.chest && R.chest.open) { const t = Date.now(); for (const m of Object.keys(maps.nooks)) if (Math.hypot(maps.nooks[m][0] - R.chest.x, maps.nooks[m][1] - R.chest.z) < 6 && !(Math.abs(t - (L().loot[m] || 0)) < CHEST_WAIT)) { L().loot[m] = t; keep(); } } }

  /* ----- a place is cleared when the last pack that belongs to it is beaten ----- */
  function beaten(p) { if (p.place < 0 || packs.left(p.place)) return; const l = L(), gift = !mark2.holds(l, C.band, p.place) && mark(l.given, C.band, p.place); if (gift) l.gifts++; R.tally = (R.tally || 0) + 1; R.floor = p.mile; g.cleared(maps.rooms[p.place], gift); R.phase = 'clear'; }

  /* ----- the guardian's ring ----- */
  C.beaten = (b = C.band) => save().gate > b * 5 + 5 || !!(R.downed && R.downed[b]);
  C.fight = again => { R.again = !!again; packs.drop(); for (const m of mobs) m.gone(); R.beast = null; R.floor = C.band * 5 + 5; R.place = maps.plan.ring; P.x = Math.max(-9.5, Math.min(9.5, P.x)); P.z = Math.max(-6.4, Math.min(6.6, P.z)); maps.seal(true); C.hush(); g.guardian(); };
  C.fallen = () => { C.fellAt = performance.now(); if (R.again) { R.again = false; maps.seal(false); return; } (R.downed = R.downed || {})[C.band] = 1; maps.seal(false); const l = L(); if (!mark2.holds(l, C.band, maps.plan.ring) && mark(l.given, C.band, maps.plan.ring)) l.gifts++; };   /* the stones sink; what was beaten stays beaten */
  /* a beaten guardian's body lies in its ring until the hero asks for the fight again. That fight is for its own sake: a few Glints, no finds */
  C.lord = () => g.bossFor(C.band * 5 + 5); C.body = () => mobs.find(m => m.boss && m.on && !m.alive && m.kind === C.lord());
  C.canCall = () => { if (!maps.on || R.phase !== 'in' || !C.beaten() || performance.now() - (C.fellAt || -1e9) < 3000) return false; if (Math.hypot(P.x, P.z) < 2.2) return true; const b = C.body(); return !!b && Math.hypot(P.x - b.x, P.z - b.z) < b.r + 1.7; };
  C.again = () => { if (C.canCall()) C.fight(true); };
  let layT = 0; C.lay = () => { if (!C.beaten() || C.body()) return; const m = mobs.find(o => o.kind === C.lord()); if (m) g.lay(m); };

  /* ----- bonfires ----- */
  C.fire = () => { if (!maps.on || R.phase === 'fight') return null; for (const f of maps.fires) if (Math.hypot(P.x - f.x, P.z - f.z) < 2.1) return f; return null; };
  C.kindle = f => { mark(L().lit, C.band, f.k); maps.light(C.litList(C.band)); const fx = world.fx; if (fx) { fx.ring(f.x, f.z, 3, 0xff9a40, 0.7); fx.flash(f.x, 0.8, f.z, 0xffa040, 3, 0.4); } sfx('kindle'); name(f.name, 'the fire is lit'); keep(); };
  C.rest = f => { L().at = [C.band, f.k]; g.rest(); g.sweep(); packs.fill(); R.beast = null; R.wave = 0; R.windUsed = false; R.box = {}; keep(); };
  C.gifts = () => L().gifts; C.bless = id => { const l = L(); if (l.gifts > 0) l.gifts--; l.bless = Object.assign({}, R.bless); keep(); };
  C.lose = () => { hop = null; const l = L(); l.bless = { ...R.bless }; const left = mark2.leave(l, C.band); if (left) { l.gifts = 0; l.given = {}; } else delete l.fell; l.bless = afterFall(l.bless); R.bless = { ...l.bless }; R.box = {}; R.dared = {}; return left; };
  C.travel = (b, k) => { if (!C.lit(b, k)) return; C.fade(() => { L().at = [b, k]; C.load(b, k); g.rest(); keep(); }, '', 0, b); };

  const great = C.great = makeGreat({ ...g, sheet: L, packs, land: C }), finds = C.finds = makeFinds({ ...g, sheet: L, packs, land: C }), mark2 = C.fell = makeMark({ ...g, sheet: L, land: C });
  C.tick = dt => {
    if (R.phase === 'menu' || R.phase === 'dead' || P.down) return; note();
    if (R.phase === 'clear') R.phase = 'in';
    if (maps.on) {
      maps.quietRing = C.beaten(); where(); if (!(R.test && R.test.only)) packs.tick(dt);
      if (R.curse !== R.curseWas) { R.curseWas = R.curse; if (R.curse === 'giant') for (const p of packs.list) if (!p.awake) for (const s of p.who) if (s.m && s.m.alive) s.m.hp = s.m.top = Math.round(s.m.top * 1.4); }
      if (R.phase !== 'clear' && !(R.test && R.test.only)) R.phase = mobs.some(m => m.on && m.alive && !m.nap) ? 'fight' : 'in';
      if (!C.beaten() && !(R.test && R.test.only) && Math.abs(P.x) < 9.6 && P.z < 6.2 && P.z > -6.5) { C.fight(); return; }
      if (P.z < PASS && Math.abs(P.x) < 8 && !C.fading) { P.z = PASS + 0.2; C.goTo(C.band + 1, 'south'); } else if (P.z > BACK && C.band > 0 && !C.fading) { P.z = BACK - 0.2; C.goTo(C.band - 1, 'north'); }
      if (--layT <= 0) { layT = 40; if (R.phase === 'in' && P.z < 75) C.lay(); }   /* its shape may not have been ready yet when the land was entered */
      if (!C.fading) { great.tick(); finds.tick(); mark2.tick(dt); nooks(); }
      roads.step(dt, performance.now() / 1000);
    }
  };
  C.plan = plan; return C;
}
