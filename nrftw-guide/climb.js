/* Wicked Guide, "Level by level" (#me/steps, #me/pick): choose a class, then follow it one level at a time, with a tree.
   The live game gives three stat points a level. The class test gives traits and one core point a level. Ticks sit in h.got, ids start with lv- and tr-. */
(function () {
  'use strict';
  var W = window.WG, E = W.ME, B = W.B, D = W.D, S = W.S, M = window.NRFTW_ME, C = window.NRFTW_CLASSES, esc = W.esc, ORD = E.ORD, NAME = E.NAME;
  var FAC = { born: 'House of the Born God', hunters: 'Hunters’ Guild', guard: 'Sacrament Guard', scuttlers: 'Scuttlers', severed: 'Severed Hand', unspoken: 'The Unspoken' };
  var mode = 'live', sel = '';

  /* ---- which class is this ---- */
  function fits(h) { return C.list.filter(function (c) { return E.forClass(c).arms[0].k === (h.arms[0].k === 'wand' ? 'staff' : h.arms[0].k); }); }
  function klass(h) { var l = fits(h); return W.by(l, h.cls) || l[0] || null; }
  function many(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  /* ---- the live game: what to do at each level ---- */
  function chapter(id) { var c = W.by(D.path, id); return c && !W.isDone(c); }
  function tips(h, rows) { /* [level, id, title, words, link, link words] */
    var k = E.kindOf(h.arms[0].k), low = k.name.toLowerCase(), look = M.look[E.style(h)], l = [], sp = E.split(h), st = h.stats, taken = {};
    l.push([1, 'start', 'Take any weapon you can hold', 'You find your first one on the beach. Swap to ' + (/^a/.test(low) ? 'an ' : 'a ') + low.replace(' or knife', '').replace('double daggers', 'pair of daggers').replace('gauntlets', 'pair of gauntlets') + ' as soon as one drops.', 'path/sac1', 'The first steps']);
    l.push([2, 'dodge', 'Check your weight', E.WEIGHT[h.weight][1], 'more/weight', 'How weight works']);
    if (chapter('sac1') && !W.S.done['boss-warrick']) l.push([4, 'warrick', 'Fight Warrick the Torn', 'Be at least level 4, with a full stack of meals.', 'bosses/warrick', 'How to beat him']);
    if (chapter('town')) l.push([5, 'town', 'Set up in Sacrament', 'The smith, the shops and your first upgrades are here.', 'path/town', 'What to do first']);
    var on = E.hand(h.arms[0].k), ru = M.runes.filter(function (r) { return r[1] === on; }), good = ru.filter(function (r) { return sp.some(function (s) { return r[4].indexOf(s) >= 0; }); }), r2 = (good.length ? good : ru).slice(0, 2).map(function (r) { return r[0]; });
    if (r2.length) l.push([6, 'rune', 'Look for a rune you like', 'Two that fit your weapon, for example: ' + E.join(r2) + '.', 'me/gear', 'All runes for it']);
    var ring = M.rings.filter(function (x) { return x[0] === look.rings[0]; })[0]; if (ring) l.push([8, 'ring', 'Hunt for the ' + ring[0], ring[1] + (ring[2] ? ' ' + ring[2] : ''), 'me/gear', 'Rings that fit you']);
    if (chapter('rats')) l.push([9, 'sewer', 'The sewers come into reach', 'One guide says level 8 is enough, another says about 15. Leave if you die a lot.', 'path/rats', 'The way through']);
    l.push([12, 'gems', 'Start using gems', 'These fit you: ' + E.join(look.gems.slice(0, 3)) + '.', 'me/gear', 'What each one does']);
    l.push([15, 'keep', 'Be picky with blue and purple', 'Keep pieces with ' + E.join(look.enchant.slice(0, 3).map(function (x) { return x.toLowerCase(); })) + ' effects.', 'me/gear', 'What to look for']);
    if (chapter('cruc')) l.push([18, 'cruc', 'Open the Crucible', 'It lets you move points later, so a mistake is never final.', 'path/cruc', 'How to open it']);
    l.push([25, 'cloth', 'Settle on your armour', 'For your dodge, look for ' + E.CLOTH[h.weight].join(' or ') + '.', 'me/gear', 'Sets that fit']);
    B.stones(h).forEach(function (x) { if (x[0] !== 999) { l.push([x[0], 's-' + E.sid(x[1]), x[1], x[2], /hold/.test(x[1]) ? 'me/gear' : '', 'Where to find it']); if (/^You can hold /.test(x[1])) taken[x[1].slice(13)] = 1; } });
    var n = 0; M.arms.filter(function (a) { return a[1] === k.id && a[2] && !taken[a[0]] && E.missing(st, a[2]); }).map(function (a) { var r = rows.filter(function (x) { return !E.missing(x[2], a[2]); })[0]; return r && [r[0], a]; }).filter(Boolean).sort(function (a, b) { return a[0] - b[0]; }).forEach(function (x) { if (n < 4) { n++; l.push([x[0], 's-' + E.sid('You can hold ' + x[1][0]), 'You can hold ' + x[1][0], 'Needs ' + E.needText(x[1][2]) + '.' + (x[1][3] ? ' Where: ' + x[1][3] + '.' : ''), 'me/gear', 'All your weapons']); } });
    return l.sort(function (a, b) { return a[0] - b[0]; });
  }
  function tip(h, x) { if (/slows/.test(x[2])) return '<li class="alt"><span>' + esc(x[2] + '. ' + x[3]) + '</span></li>'; return E.tickRow(h, 'lv-' + x[1], '<b>' + esc(x[2]) + '</b> ' + esc(x[3].replace(/([^.])$/, '$1.').replace(/\.\.$/, '.'))).replace('</label>', '</label>' + (x[4] ? '<a class="go3" href="#' + x[4] + '" aria-label="' + esc(x[5] + ': ' + x[2]) + '">' + esc(x[5]) + '</a>' : '')); }
  function orbs(p, st) { return '<p class="orb">' + ORD.filter(function (o) { return p[o[0]]; }).sort(function (a, b) { return p[b[0]] - p[a[0]]; }).map(function (o) { return '<span class="p-' + o[0] + '"><b>+' + p[o[0]] + '</b> ' + o[1] + ' <small>to ' + st[o[0]] + '</small></span>'; }).join('') + '</p>'; }
  function rung(h, r, l, done) { var t = l.filter(function (x) { return x[0] === r[0]; }); return '<li class="' + (done ? 'was' : '') + '"><span class="ln2"><small>Level</small>' + r[0] + '</span><div>' + orbs(r[1], r[2]) + (t.length ? '<ul class="steps">' + t.map(function (x) { return tip(h, x); }).join('') + '</ul>' : '') + '</div></li>'; }

  /* ---- the tree of points: one branch a stat, one dot a point ---- */
  function branches(h, end) { return ORD.map(function (o) { return { k: o[0], n: o[1], now: h.stats[o[0]], to: Math.max(end[o[0]], h.stats[o[0]]) }; }).filter(function (b) { return b.to > 10; }).sort(function (a, b) { return b.to - a.to; }); }
  function tree(h, end, next, top) {
    var l = branches(h, end), n = l.length, mx = l.reduce(function (m, b) { return Math.max(m, b.to - 10); }, 12), slots = [0], out = '', lo = -60, hi = 60;
    for (var i = 1; slots.length < n; i++) { slots.push(i); if (slots.length < n) slots.push(n - i); }   /* the longest branch up, its neighbours beside it */
    l.forEach(function (b, j) {
      var a = -Math.PI / 2 + slots[j] * 2 * Math.PI / n, cx = Math.cos(a), sy = Math.sin(a), pts = [], i, r, w, v, pull = 0, cnt = b.to - 10, step = Math.min(13, (58 + 76 * cnt / mx) / cnt);
      for (i = 1; i <= b.to - 10; i++) { r = 40 + i * step; w = Math.sin(i * .62) * Math.min(10, i * 1.8); pts.push([cx * r - sy * w, sy * r + cx * w]); }
      var line = 'M' + (cx * 34).toFixed(1) + ' ' + (sy * 34).toFixed(1) + pts.map(function (p) { return 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(''), g = next && next[b.k] || 0;
      out += '<g class="p-' + b.k + (sel && sel !== b.k ? ' off' : '') + '"><path class="br" d="' + line + '"/>' + pts.map(function (p, i) { v = i + 11; var big = v % 5 === 0; return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (big ? 5.5 : 3) + '" class="' + (v <= b.now ? 'on' : v <= b.now + g ? 'nx' : '') + '"/>'; }).join('');
      r = 40 + (b.to - 10) * step + 20; var x = cx * r, y = sy * r + 5; pull = Math.abs(cx) < .25 ? 'middle' : cx > 0 ? 'end' : 'start'; if (pull !== 'middle') { x = cx > 0 ? 178 : -178; y = sy * r + (sy > 0 ? 14 : -8); } lo = Math.min(lo, y - 20); hi = Math.max(hi, y + 14);
      out += '<text x="' + x.toFixed(0) + '" y="' + y.toFixed(0) + '" text-anchor="' + pull + '">' + b.n + ' <tspan>' + b.now + ' of ' + b.to + '</tspan></text></g>';
    });
    return '<div class="sky">' + '<svg viewBox="-180 ' + lo.toFixed(0) + ' 360 ' + (hi - lo).toFixed(0) + '" role="img" aria-label="Your points as a tree. ' + esc(l.map(function (b) { return b.n + ' ' + b.now + ', plan ' + b.to; }).join('. ')) + '">' + out + '</svg>' + E.pic(h.arms[0].k, E.split(h)[0]).replace('style="', 'style="top:' + (-lo / (hi - lo) * 100).toFixed(1) + '%;') + '</div>' +
      '<p class="ledg"><span><i class="k1"></i>You have it</span><span><i class="k2"></i>Take it next</span><span><i class="k3"></i>Later, up to level ' + top + '</span></p>';
  }
  function about(h, rows, l) { /* the chips under the tree, and what one branch holds */
    var b = sel && l.filter(function (x) { return x.k === sel; })[0]; if (!b) sel = '';
    var add = b ? rows.filter(function (r) { return r[1][sel]; }) : [], marks = b ? [15, 20, 25, 30, 35, 40, 45, 50, 60].map(function (v) { var r = b.now < v && rows.filter(function (x) { return x[2][sel] >= v; })[0]; return r && v + ' at level ' + r[0]; }).filter(Boolean) : [];
    return '<div class="chips" role="group" aria-label="Show one branch">' + l.map(function (x) { return '<button type="button" class="p-' + x.k + '" data-climb="sel:' + x.k + '" aria-pressed="' + (sel === x.k) + '">' + x.n + '</button>'; }).join('') + '</div>' +
      (b ? '<div class="brn p-' + sel + '"><h3>' + b.n + ', ' + b.now + ' now</h3><p>' + esc(E.WHY[sel]) + ' ' + esc(E.EACH[sel] || '') + '</p>' + (add.length ? '<p><b>Next point:</b> level ' + add[0][0] + '.' + (marks.length ? ' <b>You reach</b> ' + E.join(marks) + '.' : '') + '</p>' : '<p>The plan adds nothing more here.</p>') + '</div>' : '');
  }
  function mini(h) { /* only the drawing, for the pictures on the front page */
    var s = sel, top = Math.min(E.MAXL, Math.max(30, h.level + 5)), n = E.nextPoints(h), rows = E.ahead(h, top), end = rows.length ? rows[rows.length - 1][2] : h.stats, t; sel = ''; t = tree(h, end, n.now || n.next, top).split('<p class="ledg">')[0]; sel = s; return t; }
  function live(h) {
    var top = Math.min(E.MAXL, Math.max(30, h.level + 5)), n = E.nextPoints(h), rows = E.ahead(h, top), end = rows.length ? rows[rows.length - 1][2] : ORD.reduce(function (s, o) { s[o[0]] = h.stats[o[0]] + (n.now && n.now[o[0]] || 0); return s; }, {}), l = tips(h, rows), old = E.ahead(h, Math.max(2, h.level), 1).filter(function (r) { return r[0] <= h.level; });
    var open = l.filter(function (x) { return x[0] <= h.level && x[0] > h.level - 8 && !h.got['lv-' + x[1]] && !/slows/.test(x[2]); }), brs = branches(h, end), cut = rows.filter(function (r) { return r[0] <= h.level + 5; }), rest = rows.filter(function (r) { return r[0] > h.level + 5; }), first = [h.level === 1 ? 1 : 0];
    function pack(from, to) { var x = rest.filter(function (r) { return r[0] >= from && r[0] <= to; }); return x.length ? W.fold('cl-' + from, (x.length > 1 ? 'Levels ' + x[0][0] + ' to ' + x[x.length - 1][0] : 'Level ' + x[0][0]), E.words(x.reduce(function (s, r) { for (var k in r[1]) s[k] = (s[k] || 0) + r[1][k]; return s; }, {})), '<ol class="climb">' + x.map(function (r) { return rung(h, r, l); }).join('') + '</ol>') : ''; }
    return '<h2 id="tree">Your tree</h2>' + tree(h, end, n.now || n.next, top) + '<div id="brn">' + about(h, rows, brs) + '</div>' + (first[0] ? '<p class="lead">Everybody starts the same: every stat at 10, and no points. Your first three points come at level 2. What you put them in makes the class.</p>' : '') + E.pointsCard(h) +
      (open.length ? '<h2>Ready for you now</h2><ul class="steps tipl">' + open.map(function (x) { return tip(h, x); }).join('') + '</ul>' : '') +
      (cut.length ? '<h2>Your next levels</h2><ol class="climb">' + cut.map(function (r) { return rung(h, r, l); }).join('') + '</ol>' : '') +
      '<div class="list">' + (h.level < 10 ? pack(h.level + 6, 10) : '') + [[11, 15], [16, 20], [21, 25], [26, 30], [31, 60]].map(function (x) { return pack(x[0], x[1]); }).join('') + (old.length ? W.fold('cl-old', 'Levels 1 to ' + h.level + ', from a fresh start', 'Use this if you move your points', '<ol class="climb">' + old.map(function (r) { return rung(h, r, [], 1); }).join('') + '</ol>') : '') + '</div>' +
      '<p class="small">The game itself has no fixed order. This one is our own, built from three public plans. It follows your weapon, your weight and your mood, and it adapts if you place points your own way. Levels for gems, runes, rings and armour are our pace too.</p>';
  }

  /* ---- the class test: traits and cores ---- */
  var KIND = { o: 'Offence', d: 'Defence', u: 'Utility', a: 'Ascension' }, FULL = { o: 2, d: 2, u: 1, a: 1 }, TIER = [1, 11, 17, 21];
  function six(c) { /* the first six to wear: your own plan first, then the soonest and cheapest that fit */
    var n = { o: 0, d: 0, u: 0, a: 0 }, out = [], mine = S.traits.map(function (k) { return k.split('/'); }).filter(function (a) { return a[0] === c.id; }).map(function (a) { return a[1]; });
    function add(t) { if (t && out.indexOf(t) < 0 && n[t[2]] < FULL[t[2]]) { n[t[2]]++; out.push(t); } }
    c.traits.filter(function (t) { return mine.indexOf(t[0]) >= 0; }).forEach(add); if (!mine.length) add(c.traits[0]); c.traits.slice().sort(function (a, b) { return a[3] - b[3] || a[5] - b[5]; }).forEach(add);
    return out.sort(function (a, b) { return a[3] - b[3] || (b === c.traits[0]) - (a === c.traits[0]) || a[5] - b[5]; });
  }
  function ttree(h, c, s) {
    var pos = {}, H = [372, 268, 164, 60], out = '', by = { o: 0, d: 1, u: 2, a: 3 };
    TIER.forEach(function (lv, r) { var l = c.traits.filter(function (t) { return t[3] === lv; }).sort(function (a, b) { return by[a[2]] - by[b[2]]; }); l.forEach(function (t, i) { pos[t[0]] = [(i + .5) * 316 / l.length - 136, H[r] - Math.sin((i + .5) / l.length * Math.PI) * 18]; }); });
    function near(t) { var b = [0, 430], m = 1e9, r = TIER.indexOf(t[3]); if (!r) return b; c.traits.forEach(function (x) { var p = pos[x[0]], d = Math.abs(p[0] - pos[t[0]][0]) + (x[2] === t[2] ? 0 : 60); if (x[3] < t[3] && H[r] < p[1] && p[1] < H[r - 1] + 1 && d < m) { m = d; b = p; } }); return b; }
    c.traits.forEach(function (t) { var a = pos[t[0]], b = near(t), my = (a[1] + b[1]) / 2; out += '<path class="br k-' + t[2] + (s.indexOf(t) >= 0 ? ' hot' : '') + '" d="M' + b[0].toFixed(0) + ' ' + b[1].toFixed(0) + 'C' + b[0].toFixed(0) + ' ' + my.toFixed(0) + ' ' + a[0].toFixed(0) + ' ' + my.toFixed(0) + ' ' + a[0].toFixed(0) + ' ' + a[1].toFixed(0) + '"/>'; });
    c.traits.forEach(function (t) { var a = pos[t[0]], i = s.indexOf(t), own = h.got['tr-' + c.id + '-' + t[0]]; out += '<g class="k-' + t[2] + '"><circle cx="' + a[0].toFixed(0) + '" cy="' + a[1].toFixed(0) + '" r="' + (i >= 0 ? 19 : 9) + '" class="' + (own ? 'on' : i >= 0 ? 'nx' : '') + '"/>' + (i >= 0 ? '<text class="' + (own ? 'dk' : '') + '" x="' + a[0].toFixed(0) + '" y="' + (a[1] + 7).toFixed(0) + '" text-anchor="middle">' + (i + 1) + '</text>' : '') + '</g>'; });
    return '<div class="sky tt"><svg viewBox="-180 18 360 450" role="img" aria-label="' + esc(c.name) + ' traits as a tree, level 1 at the bottom and level 21 at the top. Buy ' + esc(s.map(function (t, i) { return i + 1 + ' ' + t[1]; }).join(', ')) + '">' + TIER.map(function (lv, r) { return '<text class="tv" x="-178" y="' + (H[r] - 24) + '">Lv ' + lv + '</text>'; }).join('') + out + '</svg>' + W.crestFor(c.id) + '</div><p class="ledg">' + Object.keys(KIND).map(function (k) { return '<span><i class="k-' + k + '"></i>' + KIND[k] + '</span>'; }).join('') + '</p>';
  }
  function test(h, c) {
    var s = six(c), core = E.coresFor(c), ev = {}, sum = 0;
    function add(lv, html) { (ev[lv] = ev[lv] || []).push(html); }
    s.forEach(function (t, i) { sum += t[5]; add(t[3], E.tickRow(h, 'tr-' + c.id + '-' + t[0], '<b>' + (i + 1) + '. ' + esc(t[1]) + '</b> <span class="k-' + t[2] + ' kk">' + KIND[t[2]] + '</span> ' + esc(t[4]) + ' <span class="small">' + t[5].toLocaleString('en-US') + ' Insight</span>')); });
    core.forEach(function (x, i) { add(Math.max(i + 2, x[2] + 1), E.tickRow(h, 'tr-core-' + E.sid(x[0]), '<b>' + esc(x[0]) + '</b> <span class="k-u kk">Core</span> ' + esc(x[1].charAt(0).toUpperCase() + x[1].slice(1)) + '. <span class="small">Takes ' + x[3] + ' of your core room</span>')); });
    var more = { 11: 1, 17: 1, 21: 1 }; Object.keys(more).forEach(function (lv) { var o = c.traits.filter(function (t) { return t[3] === +lv && s.indexOf(t) < 0; }); if (o.length) add(+lv, '<li class="alt"><span>Also opens: ' + esc(E.join(o.map(function (t) { return t[1]; }))) + '.</span></li>'); });
    var lvs = Object.keys(ev).map(Number).sort(function (a, b) { return a - b; }), next = lvs.filter(function (x) { return x > h.level; })[0];
    return '<p class="tst"><b>Test version only</b> On Steam until 11 January 2027. Your live character does not carry over, and classes are not in the live game yet.</p>' + (fits(h).length > 1 ? '<div class="chips" role="group" aria-label="Element of your staff">' + fits(h).map(function (x) { return '<button type="button" data-climb="cls:' + x.id + '" aria-pressed="' + (x === c) + '">' + esc(x.name) + '</button>'; }).join('') + '</div>' : '') +
      '<p class="lead">There are no strength or stamina points here. You buy traits with Insight, which you earn by defeating enemies with this weapon. You also get one core point a level, and a few extra at level 30.</p>' + '<h2>' + esc(c.name) + ', step by step</h2>' + ttree(h, c, s) +
      '<ol class="climb">' + lvs.map(function (lv) { return '<li class="' + (lv === next ? 'soon' : lv > h.level ? 'far' : '') + '"><span class="ln2"><small>Level</small>' + lv + '</span><div>' + (lv === 1 ? '<p>' + W.md(c.start) + '</p>' : '') + '<ul class="steps">' + ev[lv].join('') + '</ul></div></li>'; }).join('') + '</ol>' +
      '<p>These six traits cost ' + sum.toLocaleString('en-US') + ' Insight. The levels in between give a core point and a little more strength of their own, such as stamina.</p><div class="row"><a class="btn" href="#classes/' + c.id + '">Swap a trait</a><a class="btn" href="#classes/' + c.id + '">How to fight as a ' + esc(c.name) + '</a></div>' +
      '<p class="small">Our rule: the first trait of the class, then the cheapest that fill your six places as each level opens. If you plan your own traits on the class page, this list follows them. Kinds and prices match two fan sites. The core order is ours.</p>';
  }

  /* ---- the pages ---- */
  function seg() { return '<div class="seg two2" role="group" aria-label="Which game">' + [['live', 'The live game', 'Three stat points a level'], ['test', 'The class test', 'Traits and cores, Steam only']].map(function (x) { return '<button type="button" data-climb="mode:' + x[0] + '" aria-pressed="' + (mode === x[0]) + '"><b>' + x[1] + '</b><span>' + x[2] + '</span></button>'; }).join('') + '</div>'; }
  W.climbPage = function (h) {
    if (!h) return W.pickPage(h); var c = klass(h); if (!c) mode = 'live';
    return '<div class="page">' + E.nav('steps') + '<h1>Level by level</h1>' + E.who() + '<div class="whoami">' + E.pic(h.arms[0].k, E.split(h)[0]) + '<p><b>' + esc(E.title(h)) + '</b><span>' + esc(E.kindOf(h.arms[0].k).name) + ', level ' + h.level + '</span></p><span class="stp"><button type="button" data-me="level:-1" aria-label="Lower level">−</button><button type="button" data-me="level:1" aria-label="Higher level">+</button></span></div>' +
      (c ? seg() : '') + (mode === 'test' && c ? test(h, c) : live(h)) + '<h2>Your plan</h2><p class="aim">' + (h.arms[0].w ? 'Aiming for ' + esc(h.arms[0].w) + '. <a href="#me/slot-w0">Change weapon</a>' : '<a href="#me/slot-w0">Choose the exact weapon</a> and the plan aims for it.') + ' <a href="#me/you">Change how you fight</a></p>' + W.setupLink() + '<p><a class="btn" href="#me/pick">Start another class</a></p></div>';
  };
  var FIGHT = [['guardian', 'Sword and shield'], ['knight', 'Big sword'], ['berserker', 'Big axe'], ['crusader', 'Big hammer'], ['dragoon', 'Spear'], ['rogue', 'Two daggers'], ['archer', 'Bow'], ['pyromancer', 'Magic staff']];
  W.pickPage = function (h) { /* step 1 of 3: one tap on what you fight with */
    return '<div class="page setup">' + (h ? E.nav('steps') : '') + (h ? '' : '<p class="st3" role="img" aria-label="Step 1 of 3"><i class="on"></i><i></i><i></i></p>') + '<h1>How do you want to fight?</h1><p class="lead">Tap one. You can change it any time.</p><button type="button" class="btn main wide" data-me="class:knight">Not sure, pick for me</button>' +
      '<div class="fts">' + FIGHT.map(function (f) { return '<button type="button" class="ft" data-me="class:' + f[0] + '">' + W.crestFor(f[0]) + '<b>' + f[1] + '</b></button>'; }).join('') + '</div>' + (h ? '<p><a class="btn" href="#me/steps">Back to ' + esc(E.title(h)) + '</a></p>' : '') +
      W.fold('all24', 'All 24 classes', 'And every other weapon', '<div class="note" id="whatis"><p>A class here is a plan: one kind of weapon, and where to put your points. Your game shows no classes? Right. They come with version 1.0, planned for March 2027. The plans work in the game you have now.</p></div>' +
      Object.keys(FAC).map(function (f) { return '<h2>' + FAC[f] + '</h2><div class="wkinds">' + C.list.filter(function (c) { return c.faction === f; }).map(function (c) { return '<button type="button" class="kd" data-me="class:' + c.id + '">' + W.crestFor(c.id) + '<b>' + esc(c.name) + '</b><span>' + esc(c.weapon) + '</span><span class="ln">' + esc(c.line) + '</span></button>'; }).join('') + '</div>'; }).join('') +
      '<h2>Something else</h2><p>You can also <a href="#me/new">pick any weapon and start from that</a>.</p>') + '</div>';
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-climb]'), a = b && b.getAttribute('data-climb').split(':'), h = E.me(), y = scrollY; if (!b || !h) return;
    if (a[0] === 'mode') mode = a[1]; else if (a[0] === 'sel') sel = sel === a[1] ? '' : a[1]; else if (a[0] === 'cls') { h.cls = a[1]; E.store(); }
    W.redraw(); scrollTo(0, y); var n = W.view.querySelector('[data-climb="' + a.join(':') + '"]'); if (n) n.focus({ preventScroll: true }); if (a[0] === 'sel' && sel) W.say(W.$('brn').querySelector('h3').textContent);
  });
  document.addEventListener('change', function (e) { var g = e.target.getAttribute && e.target.getAttribute('data-own'); if (!g || !/^tr-/.test(g) || !W.view.querySelector('.sky.tt')) return; var y = scrollY; W.redraw(); scrollTo(0, y); E.focusOn('[data-own="' + g + '"]'); });
  var before = W.moreIndex; W.moreIndex = function (idx, strip) { before(idx, strip); idx.push(['me/steps', 'Level by level', 'Your class', 'Step by step from level 1. Where each point goes at every level, as a tree. Leveling guide, skill tree, class path, build order.'], ['me/pick', 'Pick your class', 'Your class', 'Start a new character from one of the 24 classes.']); };
  W.climb = { six: six, tips: tips, klass: klass, mini: mini };
})();
