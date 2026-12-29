/* The air around the hero, over the weather (weather.js): fireflies over the moor and the fen, embers that climb out of the cinders, big slow snowflakes, gold dust in the orchard,
   glowing pollen in the vale; and thin mist along the ground that parts round whoever walks through it and closes again behind.
   All of it is two draws. Nothing is moved by the page: the graphics chip works out where each speck is from the time alone, in a box that travels with the hero.
   Everything here can be pushed: by the hero, by the trail he leaves (wake), and by a gust that runs outward from one spot (a guardian's fall). */
import * as T from './three.module.min.js';

const N = 900, M = 64, BOX = [28, 7, 28], MBOX = 30, WAKE = 6;
/* how many of the specks; how high up they live; how fast they go up; how far they wander, how quickly; size; colour, second colour; light: 1 only shines, 0 only covers; beat: 0 steady, 1 lights up and goes out like a firefly; heat: 1 cools as it climbs;
   mist: how thick the mist along the ground is */
const AIR = [
  { n: 0.09, top: 2.2, up: 0, far: 0.9, quick: 0.5, size: 0.046, c: 0xd8f07a, c2: 0xffe08a, k: 1.5, light: 1, beat: 1, heat: 0, mist: 0.62 },
  { n: 0.15, top: 2, up: 0, far: 1.1, quick: 0.45, size: 0.046, c: 0xc8f060, c2: 0xffd060, k: 1.5, light: 1, beat: 1, heat: 0, mist: 0.75 },
  { n: 0.5, top: 6, up: 0.85, far: 0.55, quick: 1.1, size: 0.05, c: 0xff8a2a, c2: 0xff4a10, k: 3.4, light: 1, beat: 0, heat: 1, mist: 0.42 },
  { n: 1, top: 7, up: -0.75, far: 0.45, quick: 0.7, size: 0.05, c: 0xf4faff, c2: 0xd4e6fa, k: 1.15, light: 0, beat: 0, heat: 0, mist: 0.6 },
  { n: 0.34, top: 3.6, up: -0.04, far: 0.6, quick: 0.35, size: 0.024, c: 0xffd890, c2: 0xffb860, k: 1.5, light: 1, beat: 0.35, heat: 0, mist: 0.4 },
  { n: 0.24, top: 3.4, up: 0.1, far: 0.8, quick: 0.4, size: 0.036, c: 0xa890ff, c2: 0x70d8ff, k: 1.6, light: 1, beat: 0.6, heat: 0, mist: 0.7 }];

const PUSH = `uniform vec4 uW[${WAKE}]; uniform vec4 uG;
vec3 shove(vec2 p) { vec2 s = vec2(0.0); float hole = 0.0; for (int i = 0; i < ${WAKE}; i++) { vec2 d = p - uW[i].xy; float q = dot(d, d), k = uW[i].z * exp(-q / uW[i].w); s += (d + vec2(-d.y, d.x) * 0.55) / sqrt(q + 0.05) * k; hole = max(hole, k); }
  vec2 g = p - uG.xy; float r = length(g) + 0.01, w = uG.w * exp(-pow((r - uG.z) / 2.2, 2.0)); s += g / r * w * 1.6; hole = max(hole, uG.w * smoothstep(uG.z + 1.0, uG.z - 2.5, r)); return vec3(s, min(1.0, hole)); }`;
const seeds = n => { const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const s = Math.sin(i * 91.7 + k * 217.3 + 4.1) * 43758.5453; a[i * 4 + k] = k === 3 ? (i + 0.5) / n : s - Math.floor(s); } return a; };
const cards = n => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.setAttribute('aS', new T.InstancedBufferAttribute(seeds(n), 4)); g.instanceCount = n; return g; };

