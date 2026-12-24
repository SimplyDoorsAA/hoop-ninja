/* The wilds: open country instead of dungeon floors. Each stretch is a string of clearings joined by winding trails through
   dark woodland, with a camp where it begins, a side trail to a hidden glade, and standing stones where a guardian waits.
   Like maps.js it is a grid of squares, open or shut, and it answers the same questions (is this spot blocked, which way
   to the hero, can these two see each other), so the rest of the game does not care which of the two it is walking on.
   Everything seen here is made in code: the painted ground, the trees, grass, ferns, rocks, the camp and the sky. */
export function makeWilds(T, scene) {
  const W = 104, D = 76, N = W * D, open = new Uint8Array(N), kind = new Uint8Array(N), keep = new Uint8Array(N), field = new Int16Array(N), goalF = new Int16Array(N), anyF = new Int16Array(N), queue = new Int32Array(N);   /* open: 0 woods, 1 ground, 2 ground with something solid on it. kind: 1 clearing, 2 trail, 3 camp. keep: the walked line, where nothing solid may stand */
  const M = { on: false, wild: true, W, D, rooms: [], start: [0, 0], floor: 0, name: '', nook: null, arena: false };
  const idx = (i, j) => i + j * W, ci = x => Math.floor(x + W / 2), cj = z => Math.floor(z + D / 2), cx = i => i - W / 2 + 0.5, cz = j => j - D / 2 + 0.5;
  const isOpen = (i, j) => i >= 0 && j >= 0 && i < W && j < D && open[idx(i, j)] === 1;
  /* the lands: each has its own ground, trees, sky and light. A new one after every guardian. mix: how many of its trees are pines, broadleaf, bare */
  const LANDS = [
    { name: 'The Ashen Moor', grass: 0x56603c, dirt: 0x66523c, woods: 0x1e2619, crown: 0x2c4a34, trunk: 0x4a382a, rock: 0x7a7e80, sky: [0x0b1422, 0x3a5068], fog: 0x202f3c, sun: 0x9fc4e6, sunK: 1.7, amb: 0.95, mix: [0.7, 0.1, 0.2], tuft: 0x7c8c4c, fly: 0xfff0a0, glow: 0 },
    { name: 'Gallowmere Fen', grass: 0x405a46, dirt: 0x453e32, woods: 0x141f1a, crown: 0x24483e, trunk: 0x30281f, rock: 0x566662, sky: [0x07130f, 0x2a4c42], fog: 0x17342d, sun: 0x8fe0c0, sunK: 1.45, amb: 0.9, mix: [0.2, 0.3, 0.5], tuft: 0x5a8a66, fly: 0x9fffd0, glow: 0x6fffc0 },
    { name: 'The Cinder Reach', grass: 0x6a503c, dirt: 0x42322a, woods: 0x201512, crown: 0x4a281c, trunk: 0x1c1512, rock: 0x48423e, sky: [0x160a08, 0x74321a], fog: 0x3c1e14, sun: 0xffa060, sunK: 1.75, amb: 0.85, mix: [0.1, 0.1, 0.8], tuft: 0x8a6642, fly: 0xff9a40, glow: 0 },
    { name: 'Hoarfrost Barrens', grass: 0xa4b4be, dirt: 0x76848f, woods: 0x52606c, crown: 0x6a8692, trunk: 0x34363a, rock: 0xc0d0dc, sky: [0x101a2a, 0x86a2bc], fog: 0x5e748c, sun: 0xcfe4ff, sunK: 1.9, amb: 1.05, mix: [0.75, 0, 0.25], tuft: 0xdcecf4, fly: 0xe8f6ff, glow: 0 },
    { name: 'The Withered Orchard', grass: 0x666634, dirt: 0x624c34, woods: 0x261f14, crown: 0x8a5c22, trunk: 0x35281e, rock: 0x847e70, sky: [0x1a1408, 0x94723a], fog: 0x3e341a, sun: 0xffd890, sunK: 1.75, amb: 0.95, mix: [0.05, 0.75, 0.2], tuft: 0x9a9a48, fly: 0xffe08a, glow: 0 },
    { name: 'Nightbloom Vale', grass: 0x3a4664, dirt: 0x3e3850, woods: 0x16142e, crown: 0x363470, trunk: 0x241e30, rock: 0x62628a, sky: [0x080618, 0x40327a], fog: 0x1e1c40, sun: 0xb8a8ff, sunK: 1.55, amb: 0.95, mix: [0.3, 0.6, 0.1], tuft: 0x7a6ab8, fly: 0xd0b8ff, glow: 0xc08aff }];
  const root = new T.Group(); root.visible = false; scene.add(root);

  /* ---- a window through whatever stands between the camera and the hero, so the hero is never hidden ---- */
  const HOLE = { uHero: { value: new T.Vector3() }, uHoleR: { value: 1 } };
  const hole = (mat, near = '1.3') => { mat.onBeforeCompile = sh => { sh.uniforms.uHero = HOLE.uHero; sh.uniforms.uHoleR = HOLE.uHoleR;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 wpH = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwpH = instanceMatrix * wpH;\n#endif\nvWp = (modelMatrix * wpH).xyz; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform vec3 uHero; uniform float uHoleR;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n{ vec3 a = cameraPosition, b = uHero - a; float t = dot(vWp - a, b) / dot(b, b); if (t > 0.0 && t < 0.94) { float d = length(vWp - (a + b * t)), n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); if (d < uHoleR * (0.88 + 0.12 * n)) discard; } if (distance(vWp, a) < ' + near + ' + 0.5 * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453)) discard; }'); }; return mat; };
  M.hole = (x, y, z, r) => { HOLE.uHero.value.set(x, y, z); HOLE.uHoleR.value = r; };

  /* ---- pictures painted in code ---- */
  const canvas = (s, fn) => { const c = document.createElement('canvas'); c.width = c.height = s; fn(c.getContext('2d'), s); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const rnd = (() => { let a = 1234567; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; })();
  const soilTex = canvas(256, (g, s) => { g.fillStyle = '#c9c9c9'; g.fillRect(0, 0, s, s); for (let k = 0; k < 2600; k++) { const v = 150 + rnd() * 105 | 0; g.fillStyle = `rgba(${v},${v},${v},${0.25 + rnd() * 0.5})`; const r = 0.6 + rnd() * 2.6; g.beginPath(); g.ellipse(rnd() * s, rnd() * s, r, r * (0.5 + rnd()), rnd() * 3, 0, 7); g.fill(); } for (let k = 0; k < 900; k++) { const v = 110 + rnd() * 130 | 0; g.strokeStyle = `rgba(${v},${v},${v},0.55)`; g.lineWidth = 1; const x = rnd() * s, y = rnd() * s, a = -1.57 + (rnd() - 0.5) * 1.2, l = 3 + rnd() * 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } });
  const barkTex = canvas(128, (g, s) => { g.fillStyle = '#b8b8b8'; g.fillRect(0, 0, s, s); for (let k = 0; k < 260; k++) { const v = 70 + rnd() * 170 | 0; g.strokeStyle = `rgba(${v},${v},${v},0.7)`; g.lineWidth = 1 + rnd() * 2.5; const x = rnd() * s, y = rnd() * s; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + (rnd() - 0.5) * 8, y + 12, x + (rnd() - 0.5) * 8, y + 24, x + (rnd() - 0.5) * 6, y + 30 + rnd() * 30); g.stroke(); } });
  const leafTex = canvas(128, (g, s) => { g.fillStyle = '#9c9c9c'; g.fillRect(0, 0, s, s); for (let k = 0; k < 1500; k++) { const v = 90 + rnd() * 165 | 0; g.fillStyle = `rgba(${v},${v},${v},0.8)`; const x = rnd() * s, y = rnd() * s, a = rnd() * 6.3, l = 2 + rnd() * 5; g.beginPath(); g.ellipse(x, y, l, l * 0.35, a, 0, 7); g.fill(); } });
  const bladeTex = canvas(128, (g, s) => { g.clearRect(0, 0, s, s); for (let k = 0; k < 26; k++) { const x = 10 + rnd() * (s - 20), h = s * (0.45 + rnd() * 0.5), lean = (rnd() - 0.5) * 34, w = 3 + rnd() * 3.5, v = 150 + rnd() * 105 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(x - w, s); g.quadraticCurveTo(x - w * 0.4 + lean * 0.4, s - h * 0.6, x + lean, s - h); g.quadraticCurveTo(x + w * 0.6 + lean * 0.4, s - h * 0.6, x + w, s); g.fill(); } });
  const fernTex = canvas(128, (g, s) => { g.clearRect(0, 0, s, s); for (let f = 0; f < 5; f++) { const a = (f - 2) * 0.42, len = s * (0.82 - Math.abs(f - 2) * 0.1); g.save(); g.translate(s / 2, s - 2); g.rotate(a); for (let k = 0; k < 16; k++) { const y = -len * k / 16, w = (1 - k / 16) * 15 + 2, v = 130 + rnd() * 110 | 0; g.fillStyle = `rgb(${v},${v},${v})`; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * w * 0.55, y - 3, w * 0.6, 2.4, sd * -0.5, 0, 7); g.fill(); } } g.fillStyle = '#909090'; g.fillRect(-0.8, -len, 1.6, len); g.restore(); } });
  const clothTex = canvas(128, (g, s) => { g.fillStyle = '#d0d0d0'; g.fillRect(0, 0, s, s); for (let y = 0; y < s; y += 2) { const v = 170 + rnd() * 70 | 0; g.fillStyle = `rgba(${v},${v},${v},0.5)`; g.fillRect(0, y, s, 1); } for (let x = 0; x < s; x += 16) { g.fillStyle = 'rgba(60,60,60,0.35)'; g.fillRect(x, 0, 1.5, s); } for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(90,90,90,0.5)'; g.fillRect(rnd() * s, rnd() * s, 10 + rnd() * 12, 8 + rnd() * 10); } });
  const runeTex = canvas(128, (g, s) => { g.fillStyle = '#000'; g.fillRect(0, 0, s, s); g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; g.shadowColor = '#fff'; g.shadowBlur = 8; const L = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]); g.stroke(); }; L(64, 12, 64, 50); L(44, 30, 64, 12, 84, 30); g.beginPath(); g.arc(64, 68, 14, 0, 7); g.stroke(); L(64, 84, 64, 116); L(46, 100, 82, 100); }); runeTex.wrapS = runeTex.wrapT = T.ClampToEdgeWrapping;
  const dotTex = canvas(32, (g, s) => { const q = g.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(0.35, 'rgba(255,255,255,0.6)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
  const std = (c, r = 0.95, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: r, ...o });

  /* ---- shapes built in code. Each corner of a shape remembers which part it belongs to and how light it is, so one shape can be painted afresh for every land ---- */
  const hsh = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const flat = g => g.index ? g.toNonIndexed() : g;
  const part = (geo, p, shade) => { const g = flat(geo), n = g.attributes.position.count, a = new Float32Array(n * 2); for (let k = 0; k < n; k++) { a[k * 2] = p; a[k * 2 + 1] = typeof shade === 'function' ? shade(g.attributes.position.getX(k), g.attributes.position.getY(k), g.attributes.position.getZ(k)) : shade; } g.setAttribute('part', new T.BufferAttribute(a, 2)); return g; };
  const merge = list => { const out = new T.BufferGeometry(), n = list.reduce((s, g) => s + g.attributes.position.count, 0); for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['part', 2]]) { const arr = new Float32Array(n * size); let o = 0; for (const g of list) { arr.set(g.attributes[name].array, o); o += g.attributes.position.count * size; } out.setAttribute(name, new T.BufferAttribute(arr, size)); } out.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3)); return out; };
  const warp = (geo, fn) => { const g = flat(geo), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const v = fn(p.getX(k), p.getY(k), p.getZ(k)); p.setXYZ(k, v[0], v[1], v[2]); } g.computeVertexNormals(); return g; };
  const paint = (geo, cols) => { const a = geo.attributes.part, c = geo.attributes.color; for (let k = 0; k < a.count; k++) { const q = cols[a.getX(k)], s = a.getY(k); c.setXYZ(k, q.r * s, q.g * s, q.b * s); } c.needsUpdate = true; };
  const cyl = (r0, r1, h, seg, x = 0, y = 0, z = 0, rz = 0, ry = 0) => { const g = new T.CylinderGeometry(r0, r1, h, seg, 1); g.translate(0, h / 2, 0); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };
  /* a pine, one unit tall: a bare trunk, then ragged skirts of needles that droop at the rim */
  const skirt = k => { const r = 0.25 - k * 0.048, h = 0.3 - k * 0.02, y0 = 0.4 + k * 0.155; return part(warp(new T.ConeGeometry(r, h, 9, 1).translate(0, h / 2, 0).rotateY(k * 0.7), (x, y, z) => { const rr = Math.hypot(x, z); if (rr < r * 0.5) return [x, y + y0 + (y < 0.01 ? 0.04 : 0), z]; const a = Math.round(Math.atan2(z, x) * 9 / 6.2832), w = 0.78 + 0.5 * hsh(a, k, 3); return [x * w, y0 - 0.05 * hsh(a, k, 7) - 0.02, z * w]; }), 1, (x, y) => 0.5 + 1.9 * Math.max(0, y - y0) + 0.25 * hsh(x * 40, y * 40, 2)); };
  const pineG = merge([part(cyl(0.022, 0.05, 1, 7), 0, (x, y) => 0.75 + 0.5 * hsh(x * 9, y * 5, 1)), skirt(0), skirt(1), skirt(2), skirt(3)]);
  /* a broadleaf tree: a forked trunk under a lumpy crown */
  const leafG = merge([part(cyl(0.035, 0.06, 0.55, 7), 0, (x, y) => 0.75 + 0.5 * hsh(x * 9, y * 5, 1)), part(cyl(0.018, 0.032, 0.34, 5, 0, 0.45, 0, 0.7), 0, 0.9), part(cyl(0.018, 0.032, 0.34, 5, 0, 0.45, 0, -0.6, 1.2), 0, 0.9),
    ...[[0, 0.78, 0, 0.24], [0.17, 0.68, 0.05, 0.17], [-0.16, 0.7, -0.06, 0.18], [0.03, 0.66, 0.17, 0.16], [-0.04, 0.68, -0.17, 0.16], [0.02, 0.92, 0.02, 0.15]].map(([x, y, z, r], k) => part(warp(new T.IcosahedronGeometry(r, 1), (a, b, c) => { const w = 0.82 + 0.4 * hsh(Math.round(a * 30), Math.round(b * 30), Math.round(c * 30) + k); return [a * w + x, b * w * 0.85 + y, c * w + z]; }), 1, (a, b) => 0.55 + 1.5 * Math.max(0, b - 0.55) + 0.3 * hsh(a * 50, b * 50, k)))]);
  /* a bare tree: a crooked trunk and a few reaching boughs */
  const deadG = merge([part(cyl(0.02, 0.055, 0.8, 7), 0, (x, y) => 0.7 + 0.5 * hsh(x * 9, y * 5, 1)), ...[[0.42, 0.9, 0.3, 0], [0.5, -0.8, 0.34, 1.3], [0.6, 0.7, 0.26, 2.6], [0.68, -0.6, 0.24, 4], [0.76, 0.45, 0.22, 5.2], [0.55, 1.2, 0.16, 3.3]].map(([y, rz, len, ry]) => part(cyl(0.006, 0.018, len, 5, 0, 0, 0, rz, ry).translate(0, y, 0), 0, 0.85))]);
  /* far back in the woods a tree is only a trunk and two cones */
  const farG = merge([part(cyl(0.03, 0.05, 0.5, 5), 0, 0.8), part(new T.ConeGeometry(0.24, 0.5, 6, 1).translate(0, 0.55, 0), 1, 0.6), part(new T.ConeGeometry(0.17, 0.42, 6, 1).translate(0, 0.82, 0), 1, 0.85)]);
  const rockG = merge([part(warp(new T.IcosahedronGeometry(0.5, 1), (x, y, z) => { const w = 0.72 + 0.5 * hsh(Math.round(x * 20), Math.round(y * 20), Math.round(z * 20)); return [x * w, y * w * 0.8, z * w]; }), 2, (x, y, z) => 0.6 + 0.5 * hsh(x * 30, y * 30, z * 30) + (y > 0.18 ? 0.25 : 0))]);
  const stoneG = merge([part(warp(new T.BoxGeometry(0.9, 1, 0.5, 2, 5, 1).translate(0, 0.5, 0), (x, y, z) => { const t = 1 - 0.3 * y * y, q = hsh(Math.round(x * 10), Math.round(y * 10), Math.round(z * 10)); return [x * t + (q - 0.5) * 0.1, y + (y > 0.9 ? (q - 0.5) * 0.14 : 0), z * t + (q - 0.5) * 0.08 + 0.05 * Math.sin(y * 3)]; }), 2, (x, y, z) => 0.62 + 0.5 * hsh(x * 30, y * 30, z * 30))]);
  const cross = (w, h, n, tilt) => { const list = []; for (let k = 0; k < n; k++) { const g = new T.PlaneGeometry(w, h).toNonIndexed(); g.translate(0, h / 2, 0); if (tilt) g.rotateX(-tilt); g.rotateY(k * Math.PI / n + (tilt ? k * 1.1 : 0)); const nm = g.attributes.normal; for (let q = 0; q < nm.count; q++) nm.setXYZ(q, 0, 1, 0); list.push(g); const b = g.clone(), bp = b.attributes.position, bu = b.attributes.uv; for (let q = 0; q < 6; q += 3) { const x = bp.getX(q + 1), y = bp.getY(q + 1), z = bp.getZ(q + 1), u = bu.getX(q + 1), v = bu.getY(q + 1); bp.setXYZ(q + 1, bp.getX(q + 2), bp.getY(q + 2), bp.getZ(q + 2)); bu.setXY(q + 1, bu.getX(q + 2), bu.getY(q + 2)); bp.setXYZ(q + 2, x, y, z); bu.setXY(q + 2, u, v); } list.push(b); } const out = new T.BufferGeometry(), cnt = list.length * 6;   /* each blade is drawn from both sides and always lit from above */ for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) { const arr = new Float32Array(cnt * size); list.forEach((g, k) => arr.set(g.attributes[name].array, k * 6 * size)); out.setAttribute(name, new T.BufferAttribute(arr, size)); } return out; };

  const inst = (geo, mat, n, cast) => { const m = new T.InstancedMesh(geo, mat, n); m.castShadow = !!cast; m.frustumCulled = false; root.add(m); m.n = 0; m.max = n; return m; };
  /* the ground: one sheet, a corner at every grid corner, painted by what lies there; it rises and roughens under the trees */
  const gGeo = new T.PlaneGeometry(W, D, W, D); gGeo.rotateX(-Math.PI / 2); gGeo.setAttribute('color', new T.BufferAttribute(new Float32Array((W + 1) * (D + 1) * 3), 3));
  { const t = soilTex.clone(); t.repeat.set(W / 3, D / 3); t.needsUpdate = true; const ground = new T.Mesh(gGeo, std(0xffffff, 1, { vertexColors: true, map: t })); ground.receiveShadow = true; root.add(ground); }
  { const far = new T.Mesh(new T.PlaneGeometry(700, 700), new T.MeshBasicMaterial({ color: 0x0a0e0c, fog: true })); far.rotation.x = -Math.PI / 2; far.position.y = -0.4; root.add(far); M.farM = far.material; }
  const treeM = hole(std(0xffffff, 1, { vertexColors: true, map: leafTex }), '3.2'), barkM = hole(std(0xffffff, 1, { vertexColors: true, map: barkTex }), '3.2');
  const pines = inst(pineG, treeM, 1500), leafs = inst(leafG, treeM, 1100), deads = inst(deadG, barkM, 1100), fars = inst(farG, treeM, 1700);
  const rocks = inst(rockG, hole(std(0xffffff, 0.95, { vertexColors: true, map: soilTex })), 800, true), stones = inst(stoneG, hole(std(0xffffff, 0.9, { vertexColors: true, map: soilTex })), 70, true);
  const tufts = inst(cross(0.55, 0.42, 2), std(0xffffff, 1, { map: bladeTex, alphaTest: 0.5, depthWrite: false }), 9000), ferns = inst(cross(0.9, 0.62, 3, 0.5), hole(std(0xffffff, 1, { map: fernTex, alphaTest: 0.5 })), 2200);
  tufts.renderOrder = 1;   /* grass is drawn last and never covers what is painted on the ground: warning rings always show through it */
  const shrooms = inst(new T.SphereGeometry(0.09, 7, 4, 0, 6.3, 0, 1.6), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), 260);
  const peaks = inst(new T.ConeGeometry(1, 1, 5), new T.MeshBasicMaterial({ color: 0x0c141c, fog: true }), 40);
  /* the sky: a dome shaded from the horizon up, stars, and a pale moon with a halo */
  const skyG = new T.SphereGeometry(300, 24, 12); skyG.setAttribute('color', new T.BufferAttribute(new Float32Array(skyG.attributes.position.count * 3), 3));
  const sky = new T.Group(); root.add(sky); { const dome = new T.Mesh(skyG, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false })); dome.renderOrder = -10; sky.add(dome);
    const sp = new Float32Array(900 * 3); for (let k = 0; k < 900; k++) { const a = rnd() * 6.283, e = Math.asin(0.06 + rnd() * 0.94); sp[k * 3] = Math.cos(a) * Math.cos(e) * 280; sp[k * 3 + 1] = Math.sin(e) * 280; sp[k * 3 + 2] = Math.sin(a) * Math.cos(e) * 280; } const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); const stars = new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: 1.7, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8, depthWrite: false })); stars.renderOrder = -9; stars.frustumCulled = false; sky.add(stars); M.stars = stars;
    const moonM = new T.Mesh(new T.CircleGeometry(12, 32), new T.MeshBasicMaterial({ color: 0xe8f0ff, fog: false, toneMapped: false, depthWrite: false })), halo = new T.Mesh(new T.CircleGeometry(40, 32), new T.MeshBasicMaterial({ color: 0xe8f0ff, fog: false, transparent: true, opacity: 0.1, depthWrite: false })); for (const o of [halo, moonM]) { o.position.set(-110, 150, -200); o.lookAt(0, 0, 0); o.renderOrder = -8; sky.add(o); } M.moonM = moonM; M.halo = halo; }
  /* motes of light drifting over the open ground */
  const flyG = new T.BufferGeometry(); flyG.setAttribute('position', new T.BufferAttribute(new Float32Array(320 * 3), 3)); const flies = new T.Points(flyG, new T.PointsMaterial({ color: 0xfff0a0, size: 0.16, map: dotTex, transparent: true, blending: T.AdditiveBlending, opacity: 0.9, depthWrite: false, toneMapped: false })); flies.frustumCulled = false; root.add(flies);

  /* ---- the camp: a fire with seats, two tents, crates and bedrolls, a banner, and the waystone ---- */
  const camp = new T.Group(); root.add(camp); const SOLID = [];   /* [x, z, r] of the things in it that cannot be walked through */
  const fireL = new T.PointLight(0xff8a3a, 0, 20, 1.5); fireL.position.y = 1.1; camp.add(fireL);
  const flameM = new T.MeshBasicMaterial({ color: 0xffa040, toneMapped: false }), flames = [0, 1, 2, 3].map(k => { const f = new T.Mesh(new T.ConeGeometry(0.2 - k * 0.035, 0.6 + k * 0.22, 6), k === 3 ? new T.MeshBasicMaterial({ color: 0xfff0b0, toneMapped: false }) : flameM); f.position.set((k - 1.5) * 0.1, 0.42 + k * 0.07, (k % 2) * 0.1 - 0.05); camp.add(f); return f; });
  { const add = (g, m, x, y, z, ry = 0, sh = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = sh; o.receiveShadow = true; camp.add(o); return o; };
    const logM = hole(std(0x5a4030, 1, { map: barkTex })), ironM = hole(std(0x2a2c30, 0.6, { metalness: 0.5 })), stoneM = std(0x6c7074, 0.95, { map: soilTex }), plainRock = new T.DodecahedronGeometry(0.5);
    for (let k = 0; k < 6; k++) { const l = add(new T.CylinderGeometry(0.06, 0.07, 0.95, 6), logM, 0, 0.2, 0, 0, false); l.rotation.set(Math.PI / 2 - 0.55, k * 1.05, 0); } for (let k = 0; k < 11; k++) add(plainRock, stoneM, Math.sin(k * 0.571) * 0.7, 0.06, Math.cos(k * 0.571) * 0.7, k, false).scale.set(0.36, 0.3, 0.36);
    for (const [x, z, ry] of [[1.7, 1.3, 0.9], [0.4, -1.9, 1.5]]) { const l = add(new T.CylinderGeometry(0.2, 0.22, 1.7, 9), logM, x, 0.2, z, ry); l.rotation.z = Math.PI / 2; }   /* logs to sit on */
    { const a = add(new T.CylinderGeometry(0.03, 0.03, 1.5, 5), ironM, -0.75, 0.75, 0, 0, false), b = add(new T.CylinderGeometry(0.03, 0.03, 1.5, 5), ironM, 0.75, 0.75, 0, 0, false), c = add(new T.CylinderGeometry(0.02, 0.02, 1.6, 5), ironM, 0, 1.46, 0, 0, false); c.rotation.z = Math.PI / 2; const pot = add(new T.SphereGeometry(0.2, 10, 7, 0, 6.3, 1.2, 2), ironM, 0, 1.1, 0); pot.rotation.x = Math.PI; }   /* a pot over the fire */
    const cloth = [0x7a3028, 0x3c5064]; [[-3.9, -2.4, 1.15], [-4.2, 2.3, 1.95]].forEach(([x, z, ry], k) => { const tm = hole(std(cloth[k], 0.95, { map: clothTex, side: T.DoubleSide })), g = new T.CylinderGeometry(1.35, 1.35, 3, 3, 1); g.rotateZ(Math.PI / 2); g.rotateX(Math.PI / 6 + Math.PI); g.translate(0, 0.675, 0); add(g, tm, x, 0, z, ry + Math.PI / 2);
      const door = new T.Shape(); door.moveTo(-0.5, 0); door.lineTo(0, 1.15); door.lineTo(0.5, 0); const d = add(new T.ShapeGeometry(door), new T.MeshBasicMaterial({ color: 0x070505 }), x + Math.sin(ry) * 1.515, 0, z + Math.cos(ry) * 1.515, ry, false); d.receiveShadow = false;
      for (const s of [-1, 1]) add(new T.CylinderGeometry(0.035, 0.035, 2.3, 5), logM, x + Math.sin(ry) * 1.52 * s, 1.15, z + Math.cos(ry) * 1.52 * s, 0, false); SOLID.push([x, z, 1.25], [x + Math.sin(ry) * 0.9, z + Math.cos(ry) * 0.9, 0.9], [x - Math.sin(ry) * 0.9, z - Math.cos(ry) * 0.9, 0.9]);
      const roll = add(new T.CylinderGeometry(0.16, 0.16, 0.8, 8), std(k ? 0x6a5a40 : 0x4a5a44, 1, { map: clothTex }), x + Math.sin(ry) * 2.3 + 0.5, 0.16, z + Math.cos(ry) * 2.3, ry + 0.4, false); roll.rotation.z = Math.PI / 2; });
    const crateM = hole(std(0x7a5a3a, 0.9, { map: barkTex })); [[-2.0, -4.3, 0.2, 0.8], [-2.9, -4.5, 0.9, 0.62], [-2.3, -4.35, 0.5, 0.5]].forEach(([x, z, ry, s], k) => { add(new T.BoxGeometry(s, s, s), crateM, x, k === 2 ? 0.8 + 0.25 : s / 2, z, ry); if (k < 2) SOLID.push([x, z, 0.6]); });
    { add(new T.CylinderGeometry(0.3, 0.26, 0.8, 10), crateM, -1.0, 0.4, 4.2); SOLID.push([-1.0, 4.2, 0.5]); for (const y of [0.2, 0.62]) add(new T.CylinderGeometry(0.31, 0.31, 0.05, 10), ironM, -1.0, y, 4.2, 0, false); }
    { add(new T.CylinderGeometry(0.045, 0.055, 3.6, 6), logM, -2.2, 1.8, 3.9); const fg = new T.PlaneGeometry(0.9, 1.5, 3, 4); fg.translate(0.5, 0, 0); const fl = add(fg, std(0x8a2a22, 0.95, { map: clothTex, side: T.DoubleSide }), -2.2, 2.7, 3.9, 0, false); M.flag = fl; SOLID.push([-2.2, 3.9, 0.4]); }
    const way = add(new T.BoxGeometry(0.9, 1, 0.55).translate(0, 0.5, 0), hole(std(0x6c7884, 0.85, { map: soilTex })), -0.9, 0, -4.1, 0.35); way.scale.set(1.25, 2.9, 1.5); SOLID.push([-0.9, -4.1, 0.75]);
    const rm = new T.MeshBasicMaterial({ color: 0x8fe8ff, map: runeTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), rp = add(new T.PlaneGeometry(0.75, 1.7), rm, -0.9 + Math.sin(0.35) * 0.43, 1.45, -4.1 + Math.cos(0.35) * 0.43, 0.35, false); rp.receiveShadow = false; M.runeM = rm;
    M.rune = add(new T.OctahedronGeometry(0.16), hole(new T.MeshBasicMaterial({ color: 0x8fe8ff, toneMapped: false }), '4.5'), -0.9, 3.3, -4.1, 0, false); SOLID.push([0, 0, 0.75], [1.7, 1.3, 0.7], [0.4, -1.9, 0.7]); }
  const O = new T.Object3D(), C = new T.Color(), C2 = new T.Color();
  const put = (m, x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, col, rx = 0) => { if (m.n >= m.max) return false; O.position.set(x, y, z); O.rotation.set(rx, ry, 0); O.scale.set(sx, sy, sz); O.updateMatrix(); m.setMatrixAt(m.n, O.matrix); if (col) m.setColorAt(m.n, col); m.n++; return true; };
  let heroAt = -1, goalAt = -1, anyAt = -1, land = LANDS[0], lights = null;
  M.lights = o => { lights = o; };   /* the page hands over its sky colour, fog, moonlight and ambient light, so the wilds can set the mood and give them back */
  function rng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const disc = (x, z, rad, k, kp) => { for (let j = cj(z - rad); j <= cj(z + rad); j++) for (let i = ci(x - rad); i <= ci(x + rad); i++) if (i > 1 && j > 1 && i < W - 2 && j < D - 2 && (cx(i) - x) ** 2 + (cz(j) - z) ** 2 <= rad * rad) { const c = idx(i, j); open[c] = 1; if (!kind[c] || k === 3) kind[c] = k; if (kp) keep[c] = 1; } };
  const trail = (ax, az, bx, bz, r, wide) => { const len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / 0.7), px = -(bz - az) / len, pz = (bx - ax) / len, amp = Math.min(5, len * 0.16) * (r() < 0.5 ? 1 : -1), ph = r() * 2; for (let k = 0; k <= n; k++) { const t = k / n, w = Math.sin(t * Math.PI) * (Math.sin(t * Math.PI * 2 + ph) * amp); disc(ax + (bx - ax) * t + px * w, az + (bz - az) * t + pz * w, wide, 2, true); } };
  function blob(q, r, k) { const lobes = 3 + Math.floor(r() * 3), ph = r() * 6.3; for (let j = cj(q.z - q.rad - 2); j <= cj(q.z + q.rad + 2); j++) for (let i = ci(q.x - q.rad - 2); i <= ci(q.x + q.rad + 2); i++) { if (i < 2 || j < 2 || i > W - 3 || j > D - 3) continue; const dx = cx(i) - q.x, dz = cz(j) - q.z, an = Math.atan2(dz, dx), lim = q.rad * (1 + 0.16 * Math.sin(an * lobes + ph) + 0.08 * Math.sin(an * 2 - ph)); if (dx * dx + dz * dz < lim * lim) { const c = idx(i, j); open[c] = 1; kind[c] = k; } } }
  const room = (x, z, rad) => { const i0 = Math.max(2, ci(x - rad)), i1 = Math.min(W - 3, ci(x + rad)), j0 = Math.max(2, cj(z - rad)), j1 = Math.min(D - 3, cj(z + rad)); return { i0, j0, i1, j1, x, z, rad, ci: ci(x), cj: cj(z), shape: 5 }; };
  const wipe = () => { open.fill(0); kind.fill(0); keep.fill(0); };

  function build(floor, count, band) {
    const r = rng(floor * 7919 + 13), n = Math.max(2, Math.min(6, count)); band = ((band % LANDS.length) + LANDS.length) % LANDS.length; land = LANDS[band]; wipe(); M.rooms = []; M.floor = floor; M.name = land.name; M.place = band; M.arena = false;
    /* the clearings run across the land from one side to the other, drifting up and down as they go */
    const flip = r() < 0.5 ? 1 : -1, x0 = -W / 2 + 13, step = (W - 28) / (n - 1); let z = (r() - 0.5) * 20;
    for (let k = 0; k < n; k++) { const rad = k === 0 ? 7.5 : k === n - 1 ? 9 : 7 + r() * 2.5; if (k) z = Math.max(-D / 2 + 14, Math.min(D / 2 - 14, z + (r() - 0.5) * 2 * Math.min(22, step * 1.1))); const q = room(flip * (x0 + step * k + (k && k < n - 1 ? (r() - 0.5) * 4 : 0)), z, rad); M.rooms.push(q); blob(q, r, k ? 1 : 3); }
    for (let k = 1; k < n; k++) trail(M.rooms[k - 1].x, M.rooms[k - 1].z, M.rooms[k].x, M.rooms[k].z, r, 2.4);
    M.nook = null; if (n > 2) { const a = M.rooms[1 + Math.floor(r() * (n - 2))], s = a.z > 0 ? -1 : 1, gx = a.x + (r() - 0.5) * 10, gz = Math.max(-D / 2 + 7, Math.min(D / 2 - 7, a.z + s * (a.rad + 9 + r() * 5))); trail(a.x, a.z, gx, gz, r, 1.7); disc(gx, gz, 3.4, 1, true); M.nook = [gx, gz]; }   /* a narrower side trail to a hidden glade */
    for (const q of M.rooms) disc(q.x, q.z, 3, kind[idx(q.ci, q.cj)], true);
    M.start = [M.rooms[0].x + flip * 2.8, M.rooms[0].z + 0.9]; disc(M.start[0], M.start[1], 1.6, 3, true);
    draw(r, flip); M.on = true; root.visible = true; mood(true); heroAt = -1; flow(M.start[0], M.start[1]); goalAt = -1; anyAt = -1; return M;
  }
  /* a guardian's ground: one wide ring of standing stones in the same land. The old hall's rules still decide where the walls are. */
  function arena(floor, band, hw, hd, posts) {
    const r = rng(floor * 7919 + 13); band = ((band % LANDS.length) + LANDS.length) % LANDS.length; land = LANDS[band]; wipe(); M.rooms = []; M.floor = floor; M.name = land.name; M.place = band; M.arena = true; M.nook = null;
    for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const x = cx(i), z = cz(j); if (Math.abs(x) < hw + 0.5 && Math.abs(z) < hd + 0.5) { open[idx(i, j)] = 1; kind[idx(i, j)] = (Math.abs(x) > hw - 1.5 || Math.abs(z) > hd - 1.5) ? 2 : 1; } }
    draw(r, 1, true);
    for (let k = 0; k < 38; k++) { const a = k / 38 * Math.PI * 2, x = Math.cos(a) * (hw + 1.1), z = Math.sin(a) * (hd + 1.1), sx = Math.max(-hw - 0.9, Math.min(hw + 0.9, x * 1.3)), sz = Math.max(-hd - 0.9, Math.min(hd + 0.9, z * 1.3)); C.setScalar(0.75 + r() * 0.4); put(stones, sx, -0.1, sz, 1 + r() * 0.5, 1.6 + r() * 1.8, 1 + r() * 0.6, r() * 3, C); }
    for (const [x, z, s] of posts) { C.setScalar(0.95); put(stones, x, -0.1, z, 1.7 * s, 2.2 + 1.6 * s, 2.4 * s, 0.3 + x, C); }
    stones.count = stones.n; stones.instanceMatrix.needsUpdate = true; if (stones.instanceColor) stones.instanceColor.needsUpdate = true;
    camp.visible = false; M.on = false; root.visible = true; mood(true); return M;
  }
  function draw(r, flip, bare) {
    const all = [pines, leafs, deads, fars, rocks, tufts, ferns, shrooms, peaks, stones]; for (const m of all) m.n = 0;
    const gC = new T.Color(land.grass), dC = new T.Color(land.dirt), wC = new T.Color(land.woods), pos = gGeo.attributes.position, col = gGeo.attributes.color;
    { const cols = [new T.Color(land.trunk), new T.Color(land.crown), new T.Color(land.rock)]; for (const g of [pineG, leafG, deadG, farG, rockG, stoneG]) paint(g, cols); }
    const near = new Uint8Array(N); { let h = 0, t = 0; near.fill(99); for (let c = 0; c < N; c++) if (open[c]) { near[c] = 0; queue[t++] = c; } while (h < t) { const c = queue[h++], a = c % W, b = (c / W) | 0, v = near[c] + 1; if (v > 12) continue; for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = a + da, j = b + db; if (i < 0 || j < 0 || i >= W || j >= D) continue; const q = idx(i, j); if (near[q] > v) { near[q] = v; queue[t++] = q; } } } }   /* how many squares from the nearest open ground */
    const cell = (i, j) => (i < 0 || j < 0 || i >= W || j >= D) ? -1 : idx(i, j), nr = (i, j) => { const c = cell(i, j); return c < 0 ? 99 : near[c]; }, hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7 + M.floor * 17.3) * 43758.5453; return s - Math.floor(s); }, rise = d => Math.min(2.6, (d - 0.5) * 0.28);
    for (let j = 0; j <= D; j++) for (let i = 0; i <= W; i++) {   /* each corner takes the blend of the four squares round it */
      let o = 0, k2 = 0, k3 = 0, dn = 0, cnt = 0; for (const [a, b] of [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]]) { const c = cell(a, b); cnt++; if (c < 0) { dn += 12; continue; } if (open[c]) { o++; if (kind[c] === 2) k2++; else if (kind[c] === 3) k3++; } dn += near[c]; }
      const v = i + j * (W + 1), n1 = hash(i, j), n2 = hash(i * 3 + 7, j * 3 + 1), n3 = 0.5 + 0.5 * Math.sin(i * 0.31 + Math.sin(j * 0.27) * 2) * Math.sin(j * 0.23 + 1), d = dn / cnt;
      C.copy(wC).multiplyScalar(0.8 + n1 * 0.5); if (o) { C2.copy(gC).multiplyScalar(0.7 + n1 * 0.3 + n3 * 0.3); if (k2 || k3) C2.lerp(dC, (k2 + k3) / o * (0.75 + n2 * 0.25)); else if (n3 < 0.2) C2.lerp(dC, 0.55); C.lerp(C2, o / 4); }
      col.setXYZ(v, C.r, C.g, C.b); pos.setY(v, o ? 0 : rise(d) * (0.5 + n1) + (d > 1 ? n2 * 0.25 : 0));
    }
    pos.needsUpdate = col.needsUpdate = true; gGeo.computeVertexNormals();
    const fC = new T.Color(land.tuft), fl = flyG.attributes.position; let nf = 0;
    for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const c = idx(i, j), x = cx(i), z = cz(j), d = near[c];
      if (!open[c]) { const gy = rise(d) * 0.6;
        if (d === 1) { for (let k = 0; k < 2; k++) if (r() < 0.55) { C.copy(fC).multiplyScalar(0.35 + r() * 0.5); put(ferns, x + (r() - 0.5) * 0.9, gy * 0.3 - 0.03, z + (r() - 0.5) * 0.9, 0.8 + r() * 0.9, 0.7 + r() * 0.8, 0.8 + r() * 0.9, r() * 6.3, C); } if (land.glow && r() < 0.16) { C.setHex(land.glow).multiplyScalar(0.6 + r() * 0.6); const mx = x + (r() - 0.5) * 0.8, mz = z + (r() - 0.5) * 0.8; for (let k = 0; k < 3; k++) put(shrooms, mx + (r() - 0.5) * 0.4, 0.12 + r() * 0.18, mz + (r() - 0.5) * 0.4, 0.6 + r() * 1.1, 0.6 + r() * 0.8, 0.6 + r() * 1.1, 0, C); } }
        if (r() < 0.07 && d <= 2) { C.setScalar(0.65 + r() * 0.5); put(rocks, x + (r() - 0.5) * 0.6, 0.12, z + (r() - 0.5) * 0.6, 0.9 + r() * 1.6, 0.7 + r() * 1.3, 0.9 + r() * 1.4, r() * 3, C); continue; }
        const p = d === 1 ? 0.5 : d <= 4 ? 0.4 : d <= 8 ? 0.26 : 0.1; if (r() > p) continue; const tx = x + (r() - 0.5) * 0.7, tz = z + (r() - 0.5) * 0.7, pick = r(), s = 6 + r() * 4.5; C.setScalar(0.62 + r() * 0.6);
        if (d > 4) { put(fars, tx, gy - 0.3, tz, s, s * (0.9 + r() * 0.3), s, r() * 6.3, C); continue; }
        if (pick < land.mix[0]) put(pines, tx, gy - 0.3, tz, s * 1.05, s * (1.05 + r() * 0.3), s * 1.05, r() * 6.3, C, (r() - 0.5) * 0.08);
        else if (pick < land.mix[0] + land.mix[1]) put(leafs, tx, gy - 0.3, tz, s * 0.95, s * (0.8 + r() * 0.2), s * 0.95, r() * 6.3, C, (r() - 0.5) * 0.08);
        else put(deads, tx, gy - 0.3, tz, s * 0.9, s * (0.75 + r() * 0.3), s * 0.9, r() * 6.3, C, (r() - 0.5) * 0.14);
        continue; }
      if (nf < 320 && r() < 0.045) { fl.setXYZ(nf++, x + r() - 0.5, 0.35 + r() * 2.1, z + r() - 0.5); }
      if (bare) { if (kind[c] === 1) for (let k = 0; k < 2; k++) if (r() < 0.6) { C.copy(fC).multiplyScalar(0.4 + r() * 0.5); put(tufts, x + (r() - 0.5), 0, z + (r() - 0.5), 0.8 + r(), 0.6 + r() * 0.9, 0.8 + r(), r() * 6.3, C); } continue; }
      const q = M.rooms.find(o => Math.hypot(x - o.x, z - o.z) < o.rad + 1), edge = nr(i + 1, j) > 0 || nr(i - 1, j) > 0 || nr(i, j + 1) > 0 || nr(i, j - 1) > 0, lone = ![[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([a, b]) => { const n = cell(i + a, j + b); return n < 0 || open[n] !== 1 || keep[n]; });
      if (kind[c] === 1 && q && !keep[c] && !edge && lone && r() < 0.03) { open[c] = 2; C.setScalar(0.75 + r() * 0.45); put(rocks, x, 0.28, z, 1.6 + r() * 0.5, 1.2 + r() * 0.9, 1.6 + r() * 0.5, r() * 3, C); continue; }   /* a boulder to fight round, never on the walked line */
      if (kind[c] !== 2) { const nT = kind[c] === 3 ? 2 : 6; for (let k = 0; k < nT; k++) if (r() < 0.62) { C.copy(fC).multiplyScalar(0.4 + r() * 0.55); put(tufts, x + (r() - 0.5), -0.02, z + (r() - 0.5), 0.7 + r() * 0.9, (edge ? 0.6 : 0.3) + r() * 0.6, 0.7 + r() * 0.9, r() * 6.3, C); } if (edge && r() < 0.3) { C.copy(fC).multiplyScalar(0.4 + r() * 0.4); put(ferns, x + (r() - 0.5), -0.03, z + (r() - 0.5), 0.7 + r() * 0.6, 0.6 + r() * 0.6, 0.7 + r() * 0.6, r() * 6.3, C); } }
      else { if (edge) for (let k = 0; k < 2; k++) if (r() < 0.6) { C.copy(fC).multiplyScalar(0.35 + r() * 0.5); put(tufts, x + (r() - 0.5), -0.02, z + (r() - 0.5), 0.7 + r() * 0.9, 0.5 + r() * 0.8, 0.7 + r() * 0.9, r() * 6.3, C); } if (r() < 0.07) { C.setScalar(0.55 + r() * 0.4); put(rocks, x + (r() - 0.5) * 0.7, 0.0, z + (r() - 0.5) * 0.7, 0.22 + r() * 0.3, 0.16 + r() * 0.2, 0.22 + r() * 0.3, r() * 3, C); } }
    }
    for (let k = nf; k < 320; k++) fl.setXYZ(k, 0, -50, 0); fl.needsUpdate = true; flies.material.color.setHex(land.fly);
    for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2 + r() * 0.1, rad = 120 + r() * 60, h = 30 + r() * 55; put(peaks, Math.cos(a) * rad, -2, Math.sin(a) * rad, 30 + r() * 40, h, 30 + r() * 40, r() * 3); }
    if (!bare) { const q = M.rooms[M.rooms.length - 1]; for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2 + 0.2, sx = q.x + Math.cos(a) * (q.rad - 1.4), sz = q.z + Math.sin(a) * (q.rad - 1.4), c = cell(ci(sx), cj(sz)); if (c < 0 || keep[c] || open[c] !== 1) continue; open[c] = 2; C.setScalar(0.8 + r() * 0.4); put(stones, cx(ci(sx)), -0.1, cz(cj(sz)), 0.9 + r() * 0.4, 1.6 + r() * 1.7, 1 + r() * 0.4, -a + Math.PI / 2, C); } }   /* the last clearing is ringed with old stones */
    for (const m of all) { m.count = m.n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    peaks.material.color.setHex(land.sky[0]).lerp(C.setHex(land.fog), 0.35); M.farM.color.setHex(land.woods).multiplyScalar(0.7);
    { const p = skyG.attributes.position, c = skyG.attributes.color, lo = new T.Color(land.sky[1]), hi = new T.Color(land.sky[0]); for (let k = 0; k < p.count; k++) { const t = Math.max(0, Math.min(1, p.getY(k) / 300 * 2.2)); C.copy(lo).lerp(hi, Math.sqrt(t)); c.setXYZ(k, C.r, C.g, C.b); } c.needsUpdate = true; M.moonM.material.color.setHex(land.sun).lerp(C.setHex(0xffffff), 0.5); M.halo.material.color.setHex(land.sun); }
    camp.visible = !bare; M.camp = null; if (!bare) { const q = M.rooms[0], s = flip > 0 ? 1 : -1; camp.position.set(q.x, 0, q.z); camp.rotation.y = flip > 0 ? 0 : Math.PI; M.camp = [q.x, q.z];
      for (const [lx, lz, rr] of SOLID) { const wx = q.x + s * lx, wz = q.z + s * lz; for (let j = cj(wz - rr); j <= cj(wz + rr); j++) for (let i = ci(wx - rr); i <= ci(wx + rr); i++) { const c = cell(i, j); if (c >= 0 && open[c] === 1 && !keep[c] && Math.hypot(cx(i) - wx, cz(j) - wz) < rr + 0.35) open[c] = 2; } } }   /* tents, crates and the waystone are solid */
  }
  /* the mood: sky, mist and moonlight belong to the land while the hero is out in it */
  let was = null;
  function mood(on) { if (!lights) return; const { scene: sc, moon, ambient, cam } = lights;
    if (on) { if (!was) was = { bg: sc.background.getHex(), fog: sc.fog.color.getHex(), n: sc.fog.near, f: sc.fog.far, mc: moon.color.getHex(), mi: moon.intensity, ai: ambient.intensity, far: cam.far };
      sc.background.setHex(land.sky[1]); sc.fog.color.setHex(land.fog); sc.fog.near = 16; sc.fog.far = 95; moon.color.setHex(land.sun); moon.intensity = land.sunK; ambient.intensity = land.amb; cam.far = 420; cam.updateProjectionMatrix(); }
    else if (was) { sc.background.setHex(was.bg); sc.fog.color.setHex(was.fog); sc.fog.near = was.n; sc.fog.far = was.f; moon.color.setHex(was.mc); moon.intensity = was.mi; ambient.intensity = was.ai; cam.far = was.far; cam.updateProjectionMatrix(); was = null; } }
  M.build = build; M.buildArena = arena;
  M.clear = () => { M.on = false; root.visible = false; fireL.intensity = 0; mood(false); };

  /* ---- what is solid ---- */
  M.blocked = (x, z, r) => { const i0 = ci(x - r), i1 = ci(x + r), j0 = cj(z - r), j1 = cj(z + r);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { if (isOpen(i, j)) continue; const nx = Math.max(i - W / 2, Math.min(x, i - W / 2 + 1)), nz = Math.max(j - D / 2, Math.min(z, j - D / 2 + 1)); if ((x - nx) ** 2 + (z - nz) ** 2 < r * r) return true; }
    return false; };
  M.move = (o, px, pz, r) => { let hit = false;
    for (let pass = 0; pass < 3; pass++) { let again = false; const i0 = ci(o.x - r), i1 = ci(o.x + r), j0 = cj(o.z - r), j1 = cj(o.z + r);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { if (isOpen(i, j)) continue; const nx = Math.max(i - W / 2, Math.min(o.x, i - W / 2 + 1)), nz = Math.max(j - D / 2, Math.min(o.z, j - D / 2 + 1)), dx = o.x - nx, dz = o.z - nz, d2 = dx * dx + dz * dz; if (d2 >= r * r) continue; hit = again = true;
        if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d + 0.001) / d; o.x += dx * k; o.z += dz * k; } else { o.x = px; o.z = pz; } }
      if (!again) break; }
    if (M.blocked(o.x, o.z, r - 0.02)) { if (!M.blocked(px, pz, r - 0.02)) { o.x = px; o.z = pz; } else { const [x, z] = M.freeNear(o.x, o.z); o.x = x; o.z = z; } }
    return hit; };
  M.freeNear = (x, z) => { let best = M.start, bd = 1e9; const i = ci(x), j = cj(z); for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) if (isOpen(i + a, j + b)) { const d = (cx(i + a) - x) ** 2 + (cz(j + b) - z) ** 2; if (d < bd) { bd = d; best = [cx(i + a), cz(j + b)]; } } return best; };
  M.sees = (ax, az, bx, bz, r = 0.3) => { const dx = bx - ax, dz = bz - az, n = Math.ceil(Math.hypot(dx, dz) / 0.35); for (let k = 1; k < n; k++) if (M.blocked(ax + dx * k / n, az + dz * k / n, r)) return false; return true; };
  /* ---- finding the way ---- */
  function flood(f, i, j) { f.fill(-1); if (!isOpen(i, j)) return; let h = 0, n = 0; f[idx(i, j)] = 0; queue[n++] = idx(i, j);
    while (h < n) { const c = queue[h++], a = c % W, b = (c / W) | 0, v = f[c] + 1; if (a > 0 && open[c - 1] === 1 && f[c - 1] < 0) { f[c - 1] = v; queue[n++] = c - 1; } if (a < W - 1 && open[c + 1] === 1 && f[c + 1] < 0) { f[c + 1] = v; queue[n++] = c + 1; } if (b > 0 && open[c - W] === 1 && f[c - W] < 0) { f[c - W] = v; queue[n++] = c - W; } if (b < D - 1 && open[c + W] === 1 && f[c + W] < 0) { f[c + W] = v; queue[n++] = c + W; } } }
  function flow(x, z) { const c = idx(ci(x), cj(z)); if (c === heroAt || !isOpen(ci(x), cj(z))) return; heroAt = c; flood(field, ci(x), cj(z)); }
  function next(f, x, z) { const i = ci(x), j = cj(z); if (!isOpen(i, j)) return M.freeNear(x, z); const v = f[idx(i, j)]; if (v <= 0) return null; let bi = i, bj = j, bv = v;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (isOpen(i + a, j + b)) { const q = f[idx(i + a, j + b)]; if (q >= 0 && q < bv) { bv = q; bi = i + a; bj = j + b; } }
    return bv < v ? [cx(bi), cz(bj)] : null; }
  M.toHero = (x, z) => next(field, x, z);
  M.toGoal = (x, z, k) => { const q = M.rooms[k]; if (!q) return null; if (goalAt !== k) { goalAt = k; flood(goalF, q.ci, q.cj); } return next(goalF, x, z); };
  M.inRoom = (x, z, k, edge = 1.2) => { const q = M.rooms[k]; return !!q && Math.hypot(x - q.x, z - q.z) < q.rad - edge; };
  M.spots = (k, hx, hz, n) => { const q = M.rooms[k], all = []; for (let i = q.i0; i <= q.i1; i++) for (let j = q.j0; j <= q.j1; j++) if (isOpen(i, j) && isOpen(i - 1, j) && isOpen(i + 1, j) && isOpen(i, j - 1) && isOpen(i, j + 1) && Math.hypot(cx(i) - q.x, cz(j) - q.z) < q.rad - 0.5) { const x = cx(i), z = cz(j); all.push([x, z, Math.hypot(x - hx, z - hz)]); }
    const out = []; for (const far of [5.5, 3.5, 2, 0]) { const c = all.filter(p => p[2] > far && !out.some(o => o[0] === p[0] && o[1] === p[1])); while (out.length < n && c.length) { const p = c.splice((Math.random() * c.length) | 0, 1)[0]; if (far === 0 || out.every(o => Math.hypot(o[0] - p[0], o[1] - p[1]) > 1.2)) out.push([p[0], p[1]]); } if (out.length >= n) break; }
    while (out.length < n) out.push([q.x + (Math.random() - 0.5), q.z + (Math.random() - 0.5)]); return out; };
  M.tick = (t, hx, hz, goal, calm) => {
    if (!root.visible) return; sky.position.set(hx, 0, hz); if (!calm) { flies.position.y = Math.sin(t * 0.7) * 0.18; flies.position.x = Math.sin(t * 0.31) * 0.25; flies.material.opacity = 0.65 + 0.3 * Math.sin(t * 2.3); M.stars.material.opacity = 0.7 + 0.1 * Math.sin(t * 1.3); }
    M.rune.rotation.y = t; M.rune.position.y = 3.3 + (calm ? 0 : Math.sin(t * 2) * 0.06); M.runeM.opacity = calm ? 0.8 : 0.65 + 0.3 * Math.sin(t * 1.7); if (!calm) M.flag.rotation.y = Math.sin(t * 1.4) * 0.25;
    if (!M.on) return; flow(hx, hz);
    const d = M.camp ? Math.hypot(hx - M.camp[0], hz - M.camp[1]) : 99; fireL.intensity = camp.visible && d < 45 ? 30 * (calm ? 1 : 1 + Math.sin(t * 11) * 0.08 + Math.sin(t * 23) * 0.04) : 0; if (!calm) flames.forEach((f, k) => { f.scale.y = 1 + Math.sin(t * (9 + k * 3) + k) * 0.2; f.rotation.y = t * (1 + k); });
  };
  M.isOpen = (x, z) => isOpen(ci(x), cj(z));
  M.pathTo = (x, z, tx, tz) => { const c = idx(ci(tx), cj(tz)); if (c !== anyAt) { anyAt = c; flood(anyF, ci(tx), cj(tz)); } return next(anyF, x, z); };
  M.guide = false;
  return M;
}
