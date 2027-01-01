/* Camera, sun and moon, and the small set of real lights that move to wherever they are needed. */
import * as T from '../three.module.min.js';
import { U } from './paint.js'; import { lights } from './scene.js'; import { V, clamp, mix, smooth } from './shapes.js';
const C = h => new T.Color(h);
/* the slow turn of the hours. t 0..1: dusk, night, deep night, before dawn, grey day */
const SKY = [
  { t: 0, sun: C(0xe08a50), k: 2.0, dir: [-.75, .55, .35], up: C(0x4a5878), down: C(0x3a2a22), h: .80, fog: C(0x2a2430), mist: C(0x5a4650), rim: C(0xe09a6a) },
  { t: .18, sun: C(0x7ba4ee), k: 2.2, dir: [-.8, .85, .12], up: C(0x2f4a80), down: C(0x10141e), h: .60, fog: C(0x0a1424), mist: C(0x2a4262), rim: C(0x7fa8f0) },
  { t: .62, sun: C(0x6f9cf0), k: 2.1, dir: [-.35, .95, .3], up: C(0x2b467c), down: C(0x0d1219), h: .56, fog: C(0x081120), mist: C(0x243c5c), rim: C(0x7fa8f0) },
  { t: .78, sun: C(0xb9b2c8), k: 2.0, dir: [.7, .6, -.2], up: C(0x5a6a88), down: C(0x24242a), h: .95, fog: C(0x252c38), mist: C(0x5c6676), rim: C(0xb8c0d8) },
  { t: .9, sun: C(0xe8cfa8), k: 2.7, dir: [.6, .9, .3], up: C(0x7484a0), down: C(0x383028), h: 1.0, fog: C(0x3c4248), mist: C(0x7c8288), rim: C(0xd8ccb4) },
  { t: 1, sun: C(0xe08a50), k: 2.0, dir: [-.75, .55, .35], up: C(0x4a5878), down: C(0x3a2a22), h: .80, fog: C(0x2a2430), mist: C(0x5a4650), rim: C(0xe09a6a) } ];
