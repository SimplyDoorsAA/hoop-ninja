/* The fighters' weapons: a scarred set in iron, brass, bone and teal cloth for Wren, a slim dark set in gold and red for Sorrel, and the hand lantern.
   The shapes and colours are baked from the two weapon pictures (arms-skin.js). Looks only: length, reach, grip and string stay as they were. */
import * as T from './three.module.min.js';
import { SHEET, SHAPES } from './arms-skin.js';
import { stuff as smith, shaded } from './gearkit.js';
import { armShape } from './armlook.js';
const time = { value: 0 }, sway = { value: new T.Vector3() }, tint = { value: new T.Color(0, 0, 0) };
function shape(k) {
  const [n, m, sc, b64] = SHAPES[k], s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  const STEP = 28, p = new Float32Array(n * 3), v = new Float32Array(n * 4), nor = new Int8Array(n * 4), uv = new Uint16Array(n * 2), mt = new Uint8Array(n * 4), d = new DataView(u.buffer), f = sc / 32767;
  for (let i = 0; i < n; i++) { const o = i * STEP; for (let j = 0; j < 3; j++) { p[i * 3 + j] = d.getInt16(o + j * 2, true) * f; nor[i * 4 + j] = d.getInt8(o + 8 + j); v[i * 4 + j] = d.getInt16(o + 20 + j * 2, true) * f; }
    v[i * 4 + 3] = d.getInt16(o + 26, true) / 32767; uv[i * 2] = d.getUint16(o + 12, true); uv[i * 2 + 1] = d.getUint16(o + 14, true); for (let j = 0; j < 4; j++) mt[i * 4 + j] = u[o + 16 + j]; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new T.BufferAttribute(uv, 2, true)); g.setAttribute('aM', new T.BufferAttribute(mt, 4, true)); g.setAttribute('aV', new T.BufferAttribute(v, 4));
  g.setIndex(new T.BufferAttribute(new Uint16Array(u.buffer.slice(n * STEP, n * STEP + m * 2)), 1)); g.computeBoundingSphere(); return g;
}
/* Hanging things turn about their knot towards the ground, whichever way the weapon points, with a little lag and flutter. */
const HANG = `vec3 hang(vec3 p, bool dir){ if(aV.w<=0.) return p; vec3 q=dir?p:p-aV.xyz; mat3 M=mat3(modelMatrix); float l=dir?.05:length(q);
  vec3 w=vec3(0.,-1.,0.)-uSway*.55; float f=sin(uT*3.1+aV.y*40.)*.10+sin(uT*7.3+l*42.+aV.x*30.)*.09*step(.8,aV.w); w.xz+=vec2(f,f*.6);
  vec3 a=vec3(0.,-1.,0.), b=normalize(mix(a,normalize(transpose(M)*w),aV.w)+1e-4); vec3 x=cross(a,b); float c=dot(a,b); q=q*c+cross(x,q)+x*dot(x,q)/(1.+max(c,-.95)); return dir?q:q+aV.xyz; }`;
