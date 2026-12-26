/* The Silt Eel: it hunts from six holes of black water. Watch which one boils. It bursts up there, turns with you, draws back and spits a line of silt that leaves slowing pools.
   At half its life it tears the hooks out of its flesh: now it breaks the ground wherever you stand, three times running, mows the ring with its neck, and spits silt into the sky.
   Rules are in step(), movement of the parts is in pose(). Its body is shaped in eel.js. */
import * as T from './three.module.min.js';
import { grim } from './gore.js';
import { eelShapes, pitShapes, SPINE, JAW, EYES, HOOKS } from './eel.js';
import { SKIN } from './eel-skin.js';
import { picture } from './sculpt.js';
import { Guardian } from './guardian.js';
import { SKINS, wear } from './skins.js';
import { place, strip, breaks } from './bodies.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, _v = new T.Vector3();
export const EEL = { r: 0.8, hp: 1900, under: 1.5, reach: 1.7, burst: 14, up: 4.4, sprayWarn: 0.75, sprayLen: 8, sprayWide: 1.5, spray: 10, siltR: 1.4, siltFor: 6, slow: 0.25,
  chase: 1.05, chaseR: 1.9, chaseHit: 15, coil: 0.95, mow: 0.5, mowR: 4.7, mowA: 1.15, mowHit: 17, spew: 0.9, fall: 1.3, dropR: 1.3, dropHit: 11, drops: 5 };
