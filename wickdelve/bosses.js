/* The guardians: one waits on every fifth floor. Each faces +z, like the hero.
   Mother Mire: a huge Mudling. Lobs mud at marked circles, slams a wide ring, and splits off Rot Ghouls as she weakens.
   Wick Warden: a lantern-headed keeper. Spinning fire spokes (right next to it is safe), ember rings to dash through, and a warned charge.
   Rules are in step(), movement of the parts is in pose(). */
import * as T from './three.module.min.js';
import { horror } from './gore.js';
import { Shape, C, lerp, turnTo } from './monster.js';
import { Mob, Mudling, MUD } from './monsters2.js';
let ringGeo = null;
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

export const MIRE = { r: 1.1, hp: 820, walk: 0.95, near: 2.7, reach: 3.1, lift: 1.05, hit: 16, lob: 12, lobR: 1.35, lobT: 1.2, size: 2.05 };
export class MotherMire extends Mudling {
  constructor(scene, calm) {
    super(scene, calm); this.spec = MIRE; this.r = MIRE.r; this.boss = true; this.name = 'Mother Mire'; this.push = 0.04; this.m.color.set(0xa9cf7a); this.glow = 0.05;
    this.part(this.kit.eye, this.bod, 0, 1.3, 0.25, this.eyeM).scale.set(0.06, 0.065, 0.05);   // a third eye
    const mud = new T.MeshStandardMaterial({ color: 0x6f7a3c, roughness: 0.9 });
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
    if (!this.on) return; super.pose(dt, cam); const k = (MIRE.reach + 0.1) / (MUD.reach + 0.1); this.ring.scale.setScalar(k);
    this.root.scale.multiplyScalar(MIRE.size); this.bar.visible = false;
    if (this.state === 'lob') { const a = Math.sin(this.q() * PI); this.bod.scale.y *= 1 + 0.18 * a; this.arms.forEach((o, i) => { o.rotation.z = (i ? -1 : 1) * mix(o.rotation.z * (i ? -1 : 1), 2.2, a); }); }
    for (const b of this.blobs) { const on = b.t > 0, q = on ? 1 - b.t / b.t0 : 0; b.o.visible = on; this.showDisc(b.d, on, b.x, b.z, MIRE.lobR, q); if (on) b.o.position.set(mix(b.x0, b.x, q), 2.6 + Math.sin(q * PI) * 4 - 2.4 * q, mix(b.z0, b.z, q)); }
  }
}

/* ---------- the Wick Warden ---------- */
export const WARDEN = { r: 0.95, hp: 1250, walk: 1.7, spokeWarn: 1, spokeFor: 4.6, spokeLen: 8.5, spokeTurn: 0.72, spokeHit: 10, safe: 1.5, ringGo: 4.4, ringHit: 10, wind: 0.85, charge: 11, chargeFor: 0.75, chargeHit: 16, rest: 1.5 };
const brass = C(0xc9a25a), brassD = C(0x6e5426), robe = C(0x3a2f3f), robeD = C(0x1e1824), iron = C(0x2b2e36);
let wardKit = null;
function makeWarden() {
  const B = new Shape();   // a long robe that widens to the floor, with a brass hem
  B.grid(14, 20, (u, v) => { const a = v * PI * 2 + PI, w = mix(0.62, 0.3, soft(u * 1.1)) * (1 + 0.06 * Math.sin(a * 6) * (1 - u)); return [Math.sin(a) * w, 0.06 + u * 1.55, Math.cos(a) * w * 0.85, u < 0.07 ? brass.clone() : lerp(robeD, robe, u).multiplyScalar(0.85 + 0.25 * Math.abs(Math.sin(a * 6)))]; }, true);
  B.ball(0, 1.62, 0, 0.36, 0.2, 0.3, u => lerp(brass, brassD, u), 7, 14);   // the collar
  for (const sd of [1, -1]) { B.ball(sd * 0.46, 1.56, 0, 0.22, 0.17, 0.22, u => lerp(brass, brassD, u * 0.9), 7, 12); B.horn([[sd * 0.5, 1.68, 0], [sd * 0.7, 1.86, 0], [sd * 0.66, 2.05, 0]], 0.06, () => brassD.clone(), 6); }
  B.tube([0, 1.2, 0.27], [0, 0.5, 0.42], 0.07, 0.1, () => brass.clone().multiplyScalar(0.8), 6, 3);   // a brass stole down the front
  const H = new Shape();   // the head: an iron lantern cage with a pointed cap
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; H.tube([Math.sin(a) * 0.2, -0.22, Math.cos(a) * 0.2], [Math.sin(a) * 0.24, 0.2, Math.cos(a) * 0.24], 0.022, 0.022, () => iron.clone(), 5, 2); }
  for (const [y, r] of [[-0.22, 0.2], [0.2, 0.24]]) H.grid(2, 16, (u, v) => { const a = v * PI * 2; return [Math.sin(a) * (r + 0.03), y + (u - 0.5) * 0.06, Math.cos(a) * (r + 0.03), iron.clone()]; });
  H.grid(6, 12, (u, v) => { const a = v * PI * 2 + PI, w = 0.3 * (1 - u) ** 0.8; return [Math.sin(a) * w, 0.22 + u * 0.36, Math.cos(a) * w, lerp(brassD, brass, u)]; }, true);
  const arm = new Shape(); arm.tube([0, 0, 0], [0, -0.5, 0.12], 0.1, 0.085, u => lerp(robe, robeD, u), 8, 3); arm.ball(0, -0.56, 0.14, 0.09, 0.09, 0.09, () => brass.clone(), 6, 8);
  const st = new Shape(); st.tube([0, -0.9, 0], [0, 1.1, 0], 0.035, 0.03, () => C(0x4a3626), 6, 2); st.ball(0, 1.14, 0, 0.09, 0.06, 0.09, () => brass.clone(), 5, 8);
  return { body: B.done(), head: H.done(), arm: arm.done(), staff: st.done(), ring: new T.RingGeometry(0.93, 1, 56), spoke: new T.PlaneGeometry(1, 1) };
}
export class WickWarden extends Mob {
  constructor(scene, calm) {
    super(scene, calm, WARDEN, 2.9, 0.6); const k = wardKit = wardKit || makeWarden(); this.boss = true; this.name = 'The Wick Warden'; this.push = 0.03; this.glow = 0.04;
    this.part(k.body, this.bod); this.head = this.part(k.head, this.bod, 0, 2.0, 0.02);
    this.fire = new T.MeshBasicMaterial({ color: 0xffc860, toneMapped: false }); this.core = this.part(this.kit.eye, this.head, 0, 0, 0, this.fire); this.core.scale.set(0.15, 0.19, 0.15);
    this.arms = [1, -1].map(sd => this.part(k.arm, this.bod, sd * 0.5, 1.5, 0.05)); this.staff = this.part(k.staff, this.arms[1], 0, -0.56, 0.16); this.tip = this.part(this.kit.eye, this.staff, 0, 1.26, 0, this.fire); this.tip.scale.set(0.07, 0.11, 0.07);
    const flat = (geo, col, o) => { const q = new T.Mesh(geo, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: o, depthWrite: false, toneMapped: false, side: T.DoubleSide })); q.rotation.x = -PI / 2; q.renderOrder = 3; return q; };
    this.wheel = new T.Group(); scene.add(this.wheel); this.wheel.visible = false; this.spokes = [0, 1, 2, 3].map(i => { const g = new T.Group(), q = flat(k.spoke, 0xff8a3a, 0.5); q.scale.set(0.6, WARDEN.spokeLen - WARDEN.safe, 1); q.position.set(0, 0.04, WARDEN.safe + (WARDEN.spokeLen - WARDEN.safe) / 2); g.rotation.y = i * PI / 2; g.add(q); this.wheel.add(g); return q; });
    this.rings = [0, 1, 2].map(() => { const q = flat(k.ring, 0xffa040, 0.85); q.position.y = 0.05; q.visible = false; scene.add(q); return { q, r: 0, on: false }; });
    this.path = this.lane(0xff5a3a);
  }
  gone() { super.gone(); this.wheel.visible = this.path.visible = false; for (const o of this.rings) { o.on = false; o.q.visible = false; } }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.turn = 0; this.dir = 1; this.called = false; this.sa = 0; for (const o of this.rings) o.on = false; }
  fell() { this.wheel.visible = this.path.visible = false; for (const o of this.rings) o.on = false; }
  cast() { const o = this.rings.find(q => !q.on); if (o) { o.on = true; o.r = 0.8; o.x = this.x; o.z = this.z; o.hit = false; } }
  step(dt, w) {
    if (!this.on) return; const { P, d, off } = this.tick(dt, w), s = this.state, mad = this.hp < this.top * 0.4; let go = 0, vx = 0, vz = 0;
    for (const o of this.rings) if (o.on) { o.r += WARDEN.ringGo * dt; const dr = Math.hypot(P.x - o.x, P.z - o.z); if (!o.hit && Math.abs(dr - o.r) < 0.32 && w.hurt(WARDEN.ringHit, o.x, o.z, 4)) o.hit = true; if (o.r > 14) o.on = false; }
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'warn') { if (this.st <= 0) this.set('spokes', WARDEN.spokeFor); }
    else if (s === 'spokes') {
      this.sa += this.dir * WARDEN.spokeTurn * (mad ? 1.25 : 1) * dt;
      if (d > WARDEN.safe && d < WARDEN.spokeLen) { const a = Math.atan2(P.x - this.x, P.z - this.z) - this.sa, k = Math.round(a / (PI / 2)), off2 = a - k * PI / 2; if (Math.abs(Math.sin(off2)) * d < 0.36) w.hurt(WARDEN.spokeHit, this.x + Math.sin(this.sa + k * PI / 2 + PI / 2) * 0.5, this.z, 4); }
      if (this.st <= 0) { this.set('rest', WARDEN.rest); } }
    else if (s === 'ring') { if (!this.done && this.q() > 0.6) { this.done = true; this.cast(); w.slam(this.x, this.z); } if (this.st <= 0) { if (mad && !this.again) { this.again = true; this.set('ring', 0.7); this.done = false; } else { this.set('walk', 0); this.cd = 1.5; } } }
    else if (s === 'wind') { if (this.q() < 0.7) this.face += clamp(off, -3 * dt, 3 * dt); if (this.st <= 0) { this.set('charge', WARDEN.chargeFor); this.struck = false; } }
    else if (s === 'charge') { vx = Math.sin(this.face) * WARDEN.charge; vz = Math.cos(this.face) * WARDEN.charge; if (!this.struck && d < 1.2 && w.hurt(WARDEN.chargeHit, this.x, this.z, 10)) this.struck = true; if (this.st <= 0 || w.blocked(this.x + Math.sin(this.face) * 0.5, this.z + Math.cos(this.face) * 0.5, this.r)) this.set('rest', WARDEN.rest); }
    else if (s === 'rest') { if (this.st <= 0) { this.set('walk', 0); this.cd = mad ? 0.7 : 1.3; } }
    else {
      this.face += clamp(off, -2.4 * dt, 2.4 * dt); if (d > 3 && this.reel <= 0 && !w.calmDown) go = WARDEN.walk;
      if (!this.called && this.hp < this.top * 0.5) { this.called = true; for (const sd of [1, -1]) w.summon('moth', this.x + sd * 2, this.z); w.tell('The Wick Warden calls its Grave Moths!'); }
      if (!w.calmDown && this.cd <= 0 && w.inView(this)) { const n = this.turn++ % 4; this.again = false;
        if (n === 0) { this.set('ring', 0.8); this.done = false; } else if (n === 1) { this.set('warn', WARDEN.spokeWarn); this.dir = -this.dir; this.sa = Math.atan2(P.x - this.x, P.z - this.z) + PI / 4; } else if (n === 2) { this.set('wind', WARDEN.wind); } else { this.set('ring', 0.8); this.done = false; } }
    }
    this.v += (go - this.v) * (1 - Math.exp(-6 * dt)); this.go(dt, w, Math.sin(this.face) * this.v + vx, Math.cos(this.face) * this.v + vz);
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, e = (n, to, r) => this.e(n, to, r, dt), calm = this.calm;
    let y = calm ? 0.08 : 0.08 + Math.sin(t * 1.8) * 0.05, pitch = 0, lift = 0, sy = 1, fire = 1 + (calm ? 0 : Math.sin(t * 9) * 0.08), rate = 10;
    if (s === 'rise') { sy = 0.05 + 0.95 * soft(q * 1.15); rate = 60; }
    if (s === 'warn' || s === 'spokes') { lift = 1; fire = 1.6; y = 0.3; }
    if (s === 'ring') { lift = q < 0.6 ? soft(q / 0.5) : 1 - soft((q - 0.6) / 0.3); y = 0.1 + 0.3 * lift - (q > 0.6 ? 0.2 * (1 - (q - 0.6) / 0.4) : 0); fire = 1 + lift; rate = 22; }
    if (s === 'wind') { pitch = -0.2 * soft(q); fire = 1 + q; y = 0.05; }
    if (s === 'charge') { pitch = 0.5; rate = 30; }
    if (s === 'rest') { pitch = 0.3; fire = 0.45; y = -0.02; }
    if (s === 'die') { const a = soft((1.5 - this.st) / 0.6); sy = 1 - 0.1 * a; fire = 1 - a; pitch = 0; }
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; this.bod.position.y = e('y', y, rate); this.bod.rotation.x = e('pitch', pitch, rate); this.bod.scale.set(1, e('sy', sy, rate), 1);
    const L = e('lift', lift, rate); this.arms.forEach((o, i) => { const sd = i ? -1 : 1; o.rotation.set(-0.5 - L * 1.9, 0, sd * (0.2 + L * 0.5)); }); this.staff.rotation.x = 0.5 + L * 1.9;
    const F = e('fire', fire, 14); this.fire.color.setRGB(1, 0.78, 0.38).multiplyScalar(0.35 + 0.65 * F); this.core.scale.set(0.15 * (0.7 + 0.3 * F), 0.19 * (0.7 + 0.3 * F), 0.15 * (0.7 + 0.3 * F));
    const W = this.wheel; W.visible = s === 'warn' || s === 'spokes'; if (W.visible) { W.position.set(this.x, 0, this.z); W.rotation.y = this.sa; for (const o of this.spokes) { o.material.opacity = s === 'warn' ? 0.3 + 0.3 * q : 0.8; o.material.color.setHex(s === 'warn' ? 0xffd9a0 : 0xff7a2a); o.scale.x = s === 'warn' ? 0.6 : 0.6 + (calm ? 0 : Math.sin(t * 30) * 0.06); } }
    for (const o of this.rings) { o.q.visible = o.on; if (o.on) { o.q.position.set(o.x, 0.05, o.z); o.q.scale.setScalar(o.r); o.q.material.opacity = clamp((14 - o.r) / 3, 0, 0.85); } }
    this.showLane(this.path, s === 'wind', 2.4, WARDEN.charge * WARDEN.chargeFor + 0.6, q);
    this.end(dt, cam); this.bar.visible = false; this.root.scale.multiplyScalar(1.4);
  }
}

