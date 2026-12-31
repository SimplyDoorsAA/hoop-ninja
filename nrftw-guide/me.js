/* Wicked Guide, "My character" (#me): build a character, see what to do next, where each point goes, what to look for.
   Saved in S.heroes, S.hero and S.run. Facts are in me-data.js. town.js adds the crafting, town and Crucible pages. */
(function () {
  'use strict';
  var W = window.WG, M = window.NRFTW_ME, D = W.D, B = window.NRFTW_BUILDS, S = W.S, esc = W.esc, md = W.md;
  var ORD = [['h', 'Health'], ['st', 'Stamina'], ['s', 'Strength'], ['d', 'Dexterity'], ['i', 'Intelligence'], ['f', 'Faith'], ['fo', 'Focus'], ['l', 'Equip load']], NAME = {}, LONG = { s: 'strength', d: 'dexterity', i: 'intelligence', f: 'faith' };
  ORD.forEach(function (o) { NAME[o[0]] = o[1]; });
  var KINDS = M.kinds.filter(function (k) { return !/shield/.test(k.id); }), SHIELDS = M.kinds.filter(function (k) { return /shield/.test(k.id); }), MAXH = 6, MAXL = 60;
  var WEIGHT = { light: ['Light', 'A quick step you can chain. Carry a quarter of your load or less.'], medium: ['Medium', 'A normal roll. Carry half of your load or less.'], heavy: ['Heavy', 'A slow roll and thick armour. Carry three quarters or less.'] };
  var MOOD = { careful: ['Careful', 'More health, a little less damage'], even: ['Balanced', 'The middle road'], bold: ['Bold', 'More damage, a little less health'] };
  function kindOf(id) { return W.by(M.kinds, id); }
  B.weapons.forEach(function (w) { var a = arm(w.name); if (a && !a[2] && w.needs) { a[2] = {}; for (var k in LONG) if (w.needs[LONG[k]]) a[2][k] = w.needs[LONG[k]]; } });   /* the Gear page knows some needs this list does not */
  function many(k) { return k.id === 'dagger' ? 'Daggers and knives' : k.name === 'Staff' ? 'Staves' : /s$/.test(k.name) ? k.name : k.name + 's'; }
  function arm(n) { for (var i = 0; i < M.arms.length; i++) if (M.arms[i][0] === n) return M.arms[i]; return null; }

  /* ---- the saved characters ---- */
  var G = window.NRFTW_GEAR, MAXBAG = 60, MAXSETS = 4, WORN = ['h', 'a', 'g', 'l', 'r0', 'r1', 'r2'];
  function slotOf(k) { return /shield/.test(k) ? 's' : k === 'bow' ? 'b' : 'w'; }
  function obj(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
  function named(x, s) { return x && typeof x === 'object' && typeof x.n === 'string' && x.n.trim() ? G.clean(x, s, { n: x.n.trim().slice(0, 40) }) : null; }
  function gear(g) { var o = {}; g = obj(g); WORN.forEach(function (s) { var x = named(g[s], s.charAt(0)); if (x) o[s] = x; }); return o; }
  function piece(x) { /* one thing in the stash: a weapon has k and w, the rest have s and n */
    if (!x || typeof x !== 'object') return null; if (kindOf(x.k)) { var w = arm(x.w); return G.clean(x, slotOf(x.k), { k: x.k, w: w && w[1] === x.k ? x.w : '' }); }
    var y = /^[haglr]$/.test(x.s) ? named(x, x.s) : null; if (y) y.s = x.s; return y;
  }
  function setOf(x) { /* a saved set only points at pieces, it never holds copies. a: the hands, g: the rest */
    if (!x || typeof x !== 'object' || Array.isArray(x)) return null; var ok = function (i) { return /^p[a-z0-9]{1,16}$/.test(i); }, a = (Array.isArray(x.a) ? x.a : []).filter(ok).slice(0, 3), g = {}; x.g = obj(x.g); WORN.forEach(function (s) { if (ok(x.g[s])) g[s] = x.g[s]; });
    return a.length || Object.keys(g).length ? { n: String(x.n || '').slice(0, 24), a: a, g: g } : null;
  }
  function once(h) { /* one mark, one piece */ var seen = {}; h.arms.concat(WORN.map(function (s) { return h.gear[s]; }), h.bag).forEach(function (x) { if (x && x.i) { if (seen[x.i]) delete x.i; else seen[x.i] = 1; } }); return h; }
  function clean(h) {
    if (!h || typeof h !== 'object' || Array.isArray(h)) return null; var a = (Array.isArray(h.arms) ? h.arms : []).filter(function (x) { return x && kindOf(x.k); }).slice(0, 3).map(function (x) { var w = arm(x.w); return G.clean(x, slotOf(x.k), { k: x.k, w: w && w[1] === x.k ? x.w : '' }); });
    if (!a.length) return null; var hand = a.findIndex(function (x) { return !/shield/.test(x.k); }); if (hand > 0) a.unshift(a.splice(hand, 1)[0]); else if (hand < 0) a = [{ k: 'straight-sword', w: '' }].concat(a).slice(0, 3);   /* the main hand always holds a weapon */ var st = {}; ORD.forEach(function (o) { var n = Math.round(+(h.stats || {})[o[0]]); st[o[0]] = n >= 10 && n <= 99 ? n : 10; });
    var lv = Math.round(+h.level), k = kindOf(a[0].k), dm = h.dmg; return once({ id: String(h.id || 'h' + Date.now()).slice(0, 40), name: String(h.name || '').slice(0, 24), level: lv >= 1 && lv <= MAXL ? lv : 1, arms: a, dmg: k.stats.indexOf(dm) >= 0 ? dm : k.stats[0], weight: WEIGHT[h.weight] ? h.weight : 'medium', mood: MOOD[h.mood] ? h.mood : 'even', stats: st, got: obj(h.got), want: obj(h.want), gear: gear(h.gear), bag: (Array.isArray(h.bag) ? h.bag : []).map(piece).filter(Boolean).slice(0, MAXBAG), sets: (Array.isArray(h.sets) ? h.sets : []).map(setOf).filter(Boolean).slice(0, MAXSETS), have: G.mats(h.have, 130), aim: G.aim(h.aim), tot: G.tot(h.tot), plus: { town: obj(h.plus).town ? 1 : 0, craft: obj(h.plus).craft ? 1 : 0 }, cls: W.by(window.NRFTW_CLASSES.list, h.cls) ? h.cls : '' });
  }
  function heroes() { if (!Array.isArray(S.heroes)) S.heroes = []; if (!heroes.ok || heroes.ok !== S.heroes) { S.heroes = S.heroes.map(clean).filter(Boolean).slice(0, MAXH); heroes.ok = S.heroes; } return S.heroes; }
  function me() { var l = heroes(); return W.by(l, S.hero) || l[0] || null; }
  function join(l) { return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]; }
  function low(n) { return n.charAt(0).toLowerCase() + n.slice(1); }
  function call(h) { return kindOf(h.arms[0].k).name.toLowerCase().replace(' or knife', ''); }
  function title(h) { return h.name || 'My ' + call(h); }
  function yours(h) { return h.name || 'your ' + call(h); }
  function store() { var h = me(); if (h) for (var k in LONG) S.stats[LONG[k]] = h.stats[k]; W.save(); }
  function make(o) { var l = heroes(); if (l.length >= MAXH) { W.toast('You already have ' + MAXH + ' characters. Delete one first.'); return null; } var h = clean(Object.assign({ id: 'h' + Date.now().toString(36) }, o)); l.push(h); S.hero = h.id; store(); return h; }
  W.heroStat = function (k, n) { var h = me(), s = Object.keys(LONG).filter(function (x) { return LONG[x] === k; })[0]; return h && s ? h.stats[s] = Math.max(10, Math.min(99, n || 10)) : n; };   /* the weapon list on the Gear page */

  /* ---- where the points go ----
     Targets above the starting 10, at levels 10, 20 and 30 (27, 57 and 87 points). dm = damage. Our own plan, built from three public ones. */
  var PLAN = {
    medium: [{ dm: 6, h: 10, st: 7, l: 4 }, { dm: 19, h: 16, st: 12, l: 6, fo: 4 }, { dm: 32, h: 20, st: 15, l: 10, fo: 10 }], heavy: [{ dm: 6, h: 10, st: 5, l: 6 }, { dm: 17, h: 16, st: 9, l: 13, fo: 2 }, { dm: 28, h: 20, st: 13, l: 20, fo: 6 }],
    light: [{ dm: 9, st: 10, h: 8 }, { dm: 21, st: 15, h: 14, fo: 5, l: 2 }, { dm: 32, st: 20, h: 20, fo: 10, l: 5 }], bow: [{ dm: 10, h: 7, st: 6, fo: 4 }, { dm: 22, h: 13, st: 11, fo: 11 }, { dm: 32, h: 18, st: 15, fo: 20, l: 2 }], magic: [{ dm: 9, h: 9, fo: 7, st: 2 }, { dm: 22, h: 14, fo: 14, st: 7 }, { dm: 32, h: 20, fo: 22, st: 10, l: 3 }] };
  function shape(h) { var k = h.arms[0].k; if (k === 'staff' || k === 'wand') return 'magic'; if (k === 'bow') return 'bow'; if (h.weight === 'heavy') return 'heavy'; if (h.weight === 'light' || /dagger|rapier|wakizashi/.test(k)) return h.weight === 'medium' && k !== 'dagger' && k !== 'double-daggers' ? 'medium' : 'light'; return 'medium'; }
  function need(it) { var w = arm(it.w); return it.o && it.o.n || w && w[2] || null; }   /* what you typed wins */
  function needs(h) { return need(h.arms[0]) || {}; }
  function split(h) { var n = Object.keys(needs(h)).filter(function (k) { return LONG[k]; }); return n.length > 1 ? n : [n[0] || h.dmg]; }
  function goals(h) { /* three rows of {stat: points above 10} */
    var nd = needs(h), sp = split(h), shift = { careful: -1, even: 0, bold: 1 }[h.mood];
    return PLAN[shape(h)].map(function (p, i) {
      var all = [27, 57, 87][i], t = {}, mv = shift * (i + 2), dm = p.dm + mv, rest = {}; ORD.forEach(function (o) { t[o[0]] = 0; if (p[o[0]]) rest[o[0]] = p[o[0]]; }); rest.h -= mv;
      sp.forEach(function (k, j) { t[k] = Math.floor(dm / sp.length) + (j < dm % sp.length ? 1 : 0); if (nd[k] && (i === 2 || nd[k] <= 16)) t[k] = Math.max(t[k], nd[k] - 10); });
      var d = sp.reduce(function (n, k) { return n + t[k]; }, 0), sum = Object.keys(rest).reduce(function (n, k) { return n + rest[k]; }, 0), left = Math.max(0, all - d), used = 0;
      Object.keys(rest).forEach(function (k) { t[k] = Math.floor(rest[k] / sum * left); used += t[k]; }); t.h += left - used; return t;
    });
  }
  function goalAt(g, lv, k) { var a = lv <= 10 ? [null, g[0], (lv - 1) / 9] : lv <= 20 ? [g[0], g[1], (lv - 10) / 10] : [g[1], g[2], (lv - 20) / 10], x = a[0] ? a[0][k] : 0; return x + (a[1][k] - x) * a[2]; }
  function pick(h, st, g, lv, third) { /* the best stat for one point. While a weapon's needs are unmet, one point in three still goes to health. */
    var nd = needs(h), low = Object.keys(nd).filter(function (k) { return nd[k] <= 16 && st[k] < nd[k]; }).sort(function (a, b) { return (nd[b] - st[b]) - (nd[a] - st[a]); }); if (low.length) return third && st.h < 20 ? 'h' : low[0];
    var best = 'h', top = -1e9; ORD.forEach(function (o) { var k = o[0], v = goalAt(g, lv, k) - (st[k] - 10); if (goalAt(g, lv, k) > 0 && v > top + 1e-9 && st[k] < 99) { top = v; best = k; } }); return best;
  }
  function spend(h, st, lv, n) { var g = goals(h), out = {}; for (var i = 0; i < n; i++) { var k = pick(h, st, g, lv, i % 3 === 2); st[k]++; out[k] = (out[k] || 0) + 1; } return out; }
  function spent(st) { return ORD.reduce(function (n, o) { return n + st[o[0]] - 10; }, 0); }
  function ahead(h, to, fresh) { /* one row a level: [level, points, stats after] */
    var st = {}, rows = [], from = fresh ? 1 : h.level; ORD.forEach(function (o) { st[o[0]] = fresh ? 10 : h.stats[o[0]]; });
    var open = fresh ? 0 : (h.level - 1) * 3 - spent(st); if (open > 0) spend(h, st, h.level, open); for (var lv = from + 1; lv <= to; lv++) { var p = spend(h, st, lv, 3); rows.push([lv, p, Object.assign({}, st)]); } return rows;
  }
  function short(st, nd) { return nd ? Object.keys(nd).filter(function (k) { return st[k] < nd[k]; }).map(function (k) { return [k, nd[k] - st[k]]; }) : []; }
  function missing(st, nd) { return short(st, nd).reduce(function (n, x) { return n + x[1]; }, 0); }
  function when(h, nd) { if (!missing(h.stats, nd)) return h.level; var r = ahead(h, MAXL).filter(function (x) { return !missing(x[2], nd); })[0]; return r ? r[0] : 0; }
  function words(p) { return ORD.filter(function (o) { return p[o[0]]; }).sort(function (a, b) { return p[b[0]] - p[a[0]]; }).map(function (o) { return '+' + p[o[0]] + ' ' + o[1]; }).join(', '); }
  function needText(nd) { return nd ? ORD.filter(function (o) { return nd[o[0]]; }).map(function (o) { return nd[o[0]] + ' ' + o[1]; }).join(' and ') : ''; }
  function gain(k, v) { return k === 'h' ? (v < 30 ? '+9 health' : '+8 health') : k === 'st' ? (v < 15 ? '+4 stamina' : v < 25 ? '+3 stamina' : '+2 stamina') : k === 'fo' ? (v < 16 ? 'about +17 focus' : 'about +10 focus') : k === 'l' ? (v < 50 ? '+10 load' : '+6 load') : 'about +4% to 5% damage'; }
  var WHY = { h: 'Every hit you survive is a second chance.', st: 'More swings and more rolls before you have to stop.', s: 'Damage for strength weapons, once you meet the weapon’s need.', d: 'Damage for dexterity weapons and bows.', i: 'Damage for intelligence weapons and most staves.', f: 'Damage for faith weapons.', fo: 'A bigger focus bar that fills faster. Runes cost focus.', l: 'Wear heavier things and keep the same roll.' };
  var EACH = { h: 'Each point gives 9 health up to 30, then 8.', st: 'Each point gives 4 stamina up to 15, 3 up to 25, then 2.', fo: 'Each point gives about 17 focus up to 16, then 10.', l: 'Each point lets you carry 10 more up to 50, then 6.' };
  function style(h) { var k = h.arms[0].k; return k === 'bow' ? 'bow' : k === 'staff' || k === 'wand' ? 'mage' : h.weight === 'heavy' && h.arms.some(function (a) { return /shield/.test(a.k); }) ? 'tank' : split(h).length > 1 && split(h).indexOf(h.dmg) >= 0 ? { s: 'strength', d: 'dexterity', i: 'mage', f: 'faith' }[h.dmg] : split(h).indexOf('f') >= 0 ? 'faith' : split(h).indexOf('i') >= 0 ? 'mage' : split(h).indexOf('s') >= 0 ? 'strength' : 'dexterity'; }

  /* ---- pictures of weapons: the class crests, one for each kind ---- */
  var ART = { mace: 'cleric', 'great-hammer': 'crusader', gauntlets: 'monk', hammer: 'paladin', bow: 'archer', 'great-club': 'barbarian', 'great-axe': 'berserker', axe: 'marauder', spear: 'dragoon', 'great-sword': 'knight', 'straight-sword': 'knight', halberd: 'sentinel', club: 'brute', 'curved-sword': 'cutthroat', rapier: 'fencer', 'curved-greatsword': 'warlord', dagger: 'assassin', scythe: 'harbinger', 'double-daggers': 'rogue', wakizashi: 'wraith', katana: 'wraith', staff: 'frost-mage', wand: 'frost-mage' }, TINT = { s: '#e59c6c', d: '#a5d08f', i: '#9cbbe4', f: '#ecc566' };
  function pic(k, c) { return W.crestFor(ART[k] || 'guardian', TINT[c || kindOf(k).stats[0]] || '#bcd2e8'); }

  W.meCard = function () { var h = me(), n = h && nextPoints(h); return h ? '<a class="mine mec" href="#me/steps">' + pic(h.arms[0].k, split(h)[0]) + '<span class="tx"><span>My character, level ' + h.level + '</span><b>' + esc(title(h)) + '</b><span>' + (n.now ? 'To place: ' + words(n.now) : n.next ? 'Next level: ' + words(n.next) : 'Every point is placed') + '</span></span></a>' : '<a class="mine mec" href="#me/pick">' + W.crestFor('knight', '#cbb8ff') + '<span class="tx"><b>Make your character</b><span>Pick a class, then follow it one level at a time.</span></span></a>'; };

  /* ---- shared bits ---- */
  var SUBS = [ // address, name, short name on a phone, drawing. The first four are always in reach, the rest sit behind More on a phone
    ['me', 'Workbench', 'Gear', 'M3 7h12c0 3 2 4 6 4-1 3-4 4-7 4l1 4H7l2-4c-4 0-6-3-6-8z'], ['me/steps', 'Level by level', 'Levels', 'M12 3l7 7h-4v5H9v-5H5zM8 20h8'], ['me/sets', 'Compare sets', 'Compare', 'M12 4v16M7 20h10M4 8h16M4 8l-2 6h5zM20 8l-3 6h5z'], ['me/list', 'Shopping list', 'Shopping', 'M4 8h16l-2 12H6zM8 8a4 4 0 0 1 8 0M9 13l2 2 4-4'],
    ['me/points', 'Place points', '', 'M5 7h14M5 12h14M5 17h14M9 5v4M15 10v4M8 15v4'], ['me/goal', 'Target gear', '', 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7.500a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9zM12 12h.1'], ['me/quick', 'Add gear fast', '', 'M13 3L5 13h6l-1 8 8-10h-6z'], ['me/now', 'Make it now', '', 'M5 10h14l-2 9H7zM9 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4'], ['me/gear', 'What to look for', '', 'M10.500 4a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13zM15.500 15.500L21 21'], ['me/when', 'When to upgrade', '', 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7v5l3 2'], ['me/craft', 'Crafting', '', 'M4 6h10v5H4zM9 11v10M14 7c3 0 5 1 6 4'], ['me/town', 'Sacrament', '', 'M4 21V10l8-6 8 6v11zM10 21v-6h4v6'], ['me/crucible', 'The Crucible', '', 'M12 3c2 5 6 7 6 12a6 6 0 0 1-12 0c0-3 2-4 3-7 1 1 1 2 2 3 1-3 1-5 1-8z'], ['me/share', 'Share a picture', '', 'M12 3v12M8 7l4-4 4 4M5 12v8h14v-8'], ['me/you', 'Character', '', 'M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM4 21c0-5 3-7 8-7s8 2 8 7'], ['gear/all', 'Builds and weapons', '', 'M5 4h9l5 5v11H5zM9 12h7M9 16h7']];
  var open = 0;
  function nav(at) { /* at: the part after me/, or null when none of them is open */
    at = at === null ? '' : at ? 'me/' + at : 'me'; var far = SUBS.slice(4).filter(function (s) { return s[0] === at; })[0];
    return '<nav class="menav' + (open ? ' open' : '') + '" aria-label="My character">' + SUBS.map(function (s, i) { return (i === 4 ? '<button type="button" class="mm' + (far ? ' cur' : '') + '" data-mm aria-expanded="' + !!open + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.1M12 12h.1M19 12h.1"/></svg><span>Tools</span></button>' : '') + '<a class="' + (i < 4 ? 'nr' : 'fr') + '" href="#' + s[0] + '"' + (s[0] === at ? ' aria-current="page"' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + s[3] + '"/></svg><span' + (s[2] ? ' class="lg">' + s[1] + '</span><span class="sh">' + s[2] : '>' + s[1]) + '</span></a>'; }).join('') + (W.stayBtn ? W.stayBtn('fr') : '') + '</nav>' + (W.from === 'more' && far ? '<p class="upm"><a href="#more">Back to More</a></p>' : '');
  }
  function shutNav() { open = 0; }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-mm]'), n = W.view.querySelector('.menav'); if (b) { open = !open; n.classList.toggle('open', open); b.setAttribute('aria-expanded', !!open); } else if (open && (!e.target.closest('.menav') || e.target.closest('.menav a'))) { open = 0; if (n) { n.classList.remove('open'); n.querySelector('[data-mm]').setAttribute('aria-expanded', false); } } });
  document.addEventListener('focusin', function (e) { var n = open && W.view.querySelector('.menav'); if (n && W.view.contains(e.target) && !n.contains(e.target)) { open = 0; n.classList.remove('open'); n.querySelector('[data-mm]').setAttribute('aria-expanded', false); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) { var b = W.view.querySelector('[data-mm]'); if (b) { b.click(); b.focus({ preventScroll: true }); } } });
  window.addEventListener('hashchange', shutNav, true);
  function head(h, at, t, under) { return '<div class="page">' + nav(at) + '<h1>' + esc(t) + '</h1>' + (under ? '<p class="lead">' + under + '</p>' : '') + (h ? '<a class="mine slim' + (heroes().length < 2 ? ' solo' : '') + '" href="#me">' + pic(h.arms[0].k, split(h)[0]) + '<span class="tx"><span>Made for</span><b>' + esc(title(h)) + '</b><span>Level ' + h.level + ', ' + esc(kindOf(h.arms[0].k).name.toLowerCase()) + '</span></span></a>' : '<p><a class="btn main" href="#me/pick">Make a character</a></p><p class="small">Then this page fits your weapon.</p>'); }
  function tickRow(h, id, html) { return '<li><label><input type="checkbox" data-own="' + esc(id) + '"' + (h.got[id] ? ' checked' : '') + '><span class="t">' + html + '</span></label>' + (/^[wr]-/.test(id) && !h.got[id] ? '<button type="button" class="star" data-b="want:' + esc(id) + '" aria-pressed="' + !!h.want[id] + '"><span class="vh">Hunt for it</span></button>' : '') + '</li>'; }
  function seg(f, o, v) { return '<div class="seg" role="group" aria-label="' + ({ weight: 'Weight', mood: 'Mood' }[f] || f) + '">' + Object.keys(o).map(function (k) { return '<button type="button" data-me="' + f + ':' + k + '" aria-pressed="' + (v === k) + '"><b>' + o[k][0] + '</b><span>' + o[k][1] + '</span></button>'; }).join('') + '</div>'; }

  /* ---- make a character ---- */
  var IDEAS = [ // name, line, kind, weapon, damage stat, weight, mood, second kind, second weapon
    ['Plain and strong', 'One huge sword and few surprises.', 'great-sword', 'Claymore', 's', 'medium', 'even', 'bow'], ['Shield wall', 'Block first, answer after.', 'straight-sword', 'Blood-Rusted Sword', 's', 'heavy', 'careful', 'shield-great'], ['Healing mace', 'Faith, a mace and a steady hand.', 'mace', 'Cleric’s Mace', 'f', 'medium', 'careful', 'shield-medium'], ['Two-stat hammer', 'Strength and faith in one slow blow.', 'great-hammer', 'Weeping Earth', 's', 'heavy', 'even', ''],
    ['Staff caster', 'Magic from the back row.', 'staff', 'Gnarled Staff', 'i', 'light', 'even', 'straight-sword'], ['Bow and blade', 'Shoot first, stab what arrives.', 'bow', '', 'd', 'light', 'even', 'rapier'], ['Quick daggers', 'Get behind it and never stop.', 'double-daggers', '', 'd', 'light', 'bold', ''], ['Long reach', 'Poke from further than they can.', 'halberd', 'Regal Cleft', 's', 'medium', 'even', ''], ['Spear and shield', 'Safe pokes from behind a shield.', 'spear', 'Assegai', 'd', 'medium', 'careful', 'shield-medium'],
    ['Wide curve', 'A two-stat curved blade that sweeps groups.', 'curved-greatsword', 'Divine Scimitar', 'f', 'medium', 'even', ''], ['Reaper', 'Dexterity and faith on a long scythe.', 'scythe', 'Scythe of Wretches', 'd', 'medium', 'bold', ''], ['Bare fists', 'Gauntlets, up close, no waiting.', 'gauntlets', '', 'd', 'light', 'bold', ''], ['Axe and rage', 'A great axe and very little patience.', 'great-axe', 'Bandit’s Cleaver', 's', 'medium', 'bold', ''], ['Duelist', 'One rapier and good timing.', 'rapier', '', 'd', 'light', 'even', 'shield-small']]
    .filter(function (x) { return kindOf(x[2]); }).map(function (x) { var w = arm(x[3]); return { name: x[0], line: x[1], arms: [{ k: x[2], w: w && w[1] === x[2] ? x[3] : '' }].concat(x[7] && kindOf(x[7]) ? [{ k: x[7], w: '' }] : []), dmg: x[4], weight: x[5], mood: x[6] }; });
  var kf = 'all';
  function maker() {
    var f = { all: 'All', s: 'Strength', d: 'Dexterity', i: 'Intelligence', f: 'Faith' }, l = KINDS.filter(function (k) { return kf === 'all' || k.stats.indexOf(kf) >= 0; });
    return '<div class="page"><a class="up" href="#gear">Gear</a><h1>Make your character</h1><p class="lead">Pick the weapon you like to fight with. Next I ask your level and your last boss. You can change everything later.</p><p><a class="btn main" href="#me/pick">Pick a class instead</a></p>' + (heroes().length ? '<p><a class="btn" href="#me">Back to ' + esc(title(me())) + '</a></p>' : '') +
      '<div class="chips" role="group" aria-label="Show weapons for">' + Object.keys(f).map(function (k) { return '<button type="button" data-kf="' + k + '" aria-pressed="' + (kf === k) + '">' + f[k] + '</button>'; }).join('') + '</div><div class="wkinds">' + l.map(function (k) { return '<button type="button" class="kd" data-me="kind:' + k.id + '">' + pic(k.id, kf === 'all' ? '' : kf) + '<b>' + esc(k.name) + '</b><span>' + k.stats.slice(0, 2).map(function (s) { return NAME[s]; }).join(' or ') + ', ' + (k.hands === 2 ? 'two hands' : 'one hand') + '</span><span class="ln">' + esc(k.feel) + '</span></button>'; }).join('') + '</div>' +
      '<h2>Or start from an idea</h2><p class="lead">These are our own mixes. Next I ask your level and your gear.</p><div class="ideas">' + IDEAS.map(function (x, i) { return '<button type="button" class="kd" data-me="idea:' + i + '">' + pic(x.arms[0].k, x.dmg) + '<b>' + esc(x.name) + '</b><span>' + x.arms.map(function (a) { return kindOf(a.k).name; }).join(' and ') + '</span><span class="ln">' + esc(x.line) + '</span></button>'; }).join('') + '</div><p>Following one of the 24 test classes? Open <a href="#classes">the class list</a>, pick yours, and tap “Follow this class level by level”.</p></div>';
  }

  /* ---- what to do next ---- */
  function nextPoints(h) {
    var open = (h.level - 1) * 3 - spent(h.stats), st = Object.assign({}, h.stats), p = open > 0 ? spend(h, st, h.level, open) : null, q = h.level < MAXL ? spend(h, Object.assign({}, st), h.level + 1, 3) : null;
    return { open: open, now: p, next: q };
  }
  function pointsCard(h) {
    var n = nextPoints(h), g = n.now || n.next; if (!g) return '<section class="lvl" id="lvl"><p class="lab">Level ' + MAXL + '</p><p>This plan stops here, and every point is placed.</p><a class="btn" href="#me/points">See the whole plan</a></section>';
    return '<section class="lvl" id="lvl"><p class="lab">' + (n.now ? 'You have ' + n.open + (n.open === 1 ? ' point' : ' points') + ' to place' : 'Your next level') + '</p><ul class="pts">' + ORD.filter(function (o) { return g[o[0]]; }).map(function (o) { return '<li class="p-' + o[0] + '"><b>+' + g[o[0]] + '</b> <span>' + o[1] + '</span><small>' + gain(o[0], h.stats[o[0]]) + ' each</small></li>'; }).join('') + '</ul><button type="button" class="btn main" data-me="' + (n.now ? 'place' : 'up') + '">' + (n.now ? 'I placed these' : 'I reached level ' + (h.level + 1) + ', add these') + '</button> <a class="btn" href="#me/points">Choose them yourself</a>' +
      (n.open < 0 ? '<p class="small">These stats add up to ' + -n.open + (n.open === -1 ? ' more point than' : ' more points than') + ' level ' + h.level + ' gives. Check the level below.</p>' : '') + '</section>';
  }
  function place(t) { return /^(A|The|Enemies|Drop|Reported|Fixed|Side|Around|Craft)\b/.test(t) ? low(t) : t; }   /* names keep their capital */
  function weaponCard(h) {
    var w = arm(h.arms[0].w), k = kindOf(h.arms[0].k); if (!w) { var can = M.arms.filter(function (x) { return x[1] === k.id && x[2] && x[2][h.dmg]; }).sort(function (a, b) { return missing(h.stats, a[2]) - missing(h.stats, b[2]); })[0]; return ['Choose your weapon', can ? (missing(h.stats, can[2]) ? 'Nearest for you: ' : 'You can already hold ') + can[0] + ' (needs ' + needText(can[2]) + ').' + (can[3] ? ' Where: ' + place(can[3]) + '.' : '') : 'Pick the one you carry, and the plan will aim for what it needs.', 'me/slot-w0', 'Pick it on the workbench']; }
    var nd = need(h.arms[0]), m = short(h.stats, nd), lv = m.length ? when(h, nd) : 0, own = h.got['w-' + sid(w[0])], at = w[3] ? ' Where: ' + place(w[3]) + '.' : ' We know no sure place for it.';
    return !nd ? ['Use your ' + w[0], 'We found no stat needs for it. Check the card in the game.', 'me/gear', 'What to look for next'] : m.length ? ['Grow into ' + w[0], 'You are short ' + m.map(function (x) { return x[1] + ' ' + NAME[x[0]]; }).join(' and ') + '.' + at + ' ' + (lv ? 'The plan gets you there at level ' + lv + '.' : '') + ' Until then, use a weapon you can hold.', 'me/gear', 'What you can hold now'] : own ? ['Upgrade your ' + w[0], 'You meet every need. Take it to Fillmore before you look for another weapon.', 'me/slot-w0', 'Open it on the workbench'] : [(/Fillmore/.test(at) && !S.done['sac1-fillmore'] ? 'Later: get your ' : 'Get your ') + w[0], 'Your stats can hold it.' + at, 'me/gear', 'Tick it when you have it'];
  }
  function doNext(h) {
    var l = [], s = W.weave.next(), t = W.nextTown && W.nextTown(h), c = W.nextCraft && W.nextCraft(h); if (s) l.unshift(['Story: ' + s[0].title, s[1][1], 'path/' + s[0].id + '/' + s[1][0], 'See the route']);
    if (c) l.push(['Craft: ' + c[1], c[2], 'me/craft', 'Crafting plan']); if (t) l.push(['Build: ' + t.name, t.why, 'me/town', 'Town plan']);
    var cr = D.path.filter(function (x) { return x.id === 'cruc'; })[0]; if (cr && W.isDone(cr)) l.push(['Run the Crucible', 'Bring your build. The Echo helper ranks what you are offered.', 'me/crucible', 'Open the helper']);
    return '<ol class="next">' + l.map(function (x) { return '<li><h3>' + esc(x[0]) + '</h3><p>' + md(x[1]) + '</p><a href="#' + x[2] + '">' + esc(x[3]) + '</a></li>'; }).join('') + '</ol>';
  }
  function who() { var h = me(); return (heroes().length > 1 ? '<div class="who"><span>Playing as</span><div class="chips" role="group" aria-label="Your characters">' + heroes().map(function (x) { return '<button type="button" data-me="use:' + x.id + '" aria-pressed="' + (x === h) + '">' + esc(title(x)) + '</button>'; }).join('') + '</div></div>' : ''); }
  function now(h) {
    var k = kindOf(h.arms[0].k), sp = split(h);
    return head(h, 'you', 'Your character', 'Copy your numbers from the game, and say how you like to fight. The advice follows.') +
      who() +
      '<section id="mystats"><h2>Your level and stats</h2><div class="stats"><div class="fld">Level<span class="stp"><button type="button" data-me="level:-1" aria-label="Lower level">−</button><input data-hs="level" aria-label="Level" inputmode="numeric" maxlength="2" value="' + h.level + '"><button type="button" data-me="level:1" aria-label="Higher level">+</button></span></div>' + ORD.map(function (o) { return '<div class="fld">' + o[1] + '<span class="stp"><button type="button" data-me="stat:' + o[0] + ':-1" aria-label="Less ' + o[1] + '">−</button><input data-hs="' + o[0] + '" aria-label="' + o[1] + '" inputmode="numeric" maxlength="2" value="' + h.stats[o[0]] + '"><button type="button" data-me="stat:' + o[0] + ':1" aria-label="More ' + o[1] + '">+</button></span></div>'; }).join('') + '</div></section>' +
      (k.stats.length > 1 && !Object.keys(needs(h)).length ? '<h3>Damage stat</h3><div class="chips" role="group" aria-label="Damage stat">' + k.stats.map(function (s) { return '<button type="button" data-me="dmg:' + s + '" aria-pressed="' + (h.dmg === s) + '">' + NAME[s] + '</button>'; }).join('') + '</div><p class="small">Look at the letters on your weapon’s card. The best letter is the stat to raise.</p>' : '') +
      '<h2>How you want to fight</h2>' + seg('weight', WEIGHT, h.weight) + seg('mood', MOOD, h.mood) +
      '<h2>Fighting with ' + many(k).toLowerCase() + '</h2><p class="lead">' + esc(k.feel) + '</p><ol class="loop">' + k.how.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol><div class="pair">' + W.box('tip', 'Good at', W.list(k.good)) + W.box('warnbox', 'Bad at', W.list(k.bad)) + '</div>' +
      '<h2>This character</h2><label class="add">Name<input data-hs="name" maxlength="24" value="' + esc(h.name) + '" placeholder="' + esc(title(h)) + '" autocomplete="off"></label><div class="row"><a class="btn" href="#me/new">Make another character</a><button type="button" class="btn warn" data-me="delete">Delete this character</button></div><p class="small">Saved on this device only. The fighting advice is our own. The facts come from fan sites, so check your card in the game.</p></div>';
  }

  /* ---- the points page ---- */
  function planTable(h, name) { var r = ahead(h, 30, 1), use = ORD.filter(function (o) { return r[28][2][o[0]] > 10; }); return W.table({ name: name || 'Points by level', head: ['Level'].concat(use.map(function (o) { return o[1]; })), rows: [5, 10, 15, 20, 25, 30].map(function (l) { return [String(l)].concat(use.map(function (o) { return String(r[l - 2][2][o[0]]); })); }) }); }
  function bars(h) { var r = ahead(h, 30, 1)[28][2], a = ORD.filter(function (o) { return r[o[0]] > 10; }).sort(function (x, y) { return r[y[0]] - r[x[0]]; }); return '<ul class="bars">' + a.map(function (o) { return '<li><span>' + o[1] + '</span><i class="p-' + o[0] + '" style="--w:' + r[o[0]] / 60 * 100 + '%"></i><b>' + r[o[0]] + '</b></li>'; }).join('') + '</ul>'; }
  function pointsMore(h) {
    var out = '<h2>Good to know</h2><div class="list">' + (h ? W.fold('p-plan', 'The whole plan, every five levels', 'For a fresh start, or when you move your points', planTable(h)) : '');
    return out + W.fold('p-stats', 'What each stat does', 'And how much a point gives', '<ul class="kv">' + ORD.map(function (o) { return '<li><b>' + o[1] + '</b><p>' + WHY[o[0]] + ' ' + (EACH[o[0]] || 'Each point adds about 4% to 5% of the weapon’s base damage.') + '</p></li>'; }).join('') + '</ul>') +
      W.fold('p-kinds', 'Every weapon, side by side', 'Stats at level 20', '<p>Each at its usual weight, for its first damage stat.</p>' + W.table({ name: 'Stats at level 20 by weapon', head: ['Weapon', 'Damage stat', 'Health', 'Stamina', 'Focus', 'Equip load'], rows: KINDS.map(function (k) { var x = clean({ arms: [{ k: k.id }], weight: /^great|curved-great/.test(k.id) ? 'heavy' : /dagger|bow|staff|wand|rapier/.test(k.id) ? 'light' : 'medium' }), r = ahead(x, 20, 1)[18][2]; return [k.name, NAME[x.dmg] + ' ' + r[x.dmg], '' + r.h, '' + r.st, '' + r.fo, '' + r.l]; }) })) + W.fold('p-class', 'By class', 'For the Steam class test', '<p>In the class test there are no strength or stamina points. Cerim Cores do that job. Each class page shows both plans.</p><div class="picks">' + window.NRFTW_CLASSES.list.map(function (c) { return '<a class="pk" href="#classes/' + c.id + '">' + W.crestFor(c.id) + '<span>' + esc(c.name) + '</span></a>'; }).join('') + '</div>') + '</div>' +
      W.box('tip', 'Three rules that always work', W.list(['Meet what your weapon needs first. A weapon you can’t hold does you no good.', 'Then health. Reach about 25 to 30 before you chase big damage.', 'With a two-stat weapon, keep both stats level.'])) +
      W.box('warnbox', 'If you got it wrong', '<p>Buy <b>Iron Corpus</b> from the Seneschal for 20 Gloamseed. The statue in the Atrium then moves points for Fallen Embers. Most guides say one point for each Ember, and one says up to 10. Try one first.</p>') +
      '<p class="small">The numbers for each point come from one fan calculator. The plans are ours, built from three public ones. The level cap is not known, so the tables stop at level 30.</p></div>';
  }

  /* ---- what to look for ---- */
  var CLOTH = { light: ['cloth', 'leather'], medium: ['leather', 'mesh'], heavy: ['plate', 'mesh'] };
  function sid(n) { return n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function weaponRows(h, k) {
    var l = M.arms.filter(function (x) { return x[1] === k; }).map(function (x) { return [x, x[2] ? missing(h.stats, x[2]) : 999]; }).sort(function (a, b) { return a[1] - b[1]; }), n = l.filter(function (x) { return x[1] < 999; });
    function row(x) { var w = x[0]; return tickRow(h, 'w-' + sid(w[0]), '<b>' + esc(w[0]) + '</b>' + (w[5] ? ' <span class="opt">Unique</span>' : '') + (w[2] ? ' <span class="can ' + (x[1] ? 'no' : 'yes') + '">' + (x[1] ? 'Needs ' + needText(w[2]) : 'You can hold this') + '</span>' : '') + (w[3] ? '<br><span class="small">' + esc(w[3]) + '</span>' : '')); }
    return (n.length ? '<ul class="steps two">' + n.map(row).join('') + '</ul>' : '<p>Nobody has written down stat needs for these yet.</p>') + (l.length > n.length ? W.fold('o-' + k, (l.length - n.length) + ' more', 'Stat needs not written down', '<ul class="steps two">' + l.slice(n.length).map(row).join('') + '</ul>') : '');
  }
  function hand(main) { return main === 'bow' ? 'Bow' : main === 'staff' || main === 'wand' ? 'Wand and staff' : main === 'gauntlets' ? 'Gauntlets' : main === 'double-daggers' ? 'Double daggers' : kindOf(main).hands === 2 ? 'Two-handed' : 'One-handed'; }
  function look(h) {
    if (!h) return head(h, 'gear', 'What to look for', '') + '<p><a class="btn main" href="#me">Make a character first</a></p></div>';
    var st = style(h), L = M.look[st], done = {}, main = h.arms[0].k, on = hand(main);
    var rn = M.runes.filter(function (r) { return r[1] === on; }), sp = split(h), good = rn.filter(function (r) { return sp.some(function (s) { return r[4].indexOf(s) >= 0; }); }), top = good.length ? good : rn, off = rn.filter(function (r) { return top.indexOf(r) < 0; }).concat(M.runes.filter(function (r) { return r[1] === 'Any weapon' || r[1] === 'Utility'; }));
    var gems = L.gems.map(function (n) { return M.gems.filter(function (g) { return g[0] === n; })[0]; }).filter(Boolean), ar = CLOTH[h.weight], sets = M.armour.filter(function (a) { return ar.indexOf(a[1]) >= 0; }), told = sets.filter(function (a) { return a[2] || a[3]; });
    function rune(r) { return '<li class="wpic">' + W.pics.rune(r[0]) + '<b>' + esc(r[0]) + '</b><span>' + window.NRFTW_FACTS.runeCost(r).replace(/\. $/, '') + '</span><p>' + esc(r[2]) + '</p></li>'; }
    return head(h, 'gear', 'What to look for', 'Tick what you have. The list follows your stats, so come back after you level.') + '<p class="small">The needs are the lowest we found. A better copy of the same weapon can ask for more, so check its card.</p>' +
      h.arms.filter(function (a) { return done[a.k] ? 0 : (done[a.k] = 1); }).map(function (a) { return '<h2>' + many(kindOf(a.k)) + '</h2>' + weaponRows(h, a.k); }).join('') +
      '<h2>Effects worth keeping</h2><p class="lead">When a blue or purple item drops, look for these words first.</p><ol class="look">' + L.enchant.map(function (x) { return '<li>' + W.pics.line(x) + esc(x) + '</li>'; }).join('') + '</ol><p class="small">Effects come in groups, and one item can’t hold two from the same group.</p>' +
      '<div class="pair"><section><h2>Gems</h2><ul class="kv">' + gems.map(function (g) { return '<li class="wpic">' + W.pics.gem(g[0]) + '<b>' + esc(g[0]) + '</b><p>' + [['Weapon', g[1]], ['Shield', g[2]], ['Armour', g[3]], ['Gloves', g[4]], ['Legs', g[5]]].filter(function (x) { return x[1]; }).map(function (x) { return x[0] + ': ' + esc(x[1]); }).join(' ') + '</p></li>'; }).join('') + '</ul></section><section><h2>Rings</h2><ul class="steps">' + L.rings.map(function (n) { var r = M.rings.filter(function (x) { return x[0] === n; })[0]; return r ? tickRow(h, 'r-' + sid(n), '<b>' + esc(n) + '</b> ' + esc(r[1]) + (r[2] ? ' <span class="small">' + esc(r[2]) + '</span>' : '')) : ''; }).join('') + '</ul></section></div>' +
      '<h2>Runes for your ' + esc(many(kindOf(main)).toLowerCase()) + '</h2><ul class="kv two">' + top.slice(0, 12).map(rune).join('') + '</ul>' + (top.length > 12 || off.length ? W.fold('o-runes', (top.length - Math.min(12, top.length) + off.length) + ' more runes', 'These fit too, or fit any weapon', '<ul class="kv">' + top.slice(12).concat(off).map(rune).join('') + '</ul>') : '') +
      '<h2>Armour for ' + WEIGHT[h.weight][0].toLowerCase() + ' gear</h2><p class="lead">Look for ' + ar.join(' or ') + '. ' + WEIGHT[h.weight][1] + '</p><ul class="kv two">' + told.map(function (a) { return '<li><b>' + esc(a[0]) + '</b><span>' + a[1] + '</span><p>' + esc([a[2], a[3]].filter(Boolean).join(' ')) + '</p></li>'; }).join('') + '</ul>' + W.fold('o-arm', (sets.length - told.length) + ' more sets', 'Nothing more is written down about them', '<p>' + sets.filter(function (a) { return told.indexOf(a) < 0; }).map(function (a) { return esc(a[0]); }).join(', ') + '.</p>') + '<p class="small">Which gems, rings and effects suit you is our own advice. Most drops are random.</p></div>';
  }

  function one(h, id) { /* one weapon, opened from the search */
    var w = M.arms.filter(function (x) { return sid(x[0]) === id; })[0], k = w && kindOf(w[1]); if (!w) return h ? W.bench(h, '') : maker(); var m = h && w[2] ? short(h.stats, w[2]) : [];
    return '<div class="page"><a class="up" href="#gear">Gear</a><div class="onew">' + pic(w[1]) + '<div><h1>' + esc(w[0]) + '</h1><p class="lead">' + esc(k.name) + (w[5] ? ', unique' : '') + '. ' + esc(k.feel) + '</p></div></div>' + W.dl([['Needs', w[2] ? needText(w[2]) : 'Not written down'], w[6] ? ['Grows with', join(w[6].split('').map(function (k) { return NAME[k].charAt(0).toUpperCase() + NAME[k].slice(1); }))] : ['', null], ['Where', w[3] || 'Nobody has written it down'], ['To craft it', w[4] ? 'At least ' + Object.keys(w[4]).map(function (x) { return w[4][x] + ' ' + x; }).join(', ') : null]]) +
      (h && w[2] ? '<p class="can ' + (m.length ? 'no' : 'yes') + '">' + esc(title(h)) + (m.length ? ' is short ' + m.map(function (x) { return x[1] + ' ' + NAME[x[0]]; }).join(' and ') + '.' : ' can hold this now.') + '</p>' : '') + (/shield/.test(k.id) ? '' : '<div class="row"><button type="button" class="btn main" data-me="arm:' + esc(id) + '">Make a character with it</button></div>') + '<p class="small">A higher level copy asks for more, and that never changes when you upgrade it. When you own one, open it and type its needs under Your numbers.</p></div>';
  }

  W.PAGES.me = function (id) { var h = me(); return id === 'steps' ? W.climbPage(h) : id === 'pick' ? W.pickPage(h) : id === 'points' ? W.levelPage(h) : id === 'you' && h ? now(h) : /^slot-/.test(id) && h ? W.bench(h, id.slice(5)) : id === 'gear' ? look(h) : id === 'sets' && h ? W.setsPage(h) : id === 'list' && h ? W.listPage(h) : id === 'now' ? W.nowPage(h) : id === 'goal' && h ? W.goalPage(h) : id === 'quick' && h ? W.quickPage(h) : id === 'ai' && h ? W.aiPage(h) : id === 'when' ? W.whenPage(h) : id === 'craft' ? W.craftPage(h) : id === 'town' ? W.townPage(h) : id === 'crucible' || /^echo-/.test(id) ? W.crucPage(h) : /^(mat|rec)-/.test(id) ? W.craftPage(h) : /^arm-/.test(id) ? one(h, id.slice(4)) : id === 'new' ? maker() : h ? W.bench(h, '') : W.pickPage(h); };
  W.ME = { forClass: forClass, coresFor: coresFor, clean: clean, weaponCard: weaponCard, pic: pic, shape: shape, goals: goals, goalAt: goalAt, spend: spend, nextPoints: nextPoints, pointsCard: pointsCard, doNext: doNext, short: short, when: when, gain: gain, heroes: heroes, who: who, nav: nav, call: call, many: many, slotOf: slotOf, pointsMore: pointsMore, WEIGHT: WEIGHT, LONG: LONG, MAXL: MAXL, MAXBAG: MAXBAG, MAXSETS: MAXSETS, WHY: WHY, EACH: EACH, hand: hand, CLOTH: CLOTH, focusOn: focusOn, join: join, me: me, style: style, split: split, head: head, title: title, yours: yours, tickRow: tickRow, sid: sid, arm: arm, kindOf: kindOf, missing: missing, needText: needText, NAME: NAME, need: need, ahead: ahead, clean: clean, make: make, planTable: planTable, words: words, store: store, spent: spent, KINDS: KINDS, ORD: ORD };

  /* ---- the classes: a live plan with the same weapon, and cores for the test ---- */
  var CL = { cleric: ['mace', 'Cleric’s Mace', 'f'], crusader: ['great-hammer', 'Weeping Earth', 's', 'heavy'], monk: ['gauntlets', '', 'd', 'light'], paladin: ['hammer', 'Climber’s Pick', 'f', 'heavy'], archer: ['bow', 'Lacquered Bow', 'd', 'light'], barbarian: ['great-club', 'Fetid Club', 's'], berserker: ['great-axe', 'Bandit’s Cleaver', 's'], marauder: ['axe', 'Ripper', 's'], dragoon: ['spear', 'Assegai', 'd'], guardian: ['straight-sword', 'Blood-Rusted Sword', 's', 'heavy', 'shield-great'], knight: ['great-sword', 'Claymore', 's', 'heavy'], sentinel: ['halberd', 'Regal Cleft', 's'], brute: ['club', 'Nail-Laden Club', 's'], cutthroat: ['curved-sword', 'Talwar', 'd'], fencer: ['rapier', '', 'd', 'light'], warlord: ['curved-greatsword', 'Divine Scimitar', 's'], assassin: ['dagger', 'Hunter’s Knife', 'd', 'light'], harbinger: ['scythe', 'Scythe of Wretches', 'd'], rogue: ['double-daggers', '', 'd', 'light'], wraith: ['wakizashi', '', 'd', 'light'] };
  function forClass(c) { var x = CL[c.id] || ['staff', 'Gnarled Staff', 'i', 'light'], w = arm(x[1]); return { name: c.name, cls: c.id, arms: [{ k: x[0], w: w && w[1] === x[0] ? x[1] : '' }].concat(x[4] ? [{ k: x[4] }] : []), dmg: x[2], weight: x[3] || 'medium' }; }
  var CORES = { // name, what, progress needed, cost
    guard: [['Vital Core', '+10% health', 0, 1], ['Enduring Core', '+10 stamina', 0, 1], ['Feather Core', '10 less weight', 1, 1], ['Mending Core', 'heals you slowly', 5, 1], ['Vigorous Core', '+20% health', 10, 2], ['Iron Core', '+20% armour', 20, 3]], hit: [['Enduring Core', '+10 stamina', 0, 1], ['Vital Core', '+10% health', 0, 1], ['Tireless Core', '+10% stamina recovery', 5, 1], ['Steady Breath Core', 'attacks and rolls cost 10% less stamina', 10, 2], ['Ferocious Core', 'attacks cost 15% less stamina', 15, 2], ['Brawler Core', '+20 stamina', 20, 3]], cast: [['Acuity Core', '+25 focus', 0, 1], ['Vital Core', '+10% health', 0, 1], ['Enlightened Core', '+20% focus over time', 1, 1], ['Lucent Core', '+50 focus', 10, 2], ['Clear Mind Core', 'runes cost 5% less focus', 15, 2], ['Channeler Core', '+50 focus', 20, 3]] };
  function coresFor(c) { var h = forClass(c); return CORES[c.element && /staff/i.test(c.weapon) || h.arms[0].k === 'bow' ? 'cast' : h.weight === 'heavy' || /heal|tank|shield/i.test(c.role) ? 'guard' : 'hit']; }
  W.classPoints = function (c) {
    var h = clean(forClass(c)), r = coresFor(c);
    return '<section id="cpoints"><h2>Where to put points</h2><div class="pair"><div><h3>In the class test</h3><p>There are no strength or stamina points here. You wear Cerim Cores instead. Every level after the first gives one core point, with a few extra at level 30.</p><ul class="kv">' + r.map(function (x) { return '<li><b>' + esc(x[0]) + '</b><span>takes ' + x[3] + ' of your room' + (x[2] ? ', opens at core progress ' + x[2] : ', open from the start') + '</span><p>' + esc(x[1].charAt(0).toUpperCase() + x[1].slice(1)) + '.</p></li>'; }).join('') + '</ul><p class="small">You start with 3 slots and room for 3. Both grow as you buy cores. By level 30 expect 5 or 6 slots and room for 8 or 9. Going over makes you take more damage. You can swap cores for free at a Whisper. The choice for this class is ours, and the numbers come from one fan site.</p></div>' +
      '<div><h3>In the live game, with the same weapon</h3><p>Here you do place points, three a level.' + (h.arms[0].w ? ' This plan aims for ' + esc(h.arms[0].w) + ', which needs ' + needText(arm(h.arms[0].w)[2]) + '.' : '') + '</p>' + planTable(h, c.name + ' points by level') + '<button type="button" class="btn main" data-me="class:' + c.id + '">Follow this class level by level</button></div></div></section>';
  };
  W.buildHero = function (b) { return '<button type="button" class="btn" data-me="build:' + b.id + '">Make a character from this</button>'; };
  var BH = { strength: ['great-sword', 'Claymore', 's', 'medium'], faithtank: ['mace', 'Cleric’s Mace', 'f', 'heavy', 'shield-medium'], icemage: ['staff', 'Gnarled Staff', 'i', 'light'], archer: ['bow', '', 'd', 'light', 'rapier'], quickblade: ['katana', 'Wind of Death', 'd', 'light', 'double-daggers'], battlemage: ['hammer', 'Climber’s Pick', 'i', 'medium'] };


  /* ---- taps ---- */
  function act(a) {
    var h = me(), k = a[0], v = a[1], old = h && JSON.stringify(h), msg = '', id = h && h.id, aft = '', back = function () { /* puts back only what this tap changed, never what came after it */
      var n = W.by(heroes(), id), o = JSON.parse(old), x = JSON.parse(aft); if (!n) { W.toast('That character is gone, so there is nothing to undo.'); return; }
      ['level', 'dmg', 'arms'].forEach(function (f) { if (JSON.stringify(o[f]) !== JSON.stringify(x[f])) n[f] = o[f]; }); for (var q in o.stats) if (o.stats[q] !== x.stats[q]) n.stats[q] = o.stats[q]; store(); W.redraw(); focusOn('[data-me="' + a.join(':') + '"]'); };
    if (k === 'kind' || k === 'idea' || k === 'class' || k === 'build' || k === 'arm') {
      W.setupDrop(); W.setupWas = heroes().length ? S.hero : ''; var o, ty = heroes().length ? {} : typed(); if (k === 'kind') { var q = kindOf(v); o = { arms: [{ k: v }], dmg: kf !== 'all' && q.stats.indexOf(kf) >= 0 ? kf : q.stats[0], weight: /^great|curved-great|halberd/.test(v) ? 'medium' : /dagger|bow|staff|wand|rapier|gauntlets/.test(v) ? 'light' : 'medium' }; }
      else if (k === 'arm') { var aw = M.arms.filter(function (x) { return sid(x[0]) === v; })[0]; o = { arms: [{ k: aw[1], w: aw[0] }], dmg: Object.keys(aw[2] || {})[0], weight: /dagger|bow|staff|wand|rapier|gauntlets/.test(aw[1]) ? 'light' : 'medium' }; }
      else if (k === 'idea') o = Object.assign({}, IDEAS[+v]); else if (k === 'class') o = forClass(W.by(window.NRFTW_CLASSES.list, v)); else { var b = BH[v]; o = { name: W.by(window.NRFTW_BUILDS.builds, v).name, arms: [{ k: b[0], w: b[1] }].concat(b[4] ? [{ k: b[4] }] : []), dmg: b[2], weight: b[3] }; }
      if (ty.any) { o.stats = ty.st; o.level = ty.level; } var n = make(o); if (n) W.setup(n, 1); return;
    }
    if (!h) return;
    if (k === 'up' || k === 'place') { var p = nextPoints(h), g = k === 'up' ? p.next : p.now; if (!g || k === 'up' && h.level >= MAXL) return; if (k === 'up') h.level++; for (var s in g) h.stats[s] = Math.min(99, h.stats[s] + g[s]); aft = JSON.stringify(h); store(); W.redraw(); W.toast((k === 'up' ? 'Level ' + h.level + '. ' : '') + words(g) + '.', back); (W.$('lvl') ? W.$('lvl').querySelector('button,a') : W.view.querySelector('.peek .btn') || W.view).focus({ preventScroll: true }); return; }
    if (k === 'level') h.level = Math.max(1, Math.min(MAXL, h.level + +v)); else if (k === 'stat') h.stats[v] = Math.max(10, Math.min(99, h.stats[v] + +a[2])); else if (k === 'weight' || k === 'mood' || k === 'dmg') h[k] = v; else if (k === 'use') S.hero = v;
    else if (k === 'delete') { var gone = JSON.stringify(h), i = S.heroes.indexOf(h); S.heroes.splice(i, 1); S.hero = S.heroes[0] ? S.heroes[0].id : ''; store(); W.go('me'); W.redraw(); W.toast(title(h) + ' deleted.', function () { if (heroes().length >= MAXH) { W.toast('You have ' + MAXH + ' characters again, so there is no room to bring this one back.'); return; } heroes().splice(i, 0, clean(JSON.parse(gone))); S.hero = id; store(); W.redraw(); focusOn('[data-me="delete"]'); }, 1); return; }
    aft = JSON.stringify(h); store(); W.redraw(); if (k === 'level') W.say('Level ' + h.level); if (k === 'stat') W.say(NAME[v] + ' ' + h.stats[v]); if (msg) W.toast(msg, back);
  }
  function typed() { var st = {}, any = 0; for (var z in LONG) { st[z] = Math.max(10, Math.min(99, +S.stats[LONG[z]] || 10)); any += st[z] - 10; } return { st: st, any: any, level: Math.min(MAXL, 1 + Math.ceil(any / 3)) }; }   /* stats set on the Gear page before there was a character */
  function focusOn(q) { var n = document.querySelector(q); if (n) n.focus({ preventScroll: true }); return n; }
  /* A box that was just typed in: save at once, but wait with the redraw until the tap or Tab that left the box has landed. */
  var down = 0, late = 0; document.addEventListener('pointerdown', function () { down = 1; }, true); ['pointerup', 'pointercancel'].forEach(function (n) { document.addEventListener(n, function () { down = 0; if (late) soon(); }, true); });
  function soon() { clearTimeout(late); late = setTimeout(function () {
    if (down) return; late = 0; if (!W.view.querySelector('[data-hs]')) return; var a = document.activeElement, q = '';
    if (a && /INPUT|SELECT/.test(a.tagName) && W.view.contains(a)) { /* still in a box: change the advice around it, never the box itself */
      var t = document.createElement('div'); t.innerHTML = now(me()); ['.mine.slim', '.who'].forEach(function (c) { var l = t.querySelectorAll(c); [].forEach.call(W.view.querySelectorAll(c), function (n, i) { if (l[i]) n.innerHTML = l[i].innerHTML; }); }); return;
    }
    if (a && W.view.contains(a)) { ['data-hs', 'data-me', 'href', 'id'].some(function (n) { var v = a.getAttribute(n); if (v) q = '[' + n + '="' + v + '"]'; return v; }); if (a.tagName === 'SUMMARY') q = '#' + a.parentNode.id + '>summary'; }
    W.redraw(); if (q && (q = W.view.querySelector(q))) q.focus({ preventScroll: true });
  }, 70); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-me]'); if (b) { var a = b.getAttribute('data-me'); act(a.split(':')); var again = document.querySelector('[data-me="' + a + '"]'); if (!document.activeElement || document.activeElement === document.body) (again || W.view).focus({ preventScroll: true }); return; }
    if ((b = e.target.closest('[data-kf]'))) { kf = b.getAttribute('data-kf'); W.redraw(); document.querySelector('[data-kf="' + kf + '"]').focus({ preventScroll: true }); W.say(document.querySelectorAll('.wkinds .kd').length + ' kinds shown'); }
  });
  document.addEventListener('change', function (e) {
    var t = e.target, g = t.getAttribute && t.getAttribute('data-own'), f = t.getAttribute && t.getAttribute('data-hs'), h = me(); if (!h || !(g || f)) return; var sel;
    if (g) { if (t.checked) { h.got[g] = 1; delete h.want[g]; } else delete h.got[g]; store(); if (g.indexOf('c-') === 0) { W.redraw(); sel = '[data-own="' + g + '"]'; } }
    else if (f === 'name') { h.name = t.value.trim().slice(0, 24); store(); soon(); }
    else { var n = parseInt(t.value, 10); if (f === 'level') h.level = n >= 1 ? Math.min(MAXL, n) : h.level; else h.stats[f] = n >= 0 ? Math.max(10, Math.min(99, n)) : h.stats[f]; t.value = f === 'level' ? h.level : h.stats[f]; store(); soon(); }
    if (sel && (sel = document.querySelector(sel))) sel.focus({ preventScroll: true });
  });
})();
