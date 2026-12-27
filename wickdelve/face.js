/* The two fighters' faces: they blink, wince when a blow lands, look strained when life is low, and shut their eyes when they fall.
   Nothing is loaded for it. The lids, the bared teeth and the lines are drawn over the painted skin where it already is, and brows, cheeks and lips are pushed a few millimetres.
   All places are in metres on the standing body, x to the fighter's left, as the painted face has them. */
/* eyes: [x, y, half its width, how far it opens up, and down]; fold: how far down the lid meets the lower one; lid, lash: colours; nose: where it starts, its tip and the lip below, and how far the tip comes down; brow, cheek: y; mouth: [x, y, half its width] */
const FACES = [
  { eyes: [[-0.0375, 1.6965, 0.0135, 0.0052, 0.0052], [0.0375, 1.6965, 0.0135, 0.0052, 0.0052]], fold: 0.62, lid: [0.082, 0.031, 0.019], lash: [0.006, 0.003, 0.002], nose: [1.702, 1.669, 1.640, 0.014], brow: 1.708, cheek: 1.672, mouth: [0.002, 1.6165, 0.024], from: 1.58 },
  { eyes: [[-0.0325, 1.651, 0.0125, 0.0055, 0.0068], [0.0365, 1.651, 0.0125, 0.0055, 0.0068]], fold: 0.8, lid: [0.026, 0.019, 0.017], lash: [0.002, 0.002, 0.002], nose: null, brow: 1.668, cheek: 1.625, mouth: [0.003, 1.5825, 0.022], from: 1.545 },
];
const f = v => v.toFixed(5), v3 = a => `vec3(${a.map(f).join()})`;
export const faceValues = () => ({ uShut: { value: 0 }, uPain: { value: 0 } });
/* adds the face to a shader that already hands on vHp, the place on the standing body */
export function faceShader(s, who, u, scale) {
  const F = FACES[who], [mx, my, mw] = F.mouth; Object.assign(s.uniforms, u);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uPain;\nfloat near3(vec3 p, vec3 c, float r) { vec3 d = (p - c) / r; return exp(-dot(d, d)); }').replace('#include <begin_vertex>', `#include <begin_vertex>
  { vec3 p = position * SCALE; ${F.nose ? `if (abs(p.x) < 0.032) transformed.y -= ${f(F.nose[3])} / SCALE * smoothstep(0.032, 0.012, abs(p.x)) * clamp(min((${f(F.nose[0])} - p.y) / ${f(F.nose[0] - F.nose[1])}, (p.y - ${f(F.nose[2])}) / ${f(F.nose[1] - F.nose[2])}), 0.0, 1.0) * step(0.07, p.z);` : ''}   /* his nose was sculpted shorter than it is painted: it comes down to where the nostrils are */
    if (uPain > 0.0 && p.y > ${f(F.from - 0.03)} && p.z > 0.03) { float e = p.x < 0.0 ? -1.0 : 1.0; vec3 q = vec3(abs(p.x), p.yz), o = vec3(0.0);
    o += near3(q, vec3(0.016, ${f(F.brow)}, 0.11), 0.016) * vec3(-0.0025 * e, -0.0050, 0.0020);
    o += near3(q, vec3(0.044, ${f(F.brow + 0.004)}, 0.09), 0.016) * vec3(0.0, -0.0022, 0.0010);
    o += near3(q, vec3(0.040, ${f(F.cheek)}, 0.09), 0.018) * vec3(0.0, 0.0045, 0.0025);
    o += near3(q, vec3(${f(mw)}, ${f(my)}, 0.10), 0.014) * vec3(0.0035 * e, 0.0010, 0.0);
    o.y += near3(q, vec3(0.0, ${f(my + 0.007)}, 0.114), 0.013) * 0.0025 - near3(q, vec3(0.0, ${f(my - 0.012)}, 0.112), 0.018) * 0.0055;
    transformed += o * uPain / SCALE; } }`.replace(/SCALE/g, f(scale)));
  const eye = ([x, y, w, up, dn]) => `{ vec2 q = vHp.xy - vec2(${f(x)}, ${f(y)}); float a = q.x / ${f(w)}, b = 1.0 - a * a; if (b > 0.0) { float h = q.y, top = ${f(up)} * b, low = -${f(dn)} * b, sh = clamp(uShut, 0.0, 1.0), edge = mix(top, low * ${f(F.fold)}, sh), w = max(fwidth(h), 0.0003);
      float k = smoothstep(edge - w, edge + w, h) * smoothstep(top + 0.0008, top - 0.0042, h) * smoothstep(0.0, 0.6, b) * smoothstep(0.0, 0.12, sh); float r = (h - edge) / 0.0075; vec3 c = ${v3(F.lid)} * (0.75 + 0.6 * smoothstep(0.0, 0.5, r) - 0.65 * smoothstep(0.5, 1.15, r)) * (0.45 + 0.55 * b); c = mix(${v3(F.lash)}, c, smoothstep(0.0004, 0.0017, h - edge));
      faceC = mix(faceC, c, k); faceK = max(faceK, k); } }`;
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uShut, uPain; vec3 faceC = vec3(0.0); float faceK = 0.0;').replace('#include <map_fragment>', `#include <map_fragment>
  if (vHp.y > ${f(F.from)} && vHp.z > 0.06 && uShut + uPain > 0.0) {
    ${F.eyes.map(eye).join('\n    ')}
    if (uPain > 0.0) { vec2 q = vHp.xy - vec2(${f(mx)}, ${f(my)}); float a = q.x / ${f(mw)}, b = 1.0 - a * a; if (b > 0.0) { float o = 0.0030 * uPain * b, w = 0.0010, k = smoothstep(o + w, o - w, abs(q.y)) * smoothstep(0.1, 0.4, uPain);
      float gap = 0.72 + 0.28 * smoothstep(0.0, 0.5, abs(fract(q.x / 0.0056) - 0.5) * 2.0), up = smoothstep(-0.0008, 0.0008, q.y + 0.0004); vec3 c = mix(vec3(0.022, 0.006, 0.005), vec3(0.20, 0.155, 0.115) * gap, up * smoothstep(0.25, 0.95, b) * smoothstep(o, o * 0.3, q.y));
      faceC = mix(faceC, c, k); faceK = max(faceK, k); }
      /* the furrow between the brows, and the folds from nose to mouth */
      float n = exp(-pow((abs(vHp.x) - 0.0065) / 0.0014, 2.0)) * smoothstep(0.013, 0.004, abs(vHp.y - ${f(F.brow + 0.004)})); diffuseColor.rgb *= 1.0 - 0.45 * n * uPain; }
    diffuseColor.rgb = mix(diffuseColor.rgb, faceC, faceK);
  }`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= mix(texture2D(emissiveMap, vEmissiveMapUv).rgb, faceC, faceK);');
  return s;
}
/* what the face does from moment to moment. u: its values; step(dt, { hurt: 0 to 1, low: life is low, down: seconds since the fall }) */
export function makeFace(u) {
  let wait = 2, t = -1, pain = 0, shut = 0, twice = false; const BLINK = 0.2;
  return {
    step(dt, { hurt = 0, low = false, down = 0 } = {}) {
      const want = down > 0 ? (down < 0.9 ? 1 : 0) : Math.max(hurt > 0 ? 1 : 0, low ? 0.22 : 0); pain += (want - pain) * Math.min(1, dt * (want > pain ? 30 : 3.2)); if (pain < 0.004) pain = 0;
      if (t < 0) { wait -= dt; if (wait <= 0) { t = 0; twice = !twice && Math.random() < 0.18; wait = twice ? 0.12 : 2 + Math.random() * 3.6; } } else if ((t += dt) > BLINK) t = -1;
      const q = t < 0 ? 0 : t / BLINK, lid = q < 0.35 ? q / 0.35 : q < 0.5 ? 1 : (1 - q) / 0.5; shut += ((down > 0.6 ? 1 : 0) - shut) * Math.min(1, dt * 5);
      u.uPain.value = pain; u.uShut.value = Math.max(lid, shut, pain * 0.9);
    },
    /* a calm face with open eyes, for a picture. Returns what puts the face back */
    rest() { const a = u.uShut.value, b = u.uPain.value; u.uShut.value = u.uPain.value = 0; return () => { u.uShut.value = a; u.uPain.value = b; }; },
  };
}
