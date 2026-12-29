/* What moves in the air of each land, and the birds. One sheet of small cards does all of it, moved by the graphics chip alone: rain over the moor and the fen
   (with lightning so far off that only a cloud glows), ash over the cinders, blown snow, falling leaves, and pollen in the vale. Its strength comes and goes over minutes.
   Crows sit about on the moor and in the orchard and fly up when somebody comes near. With reduced motion there is neither. */
import * as T from './three.module.min.js';

const N = 620, BOX = [26, 13, 26];
/* mode 0 falls in streaks, 1 turns as it falls, 2 blows along the ground, 3 hangs and wanders. vel: metres a second; size; how many cards at the least and at the most; colour; opacity */
const AIR = [
  { mode: 0, vel: [1.6, -15, 0.8], size: [0.011, 0.62], n: [0, 1], c: 0x9ab0c4, a: 0.3 },
  { mode: 0, vel: [0.7, -13, 0.4], size: [0.01, 0.5], n: [0, 0.8], c: 0xa8b0c0, a: 0.28 },
  { mode: 1, vel: [0.8, -0.75, 0.45], size: [0.03, 0.026], n: [0.3, 1], c: 0x8e8c8c, a: 0.8 },
  { mode: 2, vel: [5.2, -0.7, 2.4], size: [0.022, 0.022], n: [0.15, 1], c: 0xeaf4ff, a: 0.75 },
  { mode: 1, vel: [0.7, -0.95, 0.3], size: [0.075, 0.05], n: [0.05, 0.22], c: 0xa85c18, a: 1 },
  { mode: 3, vel: [0.12, 0.05, 0.08], size: [0.024, 0.024], n: [0.12, 0.4], c: 0xb8a4ff, a: 0.8 }];

