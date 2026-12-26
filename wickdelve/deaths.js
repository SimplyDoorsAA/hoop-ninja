/* How each kind of monster dies. The ordinary ones fall by their own weight (FALL, ragdoll.js) and lie there until nobody can see them.
   A guardian's death is acted out (DEATH).
   The poses here are written over the ones in monsters2.js and monster.js, after those have run. Whatever a body does, its lowest point is kept on the ground,
   so it looks heavy: only "air" lifts it. Melting itself is done where the skin is drawn (MELT below, joined on in elements.js).
   A guardian's body stays where it fell until the hero calls it up again (stay). Guardians without a death in here still use the one in monsters2.js. */
import * as T from './three.module.min.js';
import { Ragdoll } from './ragdoll.js';
const LIFT = 45 * 0.0026;   /* the Bellows' lower lip, as in bellows.js */
const LONG = 1e6;   /* an ordinary body has no clock of its own: it goes when nobody can see it (packs.js) */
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

/* How each kind of ordinary monster falls. The falling itself is worked out in ragdoll.js from weight and the last blow; what differs is how heavy each one is, what gives out first, and what
   its own body does (fire, bells, wings, breath). body: what the falling needs to know. look: jaws, eyes, flames and the like, u seconds after the blow */
const pair = (list, f) => list.map((o, i) => f(o, i ? -1 : 1, i));
const armsOf = (m, mass = 5, r = 0.07, low = 'low') => pair(m.arms, (o, sd) => ({ o, low: o[low], mass, r, rest: [sd * 0.55, 0, 0.25], swing: 1.45, bend: -0.7, fold: 0.85, stiff: 0.05 })), legsOf = (m, mass = 8, r = 0.09, low = 'low', o2 = {}) => pair(m.legs, (o, sd) => ({ o, low: o[low], mass, r, rest: [sd * 0.2, 0, 0.45], swing: 1.25, bend: 0.95, fold: 1.1, stiff: 0.2, ...o2 }));
const headOf = (m, mass, r, tip, swing = 0.6) => ({ o: m.head, mass, r, tip, swing, stiff: 0.12 });
/* strength that keeps the trunk upright for a moment while the legs already give way */
const upright = (rd, h, until, k) => { if (rd.t > until) return; _v.set(0, 1, 0).applyQuaternion(rd.q); const f = k * h * (1 - rd.t / until); rd.w.x += _v.z * -f; rd.w.z += _v.x * f; rd.w.multiplyScalar(1 - 5 * h); };
/* it goes over the way it was struck, whatever its legs were doing */
const lean = (rd, m, h, a, b, k) => { if (rd.t > a && (rd.t < b || (rd.t < b + 1.6 && _v.set(0, 1, 0).applyQuaternion(rd.q).y > 0.6))) { rd.w.x += m.D.push.z * k * h; rd.w.z -= m.D.push.x * k * h; } };
const fwd = (rd, m) => _w.set(Math.sin(m.face), 0, Math.cos(m.face));
/* a beast on four legs heels over onto its side: between a and b seconds it turns about its own length at up to v, until its back points as low as `to` */
const roll = (rd, m, h, a, b, v, to) => { if (rd.t < a || rd.t > b || _v.set(0, 1, 0).applyQuaternion(rd.q).y < to) return; _w.set(0, 0, 1).applyQuaternion(rd.q); _w.y = 0; _w.normalize(); const s = m.D.side, now = rd.w.dot(_w) * s, want = v * Math.min(1, (rd.t - a) / 0.35); if (now < want) rd.w.addScaledVector(_w, s * (want - now) * Math.min(1, 45 * h)); };
export const FALL = {
  /* Rot Ghoul: fat and heavy. The legs fold under it and it goes over the way it was hit, belly rolling */
  mud: { body: m => ({ core: m.bod, mass: 60, push: 0.55, top: 0.75, hold: 0.32, limbs: [...armsOf(m, 7), ...legsOf(m, 9, 0.1, 'low', { life: 0.22, stiff: 0.08, ...(m.skinned && { swing: 0.85 }) }), headOf(m, 7, 0.17, [0, 0.16, 0.03])], force: (rd, h) => { upright(rd, h, 0.25, 26); lean(rd, m, h, 0.2, 1, 7); } }),
    look(m, u) { plug(m, 0.25, 0.13, 0.2, 0.02); J(m, m.jaw, 0.42 * soft(u / 0.4)); } },
  /* Dirge Ghoul: the song breaks off. It drops to its knees, upright for a heartbeat while the candles gutter, and tips over */
  chant: { body: m => ({ core: m.bod, mass: 55, push: 0.25, top: 0.3, hold: 0.5, limbs: [...armsOf(m, 6), ...legsOf(m, 7, 0.1, 'low', { life: 0.14, stiff: 0.08, ...(m.skinned && { swing: 0.85 }) }), headOf(m, 6, 0.15, [0, 0.16, 0.05])], force: (rd, h) => { upright(rd, h, 0.4, 60); lean(rd, m, h, 0.34, 0.9, 9); } }),
    look(m, u) { plug(m, 0.24, 0.13, 0.19, 0.02); J(m, m.jaw, 0.45); m.fires.forEach((o, i) => { const f = Math.max(0, 1 - u / (0.45 + i * 0.13)) * (0.7 + 0.3 * Math.sin(u * 40 + i * 2)); o.visible = f > 0.04; o.scale.set(0.5 + 0.5 * f, f + 0.01, 0.5 + 0.5 * f); }); const s = m.calm ? 0 : Math.exp(-u * 1.3); m.bells.forEach((b, i) => { b.rotation.x = 0.06 + 0.35 * s * Math.sin(u * 11 + i); b.rotation.z = 0.6 * s * Math.sin(u * 9 - i * 0.9); }); once(m, 'cry', u, 0.05, () => { if (m.w.toll) m.w.toll(m); }); } },
  /* Bog Stalker: thin and light. The blow takes it off its feet and it lands in a tangle of long legs; the bow falls beside it */
  frog: { body: m => ({ core: m.bod, mass: 26, push: 1.35, up: 0.55, top: 1.5, hold: 0.22, skip: [m.bow], limbs: [...armsOf(m, 3, 0.05), ...pair(m.legs, (o, sd) => ({ o, low: o.shin, mass: 5, r: 0.06, rest: [sd * 0.25, 0, 0.35], swing: 1.15, bend: 0.9, fold: 0.9, stiff: 0.1 })), headOf(m, 4, 0.14, [0, 0.17, 0.05])] }),
    look(m) { J(m, m.jaw, 0.35); m.nock.visible = false; },
    after(m, u) {   /* the bow has left its hand and is kept where it falls */
      const b = m.bow, D = m.D; m.bod.updateWorldMatrix(true, false); if (!D.b0) { D.b0 = D.bow[0]; D.bq = D.bow[1]; const [x, z] = [D.b0.x + D.push.x * 0.9 + Math.cos(m.face) * 0.5 * D.side, D.b0.z + D.push.z * 0.9 - Math.sin(m.face) * 0.5 * D.side]; D.b1 = new T.Vector3(x, 0.05, z); D.bq1 = new T.Quaternion().setFromEuler(new T.Euler(0.03, m.face + 0.8 * D.side, PI / 2 - 0.06, 'YXZ')); }
      const f = seg(u, 0, 0.62); _v.lerpVectors(D.b0, D.b1, f); _v.y = mix(D.b0.y, D.b1.y, f * f) + 0.3 * Math.sin(f * PI) + 0.05 * bump(u, 0.62, 0.18); b.position.copy(m.bod.worldToLocal(_v)); m.bod.getWorldQuaternion(_q).invert(); b.quaternion.slerpQuaternions(D.bq, D.bq1, soft(f)).premultiply(_q); } },
  /* Bonehide: all weight. The front legs buckle and the skull hits the ground, then the hind end follows and it rolls onto its side */
  shell: { body: m => ({ core: m.bod, mass: 150, push: 0.35, top: 0.12, hold: 0.45, rub: 0.7, settle: 1.6, limbs: [...m.legs.map((o, i) => ({ o, low: o.low, mass: 12, r: 0.13, rest: [(i % 2 ? -1 : 1) * 0.25, 0, i < 2 ? 0.2 : -0.1], swing: 1.45, bend: i < 2 ? 1.1 : 0.9, fold: 1.25, stiff: 0.06, life: i < 2 ? 0.12 : 0.34 })), headOf(m, 16, 0.24, [0, 0.05, 0.3], 0.5), { o: m.tail, mass: 3, r: 0.06, swing: 0.7, stiff: 0.05 }], limp: 0.42, force: (rd, h) => { rd.w.y *= 1 - 9 * h; roll(rd, m, h, 0.5, 1.9, 2.2, 0.12); } }),
    look(m, u) { J(m, m.jaw, 0.38 * soft(u / 0.5)); m.eyeM.color.setRGB(1, 0.1, 0.04).multiplyScalar(0.9 * Math.max(0, 1 - u / 0.9)); } },
  /* Grave Moth: one wing gives out and it comes down turning, light as it is, and lies with its wings spread anyhow */
  moth: { body: m => ({ core: m.bod, mass: 9, run: 0.8, settle: 2, push: 0.9, up: 0.3, top: 0.5, hold: 0.5, most: 6, limbs: [...pair(m.wings, (o, sd) => ({ o, mass: 0.7, r: 0.03, tip: [sd * 0.62, 0, -0.04], swing: 1.05, stiff: 0.12, air: 7 })), headOf(m, 1.6, 0.12, [0, 0, 0.18], 0.5), { o: m.tail, mass: 1.4, r: 0.1, tip: [0, -0.12, -0.42], swing: 0.7, stiff: 0.05 }], skip: [m.legs], fallK: rd => (rd.hitV ? 1 : 0.42), force: (rd, h) => { if (!rd.hitV) { rd.w.y += m.D.side * 26 * h; rd.w.x += Math.sin(rd.t * 9) * 5 * h; rd.w.multiplyScalar(1 - 1.5 * h); rd.v.x += Math.sin(rd.t * 8 + m.face) * 5 * h; rd.v.z += Math.cos(rd.t * 8 + m.face) * 5 * h; } } }),
    look(m, u, dt, rd) { m.eyeC.setScalar(Math.max(0, 0.9 - u * 0.8)); J(m, m.jaw, 0.35); m.legs.scale.y = 1 - 0.75 * soft(m.D.land ? (u - m.D.land) / 0.25 : 0); J(m, m.legs, 0.5 + 0.12 * Math.sin(u * 22) * Math.max(0, 1 - u / 1.6) * (m.calm ? 0 : 1)); if (!rd.hitV && dt) { const g = m.wings[m.D.side > 0 ? 0 : 1]; void g; if (m.w.trail && (m.D.dust = (m.D.dust || 0) + 1) % 5 === 0) m.w.trail(rd.p.x, rd.p.y, rd.p.z, 0x8a8474); } } },
  /* Ashwing: comes down burning in the way it was flying, tumbles, and goes out. What is left is grey cinder */
  soot: { char: 1, body: m => ({ core: m.bod, mass: 14, run: 4, push: 0.5, up: 0.2, top: 0.4, hold: 0.3, rub: 0.4, most: 6, limbs: [...pair(m.wings, (o, sd) => ({ o, mass: 0.9, r: 0.04, tip: [sd * 0.55, 0.03, -0.14], swing: 0.95, stiff: 0.1, air: 6 })), headOf(m, 1.8, 0.11, [0, 0.12, 0.08], 0.5), { o: m.tail, mass: 2, r: 0.09, swing: 0.8, stiff: 0.05 }], skip: [m.legs], force: (rd, h) => { if (!rd.hitV) { fwd(rd, m); rd.v.addScaledVector(_w, 8 * h); rd.w.x += _w.z * 9 * h; rd.w.z -= _w.x * 9 * h; } } }),
    look(m, u, dt, rd) { const hot = Math.max(0, 1.4 - u * 0.7) * (m.calm ? 1 : 0.75 + 0.25 * Math.sin(u * 31) * Math.sin(u * 17)); J(m, m.jaw, 0.4); J(m, m.legs, 0.7); m.legs.scale.y = 1 - 0.75 * soft(m.D.land ? (u - m.D.land) / 0.25 : 0); m.crack.uniforms.k.value = hot; m.eyeB.color.setScalar(Math.max(0.03, hot * 0.7)); m.D.char = soft(seg(u, 0.9, 2.4)); if (dt && !m.calm && m.w.trail && u < 1.9 && Math.random() < (u < 1.2 ? 0.6 : 0.2)) m.w.trail(rd.p.x + Math.random() - 0.5, rd.p.y + Math.random() * 0.3, rd.p.z + Math.random() - 0.5, Math.random() < 0.5 ? 0xff6a1a : 0xffb040); },
    land(m) { m.w.fx.scorch(m.x, m.z, 0.8); } },
  /* Blast Tick: knocked over, it treads the air slower and slower until the legs draw in and the sac goes dark. If its fuse ran out only a burnt husk comes down */
  tick: { body: m => ({ core: m.bod, mass: 12, spin: 12, push: m.burst ? 0.8 : 1.1, up: m.burst ? 2.2 : 1.1, top: m.burst ? 3.4 : 2.3, hold: 0.2, rub: 0.5, skip: [...m.legs, m.rope], limbs: [] }),
    look(m, u) { const b = m.burst, curl = soft(seg(u, b ? 0.6 : 1.1, b ? 1.3 : 2.2)), go = (1 - curl) * (m.calm ? 0.3 : 1); if (b) { m.sac.visible = m.rope.visible = false; if (m.skinned) { m.sac.scale.setScalar(0.001); m.rope.scale.setScalar(0.001); } m.D.char = 1; } else { const k = 1 - 0.3 * curl; m.sac.scale.set(k * (1 + 0.2 * curl), k, k * (1 + 0.1 * curl)); m.crack.uniforms.k.value = Math.max(0, 0.75 * (1 - curl) * (0.6 + 0.4 * Math.sin(u * 19) * Math.sin(u * 7))); } m.tip.visible = false;
      m.legs.forEach((o, i) => { const q = m.D.ph = (i ? m.D.ph : (m.D.ph || 0) + 0.02 * go) , w = q * 11 + o.ph + i * 0.8; o.rotation.set(0, Math.sin(w) * 0.45 * go * -o.sd, o.sd * mix(0.1 + 0.35 * Math.cos(w) * go, -1.35, curl)); }); J(m, m.head, 0.2 + 0.25 * curl); m.jaws.forEach((o, i) => { o.rotation.z = (i ? -1 : 1) * (0.4 * go * Math.abs(Math.sin(u * 15)) - 0.05); }); m.eyeB.color.setScalar(Math.max(0.05, 0.9 * (1 - curl) * (b ? 0 : 1))); } },
  /* Burrower: the big digging arms slide out from under it and it slumps flat, then heels over to one side */
  dig: { body: m => ({ core: m.bod, mass: 75, push: 0.4, top: 0.2, hold: 0.35, rub: 0.75, limbs: [...pair(m.arms, (o, sd) => ({ o, low: o.fore, mass: 11, r: 0.12, rest: [sd * 0.75, 0, 0.35], swing: 1.05, bend: -0.2, fold: 0.7, tip: [0, -0.12, 0.45], stiff: 0.25, life: 0.3 })), ...legsOf(m, 7, 0.1, 'shin', { rest: [0, 0, 0.1], life: 0.55 }), headOf(m, 10, 0.2, [0, -0.04, 0.4], 0.55), { o: m.tail, mass: 2, r: 0.08, swing: 0.7, stiff: 0.05 }], limp: 0.4, force: (rd, h) => roll(rd, m, h, 0.45, 1.8, 2.6, -0.1) }),
    look(m, u) { J(m, m.jaw, 0.3 * soft(u / 0.6)); const k = 1 - 0.4 * soft(u / 1.2); m.star.forEach(g => g.scale.set(k, k, 1)); m.eyeB.color.setScalar(0.05); } },
  /* Twinwick: the flames go out, and what they held up drops like a stone and rolls until it finds its flat side */
  twin: { body: m => ({ core: m.bod, mass: 40, push: 0.75, up: 0.1, top: 2.2, spin: 9, hold: 0.25, bounce: 0.4, rub: 0.6, skip: [m.drips], limbs: pair(m.hands, (o, sd) => ({ o, mass: 1.5, r: 0.05, tip: [sd * 0.04, 0, 0.38], swing: 0.45, stiff: 0.1 })), fallK: rd => clamp(rd.t * 6, 0.1, 1.3) }),
    look(m, u) { m.jaws.forEach((o, i) => J(m, o, i ? 0.3 : 0.16)); m.wicks.forEach((g, i) => { const f = 1 - seg(u, 0.04 + i * 0.09, 0.14 + i * 0.09); g.visible = f > 0.02; g.scale.set(f, f * 1.2, f); if (f <= 0.02) once(m, 'w' + i, 1, 0, () => { g.getWorldPosition(_w); m.w.fx.wisp(_w.x, _w.y, _w.z, 2); }); }); m.eyeB.color.setScalar(Math.max(0.03, 1 - u * 2)); } },
  /* Sporemaw: it chokes on its own cloud, swelling; when that is out it is an empty sack that sinks in and tips over */
  puff: { body: m => ({ core: m.bod, mass: 30, push: 0.12, top: 0.1, hold: 0.5, skip: [], limbs: [...pair(m.legs, (o, sd) => ({ o, mass: 5, r: 0.07, tip: [0, -0.28, 0.02], swing: 1, rest: [sd * 0.3, 0, 0.3], stiff: 0.5, life: 0.6 })), { o: m.cap, mass: 5, r: 0.2, tip: [0, 0.2, 0], swing: 0.5, stiff: 0.25, life: 0.7 }], force: (rd, h) => { upright(rd, h, 0.45, 90); lean(rd, m, h, 0.3, 1, 26); } }),
    look(m, u) { const a = soft(seg(u, 0, 0.42)), out = seg(u, 0.42, 0.55), sag = soft(seg(u, 0.5, 1.6)); m.maw.morphTargetInfluences[0] = clamp(mix(0.95 * a + 0.1, 0.1, out) + 0.4 * sag, -0.12, 1); const wd = mix(1 + 0.16 * a * (1 - out), 1.12, sag), h = mix(1 - 0.04 * a, 0.72, sag); m.maw.scale.set(wd, h, wd); } },
};

