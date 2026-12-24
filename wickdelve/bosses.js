/* The guardians: one waits on every fifth floor. Each faces +z, like the hero.
   Mother Mire: a huge Mudling. Lobs mud at marked circles, slams a wide ring, and splits off Rot Ghouls as she weakens.
   Wick Warden: a lantern-headed keeper. Spinning fire spokes (right next to it is safe), ember rings to dash through, and a warned charge.
   Rules are in step(), movement of the parts is in pose(). */
import * as T from './three.module.min.js';
import { horror } from './gore.js';
import { mireShapes, PIVOT as MPIV, EYES as MEYES } from './mire.js';
import { SKIN as MIRESKIN } from './mire-skin.js';
import { picture } from './sculpt.js';
import { Shape, C, lerp, turnTo } from './monster.js';
import { Mob, Mudling, MUD } from './monsters2.js';
let ringGeo = null;
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

export const MIRE = { r: 1.1, hp: 820, walk: 0.95, near: 2.7, reach: 3.1, lift: 1.05, hit: 16, lob: 12, lobR: 1.35, lobT: 1.2, size: 2.05 };
let mireKit = null;
export class MotherMire extends Mudling {   /* shaped in mire.js */
  constructor(scene, calm) {
    mireKit = mireKit || { shape: mireShapes(), map: picture(MIRESKIN), ring: new T.CircleGeometry(1, 48) }; super(scene, calm, { kit: mireKit, hip: MPIV.body[1], eye: MEYES[0], ball: 1.5, tone: 1.15 }); this.spec = MIRE; this.r = MIRE.r; this.boss = true; this.name = 'Mother Mire'; this.push = 0.04; this.glow = 0.03; this.m.roughness = 0.52; this.m.color.multiply(C(0xd6f2c4));
    this.part(this.kit.eye, this.head, MEYES[2][0], MEYES[2][1], MEYES[2][2], this.eyeM).scale.set(0.029, 0.018, 0.013);   // a third eye
    this.skin = null; this.trunk.traverse(o => { if (o.morphTargetInfluences) this.skin = o; });
    const mud = new T.MeshStandardMaterial({ color: 0x241d0f, roughness: 0.35 });
    this.blobs = [0, 1, 2].map(() => { const o = new T.Mesh(this.kit.eye, mud); o.scale.setScalar(0.3); o.visible = false; scene.add(o); return { o, d: this.disc(0xd9c24a, 0xe8d870), t: 0 }; });
  }
  fell() { for (const b of this.blobs) b.t = 0; }
  gone() { super.gone(); for (const b of this.blobs) { b.t = 0; b.o.visible = b.d.visible = false; } }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.split = 0; this.turn = 0; for (const b of this.blobs) b.t = 0; }
  step(dt, w) {
    if (!this.on) return; const { P, d, off } = this.tick(dt, w), s = this.state, mad = this.hp < this.top * 0.34; let go = 0;
    for (const b of this.blobs) if (b.t > 0 && (b.t -= dt) <= 0) { w.slam(b.x, b.z); w.cloud(b.x, b.z, MIRE.lobR, 0xc9c060); if (Math.hypot(P.x - b.x, P.z - b.z) < MIRE.lobR) w.hurt(MIRE.lob, b.x, b.z, 5); }
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'lift') { if (this.st <= 0) { this.set('slam', 0.5); this.done = false; } }
    else if (s === 'slam') { if (!this.done && this.q() > 0.22) { this.done = true; w.slam(this.x, this.z); if (d < MIRE.reach) w.hurt(MIRE.hit, this.x, this.z, 9); } if (this.st <= 0) { this.set('walk', 0); this.cd = mad ? 1 : 1.7; } }
    else if (s === 'lob') { if (this.st <= 0) { this.set('walk', 0); this.cd = mad ? 1.1 : 1.9; } }
    else {
      this.face += clamp(off, -1.6 * dt, 1.6 * dt); if (d > this.r + 0.9 && this.reel <= 0 && !w.calmDown) go = MIRE.walk * (mad ? 1.35 : 1);
      const part = this.hp / this.top; if (this.split < 2 && part < (this.split ? 0.34 : 0.67)) { this.split++; for (const sd of [1, -1]) w.summon('mud', this.x + Math.cos(this.face) * sd * 1.9, this.z - Math.sin(this.face) * sd * 1.9); w.tell(this.split > 1 ? 'Mother Mire is furious!' : 'Mother Mire splits off Rot Ghouls!'); }
      if (!w.calmDown && this.cd <= 0) {
        if (d < MIRE.near && this.turn % 2 === 0) { this.set('lift', MIRE.lift); this.turn++; }
        else if (w.inView(this)) { this.set('lob', 0.7); this.turn++; this.blobs.forEach((b, i) => { const a = Math.random() * PI * 2, r = i ? 1.6 + Math.random() * 2.2 : 0; b.x = clamp(P.x + Math.sin(a) * r, -9.5, 9.5); b.z = clamp(P.z + Math.cos(a) * r, -6.5, 6.5); b.t = b.t0 = MIRE.lobT + i * 0.22; b.x0 = this.x; b.z0 = this.z; }); }
      }
    }
    this.v += (go - this.v) * (1 - Math.exp(-6 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v);
  }
  pose(dt, cam) {
    if (!this.on) return; super.pose(dt, cam); { const t = this.age, M = this.skin.morphTargetInfluences, wild = this.state === 'die' ? Math.max(0, 1 - (this.st0 - this.st)) : this.calm ? 0.3 : this.hp < this.top * 0.34 ? 1.5 : 1, beat = (p, r) => Math.max(0, Math.sin(t * r + p)) ** 3 + 0.25 * Math.sin(t * r * 3.7 + p); M[0] = wild * beat(0, 1.7); M[1] = wild * beat(2.4, 1.35); }   /* the drowned push at her skin, harder when she is furious */ const k = (MIRE.reach + 0.1) / (MUD.reach + 0.1); this.ring.scale.setScalar(k);
    this.root.scale.multiplyScalar(MIRE.size); this.bar.visible = false;
    if (this.state === 'lob') { const a = Math.sin(this.q() * PI); this.trunk.rotation.x -= 0.2 * a; this.jaw.rotation.x += 0.3 * a; this.arms.forEach((o, i) => { o.rotation.z = (i ? -1 : 1) * mix(o.rotation.z * (i ? -1 : 1), 2.2, a); }); }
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
