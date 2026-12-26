/* What every guardian shares: a fight in two halves. At half its life it breaks: for a moment it hardly feels a blow, then it stands up changed, with a new look and new attacks.
   A guardian calls halves({...}) once when it is built, asks turning(dt, w) first thing in step(), and says in its own file what the second half is like. */
import * as T from './three.module.min.js';
import { Mob } from './monsters2.js';
import { place, strip } from './bodies.js';
let waveGeo = null;
export class Guardian extends Mob {
  /* a robed guardian takes on its sculpted body: every joint moves to its new place, keep() says which of the old shapes stay. The foot of the robe has a joint of its own, that follows the three numbers the older robe was bent by (sideways, back, billowing) */
  robed(H, keep) {
    strip(this, keep); place(this.skirt, H, 'skirt'); place(this.trunk, H, 'trunk'); place(this.head, H, 'head', 'trunk'); ['L', 'R'].forEach((e, i) => { place(this.arms[i], H, 'arm' + e, 'trunk'); place(this.arms[i].low, H, 'fore' + e, 'arm' + e); });
    const M = [0, 0, 0], h = this.hem = place(new T.Group(), H, 'hem', 'skirt'), up = h.updateMatrix; this.skin = { morphTargetInfluences: M }; this.skirt.add(h); h.updateMatrix = () => { h.rotation.set(0.24 * M[1], 0, 0.22 * M[0]); h.scale.set(1 + 0.07 * M[2], 1, 1 + 0.07 * M[2]); up.call(h); };
    return { skirt: this.skirt, hem: h, trunk: this.trunk, head: this.head, armL: this.arms[0], armR: this.arms[1], foreL: this.arms[0].low, foreR: this.arms[1].low };
  }
  /* at: which part of its life is left when it breaks; long: how many seconds that takes; burst: the moment in it when it bursts; title: its name from then on;
     says: what is told when it starts and when it is over; brood: what it calls up; veins: the light under its skin */
  halves(H) { this.H = Object.assign({ at: 0.5, long: 2.6, burst: 1.3, near: 2.4 }, H); this.plain = this.name; this.half = 1; this.torn = 0; this.did = 0; this.veins = new T.Color(H.veins || 0xffffff); this.shedding = []; this.near = this.disc(this.veins.getHex(), 0xffffff); }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.half = 1; this.torn = 0; this.did = 0; this.name = this.plain; this.dug = false; if (this.E) this.E.U.uElV.value = 0; for (const s of this.shedding) { s.on = false; s.o.visible = false; } }
  gone() { super.gone(); if (this.near) this.near.visible = false; if (this.shedding) for (const s of this.shedding) { s.on = false; s.o.visible = false; } }
  /* the last blow of the first half cannot also be the last of the fight, and while it breaks it hardly feels anything */
  hit(dmg, hx, hz, kb) {
    const edge = this.top * this.H.at;
    if (this.half === 1 && this.alive && this.hp - dmg <= edge) { if (this.hp < edge + 1) this.hp = edge + 1; const r = super.hit(Math.max(1, Math.round(this.hp - edge)), hx, hz, 0); this.breaks(); return r; }
    if (this.state === 'split') { dmg = Math.max(1, Math.round(dmg * 0.2)); const low = this.top * (this.H.at - 0.1); if (this.hp - dmg < low) { this.hp = Math.max(this.hp, low + 1); dmg = Math.max(1, Math.floor(this.hp - low)); } } return super.hit(dmg, hx, hz, kb);
  }
  breaks() { this.half = 2; this.did = 0; this.v = 0; this.dug = false; this.fell?.(); this.set('split', this.H.long); if (this.w && this.w.tell) this.w.tell(this.H.says[0]); }
  /* true while it is breaking: then step() has nothing else to do */
  turning(dt, w, d) {
    if (this.half === 1 && this.alive && this.state !== 'rise' && this.hp < this.top * this.H.at) this.breaks();   /* fire and poison can bring it there too */
    if (this.half === 2 && this.did && this.alive) this.torn = Math.min(1, this.torn + dt * 1.5);
    if (this.state !== 'split') return false; const u = this.st0 - this.st;
    if (!this.did && u > this.H.burst) { this.did = 1; this.name = this.H.title; if (w.thud) w.thud(this.x, this.z); if (w.growl) w.growl(this); this.bursts(w); if (d < this.H.near) w.hurt(4, this.x, this.z, 11); }
    if (this.st <= 0) { this.set('walk', 0); this.cd = 0.8; this.turn = 0; this.called = true; if (this.H.brood) for (const sd of [1, -1]) w.summon(this.H.brood, this.x + Math.cos(this.face) * sd * 2, this.z - Math.sin(this.face) * sd * 2); w.tell(this.H.says[1]); }
    return true;
  }
  bursts() {}
  /* the ground it will hurt when it bursts is marked, like every attack */
  end(dt, cam) { super.end(dt, cam); this.showDisc(this.near, this.state === 'split' && !this.did, this.x, this.z, this.H.near, (this.st0 - this.st) / this.H.burst); }
  /* a marked slice of ground in front of it: half is half its angle */
  wedge(half, col, col2 = col) { const R = new T.Group(), geo = new T.CircleGeometry(1, 40, -Math.PI / 2 - half, half * 2), rim = this.disc(col, col2); this.scene.remove(rim); R.q = rim.q; for (const q of R.q) { q.geometry = geo; R.add(q); } const b = new T.Mesh(geo, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false })); b.rotation.x = -Math.PI / 2; b.position.y = 0.028; b.renderOrder = 2; R.base = b; R.add(b); R.visible = false; this.scene.add(R); return R; }
  showWedge(R, on, face, rad, fill) { this.showDisc(R, on, this.x, this.z, rad, fill); if (on) { R.rotation.y = face; R.base.scale.setScalar(rad); } }
  /* a ring that runs outward over the ground */
  wave(col) { const q = new T.Mesh(waveGeo = waveGeo || new T.RingGeometry(0.93, 1, 56), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, side: T.DoubleSide })); q.rotation.x = -Math.PI / 2; q.position.y = 0.05; q.renderOrder = 3; q.visible = false; this.scene.add(q); return { q, r: 0, on: false }; }
  runWave(o, dt, w, go, dmg) { if (!o.on || (o.wait = (o.wait || 0) - dt) > 0) return; o.r += go * dt; const P = w.P; if (!o.hit && Math.abs(Math.hypot(P.x - o.x, P.z - o.z) - o.r) < 0.32 && w.hurt(dmg, o.x, o.z, 4)) o.hit = true; if (o.r > 12) o.on = false; }
  showWave(o) { o.q.visible = o.on; if (o.on) { o.q.position.set(o.x, 0.05, o.z); o.q.scale.setScalar(o.r); o.q.material.opacity = Math.max(0, Math.min(0.85, (12 - o.r) / 3)); } }
  /* how far it can run straight ahead before something stands in its way */
  free(w, max, wide = 0.75) { const sx = Math.sin(this.face), sz = Math.cos(this.face); for (let d = 0.4; d < max; d += 0.2) if (w.blocked(this.x + sx * d, this.z + sz * d, wide)) return d; return max; }
  /* the light that shows under its skin in the second half */
  glows(dt, k) { if (!this.E) return; const U = this.E.U; U.uElC.value.copy(this.veins); U.uElV.value = this.half === 2 && this.state !== 'die' ? this.torn * k : Math.max(0, U.uElV.value - dt * 0.4); }
  /* a piece that comes off and stays lying in the ring. size: the scale of the body it comes from; lie: how high its middle is when it lies, and how it is turned then */
  loose(geo, mat, size, lie) { const o = new T.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; o.visible = false; o.scale.setScalar(size); o.rotation.order = 'YXZ'; this.scene.add(o); const s = { o, lie, on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, k: 0, yaw: 0, still: false }; this.shedding.push(s); return s; }
  shed(s, x, y, z, vx, vy, vz) { Object.assign(s, { on: true, x, y, z, vx, vy, vz, k: 0, yaw: this.face, still: false }); s.o.visible = true; }
  sheds(dt, w) {
    for (const s of this.shedding) {
      if (!s.on) { if (this.half === 2 && this.torn >= 1) { const a = this.face + 2.4 + this.shedding.indexOf(s); this.shed(s, this.x + Math.sin(a) * 2.6, s.lie.y, this.z + Math.cos(a) * 2.6, 0, 0, 0); s.still = true; s.k = 1; } else continue; }   /* a guardian found lying dead has long since lost it */
      if (!s.still) { s.vy -= 13 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.k = Math.min(1, s.k + dt * 1.6); if (w && w.blocked && w.blocked(s.x, s.z, 0.4)) s.vx = s.vz = 0; if (s.y < s.lie.y && s.vy < 0) { s.y = s.lie.y; if (s.vy < -2.2) { s.vy *= -0.32; s.vx *= 0.5; s.vz *= 0.5; if (w && w.puff) w.puff(s.x, s.z, 0, 0, 4); if (w && w.snd) w.snd('slump', 1, s); } else { s.still = true; s.k = 1; } } }
      s.o.position.set(s.x, s.y, s.z); s.o.rotation.set(s.lie.x * s.k, s.yaw + s.lie.turn * s.k, s.lie.z * s.k);
    }
  }
}
