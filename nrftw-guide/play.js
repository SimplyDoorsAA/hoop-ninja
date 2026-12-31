/* Wicked Guide extras: Play mode (one step at a time beside the game), seals and the journal, the campfire, a secret, and the controller. */
(function () {
  'use strict';
  var W = window.WG, D = W.D, esc = W.esc, md = W.md, calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---- Play mode ---- */
  var P = null, lock = null, back = null, synth = window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null, aloud = false;
  function read() { /* your own device’s voice says the step, so your eyes stay on the game */
    if (!synth) return; synth.cancel(); if (!aloud || !P) return; var s = steps()[P.i][1], at = W.where(s[0]), u = new SpeechSynthesisUtterance((at ? at.charAt(0).toUpperCase() + at.slice(1) + '. ' : '') + String(s[1]).replace(/\*\*/g, '')); u.lang = 'en-US'; u.rate = .95; synth.speak(u); }
  function steps() { return W.weave.road(); }   /* the same road as Home and the chapters */
  function show() {
    var a = steps(), x = a[P.i], c = x[0], s = x[1], t = W.stop(s[0]), F = W.weave, l = F.seq(c), n = l.findIndex(function (y) { return y[0] === s[0]; }) + 1, tg = F.tag(s[0]), dr = F.dir(s[0]), done = W.S.done[s[0]], o = P.el, art = W.artOf(s[0], c);
    var im = o.querySelector('.pi'); if (im.dataset.a !== art) { im.dataset.a = art; im.src = 'art/' + art + '.jpg'; }
    o.querySelector('.pc').innerHTML = '<p class="lab">' + esc(c.title) + '<span>Step ' + n + ' of ' + l.length + (tg ? ', ' + tg.toLowerCase() : s[2] ? ', extra' : '') + (W.where(s[0]) ? ', ' + W.where(s[0]) : '') + '</span></p>' + (t && t.stop.d || dr ? '<div class="pd">' + W.arrow(dr || t.stop, 1) + '</div>' : '') + '<p class="pt" tabindex="-1">' + W.words(md(s[1])) + '</p>' + W.pinLink(s[0]) + (done ? '<p class="good">Already done <button type="button" class="btn" data-p="undo">Take the tick off</button></p>' : '') + (W.wait(s[0]) || W.ready(s[0])) + '<p>' + W.miss(s[0], 1) + '</p>';
    o.querySelector('[data-p="prev"]').disabled = P.i === 0; o.querySelector('[data-p="next"]').disabled = P.i === a.length - 1; o.querySelector('[data-p="next"]').hidden = !!done; o.querySelector('[data-p="done"]').textContent = done ? 'Next' : 'Done'; read(); var f = document.activeElement; if (o.open && (!o.contains(f) || f.disabled || f === o)) o.querySelector('[data-p="done"]').focus();
  }
  function open() {
    var a = steps(), n = W.weave.next(), i = 0; if (n) a.forEach(function (x, k) { if (x[1][0] === n[1][0]) i = k; }); back = document.activeElement;
    var o = document.createElement('dialog'); o.id = 'play'; o.setAttribute('aria-label', 'Play mode'); o.innerHTML = '<img class="pi" alt=""><div class="ptop"><button type="button" class="btn" data-p="fire" aria-pressed="false">Campfire</button>' + (synth ? '<button type="button" class="btn" data-p="read" aria-pressed="false">Read aloud</button>' : '') + '<button type="button" class="btn" data-p="close">Close</button></div><div class="pc" aria-live="polite"></div><div class="pb"><button type="button" class="btn" data-p="prev">Back</button><button type="button" class="btn main" data-p="done">Done</button><button type="button" class="btn" data-p="next">Skip</button></div>';
    document.body.appendChild(o); P = { el: o, i: i }; show(); o.showModal(); o.querySelector('[data-p="done"]').focus(); awake(); o.addEventListener('close', shut);
    var x0 = null; o.addEventListener('pointerdown', function (e) { x0 = e.target.closest('button') ? null : [e.clientX, e.clientY]; }); o.addEventListener('pointerup', function (e) { if (!x0) return; var dx = e.clientX - x0[0]; if (Math.abs(dx) > 70 && Math.abs(e.clientY - x0[1]) < 60) turn(dx < 0 ? 1 : -1); x0 = null; });
  }
  W.playShow = function (id) { if (P && !P.pick && steps()[P.i][1][0] === id) turn(1); };
  function turn(k) { var n = steps().length; P.i = Math.max(0, Math.min(n - 1, P.i + k)); show(); }
  window.addEventListener('hashchange', function () { if (P) P.el.close(); });
  function shut() { if (!P) return; ['toast', 'said'].forEach(function (i) { document.body.appendChild(W.$(i)); }); P.el.remove(); P = null; fire(false); aloud = false; read(); if (lock) { lock.release().catch(function () {}); lock = null; } W.redraw(); var b = document.querySelector('[data-play]'); if (b) b.focus({ preventScroll: true }); else if (back && back.isConnected) back.focus(); }
  function awake() { if (navigator.wakeLock && P) navigator.wakeLock.request('screen').then(function (l) { if (P) lock = l; else l.release(); }).catch(function () {}); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) awake(); else fire(false); });
  document.addEventListener('keydown', function (e) { if (!P || P.pick || document.querySelector('#sheet')) return; if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1); });

  /* ---- a campfire made of noise ---- */
  var ac = null, fo = null;
  function fire(on) {
    var b = P && P.el.querySelector('[data-p="fire"]'); if (b) b.setAttribute('aria-pressed', !!on); if (!on) { if (fo) { clearInterval(fo.t); fo.g.gain.setTargetAtTime(0, ac.currentTime, .15); var s0 = fo.s; setTimeout(function () { try { s0.stop(); } catch (e) {} }, 700); fo = null; } return; }
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) { W.toast('This device can’t play the sound.'); return; } ac = ac || new AC(); ac.resume();
    var len = ac.sampleRate * 4, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0), v = 0; for (var i = 0; i < len; i++) { v = v * .985 + (Math.random() * 2 - 1) * .05; d[i] = v; }
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 520; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(ac.destination); s.start(); g.gain.setTargetAtTime(.55, ac.currentTime, .8);
    fo = { s: s, g: g, t: setInterval(function () { if (Math.random() < .45) return; var n = ac.sampleRate * .03 | 0, q = ac.createBuffer(1, n, ac.sampleRate), z = q.getChannelData(0); for (var i = 0; i < n; i++) z[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 9); var c = ac.createBufferSource(), h = ac.createBiquadFilter(), k = ac.createGain(); c.buffer = q; h.type = 'bandpass'; h.frequency.value = 900 + Math.random() * 3200; k.gain.value = .12 + Math.random() * .3; c.connect(h); h.connect(k); k.connect(ac.destination); c.start(); }, 150) };
  }

  /* ---- seals: wax stamps for finished chapters and beaten bosses ---- */
  function seal(on, n, c) { return '<svg class="seal' + (on ? ' on' : '') + '" viewBox="0 0 80 80" aria-hidden="true" style="--c:' + c + '"><path class="wax" d="M40 3c7 0 9 5 15 6s12 1 15 8-1 10 1 16 7 8 5 15-9 7-12 13-2 12-9 14-10-2-16 0-9 5-16 2-6-9-12-13S1 57 2 50s6-8 6-15-3-11 1-17 10-5 16-8 8-7 15-7z"/><circle cx="40" cy="40" r="24"/><text x="40" y="49" text-anchor="middle">' + n + '</text></svg>'; }
  var ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
  W.journal = function () {
    var t = W.total(), b = D.bosses.filter(function (x) { return W.S.done['boss-' + x.id]; }).length, ch = D.path.filter(W.isDone).length, dr = D.bosses.filter(function (x) { return W.S.drill[x.id] >= x.moves.length; });
    return W.hero('place-sacrament', 'Your journal', 'Kept on this device', { up: ['more', 'More'], more: W.meter(t[0], t[1]) + '<p class="stop">' + t[0] + ' of ' + t[1] + ' steps, ' + b + ' of ' + D.bosses.length + ' bosses</p>' }) + '<div class="page"><h2>Chapters</h2><ul class="seals">' + D.path.map(function (c, i) { var on = W.isDone(c); return '<li>' + seal(on, ROM[i], '#a8402e') + '<b>' + esc(c.title) + '</b><span>' + (on ? 'Finished' : 'Not yet') + '</span></li>'; }).join('') + '</ul><h2>Bosses</h2><ul class="seals">' + D.bosses.map(function (x, i) { var on = W.S.done['boss-' + x.id]; return '<li>' + seal(on, i + 1, '#5b4a86') + '<b>' + esc(x.name) + '</b><span>' + (on ? 'Beaten' : 'Not yet') + '</span></li>'; }).join('') + '</ul><h2>Special</h2><ul class="seals"><li>' + seal(ch === D.path.length, '★', '#b58a2c') + '<b>Whole road</b><span>Every chapter finished</span></li><li>' + seal(dr.length, dr.length || '0', '#2f7a68') + '<b>Quick thinker</b><span>Perfect practice rounds</span></li><li>' + seal(W.S.extra.egg, '?', '#b58a2c') + '<b>' + (W.S.extra.egg ? 'Egg breaker' : 'A secret') + '</b><span>' + (W.S.extra.egg ? 'You broke the unbreakable' : 'Someone claims he can’t be broken') + '</span></li></ul></div>';
  };
  W.sealed = function (title, line, art) {
    W.say(line + ': ' + title); var o = document.createElement('div'); o.id = 'sealed'; o.innerHTML = '<img src="art/' + art + '.jpg" alt=""><div>' + seal(1, '✓', '#a8402e') + '<b>' + esc(title) + '</b><span>' + esc(line) + '</span></div>'; var old = W.$('sealed'); if (old) old.remove(); (P ? P.el : document.body).appendChild(o);
    var end = function () { if (o.isConnected) o.remove(); document.removeEventListener('keydown', key, true); }, key = function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); } end(); }; document.addEventListener('keydown', key, true); o.onclick = end; setTimeout(end, 2800);
  };

  /* ---- the egg ---- */
  var taps = 0, tt; document.addEventListener('click', function (e) {
    if (e.target.closest('[data-play]')) { open(); return; }
    var p = e.target.closest('[data-p]'); if (p && P) { var k = p.getAttribute('data-p'); if (k === 'close') P.el.close(); else if (k === 'fire') fire(!fo); else if (k === 'read') { aloud = !aloud; p.setAttribute('aria-pressed', aloud); read(); } else if (k === 'undo') { var s1 = steps()[P.i][1][0]; W.set(s1, false); show(); W.say('Tick taken off'); } else if (k === 'prev') turn(-1); else if (k === 'next') { var s2 = steps()[P.i][1]; if (W.weave.get(s2[0]) && !W.S.done[s2[0]]) W.weave.pass(s2[0]); turn(1); } else { var s = steps()[P.i][1]; if (!W.S.done[s[0]]) W.set(s[0], true); if (P.i === steps().length - 1) P.el.close(); else { turn(1); if (W.wait(steps()[P.i][1][0]) && P.i < steps().length - 1) turn(1); } } return; }
    var h = e.target.closest('.hero'); if (!h || W.tab() !== 'bosses' || W.sub() !== 'egg' || e.target.closest('a,label,button')) return;
    clearTimeout(tt); tt = setTimeout(function () { taps = 0; }, 2500); taps++; if (!calm.matches) { h.classList.remove('shake'); void h.offsetWidth; h.classList.add('shake'); }
    var c = h.querySelector('.crack') || h.insertBefore(document.createElementNS('http://www.w3.org/2000/svg', 'svg'), h.children[1]); c.setAttribute('class', 'crack'); c.setAttribute('viewBox', '0 0 100 100'); c.innerHTML = ['M50 28l-5 9 7 6-5 8', 'M47 51l8 5-5 9', 'M52 43l10 3 4-5', 'M45 37l-9 5-1 7', 'M50 65l6 6-3 8', 'M36 49l-5 9'].slice(0, taps).map(function (d) { return '<path d="' + d + '"/>'; }).join('');
    if (taps === 7) { taps = 0; W.S.extra.egg = 1; W.save(); W.sealed('Egg breaker', 'You broke the unbreakable', 'boss-egg'); W.redraw(); }
  });

  /* ---- controller: D-pad or left stick moves the frame, A taps, B goes back, LB and RB change section ---- */
  if (navigator.getGamepads) (function () {
    var cur = null, from = {}, pad = 0, was = 0xffff, at = 0, raf = 0, view = W.view, TABS = W.TABS;
    function all() { return [].filter.call((P ? P.el : document).querySelectorAll('a[href]:not(.skip),button:not(:disabled),summary,input,textarea,select'), function (e) { var c = e.closest('details:not([open])'); if (c && e.parentNode !== c) return false; /* a closed entry still gives its boxes a size */ if (e.closest('#pins')) return false; var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }); }
    function mark(e) { if (cur) cur.classList.remove('gpf'); cur = e; if (e) { e.classList.add('gpf'); e.focus({ preventScroll: true }); if (!P || P.pick) e.scrollIntoView({ block: 'center', behavior: 'instant' }); } }
    function choose(s) { /* a controller can't open a browser drop-down, so show the same choices as buttons */
      var o = document.createElement('dialog'), q = ['data-arm', 'data-offer', 'id'].map(function (n) { var v = s.getAttribute(n); return v ? '[' + n + '="' + v + '"]' : ''; }).filter(Boolean)[0]; o.className = 'pickd'; o.setAttribute('aria-label', 'Choose one'); o.innerHTML = [].map.call(s.options, function (x, i) { return '<button type="button" class="btn" data-i="' + i + '"' + (x.selected ? ' aria-pressed="true"' : '') + '>' + esc(x.textContent) + '</button>'; }).join('');
      o.onclick = function (e) { var b = e.target.closest('[data-i]'); if (!b) return; s.selectedIndex = +b.dataset.i; o.close(); s.dispatchEvent(new Event('change', { bubbles: true })); };
      o.addEventListener('close', function () { ['toast', 'said'].forEach(function (i) { document.body.appendChild(W.$(i)); }); o.remove(); P = null; setTimeout(function () { var n = s.isConnected ? s : q && document.querySelector(q); if (n) mark(n); }, 90); });
      document.body.appendChild(o); P = { el: o, pick: 1 }; o.showModal(); mark(o.querySelector('[aria-pressed]') || o.firstChild);
    }
    function move(dx, dy) {
      if (!cur || !cur.isConnected) { var f = document.activeElement; mark(P ? P.el.querySelector('[data-p="done"]') : f !== document.body && view.contains(f) && f !== view ? f : view.querySelector('button,a:not(.tonl),summary') || all()[0]); return; }
      var a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2, best = null, score = 1e9, fixed = !!cur.closest('#tabs,#top');
      all().forEach(function (e) { if (e === cur) return; var r = e.getBoundingClientRect(), x = r.left + r.width / 2 - ax, y = r.top + r.height / 2 - ay;
        if (!fixed && dy && e.closest('#tabs,#top')) return;                       /* up and down stay in the page; left and right reach the sections */
        var along = x * dx + y * dy, across = Math.abs(x * dy) + Math.abs(y * dx); if (along < 6) return; var sc = along + across * (dy ? r.left < a.right && r.right > a.left ? .4 : 1.6 : 2.5); if (sc < score) { score = sc; best = e; } });
      if (best) mark(best); else if (dy && !P) window.scrollBy({ top: dy * 240, behavior: 'instant' });
    }
    function tick() {
      raf = requestAnimationFrame(tick); var p = [].filter.call(navigator.getGamepads(), function (x) { return x && x.connected; })[0]; if (!p) return;
      var b = 0, ax = p.axes; [0, 1, 4, 5].forEach(function (n) { if (p.buttons[n] && p.buttons[n].pressed) b |= 1 << n; });
      [[12, 1, -1], [13, 1, 1], [14, 0, -1], [15, 0, 1]].forEach(function (d) { if ((p.buttons[d[0]] && p.buttons[d[0]].pressed) || ax[d[1]] * d[2] > .55) b |= 1 << d[0]; });
      var now = Date.now(), dirs = b & 0xf000, hit = b & ~was; if (dirs && !(hit & 0xf000) && now - at > 240) hit |= dirs; was = b; if (!hit) return; if (hit & 0xf000) at = now;
      if (hit & 1 << 12) move(0, -1); else if (hit & 1 << 13) move(0, 1); else if (hit & 1 << 14) move(-1, 0); else if (hit & 1 << 15) move(1, 0);
      if (hit & 1) { if (cur && cur.isConnected && cur.tagName === 'SELECT') choose(cur); else if (cur && cur.isConnected) { var href = cur.getAttribute('href'); if (href && href.charAt(0) === '#') { from[location.hash] = href; pad = 1; } cur.click(); if (!cur.isConnected || P) { cur = null; if (document.activeElement && (P ? P.el : view).contains(document.activeElement) && document.activeElement !== view) mark(document.activeElement); } } else move(0, 1); }
      if (hit & 2) { if (P) P.el.close(); else { pad = 1; history.back(); } }
      if (!P && hit & (1 << 4 | 1 << 5)) { var i = TABS.map(function (t) { return t[0]; }).indexOf(W.top()) + (hit & 1 << 5 ? 1 : -1); W.go(TABS[(i + TABS.length) % TABS.length][0]); cur = null; }
    }
    window.addEventListener('hashchange', function () { if (!pad) return; pad = 0; setTimeout(function () { var l = from[location.hash], n = l && [].filter.call(view.querySelectorAll('a[href]'), function (a) { return a.getAttribute('href') === l && a.getBoundingClientRect().width; })[0] || view.querySelector('.inslot .bright button'); if (n && !P) mark(n); }, 60); });   /* opening a piece lands on it, going back lands where you were */
    window.addEventListener('gamepadconnected', function () { if (!raf) tick(); });
    if ([].some.call(navigator.getGamepads(), Boolean)) tick();
    window.addEventListener('pageshow', function () { was = 0xffff; });
  })();
  W.start();
})();
