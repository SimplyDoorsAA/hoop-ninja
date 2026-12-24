/* The Pale Astronomer: a robed scholar with iron rings behind his skull and a hole full of stars in his forehead, shaped in astronomer.js.
   Starlight falls everywhere except the bright SAFE circles. Lines of falling stars. Calls Twinwicks. The rings spin up, and the hole and the cracks brighten, before each attack.
   Rules are in step(), movement of the parts is in pose(). */
import * as T from './three.module.min.js';
import { grim } from './gore.js';
import { picture } from './sculpt.js';
import { Mob } from './monsters2.js';
import { astroShapes, HOLE, EYES } from './astronomer.js';
import { SKIN } from './astronomer-skin.js';
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const freePoint = (w, x, z) => !w.blocked(x, z, 0.8) && !(Math.abs(x) > 8 && Math.abs(z) > 5);

export const ASTRO = { r: 0.75, hp: 2700, walk: 1.2, safeR: 1.9, fallWarn: 2.3, fallHit: 14, starR: 0.9, starWarn: 0.7, starGap: 0.25, starHit: 9 };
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
export class PaleAstronomer extends Mob {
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
    this.stars = [0, 1, 2].map(() => ({ d: this.disc(0xfff2b0, 0xffe080), t: 0, x: 0, z: 0 }));
  }
  quiet() { this.fallT = 0; this.sky.visible = false; for (const o of this.safe) o.d.visible = false; for (const o of this.stars) { o.t = 0; o.d.visible = false; } }
  gone() { super.gone(); this.quiet(); }
  fell() { this.quiet(); }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.turn = 0; this.called = false; this.quiet(); }
  step(dt, w) {
    if (!this.on) return; const { P, d, off } = this.tick(dt, w), s = this.state, mad = this.hp < this.top * 0.4; let go = 0;
    if (w.calmDown) this.quiet();
    if (this.fallT > 0 && (this.fallT -= dt) <= 0) { w.slam(P.x, P.z); if (!this.safe.some(o => Math.hypot(P.x - o.x, P.z - o.z) < ASTRO.safeR)) w.hurt(ASTRO.fallHit, P.x, P.z + 0.1, 2); }
    for (const o of this.stars) if (o.t > 0 && (o.t -= dt) <= 0) { w.cloud(o.x, o.z, ASTRO.starR, 0xfff2b0); if (Math.hypot(P.x - o.x, P.z - o.z) < ASTRO.starR) w.hurt(ASTRO.starHit, o.x, o.z, 3); }
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'cast') { if (this.st <= 0) { this.set('walk', 0); this.cd = mad ? 1.5 : 2.3; } }
    else {
      this.face += clamp(off, -2.2 * dt, 2.2 * dt); if (d > 3.4 && this.reel <= 0 && !w.calmDown) go = ASTRO.walk;
      if (!this.called && this.hp < this.top * 0.5) { this.called = true; for (const sd of [1, -1]) w.summon('twin', this.x + sd * 2.5, this.z + 1); w.tell('The Pale Astronomer calls its Twinwicks!'); }
      if (!w.calmDown && this.cd <= 0 && w.inView(this) && this.fallT <= 0 && this.stars.every(o => o.t <= 0)) {
        if (this.turn++ % 2 === 1) {   // starfall: one safe circle near you, one further off
          this.safe.forEach((o, i) => { let x = P.x, z = P.z; for (let n = 0; n < 30; n++) { const a = Math.random() * 6.3, r = i ? 4.5 + Math.random() * 3 : 2 + Math.random() * 1.5, tx = clamp(P.x + Math.sin(a) * r, -9, 9), tz = clamp(P.z + Math.cos(a) * r, -6, 6); if (freePoint(w, tx, tz)) { x = tx; z = tz; break; } } o.x = x; o.z = z; });
          this.fallT = ASTRO.fallWarn; w.tell('Starlight is falling! Stand in a bright circle.'); this.set('cast', ASTRO.fallWarn); }
        else { const dx = (P.x - this.x) / d, dz = (P.z - this.z) / d; this.stars.forEach((o, i) => { const r = Math.max(1.6, d - (2 - i) * 1.7); o.x = this.x + dx * r; o.z = this.z + dz * r; o.t = o.t0 = ASTRO.starWarn + i * ASTRO.starGap; }); this.set('cast', 0.8); } }
    }
    this.v += (go - this.v) * (1 - Math.exp(-6 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v);
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, e = (n, to, r) => this.e(n, to, r, dt), calm = this.calm, die = s === 'die', cast = s === 'cast', go = clamp(this.v / ASTRO.walk, 0, 1), fall = this.fallT > 0 && cast, u = this.st0 - this.st;
    /* power: idles low, climbs while he makes ready, is full as he casts */
    const ready = s === 'walk' && !(this.w && this.w.calmDown) && this.fallT <= 0 ? soft(1 - this.cd / 0.9) : 0, P = e('pow', die ? 0 : cast ? 0.75 + 0.25 * Math.sin(q * PI) : 0.7 * ready, cast ? 9 : 5), mad = this.hp < this.top * 0.4;
    let y = 0.06 + (calm ? 0 : Math.sin(t * 1.3) * 0.05), pitch = 0.1 * go, roll = calm ? 0 : 0.045 * Math.sin(t * 0.8), slide = calm ? 0 : 0.1 * Math.sin(t * 0.8 + 0.5), look = 0.06, jaw = 0.03, back = 0.4 * go, bill = calm ? 0.1 : 0.15 + 0.15 * Math.sin(t * 1.1), rate = 7, tw = calm ? 0 : 0.07 * Math.sin(t * 0.55), hug = 0;
    if (s === 'rise') { y = -2.9 * (1 - soft(q * 1.15)); rate = 60; pitch = 0.12 * (1 - q); roll = slide = 0; }
    if (cast && fall) { const k = soft(q * 3); y = 0.1 + 0.32 * k; pitch = -0.16 * k + 0.3 * soft((q - 0.88) / 0.1); look = -0.34 * k + 0.5 * soft((q - 0.88) / 0.1); jaw = 0.3 * k; bill = 1.0 + (calm ? 0 : 0.35 * Math.sin(t * 6)); hug = k; }   /* starfall: he floats up, leans back and shows the sky his forehead */
    else if (cast) { const k = Math.sin(soft(q * 1.2) * PI); pitch = -0.1 * soft(q * 4) + 0.34 * soft((q - 0.25) / 0.3) * (1 - soft((q - 0.75) / 0.25)); look = 0.16 * k; jaw = 0.22 * k; y = 0.12; back = 0.5 * k; bill = 0.6; rate = 13; hug = -0.6 * k; }   /* a line of stars: he bows his forehead at you */
    else if (s === 'walk') { pitch -= 0.07 * ready; look -= 0.1 * ready; }
    if (this.reel > 0 && s === 'walk') { pitch = -0.17; look = -0.2; roll = 0.09; jaw = 0.26; rate = 18; bill = 0.6; }
    const D = die ? soft(u / 0.6) : 0; if (die) { y = 0; pitch = 0; roll = 0; slide = 0; look = -0.25 * D; jaw = 0.34 * D; back = 0; bill = 0.2; tw = 0; }
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; const X = e('pitch', pitch, rate), Z = e('roll', roll, rate), yy = e('y', y, rate);
    this.bod.position.set(e('slide', slide, 5), yy, 0); this.bod.rotation.set(X * 0.35, 0, Z); this.bod.scale.set(1, 1, 1); this.trunk.rotation.set(X * 0.65, e('tw', tw, 5), -Z * 0.5);
    const shake = calm || die ? 0 : 0.012 * P * Math.sin(t * 41); this.head.rotation.set(e('look', look, rate) - X * 0.4, e('gaze', calm || die ? 0 : -tw * 1.2 + 0.05 * Math.sin(t * 0.9 + 1), 5) + shake, e('tip', die ? 0.35 * D : calm ? 0.05 : 0.1 * Math.sin(t * 0.63 + 2) * (1 - 0.7 * P), 4)); this.jaw.rotation.x = e('jaw', jaw, rate);
    /* arms stay folded: they only breathe, hug tighter, and the fingers drum */
    const H = e('hug', hug, 8), br = calm || die ? 0 : 0.02 * Math.sin(t * 1.3 + 0.6); for (const [i, o] of this.sl.entries()) { const k = i ? -1 : 1; o.rotation.set(-0.1 * H + br - 0.05 * X, 0, k * (0.025 + br * 0.6 + 0.05 * Math.max(0, H) + 0.03 * bill)); }
    this.fing.rotation.set(0, calm || die ? 0 : 0.05 * Math.max(0, Math.sin(t * 5.2)) * step3(Math.sin(t * 0.7)) + 0.05 * Math.max(0, H), 0);
    /* rings: each turns at its own pace and leans its own way; power drives all three and opens them out */
    const w = die ? Math.max(0, 1 - u / 0.9) : 1, V = (calm ? 0.5 : 1) * w; this.a1 = (this.a1 || 0) + dt * V * (0.3 + 5.2 * P + (mad ? 0.25 : 0)); this.a2 = (this.a2 || 0) - dt * V * (0.5 + 8 * P); this.a3 = (this.a3 || 0) + dt * V * (0.42 + 6.5 * P); this.a4 = (this.a4 || 0) + dt * V * (0.8 + 4 * P);
    this.dial.spin.rotation.z = this.a1; this.inner.spin.rotation.z = this.a2; this.cage.spin.rotation.z = this.a3; const L = (0.05 + 0.1 * P) * w; this.dial.rotation.set(L * Math.sin(this.a4), L * Math.cos(this.a4), 0); const M2 = (0.2 + 0.22 * P) * w; this.inner.rotation.set(M2 * Math.cos(this.a4 * 0.8), M2 * Math.sin(this.a4 * 0.8), 0); this.cage.rotation.set(-L * 0.7 * Math.sin(this.a4), 0, 0);
    this.cage.position.z = this.cage.home.z - 0.05 * P; const crush = soft((u - 0.7) / 0.5); this.cage.scale.set(1 + 0.05 * P, 1 + 0.05 * P, die ? 1 - 0.88 * crush : 1 + 0.12 * P);   /* the hoops fold flat under him when he falls */
    /* cloth lags behind the body */
    const I = this.skin.morphTargetInfluences, turn = clamp(Math.atan2(Math.sin(this.face - (this.f0 ?? this.face)), Math.cos(this.face - (this.f0 ?? this.face))) / Math.max(dt, 0.004), -4, 4); this.f0 = this.face;
    I[0] = e('rs', die ? 0 : -0.2 * turn + (calm ? 0 : 0.55 * Math.sin(t * 0.8 - 0.7)) , 4); I[1] = e('rb', back + X * 0.9, 5); I[2] = e('rw', bill, 6);
    /* light: hole, halo, cracks and the marks on the rings rise together */
    const out = die ? 1 - soft((u - 0.2) / 0.9) : 1, tick = calm ? 0 : 0.06 * Math.sin(t * 2.2), lost = clamp(1 - Math.max(0, this.hp) / (this.top || ASTRO.hp), 0, 1); this.skyM.uniforms.t.value = calm ? t * 0.4 : t; this.skyM.uniforms.F.value = (0.22 + tick + 0.78 * P) * out; this.hole.visible = true;
    this.halo.material.opacity = (0.3 + tick + 0.3 * P) * out; this.halo.scale.setScalar(0.28 + 0.36 * P + (calm ? 0 : 0.05 * P * Math.sin(t * 23)));
    this.U.uT.value = calm ? t * 0.5 : t * (1 + 0.0); this.U.uCrack.value = e('crack', lost, 5); this.U.uHeat.value = (0.55 + 1.3 * P) * (die ? 0.12 + 0.88 * out : 1); this.iron.emissiveIntensity = 0.012 + 0.16 * P;
    const f = this.fallT > 0 ? 1 - this.fallT / ASTRO.fallWarn : 0; this.showDisc(this.sky, this.fallT > 0, 0, 0, 16, 1); if (this.fallT > 0) { this.sky.q[0].material.opacity = 0.12; this.sky.q[1].material.opacity = 0.08 + 0.4 * f * f; }
    for (const o of this.safe) this.showDisc(o.d, this.fallT > 0, o.x, o.z, ASTRO.safeR, 1);
    for (const o of this.stars) this.showDisc(o.d, o.t > 0, o.x, o.z, ASTRO.starR, 1 - o.t / (o.t0 || 1));
    this.end(dt, cam); this.m.userData.wound.value = Math.min(0.3, this.m.userData.wound.value);   /* the cracks tell how hurt he is */
    this.eyeM.color.setRGB(0.2, 0.09, 0.12).multiplyScalar(out);   /* small, cold eyes: the hole is what looks at you */ this.bar.visible = false; this.root.scale.multiplyScalar(1.28);
  }
}
const step3 = x => clamp((x - 0.2) * 4, 0, 1);