export function makeDrift(root) {
  const D = {}, wake = Array.from({ length: WAKE }, () => new T.Vector4(0, 0, 0, 1)), S = { uT: { value: 0 }, uAt: { value: new T.Vector2() }, uW: { value: wake }, uG: { value: new T.Vector4(0, 0, 0, 0) } };
  /* ---- the specks ---- */
  const U = { ...S, uN: { value: 0 }, uTop: { value: 1 }, uUp: { value: 0 }, uFar: { value: 1 }, uQ: { value: 1 }, uS: { value: 0.05 }, uC: { value: new T.Color() }, uC2: { value: new T.Color() }, uK: { value: 1 }, uL: { value: 1 }, uB: { value: 0 }, uH: { value: 0 } };
  const specks = new T.Mesh(cards(N), new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, vertexShader: `attribute vec4 aS; uniform float uT, uN, uTop, uUp, uFar, uQ, uS, uB, uH; uniform vec2 uAt; varying vec2 vU; varying float vA, vM, vH; ${PUSH}
void main() { vU = position.xy * 2.0; vM = fract(aS.w * 37.0); if (aS.w > uN) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float h = fract(aS.y + uT * uUp / uTop * (0.6 + 0.8 * aS.x)), q = uT * uQ; vec2 box = vec2(${BOX[0].toFixed(1)}, ${BOX[2].toFixed(1)});
  vec3 p = vec3(aS.x * box.x, h * uTop, aS.z * box.y); p.xz += uFar * vec2(sin(q * (0.7 + aS.z) + aS.x * 40.0) + 0.5 * sin(q * 2.3 + aS.z * 60.0), cos(q * (0.6 + aS.x) + aS.z * 40.0) + 0.5 * cos(q * 1.9 + aS.x * 60.0)) + vec2(0.25, 0.12) * uT * abs(sign(uUp)); p.y += 0.22 * uFar * sin(q * 1.3 + aS.x * 50.0) + 0.12;
  vec2 low = uAt - box * 0.5; p.xz = low + mod(p.xz - low, box); vec3 s = shove(p.xz); p.xz += s.xy * 0.9; p.y += s.z * 0.35;
  vec4 v = viewMatrix * vec4(p, 1.0); float d = -v.z, on = 0.5 + 0.5 * sin(uT * (0.9 + 1.1 * aS.z) + aS.x * 80.0); on = mix(1.0, smoothstep(0.35, 0.95, on), uB); vH = mix(1.0, 1.0 - h, uH);
  vA = on * smoothstep(1.7, 4.0, d) * (1.0 - smoothstep(10.5, 13.5, length(p.xz - uAt))) * smoothstep(0.0, 0.08, h) * (1.0 - smoothstep(0.86, 1.0, h)); float size = uS * (0.55 + 0.9 * aS.z) * (0.75 + 0.25 * on) * mix(1.0, 0.45 + 0.55 * vH, uH) * min(1.0, 0.35 + d * 0.09);
  v.xy += position.xy * 2.0 * size * mix(1.0, 2.6, step(0.5, uB) + step(0.5, uH)); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform vec3 uC, uC2; uniform float uK, uL, uB, uH; varying vec2 vU; varying float vA, vM, vH; void main() { float r = length(vU); if (r > 1.0) discard; float halo = step(0.5, uB) + step(0.5, uH), core = 1.0 - smoothstep(0.12, 0.34, r), soft = 1.0 - smoothstep(0.35, 1.0, r), a = vA * mix(soft, core + 0.13 * (1.0 - r) * (1.0 - r), min(1.0, halo)); if (a < 0.004) discard; vec3 c = mix(uC, uC2, vM) * uK * mix(1.0, 0.25 + 1.1 * vH * vH, uH); gl_FragColor = vec4(c, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - uL)); }` })); specks.frustumCulled = false; specks.renderOrder = 5; root.add(specks);
  /* ---- the mist along the ground ---- */
  const tex = (() => { const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), d = g.createImageData(S, S), R = Array.from({ length: 4096 }, (_, i) => { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s); }), n = (x, y, p) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (i, j) => R[((i % p + p) % p) + ((j % p + p) % p) * 61 & 4095]; return (q(X, Y) * (1 - a) + q(X + 1, Y) * a) * (1 - b) + (q(X, Y + 1) * (1 - a) + q(X + 1, Y + 1) * a) * b; };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, v = y / S, f = n(u * 4, v * 4, 4) * 0.5 + n(u * 8, v * 8, 8) * 0.28 + n(u * 16, v * 16, 16) * 0.15 + n(u * 32, v * 32, 32) * 0.07, i = (y * S + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = f * 255; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t; })();
  D.noise = tex;
  const V = { ...S, map: { value: tex }, uC: { value: new T.Color() }, uK: { value: 0 } };
  const mist = new T.Mesh(cards(M), new T.ShaderMaterial({ uniforms: V, transparent: true, depthWrite: false, vertexShader: `attribute vec4 aS; uniform float uT; uniform vec2 uAt; varying vec2 vU, vP; varying float vA, vY; varying vec3 vS; ${PUSH}
void main() { vU = position.xy + 0.5; float box = ${MBOX.toFixed(1)}; vec2 c = aS.xz * box + vec2(0.34, 0.16) * uT * (0.6 + 0.8 * aS.y), low = uAt - box * 0.5; c = low + mod(c - low, box); vec2 size = vec2(6.0 + 5.0 * aS.y, 1.0 + 0.8 * fract(aS.y * 7.0)); vec3 s = shove(c); c += s.xy * 0.8;
  vec4 v = viewMatrix * vec4(c.x, size.y * 0.42, c.y, 1.0); vec3 rt = vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]); vec3 w = vec3(c.x, size.y * 0.42 + position.y * size.y, c.y) + normalize(rt) * position.x * size.x; vP = w.xz; vY = w.y; float d = -v.z; vS = vec3(aS.x * 9.0, aS.z * 9.0, 0.0);
  vA = smoothstep(1.8, 5.5, d) * (1.0 - smoothstep(box * 0.34, box * 0.48, length(c - uAt))); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 uC; uniform float uK, uT; varying vec2 vU, vP; varying float vA, vY; varying vec3 vS; ${PUSH}
void main() { vec3 s = shove(vP); vec2 q = vec2(vU.x * 1.5, vU.y * 0.3) + vS.xy + s.xy * 0.16; float a = texture2D(map, q + vec2(-uT * 0.012, uT * 0.006)).r * 0.6 + texture2D(map, q * 2.3 + vec2(uT * 0.02, -uT * 0.013)).r * 0.4; vec2 e = vU * 2.0 - 1.0;
  a = smoothstep(0.3, 0.8, a) * (1.0 - e.x * e.x) * (1.0 - smoothstep(0.1, 1.0, e.y)) * smoothstep(0.0, 0.35, vY) * vA * uK * (1.0 - 0.88 * s.z); if (a < 0.004) discard; gl_FragColor = vec4(uC, a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); mist.frustumCulled = false; mist.renderOrder = 4; root.add(mist);

  let L = 0, amt = 1, at = 0, lx = 0, lz = 0, last = 0; const gust = { t: -1, x: 0, z: 0, k: 0, go: 8, far: 14 };
  /* a land is laid out; haze: the colour of its mist */
  D.land = (k, haze) => { const A = AIR[L = k]; U.uN.value = A.n; U.uTop.value = A.top; U.uUp.value = A.up; U.uFar.value = A.far; U.uQ.value = A.quick; U.uS.value = A.size; U.uC.value.setHex(A.c); U.uC2.value.setHex(A.c2); U.uK.value = A.k; U.uL.value = A.light; U.uB.value = A.beat; U.uH.value = A.heat; V.uC.value.copy(haze); for (const w of wake) w.z = 0; S.uG.value.w = 0; gust.t = -1; };
  /* the air is blown away from a spot; k: how hard, far: how many metres it runs */
  D.gust = (x, z, k = 1, far = 14, go = 9) => { Object.assign(gust, { t: 0, x, z, k, far, go }); };
  /* inside: in a stronghold, where there is less mist; day: once the sun is back, less glows. calm: nothing moves */
  D.tick = (t, dt, x, z, calm, inside, day = 0) => {
    specks.visible = mist.visible = !calm; if (calm) return; S.uT.value = t % 3600; S.uAt.value.set(x, z); amt += ((inside ? 0.35 : 1) - amt) * Math.min(1, dt * 0.8); V.uK.value = AIR[L].mist * amt * (1 - 0.6 * day); U.uN.value = AIR[L].n * (0.4 + 0.6 * amt) * (1 - 0.7 * day * U.uB.value);
    for (let i = 1; i < WAKE; i++) wake[i].z *= Math.exp(-dt * 1.15); if (Math.hypot(x - lx, z - lz) > 5) for (const w of wake) w.z = 0;
    if (Math.hypot(x - lx, z - lz) > 0.75 || (t - last > 0.6 && Math.hypot(x - lx, z - lz) > 0.15)) { at = at % (WAKE - 1) + 1; wake[at].set(lx, lz, Math.min(0.85, 0.35 + Math.hypot(x - lx, z - lz) / Math.max(0.05, t - last) * 0.12), 0.8); lx = x; lz = z; last = t; } wake[0].set(x, z, 0.8, 0.9);   /* where the hero stands, and the last few places he stood */
    if (gust.t >= 0) { gust.t += dt; const r = gust.go * gust.t * (1 - 0.3 * Math.min(1, gust.t)), k = 1 - r / gust.far; if (k <= 0 || gust.t > 6) { gust.k *= Math.exp(-dt * 0.7); S.uG.value.w = gust.k * 0.6; if (gust.k < 0.03) { gust.t = -1; S.uG.value.w = 0; } } else S.uG.value.set(gust.x, gust.z, r, gust.k * (0.6 + 0.4 * k)); } };
  D.U = U; D.V = V; D.parts = [specks, mist]; return D;
}
