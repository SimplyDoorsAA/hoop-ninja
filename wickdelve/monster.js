/* The Shellback (shown as Bonehide), shaped in bonehide.js. It faces +z, like the hero.
   Rules are in step(), movement of its parts is in pose(). Its rules follow the real game: slow walk, a warned straight
   charge, dazed afterwards, and a front shell that halves damage. */
import { dieTime } from './deaths.js';
import * as T from './three.module.min.js';
import { grim } from './gore.js';
import { bonehideShapes, PIVOT, U } from './bonehide.js';
import { SKIN } from './bonehide-skin.js';
import { picture } from './sculpt.js';
import { SKINS } from './skins.js';
import { change, place, strip, wear } from './bodies.js';

const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const turnTo = (to, from) => { let d = (to - from) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; return d; };
/* what may be drawn round a monster. Adem, Dec 27, 2026: the yellow and red lines go away. strips: the marked lanes before a charge, a dive or a shot; bars: the life bar over a head.
   The body still warns: it stops, glows and growls. Circles, and strips that burn themselves, stay */
export const SIGNS = { strips: false, bars: false };
export const SHELL = { r: 0.62, hp: 52, walk: 2.35, trot: 1.9, charge: 9.9, chargeFor: 0.73, chargeHit: 14, butt: 8, wind: 0.9 /* the game plays at 1.2 speed, so this is still a 0.75 second warning */, front: 0.95 };

