/* The Shellback, built in code: a low beast under a spiked shell of blue bands, with two tusks. It faces +z, like the hero.
   Rules are in step(), movement of its parts is in pose(). Its rules follow the real game: slow walk, a warned straight
   charge, dazed afterwards, and a front shell that halves damage. */
import * as T from './three.module.min.js';
import { grim, horror } from './gore.js';

const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const turnTo = (to, from) => { let d = (to - from) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; return d; };
export const SHELL = { r: 0.62, hp: 52, walk: 2, trot: 1.9, charge: 8.7, chargeFor: 0.8, chargeHit: 14, butt: 8, wind: 0.9 /* the game plays at 1.2 speed, so this is still a 0.75 second warning */, front: 0.95 };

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
const blue = C(0x4f679c), deep = C(0x232d4a), edge = C(0x7389bd), bone = C(0xe0d5ac), boneDark = C(0x8f8460), hide = C(0x5b5b62), hideDark = C(0x2b2b31);
export const lerp = (a, b, t) => a.clone().lerp(b, clamp(t, 0, 1));
const ivory = u => lerp(boneDark, bone, u * 1.6), skin = (u, v) => lerp(hideDark, hide, 0.95 - u * 0.75 + (hash(Math.round(u * 20), Math.round(v * 20)) - 0.5) * 0.25);

function shellShape() {   // seven overlapping bands; each one's back lip stands proud of the next
  const S = new Shape(), N = 7, rows = [0, 0.3, 0.65, 0.9, 1, 1.001];
  const dome = s => s < 0.42 ? Math.max(0, 1 - ((0.42 - s) / 0.56) ** 2.2) ** 0.55 : Math.max(0.0001, 1 - ((s - 0.42) / 0.6) ** 2.3) ** 0.55;
  S.grid(N * rows.length - 1, 40, (_, v, j) => {
    const n = Math.floor(j / rows.length), t = rows[j % rows.length], a = (v * 2 - 1) * 1.86, ribs = 0.5, under = t > 1, scallop = 0;
    const s = clamp((n + Math.min(1, t)) / N + scallop, 0, 1), f = dome(s), out = under ? 0.93 : 0.94 + 0.12 * t ** 1.5 + 0.035 * ribs * (1 - (2 * t - 1) ** 2);
    const w = 0.7 * f ** 0.8 * out, h = 0.6 * f * out, grain = hash(n, Math.round(v * 13));
    let c = lerp(deep, blue, 0.3 + 0.55 * t + 0.25 * ribs); if (t >= 0.9 && !under) c = lerp(c, edge, 0.55 + grain * 0.35); if (under) c = deep.clone(); c.multiplyScalar(0.92 + grain * 0.14);
    return [w * Math.sin(a), 0.4 + h * Math.cos(a) * (Math.abs(a) > PI / 2 ? 0.7 : 1), 0.62 - 1.46 * s, c];
  }, true);
  for (let n = 0; n < N; n++) for (const a of n % 2 ? [-1.1, -0.38, 0.38, 1.1] : [-0.76, 0, 0.76]) {   // rows of short spikes, each on a round boss
    const sm = (n + 0.55) / N, f = dome(sm) * 1.03, x = 0.7 * f ** 0.8 * Math.sin(a), y = 0.4 + 0.6 * f * Math.cos(a), z = 0.62 - 1.46 * sm, nx = Math.sin(a), ny = Math.cos(a) * 0.9 + 0.25, nz = (0.45 - sm) * 0.9, l = Math.hypot(nx, ny, nz), k = (n === 0 || n === N - 1 ? 0.13 : 0.19) / l;
    if (f < 0.35) continue; S.ball(x, y, z, 0.07, 0.07, 0.07, () => lerp(deep, blue, 0.5), 5, 8); S.horn([[x, y, z], [x + nx * k * 0.5, y + ny * k * 0.5, z + nz * k * 0.5], [x + nx * k, y + ny * k, z + nz * k]], 0.058, ivory, 7); }
  S.ball(0, 0.4, -0.04, 0.56, 0.27, 0.72, skin, 10, 20); S.ball(0, 0.56, 0.26, 0.5, 0.33, 0.3, (u, v) => skin(0.9, v), 8, 14);   // a thick neck that fills the front of the shell
  return S.done();
}
function headShape() {   // a blunt head with a plate of shell on top, small bright eyes and two tusks
  const S = new Shape(), top = (u, v) => u < 0.42 ? lerp(deep, blue, 0.75 - u).multiplyScalar(0.9 + hash(Math.round(u * 9), Math.round(v * 9)) * 0.15) : skin(u * 0.7, v);
  S.ball(0, -0.02, 0.12, 0.27, 0.23, 0.34, top, 10, 16); S.ball(0, -0.13, 0.33, 0.19, 0.1, 0.17, skin, 8, 12);
  for (const x of [1, -1]) { S.horn([[x * 0.15, -0.15, 0.36], [x * 0.3, -0.24, 0.56], [x * 0.3, -0.07, 0.78]], 0.062, ivory, 9); S.ball(x * 0.07, -0.08, 0.485, 0.018, 0.012, 0.012, () => hideDark.clone(), 4, 6); }
  return S.done();
}
function legShape(front) {
  const S = new Shape(), k = front ? 1 : 1.08; S.ball(0, -0.05, 0, 0.2 * k, 0.26, 0.22 * k, skin, 9, 14); S.ball(0, -0.3, 0.03, 0.175, 0.13, 0.2, skin, 8, 14);
  for (const x of [-0.08, 0, 0.08]) S.horn([[x, -0.36, 0.15], [x * 1.15, -0.34, 0.24], [x * 1.2, -0.41, 0.29]], 0.036, ivory, 6);
  return S.done();
}
function tailShape() { const S = new Shape(); S.horn([[0, 0, 0.1], [0, -0.05, -0.25], [0, 0.03, -0.5]], 0.15, (u, v) => skin(u * 0.6, v), 12); for (const [z, y] of [[-0.12, 0.09], [-0.25, 0.05], [-0.36, 0.04]]) S.horn([[0, y - 0.05, z], [0, y + 0.05, z - 0.02], [0, y + 0.08, z - 0.09]], 0.035, ivory, 6); return S.done(); }

