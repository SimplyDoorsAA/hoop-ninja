/* The last touch on every picture: bright things glow, the edges fall into shadow, dark parts lean cool and lit parts warm.
   It draws the world into a hidden picture first; if the device cannot do that, or falls behind, the plain picture is used. */
import * as T from './three.module.min.js';
const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export function makePost(renderer) {
  const X = { on: true }; let main = null, small = [], W = 0, H = 0; const S = new T.Scene(), C = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; S.add(quad);
  const mat = (fs, u, o = {}) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, ...o });
  const bright = mat(`uniform sampler2D t; uniform vec2 px; varying vec2 vUv; void main() { vec3 c = vec3(0.0); float w = 0.0; for (int i = -1; i <= 1; i += 2) for (int j = -1; j <= 1; j += 2) { vec3 s = min(texture2D(t, vUv + vec2(float(i), float(j)) * px).rgb, vec3(6.0)); float k = 1.0 / (1.0 + max(s.r, max(s.g, s.b))); c += s * k; w += k; } c /= w; float l = max(c.r, max(c.g, c.b)); c *= smoothstep(0.55, 1.5, l); gl_FragColor = vec4(c, 1.0); }`, { t: { value: null }, px: { value: new T.Vector2() } });
  const blur = mat(`uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main() { vec3 c = texture2D(t, vUv).rgb * 0.227; c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * 0.316; c += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }`, { t: { value: null }, d: { value: new T.Vector2() } });
  const last = mat(`uniform sampler2D t, a, b; uniform float k; varying vec2 vUv; void main() { vec3 c = texture2D(t, vUv).rgb; if (k > 0.0) { c += texture2D(a, vUv).rgb * 0.42 * k + texture2D(b, vUv).rgb * 0.5 * k; float l = dot(c, vec3(0.3, 0.59, 0.11)); c *= mix(vec3(0.93, 1.0, 1.1), vec3(1.05, 1.0, 0.95), smoothstep(0.0, 0.5, l)); vec2 q = vUv - 0.5; c *= 1.0 - smoothstep(0.32, 0.85, length(q * vec2(1.05, 0.95))) * 0.55; } gl_FragColor = vec4(c, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`, { t: { value: null }, a: { value: null }, b: { value: null }, k: { value: 1 } });
  const make = () => { const v = new T.Vector2(); renderer.getDrawingBufferSize(v); if (main && v.x === W && v.y === H) return; W = v.x; H = v.y; X.free(); const o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }; main = new T.WebGLRenderTarget(W, H, { ...o, samples: 4 }); small = [4, 4, 12, 12].map(d => new T.WebGLRenderTarget(Math.max(2, W / d | 0), Math.max(2, H / d | 0), { ...o, depthBuffer: false })); };
  X.free = () => { if (main) main.dispose(); for (const s of small) s.dispose(); main = null; small = []; };
  const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(S, C); };
  X.target = () => { if (!X.on) return null; make(); return main; };
  X.lite = false;   /* on a slow device the glow is left out; the picture still goes the same way, because drawing straight to the screen would need everything readied anew */
  X.shot = (scene, cam) => { if (!X.on) { renderer.setRenderTarget(null); renderer.render(scene, cam); return; } make(); const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(main); renderer.render(scene, cam); last.uniforms.t.value = main.texture; last.uniforms.a.value = small[0].texture; last.uniforms.b.value = small[2].texture; last.uniforms.k.value = 0; pass(last, null); renderer.shadowMap.autoUpdate = auto; };   /* a plain picture of one thing, without glow or dark edges */
  X.render = (scene, cam) => {
    if (!X.on) { renderer.render(scene, cam); return; }
    try { make(); renderer.setRenderTarget(main); renderer.render(scene, cam); const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
      if (!X.lite) { bright.uniforms.t.value = main.texture; bright.uniforms.px.value.set(1 / W, 1 / H); pass(bright, small[0]);
      const go = (from, tmp, to, s) => { blur.uniforms.t.value = from.texture; blur.uniforms.d.value.set(s / to.width, 0); pass(blur, tmp); blur.uniforms.t.value = tmp.texture; blur.uniforms.d.value.set(0, s / to.height); pass(blur, to); };
      go(small[0], small[1], small[0], 1); go(small[0], small[3], small[2], 1); go(small[2], small[3], small[2], 1.6); }
      last.uniforms.t.value = main.texture; last.uniforms.a.value = small[0].texture; last.uniforms.b.value = small[2].texture; last.uniforms.k.value = X.lite ? 0.001 : 1; pass(last, null); renderer.shadowMap.autoUpdate = auto;
    } catch (e) { X.on = false; renderer.setRenderTarget(null); X.free(); renderer.render(scene, cam); } };
  /* some devices cannot draw into such a picture */
  { const gl = renderer.getContext(); if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) X.on = false; }
  return X;
}
