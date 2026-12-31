/* Wicked Guide gear and bosses: find a build, follow it stage by stage, see which weapons you can hold, plan each fight, practise it. */
(function () {
  'use strict';
  var W = window.WG, D = W.D, B = window.NRFTW_BUILDS, F = window.NRFTW_FACTS, esc = W.esc, md = W.md;
  var STAT = [['health', 'Health'], ['stamina', 'Stamina'], ['strength', 'Strength'], ['dexterity', 'Dexterity'], ['intelligence', 'Intelligence'], ['faith', 'Faith'], ['focus', 'Focus'], ['load', 'Equip load']];
  var LOOK = { strength: ['#d98a5a', 'M32 5l5 7v28h8v5H35v11h-6V45H19v-5h8V12z'], faithtank: ['#cbb8ff', 'M12 12l20-7 20 7v16c0 14-9 24-20 31C21 52 12 42 12 28zM29 18v8h-8v6h8v14h6V32h8v-6h-8v-8z'], icemage: ['#8fc4e8', 'M30 4h4v11l8-6 2 3-10 8v9l8-5 2-11 4 1-2 8 9-4 2 4-9 5 8 3-1 4-11-3-8 5 8 5 11-3 1 4-8 3 9 5-2 4-9-4 2 8-4 1-2-11-8-5v9l10 8-2 3-8-6v9h-4v-9l-8 6-2-3 10-8v-9l-8 5-2 11-4-1 2-8-9 4-2-4 9-5-8-3 1-4 11 3 8-5-8-5-11 3-1-4 8-3-9-5 2-4 9 4-2-8 4-1 2 11 8 5v-9l-10-8 2-3 8 6z'], archer: ['#9cc98a', 'M16 5c22 6 32 27 27 52l-4-1c1-7 1-13-1-19L18 58l-4 1 1-4 21-21C32 22 25 14 15 9zM47 9l10-2-2 10-3-3-9 9-3-3 9-9z'], quickblade: ['#c5a3dc', 'M52 4C44 22 32 35 20 44l4 4-3 3-5-4-8 10-4-4 10-8-4-5 3-3 4 4C26 32 40 20 52 4z'], battlemage: ['#ef8a63', 'M10 8h32v18H30v32h-7V26H10zM48 6c7 8 9 13 5 19-3 4-9 3-10-1-1-3 1-5 3-7 0 3 2 4 3 3 1-4-2-8-1-14z'] };
  function crest(id) { return '<span class="crest" style="--c:' + LOOK[id][0] + '"><svg viewBox="0 0 64 64" aria-hidden="true"><path fill-rule="evenodd" d="' + LOOK[id][1] + '"/></svg></span>'; }
  function radar(b) {
    var P = STAT.map(function (s, i) { var a = i * Math.PI / 4 - Math.PI / 2; return [Math.cos(a), Math.sin(a), b.stats[s[0]] || 0, s[1]]; }), ring = function (r) { return 'M' + P.map(function (p) { return (p[0] * r).toFixed(1) + ' ' + (p[1] * r).toFixed(1); }).join('L') + 'Z'; };
    return '<svg class="radar" viewBox="-132 -104 264 208" role="img" aria-label="Where to put points, from 0 to 5: ' + P.map(function (p) { return p[3] + ' ' + p[2]; }).join(', ') + '"><path class="g" d="' + [15, 30, 45, 60, 75].map(ring).join('') + '"/>' + P.map(function (p) { return '<path class="g" d="M0 0L' + p[0] * 75 + ' ' + p[1] * 75 + '"/><text x="' + (p[0] * 86).toFixed(0) + '" y="' + (p[1] * 88 + 4).toFixed(0) + '" text-anchor="' + (p[0] > .2 ? 'start' : p[0] < -.2 ? 'end' : 'middle') + '">' + p[3] + '</text>'; }).join('') + '<path class="v" style="--c:' + LOOK[b.id][0] + '" d="M' + P.map(function (p) { var r = 4 + p[2] * 14.2; return (p[0] * r).toFixed(1) + ' ' + (p[1] * r).toFixed(1); }).join('L') + 'Z"/></svg>';
  }
  function dots(n) { return '<span class="dots" role="img" aria-label="Ease ' + n + ' of 3">' + [1, 2, 3].map(function (i) { return '<i' + (i <= n ? ' class="on"' : '') + '></i>'; }).join('') + '</span>'; }
  function stage() { var p = D.path, d = function (id) { return W.isDone(W.by(p, id)); }; return !d('sac1') ? 0 : !d('rats') ? 1 : !d('faith') ? 2 : 3; }
  var RANGE = { close: 'Close', mid: 'Middle distance', far: 'Far away' };

  /* ---- three questions ---- */
  var Q = [
    ['When a big enemy runs at you, you…', [['stand and trade blows', { faithtank: 3, strength: 2 }], ['roll past and hit its back', { quickblade: 3, strength: 1, battlemage: 1 }], ['were never that close', { archer: 3, icemage: 3 }]]],
    ['What feels best?', [['One huge hit', { strength: 3, battlemage: 2 }], ['Magic going off', { icemage: 3, battlemage: 3 }], ['Many quick hits', { quickblade: 3, archer: 2 }], ['Never dying', { faithtank: 3 }]]],
    ['How hard may it be to learn?', [['Easy, please', { strength: 3, faithtank: 1 }], ['Some practice is fine', { faithtank: 2, archer: 2, battlemage: 2 }], ['I like a challenge', { quickblade: 3, icemage: 2 }]]]];
  var ans = [];
  function quiz() {
    if (ans.length < Q.length) { var q = Q[ans.length]; return '<p class="small">Question ' + (ans.length + 1) + ' of ' + Q.length + '</p><h3 role="heading" aria-level="2">' + q[0] + '</h3><div class="answers">' + q[1].map(function (a, i) { return '<button type="button" class="btn" data-ans="' + i + '">' + esc(a[0].charAt(0).toUpperCase() + a[0].slice(1)) + '</button>'; }).join('') + '</div>'; }
    var sc = {}; ans.forEach(function (a, i) { var o = Q[i][1][a][1]; for (var k in o) sc[k] = (sc[k] || 0) + o[k]; }); var top = B.builds.slice().sort(function (a, b) { return (sc[b.id] || 0) - (sc[a.id] || 0) || b.ease - a.ease; });
    return '<p class="small">Your match</p><div class="match">' + crest(top[0].id) + '<div><h3>' + esc(top[0].name) + '</h3><p>' + esc(top[0].line) + '</p></div></div><div class="row"><a class="btn main" href="#gear/' + top[0].id + '">See this build</a><button type="button" class="btn" data-ans="again">Start again</button></div><p class="small">Close second: <a href="#gear/' + top[1].id + '">' + esc(top[1].name) + '</a></p>';
  }

  (function (M) { var L = { s: 'strength', d: 'dexterity', i: 'intelligence', f: 'faith' }; M.arms.forEach(function (a) { if (!a[2] || B.weapons.some(function (w) { return w.name === a[0]; })) return; var n = {}; for (var k in a[2]) n[L[k]] = a[2][k]; B.weapons.push({ name: a[0], type: W.by(M.kinds, a[1]).name, needs: n, does: '', drop: a[3], tier: null, for: [], early: false }); }); })(window.NRFTW_ME);
  /* ---- weapons, and whether you can hold them ---- */
  var wf = 'all';
  function short(w) { if (!w.needs) return null; var m = []; for (var k in w.needs) { var gap = w.needs[k] - (W.S.stats[k] || 0); if (gap > 0) m.push(gap + ' ' + k); } return m; }
  function needs(w) { return w.needs ? Object.keys(w.needs).map(function (k) { return w.needs[k] + ' ' + k; }).join(', ') : 'Not written down anywhere we looked'; }
  function weaponList() {
    var set = Object.keys(W.S.stats).length > 0, l = B.weapons.filter(function (w) { return wf === 'all' || (wf === 'early' ? w.early : wf === 'can' ? w.needs && !short(w).length : w.for.indexOf(wf) >= 0); });
    return l.map(function (w) { var s = short(w); return '<article class="wp" id="' + W.slug(w.name) + '" tabindex="-1"><div class="wh"><h3>' + esc(w.name) + '</h3><span>' + esc(w.type) + '</span>' + (w.tier ? '<b class="tier" aria-label="Rated ' + esc(w.tier) + '">' + esc(w.tier) + '</b>' : '') + '</div>' + (w.does ? '<p>' + esc(w.does) + '</p>' : '') + W.dl([['Needs', needs(w)], ['Fresh copy', W.B ? W.B.plain(w.name) : ''], ['Its runes', (F.arms.hasOwnProperty(w.name) ? F.arms[w.name][8] : []).join(', ')], ['Where', w.drop || 'Nobody has written it down']].filter(function (x) { return x[1]; })) + (set && w.needs ? '<p class="can ' + (s.length ? 'no' : 'yes') + '">' + (s.length ? 'You are short: ' + s.join(', ') : 'You can hold this now') + '</p>' : '') + '</article>'; }).join('') || '<p>' + (wf === 'can' ? 'Nothing yet. Set your stats above, or keep levelling.' : 'Nothing here.') + '</p>';
  }
  function weapons() {
    var f = [['all', 'All'], ['early', 'Early'], ['can', 'I can hold']].concat(B.builds.map(function (b) { return [b.id, b.name]; }));
    return '<section id="weapons" class="anchor"><h2>Weapons</h2><p class="lead">Set your stats and the list shows what you can hold.' + (W.ME.me() ? ' These are the stats of <b>' + esc(W.ME.title(W.ME.me())) + '</b>, and a change here changes that character.' : '') + '</p><div class="stats">' + ['strength', 'dexterity', 'intelligence', 'faith'].map(function (k) { return '<div class="fld">' + STAT.filter(function (s) { return s[0] === k; })[0][1] + '<span class="stp"><button type="button" data-st="' + k + ',-1" aria-label="Less ' + k + '">−</button><input id="st-' + k + '" aria-label="' + k + '" data-stat="' + k + '" inputmode="numeric" maxlength="3" value="' + (W.S.stats[k] || 0) + '"><button type="button" data-st="' + k + ',1" aria-label="More ' + k + '">+</button></span></div>'; }).join('') + '</div><div class="chips" role="group" aria-label="Show weapons">' + f.map(function (x) { return '<button type="button" data-wf="' + x[0] + '" aria-pressed="' + (wf === x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div><div class="wps" id="wps">' + weaponList() + '</div><p class="small">The letters come from a January 2026 list. Drops are random, so a place listed here means it can drop there.</p></section>';
  }

  W.gearPage = function (id) {
    var b = id && W.by(B.builds, id); if (b) return build(b); var mine = W.by(B.builds, W.S.build); if (/^w-/.test(id)) wf = 'all';
    if (!id && W.ME.me()) return W.PAGES.me('');
    return '<div class="page">' + (W.ME.me() ? '<a class="up" href="#gear">Workbench</a>' : '') + '<h1>' + (W.ME.me() ? 'Builds and weapons' : 'Your gear') + '</h1>' + (W.ME.me() ? '' : W.peek() + '<h2>Not sure what to play?</h2>') + '<p class="lead">' + esc(D.gear.lead) + '</p>' +
      (W.ME.me() ? W.meCard() : '') + (mine ? '<a class="mine" href="#gear/' + mine.id + '">' + crest(mine.id) + '<span class="tx"><span>Your build</span><b>' + esc(mine.name) + '</b><span>Now: ' + esc(mine.stages[stage()].weapon) + '</span></span></a>' : '<section class="quiz" id="quiz" aria-live="polite">' + quiz() + '</section>') +
      '<h2>Six ways to play</h2><div class="builds">' + B.builds.map(function (x) { return '<a class="bd" href="#gear/' + x.id + '">' + crest(x.id) + '<b>' + esc(x.name) + '</b><p>' + esc(x.line) + '</p><span class="meta">' + dots(x.ease) + (x.ease === 3 ? 'Easiest' : x.ease === 2 ? 'Some practice' : 'Hardest') + ', ' + RANGE[x.range].toLowerCase() + '</span></a>'; }).join('') + '</div>' +
      '<a class="banner" href="#classes"><img src="art/class-guard.jpg" alt="" loading="lazy" width="1280" height="640"><span class="tx"><b>The 24 classes</b><span>From the Steam test version, with a trait planner</span></span></a><h2>What to bring to each boss</h2><div class="bosses sm">' + D.bosses.map(poster).join('') + '</div>' + weapons() + '<h2>How gear works</h2><div class="list">' + D.gear.parts.map(function (s) { return W.fold('g-' + s.id, s.name, s.under, W.blocks(s.blocks) + W.sure(s.sure)); }).join('') + '</div></div>';
  };
  function build(b) {
    var now = stage(), mine = W.S.build === b.id;
    return '<header class="bhero" style="--c:' + LOOK[b.id][0] + '"><div class="in"><a class="up" href="#gear/all">Builds and weapons</a>' + crest(b.id) + '<h1>' + esc(b.name) + '</h1><p>' + esc(b.line) + '</p><div class="row"><button type="button" class="btn main" data-build="' + b.id + '" aria-pressed="' + mine + '">' + (mine ? 'This is my build' : 'Make this my build') + '</button>' + W.buildHero(b) + '</div></div>' + radar(b) + '</header><div class="page">' +
      '<div class="facts"><div><span>Fights from</span><b>' + RANGE[b.range] + '</b></div><div><span>Weight</span><b>' + b.weight + '</b></div><div><span>Learning it</span><b>' + ['', 'Hard', 'Some practice', 'Easy'][b.ease] + '</b></div></div>' +
      '<h2>Gear, stage by stage</h2><ol class="stages">' + b.stages.map(function (s, i) { return '<li' + (i === now ? ' class="now"' : i < now ? ' class="past"' : '') + '><h3>' + esc(s.name) + (i === now ? ' <em>You are here</em>' : '') + '</h3>' + W.dl([['Weapon', s.weapon], ['Where', s.where], ['Armour', s.armour], ['Points', s.stats], ['Move on', s.next]]) + '</li>'; }).join('') + '</ol>' +
      '<h2>How to fight</h2><ol class="loop">' + b.loop.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol><div class="pair">' + W.box('tip', 'Good at', W.list(b.good)) + W.box('warnbox', 'Bad at', W.list(b.bad)) + '</div>' +
      '<div class="pair"><section><h2>Gems</h2><ul class="kv">' + b.gems.map(function (g) { return '<li><b>' + esc(g[1]) + '</b><span>' + esc(g[0]) + '</span><p>' + esc(g[2]) + '</p></li>'; }).join('') + '</ul><p class="small">' + esc(B.gemNote) + '</p></section><section><h2>Runes</h2><ul class="kv">' + b.runes.map(function (g) { return '<li><b>' + esc(g[0]) + '</b><span>' + esc(g[2] || '') + '</span><p>' + esc(g[1]) + '</p></li>'; }).join('') + '</ul></section></div>' + W.sure(b.sure) + '</div>';
  }

  /* ---- bosses ---- */
  function poster(b) { var d = W.S.done['boss-' + b.id]; return '<a class="poster' + (d ? ' done' : '') + '" href="#bosses/' + b.id + '"><img src="art/boss-' + b.id + '.jpg" alt="" loading="lazy" width="1200" height="675"><span class="tx"><b>' + esc(b.name) + '</b><span>' + (d ? 'Beaten' : esc(b.where)) + '</span></span></a>'; }
  W.bossPage = function (id) {
    var b = id && W.by(D.bosses, id); if (!b) return '<div class="page">' + W.sub3('bosses') + '<h1>Bosses</h1><p class="lead">In the order you meet them. Each has a fight plan and a practice round.</p><div class="bosses">' + D.bosses.map(poster).join('') + '</div></div>';
    var k = 'boss-' + b.id, l = B.loadouts[b.id], mine = W.by(B.builds, W.S.build), best = W.S.drill[b.id];
    return W.hero('boss-' + b.id, b.name, b.where, { up: ['bosses', 'Bosses'], tall: 1, w: 'width="1200" height="675"', more: '<label class="tick"><input type="checkbox" data-step="' + k + '"' + (W.S.done[k] ? ' checked' : '') + '> I beat this boss</label>' }) + '<div class="page">' + W.dl([['When', b.when], ['Weak to', b.weak], ['Drops', b.drops]]) +
      '<section class="plan"><h2>Before you go in</h2><ul class="bring">' + l.bring.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' + W.dl([['Wear', l.wear], ['Stand', l.range], ['Avoid', l.avoid], ['Your build', mine ? mine.name + ': ' + mine.stages[stage()].weapon : '']]) + W.sure(l.sure) + '</section>' + W.bossSet(b.id) +
      '<h2>How to win</h2>' + W.list(b.how, 'how') + '<h2>Attacks, and your answer</h2><div class="moves">' + b.moves.map(function (m) { return '<div class="mv"><b>' + esc(m[0]) + '</b><p>' + esc(m[1]) + '</p></div>'; }).join('') + '</div><section class="drill" id="drill" aria-live="polite"><h2>Practise the answers</h2><p>An attack comes up. Pick the right answer before your nerve goes.' + (best != null ? ' Your best: ' + (+best || 0) + ' of ' + b.moves.length + '.' : '') + '</p><button type="button" class="btn main" data-drill="start">Start</button></section>' +
      (b.id === 'egg' && !W.S.extra.egg ? '<p class="small">He says he is unbreakable. Has anyone tried tapping him?</p>' : '') + W.sure(b.sure) + '</div>';
  };
  var dr = null;
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function ask(note) {
    var o = W.$('drill'), b = dr.b; if (!o) return; if (dr.i >= dr.q.length) {
      var full = dr.ok === dr.q.length; if (!(W.S.drill[b.id] >= dr.ok)) { W.S.drill[b.id] = dr.ok; W.save(); } o.innerHTML = '<h2>' + (full ? 'Every one right' : dr.ok + ' of ' + dr.q.length + ' right') + '</h2>' + note + '<p>' + (full ? 'You know this fight. Now do it with your hands.' : 'Go again until it is boring. That is when it works.') + '</p><button type="button" class="btn main" data-drill="start">Go again</button>'; }
    else { var m = dr.q[dr.i], opt = [m[1]]; shuffle(b.moves).concat(shuffle([].concat.apply([], D.bosses.map(function (x) { return x.moves; })))).forEach(function (x) { if (opt.length < 3 && opt.indexOf(x[1]) < 0) opt.push(x[1]); }); dr.a = shuffle(opt); o.innerHTML = '<p class="small">' + (dr.i + 1) + ' of ' + dr.q.length + '</p>' + note + '<h2>' + esc(m[0]) + '</h2><div class="answers">' + dr.a.map(function (x, i) { return '<button type="button" class="btn" data-drill="' + i + '">' + esc(x) + '</button>'; }).join('') + '</div>'; }
    var f = o.querySelector('button'); if (f) f.focus({ preventScroll: true });
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-ans]'), t; if (a) { t = a.getAttribute('data-ans'); if (t === 'again') ans = []; else ans.push(+t); W.$('quiz').innerHTML = quiz(); var f = W.$('quiz').querySelector('.btn'); if (f) f.focus({ preventScroll: true }); return; }
    var s = e.target.closest('[data-build]'); if (s) { var id = s.getAttribute('data-build'); W.S.build = W.S.build === id ? '' : id; W.save(); W.redraw(); document.querySelector('[data-build]').focus({ preventScroll: true }); W.toast(W.S.build ? 'Saved. Boss pages now show your weapon too.' : 'No build picked now.'); return; }
    var w = e.target.closest('[data-wf]'); if (w) { wf = w.getAttribute('data-wf'); [].forEach.call(document.querySelectorAll('[data-wf]'), function (x) { x.setAttribute('aria-pressed', x === w); }); W.$('wps').innerHTML = weaponList(); return; }
    var p = e.target.closest('[data-st]'); if (p) { t = p.getAttribute('data-st').split(','); stat(t[0], (W.S.stats[t[0]] || 0) + +t[1]); W.$('st-' + t[0]).value = W.S.stats[t[0]]; return; }
    var d = e.target.closest('[data-drill]'); if (d) { t = d.getAttribute('data-drill'); if (t === 'start') { var b = W.by(D.bosses, W.sub()); dr = { b: b, q: shuffle(b.moves), i: 0, ok: 0 }; ask(''); } else { var m = dr.q[dr.i], ok = dr.a[+t] === m[1]; if (ok) dr.ok++; dr.i++; ask('<p class="' + (ok ? 'good' : 'bad') + '">' + (ok ? 'Right.' : esc(m[0]) + ': ' + esc(m[1]) + '.') + '</p>'); } }
  });
  function stat(k, v) { W.S.stats[k] = W.heroStat(k, Math.max(0, Math.min(200, Math.round(v) || 0))); W.save(); W.$('wps').innerHTML = weaponList(); }
  document.addEventListener('input', function (e) { var k = e.target.getAttribute && e.target.getAttribute('data-stat'); var n = parseInt(e.target.value, 10); if (k && n >= 0) stat(k, n); });   /* an empty box keeps the old number */
  document.addEventListener('change', function (e) { var k = e.target.getAttribute && e.target.getAttribute('data-stat'); if (k) e.target.value = W.S.stats[k] || 0; });
})();
