/* The smith's bench: how found armour and weapons are shaped and what they are made of. Plates are bent sheets with a real rolled edge, rivets, straps, horn and fur.
   Every piece says what stuff it is; the colours of that stuff come from the tier, so one shape serves all four tiers and one picture-stack serves all pieces. */
import * as T from './three.module.min.js';
import { soon } from './soon.js';
import { n3, fbm, G, mix, step, path, clamp } from './sculpt.js';

export const S = { plate: 0, trim: 1, hide: 2, cloth: 3, bone: 4, mail: 5, glow: 6, fur: 7, dark: 8 };
const LAYER = [0, 0, 1, 2, 4, 3, 0, 5, 1];   /* which grain each stuff has; the seventh picture is the scrollwork cut into fine trim */
/* plate, trim, hide, cloth, bone, mail, glow, fur, dark: colour, roughness, metal. Plain rust and hide, clean steel, dark steel with gold, black iron with embers in the trim */
const TIERS = [
  { c: [0x605d58, 0x43362a, 0x4c3320, 0x4a4334, 0x9c8a6a, 0x5e5d5a, 0x3a322b, 0x54432f, 0x050404], r: [.62, .7, .84, .95, .7, .5, .6, .95, 1], m: [.55, .4, 0, 0, 0, .6, .2, 0, 0], orn: 0, inlay: 0x3a3128, glow: 0, rust: 1 },
  { c: [0x626e79, 0x647f98, 0x3b2b20, 0x22384f, 0xaa9c7c, 0x606a73, 0x4a86b8, 0x47413b, 0x050506], r: [.42, .4, .76, .92, .62, .38, .3, .95, 1], m: [.66, .66, 0, 0, 0, .7, .3, 0, 0], orn: .45, inlay: 0x6f9cc4, glow: 0, rust: .18 },
  { c: [0x4d535b, 0xa87a30, 0x2e1e15, 0x471514, 0x8d7b56, 0x565b62, 0xd9a83c, 0x31261f, 0x050404], r: [.36, .32, .7, .9, .55, .36, .22, .95, 1], m: [.7, .78, 0, 0, 0, .72, .7, 0, 0], orn: 1, inlay: 0xc8963c, glow: 0 },
  { c: [0x2c2c33, 0x7a522c, 0x1d1513, 0x19151c, 0x4a4038, 0x37373e, 0xff7a2a, 0x1e1917, 0x030303], r: [.32, .34, .66, .9, .46, .34, .3, .95, 1], m: [.72, .8, 0, 0, 0, .74, 0, 0, 0], orn: 1, inlay: 0xff7a2a, glow: 1 }];

