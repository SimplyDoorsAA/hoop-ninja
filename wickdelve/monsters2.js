/* Three more monsters, built in code from Adem's pictures. Each faces +z, like the hero.
   Mudling: a slow lump of mud that lifts both arms and slams the floor around it (a warned ring).
   Lamp Moth: a small flier that circles, then dives in a straight line (a warned lane).
   Frog Archer: keeps its distance, takes aim along a thin line, shoots, and hops away when you get close.
   Rules are in step(), movement of the parts is in pose(), as in monster.js. */
import * as T from './three.module.min.js';
import { grim, horror } from './gore.js';
import { Shape, C, hash, lerp, turnTo, getKit } from './monster.js';

const _box = new T.Box3(), PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const MUD = { r: 0.55, hp: 60, walk: 1.5, near: 1.45, reach: 1.85, lift: 0.8, hit: 12 };
export const MOTH = { r: 0.38, hp: 20, fly: 3.4, ring: 3.3, ready: 0.6, dive: 9.5, diveFor: 0.55, hit: 7, high: 1.2 };
export const FROG = { r: 0.42, hp: 32, walk: 2.1, keep: [4.2, 7.5], aim: 0.95, lock: 0.25, arrow: 13, hit: 9, far: 16, hop: 0.45, hopNear: 2.3 };

/* ---------- what all three share ---------- */
let discGeo = null;
const POPCOL = { mud: 0x8a6b3c, moth: 0xd8b25a, frog: 0x5f9a4a, puff: 0xc46a9c, tick: 0xd8632a, chant: 0x7a5ab0, soot: 0x4a4a58, dig: 0x8a7a6a, twin: 0xe0b040, mire: 0x6a7a3a, warden: 0xd89a3a, bell: 0xb08a4a, eel: 0x4a7a8a, dim: 0x5a5a80, bellows: 0xb0562a, wright: 0x9a8ab0, astro: 0x5a6aa0, pilgrim: 0x8ad0d0, tide: 0x2a5a80 };
const _v = new T.Vector3();
const WINDS = { wind: 1, lift: 1, aim: 1, fuse: 1, ready: 1, warn: 1, draw: 1, charge: 1, cast: 1, toll: 1, up: 1, hop: 1 };
const TOPPLE = { mud: 0.5, chant: 0.5, tick: 0.6, dig: 0.6, mire: 0.75, warden: 0.6, eel: 0.6, dim: 0.6, bellows: 0.8, wright: 0.6, astro: 0.6, pilgrim: 0.6, tide: 0.7 };   /* the Bellwright tips over in its own pose */   /* kinds that fall over backwards when beaten, and how high their middle rests (in body sizes) once they lie */
export class Mob {
  constructor(scene, calm, spec, barY, rough = 0.85) {
    const kit = this.kit = getKit(); this.calm = calm; this.spec = spec; this.r = spec.r; this.on = false; this.J = {}; this.barY = barY; this.scene = scene;
    this.m = grim(new T.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0, bumpMap: kit.bump, bumpScale: 0.6, side: T.DoubleSide, emissive: 0x000000 }));
    const root = this.root = new T.Group(), bod = this.bod = new T.Group(); root.rotation.order = bod.rotation.order = 'YXZ'; root.add(bod); scene.add(root); root.visible = false;
    this.bar = new T.Group(); scene.add(this.bar); this.bars = [[0x0a0f14, 0.96, 0.15], [0xe2603c, 0.88, 0.08]].map(([c, w, h], i) => { const q = new T.Mesh(kit.flat, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: i ? 1 : 0.8, depthTest: false, depthWrite: false, toneMapped: false })); q.scale.set(w, h, 1); q.renderOrder = 10 + i; this.bar.add(q); return q; }); this.bar.visible = false;
  }
  part(geo, up, x = 0, y = 0, z = 0, mt = this.m) { const o = new T.Mesh(geo, mt); o.position.set(x, y, z); o.castShadow = o.receiveShadow = mt === this.m; up.add(o); return o; }
  lane(col) {   // a warning strip on the floor that fills up
    const L = new T.Group(); this.scene.add(L); L.visible = false; L.q = [0.26, 0.44].map((o, i) => { const q = new T.Mesh(this.kit.flat, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: o, depthWrite: false, toneMapped: false })); q.rotation.x = -PI / 2; q.position.y = 0.03 + i * 0.012; q.renderOrder = 2 + i; L.add(q); return q; }); return L;
  }
  showLane(L, on, wide, long, fill) { L.visible = on; if (!on) return; L.position.set(this.x, 0, this.z); L.rotation.y = this.face; L.q.forEach((o, i) => { const l = Math.max(0.05, long * (i ? fill : 1)); o.scale.set(wide, l, 1); o.position.z = l / 2; }); }
  disc(col, col2 = col) {   // a warning circle on the floor that fills up
    const R = new T.Group(); this.scene.add(R); R.visible = false; discGeo = discGeo || new T.CircleGeometry(1, 40);
    R.q = [[col2, 0.22], [col, 0.6]].map(([c, o], i) => { const q = new T.Mesh(discGeo, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false })); q.rotation.x = -PI / 2; q.position.y = 0.03 + i * 0.012; q.renderOrder = 2 + i; R.add(q); return q; }); return R;
  }
  showDisc(R, on, x, z, rad, fill) { R.visible = on; if (!on) return; R.position.set(x, 0, z); R.q[0].scale.setScalar(rad); R.q[1].scale.setScalar(rad * Math.max(0.05, fill)); }
  get alive() { return this.on && this.state !== 'die'; }
  spawn(x, z, face, wait) { Object.assign(this, { on: true, x, z, face, hp: this.spec.hp, top: this.spec.hp, cd: 1.3 + wait, kx: 0, kz: 0, v: 0, walk: 0, flash: 0, popped: false, was: '', cut: -1, axeCut: 0, reel: 0, J: {}, seen: false, age: Math.random() * 9 }); this.set('rise', 1); const fx = this.w && this.w.fx; if (fx) { const c = POPCOL[this.kind] || 0xa08a6a; fx.ring(x, z, this.boss ? 4 : 1.4, c, 0.5); fx.flash(x, 0.6, z, c, this.boss ? 4 : 1.8, 0.25); if (this.boss) fx.beam(x, z, 1.2, c, 0.8); }   /* arrives with a flash, so you see where it came up */ }
  gone() { this.on = false; this.root.visible = this.bar.visible = false; }
  set(state, st) { this.state = state; this.st = this.st0 = st; }
  hit(dmg, hx, hz, kb) {
    this.hp -= dmg; this.flash = 1; this.seen = true; this.reel = 0.28; const d = Math.hypot(this.x - hx, this.z - hz) || 1; this.kx += (this.x - hx) / d * kb * this.push; this.kz += (this.z - hz) / d * kb * this.push;
    if (this.hp <= 0) { this.set('die', this.boss ? 1.5 : 2.4); this.flash = 0.3; this.lift = undefined; this.fell?.(); const still = (this.boss && !TOPPLE[this.kind]) || this.kind === 'puff' || this.kind === 'twin', v = still ? 0 : this.boss ? 0.5 : 1.7 + Math.min(4, kb) * 0.35, nx = (this.x - hx) / d, nz = (this.z - hz) / d, f = nx * Math.sin(this.face) + nz * Math.cos(this.face), sd = nx * Math.cos(this.face) - nz * Math.sin(this.face); this.kx = this.kz = 0; this.dvx = nx * v; this.dvz = nz * v; this.dvy = 0; this.dy = 0; this.hits = 0; this.fallA = 0; this.spx = -f; this.spz = -sd; this.tum = still ? 0 : 1; if (this.boss && !still) { const sgn = this.x - hx >= 0 ? 1 : -1; this.faceTo = this.kind === 'bellows' ? 0.3 * sgn : -sgn * PI / 2 + 0.35 * sgn;   /* the round Bellows only slumps back, its face to the player */ this.spx = -1; this.spz = 0; this.dvx = sgn * 0.5; this.dvz = 0; } }   /* a guardian turns as it reels and goes down on its back across the hall, face up, so the player sees who they beat */   /* the killing blow staggers it: it reels back a step, topples away from the hit, lies still, then sinks into the floor */ else this.hurt?.(); return { dmg, front: false, dead: this.hp <= 0 };
  }
  tick(dt, w) { this.w = w; const P = w.P, dx = P.x - this.x, dz = P.z - this.z, d = Math.hypot(dx, dz) || 1; this.st -= dt; if (this.boss && this.state === 'die' && this.st < 0.001) this.st = 0.001; else this.age += dt;   /* a fallen guardian lies still: no breathing, no bobbing */   /* a beaten guardian is never cleared away: its body stays until the hero leaves the floor */ this.cd -= dt; this.reel -= dt; return { P, d, off: turnTo(Math.atan2(dx, dz), this.face) }; }
  go(dt, w, vx, vz) { this.x += (vx + this.kx) * dt; this.z += (vz + this.kz) * dt; const k = Math.exp(-7 * dt); this.kx *= k; this.kz *= k; w.keepIn(this); }
  e(n, to, r, dt) { const v = this.J[n] === undefined ? to : this.J[n]; return (this.J[n] = v + (to - v) * (1 - Math.exp(-r * dt))); }
  q() { return this.st0 ? 1 - Math.max(0, this.st) / this.st0 : 1; }
  end(dt, cam) {   // the flash when hit, the shrink when beaten, and the life bar
    this.flash = Math.max(0, this.flash - dt * 7); const s = this.state, fx = this.w && this.w.fx, die = s === 'die', at = this.burst ? 0 : this.boss ? 1.05 : this.kind === 'twin' ? 0.3 : 2.38,   /* a Puffcap stays put for its last cloud; a Twinwick has no body to throw */ u = die ? this.st0 - this.st : 0, hot = die ? 0 : WINDS[s] ? this.q() : 0;
    this.m.emissive.setRGB(1, die ? 0.9 : 0.86 - 0.5 * hot, die ? 0.8 : 0.66 - 0.5 * hot).multiplyScalar(this.flash * 0.12 + (this.glow || 0) + hot * (die ? 0.1 : 0.3));   /* glows hotter as an attack winds up, and white just before it bursts */
    if (fx) {
      if (die && this.tum && (this.boss || !this.popped)) {   /* knocked down by the blow */
        const fr = Math.exp(-5 * dt); this.dvx *= fr; this.dvz *= fr; this.x += this.dvx * dt; this.z += this.dvz * dt; this.w.keepIn(this);
        const R = this.root, top = TOPPLE[this.kind], wl = Math.hypot(this.spx, this.spz) || 1;
        if (top) {   /* it goes over backwards, away from the blow: slowly at first, then it drops like a felled thing, and lands on its back */
          const A = this.kind === 'bellows' ? 0.85 : 1.4, c = this.bod.position.y + this.r * 0.9;
          if (u > (this.boss ? 0.25 : 0.1) && this.fallA < A) { this.fallA = Math.min(A, this.fallA + dt * (this.boss ? 0.5 + 5 * this.fallA : 1.1 + 8 * this.fallA));   /* a guardian sways first, then goes over slowly and lands hard */ if (this.fallA >= A) { this.hits = 1; this.landT = u; this.dvx *= 0.3; this.dvz *= 0.3; this.w.puff(this.x, this.z, 0, 0, 4); if (this.boss) { for (let i = 0; i < 6; i++) { const q = i * 1.05; this.w.puff(this.x + Math.sin(q) * this.r * 1.2, this.z + Math.cos(q) * this.r * 1.2, 0, 0, 5); } if (this.w.thud) this.w.thud(this.x, this.z); if (this.w.gore) this.w.gore.pool(this.x + this.spx / wl * -this.r * 1.6, this.z + this.spz / wl * -this.r * 1.6, this.kind, this.r * 2.2 + 1.2); } else { if (this.w.gore) this.w.gore.pool(this.x, this.z, this.kind, this.r * 2.2); fx.wisp(this.x, 0.5, this.z, 3); } } }
          const k = this.fallA / A, settle = this.hits ? Math.max(0, 1 - (u - this.landT) / 0.24) : 0, a = this.fallA - (this.hits ? 0.09 * Math.sin(settle * Math.PI) : 0);   /* one small bounce as it lands */
          R.rotation.x = this.spx / wl * a; R.rotation.z = this.spz / wl * a; _v.set(0, c, 0).applyEuler(R.rotation); R.position.x = this.x - _v.x; R.position.z = this.z - _v.z; R.position.y += (this.r * top - c) * k * k + c - _v.y;
        } else {   /* the others crumple in their own way (their own pose); the blow only rocks them back for a moment */
          if (!this.hits && u > 0.5) { this.hits = 1; this.dvx *= 0.3; this.dvz *= 0.3; this.w.puff(this.x, this.z, 0, 0, 4); if (this.w.gore) this.w.gore.pool(this.x, this.z, this.kind, this.r * 2.2); fx.wisp(this.x, 0.5, this.z, 3); }
          const rk = Math.max(0, 1 - u / 0.3); R.rotation.x = this.spx / wl * 0.3 * Math.sin(rk * Math.PI); R.rotation.z = this.spz / wl * 0.3 * Math.sin(rk * Math.PI); R.position.x = this.x; R.position.z = this.z; if (this.kind === 'frog') R.position.y -= 0.28 * Math.min(1, u / 0.5);   /* its fallen pose would hang above the floor */
        }
        this.tum = 2; const sink = this.boss ? 0 : Math.max(0, (u - (this.st0 - 0.8)) / 0.8); R.position.y -= sink * (0.45 + this.r * 0.7);   /* then the floor takes it, slowly */
      } else if (!die && this.tum) { this.tum = 0; this.root.rotation.x = this.root.rotation.z = 0; }
      if (this.boss && die && this.tum) { const d = Math.atan2(Math.sin(this.faceTo - this.face), Math.cos(this.faceTo - this.face)); this.face += d * Math.min(1, dt * 7); this.root.rotation.y = this.face; if (this.m.emissive) this.m.emissive.setScalar(0.03 * Math.min(1, (this.st0 - this.st) / 1.2)); }   /* and a little light stays on the body, so it never reads as a black lump */
      if (this.boss && die) { const R = this.root; if (this.st > 0.0011 || this.lift === undefined) { R.updateMatrixWorld(true); _box.setFromObject(R); this.lift = Math.max(0, -0.1 - _box.min.y); R.position.y += this.lift; this.liftY = R.position.y; } else R.position.y = this.liftY; }   /* a guardian's body rests on the floor, never half inside it */
      if (die && !this.popped && this.st0 - this.st >= at) { this.popped = true; if (this.boss) { if (!TOPPLE[this.kind]) { for (let i = 0; i < 5; i++) { const a = i * 1.26; this.w.puff(this.x + Math.sin(a) * this.r, this.z + Math.cos(a) * this.r, 0, 0, 5); } if (this.w.gore) this.w.gore.pool(this.x + this.r * 1.4, this.z, this.kind, this.r * 2.2 + 1.2); } }   /* a guardian comes down hard: dust, a slow beat, one wide pool. No burst, no sparks */
        else if (this.burst) { fx.death(this.x, this.z, POPCOL[this.kind] || 0xa08a6a, this.r * 2.2, false); if (this.w.gore) this.w.gore.burst(this.x, this.z, this.kind, this.r * 2.2, false, POPCOL[this.kind]); } else if (this.kind === 'twin') fx.wisp(this.x, 0.6, this.z, 3); }   /* only guardians and things that blow themselves up still burst */
      if (WINDS[this.was] && !WINDS[s] && s !== 'walk' && s !== 'fly' && s !== 'die' && s !== 'daze' && s !== 'rest') fx.flash(this.x, 0.8, this.z, 0xff8a5a, this.boss ? 3.2 : 1.7, 0.16);   /* the moment an attack lets go */
    }
    this.m.userData.wound.value = die ? Math.min(this.m.userData.wound.value, this.boss ? 0.45 : 0.3) : 0.12 + 0.88 * (1 - clamp(this.hp / (this.top || this.spec.hp), 0, 1) * (this.boss ? 1 : 0.6) - (this.boss ? 0 : 0.4));   /* a beaten body keeps its own skin: it is bloodied, not painted red */ { const E = this.eyeM; if (E) { const k = Math.max(E.color.r, E.color.g, E.color.b); E.color.setRGB(k, k * 0.1, k * 0.04); if (die && this.boss) E.color.multiplyScalar(Math.max(0, 1 - (this.st0 - this.st) / 0.8)); } }   /* wounds show, and every eye burns red */
    this.was = s; if (die && !this.boss && !this.tum && this.kind !== 'twin' && !this.burst && !this.popped) { const k = Math.min(1, u / 0.45), sk = Math.max(0, (u - (this.st0 - 0.8)) / 0.8), e = k * k * (3 - 2 * k); this.root.scale.set((1 + 0.28 * e) * (1 - sk), (1 - 0.72 * e) * (1 - sk), (1 + 0.28 * e) * (1 - sk)); if (e >= 1 && !this.hits) { this.hits = 1; if (this.w.gore) this.w.gore.pool(this.x, this.z, this.kind, this.r * 2.2); if (fx) fx.wisp(this.x, 0.5, this.z, 3); } }   /* a rooted thing sags flat where it stands */
    else this.root.scale.setScalar(die && this.popped && !this.boss ? 0.001 : 1);
    const B = this.bar; B.visible = this.seen && this.state !== 'die'; if (B.visible) { B.position.set(this.x, this.barY, this.z); B.quaternion.copy(cam.quaternion); const f = clamp(this.e('bar', this.hp / (this.top || this.spec.hp), 14, dt), 0.001, 1); this.bars[1].scale.x = 0.88 * f; this.bars[1].position.x = -0.44 * (1 - f); }
  }
}

