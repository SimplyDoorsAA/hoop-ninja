/* The sculpted bodies of the three camp people. The older figures (brannoch.js, oddafig.js, quill.js) still do all the moving: where they put a hand, the new hand goes, and the head turns as theirs did.
   Their tools, book, staff, pack and stall stay as they are. Until a new body is there, or if it never comes, the older figure is simply seen itself */
import * as T from './three.module.min.js';
import { sculpted, wear } from './bodies.js';
import { HEROES3D } from './hero3d.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Z = V(0, 0, 1), up = V(0, 1, 0);
/* grip: the middle of what the hand closes round, from the wrist (left hand; the right one is its mirror). curl: how far the fingers, their tips and the thumb close (radians) */
export const FOLK_SKINS = {
  smith: sculpted({ dir: 'brannoch', name: 'Brannoch', plain: true, tint: [1, 1, 1], metal: 0.2, grip: [-0.018, -0.098, 0.005], curl: { L: [0.5, 0.75, -0.1], R: [0.4, 0.6, -0.1] } }),
  odda: sculpted({ dir: 'odda', name: 'Odda', plain: true, tint: [1, 1, 1], metal: 0, grip: [0.004, -0.09, 0], curl: { L: [0.05, 0.05, 0], R: [0.4, 0.7, 0] } }),
  peddler: sculpted({ dir: 'quill', name: 'Quill', plain: true, tint: [1, 1, 1], metal: 0.05, grip: [0.002, -0.08, 0], curl: { L: [0.05, 0.1, 0], R: [0.3, 0.4, 0] } }) };
/* what is kept of the older figure besides its joints: things in the hands, things on the back, things that stand on the ground */
const KEEP = {
  smith: k => ({ hands: true, ground: [k.grp.children[k.grp.children.length - 1]] }),
  odda: k => ({ ground: k.grp.children.slice(-2) }),
  peddler: k => ({ hands: true, back: k.up.children.filter(o => o.isMesh), ground: [k.grp.children[k.grp.children.length - 1]] }) };
