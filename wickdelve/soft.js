/* Loose things on a sculpted body: rags that hang and swing, hair that gives a little. Used by bodies.js; any body with the same lists in its heading can use it.
   A rag is a ring of strips. Each strip is two short sticks on a hinge at the waist: gravity pulls them, the hips drag them along, they want to keep the shape they were sculpted in,
   they stay outside the legs and above the ground, and neighbours hold hands so the cloth does not tear. Everything is in the world's own directions, so a body that lies dead has its rag lying too. */
import * as T from './three.module.min.js';
const V = () => new T.Vector3(), a = V(), b = V(), c = V(), n = V(), rest = V(), now = V(), at = V(), one = new T.Vector3(1, 1, 1), q = new T.Quaternion(), qp = new T.Quaternion(), scl = V(), STEP = 1 / 60;
/* H: the heading of the body. joints: name -> { matrixWorld }. m: the monster (its age is the clock, so a pause or a held blow holds the cloth too) */
export function makeSoft(H, joints, m) {
  const P = k => new T.Vector3(...H.piv[k]), R = H.rag, hip = R && joints[R.on], home = R && P(R.on), strips = R ? R.strips.map((s, i) => { const [w, x, y] = s.map(p => new T.Vector3(...p).sub(home)); return { w, r1: x.clone().sub(w), r2: y.clone().sub(x), l1: x.distanceTo(w), l2: y.distanceTo(x), p1: V(), p2: V(), o1: V(), o2: V(), W: V(), t1: V(), t2: V(), a: joints[`rag${i}a`], b: joints[`rag${i}b`] }; }) : [];
  const N = strips.length, gap = strips.map((s, i) => { const t = strips[(i + 1) % N]; return [a.copy(s.w).add(s.r1).distanceTo(b.copy(t.w).add(t.r1)), a.add(s.r2).distanceTo(b.add(t.r2))]; });
  /* the legs as round sticks. A strip that was sculpted closer than the stick is thick may stay that close */
  const round = R ? R.round.map(([f, t, r]) => { const A = P(f).sub(home), B = P(t).sub(home), near = p => { b.copy(B).sub(A); return a.copy(p).sub(A).addScaledVector(b, -T.MathUtils.clamp(a.dot(b) / b.lengthSq(), 0, 1)).length() - 0.004; }; return { f: joints[f], t: joints[t], A: V(), B: V(), r: strips.map(s => [Math.min(r, near(c.copy(s.w).add(s.r1))), Math.min(r, near(c.copy(s.w).add(s.r1).add(s.r2)))]) }; }) : [];
  const hair = (H.hair || []).map(([k, on, most]) => ({ j: joints[k], on: joints[on], at: P(k).sub(P(on)), most, x: V(), v: V(), last: V(), go: V() }));
  let age = null, was = STEP, S = 1, floor = true;
  const out = (p, k, i) => { for (const o of round) { b.copy(o.B).sub(o.A); a.copy(p).sub(o.A).addScaledVector(b, -T.MathUtils.clamp(a.dot(b) / (b.lengthSq() || 1), 0, 1)); const d = a.length(), r = o.r[i][k] * S; if (d < r && d > 1e-5) p.addScaledVector(a, r / d - 1); } if (floor && p.y < 0.02) p.y = 0.02; };
  const hold = (p, from, l) => { a.copy(p).sub(from); const d = a.length() || 1; p.copy(from).addScaledVector(a, l * S / d); };
  function step(dt, fresh, dead) {
    const keep = dead ? 6 : 46, k = 1 - Math.exp(-keep * dt), drag = Math.exp(-(dead ? 5 : 3.2) * dt), g = -9.8 * dt * dt * S, pace = dt / was; was = dt;   /* steps are not all equally long */
    for (const s of strips) for (const [p, o, t] of [[s.p1, s.o1, s.t1], [s.p2, s.o2, s.t2]]) { if (fresh) { p.copy(t); o.copy(t); continue; } a.copy(p).sub(o).multiplyScalar(drag * pace).clampLength(0, 0.12 * S); o.copy(p); p.add(a); p.y += g; p.addScaledVector(b.copy(t).sub(p), k * (p === s.p1 ? 0.30 : 0.14)); }
    for (let r = 0; r < 3; r++) {
      strips.forEach((s, i) => { hold(s.p1, s.W, s.l1); out(s.p1, 0, i); hold(s.p2, s.p1, s.l2); out(s.p2, 1, i); });
      if (!R.apart) for (let i = 0; i < N; i++) { const s = strips[i], t = strips[(i + 1) % N]; for (let j = 0; j < 2; j++) { const p = j ? s.p2 : s.p1, u = j ? t.p2 : t.p1; a.copy(u).sub(p); const d = a.length() || 1, G = gap[i][j] * S, w = d > G * 1.12 ? G * 1.12 : d < G * 0.7 ? G * 0.7 : 0; if (w) { a.multiplyScalar((d - w) / d * 0.4); p.add(a); u.sub(a); } } }
    }
    for (const s of strips) { hold(s.p1, s.W, s.l1); hold(s.p2, s.p1, s.l2); }
  }
  const setHair = (dt, fresh) => { for (const h of hair) { at.copy(h.at).applyMatrix4(h.on.matrixWorld); if (fresh) { h.last.copy(at); h.x.set(0, 0, 0); h.v.set(0, 0, 0); h.go.set(0, 0, 0); }
    /* hair feels a change of pace, not the pace itself, so it sways with every step of a walk; a little of it trails behind */
    else if (dt > 0) { a.copy(at).sub(h.last).divideScalar(dt); h.last.copy(at); h.v.addScaledVector(b.copy(a).sub(h.go), -0.55).addScaledVector(a, -0.9 * dt); h.go.copy(a); for (let t = dt; t > 0; t -= STEP) { const e = Math.min(t, STEP); h.v.addScaledVector(h.x, -95 * e); h.v.multiplyScalar(Math.exp(-7 * e)); h.x.addScaledVector(h.v, e); } h.x.clampLength(0, h.most * S); }
    /* hair hangs down: the more the head is tipped, the more the ends fall the other way */
    a.setFromMatrixColumn(h.on.matrixWorld, 1).normalize(); now.set(-a.x, -1 + a.y, -a.z).multiplyScalar(0.02 * S).add(h.x); h.j.matrixWorld.copy(h.on.matrixWorld).multiply(M.makeTranslation(h.at.x, h.at.y, h.at.z)); const e = h.j.matrixWorld.elements; e[12] += now.x; e[13] += now.y; e[14] += now.z; } };
  const M = new T.Matrix4();
  /* called just before the body is drawn, when every real joint stands where it should */
  return function () {
    const fresh = age === null || m.age < age || m.age - age > 0.5, dt = fresh ? 0 : m.age - age; age = m.age;
    if (R) {
      hip.matrixWorld.decompose(at, qp, scl); S = scl.x; for (const o of round) { o.A.setFromMatrixPosition(o.f.matrixWorld); o.B.setFromMatrixPosition(o.t.matrixWorld); }
      for (const s of strips) { s.W.copy(s.w).applyMatrix4(hip.matrixWorld); s.t1.copy(s.r1).applyQuaternion(qp).multiplyScalar(S).add(s.W); s.t2.copy(s.r2).applyQuaternion(qp).multiplyScalar(S).add(s.t1); }
      const dead = m.state === 'die'; floor = m.state !== 'rise';   /* while it climbs out of the ground the rag hangs down into the ground too */
      /* whole time is used up in every picture, in equal steps: a rest carried over would let the strips fall behind the hips and jump */
      if (fresh) { was = STEP; step(STEP, true, dead); } else if (dt > 0) { const all = Math.min(dt, 5 * STEP), k = Math.ceil(all / STEP - 1e-6); for (let i = 0; i < k; i++) step(all / k, false, dead); }
      const put = (j, from, to, r) => { rest.copy(r).applyQuaternion(qp).normalize(); now.copy(to).sub(from).normalize(); q.setFromUnitVectors(rest, now).multiply(qp); j.matrixWorld.compose(from, q, scl); };
      /* a redraw without a step still keeps the strips on the hips */
      for (const s of strips) { c.copy(s.p1); hold(c, s.W, s.l1); put(s.a, s.W, c, s.r1); n.copy(s.p2); hold(n, c, s.l2); put(s.b, c, n, s.r2); }
    }
    setHair(dt, fresh);
  };
}
