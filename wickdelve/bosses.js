/* The guardians: one waits on every fifth floor. Each faces +z, like the hero.
   Mother Mire: a huge Mudling. Lobs mud at marked circles, slams a wide ring, and splits off Mudlings as she weakens.
   Wick Warden: a lantern-headed keeper. Spinning fire spokes (right next to it is safe), ember rings to dash through, and a warned charge.
   Rules are in step(), movement of the parts is in pose(). */
import * as T from './three.module.min.js';
import { Shape, C, lerp, turnTo } from './monster.js';
import { Mob, Mudling, MUD } from './monsters2.js';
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
      const part = this.hp / this.top; if (this.split < 2 && part < (this.split ? 0.34 : 0.67)) { this.split++; for (const sd of [1, -1]) w.summon('mud', this.x + Math.cos(this.face) * sd * 1.9, this.z - Math.sin(this.face) * sd * 1.9); w.tell(this.split > 1 ? 'Mother Mire is furious!' : 'Mother Mire splits off Mudlings!'); }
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
      if (!this.called && this.hp < this.top * 0.5) { this.called = true; for (const sd of [1, -1]) w.summon('moth', this.x + sd * 2, this.z); w.tell('The Wick Warden calls its moths!'); }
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
    if (s === 'die') { const a = soft((1.5 - this.st) / 0.6); sy = 1 - 0.7 * a; fire = 1 - a; pitch = 0.4 * a; }
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; this.bod.position.y = e('y', y, rate); this.bod.rotation.x = e('pitch', pitch, rate); this.bod.scale.set(1, e('sy', sy, rate), 1);
    const L = e('lift', lift, rate); this.arms.forEach((o, i) => { const sd = i ? -1 : 1; o.rotation.set(-0.5 - L * 1.9, 0, sd * (0.2 + L * 0.5)); }); this.staff.rotation.x = 0.5 + L * 1.9;
    const F = e('fire', fire, 14); this.fire.color.setRGB(1, 0.78, 0.38).multiplyScalar(0.35 + 0.65 * F); this.core.scale.set(0.15 * (0.7 + 0.3 * F), 0.19 * (0.7 + 0.3 * F), 0.15 * (0.7 + 0.3 * F));
    const W = this.wheel; W.visible = s === 'warn' || s === 'spokes'; if (W.visible) { W.position.set(this.x, 0, this.z); W.rotation.y = this.sa; for (const o of this.spokes) { o.material.opacity = s === 'warn' ? 0.3 + 0.3 * q : 0.8; o.material.color.setHex(s === 'warn' ? 0xffd9a0 : 0xff7a2a); o.scale.x = s === 'warn' ? 0.6 : 0.6 + (calm ? 0 : Math.sin(t * 30) * 0.06); } }
    for (const o of this.rings) { o.q.visible = o.on; if (o.on) { o.q.position.set(o.x, 0.05, o.z); o.q.scale.setScalar(o.r); o.q.material.opacity = clamp((14 - o.r) / 3, 0, 0.85); } }
    this.showLane(this.path, s === 'wind', 2.4, WARDEN.charge * WARDEN.chargeFor + 0.6, q);
    this.end(dt, cam); this.bar.visible = false; this.root.scale.multiplyScalar(1.4);
  }
}
