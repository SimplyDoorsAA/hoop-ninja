/* Wicked Guide, the workbench (#me, #me/slot-…) and the Level up page (#me/points).
   Every slot on the character can be filled, upgraded and refined. Saved on the character: arms, gear, bag, want. gear-data.js has the facts. */
(function () {
  'use strict';
  var W = window.WG, M = window.NRFTW_ME, G = window.NRFTW_GEAR, E = W.ME, esc = W.esc, md = W.md, NAME = E.NAME, ORD = E.ORD;
  var WORN = ['w0', 'w1', 'w2', 'h', 'a', 'g', 'l', 'r0', 'r1', 'r2'], LEFT = ['h', 'a', 'g', 'l'], RIGHT = ['w0', 'w1', 'w2'], RINGS = ['r0', 'r1', 'r2'];
  var GEMAT = { w: 1, b: 1, s: 2, h: 3, a: 3, g: 4, l: 5 }, GROUPS = ['Offensive', 'Elemental', 'Critical', 'Stamina', 'Health', 'Defence', 'Focus', 'Movement', 'Other'], WISH = ['Offensive', 'Elemental', 'Critical', 'Stamina', 'Health', 'Defence', 'Focus', 'Movement'];
  var RAR = { w: '#e9e4d6', b: '#8fb8ee', p: '#c79bee', g: '#ecc566' };
  var ICON = { h: 'M12 30c0-13 8-22 20-22s20 9 20 22v14l-8 12h-7V34H27v22h-7l-8-12zM27 26h10v5H27z', a: 'M14 14l10-5c2 4 14 4 16 0l10 5 5 14-8 3v24H17V31l-8-3zM30 20h4v28h-4z', g: 'M20 8h24v20l6 5v8L40 56H24L14 42V32l6-4zM20 18h24v4H20z', l: 'M18 8h28l2 26-3 22h-9l-2-28h-4l-2 28h-9l-3-22zM18 15h28v4H18z', r: 'M24 8h16l5 8-6 7a18 18 0 1 1-14 0l-6-7zM32 28a12 12 0 1 0 0 24 12 12 0 0 0 0-24z', s: 'M12 12l20-6 20 6v18c0 14-9 23-20 29-11-6-20-15-20-29zM30 14v36h4V14z', w: 'M47 6l11 11-27 27-11-11zM17 34l13 13-4 4-4-4-9 9-5-5 9-9-4-4z' };
  var sel = '', seek = { cloth: '', kind: '' }, draft = { id: '', p: {} }, seeAt = 0;
  function me() { return E.me(); }
  function kind(s) { return s.charAt(0); }
  function get(h, s) { return kind(s) === 'w' ? h.arms[+s.charAt(1)] || null : h.gear[s] || null; }
  function typeOf(s, it) { return kind(s) === 'w' ? it ? E.slotOf(it.k) : 'w' : kind(s); }
  function typeIn(x) { return x.k ? E.slotOf(x.k) : x.s; }
  function label(s) { return s === 'w0' ? 'Main weapon' : kind(s) === 'w' ? 'Hand ' + (+s.charAt(1) + 1) : kind(s) === 'r' ? 'Ring ' + (+s.charAt(1) + 1) : G.SLOT[s]; }
  function nm(it) { return it.k ? it.w || E.kindOf(it.k).name : it.n; }
  function low(t) { return t.charAt(0).toLowerCase() + t.slice(1); }
  function col(it) { return it.c || 'w'; }
  function icon(t, it, c) { return it && it.k ? E.pic(it.k, c) : '<span class="crest" style="--c:' + (c || '#bfc6ba') + '"><svg viewBox="0 0 64 64" aria-hidden="true"><path fill-rule="evenodd" d="' + ICON[t] + '"/></svg></span>'; }
  function look(h) { return M.look[E.style(h)]; }
  function gemOf(n) { return M.gems.filter(function (g) { return g[0] === n; })[0]; }
  function gemText(n, t) { var g = gemOf(n); return g && g[GEMAT[t]] || ''; }
  function rate(f, v) { return !f || !v ? null : Math.max(0, Math.min(1, (v - f[0]) / (f[1] - f[0]))); }
  function pace(l) { return l < 10 ? 3 : l < 20 ? 5 : l < 30 ? 7 : 9; }   /* how far to upgrade by now: our own pace */
  function gone(h, it) { return it.k && it.w && !it.u && !(it.g || it.r || it.e) && !h.got['w-' + E.sid(it.w)]; }   /* picked for the plan, not in hand yet */
  function tier(u) { return u ? 'Tier ' + Math.ceil(u / 3) + (u % 3 ? ', ' + u % 3 + ' of 3' : ' finished') : 'Not upgraded'; }

  /* ---- small pictures ---- */
  function gems3(u, big) { /* the three tier diamonds; each fills in thirds */
    return '<svg class="dia' + (big ? ' lg' : '') + '" viewBox="0 0 66 22" aria-hidden="true">' + [0, 1, 2].map(function (i) { var n = Math.max(0, Math.min(3, (u || 0) - i * 3)), x = 11 + i * 22, y = 20 - n * 6; return '<path class="o" d="M' + x + ' 2l9 9-9 9-9-9z"/>' + (n ? '<path class="f" d="M' + x + ' 20L' + (n < 2 ? (x - 6) + ' ' + y + 'h12z' : n === 2 ? (x - 9) + ' 11l3-3h12l3 3z' : (x - 9) + ' 11l9-9 9 9z') + '"/>' : ''); }).join('') + '</svg>';
  }
  function ringOf(p, t) { return '<span class="fin" style="--p:' + p + '" role="img" aria-label="' + t + '"><b>' + p + '</b></span>'; }
  function figure(h) { /* our own drawing. Each part takes the colour of what is worn there. */
    function f(s) { var it = get(h, s); return it ? 'class="on" style="--f:' + RAR[col(it)] + '"' : 'class="off"'; }
    function P(d, c) { return '<path' + (c ? ' class="' + c + '"' : '') + ' d="' + d + '"/>'; }
    function Q(d, c) { return P(d, c) + '<path' + (c ? ' class="' + c + '"' : '') + ' transform="matrix(-1 0 0 1 260 0)" d="' + d + '"/>'; }
    var a = h.arms, rest = a.slice(1).filter(function (x) { return /shield/.test(x.k); })[0], other = a.slice(1).filter(function (x) { return !/shield/.test(x.k); })[0], k = a[0].k;
    function arm(k, x) { /* a weapon, blade up, held at 0,0 */
      var pole = 'M-3-150h6V120h-6z', grip = P('M-5-4h10v32h-10z', 'dk') + P('M0 27a7 7 0 1 1 0 14 7 7 0 0 1 0-14z'), d;
      if (/staff|wand/.test(k)) d = P(pole, 'dk') + P('M-14-150c-8-22 0-40 14-50 14 10 22 28 14 50l-8 4c6-16 4-28-6-38-10 10-12 22-6 38z') + '<circle class="gl" cx="0" cy="-168" r="8"/>';
      else if (k === 'bow') d = P('M-2-120c44 34 44 170 0 204l-6-6c30-44 30-148 0-192z') + P('M-7-114l1.500 0v192h-1.500z', 'dk') + P('M22-26h12v40h-12z', 'dk');
      else if (k === 'spear') d = P(pole, 'dk') + P('M0-206l13 40-9 20h-8l-9-20z') + P('M0-198v46', 'ln');
      else if (k === 'scythe') d = P(pole, 'dk') + P('M-4-152c30-28 72-18 88 34-26-24-56-26-86-12z') + P('M4-140c26-12 48-8 66 8', 'ln');
      else if (k === 'halberd') d = P(pole, 'dk') + P('M0-200l9 44h-18z') + P('M4-150c26-8 38 10 34 44-10-14-20-18-34-18zM-4-146l-20 10 20 10z');
      else if (/hammer/.test(k)) d = P('M-4-80h8V46h-8z', 'dk') + P('M-26-124h52l4 10v28l-4 10h-52l-4-10v-28z') + P('M-14-124v48M14-124v48', 'ln');
      else if (/mace|club/.test(k)) d = P('M-4-70h8V44h-8z', 'dk') + P('M0-128l16 10 8 18-8 20-16 14-16-14-8-20 8-18z') + P('M0-126v60M-22-100h44', 'ln');
      else if (/axe/.test(k)) d = P('M-4-124h8V46h-8z', 'dk') + P('M4-122c18-2 32-10 38-16 8 22 8 48 0 70-6-6-20-14-38-16zM-4-112l-16 10 16 14z') + P('M34-128c4 16 4 34 0 50', 'ln');
      else if (k === 'gauntlets') d = P('M-16-16h32l4 14-6 22h-28l-6-22z') + P('M-14-16l3-12 4 12 3-14 4 14 4-14 3 14 4-12 3 12z');
      else if (/dagger|wakizashi/.test(k)) d = P('M0-78l9 18-2 48h-14l-2-48z') + P('M0-70v56', 'ln') + P('M-16-12h32l-4 8h-24z') + P('M-4-4h8v22h-8z', 'dk');
      else if (/curved|katana/.test(k)) d = P('M12-166c14 56 6 112-6 154h-14c14-46 20-100 20-154z') + P('M12-140c6 46 0 90-10 124', 'ln') + P('M-16-13h34v8h-34z') + grip;
      else d = P('M0-176l11 20v142h-22v-142z') + P('M0-166v138', 'ln') + P('M-30-10l6-8h48l6 8-6 6h-48z') + grip;
      return '<g transform="translate(' + x + ' 238)' + (x > 130 ? ' scale(-1 1)' : '') + '">' + d + '</g>'; }
    var two = k === 'double-daggers' || k === 'gauntlets';
    return '<svg class="fig" viewBox="28 0 204 436" aria-hidden="true"><defs><radialGradient id="fgl" cx=".5" cy=".45" r=".55"><stop offset="0" stop-color="#f0945a" stop-opacity=".42"/><stop offset="1" stop-color="#f0945a" stop-opacity="0"/></radialGradient><linearGradient id="fcp" x1="0" x2="1"><stop offset="0" stop-color="#6d2f27"/><stop offset=".3" stop-color="#421b18"/><stop offset=".5" stop-color="#2a1413"/><stop offset=".7" stop-color="#421b18"/><stop offset="1" stop-color="#7a3429"/></linearGradient><linearGradient id="fsh" gradientUnits="userSpaceOnUse" x1="60" x2="200" y1="0" y2="60"><stop offset="0" stop-color="#fff" stop-opacity=".26"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient></defs>' +
      '<ellipse cx="130" cy="210" rx="120" ry="206" fill="url(#fgl)"/><ellipse cx="130" cy="421" rx="82" ry="12" fill="#0b1012"/>' +
      '<path fill="url(#fcp)" d="M96 96c-24 50-38 170-48 286 10 10 18 4 26 14 8-12 18 8 28 0 8 8 18 6 28 0 10 6 20 8 28 0 10 8 20-12 28 0 8-10 16-4 26-14-10-116-24-236-48-286z"/><path fill="none" stroke="#00000059" stroke-width="3" d="M86 160c-8 70-12 150-14 230M174 160c8 70 12 150 14 230"/>' +
      '<g class="mail">' + Q('M92 116c-14 8-20 26-20 52l2 14h20l6-36z') + P('M108 218h44l8 40h-60z') + '</g>' +
      '<g ' + f('l') + '>' + Q('M99 236l28 2-3 70-22 2c-6-24-8-50-3-74z') + Q('M100 326l24-2-2 66h-20c-5-22-6-44-2-64z') + Q('M99 390h24l1 20H88c-1-8 4-14 11-20z') + Q('M96 312l16-8 15 8-2 18-13 8-14-8z') + Q('M112 306v30M110 344l-1 42M104 250l3 50M94 402h28', 'ln') + '</g>' +
      '<g ' + f('a') + '>' + P('M98 204l32 8 32-8 8 20-16 6-24 4-24-4-16-6zM96 226l34 8 34-8 6 22-18 8-22-4-22 4-18-8z') + P('M96 108c10-8 22-10 34-10s24 2 34 10c6 22 6 44 0 62-4 14-6 26-4 38l-30 8-30-8c2-12 0-24-4-38-6-18-6-40 0-62z') + P('M112 92l18 8 18-8 4 14-22 14-22-14z') + P('M130 120v90M103 150c8 14 16 18 27 18s19-4 27-18M102 186c10 6 18 8 28 8s18-2 28-8M100 218l60 0', 'ln') + Q('M106 98c-18-6-36 4-42 24l2 20c10-8 22-12 34-10z') + Q('M66 140c10-8 20-12 34-10l-2 14c-12-2-20 2-30 12zM70 158c8-8 16-12 26-12l-2 12c-8 0-14 4-20 12z') + '</g>' +
      '<g ' + f('g') + '>' + Q('M70 176l24 4-4 14-2 30-18-2-4-30z') + Q('M64 172l32 6-1 12-34-6z') + Q('M68 222l20 2 2 16-6 12H70l-6-12z') + Q('M66 236h22M72 196l14 2M74 240v10M80 240v10', 'ln') + '</g>' +
      '<g ' + f('h') + '>' + P('M134 26c4-20-10-26-24-20 8 2 12 8 12 18z', 'pl') + P('M104 58c0-22 11-36 26-36s26 14 26 36l-1 24-9 16-16 6-16-6-9-16z') + P('M126 20h8v40h-8z') + P('M107 60h46l-2 9h-16l-2 24h-6l-2-24h-16z', 'eye') + P('M112 78l1 10M118 80l1 10M148 78l-1 10M142 80l-1 10M105 56h50', 'ln') + '</g>' +
      '<g ' + f('w0') + '>' + arm(k, 74) + (two ? arm(k, 186) : '') + '</g>' + (rest && !two ? '<g ' + f('w' + a.indexOf(rest)) + '>' + (/great/.test(rest.k) ? P('M160 160l30-12 30 12v72c0 22-12 40-30 52-18-12-30-30-30-52z') + P('M190 152v128M162 206h56M168 170v60c2 16 10 30 22 40 12-10 20-24 22-40v-60', 'ln') : /small/.test(rest.k) ? P('M190 192a28 28 0 1 1 0 56 28 28 0 0 1 0-56z') + P('M190 200a20 20 0 1 1 0 40 20 20 0 0 1 0-40z', 'ln') + P('M190 211a9 9 0 1 1 0 18 9 9 0 0 1 0-18z') : P('M160 182l30-10 30 10v34c0 24-14 40-30 50-16-10-30-26-30-50z') + P('M190 176v86M162 212h56', 'ln') + P('M190 200a12 12 0 1 1 0 24 12 12 0 0 1 0-24z')) + '</g>' : other && !two ? '<g ' + f('w' + a.indexOf(other)) + '>' + arm(other.k, 186) + '</g>' : '') +
      RINGS.map(function (s, i) { return get(h, s) ? '<circle class="gl" cx="' + [68, 74, 188][i] + '" cy="246" r="3.500"/>' : ''; }).join('') + '</svg>';
  }

  /* ---- how good, and what next ---- */
  function score(h, it, t) { /* how finished a piece is, 0 to 100: our own measure */
    if (t === 'r') return 100; var L = G.COL[col(it)], g = (it.g || []).filter(Boolean).length / L[1], e = L[2] ? Math.min(1, (it.e || []).length / Math.min(3, L[2])) : g, r = t === 'w' || t === 'b' ? (it.r || []).filter(Boolean).length / L[3] : null;
    return Math.round(100 * ((it.u || 0) / 9 * .45 + g * .2 + e * (r === null ? .35 : .2) + (r === null ? 0 : r * .15)));
  }
  function worth(h, it, t) { /* what a piece does for you, for the swap check: our own points */
    var want = look(h).enchant, n = (it.u || 0) * 6, why = []; if (t === 'r') { n += look(h).rings.indexOf(it.n) >= 0 ? 60 : 20; return { n: n, why: [look(h).rings.indexOf(it.n) >= 0 ? 'on your ring list' : 'not on your ring list'] }; }
    if (it.k) { var w = E.arm(it.w), m = w && w[2] ? E.missing(h.stats, w[2]) : 0; if (m) { n -= m * 8; why.push('you are ' + m + (m === 1 ? ' point' : ' points') + ' short'); } }
    if (it.u) why.push(it.u + (it.u === 1 ? ' upgrade' : ' upgrades')); var good = 0; (it.e || []).forEach(function (x) { var f = G.E[x[0]], i = want.indexOf(f[1]), p = rate(f[2][t], x[1]); n += (i >= 0 ? 22 - i * 3 : 5) * (.6 + (p === null ? .4 : p) * .6); if (i >= 0) good++; });
    if (it.e) why.push(good + ' of ' + it.e.length + ' effects suit you'); if (it.b) { n -= 14; why.push('one bad effect'); } var gm = (it.g || []).filter(Boolean).length; n += gm * 6 + (G.COL[col(it)][1] - gm) * 3; if (gm) why.push(gm + (gm === 1 ? ' gem in' : ' gems in')); else why.push(G.COL[col(it)][1] === 1 ? '1 free gem slot' : '4 free gem slots');
    return { n: Math.round(n), why: why };
  }
  function bestGems(h, t) { var l = look(h).gems, set = ['Ruby', 'Sapphire', 'Quartz', 'Amethyst']; return M.gems.filter(function (g) { return g[GEMAT[t]]; }).sort(function (a, b) { function v(g) { var i = l.indexOf(g[0]); return i >= 0 ? i : set.indexOf(g[0]) >= 0 && t === 'w' ? 8 : 9; } return v(a) - v(b); }); }
  function runesFor(h, it) { var on = E.hand(it.k), sp = E.split(h); return M.runes.filter(function (r) { return r[1] === on || r[1] === 'Any weapon' || r[1] === 'Utility'; }).sort(function (a, b) { function v(r) { return (r[1] === on ? 0 : 4) + (sp.some(function (s) { return r[4].indexOf(s) >= 0; }) ? 0 : 2); } return v(a) - v(b); }); }
  function who(t) { return t === 'w' || t === 'b' || t === 's' ? 'Fillmore' : 'Mira and Meri'; }
  function bring(t, u) { return t === 'w' || t === 'b' || t === 's' ? u < 6 ? 'Weapon Shards, with Copper Ingots or Pine Planks' : 'the monster parts it asks for' : u < 6 ? 'Armor Shards, with Craft Leather or Jute Garments' : 'the better materials it asks for'; }
  function next(h, s) { /* the best next thing for one slot: [size, title, why, what the button does, button text] */
    var it = get(h, s), t = typeOf(s, it), c, u, L, w;
    if (!it) { if (s === 'w0') return null; if (t === 'r') { var have = RINGS.map(function (r) { return get(h, r) && get(h, r).n; }), r = look(h).rings.filter(function (n) { return have.indexOf(n) < 0; })[0]; return r ? [s === 'r0' ? 70 : 34, 'Put on a ring', 'First choice for you: ' + r + '. ' + ringText(r), 0, 'Pick a ring'] : null; }
      return kind(s) === 'w' ? s === 'w1' ? [30, 'Fill your second hand', 'A shield, or a weapon for the fights your main one is bad at.', 0, 'Pick one'] : null : [86 - LEFT.indexOf(s), 'Fill the ' + low(label(s)) + ' slot', 'Any piece beats bare skin. Look for ' + E.CLOTH[h.weight].join(' or ') + '.', 0, 'Pick a piece']; }
    if (t === 'r') return null; c = col(it); L = G.COL[c]; u = it.u || 0;
    if (it.k && !it.w) { if (s === 'w0') { w = E.weaponCard(h); return [88, 'Say which ' + E.kindOf(it.k).name.toLowerCase() + ' it is', w[1], 'sel:' + s + ':name', 'Choose it']; } }
    if (gone(h, it)) { w = E.arm(it.w); return [s === 'w0' ? 92 : 38, 'Get ' + it.w, (w[3] ? w[3].replace(/\.?$/, '.') : 'Nobody has written down where it drops.') + (w[4] ? ' You can craft it too.' : ''), 'have:' + s, 'I have it']; }
    if (it.k && it.w) { w = E.arm(it.w); var m = E.missing(h.stats, w[2]); if (m) { var lv = E.when(h, w[2]); return [s === 'w0' ? 95 : 40, 'Grow into ' + it.w, 'You are ' + m + (m === 1 ? ' point' : ' points') + ' short.' + (lv ? ' Your plan gets there at level ' + lv + '.' : ''), 'go:me/points', 'Place points']; } }
    var main = s === 'w0' ? 30 : kind(s) === 'w' ? 8 : s === 'a' ? 6 : 0, free = L[1] - (it.g || []).filter(Boolean).length, goal = pace(h.level), gm = bestGems(h, t).filter(function (g) { return (it.g || []).indexOf(g[0]) < 0; })[0];
    if (u < goal) return [60 + main + (goal - u) * 3, 'Upgrade it to ' + tier(u + 1).toLowerCase(), 'Take ' + bring(t, u) + ' to ' + who(t) + '.' + (u === 6 ? ' Tier 3 needs rarer things.' : ''), 'up:' + s, 'I upgraded it'];
    if (c === 'w' && free === 4 && h.level >= 21) return [50 + main, 'Decide: white, or turn it blue', 'White keeps 4 gem slots. Blue or purple trades them for effects and leaves 1. Choose before you put gems in.', 0, 'See both ways'];
    if (free && gm) return [46 + main, 'Fill an empty gem slot', gm[0] + ' suits you: ' + low(gemText(gm[0], t)), 'pickgem:' + s, 'Pick a gem'];
    if ((t === 'w' || t === 'b') && !(it.r || []).filter(Boolean).length) return [44 + main, 'Write down its runes', 'Then you see what each one costs, and what is worth swapping.', 'pickrune:' + s, 'Pick a rune'];
    if (c === 'b' || c === 'p') { var e = it.e || [], bad; if (!e.length) return [42 + main, 'Write down its effects', 'Then this page can tell you what to change.', 'pickfx:' + s, 'Add an effect'];
      bad = e.filter(function (x) { var p = rate(G.E[x[0]][2][t], x[1]); return p !== null && p < .5 && look(h).enchant.indexOf(G.E[x[0]][1]) >= 0; })[0]; if (bad && h.level >= 25) return [36 + main, 'Raise a low roll', words(bad) + ' can go higher. A Radiant Ember adds 15% to one number.', 0, 'Open it'];
      if (h.level >= 30 && (it.x || 0) < 4) return [30 + main, 'Exalt it', 'The Watcher makes one effect 25% stronger, up to 4 times.', 0, 'Open it']; }
    if (u < 9 && goal < 9) return null; return u < 9 ? [40 + main, 'Upgrade it to ' + tier(u + 1).toLowerCase(), 'Take ' + bring(t, u) + ' to ' + who(t) + '.', 'up:' + s, 'I upgraded it'] : null;
  }
  function ringText(n) { var r = M.rings.filter(function (x) { return x[0] === n; })[0]; return r ? r[1] : ''; }
  function words(x) { return G.E[x[0]][0].replace('#', x[1] || '?'); }

  /* ---- the board ---- */
  function tile(h, s, on) {
    var it = get(h, s), t = typeOf(s, it), c = it && col(it), L = it && G.COL[c], sub = '', say = label(s) + ': ' + (it ? nm(it) + (t === 'r' ? '' : ', ' + L[0].toLowerCase() + ', ' + tier(it.u).toLowerCase()) : 'empty');
    if (it && gone(h, it)) sub = '<em>Not found yet</em>'; else if (it && t !== 'r') sub = gems3(it.u) + '<span class="sock">' + new Array(L[1] + 1).join('.').split('').map(function (_, i) { return '<i' + ((it.g || [])[i] ? ' class="on"' : '') + '></i>'; }).join('') + '</span>';
    return '<a class="slot ' + (it ? 'r-' + c : 'mt') + (on === s ? ' cur' : '') + '" href="#me/slot-' + s + '" aria-label="' + esc(say) + '"' + (on === s ? ' aria-current="true"' : '') + '>' + icon(t, it, it ? RAR[c] : '#8b978f') + '<span class="tx"><small>' + label(s) + '</small><b>' + (it ? esc(nm(it)) : 'Add') + '</b>' + sub + '</span></a>';
  }
  function board(h, on) { return '<section class="board" aria-label="What you wear"><div class="col">' + LEFT.map(function (s) { return tile(h, s, on); }).join('') + '</div>' + figure(h) + '<div class="col">' + RIGHT.map(function (s) { return tile(h, s, on); }).join('') + '</div><div class="rings">' + RINGS.map(function (s) { return tile(h, s, on); }).join('') + '</div></section>'; }
  function strip(h, on) { return '<nav class="strip" aria-label="Slots">' + WORN.map(function (s) { var it = get(h, s), t = typeOf(s, it); return '<a href="#me/slot-' + s + '" class="' + (it ? 'r-' + col(it) : 'mt') + '" aria-label="' + esc(label(s) + (it ? ': ' + nm(it) : ', empty')) + '"' + (s === on ? ' aria-current="true"' : '') + '>' + icon(t, it, it ? RAR[col(it)] : '#8b978f') + '</a>'; }).join('') + '</nav>'; }
  function top3(h) { return WORN.map(function (s) { var n = next(h, s); return n && [s, n]; }).filter(Boolean).sort(function (a, b) { return b[1][0] - a[1][0]; }); }
  function doBtn(s, n) { return n[3] && /^go:/.test(n[3]) ? '<a class="btn" href="#' + n[3].slice(3) + '">' + n[4] + '</a>' : n[3] ? '<button type="button" class="btn" data-b="' + n[3] + '">' + n[4] + '</button>' : ''; }
  function todo(h) {
    var l = top3(h), a = l.slice(0, 3); if (!a.length) return '<p>Everything you wear is as far as it should be at level ' + h.level + '. Go and play.</p>';
    return '<ol class="next gearnext">' + a.map(function (x) { var s = x[0], n = x[1], it = get(h, s); return '<li><p class="lab">' + esc(it ? nm(it) : label(s)) + '</p><h3>' + esc(n[1]) + '</h3><p>' + esc(n[2]) + '</p><div class="row">' + doBtn(s, n) + '<a href="#me/slot-' + s + '">' + (n[3] ? 'Open this piece' : n[4]) + '</a></div></li>'; }).join('') + '</ol>';
  }
  function adds(h) { /* everything the gear gives, added up */
    var by = {}, sums = {}, gm = [], want = look(h).enchant;
    WORN.forEach(function (s) { var it = get(h, s); if (!it) return; var t = typeOf(s, it); (it.e || []).forEach(function (x) { sums[x[0]] = (sums[x[0]] || 0) + x[1]; }); (it.g || []).filter(Boolean).forEach(function (n) { gm.push([n, gemText(n, t), nm(it)]); }); if (t === 'r') gm.push([it.n, ringText(it.n), label(s)]); });
    for (var k in sums) { var f = G.E[k]; (by[f[1]] = by[f[1]] || []).push(f[0].replace('#', sums[k] || '?')); }
    var n = WISH.filter(function (g) { return by[g]; }).length; if (!n && !gm.length) return '<p>Add effects, gems and rings to your pieces, and the total shows up here.</p>';
    return '<ul class="cover">' + WISH.map(function (g) { var i = want.indexOf(g); return '<li class="' + (by[g] ? 'on' : i >= 0 ? 'miss' : '') + '"><b>' + g + '</b><span>' + (by[g] ? by[g].length + (by[g].length > 1 ? ' effects' : ' effect') : i >= 0 ? 'You want this' : 'None') + '</span></li>'; }).join('') + '</ul>' + W.fold('b-sum', 'The full list', Object.keys(sums).length + ' effects, ' + gm.length + ' gems and rings', (Object.keys(by).length ? '<ul class="kv">' + GROUPS.filter(function (g) { return by[g]; }).map(function (g) { return '<li><b>' + g + '</b><p>' + by[g].map(esc).join('<br>') + '</p></li>'; }).join('') + '</ul>' : '') + (gm.length ? '<ul class="kv">' + gm.map(function (g) { return '<li><b>' + esc(g[0]) + '</b><span>' + esc(g[2]) + '</span><p>' + esc(g[1]) + '</p></li>'; }).join('') + '</ul>' : '') + '<p class="small">Effects of the same kind are simply added up. Gems of the same family weaken each other in the game, and nobody has published by how much.</p>');
  }
  function hunt(h) {
    var l = Object.keys(h.want).map(function (id) { var t = id.charAt(0), k = id.slice(2), x = t === 'w' ? M.arms.filter(function (a) { return E.sid(a[0]) === k; })[0] : t === 'r' ? M.rings.filter(function (a) { return E.sid(a[0]) === k; })[0] : M.armour.filter(function (a) { return E.sid(a[0]) === k; })[0]; if (!x) return '';
      return '<li>' + (t === 'w' ? E.pic(x[1]) : icon(t === 'r' ? 'r' : 'a', null, '#ecc566')) + '<div><b>' + esc(x[0]) + '</b><p>' + esc(x[t === 'w' ? 3 : t === 'r' ? 2 : 3] || 'Nobody has written down where it drops.') + (t === 'w' && x[2] ? ' ' + (E.missing(h.stats, x[2]) ? 'Needs ' + E.needText(x[2]) + '.' : 'You can hold it.') : '') + '</p></div><span class="row"><button type="button" class="btn" data-b="found:' + id + '" aria-label="I found it: ' + esc(x[0]) + '">Found it</button><button type="button" class="btn" data-b="want:' + id + '" aria-label="Stop hunting: ' + esc(x[0]) + '">Stop</button></span></li>'; }).join('');
    return l ? '<ul class="rank hunt">' + l + '</ul>' : '<p>Nothing yet. Tap the star beside any weapon, set or ring to hunt for it. <a href="#me/gear">See what suits you</a></p>';
  }
  function stash(h) {
    return (h.bag.length ? '<ul class="rank bag">' + h.bag.map(function (x, i) { var t = typeIn(x); return '<li class="r-' + col(x) + '">' + icon(t, x, RAR[col(x)]) + '<div><b>' + esc(nm(x)) + '</b><p>' + G.SLOT[t] + (t === 'r' ? '' : ', ' + G.COL[col(x)][0].toLowerCase() + ', ' + tier(x.u).toLowerCase()) + '</p></div><span class="row"><button type="button" class="btn" data-b="wear:' + i + '" aria-label="Wear ' + esc(nm(x)) + '">Wear it</button><button type="button" class="btn" data-b="toss:' + i + '" aria-label="Remove ' + esc(nm(x)) + '">Remove</button></span></li>'; }).join('') + '</ul>' : '<p>Empty. Open a piece and tap “Put it in the stash” to keep it here while you try another.</p>');
  }
  function bill(h) { var l = WORN.map(function (s) { var it = get(h, s); return it && it.t ? '<li><b>' + esc(nm(it)) + '</b><p>' + esc(it.t) + '</p></li>' : ''; }).join(''); return l ? '<h2>To bring back</h2><ul class="kv">' + l + '</ul>' : ''; }
  function crown(h) {
    var n = E.nextPoints(h), all = WORN.filter(function (s) { return get(h, s); }), f = Math.round(all.reduce(function (a, s) { return a + score(h, get(h, s), typeOf(s, get(h, s))); }, 0) / WORN.length);
    return '<header class="crown"><div><h1>' + esc(E.title(h)) + '</h1><p>' + all.length + ' of 10 slots filled. ' + E.WEIGHT[h.weight][0] + ' gear.</p></div><a class="lvlbig" href="#me/points"><small>Level</small><b>' + h.level + '</b><span>' + (n.open > 0 ? n.open + (n.open === 1 ? ' point' : ' points') + ' to place' : 'Level up') + '</span></a>' + ringOf(f, 'Your gear is ' + f + '% finished') + '</header>';
  }
  W.bench = function (h, s) {
    if (s && WORN.indexOf(s) < 0) s = ''; if (sel && sel.split(':')[0] !== s) sel = '';
    var side = s ? panel(h, s) : '<h2 id="bnext">Next for your gear</h2>' + todo(h) + E.pointsCard(h);
    return '<div class="page wide' + (s ? ' inslot' : '') + '">' + (s ? '<a class="up" href="#me">Workbench</a>' : '') + (s ? '' : crown(h) + E.nav('') + E.who()) + (s ? strip(h, s) : '') + '<div class="bench"><div class="bleft">' + board(h, s) + '</div><div class="bright">' + side + '</div></div>' +
      (s ? '' : '<h2>What it adds up to</h2>' + adds(h) + bill(h) + '<div class="pair"><section><h2>Stash <small>' + h.bag.length + ' of ' + E.MAXBAG + '</small></h2>' + stash(h) + '</section><section><h2>Hunting for</h2>' + hunt(h) + '</section></div><h2>And in the world</h2>' + E.doNext(h) + '<p class="small">Saved on this device only. The next steps, the finished number and the swap check are our own. The effect numbers come from one fan sheet, so your card in the game wins.</p>') + '</div>';
  };

  /* ---- one slot, opened ---- */
  function panel(h, s) {
    var it = get(h, s), t = typeOf(s, it); if (!it || sel === s + ':name') return pickName(h, s, it);
    var c = col(it), L = G.COL[c], n = next(h, s), w = it.k && E.arm(it.w), short = w && w[2] ? E.short(h.stats, w[2]) : [], own = h.bag.map(function (x, i) { return [x, i]; }).filter(function (x) { return kind(s) === 'w' ? x[0].k && !(s === 'w0' && /shield/.test(x[0].k)) : typeIn(x[0]) === t; });
    var out = '<div class="piece r-' + c + '"><div class="ph">' + icon(t, it, RAR[c]) + '<div><p class="lab">' + label(s) + '</p><h1>' + esc(nm(it)) + '</h1>' + (it.k ? '<p>' + esc(E.kindOf(it.k).name) + (w && w[2] ? ', needs ' + E.needText(w[2]) : '') + '</p>' : t === 'r' ? '<p>' + esc(ringText(it.n)) + '</p>' : '') + '</div>' + (t === 'r' ? '' : ringOf(score(h, it, t), 'This piece is ' + score(h, it, t) + '% finished')) + '</div>' +
      (w && w[2] ? '<p class="can ' + (short.length ? 'no' : 'yes') + '">' + (short.length ? 'You are short ' + short.map(function (x) { return x[1] + ' ' + NAME[x[0]]; }).join(' and ') + '. You can still hold it, but it hits softer.' : 'You can hold it.') + '</p>' : '') +
      '<div class="row"><button type="button" class="btn" data-b="sel:' + s + ':name">Change it</button>' + (s === 'w0' ? '' : '<button type="button" class="btn" data-b="stow:' + s + '">Put it in the stash</button>') + (kind(s) === 'w' && s !== 'w0' && !/shield/.test(it.k) ? '<button type="button" class="btn" data-b="main:' + s + '">Make it my main</button>' : '') + '</div>' +
      '<div class="chips rar" role="group" aria-label="Colour">' + Object.keys(G.COL).map(function (k) { return '<button type="button" class="r-' + k + '" data-b="col:' + s + ':' + k + '" aria-pressed="' + (c === k) + '">' + G.COL[k][0] + '</button>'; }).join('') + '</div></div>';
    if (n) out += '<section class="lvl best"><p class="lab">Best next step</p><h3>' + esc(n[1]) + '</h3><p>' + esc(n[2]) + '</p>' + doBtn(s, n) + '</section>';
    if (own.length) out += '<h2>Should you swap?</h2><p class="lead">Your stash holds ' + own.length + ' for this slot.</p>' + swaps(h, s, it, t, own);
    if (t !== 'r') out += upgrades(h, s, it, t) + sockets(h, s, it, t) + (t === 'w' || t === 'b' ? runes(h, s, it) : '') + (c === 'w' ? '' : effects(h, s, it, t)) + refine(h, s, it, t);
    return out + (s === 'w0' ? '' : '<button type="button" class="btn warn" data-b="clear:' + s + '">Empty this slot</button>');
  }
  function upgrades(h, s, it, t) {
    var u = it.u || 0; return '<section class="work"><h2>Upgrade</h2><div class="upg">' + gems3(u, 1) + '<div><b>' + tier(u) + '</b><span>' + u + ' of 9 upgrades</span></div></div>' + (u < 9 ? '<p>Next: take ' + bring(t, u) + ' to ' + who(t) + '. The price is on the shop screen.</p>' : '<p>This piece is at the top.</p>') +
      '<div class="row">' + (u < 9 ? '<button type="button" class="btn main" data-b="up:' + s + '">I upgraded it</button>' : '') + (u ? '<button type="button" class="btn" data-b="down:' + s + '">One step back</button>' : '') + '</div>' + (u < 9 ? '<label class="add">What does the game ask for next?<input data-note="' + s + '" maxlength="160" value="' + esc(it.t || '') + '" placeholder="Such as 3 Copper Ingots, 40 copper" autocomplete="off"></label><p class="small">Type it at the shop. The workbench then keeps one list of what to bring.</p>' : '') + '</section>';
  }
  function chooser(rows, none) { return '<ul class="opts">' + rows.join('') + (none || '') + '</ul>'; }
  function sockets(h, s, it, t) {
    var L = G.COL[col(it)], g = it.g || [], best = bestGems(h, t), l = look(h).gems, at = sel.indexOf(s + ':g') === 0 ? +sel.slice(-1) : -1; if (at >= L[1]) at = -1;
    return '<section class="work"><h2>Gems <small>' + g.filter(Boolean).length + ' of ' + L[1] + '</small></h2><div class="sockets">' + new Array(L[1] + 1).join('.').split('').map(function (_, i) { var n = g[i]; return '<button type="button" class="skt' + (n ? ' on' : '') + '" data-b="sel:' + s + ':g' + i + '" aria-expanded="' + (at === i) + '"><i aria-hidden="true"></i><b>' + (n ? esc(n) : 'Empty') + '</b><span>' + (n ? esc(gemText(n, t)) : 'Tap to add a gem') + '</span></button>'; }).join('') + '</div>' +
      (at >= 0 ? chooser(best.map(function (x) { var on = g[at] === x[0], dup = !on && g.indexOf(x[0]) >= 0; return '<li><button type="button" data-b="gem:' + s + ':' + at + ':' + esc(x[0]) + '" aria-pressed="' + on + '"><b>' + esc(x[0]) + (l.indexOf(x[0]) >= 0 ? ' <em>Suits you</em>' : '') + '</b><span>' + esc(x[GEMAT[t]]) + (dup ? ' You have one in this piece already, so it would do less.' : '') + '</span></button></li>'; }), g[at] ? '<li><button type="button" data-b="gem:' + s + ':' + at + ':"><b>Take it off this page</b><span>In the game, taking a gem out destroys the piece. Breaking the gem keeps it.</span></button></li>' : '') : '') + '</section>';
  }
  function runes(h, s, it) {
    var L = G.COL[col(it)], r = it.r || [], at = sel.indexOf(s + ':u') === 0 ? +sel.slice(-1) : -1, sp = E.split(h); if (at >= L[3]) at = -1;
    return '<section class="work"><h2>Runes <small>' + r.filter(Boolean).length + ' of ' + L[3] + '</small></h2><div class="sockets">' + new Array(L[3] + 1).join('.').split('').map(function (_, i) { var n = r[i], x = n && M.runes.filter(function (y) { return y[0] === n; })[0]; return '<button type="button" class="skt rn' + (n ? ' on' : '') + '" data-b="sel:' + s + ':u' + i + '" aria-expanded="' + (at === i) + '"><i aria-hidden="true"></i><b>' + (n ? esc(n) : 'Empty') + '</b><span>' + (x ? (x[3] ? x[3] + ' focus. ' : '') + esc(x[2]) : 'Tap to add a rune') + '</span></button>'; }).join('') + '</div>' +
      (at >= 0 ? find('runes') + chooser(runesFor(h, it).filter(function (x) { return r[at] === x[0] || r.indexOf(x[0]) < 0; }).map(function (x) { return '<li><button type="button" data-b="rune:' + s + ':' + at + ':' + esc(x[0]) + '" aria-pressed="' + (r[at] === x[0]) + '"><b>' + esc(x[0]) + (sp.some(function (q) { return x[4].indexOf(q) >= 0; }) ? ' <em>Fits your points</em>' : '') + '</b><span>' + (x[3] ? x[3] + ' focus. ' : '') + esc(x[2]) + '</span></button></li>'; }), r[at] ? '<li><button type="button" data-b="rune:' + s + ':' + at + ':"><b>Take it off this page</b><span>In the game, taking a rune out destroys the weapon it came from.</span></button></li>' : '') : '') + '</section>';
  }
  function find(what) { return '<label class="add">Find ' + what + '<input type="search" data-sift autocomplete="off" placeholder="Type a word"></label><p class="nofit" hidden>Nothing fits that.</p>'; }
  function effects(h, s, it, t) {
    var L = G.COL[col(it)], e = it.e || [], want = look(h).enchant, used = e.map(function (x) { return G.E[x[0]][1]; }), open = sel === s + ':e', c = col(it);
    return '<section class="work"><h2>Effects <small>' + e.length + ' of ' + L[2] + '</small></h2>' + (e.length ? '<ul class="fx">' + e.map(function (x, i) { var f = G.E[x[0]], q = f[2][t], p = rate(q, x[1]), good = want.indexOf(f[1]) >= 0, over = q && x[1] > q[1]; return '<li><div class="ft"><b>' + esc(words(x)) + '</b><span class="' + (good ? 'gd' : '') + '">' + f[1] + (good ? ', you want this' : '') + '</span></div>' + (q ? '<div class="stp"><button type="button" data-b="fxv:' + s + ':' + i + ':-1" aria-label="Lower: ' + esc(f[0].replace('#', '')) + '">−</button><b>' + (x[1] || '?') + '</b><button type="button" data-b="fxv:' + s + ':' + i + ':1" aria-label="Higher: ' + esc(f[0].replace('#', '')) + '">+</button></div>' : '') + '<button type="button" class="x" data-b="fxd:' + s + ':' + i + '" aria-label="Remove: ' + esc(words(x)) + '">×</button>' + (q ? '<div class="roll"><i style="width:' + (p === null ? 0 : Math.max(4, p * 100)) + '%"></i></div><p class="small">' + (!x[1] ? 'Tap + until it matches your card. A blue piece rolls ' + q[0] + ' to ' + q[1] + '.' : over ? 'Above what a blue piece can roll.' : p >= .85 ? 'A top roll. Keep it.' : p >= .5 ? 'A good roll. The best is ' + q[1] + '.' : 'A low roll. The best is ' + q[1] + '.') + '</p>' : '') + '</li>'; }).join('') + '</ul>' : '<p>Copy what your card says, and see how good each roll is.</p>') +
      (c === 'p' ? '<label class="add">The bad effect<select data-bad="' + s + '"><option value="">Not chosen</option>' + Object.keys(G.BAD).map(function (k) { return '<option value="' + k + '"' + (it.b === k ? ' selected' : '') + '>' + G.BAD[k] + '</option>'; }).join('') + '</select></label>' : '') +
      (e.length < L[2] ? '<button type="button" class="btn" data-b="sel:' + s + ':e" aria-expanded="' + open + '">' + (open ? 'Close the list' : 'Add an effect') + '</button>' : '') +
      (open && e.length < L[2] ? find('effects') + '<p class="small">One piece can’t hold two effects from the same group, so groups you have are left out.</p>' + GROUPS.slice().sort(function (a, b) { function v(g) { var i = want.indexOf(g); return i >= 0 ? i : 9 + GROUPS.indexOf(g); } return v(a) - v(b); }).filter(function (g) { return used.indexOf(g) < 0 || g === 'Other'; }).map(function (g) { var l = Object.keys(G.E).filter(function (k) { return G.E[k][1] === g && t in G.E[k][2] && !e.some(function (x) { return x[0] === k; }); }); return l.length ? '<div class="grp"><h3>' + g + (want.indexOf(g) >= 0 ? ' <em>You want this</em>' : '') + '</h3>' + chooser(l.map(function (k) { var q = G.E[k][2][t]; return '<li><button type="button" data-b="fx:' + s + ':' + k + '"><b>' + esc(G.E[k][0].replace('#', q ? q[0] + ' to ' + q[1] : '')) + '</b></button></li>'; })) + '</div>' : ''; }).join('') : '') + '</section>';
  }
  function refine(h, s, it, t) { /* what embers and people can do to this very piece */
    var c = col(it), x = it.x || 0, e = it.e || [], want = look(h).enchant, odd = e.filter(function (y) { return want.indexOf(G.E[y[0]][1]) < 0; }), lowr = e.filter(function (y) { var p = rate(G.E[y[0]][2][t], y[1]); return p !== null && p < .7; }), l = [], early = h.level < 25;
    if (c === 'w') l = [['Keep it white', 'Four gem slots and four rune slots, and you choose every one of them. This is the steady way.', 'Eleanor puts gems in from her Infuse menu.', (it.g || []).filter(Boolean).length ? 'You are on this path' : ''], ['Let Eleanor enchant it', 'She turns it blue or purple at random. It costs about 1 Silver, and maybe more on higher tiers.', 'It drops to one gem slot and two rune slots. Do it before you put gems in.', ''], ['Awakening Ember', 'Turns it blue for sure. Up to three good effects and nothing bad.', 'Rare, so wait for a base you love.', early ? 'Later' : ''], ['Corrupting Ember', 'Turns it purple for sure. Up to four stronger effects, plus one bad one.', 'You can’t choose the bad one.', early ? 'Later' : '']];
    else if (c === 'g') l = [['Its effects are fixed', 'Gold pieces are made by hand, so embers are not for this one.', 'Upgrade it, and fill its one gem slot.', '']];
    else l = [['Fallen Ember', e.length < G.COL[c][2] ? 'Adds a random effect to an empty place.' : 'Swaps one effect for a random one.', odd.length ? 'Worth it here: “' + words(odd[0]) + '” is not on your list.' : 'Your effects already suit you, so save it.', odd.length ? 'Good idea' : ''], ['Essence Ember', 'Moves one effect here from another blue or purple piece. That other piece is destroyed.', 'The slot must match, and the group must be free.', ''], ['Radiant Ember', 'Adds 15% to one number, up to its normal top.', lowr.length ? 'Best target: “' + words(lowr[0]) + '”.' : 'Your numbers are high already.', lowr.length && !early ? 'Good idea' : ''], ['Void Ember', 'Wipes it back to white, so you can start again.', 'Only when nothing on it is worth keeping.', '']];
    var out = '<section class="work"><h2>Refine it</h2><ul class="ways">' + l.map(function (y) { return '<li><h3>' + esc(y[0]) + (y[3] ? ' <em>' + y[3] + '</em>' : '') + '</h3><p>' + esc(y[1]) + '</p><p class="small">' + esc(y[2]) + '</p></li>'; }).join('') + '</ul>';
    if (c === 'b' || c === 'p') out += '<h3>Exalted ' + x + ' of 4 times</h3><p>' + (x < 4 ? 'The Watcher makes one random effect 25% stronger, even past its top. Next one costs ' + ['Torn Sinew', 'Torn Sinew and Marrow', 'Torn Sinew, Marrow and Husk', 'two each of Torn Sinew, Marrow and Husk'][x] + '. A Sublime Ember does it for free.' : 'That is the most a piece can take.') + ' Finish swapping effects first.</p><div class="row">' + (x < 4 ? '<button type="button" class="btn" data-b="exalt:' + s + ':1">I exalted it</button>' : '') + (x ? '<button type="button" class="btn" data-b="exalt:' + s + ':-1">One less</button>' : '') + '</div>';
    return out + '</section>';
  }
  function swaps(h, s, it, t, own) {
    var a = worth(h, it, t); return '<ul class="rank">' + own.map(function (o) { var x = o[0], tt = typeIn(x), b = worth(h, x, tt), d = b.n - a.n, say = d > 12 ? 'Yes, wear it' : d < -12 ? 'No, keep what you wear' : 'About even'; return '<li class="' + (d > 12 ? 'best' : '') + '">' + icon(tt, x, RAR[col(x)]) + '<div><b>' + esc(nm(x)) + '</b><p><strong>' + say + '.</strong> It has: ' + b.why.join(', ') + '. Worn now: ' + a.why.join(', ') + '.</p></div><button type="button" class="btn" data-b="wear:' + o[1] + ':' + s + '" aria-label="Wear ' + esc(nm(x)) + '">Wear it</button></li>'; }).join('') + '</ul><p class="small">Our own points: upgrades, effects you want, how well they rolled, and gem slots. The damage number in your game counts too, so look at it.</p>';
  }

  /* ---- pick a piece ---- */
  function star(h, id, n) { return '<button type="button" class="star" data-b="want:' + id + '" aria-pressed="' + !!h.want[id] + '"><span class="vh">Hunt for ' + esc(n) + '</span></button>'; }
  function pickName(h, s, it) {
    var t = kind(s), out = '<div class="piece"><p class="lab">' + label(s) + '</p><h1>' + (it ? 'Change it' : 'What goes here?') + '</h1>' + (it ? '<button type="button" class="btn" data-b="sel:' + s + ':name">Keep ' + esc(nm(it)) + '</button>' : ''), rows;
    if (t === 'w') {
      var ks = M.kinds.filter(function (k) { return s !== 'w0' || !/shield/.test(k.id); }), k = seek.kind && ks.some(function (x) { return x.id === seek.kind; }) ? seek.kind : it ? it.k : '';
      if (!k || sel === s + ':name' && seek.kind === '*') return out + '<p>First, what kind?</p></div><div class="kgrid">' + ks.map(function (x) { return '<button type="button" data-b="kind:' + s + ':' + x.id + '">' + E.pic(x.id) + '<b>' + esc(x.name) + '</b></button>'; }).join('') + '</div>';
      var l = M.arms.filter(function (x) { return x[1] === k; }).sort(function (a, b) { return (a[2] ? 0 : 1) - (b[2] ? 0 : 1) || E.missing(h.stats, a[2]) - E.missing(h.stats, b[2]); });
      rows = l.map(function (x) { var m = E.missing(h.stats, x[2]), id = 'w-' + E.sid(x[0]); return '<li><button type="button" data-b="name:' + s + ':' + k + ':' + E.sid(x[0]) + '"><b>' + esc(x[0]) + (x[5] ? ' <em>Unique</em>' : '') + '</b><span class="' + (x[2] ? m ? 'no' : 'yes' : '') + '">' + (x[2] ? (m ? 'Needs ' + E.needText(x[2]) + ', you are ' + m + ' short' : 'You can hold it. Needs ' + E.needText(x[2])) : 'Its needs are not written down') + '</span></button>' + star(h, id, x[0]) + '</li>'; });
      return out + '<p>' + esc(E.kindOf(k).feel) + '</p><button type="button" class="btn" data-b="kind:' + s + ':*">Another kind</button></div>' + (l.length > 8 ? find(E.many(E.kindOf(k)).toLowerCase()) : '') + '<ul class="opts pickl"><li><button type="button" data-b="name:' + s + ':' + k + ':"><b>Any ' + esc(E.kindOf(k).name.toLowerCase()) + '</b><span>I don’t know its name, or it is not listed</span></button></li>' + rows.join('') + '</ul>';
    }
    if (t === 'r') {
      var best = look(h).rings, on = RINGS.filter(function (r) { return r !== s; }).map(function (r) { return get(h, r) && get(h, r).n; });
      rows = M.rings.filter(function (x) { return on.indexOf(x[0]) < 0; }).sort(function (a, b) { return (best.indexOf(b[0]) >= 0) - (best.indexOf(a[0]) >= 0); }).map(function (x) { return '<li><button type="button" data-b="put:' + s + ':' + esc(x[0]) + '"><b>' + esc(x[0]) + (best.indexOf(x[0]) >= 0 ? ' <em>Suits you</em>' : '') + '</b><span>' + esc(x[1]) + '</span></button>' + star(h, 'r-' + E.sid(x[0]), x[0]) + '</li>'; });
      return out + '<p>You start with room for two rings. The Watcher sells more room for Plague Ichor.</p></div>' + find('rings') + '<ul class="opts pickl">' + rows.join('') + '</ul>';
    }
    var f = seek.cloth || E.CLOTH[h.weight][0]; rows = M.armour.filter(function (x) { return f === 'all' || x[1] === f; }).sort(function (a, b) { return (b[2] || b[3] ? 1 : 0) - (a[2] || a[3] ? 1 : 0); }).map(function (x) { var n = x[0].replace(/ Set$/, ''); return '<li><button type="button" data-b="put:' + s + ':' + esc(n) + '"><b>' + esc(n) + '</b><span>' + x[1].charAt(0).toUpperCase() + x[1].slice(1) + (x[2] ? '. ' + esc(x[2]) : '') + '</span></button>' + star(h, 'a-' + E.sid(x[0]), n) + '</li>'; });
    return out + '<p>Pick the set it belongs to. ' + E.WEIGHT[h.weight][0] + ' gear is mostly ' + E.CLOTH[h.weight].join(' and ') + '.</p><div class="chips" role="group" aria-label="Kind of armour">' + ['cloth', 'leather', 'mesh', 'plate', 'all'].map(function (x) { return '<button type="button" data-b="cloth:' + x + '" aria-pressed="' + (f === x) + '">' + x.charAt(0).toUpperCase() + x.slice(1) + '</button>'; }).join('') + '</div></div>' + find('a set, or type any name') + '<button type="button" class="btn" data-b="own:' + s + '">Use the name I typed</button><ul class="opts pickl">' + rows.join('') + '</ul>';
  }

  /* ---- taps ---- */
  var KEEP = ['arms', 'gear', 'bag', 'want', 'got', 'dmg', 'level', 'stats'];
  function snap(h) { return JSON.stringify(KEEP.map(function (k) { return h[k]; })); }
  function done(h, old, msg, big) { E.store(); W.redraw(); if (!msg) return; var id = h.id, aft = snap(h); W.toast(msg, function () { var n = W.by(E.heroes(), id); if (!n) return; if (snap(n) !== aft) { W.toast('You have changed more since then, so that can’t be undone.'); return; } JSON.parse(old).forEach(function (v, i) { n[KEEP[i]] = v; }); E.store(); W.redraw(); }, big); }
  function put(h, s, x) { if (kind(s) === 'w') { var i = +s.charAt(1); if (i >= h.arms.length) h.arms.push(x); else h.arms[i] = x; if (!i && E.kindOf(x.k).stats.indexOf(h.dmg) < 0) h.dmg = E.kindOf(x.k).stats[0]; } else h.gear[s] = x; }
  function strip1(x) { var o = Object.assign({}, x); delete o.s; return o; }
  function off(h, s) { if (kind(s) === 'w') h.arms.splice(+s.charAt(1), 1); else delete h.gear[s]; }
  function toBag(h, s, it) { var x = Object.assign({}, it); if (!x.k) x.s = kind(s); h.bag.push(x); }
  function full(h) { if (h.bag.length < E.MAXBAG) return false; W.toast('Your stash is full. Remove something first.'); return true; }
  function act(a, el) {
    var h = me(), k = a[0], s = a[1], old, it, x, n; if (!h) return; old = snap(h); it = s && WORN.indexOf(s) >= 0 ? get(h, s) : null;
    if (k === 'sel') { sel = sel === s + ':' + a[2] ? '' : s + ':' + a[2]; seek.kind = ''; if (sel && W.sub() !== 'slot-' + s) { go(s); return; } W.redraw(); var f = W.view.querySelector('.opts button'); if (sel && f) { E.focusOn('[data-b="' + a.join(':') + '"]'); near(); } return; }
    if (k === 'pickgem' || k === 'pickrune' || k === 'pickfx') { x = k === 'pickgem' ? 'g' + Math.max(0, free(it.g, G.COL[col(it)][1])) : k === 'pickrune' ? 'u' + Math.max(0, free(it.r, G.COL[col(it)][3])) : 'e'; sel = s + ':' + x; if (W.sub() !== 'slot-' + s) { go(s); setTimeout(near, 60); } else { W.redraw(); near(); } return; }
    if (k === 'cloth') { seek.cloth = s; W.redraw(); return; }
    if (k === 'kind') { seek.kind = a[2]; if (a[2] === '*') sel = s + ':name'; W.redraw(); if (W.view.querySelector('.pickl button')) W.view.querySelector('.pickl button').focus({ preventScroll: true }); return; }
    if (k === 'want') { if (h.want[s]) delete h.want[s]; else h.want[s] = 1; E.store(); el = h.want[s]; W.redraw(); W.toast(el ? 'On your hunting list.' : 'Off your hunting list.'); return; }
    if (k === 'found') { if (full(h)) return; delete h.want[s]; n = s.slice(2); if (s.charAt(0) === 'w') { x = M.arms.filter(function (y) { return E.sid(y[0]) === n; })[0]; h.got[s] = 1; h.bag.push({ k: x[1], w: x[0] }); } else if (s.charAt(0) === 'r') { x = M.rings.filter(function (y) { return E.sid(y[0]) === n; })[0]; h.got[s] = 1; h.bag.push({ s: 'r', n: x[0] }); } else { x = M.armour.filter(function (y) { return E.sid(y[0]) === n; })[0]; h.bag.push({ s: 'a', n: x[0].replace(/ Set$/, '') }); } done(h, old, x[0] + ' is in your stash.', 1); return; }
    if (k === 'name' || k === 'put' || k === 'own') {
      if (k === 'name') { x = { k: a[2], w: '' }; n = M.arms.filter(function (y) { return a[3] && E.sid(y[0]) === a[3]; })[0]; if (n) { x.w = n[0]; h.got['w-' + a[3]] = 1; delete h.want['w-' + a[3]]; } if (it && it.k === a[2] && !it.w) x = Object.assign({}, it, x); }
      else { n = k === 'put' ? a.slice(2).join(':') : (W.view.querySelector('[data-sift]') || {}).value || ''; n = n.trim().slice(0, 40); if (!n) { W.toast('Type its name in the box first.'); W.view.querySelector('[data-sift]').focus(); return; } x = { n: n }; if (kind(s) === 'r') { h.got['r-' + E.sid(n)] = 1; delete h.want['r-' + E.sid(n)]; } else delete h.want['a-' + E.sid(n + ' Set')]; }
      var was = it && nm(it) !== nm(x) && (it.w || it.n) && h.bag.length < E.MAXBAG; if (was) toBag(h, s, it); if (kind(s) === 'w' && !it) s = 'w' + h.arms.length; put(h, s, x); sel = ''; seek.kind = ''; done(h, old, nm(x) + ' is on.' + (was ? ' ' + nm(it) + ' went to your stash.' : '')); if (W.sub() !== 'slot-' + s) go(s); else { W.view.focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: 'instant' }); } return;
    }
    if (k === 'wear') { x = h.bag[+s]; if (!x) return; var t = typeIn(x), to = a[2]; if (!to) to = x.k ? /shield/.test(x.k) ? 'w' + Math.min(2, Math.max(1, h.arms.findIndex(function (y) { return /shield/.test(y.k); }) > 0 ? h.arms.findIndex(function (y) { return /shield/.test(y.k); }) : h.arms.length)) : 'w0' : t === 'r' ? RINGS.filter(function (r) { return !h.gear[r]; })[0] || 'r0' : t; n = get(h, to); h.bag.splice(+s, 1); if (n) toBag(h, to, n); put(h, to, strip1(x)); done(h, old, nm(x) + ' is on.' + (n ? ' ' + nm(n) + ' went to your stash.' : '')); return; }
    if (k === 'toss') { x = h.bag.splice(+s, 1)[0]; done(h, old, nm(x) + ' removed.', 1); return; }
    if (!it) return;
    if (k === 'stow') { if (full(h)) return; toBag(h, s, it); off(h, s); done(h, old, nm(it) + ' is in your stash.', 1); if (kind(s) === 'w' || 1) W.go('me'); return; }
    if (k === 'clear') { off(h, s); done(h, old, nm(it) + ' removed.', 1); W.go('me'); return; }
    if (k === 'main') { x = h.arms.splice(+s.charAt(1), 1)[0]; h.arms.unshift(x); if (E.kindOf(x.k).stats.indexOf(h.dmg) < 0) h.dmg = E.kindOf(x.k).stats[0]; done(h, old, nm(x) + ' is your main weapon now.'); go('w0'); return; }
    if (k === 'have') { h.got['w-' + E.sid(it.w)] = 1; delete h.want['w-' + E.sid(it.w)]; done(h, old, 'Good find.'); return; }
    if (k === 'up') { if ((it.u || 0) >= 9) return; it.u = (it.u || 0) + 1; done(h, old, nm(it) + ': ' + tier(it.u).toLowerCase() + '.'); spark(); return; }
    if (k === 'down') { it.u--; if (!it.u) delete it.u; done(h, old, nm(it) + ': ' + tier(it.u).toLowerCase() + '.'); return; }
    if (k === 'col') { if (col(it) === a[2]) return; x = G.clean(Object.assign({}, it, { c: a[2] }), typeOf(s, it), it.k ? { k: it.k, w: it.w } : { n: it.n }); var lost = ['g', 'r', 'e'].some(function (f) { return (it[f] || []).filter(Boolean).length > (x[f] || []).filter(Boolean).length; }); put(h, s, x); sel = ''; done(h, old, G.COL[a[2]][0] + '. ' + (lost ? 'What no longer fits was taken off.' : G.COL[a[2]][1] === 4 ? 'Four gem slots.' : 'One gem slot.'), lost); return; }
    if (k === 'gem' || k === 'rune') { var F = k === 'gem' ? 'g' : 'r', l = (it[F] || []).slice(); n = a.slice(3).join(':'); while (l.length < +a[2]) l.push(''); l[+a[2]] = n; if (l.some(Boolean)) it[F] = l; else delete it[F]; x = 'sel:' + s + ':' + (k === 'gem' ? 'g' : 'u') + a[2]; sel = ''; done(h, old, n ? n + ' is in.' : 'Slot emptied.'); E.focusOn('[data-b="' + x + '"]'); near(1); return; }
    if (k === 'fx') { it.e = (it.e || []).concat([[a[2], 0]]); sel = ''; done(h, old); W.say('Added. Now set the number.'); E.focusOn('[data-b="fxv:' + s + ':' + (it.e.length - 1) + ':1"]'); near(1); return; }
    if (k === 'fxv') { x = it.e[+a[2]]; var q = G.E[x[0]][2][typeOf(s, it)]; x[1] = !x[1] ? +a[3] > 0 ? q[0] : 0 : Math.max(0, Math.min(300, x[1] + +a[3])); if (x[1] && x[1] < 1) x[1] = 0; done(h, old); W.say(words(x)); return; }
    if (k === 'fxd') { x = it.e.splice(+a[2], 1)[0]; if (!it.e.length) delete it.e; done(h, old, 'Effect removed.', 1); return; }
    if (k === 'exalt') { it.x = Math.max(0, Math.min(4, (it.x || 0) + +a[2])); n = it.x; if (!n) delete it.x; done(h, old, 'Exalted ' + n + ' of 4 times.'); return; }
  }
  function free(l, n) { for (var i = 0; i < n; i++) if (!l || !l[i]) return i; return -1; }
  function go(s) { W.go('me/slot-' + s); }
  function near(soft) { var n = W.view.querySelector('.work [aria-expanded=true]') || document.activeElement; if (n && W.view.contains(n) && n !== W.view) n.scrollIntoView({ block: soft ? 'nearest' : 'center', behavior: 'instant' }); }
  function spark() { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; var n = W.view.querySelector('.dia.lg'); if (n) { n.classList.remove('hit'); void n.getBoundingClientRect(); n.classList.add('hit'); } }

  /* ---- level up ---- */
  var TOP = 60, SOFT = { h: [30], st: [15, 25], fo: [16], l: [50] };
  function dr(h) { if (draft.id !== h.id) draft = { id: h.id, p: {} }; return draft.p; }
  function sum(p) { return ORD.reduce(function (n, o) { return n + (p[o[0]] || 0); }, 0); }
  function room(h) { return (h.level - 1) * 3 - E.spent(h.stats); }
  function plan(h, lv) { var g = E.goals(h), st = {}; ORD.forEach(function (o) { st[o[0]] = 10; }); E.spend(h, st, lv, (lv - 1) * 3); return st; }
  function total(k, v) { var n = 0, i; for (i = 10; i < v; i++) n += k === 'h' ? i < 30 ? 9 : 8 : k === 'st' ? i < 15 ? 4 : i < 25 ? 3 : 2 : k === 'fo' ? i < 16 ? 17 : 10 : k === 'l' ? i < 50 ? 10 : 6 : 4.5; return Math.round(n); }
  function gives(k, v) { var n = total(k, v); return !n ? 'Starting value' : k === 'h' ? '+' + n + ' health' : k === 'st' ? '+' + n + ' stamina' : k === 'fo' ? 'about +' + n + ' focus' : k === 'l' ? '+' + n + ' load' : 'about +' + n + '% damage'; }
  function wheel(a, b, name) {
    var mx = 24; ORD.forEach(function (o) { mx = Math.max(mx, a[o[0]] - 6, b[o[0]] - 6); }); function pt(i, r) { var x = i * Math.PI / 4 - Math.PI / 2; return (Math.cos(x) * r).toFixed(1) + ' ' + (Math.sin(x) * r).toFixed(1); }
    function shape(s) { return 'M' + ORD.map(function (o, i) { return pt(i, 8 + (s[o[0]] - 10) / (mx - 4) * 78); }).join('L') + 'Z'; }
    return '<svg class="wheel" viewBox="-150 -112 300 224" role="img" aria-label="' + esc(name + ': ' + ORD.map(function (o) { return o[1] + ' ' + a[o[0]] + ', plan ' + b[o[0]]; }).join('. ')) + '">' + [26, 46, 66, 86].map(function (r) { return '<path class="g" d="M' + ORD.map(function (o, i) { return pt(i, r); }).join('L') + 'Z"/>'; }).join('') + '<path class="pl" d="' + shape(b) + '"/><path class="yo" d="' + shape(a) + '"/>' + ORD.map(function (o, i) { var x = Math.cos(i * Math.PI / 4 - Math.PI / 2); return '<text x="' + (x * 95).toFixed(0) + '" y="' + (Math.sin(i * Math.PI / 4 - Math.PI / 2) * 98 + 4).toFixed(0) + '" text-anchor="' + (x > .2 ? 'start' : x < -.2 ? 'end' : 'middle') + '">' + o[1] + '</text>'; }).join('') + '</svg>';
  }
  function statRow(h, o, p, left, tgt) {
    var k = o[0], v = h.stats[k], a = p[k] || 0, now = v + a, w = E.arm(h.arms[0].w), need = w && w[2] && w[2][k] > 10 && w[2][k], pc = function (n) { return Math.max(0, Math.min(100, (n - 10) / (TOP - 10) * 100)).toFixed(1); };
    var hint = need && now < need ? need - now + ' more to hold ' + w[0] : tgt[k] > now ? 'Plan: ' + tgt[k] + ' by now' : gives(k, now);
    return '<li class="p-' + k + '"><div class="sn"><b>' + o[1] + '</b><span>' + esc(hint) + '</span></div><div class="sbar"><i class="v" style="width:' + pc(v) + '%"></i><i class="d" style="left:' + pc(v) + '%;width:' + (pc(now) - pc(v)) + '%"></i>' + (SOFT[k] || []).map(function (n) { return '<i class="sf" style="left:' + pc(n) + '%"></i>'; }).join('') + (need ? '<i class="nd" style="left:' + pc(need) + '%"></i>' : '') + (tgt[k] > 10 ? '<i class="tg" style="left:' + pc(tgt[k]) + '%"></i>' : '') + '</div><div class="sp"><button type="button" data-b="pt:' + k + ':-1" aria-label="Take a point out of ' + o[1] + '"' + (a ? '' : ' disabled') + '>−</button><b>' + now + (a ? '<em>+' + a + '</em>' : '') + '</b><button type="button" data-b="pt:' + k + ':1" aria-label="Put a point in ' + o[1] + ', now ' + now + '"' + (left > 0 && now < 99 ? '' : ' disabled') + '>+</button></div></li>';
  }
  function ahead(h, lv) { var r = lv <= h.level ? null : E.ahead(h, lv), b = r ? r[r.length - 1][2] : h.stats; return wheel(h.stats, b, 'You now, and the plan at level ' + lv) + '<div><p class="big">Level <b>' + lv + '</b></p><ul class="then">' + ORD.filter(function (o) { return b[o[0]] > h.stats[o[0]]; }).map(function (o) { return '<li class="p-' + o[0] + '"><b>' + b[o[0]] + '</b> ' + o[1] + ' <small>+' + (b[o[0]] - h.stats[o[0]]) + '</small></li>'; }).join('') + '</ul>' + (lv <= h.level ? '<p>Move the slider to look ahead.</p>' : '') + '</div>'; }
  function stones(h) { /* what is coming, level by level */
    var r = E.ahead(h, E.MAXL), out = [], a = h.arms.map(function (x) { return x.w; }).concat(Object.keys(h.want).filter(function (x) { return x.charAt(0) === 'w'; }).map(function (x) { var y = M.arms.filter(function (z) { return 'w-' + E.sid(z[0]) === x; })[0]; return y && y[0]; })).filter(Boolean);
    a.forEach(function (n, i) { var w = E.arm(n), lv; if (a.indexOf(n) !== i || !w[2] || !E.missing(h.stats, w[2])) return; lv = E.when(h, w[2]); out.push([lv || 999, 'You can hold ' + n, lv ? 'Needs ' + E.needText(w[2]) : 'This plan never gets there. It needs ' + E.needText(w[2]) + '.']); });
    var say = { h: 'Health slows a little', st: 'Stamina slows down', fo: 'Focus slows down', l: 'Equip load slows down' }; for (var k in SOFT) SOFT[k].forEach(function (n) { if (h.stats[k] >= n) return; var x = r.filter(function (y) { return y[2][k] >= n; })[0]; if (x) out.push([x[0], say[k], NAME[k] + ' ' + n + ' reached, so each new point gives less.']); });
    if (h.level < 10) out.push([10, 'Upgrade pace: tier 2', 'Have your main weapon near 5 of 9 upgrades from here.']); if (h.level < 20) out.push([20, 'Upgrade pace: tier 3', 'Have it near 7 of 9 from here.']); if (h.level < 21) out.push([21, 'Mottled gems start to drop', 'They are stronger than chipped ones, so keep your white pieces open.']); if (h.level < 30) out.push([30, 'Finish pieces', 'Now rare embers and exalting are worth it.']);
    return out.sort(function (x, y) { return x[0] - y[0]; });
  }
  W.levelPage = function (h) {
    if (!h) return E.head(h, 'points', 'Level up', 'You get three points a level, and every stat starts at 10.') + '<p><a class="btn main" href="#me">Make a character first</a></p>' + E.pointsMore(null);
    var p = dr(h), r = room(h), left = r - sum(p), tgt = plan(h, h.level), st = stones(h), any = sum(p); if (left < 0 && any) { draft.p = p = {}; any = 0; left = r; } seeAt = Math.max(h.level, Math.min(E.MAXL, seeAt || h.level + 5));
    return '<div class="page wide"><a class="up" href="#me">Workbench</a><h1>Level up</h1>' + E.nav('points') + E.who() +
      '<section class="lu" id="lu"><header><div class="lvlbig"><small>Level</small><b>' + h.level + '</b></div><div class="orbs"><p id="left" class="big">' + (left > 0 ? left + (left === 1 ? ' point' : ' points') + ' to place' : left < 0 ? 'Your stats add up to ' + -left + ' more than level ' + h.level + ' gives' : any ? 'All placed. Lock them in.' : 'Every point is placed') + '</p><div aria-hidden="true">' + (left > 0 ? new Array(Math.min(12, left) + 1).join('<i></i>') : '') + '</div></div><div class="row">' +
      (any ? '<button type="button" class="btn main" data-b="lock">Lock in ' + any + (any === 1 ? ' point' : ' points') + '</button>' : '') + (left > 0 ? '<button type="button" class="btn' + (any ? '' : ' main') + '" data-b="fill">Fill for me</button>' : '') + (any ? '<button type="button" class="btn" data-b="wipe">Start over</button>' : '') + (!any && left <= 0 && h.level < E.MAXL ? '<button type="button" class="btn main" data-b="lvup">I reached level ' + (h.level + 1) + '</button>' : '') + '</div>' + (left < 0 ? '<p class="small">Set your real level and stats on the <a href="#me/you">character page</a>.</p>' : '') + '</header>' +
      '<ul class="sts">' + ORD.map(function (o) { return statRow(h, o, p, left, tgt); }).join('') + '</ul><p class="ledg"><span><i class="tg"></i>Your plan now</span><span><i class="nd"></i>Your weapon needs this</span><span><i class="sf"></i>Points give less after this</span></p></section>' +
      '<p>Stats in the game don’t match? <a href="#me/you">Type them in</a>.</p>' +
      '<h2>Look ahead</h2><div class="lslide"><button type="button" class="btn" data-b="see:-1" aria-label="One level lower">−</button><input type="range" id="seelv" min="' + h.level + '" max="' + E.MAXL + '" value="' + seeAt + '" aria-label="Level to look at"><button type="button" class="btn" data-b="see:1" aria-label="One level higher">+</button></div><div id="ahead" class="ahead">' + ahead(h, seeAt) + '</div><p class="ledg"><span><i class="yo"></i>You now</span><span><i class="pl"></i>The plan at that level</span></p>' +
      (st.length ? '<h2>What’s coming</h2><ol class="stones">' + st.map(function (x) { return '<li><b>' + (x[0] === 999 ? '…' : x[0]) + '</b><div><h3>' + esc(x[1]) + '</h3><p>' + esc(x[2]) + '</p></div></li>'; }).join('') + '</ol><p class="small">Star a weapon and it joins this list. The plan and the pace are our own.</p>' : '') + E.pointsMore(h);
  };
  function lact(a) {
    var h = me(), p, k = a[0], old, l, x; if (!h) return false; p = dr(h); old = snap(h);
    if (k === 'pt') { if (+a[2] > 0 && room(h) - sum(p) <= 0) return true; x = Math.max(0, (p[a[1]] || 0) + +a[2]); if (x) p[a[1]] = x; else delete p[a[1]]; W.redraw(); W.say(NAME[a[1]] + ' ' + (h.stats[a[1]] + x) + '. ' + Math.max(0, room(h) - sum(p)) + ' left.'); return true; }
    if (k === 'fill') { var st = Object.assign({}, h.stats); for (x in p) st[x] += p[x]; l = E.spend(h, st, h.level, room(h) - sum(p)); for (x in l) p[x] = (p[x] || 0) + l[x]; W.redraw(); W.say('Placed: ' + E.words(p)); return true; }
    if (k === 'wipe') { draft.p = {}; W.redraw(); return true; }
    if (k === 'lock') { x = E.words(p); for (l in p) h.stats[l] = Math.min(99, h.stats[l] + p[l]); draft.p = {}; done(h, old, x + '.'); return true; }
    if (k === 'lvup') { h.level = Math.min(E.MAXL, h.level + 1); done(h, old, 'Level ' + h.level + '. Three new points.'); return true; }
    if (k === 'see') { seeAt = Math.max(h.level, Math.min(E.MAXL, seeAt + +a[1])); W.$('seelv').value = seeAt; W.$('ahead').innerHTML = ahead(h, seeAt); W.say('Level ' + seeAt); return true; }
    return false;
  }

  var before = W.moreIndex; W.moreIndex = function (idx, strip) {
    before(idx, strip); idx.push(['me', 'Workbench', 'Your gear', 'Every slot on your character. Upgrade, gems, runes, effects, colour, embers, exalting, stash and swap check.'], ['me/points', 'Level up', 'Your points', 'Place your stat points, look ahead, and see when you can hold a weapon.']);
    for (var k in G.E) idx.push(['me/slot-' + ({ w: 'w0', b: 'w0', s: 'w1' }[Object.keys(G.E[k][2])[0]] || Object.keys(G.E[k][2])[0]), G.E[k][0].replace(/#%? ?/, '').replace(/^./, function (c) { return c.toUpperCase(); }), 'Effect', G.E[k][1] + ' group. Found on: ' + Object.keys(G.E[k][2]).map(function (s) { var q = G.E[k][2][s]; return G.SLOT[s].toLowerCase() + (q ? ' ' + q[0] + ' to ' + q[1] : ''); }).join(', ') + '.']);
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-b]'); if (!b || b.disabled) return; var q = b.getAttribute('data-b'), a = q.split(':'); if (!lact(a)) act(a, b);
    var f = document.activeElement; if (!f || f === document.body || !f.isConnected) { var n = [].filter.call(document.querySelectorAll('[data-b]'), function (x) { return x.getAttribute('data-b') === q && !x.disabled; })[0]; if (!n && a[0] === 'pt') n = W.view.querySelector('.lu .btn.main') || W.view.querySelector('[data-b="pt:' + a[1] + ':' + -a[2] + '"]'); if (!n && /^(lock|fill|wipe|lvup)$/.test(a[0])) n = W.view.querySelector('.lu .btn.main'); (n || W.view).focus({ preventScroll: true }); }
  });
  document.addEventListener('input', function (e) {
    var t = e.target; if (t.id === 'seelv') { seeAt = +t.value; W.$('ahead').innerHTML = ahead(me(), seeAt); return; }
    if (t.hasAttribute('data-sift')) { var q = t.value.trim().toLowerCase().replace(/'/g, '’'), n = 0; W.view.querySelectorAll('.bright .opts li').forEach(function (l) { var on = l.textContent.toLowerCase().indexOf(q) >= 0; l.hidden = !on; if (on) n++; }); W.view.querySelectorAll('.grp').forEach(function (g) { g.hidden = !g.querySelector('li:not([hidden])'); }); var z = W.view.querySelector('.nofit'); if (z) z.hidden = n > 0; }
    var s = t.getAttribute('data-note'), h = me(), it = s && h && get(h, s); if (it) { if (t.value.trim()) it.t = t.value.slice(0, 160); else delete it.t; E.store(); }
  });
  document.addEventListener('change', function (e) { var s = e.target.getAttribute('data-bad'), h = me(), it = s && h && get(h, s); if (it) { if (e.target.value) it.b = e.target.value; else delete it.b; E.store(); } });
})();
