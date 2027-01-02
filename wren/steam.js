/* The 2026 Steam Controller, shown to the game as an ordinary controller through navigator.getGamepads(), so js/input.js needs no change.
   1. Chrome or Edge on a computer: read in full over WebHID. Report layout and the "lizard mode off" setting: Linux drivers/hid/hid-steam.c.
   2. Everywhere else (iPad, iPhone): the controller acts as a keyboard and mouse. The player presses each control once; what it sends is kept and played back as that button.
   Saved on this device as staydownwrenlook_steam_v1. Made from wickdelve2/steam.js by the release script. Loaded before the game. */
(() => {
  const KEY = 'staydownwrenlook_steam_v1', V2 = 'wickdelve2_steam_v1', VALVE = 0x28de, IDS = [0x1302, 0x1303, 0x1304, 0x1305], now = () => performance.now();
  const real = navigator.getGamepads ? navigator.getGamepads.bind(navigator) : () => [];
  const on = new Array(17).fill(false), axes = [0, 0, 0, 0], minUp = new Array(17).fill(0); let source = '', stamp = 0, ui = null, map = null, trig = [0, 0];
  navigator.getGamepads = () => { const L = [...(real() || [])]; if (source && !ui) L.push(pad()); return L; };
  function pad() { const t = now(); return { id: 'Steam Controller', index: 9, connected: true, mapping: 'standard', timestamp: stamp, axes: [...axes], buttons: on.map((v, i) => { const p = v || t < minUp[i]; return { pressed: p, touched: p, value: i === 6 || i === 7 ? Math.max(trig[i - 6], p ? 1 : 0) : p ? 1 : 0 }; }) }; }   /* a very quick press lasts at least 50 ms, so no frame can miss it */
  const press = (i, v) => { if (v && !on[i]) minUp[i] = now() + 50; on[i] = v; stamp = now(); };
  const rest = () => { on.fill(false); axes.fill(0); trig = [0, 0]; minUp.fill(0); dirs.clear(); };

  /* ---- 1. the whole controller, over WebHID ---- */
  const BITS = [[0, 0], [0, 1], [0, 2], [0, 3], [2, 3], [1, 1], [3, 3], [2, 7], [1, 6], [0, 6], [1, 7], [0, 5], [1, 5], [1, 2], [1, 4], [1, 3], null];   /* byte after the sequence number, bit: in the order of a standard controller */
  const open = new Set(); let hidAt = 0;
  const near = v => Math.abs(v) < 0.02 ? 0 : Math.max(-1, v);
  function report(e) {
    if (e.reportId !== 0x42 && e.reportId !== 0x45 || e.data.byteLength < 17) return; const d = e.data, b = i => d.getUint8(1 + i), s = i => d.getInt16(i, true) / 32767;
    source = 'hid'; hidAt = now(); BITS.forEach((q, i) => { if (q) { const v = !!(b(q[0]) >> q[1] & 1); if (v !== on[i]) press(i, v); } });
    trig = [Math.max(0, s(5)), Math.max(0, s(7))]; axes[0] = near(s(9)); axes[1] = near(-s(11)); axes[2] = near(s(13)); axes[3] = near(-s(15)); stamp = now(); if (ui && ui.heard) ui.heard();
  }
  const size = (d, id) => { for (const c of d.collections || []) for (const r of c.featureReports || []) if (r.reportId === id) return Math.ceil((r.items || []).reduce((n, i) => n + i.reportSize * i.reportCount, 0) / 8); return 0; };
  const quiet = d => { const n = size(d, 1) || 63, a = new Uint8Array(Math.max(5, n)); a.set([0x87, 3, 9, 0, 0]); return d.sendFeatureReport(1, a).catch(() => { }); };   /* "stop acting as a keyboard and mouse"; it goes back to that by itself a few seconds after the page closes */
  async function use(d) { if (open.has(d)) return; if (!d.opened) await d.open(); open.add(d); d.addEventListener('inputreport', report); await quiet(d); }
  const ours = d => d.vendorId === VALVE && IDS.includes(d.productId);
  if (navigator.hid) {
    const back = async () => { try { for (const d of await navigator.hid.getDevices()) if (ours(d)) await use(d).catch(() => { }); } catch (_) { } }; back();
    navigator.hid.addEventListener('connect', back); navigator.hid.addEventListener('disconnect', e => { open.delete(e.device); if (source === 'hid') { source = ''; rest(); } });
    setInterval(() => { for (const d of open) quiet(d); if (source === 'hid' && now() - hidAt > 4000) { source = ''; rest(); } }, 2500);
  }

  /* ---- 2. keys and clicks the player has shown us ---- */
  const dirs = new Set(), steer = () => { axes[0] = (dirs.has('r') ? 1 : 0) - (dirs.has('l') ? 1 : 0); axes[1] = (dirs.has('d') ? 1 : 0) - (dirs.has('u') ? 1 : 0); const l = Math.hypot(axes[0], axes[1]); if (l > 1) { axes[0] /= l; axes[1] /= l; } stamp = now(); };
  const clean = m => { if (!m || typeof m !== 'object' || !m.to || typeof m.to !== 'object') return null; const to = {}; for (const k of Object.keys(m.to).slice(0, 40)) { const v = m.to[k]; if (/^[km]:/.test(k) && (Number.isInteger(v) && v >= 0 && v < 16 || /^[udlr]$/.test(v))) to[k] = v; } return Object.keys(to).length ? { to, names: m.names && typeof m.names === 'object' ? m.names : {} } : null; };
  try { map = clean(JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem(V2) ?? 'null')); } catch (_) { }
  function sig(k, v) { if (!map || !(k in map.to)) return false; if (source !== 'hid') { source = 'keys'; const q = map.to[k]; if (typeof q === 'number') press(q, v); else { v ? dirs.add(q) : dirs.delete(q); steer(); } } return true; }
  const eat = e => { e.preventDefault(); e.stopImmediatePropagation(); }, name = e => 'k:' + (e.code || e.key);
  for (const t of ['keydown', 'keyup']) addEventListener(t, e => { if (ui) { if (ui.key) { eat(e); ui.key(name(e), t === 'keydown', e.repeat); } return; } if (t === 'keydown' && e.repeat ? map && name(e) in map.to : sig(name(e), t === 'keydown')) eat(e); }, true);
  const control = e => e.target.closest && e.target.closest('button,a,input,label,textarea');   /* the pointer can still press the game's own buttons */
  let finger = false; addEventListener('pointerdown', e => { finger = e.pointerType !== 'mouse'; }, true);   /* a finger's tap is followed by a pretend mouse click, which is not the controller */
  for (const t of ['mousedown', 'mouseup']) addEventListener(t, e => { if (finger) return; const k = 'm:' + e.button, d = t === 'mousedown'; if (ui) { if (ui.key && !(d && control(e))) ui.key(k, d, false); return; } if (d && control(e)) return; if (sig(k, d)) { e.stopImmediatePropagation(); if (d) e.preventDefault(); } }, true);
  addEventListener('pointerdown', e => { if (!ui && e.pointerType === 'mouse' && map && 'm:' + e.button in map.to && !control(e)) e.stopImmediatePropagation(); }, true);
  addEventListener('contextmenu', e => { if (ui || map) e.preventDefault(); }, true);
  const drop = () => { if (source === 'keys') rest(); }; addEventListener('blur', drop); document.addEventListener('visibilitychange', () => { if (document.hidden) drop(); });

  /* ---- showing it the controls ---- */
  const STEPS = [['lu', 'Left stick up'], ['ld', 'Left stick down'], ['ll', 'Left stick left'], ['lr', 'Left stick right'], ['du', 'D-pad up'], ['dd', 'D-pad down'], ['dl', 'D-pad left'], ['dr', 'D-pad right'], ['0', 'A'], ['1', 'B'], ['2', 'X'], ['3', 'Y'], ['4', 'L1'], ['5', 'R1'], ['6', 'L2'], ['7', 'R2'], ['9', 'Menu', 'The small button to the right of the Steam button'], ['8', 'View', 'The small button to the left of the Steam button'], ['11', 'Right stick click', 'Press the right stick straight down'], ['r4', 'R4', 'Back of the controller, upper right'], ['r5', 'R5', 'Back of the controller, lower right'], ['l4', 'L4', 'Back of the controller, upper left'], ['l5', 'L5', 'Back of the controller, lower left']];
  const NAMES = Object.fromEntries(STEPS.map(s => [s[0], s[1]]));
  const ROLES = [['Dodge, hold to run', 1, ['1']], ['Attack', 2, ['2']], ['Heavy attack', 3, ['3', '7']], ['Use, and choose in menus', 0, ['0']], ['Block', 4, ['4', '6']], ['Eat', 13, []], ['Bag', 9, ['9']], ['Skill', 5, ['5']], ['Settings', 8, ['8']], ['Watch one enemy', 11, ['11']]], NEED = 5;   /* most needed first */
  function plan(heard) {   /* heard: control -> its signals. Gives every move in the game a control that really works, or null if it cannot be played */
    const own = {}, used = new Set(), take = (id, s) => { own[id] = s; used.add(s); }; const fresh = id => (heard[id] || []).find(s => !used.has(s));
    const four = p => ['u', 'd', 'l', 'r'].map(c => p + c), whole = p => { const s = four(p).map(id => (heard[id] || [])[0]); return s.every(Boolean) && new Set(s).size === 4 ? s : null; };
    const move = whole('l') ? 'l' : whole('d') ? 'd' : ''; if (!move) return null; whole(move).forEach((s, i) => take(four(move)[i], s)); const to = {}; four(move).forEach(id => { to[own[id]] = id[1]; });
    for (const [id] of STEPS) if (!own[id] && id.length < 3 && !(move === 'd' && id[0] === 'l' && /[udlr]$/.test(id))) { const s = fresh(id); if (s) take(id, s); }
    const free = new Set(Object.keys(own).filter(id => !four(move).includes(id))), roles = ROLES.map(([label, n, home]) => ({ label, n, at: [] , home }));
    for (const r of roles) for (const h of r.home) if (free.has(h)) { r.at.push(h); free.delete(h); }
    if (free.has('dd')) { roles[5].at.push('dd'); free.delete('dd'); }
    roles.forEach((r, i) => { if (r.at.length) return; let id = ['r4', 'l4', 'r5', 'l5', 'du', 'dl', 'dr'].find(q => free.has(q)); if (id) free.delete(id); else { const two = roles.find(q => q.at.length > 1); if (two) id = two.at.pop(); else for (let j = roles.length - 1; j > i; j--) if (roles[j].at.length) { id = roles[j].at.pop(); break; } } if (id) r.at.push(id); });
    for (const r of roles) for (const id of r.at) to[own[id]] = r.n; if (roles.filter(r => r.at.length).length < NEED) return null;
    return { to, names: Object.fromEntries([['Move', move === 'l' ? 'Left stick' : 'D-pad'], ...roles.map(r => [r.label, r.at.map(id => NAMES[id]).join(' or ') || 'No button left'])]) };
  }
  const css = `#steam{position:fixed;inset:0;z-index:200;overflow:auto;background:#07090d;color:#e9dfc8;font:19px/1.5 Georgia,serif;-webkit-user-select:none;user-select:none;touch-action:pan-y}#steam main{min-height:100%;box-sizing:border-box;max-width:680px;margin:auto;padding:calc(22px + env(safe-area-inset-top)) 24px calc(22px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:14px;justify-content:center}#steam h2{font-size:32px;line-height:1.15;margin:0;font-weight:400;color:#f0e0b6}#steam p{margin:0}#steam small{color:#a59c88;font-size:16px}#steam .big{font-size:clamp(38px,9vw,64px)}#steam .hear{min-height:1.5em;color:#9fd3b4}#steam .no{color:#e9a873}#steam .acts{display:flex;flex-wrap:wrap;gap:12px}#steam button{font:inherit;min-height:50px;padding:8px 20px;background:#15171b;color:inherit;border:1px solid #6d5c39;border-radius:0}#steam button.go{background:#c9a862;color:#14100a;border-color:#c9a862}#steam dl{display:grid;grid-template-columns:auto 1fr;gap:2px 18px;margin:0;font-size:17px}#steam dt{color:#a59c88}#steam dd{margin:0}#steam textarea{height:90px;width:100%;box-sizing:border-box;background:#0d1014;color:inherit;border:1px solid #6d5c39;-webkit-user-select:text;user-select:text}`;
  function screen(html, acts) { if (!ui) { rest(); const e = document.createElement('div'); e.id = 'steam'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Steam Controller'); e.innerHTML = '<style></style><main></main>'; e.firstChild.textContent = css; document.body.append(e); ui = { el: e }; for (const n of ['pointerdown', 'click', 'touchstart']) e.addEventListener(n, v => v.stopPropagation()); } clearInterval(ui.timer); ui.key = ui.heard = null; const m = ui.el.querySelector('main'); m.innerHTML = html + '<div class="acts"></div>'; ui.el.scrollTop = 0; for (const [t, f, c] of acts) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; if (c) b.className = c; b.addEventListener('click', f); m.lastChild.append(b); } return m; }
  const close = () => { if (!ui) return; clearInterval(ui.timer); ui.el.remove(); ui = null; rest(); if (source === 'keys' && !map) source = ''; };
  const table = n => `<dl>${Object.entries(n).map(([k, v]) => `<dt>${k}</dt><dd>${String(v).replace(/[<&]/g, '')}</dd>`).join('')}</dl>`;
  function home() {
    if (source === 'hid') return screen('<h2>Steam Controller connected</h2><p>Every button and both sticks work.</p>', [['Done', close, 'go']]);
    if (map) return screen('<h2>Your Steam Controller</h2>' + table(map.names), [['Done', close, 'go'], ['Set it up again', teach], ['Forget it', () => { map = null; source = ''; try { localStorage.setItem(KEY, 'null'); } catch (_) { } home(); }]]);
    if (navigator.hid) return screen('<h2>Steam Controller</h2><p>Connect the controller to this computer by Bluetooth or cable, and quit Steam. Then press Connect and pick it in the list.</p>', [['Connect', connect, 'go'], ['Not in the list', teach], ['Back', close]]);
    if (!navigator.maxTouchPoints) return screen('<h2>Open the game in Chrome</h2><p>This browser cannot read the Steam Controller. Open this same page in Chrome on this computer, and press Steam Controller there.</p>', [['Back', close, 'go']]);   /* Safari on a Mac; an iPad has touch */
    screen('<h2>Steam Controller</h2><p>Here the controller can only act as a keyboard and mouse, so the game has to learn its buttons once.</p><p>Connect it in Settings, then Bluetooth. Then touch Start, and use each control when it is named.</p>', [['Start', teach, 'go'], ['Back', close]]);
  }
  async function connect() {
    let L = []; try { L = await navigator.hid.requestDevice({ filters: IDS.map(productId => ({ vendorId: VALVE, productId })) }); } catch (_) { } if (!L.length) return; let fail = ''; for (const d of L) try { await use(d); } catch (e) { fail = String(e && e.message || e); }
    if (source === 'hid') return home(); screen(`<h2>Press any button on the controller</h2><p class="hear">${fail ? /Mac/.test(navigator.platform) ? 'The Mac did not let the browser open it. In System Settings, Privacy and Security, Input Monitoring, turn on Google Chrome. Reopen Chrome, keep Steam closed, and try again.' : 'The browser could not open it. Quit Steam and try again.' : 'Listening'}</p>`, [['Try again', connect], ['Back', home]]); ui.heard = () => home();
  }
  function teach() {
    const heard = {}, WAIT = 6000; let at = 0;
    const next = () => { at++; if (at === 1 && !heard.lu) at = 4; if (at >= STEPS.length) finish(); else ask(); };
    function ask() {
      const [id, label, how] = STEPS[at], down = new Set(), got = []; let t0 = now(), last = 0;
      const m = screen(`<small>${at + 1} of ${STEPS.length}</small><h2 class="big">${label}</h2><p>${how || (id[0] === 'l' && id !== 'l4' && id !== 'l5' ? 'Push it all the way, then let go' : 'Press it once and let go')}</p><p class="hear" role="status">Listening</p>`, [['Nothing happens', next], ['Start again', teach], ['Stop', home]]), h = m.querySelector('.hear');
      ui.key = (k, d, r) => { if (r) return; if (d) { down.add(k); if (!got.includes(k)) got.push(k); h.textContent = 'Heard it'; } else down.delete(k); last = now(); };
      ui.timer = setInterval(() => { if (document.hidden) { t0 = now(); return; } if (got.length ? !down.size && now() - last > 350 || now() - last > 4000 : now() - t0 > WAIT) { if (got.length) heard[id] = [...got].sort((a, b) => /Control|Alt|Shift|Meta/.test(a) - /Control|Alt|Shift|Meta/.test(b)); next(); } }, 60);
    }
    function finish() {
      const p = plan(heard), text = ['STEAM CONTROLLER, STAY DOWN, WREN', navigator.userAgent, ...STEPS.map(([id, n]) => n + ': ' + (heard[id] || ['nothing']).join(' + '))].join('\n'), copy = ['Copy result', async () => { try { await navigator.clipboard.writeText(text); ui.el.querySelector('.hear').textContent = 'Copied'; } catch (_) { const t = document.createElement('textarea'); t.readOnly = true; t.value = text; ui.el.querySelector('main').append(t); t.select(); } }];
      if (!p) return screen('<h2>This controller cannot play here</h2><p class="no">It did not send enough different buttons to move and fight. Copy the result and send it to Claude.</p><p class="hear" role="status"></p>', [copy, ['Try again', teach], ['Back', close]]);
      const save = () => { map = clean(p); try { localStorage.setItem(KEY, JSON.stringify(map)); } catch (_) { } close(); };
      screen('<h2>Ready</h2>' + table(p.names) + '<p class="hear" role="status"></p>', [['Play with this', save, 'go'], copy, ['Try again', teach]]);
    }
    ask();
  }
  /* a way in, on the first screen and in the settings */
  const door = () => { const s = document.getElementById('screen'); if (!s) return; const put = () => { if (s.querySelector('.steamgo')) return; const a = s.classList.contains('begin') ? s.querySelector('.ttl') : s.classList.contains('menu') ? s.querySelector('.ctl') : null; if (!a) return; const b = document.createElement('button'); b.type = 'button'; if (s.classList.contains('begin')) { b.className = 'all steamgo'; b.textContent = 'Steam Controller'; a.append(b); } else { b.className = 'row steamgo'; b.innerHTML = '<span>Steam Controller<small>Connect it, or show the game its buttons</small></span>'; a.before(b); } b.addEventListener('click', e => { e.stopPropagation(); home(); }); }; new MutationObserver(put).observe(s, { childList: true, attributes: true, attributeFilter: ['class'] }); put(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', door); else door();
  window.SteamPad = { plan, home, get source() { return source; } };
})();
