/* Wickdelve, mature look: blood when a monster is hit, bodies that break apart, and stains that stay on the floor.
   Everything is pooled and drawn in three calls. Nothing here runs unless the Mature look is switched on. */
export const BLOOD = { mud: 0x3c1006, puff: 0x480820, twin: 0, pilgrim: 0x6fa8a8, tick: 0x6a2408, mire: 0x3c1006, bellows: 0x5a1c08, default: 0x5e0707 };
export function makeGore(T, scene) {
  const G = { on: false, calm: false }, dummy = new T.Object3D(), col = new T.Color(), tmp = new T.Color(), rnd = (a, b) => a + Math.random() * (b - a);
  const pool = (geo, mat, n) => { const o = new T.InstancedMesh(geo, mat, n); o.frustumCulled = false; for (let i = 0; i < n; i++) { dummy.position.set(0, -60, 0); dummy.scale.setScalar(0.001); dummy.updateMatrix(); o.setMatrixAt(i, dummy.matrix); o.setColorAt(i, col.set(0x6e0a0a)); } o.visible = false; scene.add(o); return o; };
  /* drops in the air */
  const ND = 220, drops = pool(new T.SphereGeometry(0.07, 6, 5), new T.MeshBasicMaterial({ toneMapped: false }), ND), D = Array.from({ length: ND }, () => ({ t: 0 })); let dAt = 0;
  /* stains on the floor: they stay until the floor changes, and the oldest give way to new ones */
  const NS = 160, splatGeo = new T.PlaneGeometry(1.5, 1.5); splatGeo.rotateX(-Math.PI / 2);
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; { const g = cv.getContext('2d'); g.fillStyle = '#fff'; let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = r() * r() * 20; g.beginPath(); g.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 9 + r() * 15, 0, 6.3); g.fill(); }   /* a ragged pool */
    for (let i = 0; i < 9; i++) { const a = r() * 6.283, l = 30 + r() * 26; g.lineWidth = 3 + r() * 5; g.lineCap = 'round'; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(64 + Math.cos(a) * 18, 64 + Math.sin(a) * 18); g.lineTo(64 + Math.cos(a) * l, 64 + Math.sin(a) * l); g.stroke(); g.beginPath(); g.arc(64 + Math.cos(a) * (l + 3), 64 + Math.sin(a) * (l + 3), 2.5 + r() * 3.5, 0, 6.3); g.fill(); }   /* streaks that end in a drop */
    for (let i = 0; i < 16; i++) { const a = r() * 6.283, d = 36 + r() * 24; g.beginPath(); g.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 1 + r() * 2.6, 0, 6.3); g.fill(); } }
  const splatTex = new T.CanvasTexture(cv);
  const stains = pool(splatGeo, new T.MeshBasicMaterial({ alphaMap: splatTex, transparent: true, opacity: 0.86, depthWrite: false, toneMapped: false }), NS), SP = Array.from({ length: NS }, () => ({ on: false })); stains.renderOrder = 1; let sAt = 0, sDirty = false;
  /* pieces of the body */
  const NC = 56, chunkGeo = new T.DodecahedronGeometry(0.16, 0), chunks = pool(chunkGeo, new T.MeshStandardMaterial({ roughness: 0.75 }), NC), C = Array.from({ length: NC }, () => ({ t: 0 })); let cAt = 0;
  const show = () => { drops.visible = stains.visible = chunks.visible = true; };
  const stain = (x, z, size, hex, grow = 0) => { if (G.open) { if (!G.open(x, z)) return; while (size > 0.3 && !(G.open(x + size * 0.6, z) && G.open(x - size * 0.6, z) && G.open(x, z + size * 0.6) && G.open(x, z - size * 0.6))) size *= 0.7; }   /* blood stays on the floor: never on walls or over the dark outside */ const k = sAt++ % NS, s = SP[k]; s.on = true; s.x = x; s.z = z; s.size = size; s.grow = grow; s.now = grow ? size * 0.25 : size; s.sx = rnd(0.7, 1.3); s.rot = Math.random() * 6.3; s.y = 0.024 + (k % 16) * 0.0007;
    col.set(hex).multiplyScalar(rnd(0.75, 1.05)); stains.setColorAt(k, col); stains.instanceColor.needsUpdate = true; put(k); };
  const put = k => { const s = SP[k]; dummy.position.set(s.x, s.y, s.z); dummy.rotation.set(0, s.rot, 0); dummy.scale.set(s.now * s.sx, 1, s.now / s.sx); dummy.updateMatrix(); stains.setMatrixAt(k, dummy.matrix); sDirty = true; };
  const spray = (x, y, z, dx, dz, n, power, hex) => { for (let i = 0; i < n; i++) { const k = dAt++ % ND, d = D[k], a = Math.atan2(dx, dz) + rnd(-0.9, 0.9), v = rnd(1.5, 5.5) * power; d.t = rnd(0.5, 1.1); d.x = x; d.y = y + rnd(-0.2, 0.25); d.z = z; d.vx = Math.sin(a) * v; d.vz = Math.cos(a) * v; d.vy = rnd(1.5, 5.5) * power; d.s = rnd(0.5, 1.3); d.hex = hex; col.set(hex).multiplyScalar(rnd(0.9, 1.5)); drops.setColorAt(k, col); } drops.instanceColor.needsUpdate = true; };
  const hexOf = kind => (Object.prototype.hasOwnProperty.call(BLOOD, kind) ? BLOOD[kind] : BLOOD.default);
  /* a blow lands: blood flies on from the hit, away from the hero */
  G.hit = (m, hx, hz, dead) => { if (!G.on) return; const hex = hexOf(m.kind); if (!hex) return; show(); const dx = m.x - hx, dz = m.z - hz, d = Math.hypot(dx, dz) || 1, n = G.calm ? 1 : dead ? 5 : m.boss ? 4 : 2;
    spray(m.x, (m.r || 0.5) + 0.5, m.z, dx / d, dz / d, n, dead ? 0.8 : 0.6, hex); if (Math.random() < 0.15) stain(m.x + dx / d * rnd(0.3, 1), m.z + dz / d * rnd(0.3, 1), rnd(0.25, 0.5), hex); };
  /* the hero bleeds too */
  G.hero = (x, z, nx, nz, big) => { if (!G.on) return; show(); spray(x, 1.1, z, nx, nz, G.calm ? 1 : big ? 7 : 3, big ? 0.9 : 0.7, 0x8a0c0c); stain(x + nx * 0.5, z + nz * 0.5, big ? 0.6 : 0.4, 0x8a0c0c); };
  /* the hero falls in a spreading pool */
  G.fall = (x, z) => { if (!G.on) return; show(); stain(x, z, 2.2, 0x7a0a0a, 1); for (let i = 0; i < 4; i++) { const a = i * 1.57 + rnd(0, 1.5); spray(x, 1, z, Math.sin(a), Math.cos(a), G.calm ? 1 : 3, 0.9, 0x8a0c0c); } };
  /* a body comes to rest: one pool spreads slowly under it */
  G.pool = (x, z, kind, size) => { if (!G.on) return; const hex = hexOf(kind); if (!hex) return; show(); stain(x, z, (G.calm ? 0.5 : 0.7) + size * 0.3, hex, 1); };
  /* a dying guardian gushes */
  G.gash = (m, hx, hz) => { if (!G.on) return; const hex = hexOf(m.kind); if (!hex) return; show(); const d = Math.hypot(m.x - hx, m.z - hz) || 1, nx = (m.x - hx) / d, nz = (m.z - hz) / d; spray(m.x, 1.1, m.z, nx, nz, G.calm ? 1 : 4, 0.7, hex); stain(m.x + nx * 0.7, m.z + nz * 0.7, 0.45, hex); };   /* a finisher opens one deep wound, thrown away from the hero */
  G.gush = (x, z, kind) => { if (!G.on || G.calm || Math.random() < 0.6) return; const hex = hexOf(kind); if (!hex) return; show(); const a = Math.random() * 6.283; spray(x, 1.2, z, Math.sin(a), Math.cos(a), 5, 1.2, hex); };
  /* a body that is flying or lying still bleeds */
  G.trail = (m, dt) => { if (!G.on || G.calm) return; const hex = hexOf(m.kind); if (!hex || Math.random() > dt * 18) return; show(); stain(m.x + rnd(-0.2, 0.2), m.z + rnd(-0.2, 0.2), rnd(0.18, 0.36), hex); };
  /* the body bursts: pieces fly, blood sprays all round, and a pool spreads where it fell */
  G.burst = (x, z, kind, size, boss, bodyHex) => { if (!G.on) return; const hex = hexOf(kind); show(); const n = G.calm ? 3 : boss ? 8 : Math.round(4 + size * 2);
    for (let i = 0; i < n; i++) { const k = cAt++ % NC, c = C[k], a = Math.random() * 6.283, v = rnd(1.5, 5) * (boss ? 1.5 : 1); c.t = rnd(5, 8); c.x = x; c.y = 0.5 + rnd(0, 0.5) * size; c.z = z; c.vx = Math.sin(a) * v; c.vz = Math.cos(a) * v; c.vy = rnd(3, 7); c.s = rnd(0.5, 1.2) * (boss ? 1.25 : 0.8 + size * 0.25); c.rx = rnd(-8, 8); c.rz = rnd(-8, 8); c.ax = c.az = 0; c.hex = hex; c.rest = false;
      col.set(bodyHex || 0x806050).multiplyScalar(rnd(0.2, 0.4)); if (hex) col.lerp(tmp.set(hex), rnd(0.5, 0.85)); chunks.setColorAt(k, col); } chunks.instanceColor.needsUpdate = true;
    if (!hex) return; for (let i = 0; i < 4; i++) { const a = i * 1.57 + rnd(0, 1.5); spray(x, 0.7 * size, z, Math.sin(a), Math.cos(a), G.calm ? 1 : boss ? 4 : 3, boss ? 1.1 : 0.9, hex); }
    stain(x, z, boss ? 2.6 : 0.9 + size * 0.5, hex, 1); for (let i = 0; i < (boss ? 3 : 2); i++) { const a = Math.random() * 6.283, r = rnd(0.5, boss ? 3.2 : 1.6); stain(x + Math.sin(a) * r, z + Math.cos(a) * r, rnd(0.2, 0.5), hex); } };
  G.tick = dt => { if (!drops.visible) return; let any = false;
    for (let i = 0; i < ND; i++) { const d = D[i]; if (d.t <= 0) continue; any = true; d.t -= dt; d.vy -= 16 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; let gone = d.t <= 0; if (G.open && d.y < 1.2 && !G.open(d.x, d.z)) { gone = true; d.t = 0; } else if (d.y < 0.04) { gone = true; d.t = 0; if (Math.random() < 0.3) stain(d.x, d.z, rnd(0.12, 0.3) * d.s, d.hex); }
      dummy.position.set(d.x, gone ? -60 : d.y, d.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(gone ? 0.001 : d.s); dummy.updateMatrix(); drops.setMatrixAt(i, dummy.matrix); }
    if (any) drops.instanceMatrix.needsUpdate = true; any = false;
    for (let i = 0; i < NC; i++) { const c = C[i]; if (c.t <= 0) continue; any = true; c.t -= dt;
      if (!c.rest) { c.vy -= 18 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.ax += c.rx * dt; c.az += c.rz * dt; if (c.y < 0.1) { c.y = 0.1; if (G.open && !G.open(c.x, c.z)) { c.t = 0; } if (c.hex && Math.random() < 0.3) stain(c.x, c.z, rnd(0.2, 0.42), c.hex); if (Math.abs(c.vy) < 1.6) c.rest = true; c.vy = Math.abs(c.vy) * 0.35; c.vx *= 0.5; c.vz *= 0.5; c.rx *= 0.4; c.rz *= 0.4; } }
      const gone = c.t <= 0; dummy.position.set(c.x, gone ? -60 : c.y, c.z); dummy.rotation.set(c.ax, 0, c.az); dummy.scale.setScalar(gone ? 0.001 : c.s * Math.min(1, c.t / 0.8)); dummy.updateMatrix(); chunks.setMatrixAt(i, dummy.matrix); }
    if (any) chunks.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NS; i++) { const s = SP[i]; if (s.on && s.grow && s.now < s.size) { s.now = Math.min(s.size, s.now + dt * s.size * 0.9); put(i); } }
    if (sDirty) { stains.instanceMatrix.needsUpdate = true; sDirty = false; } };
  /* a new floor is clean */
  G.clear = () => { for (const d of D) d.t = 0; for (const c of C) c.t = 0; for (const s of SP) s.on = false; for (const [o, n] of [[drops, ND], [stains, NS], [chunks, NC]]) { for (let i = 0; i < n; i++) { dummy.position.set(0, -60, 0); dummy.scale.setScalar(0.001); dummy.updateMatrix(); o.setMatrixAt(i, dummy.matrix); } o.instanceMatrix.needsUpdate = true; } drops.visible = stains.visible = chunks.visible = false; };
  G.count = () => [D.filter(d => d.t > 0).length, SP.filter(s => s.on).length, C.filter(c => c.t > 0).length];
  return G;
}
/* the mature look: every monster's skin is darker, blotched and wet, and it gets bloodier the more it is hurt */
export function grim(mat, tone = 0.72, own = false) {   /* own: the skin keeps its painted colours and only takes blood */
  mat.userData.wound = { value: 0.1 }; const uTone = { value: tone }; mat.customProgramCacheKey = () => 'grim' + own;
  mat.onBeforeCompile = sh => { sh.uniforms.uWound = mat.userData.wound; sh.uniforms.uTone = uTone;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGp = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vGp; uniform float uTone; uniform float uWound;
float gH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float gN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(gH(i), gH(i + vec3(1, 0, 0)), f.x), mix(gH(i + vec3(0, 1, 0)), gH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(gH(i + vec3(0, 0, 1)), gH(i + vec3(1, 0, 1)), f.x), mix(gH(i + vec3(0, 1, 1)), gH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, 0.62) * uTone;
  float n = gN(vGp * 7.0) * 0.6 + gN(vGp * 19.0) * 0.4, v = abs(gN(vGp * 4.0 + 9.0) - 0.5);
  ${own ? `c = mix(vec3(l), diffuseColor.rgb, ${own === 'skin' ? '0.62' : '0.9'}) * (0.85 + 0.3 * n) * ${own === 'skin' ? 'vec3(1.0, 1.02, 1.12)' : 'vec3(1.0)'};` : 'c = pow(c, vec3(1.3)); c *= 0.55 + 0.6 * n; c = mix(c, c * vec3(0.4, 0.22, 0.3), smoothstep(0.09, 0.0, v) * 0.5);'}   /* dark veins */
  float b = gN(vGp * 5.0 + 3.0) * 0.65 + gN(vGp * 15.0) * 0.35 + ${own ? '0.1' : '(0.3 - vGp.y * 0.12)'}, k = smoothstep(0.94 - uWound * 0.6, 1.1 - uWound * 0.6, b);
  c = mix(c, vec3(${own ? '0.09, 0.003, 0.004' : '0.2, 0.004, 0.006'}) * (0.5 + 0.7 * n), k); diffuseColor.rgb = c; gWet = k; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor * 0.8, 0.22, gWet);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
${own ? 'totalEmissiveRadiance *= diffuseColor.rgb * 1.7;' : ''}
{ float rim = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition))); totalEmissiveRadiance += vec3(0.16, 0.24, 0.34) * pow(rim, 3.0) * (0.25 + diffuseColor.rgb) * smoothstep(-0.5, 0.6, normal.y); }`)   /* a thin edge of moonlight, so a dark body still stands out from the dark wood */
      .replace('void main() {', 'float gWet = 0.0;\nvoid main() {'); };
  return mat;
}
/* teeth, a dark maw and bone horns, fitted onto a monster's own shape: rays find the skin, so the fangs sit on it.
   o = { key, geo (the body part they sit on), maw: { x, y, w, h, n, bend, fang }, horns: [[x, y, z, long, thick, tiltX, tiltZ]] } */
const kits = {}; let boneM = null;
export function horror(T, o) {
  if (kits[o.key]) return new T.Mesh(kits[o.key], boneM);
  boneM = boneM || new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: T.DoubleSide });
  const P = [], N = [], C = [], col = new T.Color(), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), one = new T.Vector3(1, 1, 1);
  const add = (g, x, y, z, rx, ry, rz, paint) => { g = g.toNonIndexed(); m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), one); g.applyMatrix4(m4); const p = g.attributes.position, n = g.attributes.normal, src = g.userData.t;
    for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); paint(col, src ? src[i] : 0); C.push(col.r, col.g, col.b); } };
  const cone = (r, l, seg = 6) => { const g = new T.ConeGeometry(r, l, seg, 3); g.translate(0, l / 2, 0); const n = g.toNonIndexed(), p = n.attributes.position, t = []; for (let i = 0; i < p.count; i++) t.push(p.getY(i) / l); const out = g; out.userData.t = null; n.userData.t = t; n.toNonIndexed = () => n; return n; };
  const bone = (c, t) => c.setRGB(0.78 - 0.2 * t, 0.72 - 0.26 * t, 0.56 - 0.3 * t), fang = (c, t) => t < 0.3 ? c.setRGB(0.42, 0.06, 0.05) : c.setRGB(0.86, 0.82, 0.66), dark = c => c.setRGB(0.05, 0.004, 0.006);
  const ray = new T.Raycaster(), probe = new T.Mesh(o.geo, new T.MeshBasicMaterial({ side: T.DoubleSide })), dir = new T.Vector3(0, 0, -1), skin = (x, y) => { ray.set(v.set(x, y, 6), dir); const h = ray.intersectObject(probe, false)[0]; return h ? h.point.z : null; };
  if (o.maw) { const M = o.maw, n = M.n || 7, x0 = M.x || 0, bend = M.bend || 0, fl = M.fang || M.h * 0.75, top = [], bot = [];
    for (let i = 0; i <= 12; i++) { const u = i / 12 * 2 - 1, open = Math.sqrt(Math.max(0, 1 - u * u * 0.92)), x = x0 + u * M.w, mid = M.y - bend * u * u, yt = mid + M.h * 0.5 * open, yb = mid - M.h * 0.5 * open, zt = skin(x, yt), zb = skin(x, yb); if (zt === null || zb === null) continue; top.push([x, yt, zt + 0.006]); bot.push([x, yb, zb + 0.006]); }
    for (let i = 0; i + 1 < top.length; i++) { const a = top[i], b = top[i + 1], c = bot[i], d = bot[i + 1]; for (const t of [[a, c, b], [b, c, d]]) { const nx = new T.Vector3().subVectors(t[1], new T.Vector3(...t[0])); for (const p of t) { P.push(p[0], p[1], p[2]); N.push(0, 0, 1); C.push(0.05, 0.004, 0.006); } } }   /* the dark of the mouth */
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1, open = Math.sqrt(Math.max(0, 1 - u * u * 0.92)), x = x0 + u * M.w * 0.92, mid = M.y - bend * u * u, k = (0.65 + 0.5 * ((i * 7) % 3) / 2) * (0.5 + 0.5 * open);
      for (const s of [1, -1]) { if (s < 0 && i % 2 === 0 && !M.full) continue; const y = mid + s * M.h * 0.5 * open, z = skin(x, y); if (z === null) continue; add(cone(fl * 0.3, fl * k), x, y, z + 0.012, s > 0 ? Math.PI - 0.25 : 0.25, 0, u * 0.25 * s, fang); } } }
  const down = new T.Vector3(0, -1, 0), top = (x, z) => { ray.set(v.set(x, 9, z), down); const h = ray.intersectObject(probe, false)[0]; return h ? h.point.y : null; };
  for (let [x, y, z, long, thick, tx, tz] of o.horns || []) { for (let i = 0; i < 8; i++) { const t = top(x, z); if (t !== null && t > y - 0.6) { y = t - thick * 0.6; break; } x *= 0.85; }   /* a horn grows out of the skin: its root is moved onto the body */ add(cone(thick, long * 0.55, 7), x, y, z, tx, 0, tz, bone); const a = new T.Vector3(0, long * 0.5, 0).applyEuler(e.set(tx, 0, tz, 'YXZ')); add(cone(thick * 0.72, long * 0.6, 7), x + a.x, y + a.y, z + a.z, tx * 1.9 + (o.hook || 0), 0, tz * 0.4, (c, t) => bone(c, 0.3 + t * 0.7)); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); kits[o.key] = g;
  return new T.Mesh(g, boneM);
}
