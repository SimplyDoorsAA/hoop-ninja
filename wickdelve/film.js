/* Short scenes in the game's own world. A film is a list of shots; each one borrows the camera, says a line, and may move whoever is in it. The game stands still meanwhile.
   A tap, a key or a button goes on to the next shot, and Skip (or B, or Escape) ends the film. before() gives the camera back exactly as the game left it, after() lays the film's own view over it.
   A shot: { words, len (seconds; without it, long enough to read), black, eye: [x, y, z] or k => [x, y, z], at: the same, fov, alone (the hero, who stands where the eye is, is not in the picture), veil (k => 0 to 1, how dark the picture has become), start(), move(t, dt), end() }. k runs from 0 to 1 over the shot. */
import * as T from './three.module.min.js';
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = t => { t = cl(t); return t * t * (3 - 2 * t); };
export const reading = t => 1.9 + (t ? t.length * 0.062 : 0);

export function makeFilm({ R, world, el, cam }) {
  const F = { sunk: 0, dim: 1 }, box = el('div', { id: 'film', hidden: true }), words = el('p'), skip = el('button', { type: 'button', textContent: 'Skip' }), base = { p: new T.Vector3(), q: new T.Quaternion(), f: 50, on: false }, eye = new T.Vector3(), at = new T.Vector3(), M = new T.Matrix4(), up = new T.Vector3(0, 1, 0);
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'A scene of the story'); words.setAttribute('aria-live', 'assertive'); box.append(words, skip); document.body.append(box);
  let list = null, i = 0, t = 0, long = 1, done = null, born = 0, pads = true;
  F.on = () => !!list; F.at = () => (list ? i : -1); F.time = () => t;
  const still = () => !!(world.fx && world.fx.calm), of = (v, k) => (typeof v === 'function' ? v(k) : v);
  const open = n => { i = n; t = 0; born = performance.now(); const s = list[i]; F.alone = !!s.alone; box.style.background = ''; long = s.len || reading(s.words); box.classList.toggle('black', !!s.black); words.classList.remove('on'); words.textContent = s.words || ''; void words.offsetWidth; words.classList.add('on'); if (s.start) s.start(); };
  const leave = () => { const s = list[i]; if (s && s.end) s.end(); };
  F.next = () => { if (!list) return; leave(); if (i + 1 < list.length) open(i + 1); else over(); };
  const over = () => { const f = done; list = null; done = null; F.sunk = 0; F.dim = 1; F.alone = false; box.hidden = true; document.body.classList.remove('filmed'); R.paused = false; if (f) f(); };
  F.end = () => { if (!list) return; F.skipped = true; for (;;) { leave(); if (++i >= list.length) break; if (list[i].start) list[i].start(); } over(); };   /* whatever a later shot would have set right is still set right */
  F.play = (shots, after) => { if (list) return false; list = shots; done = after; F.skipped = false; pads = true; R.paused = true; box.hidden = false; document.body.classList.add('filmed'); open(0); return true; };
  box.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); tapped = performance.now(); if (e.target === skip) F.end(); else if (performance.now() - born > 350) F.next(); });
  /* the second half of a double tap must not land on what lies under the film */ let tapped = -1e9; for (const n of ['pointerdown', 'touchstart', 'mousedown', 'click']) addEventListener(n, e => { if (!list && performance.now() - tapped < 400) { e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true, passive: false });
  addEventListener('keydown', e => { if (!list) return; e.stopImmediatePropagation(); e.preventDefault(); if (e.repeat) return; if (e.key === 'Escape') F.end(); else if (performance.now() - born > 350) F.next(); }, true);
  const pad = () => { let a = false, b = false; try { for (const p of navigator.getGamepads ? navigator.getGamepads() : []) if (p) p.buttons.forEach((q, k) => { if (q.pressed) { if (k === 1 || k === 9) b = true; else a = true; } }); } catch (e) { /* no controller */ } const was = pads; pads = a || b; if (pads && !was && performance.now() - born > 350) { if (b) F.end(); else F.next(); } };
  F.before = () => { if (!base.on) return; cam.position.copy(base.p); cam.quaternion.copy(base.q); if (cam.fov !== base.f) { cam.fov = base.f; cam.updateProjectionMatrix(); } base.on = false; };
  F.after = dt => {
    if (!list || document.hidden) return; R.paused = true; pad(); if (!list) return; t += dt; const s = list[i], k = cl(t / long);
    if (s.move) s.move(t, dt); if (t >= long) { F.next(); if (!list) return; return F.after(0); }
    if (s.veil) box.style.background = `rgba(5,4,6,${s.veil(k)})`; if (s.black || !s.eye) return; const q = still() ? 0.5 : k; eye.set(...of(s.eye, q)); at.set(...of(s.at, q));
    base.p.copy(cam.position); base.q.copy(cam.quaternion); base.f = cam.fov; base.on = true; cam.position.copy(eye); M.lookAt(eye, at, up); cam.quaternion.setFromRotationMatrix(M); const f = (s.fov || 42) * (cam.aspect < 1 ? 1.7 : 1); cam.fov = f; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
  return F;
}
export const FILM_CSS = `
#film{position:fixed;inset:0;z-index:30;cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none}#film[hidden]{display:none}
#film::before,#film::after{content:"";position:absolute;left:0;right:0;height:11vh;background:#050406}#film::before{top:0}#film::after{bottom:0;height:calc(11vh + env(safe-area-inset-bottom))}#film.black{background:#050406}
#film p{position:absolute;z-index:1;left:0;right:0;bottom:calc(11vh + env(safe-area-inset-bottom) + 14px);margin:0 auto;width:min(760px,86vw);text-align:center;color:#f3e6c8;font:500 23px/1.4 Georgia,"Palatino Linotype",Palatino,serif;text-shadow:0 2px 12px #000,0 0 3px #000;opacity:0}#film.black p{bottom:auto;top:44%}
#film p.on{opacity:1;transition:opacity .7s}
#film button{position:absolute;z-index:2;right:calc(14px + env(safe-area-inset-right));top:calc(10px + env(safe-area-inset-top));min-width:76px;min-height:44px;border-radius:6px;border:1px solid #77603c;background:rgba(20,16,13,.75);color:#e8d9b5;font:600 16px/1 Georgia,serif}
@media(max-width:600px){#film p{font-size:20px}}@media(max-height:480px){#film::before{height:7vh}#film::after{height:9vh}#film p{font-size:18px;bottom:calc(9vh + 8px)}}
body.filmed>*:not(#film):not(#stage):not(#vig):not(script):not(style){visibility:hidden!important}`;
