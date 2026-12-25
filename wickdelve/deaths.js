/* How each kind of monster dies. Every kind has a death of its own; then the body lies still for five seconds, and then it melts into the ground.
   The poses here are written over the ones in monsters2.js and monster.js, after those have run. Whatever a body does, its lowest point is kept on the ground,
   so it looks heavy: only "air" lifts it. Melting itself is done where the skin is drawn (MELT below, joined on in elements.js).
   A guardian's body stays where it fell until the hero calls it up again (stay). Guardians without a death in here still use the one in monsters2.js. */
import * as T from './three.module.min.js';
const LIFT = 45 * 0.0026;   /* the Bellows' lower lip, as in bellows.js */
export const LIE = 5, MELTS = 2.4;
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, seg = (u, a, b) => clamp((u - a) / (b - a), 0, 1), drop = (u, a, b) => seg(u, a, b) ** 2.2;
const bump = (u, at, long) => { const q = (u - at) / long; return q > 0 && q < 1 ? Math.sin(q * PI) : 0; }, shake = (u, at, fade, speed) => (u < at ? 0 : Math.exp(-(u - at) * fade) * Math.sin((u - at) * speed));
const _e = new T.Euler(), _q = new T.Quaternion(), _r = new T.Quaternion(), _v = new T.Vector3(), _w = new T.Vector3(), _m = new T.Matrix4();
/* the height of a body's lowest part (a few claws may dig in) */
export function lowest(root) {
  const Y = []; root.traverseVisible(o => { if (!o.isMesh || !(o.castShadow || o.userData.threw) || o.userData.only || o.userData.slack) return; const p = o.geometry.attributes.position, n = Math.max(1, Math.floor(p.count / 160)); for (let i = 0; i < p.count; i += n) Y.push(_v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).y); });
  if (!Y.length) return 0; Y.sort((a, b) => a - b); return Y[Math.floor(Y.length * 0.03)];
}
/* turns a joint from where it was when the last blow landed to where this death wants it */
const J = (m, o, x, y = 0, z = 0, k = 1) => { const q = m.D.was.get(o)[0]; _q.setFromEuler(_e.set(x, y, z, o.rotation.order)); o.quaternion.slerpQuaternions(q, _q, m.D.k * k); };
/* a dead limb has no strength of its own: whatever hangs at o swings down until its far end is near the ground (clear), leaning away from (cx, cz); most: how steep it may hang */
const FAR = new WeakMap(), farEnd = g => { let v = FAR.get(g); if (!v) { const p = g.attributes.position; let b = 0; v = new T.Vector3(); for (let i = 0; i < p.count; i++) { const l = p.getX(i) ** 2 + p.getY(i) ** 2 + p.getZ(i) ** 2; if (l > b) { b = l; v.fromBufferAttribute(p, i); } } FAR.set(g, v); } return v; };
const sag = (o, tip, k, cx, cz, clear = 0.1, most = 0.9) => {
  if (k <= 0) return; o.updateWorldMatrix(true, false); const E = o.matrixWorld.elements, d = _v.copy(tip).applyMatrix4(o.matrixWorld); d.x -= E[12]; d.y -= E[13]; d.z -= E[14]; const l = d.length() || 1; d.divideScalar(l); _w.set(d.x + (E[12] - cx) * 0.8, 0, d.z + (E[14] - cz) * 0.8); if (_w.lengthSq() < 0.01) _w.set(1, 0, 0); _w.normalize();
  const fall = Math.max(-0.9, Math.min(most, (E[13] - clear) / l)); _w.multiplyScalar(Math.sqrt(1 - fall * fall)); _w.y = -fall; _r.setFromUnitVectors(d, _w); o.getWorldQuaternion(_q); _r.multiply(_q); o.parent.getWorldQuaternion(_q).invert(); _r.premultiply(_q); o.quaternion.slerp(_r, k); };
/* how far a guardian has to turn while it dies, so that it does not come down on a standing stone: the smallest turn with the most room */
const roomFor = (m, [a, b]) => { if (!m.w || !m.w.blocked) return 0; let best = 0, least = 1e9; for (let i = 0; i < 24; i++) { const o = (i + 1 >> 1) * (i % 2 ? 1 : -1) * PI / 12, f = m.D.face0 + o; let n = 0.002 * Math.abs(o); for (let q = a; q <= b; q += 0.4) for (const s of [-0.4, 0.4]) if (m.w.blocked(m.x + Math.sin(f) * q + Math.cos(f) * s, m.z + Math.cos(f) * q - Math.sin(f) * s, 0.35)) n++; if (n < least) { least = n; best = o; } } return best; };
/* moves or turns a part towards a place or a turn in the world, whatever it hangs from */
const setW = (o, x, y, z, k) => { o.parent.updateWorldMatrix(true, false); _m.copy(o.parent.matrixWorld).invert(); _v.set(x, y, z); o.getWorldPosition(_w); _w.lerp(_v, k); o.position.copy(_w.applyMatrix4(_m)); }, turnW = (o, q, k) => { o.parent.getWorldQuaternion(_r).invert(); _r.multiply(q); o.quaternion.slerp(_r, k); };
const at = (m, d, side = 0) => [m.x + Math.sin(m.face) * d + Math.cos(m.face) * side, m.z + Math.cos(m.face) * d - Math.sin(m.face) * side];
const once = (m, n, u, t, f) => { if (u >= t && !m.D[n]) { m.D[n] = 1; f(); } };
const thump = (m, d = 0, n = 4, blood = 2.2) => { const w = m.w, [x, z] = at(m, d); w.puff(x, z, 0, 0, n); if (w.snd) w.snd('slump', m.r, { x, z }); if (blood && w.gore) w.gore.pool(x, z, m.kind, m.r * blood); };
/* people-shaped bodies: Rot Ghoul and Dirge Ghoul */
const legs = (m, th, sh, out = 0) => m.legs.forEach((o, i) => { const s = i ? -1 : 1; J(m, o, Array.isArray(th) ? th[i] : th, 0, s * out); J(m, o.low, Array.isArray(sh) ? sh[i] : sh, 0, 0); });

/* a body seen from below must not look hollow: a dark lump of flesh sits where the thighs come out of the trunk */
let lumpG = null, lumpM = null; const plug = (m, sx, sy, sz, y) => { if (!m.lump) { lumpG = lumpG || new T.SphereGeometry(1, 14, 10); lumpM = lumpM || new T.MeshStandardMaterial({ color: 0x1a0c0a, roughness: 0.7 }); const o = m.lump = new T.Mesh(lumpG, lumpM); o.scale.set(sx, sy, sz); o.position.y = y; m.trunk.add(o); } m.lump.visible = true; };

