/* Wickdelve: ground that does something. Fire that burns on where it fell, frost, charged earth, blight, tar and hallowed ground.
   Every patch belongs to someone: the hero's harm only monsters, a monster's harm only the hero, and the land's own harm whoever stands in them.
   One can tell by the edge: pale gold is the hero's, red is not safe.
   Patches act on each other. Fire on blight (or marsh gas) bursts, fire and frost put each other out, fire lights tar, lightning runs through frost.
   Everything drawn is pooled: a patch only has a picture while it is near enough to be seen. */
import { seeded } from './land.js';
const GROUND = {   /* the word over it, what it does to a monster, and to the hero */
  fire: ['Burning ground', 'Sets alight whoever stands in it.'], cold: ['Frozen ground', 'Slows whoever stands in it.'], light: ['Charged ground', 'Shocks whoever stands in it: every blow on them bites harder.'],
  chaos: ['Blighted ground', 'Poisons whoever stands in it. Fire makes it burst.'], phys: ['Thorned ground', 'Cuts whoever stands in it.'], tar: ['Tar', 'Slows whoever wades in it. Fire sets it alight, and it burns long.'], gas: ['Marsh gas', 'Does nothing until fire touches it. Then stand well back.'], holy: ['Hallowed ground', 'Your wounds close while you stand in it.'] };
/* what each land grows by itself: [what, how many in a fighting place, how wide] */
const LANDS = [['tar', 2, 1.7], ['gas', 2, 1.6], ['fire', 2, 1.15], ['cold', 2, 1.9], ['chaos', 2, 1.4], ['light', 2, 1.4]];
const KIND = ['phys', 'fire', 'cold', 'light', 'chaos', 'tar', 'gas', 'holy'], HERO = 0, FOE = 1, LAND = 2, MOST = 16, NEAR = 42, BACKIN = 45;
const COL = { phys: 0xdcae72, fire: 0xff7a2a, cold: 0x8fe0ff, light: 0xa89cff, chaos: 0x9fdc3c, tar: 0x6a5a48, gas: 0xb8c890, holy: 0xffe08a };

const CSS = { fire: '#ff9a50', cold: '#a8e8ff', light: '#c9c0ff', chaos: '#b8ee62', phys: '#eadcc4', tar: '#b09a80', gas: '#d0dca8', holy: '#ffe2a0' };
export const GROUND_PAGES = [{ name: 'Whose ground is it?', text: 'Look at the edge of a patch. A pale gold edge is yours and harms only monsters. A red edge is not safe for you.', more: [['Yours', 'left by foes that fall burning, chilled, shocked or poisoned, and by some Arts'], ['Theirs', 'laid by elites. The Arts Flare and Gale sweep it away'], ['The land\u2019s own', 'harms whoever stands in it, so lead them through it']] },
  ...Object.keys(GROUND).filter(k => k !== 'phys').map(k => ({ name: GROUND[k][0], tint: CSS[k], text: GROUND[k][1] })),
  { name: 'When patches meet', text: 'What lies on the ground acts on what lies next to it.', more: [['Fire and blight, or marsh gas', 'Flashburn: a burst of flame'], ['Fire and tar', 'the tar burns, wide and long'], ['Fire and frost', 'they put each other out. Frost under your feet saves you from flames'], ['Lightning and frost', 'your charged ground runs through your frozen ground and shocks everything on it']] }];