/* ---------- the grains: colour in red, height in green ---------- */
let stack = null;
function grains() {
  if (stack) return stack; const N = 256, n = 7, d = new Uint8Array(N * N * 4 * n);
  const h = (i, j, s) => { const q = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return q - Math.floor(q); }, tn = (x, y, a, b, s) => { const X = x * a, Y = y * b, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v), i1 = (i + 1) % a, j1 = (j + 1) % b; return mix(mix(h(i, j, s), h(i1, j, s), p), mix(h(i, j1, s), h(i1, j1, s), p), q); }, tf = (x, y, a, b, s) => tn(x, y, a, b, s) * .55 + tn(x, y, a * 2, b * 2, s + 1) * .3 + tn(x, y, a * 4, b * 4, s + 2) * .15;
  const cell = (x, y, k, s) => { let a = 9, b = 9; const X = x * k, Y = y * k, i = Math.floor(X), j = Math.floor(Y); for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const I = (i + p + k) % k, J = (j + q + k) % k, e = Math.hypot(i + p + h(I, J, s) - X, j + q + h(I, J, s + 3) - Y); if (e < a) { b = a; a = e; } else if (e < b) b = e; } return [a, b]; };
  const sc = [0, 1, 2, 3, 4, 5].map(i => [h(i, 1, 9), h(i, 2, 9), h(i, 3, 9) * 3.14, .1 + .25 * h(i, 4, 9)]);
  const F = [
    (x, y) => { const [a] = cell(x, y, 7, 2), dent = step(.1, .75, a), f = tf(x, y, 5, 5, 3), pit = step(.86, .97, tn(x, y, 61, 61, 5)); let cut = 0; for (const [p, q, r, l] of sc) { const X = (x - p + 1.5) % 1 - .5, Y = (y - q + 1.5) % 1 - .5, u = X * Math.cos(r) + Y * Math.sin(r), v = -X * Math.sin(r) + Y * Math.cos(r); cut = Math.max(cut, step(l, l * .6, Math.abs(u)) * step(.006, .001, Math.abs(v))); } return [.62 + .5 * (f - .5) - .22 * pit + .3 * cut - .08 * (1 - dent), .55 + .16 * dent + .1 * (f - .5) - .3 * pit - .3 * cut]; },
    (x, y) => { const [a, b] = cell(x, y, 22, 4), c = step(0, .2, b - a), f = tf(x, y, 4, 4, 8), k = step(.05, 0, Math.abs(tn(x, y, 5, 5, 12) - .5) * (1 + 2 * f)); return [.55 + .7 * (f - .5) + .12 * c - .25 * k, .4 + .3 * c + .3 * (f - .5) - .3 * k]; },
    (x, y) => { const k = 34, X = x * k, Y = y * k, o = (Math.floor(X) + Math.floor(Y)) % 2, t = Math.sin((o ? X : Y) * Math.PI) ** 2, f = tf(x, y, 5, 5, 3); return [.5 + .22 * t + .6 * (f - .5), .3 + .5 * t + .2 * (f - .5)]; },
    (x, y) => { const k = 14, Y = y * k, r = Math.floor(Y); let best = 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const R = r + q, off = ((R % 2 + 2) % 2) * .5, X = x * k - off, i = Math.floor(X) + p, dx = X - i - .5, dy = (Y - R - .5) * .8, e = Math.hypot(dx, dy), ring = step(.17, .02, Math.abs(e - .47)); best = Math.max(best, ring * (.72 + .28 * (((R % 2 + 2) % 2) ? dx : -dx) * 1.6)); } return [.1 + .82 * best, best]; },
    (x, y) => { const g = tn(x, y, 40, 4, 3), c = step(.035, 0, Math.abs(tf(x, y, 14, 3, 5) - .5)), f = tf(x, y, 4, 4, 9); return [.6 + .3 * (g - .5) + .5 * (f - .5) - .35 * c, .5 + .3 * (g - .5) - .4 * c]; },
    (x, y) => { const g = tn(x, y, 64, 3, 2) * .6 + tn(x, y, 128, 5, 4) * .4; return [.3 + .7 * g, g]; },
    (x, y) => { /* a running scroll that repeats */ const v = y * 2 % 1, w = Math.abs(v - .5 - .25 * Math.sin(x * 12.566)), c = [.125, .375, .625, .875].reduce((m, q, i) => { const X = Math.abs(x - q), Y = v - (i % 2 ? .3 : .7), r = Math.hypot(X * 4, Y), a = Math.atan2(Y, X * 4); return Math.max(m, step(.05, .02, Math.abs(r - .06 - .025 * (a + 3.14)))); }, 0), k = Math.max(step(.06, .025, w), c, step(.03, .015, Math.min(v, 1 - v))); return [k, 1 - k * .8]; }];
  soon(function* () { for (let l = 0; l < n; l++) for (let y = 0; y < N; y++, y % 24 || (yield)) for (let x = 0; x < N; x++) { const [a, b] = F[l](x / N, y / N), k = ((l * N + y) * N + x) * 4; d[k] = clamp(a) * 255; d[k + 1] = clamp(b) * 255; d[k + 3] = 255; } stack.needsUpdate = true; }, true);   /* the armour shows on the title, so it is painted first; plain grey until then */
  stack = new T.DataArrayTexture(d.fill(140), N, N, n); stack.wrapS = stack.wrapT = T.RepeatWrapping; stack.minFilter = T.LinearMipmapLinearFilter; stack.magFilter = T.LinearFilter; stack.generateMipmaps = true; stack.anisotropy = 4; stack.needsUpdate = true; return stack;
}

