/* Three more monsters, built in code from Adem's pictures. Each faces +z, like the hero.
   Mudling: a slow lump of mud that lifts both arms and slams the floor around it (a warned ring).
   Lamp Moth: a small flier that circles, then dives in a straight line (a warned lane).
   Frog Archer: keeps its distance, takes aim along a thin line, shoots, and hops away when you get close.
   Rules are in step(), movement of the parts is in pose(), as in monster.js. */
import * as T from './three.module.min.js';
import { DEATH, dieTime, lowest } from './deaths.js';
import { rotGhoul, SKINS, limbs, wear } from './skins.js';
import { change, strip, place, patch } from './bodies.js';
import { ashShapes } from './ashwing.js';
import { SKIN as ASHSKIN } from './ashwing-skin.js';
import { twinShapes, WICKS as TWICKS } from './twinwick.js';
import { SKIN as TWINSKIN } from './twinwick-skin.js';
import { burrowShapes } from './burrower.js';
import { SKIN as BURROWSKIN } from './burrower-skin.js';
import { dirgeShapes, PIVOT as DPIV, WICKS, EYE as DEYE } from './dirge.js';
import { SKIN as DIRGESKIN } from './dirge-skin.js';
import { ghoulShapes, PIVOT, U as GU } from './ghoul.js';
import { SKIN as GHOULSKIN } from './ghoul-skin.js';
import { picture } from './sculpt.js';
import { mothShapes } from './moth.js';
import { SKIN as MOTHSKIN } from './moth-skin.js';
import { stalkerShapes, bowShapes, BOWTIP, PIVOT as SP, HAND as SHAND } from './stalker.js';
import { SKIN as STALKSKIN } from './stalker-skin.js';
import { sporeShapes } from './sporemaw.js';
import { SKIN as SPORESKIN } from './sporemaw-skin.js';
import { tickShapes, FUSE, U as TU, MID as TMID, GROUND as TGR } from './blasttick.js';
import { SKIN as TICKSKIN } from './blasttick-skin.js';
import { grim, horror } from './gore.js';
import { Shape, C, hash, lerp, turnTo, getKit, SIGNS } from './monster.js';

const _m4 = new T.Matrix4(), _box = new T.Box3(), PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const MUD = { r: 0.55, hp: 60, walk: 2.3, near: 1.5, reach: 1.85, lift: 0.55, hit: 12 };
export const MOTH = { r: 0.38, hp: 20, fly: 3.4, ring: 3.3, ready: 0.6, dive: 10.8, diveFor: 0.5, hit: 7, high: 1.2 };
export const FROG = { r: 0.42, hp: 32, walk: 2.1, keep: [4.2, 7.5], aim: 0.95, lock: 0.25, arrow: 13, hit: 9, far: 16, hop: 0.45, hopNear: 2.3 };

/* ---------- what all three share ---------- */
let discGeo = null;
const POPCOL = { mud: 0x8a6b3c, moth: 0xd8b25a, frog: 0x5f9a4a, puff: 0xc46a9c, tick: 0xd8632a, chant: 0x7a5ab0, soot: 0x4a4a58, dig: 0x8a7a6a, twin: 0xe0b040, mire: 0x6a7a3a, warden: 0xd89a3a, bell: 0xb08a4a, eel: 0x4a7a8a, dim: 0x5a5a80, bellows: 0xb0562a, wright: 0x9a8ab0, astro: 0x5a6aa0, pilgrim: 0x8ad0d0, tide: 0x2a5a80 };
const _v = new T.Vector3();
const WINDS = { wind: 1, lift: 1, aim: 1, fuse: 1, ready: 1, warn: 1, draw: 1, charge: 1, cast: 1, toll: 1, up: 1, hop: 1, drown: 1, feed: 1, march: 1 };
const TOPPLE = {};   /* kinds that fall over backwards when beaten, and how high their middle rests (in body sizes) once they lie */
/* the warning mark: a hot rim, a faint cracked glow inside, so the ground and the monster still show through */
let warnT = null; const warnTex = () => { if (warnT) return warnT; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), q = g.createRadialGradient(128, 128, 20, 128, 128, 127); q.addColorStop(0, 'rgba(255,255,255,.07)'); q.addColorStop(0.7, 'rgba(255,255,255,.13)'); q.addColorStop(0.9, 'rgba(255,255,255,.36)'); q.addColorStop(0.945, 'rgba(255,255,255,1)'); q.addColorStop(0.985, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(255,255,255,.4)'; for (let k = 0; k < 22; k++) { let a = k * 0.2856 + hash(k, 2) * 0.2, r = 118; g.lineWidth = 1 + hash(k, 5) * 1.6; g.beginPath(); g.moveTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); for (let i = 0; i < 4; i++) { a += (hash(k, i) - 0.5) * 0.35; r -= 8 + hash(i, k) * 16; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.stroke(); } return (warnT = new T.CanvasTexture(c)); };
let laneT = null; const laneTex = () => { if (laneT) return laneT; const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 128, 0); for (const [t, a] of [[0, 0], [0.03, 1], [0.07, 1], [0.12, 0.35], [0.3, 0.1], [0.7, 0.1], [0.88, 0.35], [0.93, 1], [0.97, 1], [1, 0]]) q.addColorStop(t, `rgba(255,255,255,${a})`); g.fillStyle = q; g.fillRect(0, 0, 128, 256); g.strokeStyle = 'rgba(255,255,255,.35)'; for (let k = 0; k < 14; k++) { let x = 20 + hash(k, 1) * 88, y = hash(k, 2) * 256; g.lineWidth = 1 + hash(k, 3); g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 3; i++) { x += (hash(k, i + 4) - 0.5) * 30; y += 12 + hash(i, k) * 16; g.lineTo(x, y); } g.stroke(); } return (laneT = new T.CanvasTexture(c)); };
export class Mob {
  constructor(scene, calm, spec, barY, rough = 0.85) {
    const kit = this.kit = getKit(); this.calm = calm; this.spec = spec; this.r = spec.r; this.on = false; this.J = {}; this.barY = barY; this.scene = scene;
    this.m = grim(new T.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0, bumpMap: kit.bump, bumpScale: 0.6, side: T.DoubleSide, emissive: 0x000000 }));
    const root = this.root = new T.Group(), bod = this.bod = new T.Group(); root.rotation.order = bod.rotation.order = 'YXZ'; root.add(bod); scene.add(root); root.visible = false;
    this.bar = new T.Group(); scene.add(this.bar); this.bars = [[0x0a0f14, 0.96, 0.15], [0xe2603c, 0.88, 0.08]].map(([c, w, h], i) => { const q = new T.Mesh(kit.flat, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: i ? 1 : 0.8, depthTest: false, depthWrite: false, toneMapped: false })); q.scale.set(w, h, 1); q.renderOrder = 10 + i; this.bar.add(q); return q; }); this.bar.visible = false;
  }
  part(geo, up, x = 0, y = 0, z = 0, mt = this.m) { const o = new T.Mesh(geo, mt); o.position.set(x, y, z); o.castShadow = o.receiveShadow = mt === this.m; up.add(o); return o; }
  lane(col) {   // a warning strip on the floor that fills up
    const L = new T.Group(); this.scene.add(L); L.visible = false; L.q = [0.26, 0.44].map((o, i) => { const q = new T.Mesh(this.kit.flat, new T.MeshBasicMaterial({ color: col, map: laneTex(), transparent: true, opacity: 0.34 + o * 0.5, depthWrite: false, toneMapped: false })); q.rotation.x = -PI / 2; q.position.y = 0.03 + i * 0.012; q.renderOrder = 2 + i; L.add(q); return q; }); return L;
  }
  showLane(L, on, wide, long, fill) { L.visible = on; if (!on) return; L.position.set(this.x, 0, this.z); L.rotation.y = this.face; L.q.forEach((o, i) => { const l = Math.max(0.05, long * (i ? fill : 1)); o.scale.set(wide, l, 1); o.position.z = l / 2; }); }
  disc(col, col2 = col) {   // a warning circle on the floor that fills up
    const R = new T.Group(); this.scene.add(R); R.visible = false; discGeo = discGeo || new T.CircleGeometry(1, 40);
    R.q = [[col2, 0.75], [col, 0.75]].map(([c, o], i) => { const q = new T.Mesh(discGeo, new T.MeshBasicMaterial({ color: c, map: warnTex(), transparent: true, opacity: o, depthWrite: false, toneMapped: false })); q.rotation.x = -PI / 2; q.position.y = 0.03 + i * 0.012; q.renderOrder = 2 + i; R.add(q); return q; }); return R;
  }
  showDisc(R, on, x, z, rad, fill) { R.visible = on; if (!on) return; R.position.set(x, 0, z); R.q[0].scale.setScalar(rad); R.q[1].scale.setScalar(rad * Math.max(0.05, fill)); }
  get alive() { return this.on && this.state !== 'die'; }
  /* takes on its sculpted body (skins.js), if it has one: at once when that is there already, or later, while it is out of sight. fit(H, body): each kind moves its own joints. True if grown ice has to be made anew */
  reskin() { return change(this); }
  spawn(x, z, face, wait) { if (this.wants && !this.skinned) this.reskin(); Object.assign(this, { on: true, x, z, face, hp: this.spec.hp, top: this.spec.hp, cd: 1.3 + wait, kx: 0, kz: 0, v: 0, walk: 0, flash: 0, popped: false, was: '', cut: -1, axeCut: 0, reel: 0, J: {}, seen: false, age: Math.random() * 9 }); this.set('rise', 1); const fx = this.w && this.w.fx; if (fx) { const c = POPCOL[this.kind] || 0xa08a6a; fx.ring(x, z, this.boss ? 4 : 1.4, c, 0.5); fx.flash(x, 0.6, z, c, this.boss ? 4 : 1.8, 0.25); if (this.boss) fx.beam(x, z, 1.2, c, 0.8); }   /* arrives with a flash, so you see where it came up */ }
  gone() { this.on = false; this.root.visible = this.bar.visible = false; }
  set(state, st) { this.state = state; this.st = this.st0 = st; }
  hit(dmg, hx, hz, kb) {
    this.hp -= dmg; this.flash = 1; this.seen = true; this.reel = 0.28; const d = Math.hypot(this.x - hx, this.z - hz) || 1; this.blow = [(this.x - hx) / d, (this.z - hz) / d, kb]; this.kx += (this.x - hx) / d * kb * this.push; this.kz += (this.z - hz) / d * kb * this.push;
    if (this.hp <= 0) { this.set('die', dieTime(this)); this.flash = 0.3; this.lift = undefined; this.fell?.(); const still = !this.boss || !TOPPLE[this.kind], v = still ? 0 : this.boss ? 0.5 : 1.7 + Math.min(4, kb) * 0.35, nx = (this.x - hx) / d, nz = (this.z - hz) / d, f = nx * Math.sin(this.face) + nz * Math.cos(this.face), sd = nx * Math.cos(this.face) - nz * Math.sin(this.face); this.kx = this.kz = 0; this.dvx = nx * v; this.dvz = nz * v; this.dvy = 0; this.dy = 0; this.hits = 0; this.fallA = 0; this.dvs = sd; this.spx = -f; this.spz = -sd; this.tum = still ? 0 : 1; if (this.boss && !still) { const sgn = this.x - hx >= 0 ? 1 : -1; this.faceTo = this.kind === 'bellows' ? 0.3 * sgn : -sgn * PI / 2 + 0.35 * sgn;   /* the round Bellows only slumps back, its face to the player */ this.spx = -1; this.spz = 0; this.dvx = sgn * 0.5; this.dvz = 0; } }   /* a guardian turns as it reels and goes down on its back across the hall, face up, so the player sees who they beat */   /* the killing blow staggers it: it reels back a step, topples away from the hit, lies still, then sinks into the floor */ else this.hurt?.(); if (kb && this.w && this.w.struck) this.w.struck(this, (this.x - hx) / d, (this.z - hz) / d, kb, false, this.hp <= 0); return { dmg, front: false, dead: this.hp <= 0 };
  }
  tick(dt, w) { this.w = w; const P = w.P, dx = P.x - this.x, dz = P.z - this.z, d = Math.hypot(dx, dz) || 1; this.st -= dt; if (this.boss && this.state === 'die' && this.st < 0.001) this.st = 0.001; else this.age += dt;   /* a fallen guardian lies still: no breathing, no bobbing */   /* a beaten guardian is never cleared away: its body stays until the hero leaves the floor */ this.cd -= dt; this.reel -= dt; return { P, d, off: turnTo(Math.atan2(dx, dz), this.face) }; }
  go(dt, w, vx, vz) { this.x += (vx + this.kx) * dt; this.z += (vz + this.kz) * dt; const k = Math.exp(-7 * dt); this.kx *= k; this.kz *= k; w.keepIn(this); }
  e(n, to, r, dt) { const v = this.J[n] === undefined ? to : this.J[n]; return (this.J[n] = v + (to - v) * (1 - Math.exp(-r * dt))); }
  q() { return this.st0 ? 1 - Math.max(0, this.st) / this.st0 : 1; }
  end(dt, cam) {   // the flash when hit, the shrink when beaten, and the life bar
    this.flash = Math.max(0, this.flash - dt * 7); const s = this.state, fx = this.w && this.w.fx, die = s === 'die', at = this.burst ? 0 : this.boss ? 1.05 : 2.38,   /* a Puffcap stays put for its last cloud; a Twinwick has no body to throw */ u = die ? this.st0 - this.st : 0, hot = die ? 0 : WINDS[s] ? this.q() : 0;
    this.m.emissive.setRGB(1, die ? 0.9 : 0.86 - 0.5 * hot, die ? 0.8 : 0.66 - 0.5 * hot).multiplyScalar(this.flash * 0.12 + (this.glow || 0) + hot * (die ? 0.1 : 0.3));   /* glows hotter as an attack winds up, and white just before it bursts */
    if (fx) {
      if (die && this.tum && (this.boss || !this.popped)) {   /* knocked down by the blow */
        const fr = Math.exp(-5 * dt); this.dvx *= fr; this.dvz *= fr; this.x += this.dvx * dt; this.z += this.dvz * dt; this.w.keepIn(this);
        const R = this.root, top = TOPPLE[this.kind], wl = Math.hypot(this.spx, this.spz) || 1;
        if (top) {   /* it goes over backwards, away from the blow: slowly at first, then it drops like a felled thing, and lands on its back */
          const A = this.kind === 'bellows' ? 1.28 : 1.4, c = this.bod.position.y + this.r * 0.9;
          if (u > (this.boss ? 0.25 : 0.1) && this.fallA < A) { this.fallA = Math.min(A, this.fallA + dt * (this.boss ? 0.5 + 5 * this.fallA : 1.1 + 8 * this.fallA));   /* a guardian sways first, then goes over slowly and lands hard */ if (this.fallA >= A) { this.hits = 1; this.landT = u; this.dvx *= 0.3; this.dvz *= 0.3; this.w.puff(this.x, this.z, 0, 0, 4); if (this.boss) { for (let i = 0; i < 6; i++) { const q = i * 1.05; this.w.puff(this.x + Math.sin(q) * this.r * 1.2, this.z + Math.cos(q) * this.r * 1.2, 0, 0, 5); } if (this.w.thud) this.w.thud(this.x, this.z); if (this.w.gore) this.w.gore.pool(this.x + this.spx / wl * -this.r * 1.6, this.z + this.spz / wl * -this.r * 1.6, this.kind, this.r * 2.2 + 1.2); } else { if (this.w.gore) this.w.gore.pool(this.x, this.z, this.kind, this.r * 2.2); fx.wisp(this.x, 0.5, this.z, 3); } } }
          const k = this.fallA / A, settle = this.hits ? Math.max(0, 1 - (u - this.landT) / 0.24) : 0, a = this.fallA - (this.hits ? 0.09 * Math.sin(settle * Math.PI) : 0);   /* one small bounce as it lands */
          R.rotation.x = this.spx / wl * a; R.rotation.z = this.spz / wl * a; _v.set(0, c, 0).applyEuler(R.rotation); R.position.x = this.x - _v.x; R.position.z = this.z - _v.z; R.position.y += (this.r * top - c) * k * k + c - _v.y;
        } else {   /* the others crumple in their own way (their own pose); the blow only rocks them back for a moment */
          if (!this.hits && u > 0.5) { this.hits = 1; this.dvx *= 0.3; this.dvz *= 0.3; this.w.puff(this.x, this.z, 0, 0, 4); if (this.w.gore) this.w.gore.pool(this.x, this.z, this.kind, this.r * 2.2); fx.wisp(this.x, 0.5, this.z, 3); }
          const rk = Math.max(0, 1 - u / 0.3); R.rotation.x = this.spx / wl * 0.3 * Math.sin(rk * Math.PI); R.rotation.z = this.spz / wl * 0.3 * Math.sin(rk * Math.PI); R.position.x = this.x; R.position.z = this.z;
        }
        this.tum = 2; const sink = this.boss ? 0 : Math.max(0, (u - (this.st0 - 0.8)) / 0.8); R.position.y -= sink * (0.45 + this.r * 0.7);   /* then the floor takes it, slowly */
      } else if (!die && this.tum) { this.tum = 0; this.root.rotation.x = this.root.rotation.z = 0; }
      if (this.boss && die && this.tum) { const d = Math.atan2(Math.sin(this.faceTo - this.face), Math.cos(this.faceTo - this.face)); this.face += d * Math.min(1, dt * 7); this.root.rotation.y = this.face; if (this.m.emissive) this.m.emissive.setScalar(0.03 * Math.min(1, (this.st0 - this.st) / 1.2)); }   /* and a little light stays on the body, so it never reads as a black lump */
      if (this.boss && die && !DEATH[this.kind]) { const R = this.root; if (this.st > 0.0011 || this.lift === undefined) { R.updateMatrixWorld(true); this.lift = Math.max(-0.6, -0.05 - lowest(R)); R.position.y += this.lift; this.liftY = R.position.y; } else R.position.y = this.liftY; }   /* a guardian's body rests on the floor, never half inside it */
      if (die && !this.popped && this.st0 - this.st >= at) { this.popped = true; if (this.boss) { if (!TOPPLE[this.kind] && !DEATH[this.kind]) { for (let i = 0; i < 5; i++) { const a = i * 1.26; this.w.puff(this.x + Math.sin(a) * this.r, this.z + Math.cos(a) * this.r, 0, 0, 5); } if (this.w.gore) this.w.gore.pool(this.x + this.r * 1.4, this.z, this.kind, this.r * 2.2 + 1.2); } }   /* a guardian comes down hard: dust, a slow beat, one wide pool. No burst, no sparks */
        else if (this.burst) { fx.death(this.x, this.z, POPCOL[this.kind] || 0xa08a6a, this.r * 2.2, false); if (this.w.gore) this.w.gore.burst(this.x, this.z, this.kind, this.r * 2.2, false, POPCOL[this.kind]); } }   /* only guardians and things that blow themselves up still burst */
      if (WINDS[this.was] && !WINDS[s] && s !== 'walk' && s !== 'fly' && s !== 'die' && s !== 'daze' && s !== 'rest') fx.flash(this.x, 0.8, this.z, 0xff8a5a, this.boss ? 3.2 : 1.7, 0.16);   /* the moment an attack lets go */
    }
    this.m.userData.wound.value = die ? Math.min(this.m.userData.wound.value, this.boss ? 0.45 : 0.3) : 0.12 + 0.88 * (1 - clamp(this.hp / (this.top || this.spec.hp), 0, 1) * (this.boss ? 1 : 0.6) - (this.boss ? 0 : 0.4));   /* a beaten body keeps its own skin: it is bloodied, not painted red */ { const E = this.eyeM; if (E) { const k = Math.max(E.color.r, E.color.g, E.color.b); E.color.setRGB(k, k * 0.1, k * 0.04); if (die && this.boss) E.color.multiplyScalar(Math.max(0, 1 - (this.st0 - this.st) / 0.8)); } }   /* wounds show, and every eye burns red */
    if (WINDS[s] && !WINDS[this.was] && this.w && this.w.growl) this.w.growl(this);
    this.was = s; this.root.scale.setScalar(1);   /* the other deaths are in deaths.js */
    const B = this.bar; B.visible = SIGNS.bars && this.seen && this.state !== 'die'; if (B.visible) { B.position.set(this.x, this.barY, this.z); B.quaternion.copy(cam.quaternion); const f = clamp(this.e('bar', this.hp / (this.top || this.spec.hp), 14, dt), 0.001, 1); this.bars[1].scale.x = 0.88 * f; this.bars[1].position.x = -0.44 * (1 - f); }
  }
}