/* ---------- the Mudling ---------- */
const mudA = C(0x69703a), mudB = C(0x444a24), mudC = C(0x7e8548), stone = C(0x8c8d90), leaf = C(0x5c9a44), leafD = C(0x356b2c);
const mudPaint = k => (u, v) => { const g = hash(Math.round(u * 5 + k), Math.round(v * 7), k), h = hash(Math.round(u * 23), Math.round(v * 23), k + 1); return lerp(lerp(mudB, mudA, 1.05 - u * 0.75), g > 0.7 ? mudC : mudB, g > 0.7 ? 0.55 : g < 0.25 ? 0.5 : 0).multiplyScalar(0.9 + h * 0.2); };   // wet dark blotches and dry pale ones
let mudKit = null;
function makeMud() {
  const B = new Shape();   // one pear-shaped lump: belly below, head on top, no neck
  B.grid(18, 22, (u, v) => { const a = v * PI * 2 + PI, y = 0.3 + 1.14 * u, w = (u < 0.3 ? 0.55 * Math.sqrt(1 - ((0.3 - u) / 0.36) ** 2) : mix(0.55, 0.37, soft((u - 0.3) / 0.42)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.7) / 0.3) ** 2))), lump = 1 + 0.05 * Math.sin(a * 3 + u * 9) * Math.sin(u * PI);
    return [Math.sin(a) * w * lump, y, Math.cos(a) * w * 0.88 * lump + 0.03 * Math.sin(u * PI), mudPaint(1)(1 - u, v)]; }, true);
  for (const [x, y, z, r] of [[-0.12, 0.5, 0.47, 0.05], [0.05, 0.7, 0.5, 0.04], [0.2, 0.86, 0.43, 0.05], [0.33, 0.56, 0.36, 0.06], [-0.24, 0.62, 0.42, 0.05], [-0.36, 0.8, -0.3, 0.06], [0.2, 0.6, -0.42, 0.07], [-0.1, 0.92, -0.42, 0.045], [0.5, 0.74, 0.04, 0.05]]) B.ball(x, y, z, r * 1.2, r * 0.9, r, (u, v) => stone.clone().multiplyScalar(0.75 + hash(u * 9 | 0, v * 9 | 0) * 0.4), 5, 7);
  B.grid(2, 12, (u, v) => { const a = (v * 2 - 1) * 0.42; return [Math.sin(a) * 0.392, 1.08 - 0.04 * (a / 0.42) ** 2 + (u - 0.5) * 0.034, Math.cos(a) * 0.392 * 0.88 + 0.03, mudB.clone().multiplyScalar(0.35)]; });   // a small frown
  for (const [x, z, h, l] of [[0, 0, 0.36, 0], [-0.07, -0.02, 0.27, -0.09], [0.07, 0.01, 0.29, 0.1], [0.01, -0.06, 0.22, 0.02]]) B.horn([[x, 1.4, z], [x + l * 0.4, 1.4 + h * 0.6, z], [x + l, 1.4 + h, z - 0.03]], 0.034, u => lerp(leafD, leaf, u * 1.4), 6);
  const arm = sd => { const S = new Shape(); S.ball(-sd * 0.03, 0.02, 0, 0.19, 0.2, 0.17, mudPaint(3), 7, 10); S.tube([0, 0, 0], [sd * 0.36, -0.42, 0.02], 0.125, 0.13, mudPaint(4), 10, 5); S.ball(sd * 0.37, -0.44, 0.02, 0.135, 0.11, 0.13, mudPaint(5), 7, 10);
    for (const [x, y, z, l] of [[0.3, -0.5, 0.07, 0.1], [0.38, -0.52, -0.03, 0.15], [0.45, -0.5, 0.06, 0.08], [0.2, -0.3, 0, 0.1], [0.1, -0.18, 0.02, 0.07]]) { S.tube([sd * x, y + 0.06, z], [sd * x, y - l, z], 0.03, 0.016, () => mudB.clone().lerp(mudA, 0.5), 6, 2); S.ball(sd * x, y - l, z, 0.026, 0.034, 0.026, () => mudB.clone().lerp(mudA, 0.5), 5, 6); }   // drips, each ending in a drop
 return S.done(); };
  const leg = new Shape(); leg.ball(0, -0.12, 0, 0.16, 0.2, 0.17, mudPaint(6), 7, 10); leg.ball(0, -0.265, 0.04, 0.165, 0.08, 0.21, mudPaint(7), 6, 10);
  return { body: B.done(), armL: arm(1), armR: arm(-1), leg: leg.done(), ring: new T.CircleGeometry(1, 40) };
}
export const mudParts = () => (mudKit = mudKit || makeMud());
export class Mudling extends Mob {
  constructor(scene, calm) {
    super(scene, calm, MUD, 1.95); const k = mudKit = mudKit || makeMud(); this.push = 0.55; this.glow = 0.035;
    this.body = this.part(k.body, this.bod); this.arms = [1, -1].map(sd => this.part(sd > 0 ? k.armL : k.armR, this.bod, sd * 0.4, 0.98, 0.02)); this.legs = [1, -1].map(sd => this.part(k.leg, this.root, sd * 0.22, 0.36, 0));
    this.eyeM = new T.MeshBasicMaterial({ color: 0xfff2a8, toneMapped: false }); for (const x of [1, -1]) this.part(this.kit.eye, this.bod, x * 0.165, 1.2, 0.305, this.eyeM).scale.set(0.055, 0.04, 0.05);
    this.bod.add(horror(T, { key: 'mud', geo: k.body, maw: { y: 0.98, w: 0.27, h: 0.2, n: 8, bend: 0.05, fang: 0.13 }, horns: [[0.2, 1.36, 0.02, 0.4, 0.06, -0.25, -0.7], [-0.2, 1.36, 0.02, 0.4, 0.06, -0.25, 0.7]] }));
    this.ring = new T.Group(); scene.add(this.ring); this.ring.visible = false; this.rings = [0.22, 0.6].map((o, i) => { const q = new T.Mesh(k.ring, new T.MeshBasicMaterial({ color: i ? 0xd9c24a : 0xe8d870, transparent: true, opacity: o, depthWrite: false, toneMapped: false })); q.rotation.x = -PI / 2; q.position.y = 0.03 + i * 0.012; q.renderOrder = 2 + i; this.ring.add(q); return q; });
  }
  gone() { super.gone(); this.ring.visible = false; }
  step(dt, w) {
    if (!this.on) return; const { d, off } = this.tick(dt, w), s = this.state; let go = 0;
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (Math.random() < 0.4) w.puff(this.x, this.z, 0, 0, 1); if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'lift') { if (this.q() < 0.4) this.face += clamp(off, -1.5 * dt, 1.5 * dt); if (this.st <= 0) { this.set('slam', 0.5); this.done = false; } }
    else if (s === 'slam') { if (!this.done && this.q() > 0.22) { this.done = true; w.slam(this.x + Math.sin(this.face) * 0.5, this.z + Math.cos(this.face) * 0.5); if (d < MUD.reach) w.hurt(MUD.hit, this.x, this.z, 7); } if (this.st <= 0) { this.set('walk', 0); this.cd = 1.5 + Math.random(); } }
    else { this.face += clamp(off, -2.2 * dt, 2.2 * dt); if (d > this.r + 0.6 && this.reel <= 0 && !w.calmDown) go = MUD.walk; if (!w.calmDown && this.cd <= 0 && d < MUD.near) this.set('lift', MUD.lift); }
    this.v += (go - this.v) * (1 - Math.exp(-8 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v);
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, t = this.age, calm = this.calm, q = this.q(), e = (n, to, r) => this.e(n, to, r, dt); this.walk += Math.max(0, this.v) * dt * 4.2; const w = this.walk, go = clamp(this.v / 1.2, 0, 1), breath = calm ? 0 : Math.sin(t * 1.7);
    let y = 0, pitch = 0, roll = Math.cos(w) * 0.09 * go, sy = 1 + breath * 0.015, sx = 1, az = 0.12 + breath * 0.03, ax = Math.sin(w) * 0.25 * go, eye = 1, rate = 12; const L = [Math.sin(w) * 0.55 * go, -Math.sin(w) * 0.55 * go];
    if (s === 'rise') { sy = 0.08 + 0.92 * soft(q * 1.15); sx = 1.5 - 0.5 * soft(q * 1.15); rate = 60; }
    if (s === 'lift') { const a = soft(q / 0.55); az = mix(0.12, 2.35, a); sy = 1 + 0.13 * a; sx = 1 - 0.05 * a; pitch = -0.16 * a; eye = 1 + 1.6 * a; roll = calm ? 0 : Math.sin(t * 50) * 0.02 * a; rate = 20; }
    if (s === 'slam') { const a = 1 - soft((q - 0.55) / 0.45); az = mix(0.12, 0.5, a); ax = -1.35 * a; sy = 1 - 0.24 * a; sx = 1 + 0.14 * a; pitch = 0.34 * a; rate = 34; }
    if (s === 'die') { const a = soft((this.st0 - this.st) / 0.5); sy = 1 - 0.3 * a; sx = 1 + 0.12 * a; az = 0.55 * a; ax = -0.5 * a;   /* arms fall slack, one a little higher than the other, not stiffly out */ eye = 1 - 0.55 * a; rate = 30; }
    if (this.reel > 0 && s === 'walk') { sy -= 0.1; sx += 0.07; }
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face;
    const SY = e('sy', sy, rate), SX = e('sx', sx, rate); this.bod.scale.set(SX, SY, SX); this.bod.position.y = e('y', y, rate); this.bod.rotation.set(e('pitch', pitch, rate), 0, e('roll', roll, rate));
    const AZ = e('az', az, rate), AX = e('ax', ax, rate); this.arms.forEach((o, i) => { const sd = i ? -1 : 1; o.rotation.set(AX * (s === 'slam' ? 1 : sd), 0, sd * AZ); });
    this.legs.forEach((o, i) => { o.rotation.x = e('l' + i, L[i], rate); o.position.y = 0.36 + Math.abs(Math.sin(o.rotation.x)) * 0.05; o.scale.set(SX, Math.min(1, SY * 1.2), SX); o.visible = SY > 0.4; });
    this.eyeM.color.setRGB(1, 0.93, 0.6).multiplyScalar(e('eye', eye, 12) * 0.85);
    const R = this.ring, wave = s === 'slam' && q > 0.22 && q < 0.75; R.visible = s === 'lift' || wave; this.rings[1].material.opacity = wave ? 0.75 * (1 - (q - 0.22) / 0.53) : 0.6; this.rings[0].visible = !wave;
    if (wave) { R.position.set(this.x, 0, this.z); this.rings[1].scale.setScalar((MUD.reach + 0.1) * (0.35 + 0.65 * soft((q - 0.22) / 0.3))); }   // the slam spreads out across the ring
    else if (R.visible) { R.position.set(this.x, 0, this.z); this.rings[0].scale.setScalar(MUD.reach + 0.1); this.rings[1].scale.setScalar((MUD.reach + 0.1) * Math.max(0.05, soft(q))); }
    this.end(dt, cam);
  }
}