function stuff(map, emissive, glint) {
  const m = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.6, roughness: 1, metalness: 1, side: T.DoubleSide }); m.emissive = emissive; m.userData.glint = { value: glint }; m.userData.met = { value: new T.Color(1, 1, 1) }; m.userData.line = { value: new T.Color(0, 0, 0) };
  m.onBeforeCompile = s => { s.uniforms.uT = time; s.uniforms.uSway = sway; s.uniforms.uTint = tint; s.uniforms.uGlint = m.userData.glint; s.uniforms.uMet = m.userData.met; s.uniforms.uLine = m.userData.line;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aM, aV; varying vec4 vM; uniform float uT; uniform vec3 uSway;\n' + HANG).replace('#include <beginnormal_vertex>', 'vM=aM; vec3 objectNormal=hang(normal,true);').replace('#include <begin_vertex>', 'vec3 transformed=hang(position,false);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vM; uniform vec3 uTint, uMet, uLine; uniform float uGlint;').replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb*=mix(vec3(1.),uMet,smoothstep(.25,.7,vM.x));').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vM.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vM.x;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=emissive*vM.z*(.55+.9*vM.w)+diffuseColor.rgb*.09+vec3(.9,.95,1.)*vM.w*vM.w*uGlint+uTint*(vM.z*.10+vM.w*.55)+uLine*vM.w*vM.w;'); };
  m.customProgramCacheKey = () => 'arms'; return m;
}
export function makeArms(K) {
  const sheet = new T.Texture(); sheet.colorSpace = T.SRGBColorSpace; sheet.flipY = false; sheet.anisotropy = 8; const im = new Image(); im.onload = () => { sheet.image = im; sheet.needsUpdate = true; }; im.src = SHEET;
  const G = {}; for (const k in SHAPES) G[k] = shape(k);
  const M = { sword: stuff(sheet, K.steel.emissive, 0.06), axe: stuff(sheet, K.steel2.emissive, 0.06), bow: stuff(sheet, K.bowM.emissive, 0.06), rod: stuff(sheet, new T.Color(0), 0.05) }, parts = [];
  const put = (fam, to, m = M[fam]) => { const o = new T.Mesh(G[fam + 0], m); o.castShadow = o.receiveShadow = true; to.add(o); parts.push([o, fam, m]); return o; };
  put('sword', K.sword).rotation.y = -0.35; for (const a of [K.axR, K.axL, K.fly]) put('axe', a); put('bow', K.bowParts); put('rod', K.rodG);   // the sword's edge is turned into its cut
  const gemM = new T.MeshBasicMaterial({ map: sheet, color: 0x9fd8ff, toneMapped: false }); K.rodTip = put('gem', K.rodG, gemM); K.rodTip.castShadow = false;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.8)'); r.addColorStop(0.3, 'rgba(255,255,255,.28)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64);
  const halo = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true, opacity: 0.55 })); halo.position.y = 0.82; halo.scale.setScalar(0.36); K.rodG.add(halo); halo.material.color = gemM.color;
  /* the lantern: iron cage, brass bands, smoked glass, with the flame that was always in it */
  const lamp = new T.Mesh(G.lamp, M.rod); lamp.castShadow = false; K.lantern.add(lamp);
  const s = document.createElement('canvas'); s.width = 128; s.height = 64; const q = s.getContext('2d'); { const l = q.createLinearGradient(0, 0, 0, 64); l.addColorStop(0, 'rgba(40,20,8,.85)'); l.addColorStop(0.35, 'rgba(255,150,60,.34)'); l.addColorStop(0.75, 'rgba(255,190,100,.42)'); l.addColorStop(1, 'rgba(60,30,12,.8)'); q.fillStyle = l; q.fillRect(0, 0, 128, 64); for (let i = 0; i < 46; i++) { q.fillStyle = `rgba(${30 + i % 5 * 8},18,8,${0.08 + (i * 7 % 10) / 60})`; q.beginPath(); q.ellipse(i * 53 % 128, i * 29 % 64, 3 + i % 7, 2 + i % 9, i, 0, 7); q.fill(); } }
  const st = new T.CanvasTexture(s); st.colorSpace = T.SRGBColorSpace; st.wrapS = T.RepeatWrapping; const glass = new T.Mesh(new T.CylinderGeometry(0.064, 0.07, 0.17, 12, 1, true), new T.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false })); glass.position.y = -0.225; K.lantern.add(glass);
  let base = 0x5fa4ff, tinted = null, who = 0, worn = null, was = '';
  /* found weapons: look 0 is the plain one with finer metal, looks 1 and 2 are other shapes (armlook.js). They share the charge, the tint and the string of the plain ones */
  const KIND = { sword: 'sword', axes: 'axe', bow: 'bow', rod: 'rod' }, HEAT = { sword: K.steel.emissive, axe: K.steel2.emissive, bow: K.bowM.emissive, rod: { r: 0, g: 0, b: 0 } }, made = {}, TONE = [[1, 1, 1], [0.72, 0.98, 1.3], [0.46, 0.46, 0.52], [0.2, 0.18, 0.22]], LINE = [[0, 0, 0], [0.02, 0.06, 0.10], [0.30, 0.17, 0.03], [0.55, 0.14, 0.02]], EDGE = [0, 0.04, 0.10, 0.42];
  const forged = (fam, t) => made[fam + t] || (made[fam + t] = smith(t, { tint, heat: { value: HEAT[fam] }, line: { value: EDGE[t] }, bright: true }));
  const dress = () => { const wf = worn ? KIND[worn.t] : ''; for (const [o, f, m] of parts) { const on = f === wf, look = on ? Math.max(0, Math.min(2, worn.b | 0)) : 0, t = on ? Math.max(0, Math.min(3, worn.r | 0)) : 0; if (f === 'gem') continue; if (look) { o.geometry = armShape(f, look, who); o.material = forged(f, t); } else { o.geometry = G[f + who]; o.material = m; m.userData.met.value.setRGB(...TONE[t]); m.userData.line.value.setRGB(...LINE[t]); } } };
  for (const [o, f] of parts) if (f !== 'gem') shaded(o);
  { const o = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3)), forged('sword', 0)); o.visible = false; K.rig.add(o); }   /* so the page readies this stuff while it loads */
  return { mats: M, parts, plain: G, forged, ready: () => !!sheet.image,
    /* for a picture of a plain weapon in another tier; gives back a way to undo it */
    tone(m, t) { const u = m.userData, a = u.met.value.clone(), b = u.line.value.clone(); u.met.value.setRGB(...TONE[t]); u.line.value.setRGB(...LINE[t]); return () => { u.met.value.copy(a); u.line.value.copy(b); }; },
    /* no brand and no charge while a picture is taken */
    quiet() { const c = tint.value.clone(), H = ['sword', 'axe', 'bow'].map(k => [HEAT[k], HEAT[k].clone()]); tint.value.setRGB(0, 0, 0); for (const [o] of H) o.setRGB(0, 0, 0); return () => { tint.value.copy(c); for (const [o, k] of H) o.copy(k); }; },
    /* what is worn: { t: kind, r: tier, b: look } or null for the plain one. Called every frame, works only when it changes */
    wear(a) { const key = a ? a.t + a.r + a.b : ''; if (key === was) return; was = key; worn = a ? { t: a.t, r: a.r, b: a.b } : null; dress(); },
    use(h) { who = h ? 1 : 0; for (const [o, f] of parts) if (f === 'gem') o.geometry = G[f + h]; dress(); for (const k of ['sword', 'axe', 'bow']) M[k].userData.glint.value = h ? 0.13 : 0.06; halo.position.y = h ? 0.885 : 0.82; },
    /* colour of the crystal, its glow, and a faint edge on blades and bow; null goes back to plain metal */
    gem(hex) { base = hex; if (tinted == null) gemM.color.setHex(hex); },
    tint(hex) { tinted = hex; if (hex == null) { tint.value.setRGB(0, 0, 0); gemM.color.setHex(base); } else { tint.value.setHex(hex); gemM.color.setHex(hex); } },
    power(v, calm) { halo.scale.setScalar(0.36 * (1 + 1.6 * v + (calm ? 0 : 0.12 * v * Math.sin(time.value * 31)))); halo.material.opacity = 0.55 + 0.4 * v; }, tipY: () => halo.position.y,
    step(t, lx, lz) { time.value = t; sway.value.set(lx, 0, lz); } };
}
