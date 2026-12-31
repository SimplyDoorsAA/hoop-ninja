/* Wicked Guide: game words. A word with a dotted line under it opens a short explanation. All of them are on one page (#words). */
(function () {
  'use strict';
  var W = window.WG, esc = W.esc;
  /* id, word, what to look for in a step, what it means, a page with more, its name */
  var L = [
    ['whisper', 'Whisper', 'Whispers?', 'A checkpoint. You touch it once to wake it. From there you can travel to Sacrament. Resting there brings enemies back. If you die, you return to the last one.', 'places', 'See them on the map'],
    ['ichor', 'Plague Ichor', 'Plague Ichor', 'A rare thing bosses drop. The Watcher in the Rookery swaps it for more bag space.', '', ''],
    ['rune', 'Rune', '\\b[Rr]unes?\\b', 'A special move that sits in your weapon. Most runes cost focus. Eleanor in Sacrament sells them and moves them.', '', ''],
    ['focus', 'Focus', '\\b[Ff]ocus\\b', 'The bar that pays for runes and spells. It fills when you hit enemies or parry.', '', ''],
    ['stamina', 'Stamina', '\\b[Ss]tamina\\b', 'The bar that hitting, blocking, dodging and swimming use up. It fills again when you stop for a moment.', '', ''],
    ['load', 'Equip load', '\\b[Ee]quip load\\b', 'How much weight you can wear. Too much makes your dodge slow.', 'gear/weight', 'Weight and dodging'],
    ['parry', 'Parry', '\\b[Pp]arr(?:y|ies|ying)\\b', 'Knocking an attack away at the exact moment it lands. It gives you focus. The game’s controls page shows the button. Rolling away is easier at first.', '', ''],
    ['stagger', 'Stagger and poise', '\\b(?:[Ss]tagger(?:s|ed|ing)?|[Pp]oise)\\b', 'Poise is how well someone keeps standing when hit. When it breaks, they stagger: they stop for a moment and can’t fight back.', '', ''],
    ['bounty', 'Bounty', '\\b[Bb]ount(?:y|ies)\\b', 'A small job with a reward, from Captain Randolph in Sacrament.', 'timers', 'What comes back'],
    ['crucible', 'The Crucible', '\\bCrucible\\b', 'A run of fight rooms with a boss at the end. It opens through a side quest in Sacrament.', 'me/crucible', 'The Crucible guide'],
    ['echoes', 'Echoes and Traces', '\\b(?:Echoes|Traces)\\b', 'Only in the Crucible. Enemies drop Traces, and you spend them on Echoes, bonuses that last for that one run.', 'me/crucible', 'The Crucible guide'],
    ['gloamseed', 'Gloamseed', '\\bGloamseed\\b', 'Money from the Crucible that you keep after a run. The Seneschal takes it, in the safe room halfway through.', 'me/crucible', 'The Crucible guide'],
    ['ember', 'Embers', '\\b(?:Fallen |Essence |Radiant |Sublime |Void )?Embers?\\b', 'Rare stones that change the effects on a piece of gear. Keep them until late in the story.', 'gear/embers', 'Embers and exalting'],
    ['pest', 'Pestilence', '\\b(?:Pestilence|[Oo]utbreaks?)\\b', 'After the story, whole areas get infected. Enemies there hit harder and drop better things.', 'more/endgame', 'Endgame'],
    ['ingot', 'Ingots and planks', '\\b(?:[Ii]ngots?|[A-Z][a-z]+ Planks?)\\b', 'Ore becomes ingots in a furnace, and wood becomes planks at a saw. Most building and crafting asks for these, not the raw thing.', 'me/craft', 'Crafting plan'],
    ['gesture', 'Gesture', '\\b[Gg]estures?\\b', 'A small move your character can do, such as a salute or a bow. A few people and places react to one.', '', '']
  ];
  L.forEach(function (x) { x.re = new RegExp(x[2]); });
  /* html in, html out: the first time a word shows up in a text it becomes a button. Words inside a tag are left alone. */
  W.words = function (html) {
    var left = L.slice(), n = 0;
    return String(html).split(/(<[^>]*>)/).map(function (t) {
      if (t.charAt(0) === '<' || !t) return t; var out = '';
      while (n < 3) { var b = null; left.forEach(function (x) { var m = x.re.exec(t); if (m && (!b || m.index < b.m.index || m.index === b.m.index && m[0].length > b.m[0].length)) b = { x: x, m: m }; }); if (!b) break;
        out += t.slice(0, b.m.index) + '<button type="button" class="wd" data-w="' + b.x[0] + '">' + b.m[0] + '</button>'; t = t.slice(b.m.index + b.m[0].length); left.splice(left.indexOf(b.x), 1); n++; }
      return out + t;
    }).join('');
  };
  function more(x) { return x[4] ? '<a class="btn" href="#' + x[4] + '">' + esc(x[5]) + '</a>' : ''; }
  function show(b) {
    var x = L.filter(function (y) { return y[0] === b.getAttribute('data-w'); })[0]; if (!x || W.$('sheet')) return; var o = document.createElement('dialog'); o.id = 'sheet'; o.className = 'wsh'; o.setAttribute('aria-labelledby', 'sh-t');
    o.innerHTML = '<h2 id="sh-t">' + esc(x[1]) + '</h2><p>' + esc(x[3]) + '</p><div class="row"><button type="button" class="btn main" data-wx>Got it</button>' + more(x) + '<a class="btn" href="#words">All game words</a></div>';
    document.body.appendChild(o); o.addEventListener('close', function () { setTimeout(function () { ['toast', 'said'].forEach(function (i) { if (o.contains(W.$(i))) document.body.appendChild(W.$(i)); }); o.remove(); if (b.isConnected) b.focus({ preventScroll: true }); }, 0); });
    o.addEventListener('keydown', function (e) { e.stopPropagation(); }); o.addEventListener('cancel', function (e) { e.stopPropagation(); });
    o.addEventListener('click', function (e) { var r = o.getBoundingClientRect(); if (e.target.closest('[data-wx]') || e.target === o && (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right)) o.close(); }); o.showModal(); o.querySelector('[data-wx]').focus({ preventScroll: true });
  }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-w]'); if (b) { e.preventDefault(); show(b); } });
  W.PAGES.words = function () { return '<div class="page"><a class="up" href="#more">More</a><h1>Game words</h1><p class="lead">In the steps, tap a word with a dotted line under it to see the same thing.</p><ul class="wds">' + L.map(function (x) { return '<li id="wd-' + x[0] + '" tabindex="-1"><h2>' + esc(x[1]) + '</h2><p>' + esc(x[3]) + '</p>' + (x[4] ? '<a href="#' + x[4] + '">' + esc(x[5]) + '</a>' : '') + '</li>'; }).join('') + '</ul></div>'; };
  var bm = W.moreIndex; W.moreIndex = function (idx, strip) { bm(idx, strip); L.forEach(function (x) { idx.unshift(['words/' + x[0], x[1], 'What the word means', x[3]]); }); };
})();