/* ---------- the Lamp Moth ---------- */
const fur = C(0xe6d6a6), furD = C(0xb79f6c), tan = C(0x9a7f52), spot = C(0xf2c24e);
let mothKit = null;
function makeMoth() {
  const fluff = k => (u, v) => lerp(furD, fur, 0.35 + hash(Math.round(u * 14), Math.round(v * 18), k) * 0.75);
  const B = new Shape(); const fuzz = (x, y, z, rx, ry, rz, k) => B.grid(12, 18, (u, v, j, i) => { const a = u * PI, b = v * PI * 2, q = Math.sin(a), n = hash(j, i % 18, k), h = 0.94 + n * 0.22; return [x + Math.sin(b) * q * rx * h, y + Math.cos(a) * ry * h, z + Math.cos(b) * q * rz * h, lerp(furD, fur, 0.3 + n * 0.8)]; });   // a ball of tufts
  fuzz(0, 0, 0.04, 0.21, 0.2, 0.22, 1); fuzz(0, 0.03, 0.25, 0.185, 0.17, 0.16, 2);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, ring = i % 3, r = 0.19 - ring * 0.012, z = 0.16 - ring * 0.1; B.ball(Math.sin(a) * r, 0.01 + Math.cos(a) * r * 0.95, z, 0.06, 0.06, 0.075, fluff(i), 4, 6); }   // tufts of fur round the neck and chest
  B.grid(10, 14, (u, v) => { const a = u * PI, b = v * PI * 2, q = Math.sin(a), z = -0.14 - 0.42 * u, r = 0.2 * Math.sin(clamp(u * 1.25 + 0.2, 0, 1) * PI) ** 0.6; return [Math.sin(b) * r, -0.05 + Math.cos(b) * r * 0.9, z, Math.sin(u * 17) > 0 ? tan.clone().multiplyScalar(0.6) : fur.clone().multiplyScalar(0.92 + q * 0.08)]; });   // the striped tail end
  for (const x of [1, -1]) { B.horn([[x * 0.08, 0.15, 0.27], [x * 0.14, 0.3, 0.3], [x * 0.2, 0.46, 0.22]], 0.018, () => tan.clone(), 5); for (let i = 0; i < 5; i++) { const f = 0.3 + i * 0.16; B.ball(x * (0.08 + 0.12 * f), 0.15 + 0.3 * f, 0.3 - 0.07 * f * f, 0.014, 0.02, 0.085 * Math.sin(f * 2.6 + 0.3), () => lerp(tan, furD, 0.5), 4, 6); }
    for (const z of [0.14, 0.02, -0.1]) { B.ball(x * 0.11, -0.19, z + 0.02, 0.045, 0.06, 0.045, fluff(7), 5, 6); B.ball(x * 0.11, -0.26, z + 0.05, 0.03, 0.035, 0.035, () => tan.clone(), 4, 6); } }
  const wing = sd => { const S = new Shape(), at = (u, v, len, wide, sweep, z0) => { const r = len * u, half = wide * Math.sin(clamp(u * 0.86 + 0.14, 0, 1) * PI) ** 0.45; return [sd * (0.1 + r), 0.004 * Math.sin(v * 9), z0 + (v * 2 - 1) * half - sweep * u * u]; };
    const paint = (len, sx, sz) => (u, v) => { const rim = Math.max(u, Math.abs(v * 2 - 1)) > 0.84, d = Math.hypot((u - sx) * len / 0.11, (v - sz) * 3.4), vein = Math.abs(Math.sin(v * 16 + u * 2)) < 0.12 && u > 0.1; return rim ? tan.clone() : d < 0.55 ? spot.clone() : d < 0.9 ? tan.clone() : lerp(fur, furD, vein ? 0.6 : 0.1 + u * 0.15); };
    S.grid(16, 14, (u, v) => [...at(u, v, 0.72, 0.3, 0.04, 0.12), paint(0.72, 0.62, 0.5)(u, v)], sd < 0); S.grid(10, 10, (u, v) => { const p = at(u, v, 0.46, 0.22, 0.24, -0.16); p[1] -= 0.012; return [...p, paint(0.4, 2, 2)(u, v)]; }, sd < 0); return S.done(); };
  return { body: B.done(), wings: [wing(1), wing(-1)] };
}
export class Moth extends Mob {
  constructor(scene, calm) {
    super(scene, calm, MOTH, 1.95, 0.95); const k = mothKit = mothKit || makeMoth(); this.push = 1.5; this.glow = 0.1; this.orb = Math.random() * 6; this.turn = Math.random() < 0.5 ? 1 : -1;
    this.part(k.body, this.bod); const wm = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, color: 0x9a9a9a });   // the wings glow a little, so a moth shows up in the dark
    this.wings = k.wings.map(g => { const o = this.part(g, this.bod, 0, 0.1, 0.02, wm); o.castShadow = true; return o; });
    const em = new T.MeshBasicMaterial({ color: 0xff2408, toneMapped: false }); for (const x of [1, -1]) this.part(this.kit.eye, this.bod, x * 0.105, 0.05, 0.345, em).scale.setScalar(0.06);
    this.bod.add(horror(T, { key: 'moth', geo: k.body, maw: { y: -0.1, w: 0.1, h: 0.09, n: 4, fang: 0.08, full: true } }));
    this.L = this.lane(0xfff0b0);
  }
  gone() { super.gone(); this.L.visible = false; }
  hurt() { if (this.state === 'ready') { this.set('fly', 0); this.cd = 1; } }   // a hit knocks it out of its dive
  step(dt, w) {
    if (!this.on) return; const { P, d, off } = this.tick(dt, w), s = this.state; let vx = 0, vz = 0;
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('fly', 0); }
    else if (s === 'ready') { this.face += clamp(off, -5 * dt, 5 * dt); vx = -Math.sin(this.face) * 1.1; vz = -Math.cos(this.face) * 1.1; if (this.st <= 0) this.set('dive', MOTH.diveFor), this.done = false; }
    else if (s === 'dive') {
      vx = Math.sin(this.face) * MOTH.dive; vz = Math.cos(this.face) * MOTH.dive; if (!this.done && d < this.r + 0.3 && w.hurt(MOTH.hit, this.x, this.z, 4)) this.done = true;
      if (this.st <= 0 || w.blocked(this.x + vx * dt, this.z + vz * dt, this.r)) { this.set('fly', 0); this.cd = 1.9 + Math.random() * 1.6; this.turn = Math.random() < 0.5 ? 1 : -1; this.orb = Math.atan2(this.x - P.x, this.z - P.z); }
    }
    else {   // circles the hero, then turns in to dive
      this.orb += this.turn * 0.85 * dt; const tx = P.x + Math.sin(this.orb) * MOTH.ring, tz = P.z + Math.cos(this.orb) * MOTH.ring, ex = tx - this.x, ez = tz - this.z, l = Math.hypot(ex, ez) || 1, sp = w.calmDown ? 0.6 : Math.min(MOTH.fly, l * 3);
      if (this.reel <= 0) { vx = ex / l * sp; vz = ez / l * sp; } this.face += clamp(off, -4 * dt, 4 * dt);
      this.idle = (this.idle || 0) + dt;   /* a moth that has circled a long time dives even from off the screen, so the last one can never leave a player stuck */
      if (!w.calmDown && this.cd <= 0 && d < 5.5 && Math.abs(off) < 0.4 && (w.inView(this) || this.idle > 8)) { this.idle = 0; this.set('ready', MOTH.ready); }
    }
    this.v = Math.hypot(vx, vz); this.go(dt, w, vx, vz);
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, t = this.age, calm = this.calm, q = this.q(), e = (n, to, r) => this.e(n, to, r, dt);
    let y = MOTH.high + (calm ? 0 : Math.sin(t * 3.1) * 0.09), pitch = -0.12, roll = calm ? 0 : Math.sin(t * 1.7) * 0.1, beat = 34, wide = 0.75, rate = 10;
    if (s === 'rise') y += 4 * (1 - soft(q * 1.1)) ** 2;
    if (s === 'ready') { y += 0.3 * soft(q / 0.5); pitch = -0.45; beat = 52; roll = calm ? 0 : Math.sin(t * 60) * 0.06; rate = 18; }
    if (s === 'dive') { y = 0.95; pitch = 0.5; wide = 0.25; rate = 26; }
    if (s === 'die') { const a = soft((this.st0 - this.st) / 0.45); y = mix(y, 0.42, a); roll = 0.4 * a; pitch = 0.1; wide = 0.12 * (1 - a); beat = 30; rate = 30; }
    if (this.reel > 0 && s !== 'die') roll += 0.5;
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; this.bod.position.y = e('y', y, s === 'rise' ? 60 : rate); this.bod.rotation.set(e('pitch', pitch, rate), 0, e('roll', roll, rate));
    const flap = calm ? 0.2 : 0.12 + Math.sin(t * beat) * 0.7 * e('wide', wide, 14); this.wings.forEach((o, i) => { o.rotation.z = (i ? -1 : 1) * flap; });
    this.showLane(this.L, s === 'ready', 1.3, MOTH.dive * MOTH.diveFor, soft(q)); this.end(dt, cam);
  }
}