/* ---------- one stuff for everything, four tiers. extra: shared values from the hero (hurt) or the weapons (tint, charge) ---------- */
export const time = { value: 0 }, NONE = { hurt: { value: 0 }, tint: { value: new T.Color(0, 0, 0) }, heat: { value: new T.Color(0, 0, 0) }, line: { value: 0 } };
/* how hard the wind of running pulls at loose cloth (0 to 1); the hero sets it */
export const wind = { value: 0 };
/* a set's colours may also ask for: stone (cut facets of this size on its plates, with fire in the cracks where a sheet says `mark`), calm (borders are engraved, they do not glow) */
export function stuff(tier, extra = {}) {
  const K = extra.pal || TIERS[tier], m = new T.MeshStandardMaterial({ side: T.DoubleSide }), e = { ...NONE, ...extra }, lin = x => new T.Color(x);
  const U = { uTex: { value: grains() }, uC: { value: K.c.map((c, i) => lin(c).multiplyScalar(e.bright && !i && !e.pal ? [1.05, 1.15, 1.5, 2.3][tier] : 1)) }, uRM: { value: K.r.map((r, i) => new T.Vector2(r, K.m[i])) }, uTier: { value: tier }, uOrn: { value: K.orn }, uInlay: { value: lin(K.inlay) }, uRust: { value: K.rust || 0 }, uLit: { value: K.glow }, uT: time, uHurt: e.hurt, uTint: e.tint, uHeat: e.heat, uLine: e.line };
  U.uStone = { value: K.stone || 0 }; U.uCalm = { value: K.calm ? 1 : 0 }; U.uWind = wind;
  m.userData.U = U; m.defines = { ...m.defines, GEAR: 1 };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aK, aS; attribute vec2 aU; varying vec4 vK, vS; varying vec2 vG; uniform float uTier;').replace('#include <project_vertex>', '#include <project_vertex>\n vK=aK; vS=aS; vG=aU; if(aK.y>uTier+.5) gl_Position=vec4(3.,3.,3.,1.);');
    /* cloth that hangs loose (its mark says how loose) sways, and streams back when he runs */
    s.vertexShader = s.vertexShader.replace('uniform float uTier;', 'uniform float uTier, uT, uWind;').replace('#include <begin_vertex>', '#include <begin_vertex>\n if(aK.x>2.5&&aK.x<3.5&&aK.w>.5){ float w=aK.w/255.; w*=w; transformed.z-=w*(.012+.3*uWind+(.014+.05*uWind)*sin(uT*(2.+7.*uWind)-position.y*7.+position.x*5.)); transformed.y+=w*.1*uWind; transformed.x+=w*(.008+.02*uWind)*sin(uT*1.7+position.y*5.); }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vK, vS; varying vec2 vG; uniform highp sampler2DArray uTex; uniform vec3 uC[9]; uniform vec2 uRM[9]; uniform vec3 uInlay, uTint, uHeat; uniform float uRust, uTier, uOrn, uLit, uT, uHurt, uLine;
uniform float uStone, uCalm; vec2 gTilt; float gEng, gHot;
vec2 h2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
float gLayer(int i){ return i==2||i==8?1.:i==3?2.:i==4?4.:i==5?3.:i==7?5.:0.; }
float gH, gTrim, gLine, gScroll; vec2 gRM; vec3 gCol; int gId;`)
      .replace('#include <map_fragment>', `gId=int(vK.x+.5); vec4 g0=texture(uTex, vec3(vG, gLayer(gId))); gRM=uRM[gId]; gCol=uC[gId]*(.42+1.05*g0.r); float E=vS.y, kz=vK.z>2.5?0.:vK.z; gTrim=kz>.5?smoothstep(.27,.21,E):0.; if(gId==1) gTrim=1.;
 if(gTrim>0. && gId!=1){ vec4 g1=texture(uTex, vec3(vG*1.3, 0.)); gCol=mix(gCol, uC[1]*(.42+1.05*g1.r), gTrim); gRM=mix(gRM, uRM[1], gTrim); }
 float metal=gRM.y>.3?1.:0.; gEng=0.; gLine=kz>.5?smoothstep(.045,.02,abs(E-.42))*min(1.,.05/max(fwidth(E),.001)):0.; if(kz>1.5) gLine*=step(.42,fract((vG.x+vG.y)*11.));
 gScroll=uOrn>0.?texture(uTex, vec3(vG*vec2(1.6), 6.)).r*uOrn*(gId==1?.75:kz>.5&&kz<1.5?.6*smoothstep(.5,.56,E)*smoothstep(.95,.85,E):0.):0.;
 if(uCalm>.5){ gEng=gId==1?gScroll*.5:gLine*.6; gLine=0.; gScroll=0.; }
 float wear=smoothstep(.16,.04,abs(E-.09))*metal*(kz>.5?1.:0.)*smoothstep(.35,.75,g0.r+.15); gCol=mix(gCol, gCol*1.6+.03, wear*.5);
 vec3 inl=uTier>2.5?uInlay*.35:uTier>1.5?uInlay:gCol*(uTier>.5?1.2:.4); if(kz>1.5) inl=uTier>2.5?uInlay*.16:uTier>1.5?uInlay*.38:vec3(.2,.16,.1); gCol=mix(gCol, inl, gLine*.85); gCol=mix(gCol, uTier>2.5&&gId!=1?uInlay*.3:uTier>1.5&&gId!=1?uInlay*.8:gCol*.35, gScroll);
 { float g2=texture(uTex, vec3(vG*.17+vS.w, 1.)).r, g3=texture(uTex, vec3(vG*.43-vS.w, 0.)).r, soot=smoothstep(.2,.62,g2*.65+g3*.35); gCol*=mix(.38,1.12,soot); float ru=uRust*metal*smoothstep(.62,.3,g3*.6+g2*.4); gCol=mix(gCol, vec3(.13,.052,.02)*(.5+g0.r), ru*.75); gRM=mix(gRM, vec2(.95,.1), ru*.7); gRM.x=mix(min(1.,gRM.x+.22),gRM.x,soot); }
 if(gId==5) gRM.x=mix(.95,gRM.x,g0.g);
 gTilt=vec2(0.); gHot=0.;
 if(uStone>0.&&gId==0){ vec2 p=vG*uStone+vS.w*37.; p+=.32*sin(p.yx*1.35+vec2(1.,3.)); vec2 ip=floor(p), a=vec2(0.), b=vec2(0.), ia=vec2(0.); float d1=9., d2=9.; for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ vec2 c=ip+vec2(i,j), q=c+.12+.76*h2(c)-p; float d=dot(q,q); if(d<d1){ d2=d1; b=a; d1=d; a=q; ia=c; } else if(d<d2){ d2=d; b=q; } }
  float e=(d2-d1)/(2.*max(length(b-a),.01)), px=max(fwidth(p.x)+fwidth(p.y),.001)*.6; vec2 r=h2(ia+7.); float cr=smoothstep(.56,.68,texture(uTex,vec3(vG*.27+vS.w+.2,1.)).r); float far=smoothstep(.55,.12,px); gTilt=(r-.5)*1.7*far; gCol*=mix(1.,.5+.8*r.x*r.x*r.x+.22*r.y,far);
  gCol*=1.-(.05+.7*cr)*smoothstep(.022+px,.0,e)*far*.022/(.022+px*.8); gCol+=vec3(.10,.10,.11)*smoothstep(.03,.0,abs(e-.035))*r.y*r.x*far; gRM.x=clamp(gRM.x+(r.y-.5)*.24,.2,.9);
  float m=vK.w/255., w=.012+.045*m*m; gHot=m*(smoothstep(w+px,w*.3,e)*min(1.,w/px*1.4)+.12*smoothstep(.2,.0,e)*m); gCol*=1.-.7*min(1.,gHot); }
 gCol*=1.-.62*gEng;
 gCol*=vS.x*(.7+.6*vS.w); diffuseColor.rgb=gCol;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRM.x+(.5-g0.r)*.35+gLine*.1,.12,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gRM.y*(gId==5?smoothstep(.1,.5,g0.g):1.);')
      .replace('#include <normal_fragment_maps>', `{ float l=gLayer(gId), k=gId==5?.0042:gId==3?.0011:gId==2?.0024:gId==4?.003:gId==7?.004:.0016; vec2 dx=dFdx(vG), dy=dFdy(vG); float h=g0.g; vec2 dH=vec2(texture(uTex,vec3(vG+dx,l)).g-h, texture(uTex,vec3(vG+dy,l)).g-h)*k; dH-=vec2(dFdx(gLine),dFdy(gLine))*.0012+vec2(dFdx(gScroll),dFdy(gScroll))*.0008;
 dH+=vec2(dot(gTilt,dx),dot(gTilt,dy))*.142;
 vec3 sx=normalize(dFdx(-vViewPosition))*length(dFdx(vViewPosition)), sy=dFdy(-vViewPosition); vec3 r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1)*faceDirection; vec3 gr=sign(det)*(dH.x*r1+dH.y*r2); normal=normalize(abs(det)*normal-gr); }`)
      .replace('#include <emissivemap_fragment>', `{ vec3 V=normalize(vViewPosition), R=reflect(-V,normal), up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz; float s=dot(R,up), gl=1.-roughnessFactor; float pulse=.8+.2*sin(uT*2.1+vS.w*20.);
 totalEmissiveRadiance+=gCol*.05+gCol*metalnessFactor*gl*(vec3(.12,.14,.16)*smoothstep(-.2,.9,s)+vec3(.30,.36,.42)*smoothstep(.55,.95,s)*.6+vec3(.14,.08,.03)*smoothstep(-.3,-.9,s));
 float fr=pow(1.-abs(dot(V,normal)),3.); totalEmissiveRadiance+=vec3(.05,.07,.09)*fr*vS.x;
 float em=smoothstep(.34,.66,texture(uTex,vec3(vG*.31+vS.w,1.)).r), lit=uLit*((vK.z<1.5?gLine*(.04+.30*em):0.)+gScroll*(.03+.22*em)+(gId==6?.9:0.)); totalEmissiveRadiance+=uInlay*lit*pulse;
 totalEmissiveRadiance+=mix(uInlay*.9,vec3(1.,.62,.2),smoothstep(.55,1.1,gHot))*gHot*uLit*1.25*pulse;
 if(uCalm>.5&&gId==6) totalEmissiveRadiance-=uInlay*uLit*.9*pulse*(1.-.8*vS.x*vS.x);
 float ed=(gTrim*.35+gLine+(gId==6?1.:0.))*(gRM.y>.2||gId==6?1.:.25)+(vK.z>.5&&metalnessFactor>.2?(vK.z>2.5?1.6:1.)*smoothstep(.12,0.,E):0.); totalEmissiveRadiance+=uTint*(.1*metalnessFactor+ed*.55)+uHeat*(.35*metalnessFactor+ed*.6)+uInlay*uLine*ed;
 totalEmissiveRadiance+=gCol*vec3(1.,.3,.2)*uHurt*.9; }`); };
  /* pal.cut: cut stones keep the light and dark of their faces, and only stones and threads of light glow, never the edges and the scrollwork; a piece with edge: 4 is pierced metal, scrolls standing over a dark ground */
  if (K.cut) { m.defines.CUT = 1; const plain = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { plain(s, r); s.fragmentShader = s.fragmentShader.replace('lit=uLit*((vK.z<1.5?gLine*(.04+.30*em):0.)+gScroll*(.03+.22*em)+(gId==6?.9:0.))', 'lit=uLit*(gId==6?vS.x*vS.x:0.); totalEmissiveRadiance+=(gId==6?uLit*.4*pow(vS.x,7.):0.)*(uInlay*.5+.35)').replace('gCol*=vS.x*(.7+.6*vS.w);', 'if(vK.z>3.5){ float pr=max(texture(uTex, vec3(vG*1.6,6.)).r, smoothstep(.27,.2,E)); gCol*=mix(.09,1.1,pr); gRM=mix(vec2(.7,.3),gRM,pr); } gCol*=vS.x*(.7+.6*vS.w);'); }; }
  m.customProgramCacheKey = () => 'gear6'; return m;
}

