/* Wicked Guide: the game's own pictures. Icons sit on three sheets (icons.js says where), figures are one file for each armour set.
   Every figure stands in the same pose, so the character can wear the helmet of one set and the legs of another. */
(function () {
  'use strict';
  var W = window.WG, I = window.NRFTW_ICONS, M = window.NRFTW_ME, F = window.NRFTW_FACTS, AT = {}, SET = {}, PX = { w: 128, r: 88, g: 112 };
  ['w', 'r', 'g'].forEach(function (s) { I[s][2].forEach(function (n, i) { AT[n] = [s, i % I[s][0], Math.floor(i / I[s][0])]; }); });
  for (var q0 in I.sets) SET[q0] = I.sets[q0];   /* where the head is: [left, top, size] */
  function has(n) { return Object.prototype.hasOwnProperty.call(AT, n); }
  function pct(i, n) { return n > 1 ? +(i / (n - 1) * 100).toFixed(3) : 0; }
  function item(n, c) { if (!has(n)) return ''; var a = AT[n], s = I[a[0]]; return '<span class="pc-i it it-' + a[0] + (c ? ' ' + c : '') + '" aria-hidden="true" style="background-size:' + s[0] * 100 + '% ' + s[1] * 100 + '%;background-position:' + pct(a[1], s[0]) + '% ' + pct(a[2], s[1]) + '%"></span>'; }

  /* one weapon stands for its whole kind, where a weapon has no picture of its own */
  var REP = { katana: 'Midnight Blade', wakizashi: 'Hunter’s Knife', 'shield-small': '', 'shield-medium': '', 'shield-great': '' }, KIND = {};
  M.arms.forEach(function (a) { if (!KIND[a[1]] && !a[5] && has(a[0])) KIND[a[1]] = a[0]; }); M.arms.forEach(function (a) { if (!KIND[a[1]] && has(a[0])) KIND[a[1]] = a[0]; });
  for (var k in REP) if (REP[k] && has(REP[k]) && !KIND[k]) KIND[k] = REP[k];
  /* a piece the guide doesn't list can still have a picture, by the name you typed */
  var LOW = {}; I.w[2].forEach(function (n) { LOW[n.toLowerCase()] = n; });
  function named(it) { var n = it.o && it.o.nm; return it.w || n && LOW[String(n).trim().toLowerCase()] || ''; }
  function weapon(kind, name) { return item(arm(kind, name), name && !has(name) ? 'no' : ''); }   /* pale = a stand-in, we have no picture of this one */
  function arm(kind, name) { return name && has(name) ? name : KIND[kind] || 'Claymore'; }

  /* a piece of armour is a cut from the figure of its set: [left, top, size] on a 320 x 473 picture */
  var CUT = { h: [100, 52, 134], a: [78, 160, 178], g: [52, 262, 96], l: [86, 316, 156] };
  function key(n) { return String(n || '').replace(/ Set$/, '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, ''); }
  function pieceOf(n, s) { var q = key(n); return SET[q] && (!F.wear[n] || F.wear[n][s]) ? q : ''; }
  function wear(n, s) { var q = pieceOf(n, s) || 'none', c = s === 'h' && SET[q] || CUT[s]; return '<span class="pc-i wr' + (q === 'none' ? ' no' : '') + '" aria-hidden="true" style="background-image:url(art/set/' + q + '.webp);background-size:' + (320 / c[2] * 100).toFixed(1) + '% auto;background-position:' + (c[0] / (320 - c[2]) * 100).toFixed(1) + '% ' + (c[1] / (473 - c[2]) * 100).toFixed(1) + '%"></span>'; }
  var WHAT = { r: 'Fierce Ring', w: 'Blood-Rusted Sword' };
  function icon(t, it) { /* what a slot shows: the thing itself, else one of its kind */
    if (it && it.k) return weapon(it.k, named(it)); if (CUT[t]) return wear(it ? it.n : '', t);
    if (t === 'r') return item(it && has(it.n) ? it.n : WHAT.r, it ? '' : 'no'); return item(t === 's' ? arm('shield-medium') : t === 'b' ? arm('bow') : WHAT.w, it ? '' : 'no');
  }
  function crest(html, c) { return '<span class="crest real" style="--c:' + (c || '#bcd2e8') + '">' + html + '</span>'; }

  /* ---- the character: [picture, from, to, left, right] for each part, back to front ---- */
  var BAND = { l: [[330, 480, 0, 320]], a: [[166, 334, 0, 320]], g: [[284, 368, 40, 128], [284, 368, 208, 290]], h: [[-20, 170, 0, 320]] }, SOFT = 9, VIEW = [52, 8, 217, 464];
  function plan(h) {
    var g = h.gear || {}, get = function (s) { var it = g[s]; return it && pieceOf(it.n, s) || 'none'; }, l = ['l', 'a', 'g', 'h'].map(function (s) { return [s, get(s)]; }), same = l.every(function (x) { return x[1] === l[0][1]; });
    var arms = h.arms.map(function (a) { return [/shield/.test(a.k), arm(a.k, named(a))]; }), sh = arms.filter(function (a) { return a[0]; })[0], wp = arms.filter(function (a) { return !a[0]; });
    return { parts: same ? [['all', l[0][1]]] : l, back: wp.slice(0, 2).map(function (a) { return a[1]; }), shield: sh && sh[1] };
  }
  var SPOT = { b0: [76, 122, 160], b1: [76, 122, 160], sh: [196, 252, 84] };
  function sprite(n, x, y, z, flip) { var a = AT[n], p = PX[a[0]], s = I[a[0]]; return (flip ? '<g transform="matrix(-1 0 0 1 320 0)">' : '') + '<svg x="' + x + '" y="' + y + '" width="' + z + '" height="' + z + '" viewBox="' + a[1] * p + ' ' + a[2] * p + ' ' + p + ' ' + p + '"><image href="art/it-' + a[0] + '.webp" width="' + s[0] * p + '" height="' + s[1] * p + '"/></svg>' + (flip ? '</g>' : ''); }
  function figure(h, id) {
    var p = plan(h), u = 'd' + (id || ''), defs = '', out = '';
    p.parts.forEach(function (x) {
      var im = '<image href="art/set/' + x[1] + '.webp" width="320" height="473"'; if (x[0] === 'all') { out += im + '/>'; return; }
      defs += '<mask id="' + u + x[0] + '" maskUnits="userSpaceOnUse" x="0" y="-40" width="320" height="560">' + BAND[x[0]].map(function (b) { return '<rect x="' + b[2] + '" y="' + b[0] + '" width="' + (b[3] - b[2]) + '" height="' + (b[1] - b[0]) + '" fill="#fff" filter="url(#' + u + 'f)"/>'; }).join('') + '</mask>'; out += im + ' mask="url(#' + u + x[0] + ')"/>';
    });
    return '<svg class="fig" viewBox="' + VIEW.join(' ') + '" aria-hidden="true"><defs><filter id="' + u + 'f" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="4"/></filter><radialGradient id="' + u + 'r"><stop offset="0" stop-color="#8fc4ff" stop-opacity=".38"/><stop offset="1" stop-color="#8fc4ff" stop-opacity="0"/></radialGradient>' + defs + '</defs><ellipse cx="163" cy="250" rx="130" ry="225" fill="url(#' + u + 'r)"/><ellipse cx="163" cy="448" rx="78" ry="11" fill="#03101d" opacity=".7"/>' +
      p.back.map(function (n, i) { var s = SPOT['b' + i]; return sprite(n, s[0], s[1], s[2], i); }).reverse().join('') + out + (p.shield ? sprite.apply(null, [p.shield].concat(SPOT.sh)) : '') + '</svg>';
  }
  /* the same character on a canvas, for the picture you share */
  function paint(g, h, x, y, high, load) {
    var p = plan(h), z = high / VIEW[3], need = {}; p.parts.forEach(function (q) { need['art/set/' + q[1] + '.webp'] = 1; }); need['art/it-w.webp'] = 1; var l = Object.keys(need);
    return Promise.all(l.map(load)).then(function (im) {
      var by = {}; l.forEach(function (u, i) { by[u] = im[i]; }); g.save(); g.translate(x, y); g.scale(z, z); g.translate(-VIEW[0], -VIEW[1]);
      function it(n, a, b, s, flip) { var q = AT[n], pic = by['art/it-w.webp'], c = PX.w; if (!pic || q[0] !== 'w') return; g.save(); if (flip) { g.translate(320, 0); g.scale(-1, 1); } g.drawImage(pic, q[1] * c, q[2] * c, c, c, a, b, s, s); g.restore(); }
      p.back.map(function (n, i) { return [n, i]; }).reverse().forEach(function (q) { it.apply(null, [q[0]].concat(SPOT['b' + q[1]], [q[1]])); });
      p.parts.forEach(function (q) {
        var pic = by['art/set/' + q[1] + '.webp']; if (!pic) return; if (q[0] === 'all') { g.drawImage(pic, 0, 0, 320, 473); return; }
        BAND[q[0]].forEach(function (b) { var c = document.createElement('canvas'), k = c.getContext('2d'), v; c.width = 640; c.height = 946; k.scale(2, 2); k.drawImage(pic, 0, 0, 320, 473); k.globalCompositeOperation = 'destination-in'; v = k.createLinearGradient(0, b[0] - SOFT, 0, b[1] + SOFT); var s = 2 * SOFT / (b[1] - b[0] + 2 * SOFT); v.addColorStop(0, '#0000'); v.addColorStop(s, '#000'); v.addColorStop(1 - s, '#000'); v.addColorStop(1, '#0000'); k.fillStyle = v; k.fillRect(b[2], b[0] - SOFT, b[3] - b[2], b[1] - b[0] + 2 * SOFT); g.drawImage(c, 0, 0, 320, 473); });
      });
      if (p.shield) it.apply(null, [p.shield].concat(SPOT.sh)); g.restore();
    });
  }
  W.doll = { named: named, item: item, has: has, wear: wear, icon: icon, crest: crest, arm: arm, weapon: weapon, figure: figure, paint: paint, plan: plan, KIND: KIND };
})();
