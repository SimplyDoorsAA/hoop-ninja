/* A body that falls by its own weight. The trunk is one solid lump with its own mass and spin; arms, legs, head, tail and wings hang on it as jointed sticks.
   The blow that killed it pushes it, its strength leaves it within a moment, and gravity, the ground and rubbing do the rest, so no two falls are the same.
   Everything is worked out in small steps by moving points and then putting right what was broken (joints too long, joints bent too far, points under the ground). */
import * as T from './three.module.min.js';
const V = () => new T.Vector3(), a1 = V(), a2 = V(), a3 = V(), n1 = V(), d1 = V(), d2 = V(), t1 = V(), t2 = V(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), m1 = new T.Matrix4(), box = new T.Box3(), X = new T.Vector3(1, 0, 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* the outermost points of a shape in many directions: where a solid lump can touch the ground */
const DIRS = []; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) DIRS.push(new T.Vector3(x, y, z).normalize());
const skipMesh = o => !o.isMesh || o.isSkinnedMesh || !o.visible || o.userData.only || (o.material && o.material.transparent);

/* S: { core: the group that is the trunk, mass, push: how much of a blow it takes, up, top: how far a blow tips it, hold: seconds until its strength is gone, legs: seconds until the legs give,
   limbs: [{ o, low, mass, r: thickness, swing: how far (radians) from its rest it can go, rest: [x, y, z] added to the way it hangs, bend: how the lower half likes to bend, tip: its far end if the shape should not say, stiff }] } */
