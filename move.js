/* MOVE ALL GAMES (move.js): one file with every game's saves, to carry them from one Home Screen icon to another.
   An iPad keeps an icon's picture and name for ever, and every icon has its own saves, so a new icon starts empty.
   Pure helpers, tested by tests/movetest.mjs. Loading never replaces a game that already has a player here. */
(function (root) {
  'use strict';
  var MAX_BYTES = 6000000, KEY = /^(hoopninja-|lanternfall_|wickdelve_|wickdelve2_|staydownwrenlook_|nrftwguide_)[A-Za-z0-9_.-]{0,80}$/;
  var GAMES = [
    { id: 'hoop', name: 'Hoop Ninja', prefix: 'hoopninja-', who: function (get) {
      var h = parse(get('hoopninja-household')); if (!h || !h.profiles || typeof h.profiles !== 'object') return '';
      var n = Object.keys(h.profiles).filter(function (id) { var p = h.profiles[id]; return p && !p.deleted && !(p.blank && !p.t); }).length;
      return n ? n + (n > 1 ? ' ninjas' : ' ninja') : '';
    } },
    { id: 'lantern', name: 'Lanternfall', prefix: 'lanternfall_', who: function (get) {
      var s = parse(get('lanternfall_save_v1')); if (!s || !s.hero || typeof s.hero.name !== 'string') return '';
      return s.hero.name.slice(0, 24) + ', level ' + (s.level | 0);
    } },
    { id: 'wick', name: 'Wickdelve', prefix: 'wickdelve_', who: function (get) {
      var top = 0, n = 0; for (var k = 1; k <= 8; k++) { var s = parse(get('wickdelve_save_v1' + (k > 1 ? '_' + k : ''))); if (s && typeof s === 'object' && (s.best > 0 || s.level > 1)) { n++; top = Math.max(top, s.level | 0); } }   /* every hero is a save of its own */
      return !n ? '' : (n > 1 ? n + ' heroes, best level ' : 'level ') + top;
    } },
    { id: 'wick2', name: 'Wickdelve V2', prefix: 'wickdelve2_', who: function (get) {
      var s = parse(get('wickdelve2_save_v1')); return s && typeof s === 'object' && Array.isArray(s.bag) ? 'level ' + (s.lvl || 1) : '';
    } },
    { id: 'wren', name: 'Stay Down, Wren', prefix: 'staydownwrenlook_', who: function (get) {
      var s = parse(get('staydownwrenlook_save_v1')); return s && typeof s === 'object' && Array.isArray(s.bag) ? 'level ' + (s.lvl || 1) : '';
    } },
    { id: 'nrftw', name: 'Wicked Guide', prefix: 'nrftwguide_', who: function (get) {   /* a guide, not a game: ticked steps and notes */
      var s = parse(get('nrftwguide_v1')); if (!s || typeof s !== 'object') return ''; var n = s.done && typeof s.done === 'object' ? Object.keys(s.done).length : 0;
      return n ? n + (n > 1 ? ' ticks' : ' tick') : s.notes && typeof s.notes === 'string' ? 'notes' : '';
    } }
  ];
  function parse(t) { try { return typeof t === 'string' ? JSON.parse(t) : null; } catch (e) { return null; } }
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

  function fileName(d) {
    d = d || new Date(); var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return 'heat-games-saves-' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '.json';
  }
  /* all: every stored key and its text. Takes only the games' own keys. */
  function make(all, d) {
    var keys = {}; Object.keys(all || {}).sort().forEach(function (k) { if (KEY.test(k) && typeof all[k] === 'string') keys[k] = all[k]; });
    var get = function (k) { return own(keys, k) ? keys[k] : null; }, has = [];
    GAMES.forEach(function (g) { var w = g.who(get); if (w) has.push(g.name + ' (' + w + ')'); });
    return { text: JSON.stringify({ app: 'heat-games', kind: 'saves', v: 1, made: (d || new Date()).toISOString(), keys: keys }), has: has, count: Object.keys(keys).length };
  }
  function read(text) {
    var bad = { error: 'That file isn\u2019t a Heat Games saved-games file.' };
    if (typeof text !== 'string' || !text || text.length > MAX_BYTES) return bad;
    var j = parse(text);
    if (j && j.app === 'hoop-ninja' && j.household) return { error: 'That is a Hoop Ninja backup file. Load it inside Hoop Ninja: use the link under these buttons.' };
    if (!j || j.app !== 'heat-games' || j.kind !== 'saves' || !j.keys || typeof j.keys !== 'object' || Array.isArray(j.keys)) return bad;
    var keys = {}; Object.keys(j.keys).forEach(function (k) { if (KEY.test(k) && typeof j.keys[k] === 'string') keys[k] = j.keys[k]; });
    return { keys: keys, made: typeof j.made === 'string' && !isNaN(new Date(j.made).getTime()) ? j.made : '' };
  }
  /* Works out what loading would do and changes nothing. A game that already has a player here is left alone. */
  function plan(here, keys) {
    var getH = function (k) { return own(here, k) && typeof here[k] === 'string' ? here[k] : null; }, getF = function (k) { return own(keys, k) ? keys[k] : null; };
    var set = {}, lines = [], brought = 0;
    GAMES.forEach(function (g) {
      var mine = Object.keys(keys).filter(function (k) { return k.indexOf(g.prefix) === 0; }), inFile = g.who(getF), inHere = g.who(getH);
      if (!inFile) { lines.push(g.name + ': nothing in the file.'); return; }
      if (inHere) {
        var same = mine.every(function (k) { return getH(k) === keys[k]; });
        lines.push(g.name + (same ? ': already here (' + inHere + ').' : ': NOT changed. This icon already has ' + inHere + ', and loading never replaces a saved game.'));
        return;
      }
      mine.forEach(function (k) { set[k] = keys[k]; }); brought++;
      lines.push(g.name + ': brought over (' + inFile + ').');
    });
    return { set: set, lines: lines, brought: brought };
  }
  /* Writes a plan. If the device refuses part-way (storage full), everything goes back to how it was. */
  function apply(store, set) {
    var old = {}, done = [];
    try {
      Object.keys(set).forEach(function (k) { old[k] = store.getItem(k); store.setItem(k, set[k]); done.push(k); });
      Object.keys(set).forEach(function (k) { if (store.getItem(k) !== set[k]) throw new Error('not kept'); });
      return true;
    } catch (e) {
      done.forEach(function (k) { try { if (old[k] == null) store.removeItem(k); else store.setItem(k, old[k]); } catch (e2) {} });
      return false;
    }
  }
  root.HG_move = { fileName: fileName, make: make, read: read, plan: plan, apply: apply, GAMES: GAMES };
})(typeof window !== 'undefined' ? window : globalThis);
