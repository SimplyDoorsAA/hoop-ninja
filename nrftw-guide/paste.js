/* Wicked Guide: paste a whole list of gear (#me/paste). A list in words goes in, one piece per block; you see what it will change; one tap fills the character, the stash and what you carry. One undo.
   The list is only ever read as words. Nothing is sent, and nothing changes before you say so. */
(function () {
  'use strict';
  var W = window.WG, M = window.NRFTW_ME, G = window.NRFTW_GEAR, E = W.ME, B = W.B, esc = W.esc;
  var raw = '', got = null, drop = 0, MAXT = 60000;
  var ASK = 'Please read my No Rest for the Wicked gear and write it as a plain list in exactly this layout, so I can paste it into my guide. Copy every name, number and effect from the item cards. Do not guess: leave out a line you can’t read. One empty line between items.\n\n=== WORN ===\n\nHunter’s Axe | One-Handed Axe | tier 1 | blue\nDamage 22\nRunes: 1 Throw\nGems 0/1\nFacet: none\nEnchants: Weight -9%; Attack Damage +8%\nRequires Strength 10 | Weight 27.3\n\nThieving Drifter Hood | Cloth Helmet | tier 1 | white\nArmour 13\nGems 1/4: Ruby\nWeight 10\n\nStone Tusk Ring | Ring | blue\nIce Resistance 8% | Lightning Resistance 8%\nEnchants: Armor +12%\n\n=== BAG ===\n\n(everything else I have that can be worn, in the same layout)\n\n=== MATERIALS ===\n\nMushroom | 17\nCopper Ore | 30\nCoins | 7 silver 82 copper\n\nNotes: tier is the number in the diamond on the card. The colour is white, blue, purple or gold. If a card shows a number in red because I don’t meet what it asks, write (not met) after it.';
  var TYPE = /\b(sword|greatsword|blade|axe|greataxe|hammer|mace|club|dagger|daggers|knife|spear|scythe|rapier|staff|wand|bow|gauntlets?|shield|buckler|helmet|helm|hood|hat|body|chest|armou?r|torso|pants|leggings|trousers|boots|gloves|ring|tool)\b/i;
  var PROP = /^(damage|armou?r|block|poise|runes?|gems?|enchant|effects?|facet|requires|needs|level|durability|weight|sells?|about|small|stamina|focus|scales|cannot|notes?|\d+ ?% chance|(ice|fire|lightning|plague|physical) resistance)\b/i;
  var COLR = [[/\b(gold|golden|orange|unique|legendary)\b/i, 'Unique'], [/\b(purple|plagued|cursed)\b/i, 'Plagued'], [/\b(blue|magical)\b/i, 'Magical'], [/\b(white|gr[ea]y|common)\b/i, 'Common']];

  /* ---- the words in, pieces out ---- */
  function parts(l) { return l.split('|').map(function (x) { return x.trim(); }).filter(Boolean); }
  function first(t) { var m = /-?\d+(?:[.,]\d+)?/.exec(t); return m ? m[0].replace(',', '.') : ''; }
  function head(l) { /* === WORN === */ var t = l.replace(/[=#*_:\-]+/g, ' ').trim(); if (t.length > 90 || PROP.test(t) || l.indexOf('|') > 0 && !/^\W*=/.test(l)) return ''; if (!/^\W*[=#]/.test(l) && t.split(' ').length > 3) return ''; return /\b(shop|vendor|buy|sale|sells|blacksmith|enchanter|tailor|upgrades?|services?)\b/i.test(t) ? 'shop' : /^(worn|wearing|equipped|equipment|on me)\b/i.test(t) ? 'worn' : /\b(food|materials?|ingredients?|resources?|consumables?)\b/i.test(t) ? 'food' : /^(bag|stash|chest|inventory|backpack|storage|housing|home)\b/i.test(t) ? 'bag' : ''; }
  function starts(l, fresh) { /* the first line of a piece */ var p = parts(l); return p.length > 1 && !PROP.test(p[0]) && !/^\w+( \w+)?:/.test(p[0]) && (TYPE.test(p[1]) || fresh && p.length > 2); }
  function list(v, by) { return v.split(by).map(function (x) { return x.trim().replace(/\.$/, ''); }).filter(function (x) { return x && !/^(none|empty|-|n\/a|no)$/i.test(x) && !/\bempty$/i.test(x); }); }
  function card(ls) { /* one block, as the same answer a picture gives */
    var p = parts(ls[0]), x = { name: p[0], type: p[1] || '', rarity: '', facet: '', level: 0, damage: 0, armor: 0, weight: 0, needs: {}, effects: [], gems: [], runes: [] }, bare = '', ring = /\bring\b/i.test(x.type), z = {};
    p.slice(2).forEach(function (t) { var m = /^(?:tier|level|lvl) *(\d+)/i.exec(t); if (m) x.level = m[1]; COLR.forEach(function (c) { if (!x.rarity && c[0].test(t)) x.rarity = c[1]; }); });
    ls.slice(1).forEach(function (l) {
      var m; if (/^(about|notes?)\b/i.test(l)) return;
      if ((m = /^(?:enchant(?:ment)?s?|effects?)\b[^:]*:\s*(.*)$/i.exec(l))) { x.effects = x.effects.concat(list(m[1], /;|\s\|\s/)); return; }
      if ((m = /^facet\b:?\s*([a-z]+)/i.exec(l)) && !/^none$/i.test(m[1])) x.facet = m[1];
      parts(l).forEach(function (t) {
        if ((m = /^(?:damage|armou?r|block)\b:?\s*(\d.*)$/i.exec(t)) && !/%/.test(m[1])) { if (/not met/i.test(t)) bare = 1; else if (/^armou?r/i.test(t)) x.armor = first(t); else x.damage = first(t); }
        else if ((m = /^runes?\b[^:]*:\s*(.*)$/i.exec(t))) x.runes = list(m[1], ',').map(function (r) { return r.replace(/^\d+[.:)]?\s*/, ''); });
        else if ((m = /^gems?\b([^:]*)(?::\s*(.*))?$/i.exec(t))) { x.gems = list(m[2] || '', ','); if (/^\s*0\s*\/\s*\d/.test(m[1])) z.nogem = 1; }
        else if (/^weight\b:?\s*\d/i.test(t) && !/%/.test(t)) x.weight = first(t);
        else if (/^(requires|needs)\b/i.test(t)) { ['strength', 'dexterity', 'intelligence', 'faith'].forEach(function (k) { var n = new RegExp(k + '\\D{0,3}(\\d+)|(\\d+) ?' + k, 'i').exec(t); if (n) x.needs[k] = n[1] || n[2]; }); if (/not met/i.test(t) && !/armou?r|helmet|pants|gloves/i.test(x.type)) bare = 1; }
        else if (ring && /%/.test(t)) x.effects.push(t); }); });
    if (bare) x.damage = 0;   /* shown lower than it is, because you can't hold it yet */
    z.r = W.scanParts.item(x); z.n = p[0].slice(0, 60); return z;
  }
  function known(n) { /* a material by its name in the guide */ var l = [], t = n.toLowerCase().replace(/[‘’'`]/g, '’').trim(), one = function (x) { return x.toLowerCase().replace(/[‘’'`]/g, '’'); }; M.mats.forEach(function (m) { l.push(m[0]); }); M.recipes.concat(M.armRecipes.map(function (r) { return [0, 0, 0, r[1]]; })).forEach(function (r) { Object.keys(r[3] || {}).forEach(function (k) { l.push(k); }); }); return l.filter(function (x) { return one(x) === t; })[0] || l.filter(function (x) { return one(x) + 's' === t || one(x) === t + 's'; })[0] || ''; }
  function read(t) {
    var o = { worn: [], bag: [], have: [], tools: [], odd: [], food: 0, shop: 0, hasWorn: 0, hasBag: 0 }, at = '', cur = null, fresh = 1, blocks = [], put = function (k, c) { if (c && !o.have.some(function (x) { return x[0] === k; })) o.have.push([k, c]); };
    String(t).slice(0, MAXT).split(/\r?\n/).forEach(function (l) {
      l = l.replace(/\*\*|`/g, '').replace(/^[\s>|•]+/, '').replace(/^[-*]\s+/, '').replace(/[\s|]+$/, '').replace(/\s+/g, ' ').trim(); if (!l) { fresh = 1; return; }
      var s = head(l); if (s) { at = s; cur = null; fresh = 1; if (s === 'worn') o.hasWorn = 1; if (s === 'bag') o.hasBag = 1; return; }
      var hold = /^materials (?:you|i) (?:hold|have|carry)[^:]*: *(.*)$/i.exec(l), coin = /^(?:coins?|money|copper coins)\b(.*\d.*)$/i.exec(l), pc = coin && [/(\d+) *(?:gold|g\b)/i, /(\d+) *(?:silver|s\b)/i, /(\d+) *(?:copper|c\b)/i].map(function (x) { var m = x.exec(coin[1]); return m ? +m[1] : 0; });
      if (coin) { if (!pc[0] && pc[1] + pc[2]) put('Copper coins', pc[1] * 100 + pc[2]); return; } if (hold) { hold[1].split(',').forEach(function (x) { var m = /^(.*\D) +(\d{1,5})\.?$/.exec(x.trim()), k = m && known(m[1]); if (k) put(k, +m[2]); }); return; }
      if (at === 'shop') { if (l.indexOf('|') > 0) o.shop++; return; }
      if (at === 'food') { var p = parts(l), c = p.length > 1 ? /^x?\s*(\d{1,5})$/i.exec(p[1]) : /^(.*?)\s*[x×:]\s*(\d{1,5})$/i.exec(l), k; if (!c) return; if (p.length < 2) { p = [c[1]]; c = [0, c[2]]; } k = known(p[0]); if (k) put(k, +c[1]); else o.food++; return; }
      if (starts(l, fresh)) { cur = [l]; blocks.push([at, cur]); } else if (cur) cur.push(l); fresh = 0; });
    blocks.slice(0, 90).forEach(function (b) { var p = parts(b[1][0]), z; if (/^tool\b/i.test(p[1]) || /pickaxe|shovel|fishing rod|woodcutter/i.test(p[0])) { o.tools.push(p[0].slice(0, 40)); return; } z = card(b[1]); var it = z.r && made(z.r, z); if (!it) { o.odd.push(z.n); return; } (b[0] === 'worn' ? o.worn : o.bag).push(it); });
    o.n = o.worn.length + o.bag.length; o.blocks = blocks.length; return o;
  }
  function made(r, z) { /* a saved piece out of what was read, or nothing */
    var q = r.q, n = q.k ? q.w || E.kindOf(q.k).name : q.n.trim(), it; if (!q.s || !n) return null; it = G.clean({ c: q.c, f: q.f, b: q.b, e: q.e, g: q.g, r: q.r, o: q.o }, q.s, q.k ? { k: q.k, w: q.w } : { n: n.slice(0, 40) });
    return { it: it, s: q.s, left: q.s === 'r' ? [] : r.left, nogem: z.nogem };
  }

  /* ---- is it a piece the guide has already ---- */
  function key(it, s) { return it.k ? it.k + '|' + (it.w || it.o && it.o.nm || '') : s + '|' + it.n; }
  function fx(it) { return (it.e || []).map(function (x) { return x.join(':'); }).sort(); }
  function match(a, old) { /* a: new piece. How sure that it is the same one. Below 0: another copy */
    var x = a.it, y = old.it, n = 0, ex = fx(x), ey = fx(y), lx = x.o && x.o.l, ly = y.o && y.o.l, blank = !y.c && !y.e && !y.f && !(y.o && (y.o.l || y.o.d)); if (key(x, a.s) !== key(y, old.s) && !(x.k && y.k === x.k && !y.w && !(y.o && y.o.nm) && blank)) return -1;
    if (blank) return .5; n += ex.join() === ey.join() ? 4 : ey.every(function (e) { return ex.indexOf(e) >= 0; }) ? 0 : -9; n += (x.c || 'w') === (y.c || 'w') ? 2 : -3; if (x.f || y.f) n += x.f === y.f ? 2 : y.f ? -6 : 0; if (lx && ly) n += lx === ly ? 2 : lx > ly ? -1 : -6; return n;
  }
  function merge(a, y) { /* the list says how it is now; what only you know stays */
    var x = JSON.parse(JSON.stringify(a.it)); if (a.left.length && !(y && y.t)) x.t = ('Also on the card: ' + a.left.join('; ')).slice(0, 160); if (!y) return x;
    ['i', 'u', 't', 'm', 'x'].forEach(function (k) { if (y[k] && a.s !== 'r' || y[k] && (k === 'i' || k === 't')) x[k] = y[k]; }); ['f', 'r'].forEach(function (k) { if (!x[k] && y[k]) x[k] = y[k]; }); if (!x.g && y.g && !a.nogem) x.g = y.g; if (x.o || y.o) { x.o = Object.assign({}, y.o, x.o); } return G.clean(x, a.s, x.k ? { k: x.k, w: x.w } : { n: x.n });
  }

  /* ---- the plan: what the character looks like after. Works on a copy ---- */
  function plan(h, o, clear) {
    var c = JSON.parse(JSON.stringify(h)), pool = [], pairs = [], all = o.worn.map(function (x) { return { a: x, on: 1 }; }).concat(o.bag.map(function (x) { return { a: x, on: 0 }; })), off = [], extra = [], full = o.worn.length > 4 /* then it is all you wear, and the rest comes off */, out = { rows: all, off: off, lost: 0, hero: c };
    function shelf(y) { /* what comes off goes to the stash */ if (B.gone(c, y.it)) c.want['w-' + E.sid(y.it.w)] = 1; else if (y.it.k && !y.it.w && !B.used(y.it)) { if (!y.it.i) return; } if (B.gone(c, y.it) && !y.it.i) return; y.off = 1; off.push(y); }
    B.WORN.forEach(function (s) { var it = B.get(c, s); if (it) pool.push({ it: it, at: s, s: B.typeOf(s, it) }); }); c.bag.forEach(function (it) { pool.push({ it: it, at: 'bag', s: B.typeIn(it) }); });
    all.forEach(function (x) { pool.forEach(function (y) { var n = match(x.a, y); if (n >= 0) pairs.push([n + (x.on === (y.at !== 'bag' ? 1 : 0) ? .2 : 0), x, y]); }); }); pairs.sort(function (a, b) { return b[0] - a[0]; }); pairs.forEach(function (p) { if (!p[1].y && !p[2].x) { p[1].y = p[2]; p[2].x = p[1]; } });
    all.forEach(function (x) { x.it = merge(x.a, x.y && x.y.it); x.s = x.a.s; var b = x.y && Object.assign({}, x.y.it); if (b) delete b.s; x.st = !x.y ? 'New' : same(b, x.it) ? x.on === (x.y.at !== 'bag' ? 1 : 0) ? '' : 'Moved' : 'Updated'; });
    /* hands */
    var left = pool.filter(function (y) { return /^w/.test(y.at) && !y.x; }), main0 = pool.filter(function (y) { return y.at === 'w0'; })[0], ar = all.filter(function (x) { return x.on && x.it.k; }), hit = ar.filter(function (x) { return x.s !== 's'; }), sh = ar.filter(function (x) { return x.s === 's'; }); ar = hit.concat(sh); ar.slice(3).forEach(function (x) { x.on = 0; x.more = 1; }); ar = ar.slice(0, 3);
    if (!hit.length) { /* no weapon on the list: yours stays, and your shield too unless the list has one */
      var mine = left.filter(function (y) { return y.s !== 's'; }), keep; if (!mine.length) { if (main0.x) main0.x.on = 1; mine = [main0.x || main0]; } keep = mine.concat(sh, sh.length ? [] : left.filter(function (y) { return y.s === 's'; })); keep.slice(3).forEach(function (x) { if (x.a) { x.on = 0; x.more = 1; } }); ar = keep.slice(0, 3); left = left.filter(function (y) { return ar.indexOf(y) < 0; }); }
    c.arms = ar.map(function (x, i) { x.to = 'w' + i; return x.it; }).slice(0, 3); left.forEach(shelf); if (E.kindOf(c.arms[0].k).stats.indexOf(c.dmg) < 0) c.dmg = E.kindOf(c.arms[0].k).stats[0];
    /* armour, then rings */
    c.gear = {}; B.LEFT.forEach(function (s) { var y = pool.filter(function (p) { return p.at === s && !p.x; })[0], l = all.filter(function (x) { return x.on && x.s === s; }); if (l[0]) { c.gear[s] = l[0].it; l[0].to = s; if (y) shelf(y); } else if (y) { if (full) shelf(y); else c.gear[s] = y.it; } l.slice(1).forEach(function (x) { x.on = 0; x.more = 1; }); });
    var rs = all.filter(function (x) { return x.on && x.s === 'r'; }), old = {}; pool.forEach(function (y) { if (/^r/.test(y.at) && !y.x) { if (full) shelf(y); else old[y.at] = y; } }); rs.slice(3).forEach(function (x) { x.on = 0; x.more = 1; }); rs = rs.slice(0, 3); rs.forEach(function (x) { if (x.y && /^r/.test(x.y.at)) { x.to = x.y.at; c.gear[x.to] = x.it; } });
    rs.forEach(function (x) { if (x.to) return; x.to = B.RINGS.filter(function (r) { return !c.gear[r] && !old[r]; })[0] || B.RINGS.filter(function (r) { return !c.gear[r]; })[0]; c.gear[x.to] = x.it; if (old[x.to]) { shelf(old[x.to]); delete old[x.to]; } }); for (var r in old) c.gear[r] = old[r].it;
    /* the stash */
    function bagged(it, s) { var x = Object.assign({}, it); if (!x.k) x.s = s; else delete x.s; return x; }
    c.bag = []; pool.forEach(function (y) { if (y.at !== 'bag') return; if (!y.x) { extra.push(y); if (!clear) c.bag.push(y.it); } else if (!y.x.on) { y.x.put = 1; c.bag.push(bagged(y.x.it, y.x.s)); } }); off.forEach(function (y) { extra.push(y); if (!clear) c.bag.push(bagged(y.it, y.s)); }); all.forEach(function (x) { if (!x.on && !x.put) c.bag.push(bagged(x.it, x.s)); });
    all.forEach(function (x) { var w = x.it.k ? x.it.w && 'w-' + E.sid(x.it.w) : x.s === 'r' ? 'r-' + E.sid(x.it.n) : ''; if (w) { c.got[w] = 1; delete c.want[w]; } else if (!x.it.k) B.unwant(c, 'a-' + E.sid(x.it.n + ' Set'), x.s); });
    o.have.forEach(function (x) { var m = c.have.filter(function (y) { return y[0] === x[0]; })[0]; if (m) m[1] = x[1]; else c.have.push([x[0], x[1]]); }); c.have = G.mats(c.have, 130);
    out.extra = extra; out.same = B.snap(c) === B.snap(h); return out;
  }
  function same(a, b) { var f = function (x) { return JSON.stringify(Object.keys(x).sort().map(function (k) { return [k, k === 'o' ? Object.keys(x.o).sort().map(function (z) { return [z, x.o[z]]; }) : x[k]]; })); }; return f(a) === f(b); }

  /* ---- the page ---- */
  function row(x) { var it = x.it, o = it.o || {}, t = x.s, w = x.to ? B.label(x.to) : G.SLOT[t], l = (it.e || []).map(function (y) { return B.words(y); }); return '<li class="r-' + B.col(it) + '">' + B.icon(t, it, B.RAR[B.col(it)]) + '<div><b>' + esc(it.k && !it.w && o.nm || B.cname(it, t)) + (x.st ? ' <em class="' + (x.st === 'New' ? 'nw' : '') + '">' + x.st + '</em>' : '') + '</b><p>' + [w, t === 'r' ? '' : G.COL[B.col(it)][0].toLowerCase(), o.d ? o.d + (/[wb]/.test(t) ? ' damage' : t === 's' ? ' block' : ' armour') : '', o.w ? 'weight ' + o.w : ''].filter(Boolean).join(', ') + '</p>' + (t === 'r' && o.r ? '<p class="small">' + esc(o.r) + '</p>' : l.length ? '<p class="small">' + esc(l.join(', ')) + '</p>' : '') + (x.a.left.length ? '<p class="small">I don’t know: ' + esc(x.a.left.join('; ')) + '. ' + (x.y && x.y.it.t ? 'Your own note stays instead.' : 'It goes in the piece’s note.') + '</p>' : '') + (x.more ? '<p class="small">No free place to wear it, so it goes to the stash.</p>' : '') + '</div></li>'; }
  function rows(l) { return '<ul class="rank bag plist">' + l.map(row).join('') + '</ul>'; }
  function fresh() { /* no character yet: the list makes one */ return E.clean({ id: 'new', level: 1, arms: [{ k: 'straight-sword' }] }); }
  function preview(h) {
    var none = !h; h = h || fresh();
    var p = plan(h, got, drop), on = p.rows.filter(function (x) { return x.on; }).sort(function (a, b) { return B.WORN.indexOf(a.to) - B.WORN.indexOf(b.to); }), bag = p.rows.filter(function (x) { return !x.on; }), l = W.load(p.hero), over = p.hero.bag.length - E.MAXBAG, n = p.extra.length, nw = p.rows.filter(function (x) { return x.st === 'New'; }).length, up = p.rows.filter(function (x) { return x.st === 'Updated' || x.st === 'Moved'; }).length, skip = [];
    if (got.tools.length) skip.push('Tools, because the guide doesn’t keep them: ' + esc(got.tools.join(', '))); if (got.shop) skip.push(W.many(got.shop, 'line') + ' from a shop, because you don’t own those pieces'); if (got.food) skip.push(W.many(got.food, 'line') + ' of food or other things the guide doesn’t count'); if (got.odd.length) skip.push('I couldn’t place: ' + esc(got.odd.slice(0, 12).join(', ')));
    var un = bag.filter(function (x) { return x.a.left.length; }); if (un.length) skip.push('Effects I don’t know, kept as a note on the piece: ' + esc(un.slice(0, 6).map(function (x) { return B.cname(x.it, x.s) + ', ' + x.a.left.join(', '); }).join('; ')));
    return '<section id="plook"><h2 tabindex="-1">This is what I read</h2><p>' + (none ? 'This makes your character. ' : 'For <b>' + esc(E.title(h)) + '</b>. ') + (p.same ? 'The guide has all of this already.' : 'Nothing is saved yet. ' + [nw ? nw + ' new' : '', up ? up + ' changed' : '', p.rows.length - nw - up ? p.rows.length - nw - up + ' already there' : ''].filter(Boolean).join(', ') + '.') + '</p>' + (p.same || over > 0 ? '' : '<button type="button" class="btn main" data-paste="use">Use this list</button>') +
      (on.length ? '<h3>You wear <small>' + on.length + '</small></h3>' + rows(on) + (l.n && !l.miss.length ? '<p>Together that weighs <b>' + l.n + ' of ' + l.max + '</b>' + (none ? ' at level 1. Set your level afterwards, and the second number grows.' : ', ' + E.WEIGHT[l.cls][0] + '. Your character screen should say about the same.') + '</p>' : '') : '') +
      (bag.length ? W.fold('p-bag', 'In your stash', W.many(bag.length, 'piece'), rows(bag)) : '') +
      (p.off.length ? W.box('tip', 'Coming off', '<p>' + esc(E.join(p.off.map(function (y) { return B.cname(y.it, y.s); }))) + (drop ? '.' : ', into your stash. Nothing is thrown away.') + '</p>') : '') +
      (got.have.length ? '<h3>What you carry</h3><p>' + esc(got.have.map(function (x) { return x[0] === 'Copper coins' ? window.NRFTW_FACTS.money(x[1]) : x[1] + ' ' + x[0]; }).join(', ')) + '.</p>' : '') +
      (skip.length ? '<h3>Left out</h3>' + W.list(skip) : '') +
      (n && got.hasBag ? '<label class="ptick"><input type="checkbox" data-pdrop' + (drop ? ' checked' : '') + '><span>Also clear ' + W.many(n, 'piece') + ' from the guide’s stash that ' + (n > 1 ? 'aren’t' : 'isn’t') + ' on this list<small>' + esc(p.extra.slice(0, 6).map(function (y) { return B.cname(y.it, y.s); }).join(', ')) + (n > 6 ? ' and more' : '') + '. Only if you sold or broke ' + (n > 1 ? 'them' : 'it') + '.</small></span></label>' : '') +
      (over > 0 ? W.box('warnbox', 'Your stash is too full', '<p>It holds ' + E.MAXBAG + ' pieces, and this would be ' + over + ' too many.' + (n && got.hasBag ? ' Tick the line above, or remove a few first.' : ' Remove a few first.') + '</p>') : '') +
      '<div class="pdo"><button type="button" class="btn main" data-paste="use"' + (p.same || over > 0 ? ' disabled' : '') + '>Use this list</button><button type="button" class="btn" data-paste="clear">' + (p.same ? 'OK' : 'Throw it away') + '</button></div></section>';
  }
  W.pastePage = function (h) {
    return (h ? E.head(h, 'paste', 'Paste your gear list', '') : '<div class="page"><a class="up" href="#gear">Gear</a><h1>Paste your gear list</h1>') + (got ? preview(h) : '<p>One list fills in what you wear, your stash and your materials. You see it all first, and nothing changes until you say so.</p><section class="kb"><label class="add wide" for="ptext">Your list<textarea id="ptext" rows="7" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="' + MAXT + '" placeholder="Paste it here">' + esc(raw) + '</textarea></label><button type="button" class="btn main" data-paste="read"' + (raw.trim() ? '' : ' hidden') + '>Read it</button><p id="pmsg" class="small" role="status">Read on this device. It is not sent anywhere.</p></section>' +
      '<section class="kb"><h2>Where the list comes from</h2><ol class="how3"><li>Tap <b>Copy the request</b>.</li><li>Paste it to Claude, with pictures of your item cards, or to Claude in Chrome if it can see your game.</li><li>Copy the list it writes, and paste it above.</li></ol><button type="button" class="btn" data-paste="ask">Copy the request</button>' + W.fold('p-ask', 'See the request', '', '<textarea id="pask" rows="8" readonly aria-label="The request">' + esc(ASK) + '</textarea>') + '</section>') + '</div>'; };
  function parse(keep) {
    var t = W.$('ptext'), o; if (t) raw = t.value; if (!raw.trim()) return; o = read(raw); if (!o.n && !o.have.length) { var m = 'I found no gear in that text. Each piece needs a first line like this: Hunter’s Axe | One-Handed Axe | tier 1 | blue'; if (W.$('pmsg')) W.$('pmsg').textContent = m; return; }
    got = o; drop = 0; if (keep) return; W.redraw(); var n = W.view.querySelector('#plook h2'); n.focus({ preventScroll: true }); scrollTo({ top: 0, behavior: 'instant' }); W.say('I read ' + W.many(o.n, 'piece') + '. Nothing is saved yet.');
  }
  W.pasteList = function (t) { /* a list that was pasted in the box for one card */ var o = read(t); if (o.blocks < 2) return false; raw = t; parse(1); if (!got) return false; W.go('me/paste'); return true; };
  W.pasteParts = { read: read, plan: plan, ask: ASK };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-paste]'), h = E.me(), v, p, old, n; if (!b) return; v = b.getAttribute('data-paste');
    if (v === 'ask') { W.copy(ASK, 'Copied. Paste it to Claude.', 'pask'); return; } if (v === 'read') { parse(); return; }
    if (v === 'clear') { var was = [raw, got]; raw = ''; got = null; drop = 0; W.redraw(); scrollTo({ top: 0, behavior: 'instant' }); E.focusOn('#ptext'); W.toast('Nothing was changed.', function () { raw = was[0]; got = was[1]; if (W.sub() === 'paste') W.redraw(); }); return; }
    if (v === 'use' && !h && got) { p = plan(fresh(), got, 0); h = p.hero; delete h.id; h = E.make(h); if (!h) return; raw = ''; got = null; drop = 0; var id = h.id, aft = B.snap(h); window.addEventListener('hashchange', function () { scrollTo({ top: 0, behavior: 'instant' }); W.toast('Your character is made. Tap “Update where I am” to set your level.', function () { var l = E.heroes(), x = W.by(l, id); if (!x) return; if (B.snap(x) !== aft) { W.toast('You have changed more since then, so that can’t be undone.'); return; } l.splice(l.indexOf(x), 1); if (W.S.hero === id) W.S.hero = l.length ? l[0].id : ''; E.store(); W.go('gear'); W.redraw(); }, 1); }, { once: true }); W.go('me'); return; }
    if (v === 'use' && h && got) { p = plan(h, got, drop); if (p.same || p.hero.bag.length > E.MAXBAG) { W.redraw(); return; } old = B.snap(h); n = p.rows.length; ['arms', 'gear', 'bag', 'want', 'got', 'dmg', 'have'].forEach(function (k) { h[k] = p.hero[k]; }); var w = got.have.length; raw = ''; got = null; drop = 0; E.store(); window.addEventListener('hashchange', function () { scrollTo({ top: 0, behavior: 'instant' }); B.done(E.me(), old, n ? W.many(n, 'piece') + ' from your list ' + (n > 1 ? 'are' : 'is') + ' in.' : W.many(w, 'count') + ' saved.', 1); }, { once: true }); W.go('me'); }
  });
  document.addEventListener('change', function (e) { if (e.target.hasAttribute && e.target.hasAttribute('data-pdrop')) { drop = e.target.checked ? 1 : 0; var y = scrollY; W.redraw(); scrollTo({ top: y, behavior: 'instant' }); E.focusOn('[data-pdrop]'); } });
  var tm, big = 0; document.addEventListener('input', function (e) { var t = e.target, j; if (t.id !== 'ptext') return; j = t.value.length - raw.length; raw = t.value; W.view.querySelector('[data-paste="read"]').hidden = !raw.trim(); clearTimeout(tm); if (j > 40 || big) { big = 1; tm = setTimeout(function () { big = 0; if (W.sub() === 'paste') parse(); }, 200); } });   /* a paste can arrive in more than one go */
  var bm = W.moreIndex; W.moreIndex = function (idx, strip) { bm(idx, strip); idx.push(['me/paste', 'Paste your gear list', 'Your gear', 'Paste one list of everything you wear and own, and the guide fills in your character, your stash and your materials. Import, bulk, Claude.']); };
})();