export const DEATH = {
  /* Rot Ghoul: its knees go, it sways there on them, then it drops on its face. One hand goes on clawing at the dirt a moment longer */
  mud: { fall: 2.3, go(m, u) {
    const a = drop(u, 0, 0.42), sw = Math.sin(seg(u, 0.4, 1.05) * PI * 2) * 0.12, f = drop(u, 0.95, 1.42), s = m.D.side, claw = seg(u, 1.45, 1.6) * (1 - seg(u, 2.05, 2.3)) * (m.calm ? 0 : 1), hit = bump(u, 1.42, 0.22);
    plug(m, 0.25, 0.13, 0.2, 0.02); m.D.pitch = 1.42 * f - 0.06 * hit; m.D.roll = sw * (1 - f) + 0.1 * s * f; m.D.air = 0;
    legs(m, [mix(0.12 * a, -0.05, f), mix(-0.1 * a, 0.12, f)], [mix(1.5 * a, 0.25, f), mix(1.62 * a, 0.75, f)], 0.12 * f);
    J(m, m.trunk, mix(0.12 * a, 0.02, f) + 0.12 * hit, 0.2 * s * a, sw * 0.7); J(m, m.head, mix(0.55 * a, -0.28, f), 0.5 * s * f, 0.12 * s); J(m, m.jaw, 0.3 * a);
    m.arms.forEach((o, i) => { const sd = i ? -1 : 1, far = (i ? -1 : 1) === s; J(m, o, mix(0.12, far ? -2.7 : -0.5, f) + (far ? 0.22 * claw * Math.sin(u * 17) : 0), 0, sd * mix(0.1, far ? 0.3 : 0.75, f)); J(m, o.low, mix(-0.15, far ? -0.35 : -0.75, f) - (far ? 0.4 * claw * (0.5 + 0.5 * Math.sin(u * 17 + 1)) : 0), 0, 0); });
    once(m, 'knees', u, 0.42, () => thump(m, 0, 3, 0)); once(m, 'land', u, 1.42, () => thump(m, m.r * 1.6, 7)); } },

  /* Mother Mire: down on her knees she heaves up black mud, once, twice; then the great belly sinks in and she keels over on her side.
     The arms that broke out of her go on reaching for a while, one after the other they fall. Her body stays */
  mire: { fall: 4.6, stay: 1, go(m, u, dt) {
    const a = drop(u, 0, 0.6), h1 = bump(u, 0.75, 0.75), h2 = bump(u, 1.6, 0.8), hv = Math.max(h1, h2), f = drop(u, 2.55, 3.35), s = m.D.side, empty = soft(seg(u, 0.9, 3.2)), rock = shake(u, 3.35, 3, 8) * 0.06;
    plug(m, 0.3, 0.16, 0.26, 0.02); m.D.pitch = 0.1 * f; m.D.roll = -s * (1.36 * f + rock); m.skin.morphTargetInfluences[0] = m.skin.morphTargetInfluences[1] = -0.6 * empty;
    legs(m, [mix(-0.15 * a, -0.55, f), mix(-0.05 * a, -0.2, f)], [mix(1.55 * a, 0.95, f), mix(1.5 * a, 0.6, f)], 0.1 * a);
    J(m, m.trunk, mix(0.15 * a + 0.45 * hv, 0.28, f), 0, 0.05 * s * a); J(m, m.head, mix(0.1 * a - 0.35 * hv, 0.12, f), 0.25 * s * f, -0.2 * s * f); J(m, m.jaw, 0.12 * a + 0.5 * hv + 0.3 * f);
    m.arms.forEach((o, i) => { const sd = i ? -1 : 1, under = sd === s; J(m, o, mix(-0.55 * a - 0.35 * hv, under ? -1.15 : -0.55, f), 0, sd * mix(0.22 * a, under ? 0.1 : -0.12, f)); J(m, o.low, mix(-0.35 * a, -0.35, f)); });
    m.out.forEach((o, i) => { const Q = o.q, end = 2.6 + i * 0.27, k = soft(seg(u, end, end + 0.35)), w = (1 - k) * (m.calm ? 0.2 : 1); o.rotation.set(Q[3] + 0.4 * Math.sin(u * 6 + o.ph) * w + 0.75 * k * Math.sign(Q[3] || 1), 0.6 * Math.sin(u * 7.3 + o.ph) * w, Q[4] + 0.35 * Math.sin(u * 5 + o.ph * 2) * w + 0.5 * k * Math.sign(Q[4] || 1)); });
    if (dt && hv > 0.45 && m.w.trail) { m.head.getWorldPosition(_w); const [x, z] = at(m, 1.1); for (let i = 0; i < 2; i++) m.w.trail(x + (Math.random() - 0.5) * 0.3, _w.y - 0.3 - Math.random() * 1.2, z + (Math.random() - 0.5) * 0.3, 0x2a2410); }
    once(m, 'knees', u, 0.6, () => { m.w.thud(m.x, m.z); thump(m, 0, 6, 0); }); once(m, 'h1', u, 1.15, () => { const [x, z] = at(m, 1.9); if (m.w.gore) m.w.gore.pool(x, z, m.kind, 2.2); if (m.w.growl) m.w.growl(m); }); once(m, 'h2', u, 2, () => { const [x, z] = at(m, 2.1, 0.5); if (m.w.gore) m.w.gore.pool(x, z, m.kind, 3); if (m.w.snd) m.w.snd('slump', 1, m); });
    once(m, 'land', u, 3.35, () => { m.w.thud(m.x + Math.cos(m.face) * s * 1.6, m.z - Math.sin(m.face) * s * 1.6); for (const q of [-0.9, 0.1, 1]) { const [x, z] = at(m, q, s * 1.5); m.w.puff(x, z, 0, 0, 5); } if (m.w.gore) { const [x, z] = at(m, 0.3, s * 1.6); m.w.gore.pool(x, z, m.kind, 4.2); } }); },
    after(m, u) {   /* once she lies still the arms have no strength of their own: each sinks until it hangs down or lies on her or on the ground */
      if (u < 2.6 || !m.torn) return; m.trunk.getWorldPosition(_w); const cx = _w.x, cz = _w.z; m.root.updateMatrixWorld(true);
      m.out.forEach((o, i) => { const k = drop(u, 3.2 + i * 0.13, 3.75 + i * 0.13); if (k <= 0) return; const E = o.matrixWorld.elements, l = Math.hypot(E[4], E[5], E[6]) || 1, y = E[13]; _v.set(E[4] / l, E[5] / l, E[6] / l); _w.set(_v.x + (E[12] - cx) * 0.8, 0, _v.z + (E[14] - cz) * 0.8); if (_w.lengthSq() < 0.01) _w.set(1, 0, 0); _w.normalize(); const fall = Math.min(0.93, Math.max(0, (y - 0.08) / l)); _w.multiplyScalar(Math.sqrt(1 - fall * fall)); _w.y = -fall;
        _r.setFromUnitVectors(_v, _w); o.getWorldQuaternion(_q); _r.multiply(_q); o.parent.getWorldQuaternion(_q).invert(); _r.premultiply(_q); o.quaternion.slerp(_r, k); }); m.root.updateMatrixWorld(true); } },

  /* The Wick Warden: he clutches at the fire as it leaves him. When it is gone there is nothing left to hold the robe up: it folds down where it stands,
     the chest falls forward onto the heap, the staff drops, and the skull comes loose and rolls away */
  warden: { fall: 4.6, stay: 1, go(m, u, dt) {
    const s = m.D.side, cl = soft(seg(u, 0.1, 0.55)) * (1 - soft(seg(u, 1.7, 2.1))), c = drop(u, 1.75, 2.75), f = drop(u, 2.3, 3), tr = m.calm ? 0 : Math.sin(u * 41) * 0.05 * cl, F = u < 1.5 ? 1.1 + 1.5 * bump(u, 0.35, 1.2) + (m.calm ? 0 : 0.35 * Math.sin(u * 31)) : Math.max(0, 1.1 - (u - 1.5) * 2.2);
    m.D.pitch = 0; m.D.roll = 0; J(m, m.bod, 0); m.bod.scale.setScalar(1); J(m, m.skirt, 0, 0.3 * s * c, 0); m.skirt.scale.set(1 + 0.5 * c, 1 - 0.84 * c, 1 + 0.42 * c); m.skin.morphTargetInfluences[1] = 0.2 * (1 - c); m.skin.morphTargetInfluences[2] = 0.5 * (1 - c);
    J(m, m.trunk, mix(-0.22 * cl + 0.1 * bump(u, 1.5, 0.5), 1.36, f) + tr * 0.4, 0.25 * s * f, 0.12 * s * f + 0.1 * s * bump(u, 0.6, 1.1)); J(m, m.head, mix(-0.4 * cl, -0.3, f), 0, tr);
    m.arms.forEach((o, i) => { const sd = i ? -1 : 1; J(m, o, mix(-2.35 * cl + tr, i ? -1.55 : -1.9, f), 0, mix(-sd * 0.4 * cl, sd * (i ? 0.75 : 0.35), f)); J(m, o.low, mix(-0.3 - 1.25 * cl, -0.2, f)); o.cap.rotation.set(o.rotation.x * 0.2, 0, o.rotation.z * 0.4); });
    for (const h of m.hang) h.g.rotation.set(-0.05 - 0.2 * f, 0, 0); m.flameM.uniforms.F.value = F; m.flameM.uniforms.t.value = u * 1.4 + 5; const on = F > 0.05; m.core.visible = on && m.half !== 2; m.tip.visible = on; m.mane.visible = on && m.half === 2; for (const o of m.brand) o.visible = on && m.half === 2; if (on) { m.core.scale.set(1, 0.9 + 0.35 * F, 1); m.mane.scale.set(1.1, 0.8 + 0.5 * F, 1.1); } m.pool.visible = on; m.pool.material.opacity = 0.2 * Math.min(1, F); m.eyeM.color.setRGB(1, 0.4, 0.1).multiplyScalar(u < 4 ? 0.12 + 0.6 * Math.min(1, F) : 0.12 * (1 - seg(u, 4, 4.5))); m.staff.userData.slack = m.skull.children[0].userData.slack = m.jaw.children[0].userData.slack = true;
    if (dt && u > 1.5 && u < 2.6 && m.w.puff && (m.D.smoke = (m.D.smoke || 0) + dt) > 0.12) { m.D.smoke = 0; m.w.puff(m.x, m.z, 0, 0, 1); }
    once(m, 'folds', u, 2.6, () => thump(m, 0, 6, 0)); once(m, 'chest', u, 3, () => { const [x, z] = at(m, 1); m.w.thud(x, z); if (m.w.gore) m.w.gore.pool(x, z, m.kind, 2.6); }); },
    after(m, u) {
      const f = m.face, s = m.D.side, set = (o, x, y, z, k) => { o.parent.updateWorldMatrix(true, false); _m.copy(o.parent.matrixWorld).invert(); _v.set(x, y, z); o.getWorldPosition(_w); _w.lerp(_v, k); o.position.copy(_w.applyMatrix4(_m)); }, turn = (o, q, k) => { o.parent.getWorldQuaternion(_r).invert(); _r.multiply(q); o.quaternion.slerp(_r, k); };
      { const [q, p] = m.D.was.get(m.staff); m.staff.position.copy(p); const k = drop(u, 2, 2.75), y = 0.07 + 0.1 * bump(u, 2.75, 0.25), [x, z] = at(m, 0.9, -1.35); if (k > 0) { set(m.staff, x, y, z, k); _q.setFromEuler(_e.set(PI / 2, f + 0.25, 0.4, 'YXZ')); turn(m.staff, _q, k); } }
      { const [q, p] = m.D.was.get(m.skull); m.skull.position.copy(p); const a = 2.72, k = drop(u, a, a + 0.42), r = seg(u, a + 0.3, a + 1.6), way = 1 - (1 - r) ** 2.2, [x, z] = at(m, 1.9 + 1.15 * way, s * (0.25 + 1.05 * way)); if (k > 0) { set(m.skull, x, 0.24 + 0.16 * bump(u, a + 0.42, 0.3), z, k); _q.setFromEuler(_e.set(2 * PI * way + 0.35, f + 0.5 * s * way, 0.5 * s * way, 'YXZ')); turn(m.skull, _q, k); m.jaw.rotation.x = 0.32; } }
      m.root.updateMatrixWorld(true); } },

  /* The Bellwright: he tries to ring himself once more, further over with every swing, until he goes past the point of no return: down on his side, half a turn along the ground, back again, and the furnace in him goes out */
  bell: { fall: 4.8, stay: 1, go(m, u, dt) {
    const s = m.D.side, sw = u < 1.7 ? Math.sin(u * 5.5) * (0.16 + 0.24 * u) * (m.calm ? 0.6 : 1) : 0, a0 = Math.sin(1.7 * 5.5) * 0.568, k = drop(u, 1.7, 2.35), way = soft(seg(u, 2.35, 3.5)), back = 0.42 * soft(seg(u, 3.4, 4.1)) - 0.12 * shake(u, 4.1, 3, 7), roll = s * (1.9 * way - back), heat = mix(1.7, 0.12, soft(seg(u, 1.2, 4.4)));
    m.D.pitch = 0; m.D.roll = 0; m.D.sideRun = 0; m.D.run = u > 2.35 && u < 3.5 ? s * 1.5 * Math.sin(way * PI) : 0; m.bod.scale.setScalar(1); m.spin = 0; m.bod.position.x = 0; m.bod.position.y = 0.1 * Math.abs(sw);
    m.bod.rotation.set(roll, 0, u < 1.7 ? sw : mix(a0 * (m.calm ? 0.6 : 1), 1.5, k) - 0.05 * bump(u, 2.35, 0.3), 'YXZ'); m.clap.rotation.z = u < 1.7 ? -sw * 2.4 : mix(0.8, -0.75, k); m.jaw.rotation.x = 0.35;
    for (const o of [...m.arms, ...m.fores]) o.userData.slack = true; m.arms.forEach((o, i) => { const sd = i ? -1 : 1, l = soft(seg(u, 2.2 + i * 0.35, 3 + i * 0.35)), t = u < 1.7 ? Math.sin(u * 5.5 + i * 2) * 0.5 : 0; J(m, o, mix(-0.5 + t, i ? -1.5 : -0.55, l) - roll * 0.25 * l, 0, sd * mix(0.45, 0.04, l)); J(m, m.fores[i], mix(-0.7, i ? -0.25 : -0.5, l), 0, -sd * 0.1); });
    m.throat.color.setScalar(0.62 * heat); m.crack.value = 1; m.heat.value = 0.15 + 0.9 * heat; m.eyeM.color.setRGB(1, 0.1, 0.04).multiplyScalar(Math.max(0.05, 1.1 * (1 - seg(u, 1.6, 3.6))));
    for (let i = 0; i < 3; i++) once(m, 'ring' + i, u, 0.29 + i * 0.57, () => { if (m.w.toll) m.w.toll(m); m.w.puff(m.x, m.z, 0, 0, 3); }); once(m, 'land', u, 2.3, () => { m.w.thud(m.x, m.z); for (const q of [-1, 0, 1]) { const [x, z] = at(m, q * 0.9, -1.5); m.w.puff(x, z, 0, 0, 5); } }); },
    after(m, u) { m.root.updateMatrixWorld(true); const [cx, cz] = at(m, 0, -1.2); m.arms.forEach((o, i) => { const f = m.fores[i]; sag(o, f.position, drop(u, 3.4 + i * 0.2, 4 + i * 0.2), cx, cz, 0.2, 0.55); sag(f, farEnd(f.geometry), drop(u, 3.55 + i * 0.2, 4.2 + i * 0.2), cx, cz, 0.08, 0.9); }); m.root.updateMatrixWorld(true); } },

  /* The Silt Eel: it lashes from side to side with nothing left to hit, rears up stiff as a mast while the black water runs out of its mouth, and comes down full length like a felled tree */
  eel: { fall: 4.4, stay: 1, lie: [0.4, 4], own: 1, go(m, u, dt) {
    const B = m.bones, s = m.D.side, wild = (1 - seg(u, 1.2, 1.6)) * (m.calm ? 0.4 : 1), up = soft(seg(u, 1.25, 1.8)) * (1 - drop(u, 2.2, 2.75)), f = drop(u, 2.2, 2.95), hop = bump(u, 2.95, 0.35), end = soft(seg(u, 3.3, 4.2)), lash = Math.sin(u * 8.5) * wild;
    m.D.yaw = 0.35 * s * soft(seg(u, 1.3, 2.2)); const X = [0.12 * wild * Math.sin(u * 5) - 0.1 * up + 0.86 * f, 0.72 * f, -0.12 * f - 0.14 * hop, -0.1 * up + 0.02 * f - 0.12 * hop, -0.08 * up + 0.05 * f, -0.3 * up - 0.12 * f - 0.18 * hop, -0.4 * up + 0.06 * f + 0.05 * end], Z = [0.3, 0.26, 0.2, -0.1, -0.24, -0.36, -0.3];
    B.forEach((b, i) => J(m, b, X[i], (i > 2 ? 0.16 : 0) * s * f, Z[i] * lash + (i < 5 ? 0.09 : -0.14) * s * f)); m.jaw.rotation.x = 0.1 + 0.35 * up + 0.1 * f + 0.12 * end; m.skin.morphTargetInfluences[0] = Math.max(0, 0.9 * (1 - f) * (0.6 + 0.4 * Math.sin(u * 13)) + 0.5 * bump(u, 3.4, 0.5)); m.eyeM.color.setRGB(1, 0.94, 0.63).multiplyScalar(0.9 * (1 - seg(u, 2.2, 3.2)) + 0.05);
    if (dt && u > 1.4 && u < 2.7 && m.w.trail) { m.jaw.getWorldPosition(_w); for (let i = 0; i < 3; i++) m.w.trail(_w.x + (Math.random() - 0.5) * 0.5, _w.y - Math.random() * 0.8, _w.z + (Math.random() - 0.5) * 0.5, i ? 0x10201c : 0x2f6a5c); }
    once(m, 'cry', u, 1.35, () => { if (m.w.growl) m.w.growl(m); }); once(m, 'land', u, 2.95, () => { m.w.thud(m.x + Math.sin(m.face) * 1.6, m.z + Math.cos(m.face) * 1.6); for (const q of [0.8, 1.8, 2.8, 3.5]) { const [x, z] = at(m, q); m.w.puff(x, z, 0, 0, 5); } if (m.w.gore) { const [x, z] = at(m, 3.1); m.w.gore.pool(x, z, m.kind, 3); } }); },
    after(m, u) { const D = m.D, R = m.root, S = m.skin, f = seg(u, 2.2, 2.95); if (f > 0 && (!D.rest || D.sunk === undefined)) { R.updateMatrixWorld(true); const p = S.geometry.attributes.position, I = S.geometry.attributes.skinIndex, Y = []; for (let i = 0; i < p.count; i += 41) if (I.getX(i) >= 3) { S.getVertexPosition(i, _v); Y.push(_v.applyMatrix4(S.matrixWorld).y); } Y.sort((a, b) => a - b); D.sunk = -(Y[Math.floor(Y.length * 0.05)] + 0.04); if (f < 1) D.sunk = Math.max(D.sunk, 0); }
      R.position.y = f > 0 ? D.sunk : 0; R.updateMatrixWorld(true); } },

  /* The Dimkeeper: the dark it lived in comes for it. The pool under it opens, and it sinks fighting, one hand up to the last, until the ground closes round it. Half of it stays standing there */
  dim: { fall: 4.8, stay: 1, own: 1, go(m, u, dt) {
    const s = m.D.side, wild = seg(u, 0.4, 0.8) * (1 - seg(u, 2.7, 3.3)) * (m.calm ? 0.4 : 1), sink = 0.42 * soft(seg(u, 0.5, 1.1)) + 0.36 * soft(seg(u, 1.5, 2.1)) + 0.3 * soft(seg(u, 2.5, 3.2)), slump = drop(u, 3.1, 3.8), rock = shake(u, 3.8, 4, 11) * 0.04, open = soft(seg(u, 0, 0.7)), up = soft(seg(u, 2.2, 2.7)) * (1 - drop(u, 3.2, 3.8));
    m.bod.scale.setScalar(1); m.bod.position.y = -sink; J(m, m.bod, 0.1 * wild * Math.sin(u * 6) + 0.2 * slump + rock, 0, (0.13 * wild * Math.sin(u * 7.5) + 0.2 * slump) * s); J(m, m.trunk, -0.15 * up + 0.42 * slump, 0.25 * wild * Math.sin(u * 5.1), 0.1 * s * slump); J(m, m.head, -0.5 * seg(u, 0.3, 0.8) * (1 - slump) + 0.4 * slump, 0.3 * wild * Math.sin(u * 8), 0.3 * s * slump); J(m, m.jaw, 0.45 * (1 - slump) + 0.25 * slump);
    m.arms.forEach((o, i) => { const sd = i ? -1 : 1, a = Math.sin(u * 9 + i * 2.4); J(m, o, mix(-1.15 + 0.6 * a * wild - (i ? 1.5 * up : 0), -0.75, slump), 0, sd * (0.2 + 0.4 * wild * (0.5 + 0.5 * a) + 0.1 * slump)); J(m, o.low, mix(-0.55 + 0.4 * a * wild + (i ? 0.4 * up : 0), -0.35, slump), 0, 0); o.children[0].userData.slack = true; });
    { const k = drop(u, 3, 3.7); m.staff.quaternion.copy(m.D.was.get(m.staff)[0]); m.staff.rotateZ(-0.5 * k); m.staff.rotateX(0.35 * k); } m.skin.morphTargetInfluences[2] = 0.4 + 0.8 * wild;
    m.pool.visible = true; m.pool.position.set(m.x, 0.024, m.z); m.pool.scale.setScalar(3 + 4 * open - 0.8 * slump); m.pool.material.opacity = 0.5 + 0.48 * open; m.dusk.value = 0.55 * soft(seg(u, 0.5, 3)) * (1 - 0.6 * slump); m.eyeM.color.setRGB(1, 1, 1).multiplyScalar(0.12 + 1.1 * (1 - seg(u, 3, 3.9))); m.halo.visible = u < 3.7; m.halo.opacity = 0.6 * (1 - seg(u, 3, 3.7));
    if (dt && u < 3.2 && m.w.trail && (m.D.tr = (m.D.tr || 0) + dt) > 0.05) { m.D.tr = 0; const a = Math.random() * 6.3; m.w.trail(m.x + Math.sin(a) * 0.4, 1 + Math.random() * 2.2, m.z + Math.cos(a) * 0.4, m.half === 2 ? 0xd8c8ff : 0x6a5a90); }
    for (const [n, t] of [['a', 0.9], ['b', 1.9], ['c', 2.9]]) once(m, n, u, t, () => { if (m.w.snd) m.w.snd('slump', 1, m); m.w.puff(m.x, m.z, 0, 0, 4); }); once(m, 'cry', u, 0.45, () => { if (m.w.growl) m.w.growl(m); }); once(m, 'land', u, 3.8, () => { const [x, z] = at(m, 0.8); thump(m, 0.6, 4, 0); if (m.w.gore) m.w.gore.pool(x, z, m.kind, 1.8); }); },
    after(m, u) { m.root.updateMatrixWorld(true); const k = drop(u, 3.3, 3.95), [cx, cz] = at(m, -0.6); m.arms.forEach((o, i) => { sag(o, o.low.position, k, cx, cz, 0.12, 0.8); sag(o.low, farEnd(o.low.children[0].geometry), k, cx, cz, 0.05, 0.8); }); m.root.updateMatrixWorld(true); } },

  /* The Great Bellows: it swells until the seams give, and then all its air goes out at once: it skids round and round the ring like a burst bladder, slower and flatter, until an empty sack is left */
  bellows: { fall: 4.6, stay: 1, go(m, u, dt) {
    const s = m.D.side, sw = soft(seg(u, 0, 0.95)), pop = seg(u, 1, 1.12), r = seg(u, 1, 3), fl = 1 - (1 - r) ** 1.7, go = u > 1 ? (1 - r) ** 1.3 : 0, c = m.calm ? 0.5 : 1, flop = soft(seg(u, 2.9, 3.7)), sigh = bump(u, 3.75, 0.7), full = u < 1 ? 0.1 + 1.15 * sw : mix(1.2, -1.05, fl) + 0.16 * sigh, heat = u < 1 ? 1 + 2.4 * sw : 3 * (1 - soft(seg(u, 1, 4))) + 0.08;
    for (const o of [m.bag, m.gullet]) { const q = o.morphTargetInfluences; q[0] = Math.max(0, full); q[1] = Math.max(0, -full); q[2] = u < 1 ? 0.75 * sw : mix(-0.25, 0.15, flop); } m.jaw.position.y = LIFT * m.bag.morphTargetInfluences[2];
    m.D.run = 5.4 * go * c; m.D.yaw = s * 7.5 * fl * c; m.D.air = 0.55 * go * Math.abs(Math.sin((u - 1) * 7)) - 0.2 * flop; m.D.roll = s * (0.4 * go * Math.sin(u * 16) * c + 0.1 * flop); m.D.pitch = u < 1 ? -0.08 * sw : 0.3 * go * Math.cos(u * 13) * c;
    const j = u < 1 ? Math.sin(u * 71) * 0.05 * sw * c : 0, big = 1 + 0.13 * sw * (1 - pop); m.bod.position.set(j, 0, 0); m.bod.rotation.set(0, 0, 0); m.bod.scale.set(mix(big, 1.16, fl), mix(big, 0.62, fl) + 0.05 * sigh, mix(big, 1.02, fl));
    m.legs.forEach((o, i) => { const sd = i ? -1 : 1, h = m.hips[i]; o.userData.slack = u > 2.9; o.position.set(h.x + sd * 0.2 * flop, h.y + 0.3 * flop, h.z + 0.1 * flop); const k = Math.sin(u * 19 + i * 3) * go * 0.6 * c; o.rotation.set(k - 0.35 * fl, sd * (0.1 + 0.8 * flop), sd * 0.35 * flop); });
    m.fire.color.setScalar(0.72 * heat); m.muzzle.color.setScalar(0.1); m.eyeM.color.setRGB(1, 0.2, 0.05).multiplyScalar(Math.max(0.04, (u < 1 ? 1.3 + sw : 1.4) * (1 - seg(u, 2.4, 3.6)))); if (m.E && u < 1) m.E.U.uElV.value = 0.6 + 0.4 * sw;
    if (dt && u > 1 && u < 2.8 && m.w.trail) for (let i = 0; i < 2; i++) { const [x, z] = at(m, -1.2); m.w.trail(x + (Math.random() - 0.5) * 0.6, 0.5 + m.D.air + Math.random() * 0.8, z + (Math.random() - 0.5) * 0.6, i ? 0xff8a3a : 0x5a4a44); }
    once(m, 'pop', u, 1, () => { m.w.thud(m.x, m.z); const fx = m.w.fx; if (fx) { fx.flash(m.x, 1.4, m.z, 0xff8a3a, 5, 0.3); fx.ring(m.x, m.z, 2.6, 0xff8a3a, 0.35); } if (m.w.gore) m.w.gore.pool(m.x, m.z, m.kind, 2.4); if (m.w.growl) m.w.growl(m); }); for (let i = 1; i < 4; i++) once(m, 'hop' + i, u, 1 + i * PI / 7, () => { m.w.puff(m.x, m.z, 0, 0, 4); if (m.w.snd) m.w.snd('slump', 1, m); }); once(m, 'land', u, 3.1, () => { thump(m, 0, 7, 0); if (m.w.gore) m.w.gore.pool(m.x, m.z, m.kind, 3.4); }); once(m, 'sigh', u, 3.8, () => { const [x, z] = at(m, 1.4); m.w.puff(x, z, 0, 0, 3); }); } },

  /* The Threadwright: it rears up off its claws, goes over on its back, and its legs draw in one after the other like any spider's. What it had caught pushes against the silk a last time, and then nothing moves */
  wright: { fall: 4.6, stay: 1, lie: [-3.2, 0.4], go(m, u, dt) {
    const s = m.D.side, rear = soft(seg(u, 0, 0.6)), f = drop(u, 0.75, 1.45), hop = bump(u, 1.45, 0.3), wild = seg(u, 0.1, 0.4) * (1 - seg(u, 1.5, 2.1)) * (m.calm ? 0.4 : 1), push = soft(seg(u, 2.3, 2.8)) * (1 - soft(seg(u, 3.4, 4))), tw = bump(u, 3.75, 0.25) + bump(u, 4.15, 0.18);
    m.D.pitch = -1.42 * f; m.D.roll = 0.16 * s * f + 0.03 * push * Math.sin(u * 17); J(m, m.bod, 0, 0, 0); m.bod.position.set(0, m.bod.position.y * (1 - rear), m.D.was.get(m.bod)[1].z * (1 - rear)); m.bod.position.y = 0; J(m, m.trunk, -0.12 * rear * (1 - f) + 0.05 * hop, 0, 0.06 * Math.sin(u * 15) * wild);
    J(m, m.head, -0.45 * rear * (1 - f) - 0.35 * f + 0.12 * hop, 0.5 * s * soft(seg(u, 1.6, 2.4)), 0.3 * s * f); J(m, m.jaw, 0.5 * rear - 0.15 * soft(seg(u, 2.6, 3.4)));
    m.arms.forEach((o, i) => { const a = 1.7 + i * 0.36, c = soft(seg(u, a, a + 0.5)), k = Math.sin(u * 13 + i * 1.9), up = o.top ? 1 : 0, j = tw * (i === 1 || i === 2 ? 0.25 : 0.1); o.userData.slack = o.low.userData.slack = true; J(m, o, mix(-0.6 * rear + 0.5 * k * wild, -1.6 + 0.2 * up + j, c), -0.55 * o.sd * c, o.sd * mix(0.55 * rear + 0.35 * k * wild, -0.12, c)); J(m, o.low, mix(-0.3 + 0.4 * k * wild, -1.55 - 0.2 * up - j, c), -0.4 * o.sd * c, 0); J(m, o.claw, mix(0.3 * k * wild, -0.9, c)); });
    const M = m.caught.morphTargetInfluences; for (let k = 0; k < 4; k++) M[k] = clamp(0.35 * wild + push * (0.75 + 0.35 * Math.sin(u * (9 + k * 2.3) + k * 2)), 0, 1.15); m.eyeM.color.setRGB(1, 0.9, 0.7).multiplyScalar(1.6 * (1 - seg(u, 2, 3.6)) + 0.03);
    once(m, 'cry', u, 0.3, () => { if (m.w.growl) m.w.growl(m); }); once(m, 'land', u, 1.45, () => { m.w.thud(m.x, m.z); for (const q of [-0.6, -1.6, -2.6]) { const [x, z] = at(m, q); m.w.puff(x, z, 0, 0, 5); } if (m.w.gore) { const [x, z] = at(m, -1.6); m.w.gore.pool(x, z, m.kind, 3.4); } }); for (let i = 0; i < 4; i++) once(m, 'leg' + i, u, 2.15 + i * 0.36, () => { if (m.w.snd) m.w.snd('slump', 0.5, m); }); } },

  /* The Pale Astronomer: he is lifted off the ground, limp, while everything in the hole in his head burns at once. Then it goes dark and he drops. His rings come down after him: one lies where it falls, one rolls away and settles like a coin */
  astro: { fall: 5, stay: 1, lie: [0, 3.3], go(m, u, dt) {
    const s = m.D.side, up = soft(seg(u, 0.1, 1.5)), out = seg(u, 2, 2.12), f = drop(u, 2.12, 2.55), hop = bump(u, 2.55, 0.25), glow = u < 2 ? 0.4 + 0.75 * up + (m.calm ? 0 : 0.12 * Math.sin(u * 40) * up) : 1 - out, sway = Math.sin(u * 2.4) * 0.06 * (1 - f);
    m.D.air = 1.15 * up * (1 - f) + 0.1 * hop; m.D.pitch = -0.32 * up * (1 - f) + 1.42 * f; m.D.roll = 0.12 * s * f + sway; m.D.yaw = 0.35 * s * up; J(m, m.bod, 0, 0, 0); m.bod.position.set(0, 0, 0); J(m, m.trunk, -0.2 * up * (1 - f) - 0.05 * f, 0, 0.06 * s * f); J(m, m.head, -0.55 * up * (1 - f) - 0.2 * f, 0.55 * s * f, 0.2 * s * f); J(m, m.jaw, 0.5 * up - 0.25 * f);
    m.sl.forEach((o, i) => { const sd = i ? -1 : 1; J(m, o, 0.12 * up * (1 - f) - 0.1 * f, 0, sd * (0.34 * up * (1 - f) + 0.2 * f)); }); { const I = m.skin.morphTargetInfluences; I[0] = 0.5 * sway * 6 * (1 - f); I[1] = 0.2 * up * (1 - f); I[2] = 1.2 * up * (1 - f) - 0.2 * f; }
    m.skyM.uniforms.t.value = u * (1 + 3 * up); m.skyM.uniforms.F.value = Math.max(0, glow); m.halo.material.opacity = 0.75 * Math.max(0, glow); m.halo.scale.setScalar(0.3 + 1.1 * up * (1 - out)); m.U.uHeat.value = 2.4 * Math.max(0, glow) + 0.02; m.U.uCrack.value = 1; m.iron.emissiveIntensity = 0.3 * Math.max(0, glow) + 0.03; m.dial.visible = m.inner.visible = m.cage.visible = true; for (const o of [m.dial, m.inner, m.cage]) o.children[0].children[0].userData.slack = true;
    if (dt && u > 0.3 && u < 2 && m.w.trail && (m.D.tr = (m.D.tr || 0) + dt) > 0.035) { m.D.tr = 0; const a = Math.random() * 6.3, r = 0.6 + Math.random() * 1.6; m.w.trail(m.x + Math.sin(a) * r, 0.4 + Math.random() * 3, m.z + Math.cos(a) * r, 0x9fc8ff); }
    once(m, 'dark', u, 2, () => { const fx = m.w.fx; if (fx) { fx.flash(m.x, 3, m.z, 0xbfdcff, 2.6, 0.25); fx.ring(m.x, m.z, 3, 0x9fc8ff, 0.4); } }); once(m, 'land', u, 2.55, () => { m.w.thud(m.x, m.z); for (const q of [0.4, 1.4, 2.4]) { const [x, z] = at(m, q); m.w.puff(x, z, 0, 0, 5); } if (m.w.gore) { const [x, z] = at(m, 1.6); m.w.gore.pool(x, z, m.kind, 2.6); } }); once(m, 'ring1', u, 2.85, () => { if (m.w.toll) m.w.toll(m); }); once(m, 'ring2', u, 4.5, () => { if (m.w.snd) m.w.snd('slump', 0.6, m); }); },
    after(m, u) {
      const f = m.face, s = m.D.side; m.root.updateMatrixWorld(true); if (u < 2) { for (const o of [m.dial, m.inner, m.cage]) o.scale.copy(m.D.was.get(o)[2]).multiplyScalar(1 + 0.25 * soft(seg(u, 0, 1.5))); return; } const k = drop(u, 2.05, 2.7); for (const o of [m.dial, m.inner]) o.scale.copy(m.D.was.get(o)[2]).setScalar(1.75);
      { const [x, z] = at(m, 0.3, -s * 1.5); setW(m.dial, x, 0.09 + 0.12 * bump(u, 2.7, 0.3), z, k); _q.setFromEuler(_e.set(PI / 2 + 0.06, f + 0.7, 0, 'YXZ')); turnW(m.dial, _q, k); }
      { const r = seg(u, 2.7, 4.6), way = 1 - (1 - r) ** 1.8, [x, z] = at(m, 0.7 + 0.9 * way, s * (0.9 + 1.1 * way)), tip = soft(seg(u, 3.5, 4.6)), wob = (1 - r) * tip, R = m.D.innerR ??= (m.inner.children[0].children[0].geometry.computeBoundingBox(), m.inner.children[0].children[0].geometry.boundingBox.max.y * 1.28 * 1.75); setW(m.inner, x, mix(R, 0.07, tip), z, k); _q.setFromEuler(_e.set(PI / 2 * tip + 0.35 * wob * Math.sin(u * 23), f + s * 0.6 + PI / 2 + 7 * tip * tip * (1 - 0.6 * r), 0, 'YXZ')); turnW(m.inner, _q, k); m.inner.children[0].rotation.z = -way * 4; }
      { m.cage.scale.setScalar(1.3); const [x, z] = at(m, 2.1, -s * 0.5); setW(m.cage, x, 0.12, z, k); _q.setFromEuler(_e.set(PI / 2 - 0.12, f - 0.5, 0, 'YXZ')); turnW(m.cage, _q, k); m.cage.scale.z *= 1 - 0.7 * k; } m.root.updateMatrixWorld(true); } },

  /* The Glass Pilgrim and the Gloam Tide die in their own files: he breaks into pieces that fall as they fall (pilgrimboss.js), and he is drawn down on his knees by his own drowned (tideboss.js) */
  pilgrim: { fall: 4.8, stay: 1, own: 1, go() {} },
  tide: { fall: 5, stay: 1, own: 1, go() {} },

  /* Dirge Ghoul: sinks to its knees, throws its head back for a last cry while its bells toll, then the head drops. It dies kneeling and never falls over */
  chant: { fall: 2.7, go(m, u) {
    const a = drop(u, 0, 0.45), cry = soft(seg(u, 0.45, 0.8)) * (1 - drop(u, 1.65, 2.05)), d = drop(u, 1.65, 2.1), tr = m.calm ? 0 : Math.sin(u * 47) * 0.02 * cry, rock = shake(u, 2.1, 4, 11) * 0.06;
    plug(m, 0.24, 0.13, 0.19, 0.02); m.D.pitch = 0; m.D.roll = 0; legs(m, [-0.25 * a - 0.3 * d, -0.1 * a - 0.35 * d], [1.7 * a + 0.35 * d, 1.62 * a + 0.4 * d], 0.12 * a);
    J(m, m.trunk, 0.08 * a - 0.32 * cry + 0.78 * d + rock, 0.12 * m.D.side * d, 0.1 * m.D.side * d); J(m, m.head, 0.1 * a - 0.85 * cry + tr + 0.62 * d, 0, 0.22 * m.D.side * d); J(m, m.jaw, 0.5 * cry + 0.12 * d + tr * 2);
    m.arms.forEach((o, i) => { const sd = i ? -1 : 1; J(m, o, -0.15 * a + 0.35 * cry - 0.72 * d, 0, sd * (0.12 + 0.85 * cry)); J(m, o.low, -0.3 * a - 0.35 * cry - 0.1 * d, 0, 0); });
    const f = cry * (0.8 + 0.3 * Math.sin(u * 23)); m.fires.forEach((o, i) => { o.visible = f > 0.04; o.scale.set(0.8 + 0.4 * f, 1.5 * f + 0.01, 0.8 + 0.4 * f); }); const sw = m.calm ? 0 : Math.sin(u * 10) * (cry + shake(u, 2.05, 2.4, 0.01) * 0) ; m.bells.forEach((b, i) => { b.rotation.x = Math.max(-0.12, -0.78 * d) + 0.06; b.rotation.z = Math.sin(u * 10 - i * 0.9) * 0.6 * cry + shake(u, 2.05, 2, 10) * 0.3; }); void sw;
    once(m, 'knees', u, 0.45, () => thump(m, 0, 3, 0)); once(m, 'cry', u, 0.6, () => { if (m.w.toll) m.w.toll(m); }); once(m, 'land', u, 2.05, () => thump(m, 0.2, 2)); } },

  /* Grave Moth: one wing gives out. It comes down in a spin, lands on its back, beats the ground a moment and folds its wings over itself like a sheet */
  moth: { fall: 2.5, go(m, u) {
    const a = seg(u, 0, 0.95), dn = drop(u, 0.95, 1.2), s = m.D.side, beat = (seg(u, 1.1, 1.2) * (1 - seg(u, 1.75, 2))) * (m.calm ? 0 : 1), fold = soft(seg(u, 1.75, 2.45));
    m.D.air = m.D.air0 * (1 - a * a); m.D.yaw = s * 11 * (a - 0.18 * a * a); m.D.pitch = 0.5 * Math.sin(a * PI) * (1 - dn) + 0.12 * dn; m.D.roll = s * mix(0.75 * Math.sin(Math.min(1, a * 1.4) * PI * 0.5), 2.85, dn);
    J(m, m.bod, 0, 0, 0); J(m, m.torso, 0); J(m, m.head, 0.1 + 0.3 * dn, 0.4 * s * dn, 0); J(m, m.jaw, 0.35); J(m, m.tail, 0.5 * a - 0.45 * dn, 0.4 * s * dn, 0); J(m, m.legs, 0.9 * a);
    m.wings.forEach((o, i) => { const sd = i ? -1 : 1, bad = sd === s, fl = bad ? 0.1 : Math.sin(u * 38) * 0.6 * (1 - dn); const z = mix(bad ? 0.95 : fl, 0.16 + beat * (0.32 + 0.32 * Math.sin(u * 30 + i)), dn); o.rotation.set(0, sd * -0.12 * dn + sd * 0.25 * fold, sd * mix(z, -1.85, fold)); });
    if (a < 1 && m.w.trail && (m.D.dust = (m.D.dust || 0) + 1) % 5 === 0) m.w.trail(m.x, m.D.air + 0.6, m.z, 0x8a8474); once(m, 'land', u, 0.95, () => thump(m, 0, 5)); } },

  /* Ashwing: its fire flares up, it dives, ploughs through the ground on its face throwing sparks, and goes out. What is left is grey cinder */
  soot: { fall: 2.4, char: 1, go(m, u, dt) {
    const a = seg(u, 0, 0.55), sl = seg(u, 0.55, 1.5), s = m.D.side, hot = u < 0.55 ? 1.5 : Math.max(0, 1.2 - (u - 0.55) * 0.62) * (m.calm ? 1 : 0.75 + 0.25 * Math.sin(u * 31) * Math.sin(u * 17));
    m.D.air = m.D.air0 * (1 - a * a) + 0.14 * bump(u, 0.62, 0.3); m.D.run = u < 0.55 ? 3.4 : 4.2 * (1 - sl) ** 1.6; m.D.pitch = mix(1.05 * a, 1.45, seg(u, 0.5, 0.75)); m.D.roll = 0.5 * s * a * (1 - seg(u, 0.55, 0.9)) + 0.14 * s * sl; m.D.yaw = 0.7 * s * soft(sl);
    J(m, m.bod, 0, 0, 0); J(m, m.head, -0.5 * a + 0.1 * sl, 0.35 * s * sl, 0); J(m, m.jaw, 0.4); J(m, m.tail, 0.2 - 0.3 * sl + 0.45 * bump(u, 0.6, 0.5), -0.5 * s * sl, 0); J(m, m.legs, 0.9);
    m.wings.forEach((o, i) => { const sd = i ? -1 : 1, up = sd === s; o.rotation.set(0, sd * mix(0.9 * a, up ? 0.1 : -0.05, seg(u, 0.5, 0.8)), sd * mix(0.5, up ? 0.75 + 0.05 * shake(u, 0.8, 2, 14) : 0.14, seg(u, 0.5, 0.9))); });
    m.crack.uniforms.k.value = hot; m.eyeB.color.setScalar(Math.max(0.03, hot * 0.7)); m.D.char = soft(seg(u, 1.1, 2.4));
    if (dt && !m.calm && m.w.trail && u < 1.9 && Math.random() < (u < 1.4 ? 0.7 : 0.2)) { const [x, z] = at(m, 0.5 * Math.random(), Math.random() - 0.5); m.w.trail(x, 0.1 + m.D.air + Math.random() * 0.4, z, Math.random() < 0.5 ? 0xff6a1a : 0xffb040); }
    once(m, 'land', u, 0.55, () => { thump(m, 0.4, 6, 0); m.w.fx.scorch(m.x, m.z, 0.8); }); once(m, 'end', u, 1.45, () => { const [x, z] = at(m, 0.2); m.w.puff(x, z, 0, 0, 5); if (m.w.gore) m.w.gore.pool(x, z, m.kind, m.r * 2); }); } },

  /* Bog Stalker: the blow lifts it clean off its feet. It lands on its shoulders, its long legs swing over, and the bow drops beside it */
  frog: { fall: 2, go(m, u) {
    const a = seg(u, 0, 0.5), sl = seg(u, 0.5, 1.1), s = m.D.side, over = bump(u, 0.42, 0.6), hit = seg(u, 1.02, 1.2), tw = shake(u, 1.15, 3.4, 26) * (m.calm ? 0 : 0.16);
    m.D.air = 0.62 * Math.sin(a * PI) * (u < 0.5 ? 1 : 0); m.D.run = -(u < 0.5 ? 3.6 : 2.2 * (1 - sl) ** 2); m.D.pitch = -1.48 * soft(a * 1.05); m.D.roll = 0.2 * s * a;
    J(m, m.trunk, mix(0.1, -0.05, hit) + 0.35 * over, 0.15 * s, 0); J(m, m.hips, 0.1); J(m, m.head, 0.45 * a - 0.75 * hit, 0.5 * s * hit, 0); J(m, m.jaw, 0.4 * a);
    m.legs.forEach((o, i) => { const sd = i ? -1 : 1, b = sd === s; J(m, o, -0.5 * a - 1.15 * over - (b ? 0.6 : -0.62) * hit + tw * (b ? 1 : -1), 0, sd * 0.16 * a); J(m, o.shin, 0.5 * a + 0.7 * over + (b ? 0.9 : -0.45) * hit + Math.abs(tw), 0, 0); J(m, o.foot, 0.3); });
    m.arms.forEach((o, i) => { const sd = i ? -1 : 1; J(m, o, -0.75 * bump(u, 0.05, 0.6) + 0.3 * hit, 0, sd * (0.6 * a + 0.4 * hit)); J(m, o.low, -0.35 * a, 0, sd * 0.25 * hit); });
    m.nock.visible = false; once(m, 'land', u, 0.5, () => thump(m, -0.6, 6)); once(m, 'heels', u, 1.05, () => thump(m, 0.3, 2, 0)); },
    after(m, u) {   /* the bow has left its hand: it is kept where it falls */
      const b = m.bow, D = m.D; m.bod.updateWorldMatrix(true, false); if (!D.b0) { D.b0 = b.getWorldPosition(new T.Vector3()); D.bq = b.getWorldQuaternion(new T.Quaternion()); const [x, z] = at(m, -0.55, -D.side * 0.95); D.b1 = new T.Vector3(x, 0.05, z); D.bq1 = new T.Quaternion().setFromEuler(new T.Euler(0.03, m.face + 0.8 * D.side, PI / 2 - 0.06, 'YXZ')); }
      const f = seg(u, 0, 0.72); _v.lerpVectors(D.b0, D.b1, f); _v.y = mix(D.b0.y, D.b1.y, f * f) + 0.5 * Math.sin(f * PI) + 0.05 * bump(u, 0.72, 0.18); b.position.copy(m.bod.worldToLocal(_v)); m.bod.getWorldQuaternion(_q).invert(); b.quaternion.slerpQuaternions(D.bq, D.bq1, soft(f)).premultiply(_q); } },

  /* Sporemaw: holds its breath, lets its last cloud go, then empties like a torn sack, and its cap slides off sideways */
  puff: { fall: 2.8, go(m, u) {
    const L = 0.9, a = soft(seg(u, 0, L)), out = seg(u, L, L + 0.18), sag = soft(seg(u, L + 0.05, 2.3)), s = m.D.side, wob = m.calm ? 0 : Math.sin(u * 34) * 0.03 * a * (1 - out), puffs = m.calm ? 0 : shake(u, L + 0.2, 1.8, 13) * 0.05;
    const h = mix(1 - 0.06 * a + 0.2 * bump(u, L, 0.3), 0.36, sag) + puffs, wd = mix(1 + 0.2 * a - 0.14 * bump(u, L, 0.3), 1.34, sag) - puffs; m.bod.scale.set(wd, h, wd);
    J(m, m.trunk, -0.18 * a * (1 - out) + 0.1 * sag, 0, wob + 0.12 * s * sag); m.maw.morphTargetInfluences[0] = clamp(mix(0.95 * a + 0.1, -0.1, out) + 0.5 * soft(seg(u, 1.6, 2.6)), -0.12, 1);
    m.legs.forEach((o, i) => { const sd = i ? -1 : 1; o.position.set(o.home.x * (1 + 0.55 * sag), o.home.y * (1 - 0.35 * sag), o.home.z + 0.16 * sag); o.rotation.set(-1.05 * sag, sd * 0.45 * sag, sd * 0.3 * sag); });
    once(m, 'flop', u, 1.9, () => thump(m, 0, 4, 2.6)); },
    after(m, u) {   /* the cap keeps its own shape while the sack under it sags, and slides off to one side */
      const D = m.D, h = m.bod.scale.y, c = drop(u, 1.35, 1.95), s = D.side, H = D.was.get(m.cap)[1], y = m.trunk.position.y + H.y; _v.set(s * 0.74 * c, mix(y * h, 0.36, c) + 0.07 * bump(u, 1.3, 0.35), 0.16 * c); _q.setFromEuler(_e.set(0.12 * c, 0.5 * s * c, -s * (1.18 * c + 0.07 * shake(u, 1.95, 4, 16)), 'XYZ')); _w.setScalar(1);
      m.cap.matrixAutoUpdate = false; _m.compose(_v, _q, _w).premultiply(m.root.matrixWorld); m.cap.matrix.copy(m.cap.parent.matrixWorld).invert().multiply(_m); m.cap.matrixWorldNeedsUpdate = true; m.cap.updateMatrixWorld(true); } },

  /* Blast Tick: flipped on its back, all legs treading the air, slower and slower, then they curl in and the sac goes dark.
     If its fuse ran out it did this to itself: the sac is gone and a burnt husk comes down */
  tick: { fall: 2.6, go(m, u) {
    const b = m.burst, h = b ? 1.7 : 0.5, T1 = b ? 0.72 : 0.45, a = seg(u, 0, T1), s = m.D.side, curl = soft(seg(u, b ? 0.9 : 1.35, b ? 1.7 : 2.3)), go = (1 - curl) * (m.calm ? 0.3 : 1), sp = 26 * (1 - 0.6 * seg(u, 0.5, 2));
    m.D.air = 4 * h * a * (1 - a); m.D.run = -(b ? 1.6 : 1.4) * (1 - seg(u, 0, T1 + 0.3)); m.D.roll = s * ((b ? 3 : 1) * PI * a + 0.34 * shake(u, T1, 2.6, 9) + 0.16); m.D.pitch = 0.18 * shake(u, T1, 2.2, 7) + (b ? 2 * PI * a : 0);
    if (b) { m.sac.visible = m.rope.visible = false; m.bod.scale.setScalar(1); m.D.char = 1; } else { const k = 1 - 0.34 * curl; m.sac.scale.set(k * (1 + 0.2 * curl), k, k * (1 + 0.1 * curl)); m.crack.uniforms.k.value = Math.max(0, 0.75 * (1 - curl) * (0.6 + 0.4 * Math.sin(u * 19) * Math.sin(u * 7))); } m.tip.visible = false;
    m.legs.forEach((o, i) => { const q = u * sp * 0.45 + o.ph + i * 0.8; o.rotation.set(0, Math.sin(q) * 0.5 * go * -o.sd, o.sd * (mix(0.1 + 0.4 * Math.cos(q) * go, -1.6, curl))); }); J(m, m.head, 0.2 + 0.25 * curl); m.jaws.forEach((o, i) => { o.rotation.z = (i ? -1 : 1) * (0.4 * go * Math.abs(Math.sin(u * 15)) - 0.05); }); m.eyeB.color.setScalar(Math.max(0.05, 0.9 * (1 - curl) * (b ? 0 : 1)));
    once(m, 'land', u, T1, () => thump(m, 0, 3, b ? 0 : 2.4)); } },

  /* Burrower: tries to dig itself to safety. It gets its head and shoulders under, the claws give up, and it is left with its back end in the air */
  dig: { fall: 2.9, own: 1, go(m, u, dt) {
    const a = soft(seg(u, 0, 0.35)), work = seg(u, 0.3, 0.45) * (1 - seg(u, 1.5, 2)) * (m.calm ? 0.4 : 1), d = soft(seg(u, 0.35, 1.7)), limp = drop(u, 1.9, 2.35), s = m.D.side, k = shake(u, 2.35, 5, 14) * 0.05;
    m.root.rotation.x = m.root.rotation.z = 0; m.bod.position.y = -0.1 * a - 0.4 * d - 0.1 * limp + 0.03 * work * Math.sin(u * 23); J(m, m.bod, 0.3 * a + 0.52 * d - 0.16 * limp + k, 0.1 * Math.sin(u * 11) * work, 0.32 * s * limp);
    J(m, m.trunk, 0); J(m, m.head, 0.45 * a, 0, 0); J(m, m.jaw, 0); m.star.forEach(g => g.scale.set(0.6, 0.6, 1));
    m.arms.forEach((g, i) => { const sd = i ? -1 : 1, q = Math.sin(u * 27 + i * PI); J(m, g, -1.0 * a + 0.75 * q * work - 0.2 * limp, 0, sd * (0.15 + 0.4 * limp)); J(m, g.fore, -0.35 + 0.35 * q * work); });
    m.legs.forEach((g, i) => { const sd = i ? -1 : 1, q = Math.sin(u * 21 + i * PI); J(m, g, -0.35 * a + 0.35 * q * work + 0.5 * limp, 0, sd * 0.35 * limp); J(m, g.shin, 0.35 * a - 0.2 * q * work + 0.45 * limp); }); J(m, m.tail, mix(-0.35 * a + 0.2 * Math.sin(u * 19) * work, 0.55, limp), 0.5 * s * limp, 0);
    const [x, z] = at(m, 0.62), M = m.mound; M.visible = true; M.position.set(x, -0.03, z); M.scale.set(0.62 * d + 0.01, 0.3 * d + 0.01, 0.56 * d + 0.01); M.rotation.y = 1.3; m.D.mound = d;
    if (dt && work > 0.2 && (m.D.clod = (m.D.clod || 0) + dt) > 0.09) { m.D.clod = 0; const ox = m.x, oz = m.z; m.x = x; m.z = z; m.throwUp(1, 0.6); m.x = ox; m.z = oz; } m.eyeB.color.setScalar(0.05);
    once(m, 'land', u, 2.3, () => thump(m, -0.2, 5, 2.6)); } },

  /* Twinwick: its three flames go out one after the other, it drops like a stone, bounces and rolls away until it lies still on one cheek */
  twin: { fall: 2.9, go(m, u) {
    const T0 = 0.62, T1 = 0.92, a = seg(u, 0.3, T0), s = m.D.side, r = seg(u, T0, 2.6), way = 1 - (1 - r) ** 2.4;
    m.D.air = u < T0 ? m.D.air0 * (1 - a * a) : 0.28 * bump(u, T0, T1 - T0) + 0.06 * bump(u, T1, 0.16); m.D.sideRun = u > T0 ? s * 3.6 * (1 - r) ** 1.4 : 0; m.D.pitch = 0; m.D.roll = 0;
    m.bod.rotation.set(0, 0, 0); if (!m.D.spin) m.D.spin = m.float.quaternion.clone(); _q.setFromEuler(_e.set(0.28 * way, 0.25 * s * way, -s * (2 * PI * way + 1.25 * way) + 0.1 * shake(u, 2.45, 3, 10), 'XYZ')); m.float.quaternion.copy(_q); if (m.D.k < 1) m.float.quaternion.slerpQuaternions(m.D.spin, _q, m.D.k);
    m.jaws.forEach((o, i) => J(m, o, i ? 0.24 : 0.1)); m.hands.forEach((o, i) => J(m, o, 0, (i ? -1 : 1) * 0.34 * way, 0));
    m.wicks.forEach((g, i) => { const f = 1 - seg(u, 0.06 + i * 0.17, 0.2 + i * 0.17); g.visible = f > 0.02; g.scale.set(f, f * 1.2, f); if (f <= 0.02) once(m, 'w' + i, 1, 0, () => { g.getWorldPosition(_w); m.w.fx.wisp(_w.x, _w.y, _w.z, 2); }); }); m.eyeB.color.setScalar(Math.max(0.03, 1 - u * 1.4));
    once(m, 'land', u, T0, () => thump(m, 0, 5, 2.2)); once(m, 'land2', u, T1, () => thump(m, 0, 2, 0)); } },

  /* Bonehide: the front legs fold, its skull ploughs into the ground, the hind legs stand a moment longer, then the whole weight goes over on its side */
  shell: { fall: 2.9, go(m, u) {
    const a = drop(u, 0, 0.4), sl = seg(u, 0.4, 0.9), st = shake(u, 0.5, 1.2, 9) * 0.05 * (1 - seg(u, 1.2, 1.5)), f = drop(u, 1.3, 1.95), s = m.side || m.D.side, rock = shake(u, 1.95, 3.2, 10) * 0.12, kick = shake(u, 2, 2.6, 19) * (m.calm ? 0 : 0.2);
    m.D.run = u < 0.4 ? 1.6 : 2.1 * (1 - sl) ** 2; m.D.pitch = 0; m.D.roll = 0; J(m, m.bod, mix(0.42 * a, 0.02, f), 0, s * (1.5 * f + rock) + st);
    J(m, m.head, mix(-0.42 * a, -0.25, f), 0.25 * s * f, 0.25 * s * sl * (1 - f)); J(m, m.jaw, 0.1 + 0.25 * f); J(m, m.tail, 0.25 * (1 - f), 0.4 * s * f, 0);
    m.legs.forEach((l, i) => { const sd = i % 2 ? -1 : 1, fr = i < 2; J(m, l, fr ? mix(-1.15 * a, -0.55, f) + kick * sd : mix(-0.35 * a + st * 2, 0.45, f) - kick * sd, 0, sd * mix(fr ? 0.35 * a : 0.1, 0.05, f)); J(m, l.low, fr ? mix(1.75 * a, 0.6, f) : mix(0.1, 0.45, f) + Math.abs(kick)); });
    m.eyeM.color.setRGB(1, 0.1, 0.04).multiplyScalar(0.9 * Math.max(0, 1 - u / 1.2)); once(m, 'chin', u, 0.4, () => thump(m, 0.8, 6, 0)); once(m, 'land', u, 1.95, () => { thump(m, 0, 9, 2.6); const w = m.w; for (const q of [-0.7, 0.7]) { const [x, z] = at(m, q, -s * 0.6); w.puff(x, z, 0, 0, 3); } }); } },
};
export const dieTime = m => { const K = DEATH[m.kind]; return K ? K.fall + (K.stay ? 0.2 : LIE + MELTS) : m.boss ? 1.5 : 2.4; };   /* a guardian's clock stops at the end of its fall */