/* ---------- the Bellwright: a walking bell. Three tolls roll out as rings (dash through, or stand in the gap between them and walk out),
   a chain shoots along a warned line and drags you in, and then it slams the floor around itself ---------- */
export const BELL = { r: 1, hp: 1700, walk: 1.3, tolls: 3, tollGap: 0.6, ringGo: 4.2, ringHit: 10, chainWarn: 0.95, chainLen: 9.5, chainHit: 8, pull: 15, slamWarn: 0.9, reach: 2.7, slamHit: 16, rest: 1.4 };
const bz = C(0x4f8a86), bzD = C(0x24413f), bzL = C(0x9ad0c0), rope = C(0x5a4630);
let bellKit = null;
function makeBell() {
  const B = new Shape();   // the bell: a flared skirt, a round shoulder and a crown loop
  B.grid(16, 24, (u, v) => { const a = v * PI * 2 + PI, w = u < 0.78 ? mix(0.95, 0.52, soft(u / 0.78) ** 0.8) + 0.1 * Math.max(0, 1 - u * 9) : 0.52 * Math.sqrt(Math.max(0, 1 - ((u - 0.78) / 0.22) ** 2)), band = (u > 0.1 && u < 0.14) || (u > 0.52 && u < 0.56);
    return [Math.sin(a) * w, 0.35 + u * 1.5, Math.cos(a) * w, band ? bzL.clone() : lerp(bzD, bz, 0.25 + 0.75 * u).multiplyScalar(0.9 + 0.12 * Math.sin(a * 12))]; }, true);
  B.grid(2, 24, (u, v) => { const a = v * PI * 2 + PI, w = mix(1.05, 0.8, u); return [Math.sin(a) * w, 0.35 + u * 0.02, Math.cos(a) * w, bzD.clone().multiplyScalar(0.6)]; });   // the dark inside of the rim
  B.horn([[-0.16, 1.82, 0], [0, 2.2, 0], [0.16, 1.82, 0]], 0.07, () => bzL.clone(), 6);
  const cl = new Shape(); cl.tube([0, 0, 0], [0, -0.75, 0], 0.04, 0.04, () => rope.clone(), 5, 2); cl.ball(0, -0.85, 0, 0.2, 0.2, 0.2, u => lerp(bzL, bzD, u), 7, 10);
  const arm = new Shape(); arm.tube([0, 0, 0], [0, -0.55, 0.1], 0.11, 0.09, u => lerp(bz, bzD, u), 8, 3); arm.ball(0, -0.62, 0.12, 0.13, 0.13, 0.13, () => bzL.clone(), 6, 8);
  return { body: B.done(), clapper: cl.done(), arm: arm.done() };
}
export class Bellwright extends Mob {
  constructor(scene, calm) {
    super(scene, calm, BELL, 2.9, 0.45); const k = bellKit = bellKit || makeBell(); this.boss = true; this.name = 'The Bellwright'; this.push = 0.03; this.glow = 0.04; this.m.metalness = 0.35;
    this.part(k.body, this.bod); this.bod.add(horror(T, { key: 'bell', geo: k.body, maw: { y: 1.12, w: 0.3, h: 0.2, n: 8, fang: 0.14 }, horns: [[0.42, 1.95, 0, 0.6, 0.09, -0.2, -0.75], [-0.42, 1.95, 0, 0.6, 0.09, -0.2, 0.75]] })); this.clap = this.part(k.clapper, this.bod, 0, 1.25, 0); this.arms = [1, -1].map(sd => this.part(k.arm, this.bod, sd * 0.72, 1.45, 0.1));
    this.eyeM = new T.MeshBasicMaterial({ color: 0xbff6e6, toneMapped: false }); for (const x of [1, -1]) this.part(this.kit.eye, this.bod, x * 0.2, 1.42, 0.6, this.eyeM).scale.set(0.07, 0.1, 0.04);
    ringGeo = ringGeo || new T.RingGeometry(0.93, 1, 56);
    this.rings = [0, 1, 2, 3].map(() => { const q = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: 0x9ff0dc, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, side: T.DoubleSide })); q.rotation.x = -PI / 2; q.renderOrder = 3; q.visible = false; scene.add(q); return { q, r: 0, on: false }; });
    this.path = this.lane(0x8fe8d8); this.ring = this.disc(0x9ff0dc, 0xd8fff4);
    this.chain = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 1, 6), new T.MeshBasicMaterial({ color: 0xcfe9e2, toneMapped: false })); this.chain.visible = false; scene.add(this.chain);
  }
  quiet() { this.path.visible = this.ring.visible = this.chain.visible = false; for (const o of this.rings) { o.on = false; o.q.visible = false; } }
  gone() { super.gone(); this.quiet(); }
  fell() { this.quiet(); }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.turn = 0; this.called = false; this.left = 0; this.quiet(); }
  step(dt, w) {
    if (!this.on) return; const { P, d, off } = this.tick(dt, w), s = this.state, mad = this.hp < this.top * 0.4; let go = 0; this.lastP = P;
    for (const o of this.rings) if (o.on) { o.r += BELL.ringGo * dt; const dr = Math.hypot(P.x - o.x, P.z - o.z); if (!o.hit && Math.abs(dr - o.r) < 0.32 && w.hurt(BELL.ringHit, o.x, o.z, 4)) o.hit = true; if (o.r > 14) o.on = false; }
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'toll') { if (this.st <= 0) { const o = this.rings.find(q => !q.on); if (o) { o.on = true; o.r = 1; o.x = this.x; o.z = this.z; o.hit = false; } w.slam(this.x, this.z); if (--this.left > 0) this.set('toll', BELL.tollGap); else { this.set('walk', 0); this.cd = mad ? 1.2 : 2; } } }
    else if (s === 'aim') { if (this.q() < 0.65) this.face += clamp(off, -3 * dt, 3 * dt); if (this.st <= 0) {   // the chain flies out along the line
        const along = (P.x - this.x) * Math.sin(this.face) + (P.z - this.z) * Math.cos(this.face), side = Math.abs((P.x - this.x) * Math.cos(this.face) - (P.z - this.z) * Math.sin(this.face));
        this.caught = along > 0 && along < BELL.chainLen && side < 0.6 && w.hurt(BELL.chainHit, this.x, this.z, -2); this.set('chain', 0.6); } }
    else if (s === 'chain') { if (this.caught && !P.down && d > 2.1) { const k = Math.min(1, 14 * dt / d), nx = P.x + (this.x - P.x) * k, nz = P.z + (this.z - P.z) * k; if (!w.blocked(nx, nz, 0.34)) { P.x = nx; P.z = nz; P.vx = P.vz = 0; } }   // dragged in along the chain, never through a pillar
      if (this.st <= 0) this.set('lift', BELL.slamWarn * (this.caught ? 1 : 0.8)); }
    else if (s === 'lift') { if (this.st <= 0) { this.set('slam', 0.5); w.slam(this.x, this.z); w.cloud(this.x, this.z, BELL.reach, 0x9ff0dc); if (d < BELL.reach) w.hurt(BELL.slamHit, this.x, this.z, 9); } }
    else if (s === 'slam') { if (this.st <= 0) this.set('rest', BELL.rest); }
    else if (s === 'rest') { if (this.st <= 0) { this.set('walk', 0); this.cd = mad ? 0.6 : 1.2; } }
    else {
      this.face += clamp(off, -2.2 * dt, 2.2 * dt); if (d > 2.6 && this.reel <= 0 && !w.calmDown) go = BELL.walk;
      if (!this.called && this.hp < this.top * 0.5) { this.called = true; for (const sd of [1, -1]) w.summon('tick', this.x + sd * 2.2, this.z + 1); w.tell('The Bellwright shakes loose its Blast Ticks!'); }
      if (!w.calmDown && this.cd <= 0 && w.inView(this)) { if (this.turn++ % 2 === 0) { this.left = BELL.tolls + (mad ? 1 : 0); this.set('toll', 0.7); } else this.set('aim', BELL.chainWarn); }
    }
    this.v += (go - this.v) * (1 - Math.exp(-6 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v);
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, e = (n, to, r) => this.e(n, to, r, dt), calm = this.calm;
    let y = 0.1 + (calm ? 0 : Math.sin(t * 1.6) * 0.04), tilt = calm ? 0 : Math.sin(t * 1.6) * 0.05, pitch = 0, swing = calm ? 0 : Math.sin(t * 3.2) * 0.25, sy = 1, arm = 0, eye = 1, rate = 10;
    if (s === 'rise') { sy = 0.05 + 0.95 * soft(q * 1.15); rate = 60; }
    if (s === 'toll') { tilt = Math.sin(q * PI) * 0.3 * (this.left % 2 ? 1 : -1); swing = -tilt * 3; eye = 1.6; rate = 26; }
    if (s === 'aim') { arm = soft(q * 2); pitch = -0.1; eye = 1 + q; }
    if (s === 'chain') { arm = 1; pitch = 0.2; }
    if (s === 'lift') { y = 0.1 + 0.9 * soft(q); eye = 1.8; rate = 16; }
    if (s === 'slam') { y = -0.05; sy = 0.86; rate = 50; }
    if (s === 'rest') { tilt = 0.12; eye = 0.4; y = 0; }
    if (s === 'die') { const a = soft((1.5 - this.st) / 0.6); tilt = 1.1 * a; eye = 1 - a; y = 0; }
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; this.bod.position.y = e('y', y, rate); this.bod.rotation.set(e('pitch', pitch, rate), 0, e('tilt', tilt, rate)); this.bod.scale.set(1, e('sy', sy, rate), 1);
    this.clap.rotation.z = e('swing', swing, 14); const A = e('arm', arm, 14); this.arms.forEach((o, i) => { o.rotation.set(-A * 1.5, 0, (i ? -1 : 1) * 0.25); });
    this.eyeM.color.setRGB(0.75, 0.96, 0.9).multiplyScalar(0.35 + 0.65 * e('eye', eye, 12));
    for (const o of this.rings) { o.q.visible = o.on; if (o.on) { o.q.position.set(o.x, 0.05, o.z); o.q.scale.setScalar(o.r); o.q.material.opacity = clamp((14 - o.r) / 3, 0, 0.85); } }
    this.showLane(this.path, s === 'aim', 1.2, BELL.chainLen, q);
    const ch = s === 'chain'; this.chain.visible = ch; if (ch) { const P = this.lastP, len = this.caught && P ? Math.max(0.5, Math.hypot(P.x - this.x, P.z - this.z)) : BELL.chainLen * (1 - q); this.chain.scale.set(1, len, 1); this.chain.rotation.set(PI / 2, 0, 0); this.chain.rotation.order = 'YXZ'; this.chain.rotation.y = this.face; this.chain.position.set(this.x + Math.sin(this.face) * len / 2, 1.2, this.z + Math.cos(this.face) * len / 2); }
    this.showDisc(this.ring, s === 'lift', this.x, this.z, BELL.reach, q);
    this.end(dt, cam); this.bar.visible = false; this.root.scale.multiplyScalar(1.25);
  }
}

