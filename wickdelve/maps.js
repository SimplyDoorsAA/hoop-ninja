/* The delve's floors: each one is its own small dungeon of chambers joined by passages, made afresh from the floor's number.
   After every guardian the delve becomes a different place: crypt, caves, forge, ice vault, archive, overgrown court.
   A floor is a grid of squares, open or shut. This file makes the grid, draws it, and answers questions about it:
   is this spot inside a wall, what is the way from here to the hero, can these two see each other. */
export function makeMaps(T, scene, brick) {
  const W = 48, D = 36, N = W * D, open = new Uint8Array(N), field = new Int16Array(N), goalF = new Int16Array(N), queue = new Int32Array(N);   /* open: 0 wall, 1 floor, 2 floor with something solid standing on it */
  const M = { on: false, W, D, rooms: [], start: [0, 0], floor: 0, name: '' };
  const idx = (i, j) => i + j * W, ci = x => Math.floor(x + W / 2), cj = z => Math.floor(z + D / 2), cx = i => i - W / 2 + 0.5, cz = j => j - D / 2 + 0.5;
  const isOpen = (i, j) => i >= 0 && j >= 0 && i < W && j < D && open[idx(i, j)] === 1, isFloor = (i, j) => i >= 0 && j >= 0 && i < W && j < D && open[idx(i, j)] > 0;

  /* ---- the six places. Each has its own stone, chamber shapes, floor patterns, things standing about, and light ---- */
  const PLACES = [
    { name: 'The Old Crypt', floor: 0x8ea2aa, wall: 0x9aa4a8, cap: 0x6f858e, brick: true, h: [2.1, 2.1], gap: 0.96, shapes: [0, 1, 3, 4], pats: [0, 1, 2, 3], torch: 0xffb060, glow: 0xff9a45, moss: 0x3d5a4a,
      props: [['barrel', 0x7a5636, 1], ['crate', 0x8a6a44, 1], ['urn', 0x9a6e52, 1]], banners: true, candles: 0xffb060, pool: null },
    { name: 'Mosswood Hollows', floor: 0x4f707a, wall: 0x3f5a66, cap: 0x35505a, brick: false, h: [1.5, 2.9], gap: 1.03, shapes: [5, 5, 2], pats: [5, 6], torch: 0, glow: 0x5fe0b0, moss: 0x2f6a3a,
      props: [['boulder', 0x5c7078, 1.2], ['spike', 0x4d6670, 1.3], ['bush', 0x3f8a7a, 0.8]], banners: false, candles: 0x7dffd0, pool: [0x1f6f80, 0.05] },
    { name: 'The Sunken Forge', floor: 0x8c7862, wall: 0x7a6250, cap: 0x4a3c34, brick: true, h: [2.3, 2.3], gap: 0.96, shapes: [0, 4, 1], pats: [2, 4, 0], torch: 0xff7a30, glow: 0xff6a2a, moss: 0x4a3a30,
      props: [['crate', 0x3c3f46, 1.1], ['barrel', 0x5a4030, 1.1], ['anvil', 0x2c3036, 1]], banners: true, candles: 0xff8a40, pool: [0xb8461a, 0.04] },
    { name: 'Frostvault', floor: 0x7f9cb8, wall: 0x9fc0dc, cap: 0xe4f2fb, brick: false, h: [1.8, 2.6], gap: 1.0, shapes: [2, 2, 1, 5], pats: [6, 4], torch: 0x8fd8ff, glow: 0x7fc8ff, moss: 0xe8f4fb,
      props: [['spike', 0xa8dcff, 1.5], ['boulder', 0xe6f2fa, 1], ['spike', 0xd0ecff, 1]], banners: false, candles: 0x9fe0ff, pool: [0x5fa8d0, 0.04] },
    { name: 'The Lamplit Archive', floor: 0x8a7a94, wall: 0x7a6a86, cap: 0x4c3f5a, brick: true, h: [2.5, 2.5], gap: 0.96, shapes: [0, 3, 0, 4], pats: [1, 1, 3, 0], torch: 0xffd070, glow: 0xffc060, moss: 0x5a4a6a,
      props: [['shelf', 0x5a3c28, 1], ['shelf', 0x4a3020, 1], ['crate', 0x6a4a30, 0.9]], banners: true, candles: 0xffd070, pool: null },
    { name: 'The Overgrown Court', floor: 0x7fae5a, wall: 0x8f9a80, cap: 0x5f8a48, brick: false, h: [0.9, 1.7], gap: 1.03, shapes: [1, 2, 5, 3], pats: [7, 2], torch: 0, glow: 0xfff0b0, moss: 0x4f8a3a,
      props: [['column', 0xb8b8a8, 1], ['bush', 0x3f7a34, 1.1], ['column', 0xa8a898, 0.7]], banners: false, candles: 0xfff2a0, pool: [0x4fa0c0, 0.05] }];
  const ACCENT = [0xb8443a, 0x3f7fb8, 0xc9a03a, 0x7a4fb0, 0x3f9a6a, 0xc0662c];   /* rugs and banners: a different colour on each floor */
  const root = new T.Group(); root.visible = false; scene.add(root);
  { const v = new T.Mesh(new T.PlaneGeometry(90, 90), new T.MeshBasicMaterial({ color: 0x05080b })); v.rotation.x = -Math.PI / 2; v.position.y = -0.32; root.add(v); }
  const inst = (geo, mat, n, cast) => { const m = new T.InstancedMesh(geo, mat, n); m.castShadow = !!cast; root.add(m); m.n = 0; m.max = n; return m; }, std = (c, r = 0.85) => new T.MeshStandardMaterial({ color: c, roughness: r });
  const tiles = inst(new T.BoxGeometry(1, 0.3, 1), std(0xffffff, 0.82), 1100); tiles.receiveShadow = true;
  const tex = brick ? new T.CanvasTexture(brick) : null; if (tex) { tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(0.5, 0.9); tex.colorSpace = T.SRGBColorSpace; }
  const wallBrick = inst(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ map: tex, color: 0xffffff, roughness: 0.92 }), 900), wallRock = inst(new T.BoxGeometry(1, 1, 1), std(0xffffff, 0.95), 900); wallBrick.receiveShadow = wallRock.receiveShadow = true;
  const caps = inst(new T.BoxGeometry(1.06, 0.16, 1.06), std(0x6f858e, 0.8), 900);
  const flameM = new T.MeshBasicMaterial({ color: 0xffb060, toneMapped: false }), torches = inst(new T.OctahedronGeometry(0.13), flameM, 60), brackets = inst(new T.BoxGeometry(0.1, 0.34, 0.1), new T.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.6, metalness: 0.5 }), 60);
  const rubble = inst(new T.DodecahedronGeometry(0.16), std(0x77868c, 0.95), 90, true);
  const wickM = new T.MeshBasicMaterial({ color: 0xffb060, toneMapped: false }), candles = inst(new T.CylinderGeometry(0.035, 0.04, 0.22, 6), std(0xe8dcc0, 0.7), 60), wicks = inst(new T.OctahedronGeometry(0.05), wickM, 60);
  const banners = inst(new T.PlaneGeometry(0.62, 1.15), new T.MeshStandardMaterial({ color: 0xb8443a, roughness: 0.9, side: T.DoubleSide }), 30), trims = inst(new T.BoxGeometry(0.74, 0.07, 0.07), std(0xc9a25a, 0.5), 30);
  const pools = inst(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0xff6a20, toneMapped: false }), 80);
  /* the solid things: three kinds on a floor, each drawn from one of these shapes */
  const SHAPE = { barrel: [new T.CylinderGeometry(0.36, 0.31, 0.82, 12), 0.41], crate: [new T.BoxGeometry(0.74, 0.74, 0.74), 0.37], urn: [new T.SphereGeometry(0.3, 12, 9).scale(1, 1.5, 1), 0.44], boulder: [new T.DodecahedronGeometry(0.42), 0.3],
    spike: [new T.ConeGeometry(0.3, 1.25, 6), 0.62], anvil: [new T.BoxGeometry(0.8, 0.5, 0.42), 0.25], shelf: [new T.BoxGeometry(0.92, 1.7, 0.5), 0.85], column: [new T.CylinderGeometry(0.3, 0.34, 1.6, 10), 0.8], bush: [new T.IcosahedronGeometry(0.46, 1), 0.36] };
  const propM = [0, 1, 2].map(() => { const m = inst(SHAPE.barrel[0], std(0xffffff, 0.85), 46, true); m.receiveShadow = true; return m; });
  const ringM = new T.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.1, depthWrite: false, toneMapped: false }), rings = Array.from({ length: 5 }, () => { const o = new T.Mesh(new T.RingGeometry(1.5, 1.62, 40), ringM); o.rotation.x = -Math.PI / 2; o.position.y = 0.012; root.add(o); return o; });
  const glows = Array.from({ length: 4 }, () => { const l = new T.PointLight(0xff9a45, 0, 11, 1.7); root.add(l); return l; });   /* four lights, moved to the chambers nearest the hero */
  const arrowM = new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }), marks = Array.from({ length: 4 }, () => { const o = new T.Mesh(new T.CircleGeometry(0.19, 3), arrowM); o.rotation.x = -Math.PI / 2; o.position.y = 0.03; o.visible = false; root.add(o); return o; });
  const O = new T.Object3D(), C = new T.Color(), C2 = new T.Color();
  const put = (m, x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, col) => { if (m.n >= m.max) return false; O.position.set(x, y, z); O.rotation.set(0, ry, 0); O.scale.set(sx, sy, sz); O.updateMatrix(); m.setMatrixAt(m.n, O.matrix); if (col) m.setColorAt(m.n, col); m.n++; return true; };

  let heroAt = -1, goalAt = -1, anyAt = -1;
  /* ---- making a floor ---- */
  function rng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function carve(i0, j0, i1, j1) { for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (i > 0 && j > 0 && i < W - 1 && j < D - 1) open[idx(i, j)] = 1; }
  function build(floor, count, band) {
    const r = rng(floor * 7919 + 13), ri = (a, b) => a + Math.floor(r() * (b - a + 1)), place = PLACES[band % PLACES.length]; open.fill(0); M.rooms = []; M.floor = floor; M.name = place.name; M.place = band % PLACES.length;
    /* six plots in two rows; the chambers take plots that lie next to each other, so the passages are short */
    const SW = 16, SD = 18, order = [0, 1, 2, 5, 4, 3], from = ri(0, 5), dir = r() < 0.5 ? 1 : -1, n = Math.max(2, Math.min(5, count));
    for (let k = 0; k < n; k++) {
      const plot = order[(((from + dir * k) % 6) + 6) % 6], pi = plot % 3, pj = (plot / 3) | 0, big = k > 0, w = big ? ri(9, 12) : ri(7, 8), d = big ? ri(8, 11) : ri(6, 7);
      const i0 = pi * SW + ri(2, SW - w - 2), j0 = pj * SD + ri(2, SD - d - 2), i1 = i0 + w - 1, j1 = j0 + d - 1, shape = place.shapes[ri(0, place.shapes.length - 1)], ph = r() * 6.3, lobes = ri(3, 5);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const u = (i - i0 + 0.5) / w * 2 - 1, v = (j - j0 + 0.5) / d * 2 - 1, a = Math.min(i - i0, i1 - i), b = Math.min(j - j0, j1 - j); let ok = true;
        if (shape === 1) ok = a + b >= 2;                                   /* cut corners */
        else if (shape === 2) ok = u * u + v * v < 1.5;                      /* rounded */
        else if (shape === 3) ok = !(a < (big ? 3 : 2) && b < 2);            /* a cross */
        else if (shape === 4) ok = !(a === 2 && b === 2 && big);             /* four pillars standing in from the corners */
        else if (shape === 5) { const an = Math.atan2(v, u), lim = 1.02 + 0.2 * Math.sin(an * lobes + ph) + 0.1 * Math.sin(an * 2 - ph); ok = u * u + v * v < lim * lim * 1.15; }   /* a cave: a lumpy blob */
        if (ok) open[idx(i, j)] = 1;
      }
      M.rooms.push({ i0, j0, i1, j1, x: cx((i0 + i1) >> 1), z: cz((j0 + j1) >> 1), ci: (i0 + i1) >> 1, cj: (j0 + j1) >> 1, shape });
    }
    for (let k = 1; k < n; k++) {   /* a passage three squares wide, bent once */
      const a = M.rooms[k - 1], b = M.rooms[k], first = r() < 0.5, mi = first ? b.ci : a.ci, mj = first ? a.cj : b.cj;
      carve(Math.min(a.ci, mi) - 1, Math.min(a.cj, mj) - 1, Math.max(a.ci, mi) + 1, Math.max(a.cj, mj) + 1); carve(Math.min(b.ci, mi) - 1, Math.min(b.cj, mj) - 1, Math.max(b.ci, mi) + 1, Math.max(b.cj, mj) + 1);
    }
    M.nook = null; if (n > 2 && r() < 0.6) { const a = M.rooms[ri(1, n - 1)], len = ri(3, 5), s = r() < 0.5 ? -1 : 1; carve(a.ci - 1, s < 0 ? a.j0 - len : a.j1, a.ci + 1, s < 0 ? a.j0 : a.j1 + len); M.nook = [cx(a.ci), cz(s < 0 ? a.j0 - len + 1 : a.j1 + len - 1)]; }   /* a dead-end nook */
    for (const q of M.rooms) carve(q.ci - 1, q.cj - 1, q.ci + 1, q.cj + 1);
    M.start = [M.rooms[0].x, M.rooms[0].z];
    draw(place, r); M.on = true; root.visible = true; heroAt = -1; flow(M.start[0], M.start[1]); goalAt = -1; anyAt = -1; return M;
  }
  function draw(pl, r) {
    const all = [tiles, wallBrick, wallRock, caps, torches, brackets, rubble, candles, wicks, banners, trims, pools, ...propM]; for (const m of all) m.n = 0;
    const base = new T.Color(pl.floor), acc = new T.Color(ACCENT[M.floor % ACCENT.length]), moss = new T.Color(pl.moss), wallC = new T.Color(pl.wall), walls = pl.brick ? wallBrick : wallRock, solid = [];
    caps.material.color.setHex(pl.cap); rubble.material.color.setHex(pl.cap); banners.material.color.copy(acc); flameM.color.setHex(pl.torch || 0xffffff); wickM.color.setHex(pl.candles); for (const l of glows) l.color.setHex(pl.glow); if (pl.pool) pools.material.color.setHex(pl.pool[0]);
    pl.props.forEach(([kind, col], k) => { propM[k].geometry = SHAPE[kind][0]; propM[k].material.color.setHex(col); });
    M.rooms.forEach((q, k) => { q.pat = pl.pats[(M.floor + k + Math.floor(r() * 2)) % pl.pats.length]; });
    for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
      const x = cx(i), z = cz(j);
      if (open[idx(i, j)]) {
        let s = 0.82 + r() * 0.26; const q = M.rooms.find(o => i >= o.i0 && i <= o.i1 && j >= o.j0 && j <= o.j1); C.copy(base);
        if (!q) s *= 0.7;   /* passages are darker than chambers */
        else { const a = Math.min(i - q.i0, q.i1 - i), b = Math.min(j - q.j0, q.j1 - j), e = Math.min(a, b), p = q.pat;
          if (p === 0) { if ((i + j) % 2) { s *= 0.58; } else s *= 1.08; }                                                     /* checker stone */
          else if (p === 1) { if (e === 1) { C.copy(acc).lerp(base, 0.25); s = 0.72; } else if (e > 1) { C.copy(acc).lerp(base, 0.5); s = 0.95 + r() * 0.1; } }   /* a big rug with a border */
          else if (p === 2) { if (e === 0) s *= 0.6; else if (Math.abs(i - q.ci) === Math.abs(j - q.cj)) C.lerp(acc, 0.6); }     /* dark border and a cross of coloured stones */
          else if (p === 3) { if (Math.abs(i - q.ci) <= 1) { C.copy(acc).lerp(base, 0.35); s = 0.9; } }                          /* a runner down the middle */
          else if (p === 4) { if ((Math.abs(i - q.ci) + Math.abs(j - q.cj)) % 3 === 0) { s *= 0.55; C.lerp(acc, 0.25); } }       /* diamonds */
          else if (p === 5) { C.lerp(moss, 0.25 + 0.5 * r()); }                                                                  /* mossy cave floor */
          else if (p === 6) { const d = Math.hypot(i - q.ci, j - q.cj); if (Math.round(d) % 3 === 0) { s *= 1.18; C.lerp(C2.set(0xffffff), 0.25); } }   /* rings, like ripples */
          else if (p === 7) { if (Math.abs(i - q.ci) <= 1 || Math.abs(j - q.cj) <= 1) { C.set(0xb0a890); s = 0.85 + r() * 0.15; } }   /* stone paths across the grass */ }
        C.multiplyScalar(s); if (r() < 0.06) C.lerp(moss, 0.45); put(tiles, x, -0.15, z, pl.gap, 1, pl.gap, 0, C);
        const shutN = !isFloor(i, j - 1), shutW = !isFloor(i - 1, j), shutE = !isFloor(i + 1, j), shutS = !isFloor(i, j + 1), corner = shutN && (shutW || shutE) && !shutS;
        const onWay = M.rooms.some(o => Math.abs(i - o.ci) <= 2 && Math.abs(j - o.cj) <= 2), wide = isFloor(i, j + 2) && isFloor(i + (shutW ? 2 : -2), j) && isFloor(i + (shutW ? 1 : -1), j + 1);
        if (q && corner && wide && !onWay && r() < 0.8) solid.push([i, j, shutW ? -1 : 1]);                                           /* something solid in the corner */
        else if (q && shutN && !shutW && !shutE && pl.pool === null && r() < 0.12 && isFloor(i, j + 2) && !onWay && (i + j) % 3 === 0) solid.push([i, j, 0]);   /* and now and then against the far wall */
        else if (r() < 0.05 && (shutW || shutE || shutN)) put(rubble, x + (r() - 0.5) * 0.5, 0.07, z + (r() - 0.5) * 0.5, 0.6 + r() * 1.1, 0.5 + r() * 0.5, 0.6 + r(), r() * 3);
        else if (q && (shutW || shutE) && !shutN && !shutS && r() < 0.18) { const sx = shutW ? -1 : 1; for (let c = 0; c < 3; c++) { const h = 0.7 + r() * 0.9, px = x + sx * (0.3 - c * 0.03), pz = z + (c - 1) * 0.15; if (put(candles, px, 0.11 * h, pz, 1.2, h, 1.2)) put(wicks, px, 0.22 * h + 0.07, pz, 1, 1.7, 1); } }
        else if (pl.pool && q && !onWay && !shutN && !shutS && !shutW && !shutE && r() < pl.pool[1] && pools.n < pools.max) { O.rotation.set(-Math.PI / 2, 0, 0); O.position.set(x, 0.006, z); O.scale.set(pl.gap, pl.gap, 1); O.updateMatrix(); pools.setMatrixAt(pools.n++, O.matrix); }   /* a glowing pool: lava, water or ice, only to look at */
        continue; }
      let near = false; for (let a = -1; a <= 1 && !near; a++) for (let b = -1; b <= 1; b++) if (isFloor(i + a, j + b)) { near = true; break; } if (!near) continue;
      const low = isFloor(i, j - 1) || isFloor(i - 1, j - 1) || isFloor(i + 1, j - 1), h = low ? (pl.brick ? 0.55 : 0.35 + r() * 0.3) : pl.h[0] + r() * (pl.h[1] - pl.h[0]);   /* a wall between the camera and the floor is kept low, so it hides nothing */
      C.copy(wallC).multiplyScalar(pl.brick ? 0.62 : 0.75 + r() * 0.4); put(walls, x, h / 2 - 0.2, z, 1, h, 1, 0, C); if (pl.brick || low) put(caps, x, h - 0.2 + 0.06, z);
      if (!low && isFloor(i, j + 1)) { const slot = (i * 7 + j * 3) % 4;
        if (slot === 0 && (pl.torch ? put(torches, x, 1.5, z + 0.62, 1, 1.5, 1) : false)) put(brackets, x, 1.22, z + 0.56);
        else if (slot === 0 && !pl.torch) { for (let c = 0; c < 2; c++) put(wicks, x + (c - 0.5) * 0.4, 0.5 + r() * 1.1, z + 0.56, 1.3 + r(), 1.3 + r(), 0.6); }   /* glowing growths on the rock instead of torches */
        else if (slot === 2 && pl.banners && put(banners, x, 1.18, z + 0.53)) put(trims, x, 1.78, z + 0.55); }
    }
    for (const [i, j, sx] of solid) {   /* placed after the walls are settled, so one does not make its neighbour look like a corner */
      const k = Math.floor(r() * 3), [kind, , sc] = pl.props[k], m = propM[k], yy = SHAPE[kind][1], s = sc * (0.9 + r() * 0.25), x = cx(i) + sx * 0.08, z = cz(j) - 0.08;
      if (!put(m, x, yy * s - 0.0, z, s, s, s, kind === 'shelf' || kind === 'anvil' ? 0 : r() * 3)) continue; open[idx(i, j)] = 2;
      if ((kind === 'crate' || kind === 'barrel') && r() < 0.45) put(m, x + (r() - 0.5) * 0.1, yy * s * 2 + yy * 0.55 * s, z, s * 0.55, s * 0.55, s * 0.55, r() * 3);   /* a small one on top, seated on the big one */
    }
    for (const m of all) { m.count = m.n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); }
    rings.forEach((o, k) => { const q = M.rooms[k]; o.visible = !!q && pl.brick; if (q) o.position.set(q.x, 0.012, q.z); });
  }
  M.build = build;
  M.clear = () => { M.on = false; root.visible = false; for (const l of glows) l.intensity = 0; for (const o of marks) o.visible = false; };

  /* ---- walls ---- */
  M.blocked = (x, z, r) => {
    const i0 = ci(x - r), i1 = ci(x + r), j0 = cj(z - r), j1 = cj(z + r);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { if (isOpen(i, j)) continue; const nx = Math.max(i - W / 2, Math.min(x, i - W / 2 + 1)), nz = Math.max(j - D / 2, Math.min(z, j - D / 2 + 1)); if ((x - nx) ** 2 + (z - nz) ** 2 < r * r) return true; }
    return false;
  };
  M.move = (o, px, pz, r) => {   /* o has stepped from (px, pz): push it out of any wall it now overlaps, so it slides along walls and round corners */
    let hit = false;
    for (let pass = 0; pass < 3; pass++) { let again = false; const i0 = ci(o.x - r), i1 = ci(o.x + r), j0 = cj(o.z - r), j1 = cj(o.z + r);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { if (isOpen(i, j)) continue; const nx = Math.max(i - W / 2, Math.min(o.x, i - W / 2 + 1)), nz = Math.max(j - D / 2, Math.min(o.z, j - D / 2 + 1)), dx = o.x - nx, dz = o.z - nz, d2 = dx * dx + dz * dz; if (d2 >= r * r) continue; hit = again = true;
        if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d + 0.001) / d; o.x += dx * k; o.z += dz * k; } else { o.x = px; o.z = pz; } }
      if (!again) break; }
    if (M.blocked(o.x, o.z, r - 0.02)) { if (!M.blocked(px, pz, r - 0.02)) { o.x = px; o.z = pz; } else { const [x, z] = M.freeNear(o.x, o.z); o.x = x; o.z = z; } }   /* squeezed, or it began inside a wall */
    return hit;
  };
  M.freeNear = (x, z) => { let best = M.start, bd = 1e9; const i = ci(x), j = cj(z); for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) if (isOpen(i + a, j + b)) { const d = (cx(i + a) - x) ** 2 + (cz(j + b) - z) ** 2; if (d < bd) { bd = d; best = [cx(i + a), cz(j + b)]; } } return best; };
  M.sees = (ax, az, bx, bz, r = 0.3) => { const dx = bx - ax, dz = bz - az, n = Math.ceil(Math.hypot(dx, dz) / 0.35); for (let k = 1; k < n; k++) if (M.blocked(ax + dx * k / n, az + dz * k / n, r)) return false; return true; };

  /* ---- finding the way ---- */
  function flood(f, i, j) { f.fill(-1); if (!isOpen(i, j)) return; let h = 0, n = 0; f[idx(i, j)] = 0; queue[n++] = idx(i, j);
    while (h < n) { const c = queue[h++], a = c % W, b = (c / W) | 0, v = f[c] + 1; if (a > 0 && open[c - 1] === 1 && f[c - 1] < 0) { f[c - 1] = v; queue[n++] = c - 1; } if (a < W - 1 && open[c + 1] === 1 && f[c + 1] < 0) { f[c + 1] = v; queue[n++] = c + 1; } if (b > 0 && open[c - W] === 1 && f[c - W] < 0) { f[c - W] = v; queue[n++] = c - W; } if (b < D - 1 && open[c + W] === 1 && f[c + W] < 0) { f[c + W] = v; queue[n++] = c + W; } } }
  function flow(x, z) { const c = idx(ci(x), cj(z)); if (c === heroAt || !isOpen(ci(x), cj(z))) return; heroAt = c; flood(field, ci(x), cj(z)); }
  function next(f, x, z) {   /* the middle of the next square on the way, or null when already there */
    const i = ci(x), j = cj(z); if (!isOpen(i, j)) return M.freeNear(x, z); const v = f[idx(i, j)]; if (v <= 0) return null; let bi = i, bj = j, bv = v;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (isOpen(i + a, j + b)) { const q = f[idx(i + a, j + b)]; if (q >= 0 && q < bv) { bv = q; bi = i + a; bj = j + b; } }
    return bv < v ? [cx(bi), cz(bj)] : null;
  }
  M.toHero = (x, z) => next(field, x, z);
  M.toGoal = (x, z, k) => { const q = M.rooms[k]; if (!q) return null; if (goalAt !== k) { goalAt = k; flood(goalF, q.ci, q.cj); } return next(goalF, x, z); };
  M.inRoom = (x, z, k, edge = 1.2) => { const q = M.rooms[k]; return !!q && x > q.i0 - W / 2 + edge && x < q.i1 + 1 - W / 2 - edge && z > q.j0 - D / 2 + edge && z < q.j1 + 1 - D / 2 - edge; };
  M.spots = (k, hx, hz, n) => {   /* places in chamber k for monsters to arrive: open, away from the hero, each its own */
    const q = M.rooms[k], all = []; for (let i = q.i0; i <= q.i1; i++) for (let j = q.j0; j <= q.j1; j++) if (isOpen(i, j) && isOpen(i - 1, j) && isOpen(i + 1, j) && isOpen(i, j - 1) && isOpen(i, j + 1)) { const x = cx(i), z = cz(j); all.push([x, z, Math.hypot(x - hx, z - hz)]); }
    const out = []; for (const far of [3.2, 2.2, 1.4, 0]) { const c = all.filter(p => p[2] > far && !out.some(o => o[0] === p[0] && o[1] === p[1])); while (out.length < n && c.length) { const p = c.splice((Math.random() * c.length) | 0, 1)[0]; if (far === 0 || out.every(o => Math.hypot(o[0] - p[0], o[1] - p[1]) > 1.2)) out.push([p[0], p[1]]); } if (out.length >= n) break; }
    while (out.length < n) out.push([q.x + (Math.random() - 0.5), q.z + (Math.random() - 0.5)]); return out;
  };
  /* ---- each frame ---- */
  M.tick = (t, hx, hz, goal, calm) => {
    if (!M.on) return; flow(hx, hz);
    const near = M.rooms.map(q => [Math.hypot(q.x - hx, q.z - hz), q]).sort((a, b) => a[0] - b[0]); glows.forEach((l, k) => { const q = near[k]; if (!q) { l.intensity = 0; return; } l.position.set(q[1].x, 2.4, q[1].z - (q[1].cj - q[1].j0) + 0.9); l.intensity = 8 * (calm ? 1 : 1 + Math.sin(t * 9 + k) * 0.05); });
    let x = hx, z = hz, shown = 0; if (goal >= 0 && !M.inRoom(hx, hz, goal, 0.5)) for (let s = 0; s < 9 && shown < 4; s++) { const p = M.toGoal(x, z, goal); if (!p) break; const dx = p[0] - x, dz = p[1] - z; x = p[0]; z = p[1]; if (s < 1) continue; if (s % 2 === 0) { const o = marks[shown++]; o.visible = true; o.position.set(x, 0.03, z); o.rotation.z = Math.atan2(dx, dz) - Math.PI / 2; const w = calm ? 1 : 0.8 + 0.25 * Math.sin(t * 5 - s * 0.7); o.scale.setScalar(w * 1.5); } }
    for (let k = shown; k < 4; k++) marks[k].visible = false;
  };
  M.isOpen = (x, z) => isOpen(ci(x), cj(z));
  const anyF = new Int16Array(N); M.pathTo = (x, z, tx, tz) => { const c = idx(ci(tx), cj(tz)); if (c !== anyAt) { anyAt = c; flood(anyF, ci(tx), cj(tz)); } return next(anyF, x, z); };   /* the next square on the way to any spot */
  return M;
}
