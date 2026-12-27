/* The two fighters' sculpted bodies: one skin over the joints that every move already drives (hero.js), so moves, blows and weapons stay as they are.
   Every point is kept twice: as it was sculpted, and drawn in to just inside the older body, which is the measure all armour was cut to (gearlook.js).
   Under each piece that is worn the skin is drawn in, so found armour sits as it always did, and shoulder plates, bracers and knee plates vanish under it.
   Until a body has arrived, or if it never comes, the older one is used. */
import * as T from './three.module.min.js';
import { sculpted } from './bodies.js';
import { faceShader, faceValues, makeFace } from './face.js';
export const HEROES3D = [sculpted({ dir: 'wren3d', name: 'Wren', plain: true, metal: 0.55, tint: 0.8 }), sculpted({ dir: 'sorrel3d', name: 'Sorrel', plain: true, metal: 0.55, tint: 0.7 })];
if (typeof document !== 'undefined') HEROES3D[0].fetch().then(() => HEROES3D[1].fetch());   /* both heroes stay */
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* which part of the outfit an outfit's colour dyes: his trousers, her red vest */
const DYE = ['smoothstep(.5, .56, vHp.y) * smoothstep(1.06, 1.0, vHp.y) * smoothstep(.26, .22, abs(vHp.x)) * smoothstep(1.9, 1.5, q.r / (q.b + .004)) * 0.75', 'smoothstep(1.5, 1.44, vHp.y) * smoothstep(.84, .88, vHp.y) * smoothstep(2.1, 3.0, q.r / (q.g + .004)) * smoothstep(2.6, 1.9, q.g / (q.b + .004))'];
/* his left arm was sculpted under steel. When a coat takes the steel's place, the arm that shows below the sleeve has skin again */
const BARE = '\n  if (uBare > 0.0 && vHp.x > 0.17 && vHp.y > 1.2 && vHp.y < 1.62) { vec3 q = diffuseColor.rgb; bareK = smoothstep(2.3, 1.7, q.r / (q.b + .004)) * smoothstep(1.2, 1.24, vHp.y); diffuseColor.rgb = mix(q, vec3(.36, .165, .09), bareK); }';
function cloth(R, who, dye, bare, look) {
  const { map, normalMap, rough, spec, H } = R, m = new T.MeshStandardMaterial({ map, normalMap, roughnessMap: rough, metalnessMap: rough, roughness: 1, metalness: spec.metal, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.07 }); m.color.setScalar(spec.tint); m.normalScale.setScalar(1.15);
  m.onBeforeCompile = s => { s.uniforms.uDye = dye.c; s.uniforms.uAmt = dye.a; s.uniforms.uBare = bare; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHp;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvHp = position * ${H.scale.toFixed(5)};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHp; uniform vec3 uDye; uniform float uAmt, uBare; float bareK = 0.0;').replace('#include <map_fragment>', `#include <map_fragment>\n  if (uAmt > 0.0) { vec3 q = diffuseColor.rgb; float l = dot(q, vec3(.3, .59, .11)), k = ${DYE[who]}; diffuseColor.rgb = mix(q, uDye * (l * 3.0 + .004), uAmt * k); }${who ? '' : BARE}`).replace('#include <normal_fragment_maps>', 'vec3 plainN = normal;\n#include <normal_fragment_maps>\nnormal = normalize(mix(normal, plainN, bareK)); roughnessFactor = mix(roughnessFactor, 0.62, bareK); metalnessFactor *= 1.0 - bareK; roughnessFactor = mix(roughnessFactor, 0.6, faceK); metalnessFactor *= 1.0 - faceK;'); faceShader(s, who, look, H.scale); };
  m.customProgramCacheKey = () => 'hero3d' + who; return m;
}
/* how much each point belongs under coat, grips, boots, knee plates and cap; worked out once from the joints it follows */
function zones(R) {
  const { H, g } = R, J = g.attributes.skinIndex, W = g.attributes.skinWeight, P = R.home, n = H.n, Z = { coat: new Float32Array(n), grips: new Float32Array(n), boots: new Float32Array(n), knee: new Float32Array(n), cap: new Float32Array(n), helm: new Float32Array(n), trunk: new Float32Array(n), pit: new Float32Array(n), elbow: new Float32Array(n) }, of = H.names.map(k => k.replace(/[LR]$/, '')), top = H.piv.head[1], kn = H.piv.shinL[1];
  for (let i = 0; i < n; i++) { const w = { body: 0, chest: 0, head: 0, arm: 0, fore: 0, leg: 0, shin: 0, foot: 0 }; for (let c = 0; c < 4; c++) w[of[J.getComponent(i, c)]] += W.getComponent(i, c); const y = P[i * 4 + 1] / 32767 * H.scale, z = P[i * 4 + 2] / 32767 * H.scale, t = w.body + w.chest, face = step(0.02, 0.05, z) * step(top + 0.2, top + 0.17, y), k = step(kn - 0.13, kn - 0.1, y);
    Z.pit[i] = 0.55 * Math.min(1, 5 * t * w.arm); Z.trunk[i] = t * step(top - 0.03, top - 0.07, y); Z.coat[i] = Math.min(1, t + w.arm + w.leg * step(kn + 0.04, kn + 0.1, y)); Z.grips[i] = step(0.35, 0.6, w.fore); Z.elbow[i] = Math.max(0, w.fore - Z.grips[i]); Z.boots[i] = (w.shin + w.foot) * (1 - k); Z.knee[i] = (w.shin + w.leg * step(kn + 0.1, kn + 0.06, y)) * k; Z.cap[i] = w.head * (1 - face); Z.helm[i] = w.head * face; }
  return Z;
}
/* puts the skin of fighter `who` on the joints K. Returns { mesh, mat, wear(state) } */
export function dress(who, K, dye) {
  const R = HEROES3D[who].body; if (!R) return null; const { H, g } = R; if (!R.home) { R.home = g.attributes.position.array.slice(); R.zones = zones(R); }
  const at = { body: K.body, chest: K.chest, head: K.head }; for (const [e, A, L] of [['L', K.L, K.l], ['R', K.R, K.r]]) Object.assign(at, { ['arm' + e]: A.a, ['fore' + e]: A.e, ['leg' + e]: L.a, ['shin' + e]: L.e, ['foot' + e]: L.f });
  const bare = { value: 0 }, look = faceValues(), mat = cloth(R, who, dye, bare, look), o = new T.SkinnedMesh(g, mat), inv = H.names.map(k => new T.Matrix4().makeTranslation(...H.piv[k].map(v => -v)).scale(new T.Vector3(H.scale, H.scale, H.scale)));
  o.name = HEROES3D[who].dir; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.userData.only = true; o.userData.look = look; K.rig.add(o); o.bind(new T.Skeleton(H.names.map(k => at[k]), inv), new T.Matrix4());
  const full = () => g.setDrawRange(0, H.near); o.onBeforeShadow = () => g.setDrawRange(H.near, H.low); o.onAfterShadow = full; let was = '';
  /* on: { coat, grips, boots, knee, cap, helm (the face too): true where something covers it; hollow: the piece has a trunk of its own */
  const wear = on => { const key = Object.keys(on).filter(k => on[k]).join(); if (key === was && g.userData.worn === key) return; was = g.userData.worn = key;   /* the shape is shared with whoever else is this fighter: kin.js */ bare.value = on.coat ? 1 : 0; const P = g.attributes.position, a = P.array, h = R.home, t = R.tuk, Z = R.zones, L = ['coat', 'grips', 'boots', 'knee', 'cap', 'helm'].filter(k => on[k]).map(k => Z[k]); if (on.coat && on.grips) L.push(Z.elbow);
    for (let i = 0; i < H.n; i++) { let f = 0; for (const z of L) f += z[i]; f = Math.min(1, f); const p = i * 4, q = i * 3; for (let c = 0; c < 3; c++) a[p + c] = Math.round(h[p + c] + (t[q + c] - h[p + c]) * f); if (on.coat && Z.pit[i] > 0.01) { const b = H.piv[h[p] > 0 ? 'armL' : 'armR'], k = Z.pit[i], e = 32767 / H.scale; for (let c = 0; c < 3; c++) a[p + c] = Math.round(a[p + c] + (b[c] * e - a[p + c]) * k); }   /* where the arm meets the trunk the skin gives, and armour does not */
      if (on.hollow && Z.trunk[i] > 0) { const k = 1 - 0.7 * Z.trunk[i]; a[p] = Math.round(a[p] * k); a[p + 2] = Math.round(a[p + 2] * k); } } P.needsUpdate = true; };
  return { mesh: o, mat, wear, face: makeFace(look), look };
}