/* ---------- the Silt Eel: it lives under four drain grates. A grate rattles and a circle fills, then it bursts up there.
   While it is up you can hit it. It sprays brine along a warned line and leaves slick silt that slows you, then dives for another grate ---------- */
export const EEL = { r: 0.8, hp: 1900, under: 1.5, reach: 1.7, burst: 14, up: 4.4, sprayWarn: 0.75, sprayLen: 8, sprayWide: 1.5, spray: 10, siltR: 1.4, siltFor: 6, slow: 0.25 };
const eelA = C(0x3f7f8a), eelB = C(0x1c3a44), eelC = C(0xbfe6d8);
let eelKit = null;
function makeEel() {
  const B = new Shape();   // a thick neck rising from the grate, bending forward to a wedge head
  const mid = u => [0, u * 2.1, 0.55 * Math.sin(u * 1.9) * u];
  B.grid(22, 14, (u, v) => { const [x, y, z] = mid(u), a = v * PI * 2 + PI, w = mix(0.5, 0.34, u) * (1 + 0.05 * Math.sin(u * 30)), belly = Math.cos(a) > 0.5; return [x + Math.sin(a) * w, y, z + Math.cos(a) * w * 0.9, belly ? lerp(eelC, eelA, 0.35) : lerp(eelB, eelA, 0.3 + 0.7 * u).multiplyScalar(0.9 + 0.15 * Math.sin(u * 40))]; }, true);
  const [hx, hy, hz] = mid(1); B.ball(hx, hy + 0.1, hz + 0.25, 0.4, 0.3, 0.58, (u, v) => lerp(eelA, eelB, u * 0.7), 9, 14);
  B.ball(hx, hy - 0.08, hz + 0.45, 0.3, 0.12, 0.42, () => eelC.clone().multiplyScalar(0.8), 6, 12);   // the pale jaw
  for (let i = 0; i < 6; i++) { const u = 0.25 + i * 0.12, [x, y, z] = mid(u); B.horn([[x, y, z - 0.38], [x, y + 0.1, z - 0.62], [x, y + 0.3, z - 0.7]], 0.07, () => eelC.clone().lerp(eelA, 0.5), 5); }   // a row of back fins
  return { body: B.done(), head: [hx, hy, hz], grate: new T.BoxGeometry(1.5, 0.05, 1.5), bar: new T.BoxGeometry(1.5, 0.07, 0.09) };
}
export class SiltEel extends Mob {
  constructor(scene, calm) {
    super(scene, calm, EEL, 3.1, 0.35); const k = eelKit = eelKit || makeEel(); this.boss = true; this.name = 'The Silt Eel'; this.push = 0; this.glow = 0.05;
    this.part(k.body, this.bod); this.bod.add(horror(T, { key: 'eel', geo: k.body, maw: { x: k.head[0], y: k.head[1] - 0.08, w: 0.3, h: 0.16, n: 8, fang: 0.14 }, horns: [] })); this.eyeM = new T.MeshBasicMaterial({ color: 0xfff0a0, toneMapped: false }); for (const x of [1, -1]) this.part(this.kit.eye, this.bod, k.head[0] + x * 0.26, k.head[1] + 0.2, k.head[2] + 0.5, this.eyeM).scale.set(0.07, 0.08, 0.06);
    const dark = new T.MeshStandardMaterial({ color: 0x0c1014, roughness: 0.9 }), iron = new T.MeshStandardMaterial({ color: 0x4a4f58, roughness: 0.5, metalness: 0.6 });
    this.grates = [[-6.5, -0.8], [6, -3.6], [-5.5, 4.2], [4.8, 5], [1.2, -4.4], [1.6, 2.2]].map(([x, z]) => { const g = new T.Group(); g.add(new T.Mesh(k.grate, dark)); for (let i = -2; i <= 2; i++) { const q = new T.Mesh(k.bar, iron); q.position.set(0, 0.03, i * 0.3); g.add(q); } g.position.set(x, 0.02, z); g.visible = false; scene.add(g); return { g, x, z }; });
    this.ring = this.disc(0x8fe0d0, 0xd0fff4); this.path = this.lane(0x8fe0d0);
    this.silt = [0, 1, 2, 3].map(() => { const d = this.disc(0x6fd0b8, 0x2f6a64); d.q[1].material.opacity = 0.42; return { d, t: 0, x: 0, z: 0 }; });
  }
  quiet() { this.ring.visible = this.path.visible = false; for (const s of this.silt) { s.t = 0; s.d.visible = false; } }
  gone() { super.gone(); this.quiet(); for (const g of this.grates) g.g.visible = false; }
  fell() { this.quiet(); }
  dive(w, first) {   // go under and choose the next grate: one near the hero, never the same one twice
    const P = w.P, ok = this.grates.filter(g => g !== this.at && !w.blocked(g.x, g.z, 0.9)).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)); this.at = ok[Math.min(ok.length - 1, (first ? 1 : 0) + (Math.random() * 2 | 0))] || this.grates[0];
    this.x = this.at.x; this.z = this.at.z; this.dug = true; this.set('rise', EEL.under + (first ? 0.8 : 0)); this.kx = this.kz = 0;
  }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.called = false; this.at = null; this.quiet(); for (const g of this.grates) g.g.visible = true; this.first = true; this.dug = true; }
  step(dt, w) {
    if (!this.on) return; if (this.first) { this.first = false; this.dive(w, true); }
    const { P, d, off } = this.tick(dt, w), s = this.state, mad = this.hp < this.top * 0.4; this.kx = this.kz = 0;
    for (const o of this.silt) if (o.t > 0) { o.t -= dt; if (!P.down && Math.hypot(P.x - o.x, P.z - o.z) < EEL.siltR) w.slowFor(EEL.slow); }
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) { this.dug = false; w.slam(this.x, this.z); w.cloud(this.x, this.z, EEL.reach, 0x8fe0d0); if (d < EEL.reach) w.hurt(EEL.burst, this.x, this.z, 9); this.face = Math.atan2(P.x - this.x, P.z - this.z); this.set('up', EEL.up * (mad ? 0.8 : 1)); this.cd = 0.7; this.sprays = mad ? 3 : 2; } }
    else if (s === 'up') {
      this.face += clamp(off, -2.5 * dt, 2.5 * dt);
      if (!this.called && this.hp < this.top * 0.5) { this.called = true; for (const sd of [1, -1]) w.summon('soot', this.x + sd * 2, this.z); w.tell('The Silt Eel calls its Ashwings!'); }
      if (this.st <= 0) this.dive(w); else if (!w.calmDown && this.cd <= 0 && this.sprays > 0 && w.inView(this)) { this.sprays--; this.keep = this.st; this.set('aim', EEL.sprayWarn); }
    }
    else if (s === 'aim') { if (this.q() < 0.33) this.face += clamp(off, -3 * dt, 3 * dt); if (this.st <= 0) {
        const fx = Math.sin(this.face), fz = Math.cos(this.face), along = (P.x - this.x) * fx + (P.z - this.z) * fz, side = Math.abs((P.x - this.x) * fz - (P.z - this.z) * fx); if (along > 0 && along < EEL.sprayLen && side < EEL.sprayWide / 2) w.hurt(EEL.spray, this.x, this.z, 5);
        const o = this.silt.find(q => q.t <= 0) || this.silt[0], far = clamp(along, 2, EEL.sprayLen - 1); o.x = clamp(this.x + fx * far, -9.5, 9.5); o.z = clamp(this.z + fz * far, -6.5, 6.5); o.t = EEL.siltFor; w.cloud(o.x, o.z, EEL.siltR, 0x8fe0d0);
        this.set('spray', 0.35); } }
    else if (s === 'spray') { if (this.st <= 0) { this.set('up', Math.max(0.6, this.keep - EEL.sprayWarn - 0.35)); this.cd = 0.9; } }
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, e = (n, to, r) => this.e(n, to, r, dt), calm = this.calm, under = s === 'rise';
    let up = under ? 0 : 1, lean = 0.15 + (calm ? 0 : Math.sin(t * 2.2) * 0.07), sway = calm ? 0 : Math.sin(t * 1.7) * 0.1, eye = 1, rate = 12;
    if (s === 'aim') { lean = -0.25 * soft(q); eye = 1 + q; } if (s === 'spray') { lean = 0.55; rate = 40; } if (s === 'die') { up = 1; lean = 0.3; eye = 0; }   /* it does not slip back down its drain: it falls where it rose */
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; const U = e('up', up, under ? 30 : 9); this.bod.visible = U > 0.03; this.bod.scale.set(1, Math.max(0.02, U), 1); this.bod.rotation.set(e('lean', lean, rate), 0, e('sway', sway, 8));
    this.eyeM.color.setRGB(1, 0.94, 0.63).multiplyScalar(0.35 + 0.65 * e('eye', eye, 12));
    this.showDisc(this.ring, under && this.at, this.x, this.z, EEL.reach, q); if (under && this.at) this.at.g.position.y = 0.02 + (calm ? 0 : Math.abs(Math.sin(t * 38)) * 0.035 * q); for (const g of this.grates) if (g !== this.at || !under) g.g.position.y = 0.02;
    this.showLane(this.path, s === 'aim', EEL.sprayWide, EEL.sprayLen, q);
    for (const o of this.silt) this.showDisc(o.d, o.t > 0, o.x, o.z, EEL.siltR, 1);
    this.end(dt, cam); this.bar.visible = false; this.root.scale.multiplyScalar(1.3);
  }
}

