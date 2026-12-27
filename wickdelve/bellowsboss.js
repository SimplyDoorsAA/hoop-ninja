/* The Great Bellows: a walking bag of scorched hide, big as a cart. It sucks the room's air in through its mouth and drags you to it, then slams;
   it blows a blast of embers out of the nozzle under its chin where you stood, and spits cinders that fall in warned rings.
   At half its life its seams give: the nozzle flies off, and it fills itself up and lets go, shooting across the ring like a burst bladder; it breathes a long flame that follows you, and its slam sends out a ring.
   Rules are in step(), movement of the parts is in pose(). Its shape is in bellows.js. */
import { SIGNS } from './monster.js';
import * as T from './three.module.min.js';
import { grim } from './gore.js';
import { bellowsShapes, EYES, LIFT } from './bellows.js';
import { SKIN } from './bellows-skin.js';
import { picture } from './sculpt.js';
import { Guardian } from './guardian.js';
import { SKINS, wear } from './skins.js';
import { place, strip, piece, ember, breaks, bare } from './bodies.js';
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

export const BELLOWS = { r: 0.95, hp: 2300, walk: 1.0, drawFor: 2.2, drawR: 5, pull: 3.2, slamR: 1.9, slamHit: 14, blastWarn: 0.9, blastWide: 2.6, blastLong: 8.5, blastHit: 13, cinders: 4, cinderR: 1.1, cinderWarn: 1.1, cinderHit: 10,
  swell: 0.85, fly: 11, flyFor: 0.8, flyW: 1.3, flyHit: 11, flat: 2.3, gulp: 1, burn: 2.1, burnLong: 7.5, burnW: 0.9, burnHit: 4, burnTurn: 0.55, ringGo: 3.8, ringHit: 6 };