/* ---------- the Frog Archer ---------- */
const frogG = C(0x7fae8b), frogD = C(0x4f7d62), cream = C(0xe6e2bd), straw = C(0xd8b46a), strawD = C(0x6e5226), rope = C(0x7a4f2e), red = C(0xd8362c);
const weave = k => (u, v) => { const a = Math.floor(u * 6), b = Math.floor(v * 16 + (a % 2) * 0.5); return lerp(strawD, straw, ((a + b) % 2 ? 1 : 0.05) + (hash(a, b, k) - 0.5) * 0.25); };
const frogSkin = (u, v) => lerp(frogD, frogG, 0.75 + (hash(Math.round(u * 16), Math.round(v * 16), 9) - 0.5) * 0.35);
let frogKit = null;
function makeFrog() {
  const front = (u, v) => Math.cos(v * PI * 2) > 0.25 && u > 0.2 ? cream.clone() : frogSkin(u, v);
  const B = new Shape(); B.ball(0, 0.27, 0.02, 0.25, 0.32, 0.21, front, 10, 16); B.ball(0, 0.03, 0, 0.2, 0.14, 0.17, frogSkin, 7, 12);
  B.grid(2, 18, (u, v) => { const a = v * PI * 2, r = 0.255 - 0.012 * Math.abs(u - 0.5); return [Math.sin(a) * r, 0.1 + u * 0.035, Math.cos(a) * r * 0.86 + 0.02, rope.clone().multiplyScalar(0.8 + 0.4 * (Math.floor(v * 40) % 2))]; });   // the rope belt
  B.grid(6, 32, (u, v) => { const a = v * PI * 2, r = 0.19 + 0.26 * u ** 0.8; return [Math.sin(a) * r, 0.6 - 0.24 * u - 0.03 * Math.abs(Math.sin(a * 2)) * u, Math.cos(a) * r * 0.9 + 0.01, weave(1)(u, v)]; });   // the woven cape
  B.grid(6, 16, (u, v) => { const a = v * PI * 2, r = 0.11 + 0.012 * u; return [Math.sin(a) * r, 0.12 + 0.34 * u, -0.3 + Math.cos(a) * r, weave(2)(u, v)]; }); B.ball(0, 0.12, -0.3, 0.11, 0.02, 0.11, weave(3), 4, 10);   // the quiver
  for (const x of [1, -1]) { B.tube([x * 0.03, 0.12, 0.2], [x * 0.07, 0.0, 0.21], 0.014, 0.012, () => rope.clone(), 5, 1); B.ball(x * 0.07, -0.01, 0.21, 0.02, 0.025, 0.02, () => rope.clone().multiplyScalar(0.8), 4, 5); B.tube([x * 0.02, 0.56, 0.17], [x * 0.06, 0.45, 0.24], 0.012, 0.01, () => rope.clone(), 5, 1); }
  B.ball(0, 0.125, 0.205, 0.03, 0.028, 0.025, () => rope.clone().multiplyScalar(0.9), 4, 6); B.ball(0, 0.565, 0.175, 0.026, 0.024, 0.02, () => rope.clone().multiplyScalar(0.9), 4, 6);   // the knots of the belt and the cape tie
  for (const [x, z] of [[-0.05, -0.28], [0.045, -0.3], [0, -0.34], [-0.02, -0.25], [0.06, -0.26]]) { B.tube([x, 0.4, z], [x * 1.5, 0.66, z - 0.02], 0.008, 0.008, () => rope.clone(), 4, 1); B.ball(x * 1.5, 0.65, z - 0.02, 0.012, 0.075, 0.04, () => red.clone().multiplyScalar(0.8 + hash(x * 99, z * 99) * 0.4), 4, 6); }
  const H = new Shape(), jaw = (u, v) => u > 0.52 && Math.cos(v * PI * 2) > -0.2 ? cream.clone() : frogSkin(u, v);
  H.ball(0, 0.15, 0.07, 0.27, 0.2, 0.29, jaw, 10, 16); for (const x of [1, -1]) H.ball(x * 0.17, 0.28, 0.14, 0.105, 0.1, 0.105, frogSkin, 7, 10);
  H.grid(2, 14, (u, v) => { const a = (v * 2 - 1) * 1.05, r = 1.012; return [Math.sin(a) * 0.27 * r, 0.085 + 0.05 * (a / 1.05) ** 2 + (u - 0.5) * 0.014, 0.07 + Math.cos(a) * 0.29 * r, frogD.clone().multiplyScalar(0.4)]; });   // a wide smile
  for (const x of [1, -1]) H.ball(x * 0.05, 0.2, 0.345, 0.012, 0.008, 0.008, () => frogD.clone().multiplyScalar(0.5), 3, 5);
  // the woven hood: open at the front, with a point at the back
  H.grid(12, 32, (u, v) => { const a = 0.1 + u * 2.3, b = 1.3 + v * (PI * 2 - 2.6), back = Math.max(0, -Math.cos(b)), r = 0.295 + 0.03 * back * Math.sin(a) + 0.09 * back * (1 - u) ** 2; return [Math.sin(b) * Math.sin(a) * r, 0.16 + Math.cos(a) * r * 0.8 + 0.05 * (1 - u), 0.0 + Math.cos(b) * Math.sin(a) * r, weave(4)(u, v)]; });
  H.ball(0, 0.36, -0.04, 0.2, 0.08, 0.2, weave(5), 5, 12);
  const limb = (len, r0, r1, end) => { const S = new Shape(); S.ball(0, 0, 0, r0 * 1.05, r0 * 1.05, r0 * 1.05, frogSkin, 5, 8); S.tube([0, 0.01, 0], [0, -len, 0], r0, r1, frogSkin, 8, 3);
    if (end === 'foot') { S.ball(0, -len - 0.005, 0.07, 0.075, 0.03, 0.13, frogSkin, 5, 10); for (const a of [-0.5, 0, 0.5]) { S.tube([0, -len - 0.01, 0.1], [Math.sin(a) * 0.17, -len - 0.02, 0.1 + Math.cos(a) * 0.17], 0.03, 0.022, frogSkin, 5, 1); S.ball(Math.sin(a) * 0.17, -len - 0.018, 0.1 + Math.cos(a) * 0.17, 0.032, 0.02, 0.032, frogSkin, 4, 6); } }   // long toes with round tips
    if (end === 'hand') { S.ball(0, -len, 0, 0.055, 0.06, 0.045, frogSkin, 5, 8); for (const a of [-0.6, 0, 0.6]) { S.tube([0, -len - 0.03, 0], [Math.sin(a) * 0.07, -len - 0.13, 0.01], 0.02, 0.016, frogSkin, 5, 1); S.ball(Math.sin(a) * 0.07, -len - 0.13, 0.01, 0.024, 0.024, 0.024, frogSkin, 4, 5); } }
    return S.done(); };
  const R = 0.36, arc = 1.9, bow = new T.TorusGeometry(R, 0.014, 5, 14, arc).rotateZ(-arc / 2 - PI / 2).rotateY(PI / 2).translate(0, R, 0), tipY = R - R * Math.cos(arc / 2), tipZ = R * Math.sin(arc / 2);
  const str = () => new T.BufferGeometry().setFromPoints([new T.Vector3(0, tipY, tipZ), new T.Vector3(0, tipY, 0), new T.Vector3(0, tipY, -tipZ)]);
  const shaft = new T.CylinderGeometry(0.011, 0.011, 0.6, 5).rotateX(PI / 2), point = new T.ConeGeometry(0.03, 0.09, 6).rotateX(PI / 2).translate(0, 0, 0.34), feather = new T.BoxGeometry(0.07, 0.006, 0.13).translate(0, 0, -0.24), streak = new T.BoxGeometry(0.05, 0.05, 1.3).translate(0, 0, -0.55);
  return { body: B.done(), head: H.done(), thigh: limb(0.29, 0.085, 0.068), shin: limb(0.29, 0.066, 0.05, 'foot'), arm: limb(0.42, 0.06, 0.045, 'hand'), bow, str, tipY, shaft, point, feather, streak };
}
export class FrogArcher extends Mob {
  constructor(scene, calm) {
    super(scene, calm, FROG, 2.0, 0.7); const k = frogKit = frogKit || makeFrog(); this.push = 1.2; this.glow = 0.035; this.side = Math.random() < 0.5 ? 1 : -1; this.hopCd = 0;
    this.bod.position.y = 0.62; this.part(k.body, this.bod); this.head = new T.Group(); this.head.position.set(0, 0.56, 0.02); this.bod.add(this.head); this.part(k.head, this.head);
    this.legs = [1, -1].map(sd => { const g = new T.Group(); g.position.set(sd * 0.12, 0.62, 0); this.root.add(g); this.part(k.thigh, g); g.shin = new T.Group(); g.shin.position.y = -0.29; g.add(g.shin); this.part(k.shin, g.shin); return g; }); this.arms = [1, -1].map(sd => this.part(k.arm, this.bod, sd * 0.25, 0.45, 0.03));
    this.head.add(horror(T, { key: 'frog', geo: k.head, maw: { y: 0.11, w: 0.21, h: 0.1, n: 7, bend: -0.03, fang: 0.075 } }));
    const eyeM = new T.MeshBasicMaterial({ color: 0xff3010, toneMapped: false }), pupil = new T.MeshBasicMaterial({ color: 0x120c08 }); for (const x of [1, -1]) { this.part(this.kit.eye, this.head, x * 0.185, 0.29, 0.2, eyeM).scale.setScalar(0.078); this.part(this.kit.eye, this.head, x * 0.2, 0.29, 0.255, pupil).scale.set(0.045, 0.05, 0.03); }
    const wood = new T.MeshStandardMaterial({ color: 0x6b4426, roughness: 0.7 }); this.bow = new T.Group(); this.bow.position.set(0, -0.44, 0); this.arms[0].add(this.bow); this.part(k.bow, this.bow, 0, 0, 0, wood).castShadow = true; this.str = new T.Line(k.str(), new T.LineBasicMaterial({ color: 0xe8e0c8 })); this.bow.add(this.str); this.tipY = k.tipY;
    const featherM = new T.MeshBasicMaterial({ color: 0xe04a3a }), streakM = new T.MeshBasicMaterial({ color: 0xff8a6a, transparent: true, opacity: 0.35, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
    this.shots = [0, 1].map(() => { const g = new T.Group(); scene.add(g); g.visible = false; this.part(k.shaft, g, 0, 0, 0, wood); this.part(k.point, g, 0, 0, 0, wood); this.part(k.feather, g, 0, 0, 0, featherM); this.part(k.feather, g, 0, 0, 0, featherM).rotation.z = PI / 2; this.part(k.streak, g, 0, 0, 0, streakM); g.scale.setScalar(1.5); return { g, on: false, x: 0, z: 0, dx: 0, dz: 1, trav: 0 }; });
    this.nock = new T.Group(); this.part(k.shaft, this.nock, 0, 0, 0, wood); this.part(k.point, this.nock, 0, 0, 0, wood); this.nock.rotation.x = PI / 2; this.nock.position.set(0, 0.1, 0); this.bow.add(this.nock); this.L = this.lane(0xff6a4a);
  }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.cd = 1.6 + wait; this.hopCd = 0; for (const o of this.shots) o.on = false; }
  gone() { super.gone(); this.L.visible = false; for (const o of this.shots) { o.on = false; o.g.visible = false; } }
  hurt() { if (this.state === 'aim') { this.set('walk', 0); this.cd = 0.9; } }   // a hit spoils its aim
  fell() { for (const o of this.shots) o.on = false; }   // its arrows drop with it, so a beaten frog cannot hurt you
  sight(w) { const sx = Math.sin(this.face), sz = Math.cos(this.face); for (let d = 0.4; d < FROG.far; d += 0.2) if (w.blocked(this.x + sx * d, this.z + sz * d, 0.05)) return d; return FROG.far; }
  step(dt, w) {
    if (!this.on) return; const { P, d, off } = this.tick(dt, w), s = this.state, fx = Math.sin(this.face), fz = Math.cos(this.face); let vx = 0, vz = 0; this.hopCd -= dt; this.flip = (this.flip || 0) - dt;
    for (const o of this.shots) if (o.on) {   // its arrows fly straight, stop at walls and pillars, and can be dodged
      if (w.trail && (o.tr = (o.tr || 0) + dt) > 0.035) { o.tr = 0; w.trail(o.x, 0.9, o.z, 0x9fe08a); }   /* a glowing trail, so a shot is easy to see coming */
      const st = FROG.arrow * dt; o.x += o.dx * st; o.z += o.dz * st; o.trav += st; if (w.blocked(o.x, o.z, 0.05) || o.trav > FROG.far) { o.on = false; w.puff(o.x, o.z, 0, 0, 1); }
      else if (Math.hypot(P.x - o.x, P.z - o.z) < 0.4 && w.hurt(FROG.hit, o.x - o.dx, o.z - o.dz, 3)) o.on = false;
    }
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'aim') {
      if (this.st > FROG.lock) this.face += clamp(off, -3.2 * dt, 3.2 * dt); this.long = this.sight(w);
      if (this.st <= 0) { const o = this.shots.find(q => !q.on); if (o) Object.assign(o, { on: true, x: this.x + fx * 0.5, z: this.z + fz * 0.5, dx: fx, dz: fz, trav: 0.5 }); this.set('walk', 0); this.cd = 1.7 + Math.random() * 1.2; this.loosed = 0.3; }
    }
    else if (s === 'hop') { vx = this.hx; vz = this.hz; if (this.st <= 0) { this.set('walk', 0); this.cd = Math.max(this.cd, 0.5); } }
    else {
      this.face += clamp(off, -4 * dt, 4 * dt); const [near, far] = FROG.keep;
      if (!w.calmDown && this.reel <= 0) {
        if (d < near) { vx = -fx * FROG.walk; vz = -fz * FROG.walk; } else if (d > far) { vx = fx * FROG.walk * 0.9; vz = fz * FROG.walk * 0.9; } else { vx = fz * this.side * 1.2; vz = -fx * this.side * 1.2; if (Math.random() < dt * 0.35) this.side *= -1; }
        if (w.blocked(this.x + vx * 0.4, this.z + vz * 0.4, this.r)) {   // a wall in the way: try along it, and if that is shut too, stand and shoot
          if (this.flip <= 0) { this.side *= -1; this.flip = 1.2; } vx = fz * this.side * FROG.walk; vz = -fx * this.side * FROG.walk; if (w.blocked(this.x + vx * 0.4, this.z + vz * 0.4, this.r)) vx = vz = 0; }
        let best = null; if (d < FROG.hopNear && this.hopCd <= 0) {   // jumps clear, to whichever side is open
          this.hopCd = 0.7; for (const a of [PI, PI * 0.72, -PI * 0.72, PI / 2, -PI / 2]) { const x = Math.sin(this.face + a), z = Math.cos(this.face + a); if (!w.blocked(this.x + x * 3.4, this.z + z * 3.4, this.r) && !w.blocked(this.x + x * 1.7, this.z + z * 1.7, this.r)) { best = [x, z]; break; } }
          if (best) { this.hx = best[0] * 3.4 / FROG.hop; this.hz = best[1] * 3.4 / FROG.hop; this.set('hop', FROG.hop); this.hopCd = 3; }
        }
        if (!best && this.cd <= 0 && d < 12 && Math.abs(off) < 0.3 && w.inView(this)) { this.set('aim', FROG.aim); this.long = this.sight(w); }
      }
    }
    this.loosed = (this.loosed || 0) - dt; this.v = Math.hypot(vx, vz); this.go(dt, w, vx, vz);
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, t = this.age, calm = this.calm, q = this.q(), e = (n, to, r) => this.e(n, to, r, dt); this.walk += this.v * dt * 4.6; const w = this.walk, go = s === 'walk' ? clamp(this.v / 1.2, 0, 1) : 0, breath = calm ? 0 : Math.sin(t * 2.3);
    let pitch = 0.06, hp = 0, la = -0.35 + Math.sin(w) * 0.2 * go, ra = 0.1 - Math.sin(w) * 0.3 * go, rate = 13, up = 0, stance = 0, pull = 0, die = 0; const L = [Math.sin(w) * 0.6 * go, -Math.sin(w) * 0.6 * go], B = [0.4 + Math.max(0, Math.cos(w)) * 0.75 * go + breath * 0.03, 0.4 + Math.max(0, -Math.cos(w)) * 0.75 * go + breath * 0.03];
    if (s === 'rise') { up = 5 * (1 - soft(q * 1.25)) ** 2; B[0] = B[1] = 0.4 + 1.3 * soft((q - 0.7) / 0.12) * (1 - soft((q - 0.84) / 0.16)); rate = 40; }
    if (s === 'aim') { stance = soft(q / 0.25); pull = soft((q - 0.2) / 0.4); B[0] = B[1] = 0.4 + 0.3 * stance; L[0] = -0.25 * stance; L[1] = 0.25 * stance; rate = 18; }   // side on, bow arm out, string drawn to the chest
    if (this.loosed > 0 && s !== 'die') { stance = 1; L[0] = -0.25; L[1] = 0.25; rate = 30; }
    if (s === 'hop') { const a = Math.sin(q * PI); up = a * 0.75; B[0] = 0.4 + 1.5 * a; B[1] = 0.4 + 1.2 * a; L[0] = -0.5 * a; L[1] = -0.3 * a; pitch = 0.25 * a; la = -0.9; ra = -0.5; rate = 30; }
    if (s === 'die') { die = soft((this.st0 - this.st) / 0.5); pitch = 1.42 * die; L[0] = 0.25 * die; L[1] = 0.05 * die; B[0] = B[1] = 0.15; la = -2.6 * die; ra = -2.4 * die; hp = -0.5 * die; rate = 30; }   // falls flat on its front
    if (this.reel > 0 && s !== 'die') { pitch -= 0.22; hp -= 0.2; }
    const ST = e('stance', stance, rate), PU = e('pull', pull, 22), PT = e('pitch', pitch, rate); let hip = 0;
    this.legs.forEach((o, i) => { const b = e('b' + i, B[i], rate), th = e('l' + i, L[i], rate) - b * 0.5 + (die ? PT : 0); o.rotation.x = th; o.shin.rotation.x = b; o.ext = 0.29 * (Math.cos(th) + Math.cos(th + b)) + 0.04 + Math.max(0, Math.sin(th + b)) * 0.28 + Math.max(0, -Math.sin(th + b)) * 0.07; hip = Math.max(hip, o.ext); });
    hip = mix(hip, 0.64, die); for (const o of this.legs) o.position.y = hip;
    this.root.visible = true; this.root.position.set(this.x, s === 'hop' || s === 'rise' ? up : e('up', 0, 20), this.z); this.root.rotation.y = this.face;
    this.bod.position.y = hip; this.bod.rotation.set(PT, -1.25 * ST, 0); this.head.rotation.set(e('hp', hp + (calm ? 0 : Math.sin(t * 1.3) * 0.03), rate), 1.2 * ST, 0);
    this.arms[0].rotation.set(e('la', la, rate) * (1 - ST), 0, 0.06 + 1.5 * ST); this.arms[1].rotation.set(e('ra', ra, rate) * (1 - ST), -0.08 * ST, -0.06 + 1.5 * ST); this.bow.rotation.y = ST * PI / 2;
    const sp = this.str.geometry.attributes.position, back = this.tipY + PU * 0.27 * (s === 'aim' ? 1 : 0); sp.setY(1, back); sp.needsUpdate = true; this.nock.visible = s === 'aim' && ST > 0.6; this.nock.position.y = back - 0.3;
    for (const o of this.shots) { o.g.visible = o.on; if (o.on) { o.g.position.set(o.x, 1.1, o.z); o.g.rotation.y = Math.atan2(o.dx, o.dz); } }
    this.showLane(this.L, s === 'aim', 0.5, this.long || 1, soft(q)); this.end(dt, cam);
  }
}


