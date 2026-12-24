/* The Great Bellows: a walking bag of scorched hide, big as a cart. It sucks the room's air in through its mouth and drags you to it, then slams;
   it blows a blast of embers out of the nozzle under its chin where you stood, and spits cinders that fall in warned rings.
   Rules are in step(), movement of the parts is in pose(). Its shape is in bellows.js. */
import * as T from './three.module.min.js';
import { grim } from './gore.js';
import { bellowsShapes, EYES, LIFT } from './bellows.js';
import { SKIN } from './bellows-skin.js';
import { picture } from './sculpt.js';
import { Mob } from './monsters2.js';
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

export const BELLOWS = { r: 0.95, hp: 2300, walk: 1.0, drawFor: 2.2, drawR: 5, pull: 3.2, slamR: 1.9, slamHit: 14, blastWarn: 0.9, blastWide: 2.6, blastLong: 8.5, blastHit: 13, cinders: 4, cinderR: 1.1, cinderWarn: 1.1, cinderHit: 10 };
let kit = null;
export class GreatBellows extends Mob {
  constructor(scene, calm) {
    super(scene, calm, BELLOWS, 2.5, 0.8); const k = kit = kit || { shape: bellowsShapes(), map: picture(SKIN) }, S = k.shape; this.boss = true; this.name = 'The Great Bellows'; this.push = 0.03;
    this.m = grim(new T.MeshStandardMaterial({ vertexColors: true, map: k.map, bumpMap: k.map, bumpScale: 3, roughness: 0.68, metalness: 0.12, side: T.DoubleSide, emissive: 0x000000 }), 1.05, true);
    this.fire = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }); this.muzzle = this.fire.clone();
    const put = (n, mt) => { const p = S.pivot(n), o = this.part(S[n], this.bod, p[0], p[1], p[2], mt); o.rotation.order = 'YXZ'; return o; };
    this.bag = put('body'); this.gullet = put('glow', this.fire); this.jaw = put('jaw'); this.noz = put('noz'); this.spit = put('spit', this.muzzle); this.legs = ['L', 'R'].map(e => put('leg' + e)); this.hips = this.legs.map(o => o.position.clone()); this.nozAt = this.noz.position.clone();
    for (const o of [this.bag, this.gullet]) { o.updateMorphTargets(); o.frustumCulled = false; }
    this.eyeM = new T.MeshBasicMaterial({ color: 0xff4010, toneMapped: false }); for (const x of [1, -1]) { const o = this.part(this.kit.eye, this.bod, x * EYES[0], EYES[1], EYES[2], this.eyeM); o.scale.set(0.066, 0.034, 0.04); o.rotation.set(0, x * 0.5, x * 0.28); }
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
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, e = (n, to, r) => this.e(n, to, r, dt), calm = this.calm, die = s === 'die', u = die ? this.st0 - this.st : 0, go = clamp(this.v / BELLOWS.walk, 0, 1);
    /* it walks like something far too heavy: the weight rolls onto one leg, the other is hauled up and stamped down */
    this.gait = (this.gait || 0) + dt * 3.1 * go; const ph = this.gait, roll = Math.sin(ph), breath = calm ? 0 : Math.sin(t * 1.5), stamp = Math.abs(Math.cos(ph)) ** 6;
    let full = 0.18 + 0.2 * breath, shut = 0.3 - 0.1 * breath, heat = 0.5 + (calm ? 0 : 0.08 * breath), bore = 0.12, eye = 0.75, tilt = calm ? 0 : go * roll * 0.1, pitch = calm ? 0 : go * 0.03 * Math.cos(ph * 2), yaw = calm ? 0 : go * 0.09 * roll, y = calm ? 0 : go * (0.02 - 0.045 * stamp), z = 0, sx = 1, sy = 1, rate = 9, kick = 0, shake = 0, flat = 1;
    if (s === 'rise') { sy = 0.05 + 0.95 * soft(q * 1.15); rate = 60; full = 0.8 * soft(q * 1.4 - 0.4); }
    if (s === 'draw') { const k = soft(q * 1.25); full = 0.15 + 1.05 * k; shut = -0.22; heat = 0.4 + 2.1 * q * q; bore = 0.1 + 0.5 * q * q; pitch = -0.13 * k; z = -0.1 * k; sx = 1 + 0.03 * k; sy = 1 + 0.05 * k; eye = 0.8 + 0.8 * q; shake = calm ? 0 : 0.012 * q; rate = 14; if (q > 0.93) { pitch = 0.16; y = -0.05; sy = 0.93; full = 0.3; rate = 40; } }   /* the ring fills while it swells; at the end it drops its whole weight */
    if (s === 'blast') { const k = soft(q * 1.5); full = 0.3 + 0.8 * k; shut = mix(0.2, 0.92, soft(q * 2.2)); heat = 0.8 + 1.4 * q; bore = 0.2 + 2.3 * q * q; pitch = 0.1 * k; z = -0.13 * k; eye = 1 + 0.6 * q; shake = calm ? 0 : 0.02 * q; rate = 16; }
    if (s === 'drop') { const k = Math.sin(q * PI); pitch = -0.2 * k; full = 0.9 * (1 - q); shut = -0.15; heat = 1.2 + 1.2 * k; bore = 0.5; eye = 1.4; rate = 18; }
    if (this.wasB === 'blast' && s !== 'blast' && !die) this.puffed = 0.45; if (this.wasB === 'draw' && s !== 'draw' && !die) this.fallen = 0.35; this.wasB = s;   /* right after: the air is gone in one go */
    if (this.puffed > 0) { this.puffed -= dt; const k = clamp(this.puffed / 0.45, 0, 1); full = -1 * k; shut = 0.75; bore = 3 * k; heat = 1.2; kick = k; z = -0.1 * k; pitch = -0.05 * k; rate = 30; }
    if (this.fallen > 0) { this.fallen -= dt; const k = clamp(this.fallen / 0.35, 0, 1); full = -0.7 * k; sy = 1 - 0.09 * k; sx = 1 + 0.05 * k; y = 0; shut = 0.5; rate = 40; }
    if (die) { const k = soft(u / 1.1); full = mix(0.5, -1.05, k); shut = mix(-0.15, 0.1, k); heat = mix(1.6, 0.1, soft(u / 1.5)); bore = mix(1.6, 0, soft(u / 1.2)); eye = 1 - soft(u / 0.8); sy = 1 + 0.03 * k; sx = 1 + 0.17 * k; flat = 1 - 0.42 * k; tilt = 0.24 * soft((u - 0.35) / 0.9) + (calm ? 0 : 0.05 * Math.sin(u * 9) * (1 - k)); pitch = 0; yaw = 0; y = 0; rate = 24; }   /* its air runs out, the folds fall in, the fire goes to embers */
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face;
    const X = e('sx', sx, rate), Y = e('sy', sy, rate), j = shake ? Math.sin(t * 57) * shake : 0; this.bod.scale.set(X, Y, X * e('flat', flat, rate)); this.bod.position.set(j, e('y', y, 16), e('z', z, rate)); const P = e('pitch', pitch, rate), R = e('tilt', tilt, 12), W = e('yaw', yaw, 8); this.bod.rotation.set(P, W, R);
    { const f = e('full', full, rate), c = e('shut', shut, 14); for (const o of [this.bag, this.gullet]) { const m = o.morphTargetInfluences; m[0] = Math.max(0, f); m[1] = Math.max(0, -f); m[2] = c; } this.jaw.position.y = LIFT * c; }
    this.legs.forEach((o, i) => { const sd = i ? -1 : 1, w = calm ? 0 : go, up = Math.max(0, Math.sin(ph + (i ? 0 : PI))), h = this.hips[i]; o.position.set(h.x, h.y + up * 0.13 * w, h.z + Math.cos(ph + (i ? 0 : PI)) * -0.12 * w); const l = die ? soft((u - 0.3) / 0.8) : 0; o.rotation.set(-P - up * 0.3 * w + l * (i ? 0.1 : -0.3), sd * (0.08 + 0.75 * l) - W * 0.5, die ? l * sd * 0.3 : -R); });   /* the feet stay flat while the bag rolls over them */
    if (go > 0.4 && !calm && this.w && s === 'walk') { const n = Math.floor(ph / PI + 0.5); if (n !== this.foot) { this.foot = n; const sd = n % 2 ? 1 : -1, c = Math.cos(this.face), a = Math.sin(this.face); if (this.w.puff) this.w.puff(this.x + c * 0.7 * sd + a * 0.3, this.z - a * 0.7 * sd + c * 0.3, 0, 0, 5); } }
    { const k = e('kick', kick, 30); for (const o of [this.noz, this.spit]) { o.position.set(this.nozAt.x, this.nozAt.y - k * 0.03, this.nozAt.z - k * 0.17); o.scale.setScalar(1 + 0.06 * k); } }
    const F = calm ? 1 : 1 + 0.07 * Math.sin(t * 13) + 0.05 * Math.sin(t * 29); this.fire.color.setScalar(0.72 * e('heat', heat, 12) * F); this.muzzle.color.setScalar(e('bore', bore, 16) * F); this.eyeM.color.setRGB(1, 0.2, 0.05).multiplyScalar(e('eye', eye, 12) * 1.25);
    this.showDisc(this.ring, s === 'draw', this.x, this.z, BELLOWS.drawR, BELLOWS.slamR / BELLOWS.drawR * q);
    this.showLane(this.path, s === 'blast', BELLOWS.blastWide, BELLOWS.blastLong, q);
    for (const c of this.drops) this.showDisc(c.d, this.dropT > 0, c.x, c.z, BELLOWS.cinderR, 1 - this.dropT / BELLOWS.cinderWarn);
    this.end(dt, cam); this.m.userData.wound.value = Math.min(0.42, this.m.userData.wound.value); this.bar.visible = false; this.root.scale.multiplyScalar(1.4);
  }
}
