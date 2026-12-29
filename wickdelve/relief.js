/* Hills. The game itself is played on flat ground: walking, blows, shadows and light all reckon with a level floor, so nothing about a fight ever depends on a slope.
   Only the very last step of the picture knows better. When a corner of anything at all (grass, a wall, a monster, a spark) has been placed on the screen, it is moved up or
   down by the height of the land right under it, measured from where the hero stands. So everything follows the ground exactly, and nothing can float or sink.
   The heights lie in one small picture (a number for every metre) that every drawing program reads; three.js knows nothing of it.
   On an iPad that picture once read as all noughts while the hero's own height was right: everything stood up to two metres too high, so his head left the screen and the eye sank under the ground.
   So the picture carries a mark that is new each time it is sent. A program that does not find the mark leaves the land flat, and the hero stays where he belongs.
   The mark is also looked for once the picture is sent; if it is missing the picture is sent another way, and if that fails too there are no hills, for the drawing and the camera alike. */
import { SIZE } from './land.js';
const { W, D, X0, Z0 } = SIZE, GW = W + 1, GD = D + 1, TH = GD + 1;   /* the last row holds the mark */

export function makeRelief(T, renderer, scene, cam) {
  const X = { on: false, H: new Float32Array(GW * GD), ref: 0, way: 0 }, gl = renderer.getContext(); let main = null;
  const at = X.raw = (x, z) => { const u = x - X0, v = z - Z0; if (u < 0 || v < 0 || u >= W || v >= D) return 0; const i = u | 0, j = v | 0, a = u - i, b = v - j, q = i + j * GW, H = X.H; return (H[q] * (1 - a) + H[q + 1] * a) * (1 - b) + (H[q + GW] * (1 - a) + H[q + GW + 1] * a) * b; };
  X.at = (x, z) => (X.on ? at(x, z) - X.ref : 0);   /* how much higher the picture of that spot lies than the hero's */
  if (!gl.createVertexArray || !gl.uniformBlockBinding) { X.set = () => {}; X.state = () => 'none'; return X; }
  /* ----- every drawing program gets the one last step ----- */
  const TAIL = `
layout(std140) uniform LiftU { highp mat4 liftInv; highp vec4 liftUp; highp vec4 liftP; };
uniform highp sampler2D liftTex;
void main() { liftMain(); if (liftP.w > 0.5 && abs(texelFetch(liftTex, ivec2(0, ${GD}), 0).r - liftP.z) < 0.25) { highp vec4 liftW = liftInv * gl_Position; highp vec2 liftA = (liftW.xz - vec2(${(X0 - 0.5).toFixed(1)}, ${(Z0 - 0.5).toFixed(1)})) / vec2(${GW}.0, ${TH}.0); liftA.y = min(liftA.y, ${((GD - 0.5) / TH).toFixed(6)}); gl_Position += liftUp * (textureLod(liftTex, liftA, 0.0).r - liftP.x); } }`;
  const src = gl.shaderSource.bind(gl); gl.shaderSource = (s, t) => { if (/^#version 300 es/.test(t) && t.includes('gl_Position') && !/#define SHADER_TYPE Mesh(Depth|Distance)Material/.test(t) && t.split('projectionMatrix').length > 2) t = t.replace(/void\s+main\s*\(\s*(void)?\s*\)/, 'void liftMain()') + TAIL; src(s, t); };   /* not for shadows (they are cast on the level) nor for pictures laid flat over the screen */
  /* two ways to hand the picture over: [how it is kept, its parts, numbers for each spot, the place it is bound to] */
  const WAYS = [[gl.R16F, gl.RED, 1, 31], [gl.RGBA16F, gl.RGBA, 4, 30]]; let known = new WeakSet(), unit = WAYS[0][3], tex = null, gen = 0, active = gl.getParameter(gl.ACTIVE_TEXTURE);
  const turnTo = gl.activeTexture.bind(gl), use = gl.useProgram.bind(gl), tell = p => { known.add(p); const l = gl.getUniformLocation(p, 'liftTex'); if (l) gl.uniform1i(l, unit); };
  gl.activeTexture = u => { active = u; turnTo(u); }; gl.useProgram = p => { use(p); if (p && !known.has(p)) tell(p); };
  const flip = () => { turnTo(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); turnTo(active); };
  const send = () => { const [kept, parts, n, u] = WAYS[X.way]; if (u !== unit) { turnTo(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, null); unit = u; known = new WeakSet(); const p = gl.getParameter(gl.CURRENT_PROGRAM); if (p) tell(p); }
    gen = gen % 500 + 1; const bits = new Uint16Array(GW * TH * n), half = T.DataUtils.toHalfFloat; for (let k = 0; k < GW * GD; k++) bits[k * n] = half(X.H[k]); for (let k = GW * GD; k < GW * TH; k++) bits[k * n] = half(gen);
    if (tex) gl.deleteTexture(tex); tex = gl.createTexture();   /* always a new one: writing over one that is in use is where it can go wrong */
    const f = gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL), p = gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL), al = gl.getParameter(gl.UNPACK_ALIGNMENT); turnTo(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2);
    gl.texStorage2D(gl.TEXTURE_2D, 1, kept, GW, TH); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GW, TH, parts, gl.HALF_FLOAT, bits); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, f); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, p); gl.pixelStorei(gl.UNPACK_ALIGNMENT, al); turnTo(active); };
  /* does the picture read back right? One point is drawn that reads the mark and the steepest height the way everything else does, and turns green if both are true */
  let probe = null; const reads = () => { if (!probe) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(3), 3)); const m = new T.RawShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, uniforms: { want: { value: new T.Vector4() } }, vertexShader: `precision highp float; in vec3 position; uniform highp sampler2D liftTex; uniform vec4 want; flat out float ok; void main() { float a = texelFetch(liftTex, ivec2(0, ${GD}), 0).r, b = textureLod(liftTex, (want.xy + 0.5) / vec2(${GW}.0, ${TH}.0), 0.0).r; ok = abs(a - want.z) < 0.25 && abs(b - want.w) < 0.05 ? 1.0 : 0.0; gl_Position = vec4(position.xy, 0.0, 1.0); gl_PointSize = 4.0; }`, fragmentShader: 'precision highp float; flat in float ok; out vec4 c; void main() { c = vec4(0.0, ok, 1.0, 1.0); }' });
      const pts = new T.Points(g, m); pts.frustumCulled = false; const sc = new T.Scene(); sc.add(pts); probe = { sc, m, cam: new T.Camera(), to: new T.WebGLRenderTarget(1, 1, { depthBuffer: false }), px: new Uint8Array(4) }; }
    let q = 0; for (let k = 0; k < GW * GD; k++) if (Math.abs(X.H[k]) > Math.abs(X.H[q])) q = k; probe.m.uniforms.want.value.set(q % GW, q / GW | 0, gen, X.H[q]);
    const was = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate; try { flip(); renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(probe.to); put(false); draw(probe.sc, probe.cam); renderer.readRenderTargetPixels(probe.to, 0, 0, 1, 1, probe.px); } finally { renderer.setRenderTarget(was); renderer.shadowMap.autoUpdate = auto; } return probe.px[2] < 128 || probe.px[1] > 128;   /* no blue: the point itself was not drawn, so nothing is known */ };
  let ask = [], seen = 0; X.sound = () => { while (X.on && !reads()) { if (X.way + 1 < WAYS.length) { X.way++; send(); } else { X.on = false; X.dead = true; } } return X.on; };
  X.state = () => (X.dead ? 'flat' : `way ${X.way + 1}`); X.break = () => { gl.deleteTexture(tex); tex = null; };   /* break: for the tests */
  const buf = gl.createBuffer(), num = new Float32Array(24); gl.bindBuffer(gl.UNIFORM_BUFFER, buf); gl.bufferData(gl.UNIFORM_BUFFER, 96, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, buf); let sent = false;
  const VP = new T.Matrix4(), IV = new T.Matrix4(), put = v => { num[23] = v ? 1 : 0; if (!v && !sent) return; sent = v; gl.bindBuffer(gl.UNIFORM_BUFFER, buf); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, num); };
  /* ----- only pictures of the open land, through the player's own eyes, are bent ----- */
  const draw = renderer.render.bind(renderer); let up = 0, wasX = 0, wasZ = 0;
  renderer.render = (s, c) => {
    if (!X.on || s !== scene || c !== cam) { put(false); draw(s, c); return; } if (X.who) X.ref = at(X.who.x, X.who.z);
    const low = X.at(c.position.x, c.position.z) + 0.6 - c.position.y, y = c.position.y; if (X.who) { if (Math.hypot(X.who.x - wasX, X.who.z - wasZ) > 6) up = 0; wasX = X.who.x; wasZ = X.who.z; } up = low > up ? low : Math.max(0, up + (Math.max(0, low) - up) * 0.1); if (up > 0.001) c.position.y += up;   /* on a steep bank the eye keeps above the grass */
    c.updateMatrixWorld(); VP.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); IV.copy(VP).invert(); IV.toArray(num, 0); num[16] = VP.elements[4]; num[17] = VP.elements[5]; num[18] = VP.elements[6]; num[19] = VP.elements[7]; num[20] = X.ref; num[22] = gen; flip(); put(true); if (++seen === ask[0]) { ask.shift(); put(false); if (!X.sound()) { draw(s, c); if (c.position.y !== y) { c.position.y = y; c.updateMatrixWorld(); } return; } num[22] = gen; flip(); put(true); }
    try { draw(s, c); } finally { if (c.position.y !== y) { c.position.y = y; c.updateMatrixWorld(); } } };
  /* labels over heads, and "is it on the screen?", ask the same question in numbers */
  const proj = T.Vector3.prototype.project; T.Vector3.prototype.project = function (c) { if (c === cam && X.on) this.y += X.at(this.x, this.z); return proj.call(this, c); };
  const hit = T.Frustum.prototype.intersectsSphere, wide = new T.Sphere(); T.Frustum.prototype.intersectsSphere = function (s) { if (!X.on || inShade || X.flat) return hit.call(this, s); wide.center.copy(s.center); if (s.radius > 9) wide.radius = s.radius + 3; else { wide.center.y += X.at(s.center.x, s.center.z); wide.radius = s.radius + 0.5; } return hit.call(this, wide); };
  let inShade = false; const dark = renderer.shadowMap.render; renderer.shadowMap.render = function (...a) { inShade = true; try { return dark.apply(this, a); } finally { inShade = false; } };   /* the lamp's shadows know nothing of hills */   /* what is just under the edge of the picture may be lifted into it */
  X.set = v => { X.on = !!v && !X.dead; if (X.on) { send(); seen = 0; ask = [2, 90, 600]; X.sound(); } };   /* looked at at once, and again when it has been in use for a while */
  return X;
}