/* ---------- shapes ---------- */
export const C = (hex, k = 1) => new T.Color(hex).multiplyScalar(k);
export const hash = (a, b, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
export class Shape {   // gathers pieces into one mesh, with the paint stored on each corner
  constructor() { this.p = []; this.c = []; this.u = []; this.i = []; }
  grid(nu, nv, at, flip) {   // at(u, v) gives [x, y, z, colour]; flip turns the surface to face the other way
    const s = this.p.length / 3;
    for (let j = 0; j <= nu; j++) for (let i = 0; i <= nv; i++) { const [x, y, z, c] = at(j / nu, i / nv, j, i); this.p.push(x, y, z); this.c.push(c.r, c.g, c.b); this.u.push(i / nv * 3, j / nu * 3); }
    for (let j = 0; j < nu; j++) for (let i = 0; i < nv; i++) { const a = s + j * (nv + 1) + i, b = a + nv + 1; if (flip) this.i.push(a, a + 1, b, a + 1, b + 1, b); else this.i.push(a, b, a + 1, a + 1, b, b + 1); } return this;
  }
  ball(x, y, z, rx, ry, rz, paint, nu = 10, nv = 16) { return this.grid(nu, nv, (u, v) => { const a = u * PI, b = v * PI * 2, q = Math.sin(a); return [x + Math.sin(b) * q * rx, y + Math.cos(a) * ry, z + Math.cos(b) * q * rz, paint(u, v)]; }); }
  horn(pts, r, paint, nv = 10) {   // a tapering tube through three points
    const [a, b, c] = pts.map(q => new T.Vector3(...q)), P = new T.Vector3(), D = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3();
    return this.grid(9, nv, (u, v) => { P.copy(a).multiplyScalar((1 - u) ** 2).addScaledVector(b, 2 * u * (1 - u)).addScaledVector(c, u * u); D.copy(b).sub(a).multiplyScalar(1 - u).addScaledVector(X.copy(c).sub(b), u).normalize(); X.set(1, 0, 0); if (Math.abs(D.x) > 0.8) X.set(0, 1, 0); Y.crossVectors(D, X).normalize(); X.crossVectors(Y, D);
      const q = r * (1 - u) ** 0.8 * (1 + 0.07 * Math.sin(u * 38)) + 0.002, t = -v * PI * 2; return [P.x + (X.x * Math.cos(t) + Y.x * Math.sin(t)) * q, P.y + (X.y * Math.cos(t) + Y.y * Math.sin(t)) * q, P.z + (X.z * Math.cos(t) + Y.z * Math.sin(t)) * q, paint(u, v)]; });
  }
  tube(a, b, r0, r1, paint, nv = 8, nu = 4) {   // a straight limb from a to b
    const A = new T.Vector3(...a), D = new T.Vector3(...b).sub(A), X = new T.Vector3(1, 0, 0), Y = new T.Vector3(), n = D.clone().normalize(); if (Math.abs(n.x) > 0.8) X.set(0, 1, 0); Y.crossVectors(n, X).normalize(); X.crossVectors(Y, n);
    return this.grid(nu, nv, (u, v) => { const q = mix(r0, r1, u) * (u === 0 || u === 1 ? 0.6 : 1), t = -v * PI * 2, c = Math.cos(t) * q, s = Math.sin(t) * q; return [A.x + D.x * u + X.x * c + Y.x * s, A.y + D.y * u + X.y * c + Y.y * s, A.z + D.z * u + X.z * c + Y.z * s, paint(u, v)]; });
  }
  done() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeVertexNormals(); return g; }
}
export const lerp = (a, b, t) => a.clone().lerp(b, clamp(t, 0, 1));
/* Points on the feet, shell, head and tail that must never go below the floor, however far a hit tips it over. */
const V0 = new T.Vector3(); let FEET = [], TOES = [], HULL = [], FACE = [], TAILP = [];   /* found from the shapes themselves */
const outer = (geos, n = 26) => { const all = []; for (const g of geos) { const p = g.attributes.position; for (let k = 0; k < p.count; k += 3) all.push(new T.Vector3().fromBufferAttribute(p, k)); } const out = [], d = new T.Vector3(); for (let k = 0; k < n; k++) { const y = 1 - 2 * (k + 0.5) / n, q = Math.sqrt(1 - y * y), a = k * 2.39996; d.set(Math.cos(a) * q, y, Math.sin(a) * q); let b = all[0], m = -1e9; for (const v of all) { const s = v.dot(d); if (s > m) { m = s; b = v; } } if (!out.includes(b)) out.push(b); } return out; };
let kit = null;
export const getKit = () => (kit = kit || makeKit());
function makeKit() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 700; i++) { const q = hash(i, 1), l = 70 + hash(i, 2) * 120 | 0; g.fillStyle = `rgba(${l},${l},${l},.35)`; g.beginPath(); g.ellipse(hash(i, 3) * 128, hash(i, 4) * 128, 1 + q * 5, 0.6 + q * 2, hash(i, 5) * 3, 0, 7); g.fill(); }
  const bump = new T.CanvasTexture(c); bump.wrapS = bump.wrapT = T.RepeatWrapping;
  const l = document.createElement('canvas'); l.width = 64; l.height = 128; const q = l.getContext('2d'); q.clearRect(0, 0, 64, 128); q.fillStyle = 'rgba(255,255,255,.28)'; q.fillRect(0, 0, 64, 128); q.fillStyle = '#fff'; q.fillRect(0, 0, 4, 128); q.fillRect(60, 0, 4, 128); q.lineWidth = 10; q.strokeStyle = 'rgba(255,255,255,.75)'; q.beginPath(); q.moveTo(12, 84); q.lineTo(32, 48); q.lineTo(52, 84); q.stroke();
  const lane = new T.CanvasTexture(l); lane.wrapT = T.RepeatWrapping;
  const beast = bonehideShapes(), skinMap = picture(SKIN), g2 = k => Object.values(beast[k]); FEET = outer(g2('foreL'), 10); TOES = outer(g2('foreLowL'), 16); HULL = outer(g2('body'), 34); FACE = outer([...g2('head'), ...g2('jaw')], 22); TAILP = outer(g2('tail'), 6);
  return { bump, lane, beast, skinMap, eye: new T.SphereGeometry(1, 10, 8), star: new T.OctahedronGeometry(0.03), flat: new T.PlaneGeometry(1, 1) };
}

