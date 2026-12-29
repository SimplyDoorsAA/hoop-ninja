/* The opening, as one long film with a fight in the middle: the night the sun went out; down through the earth into the hero's coffin; the way out of it; the stone; the others who get up as well; and the fire at Moorgate.
   Seen once by each hero, and again whenever Odda is asked how it began (then without the fight). The words are in staydown.js (FILM), the things that are only seen here in coffin.js. Nothing of it stays behind: everything borrowed is given back in free(). */
import * as T from './three.module.min.js';
import { FILM, STONE, tell } from './staydown.js';
import { ease } from './film.js';
import { reach } from './moves.js';
import { makeCoffin, makeSun, makeClods, LID, TOP } from './coffin.js';
const tall = () => innerWidth < innerHeight, PI = Math.PI, mix = (a, b, t) => a + (b - a) * t, cl = t => Math.max(0, Math.min(1, t)), rnd = (a, b) => a + Math.random() * (b - a), hop = t => Math.sin(PI * cl(t)), v0 = new T.Vector3(), v1 = new T.Vector3(), v2 = new T.Vector3(), q0 = new T.Quaternion();
const path = (...p) => { const c = new T.CatmullRomCurve3(p.map(q => new T.Vector3(...q)), false, 'centripetal'); return k => c.getPoint(cl(k), v2).toArray(); };