/* everything a melting body borrowed is handed back, so its next life starts whole */
export function whole(m) { const D = m.D; if (!D) return; m.D = null; const U = m.E && m.E.U; if (U) { U.uMelt.value = 0; U.uChar.value = 0; } if (D.hid) for (const o of D.hid) o.visible = true; if (m.lump) m.lump.visible = false; if (D.cast) for (const o of D.cast) o.castShadow = true; if (m.hips) for (const o of m.legs) o.userData.slack = false; if (m.sac) m.sac.visible = m.rope.visible = true; if (m.mound) m.mound.visible = false; if (m.cap) { m.cap.matrixAutoUpdate = true; m.cap.userData.slack = false; } for (const [o, [q, p, s]] of D.was) { o.quaternion.copy(q); o.position.copy(p); o.scale.copy(s); } if (m.root) m.root.rotation.x = m.root.rotation.z = 0; }

/* called for every body each frame, after its own pose */
export function dying(m, dt) {
  const K = DEATH[m.kind]; if (!K || !m.root) return; if (!m.on || m.state !== 'die') { if (m.D) whole(m); return; }
  const R = m.root, u = m.st0 - m.st; let D = m.D; if (!D || u < D.u) { if (D) whole(m); R.updateMatrixWorld(true); D = m.D = { was: new Map(), side: (m.dvs || (Math.random() < 0.5 ? 1 : -1)) >= 0 ? 1 : -1, face0: m.face, air: 0, air0: Math.max(0, lowest(R)), run: 0, sideRun: 0, pitch: 0, roll: 0, yaw: 0, char: 0, u: 0 }; R.traverse(o => { if (o !== R) D.was.set(o, [o.quaternion.clone(), o.position.clone(), o.scale.clone()]); }); }
  const real = u - D.u; D.u = u; D.k = soft(u / 0.2); const U = m.E && m.E.U;
  if (u < K.fall || !D.rest) {
    const t = Math.min(u, K.fall); if (D.run || D.sideRun) { m.x += (Math.sin(m.face) * D.run + Math.cos(m.face) * D.sideRun) * real; m.z += (Math.cos(m.face) * D.run - Math.sin(m.face) * D.sideRun) * real; m.w.keepIn(m); }
    K.go(m, t, dt); if (K.lie && D.clear === undefined) D.clear = roomFor(m, K.lie); m.face = D.face0 + D.yaw + (D.clear || 0) * soft(seg(t, 0, 0.8)); R.rotation.y = m.face; R.position.x = m.x; R.position.z = m.z;
    if (K.own) R.position.y = 0; else { R.rotation.x = D.pitch * (D.k); R.rotation.z = D.roll; R.position.y = 0; const b = m.bow && m.bow.visible; if (m.cap) m.cap.userData.slack = true; if (b) m.bow.visible = false; R.updateMatrixWorld(true); R.position.y = D.air - 0.03 - lowest(R); if (b) m.bow.visible = true; }
    R.updateMatrixWorld(true); D.y = R.position.y; if (K.after) K.after(m, t); if (U && D.char) U.uChar.value = D.char; if (u >= K.fall) D.rest = true;
  } else { K.go(m, K.fall, 0); R.rotation.y = m.face; if (!K.own) { R.rotation.x = D.pitch; R.rotation.z = D.roll; } R.position.set(m.x, D.y, m.z); if (K.after) { R.updateMatrixWorld(true); K.after(m, K.fall); } }
  /* then the ground takes it: it runs down like wax, spreads, and soaks away */
  const q = K.stay ? 0 : clamp((u - K.fall - LIE) / MELTS, 0, 1); if (q > 0 && U) { if (!D.hid) { D.hid = []; D.cast = []; const grown = new Set((m.E.grown || []).filter(g => g.visible)); D.grown = [...grown]; R.traverse(o => { if (!o.isMesh || grown.has(o)) return; if (o.userData && o.material.userData && o.material.userData.wound) { if (o.castShadow) D.cast.push(o); } else if (o.visible) D.hid.push(o); }); if (m.w.gore) m.w.gore.pool(m.x, m.z, m.kind, m.r * 3); }
    U.uMelt.value = q; U.uMeltAt.value.set(m.x, m.z); for (const o of D.hid) o.visible = false; if (q > 0.2) for (const o of D.cast) o.castShadow = false; for (const g of D.grown) g.scale.setScalar(Math.max(0.001, 1 - q * 3.5)); if (m.mound && D.mound) m.mound.scale.y = 0.3 * D.mound * Math.max(0.01, 1 - q * 1.2); }
}

