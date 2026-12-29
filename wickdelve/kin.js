/* The other one: the brother or sister of the hero being played, as somebody who can be met. A second fighter on the same bones as the hero (heroes.js, moves.js, arms.js), who bars the road twice and walks it once at the hero's side.
   kinBody is the body. It stands in the list of monsters under the kind "kin", so that every weapon, gem and element works on it, but the herd (herd.js) does not look after it. It can be brought to its knees and never killed.
   makeKin says when the two meet: at the Stokers' Fire, under the ice, all through the sixth land, at the doors of Mournwall and in the Burnt Hamlet. What is said is in staydown.js; what has happened is kept there too, as pages read.
   Nobody in this family can finish it: the blow that would fell the hero in one of these fights is never dealt. */
import * as T from './three.module.min.js';
import { Mob } from './monsters2.js';
import { turnTo } from './monster.js';
import { makeHero, Ribbon } from './hero.js';
import { makeHeroes } from './heroes.js';
import { makeMoves } from './moves.js';
import { wind } from './gearkit.js';
import { ease, reading } from './film.js';
import { NAME, MEET, BEATS, tell, linesOf, read } from './staydown.js';
import { makeShore } from './shore.js';
import { halo } from './propkit.js';
const PI = Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, rnd = (a, b) => a + Math.random() * (b - a);
const SPEC = { r: 0.42, hp: 330, walk: 3.5 }, CUTS = { sword: [0.5, 0.48, 0.74], axes: [0.42, 0.42, 0.72] }, HUE = 0xffc070;
/* what they wear: their own clothes, their rare set, their great one, always bare-headed, so that the face is known. n is the look of the set (items.js: SETS begin at 3) */
const suit = (n, r) => (n ? { cap: -1, coat: r, grips: r, boots: r, look: { cap: 0, coat: n, grips: n, boots: n }, arm: null } : { cap: -1, coat: -1, grips: -1, boots: -1, look: { cap: 0, coat: 0, grips: 0, boots: 0 }, arm: null });