export function makePrologue({ film, scene, signs, pell, P, R, world, sfx, hero, land, mobs, say, pop, folk, hpMul, maxLife, prime }) {
  const M = world.maps, fx = world.fx, W = M.weather, calm = !!(fx && fx.calm), X = { on: true, is: 'film' }, words = l => l.map(([t, s]) => [t, tell(s, hero)]), K = film.K, body = film.hero, up = (x, z) => (M.relief ? M.relief.at(x, z) : 0);
  const box = makeCoffin(FILM.lid[hero], calm), sun = makeSun(scene), small = makeSun(scene, true), t = signs.tomb, clods = makeClods(scene, 220, (x, z) => 0.03);
  const at = (x, y, z) => [t.x + x * t.b + z * t.a, y, t.z - x * t.a + z * t.b], S = (n, x = P.x, z = P.z) => sfx(n, 0, { x, z }), ps = []; let old = pell && { p: pell.position.clone(), r: pell.rotation.clone(), v: pell.visible };
  /* once, when a shot has run so long */
  const cues = list => { let i = 0; return s => { while (i < list.length && s >= list[i][0]) list[i++][1](); }; };
  const stand = (x, z, face, alone) => { P.x = x; P.z = z; P.vx = P.vz = 0; if (face !== undefined) P.face = face; film.alone = !!alone; };
  const bare = v => { if (!v && ps.length) return; for (const o of [K.sword, K.axR, K.axL, K.bow, K.lantern]) if (!v) { ps.push([o, o.visible]); o.visible = false; } if (v) { for (const [o, w] of ps.splice(0).reverse()) o.visible = w; } };
  const loose = () => { for (const m of film.loose()) m.visible = false; if (ps.length) for (const [o] of ps) o.visible = false; };
  let face = null; const eyes = (shut, pain = 0) => { if (!face) K.rig.traverse(o => { if (o.userData.look) face = o.userData.look; }); if (face) { face.uShut.value = shut; face.uPain.value = pain; } };
  /* ----- the hero's body in the film's own hands. An arm is given a place in the world for its fist, and which way the elbow points ----- */
  const plain = () => { K.rig.position.set(0, 0, 0); for (const o of [K.rig, K.body, K.chest, K.head, K.L.a, K.L.e, K.R.a, K.R.e, K.l.a, K.l.e, K.l.f, K.r.a, K.r.e, K.r.f]) o.quaternion.identity(); };
  const fist = (A, to, pole) => { K.chest.updateWorldMatrix(true, false); K.chest.worldToLocal(v0.set(...to)).sub(A.a.position); q0.setFromRotationMatrix(K.chest.matrixWorld).invert(); v1.set(...pole).applyQuaternion(q0); reach(A.a, A.e, A.hand.position, v0, v1, -1); };
  const bend = (o, x, y = 0, z = 0) => o.quaternion.setFromEuler(new T.Euler(x, y, z, 'YXZ'));

  /* ================= in the coffin ================= */
  let land1 = -1, blow = 9, side = 0, hits = 0, idle = 0, breath = 0, struggle = 0; const HITS = 6;
  const inBox = () => { box.scene.add(body); bare(false); hero3(); }, outBox = () => { if (body.parent !== scene) scene.add(body); }, hero3 = () => { body.visible = true; };
  /* lying on the back: hands on the chest, or up at the lid */
  const lie = (dt, s) => { body.visible = box.sack.visible = true; loose(); plain(); breath += dt * (struggle > 0 ? 4.4 : 2); const b = calm ? 0 : Math.sin(breath); body.position.set(0, 0.17, 0); body.quaternion.setFromEuler(new T.Euler(-PI / 2, 0, 0)); body.updateMatrixWorld(true); bend(K.chest, -0.02 - 0.025 * b); bend(K.l.a, -0.06, 0, 0.05); bend(K.r.a, -0.02, 0, -0.05); bend(K.l.e, 0.1); blow += dt;
    const u = cl(blow / 0.13), d = blow < 0.13 ? ease(u) : 1 - ease((blow - 0.17) / 0.5), hy = mix(0.42, LID - 0.045, d); const wob = calm ? 0 : 0.01 * Math.sin(s * 5.3);
    for (const [A, k] of [[K.R, -1], [K.L, 1]]) { const on = (side > 0) === (k > 0) || hits >= HITS - 1, x = k * mix(0.17, 0.12, struggle) + wob, y = mix(0.37, on ? hy : 0.45, struggle), z = mix(-1.08, on ? -1.3 : -1.24, struggle); fist(A, [x, y, z], [k * 0.7, -0.6, 0.55]); }
    bend(K.head, mix(0, -0.12, struggle) + (blow < 0.4 ? 0.1 * hop(blow / 0.4) : 0), 0.05 * Math.sin(s * 0.9)); body.updateMatrixWorld(true); };
  const strike = () => { if (hits >= HITS) return true; hits++; side = side > 0 ? -1 : 1; blow = 0; idle = 0; land1 = 0.12; return true; };
  const pound = dt => { if (land1 >= 0 && (land1 -= dt) < 0) { box.hit(side * 0.12, -1.3, hits); film.jolt(0.42 + hits * 0.07); S(hits > 3 ? 'splinter' : 'chop'); if (hits > 3) S('branch'); if (hits >= 3) film.cue(''); } };
  const inside = o => ({ set: box.scene, hand: 0.7, ...o, start: () => { if (o.lit !== undefined) { box.lit = o.lit; } if (o.start) o.start(); }, body: (s, dt) => { lie(dt, s); eyes(o.shut ? o.shut(s) : 0, o.pain ? o.pain(s) : 0); if (o.pose) o.pose(s, dt); }, move: (s, dt) => { box.step(dt, s + 20); pound(dt); if (o.does) o.does(s, dt); } });
  const glow = (x, y, z, i) => { box.eye.position.set(x, y, z); box.eye.intensity = i * 9; };

  /* ================= on the moor ================= */
  const az = -66, dirX = Math.sin(az * PI / 180), dirZ = -Math.cos(az * PI / 180);
  const placeSun = (o, el, size, dist, cam) => { const e = el * PI / 180, c = cam || film.eye(); o.mesh.position.set(c.x + dirX * Math.cos(e) * dist, c.y + Math.sin(e) * dist, c.z + dirZ * Math.cos(e) * dist); o.mesh.lookAt(c.x, c.y, c.z); o.mesh.scale.setScalar(size * dist); };
  /* flying: the hero is where the eye is, so that the land there is dressed for being looked at */
  const fly = p => k => { const q = p(k); return [q[0], q[1] + up(q[0], q[2]), q[2]]; }, follow = p => s => { const q = p(s); stand(q[0], q[2], undefined, true); };
  const NX = 67, NZ = 57, way = path([NX + 34, 3.2, NZ + 17], [NX + 22, 4.2, NZ + 11], [NX + 8, 5.4, NZ + 6], [NX - 4, 8.5, NZ + 1], [NX - 12, 10.5, NZ - 3]), end = way(1);
  const light = (k, el, noon = 0) => M.day({ k, el, az, noon, disc: 0 });
  let dusk = 6; const A = 11.5, B = 12.5; let fell = 0;
  const sky = [
    { len: A, words: words(FILM.sun), dip: [1.6, 0], fov: 46, alone: true, hand: 0.8, eye: fly(way), at: k => { const p = way(k); return [p[0] + dirX * 30, p[1] + mix(-1.2, 2.2, ease(k)) + up(p[0], p[2]), p[2] + dirZ * 30]; },
      start: () => { film.dim = 0; W.force = 0; pell.visible = false; light(0.85, 11); signs.open(true); sun.mesh.visible = true; sun.u.uFly.value = -1; sun.u.uCrack.value = 0; S('rooster'); }, move: s => { follow(way)(s / A); sun.el = mix(17, 10, s / A); light(mix(0.85, 0.62, s / A), sun.el); } },
    { len: B, words: words(FILM.crack), fov: 30, alone: true, hand: 1, roll: k => 0.05 * (k - 0.4), eye: k => [end[0] + dirX * 2.5 * k, end[1] + mix(0, 1.5, k) + up(end[0], end[2]), end[2] + dirZ * 2.5 * k], at: k => { const z = ease(k * 1.8), e = mix(6.5, 10, ease((k - 0.55) * 3)) * PI / 180; return [end[0] + dirX * 40, end[1] + up(end[0], end[2]) + Math.tan(e) * 40 - 1.5 * (1 - z), end[2] + dirZ * 40]; },
      start: () => { fell = 0; }, move: (s, dt) => { stand(end[0], end[2], undefined, true); const br = 6.4;
        if (s < br) { const c = ease((s - 2.8) / (br - 2.8)), q = calm ? 0 : c * 0.12; sun.u.uCrack.value = c; sun.u.uHot.value = c * 0.8 + 0.3 * hop((s - br + 0.5) * 2); sun.el = mix(10, 8.2, ease(s / 2.4)) + q * Math.sin(s * 47); light(mix(0.62, 0.42, ease(s / 5)), sun.el); if (s > 2.8 && s - dt <= 2.8) S('icecrack'); if (s > 4.3 && s - dt <= 4.3) { S('icecrack'); film.jolt(0.3); } if (s > 5.5 && s - dt <= 5.5) { S('rumble'); film.jolt(0.45); } }
        else { if (!fell) { fell = 1; S('splinter'); S('slam'); S('thunder'); film.jolt(0.9); } sun.u.uFly.value = s - br; const k = Math.exp(-(s - br) * 0.95); if (k > 0.03) light(0.5 * k, 8); else { M.day(null); } if (s > br + 1.6 && s - dt <= br + 1.6) S('crow'); } } }];
  const down = path([14, 9, 26], [8, 4.6, 14], [3.4, 2.1, 6.2], [0.6, 1.35, 2.7], [0.1, 0.95, 1.7]), D = 9;
  const dusk2 = [{ len: D, words: words(FILM.dark), dip: [0.9, 0.7], fov: 44, alone: true, hand: 0.7, eye: k => { const q = at(...down(ease(k) * 0.7)); return [q[0], q[1] + up(q[0], q[2]), q[2]]; }, at: k => { const q = at(0, mix(1.2, 0.3, ease(k * 1.1)), mix(-1.1, -0.9, ease(k))); return [q[0], q[1] + up(q[0], q[2]), q[2]]; },
      start: () => { M.day(null); sun.mesh.visible = false; signs.bury(STONE[hero]); film.dim = 0.9; S('owl'); }, move: s => { const q = at(...down(ease(s / D) * 0.7)); stand(q[0], q[2], undefined, true); }, end: () => { film.alone = false; } }];
  const E = 12.5;
  const under = [
    inside({ len: E, words: words(FILM.under), dip: [0.6, 0], fov: 40, hand: 0.4, shut: () => 1, eye: k => [mix(3.0, 1.55, ease(k * 1.15 - 0.15)), mix(TOP + 0.55, 0.62, ease(k * 1.5)), mix(-3.3, mix(-1.0, -1.5, ease(k * 2 - 1)), ease(k * 1.5))], at: k => [0.2, mix(TOP - 0.35, 0.33, ease(k * 1.55)), mix(-2.7, mix(-0.95, -1.5, ease(k * 2 - 1)), ease(k * 1.5))],
      does: s => { const k = s / E; glow(mix(3.0, 1.5, k) - 0.1, mix(TOP + 0.4, 0.75, ease(k * 1.5)), mix(-3.2, -1.1, ease(k * 1.5)), mix(3.4, 1.5, k)); }, pose: () => {} }),
    inside({ len: 6.8, words: words(FILM.wake), fov: 30, hand: 0.5, shut: s => (s < 2.6 ? 1 : s < 2.75 ? 1 - (s - 2.6) / 0.15 : s > 3.3 && s < 3.45 ? 1 : 0), pain: s => (s > 2.6 ? 0.25 : 0), eye: k => [mix(0.4, 0.26, ease(k)), mix(0.57, 0.585, k), mix(-1.44, -1.56, k)], at: k => [0, 0.27, mix(-1.72, -1.76, k)], roll: k => mix(0.1, -0.06, k),
      does: cues([[2.6, () => { box.lit = 1; S('kindle'); struggle = 0; film.jolt(0.35); S('heart'); }], [3.9, () => S('heart')], [5.2, () => S('heart')]]), pose: s => { if (s < 2.6) glow(0.7, 0.7, -1.3, 0.4); else glow(0.6, 0.7, -1.3, 0.12); } }),
    inside({ len: 5.4, lit: 1, words: tell(FILM.lamp, hero), fov: 44, eye: k => [mix(1.9, 1.35, ease(k)), mix(0.62, 0.42, k), mix(-0.2, -1.15, ease(k))], at: k => [0, 0.27, mix(-0.75, -1.2, ease(k))], pose: s => { struggle = 0.35 * ease((s - 2) / 2); glow(1.5, 0.9, -0.4, 0.5); } }),
    inside({ len: 6.6, lit: 1, words: tell(FILM.scratch, hero), fov: 72, up: [0, 0, -1], hand: 1.6, eye: k => [mix(0.05, -0.02, k), mix(0.03, -0.04, k), mix(-1.55, -1.4, ease(k))], at: k => [mix(0.09, 0, k), LID, mix(-1.8, -1.46, ease(k * 1.3))], roll: k => mix(-0.16, 0.05, ease(k)), pose: () => { body.visible = box.sack.visible = false; glow(0.05, 0.3, -1.2, 0.35); } }),
    inside({ len: 60, lit: 1, words: words(FILM.hit), cue: FILM.cue, fov: 48, hand: 1.2, tap: strike, pain: () => 0.5 + 0.5 * hop(blow / 0.5),
      eye: () => { const c = [[1.5, 0.36, -0.75], [0.62, 0.36, -1.02], [0.02, 0.33, -0.9], [1.3, 0.5, -1.9], [-0.05, 0.36, -0.86], [1.0, 0.3, -0.9], [1.0, 0.3, -0.9]][hits], b = Math.min(0.12, idle * 0.03); return [c[0] * (1 - b), c[1], c[2]]; }, at: () => [[0, 0.36, -1.35], [0, 0.4, -1.42], [0, 0.45, -1.4], [0, 0.4, -1.25], [0, 0.46, -1.45], [0, 0.42, -1.38], [0, 0.42, -1.38]][hits],
      start: () => { hits = 0; idle = 0; blow = 9; }, does: (s, dt) => { struggle += (1 - struggle) * Math.min(1, dt * 5); idle += dt; if (hits < HITS ? idle > (hits ? 1.5 : 2.6) : false) strike(); if (hits >= HITS && blow > 0.16 && !box.gone) { box.gone = true; box.break(); film.jolt(1); S('splinter'); S('slam'); S('mud'); film.cue(''); } if (box.gone && blow > 0.5) film.next(); }, pose: () => glow(1.4, 0.5, -0.9, 0.35) }),
    inside({ len: 3.4, dip: [0, 0.9], fov: 56, hand: 1.5, words: words(FILM.soil), pain: () => 1, shut: () => 1, eye: k => [mix(1.25, 0.95, k), mix(0.44, 0.52, k), mix(-0.95, -1.15, k)], at: () => [0, 0.42, -1.3], roll: k => 0.12 * k, does: cues([[0.3, () => { S('mud'); film.jolt(0.8); }], [1.1, () => { box.lit = 0; S('douse'); film.jolt(0.6); }], [1.8, () => S('mud')]]), pose: s => glow(1.3, 0.8, -0.8, mix(0.5, 0.16, s / 3.4)), end: () => {} })];
  under[0].start = () => { inBox(); film.sunk = 0; box.lit = 0; struggle = 0; S('dig'); };

  /* ================= up ================= */
  const strikeAt = (x, z, k, late = 0.9) => { W.strike(x, z, k); setTimeout(() => { if (X.on) S('thunder'); }, late * 1000); };
  const pellAt = (lean = 0, back = 0) => { if (!pell) return; const a = t.turn - 0.12, s = Math.sin(a), c = Math.cos(a), [bx, , bz] = at(-back * 0.8, 0, back * 0.5); pell.position.set(bx - (1.0 * c + 0.45 * s), 0, bz - (-1.0 * s + 0.45 * c)); pell.rotation.set(-lean, a, 0); pell.visible = true; };
  const storm = () => { W.force = 1; film.dim = 0; signs.bury(STONE[hero]); pellAt(); };
  /* out of the ground. u: 0 a fist under the grass, 1 lying on the moor. The body stands upright in the earth, one arm over its head, comes up, and goes down forward over its hands */
  const climb = (u, s) => { plain(); loose(); body.visible = true; const w = calm ? 0 : Math.sin(s * 7) * 0.03, rise1 = ease(u / 0.42), out = ease((u - 0.4) / 0.36), fall = ease((u - 0.72) / 0.28), y = mix(mix(-1.64, -0.95, rise1), mix(-0.32, 0.12, fall), out), lean = mix(mix(0.06, 0.5, rise1), 1.42, out), z = mix(0.35, mix(0.2, 0.55, out), out), [x, , zz] = at(0, 0, z);
    body.position.set(x, y, zz); body.rotation.set(0, t.turn, 0, 'YXZ'); K.rig.quaternion.setFromEuler(new T.Euler(lean, 0, w)); body.updateMatrixWorld(true); bend(K.chest, mix(-0.1, -0.35, out), w * 2, w); bend(K.head, mix(-0.2, -0.75, rise1) + 0.5 * fall, w * 3); bend(K.l.a, mix(0, -0.5, out * (1 - fall)), 0, 0.06); bend(K.l.e, mix(0.1, 1.0, out * (1 - fall))); bend(K.r.a, 0.1); bend(K.r.e, 0.2); bend(K.l.f, 0.7 * fall); bend(K.r.f, 0.7 * fall); body.updateMatrixWorld(true);
    const claw = (n, e) => { const p = (s * 1.5 + e * 0.5) % 1; return { f: p, y: n * hop(p) * 0.18 }; }, r = claw(1, 0), l = claw(1, 1), reachZ = z + mix(mix(0.25, 0.55, rise1), 1.98, out);
    fist(K.R, u < 0.16 ? at(-0.13, mix(0.05, 0.5, ease(u / 0.03)) + w * 2, 0.42 + w) : at(-0.24, mix(0.34, 0.07, cl((u - 0.16) / 0.08)) + r.y * (1 - fall), reachZ + 0.14 * r.f), [...at(-1, 0.3, 0)].map((v, i) => v - at(0, 0, 0)[i]));
    fist(K.L, u < 0.24 ? at(0.17, mix(-0.5, 0.36, ease((u - 0.12) / 0.07)) - w, 0.5) : at(0.25, 0.07 + l.y * (1 - fall), reachZ + 0.05 + 0.14 * l.f), [...at(1, 0.3, 0)].map((v, i) => v - at(0, 0, 0)[i])); body.updateMatrixWorld(true); eyes(u < 0.5 ? 0.7 : 0, 0.8 * (1 - fall)); };
  const spot = at(0, 0, 0.35); let crumb = 0; const dirt = (n, v, u, r) => clods.burst(...at(0, 0.12, 0.42), n, v, u, r, 0.3);
  const upTo = (a, b, len) => s => climb(mix(a, b, s / len), s);
  const rise = [
    { len: 6.2, words: words(FILM.supper), dip: [1, 0], fov: 38, hand: 0.6, eye: k => at(mix(4.6, 2.3, ease(k)), mix(0.75, 0.6, k), mix(4.4, 2.9, ease(k))), at: k => at(mix(-0.5, -0.35, k), mix(0.95, 0.62, ease(k)), -0.2), start: () => { outBox(); storm(); stand(spot[0], spot[2], t.turn); film.sunk = -2.6; P.down = 0; film.alone = false; }, body: () => { body.visible = false; loose(); },
      move: cues([[0.7, () => strikeAt(-0.3, -1, 0.7)], [3.4, () => { S('slam'); film.jolt(0.25); dirt(7, 0.5, 1.4, 0.03); }], [4.4, () => { S('slam'); film.jolt(0.35); dirt(10, 0.6, 2, 0.035); }], [5.3, () => { S('slam'); film.jolt(0.5); dirt(16, 0.8, 2.6, 0.04); }]]) },
    { len: 4.6, fov: 34, hand: 1, eye: k => at(mix(0.95, 0.7, ease(k)), mix(0.3, 0.42, k), mix(1.95, 1.6, ease(k * 1.4))), at: k => at(-0.05, mix(0.1, 0.3, ease(k * 3)), 0.38), roll: k => mix(-0.08, 0.05, k), body: s => { if (s < 0.9) { body.visible = false; loose(); } else climb(mix(0, 0.15, cl((s - 0.9) / 3.7)), s); },
      move: cues([[0.9, () => { S('splinter'); S('mud'); S('slam'); film.jolt(0.8); dirt(80, 1.4, 4.2, 0.02); puff(3); }], [1.0, () => strikeAt(0.2, -1, 1, 0.25)], [2.2, () => { S('scurry'); dirt(10, 0.7, 1.4, 0.03); }], [3.2, () => { S('mud'); dirt(12, 0.7, 1.6, 0.035); }]]) },
    { len: 2.8, words: tell(FILM.chew, hero), fov: 30, start: () => { film.dim = 1.1; }, end: () => { film.dim = 0; }, eye: k => at(mix(0.35, 0.1, k), 1.42, mix(1.7, 1.25, ease(k))), at: () => at(-1.0, 1.33, -0.45), body: s => climb(0.15, s), move: s => pellAt(0.12 * ease((s - 0.9) * 5), 0.18 * ease((s - 0.9) * 4)) },
    { len: 9.4, words: words(FILM.up), fov: 40, hand: 1.1, eye: k => { const a = mix(0.75, -0.85, ease(k)), d = mix(2.2, 2.6, k); return at(Math.sin(a) * d, mix(0.36, 0.85, ease(k)), mix(0.8, 1.7, ease(k * 1.3)) + Math.cos(a) * d); }, at: k => at(0, mix(0.42, 0.28, ease(k * 1.3 - 0.3)), mix(0.5, 1.75, ease(k * 1.3))), body: s => climb(mix(0.17, 1, s / 9), s),
      move: (s, dt) => { ticks(s); if (s < 7.4 && (crumb += dt) > 0.3) { crumb = 0; dirt(9, 1.1, 2.2, 0.035); if (Math.random() < 0.45) S('mud'); film.jolt(0.2); } } },
    { len: 5, dip: [0, 0.35], fov: 36, hand: 0.6, words: words(FILM.rain), eye: k => { const a = mix(-0.9, 0.25, ease(k)); return at(Math.sin(a) * mix(2.6, 1.7, k), mix(0.35, 1.05, ease(k)), 1.35 + Math.cos(a) * mix(2.6, 1.7, k)); }, at: k => at(0, mix(0.45, 1.5, ease(k * 1.4)), 1.35), body: s => { K.head.quaternion.multiply(q0.setFromEuler(new T.Euler(-0.55 * ease((s - 2) / 1.5), 0, 0))); loose(); }, start: () => { film.sunk = 0; film.dim = 0.45; const q = at(0, 0, 1.35); stand(q[0], q[2], t.turn); P.down = 0.62; }, move: s => { P.down = Math.max(0.0001, 0.62 * (1 - ease((s - 0.4) / 3))); W.force = 1; }, end: () => { P.down = 0; } }];
  const ticks = cues([[1.2, () => strikeAt(1, 0.3, 0.6)], [5.6, () => strikeAt(-1, -0.6, 0.9, 0.5)], [6.7, () => { S('slump'); film.jolt(0.35); }]]), puff = n => { for (let i = 0; i < n; i++) world.puff && world.puff(spot[0], spot[2], 0, 0, 5); };

  /* ================= the stone, the name, the gravedigger ================= */
  const reads = () => { bare(true); film.sunk = 0; P.down = 0; const q = at(0.35, 0, 2.3); stand(q[0], q[2], t.turn + PI + 0.12); signs.open(true); };
  const talk = (lines, eye, look, o = {}) => ({ words: tell(lines, hero), fov: 32, hand: 0.5, eye, at: look, ...o });
  const stone = [
    { len: 8.4, words: words(FILM.stone), dip: [0.35, 0], fov: 32, hand: 0.45, eye: k => at(mix(0.34, 0.0, ease(k)), mix(0.24, 0.98, ease(k * 1.25 - 0.1)), mix(0.1, 0.5, ease(k))), at: k => at(mix(0.12, 0, k), mix(0.12, 0.86, ease(k * 1.25 - 0.1)), -1.05), start: () => { reads(); film.dim = 0.35; }, move: cues([[4.6, () => strikeAt(0.3, 1, 1, 0.4)], [4.65, () => film.jolt(0.25)]]) },
    { len: 5.2, words: tell(FILM.hand, hero), fov: 30, eye: k => { const a = mix(0.45, -0.1, ease(k)); return at(0.35 + Math.sin(a) * mix(1.5, 1.15, k), 1.5, 2.3 - Math.cos(a) * mix(1.5, 1.15, k)); }, at: () => at(0.35, 1.52, 2.3), start: () => { reads(); film.dim = 0.55; } },
    { len: 7.4, title: true, dip: [0, 0.8], fov: 50, hand: 0.4, eye: k => { const e = ease(k); const q = at(mix(1.6, 5, e), mix(1.7, 8.5, e), mix(4.8, 16, e)); return [q[0], q[1] + Math.max(0, up(q[0], q[2])), q[2]]; }, at: k => at(mix(0.3, -0.5, k), mix(1.2, 7, ease(k)), mix(1.4, -10, k)), start: () => { reads(); film.dim = 0.7; S('knell'); }, move: cues([[2.4, () => strikeAt(-0.4, -1, 0.9, 0.8)]]) }];
  const pellTalk = [
    talk(FILM.pell[0], k => at(mix(0.1, -0.15, ease(k)), 1.48, mix(1.5, 1.05, ease(k))), () => at(-1.0, 1.34, -0.45), { dip: [0.5, 0], start: () => { reads(); storm(); signs.open(true); film.dim = 0.6; } }),
    talk(FILM.pell[1], k => at(mix(-2.2, -1.8, ease(k)), 1.72, mix(-1.5, -1.3, k)), k => at(mix(0.1, 0.4, k), 1.2, 2.2)),
    talk(FILM.pell[2], k => at(mix(1.5, 1.0, ease(k)), mix(0.9, 1.2, k), mix(0.9, 0.8, k)), () => at(-0.9, 1.25, -0.45)),
    talk(FILM.pell[3], k => at(mix(1.0, 0.62, ease(k)), 1.66, mix(0.7, 0.85, k)), () => at(0.36, 1.6, 2.3), { fov: 30 })];
  /* ================= the others get up ================= */
  const DEAD = [[2.9, 5.6], [-2.6, 7.4], [5.4, 9.2]], foes = [], open = (x, z) => { const q = at(x, 0, z); return M.freeNear ? M.freeNear(q[0], q[2]) : [q[0], q[2]]; };
  const raise = i => { const [x, z] = open(...DEAD[i]), m = world.spare('mud', true); if (!m) return; m.nap = null; m.spawn(x, z, Math.atan2(P.x - x, P.z - z), 0.4 + i * 0.5); m.hp = m.top = Math.round(m.spec.hp * hpMul() * 0.8); foes[i] = m; S('mud', x, z); S('growl', x, z); clods.burst(x, 0.1, z, 34, 1.4, 4, 0.05, 0.4); world.puff && world.puff(x, z, 0, 0, 6); film.jolt(0.35); };
  /* where they stand when the talking is over: near enough to be a worry */
  const POST = [[1.4, 6.6], [-1.9, 8.0], [3.4, 8.8]], put = (i, x, z) => { const m = foes[i]; if (!m) return; [m.x, m.z] = open(x, z); m.px = m.x; m.pz = m.z; }, act = (i, dt, to, rest) => { const m = foes[i]; if (!m || !m.on) return; const q = to || at(...[0.35, 0, 2.3]); const x = m.x, z = m.z; land.packs.act(m, dt, q[0], q[2], rest); if (rest && m.state !== 'rise') { m.x = x; m.z = z; m.face += Math.atan2(Math.sin(Math.atan2(q[0] - x, q[2] - z) - m.face), Math.cos(Math.atan2(q[0] - x, q[2] - z) - m.face)) * Math.min(1, dt * 3); } };
  const all3 = () => { for (let i = 0; i < 3; i++) { if (!foes[i]) raise(i); for (let n = 0; n < 12 && foes[i] && foes[i].state === 'rise'; n++) act(i, 0.2, null, true); } }, turnHero = (to, r) => { P.face += Math.atan2(Math.sin(to - P.face), Math.cos(to - P.face)) * r; };
  const dead = [
    { len: 3.9, words: words(FILM.others), dip: [0.3, 0], fov: 40, hand: 1.1, eye: k => at(mix(0.9, 1.5, ease(k)), mix(0.28, 0.45, k), mix(3.4, 3.9, k)), at: k => at(2.9, mix(0.25, 1.05, ease((k - 0.25) * 2.2)), 5.6), roll: k => mix(0.08, -0.03, k), start: () => { reads(); storm(); signs.open(true); film.dim = 0.9; P.face = t.turn + 0.45; }, move: (s, dt) => { rise0(s); act(0, dt, null, true); } },
    { len: 4.4, fov: 44, hand: 1, eye: k => { const e = ease(k); return at(mix(-0.35, -1.0, e), mix(1.85, 1.6, k), mix(0.1, 0.5, e)); }, at: k => at(mix(1.0, 0.8, k), mix(1.05, 1.0, k), 5.2), start: () => { reads(); P.face = t.turn + 0.3; if (!foes[0]) raise(0); }, move: (s, dt) => { rise1(s); for (let i = 0; i < 3; i++) act(i, dt, null, true); } },
    { len: 7.4, words: words(FILM.round), fov: 38, hand: 0.9, eye: k => (tall() ? at(mix(-0.5, -0.75, ease(k)), 1.72, mix(0.75, 0.95, ease(k))) : at(mix(-1.75, -1.35, ease(k)), mix(1.25, 1.5, k), mix(4.5, 3.9, ease(k)))), at: k => (tall() ? at(mix(0.75, 1.15, ease((k - 0.5) * 2.2)), 1.15, mix(3.9, 3.0, ease((k - 0.5) * 2.2))) : at(mix(0.75, 0.7, k), 1.2, mix(3.3, 1.9, ease((k - 0.5) * 2.2)))), start: () => { all3(); reads(); P.face = t.turn; put(0, 1.0, 5.9); },
      move: (s, dt) => { const m = foes[0]; if (!m) return; if (s < 3.7) { const go = at(0.6, 0, 3.9), d = Math.hypot(go[0] - m.x, go[2] - m.z); act(0, dt * 0.8, d > 0.35 ? [m.x + (go[0] - m.x) / d * 6, 0, m.z + (go[2] - m.z) / d * 6] : null, d <= 0.35); if (d > 0.35 && d < 1.4) { m.x += (go[0] - m.x) / d * dt; m.z += (go[2] - m.z) / d * dt; } turnHero(Math.atan2(m.x - P.x, m.z - P.z), Math.min(1, dt * 5)); } else { const to = s < 5.2 ? at(1.9, 0, 2.4) : at(1.5, 0, -0.6), d = Math.hypot(to[0] - m.x, to[2] - m.z) || 1; act(0, dt * 0.7, [m.x + (to[0] - m.x) / d * 6, 0, m.z + (to[2] - m.z) / d * 6]); turnHero(Math.atan2(m.x - P.x, m.z - P.z), Math.min(1, dt * 2.4)); } } },
    talk(FILM.help, k => at(mix(-0.3, -0.45, k), 1.45, mix(1.2, 0.9, ease(k))), () => at(-1.05, 1.36, -0.5), { start: () => { all3(); POST.forEach((q, i) => put(i, ...q)); film.dim = 1; }, move: (s, dt) => { pellAt(0.06 + (calm ? 0 : 0.012 * Math.sin(s * 23)), 0.25); for (let i = 0; i < 3; i++) act(i, dt, [pell.position.x, 0, pell.position.z], true); } })];
  const rise0 = cues([[0.7, () => raise(0)]]), rise1 = cues([[0.5, () => raise(1)], [1.7, () => raise(2)]]);
  /* ================= sent on ================= */
  const sent = [
    talk(FILM.sent[0], k => { const a = mix(0.5, 0.1, ease(k)); return at(-1 + Math.sin(a) * 1.8, 1.5, -0.45 + Math.cos(a) * 1.8); }, () => at(-0.9, 1.45, -0.45), { dip: [0.4, 0], start: () => { reads(); pellAt(); film.dim = 1.8; W.force = 0.5; } }),
    { words: tell(FILM.sent[1], hero), len: 7.5, dip: [0, 1.1], fov: 46, hand: 0.5, eye: k => { const e = ease(k), q = at(mix(-0.6, 1.5, e), mix(1.9, 8, e), mix(-1.6, -7, e)); return [q[0], q[1] + Math.max(0, up(q[0], q[2])), q[2]]; }, at: k => { const e = ease(k * 1.3); return at(mix(0.3, 0, e), mix(1.4, 1.5, e), mix(2.4, 14, e)); }, start: () => { film.dim = 1; }, move: (s, dt) => { const [dx, , dz] = at(0, 0, 1).map((v, i) => v - at(0, 0, 0)[i]); P.face = t.turn; if (s > 1.2) { P.vx = dx * 1.7; P.vz = dz * 1.7; P.push = 0.6; P.x += P.vx * dt; P.z += P.vz * dt; } }, end: () => { P.vx = P.vz = P.push = 0; } }];

  /* ----- the fight. Nobody stays down in it for long ----- */
  let over = 0, told = 0, clock = 0; const HINT = FILM.hints;
  X.begin = then => { X.is = 'fight'; X.then = then; film.sunk = 0; film.dim = 1; P.down = 0; reads(); P.face = t.turn; W.force = 1; R.phase = 'fight'; R.floor = 1; P.hp = maxLife(); all3(); foes.forEach((m, i) => { if (!m) return; put(i, ...POST[i]); m.nap = null; m.cd = 0.8 + i * 0.7; }); { const a = at(0.35, 0, 3.3), b = at(0.4, 0, 8); world.put(a[0], a[2], b[0], b[2]); let d = 1e9; M.rooms.forEach((q, i) => { const e = Math.hypot(q.x - t.x, q.z - t.z); if (e < d) { d = e; R.place = i; } }); } say(tell(HINT[0], hero)); };
  X.tick = dt => { if (X.is !== 'fight') return; clock += dt; if (R.phase !== 'fight') R.phase = 'fight'; if (told < HINT.length - 1 && clock > 6 * (told + 1)) say(tell(HINT[++told], hero));
    const [cx, , cz] = at(0, 0, 3), d = Math.hypot(P.x - cx, P.z - cz); if (d > 15) { P.x += (cx - P.x) / d * (d - 15); P.z += (cz - P.z) / d * (d - 15); if (!X.far) { X.far = true; say(tell(FILM.far, hero)); } }
    if (!foes.some(m => m && m.on && m.alive)) { if ((over += dt) > 1.5) { X.is = 'film'; X.then(); } } };
  X.mercy = () => { if (X.is !== 'fight') return false; P.hp = Math.max(1, Math.round(maxLife() * 0.6)); P.safe = 2.6; P.ouch = 0.4; if (fx) fx.ring(P.x, P.z, 2.4, 0xffc070, 0.5); S('slump'); pop(P.x, 2.4, P.z, FILM.again, '#ffd27a', true); for (const m of foes) if (m && m.alive) m.cd = Math.max(m.cd || 0, 1.8); return true; };

  /* ================= the fire at Moorgate ================= */
  X.camp = then => { const c = M.camp, f = id => folk().find(q => q.f.id === id), o = f('odda'), b = f('smith'), sd = M.campSide < 0 ? -1 : 1, seat = [c[0] + sd * 1.7, c[1] - sd * 0.7], look = Math.atan2(c[0] - seat[0], c[1] - seat[1]);
    const near = (q, a, d, y, h) => k => { const e = ease(k), an = q.base + mix(a[0], a[1], e), r = mix(d[0], d[1], e); return [q.x + Math.sin(an) * r, mix(y[0], y[1], e) + up(q.x, q.z), q.z + Math.cos(an) * r]; }, headOf = (q, h) => () => [q.x, h + up(q.x, q.z), q.z], fire = (y = 0) => [c[0], y + up(c[0], c[1]), c[1]]; let born = -1;
    const orb = (a0, a1, d0, d1, y0, y1) => k => { const e = ease(k), a = mix(a0, a1, e), d = mix(d0, d1, e); return [c[0] + Math.sin(a) * d, mix(y0, y1, e) + up(c[0], c[1]), c[1] + Math.cos(a) * d]; };
    const show = { len: 9.6, words: words(FILM.pieces), fov: 40, hand: 0.6, eye: orb(look + 2.2, look + 1.2, 3.4, 2.5, 1.2, 1.55), at: k => fire(mix(0.9, 1.7, ease(k * 1.4))), start: () => { born = 0; small.mesh.visible = true; small.u.uFly.value = -1; small.u.uCrack.value = 0; }, move: (s, dt) => { const br = 5.2, e = film.eye(); small.mesh.position.set(...fire(1.55 + 0.04 * Math.sin(s * 1.6))); small.mesh.lookAt(e.x, e.y, e.z); small.mesh.scale.setScalar(1.5); small.u.uK.value = ease(s / 1.4); small.u.uCrack.value = ease((s - 2.6) / 2.4); small.u.uHot.value = 0.4 * ease((s - 2.6) / 2.4); if (s > br) { if (small.u.uFly.value < 0) { S('icecrack'); S('kindle'); film.jolt(0.3); fx && fx.kick(c[0], 1.4, c[1], 0xffb060, 20); } small.u.uFly.value = (s - br) * 0.9; } }, end: () => { small.mesh.visible = false; } };
    const sit = () => { stand(seat[0], seat[1], look); P.emote = 'sit'; }, keep = (s, dt) => { P.et += dt; };
    const list = [
      { len: 7.4, words: words(FILM.camp), dip: [1, 0], fov: 44, eye: orb(look + 3.6, look + 2.7, 13, 4.4, 7.5, 1.5), at: k => fire(mix(1.6, 0.9, ease(k))), start: () => { P.et = 0; sit(); }, move: keep },
      { len: 6.6, words: tell(FILM.odda[0], hero), fov: 30, eye: near(o, [0.7, 0.25], [2.1, 1.5], [1.35, 1.42]), at: headOf(o, 1.42), move: keep }, { ...show, move: (s, dt) => { keep(s, dt); show.move(s, dt); } },
      { len: 6.4, words: tell(FILM.odda[1], hero), fov: 26, eye: near(o, [-0.35, 0.0], [1.6, 1.25], [1.3, 1.4]), at: headOf(o, 1.5), move: keep },
      { len: 6.2, words: tell(FILM.brannoch, hero), fov: 32, eye: near(b, [-0.1, 0.25], [2.4, 1.8], [1.5, 1.65]), at: headOf(b, 1.62), move: keep },
      { len: 9.4, words: words(FILM.vow), dip: [0, 0.6], fov: 34, eye: k => { const e = ease(k), a = look + mix(0.7, -0.35, e), d = mix(1.9, 1.35, e); return [seat[0] + Math.sin(a) * d, mix(0.95, 0.85, e) + up(...seat), seat[1] + Math.cos(a) * d]; }, at: () => [seat[0], 0.86 + up(...seat), seat[1]], move: keep, end: () => {} }];
    W.force = null; film.play(list, () => { P.emote = null; P.et = 0; X.free(); then(); }); };

  /* ----- everything borrowed goes back ----- */
  X.free = () => { if (!X.on) return; X.on = false; M.day(null); W.force = null; outBox(); bare(true); body.visible = true; film.alone = false; film.sunk = 0; film.dim = 1; P.down = 0; sun.free(); small.free(); clods.free(); box.free(); signs.open(true); if (old && pell) { pell.position.copy(old.p); pell.rotation.copy(old.r); pell.visible = old.v; } };
  X.step = dt => clods.step(dt);
  const all = [...sky, ...dusk2, ...under, ...rise, ...stone, ...pellTalk, ...dead];
  X.first = then => { if (prime) { prime(box.scene, box.scene); prime(body, box.scene); }   /* readied while the sun sets */ film.always = (dt) => { clods.step(dt); const e = film.eye(); if (sun.mesh.visible) placeSun(sun, sun.el, 0.95, 60, e); }; return film.play(all, then); };
  X.second = then => film.play(sent, then);
  X.shots = all.length; X.foes = foes; X.box = box; X.marks = { sky: 0, dark: 2, under: 3, rise: 3 + under.length, stone: 3 + under.length + rise.length, dead: all.length - 4 };
  return X;
}
