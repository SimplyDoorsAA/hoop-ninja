/* Hills. The game itself is played on flat ground: walking, blows, shadows and light all reckon with a level floor, so nothing about a fight ever depends on a slope.
   Only the very last step of the picture knows better. When a corner of anything at all (grass, a wall, a monster, a spark) has been placed on the screen, it is moved up or
   down by the height of the land right under it, measured from where the hero stands. So everything follows the ground exactly, and nothing can float or sink.
   The heights lie in one small picture (a number for every metre) that every drawing program reads; three.js knows nothing of it. */
import { SIZE } from './land.js';
const { W, D, X0, Z0 } = SIZE, UNIT = 31, GW = W + 1, GD = D + 1;

export function makeRelief(T, renderer, scene, cam) {
  const X = { on: false, H: new Float32Array(GW * GD), ref: 0 }, gl = renderer.getContext(); let main = null;
  const at = X.raw = (x, z) => { const u = x - X0, v = z - Z0; if (u < 0 || v < 0 || u >= W || v >= D) return 0; const i = u | 0, j = v | 0, a = u - i, b = v - j, q = i + j * GW, H = X.H; return (H[q] * (1 - a) + H[q + 1] * a) * (1 - b) + (H[q + GW] * (1 - a) + H[q + GW + 1] * a) * b; };
  X.at = (x, z) => (X.on ? at(x, z) - X.ref : 0);   /* how much higher the picture of that spot lies than the hero's */
  if (!gl.createVertexArray || !gl.uniformBlockBinding) { X.set = () => {}; return X; }
  /* ----- every drawing program gets the one last step ----- */
  const TAIL = `
layout(std140) uniform LiftU { highp mat4 liftInv; highp vec4 liftUp; highp vec4 liftP; };
uniform highp sampler2D liftTex;
void main() { liftMain(); if (liftP.w > 0.5) { highp vec4 liftW = liftInv * gl_Position; gl_Position += liftUp * (textureLod(liftTex, (liftW.xz - vec2(${(X0 - 0.5).toFixed(1)}, ${(Z0 - 0.5).toFixed(1)})) / vec2(${GW}.0, ${GD}.0), 0.0).r - liftP.x); } }`;
  const src = gl.shaderSource.bind(gl); gl.shaderSource = (s, t) => { if (/^#version 300 es/.test(t) && t.includes('gl_Position') && !/#define SHADER_TYPE Mesh(Depth|Distance)Material/.test(t) && t.split('projectionMatrix').length > 2) t = t.replace(/void\s+main\s*\(\s*(void)?\s*\)/, 'void liftMain()') + TAIL; src(s, t); };   /* not for shadows (they are cast on the level) nor for pictures laid flat over the screen */
  const known = new WeakSet(), use = gl.useProgram.bind(gl); gl.useProgram = p => { use(p); if (p && !known.has(p)) { known.add(p); const l = gl.getUniformLocation(p, 'liftTex'); if (l) gl.uniform1i(l, UNIT); } };
  const was = gl.getParameter(gl.ACTIVE_TEXTURE), tex = gl.createTexture(), bits = new Uint16Array(GW * GD), flip = () => { gl.activeTexture(gl.TEXTURE0 + UNIT); gl.bindTexture(gl.TEXTURE_2D, tex); };
  const send = () => { const a = gl.getParameter(gl.ACTIVE_TEXTURE), f = gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL), p = gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL), al = gl.getParameter(gl.UNPACK_ALIGNMENT); flip(); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, GW, GD, 0, gl.RED, gl.HALF_FLOAT, bits);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, f); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, p); gl.pixelStorei(gl.UNPACK_ALIGNMENT, al); gl.activeTexture(a); }; send(); gl.activeTexture(was);
  const buf = gl.createBuffer(), num = new Float32Array(24); gl.bindBuffer(gl.UNIFORM_BUFFER, buf); gl.bufferData(gl.UNIFORM_BUFFER, 96, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, buf); let sent = false;
  const VP = new T.Matrix4(), IV = new T.Matrix4(), put = v => { num[23] = v ? 1 : 0; if (!v && !sent) return; sent = v; gl.bindBuffer(gl.UNIFORM_BUFFER, buf); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, num); };
  /* ----- only pictures of the open land, through the player's own eyes, are bent ----- */
  const draw = renderer.render.bind(renderer); let up = 0;
  renderer.render = (s, c) => {
    if (!X.on || s !== scene || c !== cam) { put(false); draw(s, c); return; } if (X.who) X.ref = at(X.who.x, X.who.z);
    const low = X.at(c.position.x, c.position.z) + 0.6 - c.position.y, y = c.position.y; up = low > up ? low : Math.max(0, up + (Math.max(0, low) - up) * 0.1); if (up > 0.001) c.position.y += up;   /* on a steep bank the eye keeps above the grass */
    c.updateMatrixWorld(); VP.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); IV.copy(VP).invert(); IV.toArray(num, 0); num[16] = VP.elements[4]; num[17] = VP.elements[5]; num[18] = VP.elements[6]; num[19] = VP.elements[7]; num[20] = X.ref; put(true); main = c;
    try { draw(s, c); } finally { if (c.position.y !== y) { c.position.y = y; c.updateMatrixWorld(); } } };
  /* labels over heads, and "is it on the screen?", ask the same question in numbers */
  const proj = T.Vector3.prototype.project; T.Vector3.prototype.project = function (c) { if (c === cam && X.on) this.y += X.at(this.x, this.z); return proj.call(this, c); };
  const hit = T.Frustum.prototype.intersectsSphere, wide = new T.Sphere(); T.Frustum.prototype.intersectsSphere = function (s) { if (!X.on || inShade) return hit.call(this, s); wide.center.copy(s.center); if (s.radius > 9) wide.radius = s.radius + 3; else { wide.center.y += X.at(s.center.x, s.center.z); wide.radius = s.radius + 0.5; } return hit.call(this, wide); };
  let inShade = false; const dark = renderer.shadowMap.render; renderer.shadowMap.render = function (...a) { inShade = true; try { return dark.apply(this, a); } finally { inShade = false; } };   /* the lamp's shadows know nothing of hills */   /* what is just under the edge of the picture may be lifted into it */
  X.set = v => { X.on = !!v; if (v) { for (let k = 0; k < bits.length; k++) bits[k] = T.DataUtils.toHalfFloat(X.H[k]); send(); } };
  return X;
}
