/* The Pale Astronomer: a robed scholar with iron rings behind his skull and a hole full of stars in his forehead, shaped in astronomer.js.
   Starlight falls everywhere except the bright SAFE circles. Lines of falling stars. Calls Twinwicks. The rings spin up, and the hole and the cracks brighten, before each attack.
   At half his life his rings tear loose: he throws them rolling across the ring and they come back; he calls star after star; and the safe circle no longer stands still.
   Rules are in step(), movement of the parts is in pose(). */
import * as T from './three.module.min.js';
import { grim } from './gore.js';
import { picture } from './sculpt.js';
import { Guardian } from './guardian.js';
import { SKINS, wear } from './skins.js';
import { place, strip, cracks } from './bodies.js';
import { astroShapes, HOLE, EYES } from './astronomer.js';
import { SKIN } from './astronomer-skin.js';
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const freePoint = (w, x, z) => !w.blocked(x, z, 0.8) && !(Math.abs(x) > 8 && Math.abs(z) > 5);

export const ASTRO = { r: 0.75, hp: 2700, walk: 1.2, safeR: 1.9, fallWarn: 2.3, fallHit: 14, starR: 0.9, starWarn: 0.7, starGap: 0.25, starHit: 9,
  aim: 1.05, wheelGo: 10.5, wheelFar: 10.5, wheelW: 0.6, wheelHit: 11, fan: 0.5, watch: 1.7, roam: 5, roamGo: 1.9, roamHit: 7, volley: 0.62, rest: 1.6 };
