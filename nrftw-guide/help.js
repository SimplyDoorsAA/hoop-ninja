/* Wicked Guide: three small helpers that open on top of the page.
   "It’s not here" on every story step, a card for each boss, and a check before you leave town. Nothing here is saved.
   The checks per step are our own advice unless the step itself says otherwise. */
(function () {
  'use strict';
  var W = window.WG, D = W.D, S = W.S, B = window.NRFTW_BUILDS.loadouts, esc = W.esc, md = W.md;
  function find(id) { for (var i = 0; i < D.path.length; i++) for (var k = 0; k < D.path[i].steps.length; k++) if (D.path[i].steps[k][0] === id) return [D.path[i], D.path[i].steps[k], i, k]; return null; }

  /* ==== what to check when something is missing: only for steps where we know more ==== */
  var MISS = {
    'town-market': ['The market square is the open space in the middle of the city, not the gate where you came in.'],
    'cruc-elsa': ['She stands up the stairs, not in the market itself.', 'One wiki says she comes only after Servant of God. If you can’t find her, do that chapter first and come back.'],
    'cruc-roan': ['Roan has nothing new? The class test version has a second run between Elsa and Roan. Step into the pool once more, then ask him again.', 'Look at the top of the Rookery, near the Watcher.'],
    'cruc-tome': ['You must have asked him about Elsa’s inscription first.', 'Get on with Servant of God. A moderator on the makers’ forum said in February 2026 that this quest waits for it.', 'Look for him in the town square, near Danos, and then at the Rookery. Guides for the live game name both.', 'Leave Sacrament through a gate, come back and look again.', 'One player who did this after Faith and Flame never got the book. We found no fix, and the story doesn’t need it.'],
    'serv-lucian': ['He is by the cook fire just south of the marketplace. The big closed church doors are not part of this quest.', 'Is Servant of God already in your quest list? Pick it and press Show on map. If it points to Nameless Pass, tick this step.'],
    'serv-finley': ['Look for the cage with the key before you look for the cell. The cages hang on the upper level, past the catwalk.', 'You can skip Finley. The story doesn’t need him.'],
    'serv-altar': ['Look for Madrigal Seline in the Twins’ chamber, then where you first met her at the Mountain Gate. That is where a stuck player found her.'],
    'rats-winnick': ['Start at Danos, take the stairs up and look to the left.'],
    'rats-darak1': ['Go west from the Whisper until you see the burning gate. The soldiers stand in front of him.'],
    'rats-guards': ['Talk to Winnick and then Odessa first. They send you to him.'],
    'rats-drain': ['Come to the cove from the south.', 'One guide says Rattigan is there at night. Wait for the game’s night and look again.', 'You must have freed him with the cage key first.'],
    'town-caro': ['Both Servant of God and Of Rats and Raiders must be finished.', 'Ellsworth’s speech plays in the square where Danos stands. Walk through it.', 'If the speech doesn’t play, talk to Madrigal Seline at the Mountain Gate. That fixed it for one player.'],
    'town-gordon1': ['Gordon is there only after Ellsworth’s speech and a talk with Caroline.', 'He is at the very top of the tower, across the broken bridge.'],
    'sis-dog': ['Both Servant of God and Of Rats and Raiders must be finished.', 'Walk through the square where Danos stands, to hear Ellsworth’s speech.', 'If the speech doesn’t play, talk to Madrigal Seline at the Mountain Gate. That fixed it for one player.'],
    'sis-war': ['If the door is shut, talk to Winnick just outside it, then go in. That worked for one player.', 'Don’t go to the Lowland Meadows until you have seen this scene.'],
    'sis-boss': ['This comes after the reservoir. Check that you pulled the main lever in the lumber mill.'],
    'roots-will': ['Finish Servant of God. For one player, Will’s quest started as soon as it was done.', 'Go to the War Room, talk to Winnick outside, and watch the scene with Ellsworth.', 'If you finished The Weeping Sisters before the War Room, this may be a known bug. We found no confirmed fix, so report it on the makers’ forum.'],
    'roots-village': ['If the village gate is closed, you may not have Will’s quest yet. Talk to him at the smithy in Sacrament.'],
    'roots-egg': ['Meet Irmgard in her cave first. Odessa gives you the egg only after that.'],
    'faith-rook': ['Both The Weeping Sisters and Roots That Bind must be finished.'],
    'end-watch': ['The story must be finished, with the Watcher told about it.'],
    'end-torn': ['Outbreaks come and go. If your map shows none, one guide says a new one comes within about a day.']
  };
  var KIND = {
    talk: ['People walk around. Look within a few steps, up the nearest stairs and inside the nearest door.', 'Come back at another time of the game’s day.'],
    key: ['Open your bag and look at your key items. You may have picked it up already.'], item: ['Open your bag. You may have picked it up already.'], tool: ['Open your bag and look at your key items. You may have picked it up already.'],
    lever: ['Look above and below you. Levers here often sit on another level.', 'It may be pulled already. See if the way is open.'], puzzle: ['Go back to the last Whisper and follow the step again from there.'],
    water: ['It may be done already. See if the water has moved.'], boss: ['If you beat this boss before, it stays dead. Tick the step.'],
    whisper: ['Look for a blue glow. Whispers often stand just off the path.'], climb: ['Look behind you and higher up. The way often starts just out of view.'], cave: ['The way in can hide behind plants or a wall you can break.']
  };
  function before(x) { /* main steps you haven’t ticked that come first. The Crucible is on its own */
    var l = []; D.path.forEach(function (c, i) { if (i > x[2] || c.id === 'cruc' && x[0].id !== 'cruc') return; c.steps.forEach(function (s, k) { if (!s[2] && !S.done[s[0]] && (i < x[2] || k < x[3])) l.push([c, s]); }); }); return l; }

  W.miss = function (id, big) {
    var on = !!S.flags[id], x = find(id), nm = 'It’s not here' + (x ? ': ' + x[1][1].replace(/\*\*/g, '').slice(0, 70) : '');
    return '<button type="button" class="flg miss' + (big ? ' btn' : '') + '" data-flag="' + esc(id) + '" data-miss data-say="It’s not here" aria-pressed="' + on + '"' + (big ? '' : ' aria-label="' + esc(nm) + '" title="It’s not here"') + '><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.300 9.300a2.800 2.800 0 1 1 4.200 2.500c-1 .6-1.500 1.100-1.500 2.200M12 17h.01"/></svg>' + (big ? '<span>' + (on ? 'Flagged' : 'It’s not here') + '</span>' : '') + '</button>'; };

  /* ==== one sheet for all three ==== */
  function sheet(cls, html, from) {
    if (W.$('sheet')) return; var o = document.createElement('dialog'), again = from && ['data-flag', 'data-bcard', 'data-leave'].filter(function (a) { return from.hasAttribute(a); }).map(function (a) { return '[' + a + '="' + from.getAttribute(a) + '"]'; })[0];
    o.id = 'sheet'; o.className = 'hsh ' + cls; o.setAttribute('aria-labelledby', 'sh-t'); o.innerHTML = html; document.body.appendChild(o);
    o.addEventListener('close', function () { setTimeout(function () { ['toast', 'said'].forEach(function (i) { if (o.contains(W.$(i))) document.body.appendChild(W.$(i)); }); o.remove(); if (document.querySelector('#sheet')) return; var p = document.querySelector('dialog[open]') || document, b = from && from.isConnected ? from : again && p.querySelector(again); if (b) b.focus({ preventScroll: true }); }, 0); });
    o.addEventListener('keydown', function (e) { e.stopPropagation(); }); o.addEventListener('cancel', function (e) { e.stopPropagation(); });
    o.addEventListener('click', function (e) { var r = o.getBoundingClientRect(), a = e.target.closest('[data-hs]'); if (a) { act(a.getAttribute('data-hs'), o); return; } if (e.target.closest('a[href]')) { o.close(); return; } if (e.target === o && (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right)) o.close(); });
    o.showModal(); o.scrollTop = 0; o.querySelector('.btn.main').focus({ preventScroll: true });
  }
  /* ==== a step you can't finish yet: what it waits for, never just "later" ==== */
  var WAIT = { 'cruc-cyv': [['y-cruc-heal', 'Buy Echo Heal from the Seneschal, 10 Gloamseed', 'me/crucible'], ['w-weapon-2', 'Take your main weapon to tier 2', 'me/when']] };
  W.wait = function (id) { if (S.done[id] || !WAIT[id]) return ''; var l = WAIT[id].filter(function (x) { return !S.done[x[0]]; }), n = W.nextStep(); return l.length ? '<div class="wt"><b>Not yet. First:</b><ul>' + l.map(function (x) { return '<li><a href="#' + x[2] + '">' + esc(x[1]) + '</a></li>'; }).join('') + '</ul>' + (n ? '<a class="btn" href="#path">Go to what you can do now</a>' : '') + '</div>' : ''; };
  function act(k, o) {
    var p = k.split(':'); if (p[0] === 'x') o.close();
    else if (p[0] === 'flag') { o.close(); setTimeout(function () { W.askFlag(p[1]); }, 10); }
    else if (p[0] === 'won') { o.close(); W.set(p[1], true); var b = BOSS[p[1]]; if (!PART[p[1]] && !S.done['boss-' + b]) W.set('boss-' + b, true); W.redraw(); }
  }
  function list(l) { return '<ol class="chk">' + l.map(function (t) { return '<li>' + md(t) + '</li>'; }).join('') + '</ol>'; }

  function missSheet(b) {
    var id = b.getAttribute('data-flag'), x = find(id), fd = !x && W.weave.get(id); if (!x && !fd) { W.askFlag(id); return; }
    if (fd) { sheet('miss1', '<h2 id="sh-t">It’s not here</h2><p class="lab">' + esc(W.weave.tag(id)) + (W.where(id) ? ', ' + esc(W.where(id)) : '') + '</p><p>Check these in order:</p>' + list([fd.x[5] ? 'The game’s own map files show this one. Open the map to see the exact spot.' : fd.x[4] > 1 ? 'Two sources name this one, but none gives an exact spot.' : 'Only one source names this one, so the spot may be a little off.', 'Look one level up and one level down. Many hide behind a wall you can break, or over a ledge.', 'If you opened it before, it stays empty. Tick it.']) + '<div class="row bar"><button type="button" class="btn main" data-hs="x">Got it</button>' + (S.done[id] || !W.weave.full() ? '' : '<button type="button" class="btn" data-pass="' + esc(id) + '">Skip it</button>') + '<a class="btn" href="#places/at-' + (fd.x[5] || 'p-' + fd.a) + '">See the map</a><button type="button" class="btn" data-hs="flag:' + esc(id) + '">The guide is wrong here</button></div>', b); return; }
    var t = W.stop(id), own = MISS[id] || [], gen = t && KIND[t.stop.icon] || [], open = before(x), l = own.slice();
    if (open.length) l.push('You haven’t ticked ' + (open.length === 1 ? 'one step' : open.length + ' steps') + ' before this. People and doors often wait for them. First one: “' + open[0][1][1].replace(/\*\*/g, '').split('. ')[0].replace(/\.$/, '') + '.”');
    gen.forEach(function (g) { if (l.length < 4) l.push(g); }); if (l.length < 3) l.push('Look at the quest in the game’s own journal. If it names another place, trust the game.');
    var at = W.where(id);
    sheet('miss1', '<h2 id="sh-t">It’s not here</h2><p class="lab">' + esc(x[0].title) + (at ? ', ' + esc(at) : '') + '</p><p>Check these in order:</p>' + list(l) + '<div class="row bar"><button type="button" class="btn main" data-hs="x">Got it</button>' + (open.length ? '<a class="btn" href="#path/' + open[0][0].id + '/' + open[0][1][0] + '">Show the step I missed</a>' : W.pinOf(id) ? '<a class="btn" href="#places/at-' + W.pinOf(id).id + '">See the map</a>' : '') + '<button type="button" class="btn" data-hs="flag:' + esc(id) + '">The guide is wrong here</button></div>', b);
  }

  /* ==== boss cards ==== */
  var BOSS = { 'sac1-warrick': 'warrick', 'cruc-cyv': 'echo', 'serv-twins': 'twins', 'rats-darak1': 'darak', 'rats-darak2': 'darak', 'sis-boss': 'huntress', 'roots-boss': 'caretaker', 'faith-boss': 'brood', 'end-egg': 'egg', 'end-cyv': 'echo' }, PART = { 'rats-darak1': 1 };
  var HIT = { warrick: 'When he stops his combo. One or two hits, then back off.', twins: 'After each slow swing of the pole, from their side or back.', darak: 'While he rests after a combo, from behind him.', huntress: 'After a heavy lunge, or while spots cover the ground.', caretaker: 'Go for the Caretaker. Hitting him also hurts the Tusk while it lives.', brood: 'When it lands. Never chase it in the air.', echo: 'After a full combo, or after the fourth purple orb.', egg: 'After the fourth swing, not between swings.' };
  function bossCard(b) {
    var id = b.getAttribute('data-bcard'), x = W.by(D.bosses, BOSS[id]), l = B[x.id];
    sheet('bcd', '<img src="art/boss-' + x.id + '.jpg" alt="" width="1200" height="675"><h2 id="sh-t">' + esc(x.name) + '</h2>' + (PART[id] ? '<p>First of two fights. He runs away once he has lost about a quarter of his health.</p>' : '') +
      '<h3>Bring</h3><ul>' + l.bring.slice(0, 3).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul><h3>Hit</h3><p>' + esc(HIT[x.id]) + '</p><h3>When you see it, do this</h3><dl class="see">' + x.moves.slice(0, 5).map(function (m) { return '<div><dt>' + esc(m[0]) + '</dt><dd>' + esc(m[1]) + '</dd></div>'; }).join('') + '</dl><h3>Don’t</h3><p>' + esc(l.avoid.replace(/^Don’t (.)/, function (m, c) { return c.toUpperCase(); })) + '</p>' +
      '<div class="row bar"><button type="button" class="btn main" data-hs="x">I’m ready</button>' + (S.done[id] ? '' : '<button type="button" class="btn" data-hs="won:' + id + '">' + (PART[id] ? 'He ran away' : 'I won') + '</button>') + '<a class="btn" href="#bosses/' + x.id + '">Practise first</a></div>', b);
  }

  /* ==== before you leave town. [why this trip needs it] ==== */
  var FOOD = 'Cook a full stack of food. Mushroom Soup is enough early on.', FIX = 'Repair your gear.';
  var LEAVE = {
    'town-gordon1': ['the Shallows and Mariner’s Keep', ['There are long drops here, so take your time on the ladders.']],
    'serv-pass': ['Nameless Pass and the Quarry', ['Pack a **torch**. The cave west of the Quarry is dark and full of wolves.', 'Pack fire for the boss: a **Ruby** in your weapon, or a fire oil from Markos.']],
    'rats-darak1': ['Orban Glades', ['Leave room in your bag. You come straight back to town after this fight.']],
    'rats-drain': ['the Black Trench', ['This is the longest trip so far. Empty your bag first.', 'Guides say level 8 to 15. If you die a lot, do Servant of God first.', 'Pack fire for your weapon, for the boss at the end.']],
    'sis-meadow': ['the Lowland Meadows', ['**See the War Room scene with Ellsworth first.** Without it, a later main quest may never start.', 'The green water there poisons you. Jump over it.', 'Pack ice or fire for your weapon, for the boss.']],
    'roots-bridge': ['Marin Woods', ['The village on the way has its own shops, about a quarter cheaper than Sacrament.', 'Pack fire or ice for your weapon, for the two bosses at the end.']],
    'faith-orvyn': ['the Mountain Gate', ['Pack a weapon with wide swings, or a bow. The last boss starts as a flock.', 'Pack lightning or ice for that weapon.', 'You can cook and repair once more at the last Whisper before the boss.']]
  };
  function leaveSheet(b) {
    var id = b.getAttribute('data-leave'), x = LEAVE[id], h = W.ME.me(), l = x[1].slice(), mine = [];
    if (id === 'sis-meadow' && S.done['sis-war']) l.shift();
    if (h) W.prep(h).forEach(function (p) { if (/^(pts|pay|best)$/.test(p.id)) mine.push([p.t + '.', p.to]); });
    var row = function (t, to) { return '<li><label><input type="checkbox"><span>' + md(t) + '</span></label>' + (to ? '<a href="#' + to + '">Open</a>' : '') + '</li>'; };
    sheet('leave', '<h2 id="sh-t">Before you leave town</h2><p>You are off to ' + esc(x[0]) + '.</p><ul class="lv1">' + row(FOOD, 'me/now') + row(FIX) + mine.map(function (m) { return row(m[0], m[1]); }).join('') + (W.whenLeft(id) ? row('Look at what is worth upgrading now: ' + W.whenLeft(id) + (W.whenLeft(id) === 1 ? ' thing.' : ' things.'), 'me/when') : '') + l.map(function (t) { return row(t); }).join('') + '</ul><div class="row bar"><button type="button" class="btn main" data-hs="x">I’m ready</button></div>', b);
  }
  W.ready = function (id) {
    if (S.done[id]) return ''; var o = (LEAVE[id] ? '<button type="button" class="btn" data-leave="' + id + '">Before you leave town</button>' : '') + (BOSS[id] ? '<button type="button" class="btn" data-bcard="' + id + '">Get ready for this fight</button>' : '') + W.whenBtn(id); return o && '<div class="row rdy">' + o + '</div>'; };

  document.addEventListener('click', function (e) { /* before kit.js, so a story step shows the checks first. A flagged one opens the flag */
    var m = e.target.closest && e.target.closest('[data-miss]'), b = e.target.closest && e.target.closest('[data-bcard]'), l = e.target.closest && e.target.closest('[data-leave]'); if (!m && !b && !l) return;
    if (m && S.flags[m.getAttribute('data-flag')]) return; e.preventDefault(); e.stopPropagation(); if (m) missSheet(m); else if (b) bossCard(b); else leaveSheet(l);
  }, true);
  window.NRFTW_HELP = { miss: MISS, boss: BOSS, hit: HIT, leave: LEAVE, wait: WAIT };
})();
