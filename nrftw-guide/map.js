/* Wicked Guide maps: the painted island (zoom, layers, how to get there) and a route map for each walk. */
(function () {
  'use strict';
  var W = window.WG, A = window.NRFTW_ATLAS, M = window.NRFTW_MARKS, R = window.NRFTW_ROUTES, D = W.D, esc = W.esc;
  var DEG = { N: 0, NE: 45, E: 90, SE: 135, S: 180, SW: 225, W: 270, NW: 315 }, FULL = { N: 'North', NE: 'North-east', E: 'East', SE: 'South-east', S: 'South', SW: 'South-west', W: 'West', NW: 'North-west', up: 'Climb', down: 'Go down' };
  W.arrow = function (s, big) { // the little direction badge
    if (!s.d) return big ? '' : '<span class="dir none"></span>';
    var turn = s.d === 'up' ? 0 : s.d === 'down' ? 180 : DEG[s.d], v = s.d === 'up' || s.d === 'down';
    return '<span class="dir' + (big ? ' lg' : '') + (v ? ' v' : '') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path style="transform:rotate(' + turn + 'deg)" d="' + (v ? 'M5 13l7-7 7 7M5 20l7-7 7 7' : 'M12 2l7 18-7-5-7 5z') + '"/></svg>' + (big && !v ? 'Head ' + FULL[s.d].toLowerCase() : FULL[s.d]) + '</span>';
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
        if (s.back != null && pts[s.back]) q = [pts[s.back].x - 58, pts[s.back].y + 26]; /* you return to an earlier stop */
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
    var a = el.getAttribute('data-route').split('/'), AH = a.join('-') + '-', leg = R[a[0]].legs[+a[1]], w = Math.max(280, Math.round(el.clientWidth)), P = plan(leg.stops, w), pts = P.pts, S = W.S, nx = W.nextStep(), here = -1;
    leg.stops.forEach(function (s, i) { if (here < 0 && nx && s.id === nx[1][0]) here = i; });
    var lines = '', nodes = '', boxes = pts.map(function (p) { return [p.x - 21, p.y - 21, p.x + 21, p.y + 21]; }), labels = '';
    var cor = [[w - 32, 38], [32, 38], [w - 32, P.h - 30], [32, P.h - 30]].filter(function (c) { return pts.every(function (p) { return Math.abs(p.x - c[0]) > 50 || Math.abs(p.y - c[1]) > 58; }); })[0]; /* the compass takes a free corner */
    if (!cor) { pts.forEach(function (p) { p.y += 62; }); boxes.forEach(function (b) { b[1] += 62; b[3] += 62; }); P.h += 62; cor = [w - 32, 38]; } boxes.push([cor[0] - 26, cor[1] - 32, cor[0] + 26, cor[1] + 24]);
    pts.forEach(function (p, i) {
      if (!i) return; var q = pts[i - 1], dx = p.x - q.x, dy = p.y - q.y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, bend = (i % 2 ? 1 : -1) * Math.min(9, l * .06), mx = (p.x + q.x) / 2 - uy * bend, my = (p.y + q.y) / 2 + ux * bend, done = S.done[p.s.id], on = i === here;
      var d = 'M' + (q.x + ux * 21).toFixed(1) + ' ' + (q.y + uy * 21).toFixed(1) + 'Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + (p.x - ux * 25).toFixed(1) + ' ' + (p.y - uy * 25).toFixed(1);
      lines += '<path class="rl' + (p.s.d ? '' : ' q') + (done ? ' ok' : '') + (on ? ' on' : '') + '" d="' + d + '" marker-end="url(#ah' + AH + (done ? 'd' : on ? 'o' : '') + ')"/>';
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
    var ah = function (i, c) { return '<marker id="ah' + AH + i + '" viewBox="0 0 8 8" refX="5" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0l8 4-8 4z" fill="' + c + '"/></marker>'; };
    el.innerHTML = '<svg viewBox="0 0 ' + w + ' ' + P.h.toFixed(0) + '" width="' + w + '" height="' + P.h.toFixed(0) + '" role="img" aria-label="Route sketch for ' + esc(leg.name) + '. The steps in the list give the same directions in words."><defs>' + ah('', '#e6dcc3') + ah('d', '#a9dcff') + ah('o', '#ffb27a') + '</defs>' + lines + nodes + labels + '<g class="rose" transform="translate(' + cor[0] + ' ' + cor[1] + ')"><circle r="19"/><path class="nn" d="M0-15l4 13h-8z"/><path d="M0 15l4-13h-8z"/><text y="-20" text-anchor="middle">N</text></g></svg>' + (leg.stops.some(function (s, i) { return i && !s.d; }) ? '<p class="key">Dashed line: we don’t know which way this goes. Follow the words.</p>' : '');
  }
  /* ---- the real map of a walk: a cut of the painted island, with a pin for each step we can place ---- */
  function pinOf(id) { // where a story step is on the island
    var f = W.weave && W.weave.get(id), s = f ? f.x[5] && [f.x[5], 2] : A.steps[id], p = s && s[0], q; if (!s) return null;
    if (p.indexOf('boss-') === 0) q = A.bosses[p.slice(5)]; else { q = A.marks.filter(function (m) { return m[0] === p; })[0]; q = q ? [q[4], q[5]] : (q = M.marks.filter(function (m) { return m[0] === p; })[0]) && [q[2], q[3]]; }
    return q ? { id: p, x: q[0], y: q[1], near: !s[1], way: s[2] } : null;
  }
  W.pinOf = pinOf;
  W.pinLink = function (id) { var p = pinOf(id); return p ? '<p class="pinl"><a class="btn" href="#places/at-' + p.id + '">' + (p.near ? 'See the area on the map' : 'See it on the map') + '</a></p>' : ''; };
  W.placed = function (l) { var n = 0, seen = {}; l.stops.forEach(function (s) { var p = pinOf(s.id); if (p) { n++; seen[p.id] = 1; } }); return n * 2 >= l.stops.length && Object.keys(seen).length > 1; };
  function land(el) {
    var a = el.getAttribute('data-lmap').split('/'), leg = R[a[0]].legs[+a[1]], w = Math.max(280, Math.round(el.clientWidth)), nx = W.nextStep(), S = W.S, G2 = [], ways = [], miss = [];
    leg.stops.forEach(function (s, i) { var p = pinOf(s.id); if (!p) { miss.push(i + 1); return; } if (p.way) ways.push(p.way); var o = G2.filter(function (g) { return g.x === p.x && g.y === p.y; })[0]; if (!o) G2.push(o = { x: p.x, y: p.y, near: p.near, n: [], s: [] }); o.n.push(i + 1); o.s.push(s); });
    var all = G2.map(function (g) { return [g.x, g.y]; }).concat([].concat.apply([], ways)), xs = all.map(function (q) { return q[0]; }), ys = all.map(function (q) { return q[1]; }), x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys);
    var h = Math.round(Math.max(230, Math.min(360, w * Math.max(.72, Math.min(1, (y1 - y0) / Math.max(1, x1 - x0)))))), z = Math.min((w - 110) / Math.max(40, x1 - x0), (h - 96) / Math.max(40, y1 - y0), 4), X = Math.max(0, Math.min(1000 - w / z, (x0 + x1) / 2 - w / z / 2)), Y = Math.max(0, Math.min(1000 - h / z, (y0 + y1) / 2 - h / z / 2)), px = function (q) { return [(q[0] - X) * z, (q[1] - Y) * z]; };
    G2.forEach(function (g) { var q = px([g.x, g.y]); g.X = q[0]; g.Y = q[1]; g.r = g.n.length > 1 ? 11 + g.n.length * 4 : 14; });
    for (var t = 0; t < 14; t++) G2.forEach(function (p, i) { G2.slice(0, i).forEach(function (o) { var dx = p.X - o.X, dy = p.Y - o.Y, d = Math.hypot(dx, dy) || 1, m = p.r + o.r + 3; if (d < m) { m = (m - d) / 2 + .5; if (d === 1) dx = 1; p.X += dx / d * m; p.Y += dy / d * m; o.X -= dx / d * m; o.Y -= dy / d * m; } }); });
    var pic = '<image href="art/atlas.jpg" x="' + (-X * z) + '" y="' + (-Y * z) + '" width="' + 1000 * z + '" height="' + 1000 * z + '"/>', T = 125 * z;
    for (var j = Math.floor(Y / 125); j <= Math.min(7, Math.floor((Y + h / z) / 125)); j++) for (var i = Math.floor(X / 125); i <= Math.min(7, Math.floor((X + w / z) / 125)); i++) pic += '<image href="art/map/' + i + '-' + j + '.webp" x="' + (i * T - X * z - .3).toFixed(1) + '" y="' + (j * T - Y * z - .3).toFixed(1) + '" width="' + (T + .6).toFixed(1) + '" height="' + (T + .6).toFixed(1) + '"/>';
    var box = G2.map(function (g) { return [g.X - g.r - 2, g.Y - g.r - 2, g.X + g.r + 2, g.Y + g.r + 2]; }), txt = '', nodes = '';
    function word(label, x, y, r, c, must) { // a name beside its pin, on whichever side is free
      var tw = label.length * 7.3 + 6, best = null; [[x + r + 5, y + 5, 'start'], [x - r - 5, y + 5, 'end'], [x, y + r + 16, 'middle'], [x, y - r - 7, 'middle'], [x + r, y + r + 12, 'start'], [x - r, y + r + 12, 'end'], [x + r, y - r - 3, 'start'], [x - r, y - r - 3, 'end'], [x + r, y + r + 16, 'end'], [x - r, y + r + 16, 'start'], [x + r, y - r - 7, 'end'], [x - r, y - r - 7, 'start'], [x, y + r + 32, 'middle'], [x, y - r - 23, 'middle']].forEach(function (o) {
        var l = o[2] === 'start' ? o[0] : o[2] === 'end' ? o[0] - tw : o[0] - tw / 2, b = [l, o[1] - 13, l + tw, o[1] + 4]; if (b[0] < 4 || b[2] > w - 4 || b[1] < 3 || b[3] > h - 3) return; var hit = box.reduce(function (n, q) { return n + (q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1] ? 1 : 0); }, 0); if (!best || hit < best[0]) best = [hit, o, b];
      }); if (!best || best[0] && !must) return false; box.push(best[2]); txt += '<text class="lb ' + c + '" x="' + best[1][0].toFixed(1) + '" y="' + best[1][1].toFixed(1) + '" text-anchor="' + best[1][2] + '">' + esc(label) + '</text>'; return true;
    }
    G2.forEach(function (g) {
      var here = g.s.some(function (s) { return nx && s.id === nx[1][0]; }), ok = g.s.every(function (s) { return S.done[s.id]; }); word((g.s.filter(function (s) { return nx && s.id === nx[1][0]; })[0] || g.s[0]).label, g.X, g.Y, g.r, here ? 'on' : '', 1);
      nodes += '<g class="rn lp' + (ok ? ' ok' : '') + (here ? ' here' : '') + (g.near ? ' ab' : '') + '" data-stop="' + (g.s.filter(function (s) { return !S.done[s.id]; })[0] || g.s[0]).id + '" transform="translate(' + g.X.toFixed(1) + ' ' + g.Y.toFixed(1) + ')">' + (here ? '<circle class="pulse" r="' + g.r + '"/>' : '') + '<rect class="bg" x="' + -g.r + '" y="-14" width="' + g.r * 2 + '" height="28" rx="14"/><text class="nt3" y="5" text-anchor="middle">' + g.n.join(', ') + '</text></g>';
    });
    var know = ''; A.marks.forEach(function (m) { // Whispers near by, so you know where to travel to
      if (m[2] !== 'w' || G2.some(function (g) { return g.x === m[4] && g.y === m[5]; })) return; var q = px([m[4], m[5]]); if (q[0] < 14 || q[1] < 14 || q[0] > w - 14 || q[1] > h - 14 || box.some(function (b) { return b[0] < q[0] + 9 && b[2] > q[0] - 9 && b[1] < q[1] + 9 && b[3] > q[1] - 9; })) return;
      box.push([q[0] - 10, q[1] - 10, q[0] + 10, q[1] + 10]); word(m[1], q[0], q[1], 10, 'wl', 0); know += '<g transform="translate(' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ')"><circle r="10" fill="#0e263e" stroke="#ffb27a" stroke-width="1.6"/><path transform="translate(-7 -7) scale(.58)" fill="#ffb27a" d="M12 2.500c4.500 5 6 7.500 6 11a6 6 0 0 1-12 0c0-2.200 1.200-3.600 2.400-4.700.4 1.500 1 2.200 1.800 2.200 1.300-1.700 1.800-4.500 1.800-8.500z"/></g>';
    });
    var road = ways.map(function (q) { return '<path class="rl q on" d="M' + q.map(function (c) { return px(c).map(function (v) { return v.toFixed(1); }).join(' '); }).join('L') + '"/>'; }).join('');
    el.innerHTML = '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img" aria-label="Map of ' + esc(leg.name) + '. North is up. The steps in the list give the same directions in words.">' + pic + road + know + nodes + txt + '</svg><p>North is up. ' + (know ? 'A flame is a Whisper you can travel to. ' : '') + (ways.length ? 'The dotted line is the rough way round. ' : '') + (G2.some(function (g) { return g.near; }) ? 'A dashed pin shows the area, not the exact spot. ' : '') + (miss.length ? (miss.length > 1 ? 'Steps ' : 'Step ') + miss.join(', ').replace(/, (\d+)$/, ' and $1') + (miss.length > 1 ? ' are' : ' is') + ' not on this map. Follow the words for ' + (miss.length > 1 ? 'those.' : 'that one.') : '') + '</p>';
  }
  document.addEventListener('toggle', function (e) { if (e.target.className === 'lsk' && e.target.open) [].forEach.call(e.target.querySelectorAll('[data-route]'), draw); }, true);
  W.routes = function () { [].forEach.call(document.querySelectorAll('[data-route]'), draw); [].forEach.call(document.querySelectorAll('[data-lmap]'), land); };
  document.addEventListener('click', function (e) { var g = e.target.closest('[data-stop]'), t = g && W.$('s-' + g.getAttribute('data-stop')); if (!t) return; t.scrollIntoView({ block: 'center' }); t.classList.remove('flash'); void t.offsetWidth; t.classList.add('flash'); });

  /* ---- the island ----
     The painting is one 1024 picture, with 8 x 8 sharper tiles laid over it when you zoom in. About 2,000 small marks (marks.js) are drawn on one canvas.
     Place names, bosses, Whispers, landmarks and ways in are real buttons in #pins. Found marks are saved in S.found as {id: 1}. */
  var MARKS = M.marks.map(function (m) { var w = M.words[m[1]]; return { id: m[0], k: M.kinds[w[0]], t: w[1], x: m[2], y: m[3], h: m[4], p: M.areas[m[5]] }; }), BYID = Object.create(null), KIND = {};
  A.marks.forEach(function (m) { if (m[2] === 'w') BYID[m[0]] = { id: m[0], k: 'w', t: m[1] + ' Whisper', name: m[1], x: m[4], y: m[5], h: M.whispers[m[0]], p: m[3], own: 1 }; });
  MARKS.forEach(function (m) { if (m.k === 'whisper') { m.k = 'w'; m.t = 'A Whisper with no name in our list'; } BYID[m.id] = m; });
  var G = { t: '#f5c95f', w: '#ffb27a', r: '#9ccbea', g: '#a5d58c', f: '#83d3d6', n: '#f0e6cf', b: '#ff8573' };
  /* kind: [name in the filter list, colour, drawing, filled?] */
  var K = {
    w: ['Whispers', G.w, 'M12 2.500c4.500 5 6 7.500 6 11a6 6 0 0 1-12 0c0-2.200 1.200-3.600 2.400-4.700.4 1.500 1 2.200 1.800 2.200 1.300-1.700 1.800-4.500 1.800-8.500z', 1], fire: ['Campfires', G.w, 'M4 21l16-5M4 16l16 5M12 2.500c3.500 4 4.500 5.500 4.500 8a4.500 4.500 0 0 1-9 0c0-2.500 2-4 4.500-8z'], l: ['Landmarks', G.n, 'M6 21V4M6 4h12l-3 4.500 3 4.500H6'], e: ['Ways in', G.r, 'M5 21V11a7 7 0 0 1 14 0v10M9.500 21v-9.500a2.500 2.500 0 0 1 5 0V21M3 21h18'], b: ['Bosses', G.b, 'M5 11a7 7 0 0 1 14 0c0 3-1 4-2 5v4H7v-4c-1-1-2-2-2-5zM9 12h.01M15 12h.01'],
    big: ['Large and special chests', G.t, 'M3 11c0-5 3-7 9-7s9 2 9 7v9H3zM3 11h18M10 9h4v5h-4z'], chest: ['Medium and small chests', G.t, 'M4.500 8h15v11h-15zM4.500 12h15M10.500 11h3v3.500h-3z'], shiny: ['Shinies', G.t, 'M12 2l2.800 7.200L22 12l-7.200 2.800L12 22l-2.800-7.200L2 12l7.200-2.800z', 1], key: ['Keys and tools', G.t, 'M8 7.500a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 11.500h9.500v4M17.500 11.500v3'], dig: ['Digging spots', G.t, 'M14 10l5-5M16.500 2.500l5 5M14 10l-1.500 0-7 4c-3 3-2 7-1.500 7s4 1 7-2l3-7.500z'],
    lift: ['Ladders, levers and lifts', G.r, 'M8 2.500v19M16 2.500v19M8 6.500h8M8 11h8M8 15.500h8M8 20h8'], door: ['Doors and walls to open', G.r, 'M6 21V3.500h12V21M3.500 21h17M14.500 12h.01'], note: ['Things to read', G.n, 'M6 2.500h8.500L19 7v14.500H6zM9.500 11h6M9.500 14.500h6M9.500 18h4'], elite: ['Elite enemies', G.b, 'M4 3.500l12.500 12.500M20 3.500L7.500 16M4 16l4 4M20 16l-4 4M6 18l-3 3M18 18l3 3'],
    copper: ['Copper ore', '#ee9a68', 'M3 18.500l3.500-9L13 5l6.500 5L22 18.500zM6.500 9.500l5 4L19.500 10M11.500 13.500l-1 5'], iron: ['Iron ore', '#c3c9cf', 'M3 18.500l3.500-9L13 5l6.500 5L22 18.500zM6.500 9.500l5 4L19.500 10M11.500 13.500l-1 5'], silver: ['Silver ore', '#eef6ff', 'M12 2.500l7 7-7 12-7-12zM5 9.500h14M12 2.500l-2.500 7 2.500 12 2.500-12z'], wood: ['Trees to cut', G.g, 'M12 2.500l5.500 7.500H15l4.500 7h-15L9 10H6.500zM12 17v4.500'],
    bass: ['Bass', G.f, 'M2.500 12c4-6.500 11-6.500 15 0-4 6.500-11 6.500-15 0zM17.500 12l4-4v8zM7 11h.01'], trout: ['Trout', '#8fb8f0', 'M2.500 12c4-6.500 11-6.500 15 0-4 6.500-11 6.500-15 0zM17.500 12l4-4v8zM7 11h.01M11 9.500v5'], carp: ['Carp', '#f0b98a', 'M2.500 12c4-6.500 11-6.500 15 0-4 6.500-11 6.500-15 0zM17.500 12l4-4v8zM7 11h.01M10.500 9v6M13.500 10v4'],
    herb: ['Herbs', G.g, 'M4.500 20.500C4 10 10 4 20.500 3.500 20.500 14 15 20 7 18.500M4.500 20.500c2-6 6-9.500 10.500-11.500'], mush: ['Mushrooms', '#e0a98a', 'M3 12.500a9 8.500 0 0 1 18 0zM9.500 12.500V18a2.500 2.500 0 0 0 5 0v-5.500'], food: ['Food', '#f09a8a', 'M12 8c-4-3-8.500 0-7.500 5.500 1 5 4.500 8 7.500 6 3 2 6.500-1 7.500-6 1-5.500-3.500-8.500-7.500-5.500zM12 8c0-3 1-4.500 3.500-5']
  };
  var GROUPS = [['Treasure', ['big', 'chest', 'shiny', 'key', 'dig']], ['Getting around', ['w', 'fire', 'lift', 'door', 'e', 'l']], ['Gathering', ['copper', 'iron', 'silver', 'wood', 'bass', 'trout', 'carp', 'herb', 'mush', 'food']], ['Other', ['b', 'note', 'elite']]], TREASURE = GROUPS[0][1];
  var PRE = { Essentials: ['w', 'b', 'l', 'e', 'fire', 'big', 'key'], Treasure: ['w', 'b'].concat(TREASURE), Gathering: ['w', 'fire'].concat(GROUPS[2][1]), 'All off': [] };
  var on = {}, st = null, from = '', to = '', pick = '', byHand = false, drawer = false, full = false; PRE.Essentials.forEach(function (k) { on[k] = true; });
  MARKS.forEach(function (m) { (KIND[m.k] = KIND[m.k] || []).push(m); }); A.marks.forEach(function (m) { if (m[2] !== 'w') return; (KIND.w = KIND.w || []).push(BYID[m[0]]); });
  function F() { var s = W.S; if (!s.found || typeof s.found !== 'object' || Array.isArray(s.found)) s.found = {}; return s.found; }
  function calm() { return matchMedia('(prefers-reduced-motion:reduce)').matches; }
  function svg(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (K[k][3] ? ' class="fl"' : '') + ' style="color:' + K[k][1] + '"><path d="' + K[k][2] + '"/></svg>'; }
  function name(id) { return W.by(D.places, id).name; }
  function reached(p) { return D.path.some(function (c) { return R[c.id].legs.some(function (l) { return l.place === p && l.stops.some(function (s) { return W.S.done[s.id]; }); }); }) || p === 'shallows'; }
  function now() { var n = W.nextStep(), s = n && W.stop(n[1][0]); return s ? s.leg.place : 'sacrament'; }
  function way(a, b) { // the shortest list of roads
    var Q = [[a, []]], seen = {}; seen[a] = 1; while (Q.length) { var c = Q.shift(); if (c[0] === b) return c[1]; A.roads.forEach(function (r) { [0, 1].forEach(function (k) { if (r[k] === c[0] && !seen[r[1 - k]]) { seen[r[1 - k]] = 1; Q.push([r[1 - k], c[1].concat([{ to: r[1 - k], say: r[3 + k], pts: k ? r[2].slice().reverse() : r[2], sure: r[5] }])]); } }); }); } return [];
  }
  function bearing(p) { var a = p[0], b = p[p.length - 1], g = (Math.atan2(b[0] - a[0], a[1] - b[1]) * 180 / Math.PI + 360) % 360; return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(g / 45) % 8]; }
  function gap(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function closest(a, list) { var best = null, d = 1e9; list.forEach(function (m) { var g = gap(a, m); if (m !== a && g < d) { d = g; best = m; } }); return best; }
  function rough(d) { d *= .88; return d < 8 ? 'a few steps' : 'about ' + (d < 100 ? Math.round(d / 10) * 10 : Math.round(d / 50) * 50) + ' metres'; }   /* one map unit is about .88 of a metre in the game's files */
  function level(d) { var a = Math.abs(d), s = d > 0 ? ' above' : ' below'; return a < 3 ? 'about level with' : (a < 9 ? 'a little' : a < 25 ? 'well' : 'far') + s; }
  var WHISP = KIND.w.filter(function (w) { return w.name; });
  function whereIs(m) { var w = closest(m, WHISP); return { w: w, say: gap(m, w) < 6 ? 'It is right by the ' + w.name + ' Whisper and ' + level(m.h - w.h) + ' it.' : 'The nearest Whisper is ' + w.name + '. From there it is ' + rough(gap(m, w)) + ' to the ' + FULL[bearing([[w.x, w.y], [m.x, m.y]])].toLowerCase() + ', and ' + level(m.h - w.h) + ' it.' }; }
  function tally(list) { var f = F(); return [list.reduce(function (n, m) { return n + (f[m.id] ? 1 : 0); }, 0), list.length]; }

  W.atlasPage = function () {
    var sub = W.sub(), m = /^to-(.+)/.exec(sub); if (m && W.by(D.places, m[1])) { to = m[1]; from = now() === to ? 'sacrament' : now(); if (from === to) from = 'glades'; } else if (!byHand || !from) from = now(); if (from === to) to = '';
    var opt = function (v, none) { return (none ? '<option value="">Pick a place</option>' : '') + D.places.map(function (p) { return '<option value="' + p.id + '"' + (p.id === v ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join(''); };
    return '<div class="page wide"><h1>Isola Sacra</h1><p class="lead">Drag to move, pinch or use the buttons to zoom. Tap anything to see what it is, then mark it as found.</p>' +
      '<div class="deck"><div class="stage" id="stage"><div class="atlas" id="atlas" tabindex="0" role="group" aria-label="Map of the island. Arrow keys move it, plus and minus zoom. Every mark is also in the lists under the map."><div class="land" id="land"><img src="art/atlas.jpg" alt="Map of the island: beach and keep in the south-west, woods in the middle west, the walled city in the centre, autumn forest to the north, snowy mountains to the north-east and farmland to the south." width="1024" height="1024" draggable="false"><div id="sharp" aria-hidden="true"></div><svg viewBox="0 0 1000 1000" aria-hidden="true" id="over"></svg></div><canvas id="dots" aria-hidden="true"></canvas><div id="pins"></div>' +
      '<div class="zoom"><button type="button" data-z="1.8" aria-label="Zoom in">+</button><button type="button" data-z=".555" aria-label="Zoom out">−</button><button type="button" data-z="0" aria-label="Show the whole island"><svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7M6 9.500V20h12V9.500"/></svg></button></div></div>' +
      '<div class="mtop"><button type="button" class="mbtn" id="filtb" data-map="filter" aria-expanded="' + drawer + '" aria-controls="filt"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>Filter</button><button type="button" class="mbtn sq" data-map="full" id="fullb" aria-label="Full screen" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button></div>' +
      '<div class="filt" id="filt" role="region" aria-label="What to show on the map"' + (drawer ? '' : ' hidden') + '></div><div id="pick"></div></div>' +
      '<div class="side"><section class="ways" id="ways"><h2>How do I get there?</h2><div class="ft"><label>From<select id="wfrom">' + opt(from) + '</select></label><label>To<select id="wto">' + opt(to, 1) + '</select></label></div><div id="wout" role="status"></div></section><section class="prog"><h2>Treasure found</h2><div id="prog"></div></section></div></div>' +
      '<section class="lists"><h2>Everything as a list</h2><p>The same marks in words, area by area. Tick what you have found.</p>' + M.areas.map(function (p) { return '<details data-area="' + p + '" id="l-' + p + '"><summary>' + esc(name(p)) + '<span></span></summary><div></div></details>'; }).join('') + '<details data-area="under" id="l-under"><summary>Under the ground<span></span></summary><div></div></details></section>' +
      '<h2>Every place</h2><div class="tiles">' + D.places.map(function (p) { return '<a class="tile" href="#places/' + p.id + '"><img src="art/place-' + p.id + '.jpg" alt="" loading="lazy" width="1280" height="640"><b>' + esc(p.name) + '</b><span>' + esc(p.under) + '</span></a>'; }).join('') + '</div>' +
      '<p class="covers">The painting is ours. The hills and the marks follow positions read from the game’s files in early 2026, collected by the open map <a href="https://github.com/seroperson/nrftw-interactive-map" rel="noopener">seroperson/nrftw-interactive-map</a> under the GPL-2.0 licence. A few marks may not appear in your game, or may have moved. The Black Trench and the Crucible lie under the island, so their chests are not shown.</p></div>';
  };
  function filters() {
    var h = '<div class="fhead"><b>Show on the map</b><button type="button" class="mbtn sq" data-map="filter" aria-label="Close the filter list"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div><div class="pre">' + Object.keys(PRE).map(function (n) { var a = PRE[n]; return '<button type="button" data-pre="' + n + '" aria-pressed="' + (Object.keys(K).every(function (k) { return !!on[k] === (a.indexOf(k) >= 0); })) + '">' + n + '</button>'; }).join('') + '</div>';
    GROUPS.forEach(function (g) {
      h += '<h3>' + g[0] + '</h3><div class="kinds">' + g[1].map(function (k) {
        var l = KIND[k], n = l ? tally(l) : k === 'b' ? [Object.keys(A.bosses).filter(function (b) { return W.S.done['boss-' + b]; }).length, Object.keys(A.bosses).length] : [0, A.marks.filter(function (m) { return m[2] === k; }).length];
        return '<button type="button" data-layer="' + k + '" aria-pressed="' + !!on[k] + '">' + svg(k) + '<span>' + K[k][0] + '</span><em>' + (n[0] ? n[0] + ' of ' : '') + n[1] + '</em></button>'; }).join('') + '</div>';
    });
    h += '<h3>Options</h3><div class="kinds"><button type="button" data-layer="hide" aria-pressed="' + !!on.hide + '"><span>Hide what I found</span></button><button type="button" data-layer="fog" aria-pressed="' + !!on.fog + '"><span>Fog of war. It clears as you tick steps</span></button></div>';
    var f = W.$('filt'); if (f) { var y = f.scrollTop, a = document.activeElement, q = a && f.contains(a) && ['data-layer', 'data-pre'].filter(function (n) { return a.hasAttribute(n); })[0], v = q && a.getAttribute(q); f.innerHTML = h; f.scrollTop = y; if (q) f.querySelector('[' + q + '="' + v + '"]').focus({ preventScroll: true }); }
  }
  function progress() {
    var o = W.$('prog'); if (!o) return;
    o.innerHTML = '<ul class="regs">' + M.areas.map(function (p) { var n = tally(MARKS.filter(function (m) { return m.p === p && TREASURE.indexOf(m.k) >= 0; })); return '<li><button type="button" data-area-go="' + p + '"><b>' + esc(name(p)) + '</b><span>' + n[0] + ' of ' + n[1] + ' treasures</span><i><i style="width:' + (100 * n[0] / n[1]).toFixed(1) + '%"></i></i></button></li>'; }).join('') + '</ul><p class="small">Chests, shinies, keys and digging spots count as treasures.</p>';
    [].forEach.call(document.querySelectorAll('.lists>details'), function (d) { if (d.dataset.area === 'under') return; var n = tally(area(d.dataset.area)); d.querySelector('summary span').textContent = n[0] + ' of ' + n[1] + ' found'; });
  }
  function area(p) { return MARKS.concat(KIND.w.filter(function (w) { return w.own; })).filter(function (m) { return m.p === p; }); }
  function listOf(box, items, p) { // one kind in one area, 40 at a time
    var k = +box.dataset.n || 40, f = F(); items.sort(function (a, b) { return a.y - b.y; });
    box.innerHTML = '<ul>' + items.slice(0, k).map(function (m) { return '<li><label><input type="checkbox" data-found="' + m.id + '"' + (f[m.id] ? ' checked' : '') + '><span><b>' + esc(m.t) + '</b> ' + esc(m.own ? '' : whereIs(m).say) + '</span></label><button type="button" class="btn" data-show="' + m.id + '" aria-label="Show on the map: ' + esc(m.t) + '. ' + esc(m.own ? name(m.p) : whereIs(m).say) + '">Show</button></li>'; }).join('') + '</ul>' + (items.length > k ? '<button type="button" class="btn" data-more="' + p + '">Show ' + Math.min(40, items.length - k) + ' more</button>' : '');
  }
  var BOSSAT = { warrick: 'glades', twins: 'pass', brood: 'pass', huntress: 'meadows', caretaker: 'marin', egg: 'marin', echo: 'crucible' };
  function sights(p) { // landmarks, ways in and bosses of one area, as buttons
    var here = function (x) { return p === 'under' ? M.areas.indexOf(x) < 0 : x === p; }, l = A.marks.filter(function (m) { return here(m[3]) && !BYID[m[0]]; }).map(function (m) { return [m[0], m[1], K[m[2]][0]]; }).concat(Object.keys(A.bosses).filter(function (b) { return here(BOSSAT[b]); }).map(function (b) { return ['boss-' + b, W.by(D.bosses, b).name, 'Boss']; }));
    return '<ul>' + l.map(function (x) { return '<li><span><b>' + esc(x[1]) + '</b> ' + esc(x[2]) + '</span><button type="button" class="btn" data-spot="' + x[0] + '" aria-label="Show on the map: ' + esc(x[1]) + '">Show</button></li>'; }).join('') + '</ul>';
  }
  W.fill = function (d) { // lists are only built when they are opened
    var b = d.lastElementChild; if (!d.open || !d.dataset) return;
    if (d.dataset.area === 'under') { if (!b.innerHTML) b.innerHTML = sights('under'); return; }
    if (d.dataset.area && !b.innerHTML) { var all = area(d.dataset.area); b.innerHTML = '<details id="l-' + d.dataset.area + '-see"><summary>Landmarks, ways in and bosses<span></span></summary><div>' + sights(d.dataset.area) + '</div></details>' + Object.keys(K).filter(function (k) { return all.some(function (m) { return m.k === k; }); }).map(function (k) { return '<details data-kind="' + k + '" id="l-' + d.dataset.area + '-' + k + '"><summary>' + svg(k) + K[k][0] + '<span>' + all.filter(function (m) { return m.k === k; }).length + '</span></summary><div></div></details>'; }).join(''); }
    if (d.dataset.kind && !b.innerHTML) { var p = d.parentNode.closest('[data-area]').dataset.area; listOf(b, area(p).filter(function (m) { return m.k === d.dataset.kind; }), p); }
  };
  document.addEventListener('toggle', function (e) { if (e.target.dataset) W.fill(e.target); }, true);

  function ways(fit) {
    var o = W.$('wout'), v = W.$('over'); if (!o) return; var w = to && from !== to ? way(from, to) : []; st.way = w;
    o.innerHTML = !to ? '' : from === to ? '<p>You are already there.</p>' : '<ol class="hops">' + w.map(function (h) { return '<li>' + W.arrow({ d: bearing(h.pts) }) + '<p><b>' + esc(name(h.to)) + '</b>' + esc(h.say) + '</p></li>'; }).join('') + '</ol><p class="small">Quicker: from any Whisper you can travel to Sacrament once its Marketplace Whisper is awake.</p>' + W.sure(Math.min.apply(0, w.map(function (h) { return h.sure; })));
    over(); if (fit && w.length) { var spot = function (i) { return LAB[i] || A.places[i]; }, p = [].concat.apply([spot(from), spot(to)], w.map(function (h) { return h.pts; })), x = p.map(function (q) { return q[0]; }), y = p.map(function (q) { return q[1]; }); frame(Math.min.apply(0, x), Math.min.apply(0, y), Math.max.apply(0, x), Math.max.apply(0, y)); }
  }
  /* the edge of an area: a soft line round everything in it */
  var HULL = {};
  function hull(p) {
    if (HULL[p]) return HULL[p]; var q = MARKS.filter(function (m) { return m.p === p && !(p === 'pass' && m.y < 60); }).map(function (m) { return [m.x, m.y]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }), half = function (l) { var o = []; l.forEach(function (c) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (c[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (c[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(c); }); o.pop(); return o; };
    if (q.length < 3) return ''; var h = half(q).concat(half(q.reverse())), cx = h.reduce(function (s, c) { return s + c[0]; }, 0) / h.length, cy = h.reduce(function (s, c) { return s + c[1]; }, 0) / h.length;
    h = h.map(function (c) { var d = Math.hypot(c[0] - cx, c[1] - cy) || 1; return [c[0] + (c[0] - cx) / d * 13, c[1] + (c[1] - cy) / d * 13]; }); var mid = h.map(function (c, i) { var n = h[(i + 1) % h.length]; return [(c[0] + n[0]) / 2, (c[1] + n[1]) / 2]; });
    return HULL[p] = 'M' + mid[mid.length - 1].map(Math.round).join(' ') + h.map(function (c, i) { return 'Q' + c.map(Math.round).join(' ') + ' ' + mid[i].map(Math.round).join(' '); }).join('') + 'Z';
  }
  function over() {
    var v = W.$('over'); if (!v) return; var h = '';
    if (on.fog) { h += '<defs><radialGradient id="fg"><stop offset="0" stop-color="#112f4d" stop-opacity=".93"/><stop offset=".62" stop-color="#112f4d" stop-opacity=".84"/><stop offset="1" stop-color="#112f4d" stop-opacity="0"/></radialGradient></defs>'; var F2 = { keep: [205, 605, 175, 90], glades: [350, 560, 145, 115], sacrament: [548, 488, 200, 160], pass: [820, 285, 215, 330], meadows: [470, 800, 225, 220], marin: [510, 205, 195, 220] }; for (var k in F2) if (!reached(k)) h += '<ellipse cx="' + F2[k][0] + '" cy="' + F2[k][1] + '" rx="' + F2[k][2] + '" ry="' + F2[k][3] + '" fill="url(#fg)"/>'; }
    var p = pick.indexOf('p-') === 0 && M.areas.indexOf(pick.slice(2)) >= 0 && hull(pick.slice(2)); if (p) h += '<path class="rg" d="' + p + '"/>';
    if (st.way && st.way.length) { var d = 'M' + st.way.map(function (w) { return w.pts.map(function (p) { return p.join(' '); }).join('L'); }).join('L'); h += '<path class="wy b" d="' + d + '"/><path class="wy" d="' + d + '"/>'; }
    v.innerHTML = h;
  }
  var LAB = { keep: [195, 612], shallows: [215, 712], glades: [350, 540], pass: [812, 408], marin: [512, 300], meadows: [450, 810], trench: [330, 640], iona: [372, 618], crucible: [470, 400], sacrament: [530, 500] };   /* where a name sits without covering its neighbour */
  function pins() {
    var P = W.$('pins'), h = '', here = now(), f = F(); if (!P) return;
    A.marks.forEach(function (m) { var got = m[2] === 'w' && f[m[0]]; if (m[0] === pick || on[m[2]] && !(on.hide && got) && !(on.fog && !reached(m[3]))) h += '<button type="button" class="pin k' + m[2] + (got ? ' got' : '') + '" data-pin="' + m[0] + '" data-x="' + m[4] + '" data-y="' + m[5] + '" aria-label="' + esc(m[1]) + '" tabindex="-1"><i>' + svg(m[2]) + '</i><span>' + esc(m[1]) + '</span></button>'; });
    if (on.b || pick.indexOf('boss-') === 0) Object.keys(A.bosses).forEach(function (b) { var m = A.bosses[b], pl = BOSSAT[b]; if (pick === 'boss-' + b || on.b && !(on.fog && !reached(pl))) h += '<button type="button" class="pin kb' + (W.S.done['boss-' + b] ? ' ok' : '') + '" data-pin="boss-' + b + '" data-x="' + m[0] + '" data-y="' + m[1] + '" aria-label="Boss: ' + esc(W.by(D.bosses, b).name) + '" tabindex="-1"><i>' + svg('b') + '</i><span>' + esc(W.by(D.bosses, b).name) + '</span></button>'; });
    D.places.forEach(function (p) { var a = A.places[p.id]; if (LAB[p.id]) a = LAB[p.id]; h += '<button type="button" class="plc' + (p.id === here ? ' here' : '') + (p.id === 'trench' || p.id === 'crucible' || p.id === 'iona' ? ' und' : '') + '" data-pin="p-' + p.id + '" data-x="' + a[0] + '" data-y="' + a[1] + '">' + esc({ marin: 'Marin Woods', crucible: 'The Crucible' }[p.id] || p.name) + (p.id === here ? '<em>You are here</em>' : '') + '</button>'; });
    var fo = P.contains(document.activeElement) && document.activeElement.dataset.pin; P.innerHTML = h; if (fo && (fo = P.querySelector('[data-pin="' + fo + '"]'))) fo.focus({ preventScroll: true }); st.pins = [].slice.call(P.children).map(function (e) { return { e: e, x: +e.dataset.x, y: +e.dataset.y }; }); var c = pick && P.querySelector('[data-pin="' + pick + '"]'); if (c) c.classList.add('sel'); st.bucket = null; put();
  }

  /* ---- the canvas of small marks ---- */
  var SPR = {};
  function sprite(k, got) { // each icon is drawn once, then copied
    var r = st.dpr, id = k + (got ? '-' : '+') + r; if (SPR[id]) return SPR[id]; var c = document.createElement('canvas'), g = c.getContext('2d'), s = 34; c.width = c.height = s * r; g.scale(r, r);
    g.save(); g.shadowColor = '#000b'; g.shadowBlur = 4 * r; g.shadowOffsetY = 1.5 * r; g.beginPath(); g.arc(17, 17, 12.5, 0, 7); g.fillStyle = '#0e263e'; g.fill(); g.restore();
    g.beginPath(); g.arc(17, 17, 12.5, 0, 7); g.lineWidth = 1.6; g.strokeStyle = K[k][1]; g.stroke(); g.save(); g.translate(8.600, 8.600); g.scale(.7, .7); var p = new Path2D(K[k][2]); g.lineWidth = 2; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = K[k][1]; if (K[k][3]) g.fill(p); g.stroke(p); g.restore();
    if (got) { g.beginPath(); g.arc(26, 9, 6, 0, 7); g.fillStyle = '#a9dcff'; g.fill(); g.beginPath(); g.moveTo(23, 9); g.lineTo(25.3, 11.300); g.lineTo(29, 6.800); g.lineWidth = 2; g.strokeStyle = '#0c2239'; g.stroke(); } return SPR[id] = c;
  }
  function gather() { // marks closer than a fingertip join into one seal with a count
    var z = st.z, b = Math.round(Math.log(z / st.min) / Math.LN2 * 3) / 3; if (st.bucket === b) return; st.bucket = b; var zz = st.min * Math.pow(2, b), rad = (b < .8 ? 62 : 46) / zz, last = zz >= st.max * .82, f = F(), grid = {}, out = [];
    if (last) rad = 7 / zz;
    MARKS.forEach(function (m) {
      if (!on[m.k] || m.id === pick || on.hide && f[m.id] || on.fog && !reached(m.p)) return; var i = Math.floor(m.x / rad), j = Math.floor(m.y / rad), best = null, bd = rad;
      for (var a = i - 1; a <= i + 1; a++) for (var c = j - 1; c <= j + 1; c++) (grid[a + ',' + c] || []).forEach(function (q) { var d = Math.hypot(q.sx - m.x, q.sy - m.y); if (d < bd) { bd = d; best = q; } });
      if (best) { best.all.push(m); best.x += (m.x - best.x) / best.all.length; best.y += (m.y - best.y) / best.all.length; } else { best = { sx: m.x, sy: m.y, x: m.x, y: m.y, all: [m] }; out.push(best); (grid[i + ',' + j] = grid[i + ',' + j] || []).push(best); }
    });
    out.forEach(function (q) { if (q.all.length > 1) { var n = {}; q.all.forEach(function (m) { n[K[m.k][1]] = (n[K[m.k][1]] || 0) + 1; }); q.ring = Object.keys(n).map(function (c) { return [c, n[c] / q.all.length]; }); q.got = q.all.filter(function (m) { return f[m.id]; }).length; } }); st.dots = out;
  }
  function paint() {
    var c = W.$('dots'); if (!c) return; if (st.canv !== c || c.width !== Math.round(st.w * st.dpr) || c.height !== Math.round(st.h * st.dpr)) { st.canv = c; c.width = Math.round(st.w * st.dpr); c.height = Math.round(st.h * st.dpr); }
    gather(); var g = c.getContext('2d'), f = F(), r = st.dpr; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(r, 0, 0, r, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle';
    function one(m, x, y) { var got = f[m.id]; g.globalAlpha = got && m.id !== pick ? .5 : 1; g.drawImage(sprite(m.k, got), x - 17, y - 17, 34, 34); g.globalAlpha = 1; }
    var names = labels(), near = /z2/.test(W.$('atlas').className);
    st.dots.forEach(function (q) {
      var x = st.x + q.x * st.z, y = st.y + q.y * st.z, n = q.all.length; if (n > 1 || !near) names.forEach(function (b) { if (Math.abs(x - b[0]) < b[2] && Math.abs(y - b[1]) < 25) y = b[1] + (y < b[1] ? -25 : 25); }); /* a count steps aside for a name */ q.px = x; q.py = y; if (x < -24 || y < -24 || x > st.w + 24 || y > st.h + 24) return; if (n === 1) { one(q.all[0], x, y); return; }
      var s = n < 10 ? 13 : n < 100 ? 16 : 19, a = -Math.PI / 2; g.globalAlpha = q.got === n ? .55 : 1; g.beginPath(); g.arc(x, y, s + 2.500, 0, 7); g.fillStyle = '#091929d9'; g.fill(); g.lineWidth = 3; q.ring.forEach(function (o) { var e = a + o[1] * Math.PI * 2; g.beginPath(); g.arc(x, y, s, a, e); g.strokeStyle = o[0]; g.stroke(); a = e; }); g.fillStyle = '#fff6e2'; g.font = '700 ' + (n < 100 ? 14 : 15) + 'px AlegS,sans-serif'; g.fillText(n, x, y + .5); g.globalAlpha = 1;
    });
    var m = BYID[pick]; if (m && !m.own) { var x = st.x + m.x * st.z, y = st.y + m.y * st.z; g.beginPath(); g.arc(x, y, 20, 0, 7); g.lineWidth = 3; g.strokeStyle = '#ffe08a'; g.stroke(); g.beginPath(); g.arc(x, y, 22.500, 0, 7); g.lineWidth = 1.500; g.strokeStyle = '#091929'; g.stroke(); one(m, x, y); }
  }
  function labels() { return st.pins.filter(function (p) { return /plc/.test(p.e.className) && !/und/.test(p.e.className); }).map(function (p) { p.w = p.w || p.e.offsetWidth; return [st.x + p.x * st.z, st.y + p.y * st.z, p.w / 2 + 14, p.e]; }); }
  function touch(x, y) { var best = null, d = 26; (st.dots || []).forEach(function (q) { var g = Math.hypot(q.px - x, q.py - y); if (g < d) { d = g; best = q; } }); return best; }
  function tiles() { // sharper squares, only the ones in view and only when they help
    if (st.z * st.dpr < 1.15) return; var o = W.$('sharp'), a = 125 * st.z, x0 = Math.max(0, Math.floor(-st.x / a)), x1 = Math.min(7, Math.floor((st.w - st.x) / a)), y0 = Math.max(0, Math.floor(-st.y / a)), y1 = Math.min(7, Math.floor((st.h - st.y) / a));
    for (var j = y0; j <= y1; j++) for (var i = x0; i <= x1; i++) { var k = i + '-' + j; if (st.tiles[k]) continue; st.tiles[k] = 1; var e = new Image(); e.alt = ''; e.draggable = false; e.decoding = 'async'; e.style.left = i * 125 + 'px'; e.style.top = j * 125 + 'px'; e.onload = function () { this.className = 'in'; }; e.src = 'art/map/' + k + '.webp'; o.appendChild(e); }
  }
  function put() { // pins keep their size, only their spot moves
    if (!st) return; var L = W.$('land'), z = st.z * 1000 / Math.min(560, st.min * 1000), a = W.$('atlas'); z = Math.max(st.z / st.min, z / 1.6); L.style.transform = 'translate(' + st.x + 'px,' + st.y + 'px) scale(' + st.z + ')'; var c = 'atlas' + (z > 1.35 ? ' z2' : '') + (z > 2.6 ? ' z3' : '') + (st.drag ? ' drag' : ''); if (a.className !== c) a.className = c;
    var nm = z > 2.6 ? [] : labels();   /* a mark steps aside for a name, to the nearest free spot */
    st.pins.forEach(function (p) { var x = st.x + p.x * st.z, y = st.y + p.y * st.z; if (nm.length && !/plc/.test(p.e.className)) { var hit = nm.filter(function (b) { return Math.abs(x - b[0]) < b[2] && Math.abs(y - b[1]) < 90; }); if (hit.length) for (var c0 = 0, best = null; c0 < hit.length * 2 + 1; c0++) { var ty = c0 ? hit[(c0 - 1) >> 1][1] + (c0 % 2 ? -26 : 26) : y; if ((best === null || Math.abs(ty - y) < Math.abs(best - y)) && hit.every(function (b) { return Math.abs(ty - b[1]) > 25; })) best = ty; } if (best != null) y = best; best = null; } p.py = y; var off = x < 0 || y < 0 || x > st.w || y > st.h; p.e.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; if (p.off !== off) { p.off = off; p.e.style.visibility = off ? 'hidden' : ''; } });
    paint(); tiles(); if (z > 1.35) { if (st.moving) { clearTimeout(st.tt); st.tt = setTimeout(function () { if (st) tidy(z > 2.6); }, 60); } else tidy(z > 2.6); }
  }
  function clamp(t) { t = t || st; t.z = Math.max(st.min, Math.min(st.max, t.z)); var s = 1000 * t.z; t.x = s < st.w ? (st.w - s) / 2 : Math.min(0, Math.max(st.w - s, t.x)); t.y = s < st.h ? (st.h - s) / 2 : Math.min(0, Math.max(st.h - s, t.y)); return t; }
  function halt() { cancelAnimationFrame(halt.f); if (st) st.moving = false; }
  function fly(t, now_) { // move the camera there, or jump when motion is off
    halt(); clamp(t); if (now_ || calm()) { st.x = t.x; st.y = t.y; st.z = t.z; put(); return; } var a = { x: st.x, y: st.y, z: st.z }, t0 = performance.now(), T = Math.abs(Math.log(t.z / a.z)) > 1 || Math.hypot(t.x - a.x, t.y - a.y) > st.w ? 520 : 300, me = st; st.moving = true;
    function step(n) { if (st !== me) return; var p = Math.min(1, Math.max(.05, (n - t0) / T)), e = 1 - Math.pow(1 - p, 3), z = a.z * Math.pow(t.z / a.z, e), q = t.z === a.z ? e : (z - a.z) / (t.z - a.z), k0 = [(st.w / 2 - a.x) / a.z, (st.h / 2 - a.y) / a.z], k1 = [(st.w / 2 - t.x) / t.z, (st.h / 2 - t.y) / t.z], f = t.z === a.z ? e : q * t.z / z; st.z = z; st.x = st.w / 2 - (k0[0] + (k1[0] - k0[0]) * f) * z; st.y = st.h / 2 - (k0[1] + (k1[1] - k0[1]) * f) * z; if (p >= 1) { st.x = t.x; st.y = t.y; st.z = t.z; st.moving = false; put(); return; } put(); halt.f = requestAnimationFrame(step); }
    step(t0);
  }
  function aim(k, cx, cy) { var z = Math.max(st.min, Math.min(st.max, st.z * k)); k = z / st.z; return { z: z, x: cx - (cx - st.x) * k, y: cy - (cy - st.y) * k }; }
  function zoom(k, cx, cy) { var t = clamp(aim(k, cx, cy)); st.x = t.x; st.y = t.y; st.z = t.z; put(); }
  /* close together, names cover each other: places and bosses keep theirs first */
  function tidy(all3) {
    var all = st.pins.slice(), rank = function (e) { var c = e.className; return /sel/.test(c) ? 1 : /und/.test(c) ? 2 : /plc/.test(c) ? 0 : /kb/.test(c) ? 3 : /kw/.test(c) ? 4 : /ke/.test(c) ? 5 : 6; }, at = function (p) { return [st.x + p.x * st.z, p.py == null ? st.y + p.y * st.z : p.py]; };
    var box = [[st.w - 64, st.h - 178, st.w, st.h], [0, 0, 120, 60], [st.w - 64, 0, st.w, 60]]; all.forEach(function (p) { if (/kb|sel/.test(p.e.className) && !/plc/.test(p.e.className)) { var q = at(p); box.push([q[0] - 14, q[1] - 14, q[0] + 14, q[1] + 14]); } });
    var icons = st.dots.filter(function (q) { return q.all.length > 1 && q.px != null; }).map(function (q) { return [q.px - 17, q.py - 17, q.px + 17, q.py + 17]; }).concat(all.filter(function (p) { return !/plc/.test(p.e.className); }).map(function (p) { var q = at(p); return [q[0] - 14, q[1] - 14, q[0] + 14, q[1] + 14]; }));
    all.sort(function (a, b) { return rank(a.e) - rank(b.e); }).forEach(function (o) {
      if (o.off) return; var e = o.e, k = rank(e), p = at(o), plc = /plc/.test(e.className); if (!o.w) o.w = (plc ? e : e.lastChild).offsetWidth; var w = o.w || e.textContent.length * 8.2, r = plc ? [p[0] - w / 2, p[1] - 12, p[0] + w / 2, p[1] + 12] : [p[0] + 14, p[1] - 10, p[0] + 20 + w, p[1] + 10]; if (k > 3 && !all3) return;
      var hit = r[2] > st.w - 2 || r[0] < 2 || (k > 1 ? box.concat(icons) : box).some(function (q) { return r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]; }); e.classList.toggle('nl', hit && k > 1); if (!hit || k < 2) box.push(r);
    });
  }
  function fit(x0, y0, x1, y1, low) { var H = st.h - (low || 0), p = Math.min(80, st.w * .17), v = Math.min(80, H * .17), z = Math.min((st.w - p * 2) / Math.max(120, x1 - x0), (H - v * 2) / Math.max(120, y1 - y0)); z = Math.max(st.min, Math.min(st.max, z)); return { z: z, x: st.w / 2 - (x0 + x1) / 2 * z, y: H / 2 - (y0 + y1) / 2 * z }; }
  function frame(x0, y0, x1, y1, jump) { fly(fit(x0, y0, x1, y1), jump); }
  function side(m, id) { var a = A.places[id], b = [m.x, m.y]; return Math.hypot(a[0] - b[0], a[1] - b[1]) < 18 ? ', near the middle' : ', on its ' + FULL[bearing([a, b])].toLowerCase() + ' side'; }
  var NEAR = [['big', 'large chest', ['big']], ['chest', 'small chest', ['chest']], ['shiny', 'shiny', ['shiny']], ['w', 'Whisper', ['w']], ['fire', 'campfire', ['fire']], ['iron', 'ore', ['copper', 'iron', 'silver']]];
  var opener = null;
  function toCard() { var a = document.activeElement, b = W.$('pick').querySelector('b'); if (!b) return; if (a && a !== document.body && !W.$('pick').contains(a)) opener = a.dataset.pin ? '[data-pin="' + a.dataset.pin + '"]' : a.dataset.show ? '[data-show="' + a.dataset.show + '"]' : a.dataset.spot ? '[data-spot="' + a.dataset.spot + '"]' : a.dataset.areaGo ? '[data-area-go="' + a.dataset.areaGo + '"]' : '#atlas'; b.focus({ preventScroll: true }); }
  function backTo() { var e = opener && document.querySelector(opener); if (e && e.dataset.pin && e.style.visibility === 'hidden') e = null; opener = null; (e || W.$('atlas')).focus({ preventScroll: !e || !!e.dataset.pin }); }
  function shut() { var o = W.$('pick'); pick = ''; if (o) o.innerHTML = ''; [].forEach.call(document.querySelectorAll('.pin.sel,.plc.sel'), function (e) { e.classList.remove('sel'); }); if (st) { st.bucket = null; over(); pins(); } }
  function zone(v) { var m = MARKS.filter(function (z) { return z.p === v; }), xs = m.map(function (z) { return z.x; }), ys = m.map(function (z) { return z.y; }); choose('p-' + v, 1); fly(fit(Math.min.apply(0, xs), Math.min.apply(0, ys), Math.max.apply(0, xs), Math.max.apply(0, ys), st.w > 700 ? 0 : W.$('pick').offsetHeight)); }
  function choose(id, quiet) {
    var o = W.$('pick'), m, pl, t, u, k, near, ico = ''; pick = id; st.bucket = null; if (!BYID[id] || BYID[id].own) { if (!document.querySelector('[data-pin="' + id + '"]')) pins(); } [].forEach.call(document.querySelectorAll('.pin.sel,.plc.sel'), function (e) { e.classList.remove('sel'); }); var e = document.querySelector('[data-pin="' + id + '"]'); if (e) e.classList.add('sel'); over();
    if (id.indexOf('p-') === 0) { pl = W.by(D.places, id.slice(2)); t = pl.name; u = pl.what; k = 'places/' + pl.id; m = { x: A.places[pl.id][0], y: A.places[pl.id][1] }; var n = tally(MARKS.filter(function (q) { return q.p === pl.id && TREASURE.indexOf(q.k) >= 0; })); if (n[1]) u += ' You have found ' + n[0] + ' of ' + n[1] + ' treasures here.'; }
    else if (id.indexOf('boss-') === 0) { var b = W.by(D.bosses, id.slice(5)); t = b.name; u = 'Boss. ' + b.where + '.'; k = 'bosses/' + b.id; m = { x: A.bosses[b.id][0], y: A.bosses[b.id][1] }; ico = svg('b'); }
    else if (BYID[id] && !BYID[id].own) { m = BYID[id]; pl = W.by(D.places, m.p); t = m.t; u = pl.name + side(m, pl.id) + '. ' + whereIs(m).say; near = 1; ico = svg(m.k); }
    else { var a = A.marks.filter(function (x) { return x[0] === id; })[0]; if (!a) return; pl = W.by(D.places, a[3]); m = { x: a[4], y: a[5] }; t = a[1]; ico = svg(a[2]); near = a[2] === 'w'; u = (a[2] === 'w' ? 'Whisper (checkpoint) in ' : a[2] === 'e' ? 'Way in, ' : 'Landmark in ') + pl.name + side(m, pl.id) + '.' + (a[6] < 2 ? ' The spot is right, but the name is a best guess.' : ''); k = 'places/' + pl.id; }
    var got = F()[id]; o.innerHTML = '<div class="picked"><div class="ph">' + ico + '<b tabindex="-1">' + esc(t) + '</b><button type="button" class="mbtn sq" data-map="shut" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div><p>' + esc(u) + '</p><div class="row">' + (near ? '<button type="button" class="btn got" data-got="' + id + '" aria-pressed="' + !!got + '">' + (got ? 'Found' : 'Mark as found') + '</button>' : '') + (k ? '<a class="btn" href="#' + k + '">Open the page</a>' : '') + (pl ? '<button type="button" class="btn" data-to="' + pl.id + '">Directions</button>' : '') + '</div>' + (id.indexOf('p-') === 0 ? '' :
      '<div class="near"><span>Nearest to here</span>' + NEAR.map(function (n) { return '<button type="button" data-near="' + n[0] + '" aria-label="Nearest ' + n[1] + '" title="Nearest ' + n[1] + '">' + svg(n[0]) + '</button>'; }).join('') + '</div>') + '</div>'; st.at = m;
    if (quiet) { put(); return; } var h = o.offsetHeight + 12, x = st.x + m.x * st.z, y = st.y + m.y * st.z, wide = st.w > 700, low = wide ? st.h - 40 : Math.max(90, st.h - h - 34), r = { z: st.z, x: st.x, y: st.y }; if (y > low && (!wide || x < 420)) r.y -= y - Math.min(low, st.h * .4); if (y < 60) r.y += 90 - y; if (x < 40) r.x += 70 - x; if (x > st.w - 70) r.x -= x - st.w + 110; clamp(r); if (Math.abs(r.x - st.x) + Math.abs(r.y - st.y) > 2) fly(r); else put();
  }
  function spot(id) { var a = id.indexOf('boss-') === 0 ? A.bosses[id.slice(5)] : A.marks.filter(function (m) { return m[0] === id; })[0].slice(4), z = Math.max(st.z, Math.min(st.max, 2.200)); choose(id, 1); var h = W.$('pick').offsetHeight, cy = st.w > 700 ? st.h / 2 : Math.max(80, (st.h - h) / 2); fly({ z: z, x: st.w / 2 - a[0] * z, y: cy - a[1] * z }); }
  function goTo(id) { var m = BYID[id]; if (!on[m.k]) { on[m.k] = true; filters(); if (m.own) pins(); } var z = Math.max(st.z, Math.min(st.max, 2.600)); st.bucket = null; choose(id, 1); var h = W.$('pick').offsetHeight, cy = st.w > 700 ? st.h / 2 : Math.max(80, (st.h - h) / 2); fly({ z: z, x: st.w / 2 - m.x * z, y: cy - m.y * z }); }
  function nearest(k) { var n = NEAR.filter(function (q) { return q[0] === k; })[0], f = F(), a = st.at || { x: (st.w / 2 - st.x) / st.z, y: (st.h / 2 - st.y) / st.z }, list = [].concat.apply([], n[2].map(function (q) { return KIND[q]; })).filter(function (m) { return !f[m.id] && m.id !== pick; }), m = closest(a, list); if (m) goTo(m.id); else W.toast('You have found every one of those.'); }
  function found(id, yes) { var f = F(), m = BYID[id]; if (yes) f[id] = 1; else delete f[id]; W.save(); st.bucket = null; if (m.own) pins(); else put(); progress(); if (drawer) filters(); [].forEach.call(document.querySelectorAll('[data-found="' + id + '"]'), function (c) { c.checked = !!yes; }); var b = document.querySelector('[data-got="' + id + '"]'); if (b) { b.setAttribute('aria-pressed', !!yes); b.textContent = yes ? 'Found' : 'Mark as found'; } }
  function size(a) { st.w = a.clientWidth; st.h = a.clientHeight; st.min = Math.min(st.w, st.h) / 1000; st.max = Math.max(st.min * 7, 5.500); st.dpr = Math.min(3, window.devicePixelRatio || 1); }
  function refit() { var a = W.$('atlas'); if (!a || !st || a.clientWidth === st.w && a.clientHeight === st.h) return; halt(); var r = st.z / st.min, cx = (st.w / 2 - st.x) / st.z, cy = (st.h / 2 - st.y) / st.z; size(a); st.z = st.min * r; st.x = st.w / 2 - cx * st.z; st.y = st.h / 2 - cy * st.z; st.bucket = null; clamp(); put(); }
  function screen(yes) { full = yes; var s = W.$('stage'), b = W.$('fullb'); document.documentElement.classList.toggle('mapfull', yes); if (s) { s.classList.toggle('full', yes); [].concat.call([], W.$('top'), W.$('tabs'), [].slice.call(document.querySelectorAll('.v-places .page>:not(.deck),.v-places .side'))).forEach(function (e) { e.inert = yes; }); } if (b) { b.setAttribute('aria-pressed', yes); b.setAttribute('aria-label', yes ? 'Leave full screen' : 'Full screen'); } refit(); }
  function setup() {
    halt(); var a = W.$('atlas'); pick = ''; if (full) screen(false); if (!a) { st = null; return; } st = { x: 0, y: 0, way: [], tiles: {}, pins: [], dots: [] }; size(a); st.z = st.min; clamp(); pins(); ways(false); progress(); if (drawer) filters();
    var sub = W.sub(), m = /^at-(.+)/.exec(sub), pt = {}, d0 = 0, moved = 0, trail = [], tap = null;
    if (m && m[1].indexOf('p-') === 0 && M.areas.indexOf(m[1].slice(2)) >= 0) { zone(m[1].slice(2)); }
    else if (m) { var k = A.marks.filter(function (x) { return x[0] === m[1]; })[0], q = k ? { x: k[4], y: k[5] } : BYID[m[1]]; if (q) { if (!k) on[q.k] = true; frame(q.x - 90, q.y - 90, q.x + 90, q.y + 90, 1); choose(m[1], 1); if (st.w <= 700) { st.y -= Math.min(st.h / 2 - 36, W.$('pick').offsetHeight / 2 + 6); clamp(); put(); } } }
    else if (/^to-/.test(sub)) ways(true);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (st) { st.pins.forEach(function (p) { p.w = 0; }); put(); } });
    a.onpointerdown = function (e) { if (e.target.closest('.zoom')) return; halt(); pt[e.pointerId] = [e.clientX, e.clientY]; if (Object.keys(pt).length === 1) moved = 0; d0 = 0; trail = []; };
    a.onpointermove = function (e) {
      var p = pt[e.pointerId]; if (!p) return; if (e.pointerType === 'mouse' && !e.buttons) { a.onpointerup(e); return; } var ids = Object.keys(pt), dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); if (moved > 6 && !a.hasPointerCapture(e.pointerId)) try { a.setPointerCapture(e.pointerId); } catch (x) {}
      pt[e.pointerId] = [e.clientX, e.clientY]; var r = a.getBoundingClientRect(); st.drag = moved > 6; st.moving = moved > 6;
      if (ids.length === 2) { var q = pt[ids[0]], s = pt[ids[1]], d = Math.hypot(q[0] - s[0], q[1] - s[1]), cx = (q[0] + s[0]) / 2 - r.left, cy = (q[1] + s[1]) / 2 - r.top; if (d0) zoom(d / d0, cx, cy); d0 = d; trail = []; } else if (moved > 6) { st.x += dx; st.y += dy; clamp(); put(); trail.push([e.timeStamp, e.clientX, e.clientY]); if (trail.length > 6) trail.shift(); }
    };
    a.onpointerup = a.onpointercancel = function (e) {
      delete pt[e.pointerId]; d0 = 0; st.drag = false; st.moving = false; a.classList.remove('drag'); setTimeout(function () { moved = 0; }, 0); var u = trail[0], v = trail[trail.length - 1];
      if (e.type === 'pointerup' && u && v[0] > u[0] && e.timeStamp - v[0] < 60 && !calm()) { // let go while moving and the map glides on
        var vx = (v[1] - u[1]) / (v[0] - u[0]), vy = (v[2] - u[2]) / (v[0] - u[0]), t = performance.now(), me = st; if (Math.hypot(vx, vy) > .12) { st.moving = true; halt.f = requestAnimationFrame(function run(n) { if (st !== me) return; var dt = Math.min(40, Math.max(0, n - t)); t = n; st.x += vx * dt; st.y += vy * dt; var f = Math.pow(.995, dt); vx *= f; vy *= f; clamp(); if (Math.hypot(vx, vy) < .02) { st.moving = false; put(); return; } put(); halt.f = requestAnimationFrame(run); }); } }
      trail = [];
    };
    a.addEventListener('click', function (e) {
      if (moved > 6) { e.stopPropagation(); e.preventDefault(); return; } if (e.target.closest('.zoom')) return; var r = a.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, b = e.target.closest('[data-pin]');
      if (!b && tap && e.timeStamp - tap[0] < 320 && Math.hypot(x - tap[1], y - tap[2]) < 30) { tap = null; fly(aim(2.200, x, y)); return; }
      var on1 = (!b || /kb|plc/.test(b.className)) && labels().filter(function (l) { return Math.abs(x - l[0]) < l[2] - 8 && Math.abs(y - l[1]) < 13; })[0], q = touch(x, y); if (on1 && !(b && /kb/.test(b.className) && Math.hypot(x - b.getBoundingClientRect().left + r.left - 22, y - b.getBoundingClientRect().top + r.top - 22) < 15) && !(q && Math.hypot(q.px - x, q.py - y) < 13)) { e.stopPropagation(); tap = null; choose(on1[3].dataset.pin); toCard(); return; }
      if (q && (!b || b.classList.contains('plc'))) { e.stopPropagation(); tap = null; if (q.all.length === 1) { choose(q.all[0].id); toCard(); } else { var xs = q.all.map(function (m) { return m.x; }), ys = q.all.map(function (m) { return m.y; }), t = fit(Math.min.apply(0, xs), Math.min.apply(0, ys), Math.max.apply(0, xs), Math.max.apply(0, ys)), far = st.z >= st.max * .99; if (far) { choose(q.all[0].id); toCard(); } else { t.z = Math.min(st.max, Math.max(st.z * 1.8, Math.min(t.z, st.z * 4))); t.x = st.w / 2 - q.x * t.z; t.y = st.h / 2 - q.y * t.z; fly(t); } } return; }
      if (!b) tap = [e.timeStamp, x, y];
    }, true);
    a.onwheel = function (e) { if (!e.ctrlKey && !e.metaKey && document.activeElement !== a && !full) return; if (!e.ctrlKey && !full && (e.deltaY > 0 ? st.z <= st.min * 1.001 : st.z >= st.max * .999)) return; e.preventDefault(); halt(); var r = a.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0018)), e.clientX - r.left, e.clientY - r.top); };
    a.onkeydown = function (e) { if (e.target !== a) return; var k = { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, 90], ArrowDown: [0, -90] }[e.key]; if (k) { fly({ z: st.z, x: st.x + k[0], y: st.y + k[1] }); e.preventDefault(); } else if (e.key === '+' || e.key === '=') fly(aim(1.6, st.w / 2, st.h / 2)); else if (e.key === '-') fly(aim(1 / 1.6, st.w / 2, st.h / 2)); };
  }
  function open(yes) { drawer = yes; var f = W.$('filt'), b = W.$('filtb'); if (yes) filters(); f.hidden = !yes; b.setAttribute('aria-expanded', yes); if (yes) f.querySelector('button').focus({ preventScroll: true }); else b.focus({ preventScroll: true }); }
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape' || !st) return; if (drawer) open(false); else if (pick) { shut(); backTo(); } else if (full) screen(false); });
  document.addEventListener('click', function (e) {
    if (!st) return; var q = function (n) { var t = e.target.closest('[' + n + ']'); return t && t.getAttribute(n); }, v;
    if (v = q('data-z')) { v = +v; if (v) fly(aim(v, st.w / 2, st.h / 2)); else fly({ z: st.min, x: 0, y: 0 }); return; }
    if (v = q('data-map')) { if (v === 'filter') open(!drawer); else if (v === 'full') screen(!full); else { shut(); backTo(); } return; }
    if (v = q('data-pre')) { Object.keys(K).forEach(function (k) { on[k] = PRE[v].indexOf(k) >= 0; }); filters(); pins(); return; }
    if (v = q('data-layer')) { on[v] = !on[v]; filters(); over(); pins(); return; }
    if (v = q('data-got')) { found(v, !F()[v]); return; }
    if (v = q('data-near')) { nearest(v); toCard(); return; }
    if (v = q('data-show')) { goTo(v); W.$('stage').scrollIntoView({ block: 'center', behavior: 'instant' }); toCard(); return; }
    if (v = q('data-spot')) { spot(v); W.$('stage').scrollIntoView({ block: 'center', behavior: 'instant' }); toCard(); return; }
    if (v = q('data-more')) { var b = e.target.closest('[data-kind]>div'), k = b.parentNode.dataset.kind; b.dataset.n = (+b.dataset.n || 40) + 40; listOf(b, area(v).filter(function (m) { return m.k === k; }), v); return; }
    if (v = q('data-area-go')) { zone(v); W.$('stage').scrollIntoView({ block: 'nearest' }); toCard(); return; }
    if (v = q('data-pin')) { choose(v); toCard(); return; }
    if (v = q('data-to')) { if (full) screen(false); to = v; if (from === to) from = to === 'sacrament' ? 'glades' : 'sacrament'; W.$('wfrom').value = from; W.$('wto').value = to; ways(true); W.$('ways').scrollIntoView({ block: 'nearest' }); }
  });
  document.addEventListener('change', function (e) { var f = e.target.getAttribute && e.target.getAttribute('data-found'); if (f && st) { found(f, e.target.checked); return; } if (e.target.id === 'wfrom') { from = e.target.value; byHand = true; } else if (e.target.id === 'wto') to = e.target.value; else return; ways(true); });
  var rs; window.addEventListener('resize', function () { clearTimeout(rs); rs = setTimeout(function () { W.routes(); refit(); }, 120); });
  W.treasure = function (p) { return tally(MARKS.filter(function (m) { return (!p || m.p === p) && TREASURE.indexOf(m.k) >= 0; })); };
  /* the core asks for these: where the map was, for Back; and a quiet refresh when another tab saves */
  W.mapState = function () { return st && { z: st.z / st.min, x: (st.w / 2 - st.x) / st.z, y: (st.h / 2 - st.y) / st.z, pick: pick, n: [].map.call(document.querySelectorAll('.lists [data-n]'), function (b) { return [b.parentNode.id, b.dataset.n]; }) }; };
  W.mapBack = function (s) { if (!st || !s) return; (s.n || []).forEach(function (x) { var d = W.$(x[0]); if (d && d.dataset.kind) { var b = d.lastElementChild, p = d.parentNode.closest('[data-area]').dataset.area; b.dataset.n = x[1]; listOf(b, area(p).filter(function (m) { return m.k === d.dataset.kind; }), p); } }); if (s.pick) { if (BYID[s.pick]) on[BYID[s.pick].k] = true; choose(s.pick, 1); } halt(); st.z = st.min * s.z; st.x = st.w / 2 - s.x * st.z; st.y = st.h / 2 - s.y * st.z; clamp(); st.bucket = null; put(); };
  W.mapFresh = function () { if (!st) return false; st.bucket = null; pins(); progress(); over(); if (drawer) filters(); var f = F(); [].forEach.call(document.querySelectorAll('[data-found]'), function (c) { c.checked = !!f[c.dataset.found]; }); return true; };
  W.landed = function () { var s = W.$('stage'); if (!st || !/^at-/.test(W.sub())) return; if (s.getBoundingClientRect().bottom > innerHeight - (W.$('tabs').offsetWidth > W.$('tabs').offsetHeight ? 66 : 0)) s.scrollIntoView({ block: 'start', behavior: 'instant' }); };
  W.marks = MARKS;   /* for the search page */
  W.after = function () { W.routes(); setup(); if (W.after2) W.after2(); };
})();
