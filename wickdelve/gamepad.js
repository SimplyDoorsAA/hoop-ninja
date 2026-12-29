/* Playing with a controller. In a fight the page reads the sticks and buttons itself; this file does everything else:
   it moves a highlight round the buttons of whatever menu is open, presses them, goes back, switches tabs and pauses.
   Buttons (Xbox names; PlayStation and Switch pads have them in the same places):
   A swing or press · B roll or back · X special · Y Art · LB change magic · RB roll · Start pause · D-pad emotes, or move in menus. */
export const gp = { menu: false, on: false, mask: 0 };
/* The controller in the player's hands. The iPad can list more than one (a second pad in a drawer, or one that has gone to sleep), so it is the one a button or stick was last pushed on, not simply the first */
let mine = -1; const last = {};
export function pad() {
  const all = navigator.getGamepads ? [...navigator.getGamepads()].filter(p => p && p.connected) : [];
  for (const p of all) { let m = 0; p.buttons.forEach((b, i) => { if (b && b.pressed) m |= 1 << i; }); p.axes.forEach((a, i) => { if (Math.abs(a || 0) > 0.55) m |= 1 << (20 + i); }); if (m & ~(last[p.index] ?? 0)) mine = p.index; last[p.index] = m; }
  return all.find(p => p.index === mine) || all[0] || null;
}
const seen = el => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
function modal() {   /* the box whose buttons the controller should drive, or null in a fight */
  for (const q of ['#padbox', '.sheet:not([hidden])', '#end:not([hidden])']) { const m = document.querySelector(q); if (seen(m)) return m; }
  return document.documentElement.dataset.gpAll ? document.body : null;
}
const items = m => [...m.querySelectorAll('button:not(:disabled), a[href]')].filter(seen);
let lastM = null, openAt = 0, cur = null, was = 0, dirWas = '', dirAt = 0, tip = null, style = null;
function mark(b) { if (cur && cur !== b) cur.classList.remove('gpf'); cur = b; if (!b) return; b.classList.add('gpf'); try { b.focus({ preventScroll: true }); } catch (_) {} b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
function move(m, dx, dy) {
  const list = items(m); if (!list.length) return; if (!cur || !list.includes(cur)) { mark(list.find(b => b === document.activeElement) || m.querySelector('button.main') || list[0]); return; }
  const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = null, bs = 1e9;
  for (const b of list) { if (b === cur) continue; const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, along = (x - ax) * dx + (y - ay) * dy, across = Math.abs((x - ax) * dy) + Math.abs((y - ay) * dx); if (along < 6) continue; const s = along + across * 2.2; if (s < bs) { bs = s; best = b; } }
  if (best) mark(best);
  else if (dy) { const sc = [...m.querySelectorAll('.glist'), m, ...m.querySelectorAll('*')].find(e => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)); if (sc) sc.scrollBy({ top: dy * 150 }); }   /* nothing further that way: scroll the list instead */
}
const label = o => ((o.firstChild && o.firstChild.textContent) || o.textContent || '').trim();
export function goBack(m) { const b = items(m).find(o => /^(Back|Resume|Done|Close|Not now|Keep playing|Walk away|Get up|Back to the start|Leave test mode)$/.test(label(o))); if (b) { b.click(); drop(); } return !!b; }   /* Escape does the same: run.js */
function drop() { if (cur) cur.classList.remove('gpf'); for (const o of document.querySelectorAll('.gpf')) o.classList.remove('gpf'); cur = null; }
function tabs(m, d) { const t = [...m.querySelectorAll('[data-tab]')].filter(seen); if (!t.length) return; const i = t.findIndex(b => b.getAttribute('aria-pressed') === 'true'); t[(i + d + t.length) % t.length].click(); drop(); }
function poll() {
  requestAnimationFrame(poll); const p = pad(); if (!p) { gp.menu = false; if (cur) drop(); return; }
  const B = i => (p.buttons[i] && p.buttons[i].pressed ? 1 : 0); let bits = 0; for (let i = 0; i < 16; i++) bits |= B(i) << i; const hit = bits & ~was; was = bits;
  const m = modal(); gp.menu = !!m; if (m) gp.mask = bits; else gp.mask &= bits;   /* buttons held while a menu was up stay ignored in the fight until released */
  if (m !== lastM) { lastM = m; openAt = performance.now(); } const fresh = performance.now() - openAt < 800;   /* a screen that has only just appeared ignores A for half a second, so mashing in a fight cannot choose on it */
  if (hit & (1 << 8)) { if (m) goBack(m); else { const b = document.getElementById('bag'); if (b && seen(b)) b.click(); } return; }   /* Back or Select opens and closes the bag */
  if (!m) { if (cur) drop(); if (hit & (1 << 9)) { const b = document.getElementById('pause'); if (b && seen(b)) b.click(); } return; }
  const x = p.axes[0] || 0, y = p.axes[1] || 0, dir = B(14) || x < -0.55 ? 'l' : B(15) || x > 0.55 ? 'r' : B(12) || y < -0.55 ? 'u' : B(13) || y > 0.55 ? 'd' : '', now = performance.now();
  if (dir && (dir !== dirWas || now > dirAt)) { dirAt = now + (dir !== dirWas ? 380 : 150); move(m, dir === 'l' ? -1 : dir === 'r' ? 1 : 0, dir === 'u' ? -1 : dir === 'd' ? 1 : 0); } dirWas = dir;
  { const ry = p.axes[3] || 0; if (Math.abs(ry) > 0.3) { const sc = [...m.querySelectorAll('.glist'), m, ...m.querySelectorAll('*')].find(e => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)); if (sc) sc.scrollBy({ top: ry * 16 }); } }   /* the right stick scrolls whatever is long */
  if (hit & 1 && !fresh) { const list = items(m); if (!cur || !list.includes(cur)) move(m, 0, 1); else { const b = cur; b.click(); if (!b.isConnected || !seen(b) || modal() !== m) drop(); } }
  else if (hit & 2 || hit & (1 << 9)) goBack(m);
  else if (hit & (1 << 4)) tabs(m, -1); else if (hit & (1 << 5)) tabs(m, 1);
  const m2 = modal(); if (m2 !== m) { drop(); return; }
  if (!cur || !cur.isConnected || !seen(cur)) { drop(); const list = items(m), f = list.find(b => b === document.activeElement) || m.querySelector('button.main') || list.find(b => b.getAttribute('aria-pressed') === 'true') || list[0]; if (f) mark(f); }
}
export function startGamepad() {
  if (gp.on) return; gp.on = true;
  style = document.createElement('style'); style.textContent = '.gpf{outline:3px solid #ffcf6b!important;outline-offset:3px;box-shadow:0 0 0 6px rgba(255,207,107,.25)}#gptip{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:60;max-width:92vw;padding:9px 14px;border-radius:12px;background:rgba(10,14,20,.92);color:#f3e7c9;font:600 14px/1.35 system-ui,sans-serif;text-align:center;pointer-events:none;border:1px solid rgba(255,207,107,.5)}'; document.head.append(style);
  addEventListener('gamepadconnected', () => { if (tip) tip.remove(); tip = document.createElement('div'); tip.id = 'gptip'; tip.setAttribute('role', 'status'); tip.textContent = 'Controller connected. A swing · B roll · X special · Y Art · right stick turns or picks a foe · click it to lock · D-pad up drinks · Back opens the bag, D-pad down wears a better find · D-pad left opens the map · Start opens the menu. In menus: stick or D-pad to move, right stick to scroll, A to choose, B to go back, LB and RB to change tab.'; document.body.append(tip); const t = tip; setTimeout(() => t.remove(), 9000); });
  requestAnimationFrame(poll);
}
