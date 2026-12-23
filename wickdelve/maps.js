/* The delve's floors: each one is its own small dungeon of chambers joined by passages, made afresh from the floor's number.
   A floor is a grid of squares, open or shut. This file makes the grid, draws it, and answers questions about it:
   is this spot inside a wall, what is the way from here to the hero, can these two see each other. */
export function makeMaps(T, scene, brick) {
  const W = 48, D = 36, N = W * D, open = new Uint8Array(N), field = new Int16Array(N), goalF = new Int16Array(N), queue = new Int32Array(N);
  const M = { on: false, W, D, rooms: [], start: [0, 0], floor: 0 };
  const idx = (i, j) => i + j * W, ci = x => Math.floor(x + W / 2), cj = z => Math.floor(z + D / 2), cx = i => i - W / 2 + 0.5, cz = j => j - D / 2 + 0.5;
  const isOpen = (i, j) => i >= 0 && j >= 0 && i < W && j < D && open[idx(i, j)] === 1;

  /* ---- what it looks like ---- */
  const PAL = [   /* floor, wall, cap: one look for each stretch of five floors */
    [0x8ea2aa, 0xffffff, 0x6f858e], [0x7f9a80, 0xcfeedd, 0x5f7d68], [0xb39a78, 0xf3dcc0, 0x8f7a5c], [0x8088b4, 0xd4d8f6, 0x666e9a],
    [0xa87a74, 0xf0c8c8, 0x8a5c58], [0x93a86e, 0xdcf0c0, 0x71864e], [0x9a82b0, 0xe4cdf2, 0x77618f], [0x74a2b0, 0xc4e6f0, 0x56808e]];
  const root = new T.Group(); root.visible = false; scene.add(root);
  const floorM = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }), tiles = new T.InstancedMesh(new T.BoxGeometry(0.96, 0.3, 0.96), floorM, 1100); tiles.receiveShadow = true; root.add(tiles);
  const tex = brick ? new T.CanvasTexture(brick) : null; if (tex) { tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(0.5, 0.9); tex.colorSpace = T.SRGBColorSpace; }
  const wallM = new T.MeshStandardMaterial({ map: tex, color: 0xffffff, roughness: 0.92 }), walls = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), wallM, 900); walls.receiveShadow = true; root.add(walls);
  const capM = new T.MeshStandardMaterial({ color: 0x6f858e, roughness: 0.8 }), caps = new T.InstancedMesh(new T.BoxGeometry(1.06, 0.16, 1.06), capM, 900); root.add(caps);
  const torchM = new T.MeshBasicMaterial({ color: 0xffb060, toneMapped: false }), torches = new T.InstancedMesh(new T.OctahedronGeometry(0.13), torchM, 60); root.add(torches);
  const ironM = new T.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.6, metalness: 0.5 }), brackets = new T.InstancedMesh(new T.BoxGeometry(0.1, 0.34, 0.1), ironM, 60); root.add(brackets);
  const rubbleM = new T.MeshStandardMaterial({ color: 0x77868c, roughness: 0.95 }), rubble = new T.InstancedMesh(new T.DodecahedronGeometry(0.16), rubbleM, 90); rubble.castShadow = true; root.add(rubble);
  const ringM = new T.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.1, depthWrite: false, toneMapped: false }), rings = Array.from({ length: 5 }, () => { const o = new T.Mesh(new T.RingGeometry(1.5, 1.62, 40), ringM); o.rotation.x = -Math.PI / 2; o.position.y = 0.012; root.add(o); return o; });
  const glows = Array.from({ length: 4 }, () => { const l = new T.PointLight(0xff9a45, 0, 11, 1.7); root.add(l); return l; });   /* three torch lights, moved to the chambers nearest the hero */
  const arrowM = new T.MeshBasicMaterial({ color: 0xffcf6b, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false }), marks = Array.from({ length: 4 }, () => { const o = new T.Mesh(new T.CircleGeometry(0.16, 3), arrowM); o.rotation.x = -Math.PI / 2; o.position.y = 0.03; o.visible = false; root.add(o); return o; });
  { const v = new T.Mesh(new T.PlaneGeometry(90, 90), new T.MeshBasicMaterial({ color: 0x05080b })); v.rotation.x = -Math.PI / 2; v.position.y = -0.32; root.add(v); }
  const O = new T.Object3D(), C = new T.Color();

  /* ---- making a floor ---- */
  function rng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function carve(i0, j0, i1, j1) { for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (i > 0 && j > 0 && i < W - 1 && j < D - 1) open[idx(i, j)] = 1; }
  function build(floor, count, band) {
    const r = rng(floor * 7919 + 13), ri = (a, b) => a + Math.floor(r() * (b - a + 1)); open.fill(0); M.rooms = []; M.floor = floor;
    /* six plots in two rows; the chambers take plots that lie next to each other, so the passages are short */
    const SW = 16, SD = 18, order = [0, 1, 2, 5, 4, 3], from = ri(0, 5), dir = r() < 0.5 ? 1 : -1, n = Math.max(2, Math.min(5, count));
    for (let k = 0; k < n; k++) {
      const plot = order[(((from + dir * k) % 6) + 6) % 6], pi = plot % 3, pj = (plot / 3) | 0, big = k > 0, w = big ? ri(9, 12) : ri(7, 8), d = big ? ri(8, 11) : ri(6, 7);
      const i0 = pi * SW + ri(2, SW - w - 2), j0 = pj * SD + ri(2, SD - d - 2), i1 = i0 + w - 1, j1 = j0 + d - 1, shape = k === 0 ? 0 : ri(0, 4);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const u = (i - i0 + 0.5) / w * 2 - 1, v = (j - j0 + 0.5) / d * 2 - 1, a = Math.min(i - i0, i1 - i), b = Math.min(j - j0, j1 - j); let ok = true;
        if (shape === 1) ok = a + b >= 2;                                   /* cut corners */
        else if (shape === 2) ok = u * u + v * v < 1.5;                      /* rounded */
        else if (shape === 3) ok = !(a < 3 && b < 2);                        /* a cross */
        else if (shape === 4) ok = !(a === 2 && b === 2);                    /* four pillars standing in from the corners */
        if (ok) open[idx(i, j)] = 1;
      }
      M.rooms.push({ i0, j0, i1, j1, x: cx((i0 + i1) >> 1), z: cz((j0 + j1) >> 1), ci: (i0 + i1) >> 1, cj: (j0 + j1) >> 1, shape });
    }
    for (let k = 1; k < n; k++) {   /* a passage three squares wide, bent once */
      const a = M.rooms[k - 1], b = M.rooms[k], first = r() < 0.5, mi = first ? b.ci : a.ci, mj = first ? a.cj : b.cj;
      carve(Math.min(a.ci, mi) - 1, Math.min(a.cj, mj) - 1, Math.max(a.ci, mi) + 1, Math.max(a.cj, mj) + 1); carve(Math.min(b.ci, mi) - 1, Math.min(b.cj, mj) - 1, Math.max(b.ci, mi) + 1, Math.max(b.cj, mj) + 1);
    }
    if (n > 2 && r() < 0.6) { const a = M.rooms[ri(0, n - 1)], len = ri(3, 5), s = r() < 0.5 ? -1 : 1; carve(a.ci - 1, s < 0 ? a.j0 - len : a.j1, a.ci + 1, s < 0 ? a.j0 : a.j1 + len); }   /* a dead-end nook */
    for (const q of M.rooms) carve(q.ci - 1, q.cj - 1, q.ci + 1, q.cj + 1);
    M.start = [M.rooms[0].x, M.rooms[0].z];
    draw(band, r); M.on = true; root.visible = true; flow(M.start[0], M.start[1]); goalAt = -1; return M;
  }
  function draw(band, r) {
    const [fc, wc, cc] = PAL[band % PAL.length]; capM.color.setHex(cc); wallM.color.setHex(wc).multiplyScalar(0.62); rubbleM.color.setHex(cc);
    let nt = 0, nw = 0, nf = 0, nr = 0; const base = new T.Color(fc);
    for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
      const x = cx(i), z = cz(j);
      if (open[idx(i, j)]) { if (nt < 1100) { O.position.set(x, -0.15, z); O.rotation.set(0, 0, 0); O.scale.set(1, 1, 1); O.updateMatrix(); tiles.setMatrixAt(nt, O.matrix); const s = 0.8 + r() * 0.3; C.copy(base).multiplyScalar(s); if (r() < 0.07) C.lerp(new T.Color(0x3d5a4a), 0.45); tiles.setColorAt(nt++, C); }
        if (nr < 90 && r() < 0.035 && (!isOpen(i - 1, j) || !isOpen(i + 1, j) || !isOpen(i, j - 1))) { O.position.set(x + (r() - 0.5) * 0.5, 0.07, z + (r() - 0.5) * 0.5); O.rotation.set(r() * 3, r() * 3, 0); const s = 0.6 + r() * 1.1; O.scale.set(s, s * 0.7, s); O.updateMatrix(); rubble.setMatrixAt(nr++, O.matrix); }
        continue; }
      let near = false; for (let a = -1; a <= 1 && !near; a++) for (let b = -1; b <= 1; b++) if (isOpen(i + a, j + b)) { near = true; break; } if (!near || nw >= 900) continue;
      const low = isOpen(i, j - 1) || isOpen(i - 1, j - 1) || isOpen(i + 1, j - 1), h = low ? 0.55 : 2.1;   /* a wall between the camera and the floor is kept low, so it hides nothing */
      O.rotation.set(0, 0, 0); O.position.set(x, h / 2 - 0.2, z); O.scale.set(1, h, 1); O.updateMatrix(); walls.setMatrixAt(nw, O.matrix); O.position.set(x, h - 0.2 + 0.06, z); O.scale.set(1, 1, 1); O.updateMatrix(); caps.setMatrixAt(nw++, O.matrix);
      if (!low && isOpen(i, j + 1) && nf < 60 && (i * 7 + j * 3) % 4 === 0) { O.position.set(x, 1.5, z + 0.62); O.scale.set(1, 1.5, 1); O.updateMatrix(); torches.setMatrixAt(nf, O.matrix); O.position.set(x, 1.22, z + 0.56); O.scale.set(1, 1, 1); O.updateMatrix(); brackets.setMatrixAt(nf++, O.matrix); }
    }
    for (const [m, n] of [[tiles, nt], [walls, nw], [caps, nw], [torches, nf], [brackets, nf], [rubble, nr]]) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); }
    rings.forEach((o, k) => { const q = M.rooms[k]; o.visible = !!q; if (q) o.position.set(q.x, 0.012, q.z); });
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
    while (h < n) { const c = queue[h++], a = c % W, b = (c / W) | 0, v = f[c] + 1; if (a > 0 && open[c - 1] && f[c - 1] < 0) { f[c - 1] = v; queue[n++] = c - 1; } if (a < W - 1 && open[c + 1] && f[c + 1] < 0) { f[c + 1] = v; queue[n++] = c + 1; } if (b > 0 && open[c - W] && f[c - W] < 0) { f[c - W] = v; queue[n++] = c - W; } if (b < D - 1 && open[c + W] && f[c + W] < 0) { f[c + W] = v; queue[n++] = c + W; } } }
  let heroAt = -1, goalAt = -1; function flow(x, z) { const c = idx(ci(x), cj(z)); if (c === heroAt || !isOpen(ci(x), cj(z))) return; heroAt = c; flood(field, ci(x), cj(z)); }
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
  const anyF = new Int16Array(N); let anyAt = -1; M.pathTo = (x, z, tx, tz) => { const c = idx(ci(tx), cj(tz)); if (c !== anyAt) { anyAt = c; flood(anyF, ci(tx), cj(tz)); } return next(anyF, x, z); };   /* the next square on the way to any spot */
  return M;
}
