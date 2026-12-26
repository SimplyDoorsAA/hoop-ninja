/* Wickdelve: the player's own camera. Every slider changes the picture at once, while the fight goes on.
   The camera hangs on an arm behind the hero and turns freely round a point on his back: `dist` is the length of the arm, `height` the point it looks at, `pitch` the angle it rests at.
   Kept in the save as `cam`: { at, atP: numbers from the first camera (up to 1.25.0), never changed again, so that an older game still reads them;
   v2: { at: { dist, height, … }, atP: the same for an upright screen } }. Only values that differ from the normal view are stored, so an older save simply has none and starts on the new view. */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* key: [name, smallest, largest, step, normal, normal on an upright screen, how the value is written] */
const m = v => v.toFixed(2) + ' m', times = v => Math.round(v * 100) + '%', m1 = v => v.toFixed(1) + ' m';
export const DIALS = {
  dist: ['Distance', 2, 9, 0.1, 4.6, 5.8, m1],
  height: ['Height it looks at', 0.6, 2.6, 0.05, 1.6, 1.05, m],
  pitch: ['Angle it rests at', -10, 45, 1, 6, 9, v => (v ? Math.abs(v) + '° ' + (v < 0 ? 'from below' : 'from above') : 'level')],
  side: ['Sideways from the hero', 0, 1.8, 0.05, 0.3, 0.1, m],
  zoom: ['Zoom out', 35, 85, 1, 48, 62, v => v + '°'],
  boss: ['Step back for guardians', 0, 6, 0.1, 2, 2.4, m1],
  crowd: ['Step back in a crowd', 0, 3, 0.1, 0, 0, m1],
  follow: ['How tightly it follows', 3, 20, 1, 9, 9, v => String(v)],
  swing: ['Swings round behind you', 0, 3, 0.1, 0, 0, v => (v ? v.toFixed(1) : 'never')],
  turn: ['Finger and stick turning', 0.3, 2.5, 0.1, 1, 1, times]
};
const SWITCH = { left: false, flip: false, hold: true };   /* hold: the camera is locked, nothing but the player turns it, tilts it or changes its distance; it only goes where the hero goes. over the left shoulder; up and down the other way round */
/* the first camera's sliders: [smallest, largest, normal, normal upright]. Its numbers were set against another normal view, so they are kept apart and only read */
const OLD = { dist: [2, 9, 4.2, 6.6], height: [1, 5, 2.7, 3.3], side: [0, 1.8, 0.62, 0.35], tilt: [-20, 12, 0, 0], zoom: [35, 85, 54, 54], boss: [0, 6, 2.6, 2.6], follow: [3, 20, 10, 10], swing: [0, 3, 0.9, 0.9], turn: [0.3, 2.5, 1, 1] }, OLDSW = ['left', 'swap'];
/* the first camera stood `height` up and `dist` back and looked at a spot three metres ahead of the hero: the same picture on the new arm */
export function fromOld(s, w) { const i = w === 'at' ? 2 : 3, g = k => s[k] ?? OLD[k][i], p = Math.atan2(g('height') - 1.05, g('dist') + 3), o = { dist: g('dist') / Math.cos(p), height: g('height') - g('dist') * Math.tan(p), pitch: p * 180 / Math.PI - g('tilt'), side: g('side'), zoom: g('zoom'), boss: g('boss'), follow: g('follow'), swing: g('swing'), turn: g('turn') };
  for (const k of Object.keys(o)) { const d = DIALS[k]; o[k] = clamp(+(Math.round(o[k] / d[3]) * d[3]).toFixed(3), d[1], d[2]); } o.left = !!s.left; return o; }
/* ready-made views to start from: the arm so many times as long, the angle and the height so much more */
const VIEWS = { Normal: [1, 0, 0], Near: [0.78, -2, -0.1], Far: [1.35, 3, 0], High: [1.3, 18, -0.2], 'Old view': null };

