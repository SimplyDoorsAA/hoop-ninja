/* Opens the shapes of props.js: from text to numbers, once each, when first asked for; and the picture they wear. */
import * as T from './three.module.min.js';
import { PIC, SHAPES } from './props.js';
const open = new Map();
export function shape(name) {
  let o = open.get(name); if (o) return o; const [n, f, size, data] = SHAPES[name], b = Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer; let at = 0; const take = (A, k) => { const a = new A(b, at, k); at += k * A.BYTES_PER_ELEMENT; return a; };
  const p = take(Int16Array, n * 3), u = take(Uint16Array, n * 2), v = take(Uint16Array, n * 2), q = take(Int8Array, n * 3), w = take(Uint8Array, n); at += at % 2; const i = take(Uint16Array, f * 3);
  o = { n, P: Float32Array.from(p, x => x / 32767 * size), U: Float32Array.from(u, x => x / 65535), V: Float32Array.from(v, x => x / 65535), N: Float32Array.from(q, x => x / 127), W: Float32Array.from(w, x => x / 255), I: i }; open.set(name, o); return o;
}
let pic = null;
export function propPic() {
  if (pic) return pic; const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.fillStyle = '#77736a'; g.fillRect(0, 0, 4, 4); pic = { value: dress(new T.Texture(c)) };
  const im = new Image(); im.onload = () => { const old = pic.value; pic.value = dress(new T.Texture(im)); old.dispose(); }; im.src = PIC; return pic;
}
const dress = t => { t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