/* ---------- the Dimkeeper: it puts the corner braziers out, and in the dark your hits barely mark it.
   Walk up to a brazier to light it. With two or more lit it takes full damage. It sends drifting smoke and rows of flaring lines ---------- */
export const DIM = { r: 0.8, hp: 2100, walk: 1.2, dark: 0.25, need: 2, snuffEvery: 9, snuffWarn: 1.6, smoke: 3, smokeGo: 2.1, smokeFor: 5.5, smokeR: 0.85, smokeHit: 10, lines: 3, lineGap: 2.7, lineWarn: 0.95, lineWide: 1.1, lineHit: 12 };
const cloak = C(0x3a3348), cloakD = C(0x15121c), bone = C(0xc9c2b0);
let dimKit = null;
function makeDim() {
  const B = new Shape();   // a tall ragged cloak with a deep hood
  B.grid(16, 20, (u, v) => { const a = v * PI * 2 + PI, w = (u < 0.75 ? mix(0.7, 0.36, soft(u / 0.75)) : 0.36 * Math.sqrt(Math.max(0, 1 - ((u - 0.75) / 0.25) ** 2)) + 0.02) * (1 + 0.1 * Math.sin(a * 5) * (1 - u) ** 2); return [Math.sin(a) * w, 0.05 + u * 2.3 - 0.1 * Math.abs(Math.sin(a * 5)) * (u < 0.05 ? 1 : 0), Math.cos(a) * w * 0.9, lerp(cloakD, cloak, u).multiplyScalar(0.85 + 0.2 * Math.abs(Math.sin(a * 5)))]; }, true);
  B.ball(0, 1.95, 0.2, 0.2, 0.24, 0.12, () => cloakD.clone().multiplyScalar(0.3), 6, 10);   // the dark of the hood
  const arm = new Shape(); arm.tube([0, 0, 0], [0, -0.6, 0.15], 0.1, 0.07, u => lerp(cloak, cloakD, u), 8, 3); arm.ball(0, -0.66, 0.17, 0.07, 0.07, 0.07, () => bone.clone(), 5, 8);
  const sn = new Shape(); sn.tube([0, -1, 0], [0, 1.2, 0], 0.03, 0.03, () => C(0x3a2c20), 6, 2); sn.grid(6, 12, (u, v) => { const a = v * PI * 2, w = 0.04 + 0.2 * u; return [Math.sin(a) * w, 1.5 - u * 0.36, Math.cos(a) * w, lerp(C(0x8a7a50), C(0x4a4028), u)]; });   // a candle snuffer on a pole
  return { body: B.done(), arm: arm.done(), snuffer: sn.done() };
}
export class Dimkeeper extends Mob {
  constructor(scene, calm) {
    super(scene, calm, DIM, 3, 0.9); const k = dimKit = dimKit || makeDim(); this.boss = true; this.name = 'The Dimkeeper'; this.push = 0.03;
    this.part(k.body, this.bod); this.bod.add(horror(T, { key: 'dim', geo: k.body, maw: { y: 1.86, w: 0.09, h: 0.07, n: 5, fang: 0.06, full: true }, horns: [[0.11, 2.08, 0, 0.45, 0.05, -0.2, -0.75], [-0.11, 2.08, 0, 0.45, 0.05, -0.2, 0.75]] })); this.arms = [1, -1].map(sd => this.part(k.arm, this.bod, sd * 0.42, 1.6, 0.05)); this.part(k.snuffer, this.arms[0], 0, -0.66, 0.2);
    this.eyeM = new T.MeshBasicMaterial({ color: 0xb9a8ff, toneMapped: false }); for (const x of [1, -1]) this.part(this.kit.eye, this.bod, x * 0.08, 1.97, 0.3, this.eyeM).scale.set(0.035, 0.02, 0.02);
    this.ring = this.disc(0xb9a8ff, 0xddd4ff);
    const sm = new T.MeshBasicMaterial({ color: 0x8a7fb0, transparent: true, opacity: 0.55, depthWrite: false });
    this.puffs = [0, 1, 2].map(() => { const o = new T.Mesh(this.kit.eye, sm); o.visible = false; scene.add(o); return { o, d: this.disc(0x8a7fb0, 0x8a7fb0), t: 0, x: 0, z: 0 }; });
    this.rows = [0, 1, 2].map(() => this.lane(0xb9a8ff));
  }
  quiet() { this.ring.visible = false; this.snuffAt = null; for (const p of this.puffs) { p.t = 0; p.o.visible = p.d.visible = false; } for (const L of this.rows) L.visible = false; this.rowT = 0; }
  gone() { super.gone(); this.quiet(); }
  fell() { this.quiet(); }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.turn = 0; this.snuffT = DIM.snuffEvery; this.w = null; this.told = false; this.quiet(); }
  hit(dmg, hx, hz, kb) { const dark = this.w && this.w.litCount() < DIM.need; return super.hit(dark ? Math.max(1, Math.round(dmg * DIM.dark)) : dmg, hx, hz, kb); }
  step(dt, w) {
    if (!this.on) return; this.w = w; const { P, d, off } = this.tick(dt, w), s = this.state, mad = this.hp < this.top * 0.4; let go = 0;
    if (w.calmDown) this.quiet();
    for (const p of this.puffs) if (p.t > 0) { p.t -= dt; const dx = P.x - p.x, dz = P.z - p.z, l = Math.hypot(dx, dz) || 1; if (p.t < DIM.smokeFor - 0.8) { p.x += dx / l * DIM.smokeGo * dt; p.z += dz / l * DIM.smokeGo * dt; } if (p.t < DIM.smokeFor - 0.8 && l < DIM.smokeR && w.hurt(DIM.smokeHit, p.x, p.z, 4)) p.t = 0; }
    if (this.rowT > 0 && (this.rowT -= dt) <= 0) { w.slam(P.x, P.z); for (let i = 0; i < DIM.lines; i++) { const c = this.rowC + (i - 1) * DIM.lineGap, off2 = Math.abs((this.rowV ? P.x : P.z) - c); if (off2 < DIM.lineWide / 2) { w.hurt(DIM.lineHit, this.rowV ? c : P.x, this.rowV ? P.z : c, 5); break; } } }
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'snuff') { if (this.st <= 0) { if (this.snuffAt) { w.snuff(this.snuffAt); w.cloud(this.snuffAt.x, this.snuffAt.z, 1.2, 0xb9a8ff); } this.snuffAt = null; this.set('walk', 0); this.cd = 1; } }
    else if (s === 'cast') { if (this.st <= 0) { this.set('walk', 0); this.cd = mad ? 1.4 : 2.4; } }
    else {
      this.face += clamp(off, -2 * dt, 2 * dt); if (d > 3.2 && this.reel <= 0 && !w.calmDown) go = DIM.walk;
      if (!this.told && w.litCount() < DIM.need && this.seen) { this.told = true; w.tell('It barely feels your hits in the dark. Walk up to two corner braziers to light them!'); }
      if (!w.calmDown && (this.snuffT -= dt) <= 0 && w.litCount() > DIM.need) { this.snuffT = DIM.snuffEvery; this.snuffAt = w.farBrazier(); if (this.snuffAt) { this.set('snuff', DIM.snuffWarn); w.tell('The Dimkeeper reaches for a brazier. It will go out!'); } }
      else if (!w.calmDown && this.cd <= 0 && w.inView(this)) {
        if (this.turn++ % 2 === 0) { this.puffs.forEach((p, i) => { if (i < (mad ? 3 : 2)) { const a = this.face + (i - 1) * 0.9; p.x = this.x + Math.sin(a) * 1.2; p.z = this.z + Math.cos(a) * 1.2; p.t = DIM.smokeFor; } }); }
        else { this.rowV = Math.random() < 0.5; this.rowC = this.rowV ? P.x : P.z; this.rowT = DIM.lineWarn; }
        this.set('cast', 0.8); }
    }
    this.v += (go - this.v) * (1 - Math.exp(-6 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v);
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, e = (n, to, r) => this.e(n, to, r, dt), calm = this.calm, dark = this.w && this.w.litCount() < DIM.need;
    let y = 0.06 + (calm ? 0 : Math.sin(t * 1.4) * 0.05), lift = 0, sy = 1, eye = dark ? 1.4 : 0.7, rate = 10;
    if (s === 'rise') { sy = 0.05 + 0.95 * soft(q * 1.15); rate = 60; } if (s === 'snuff' || s === 'cast') { lift = Math.sin(q * PI); eye = 2; } if (s === 'die') { sy = 1 - 0.1 * soft((1.5 - this.st) / 0.7); eye = 0; }
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; this.bod.position.y = e('y', y, rate); this.bod.scale.set(1, e('sy', sy, rate), 1);
    const L = e('lift', lift, 12); this.arms.forEach((o, i) => o.rotation.set(-0.3 - L * (i ? 0.6 : 2), 0, (i ? -1 : 1) * 0.2));
    this.eyeM.color.setRGB(0.72, 0.66, 1).multiplyScalar(0.3 + 0.7 * e('eye', eye, 10) / 2); this.glow = dark ? 0 : 0.1;
    const B = this.snuffAt; this.showDisc(this.ring, s === 'snuff' && !!B, B ? B.x : 0, B ? B.z : 0, 1.3, q);
    for (const p of this.puffs) { const on = p.t > 0; p.o.visible = on; this.showDisc(p.d, on, p.x, p.z, DIM.smokeR, 1); if (on) { p.d.q[1].scale.setScalar(DIM.smokeR * Math.min(1, (DIM.smokeFor - p.t) / 0.8)); p.o.position.set(p.x, 0.8 + (calm ? 0 : Math.sin(t * 3 + p.x) * 0.1), p.z); p.o.scale.setScalar(0.5 * Math.min(1, p.t * 2) * Math.min(1, 0.3 + (DIM.smokeFor - p.t) / 0.8)); } }
    this.rows.forEach((L2, i) => { const on = this.rowT > 0; L2.visible = on; if (on) { const c = this.rowC + (i - 1) * DIM.lineGap, f = 1 - this.rowT / DIM.lineWarn; L2.position.set(this.rowV ? c : -11, 0, this.rowV ? -8 : c); L2.rotation.y = this.rowV ? 0 : PI / 2; L2.q.forEach((o, k) => { const l = (this.rowV ? 16 : 22) * (k ? f : 1); o.scale.set(DIM.lineWide, Math.max(0.05, l), 1); o.position.z = l / 2; }); } });
    this.end(dt, cam); this.bar.visible = false; this.root.scale.multiplyScalar(1.2);
  }
}

