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
/* ---------- shared: a tall robed figure for the last three guardians, in different colours ---------- */
function robe3(cA, cB, headC, wide = 0.6) {
  const B = new Shape();
  B.grid(14, 18, (u, v) => { const a = v * PI * 2 + PI, w = mix(wide, wide * 0.45, soft(u)) * (1 + 0.06 * Math.sin(a * 7) * (1 - u)); return [Math.sin(a) * w, 0.05 + u * 2.0, Math.cos(a) * w * 0.9, lerp(cA, cB, u)]; }, true);
  B.ball(0, 2.25, 0, 0.27, 0.3, 0.27, () => headC.clone(), 7, 10);
  return B.done();
}
const freePoint = (w, x, z) => !w.blocked(x, z, 0.8) && !(Math.abs(x) > 8 && Math.abs(z) > 5);

export { ASTRO, PaleAstronomer } from './astroboss.js';
/* ---------- the Glass Pilgrim: fans of glass shards, a pane under you that bursts, and look-alikes with no flame inside ---------- */
export const PILGRIM = { r: 0.75, hp: 2900, walk: 1.4, fan: 5, spread: 0.6, fanWide: 0.5, fanLong: 8, fanWarn: 0.9, fanHit: 10, paneR: 1.6, paneWarn: 1.0, paneHit: 12, copyFor: 8 };
let pilKit = null;
export class GlassPilgrim extends Mob {
  constructor(scene, calm) {
    super(scene, calm, PILGRIM, 3.0, 0.25); pilKit = pilKit || robe3(C(0x4a8a90), C(0xb8e8e8), C(0xe8ffff), 0.5); this.boss = true; this.name = 'The Glass Pilgrim'; this.push = 0.03; this.m.metalness = 0.2;
    this.part(pilKit, this.bod); this.fire = new T.MeshBasicMaterial({ color: 0xffb040, toneMapped: false }); this.flame = this.part(this.kit.eye, this.bod, 0, 2.75, 0, this.fire); this.flame.scale.set(0.13, 0.24, 0.13);   // above the head, so it shows from every side
    this.copyM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.2, side: T.DoubleSide });
    this.copies = [0, 1].map(() => { const g = new T.Group(); g.visible = false; scene.add(g); const o = new T.Mesh(pilKit, this.copyM); g.add(o); return { g, x: 0, z: 0 }; });
    this.fanL = Array.from({ length: PILGRIM.fan }, () => this.lane(0xa8f0f0)); this.pane = this.disc(0xa8f0f0, 0xe0ffff);
  }
  quiet() { for (const L of this.fanL) L.visible = false; this.pane.visible = false; this.paneT = 0; this.copyT = 0; for (const c of this.copies) c.g.visible = false; }
  gone() { super.gone(); this.quiet(); }
  fell() { this.quiet(); }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.turn = 0; this.splits = 0; this.hits = 0; this.quiet(); }
  hit(dmg, hx, hz, kb) { const r = super.hit(dmg, hx, hz, kb); if (this.copyT > 0 && ++this.hits >= 3) this.shatter(); return r; }
  shatter() { if (this.copyT > 0 && this.w) for (const c of this.copies) this.w.cloud(c.x, c.z, 0.9, 0xa8f0f0); this.copyT = 0; }
  split(w) {   // step to a new spot and leave two look-alikes; only the real one has a flame inside
    const spots = []; for (let n = 0; n < 60 && spots.length < 3; n++) { const x = -8 + Math.random() * 16, z = -5.5 + Math.random() * 9; if (freePoint(w, x, z) && Math.hypot(x - w.P.x, z - w.P.z) > 3 && spots.every(q => Math.hypot(q[0] - x, q[1] - z) > 3.5)) spots.push([x, z]); }
    if (spots.length < 3) return; w.cloud(this.x, this.z, 1.2, 0xa8f0f0); [this.x, this.z] = spots[0]; this.kx = this.kz = 0; this.copies.forEach((c, i) => { [c.x, c.z] = spots[i + 1]; }); this.copyT = PILGRIM.copyFor; this.hits = 0; w.tell('The Glass Pilgrim splits! Only the real one has a flame inside.');
  }
  step(dt, w) {
    if (!this.on) return; this.w = w; const { P, d, off } = this.tick(dt, w), s = this.state, mad = this.hp < this.top * 0.4; let go = 0;
    if (w.calmDown) { this.paneT = 0; this.copyT = 0; }
    if (this.copyT > 0 && (this.copyT -= dt) <= 0) { this.copyT = 0.001; this.shatter(); }
    if (this.paneT > 0 && (this.paneT -= dt) <= 0) { w.cloud(this.paneX, this.paneZ, PILGRIM.paneR, 0xa8f0f0); w.slam(this.paneX, this.paneZ); if (Math.hypot(P.x - this.paneX, P.z - this.paneZ) < PILGRIM.paneR) w.hurt(PILGRIM.paneHit, this.paneX, this.paneZ, 4); }
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'fan') { if (this.st <= 0) { const rx = P.x - this.x, rz = P.z - this.z; w.slam(this.x, this.z); for (let i = 0; i < PILGRIM.fan; i++) { const a = this.face + (i - 2) * PILGRIM.spread / 2, fx = Math.sin(a), fz = Math.cos(a), along = rx * fx + rz * fz, side = Math.abs(rx * fz - rz * fx); if (along > 0.3 && along < PILGRIM.fanLong && side < PILGRIM.fanWide / 2 + 0.12) { w.hurt(PILGRIM.fanHit, this.x, this.z, 5); break; } } this.set('walk', 0); this.cd = mad ? 1.3 : 2.1; } }
    else if (s === 'cast') { if (this.st <= 0) { this.set('walk', 0); this.cd = mad ? 1.3 : 2.1; } }
    else {
      this.face += clamp(off, -2.4 * dt, 2.4 * dt); if (d > 3.4 && this.reel <= 0 && !w.calmDown) go = PILGRIM.walk;
      if (!w.calmDown && this.splits < 2 && this.hp < this.top * (this.splits ? 0.25 : 0.5)) { this.splits++; this.split(w); }
      else if (!w.calmDown && this.cd <= 0 && w.inView(this)) {
        if (this.turn++ % 2 === 0) { this.face += off; this.set('fan', PILGRIM.fanWarn); }
        else { this.paneX = P.x; this.paneZ = P.z; this.paneT = PILGRIM.paneWarn; this.set('cast', 0.7); } }
    }
    this.v += (go - this.v) * (1 - Math.exp(-6 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v);
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, e = (n, to, r) => this.e(n, to, r, dt), calm = this.calm;
    let sy = 1, rate = 10; if (s === 'rise') { sy = 0.05 + 0.95 * soft(q * 1.15); rate = 60; } if (s === 'die') sy = 1 - 0.1 * soft((1.5 - this.st) / 0.7);
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; this.bod.scale.set(1, e('sy', sy, rate), 1);
    this.flame.visible = s !== 'die'; this.fire.color.setRGB(1, 0.69, 0.25).multiplyScalar(calm ? 1 : 0.85 + 0.15 * Math.sin(t * 17));
    this.fanL.forEach((L, i) => { const on = s === 'fan'; L.visible = on; if (on) { L.position.set(this.x, 0, this.z); L.rotation.y = this.face + (i - 2) * PILGRIM.spread / 2; L.q.forEach((o, k) => { const l = Math.max(0.05, PILGRIM.fanLong * (k ? q : 1)); o.scale.set(PILGRIM.fanWide, l, 1); o.position.z = l / 2; }); } });
    this.showDisc(this.pane, this.paneT > 0, this.paneX || 0, this.paneZ || 0, PILGRIM.paneR, 1 - this.paneT / PILGRIM.paneWarn);
    const P = this.w && this.w.P; for (const c of this.copies) { c.g.visible = this.copyT > 0 && s !== 'die'; if (c.g.visible) { c.g.position.set(c.x, 0, c.z); c.g.rotation.y = P ? Math.atan2(P.x - c.x, P.z - c.z) : 0; c.g.scale.setScalar(1.15); } }
    this.end(dt, cam); this.bar.visible = false; this.root.scale.multiplyScalar(1.15);
  }
}

