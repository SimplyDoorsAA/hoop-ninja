/* Wicked Guide: a small picture for every section, so you can find things by eye. The words always say the same thing, so the pictures are silent for a screen reader.
   BY: the id of a fold, or the address a card opens. SAY: headings and folds, by their words; the first line that fits wins. Pictures: art/th/, made by tools/guide-art/real.py. */
(function () {
  'use strict';
  var W = window.WG, V = W.view;
  var BY = {
    /* cards */
    tonight: 'moon', stuck: 'heart', deaths: 'skull', timers: 'hourglass', words: 'book', 'me/now': 'pot', after: 'altar', coop: 'cups', 'me/when': 'coins', 'me/town': 'house', 'me/craft': 'anvil', 'me/crucible': 'place-crucible', 'me/setup-done': 'sign', 'me/pick': 'helmet',
    news: 'letter', 'me/share': 'frame', 'more/journal': 'journal', move: 'boat', flags: 'flag', classes: 'class-guard', sights: 'compass', 'me/list': 'purse', 'me/goal': 'bow', 'me/sets': 'scales', 'full/left': 'chest', full: 'view-rookery',
    /* More */
    'm-start': 'lantern', 'm-town': 'place-sacrament', 'm-shops': 'purse', 'm-food': 'pot', 'm-houses': 'bed', 'm-respec': 'potion', 'm-crucible': 'echo', 'm-endgame': 'thorns', 'm-coop': 'banner', 'm-beta': 'class-severed', 'm-about': 'scroll', 'm-notes': 'quill', 'm-reset': 'door',
    /* Gear */
    'g-stats': 'stairs', 'g-weight': 'feather', 'g-rarity': 'chest', 'g-now': 'scales', 'g-gems': 'gems', 'g-embers': 'ember',
    /* quests */
    'q-sac': 'place-sacrament', 'q-serv': 'place-pass', 'q-rats': 'place-trench', 'q-sis': 'boss-huntress', 'q-roots': 'boss-warrick', 'q-faith': 'view-windmill', 'q-mercy': 'heart', 'q-gordon': 'cups', 'q-potion': 'potion', 'q-crucible': 'class-unspoken', 'q-blood': 'thorns',
    /* 100% */
    'f-recipes': 'scroll', 'f-rebuilding-sacrament': 'hammer', 'f-houses': 'house', 'f-bounties-and-challenges': 'target', 'f-crucible-upgrades': 'place-crucible', 'f-pestilence': 'thorns', 'f-unique-weapons-and-shields': 'greatsword', 'f-fish-for-cooking': 'fish',
    /* map */
    'l-shallows': 'place-shallows', 'l-keep': 'place-keep', 'l-glades': 'place-glades', 'l-sacrament': 'place-sacrament', 'l-pass': 'place-pass', 'l-marin': 'place-marin', 'l-meadows': 'place-meadows', 'l-under': 'place-trench',
    /* rules and helpers */
    'r-0': 'class-born', 'r-1': 'book', 'r-2': 'coins', 'r-3': 'tree', 'r-4': 'checklist', 'r-5': 'key', 'r-6': 'rune', 'r-7': 'stairs', 'r-8': 'banner', 'r-9': 'door', 'r-10': 'frame', 'r-11': 'boat', 'r-dates': 'hourglass',
    'tm-why': 'compass', 'af-pest': 'thorns', 'b-mine': 'quill', 'b-facts': 'book', 'sc-ipad': 'boat', 'ai-m': 'staff', 'b-tot': 'checklist', 'gl-white': 'gems', 'co-text': 'letter', 'mv-how': 'boat', 'mv-code': 'rune', 'l-carry': 'crate', 'b-sum': 'checklist', 'b-note': 'quill', 'b-swap': 'scales', 'bs-more': 'swords', sunext: 'sign', all24: 'class-guard', 'cl-old': 'stairs', 'q-shot': 'frame',
    'p-plan': 'stairs', 'p-stats': 'heart', 'p-kinds': 'swords', 'p-class': 'class-born',
    'o-tools': 'hammer', 'o-food': 'meat', 'o-potion': 'potion', 'o-m-wood-and-planks': 'planks', 'o-m-fuel': 'logs', 'o-m-ore-ingots-and-stone': 'ore', 'o-m-hides-and-leather': 'hide', 'o-m-thread-and-cloth': 'cloth', 'o-m-monster-parts': 'bones', 'o-m-other-parts': 'crate', 'o-m-research': 'journal', 'o-m-food': 'mushrooms', 'o-m-plants': 'herbs', 'o-m-meat-and-fish': 'fish', 'o-m-embers': 'ember', 'o-m-late-game-parts': 'horn', 'o-m-gems': 'gems'
  };
  var SAY = [
    [/from a picture|who reads it|did this before/, 'frame'], [/scan the words/, 'letter'], [/your numbers|your game shows|your totals/, 'checklist'], [/the whole order|finish it, in this/, 'hammer'], [/weapon to end with/, 'greatsword'], [/bad effect on purple/, 'thorns'], [/white gear/, 'gems'],
    [/born god/, 'class-born'], [/sacrament guard/, 'class-guard'], [/hunters. guild/, 'class-hunters'], [/scuttlers/, 'class-scuttlers'], [/severed hand/, 'class-severed'], [/unspoken/, 'class-unspoken'], [/something else|other hand/, 'gloves'],
    [/whisper/, 'view-whisper'], [/ingots/, 'ingots'], [/equip load|your roll/, 'feather'], [/^focus/, 'staff'], [/^stamina/, 'boots'], [/parry/, 'shield'], [/pestilence|ichor|outbreak/, 'thorns'], [/bount/, 'target'], [/gesture/, 'gloves'], [/gloamseed/, 'herbs'], [/stagger/, 'hammer'], [/^the crucible/, 'place-crucible'],
    [/^make: /, 'pot'], [/you can make/, 'anvil'], [/what you have|from your stash/, 'crate'], [/colour and facet/, 'gems'], [/early rankings|how to win/, 'banner'], [/how classes work/, 'book'], [/stage by stage|which gear/, 'helmet'], [/how do i get there/, 'compass'], [/ideas? to start|from an idea|something new/, 'lantern'], [/practise/, 'target'], [/in the fight/, 'swords'], [/in town/, 'place-sacrament'], [/before sacrament/, 'place-shallows'],
    [/refine it|next for your gear/, 'anvil'], [/ready for you now|lists to finish|your plan|tonight.s goal|^today/, 'checklist'], [/side by side|slot by slot|what changes/, 'scales'], [/saved sets/, 'chest'], [/your tree/, 'tree'], [/who does what|happened/, 'quill'], [/what stops you/, 'heart'], [/first five days/, 'sun'], [/worth finding|^special/, 'chest'], [/area by area|as a list/, 'map'], [/copy (in|from)/, 'boat'], [/your own timer|i cleared/, 'hourglass'], [/game updated/, 'checklist'], [/point your phone/, 'frame'], [/from the lists|more on the list/, 'scroll'], [/while you are in town/, 'purse'],
    [/^(to do now|do this now|next( step)?$|what to do next)/, 'sign'], [/first days/, 'sun'], [/two big quests/, 'swords'], [/before the meadows/, 'place-meadows'], [/last quest/, 'view-windmill'], [/after the story|week|once everything/, 'altar'],
    [/six ways/, 'swords'], [/cyvion/, 'boss-echo'], [/bring to|^bosses/, 'boss-darak'], [/how gear works/, 'helmet'],
    [/adds up|full list/, 'checklist'], [/not sure/, 'sign'], [/^stash/, 'crate'], [/hunting/, 'target'], [/in the world/, 'compass'], [/look ahead/, 'lantern'], [/what.s coming|^coming/, 'moon'], [/good to know|before you/, 'lantern'],
    [/great ?(swords|axes|hammers|maces|clubs)|^greats/, 'greatsword'], [/bows?\b|arrow/, 'bow'], [/sta(ff|ves)|wands?\b|magic/, 'staff'], [/shields?/, 'shield'], [/(sword|dagger|axe|mace|spear|fist|claw|glaive|rapier|scythe|club|hammer|blade|weapon)s?/, 'swords'],
    [/runes?\b/, 'rune'], [/\brings?\b/, 'ring'], [/gems?\b/, 'gems'], [/embers?\b|exalt/, 'ember'], [/effects/, 'scroll'], [/helmets?/, 'helmet'], [/gloves/, 'gloves'], [/legs|boots|pants/, 'boots'], [/armour|chest\b/, 'helmet'],
    [/parts\b/, 'planks'], [/in this order|craft/, 'hammer'], [/upgrad|bigger/, 'anvil'], [/recipes|research/, 'journal'], [/materials|gather/, 'ore'], [/potions?|oils/, 'potion'], [/food|cook|meal/, 'meat'],
    [/next buildings|buildings?/, 'planks'], [/what to put where/, 'chest'], [/which house|houses?/, 'house'], [/comfort/, 'bed'], [/good day|shops?|sells/, 'purse'],
    [/crucible first|how (to|do you) get in/, 'door'], [/get ready|what you need/, 'checklist'], [/one run/, 'stairs'], [/echoes to hope/, 'target'], [/every echo/, 'book'], [/echo/, 'echo'], [/what you keep|rewards?|treasure|drops/, 'chest'], [/rooms/, 'place-crucible'], [/who you fight|enem/, 'skull'],
    [/level|points|stats|attribute/, 'stairs'], [/how (you want )?to fight|fighting|fight plan|attacks|moves/, 'swords'], [/this character|your character/, 'frame'], [/traits?/, 'tree'], [/mixes|together|friends/, 'cups'],
    [/quests?\b/, 'scroll'], [/finds|left behind|secrets?/, 'chest'], [/every place|island/, 'map'], [/road|chapters/, 'compass'], [/seals|journal/, 'journal'], [/live game|class test|new in|versions?/, 'letter'], [/clock|waiting|back/, 'hourglass'], [/flag|mistake/, 'flag'], [/died|death|kills?/, 'skull'], [/way|where/, 'map'], [/tips|help/, 'lantern'], [/costs?|price|buy|copper/, 'coins']
  ];
  var BUILD = { strength: 'greatsword', faithtank: 'shield', icemage: 'staff', archer: 'bow', quickblade: 'swords', battlemage: 'class-unspoken' };
  function say(t) { t = t.toLowerCase().replace(/’/g, '\''); for (var i = 0; i < SAY.length; i++) if (SAY[i][0].test(t)) return SAY[i][1]; return ''; }
  function find(id) { id = (id || '').replace(/^#/, ''); var m = /^(?:quests\/|q-)(q-\w+)/.exec(id), b = /^bosses\/(\w+)/.exec(id); return m ? BY[m[1]] : b ? 'boss-' + b[1] : BY[id] || ''; }
  function put(n, name, c) { if (!name || n.querySelector(':scope>.th')) return; var i = document.createElement('img'); i.className = 'th' + (c ? ' ' + c : ''); i.alt = ''; i.width = i.height = 176; i.loading = 'lazy'; i.decoding = 'async'; i.src = 'art/th/' + name + '.webp'; n.insertBefore(i, n.firstChild); return i; }
  var SKIP = '#stage,dialog,.hero,.crown,.bhero,.piece,.note';
  /* a line that names a thing from the game gets its picture */
  function things() {
    V.querySelectorAll('.kv li>b:first-child:not([data-th]),.steps .t>b:first-child:not([data-th])').forEach(function (b) {
      b.setAttribute('data-th', ''); var n = b.textContent.trim(), li = b.closest('li'), h; if (li.querySelector('.pc-i') || li.closest('.piece')) return; h = W.doll.item(n); if (!h) return;
      if (b.parentNode === li) { li.classList.add('wpic'); li.insertAdjacentHTML('afterbegin', h); } else { b.parentNode.insertAdjacentHTML('beforebegin', h); }
    });
  }
  W.thumbs = function () {
    things();
    V.querySelectorAll('summary:not([data-th])').forEach(function (s) { s.setAttribute('data-th', ''); var d = s.parentNode, h = d.classList.contains('fo'); put(s, find(d.id) || (h || /^([fgm]|gs)-/.test(d.id) ? say(s.textContent) : '')); });
    V.querySelectorAll('.go2:not([data-th]),.lk:not([data-th])').forEach(function (a) { a.setAttribute('data-th', ''); var l = a.querySelector('.ln-i'); if (put(a, find(a.getAttribute('href')) || say(a.textContent)) && l) l.remove(); });
    V.querySelectorAll('.bd:not([data-th])').forEach(function (a) { a.setAttribute('data-th', ''); var c = a.querySelector('.crest'); if (c && put(a, BUILD[a.getAttribute('href').slice(6)])) c.remove(); });
    V.querySelectorAll('.page h2:not([data-th]),.lists h2:not([data-th])').forEach(function (h) { h.setAttribute('data-th', ''); if (h.closest('summary') || h.closest(SKIP) || W.tab() === 'more' && W.sub() !== 'journal' || W.tab() === 'path' && !W.sub()) return; var r = h.closest('.leg'), a = r && /place-\w+/.exec((r.querySelector('.route') || r).getAttribute('style')), n = a ? a[0] : say(h.textContent); if (put(h, n)) h.classList.add('pic'); });
  };
  var af = W.after; W.after = function () { af(); W.thumbs(); };
  W.thumbs();   /* the first page was drawn before this file ran */
  new MutationObserver(function (l) { if (l.some(function (m) { return !m.target.closest('#stage'); })) W.thumbs(); }).observe(V, { childList: true, subtree: true });
})();
