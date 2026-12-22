/* OFFLINE COPY (tools/offline.js, added by tools/build.py): keeps the game on this device, shows whether it's
   ready to play with no internet, says when a new version arrived, and opens the offline check (link + #check,
   or the save badge on the parent screen). */
(function () {
  var PREVIEW = window.HN_TARGET === 'preview', S = window.HNLS;
  var FONT = "700 16px system-ui,-apple-system,'Segoe UI',sans-serif";
  var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ---- small spoken-aloud messages (role=status) ---- */
  var live = document.createElement('div');
  live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite');
  live.style.cssText = 'position:fixed;left:50%;top:max(12px,env(safe-area-inset-top));transform:translateX(-50%);z-index:50;pointer-events:none;max-width:calc(100vw - 32px)';
  document.body.appendChild(live);
  var toastTimer = 0;
  function toast(text, ms) {
    clearTimeout(toastTimer);
    live.innerHTML = '';
    var d = document.createElement('div'); d.textContent = text;
    d.style.cssText = 'background:#0F5132;color:#fff;font:' + FONT + ';padding:10px 18px;border-radius:22px;border:2px solid #7CF29A;box-shadow:0 4px 14px rgba(0,0,0,.35);text-align:center;line-height:1.3' +
      (reduce ? '' : ';animation:hnToastIn .25s ease-out');
    live.appendChild(d);
    toastTimer = setTimeout(function () { live.innerHTML = ''; }, ms || 6000);
    var pb = panel && panel.querySelector('[data-body]'); if (pb) pb.appendChild(el('p', 'margin:8px 0;color:#7CF29A', text));
  }
  var st = document.createElement('style');
  st.textContent = '@keyframes hnToastIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}' +
    '#hnCheck button:focus-visible{outline:3px solid #FFD23F;outline-offset:2px}';
  document.head.appendChild(st);

  /* ---- preview tag ---- */
  if (PREVIEW) {
    var tag = document.createElement('div'); tag.textContent = 'PREVIEW'; tag.setAttribute('aria-hidden', 'true');
    tag.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:max(4px,env(safe-area-inset-bottom));z-index:35;pointer-events:none;' +
      'background:#F28C28;color:#1E2A44;font:800 12px system-ui,-apple-system,sans-serif;letter-spacing:1px;padding:3px 8px;border-radius:10px;border:2px solid #1E2A44;opacity:.9';
    document.body.appendChild(tag);
  }

  /* ---- offline setup ---- */
  var reg = null, swOk = 'serviceWorker' in navigator && /^https?:$/.test(location.protocol);
  var myUrl = ''; try { myUrl = new URL(window.HN_SW || 'sw.js', location.href).href; } catch (e) {}
  var hadMine = swOk && navigator.serviceWorker.controller && navigator.serviceWorker.controller.scriptURL === myUrl;
  var lastStatus = null;
  function ask(type) { // talk to this copy's own offline helper (never another copy's)
    return new Promise(function (res) {
      var w = reg && (reg.active || reg.waiting || reg.installing);
      if (!w || typeof MessageChannel === 'undefined') return res(null);
      var ch = new MessageChannel(), done = false, tm = setTimeout(function () { if (!done) { done = true; res(null); } }, type === 'heal' ? 60000 : 5000);
      ch.port1.onmessage = function (e) { if (!done) { done = true; clearTimeout(tm); res(e.data || null); } };
      try { w.postMessage({ type: type }, [ch.port2]); } catch (e) { done = true; clearTimeout(tm); res(null); }
    });
  }
  function setStatus(s) {
    lastStatus = s;
    window.HN_OFFLINE = !s || s.error ? 'unknown' : s.have === s.total ? 'ready' : s.have ? 'partial' : 'none';
    if (panel) fillPanel();
    return s;
  }
  window.HN_offlineStatus = function () { return ask('status').then(setStatus); };
  var healP = null; // one download at a time (the automatic one and the button share it)
  window.HN_offlineHeal = function () {
    if (healP) return healP;
    healP = ask('heal').then(function (s) { return s || ask('status'); }).then(function (s) { healP = null; return setStatus(s); }); // a slow download: ask again how things stand
    if (panel) fillPanel();
    return healP;
  };
  if (swOk) {
    navigator.serviceWorker.register(window.HN_SW || 'sw.js', window.HN_SW ? { scope: window.HN_SW_SCOPE } : undefined).then(function (r) {
      reg = r;
      try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
      return navigator.serviceWorker.ready;
    }).then(function () { return window.HN_offlineStatus(); }).then(function (s) {
      if (s && s.have < s.total && reg && (reg.installing || reg.waiting)) return new Promise(function (r) { setTimeout(r, 1500); }).then(window.HN_offlineStatus);
      return s;
    }).then(function (s) {
      if (!s) return;
      if (window.HN_OFFLINE === 'ready') { if (!hadMine) toast('\u2713 ' + (PREVIEW ? 'Hoop Ninja Preview' : 'Hoop Ninja') + ' is saved for offline play'); }
      else if (navigator.onLine !== false) window.HN_offlineHeal(); // a file went missing: fetch it again while there's internet
      if (window.HN_OFFLINE === 'ready' && s.extrasMissing && s.extrasMissing.length && navigator.onLine !== false) window.HN_offlineHeal(); // the intro movie didn't download yet
    }).catch(function () {});
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      var c = navigator.serviceWorker.controller;
      if (hadMine && c && c.scriptURL === myUrl) toast((window.HN_SW ? 'Heat Games' : 'Hoop Ninja') + ' updated \u2713 Reopen it to play the new version.', 10000);
      hadMine = !!(c && c.scriptURL === myUrl);
    });
  } else window.HN_OFFLINE = 'none';

  /* ---- offline check panel ---- */
  var panel = null, lastFocus = null, armed = false, armTimer = 0, healFailed = false, busy = false, restored = false, msgs = null;
  var keyTrap = null, keyStop = function (e) { if (panel) e.stopImmediatePropagation(); };
  function el(tag, css, text) { var d = document.createElement(tag); if (css) d.style.cssText = css; if (text != null) d.textContent = text; return d; }
  function btn(text, bg, fn, edge) {
    var b = el('button', 'display:block;width:100%;min-height:48px;margin:10px 0 0;border:3px solid ' + (edge || '#1B1B2F') + ';border-radius:16px;background:' + bg +
      ';color:#fff;font:' + FONT + ';font-size:18px;cursor:pointer;touch-action:manipulation', text);
    b.type = 'button'; b.addEventListener('click', fn); return b;
  }
  function ninjas() {
    var out = [];
    try {
      var h = JSON.parse(S.getItem('hoopninja-household') || 'null');
      if (h && h.profiles) (h.order || Object.keys(h.profiles)).forEach(function (id) {
        var p = h.profiles[id]; if (!p || p.deleted || (p.blank && !p.t)) return;
        var d = p.dojo || {};
        out.push((p.name || 'Ninja') + ': ' + (d.coins | 0).toLocaleString() + ' basketballs, chapter ' + Math.max(1, d.chapter | 0));
      });
    } catch (e) {}
    return out;
  }
  function fillPanel() {
    var box = panel && panel.querySelector('[data-body]'); if (!box) return;
    box.innerHTML = '';
    var s = lastStatus, line = function (t, c) { box.appendChild(el('p', 'margin:8px 0;line-height:1.4' + (c ? ';color:' + c : ''), t)); };
    if (!swOk) line('This browser can\u2019t save Hoop Ninja for offline play.', '#FFB36B');
    else if (!s) line(healFailed ? 'The download didn\u2019t finish. Try again on Wi-Fi.' : 'Checking the offline copy\u2026', healFailed ? '#FFB36B' : '#CFE3FF');
    else if (s.error || !(s.total > 0)) line('Couldn\u2019t check the offline copy on this device. Try closing the game and opening it again.', '#FFB36B');
    else if (s.have < s.total && reg && (reg.installing || reg.waiting)) line('Saving Hoop Ninja on this device for offline play\u2026', '#CFE3FF');
    else if (s.have === s.total) line('\u2713 Ready to play with no internet (' + s.have + ' of ' + s.total + ' files saved on this device).', '#7CF29A');
    else line('Not ready for offline yet: ' + s.have + ' of ' + s.total + ' files saved. Connect to Wi-Fi and tap \u201cDownload again\u201d.', '#FFB36B');
    if (s && !s.error && s.have === s.total && s.extrasMissing) line(!s.extrasMissing.length ? '\u2713 The intro movie is saved too.' : healP ? 'Saving the intro movie\u2026 The game plays fine without it.' : 'The intro movie isn\u2019t saved yet. The game plays fine without it. On Wi-Fi, tap \u201cDownload again\u201d to save it.', s.extrasMissing.length ? '#CFE3FF' : '#7CF29A');
    var list = ninjas();
    line(list.length ? 'Ninjas saved on this device:' : 'No ninjas saved on this device yet.');
    if (list.length) { var ul = el('ul', 'margin:0 0 8px;padding-left:22px;line-height:1.5'); list.forEach(function (t) { ul.appendChild(el('li', '', t)); }); box.appendChild(ul); }
    if (PREVIEW) line('This is the PREVIEW copy. It keeps its own saves and never changes the real game\u2019s saves. A Home Screen app has its own saves too, separate from Safari.', '#CFE3FF');
    line('Version ' + (window.HN_VERSION || '?') + ' \u00B7 ' + (navigator.onLine === false ? 'no internet right now' : 'internet on'), '#9AA4B8');
  }
  function closePanel() {
    if (!panel) return; panel.remove(); panel = null; msgs = null; armed = false; clearTimeout(armTimer); healFailed = false;
    window.removeEventListener('keydown', keyTrap, true); window.removeEventListener('keyup', keyStop, true);
    if (location.hash === '#check') try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    if (restored) { restored = false; location.reload(); return; } // start fresh with the loaded ninjas
    try { (lastFocus && lastFocus !== document.body && document.contains(lastFocus) ? lastFocus : document.getElementById('game')).focus(); } catch (e) {}
  }
  function openPanel() {
    if (panel) return;
    lastFocus = document.activeElement;
    panel = el('div', 'position:fixed;inset:0;z-index:45;display:flex;align-items:center;justify-content:center;background:rgba(10,16,30,.86);padding:16px;box-sizing:border-box;' +
      'font:' + FONT + ';font-weight:500;color:#fff;-webkit-user-select:text;user-select:text;touch-action:pan-y');
    panel.id = 'hnCheck';
    var card = el('div', 'background:#1E2A44;border:3px solid #8FD3FF;border-radius:20px;padding:20px 22px;width:min(520px,100%);max-height:100%;overflow:auto;-webkit-overflow-scrolling:touch;box-sizing:border-box');
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-labelledby', 'hnCheckTitle');
    var h = el('h2', "margin:0 0 6px;font:24px 'Lilita One',system-ui,sans-serif;color:#FFD23F", 'Offline check & backups'); h.id = 'hnCheckTitle';
    card.appendChild(h);
    var body = el('div'); body.setAttribute('data-body', ''); body.setAttribute('aria-live', 'polite'); card.appendChild(body);
    if (swOk) card.appendChild(btn('Download again for offline', '#3B5BA5', function () {
      var b = this; if (busy) return; busy = true; healFailed = false;
      b.setAttribute('aria-disabled', 'true'); b.textContent = 'Downloading\u2026'; b.style.opacity = '.7';
      window.HN_offlineHeal().then(function (s) {
        busy = false; b.removeAttribute('aria-disabled'); b.textContent = 'Download again for offline'; b.style.opacity = '';
        if (!s || s.error) { healFailed = true; lastStatus = null; fillPanel(); }
      });
    }));
    if (window.HN_backupHousehold && window.HN_parseBackup) { // backup file of every ninja
      card.appendChild(el('h3', "margin:18px 0 2px;font:20px 'Lilita One',system-ui,sans-serif;color:#FFD23F", 'Backup of all ninjas'));
      card.appendChild(el('p', 'margin:4px 0;line-height:1.4;color:#CFE3FF', 'Save a file to keep the ninjas safe or move them to another device. Loading a file adds its ninjas here. A ninja on both keeps the newer copy, and nothing is deleted.'));
      card.appendChild(btn('Save a backup file', '#187A4F', saveBackup));
      var pick = el('input', 'display:none'); pick.type = 'file'; pick.accept = 'application/json,.json';
      pick.addEventListener('change', function () { loadBackup(pick); });
      card.appendChild(pick);
      card.appendChild(btn('Load a backup file', '#3A4560', function () { pick.value = ''; pick.click(); }, '#9AA4B8'));
    }
    msgs = el('div', 'margin-top:6px'); msgs.setAttribute('aria-live', 'polite'); card.appendChild(msgs);
    if (PREVIEW) card.appendChild(btn('Copy progress from the main game', '#8E5BD9', function () {
      var b = this, disarm = function () { armed = false; clearTimeout(armTimer); b.textContent = 'Copy progress from the main game'; b.style.background = '#8E5BD9'; };
      if (!armed) { armed = true; b.textContent = 'Press again to replace the preview\u2019s saves'; b.style.background = '#C0392B'; armTimer = setTimeout(disarm, 5000); b.onblur = disarm; return; }
      var n = 0; try { n = window.HN_importFromLive(true); } catch (e) {}
      if (n) { location.reload(); return; }
      disarm();
      toast('No main-game saves in this browser to copy.');
    }));
    card.appendChild(btn('Close', '#5B6477', closePanel, '#9AA4B8'));
    panel.appendChild(card);
    card.tabIndex = -1; card.style.outline = 'none';
    panel.addEventListener('pointerdown', function (e) {
      e.stopPropagation();
      if (e.target === panel) { closePanel(); return; }
      if (!(e.target.closest && e.target.closest('button'))) setTimeout(function () { try { card.focus({ preventScroll: true }); } catch (err) {} }, 0);
    });
    keyTrap = function (e) { // while the panel is open, no key reaches the game, wherever focus is
      if (!panel) return;
      e.stopImmediatePropagation();
      if (e.key === 'Escape') { e.preventDefault(); closePanel(); return; }
      if (!panel.contains(document.activeElement)) { try { card.focus({ preventScroll: true }); } catch (err) {} }
      if (e.key === 'Tab') { // keep focus inside the panel
        var bs = card.querySelectorAll('button'), first = bs[0], last = bs[bs.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === card)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      } else if (e.key === ' ' || e.key === 'Enter') { if (!(document.activeElement && document.activeElement.tagName === 'BUTTON')) e.preventDefault(); }
    };
    window.addEventListener('keydown', keyTrap, true); window.addEventListener('keyup', keyStop, true);
    document.body.appendChild(panel);
    try { window.HN_pause && window.HN_pause(); } catch (e) {}
    fillPanel(); window.HN_offlineStatus();
    try { card.querySelector('button').focus(); } catch (e) {}
  }
  function note(t, c) { if (msgs) msgs.appendChild(el('p', 'margin:6px 0;line-height:1.4;color:' + (c || '#fff'), t)); }
  function saveBackup() {
    if (msgs) msgs.innerHTML = '';
    var text, name = window.HN_backupName();
    try { text = window.HN_makeBackup(window.HN_backupHousehold(), window.HN_TARGET); } catch (e) { note('Couldn\u2019t make the backup on this device.', '#FFB36B'); return; }
    var download = function () {
      try {
        var url = URL.createObjectURL(new Blob([text], { type: 'application/json' })), a = el('a');
        a.href = url; a.download = name; a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
        note('\u2713 Backup saved as \u201c' + name + '\u201d (look in Downloads or the Files app).', '#7CF29A');
      } catch (e) { note('This browser couldn\u2019t save the file.', '#FFB36B'); }
    };
    var file = null; try { file = new File([text], name, { type: 'application/json' }); } catch (e) {}
    if (file && navigator.maxTouchPoints > 0 && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) { // iPad / iPhone: Save to Files, AirDrop, Messages
      navigator.share({ files: [file], title: 'Hoop Ninja backup' }).then(function () { note('\u2713 Backup shared as \u201c' + name + '\u201d.', '#7CF29A'); },
        function (err) { if (err && err.name === 'AbortError') note('No backup saved.', '#CFE3FF'); else download(); });
    } else download();
  }
  function loadBackup(pick) {
    if (msgs) msgs.innerHTML = '';
    var f = pick.files && pick.files[0]; if (!f) return;
    if (window.HN_inTestLab && window.HN_inTestLab()) { note('Leave the Test Lab first, then load the backup.', '#FFB36B'); return; }
    if (f.size > 2000000) { note('That file is too big to be a Hoop Ninja backup.', '#FFB36B'); return; }
    var read = f.text ? f.text() : new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result)); }; r.onerror = rej; r.readAsText(f); });
    read.then(function (text) {
      var r = window.HN_parseBackup(text);
      if (r.error) { note(r.error, '#FFB36B'); return; }
      var plan = window.HN_planRestore(window.HN_backupHousehold(), r.household, window.HN_mergeHouseholds);
      if (plan.tooMany) { note('That backup would make ' + plan.count + ' ninjas on this device, and the most is 6. Nothing was changed. Load it on a device or a Home Screen icon with fewer ninjas.', '#FFB36B'); return; }
      window.HN_adoptHousehold(plan.merged);
      restored = true;
      note('\u2713 Loaded the backup' + (r.made ? ' from ' + new Date(r.made).toLocaleDateString() : '') + ':', '#7CF29A');
      plan.lines.forEach(function (t) { note('\u2022 ' + t); });
      note('Close this panel to play with them. A run that was going starts over.', '#CFE3FF');
      fillPanel();
      try { msgs.scrollIntoView({ block: 'nearest' }); } catch (e) {}
    }, function () { note('Couldn\u2019t read that file.', '#FFB36B'); });
  }
  window.HN_openCheck = openPanel;
  function fromHash() { if (location.hash === '#check') openPanel(); }
  window.addEventListener('hashchange', fromHash);
  if (location.hash === '#check') setTimeout(fromHash, 300);
})();
