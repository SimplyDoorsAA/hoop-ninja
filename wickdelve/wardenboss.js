/* The Wick Warden: a keeper whose head is a burning cage, shaped in warden.js. Spinning fire spokes (right next to him is safe), ember rings to dash through, and a warned charge.
   Rules are in step(), movement of the parts is in pose(). */
import * as T from './three.module.min.js';
import { grim } from './gore.js';
import { picture } from './sculpt.js';
import { Mob } from './monsters2.js';
import { wardenShapes, FLAME, GRIP, EYES } from './warden.js';
import { SKIN } from './warden-skin.js';
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

export const WARDEN = { r: 0.95, hp: 1250, walk: 1.7, spokeWarn: 1, spokeFor: 4.6, spokeLen: 8.5, spokeTurn: 0.72, spokeHit: 10, safe: 1.5, ringGo: 4.4, ringHit: 10, wind: 0.85, charge: 11, chargeFor: 0.75, chargeHit: 16, rest: 1.5 };
let wardKit = null; const _q = new T.Quaternion();
/* real fire: three open shells of moving flame, one inside the other, drawn as light so the skull shows through */
const FIRE = `uniform float t, F; varying vec2 p; varying float k, nr;
float h(vec2 a){return fract(sin(dot(a,vec2(41.3,289.1)))*43758.5);}
float n(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);float w=9.;vec2 j=vec2(mod(i.x+1.,w),i.y);i.x=mod(i.x,w);return mix(mix(h(i),h(j),f.x),mix(h(i+vec2(0,1)),h(j+vec2(0,1)),f.x),f.y);}
void main(){float x=p.x*9.,y=p.y,r=t*(1.5+.5*k);float a=n(vec2(x+k*3.,y*2.4-r*1.9)),b=n(vec2(x*2.+a*1.5,y*5.-r*3.1)),c=n(vec2(x*4.,y*9.-r*4.6));
float e=a*.55+b*.32+c*.18,top=.34+.36*min(F,2.)-.1*k-.42*nr,f=smoothstep(.0,.26,e+top*.62-y*1.05-.17)*smoothstep(0.,.09,y)*(1.-smoothstep(.8,1.,y));
vec3 col=mix(vec3(1.,.13,.01),vec3(1.,.5,.08),smoothstep(.25,.75,f+e*.4-y*.25));col=mix(col,vec3(1.,.86,.45),smoothstep(.86,1.2,f+e*.45-y*.5));
gl_FragColor=vec4(col*f*(.16+.24*min(F,2.2))*mix(.9,.2,nr),1.);
#include <colorspace_fragment>
}`;
function makeWarden() {
  const pos = [], uv = [], sh = [], idx = []; for (const [i, r] of [0.62, 0.92, 1.22].entries()) { const b = pos.length / 3, nu = 26, nv = 6; for (let j = 0; j <= nv; j++) for (let u = 0; u <= nu; u++) { const a = u / nu * PI * 2, v = j / nv, R = FLAME.r * r * (0.78 + 0.34 * Math.sin(Math.min(1, v * 1.25) * PI * 0.62) - 0.3 * v * v); pos.push(Math.sin(a) * R, mix(FLAME.y0, FLAME.y1, v), Math.cos(a) * R); uv.push(u / nu, v); sh.push(i); } for (let j = 0; j < nv; j++) for (let u = 0; u < nu; u++) { const a = b + j * (nu + 1) + u, c = a + nu + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); } }
  const flame = new T.BufferGeometry(); flame.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); flame.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); flame.setAttribute('shell', new T.Float32BufferAttribute(sh, 1)); flame.setIndex(idx);
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [s, a] of [[0, 1], [0.2, 0.72], [0.45, 0.3], [0.72, 0.08], [1, 0]]) q.addColorStop(s, `rgba(255,255,255,${a})`); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  return { shape: wardenShapes(), map: picture(SKIN), flame, pool: new T.CanvasTexture(c), ring: new T.RingGeometry(0.93, 1, 56), spoke: new T.PlaneGeometry(1, 1) };
}
export class WickWarden extends Mob {
  constructor(scene, calm) {
    super(scene, calm, WARDEN, 2.9, 0.6); const k = wardKit = wardKit || makeWarden(), S = k.shape; this.boss = true; this.name = 'The Wick Warden'; this.push = 0.03; this.glow = 0.04;
    this.m = grim(new T.MeshStandardMaterial({ vertexColors: true, map: k.map, bumpMap: k.map, bumpScale: 3, roughness: 0.7, side: T.DoubleSide, emissive: 0x000000 }), 1.2, true);
    const joint = (up, base, ...ks) => { const g = new T.Group(), q = S.pivot(ks[0]); g.position.set(q[0] - base[0], q[1] - base[1], q[2] - base[2]); g.home = g.position.clone(); for (const n of ks) this.part(S[n], g); up.add(g); g.base = q; return g; }, O = [0, 0, 0];
    this.skirt = joint(this.bod, O, 'robe'); this.skin = this.skirt.children[0]; this.trunk = joint(this.bod, O, 'trunk'); this.trunk.rotation.order = 'YXZ'; const B = this.trunk.base; this.head = joint(this.trunk, B, 'head');
    this.bone = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, color: 0x6a5a50, side: T.DoubleSide, emissive: 0xff4a0c, emissiveIntensity: 0.1 }); this.skull = joint(this.head, this.head.base, 'skull'); this.jaw = joint(this.skull, this.skull.base, 'jaw'); for (const o of [this.skull, this.jaw]) { o.children[0].material = this.bone; o.children[0].castShadow = false; }   /* the skull is lit by the fire it hangs in */
    this.eyeM = new T.MeshBasicMaterial({ color: 0xff2408, toneMapped: false }); for (const x of [1, -1]) this.part(this.kit.eye, this.skull, x * EYES[0], EYES[1], EYES[2], this.eyeM).scale.set(0.022, 0.017, 0.015);
    this.arms = ['L', 'R'].map(e => { const o = joint(this.trunk, B, 'arm' + e); o.low = joint(o, o.base, 'fore' + e); o.cap = joint(this.trunk, B, 'paul' + e); return o; });
    this.hang = [['stole', 7, 1], ['chain', 5.2, 0], ['lockL', 6.4, 0], ['lockR', 6.1, 0]].map(([n, f, flat]) => { const g = joint(this.trunk, B, n); return { g, f, flat, x: 0, z: 0, vx: 0, vz: 0 }; });   /* what hangs, swings: how quick, and whether the body is right behind it */
    this.fire = new T.MeshBasicMaterial({ color: 0xffc860, toneMapped: false }); this.flameM = new T.ShaderMaterial({ uniforms: { t: { value: 0 }, F: { value: 1 } }, vertexShader: 'attribute float shell; varying vec2 p; varying float k, nr; uniform float t, F; void main(){p=uv;k=shell;vec3 q=position;q.xz+=vec2(sin(t*3.1+uv.y*4.+shell),cos(t*2.6+uv.y*5.+shell*2.))*.03*uv.y;vec4 m=modelViewMatrix*vec4(q,1.),c=modelViewMatrix*vec4(0.,q.y,0.,1.);nr=smoothstep(-.35,.45,(m.z-c.z)/length(m.xyz-c.xyz));gl_Position=projectionMatrix*m;}', fragmentShader: FIRE, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false });
    this.core = this.part(k.flame, this.head, 0, 0, 0, this.flameM); this.core.frustumCulled = false; this.core.renderOrder = 4;
    const f = this.arms[1].low.base; this.staff = this.part(S.staff, this.arms[1].low, GRIP[0] - f[0], GRIP[1] - f[1], GRIP[2] - f[2]); this.tip = this.part(k.flame, this.staff, 0, 1.2, 0, this.flameM); this.tip.frustumCulled = false; this.tip.renderOrder = 4;
    const flat = (geo, col, o) => { const q = new T.Mesh(geo, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: o, depthWrite: false, toneMapped: false, side: T.DoubleSide })); q.rotation.x = -PI / 2; q.renderOrder = 3; return q; };
    this.pool = flat(this.kit.flat, 0xff7a28, 0.3); this.pool.material.map = k.pool; this.pool.material.blending = T.AdditiveBlending; this.pool.position.y = 0.025; this.pool.renderOrder = 1; this.pool.visible = false; scene.add(this.pool);   /* his firelight on the ground: a painted glow, no new lamp */
    this.wheel = new T.Group(); scene.add(this.wheel); this.wheel.visible = false; this.spokes = [0, 1, 2, 3].map(i => { const g = new T.Group(), q = flat(k.spoke, 0xff8a3a, 0.5); q.scale.set(0.6, WARDEN.spokeLen - WARDEN.safe, 1); q.position.set(0, 0.04, WARDEN.safe + (WARDEN.spokeLen - WARDEN.safe) / 2); g.rotation.y = i * PI / 2; g.add(q); this.wheel.add(g); return q; });
    this.rings = [0, 1, 2].map(() => { const q = flat(k.ring, 0xffa040, 0.85); q.position.y = 0.05; q.visible = false; scene.add(q); return { q, r: 0, on: false }; });
    this.path = this.lane(0xff5a3a);
  }
  gone() { super.gone(); this.wheel.visible = this.pool.visible = this.path.visible = false; for (const o of this.rings) { o.on = false; o.q.visible = false; } }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.turn = 0; this.dir = 1; this.called = false; this.sa = 0; for (const o of this.rings) o.on = false; }
  fell() { this.wheel.visible = this.path.visible = false; for (const o of this.rings) o.on = false; }
  cast() { const o = this.rings.find(q => !q.on); if (o) { o.on = true; o.r = 0.8; o.x = this.x; o.z = this.z; o.hit = false; } }
  step(dt, w) {
    if (!this.on) return; const { P, d, off } = this.tick(dt, w), s = this.state, mad = this.hp < this.top * 0.4; let go = 0, vx = 0, vz = 0;
    for (const o of this.rings) if (o.on) { o.r += WARDEN.ringGo * dt; const dr = Math.hypot(P.x - o.x, P.z - o.z); if (!o.hit && Math.abs(dr - o.r) < 0.32 && w.hurt(WARDEN.ringHit, o.x, o.z, 4)) o.hit = true; if (o.r > 14) o.on = false; }
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'warn') { if (this.st <= 0) this.set('spokes', WARDEN.spokeFor); }
    else if (s === 'spokes') {
      this.sa += this.dir * WARDEN.spokeTurn * (mad ? 1.25 : 1) * dt;
      if (d > WARDEN.safe && d < WARDEN.spokeLen) { const a = Math.atan2(P.x - this.x, P.z - this.z) - this.sa, k = Math.round(a / (PI / 2)), off2 = a - k * PI / 2; if (Math.abs(Math.sin(off2)) * d < 0.36) w.hurt(WARDEN.spokeHit, this.x + Math.sin(this.sa + k * PI / 2 + PI / 2) * 0.5, this.z, 4); }
      if (this.st <= 0) { this.set('rest', WARDEN.rest); } }
    else if (s === 'ring') { if (!this.done && this.q() > 0.6) { this.done = true; this.cast(); w.slam(this.x, this.z); } if (this.st <= 0) { if (mad && !this.again) { this.again = true; this.set('ring', 0.7); this.done = false; } else { this.set('walk', 0); this.cd = 1.5; } } }
    else if (s === 'wind') { if (this.q() < 0.7) this.face += clamp(off, -3 * dt, 3 * dt); if (this.st <= 0) { this.set('charge', WARDEN.chargeFor); this.struck = false; } }
    else if (s === 'charge') { vx = Math.sin(this.face) * WARDEN.charge; vz = Math.cos(this.face) * WARDEN.charge; if (!this.struck && d < 1.2 && w.hurt(WARDEN.chargeHit, this.x, this.z, 10)) this.struck = true; if (this.st <= 0 || w.blocked(this.x + Math.sin(this.face) * 0.5, this.z + Math.cos(this.face) * 0.5, this.r)) this.set('rest', WARDEN.rest); }
    else if (s === 'rest') { if (this.st <= 0) { this.set('walk', 0); this.cd = mad ? 0.7 : 1.3; } }
    else {
      this.face += clamp(off, -2.4 * dt, 2.4 * dt); if (d > 3 && this.reel <= 0 && !w.calmDown) go = WARDEN.walk;
      if (!this.called && this.hp < this.top * 0.5) { this.called = true; for (const sd of [1, -1]) w.summon('moth', this.x + sd * 2, this.z); w.tell('The Wick Warden calls its Grave Moths!'); }
      if (!w.calmDown && this.cd <= 0 && w.inView(this)) { const n = this.turn++ % 4; this.again = false;
        if (n === 0) { this.set('ring', 0.8); this.done = false; } else if (n === 1) { this.set('warn', WARDEN.spokeWarn); this.dir = -this.dir; this.sa = Math.atan2(P.x - this.x, P.z - this.z) + PI / 4; } else if (n === 2) { this.set('wind', WARDEN.wind); } else { this.set('ring', 0.8); this.done = false; } }
    }
    this.v += (go - this.v) * (1 - Math.exp(-6 * dt)); this.go(dt, w, Math.sin(this.face) * this.v + vx, Math.cos(this.face) * this.v + vz);
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, e = (n, to, r) => this.e(n, to, r, dt), calm = this.calm, die = s === 'die', go = clamp(this.v / WARDEN.walk, 0, 1), was = this.J.pitch || 0; this.walk += Math.max(0, this.v) * dt * 2.6; const w = this.walk, sway = Math.sin(w) * go;
    let y = calm ? 0 : 0.02 + Math.sin(t * 1.8) * 0.02, pitch = 0.05 * go, lift = 0, fire = 1 + (calm ? 0 : Math.sin(t * 9) * 0.08), rate = 10, jaw = 0.03 + (calm ? 0 : 0.03 * Math.sin(t * 2.3)), look = 0.05, back = 0.35 * go, bill = calm ? 0 : 0.25 * Math.sin(t * 1.3), couch = 0, claw = 0, eye = 1.1;
    if (s === 'rise') { y = -2.75 * (1 - soft(q * 1.15)); fire = 0.4 + 0.9 * q; rate = 60; jaw = 0.25 * (1 - q); }   /* comes up out of the floor, cage first */
    if (s === 'warn' || s === 'spokes') { lift = 1; fire = s === 'warn' ? 1.6 + 0.5 * q : 1.8; y = 0.3; jaw = 0.34; look = -0.08; bill = 1.1 + (calm ? 0 : 0.5 * Math.sin(t * 7)); eye = 1.9; }
    if (s === 'ring') { lift = q < 0.6 ? soft(q / 0.5) : 1 - soft((q - 0.6) / 0.3); y = 0.1 + 0.3 * lift - (q > 0.6 ? 0.2 * (1 - (q - 0.6) / 0.4) : 0); fire = 1 + 1.2 * lift; rate = 22; jaw = 0.3 * lift; look = -0.08 * lift; bill = lift; eye = 1 + lift; }
    if (s === 'wind') { pitch = -0.2 * soft(q); fire = 1 + 1.2 * q; y = 0.05; couch = soft(q * 1.4); claw = couch; jaw = 0.34 * q; look = 0.25 * q; eye = 1 + q; }
    if (s === 'charge') { pitch = 0.5; rate = 30; couch = 1; claw = -1; back = 1.35; fire = 2; jaw = 0.4; look = -0.3; bill = calm ? 0 : 0.4 * Math.sin(t * 22); eye = 2; }
    if (s === 'rest') { pitch = 0.3; fire = 0.45; y = -0.02; look = 0.4; jaw = 0.14; eye = 0.6; }
    if (this.reel > 0 && s === 'walk') { pitch = -0.14; look = 0.35; jaw = 0.3; claw = 0.4; rate = 20; fire = 1.5; }
    const D = die ? soft((this.st0 - this.st) / 0.6) : 0; if (die) { fire = 1 - D; pitch = 0; lift = 0; look = -0.35 * D; jaw = 0.4 * D; back = 0.1; bill = 0.35 * D; y = 0; }
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; this.bod.position.y = e('y', y, rate); const X = e('pitch', pitch, rate); this.bod.rotation.set(X * 0.4, 0, 0); this.bod.scale.set(1, 1, 1);
    this.trunk.rotation.set(X * 0.6, 0.05 * sway, 0.035 * sway); this.head.rotation.set(e('look', look, rate) * 0.4 - X * 0.35, -0.05 * sway + (calm || die ? 0 : 0.06 * Math.sin(t * 0.7)), -0.03 * sway); this.skull.rotation.set(e('look2', look, 5) * 0.55, calm || die ? 0 : 0.12 * Math.sin(t * 0.9 + 1), 0.08 * Math.sin(w - 0.8) * go + (die ? 0.3 * D : 0)); this.jaw.rotation.x = e('jaw', jaw, rate);
    /* the right hand carries the staff upright before him, the left is a slack claw; both go up for the fire */
    const L = e('lift', lift, rate), C = e('couch', couch, rate), K = e('claw', claw, rate), [A, R] = this.arms, sw = 0.16 * sway;
    A.rotation.set(-0.12 - L * 2.1 + 0.55 * Math.max(0, K) - 1.0 * Math.max(0, -K) + sw, 0, 0.02 + L * 0.42 + 0.3 * Math.abs(K) + 0.25 * D); A.low.rotation.set(-0.3 - 0.35 * L - 0.35 * Math.abs(K) + 0.2 * D, 0, 0);
    const up = -0.02 - L * 1.55 + 0.42 * C - 0.1 * D, lo = -1.3 + L * 0.35 - 0.5 * C + 0.75 * D; R.rotation.set(up - sw * 0.4, 0, -0.06 - L * 0.3 - 0.3 * D); R.low.rotation.set(lo, 0, 0.1 * (1 - L));
    for (const o of this.arms) o.cap.rotation.set(o.rotation.x * 0.22, 0, o.rotation.z * 0.45);
    _q.copy(R.quaternion).multiply(R.low.quaternion).invert(); this.staff.quaternion.copy(_q); this.staff.rotateX(0.12 + 0.06 * L + e('dip', s === 'charge' ? 1.05 : s === 'wind' ? -0.25 : 0, rate) - 0.46 * D); this.staff.rotateZ(-0.05 - 0.12 * L);
    /* robe, stole, chain and locks trail behind what the body does */
    const M = this.skin.morphTargetInfluences, turn = clamp((Math.atan2(Math.sin(this.face - (this.f0 ?? this.face)), Math.cos(this.face - (this.f0 ?? this.face)))) / Math.max(dt, 0.004), -4, 4), acc = clamp((this.v - (this.v0 ?? this.v)) / Math.max(dt, 0.004), -12, 12); this.f0 = this.face; this.v0 = this.v;
    M[0] = e('rs', die ? 0 : -0.22 * turn - 0.3 * sway, 5); M[1] = e('rb', back, 6); M[2] = e('rw', bill, 7);
    const hb = Math.min(dt, 0.033), lean = this.bod.rotation.x + this.trunk.rotation.x, kick = (X - was) / Math.max(dt, 0.004); for (const h of this.hang) { const f = h.f * h.f, tx = die ? 0 : -lean * 0.9 - 0.02 * acc - 0.08 * kick - (h.flat ? 0.05 + 0.12 * M[2] : 0.03) - (calm ? 0 : 0.05 * Math.sin(t * 1.9 + h.f)), tz = die ? 0 : -0.16 * turn + 0.16 * Math.sin(w - h.f * 0.4) * go + (calm ? 0 : 0.03 * Math.sin(t * 1.4 + h.f * 2)); h.vx += ((tx - h.x) * f - h.vx * h.f * 0.55) * hb; h.vz += ((tz - h.z) * f - h.vz * h.f * 0.45) * hb; h.x = clamp(h.x + h.vx * hb, -1, h.flat ? 0.02 : 0.05); h.z = clamp(h.z + h.vz * hb, h.flat ? -0.1 : -0.5, h.flat ? 0.1 : 0.5); h.g.rotation.set(h.x, 0, h.z); }
    const F = e('fire', fire, 14); this.fire.color.setRGB(1, 0.78, 0.38).multiplyScalar(0.35 + 0.65 * F); this.flameM.uniforms.t.value = calm ? t * 0.35 : t; this.flameM.uniforms.F.value = F; this.core.visible = this.tip.visible = F > 0.04; this.core.scale.set(1 + 0.03 * F, 0.86 + 0.14 * Math.min(F, 1.6), 1 + 0.03 * F); this.tip.scale.set(0.42, 0.62 * (0.7 + 0.3 * F), 0.42);
    const lit = F * (calm ? 1 : 0.9 + 0.1 * Math.sin(t * 17) * Math.sin(t * 7.3)); this.bone.emissiveIntensity = 0.008 + 0.03 * lit; this.eyeM.color.setRGB(1, 0.93, 0.6).multiplyScalar(e('eye', eye, 12));
    this.pool.visible = F > 0.04 && s !== 'rise'; this.pool.position.set(this.x + Math.sin(this.face) * 0.5, 0.025, this.z + Math.cos(this.face) * 0.5); this.pool.scale.setScalar(6.2 + 1.8 * F); this.pool.material.opacity = 0.2 * lit;
    const W = this.wheel; W.visible = s === 'warn' || s === 'spokes'; if (W.visible) { W.position.set(this.x, 0, this.z); W.rotation.y = this.sa; for (const o of this.spokes) { o.material.opacity = s === 'warn' ? 0.3 + 0.3 * q : 0.8; o.material.color.setHex(s === 'warn' ? 0xffd9a0 : 0xff7a2a); o.scale.x = s === 'warn' ? 0.6 : 0.6 + (calm ? 0 : Math.sin(t * 30) * 0.06); } }
    for (const o of this.rings) { o.q.visible = o.on; if (o.on) { o.q.position.set(o.x, 0.05, o.z); o.q.scale.setScalar(o.r); o.q.material.opacity = clamp((14 - o.r) / 3, 0, 0.85); } }
    this.showLane(this.path, s === 'wind', 2.4, WARDEN.charge * WARDEN.chargeFor + 0.6, q);
    this.end(dt, cam); this.bar.visible = false; this.root.scale.multiplyScalar(1.4);
  }
}
