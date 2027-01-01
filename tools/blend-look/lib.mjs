import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
import fs from 'fs'; fs.mkdirSync('shots', { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.bin': 'application/octet-stream' };
export const ROOT = new URL('../../wickdelve2/', import.meta.url).pathname;
export async function open({ style = '', w = 1280, h = 800, day = .3, extra = '', save } = {}) {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p.endsWith('/') ? p + 'index.html' : p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(p)] || 'text/html' }); r.end(e ? '' : d); }); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: w, height: h } });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0, 1500)));
  await p.addInitScript(() => { let s = 7; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; localStorage.setItem('wickdelve2_options_v1', JSON.stringify({ gfx: 'high' })); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/?test=1&day=${day}&style=${style}${extra.includes('rain') ? '' : '&rain=0'}${extra}`, { timeout: 90000 }); await p.waitForFunction(`window.ready===1||document.querySelector('#load p')?.textContent`, null, { timeout: 90000 }); if (!await p.evaluate('window.ready')) { console.log(style, errs); process.exit(1); }
  await p.evaluate(() => { W2.held = true; W2.ui.close(); document.querySelector('#touch').style.display = 'none'; });
  return { p, errs, close: async () => { await b.close(); srv.close(); } };
}
/* the fight: both put in place, then the real game runs in small steps until the moment wanted */
export const fight = (p, o = {}) => p.evaluate(o => { const W = W2, H = W.hero, f = W.foes.find(f => f.kind === (o.kind || 'ghoul')), I = { ...Object.fromEntries(Object.entries(W.In.I).map(([k, v]) => [k, typeof v === 'boolean' ? false : typeof v === 'number' ? 0 : v])) };
  H.place(o.x, o.z, o.yaw); f.b.x = o.fx; f.b.z = o.fz; f.yaw = o.fyaw; f.awake = true; W.lock = f; f.hp = f.max = 9999; H.hp = 999; W.view.follow = null; window.I0 = I;
  W.stp = (n, set = {}, dt = 1 / 30) => { for (let i = 0; i < n; i++) W.step(dt, Object.assign({}, I, i === 0 ? set : {})); }; for (const q of W.foes) if (q !== f) { q.hidden = true; q.rig.root.visible = false; q.b.x += 200; } W.stp(40); { let s = 11; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; } H.place(o.x, o.z, o.yaw); f.release?.(); W.tok.clear(); f.b.x = o.fx; f.b.z = o.fz; f.yaw = o.fyaw; f.go('idle'); f.cool = .5; f.awake = true; W.lock = f; W.stp(3); return [H.b.x, H.b.z, f.b.x, f.b.z, H.st, f.st]; }, o);