/* ---------- the Great Bellows: it draws you in, then slams. It blows a blast of embers where you stood and drops cinders ---------- */
export const BELLOWS = { r: 0.95, hp: 2300, walk: 1.0, drawFor: 2.2, drawR: 5, pull: 3.2, slamR: 1.9, slamHit: 14, blastWarn: 0.9, blastWide: 2.6, blastLong: 8.5, blastHit: 13, cinders: 4, cinderR: 1.1, cinderWarn: 1.1, cinderHit: 10 };
const hide = C(0xc08a55), hideD = C(0x7a5030), brassB = C(0xb89a50);
let belKit = null;
function makeBellows() {
  const B = new Shape();   // a fat leather bag with brassB bands and a nozzle
  B.ball(0, 0.95, 0, 0.95, 0.85, 0.85, (u, v) => lerp(hideD, hide, u).multiplyScalar(0.8 + 0.25 * Math.abs(Math.sin(v * PI * 12))), 12, 20);
  for (const y of [0.55, 0.95, 1.35]) B.tube([0, y - 0.04, 0], [0, y + 0.04, 0], 0.9 - Math.abs(y - 0.95) * 0.5, 0.9 - Math.abs(y - 0.95) * 0.5, () => brassB.clone(), 20, 2);
  B.tube([0, 0.95, 0.7], [0, 0.85, 1.45], 0.3, 0.13, u => lerp(brassB, C(0x4a3a1c), u), 10, 4);
  for (const sd of [1, -1]) B.ball(sd * 0.5, 0.1, 0.1, 0.24, 0.14, 0.32, () => hideD.clone(), 5, 8);
  return { body: B.done() };
}
export class GreatBellows extends Mob {
  constructor(scene, calm) {
    super(scene, calm, BELLOWS, 2.5, 0.8); const k = belKit = belKit || makeBellows(); this.boss = true; this.name = 'The Great Bellows'; this.push = 0.03;
    this.part(k.body, this.bod); this.bod.add(horror(T, { key: 'bellows', geo: k.body, maw: { y: 1.12, w: 0.42, h: 0.26, n: 9, fang: 0.18 }, horns: [[0.5, 1.85, 0, 0.6, 0.1, -0.2, -0.75], [-0.5, 1.85, 0, 0.6, 0.1, -0.2, 0.75]] })); this.eyeM = new T.MeshBasicMaterial({ color: 0xffa040, toneMapped: false }); for (const x of [1, -1]) this.part(this.kit.eye, this.bod, x * 0.3, 1.45, 0.6, this.eyeM).scale.set(0.09, 0.06, 0.05);
    this.ring = this.disc(0xffa040, 0xffd0a0); this.path = this.lane(0xff7a3a); this.drops = [0, 1, 2, 3].map(() => ({ d: this.disc(0xff7a3a, 0xffb080), x: 0, z: 0 }));
  }
  quiet() { this.ring.visible = this.path.visible = false; this.dropT = 0; for (const c of this.drops) c.d.visible = false; }
  gone() { super.gone(); this.quiet(); }
  fell() { this.quiet(); }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.turn = 0; this.quiet(); }
  step(dt, w) {
    if (!this.on) return; const { P, d, off } = this.tick(dt, w), s = this.state, mad = this.hp < this.top * 0.4; let go = 0;
    if (w.calmDown) this.dropT = 0;
    if (this.dropT > 0 && (this.dropT -= dt) <= 0) { for (const c of this.drops) w.cloud(c.x, c.z, BELLOWS.cinderR, 0xff7a3a); w.slam(P.x, P.z); for (const c of this.drops) if (Math.hypot(P.x - c.x, P.z - c.z) < BELLOWS.cinderR && w.hurt(BELLOWS.cinderHit, c.x, c.z, 4)) break; }
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'draw') {
      if (!P.down && d < BELLOWS.drawR && d > 1.3) { const k = Math.min(1, BELLOWS.pull * dt / d), nx = P.x + (this.x - P.x) * k, nz = P.z + (this.z - P.z) * k; if (!w.blocked(nx, nz, 0.34)) { P.x = nx; P.z = nz; } }
      if (this.st <= 0) { w.slam(this.x, this.z); w.cloud(this.x, this.z, BELLOWS.slamR, 0xffa040); if (d < BELLOWS.slamR) w.hurt(BELLOWS.slamHit, this.x, this.z, 12); this.set('walk', 0); this.cd = mad ? 1.3 : 2.2; } }
    else if (s === 'blast') { if (this.st <= 0) { const fx = Math.sin(this.face), fz = Math.cos(this.face), rx = P.x - this.x, rz = P.z - this.z, along = rx * fx + rz * fz, side = Math.abs(rx * fz - rz * fx); w.slam(this.x + fx * 3, this.z + fz * 3); if (along > 0 && along < BELLOWS.blastLong && side < BELLOWS.blastWide / 2) w.hurt(BELLOWS.blastHit, this.x, this.z, 9); this.set('walk', 0); this.cd = mad ? 1.3 : 2.2; } }
    else if (s === 'drop') { if (this.st <= 0) { this.set('walk', 0); this.cd = mad ? 1.3 : 2.2; } }
    else {
      this.face += clamp(off, -2.2 * dt, 2.2 * dt); if (d > 3 && this.reel <= 0 && !w.calmDown) go = BELLOWS.walk;
      if (!w.calmDown && this.cd <= 0 && w.inView(this)) { const n = this.turn++ % 3;
        if (n === 0 && d < BELLOWS.drawR + 2) { this.set('draw', BELLOWS.drawFor); w.tell('The Great Bellows draws breath. Get out of the ring!'); }
        else if (n === 1 || n === 0) { this.face += off; this.set('blast', BELLOWS.blastWarn); }
        else { this.drops.forEach((c, i) => { const a = Math.random() * 6.3, r = i ? 1.6 + Math.random() * 1.6 : 0; c.x = clamp(P.x + Math.sin(a) * r, -10, 10); c.z = clamp(P.z + Math.cos(a) * r, -7, 7); }); this.dropT = BELLOWS.cinderWarn; this.set('drop', 0.7); } }
    }
    this.v += (go - this.v) * (1 - Math.exp(-6 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v);
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, e = (n, to, r) => this.e(n, to, r, dt), calm = this.calm;
    let sx = 1 + (calm ? 0 : Math.sin(t * 2) * 0.03), sy = 1, rate = 10; if (s === 'rise') { sy = 0.05 + 0.95 * soft(q * 1.15); rate = 60; } if (s === 'draw') { sx = 1 + 0.07 * q; sy = 1 + 0.12 * q; } if (s === 'blast') { sx = 1.2 - 0.3 * q; } if (s === 'die') sy = 1 - 0.3 * soft((1.5 - this.st) / 0.7);   /* it lets its air go, but keeps its face */
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; const X = e('sx', sx, rate); this.bod.scale.set(X, e('sy', sy, rate), X);
    this.eyeM.color.setRGB(1, 0.63, 0.25).multiplyScalar(s === 'die' ? 0 : s === 'walk' ? 0.6 : 1);
    this.showDisc(this.ring, s === 'draw', this.x, this.z, BELLOWS.drawR, BELLOWS.slamR / BELLOWS.drawR * q);
    this.showLane(this.path, s === 'blast', BELLOWS.blastWide, BELLOWS.blastLong, q);
    for (const c of this.drops) this.showDisc(c.d, this.dropT > 0, c.x, c.z, BELLOWS.cinderR, 1 - this.dropT / BELLOWS.cinderWarn);
    this.end(dt, cam); this.bar.visible = false; this.root.scale.multiplyScalar(1.3);
  }
}

