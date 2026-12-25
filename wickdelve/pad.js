/* Wickdelve: the player's own control layout. Every on-screen control can be moved and resized, and the whole set made more or less see-through.
   The layout is kept in the save as `pad`: { at: { id: [x, y, size] }, atP: the same for an upright screen, alpha, fixed }. Each way up has its own layout, so turning the iPad never stacks controls on top of each other. x and y are the middle of the control as a share of the screen (0 to 1). */
const IDS = ['swing', 'dash', 'throw', 'art', 'pause', 'more', 'stick', 'flask', 'lock', 'bag'], NAMES = { bag: 'Bag', swing: 'Main attack', dash: 'Roll', throw: 'Second attack', art: 'Art', pause: 'Pause', more: 'Emotes and view', stick: 'Move stick', flask: 'Flask', lock: 'Lock on' };
const MIN = 0.6, MAX = 1.8, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function cleanPad(p) {   // a damaged or edited save must still load: anything odd falls back to the normal layout
  const out = { at: {}, atP: {}, alpha: 1, fixed: false }; if (!p || typeof p !== 'object' || Array.isArray(p)) return out;
  if (typeof p.alpha === 'number' && Number.isFinite(p.alpha)) out.alpha = clamp(Math.round(p.alpha * 10) / 10, 0.3, 1); out.fixed = p.fixed === true; if (p.all === true) out.all = true;
  for (const k of ['at', 'atP']) { const src = p[k]; if (src && typeof src === 'object' && !Array.isArray(src)) for (const id of IDS) { const a = Object.prototype.hasOwnProperty.call(src, id) ? src[id] : null; if (Array.isArray(a) && a.length === 3 && a.every(v => typeof v === 'number' && Number.isFinite(v))) out[k][id] = [clamp(a[0], 0, 1), clamp(a[1], 0, 1), clamp(a[2], MIN, MAX)]; } }
  return out;
}
const CSS = `#padedit{position:fixed;inset:0;z-index:60;background:rgba(4,7,12,.5);touch-action:none;-webkit-user-select:none;user-select:none}
#padedit .ph{position:absolute;border:3px dashed #ffcf6b;border-radius:50%;box-sizing:border-box;background:rgba(255,207,107,.12);touch-action:none;cursor:grab;padding:0;color:#fff;font:700 13px/1 system-ui,-apple-system,sans-serif}
#padedit .ph.box{border-radius:18px}#padedit .ph.sel{border-style:solid;border-color:#fff;background:rgba(255,255,255,.2);box-shadow:0 0 0 4px rgba(255,207,107,.6)}
#padedit .ph span{position:absolute;left:50%;top:100%;transform:translate(-50%,4px);white-space:nowrap;text-shadow:0 1px 3px #000;pointer-events:none}
#padbox{z-index:2;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(430px,calc(100% - 24px));display:grid;gap:8px;padding:14px;border-radius:18px;background:rgba(10,18,24,.94);border:2px solid #9fd8e0;text-align:center;color:#d6e3e7;font:16px/1.3 system-ui,-apple-system,sans-serif}
#padbox h2{margin:0;font-size:22px;color:#ffcf6b}#padbox p{margin:0;font-size:15px}#padbox .row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center}
#padbox button{min-height:46px;padding:6px 16px;border-radius:23px;font-size:16px;touch-action:manipulation}#padbox button.main{border-color:#ffcf6b;background:#6b4f17}#padbox button:disabled{opacity:.4}#padbox.mini{top:8px;transform:translate(-50%,0);width:auto;padding:6px}#padbox.mini>:not(:last-child){display:none}
@media(max-height:480px){#padbox{gap:5px;padding:8px}#padbox h2{font-size:18px}#padbox button{min-height:44px;padding:4px 12px;font-size:15px}#padbox p{font-size:13px}}`;
export function makePad({ get, set, freeze }) {
  const $ = id => document.getElementById(id), el = (tag, props = {}, kids = []) => { const o = Object.assign(document.createElement(tag), props); o.append(...kids); return o; };
  document.head.append(el('style', { textContent: CSS }));
  const way = () => (innerWidth >= innerHeight ? 'at' : 'atP');
  const pad = { stick: { fixed: false, x: 0, y: 0, s: 1 }, custom: false }, size = id => { const o = $(id), w = (o && o.offsetWidth) || (id === 'swing' ? 98 : id === 'stick' ? 116 : id === 'flask' ? 62 : id === 'lock' ? 52 : id === 'bag' ? 66 : 78), h = (o && o.offsetHeight) || (id === 'swing' ? 98 : id === 'stick' ? 116 : id === 'pause' ? 44 : 78); return [w, h]; };
  const place = (id, a) => { const [w, h] = size(id), s = a[2], hw = w * s / 2, hh = h * s / 2; return [clamp(a[0] * innerWidth, Math.min(hw, innerWidth / 2), Math.max(innerWidth - hw, innerWidth / 2)), clamp(a[1] * innerHeight, Math.min(hh, innerHeight / 2), Math.max(innerHeight - hh, innerHeight / 2))]; };   // never off the screen, whatever way up the iPad is
  function apply() {
    const p = get(), at = p[way()]; pad.custom = false;
    for (const id of IDS) { if (id === 'stick') continue; const o = $(id); if (!o) continue; let a = at[id]; const st = o.style; if (!a && (id === 'flask' || id === 'lock') && at.swing && at.swing[0] < 0.5) a = [(id === 'flask' ? 243 : 222) / innerWidth, 1 - (id === 'flask' ? 53 : 120) / innerHeight, 1];   /* a left-handed layout saved before these two buttons existed: they go to the same side as the others */
      if (a) { pad.custom = true; const [w, h] = size(id), [x, y] = place(id, a); st.position = 'fixed'; st.left = x - w / 2 + 'px'; st.top = y - h / 2 + 'px'; st.right = st.bottom = 'auto'; st.transform = a[2] === 1 ? '' : `scale(${a[2]})`; }
      else for (const k of ['position', 'left', 'top', 'right', 'bottom', 'transform']) st.removeProperty(k); }
    /* a layout saved before Flask and Lock had their own places may cover them: they step aside to the nearest free spot */
    if (pad.custom) for (const id of ['flask', 'lock']) { const o = $(id); if (!o || at[id] || !o.offsetWidth) continue; const box = q => { const r = $(q); if (!r || !r.offsetWidth) return null; const b = r.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, Math.max(b.width, b.height) / 2]; }, me = box(id), rest = IDS.filter(q => q !== id && q !== 'stick').map(box).filter(Boolean), hit = (x, y) => rest.some(b => Math.hypot(b[0] - x, b[1] - y) < b[2] + me[2] - 2); if (!hit(me[0], me[1])) continue;
      let best = null; for (let r = 20; r < 420 && !best; r += 20) for (let k = 0; k < 16 && !best; k++) { const x = me[0] + Math.cos(k / 16 * 6.283) * r, y = me[1] + Math.sin(k / 16 * 6.283) * r; if (x > me[2] + 6 && x < innerWidth - me[2] - 6 && y > me[2] + 6 && y < innerHeight - me[2] - 6 && !hit(x, y)) best = [x, y]; }
      if (best) { const st = o.style; st.position = 'fixed'; st.left = best[0] - o.offsetWidth / 2 + 'px'; st.top = best[1] - o.offsetHeight / 2 + 'px'; st.right = st.bottom = 'auto'; } }
    for (const id of ['btns', 'more', 'pause', 'bag']) { const o = $(id); if (o) { if (p.alpha < 1) o.style.opacity = p.alpha; else o.style.removeProperty('opacity'); } }
    { const m = $('menu'), q = at.more && $('more').getBoundingClientRect(); if (m) { if (q) { const left = q.left - 216 > 8 ? q.left - 216 : Math.min(innerWidth - 208, q.right + 16); m.style.right = 'auto'; m.style.left = Math.max(8, left) + 'px'; m.style.top = clamp(q.top, 8, Math.max(8, innerHeight - 170)) + 'px'; } else for (const k of ['left', 'top', 'right']) m.style.removeProperty(k); } }   /* the Emotes list opens beside its button, wherever that is */
    const a = at.stick || [0.14, 0.72, 1], [x, y] = place('stick', a); Object.assign(pad.stick, { fixed: p.fixed, x, y, s: a[2], alpha: p.alpha });
    if (pad.onChange) pad.onChange(); if (redraw) redraw();
  }
  addEventListener('resize', apply); addEventListener('orientationchange', () => setTimeout(apply, 250));
  /* ----- the editor ----- */
  let box = null, redraw = null;
  const rectOf = id => { const at = get()[way()]; if (id === 'stick') { const a = at.stick || [0.14, 0.72, 1]; return a.slice(); } if (at[id]) return at[id].slice(); const o = $(id), r = o && o.getBoundingClientRect(); return r && r.width ? [(r.left + r.width / 2) / innerWidth, (r.top + r.height / 2) / innerHeight, 1] : null; };
  function open(done) {
    if (box) return; freeze(); document.body.classList.remove('tidy', 'quiet', 'whole', 'bypad'); let p = cleanPad(get()), sel = null; const hs = {};
    const commit = () => { set(p); apply(); draw(); };
    const info = el('p'), small = el('button', { type: 'button', textContent: 'Smaller' }), big = el('button', { type: 'button', textContent: 'Bigger' }), seeL = el('button', { type: 'button', textContent: 'More see-through' }), seeM = el('button', { type: 'button', textContent: 'More solid' }), fix = el('button', { type: 'button' });
    const hideB = el('button', { type: 'button', textContent: 'Hide this box', onclick: () => { const m = panel.classList.toggle('mini'); hideB.textContent = m ? 'Show the options' : 'Hide this box'; } });
    const panel = el('div', { id: 'padbox' }, [el('h2', { textContent: 'Your controls' }), el('p', { textContent: 'Drag any control to where you want it. Tap one to pick it, then change its size.' }), info, el('div', { className: 'row' }, [small, big]), el('div', { className: 'row' }, [seeL, seeM]), el('div', { className: 'row' }, [fix]),
      el('div', { className: 'row' }, [el('button', { type: 'button', textContent: 'Swap sides', onclick: () => { for (const id of ['swing', 'dash', 'throw', 'art', 'stick', 'flask', 'lock']) { const a = rectOf(id); if (a) p[way()][id] = [1 - a[0], a[1], a[2]]; } commit(); } }), el('button', { type: 'button', textContent: 'Back to normal', onclick: () => { p[way()] = {}; p.alpha = 1; p.fixed = false; sel = null; commit(); } }), el('button', { type: 'button', className: 'main', textContent: 'Done', onclick: close })]), hideB]);
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Your controls');
    box = el('div', { id: 'padedit' }, [panel]); document.body.append(box);
    const resize = d => { if (!sel) return; const a = rectOf(sel); if (!a) return; a[2] = clamp(Math.round((a[2] + d) * 10) / 10, MIN, MAX); p[way()][sel] = a; commit(); };
    small.onclick = () => resize(-0.1); big.onclick = () => resize(0.1); seeL.onclick = () => { p.alpha = clamp(Math.round((p.alpha - 0.1) * 10) / 10, 0.3, 1); commit(); }; seeM.onclick = () => { p.alpha = clamp(Math.round((p.alpha + 0.1) * 10) / 10, 0.3, 1); commit(); }; fix.onclick = () => { p.fixed = !p.fixed; commit(); };
    for (const id of IDS) { const h = hs[id] = el('button', { type: 'button', className: 'ph' + (id === 'pause' || id === 'more' ? ' box' : '') }, [el('span', { textContent: NAMES[id] })]); h.setAttribute('aria-label', NAMES[id]); box.append(h);
      let grab = null; h.addEventListener('pointerdown', e => { e.preventDefault(); sel = id; const a = rectOf(id); if (!a) return; grab = { id: e.pointerId, dx: a[0] * innerWidth - e.clientX, dy: a[1] * innerHeight - e.clientY, moved: false }; try { h.setPointerCapture(e.pointerId); } catch (_) {} draw(); });
      h.addEventListener('pointermove', e => { if (!grab || e.pointerId !== grab.id) return; const a = rectOf(id); if (!a) return; if (!grab.moved && Math.hypot(e.movementX, e.movementY) === 0 && Math.hypot(a[0] * innerWidth - e.clientX - grab.dx, a[1] * innerHeight - e.clientY - grab.dy) < 4) return; grab.moved = true; a[0] = clamp((e.clientX + grab.dx) / innerWidth, 0, 1); a[1] = clamp((e.clientY + grab.dy) / innerHeight, 0, 1); p[way()][id] = a; set(p); apply(); draw(); });
      for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) h.addEventListener(n, e => { if (grab && e.pointerId === grab.id) grab = null; });
      h.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); sel = id; const a = rectOf(id); if (!a) return; a[0] = clamp(a[0] + d[0] * 0.02, 0, 1); a[1] = clamp(a[1] + d[1] * 0.02, 0, 1); p[way()][id] = a; commit(); }); }
    function draw() {
      for (const id of IDS) { const h = hs[id], o = $(id), shown = id === 'stick' || (o && !o.hidden && o.getClientRects().length > 0), a = shown && rectOf(id); h.hidden = !a; if (!a) continue; const [w, h2] = size(id), [x, y] = place(id, a), s = a[2]; h.style.left = x - w * s / 2 + 'px'; h.style.top = y - h2 * s / 2 + 'px'; h.style.width = w * s + 'px'; h.style.height = h2 * s + 'px'; h.classList.toggle('sel', sel === id); }
      const a = sel && rectOf(sel); info.textContent = sel ? `${NAMES[sel]}: size ${Math.round((a ? a[2] : 1) * 100)}%` : 'Nothing picked yet.'; small.disabled = !sel || (a && a[2] <= MIN); big.disabled = !sel || (a && a[2] >= MAX);
      seeL.disabled = p.alpha <= 0.3; seeM.disabled = p.alpha >= 1; fix.textContent = p.fixed ? 'Move stick: stays in one place' : 'Move stick: appears under your thumb';
    }
    function close() { box.remove(); box = null; redraw = null; apply(); if (done) done(); }
    redraw = draw; draw(); panel.querySelector('button.main').focus({ preventScroll: true });
  }
  pad.apply = apply; pad.open = open; pad.editing = () => !!box; return pad;
}
