// Renders the small pictures in things.txt. node things.mjs OUTDIR [name ...]   Then things.py paints them and saves nrftw-guide/art/th/.
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const { chromium } = createRequire('/opt/x.js')('playwright'), here = path.dirname(fileURLToPath(import.meta.url)), [, , out, ...only] = process.argv;
fs.mkdirSync(out, { recursive: true });
const list = fs.readFileSync(here + '/things.txt', 'utf8').split(/^== /m).slice(1).map(b => { const i = b.indexOf('\n'), h = b.slice(0, i).split('|').map(s => s.trim()); return { n: h[0], bg: h[1].split(/\s+/), cam: h[2].split(/\s+/), code: b.slice(i + 1) }; }).filter(x => !only.length || only.includes(x.n));
const f = v => { v = String(+v); return /\./.test(v) ? v : v + '.'; };
const shader = t => `precision highp float; uniform vec2 S;
mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 rx(vec3 p,float a){p.xz*=R(a);return p;} vec3 ry(vec3 p,float a){p.xz*=R(a);return p;}
float sph(vec3 p,float r){return length(p)-r;}
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a<.001?-min(r.x,min(r.y,r.z)):a*(a-1.)/b;}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cyl(vec3 p,float r,float h){vec2 d=vec2(length(p.xz)-r,abs(p.y)-h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
float cylz(vec3 p,float r,float h){return cyl(p.xzy,r,h);} float cylx(vec3 p,float r,float h){return cyl(p.yxz,r,h);}
float tor(vec3 p,float R1,float r){return length(vec2(length(p.xz)-R1,p.y))-r;}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
float limb(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r1,r2,h);}
float cone(vec3 p,float r1,float r2,float h){float r=mix(r1,r2,clamp((p.y+h)/(2.*h),0.,1.));return max(length(p.xz)-r,abs(p.y)-h)*.7;}
float prism(vec3 p,float w,float h,float l){return max(max(abs(p.x)*h/w+p.y-h,-p.y)*.65,abs(p.z)-l);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float gem(vec3 p,float s){p/=s;float a=atan(p.z,p.x),k=1.0472;a=mod(a+k*.5,k)-k*.5;float r=length(p.xz)*cos(a);return max(max(r*.75+p.y*.66-.72,r*.72-p.y*.62-.66),p.y-.62)*s*.9;}
vec2 map(vec3 p){vec2 r=vec2(50.,0.);
#define A(d,m) {float _d=(d);if(_d<r.x)r=vec2(_d,m);}
${t.code}
return r;}
float h1(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
void pal(float m,vec3 p,out vec3 c,out float sp,out vec3 e){sp=.05;e=vec3(0.);int i=int(m+.5);c=vec3(.5);
if(i==1){c=vec3(.33,.19,.10)*(.7+.6*ns(p*vec3(5.,14.,5.)));}if(i==2){c=vec3(.66,.43,.23)*(.75+.5*ns(p*vec3(4.,16.,6.)));}
if(i==3){c=vec3(.25,.29,.36);sp=.6;}if(i==4){c=vec3(.62,.70,.80);sp=1.3;}if(i==5){c=vec3(.88,.60,.22);sp=1.1;}
if(i==6){c=vec3(.45,.25,.14)*(.8+.4*ns(p*9.));sp=.2;}if(i==7){c=vec3(.42,.45,.52)*(.65+.6*ns(p*4.));}
if(i==8){c=vec3(.68,.16,.17)*(.8+.4*ns(p*8.));}if(i==9){c=vec3(.18,.34,.66)*(.8+.4*ns(p*8.));}if(i==10){c=vec3(.90,.79,.58)*(.85+.25*ns(p*6.));}
if(i==11){c=vec3(.88,.83,.70)*(.8+.3*ns(p*6.));sp=.15;}if(i==12){c=vec3(.28,.58,.24)*(.7+.6*ns(p*7.));}
if(i==13){c=vec3(.2,.1,.05);e=mix(vec3(1.5,.30,.03),vec3(1.9,.95,.18),ns(p*4.)*.9);}if(i==14){c=vec3(.1,.3,.4);e=vec3(.35,1.05,1.55)*(.75+.4*ns(p*5.));}
if(i==15){c=vec3(.50,.22,.78);sp=1.4;e=vec3(.14,.05,.25);}if(i==16){c=vec3(.80,.10,.14);sp=1.4;e=vec3(.20,.02,.03);}if(i==17){c=vec3(.16,.66,.36);sp=1.4;e=vec3(.03,.17,.08);}if(i==18){c=vec3(.25,.55,.88);sp=1.4;e=vec3(.05,.12,.22);}
if(i==19){c=vec3(.80,.40,.20);sp=.8;}if(i==20){c=vec3(.10,.10,.13);sp=.25;}if(i==21){c=vec3(.86,.85,.82);}if(i==22){c=vec3(.23,.36,.20)*(.6+.8*ns(p*6.));}
if(i==23){c=vec3(.88,.52,.48);}if(i==24){c=vec3(.55,.68,.76)*(.8+.4*ns(p*10.));sp=.9;}if(i==25){c=vec3(.66,.26,.13)*(.75+.5*ns(p*6.));sp=.25;}
if(i==27){c=vec3(.92,.70,.38);}if(i==28){c=vec3(.5,.2,.1);e=vec3(1.7,.6,.16);}if(i==29){c=vec3(.72,.62,.48)*(.8+.35*ns(p*5.));}if(i==30){c=vec3(.70,.42,.16);sp=.6;}
if(i==31){c=vec3(.85,.62,.48);}if(i==32){c=vec3(.16,.38,.52);sp=1.;}if(i==33){c=vec3(.34,.14,.24)*(.7+.6*ns(p*9.));sp=.4;}if(i==34){c=vec3(.5,.1,.2);e=vec3(1.1,.16,.36)*(.6+.8*ns(p*8.));}
if(i==35){c=vec3(.88,.90,.96)*(.8+.3*ns(p*4.));e=vec3(.32,.36,.48);}
if(i==40){c=vec3(.10,.14,.22)*(.65+.6*ns(p*3.));}}
vec2 M(vec3 p){vec2 r=map(p);if(p.y<r.x)r=vec2(p.y,40.);return r;}
vec3 nor(vec3 p){vec2 e=vec2(.0018,0.);return normalize(vec3(M(p+e.xyy).x-M(p-e.xyy).x,M(p+e.yxy).x-M(p-e.yxy).x,M(p+e.yyx).x-M(p-e.yyx).x));}
float shd(vec3 p,vec3 l){float t=.05,s=1.;for(int i=0;i<40;i++){float d=M(p+l*t).x;s=min(s,9.*d/t);t+=clamp(d,.03,.3);if(s<.01||t>6.)break;}return clamp(s,0.,1.);}
vec3 px(vec2 u){vec3 B=vec3(${t.bg.map(f)});vec3 o=vec3(0.,${f(t.cam[0])},-${f(t.cam[1])}),at=vec3(0.,${f(t.cam[2])},0.);
vec3 w=normalize(at-o),r=normalize(cross(vec3(0,1,0),w)),v=cross(w,r);vec3 d=normalize(u.x*r+u.y*v+2.6*w);
float t=1.5;vec2 h;bool hit=false;for(int i=0;i<150;i++){h=M(o+d*t);if(h.x<.0012*t){hit=true;break;}t+=h.x*.85;if(t>14.)break;}
vec3 sky=mix(vec3(.035,.07,.14),B*.62+vec3(.02,.04,.08),exp(-2.1*dot(u-vec2(0.,.05),u-vec2(0.,.05))));sky*=.85+.3*ns(vec3(u*3.,2.));
if(!hit)return sky;vec3 p=o+d*t,n=nor(p),c,e;float sp;pal(h.y,p,c,sp,e);
vec3 L1=normalize(vec3(.65,.95,-.75)),L2=normalize(vec3(-.9,.55,.35));float a=0.;for(int i=1;i<5;i++){float k=float(i)*.11;a+=(k-M(p+n*k).x)/exp2(float(i));}a=clamp(1.-2.2*a,0.,1.);
float s1=shd(p+n*.01,L1);float f=pow(1.-max(dot(n,-d),0.),3.);vec3 q=c*(vec3(1.5,1.18,.86)*1.35*max(dot(n,L1),0.)*s1+vec3(.42,.60,1.)*.75*max(dot(n,L2),0.)+(B*.4+vec3(.16,.2,.3))*a*(.7+.3*n.y));
q+=sp*(vec3(1.2,1.,.75)*pow(max(dot(reflect(d,n),L1),0.),26.)*s1+vec3(.5,.7,1.1)*pow(max(dot(reflect(d,n),L2),0.),14.)*.7+(B*.6+.12)*(.25+f)*c*1.5);q+=f*.22*vec3(.5,.68,1.)*a;q+=e;
if(h.y>39.)q=mix(q,sky,smoothstep(1.2,4.2,length(p.xz)));return q;}
void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 j=vec2(mod(float(i),2.),floor(float(i)/2.))*.5-.25;c+=px((gl_FragCoord.xy+j-S*.5)/S.y*2.);}c*=.17;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./1.5));gl_FragColor=vec4(c,1.);}`;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pages = await Promise.all([0, 1, 2, 3].map(() => b.newPage())); let k = 0;
await Promise.all(pages.map(async p => { while (k < list.length) { const t = list[k++]; const r = await p.evaluate(src => { const c = document.createElement('canvas'); c.width = c.height = 448; const g = c.getContext('webgl', { preserveDrawingBuffer: true }); if (!g) return 'no webgl'; const s = (ty, x) => { const h = g.createShader(ty); g.shaderSource(h, x); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(h)); return h; }; try { const P = g.createProgram(); g.attachShader(P, s(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); g.attachShader(P, s(g.FRAGMENT_SHADER, src)); g.linkProgram(P); g.useProgram(P); const q = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, q); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.uniform2f(g.getUniformLocation(P, 'S'), 448, 448); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); const u = c.toDataURL('image/png'); g.getExtension('WEBGL_lose_context').loseContext(); return u; } catch (e) { return String(e).slice(0, 300); } }, shader(t)); if (!r.startsWith('data:')) console.log(t.n, r); else fs.writeFileSync(path.join(out, t.n + '.png'), Buffer.from(r.split(',')[1], 'base64')); } }));
await b.close(); console.log(list.length, 'things');