/* ---------- the Threadwright: rows of threads cross the hall and flare; stand in the gap. Webs slow you. It calls Ashdiggers ---------- */
export const WRIGHT = { r: 0.75, hp: 2500, walk: 1.3, gap: 2.2, wide: 2.1, warn: 1.5, warn2: 2.0, hit: 12, webR: 1.5, webWarn: 0.8, webFor: 6 };
const silk = C(0x8a7f9a), silkD = C(0x2c2636), pale = C(0xe6e0f0);
let wrKit = null;
function makeWright() {
  const B = new Shape();   // a tall spindle wound with thread
  B.grid(16, 16, (u, v) => { const a = v * PI * 2 + PI, w = 0.12 + 0.42 * Math.sin(u * PI) ** 0.7 * (1 + 0.06 * Math.sin(u * 60)); return [Math.sin(a) * w, 0.1 + u * 2.3, Math.cos(a) * w, lerp(silkD, silk, 0.5 + 0.5 * Math.sin(u * 60))]; }, true);
  B.ball(0, 2.5, 0, 0.26, 0.28, 0.26, () => pale.clone(), 7, 10);
  const arm = new Shape(); arm.tube([0, 0, 0], [0, -0.5, 0.25], 0.05, 0.04, () => silkD.clone(), 6, 2); arm.tube([0, -0.5, 0.25], [0, -0.3, 0.8], 0.04, 0.02, () => silkD.clone(), 6, 2);
  return { body: B.done(), arm: arm.done() };
}
export class Threadwright extends Mob {
  constructor(scene, calm) {
    super(scene, calm, WRIGHT, 3.1, 0.7); const k = wrKit = wrKit || makeWright(); this.boss = true; this.name = 'The Threadwright'; this.push = 0.03;
    this.part(k.body, this.bod); this.bod.add(horror(T, { key: 'wright', geo: k.body, maw: { y: 2.42, w: 0.1, h: 0.07, n: 5, fang: 0.06, full: true }, horns: [[0.11, 2.62, 0, 0.4, 0.045, -0.2, -0.75], [-0.11, 2.62, 0, 0.4, 0.045, -0.2, 0.75]] })); this.arms = [1, -1, 1, -1].map((sd, i) => this.part(k.arm, this.bod, sd * 0.3, i < 2 ? 1.9 : 1.4, 0.1));
    this.eyeM = new T.MeshBasicMaterial({ color: 0xc9a8ff, toneMapped: false }); for (const x of [1, -1]) this.part(this.kit.eye, this.bod, x * 0.09, 2.52, 0.24, this.eyeM).scale.set(0.04, 0.05, 0.03);
    this.rows = [0, 1].map(() => ({ t: 0, v: false, gap: 0, L: Array.from({ length: 10 }, () => this.lane(0xc9a8ff)) }));
    this.web = this.disc(0xd8d0e8, 0xd8d0e8); this.webs = [0, 1].map(() => ({ d: this.disc(0xe6e0f0, 0xa89ac8), t: 0, x: 0, z: 0 }));
  }
  quiet() { for (const R of this.rows) { R.t = 0; for (const L of R.L) L.visible = false; } this.web.visible = false; this.webT = 0; for (const b of this.webs) { b.t = 0; b.d.visible = false; } }
  gone() { super.gone(); this.quiet(); }
  fell() { this.quiet(); }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.turn = 0; this.called = false; this.quiet(); }
  lines(R) { const half = R.v ? 11 : 8, out = []; for (let c = -half + 1.1, i = 0; c < half; c += WRIGHT.gap, i++) out.push(c); return out; }
  cast(R, v, P, both) { R.v = v; R.t = R.t0 = both ? WRIGHT.warn2 : WRIGHT.warn; const cs = this.lines(R), at = v ? P.x : P.z; let near = 0; cs.forEach((c, i) => { if (Math.abs(c - at) < Math.abs(cs[near] - at)) near = i; }); R.near = near; R.gap = clamp(near + (Math.random() < 0.5 ? 1 : -1), 0, cs.length - 1); }
  step(dt, w) {
    if (!this.on) return; const { P, d, off } = this.tick(dt, w), s = this.state, mad = this.hp < this.top * 0.35; let go = 0;
    if (w.calmDown) { for (const R of this.rows) R.t = 0; this.webT = 0; }
    let struck = false; for (const R of this.rows) if (R.t > 0 && (R.t -= dt) <= 0) { const cs = this.lines(R), at = R.v ? P.x : P.z; w.slam(P.x, P.z); if (!struck && cs.some((c, i) => i !== R.gap && Math.abs(c - at) < WRIGHT.wide / 2)) struck = w.hurt(WRIGHT.hit, R.v ? at : P.x, R.v ? P.z : at, 3); }
    if (this.webT > 0 && (this.webT -= dt) <= 0) { const b = this.webs.find(o => o.t <= 0) || this.webs[0]; b.x = this.webX; b.z = this.webZ; b.t = WRIGHT.webFor; }
    for (const b of this.webs) if (b.t > 0) { b.t -= dt; if (this.alive && Math.hypot(P.x - b.x, P.z - b.z) < WRIGHT.webR) w.slowFor(0.25); }
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'cast') { if (this.st <= 0) { this.set('walk', 0); this.cd = mad ? 1.9 : 2.5; } }
    else {
      this.face += clamp(off, -2.2 * dt, 2.2 * dt); if (d > 3.4 && this.reel <= 0 && !w.calmDown) go = WRIGHT.walk;
      if (!this.called && this.hp < this.top * 0.5) { this.called = true; for (const sd of [1, -1]) w.summon('dig', this.x + sd * 2.2, this.z + 1); w.tell('The Threadwright calls its Burrowers!'); }
      if (!w.calmDown && this.cd <= 0 && w.inView(this) && this.rows.every(R => R.t <= 0)) {
        if (this.turn++ % 3 === 2 && !mad) { this.webX = P.x; this.webZ = P.z; this.webT = WRIGHT.webWarn; }
        else { const v = Math.random() < 0.5; this.cast(this.rows[0], v, P, mad); if (mad) { const A = this.rows[0], B = this.rows[1]; this.cast(B, !v, P, true); const la = this.lines(A), lb = this.lines(B), ok = (i, j) => { if (i < 0 || j < 0 || i >= la.length || j >= lb.length) return false; const x = A.v ? la[i] : lb[j], z = A.v ? lb[j] : la[i]; return !w.blocked(x, z, 0.8) && !(Math.abs(x) > 8 && Math.abs(z) > 5); }; let best = null;   // the safe crossing is always next to where you stand, never in a pillar or a corner brazier
          for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1], [0, 0]].sort(() => Math.random() - 0.5)) if (ok(A.near + di, B.near + dj) && (!best || (di || dj))) { best = [A.near + di, B.near + dj]; if (di || dj) break; }
          if (best) { A.gap = best[0]; B.gap = best[1]; } else { A.gap = A.near; B.gap = B.near; } } if (this.turn < 3) w.tell('Threads cross the stones. Stand in the gap!'); }
        this.set('cast', 0.9); }
    }
    this.v += (go - this.v) * (1 - Math.exp(-6 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v);
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, e = (n, to, r) => this.e(n, to, r, dt), calm = this.calm;
    let sy = 1, lift = 0, rate = 10; if (s === 'rise') { sy = 0.05 + 0.95 * soft(q * 1.15); rate = 60; } if (s === 'cast') lift = Math.sin(q * PI); if (s === 'die') sy = 1 - 0.1 * soft((1.5 - this.st) / 0.7);
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; this.bod.scale.set(1, e('sy', sy, rate), 1); this.bod.rotation.y = calm ? 0 : Math.sin(t * 0.8) * 0.2;
    const L = e('lift', lift, 12); this.arms.forEach((o, i) => o.rotation.set(-0.2 - L * 1.3 + (calm ? 0 : Math.sin(t * 3 + i) * 0.08), 0, (i % 2 ? -1 : 1) * (0.5 + L * 0.5)));
    this.eyeM.color.setRGB(0.79, 0.66, 1).multiplyScalar(s === 'die' ? 0 : 0.6 + 0.4 * L);
    for (const R of this.rows) { const cs = this.lines(R), f = 1 - R.t / (R.t0 || 1), len = R.v ? 16 : 22; R.L.forEach((G, i) => { const on = R.t > 0 && i < cs.length && i !== R.gap; G.visible = on; if (on) { G.position.set(R.v ? cs[i] : -11, 0, R.v ? -8 : cs[i]); G.rotation.y = R.v ? 0 : PI / 2; G.q.forEach((o, k) => { o.scale.set(WRIGHT.wide, len, 1); o.material.opacity = k ? 0.1 + 0.6 * f * f : 0.3; o.position.z = len / 2; }); } }); }
    this.showDisc(this.web, this.webT > 0, this.webX || 0, this.webZ || 0, WRIGHT.webR, 1 - this.webT / WRIGHT.webWarn);
    for (const b of this.webs) { this.showDisc(b.d, b.t > 0 && s !== 'die', b.x, b.z, WRIGHT.webR, 0.55); if (b.d.visible) b.d.q[0].material.opacity = 0.3 * Math.min(1, b.t); }
    this.end(dt, cam); this.bar.visible = false; this.root.scale.multiplyScalar(1.15);
  }
}