/* Points on the feet, shell, head and tail that must never go below the floor, however far a hit tips it over. */
const dome = s => s < 0.42 ? Math.max(0, 1 - ((0.42 - s) / 0.56) ** 2.2) ** 0.55 : Math.max(0.0001, 1 - ((s - 0.42) / 0.6) ** 2.3) ** 0.55;
const FEET = [[0, -0.44, 0.04], [0, -0.43, 0.3], [0, -0.43, -0.16], [0.16, -0.42, 0.05], [-0.16, -0.42, 0.05]].map(q => new T.Vector3(...q));
const HULL = []; for (const s of [0.06, 0.25, 0.45, 0.65, 0.85, 0.97]) for (const a of [-1.86, -1.2, -0.6, 0, 0.6, 1.2, 1.86]) { const f = dome(s) * 1.26; HULL.push(new T.Vector3(0.7 * f ** 0.8 * Math.sin(a), 0.4 + 0.6 * f * Math.cos(a) * (Math.abs(a) > PI / 2 ? 0.7 : 1), 0.62 - 1.46 * s)); }
HULL.push(new T.Vector3(0, 0.45, -1.24));
const FACE = [[0, -0.27, 0.4], [0.3, -0.26, 0.56], [-0.3, -0.26, 0.56], [0.3, -0.07, 0.8], [-0.3, -0.07, 0.8], [0, 0.22, 0.2]].map(q => new T.Vector3(...q)), V0 = new T.Vector3();
let kit = null;
export const getKit = () => (kit = kit || makeKit());
function makeKit() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 700; i++) { const q = hash(i, 1), l = 70 + hash(i, 2) * 120 | 0; g.fillStyle = `rgba(${l},${l},${l},.35)`; g.beginPath(); g.ellipse(hash(i, 3) * 128, hash(i, 4) * 128, 1 + q * 5, 0.6 + q * 2, hash(i, 5) * 3, 0, 7); g.fill(); }
  const bump = new T.CanvasTexture(c); bump.wrapS = bump.wrapT = T.RepeatWrapping;
  const l = document.createElement('canvas'); l.width = 64; l.height = 128; const q = l.getContext('2d'); q.clearRect(0, 0, 64, 128); q.fillStyle = 'rgba(255,255,255,.28)'; q.fillRect(0, 0, 64, 128); q.fillStyle = '#fff'; q.fillRect(0, 0, 4, 128); q.fillRect(60, 0, 4, 128); q.lineWidth = 10; q.strokeStyle = 'rgba(255,255,255,.75)'; q.beginPath(); q.moveTo(12, 84); q.lineTo(32, 48); q.lineTo(52, 84); q.stroke();
  const lane = new T.CanvasTexture(l); lane.wrapT = T.RepeatWrapping;
  return { bump, lane, body: shellShape(), head: headShape(), fore: legShape(true), hind: legShape(false), tail: tailShape(), eye: new T.SphereGeometry(1, 10, 8), star: new T.OctahedronGeometry(0.075), flat: new T.PlaneGeometry(1, 1) };
}

