/* The guardians: one waits on every fifth floor. Each faces +z, like the hero.
   Mother Mire: a huge Mudling. Lobs mud at marked circles, slams a wide ring, splits off Rot Ghouls, and at half her life is torn open from inside.
   Wick Warden: a lantern-headed keeper. Spinning fire spokes (right next to it is safe), ember rings to dash through, and a warned charge.
   Rules are in step(), movement of the parts is in pose(). */
import * as T from './three.module.min.js';
import { horror } from './gore.js';
import { mireShapes, PIVOT as MPIV, EYES as MEYES } from './mire.js';
import { SKIN as MIRESKIN } from './mire-skin.js';
import { picture } from './sculpt.js';
import { drowned, OUT } from './drowned.js';
import { Shape, C, lerp, turnTo, SIGNS } from './monster.js';
import { Mob, Mudling, MUD } from './monsters2.js';
import { SKINS } from './skins.js';
import { place } from './bodies.js';
let ringGeo = null;
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

export const MIRE = { r: 1.1, hp: 820, walk: 0.95, near: 2.7, reach: 3.1, lift: 1.05, hit: 16, lob: 12, lobR: 1.35, lobT: 1.2, size: 2.05,
  turnAt: 0.5, burst: 2.7, warn: 1.15, run: 7.4, runFor: 0.95, crash: 15, tired: 1.9, grab: 11, grabR: 1.15, grabT: 1.05,
  drown: 1, hunt: 3.9, huntMin: 1.2, huntMax: 3.2, lurk: 0.85, eruptR: 2.4, erupt: 15, spent: 2,   /* under the mud */
  feed: 7, drag: 2, heal: 0.08, meals: 2, choke: 2.6,   /* calling her young home */
  march: 1.1, step: 1.55, beat: 0.17, rowT: 0.75 };   /* the row of hands */
const PALE = new T.Color(0.42, 1, 0.3);
let mireKit = null;
/* Two halves. First the old midwife: slams, lobbed mud, Rot Ghouls. At half her life the drowned inside her break out through her back: she takes on their arms,
   goes down on all fours to charge, and calls hands up out of the mud where you stand. After every charge she lies winded.
   Three things only she does. Under the mud: she sinks, a mound hunts you, then she bursts up where it stops. Her young: she drags a Rot Ghoul home and swallows it to heal;
   kill it on the way and she chokes, open to every blow. The march, in the second half: hands rise one after the other in a row that runs at you. */
