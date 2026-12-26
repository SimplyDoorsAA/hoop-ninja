/* The Dimkeeper: it puts the corner braziers out, and in the dark your hits barely mark it. Shaped in dimkeeper.js.
   Walk up to a brazier to light it. With two or more lit it takes full damage. It sends drifting smoke and rows of flaring lines.
   At half its life it swallows every light there is and burns with them: from then on every hit counts, but it slips into smoke and comes back behind you, spills the stolen lights, and beats the floor three times over.
   Rules are in step(), movement of the parts is in pose(). The nearer it comes, the lower every light burns, itself too, until its red eyes are what you see;
   the warning marks are never dimmed, its edge stays lit, and its body shows again while it winds up. */
import * as T from './three.module.min.js';
import { grim } from './gore.js';
import { picture } from './sculpt.js';
import { Guardian } from './guardian.js';
import { dimShapes, GRIP, EYES } from './dimkeeper.js';
import { SKIN } from './dimkeeper-skin.js';
import { SKINS, wear } from './skins.js';
import { place } from './bodies.js';
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

export const DIM = { r: 0.8, hp: 2100, walk: 1.2, dark: 0.25, need: 2, snuffEvery: 9, snuffWarn: 1.6, smoke: 3, smokeGo: 2.1, smokeFor: 5.5, smokeR: 0.85, smokeHit: 10, lines: 3, lineGap: 2.7, lineWarn: 0.95, lineWide: 1.1, lineHit: 12,
  fade: 0.5, lost: 0.55, reap: 0.9, cut: 0.4, reach: 3.5, arc: 1.25, reapHit: 16, spill: 1, sparks: 7, sparkGo: 2.8, sparkR: 0.5, sparkHit: 10, rest: 1.7 };