export const DEATH = {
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
    after(m, u) { const D = m.D, R = m.root, S = m.skinned || m.skin, f = seg(u, 2.2, 2.95); if (f > 0 && (!D.rest || D.sunk === undefined)) { R.updateMatrixWorld(true); const p = S.geometry.attributes.position, I = S.geometry.attributes.skinIndex, Y = []; for (let i = 0; i < p.count; i += 41) if (I.getX(i) >= 3) { S.getVertexPosition(i, _v); Y.push(_v.applyMatrix4(S.matrixWorld).y); } Y.sort((a, b) => a - b); D.sunk = -(Y[Math.floor(Y.length * 0.05)] + 0.04); if (f < 1) D.sunk = Math.max(D.sunk, 0); }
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

};
for (const k of Object.keys(FALL)) DEATH[k] = { fall: 0, rag: 1 };
export const dieTime = m => { const K = DEATH[m.kind]; return K ? K.fall + (K.stay ? 0.2 : LONG) : m.boss ? 1.5 : 2.4; };   /* a guardian's clock stops at the end of its fall */

/* everything a melting body borrowed is handed back, so its next life starts whole */
export function whole(m) { const D = m.D; if (!D) return; m.D = null; const U = m.E && m.E.U; if (U) { U.uMelt.value = 0; U.uChar.value = 0; } if (D.hid) for (const o of D.hid) o.visible = true; if (m.lump) m.lump.visible = false; if (D.cast) for (const o of D.cast) o.castShadow = true; if (m.hips) for (const o of m.legs) o.userData.slack = false; if (m.sac) { m.sac.visible = m.rope.visible = true; m.rope.scale.setScalar(1); } if (m.mound) m.mound.visible = false; if (m.cap) { m.cap.matrixAutoUpdate = true; m.cap.userData.slack = false; } for (const [o, [q, p, s]] of D.was) { o.quaternion.copy(q); o.position.copy(p); o.scale.copy(s); } if (m.root) m.root.rotation.x = m.root.rotation.z = 0; }

/* an ordinary monster: from the blow on, its body belongs to its own weight */
const _p = new T.Vector3(); function fall(m, dt) {
  const F = FALL[m.kind], R = m.root; let D = m.D; if (!D) {
    const b = m.blow || [0, 0, 1], k = 1.5 + Math.min(4, b[2] || 0) * 0.3; R.rotation.x = R.rotation.z = 0; R.position.set(m.x, R.position.y, m.z); R.updateMatrixWorld(true);
    D = m.D = { was: new Map(), side: Math.random() < 0.5 ? 1 : -1, face0: m.face, k: 0, u: 0, char: 0, x0: m.x, z0: m.z }; if (!b[0] && !b[1]) { b[0] = -Math.sin(m.face); b[1] = -Math.cos(m.face); } D.push = new T.Vector3(b[0], 0, b[1]); D.fore = b[0] * Math.sin(m.face) + b[1] * Math.cos(m.face) > 0; { const s = b[0] * Math.cos(m.face) - b[1] * Math.sin(m.face); if (Math.abs(s) > 0.25) D.side = s > 0 ? -1 : 1; }
    if (m.bow) D.bow = [m.bow.getWorldPosition(new T.Vector3()), m.bow.getWorldQuaternion(new T.Quaternion())]; D.h = R.position.y; R.traverse(o => { if (o !== R) D.was.set(o, [o.quaternion.clone(), o.position.clone(), o.scale.clone()]); });
    D.rd = new Ragdoll(m, F.body(m)); D.rd.blow(b[0], b[1], k, (Math.random() - 0.5) * 1.6); }
  const rd = D.rd, U = m.E && m.E.U; D.u += dt; const u = D.u; D.k = soft(u / 0.2); for (const [o, [q, p]] of D.was) { o.quaternion.copy(q); o.position.copy(p); }
  R.position.set(m.x, D.h, m.z); R.rotation.set(0, m.face, 0); R.updateMatrixWorld(true);
  if (!rd.done && dt > 0) { let left = Math.min(dt, 0.05); while (left > 1e-4) { const d = Math.min(left, 1 / 60); rd.step(d); left -= d; } _p.copy(rd.p); m.x = _p.x; m.z = _p.z; m.kx = m.kz = 0; if (m.v) m.v = 0; m.w.keepIn(m); const dx = m.x - _p.x, dz = m.z - _p.z; if (dx || dz) { rd.shift(dx, dz); if (Math.abs(dx) + Math.abs(dz) > 0.002) { rd.v.x *= 0.6; rd.v.z *= 0.6; } } R.position.x = m.x; R.position.z = m.z; R.updateMatrixWorld(true);
    if (rd.hitV > 0.7 && !D.land) { D.land = u; thump(m, 0, Math.round(2 + m.r * 8), 0); if (F.land) F.land(m); } if (rd.done || (D.land && u > D.land + 0.9)) once(m, 'pool', 1, 0, () => { if (m.w.gore && !m.burst) m.w.gore.pool(m.x, m.z, m.kind, m.r * 2.4); }); }
  if (rd.done && u > 3.2) D.still = (D.still || 0) + 1; F.look(m, u, dt, rd); rd.show(); if (F.after) { R.updateMatrixWorld(true); F.after(m, u); } if (U && D.char) U.uChar.value = D.char; R.updateMatrixWorld(true);
}

/* called for every body each frame, after its own pose */
export function dying(m, dt) {
  const K = DEATH[m.kind]; if (!K || !m.root) return; if (!m.on || m.state !== 'die') { if (m.D) whole(m); return; } if (K.rag) { fall(m, dt); return; }
  const R = m.root, u = m.st0 - m.st; let D = m.D; if (!D || u < D.u) { if (D) whole(m); R.updateMatrixWorld(true); D = m.D = { was: new Map(), side: (m.dvs || (Math.random() < 0.5 ? 1 : -1)) >= 0 ? 1 : -1, face0: m.face, air: 0, air0: Math.max(0, lowest(R)), run: 0, sideRun: 0, pitch: 0, roll: 0, yaw: 0, char: 0, u: 0 }; R.traverse(o => { if (o !== R) D.was.set(o, [o.quaternion.clone(), o.position.clone(), o.scale.clone()]); }); }
  const real = u - D.u; D.u = u; D.k = soft(u / 0.2); const U = m.E && m.E.U;
  if (u < K.fall || !D.rest) {
    const t = Math.min(u, K.fall); if (D.run || D.sideRun) { m.x += (Math.sin(m.face) * D.run + Math.cos(m.face) * D.sideRun) * real; m.z += (Math.cos(m.face) * D.run - Math.sin(m.face) * D.sideRun) * real; m.w.keepIn(m); }
    K.go(m, t, dt); if (K.lie && D.clear === undefined) D.clear = roomFor(m, K.lie); m.face = D.face0 + D.yaw + (D.clear || 0) * soft(seg(t, 0, 0.8)); R.rotation.y = m.face; R.position.x = m.x; R.position.z = m.z;
    if (K.own) R.position.y = 0; else { R.rotation.x = D.pitch * (D.k); R.rotation.z = D.roll; R.position.y = 0; const b = m.bow && m.bow.visible; if (m.cap) m.cap.userData.slack = true; if (b) m.bow.visible = false; R.updateMatrixWorld(true); R.position.y = D.air - 0.03 - lowest(R); if (b) m.bow.visible = true; }
    R.updateMatrixWorld(true); D.y = R.position.y; if (K.after) K.after(m, t); if (U && D.char) U.uChar.value = D.char; if (u >= K.fall) D.rest = true;
  } else { K.go(m, K.fall, 0); R.rotation.y = m.face; if (!K.own) { R.rotation.x = D.pitch; R.rotation.z = D.roll; } R.position.set(m.x, D.y, m.z); if (K.after) { R.updateMatrixWorld(true); K.after(m, K.fall); } }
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