const FLAME = `uniform float t, F; varying vec2 p; varying float rim;
float h(vec2 a){return fract(sin(dot(a,vec2(41.3,289.1)))*43758.5);}
float n(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);vec2 j=vec2(mod(i.x+1.,8.),i.y);i.x=mod(i.x,8.);return mix(mix(h(i),h(j),f.x),mix(h(i+vec2(0,1)),h(j+vec2(0,1)),f.x),f.y);}
void main(){float x=p.x*8.,y=p.y;float a=n(vec2(x,y*5.-t*9.)),b=n(vec2(x*2.,y*12.-t*17.)),c=n(vec2(x*4.,y*22.-t*26.));float e=a*.5+b*.32+c*.2,f=smoothstep(.3,.72,e+.3*(1.-y))*smoothstep(.05,.75,rim)*smoothstep(0.,.06,y)*(1.-smoothstep(.82*F,F+.001,y+.18*(e-.5)));
vec3 col=mix(vec3(1.,.035,.0),vec3(1.,.17,.008),smoothstep(.45,1.,e+.25*(1.-y)));col=mix(col,vec3(1.,.5,.12),smoothstep(.85,1.3,e+.5*(1.-y)));gl_FragColor=vec4(col*f*(.08+.5*smoothstep(.35,.9,e)),1.);
#include <colorspace_fragment>
}`;
let kit = null;
export class GreatBellows extends Guardian {
  constructor(scene, calm) {
    super(scene, calm, BELLOWS, 2.5, 0.8); const k = kit = kit || { shape: bellowsShapes(), map: picture(SKIN) }, S = k.shape; this.boss = true; this.name = 'The Great Bellows'; this.push = 0.03;
    this.m = grim(new T.MeshStandardMaterial({ vertexColors: true, map: k.map, bumpMap: k.map, bumpScale: 3, roughness: 0.68, metalness: 0.12, side: T.DoubleSide, emissive: 0x000000 }), 1.05, true);
    this.fire = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }); this.muzzle = this.fire.clone();
    const put = (n, mt) => { const p = S.pivot(n), o = this.part(S[n], this.bod, p[0], p[1], p[2], mt); o.rotation.order = 'YXZ'; return o; };
    this.bag = put('body'); this.gullet = put('glow', this.fire); this.jaw = put('jaw'); this.noz = put('noz'); this.spit = put('spit', this.muzzle); this.legs = ['L', 'R'].map(e => put('leg' + e)); this.hips = this.legs.map(o => o.position.clone()); this.nozAt = this.noz.position.clone();
    for (const o of [this.bag, this.gullet]) { o.updateMorphTargets(); o.frustumCulled = false; }
    this.eyeM = new T.MeshBasicMaterial({ color: 0xff4010, toneMapped: false }); for (const x of [1, -1]) { const o = this.part(this.kit.eye, this.bod, x * EYES[0], EYES[1], EYES[2], this.eyeM); o.scale.set(0.066, 0.034, 0.04); o.rotation.set(0, x * 0.5, x * 0.28); }
    this.ring = this.disc(0xffa040, 0xffd0a0); this.path = this.lane(0xff7a3a); this.drops = [0, 1, 2, 3].map(() => ({ d: this.disc(0xff7a3a, 0xffb080), x: 0, z: 0 }));
    /* the second half */
    this.halves({ title: 'The Great Bellows, Burst', veins: 0xff5a14, says: ['The seams of the Great Bellows are giving!', 'It has burst! It fills up and lets go, right across the ring. Hit it while it lies flat.'] });
    this.lost = this.loose(this.noz.geometry, this.m, 1.4, { x: 0.3, y: 0.32, z: 1.3, turn: 0.7 }); this.shock = this.wave(0xffa040);
    { const g = new T.CylinderGeometry(BELLOWS.burnW * 1.05, 0.3, BELLOWS.burnLong, 20, 10, true); g.translate(0, BELLOWS.burnLong / 2, 0); g.rotateX(PI / 2); this.jetM = new T.ShaderMaterial({ uniforms: { t: { value: 0 }, F: { value: 0 } }, vertexShader: 'varying vec2 p; varying float rim; uniform float t; void main(){p=uv;vec4 m0=modelViewMatrix*vec4(position,1.);rim=abs(dot(normalize(normalMatrix*normal),normalize(m0.xyz)));vec3 q=position;float s=uv.y;q.xy*=1.+.12*sin(t*23.+s*9.);q.x+=sin(t*7.+s*5.)*.14*s;q.y+=cos(t*9.+s*6.)*.1*s;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}', fragmentShader: FLAME, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false }); this.jet = [1, 0.55].map(s => { const o = new T.Mesh(g, this.jetM); o.scale.set(s, s, (0.6 + 0.4 * s) * 0.87); o.frustumCulled = false; o.renderOrder = 5; o.visible = false; scene.add(o); return o; }); }
    this.wants = SKINS.bellows; this.reskin();
  }
  /* its sculpted body: one great bag with a face. The bag behind the brass collar has a joint of its own that swells and falls in by the numbers the older bag was bent by; the jaw is lifted, the spout breaks off */
  fit(H, B) {
    strip(this); const joint = n => { const g = place(new T.Group(), H, n); g.rotation.order = 'YXZ'; this.bod.add(g); return g; }, M = [0, 0, 0], sack = joint('sack'), up = sack.updateMatrix;
    sack.updateMatrix = () => { const f = M[0] - M[1]; sack.scale.set(1 + (f > 0 ? 0.1 : 0.06) * f, 1 + (f > 0 ? 0.1 : 0.2) * f, 1 + (f > 0 ? 0.16 : 0.3) * f); up.call(sack); };
    this.bag = this.gullet = { morphTargetInfluences: M }; this.jaw = joint('jaw'); this.noz = breaks(joint('noz')); this.nozAt = this.noz.position.clone(); this.legs = ['L', 'R'].map(e => joint('leg' + e)); this.hips = this.legs.map(o => o.position.clone());
    const a = ember(0, 1.1, 0.5, 1, 0.85), b = ember(0, -0.03, 0.38, 0.42, 0.42); this.fire = a.material; this.muzzle = b.material; this.spit = new T.Group(); this.spit.add(b); this.bod.add(a, this.spit);
    wear(this, B, { body: this.bod, sack, jaw: this.jaw, noz: this.noz, legL: this.legs[0], legR: this.legs[1] }, this.eyeM.color); this.lost.o.geometry = piece(B, 'noz'); this.lost.o.material = bare(this, B);
  }
  bursts(w) { const fx = Math.sin(this.face), fz = Math.cos(this.face); this.shed(this.lost, this.x + fx * 1.2, 0.9, this.z + fz * 1.2, fx * 2.6 + fz * 1.4, 4.2, fz * 2.6 - fx * 1.4); if (w.fx) { w.fx.flash(this.x, 1.8, this.z, 0xff8a3a, 5, 0.35); w.fx.ring(this.x, this.z, 3, 0xff8a3a, 0.4); } }
  quiet() { if (this.shock) { this.shock.on = false; this.shock.q.visible = false; for (const o of this.jet) o.visible = false; } this.ring.visible = this.path.visible = false; this.dropT = 0; for (const c of this.drops) c.d.visible = false; }
  gone() { super.gone(); this.quiet(); }
  fell() { this.quiet(); }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.turn = 0; this.quiet(); this.noz.visible = this.spit.visible = true; this.puffed = this.fallen = 0; }
  step(dt, w) {
    if (!this.on) return; const { P, d, off } = this.tick(dt, w), s = this.state, two = this.half === 2, mad = !two && this.hp < this.top * 0.62; let go = 0, vx = 0, vz = 0; const sx = Math.sin(this.face), sz = Math.cos(this.face); this.runWave(this.shock, dt, w, BELLOWS.ringGo, BELLOWS.ringHit);
    if (w.calmDown) this.dropT = 0;
    if (this.dropT > 0 && (this.dropT -= dt) <= 0) { for (const c of this.drops) w.cloud(c.x, c.z, BELLOWS.cinderR, 0xff7a3a); w.slam(P.x, P.z); for (const c of this.drops) if (Math.hypot(P.x - c.x, P.z - c.z) < BELLOWS.cinderR && w.hurt(BELLOWS.cinderHit, c.x, c.z, 4)) break; }
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (this.turning(dt, w, d)) { this.dropT = 0; }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    /* it fills up and lets go */
    else if (s === 'swell') { if (this.st > 0.4) this.face += clamp(off, -4.5 * dt, 4.5 * dt); this.long = this.free(w, BELLOWS.fly * BELLOWS.flyFor, 0.9); if (this.st <= 0) { this.set('fly', BELLOWS.flyFor); this.ran = 0; this.struck = false; if (w.growl) w.growl(this); } }
    else if (s === 'fly') { vx = sx * BELLOWS.fly; vz = sz * BELLOWS.fly; this.ran += BELLOWS.fly * dt; if (!this.calm && w.trail) for (let i = 0; i < 2; i++) w.trail(this.x - sx * 1.2 + (Math.random() - 0.5) * 0.6, 0.6 + Math.random() * 0.8, this.z - sz * 1.2 + (Math.random() - 0.5) * 0.6, i ? 0xff8a3a : 0xffc060); const along = (P.x - this.x) * sx + (P.z - this.z) * sz; if (!this.struck && along > -0.2 && d < this.r + 0.5 && Math.abs((P.x - this.x) * sz - (P.z - this.z) * sx) < BELLOWS.flyW && w.hurt(BELLOWS.flyHit, this.x, this.z, 10)) this.struck = true; if (this.st <= 0 || this.ran >= this.long - 0.15) { if (w.thud) w.thud(this.x, this.z); if (--this.left > 0) this.set('swell', BELLOWS.swell); else this.set('flat', BELLOWS.flat); } }
    else if (s === 'flat') { if (this.st <= 0) { this.set('walk', 0); this.cd = 0.7; } }
    /* a long flame that turns after you, slower than you can walk round it */
    else if (s === 'gulp') { if (this.q() < 0.75) this.face += clamp(off, -2.6 * dt, 2.6 * dt); if (this.st <= 0) { this.set('burn', BELLOWS.burn); this.hurtT = 0; if (w.growl) w.growl(this); } }
    else if (s === 'burn') { this.face += clamp(off, -BELLOWS.burnTurn * dt, BELLOWS.burnTurn * dt); this.hurtT -= dt; const along = (P.x - this.x) * sx + (P.z - this.z) * sz, side = Math.abs((P.x - this.x) * sz - (P.z - this.z) * sx); if (this.hurtT <= 0 && this.st > 0.2 && along > 0.4 && along < BELLOWS.burnLong * Math.min(1, this.q() * 6) && side < BELLOWS.burnW && w.hurt(BELLOWS.burnHit, this.x, this.z, 3)) this.hurtT = 0.7; if (this.st <= 0) this.set('flat', BELLOWS.flat - 0.7); }
    else if (s === 'draw') {
      if (!P.down && d < BELLOWS.drawR && d > 1.3) { const k = Math.min(1, BELLOWS.pull * dt / d), nx = P.x + (this.x - P.x) * k, nz = P.z + (this.z - P.z) * k; if (!w.blocked(nx, nz, 0.34)) { P.x = nx; P.z = nz; } }
      if (this.st <= 0) { w.slam(this.x, this.z); w.cloud(this.x, this.z, BELLOWS.slamR, 0xffa040); if (d < BELLOWS.slamR) w.hurt(BELLOWS.slamHit, this.x, this.z, 12); if (two) { Object.assign(this.shock, { on: true, wait: 0.5, hit: false, r: 0.9, x: this.x, z: this.z }); this.set('flat', BELLOWS.flat - 0.6); } else { this.set('walk', 0); this.cd = mad ? 1.3 : 2.2; } } }
    else if (s === 'blast') { if (this.st <= 0) { const fx = Math.sin(this.face), fz = Math.cos(this.face), rx = P.x - this.x, rz = P.z - this.z, along = rx * fx + rz * fz, side = Math.abs(rx * fz - rz * fx); w.slam(this.x + fx * 3, this.z + fz * 3); if (along > 0 && along < BELLOWS.blastLong && side < BELLOWS.blastWide / 2) w.hurt(BELLOWS.blastHit, this.x, this.z, 9); this.set('walk', 0); this.cd = mad ? 1.3 : 2.2; } }
    else if (s === 'drop') { if (this.st <= 0) { this.set('walk', 0); this.cd = mad ? 1.3 : 2.2; } }
    else {
      this.face += clamp(off, -2.2 * dt, 2.2 * dt); if (d > 3 && this.reel <= 0 && !w.calmDown) go = BELLOWS.walk;
      if (!w.calmDown && this.cd <= 0 && w.inView(this)) { const n = this.turn++ % 3;
        if (two) { if (n === 0 && this.free(w, 4, 0.9) >= 2.6) { this.left = 3; this.set('swell', BELLOWS.swell); } else if (n === 1) this.set('gulp', BELLOWS.gulp); else this.set('draw', BELLOWS.drawFor); }
        else if (n === 0 && d < BELLOWS.drawR + 2) { this.set('draw', BELLOWS.drawFor); w.tell('The Great Bellows draws breath. Get out of the ring!'); }
        else if (n === 1 || n === 0) { this.face += off; this.set('blast', BELLOWS.blastWarn); }
        else { this.drops.forEach((c, i) => { const a = Math.random() * 6.3, r = i ? 1.6 + Math.random() * 1.6 : 0; c.x = clamp(P.x + Math.sin(a) * r, -10, 10); c.z = clamp(P.z + Math.cos(a) * r, -7, 7); }); this.dropT = BELLOWS.cinderWarn; this.set('drop', 0.7); } }
    }
    this.v += (go - this.v) * (1 - Math.exp(-6 * dt)); this.go(dt, w, Math.sin(this.face) * this.v + vx, Math.cos(this.face) * this.v + vz);
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, e = (n, to, r) => this.e(n, to, r, dt), calm = this.calm, die = s === 'die', u = die ? this.st0 - this.st : 0, go = clamp(this.v / BELLOWS.walk, 0, 1);
    /* it walks like something far too heavy: the weight rolls onto one leg, the other is hauled up and stamped down */
    this.gait = (this.gait || 0) + dt * 3.1 * go; const ph = this.gait, roll = Math.sin(ph), breath = calm ? 0 : Math.sin(t * 1.5), stamp = Math.abs(Math.cos(ph)) ** 6;
    let full = 0.18 + 0.2 * breath, shut = 0.3 - 0.1 * breath, heat = 0.5 + (calm ? 0 : 0.08 * breath), bore = 0.12, eye = 0.75, tilt = calm ? 0 : go * roll * 0.1, pitch = calm ? 0 : go * 0.03 * Math.cos(ph * 2), yaw = calm ? 0 : go * 0.09 * roll, y = calm ? 0 : go * (0.02 - 0.045 * stamp), z = 0, sx = 1, sy = 1, rate = 9, kick = 0, shake = 0, flat = 1;
    if (s === 'rise') { sy = 0.05 + 0.95 * soft(q * 1.15); rate = 60; full = 0.8 * soft(q * 1.4 - 0.4); }
    if (s === 'draw') { const k = soft(q * 1.25); full = 0.15 + 1.05 * k; shut = -0.22; heat = 0.4 + 2.1 * q * q; bore = 0.1 + 0.5 * q * q; pitch = -0.13 * k; z = -0.1 * k; sx = 1 + 0.03 * k; sy = 1 + 0.05 * k; eye = 0.8 + 0.8 * q; shake = calm ? 0 : 0.012 * q; rate = 14; if (q > 0.93) { pitch = 0.16; y = -0.05; sy = 0.93; full = 0.3; rate = 40; } }   /* the ring fills while it swells; at the end it drops its whole weight */
    if (s === 'blast') { const k = soft(q * 1.5); full = 0.3 + 0.8 * k; shut = mix(0.2, 0.92, soft(q * 2.2)); heat = 0.8 + 1.4 * q; bore = 0.2 + 2.3 * q * q; pitch = 0.1 * k; z = -0.13 * k; eye = 1 + 0.6 * q; shake = calm ? 0 : 0.02 * q; rate = 16; }
    if (s === 'drop') { const k = Math.sin(q * PI); pitch = -0.2 * k; full = 0.9 * (1 - q); shut = -0.15; heat = 1.2 + 1.2 * k; bore = 0.5; eye = 1.4; rate = 18; }
    if (this.half === 2 && !die) { heat += 0.5; eye += 0.6; if (s === 'walk') { full += 0.22 + (calm ? 0 : 0.12 * Math.sin(t * 6.3)); y += calm ? 0 : 0.05 * Math.abs(Math.sin(t * 3.1)); } }
    if (s === 'split') { if (!this.did) { const k = soft(q * 2.2); full = 0.2 + 1.1 * k; shut = 0.85 * k; heat = 0.6 + 2 * q; bore = 0.3 + 3 * q; sx = 1 + 0.1 * k; sy = 1 + 0.1 * k; shake = calm ? 0 : 0.045 * k; eye = 1 + q; rate = 12; } else { const k = 1 - soft((q - 0.5) * 2); full = 0.3 - 0.9 * k; shut = -0.25; heat = 2.6; pitch = -0.2 * k; y = 0.4 * Math.sin(Math.min(1, (q - 0.5) * 3) * PI) * (calm ? 0.4 : 1); tilt = calm ? 0 : 0.2 * Math.sin(t * 15) * k; rate = 22; eye = 2; } }
    if (s === 'swell') { const k = soft(q * 1.3); full = 0.2 + 1.05 * k; shut = 0.8 * k; heat = 1 + 1.6 * q; pitch = -0.2 * k; z = -0.18 * k; sx = 1 + 0.07 * k; sy = 1 + 0.07 * k; shake = calm ? 0 : 0.03 * q; eye = 1.6; rate = 16; }
    if (s === 'fly') { full = 1 - 1.9 * q; shut = -0.28; heat = 3; pitch = 0.42; y = 0.42 * Math.sin(q * PI); tilt = calm ? 0.1 : 0.34 * Math.sin(t * 21); yaw = calm ? 0 : 0.2 * Math.sin(t * 17); sx = 0.94; sy = 0.96; eye = 2; rate = 40; }
    if (s === 'flat') { const k = 1 - soft((q - 0.7) / 0.3); full = -0.95 * k; shut = 0.1; heat = 0.25 + 0.3 * (1 - k); eye = 0.35 + 0.6 * (1 - k); sy = 1 - 0.16 * k + (calm ? 0 : 0.015 * Math.sin(t * 5)); sx = 1 + 0.1 * k; pitch = 0.08 * k; tilt = 0.06 * k; y = 0; rate = 12; }
    if (s === 'gulp') { const k = soft(q * 1.3); full = 0.2 + 1.0 * k; shut = -0.2; heat = 0.7 + 2.2 * q * q; pitch = -0.15 * k; z = -0.12 * k; shake = calm ? 0 : 0.015 * q; eye = 1 + q; rate = 14; }
    if (s === 'burn') { full = 1.1 - 1.5 * q; shut = -0.3; heat = 3; pitch = 0.05; z = -0.12; kick = 0; shake = calm ? 0 : 0.02; eye = 2; rate = 20; }
    if (this.wasB === 'blast' && s !== 'blast' && !die) this.puffed = 0.45; if (this.wasB === 'draw' && s !== 'draw' && !die) this.fallen = 0.35; this.wasB = s;   /* right after: the air is gone in one go */
    if (this.puffed > 0) { this.puffed -= dt; const k = clamp(this.puffed / 0.45, 0, 1); full = -1 * k; shut = 0.75; bore = 3 * k; heat = 1.2; kick = k; z = -0.1 * k; pitch = -0.05 * k; rate = 30; }
    if (this.fallen > 0) { this.fallen -= dt; const k = clamp(this.fallen / 0.35, 0, 1); full = -0.7 * k; sy = 1 - 0.09 * k; sx = 1 + 0.05 * k; y = 0; shut = 0.5; rate = 40; }
    if (die) { const k = soft(u / 1.1); full = mix(0.5, -1.05, k); shut = mix(-0.15, 0.1, k); heat = mix(1.6, 0.1, soft(u / 1.5)); bore = mix(1.6, 0, soft(u / 1.2)); eye = 1 - soft(u / 0.8); sy = 1 + 0.03 * k; sx = 1 + 0.17 * k; flat = 1 - 0.42 * k; tilt = 0.24 * soft((u - 0.35) / 0.9) + (calm ? 0 : 0.05 * Math.sin(u * 9) * (1 - k)); pitch = 0; yaw = 0; y = 0; rate = 24; }   /* its air runs out, the folds fall in, the fire goes to embers */
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face;
    const X = e('sx', sx, rate), Y = e('sy', sy, rate), j = shake ? Math.sin(t * 57) * shake : 0; this.bod.scale.set(X, Y, X * e('flat', flat, rate)); this.bod.position.set(j, e('y', y, 16), e('z', z, rate)); const P = e('pitch', pitch, rate), R = e('tilt', tilt, 12), W = e('yaw', yaw, 8); this.bod.rotation.set(P, W, R);
    { const f = e('full', full, rate), c = e('shut', shut, 14); for (const o of [this.bag, this.gullet]) { const m = o.morphTargetInfluences; m[0] = Math.max(0, f); m[1] = Math.max(0, -f); m[2] = c; } this.jaw.position.y = LIFT * c; }
    this.legs.forEach((o, i) => { const sd = i ? -1 : 1, w = calm ? 0 : go, up = Math.max(0, Math.sin(ph + (i ? 0 : PI))), h = this.hips[i]; o.position.set(h.x, h.y + up * 0.13 * w, h.z + Math.cos(ph + (i ? 0 : PI)) * -0.12 * w); const l = die ? soft((u - 0.3) / 0.8) : 0; o.rotation.set(-P - up * 0.3 * w + l * (i ? 0.1 : -0.3), sd * (0.08 + 0.75 * l) - W * 0.5, die ? l * sd * 0.3 : -R); });   /* the feet stay flat while the bag rolls over them */
    if (go > 0.4 && !calm && this.w && s === 'walk') { const n = Math.floor(ph / PI + 0.5); if (n !== this.foot) { this.foot = n; const sd = n % 2 ? 1 : -1, c = Math.cos(this.face), a = Math.sin(this.face); if (this.w.puff) this.w.puff(this.x + c * 0.7 * sd + a * 0.3, this.z - a * 0.7 * sd + c * 0.3, 0, 0, 5); } }
    { const k = e('kick', kick, 30); for (const o of [this.noz, this.spit]) { o.position.set(this.nozAt.x, this.nozAt.y - k * 0.03, this.nozAt.z - k * 0.17); o.scale.setScalar(1 + 0.06 * k); } }
    const F = calm ? 1 : 1 + 0.07 * Math.sin(t * 13) + 0.05 * Math.sin(t * 29); this.fire.color.setScalar(0.72 * e('heat', heat, 12) * F); this.muzzle.color.setScalar(e('bore', bore, 16) * F); this.eyeM.color.setRGB(1, 0.2, 0.05).multiplyScalar(e('eye', eye, 12) * 1.25);
    if (this.torn > 0) this.noz.visible = this.spit.visible = false; this.glows(dt, s === 'swell' || s === 'split' ? 0.95 : s === 'flat' ? 0.25 : 0.6); this.sheds(dt, this.w); this.showWave(this.shock);
    { const on = s === 'burn'; for (const o of this.jet) { o.visible = on; if (on) { o.position.set(this.x + Math.sin(this.face) * 1.05, 1.15, this.z + Math.cos(this.face) * 1.05); o.rotation.set(0.085, this.face, 0, 'YXZ'); } } if (on) { this.jetM.uniforms.t.value = calm ? t * 0.4 : t; this.jetM.uniforms.F.value = Math.min(1, q * 6) * Math.min(1, this.st / 0.3); } }
    this.showDisc(this.ring, s === 'draw', this.x, this.z, BELLOWS.drawR, BELLOWS.slamR / BELLOWS.drawR * q);
    if (s === 'swell') this.showLane(this.path, SIGNS.strips, BELLOWS.flyW * 2, (this.long || 1) + 1.4, q); else if (s === 'gulp' || s === 'burn') this.showLane(this.path, SIGNS.strips || s === 'burn', BELLOWS.burnW * 2, BELLOWS.burnLong, s === 'burn' ? 1 : q); else this.showLane(this.path, SIGNS.strips && s === 'blast', BELLOWS.blastWide, BELLOWS.blastLong, q);
    for (const c of this.drops) this.showDisc(c.d, this.dropT > 0, c.x, c.z, BELLOWS.cinderR, 1 - this.dropT / BELLOWS.cinderWarn);
    this.end(dt, cam); this.m.userData.wound.value = Math.min(0.42, this.m.userData.wound.value); this.bar.visible = false; this.root.scale.multiplyScalar(1.4);
  }
}
