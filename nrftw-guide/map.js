/* Wicked Guide maps: the painted island (zoom, layers, how to get there) and a route map for each walk. */
(function () {
  'use strict';
  var W = window.WG, A = window.NRFTW_ATLAS, R = window.NRFTW_ROUTES, D = W.D, esc = W.esc;
  var DEG = { N: 0, NE: 45, E: 90, SE: 135, S: 180, SW: 225, W: 270, NW: 315 }, FULL = { N: 'North', NE: 'North-east', E: 'East', SE: 'South-east', S: 'South', SW: 'South-west', W: 'West', NW: 'North-west', up: 'Climb', down: 'Go down' };
  W.arrow = function (s, big) { // the little direction badge
    if (!s.d) return big ? '' : '<span class="dir none"></span>';
    var turn = s.d === 'up' ? 0 : s.d === 'down' ? 180 : DEG[s.d], v = s.d === 'up' || s.d === 'down';
    return '<span class="dir' + (big ? ' lg' : '') + (v ? ' v' : '') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path style="transform:rotate(' + turn + 'deg)" d="' + (v ? 'M5 13l7-7 7 7M5 20l7-7 7 7' : 'M12 2l7 18-7-5-7 5z') + '"/></svg>' + FULL[s.d] + '</span>';
  };
  var GLYPH = { start: 'M5 21V4l13 4-13 5', talk: 'M4 5h16v11h-9l-5 4v-4H4z', whisper: 'M12 3c4 5 5 7 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 1 2 2 2 3-6z', key: 'M8 8a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM11.500 11.500H21v4M17 11.500V15', tool: 'M4 20L15 9M9 5c5-2 9 0 11 6-3-3-6-4-8-3z', lever: 'M5 20h14M12 20L7 7M7 7a2 2 0 1 0-.1 0', gate: 'M5 21V10a7 7 0 0 1 14 0v11M9.500 21V6M14.500 21V6M5 13h14', fight: 'M4 4l13 13M20 4L7 17M4 17l3 3M20 17l-3 3', boss: 'M5 11a7 7 0 0 1 14 0c0 3-1 4-2 5v4H7v-4c-1-1-2-2-2-5zM9 12h.01M15 12h.01', cook: 'M4 10h16l-2 9H6zM8 7V4M12 7V3M16 7V4', climb: 'M8 3v18M16 3v18M8 7h8M8 12h8M8 17h8', water: 'M3 9c3-3 6 3 9 0s6 3 9 0M3 16c3-3 6 3 9 0s6 3 9 0', cave: 'M3 20c0-9 4-15 9-15s9 6 9 15M9 20c0-4 1-6 3-6s3 2 3 6', item: 'M12 3l8 9-8 9-8-9z', home: 'M4 11l8-7 8 7M6 10v10h12V10', fire: 'M12 3c4 5 5 7 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 1 2 2 2 3-6z', puzzle: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.500 10a2.500 2.500 0 1 1 3.500 2.300c-.7.300-1 .700-1 1.700M12 17h.01' };

  /* ---- a route map: each stop is placed in the direction the sources give ---- */
  function plan(stops, w) {
    var pts = [], x = 0, y = 0, last = [0, -1], side = 1;
    stops.forEach(function (s, i) {
      var v, len = 84 + (s.far || 1) * 20;
      if (s.d === 'up') v = [.5 * side, -.87]; else if (s.d === 'down') v = [.5 * side, .87]; else if (s.d) { var r = DEG[s.d] * Math.PI / 180; v = [Math.sin(r), -Math.cos(r)]; } else v = null;
      function free(q) { return pts.every(function (p, k) { return Math.hypot(p.x - q[0], p.y - q[1]) > 76 && (k === 0 || k > pts.length - 1 || away(q, pts[k - 1], p) > 30) && (k === pts.length - 1 || away([p.x, p.y], { x: x, y: y }, { x: q[0], y: q[1] }) > 30); }); }
      if (i) {
        var tries = v ? [v] : [last, [-last[1], last[0]], [last[1], -last[0]], [1, 0], [0, 1], [-1, 0], [0, -1]], q = null, k, t;
        for (t = 0; t < 7 && !q; t++) for (k = 0; k < tries.length && !q; k++) { var c = [x + tries[k][0] * (len + t * 38), y + tries[k][1] * (len + t * 38)]; if (free(c)) { q = c; if (v || t < 9) last = tries[k]; } }
        if (!q) q = [x + (v || last)[0] * len, y + (v || last)[1] * len]; x = q[0]; y = q[1]; side = -side;
      }
      pts.push({ x: x, y: y, s: s });
    });
    var x0 = Math.min.apply(0, pts.map(function (p) { return p.x; })), x1 = Math.max.apply(0, pts.map(function (p) { return p.x; })), y0 = Math.min.apply(0, pts.map(function (p) { return p.y; })), y1 = Math.max.apply(0, pts.map(function (p) { return p.y; }));
    var pad = 50, k2 = Math.min(1, (w - pad * 2) / Math.max(1, x1 - x0)), kh = Math.min(1, 470 / Math.max(1, y1 - y0)); k2 = Math.min(k2, Math.max(kh, .7)); var kx = k2, ky = Math.max(k2, .72);
    var h = Math.max(stops.length < 3 ? 180 : 230, (y1 - y0) * ky + 118), ox = (w - (x1 - x0) * kx) / 2, oy = (h - (y1 - y0) * ky) / 2 - 4; pts.forEach(function (p) { p.x = ox + (p.x - x0) * kx; p.y = oy + (p.y - y0) * ky; }); for (var r = 0; r < 12; r++) pts.forEach(function (p, i) { pts.slice(0, i).forEach(function (o) { var dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy); if (d < 1) { dx = 1; dy = .4; d = 1.08; } if (d < 54) { var m = (55 - d) / 2; p.x += dx / d * m; p.y += dy / d * m; o.x -= dx / d * m; o.y -= dy / d * m; } }); p.x = Math.max(26, Math.min(w - 32, p.x)); p.y = Math.max(34, Math.min(h - 28, p.y)); }); return { pts: pts, h: h };
  }
  function away(q, a, b) { var dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((q[0] - a.x) * dx + (q[1] - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(q[0] - a.x - dx * t, q[1] - a.y - dy * t); }
  function draw(el) {
    var a = el.getAttribute('data-route').split('/'), leg = R[a[0]].legs[+a[1]], w = Math.max(280, Math.round(el.clientWidth)), P = plan(leg.stops, w), pts = P.pts, S = W.S, nx = W.nextStep(), here = -1;
    leg.stops.forEach(function (s, i) { if (here < 0 && nx && s.id === nx[1][0]) here = i; });
    var lines = '', nodes = '', boxes = pts.map(function (p) { return [p.x - 21, p.y - 21, p.x + 21, p.y + 21]; }), labels = '';
    var cor = [[w - 32, 38], [32, 38], [w - 32, P.h - 30], [32, P.h - 30]].filter(function (c) { return pts.every(function (p) { return Math.abs(p.x - c[0]) > 50 || Math.abs(p.y - c[1]) > 58; }); })[0]; /* the compass takes a free corner */
    if (!cor) { pts.forEach(function (p) { p.y += 62; }); boxes.forEach(function (b) { b[1] += 62; b[3] += 62; }); P.h += 62; cor = [w - 32, 38]; } boxes.push([cor[0] - 26, cor[1] - 32, cor[0] + 26, cor[1] + 24]);
    pts.forEach(function (p, i) {
      if (!i) return; var q = pts[i - 1], dx = p.x - q.x, dy = p.y - q.y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, bend = (i % 2 ? 1 : -1) * Math.min(9, l * .06), mx = (p.x + q.x) / 2 - uy * bend, my = (p.y + q.y) / 2 + ux * bend, done = S.done[p.s.id], on = i === here;
      var d = 'M' + (q.x + ux * 21).toFixed(1) + ' ' + (q.y + uy * 21).toFixed(1) + 'Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + (p.x - ux * 25).toFixed(1) + ' ' + (p.y - uy * 25).toFixed(1);
      lines += '<path class="rl' + (p.s.d ? '' : ' q') + (done ? ' ok' : '') + (on ? ' on' : '') + '" d="' + d + '" marker-end="url(#ah' + (done ? 'd' : on ? 'o' : '') + ')"/>';
      if (p.s.d === 'up' || p.s.d === 'down') { lines += '<g class="lad" transform="translate(' + mx.toFixed(1) + ' ' + my.toFixed(1) + ') rotate(' + (Math.atan2(dy, dx) * 180 / Math.PI).toFixed(0) + ')"><path d="M-9-5h18M-9 5h18M-6-5v10M0-5v10M6-5v10"/></g>'; boxes.push([mx - 10, my - 10, mx + 10, my + 10]); }
      for (var t = .3; t < .75; t += .2) boxes.push([q.x + dx * t - 4, q.y + dy * t - 4, q.x + dx * t + 4, q.y + dy * t + 4]);
    });
    var fixed = boxes.length; pts.forEach(function (p, i) {
      var s = p.s, c = (S.done[s.id] ? ' ok' : '') + (i === here ? ' here' : '') + (s.icon === 'whisper' ? ' wh' : s.icon === 'boss' ? ' bo' : ''), tw = s.label.length * 7.1 + 6;
      nodes += '<g class="rn' + c + '" data-stop="' + s.id + '" transform="translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')">' + (i === here ? '<circle class="pulse" r="20"/>' : '') + '<circle class="bg" r="19"/><path class="gl" transform="translate(-10 -10) scale(.83)" d="' + GLYPH[s.icon] + '"/><circle class="nb" cx="15" cy="-14" r="9"/><text class="nt2" x="15" y="-10" text-anchor="middle">' + (i + 1) + '</text></g>';
      var opt = [[p.x + 27, p.y + 5, 'start'], [p.x, p.y + 37, 'middle'], [p.x - 27, p.y + 5, 'end'], [p.x, p.y - 29, 'middle'], [p.x + 20, p.y + 32, 'start'], [p.x - 20, p.y + 32, 'end'], [p.x + 26, p.y - 18, 'start'], [p.x - 22, p.y - 22, 'end'], [p.x + 27, p.y + 24, 'start'], [p.x - 27, p.y + 24, 'end'], [p.x, p.y + 52, 'middle'], [p.x, p.y - 44, 'middle'], [p.x + 30, p.y - 34, 'start'], [p.x - 30, p.y - 34, 'end']], best = null, half = s.label.indexOf(' ') < 0 ? null : s.label.split(' ').reduce(function (a, t, n, all) { var x = [all.slice(0, n + 1).join(' '), all.slice(n + 1).join(' ')], len = Math.max(x[0].length, x[1].length); return x[1] && (!a || len < a.len) ? { x: x, len: len } : a; }, null);
      (half ? [[s.label], half.x] : [[s.label]]).forEach(function (rows) { // one line first, then two; every stop gets its name
        if (best && !best.hit) return; var tw2 = rows.length > 1 ? half.len * 7.1 + 6 : tw;
        opt.forEach(function (o, k) {
          if (best && !best.hit) return; var up = rows.length > 1 ? (k === 3 || k === 6 || k === 7 || k > 10 ? 16 : k === 0 || k === 2 ? 8 : 0) : 0, y = o[1] - up, l = o[2] === 'start' ? o[0] : o[2] === 'end' ? o[0] - tw2 : o[0] - tw2 / 2, b = [l, y - 13, l + tw2, y + 4 + (rows.length - 1) * 16]; if (b[0] < 4 || b[2] > w - 4 || b[1] < 2 || b[3] > P.h - 2) return;
          var hit = boxes.reduce(function (n, z, m) { return n + (m !== i && z[0] < b[2] && z[2] > b[0] && z[1] < b[3] && z[3] > b[1] ? (m < pts.length ? 5 : m >= fixed ? 4 : 1) : 0); }, 0); if (!best || hit < best.hit) best = { hit: hit, o: o, y: y, b: b, rows: rows };
        });
      });
      if (best) { boxes.push(best.b); labels += '<text class="lb' + (i === here ? ' on' : '') + '" text-anchor="' + best.o[2] + '">' + best.rows.map(function (t, k) { return '<tspan x="' + best.o[0].toFixed(1) + '" y="' + (best.y + k * 16).toFixed(1) + '">' + esc(t) + '</tspan>'; }).join('') + '</text>'; }
    });
    var ah = function (i, c) { return '<marker id="ah' + i + '" viewBox="0 0 8 8" refX="5" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0l8 4-8 4z" fill="' + c + '"/></marker>'; };
    el.innerHTML = '<svg viewBox="0 0 ' + w + ' ' + P.h.toFixed(0) + '" width="' + w + '" height="' + P.h.toFixed(0) + '" role="img" aria-label="Route sketch for ' + esc(leg.name) + '. The steps in the list give the same directions in words."><defs>' + ah('', '#e6dcc3') + ah('d', '#8accb4') + ah('o', '#ffb27a') + '</defs>' + lines + nodes + labels + '<g class="rose" transform="translate(' + cor[0] + ' ' + cor[1] + ')"><circle r="19"/><path class="nn" d="M0-15l4 13h-8z"/><path d="M0 15l4-13h-8z"/><text y="-20" text-anchor="middle">N</text></g></svg>' + (leg.stops.some(function (s, i) { return i && !s.d; }) ? '<p class="key">Dashed: no source gives this direction.</p>' : '');
  }
  W.routes = function () { [].forEach.call(document.querySelectorAll('[data-route]'), draw); };
  document.addEventListener('click', function (e) { var g = e.target.closest('[data-stop]'), t = g && W.$('s-' + g.getAttribute('data-stop')); if (!t) return; t.scrollIntoView({ block: 'center' }); t.classList.remove('flash'); void t.offsetWidth; t.classList.add('flash'); });

  /* ---- the island ---- */
  var on = { w: true, l: true, e: true, fog: false, road: true }, st = null, from = '', to = '', pick = '', byHand = false;
  function name(id) { return W.by(D.places, id).name; }
  function reached(p) { return D.path.some(function (c) { return R[c.id].legs.some(function (l) { return l.place === p && l.stops.some(function (s) { return W.S.done[s.id]; }); }); }) || p === 'shallows'; }
  function now() { var n = W.nextStep(), s = n && W.stop(n[1][0]); return s ? s.leg.place : 'sacrament'; }
  function way(a, b) { // the shortest list of roads
    var Q = [[a, []]], seen = {}; seen[a] = 1; while (Q.length) { var c = Q.shift(); if (c[0] === b) return c[1]; A.roads.forEach(function (r) { [0, 1].forEach(function (k) { if (r[k] === c[0] && !seen[r[1 - k]]) { seen[r[1 - k]] = 1; Q.push([r[1 - k], c[1].concat([{ to: r[1 - k], say: r[3 + k], pts: k ? r[2].slice().reverse() : r[2], sure: r[5] }])]); } }); }); } return [];
  }
  function bearing(p) { var a = p[0], b = p[p.length - 1], g = (Math.atan2(b[0] - a[0], a[1] - b[1]) * 180 / Math.PI + 360) % 360; return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(g / 45) % 8]; }
  W.atlasPage = function () {
    var sub = W.sub(), m = /^to-(.+)/.exec(sub); if (m && W.by(D.places, m[1])) { to = m[1]; from = now() === to ? 'sacrament' : now(); if (from === to) from = 'glades'; } else if (!byHand || !from) from = now(); if (from === to) to = '';
    var opt = function (v, none) { return (none ? '<option value="">Pick a place</option>' : '') + D.places.map(function (p) { return '<option value="' + p.id + '"' + (p.id === v ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join(''); };
    return '<div class="page wide"><h1>Isola Sacra</h1><p class="lead">Drag to move, pinch or use the buttons to zoom. Tap a place to see what is there.</p>' +
      '<div class="deck"><div class="atlas" id="atlas" tabindex="0" role="group" aria-label="Map of the island. Arrow keys move it, plus and minus zoom."><div class="land" id="land"><img src="art/atlas.jpg" alt="Painted map of the island: beach and keep in the south-west, woods in the middle west, the walled city in the centre, forest to the north, snowy mountains to the north-east and farmland to the south." width="1600" height="1600" draggable="false"><svg viewBox="0 0 1000 1000" aria-hidden="true" id="over"></svg></div><div id="pins"></div>' +
      '<div class="zoom"><button type="button" data-z="1.6" aria-label="Zoom in">+</button><button type="button" data-z=".625" aria-label="Zoom out">−</button><button type="button" data-z="0" aria-label="Show the whole island"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button></div></div><div class="side"><div id="pick" role="status"></div>' +
      '<div class="chips" role="group" aria-label="Show on the map">' + [['w', 'Whispers'], ['l', 'Landmarks'], ['e', 'Ways in'], ['fog', 'Fog of war']].map(function (c) { return '<button type="button" data-layer="' + c[0] + '" aria-pressed="' + on[c[0]] + '">' + c[1] + '</button>'; }).join('') + '</div><p class="small">With fog on, the island clears as you tick steps.</p>' +
      '<section class="ways" id="ways"><h2>How do I get there?</h2><div class="ft"><label>From<select id="wfrom">' + opt(from) + '</select></label><label>To<select id="wto">' + opt(to, 1) + '</select></label></div><div id="wout" role="status"></div></section></div></div>' +
      '<h2>Every place</h2><div class="tiles">' + D.places.map(function (p) { return '<a class="tile" href="#places/' + p.id + '"><img src="art/place-' + p.id + '.jpg" alt="" loading="lazy" width="1280" height="640"><b>' + esc(p.name) + '</b><span>' + esc(p.under) + '</span></a>'; }).join('') + '</div><p class="covers">The painting is ours and not to scale. The positions come from a community map made from the game’s files.</p></div>';
  };
  function ways(fit) {
    var o = W.$('wout'), v = W.$('over'); if (!o) return; var w = to && from !== to ? way(from, to) : []; st.way = w;
    o.innerHTML = !to ? '' : from === to ? '<p>You are already there.</p>' : '<ol class="hops">' + w.map(function (h) { return '<li>' + W.arrow({ d: bearing(h.pts) }) + '<p><b>' + esc(name(h.to)) + '</b>' + esc(h.say) + '</p></li>'; }).join('') + '</ol><p class="small">Quicker: from any Whisper you can travel to Sacrament once its Marketplace Whisper is awake.</p>' + W.sure(Math.min.apply(0, w.map(function (h) { return h.sure; })));
    over(); if (fit && w.length) { var spot = function (i) { return LAB[i] || A.places[i]; }, p = [].concat.apply([spot(from), spot(to)], w.map(function (h) { return h.pts; })), x = p.map(function (q) { return q[0]; }), y = p.map(function (q) { return q[1]; }); frame(Math.min.apply(0, x), Math.min.apply(0, y), Math.max.apply(0, x), Math.max.apply(0, y)); }
  }
  function over() {
    var v = W.$('over'); if (!v) return; var h = '';
    if (on.fog) { h += '<defs><radialGradient id="fg"><stop offset="0" stop-color="#1b2427" stop-opacity=".97"/><stop offset=".62" stop-color="#1b2427" stop-opacity=".9"/><stop offset="1" stop-color="#1b2427" stop-opacity="0"/></radialGradient></defs>'; var F = { keep: [205, 605, 175, 80], glades: [350, 560, 145, 105], sacrament: [548, 488, 190, 150], pass: [810, 270, 215, 330], meadows: [470, 800, 225, 220], marin: [510, 205, 185, 215] }; for (var k in F) if (!reached(k)) h += '<ellipse cx="' + F[k][0] + '" cy="' + F[k][1] + '" rx="' + F[k][2] + '" ry="' + F[k][3] + '" fill="url(#fg)"/>'; }
    if (st.way && st.way.length) { var d = 'M' + st.way.map(function (w) { return w.pts.map(function (p) { return p.join(' '); }).join('L'); }).join('L'); h += '<path class="wy b" d="' + d + '"/><path class="wy" d="' + d + '"/>'; }
    v.innerHTML = h;
  }
  var LAB = { keep: [195, 612], shallows: [215, 712], glades: [350, 540], pass: [812, 408], marin: [512, 300], meadows: [450, 810], trench: [330, 640], iona: [372, 618], crucible: [470, 400], sacrament: [530, 500] };   /* where a name sits without covering its neighbour */
  function pins() {
    var P = W.$('pins'), h = '', here = now(); if (!P) return;
    A.marks.forEach(function (m) { if (m[0] === pick || on[m[2]] && !(on.fog && !reached(m[3]))) h += '<button type="button" class="pin k' + m[2] + '" data-pin="' + m[0] + '" data-x="' + m[4] + '" data-y="' + m[5] + '" aria-label="' + esc(m[1]) + '" tabindex="-1"><i></i><span>' + esc(m[1]) + '</span></button>'; });
    Object.keys(A.bosses).forEach(function (b) { var m = A.bosses[b], pl = { warrick: 'glades', twins: 'pass', brood: 'pass', huntress: 'meadows', caretaker: 'marin', egg: 'marin', echo: 'crucible' }[b]; if (!(on.fog && !reached(pl))) h += '<button type="button" class="pin kb' + (W.S.done['boss-' + b] ? ' ok' : '') + '" data-pin="boss-' + b + '" data-x="' + m[0] + '" data-y="' + m[1] + '" aria-label="Boss: ' + esc(W.by(D.bosses, b).name) + '" tabindex="-1"><i></i><span>' + esc(W.by(D.bosses, b).name) + '</span></button>'; });
    D.places.forEach(function (p) { var a = A.places[p.id]; if (LAB[p.id]) a = LAB[p.id]; h += '<button type="button" class="plc' + (p.id === here ? ' here' : '') + (p.id === 'trench' || p.id === 'crucible' || p.id === 'iona' ? ' und' : '') + '" data-pin="p-' + p.id + '" data-x="' + a[0] + '" data-y="' + a[1] + '">' + esc({ marin: 'Marin Woods', crucible: 'The Crucible' }[p.id] || p.name) + (p.id === here ? '<em>You are here</em>' : '') + '</button>'; });
    P.innerHTML = h; var c = pick && P.querySelector('[data-pin="' + pick + '"]'); if (c) c.classList.add('sel'); put();
  }
  function put() { // pins keep their size, only their spot moves
    if (!st) return; var L = W.$('land'), z = st.z / st.min; L.style.transform = 'translate(' + st.x + 'px,' + st.y + 'px) scale(' + st.z + ')'; var a = W.$('atlas'); a.className = 'atlas' + (z > 1.35 ? ' z2' : '') + (z > 2.3 ? ' z3' : '') + (st.drag ? ' drag' : '') + (a.classList.contains('glide') ? ' glide' : '');
    [].forEach.call(W.$('pins').children, function (e) { var x = st.x + e.dataset.x * st.z, y = st.y + e.dataset.y * st.z; e.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; e.style.visibility = x < 0 || y < 0 || x > st.w || y > st.h ? 'hidden' : ''; });
    if (z > 1.35) tidy(z > 2.3);
  }
  function clamp() { st.z = Math.max(st.min, Math.min(st.min * 7, st.z)); var s = 1000 * st.z; st.x = s < st.w ? (st.w - s) / 2 : Math.min(0, Math.max(st.w - s, st.x)); st.y = s < st.h ? (st.h - s) / 2 : Math.min(0, Math.max(st.h - s, st.y)); }
  function zoom(k, cx, cy) { var z = st.z; st.z = Math.max(st.min, Math.min(st.min * 7, z * k)); k = st.z / z; st.x = cx - (cx - st.x) * k; st.y = cy - (cy - st.y) * k; clamp(); put(); }
  /* close together, names cover each other: places and bosses keep theirs first */
  function tidy(all3) {
    var all = [].slice.call(W.$('pins').children), rank = function (e) { var c = e.className; return /sel/.test(c) ? 1 : /und/.test(c) ? 2 : /plc/.test(c) ? 0 : /kb/.test(c) ? 3 : /kw/.test(c) ? 4 : /ke/.test(c) ? 5 : 6; }, at = function (e) { return [st.x + e.dataset.x * st.z, st.y + e.dataset.y * st.z]; };
    var box = [[st.w - 64, st.h - 178, st.w, st.h]]; all.forEach(function (e) { if (/kb|sel/.test(e.className) && !/plc/.test(e.className)) { var p = at(e); box.push([p[0] - 9, p[1] - 9, p[0] + 9, p[1] + 9]); } });
    all.sort(function (a, b) { return rank(a) - rank(b); }).forEach(function (e) {
      var k = rank(e), p = at(e), name = /plc/.test(e.className), w = e.textContent.length * 7.8 + 8, r = name ? [p[0] - w / 2, p[1] - 12, p[0] + w / 2, p[1] + 12] : [p[0] + 10, p[1] - 9, p[0] + 14 + w, p[1] + 9]; if (k > 3 && !all3) return;
      var hit = r[2] > st.w - 2 || r[0] < 2 || box.some(function (q) { return r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]; }); e.classList.toggle('nl', hit && k > 1); if (!hit || k < 2) box.push(r);
    });
  }
  function frame(x0, y0, x1, y1) { var p = Math.min(80, st.w * .17), v = Math.min(80, st.h * .17); st.z = Math.min((st.w - p * 2) / Math.max(120, x1 - x0), (st.h - v * 2) / Math.max(120, y1 - y0)); st.z = Math.max(st.min, Math.min(st.min * 4, st.z)); st.x = st.w / 2 - (x0 + x1) / 2 * st.z; st.y = st.h / 2 - (y0 + y1) / 2 * st.z; clamp(); glide(); put(); }
  function glide() { var a = W.$('atlas'); a.classList.add('glide'); clearTimeout(glide.t); glide.t = setTimeout(function () { a.classList.remove('glide'); }, 450); }
  function side(m, id) { var a = A.places[id], b = [m[4], m[5]]; return Math.hypot(a[0] - b[0], a[1] - b[1]) < 18 ? ', near the middle' : ', on its ' + FULL[bearing([a, b])].toLowerCase() + ' side'; }
  function choose(id) {
    var o = W.$('pick'), m, pl, t, u, k; pick = id; if (!document.querySelector('[data-pin="' + id + '"]')) pins(); [].forEach.call(document.querySelectorAll('.pin.sel,.plc.sel'), function (e) { e.classList.remove('sel'); }); var e = document.querySelector('[data-pin="' + id + '"]'); if (e) e.classList.add('sel'); if (st) put();
    if (id.indexOf('p-') === 0) { pl = W.by(D.places, id.slice(2)); t = pl.name; u = pl.what; k = 'places/' + pl.id; }
    else if (id.indexOf('boss-') === 0) { var b = W.by(D.bosses, id.slice(5)); t = b.name; u = 'Boss. ' + b.where + '.'; k = 'bosses/' + b.id; }
    else { m = A.marks.filter(function (x) { return x[0] === id; })[0]; if (!m) return; pl = W.by(D.places, m[3]); t = m[1]; u = (m[2] === 'w' ? 'Whisper (checkpoint) in ' : m[2] === 'e' ? 'Way in, ' : 'Landmark in ') + pl.name + side(m, pl.id) + '.' + (m[6] < 2 ? ' The spot is right, but the name is a best guess.' : ''); k = 'places/' + pl.id; }
    o.innerHTML = '<div class="picked"><div><b>' + esc(t) + '</b><p>' + esc(u) + '</p></div><div class="row"><a class="btn" href="#' + k + '">Open the page</a>' + (pl ? '<button type="button" class="btn" data-to="' + pl.id + '">Directions</button>' : '') + '</div></div>';
  }
  function setup() {
    var a = W.$('atlas'); pick = ''; if (!a) { st = null; return; } st = { w: a.clientWidth, h: a.clientHeight, x: 0, y: 0, way: [] }; st.min = Math.min(st.w, st.h) / 1000; st.z = st.min; clamp(); pins(); ways(false);
    var sub = W.sub(), m = /^at-(.+)/.exec(sub), pt = {}, d0 = 0, moved = 0;
    if (m) { var k = A.marks.filter(function (x) { return x[0] === m[1]; })[0]; if (k) { frame(k[4] - 90, k[5] - 90, k[4] + 90, k[5] + 90); choose(k[0]); if (innerHeight < 700) a.scrollIntoView({ block: 'start', behavior: 'instant' }); } }
    else if (/^to-/.test(sub)) { ways(true); W.$('ways').scrollIntoView({ block: 'nearest', behavior: 'instant' }); }
    a.onpointerdown = function (e) { if (e.target.closest('.zoom')) return; pt[e.pointerId] = [e.clientX, e.clientY]; moved = 0; d0 = 0; };
    a.onpointermove = function (e) {
      var p = pt[e.pointerId]; if (!p) return; if (e.pointerType === 'mouse' && !e.buttons) { a.onpointerup(e); return; } var ids = Object.keys(pt), dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); if (moved > 6 && !a.hasPointerCapture(e.pointerId)) try { a.setPointerCapture(e.pointerId); } catch (x) {}
      pt[e.pointerId] = [e.clientX, e.clientY]; var r = a.getBoundingClientRect(); st.drag = moved > 6;
      if (ids.length === 2) { var q = pt[ids[0]], s = pt[ids[1]], d = Math.hypot(q[0] - s[0], q[1] - s[1]), cx = (q[0] + s[0]) / 2 - r.left, cy = (q[1] + s[1]) / 2 - r.top; if (d0) zoom(d / d0, cx, cy); d0 = d; } else if (moved > 6) { st.x += dx; st.y += dy; clamp(); put(); }
    };
    a.onpointerup = a.onpointercancel = function (e) { delete pt[e.pointerId]; d0 = 0; st.drag = false; a.classList.remove('drag'); setTimeout(function () { moved = 0; }, 0); };
    a.addEventListener('click', function (e) { if (moved > 6) { e.stopPropagation(); e.preventDefault(); } }, true);
    a.onwheel = function (e) { if (!e.ctrlKey && !e.metaKey && document.activeElement !== a) return; if (!e.ctrlKey && (e.deltaY > 0 ? st.z <= st.min * 1.001 : st.z >= st.min * 6.99)) return; e.preventDefault(); var r = a.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0018)), e.clientX - r.left, e.clientY - r.top); };
    a.onkeydown = function (e) { if (e.target !== a) return; var k = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key]; if (k) { st.x += k[0]; st.y += k[1]; clamp(); put(); e.preventDefault(); } else if (e.key === '+' || e.key === '=') zoom(1.5, st.w / 2, st.h / 2); else if (e.key === '-') zoom(1 / 1.5, st.w / 2, st.h / 2); };
  }
  document.addEventListener('click', function (e) {
    var z = e.target.closest('[data-z]'); if (z && st) { var k = +z.getAttribute('data-z'); glide(); if (k) zoom(k, st.w / 2, st.h / 2); else { st.z = st.min; clamp(); put(); } return; }
    var l = e.target.closest('[data-layer]'); if (l && st) { k = l.getAttribute('data-layer'); on[k] = !on[k]; l.setAttribute('aria-pressed', on[k]); over(); pins(); return; }
    var p = e.target.closest('[data-pin]'); if (p) { choose(p.getAttribute('data-pin')); return; }
    var t = e.target.closest('[data-to]'); if (t) { to = t.getAttribute('data-to'); if (from === to) from = to === 'sacrament' ? 'glades' : 'sacrament'; W.$('wfrom').value = from; W.$('wto').value = to; ways(true); W.$('ways').scrollIntoView({ block: 'nearest' }); }
  });
  document.addEventListener('change', function (e) { if (e.target.id === 'wfrom') { from = e.target.value; byHand = true; } else if (e.target.id === 'wto') to = e.target.value; else return; ways(true); });
  var rs; window.addEventListener('resize', function () { clearTimeout(rs); rs = setTimeout(function () { W.routes(); var a = W.$('atlas'); if (!a || !st || a.clientWidth === st.w && a.clientHeight === st.h) return; var r = st.z / st.min, cx = (st.w / 2 - st.x) / st.z, cy = (st.h / 2 - st.y) / st.z; st.w = a.clientWidth; st.h = a.clientHeight; st.min = Math.min(st.w, st.h) / 1000; st.z = st.min * r; st.x = st.w / 2 - cx * st.z; st.y = st.h / 2 - cy * st.z; clamp(); put(); }, 120); });
  W.after = function () { W.routes(); setup(); if (W.after2) W.after2(); };
})();
