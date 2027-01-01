/* Wicked Guide, the core: saving, moving between pages, chapters, places, quests, search. Its only save is nrftwguide_v1.
   data.js words, routes.js directions, atlas.js positions, builds.js gear. map.js, gear.js and play.js add their pages to WG. */
(function () {
  'use strict';
  var D = window.NRFTW, KEY = 'nrftwguide_v1', broke = 0, $ = function (i) { return document.getElementById(i); };
  var S = load(), view = $('view'), tab = 'path', sub = '', noStore = false;

  function load() { var s = null; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* a save that can’t be read is put aside, never written over */ try { localStorage.setItem(KEY + '_broken', localStorage.getItem(KEY)); broke = 1; } catch (x) {} } return fix(s); }
  function fix(s) {
    if (!s || typeof s !== 'object' || Array.isArray(s)) s = {};
    ['done', 'stats', 'extra', 'drill', 'found', 'flags'].forEach(function (k) { if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = {}; });
    ['traits', 'heroes', 'run'].forEach(function (k) { if (!Array.isArray(s[k])) s[k] = []; }); if (typeof s.hero !== 'string') s.hero = '';
    if (typeof s.notes !== 'string') s.notes = ''; if (typeof s.build !== 'string') s.build = '';
    s.v = 1; return s;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); noStore = false; } catch (e) { noStore = true; toast('Not saved.'); } }

  /* ---- small helpers ---- */
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function md(t) { return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); }
  function by(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function list(a, c) { return '<ul' + (c ? ' class="' + c + '"' : '') + '>' + a.map(function (x) { return '<li>' + md(x) + '</li>'; }).join('') + '</ul>'; }
  function dl(rows) { return '<dl>' + rows.filter(function (r) { return r[1]; }).map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd>' + md(r[1]) + '</dd>'; }).join('') + '</dl>'; }
  function table(t) { return '<div class="tablewrap" tabindex="0" role="region" aria-label="' + esc(t.name || t.head[0]) + ' table"><table' + (t.head.length === 4 ? ' class="stk"' : '') + '><thead><tr>' + t.head.map(function (h) { return '<th scope="col">' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
    t.rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td data-l="' + esc(t.head[i]) + '"' + (/^[\d+]/.test(c) && c.length < 14 ? ' class="n"' : '') + '>' + md(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; }
  var SURE = { 3: 'Several sources agree', 2: 'Two sources agree', 1: 'One source only. Check it in the game.', 0: 'Not confirmed in the live game' };
  function sure(n) { return n == null ? '' : '<p class="sure s' + n + '"><i aria-hidden="true"><b></b><b></b><b></b></i>' + SURE[n] + '</p>'; }
  function fold(id, title, under, body, o) {
    o = o || {};
    return '<details id="' + id + '" class="' + (o.done ? 'done' : '') + '"' + (o.open ? ' open' : '') + '><summary>' + '<span class="tx"><b>' + esc(title) + '</b><span>' + esc(under || '') + '</span></span>' + (o.count ? '<span class="ct' + (o.done ? ' ok' : '') + '">' + o.count + '</span>' : '') + '</summary><div class="body">' + body + '</div></details>';
  }
  var keys = 0; document.addEventListener('keydown', function () { keys = 1; }, true); document.addEventListener('pointerdown', function () { keys = 0; }, true);
  var tapped = ''; document.addEventListener('click', function (e) { var b = view.contains(e.target) && e.target.closest('button,a'); tapped = b ? ['data-l', 'data-b', 'href'].map(function (n) { var v = b.getAttribute(n); return v ? '[' + n + '="' + v.replace(/(["\\])/g, '\\$1') + '"]' : ''; }).filter(Boolean)[0] || '' : tapped; }, true);   /* Undo gives the keyboard back to the button you used */
  function clear() { /* the message never hides the thing the keyboard is on */ var b = $('toast'), a = document.activeElement; if (!keys || b.className !== 'on' || !a || !view.contains(a) || a === view) return; var r = a.getBoundingClientRect(), t = b.getBoundingClientRect(); if (r.height < 200 && r.bottom > t.top && r.top < t.bottom && r.right > t.left && r.left < t.right) window.scrollBy({ top: r.bottom - t.top + 12, behavior: 'instant' }); }
  document.addEventListener('focusin', function () { requestAnimationFrame(clear); });
  function toast(t, undo, jump) { /* jump: move the keyboard to Undo, for the big ones */
    var b = $('toast'); (document.querySelector('dialog[open]') || document.body).appendChild(b); b.textContent = t + (noStore ? ' This device is blocking or out of storage, so it will be forgotten when you close the guide.' : ''); b.className = 'on'; clearTimeout(toast.t);
    if (undo) { var u = document.createElement('button'); u.type = 'button'; u.textContent = 'Undo'; u.onclick = function () { b.className = ''; undo(); var a = document.activeElement; if (!a || a === document.body || b.contains(a)) (document.querySelector('dialog[open] button') || tapped && view.querySelector(tapped) || view).focus({ preventScroll: !keys }); }; b.appendChild(u); if (jump && keys) u.focus({ preventScroll: true }); }
    var hide = function () { if (b.contains(document.activeElement)) { toast.t = setTimeout(hide, 3000); return; } b.className = ''; }; toast.t = setTimeout(hide, undo ? 9000 : 3500); requestAnimationFrame(clear);
  }
  function say(t) { var b = $('said'); (document.querySelector('dialog[open]') || document.body).appendChild(b); b.textContent = ''; clearTimeout(say.t); say.t = setTimeout(function () { b.textContent = t; }, 120); }   /* for screen readers */
  function box(kind, title, body) { return '<div class="note ' + kind + '"><b class="nt">' + title + '</b>' + body + '</div>'; }
  function hero(img, title, under, o) {
    o = o || {}; return '<header class="hero' + (o.tall ? ' tall' : '') + '"><img src="art/' + img + '.jpg" alt="" ' + (o.w || 'width="1280" height="640"') + ' fetchpriority="high"><div class="in">' + (o.up ? '<a class="up" href="#' + o.up[0] + '">' + esc(o.up[1]) + '</a>' : '') + '<h1>' + esc(title) + '</h1>' + (under ? '<p>' + esc(under) + '</p>' : '') + (o.more || '') + '</div></header>';
  }
  function meter(a, b, label) { return '<div class="meter" role="img" aria-label="' + esc(label || (a + ' of ' + b + ' done')) + '"><i style="width:' + (b ? a / b * 100 : 0) + '%"></i></div>'; }

  /* ---- progress ---- */
  function must(c) { return c.steps.filter(function (s) { return !s[2]; }); }
  function count(c) { var m = must(c); return [m.filter(function (s) { return S.done[s[0]]; }).length, m.length]; }
  function isDone(c) { var n = count(c); return n[1] > 0 && n[0] === n[1]; }
  function total() { var a = 0, b = 0; D.path.forEach(function (c) { var n = count(c); a += n[0]; b += n[1]; }); return [a, b]; }
  function nextStep() { for (var i = 0; i < D.path.length; i++) { var m = must(D.path[i]); for (var k = 0; k < m.length; k++) if (!S.done[m[k][0]]) return [D.path[i], m[k]]; } return null; }
  function last() { /* the last ticked step before the one that is up now */ var n = nextStep(), a = '', on = 1; D.path.forEach(function (c) { must(c).forEach(function (s) { if (n && s === n[1]) on = 0; if (on) a = s[0]; }); }); return a; }
  function bar() { var n = total(); $('overall').textContent = n[0] + ' of ' + n[1] + ' steps done'; document.documentElement.style.setProperty('--all', n[1] ? n[0] / n[1] : 0); }
  var PLACE = { sac1: 'shallows', town: 'sacrament', cruc: 'crucible', servant: 'pass', rats: 'trench', sisters: 'meadows', roots: 'marin', faith: 'pass', end: 'glades' };
  function stop(id) { var R = window.NRFTW_ROUTES; for (var c in R) for (var i = 0; i < R[c].legs.length; i++) { var l = R[c].legs[i]; for (var k = 0; k < l.stops.length; k++) if (l.stops[k].id === id) return { leg: l, stop: l.stops[k], n: k + 1, i: i, ch: c }; } return null; }
  var VIEW = [[/quarry|crane|finley|cage key/i, 'quarry'], [/windmill/i, 'windmill'], [/altar stone|temple/i, 'temple'], [/rookery|watcher|roan/i, 'rookery'], [/sewer mouth|water|reservoir|flooded/i, 'deep'], [/fire pit/i, 'camp'], [/checkpoint|saltborn|ramparts|gate$|road$/i, 'whisper']];
  function artOf(id, c) { var o = WG.weave.get(id); if (o) return 'place-' + o.a; var s = stop(id), v = s && VIEW.filter(function (x) { return x[0].test(s.stop.label) && !(x[1] === 'whisper' && s.stop.icon !== 'whisper') && !(x[1] === 'deep' && s.leg.place !== 'trench'); })[0]; return v ? 'view-' + v[1] : 'place-' + (s ? s.leg.place : PLACE[c.id]); }
  /* the area a step happens in, so one step on its own still says where you are */
  var AREA = { shallows: 'in the Shallows', keep: 'in Mariner’s Keep', glades: 'in Orban Glades', sacrament: 'in Sacrament', iona: 'in Iona’s Cavern', crucible: 'in the Crucible', pass: 'in Nameless Pass', trench: 'in the Black Trench', meadows: 'in the Lowland Meadows', marin: 'in Marin Woods', village: 'in Marin Village', temple: 'at the Temple', quarry: 'in the Quarry', dungeon: 'in the Quarry Dungeon' };
  var AT = { 'sac1-lift': 'keep', 'cruc-first': 'crucible', 'cruc-roan': 'sacrament', 'cruc-tome': 'sacrament', 'serv-quarry': 'quarry', 'serv-crane': 'quarry', 'serv-dungeon': 'dungeon', 'serv-finley': 'dungeon', 'serv-home': 'sacrament', 'rats-winnick': 'sacrament', 'rats-report': 'sacrament', 'town-caro': 'sacrament', 'town-gordon2': 'keep', 'town-gordon3': 'keep', 'rats-drain': 'shallows', 'roots-will': 'sacrament', 'roots-beak': 'marin', 'roots-end': 'village', 'faith-rook': 'sacrament', 'faith-home': 'sacrament' };
  function where(id) { var o = WG.weave.get(id); if (o) return AREA[o.a]; var t = stop(id); if (!t || !id.indexOf('end-')) return ''; return AREA[AT[id] || (t.leg.name === 'Marin Village' ? 'village' : /^Temple/.test(t.leg.name) ? 'temple' : t.leg.place)] || ''; }
  function rest(c, id) { // how many steps until the next Whisper, a safe place to stop playing
    var on = false, n = 0; for (var i = 0; i < c.steps.length; i++) { var s = c.steps[i]; if (s[0] === id) on = true; if (!on || S.done[s[0]]) continue; if (!s[2]) n++; var t = stop(s[0]); if (t && t.stop.icon === 'whisper') return [n, t.stop.label]; } return null;
  }

  /* ---- the front page ---- */
  function nextBox(all) {
    var F = WG.weave, n = F.next(), lb = F.left().length; if (!n) return hero('place-pass', 'The road is walked', lb ? 'The story is done. ' + lb + (lb > 1 ? ' finds are' : ' find is') + ' still out there.' : 'Every step is ticked.', { tall: 0, more: '<div class="row">' + (lb ? '<a class="btn main" href="#full/left">Show what I left behind</a>' : '') + '<a class="btn' + (lb ? '' : ' main') + '" href="#more/endgame">What to do now</a><a class="btn" href="#more/journal">Open your journal</a></div>' });
    var c = n[0], id = n[1][0], s = stop(id), r = rest(c, id), k = count(c), tg = F.tag(id), dr = F.dir(id), ls = F.last();
    return '<section class="hero now first" id="nextbox" aria-label="Do this next"><img src="art/' + artOf(id, c) + '.jpg" alt="" width="1280" height="640" fetchpriority="high"><div class="embers" aria-hidden="true">' + new Array(13).join('<i></i>') + '</div><div class="in"><p class="lab">' + (tg ? 'On your way: ' + tg.toLowerCase() : all ? 'Next in the story' : 'Your next step') + (where(id) ? ', ' + where(id) : '') + '</p><h1>' + esc(c.title) + '</h1>' +
      '<div class="todo">' + (s ? WG.arrow(s.stop, 1) : dr ? WG.arrow(dr, 1) : '') + '<p class="big">' + WG.words(md(n[1][1])) + '</p></div><div class="row"><button type="button" class="btn main" data-tick="' + id + '">Done, show the next one</button>' + (n[1][2] ? '<button type="button" class="btn" data-pass="' + id + '">Skip it</button>' : '') + '<a class="btn" href="#path/' + c.id + '/' + id + '">See the route</a>' + (all ? '<button type="button" class="btn" data-play>Play mode</button>' : '') + WG.miss(id, 1) + '</div>' + WG.ready(id) + (ls ? '<p class="bk"><button type="button" data-untick="' + ls + '">Go back one step</button></p>' : '') +
      (all ? '<p class="stop">' + (r ? (r[0] === 1 ? 'This step ends at a safe place to stop.' : r[0] + ' steps to the next safe place to stop: ' + esc(r[1]) + '.') : k[1] - k[0] + ' steps left in this chapter.') + '</p>' : '') + '</div></section>';
  }
  function card(c, i) {
    var n = count(c), d = isDone(c), w = WG.weave.full() ? WG.weave.sum(c) : [0, 0]; return '<a class="chap' + (d ? ' done' : '') + '" href="#path/' + c.id + '" id="c-' + c.id + '"><img src="art/place-' + PLACE[c.id] + '.jpg" alt="" loading="lazy" width="1280" height="640"><span class="tx"><b>' + (i + 1) + '. ' + esc(c.title) + '</b><span>' + esc(c.under) + '</span>' + (w[1] ? '<span class="fd">' + w[0] + ' of ' + w[1] + ' finds</span>' : '') + meter(n[0], n[1]) + '</span><span class="ct">' + (d ? 'Done' : n[0] + '/' + n[1]) + '</span></a>';
  }

  /* ---- a chapter: a route map for each walk, and its steps beside it ---- */
  function step(s, st, n) {
    var F = WG.weave, nx = F.next(), on = nx && nx[1][0] === s[0], tg = F.tag(s[0]), dr = F.dir(s[0]), cl = (on ? 'on' : '') + (tg ? ' fnd' : ''); return '<li id="s-' + s[0] + '"' + (cl ? ' class="' + cl.trim() + '"' : '') + (on ? ' aria-current="step"' : '') + '><label><input type="checkbox" data-step="' + s[0] + '"' + (S.done[s[0]] ? ' checked' : '') + '><span class="t">' + (n ? '<b class="k">' + n + '</b>' : '') + (on ? '<span class="opt nxt">Next</span> ' : '') + (tg ? '<b class="tagk">' + tg + '</b> ' : '') + WG.words(md(s[1])) + (tg ? F.skip()[s[0]] && !S.done[s[0]] ? ' <span class="opt">Skipped</span>' : '' : s[2] ? ' <span class="opt">Extra</span>' : '') + '</span></label>' + (st ? WG.arrow(st) : dr ? WG.arrow(dr) : '') + (st || tg ? WG.pinLink(s[0]) : '') + (on ? WG.ready(s[0]) : WG.wait(s[0])) + WG.miss(s[0]) + '</li>' + (F.full() && !tg ? F.finds(s[0]).map(function (x) { return step(x); }).join('') : '');
  }
  function chapter(c) {
    var i = D.path.indexOf(c), n = count(c), R = window.NRFTW_ROUTES[c.id], P = D.path[i - 1], N = D.path[i + 1], b = c.boss && by(D.bosses, c.boss), seen = {}, fd = WG.weave.full() ? WG.weave.sum(c) : [0, 0];
    var legs = R.legs.map(function (l, k) {
      l.stops.forEach(function (x) { seen[x.id] = 1; });
      var sk = '<div class="route" data-route="' + c.id + '/' + k + '" style="--art:url(art/place-' + l.place + '.jpg)"></div>'; return '<section class="leg"><h2>' + esc(l.name) + '</h2><div class="cols">' + (WG.placed(l) ? '<div class="lm"><div class="lmap" data-lmap="' + c.id + '/' + k + '"></div><details class="lsk"><summary>Show the order as a sketch</summary>' + sk + '</details></div>' : sk) + '<ol class="steps">' + l.stops.map(function (x, m) { return step(c.steps.filter(function (s) { return s[0] === x.id; })[0], x, m + 1); }).join('') + '</ol></div></section>';
    }).join(''), other = c.steps.filter(function (s) { return !seen[s[0]]; });
    return hero('place-' + PLACE[c.id], c.title, c.under, { up: ['road', 'Chapter ' + (i + 1) + ' of ' + D.path.length], more: meter(n[0], n[1]) + '<p class="stop">' + n[0] + ' of ' + n[1] + ' steps done' + (fd[1] ? ', ' + fd[0] + ' of ' + fd[1] + ' finds' : '') + '</p>' }) +
      '<div class="page">' + WG.weaveSwitch(1) + '<p class="lead">' + md(c.why || '') + '</p>' + (c.info ? dl(c.info) : '') + (c.warn || []).map(function (t) { return box('warnbox', 'Before you start', '<p>' + md(t) + '</p>'); }).join('') + legs +
      (other.length ? '<ol class="steps">' + other.map(function (s) { return step(s); }).join('') + '</ol>' : '') +
      (function (nx) { return isDone(c) && nx && nx[0] !== c ? box('tip', 'This chapter is done', '<p>' + (c.steps.some(function (s) { return s[2] && !S.done[s[0]]; }) ? 'What is left here is extra. ' : '') + 'Next is <b>' + esc(nx[0].title) + '</b>.</p><a class="btn main" href="#path">Show my next step</a>') : ''; })(WG.weave.next()) + WG.weaveLeft() + WG.whenRow(c.id) +
      '<div class="pair">' + (R.lost && R.lost.length ? box('lost', 'Where people get stuck', list(R.lost)) : '') + (c.tips ? box('tip', 'Tips', list(c.tips)) : '') + '</div>' +
      (b ? '<a class="banner" href="#bosses/' + b.id + '"><img src="art/boss-' + b.id + '.jpg" alt="" loading="lazy" width="1200" height="675"><span class="tx"><span>Boss in this chapter</span><b>' + esc(b.name) + '</b><span>See the fight plan</span></span></a>' : '') + sure(c.sure) +
      '<nav class="pn" aria-label="Chapters">' + (P ? '<a href="#path/' + P.id + '"><span>Before</span>' + esc(P.title) + '</a>' : '<span></span>') + (N ? '<a href="#path/' + N.id + '"><span>Next</span>' + esc(N.title) + '</a>' : '') + '</nav></div>';
  }

  /* ---- pages ---- */
  var ICON = { path: 'M3 11.5L12 4l9 7.5M6 10v10h12V10', road: 'M6 20c0-5 12-4 12-9 0-4-6-3-6-7M4 20h4M10 4h4', places: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14', bosses: 'M5 11a7 7 0 0 1 14 0c0 3-1 4-2 5v4H7v-4c-1-1-2-2-2-5zM9 12h.01M15 12h.01M10 20v-2M14 20v-2', gear: 'M14 4h6v6L9 21l-2-2-2 2-2-2 2-2-2-2zM7 13l4 4', quests: 'M6 3h9l4 4v14H6zM9 11h7M9 15h7', more: 'M5 6h14M5 12h14M5 18h14' };
  var TABS = [['path', 'Home'], ['road', 'Story'], ['places', 'Map'], ['gear', 'Gear'], ['more', 'More']];
  var qf = 'all';
  function sub3(on) { return '<nav class="sub3" aria-label="Story">' + [['road', 'Chapters'], ['quests', 'Quests'], ['bosses', 'Bosses']].map(function (x) { return '<a href="#' + x[0] + '"' + (x[0] === on ? ' aria-current="page"' : '') + '>' + x[1] + '</a>'; }).join('') + '</nav>'; }
  var PAGES = {
    path: function (id) {
      var c = id && by(D.path, id); if (c) return chapter(c);
      return !WG.ME.me() && !begun && !Object.keys(S.done).length ? WG.welcome() : nextBox() + '<div class="page">' + WG.peek() + '<div class="small2 help2">' + WG.go2('tonight', 'Effects', 'Tonight', 'Three things to do') + WG.go2('stuck', 'Health', 'I’m stuck', 'Get one fix') + '</div></div>';
    },
    road: function () {
      return '<div class="page subt">' + sub3('road') + WG.weaveSwitch() + '</div>' + nextBox(1) + '<div class="page"><h2>The whole road</h2><p class="lead">Nine chapters, in the order that works best.</p><div class="chaps">' + D.path.map(card).join('') + '</div>' + WG.weaveLeft() + '<a class="banner" href="#full"><img src="art/view-rookery.jpg" alt="" loading="lazy" width="1280" height="640"><span class="tx"><b>How far to 100%</b><span>Counts, lists and what is left</span></span></a><p class="covers">' + esc(D.meta.covers) + ' <a href="#more/about">What’s checked and what isn’t</a></p></div>';
    },
    quests: function () {
      var f = { all: 'All', main: 'Main story', side: 'Side quests', left: 'Not finished' };
      var l = D.quests.filter(function (q) { var c = by(D.path, q.ch), sd = WG.sideSteps(q); if (sd && qf === 'left') return sd[0][0] < sd[0][1]; return qf === 'all' || (qf === 'left' ? !c || !isDone(c) : q.kind === qf); });
      return '<div class="page">' + sub3('quests') + '<h1>Quests</h1><p class="lead">The game has few quests, but the main ones are long.</p><div class="chips" role="group" aria-label="Show">' + Object.keys(f).map(function (k) { return '<button type="button" data-qf="' + k + '" aria-pressed="' + (qf === k) + '">' + f[k] + '</button>'; }).join('') + '</div><div class="list">' +
        (l.map(function (q) { var c = by(D.path, q.ch), n = c && count(c), sd = WG.sideSteps(q), ok = sd ? sd[0][0] === sd[0][1] : c && isDone(c);
          return fold('q-' + q.id, q.name, (q.kind === 'main' ? 'Main story' : 'Side quest') + ', ' + q.where, dl([['Starts with', q.giver], ['You need', q.needs], ['You get', q.gets], ['Boss', q.boss]]) + (q.note ? '<p>' + md(q.note) + '</p>' : '') + (sd ? sd[1] : '') + (c ? '<p><a class="btn" href="#path/' + c.id + '">Open the route</a></p>' : '') + sure(q.sure), { done: ok, count: sd ? sd[0][0] + '/' + sd[0][1] : n && q.kind === 'main' ? n[0] + '/' + n[1] : '' }); }).join('') || '<p>Nothing left here.</p>') + '</div></div>';
    },
    places: function (id) {
      var p = id && by(D.places, id); if (!p) return WG.atlasPage();
      var ch = D.path.filter(function (c) { return window.NRFTW_ROUTES[c.id].legs.some(function (l) { return l.place === p.id; }); });
      return hero('place-' + p.id, p.name, p.under, { up: ['places', 'Map'], more: '<div class="row"><a class="btn main" href="#places/to-' + p.id + '">How do I get here?</a><a class="btn" href="#full/' + p.id + '">Everything to find here</a></div>' }) + '<div class="page"><p class="lead">' + md(p.what) + '</p>' + (p.danger ? box('warnbox', 'Watch out', '<p>' + md(p.danger) + '</p>') : '') +
        '<div class="pair">' + (p.find ? '<section><h2>Worth finding</h2>' + list(p.find) + '</section>' : '') + (p.whispers ? '<section><h2>Whispers (checkpoints)</h2>' + list(p.whispers) + '</section>' : '') + '</div>' +
        (function (l) { return l.length ? '<h2>Landmarks and ways in</h2><div class="chips">' + l.map(function (m) { return '<a class="btn" href="#places/at-' + m[0] + '">' + esc(m[1]) + '</a>'; }).join('') + '</div>' : ''; })(window.NRFTW_ATLAS.marks.filter(function (m) { return m[3] === p.id && m[2] !== 'w'; })) +
        (ch.length ? '<h2>Chapters here</h2><div class="chaps">' + ch.map(function (c) { return card(c, D.path.indexOf(c)); }).join('') + '</div>' : '') + sure(p.sure) + '</div>';
    },
    bosses: function (id) { return WG.bossPage(id); },
    gear: function (id) { return WG.gearPage(id); },
    more: function (id) {
      if (id === 'journal') return WG.journal();
      return WG.morePage(function (s) { return fold('m-' + s.id, s.name, s.under, blocks(s.blocks) + sure(s.sure)); }, fold('m-notes', 'My notes', 'Kept on this device', '<label for="notes">Write anything you want to remember.</label><textarea id="notes">' + esc(S.notes) + '</textarea>') +
        fold('m-reset', 'Start a new run', 'Clears the ticks, keeps your notes', '<p>Use this for a new character. Every ticked step, beaten boss and find on the map is cleared.</p><button type="button" class="btn warn" id="reset">Clear all ticks</button>'));
    }
  };
  function blocks(a) { return a.map(function (b) { return b.h ? '<h3>' + esc(b.h) + '</h3>' : b.p ? '<p>' + md(b.p) + '</p>' : b.l ? list(b.l) : b.t ? table(b.t) : b.w ? box('warnbox', 'Careful', '<p>' + md(b.w) + '</p>') : b.tip ? box('tip', 'Tip', '<p>' + md(b.tip) + '</p>') : b.go ? '<p><a class="btn" href="#' + b.go[1] + '">' + esc(b.go[0]) + '</a></p>' : b.links ? '<ul>' + b.links.map(function (x) { return '<li><a href="' + esc(x[1]) + '" target="_blank" rel="noopener">' + esc(x[0]) + '</a>' + (x[2] ? ': ' + esc(x[2]) : '') + '</li>'; }).join('') + '</ul>' : ''; }).join(''); }

  /* ---- search: every entry as plain text ---- */
  var idx = null;
  function strip(o) { if (o == null || typeof o === 'number' || typeof o === 'boolean') return ''; if (typeof o === 'string') return /^https?:/.test(o) ? '' : o.replace(/\*\*/g, ''); if (Array.isArray(o)) return o.map(strip).filter(Boolean).join(' · '); return Object.keys(o).filter(function (k) { return ['id', 'ch', 'kind', 'sure', 'src', 'for', 'tier', 'go'].indexOf(k) < 0; }).map(function (k) { return strip(o[k]); }).filter(Boolean).join(' · '); }
  function slug(n) { return 'w-' + n.toLowerCase().replace(/[^a-z0-9]+/g, '-'); }
  function index() {
    if (idx) return idx; idx = []; var B = window.NRFTW_BUILDS, A = window.NRFTW_ATLAS;
    D.path.forEach(function (c) { idx.push(['path/' + c.id, c.title, 'Chapter', strip([c.why, c.info, c.steps.map(function (s) { return s[1]; }), c.tips, c.warn, window.NRFTW_ROUTES[c.id].lost])]); });
    D.quests.forEach(function (q) { idx.push(['quests/' + q.id, q.name, 'Quest', strip([q.where, q.giver, q.needs, q.gets, q.boss, q.note])]); });
    D.places.forEach(function (p) { idx.push(['places/' + p.id, p.name, 'Place', strip([p.what, p.whispers, p.find, p.danger])]); });
    A.marks.forEach(function (m) { idx.push(['places/at-' + m[0], m[1], 'On the map', (m[2] === 'w' ? 'Whisper' : m[2] === 'e' ? 'Way in' : 'Landmark') + ' in ' + by(D.places, m[3]).name]); });
    D.bosses.forEach(function (b) { idx.push(['bosses/' + b.id, b.name, 'Boss', strip([b.where, b.when, b.weak, b.drops, b.how, b.moves, B.loadouts[b.id]])]); });
    B.builds.forEach(function (b) { idx.push(['gear/' + b.id, b.name + ' build', 'Build', strip([b.line, b.stages, b.gems, b.runes, b.loop, b.good, b.bad])]); });
    B.weapons.forEach(function (w) { idx.push(['gear/' + slug(w.name), w.name, 'Weapon', strip([w.type, w.does, w.drop || 'Nobody has written down where it drops'])]); });
    D.gear.parts.forEach(function (s) { idx.push(['gear/' + s.id, s.name, 'Gear', strip(s.blocks)]); });
    D.more.forEach(function (s) { idx.push(['more/' + s.id, s.name, 'More', strip(s.blocks)]); });
    WG.moreIndex(idx, strip); return idx;
  }
  function results(q) {
    var w = q.toLowerCase().replace(/'/g, '’').split(/\s+/).filter(Boolean), out = [];
    index().forEach(function (e) {
      var t = e[1].toLowerCase(), x = e[3].toLowerCase(), all = t + ' ' + x; if (!w.every(function (k) { return all.indexOf(k) >= 0; })) return;
      out.push([w.reduce(function (s, k) { return s + (t.indexOf(k) >= 0 ? 10 : 0) + 1; }, 0) + (t.indexOf(w.join(' ')) >= 0 ? 10 : 0), e]);
    });
    out.sort(function (a, b) { return b[0] - a[0]; });
    return '<div class="page"><h1>Search</h1><p class="lead" id="found">' + (out.length ? out.length + (out.length > 1 ? ' entries mention ' : ' entry mentions ') : 'Nothing found for ') + '“' + esc(q) + '”' + (out.length ? '' : '. Try one word, such as a boss or an area.') + '</p>' +
      out.map(function (o) { var e = o[1], at = Math.max(0, e[3].toLowerCase().indexOf(w[0])), a = Math.max(0, at - 50), bit = (a ? '…' : '') + e[3].slice(a, a + 150) + (e[3].length > a + 150 ? '…' : '');
        var h = esc(bit); w.forEach(function (k) { if (k.length > 1 && !/^(amp|lt|gt|quot|mark|ma|ar|rk)$/.test(k)) h = h.replace(new RegExp('(' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![^<]*>)', 'ig'), '<mark>$1</mark>'); });
        return '<button type="button" class="hit" data-go="' + e[0] + '"><b>' + esc(e[1]) + '</b><span class="kind">' + e[2] + '</span><span>' + h + '</span></button>'; }).join('') + '</div>';
  }

  /* ---- moving around: the address remembers where you are, so Back works ---- */
  var PRE = { path: 'c-', quests: 'q-', gear: 'g-', more: 'm-', full: 'f-' }, UNDER = { full: 'road', quests: 'road', bosses: 'road', classes: 'gear', me: 'gear', sights: 'more', tonight: 'path', stuck: 'path', after: 'more', coop: 'more', move: 'more', flags: 'more', start: 'more', timers: 'more', deaths: 'more', news: 'more', words: 'more' };
  function under() { return tab === 'path' && sub ? 'road' : UNDER[tab] || tab; }
  var pend = null; try { history.scrollRestoration = 'manual'; } catch (e) {}
  function keep() { try { history.replaceState({ y: window.scrollY, q: $('q').value.trim(), open: [].map.call(view.querySelectorAll('details[open]'), function (d) { return d.id; }), map: tab === 'places' && WG.mapState ? WG.mapState() : null }, ''); } catch (e) {} }
  function reopen(l) { (l || []).forEach(function (i) { var d = $(i); if (d) { d.open = true; if (WG.fill) WG.fill(d); } }); }
  function route() {
    var was = pend; pend = null;
    var h; try { h = decodeURIComponent(location.hash.slice(1)).split('/'); } catch (e) { h = ['']; } var top0 = route.on && under(); tab = PAGES[h[0]] ? h[0] : 'path'; sub = h[1] || '';
    WG.from = tab === 'me' ? top0 === 'gear' && WG.from === 'more' && /^(town|craft|crucible|now|when)$/.test(sub) || top0 === 'more' ? 'more' : '' : ''; $('q').value = ''; if (sub && tab === 'quests') qf = 'all'; draw();
    if (was && was.q) { $('q').value = was.q; find(); }
    if (was) { reopen(was.open); if (tab === 'places') WG.mapBack(was.map); window.scrollTo({ top: was.y || 0, behavior: 'instant' }); if (route.on) view.focus({ preventScroll: true }); route.on = 1; name(); return; }
    var t = sub && PRE[tab] && $(PRE[tab] + sub);
    if (t && t.tagName === 'DETAILS') { t.open = true; t.scrollIntoView({ block: 'start', behavior: 'instant' }); t.querySelector('summary').focus({ preventScroll: true }); }
    else { window.scrollTo({ top: 0, behavior: 'instant' }); if (route.on) view.focus({ preventScroll: true }); var w = (tab === 'gear' && (sub === 'weapons' || sub.indexOf('w-') === 0) || tab === 'me' && /^(echo|mat|rec)-/.test(sub)) && $(sub); if (w) { for (var wd = w.closest('details'); wd; wd = wd.parentNode.closest('details')) wd.open = true; w.scrollIntoView({ block: 'start', behavior: 'instant' }); if (sub !== 'weapons') { w.classList.add('flash'); w.focus({ preventScroll: true }); } } }
    var j = tab === 'path' && h[2] ? $('s-' + h[2]) : tab === 'words' && sub ? $('wd-' + sub) : null; if (j) { j.scrollIntoView({ block: 'center', behavior: 'instant' }); j.classList.add('flash'); }
    if (tab === 'places') WG.landed(); name(); route.on = 1;
  }
  function name() { var h1 = view.querySelector('h1'); document.title = (h1 && tab + sub !== 'path' ? h1.textContent + ' · ' : '') + 'Wicked Guide';
  }
  function draw() { view.innerHTML = PAGES[tab](sub); view.className = 'v-' + tab; tabs(); bar(); WG.after(); }
  function tabs() { $('tabs').innerHTML = TABS.map(function (t) { return '<button type="button" data-go="' + t[0] + '"' + (t[0] === under() && !$('q').value.trim() ? ' aria-current="page"' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICON[t[0]] + '"/></svg>' + t[1] + '</button>'; }).join(''); }
  function go(to) { if (location.hash === '#' + to) route(); else location.hash = to; }
  function redraw() { // keeps what is open and where the page is
    if ($('q').value.trim()) return; var open = [].map.call(view.querySelectorAll('details[open]'), function (d) { return d.id; }), y = window.scrollY; draw();
    reopen(open); window.scrollTo({ top: y, behavior: 'instant' });
  }
  var begun = 0;   /* ticked something since the page opened: then the welcome does not come back */
  function set(id, on) {
    begun = 1; if (WG.onset) WG.onset(id, on);
    var c = on && D.path.filter(function (c) { return c.steps.some(function (s) { return s[0] === id; }); })[0], was = c && isDone(c);
    if (on) S.done[id] = 1; else delete S.done[id]; save(); if (c && !was && isDone(c)) WG.sealed(c.title, 'Chapter finished', 'place-' + PLACE[c.id]); else if (on && id.indexOf('boss-') === 0) { var b = by(D.bosses, id.slice(5)); if (b) WG.sealed(b.name, 'Beaten', 'boss-' + b.id); }
  }

  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-go]'); if (g) { go(g.getAttribute('data-go')); return; }
    var ub = e.target.closest('[data-untick]'); if (ub) { var u0 = ub.getAttribute('data-untick'); set(u0, false); redraw(); var t0 = view.querySelector('[data-tick]'); if (t0) t0.focus({ preventScroll: true }); toast('Tick taken off.', function () { set(u0, true); redraw(); }); return; }
    var k = e.target.closest('[data-tick]');
    if (k) { var id = k.getAttribute('data-tick'); set(id, true); redraw(); var b = view.querySelector('[data-tick]') || view.querySelector('.hero a'); if (b) b.focus({ preventScroll: true }); toast('Ticked.', function () { set(id, false); redraw(); }); return; }
    var f = e.target.closest('[data-qf]'); if (f) { qf = f.getAttribute('data-qf'); draw(); view.querySelector('[data-qf="' + qf + '"]').focus(); return; }
    if (e.target.id === 'reset') {
      var old = S.done, oldF = S.found; if (!Object.keys(old).length && !Object.keys(oldF).length) { toast('There are no ticks to clear.'); return; }
      if (!e.target.dataset.sure) { e.target.dataset.sure = '1'; e.target.textContent = 'Tap again to clear everything'; return; }
      var oldK = S.extra.skip; S.done = {}; S.found = {}; delete S.extra.skip; save(); redraw(); toast('Ticks cleared.', function () { S.done = old; S.found = oldF; if (oldK) S.extra.skip = oldK; save(); redraw(); });
    }
  });
  document.addEventListener('change', function (e) {
    var id = e.target.getAttribute && e.target.getAttribute('data-step'); if (!id) return;
    var at = [].indexOf.call(view.querySelectorAll('[data-step]'), e.target); set(id, e.target.checked); redraw(); var all = [].slice.call(view.querySelectorAll('[data-step]')), again = view.querySelector('[data-step="' + id + '"]'); if (again && !again.offsetParent) again = all.slice(at).concat(all.slice(0, at).reverse()).filter(function (x) { return x.offsetParent; })[0]; (again || view).focus({ preventScroll: true });
  });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'notes') { S.notes = e.target.value; save(); }
    if (e.target.id === 'q') { var q = e.target.value.trim(); if (q) { find(); window.scrollTo({ top: 0, behavior: 'instant' }); say($('found').textContent); } else draw(); keep(); }
  });
  function find() { view.innerHTML = results($('q').value.trim()); view.className = 'v-search'; tabs(); }
  function swap(n) { for (var k in S) delete S[k]; for (k in n) S[k] = n[k]; }   /* a whole new save, in the same object everybody holds */
  document.addEventListener('click', keep, true); var kt; window.addEventListener('scroll', function () { clearTimeout(kt); kt = setTimeout(keep, 200); }, { passive: true }); window.addEventListener('popstate', function (e) { clearTimeout(kt); pend = e.state; });
  document.querySelector('.skip').addEventListener('click', function (e) { e.preventDefault(); view.focus(); });
  $('find').addEventListener('submit', function (e) { e.preventDefault(); $('q').blur(); });
  window.addEventListener('hashchange', route);
  window.addEventListener('storage', function (e) { if (e.key === KEY) { swap(load()); if (!$('q').value && document.activeElement.id !== 'notes') { var typing = document.activeElement; if (view.contains(typing) && typing.matches('textarea,input:not([type=checkbox]):not([type=range])')) { typing.addEventListener('blur', function () { setTimeout(redraw, 300); }, { once: true }); return; } if (tab === 'places' && WG.mapFresh()) bar(); else redraw(); } } }); // ticked in another tab

  /* the top bar is see-through while it lies on a painting */
  function lie() { document.body.classList.toggle('dn', scrollY > 30); } addEventListener('scroll', lie, { passive: true }); lie();
  var WG = window.WG = { lastStep: last, where: where, PAGES: PAGES, sub3: sub3, top: under, D: D, S: S, $: $, view: view, save: save, esc: esc, md: md, by: by, list: list, dl: dl, table: table, sure: sure, fold: fold, toast: toast, keyed: function () { return keys; }, fix: fix, swap: swap, KEY: KEY, stored: function () { return !noStore; }, say: say, slug: slug, box: box, hero: hero, meter: meter, count: count, isDone: isDone, total: total, nextStep: nextStep, stop: stop, artOf: artOf, set: set, go: go, redraw: redraw, blocks: blocks, PLACE: PLACE, TABS: TABS, tab: function () { return tab; }, sub: function () { return sub; }, start: route, broke: function () { return broke; } };
  if ('serviceWorker' in navigator) (function () { /* a new version downloads by itself. Nothing touched yet: show it at once. In use: offer it, so a tick or a half-typed note is never lost */
    var sw = navigator.serviceWorker, had = sw.controller, used = 0, reg, at = Date.now();
    ['pointerdown', 'keydown', 'input'].forEach(function (n) { addEventListener(n, function () { used = 1; }, true); }); addEventListener('scroll', function () { if (scrollY > 120) used = 1; }, { passive: true });
    function fresh() { keep(); location.reload(); }
    sw.addEventListener('controllerchange', function () { if (!had) { had = 1; return; } if (!used && !document.hidden) { fresh(); return; } if ($('newv')) return; var b = document.createElement('button'); b.type = 'button'; b.id = 'newv'; b.textContent = 'New version ready. Tap to show it'; b.onclick = fresh; document.body.insertBefore(b, $('view')); say('A new version of the guide is ready.'); });
    sw.register('../sw.js', { scope: '../' }).then(function (r) { reg = r; }).catch(function () {});
    document.addEventListener('visibilitychange', function () { if (document.hidden || !reg || Date.now() - at < 6e5) return; at = Date.now(); reg.update().catch(function () {}); });   /* a tab that stays open for days asks again */
  })();
})();