/* white cracks: the ones painted in his robe are found by their colour and lit; new ones open as he loses life. Light runs up them in slow waves */
function cracked(m, U) {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey(); m.customProgramCacheKey = () => key + 'starcrack';
  m.onBeforeCompile = (sh, r) => { base(sh, r); Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCrack; varying float vCrack;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCrack = aCrack;');
    sh.fragmentShader = sh.fragmentShader.replace('varying vec3 vGp;', 'varying vec3 vGp; varying float vCrack; uniform float uCrack, uHeat, uT;').replace('void main() {', `vec2 crk() {
  if (vCrack < 0.01) return vec2(0.0);
  float w1 = gN(vGp * 8.0), w2 = gN(vGp * 8.0 + 31.0); vec2 p = vec2(atan(vGp.x, vGp.z) * 1.43240, vGp.y * 2.3) + vec2(w1 - 0.5, w2 - 0.5) * 0.5, i = floor(p), f = p - i; float a = 9.0, b = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), c = i + g; float k = mod(c.x + 18.0, 9.0); vec2 o = g + 0.15 + 0.7 * vec2(gH(vec3(k, c.y, 1.0)), gH(vec3(k, c.y, 2.0))) - f; float d = length(o); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
  float e = b - a, on = smoothstep(0.8 - uCrack * 0.62, 0.92 - uCrack * 0.62, gN(vGp * 2.6 + 5.0) * 0.8 + 0.2 * w1) * vCrack, w = 0.022 + 0.04 * w2 * (0.5 + uCrack);
  return vec2(1.0 - smoothstep(w * 0.35, w, e), 1.0 - smoothstep(0.0, 0.2, e)) * on; }
float gLit = 0.0;
void main() {
vec2 ck = crk();`).replace('#include <map_fragment>', '#include <map_fragment>\ngLit = vCrack * smoothstep(0.24, 0.55, diffuseColor.g) * smoothstep(0.02, 0.12, diffuseColor.b - diffuseColor.r);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ float wave = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uT * 2.2 - vGp.y * 4.0 + vGp.x * 2.0), 2.0); totalEmissiveRadiance += uHeat * wave * (vec3(1.5, 2.1, 3.0) * max(gLit, ck.x) + vec3(0.05, 0.12, 0.34) * ck.y * ck.y); }`); };
  return m;
}
/* the hole: a round window with stars lying at three depths behind it, so it looks deeper than his head */
const SKY = `varying vec2 p; varying vec3 e; uniform float t, F;
float h(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5);}
float n(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float r=length(p);vec2 s=e.xy/max(.35,abs(e.z));vec3 c=vec3(.004,.007,.03);
for(int i=0;i<3;i++){float k=float(i),d=.5+k*.8;vec2 q=(p-s*d)*(1.+k*.35);float a=t*(.05+.25*F)*(1.+k*.4);q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;
c+=vec3(.05,.14,.5)*pow(n(q*2.2+k*7.),3.)*(.6+1.4*F);vec2 g=q*(3.5+k*1.5),j=floor(g);float b=h(j+k*19.);vec2 o=fract(g)-.5-.5*(vec2(h(j+3.),h(j+8.))-.5);c+=step(.45,b)*vec3(.75,.88,1.)*smoothstep(.16,.0,length(o))*(.6+.4*sin(t*3.+b*40.))*(1.+1.5*F);}
float m=length(p-s*.35);c+=vec3(.5,.75,1.)*(.035/(m*m+.03))*(.25+1.5*F);
c*=1.-smoothstep(.72,1.,r)*(1.-.4*F);gl_FragColor=vec4(c*mix(.75,1.5,F),1.);
#include <colorspace_fragment>
}`;
let kit = null;
function make() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [s, a] of [[0, 1], [0.12, 0.55], [0.35, 0.2], [0.65, 0.05], [1, 0]]) q.addColorStop(s, `rgba(255,255,255,${a})`); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  return { shape: astroShapes(), map: picture(SKIN), glow: new T.CanvasTexture(c), hole: new T.CircleGeometry(1, 36) };
}
export class PaleAstronomer extends Guardian {
  constructor(scene, calm) {
    super(scene, calm, ASTRO, 3.0, 0.6); const k = kit = kit || make(), S = k.shape; this.boss = true; this.name = 'The Pale Astronomer'; this.push = 0.03; this.glow = 0.05;
    this.U = { uCrack: { value: 0 }, uHeat: { value: 1 }, uT: { value: 0 } };
    this.m = cracked(grim(new T.MeshStandardMaterial({ vertexColors: true, map: k.map, bumpMap: k.map, bumpScale: 3, roughness: 0.72, side: T.DoubleSide, emissive: 0x000000 }), 1.12, true), this.U);
    this.iron = new T.MeshStandardMaterial({ vertexColors: true, map: k.map, roughness: 0.5, metalness: 0.25, side: T.DoubleSide, emissive: 0x6fa4ff, emissiveIntensity: 0 });
    const joint = (n, up, base, mt = this.m) => { const o = new T.Group(), q = S.pivot(n); o.position.set(q[0] - base[0], q[1] - base[1], q[2] - base[2]); o.home = o.position.clone(); o.base = q; const b = this.part(S[n], o, 0, 0, 0, mt); b.castShadow = b.receiveShadow = true; up.add(o); return o; }, O = [0, 0, 0];
    this.skirt = joint('skirt', this.bod, O); this.skin = this.skirt.children[0]; this.trunk = joint('trunk', this.bod, O); this.trunk.rotation.order = 'YXZ'; const B = this.trunk.base;
    this.head = joint('head', this.trunk, B); this.jaw = joint('jaw', this.head, this.head.base); this.sl = [joint('sleeveL', this.trunk, B), joint('sleeveR', this.trunk, B)]; this.hand = joint('hand', this.sl[1], this.sl[1].base); this.fing = joint('fingers', this.hand, this.hand.base);
    [this.dial, this.inner, this.cage] = ['dial', 'inner', 'cage'].map(n => { const o = joint(n, this.trunk, B, this.iron), s = new T.Group(); o.rotation.order = 'XYZ'; s.add(o.children[0]); o.add(s); o.spin = s; return o; });   /* the group leans, what is inside it spins */
    this.skyM = new T.ShaderMaterial({ uniforms: { t: { value: 0 }, F: { value: 0 } }, vertexShader: 'varying vec2 p; varying vec3 e; void main(){p=position.xy;vec4 m=modelViewMatrix*vec4(position,1.);vec3 X=normalize(modelViewMatrix[0].xyz),Y=normalize(modelViewMatrix[1].xyz),Z=normalize(modelViewMatrix[2].xyz),d=normalize(-m.xyz);e=vec3(dot(d,X),dot(d,Y),dot(d,Z));gl_Position=projectionMatrix*m;}', fragmentShader: SKY, toneMapped: false });
    this.hole = this.part(k.hole, this.head, HOLE.at[0], HOLE.at[1], HOLE.at[2] - 0.008, this.skyM); this.hole.scale.setScalar(HOLE.r); this.hole.rotation.x = HOLE.tilt;
    this.halo = new T.Sprite(new T.SpriteMaterial({ map: k.glow, color: 0x8ab8ff, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); this.halo.position.set(HOLE.at[0], HOLE.at[1], HOLE.at[2] + 0.05); this.head.add(this.halo);
    this.eyeM = new T.MeshBasicMaterial({ color: 0x000000, toneMapped: false }); for (const x of [1, -1]) this.part(this.kit.eye, this.head, x * EYES[0], EYES[1], EYES[2], this.eyeM).scale.setScalar(0.011);
    this.sky = this.disc(0x8090d0, 0x8090d0); this.safe = [0, 1].map(() => { const d = this.disc(0xfff2b0, 0xffffff); d.q.forEach((q, i) => { q.renderOrder = 5 + i; q.position.y = 0.06 + i * 0.012; }); return { d, x: 0, z: 0 }; });
    this.stars = Array.from({ length: 12 }, () => ({ d: this.disc(0xfff2b0, 0xffe080), t: 0, x: 0, z: 0 }));
    this.halves({ title: 'The Pale Astronomer, Eclipsed', veins: 0x6fb0ff, brood: 'twin', says: ['The iron rings are tearing out of his back!', 'His rings roll out and come back. When the bright circle moves, walk with it.'] });
    { S.dial.computeBoundingBox(); const b = S.dial.boundingBox; this.wheelR = (b.max.y - b.min.y) / 2 * 1.9; } this.wheelM = this.iron.clone(); this.wheelM.emissiveIntensity = 0.25; this.wheels = [0, 1, 2].map(() => { const o = new T.Group(), m = new T.Mesh(S.dial, this.wheelM); m.scale.setScalar(1.9); m.castShadow = true; o.add(m); o.m = m; o.visible = false; scene.add(o); return { o, L: this.lane(0x8ab8ff), a: 0, t: 0, on: false }; });
    this.wants = SKINS.astro; this.reskin();
  }
  /* his sculpted body. The iron rings stay the ones he has always had, because they spin, lean and roll away; the hole in his brow keeps its stars. His sleeves lie over each other, so the forearms are one joint between the two arms */
  fit(H, B) {
    const iron = new Set([this.dial, this.inner, this.cage].map(o => o.spin.children[0])), was = this.trunk.base, now = H.piv.trunk; strip(this, o => iron.has(o) || o === this.hole);
    place(this.skirt, H, 'skirt'); place(this.trunk, H, 'trunk'); place(this.head, H, 'head', 'trunk'); place(this.jaw, H, 'jaw', 'head'); this.sl.forEach((o, i) => place(o, H, i ? 'armR' : 'armL', 'trunk'));
    for (const o of [this.dial, this.inner, this.cage]) { o.position.set(o.home.x + was[0] - now[0], o.home.y + was[1] - now[1] + 0.02, o.home.z + was[2] - now[2] + 0.07); o.home.copy(o.position); }
    const fold = place(new T.Group(), H, 'fold', 'trunk'), up = fold.updateMatrix; this.trunk.add(fold); fold.updateMatrix = () => { const [a, b] = this.sl; fold.rotation.set((a.rotation.x + b.rotation.x) / 2 - 0.35 * Math.max(0, a.rotation.z - b.rotation.z), 0, (a.rotation.z + b.rotation.z) / 2); up.call(fold); };
    const at = [0, 1.757 * 1.325 - H.piv.head[1], 0.176 * 1.325 - H.piv.head[2]]; this.hole.position.set(...at); this.hole.scale.setScalar(0.043); this.hole.rotation.x = -0.12; this.halo.position.set(at[0], at[1], at[2] + 0.07);
    const M = [0, 0, 0], h = place(new T.Group(), H, 'hem', 'skirt'), hu = h.updateMatrix; this.skin = { morphTargetInfluences: M }; this.skirt.add(h); h.updateMatrix = () => { h.rotation.set(0.24 * M[1], 0, 0.22 * M[0]); h.scale.set(1 + 0.07 * M[2], 1, 1 + 0.07 * M[2]); hu.call(h); };
    cracks(B, H, ['skirt', 'hem', 'trunk', 'armL', 'armR']); wear(this, B, { skirt: this.skirt, hem: h, trunk: this.trunk, head: this.head, jaw: this.jaw, armL: this.sl[0], armR: this.sl[1], fold }, this.eyeM.color);
  }
  bursts(w) { if (w.fx) { w.fx.flash(this.x, 2.8, this.z, 0x9fc8ff, 5, 0.35); w.fx.ring(this.x, this.z, 3, 0x9fc8ff, 0.4); } }
  /* a line of falling stars from him through the hero */
  volley(P, d, n) { const dx = (P.x - this.x) / d, dz = (P.z - this.z) / d, free = this.stars.filter(o => o.t <= 0); for (let i = 0; i < n && i < free.length; i++) { const o = free[i], r = Math.max(1.6, d - (n - 2 - i) * 1.7); o.x = this.x + dx * r; o.z = this.z + dz * r; o.t = o.t0 = ASTRO.starWarn + i * ASTRO.starGap * 0.6; } }
  /* where a wheel is: out along its lane, a moment's stop, and back */
  wheelAt(t) { const T1 = ASTRO.wheelFar / ASTRO.wheelGo; return t < T1 ? t * ASTRO.wheelGo : t < T1 + 0.45 ? ASTRO.wheelFar : ASTRO.wheelFar - (t - T1 - 0.45) * ASTRO.wheelGo; }
  quiet() { if (this.wheels) for (const o of this.wheels) { o.on = false; o.o.visible = o.L.visible = false; } this.roamT = 0; this.fallT = 0; this.sky.visible = false; for (const o of this.safe) o.d.visible = false; for (const o of this.stars) { o.t = 0; o.d.visible = false; } }
  gone() { super.gone(); this.quiet(); }
  fell() { this.quiet(); }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.turn = 0; this.called = false; this.quiet(); }
  step(dt, w) {
    if (!this.on) return; const { P, d, off } = this.tick(dt, w), s = this.state, two = this.half === 2, mad = !two && this.hp < this.top * 0.62; let go = 0;
    if (w.calmDown) this.quiet();
    if (this.fallT > 0 && (this.fallT -= dt) <= 0) { w.slam(P.x, P.z); if (!this.safe.some(o => Math.hypot(P.x - o.x, P.z - o.z) < ASTRO.safeR)) w.hurt(ASTRO.fallHit, P.x, P.z + 0.1, 2); }
    for (const o of this.stars) if (o.t > 0 && (o.t -= dt) <= 0) { w.cloud(o.x, o.z, ASTRO.starR, 0xfff2b0); if (Math.hypot(P.x - o.x, P.z - o.z) < ASTRO.starR) w.hurt(ASTRO.starHit, o.x, o.z, 3); }
    for (const o of this.wheels) if (o.on) { o.t += dt; const r = this.wheelAt(o.t); if (r < 0.2 && o.t > 1) { o.on = false; continue; } const x = o.x + Math.sin(o.a) * r, z = o.z + Math.cos(o.a) * r, al = (P.x - x) * Math.sin(o.a) + (P.z - z) * Math.cos(o.a), sd = Math.abs((P.x - x) * Math.cos(o.a) - (P.z - z) * Math.sin(o.a)), leg = o.t > ASTRO.wheelFar / ASTRO.wheelGo + 0.2 ? 2 : 1; if (o.hit !== leg && sd < ASTRO.wheelW && Math.abs(al) < 0.75 && w.hurt(ASTRO.wheelHit, x, z, 7)) o.hit = leg; if (!this.calm && Math.random() < 0.25) w.puff(x, z, 0, 0, 1); }
    /* the circle that walks: it goes round him, never faster than you */
    if (this.roamT > 0) { this.roamT -= dt; const o = this.safe[0], on = this.roamT < ASTRO.roam; if (on) { for (let i = 0; i < 4; i++) { this.ra += 0.5 * dt * this.rd; const tx = clamp(this.x + Math.sin(this.ra) * 3.4, -8.6, 8.6), tz = clamp(this.z + Math.cos(this.ra) * 3.4, -5.6, 5.6); if (!freePoint(w, tx, tz)) continue; const dx = tx - o.x, dz = tz - o.z, l = Math.hypot(dx, dz) || 1, g = Math.min(l, ASTRO.roamGo * dt); o.x += dx / l * g; o.z += dz / l * g; break; } this.tickT -= dt; if (this.tickT <= 0) { this.tickT = 0.85; if (Math.hypot(P.x - o.x, P.z - o.z) > ASTRO.safeR) { w.slam(P.x, P.z); w.hurt(ASTRO.roamHit, P.x, P.z + 0.1, 1); } } } }
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (this.turning(dt, w, d)) { }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'aim') { if (this.q() < 0.6) { this.face += clamp(off, -3 * dt, 3 * dt); this.wheels.forEach((o, i) => o.a = this.face + (i - 1) * ASTRO.fan); } if (this.st <= 0) { for (const o of this.wheels) Object.assign(o, { on: true, t: 0, hit: 0, x: this.x, z: this.z }); w.slam(this.x, this.z); this.set('hold', ASTRO.wheelFar / ASTRO.wheelGo * 2 + 0.5); } }
    else if (s === 'hold') { this.vx = this.vz = 0; if (this.st <= 0) this.set('rest', ASTRO.rest); }
    else if (s === 'volley') { this.face += clamp(off, -3 * dt, 3 * dt); if ((this.vt -= dt) <= 0 && this.vs > 0) { this.vs--; this.vt = ASTRO.volley; this.volley(P, d, 3); } if (this.st <= 0) this.set('rest', ASTRO.rest); }
    else if (s === 'watch') { if (this.st <= 0) this.set('rest', ASTRO.rest - 0.5); }
    else if (s === 'rest') { if (this.st <= 0) { this.set('walk', 0); this.cd = 0.6; } }
    else if (s === 'cast') { if (this.st <= 0) { this.set('walk', 0); this.cd = mad ? 1.5 : 2.3; } }
    else {
      this.face += clamp(off, -2.2 * dt, 2.2 * dt); if (d > 3.4 && this.reel <= 0 && !w.calmDown) go = ASTRO.walk;
      if (!this.called && this.hp < this.top * 0.5) { this.called = true; for (const sd of [1, -1]) w.summon('twin', this.x + sd * 2.5, this.z + 1); w.tell('The Pale Astronomer calls its Twinwicks!'); }
      if (!w.calmDown && this.cd <= 0 && w.inView(this) && this.fallT <= 0 && this.stars.every(o => o.t <= 0)) {
        if (two) { const n = this.turn++ % 3; if (n === 0) this.set('aim', ASTRO.aim); else if (n === 1) { const o = this.safe[0]; this.ra = Math.atan2(P.x - this.x, P.z - this.z); this.rd = Math.random() < 0.5 ? 1 : -1; o.x = clamp(P.x, -8.6, 8.6); o.z = clamp(P.z, -5.6, 5.6); this.roamT = ASTRO.watch + ASTRO.roam; this.tickT = 0.3; this.set('watch', this.roamT); w.tell('Starlight is falling! Stay in the bright circle and walk with it.'); } else { this.vs = 3; this.vt = 0.35; this.set('volley', 0.35 + ASTRO.volley * 3); } return; }
        if (this.turn++ % 2 === 1) {   // starfall: one safe circle near you, one further off
          this.safe.forEach((o, i) => { let x = P.x, z = P.z; for (let n = 0; n < 30; n++) { const a = Math.random() * 6.3, r = i ? 4.5 + Math.random() * 3 : 2 + Math.random() * 1.5, tx = clamp(P.x + Math.sin(a) * r, -9, 9), tz = clamp(P.z + Math.cos(a) * r, -6, 6); if (freePoint(w, tx, tz)) { x = tx; z = tz; break; } } o.x = x; o.z = z; });
          this.fallT = ASTRO.fallWarn; w.tell('Starlight is falling! Stand in a bright circle.'); this.set('cast', ASTRO.fallWarn); }
        else { const dx = (P.x - this.x) / d, dz = (P.z - this.z) / d; this.stars.slice(0, 3).forEach((o, i) => { const r = Math.max(1.6, d - (2 - i) * 1.7); o.x = this.x + dx * r; o.z = this.z + dz * r; o.t = o.t0 = ASTRO.starWarn + i * ASTRO.starGap; }); this.set('cast', 0.8); } }
    }
    this.v += (go - this.v) * (1 - Math.exp(-6 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v);
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, e = (n, to, r) => this.e(n, to, r, dt), calm = this.calm, die = s === 'die', cast = s === 'cast', go = clamp(this.v / ASTRO.walk, 0, 1), fall = this.fallT > 0 && cast, u = this.st0 - this.st;
    /* power: idles low, climbs while he makes ready, is full as he casts */
    const ready = s === 'walk' && !(this.w && this.w.calmDown) && this.fallT <= 0 ? soft(1 - this.cd / 0.9) : 0, P = e('pow', die ? 0 : s === 'watch' || s === 'split' ? 1 : s === 'aim' || s === 'volley' ? 0.85 : s === 'rest' ? 0.1 : cast ? 0.75 + 0.25 * Math.sin(q * PI) : 0.7 * ready, cast ? 9 : 5), mad = this.hp < this.top * 0.4;
    let y = 0.06 + (calm ? 0 : Math.sin(t * 1.3) * 0.05), pitch = 0.1 * go, roll = calm ? 0 : 0.045 * Math.sin(t * 0.8), slide = calm ? 0 : 0.1 * Math.sin(t * 0.8 + 0.5), look = 0.06, jaw = 0.03, back = 0.4 * go, bill = calm ? 0.1 : 0.15 + 0.15 * Math.sin(t * 1.1), rate = 7, tw = calm ? 0 : 0.07 * Math.sin(t * 0.55), hug = 0;
    if (s === 'rise') { y = -2.9 * (1 - soft(q * 1.15)); rate = 60; pitch = 0.12 * (1 - q); roll = slide = 0; }
    if (cast && fall) { const k = soft(q * 3); y = 0.1 + 0.32 * k; pitch = -0.16 * k + 0.3 * soft((q - 0.88) / 0.1); look = -0.34 * k + 0.5 * soft((q - 0.88) / 0.1); jaw = 0.3 * k; bill = 1.0 + (calm ? 0 : 0.35 * Math.sin(t * 6)); hug = k; }   /* starfall: he floats up, leans back and shows the sky his forehead */
    else if (cast) { const k = Math.sin(soft(q * 1.2) * PI); pitch = -0.1 * soft(q * 4) + 0.34 * soft((q - 0.25) / 0.3) * (1 - soft((q - 0.75) / 0.25)); look = 0.16 * k; jaw = 0.22 * k; y = 0.12; back = 0.5 * k; bill = 0.6; rate = 13; hug = -0.6 * k; }   /* a line of stars: he bows his forehead at you */
    else if (s === 'walk') { pitch -= 0.07 * ready; look -= 0.1 * ready; }
    let wide = 0, big = 0; if (this.half === 2 && !die) { y += 0.28; bill += 0.35; back += 0.25; wide = 0.35; big = 1; }
    if (s === 'split') { const b = !this.did; pitch = b ? 0.38 * soft(q * 3) + (calm ? 0 : 0.03 * Math.sin(t * 27)) : -0.3; look = b ? 0.4 : -0.6; jaw = b ? 0.25 : 0.55; y = b ? 0.05 : 0.6 * Math.sin(Math.min(1, (q - 0.5) * 2) * PI) + 0.1; hug = b ? 1 : 0; wide = b ? 0 : 1; big = b ? 0.2 * q * 2 : 1.3; bill = b ? 0.3 : 1.6; rate = b ? 7 : 15; }
    if (s === 'aim') { const k = soft(q * 1.5); pitch = -0.24 * k; look = 0.15 * k; jaw = 0.25 * k; wide = 0.8 * k; big = 1 + 0.35 * k; rate = 12; }
    if (s === 'hold') { pitch = 0.22; wide = 0.9; jaw = 0.35; look = -0.1; rate = 14; }
    if (s === 'volley') { const k = Math.abs(Math.sin(this.st / ASTRO.volley * PI)); pitch = 0.3 * k; look = 0.12 * k; jaw = 0.3; wide = 0.5; rate = 16; }
    if (s === 'watch') { const k = soft(q * 5); y += 0.45 * k; pitch = -0.2 * k; look = -0.42 * k; jaw = 0.4 * k; wide = k; bill = 1.3 + (calm ? 0 : 0.3 * Math.sin(t * 5)); big = 1.35; }
    if (s === 'rest') { y = 0.02; pitch = 0.24; look = 0.36; jaw = 0.12; wide = 0.05; bill = 0.1; big = 0.8; rate = 6; }
    if (this.reel > 0 && s === 'walk') { pitch = -0.17; look = -0.2; roll = 0.09; jaw = 0.26; rate = 18; bill = 0.6; }
    const D = die ? soft(u / 0.6) : 0; if (die) { y = 0; pitch = 0; roll = 0; slide = 0; look = -0.25 * D; jaw = 0.34 * D; back = 0; bill = 0.2; tw = 0; }
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; const X = e('pitch', pitch, rate), Z = e('roll', roll, rate), yy = e('y', y, rate);
    this.bod.position.set(e('slide', slide, 5), yy, 0); this.bod.rotation.set(X * 0.35, 0, Z); this.bod.scale.set(1, 1, 1); this.trunk.rotation.set(X * 0.65, e('tw', tw, 5), -Z * 0.5);
    const shake = calm || die ? 0 : 0.012 * P * Math.sin(t * 41); this.head.rotation.set(e('look', look, rate) - X * 0.4, e('gaze', calm || die ? 0 : -tw * 1.2 + 0.05 * Math.sin(t * 0.9 + 1), 5) + shake, e('tip', die ? 0.35 * D : calm ? 0.05 : 0.1 * Math.sin(t * 0.63 + 2) * (1 - 0.7 * P), 4)); this.jaw.rotation.x = e('jaw', jaw, rate);
    /* arms stay folded: they only breathe, hug tighter, and the fingers drum */
    const H = e('hug', hug, 8), br = calm || die ? 0 : 0.02 * Math.sin(t * 1.3 + 0.6); for (const [i, o] of this.sl.entries()) { const k = i ? -1 : 1; o.rotation.set(-0.1 * H + br - 0.05 * X, 0, k * (0.025 + br * 0.6 + 0.05 * Math.max(0, H) + 0.03 * bill + 0.16 * e('wide', wide, 7))); }
    this.fing.rotation.set(0, calm || die ? 0 : 0.05 * Math.max(0, Math.sin(t * 5.2)) * step3(Math.sin(t * 0.7)) + 0.05 * Math.max(0, H), 0);
    /* rings: each turns at its own pace and leans its own way; power drives all three and opens them out */
    const w = die ? Math.max(0, 1 - u / 0.9) : 1, V = (calm ? 0.5 : 1) * w; if (this.half === 2 && !die) this.a4 = (this.a4 || 0) + dt * V * 0.8; this.a1 = (this.a1 || 0) + dt * V * (0.3 + 5.2 * P + (mad ? 0.25 : 0)); this.a2 = (this.a2 || 0) - dt * V * (0.5 + 8 * P); this.a3 = (this.a3 || 0) + dt * V * (0.42 + 6.5 * P); this.a4 = (this.a4 || 0) + dt * V * (0.8 + 4 * P);
    this.dial.spin.rotation.z = this.a1; this.inner.spin.rotation.z = this.a2; this.cage.spin.rotation.z = this.a3; const L = (0.05 + 0.1 * P) * w; this.dial.rotation.set(L * Math.sin(this.a4), L * Math.cos(this.a4), 0); const M2 = (0.2 + 0.22 * P) * w; this.inner.rotation.set(M2 * Math.cos(this.a4 * 0.8), M2 * Math.sin(this.a4 * 0.8), 0); this.cage.rotation.set(-L * 0.7 * Math.sin(this.a4), 0, 0);
    this.cage.position.z = this.cage.home.z - 0.05 * P; const crush = soft((u - 0.7) / 0.5); this.cage.scale.set(1 + 0.05 * P, 1 + 0.05 * P, die ? 1 - 0.88 * crush : 1 + 0.12 * P);   /* the hoops fold flat under him when he falls */
    /* torn loose in the second half, they stand wide round his head; while they roll they are not on his back */
    { const g = e('big', big, 6), out = this.wheels.some(o => o.on); for (const [o, k] of [[this.dial, 0.75], [this.inner, 0.5], [this.cage, 0.3]]) { if (o !== this.cage) o.scale.setScalar(1); o.scale.multiplyScalar(1 + k * g); if (!die) o.visible = !out || o === this.cage; } this.inner.rotation.x += 0.5 * g * Math.sin(this.a4 * 0.6); this.dial.rotation.y += 0.3 * g * Math.sin(this.a4 * 0.45); }
    /* cloth lags behind the body */
    const I = this.skin.morphTargetInfluences, turn = clamp(Math.atan2(Math.sin(this.face - (this.f0 ?? this.face)), Math.cos(this.face - (this.f0 ?? this.face))) / Math.max(dt, 0.004), -4, 4); this.f0 = this.face;
    I[0] = e('rs', die ? 0 : -0.2 * turn + (calm ? 0 : 0.55 * Math.sin(t * 0.8 - 0.7)) , 4); I[1] = e('rb', back + X * 0.9, 5); I[2] = e('rw', bill, 6);
    /* light: hole, halo, cracks and the marks on the rings rise together */
    const out = die ? 1 - soft((u - 0.2) / 0.9) : 1, tick = calm ? 0 : 0.06 * Math.sin(t * 2.2), lost = clamp(1 - Math.max(0, this.hp) / (this.top || ASTRO.hp), 0, 1); this.skyM.uniforms.t.value = calm ? t * 0.4 : t; this.skyM.uniforms.F.value = (0.22 + tick + 0.78 * P) * out; this.hole.visible = true;
    this.halo.material.opacity = (0.3 + tick + 0.3 * P) * out; this.halo.scale.setScalar(0.28 + 0.36 * P + (calm ? 0 : 0.05 * P * Math.sin(t * 23)));
    this.U.uT.value = calm ? t * 0.5 : t * (1 + 0.0); this.U.uCrack.value = e('crack', lost, 5); this.U.uHeat.value = (0.55 + 1.3 * P) * (die ? 0.12 + 0.88 * out : 1); this.iron.emissiveIntensity = 0.012 + 0.16 * P;
    const f = this.fallT > 0 ? 1 - this.fallT / ASTRO.fallWarn : 0; this.showDisc(this.sky, this.fallT > 0, 0, 0, 16, 1); if (this.fallT > 0) { this.sky.q[0].material.opacity = 0.12; this.sky.q[1].material.opacity = 0.08 + 0.4 * f * f; }
    if (this.roamT > 0) { const on = this.roamT < ASTRO.roam; this.showDisc(this.sky, true, 0, 0, 16, 1); this.sky.q[0].material.opacity = 0.12; this.sky.q[1].material.opacity = on ? 0.16 + 0.26 * Math.max(0, 1 - this.tickT / 0.85) ** 2 : 0.05 + 0.12 * (1 - (this.roamT - ASTRO.roam) / ASTRO.watch); }
    this.safe.forEach((o, i) => this.showDisc(o.d, this.fallT > 0 || this.roamT > 0 && !i, o.x, o.z, ASTRO.safeR, 1));
    for (const o of this.wheels) { o.L.visible = s === 'aim' || o.on; if (o.L.visible) { o.L.position.set(o.on ? o.x : this.x, 0, o.on ? o.z : this.z); o.L.rotation.y = o.a; o.L.q.forEach((m, k) => { const l = (ASTRO.wheelFar + 0.75) * (k && !o.on ? Math.max(0.02, q) : 1); m.material.opacity = o.on ? 0.16 : k ? 0.45 : 0.3; m.scale.set(ASTRO.wheelW * 2, l, 1); m.position.z = l / 2; }); } o.o.visible = o.on; if (o.on) { const r = this.wheelAt(o.t); o.o.position.set(o.x + Math.sin(o.a) * r, this.wheelR, o.z + Math.cos(o.a) * r); o.o.rotation.set(0, o.a - PI / 2, 0); o.o.m.rotation.z = -r / this.wheelR; } }
    this.glows(dt, 0.3);
    for (const o of this.stars) this.showDisc(o.d, o.t > 0, o.x, o.z, ASTRO.starR, 1 - o.t / (o.t0 || 1));
    this.end(dt, cam); this.m.userData.wound.value = Math.min(0.3, this.m.userData.wound.value);   /* the cracks tell how hurt he is */
    this.eyeM.color.setRGB(0.2, 0.09, 0.12).multiplyScalar(out);   /* small, cold eyes: the hole is what looks at you */ this.bar.visible = false; this.root.scale.multiplyScalar(1.28);
  }
}
const step3 = x => clamp((x - 0.2) * 4, 0, 1);