export class MotherMire extends Mudling {   /* shaped in mire.js */
  constructor(scene, calm) {
    mireKit = mireKit || { shape: mireShapes(), map: picture(MIRESKIN), ring: new T.CircleGeometry(1, 48) }; super(scene, calm, { kit: mireKit, hip: MPIV.body[1], eye: MEYES[0], ball: 1.5, tone: 1.15 }); this.spec = MIRE; this.r = MIRE.r; this.boss = true; this.name = 'Mother Mire'; this.push = 0.04; this.glow = 0.03; this.m.roughness = 0.52; this.m.color.multiply(C(0xd6f2c4));
    this.part(this.kit.eye, this.head, MEYES[2][0], MEYES[2][1], MEYES[2][2], this.eyeM).scale.set(0.029, 0.018, 0.013);   // a third eye
    this.skin = null; this.trunk.traverse(o => { if (o.morphTargetInfluences) this.skin = o; });
    const mud = new T.MeshStandardMaterial({ color: 0x241d0f, roughness: 0.35 });
    this.blobs = [0, 1, 2].map(() => { const o = new T.Mesh(this.kit.eye, mud); o.scale.setScalar(0.3); o.visible = false; scene.add(o); return { o, d: this.disc(0xd9c24a, 0xe8d870), t: 0 }; });
    const K = drowned(), limb = (i, up) => { const o = new T.Mesh(i ? K.b : K.a, K.m); o.castShadow = o.receiveShadow = true; o.userData.slack = true; o.visible = false; up.add(o); return o; };
    this.out = OUT.map((q, i) => { const o = limb(q[6], this.trunk); o.position.set(q[0], q[1], q[2]); o.rotation.set(q[3], 0, q[4]); o.q = q; o.ph = i * 1.7; return o; });
    this.grabs = [0, 1, 2].map(k => { const g = new T.Group(); g.visible = false; scene.add(g); for (let i = 0; i < 4; i++) { const o = limb((i + k) % 2, g), a = i * 1.57 + k; o.visible = true; o.castShadow = false; o.position.set(Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62); o.rotation.set(0, a + PI, 0); } return { g, d: this.disc(0x8fd070, 0xc8f0a0), t: 0, x: 0, z: 0 }; });
    this.row = [0, 1, 2, 3, 4, 5].map(k => { const g = new T.Group(); g.visible = false; scene.add(g); for (let i = 0; i < 2; i++) { const o = limb((i + k) % 2, g), a = i * PI + k; o.visible = true; o.castShadow = false; o.position.set(Math.sin(a) * 0.45, 0, Math.cos(a) * 0.45); o.rotation.set(0, a + PI, 0); } return { g, d: this.disc(0x8fd070, 0xc8f0a0), t: 0, x: 0, z: 0 }; }); this.reach = [...this.grabs, ...this.row];
    this.mound = new T.Group(); this.mound.visible = false; scene.add(this.mound); { const g = new T.SphereGeometry(1, 28, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.07 * Math.sin(x * 5 + z * 3) + 0.06 * Math.sin(z * 8 - x * 4 + y * 5) + 0.03 * Math.sin(x * 17 + z * 13); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); const o = new T.Mesh(g, mireKit.earth = mireKit.earth || new T.MeshStandardMaterial({ color: 0x2c2413, roughness: 0.62 })); o.receiveShadow = true; this.mound.add(this.mound.dome = o); this.mound.arms = [0, 1, 2].map(i => { const l = limb(i % 2, this.mound), a = 2.4 + i * 1.5; l.visible = true; l.castShadow = false; l.position.set(Math.sin(a) * 0.55, 0.05, Math.cos(a) * 0.6); l.rotation.y = a; return l; }); } this.mark = this.disc(0x8fd070, 0xc8f0a0); this.dug = false; this.prey = null; this.fed = 0;
    this.lane2 = this.lane(0xd8e070); this.wants = SKINS.mire; this.reskin();
  }
  /* her sculpted body: the drowned that break out of her stay, and her belly has a joint of its own, for the ones that push at it */
  more(H) { this.gut = place(new T.Group(), H, 'gut', 'trunk'); this.trunk.add(this.gut); this.own = { gut: this.gut }; }
  fit(H, B) { for (const o of this.out) o.removeFromParent(); this.skin = { morphTargetInfluences: [0, 0] }; super.fit(H, B); for (const o of this.out) { const q = o.q = o.q.slice(); q[0] *= 1.25; q[2] *= 1.2; q[5] *= 1.25; o.position.set(q[0], q[1], q[2]); this.trunk.add(o); } }   /* her new hide is thicker: they reach further out */
  fell() { this.dug = false; this.prey = null; for (const b of this.blobs) b.t = 0; for (const h of this.reach) if (h.t > 0) h.t = 0; this.lane2.visible = false; }
  end(dt, cam) { super.end(dt, cam); this.near = this.near || this.disc(0xd9c24a, 0xffffff); this.showDisc(this.near, this.on && this.state === 'split' && !this.did, this.x, this.z, 2.6, (this.st0 - this.st) / 1.35); }   /* how far the tearing reaches, as with every other guardian */
  gone() { super.gone(); if (this.near) this.near.visible = false; for (const b of this.blobs) { b.t = 0; b.o.visible = b.d.visible = false; } for (const h of this.reach) { h.t = 0; h.g.visible = h.d.visible = false; } this.lane2.visible = this.mound.visible = this.mark.visible = this.dug = false; this.prey = null; }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.split = 0; this.turn = 0; this.dug = false; this.prey = null; this.fed = 0; this.torn = 0; this.half = 1; this.name = 'Mother Mire'; if (this.E) this.E.U.uElV.value = 0; for (const o of this.out) o.visible = false; for (const b of this.blobs) b.t = 0; for (const h of this.reach) h.t = 0; }
  /* the last blow of the first half cannot also be the last of the fight, and while she tears open she hardly feels anything */
  hit(dmg, hx, hz, kb) { if (this.dug) return { dmg: 0, front: false, dead: false };   /* nobody can strike what is under the mud */ const edge = this.top * MIRE.turnAt; if (this.half === 1 && this.alive && this.hp - dmg <= edge) { if (this.hp < edge + 1) this.hp = edge + 1; dmg = Math.max(1, Math.round(this.hp - edge)); const r = super.hit(dmg, hx, hz, 0); this.tear(); return r; } if (this.state === 'split') dmg = Math.max(1, Math.min(Math.round(dmg * 0.2), Math.floor(this.hp) - 1)); return super.hit(dmg, hx, hz, kb); }
  tear() { this.half = 2; this.dug = false; this.prey = null; this.fed = 0; this.set('split', MIRE.burst); this.did = 0; this.v = 0; for (const b of this.blobs) b.t = 0; if (this.w && this.w.tell) this.w.tell('Something inside Mother Mire is tearing its way out!'); }
  step(dt, w) {
    if (!this.on) return; const { P, d, off } = this.tick(dt, w), s = this.state, two = this.half === 2, fx = Math.sin(this.face), fz = Math.cos(this.face); let go = 0; if (!two && this.alive && s !== 'rise' && this.hp < this.top * MIRE.turnAt) this.tear();   /* fire and poison can bring her there too */
    for (const b of this.blobs) if (b.t > 0 && (b.t -= dt) <= 0) { w.slam(b.x, b.z); w.cloud(b.x, b.z, MIRE.lobR, 0xc9c060); if (Math.hypot(P.x - b.x, P.z - b.z) < MIRE.lobR) w.hurt(MIRE.lob, b.x, b.z, 5); }
    for (const h of this.reach) if (h.t > 0) { const was = h.t; h.t -= dt; if (was > 1.1 && h.t <= 1.1) { w.puff(h.x, h.z, 0, 0, 6); if (w.snd) w.snd('slump', 1, h); if (this.alive && Math.hypot(P.x - h.x, P.z - h.z) < MIRE.grabR) w.hurt(MIRE.grab, h.x, h.z, 1); } }
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'split') { const u = this.st0 - this.st; if (!this.did && u > 1.35) { this.did = 1; this.torn = 0.001; if (w.thud) w.thud(this.x, this.z); w.puff(this.x - fx * 0.8, this.z - fz * 0.8, 0, 0, 9); if (w.gore) w.gore.pool(this.x - fx, this.z - fz, this.kind, 3); if (w.growl) w.growl(this); this.name = 'Mother Mire, Torn Open'; if (d < 2.6) w.hurt(4, this.x, this.z, 11); }
      if (this.st <= 0) { this.set('walk', 0); this.cd = 0.8; this.turn = 0; for (const sd of [1, -1]) w.summon('mud', this.x + fz * sd * 1.9, this.z - fx * sd * 1.9); w.tell('The drowned are loose! When she drops on all fours, step aside, and strike while she lies winded.'); } }
    else if (s === 'lift') { if (this.st <= 0) { this.set('slam', 0.5); this.done = false; } }
    else if (s === 'slam') { if (!this.done && this.q() > 0.22) { this.done = true; w.slam(this.x, this.z); if (d < MIRE.reach) w.hurt(MIRE.hit, this.x, this.z, 9); } if (this.st <= 0) { this.set('walk', 0); this.cd = two ? 1.35 : 1.7; } }
    else if (s === 'lob') { if (this.st <= 0) { this.set('walk', 0); this.cd = 1.9; } }
    else if (s === 'ready') { if (this.st > 0.4) this.face += clamp(off, -2.2 * dt, 2.2 * dt); this.long = this.far(w); if (this.st <= 0) { this.set('dive', MIRE.runFor); this.ran = 0; this.hitOnce = false; } }
    else if (s === 'dive') { go = MIRE.run; this.ran += Math.max(0, this.v) * dt; if (Math.random() < 0.5) w.puff(this.x - fx, this.z - fz, 0, 0, 1); if (!this.hitOnce && d < this.r + 0.45 && Math.abs((P.x - this.x) * fz - (P.z - this.z) * fx) < 1.15) { this.hitOnce = true; w.hurt(MIRE.crash, this.x, this.z, 10); } if (this.st <= 0 || this.ran >= this.long - 0.2) { this.set('daze', MIRE.tired); this.v *= 0.25; if (w.thud) w.thud(this.x + fx, this.z + fz); } }
    else if (s === 'daze') { if (this.st <= 0) { this.set('walk', 0); this.cd = 1; } }
    /* under the mud: she sinks, the mound runs after the hero, stops, and there she bursts up. Then she has no breath left */
    else if (s === 'drown') { if (Math.random() < 0.5) w.puff(this.x, this.z, 0, 0, 1); if (this.st <= 0) { this.dug = true; this.kx = this.kz = 0; this.set('under', MIRE.huntMax); w.cloud(this.x, this.z, 1.6, 0x6a5a34); } }
    else if (s === 'under') { this.face += clamp(off, -5 * dt, 5 * dt); go = MIRE.hunt; if (Math.random() < 0.35) w.puff(this.x, this.z, 0, 0, 1); if (this.st <= 0 || (this.st0 - this.st > MIRE.huntMin && d < 0.9)) { this.set('lurk', MIRE.lurk); this.v = 0; if (w.growl) w.growl(this); } }
    else if (s === 'lurk') { this.v = 0; if (this.st <= 0) { this.dug = false; this.face = Math.atan2(P.x - this.x, P.z - this.z); this.set('erupt', 0.7); w.slam(this.x, this.z); w.cloud(this.x, this.z, MIRE.eruptR, 0xc9c060); if (w.gore) w.gore.pool(this.x, this.z, this.kind, 2.4); if (d < MIRE.eruptR) w.hurt(MIRE.erupt, this.x, this.z, 10); } }
    else if (s === 'erupt') { if (this.st <= 0) this.set('daze', MIRE.spent); }
    /* her young: one Rot Ghoul is dragged home. Swallowed, it heals her; killed on the way, she chokes */
    else if (s === 'feed') { const m = this.prey; this.face += clamp(m ? turnTo(Math.atan2(m.x - this.x, m.z - this.z), this.face) : 0, -2.4 * dt, 2.4 * dt);
      if (!m) { this.set('walk', 0); this.cd = 1; }
      else if (!m.alive) { this.prey = null; this.set('daze', MIRE.choke); if (w.thud) w.thud(this.x, this.z); w.tell('Her young is dead and she chokes. Strike now!'); }
      else if (m.state !== 'rise') { const dx = this.x - m.x, dz = this.z - m.z, l = Math.hypot(dx, dz) || 1; m.reel = 0.3; m.cd = Math.max(m.cd, 0.8); if (m.state === 'lift') m.set('walk', 0); m.x += dx / l * MIRE.drag * dt; m.z += dz / l * MIRE.drag * dt; if (!this.calm && w.trail && Math.random() < 0.4) w.trail(m.x, 0.6, m.z, 0x9fe070);
        if (l < this.r + m.r + 0.45) { this.prey = null; w.puff(m.x, m.z, 0, 0, 8); if (w.snd) w.snd('slump', 1, m); if (w.gore) w.gore.pool(m.x, m.z, m.kind, 2); m.gone(); this.hp = Math.max(this.hp, Math.min(this.top * (two ? MIRE.turnAt : 1), this.hp + this.top * MIRE.heal)); w.cloud(this.x, this.z, 1.8, 0x9fe070); w.tell('Mother Mire swallowed a Rot Ghoul and heals. Kill the next one before it reaches her!'); this.set('walk', 0); this.cd = 1.4; } }
      if (this.state === 'feed' && this.st <= 0) { this.prey = null; this.set('walk', 0); this.cd = 1; } }
    else if (s === 'march') { if (this.st <= 0) { this.set('walk', 0); this.cd = 1.7; } }
    else if (s === 'cast') { if (this.st <= 0) { this.set('walk', 0); this.cd = 1.7; } }
    else {
      this.face += clamp(off, -1.6 * dt, 1.6 * dt); if (d > this.r + 0.9 && this.reel <= 0 && !w.calmDown) go = MIRE.walk * (two ? 1.25 : 1);
      if (!two && this.split < 1 && this.hp < this.top * 0.76) { this.split++; for (const sd of [1, -1]) w.summon('mud', this.x + Math.cos(this.face) * sd * 1.9, this.z - Math.sin(this.face) * sd * 1.9); w.tell('Mother Mire splits off Rot Ghouls!'); }
      if (!w.calmDown && this.cd <= 0) {
        const own = (two ? [0, 1, 0, 3, 0, 2] : [0, 2, 0, 1])[this.turn % (two ? 6 : 4)];   /* 1 the march, 2 under the mud, 3 her young; in the first half 1 is her young. Between them come the older attacks, always in the same order, so it can be learned */
        if (own === 2) { if (w.inView(this)) { this.set('drown', MIRE.drown); this.turn++; } }
        else if (own === (two ? 3 : 1) && this.fed < MIRE.meals) { if (w.inView(this)) { this.fed++; this.turn++; this.prey = w.young(this) || this.bears(w); this.set('feed', MIRE.feed); w.tell('Mother Mire calls her young home. Kill it before she swallows it!'); } }
        else if (two && own === 1) { if (w.inView(this)) { this.set('march', MIRE.march); this.turn++; const a = Math.atan2(P.x - this.x, P.z - this.z); this.row.forEach((h, i) => { const r = 2.1 + i * MIRE.step; h.x = this.x + Math.sin(a) * r; h.z = this.z + Math.cos(a) * r; h.t = h.t0 = Math.abs(h.x) > 10 || Math.abs(h.z) > 7 ? 0 : 1.1 + MIRE.rowT + i * MIRE.beat; }); } }
        else if (!two) {
          if (d < MIRE.near && this.turn % 4 === 0) { this.set('lift', MIRE.lift); this.turn++; }
          else if (w.inView(this)) { this.set('lob', 0.7); this.turn++; this.blobs.forEach((b, i) => { const a = Math.random() * PI * 2, r = i ? 1.6 + Math.random() * 2.2 : 0; b.x = clamp(P.x + Math.sin(a) * r, -9.5, 9.5); b.z = clamp(P.z + Math.cos(a) * r, -6.5, 6.5); b.t = b.t0 = MIRE.lobT + i * 0.22; b.x0 = this.x; b.z0 = this.z; }); }
        } else {   /* charge, hands, slam (or hands again from afar) */
          const k = this.turn % 6 === 0 ? 0 : this.turn % 6 === 2 ? 2 : 1; if (k === 0 && Math.abs(off) < 0.6 && w.inView(this)) { this.set('ready', MIRE.warn); this.long = this.far(w); this.turn++; }
          else if (k === 2 && d < MIRE.near + 0.3) { this.set('lift', MIRE.lift); this.turn++; }
          else if (k && w.inView(this)) { this.set('cast', 1.3); this.turn++; const a = Math.atan2(P.vx || 0, P.vz || 0), sp = Math.min(1.7, Math.hypot(P.vx || 0, P.vz || 0) * 0.45); this.grabs.forEach((h, i) => { const q = i ? 1.9 : 0, b = a + (i === 1 ? 1.9 : -1.9); h.x = clamp(P.x + Math.sin(a) * sp * (i ? 0.4 : 1) + Math.sin(b) * q, -9.5, 9.5); h.z = clamp(P.z + Math.cos(a) * sp * (i ? 0.4 : 1) + Math.cos(b) * q, -6.5, 6.5); h.t = h.t0 = 1.1 + MIRE.grabT + i * 0.3; }); }
        }
      }
    }
    this.v += (go - this.v) * (1 - Math.exp(-(s === 'dive' ? 14 : s === 'daze' ? 4 : 6) * dt)); this.go(dt, w, fx * this.v, fz * this.v);
  }
  /* no young left at a good distance: one more claws its way up, as far from her as the ring allows, and never on top of the hero */
  bears(w) { let at = null, best = -1; for (let i = 0; i < 12; i++) { const a = i * 0.524, x = clamp(this.x + Math.sin(a) * 7, -8.8, 8.8), z = clamp(this.z + Math.cos(a) * 7, -5.8, 5.8), r = Math.hypot(x - this.x, z - this.z), h = Math.hypot(x - w.P.x, z - w.P.z), v = Math.min(r, 7) - (h < 2 ? 4 : 0) - h * 0.15; if (!w.blocked(x, z, 0.7) && v > best) { best = v; at = [x, z]; } } return at && w.summon('mud', at[0], at[1]); }
  far(w) { const sx = Math.sin(this.face), sz = Math.cos(this.face), max = MIRE.run * MIRE.runFor; for (let d = 0.4; d < max; d += 0.2) if (w.blocked(this.x + sx * d, this.z + sz * d, 0.7)) return d; return max; }
  pose(dt, cam) {
    if (!this.on) return; super.pose(dt, cam); const s = this.state, t = this.age, q = this.q(), die = s === 'die', two = this.half === 2, live = this.calm ? 0.3 : 1; { const M = this.skin.morphTargetInfluences, wild = die ? Math.max(0, 1 - (this.st0 - this.st)) : s === 'split' ? 2.2 * Math.min(1, q * 3) : this.calm ? 0.3 : two ? 1.5 : 1, r = s === 'split' ? 4 : 1, beat = (p, k) => Math.max(0, Math.sin(t * k * r + p)) ** 3 + 0.25 * Math.sin(t * k * 3.7 + p); M[0] = wild * beat(0, 1.7); M[1] = wild * beat(2.4, 1.35); if (this.gut) this.gut.scale.set(1 + 0.03 * M[0], 1 + 0.02 * (M[0] + M[1]), 1 + 0.045 * M[1]); }   /* the drowned push at her skin, harder when they are about to come out */ const k = (MIRE.reach + 0.1) / (MUD.reach + 0.1); this.ring.scale.setScalar(k);
    this.root.scale.multiplyScalar(MIRE.size); this.bar.visible = false; { const under = s === 'under' || s === 'lurk', deep = s === 'drown' ? 1.8 * soft(q) * soft(q) : under ? 1.8 : s === 'erupt' ? 1.8 * (1 - soft(q * 4)) : 0; this.bod.position.y -= deep; if (under) this.root.visible = false;
      const M = this.mound; M.visible = under; if (under) { const g = s === 'lurk' ? 1 + 0.35 * q + (this.calm ? 0 : 0.06 * Math.sin(t * 40) * q) : soft(this.st0 - this.st > 0.3 ? 1 : (this.st0 - this.st) / 0.3); M.position.set(this.x, 0.02, this.z); M.rotation.y = this.face; M.scale.setScalar(g); M.dome.scale.set(1.05, 0.4 + (this.calm ? 0 : 0.05 * Math.sin(t * 13)), 1.35); M.arms.forEach((l, i) => { l.rotation.x = -0.5 + 0.35 * Math.sin(t * 6 + i * 2) * live; l.scale.setScalar(0.75); }); }
      this.showDisc(this.mark, s === 'lurk', this.x, this.z, MIRE.eruptR, q); } const e = (n, to, r) => this.e(n, to, r, dt);
    if (s === 'lob') { const a = Math.sin(q * PI); this.trunk.rotation.x -= 0.2 * a; this.jaw.rotation.x += 0.3 * a; this.arms.forEach((o, i) => { o.rotation.z = (i ? -1 : 1) * mix(o.rotation.z * (i ? -1 : 1), 2.2, a); }); }
    /* on all fours: down to charge, galloping, then flat out and winded */
    const low = e('low', s === 'ready' ? 0.85 : s === 'dive' ? 1 : s === 'daze' ? (this.st < 0.5 ? 0 : 1.12) : 0, s === 'daze' ? 7 : 9), hug = e('hug', s === 'split' ? (q < 0.5 ? 1 : 0) : 0, q < 0.5 ? 8 : 16), wide = e('wide2', (s === 'split' && q >= 0.5 && q < 0.88) || s === 'feed' || s === 'erupt' ? 1 : 0, 12), pull = e('pull', s === 'cast' || s === 'march' ? (q < 0.45 ? 1 : -0.6) : 0, 11);
    if (low > 0.002 || hug > 0.002 || wide > 0.002 || Math.abs(pull) > 0.002) { const g = s === 'dive' ? Math.sin(this.walk * 1.1) : 0, tired = s === 'daze' ? Math.sin(t * 5) * 0.05 * live : 0, sh = s === 'split' && !this.calm ? Math.sin(t * 43) * 0.035 * hug : 0;
      this.trunk.rotation.x += 0.92 * low + 0.55 * hug - 0.5 * wide + 0.42 * Math.max(0, pull) + 0.1 * g + tired; this.trunk.rotation.z += sh; this.head.rotation.x += -0.72 * low + 0.4 * hug - 0.45 * wide + (s === 'daze' ? 0.35 : 0) * low; this.jaw.rotation.x += 0.24 * low + 0.45 * wide + (s === 'daze' ? 0.12 * Math.sin(t * 7) * live : 0);
      this.bod.position.y -= 0.13 * low + 0.05 * hug; this.arms.forEach((o, i) => { const sd = i ? -1 : 1, f = s === 'dive' ? Math.sin(this.walk * 1.1 + i * 2.2) * 0.75 : s === 'ready' && i === 0 ? 0.3 * Math.max(0, Math.sin(q * 15)) : 0; o.rotation.x += -1.0 * low + f - 0.75 * hug - 0.2 * wide - 1.15 * Math.max(0, pull) - 0.9 * Math.min(0, pull) * -1; o.rotation.z += sd * (0.12 * low - 0.35 * hug + 1.25 * wide + 0.25 * Math.abs(pull)); o.low.rotation.x += -1.1 * hug - 0.3 * Math.max(0, pull) + 0.15 * low; });
      this.legs.forEach((o, i) => { const f = s === 'dive' ? Math.sin(this.walk * 1.1 + i * 2 + 1.5) * 0.55 : 0; o.rotation.x += -0.45 * low + f; o.low.rotation.x += 0.85 * low + Math.max(0, -f) * 0.6; }); }
    /* what has broken out of her */
    if (this.torn && !die) this.torn = Math.min(1, this.torn + dt * 1.5); this.out.forEach((o, i) => { const g = soft(this.torn * 1.8 - i * 0.13); o.visible = this.torn > 0 && g > 0.01; if (!o.visible) return; const Q = o.q, fury = s === 'dive' || s === 'ready' ? 1.6 : 1, w1 = Math.sin(t * 2.3 * fury + o.ph) * live, w2 = Math.sin(t * 3.1 * fury + o.ph * 2) * live; o.scale.setScalar(Q[5] * g); if (!die) o.rotation.set(Q[3] + 0.28 * w1 + (s === 'daze' ? 0.3 : 0), 0.5 * w2, Q[4] + 0.24 * w2); });
    if (this.E) { const U = this.E.U; U.uElC.value.copy(PALE); U.uElV.value = two && !die ? this.torn * (s === 'ready' || s === 'cast' || s === 'march' || s === 'feed' ? 1 : 0.55) : Math.max(0, U.uElV.value - dt * 0.4); }
    if (two && this.torn > 0.2) { const c = this.eyeM.color, b = Math.max(c.r, c.g, c.b); c.setRGB(b * 0.55, b, b * 0.42); }
    this.showLane(this.lane2, SIGNS.strips && s === 'ready', 2.3, this.long || 1, soft(q));
    for (const h of this.reach) { const on = h.t > 0, wait = on && h.t > 1.1, u = on ? 1.1 - h.t : 0; this.showDisc(h.d, wait, h.x, h.z, MIRE.grabR, wait ? 1 - (h.t - 1.1) / (h.t0 - 1.1) : 1); h.g.visible = on && h.t < 1.35; if (h.g.visible) { const up = wait ? 0.12 : Math.min(1, u / 0.12) * (1 - soft((u - 0.6) / 0.5)); h.g.position.set(h.x, -1.25 + 1.2 * up, h.z); h.g.children.forEach((o, i) => { const c = wait ? 0 : soft((u - 0.05) / 0.2); o.rotation.x = 0.1 + 0.5 * c + 0.12 * Math.sin(t * 11 + i * 2) * live; o.scale.setScalar(1.15); }); } }
    for (const b of this.blobs) { const on = b.t > 0, q = on ? 1 - b.t / b.t0 : 0; b.o.visible = on; this.showDisc(b.d, on, b.x, b.z, MIRE.lobR, q); if (on) b.o.position.set(mix(b.x0, b.x, q), 2.6 + Math.sin(q * PI) * 4 - 2.4 * q, mix(b.z0, b.z, q)); }
  }
}

/* the next three have their own files */
export { WARDEN, WickWarden } from './wardenboss.js';
export { BELL, Bellwright } from './bellboss.js';
export { EEL, SiltEel } from './eelboss.js';

export { DIM, Dimkeeper } from './dimboss.js';
export { BELLOWS, GreatBellows } from './bellowsboss.js';
export { WRIGHT, Threadwright } from './threadboss.js';
export { ASTRO, PaleAstronomer } from './astroboss.js';
export { PILGRIM, GlassPilgrim } from './pilgrimboss.js';
export { GloamTide, TIDE } from './tideboss.js';