/* ---------- the Puffcap: a walking mushroom. It puffs a cloud of spores around itself, and leaves one last cloud when beaten ---------- */
export const PUFF = { r: 0.45, hp: 34, walk: 1.25, near: 1.5, reach: 1.75, wind: 0.75, hit: 8, last: 0.9, lastHit: 7 };
const capA = C(0xc46a9c), capB = C(0x9a4a7c), capSpot = C(0xf4bfd8), stalkA = C(0xf0e4cc), stalkB = C(0xd9c9a6);
const SPOTS_P = [[0, 1, 0, 0.15], ...[0, 1, 2, 3, 4].map(i => [Math.sin(i * 1.257 + 0.3) * 0.72, 0.69, Math.cos(i * 1.257 + 0.3) * 0.72, i % 2 ? 0.13 : 0.19]), ...[0, 1, 2, 3, 4, 5, 6].map(i => [Math.sin(i * 0.898 + 0.9) * 0.97, 0.24, Math.cos(i * 0.898 + 0.9) * 0.97, i % 2 ? 0.15 : 0.1])];   /* round pale spots on the cap: a direction and a size each */
let puffKit = null;
function makePuff() {
  const S = new Shape();   // the stalk, wider at the foot
  S.grid(8, 14, (u, v) => { const a = v * PI * 2 + PI, w = 0.2 + 0.13 * Math.exp(-(((u - 0.26) / 0.24) ** 2)) - 0.05 * Math.max(0, 0.12 - u) / 0.12; return [Math.sin(a) * w, 0.1 + u * 0.62, Math.cos(a) * w, lerp(stalkB, stalkA, 0.3 + 0.7 * u)]; }, true);   /* a round belly under a narrow neck */
  S.grid(4, 30, (u, v) => { const a = v * PI * 2 + PI, w = 0.2 + u * 0.15; return [Math.sin(a) * w, 0.47 - u * u * 0.07 + 0.028 * u * Math.sin(a * 10), Math.cos(a) * w, lerp(stalkA, stalkB, u * 0.8)]; });   /* the frilly collar */
  for (const sd of [1, -1]) S.ball(sd * 0.17, 0.08, 0.1, 0.13, 0.08, 0.18, () => stalkB.clone().multiplyScalar(0.8), 6, 8);
  const Cp = new Shape();   // the cap: a dome with a soft rim and pale spots
  Cp.grid(34, 64, (u, v) => { const a = v * PI * 2 + PI, t = u * PI * 0.56, w = Math.sin(t) * 0.54, y = Math.cos(t) * 0.5 - 0.06, dx = Math.sin(a) * Math.sin(t), dy = Math.cos(t), dz = Math.cos(a) * Math.sin(t), sp = SPOTS_P.some(([x, yy, z, r]) => { const n = Math.hypot(x, yy, z); return Math.hypot(dx - x / n, dy - yy / n, dz - z / n) < r; });
    return [Math.sin(a) * w, y, Math.cos(a) * w, sp ? capSpot.clone() : lerp(capA, capB, u * 0.9)]; });
  Cp.grid(3, 22, (u, v) => { const a = v * PI * 2 + PI, w = mix(0.54 * Math.sin(PI * 0.56), 0.2, u); return [Math.sin(a) * w, Math.cos(PI * 0.56) * 0.5 - 0.06 + u * 0.05, Math.cos(a) * w, lerp(stalkB, stalkA, u).multiplyScalar(0.7)]; }, true);   // the pale underside
  return { stalk: S.done(), cap: Cp.done() };
}
export class Puffcap extends Mob {
  constructor(scene, calm) {
    super(scene, calm, PUFF, 1.75); const k = puffKit = puffKit || makePuff(); this.push = 0.8; this.glow = 0.03;
    this.part(k.stalk, this.bod); this.cap = this.part(k.cap, this.bod, 0, 0.92, 0);
    this.eyeM = new T.MeshBasicMaterial({ color: 0xff2a10, toneMapped: false }); for (const x of [1, -1]) this.part(this.kit.eye, this.bod, x * 0.085, 0.6, 0.2, this.eyeM).scale.set(0.05, 0.022, 0.03);
    this.bod.add(horror(T, { key: 'puff', geo: k.stalk, maw: { y: 0.42, w: 0.15, h: 0.15, n: 6, fang: 0.085, full: true } }));   /* sleepy eyes */
    this.ring = this.disc(0xc86ad0, 0xe0a0e8);
  }
  gone() { super.gone(); this.ring.visible = false; }
  step(dt, w) {
    if (!this.on) return; const { d, off } = this.tick(dt, w), s = this.state; let go = 0;
    if (s === 'die') {   // one last cloud where it fell
      if (!this.done && this.st <= 1.5 - PUFF.last) { this.done = true; w.cloud(this.x, this.z, PUFF.reach, 0xd58ae0); if (d < PUFF.reach) w.hurt(PUFF.lastHit, this.x, this.z, 3); }
      if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'wind') { if (this.st <= 0) { this.set('puff', 0.45); w.cloud(this.x, this.z, PUFF.reach, 0xd58ae0); if (d < PUFF.reach) w.hurt(PUFF.hit, this.x, this.z, 4); } }
    else if (s === 'puff') { if (this.st <= 0) { this.set('walk', 0); this.cd = 1.6 + Math.random(); } }
    else { this.face += clamp(off, -2 * dt, 2 * dt); if (d > this.r + 0.55 && this.reel <= 0 && !w.calmDown) go = PUFF.walk; if (!w.calmDown && this.cd <= 0 && d < PUFF.near) this.set('wind', PUFF.wind); }
    this.v += (go - this.v) * (1 - Math.exp(-8 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v);
  }
  fell() { this.done = false; }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), e = (n, to, r) => this.e(n, to, r, dt), t = this.age; this.walk += Math.max(0, this.v) * dt * 6;
    let sy = 1 + (this.calm ? 0 : Math.sin(t * 2) * 0.02), cap = 1, tilt = Math.sin(this.walk) * 0.1 * clamp(this.v, 0, 1), rate = 14;
    if (s === 'rise') { sy = 0.05 + 0.95 * soft(q * 1.15); rate = 60; }
    if (s === 'wind') { const a = soft(q); sy = 1 - 0.22 * a; cap = 1 + 0.3 * a; rate = 20; }
    if (s === 'puff') { const a = 1 - soft(q); sy = 1 + 0.2 * a; cap = 1 - 0.12 * a; rate = 40; }
    if (s === 'die') { const a = soft((this.st0 - this.st) / 0.5); sy = 1 - 0.6 * a; cap = 1 + 0.25 * a; rate = 30; }
    if (this.reel > 0 && s === 'walk') sy -= 0.1;
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; this.bod.scale.set(1, e('sy', sy, rate), 1); this.bod.rotation.z = e('tilt', tilt, 12); const k = e('cap', cap, rate); this.cap.scale.set(k, 2 - k, k);
    const last = s === 'die' && !this.done; this.showDisc(this.ring, s === 'wind' || last, this.x, this.z, PUFF.reach, last ? (this.st0 - this.st) / PUFF.last : q);
    this.end(dt, cam);
  }
}

