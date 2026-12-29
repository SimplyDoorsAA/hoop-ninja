/* Short scenes in the game's own world. A film is a list of shots; each one borrows the camera, says a line, and may move whoever is in it. The game stands still meanwhile.
   A tap, a key or a button goes on to the next shot, and Skip (or B, or Escape) ends the film. before() gives the camera back exactly as the game left it, after() lays the film's own view over it.
   A shot: { words, len (seconds; without it, long enough to read), black, eye: [x, y, z] or k => [x, y, z], at: the same, fov, alone (the hero, who stands where the eye is, is not in the picture), veil (k => 0 to 1, how dark the picture has become), start(), move(t, dt), end() }. k runs from 0 to 1 over the shot.
   Also: words may be a list of [second, line], so that several lines are spoken over one long move of the camera; roll (k => radians), hand (how much the camera sways, as if somebody held it), dip [in, out] (seconds of black at either end), title (the name of the game stands over the picture), set (a stage of its own, drawn instead of the land), body(t, dt) (puts the hero in a pose of the film's own; everything goes back afterwards), tap() (true: the shot keeps the tap for itself), cue (a word on what a tap does).
   F.jolt(n) shakes the camera: 1 is as bad as it gets. */
import * as T from './three.module.min.js';
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = t => { t = cl(t); return t * t * (3 - 2 * t); };
export const reading = t => 1.9 + (t ? t.length * 0.062 : 0);