const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), plain = s => !!s && typeof s === 'object' && !Array.isArray(s);
export function cleanCam(c) {   /* a damaged or older save still loads */
  const out = { at: {}, atP: {}, v2: { at: {}, atP: {} } }; if (!plain(c)) return out;
  for (const k of ['at', 'atP']) { const s = c[k]; if (plain(s)) { for (const d of Object.keys(OLD)) { const v = own(s, d) ? s[d] : null; if (typeof v === 'number' && Number.isFinite(v)) out[k][d] = clamp(v, OLD[d][0], OLD[d][1]); } for (const b of OLDSW) if (own(s, b) && typeof s[b] === 'boolean') out[k][b] = s[b]; }
    const n = plain(c.v2) ? c.v2[k] : null; if (plain(n)) { for (const d of Object.keys(DIALS)) { const v = own(n, d) ? n[d] : null; if (typeof v === 'number' && Number.isFinite(v)) out.v2[k][d] = clamp(v, DIALS[d][1], DIALS[d][2]); } for (const b of Object.keys(SWITCH)) if (own(n, b) && typeof n[b] === 'boolean') out.v2[k][b] = n[b]; } }
  return out;
}

export const CAM_CSS = `
#campan{position:fixed;z-index:12;left:calc(10px + env(safe-area-inset-left));top:calc(164px + env(safe-area-inset-top));width:min(318px,calc(100vw - 20px));max-height:calc(100vh - 180px - env(safe-area-inset-top) - env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:6px;padding:10px;border:2px solid #5d4a30;border-radius:6px;background:rgba(20,16,16,.86);color:#eadfc9;font:600 14px/1.25 system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 8px 26px rgba(0,0,0,.6);touch-action:none}
#campan .list{overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;display:grid;gap:7px;min-height:0}
#campan h2{margin:0;font:700 18px/1.2 Georgia,Palatino,serif;color:#ffd98a}#campan .head{display:flex;justify-content:space-between;align-items:center;gap:8px}
#campan .row{display:flex;flex-wrap:wrap;gap:6px}#campan .row button{flex:1 1 auto}#campan .row.views{flex-wrap:nowrap;gap:4px}#campan .row.views button{min-width:44px;padding:4px 2px;font-size:13px}
#campan button{min-height:44px;min-width:44px;padding:4px 10px;border-radius:6px;font-size:14px;touch-action:manipulation}#campan button.main{background:#7a3f12;border-color:#ffcf6b}#campan button:disabled{opacity:.45}
#campan .dial{display:grid;grid-template-columns:44px 1fr 44px;gap:2px 6px;align-items:center;border-radius:6px}#campan .dial label{grid-column:1/-1;display:flex;justify-content:space-between;gap:8px}#campan .dial output{color:#ffcf6b;font-variant-numeric:tabular-nums}
#campan .dial button{padding:0;font-size:22px}#campan .dial.on{outline:2px solid #ffcf6b;outline-offset:2px}
#campan input[type=range]{width:100%;height:44px;margin:0;accent-color:#ffb347;touch-action:none;background:transparent}
#campan textarea{width:100%;height:74px;font:12px/1.35 ui-monospace,Menlo,monospace;color:#f3e7cf;background:#0e0c0c;border:1px solid #77603c;border-radius:4px;-webkit-user-select:text;user-select:text;touch-action:auto}
#campan p{margin:0;font-size:13px;color:#cbbd9f}
#campan .nav{display:none}#campan.one .nav{display:flex}#campan.one .list{display:none}#campan.one .solo{display:block}#campan .solo{display:none}
@media(max-width:600px){#campan{top:auto;bottom:calc(8px + env(safe-area-inset-bottom));left:8px;width:calc(100vw - 16px);max-height:46vh}#campan.one{bottom:auto;top:calc(172px + env(safe-area-inset-top));width:min(300px,calc(100vw - 132px))}}
@media(max-height:480px){#campan{top:calc(8px + env(safe-area-inset-top));max-height:calc(100vh - 16px)}#campan.one{top:calc(100px + env(safe-area-inset-top));width:300px}}
body.menuing #campan{display:none}`;