/* ---------- shared: a tall robed figure for the last three guardians, in different colours ---------- */
function robe3(cA, cB, headC, wide = 0.6) {
  const B = new Shape();
  B.grid(14, 18, (u, v) => { const a = v * PI * 2 + PI, w = mix(wide, wide * 0.45, soft(u)) * (1 + 0.06 * Math.sin(a * 7) * (1 - u)); return [Math.sin(a) * w, 0.05 + u * 2.0, Math.cos(a) * w * 0.9, lerp(cA, cB, u)]; }, true);
  B.ball(0, 2.25, 0, 0.27, 0.3, 0.27, () => headC.clone(), 7, 10);
  return B.done();
}
const freePoint = (w, x, z) => !w.blocked(x, z, 0.8) && !(Math.abs(x) > 8 && Math.abs(z) > 5);

/* ---------- the Pale Astronomer: starlight falls everywhere except the bright SAFE circles. Lines of falling stars. Calls Twinwicks ---------- */
export const ASTRO = { r: 0.75, hp: 2700, walk: 1.2, safeR: 1.9, fallWarn: 2.3, fallHit: 14, starR: 0.9, starWarn: 0.7, starGap: 0.25, starHit: 9 };
let astroKit = null;
export class PaleAstronomer extends Mob {
  constructor(scene, calm) {
    super(scene, calm, ASTRO, 3.0, 0.6); astroKit = astroKit || robe3(C(0x1c2440), C(0x5a6aa0), C(0xe8ecff)); this.boss = true; this.name = 'The Pale Astronomer'; this.push = 0.03;
    this.part(astroKit, this.bod); this.bod.add(horror(T, { key: 'astro', geo: astroKit, maw: { y: 2.4, w: 0.1, h: 0.08, n: 5, fang: 0.07, full: true }, horns: [[0.12, 2.55, 0, 0.4, 0.045, -0.2, -0.75], [-0.12, 2.55, 0, 0.4, 0.045, -0.2, 0.75]] })); this.eyeM = new T.MeshBasicMaterial({ color: 0xfff2b0, toneMapped: false }); this.star = this.part(this.kit.eye, this.bod, 0, 2.85, 0, this.eyeM); this.star.scale.setScalar(0.12);
    this.sky = this.disc(0x8090d0, 0x8090d0); this.safe = [0, 1].map(() => { const d = this.disc(0xfff2b0, 0xffffff); d.q.forEach((q, i) => { q.renderOrder = 5 + i; q.position.y = 0.06 + i * 0.012; }); return { d, x: 0, z: 0 }; });
    this.stars = [0, 1, 2].map(() => ({ d: this.disc(0xfff2b0, 0xffe080), t: 0, x: 0, z: 0 }));
  }
  quiet() { this.fallT = 0; this.sky.visible = false; for (const o of this.safe) o.d.visible = false; for (const o of this.stars) { o.t = 0; o.d.visible = false; } }
  gone() { super.gone(); this.quiet(); }
  fell() { this.quiet(); }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.turn = 0; this.called = false; this.quiet(); }
  step(dt, w) {
    if (!this.on) return; const { P, d, off } = this.tick(dt, w), s = this.state, mad = this.hp < this.top * 0.4; let go = 0;
    if (w.calmDown) this.quiet();
    if (this.fallT > 0 && (this.fallT -= dt) <= 0) { w.slam(P.x, P.z); if (!this.safe.some(o => Math.hypot(P.x - o.x, P.z - o.z) < ASTRO.safeR)) w.hurt(ASTRO.fallHit, P.x, P.z + 0.1, 2); }
    for (const o of this.stars) if (o.t > 0 && (o.t -= dt) <= 0) { w.cloud(o.x, o.z, ASTRO.starR, 0xfff2b0); if (Math.hypot(P.x - o.x, P.z - o.z) < ASTRO.starR) w.hurt(ASTRO.starHit, o.x, o.z, 3); }
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'cast') { if (this.st <= 0) { this.set('walk', 0); this.cd = mad ? 1.5 : 2.3; } }
    else {
      this.face += clamp(off, -2.2 * dt, 2.2 * dt); if (d > 3.4 && this.reel <= 0 && !w.calmDown) go = ASTRO.walk;
      if (!this.called && this.hp < this.top * 0.5) { this.called = true; for (const sd of [1, -1]) w.summon('twin', this.x + sd * 2.5, this.z + 1); w.tell('The Pale Astronomer calls its Twinwicks!'); }
      if (!w.calmDown && this.cd <= 0 && w.inView(this) && this.fallT <= 0 && this.stars.every(o => o.t <= 0)) {
        if (this.turn++ % 2 === 1) {   // starfall: one safe circle near you, one further off
          this.safe.forEach((o, i) => { let x = P.x, z = P.z; for (let n = 0; n < 30; n++) { const a = Math.random() * 6.3, r = i ? 4.5 + Math.random() * 3 : 2 + Math.random() * 1.5, tx = clamp(P.x + Math.sin(a) * r, -9, 9), tz = clamp(P.z + Math.cos(a) * r, -6, 6); if (freePoint(w, tx, tz)) { x = tx; z = tz; break; } } o.x = x; o.z = z; });
          this.fallT = ASTRO.fallWarn; w.tell('Starlight is falling! Stand in a bright circle.'); this.set('cast', ASTRO.fallWarn); }
        else { const dx = (P.x - this.x) / d, dz = (P.z - this.z) / d; this.stars.forEach((o, i) => { const r = Math.max(1.6, d - (2 - i) * 1.7); o.x = this.x + dx * r; o.z = this.z + dz * r; o.t = o.t0 = ASTRO.starWarn + i * ASTRO.starGap; }); this.set('cast', 0.8); } }
    }
    this.v += (go - this.v) * (1 - Math.exp(-6 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v);
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, e = (n, to, r) => this.e(n, to, r, dt), calm = this.calm;
    let sy = 1, rate = 10; if (s === 'rise') { sy = 0.05 + 0.95 * soft(q * 1.15); rate = 60; } if (s === 'die') sy = 1 - 0.1 * soft((1.5 - this.st) / 0.7);
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; this.bod.scale.set(1, e('sy', sy, rate), 1); this.bod.position.y = calm ? 0.1 : 0.1 + Math.sin(t * 1.3) * 0.06;
    this.star.position.y = 2.85 + (s === 'cast' ? 0.3 * Math.sin(q * PI) : 0); this.star.scale.setScalar(s === 'die' ? 0.001 : 0.12 + (s === 'cast' ? 0.08 : 0)); this.eyeM.color.setRGB(1, 0.95, 0.69).multiplyScalar(s === 'die' ? 0 : 1);
    const f = this.fallT > 0 ? 1 - this.fallT / ASTRO.fallWarn : 0; this.showDisc(this.sky, this.fallT > 0, 0, 0, 16, 1); if (this.fallT > 0) { this.sky.q[0].material.opacity = 0.12; this.sky.q[1].material.opacity = 0.08 + 0.4 * f * f; }
    for (const o of this.safe) this.showDisc(o.d, this.fallT > 0, o.x, o.z, ASTRO.safeR, 1);
    for (const o of this.stars) this.showDisc(o.d, o.t > 0, o.x, o.z, ASTRO.starR, 1 - o.t / (o.t0 || 1));
    this.end(dt, cam); this.bar.visible = false; this.root.scale.multiplyScalar(1.15);
  }
}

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