export class Ragdoll {
  constructor(m, S) {
    this.m = m; this.S = S; const root = m.root, g = S.core; this.g = g; root.updateMatrixWorld(true); this.scale = root.scale.x;
    const inLimb = new Set(); for (const L of S.limbs) L.o.traverse(o => inLimb.add(o)); for (const o of S.skip || []) o.traverse(q => inLimb.add(q));
    const Qg = this.qg0 = g.getWorldQuaternion(new T.Quaternion()), Pg = g.getWorldPosition(V()), inv = Qg.clone().invert(), pts = DIRS.map(() => [-1e9, V()]); box.makeEmpty();
    g.traverse(o => { if (inLimb.has(o) || skipMesh(o)) return; const p = o.geometry.attributes.position, st = Math.max(1, Math.floor(p.count / 700)); for (let i = 0; i < p.count; i += st) { a1.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).sub(Pg).applyQuaternion(inv); box.expandByPoint(a1); for (let k = 0; k < DIRS.length; k++) { const d = a1.dot(DIRS[k]); if (d > pts[k][0]) { pts[k][0] = d; pts[k][1].copy(a1); } } } });
    const c = this.c = box.getCenter(V()), h = box.getSize(V()).multiplyScalar(0.5); this.q = Qg.clone(); this.p = c.clone().applyQuaternion(Qg).add(Pg); this.v = V(); this.w = V(); this.im = 1 / S.mass; const k = S.mass * 0.32; this.ii = V().set(1 / (k * (h.y * h.y + h.z * h.z)), 1 / (k * (h.x * h.x + h.z * h.z)), 1 / (k * (h.x * h.x + h.y * h.y)));
    this.con = []; for (const [, q] of pts) { const r = q.sub(c).multiplyScalar(0.96); if (!this.con.some(o => o.distanceTo(r) < 0.07)) this.con.push(r.clone()); }
    this.vy0 = 0; this.t = 0; this.quiet = 0; this.sunk = 0; for (const r of this.con) this.sunk = Math.min(this.sunk, this.at(r, a1).y);   /* what is a little under the ground already comes up slowly, not with a jump */
    this.done = false; this.hitV = 0; this.pp = V(); this.pq = new T.Quaternion();
    this.L = S.limbs.map(l => { const o = l.o, low = l.low, end = low || o, A = o.getWorldPosition(V()), tipL = l.tip ? V().set(...l.tip) : far(end), Pq = o.parent.getWorldQuaternion(new T.Quaternion()), rel = inv.clone().multiply(Pq), Oq = o.getWorldQuaternion(new T.Quaternion()), K = low ? low.getWorldPosition(V()) : tipL.clone().applyMatrix4(end.matrixWorld), Z = low ? tipL.clone().applyMatrix4(low.matrixWorld) : null;
      const b = { l, o, low, low0: [K, Z].filter(Boolean).map(q => q.y), anchor: A.clone().sub(this.p).applyQuaternion(inv), rel, relInv: rel.clone().invert(), q0: o.quaternion.clone(), n: [K, Z].filter(Boolean), im: 1 / (l.mass / (low ? 2 : 1)), r: l.r, rr: [l.r, l.r], eR: null, qR: o.quaternion.clone() }; b.hull = [hull(o, low, A, Oq, K.distanceTo(A)), low ? hull(low, null, K, low.getWorldQuaternion(new T.Quaternion()), Z.distanceTo(K)) : null]; b.pr = b.n.map(q => q.clone()); b.pv = b.n.map(() => V());
      b.len1 = Math.max(0.03, K.distanceTo(A)); b.e0 = K.clone().sub(A).normalize().applyQuaternion(inv).applyQuaternion(b.relInv); b.eR = b.e0.clone();   /* the way it points now, seen from what it hangs on. eR, qR: the same a moment ago, so that a limb swinging right round never flips over */
      const way = (low ? low.position.clone() : tipL.clone()).normalize(); b.mid1 = way.clone(); if (l.rest) b.mid1.add(a1.set(...l.rest)).normalize(); b.max1 = l.swing;
      if (low) { b.ql0 = low.quaternion.clone(); b.len2 = Math.max(0.03, Z.distanceTo(K)); const OqI = Oq.clone().invert(); b.f0 = Z.clone().sub(K).normalize().applyQuaternion(OqI); b.mid2 = tipL.clone().normalize().applyAxisAngle(X, l.bend || 0); b.max2 = l.fold || 1; }
      return b; });
  }
  /* the push of the last blow. (x, z): the way it drove, k: how hard */
  blow(x, z, k, spin = 0) { const S = this.S; this.v.set(x * k * S.push, k * (S.up || 0), z * k * S.push); this.vy0 = this.v.y; this.vh = Math.hypot(this.v.x, this.v.z) + (S.run || 0.35); this.w.set(z * k * S.top, spin, -x * k * S.top); for (const b of this.L) b.pv.forEach((v, i) => v.copy(this.v).addScaledVector(a1.crossVectors(this.w, a2.copy(b.n[i]).sub(this.p)), 0.6)); }
  at(r, out) { return out.copy(r).applyQuaternion(this.q).add(this.p); }
  /* how easily the lump gives when pushed at arm r along n */
  give(r, n) { t1.crossVectors(r, n).applyQuaternion(q1.copy(this.q).invert()); return this.im + t1.x * t1.x * this.ii.x + t1.y * t1.y * this.ii.y + t1.z * t1.z * this.ii.z; }
  shove(r, n, s) { this.p.addScaledVector(n, s * this.im); t1.crossVectors(r, n).multiplyScalar(s); this.turn(t1); }
  turn(L) { t2.copy(L).applyQuaternion(q1.copy(this.q).invert()).multiply(this.ii).applyQuaternion(this.q); const q = this.q, x = t2.x * 0.5, y = t2.y * 0.5, z = t2.z * 0.5, { x: X0, y: Y, z: Z, w: W } = q; q.set(X0 + x * W + y * Z - z * Y, Y + y * W + z * X0 - x * Z, Z + z * W + x * Y - y * X0, W - x * X0 - y * Y - z * Z).normalize(); }
  /* keeps a stick at its length */
  link(b) { const K = b.n[0]; this.at(b.anchor, a1); n1.copy(K).sub(a1); let l = n1.length() || 1e-6; n1.divideScalar(l); a2.copy(a1).sub(this.p); const wb = this.give(a2, n1), s = (l - b.len1) / (wb + b.im); this.shove(a2, n1, s); K.addScaledVector(n1, -s * b.im);
    if (b.low) { const Z = b.n[1]; n1.copy(Z).sub(K); l = n1.length() || 1e-6; n1.divideScalar(l); const e = (l - b.len2) * 0.5; K.addScaledVector(n1, e); Z.addScaledVector(n1, -e); } }
  /* a joint only bends so far; while there is life in it, it also strives for the pose it had */
  bend(b, tone) { const K = b.n[0], Pq = q2.copy(this.q).multiply(b.rel); this.at(b.anchor, a1); d1.copy(K).sub(a1).normalize(); t1.copy(b.mid1).applyQuaternion(Pq); let c = clamp(d1.dot(t1), -1, 1), over = Math.acos(c) - b.max1;
    if (over > 0) { d2.crossVectors(d1, t1); if (d2.lengthSq() < 1e-8) d2.set(0, 0, 1); d2.normalize(); a3.copy(d1).applyAxisAngle(d2, over * 0.6).multiplyScalar(b.len1).add(a1); a2.copy(a3).sub(K); K.addScaledVector(a2, 0.8); if (b.low) b.n[1].addScaledVector(a2, 0.8); t1.copy(a1).sub(this.p); this.push(t1, a2, -0.2 / b.im); }
    if (tone > 0) { t1.copy(b.e0).applyQuaternion(Pq).multiplyScalar(b.len1).add(a1); a2.copy(t1).sub(K).multiplyScalar(tone); K.add(a2); }
    if (b.low) { const Z = b.n[1]; d1.copy(K).sub(a1).normalize(); this.upper(b, Pq, d1, q2); d2.copy(Z).sub(K).normalize(); t1.copy(b.mid2).applyQuaternion(q2); c = clamp(d2.dot(t1), -1, 1); over = Math.acos(c) - b.max2; if (over > 0) { a3.crossVectors(d2, t1); if (a3.lengthSq() < 1e-8) a3.set(0, 0, 1); a3.normalize(); d2.applyAxisAngle(a3, over * 0.6).multiplyScalar(b.len2).add(K); a2.copy(d2).sub(Z); Z.addScaledVector(a2, 0.7); K.addScaledVector(a2, -0.3); }
      if (tone > 0) { t1.copy(b.f0).applyQuaternion(q2).multiplyScalar(b.len2).add(K); Z.addScaledVector(a2.copy(t1).sub(Z), tone); } } }
  push(r, d, k) { this.p.addScaledVector(d, k * this.im); t1.crossVectors(r, d).multiplyScalar(k); this.turn(t1); }
  /* the turn of an upper limb whose stick points along dir (in the world), hanging on something turned by Pq */
  upper(b, Pq, dir, out) { a2.copy(dir).applyQuaternion(q1.copy(Pq).invert()); q1.setFromUnitVectors(b.eR, a2.normalize()); const x = Pq.x, y = Pq.y, z = Pq.z, w = Pq.w; return out.set(x, y, z, w).multiply(q1).multiply(b.qR); }
  floor(h) { const mu = this.S.rub || 0.55, ease = Math.max(0, 1 - this.t / 0.8), sunk = this.sunk * ease;
    for (const r of this.con) { this.at(r, a1); a1.y -= sunk; if (a1.y >= 0) continue; a2.copy(a1).sub(this.p); n1.set(0, 1, 0); const s = -a1.y / this.give(a2, n1), deep = -a1.y; this.shove(a2, n1, s); this.touch = true; if (deep / h > this.hitV) this.hitV = deep / h;
      this.at(r, a1); a3.copy(r).applyQuaternion(this.pq).add(this.pp); d1.copy(a1).sub(a3); d1.y = 0; const l = d1.length(); if (l > 1e-7) { d1.divideScalar(l); a2.copy(a1).sub(this.p); const wt = this.give(a2, d1), f = Math.min(l / wt, mu * s); this.shove(a2, d1, -f); } }
    for (const b of this.L) for (let i = 0; i < b.n.length; i++) { const q = b.n[i], r0 = b.rr[i], r = b.low0[i] < r0 ? r0 + (b.low0[i] - r0) * ease : r0; if (q.y < r) { const deep = r - q.y; q.y = r; const o = b.pr[i], dx = q.x - o.x, dz = q.z - o.z, l = Math.hypot(dx, dz) || 1, f = Math.min(1, mu * 1.4 * (deep + 0.0006) / l); q.x -= dx * f; q.z -= dz * f; } } }
  step(dt, shut) {
    if (this.done || dt <= 0) return; const S = this.S, N = 5, h = dt / N; this.touch = false;
    if (S.limp && this.t > S.limp && !this.limp) { this.limp = true; for (const b of this.L) b.im *= 10; }   /* from here on the legs are only dragged along: they no longer prop the body up */
    for (let n = 0; n < N; n++) { this.t += h; const t = this.t, tone = clamp(1 - t / S.hold, 0, 1), g = 9.8 * (S.fallK ? S.fallK(this) : 1.15);
      this.pp.copy(this.p); this.pq.copy(this.q); this.v.y -= g * h; if (S.force) S.force(this, h); this.p.addScaledVector(this.v, h); { const q = this.q, w = this.w, x = w.x * h * 0.5, y = w.y * h * 0.5, z = w.z * h * 0.5, X0 = q.x, Y = q.y, Z = q.z, W = q.w; q.set(X0 + x * W + y * Z - z * Y, Y + y * W + z * X0 - x * Z, Z + z * W + x * Y - y * X0, W - x * X0 - y * Y - z * Z).normalize(); }
      for (const b of this.L) for (let i = 0; i < b.n.length; i++) { b.pr[i].copy(b.n[i]); b.pv[i].y -= g * h; b.n[i].addScaledVector(b.pv[i], h); }
      for (let k = 0; k < 4; k++) { for (const b of this.L) { this.link(b); const own = b.l.life ? clamp(1 - t / b.l.life, 0, 1) : tone; this.bend(b, own * own * own * (b.l.stiff ?? 0.25)); } this.floor(h); }
      for (const b of this.L) { this.link(b); for (let i = 0; i < b.n.length; i++) { a1.copy(b.n[i]).sub(b.pr[i]); const l = a1.length(), far = 11 * h; if (l > far) b.n[i].copy(b.pr[i]).addScaledVector(a1, far / l); } }   /* nothing whips round faster than a limb can */
      this.v.copy(this.p).sub(this.pp).divideScalar(h); q1.copy(this.pq).invert(); q2.copy(this.q).multiply(q1); const s = (q2.w < 0 ? -2 : 2) / h; this.w.set(q2.x * s, q2.y * s, q2.z * s); const da = Math.exp(-(this.touch ? 2.6 : 0.5) * h); this.w.multiplyScalar(da); { const most = Math.max(0.2, this.vy0 - g * t * 0.9); if (this.v.y > most) this.v.y = most; const vh = Math.hypot(this.v.x, this.v.z); if (vh > this.vh) { this.v.x *= this.vh / vh; this.v.z *= this.vh / vh; } const sm = S.spin || 6; if (this.w.length() > sm) this.w.setLength(sm); }   /* nothing but the blow itself throws a body upward */ if (this.touch) { const f = Math.exp(-1.6 * h); this.v.x *= f; this.v.z *= f; if (this.v.y > 0) this.v.y *= S.bounce || 0.25; }
      const tired = Math.exp(-Math.max(0, t - (S.settle || 1.3)) * 4 * h); this.v.multiplyScalar(tired); this.w.multiplyScalar(tired);   /* it settles: nothing goes on trembling */
      for (const b of this.L) for (let i = 0; i < b.n.length; i++) { b.pv[i].copy(b.n[i]).sub(b.pr[i]).divideScalar(h).multiplyScalar(tired * Math.exp(-(b.l.air || 1.2) * h)); const sp = b.pv[i].length(); if (sp > 9) b.pv[i].multiplyScalar(9 / sp); } }
    if (shut) shut(this);
    let e = this.v.lengthSq() + this.w.lengthSq() * 0.05; for (const b of this.L) for (const v of b.pv) e = Math.max(e, v.lengthSq() * 0.4); this.quiet = e < 0.012 ? this.quiet + dt : 0; if (this.t > S.hold + 0.6 && this.quiet > 0.35 || this.t > (S.most || 5)) this.done = true;
  }
  /* it ran into something that stands there: moves everything by (dx, dz) */
  shift(dx, dz) { this.p.x += dx; this.p.z += dz; for (const b of this.L) for (const q of b.n) { q.x += dx; q.z += dz; } }
  /* puts the monster's joints where the body is */
  show() {
    const g = this.g, S = this.S; a1.copy(this.c).negate().applyQuaternion(this.q).add(this.p); g.parent.updateWorldMatrix(true, false); m1.copy(g.parent.matrixWorld).invert(); g.position.copy(a1.applyMatrix4(m1)); g.parent.getWorldQuaternion(q1).invert(); g.quaternion.copy(q1).multiply(this.q);
    const Pq = new T.Quaternion(), Uq = new T.Quaternion(), r = new T.Quaternion(); for (const b of this.L) { Pq.copy(this.q).multiply(b.rel); this.at(b.anchor, a1); d1.copy(b.n[0]).sub(a1).normalize(); this.upper(b, Pq, d1, Uq); b.o.quaternion.copy(Pq).invert().multiply(Uq); b.qR.copy(b.o.quaternion); b.eR.copy(d1).applyQuaternion(r.copy(Pq).invert()).normalize(); this.thick(b, 0, a1, Uq);
      if (b.low) { d2.copy(b.n[1]).sub(b.n[0]).normalize().applyQuaternion(r.copy(Uq).invert()); if (!b.fR) { b.fR = b.f0.clone(); b.qlR = b.ql0.clone(); } b.low.quaternion.setFromUnitVectors(b.fR, d2).multiply(b.qlR); b.fR.copy(d2); b.qlR.copy(b.low.quaternion); this.thick(b, 1, b.n[0], Uq.multiply(b.low.quaternion)); } } }
  /* how high the end of a limb has to be for its flesh to lie on the ground, the way it is turned now */
  thick(b, i, from, Q) { if (this.done) return; const N = b.n[i], H = b.hull[i]; let need = b.l.r * 0.5; for (const [v, t] of H) { a3.copy(v).applyQuaternion(Q); need = Math.max(need, N.y - (from.y + a3.y) / t); } b.rr[i] += (clamp(need, b.l.r * 0.5, 0.45) - b.rr[i]) * 0.3; }
}
/* the outermost points of one part of a limb, seen from its joint, each with how far along it lies (0.5 to 1.2) */
function hull(o, skip, A, Q, len) { const best = DIRS.map(() => [-1e9, null]), inv = Q.clone().invert(), out = []; const walk = q => { if (q === skip) return; if (!skipMesh(q)) { const p = q.geometry.attributes.position, st = Math.max(1, Math.floor(p.count / 300)); for (let i = 0; i < p.count; i += st) { a1.fromBufferAttribute(p, i).applyMatrix4(q.matrixWorld).sub(A).applyQuaternion(inv); DIRS.forEach((d, k) => { const s = a1.dot(d); if (s > best[k][0]) best[k] = [s, a1.clone()]; }); } } for (const c of q.children) walk(c); }; walk(o); for (const [, v] of best) if (v && !out.some(e => e[0].distanceTo(v) < 0.05)) { const t = v.length() / len; if (t > 0.5) out.push([v, Math.min(1.2, t)]); } return out; }
const FAR = new WeakMap(); function far(o) { let g = null; if (o.isMesh) g = o.geometry; else o.traverse(q => { if (!g && q.isMesh && !skipMesh(q)) g = q.geometry; }); if (!g) return new T.Vector3(0, -0.2, 0); let v = FAR.get(g); if (!v) { const p = g.attributes.position; let b = 0; v = V(); for (let i = 0; i < p.count; i++) { const l = p.getX(i) ** 2 + p.getY(i) ** 2 + p.getZ(i) ** 2; if (l > b) { b = l; v.fromBufferAttribute(p, i); } } FAR.set(g, v); } return v.clone().multiplyScalar(0.94); }