/* ---------- one monster ---------- */
export class Shellback {
  constructor(scene, calm) {
    kit = kit || makeKit(); this.calm = calm; this.J = {}; this.on = false; this.r = SHELL.r;
    const m = this.m = grim(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.08, bumpMap: kit.bump, bumpScale: 1.4, side: T.DoubleSide, emissive: 0x000000 }));
    const part = (geo, up, x, y, z, mt = m) => { const o = new T.Mesh(geo, mt); o.position.set(x, y, z); o.castShadow = mt === m; o.receiveShadow = mt === m; up.add(o); return o; };
    const root = this.root = new T.Group(), bod = this.bod = new T.Group(), inn = new T.Group(); root.rotation.order = bod.rotation.order = 'YXZ'; inn.position.y = -0.5; root.add(bod); bod.add(inn); scene.add(root); root.visible = false;
    this.shell = part(kit.body, inn, 0, 0, 0); this.head = new T.Group(); this.head.position.set(0, 0.5, 0.52); inn.add(this.head); part(kit.head, this.head, 0, 0, 0); this.tail = part(kit.tail, inn, 0, 0.42, -0.72);
    this.legs = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, z]) => { const o = part(z > 0 ? kit.fore : kit.hind, inn, x * 0.43, 0.42, z > 0 ? 0.36 : -0.42); o.rotation.order = 'ZXY'; return o; });
    this.eyeM = new T.MeshBasicMaterial({ color: 0xffc83a, toneMapped: false }); for (const x of [1, -1]) { const e = part(kit.eye, this.head, x * 0.17, 0.045, 0.375, this.eyeM); e.scale.set(0.05, 0.034, 0.03); e.rotation.z = x * 0.4; }
    this.head.add(horror(T, { key: 'shell', geo: kit.head, maw: { y: -0.07, w: 0.15, h: 0.07, n: 6, fang: 0.07 } }));
    this.stars = new T.Group(); root.add(this.stars); const sm = new T.MeshBasicMaterial({ color: 0xffe08a }); for (let i = 0; i < 4; i++) part(kit.star, this.stars, Math.cos(i * PI / 2) * 0.42, 0, Math.sin(i * PI / 2) * 0.42, sm);
    // the warning on the floor: a red lane that fills up; when it is full, it charges
    this.lane = new T.Group(); scene.add(this.lane); this.laneT = [0.3, 0.75].map((o, i) => { const t = kit.lane.clone(), q = new T.Mesh(kit.flat, new T.MeshBasicMaterial({ map: t, color: i ? 0xff5a30 : 0xff8a50, transparent: true, opacity: o, depthWrite: false, toneMapped: false })); q.rotation.set(-PI / 2, 0, 0); q.position.y = 0.03 + i * 0.012; q.renderOrder = 2 + i; this.lane.add(q); return q; }); this.lane.visible = false;
    this.bar = new T.Group(); scene.add(this.bar); this.bars = [[0x0a0f14, 1.16, 0.17], [0xe2603c, 1.08, 0.09]].map(([c, w, h], i) => { const q = new T.Mesh(kit.flat, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: i ? 1 : 0.8, depthTest: false, depthWrite: false, toneMapped: false })); q.scale.set(w, h, 1); q.renderOrder = 10 + i; this.bar.add(q); return q; }); this.bar.visible = false;
  }
  get alive() { return this.on && this.state !== 'die'; }
  spawn(x, z, face, wait) { Object.assign(this, { on: true, x, z, face, state: 'rise', st: 1, cd: 1.2 + wait, bite: 0, hp: SHELL.hp, top: SHELL.hp, spec: SHELL, kx: 0, kz: 0, v: 0, walk: 0, flash: 0, popped: false, tipX: 0, tipZ: 0, tvX: 0, tvZ: 0, cut: -1, hitT: 0, J: {}, seen: false, long: 0, age: Math.random() * 9 }); const fx = this.w && this.w.fx; if (fx) { fx.ring(x, z, 1.6, 0x6f8f7a, 0.5); fx.flash(x, 0.6, z, 0x6f8f7a, 2, 0.25); } }
  gone() { this.on = false; this.root.visible = this.lane.visible = this.bar.visible = false; }
  set(state, st) { this.state = state; this.st = this.st0 = st; }
  /* damage from the hero at (hx, hz). Returns what landed. */
  hit(dmg, hx, hz, kb) {
    const front = this.state !== 'stun' && Math.abs(turnTo(Math.atan2(hx - this.x, hz - this.z), this.face)) < SHELL.front; if (front) dmg *= 0.5;
    this.hp -= dmg; this.flash = 1; this.seen = true; const d = Math.hypot(this.x - hx, this.z - hz) || 1, nx = (this.x - hx) / d, nz = (this.z - hz) / d;
    if (this.state !== 'charge') { this.kx += nx * kb * (front ? 0.6 : 1); this.kz += nz * kb * (front ? 0.6 : 1); }
    const s = Math.sin(this.face), c = Math.cos(this.face), k = front ? 2.4 : 5; this.tvX += (nx * s + nz * c) * k; this.tvZ -= (nx * c - nz * s) * k;
    if (this.hp <= 0) { this.set('die', 2.4); this.side = nx * c - nz * s > 0 ? -1 : 1; this.lane.visible = false; }
    return { dmg, front, dead: this.hp <= 0 };
  }
  reach(w) {   // how far a charge will really go before a wall, pillar or brazier stops it
    const sx = Math.sin(this.face), sz = Math.cos(this.face), max = SHELL.charge * SHELL.chargeFor; for (let d = 0.1; d < max; d += 0.1) if (w.blocked(this.x + sx * d, this.z + sz * d, this.r)) return d; return max;
  }
  step(dt, w) {
    this.w = w;
    if (!this.on) return; const { P } = w, dx = P.x - this.x, dz = P.z - this.z, d = Math.hypot(dx, dz) || 1, want = Math.atan2(dx, dz), off = turnTo(want, this.face); this.age += dt; this.st -= dt; this.cd -= dt; this.bite -= dt; this.hitT -= dt;
    let go = 0; const s = this.state;
    if (s === 'die') { if (this.st <= 0) this.gone(); if (Math.random() < 0.25 && this.st < 0.9) w.puff(this.x, this.z, 0, 0, 1); }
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
    if (s === 'die') { const u = 2.4 - this.st, a = soft(u / 0.55), rock = calm ? 0 : Math.exp(-u * 1.9) * Math.sin(u * 9) * 0.35; roll = this.side * (PI * 0.93 * a + (u > 0.5 ? rock : 0)); y = Math.sin(a * PI) * 0.35 + 0.04 * a; const tw = calm ? 0 : Math.exp(-u * 1.6) * Math.sin(u * 24) * 0.35; L[0] = -0.7 * a + tw; L[1] = -0.5 * a - tw; L[2] = 0.7 * a + tw; L[3] = 0.5 * a - tw; hp = -0.45 * a; hy = 0; tail = 0; rate = 40; eye = 1 - a; }
    const kick = 90, damp = 9; this.tvX += (-this.tipX * kick - this.tvX * damp) * dt; this.tvZ += (-this.tipZ * kick - this.tvZ * damp) * dt; this.tipX = clamp(this.tipX + this.tvX * dt, -0.5, 0.5); this.tipZ = clamp(this.tipZ + this.tvZ * dt, -0.5, 0.5);
    const up = s === 'rise' ? -1.25 * (1 - soft(q * 1.1)) : 0, b = e('back', back, rate); this.root.visible = true; this.root.position.set(this.x + Math.sin(this.face) * b, up, this.z + Math.cos(this.face) * b); this.root.rotation.y = this.face;
    this.bod.position.y = 0.5 + e('y', y, rate); this.bod.rotation.set(e('pitch', pitch, rate) + this.tipX, 0, e('roll', roll, rate) + this.tipZ);
    this.head.rotation.set(e('hp', hp, rate), e('hy', hy, rate), e('hr', hr, rate)); this.head.position.z = 0.52 + e('hz', hz, rate); this.tail.rotation.set(-0.1, e('tail', tail, 8), 0);
    this.legs.forEach((l, i) => { const sd = i % 2 ? -1 : 1; l.rotation.set(e('l' + i, L[i], rate), 0, sd * e('o' + i, O[i], rate)); l.position.y = 0.42 + (s === 'die' ? 0 : -y); });   // feet stay down while the body moves
    if (s === 'die' && !this.popped && 2.4 - this.st > 0.85 && this.w && this.w.fx) { this.popped = true; this.w.puff(this.x, this.z, 0, 0, 4); this.w.fx.wisp(this.x, 0.6, this.z, 3); if (this.w.gore) this.w.gore.pool(this.x, this.z, 'shell', 2.2); }
    this.root.scale.setScalar(s === 'die' ? 1 - Math.min(1, Math.max(0, (2.4 - this.st - 1.7) / 0.65)) ** 2 * 0.999 : 1);   /* it collapses, lies there, then the floor takes it */   // a dead one shrinks away into dust instead of sinking
    if (s !== 'rise') {   // lift it so that its lowest point rests on the floor
      this.root.position.y = 0; this.root.updateMatrixWorld(true); let low = 0; const dip = (pts, o) => { for (const q of pts) low = Math.min(low, V0.copy(q).applyMatrix4(o.matrixWorld).y); };
      for (const l of this.legs) dip(FEET, l); dip(HULL, this.shell); dip(FACE, this.head); this.root.position.y = -low * 1.5 + (s === 'die' ? 0.07 * soft((2.4 - this.st) / 0.5) : 0);
    }
    this.flash = Math.max(0, this.flash - dt * 7); this.m.emissive.setRGB(1, 0.86, 0.66).multiplyScalar(this.flash * 0.16); this.eyeM.color.setRGB(1, 0.1, 0.04).multiplyScalar(e('eye', eye, 14) * 0.9); this.m.userData.wound.value = s === 'die' ? Math.min(this.m.userData.wound.value, 0.3) : 0.12 + 0.53 * (1 - clamp(this.hp / (this.top || SHELL.hp), 0, 1));
    const st = this.stars; st.visible = s === 'stun' && this.slam; if (st.visible) { st.position.set(0, 1.25, 0.45); st.rotation.y = t * 4; for (const c of st.children) c.rotation.y = t * 3; }
    const L0 = this.lane; L0.visible = s === 'wind'; if (L0.visible) { L0.position.set(this.x, 0, this.z); L0.rotation.y = this.face; const long = this.long + this.r, f = soft(q); this.laneT.forEach((o, i) => { const l = Math.max(0.05, long * (i ? f : 1)); o.scale.set(this.r * 2, l, 1); o.position.z = l / 2; o.scale.y = -l; o.material.map.repeat.y = l / 1.1; }); }
    const B = this.bar; B.visible = this.seen && s !== 'die'; if (B.visible) { B.position.set(this.x, 1.62, this.z); B.quaternion.copy(cam.quaternion); const f = clamp(e('bar', this.hp / (this.top || SHELL.hp), 14), 0.001, 1); this.bars[1].scale.x = 1.08 * f; this.bars[1].position.x = -0.54 * (1 - f); }
  }
}
