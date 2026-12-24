/* The Bellwright: a walking bell with a skull's face. Three tolls roll out as rings (dash through, or stand in the gap between them and walk out),
   a chain shoots out of his mouth along a warned line and drags you in, and then he slams the floor around himself.
   Rules are in step(), movement of the parts is in pose(). His shape is in bellwright.js. */
import * as T from './three.module.min.js';
import { grim } from './gore.js';
import { bellShapes, throwChain, EYES } from './bellwright.js';
import { SKIN } from './bellwright-skin.js';
import { picture } from './sculpt.js';
import { Mob } from './monsters2.js';
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

export const BELL = { r: 1, hp: 1700, walk: 1.3, tolls: 3, tollGap: 0.6, ringGo: 4.2, ringHit: 10, chainWarn: 0.95, chainLen: 9.5, chainHit: 8, pull: 15, slamWarn: 0.9, reach: 2.7, slamHit: 16, rest: 1.4 };
let kit = null, ringGeo = null;
/* red cracks that creep over the bronze as he loses life: jagged cell edges, wrapped round the bell */
function cracked(m, crack, heat) {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey(); m.customProgramCacheKey = () => key + 'crack';
  m.onBeforeCompile = (sh, r) => { base(sh, r); sh.uniforms.uCrack = crack; sh.uniforms.uHeat = heat;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCrack; varying float vCrack;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCrack = aCrack;');
    sh.fragmentShader = sh.fragmentShader.replace('varying vec3 vGp;', 'varying vec3 vGp; varying float vCrack; uniform float uCrack, uHeat;').replace('void main() {', `vec2 crk() {
  if (vCrack < 0.01) return vec2(0.0);
  float w1 = gN(vGp * 9.0), w2 = gN(vGp * 9.0 + 31.0); vec2 p = vec2(atan(vGp.x, vGp.z) * 1.43240, vGp.y * 2.7) + vec2(w1 - 0.5, w2 - 0.5) * 0.42, i = floor(p), f = p - i; float a = 9.0, b = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), c = i + g; float k = mod(c.x + 18.0, 9.0); vec2 o = g + 0.15 + 0.7 * vec2(gH(vec3(k, c.y, 1.0)), gH(vec3(k, c.y, 2.0))) - f; float d = length(o); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
  float e = b - a, on = smoothstep(0.86 - uCrack * 0.8, 0.96 - uCrack * 0.8, gN(vGp * 2.3 + 5.0) * 0.8 + 0.2 * w1 + 0.1) * vCrack, w = 0.03 + 0.075 * uCrack * w2;
  return vec2(1.0 - smoothstep(w * 0.45, w, e), 1.0 - smoothstep(0.0, 0.26, e)) * on; }
void main() {
vec2 ck = crk();`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uHeat * (vec3(6.5, 1.25, 0.16) * ck.x + vec3(0.95, 0.05, 0.01) * ck.y * ck.y);').replace('#include <roughnessmap_fragment>', 'diffuseColor.rgb *= 1.0 - 0.85 * ck.x;\n#include <roughnessmap_fragment>'); };
  return m;
}
export class Bellwright extends Mob {
  constructor(scene, calm) {
    super(scene, calm, BELL, 2.9, 0.45); const k = kit = kit || { shape: bellShapes(), map: picture(SKIN), chain: throwChain() }, S = k.shape; this.boss = true; this.name = 'The Bellwright'; this.push = 0.03; this.glow = 0.04;
    this.crack = { value: 0 }; this.heat = { value: 1 };
    this.m = cracked(grim(new T.MeshStandardMaterial({ vertexColors: true, map: k.map, bumpMap: k.map, bumpScale: 3, roughness: 0.62, metalness: 0.3, side: T.DoubleSide, emissive: 0x000000 }), 1.12, true), this.crack, this.heat);
    const put = (n, up, from = [0, 0, 0], mt) => { const p = S.pivot(n), o = this.part(S[n], up, p[0] - from[0], p[1] - from[1], p[2] - from[2], mt); o.rotation.order = 'YXZ'; return o; };
    put('body', this.bod); this.throat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }); put('glow', this.bod, undefined, this.throat); this.jaw = put('jaw', this.bod); this.clap = put('clap', this.bod);
    this.chains = [put('chainA', this.bod), put('chainB', this.bod)]; this.arms = ['L', 'R'].map(e => put('arm' + e, this.bod)); this.fores = ['L', 'R'].map((e, i) => put('fore' + e, this.arms[i], S.pivot('arm' + e)));
    this.eyeM = new T.MeshBasicMaterial({ color: 0xff3010, toneMapped: false }); for (const x of [1, -1]) { const o = this.part(this.kit.eye, this.bod, x * EYES[0], EYES[1], EYES[2], this.eyeM); o.scale.set(0.05, 0.026, 0.02); o.rotation.z = x * 0.3; }
    ringGeo = ringGeo || new T.RingGeometry(0.93, 1, 56);
    this.rings = [0, 1, 2, 3].map(() => { const q = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: 0x9ff0dc, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, side: T.DoubleSide })); q.rotation.x = -PI / 2; q.renderOrder = 3; q.visible = false; scene.add(q); return { q, r: 0, on: false }; });
    this.path = this.lane(0x8fe8d8); this.ring = this.disc(0x9ff0dc, 0xd8fff4);
    this.chain = new T.Mesh(k.chain.clone(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.4, emissive: 0x5a1206 })); this.chain.userData = k.chain.userData; this.chain.frustumCulled = false; this.chain.visible = false; scene.add(this.chain);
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
    else if (s === 'toll') { if (this.st <= 0) { const o = this.rings.find(q => !q.on); if (o) { o.on = true; o.r = 1; o.x = this.x; o.z = this.z; o.hit = false; } w.slam(this.x, this.z); if (w.toll) w.toll(this); if (--this.left > 0) this.set('toll', BELL.tollGap); else { this.set('walk', 0); this.cd = mad ? 1.2 : 2; } } }
    else if (s === 'aim') { if (this.q() < 0.65) this.face += clamp(off, -3 * dt, 3 * dt); if (this.st <= 0) {   // the chain flies out along the line
        const along = (P.x - this.x) * Math.sin(this.face) + (P.z - this.z) * Math.cos(this.face), side = Math.abs((P.x - this.x) * Math.cos(this.face) - (P.z - this.z) * Math.sin(this.face));
        this.caught = along > 0 && along < BELL.chainLen && side < 0.6 && w.hurt(BELL.chainHit, this.x, this.z, -2); this.set('chain', 0.6); } }
    else if (s === 'chain') { if (this.caught && !P.down && d > 2.1) { const k = Math.min(1, 14 * dt / d), nx = P.x + (this.x - P.x) * k, nz = P.z + (this.z - P.z) * k; if (!w.blocked(nx, nz, 0.34)) { P.x = nx; P.z = nz; P.vx = P.vz = 0; } }   // dragged in along the chain, never through a pillar
      if (this.st <= 0) this.set('lift', BELL.slamWarn * (this.caught ? 1 : 0.8)); }
    else if (s === 'lift') { if (this.st <= 0) { this.set('slam', 0.5); w.slam(this.x, this.z); if (w.toll) w.toll(this); w.cloud(this.x, this.z, BELL.reach, 0x9ff0dc); if (d < BELL.reach) w.hurt(BELL.slamHit, this.x, this.z, 9); } }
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
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, e = (n, to, r) => this.e(n, to, r, dt), calm = this.calm, die = s === 'die', u = die ? this.st0 - this.st : 0, go = clamp(this.v / BELL.walk, 0, 1);
    /* walking, he swings from side to side like a rung bell and hops a little at each end of the swing */
    const sway = Math.sin(t * 3.4), hop = Math.abs(Math.cos(t * 3.4));
    let y = 0.1 + (calm ? 0 : 0.03 + go * 0.09 * (1 - hop)), tilt = calm ? 0 : mix(Math.sin(t * 1.6) * 0.04, sway * 0.15, go), pitch = calm ? 0 : 0.05 * go * Math.sin(t * 6.8), yaw = calm ? 0 : go * 0.12 * Math.cos(t * 3.4), swing = -tilt * 3.2, sy = 1, arm = calm ? 0 : -0.1 * go * sway, bend = 0.3, out = 0.06, jaw = calm ? 0.05 : 0.07 + 0.06 * Math.sin(t * 2.1) + 0.05 * go * hop, heat = 1 + (calm ? 0 : 0.15 * Math.sin(t * 2.6)), eye = 1, rate = 10, rattle = calm ? 0 : 0.25 * go;
    if (s === 'rise') { sy = 0.05 + 0.95 * soft(q * 1.15); rate = 60; }
    if (s === 'toll') { const a = Math.sin(q * PI), sd = this.left % 2 ? 1 : -1; tilt = a * 0.34 * sd; y += 0.05 * a; swing = -tilt * 3; eye = 1.6; rate = 26; jaw = 0.12 + 0.42 * soft(q * 1.3 - 0.2); heat = 1.2 + 1.1 * q; out = 0.3 * a; arm = 0.25 * a; rattle = 0.8; }
    if (s === 'aim') { arm = 0.75 * soft(q * 2); bend = 0.9; out = 0.35 * soft(q * 2); pitch = -0.16 * soft(q * 1.6); eye = 1 + q; jaw = 0.12 + 0.45 * soft(q * 1.4); heat = 1 + 1.6 * q; rattle = 0.3 + 0.9 * q; }
    if (s === 'chain') { arm = 0.35; out = 0.45; pitch = 0.2; jaw = 0.62; heat = 2.4; rate = 20; rattle = 1; }
    if (s === 'lift') { y = 0.1 + 0.9 * soft(q); eye = 1.8; rate = 16; arm = 1.9 * soft(q * 1.4); bend = 0.5; out = 0.3; jaw = 0.5 * soft(q * 1.5); heat = 1 + 1.4 * q; pitch = -0.12 * q; swing = calm ? 0 : Math.sin(t * 9) * 0.3; rattle = 0.4 + 0.5 * q; }
    if (s === 'slam') { y = -0.03; sy = 0.88 + 0.12 * soft(q * 1.4 - 0.3); rate = 50; arm = 0.55; bend = 0.2; out = 0.5; jaw = 0.1; heat = 2.6 - 1.4 * q; rattle = 1.4 * (1 - q); }
    if (s === 'rest') { const w = 1 - q; tilt = 0.1 + (calm ? 0 : 0.12 * w * Math.sin(t * 7)); swing = -tilt * 2; eye = 0.4; y = 0.02; jaw = 0.3; heat = 0.55; arm = 0.1; bend = 0.5; out = 0.12; rattle = 0.3 * w; }
    if (die) { const k = clamp(u / 0.62, 0, 1), over = u > 0.62 ? 0.09 * Math.max(0, 1 - (u - 0.62) / 0.3) * Math.abs(Math.sin((u - 0.62) * 11)) : 0; tilt = 1.3 * k * k * (3 - 2 * k) - over; pitch = -0.1 * k; yaw = 0; y = 0; eye = 1 - k; rate = 40; jaw = mix(0.2, 0.55, k); heat = mix(1.6, 0.16, soft(u / 1.3)); arm = 0.5 * k; bend = 0.5; out = 0.2; swing = -0.5 * k; rattle = 0; }   /* he rocks over onto his side, and the fire inside goes down to embers */
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; this.bod.position.y = e('y', y, rate); this.bod.rotation.set(e('pitch', pitch, rate), e('yaw', yaw, rate), e('tilt', tilt, rate)); { const h = e('sy', sy, rate), w = s === 'slam' ? 1 + (1 - h) * 0.5 : 1; this.bod.scale.set(w, h, w); }
    this.clap.rotation.z = e('swing', swing, 14); this.jaw.rotation.x = e('jaw', jaw, 18) * 0.62;
    const A = e('arm', arm, 14), O = e('out', out, 12), B = e('bend', bend, 12); this.arms.forEach((o, i) => { const sd = i ? -1 : 1, k = die ? soft((u - (i ? 0.05 : 0.35)) / 0.5) : 0; o.rotation.set(mix(-A - (calm ? 0 : sd * 0.12 * go * sway), i ? -1.75 : -0.5, k), k * (i ? 0.1 : -0.35), mix(sd * O, 0, k));   /* fallen, one arm lies out in front of him and the other drops across him */ this.fores[i].rotation.set(-B, 0, -sd * O * 0.35); });
    { const r = e('rattle', rattle, 10); this.chains.forEach((o, i) => { const a = t * 31 + i * 2.1; o.position.y = Math.abs(Math.sin(a)) * 0.022 * r; o.rotation.set(Math.sin(a * 0.83) * 0.016 * r, Math.sin(t * 3.4 + i * 3) * 0.05 * Math.min(1, r), Math.cos(a * 0.71) * 0.016 * r); }); }
    { const h = e('heat', heat, 14), lost = clamp(1 - Math.max(0, this.hp) / (this.top || BELL.hp), 0, 1); this.throat.color.setScalar(0.62 * h); this.crack.value = e('crack', lost, 5); this.heat.value = (0.55 + 0.45 * h) * (die ? soft(1.05 - u / 1.5) * 0.85 + 0.15 : 1); }
    this.eyeM.color.setRGB(1, 0.1, 0.04).multiplyScalar(0.5 + 0.9 * e('eye', eye, 12));
    for (const o of this.rings) { o.q.visible = o.on; if (o.on) { o.q.position.set(o.x, 0.05, o.z); o.q.scale.setScalar(o.r); o.q.material.opacity = clamp((14 - o.r) / 3, 0, 0.85); } }
    this.showLane(this.path, s === 'aim', 1.2, BELL.chainLen, q);
    const ch = s === 'chain'; this.chain.visible = ch; if (ch) { const P = this.lastP, D = this.chain.userData, len = this.caught && P ? Math.max(0.5, Math.hypot(P.x - this.x, P.z - this.z)) : BELL.chainLen * (1 - q); this.chain.geometry.setDrawRange(0, clamp(Math.ceil(len / D.pitch), 1, D.n) * D.each); this.chain.rotation.set(0.02, this.face, Math.sin(t * 40) * 0.3, 'YXZ'); this.chain.position.set(this.x, 1.32, this.z); }
    this.showDisc(this.ring, s === 'lift', this.x, this.z, BELL.reach, q);
    this.end(dt, cam); this.m.userData.wound.value = Math.min(0.34, this.m.userData.wound.value);   /* bronze does not bleed: a few splashes, and the cracks tell how hurt he is */ this.bar.visible = false; this.root.scale.multiplyScalar(1.25);
  }
}
