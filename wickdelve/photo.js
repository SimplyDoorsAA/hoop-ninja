/* The photographs of real ground (surfaces.js) as the land's shader wants them: the picture itself, and a second one of numbers worked out from it (its slopes, its height, its tone), so that the lamp catches the same stones and tufts one sees.
   Only the pictures of the land one stands in are kept. */
import { SURF } from './surfaces.js';
import { soon, waiting } from './soon.js';
/* each land: its ground, and how many of its tiles go into a metre; how strong its relief is. The road is the same photograph everywhere, in the land's own colour */
export const GROUND = [['moor', 0.36, 2.2], ['mud', 0.3, 2.6], ['burnt', 0.25, 2.4], ['snow', 0.24, 1.7], ['moor', 0.36, 2.2], ['mud', 0.32, 2.2]], ROAD = ['path', 0.34, 1.8];
const open = src => new Promise((yes, no) => { const i = new Image(); i.onload = () => yes(i); i.onerror = no; i.src = src; });
/* numbers from a picture: what is lighter counts as higher */
const breath = () => new Promise(r => setTimeout(r, 0));   /* a frame may be drawn in between */
async function numbers(T, img, k) {
  const S = 1024, N = S * S, w = S - 1, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, S, S); const p = g.getImageData(0, 0, S, S).data, h = new Float32Array(N), f = new Float32Array(N); let m = 0, v = 0; await breath();
  for (let o = 0; o < N; o++) { h[o] = (p[o * 4] * 0.3 + p[o * 4 + 1] * 0.59 + p[o * 4 + 2] * 0.11) / 255; m += h[o]; } m /= N; for (let o = 0; o < N; o += 7) v += (h[o] - m) ** 2; const e = 0.2 / Math.sqrt(v * 7 / N);
  for (let y = 0; y < S; y++) { if (y % 200 === 0) await breath(); const a = y * S, u = ((y - 1) & w) * S, d = ((y + 1) & w) * S; for (let x = 0; x < S; x++) { const l = (x - 1) & w, r = (x + 1) & w; f[a + x] = 0.5 + ((h[a + x] * 2 + h[a + l] + h[a + r] + h[u + x] + h[d + x]) / 6 - m) * e; } }
  const q = new Uint8Array(N * 4), t8 = n => n < 0 ? 0 : n > 1 ? 255 : n * 255; for (let y = 0; y < S; y++) { if (y % 200 === 0) await breath(); const a = y * S, u = ((y - 1) & w) * S, d = ((y + 1) & w) * S; for (let x = 0; x < S; x++) { const o = a + x; q[o * 4] = t8(0.5 + (f[a + ((x + 1) & w)] - f[a + ((x - 1) & w)]) * k * 0.5); q[o * 4 + 1] = t8(0.5 + (f[d + x] - f[u + x]) * k * 0.5); q[o * 4 + 2] = t8(f[o]); q[o * 4 + 3] = t8(0.5 + (h[o] - m) * e); } }
  const t = new T.DataTexture(q, S, S); return dress(T, t);
}
const dress = (T, t) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.flipY = false; t.needsUpdate = true; return t; };
export function makePhotos(T, U) {
  const F = { ready: Promise.resolve(), name: '' }; let ask = 0;
  /* plain earth until the pictures are open */ { const t = new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; const n = new T.DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1); n.needsUpdate = true; U.uGnd.value = U.uRoad.value = t; U.uGndN.value = U.uRoadN.value = n; for (const k of ['uGndK', 'uRoadK']) U[k].value.set(4.63, 4.63, 4.63, 0.36); }
  const get = async (name, k) => { const img = await open(SURF[name][0]), t = dress(T, new T.Texture(img)); t.colorSpace = T.SRGBColorSpace; return [t, await numbers(T, img, k)]; };
  const road = get(ROAD[0], ROAD[2]).then(([t, n]) => { U.uRoad.value = t; U.uRoadN.value = n; U.uRoadK.value.set(...SURF[ROAD[0]][1].map(v => 1 / v), ROAD[1]); });
  F.load = band => { const [name, scale, k] = GROUND[band % GROUND.length], me = ++ask; if (name === F.name) { U.uGndK.value.w = scale; return; }
    F.ready = Promise.all([get(name, k), road]).then(([[t, n]]) => { if (me !== ask) { t.dispose(); n.dispose(); return; } if (F.name) for (const u of ['uGnd', 'uGndN']) U[u].value.dispose(); U.uGnd.value = t; U.uGndN.value = n; U.uGndK.value.set(...SURF[name][1].map(v => 1 / v), scale); F.name = name; }).catch(e => console.warn('photo: ' + e)); };
  return F;
}
/* Bark, rock, and old boards laid with their grain along x: six of them, edge to edge, without the gaps between. The painted pictures of trees, chests and buildings take these over once they are open.
   use(bark, boards, rock) runs after whatever was still being painted */
let woods = null;
export function timber(use) {
  if (!woods) woods = Promise.all([open(SURF.bark[0]), open(SURF.wood[0]), open(SURF.rock[0])]).then(([bark, w, rock]) => { const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }), W = w.width, one = W / 6; g.translate(0, S); g.rotate(-Math.PI / 2); for (let k = 0; k < 6; k++) g.drawImage(w, k * one + one * 0.075, 0, one * 0.85, W, k * S / 6, 0, S / 6 + 1, S); return [bark, c, rock]; });
  woods.then(([b, c, r]) => { const f = () => use(b, c, r); if (waiting()) soon(f); else f(); }).catch(e => console.warn('photo: ' + e));
}
/* the tones of a picture, row by row, about 0.5 */
export function tones(img, w, h, soft = 1) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, w, h); const p = g.getImageData(0, 0, w, h).data, o = new Float32Array(w * h); let m = 0, v = 0; for (let q = 0; q < o.length; q++) { o[q] = p[q * 4] * 0.3 + p[q * 4 + 1] * 0.59 + p[q * 4 + 2] * 0.11; m += o[q]; } m /= o.length; for (let q = 0; q < o.length; q += 5) v += (o[q] - m) ** 2; const k = 0.19 * soft / Math.sqrt(v * 5 / o.length); for (let q = 0; q < o.length; q++) o[q] = Math.max(0, Math.min(1, 0.5 + (o[q] - m) * k)); return [o, p]; }
