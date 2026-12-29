/* What a body tumbling over the ground throws up: dead leaves, wet mud, ash, snow, petals, whatever the land is made of.
   One small heap of folded flakes, drawn in one go; they fly, flutter down, lie a moment and are gone. */
const LANDS = [   /* the colours of the flakes, how big, how much they flutter (0 falls like mud, 1 floats like a leaf), the colour of the dust itself */
  { col: [0x6a5a34, 0x7d6a3e, 0x4c5230, 0x3a3226], size: 0.055, float: 0.8, dust: 0xa89a7e },
  { col: [0x2c3024, 0x3a3a28, 0x4a5436, 0x23261e], size: 0.045, float: 0.15, dust: 0x7f8a78 },
  { col: [0x1c1a19, 0x35302d, 0x5a5048, 0x8a4a26], size: 0.045, float: 0.9, dust: 0x7a706a },
  { col: [0xe8f0f6, 0xd4e2ee, 0xf6fafc, 0xb8cad8], size: 0.05, float: 0.3, dust: 0xe2ecf4 },
  { col: [0xa8541e, 0xc27a28, 0x7a3a1c, 0x8a7a30], size: 0.065, float: 1, dust: 0xb09a78 },
  { col: [0xcfc4d4, 0x8c8a70, 0x5c6248, 0xe4d8dc], size: 0.05, float: 0.9, dust: 0xaaa69c }];
export function makeScuff(T, scene, calm) {
  const N = 56, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 1, 0.55, 0.22, 0, 0, 0, -1, 0, 0, 1, 0, 0, -1, -0.55, 0.22, 0], 3)); g.computeVertexNormals();
  const o = new T.InstancedMesh(g, new T.MeshLambertMaterial({ side: T.DoubleSide }), N), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3(), C = new T.Color(), P = Array.from({ length: N }, () => ({ t: 0, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, r: 0, w: 0, f: 0 })); let at = 0, live = 0;
  o.frustumCulled = false; o.visible = false; M.makeScale(0, 0, 0); for (let i = 0; i < N; i++) { o.setMatrixAt(i, M); o.setColorAt(i, C.setHex(0x888888)); } o.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(o);
  const land = b => LANDS[((b | 0) % 6 + 6) % 6];
  return {
    tone: b => land(b).dust, earth: b => land(b).col,
    /* n flakes at a spot, thrown the way (dx, dz) */
    kick(x, z, dx, dz, n, b) { const L = land(b); if (calm) n = Math.ceil(n * 0.5); for (let i = 0; i < n; i++) { const k = at++ % N, p = P[k], a = Math.random() * 6.283, r = Math.random() * 0.32; p.t = p.life = 0.55 + Math.random() * 0.6 + L.float * 0.3; p.x = x + Math.sin(a) * r; p.z = z + Math.cos(a) * r; p.y = 0.03; p.vx = dx * (0.4 + Math.random()) + Math.sin(a) * 1.1; p.vz = dz * (0.4 + Math.random()) + Math.cos(a) * 1.1; p.vy = 1 + Math.random() * 2.1; p.s = L.size * (0.6 + Math.random() * 0.8); p.r = a; p.w = (Math.random() - 0.5) * 16; p.f = L.float; o.setColorAt(k, C.setHex(L.col[Math.random() * L.col.length | 0])); } o.instanceColor.needsUpdate = true; live = 1; },
    step(dt) { if (!live) return; live = 0; for (let i = 0; i < N; i++) { const p = P[i]; if (p.t <= 0) continue; p.t -= dt; live++; if (p.t <= 0) { M.makeScale(0, 0, 0); o.setMatrixAt(i, M); continue; }
        const d = Math.exp(-(1.2 + p.f * 2.6) * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * (p.vy > 0 ? 1 : d) - (12 - p.f * 6) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.015) { p.y = 0.015; p.vy = 0; p.vx *= 0.7; p.vz *= 0.7; p.w *= 0.8; } p.r += p.w * dt; const s = p.s * Math.min(1, p.t * 6);
        M.compose(V.set(p.x, p.y, p.z), Q.setFromEuler(E.set(p.y > 0.02 ? p.r : 0.1, p.r * 0.6, p.y > 0.02 ? p.r * 0.8 : 0)), S.set(s, s, s)); o.setMatrixAt(i, M); }
      o.visible = live > 0; o.instanceMatrix.needsUpdate = true; }
  };
}