/* how Odda's hands lie, seen from herself: thumb side, fingers. The others' hands turn just as the older hands did */
const LIE = { odda: { L: [V(1, 0.05, 0.25), V(-0.35, 0.02, 1)], R: [V(0.05, 1, 0.05), V(0.3, 0, 1)] } }, HELD = { odda: { L: V(-0.02, -0.075, 0), R: V(0.03, -0.034, 0) } };
const X1 = V(), Y1 = V(), Z1 = V(), M = new T.Matrix4();
/* the turn that brings a hanging hand (thumb forward, fingers down) to lie like this */
const lie = ([thumb, fingers]) => { Z1.copy(thumb).normalize(); Y1.copy(fingers).addScaledVector(Z1, -fingers.dot(Z1)).normalize().negate(); X1.crossVectors(Y1, Z1); return new T.Quaternion().setFromRotationMatrix(M.makeBasis(X1, Y1, Z1)); };
/* k: a figure from folk.js. True when it now wears its new body */
export function dress(k, id) {
  const B = FOLK_SKINS[id].body; if (!B || k.skinned) return false; const { H, spec } = B, P = n => V(...H.piv[n]), kept = KEEP[id](k), rig = new T.Group(), J = { base: rig };
  const joint = (n, on, from) => { const o = J[n] = new T.Object3D(); o.position.copy(P(n)).sub(from ? P(from) : V()); on.add(o); return o; };
  joint('trunk', rig); joint('head', J.trunk, 'trunk'); joint('skirt', rig); if (H.piv.plait) joint('plait', J.head, 'head');
  const headOf = id === 'odda' ? k.up.children[0] : id === 'peddler' ? k.head.children.find(o => o.isGroup) : k.head;
  const arms = ['L', 'R'].map(e => { const s = e === 'L' ? 1 : -1, old = k[e], hand = old.H || old.h, A = joint('arm' + e, J.trunk, 'trunk'), F = joint('fore' + e, A, 'arm' + e), W = joint('hand' + e, F, 'fore' + e), G = joint('fing' + e, W, 'hand' + e), E = joint('tip' + e, G, 'fing' + e), C = joint('thumb' + e, W, 'hand' + e), [g, t, c] = spec.curl[e];
    G.rotation.z = -s * g; E.rotation.z = -s * t; C.rotation.z = s * c; const grip = V(spec.grip[0] * s, spec.grip[1], spec.grip[2]), hold = HELD[id] ? HELD[id][e] : V(...(old.hold.toArray ? old.hold.toArray() : old.hold)), a = F.position.clone(), b = W.position.clone();
    if (kept.hands) for (const o of hand.children.slice()) if (o.material !== hand.children[0].material) { W.add(o); o.position.add(grip).sub(hold); }   /* a tool goes over to the new hand */
    return { A, F, W, hand, low: old.B, grip, hold, a, b, la: a.length(), lb: b.length(), au: a.clone().normalize(), bu: b.clone().normalize(), lie: LIE[id] && lie(LIE[id][e]) }; });
  for (const o of kept.back || []) { J.trunk.add(o); o.position.add(k.up.position).sub(J.trunk.position).add(V(0, -0.03, -0.022)); }   /* his shoulders are a little lower now, his chest flatter */
  /* the older body goes. Its painted picture stays: the people on the roads wear it (roads.js) */
  const stay = new Set(kept.ground), gone = []; for (const c of k.grp.children.slice()) if (!stay.has(c)) c.traverse(o => { if (o.isMesh) gone.push(o); });
  for (const o of gone) { o.removeFromParent(); o.geometry.dispose(); }
  k.grp.add(rig);
  const m = k.skinned = { m: new T.MeshStandardMaterial(), bod: k.grp, lod: null }; wear(m, B, J);
  /* where everything is, seen from the figure itself */
  const inv = new T.Matrix4(), qi = new T.Quaternion(), q = new T.Quaternion(), q2 = new T.Quaternion(), qt = new T.Quaternion(), S = V(), D = V(), E = V(), W = V(), pole = V(), e = new T.Euler(), at = (o, v) => v.applyMatrix4(o.matrixWorld).applyMatrix4(inv), turn = (o, r) => r.setFromRotationMatrix(M.extractRotation(M.multiplyMatrices(inv, o.matrixWorld)));
  let swing = 0, pace = 0, last = 0, was = 0;
  const follow = t => {
    k.grp.updateWorldMatrix(true, true); inv.copy(k.grp.matrixWorld).invert(); const dt = Math.min(0.05, Math.max(0, t - last)), tr = J.trunk; last = t;
    tr.quaternion.copy(k.up.quaternion); tr.scale.set(1 + 0.003 * Math.sin(t * 1.6), 1, 1 + 0.009 * Math.sin(t * 1.6)); turn(headOf, q); J.head.quaternion.copy(qi.copy(tr.quaternion).invert()).multiply(q);
    for (const l of arms) {
      /* the hand first, then the elbow, as near as may be to where the older one was */
      if (l.lie) q.copy(l.lie); else turn(l.hand, q); W.copy(l.hold); at(l.hand, W); W.sub(E.copy(l.grip).applyQuaternion(q)); S.copy(l.A.position).applyQuaternion(tr.quaternion).add(tr.position); D.copy(W).sub(S); const d = Math.min(D.length(), (l.la + l.lb) * 0.995); D.normalize();
      const c = (l.la * l.la + d * d - l.lb * l.lb) / (2 * d), h = Math.sqrt(Math.max(0, l.la * l.la - c * c)); at(l.low, pole.set(0, 0, 0)).sub(S); pole.addScaledVector(D, -pole.dot(D)).normalize(); E.copy(D).multiplyScalar(c).addScaledVector(pole, h);
      W.copy(D).multiplyScalar(d).sub(E).normalize(); qt.copy(tr.quaternion).invert(); E.normalize().applyQuaternion(qt); l.A.quaternion.setFromUnitVectors(l.au, E); q2.copy(tr.quaternion).multiply(l.A.quaternion); qi.copy(q2).invert(); W.applyQuaternion(qi); l.F.quaternion.setFromUnitVectors(l.bu, W); q2.multiply(l.F.quaternion); q2.invert().multiply(q);
      /* half of the wrist's twist is taken by the forearm, so the skin does not wring */
      const tw = Math.atan2(q2.x * l.bu.x + q2.y * l.bu.y + q2.z * l.bu.z, q2.w); qt.setFromAxisAngle(l.bu, tw > Math.PI / 2 ? tw - Math.PI : tw < -Math.PI / 2 ? tw + Math.PI : tw); l.F.quaternion.multiply(qt); l.W.quaternion.copy(qt.invert()).multiply(q2);
    }
    /* apron, robe and coat stir a little, and lag behind a blow */
    const lean = k.up.rotation.x, v = dt ? Math.max(-3, Math.min(3, (lean - was) / dt)) : 0; was = lean; pace += ((-v * 0.05 - swing) * 60 - pace * 6) * dt; swing += pace * dt; J.skirt.rotation.set(0.018 * Math.sin(t * 0.9) + swing, 0.02 * Math.sin(t * 0.5), 0.012 * Math.sin(t * 0.7));
    if (J.plait) { e.setFromQuaternion(J.head.quaternion, 'YXZ'); J.plait.rotation.set(-e.x * 0.8 - lean * 0.5 + swing, -e.y * 0.5, 0.05 * Math.sin(t * 1.1)); }
  };
  const act = k.act; k.act = (t, busy) => { act(t, busy); follow(t); }; return true;
}
/* for a test: waits for one body */
/* they come after both heroes, one at a time, and stay */
if (typeof document !== 'undefined') HEROES3D[0].fetch().then(() => HEROES3D[1].fetch()).then(async () => { for (const id in FOLK_SKINS) await FOLK_SKINS[id].fetch(); });
export const ready = id => new Promise(done => { const on = () => (FOLK_SKINS[id].body || FOLK_SKINS[id].failed ? done() : setTimeout(on, 100)); on(); });