export const kinBody = armed => class Kin extends Mob {
  constructor(scene, calm) {
    super(scene, calm, SPEC, 2.2); this.boss = true; this.push = 0.45; this.plain = true; this.name = ''; this.tier = 0; this.here = false; this.mode = 'off'; this.who = -1; this.goal = null; this.y = 0; this.lamp = true; this.odd = null; this.bare = false; this.suns = null;
    const K = this.K = makeHero(), root = this.root; root.add(K.rig); this.H = makeHeroes(K, root, scene); armed(K, true); K.bow.visible = false; this.bar.visible = false;
    const Q = this.Q = { weapon: 'sword', rod: false, x: 0, z: 0, vx: 0, vz: 0, ax: 0, az: 0, face: 0, t: Math.random() * 20, swing: 0, dur: 0.5, hit: 0, cut: 0, dash: 0, cool: 0, draw: 0, shot: 0, throw: 0, grab: 0, gt: 0, block: 0, ouch: 0, down: 0, emote: null, et: 0, still: 0, sip: 0, camp: false, away: false, hop: false, push: 0, rolls: 0, da: 0 };
    this.moves = makeMoves({ K, hero: root, heroes: this.H, P: Q, calm, legacy: dt => this.kneel(dt) }); this.rib = [0, 1].map(() => new Ribbon(scene, 0xe6dcc4, 12, 0.5)); this.zone = this.disc(0xff6a3a, 0xffa060); this.way = this.lane(0xff6a3a); this.wears = suit(0); this.q0 = new T.Quaternion(); this.q1 = new T.Quaternion(); this.a = new T.Vector3(); this.b = new T.Vector3(); this.e0 = new T.Euler(); this.sw = [0, 0, 0, 0];
  }
  get alive() { return this.on && this.state !== 'yield'; }
  /* who it is, what it carries and what it wears */
  dress(who, weapon, look = 0) {
    if (who !== this.who) { this.who = who; this.H.use(who, 0xffffff); this.K.arms.use(who); this.name = NAME[who]; }
    this.wears = suit(...[[0, 0], [who ? 6 : 5, 1], [who ? 7 : 6, 3]][look]); const Q = this.Q, K = this.K; if (this.fit !== weapon) { this.fit = weapon; Q.weapon = weapon; const s = weapon === 'sword'; K.sword.visible = s; K.axR.visible = K.axL.visible = !s; (s ? K.L.hand : K.body).add(K.lantern); K.lantern.position.set(s ? 0 : 0.1, s ? -0.01 : 0.17, s ? 0 : 0.125); }
  }
  appear(x, z, face, mode) { Object.assign(this, { here: true, x, z, px: x, pz: z, face, kx: 0, kz: 0, v: 0, flash: 0, goal: null, away: 0, mode, on: false, cd: 0.4, hitN: 0, side: 1, sideT: 1, struck: true, idle: false, lookT: 0, target: null }); this.state = mode; Object.assign(this.Q, { vx: 0, vz: 0, swing: 0, dash: 0, cool: 0, down: 0, emote: null, x, z, face }); this.H.fresh(); this.root.position.set(x, 0, z); }
  leave() { this.bare = false; this.on = this.here = false; this.mode = this.state = 'off'; this.showDisc(this.zone, false); this.showLane(this.way, false); if (this.root.visible) { this.root.visible = false; if (this.who >= 0) this.H.step(0, this.Q.t); } for (const r of this.rib) r.mesh.visible = false; }
  gone() { this.on = false; this.zone && this.showDisc(this.zone, false); this.way && this.showLane(this.way, false); if (this.mode === 'foe') this.leave(); }
  /* to arms: from now on it is a foe like any other */
  spawn(x, z, face, wait) { this.appear(x, z, face, 'foe'); Object.assign(this, { on: true, hp: SPEC.hp, top: SPEC.hp, cd: 0.9 + wait, age: 0, reel: 0, seen: true, cut: -1, axeCut: 0, side: 1, sideT: 1, dodgeT: 2, combo: 0, hitN: 0 }); this.set('rise', 0.9); }
  hit(dmg, hx, hz, kb) { if (this.state === 'dodge') return { dmg: 0, front: true, dead: false }; this.hp -= dmg; this.flash = 1; this.Q.ouch = Math.max(this.Q.ouch, 0.16); const d = Math.hypot(this.x - hx, this.z - hz) || 1; this.kx += (this.x - hx) / d * kb * this.push; this.kz += (this.z - hz) / d * kb * this.push; if (this.hp <= 0) { this.hp = 0; this.yield(); } return { dmg, front: false, dead: false }; }
  yield() { this.set('yield', 99); this.Q.swing = this.Q.dash = 0; this.Q.down = 0.001; this.downAt = this.Q.t; this.showDisc(this.zone, false); this.showLane(this.way, false); }
  rise2() { this.Q.down = 0; this.flash = 0; }

  /* ----- moving ----- */
  walk(dt, w, vx, vz) { const Q = this.Q, k = 1 - Math.exp(-11 * dt), ox = Q.vx, oz = Q.vz; Q.vx += (vx - Q.vx) * k; Q.vz += (vz - Q.vz) * k; if (dt > 0) { Q.ax += ((Q.vx - ox) / dt - Q.ax) * 0.18; Q.az += ((Q.vz - oz) / dt - Q.az) * 0.18; } this.v = Math.hypot(Q.vx, Q.vz); Q.push = Math.min(1, Math.hypot(vx, vz) / 3); this.dtWas = dt; this.go(dt, w, Q.vx, Q.vz); }
  look(to, rate, dt) { this.face += turnTo(to, this.face) * (1 - Math.exp(-rate * dt)); }
  /* towards a spot, round whatever stands between; true once there */
  toward(x, z, near, speed, dt, w) { let dx = x - this.x, dz = z - this.z; const d = Math.hypot(dx, dz) || 1; if (d < near) { this.walk(dt, w, 0, 0); return true; } const M = w.maps, P = w.P; if (M.on && d > 3 && Math.hypot(x - P.x, z - P.z) < 4 && !M.sees(this.x, this.z, x, z, 0.46)) { const to = M.toHero(this.x, this.z); if (to) { dx = to[0] - this.x; dz = to[1] - this.z; } } const l = Math.hypot(dx, dz) || 1; this.walk(dt, w, dx / l * speed, dz / l * speed); this.look(Math.atan2(dx, dz), 10, dt); return false; }
  roll() { const Q = this.Q; Q.dash = Q.da = 0.26; Q.cool = 0.75; Q.rolls++; Q.hop = this.state === 'dodge'; }
  swingNow(n, slow = 1) { const Q = this.Q; Q.hit = n; Q.cut++; Q.dur = Q.swing = CUTS[Q.weapon][n] * slow; this.struck = false; this.w.snd(n === 2 ? 'heave' : Q.weapon === 'axes' ? 'swingaxe' : 'swing', 0, this); }

  step(dt, w) {
    if (!this.here) return; const Q = this.Q, P = w.P; this.w = w; Q.t += dt; Q.ouch = Math.max(0, Q.ouch - dt); Q.cool = Math.max(0, Q.cool - dt); if (Q.swing > 0) Q.swing = Math.max(0, Q.swing - dt); if (Q.dash > 0) Q.dash = Math.max(0, Q.dash - dt); if (Q.emote) Q.et += dt; if (Q.down) Q.down += dt; this.flash = Math.max(0, this.flash - dt * 7);
    if (this.mode === 'foe') { if (this.state === 'yield') this.walk(dt, w, 0, 0); else this.fight(dt, w); return; }
    const d = Math.hypot(P.x - this.x, P.z - this.z);
    if (this.mode === 'stare') { this.walk(dt, w, 0, 0); this.look(Math.atan2(P.x - this.x, P.z - this.z), 8, dt); }
    else if (this.mode === 'flee') { this.away += dt; if (!this.goal) { let best = -1; for (let i = 0; i < 16; i++) { const a = Math.atan2(this.x - P.x, this.z - P.z) + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.3, r = 14; let s = 0; for (let q = 1; q <= r; q++) { if (w.blocked(this.x + Math.sin(a) * q, this.z + Math.cos(a) * q, 0.42)) break; s = q; } const v = s - Math.ceil(i / 2) * 0.7; if (v > best) { best = v; this.goal = [this.x + Math.sin(a) * s, this.z + Math.cos(a) * s]; } } } this.toward(this.goal[0], this.goal[1], 0.6, 6.4, dt, w); }
    else if (this.mode === 'sit') { const s = this.seat; if (Q.emote) { this.walk(dt, w, 0, 0); this.look(s[2], 8, dt); } else if (this.toward(s[0], s[1], 0.3, Math.hypot(s[0] - this.x, s[1] - this.z) > 3 ? 4 : 1.8, dt, w)) { Q.emote = 'sit'; Q.et = 0; } }
    else if (this.mode === 'ally') this.help(dt, w, d);
    if (this.mode !== 'sit' && Q.emote) Q.emote = null;
  }

  /* ----- as an ally: beside the hero on the road, and on whatever has woken when there is a fight ----- */
  help(dt, w, d) {
    const Q = this.Q, P = w.P; if (Q.swing > 0) { const m = this.target, q = 1 - Q.swing / Q.dur; if (m && m.alive) this.look(Math.atan2(m.x - this.x, m.z - this.z), 14, dt); this.walk(dt, w, 0, 0); if (!this.struck && q > 0.36) { this.struck = true; if (m && m.on && m.alive && Math.hypot(m.x - this.x, m.z - this.z) < m.r + 2) this.blow(m); } return; }
    if (d < 0.95) { const k = (0.95 - d) * Math.min(1, dt * 8), a = d > 0.05 ? Math.atan2(this.x - P.x, this.z - P.z) : P.face + 2; this.x += Math.sin(a) * k; this.z += Math.cos(a) * k; w.keepIn(this); }   /* never in the same place as the hero */
    this.cd -= dt; if ((this.lookT = (this.lookT || 0) - dt) <= 0) { this.lookT = 0.3; let best = null, bd = 10; for (const m of this.list()) if (m !== this && m.on && m.alive && !m.nap && !m.dug && !(m.copyT > 0) && m.state !== 'rise') { const q = Math.hypot(m.x - P.x, m.z - P.z) + 0.5 * Math.hypot(m.x - this.x, m.z - this.z); if (q < bd + (m.boss ? 5 : 0)) { bd = q; best = m; } } this.target = best; }
    const m = this.target; if (m && m.on && m.alive && d < 14) { const q = Math.hypot(m.x - this.x, m.z - this.z), reach = m.r + 1.25; this.sideT -= dt; if (this.cd <= 0 && q < reach + 0.25) { this.swingNow(this.hitN = (this.hitN + 1) % 3); this.cd = rnd(1.1, 1.7); } else if (q > reach) this.toward(m.x, m.z, reach, 4.6, dt, w); else { const a = Math.atan2(m.x - this.x, m.z - this.z) + PI / 2; this.walk(dt, w, Math.sin(a) * 0.8, Math.cos(a) * 0.8); this.look(a - PI / 2, 10, dt); } return; }
    /* a step behind the shoulder; runs to catch up; and never closer than an arm's length */
    const a = P.face + 2.35, x = P.x + Math.sin(a) * 1.9, z = P.z + Math.cos(a) * 1.9, far = Math.hypot(x - this.x, z - this.z); if (this.idle && far < 2.6) { this.walk(dt, w, 0, 0); if (d < 6) this.look(P.face, 2.5, dt); return; } this.idle = false;
    if (w.blocked(x, z, 0.4) ? this.toward(P.x, P.z, 2, 4.6, dt, w) : this.toward(x, z, 0.5, far > 6 ? 6 : far > 2.2 ? 4.4 : Math.max(1.4, Math.hypot(P.vx, P.vz)), dt, w)) this.idle = true;
  }
  /* a helping hand, not a second hero: a twentieth of a common foe's life, and next to nothing of a guardian's */
  blow(m) { const R = this.R(), keep = R.src, big = this.Q.hit === 2 ? 1.5 : 1; R.src = ''; const r = m.hit(Math.max(1, Math.round(m.top * (m.boss ? 0.004 : m.E && m.E.type ? 0.025 : 0.05) * big)), this.x, this.z, m.boss ? 0 : 1.2); R.src = keep; if (r.dmg) { this.pop(m.x, 1.5, m.z, String(r.dmg), '#c9d6dc'); this.w.snd('hit', 0, m); } }

  /* ----- as a foe. Every blow is shown before it lands, and after each string of blows there is a breath in which to strike back ----- */
  strike(w, reach, wide, dmg, push) { const P = w.P, d = Math.hypot(P.x - this.x, P.z - this.z); if (d < reach && (wide || Math.abs(turnTo(Math.atan2(P.x - this.x, P.z - this.z), this.face)) < 1.1)) w.hurt(dmg, this.x, this.z, push); }
  fight(dt, w) {
    const { P, d } = this.tick(dt, w), Q = this.Q, s = this.state, to = Math.atan2(P.x - this.x, P.z - this.z), q = this.q(), T3 = this.tier, still = this.stag > 0; let zone = false, lane = false; this.dodgeT -= dt; if (P.down) { this.walk(dt, w, 0, 0); return; }
    if (still && !/walk|rise|rest/.test(s)) { this.set('rest', 0.3); Q.swing = 0; Q.dash = 0; }
    if (s === 'rise') { this.walk(dt, w, 0, 0); this.look(to, 8, dt); if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'walk') {
      this.look(to, 9, dt); if ((this.sideT -= dt) <= 0) { this.sideT = rnd(1.2, 2.8); this.side = -this.side; }
      const want = this.cd > 0.5 ? 3.1 : 1.9, f = clamp((d - want) * 1.4, -1, 1) * (d > 5 ? 4.4 : 3), r = d < 4.5 ? this.side * 1.5 : 0; this.walk(dt, w, Math.sin(to) * f + Math.cos(to) * r, Math.cos(to) * f - Math.sin(to) * r);
      if (!this.bare && d < 2.6 && P.swing > 0 && P.swing > P.dur * 0.8 && this.dodgeT <= 0) { this.dodgeT = 0.9; if (Math.random() < 0.22 + T3 * 0.12) { this.dodgeT = 3.2 - T3 * 0.5; this.set('dodge', 0.3); this.roll(); const a = to + PI + this.side * 0.7; this.dx = Math.sin(a); this.dz = Math.cos(a); w.snd('dash', 0, this); return; } }
      if (this.odd && this.cd <= 0.2 && !still && w.inView(this) && (this.odd === 'sand' ? d < 6 : d < 1.9)) { this.trick('call'); this.set('trick', this.odd === 'sand' ? 0.85 : 0.75); return; }
      if (this.cd <= 0 && !w.calmDown && w.inView(this) && !still) { const x = Math.random(); if (d > 3.4 && d < 8.5 && x < 0.62) { this.set('aim2', 0.72); this.long = clamp(d + 0.6, 3.5, 7.5); w.growl(this); } else if (T3 && x > 0.8 && d < 9) { this.set('cast2', 1); this.fx0 = P.x; this.fz0 = P.z; w.snd('gather', 0, this); } else if (d < 2.6) { if (x < 0.24 + T3 * 0.08) this.set('spin', 0.78); else { this.combo = Math.random() < 0.45 + T3 * 0.2 ? 2 : 1; this.set('wind', 0.46 - T3 * 0.04); } } }
    }
    else if (s === 'wind') { this.look(to, 7, dt); this.walk(dt, w, d > 1.7 ? Math.sin(to) * 2.2 : 0, d > 1.7 ? Math.cos(to) * 2.2 : 0); zone = [1.05, 1.05, q]; if (this.st <= 0) { this.set('cut2', 0); this.nth = 0; this.swingNow(0); } }
    else if (s === 'cut2') { const u = 1 - Q.swing / Q.dur, push = u > 0.2 && u < 0.5 && d > 1.1 ? 3.2 : 0; if (u < 0.3) this.look(to, 5, dt); this.walk(dt, w, Math.sin(this.face) * push, Math.cos(this.face) * push); if (u < 0.42) zone = [1.05, 1.05, 1]; if (!this.struck && u > 0.36) { this.struck = true; this.strike(w, 1.95, false, 10 + T3 * 1.5, 5); } if (Q.swing <= 0) { if (this.nth < this.combo) { this.nth++; this.swingNow(this.nth === 1 ? 1 : 0); } else this.rest(); } }
    else if (s === 'spin') { this.look(to, 4, dt); this.walk(dt, w, 0, 0); zone = [0, this.bare ? 3 : 2.35, q]; if (this.st <= 0) { this.set('spin2', 0); this.swingNow(2); } }
    else if (s === 'spin2') { const u = 1 - Q.swing / Q.dur; this.walk(dt, w, 0, 0); if (u < 0.45) zone = [0, this.bare ? 3 : 2.35, 1]; if (!this.struck && u > 0.4) { this.struck = true; this.strike(w, this.bare ? 3.15 : 2.55, true, 15 + T3 * 2, 8); if (this.bare && w.fx) { w.fx.ring(this.x, this.z, 3, HUE, 0.45); w.fx.flash(this.x, 0.9, this.z, HUE, 2, 0.2); w.snd('ember', 0, this); } w.puff(this.x, this.z, 0, 0, 6); } if (Q.swing <= 0) this.rest(0.35); }
    else if (s === 'aim2') { if (q < 0.7) this.look(to, 7, dt); this.walk(dt, w, 0, 0); lane = q; if (this.st <= 0) { this.set('lunge', 0.3); this.roll(); w.snd('dash', 0, this); w.puff(this.x, this.z, 0, 0, 6); } }
    else if (s === 'lunge') { const v = this.long / 0.3; this.go(dt, w, Math.sin(this.face) * v, Math.cos(this.face) * v); Q.vx = Math.sin(this.face) * 6; Q.vz = Math.cos(this.face) * 6; if (this.st <= 0 || d < 1.5) { this.set('cut2', 0); this.nth = this.combo = 1; this.swingNow(0, 0.85); } }
    else if (s === 'cast2') { this.look(to, 5, dt); this.walk(dt, w, 0, 0); zone = 'far'; if (this.st <= 0) { w.cloud(this.fx0, this.fz0, 1.7, HUE); w.snd('ember', 0, this); if (Math.hypot(P.x - this.fx0, P.z - this.fz0) < 1.75) w.hurt(12 + T3 * 2, this.fx0, this.fz0, 5); this.rest(-0.1); } }
    else if (s === 'dodge') { const v = 13 * (this.st / 0.3); this.go(dt, w, this.dx * v, this.dz * v); Q.vx = this.dx * v; Q.vz = this.dz * v; if (this.st <= 0) { this.set('walk', 0); this.cd = Math.min(this.cd, 0.7); } }
    else if (s === 'trick') { this.look(to, 7, dt); this.walk(dt, w, 0, 0); if (this.st <= 0) { const k = this.odd; this.odd = null; if (k === 'sand') { w.puff(P.x, P.z, 0, 0, 7); w.snd('scurry', 0, this); if (d < 6 && !(P.dodge > 0 || P.dash > 0)) this.trick('sand'); this.set('aim2', 0.6); this.long = clamp(d + 0.4, 2.5, 7); } else { if (d < 2.3 && !(P.dodge > 0 || P.dash > 0)) { w.hurt(5, this.x, this.z, 1); this.trick('stamp'); w.snd('slam', 0, this); } this.rest(0.3); } } }
    else if (s === 'rest') { this.look(to, 3, dt); this.walk(dt, w, 0, 0); if (this.st <= 0) { if (!this.bare && d < 2 && !still && this.dodgeT < 1.4 && Math.random() < 0.6) { this.set('dodge', 0.3); this.cd = Math.max(this.cd, 0.8); this.roll(); const a = to + PI + this.side * 0.5; this.dx = Math.sin(a); this.dz = Math.cos(a); w.snd('dash', 0, this); } else this.set('walk', 0); } }   /* now and then a step back, so that the two can look at each other */
    else this.set('walk', 0);
    if (d < 1.15 && s !== 'dodge') { const k = (1.15 - d) * Math.min(1, dt * 14) / d; this.go(0, w, 0, 0); this.x -= (P.x - this.x) * k; this.z -= (P.z - this.z) * k; w.keepIn(this); }   /* two people do not stand in one place */
    if (zone === 'far') this.showDisc(this.zone, true, this.fx0, this.fz0, 1.7, q); else this.showDisc(this.zone, !!zone, this.x + Math.sin(this.face) * (zone ? zone[0] : 0), this.z + Math.cos(this.face) * (zone ? zone[0] : 0), zone ? zone[1] : 1, zone ? zone[2] : 0); this.showLane(this.way, lane !== false, 1.1, this.long || 5, lane || 0);
  }
  rest(more = 0) { this.set('rest', 0.95 - this.tier * 0.15 + more); this.cd = rnd(0.7, 1.5) - this.tier * 0.2; }

  /* on one knee, beaten */
  kneel(dt) { const K = this.K, a = soft(this.Q.down / 0.45), r = this.root; r.rotation.set(0, this.face, 0); K.rig.position.set(0, -0.40 * a * this.H.ratio, 0); K.body.rotation.set(0.12 * a, 0, 0); K.chest.rotation.set(0.34 * a, 0, 0); K.head.rotation.set(0.42 * a, 0.1 * a, 0); K.l.a.rotation.set(-1.42 * a, 0, 0.06); K.l.e.rotation.set(1.5 * a, 0, 0); K.r.a.rotation.set(0.16 * a, 0, -0.04); K.r.e.rotation.set(1.5 * a, 0, 0); K.l.f.rotation.set(-0.08 * a, 0, 0); K.r.f.rotation.set(0.75 * a, 0, 0); K.L.a.rotation.set(-0.55 * a, 0, -0.1); K.L.e.rotation.set(-0.55 * a, 0, 0); K.R.a.rotation.set(-0.35 * a, 0, 0.22); K.R.e.rotation.set(-0.35 * a, 0, 0); K.sword.rotation.set(2.6 * a, 0, 0); K.axR.rotation.set(2.6 * a, -0.45, 0); K.axL.rotation.set(2.4 * a, 0.45, 0); void dt; }

  pose(dt) {
    if (!this.here || this.who < 0) { if (this.root.visible) this.leave(); return; } const Q = this.Q, K = this.K, r = this.root, P = this.w && this.w.P, d = P ? Math.hypot(P.x - this.x, P.z - this.z) : 0, was = r.visible; r.visible = d < 60; if (!r.visible) { if (was) this.H.step(0, Q.t); return; }
    r.position.set(this.x, this.y, this.z); Q.x = this.x; Q.z = this.z; Q.face = this.face; Q.camp = this.mode === 'sit'; K.lantern.visible = this.lamp; if (dt > 0) { this.H.wear(this.wears); this.moves.set(Math.min(dt, 0.05), this.mode === 'foe' || !!this.target); }
    /* the lantern hangs straight down, and swings a little */
    const h = Math.min(dt, 0.034), S = this.sw, kx = clamp(-Q.ax * 0.03, -0.7, 0.7), kz = clamp(-Q.az * 0.03, -0.7, 0.7); S[2] += ((kx - S[0]) * 90 - S[2] * 7) * h; S[3] += ((kz - S[1]) * 90 - S[3] * 7) * h; S[0] += S[2] * h; S[1] += S[3] * h; r.updateMatrixWorld(true); K.lantern.parent.getWorldQuaternion(this.q0).invert(); K.lantern.quaternion.copy(this.q0.multiply(this.q1.setFromEuler(this.e0.set(-S[1], this.face, S[0])))); const f = this.calm ? 1 : 1 + Math.sin(Q.t * 12) * 0.05; K.flame.scale.set(1, f, 1);
    if (this.bare || this.suns) { if (!this.suns) this.suns = [K.L.hand, K.R.hand].map(o => { const s = halo(0xffb858, 0.5, 0.9); s.position.y = -0.06; o.add(s); return s; }); for (const s of this.suns) { s.visible = this.bare; s.scale.setScalar(0.52 + (this.calm ? 0 : 0.07 * Math.sin(Q.t * 9 + s.id))); } }   /* the sunlight that is still in the hands that broke it */
    const q = Q.swing > 0 ? 1 - Q.swing / Q.dur : -1, arc = q > 0.24 && q < 0.62, ax = Q.weapon === 'axes', hot = /wind|spin|aim2|cast2/.test(this.state) ? this.q() : 0; [ax ? K.axR : K.sword, K.axL].forEach((o, i) => { const on = arc && (i ? ax && Q.hit > 0 : !(ax && Q.hit === 1)); if (!on && !this.rib[i].pts.length) { this.rib[i].mesh.visible = false; return; } r.updateMatrixWorld(true); o.low.getWorldPosition(this.a); o.tip.getWorldPosition(this.b); this.rib[i].step(on, this.a, this.b, dt); });
    for (const m of [K.steel, K.steel2]) m.emissive.setRGB(1, 0.42, 0.06).multiplyScalar(hot * 0.4); this.H.hurt(Q.down ? 0 : this.flash * 0.7);
    const gust = wind.value; r.updateMatrixWorld(true); this.H.step(Math.min(dt, 1 / 30), Q.t); wind.value = gust;   /* the wind in the hero's own clothes is not this one's to change */
  }
};