let dimKit = null; const _q = new T.Quaternion(), _p = new T.Vector3();
/* thin threads of smoke off the dead wicks */
const SMOKE = `uniform float t, F; varying vec2 p; varying float k;
float h(vec2 a){return fract(sin(dot(a,vec2(41.3,289.1)))*43758.5);} float n(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){ float w=.1+.3*p.y, c=p.x-.5, a=smoothstep(w,0.,abs(c))*(.5+.5*n(vec2(p.x*3.+k,p.y*4.-t*.9)))*smoothstep(0.,.05,p.y)*pow(1.-p.y,1.3); gl_FragColor=vec4(.2,.185,.24,a*F);
#include <colorspace_fragment>
}`;
function blob(draw) { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d')); return new T.CanvasTexture(c); }
const glow = (g, x, y, r, stops) => { const q = g.createRadialGradient(x, y, 0, x, y, r); for (const [s, c] of stops) q.addColorStop(s, c); g.fillStyle = q; g.fillRect(0, 0, 128, 128); };
function makeDim() {
  const shape = dimShapes(), pos = [], uv = [], id = [], idx = [];
  shape.wicks.forEach(([x, y, z], i) => { for (const turn of [0.5, -0.7]) { const b = pos.length / 3; for (let j = 0; j <= 10; j++) for (const s of [0, 1]) { const w = (s - 0.5) * 0.085; pos.push(x + Math.cos(turn) * w, y + j / 10 * [0.3, 0.2, 0.13, 0.19, 0.28][i], z + 0.012 + Math.sin(turn) * w); uv.push(s, j / 10); id.push(i * 1.7); } for (let j = 0; j < 10; j++) { const a = b + j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } });
  const smoke = new T.BufferGeometry(); smoke.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); smoke.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); smoke.setAttribute('id', new T.Float32BufferAttribute(id, 1)); smoke.setIndex(idx);
  const puff = blob(g => { for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 5 + 2.2 * i, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r; glow(g, x, y, 30 - i * 0.7, i % 3 ? [[0, 'rgba(52,42,74,.62)'], [1, 'rgba(52,42,74,0)']] : [[0, 'rgba(176,160,224,.42)'], [1, 'rgba(150,135,200,0)']]); } });
  return { shape, map: picture(SKIN), smoke, puff, red: blob(g => glow(g, 64, 64, 64, [[0, 'rgba(255,70,40,1)'], [0.12, 'rgba(255,30,14,.7)'], [0.4, 'rgba(200,10,6,.2)'], [1, 'rgba(120,0,0,0)']])), pool: blob(g => glow(g, 64, 64, 64, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.8)'], [0.7, 'rgba(255,255,255,.3)'], [1, 'rgba(255,255,255,0)']])) };
}
export class Dimkeeper extends Guardian {
  constructor(scene, calm) {
    super(scene, calm, DIM, 3, 0.9); const k = dimKit = dimKit || makeDim(), S = k.shape; this.boss = true; this.name = 'The Dimkeeper'; this.push = 0.03;
    this.m = grim(new T.MeshStandardMaterial({ vertexColors: true, map: k.map, bumpMap: k.map, bumpScale: 3, roughness: 0.85, side: T.DoubleSide, emissive: 0x000000 }), 1.2, true);
    const gore = this.m.onBeforeCompile, D = this.dusk = { value: 0 }; this.m.customProgramCacheKey = () => 'dimkeeper'; this.m.onBeforeCompile = (sh, r) => { gore(sh, r); sh.uniforms.uDusk = D; sh.fragmentShader = sh.fragmentShader.replace('uniform float uWound;', 'uniform float uWound, uDusk;').replace('#include <opaque_fragment>', `{ float e = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition))); outgoingLight = outgoingLight * mix(1.0, 0.2, uDusk) + vec3(0.2, 0.17, 0.36) * pow(e, 2.6) * uDusk * smoothstep(-0.7, 0.5, normal.y); }
#include <opaque_fragment>`); };   /* its own body goes dark too, all but a thin cold edge */
    const joint = (up, base, ...ks) => { const g = new T.Group(), q = S.pivot(ks[0]); g.position.set(q[0] - base[0], q[1] - base[1], q[2] - base[2]); for (const n of ks) this.part(S[n], g); up.add(g); g.base = q; return g; }, O = [0, 0, 0];
    this.skirt = joint(this.bod, O, 'robe'); this.skin = this.skirt.children[0]; this.trunk = joint(this.bod, O, 'trunk'); this.trunk.rotation.order = 'YXZ'; const B = this.trunk.base; this.head = joint(this.trunk, B, 'head'); this.jaw = joint(this.head, this.head.base, 'jaw');
    this.arms = ['L', 'R'].map(e => { const o = joint(this.trunk, B, 'arm' + e); o.low = joint(o, o.base, 'fore' + e); return o; }); const f = this.arms[0].low.base; this.staff = this.part(S.snuffer, this.arms[0].low, GRIP[0] - f[0], GRIP[1] - f[1], GRIP[2] - f[2]);
    this.eyeM = new T.MeshBasicMaterial({ color: 0xff2408, toneMapped: false }); this.halo = new T.SpriteMaterial({ map: k.red, color: 0xffffff, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
    for (const x of [1, -1]) { this.part(this.kit.eye, this.head, x * EYES[0], EYES[1], EYES[2], this.eyeM).scale.set(0.017, 0.013, 0.012); const h = new T.Sprite(this.halo); h.position.set(x * EYES[0], EYES[1], EYES[2] + 0.035); h.scale.setScalar(0.15); h.renderOrder = 5; this.head.add(h); }
    this.wispM = new T.ShaderMaterial({ uniforms: { t: { value: 0 }, F: { value: 0.5 } }, vertexShader: 'attribute float id; varying vec2 p; varying float k; uniform float t; void main(){p=uv;k=id;vec3 q=position;float s=uv.y;q.x+=sin(t*1.3+s*6.+id)*.04*s+sign(position.x)*.05*s*s*step(.03,abs(position.x));q.z+=cos(t*1.1+s*5.+id*2.)*.04*s;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}', fragmentShader: SMOKE, transparent: true, depthWrite: false, side: T.DoubleSide }); this.wisp = this.part(k.smoke, this.trunk, 0, 0, 0, this.wispM); this.wisp.renderOrder = 4;
    this.pool = new T.Mesh(this.kit.flat, new T.MeshBasicMaterial({ color: 0x020104, map: k.pool, transparent: true, opacity: 0, depthWrite: false })); this.pool.rotation.x = -PI / 2; this.pool.renderOrder = 1; this.pool.visible = false; scene.add(this.pool);   /* the dark that goes with it, under every warning mark */
    this.ring = this.disc(0xb9a8ff, 0xddd4ff);
    this.puffs = [0, 1, 2].map(i => { const o = new T.Sprite(new T.SpriteMaterial({ map: k.puff, transparent: true, opacity: 0.95, depthWrite: false, rotation: i * 2 })); o.visible = false; o.renderOrder = 4; scene.add(o); return { o, d: this.disc(0x8a7fb0, 0x8a7fb0), t: 0, x: 0, z: 0 }; });
    this.rows = [0, 1, 2].map(() => this.lane(0xb9a8ff));
    /* the second half: the swallowed lights burn on its wicks and under its skin, and can be spilled */
    this.halves({ title: 'The Dimkeeper, Full of Light', veins: 0xb9a0ff, brood: 'soot', says: ['The Dimkeeper opens its mouth and drinks the lights!', 'Now it burns with what it stole, and every hit counts. When it slips away, it comes back behind you.'] });
    this.slice = this.wedge(DIM.arc, 0xb9a8ff, 0xe8e0ff); this.lightM = new T.SpriteMaterial({ map: k.pool, color: 0x7a5ce0, transparent: true, opacity: 0.6, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }); this.coreM = this.lightM.clone(); this.coreM.color.setHex(0xffffff);
    this.lit = S.wicks.map(([x, y, z]) => { const o = new T.Sprite(this.lightM); o.position.set(x, y + 0.05, z); o.renderOrder = 5; o.visible = false; this.trunk.add(o); return o; });
    this.sparks = Array.from({ length: DIM.sparks * 2 }, () => { const o = new T.Group(), a = new T.Sprite(this.lightM), b = new T.Sprite(this.coreM); a.scale.setScalar(1.05); b.scale.setScalar(0.3); a.renderOrder = b.renderOrder = 5; o.add(a, b); o.visible = false; scene.add(o); return { o, r: 0, a: 0, on: false, wait: 0 }; });
    this.wants = SKINS.dim; this.reskin();
    /* lamps burn lower near it. The game sets every lamp afresh each frame, so they are turned down only while the picture is drawn */
    const was = scene.onBeforeRender, after = scene.onAfterRender; let kept = null; this.low = 0;
    scene.onBeforeRender = (...a) => { was.apply(scene, a); if (!this.on || this.low < 0.01) return; if (!this.lamps) { this.lamps = []; scene.traverse(o => { if (o.isPointLight) this.lamps.push(o); }); } kept = this.lamps.map(l => { const i = l.intensity; if (i > 0) { l.getWorldPosition(_p); l.intensity = i * (1 - 0.62 * this.low * clamp(1.25 - Math.hypot(_p.x - this.x, _p.z - this.z) / 8, 0, 1)); } return i; }); };
    scene.onAfterRender = (...a) => { if (kept) { this.lamps.forEach((l, i) => l.intensity = kept[i]); kept = null; } after.apply(scene, a); };
  }
  /* its sculpted body: the snuffer, the smoke round it and the small lights stay, at the same height as before */
  fit(H, B) {
    const was = this.trunk.base, own = new Set([this.staff, this.wisp]), J = this.robed(H, o => own.has(o)), now = H.piv.trunk, f = H.piv.foreL; place(this.jaw, H, 'jaw', 'head'); for (const o of [this.wisp, ...this.lit]) for (const [i, k] of ['x', 'y', 'z'].entries()) o.position[k] += was[i] - now[i];
    this.staff.position.set(0.44 * 1.3 - f[0], 0.79 * 1.3 - f[1], 0.075 * 1.3 - f[2]); let i = 0; for (const o of this.head.children) if (o.isSprite) { const e = H.eyes[i++], h = H.piv.head; o.position.set(e[0] - h[0], e[1] - h[1], e[2] - h[2] + 0.03); o.scale.setScalar(0.13); }
    wear(this, B, { ...J, jaw: this.jaw }, this.eyeM.color);
  }
  bursts(w) { for (let b = w.farBrazier(), i = 0; b && i < 12; b = w.farBrazier(), i++) { w.snuff(b); w.cloud(b.x, b.z, 1.2, 0xb9a8ff); } if (w.fx) { w.fx.flash(this.x, 2.2, this.z, 0xc8b4ff, 5, 0.35); w.fx.ring(this.x, this.z, 3, 0xc8b4ff, 0.4); } }
  spillOut() { this.sparks.forEach((o, i) => { const two = i >= DIM.sparks; o.on = true; o.hit = false; o.r = 0.6; o.a = this.face + (i % DIM.sparks + (two ? 0.5 : 0)) / DIM.sparks * PI * 2; o.turn = two ? -0.16 : 0.16; o.wait = two ? 0.75 : 0; o.x = this.x; o.z = this.z; }); }
  /* where it comes back: behind the hero as seen from where it went, or wherever there is room beside them */
  behind(w) { const P = w.P, a = Math.atan2(P.x - this.x, P.z - this.z); for (const t of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, PI]) { const x = P.x + Math.sin(a + t) * 2.2, z = P.z + Math.cos(a + t) * 2.2; if (Math.abs(x) < 9.2 && Math.abs(z) < 6.2 && !w.blocked(x, z, 0.7)) { this.x = x; this.z = z; break; } } this.face = Math.atan2(P.x - this.x, P.z - this.z); this.kx = this.kz = 0; }
  quiet() { if (this.slice) { this.slice.visible = false; for (const o of this.sparks) { o.on = false; o.o.visible = false; } } this.more = 0; this.ring.visible = false; this.snuffAt = null; for (const p of this.puffs) { p.t = 0; p.o.visible = p.d.visible = false; } for (const L of this.rows) L.visible = false; this.rowT = 0; }
  gone() { super.gone(); this.quiet(); this.pool.visible = false; this.low = 0; }
  fell() { this.quiet(); }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.turn = 0; this.snuffT = DIM.snuffEvery; this.w = null; this.told = false; this.quiet(); }
  hit(dmg, hx, hz, kb) { if (this.dug) return { dmg: 0, front: false, dead: false }; const dark = this.half === 1 && this.w && this.w.litCount() < DIM.need; return super.hit(dark ? Math.max(1, Math.round(dmg * DIM.dark)) : dmg, hx, hz, kb); }
  step(dt, w) {
    if (!this.on) return; this.w = w; const { P, d, off } = this.tick(dt, w), s = this.state, two = this.half === 2, mad = !two && this.hp < this.top * 0.62; let go = 0;
    for (const o of this.sparks) if (o.on) { if ((o.wait -= dt) > 0) continue; o.r += DIM.sparkGo * dt; const a = o.a + o.r * o.turn, x = o.x + Math.sin(a) * o.r, z = o.z + Math.cos(a) * o.r; if (!o.hit && Math.hypot(P.x - x, P.z - z) < DIM.sparkR && w.hurt(DIM.sparkHit, x, z, 4)) o.hit = true; if (o.r > 11 || o.hit) o.on = false; }
    if (w.calmDown) this.quiet();
    for (const p of this.puffs) if (p.t > 0) { p.t -= dt; const dx = P.x - p.x, dz = P.z - p.z, l = Math.hypot(dx, dz) || 1; if (p.t < DIM.smokeFor - 0.8) { p.x += dx / l * DIM.smokeGo * dt; p.z += dz / l * DIM.smokeGo * dt; } if (p.t < DIM.smokeFor - 0.8 && l < DIM.smokeR && w.hurt(DIM.smokeHit, p.x, p.z, 4)) p.t = 0; }
    if (this.rowT > 0 && (this.rowT -= dt) <= 0) { w.slam(P.x, P.z); for (let i = 0; i < DIM.lines; i++) { const c = this.rowC + (i - 1) * DIM.lineGap, off2 = Math.abs((this.rowV ? P.x : P.z) - c); if (off2 < DIM.lineWide / 2) { w.hurt(DIM.lineHit, this.rowV ? c : P.x, this.rowV ? P.z : c, 5); break; } } if (this.more > 0 && s !== 'die') { this.more--; this.rowV = !this.rowV; this.rowC = this.rowV ? P.x : P.z; this.rowT = DIM.lineWarn; this.set('cast', 0.95); } }
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (this.turning(dt, w, d)) { this.more = 0; }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    /* into smoke, and out of it behind you with the pole already swung back */
    else if (s === 'fade') { if (this.st <= 0) { this.dug = true; this.set('lost', DIM.lost); w.cloud(this.x, this.z, 1.3, 0x8a7fb0); } }
    else if (s === 'lost') { if (this.st <= 0) { this.behind(w); this.dug = false; w.cloud(this.x, this.z, 1.3, 0xb9a8ff); this.set('reap', DIM.reap); } }
    else if (s === 'reap') { if (this.q() < 0.35) this.face += clamp(off, -3 * dt, 3 * dt); if (this.st <= 0) { w.slam(this.x + Math.sin(this.face) * 2, this.z + Math.cos(this.face) * 2); if (d < DIM.reach && Math.abs(off) < DIM.arc) w.hurt(DIM.reapHit, this.x, this.z, 9); this.set('cut', DIM.cut); } }
    else if (s === 'cut') { if (this.st <= 0) { if (--this.left > 0) this.set('fade', DIM.fade); else this.set('rest', DIM.rest); } }
    else if (s === 'spill') { if (!this.spilt && this.q() > 0.7) { this.spilt = true; this.spillOut(); w.slam(this.x, this.z); } if (this.st <= 0) this.set('rest', DIM.rest); }
    else if (s === 'rest') { if (this.st <= 0) { this.set('walk', 0); this.cd = 0.7; } }
    else if (s === 'snuff') { if (this.st <= 0) { if (this.snuffAt) { w.snuff(this.snuffAt); w.cloud(this.snuffAt.x, this.snuffAt.z, 1.2, 0xb9a8ff); } this.snuffAt = null; this.set('walk', 0); this.cd = 1; } }
    else if (s === 'cast') { if (this.st <= 0) { if (two) { if (this.rowT > 0 || this.more > 0) this.st = 0.05; else this.set('rest', DIM.rest - 0.4); } else { this.set('walk', 0); this.cd = mad ? 1.4 : 2.4; } } }
    else {
      this.face += clamp(off, -2 * dt, 2 * dt); if (d > 3.2 && this.reel <= 0 && !w.calmDown) go = DIM.walk;
      if (!two && !this.told && w.litCount() < DIM.need && this.seen) { this.told = true; w.tell('It barely feels your hits in the dark. Walk up to two corner braziers to light them!'); }
      if (!two && !w.calmDown && (this.snuffT -= dt) <= 0 && w.litCount() > DIM.need) { this.snuffT = DIM.snuffEvery; this.snuffAt = w.farBrazier(); if (this.snuffAt) { this.set('snuff', DIM.snuffWarn); w.tell('The Dimkeeper reaches for a brazier. It will go out!'); } }
      else if (!w.calmDown && this.cd <= 0 && w.inView(this)) {
        if (two) { const n = this.turn++ % 3; if (n === 0) { this.left = 2; this.set('fade', DIM.fade); } else if (n === 1) { this.spilt = false; this.set('spill', DIM.spill); } else { this.more = 2; this.rowV = Math.random() < 0.5; this.rowC = this.rowV ? P.x : P.z; this.rowT = DIM.lineWarn; this.set('cast', 0.95); } return; }
        if (this.turn++ % 2 === 0) { this.puffs.forEach((p, i) => { if (i < (mad ? 3 : 2)) { const a = this.face + (i - 1) * 0.9; p.x = this.x + Math.sin(a) * 1.2; p.z = this.z + Math.cos(a) * 1.2; p.t = DIM.smokeFor; } }); }
        else { this.rowV = Math.random() < 0.5; this.rowC = this.rowV ? P.x : P.z; this.rowT = DIM.lineWarn; }
        this.set('cast', 0.8); }
    }
    this.v += (go - this.v) * (1 - Math.exp(-6 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v);
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, e = (n, to, r) => this.e(n, to, r, dt), calm = this.calm, die = s === 'die', dark = this.half === 1 && this.w && this.w.litCount() < DIM.need, P = this.w && this.w.P, go = clamp(this.v / DIM.walk, 0, 1), sway = Math.sin(t * 1.7) * go;
    let y = 0.05 + (calm ? 0 : Math.sin(t * 1.4) * 0.045), pitch = 0.1 * go, lift = 0, hook = 0, claw = 0, dip = 0, jaw = 0.02 + (calm ? 0 : 0.02 * Math.sin(t * 1.9)), look = 0.12, turn = calm ? 0 : 0.1 * Math.sin(t * 0.8), back = 0.12 + 0.4 * go, bill = calm ? 0 : 0.35 * Math.sin(t * 1.1), eye = dark ? 1.5 : 1, rate = 10, show = 0;
    if (s === 'rise') { y = -3.1 * (1 - soft(q * 1.15)); rate = 60; jaw = 0.3 * (1 - q); }   /* it comes up out of the floor, horns first */
    if (s === 'snuff') { const a = soft(q / 0.45), b = soft((q - 0.72) / 0.28); lift = a; hook = a; dip = 0.2 * a + 0.75 * b; claw = 0.3 * a; pitch = -0.06 * a + 0.2 * b; look = -0.12 * a + 0.2 * b; jaw = 0.12 + 0.2 * b; eye = 2; show = 0.75; const A = this.snuffAt; if (A) turn = clamp(Math.atan2(Math.sin(Math.atan2(A.x - this.x, A.z - this.z) - this.face), Math.cos(Math.atan2(A.x - this.x, A.z - this.z) - this.face)), -1, 1) * 0.7 * a; }   /* reaches up and sets the bell down on a far flame, looking at the one it means */
    if (s === 'cast') { show = 0.8; eye = 2; rate = 14; if (this.rowT > 0) { const a = soft(q / 0.5), b = soft((q - 0.82) / 0.18); lift = 0.75 * a * (1 - b); claw = 0.9 * a * (1 - 0.6 * b); y += 0.22 * a * (1 - b); pitch = -0.12 * a + 0.3 * b; look = -0.15 * a + 0.3 * b; jaw = 0.1 + 0.26 * a; bill = a; } /* lifts the pole and beats the floor: the lines flare */ else { claw = 1.15 * soft(q / 0.3); dip = 0.45 * Math.sin(q * PI * 2); lift = 0.18; pitch = 0.12 * Math.sin(q * PI); jaw = 0.42 * soft(q / 0.3); look = -0.05; bill = 0.8; } }   /* breathes out its smoke past an open hand */
    let twist = 0, thin = 0; if (this.half === 2) { eye = 1.8; bill += 0.25; jaw += 0.1; }
    if (s === 'split') { const b = !this.did; pitch = b ? 0.3 * soft(q * 3) : -0.24; look = b ? 0.3 : -0.55; jaw = b ? 0.45 : 0.5; lift = b ? 0.1 : 1; claw = b ? 0.9 : 1.2; y = b ? 0 : 0.3 * Math.sin(Math.min(1, (q - 0.5) * 2) * PI); bill = b ? 0.2 : 1.4; eye = 1 + 2 * q; show = 1; rate = b ? 7 : 16; }
    if (s === 'fade') { thin = soft(q); bill = 1.5; claw = 0.6; show = 1; } if (s === 'lost') thin = 1;
    if (s === 'reap') { thin = 1 - soft(q * 4); twist = -1.05 * soft(q * 2.2); lift = 0.55; dip = -0.7 * soft(q * 2); hook = 0.5; pitch = -0.08; jaw = 0.4 * q; look = 0.1; eye = 2.4; show = 1; rate = 16; bill = 0.8; }
    if (s === 'cut') { twist = 1.25; lift = 0.35; dip = 1.15; pitch = 0.3; jaw = 0.45; claw = -0.3; rate = 30; bill = 1.3; show = 1; }
    if (s === 'spill') { const a = soft(q / 0.6), b = soft((q - 0.68) / 0.1); pitch = 0.32 * a * (1 - b) - 0.28 * b; claw = 0.5 * a + 0.8 * b; lift = 0.9 * b; look = 0.3 * a * (1 - b) - 0.45 * b; jaw = 0.1 + 0.4 * b; y += 0.25 * b; bill = 0.3 + b; eye = 2 + b; show = 1; rate = 14; }
    if (s === 'rest') { pitch = 0.26; look = 0.35; jaw = 0.2; lift = 0; eye = 0.8; y = 0; bill = 0.1; rate = 6; }
    if (this.reel > 0 && s === 'walk') { pitch = -0.16; look = 0.35; jaw = 0.3; claw = 0.35; turn = 0.35; rate = 20; show = 0.5; }
    const D = die ? soft((this.st0 - this.st) / 0.7) : 0; if (die) { y = 0; pitch = 0; look = -0.25 * D; jaw = 0.35 * D; turn = 0.35 * D; eye = 0; back = 0; bill = 0.3 * D; claw = 0; }
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; this.bod.position.y = e('y', y, rate); const X = e('pitch', pitch, rate); this.bod.rotation.set(X * 0.7, 0, 0.02 * sway);
    { const k = clamp(e('thin', thin, 40), 0, 1); this.bod.scale.set(1 - 0.93 * k, 1 + 0.35 * k, 1 - 0.93 * k); this.root.visible = s !== 'lost'; } this.trunk.rotation.set(X * 0.3, 0.04 * sway + e('twist', twist, s === 'cut' ? 26 : 9), 0.02 * sway); this.head.rotation.set(e('look', look, rate) * 0.8 - X * 0.4, e('turn', turn, 5), 0.05 * Math.sin(t * 0.6) * (calm || die ? 0 : 1) + 0.12 * D); this.jaw.rotation.x = e('jaw', jaw, rate);
    /* the left hand carries the snuffer upright, the right hangs open like a claw */
    const L = e('lift', lift, rate), H = e('hook', hook, rate), K = e('claw', claw, rate), [A, R] = this.arms;
    A.rotation.set(-0.12 - L * 1.45 - 0.15 * H - 0.05 * sway + 0.1 * D, 0, 0.04 + 0.18 * L + 0.3 * D); A.low.rotation.set(-1.15 + 0.3 * L + 0.45 * H + 0.75 * D, 0, 0);
    R.rotation.set(-0.08 + 0.12 * sway - 1.15 * K, 0, -0.04 - 0.35 * K - 0.35 * D); R.low.rotation.set(-0.35 - 0.35 * K + 0.25 * D, 0, 0.1 * K);
    _q.copy(A.quaternion).multiply(A.low.quaternion).invert(); this.staff.quaternion.copy(_q); this.staff.rotateX(0.06 + e('dip', dip, rate) - 0.4 * D); this.staff.rotateZ(-0.05 - 0.08 * L);
    const M = this.skin.morphTargetInfluences, spin = clamp(Math.atan2(Math.sin(this.face - (this.f0 ?? this.face)), Math.cos(this.face - (this.f0 ?? this.face))) / Math.max(dt, 0.004), -4, 4); this.f0 = this.face; M[0] = e('rs', die ? 0 : -0.22 * spin - 0.2 * sway, 5); M[1] = e('rb', back, 5); M[2] = e('rw', bill, 6);
    const near = P && !die && s !== 'rise' ? soft((7.5 - Math.hypot(P.x - this.x, P.z - this.z)) / 5) : 0, N = this.low = e('near', near, 4); this.dusk.value = e('dusk', this.half === 2 ? 0 : N * (dark ? 1 : 0.8) * (1 - show), 9);
    this.pool.visible = !die && s !== 'rise' && s !== 'lost'; this.pool.position.set(this.x, 0.022, this.z); this.pool.scale.setScalar(6 + 3 * N); this.pool.material.opacity = 0.3 + 0.45 * N;
    const E = e('eye', eye, 10); this.eyeM.color.setRGB(1, 1, 1).multiplyScalar(0.35 + 0.65 * E); this.halo.opacity = clamp(E * (0.28 + 0.4 * N) * (calm ? 1 : 0.94 + 0.06 * Math.sin(t * 5)), 0, 1); this.halo.visible = E > 0.03; this.glow = dark ? 0 : 0.03;
    this.wispM.uniforms.t.value = calm ? t * 0.3 : t; this.wispM.uniforms.F.value = 0.4 - 0.2 * this.dusk.value; this.wisp.visible = !die && s !== 'rise';
    const B = this.snuffAt; this.showDisc(this.ring, s === 'snuff' && !!B, B ? B.x : 0, B ? B.z : 0, 1.3, q);
    for (const p of this.puffs) { const on = p.t > 0; p.o.visible = on; this.showDisc(p.d, on, p.x, p.z, DIM.smokeR, 1); if (on) { p.d.q[1].scale.setScalar(DIM.smokeR * Math.min(1, (DIM.smokeFor - p.t) / 0.8)); p.o.position.set(p.x, 0.8 + (calm ? 0 : Math.sin(t * 3 + p.x) * 0.1), p.z); p.o.material.rotation += calm ? 0 : dt * 0.5; p.o.scale.setScalar(1.9 * Math.min(1, p.t * 2) * Math.min(1, 0.3 + (DIM.smokeFor - p.t) / 0.8)); } }
    this.rows.forEach((L2, i) => { const on = this.rowT > 0; L2.visible = on; if (on) { const c = this.rowC + (i - 1) * DIM.lineGap, f = 1 - this.rowT / DIM.lineWarn; L2.position.set(this.rowV ? c : -11, 0, this.rowV ? -8 : c); L2.rotation.y = this.rowV ? 0 : PI / 2; L2.q.forEach((o, k) => { const l = (this.rowV ? 16 : 22) * (k ? f : 1); o.scale.set(DIM.lineWide, Math.max(0.05, l), 1); o.position.z = l / 2; }); } });
    { const g = this.half === 2 && !die ? this.torn * (s === 'rest' ? 0.55 : 1) : 0, f = calm ? 1 : 0.88 + 0.12 * Math.sin(t * 13) * Math.sin(t * 7.7); this.lit.forEach((o, i) => { o.visible = g > 0.02; if (o.visible) o.scale.setScalar(g * f * (0.2 + 0.05 * Math.sin(t * 6 + i * 2))); }); this.glows(dt, s === 'rest' ? 0.3 : 0.6); }
    for (const o of this.sparks) { const on = o.on && o.wait <= 0; o.o.visible = on; if (on) { const a = o.a + o.r * o.turn; o.o.position.set(o.x + Math.sin(a) * o.r, 0.75 + (calm ? 0 : 0.12 * Math.sin(t * 5 + o.a * 3)), o.z + Math.cos(a) * o.r); } }
    if (s === 'spill' && !this.spilt) this.showDisc(this.ring, true, this.x, this.z, 1.7, q / 0.7);
    this.showWedge(this.slice, s === 'reap', this.face, DIM.reach, q); this.sheds(dt, this.w);
    this.end(dt, cam); this.bar.visible = false; this.root.scale.multiplyScalar(1.2);
  }
}
