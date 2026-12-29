/* What flies off when something is struck: dust that rolls and thins out, chips of whatever was hit, sparks that streak and bounce, and slow vapour.
   All of it is one mesh and one draw. The page only says where each piece starts and how fast it goes; the graphics chip works out the rest of its way from the time, the bounce on the ground too. */
import * as T from './three.module.min.js';
const N = 360, DUST = 0, CHIP = 1, SPARK = 2, VAPOUR = 3;
const rnd = (a, b) => a + Math.random() * (b - a);
/* what each kind of monster is made of: [colours of its chips, how many, how big, sparks as well, how much dust, colour of that dust] */
const BONE = [0xd8ccb0, 0xa89a80, 0x6e6250], ROT = [0x3a3a28, 0x4e4a34, 0x2a261c], CHITIN = [0x2c2026, 0x4a3438, 0x17131a], IRON = [0x8a8078, 0x4a4440, 0xb09468];
const STUFF = {
  shell: [BONE, 6, 1.1, 5, 1, 0xb0a488], mud: [ROT, 5, 0.9, 0, 1, 0x4a4634], frog: [ROT, 4, 0.8, 0, 1, 0x4c5440], moth: [[0x8a8070, 0x5a5248], 3, 0.6, 0, 2, 0x9a9080], soot: [[0x2a2624, 0x4a3a30, 0xff7a30], 4, 0.7, 2, 2, 0x4a4440],
  puff: [[0x8a5a50, 0xb89a80], 3, 0.8, 0, 2, 0xa88a78], tick: [CHITIN, 5, 0.8, 3, 1, 0x4a3a34], dig: [[0x5a4a3a, 0x3a3026, 0x7a6a54], 6, 1, 0, 2, 0x7a6a54], chant: [[0x4a4038, 0x8a7a68], 4, 0.8, 0, 2, 0x6a6058], twin: [[0xcabf9c, 0x8a7a5c], 4, 0.8, 3, 1, 0x9a8e74],
  mire: [ROT, 9, 1.4, 0, 2, 0x4a4634], warden: [[0xcabf9c, 0x3a3030, 0x8a7a5c], 7, 1.1, 6, 1, 0x6a5e50], bell: [IRON, 6, 1.1, 16, 1, 0x7a7068], eel: [[0x24443e, 0x4a7468, 0x9ac8bc], 9, 1, 0, 1, 0x5a7a74], dim: [[0x1a1620, 0x3a3048], 6, 1.1, 0, 3, 0x2a2434], bellows: [[0x5a3a2a, 0x3a2820], 6, 1.2, 8, 2, 0x5a4a40],
  wright: [CHITIN, 7, 1.1, 0, 1, 0xa8a090], astro: [IRON, 5, 1, 12, 1, 0x6a7488], pilgrim: [[0xd8eaf4, 0x9ac0d4, 0xf4fbff], 11, 1.1, 5, 0, 0xc8dce8], tide: [[0x3a6a74, 0x9ad0d8, 0xc8e8ec], 9, 1, 0, 2, 0x7a9aa4] };
const PLAIN = [ROT, 4, 0.9, 0, 1, 0x6a6050];