/* ---------- the Rot Ghoul (code name Mudling), shaped in ghoul.js ---------- */
let mudKit = null;
function makeMud() { const t = picture(GHOULSKIN); return { shape: ghoulShapes(), map: t, ring: new T.CircleGeometry(1, 40) }; }
export const ghoulKit = () => (mudKit = mudKit || makeMud());
const NEWNAME = { body: 'trunk' };
export class Mudling extends Mob {
  constructor(scene, calm, O0) {   /* O: another body on the same bones, such as the Dirge Ghoul. A plain Rot Ghoul wears the sculpted skin (skins.js) as soon as that has arrived */
    const O = O0 || { hip: PIVOT.body[1], eye: [26 * GU, (352 - 304) * GU, (800 - 715) * GU], ball: 1, tone: 1.25 };
    super(scene, calm, MUD, 2.05); this.wants = !O0 && new.target === Mudling ? SKINS.mud : null; const fresh = this.wants && rotGhoul(), k = O.kit || (fresh ? { ring: discGeo = discGeo || new T.CircleGeometry(1, 40) } : ghoulKit()), S = fresh ? { pivot: n => fresh.H.piv[NEWNAME[n] || n] } : k.shape; this.push = 0.55; this.glow = 0.02;
    this.m = grim(new T.MeshStandardMaterial({ vertexColors: true, map: k.map || null, bumpMap: k.map || null, bumpScale: 3, roughness: 0.74, side: T.DoubleSide, emissive: 0x000000 }), O.tone, true);
    /* each joint is a group at its own place: trunk on the hips, head, arms and forearms, legs and shins */
    const HIP = O.hip, joint = (up, base, ...ks) => { const g = new T.Group(), q = S.pivot(ks[0]); g.position.set(q[0] - base[0], q[1] - base[1], q[2] - base[2]); g.home = g.position.clone(); if (!fresh) for (const n of ks) this.part(S[n], g); up.add(g); g.base = q; return g; };
    this.trunk = joint(this.bod, [0, 0, 0], 'body'); this.trunk.rotation.order = 'YXZ'; this.head = joint(this.trunk, this.trunk.base, 'head'); this.jaw = joint(this.head, this.head.base, 'jaw'); this.arms = ['L', 'R'].map(e => { const o = joint(this.trunk, this.trunk.base, 'arm' + e); o.low = joint(o, o.base, 'fore' + e); return o; }); this.legs = ['L', 'R'].map(e => { const o = joint(this.bod, [0, 0, 0], 'leg' + e); o.low = joint(o, o.base, 'shin' + e); return o; }); this.hip = HIP;
    this.eyeM = new T.MeshBasicMaterial({ color: 0xff2408, toneMapped: false }); if (!fresh) for (const x of [1, -1]) this.part(this.kit.eye, this.head, x * O.eye[0], O.eye[1], O.eye[2], this.eyeM).scale.set(0.0135 * O.ball, 0.012 * O.ball, 0.01 * O.ball); this.joint = joint; if (fresh) this.reskin();
    this.ring = new T.Group(); scene.add(this.ring); this.ring.visible = false; this.rings = [0.8, 0.8].map((o, i) => { const q = new T.Mesh(k.ring, new T.MeshBasicMaterial({ color: i ? 0xd9a03a : 0xe8b050, map: warnTex(), transparent: true, opacity: o, depthWrite: false, toneMapped: false })); q.rotation.x = -PI / 2; q.position.y = 0.03 + i * 0.012; q.renderOrder = 2 + i; this.ring.add(q); return q; });
  }
  fit(H, B) {
    strip(this); this.hands = []; this.feet = []; const p = H.piv; place(this.trunk, H, 'trunk'); place(this.head, H, 'head', 'trunk'); place(this.jaw, H, 'jaw', 'head');
    const end = (up, n, on) => { const o = new T.Group(); up.add(o); return place(o, H, n, on); }; ['L', 'R'].forEach((e, i) => { place(this.arms[i], H, 'arm' + e, 'trunk'); place(this.arms[i].low, H, 'fore' + e, 'arm' + e); place(this.legs[i], H, 'leg' + e); place(this.legs[i].low, H, 'shin' + e, 'leg' + e); this.hands.push(end(this.arms[i].low, 'hand' + e, 'fore' + e)); this.feet.push(end(this.legs[i].low, 'foot' + e, 'shin' + e)); });
    this.hip = p.trunk[1]; this.more?.(H); wear(this, B, { ...limbs(this), ...this.own }, this.eyeM.color);
  }
  gone() { super.gone(); this.ring.visible = false; }
  step(dt, w) {
    if (!this.on) return; const { d, off } = this.tick(dt, w), s = this.state; let go = 0;
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (Math.random() < 0.4) w.puff(this.x, this.z, 0, 0, 1); if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'lift') { if (this.q() < 0.4) this.face += clamp(off, -1.5 * dt, 1.5 * dt); if (this.st <= 0) { this.set('slam', 0.42); this.done = false; } }
    else if (s === 'slam') { if (!this.done && this.q() > 0.22) { this.done = true; w.slam(this.x + Math.sin(this.face) * 0.5, this.z + Math.cos(this.face) * 0.5); if (d < MUD.reach) w.hurt(MUD.hit, this.x, this.z, 7); } if (this.st <= 0) { this.set('walk', 0); this.cd = 0.55 + Math.random() * 0.4; } }
    else { this.face += clamp(off, -3 * dt, 3 * dt); if (d > this.r + 0.6 && this.reel <= 0 && !w.calmDown) go = MUD.walk; if (!w.calmDown && this.cd <= 0 && d < MUD.near) this.set('lift', MUD.lift); }
    this.v += (go - this.v) * (1 - Math.exp(-8 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v);
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, t = this.age, calm = this.calm, q = this.q(), e = (n, to, r) => this.e(n, to, r, dt); this.walk += Math.max(0, this.v) * dt * 4.2; const w = this.walk, go = clamp(this.v / 1.2, 0, 1), breath = calm ? 0 : Math.sin(t * 1.7);
    let y = 0, pitch = 0.05 + 0.05 * go, roll = Math.cos(w) * 0.1 * go, az = breath * 0.02, ax = 0, fx = -0.18, look = -0.05 * go, jaw = 0.02 + breath * 0.03, eye = 1, rate = 12, twist = Math.sin(w) * 0.12 * go, crouch = 0;
    const L = [Math.sin(w) * 0.5 * go, -Math.sin(w) * 0.5 * go], K = [Math.max(0, Math.cos(w)) * 0.7 * go, Math.max(0, -Math.cos(w)) * 0.7 * go];
    if (s === 'rise') { const a = soft(q * 1.1); y = -1.75 * (1 - a); az = 2.2 * (1 - a); fx = -0.8 * (1 - a); pitch = 0.3 * (1 - a); jaw = 0.3 * (1 - a); rate = 60; }   /* claws its way up out of the ground */
    if (s === 'lift') { const a = soft(q / 0.55); az = 2.15 * a; ax = -0.35 * a; fx = mix(-0.18, -0.7, a); pitch = -0.2 * a; look = -0.25 * a; jaw = 0.34 * a; eye = 1 + 1.6 * a; roll = calm ? 0 : Math.sin(t * 50) * 0.02 * a; twist = 0; rate = 20; }
    if (s === 'slam') { const a = 1 - soft((q - 0.55) / 0.45); az = 0.16 * a; ax = -0.95 * a; fx = mix(-0.18, -0.12, a); pitch = 0.72 * a; look = -0.5 * a; jaw = 0.3 * a; crouch = 0.55 * a; twist = 0; rate = 34; }
    if (s === 'die') { const a = soft((this.st0 - this.st) / 0.5); az = 0.5 * a; ax = -0.25 * a; fx = -0.5 * a; look = -0.3 * a; jaw = 0.26 * a; crouch = 0.25 * a; eye = 1 - 0.55 * a; rate = 30; }   /* arms fall slack */
    if (this.reel > 0 && s === 'walk') { pitch = -0.22; look = 0.25; jaw = 0.3; az = 0.35; rate = 22; }
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; this.bod.scale.setScalar(1);
    const CR = e('crouch', crouch, rate); this.bod.position.y = e('y', y, rate) - (1 - Math.cos(CR)) * this.hip - Math.abs(Math.sin(w)) * 0.03 * go; this.bod.rotation.set(0, 0, 0);
    this.trunk.rotation.set(e('pitch', pitch, rate), e('twist', twist, rate), e('roll', roll, rate)); this.head.rotation.set(e('look', look, rate), -this.trunk.rotation.y * 0.8, -this.trunk.rotation.z * 0.7); this.jaw.rotation.x = e('jaw', jaw, rate);
    const AZ = e('az', az, rate), AX = e('ax', ax, rate), FX = e('fx', fx, rate); this.arms.forEach((o, i) => { const sd = i ? -1 : 1, sw = Math.sin(w) * 0.34 * go * sd; o.rotation.set(AX + sw, 0, sd * AZ + (s === 'die' ? 0.12 * sd * i : 0)); o.low.rotation.set(FX - Math.max(0, -sw) * 0.6, 0, sd * -0.12 * AZ); });
    this.legs.forEach((o, i) => { const l = e('l' + i, L[i], rate), kn = e('k' + i, K[i], rate); o.rotation.x = l - CR; o.low.rotation.x = kn + CR * 1.9; o.position.y = o.home.y; });
    if (this.skinned && s !== 'die') { this.feet.forEach((o, i) => { const l = this.legs[i]; o.rotation.x = clamp(-(l.rotation.x + l.low.rotation.x), -0.7, 0.5) * 0.8; }); this.hands.forEach(o => { o.rotation.x = e('hand', s === 'lift' ? -0.45 : s === 'slam' ? 0.35 : -0.08 + breath * 0.05, 9); }); }   /* soles stay flat, wrists follow through */
    this.eyeM.color.setRGB(1, 0.93, 0.6).multiplyScalar(e('eye', eye, 12) * 0.85);
    const R = this.ring, wave = s === 'slam' && q > 0.22 && q < 0.75; R.visible = s === 'lift' || wave; this.rings[1].material.opacity = wave ? 0.9 * (1 - (q - 0.22) / 0.53) : 0.8; this.rings[0].visible = !wave;
    if (wave) { R.position.set(this.x, 0, this.z); this.rings[1].scale.setScalar((MUD.reach + 0.1) * (0.35 + 0.65 * soft((q - 0.22) / 0.3))); }   // the slam spreads out across the ring
    else if (R.visible) { R.position.set(this.x, 0, this.z); this.rings[0].scale.setScalar(MUD.reach + 0.1); this.rings[1].scale.setScalar((MUD.reach + 0.1) * Math.max(0.05, soft(q))); }
    this.end(dt, cam);
  }
}

