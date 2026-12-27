/* Everything the fight will need is readied ahead of time, a little in each frame while the title screen or a quiet camp is showing.
   A thing drawn for the very first time makes the graphics chip prepare for it, and that can hold up a frame. So each new kind of thing is drawn once
   into the hidden picture (post.js) before the real frame goes over it: nobody sees it, and nothing has to be prepared in the middle of a blow. */
import * as T from './three.module.min.js';
import { work, waiting, share } from './soon.js';
const LAYER = 9;
/* herd: monsters still on their way (herd.js) count as work to do */
export function makeWarm(renderer, scene, cam, post, herd) {
  const more = () => waiting() > 0 || herd.busy();
  const X = { left: 0, all: 0, done: false }, seen = new WeakMap(), eye = new T.PerspectiveCamera(60, 1, 0.1, 400); eye.layers.set(LAYER); let queue = [], stage = [], idle = 0;
  const fresh = o => { const m = o.material, g = o.geometry; let s = seen.get(m); if (!s) seen.set(m, s = new WeakSet()); if (s.has(g)) return false; s.add(g); return true; };
  /* what is there that was never drawn? Lights must be seen by the hidden eye too, so that everything is readied under the same light as in play */
  X.scan = () => { scene.traverse(o => { if (o.isLight) { o.layers.enable(LAYER); return; } if (!o.material || !o.geometry || Array.isArray(o.material) || !o.geometry.attributes.position) return; if (fresh(o)) { queue.push(o); X.all++; } }); X.left = queue.length + stage.length; X.done = !X.left; };
  X.start = () => { stage = [...scene.children]; X.scan(); };
  const ready = o => { const p = renderer.properties.get(o.material).currentProgram; return !p || p.isReady(); };
  function draw(list) {
    const undo = [], auto = renderer.shadowMap.autoUpdate, was = renderer.getRenderTarget();
    for (const o of list) { undo.push([o, o.visible, o.frustumCulled, o.layers.mask, o.isInstancedMesh ? o.count : -1]); o.frustumCulled = false; o.layers.set(LAYER); if (o.isInstancedMesh && !o.count) o.count = 1; for (let p = o; p; p = p.parent) { if (p !== o && !p.visible) undo.push([p, false, p.frustumCulled, p.layers.mask, -1]); p.visible = true; } }
    eye.position.copy(cam.position); eye.quaternion.copy(cam.quaternion); eye.updateMatrixWorld();
    try { renderer.setRenderTarget(post.target()); renderer.render(scene, eye); } finally { renderer.setRenderTarget(was); renderer.shadowMap.autoUpdate = auto; for (let i = undo.length - 1; i >= 0; i--) { const [o, v, f, l, n] = undo[i]; o.visible = v; o.frustumCulled = f; o.layers.mask = l; if (n >= 0) o.count = n; } }
  }
  /* one slice, for about so many milliseconds. First the instructions are handed to the chip (it works on them by itself), then each thing is drawn once as soon as they are ready */
  X.tick = ms => {
    if (want && ms) ms = Math.max(ms, 70); if (waiting()) { if (ms) { if (!work(ms)) X.start(); bar(); } return true; }   /* first the shapes and pictures themselves (soon.js) */
    if (bars || want) bar(); if (!ms) return false; if (!queue.length && !stage.length) { if (++idle > 90) { idle = 0; X.scan(); } return false; } const t0 = performance.now();
    while (stage.length && performance.now() - t0 < ms) { const o = stage.shift(); if (o.isLight) continue; let lit = false; if (o.children.length) o.traverse(c => { if (c.isLight) lit = true; }); if (lit || (!o.material && o.children.length > 12)) { stage.unshift(...o.children); continue; } renderer.compile(o, cam, scene); }   /* a group with a lamp in it is taken apart, or its lamp would count twice */
    let tries = queue.length; while (!stage.length && tries > 0 && performance.now() - t0 < ms) { const list = []; while (queue.length && list.length < 6 && tries-- > 0) { const o = queue.shift(); let top = o; while (top.parent) top = top.parent; if (top !== scene) { seen.get(o.material)?.delete(o.geometry); continue; } if (ready(o)) list.push(o); else queue.push(o); } if (list.length) draw(list); else break; }
    X.left = queue.length + stage.length; X.done = !X.left; return true; };
  /* a small line at the foot of the title while there is still something to ready; whoever presses Play before it is done waits the last moment there, not in a fight */
  let bars = null, want = null, wantAt = 0; const pc = () => Math.min(99, Math.round(100 * (0.3 * share() + 0.45 * herd.share() + 0.25 * (more() ? 0 : 1 - X.left / Math.max(1, X.all)))));
  function bar() { const over = !more() && X.done; if (want && (over || performance.now() - wantAt > 12000 && !more())) { const f = want; want = null; if (bars) bars.className = ''; f(); } if (!bars) return; if (over) { bars.remove(); bars = null; return; } const n = Math.max(bars.at || 0, pc()); bars.at = n; if (bars.n !== n) { bars.n = n; bars.firstChild.style.transform = `scaleX(${n / 100})`; bars.lastChild.textContent = `${want ? 'Nearly there' : 'Waking the land'}: ${n}%`; bars.setAttribute('aria-valuenow', n); } }
  X.wanted = () => !!want;
  X.show = () => { if (!more() && X.done) return; bars = document.createElement('div'); bars.id = 'ready'; bars.setAttribute('role', 'progressbar'); bars.setAttribute('aria-label', 'Getting the game ready'); bars.append(document.createElement('i'), document.createElement('span')); document.body.append(bars); bar(); };
  X.ready = fn => { if (!bars) work(); if (!waiting() && (X.done || !bars)) return fn(); want = fn; wantAt = performance.now(); if (bars) { bars.className = 'now'; bars.n = -1; } };
  X.cancel = () => { if (!want) return; want = null; if (bars) { bars.className = ''; bars.n = -1; } };
  /* behind the loading screen: until everything in the new land was drawn once, or eight seconds have gone by. tell: how far it is, 0 to 1 */
  X.settled = async tell => { X.scan(); const t0 = performance.now(), all = Math.max(1, X.left); while ((waiting() || !X.done) && performance.now() - t0 < 8000) { tell(waiting() ? 0 : Math.max(0, 1 - X.left / all)); await new Promise(r => setTimeout(r, 50)); } };
  X.finish = () => { if (waiting()) { work(); X.start(); } let n = 0; while (!X.done && n++ < 4000) X.tick(1000); };
  return X;
}