/* ---------- one monster ---------- */
export class Shellback {
  constructor(scene, calm) {
    kit = kit || makeKit(); this.calm = calm; this.J = {}; this.on = false; this.r = SHELL.r;
    const m = this.m = grim(new T.MeshStandardMaterial({ vertexColors: true, map: kit.skinMap, bumpMap: kit.skinMap, bumpScale: 3.4, roughness: 0.68, side: T.DoubleSide, emissive: 0x000000 }), 1.35, true), bm = this.bm = m;
    const part = (geo, up, x, y, z, mt = m) => { const o = new T.Mesh(geo, mt); o.position.set(x, y, z); o.castShadow = mt === m || mt === bm; o.receiveShadow = o.castShadow; up.add(o); return o; };
    const root = this.root = new T.Group(), bod = this.bod = new T.Group(), inn = new T.Group(); root.rotation.order = bod.rotation.order = 'YXZ'; inn.position.y = -0.5; root.add(bod); bod.add(inn); scene.add(root); root.visible = false;
    const limb = (k, up, off = [0, 0, 0]) => { const g = new T.Group(), q = kit.beast.pivot(k); g.position.set(q[0] - off[0], q[1] - off[1], q[2] - off[2]); for (const st in kit.beast[k]) part(kit.beast[k][st], g, 0, 0, 0, st === 'skin' ? m : bm); up.add(g); return g; };
    this.shell = limb('body', inn); this.head = limb('head', inn); this.jaw = limb('jaw', this.head, PIVOT.head); this.tail = limb('tail', inn);
    this.legs = [['fore', 'L'], ['fore', 'R'], ['hind', 'L'], ['hind', 'R']].map(([a, b]) => { const o = limb(a + b, inn); o.rotation.order = 'ZXY'; o.low = limb(a + 'Low' + b, o, kit.beast.pivot(a + b)); o.home = o.position.y; return o; });
    this.eyeM = new T.MeshBasicMaterial({ color: 0xff2408, toneMapped: false }); for (const x of [1, -1]) { const e = part(kit.eye, this.head, x * 39 * U, (783 - 543) * U - PIVOT.head[1], (720 - 487) * U - PIVOT.head[2], this.eyeM); e.scale.set(0.021, 0.018, 0.016); }
    this.stars = new T.Group(); root.add(this.stars); const sm = new T.MeshBasicMaterial({ color: 0xffe08a }); for (let i = 0; i < 4; i++) part(kit.star, this.stars, Math.cos(i * PI / 2) * 0.34, 0, Math.sin(i * PI / 2) * 0.34, sm);
    // the warning on the floor: a red lane that fills up; when it is full, it charges
    this.lane = new T.Group(); scene.add(this.lane); this.laneT = [0.24, 0.5].map((o, i) => { const t = kit.lane.clone(), q = new T.Mesh(kit.flat, new T.MeshBasicMaterial({ map: t, color: i ? 0xff5a30 : 0xff8a50, transparent: true, opacity: o, depthWrite: false, toneMapped: false })); q.rotation.set(-PI / 2, 0, 0); q.position.y = 0.03 + i * 0.012; q.renderOrder = 2 + i; this.lane.add(q); return q; }); this.lane.visible = false;
    this.bar = new T.Group(); scene.add(this.bar); this.bars = [[0x0a0f14, 1.16, 0.17], [0xe2603c, 1.08, 0.09]].map(([c, w, h], i) => { const q = new T.Mesh(kit.flat, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: i ? 1 : 0.8, depthTest: false, depthWrite: false, toneMapped: false })); q.scale.set(w, h, 1); q.renderOrder = 10 + i; this.bar.add(q); return q; }); this.bar.visible = false; this.neck = PIVOT.head[2]; this.wants = SKINS.shell; this.reskin();
  }
  reskin() { return change(this); }
  fit(H, B) {
    { const own = new Set(this.stars.children); strip(this, o => own.has(o)); } place(this.head, H, 'head'); this.neck = this.head.home.z; place(this.jaw, H, 'jaw', 'head'); place(this.tail, H, 'tail'); this.legs.forEach((l, i) => { const k = i < 2 ? 'fore' : 'hind', e = i % 2 ? 'R' : 'L'; place(l, H, k + e); place(l.low, H, k + 'Low' + e, k + e); l.home = l.position.y; });
    const g = B.hulls; this.pts = { FEET: this.legs.map((l, i) => outer([g[(i < 2 ? 'fore' : 'hind') + (i % 2 ? 'R' : 'L')]], 10)), TOES: this.legs.map((l, i) => outer([g[(i < 2 ? 'foreLow' : 'hindLow') + (i % 2 ? 'R' : 'L')]], 20)), HULL: outer([g.body], 34), FACE: outer([g.head], 22), TAILP: outer([g.tail], 6) };
    wear(this, B, { body: this.shell, head: this.head, jaw: this.jaw, tail: this.tail, ...Object.fromEntries(this.legs.flatMap((l, i) => { const k = i < 2 ? 'fore' : 'hind', e = i % 2 ? 'R' : 'L'; return [[k + e, l], [k + 'Low' + e, l.low]]; })) }, this.eyeM.color);
  }
  get alive() { return this.on && this.state !== 'die'; }
  spawn(x, z, face, wait) { if (this.wants && !this.skinned) this.reskin(); Object.assign(this, { on: true, x, z, face, state: 'rise', st: 1, cd: 1.2 + wait, bite: 0, hp: SHELL.hp, top: SHELL.hp, spec: SHELL, kx: 0, kz: 0, v: 0, walk: 0, flash: 0, popped: false, tipX: 0, tipZ: 0, tvX: 0, tvZ: 0, cut: -1, hitT: 0, J: {}, seen: false, long: 0, age: Math.random() * 9 }); const fx = this.w && this.w.fx; if (fx) { fx.ring(x, z, 1.6, 0x6f8f7a, 0.5); fx.flash(x, 0.6, z, 0x6f8f7a, 2, 0.25); } }
  gone() { this.on = false; this.root.visible = this.lane.visible = this.bar.visible = false; }
  set(state, st) { this.state = state; this.st = this.st0 = st; }
  /* damage from the hero at (hx, hz). Returns what landed. */
  hit(dmg, hx, hz, kb) {
    const front = this.state !== 'stun' && Math.abs(turnTo(Math.atan2(hx - this.x, hz - this.z), this.face)) < SHELL.front; if (front) dmg *= 0.5;
    this.hp -= dmg; this.flash = 1; this.seen = true; const d = Math.hypot(this.x - hx, this.z - hz) || 1, nx = (this.x - hx) / d, nz = (this.z - hz) / d; this.blow = [nx, nz, kb];
    if (this.state !== 'charge') { this.kx += nx * kb * (front ? 0.6 : 1); this.kz += nz * kb * (front ? 0.6 : 1); }
    const s = Math.sin(this.face), c = Math.cos(this.face), k = front ? 2.4 : 5; this.tvX += (nx * s + nz * c) * k; this.tvZ -= (nx * c - nz * s) * k;
    if (this.hp <= 0) { this.set('die', dieTime(this)); this.side = nx * c - nz * s > 0 ? -1 : 1; this.lane.visible = false; }
    if (kb && this.w && this.w.struck) this.w.struck(this, nx, nz, kb, front, this.hp <= 0); return { dmg, front, dead: this.hp <= 0 };
  }
  reach(w) {   // how far a charge will really go before a wall, pillar or brazier stops it
    const sx = Math.sin(this.face), sz = Math.cos(this.face), max = SHELL.charge * SHELL.chargeFor; for (let d = 0.1; d < max; d += 0.1) if (w.blocked(this.x + sx * d, this.z + sz * d, this.r)) return d; return max;
  }
  step(dt, w) {
    this.w = w;
    if (!this.on) return; const { P } = w, dx = P.x - this.x, dz = P.z - this.z, d = Math.hypot(dx, dz) || 1, want = Math.atan2(dx, dz), off = turnTo(want, this.face); this.age += dt; this.st -= dt; this.cd -= dt; this.bite -= dt; this.hitT -= dt;
    let go = 0; const s = this.state;
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (Math.random() < 0.4) w.puff(this.x, this.z, 0, 0, 1); if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'wind') { if (this.st > 0.36) this.face += clamp(off, -1.1 * dt, 1.1 * dt); this.long = this.reach(w); if (this.st <= 0) { this.set('charge', SHELL.chargeFor); this.ran = 0; w.puff(this.x, this.z, -Math.sin(this.face) * 3, -Math.cos(this.face) * 3, 6); } }   // it stops aiming just before it goes
    else if (s === 'charge') {
      go = SHELL.charge; this.ran += Math.max(0, this.v) * dt; if (Math.random() < 0.6) w.puff(this.x - Math.sin(this.face) * 0.6, this.z - Math.cos(this.face) * 0.6, 0, 0, 1);
      if (d < this.r + 0.42 && this.hitT <= 0 && w.hurt(SHELL.chargeHit, this.x, this.z, 9)) this.hitT = 0.9;
      const nx = this.x + Math.sin(this.face) * go * dt, nz = this.z + Math.cos(this.face) * go * dt;
      if (w.blocked(nx, nz, this.r) || (this.ran >= this.long - 0.05 && this.long < SHELL.charge * SHELL.chargeFor)) {   // stops where its lane ended, even if it only grazes a pillar
        go = 0; this.set('stun', 1.7); this.slam = true; this.tvX -= 7; w.slam(this.x + Math.sin(this.face) * 0.7, this.z + Math.cos(this.face) * 0.7); } else if (this.st <= 0) { this.slam = false; this.set('stun', 0.8); }
    }
    else if (s === 'stun') { if (this.st <= 0) { this.set('walk', 0); this.cd = 1.3 + Math.random() * 1; } }
    else if (s === 'butt') { const q = 1 - this.st / this.st0; if (q < 0.5) this.face += clamp(off, -1.5 * dt, 1.5 * dt); if (!this.done && q > 0.62) { this.done = true; if (d < this.r + 0.95 && Math.abs(off) < 0.8) w.hurt(SHELL.butt, this.x, this.z, 5); } if (this.st <= 0) { this.set('walk', 0); this.bite = 1.3; } }
    else {
      this.face += clamp(off, -2 * dt, 2 * dt); if (d > this.r + 0.55) go = SHELL.walk * (w.calmDown ? 0 : 1 + (SHELL.trot - 1) * soft((d - 3.2) / 2.6));   // it hurries when you are far off, so running away opens no gap
      if (!w.calmDown) { if (this.bite <= 0 && d < this.r + 0.85 && Math.abs(off) < 0.5) { this.set('butt', 0.85); this.done = false; } else if (this.cd <= 0 && d > 2.2 && d < 9.5 && Math.abs(off) < 0.25 && w.mayCharge(this)) { this.set('wind', SHELL.wind); this.long = this.reach(w); } }
    }
    this.v += (go - this.v) * (1 - Math.exp(-(s === 'charge' ? 22 : 9) * dt)); this.x += (Math.sin(this.face) * this.v + this.kx) * dt; this.z += (Math.cos(this.face) * this.v + this.kz) * dt; const k = Math.exp(-7 * dt); this.kx *= k; this.kz *= k;
    w.keepIn(this);
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, t = this.age, calm = this.calm, e = (n, to, r) => { const v = this.J[n] === undefined ? to : this.J[n]; return (this.J[n] = v + (to - v) * (1 - Math.exp(-r * dt))); };
    const sp = Math.max(0, this.v); this.walk += sp * dt * mix(5.2, 2.5, clamp((sp - 1.5) / 5, 0, 1)); const w = this.walk, go = clamp(sp / 1.1, 0, 1), q = this.st0 ? 1 - Math.max(0, this.st) / this.st0 : 1, breath = calm ? 0 : Math.sin(t * 2.1);
    let y = 0, back = 0, pitch = 0, roll = 0, hp = breath * 0.04, hy = calm ? 0 : Math.sin(t * 0.9) * 0.12, hz = 0, hr = 0, tail = calm ? 0 : Math.sin(t * 1.6) * 0.25, rate = 12, eye = 1; const L = [0, 0, 0, 0], O = [0.06, 0.06, 0.06, 0.06];
    if (s === 'walk' || s === 'rise') { const a = Math.sin(w), lift = Math.abs(Math.cos(w)); L[0] = L[3] = a * 0.5 * go; L[1] = L[2] = -a * 0.5 * go; y = lift * 0.045 * go + breath * 0.008; roll = Math.cos(w) * 0.06 * go; hy = hy * (1 - go) - Math.cos(w) * 0.09 * go; hp += Math.sin(w * 2) * 0.05 * go; tail += Math.cos(w) * 0.3 * go; }
    if (s === 'wind') { const a = soft(q / 0.4), scrape = Math.max(0, Math.sin(q * 15)); back = -0.24 * a; y = -0.07 * a; pitch = 0.13 * a; hp = 0.3 * a; hy = 0; L[0] = mix(0.3, -0.75, scrape); L[1] = 0.3 * a; L[2] = L[3] = 0.42 * a; roll = calm ? 0 : Math.sin(t * 62) * 0.022 * a; tail = 0; eye = 1 + 2.4 * a; rate = 24; }
    if (s === 'charge') { const a = Math.sin(w * 1.5), b = Math.sin(w * 1.5 + 0.9); L[0] = a * 0.95; L[1] = b * 0.95; L[2] = -a * 0.95; L[3] = -b * 0.95; y = Math.abs(Math.cos(w * 1.5)) * 0.13; pitch = 0.1 + Math.cos(w * 1.5) * 0.1; hp = 0.32; hy = 0; hz = 0.05; tail = 0; rate = 34; eye = 3; }
    if (s === 'stun') { const a = this.slam ? 1 : 0.55, out = soft(this.st / 0.35), wob = calm ? 0 : Math.sin(t * 5.5); y = -0.15 * a * out; roll = wob * 0.09 * a * out; pitch = -0.05 * a * out; hp = (0.42 + wob * 0.06) * a * out; hr = (calm ? 0.2 : Math.sin(t * 4.2) * 0.3) * a * out; hy = calm ? 0 : Math.cos(t * 4.2) * 0.25 * a * out; for (let i = 0; i < 4; i++) { L[i] = (i < 2 ? -0.5 : 0.5) * a * out; O[i] = 0.06 + 0.42 * a * out; } eye = 0.35; }
    if (s === 'butt') { const a = soft(q / 0.45) * (1 - soft((q - 0.52) / 0.12)), b = soft((q - 0.52) / 0.12) * (1 - soft((q - 0.72) / 0.28)); back = -0.2 * a + 0.34 * b; hp = 0.42 * a - 0.5 * b; hz = -0.1 * a + 0.16 * b; pitch = 0.1 * a - 0.14 * b; y = -0.05 * a + 0.04 * b; L[0] = L[1] = 0.35 * a - 0.55 * b; L[2] = L[3] = 0.2 * a + 0.4 * b; hy = 0; rate = 30; eye = 1 + 1.5 * a; }
    if (s === 'die') { const u = this.st0 - this.st, a = soft(u / 0.55), rock = calm ? 0 : Math.exp(-u * 1.9) * Math.sin(u * 9) * 0.35; roll = this.side * (1.5 * a + (u > 0.5 ? rock * 0.4 : 0)); y = Math.sin(a * PI) * 0.2 + 0.04 * a; const tw = calm ? 0 : Math.exp(-u * 1.6) * Math.sin(u * 24) * 0.35; L[0] = -0.7 * a + tw; L[1] = -0.5 * a - tw; L[2] = 0.7 * a + tw; L[3] = 0.5 * a - tw; hp = -0.45 * a; hy = 0; tail = 0; rate = 40; eye = 1 - a; }
    const kick = 90, damp = 9; this.tvX += (-this.tipX * kick - this.tvX * damp) * dt; this.tvZ += (-this.tipZ * kick - this.tvZ * damp) * dt; this.tipX = clamp(this.tipX + this.tvX * dt, -0.5, 0.5); this.tipZ = clamp(this.tipZ + this.tvZ * dt, -0.5, 0.5);
    const up = s === 'rise' ? -1.25 * (1 - soft(q * 1.1)) : 0, b = e('back', back, rate); this.root.visible = true; this.root.position.set(this.x + Math.sin(this.face) * b, up, this.z + Math.cos(this.face) * b); this.root.rotation.y = this.face;
    this.bod.position.y = 0.5 + e('y', y, rate); this.bod.rotation.set(e('pitch', pitch, rate) + this.tipX, 0, e('roll', roll, rate) + this.tipZ);
    this.head.rotation.set(e('hp', hp, rate), e('hy', hy, rate), e('hr', hr, rate)); this.head.position.z = this.neck + e('hz', hz, rate); this.tail.rotation.set(calm ? 0 : Math.sin(t * 1.1) * 0.05, e('tail', tail, 8), 0);
    const bite = s === 'butt' ? (q < 0.5 ? 0.34 * soft(q / 0.4) : 0.34 - 0.5 * soft((q - 0.56) / 0.1) + 0.16 * soft((q - 0.72) / 0.28)) : s === 'wind' ? 0.26 + (calm ? 0 : Math.sin(t * 38) * 0.03) : s === 'charge' ? 0.3 : s === 'stun' ? 0.2 : s === 'die' ? 0.3 : (calm ? 0 : Math.max(0, Math.sin(t * 1.3)) * 0.08) - 0.04; this.jaw.rotation.x = e('jaw', bite, rate);
    this.legs.forEach((l, i) => { const sd = i % 2 ? -1 : 1; const was = l.rotation.x, now = e('l' + i, L[i] * 0.62, rate); l.rotation.set(now, 0, sd * e('o' + i, O[i] - 0.06, rate)); l.position.y = l.home + (s === 'die' ? 0 : -y); const lift = clamp((was - now) / Math.max(dt, 0.004) * (i < 2 ? 0.2 : 0.16), 0, 0.75); l.low.rotation.x = e('k' + i, s === 'walk' || s === 'charge' || s === 'wind' ? lift : s === 'stun' || s === 'die' ? 0.35 : 0, 16); });   // feet stay down while the body moves
    if (s !== 'rise') {   // lift it so that its lowest point rests on the floor
      this.root.position.y = 0; this.root.updateMatrixWorld(true); let low = 0; const dip = (pts, o) => { for (const q of pts) low = Math.min(low, V0.copy(q).applyMatrix4(o.matrixWorld).y); };
      const own = this.pts; this.legs.forEach((l, i) => { dip(own ? own.TOES[i] : TOES, l.low); if (s === 'die') dip(own ? own.FEET[i] : FEET, l); }); dip(own ? own.HULL : HULL, this.shell); dip(own ? own.FACE : FACE, this.head); if (s === 'die') dip(own ? own.TAILP : TAILP, this.tail); this.root.position.y = -low * (s === 'die' ? 1 : 1.2) + (s === 'die' ? 0.07 * soft((this.st0 - this.st) / 0.5) : 0);
    }
    this.flash = Math.max(0, this.flash - dt * 7); this.m.emissive.setRGB(1, 0.86, 0.66).multiplyScalar(this.flash * 0.16); this.bm.emissive.copy(this.m.emissive); this.eyeM.color.setRGB(1, 0.1, 0.04).multiplyScalar(e('eye', eye, 14) * 0.9); this.m.userData.wound.value = s === 'die' ? Math.min(this.m.userData.wound.value, 0.3) : 0.12 + 0.53 * (1 - clamp(this.hp / (this.top || SHELL.hp), 0, 1));
    const st = this.stars; st.visible = s === 'stun' && this.slam; if (st.visible) { st.position.set(0, 1.55, 0.8); st.rotation.y = t * 4; for (const c of st.children) c.rotation.y = t * 3; }
    const L0 = this.lane; L0.visible = SIGNS.strips && s === 'wind'; if (L0.visible) { L0.position.set(this.x, 0, this.z); L0.rotation.y = this.face; const long = this.long + this.r, f = soft(q); this.laneT.forEach((o, i) => { const l = Math.max(0.05, long * (i ? f : 1)); o.scale.set(this.r * 2, l, 1); o.position.z = l / 2; o.scale.y = -l; o.material.map.repeat.y = l / 1.1; }); }
    const B = this.bar; B.visible = SIGNS.bars && this.seen && s !== 'die'; if (B.visible) { B.position.set(this.x, 1.85, this.z); B.quaternion.copy(cam.quaternion); const f = clamp(e('bar', this.hp / (this.top || SHELL.hp), 14), 0.001, 1); this.bars[1].scale.x = 1.08 * f; this.bars[1].position.x = -0.54 * (1 - f); }
  }
}