/* ---------- the Grave Moth (code name Lamp Moth), shaped in moth.js ---------- */
let mothKit = null; const makeMoth = () => ({ shape: mothShapes(), map: picture(MOTHSKIN) });
export class Moth extends Mob {
  constructor(scene, calm, own = null, tone = 1.25) {
    super(scene, calm, MOTH, 1.95, 0.95); const k = own || (mothKit = mothKit || makeMoth()); this.push = 1.5; this.glow = 0.1; this.orb = Math.random() * 6; this.turn = Math.random() < 0.5 ? 1 : -1;
    const S = k.shape;
    this.m = grim(new T.MeshStandardMaterial({ vertexColors: true, map: k.map, bumpMap: k.map, bumpScale: 2.5, roughness: 0.62, alphaTest: 0.5, side: T.DoubleSide, emissive: 0x000000 }), tone, true); this.glow = 0.16;   /* its pale wings catch a little light, so it shows up in the dark */
    const joint = (up, base, n) => { const g = new T.Group(), q = S.pivot(n); g.position.set(q[0] - base[0], q[1] - base[1], q[2] - base[2]); this.part(S[n], g); up.add(g); g.base = q; return g; };
    this.torso = joint(this.bod, [0, 0, 0], 'body'); this.head = joint(this.bod, [0, 0, 0], 'head'); this.jaw = joint(this.head, this.head.base, 'jaw'); this.tail = joint(this.bod, [0, 0, 0], 'tail'); this.legs = joint(this.bod, [0, 0, 0], 'legs'); this.wings = ['L', 'R'].map(n => joint(this.bod, [0, 0, 0], 'wing' + n)); this.joint = joint;
    this.L = this.lane(0xfff0b0); this.eyeC = new T.Color(1, 1, 1); if (!own) { this.wants = SKINS.moth; this.reskin(); }
  }
  fit(H, B) { strip(this); for (const n of ['torso', 'head', 'tail', 'legs']) place(this[n], H, n); place(this.jaw, H, 'jaw', 'head'); this.wings.forEach((o, i) => place(o, H, 'wing' + 'LR'[i])); wear(this, B, { torso: this.torso, head: this.head, jaw: this.jaw, tail: this.tail, legs: this.legs, wingL: this.wings[0], wingR: this.wings[1] }, this.eyeB ? this.eyeB.color : this.eyeC); }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.eyeC.setScalar(1); }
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
    if (s === 'die') { const a = soft((this.st0 - this.st) / 0.45); y = mix(y, 0.3, a); roll = 0.55 * a; pitch = 0.1; wide = 0.12 * (1 - a); beat = 30; rate = 30; }
    if (this.reel > 0 && s !== 'die') roll += 0.5;
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; this.bod.position.y = e('y', y, s === 'rise' ? 60 : rate); this.bod.rotation.set(e('pitch', pitch, rate), 0, e('roll', roll, rate));
    { const dive = s === 'dive', ready = s === 'ready', dead = s === 'die', w = calm ? 0 : 1; this.jaw.rotation.x = e('jaw', dive ? 0.42 : ready ? 0.3 : this.reel > 0 ? 0.35 : dead ? 0.3 : 0.05 + 0.05 * Math.sin(t * 2.3) * w, 16); this.head.rotation.set(e('nod', ready ? 0.3 : dive ? -0.35 : dead ? 0.35 : 0.08, 14), Math.sin(t * 1.3) * 0.12 * w * (s === 'fly' ? 1 : 0), 0); this.tail.rotation.set(e('tail', dive ? 0.25 : ready ? 0.5 : dead ? 0.2 : 0.1 + Math.sin(t * 2.6) * 0.08 * w, 8), Math.sin(t * 1.9) * 0.1 * w * (dead ? 0 : 1), 0); this.legs.rotation.x = e('legs', dive ? -0.5 : ready ? -0.25 : dead ? 0.7 : 0.2 + Math.sin(t * 3.4) * 0.07 * w, 10); }
    const flap = calm ? 0.2 : 0.12 + Math.sin(t * beat) * 0.7 * e('wide', wide, 14); this.wings.forEach((o, i) => { o.rotation.z = (i ? -1 : 1) * flap; });
    this.showLane(this.L, SIGNS.strips && s === 'ready', 1.3, MOTH.dive * MOTH.diveFor, soft(q)); this.end(dt, cam);
  }
}

