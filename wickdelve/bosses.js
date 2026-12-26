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
import { Shape, C, lerp, turnTo } from './monster.js';
import { Mob, Mudling, MUD } from './monsters2.js';
import { SKINS } from './skins.js';
import { place } from './bodies.js';
let ringGeo = null;
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

export const MIRE = { r: 1.1, hp: 820, walk: 0.95, near: 2.7, reach: 3.1, lift: 1.05, hit: 16, lob: 12, lobR: 1.35, lobT: 1.2, size: 2.05,
  turnAt: 0.5, burst: 2.7, warn: 1.15, run: 7.4, runFor: 0.95, crash: 15, tired: 1.9, grab: 11, grabR: 1.15, grabT: 1.05 };
const PALE = new T.Color(0.42, 1, 0.3);
let mireKit = null;
/* Two halves. First the old midwife: slams, lobbed mud, Rot Ghouls. At half her life the drowned inside her break out through her back: she takes on their arms,
   goes down on all fours to charge along a marked lane, and calls hands up out of the mud where you stand. After every charge she lies winded. */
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
    this.lane2 = this.lane(0xd8e070); this.wants = SKINS.mire; this.reskin();
  }
  /* her sculpted body: the drowned that break out of her stay, and her belly has a joint of its own, for the ones that push at it */
  more(H) { this.gut = place(new T.Group(), H, 'gut', 'trunk'); this.trunk.add(this.gut); this.own = { gut: this.gut }; }
  fit(H, B) { for (const o of this.out) o.removeFromParent(); this.skin = { morphTargetInfluences: [0, 0] }; super.fit(H, B); for (const o of this.out) { const q = o.q = o.q.slice(); q[0] *= 1.25; q[2] *= 1.2; q[5] *= 1.25; o.position.set(q[0], q[1], q[2]); this.trunk.add(o); } }   /* her new hide is thicker: they reach further out */
  fell() { for (const b of this.blobs) b.t = 0; for (const h of this.grabs) if (h.t > 0) h.t = 0; this.lane2.visible = false; }
  end(dt, cam) { super.end(dt, cam); this.near = this.near || this.disc(0xd9c24a, 0xffffff); this.showDisc(this.near, this.on && this.state === 'split' && !this.did, this.x, this.z, 2.6, (this.st0 - this.st) / 1.35); }   /* how far the tearing reaches, as with every other guardian */
  gone() { super.gone(); if (this.near) this.near.visible = false; for (const b of this.blobs) { b.t = 0; b.o.visible = b.d.visible = false; } for (const h of this.grabs) { h.t = 0; h.g.visible = h.d.visible = false; } this.lane2.visible = false; }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.split = 0; this.turn = 0; this.torn = 0; this.half = 1; this.name = 'Mother Mire'; if (this.E) this.E.U.uElV.value = 0; for (const o of this.out) o.visible = false; for (const b of this.blobs) b.t = 0; for (const h of this.grabs) h.t = 0; }
  /* the last blow of the first half cannot also be the last of the fight, and while she tears open she hardly feels anything */
  hit(dmg, hx, hz, kb) { const edge = this.top * MIRE.turnAt; if (this.half === 1 && this.alive && this.hp - dmg <= edge) { if (this.hp < edge + 1) this.hp = edge + 1; dmg = Math.max(1, Math.round(this.hp - edge)); const r = super.hit(dmg, hx, hz, 0); this.tear(); return r; } if (this.state === 'split') dmg = Math.max(1, Math.min(Math.round(dmg * 0.2), Math.floor(this.hp) - 1)); return super.hit(dmg, hx, hz, kb); }
  tear() { this.half = 2; this.set('split', MIRE.burst); this.did = 0; this.v = 0; for (const b of this.blobs) b.t = 0; if (this.w && this.w.tell) this.w.tell('Something inside Mother Mire is tearing its way out!'); }
  step(dt, w) {
    if (!this.on) return; const { P, d, off } = this.tick(dt, w), s = this.state, two = this.half === 2, fx = Math.sin(this.face), fz = Math.cos(this.face); let go = 0; if (!two && this.alive && s !== 'rise' && this.hp < this.top * MIRE.turnAt) this.tear();   /* fire and poison can bring her there too */
    for (const b of this.blobs) if (b.t > 0 && (b.t -= dt) <= 0) { w.slam(b.x, b.z); w.cloud(b.x, b.z, MIRE.lobR, 0xc9c060); if (Math.hypot(P.x - b.x, P.z - b.z) < MIRE.lobR) w.hurt(MIRE.lob, b.x, b.z, 5); }
    for (const h of this.grabs) if (h.t > 0) { const was = h.t; h.t -= dt; if (was > 1.1 && h.t <= 1.1) { w.puff(h.x, h.z, 0, 0, 6); if (w.snd) w.snd('slump', 1, h); if (this.alive && Math.hypot(P.x - h.x, P.z - h.z) < MIRE.grabR) w.hurt(MIRE.grab, h.x, h.z, 1); } }
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'split') { const u = this.st0 - this.st; if (!this.did && u > 1.35) { this.did = 1; this.torn = 0.001; if (w.thud) w.thud(this.x, this.z); w.puff(this.x - fx * 0.8, this.z - fz * 0.8, 0, 0, 9); if (w.gore) w.gore.pool(this.x - fx, this.z - fz, this.kind, 3); if (w.growl) w.growl(this); this.name = 'Mother Mire, Torn Open'; if (d < 2.6) w.hurt(4, this.x, this.z, 11); }
      if (this.st <= 0) { this.set('walk', 0); this.cd = 0.8; this.turn = 0; for (const sd of [1, -1]) w.summon('mud', this.x + fz * sd * 1.9, this.z - fx * sd * 1.9); w.tell('The drowned are loose! Step off the marked lane, and strike while she lies winded.'); } }
    else if (s === 'lift') { if (this.st <= 0) { this.set('slam', 0.5); this.done = false; } }
    else if (s === 'slam') { if (!this.done && this.q() > 0.22) { this.done = true; w.slam(this.x, this.z); if (d < MIRE.reach) w.hurt(MIRE.hit, this.x, this.z, 9); } if (this.st <= 0) { this.set('walk', 0); this.cd = two ? 1.35 : 1.7; } }
    else if (s === 'lob') { if (this.st <= 0) { this.set('walk', 0); this.cd = 1.9; } }
    else if (s === 'ready') { if (this.st > 0.4) this.face += clamp(off, -2.2 * dt, 2.2 * dt); this.long = this.far(w); if (this.st <= 0) { this.set('dive', MIRE.runFor); this.ran = 0; this.hitOnce = false; } }
    else if (s === 'dive') { go = MIRE.run; this.ran += Math.max(0, this.v) * dt; if (Math.random() < 0.5) w.puff(this.x - fx, this.z - fz, 0, 0, 1); if (!this.hitOnce && d < this.r + 0.45 && Math.abs((P.x - this.x) * fz - (P.z - this.z) * fx) < 1.15) { this.hitOnce = true; w.hurt(MIRE.crash, this.x, this.z, 10); } if (this.st <= 0 || this.ran >= this.long - 0.2) { this.set('daze', MIRE.tired); this.v *= 0.25; if (w.thud) w.thud(this.x + fx, this.z + fz); } }
    else if (s === 'daze') { if (this.st <= 0) { this.set('walk', 0); this.cd = 1; } }
    else if (s === 'cast') { if (this.st <= 0) { this.set('walk', 0); this.cd = 1.7; } }
    else {
      this.face += clamp(off, -1.6 * dt, 1.6 * dt); if (d > this.r + 0.9 && this.reel <= 0 && !w.calmDown) go = MIRE.walk * (two ? 1.25 : 1);
      if (!two && this.split < 1 && this.hp < this.top * 0.76) { this.split++; for (const sd of [1, -1]) w.summon('mud', this.x + Math.cos(this.face) * sd * 1.9, this.z - Math.sin(this.face) * sd * 1.9); w.tell('Mother Mire splits off Rot Ghouls!'); }
      if (!w.calmDown && this.cd <= 0) {
        if (!two) {
          if (d < MIRE.near && this.turn % 2 === 0) { this.set('lift', MIRE.lift); this.turn++; }
          else if (w.inView(this)) { this.set('lob', 0.7); this.turn++; this.blobs.forEach((b, i) => { const a = Math.random() * PI * 2, r = i ? 1.6 + Math.random() * 2.2 : 0; b.x = clamp(P.x + Math.sin(a) * r, -9.5, 9.5); b.z = clamp(P.z + Math.cos(a) * r, -6.5, 6.5); b.t = b.t0 = MIRE.lobT + i * 0.22; b.x0 = this.x; b.z0 = this.z; }); }
        } else {   /* charge, hands, slam (or hands again from afar): always in that order, so it can be learned */
          const k = this.turn % 3; if (k === 0 && Math.abs(off) < 0.6 && w.inView(this)) { this.set('ready', MIRE.warn); this.long = this.far(w); this.turn++; }
          else if (k === 2 && d < MIRE.near + 0.3) { this.set('lift', MIRE.lift); this.turn++; }
          else if (k && w.inView(this)) { this.set('cast', 1.3); this.turn++; const a = Math.atan2(P.vx || 0, P.vz || 0), sp = Math.min(1.7, Math.hypot(P.vx || 0, P.vz || 0) * 0.45); this.grabs.forEach((h, i) => { const q = i ? 1.9 : 0, b = a + (i === 1 ? 1.9 : -1.9); h.x = clamp(P.x + Math.sin(a) * sp * (i ? 0.4 : 1) + Math.sin(b) * q, -9.5, 9.5); h.z = clamp(P.z + Math.cos(a) * sp * (i ? 0.4 : 1) + Math.cos(b) * q, -6.5, 6.5); h.t = h.t0 = 1.1 + MIRE.grabT + i * 0.3; }); }
        }
      }
    }
    this.v += (go - this.v) * (1 - Math.exp(-(s === 'dive' ? 14 : s === 'daze' ? 4 : 6) * dt)); this.go(dt, w, fx * this.v, fz * this.v);
  }
  far(w) { const sx = Math.sin(this.face), sz = Math.cos(this.face), max = MIRE.run * MIRE.runFor; for (let d = 0.4; d < max; d += 0.2) if (w.blocked(this.x + sx * d, this.z + sz * d, 0.7)) return d; return max; }
  pose(dt, cam) {
    if (!this.on) return; super.pose(dt, cam); const s = this.state, t = this.age, q = this.q(), die = s === 'die', two = this.half === 2, live = this.calm ? 0.3 : 1; { const M = this.skin.morphTargetInfluences, wild = die ? Math.max(0, 1 - (this.st0 - this.st)) : s === 'split' ? 2.2 * Math.min(1, q * 3) : this.calm ? 0.3 : two ? 1.5 : 1, r = s === 'split' ? 4 : 1, beat = (p, k) => Math.max(0, Math.sin(t * k * r + p)) ** 3 + 0.25 * Math.sin(t * k * 3.7 + p); M[0] = wild * beat(0, 1.7); M[1] = wild * beat(2.4, 1.35); if (this.gut) this.gut.scale.set(1 + 0.03 * M[0], 1 + 0.02 * (M[0] + M[1]), 1 + 0.045 * M[1]); }   /* the drowned push at her skin, harder when they are about to come out */ const k = (MIRE.reach + 0.1) / (MUD.reach + 0.1); this.ring.scale.setScalar(k);
    this.root.scale.multiplyScalar(MIRE.size); this.bar.visible = false; const e = (n, to, r) => this.e(n, to, r, dt);
    if (s === 'lob') { const a = Math.sin(q * PI); this.trunk.rotation.x -= 0.2 * a; this.jaw.rotation.x += 0.3 * a; this.arms.forEach((o, i) => { o.rotation.z = (i ? -1 : 1) * mix(o.rotation.z * (i ? -1 : 1), 2.2, a); }); }
    /* on all fours: down to charge, galloping, then flat out and winded */
    const low = e('low', s === 'ready' ? 0.85 : s === 'dive' ? 1 : s === 'daze' ? (this.st < 0.5 ? 0 : 1.12) : 0, s === 'daze' ? 7 : 9), hug = e('hug', s === 'split' ? (q < 0.5 ? 1 : 0) : 0, q < 0.5 ? 8 : 16), wide = e('wide2', s === 'split' && q >= 0.5 && q < 0.88 ? 1 : 0, 12), pull = e('pull', s === 'cast' ? (q < 0.45 ? 1 : -0.6) : 0, 11);
    if (low > 0.002 || hug > 0.002 || wide > 0.002 || Math.abs(pull) > 0.002) { const g = s === 'dive' ? Math.sin(this.walk * 1.1) : 0, tired = s === 'daze' ? Math.sin(t * 5) * 0.05 * live : 0, sh = s === 'split' && !this.calm ? Math.sin(t * 43) * 0.035 * hug : 0;
      this.trunk.rotation.x += 0.92 * low + 0.55 * hug - 0.5 * wide + 0.42 * Math.max(0, pull) + 0.1 * g + tired; this.trunk.rotation.z += sh; this.head.rotation.x += -0.72 * low + 0.4 * hug - 0.45 * wide + (s === 'daze' ? 0.35 : 0) * low; this.jaw.rotation.x += 0.24 * low + 0.45 * wide + (s === 'daze' ? 0.12 * Math.sin(t * 7) * live : 0);
      this.bod.position.y -= 0.13 * low + 0.05 * hug; this.arms.forEach((o, i) => { const sd = i ? -1 : 1, f = s === 'dive' ? Math.sin(this.walk * 1.1 + i * 2.2) * 0.75 : s === 'ready' && i === 0 ? 0.3 * Math.max(0, Math.sin(q * 15)) : 0; o.rotation.x += -1.0 * low + f - 0.75 * hug - 0.2 * wide - 1.15 * Math.max(0, pull) - 0.9 * Math.min(0, pull) * -1; o.rotation.z += sd * (0.12 * low - 0.35 * hug + 1.25 * wide + 0.25 * Math.abs(pull)); o.low.rotation.x += -1.1 * hug - 0.3 * Math.max(0, pull) + 0.15 * low; });
      this.legs.forEach((o, i) => { const f = s === 'dive' ? Math.sin(this.walk * 1.1 + i * 2 + 1.5) * 0.55 : 0; o.rotation.x += -0.45 * low + f; o.low.rotation.x += 0.85 * low + Math.max(0, -f) * 0.6; }); }
    /* what has broken out of her */
    if (this.torn && !die) this.torn = Math.min(1, this.torn + dt * 1.5); this.out.forEach((o, i) => { const g = soft(this.torn * 1.8 - i * 0.13); o.visible = this.torn > 0 && g > 0.01; if (!o.visible) return; const Q = o.q, fury = s === 'dive' || s === 'ready' ? 1.6 : 1, w1 = Math.sin(t * 2.3 * fury + o.ph) * live, w2 = Math.sin(t * 3.1 * fury + o.ph * 2) * live; o.scale.setScalar(Q[5] * g); if (!die) o.rotation.set(Q[3] + 0.28 * w1 + (s === 'daze' ? 0.3 : 0), 0.5 * w2, Q[4] + 0.24 * w2); });
    if (this.E) { const U = this.E.U; U.uElC.value.copy(PALE); U.uElV.value = two && !die ? this.torn * (s === 'ready' || s === 'cast' ? 1 : 0.55) : Math.max(0, U.uElV.value - dt * 0.4); }
    if (two && this.torn > 0.2) { const c = this.eyeM.color, b = Math.max(c.r, c.g, c.b); c.setRGB(b * 0.55, b, b * 0.42); }
    this.showLane(this.lane2, s === 'ready', 2.3, this.long || 1, soft(q));
    for (const h of this.grabs) { const on = h.t > 0, wait = on && h.t > 1.1, u = on ? 1.1 - h.t : 0; this.showDisc(h.d, wait, h.x, h.z, MIRE.grabR, wait ? 1 - (h.t - 1.1) / (h.t0 - 1.1) : 1); h.g.visible = on && h.t < 1.35; if (h.g.visible) { const up = wait ? 0.12 : Math.min(1, u / 0.12) * (1 - soft((u - 0.6) / 0.5)); h.g.position.set(h.x, -1.25 + 1.2 * up, h.z); h.g.children.forEach((o, i) => { const c = wait ? 0 : soft((u - 0.05) / 0.2); o.rotation.x = 0.1 + 0.5 * c + 0.12 * Math.sin(t * 11 + i * 2) * live; o.scale.setScalar(1.15); }); } }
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
