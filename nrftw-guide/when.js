/* Wicked Guide: when to upgrade or buy what (#me/when), by part of the story or by shop.
   Ticks are normal ones in S.done. Ids that start with w- are new here; the others belong to the town plan, the Crucible and the 100% lists.
   The timing is our own advice. Facts come from the makers' notes and guides, and each line says so when they disagree. */
(function () {
  'use strict';
  var W = window.WG, D = W.D, S = W.S, M = window.NRFTW_ME, E = W.ME, P = W.pics, esc = W.esc, md = W.md;
  var SHOP = { danos: ['Danos', 'Buildings', 'Danos'], house: ['Your house', 'Bought at the sign by its door', 'Health'], fil: ['Fillmore', 'Weapons', 'Fillmore'], mira: ['Mira and Meri', 'Armour', 'Defensive'], ele: ['Eleanor', 'Runes, gems and enchanting', 'Gems'], watch: ['The Watcher', 'Bag space and slots, for Plague Ichor', 'The Watcher'], sen: ['The Seneschal', 'Crucible unlocks, for Gloamseed', 'Effects'], gor: ['Gordon and Marin Village', 'Food and cheap materials', 'Stamina'] };
  /* part of the story: [id, name, short line, chapters, items, wait]. An item: [id or ids, shop, what, why, page] */
  var PART = [
    ['sac1', 'Before Sacrament', 'Nothing costs much yet. Collect and keep.', ['sac1'], [
      ['w-keep-repair', 'fil', 'Let Fillmore repair your gear before you leave Mariner’s Keep', 'He does it for free while he is there. In town you pay.', '']],
      ['Selling wood, ore or clay. The town needs all of it.', 'Using an Ember. You will replace this gear soon.']],
    ['town', 'Your first days in Sacrament', 'One good weapon, a bit of bag space and a bed.', ['town', 'cruc'], [
      ['w-weapon-1', 'fil', 'Upgrade your main weapon three times', 'It is the biggest jump in damage you can buy. Do one weapon only. Fillmore also sells a few ingots and a Weapon Shard every day.', 'me/list'],
      [['y-build-stairs', 'y-build-grinnich-1', 'y-build-study', 'y-build-pantry'], 'danos', 'Build the first four: the stairs, Grinnich, Danos’ Study and Gordon’s Pantry', 'They take only pine, copper and clay, and they are done in seconds.', 'me/town'],
      ['town-ichor', 'watch', 'First Plague Ichor: more room for resources', 'Warrick drops one. Wood and ore fill your bag first. Your next Ichor can go to a ring slot, once you own a second ring.', ''],
      ['y-house-first', 'house', 'Buy a small house: The Knot or The Hovel', 'About 8 to 12 silver. A bed gives you extra health, and chests keep your materials. You can sell it again later. The Hovel asks for A Small Mercy first.', 'me/town'],
      ['y-cruc-heal', 'sen', 'Play the Crucible once and buy Echo Heal', '10 Gloamseed, in the safe room at chamber 5. Don’t wait for a high level.', 'me/crucible'],
      ['y-cruc-corpus', 'sen', 'Then buy Iron Corpus', '20 Gloamseed. Now you can move points you placed wrong, for Fallen Embers.', 'me/crucible']],
      ['Enchanting early gear at Eleanor. You find better pieces every hour.', 'Upgrading armour. Wait for a piece you want to keep.', 'The Homestead and The Manor. They cost 30 silver or more.', 'Spending Fallen Embers. They are rarer early on since the Together update.']],
    ['mid', 'During the two big quests', 'Iron and spruce arrive, and shops grow.', ['servant', 'rats'], [
      [['y-build-smithy', 'y-build-sawmill'], 'danos', 'Build Fillmore’s Smithy and Whittacker’s Shack', 'You need Iron Ore from Nameless Pass. They make the ingots and planks for everything later.', 'me/town'],
      ['w-weapon-2', 'fil', 'Take your weapon to tier 2', 'Four to six upgrades in all. This wants iron. If you found a clearly better weapon, start with that one instead.', 'me/list'],
      ['w-armour-1', 'mira', 'Upgrade the chest and leg pieces you plan to keep', 'Those two carry most of your armour. The rest can wait.', 'me/list'],
      ['w-gem-1', 'ele', 'Put a Ruby in your weapon', 'Fire works on the bosses of both quests. If you have no Ruby, a fire oil from Markos does the same for a minute.', 'me/slot-w0'],
      ['w-ichor-2', 'watch', 'Next Plague Ichor: a ring slot, then room for gear', 'The Riven Twins and Darak each drop some.', ''],
      ['w-gordon', 'gor', 'Buy Gordon’s recipes before you finish both quests', 'He leaves town after the second one, and sells nothing until you rescue him.', 'more/food'],
      ['y-cruc-unique-echoes', 'sen', 'Crucible: buy Unique Echoes', '30 Gloamseed. Worth it once you get past chamber 5 most of the time.', 'me/crucible']],
      ['Tier 3 weapons. They ask for monster parts you can’t get yet.', 'Gems in armour you will soon replace.', 'Level 3 shops. They need silver and birch from the later areas.']],
    ['late', 'Before the Meadows and Marin Woods', 'Your build is clear now, so spend on it.', ['sisters', 'roots'], [
      ['w-enchant', 'ele', 'Enchant pieces you want to keep', 'Do it to a plain white piece. It turns blue or purple, with random effects. Purple is stronger but has one bad effect.', 'me/gear'],
      ['w-runes', 'ele', 'Fill the rune slots on your weapon', 'Taking a rune out of an enchanted weapon destroys the weapon, so choose first. Ilaria sells runes for kicks, throws and traps.', 'me/gear'],
      ['w-marin', 'gor', 'Shop in Marin Village when you get there', 'Materials cost about a quarter less than in Sacrament.', 'more/shops'],
      [['y-build-study-2', 'y-build-fillmore-2', 'y-build-tailor'], 'danos', 'Build Danos’ Study 2, Fillmore’s Smithy 2 and the tailors', 'Better stock, and faster furnaces and sawmills. Pick the shop of your own build first.', 'me/town'],
      ['w-ichor-3', 'watch', 'Next Plague Ichor: a higher food limit', 'One more meal in a fight helps on every boss from here.', ''],
      [['y-cruc-scavenged', 'y-cruc-mending'], 'sen', 'Crucible: buy Scavenged Remains and Sacred Mending', '20 Gloamseed each. The Seneschal then sells Fallen Embers and repairs your gear during a run.', 'me/crucible']],
      ['Exalting. It needs Torn materials from after the story.', 'Radiant and Sublime Embers. Keep them for your final gear.']],
    ['faith', 'Before the last quest', 'Get everything ready for the last boss.', ['faith'], [
      ['w-weapon-3', 'fil', 'Take your weapon to tier 3', 'It wants silver, and monster parts such as Siren or Boar parts.', 'me/list'],
      ['w-armour-2', 'mira', 'Bring your whole armour set to tier 2', 'Helmet and gloves too, now that you know your set.', 'me/list'],
      ['w-gem-2', 'ele', 'Put lightning or ice in your weapon', 'A Quartz or a Sapphire, for the Winged Brood.', 'me/slot-w0'],
      ['y-house-comfort', 'house', 'Reach 50 comfort and sleep before you go', 'That gives 40 health, 5 stamina and 20 focus for 50 minutes. Dying takes it away.', 'me/town']],
      ['Gold and unique weapons you can’t use well yet. Your upgraded one is better.', 'Exalting. It opens after the story.']],
    ['end', 'After the story', 'Now the rare things are worth using.', ['end'], [
      ['w-final', 'ele', 'Finish one weapon: effects first, then gems', 'Use Fallen Embers until the effects are right. A Radiant Ember then makes your favourite one stronger.', 'more/endgame'],
      ['end-exalt', 'watch', 'Exalt that weapon, as the very last thing', 'After this only a Void Ember can change it. It must be fully upgraded, with every slot filled.', 'more/endgame'],
      ['y-house-homestead', 'house', 'Move to The Homestead', 'About 30 silver, close to Danos, with room for every crafting table. Sell the small house.', 'me/town'],
      [['y-build-study-3', 'y-build-eleanor-3'], 'danos', 'Build the level 3 shops you use', 'Eleanor’s third level adds gems. The others can wait.', 'me/town'],
      ['y-cruc-cleanse', 'sen', 'Crucible: buy World Cleanse', '20 Gloamseed. It clears outbreaks when they get too much.', 'me/crucible']],
      ['Exalting something you may replace. The materials don’t come back.']]
  ];
  function ids(x) { return Array.isArray(x[0]) ? x[0] : [x[0]]; }
  function did(x) { return ids(x).filter(function (i) { return S.done[i]; }).length; }
  function ok(x) { return did(x) === ids(x).length; }
  function partOf(ch) { for (var i = 0; i < PART.length; i++) if (PART[i][3].indexOf(ch) >= 0) return i; return PART.length - 1; }
  function now() { var n = W.nextStep(); return n ? partOf(n[0].id) : PART.length - 1; }
  function left(i) { return PART[i][4].filter(function (x) { return !ok(x); }); }
  var by = 'story';

  function row(x, tag) { /* one tick per row. A row for several buildings ticks them all */
    var l = ids(x), n = did(x), d = n === l.length, to = x[4] === 'me/list' || x[4] === 'me/slot-w0' ? E.me() ? x[4] : 'me/gear' : x[4];
    return '<li' + (d ? ' class="ok"' : '') + '><label><input type="checkbox" data-when="' + l.join(' ') + '"' + (d ? ' checked' : '') + '><span class="t"><small>' + esc(tag || SHOP[x[1]][0]) + (l.length > 1 && n && !d ? ', ' + n + ' of ' + l.length + ' done' : '') + '</small><b>' + esc(x[2]) + '</b><span>' + esc(x[3]) + '</span></span></label>' + (to ? '<a class="arr" href="#' + to + '" aria-label="Open: ' + esc(x[2]) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></a>' : '') + '</li>'; }
  function rows(l, tag) { return '<ul class="steps when">' + l.map(function (x) { return row(x, tag && tag(x)); }).join('') + '</ul>'; }
  function wait(l) { return W.box('warnbox', 'Wait with this', W.list(l)); }

  function story() {
    var i = now(), p = PART[i], a = left(i), old = []; PART.slice(0, i).forEach(function (q, k) { left(k).forEach(function (x) { old.push(x); }); });
    var h = '<section class="wnow"><p class="lab">You are here</p><h2>' + esc(p[1]) + '</h2><p>' + esc(p[2]) + '</p>' + (a.length ? rows(p[4]) : '<p class="good">All done for this part. Carry on with the story.</p>') + wait(p[5]) + '</section>';
    if (old.length) h += '<h2>Skipped earlier</h2><p>Still worth it, unless you moved past it.</p>' + rows(old);
    if (i < PART.length - 1) h += PART.slice(i + 1).map(function (q) { return '<h2>' + esc(q[1]) + '</h2><p>' + esc(q[2]) + '</p>' + rows(q[4]) + wait(q[5]); }).join('');
    if (i) h += '<h2>What you did already</h2>' + (PART.slice(0, i).some(function (q) { return q[4].some(ok); }) ? rows([].concat.apply([], PART.slice(0, i).map(function (q) { return q[4].filter(ok); }))) : '<p>Nothing ticked yet.</p>');
    return h; }
  function shops() { var c = now(); return Object.keys(SHOP).map(function (k) { var l = []; PART.forEach(function (p, i) { p[4].forEach(function (x) { if (x[1] === k) l.push([x, i]); }); }); return '<h2>' + esc(SHOP[k][0]) + '</h2><p>' + esc(SHOP[k][1]) + '.</p>' + rows(l.map(function (z) { return z[0]; }), function (x) { var i = l.filter(function (z) { return z[0] === x; })[0][1]; return ok(x) ? 'Done' : i === c ? 'Now' : i < c ? 'You can do this already' : 'Later: ' + PART[i][1].charAt(0).toLowerCase() + PART[i][1].slice(1); }); }).join(''); }
  W.whenPage = function (h) {
    var nv = E.nav('when');
    return '<div class="page">' + nv + '<h1>When to upgrade</h1><p class="lead">What to buy or improve now, and what to leave for later. It follows your story ticks.</p><div class="seg two" role="group" aria-label="Sort by">' + [['story', 'By story', 'What to do now'], ['shop', 'By shop', 'Who to visit']].map(function (x) { return '<button type="button" data-wby="' + x[0] + '" aria-pressed="' + (by === x[0]) + '"><b>' + x[1] + '</b><span>' + x[2] + '</span></button>'; }).join('') + '</div>' + (by === 'story' ? story() : shops()) +
      '<p class="small">The order is our own advice, from the makers’ notes and several guides. We have not played it. Prices change with updates, so trust the screen in your game.</p>' + W.sure(1) + '</div>'; };

  /* ==== where you meet it: one button on the first town step of each part, one line on a chapter page, one in the leaving list ==== */
  var AT = { 'town-danos': 1, 'serv-lucian': 1, 'rats-winnick': 1, 'town-caro': 1, 'sis-dog': 1, 'roots-will': 1, 'faith-rook': 1, 'end-watch': 1 };
  function find(id) { for (var i = 0; i < D.path.length; i++) if (D.path[i].steps.some(function (s) { return s[0] === id; })) return partOf(D.path[i].id); return 0; }
  function things(n) { return n + (n === 1 ? ' thing' : ' things'); }
  W.whenBtn = function (id) { if (!AT[id]) return ''; var n = left(find(id)).length; return n ? '<a class="btn" href="#me/when">Worth upgrading now: ' + things(n) + '</a>' : ''; };
  W.whenLeft = function (id) { return left(find(id)).length; };
  W.whenRow = function (ch) { var i = partOf(ch), n = left(i).length; return '<div class="small2">' + W.go2('me/when', 'Upgrade', 'What to upgrade in this part', n ? things(n) + ' worth buying: ' + esc(left(i).slice(0, 2).map(function (x) { return SHOP[x[1]][0]; }).filter(function (x, k, l) { return l.indexOf(x) === k; }).join(', ')) + (n > 2 ? ' and more' : '') : 'All done') + '</div>'; };

  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-wby]'); if (!b) return; by = b.getAttribute('data-wby'); W.redraw(); E.focusOn('[data-wby="' + by + '"]'); });
  document.addEventListener('change', function (e) {
    var a = e.target.getAttribute && e.target.getAttribute('data-when'); if (!a) return; var l = a.split(' '), on = e.target.checked, was = l.map(function (i) { return !!S.done[i]; }), at = [].indexOf.call(document.querySelectorAll('[data-when]'), e.target);
    l.forEach(function (i) { W.set(i, on); }); W.redraw(); var all = document.querySelectorAll('[data-when]'), to = document.querySelector('[data-when="' + a + '"]'); if (!to || !to.offsetParent) to = [].filter.call(all, function (x, k) { return x.offsetParent && k >= at; })[0] || all[0]; if (to) to.focus({ preventScroll: true });
    W.toast(on ? 'Ticked.' : 'Tick taken off.', function () { l.forEach(function (i, k) { W.set(i, was[k]); }); W.redraw(); }); });
  var bm = W.moreIndex; W.moreIndex = function (idx, strip) { bm(idx, strip); idx.push(['me/when', 'When to upgrade: gear, house, shops, runes', 'My character', strip([PART.map(function (p) { return [p[1], p[4].map(function (x) { return [x[2], x[3], SHOP[x[1]][0]]; }), p[5]]; }), 'what to buy first, priority, vendors, silver, Plague Ichor, bag space'])]); };
  window.NRFTW_WHEN = { parts: PART, shops: SHOP, at: AT, now: now };
})();