/* ---------- the Bog Stalker (code name Frog Archer), shaped in stalker.js ---------- */
let frogKit = null;
function makeFrog() { const o = bowShapes(), shape = stalkerShapes(); return { shape, map: picture(STALKSKIN), bow: o.bow, arrow: o.arrow, streak: new T.BoxGeometry(0.05, 0.05, 1.3).translate(0, 0, -0.75), string: () => new T.BufferGeometry().setFromPoints([new T.Vector3(0, BOWTIP[0], BOWTIP[1]), new T.Vector3(0, 0, BOWTIP[1]), new T.Vector3(0, -BOWTIP[0], BOWTIP[1])]) }; }
/* bends an arm so that its hand reaches a place: "to" is given in the space of the arm's own parent, "pole" is where the elbow points */
const _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Vector3(), _p = new T.Vector3(), _q = new T.Quaternion(), _q2 = new T.Quaternion();
function reach(arm, to, pole) {
  const A = arm.up1, B = arm.up2, la = arm.l1, lb = arm.l2; _a.copy(to).sub(arm.position); const d = clamp(_a.length(), Math.abs(la - lb) + 0.02, (la + lb) * 0.995); _a.normalize(); const x = (la * la - lb * lb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, la * la - x * x));
  _p.copy(pole).addScaledVector(_a, -pole.dot(_a)).normalize(); _b.copy(_a).multiplyScalar(x).addScaledVector(_p, h); _c.copy(_a).multiplyScalar(d).sub(_b).normalize(); _b.normalize();
  arm.quaternion.setFromUnitVectors(A, _b); _q.setFromUnitVectors(B, _c); arm.low.quaternion.copy(_q2.copy(arm.quaternion).invert().multiply(_q));
}
const V = (x, y, z) => new T.Vector3(x, y, z), QX = a => new T.Quaternion().setFromEuler(new T.Euler(...a));
const BOW_AIM = V(0.09, 1.12, 0.56), BOW_REST = V(0.36, 0.7, 0.3), BQ_AIM = QX([0, 0, 0.22]), BQ_REST = QX([1.25, 0.12, 0]), POLE_L = V(0.5, -0.9, -0.25), POLE_R = V(-0.75, -0.1, -0.7), STR = V(0, 0, 0), HT = V(0, 0, 0);
export class FrogArcher extends Mob {
  constructor(scene, calm) {
    super(scene, calm, FROG, 2.0, 0.7); const k = frogKit = frogKit || makeFrog(), S = k.shape; this.push = 1.2; this.glow = 0.02; this.side = Math.random() < 0.5 ? 1 : -1; this.hopCd = 0;
    this.m = grim(new T.MeshStandardMaterial({ vertexColors: true, map: k.map, bumpMap: k.map, bumpScale: 3, roughness: 0.66, side: T.DoubleSide, emissive: 0x000000 }), 1.2, true);
    const joint = (up, base, ...ks) => { const g = new T.Group(), q = S.pivot(ks[0]); g.position.set(q[0] - base[0], q[1] - base[1], q[2] - base[2]); for (const n of ks) this.part(S[n], g); up.add(g); g.base = q; return g; }, O = [0, 0, 0];
    this.hips = joint(this.bod, O, 'hip'); this.trunk = joint(this.bod, O, 'body'); this.trunk.rotation.order = 'YXZ'; this.head = joint(this.trunk, this.trunk.base, 'head'); this.head.rotation.order = 'YXZ'; this.jaw = joint(this.head, this.head.base, 'jaw'); this.eyeB = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); this.part(S.eyes, this.head, 0, 0, 0, this.eyeB);
    this.arms = ['L', 'R'].map((e, i) => { const o = joint(this.trunk, this.trunk.base, 'arm' + e), sd = i ? -1 : 1; o.low = joint(o, o.base, 'fore' + e); o.up1 = o.low.position.clone(); o.l1 = o.up1.length(); o.up1.normalize(); o.up2 = V(sd * SHAND[0] - o.low.base[0], SHAND[1] - o.low.base[1], SHAND[2] - o.low.base[2]); o.l2 = o.up2.length(); o.up2.normalize(); return o; });
    this.legs = ['L', 'R'].map(e => { const o = joint(this.bod, O, 'leg' + e); o.shin = joint(o, o.base, 'shin' + e); o.foot = joint(o.shin, o.shin.base, 'foot' + e); return o; }); this.eyeS = 1;
    this.bow = new T.Group(); this.bod.add(this.bow); this.part(k.bow, this.bow); this.str = new T.Line(k.string(), new T.LineBasicMaterial({ color: 0x8a7c60 })); this.bow.add(this.str); this.nock = this.part(k.arrow, this.bow);
    const streakM = new T.MeshBasicMaterial({ color: 0xff8a6a, transparent: true, opacity: 0.35, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
    this.shots = [0, 1].map(() => { const g = new T.Group(); scene.add(g); g.visible = false; this.part(k.arrow, g); this.part(k.streak, g, 0, 0, 0, streakM); g.scale.setScalar(1.35); return { g, on: false, x: 0, z: 0, dx: 0, dz: 1, trav: 0 }; }); this.L = this.lane(0xff6a4a); this.gait = [0.428, 0.037, 0.409, -0.115, 0.115, SP.leg[1]]; this.wants = SKINS.frog; this.reskin();
  }
  fit(H, B) {   /* the bow, its string and the arrow stay as they are */
    const own = new Set([this.nock, ...this.bow.children]); strip(this, o => own.has(o)); for (const o of own) if (o.isMesh) o.castShadow = true;
    const p = H.piv, L = p.legL, S = p.shinL, F = p.footL; place(this.hips, H, 'hips'); place(this.trunk, H, 'trunk'); place(this.head, H, 'head', 'trunk'); place(this.jaw, H, 'jaw', 'head');
    ['L', 'R'].forEach((e, i) => { const a = this.arms[i], l = this.legs[i], sd = i ? -1 : 1; place(a, H, 'arm' + e, 'trunk'); place(a.low, H, 'fore' + e, 'arm' + e); a.up1.copy(a.low.position); a.l1 = a.up1.length(); a.up1.normalize(); a.up2.set(sd * H.palm[0] - a.low.base[0], H.palm[1] - a.low.base[1], H.palm[2] - a.low.base[2]); a.l2 = a.up2.length(); a.up2.normalize(); place(l, H, 'leg' + e); place(l.shin, H, 'shin' + e, 'leg' + e); place(l.foot, H, 'foot' + e, 'shin' + e); });
    this.gait = [L[1] - S[1], S[2] - L[2], S[1] - F[1], F[2] - S[2], F[1], L[1]]; wear(this, B, { ...limbs(this), hips: this.hips, footL: this.legs[0].foot, footR: this.legs[1].foot }, this.eyeB.color);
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
      if (this.st <= 0) { const o = this.shots.find(q => !q.on); if (o) Object.assign(o, { on: true, x: this.x + fx * 0.5, z: this.z + fz * 0.5, dx: fx, dz: fz, trav: 0.5 }); if (w.snd) w.snd('loose', 0, this); this.set('walk', 0); this.cd = 1.7 + Math.random() * 1.2; this.loosed = 0.3; }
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
    if (!this.on) return; const s = this.state, t = this.age, calm = this.calm, q = this.q(), e = (n, to, r) => this.e(n, to, r, dt); this.walk += this.v * dt * 4.2; const w = this.walk, go = s === 'walk' ? clamp(this.v / 1.2, 0, 1) : 0, breath = calm ? 0 : Math.sin(t * 2.1);
    /* it stalks: bent low at the hips, knees folded, head up and forward */
    let pitch = 0.62 + breath * 0.02, look = -0.5, twist = Math.sin(w) * 0.1 * go, jaw = 0.02 + breath * 0.03, rate = 12, up = 0, aim = 0, pull = 0, quiv = 0, eye = 1; const L = [-0.62 - Math.sin(w) * 0.42 * go, -0.62 + Math.sin(w) * 0.42 * go], B = [1.0 + Math.max(0, -Math.cos(w)) * 0.55 * go, 1.0 + Math.max(0, Math.cos(w)) * 0.55 * go];
    if (s === 'rise') { up = 5 * (1 - soft(q * 1.25)) ** 2; const a = soft((q - 0.7) / 0.12) * (1 - soft((q - 0.84) / 0.16)); L[0] = L[1] = -0.62 - 0.6 * a; B[0] = B[1] = 1 + 0.9 * a; rate = 40; }
    if (s === 'aim') { quiv = soft(q / 0.12) * (1 - soft((q - 0.2) / 0.14)); aim = soft((q - 0.06) / 0.26); pull = soft((q - 0.36) / 0.3); jaw = 0.06 + 0.16 * pull; eye = 1 + 0.7 * pull; rate = 20; }   /* an arrow from the quiver, the bow comes up, the string goes back to the jaw */
    if (this.loosed > 0 && s !== 'die') { aim = 1; jaw = 0.3; rate = 30; }
    if (aim > 0 && s !== 'die') { pitch = mix(pitch, 0.3, aim); look = mix(look, -0.24, aim); twist = -0.72 * aim; L[0] = mix(L[0], -0.95, aim); B[0] = mix(B[0], 1.05, aim); L[1] = mix(L[1], -0.1, aim); B[1] = mix(B[1], 0.85, aim); }
    if (s === 'hop') { const a = Math.sin(q * PI); up = a * 0.75; pitch = 0.75; L[0] = -0.9 - 0.8 * a; L[1] = -0.5 - 0.5 * a; B[0] = 1.2 + 0.9 * a; B[1] = 0.9 + 0.5 * a; jaw = 0.2; rate = 30; }
    if (s === 'die') { const a = soft((this.st0 - this.st) / 0.5); pitch = mix(pitch, 0.12, a); look = -0.3 * a; jaw = 0.34 * a; twist = 0.15 * a; L[0] = -0.75 * a; B[0] = 1.1 * a; L[1] = -0.2 * a; B[1] = 0.4 * a; eye = 1 - 0.65 * a; rate = 26; }
    if (this.reel > 0 && s !== 'die') { pitch -= 0.3; look += 0.1; jaw = 0.3; }
    const G = this.gait; let hip = 0; this.legs.forEach((o, i) => { const b = e('b' + i, B[i], rate), th = e('l' + i, L[i], rate), n = th + b; o.rotation.x = th; o.shin.rotation.x = b; const lift = s === 'walk' ? Math.max(0, i ? Math.cos(w) : -Math.cos(w)) * 0.35 * go : 0; o.foot.rotation.x = s === 'die' ? 0.35 : -n + lift; hip = Math.max(hip, G[0] * Math.cos(th) + G[1] * Math.sin(th) + G[2] * Math.cos(n) + G[3] * Math.sin(n) + G[4]); });
    this.root.visible = true; this.root.position.set(this.x, s === 'hop' || s === 'rise' ? up : e('up', 0, 20), this.z); this.root.rotation.y = this.face; this.bod.position.y = hip - G[5]; this.bod.rotation.set(0, 0, 0);
    const PT = e('pitch', pitch, rate), TW = e('twist', twist, rate); this.trunk.rotation.set(PT, TW, 0); this.hips.rotation.set(PT * 0.35, TW * 0.4, 0); this.head.rotation.set(e('look', look, rate) + (calm ? 0 : Math.sin(t * 1.3) * 0.03), -TW + (s === 'walk' && !calm ? Math.sin(t * 0.9) * 0.12 : 0), 0); this.jaw.rotation.x = e('jaw', jaw, rate);
    this.trunk.updateMatrix(); const AI = e('aim', aim, rate), PU = e('pull', s === 'aim' ? pull : 0, s === 'aim' ? 24 : 70), QV = e('quiv', quiv, 26), sw = Math.sin(w) * 0.1 * go, slack = s === 'die' ? 1 : 0, SL = e('slack', slack, 12), drop = this.bod.position.y, inv = _m4.copy(this.trunk.matrix).invert();
    /* the bow leads and the hands follow it; places are in metres in front of the hips */
    this.bow.position.lerpVectors(BOW_REST, BOW_AIM, AI); this.bow.position.y -= drop * (AI + 0.35 * (1 - AI)); this.bow.position.z += sw * (1 - AI); this.bow.position.y += breath * 0.008; this.bow.position.lerp(HT.set(0.5, 0.75, 0.1), SL); this.bow.quaternion.slerpQuaternions(BQ_REST, BQ_AIM, AI);
    const back = BOWTIP[1] - 0.36 * PU; { const p = this.str.geometry.attributes.position; if (p.getZ(1) !== back) { p.setZ(1, back); p.needsUpdate = true; } } this.nock.visible = s === 'aim' && q > 0.18; this.nock.position.z = back + 0.33;
    reach(this.arms[0], HT.copy(this.bow.position).applyMatrix4(inv), POLE_L);
    STR.set(-0.012, 0, back).applyQuaternion(this.bow.quaternion).add(this.bow.position); HT.set(-0.34, 0.68 - drop * 0.35, 0.28 - sw).lerp(STR, AI * (1 - soft(this.loosed > 0 ? 0.25 : 0))); if (QV > 0.001) HT.lerp(_v.set(-0.16, 1.62 - drop, -0.12), QV); if (SL > 0) HT.lerp(_v.set(-0.55, 0.8, -0.05), SL); reach(this.arms[1], HT.applyMatrix4(inv), POLE_R);
    this.eyeB.color.setScalar(e('eye', eye, 12));
    for (const o of this.shots) { o.g.visible = o.on; if (o.on) { o.g.position.set(o.x, 1.1, o.z); o.g.rotation.y = Math.atan2(o.dx, o.dz); } }
    this.showLane(this.L, SIGNS.strips && s === 'aim', 0.5, this.long || 1, soft(q)); this.end(dt, cam);
  }
}

/* ---------- the Puffcap: a walking mushroom. It puffs a cloud of spores around itself, and leaves one last cloud when beaten ---------- */
export const PUFF = { r: 0.45, hp: 34, walk: 1.25, near: 1.5, reach: 1.75, wind: 0.75, hit: 8, last: 0.9, lastHit: 7 };
let puffKit = null;
function makePuff() { return { shape: sporeShapes(), map: picture(SPORESKIN) }; }   /* the Sporemaw, shaped in sporemaw.js */
export class Puffcap extends Mob {
  constructor(scene, calm) {
    super(scene, calm, PUFF, 1.75); const k = puffKit = puffKit || makePuff(), S = k.shape; this.push = 0.8; this.glow = 0.02;
    this.m = grim(new T.MeshStandardMaterial({ vertexColors: true, map: k.map, bumpMap: k.map, bumpScale: 3, roughness: 0.6, side: T.DoubleSide, emissive: 0x000000 }), 1.15, true);
    this.trunk = new T.Group(); this.bod.add(this.trunk); this.maw = this.part(S.body, this.trunk); this.eyeB = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); this.part(S.eyes, this.trunk, 0, 0, 0, this.eyeB);
    this.cap = this.part(S.cap, this.trunk, ...S.pivot('cap')); this.legs = ['L', 'R'].map(e => { const o = this.part(S['leg' + e], this.root, ...S.pivot('leg' + e)); o.home = o.position.clone(); return o; });
    this.ring = this.disc(0xc86ad0, 0xe0a0e8); this.wants = SKINS.puff; this.reskin();
  }
  /* the older body shut its mouth by changing shape; this one lifts its lower lip and teeth */
  fit(H, B) {
    strip(this); const joint = up => { const o = new T.Group(); up.add(o); return o; }; place(this.trunk, H, 'trunk'); this.cap = place(joint(this.trunk), H, 'cap', 'trunk'); this.jaw = place(joint(this.trunk), H, 'jaw', 'trunk'); this.legs = ['L', 'R'].map(e => place(joint(this.root), H, 'leg' + e));
    wear(this, B, { trunk: this.trunk, cap: this.cap, jaw: this.jaw, legL: this.legs[0], legR: this.legs[1] }, this.eyeB.color);
  }
  gone() { super.gone(); this.ring.visible = false; }
  step(dt, w) {
    if (!this.on) return; const { d, off } = this.tick(dt, w), s = this.state; let go = 0;
    if (s === 'die') {   // one last cloud where it fell
      if (!this.done && this.st0 - this.st >= PUFF.last) { this.done = true; w.cloud(this.x, this.z, PUFF.reach, 0xd58ae0); if (d < PUFF.reach) w.hurt(PUFF.lastHit, this.x, this.z, 3); }
      if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'wind') { if (this.st <= 0) { this.set('puff', 0.45); w.cloud(this.x, this.z, PUFF.reach, 0xd58ae0); if (d < PUFF.reach) w.hurt(PUFF.hit, this.x, this.z, 4); } }
    else if (s === 'puff') { if (this.st <= 0) { this.set('walk', 0); this.cd = 1.6 + Math.random(); } }
    else { this.face += clamp(off, -2 * dt, 2 * dt); if (d > this.r + 0.55 && this.reel <= 0 && !w.calmDown) go = PUFF.walk; if (!w.calmDown && this.cd <= 0 && d < PUFF.near) this.set('wind', PUFF.wind); }
    this.v += (go - this.v) * (1 - Math.exp(-8 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v);
  }
  fell() { this.done = false; }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), e = (n, to, r) => this.e(n, to, r, dt), t = this.age, calm = this.calm; this.walk += Math.max(0, this.v) * dt * 5.4; const w = this.walk, go = clamp(this.v, 0, 1), br = calm ? 0 : Math.sin(t * 2);
    /* the mouth hangs nearly shut as it waddles; it gapes wider and wider before the cloud, so the attack can be read from the face */
    let y = 0, sy = 1 + br * 0.012, cap = 1, roll = Math.sin(w) * 0.13 * go, pitch = 0.03, open = 0.24 + 0.05 * br, nod = Math.cos(w * 2) * 0.03 * go, sway = -Math.sin(w - 0.6) * 0.08 * go, eye = 0.9, rate = 14;
    if (s === 'rise') { const a = soft(q * 1.15); y = -1.5 * (1 - a); open = 0.7 * (1 - a); rate = 60; }
    if (s === 'wind') { const a = soft(q); open = 0.24 + 0.86 * soft(q / 0.7); sy = 1 - 0.07 * a; cap = 1 + 0.12 * a; pitch = -0.2 * a; nod = -0.16 * a; eye = 1 + 1.2 * a; roll = calm ? 0 : Math.sin(t * 46) * 0.02 * a; rate = 20; }
    if (s === 'puff') { const a = 1 - soft(q); open = 0.24 + 0.86 * a; sy = 1 + 0.09 * a; cap = 1 - 0.07 * a; pitch = 0.24 * a; nod = 0.12 * a; rate = 40; }
    if (s === 'die') { const a = soft((this.st0 - this.st) / 0.6); open = 1.1 * a; pitch = -0.1 * a; roll = 0.16 * a; nod = 0.2 * a; eye = 1 - 0.7 * a; rate = 26; }
    if (this.reel > 0 && s === 'walk') { pitch = -0.16; open = 0.7; nod = 0.12; }
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; const Y = e('y', y, rate); this.bod.position.y = Y + Math.abs(Math.cos(w)) * 0.025 * go; const sq = e('sy', sy, rate); this.bod.scale.set(2 - sq, sq, 2 - sq);
    this.trunk.rotation.set(e('pitch', pitch, rate), Math.sin(w) * 0.09 * go, e('roll', roll, rate)); const shut = clamp(1 - e('open', open, s === 'wind' ? 18 : 12), -0.12, 1); if (this.jaw) this.jaw.position.y = this.jaw.home.y + (shut > 0 ? 0.24 : 0.6) * shut, this.jaw.rotation.x = 0.4 * (1 - Math.max(0, shut)); else this.maw.morphTargetInfluences[0] = shut;
    const k = e('cap', cap, rate); this.cap.scale.set(k, 2 - k, k); this.cap.rotation.set(e('nod', nod, 9), 0, e('sway', sway, 7)); this.eyeB.color.setScalar(e('eye', eye, 12));
    this.legs.forEach((o, i) => { const f = i ? -1 : 1, ph = Math.sin(w) * f; o.rotation.x = -Math.cos(w) * f * 0.42 * go; o.position.y = o.home.y + Y + Math.max(0, ph) * 0.07 * go; });
    const last = s === 'die' && !this.done; this.showDisc(this.ring, s === 'wind' || last, this.x, this.z, PUFF.reach, last ? (this.st0 - this.st) / PUFF.last : q);
    this.end(dt, cam);
  }
}

