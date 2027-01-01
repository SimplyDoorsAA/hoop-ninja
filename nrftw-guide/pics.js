/* Wicked Guide, small pictures: gems, runes and materials come from the game (doll.js). The drawings here are for effect groups and shop signs, and stand in where the game's picture is missing. */
(function () {
  'use strict';
  var W = window.WG, M = window.NRFTW_ME;
  function svg(c, d, st) { return '<svg class="pc-i ' + c + '" viewBox="0 0 48 48" aria-hidden="true"' + (st ? ' style="' + st + '"' : '') + '>' + d + '</svg>'; }
  function p(d, c) { return '<path' + (c ? ' class="' + c + '"' : '') + ' d="' + d + '"/>'; }

  /* ---- gems: each has its own colour and cut ---- */
  var GEMC = { Ruby: '#e5533d', Sapphire: '#5b93ee', Quartz: '#f3e37c', Amethyst: '#a66be0', Spike: '#b9b2a6', 'Blood Stone': '#c2354b', 'Small Skull': '#e6dfcb', 'Shield Emblem': '#9fb0bd', Meteorite: '#8f7aa0', Granite: '#9a958c', Emerald: '#3fb86f', Jade: '#7fcf9d', 'Tiny Fang': '#efe5c8', 'Moon Stone': '#c5d6f2', Topaz: '#f0a63a', Dianite: '#5fc7c9', Jewel: '#e87fb0', Marble: '#e9e6e1', 'Black Pearl': '#6c7488', 'Tiny Feather': '#a9d4e8', Diamond: '#eaf6ff', 'Granite Gem': '#9a958c', Feather: '#a9d4e8' };
  var CUT = { /* outline, light side, dark side, lines */
    round: ['M24 5l13 5 6 13-6 13-13 6-13-6-6-13 6-13z', 'M24 5l-13 5-6 13 9-1 10-9z', 'M24 42l13-6 6-13-9 2-10 9z', 'M24 13l9 4 2 7-3 7-8 4-8-4-3-7 2-7zM24 5v8M37 10l-4 7M43 23l-8 1M37 36l-5-5M24 42v-7M11 36l5-5M5 23l8 1M11 10l4 7'],
    step: ['M15 4h18l9 9v22l-9 9H15l-9-9V13z', 'M15 4L6 13v22l7-6V17l5-5h12l3-8z', 'M42 13v22l-9 9H15l3-7h12l5-5V19z', 'M18 12h12l5 5v14l-5 5H18l-5-5V17zM15 4l3 8M33 4l-3 8M42 13l-7 4M42 35l-7-4M33 44l-3-8M15 44l3-8M6 35l7-4M6 13l7 4'],
    pear: ['M24 3c4 9 15 16 15 27a15 15 0 0 1-30 0C9 19 20 12 24 3z', 'M24 3C20 12 9 19 9 30l8-1 7-13z', 'M24 45a15 15 0 0 0 15-15l-9 1-6 7z', 'M24 16l7 13-7 9-7-9zM24 3v13M39 30l-8-1M24 45v-7M9 30l8-1'],
    hex: ['M24 3l17 11v20L24 45 7 34V14z', 'M24 3L7 14v20l8-6V18l9-5z', 'M24 45l17-11V14l-8 5v10l-9 6z', 'M24 13l9 5v10l-9 6-9-6V18zM24 3v10M41 14l-8 4M41 34l-8-6M24 45V34M7 34l8-6M7 14l8 4'],
    brill: ['M12 7h24l9 12-21 24L3 19z', 'M12 7L3 19h11l5-12z', 'M45 19L24 43l9-24z', 'M3 19h42M12 7l2 12 10 24 10-24 2-12M14 19L24 7l10 12'],
    shard: ['M20 3l12 9 5 17-10 16-13-6-4-18z', 'M20 3l-10 18 4 18 6-14z', 'M37 29L27 45l-7-20 12-13z', 'M20 3v22M20 25l17 4M20 25l-6 14M20 25l7 20'],
    orb: ['M24 5a19 19 0 1 1 0 38 19 19 0 0 1 0-38z', 'M24 5A19 19 0 0 0 5 24c4-8 9-13 19-19z', 'M24 43a19 19 0 0 0 19-19c-4 9-10 15-19 19z', 'M14 17c3-4 6-5 9-5'],
    rock: ['M14 8l14-4 13 10 3 15-12 13-17 2L5 31l1-14z', 'M14 8L6 17l-1 14 11-9z', 'M44 29L32 42l-17 2 12-15z', 'M14 8l2 14 11 7 17 0M16 22L5 31M27 29l-12 15M28 4l-1 25'],
    skull: ['M24 5c11 0 18 7 18 17 0 6-3 10-7 12v8H13v-8c-4-2-7-6-7-12C6 12 13 5 24 5z', 'M24 5C13 5 6 12 6 22c3-8 9-13 18-17z', 'M35 34c4-2 7-6 7-12-3 7-8 10-16 12v8h9z', 'M20 36v6M24 36v6M28 36v6', 'M15 19a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM33 19a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM24 27l3 6h-6z'],
    shield: ['M24 4l17 6v13c0 11-7 17-17 22C14 40 7 34 7 23V10z', 'M24 4L7 10v13c0 5 1 8 4 12l13-12z', 'M24 45c10-5 17-11 17-22V10L24 23z', 'M24 11v26M13 21h22'],
    fang: ['M12 5c8-3 17-2 23 2-1 14-7 27-17 37-2-12-7-25-6-39z', 'M12 5c-1 14 4 27 6 39 1-14 0-28 5-41-4 0-8 1-11 2z', 'M35 7c-1 14-7 27-17 37 6-13 8-25 8-39z', 'M13 13c7-2 14-2 21 0'],
    feather: ['M41 4C22 5 9 16 9 33l-3 11 5-2 3-6c17-1 26-13 27-32z', 'M41 4C22 5 9 16 9 33z', 'M41 4C40 23 31 35 14 36z', 'M41 4L10 40M31 13l-1 11M24 19v11M31 13L20 15M24 19l-11 3'],
    spike: ['M24 2l7 28 5 6-12 10-12-10 5-6z', 'M24 2l-7 28-5 6 12 4z', 'M24 2l7 28 5 6-12 10z', 'M24 2v38M17 30l7 4 7-4'] };
  var CUTS = { Ruby: 'step', Sapphire: 'round', Quartz: 'shard', Amethyst: 'hex', Spike: 'spike', 'Blood Stone': 'pear', 'Small Skull': 'skull', 'Shield Emblem': 'shield', Meteorite: 'rock', Granite: 'rock', 'Granite Gem': 'rock', Emerald: 'step', Jade: 'orb', 'Tiny Fang': 'fang', 'Moon Stone': 'orb', Topaz: 'pear', Dianite: 'hex', Jewel: 'round', Marble: 'orb', 'Black Pearl': 'orb', 'Tiny Feather': 'feather', Feather: 'feather', Diamond: 'brill' };
  window.NRFTW_FACTS.gems.forEach(function (g) { GEMC[g[0]] = GEMC[g[1]]; CUTS[g[0]] = CUTS[g[1]]; });   /* the bigger gem looks like the small one */
  function gem(n) { var t = W.doll.item(n); if (t) return t; var c = CUT[CUTS[n] || 'round']; return svg('gm', p(c[0], 'b') + p(c[1], 'l') + p(c[2], 'd') + p(c[3], 'ln') + (c[4] ? p(c[4], 'hole') : ''), '--g:' + (GEMC[n] || '#8accb4')); }

  /* ---- runes: a stone with a sign of its own, made from the name ---- */
  var PT = [[16, 13], [24, 11], [32, 13], [16, 24], [24, 24], [32, 24], [16, 35], [24, 37], [32, 35]], TINT = { s: '#f0a27a', d: '#a5d08f', i: '#9cbbe4', f: '#ecc566' };
  function hash(n) { var h = 2166136261; for (var i = 0; i < n.length; i++) h = Math.imul(h ^ n.charCodeAt(i), 16777619) >>> 0; return h; }
  function rune(n) {
    var t = W.doll.item(n); if (t) return t;
    var h = hash(n), r = M.runes.filter(function (x) { return x[0] === n; })[0], c = r && r[4] && TINT[r[4].charAt(0)] || '#d6c3f2', at = h % 9, d = 'M24 11V37', seen = {}, k = 0; if (h & 512) d = 'M16 13V35M32 13V35';
    for (var i = 0; k < 4 && i < 14; i++) { h = Math.imul(h ^ (h >>> 13), 1540483477) >>> 0; var to = h % 9, id = Math.min(at, to) + '' + Math.max(at, to); if (to === at || seen[id]) continue; seen[id] = 1; d += 'M' + PT[at].join(' ') + 'L' + PT[to].join(' '); at = to; k++; }
    return svg('rn-i', p('M14 3h20l9 9 2 13-5 14-11 6H18L7 39 3 25l3-13z', 'b') + p('M14 3L6 12 3 25l4 14 5-13 1-12z', 'l') + p(d, 'sg'), '--g:' + c);
  }

  /* ---- materials: one drawing for each kind, coloured by what it is ---- */
  var TONE = { Pine: '#c98f52', Spruce: '#a5673a', Birch: '#e3cfa0', Copper: '#d9824f', Iron: '#a9b3bb', Silver: '#e4ecf4', Basic: '#b98458', Sturdy: '#8a5a3c', Supple: '#d9b48c', Craft: '#b98458', Durable: '#8a5a3c', Soft: '#d9b48c', Jute: '#c9b27a', Flax: '#dfe0b8', Linen: '#dfe0b8', Wool: '#f0ead8', Chipped: '#6b7280', 'High-Density': '#4b5563', Clay: '#c07a54', Granite: '#9a958c', Saltstone: '#e8d9d4', Torn: '#c2556b', Weapon: '#c3ccd2', Armor: '#b7a37a', Awakening: '#5b93ee', Corrupting: '#a66be0', Essence: '#5fc7c9', Fallen: '#f0945a', Radiant: '#f3e37c', Sublime: '#ecc566', Void: '#8b90b8', Human: '#e6dfcb', Goat: '#b8323f', Mushroom: '#c96f4e', Apple: '#d9473a', Blueberries: '#5a74d6', Firebrand: '#f07a2e', Tomato: '#e0523a', Potato: '#c8a26a', Horseshoe: '#9a7452' };
  var KIND = {
    wood: p('M9 14h26v20H9z', 'b') + p('M9 14h26v6H9z', 'l') + p('M35 14a5 10 0 0 1 0 20 5 10 0 0 1 0-20z', 'b') + p('M35 18a3 6 0 0 1 0 12 3 6 0 0 1 0-12zM35 22v4M9 24h14M13 29h13', 'ln') + p('M9 14a5 10 0 0 0 0 20z', 'd'),
    plank: [8, 19, 30].map(function (y) { return p('M6 ' + (y + 3) + 'l6-3h30l-5 3z', 'l') + p('M6 ' + (y + 3) + 'h31v6H6z', 'b') + p('M37 ' + (y + 3) + 'l5-3v6l-5 3z', 'd') + p('M11 ' + (y + 6) + 'h9M24 ' + (y + 6) + 'h8', 'ln'); }).join(''),
    ore: CUTTER('rock') + p('M17 15l6-2 3 5-5 4-5-2zM29 24l7 1 1 6-6 3-4-4zM13 30l5-1 2 5-5 3z', 'gl'),
    ingot: p('M14 16h20l8 18H6z', 'b') + p('M14 16h20l-3-6H18z', 'l') + p('M34 16l8 18-5-3-6-21z', 'd') + p('M18 21h12M15 27h18', 'ln'),
    stone: CUTTER('rock'), fuel: CUTTER('rock') + p('M21 34c-4-4 1-8 2-13 5 4 7 9 3 13z', 'hot'),
    hide: p('M14 4l5 5h10l5-5 3 5-3 7 8 1-2 7-6 1 1 10 7 3-3 6-9-3-4 3h-4l-4-3-9 3-3-6 7-3 1-10-6-1-2-7 8-1-3-7z', 'b') + p('M14 4l-3 5 3 7-8 1 2 7 6 1 4-12z', 'l') + p('M24 14v20M20 19l8 0M20 27h8', 'ln'),
    leather: p('M7 15c0-5 4-8 9-8h17c5 0 8 3 8 8v18c0 5-3 8-8 8H15c-5 0-8-3-8-8z', 'b') + p('M7 15c0-5 4-8 9-8h17c-7 5-19 5-26 8z', 'l') + p('M12 12h24v24H12z', 'st'),
    thread: p('M12 6h24v6H12zM12 36h24v6H12z', 'wd') + p('M15 12h18v24H15z', 'b') + p('M15 12h6v24h-6z', 'l') + p('M15 17l18-3M15 23l18-3M15 29l18-3M15 35l18-3M33 32c6 0 8 5 4 9', 'ln'),
    cloth: p('M8 12l28-4 6 26-28 6z', 'b') + p('M8 12l28-4 1 5-28 5z', 'l') + p('M9 18l28-5M11 24l28-5M12 30l28-5M18 11l5 28M27 9l6 28', 'ln'),
    'monster part': CUTTER('fang'), skull: CUTTER('skull'), bone: p('M10 31c-5 0-7 4-4 7 0 5 6 6 7 2l25-25c5 1 7-5 3-7-1-5-8-5-8 0z', 'b') + p('M10 31c-5 0-7 4-4 7L33 8c-1 2-1 4 0 5z', 'l'), blood: CUTTER('pear'),
    horn: p('M22 44V30C10 28 6 18 8 6c4 4 5 9 9 11l0-9c4 4 4 9 7 14 3-5 3-10 7-14v9c4-2 5-7 9-11 2 12-2 22-14 24v14z', 'b') + p('M22 30C10 28 6 18 8 6c1 10 6 16 14 18z', 'l'),
    component: p('M8 30L22 5l4 13-8 20zM28 12l11 9-5 16-9-12z', 'b') + p('M8 30L22 5l-4 21z', 'l') + p('M39 21l-5 16-3-13z', 'd') + p('M14 41l9-3 5 5-9 2z', 'b'),
    research: p('M12 6h22a5 5 0 0 1 5 5v3h-6v23a5 5 0 0 1-5 5H9a5 5 0 0 0 5-5V11a5 5 0 0 0-2-5z', 'pp') + p('M19 15h9M19 21h9M19 27h6', 'ln') + p('M33 14v-3a3 3 0 0 1 6 0v3z', 'd'),
    food: p('M24 13c6-4 17-1 17 11S32 43 24 41C16 43 7 36 7 24s11-15 17-11z', 'b') + p('M24 13c-6-4-17-1-17 11 2-6 6-9 12-9z', 'l') + p('M24 13c0-4 2-7 6-9M25 9c5-5 10-4 12-2-3 4-8 5-12 2z', 'lf'),
    cap: p('M17 24h14l2 18H15z', 'pp') + p('M4 25C4 12 13 5 24 5s20 7 20 20c-12 4-28 4-40 0z', 'b') + p('M4 25C4 12 13 5 24 5c-9 5-13 11-13 21z', 'l') + p('M26 12a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM36 17a2 2 0 1 1 0 5 2 2 0 0 1 0-5z', 'dot'),
    herb: p('M24 44V20M24 34c-9 1-15-4-16-12 9 0 15 4 16 12zM24 28c1-9 7-14 17-14 0 9-7 15-17 14zM24 21c-5-5-5-11 0-17 5 6 5 12 0 17z', 'lf'),
    fish: p('M4 24c8-12 22-14 32-3l8-7v20l-8-7C26 38 12 36 4 24z', 'b') + p('M4 24c8-12 22-14 32-3-10-4-20-3-32 3z', 'l') + p('M17 17c3 4 3 10 0 14M23 21l4 3-4 3', 'ln') + p('M10 21a2 2 0 1 1 0 4 2 2 0 0 1 0-4z', 'hole'),
    meat: p('M8 18c2-9 15-13 25-8 9 4 10 16 3 22-6 6-15 2-20 5-7 2-11-9-8-19z', 'b') + p('M8 18c2-9 15-13 25-8-9 0-17 3-25 8z', 'l') + p('M29 15a6 6 0 1 1 0 12 6 6 0 0 1 0-12z', 'pp'),
    ember: p('M24 3c4 9 14 14 14 26a14 14 0 0 1-28 0c0-6 4-9 6-14 2 3 3 4 4 6 3-6 4-11 4-18z', 'b') + p('M24 22c2 5 7 7 7 13a7 7 0 0 1-14 0c0-5 5-8 7-13z', 'hot'),
    endgame: p('M10 8c9 5 12 0 20 3s4 9 9 13-4 8-1 14c-9-3-10 4-17 2s-4-8-11-9 1-7-3-11 6-5 3-12z', 'b') + p('M10 8c3 7-7 8-3 12s-4 10 3 11c0-9 5-13 10-19z', 'l') + p('M17 17c6 1 9 5 11 10M15 26c5 0 8 3 9 8M27 16c3 2 4 4 5 7', 'ln'),
    coin: p('M18 12a14 14 0 1 1 0 28 14 14 0 0 1 0-28z', 'b') + p('M18 12A14 14 0 0 0 4 26c4-6 8-10 14-14z', 'l') + p('M18 18a8 8 0 1 1 0 16 8 8 0 0 1 0-16z', 'ln') + p('M33 8a10 10 0 1 1-1 20', 'b') + p('M33 13a5 5 0 1 1 0 10', 'ln') };
  function CUTTER(k) { var c = CUT[k]; return p(c[0], 'b') + p(c[1], 'l') + p(c[2], 'd') + p(c[3], 'ln') + (c[4] ? p(c[4], 'hole') : ''); }
  function row(n) { return M.mats.filter(function (m) { return m[0] === n; })[0]; }
  function mat(n) {
    var t = W.doll.item(n); if (t) return t; if (GEMC[n] && n !== 'Granite') return gem(n); var r = row(n), k = /coins?$/.test(n) ? 'coin' : r ? r[1] : 'component', f = n.split(' ')[0]; if (n === 'Mushroom') k = 'cap'; if (k === 'monster part') k = /Skull/.test(n) ? 'skull' : /Bone|Paw|Hand/.test(n) ? 'bone' : /Blood|Heart|Kidney/.test(n) ? 'blood' : /Antler|Wing|Tail/.test(n) ? 'horn' : k;
    return svg('mt-i', KIND[k] || KIND.component, '--g:' + (k === 'coin' ? '#d9824f' : k === 'blood' ? '#b8323f' : /^(skull|bone|horn|monster part)$/.test(k) ? '#e0d6bb' : k === 'fish' ? '#8fb3c9' : k === 'meat' ? '#c9574e' : TONE[f] || '#bfc6ba'));
  }

  /* ---- effect groups and shop signs: line drawings ---- */
  var LINE = { Upgrade: 'M24 42V8M10 22L24 8l14 14', Gems: 'M14 8h20l8 11-18 22L6 19zM6 19h36', Runes: 'M16 6h16l8 9-2 20-14 8-14-8-2-20zM20 15v18M20 24l9-9M20 24l9 9', Effects: 'M24 5l5 14 14 5-14 5-5 14-5-14-14-5 14-5z', Refine: 'M24 4c3 8 12 13 12 24a12 12 0 0 1-24 0c0-5 3-8 5-12 2 3 3 4 4 5 2-5 3-10 3-17z', Colour: 'M24 6c7 9 13 15 13 23a13 13 0 0 1-26 0c0-8 6-14 13-23z', Offensive: 'M36 6l6 6-21 21-6-6zM12 24l12 12M15 33l-9 9', Elemental: 'M24 4c3 8 12 13 12 24a12 12 0 0 1-24 0c0-5 3-8 5-12 2 3 3 4 4 5 2-5 3-10 3-17z', Critical: 'M24 6v8M24 34v8M6 24h8M34 24h8M24 12a12 12 0 1 1 0 24 12 12 0 0 1 0-24zM24 21v6M21 24h6', Stamina: 'M27 4L10 27h12l-2 17 18-24H26z', Health: 'M24 41C10 31 5 24 6 16c2-9 14-10 18-1 4-9 16-8 18 1 1 8-4 15-18 25z', Defence: 'M24 5l16 6v12c0 10-7 16-16 20C15 39 8 33 8 23V11z', Focus: 'M24 5l5 14 14 5-14 5-5 14-5-14-14-5 14-5z', Movement: 'M6 14h20M4 24h26M8 34h18M30 12l12 12-12 12', Other: 'M10 24h.1M24 24h.1M38 24h.1',
    Fillmore: 'M8 16h24c0 5 4 7 10 7-3 5-8 6-13 6l3 8H16l3-8c-7 0-11-5-11-13zM12 42h26M14 6l12 6', 'Mira and Meri': 'M10 38L36 8c3-3 7 1 4 4L16 40zM33 13l3 3M10 38c-6 4-2 8 3 5 8-5 14 2 20-3 4-3 8-2 10 1', Eleanor: 'M14 8h20l8 11-18 22L6 19zM6 19h36M18 19l6 22 6-22M14 8l4 11 6-11 6 11 4-11', 'The Watcher': 'M4 24c10-14 30-14 40 0-10 14-30 14-40 0zM24 17a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM24 4v5M11 8l3 5M37 8l-3 5', Danos: 'M8 40V20L24 7l16 13v20zM19 40V28h10v12', craft: 'M8 14h20v8H8zM18 22v20M28 14c6 0 9 2 12 7' };
  function line(k) { return '<svg class="ln-i" viewBox="0 0 48 48" aria-hidden="true"><path d="' + (LINE[k] || LINE.Other) + '"/></svg>'; }
  W.pics = { gem: gem, rune: rune, mat: mat, line: line, GEMC: GEMC };
})();
