/* The Threadwright: a horned skull in a heavy cocoon, shaped in threadwright.js. Rows of threads cross the hall and flare; stand in the gap. Webs slow you. It calls Burrowers.
   Rules are in step(), movement of the parts is in pose(). */
import * as T from './three.module.min.js';
import { grim } from './gore.js';
import { picture } from './sculpt.js';
import { Mob } from './monsters2.js';
import { wrightShapes, EYES } from './threadwright.js';
import { SKIN } from './threadwright-skin.js';
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

export const WRIGHT = { r: 0.75, hp: 2500, walk: 1.3, gap: 2.2, wide: 2.1, warn: 1.5, warn2: 2.0, hit: 12, webR: 1.5, webWarn: 0.8, webFor: 6 };
let wrKit = null; const hash = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); };
export class Threadwright extends Mob {
  constructor(scene, calm) {
    super(scene, calm, WRIGHT, 3.1, 0.7); const k = wrKit = wrKit || { shape: wrightShapes(), map: picture(SKIN) }, S = k.shape; this.boss = true; this.name = 'The Threadwright'; this.push = 0.03; this.glow = 0.03;
    this.m = grim(new T.MeshStandardMaterial({ vertexColors: true, map: k.map, bumpMap: k.map, bumpScale: 3, roughness: 0.78, side: T.DoubleSide, emissive: 0x000000 }), 1.15, true);
    const joint = (up, base, ...ks) => { const g = new T.Group(), q = S.pivot(ks[0]); g.position.set(q[0] - base[0], q[1] - base[1], q[2] - base[2]); for (const n of ks) this.part(S[n], g); up.add(g); g.base = q; return g; };
    this.trunk = joint(this.bod, [0, 0, 0], 'body', 'caught'); this.trunk.rotation.order = 'YXZ'; const B = this.trunk.base; this.caught = this.trunk.children[1];
    this.head = joint(this.trunk, B, 'head'); this.jaw = joint(this.head, this.head.base, 'jaw');
    this.eyeM = new T.MeshBasicMaterial({ color: 0xff2408, toneMapped: false }); for (const x of [1, -1]) this.part(this.kit.eye, this.head, x * EYES[0], EYES[1], EYES[2], this.eyeM).scale.set(0.024, 0.019, 0.016);
    this.arms = ['UL', 'UR', 'LL', 'LR'].map((e, i) => { const o = joint(this.trunk, B, 'arm' + e); o.low = joint(o, o.base, 'fore' + e); o.claw = joint(o.low, o.low.base, 'claw' + e); o.sd = i % 2 ? -1 : 1; o.top = i < 2; return o; });
    this.hang = [0, 1, 2].map(i => ({ g: joint(this.trunk, B, 'tat' + i), x: 0, z: 0, vx: 0, vz: 0, f: 5 + i * 0.7 }));   /* loose ends that swing behind what it does */
    this.rows = [0, 1].map(() => ({ t: 0, v: false, gap: 0, L: Array.from({ length: 10 }, () => this.lane(0xc9a8ff)) }));
    this.web = this.disc(0xd8d0e8, 0xd8d0e8); this.webs = [0, 1].map(() => ({ d: this.disc(0xe6e0f0, 0xa89ac8), t: 0, x: 0, z: 0 }));
  }
  quiet() { for (const R of this.rows) { R.t = 0; for (const L of R.L) L.visible = false; } this.web.visible = false; this.webT = 0; for (const b of this.webs) { b.t = 0; b.d.visible = false; } }
  gone() { super.gone(); this.quiet(); }
  fell() { this.quiet(); }
  spawn(x, z, face, wait) { super.spawn(x, z, face, wait); this.turn = 0; this.called = false; this.quiet(); }
  lines(R) { const half = R.v ? 11 : 8, out = []; for (let c = -half + 1.1, i = 0; c < half; c += WRIGHT.gap, i++) out.push(c); return out; }
  cast(R, v, P, both) { R.v = v; R.t = R.t0 = both ? WRIGHT.warn2 : WRIGHT.warn; const cs = this.lines(R), at = v ? P.x : P.z; let near = 0; cs.forEach((c, i) => { if (Math.abs(c - at) < Math.abs(cs[near] - at)) near = i; }); R.near = near; R.gap = clamp(near + (Math.random() < 0.5 ? 1 : -1), 0, cs.length - 1); }
  step(dt, w) {
    if (!this.on) return; const { P, d, off } = this.tick(dt, w), s = this.state, mad = this.hp < this.top * 0.35; let go = 0;
    if (w.calmDown) { for (const R of this.rows) R.t = 0; this.webT = 0; }
    let struck = false; for (const R of this.rows) if (R.t > 0 && (R.t -= dt) <= 0) { const cs = this.lines(R), at = R.v ? P.x : P.z; w.slam(P.x, P.z); if (!struck && cs.some((c, i) => i !== R.gap && Math.abs(c - at) < WRIGHT.wide / 2)) struck = w.hurt(WRIGHT.hit, R.v ? at : P.x, R.v ? P.z : at, 3); }
    if (this.webT > 0 && (this.webT -= dt) <= 0) { const b = this.webs.find(o => o.t <= 0) || this.webs[0]; b.x = this.webX; b.z = this.webZ; b.t = WRIGHT.webFor; }
    for (const b of this.webs) if (b.t > 0) { b.t -= dt; if (this.alive && Math.hypot(P.x - b.x, P.z - b.z) < WRIGHT.webR) w.slowFor(0.25); }
    if (s === 'die') { if (this.st <= 0) this.gone(); }
    else if (s === 'rise') { if (this.st <= 0) this.set('walk', 0); }
    else if (s === 'cast') { if (this.st <= 0) { this.set('walk', 0); this.cd = mad ? 1.9 : 2.5; } }
    else {
      this.face += clamp(off, -2.2 * dt, 2.2 * dt); if (d > 3.4 && this.reel <= 0 && !w.calmDown) go = WRIGHT.walk;
      if (!this.called && this.hp < this.top * 0.5) { this.called = true; for (const sd of [1, -1]) w.summon('dig', this.x + sd * 2.2, this.z + 1); w.tell('The Threadwright calls its Burrowers!'); }
      if (!w.calmDown && this.cd <= 0 && w.inView(this) && this.rows.every(R => R.t <= 0)) {
        if (this.turn++ % 3 === 2 && !mad) { this.webX = P.x; this.webZ = P.z; this.webT = WRIGHT.webWarn; }
        else { const v = Math.random() < 0.5; this.cast(this.rows[0], v, P, mad); if (mad) { const A = this.rows[0], B = this.rows[1]; this.cast(B, !v, P, true); const la = this.lines(A), lb = this.lines(B), ok = (i, j) => { if (i < 0 || j < 0 || i >= la.length || j >= lb.length) return false; const x = A.v ? la[i] : lb[j], z = A.v ? lb[j] : la[i]; return !w.blocked(x, z, 0.8) && !(Math.abs(x) > 8 && Math.abs(z) > 5); }; let best = null;   // the safe crossing is always next to where you stand, never in a pillar or a corner brazier
          for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1], [0, 0]].sort(() => Math.random() - 0.5)) if (ok(A.near + di, B.near + dj) && (!best || (di || dj))) { best = [A.near + di, B.near + dj]; if (di || dj) break; }
          if (best) { A.gap = best[0]; B.gap = best[1]; } else { A.gap = A.near; B.gap = B.near; } } if (this.turn < 3) w.tell('Threads cross the stones. Stand in the gap!'); }
        this.set('cast', 0.9); }
    }
    this.v += (go - this.v) * (1 - Math.exp(-6 * dt)); this.go(dt, w, Math.sin(this.face) * this.v, Math.cos(this.face) * this.v);
  }
  pose(dt, cam) {
    if (!this.on) return; const s = this.state, q = this.q(), t = this.age, e = (n, to, r) => this.e(n, to, r, dt), calm = this.calm, die = s === 'die', go = clamp(this.v / WRIGHT.walk, 0, 1), was = this.J.lean || 0;
    let y = 0.12 + (calm ? 0 : 0.05 * Math.sin(t * 1.5)), lean = 0.13 * go, lift = 0, pull = 0, jaw = 0.06 + (calm ? 0 : 0.05 * Math.max(0, Math.sin(t * 2.1))), look = -0.04, rate = 10, press = 0.25, quick = 1, eye = 1, spin = 0;
    if (s === 'rise') { y = mix(-3, 0.12, soft(q * 1.15)); rate = 60; spin = calm ? 0 : (1 - soft(q * 1.1)) * 5; lift = 1 - soft((q - 0.6) / 0.4); jaw = 0.3; }   /* winds up out of the floor like a spindle */
    if (s === 'cast') { const up = soft(q / 0.42), dn = soft((q - 0.62) / 0.14); lift = up * (1 - dn); pull = dn * (1 - soft((q - 0.86) / 0.14)); rate = 24; lean = -0.14 * lift + 0.24 * pull; y += 0.16 * lift - 0.05 * pull; jaw = 0.14 + 0.36 * Math.max(lift, pull); look = -0.2 * lift + 0.16 * pull; press = 0.4 + 0.6 * up; quick = 2.4; eye = 1 + 0.9 * up; }   /* gathers the threads high, then rips them down */
    if (this.reel > 0 && s === 'walk') { lean = -0.18; look = 0.28; jaw = 0.4; rate = 20; press = 1; quick = 3; }
    const D = die ? soft((this.st0 - this.st) / 0.8) : 0; if (die) { y = 0; lean = 0; look = -0.25 * D; jaw = 0.42 * D; press = 0; }
    this.root.visible = true; this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.face; this.bod.scale.set(1, 1, 1); this.bod.rotation.set(0, 0, 0); this.bod.position.y = e('y', y, rate);
    const X = e('lean', lean, rate), turn = clamp(Math.atan2(Math.sin(this.face - (this.f0 ?? this.face)), Math.cos(this.face - (this.f0 ?? this.face))) / Math.max(dt, 0.004), -4, 4); this.f0 = this.face; const roll = e('roll', die ? 0 : -0.05 * turn, 4);
    this.trunk.rotation.set(X, spin + (calm || die ? 0 : 0.07 * Math.sin(t * 0.8)), roll + (calm || die ? 0 : 0.03 * Math.sin(t * 1.1)));
    /* the head ticks from one side to the other, like something listening */
    const hn = Math.floor(t * 0.7), hf = soft((t * 0.7 - hn) / 0.1), tick = k => mix(hash(hn - 1, k), hash(hn, k), hf) - 0.5; this.head.rotation.set(e('look', look, rate) - X * 0.7, calm || die ? 0 : 0.34 * tick(3), (calm || die ? 0 : 0.36 * tick(7)) + 0.22 * D); this.jaw.rotation.x = e('jaw', jaw, rate);
    /* each arm keeps its own time: it holds dead still, then snaps to a new place, as a spider feels along its web */
    const L = e('lift', lift, rate), P = e('pull', pull, rate);
    this.arms.forEach((o, i) => { const up = o.top ? 1 : 0, r = (calm ? 0.35 : 0.9 + 0.55 * go + 0.17 * i) * (die ? 0 : 1); o.ph = (o.ph ?? i * 0.41) + dt * r * quick; const n = Math.floor(o.ph), f = o.ph - n, sn = soft(f / (calm ? 0.5 : 0.13)), a = k => (mix(hash(n - 1, i * 5 + k), hash(n, i * 5 + k), sn) - 0.5) * (1 - D), tap = Math.sin(PI * clamp(f / (calm ? 0.5 : 0.2), 0, 1)) * (1 - D), buzz = calm || die ? 0 : 0.05 * L * Math.sin(t * 41 + i * 2);
      o.rotation.set(0.42 * a(0) - 0.2 * tap - L * (up ? 1.35 : 1.0) + P * (up ? 0.35 : 0.2) + buzz - 0.35 * D, 0.3 * a(1) * o.sd - 0.25 * D * o.sd, o.sd * (0.08 + 0.22 * a(2) + 0.12 * tap + L * (up ? 0.5 : 0.62) - 0.12 * P - 0.16 * D));
      o.low.rotation.set(0.5 * a(3) - 0.35 * tap - L * (up ? 0.5 : 0.65) + P * 0.4 - (up ? 0.75 : 0.95) * D, 0.2 * a(1) * o.sd - 0.3 * D * o.sd, 0); o.claw.rotation.set(0.5 * a(4) + 0.4 * tap - 0.55 * L + 0.45 * P + 0.75 * D, 0, 0); });
    /* the ones inside push against the silk, each in its own time */
    const M = this.caught.morphTargetInfluences, pr = e('press', press, 5); for (let k = 0; k < 4; k++) { const w = calm ? 0.4 : soft(0.5 + 0.75 * Math.sin(t * (0.9 + 0.23 * k) + k * 1.9) + 0.12 * Math.sin(t * 5.3 + k * 3)); M[k] = die ? pr * 0.3 : clamp(pr * 0.55 + w * (0.35 + 0.45 * pr), 0, 1); }
    const hb = Math.min(dt, 0.033), kick = (X - was) / Math.max(dt, 0.004); for (const h of this.hang) { const f = h.f * h.f, tx = die ? 0 : -X + 0.22 * go - 0.05 * kick + (calm ? 0 : 0.06 * Math.sin(t * 1.7 + h.f * 3)), tz = die ? 0 : -roll - 0.12 * turn + (calm ? 0 : 0.05 * Math.sin(t * 1.3 + h.f * 2)); h.vx += ((tx - h.x) * f - h.vx * h.f * 0.5) * hb; h.vz += ((tz - h.z) * f - h.vz * h.f * 0.45) * hb; h.x = clamp(h.x + h.vx * hb, -0.15, 0.6); h.z = clamp(h.z + h.vz * hb, -0.35, 0.35); h.g.rotation.set(h.x, 0, h.z); }
    this.eyeM.color.setRGB(1, 0.9, 0.7).multiplyScalar(e('eye', eye, 12));
    for (const R of this.rows) { const cs = this.lines(R), f = 1 - R.t / (R.t0 || 1), len = R.v ? 16 : 22; R.L.forEach((G, i) => { const on = R.t > 0 && i < cs.length && i !== R.gap; G.visible = on; if (on) { G.position.set(R.v ? cs[i] : -11, 0, R.v ? -8 : cs[i]); G.rotation.y = R.v ? 0 : PI / 2; G.q.forEach((o, k) => { o.scale.set(WRIGHT.wide, len, 1); o.material.opacity = k ? 0.1 + 0.6 * f * f : 0.3; o.position.z = len / 2; }); } }); }
    this.showDisc(this.web, this.webT > 0, this.webX || 0, this.webZ || 0, WRIGHT.webR, 1 - this.webT / WRIGHT.webWarn);
    for (const b of this.webs) { this.showDisc(b.d, b.t > 0 && s !== 'die', b.x, b.z, WRIGHT.webR, 0.55); if (b.d.visible) b.d.q[0].material.opacity = 0.3 * Math.min(1, b.t); }
    this.end(dt, cam); this.bar.visible = false; this.root.scale.multiplyScalar(1.3);
  }
}
