/* The dressing of the hall: worn floor, brick walls, alcoves with glowing windows, banners, wall torches,
   rubble, candles, dust in the air and shafts of light. Nothing here can be bumped into or changes the rules;
   it is all for the eye. Everything is drawn once at the start and only a few things move. */

export function dress(T, scene, ROOM, pillars) {
  let seed = 4242;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const W = ROOM.w, D = ROOM.d, PI = Math.PI;
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const tex = (c, rx = 1, ry = 1) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
  const add = (geo, m, x, y, z, cast = false) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; scene.add(o); return o; };

  /* ---- the worn floor: one see-through sheet over the tiles with cracks, stains, moss and a ring of old runes ---- */
  {
    const S = 1024, [c, g] = canvas(S, S), sx = S / (W * 2 + 1), sz = S / (D * 2);
    const px = x => (x + W + 0.5) * sx, pz = z => (z + D) * sz;
    // dark along the walls and round the pillars, where light and feet seldom reach
    for (const [x0, y0, x1, y1] of [[0, 0, 0, 90], [0, S, 0, S - 60], [0, 0, 70, 0], [S, 0, S - 70, 0]]) {
      const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(4,7,10,0.75)'); gr.addColorStop(1, 'rgba(4,7,10,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
    }
    for (const p of pillars) { const gr = g.createRadialGradient(px(p.x), pz(p.z), 20, px(p.x), pz(p.z), 95); gr.addColorStop(0, 'rgba(4,7,10,0.7)'); gr.addColorStop(1, 'rgba(4,7,10,0)'); g.fillStyle = gr; g.fillRect(px(p.x) - 100, pz(p.z) - 100, 200, 200); }
    // stains
    for (let i = 0; i < 46; i++) { const x = rnd() * S, y = rnd() * S, r = 18 + rnd() * 60, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(10,14,16,${0.1 + rnd() * 0.16})`); gr.addColorStop(1, 'rgba(10,14,16,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * (0.5 + rnd() * 0.5), rnd() * PI, 0, PI * 2); g.fill(); }
    // moss, thickest near the walls
    for (let i = 0; i < 260; i++) { const edge = rnd() < 0.7, x = edge ? (rnd() < 0.5 ? rnd() * 120 : S - rnd() * 120) : rnd() * S, y = edge && rnd() < 0.5 ? (rnd() < 0.5 ? rnd() * 130 : S - rnd() * 90) : rnd() * S, r = 3 + rnd() * 13; g.fillStyle = `rgba(${20 + rnd() * 14 | 0},${44 + rnd() * 20 | 0},${26 + rnd() * 12 | 0},${0.2 + rnd() * 0.3})`; g.beginPath(); g.ellipse(x, y, r, r * (0.5 + rnd() * 0.5), rnd() * PI, 0, PI * 2); g.fill(); }
    // cracks that wander and branch
    g.lineCap = 'round';
    const crack = (x, y, a, len, w) => { g.beginPath(); g.moveTo(x, y); for (let i = 0; i < len; i++) { a += (rnd() - 0.5) * 0.9; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); if (w > 1 && rnd() < 0.12) { g.stroke(); crack(x, y, a + (rnd() < 0.5 ? 1 : -1) * (0.5 + rnd() * 0.6), len * 0.4 | 0, w * 0.6); g.beginPath(); g.moveTo(x, y); } } g.strokeStyle = `rgba(3,5,7,${0.3 + w * 0.12})`; g.lineWidth = w; g.stroke(); };
    for (let i = 0; i < 16; i++) crack(rnd() * S, rnd() * S, rnd() * PI * 2, 8 + rnd() * 16 | 0, 0.8 + rnd() * 1.1);
    // the old rune ring in the middle of the hall
    const cx = px(0), cy = pz(0);
    g.save(); g.translate(cx, cy); g.scale(1, sz / sx);
    for (const [r, w, a] of [[150, 5, 0.2], [128, 2, 0.16], [70, 3, 0.18]]) { g.strokeStyle = `rgba(110,150,160,${a})`; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, PI * 2); g.stroke(); }
    g.strokeStyle = 'rgba(110,150,160,0.18)'; g.lineWidth = 2.5;
    for (let i = 0; i < 16; i++) { g.save(); g.rotate(i / 16 * PI * 2); g.translate(139, 0); g.beginPath(); const k = i % 4; if (k === 0) { g.moveTo(-6, -7); g.lineTo(6, 0); g.lineTo(-6, 7); } else if (k === 1) { g.moveTo(-6, -7); g.lineTo(-6, 7); g.moveTo(-6, 0); g.lineTo(6, -6); } else if (k === 2) { g.arc(0, 0, 6, 0, PI * 1.5); } else { g.moveTo(-6, 6); g.lineTo(0, -7); g.lineTo(6, 6); } g.stroke(); g.restore(); }
    for (let i = 0; i < 8; i++) { g.save(); g.rotate(i / 8 * PI * 2 + 0.39); g.beginPath(); g.moveTo(74, 0); g.lineTo(124, 0); g.stroke(); g.restore(); }
    g.restore();
    const t = tex(c); t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
    const sheet = add(new T.PlaneGeometry(W * 2 + 1, D * 2), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), -0.5, 0.004, 0);   /* unlit on purpose: a lit see-through sheet this big is slow, and its marks are nearly all dark anyway */
    sheet.rotation.x = -PI / 2; sheet.renderOrder = -1; sheet.receiveShadow = false;
  }

  /* ---- brick faces on the walls ---- */
  const brickTex = (() => {
    const [c, g] = canvas(256, 256); g.fillStyle = '#39464d'; g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 8; r++) for (let i = -1; i < 4; i++) {
      const x = i * 64 + (r & 1) * 32, y = r * 32, l = 26 + rnd() * 16 | 0; g.fillStyle = `hsl(${196 + rnd() * 10},${10 + rnd() * 8}%,${l}%)`; g.fillRect(x + 2, y + 2, 60, 28);
      g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(x + 2, y + 2, 60, 3); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x + 2, y + 26, 60, 4);
      if (rnd() < 0.25) { g.fillStyle = 'rgba(60,110,70,0.3)'; g.fillRect(x + 2 + rnd() * 30, y + 20, 20 + rnd() * 20, 10); }
    }
    return c;
  })();
  const face = (w, h, x, y, z, ry) => { const o = add(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex(brickTex, w / 2.4, h / 2.4), roughness: 0.92 }), x, y, z); o.rotation.y = ry; return o; };
  face(W * 2 + 0.8, 3, 0, 1.3, -D + 0.012, 0); face(D * 2, 1.7, -W + 0.012, 0.65, 0, PI / 2); face(D * 2, 1.7, W - 0.012, 0.65, 0, -PI / 2);

  /* ---- outside the near wall: a worn ledge fading into the dark, so the bottom of the screen is never an empty black band ---- */
  {
    const [c, g] = canvas(256, 128); g.drawImage(brickTex, 0, 0, 256, 128); const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(5,8,13,0.35)'); gr.addColorStop(1, 'rgba(5,8,13,1)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
    const t = tex(c, 12, 1); t.wrapT = T.ClampToEdgeWrapping;
    const o = add(new T.PlaneGeometry(W * 2 + 14, 5), new T.MeshBasicMaterial({ map: t }), 0, 0.3, D + 0.8 + 2.5); o.rotation.x = -PI / 2;
    for (const sx of [-1, 1]) { const q = add(new T.PlaneGeometry(6, D * 2 + 6), new T.MeshBasicMaterial({ map: t }), sx * (W + 0.8 + 3), 1.45, 0); q.rotation.x = -PI / 2; }
  }

  /* ---- alcoves with glowing windows, between the buttresses of the far wall ---- */
  const glowM = new T.MeshBasicMaterial({ color: 0x86b4d6, toneMapped: false }), darkM = new T.MeshBasicMaterial({ color: 0x05080b });
  const arch = (w, h) => { const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, PI, 0, true); s.lineTo(w / 2, 0); s.closePath(); return new T.ShapeGeometry(s, 10); };
  const alcove = arch(1.5, 2.1), slit = arch(0.34, 1.1), frameM = new T.MeshStandardMaterial({ color: 0x66787f, roughness: 0.8 });
  for (const x of [-6.75, -2.25, 2.25, 6.75]) {
    add(arch(1.8, 2.3), frameM, x, 0.28, -D + 0.02); add(alcove, darkM, x, 0.3, -D + 0.03); add(slit, glowM, x, 0.95, -D + 0.04);
  }

  /* ---- banners on the buttresses, in the colour of the depth ---- */
  const bannerM = new T.MeshStandardMaterial({ color: 0x2f6f80, roughness: 0.9, side: T.DoubleSide });
  const banners = [];
  {
    const [c, g] = canvas(64, 160); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 0); g.lineTo(64, 136); g.lineTo(32, 160); g.lineTo(0, 136); g.closePath(); g.fill();
    g.strokeStyle = '#d8b25a'; g.lineWidth = 4; g.beginPath(); g.moveTo(4, 2); g.lineTo(4, 134); g.lineTo(32, 154); g.lineTo(60, 134); g.lineTo(60, 2); g.stroke();
    g.fillStyle = '#e9c46a'; g.beginPath(); g.moveTo(32, 46); g.bezierCurveTo(50, 66, 46, 92, 32, 98); g.bezierCurveTo(18, 92, 14, 66, 32, 46); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 86, 6, 0, PI * 2); g.fill();
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; bannerM.map = t; bannerM.alphaTest = 0.5; bannerM.transparent = false;
    const geo = new T.PlaneGeometry(0.5, 1.25, 4, 6); geo.translate(0, -0.625, 0);
    for (const x of [-9, -4.5, 0, 4.5, 9]) { const o = add(geo, bannerM, x, 2.72, -D + 0.3, true); banners.push(o); add(new T.CylinderGeometry(0.025, 0.025, 0.62, 6), frameM, x, 2.73, -D + 0.3).rotation.z = PI / 2; }
  }

  /* ---- wall torches: an iron cup, a flame and a soft glow (no real lamp, so they cost almost nothing) ---- */
  const flames = [];
  {
    const [c, g] = canvas(64, 64), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,190,110,0.9)'); gr.addColorStop(0.4, 'rgba(255,140,60,0.28)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const glowT = new T.CanvasTexture(c), iron = new T.MeshStandardMaterial({ color: 0x23292d, roughness: 0.5, metalness: 0.6 }), fl = new T.MeshBasicMaterial({ color: 0xffb65a, toneMapped: false });
    const cup = new T.CylinderGeometry(0.11, 0.05, 0.16, 8), fgeo = new T.ConeGeometry(0.08, 0.26, 7);
    const spots = [[-6.75, 2.62, -D + 0.12], [2.25, 2.62, -D + 0.12], [-2.25, 2.62, -D + 0.12], [6.75, 2.62, -D + 0.12], [-W + 0.14, 1.3, -4], [-W + 0.14, 1.3, 3], [W - 0.14, 1.3, -4], [W - 0.14, 1.3, 3]];
    for (const [x, y, z] of spots) {
      add(cup, iron, x, y, z); const f = add(fgeo, fl, x, y + 0.2, z); f.receiveShadow = false;
      const s = new T.Sprite(new T.SpriteMaterial({ map: glowT, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); s.position.set(x, y + 0.2, z + (z < -D + 1 ? 0.1 : 0)); s.scale.setScalar(2.4); scene.add(s);
      flames.push({ f, s, k: rnd() * 10 });
    }
  }

  /* ---- rubble and pebbles along the walls and round the pillars ---- */
  {
    const n = 150, m = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), n), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s = new T.Vector3(), C = new T.Color();
    for (let i = 0; i < n; i++) {
      let x, z; const k = rnd();
      if (k < 0.3) { x = (rnd() * 2 - 1) * W; z = -D + 0.15 + rnd() * 0.7; } else if (k < 0.6) { x = (rnd() < 0.5 ? -1 : 1) * (W - 0.15 - rnd() * 0.6); z = (rnd() * 2 - 1) * D; } else if (k < 0.75) { x = (rnd() * 2 - 1) * W; z = D - 0.1 - rnd() * 0.4; } else { const p = pillars[i % pillars.length], a = rnd() * PI * 2, r = p.r + 0.08 + rnd() * 0.3; x = p.x + Math.cos(a) * r; z = p.z + Math.sin(a) * r; }
      const r = 0.04 + rnd() * rnd() * 0.16; e.set(rnd() * 3, rnd() * 3, rnd() * 3); q.setFromEuler(e); v.set(x, r * 0.5, z); s.set(r * (0.8 + rnd() * 0.6), r * (0.5 + rnd() * 0.4), r); M.compose(v, q, s); m.setMatrixAt(i, M); C.setHSL(0.54, 0.08, 0.16 + rnd() * 0.12); m.setColorAt(i, C);
    }
    m.castShadow = false; m.receiveShadow = true; scene.add(m);
  }

  /* ---- candles on top of the side walls and by the far wall, and a few urns ---- */
  {
    const wax = new T.MeshStandardMaterial({ color: 0xd8ccb0, roughness: 0.7 }), lit = new T.MeshBasicMaterial({ color: 0xffd38a, toneMapped: false }), clay = new T.MeshStandardMaterial({ color: 0x6a4a38, roughness: 0.8 });
    const urn = new T.LatheGeometry([[0, 0], [0.16, 0.02], [0.24, 0.2], [0.2, 0.42], [0.1, 0.52], [0.14, 0.6], [0, 0.6]].map(p => new T.Vector2(...p)), 12);
    const n = 44, body = new T.InstancedMesh(new T.CylinderGeometry(0.035, 0.04, 1, 6), wax, n), tip = new T.InstancedMesh(new T.SphereGeometry(0.035, 6, 5), lit, n), M = new T.Matrix4();
    let i = 0;
    const cluster = (x, y, z) => { for (let k = 0; k < 4 && i < n; k++, i++) { const h = 0.1 + rnd() * 0.22, cx = x + (rnd() - 0.5) * 0.3, cz = z + (rnd() - 0.5) * 0.3; M.makeScale(1, h, 1).setPosition(cx, y + h / 2, cz); body.setMatrixAt(i, M); M.makeScale(1, 1.5, 1).setPosition(cx, y + h + 0.04, cz); tip.setMatrixAt(i, M); } };
    for (const z of [-6, -1.5, 1.5, 5.5]) { cluster(-W - 0.4, 1.64, z); cluster(W + 0.4, 1.64, z); }
    cluster(-10.4, 0, -7.5); cluster(10.4, 0, -7.5); cluster(-5.6, 0, -7.6);
    body.count = tip.count = i; scene.add(body, tip);
    for (const [x, z, s] of [[-W - 0.4, -3.6, 1], [W + 0.4, 3.6, 1], [W + 0.4, -6.9, 0.8], [-W - 0.4, 4.4, 0.7], [10.3, -7.4, 1.2], [-1.2, -7.55, 1]]) add(urn, clay, x, Math.abs(x) > W ? 1.64 : 0, z, true).scale.setScalar(s);
  }

  /* ---- dust in the air ---- */
  const N = 220, dustP = new Float32Array(N * 3), dustV = new Float32Array(N);
  for (let i = 0; i < N; i++) { dustP[i * 3] = (rnd() * 2 - 1) * W; dustP[i * 3 + 1] = 0.2 + rnd() * 3.2; dustP[i * 3 + 2] = (rnd() * 2 - 1) * D; dustV[i] = 0.03 + rnd() * 0.06; }
  const dustG = new T.BufferGeometry(); dustG.setAttribute('position', new T.BufferAttribute(dustP, 3));
  const dust = new T.Points(dustG, new T.PointsMaterial({ color: 0xcfe6f2, size: 0.035, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending })); dust.frustumCulled = false; scene.add(dust);

  /* ---- shafts of pale light falling from above ---- */
  const shafts = [];
  {
    const [c, g] = canvas(32, 128), gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 128);
    const side = g.createLinearGradient(0, 0, 32, 0); side.addColorStop(0, 'rgba(0,0,0,1)'); side.addColorStop(0.5, 'rgba(0,0,0,0)'); side.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = side; g.fillRect(0, 0, 32, 128);
    const t = new T.CanvasTexture(c);
    for (const [x, z, w] of [[-6.5, -4, 2.2], [1.5, -1.5, 3], [7.5, 2.5, 2]]) {
      const m = new T.MeshBasicMaterial({ map: t, color: 0x86b4d6, transparent: true, opacity: 0.16, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false });
      const o = new T.Mesh(new T.PlaneGeometry(w, 7), m); o.position.set(x, 3.2, z); o.rotation.set(-0.5, 0.25, 0.22); o.renderOrder = 2; scene.add(o); shafts.push({ m, k: rnd() * 6 });
    }
  }

  const tmp = new T.Color();
  return {
    brick: brickTex,
    /* called every drawn frame with the time in seconds */
    tick(t) {
      for (const q of flames) { const w = 0.85 + 0.15 * Math.sin(t * 11 + q.k) + 0.1 * Math.sin(t * 23 + q.k * 2); q.f.scale.set(w, 0.8 + 0.45 * w, w); q.s.material.opacity = 0.55 + 0.25 * w; }
      for (const q of shafts) q.m.opacity = 0.11 + 0.05 * Math.sin(t * 0.5 + q.k);
      for (let i = 0; i < banners.length; i++) banners[i].rotation.z = 0.03 * Math.sin(t * 0.9 + i * 1.7);
      const p = dustG.attributes.position;
      for (let i = 0; i < N; i++) { let y = p.getY(i) + dustV[i] * 0.016; if (y > 3.5) y = 0.2; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t * 0.3 + i) * 0.0009); }
      p.needsUpdate = true;
    },
    /* each band of five floors: the windows, banners and light shafts take the colour of that depth */
    tint(hex) {
      glowM.color.setHex(hex); tmp.setHex(hex); bannerM.color.copy(tmp).multiplyScalar(0.55); for (const q of shafts) q.m.color.setHex(hex); dust.material.color.copy(tmp).lerp(new T.Color(0xffffff), 0.5);
    }
  };
}