/* ---------- the Fuse Tick: small and quick. Close to you it stops, lights its fuse and bursts. Beat it first, or step away ---------- */
export const TICK = { r: 0.3, hp: 14, run: 4.2, near: 1.2, reach: 1.6, fuse: 0.8, hit: 15 };
let tickKit = null;
function makeTick() { return { shape: tickShapes(), map: picture(TICKSKIN), fuse: FUSE.map(([px, py, x]) => new T.Vector3((x - FUSE[0][2]) * TU, (476 - py) * TU, (775 - px) * TU)) }; }   /* the Blast Tick, shaped in blasttick.js */
/* light inside the sac: only the orange cracks of the painted skin shine, and the whole sac flushes as it is about to go */
const crackM = (map, dark = 1) => new T.ShaderMaterial({ uniforms: { map: { value: map }, k: { value: 0 }, d: { value: dark } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 vU; varying vec3 vN; void main(){ vU = uv; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform sampler2D map; uniform float k, d; varying vec2 vU; varying vec3 vN; void main(){ vec3 c = texture2D(map, vU).rgb; float o = smoothstep(0.03, 0.12, c.g - c.b * 1.25) * smoothstep(0.12, 0.3, c.r); o = max(o, d * (1.0 - smoothstep(0.02, 0.09, c.r)) * smoothstep(0.2, 0.9, k)); float f = max(0.0, vN.z); gl_FragColor = vec4(vec3(1.0, 0.3, 0.04) * o * (0.35 + mix(1.7, 2.6, d) * k) + vec3(1.0, 0.16, 0.02) * k * k * (0.1 * d + mix(0.1, 0.45, d) * f * f), 1.0); }' });
export class FuseTick extends Mob {
  constructor(scene, calm) {
    super(scene, calm, TICK, 1.12); const k = tickKit = tickKit || makeTick(), S = k.shape, at = n => S.pivot(n); this.push = 1.3; this.path = k.fuse;
    this.m = grim(new T.MeshStandardMaterial({ vertexColors: true, map: k.map, bumpMap: k.map, bumpScale: 3, roughness: 0.42, side: T.DoubleSide, emissive: 0x000000 }), 1.35, true);
    this.part(S.body, this.bod, ...at('body')); this.sac = this.part(S.sac, this.bod, ...at('sac')); this.crack = crackM(k.map); this.part(S.sac, this.sac, 0, 0, 0, this.crack); this.head = this.part(S.head, this.bod, ...at('head')); this.eyeB = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); this.part(S.eyes, this.head, 0, 0, 0, this.eyeB);
    const inHead = n => { const p = at(n), h = at('head'); return this.part(S[n], this.head, p[0] - h[0], p[1] - h[1], p[2] - h[2]); }; this.jaws = [inHead('mandL'), inHead('mandR')];
    this.legs = [0, 1, 2].flatMap(i => ['L', 'R'].map((e, j) => { const o = this.part(S['leg' + i + e], this.bod, ...at('leg' + i + e)); o.rotation.order = 'YXZ'; o.sd = j ? -1 : 1; o.ph = (i + j) % 2 ? PI : 0; o.home = o.position.clone(); return o; }));
    /* each tick burns its own length of fuse: same points, its own count of how much is drawn */
    const g = new T.BufferGeometry(); for (const n of ['position', 'normal', 'color', 'uv']) g.setAttribute(n, S.fuse.attributes[n]); g.setIndex(S.fuse.index); this.full = S.fuse.index.count; this.rope = this.part(g, this.bod, ...at('fuse')); this.rope.userData.slack = true; this.lit = new T.MeshBasicMaterial({ color: 0xffc04a, toneMapped: false }); this.tip = this.part(this.kit.eye, this.rope, 0, 0, 0, this.lit);
    this.ring = this.disc(0xff7a3a, 0xffb060); this.wants = SKINS.tick; this.reskin();
  }
  fit(H, B) {   /* the ember stays; the fuse is part of the skin now, and is cut off where it has burnt to */
    strip(this, o => o === this.tip); const joint = (n, up = this.bod, on) => { const o = new T.Group(); up.add(o); return place(o, H, n, on); }, real = { body: this.bod }; this.sac = real.sac = joint('sac'); this.head = real.head = joint('head'); this.jaws = ['L', 'R'].map(e => (real['mand' + e] = joint('mand' + e, this.head, 'head')));
    this.legs = this.legs.map((old, i) => { const n = 'leg' + (i >> 1) + 'LR'[i & 1], o = real[n] = joint(n); o.rotation.order = 'YXZ'; o.sd = old.sd; o.ph = old.ph; return o; }); this.rope = real.rope = joint('rope'); this.rope.add(this.tip); this.ropeY = H.piv.rope[1]; this.sacY = H.piv.sac[1]; this.path = H.fuse.map(p => new T.Vector3(...p).sub(_v.fromArray(H.piv.rope)));
    wear(this, B, real, this.eyeB.color); patch(this, B, 'sac', this.sac, this.crack); this.crack.uniforms.d.value = 0.1;
  }
  gone() { super.gone(); this.ring.visible = false; }
  step(dt, w) {
    if (!this.on) return; const { d, off } = this.tick(dt, w), s = this.state; let go = 0;
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'fuse') { if (this.st <= 0) { w.slam(this.x, this.z); w.cloud(this.x, this.z, TICK.reach, 0xff9a4a); if (d < TICK.reach) w.hurt(TICK.hit, this.x, this.z, 8); this.burst = true; this.hp = 0; this.set('die', dieTime(this)); } }
    else { this.face += clamp(off, -5 * dt, 5 * dt); if (this.reel <= 0 && !w.calmDown && d > 0.7) go = TICK.run; if (!w.calmDown && this.cd <= 0.9 && d < TICK.near && w.inView(this)) this.set('fuse', TICK.fuse); }
    this.v += (go - this.v) * (1 - Math.exp(-9 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v);
  }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.burst = false; }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, calm = this.calm, e = (n, to, r) => this.e(n, to, r, dt); this.walk += Math.max(0, this.v) * dt * 7; const w = this.walk, go = clamp(this.v / 1.5, 0, 1), fz = s === 'fuse', die = s === 'die';
    let swell = 1 + (calm ? 0 : Math.sin(t * 3.2) * 0.012), y = 0, pitch = 0, legs = 0, jaw = 0.1 + (calm ? 0 : 0.1 * Math.sin(t * 5)), burn = 0, k = 0.1 + (calm ? 0 : 0.06 * Math.sin(t * 2.6)), size = 1, rate = 14;
    if (s === 'rise') { size = 0.05 + 0.95 * soft(q * 1.15); y = -0.35 * (1 - soft(q * 1.3)); rate = 60; }
    if (fz) { burn = q; swell = 1 + 0.34 * q * q + (calm ? 0 : Math.sin(t * 46) * 0.025 * q); k = 0.15 + 0.85 * q * (calm ? 1 : 0.72 + 0.28 * Math.sin(t * (18 + 30 * q))); y = -0.05 * soft(q * 3); pitch = -0.16 * soft(q * 2); legs = 0.16 * q; jaw = 0.5; rate = 24; }   /* braces on spread legs while the rope burns down to the sac */
    if (die) { const a = soft((this.st0 - this.st) / 0.5); size = this.burst ? 0.001 : 1; swell = 1 - 0.2 * a; k = 0.1 * (1 - a); legs = -0.62 * a; jaw = -0.1; y = 0; rate = 18; }   /* legs curl in, like any dead spider */
    if (this.reel > 0 && s === 'walk') { pitch = -0.25; legs = 0.2; }
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; this.bod.scale.setScalar(size); this.bod.position.y = e('y', y, rate) + Math.abs(Math.sin(w)) * 0.022 * go; this.bod.rotation.set(e('pitch', pitch, rate), 0, Math.sin(w) * 0.035 * go);
    const SW = e('swell', swell, 40), sg = (SW - 1); this.sac.scale.set(SW, SW, SW); this.rope.position.y = this.ropeY === undefined ? (this.ropeY = this.rope.position.y) : this.ropeY + sg * 0.32; this.sac.position.y = (this.sacY ?? this.ropeY - 0.244) + sg * 0.1; this.crack.uniforms.k.value = Math.max(0, k);
    this.head.rotation.x = e('nod', fz ? 0.2 : 0.05 * Math.sin(t * 4) * (calm ? 0 : 1), 12); this.jaws.forEach((o, i) => { o.rotation.z = (i ? -1 : 1) * e('jaw', jaw, 16); });
    const LG = e('legs', legs, rate); this.legs.forEach(o => { const a = w + o.ph; o.rotation.set(0, Math.sin(a) * 0.34 * go * -o.sd, o.sd * (LG + Math.max(0, Math.cos(a)) * 0.26 * go) - this.bod.rotation.z); });
    /* the rope burns down: fewer rows are drawn, and the ember sits on the end that is left */
    const left = 1 - 0.93 * burn, rows = Math.max(1, Math.round(96 * left)); if (!this.skinned) this.rope.geometry.setDrawRange(0, Math.round(this.full * rows / 96)); const P = this.path, f = left * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)); this.tip.position.lerpVectors(P[i], P[i + 1], f - i); if (this.burntTo) this.burntTo.value = left > 0.99 ? 9 : this.tip.position.y + this.ropeY; this.tip.visible = !die; this.tip.scale.setScalar(fz ? 0.055 + (calm ? 0 : 0.018 * Math.sin(t * 50)) : 0.026); this.lit.color.setRGB(1, fz ? 0.8 : 0.32, fz ? 0.35 : 0.06).multiplyScalar(fz ? 1.6 : 0.8);
    if (fz && !calm && this.w && this.w.trail && (this.sp = (this.sp || 0) + dt) > 0.03) { this.sp = 0; const v = this.tip.getWorldPosition(_v); this.w.trail(v.x, v.y, v.z, 0xffb050); }
    this.eyeB.color.setScalar(die ? 0.25 : fz ? 1.8 : 1); this.glow = fz ? 0.02 + 0.1 * q : 0.02;
    this.showDisc(this.ring, fz, this.x, this.z, TICK.reach, q);
    this.end(dt, cam);
  }
}