/* ---------- the Fuse Tick: small and quick. Close to you it stops, lights its fuse and bursts. Beat it first, or step away ---------- */
export const TICK = { r: 0.3, hp: 14, run: 3.7, near: 1.2, reach: 1.6, fuse: 0.8, hit: 15 };
const tickA = C(0xc46a3a), tickB = C(0x6e2f1c), tickLeg = C(0x2a1a16);
let tickKit = null;
function makeTick() {
  const B = new Shape();
  B.ball(0, 0.3, -0.02, 0.27, 0.2, 0.31, (u, v) => lerp(tickA, tickB, u * 0.8 + (Math.abs(Math.sin(v * PI * 6)) < 0.25 ? 0.25 : 0)), 9, 14);
  B.ball(0, 0.26, 0.27, 0.13, 0.11, 0.12, () => tickB.clone(), 6, 10);
  for (const sd of [1, -1]) for (const [z, l] of [[0.14, 0.9], [0, 1], [-0.14, 0.9]]) { B.tube([sd * 0.2, 0.26, z], [sd * 0.4 * l, 0.34, z * 1.5], 0.03, 0.025, () => tickLeg.clone(), 5, 2); B.tube([sd * 0.4 * l, 0.34, z * 1.5], [sd * 0.5 * l, 0, z * 1.9], 0.025, 0.012, () => tickLeg.clone(), 5, 2); }
  B.horn([[0, 0.48, -0.1], [0, 0.66, -0.16], [0.05, 0.74, -0.06]], 0.022, () => C(0x4a3a2a), 5);   // the fuse
  return { body: B.done() };
}
export class FuseTick extends Mob {
  constructor(scene, calm) {
    super(scene, calm, TICK, 1.05); const k = tickKit = tickKit || makeTick(); this.push = 1.3;
    this.part(k.body, this.bod); this.lit = new T.MeshBasicMaterial({ color: 0xffc04a, toneMapped: false }); this.tip = this.part(this.kit.eye, this.bod, 0.05, 0.75, -0.06, this.lit); this.tip.scale.setScalar(0.05);
    this.eyeM = new T.MeshBasicMaterial({ color: 0xffe9a0, toneMapped: false }); for (const x of [1, -1]) this.part(this.kit.eye, this.bod, x * 0.06, 0.3, 0.37, this.eyeM).scale.set(0.03, 0.035, 0.02);
    this.bod.add(horror(T, { key: 'tick', geo: k.body, maw: { y: 0.2, w: 0.08, h: 0.06, n: 3, fang: 0.1 } }));
    this.ring = this.disc(0xff7a3a, 0xffb060);
  }
  gone() { super.gone(); this.ring.visible = false; }
  step(dt, w) {
    if (!this.on) return; const { d, off } = this.tick(dt, w), s = this.state; let go = 0;
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'fuse') { if (this.st <= 0) { w.slam(this.x, this.z); w.cloud(this.x, this.z, TICK.reach, 0xff9a4a); if (d < TICK.reach) w.hurt(TICK.hit, this.x, this.z, 8); this.burst = true; this.hp = 0; this.set('die', 1.5); } }
    else { this.face += clamp(off, -5 * dt, 5 * dt); if (this.reel <= 0 && !w.calmDown && d > 0.7) go = TICK.run; if (!w.calmDown && this.cd <= 0.9 && d < TICK.near && w.inView(this)) this.set('fuse', TICK.fuse); }
    this.v += (go - this.v) * (1 - Math.exp(-9 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v);
  }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.burst = false; }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age; this.walk += Math.max(0, this.v) * dt * 9;
    let k = 1, y = Math.abs(Math.sin(this.walk)) * 0.04 * clamp(this.v, 0, 1); const fz = s === 'fuse';
    if (s === 'rise') k = 0.05 + 0.95 * soft(q * 1.15);
    if (fz) { k = 1 + 0.35 * q + (this.calm ? 0 : Math.sin(t * 40) * 0.04); }
    if (s === 'die') k = this.burst ? 0.001 : 1 - 0.12 * soft((this.st0 - this.st) / 0.4);
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; this.bod.scale.setScalar(k); this.bod.position.y = y;
    this.glow = fz ? 0.25 + 0.75 * q * (0.5 + 0.5 * Math.sin(t * 30)) : 0; this.tip.scale.setScalar(fz ? 0.09 + 0.04 * Math.sin(t * 50) : 0.04); this.lit.color.setRGB(1, fz ? 0.85 : 0.5, fz ? 0.5 : 0.15);
    this.showDisc(this.ring, fz, this.x, this.z, TICK.reach, q);
    this.end(dt, cam);
  }
}