/* the melting, joined into the skin's own drawing program. uMelt runs from 0 to 1 */
export const MELT = {
  uniforms: () => ({ uMelt: { value: 0 }, uChar: { value: 0 }, uMeltAt: { value: new T.Vector2() } }),
  head: `uniform float uMelt; uniform vec2 uMeltAt; varying float vMelt;
float mH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float mN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mH(i), mH(i + vec2(1, 0)), f.x), mix(mH(i + vec2(0, 1)), mH(i + vec2(1, 1)), f.x), f.y); }
`,
  body: `vMelt = 0.0;
if (uMelt > 0.0) { vec4 mW = modelMatrix * vec4(transformed, 1.0); float mU = mW.y, mR = mN(mW.xz * 5.0) * 0.65 + mN(mW.xz * 13.0 + 7.0) * 0.35, mG = min(1.0, uMelt / 0.72), mD = 1.5 * mG * mG * (0.55 + 0.9 * mR) + 0.35 * mG * mR, mB = clamp((mD - mW.y) / 0.3, 0.0, 1.0);
  mW.xz += normalize(mW.xz - uMeltAt + 0.0001) * mB * (0.1 + 0.34 * mR) * mG; if (mU > -0.03) mW.y = mW.y > mD ? mW.y - mD * 0.999 + 0.02 : 0.02 + 0.03 * mR * (1.0 - mG); if (mU > -0.03) mW.y = max(mW.y, 0.012 + 0.02 * mR * (1.0 - smoothstep(0.75, 1.0, uMelt)));
  vMelt = max(mB, mG * 0.35); vNormal = normalize(mix(vNormal, (viewMatrix * vec4(mR - 0.5, 1.6, 0.5 - mR, 0.0)).xyz, mB * 0.9)); transformed = (inverse(modelMatrix) * mW).xyz; }
`,
  frag: `uniform float uMelt, uChar; varying float vMelt;\n`,
  paint: `if (uChar > 0.001) { float cA = gN(vGp * 16.0) * 0.6 + gN(vGp * 41.0) * 0.4; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.06, 0.056, 0.054) + vec3(0.13, 0.125, 0.12) * smoothstep(0.35, 0.8, cA), uChar * 0.88); totalEmissiveRadiance *= 1.0 - 0.8 * uChar; }
if (uMelt > 0.0) { float mS = gN(vGp * 9.0) * 0.6 + gN(vGp * 27.0) * 0.4; if (mS < (uMelt - 0.68) * 3.2) discard; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.1 + vec3(0.022, 0.011, 0.009), smoothstep(0.0, 0.75, max(vMelt, uMelt))); roughnessFactor = mix(roughnessFactor, 0.9, max(vMelt, min(1.0, uMelt * 2.0))); totalEmissiveRadiance *= 1.0 - max(vMelt, min(1.0, uMelt * 2.0)); }
`,
  dull: `if (uMelt > 0.0) { float mL = 1.0 - max(vMelt, min(1.0, uMelt * 2.0)); material.specularColor *= mL; material.specularF90 *= mL; }   /* seen flat, wet skin would mirror the whole moonlit sky */
`,
};