/* get: the kept settings, set: keep new ones, say: a line for the player */
export function makeCam({ get, set, el, say, land = () => '' }) {
  const way = () => (innerWidth >= innerHeight ? 'at' : 'atP'), normal = (k, w = way()) => DIALS[k][w === 'at' ? 4 : 5];
  let now = cleanCam(get()), view = {}, box = null, dials = {}, pickAt = 0, other = null, dirAt = 0, dirWas = 0;
  const full = (c, w = way()) => { const o = {}; for (const k of Object.keys(DIALS)) o[k] = c.v2[w][k] ?? normal(k, w); for (const k of Object.keys(SWITCH)) o[k] = c.v2[w][k] ?? SWITCH[k]; return o; };
  const C = { view: () => view }, fit = () => { view = full(now); }; fit();
  const put = (k, v) => { const w = way(), d = DIALS[k]; if (d) v = clamp(Math.round((v - d[1]) / d[3]) * d[3] + d[1], d[1], d[2]), v = +v.toFixed(3); if (v === (d ? normal(k) : SWITCH[k])) delete now.v2[w][k]; else now.v2[w][k] = v; fit(); paint(); };
  /* a whole view at once: what it does not name goes back to normal, but how the camera handles (turning, following, which shoulder) stays as the player set it, unless the view brings its own */
  const lay = o => { const w = way(), from = now.v2[w]; now.v2[w] = {}; for (const k of ['left', 'flip', 'boss', 'crowd', 'follow', 'swing', 'turn', 'hold']) if (from[k] !== undefined && o[k] === undefined) now.v2[w][k] = from[k]; other = null; fit(); for (const k of Object.keys(o)) put(k, o[k]); paint(); };
  const mine = () => Object.keys(now[way()]).length > 0;   /* numbers kept with the first camera */
  const same = () => JSON.stringify(full(now)) === JSON.stringify(full(cleanCam(get())));
  C.text = () => { const w = way(), v = full(now); return `Wickdelve camera 2, ${w === 'at' ? 'sideways' : 'upright'} screen ${innerWidth}x${innerHeight}: ` + Object.keys(DIALS).map(k => `${k} ${v[k]}`).join(', ') + `, shoulder ${v.left ? 'left' : 'right'}, up and down ${v.flip ? 'flipped' : 'normal'}, lock camera ${v.hold ? 'on' : 'off'}${land()}`; };
  const btn = (text, fn, cls = '') => { const b = el('button', { type: 'button', textContent: text, className: cls }); 
    /* a finger works a button on lifting, even while another finger holds the move stick (a browser gives only the first finger a click); a finger that slid was scrolling */
    let at = null, done = -1e9; b.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') at = [e.pointerId, e.clientX, e.clientY]; });
    b.addEventListener('pointerup', e => { if (at && at[0] === e.pointerId && !b.disabled && Math.hypot(e.clientX - at[1], e.clientY - at[2]) < 12) { done = performance.now(); fn(b); } at = null; }); b.addEventListener('pointercancel', () => { at = null; });
    b.addEventListener('click', e => { if (e.detail && performance.now() - done < 600) return; fn(b); if (e.detail) b.blur(); }); return b; };
  let keepB, flipB, sideB, swapB, holdB, note, out, solo, listEl, sizeB, oldB;
  function build() {
    const list = el('div', { className: 'list' }); dials = {};
    list.append(el('div', { className: 'row views' }, Object.keys(VIEWS).map(n => btn(n, () => { const w = way(), v = VIEWS[n]; lay(v ? { dist: normal('dist') * v[0], pitch: normal('pitch') + v[1], height: normal('height') + v[2] } : (({ dist, height, pitch, side, zoom }) => ({ dist, height, pitch, side, zoom }))(fromOld({}, w))); note.textContent = v ? '' : 'The view of the first camera, on the new arm.'; }))));
    oldB = btn('My old view', () => { lay(fromOld(now[way()], way())); note.textContent = 'Your numbers from the first camera, on the new arm.'; }); list.append(el('div', { className: 'row' }, [oldB]));
    for (const k of Object.keys(DIALS)) { const d = DIALS[k], r = el('input', { type: 'range', min: d[1], max: d[2], step: d[3] }), o = el('output'), id = 'cam_' + k; r.id = id; r.setAttribute('aria-label', d[0]);
      r.addEventListener('input', () => { pickAt = Object.keys(DIALS).indexOf(k); put(k, +r.value); }); r.addEventListener('pointerup', () => r.blur());
      const step = s => { pickAt = Object.keys(DIALS).indexOf(k); put(k, view[k] + s * d[3] * (d[2] - d[1] > 30 * d[3] ? 2 : 1)); }, less = btn('−', () => step(-1)), more = btn('+', () => step(1)); less.setAttribute('aria-label', d[0] + ': less'); more.setAttribute('aria-label', d[0] + ': more');
      const lab = el('label', {}, [el('span', { textContent: d[0] }), o]); const row = el('div', { className: 'dial' }, [lab, less, r, more]); dials[k] = { r, o, row }; list.append(row); }
    holdB = btn('', () => { const on = !view.hold, k = cleanCam(get()); for (const c of [now, k]) for (const w of ['at', 'atP']) if (on) delete c.v2[w].hold; else c.v2[w].hold = false; fit(); if (!other) set(k); note.textContent = view.hold ? 'Locked: it moves with you and turns only when you turn it.' : 'Free: it turns to foes by itself, steps back for guardians and shakes with heavy blows.'; paint(); });
    solo = el('div', { className: 'solo' }); listEl = list;
    sideB = btn('', () => put('left', !view.left)); swapB = btn('', () => put('flip', !view.flip)); list.append(el('div', { className: 'row' }, [sideB, swapB]));
    list.append(el('div', { className: 'row' }, [btn('Back to normal', () => { now.v2[way()] = {}; other = null; note.textContent = ''; fit(); paint(); }), btn('Copy my numbers', () => copy())]));
    out = el('textarea', { readOnly: true, hidden: true }); out.setAttribute('aria-label', 'Your camera numbers'); note = el('p'); note.setAttribute('role', 'status'); list.append(note, out);
    keepB = btn('Keep this view', () => { set(cleanCam(now)); other = null; note.textContent = 'Kept. It stays like this until you change it.'; paint(); say('This camera view is kept.'); }, 'main'); flipB = btn('', () => { if (other) { now = other; other = null; } else { other = cleanCam(now); now = cleanCam(get()); } fit(); paint(); });
    box = el('div', { id: 'campan' }, [el('div', { className: 'head' }, [el('h2', { textContent: 'Camera' }), sizeB = btn('', () => shape(!one)), btn('Close', () => C.toggle(false))]), solo, el('div', { className: 'row nav' }, [btn('Previous', () => go(-1)), btn('Next', () => go(1))]), el('div', { className: 'row' }, [holdB]), el('div', { className: 'row' }, [keepB, flipB]), list]); box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Camera sliders'); box.hidden = true;
    box.addEventListener('keydown', e => { if (e.target.matches('input') && /^(Arrow|Home|End|Page)/.test(e.key)) e.stopPropagation(); });   /* arrows on a slider move the slider, not the hero */
    document.body.append(box);
  }
  /* on a phone one slider shows at a time, so the fight stays in sight; the rest are one tap away */
  let one = null; const go = d => { const n = Object.keys(DIALS).length; pickAt = (pickAt + d + n) % n; shape(one); };
  function shape(v) { one = v; box.classList.toggle('one', one); sizeB.textContent = one ? 'All' : 'One'; sizeB.setAttribute('aria-label', one ? 'Show all sliders' : 'Show one slider at a time'); Object.values(dials).forEach((q, i) => { if (one && i === pickAt) solo.replaceChildren(q.row); }); Object.values(dials).forEach((q, i) => { if (!(one && i === pickAt)) sideB.parentNode.before(q.row); }); paint(); }
  function paint() { if (!box) return; const keys = Object.keys(DIALS); keys.forEach((k, i) => { const q = dials[k]; q.r.value = view[k]; q.o.textContent = DIALS[k][6](view[k]); q.row.classList.toggle('on', C.pad && i === pickAt); const rest = view.hold && (k === 'boss' || k === 'crowd' || k === 'swing'); q.row.inert = rest; q.row.style.opacity = rest ? 0.4 : ''; });
    holdB.textContent = `Lock camera: ${view.hold ? 'on' : 'off'}${C.pad ? ' (left shoulder button)' : ''}`; holdB.setAttribute('aria-pressed', String(view.hold)); holdB.classList.toggle('main', view.hold);
    sideB.textContent = `Shoulder: ${view.left ? 'left' : 'right'}`; swapB.textContent = `Up and down: ${view.flip ? 'flipped' : 'normal'}`; oldB.parentNode.hidden = !mine(); const s = same(); keepB.disabled = s; keepB.textContent = s ? 'View kept' : 'Keep this view'; flipB.textContent = other ? 'Show my new view' : 'Compare with kept'; flipB.disabled = s && !other; for (const q of [listEl, solo]) { q.inert = !!other; q.style.opacity = other ? 0.4 : ''; }   /* while the kept view is shown, the sliders rest, so the new view is never lost */ if (!out.hidden) out.value = C.text(); }
  function copy() { const t = C.text(); out.hidden = false; out.value = t; const done = ok => { note.textContent = ok ? 'Copied. Paste it into our chat.' : 'Hold a finger on the numbers below to copy them, or send a screenshot.'; };
    const old = () => { try { out.focus(); out.select(); out.setSelectionRange(0, t.length); const ok = document.execCommand('copy'); out.blur(); return ok; } catch (e) { return false; } };
    try { navigator.clipboard.writeText(t).then(() => done(true), () => done(old())); } catch (e) { done(old()); } }
  C.open = () => !!box && !box.hidden;
  C.toggle = on => { if (!box) build(); box.hidden = on === undefined ? !box.hidden : !on; C.pad = false; if (box.hidden) { if (other) { now = other; other = null; fit(); } } else shape(one === null ? innerWidth < 600 || innerHeight < 480 : one); const b = document.getElementById('view'); if (b) b.setAttribute('aria-expanded', String(!box.hidden)); paint(); };
  /* a controller: up and down pick a slider, left and right move it. Held down, it repeats */
  C.keep = () => { if (!keepB.disabled) keepB.click(); };
  C.hold = () => { holdB.click(); say(`Lock camera: ${view.hold ? 'on' : 'off'}`); };
  let viewN = 0; C.next = () => { const l = [...box.querySelectorAll('.views button')]; viewN = (viewN + 1) % l.length; l[viewN].click(); note.textContent = l[viewN].textContent + '. The top button keeps this view.'; say(l[viewN].textContent + ' view. The top button keeps it.'); };
  C.steer = (dx, dy, t) => { if (other) return; const d = dx ? (dx > 0 ? 'r' : 'l') : dy ? (dy > 0 ? 'd' : 'u') : 0; if (!d) { dirWas = 0; return; } if (d === dirWas && t < dirAt) return; dirAt = t + (d === dirWas ? 70 : 350); dirWas = d; C.pad = true; const keys = Object.keys(DIALS); if (dy) { go(dy); dials[keys[pickAt]].row.scrollIntoView({ block: 'nearest' }); } else { const k = keys[pickAt]; put(k, view[k] + dx * DIALS[k][3]); } };
  C.reload = () => { now = cleanCam(get()); other = null; fit(); paint(); };
  addEventListener('resize', () => { fit(); one = null; if (C.open()) C.toggle(true); });
  return C;
}