/* ---------- three more from the deeper floors ---------- */
/* ---------- the Ashwing (code name Sootwing), shaped in ashwing.js: the same warned dive along a line, but it takes more beating and hits harder ---------- */
export const SOOT = { r: 0.42, hp: 46, hit: 14 };
let ashKit = null; const makeAsh = () => ({ shape: ashShapes(), map: picture(ASHSKIN) });
export class Sootwing extends Moth {
  constructor(scene, calm) {
    const k = ashKit = ashKit || makeAsh(), S = k.shape; super(scene, calm, k, 1.15); this.spec = SOOT; this.r = SOOT.r; this.barY = 2.3; this.glow = 0.05;
    this.eyeB = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); this.part(S.eyes, this.head, 0, 0, 0, this.eyeB); this.crack = crackM(k.map, 0); this.part(S.tail, this.tail, 0, 0, 0, this.crack); this.part(S.body, this.torso, 0, 0, 0, this.crack); this.ash = 0; this.wants = SKINS.soot; this.reskin();
  }
  fit(H, B) { super.fit(H, B); for (const n of ['tail', 'torso']) patch(this, B, n, this[n], this.crack); }
  step(dt, w) { if (!this.w2 || this.w0 !== w) { this.w0 = w; this.w2 = Object.create(w); this.w2.hurt = (d, x, z, p) => w.hurt(SOOT.hit, x, z, p); } this.w2.calmDown = w.calmDown; super.step(dt, this.w2); }
  /* the cracks in its tail smoulder, blaze before the dive and die with it; it sheds embers as it flies */
  pose(dt, cam) {
    if (!this.on) return; super.pose(dt, cam); this.root.scale.multiplyScalar(1.12); const s = this.state, t = this.age, dead = s === 'die', heat = dead ? 0 : s === 'ready' ? 0.5 + 0.5 * this.q() : s === 'dive' ? 1 : 0.34 + 0.1 * Math.sin(t * 2.6);
    this.crack.uniforms.k.value = this.e('heat', heat, dead ? 3 : 12, dt); const lift = this.e('lift', s === 'dive' ? 0.75 : dead ? -0.25 : 0.42, 9, dt) - (this.skinned ? 0.42 : 0); this.wings.forEach((o, i) => { o.rotation.z += (i ? -1 : 1) * lift; o.rotation.y = (i ? -1 : 1) * -0.12; });
    this.tail.rotation.x += s === 'dive' ? 0.5 : 0; if (dead) { const a = soft((this.st0 - this.st) / 0.5); this.bod.position.y = mix(1.2, 0.36, a * a); this.bod.rotation.set(1.42 * a, 0, 0.3 * a); this.legs.rotation.x = 0.9 * a; }   /* it falls on its face, wings spread */ const E = dead ? Math.max(0.05, 1 - (this.st0 - this.st) * 1.6) : 0.9 + 0.12 * Math.sin(t * 13); this.eyeB.color.setScalar(E);
    if (!dead && s !== 'rise' && !this.calm && this.w && this.w.trail && (this.ash += dt * (s === 'dive' ? 34 : 7)) > 1) { this.ash = 0; const a = Math.random() * 6.3, f = this.face; this.w.trail(this.x - Math.sin(f) * 0.35 + Math.sin(a) * 0.18, this.bod.position.y * 1.12 - 0.35 + Math.random() * 0.3, this.z - Math.cos(f) * 0.35 + Math.cos(a) * 0.18, Math.random() < 0.6 ? 0xff6a1a : 0xffb040); }
  }
}
/* Mudling Chanter: a small golden Mudling. Every few seconds it sings a shield onto another monster, which stops your next hit on it */
export const CHANT = { r: 0.5, hp: 34, hit: 6, every: 4.5 };
let dirKit = null;
export const dirgeKit = () => { if (dirKit) return dirKit; const t = picture(DIRGESKIN), P = [[0.0015, 0], [0.012, 0.012], [0.015, 0.026], [0.009, 0.05], [0.003, 0.072], [0, 0.082]].map(q => new T.Vector2(...q)); return (dirKit = { shape: dirgeShapes(), map: t, ring: new T.CircleGeometry(1, 40), fire: new T.LatheGeometry(P, 8) }); };
export class Chanter extends Mudling {
  constructor(scene, calm) {
    const k = dirgeKit(); super(scene, calm, { kit: k, hip: DPIV.body[1], eye: DEYE, ball: 0.95, tone: 1.2 }); this.spec = CHANT; this.r = CHANT.r; this.barY = 1.98; this.toll = 0; this.song = 0;
    this.bells = ['bellA', 'bellB', 'bellC'].map(n => this.joint(this.trunk, this.trunk.base, n));
    this.fireM = new T.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }); this.fires = WICKS.map(p => { const o = new T.Mesh(k.fire, this.fireM); o.position.set(...p); o.visible = false; this.head.add(o); return o; }); this.wants = SKINS.chant; this.reskin();
  }
  more(H) { this.own = { bellA: this.bells[0], bellB: this.bells[1], bellC: this.bells[2] }; for (const k in this.own) place(this.own[k], H, k, 'trunk'); this.fires = this.fires.slice(0, H.wicks.length); H.wicks.forEach((p, i) => { this.head.add(this.fires[i]); this.fires[i].position.set(p[0] - H.piv.head[0], p[1] - H.piv.head[1], p[2] - H.piv.head[2]); }); }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.sing = 2.5 + wait; }
  step(dt, w) {
    if (!this.on) return; if (!this.w2 || this.w0 !== w) { this.w0 = w; this.w2 = Object.create(w); this.w2.hurt = (d, x, z, p) => w.hurt(CHANT.hit, x, z, p); } this.w2.calmDown = w.calmDown;
    if (this.alive && this.state !== 'rise' && !w.calmDown && (this.sing -= dt) <= 0) { this.sing = CHANT.every; if (w.shield(this)) { this.flash = 0.6; w.cloud(this.x, this.z, 0.7, 0xffe9a0); } }
    super.step(dt, this.w2);
  }
  /* it throws its head back, the candles in its skull catch fire and the bells at its throat ring: the warning before a friend is shielded */
  pose(dt, cam) {
    if (!this.on) return; super.pose(dt, cam); this.root.scale.multiplyScalar(0.93); const up = this.alive && this.state === 'walk' && this.w && !this.w.calmDown && (this.sing < 1.15 || this.sing > CHANT.every - 0.35), K = this.song += ((up ? 1 : 0) - this.song) * (1 - Math.exp(-(up ? 7 : 3) * dt)), t = this.age, sh = this.calm ? 0 : Math.sin(t * 31) * 0.015 * K, die = this.state === 'die';
    if (up && !this.rang && this.sing < 1.15) { this.rang = true; if (this.w.toll) this.w.toll(this); } if (!up) this.rang = false;
    this.trunk.rotation.x -= 0.2 * K; this.head.rotation.x += -0.42 * K + sh; this.jaw.rotation.x += mix(-0.34, 0.04, Math.max(K, die ? 0.4 : 0)) + sh * 2; this.arms.forEach((o, i) => { o.rotation.z += (i ? -1 : 1) * 0.42 * K; o.low.rotation.x -= 0.5 * K; });
    const sw = Math.sin(t * 9) * 0.5 * K + Math.sin(this.walk) * 0.12 * clamp(this.v, 0, 1); this.bells.forEach((b, i) => { b.rotation.x = Math.max(-0.12, -this.trunk.rotation.x) + 0.06 + Math.abs(sw) * 0.25; b.rotation.z = Math.sin(t * 9 - i * 0.9) * 0.45 * K + sw * 0.2; });
    this.fires.forEach((o, i) => { const f = K * (0.8 + 0.25 * Math.sin(t * 17 + i * 2.1) + 0.15 * Math.sin(t * 29 + i)); o.visible = K > 0.06; o.scale.set(0.75 + 0.25 * f, Math.max(0.01, f), 0.75 + 0.25 * f); }); this.glow = 0.02 + 0.07 * K;
  }
}
/* Ashdigger: walks at you for a moment, then digs under the floor. A circle shows where it will burst out: step off it, then hit it while it is dazed */
export const DIG = { r: 0.55, hp: 46, walk: 2.25, above: 2.6, under: 1.7, lock: 0.75, reach: 1.5, hit: 16, daze: 1.9 };
const ashA = C(0x9a6a3c), ashB = C(0x5a3a20), ashC = C(0xe8dcc0);
let burrowKit = null;
export class Ashdigger extends Mob {
  constructor(scene, calm) {
    super(scene, calm, DIG, 1.55); const k = burrowKit = burrowKit || { shape: burrowShapes(), map: picture(BURROWSKIN), clod: new T.DodecahedronGeometry(1, 0), mound: new T.SphereGeometry(1, 22, 12, 0, PI * 2, 0, PI / 2) }, S = k.shape; this.push = 0.7; this.glow = 0.03;
    { const p = k.mound.attributes.position; if (!k.done) { for (let i = 0; i < p.count; i++) { const n = 1 + 0.16 * Math.sin(p.getX(i) * 9 + p.getZ(i) * 7) * Math.sin(p.getZ(i) * 11 - p.getY(i) * 8); p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n); } k.mound.computeVertexNormals(); k.done = 1; } }
    this.m = grim(new T.MeshStandardMaterial({ vertexColors: true, map: k.map, bumpMap: k.map, bumpScale: 3, roughness: 0.58, side: T.DoubleSide, emissive: 0x000000 }), 1.25, true);
    const joint = (up, base, n) => { const g = new T.Group(), q = S.pivot(n); g.position.set(q[0] - base[0], q[1] - base[1], q[2] - base[2]); this.part(S[n], g); up.add(g); return g; }, B = S.pivot('body'), H = S.pivot('head');
    this.trunk = new T.Group(); this.trunk.position.set(...B); this.trunkY = B[1]; this.bod.add(this.trunk); this.part(S.body, this.trunk);
    this.head = joint(this.trunk, B, 'head'); this.jaw = joint(this.head, H, 'jaw'); this.star = [joint(this.head, H, 'starA'), joint(this.head, H, 'starB')]; this.tail = joint(this.trunk, B, 'tail');
    this.eyeB = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); this.part(S.eyes, this.head, 0, 0, 0, this.eyeB);
    this.arms = ['L', 'R'].map(e => { const g = joint(this.trunk, B, 'arm' + e); g.fore = joint(g, S.pivot('arm' + e), 'fore' + e); return g; }); this.legs = ['L', 'R'].map(e => { const g = joint(this.trunk, B, 'leg' + e); g.shin = joint(g, S.pivot('leg' + e), 'shin' + e); return g; });
    /* loose earth: a mound that follows it under the ground, and clods thrown up as it goes in and out */
    const earth = new T.MeshStandardMaterial({ color: 0x2c2016, roughness: 1 }); this.mound = new T.Mesh(k.mound, earth); this.mound.receiveShadow = true; this.mound.visible = false; scene.add(this.mound);
    this.clods = Array.from({ length: 16 }, () => { const o = new T.Mesh(k.clod, earth); o.visible = false; o.t = 0; scene.add(o); return o; });
    this.ring = this.disc(0xe0843a, 0xffc890); this.wants = SKINS.dig; this.reskin();
  }
  fit(H, B) {
    strip(this); place(this.trunk, H, 'trunk'); this.trunkY = H.piv.trunk[1]; place(this.head, H, 'head', 'trunk'); place(this.jaw, H, 'jaw', 'head'); this.star.forEach((o, i) => place(o, H, 'star' + 'AB'[i], 'head')); place(this.tail, H, 'tail', 'trunk'); const real = {};
    ['L', 'R'].forEach((e, i) => { const a = this.arms[i], l = this.legs[i]; place(a, H, 'arm' + e, 'trunk'); place(a.fore, H, 'fore' + e, 'arm' + e); place(l, H, 'leg' + e, 'trunk'); place(l.shin, H, 'shin' + e, 'leg' + e); Object.assign(real, { ['arm' + e]: a, ['fore' + e]: a.fore, ['leg' + e]: l, ['shin' + e]: l.shin }); });
    wear(this, B, { trunk: this.trunk, head: this.head, jaw: this.jaw, starA: this.star[0], starB: this.star[1], tail: this.tail, ...real }, this.eyeB.color);
  }
  gone() { super.gone(); this.ring.visible = this.mound.visible = false; for (const o of this.clods) o.visible = false; }
  throwUp(n, k) { let left = this.calm ? n >> 1 : n; for (const o of this.clods) { if (o.t > 0 || left-- <= 0) continue; const a = Math.random() * 6.283, s = (0.8 + Math.random() * 1.6) * k; o.t = 1.1; o.vx = Math.cos(a) * s; o.vz = Math.sin(a) * s; o.vy = (2.6 + Math.random() * 3) * k; o.position.set(this.x + Math.cos(a) * 0.4, 0.1, this.z + Math.sin(a) * 0.4); o.scale.set(0.04 + Math.random() * 0.09, 0.03 + Math.random() * 0.06, 0.04 + Math.random() * 0.08); o.visible = true; } }
  fell() { this.ring.visible = this.mound.visible = false; }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.dug = false; this.up = DIG.above; }
  step(dt, w) {
    if (!this.on) return; const { P, d, off } = this.tick(dt, w), s = this.state; let go = 0;
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') {   // also its time under the floor, when nothing can touch it
      if (this.dug) { if (this.st > DIG.lock) { const k = 1 - Math.exp(-5 * dt); this.x += (P.x - this.x) * k; this.z += (P.z - this.z) * k; w.keepIn(this); }
        if (this.st <= 0) { this.dug = false; w.slam(this.x, this.z); this.throwUp(16, 1); w.cloud(this.x, this.z, DIG.reach, 0xe0843a); if (d < DIG.reach) w.hurt(DIG.hit, this.x, this.z, 8); this.face = Math.atan2(P.x - this.x, P.z - this.z); this.set('daze', DIG.daze); } }
      else if (this.st <= 0) { this.set('walk', 0); this.up = DIG.above; } }
    else if (s === 'daze') { if (this.st <= 0) { this.set('walk', 0); this.up = DIG.above; } }
    else { this.face += clamp(off, -3 * dt, 3 * dt); if (d > this.r + 0.6 && this.reel <= 0 && !w.calmDown) go = DIG.walk; if (!w.calmDown && (this.up -= dt) <= 0 && w.inView(this)) { this.dug = true; this.throwUp(7, 0.6); this.set('rise', DIG.under); this.kx = this.kz = 0; } }
    if (!this.dug) { this.v += (go - this.v) * (1 - Math.exp(-8 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v); } else this.v = 0;
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, live = this.calm ? 0 : 1, under = s === 'rise' && this.dug, die = s === 'die', daze = s === 'daze', hurt = this.reel > 0 && !die, e = (n, to, r) => this.e(n, to, r, dt); this.walk += Math.max(0, this.v) * dt * 4.6;
    const mv = clamp(this.v / DIG.walk, 0, 1), w = this.walk, into = under ? soft(q / 0.2) : 0, out = daze ? clamp(q / 0.16, 0, 1) : 1, leap = daze ? Math.sin(out * PI) : 0, u = die ? this.st0 - this.st : 0, dead = die ? soft(u / 0.5) : 0, up = s === 'rise' && !this.dug ? soft(q * 1.15) : 1;
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; this.bod.visible = !(under && q > 0.24); this.bod.scale.setScalar(1);
    /* it dives in head first and bursts out rearing up; dazed it sways, killed it rolls onto its side */
    this.bod.position.y = -1.3 * (1 - up) - 1.35 * into - (daze ? 1.1 * (1 - soft(out * 1.5)) : 0) + 0.3 * leap + 0.12 * Math.max(0, dead) * 0 + (die ? 0.1 * dead : 0); this.bod.rotation.set(0.95 * into - 0.75 * leap - 0.5 * (1 - up), 0, (daze ? Math.sin(t * 5) * 0.07 * (1 - q) * live : 0) + dead * 1.32 * (this.id2 || (this.id2 = Math.random() < 0.5 ? -1 : 1)));
    if (die) this.bod.position.y = 0.34 * dead;
    this.trunk.position.y = this.trunkY + e('bob', die ? 0 : Math.abs(Math.sin(w)) * 0.05 * mv + Math.sin(t * 2.2) * 0.012 * live, 14); this.trunk.rotation.set(e('nod', hurt ? -0.1 : 0.03 * Math.sin(w * 2) * mv, 12), Math.sin(w) * 0.08 * mv, Math.sin(w) * 0.05 * mv);
    this.head.rotation.set(e('hx', die ? 0.35 : hurt ? -0.35 : daze ? 0.22 + 0.12 * Math.sin(t * 6) * live : -0.1 + 0.08 * Math.sin(t * 1.7) * live, 10), e('hy', die ? 0 : daze ? 0.35 * Math.sin(t * 5) * (1 - q) * live : 0.12 * Math.sin(t * 1.1) * live, 10), 0);   /* it sniffs from side to side: it is all but blind */
    this.jaw.rotation.x = e('jaw', die ? 0.12 : hurt ? 0.2 : leap > 0.1 ? 0.25 : -0.12 + 0.12 * Math.sin(t * 2.6) * live, 14);
    this.star.forEach((g, i) => { const k = live * (Math.sin(t * 13 + i * 2.4) * 0.55 + Math.sin(t * 21 + i * 1.3) * 0.45) * (die ? Math.max(0, 1 - u * 1.2) : 1), wide = e('star', die ? 0.72 : hurt ? 0.7 : 1, 12); g.scale.set(wide * (1 + 0.1 * k), wide * (1 - 0.08 * k), 1 + 0.22 * k); g.rotation.z = 0.09 * k; });
    this.arms.forEach((g, i) => { const sd = i ? -1 : 1, p = w + (i ? PI : 0), dig = under ? Math.sin(t * 26 + i * PI) * 0.7 : 0; g.rotation.set(e('ax' + i, die ? -0.35 : leap > 0.05 ? -1.0 : Math.sin(p) * 0.34 * mv, 14) + dig, 0, sd * e('az' + i, die ? 0.18 : leap > 0.05 ? 0.35 : 0, 12)); g.fore.rotation.x = e('fx' + i, die ? -0.4 : leap > 0.05 ? -0.35 : -Math.max(0, Math.cos(p)) * 0.5 * mv, 14); });
    this.legs.forEach((g, i) => { const p = w + (i ? 0 : PI); g.rotation.x = e('lx' + i, die ? 0.35 : leap > 0.05 ? 0.5 : Math.sin(p) * 0.32 * mv, 14); g.shin.rotation.x = e('sx' + i, die ? 0.3 : Math.max(0, Math.cos(p)) * 0.4 * mv, 14); });
    this.tail.rotation.set(0.05 * Math.sin(t * 2) * live, (die ? 0 : Math.sin(t * 2.7 + w) * (0.14 + 0.12 * mv) * live), 0);
    this.eyeB.color.setScalar(die ? Math.max(0.02, 1 - u * 1.4) : 0.95 + 0.12 * Math.sin(t * 4) * live);
    const m = under ? clamp(q / 0.2, 0, 1) : daze ? 1 - clamp(q / 0.5, 0, 1) : 0; this.mound.visible = m > 0.02; if (m > 0.02) { const lock = under && this.st <= DIG.lock, sh = lock ? 1 + 0.12 * Math.sin(t * 40) * live : 1; this.mound.position.set(this.x, -0.02, this.z); this.mound.scale.set(0.72 * m * sh, (lock ? 0.42 : 0.3) * m * sh, 0.72 * m * sh); this.mound.rotation.y = t * 0.6; }
    if (under && live && this.st > DIG.lock && Math.random() < dt * 9) this.throwUp(1, 0.42);
    for (const o of this.clods) if (o.t > 0) { o.t -= dt; o.vy -= 11 * dt; o.position.x += o.vx * dt; o.position.y = Math.max(0.02, o.position.y + o.vy * dt); o.position.z += o.vz * dt; if (o.position.y <= 0.021) o.vx = o.vz = 0; else { o.rotation.x += dt * 9; o.rotation.z += dt * 7; } if (o.t <= 0) o.visible = false; }
    this.showDisc(this.ring, under, this.x, this.z, DIG.reach, q); if (under) { this.ring.q[0].material.opacity = 0.22 + (this.calm ? 0 : 0.1 * Math.sin(t * 12)); }
    this.end(dt, cam); if (under) this.bar.visible = false;
  }
}

