/* Wicked Guide: what a picture of the quest list or the realm page proves. Names in the game to steps in the guide.
   sure: steps the quest can't end without. loose: steps around it that no list can prove, so those are offered but never ticked for you. */
(function () {
  'use strict';
  var W = window.WG, D = W.D, S = W.S, M = window.NRFTW_ME;
  var Q = {   /* name in the game: chapter, or its own steps; the step that starts it; the boss on the way; loose steps */
    'sacrament': { c: 'sac1', a: 'sac1-talvic', b: 'warrick', l: 'axe weapon soup saltborn pick ramp messkey fillmore sage glades' },
    'servant of god': { c: 'servant', a: 'serv-lucian', b: 'twins', l: 'home' },
    'of rats and raiders': { c: 'rats', a: 'rats-winnick', b: 'darak', l: '' },
    'the weeping sisters': { c: 'sisters', a: 'sis-dog', b: 'huntress', l: '' },
    'roots that bind': { c: 'roots', a: 'roots-will', b: 'caretaker', l: 'egg' },
    'faith and flame': { c: 'faith', a: 'faith-rook', b: 'brood', l: 'home' },
    'a small mercy': { s: ['town-mercy1', 'town-mercy2', 'town-mercy3', 'town-mercy4'], a: 'town-mercy1' },
    'the potion seller': { s: ['town-iona1', 'town-iona2', 'town-iona3', 'town-iona4', 'town-iona5'], a: 'town-iona1' },
    'the innkeeper’s husband': { s: ['town-caro', 'town-gordon1', 'town-gordon2', 'town-gordon3'], a: 'town-caro' },
    'spoken and unspoken': { s: ['cruc-elsa', 'cruc-altar', 'cruc-pool', 'cruc-first', 'cruc-roan', 'cruc-tome'], a: 'cruc-elsa' },
    'spilled blood': { s: ['town-ichor'], a: '', x: ['town-ichor'] } };
  var PLACE = [[/staircase/, 'stairs'], [/architecture|danos/, 'study'], [/fillmore|smithy/, 'fillmore'], [/whittacker|crafting shack|sawmill/, 'whittacker'], [/tailor|mira|meri/, 'tailors'], [/eleanor|enchant/, 'eleanor'], [/grinnich|general goods/, 'grinnich'], [/gordon|pantry/, 'gordon'], [/caroline|dusty loom/, 'caroline'], [/markos|alchemy/, 'markos'], [/gallows/, 'gallows'], [/elevator/, 'elevator']];
  function text(id) { /* the start of a step */ var t = ''; D.path.forEach(function (c) { c.steps.forEach(function (s) { if (s[0] === id) t = s[1]; }); }); return W.md(/^.*?[.](?= |$)/.exec(t)[0]); }
  function low(t) { return String(t || '').toLowerCase().replace(/[‘’'`´]/g, '’').replace(/\s+/g, ' ').trim(); }
  function find(n) { n = low(n).replace(/[^a-z’ ]/g, '').replace(/^quest /, '').trim(); if (!n) return ''; if (Q.hasOwnProperty(n)) return n; return Object.keys(Q).filter(function (k) { return n.length > 6 && W.far(n, k, 2) <= 2 || n === k.replace(/^(the|a) /, ''); })[0] || ''; }
  function big(k) { return k.replace(/(^| )(?!of |and |that )([a-z])/g, function (_, a, b) { return a + b.toUpperCase(); }).replace(/^./, function (c) { return c.toUpperCase(); }); }
  function left(l) { return l.filter(function (k, i) { return !S.done[k] && l.indexOf(k) === i; }); }
  function chapter(q) { var c = W.by(D.path, q.c), pre = q.a.split('-')[0] + '-', loose = q.l.split(' ').map(function (x) { return pre + x; }), all = c.steps.filter(function (s) { return !s[2] && s[0].indexOf(pre) === 0; }).map(function (s) { return s[0]; }); return { sure: all.filter(function (k) { return loose.indexOf(k) < 0; }).concat('boss-' + q.b), loose: all.filter(function (k) { return loose.indexOf(k) >= 0; }) }; }
  function building(t) { /* "Grinnich Level 2 completed" also proves level 1 */
    var n = low(t), p = PLACE.filter(function (x) { return x[0].test(n); })[0], lv = +(/(?:level|lvl) ?(\d)/.exec(n) || [0, 1])[1], l; if (!p || /start|begun|progress|await/.test(n) && !/complete/.test(n)) return null;
    l = M.town.filter(function (b) { return b.k === p[1] || b.k.replace(/-\d$/, '') === p[1] && b.level <= lv; }); return l.length ? { name: l[l.length - 1].name + (/-\d$/.test(l[l.length - 1].k) ? ', level ' + lv : ''), ids: l.map(function (b) { return b.id; }) } : null; }
  /* the picture's lists in, rows to offer out: {t, x, ids, on} */
  W.proves = function (p) {
    var out = [], loose = [], odd = [], known = 0, fin = [], add = function (t, x, ids, on) { known++; ids = left(ids); if (ids.length) out.push({ t: t, x: x, ids: ids, on: on }); };
    p.finished.forEach(function (n) { var k = find(n), q = Q[k], r; if (!k) { odd.push(n); return; } if (fin.indexOf(k) >= 0) return; fin.push(k); r = q.c ? chapter(q) : { sure: q.s, loose: [] }; add(big(k), 'Finished', r.sure, true); loose = loose.concat(r.loose); });
    p.active.forEach(function (n) { var k = find(n), q = Q[k]; if (!k) { odd.push(n); return; } if (fin.indexOf(k) >= 0) return; fin.push(k); if (q.a) add(big(k), 'Started', [q.a], true); else { known++; loose = loose.concat(q.x); } });
    p.built.forEach(function (n) { var b = building(n); if (!b) { odd.push(n); return; } add(b.name, 'Built', b.ids, true); if (b.ids.indexOf('y-build-stairs') >= 0) out.push({ t: 'Danos', x: 'You gave him what he needed', ids: left(['town-danos']), on: true }); });
    if (p.bounties.length) add('Bounties and challenges', 'Taken from Captain Randolph', ['town-bounty', 'x-sacrament-randolph'], true);
    var ids = {}; out = out.map(function (r) { r.ids = r.ids.filter(function (k) { return ids[k] ? false : (ids[k] = 1); }); return r; }).filter(function (r) { return r.ids.length; });
    loose = left(loose); if (loose.length) out.push({ t: W.many(loose.length, 'small step') + ' around them', x: 'The picture can’t prove these', ids: loose, on: false, more: loose.map(function (k) { return text(k); }) });
    return { rows: out, odd: odd.slice(0, 6), known: known };
  };
})();