export function makeBits(scene, noise) {
  const g = new T.InstancedBufferGeometry(), arr = {}, at = n => (arr[n] = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(T.DynamicDrawUsage)); g.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]);
  /* a: where, and when it began; b: how fast, and how long it lasts; c: colour, and its kind; d: size, chance, how it falls, strength */
  for (const n of ['a', 'b', 'c', 'd']) g.setAttribute(n + 'P', at(n)); g.instanceCount = N; for (let i = 0; i < N; i++) arr.a.setW(i, -99);
  const U = { uT: { value: 0 }, map: { value: noise }, uDim: { value: 0.8 } };
  const mesh = new T.Mesh(g, new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, vertexShader: `attribute vec4 aP, bP, cP, dP; uniform float uT; varying vec2 vU; varying vec4 vC; varying float vA, vQ, vS, vY, vL;
void main() { float t = uT - aP.w, q = t / bP.w, k = cP.w; if (t < 0.0 || q >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vU = position.xy * 2.0; vQ = q; vS = dP.y; vC = cP; vec3 p = aP.xyz, v0 = bP.xyz, now = v0; float size = dP.x, fall = dP.z;
  if (k < 0.5 || k > 2.5) { float e = (1.0 - exp(-3.2 * t)) / 3.2; p += v0 * e; p.y += fall * t; if (k > 2.5) p.xz += 0.3 * q * vec2(sin(t * 1.1 + dP.y * 40.0), cos(t * 0.9 + dP.y * 50.0)); size *= k < 0.5 ? 0.45 + 1.35 * sqrt(q) : 0.5 + 1.1 * q; }
  else { float f = 0.03 + size * 0.3, t1 = (v0.y + sqrt(max(0.0, v0.y * v0.y + 2.0 * fall * max(0.0, p.y - f)))) / fall, tt = min(t, t1), slow = (1.0 - exp(-1.1 * tt)) / 1.1; vec3 o = p; p.xz += v0.xz * slow; p.y += v0.y * tt - 0.5 * fall * tt * tt; now = vec3(v0.xz * exp(-1.1 * tt), 0.0).xzy; now.y = v0.y - fall * tt;
    if (t > t1) { float u = t - t1, vb = 0.36 * (fall * t1 - v0.y), up = 2.0 * vb / fall, ug = min(u, up + 0.12); p.xz = o.xz + v0.xz * slow + now.xz * 0.5 * ug * (1.0 - 0.35 * ug / (up + 0.12)); p.y = f + max(0.0, vb * u - 0.5 * fall * u * u); now = u < up ? vec3(now.x * 0.5, vb - fall * u, now.z * 0.5) : vec3(0.0, 0.01, 0.0); } }
  vec4 v = viewMatrix * vec4(p, 1.0); float d = -v.z; vL = 1.0;
  if (k > 1.5 && k < 2.5) { vec3 m = (viewMatrix * vec4(now, 0.0)).xyz; float len = clamp(length(m) * 0.028, size, size * 13.0); vec2 a = length(m.xy) > 0.05 ? normalize(m.xy) : vec2(0.0, 1.0), b = vec2(-a.y, a.x); v.xy += a * position.x * len * 2.0 + b * position.y * size * (1.0 + 0.06 * d); vA = dP.w * (1.0 - q * q); }
  else { float r = k < 1.5 && k > 0.5 ? dP.y * 40.0 + (length(now) > 0.2 ? t * (6.0 + 14.0 * dP.y) : 3.0 * dP.y) : dP.y * 6.3 + t * (dP.y - 0.5) * 0.9, c = cos(r), s = sin(r); vec2 x = position.xy * size * 2.0; if (k > 0.5 && k < 1.5) { float fl = 0.35 + 0.65 * abs(sin(r * 0.7)); x.y *= fl; vL = 0.55 + 0.75 * fl; } v.xy += mat2(c, s, -s, c) * x; vA = dP.w * (k < 0.5 ? smoothstep(0.0, 0.07, q) * pow(1.0 - q, 1.4) : k < 1.5 ? 1.0 - smoothstep(0.8, 1.0, q) : smoothstep(0.0, 0.25, q) * (1.0 - smoothstep(0.45, 1.0, q))); }
  vY = (inverse(viewMatrix) * v).y; vA *= mix(smoothstep(0.9, 3.2, d), smoothstep(0.7, 1.6, d), step(0.5, k) * step(k, 2.5)); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform sampler2D map; uniform float uDim; varying vec2 vU; varying vec4 vC; varying float vA, vQ, vS, vY, vL; void main() { vec3 c = vC.rgb; float a, solid = 1.0, k = vC.w;
  if (k < 0.5 || k > 2.5) { float r = length(vU), n = texture2D(map, vU * 0.21 + vS * 7.0).r * 0.65 + texture2D(map, vU * 0.55 - vS * 5.0).r * 0.35; a = smoothstep(1.0, 0.15, r + (0.5 - n) * 1.5) * (0.45 + n) * vA; if (k < 0.5) { a *= smoothstep(-0.02, 0.22, vY); c *= uDim * (0.7 + 0.45 * n + 0.2 * vU.y); } else { a *= smoothstep(1.0, 0.7, r); solid = 0.25; } }
  else if (k < 1.5) { float s = max(abs(vU.x + vU.y * (vS - 0.5)), abs(vU.y) + 0.55 * abs(vU.x) * vS) ; a = (1.0 - smoothstep(0.72, 0.84, s)) * vA; c *= uDim * vL; }
  else { float y = abs(vU.y), h = vU.x * 0.5 + 0.5; a = (1.0 - y) * (1.0 - y) * smoothstep(0.0, 0.7, h) * smoothstep(1.0, 0.92, h) * vA; c = mix(c, vec3(1.0, 0.93, 0.8) * max(c.r, max(c.g, c.b)), (1.0 - vQ) * 0.55 * smoothstep(0.5, 0.0, y)); solid = 0.0; }
  if (a < 0.004) discard; gl_FragColor = vec4(c, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor = vec4(gl_FragColor.rgb * a, a * solid); }` })); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 5; scene.add(mesh);
  const B = { calm: false, mesh, tone: 0xa89a7e }, C = new T.Color(); let i = 0, now = 0, till = 0, low = N, high = -1;
  /* one piece. fall: for chips and sparks how strongly they fall, for dust and vapour how fast they rise */
  const put = (kind, x, y, z, vx, vy, vz, life, hex, size, fall, k = 1, b = 1) => { const j = i++ % N; arr.a.setXYZW(j, x, y, z, now); arr.b.setXYZW(j, vx, vy, vz, life); C.set(hex); arr.c.setXYZW(j, C.r * b, C.g * b, C.b * b, kind); arr.d.setXYZW(j, size, Math.random(), fall, k); till = Math.max(till, now + life); low = Math.min(low, j); high = Math.max(high, j); };
  B.dust = (x, z, vx, vz, n, hex = B.tone, size = 1, y = 0.18) => { for (let q = 0; q < n; q++) { const a = Math.random() * 6.283, v = rnd(0.4, 1.9) * size; put(DUST, x + Math.sin(a) * 0.2 * size, y + rnd(0, 0.15), z + Math.cos(a) * 0.2 * size, vx * rnd(0.6, 1.3) + Math.sin(a) * v, rnd(0.15, 0.7), vz * rnd(0.6, 1.3) + Math.cos(a) * v, rnd(0.6, 1.15) * (0.7 + 0.3 * size), hex, rnd(0.3, 0.52) * size, 0.22, 0.3); } };
  B.chips = (x, y, z, dx, dz, n, hexes, size = 1, power = 1) => { for (let q = 0; q < n; q++) { const a = Math.random() * 6.283, v = rnd(0.3, 1.7) * power; put(CHIP, x, y + rnd(-0.15, 0.2), z, dx * rnd(1, 3.6) * power + Math.sin(a) * v, rnd(1.4, 4.2) * Math.sqrt(power), dz * rnd(1, 3.6) * power + Math.cos(a) * v, rnd(0.8, 1.7), hexes[Math.random() * hexes.length | 0], rnd(0.03, 0.075) * size, 13, 1, rnd(0.8, 1.35)); } };
  B.sparks = (x, y, z, dx, dz, n, hex, power = 1) => { if (B.calm) n = Math.ceil(n / 2); for (let q = 0; q < n; q++) { const a = Math.random() * 6.283, v = rnd(0.5, 3.4) * power; put(SPARK, x, y, z, dx * rnd(1.5, 5) * power + Math.sin(a) * v, rnd(0.6, 4.6) * power, dz * rnd(1.5, 5) * power + Math.cos(a) * v, rnd(0.22, 0.62), hex, rnd(0.016, 0.03), 12, 1, 2.4); } };
  B.vapour = (x, y, z, n, hex, size = 1, up = 0.7, k = 0.35, wide = 0.6) => { for (let q = 0; q < n; q++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * wide; put(VAPOUR, x + Math.sin(a) * r, y, z + Math.cos(a) * r, 0, rnd(0, 0.5), 0, rnd(1.6, 3), hex, rnd(0.4, 0.8) * size, up * rnd(0.7, 1.3), k); } };
  /* a ring of dust that rolls outward over the ground */
  B.roll = (x, z, r, go, n, hex = B.tone, size = 1.6) => { for (let q = 0; q < n; q++) { const a = (q + rnd(-0.3, 0.3)) / n * 6.283, s = Math.sin(a), c = Math.cos(a), v = go * rnd(0.8, 1.2); put(DUST, x + s * r, 0.3, z + c * r, s * v, rnd(0.1, 0.5), c * v, rnd(1.1, 1.9), hex, rnd(0.6, 0.95) * size, 0.18, 0.26); } };
  /* a blow lands on a monster: it comes from (-nx, -nz). kb: how hard; front: it hit the shell */
  B.struck = (m, nx, nz, kb, front, dead) => { if (now - (m.bitsAt ?? -9) < 0.09 && !dead) return; m.bitsAt = now; const S = STUFF[m.kind] || PLAIN, h = m.boss ? 1.25 : Math.min(1.1, 0.55 + m.r * 0.6), r = m.r * 0.75, x = m.x - nx * r, z = m.z - nz * r, k = (B.calm ? 0.5 : 1) * (kb < 1.2 ? 0.45 : kb > 4 ? 1.35 : 1) * (dead ? 1.5 : 1), s = front ? -1 : 0.55, n = Math.round(S[1] * 1.5 * k);
    if (n) B.chips(x, h, z, nx * s, nz * s, n, S[0], S[2], 0.8 + 0.1 * Math.min(5, kb)); const sp = Math.round((front ? 12 : S[3]) * k); if (sp) B.sparks(x, h, z, nx * s, nz * s, sp, front ? 0xcfe0ff : 0xffb060, 0.9); for (let q = 0; q < S[4]; q++) put(DUST, x, h + rnd(-0.2, 0.2), z, nx * rnd(0.3, 1.4), rnd(0.1, 0.5), nz * rnd(0.3, 1.4), rnd(0.5, 0.85), S[5], rnd(0.3, 0.5) * (m.boss ? 1.6 : 1), 0.1, 0.34); };
  /* dt stands still while a blow lands; dim: how light the land is */
  B.step = (dt, dim = 0.82) => { now += dt; U.uT.value = now; U.uDim.value = dim; mesh.visible = now < till; if (now >= till && now > 600) { now = till = 0; for (let q = 0; q < N; q++) arr.a.setW(q, -99); low = 0; high = N - 1; } if (high >= 0) { for (const n in arr) { arr[n].clearUpdateRanges(); arr[n].addUpdateRange(low * 4, (high - low + 1) * 4); arr[n].needsUpdate = true; } } };
  arr.d.onUpload(() => { low = N; high = -1; });   /* what is new stays on the list until it has really been sent: a moment that is worked out but not drawn must not lose its pieces */
  B.clear = () => { till = now; for (let q = 0; q < N; q++) arr.a.setW(q, -99); low = 0; high = N - 1; };
  B.count = () => { let n = 0; for (let q = 0; q < N; q++) if (arr.a.getW(q) > -50 && now - arr.a.getW(q) < arr.b.getW(q)) n++; return n; };
  return B;
}