/* ---------- when they meet ---------- */
export function makeKin(g) {
  const { scene, P, R, mobs, world, pop, sfx, hide, page, btn, el, keep, land, film, maxLife } = g, C = {}, fx = world.fx, maps = world.maps, S = () => g.save(), me = () => S().hero, who = () => 1 - me(), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), beat = id => BEATS.find(q => q.id === id), Kin = kinBody(g.armed);
  let m = null, now = null, calm = 0, band = -1, forced = '', chat = 0, line = 0, iced = false, blind = 0;
  const veil = el('div', { id: 'sand', hidden: true }); document.body.append(veil);
  /* what is said on the road stands low in the middle, where one can read it with both hands full */
  const cap = el('p', { id: 'said', hidden: true }), lines = []; cap.setAttribute('aria-live', 'polite'); document.body.append(cap); let capT = 0, by = '';
  const caption = dt => { if (capT > 0 && (capT -= dt * (lines.length ? by ? 1.15 : 1.6 : 1)) > 0) return; if (lines.length) { const l = lines.shift(), o = l.text === undefined ? { text: l } : l; cap.replaceChildren(...(o.who ? [el('b', { textContent: o.who })] : []), o.text); cap.dataset.by = by = o.by || ''; cap.dataset.tag = o.tag || ''; capT = reading(o.text) + 0.4; cap.hidden = false; if (o.go) o.go(); } else if (!cap.hidden) { cap.hidden = true; by = ''; } };
  /* for whoever else has something to say (voices.js, and the scenes by the road): it waits its turn. who: the name over the words; by: whose colour */
  C.say = (text, who = '', by = '', go = null, tag = '') => { lines.push({ text, who, by, go, tag }); }; C.drop = tag => { for (let i = lines.length; i--;) if (lines[i].tag === tag) lines.splice(i, 1); if (cap.dataset.tag === tag) capT = 0; }; C.saying = () => lines.length > 0 || !cap.hidden; C.speaking = () => by; C.hush = () => { lines.length = 0; capT = 0; };
  const has = id => S().story.read.includes(id), beaten = k => S().beaten[k] > 0, on = () => g.tales && !R.guest && !R.test && R.phase !== 'menu' && R.phase !== 'dead' && land().band >= 0 && land().band < 10;
  const arms = () => { const w = P.weapon, mine = who() ? 'axes' : 'sword'; return w === mine ? (mine === 'axes' ? 'sword' : 'axes') : mine; };   /* never the same weapon as the hero */
  /* the body is made once it is needed, while the screen is dark, and kept */
  const body = () => { if (!m) { m = new Kin(scene, !!(fx && fx.calm)); m.kind = 'kin'; m.R = () => R; m.list = () => mobs; m.pop = pop; m.w = world; m.trick = k => { const M = MEET.works; if (k === 'call') { if (now) now.quiet = 3; talk(m.odd === 'sand' ? M.sand : M.boots); } else if (k === 'sand') { blind = 1.5; pop(P.x, 2.3, P.z, 'Sand!', '#d8c090', true); } else talk(M.stamp); }; m.hit = m.hit.bind(m); m.spawn = m.spawn.bind(m); world.EL.join(m); mobs.push(m); } return m; };
  C.body = () => m;
  /* what this land still holds of the two of them */
  const wants = b => forced || (b === 2 && !has('works') && !beaten('bell') ? 'works' : b === 3 && !has('ice') ? 'eel' : b === 5 && !has('sorry') ? 'side' : b === 6 && !has('doors') && !beaten('wright') ? 'doors' : b === 8 && !has('burnt') && !beaten('pilgrim') ? 'burnt' : b === 9 && !has('shore') && beaten('tide') ? 'shore' : '');
  const drop = () => { if (m && m.here) { m.Q.down = 0; m.leave(); } now = null; blind = 0; lines.length = 0; capT = 0; };
  C.landed = () => { drop(); shore.clear(); band = land().band; if (band !== 9 && forced === 'shore') forced = ''; calm = 0; iced = false; chat = 25; if (!R.guest && !R.test && band < 10 && wants(band)) dress(0); };
  const dress = tier => { body().dress(who(), arms(), tier); m.tier = tier; };
  /* the last fight and what comes after it: shore.js */
  const shore = makeShore({ g, S, me, body: () => body(), dress: n => dress(n), shot: (...a) => shot(...a), both: (...a) => both(...a), over: (...a) => over(...a), face: (...a) => face(...a), turn: () => turn(), still: s => still(s), told: id => told(id), drop: () => drop(), dist: () => dist(P, m), now: n => { now = n; }, done: () => { forced = ''; }, fight: (...a) => begin(...a) });
  C.waits = () => beaten('tide') && !has('shore');
  C.walks = () => on() && band === 5 && has('sit') && !has('sorry') && !beaten('bellows');

  /* ----- where to stand, and where the eye of a scene can stand ----- */
  const lift = (x, z) => (maps.relief && maps.relief.at ? maps.relief.at(x, z) : 0);
  const spot = (far, from = P.face) => { let best = null, bs = -1e9; for (let i = 0; i < 26; i++) { const a = from + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.25, r = far + (i % 3) * 0.8 - 0.8, x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r; if (world.blocked(x, z, 0.55) || !maps.sees(x, z, P.x, P.z, 0.4)) continue; let s = -i * 0.1; for (let q = 0; q < 6; q++) if (world.blocked(x + Math.sin(q) * 1.6, z + Math.cos(q) * 1.6, 0.4)) s -= 0.6; if (s > bs) { bs = s; best = [x, z]; } } return best; };
  /* a place r away from (x, z), as near as may be to the wished side, that nothing stands in or before */
  const seat = (x, z, a, r) => { for (const [far, body, sight] of [[r, 0.45, 0.25], [r * 0.85, 0.3, 0.15], [r, 0.2, 0.02]]) for (let i = 0; i < 28; i++) { const b = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.22, sx = Math.sin(b), sz = Math.cos(b), ex = x + sx * far, ez = z + sz * far; if (!maps.blocked(ex, ez, body) && maps.sees(ex, ez, x + sx * 0.7, z + sz * 0.7, sight)) return [ex, ez]; } return [x + Math.sin(a) * r * 0.8, z + Math.cos(a) * r * 0.8]; };   /* whatever stands close by the one who is looked at does not count */
  const shot = (at, h, eye, eh, o) => { const [ex, ez] = eye, [x, z] = at; return { eye: k => [ex + (x - ex) * 0.07 * ease(k), eh + lift(ex, ez), ez + (z - ez) * 0.07 * ease(k)], at: () => [x, h + lift(x, z), z], fov: 40, ...o }; };
  const lazy = make => { let q = null; const get = () => q || (q = make()); return get; };   /* worked out only when the shot begins, as the two may have moved by then */
  const scene_ = (make, o) => { const q = lazy(make), start = o.start; return { ...o, start: () => { if (start) start(); q(); }, eye: k => q().eye(k), at: k => q().at(k), get fov() { return o.fov || q().fov; }, len: o.len || reading(o.words) }; };
  const face = (o, side = 0.5, r = 2.3, low = 0) => scene_(() => shot([m.x, m.z], 1.42 - low, seat(m.x, m.z, m.face + side, r), 1.5 - low * 0.6), { ...o, alone: true });
  const both = (o, side = 1, r = 4.2) => scene_(() => { const x = (P.x + m.x) / 2, z = (P.z + m.z) / 2, a = Math.atan2(m.x - P.x, m.z - P.z) + PI / 2 * side; const e = seat(x, z, a, Math.max(r, dist(P, m) * 0.95)); return shot([x, z], 1.12, e, 1.6, { fov: clamp(2 * Math.atan(1.5 / Math.hypot(e[0] - x, e[1] - z)) * 180 / PI, 38, 64) }); }, o);
  const over = (o, side = 0.5) => scene_(() => { const a = Math.atan2(P.x - m.x, P.z - m.z); return shot([m.x, m.z], 1.15, seat(P.x, P.z, a + side, 2.1), 1.85, { fov: 44 }); }, o);
  const turn = () => { const a = Math.atan2(m.x - P.x, m.z - P.z); P.face = a; m.face = a + PI; P.vx = P.vz = 0; P.ouch = P.dash = P.swing = P.draw = P.throw = 0; world.put(P.x, P.z, m.x, m.z); };   /* a blow, a roll or a wince that was still going on must not stand frozen in the picture */
  const talk = t => { t = tell(t, me()); if (cap.textContent === t && !cap.hidden) return; lines.push(t); }, wisp = () => { world.puff(m.x, m.z, 0, 0, 6); m.leave(); };
  const told = id => { read(S(), id); keep(); page(beat(id).title, linesOf(beat(id), me()), [[btn('Go on', '', hide, 'main')]]); if (forced === id) forced = ''; };

  /* ----- a fight between the two. M: its words; end(): the scene once one of them is on a knee ----- */
  function duel(id, x, z, tier, k) {
    dress(tier); m.lamp = true; m.y = 0; m.appear(x, z, 0, 'stare'); turn(); const M = MEET[id], lines = M.open[me()];
    now = { id, is: 'open', t: 0 }; P.safe = Math.max(P.safe, 2);
    film.play([over({ words: tell(lines[0], me()) }), face({ words: tell(lines[1], me()) }, 0.45, 2.2)], () => begin(id, tier, k)); }
  function begin(id, tier, k) { const life = g.life(k); m.tier = tier; m.spawn(m.x, m.z, m.face, 0.5); m.hp = m.top = life; now = { id, is: 'fight', t: 0, said: 5, n: 0, fell: 0, quiet: 0 }; P.safe = Math.max(P.safe, 1); sfx('boss'); world.growl(m); }
  C.foe = () => (m && m.on && m.alive && m.mode === 'foe' ? m : null);
  /* called with the blow that would fell the hero. It is not dealt */
  C.mercy = () => { if (!now || now.is !== 'fight' || !C.foe() || R.guest) return false; const M = MEET[now.id]; P.hp = Math.max(1, Math.round(maxLife() * 0.5)); P.safe = 2.6; P.ouch = 0.5; m.set('rest', 2.2); m.cd = 1.4; m.Q.swing = 0; if (fx) fx.ring(P.x, P.z, 2.2, HUE, 0.5); sfx('slump');
    if (now.id === 'works') { now.is = 'over'; now.t = 0; now.mercy = true; return true; }
    const l = M.fell[me()]; talk(l[Math.min(now.fell, l.length - 1)]); pop(P.x, 2.4, P.z, M.rise, '#ffcf8a', true); now.fell++; now.quiet = 5; return true; };
  const still = mode => { m.on = false; m.mode = m.state = mode; m.gone(); m.Q.swing = m.Q.dash = 0; m.Q.vx = m.Q.vz = 0; };
  function works(mercy) { const M = MEET.works, e = M.end[me()], kneel = m.state === 'yield'; still('stare'); m.Q.down = kneel ? 2 : 0; turn(); now = { id: 'works', is: 'film' }; const back = () => seat(P.x, P.z, P.face, 1.9);
    film.play([...(mercy ? [both({ words: tell(M.fell[me()], me()) })] : []), face({ words: tell(e[0], me()), end: () => m.rise2() }, 0.4, 2.2, kneel ? 0.35 : 0), face({ words: tell(e[1], me()) }, -0.35, 1.7),
      scene_(() => { const [x, z] = back(); return shot([P.x, P.z], 1.45, [x, z], 1.55); }, { words: M.look, len: 3, start: () => { film.dim = 0.35; m.leave(); P.face += PI; } }),
      scene_(() => { const a = P.face + PI; return shot([P.x + Math.sin(a) * 5, P.z + Math.cos(a) * 5], 0.7, seat(P.x, P.z, P.face + 0.35, 2), 1.8, { fov: 48 }); }, { words: tell(M.gone[me()], me()), start: () => { P.face += PI; }, len: 4.6 })],
    () => { drop(); told('works'); }); }
  function doors() { const M = MEET.doors; still('stare'); m.Q.down = 2; turn(); now = { id: 'doors', is: 'film' };
    film.play([face({ words: M.end[me()][0] }, 0.35, 2.2, 0.35), both({ words: M.cough, start: () => { m.lamp = false; if (fx) { fx.beam(P.x, P.z, 0.5, HUE, 1.2); fx.ring(P.x, P.z, 2, HUE, 0.7); } sfx('kindle'); }, end: () => m.rise2() }, -1)], () => { drop(); told('doors'); }); }
  /* under the ice: after the guardian of the fourth land the hero is hauled out of the water */
  function ice() { iced = true; const M = MEET.eel, q = spot(1.5); if (!q) { iced = false; calm = 1; return; } dress(0); m.lamp = true; m.appear(q[0], q[1], 0, 'stare'); m.Q.down = 2; const a = Math.atan2(P.x - q[0], P.z - q[1]); m.face = a; P.face = a + PI; now = { id: 'eel', is: 'film' };
    const low = side => o => scene_(() => { const x = (P.x + m.x) / 2, z = (P.z + m.z) / 2; return shot([x, z], 0.62, seat(x, z, a + PI / 2 * side, 3.1), 1.25); }, o), lie = () => { P.down = 1.3; P.vx = P.vz = 0; };
    S().story.iced = true; keep(); film.play([{ black: true, words: M.dark[0], start: () => { lie(); sfx('slump'); } }, { black: true, words: M.dark[1] }, { black: true, words: M.hand }, low(1)({ words: M.up[me()], start: lie, end: () => { P.down = 0; m.rise2(); P.face = a + PI; } }), both({ words: tell(M.gone, me()), len: 4, start: () => { m.appear(m.x, m.z, a + PI, 'flee'); }, move: (t, dt) => { if (t > 1) m.step(dt, world); } })], () => { P.down = 0; P.safe = Math.max(P.safe, 1.5); drop(); }); }

  /* ----- the fire of the sixth land: two cups, and then the road together ----- */
  const place = f => { const a0 = Math.atan2(P.x - f.x, P.z - f.z); for (let i = 0; i < 16; i++) { const a = a0 + PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.35, x = f.x + Math.sin(a) * 1.9, z = f.z + Math.cos(a) * 1.9; if (!world.blocked(x, z, 0.3)) return [x, z, a + PI]; } return null; };
  const sitDown = f => { const s = place(f); if (!s) return false; dress(0); m.lamp = true; m.appear(s[0], s[1], s[2], 'sit'); m.seat = s; m.fire = f; m.Q.emote = 'sit'; m.Q.et = 0; now = { id: 'sit', is: 'wait' }; return true; };
  /* called by the camp's fire before its pages are shown. True if a scene goes first */
  C.rested = (f, then) => { if (!on() || band !== 5 || f.k < 1 || has('sit')) return false; if (!(m && m.here && m.mode === 'sit' && m.fire === f) && !sitDown(f)) return false; now = { id: 'sit', is: 'film' }; return film.play([both({ words: tell(MEET.sit.near[me()], me()) }, 1, 3.8), face({ words: '', len: 2.2 }, 0.5, 2, 0.55)], () => { now = { id: 'sit', is: 'told' }; then(); }); };
  C.read = id => { if (id === 'sorry' && m && m.here) drop(); };
  const beside = () => { let q = spot(2.4, P.face + PI); for (let i = 0; i < 24 && !q; i++) { const a = P.face + PI + i * 0.8, r = 2.2 - (i / 8 | 0) * 0.5, x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r; if (!world.blocked(x, z, 0.35)) q = [x, z]; } if (!q) return; if (!m || !m.here) dress(0); m.lamp = true; m.appear(q[0], q[1], P.face, 'ally'); chat = Math.min(chat, 20); };
  function side(dt) { const quietNow = R.phase === 'in'; if (now && now.id === 'sit' && now.is === 'told') { now = null; talk(tell(MEET.sit.up[me()], me())); if (m.here) { m.mode = m.state = 'ally'; m.Q.emote = null; } chat = 30; }
    if (!m || !m.here) { if (calm > 0.4 || R.phase === 'fight') beside(); return; } if (m.mode !== 'ally') { m.mode = m.state = 'ally'; m.Q.emote = null; }
    if (dist(m, P) > (maps.sealed() ? 11 : R.phase === 'fight' ? 18 : 24)) beside(); if (quietNow && calm > 4 && (chat -= dt) <= 0) { const l = MEET.side[me()]; talk(l[line++ % l.length]); chat = rnd(38, 62); } }

  /* ----- the Burnt Hamlet ----- */
  const hamlet = () => maps.rooms && maps.rooms.find(q => q.name === 'Burnt Hamlet'), left = q => { const p = land().packs.list.filter(o => !o.beat && Math.hypot(o.x - q.x, o.z - q.z) < q.rad + 3); return p.length; };
  function burnt(dt) { const M = MEET.burnt, q = hamlet(); if (!q) return; const d = Math.hypot(P.x - q.x, P.z - q.z);
    if (!now) { if (d < q.rad + 7 && (R.phase === 'fight' ? !R.boss : calm > 0.5)) { const at = spot(2.6, P.face + 1.3); if (!at) return; dress(1); m.lamp = true; m.appear(at[0], at[1], P.face, 'ally'); now = { id: 'burnt', is: 'help', t: 0, said: 9, n: 0 }; if (left(q)) { talk(M.hear); talk(M.open[me()][0]); } else now.t = 99; } return; }
    now.t += dt; if (d > q.rad + 40) { drop(); return; } if (dist(m, P) > 20) { const at = spot(2.4, P.face + PI); if (at) m.appear(at[0], at[1], P.face, 'ally'); }
    if (R.phase === 'fight' && (now.said -= dt) <= 0) { const l = M.fight[me()]; if (now.n < l.length) talk(l[now.n++]); now.said = 9; }
    if (R.phase === 'in' && calm > 1.6 && (now.t > 90 || !left(q))) { const at = spot(1.7); if (at) { m.x = m.px = at[0]; m.z = m.pz = at[1]; } still('stare'); m.target = null; turn(); now = { id: 'burnt', is: 'film' }; const e = M.end[me()]; film.play([both({ words: tell(e[0], me()) }, 1, 3.4), face({ words: tell(e[1], me()) }, 0.45, 2.2), both({ words: tell(M.go[me()], me()), len: 4.4 }, -1, 3)], () => { wisp(); drop(); told('burnt'); }); } }

  /* ----- each moment of the game ----- */
  let bar = false; C.tick = dt => {
    { const b = !!C.foe(); if (b || bar) g.paint(); bar = b; } if (blind > 0) { blind -= dt; } const show = blind > 0; if (veil.hidden === show) veil.hidden = !show; if (show) veil.style.opacity = String(Math.min(1, blind / 0.5) * (fx && fx.calm ? 0.55 : 0.94));
    if (film.on()) { lines.length = 0; capT = 0; } caption(dt); if (!on()) { if (now || m && m.here) drop(); return; } if (band !== land().band) C.landed(); if (R.phase === 'in' && !maps.sealed() && !P.down) calm += dt; else calm = 0;
    if (film.on()) return; if (now && now.is === 'film') { if (!m || !m.here) now = null; return; }
    if (now && now.is === 'fight') { fight(dt); return; } if (now && now.is === 'over') { if ((now.t += dt) > 0.7) works(true); return; }
    const w = wants(band); if (!w) { if (m && m.here) wisp(); now = null; return; }
    if (w === 'eel') { if (!iced && !S().story.iced && beaten('eel') && calm > 2.2 && Math.hypot(P.x, P.z) < 16) ice(); return; }
    if (w === 'side') { if (C.walks() || now && now.is === 'told' && has('sit')) side(dt); else if (!has('sit')) { if (!now && R.phase === 'in') { const f = maps.fires.find(q => q.k > 0 && Math.hypot(q.x - P.x, q.z - P.z) < 26); if (f && Math.hypot(f.x - P.x, f.z - P.z) > 6) sitDown(f); } else if (now && now.is === 'wait' && dist(m, P) > 45) drop(); } else if (m && m.here && m.mode === 'ally') { talk(tell(MEET.leave[me()], me())); m.mode = m.state = 'flee'; m.goal = null; m.away = 0; } else if (m && m.here && m.away > 2.6) wisp(); return; }
    if (w === 'burnt') { burnt(dt); return; }
    if (w === 'shore') { if (!now) shore.tick(dt, calm, !!forced); return; }
    /* the two who bar the road: by the fire at the foot of the castle, once it is quiet */
    if (calm > (forced ? 1.5 : 0.9)) { const f = maps.fires.find(q => q.k === 5), d = f ? Math.hypot(f.x - P.x, f.z - P.z) : 99; if (!forced && !(d > 3.2 && d < 24)) return; const q = spot(7) || spot(5.5) || spot(4.2); if (!q) { calm = 0.4; return; } duel(w, q[0], q[1], w === 'doors' ? 1 : 0, w === 'doors' ? 0.6 : 0.42); } };
  function fight(dt) { if (!m.here || !m.on) { now = null; calm = -8; return; } now.t += dt; now.quiet = Math.max(0, now.quiet - dt); const M = MEET[now.id];
    if (m.state === 'yield') { if (now.id === 'works') works(false); else if (now.id === 'shore') shore.end(); else doors(); return; } if (now.id === 'shore' && !now.half && m.hp < m.top * 0.5) { shore.half(now); return; } if (dist(m, P) > 36) { drop(); calm = -10; return; }   /* run far enough and the fight is put off, not lost */
    if (now.id === 'works' && me() === 0 && !m.odd) { if (now.t > 11 && !now.sand) { now.sand = 1; m.odd = 'sand'; } else if (now.t > 23 && !now.boots) { now.boots = 1; m.odd = 'boots'; } }
    if ((now.said -= dt) <= 0 && !now.quiet) { const l = now.half ? M.late[me()] : M.fight[me()]; if (now.n < l.length) talk(l[now.n++]); else if (now.id === 'works') now.n = 0; now.said = me() ? 7 : 8.5; } }

  /* ----- a meeting lived again, from the pages at the camp ----- */
  const WHERE = { works: [2, 5], doors: [6, 5], burnt: [8, 0], shore: [9, 'ring'], night: [9, 'ring'], morning: [9, 'ring'], dusk: [9, 'ring'] }; C.can = id => !!WHERE[id] && !R.guest && !R.test && R.phase === 'in';
  C.again = id => { const [b, k] = WHERE[id]; hide(); land().fade(() => { forced = b === 9 ? 'shore' : id; if (b === 9) { S().story.won = S().story.won || id !== 'shore'; if (S().land.at[0] > 9) S().story.home = S().land.at.slice(); const lit = land().litList(9); S().land.at = [9, lit.length ? lit[lit.length - 1] : 0]; } else if (land().lit(b, k)) S().land.at = [b, k]; land().load(b, k); g.rest(); if (id === 'burnt') { const q = hamlet(), n = q && maps.rooms[maps.plan.places[q.k].links[0]]; if (q && n) { const d = Math.hypot(n.x - q.x, n.z - q.z) || 1, [x, z] = maps.freeNear(q.x + (n.x - q.x) / d * (q.rad + 4), q.z + (n.z - q.z) / d * (q.rad + 4)); world.put(x, z, q.x, q.z); } } g.paint(); keep(); }, '', 0, b); };
  C.now = () => now && { ...now }; C.force = id => { forced = id; };
  return C;
}
export const KIN_CSS = `#said{position:fixed;z-index:5;left:0;right:0;bottom:calc(11vh + env(safe-area-inset-bottom));margin:0 auto;width:min(560px,46vw);text-align:center;pointer-events:none;color:#f6ead0;font:500 21px/1.35 Georgia,"Palatino Linotype",Palatino,serif;text-shadow:0 1px 2px #000,0 0 5px #000,0 0 10px #000,0 0 18px #000}#said b{display:block;margin-bottom:2px;font:600 13px/1.2 Georgia,serif;letter-spacing:.2em;text-transform:uppercase;color:#ffcf8a}#said[data-by=me] b{color:#cfc6b4}#said[data-by=told]{font-style:italic;color:#eadfc6}#said[data-by=smith] b{color:#ff9d62}#said[data-by=odda] b{color:#c9a8ff}#said[data-by=peddler] b{color:#9fd08a}#said[hidden]{display:none}body.filmed #said,body.menuing #said{visibility:hidden}@media(max-width:600px){#said{font-size:18px;width:86vw;bottom:calc(34vh + env(safe-area-inset-bottom))}}@media(max-height:480px){#said{font-size:17px;bottom:6vh;width:33vw}}#sand{position:fixed;inset:0;z-index:4;pointer-events:none;background:radial-gradient(circle at 50% 55%,rgba(150,120,80,.55),rgba(96,74,48,.93) 60%,#4a3824)}#sand[hidden]{display:none}`;
