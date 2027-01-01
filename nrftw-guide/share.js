/* Wicked Guide: one picture of your character to save or send. Drawn on this device from our own art. Nothing is uploaded. */
(function () {
  'use strict';
  var W = window.WG, E = W.ME, B = W.B, esc = W.esc, X = 1080, Y = 1350, made = null, run = 0, KEEP = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linejoin', 'stroke-linecap', 'opacity', 'display'];
  function short(h) { return { n: E.title(h), l: 'Level ' + h.level + (h.cls ? ', ' + (window.NRFTW_CLASSES.list.filter(function (c) { return c.id === h.cls; })[0] || {}).name : ''), arms: h.arms.map(function (a) { return (a.w || E.kindOf(a.k).name) + (a.u ? ' +' + a.u : ''); }) }; }
  W.sharePage = function (h) {
    if (!h) return W.pickPage(h); var s = short(h), me = ++run; made = null; setTimeout(function () { draw(h, me); }, 30);
    return '<div class="page">' + E.nav('share') + '<h1>Share your character</h1><p class="lead">One picture with your gear, your level tree and your points.</p><div id="shot" aria-busy="true"><p>Drawing it now…</p></div><div class="row"><button type="button" class="btn main" data-shot disabled>Share or save</button><a class="btn" href="#me/setup-lv">Update where I am</a></div><p class="small" id="shotway">On an iPhone you can also press and hold the picture, then tap Save to Photos.</p><div class="shotsrc" aria-hidden="true">' + B.figure(h, 'sh') + W.climb.mini(h) + '</div><p class="vh">' + esc(s.n + '. ' + s.l) + '</p></div>';
  };
  /* An SVG picture on its own does not see the page’s styles, so the colours are written into a copy first. */
  function pic(svg, w, h) {
    var c = svg.cloneNode(true), a = [svg].concat([].slice.call(svg.querySelectorAll('*'))), b = [c].concat([].slice.call(c.querySelectorAll('*')));
    a.forEach(function (el, i) { if (/^(defs|linearGradient|radialGradient|stop)$/.test(el.tagName)) return; var g = getComputedStyle(el); b[i].setAttribute('style', KEEP.map(function (k) { var v = g.getPropertyValue(k); return v ? k + ':' + v.replace(/url\("?[^#"]*#([^")]+)"?\)/, 'url(#$1)') : ''; }).filter(Boolean).join(';')); });
    c.querySelectorAll('text').forEach(function (t) { t.remove(); }); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', w); c.setAttribute('height', h);
    return load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c)));
  }
  function load(src) { return new Promise(function (ok) { var i = new Image(), t = setTimeout(function () { ok(null); }, 6000); i.onload = function () { clearTimeout(t); ok(i); }; i.onerror = function () { clearTimeout(t); ok(null); }; i.src = src; }); }
  function fit(g, t, font, size, max) { do { g.font = font.replace('$', size); size -= 2; } while (g.measureText(t).width > max && size > 22); return t; }
  function blob(c) { return new Promise(function (ok, no) { try { c.toBlob(function (b) { b ? ok(b) : no(new Error('empty')); }, 'image/png'); } catch (e) { no(e); } }); }
  function paint(h, bg, fig, tree, crest) {
    var c = document.createElement('canvas'), g, s = short(h), f; c.width = X; c.height = Y; g = c.getContext('2d');
    g.fillStyle = '#0b1f33'; g.fillRect(0, 0, X, Y);
    if (bg) { var k = Math.max(X / bg.width, 860 / bg.height); g.drawImage(bg, (X - bg.width * k) / 2, 0, bg.width * k, bg.height * k); }
    f = g.createLinearGradient(0, 0, 0, 900); f.addColorStop(0, '#0b1f3399'); f.addColorStop(.3, '#0b1f3355'); f.addColorStop(.95, '#0b1f33'); g.fillStyle = f; g.fillRect(0, 0, X, Y);
    g.textAlign = 'center'; g.fillStyle = '#fff'; g.shadowColor = '#071522'; g.shadowBlur = 18; fit(g, s.n, 'italic 600 $px Corm, Georgia, serif', 92, X - 120); g.fillText(s.n, X / 2, 118);
    g.fillStyle = '#d8e6f6'; g.font = '700 38px Karla, system-ui, sans-serif'; g.fillText(s.l, X / 2, 176); g.shadowBlur = 0;
    if (fig) g.drawImage(fig, 112, 210);
    if (tree) { var tw = 500, th = tw * tree.height / tree.width; if (th > 600) { tw = 600 * tw / th; th = 600; } var ty = 520 - th / 2, z = tree.zero; g.drawImage(tree, 790 - tw / 2, ty, tw, th); if (crest) g.drawImage(crest, 790 - 44, ty + th * z - 44, 88, 88); }
    g.fillStyle = '#d8e6f6'; s.arms.slice(0, 3).forEach(function (t, i, a) { fit(g, t, '700 $px Karla, system-ui, sans-serif', 34, 470); g.fillText(t, 790, 905 + (i - a.length + 1) * 46); });
    var o = Object.keys(E.NAME), w = (X - 120 - 3 * 16) / 4;
    o.slice(0, 8).forEach(function (q, i) { var x = 60 + i % 4 * (w + 16), y = 985 + (i / 4 | 0) * 138; g.fillStyle = '#17334f'; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, 122, 22); else g.rect(x, y, w, 122); g.fill(); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '700 54px Corm, Georgia, serif'; g.fillText(h.stats[q], x + w / 2, y + 58); g.fillStyle = '#bcd2e8'; fit(g, E.NAME[q], '400 $px Karla, system-ui, sans-serif', 30, w - 20); g.fillText(E.NAME[q], x + w / 2, y + 100); });
    g.fillStyle = '#9fb9d3'; g.font = '400 26px Karla, system-ui, sans-serif'; g.fillText('Fan guide. Game pictures belong to Moon Studios', X / 2, Y - 34); return c;
  }
  function draw(h, me) {
    var box = W.$('shot'), src = document.querySelector('.shotsrc'); if (!box || !src || me !== run) return;
    var figs = document.createElement('canvas'), sky = src.querySelector('.sky>svg'), cr = src.querySelector('.sky>:not(svg)'), v = sky.viewBox.baseVal, crs = cr && cr.querySelector('svg');
    figs.width = 356; figs.height = 760;
    Promise.all([load('art/view-camp.jpg'), W.doll.paint(figs.getContext('2d'), h, 0, 0, 760, load).then(function () { return figs; }), pic(sky, 720, Math.round(720 * v.height / v.width)), crs ? pic(crs, 176, 176) : null, document.fonts && document.fonts.load ? Promise.all(['italic 600 40px Corm', '700 40px Corm', '700 40px Karla', '400 40px Karla'].map(function (f) { return document.fonts.load(f).catch(function () {}); })) : null]).then(function (a) {
      if (me !== run || !W.$('shot')) return; if (a[2]) a[2].zero = -v.y / v.height;
      return blob(paint(h, a[0], a[1], a[2], a[3])).catch(function () { return blob(paint(h, null, a[1], a[2], a[3])); }).then(function (b) { /* a locked-down page may refuse the painting: then without it */
        if (me !== run || !W.$('shot')) return; var r = new FileReader(); r.onload = function () { if (me !== run || !W.$('shot')) return; var s = short(h), i = new Image(); i.alt = 'Picture of ' + s.n + ', ' + s.l + ', with gear, level tree and points'; i.width = X; i.height = Y; i.src = r.result; box = W.$('shot'); box.textContent = ''; box.appendChild(i); box.removeAttribute('aria-busy'); made = { b: b, u: r.result, n: s.n, v: h.id }; document.querySelector('[data-shot]').disabled = false; }; r.readAsDataURL(b);
      });
    }).catch(function () { var x = W.$('shot'); if (x && me === run) { x.removeAttribute('aria-busy'); x.innerHTML = '<p>This browser could not draw the picture. Take a screenshot of your gear page instead.</p>'; } });
  }
  function save() { var a = document.createElement('a'); a.href = made.u; a.download = 'wicked-' + (made.n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'character') + '.png'; document.body.appendChild(a); a.click(); a.remove(); W.toast('If nothing was saved, press and hold the picture and tap Save to Photos'); }
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-shot]') || !made) return; var f; try { f = new File([made.b], 'my-character.png', { type: 'image/png' }); } catch (x) { /* old browser */ }
    if (f && navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(function (x) { if (x.name !== 'AbortError') save(); }); else save();
  });
  var page = W.PAGES.me; W.PAGES.me = function (id) { return id === 'share' ? W.sharePage(E.me()) : page(id); };
  var before = W.moreIndex; W.moreIndex = function (idx, strip) { before(idx, strip); idx.push(['me/share', 'Share your character', 'Your character', 'Picture of my character to save, send, post or screenshot. Photo, image, export build.'], ['more/journal', 'Your journal', 'Seals you earned', 'Journal, seals, achievements, how far you are.']); };
})();
