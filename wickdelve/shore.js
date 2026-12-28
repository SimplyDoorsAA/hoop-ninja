/* The end of the story: the last fight between the two, in the black circle where the sun was broken; the one choice in the game; and the three endings, the last of which has to be earned by having been kind on the way.
   The fight itself is the one of kin.js, which lends its helpers (H). The words are in staydown.js, the sun is M.day in wilds.js, the grave is the one of the opening (signs.js). An ending changes nothing in what the hero owns: afterwards the two hundred lights go out, the night comes back, and the road goes on */
import * as T from './three.module.min.js';
import { halo } from './propkit.js';
import { ease, reading } from './film.js';
import { MEET, ENDS, BEATS, tell, linesOf, read, loved } from './staydown.js';
import { TASKS } from './quests.js';
const PI = Math.PI, mix = (a, b, t) => a + (b - a) * t, EAST = 62, WEST = -66, HUE = 0xffc070, LAND = Object.fromEntries(TASKS.map(t => [t.id, t.land]));

export function makeShore(H) {
  const { g, S, me, shot, both, over, face, turn } = H, { scene, P, R, mobs, world, sfx, hide, page, btn, keep, land, film } = g, C = {}, M = MEET.shore, fx = world.fx, maps = world.maps, m = () => H.body(), say = t => tell(t, me()), has = id => S().story.read.includes(id), lift = (x, z) => (maps.relief && maps.relief.at ? maps.relief.at(x, z) : 0);
  let glass = null, crowd = null, sign = null, wait = 0;

  /* the black circle, burned to glass: smooth and dark, with a ragged edge that still remembers the heat */
  const circle = () => { if (glass) return glass; const n = 72, rows = [0, 0.7, 0.9, 1], pos = [], col = [], ix = []; rows.forEach((r, j) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2, w = j === 3 ? 1 + 0.09 * Math.sin(a * 7 + 1) + 0.07 * Math.sin(a * 13) + 0.04 * Math.sin(a * 29) : 1, q = 4.4 * r * w, x = Math.sin(a) * q, z = Math.cos(a) * q; pos.push(x, 0, z); const k = [0.012, 0.012, 0.03, 0.1][j]; col.push(k * (j === 3 ? 1.3 : 1), k, k, j === 3 ? 0 : 0.97); } }); for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; ix.push(a, a + n, b, b, a + n, b + n); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setAttribute('color', new T.Float32BufferAttribute(col, 4)); q.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); q.setIndex(ix); glass = new T.Mesh(q, new T.MeshPhysicalMaterial({ vertexColors: true, transparent: true, roughness: 0.3, metalness: 0, specularIntensity: 0.05, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); glass.receiveShadow = true; glass.renderOrder = 1; glass.visible = false; scene.add(glass); return glass; };
  const lay = () => { const o = circle(); if (o.visible) return; o.position.set(0, 0.035, 0); o.visible = true; if (land().roads.mow) land().roads.mow(0, 0, 4.3); };
  C.clear = () => { if (glass) glass.visible = false; if (crowd) crowd.visible = false; sign = null; wait = 0; };

  /* the sun of this scene: k how far the day has come, el how high it stands */
  const sun = (k, el, noon = 0) => { if (maps.day) maps.day(k > 0 ? { k, el, az: land().band === 9 ? EAST : WEST, noon } : null); };
  const breath = o => { const f = o.move; o.move = (t, dt) => { m().Q.t += dt; P.t += dt; if (f) f(t, dt); }; return o; }, reel = (shots, then) => film.play(shots.map(breath), then);
  const dark = words => ({ black: true, words: say(words) });

  /* ----- the fight ----- */
  const place = (hz = 5.2) => { const b = m(); lay(); land().packs.drop(); for (const o of mobs) if (o !== b && o.on) o.gone(); H.dress(2); b.lamp = false; b.bare = false; b.Q.down = 0; b.Q.emote = null; b.appear(0, 0, 0, 'stare'); P.x = 0; P.z = hz; P.down = 0; P.emote = null; turn(); };
  function meet() { H.now({ id: 'shore', is: 'film' }); const put = () => { place(); sign = me() ? null : g.signs().stand('PLEASE', 2.5, -3.4, -0.35); P.hp = g.maxLife(); };
    reel([{ black: true, words: M.quiet, start: put }, me() ? over({ words: say(M.there) }, -0.6) : { words: say(M.there), eye: k => [mix(1.3, 1.5, ease(k)), 1.75, mix(0.6, -0.3, ease(k))], at: () => [2.2, 1.45, -3.4], fov: 46 }, over({ words: say(M.open[me()][0]) }), face({ words: say(M.open[me()][1]) }, 0.45, 2.1)],
      () => { place(); H.fight('shore', 2, 0.8); }); }
  /* half way: the bandages come off */
  C.half = now => { const b = m(), hp = b.hp, top = b.top; H.still('stare'); H.now({ ...now, is: 'film' }); turn(); if (H.dist() < 2) { const a = Math.atan2(b.x - P.x, b.z - P.z), x = P.x + Math.sin(a) * 2.4, z = P.z + Math.cos(a) * 2.4; if (!world.blocked(x, z, 0.5)) { b.x = b.px = x; b.z = b.pz = z; } } const l = M.half[me()];
    reel([both({ words: say(l[0]) }, 1, 3.4), face({ words: say(l[1]), start: () => { b.bare = true; b.K.L.hand.getWorldPosition(b.a); if (fx) { fx.flash(b.x, 1.1, b.z, HUE, 2.6, 0.5); fx.ring(b.x, b.z, 2.6, HUE, 0.7); } sfx('kindle'); } }, -0.4, 2)], () => { b.tier = 3; b.bare = true; b.spawn(b.x, b.z, b.face, 0.4); b.hp = hp; b.top = top; H.now({ ...now, is: 'fight', half: true, n: 0, said: 1.5, quiet: 0 }); P.safe = Math.max(P.safe, 1); sfx('boss'); }); };
  C.end = () => { const b = m(); H.still('stare'); b.Q.down = 2; turn(); H.now({ id: 'shore', is: 'film' }); S().story.won = true; S().story.asked = false; keep();   /* who closes the game now is asked again, and comes straight to the choice */
    reel([face({ words: say(M.end[0]) }, 0.35, 2.2, 0.35), both({ words: say(M.end[1]) }, -1, 3.2), both({ words: say(M.end[2]), start: () => { b.rise2(); near(); } }, 1, 2.6)], choose); };
  /* close enough to lean on */
  const near = () => { const b = m(), a = Math.atan2(b.x - P.x, b.z - P.z); b.x = b.px = P.x + Math.sin(a) * 0.62; b.z = b.pz = P.z + Math.cos(a) * 0.62; turn(); };

  /* ----- the choice ----- */
  function choose() { H.now({ id: 'shore', is: 'film' }); const c = M.choice, go = kind => { hide(); ending(kind); }, tasks = S().tasks && Array.isArray(S().tasks.done) ? S().tasks.done : [];
    page(c.title, c.lines.map(say), [[btn(...c.light, () => go(loved(tasks, LAND) ? 'dusk' : 'morning')), btn(...c.tip, () => go('night'))]]); }
  C.tick = (dt, calm, forced) => { if (R.phase !== 'in' || P.down || Math.hypot(P.x, P.z) > 15) { wait = 0; return; } lay(); if (calm < (forced ? 0.6 : 2.4)) return; if (!has('tide')) { H.told('tide'); return; }
    if (S().story.won) { H.now({ id: 'shore', is: 'film' }); reel([{ black: true, words: M.quiet, start: () => { place(1.2); near(); } }, both({ words: say(M.end[2]) }, 1, 2.6)], choose); } else meet(); };

  /* ----- the endings: first at the shore, then at Nettlewick ----- */
  function ending(kind) { const s = S(), far = s.story.home, at = far && far[0] * 5 < s.gate ? far : s.land.at.slice();
    const there = () => { sun(0); C.clear(); land().load(0, 0); land().packs.drop(); for (const o of mobs) o.gone(); land().hush(); H.now({ id: kind, is: 'film' }); stage(kind); if (film.skipped) { told(); return; } reel(kind === 'night' ? stone1() : stone2(kind === 'dusk'), told); };
    const told = () => { for (const id of ['shore', kind]) read(s, id); s.story.won = false; s.story.asked = true; s.ended = true; delete s.story.home; H.done(); keep(); sun(0); P.down = 0; P.emote = null; const b = BEATS.find(q => q.id === kind); page(b.title, linesOf(b, me()), [[btn('Go on', '', () => { hide(); home(); }, 'main')]]); };
    const home = () => land().fade(() => { sun(0); C.clear(); g.signs().open(true); H.drop(); s.land.at = at; land().load(at[0], at[1]); P.emote = null; g.rest(); g.paint(); keep(); const e = ENDS.end; R.card = () => g.finale(e.title, [e.play], [kind === 'morning' ? e.hint : e.again]); }, '', 0, at[0]);
    H.now({ id: kind, is: 'film' }); reel(kind === 'night' ? tip() : light(), () => land().fade(there, '', 0, 0)); }

  const low = (o, eye, at) => ({ ...o, eye: k => { const e = eye(k); return [e[0], e[1] + lift(e[0], e[2]), e[2]]; }, at: k => { const e = at(k); return [e[0], e[1] + lift(e[0], e[2]), e[2]]; } });
  function tip() { return [both({ words: say(ENDS.tip), len: 7, start: () => { m().bare = false; if (fx) { fx.beam(P.x, P.z, 0.8, HUE, 2.4); fx.ring(P.x, P.z, 4.2, HUE, 1.6); } sfx('slump'); }, veil: k => 0.72 * ease((k - 0.12) * 1.5), move: t => { film.dim = mix(1.25, 0.1, ease(t / 5)); } }, -1, 3.6), ...ENDS.years.map(dark)]; }

  /* back to back in the circle, side on to the east. d: towards the sun, s: along the two of them */
  const A = EAST * PI / 180, D = [Math.sin(A), -Math.cos(A)], L = [-D[1], D[0]], spot = (d, s) => [D[0] * d + L[0] * s, D[1] * d + L[1] * s];
  function sitBack() { const b = m(), [x, z] = spot(0, 0.2), [u, v] = spot(0, -0.2), a = Math.atan2(L[0], L[1]); b.bare = false; b.Q.down = 0; P.down = 0; P.x = x; P.z = z; P.face = a; P.vx = P.vz = 0; world.put(x, z, x + L[0], z + L[1]); P.emote = 'sit'; P.et = 0; b.x = b.px = u; b.z = b.pz = v; b.face = a + PI; b.mode = b.state = 'sit'; b.Q.emote = 'sit'; b.Q.et = 0; }
  function light() { const l = ENDS.light, day = (a, b, e0, e1, len) => ({ len, move: t => { const k = ease(t / len); sun(mix(a, b, k), mix(e0, e1, k)); } }), W = (d, s, h) => () => { const [x, z] = spot(d, s); return [x, h, z]; }, go = (p, q, h0, h1) => k => { const e = ease(k), a = spot(...p), b = spot(...q); return [mix(a[0], b[0], e), mix(h0, h1, e), mix(a[1], b[1], e)]; };
    return [low({ words: say(l[0]), ...day(0.01, 0.12, -3, -2, 4.6), start: () => { sitBack(); if (fx) { fx.ring(0, 0, 4, HUE, 1.4); fx.flash(0, 0.4, 0, HUE, 2.4, 0.8); } sfx('kindle'); } }, go([-3.4, 1.6], [-3.1, 1.2], 1.5, 1.35), W(0, 0, 0.6)),
      low({ words: say(l[1]), ...day(0.12, 0.26, -2, -1, 6) }, go([-3.6, 0.3], [-3.3, 0], 1.15, 1.05), W(0, 0, 0.72)),
      low({ words: say(l[2]), ...day(0.26, 0.42, -1, 0.6, 6), fov: 38 }, go([-1.2, 2.5], [-1.0, 2.3], 1.15, 1.1), W(0, 0, 0.8)),
      low({ words: say(l[3]), ...day(0.42, 0.95, 0.6, 7, 7.5), fov: 40 }, go([-5.4, 0], [-4.6, 0], 0.95, 0.85), W(0, 0, 1.12)),
      low({ words: say(l[4]), ...day(0.95, 1, 7, 7.5, 4.6), start: () => { sun(0.95, 7); sfx('rooster'); }, fov: 40 }, go([2.6, 1.5], [2.4, 1.2], 1.1, 1.0), W(0, 0, 0.75)),
      low({ words: say(l[5]), ...day(1, 1, 7.5, 8, 4.8), start: () => { sun(1, 7.5); }, alone: true, fov: 46 }, go([-6, 0], [-5.4, 0], 1.6, 1.8), W(20, 0, 5)),
      low({ words: say(l[6]), ...day(1, 1, 8, 8.6, 6), alone: true, fov: 42 }, go([-5.4, 0], [-5.4, 0], 1.8, 2.2), k => { const [x, z] = spot(20, mix(0, 5, ease(k))); return [x, 6, z]; }),
      low({ words: say(l[7]), ...day(1, 1, 8.6, 9, 6.5), alone: true, fov: 36 }, go([-2.6, -1.6], [-2.3, -1.4], 1.05, 0.95), W(0, -0.2, 0.72))]; }

  /* ----- at the grave. Everything is set in its own ground: x to the right, z away from the stone ----- */
  let t = null; const at = (x, y, z) => [t.x + x * t.b + z * t.a, y, t.z - x * t.a + z * t.b], stand = (o, x, z, a) => { const [q, , w] = at(x, 0, z); o.position.set(q, 0, w); o.rotation.set(0, t.turn + a, 0); o.visible = true; };
  const glide = (p, q) => k => { const e = ease(k); return at(mix(p[0], q[0], e), mix(p[1], q[1], e), mix(p[2], q[2], e)); }, still = p => () => at(...p);
  /* who is there when the shot begins, wherever one has skipped to */
  function stage(kind) { t = g.signs().tomb; if (!t) return; g.signs().bury(ENDS[kind === 'night' ? 'back' : 'thanks'][me()]); H.dress(2); const b = m(); b.lamp = kind !== 'night'; b.bare = false; const [x, , z] = at(-1.35, 0, 0.75);
    if (kind === 'night') { b.leave(); P.x = x; P.z = z; P.face = t.turn + PI - 0.7; world.put(x, z, ...at(0, 0, -0.6).filter((_, i) => i !== 1)); P.emote = 'sit'; P.et = 0; P.down = 0; } else { b.appear(x, z, t.turn + PI - 0.7, 'stare'); const [u, , v] = at(0, 0, 0.35); P.x = u; P.z = v; P.face = t.turn; P.vx = P.vz = 0; film.sunk = -2.6; } }
  const carved = (words, len) => ({ words: say(words), len, eye: glide([0.42, 1.0, 1.25], [0.2, 0.92, 0.6]), at: still([0, 0.8, -1.1]) });
  function stone1() { if (!t) return [dark(ENDS.wait)]; return [carved(ENDS.backSaid, 5.5), { words: say(ENDS.wait), len: 11, eye: glide([1.7, 1.3, 2.9], [2.6, 1.9, 4.6]), at: still([-0.95, 0.7, -0.1]) }]; }

  /* two hundred lights in the dark behind the ones who have names */
  const lights = () => { if (crowd) return crowd; const n = 210, pos = [], h = halo(0xffb050, 1), map = h.material.map; for (let i = 0; i < n; i++) { const u = (i * 0.618034) % 1, v = (i * 0.754877) % 1, z = 7.5 + 24 * v; pos.push((u - 0.5) * (9 + z * 1.15), 0.95 + 0.4 * ((i * 0.3819) % 1), z); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); crowd = new T.Points(q, new T.PointsMaterial({ map, color: 0xffb458, size: 0.55, sizeAttenuation: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: false })); crowd.frustumCulled = false; crowd.visible = false; scene.add(crowd); return crowd; };
  const friends = n => { const f = id => (g.folk().find(q => q.f.id === id) || {}).grp, r = land().roads.all().figs, list = [[f('smith'), -2.3, 3.1, PI + 0.5], [f('odda'), -0.7, 3.9, PI + 0.1], [r.lamps, 1.2, 3.8, PI - 0.25], [r.carter, 3.4, 4.6, PI - 0.5], [r.digger, -3.7, 1.7, PI + 1.2]]; list.forEach(([o, x, z, a], i) => { if (!o) return; if (i < n) stand(o, x, z, a); else o.visible = false; }); };
  const kinSits = () => { const b = m(); b.mode = b.state = 'sit'; b.Q.emote = 'sit'; b.Q.et = 0; }, kinStands = (x, z, a) => { const b = m(), [u, , v] = at(x, 0, z); b.Q.emote = null; b.mode = b.state = 'stare'; b.x = b.px = u; b.z = b.pz = v; b.face = t.turn + a; };
  function stone2(more) { if (!t) return [dark(ENDS.thanksSaid)]; const E2 = ENDS, noon = () => sun(1, 30, 1), hid = { alone: true }; const out = [{ ...hid, words: say(E2.home), len: 4.6, start: noon, eye: glide([2.9, 1.9, 4.6], [2.4, 1.7, 3.9]), at: still([-0.5, 0.9, -0.4]) }, { ...hid, ...carved(E2.thanksSaid, 5.6), start: noon }, { ...hid, words: more ? say(E2.sits) : say(E2.light[7]), len: 6, start: () => { noon(); kinSits(); }, eye: glide([1.6, 1.15, 2.3], [1.9, 1.3, 3.0]), at: still([-0.8, 0.7, 0.2]) }]; if (!more) return out;
    /* the sun goes down behind her, the first evening in fifty nights */
    const B = m(), sky = k => { const a = WEST * PI / 180, r = k; return [Math.sin(a) * r, -Math.cos(a) * r]; }, kx = () => [B.x, B.z];
    let dust = 0, nails = 0; const all = (n, l) => { friends(n); const c = lights(); c.visible = !!l; c.position.set(t.x, 0, t.z); c.rotation.y = t.turn; };
    out.push({ ...hid, words: say(E2.sets), len: 9, start: () => { kinSits(); }, move: s => { const k = ease(s / 8.4); sun(1 - 0.94 * Math.max(0, (k - 0.35) / 0.65), mix(16, -3, k), 1 - Math.min(1, k * 1.8)); }, end: () => sun(0.05, -3), eye: k => { const [x, z] = kx(), [u, v] = sky(-mix(3.4, 3, ease(k))); return [x + u, 1.0, z + v]; }, at: () => { const [x, z] = kx(); return [x, 1.35, z]; }, fov: 46 },
      { ...hid, words: say(E2.one), len: 9, start: () => { sun(0); kinSits(); all(0, 0); }, eye: glide([0.55, 0.95, -0.75], [0.35, 0.95, -0.6]), at: still([-1.3, 0.72, 0.8]), fov: 40 },
      { ...hid, words: say(E2.other), len: 4.4, start: () => all(1, 0), eye: glide([-0.4, 1.35, -0.2], [-0.7, 1.45, 0.3]), at: still([-2.3, 1.35, 3.1]), fov: 42 },
      { ...hid, words: say(E2.names), len: 8, start: () => { all(5, 0); kinStands(-1.35, 0.9, PI - 0.6); }, eye: glide([1.1, 1.7, -2.6], [0.3, 1.8, -2.9]), at: still([-0.2, 1.1, 3.4]), fov: 56 },
      { ...hid, words: say(E2.all), len: 9, start: () => { all(5, 1); }, eye: glide([0.4, 1.9, -2.8], [0.2, 4.4, -4.4]), at: still([0, 0.8, 7]), fov: 58 },
      { ...dark(E2.hush), len: 3.6 }, { ...dark(E2.nails), len: 4.6, start: () => { nails = 0; }, move: s => { if (nails < 5 && s > 0.4 + nails * 0.62) { nails++; sfx(nails % 2 ? 'scurry' : 'dropbone', 0, { x: P.x, z: P.z }); } } },
      { words: say(E2.hand), len: 5.8, start: () => { all(5, 1); g.signs().open(true); const [u, , v] = at(0, 0, 0.35); P.x = u; P.z = v; P.face = t.turn; film.sunk = -2; P.down = 0.62; kinStands(-1.5, 0.5, PI / 2); sfx('slam', 0, { x: P.x, z: P.z }); }, move: (s, dt) => { const k = ease((s - 0.5) / 3.6); film.sunk = mix(-2.0, 0, k); P.down = Math.max(0.0001, 0.62 * (1 - ease((s - 2.6) / 2))); if ((dust += dt) > 0.28 && k < 0.9) { dust = 0; (world.puff || (() => {}))(P.x, P.z, 0, 0, 5); if (s < 3) sfx('crunch', 0, { x: P.x, z: P.z }); } }, end: () => { film.sunk = 0; P.down = 0; }, eye: glide([1.7, 0.6, 3.1], [2.0, 1.3, 3.6]), at: k => at(-0.3, mix(0.3, 0.95, ease(k * 1.3)), 0.2) },
      { words: say(E2.late), len: 6, start: () => { if (!me()) return; kinSits(); }, eye: glide([0.75, 1.5, 1.7], [0.6, 1.45, 1.5]), at: still([-1.5, me() ? 0.8 : 1.4, 0.5]), alone: true, fov: 42 },
      { words: say(E2.after[0]), len: 11, start: () => { kinStands(-0.95, 0.9, 0.1); const [u, , v] = at(0.1, 0, 0.95); P.x = u; P.z = v; P.face = t.turn - 0.1; }, eye: glide([0.4, 1.5, 4.2], [0.8, 2.6, 7.2]), at: still([-0.4, 1.0, 0.6]), fov: 44 }, { ...dark(E2.after[1]), len: 5.5, end: () => { all(0, 0); } });
    return out; }
  return C;
}
