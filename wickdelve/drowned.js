/* The drowned inside Mother Mire: grey arms that break out of her in the second half of the fight, and that reach up out of the mud. One shape, bent two ways. */
import * as T from './three.module.min.js';
import { tube, Pile, blend, n3 } from './sculpt.js';
let kit = null;
function arm(bend) {   /* about one metre from the shoulder at the root to the fingertips, growing up along y */
  const skin = (a, v) => blend(blend(0x1a1a10, 0x59604a, 0.25 + 0.75 * v), 0x8a8f78, 0.5 * n3(a * 2, v * 9)), B = bend, L = [], el = [0.02, 0.4, 0.05 * B], wr = [0.05 * B, 0.72, 0.17 * B];
  L.push(tube([[0, -0.12, 0, 0.055, 0.06], [0, 0.05, 0.01, 0.058, 0.062], [0.01, 0.22, 0.03 * B, 0.05, 0.052], [...el, 0.042, 0.046], [0.03, 0.5, 0.09 * B, 0.044, 0.04], [0.045 * B, 0.62, 0.14 * B, 0.032, 0.028], [...wr, 0.027, 0.022], [wr[0], 0.75, wr[2] + 0.012, 0.03, 0.02]], 12, 26, { col: skin, bump: (a, v) => (n3(a * 2, v * 14, B) - 0.5) * 0.3 + 0.12 * Math.sin(a * 4) * v }));
  L.push(tube([[wr[0], 0.72, wr[2], 0.026, 0.018], [wr[0], 0.77, wr[2] + 0.015, 0.042, 0.018], [wr[0], 0.82, wr[2] + 0.03, 0.044, 0.016], [wr[0], 0.845, wr[2] + 0.036, 0.03, 0.01]], 12, 8, { col: skin }));
  [[-0.036, 0.13, -0.05], [-0.012, 0.155, -0.01], [0.013, 0.15, 0.015], [0.035, 0.12, 0.05]].forEach(([x, l, sp], i) => { const c = 0.05 + 0.035 * ((i * 7) % 3) * B; L.push(tube([[wr[0] + x, 0.82, wr[2] + 0.03, 0.012], [wr[0] + x + sp * 0.4, 0.82 + l * 0.45, wr[2] + 0.04, 0.0115], [wr[0] + x + sp * 0.8, 0.82 + l * 0.75, wr[2] + 0.04 + c * 0.7, 0.0095], [wr[0] + x + sp, 0.82 + l * 0.85, wr[2] + 0.04 + c * 1.5, 0.003]], 7, 9, { col: (a, v) => blend(skin(a, 1), 0x14120c, v * v), bump: (a, v) => 0.25 * Math.max(0, Math.cos(v * 18)) })); });
  L.push(tube([[wr[0] + 0.03, 0.755, wr[2] + 0.02, 0.014], [wr[0] + 0.075, 0.79, wr[2] + 0.05, 0.012], [wr[0] + 0.085, 0.84, wr[2] + 0.085, 0.003]], 7, 7, { col: skin }));
  return new Pile().one(L);
}
export function drowned() { return kit || (kit = { a: arm(1), b: arm(-0.6), m: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, side: T.DoubleSide, emissive: 0x0b1408 }) }); }
/* where they break out of her: [x, y, z in her trunk's own space, lean forward, lean sideways, size, shape] */
export const OUT = [[0.2, 0.86, -0.3, -0.55, -0.35, 0.62, 0], [-0.22, 0.84, -0.28, -0.45, 0.5, 0.58, 1], [0.02, 0.98, -0.34, -0.8, 0.05, 0.7, 0], [0.33, 0.5, -0.16, -0.35, -1.15, 0.52, 1], [-0.34, 0.46, -0.14, -0.3, 1.2, 0.55, 0], [0.1, 0.32, 0.36, 1.25, -0.25, 0.4, 1], [-0.12, 0.42, 0.36, 1.05, 0.35, 0.36, 0]];