/* ---------- shaping ---------- */
const V = () => new T.Vector3();
export class Forge {
  constructor(bones) { this.bones = bones; this.p = []; this.n = []; this.k = []; this.s = []; this.uv = []; this.si = []; this.sw = []; this.ix = []; this.low = []; this.bone = null; this.seed = 1; this.jobs = null; }
  get count() { return this.p.length / 3; }
  /* a bent sheet. f(u, v) gives a place in metres. rim: how high its rolled edge stands, rw: how wide it is, fold: how far the edge turns in, c: a place inside, so that it knows which way is out */
  sheet(mat, f, nu, nv, o = {}) {
    const rw = o.rw || 0.011, fold = o.fold ?? 0.006, rim = o.rim ?? 0.0025, wrap = o.wrap, flat = o.plain, len = (h, q) => { let s = 0, a = h(0), i; for (i = 1; i <= 8; i++) { const b = h(i / 8); s += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); a = b; } return s + q; }, LU = (len(u => f(u, .5), 0) + len(u => f(u, .15), 0) + len(u => f(u, .85), 0)) / 3 + 1e-4, LV = (len(v => f(.5, v), 0) + len(v => f(.2, v), 0)) / 2 + 1e-4;
    const cuts = (n, L, on) => { if (!on) return Array.from({ length: n + 1 }, (_, i) => i / n); const e = Math.min(.3, rw / L), a = [0, e * .18, e * .55, e], b = []; for (let i = 1; i < n; i++) b.push(mix(e, 1 - e, i / n)); return [...a, ...b, ...a.map(x => 1 - x).reverse()]; };
    const us = cuts(nu, LU, !flat && !wrap && !o.vOnly), vs = cuts(nv, LV, !flat && !o.uOnly), W = us.length, H = vs.length, P = new Float32Array(W * H * 3), N = new Float32Array(W * H * 3), base = this.count, seed = n3(this.seed++ * 3.7, 1.3);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = f(wrap && i === W - 1 ? 0 : us[i], vs[j]), a = (j * W + i) * 3; P[a] = q[0]; P[a + 1] = q[1]; P[a + 2] = q[2]; }
    const norm = () => { N.fill(0); for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) { const a = (j * W + i) * 3, b = a + 3, c = a + W * 3, d = c + 3, x1 = P[d] - P[a], y1 = P[d + 1] - P[a + 1], z1 = P[d + 2] - P[a + 2], x2 = P[c] - P[b], y2 = P[c + 1] - P[b + 1], z2 = P[c + 2] - P[b + 2], nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2, l = 1 / Math.sqrt(Math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-12); for (const q of [a, b, c, d]) { N[q] += nx * l; N[q + 1] += ny * l; N[q + 2] += nz * l; } } if (wrap) for (let j = 0; j < H; j++) { const a = j * W * 3, b = a + (W - 1) * 3; for (let c = 0; c < 3; c++) N[a + c] = N[b + c] = N[a + c] + N[b + c]; } for (let i = 0; i < W * H; i++) { const a = i * 3, l = Math.hypot(N[a], N[a + 1], N[a + 2]) || 1; N[a] /= l; N[a + 1] /= l; N[a + 2] /= l; } };
    norm(); let sg = 0; const c = o.c || this.c || [0, 0, 0]; for (let i = 0; i < W * H; i++) sg += N[i * 3] * (P[i * 3] - c[0]) + N[i * 3 + 1] * (P[i * 3 + 1] - c[1]) * .3 + N[i * 3 + 2] * (P[i * 3 + 2] - c[2]); sg = sg < 0 ? -1 : 1;
    const D = (i, j) => Math.min(wrap || o.vOnly ? 9 : Math.min(us[i], 1 - us[i]) * LU, o.uOnly ? 9 : Math.min(o.open ? 9 : vs[j], 1 - vs[j]) * LV);
    if (!flat) { for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const s = D(i, j) / rw; if (s >= 1) continue; const h = (s < .19 ? mix(-fold, rim * .7, s / .19) : s < .56 ? mix(rim * .7, rim, (s - .19) / .37) : mix(rim, 0, (s - .56) / .44)) * sg, a = (j * W + i) * 3; P[a] += N[a] * h; P[a + 1] += N[a + 1] * h; P[a + 2] += N[a + 2] * h; } norm(); }
    const ts = o.tile || 7, flag = o.edge ?? (flat ? 0 : mat === S.hide || mat === S.cloth ? 2 : 1);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = (j * W + i) * 3, p = [P[a], P[a + 1], P[a + 2]]; this.p.push(...p); this.n.push(N[a] * sg, N[a + 1] * sg, N[a + 2] * sg); this.k.push(mat, o.need || 0, flag, o.mark ? clamp(o.mark(us[i], vs[j], p)) * 255 : 0); this.s.push(clamp(o.shade ? o.shade(us[i], vs[j], p) : 1) * 255, clamp(D(i, j) / rw * .25) * 255, 0, seed * 255); this.uv.push(us[i] * LU * ts, vs[j] * LV * ts); this.weigh(p, o.bone); }
    const put = (L, A, B) => { for (let b = 0; b < B.length - 1; b++) for (let a = 0; a < A.length - 1; a++) { const p = base + B[b] * W + A[a], r = base + B[b + 1] * W + A[a], p2 = base + B[b] * W + A[a + 1], r2 = base + B[b + 1] * W + A[a + 1]; if (sg > 0) L.push(p, p2, r2, p, r2, r); else L.push(p, r2, p2, p, r, r2); } }, thin = (n, k) => { const r = []; for (let i = 0; i < n - 1; i += k) r.push(i); r.push(n - 1); return r; };
    put(this.ix, thin(W, 1), thin(H, 1)); if (!o.tiny) put(this.low, thin(W, W < 9 ? 2 : 3), thin(H, H < 7 ? 2 : 3)); if (o.both) this.mirror(base); return this;
  }
  weigh(p, b) { b = b || this.bone; if (!this.bones) return; const r = typeof b === 'function' ? b(p) : b, a = typeof r === 'string' ? [[r, 1]] : r; let t = 0; for (const q of a) t += q[1]; for (let i = 0; i < 4; i++) { this.si.push(a[i] ? this.bones.indexOf(a[i][0]) : 0); this.sw.push(a[i] ? Math.round(a[i][1] / t * 255) : 0); } }
  /* everything since `from` again, on the other side of the body */
  mirror(from) { const n = this.count, d = n - from, swap = i => { const k = this.bones[i], o = k.endsWith('L') ? k.slice(0, -1) + 'R' : k.endsWith('R') ? k.slice(0, -1) + 'L' : k; return this.bones.indexOf(o); };
    for (let i = from; i < n; i++) { this.p.push(-this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]); this.n.push(-this.n[i * 3], this.n[i * 3 + 1], this.n[i * 3 + 2]); for (let c = 0; c < 4; c++) { this.k.push(this.k[i * 4 + c]); this.s.push(this.s[i * 4 + c]); if (this.bones) { this.si.push(swap(this.si[i * 4 + c])); this.sw.push(this.sw[i * 4 + c]); } } this.uv.push(this.uv[i * 2], this.uv[i * 2 + 1]); }
    for (const L of [this.ix, this.low]) for (let i = 0, m = L.length; i < m; i += 3) if (L[i] >= from) L.push(L[i] + d, L[i + 2] + d, L[i + 1] + d); }
  /* moves everything since `from` over to the other side instead */
  mark() { this.from = this.count; }
  flip() { const from = this.from; for (let i = from; i < this.count; i++) { this.p[i * 3] *= -1; this.n[i * 3] *= -1; } for (const L of [this.ix, this.low]) for (let i = 0; i < L.length; i += 3) if (L[i] >= from) { const t = L[i + 1]; L[i + 1] = L[i + 2]; L[i + 2] = t; } }
  /* a rope, horn, strap or limb: rows are [x, y, z, half width, half depth] */
  tube(mat, R, nu, nv, o = {}) {
    R = R.map(p => p.length > 4 ? p : [p[0], p[1], p[2], p[3], p[3]]); const rows = [], side = new T.Vector3(...(o.side || [1, 0, 0])), A = V(); for (let j = 0; j <= nv; j++) { const v = j / nv, p = path(R, v), q = path(R, Math.min(1, v + .01)), r = path(R, Math.max(0, v - .01)); A.set(q[0] - r[0], q[1] - r[1], q[2] - r[2]).normalize(); const X = side.clone().addScaledVector(A, -side.dot(A)).normalize(); rows.push([p, X, V().crossVectors(X, A)]); if (o.roll) side.copy(X); }
    const mid = path(R, .5), pw = 2 / (o.pow || 2), at = (u, v) => { const [p, X, Y] = rows[Math.min(nv, Math.round(v * nv))], a = u * 6.28319, c = Math.cos(a), s = Math.sin(a), k = 1 + (o.bump ? o.bump(a, v) : 0), x = Math.sign(c) * Math.abs(c) ** pw * Math.max(0, p[3]) * k, y = Math.sign(s) * Math.abs(s) ** pw * Math.max(0, p[4]) * k; return [p[0] + X.x * x + Y.x * y, p[1] + X.y * x + Y.y * y, p[2] + X.z * x + Y.z * y]; }; void mid;
    /* which way is out is told by the first ring that has any size, not by the middle of the body */
    const b = this.count, i0 = this.ix.length, l0 = this.low.length; this.sheet(mat, at, nu, nv, { ...o, wrap: true, plain: true, both: false, edge: o.edge ?? 0 }); const w = nu + 1; let s = 0; for (let j = 1; j < nv; j++) for (let i = 0; i < nu; i++) { const k = b + j * w + i, p = rows[j][0]; for (let c = 0; c < 3; c++) s += this.n[k * 3 + c] * (this.p[k * 3 + c] - p[c]); }
    if (s < 0) { for (let k = b * 3; k < this.n.length; k++) this.n[k] *= -1; for (const [L, q] of [[this.ix, i0], [this.low, l0]]) for (let i = q; i < L.length; i += 3) { const t = L[i + 1]; L[i + 1] = L[i + 2]; L[i + 2] = t; } }
    if (o.both) this.mirror(b); return this;
  }
  /* round heads of bolts, sitting on a sheet's own shape */
  studs(mat, f, list, r = 0.005, o = {}) { const b = this.count, c = o.c || this.c || [0, 0, 0]; for (const [u, v, k = 1] of list) { const p = f(u, v), a = f(Math.min(1, u + .02), v), a0 = f(Math.max(0, u - .02), v), q = f(u, Math.min(1, v + .02)), q0 = f(u, Math.max(0, v - .02)), X = V().set(a[0] - a0[0], a[1] - a0[1], a[2] - a0[2]).normalize(), Y = V().set(q[0] - q0[0], q[1] - q0[1], q[2] - q0[2]).normalize(), N = V().crossVectors(X, Y).normalize(); if (N.x * (p[0] - c[0]) + N.y * (p[1] - c[1]) * .3 + N.z * (p[2] - c[2]) < 0) N.negate(); Y.crossVectors(N, X);
      const R = r * k, up = o.up || .75; this.sheet(mat, (x, y) => { const e = y * 1.5708, g = x * 6.28319, w = Math.cos(e) * R, h = Math.sin(e) * R * up + (o.lift || 0); return [0, 1, 2].map(i => p[i] + X.getComponent(i) * Math.cos(g) * w + Y.getComponent(i) * Math.sin(g) * w + N.getComponent(i) * h); }, o.nu || 7, 3, { ...o, both: false, plain: true, wrap: true, tiny: true, c: p }); } if (o.both) this.mirror(b); return this; }
  /* a spike or claw: from a to b, bent towards e, r wide at the foot */
  spike(mat, a, b, r, o = {}) { const e = o.bend || [0, 0, 0], m = [0, 1, 2].map(i => mix(a[i], b[i], .5) + e[i]); return this.tube(mat, [[...a, r * 1.15, (o.flat || 1) * r * 1.15], [...[0, 1, 2].map(i => mix(a[i], b[i], .06)), r, (o.flat || 1) * r], [...m, r * .62, (o.flat || 1) * r * .62], [...b, r * .04]], o.nu || 7, o.nv || 7, o); }
  /* a band laid along a line of places on a sheet: strap or lace. half width w, thickness d */
  band(mat, pts, w, d, o = {}) { const n = o.n || pts.length * 2, c = o.c || this.c || [0, 0, 0], P = Array.from({ length: n + 1 }, (_, i) => path(pts, i / n)); const F = P.map((p, i) => { const q = P[Math.min(n, i + 1)], r = P[Math.max(0, i - 1)], t = V().set(q[0] - r[0], q[1] - r[1], q[2] - r[2]).normalize(), N = V().set(p[0] - c[0], (p[1] - c[1]) * (o.up || 0), p[2] - c[2]); N.addScaledVector(t, -N.dot(t)).normalize(); return [p, V().crossVectors(t, N), N]; });
    return this.sheet(mat, (u, v) => { const x = v * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, A = F[i], B = F[i + 1], s = (u - .5) * 2, h = d * (1 - s * s * .35); return [0, 1, 2].map(k => mix(A[0][k], B[0][k], f) + mix(A[1].getComponent(k), B[1].getComponent(k), f) * s * w + mix(A[2].getComponent(k), B[2].getComponent(k), f) * h); }, o.nu || 2, o.nv || n, { rw: Math.min(.006, w * .5), fold: d, rim: .0006, uOnly: true, ...o }); }
  /* tufts of fur: list of [place, direction, length, width] */
  tufts(list, o = {}) { const b = this.count; for (const [p, d, l, w] of list) { const g = o.drop ?? .6, j = n3(p[0] * 400, p[1] * 400, p[2] * 400); this.tube(S.fur, [[...p, w, w * .6], [p[0] + d[0] * l * .5, p[1] + d[1] * l * .5, p[2] + d[2] * l * .5, w * .85, w * .5], [p[0] + d[0] * l, p[1] + d[1] * l - g * l * .5, p[2] + d[2] * l, w * .05]], 4, 3, { ...o, both: false, tiny: j > .5, shade: (u, v) => .35 + .5 * j + .45 * v, tile: 12 }); } if (o.both) this.mirror(b); return this; }
  done() {
    const g = new T.BufferGeometry(), f = (a, n, C, k) => new T.BufferAttribute(new C(a), n, k), nn = new Int8Array(this.count * 4); for (let i = 0; i < this.count; i++) for (let c = 0; c < 3; c++) nn[i * 4 + c] = Math.round(clamp(this.n[i * 3 + c], -1, 1) * 127);
    g.setAttribute('position', f(this.p, 3, Float32Array)); g.setAttribute('normal', new T.BufferAttribute(nn, 4, true)); g.setAttribute('aK', f(this.k, 4, Uint8Array)); g.setAttribute('aS', f(this.s, 4, Uint8Array, true)); g.setAttribute('aU', f(this.uv, 2, Float32Array)); if (this.bones) { g.setAttribute('skinIndex', f(this.si, 4, Uint8Array)); g.setAttribute('skinWeight', f(this.sw, 4, Uint8Array, true)); }
    const I = this.count > 65535 ? Uint32Array : Uint16Array, all = new I(this.ix.length + this.low.length); all.set(this.ix); all.set(this.low, this.ix.length); g.setIndex(new T.BufferAttribute(all, 1)); g.setDrawRange(0, this.ix.length); g.userData = { n: this.ix.length, low: this.low.length }; g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
/* a shape can also be made a little at a time, so that nothing stutters: the pieces are written down first and hammered out later, a few in every picture */
for (const k of ['sheet', 'tube', 'studs', 'band', 'spike', 'tufts', 'mark', 'flip']) { const raw = Forge.prototype[k]; Forge.prototype[k] = function (...a) { if (!this.jobs || this.busy) return raw.apply(this, a); this.jobs.push([raw, a, this.bone, this.c]); return this; }; }
Forge.prototype.work = function (ms) { const end = performance.now() + ms, J = this.jobs; this.busy = true; this.at = this.at || 0; while (this.at < J.length) { const [f, a, bone, c] = J[this.at++]; this.bone = bone; this.c = c; f.apply(this, a); if (performance.now() > end) break; } this.busy = false; return this.at >= J.length; };
/* a cupboard of shapes: get() gives one at once, tend() makes the ones on the list bit by bit */
export function cupboard(make) { const kept = {}, open = {}, list = []; const forge = k => { if (!open[k]) { open[k] = make(k); } return open[k]; }, X = { kept, get(k) { if (kept[k]) return kept[k]; const F = forge(k); F.work(1e9); delete open[k]; return kept[k] = F.done(); }, want(...ks) { for (const k of ks) if (!kept[k] && !list.includes(k)) list.push(k); }, tend(ms) { while (list.length && kept[list[0]]) list.shift(); if (!list.length) return false; const k = list[0], F = open[k]; if (!F) { forge(k); return true; } if (F.work(ms)) { kept[k] = F.done(); delete open[k]; list.shift(); } return true; } }; return X; }
/* the lamp's shadow is taken from the coarse part of the same list */
export function shaded(m) { m.castShadow = m.receiveShadow = true; m.onBeforeShadow = () => { const g = m.geometry, u = g.userData; if (u.low) g.setDrawRange(u.n, u.low); }; m.onAfterShadow = () => { const g = m.geometry, u = g.userData; if (u.low) g.setDrawRange(0, u.n); }; return m; }

/* the farthest skin in every direction round a line from a to b, so that a piece can be laid over it. X and Z say where the angles pi/2 and 0 point */
export function field(geos, a, b, X = [1, 0, 0], Z = [0, 0, 1], n = 26, A = 40, far = 9) {
  const M = [X[1] * Z[2] - X[2] * Z[1], X[2] * Z[0] - X[0] * Z[2], X[0] * Z[1] - X[1] * Z[0]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], L = dot([b[0] - a[0], b[1] - a[1], b[2] - a[2]], M), R = Array.from({ length: n }, () => new Float32Array(A));
  for (const g of geos) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = [p.getX(i) - a[0], p.getY(i) - a[1], p.getZ(i) - a[2]], t = dot(q, M) / L, j = Math.round(t * (n - 1)); if (j < 0 || j >= n) continue; const d = [q[0] - (b[0] - a[0]) * t, q[1] - (b[1] - a[1]) * t, q[2] - (b[2] - a[2]) * t], x = dot(d, X), z = dot(d, Z); if (x * x + z * z > far * far) continue; const k = Math.round((Math.atan2(x, z) / 6.28319 + 1) * A) % A; R[j][k] = Math.max(R[j][k], Math.hypot(x, z)); } }
  const at = smooth(R, n, A); return (v, t, o = 0) => { const r = at(v, t) + o, s = Math.sin(t) * r, c = Math.cos(t) * r; return [0, 1, 2].map(i => mix(a[i], b[i], v) + X[i] * s + Z[i] * c); };
}
/* the same, seen from one place outwards: for heads. t turns about the upright (0 is front), e is the height angle */
export function ball(geos, c, n = 25, A = 44) {
  const R = Array.from({ length: n }, () => new Float32Array(A)); for (const g of geos) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) - c[0], y = p.getY(i) - c[1], z = p.getZ(i) - c[2], r = Math.hypot(x, y, z), j = Math.round((1 - Math.asin(y / r) / 1.5708) / 2 * (n - 1)), k = Math.round((Math.atan2(x, z) / 6.28319 + 1) * A) % A; if (j < 2) for (let q = 0; q < A; q++) R[j][q] = Math.max(R[j][q], r); else R[j][k] = Math.max(R[j][k], r); } }
  const at = smooth(R, n, A); return (e, t, o = 0) => { const r = at((1 - e / 1.5708) / 2, t) + o, w = Math.cos(e) * r; return [c[0] + Math.sin(t) * w, c[1] + Math.sin(e) * r, c[2] + Math.cos(t) * w]; };
}
function smooth(R, n, A) {
  const near = (F, j, a, f) => { for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) f(F[clamp(j + y, 0, n - 1)][(a + x + A) % A]); };
  for (let k = 0; k < 6; k++) R = R.map((r, j) => r.map((q, a) => { if (q > 0) return q; let s = 0, w = 0; near(R, j, a, e => { if (e > 0) { s += e; w++; } }); return w ? s / w : 0; }));
  R = R.map((r, j) => r.map((q, a) => { let m = q; near(R, j, a, e => { m = Math.max(m, e * .5 + q * .5); }); return m; })); for (let k = 0; k < 2; k++) R = R.map((r, j) => r.map((q, a) => { let s = 0; near(R, j, a, e => { s += e; }); return s / 9; }));
  return (v, t) => { const a = ((t / 6.28319 + 4) % 1) * A, i = Math.floor(a), f = a - i, y = clamp(v) * (n - 1), j = Math.min(n - 2, Math.floor(y)), h = y - j; return mix(mix(R[j][i % A], R[j][(i + 1) % A], f), mix(R[j + 1][i % A], R[j + 1][(i + 1) % A], f), h); };
}
export { n3, fbm, G, mix, step, path, clamp };
