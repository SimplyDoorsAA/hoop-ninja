/* The skeleton both fighters share: joints only. Their bodies, scarf, braid and armour are fitted to it in heroes.js, which also sets where each joint sits. */
import * as T from './three.module.min.js';

export function makeHero() {
  const joint = up => { const g = new T.Group(); if (up) up.add(g); return g; }, K = { rig: joint() };
  K.body = joint(K.rig); K.chest = joint(K.body); K.head = joint(K.chest);
  for (const [arm, leg] of [['R', 'r'], ['L', 'l']]) { const a = joint(K.chest), e = joint(a), hand = joint(e), t = joint(K.rig), b = joint(t), f = joint(b); a.rotation.order = 'YXZ'; K[arm] = { a, e, hand }; K[leg] = { a: t, e: b, f }; }
  return K;
}

/* ---------- a glowing ribbon that follows two points, for the blade and the dash ---------- */
export class Ribbon {   // soft at both edges, brightest near the tip, and it narrows towards the tip's path as it fades
  constructor(scene, color, n = 14, glow = 0.55) {
    this.n = n; this.sub = 5; this.m = (n - 1) * this.sub + 1; this.glow = glow; this.pts = []; this.g = new T.BufferGeometry(); this.p = new Float32Array(this.m * 9); this.c = new Float32Array(this.m * 9); this.col = new T.Color(color); this.v = new Float32Array(6);
    this.g.setAttribute('position', new T.BufferAttribute(this.p, 3)); this.g.setAttribute('color', new T.BufferAttribute(this.c, 3)); const ix = []; for (let i = 0; i < this.m - 1; i++) for (const k of [0, 1]) { const a = i * 3 + k; ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } this.g.setIndex(ix);
    this.mesh = new T.Mesh(this.g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false })); this.mesh.frustumCulled = false; scene.add(this.mesh);
  }
  step(on, a, b, dt) {
    const L = this.pts; for (const q of L) q[6] -= dt * 60 / this.n; while (L.length && L[L.length - 1][6] <= 0) L.pop();
    if (on) L.unshift([a.x, a.y, a.z, b.x, b.y, b.z, 1]); if (L.length > this.n) L.length = this.n;
    this.mesh.visible = L.length > 1; if (!this.mesh.visible) return;
    const grown = Math.min(1, (L.length - 1) / 5), at = i => L[Math.max(0, Math.min(L.length - 1, i))], C = this.col, v = this.v;
    for (let i = 0; i < this.m; i++) {   // a smooth curve through the recorded points
      const s = Math.min(i / this.sub, L.length - 1), j = Math.floor(s), t = s - j, A = at(j - 1), B = at(j), D = at(j + 1), E = at(j + 2), o = i * 9;
      for (let k = 0; k < 6; k++) v[k] = 0.5 * (2 * B[k] + (D[k] - A[k]) * t + (2 * A[k] - 5 * B[k] + 4 * D[k] - E[k]) * t * t + (3 * B[k] - A[k] - 3 * D[k] + E[k]) * t * t * t);
      const age = Math.max(0, B[6] + (D[6] - B[6]) * t), w = 0.25 + 0.75 * age; for (let k = 0; k < 3; k++) { const d = v[k + 3] - v[k]; this.p[o + k] = v[k + 3] - d * w; this.p[o + 3 + k] = v[k + 3] - d * w * 0.2; this.p[o + 6 + k] = v[k + 3]; }
      const f = age ** 1.7 * this.glow * grown * Math.min(1, (L.length - 1 - s) / Math.max(1, (L.length - 1) * 0.7)) ** 1.3 * Math.min(1, 0.1 + s * 0.45); this.c.set([0, 0, 0, C.r * f, C.g * f, C.b * f, C.r * f * 0.12, C.g * f * 0.12, C.b * f * 0.12], o);
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.color.needsUpdate = true;
  }
}
