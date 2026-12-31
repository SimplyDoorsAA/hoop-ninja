/* Wicked Guide: one road for people who want everything. With the 100% switch on, chests, secrets and shortcuts stand between
   the story steps, at the step where you walk past them. Ticks are the same ones the area lists use. Saved: extra.full and extra.skip.
   Where no source gives the walking order, a find stands at the right part of the area, in our own order. */
(function () {
  'use strict';
  var W = window.WG, D = W.D, S = W.S, H = window.NRFTW_FULL, esc = W.esc;
  var AT = { /* story step: the finds that come right after it. These ids are saved */
    'sac1-soup': 'x-shallows-wood-wall x-shallows-under-bridge x-shallows-plank-west x-shallows-crevice x-shallows-waterfall',
    'sac1-saltborn': 'x-shallows-tower-top x-shallows-tower-rim x-shallows-tower-gap x-shallows-east-tree x-shallows-seaward-hollow x-shallows-creepers x-shallows-tunnel',
    'sac1-rod': 'x-shallows-wrecks',
    'sac1-keep': 'x-keep-sw-chest', 'sac1-pick': 'x-keep-beach-ladder x-keep-journal-room x-keep-stair-orb', 'sac1-ramp': 'x-keep-north-ledge',
    'sac1-fillmore': 'x-keep-table-journal x-keep-thrower x-keep-south-ore x-keep-planks-chest x-keep-stair-chest',
    'sac1-lift': 'x-keep-lift-vault x-glades-lift-rafters x-glades-lift-south x-glades-west-islets x-glades-float-rock x-glades-waterfall',
    'sac1-glades': 'x-glades-statues x-glades-bridge-guards x-glades-north-fence x-glades-shore-west x-glades-south-islets x-glades-vine-risen x-glades-garden x-glades-camp-vines x-glades-camp-ladder',
    'town-market': 'x-sacrament-tower-top x-sacrament-tower-under', 'town-danos': 'x-sacrament-grinnich x-sacrament-tailors', 'town-mercy2': 'x-sacrament-low-chest', 'town-mercy4': 'x-sacrament-ilaria',
    'town-iona3': 'x-iona-vine-gap x-iona-far-rock x-iona-drop-chest', 'town-iona4': 'x-iona-crates x-iona-treant x-iona-top-ore',
    'cruc-first': 'x-crucible-seneschal x-crucible-echoes',
    'serv-pass': 'x-pass-east-door x-pass-roof-altar x-pass-mud-chest x-pass-post-chest x-pass-cliff-chest x-pass-tent-ladder', 'serv-ashen': 'x-pass-grass-chest x-pass-crane-block x-pass-ashen-ladder',
    'serv-quarry': 'x-pass-cart-ladder x-pass-quarry-crane x-pass-vine-door', 'serv-crane': 'x-pass-cage-roof', 'serv-dungeon': 'x-pass-wheel-cells x-pass-priest', 'serv-altar': 'x-pass-cerim-cave', 'serv-home': 'x-sacrament-finley',
    'rats-darak1': 'x-glades-north-islet', 'rats-whisper1': 'x-trench-crossbow x-trench-spear', 'rats-plat': 'x-trench-central', 'rats-loop': 'x-trench-fungal x-trench-depths x-trench-gates-back',
    'sis-meadow': 'x-meadows-north-caves x-meadows-gate-cave', 'sis-tower': 'x-meadows-tusk', 'sis-draw': 'x-meadows-spike-hut x-meadows-wool x-meadows-guard-hut', 'sis-mill': 'x-meadows-mill-chest', 'sis-drain': 'x-meadows-tree-path x-meadows-back-vines', 'sis-cave': 'x-meadows-whispers',
    'roots-spore2': 'x-marin-leaf-wall', 'roots-cave': 'x-marin-falls-vine', 'roots-odessa': 'x-marin-floor-gap x-marin-shops', 'roots-short': 'x-marin-swing-beam x-marin-low-camp', 'roots-irm': 'x-marin-stream-pond', 'roots-temple': 'x-marin-hang-hut x-marin-whispers',
    'faith-water': 'x-pass-cave-journal', 'faith-desert': 'x-pass-deserter-chest', 'faith-fire': 'x-pass-lava-pond', 'faith-vines': 'x-pass-lava-top', 'faith-summit': 'x-pass-weak-wall x-pass-statue-kick',
    'end-egg': 'x-marin-egg-loot', 'end-cyv': 'x-crucible-reward x-crucible-statue' };
  /* the story does these too: one tick, not two */
  var SAME = { 'x-marin-egg': ['end-egg'], 'x-crucible-cyvion': ['end-cyv', 'cruc-cyv'], 'x-sacrament-warroom': ['sis-war'], 'x-keep-west-door': ['town-gordon2'], 'x-sacrament-randolph': ['town-bounty'], 'x-iona-falls-home': ['town-iona5'] };
  var LOST = ['x-meadows-windmill-door'];   /* nobody has written down where */
  var KIND = W.KIND, all = {}; Object.keys(H.areas).forEach(function (a) { H.areas[a].forEach(function (x) { all[x[0]] = { a: a, x: x }; }); });
  function full() { return !!S.extra.full; }
  function skip() { var k = S.extra.skip; return k && typeof k === 'object' ? k : {}; }
  function finds(id) { return (AT[id] || '').split(' ').filter(Boolean).map(function (i) { var o = all[i]; return [i, o.x[2], 2]; }); }
  function seq(c) { if (!full()) return c.steps; return [].concat.apply([], c.steps.map(function (s) { return [s].concat(finds(s[0])); })); }
  function road() { return [].concat.apply([], D.path.map(function (c) { return seq(c).map(function (s) { return [c, s]; }); })); }
  function reach(l) { var m = -1; l.forEach(function (x, i) { if (!x[1][2] && S.done[x[1][0]]) m = i; }); return m; }   /* how far the story is ticked */
  function next() { /* a chest you walked past does not pull you back: it waits under Left behind */
    if (!full()) return W.nextStep(); var l = road(), m = reach(l), k = skip(); return l.filter(function (x, i) { var s = x[1]; return !S.done[s[0]] && !(s[2] && (i < m || k[s[0]] || s[0] === 'cruc-cyv')); })[0] || null; }
  function last() { if (!full()) return W.lastStep(); var n = next(), l = road(), a = ''; for (var i = 0; i < l.length && !(n && l[i][1][0] === n[1][0]); i++) if (S.done[l[i][1][0]]) a = l[i][1][0]; return a; }
  function left() { var l = road(), m = reach(l), k = skip(); return full() ? l.filter(function (x, i) { var s = x[1]; return s[2] && s[0] !== 'cruc-cyv' && !S.done[s[0]] && (i < m || k[s[0]]); }) : []; }
  function sum(c) { var l = [].concat.apply([], c.steps.map(function (s) { return finds(s[0]); })); return [l.filter(function (x) { return S.done[x[0]]; }).length, l.length]; }

  function same() { var ch = 0; Object.keys(SAME).forEach(function (x) { if (!S.done[x] && SAME[x].some(function (s) { return S.done[s]; })) { S.done[x] = 1; ch = 1; } }); return ch; }
  W.onset = function (id, on) { /* guide.js calls this for every tick */ if (on) { if (skip()[id]) delete S.extra.skip[id]; } else Object.keys(SAME).forEach(function (x) { if (SAME[x].indexOf(id) >= 0 && !SAME[x].some(function (s) { return s !== id && S.done[s]; })) delete S.done[x]; }); if (on) Object.keys(SAME).forEach(function (x) { if (SAME[x].indexOf(id) >= 0) S.done[x] = 1; }); };
  same(); var swap0 = W.swap; W.swap = function (n) { swap0(n); same(); };

  W.weave = { full: full, seq: seq, road: road, next: next, last: last, left: left, sum: sum, finds: finds, skip: skip,
    get: function (id) { return all[id]; }, tag: function (id) { return all[id] ? KIND[all[id].x[1]] : ''; }, dir: function (id) { return all[id] && all[id].x[3] ? { d: all[id].x[3], far: 0 } : null; },
    pass: function (id) { if (!S.extra.skip || typeof S.extra.skip !== 'object') S.extra.skip = {}; S.extra.skip[id] = 1; W.save(); } };
  W.weaveSwitch = function (small) { var f = full(); return '<div class="wvs"><div class="seg two" role="group" aria-label="What to follow"><button type="button" data-weave="0" aria-pressed="' + !f + '">Story only</button><button type="button" data-weave="1" aria-pressed="' + f + '">100%</button></div>' + (small ? '' : '<p class="small">' + (f ? 'Chests, secrets and shortcuts now stand between the story steps, here, on Home and in Play mode.' : 'Tap 100% to put every chest, secret and shortcut between the story steps, where you walk past them.') + '</p>') + '</div>'; };
  W.weaveLeft = function () { var n = left().length; return n ? '<a class="lk" href="#full/left"><span class="tx"><b>Left behind: ' + n + (n > 1 ? ' finds' : ' find') + '</b><span>Pick them up when you are near, or never</span></span></a>' : ''; };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-weave]'); if (b) { var v = b.getAttribute('data-weave'); if (v === '1') S.extra.full = 1; else delete S.extra.full; W.save(); W.redraw(); var q = W.view.querySelector('[data-weave="' + v + '"]'); if (q) q.focus({ preventScroll: true }); W.toast(v === '1' ? '100% is on. Your ticks are all still here.' : 'Story only. Your ticks are all still here.'); return; }
    var k = e.target.closest('[data-pass]'); if (k) { var id = k.getAttribute('data-pass'), sh = W.$('sheet'); W.weave.pass(id); if (sh) sh.close(); W.redraw(); if (W.playShow) W.playShow(id); var t = W.view.querySelector('[data-tick]'); if (t && !document.querySelector('dialog[open]')) t.focus({ preventScroll: true }); W.toast('Skipped. It waits under Left behind.', function () { delete S.extra.skip[id]; W.save(); W.redraw(); }); }
  });
  window.NRFTW_WEAVE = { at: AT, same: SAME, lost: LOST };
})();