export class View {
  constructor(scene, low) {
    this.cam = new T.PerspectiveCamera(31, 1, 1, 90); this.yaw = .36; this.pitch = .86; this.dist = 14.9; this.zoom = 1; this.at = V(0, 0, 21); this.kick = V(); this.kv = V(); this.shake = 0; this.pull = null; this.low = low; this.day = .25; this.inside = 0; this.rainK = 0;
    const s = this.sun = new T.DirectionalLight(0xffffff, 2); s.castShadow = true; s.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048); const c = s.shadow.camera; c.left = c.bottom = -25; c.right = c.top = 25; c.near = 1; c.far = 70; s.shadow.bias = -.0006; s.shadow.normalBias = .05; s.shadow.radius = 3; scene.add(s, s.target); this.hemi = new T.HemisphereLight(0xffffff, 0x000000, 1); scene.add(this.hemi);
    this.pool = []; for (let i = 0; i < (low ? 4 : 6); i++) { const l = new T.PointLight(0xffffff, 0, 8, 1.6); scene.add(l); this.pool.push({ l, src: null, k: 0 }); } this.extra = []; /* lights that belong to things that move: { x, y, z, c, k, range } */
    this.lamp = new T.PointLight(0xffdcb8, 5.5, 5.5, 1.4); scene.add(this.lamp);
  }
  size(w, h) { this.cam.aspect = w / h; this.tall = w / h < 1; this.cam.fov = w / h < 1 ? 42 : 31; this.cam.updateProjectionMatrix(); }
  bump(x, z, k) { this.kv.x += x * k; this.kv.z += z * k; }
  tick(dt, hero, T_, want = {}) {
    /* follow */ const f = this.follow || (this.follow = V(hero.x, hero.y, hero.z)), a = 1 - Math.exp(-dt * (want.fast || 5.2)), tx = want.x ?? hero.x + (hero.vx || 0) * .22, tz = want.z ?? hero.z + (hero.vz || 0) * .22; f.x += (tx - f.x) * a; f.z += (tz - f.z) * a; f.y += ((want.y ?? hero.y) - f.y) * (1 - Math.exp(-dt * 3.4)); this.zoom += ((want.zoom || 1) - this.zoom) * (1 - Math.exp(-dt * (want.ease || 2.2))); this.py = mix(this.py ?? this.pitch, want.pitch ?? this.pitch, 1 - Math.exp(-dt * 2)); this.yw = mix(this.yw ?? this.yaw, want.yaw ?? this.yaw, 1 - Math.exp(-dt * 2));
    this.kv.addScaledVector(this.kick, -260 * dt).multiplyScalar(Math.exp(-15 * dt)); this.kick.addScaledVector(this.kv, dt); this.shake = Math.max(0, this.shake - dt * 2.4); const sh = this.shake ** 2 * .22, D = this.dist * this.zoom * (this.tall ? 1.05 : 1), cp = Math.cos(this.py), c = this.cam;
    this.at.set(f.x + this.kick.x + Math.sin(T_ * 47) * sh, f.y + 1.0 + Math.sin(T_ * 61) * sh, f.z + this.kick.z); c.position.set(this.at.x + Math.sin(this.yw) * cp * D, this.at.y + Math.sin(this.py) * D, this.at.z + Math.cos(this.yw) * cp * D); c.lookAt(this.at); /* slide the picture up, to leave room for words under it */ this.up = mix(this.up || 0, want.lift || 0, 1 - Math.exp(-dt * 2)); if (this.up > .002) c.setViewOffset(innerWidth, innerHeight, 0, innerHeight * this.up, innerWidth, innerHeight); else if (c.view?.enabled) c.clearViewOffset(); c.updateMatrixWorld(); U.uHero.value.set(hero.x, hero.y, hero.z); U.uHeroV.value.set(hero.x, hero.y + 1, hero.z).applyMatrix4(c.matrixWorldInverse);
    /* hours */ const d = this.day % 1; let i = 0; while (i < SKY.length - 2 && SKY[i + 1].t <= d) i++; const A = SKY[i], B = SKY[i + 1], t = smooth(A.t, B.t, d), I = this.inside, rn = this.rainK; const mc = (o, k) => o.copy(A[k]).lerp(B[k], t);
    mc(this.sun.color, 'sun'); let k = mix(A.k, B.k, t) * (1 - .45 * rn); mc(this.hemi.color, 'up'); mc(this.hemi.groundColor, 'down'); let h = mix(A.h, B.h, t); mc(U.uFogC.value, 'fog'); mc(U.uMistC.value, 'mist'); mc(U.uRimC.value, 'rim');
    const sd = this.sd || (this.sd = V()); sd.set(...A.dir).lerp(V(...B.dir), t).normalize(); if (I > 0) { sd.lerp(V(.12, .62, -.78).normalize(), I).normalize(); this.sun.color.lerp(C(0xffa066), I); k = mix(k, 1.5 + .12 * Math.sin(T_ * 9) + .08 * Math.sin(T_ * 23), I); this.hemi.color.lerp(C(0x4c4a62), I); this.hemi.groundColor.lerp(C(0x2c1c14), I); h = mix(h, .85, I); U.uFogC.value.lerp(C(0x120806), I); U.uRimC.value.lerp(C(0xe08a50), I * .85); }
    this.gl = mix(this.gl || 0, this.gloom || 0, 1 - Math.exp(-dt * 3)); this.sun.intensity = k * (1 - this.gl); this.hemi.intensity = h * 1.25 * (1 - this.gl * .7); U.uInside.value = I; U.uFogK.value = mix(.026 + .02 * rn, .016, I); const e = 50 / (this.sun.shadow.mapSize.x), P = this.sun.target.position; P.set(Math.round((f.x - 1.5) / e) * e, f.y, Math.round((f.z - 4) / e) * e); this.sun.position.copy(P).addScaledVector(sd, 34);
    /* the nearest fires get the real lights */
    const all = this.extra.concat(lights), v = this.at; for (const q of all) q.d = Math.hypot(q.x - v.x, q.z - v.z, (q.y - v.y) * .6) - q.range * .6 - (q.first ? 50 : 0); all.sort((p, q) => p.d - q.d); const best = all.slice(0, this.pool.length); for (const p of this.pool) if (p.src && !best.includes(p.src)) { p.k -= dt * 4; if (p.k <= 0) { p.src = null; p.k = 0; } } for (const q of best) if (!this.pool.some(p => p.src === q)) { const p = this.pool.find(p => !p.src); if (p) { p.src = q; p.k = q.first ? 1 : 0; } } for (const p of this.pool) { const q = p.src; if (!q) { p.l.intensity = 0; continue; } if (best.includes(q)) p.k = Math.min(1, p.k + dt * 3); const fl = q.still ? 1 : 1 + .10 * Math.sin(T_ * 11 + (q.p || 0) * 5) + .07 * Math.sin(T_ * 23 + (q.p || 0) * 3); p.l.position.set(q.x, q.y, q.z); p.l.color.copy(q.c); p.l.distance = q.range * 1.5; p.l.intensity = q.k * .62 * fl * p.k; }
    this.lamp.position.set(hero.x + Math.sin(this.yw) * .9, hero.y + 2.1, hero.z + Math.cos(this.yw) * .9);
  }
}