/* ---------- the Gloam Tide: one side of the hall goes dark, so cross the line into the light. Rings of dark water with one gap each ---------- */
export const TIDE = { r: 1.0, hp: 3200, walk: 1.0, darkWarn: 2.0, darkHit: 14, darkGap: 1.2, ringGo: 3.2, ringGap: 1.4, ringWait: 1.6, ringThick: 0.2, ringHit: 11, ringFar: 13, safeR: 1.5 };
let tideKit = null;
export class GloamTide extends Mob {
  constructor(scene, calm) {
    super(scene, calm, TIDE, 3.2, 0.4); tideKit = tideKit || robe3(C(0x0c1420), C(0x2a4a68), C(0x9fd0e8), 0.85); this.boss = true; this.name = 'The Gloam Tide'; this.push = 0.03;
    this.part(tideKit, this.bod); this.bod.add(horror(T, { key: 'tide', geo: tideKit, maw: { y: 2.17, w: 0.11, h: 0.08, n: 5, fang: 0.07, full: true }, horns: [[0.13, 2.4, 0, 0.45, 0.05, -0.2, -0.75], [-0.13, 2.4, 0, 0.45, 0.05, -0.2, 0.75]] })); this.eyeM = new T.MeshBasicMaterial({ color: 0x9fd0e8, toneMapped: false }); for (const x of [1, -1]) this.part(this.kit.eye, this.bod, x * 0.1, 2.28, 0.24, this.eyeM).scale.set(0.04, 0.03, 0.03);
    this.dark = [0, 1].map(() => ({ L: this.lane(0x1a2a50), t: 0, v: true, c: 0, sd: 1 })); for (const D of this.dark) { D.L.q[0].material.opacity = 0.5; D.L.q[1].material.opacity = 0.5; D.L.q[1].material.color.setHex(0x6a4ad0); }
    const rg = new T.RingGeometry(0.9, 1, 64, 1, TIDE.ringGap / 2, PI * 2 - TIDE.ringGap);
    this.rings = [0, 1].map(() => { const o = new T.Mesh(rg, new T.MeshBasicMaterial({ color: 0x4a7ad0, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, side: T.DoubleSide })); o.rotation.x = -PI / 2; o.position.y = 0.07; o.renderOrder = 4; o.visible = false; scene.add(o); return { o, r: 0, a: 0, wait: 0, on: false, x: 0, z: 0, done: false }; });
  }
  quiet() { for (const D of this.dark) { D.t = 0; D.wait = 0; D.L.visible = false; } for (const R of this.rings) { R.on = false; R.wait = 0; R.o.visible = false; } }
  gone() { super.gone(); this.quiet(); }
  fell() { this.quiet(); }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.turn = 0; this.called = false; this.quiet(); }
  setDark(D, v, P, wait) { D.v = v; const p = v ? P.x : P.z; D.sd = Math.sign(p) || 1; D.c = p - D.sd * 1.5; D.wait = wait; D.t = 0; }   // the line is always 1.5 toward the middle of the hall, so the light side is never a sliver
  step(dt, w) {
    if (!this.on) return; const { P, d, off } = this.tick(dt, w), s = this.state, mad = this.hp < this.top * 0.35; let go = 0;
    if (w.calmDown) this.quiet();
    for (const D of this.dark) { if (D.wait > 0 && (D.wait -= dt) <= 0) D.t = TIDE.darkWarn; else if (D.t > 0 && (D.t -= dt) <= 0) { w.slam(P.x, P.z); if (((D.v ? P.x : P.z) - D.c) * D.sd > 0) w.hurt(TIDE.darkHit, P.x + (D.v ? D.sd : 0), P.z + (D.v ? 0 : D.sd), 3); } }
    for (const R of this.rings) { if (R.wait > 0 && (R.wait -= dt) <= 0) { R.on = true; R.r = 0.6; R.done = false; R.x = this.x; R.z = this.z; }
      if (R.on) { R.r += TIDE.ringGo * dt; const hd = Math.hypot(P.x - R.x, P.z - R.z); if (!R.done && R.r > TIDE.safeR + 0.9 && Math.abs(hd - R.r * 0.95) < TIDE.ringThick) { let a = Math.atan2(P.x - R.x, P.z - R.z) - R.a; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) > TIDE.ringGap / 2 + 0.04) { if (w.hurt(TIDE.ringHit, R.x, R.z, 4)) R.done = true; } } if (R.r > TIDE.ringFar) R.on = false; } }
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'cast') { if (this.st <= 0) { this.set('walk', 0); this.cd = mad ? 2.2 : 2.8; } }
    else {
      this.face += clamp(off, -2 * dt, 2 * dt); if (d > 3.6 && this.reel <= 0 && !w.calmDown) go = TIDE.walk;
      if (!this.called && this.hp < this.top * 0.5) { this.called = true; for (const sd of [1, -1]) w.summon('soot', this.x + sd * 2.5, this.z + 1); w.tell('The Gloam Tide calls its Ashwings!'); }
      if (!w.calmDown && this.cd <= 0 && w.inView(this) && this.dark.every(D => D.t <= 0 && D.wait <= 0) && this.rings.every(R => !R.on && R.wait <= 0)) {
        if (this.turn++ % 2 === 0) { this.setDark(this.dark[0], true, P, 0.01); if (mad) this.setDark(this.dark[1], false, P, TIDE.darkGap); w.tell('The dark is coming. Cross the line into the light!'); }
        else { const a0 = Math.atan2(P.x - this.x, P.z - this.z) + (Math.random() - 0.5) * 1.6; this.rings.forEach((R, i) => { R.a = a0 + (i ? (Math.random() - 0.5) * 0.5 : 0); R.wait = 0.6 + i * TIDE.ringWait; }); if (this.turn < 4) w.tell('Rings of dark water! Walk through the gap, or dash through.'); }
        this.set('cast', 0.9); }
    }
    this.v += (go - this.v) * (1 - Math.exp(-6 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v);
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, e = (n, to, r) => this.e(n, to, r, dt), calm = this.calm;
    let sy = 1, rate = 10; if (s === 'rise') { sy = 0.05 + 0.95 * soft(q * 1.15); rate = 60; } if (s === 'die') sy = 1 - 0.1 * soft((1.5 - this.st) / 0.7);
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; const sw = calm ? 1 : 1 + Math.sin(t * 1.6) * 0.04; this.bod.scale.set(sw, e('sy', sy, rate), sw);
    this.eyeM.color.setRGB(0.62, 0.82, 0.91).multiplyScalar(s === 'die' ? 0 : 1);
    for (const D of this.dark) { const on = D.t > 0; D.L.visible = on; if (on) { const half = D.v ? 11 : 8, lo = D.sd > 0 ? D.c : -half, hi = D.sd > 0 ? half : D.c, wd = Math.max(0.1, hi - lo), mid = (lo + hi) / 2, len = D.v ? 16 : 22, f = 1 - D.t / TIDE.darkWarn; D.L.position.set(D.v ? mid : -11, 0, D.v ? -8 : mid); D.L.rotation.y = D.v ? 0 : PI / 2; D.L.q.forEach((o, k) => { o.scale.set(wd, len, 1); o.position.z = len / 2; }); D.L.q[1].material.opacity = 0.05 + 0.45 * f * f; } }
    for (const R of this.rings) { R.o.visible = R.on; if (R.on) { R.o.position.set(R.x, 0.07, R.z); R.o.scale.setScalar(R.r); R.o.rotation.z = R.a - PI / 2; R.o.material.opacity = 0.85 * Math.min(1, (TIDE.ringFar - R.r) / 2); } }
    this.end(dt, cam); this.bar.visible = false; this.root.scale.multiplyScalar(1.25);
  }
}