let eelKit = null;
export class SiltEel extends Guardian {
  constructor(scene, calm) {
    super(scene, calm, EEL, 3.1, 0.35); const k = eelKit = eelKit || { ...eelShapes(), pit: pitShapes(), map: picture(SKIN) }; this.boss = true; this.name = 'The Silt Eel'; this.push = 0; this.glow = 0.05;
    this.m = grim(new T.MeshStandardMaterial({ vertexColors: true, map: k.map, bumpMap: k.map, bumpScale: 3.5, roughness: 0.4, alphaTest: 0.5, side: T.DoubleSide, emissive: 0x000000 }), 1.15, true);
    /* the neck: seven joints from the ground to the head, the skin bends over them */
    this.bones = SPINE.map((p, i) => { const b = new T.Bone(), o = i ? SPINE[i - 1] : [0, 0, 0]; b.position.set(p[0] - o[0], p[1] - o[1], p[2] - o[2]); return b; }); this.bones.forEach((b, i) => { if (i) this.bones[i - 1].add(b); });
    const S = this.skin = new T.SkinnedMesh(k.body, this.m); S.castShadow = S.receiveShadow = true; S.frustumCulled = false; this.bod.add(S); S.add(this.bones[0]); S.updateMatrixWorld(true); S.bind(new T.Skeleton(this.bones));
    const on = (p, b) => p.map((v, i) => v - SPINE[b][i]), head = this.bones[6]; this.jaw = new T.Group(); this.jaw.position.set(...on(JAW, 6)); head.add(this.jaw); this.part(k.jaw, this.jaw).frustumCulled = false; this.hooks = HOOKS.map(([p, b]) => { const o = this.part(k.hook, this.bones[b], ...on(p, b)); o.v = 0; return o; });
    this.eyeM = new T.MeshBasicMaterial({ color: 0xfff0a0, toneMapped: false }); for (const p of EYES) this.part(this.kit.eye, head, ...on(p, 6), this.eyeM).scale.set(0.03, 0.036, 0.04);
    /* the six places it can come up: heaved slabs round black water; a mound of mud is thrown up round it wherever it stands */
    const mud = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: T.DoubleSide }), wet = new T.MeshStandardMaterial({ color: 0x06090a, roughness: 0.12, metalness: 0.2 }), lay = (geo, mt) => { const o = new T.Mesh(geo, mt); o.receiveShadow = true; o.castShadow = mt === mud; return o; };
    this.grates = [[-6.5, -0.8], [6, -3.6], [-5.5, 4.2], [4.8, 5], [1.2, -4.4], [1.6, 2.2]].map(([x, z], i) => { const g = new T.Group(); g.add(lay(k.pit.hole, mud), lay(k.pit.water, wet)); g.rotation.y = i * 2.3; g.position.set(x, 0.02, z); g.visible = false; scene.add(g); return { g, x, z }; });
    this.mound = lay(k.pit.churn, mud); this.mound.visible = false; scene.add(this.mound);
    this.ring = this.disc(0x8fe0d0, 0xd0fff4); this.path = this.lane(0x8fe0d0);
    this.silt = [0, 1, 2, 3].map(() => { const d = this.disc(0x6fd0b8, 0x2f6a64); d.q[1].material.opacity = 0.42; return { d, t: 0, x: 0, z: 0 }; });
    /* the second half: free of its hooks, gills spread, and new holes torn wherever it comes up */
    this.halves({ title: 'The Silt Eel, Unhooked', veins: 0x2ce8c0, brood: 'soot', long: 2.7, says: ['The Silt Eel tears at the hooks in its flesh!', 'It is loose! It comes up under your feet now. Keep moving, and stay out of the arc when it lies low.'] });
    this.lost = this.hooks.map((o, i) => this.loose(o.geometry, this.m, 1.3, { x: 1.4, y: 0.06, z: 0.3, turn: 0.8 + i * 1.7 }));
    this.fresh = [0, 1, 2].map(i => { const g = new T.Group(); g.add(lay(k.pit.hole, mud), lay(k.pit.water, wet)); g.rotation.y = i * 1.9; g.visible = false; scene.add(g); return { g, x: 0, z: 0 }; }); this.arc = this.wedge(EEL.mowA, 0x5fe0c8, 0xd0fff4); this.rain = Array.from({ length: EEL.drops }, () => ({ d: this.disc(0x6fd0b8, 0xd0fff4), t: 0, x: 0, z: 0 }));
    this.wants = SKINS.eel; this.reskin();
  }
  /* its sculpted body, on seven joints from the ground to the head as before, with a jaw, and gills that spread by the number the older ones were bent by. The hooks in its side are joints that vanish when they tear out; the ones that lie about then are the older ones */
  fit(H, B) {
    const M = [0], old = new T.MeshStandardMaterial({ vertexColors: true, map: eelKit.map, roughness: 0.55, metalness: 0.4, side: T.DoubleSide }), on = {}; for (const s of this.lost) s.o.material = old; strip(this); this.skin.skeleton.dispose(); this.skin = { morphTargetInfluences: M };
    this.bones = [0, 1, 2, 3, 4, 5, 6].map(i => { const g = place(new T.Group(), H, 'b' + i, i ? 'b' + (i - 1) : undefined); (i ? on['b' + (i - 1)] : this.bod).add(g); return on['b' + i] = g; });
    const joint = (n, up) => { const g = on[n] = place(new T.Group(), H, n, up); on[up].add(g); return g; }; this.jaw = joint('jaw', 'b6'); this.hooks = [breaks(joint('hook0', 'b1')), breaks(joint('hook1', 'b2'))]; for (const o of this.hooks) o.v = 0;
    for (const [n, sd] of [['gillL', 1], ['gillR', -1]]) { const g = joint(n, 'b6'), up = g.updateMatrix; g.updateMatrix = () => { g.rotation.set(0, sd * 0.35 * M[0], 0); g.scale.set(1 + 1.1 * M[0], 1 + 0.1 * M[0], 1); up.call(g); }; }
    wear(this, B, on, this.eyeM.color);
  }
  bursts(w) { this.hooks.forEach((o, i) => { const p = o.getWorldPosition(_v), sd = i ? -1 : 1; this.shed(this.lost[i], p.x, p.y, p.z, Math.cos(this.face) * 2.4 * sd, 3.6 + i, -Math.sin(this.face) * 2.4 * sd); }); if (w.fx) { w.fx.flash(this.x, 2.4, this.z, 0x5fe8d0, 4, 0.3); w.fx.ring(this.x, this.z, 3, 0x5fe8d0, 0.4); } if (w.gore) w.gore.pool(this.x + Math.sin(this.face), this.z + Math.cos(this.face), this.kind, 2.4); }
  /* in the second half it needs no old hole: it breaks the ground where the hero stands */
  chase(w) { const P = w.P, g = this.fresh[this.hole = ((this.hole || 0) + 1) % 3], lead = 0.25; let x = clamp(P.x + (P.vx || 0) * lead, -9, 9), z = clamp(P.z + (P.vz || 0) * lead, -6, 6); for (let i = 0; i < 24 && w.blocked(x, z, 0.95); i++) { const a = i * 2.4, r = 0.35 + i * 0.11; x = clamp(P.x + Math.sin(a) * r, -9, 9); z = clamp(P.z + Math.cos(a) * r, -6, 6); } g.x = x; g.z = z; g.g.position.set(x, 0.02, z); g.g.visible = true; this.at = g; this.from = { x: this.x, z: this.z }; this.x = x; this.z = z; this.dug = true; this.kx = this.kz = 0; this.set('rise', EEL.chase); }
  quiet() { if (this.arc) { this.arc.visible = false; for (const o of this.rain) { o.t = 0; o.d.visible = false; } } this.ring.visible = this.path.visible = false; for (const s of this.silt) { s.t = 0; s.d.visible = false; } }
  gone() { super.gone(); this.quiet(); this.mound.visible = false; this.from = null; for (const g of [...this.grates, ...this.fresh]) g.g.visible = false; }
  fell() { this.quiet(); this.from = null; }
  dive(w, first) {   // go under and choose the next grate: one near the hero, never the same one twice
    const P = w.P, ok = this.grates.filter(g => g !== this.at && !w.blocked(g.x, g.z, 0.9)).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)); this.at = ok[Math.min(ok.length - 1, (first ? 1 : 0) + (Math.random() * 2 | 0))] || this.grates[0];
    this.from = first ? null : { x: this.x, z: this.z };   /* it is still seen sliding down the hole it leaves */
    this.x = this.at.x; this.z = this.at.z; this.dug = true; this.set('rise', EEL.under + (first ? 0.8 : 0)); this.kx = this.kz = 0;
  }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.called = false; this.at = this.from = null; this.quiet(); for (const g of this.fresh) g.g.visible = false; this.chasing = 0; this.turn = 0; for (const o of this.hooks) o.visible = true; for (const g of this.grates) g.g.visible = true; this.first = true; this.dug = true; }
  step(dt, w) {
    if (!this.on) return; if (this.first) { this.first = false; this.dive(w, true); }
    const { P, d, off } = this.tick(dt, w), s = this.state, two = this.half === 2, mad = !two && this.hp < this.top * 0.62; this.kx = this.kz = 0;
    for (const o of this.silt) if (o.t > 0) { o.t -= dt; if (!P.down && Math.hypot(P.x - o.x, P.z - o.z) < EEL.siltR) w.slowFor(EEL.slow); }
    for (const o of this.rain) if (o.t > 0) { o.t -= dt; if (o.t < 0.5 && !this.calm && w.trail) w.trail(o.x, 0.2 + o.t * 14, o.z, 0x4fae9a); if (o.t <= 0) { w.cloud(o.x, o.z, EEL.dropR, 0x6fd0b8); w.puff(o.x, o.z, 0, 0, 3); if (!P.down && Math.hypot(P.x - o.x, P.z - o.z) < EEL.dropR) w.hurt(EEL.dropHit, o.x, o.z, 4); const p = this.silt.find(q => q.t <= 0); if (p) { p.x = o.x; p.z = o.z; p.t = EEL.siltFor * 0.6; } } }
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (this.turning(dt, w, d)) { this.from = null; }
    else if (s === 'walk') { this.set('up', 0.7); this.chasing = 0; }
    else if (s === 'rise') { if (this.st <= 0) { this.dug = false; w.slam(this.x, this.z); w.cloud(this.x, this.z, EEL.reach, 0x8fe0d0); if (d < (two ? EEL.chaseR : EEL.reach)) w.hurt(two ? EEL.chaseHit : EEL.burst, this.x, this.z, 9); this.face = Math.atan2(P.x - this.x, P.z - this.z); this.set('up', EEL.up * (mad ? 0.8 : 1)); this.cd = 0.7; this.sprays = mad ? 3 : 2; if (two) { if (--this.chasing > 0) this.set('up', 0.55); else { this.chasing = 0; this.set('up', 2.6); } } } }
    else if (s === 'coil') { if (this.q() < 0.3) this.face += clamp(off, -3 * dt, 3 * dt); if (this.st <= 0) { this.mid = this.face; this.sw = -this.dir2; this.struck = false; this.set('mow', EEL.mow); if (w.growl) w.growl(this); } }
    else if (s === 'mow') { const a = this.mid + this.sw * EEL.mowA * (this.q() * 2 - 1); this.face = a; const A = Math.atan2(P.x - this.x, P.z - this.z), g = Math.atan2(Math.sin(A - a), Math.cos(A - a)), in2 = Math.abs(Math.atan2(Math.sin(A - this.mid), Math.cos(A - this.mid))) < EEL.mowA; if (!this.calm) w.puff(this.x + Math.sin(a) * 3.4, this.z + Math.cos(a) * 3.4, 0, 0, 1); if (!this.struck && in2 && d < EEL.mowR && Math.abs(g) < 0.24 && w.hurt(EEL.mowHit, this.x, this.z, 9)) this.struck = true; if (this.st <= 0) this.set('up', 2.3); }
    else if (s === 'spew') { if (this.st <= 0) { this.rain.forEach((o, i) => { const a = i * 1.571 + Math.random() * 0.7, r = i ? 1.9 + Math.random() * 1.5 : 0; o.x = clamp(P.x + Math.sin(a) * r, -9.5, 9.5); o.z = clamp(P.z + Math.cos(a) * r, -6.5, 6.5); o.t = EEL.fall + i * 0.14; o.t0 = o.t; }); this.set('up', 2.2); } }
    else if (s === 'up') {
      this.face += clamp(off, -2.5 * dt, 2.5 * dt);
      if (!this.called && this.hp < this.top * 0.5) { this.called = true; for (const sd of [1, -1]) w.summon('soot', this.x + sd * 2, this.z); w.tell('The Silt Eel calls its Ashwings!'); }
      if (two) { if (this.st <= 0) { if (w.calmDown || !w.inView(this)) this.set('up', 0.4); else if (this.chasing > 0) this.chase(w); else { let n = this.turn++ % 3; if (n === 1 && d > EEL.mowR + 0.6) n = 0; if (n === 0) { this.chasing = 3; this.chase(w); } else if (n === 1) { this.dir2 = Math.random() < 0.5 ? 1 : -1; this.set('coil', EEL.coil); } else this.set('spew', EEL.spew); } } }
      else if (this.st <= 0) this.dive(w); else if (!w.calmDown && this.cd <= 0 && this.sprays > 0 && w.inView(this)) { this.sprays--; this.keep = this.st; this.set('aim', EEL.sprayWarn); }
    }
    else if (s === 'aim') { if (this.q() < 0.33) this.face += clamp(off, -3 * dt, 3 * dt); if (this.st <= 0) {
        const fx = Math.sin(this.face), fz = Math.cos(this.face), along = (P.x - this.x) * fx + (P.z - this.z) * fz, side = Math.abs((P.x - this.x) * fz - (P.z - this.z) * fx); if (along > 0 && along < EEL.sprayLen && side < EEL.sprayWide / 2) w.hurt(EEL.spray, this.x, this.z, 5);
        const o = this.silt.find(q => q.t <= 0) || this.silt[0], far = clamp(along, 2, EEL.sprayLen - 1); o.x = clamp(this.x + fx * far, -9.5, 9.5); o.z = clamp(this.z + fz * far, -6.5, 6.5); o.t = EEL.siltFor; w.cloud(o.x, o.z, EEL.siltR, 0x8fe0d0);
        this.set('spray', 0.35); } }
    else if (s === 'spray') { if (this.st <= 0) { this.set('up', Math.max(0.6, this.keep - EEL.sprayWarn - 0.35)); this.cd = 0.9; } }
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, e = (n, to, r) => this.e(n, to, r, dt), calm = this.calm, under = s === 'rise', die = s === 'die', w1 = calm ? 0 : Math.sin(t * 1.7), w2 = calm ? 0 : Math.sin(t * 2.2 + 0.8), w3 = calm ? 0 : Math.sin(t * 1.7 - 1.1);
    /* low: how the root of the neck leans; mid and high: how the rest curls; nod: the head; gape: the jaw; gill: the frills */
    let low = 0.05 + w2 * 0.03, mid = w2 * 0.05, high = 0.03 - w2 * 0.05, nod = w3 * 0.05, gape = -0.2 + w2 * 0.05, gill = 0.12 + 0.1 * w3, sway = w1 * 0.07, twist = w3 * 0.06, eye = 1, rate = 12;
    if (s === 'aim') { const k = soft(q * 1.25), tr = calm ? 0 : Math.sin(t * 34) * 0.012 * k; low = -0.16 * k; mid = -0.34 * k; high = 0.2 * k + tr; nod = 0.26 * k; gape = -0.2 + 0.3 * k; gill = k; sway = w1 * 0.07 * (1 - k); twist = tr * 2; eye = 1 + q; }   /* it draws back like a snake, frills spread, before it spits */
    if (s === 'spray') { low = 0.2; mid = 0.34; high = 0.16; nod = -0.3; gape = 0.2; gill = 0.8; sway = twist = 0; rate = 40; }
    if (this.half === 2 && s !== 'aim') { gill = Math.max(gill, 0.75 + 0.2 * w3); gape += 0.14; eye = 1.7; sway *= 1.6; }
    if (s === 'split') { const b = !this.did, sh = calm ? 0 : Math.sin(t * 23); low = b ? 0.35 + 0.1 * sh : -0.22; mid = b ? 0.6 : -0.3; high = b ? 0.5 : -0.1; nod = b ? 0.3 + 0.12 * sh : -0.45; gape = b ? 0.05 : 0.38; gill = b ? 0.3 : 1; sway = b ? 0.34 * Math.sin(t * 9) * (calm ? 0.3 : 1) : 0; rate = b ? 9 : 16; eye = 1 + q; }
    if (s === 'coil') { const k = soft(q * 1.3); low = 0.45 * k; mid = -0.5 * k; high = -0.2 * k; nod = 0.45 * k; gape = 0.25 * k; gill = 1; sway = this.dir2 * 0.5 * k; eye = 2; rate = 9; }   /* it leans down to one side, before it mows */
    if (s === 'mow') { low = 1.2; mid = 0.2; high = 0; nod = -0.35; gape = 0.35; gill = 0.5; sway = -this.sw * 0.4; eye = 2; rate = 22; }
    if (s === 'spew') { const k = soft(q * 1.4); low = -0.12 * k; mid = -0.3 * k; high = -0.35 * k; nod = -0.75 * k; gape = 0.4 * k; gill = 1; sway = twist = 0; eye = 1.8; }
    if (this.reel > 0 && !die && !calm) { const r = this.reel / 0.28; high -= 0.12 * r; nod -= 0.22 * r; twist += 0.2 * r; gape += 0.15 * r; gill += 0.4 * r; }
    const F = die ? Math.min(1, (this.fallA || 0) / 1.4) : 0; if (die) { low = 0.1 * (1 - F); mid = 0.1 * (1 - F); high = -0.34 * F; nod = 0.12 - 0.85 * F; gape = 0.02; gill = 0.3; sway = 0.05; twist = 0.3 * F; eye = 0; }
    const U = e('up', under ? 0 : 1, under ? 11 : 9); if (this.from && (!under || U < 0.04)) this.from = null; const X = this.from ? this.from.x : this.x, Z = this.from ? this.from.z : this.z;
    this.root.visible = true; this.root.position.set(X, 0, Z); this.root.rotation.y = this.face; this.bod.visible = U > 0.03; this.bod.position.y = (U - 1) * 2.75; this.bod.rotation.set(0, 0, 0);
    const B = this.bones, L = e('low', low, rate), M = e('mid', mid, rate), H = e('high', high, rate), N = e('nod', nod, rate), W = e('sway', sway, 8), V = e('twist', twist, 10); this.bend = [L, M * 0.5, M * 0.5, H * 0.5, H * 0.5, N * 0.4, N * 0.6];
    this.bend.forEach((a, i) => B[i].rotation.set(a, i > 2 ? V * 0.25 : 0, W * (i < 5 ? 0.55 : -0.7)));
    this.jaw.rotation.x = e('gape', gape, rate); this.skin.morphTargetInfluences[0] = e('gill', gill, s === 'aim' ? 16 : 9);
    /* the hooks hang by their chains and lag behind every move */
    const pull = clamp((W + L * 0.4 + M * 0.5 - (this.was2 ?? 0)) / Math.max(dt, 0.004), -5, 5); this.was2 = W + L * 0.4 + M * 0.5; if (this.torn > 0) for (const o of this.hooks) o.visible = false; this.hooks.forEach((o, i) => { const a = o.rotation, sw = L + M * (i ? 1 : 0.5); if (!calm) { o.v += (-(a.x + sw) * 46 - pull * 5) * Math.min(dt, 0.03); o.v *= Math.exp(-1.6 * dt); } a.x = clamp(a.x + o.v * Math.min(dt, 0.03), -1.1, 1.1); a.z = 0.1 + 0.12 * Math.abs(w3) * (i ? 1 : 0.7); });
    this.eyeM.color.setRGB(1, 0.94, 0.63).multiplyScalar(0.35 + 0.65 * e('eye', eye, 12));
    { const m = this.mound, h = this.from ? U : under ? 0.75 * soft(q * 1.2) : 1; m.visible = h > 0.02; m.position.set(X, 0.01 + (under && !this.from && !calm ? Math.abs(Math.sin(t * 31)) * 0.04 * q : 0), Z); m.scale.set(0.9 + 0.1 * h, Math.max(0.02, h), 0.9 + 0.1 * h); }
    this.showDisc(this.ring, under && this.at, this.x, this.z, this.half === 2 ? EEL.chaseR : EEL.reach, q); if (under && this.at) this.at.g.position.y = 0.02 + (calm ? 0 : Math.abs(Math.sin(t * 38)) * 0.035 * q); for (const g of this.grates) if (g !== this.at || !under) g.g.position.y = 0.02;
    this.showLane(this.path, s === 'aim', EEL.sprayWide, EEL.sprayLen, q);
    for (const o of this.silt) this.showDisc(o.d, o.t > 0, o.x, o.z, EEL.siltR, 1);
    this.showWedge(this.arc, s === 'coil', this.face, EEL.mowR, q); for (const o of this.rain) this.showDisc(o.d, o.t > 0, o.x, o.z, EEL.dropR, 1 - o.t / (o.t0 || 1)); this.glows(dt, 0.75); this.sheds(dt, this.w);
    this.end(dt, cam); this.bar.visible = false; this.root.scale.multiplyScalar(1.3 + 0.1 * (this.half === 2 ? this.torn : 0));
  }
}
