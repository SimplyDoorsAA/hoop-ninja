/* Wickdelve: flashy effects. Everything is pooled, so a fight never makes new objects and each kind costs one or a few draws. */
export function makeFx(T, scene, tex) {
  const fx = { calm: false, slow: 0 }, dummy = new T.Object3D(), col = new T.Color(), rnd = (a, b) => a + Math.random() * (b - a);
  /* ---- shards: the pieces a beaten monster bursts into ---- */
  const N = 140, sh = new T.InstancedMesh(new T.TetrahedronGeometry(0.1), new T.MeshBasicMaterial({ toneMapped: false }), N), S = Array.from({ length: N }, () => ({ t: 0 })); let sAt = 0;
  sh.frustumCulled = false; for (let i = 0; i < N; i++) { dummy.position.set(0, -50, 0); dummy.scale.setScalar(0.001); dummy.updateMatrix(); sh.setMatrixAt(i, dummy.matrix); sh.setColorAt(i, col.set(0xffffff)); } scene.add(sh);
  fx.burst = (x, y, z, hex, n, power = 1, size = 1) => {
    for (let i = 0; i < n; i++) { const k = sAt++ % N, s = S[k], a = Math.random() * Math.PI * 2, v = rnd(1.5, 5.5) * power; s.t = s.life = rnd(0.55, 1.05); s.x = x + Math.sin(a) * 0.15; s.y = y + rnd(-0.2, 0.3); s.z = z + Math.cos(a) * 0.15; s.vx = Math.sin(a) * v; s.vz = Math.cos(a) * v; s.vy = rnd(2.5, 6.5) * power; s.rx = rnd(-9, 9); s.rz = rnd(-9, 9); s.ax = s.az = 0; s.s = rnd(0.6, 1.5) * size;
      col.set(hex); const l = rnd(0.6, 1.2); col.r = Math.min(1.6, col.r * l + 0.06); col.g = Math.min(1.6, col.g * l + 0.06); col.b = Math.min(1.6, col.b * l + 0.06); sh.setColorAt(k, col); }
    sh.instanceColor.needsUpdate = true;
  };
  /* ---- shock rings on the floor ---- */
  const ringGeo = new T.RingGeometry(0.93, 1, 56), rings = Array.from({ length: 12 }, () => { const o = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide })); o.rotation.x = -Math.PI / 2; o.visible = false; o.renderOrder = 4; scene.add(o); return { o, t: 0 }; }); let rAt = 0;
  fx.ring = (x, z, rad, hex, life = 0.4, y = 0.06) => { const r = rings[rAt++ % rings.length]; r.t = r.life = life; r.k = fx.calm ? 0.35 : 0.6; r.rad = rad; r.o.position.set(x, y, z); r.o.material.color.set(hex); r.o.visible = true; };
  /* ---- flashes: a glow that pops and is gone ---- */
  const flashes = Array.from({ length: 12 }, () => { const o = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false })); o.visible = false; o.renderOrder = 6; scene.add(o); return { o, t: 0 }; }); let fAt = 0;
  fx.flash = (x, y, z, hex, size = 1, life = 0.18) => { const f = flashes[fAt++ % flashes.length]; f.t = f.life = life; f.size = size * (fx.calm ? 0.5 : 1); f.k = fx.calm ? 0.5 : 1; f.o.position.set(x, y, z); f.o.material.color.set(hex); f.o.visible = true; };
  /* ---- marks left on the floor ---- */
  const markGeo = new T.PlaneGeometry(1, 1), marks = Array.from({ length: 14 }, () => { const o = new T.Mesh(markGeo, new T.MeshBasicMaterial({ map: tex, color: 0x05070a, transparent: true, opacity: 0, depthWrite: false })); o.rotation.x = -Math.PI / 2; o.visible = false; o.renderOrder = 1; scene.add(o); return { o, t: 0 }; }); let mAt = 0;
  fx.scorch = (x, z, rad) => { const m = marks[mAt++ % marks.length]; m.t = m.life = 7; m.o.position.set(x, 0.022, z); m.o.scale.setScalar(rad * 2.6); m.o.rotation.z = Math.random() * 6; m.o.visible = true; };
  /* ---- wisps: the glow that leaves a beaten monster and flies to the hero ---- */
  const wisps = Array.from({ length: 20 }, () => { const o = new T.Sprite(new T.SpriteMaterial({ map: tex, color: 0xffe08a, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); o.visible = false; o.renderOrder = 6; scene.add(o); return { o, t: 0, on: false }; }); let wAt = 0;
  fx.wisp = (x, y, z, n, hex = 0xffe08a) => { for (let i = 0; i < n; i++) { const w = wisps[wAt++ % wisps.length], a = Math.random() * Math.PI * 2; w.on = true; w.t = 0; w.x = x; w.y = y; w.z = z; w.vx = Math.sin(a) * rnd(2, 4.5); w.vz = Math.cos(a) * rnd(2, 4.5); w.vy = rnd(2.5, 5); w.wait = rnd(0.22, 0.42); w.o.material.color.set(hex); w.o.visible = true; } };
  /* ---- a pillar of light, for guardians and Arts ---- */
  const beamGeo = new T.CylinderGeometry(1, 1, 1, 20, 1, true); beamGeo.translate(0, 0.5, 0);
  const softBeam = m => { m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBn; varying vec3 vBp; varying float vBh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBn = mat3(modelMatrix) * vec3(normal.x, 0.0, normal.z); vBp = (modelMatrix * vec4(position, 1.0)).xyz; vBh = position.y;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBn; varying vec3 vBp; varying float vBh;').replace('#include <opaque_fragment>', 'vec2 bv = normalize(cameraPosition.xz - vBp.xz); float bf = abs(dot(normalize(vBn.xz), bv)); diffuseColor.a *= bf * bf * bf * pow(1.0 - vBh, 1.6);\n#include <opaque_fragment>'); }; };   /* a shaft of light: soft at its sides, gone at the top */
  const beams = Array.from({ length: 3 }, () => { const o = new T.Mesh(beamGeo, new T.MeshBasicMaterial({ transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide })); softBeam(o.material); o.visible = false; o.renderOrder = 5; scene.add(o); return { o, t: 0 }; }); let bAt = 0;
  fx.beam = (x, z, rad, hex, life = 0.6) => { if (fx.calm) return; const b = beams[bAt++ % beams.length]; b.t = b.life = life; b.rad = rad; b.o.position.set(x, 0, z); b.o.material.color.set(hex); b.o.visible = true; };
  /* ---- one spare light that kicks on a big moment and fades ---- */
  let kickV = 0; fx.glow = 0;   /* big moments brighten the hero's own lamp for a blink: a second light would cost speed on every frame */
  fx.kick = (x, y, z, hex, power = 1) => { if (power * (fx.calm ? 0.4 : 1) < kickV) return; kickV = power * (fx.calm ? 0.4 : 1); };
  /* a monster is beaten: pieces, a ring, a flash, a mark on the floor and the wisps */
  fx.death = (x, z, hex, size = 1, boss = false) => {
    const y = 0.5 * size + 0.2;
    fx.burst(x, y, z, col.set(hex).multiplyScalar(0.4).getHex(), boss ? 40 : Math.round(10 + 4 * size), boss ? 1.5 : 1.15, boss ? 1.7 : 1.1 + 0.3 * size); fx.burst(x, y, z, 0xd8ceb0, boss ? 12 : 4, boss ? 1.8 : 1.2, 0.5);   /* dark scraps and a few splinters of bone */
    fx.ring(x, z, boss ? 6 : 2 + size * 0.7, boss ? 0xffe6b0 : hex, boss ? 0.7 : 0.38);   /* a small monster's ring is its own colour, so it is not mistaken for a yellow warning */ if (boss) fx.ring(x, z, 3.5, hex, 0.5);
    fx.flash(x, y, z, 0xffc890, boss ? 3.5 : 2.2 + size, boss ? 0.3 : 0.2); fx.scorch(x, z, boss ? 2.2 : 0.5 + size * 0.35); fx.wisp(x, y, z, boss ? 12 : 3); fx.kick(x, 1.4, z, 0xffd9a0, boss ? 60 : 22);
    if (boss && !fx.calm) fx.slow = Math.max(fx.slow, 0.9);
  };
  /* dt is real time; hx, hy, hz is where the wisps fly to */
  fx.tick = (dt, hx, hy, hz) => {
    let any = false;
    for (let i = 0; i < N; i++) { const s = S[i]; if (s.t <= 0) continue; any = true; s.t -= dt; s.vy -= 17 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (s.y < 0.06) { s.y = 0.06; s.vy = Math.abs(s.vy) * 0.34; s.vx *= 0.55; s.vz *= 0.55; s.rx *= 0.5; s.rz *= 0.5; } s.ax += s.rx * dt; s.az += s.rz * dt;
      const k = s.t <= 0 ? 0.001 : s.s * Math.min(1, s.t / (s.life * 0.4)); dummy.position.set(s.x, s.t <= 0 ? -50 : s.y, s.z); dummy.rotation.set(s.ax, 0, s.az); dummy.scale.setScalar(k); dummy.updateMatrix(); sh.setMatrixAt(i, dummy.matrix); }
    if (any) sh.instanceMatrix.needsUpdate = true;
    for (const r of rings) if (r.t > 0) { r.t -= dt; const q = 1 - Math.max(0, r.t) / r.life, e = 1 - (1 - q) * (1 - q); r.o.scale.setScalar(Math.max(0.05, r.rad * e)); r.o.material.opacity = r.k * (1 - q) * (1 - q); if (r.t <= 0) r.o.visible = false; }
    for (const f of flashes) if (f.t > 0) { f.t -= dt; const q = 1 - Math.max(0, f.t) / f.life; f.o.scale.setScalar(f.size * (0.5 + 0.9 * Math.sqrt(q))); f.o.material.opacity = f.k * (1 - q * q); if (f.t <= 0) f.o.visible = false; }
    for (const m of marks) if (m.t > 0) { m.t -= dt; m.o.material.opacity = 0.55 * Math.min(1, m.t / 2.5) * Math.min(1, (m.life - m.t) / 0.15); if (m.t <= 0) m.o.visible = false; }
    for (const w of wisps) if (w.on) { w.t += dt;
      if (w.t < w.wait) { w.vy -= 9 * dt; const k = Math.exp(-3 * dt); w.vx *= k; w.vz *= k; }
      else { const dx = hx - w.x, dy = hy - w.y, dz = hz - w.z, d = Math.hypot(dx, dy, dz) || 1, sp = 9 + (w.t - w.wait) * 40, k = Math.min(1, 9 * dt); w.vx += (dx / d * sp - w.vx) * k; w.vy += (dy / d * sp - w.vy) * k; w.vz += (dz / d * sp - w.vz) * k; if (d < 0.45 || w.t > 2.5) { w.on = false; w.o.visible = false; fx.flash(hx, hy, hz, 0xffe9a8, 0.9, 0.14); continue; } }
      w.x += w.vx * dt; w.y = Math.max(0.15, w.y + w.vy * dt); w.z += w.vz * dt; w.o.position.set(w.x, w.y, w.z); w.o.scale.setScalar(0.34 + 0.08 * Math.sin(w.t * 30)); }
    for (const b of beams) if (b.t > 0) { b.t -= dt; const q = 1 - Math.max(0, b.t) / b.life; b.o.scale.set(b.rad * (1 - 0.6 * q), 9, b.rad * (1 - 0.6 * q)); b.o.material.opacity = 0.55 * (1 - q); if (b.t <= 0) b.o.visible = false; }
    kickV *= Math.exp(-9 * dt); if (kickV < 0.05) kickV = 0; fx.glow = kickV;
  };
  fx.clear = () => { for (const s of S) if (s.t > 0) s.t = 0.0001; for (const p of [rings, flashes, marks, beams]) for (const o of p) if (o.t > 0) o.t = 0.0001; for (const w of wisps) { w.on = false; w.o.visible = false; } fx.slow = 0; };
  return fx;
}