export function makeFilm({ R, world, el, cam }) {
  const F = { sunk: 0, dim: 1 }, box = el('div', { id: 'film', hidden: true }), words = el('p'), name = el('div', { id: 'filmname' }), cue = el('div', { id: 'filmcue' }), skip = el('button', { type: 'button', textContent: 'Skip' }), base = { p: new T.Vector3(), q: new T.Quaternion(), f: 50, on: false }, eye = new T.Vector3(), at = new T.Vector3(), M = new T.Matrix4(), up = new T.Vector3(0, 1, 0), e = new T.Euler(), q1 = new T.Quaternion(); let clock = 0;
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'A scene of the story'); words.setAttribute('aria-live', 'assertive'); name.innerHTML = '<b>Wickdelve</b><i>Stay Down</i>'; name.hidden = cue.hidden = true; box.append(words, name, cue, skip); document.body.append(box);
  let list = null, i = 0, line = -1, shook = 0, t = 0, long = 1, done = null, born = 0, pads = true;
  F.on = () => !!list; F.at = () => (list ? i : -1); F.time = () => t;
  const still = () => !!(world.fx && world.fx.calm), of = (v, k) => (typeof v === 'function' ? v(k) : v);
  const open = n => { i = n; t = 0; born = performance.now(); const s = list[i]; F.alone = !!s.alone; box.style.background = ''; F.set = s.set || null; long = s.len || reading(s.words); box.classList.toggle('black', !!s.black); line = -1; speak(Array.isArray(s.words) ? '' : s.words); name.hidden = !s.title; F.cue(s.cue); dark(0); if (s.start) s.start(); };
  const speak = t => { words.classList.remove('on'); words.textContent = t || ''; void words.offsetWidth; words.classList.add('on'); };
  F.cue = t => { cue.hidden = !t; cue.textContent = t || ''; };
  F.jolt = n => { if (!still()) shook = Math.min(1, Math.max(shook, n)); };
  const dark = k => { const s = list[i], d = s.dip || [0, 0]; let v = s.veil ? s.veil(k) : 0; if (d[0] && t < d[0]) v = Math.max(v, 1 - t / d[0]); if (d[1] && t > long - d[1]) v = Math.max(v, 1 - (long - t) / d[1]); if (s.veil || s.dip) box.style.background = `rgba(5,4,6,${v.toFixed(3)})`; };
  /* a tap: the shot may keep it; else the next line of a long shot, else the next shot */
  const tap = () => { const s = list[i]; if (s.tap && s.tap()) return; if (Array.isArray(s.words)) { const n = s.words.find(w => w[0] > t + 0.05); if (n) { t = n[0]; return; } } F.next(); };
  const leave = () => { const s = list[i]; if (s && s.end) s.end(); };
  F.next = () => { if (!list) return; leave(); if (i + 1 < list.length) open(i + 1); else over(); };
  const over = () => { const f = done; list = null; done = null; F.set = null; F.always = null; flat(false); shook = 0; F.sunk = 0; F.dim = 1; F.alone = false; box.hidden = true; document.body.classList.remove('filmed'); R.paused = false; if (f) f(); };
  F.end = () => { if (!list) return; F.skipped = true; for (;;) { leave(); if (++i >= list.length) break; if (list[i].start) list[i].start(); } over(); };   /* whatever a later shot would have set right is still set right */
  F.play = (shots, after) => { if (list) return false; list = shots; done = after; F.skipped = false; pads = true; R.paused = true; box.hidden = false; document.body.classList.add('filmed'); open(0); return true; };
  box.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); tapped = performance.now(); if (e.target === skip) F.end(); else if (performance.now() - born > 350) tap(); });
  /* the second half of a double tap must not land on what lies under the film */ let tapped = -1e9; for (const n of ['pointerdown', 'touchstart', 'mousedown', 'click']) addEventListener(n, e => { if (!list && performance.now() - tapped < 400) { e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true, passive: false });
  addEventListener('keydown', e => { if (!list) return; e.stopImmediatePropagation(); e.preventDefault(); if (e.repeat) return; if (e.key === 'Escape') F.end(); else if (performance.now() - born > 350) tap(); }, true);
  const pad = () => { let a = false, b = false; try { for (const p of navigator.getGamepads ? navigator.getGamepads() : []) if (p) p.buttons.forEach((q, k) => { if (q.pressed) { if (k === 1 || k === 9) b = true; else a = true; } }); } catch (e) { /* no controller */ } const was = pads; pads = a || b; if (pads && !was && performance.now() - born > 350) { if (b) F.end(); else tap(); } };
  F.before = () => { back(); if (!base.on) return; cam.position.copy(base.p); cam.quaternion.copy(base.q); if (cam.fov !== base.f) { cam.fov = base.f; cam.updateProjectionMatrix(); } base.on = false; };
  /* the hero's joints, lent to a shot that poses them itself (body), and put back before the game's own moves go on */
  const lent = []; F.lend = (K, hero) => { for (const o of [hero, K.rig, K.body, K.chest, K.head, K.L.a, K.L.e, K.R.a, K.R.e, K.l.a, K.l.e, K.l.f, K.r.a, K.r.e, K.r.f]) lent.push({ o, p: new T.Vector3(), q: new T.Quaternion() }); F.K = K; F.hero = hero; }; let out = false;
  const back = () => { if (!out) return; out = false; for (const j of lent) { j.o.position.copy(j.p); j.o.quaternion.copy(j.q); } }, take = () => { if (out) return; out = true; for (const j of lent) { j.p.copy(j.o.position); j.q.copy(j.o.quaternion); } };
  F.after = dt => {
    if (!list || document.hidden) return; R.paused = true; pad(); if (!list) return; if (F.wait && F.wait()) dt = 0; t += dt; const s = list[i], k = cl(t / long);
    if (s.move) s.move(t, dt); if (t >= long) { F.next(); if (!list) return; return F.after(0); }
    if (Array.isArray(s.words)) { let n = -1; for (const w of s.words) if (t >= w[0]) n++; if (n !== line) { line = n; speak(n < 0 ? '' : s.words[n][1]); } }
    if (s.body && F.K) { take(); s.body(t, dt); } dark(k); if (s.black || !s.eye) return; const q = still() ? 0.5 : k; up.set(...(s.up || [0, 1, 0])); eye.set(...of(s.eye, q)); at.set(...of(s.at, q));
    base.p.copy(cam.position); base.q.copy(cam.quaternion); base.f = cam.fov; base.on = true; cam.position.copy(eye); M.lookAt(eye, at, up); cam.quaternion.setFromRotationMatrix(M); shook = Math.max(0, shook - dt * 1.5); if (!still()) { clock += dt; const a = (s.hand === undefined ? 0.5 : s.hand) * 0.011, b = shook * shook * 0.075, c = clock; e.set(a * (Math.sin(c * 1.13) + 0.6 * Math.sin(c * 2.37 + 1)) + b * Math.sin(c * 43), a * (Math.sin(c * 0.87 + 2) + 0.6 * Math.sin(c * 1.91)) + b * Math.sin(c * 37 + 1), (s.roll ? s.roll(k) : 0) + a * 0.7 * Math.sin(c * 0.71 + 4) + b * 0.8 * Math.sin(c * 31 + 2)); q1.setFromEuler(e); cam.quaternion.multiply(q1); } const f = (s.fov || 42) * (cam.aspect < 1 ? 1.7 : 1); cam.fov = f; cam.near = s.set ? 0.04 : 0.1; flat(!!s.set); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if (F.always) F.always(dt); };
  const flat = v => { const r = world.maps && world.maps.relief; if (r) r.flat = v; };   /* a stage of its own knows no hills */
  F.eye = () => eye;   /* where the camera is */
  return F;
}
export const FILM_CSS = `
#film{position:fixed;inset:0;z-index:30;cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none}#film[hidden]{display:none}
#film::before,#film::after{content:"";position:absolute;left:0;right:0;height:11vh;background:#050406}#film::before{top:0}#film::after{bottom:0;height:calc(11vh + env(safe-area-inset-bottom))}#film.black{background:#050406}
#film p{position:absolute;z-index:1;left:0;right:0;bottom:calc(11vh + env(safe-area-inset-bottom) + 14px);margin:0 auto;width:min(760px,86vw);text-align:center;color:#f3e6c8;font:500 23px/1.4 Georgia,"Palatino Linotype",Palatino,serif;text-shadow:0 1px 2px #000,0 0 5px #000,0 0 10px #000,0 0 18px #000;opacity:0}#film.black p{bottom:auto;top:44%}
#film p.on{opacity:1;transition:opacity .7s}
#filmname{position:absolute;z-index:1;left:0;right:0;top:30%;text-align:center;color:#f6e7c4;text-shadow:0 0 34px rgba(255,170,80,.35),0 3px 18px #000;font-family:Georgia,"Palatino Linotype",Palatino,serif;pointer-events:none}#filmname[hidden],#filmcue[hidden]{display:none}#filmname b{display:block;font-size:min(10.5vw,108px);font-weight:500;letter-spacing:.14em;margin-right:-.14em;text-transform:uppercase;animation:fnb 5s ease-out both}#filmname i{display:block;margin-top:.3em;font-size:min(5.4vw,32px);letter-spacing:.3em;margin-right:-.3em;animation:fni 4s 1.3s ease-out both}
@keyframes fnb{from{opacity:0;letter-spacing:.34em;filter:blur(9px)}40%{opacity:1;filter:none}to{opacity:1;letter-spacing:.14em}}@keyframes fni{from{opacity:0}50%,to{opacity:1}}
#filmcue{position:absolute;z-index:1;left:0;right:0;top:calc(11vh + 14px);text-align:center;color:#ffd99a;font:600 19px/1.3 Georgia,serif;text-shadow:0 2px 10px #000;animation:fcue 1.1s ease-in-out infinite alternate}@keyframes fcue{from{opacity:.45}to{opacity:1}}
@media(prefers-reduced-motion:reduce){#filmname b,#filmname i,#filmcue{animation:none}}
#film button{position:absolute;z-index:2;right:calc(14px + env(safe-area-inset-right));top:calc(10px + env(safe-area-inset-top));min-width:76px;min-height:44px;border-radius:6px;border:1px solid #77603c;background:rgba(20,16,13,.75);color:#e8d9b5;font:600 16px/1 Georgia,serif}
@media(max-width:600px){#film p{font-size:20px}}@media(max-height:480px){#film::before{height:7vh}#film::after{height:9vh}#film p{font-size:18px;bottom:calc(9vh + 8px)}}
body.filmed>*:not(#film):not(#stage):not(#vig):not(script):not(style){visibility:hidden!important}`;