/* ---------- three more from the deeper floors ---------- */
/* Sootwing: a big dark moth. Same warned dive along a line, but it takes more beating and hits harder */
export const SOOT = { r: 0.38, hp: 46, hit: 14 };
export class Sootwing extends Moth {
  constructor(scene, calm) { super(scene, calm); this.spec = SOOT; this.r = SOOT.r; this.m.color.set(0x5a5068); this.barY += 0.35; let dark = null; this.root.traverse(o => { if (o.isMesh && o.material.isMeshBasicMaterial && o.material.vertexColors) { dark = dark || o.material.clone(); dark.color.set(0x4a4660); o.material = dark; } }); }
  step(dt, w) { if (!this.w2 || this.w0 !== w) { this.w0 = w; this.w2 = Object.create(w); this.w2.hurt = (d, x, z, p) => w.hurt(SOOT.hit, x, z, p); } this.w2.calmDown = w.calmDown; super.step(dt, this.w2); }
  pose(dt, cam) { if (!this.on) return; super.pose(dt, cam); this.root.scale.multiplyScalar(1.45); }
}
/* Mudling Chanter: a small golden Mudling. Every few seconds it sings a shield onto another monster, which stops your next hit on it */
export const CHANT = { r: 0.42, hp: 34, hit: 6, every: 4.5 };
export class Chanter extends Mudling {
  constructor(scene, calm) { super(scene, calm); this.spec = CHANT; this.r = CHANT.r; this.m.color.set(0xffe08a); this.glow = 0.2; this.barY = 1.55; }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.sing = 2.5 + wait; }
  step(dt, w) {
    if (!this.on) return; if (!this.w2 || this.w0 !== w) { this.w0 = w; this.w2 = Object.create(w); this.w2.hurt = (d, x, z, p) => w.hurt(CHANT.hit, x, z, p); } this.w2.calmDown = w.calmDown;
    if (this.alive && this.state !== 'rise' && !w.calmDown && (this.sing -= dt) <= 0) { this.sing = CHANT.every; if (w.shield(this)) { this.flash = 0.6; w.cloud(this.x, this.z, 0.7, 0xffe9a0); } }
    super.step(dt, this.w2);
  }
  pose(dt, cam) { if (!this.on) return; super.pose(dt, cam); this.root.scale.multiplyScalar(0.72); }
}
/* Ashdigger: walks at you for a moment, then digs under the floor. A circle shows where it will burst out: step off it, then hit it while it is dazed */
export const DIG = { r: 0.5, hp: 46, walk: 1.9, above: 2.6, under: 1.7, lock: 0.75, reach: 1.5, hit: 16, daze: 1.9 };
const ashA = C(0x9a6a3c), ashB = C(0x5a3a20), ashC = C(0xe8dcc0);
let digKit = null;
function makeDig() {
  const B = new Shape();
  B.ball(0, 0.42, -0.05, 0.42, 0.36, 0.5, (u, v) => lerp(ashA, ashB, u * 0.9).multiplyScalar(0.9 + hash(u * 8 | 0, v * 16 | 0) * 0.2), 10, 16);
  B.ball(0, 0.38, 0.42, 0.2, 0.17, 0.24, u => lerp(ashA, ashC, 0.3 + u * 0.3), 7, 10); B.ball(0, 0.4, 0.66, 0.06, 0.05, 0.05, () => C(0x2a1a16), 5, 6);
  for (const sd of [1, -1]) { B.ball(sd * 0.36, 0.2, 0.3, 0.16, 0.1, 0.2, () => ashB.clone(), 6, 8); for (const k of [-1, 0, 1]) B.horn([[sd * 0.36 + k * 0.08, 0.2, 0.44], [sd * 0.36 + k * 0.1, 0.22, 0.6], [sd * 0.36 + k * 0.1, 0.08, 0.7]], 0.03, () => ashC.clone(), 5); B.ball(sd * 0.25, 0.12, -0.35, 0.13, 0.1, 0.16, () => ashB.clone(), 5, 8); }
  return { body: B.done() };
}
export class Ashdigger extends Mob {
  constructor(scene, calm) {
    super(scene, calm, DIG, 1.25); const k = digKit = digKit || makeDig(); this.push = 0.7; this.part(k.body, this.bod);
    this.eyeM = new T.MeshBasicMaterial({ color: 0xffd27a, toneMapped: false }); for (const x of [1, -1]) this.part(this.kit.eye, this.bod, x * 0.13, 0.52, 0.5, this.eyeM).scale.set(0.035, 0.04, 0.025);
    this.bod.add(horror(T, { key: 'dig', geo: k.body, maw: { y: 0.38, w: 0.13, h: 0.09, n: 5, fang: 0.08 } }));
    this.ring = this.disc(0xe0843a, 0xffc890);
  }
  gone() { super.gone(); this.ring.visible = false; }
  fell() { this.ring.visible = false; }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.dug = false; this.up = DIG.above; }
  step(dt, w) {
    if (!this.on) return; const { P, d, off } = this.tick(dt, w), s = this.state; let go = 0;
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') {   // also its time under the floor, when nothing can touch it
      if (this.dug) { if (this.st > DIG.lock) { const k = 1 - Math.exp(-5 * dt); this.x += (P.x - this.x) * k; this.z += (P.z - this.z) * k; w.keepIn(this); }
        if (this.st <= 0) { this.dug = false; w.slam(this.x, this.z); w.cloud(this.x, this.z, DIG.reach, 0xe0843a); if (d < DIG.reach) w.hurt(DIG.hit, this.x, this.z, 8); this.face = Math.atan2(P.x - this.x, P.z - this.z); this.set('daze', DIG.daze); } }
      else if (this.st <= 0) { this.set('walk', 0); this.up = DIG.above; } }
    else if (s === 'daze') { if (this.st <= 0) { this.set('walk', 0); this.up = DIG.above; } }
    else { this.face += clamp(off, -3 * dt, 3 * dt); if (d > this.r + 0.6 && this.reel <= 0 && !w.calmDown) go = DIG.walk; if (!w.calmDown && (this.up -= dt) <= 0 && w.inView(this)) { this.dug = true; this.set('rise', DIG.under); this.kx = this.kz = 0; } }
    if (!this.dug) { this.v += (go - this.v) * (1 - Math.exp(-8 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v); } else this.v = 0;
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, under = s === 'rise' && this.dug; this.walk += Math.max(0, this.v) * dt * 7;
    let k = 1, y = Math.abs(Math.sin(this.walk)) * 0.04, tilt = 0;
    if (s === 'rise' && !this.dug) k = 0.05 + 0.95 * soft(q * 1.15);
    if (under) { k = q < 0.15 ? 1 - q / 0.15 : 0.001; y = -0.3; }
    if (s === 'daze') { k = Math.min(1, 0.3 + q * 6); y = q < 0.12 ? 0.5 * Math.sin(q / 0.12 * PI) : 0; tilt = this.calm ? 0.2 : Math.sin(t * 9) * 0.18 * (1 - q); }
    if (s === 'die') k = 1 - 0.12 * soft((this.st0 - this.st) / 0.4);
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; this.bod.scale.set(k, Math.max(0.001, k), k); this.bod.position.y = Math.max(y, under ? -0.3 : 0); this.bod.visible = !(under && q > 0.15); this.bod.rotation.z = tilt;
    this.showDisc(this.ring, under, this.x, this.z, DIG.reach, q); if (under) { this.ring.q[0].material.opacity = 0.22 + (this.calm ? 0 : 0.1 * Math.sin(t * 12)); }
    this.end(dt, cam); if (under) this.bar.visible = false;
  }
}