/* Twinwick: a glowing knot that walks at you while two sparks circle it, with a crackling line from each spark toward the knot. Keep off the lines (a dash is safe) and beat the knot */
export const TWIN = { r: 0.38, hp: 34, walk: 1.2, turn: 0.75, in: 0.75, out: 2, wide: 0.28, hit: 12 };
let twinKit = null; const makeTwin = () => ({ shape: twinShapes(), map: picture(TWINSKIN), fire: new T.LatheGeometry([[0.002, 0], [0.018, 0.02], [0.024, 0.045], [0.017, 0.085], [0.007, 0.125], [0, 0.15]].map(q => new T.Vector2(...q)), 10) });
export class Twinwick extends Mob {   /* shaped in twinwick.js; it floats, so its life is in its jaws, its grip and its flames */
  constructor(scene, calm) {
    super(scene, calm, TWIN, 1.95); const k = twinKit = twinKit || makeTwin(), S = k.shape; this.push = 0.9; this.glow = 0.03;
    this.m = grim(new T.MeshStandardMaterial({ vertexColors: true, map: k.map, bumpMap: k.map, bumpScale: 3, roughness: 0.52, side: T.DoubleSide, emissive: 0x000000 }), 1.1, true);
    const joint = (up, base, n) => { const g = new T.Group(), q = S.pivot(n); g.position.set(q[0] - base[0], q[1] - base[1], q[2] - base[2]); this.part(S[n], g); up.add(g); g.base = q; return g; };
    this.float = new T.Group(); this.bod.add(this.float); const O = [0, 0, 0]; joint(this.float, O, 'body'); this.jaws = ['L', 'R'].map(e => joint(this.float, O, 'jaw' + e)); this.hands = ['L', 'R'].map(e => joint(this.float, O, 'hand' + e)); this.drips = joint(this.float, O, 'drips');
    this.eyeB = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); this.part(S.eyes, this.float, 0, 0, 0, this.eyeB);
    this.fire = new T.MeshBasicMaterial({ color: 0xb9c8ff, toneMapped: false }); this.halo = new T.MeshBasicMaterial({ color: 0x3a5cff, transparent: true, opacity: 0.35, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
    this.wicks = TWICKS.map(p => { const g = new T.Group(); g.position.set(...p); g.add(new T.Mesh(k.fire, this.fire)); const h = new T.Mesh(k.fire, this.halo); h.scale.set(2.3, 1.35, 2.3); h.position.y = -0.02; g.add(h); this.float.add(g); return g; });
    const lm = new T.MeshBasicMaterial({ color: 0x9fb4ff, map: warnTex(), transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false, side: T.DoubleSide });
    this.spin = new T.Group(); scene.add(this.spin); this.spin.visible = false; for (const sd of [1, -1]) { const s = new T.Group(); s.add(new T.Mesh(k.fire, this.fire)); { const h = new T.Mesh(k.fire, this.halo); h.scale.set(2.3, 1.35, 2.3); h.position.y = -0.02; s.add(h); } s.scale.setScalar(2.6); s.position.set(0, 0.72, sd * TWIN.out); this.spin.add(s); (this.balls = this.balls || []).push(s); const l = new T.Mesh(this.kit.flat, lm); l.rotation.x = -PI / 2; l.scale.set(TWIN.wide * 2, TWIN.out - TWIN.in, 1); l.position.set(0, 0.06, sd * (TWIN.out + TWIN.in) / 2); this.spin.add(l); const b = new T.Mesh(this.kit.flat, lm); b.scale.set(0.07, TWIN.out - TWIN.in, 1); b.rotation.x = -PI / 2; b.position.set(0, 0.95, sd * (TWIN.out + TWIN.in) / 2); b.rotation.x = 0; b.rotation.y = PI / 2; b.scale.set(TWIN.out - TWIN.in, 0.05, 1); this.spin.add(b); }
    this.wants = SKINS.twin; this.reskin();
  }
  fit(H, B) {   /* its flames go on burning, on the new wicks */
    const own = new Set(this.wicks.flatMap(g => g.children)); strip(this, o => own.has(o)); H.wicks.forEach((p, i) => this.wicks[i].position.fromArray(p)); ['L', 'R'].forEach((e, i) => { place(this.jaws[i], H, 'jaw' + e); place(this.hands[i], H, 'hand' + e); }); place(this.drips, H, 'drips');
    wear(this, B, { body: this.float, jawL: this.jaws[0], jawR: this.jaws[1], handL: this.hands[0], handR: this.hands[1], drips: this.drips }, this.eyeB.color);
  }
  gone() { super.gone(); this.spin.visible = false; }
  fell() { this.spin.visible = false; }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.ang = Math.random() * 6; this.dir = Math.random() < 0.5 ? 1 : -1; }
  step(dt, w) {
    if (!this.on) return; const { P, d, off } = this.tick(dt, w), s = this.state; let go = 0; this.near = d;
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else { this.face += clamp(off, -2 * dt, 2 * dt); this.ang += this.dir * TWIN.turn * dt; if (d > 1.1 && this.reel <= 0 && !w.calmDown) go = TWIN.walk;
      if (!w.calmDown && d > TWIN.in && d < TWIN.out + 0.1) { const a = Math.atan2(P.x - this.x, P.z - this.z) - this.ang, side = Math.abs(Math.sin(a)) * d; if (side < TWIN.wide + 0.05) w.hurt(TWIN.hit, this.x, this.z, 5); } }
    this.v += (go - this.v) * (1 - Math.exp(-6 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v);
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, live = this.calm ? 0 : 1, die = s === 'die', u = die ? this.st0 - this.st : 0, up = s === 'rise' ? soft(q * 1.1) : 1, hurt = this.reel > 0 && !die, rage = s === 'walk' && this.near < 3.4 ? 1 : 0, e = (n, to, r) => this.e(n, to, r, dt);
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; this.bod.scale.setScalar(1);
    /* killed: the flames die and it drops like a stone, bounces once, and rolls onto its cheek */
    const T0 = 0.36, b = u - T0, bounce = b > 0 ? Math.abs(Math.sin(Math.min(b, 0.42) / 0.42 * PI)) * 0.14 * (b < 0.42 ? 1 : 0) : 0, fall = die ? Math.min(1, u / T0) ** 2 : 0, roll = die ? soft((u - 0.2) / 0.7) : 0;
    this.bod.position.y = mix(mix(-0.9, 0.98, up) + (die ? 0 : Math.sin(t * 2.1) * 0.07 * live), 0.44, fall) + bounce;
    this.float.rotation.set(e('tip', die ? 0.25 : hurt ? -0.35 : 0.06 + 0.1 * clamp(this.v, 0, 1), 12), Math.sin(t * 1.1) * 0.1 * live * (die ? 0 : 1), roll * 1.15 + (die ? 0 : Math.sin(t * 1.6) * 0.07 * live));
    this.jaws.forEach((o, i) => { const talk = 0.5 + 0.5 * Math.sin(t * (rage ? 11 : 3.1) + i * 2.4) * (0.6 + 0.4 * Math.sin(t * 1.3 + i)); o.rotation.x = e('jaw' + i, die ? 0.12 : hurt ? 0.12 : live ? mix(-0.36, rage ? 0.1 : -0.08, talk) : -0.15, 18); });   /* the two heads mutter in turn, and gnash when you come close */
    this.hands.forEach((o, i) => { const sd = i ? -1 : 1, g = e('grip', die ? 0.3 : hurt ? 0.24 : 0, 9) - (die || hurt ? 0 : (0.05 + 0.05 * Math.sin(t * (rage ? 7 : 2.3) + i * 1.2)) * live); o.rotation.y = sd * g; o.rotation.x = Math.sin(t * 1.7 + i * 2) * 0.03 * live; });
    this.drips.rotation.set(Math.sin(t * 2.1 + 0.9) * 0.06 * live - 0.1 * clamp(this.v, 0, 1), 0, Math.sin(t * 1.6 + 0.8) * 0.07 * live);
    const F = die ? Math.max(0, 1 - u * 5) : up; this.wicks.forEach((g, i) => { const f = this.calm ? 1 : 0.9 + 0.14 * Math.sin(t * 19 + i * 2) + 0.1 * Math.sin(t * 31 + i * 5); g.visible = F > 0.02; g.scale.set(F, F * f * (rage ? 1.25 : 1), F); g.rotation.z = -this.float.rotation.z + Math.sin(t * 7 + i * 3) * 0.08 * live; g.rotation.x = -this.float.rotation.x - 0.25 * clamp(this.v, 0, 1); });
    this.fire.color.setRGB(0.73, 0.78, 1).multiplyScalar(this.calm ? 1 : 0.88 + 0.12 * Math.sin(t * 23)); this.eyeB.color.setScalar(die ? Math.max(0.02, 1 - u * 1.4) : 0.95 + 0.15 * Math.sin(t * 5) * live + 0.4 * rage);
    this.spin.visible = s === 'walk'; this.spin.position.set(this.x, 0, this.z); this.spin.rotation.y = this.ang; this.balls.forEach((o, i) => { const f = this.calm ? 1 : 0.92 + 0.12 * Math.sin(t * 17 + i * 3); o.scale.set(2.6, 2.6 * f, 2.6); o.rotation.x = (i ? -1 : 1) * this.dir * 0.0; o.rotation.z = this.dir * (i ? -1 : 1) * 0.35; });
    this.end(dt, cam);
  }
}
