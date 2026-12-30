/* Wicked Guide: draws data.js. Its only save is nrftwguide_v1 (ticked steps, notes, a few choices). */
(function () {
  'use strict';
  var D = window.NRFTW, KEY = 'nrftwguide_v1', $ = function (i) { return document.getElementById(i); };
  var S = load(), view = $('view'), tab = 'path', noStore = false;

  function load() {
    var s = null; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!s || typeof s !== 'object' || Array.isArray(s)) s = {};
    if (!s.done || typeof s.done !== 'object' || Array.isArray(s.done)) s.done = {};
    if (typeof s.notes !== 'string') s.notes = '';
    s.v = 1; return s;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { if (!noStore) { noStore = true; toast('This device couldn’t save your ticks.'); } } }

  /* ---- small helpers ---- */
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function md(t) { return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); }
  function by(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function list(a) { return '<ul>' + a.map(function (x) { return '<li>' + md(x) + '</li>'; }).join('') + '</ul>'; }
  function dl(rows) { return '<dl>' + rows.filter(function (r) { return r[1]; }).map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd>' + md(r[1]) + '</dd>'; }).join('') + '</dl>'; }
  function table(t) { return '<div class="tablewrap" tabindex="0" role="region" aria-label="' + esc(t.name || t.head[0]) + ' table"><table' + (t.head.length === 4 ? ' class="stk"' : '') + '><thead><tr>' + t.head.map(function (h) { return '<th scope="col">' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
    t.rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td data-l="' + esc(t.head[i]) + '"' + (/^[\d+]/.test(c) && c.length < 14 ? ' class="n"' : '') + '>' + md(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; }
  var SURE = { 3: 'Checked: several sources agree.', 2: 'Two sources agree.', 1: 'From one source only. Check it in the game.', 0: 'Not confirmed in the live game.' };
  function sure(n) { return n == null ? '' : '<p class="sure' + (n < 2 ? ' low' : '') + '">' + SURE[n] + '</p>'; }
  function fold(id, title, under, body, o) {
    o = o || {};
    return '<details id="' + id + '" class="' + (o.done ? 'done' : '') + '"' + (o.open ? ' open' : '') + '><summary>' + (o.num ? '<span class="num" aria-hidden="true">' + (o.done ? '✓' : o.num) + '</span>' : '') +
      '<span class="tx"><b>' + esc(title) + '</b><span>' + esc(under || '') + '</span></span>' + (o.count ? '<span class="ct' + (o.done ? ' ok' : '') + '">' + o.count + '</span>' : '') + '</summary><div class="body">' + body + '</div></details>';
  }
  function toast(t, undo) {
    var b = $('toast'); b.textContent = t; b.className = 'on'; clearTimeout(toast.t);
    if (undo) { var u = document.createElement('button'); u.type = 'button'; u.textContent = 'Undo'; u.onclick = function () { b.className = ''; undo(); }; b.appendChild(u); }
    toast.t = setTimeout(function () { b.className = ''; }, undo ? 12000 : 3500);
  }

  /* ---- progress ---- */
  function must(c) { return c.steps.filter(function (s) { return !s[2]; }); }
  function count(c) { var m = must(c); return [m.filter(function (s) { return S.done[s[0]]; }).length, m.length]; }
  function isDone(c) { var n = count(c); return n[1] > 0 && n[0] === n[1]; }
  function total() { var a = 0, b = 0; D.path.forEach(function (c) { var n = count(c); a += n[0]; b += n[1]; }); return [a, b]; }
  function nextStep() { for (var i = 0; i < D.path.length; i++) { var m = must(D.path[i]); for (var k = 0; k < m.length; k++) if (!S.done[m[k][0]]) return [D.path[i], m[k]]; } return null; }
  function bar() { var n = total(); $('overall').textContent = n[0] + ' of ' + n[1] + ' steps done'; }

  function chapterBody(c) {
    return (c.why ? '<p>' + md(c.why) + '</p>' : '') + (c.info ? dl(c.info) : '') +
      '<ul class="steps">' + c.steps.map(function (s) {
        return '<li><label><input type="checkbox" data-step="' + s[0] + '"' + (S.done[s[0]] ? ' checked' : '') + '><span>' + md(s[1]) + (s[2] ? ' <span class="opt">(extra)</span>' : '') + '</span></label></li>';
      }).join('') + '</ul>' + (c.warn || []).map(function (t) { return '<div class="warnbox">' + md(t) + '</div>'; }).join('') + (c.tips || []).map(function (t) { return '<div class="tip">' + md(t) + '</div>'; }).join('') +
      (c.boss ? '<p><a href="#bosses/' + c.boss + '">How to beat the boss</a></p>' : '') + sure(c.sure);
  }
  function chapter(c, i, open) { var n = count(c); return fold('c-' + c.id, c.title, c.under, chapterBody(c), { num: i, done: isDone(c), count: n[0] + '/' + n[1], open: open }); }
  function nextBox() {
    var n = nextStep();
    if (!n) return '<div class="next"><div class="lab">All done</div><p class="big">Every step is ticked. The Endgame section has what to do now.</p><a class="btn main" style="display:inline-block;text-decoration:none" href="#more/endgame">Open Endgame</a></div>';
    return '<div class="next" id="nextbox"><div class="lab">Do this next: ' + esc(n[0].title) + '</div><p class="big">' + md(n[1][1]) + '</p><div class="row"><button type="button" class="btn main" data-tick="' + n[1][0] + '">Done, show the next one</button><button type="button" class="btn" data-go="path/' + n[0].id + '">Show the whole chapter</button></div></div>';
  }

  /* ---- pages ---- */
  var ICON = { path: 'M6 20c0-5 12-4 12-9 0-4-6-3-6-7M4 20h4M10 4h4', quests: 'M6 3h9l4 4v14H6zM9 11h7M9 15h7', places: 'M12 21s7-6.5 7-11.5A7 7 0 0 0 5 9.500C5 14.500 12 21 12 21zM12 11.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', bosses: 'M5 11a7 7 0 0 1 14 0c0 3-1 4-2 5v4H7v-4c-1-1-2-2-2-5zM9 12h.01M15 12h.01M10 20v-2M14 20v-2', gear: 'M14 4h6v6L9 21l-2-2-2 2-2-2 2-2-2-2zM7 13l4 4', more: 'M5 6h14M5 12h14M5 18h14' };
  var TABS = [['path', 'Guide'], ['quests', 'Quests'], ['places', 'Places'], ['bosses', 'Bosses'], ['gear', 'Gear'], ['more', 'More']];
  var qf = 'all';
  var PAGES = {
    path: function (open) {
      return '<h1>What to do, in order</h1><p class="lead">Tick each step as you go. Your ticks stay on this device.</p>' + nextBox() +
        '<div class="list">' + D.path.map(function (c, i) { return chapter(c, i + 1, c.id === open); }).join('') + '</div><p class="sure">' + esc(D.meta.covers) + ' <a href="#more/about">What’s checked and what isn’t</a></p>';
    },
    quests: function () {
      var f = { all: 'All', main: 'Main story', side: 'Side quests', left: 'Not finished' };
      var l = D.quests.filter(function (q) { var c = by(D.path, q.ch); return qf === 'all' || (qf === 'left' ? !c || !isDone(c) : q.kind === qf); });
      return '<h1>Quests</h1><p class="lead">The game has few quests, but the main ones are long.</p><div class="chips" role="group" aria-label="Show">' + Object.keys(f).map(function (k) { return '<button type="button" data-qf="' + k + '" aria-pressed="' + (qf === k) + '">' + f[k] + '</button>'; }).join('') + '</div><div class="list">' +
        (l.map(function (q) { var c = by(D.path, q.ch), n = c && count(c);
          return fold('q-' + q.id, q.name, (q.kind === 'main' ? 'Main story' : 'Side quest') + ', ' + q.where, dl([['Starts with', q.giver], ['You need', q.needs], ['You get', q.gets], ['Boss', q.boss]]) + (q.note ? '<p>' + md(q.note) + '</p>' : '') + (c ? '<p><button type="button" class="btn" data-go="path/' + c.id + '">Open the steps</button></p>' : '') + sure(q.sure), { done: c && isDone(c), count: n ? n[0] + '/' + n[1] : '' }); }).join('') || '<p>Nothing left here.</p>') + '</div>';
    },
    places: function () {
      return '<h1>Places</h1><p class="lead">How the areas join up. This is a simple sketch, not to scale. Tap an area to read about it.</p>' + map() + '<p class="sure">Solid green is a safe town. Orange is underground. For exact chest and ore spots, use the fan-made map linked under More, then About.</p><div class="list">' +
        D.places.map(function (p) { return fold('p-' + p.id, p.name, p.under, '<p>' + md(p.what) + '</p>' + (p.whispers ? '<h3>Whispers (checkpoints)</h3>' + list(p.whispers) : '') + (p.find ? '<h3>Worth finding</h3>' + list(p.find) : '') + (p.danger ? '<div class="warnbox">' + md(p.danger) + '</div>' : '') + sure(p.sure)); }).join('') + '</div>';
    },
    bosses: function () {
      return '<h1>Bosses</h1><p class="lead">In the order you meet them.</p><div class="list">' + D.bosses.map(function (b) {
        var k = 'boss-' + b.id; return fold('b-' + b.id, b.name, b.where, dl([['When', b.when], ['Weak to', b.weak], ['Drops', b.drops]]) + '<h3>What to do</h3>' + list(b.how) + (b.moves ? table({ name: b.name + ' moves', head: ['Attack', 'Answer'], rows: b.moves }) : '') + '<label class="tick"><input type="checkbox" data-step="' + k + '"' + (S.done[k] ? ' checked' : '') + '> I beat this boss</label>' + sure(b.sure), { done: !!S.done[k], count: S.done[k] ? 'Beaten' : '' });
      }).join('') + '</div>';
    },
    gear: function () { return '<h1>Gear and builds</h1><p class="lead">' + esc(D.gear.lead) + '</p>' + sections(D.gear.parts, 'g'); },
    more: function () {
      return '<h1>More</h1><div class="list" style="margin-top:14px">' + D.more.map(function (s) { return fold('m-' + s.id, s.name, s.under, blocks(s.blocks) + sure(s.sure)); }).join('') +
        fold('m-notes', 'My notes', 'Kept on this device', '<label for="notes">Write anything you want to remember.</label><textarea id="notes">' + esc(S.notes) + '</textarea>') +
        fold('m-reset', 'Start a new run', 'Clears the ticks, keeps your notes', '<p>Use this for a new character. Every ticked step and beaten boss is cleared.</p><button type="button" class="btn warn" id="reset">Clear all ticks</button>') + '</div>';
    }
  };
  function blocks(a) { return a.map(function (b) { return b.h ? '<h3 style="margin-top:16px">' + esc(b.h) + '</h3>' : b.p ? '<p>' + md(b.p) + '</p>' : b.l ? list(b.l) : b.t ? table(b.t) : b.w ? '<div class="warnbox">' + md(b.w) + '</div>' : b.tip ? '<div class="tip">' + md(b.tip) + '</div>' : b.links ? '<ul>' + b.links.map(function (x) { return '<li><a href="' + esc(x[1]) + '" target="_blank" rel="noopener">' + esc(x[0]) + '</a>' + (x[2] ? ': ' + esc(x[2]) : '') + '</li>'; }).join('') + '</ul>' : ''; }).join(''); }
  function sections(parts, pre) { return '<div class="list">' + parts.map(function (s) { return fold(pre + '-' + s.id, s.name, s.under, blocks(s.blocks) + sure(s.sure)); }).join('') + '</div>'; }
  function map() {
    var m = D.map; return '<svg class="map" viewBox="0 0 760 560" role="group" aria-label="Sketch of how the areas join up">' + m.lines.map(function (l) { return '<path d="' + l[0] + '"' + (l[1] ? ' class="d"' : '') + '/>'; }).join('') +
      m.nodes.map(function (n) { return '<g class="n ' + (n.kind || '') + '" tabindex="0" role="button" aria-label="' + esc(n.name) + '" data-go="places/' + n.id + '"><circle cx="' + n.x + '" cy="' + n.y + '" r="17"/><rect x="' + (n.x - 90) + '" y="' + (n.y - 28) + '" width="180" height="92" fill="transparent"/><text x="' + n.x + '" y="' + (n.y + 41) + '" text-anchor="middle">' + esc(n.name) + '</text><text class="s" x="' + n.x + '" y="' + (n.y + 61) + '" text-anchor="middle">' + esc(n.sub || '') + '</text></g>'; }).join('') + '</svg>';
  }

  /* ---- search: every entry as plain text ---- */
  var idx = null;
  function strip(o) { if (o == null || typeof o === 'number') return ''; if (typeof o === 'string') return o.replace(/\*\*/g, ''); if (Array.isArray(o)) return o.map(strip).filter(Boolean).join(' · '); return Object.keys(o).filter(function (k) { return ['id', 'ch', 'kind', 'boss', 'sure'].indexOf(k) < 0 || (k === 'boss' && / /.test(o[k])); }).map(function (k) { return strip(o[k]); }).filter(Boolean).join(' · '); }
  function index() {
    if (idx) return idx; idx = [];
    D.path.forEach(function (c) { idx.push(['path/' + c.id, c.title, 'Guide', strip([c.why, c.info, c.steps.map(function (s) { return s[1]; }), c.tips, c.warn])]); });
    D.quests.forEach(function (q) { idx.push(['quests/' + q.id, q.name, 'Quest', strip([q.where, q.giver, q.needs, q.gets, q.boss, q.note])]); });
    D.places.forEach(function (p) { idx.push(['places/' + p.id, p.name, 'Place', strip([p.what, p.whispers, p.find, p.danger])]); });
    D.bosses.forEach(function (b) { idx.push(['bosses/' + b.id, b.name, 'Boss', strip([b.where, b.when, b.weak, b.drops, b.how, b.moves])]); });
    D.gear.parts.forEach(function (s) { idx.push(['gear/' + s.id, s.name, 'Gear', strip(s.blocks)]); });
    D.more.forEach(function (s) { idx.push(['more/' + s.id, s.name, 'More', strip(s.blocks)]); });
    return idx;
  }
  function results(q) {
    var w = q.toLowerCase().split(/\s+/).filter(Boolean), out = [];
    index().forEach(function (e) {
      var t = e[1].toLowerCase(), x = e[3].toLowerCase(), all = t + ' ' + x; if (!w.every(function (k) { return all.indexOf(k) >= 0; })) return;
      out.push([w.reduce(function (s, k) { return s + (t.indexOf(k) >= 0 ? 10 : 0) + 1; }, 0) + (t.indexOf(q.toLowerCase()) >= 0 ? 10 : 0), e]);
    });
    out.sort(function (a, b) { return b[0] - a[0]; });
    return '<h1>Search</h1><p class="lead" role="status">' + (out.length ? out.length + (out.length > 1 ? ' places mention ' : ' place mentions ') : 'Nothing found for ') + '“' + esc(q) + '”' + (out.length ? '' : '. Try one word, such as a boss or an area.') + '</p>' +
      out.map(function (o) { var e = o[1], at = Math.max(0, e[3].toLowerCase().indexOf(w[0])), a = Math.max(0, at - 50), bit = (a ? '…' : '') + e[3].slice(a, a + 150) + '…';
        var h = esc(bit); w.forEach(function (k) { if (k.length > 1 && !/^(amp|lt|gt|quot|mark|ma|ar|rk)$/.test(k)) h = h.replace(new RegExp('(' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![^<]*>)', 'ig'), '<mark>$1</mark>'); });
        return '<button type="button" class="hit" data-go="' + e[0] + '"><b>' + esc(e[1]) + '</b><span>' + e[2] + '</span><span>' + h + '</span></button>'; }).join('');
  }

  /* ---- moving around: the address remembers where you are, so Back works ---- */
  var PRE = { path: 'c-', quests: 'q-', places: 'p-', bosses: 'b-', gear: 'g-', more: 'm-' };
  function route() {
    var h = decodeURIComponent(location.hash.slice(1)).split('/'); tab = PAGES[h[0]] ? h[0] : 'path';
    $('q').value = ''; draw(h[1]);
    var t = h[1] && $(PRE[tab] + h[1]);
    if (t) { t.open = true; t.scrollIntoView({ block: 'start', behavior: 'auto' }); var s = t.querySelector('summary'); if (s) s.focus({ preventScroll: true }); } else window.scrollTo({ top: 0, behavior: 'auto' });
  }
  function draw(open) { view.innerHTML = PAGES[tab](open); tabs(); bar(); }
  function tabs() { $('tabs').innerHTML = TABS.map(function (t) { return '<button type="button" data-go="' + t[0] + '"' + (t[0] === tab && !$('q').value.trim() ? ' aria-current="page"' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICON[t[0]] + '"/></svg>' + t[1] + '</button>'; }).join(''); }
  function go(to) { if (location.hash === '#' + to) route(); else location.hash = to; }
  function redraw() { // keeps what is open and where the page is
    var open = [].map.call(view.querySelectorAll('details[open]'), function (d) { return d.id; }), y = window.scrollY; draw();
    open.forEach(function (i) { var d = $(i); if (d) d.open = true; }); window.scrollTo({ top: y, behavior: 'auto' });
  }
  function set(id, on) { if (on) S.done[id] = 1; else delete S.done[id]; save(); }

  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-go]'); if (g) { go(g.getAttribute('data-go')); return; }
    var k = e.target.closest('[data-tick]');
    if (k) { var id = k.getAttribute('data-tick'); set(id, true); redraw(); var b = view.querySelector('[data-tick]') || view.querySelector('.next a'); if (b) b.focus({ preventScroll: true }); toast('Ticked.', function () { set(id, false); redraw(); }); return; }
    var f = e.target.closest('[data-qf]'); if (f) { qf = f.getAttribute('data-qf'); draw(); view.querySelector('[data-qf="' + qf + '"]').focus(); return; }
    if (e.target.id === 'reset') {
      var old = S.done; if (!Object.keys(old).length) { toast('There are no ticks to clear.'); return; }
      if (!e.target.dataset.sure) { e.target.dataset.sure = '1'; e.target.textContent = 'Tap again to clear everything'; return; }
      S.done = {}; save(); redraw(); toast('Ticks cleared.', function () { S.done = old; save(); redraw(); });
    }
  });
  document.addEventListener('keydown', function (e) { var g = e.target.closest && e.target.closest('g[data-go]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); go(g.getAttribute('data-go')); } });
  document.addEventListener('change', function (e) {
    var id = e.target.getAttribute && e.target.getAttribute('data-step'); if (!id) return;
    set(id, e.target.checked); redraw(); var again = view.querySelector('[data-step="' + id + '"]'); if (again) again.focus({ preventScroll: true });
  });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'notes') { S.notes = e.target.value; save(); }
    if (e.target.id === 'q') { var q = e.target.value.trim(); if (q) { view.innerHTML = results(q); tabs(); window.scrollTo({ top: 0, behavior: 'auto' }); } else draw(); }
  });
  $('find').addEventListener('submit', function (e) { e.preventDefault(); $('q').blur(); });
  window.addEventListener('hashchange', route);
  window.addEventListener('storage', function (e) { if (e.key === KEY) { S = load(); if (!$('q').value && document.activeElement.id !== 'notes') redraw(); } }); // ticked in another tab
  route();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(function () {});

  /* ---- controller: D-pad or left stick moves the frame, A taps, B goes back, LB and RB change section ---- */
  if (navigator.getGamepads) (function () {
    var cur = null, was = 0xffff, at = 0, raf = 0;
    function all() { return [].filter.call(document.querySelectorAll('a[href]:not(.skip),button,summary,input,textarea'), function (e) { var c = e.closest('details:not([open])'); if (c && e.parentNode !== c) return false; /* a closed chapter still gives its boxes a size */ var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }); }
    function mark(e) { if (cur) cur.classList.remove('gpf'); cur = e; if (e) { e.classList.add('gpf'); e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'center', behavior: 'auto' }); } }
    function move(dx, dy) {
      if (!cur || !cur.isConnected) { mark(document.activeElement !== document.body && view.contains(document.activeElement) && document.activeElement !== view ? document.activeElement : view.querySelector('button,summary') || all()[0]); return; }
      var a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2, best = null, score = 1e9, fixed = !!cur.closest('#tabs,#top');
      all().forEach(function (e) { if (e === cur) return; var r = e.getBoundingClientRect(), x = r.left + r.width / 2 - ax, y = r.top + r.height / 2 - ay;
        if (!fixed && dy && e.closest('#tabs,#top')) return;                       /* up and down stay in the page; left and right reach the sections */
        var along = x * dx + y * dy, across = Math.abs(x * dy) + Math.abs(y * dx); if (along < 6) return; var sc = along + across * (dy ? .4 : 2.5); if (sc < score) { score = sc; best = e; } });
      if (best) mark(best); else if (dy) window.scrollBy({ top: dy * 240, behavior: 'auto' });
    }
    function tick() {
      raf = requestAnimationFrame(tick); var p = [].filter.call(navigator.getGamepads(), function (x) { return x && x.connected; })[0]; if (!p) return;
      var b = 0, ax = p.axes; [0, 1, 4, 5].forEach(function (n) { if (p.buttons[n] && p.buttons[n].pressed) b |= 1 << n; });
      [[12, 1, -1], [13, 1, 1], [14, 0, -1], [15, 0, 1]].forEach(function (d) { if ((p.buttons[d[0]] && p.buttons[d[0]].pressed) || ax[d[1]] * d[2] > .55) b |= 1 << d[0]; });
      var now = Date.now(), dirs = b & 0xf000, hit = b & ~was; if (dirs && !(hit & 0xf000) && now - at > 240) hit |= dirs; was = b; if (!hit) return; if (hit & 0xf000) at = now;
      if (hit & 1 << 12) move(0, -1); else if (hit & 1 << 13) move(0, 1); else if (hit & 1 << 14) move(-1, 0); else if (hit & 1 << 15) move(1, 0);
      if (hit & 1) { if (cur && cur.isConnected) { cur.click(); if (!cur.isConnected) { cur = null; if (document.activeElement && view.contains(document.activeElement)) mark(document.activeElement); } } else move(0, 1); }
      if (hit & 2) history.back();
      if (hit & (1 << 4 | 1 << 5)) { var i = TABS.map(function (t) { return t[0]; }).indexOf(tab) + (hit & 1 << 5 ? 1 : -1); go(TABS[(i + TABS.length) % TABS.length][0]); cur = null; }
    }
    window.addEventListener('gamepadconnected', function () { if (!raf) tick(); });
    if ([].some.call(navigator.getGamepads(), Boolean)) tick();
    window.addEventListener('pageshow', function () { was = 0xffff; });
  })();
})();