/* Twinwick: a glowing knot that walks at you while two sparks circle it, with a crackling line from each spark toward the knot. Keep off the lines (a dash is safe) and beat the knot */
export const TWIN = { r: 0.38, hp: 34, walk: 1.2, turn: 0.75, in: 0.75, out: 2, wide: 0.28, hit: 12 };
export class Twinwick extends Mob {
  constructor(scene, calm) {
    super(scene, calm, TWIN, 1.5); this.push = 0.9; this.fire = new T.MeshBasicMaterial({ color: 0xb9c8ff, toneMapped: false }); this.core = this.part(this.kit.eye, this.bod, 0, 0.7, 0, this.fire); this.core.scale.setScalar(0.26);
    const lm = new T.MeshBasicMaterial({ color: 0x9fb4ff, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false, side: T.DoubleSide });
    this.spin = new T.Group(); scene.add(this.spin); this.spin.visible = false; for (const sd of [1, -1]) { const s = new T.Mesh(this.kit.eye, this.fire); s.scale.setScalar(0.16); s.position.set(0, 0.7, sd * TWIN.out); this.spin.add(s); const l = new T.Mesh(this.kit.flat, lm); l.rotation.x = -PI / 2; l.scale.set(TWIN.wide * 2, TWIN.out - TWIN.in, 1); l.position.set(0, 0.06, sd * (TWIN.out + TWIN.in) / 2); this.spin.add(l); const b = new T.Mesh(this.kit.flat, lm); b.scale.set(0.07, TWIN.out - TWIN.in, 1); b.rotation.x = -PI / 2; b.position.set(0, 0.7, sd * (TWIN.out + TWIN.in) / 2); this.spin.add(b); }
  }
  gone() { super.gone(); this.spin.visible = false; }
  fell() { this.spin.visible = false; }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.ang = Math.random() * 6; this.dir = Math.random() < 0.5 ? 1 : -1; }
  step(dt, w) {
    if (!this.on) return; const { P, d, off } = this.tick(dt, w), s = this.state; let go = 0;
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else { this.face += clamp(off, -2 * dt, 2 * dt); this.ang += this.dir * TWIN.turn * dt; if (d > 1.1 && this.reel <= 0 && !w.calmDown) go = TWIN.walk;
      if (!w.calmDown && d > TWIN.in && d < TWIN.out + 0.1) { const a = Math.atan2(P.x - this.x, P.z - this.z) - this.ang, side = Math.abs(Math.sin(a)) * d; if (side < TWIN.wide + 0.05) w.hurt(TWIN.hit, this.x, this.z, 5); } }
    this.v += (go - this.v) * (1 - Math.exp(-6 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v);
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, k = s === 'rise' ? soft(q) : s === 'die' ? 1 - soft((this.st0 - this.st) / 0.4) : 1, fl = this.calm ? 1 : 0.85 + 0.15 * Math.sin(t * 23);
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.bod.scale.setScalar(Math.max(0.001, k)); this.bod.position.y = this.calm ? 0 : Math.sin(t * 2.4) * 0.06; this.fire.color.setRGB(0.73, 0.78, 1).multiplyScalar(fl);
    this.spin.visible = s === 'walk'; this.spin.position.set(this.x, 0, this.z); this.spin.rotation.y = this.ang;
    this.end(dt, cam);
  }
}