export function makeGroundFx(o) {
  const { T, scene, P, world, mobs, pop, spark, sfx, EL, TYPES, still, W } = o, fx = world.fx, G = { list: [] }, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2; let clock = 0, stingT = 0, mixT = 0, healT = 0;

  /* ===== the pictures ===== */
  const NOISE = `
float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float f2(vec2 p) { return n2(p) * 0.55 + n2(p * 2.1 + 7.3) * 0.3 + n2(p * 4.3 + 1.7) * 0.15; }`;
  const OUT = 1.6, flat = new T.PlaneGeometry(2, 2, 14, 14); flat.rotateX(-Math.PI / 2);   /* many small squares, so that it lies along a slope; and wider than the patch, for the light it throws around itself */
  const VS = 'varying vec2 u; varying vec2 g; void main() { u = vec2(position.x, -position.z); vec4 w = modelMatrix * vec4(position, 1.0); g = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }';
  const FS = `uniform float t, k, el, who, rad, seed, live; varying vec2 u, g;${NOISE}
vec2 cells(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 o = vec2(float(x), float(y)), q = o + vec2(h2(i + o), h2(i + o + 31.7)) - f; float d = dot(q, q); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return vec2(sqrt(a), sqrt(b)); }
void main() { vec2 p = u * ${OUT.toFixed(1)}; float r = length(p); if (r > ${OUT.toFixed(1)}) discard; vec2 w = g + seed * 3.7; float lump = (f2(w * 1.5) - 0.5) * 0.7 + (n2(w * 9.0) - 0.5) * 0.12, d = r + lump, body = 1.0 - smoothstep(0.66, 0.96, d), rim = smoothstep(0.74, 0.88, d) * (1.0 - smoothstep(0.88, 0.99, d)), fall = pow(max(0.0, 1.0 - r / ${OUT.toFixed(1)}), 2.0);
  vec3 c = vec3(0.0), e = vec3(0.0); float a = 0.0;   /* c: what covers the ground, a: how much of it is covered; e: light of its own */
  if (el < 0.5) { vec2 v = cells(w * 2.6); float s = smoothstep(0.10, 0.0, v.y - v.x); c = vec3(0.025, 0.019, 0.014) + 0.05 * s; a = body * 0.8; e = vec3(0.12, 0.02, 0.01) * s * body; }
  else if (el < 1.5) { vec2 v = cells(w * 2.3 + vec2(0.0, 0.12 * sin(t * 0.7))); float vein = smoothstep(0.16, 0.0, v.y - v.x), heat = f2(w * 1.6 - vec2(t * 0.22, t * 0.31)), hot = smoothstep(0.30, 0.78, heat), lick = smoothstep(0.52, 0.8, f2(w * 2.4 + vec2(t * 0.5, -t * 0.9)));
    c = vec3(0.010, 0.006, 0.005) + vec3(0.012, 0.007, 0.005) * v.x; a = body * 0.93; e = body * (vec3(0.52, 0.085, 0.008) * vein * (0.15 + 1.0 * hot) + vec3(0.30, 0.045, 0.004) * hot * 0.35 + vec3(0.70, 0.26, 0.05) * lick * hot * vein) + vec3(0.42, 0.10, 0.014) * rim * heat * heat * 1.3 + vec3(0.16, 0.042, 0.008) * fall * (0.8 + 0.2 * sin(t * 9.0 + seed * 5.0)); }
  else if (el < 2.5) { vec2 v = cells(w * 1.35), q = cells(w * 4.6 + 3.0); float crack = smoothstep(0.045, 0.0, v.y - v.x), fine = smoothstep(0.10, 0.0, q.y - q.x), depth = f2(w * 1.1 + 5.0), glint = pow(h2(floor(w * 17.0)), 40.0) * smoothstep(0.42, 0.05, length(fract(w * 17.0) - 0.5)) * (0.5 + 0.5 * sin(t * 3.0 + h2(floor(w * 17.0) + 3.0) * 40.0));
    float frost = smoothstep(0.45, 0.8, f2(w * 3.4)) ; c = mix(vec3(0.012, 0.035, 0.060), vec3(0.060, 0.115, 0.155), depth * 0.7 + fine * 0.25); c = mix(c, vec3(0.24, 0.31, 0.36), clamp(crack * 0.75 + frost * 0.45 * smoothstep(0.2, 0.8, d) + rim * 0.5, 0.0, 1.0)); a = body * (0.80 + 0.15 * crack); e = vec3(0.5, 0.7, 0.85) * glint * body + vec3(0.010, 0.030, 0.045) * fall; }
  else if (el < 3.5) { float n = f2(w * 2.1 + vec2(t * 0.35, 0.0)), m = f2(w * 2.1 + vec2(17.0, -t * 0.4)), j = floor(t * 9.0), bolt = smoothstep(0.022, 0.0, abs(n - m)) + 0.6 * smoothstep(0.016, 0.0, abs(f2(w * 2.7 + j * 2.7) - 0.5)) * step(0.45, h2(vec2(j, seed)));
    c = vec3(0.010, 0.010, 0.020); a = body * 0.75; e = body * (vec3(0.42, 0.34, 1.15) * bolt + vec3(0.012, 0.008, 0.045) * n * n) + vec3(0.040, 0.030, 0.130) * fall * (0.45 + 0.55 * h2(vec2(j, seed + 2.0))); }
  else if (el < 4.5) { vec2 v = cells(w * 2.8 + vec2(0.2 * sin(t * 0.8), 0.2 * cos(t * 0.6))); float grow = fract(t * 0.35 + h2(floor(w * 2.8)) * 4.0), bub = smoothstep(0.05, 0.0, abs(v.x - 0.34 * grow)) * (1.0 - grow), s = f2(w * 1.7 + vec2(t * 0.12, -t * 0.08)); float slick = smoothstep(0.60, 0.70, f2(w * vec2(1.7, 3.1) + s)); c = mix(vec3(0.008, 0.013, 0.003), vec3(0.045, 0.075, 0.010), s * s * 1.5) + vec3(0.07, 0.09, 0.05) * slick; a = body * 0.92; e = body * vec3(0.10, 0.20, 0.018) * (bub * 1.4 + smoothstep(0.45, 0.8, s) * 0.28) + vec3(0.018, 0.038, 0.003) * fall; }
  else if (el < 5.5) { float s = f2(w * 1.2 + vec2(t * 0.03, 0.0)), sh = smoothstep(0.60, 0.72, f2(w * vec2(1.6, 3.2) + vec2(t * 0.05, s * 2.0))); c = vec3(0.004, 0.0032, 0.003) + vec3(0.050, 0.056, 0.068) * sh * 0.8 + vec3(0.012, 0.009, 0.006) * rim; a = body * 0.95; }
  else if (el < 6.5) { float s = f2(w * 1.4 + vec2(t * 0.16, t * 0.1)); vec2 v = cells(w * 3.4); float grow = fract(t * 0.45 + h2(floor(w * 3.4)) * 5.0); c = vec3(0.030, 0.034, 0.016); a = body * (0.25 + 0.45 * s); e = body * vec3(0.09, 0.10, 0.04) * smoothstep(0.05, 0.0, abs(v.x - 0.3 * grow)) * (1.0 - grow) * 0.5; }
  else { float an = atan(p.y, p.x) + t * 0.12, ring = smoothstep(0.02, 0.0, abs(r - 0.92)) + smoothstep(0.014, 0.0, abs(r - 0.76)), rune = step(0.785, r) * step(r, 0.895) * step(0.45, h2(vec2(floor(an * 7.64), 3.0 + floor(r * 34.0)))), star = smoothstep(0.03, 0.0, abs(abs(sin(an * 3.0)) * 0.72 - r)) * step(r, 0.74); float ink = clamp(ring + rune * 0.7 + star * 0.6, 0.0, 1.0); c = vec3(0.012, 0.009, 0.004); a = (1.0 - smoothstep(0.93, 1.0, r)) * (0.34 + 0.5 * ink); e = vec3(0.42, 0.26, 0.075) * (ring * 0.8 + rune * 0.55 + star * 0.4 + (1.0 - smoothstep(0.0, 1.0, r)) * 0.16) + vec3(0.07, 0.045, 0.014) * fall; }
  if (live > 0.0) { float j = floor(t * 11.0), b = smoothstep(0.03, 0.0, abs(f2(w * 2.4 + j * 3.1) - 0.5)); e += body * vec3(0.36, 0.30, 1.0) * b * live; }
  if (el > 0.5 && el < 6.5 || el < 0.5) { vec3 q = who < 0.5 ? vec3(0.30, 0.20, 0.075) : vec3(0.55, 0.022, 0.010); float line = smoothstep(0.90, 0.935, d) * (1.0 - smoothstep(0.945, 0.985, d)); a = max(a, line * 0.85); c *= 1.0 - line; e += q * line * (who < 0.5 ? 0.55 : el > 4.5 ? 0.06 : who > 1.5 ? 0.36 : 0.75 + 0.25 * sin(t * 4.0)); }
  gl_FragColor = vec4((c * a + e) * k, clamp(a, 0.0, 1.0) * k);
  #include <colorspace_fragment>
}`;
  const SLOTS = 40, slots = Array.from({ length: SLOTS }, (_, i) => { const q = new T.Mesh(flat, new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6, uniforms: { t: { value: 0 }, k: { value: 0 }, el: { value: 0 }, who: { value: 0 }, rad: { value: 1 }, seed: { value: 0 }, live: { value: 0 } } })); q.visible = false; q.renderOrder = 2; q.position.y = 0.04 + i * 0.0008; scene.add(q); return { q, U: q.material.uniforms, i, of: null }; });
  /* what stands up out of a patch: tongues of flame, fumes, motes of light. All of them are one mesh; each is a small picture that turns to the eye */
  const PER = 12, NT = SLOTS * PER, tg = new T.InstancedBufferGeometry(), aA = new T.InstancedBufferAttribute(new Float32Array(NT * 4), 4), aB = new T.InstancedBufferAttribute(new Float32Array(NT * 4), 4); tg.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0], 3)); tg.setIndex([0, 1, 2, 1, 3, 2]); tg.setAttribute('a', aA); tg.setAttribute('b', aB); tg.instanceCount = NT;   /* a: x, z, seed, size. b: kind, strength */
  const tongues = new T.Mesh(tg, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { t: { value: 0 } }, vertexShader: `attribute vec4 a, b; uniform float t; varying vec2 u; varying vec3 s; void main() { u = vec2(position.x + 0.5, position.y); s = vec3(a.z, b.x, b.y); float fume = step(3.5, b.x), hgt = a.w * mix(1.0, 1.5, fume), wid = a.w * mix(0.95, 1.7, fume); vec3 rt = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0])), p = vec3(a.x, 0.02, a.y) + rt * position.x * wid + vec3(0.0, position.y * hgt, 0.0); if (b.y <= 0.001) p = vec3(0.0, -90.0, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`, fragmentShader: `uniform float t; varying vec2 u; varying vec3 s;${NOISE}
void main() { float x = (u.x - 0.5) * 2.0, y = u.y, sd = s.x; vec4 o = vec4(0.0);
  if (s.y < 1.5) { float sp = 1.9 + 0.5 * fract(sd * 7.0), n = f2(vec2(x * 1.5 + sd * 11.0, y * 1.7 - t * sp)), bend = (n2(vec2(sd * 5.0, y * 1.6 - t * 1.6)) - 0.5) * 0.95 * y, w = (1.0 - y * y) * (0.40 + 0.36 * smoothstep(0.0, 0.3, y)) + 0.03, q = abs(x - bend) / w, f = smoothstep(1.0, 0.1, q + (n - 0.42) * 2.6 + y * 0.35); vec3 c = mix(vec3(0.20, 0.018, 0.002), vec3(0.46, 0.105, 0.010), smoothstep(0.1, 0.55, f)); c = mix(c, vec3(0.62, 0.30, 0.075), smoothstep(0.65, 1.0, f) * (1.0 - y)); f *= smoothstep(0.0, 0.08, y); o = vec4(c * f, f * 0.35); }
  else if (s.y < 6.5) { float n = f2(vec2(x * 1.1 + sd * 9.0, y * 1.3 - t * 0.28 + sd * 3.0)), f = smoothstep(0.34, 0.8, n) * smoothstep(0.0, 0.25, y) * (1.0 - smoothstep(0.35, 1.0, y)) * (1.0 - smoothstep(0.45, 1.0, abs(x))); vec3 c = s.y < 4.5 ? vec3(0.040, 0.068, 0.012) : vec3(0.050, 0.055, 0.034); o = vec4(c * f, f * 0.30); }
  else { float y2 = fract(y * 1.0 - t * 0.35 + sd), d = length(vec2(x * 11.0, (y - fract(t * 0.3 + sd)) * 20.0)), f = smoothstep(1.0, 0.0, d) * (1.0 - fract(t * 0.3 + sd)); o = vec4(vec3(0.45, 0.28, 0.09) * f, 0.0); }
  gl_FragColor = o * s.z;
  #include <colorspace_fragment>
}` })); tongues.frustumCulled = false; tongues.renderOrder = 5; tongues.visible = false; scene.add(tongues);
  const RISES = { fire: 1, chaos: 4, gas: 6, holy: 7 }, SIZE = { fire: 0.95, chaos: 0.8, gas: 0.95, holy: 1.5 };
  const put = q => { const s = slots.find(e => !e.of); if (!s) return; s.of = q; q.s = s; s.q.visible = true; s.q.position.x = q.x; s.q.position.z = q.z; s.q.scale.set(q.rad * OUT, 1, q.rad * OUT); s.U.el.value = KIND.indexOf(q.type); s.U.who.value = q.own; s.U.rad.value = q.rad; s.U.seed.value = q.seed; s.U.live.value = 0; const n = RISES[q.type] ? Math.min(PER, Math.round((still() ? 2 : 4) + q.rad * 4)) : 0;
    for (let i = 0; i < PER; i++) { const j = s.i * PER + i, a = i * 2.4 + q.seed * 6, d = q.rad * 0.78 * Math.sqrt((i + 0.4) / Math.max(1, n)); aA.setXYZW(j, q.x + Math.sin(a) * d, q.z + Math.cos(a) * d, (q.seed * 13.7 + i * 0.618) % 1, SIZE[q.type] ? SIZE[q.type] * rnd(0.7, 1.2) * (0.75 + 0.25 * Math.min(2, q.rad)) : 0); aB.setXYZW(j, RISES[q.type] || 0, 0, i < n ? 1 : 0, 0); } aA.needsUpdate = aB.needsUpdate = true; };
  const lift = q => { const s = q.s; if (!s) return; q.s = null; s.of = null; s.q.visible = false; for (let i = 0; i < PER; i++) aB.setY(s.i * PER + i, 0); aB.needsUpdate = true; };
  const resize = q => { if (q.s) q.s.q.scale.set(q.rad * OUT, 1, q.rad * OUT); };

  /* ===== laying and lifting ===== */
  const drop = q => { q.dead = true; lift(q); }, end = (q, s = 0.5) => { if (q.own === LAND) { q.away = BACKIN; q.fade = s; } else q.t = Math.min(q.t, s); };   /* the land's own come back after a while */
  const on = q => !q.dead && !(q.away > 0) && (q.own !== LAND || world.maps.on);
  function lay(own, type, x, z, rad, life, more) { if (!COL[type]) return null; const same = G.list.filter(q => q.own === own && !q.dead && own !== LAND);
    if (own === HERO) for (const q of same) if (q.type === type && Math.hypot(q.x - x, q.z - z) < q.rad * 0.7 && rad <= q.rad * 1.25) { q.t = Math.max(q.t, life); q.life = Math.max(q.life, life); q.pow = Math.max(q.pow || 0, (more && more.pow) || 0); if (rad > q.rad) { q.rad = rad; resize(q); } return q; }   /* laid where the same already lies: it lasts longer, and does not pile up */
    if (same.length >= MOST) drop(same[0]); const q = { own, type, x, z, rad, t: life, life, seed: Math.random(), tick: 0.15, ...more }; G.list.push(q); mixT = Math.min(mixT, 0.12); return q; }
  G.mine = (type, x, z, rad, life = 5, pow = 1) => { while (rad > 0.7 && world.blocked(x, z, 0.1)) rad -= 0.4; return lay(HERO, type, x, z, rad, life, { pow }); };
  G.foe = (m, x, z, rad, life, type, dmg) => lay(FOE, type, x, z, rad, life, { m, dmg });
  G.forget = m => { for (const q of G.list) if (q.m === m && q.own === FOE) q.t = Math.min(q.t, 0.7); };
  G.clear = (all, won) => { if (won) { for (const q of G.list) if (q.own === FOE) q.t = Math.min(q.t, 0.4); return; }   /* the place is won: what the hero laid may burn out by itself */ for (const q of G.list) if (all || q.own !== LAND) drop(q); G.list = G.list.filter(q => !q.dead); if (!all) for (const q of G.list) q.away = 0; };
  /* what grows in this land, at the edges of the places where one fights: always in the same spots */
  G.settle = M => { G.clear(true); G.plan = M.plan; const band = M.band, [type, n, rad] = LANDS[band % 6], r = seeded(band * 4409 + 17); for (const p of M.plan.places) { if (p.type !== 'fight' || Math.hypot(p.x, p.z) < 26) continue; let left = n; for (let t = 0; t < 40 && left; t++) { const a = r() * TAU, d = p.rad * (0.5 + 0.42 * r()), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d, R = rad * (0.8 + 0.4 * r()); if (![[0, 0], [R, 0], [-R, 0], [0, R], [0, -R]].every(([u, v]) => !world.blocked(x + u, z + v, 0.2)) || G.list.some(q => Math.hypot(q.x - x, q.z - z) < 4.2)) continue; left--; lay(LAND, type, x, z, R, 1e9, { dmg: 1.2 }); } } for (const q of G.list) q.seed = (Math.abs(q.x * 3.17 + q.z * 7.31) % 10) / 10; };

  /* ===== patches meet ===== */
  const told = {}, tell = (x, z, word, css) => { const w = told[word] || (told[word] = { n: 0, at: -99 }); if (w.n > 5 || clock - w.at < 8 || !world.inView({ x, z })) return; w.n++; w.at = clock; pop(x, 1.7, z, word, css, true); };   /* a word for it the first few times, not for ever */
  function burst(q, by) {   /* blight or gas and fire. If the hero had a hand in it, it harms monsters; if not, the ground warns before it goes off */
    const R = q.rad + 1.1, { x, z } = q; if (q.own === LAND) { q.away = BACKIN; lift(q); } else drop(q);
    if (by.own !== HERO && q.own !== HERO) { const m = by.m || q.m; if (m) W.blast(m, x, z, R, 0.8, 'fire', 9, { keep: true }); return; }
    W.plume(x, z, R * 0.85, 2.6 + R * 0.6, 0xff8a2a, 0.75); W.plume(x, z, R * 0.5, 2, 0x9fdc3c, 0.5); fx.ring(x, z, R, 0xffb050, 0.4); fx.flash(x, 0.8, z, 0xffc070, R * 1.7, 0.2); fx.scorch(x, z, R * 0.7); fx.kick(x, 1.2, z, 0xff9a40, 26); if (!still()) spark(x, 0.6, z, 0, 0, 14, 0xffa040); sfx('blaze', 0, { x, z }); sfx('slam', 0, { x, z }); tell(x, z, 'Flashburn!', '#ffb060');
    const run = o.run(), keep = run.R.src; run.R.src = ''; for (const m of mobs) if (m.on && m.alive && m.state !== 'rise' && Math.hypot(m.x - x, m.z - z) < R + m.r) { const r = m.hit(20, x, z, 5); if (r.dmg) pop(m.x, 1.6, m.z, String(r.dmg), TYPES.fire.css); if (!r.dead) { EL.seep(m, m.top * (m.boss ? 0.012 : 0.13), TYPES.fire.css, TYPES.fire.hex); if (!(m.burn > 0)) m.burnT = 0.6; m.burn = Math.max(m.burn || 0, 2.5); } } run.R.src = keep; }
  const less = (a, b) => { const s = Math.min(a.rad, b.rad), [p, q] = a.rad <= b.rad ? [a, b] : [b, a]; end(p, 0.35); const left = Math.sqrt(Math.max(0, q.rad * q.rad - s * s)); if (left < 0.75) end(q, 0.35); else if (q.own !== LAND) { q.rad = left; resize(q); } };
  function light(q, by) { const own = by.own; if (q.own === LAND) { q.away = BACKIN; lift(q); } else drop(q); const e = lay(own === LAND ? FOE : own, 'fire', q.x, q.z, q.rad * 1.12, 7, { m: by.m, dmg: 3, pow: 1.5 }); W.plume(q.x, q.z, q.rad, 2.2, 0xff7a2a, 0.6); fx.flash(q.x, 0.6, q.z, 0xffb060, q.rad * 2, 0.2); sfx('blaze', 0, q); if (own === HERO) tell(q.x, q.z, 'The tar burns!', '#ff9a50'); return e; }
  function meet(a, b) { const has = (s, t) => (a.type === s && b.type === t ? [a, b] : b.type === s && a.type === t ? [b, a] : null); let q;
    if ((q = has('fire', 'chaos') || has('fire', 'gas'))) burst(q[1], q[0]);
    else if ((q = has('fire', 'tar'))) light(q[1], q[0]);
    else if ((q = has('fire', 'cold'))) { if (a.own === LAND && b.own === LAND) return; const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; less(a, b); world.puff(x, z, 0, 0, 8); world.puff(q[0].x, q[0].z, 0, 0, 5); fx.ring(x, z, 1.6, 0xdfe8ee, 0.5); sfx('shatter', 0, { x, z }); if (a.own === HERO || b.own === HERO) tell(x, z, 'Quenched', '#dfeaf0'); }
    else if ((q = has('light', 'cold')) && q[0].own === q[1].own && q[0].own !== LAND) q[1].live = Math.max(q[1].live || 0, 0.6); }
  /* a blow of fire or lightning lands on a foe that stands in something */
  G.touch = (x, z, type) => { for (const q of G.list) if (on(q) && Math.hypot(q.x - x, q.z - z) < q.rad) { const by = { own: HERO, type, x, z, rad: 0.8 }; if (type === 'fire' && (q.type === 'tar' || q.type === 'gas' || q.type === 'chaos')) { if (q.type === 'tar') light(q, by); else burst(q, by); return true; } if (type === 'light' && q.type === 'cold' && q.own === HERO) q.live = Math.max(q.live || 0, 2.5); } return false; };
  /* a strong gust: whatever the monsters have laid near there is gone */
  G.sweep = (x, z, R) => { let n = 0; for (const q of G.list) if (on(q) && q.own === FOE && Math.hypot(q.x - x, q.z - z) < R + q.rad * 0.5) { end(q, 0.3); n++; } if (n) tell(x, z, 'Swept clean', '#f2e6c0'); return n; };
  G.foul = (x, z, R) => G.list.some(q => on(q) && q.own === FOE && Math.hypot(q.x - x, q.z - z) < R + q.rad * 0.5);
  /* a foe that burns, freezes, is shocked or poisoned leaves some of it behind where it falls */
  G.fell = (m, was) => { if (m.boss) return; const t = was.fire ? 'fire' : was.cold ? 'cold' : was.light ? 'light' : was.chaos ? 'chaos' : null; if (t) G.mine(t, m.x, m.z, 1.05 + m.r * 0.7, t === 'fire' ? 4.5 : 5.5); };

  /* ===== who stands in it ===== */
  const immune = (m, t) => m.E.type === t || (m.E.type && t === 'gas');
  function bite(q, m, dt) { const E = m.E, p = q.pow || 1; if (immune(m, q.type)) return;
    if (q.type === 'fire') { if (!(m.burn > 0)) m.burnT = 0.35; m.burn = Math.max(m.burn || 0, 0.9); if (!m.boss) E.burnD = Math.max(E.burnD || 0, m.top * 0.008); }
    else if (q.type === 'cold') m.chill = Math.max(m.chill || 0, 0.45);
    else if (q.type === 'light') E.shock = Math.max(E.shock || 0, 0.5);
    else if (q.type === 'tar') E.mire = 0.3;
    else if (q.type === 'chaos' || q.type === 'phys') { if ((E.gt = (E.gt || 0) - dt) <= 0) { E.gt = 0.7; EL.seep(m, Math.max(1.8 * p * o.run().power(), m.boss ? 0 : m.top * 0.012), TYPES[q.type].css, TYPES[q.type].hex); } }
    if (q.live > 0 && q.type === 'cold') E.shock = Math.max(E.shock || 0, 0.5); }
  const out = () => world.maps && world.maps.on;
  G.tick = dt => { clock += dt; if (out() && world.maps.plan && world.maps.plan !== G.plan) G.settle(world.maps); if (!G.list.length) return; stingT -= dt; healT -= dt; let sting = null; const calmDown = P.down || world.calmDown;
    for (const q of G.list) { if (q.dead) continue; if (q.live > 0) q.live -= dt; if (q.own === LAND) { if (q.away > 0) { q.away -= dt; continue; } if (!out()) continue; } else if ((q.t -= dt) <= 0) { drop(q); continue; }
      const age = q.life - q.t; if (q.own !== LAND && (age < 0.25 || q.t < 0.35)) continue;
      const dx = P.x - q.x, dz = P.z - q.z, dh = Math.hypot(dx, dz); if (q.own === LAND && dh > NEAR) continue;
      if (!calmDown && dh < q.rad * 0.86) { if (q.own !== HERO) { if (q.type === 'tar') { if (P.dash <= 0) world.slowFor(0.06); } else if (q.type !== 'gas') sting = q; } else if (q.type === 'holy' && healT <= 0) { const run = o.run(), top = run.maxLife(); healT = 0.5; if (P.hp < top) { P.hp = Math.min(top, P.hp + Math.max(1, Math.round(top * 0.015))); if (!still()) world.trail(P.x + rnd(-0.4, 0.4), rnd(0.3, 1.4), P.z + rnd(-0.4, 0.4), 0xffe08a); } } }
      if (q.own !== FOE && q.type !== 'holy' && q.type !== 'gas') for (const m of mobs) if (m.on && m.alive && !m.nap && !m.dug && m.state !== 'rise' && !(m.E.up > 0.3) && Math.hypot(m.x - q.x, m.z - q.z) < q.rad + m.r * 0.3) bite(q, m, dt);
      if (q.type === 'light' && q.s && !still() && Math.random() < dt * 2.2) { const a = Math.random() * TAU, d = q.rad * 0.7; EL.elites.arc(q.x + Math.sin(a) * d, 0.05, q.z + Math.cos(a) * d, q.x + rnd(-0.5, 0.5) * q.rad, rnd(0.3, 0.9), q.z + rnd(-0.5, 0.5) * q.rad, COL.light, 0.022, 0.12); }
      if (q.type === 'fire' && q.s && !still() && Math.random() < dt * 5) world.trail(q.x + rnd(-0.7, 0.7) * q.rad, rnd(0.2, 0.8), q.z + rnd(-0.7, 0.7) * q.rad, COL.fire); }
    if (sting && stingT <= 0) { stingT = 0.5; EL.sting(sting.m, sting.dmg || 3, sting.type, sting.own === LAND ? 0.16 : 0.34); }
    if ((mixT -= dt) <= 0) { mixT = 0.25; const L = G.list.filter(q => on(q) && q.own !== LAND && q.life - q.t > 0.1), A = L.concat(G.list.filter(q => on(q) && q.own === LAND)); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < A.length; j++) { const a = L[i], b = A[j]; if (on(a) && on(b) && a.type !== b.type && Math.hypot(a.x - b.x, a.z - b.z) < a.rad + b.rad - 0.35) meet(a, b); } }
    if (G.list.some(q => q.dead)) G.list = G.list.filter(q => !q.dead); };
  G.pose = dt => { let any = false; for (const q of G.list) { const near = on(q) && Math.hypot(q.x - P.x, q.z - P.z) < NEAR; if (!near) { if (q.s) lift(q); continue; } if (!q.s) { put(q); q.seen = 0; } if (!q.s) continue; q.seen = Math.min(1, (q.seen || 0) + dt * 4); const U = q.s.U, k = q.own === LAND ? q.seen : clamp(Math.min(q.t / 0.7, (q.life - q.t) / 0.22), 0, 1); U.t.value = clock * (still() ? 0.12 : 1) + q.seed * 20; U.k.value = k; U.live.value = clamp(q.live || 0, 0, 1); if (RISES[q.type]) { any = true; for (let i = 0; i < PER; i++) { const j = q.s.i * PER + i; aB.setY(j, aB.getZ(j) * k); } aB.needsUpdate = true; } } tongues.visible = any; tongues.material.uniforms.t.value = clock; };
  G.lands = LANDS; return G;
}