export function makeWeather(root, { skies, fogC }) {
  const W = { rain: 0, dim: 1, amount: 0 }, U = { uT: { value: 0 }, uN: { value: 0 }, uV: { value: new T.Vector3() }, uS: { value: new T.Vector2() }, uC: { value: new T.Color() }, uA: { value: 0 }, uMode: { value: 0 } };
  const pos = new Float32Array(N * 12), uv = new Float32Array(N * 8), sd = new Float32Array(N * 16), ix = []; for (let i = 0; i < N; i++) { const h = k => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }, q = [h(1), h(2), h(3), i / N]; for (let k = 0; k < 4; k++) { uv[i * 8 + k * 2] = k & 1; uv[i * 8 + k * 2 + 1] = k >> 1; for (let e = 0; e < 4; e++) sd[(i * 4 + k) * 4 + e] = q[e]; } const b = i * 4; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('aS', new T.BufferAttribute(sd, 4)); g.setIndex(ix);
  const air = new T.Mesh(g, new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: `attribute vec4 aS; uniform float uT, uN, uMode; uniform vec3 uV; uniform vec2 uS; varying vec2 vU; varying float vA, vL;
void main() { vU = uv; vec3 box = vec3(${BOX.map(v => v.toFixed(1)).join(', ')}); if (aS.w > uN) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec3 p = aS.xyz * box + uV * uT * (0.8 + 0.4 * aS.w); if (uMode > 0.5) p += vec3(sin(uT * (0.7 + aS.x) + aS.y * 30.0), 0.35 * sin(uT * 1.1 + aS.z * 30.0), cos(uT * (0.6 + aS.z) + aS.x * 30.0)) * (uMode > 2.5 ? 0.9 : 0.45);
  vec3 low = vec3(cameraPosition.x - box.x * 0.5, 0.0, cameraPosition.z - box.z * 0.5); if (uMode > 1.5 && uMode < 2.5) box.y = 4.5; p = low + mod(p - low, box); vec4 v = viewMatrix * vec4(p, 1.0); vec2 q = uv - 0.5; float d = -v.z; vL = 1.0;
  if (uMode < 0.5) { vec3 f = (viewMatrix * vec4(normalize(uV), 0.0)).xyz; vec2 a = f.xy, b = normalize(vec2(-a.y, a.x) + 1e-4); v.xy += b * q.x * uS.x * (1.0 + d * 0.08) + a * q.y * uS.y; }
  else { float a = uT * (1.2 + 2.0 * aS.x) + aS.y * 40.0; vec2 s = q * uS * (0.6 + 0.8 * aS.z); if (uMode < 1.5) { s.x *= 0.35 + 0.65 * abs(cos(a * 1.3)); vL = 0.55 + 0.6 * abs(cos(a * 1.3)) * (0.6 + aS.y * 0.6); } if (uMode > 2.5) vL = 0.6 + 0.4 * sin(a); v.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * s; }
  vA = smoothstep(1.4, 3.2, d) * (1.0 - smoothstep(box.x * 0.38, box.x * 0.52, d)) * smoothstep(0.0, 0.25, p.y); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform vec3 uC; uniform float uA, uMode; varying vec2 vU; varying float vA, vL; void main() { vec2 q = vU * 2.0 - 1.0; float a = uMode < 0.5 ? (1.0 - abs(q.x)) * (1.0 - q.y * q.y) : uMode < 1.5 ? step(abs(q.y), 1.0 - q.x * q.x) : 1.0 - smoothstep(0.2, 1.0, length(q)); a *= vA * uA; if (a < 0.01) discard; gl_FragColor = vec4(uC * vL, a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); air.frustumCulled = false; air.renderOrder = 5; root.add(air);

  /* ----- the crows ----- */
  const B = 9, tri = [], wing = []; const add = (a, b, c, w = [0, 0, 0]) => { tri.push(...a, ...b, ...c); wing.push(...w); };
  { /* a body of eight sides, a tail, a beak, and two wings that beat */ const R = [[-0.17, 0.02], [-0.08, 0.055], [0.04, 0.06], [0.11, 0.035], [0.15, 0.036], [0.19, 0.012]], y = [0.13, 0.13, 0.15, 0.2, 0.215, 0.21]; for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { const P = (j, i) => { const a = i / 6 * 6.2832; return [Math.cos(a) * R[j][1], y[j] + Math.sin(a) * R[j][1], R[j][0]]; }; add(P(j, i), P(j, i + 1), P(j + 1, i)); add(P(j, i + 1), P(j + 1, i + 1), P(j + 1, i)); }
    add([-0.02, 0.13, -0.14], [0.05, 0.1, -0.32], [-0.05, 0.1, -0.32]); add([0, 0.215, 0.18], [0.012, 0.205, 0.18], [0, 0.195, 0.26]); add([0, 0.195, 0.26], [-0.012, 0.205, 0.18], [0, 0.215, 0.18]); for (const s of [-1, 1]) { add([s * 0.04, 0.17, 0.08], [s * 0.04, 0.16, -0.12], [s * 0.24, 0.17, 0.07], [0, 0, 1]); add([s * 0.24, 0.17, 0.07], [s * 0.04, 0.16, -0.12], [s * 0.25, 0.165, -0.12], [1, 0, 1]); add([s * 0.24, 0.17, 0.07], [s * 0.25, 0.165, -0.12], [s * 0.46, 0.17, -0.08], [1, 1, 2]); } }
  const cg = new T.InstancedBufferGeometry(); cg.setAttribute('position', new T.Float32BufferAttribute(tri, 3)); cg.setAttribute('aW', new T.Float32BufferAttribute(wing, 1)); const cs = new Float32Array(B * 4); for (let i = 0; i < B; i++) { const a = i * 2.4, d = 0.5 + 1.9 * ((i * 0.618) % 1); cs.set([Math.cos(a) * d, Math.sin(a) * d, (i * 0.37) % 1, (i * 0.71) % 1], i * 4); } cg.setAttribute('aI', new T.InstancedBufferAttribute(cs, 4)); cg.instanceCount = B;
  const CU = { uT: { value: 0 }, uUp: { value: -1 }, uAt: { value: new T.Vector3() }, uGo: { value: new T.Vector2(0, -1) }, uFog: { value: fogC } }, crows = new T.Mesh(cg, new T.ShaderMaterial({ uniforms: CU, side: T.DoubleSide, vertexShader: `attribute float aW; attribute vec4 aI; uniform float uT, uUp; uniform vec3 uAt; uniform vec2 uGo; varying float vD, vS;
void main() { float t = max(0.0, uUp - aI.z * 0.55), fly = smoothstep(0.0, 0.18, t), f = t + uT * 0.0; vec3 p = position; float beat = sin(t * 21.0 + aI.w * 6.0) * (0.75 + 0.25 * sin(t * 1.7 + aI.z * 9.0)); if (aW > 0.0) { p.y += fly * aW * beat * 0.17; p.x *= mix(aW > 0.5 ? 0.34 : 0.7, 1.0, fly); if (fly < 0.5) p.y -= aW * 0.02; }
  float peck = (1.0 - fly) * smoothstep(0.55, 0.95, sin(uT * (0.8 + aI.z) + aI.w * 20.0)); p.y -= peck * max(0.0, p.z - 0.02) * 0.75;
  float a0 = aI.w * 6.283, a1 = atan(uGo.x, uGo.y) + (aI.z - 0.5) * 1.5, turn = (aI.w - 0.5) * 0.35 * t, a = mix(a0, a1 + turn, fly); p.zy = mat2(cos(-0.35 * fly), sin(-0.35 * fly), -sin(-0.35 * fly), cos(-0.35 * fly)) * p.zy; float c = cos(a), s = sin(a); p = vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s) * 1.25;
  float go = 1.2 * t * t / (0.35 + t) * 3.4; vec3 w = uAt + vec3(aI.x, 0.0, aI.y) + vec3(sin(a1 + turn * 0.5), 0.0, cos(a1 + turn * 0.5)) * go + vec3(0.0, 2.1 * t + 0.35 * t * t * (0.4 + aI.z), 0.0); vec4 v = viewMatrix * vec4(w + p, 1.0); vD = -v.z; vS = position.y; gl_Position = projectionMatrix * v; }`, fragmentShader: `uniform vec3 uFog; varying float vD, vS; void main() { vec3 c = mix(vec3(0.006, 0.007, 0.01), vec3(0.035, 0.04, 0.055), smoothstep(0.14, 0.24, vS)); gl_FragColor = vec4(mix(c, uFog, smoothstep(14.0, 170.0, vD)), 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); crows.frustumCulled = false; crows.visible = false; root.add(crows);
  let struck = [0, 1], spots = [], sat = null, L = 0, t0 = null, upAt = 0, boltAt = 0, boltDir = 0, last = 0;
  /* when a land is laid out: its weather, and a few spots of open ground where crows sit */
  W.land = (k, o) => { L = k; const A = AIR[k]; U.uMode.value = A.mode; U.uV.value.set(...A.vel); U.uS.value.set(...A.size); U.uC.value.setHex(A.c); U.uA.value = A.a; spots = []; sat = null; crows.visible = false; t0 = null; W.rain = 0; W.dim = 1; skies.U.uFlash.value.w = 0;
    if (k === 0 || k === 4) for (const q of o.rooms) if (q.type === 'fight') { for (let n = 0; n < 30; n++) { const a = o.r() * 6.283, d = q.rad * (0.35 + 0.4 * o.r()), x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d; if (Math.hypot(x, z) > 24 && o.turf(x, z) && o.turf(x + 2, z) && o.turf(x - 2, z) && o.turf(x, z + 2) && o.turf(x, z - 2)) { spots.push({ x, z, gone: -1e9 }); break; } } } };
  /* slow waves of different length: mostly little, now and then a lot. From 0 to 1 */
  W.level = t => { const a = Math.sin(t * 0.021 + L * 1.7) * 0.5 + Math.sin(t * 0.0083 + 2.1 + L) * 0.38 + Math.sin(t * 0.067) * 0.12; return Math.max(0, Math.min(1, a * 0.9 + (U.uMode.value ? 0.5 : 0.12))); };
  W.force = null; W.near = 0; W.strike = (x, z, k = 1) => { W.near = k; boltDir = Math.atan2(x, z); struck = [Math.sin(boltDir), Math.cos(boltDir)]; };   /* lightning close by, for the films */ W.spots = () => spots;   /* for tests */
  W.tick = (t, x, z, calm) => { sky(t, x, z, calm); if (W.near > 0.004) { const F = skies.U.uFlash.value; F.x = struck[0]; F.y = struck[1]; F.w = Math.max(F.w, W.near * 2.2); W.dim += W.near * (calm ? 0.25 : 0.9); W.near *= 0.9; } else W.near = 0; };
  const sky = (t, x, z, calm) => { const A = AIR[L], k = W.force ?? W.level(t); if (calm) { air.visible = crows.visible = false; W.rain = A.mode ? 0 : k * 0.6; W.dim = 1; skies.U.uFlash.value.w = 0; return; }
    U.uT.value = t % 1200; const n = A.n[0] + (A.n[1] - A.n[0]) * k; U.uN.value = n; air.visible = n > 0.01; W.amount = n; W.rain = A.mode ? 0 : k; W.dim = 1 - 0.1 * W.rain;
    /* far lightning: the cloud swells with light and fades over two seconds */ const F = skies.U.uFlash.value; if (W.rain > 0.35) { if (t > boltAt + 9 + 14 * ((boltAt * 0.618) % 1)) { boltAt = t; boltDir = (t * 2.399) % 6.283; F.x = Math.sin(boltDir); F.y = Math.cos(boltDir); } const e = t - boltAt; F.w = e < 0 ? 0 : Math.min(1, e / 0.45) * Math.exp(-e * 1.5) * (0.9 + 0.1 * Math.sin(e * 9)) * 1.2; W.dim += F.w * 0.09; } else F.w = 0;
    if (!spots.length) return; if (sat && sat.up) { const e = t - upAt; CU.uUp.value = e; CU.uT.value = t; if (e > 9 || e < 0) { sat = null; crows.visible = false; } return; }
    if (t - last > 0.4 || t < last) { last = t; let best = null, bd = 44; for (const s of spots) { const d = Math.hypot(s.x - x, s.z - z); if (t < s.gone) s.gone = -1e9; if (d < bd && (t - s.gone > 150 && (s === sat || d > 17))) { bd = d; best = s; } } sat = best; crows.visible = !!sat; if (sat) CU.uAt.value.set(sat.x, 0, sat.z); }
    if (!sat) return; CU.uT.value = t; CU.uUp.value = -1; const d = Math.hypot(sat.x - x, sat.z - z); if (d < 7.5) { sat = { up: true, gone: sat.gone = t }; upAt = t; const q = d || 1; CU.uGo.value.set((CU.uAt.value.x - x) / q, (CU.uAt.value.z - z) / q); W.flown = (W.flown || 0) + 1; } };
  return W;
}
