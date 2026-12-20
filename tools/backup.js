/* OFFLINE COPY (tools/backup.js): a backup file of every ninja on this device, to keep, move to another
   iPad, or send back so the progress can go into the claude.ai version. Pure helpers, tested by tests/backuptest.mjs. */
(function () {
  var MAX_NINJAS = 6, MAX_BYTES = 2000000;
  var live = function (h) { return Object.keys((h && h.profiles) || {}).filter(function (id) { var p = h.profiles[id]; return p && !p.deleted && !(p.blank && !p.t); }); };
  window.HN_backupName = function (d) {
    d = d || new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return 'hoop-ninja-backup-' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '.json';
  };
  window.HN_makeBackup = function (household, target, d) {
    return JSON.stringify({ app: 'hoop-ninja', kind: 'backup', v: 1, made: (d || new Date()).toISOString(), from: target || '', household: household }, null, 1);
  };
  /* Reads a backup file. Never brings in a deletion (a backup only ever adds or updates ninjas). */
  window.HN_parseBackup = function (text) {
    var bad = { error: 'That file isn\u2019t a Hoop Ninja backup.' };
    if (typeof text !== 'string' || !text || text.length > MAX_BYTES) return bad;
    var j; try { j = JSON.parse(text); } catch (e) { return bad; }
    var h = j && j.app === 'hoop-ninja' && j.household ? j.household : j;
    if (!h || typeof h !== 'object' || !h.profiles || typeof h.profiles !== 'object' || Array.isArray(h.profiles)) return bad;
    var out = { v: 2, order: [], profiles: {} };
    Object.keys(h.profiles).forEach(function (id) {
      var p = h.profiles[id];
      if (!/^[A-Za-z0-9_-]{1,40}$/.test(id) || id === '__proto__' || id === 'constructor' || id === 'prototype' || !p || typeof p !== 'object' || Array.isArray(p) || p.deleted || (p.blank && !p.t)) return;
      if (!p.dojo || typeof p.dojo !== 'object' || Array.isArray(p.dojo)) return;
      var q = JSON.parse(JSON.stringify(p));
      q.id = id; q.name = typeof p.name === 'string' ? p.name.slice(0, 12) : ''; q.t = Number.isFinite(p.t) ? Math.max(0, Math.min(p.t, Date.now())) : 0; /* a wrong clock can't make a copy win forever */ delete q.deleted; delete q.blank;
      out.profiles[id] = q;
    });
    (Array.isArray(h.order) ? h.order : []).forEach(function (id) { if (out.profiles[id] && out.order.indexOf(id) < 0) out.order.push(id); });
    Object.keys(out.profiles).forEach(function (id) { if (out.order.indexOf(id) < 0) out.order.push(id); });
    if (!out.order.length) return { error: 'There are no ninjas in that backup.' };
    var made = typeof j.made === 'string' && !isNaN(new Date(j.made).getTime()) ? j.made : '';
    return { household: out, count: out.order.length, made: made };
  };
  /* Works out what loading would do, using the game's own merge (newest copy of each ninja wins, trophies and stars are
     never lowered). Nothing is changed here: the result is applied only if it keeps to the 6-ninja limit. */
  window.HN_planRestore = function (current, incoming, merge) {
    var cur = JSON.parse(JSON.stringify(current || { v: 2, order: [], profiles: {} }));
    cur.profiles = cur.profiles || {}; cur.order = Array.isArray(cur.order) ? cur.order : [];
    Object.keys(cur.profiles).forEach(function (id) { var p = cur.profiles[id]; if (p && p.blank && !p.t) { delete cur.profiles[id]; cur.order = cur.order.filter(function (x) { return x !== id; }); } }); /* the empty starter ninja makes way */
    var merged = merge(cur, incoming), lines = [];
    /* never lower: a ninja that is on both keeps the higher of everything it owns, whichever copy is newer. */
    Object.keys(merged.profiles).forEach(function (id) {
      var m = merged.profiles[id], a = cur.profiles[id], b = incoming.profiles[id];
      if (!m || m.deleted || !m.dojo || !a || a.deleted || !a.dojo || !b || !b.dojo) return;
      var o = (b.t || 0) > (a.t || 0) ? a : b, od = o.dojo, d = JSON.parse(JSON.stringify(m.dojo));
      var num = function (x) { return typeof x === 'number' && isFinite(x) ? x : 0; };
      d.coins = Math.max(num(d.coins), num(od.coins)); d.buddy = Math.max(num(d.buddy), num(od.buddy)); d.stage = Math.max(num(d.stage) || 1, num(od.stage) || 1);
      if (num(od.chapter) > num(d.chapter)) d.chapter = od.chapter;
      ['gun', 'skill'].forEach(function (g) { if (!od[g] || typeof od[g] !== 'object') return; if (!d[g] || typeof d[g] !== 'object') d[g] = {};
        Object.keys(od[g]).forEach(function (k) { d[g][k] = Math.max(num(d[g][k]), num(od[g][k])); }); });
      if (Array.isArray(od.owned)) { if (!Array.isArray(d.owned)) d.owned = []; od.owned.forEach(function (x) { if (d.owned.indexOf(x) < 0) d.owned.push(x); }); }
      merged.profiles[id] = Object.assign({}, m, { dojo: d, best: Math.max(num(m.best), num(o.best)) });
    });
    live(incoming).forEach(function (id) {
      var a = cur.profiles[id], b = merged.profiles[id], inc = incoming.profiles[id], name = (b && b.name) || inc.name || 'Ninja';
      var balls = function (p) { return ' (' + ((p && p.dojo && p.dojo.coins) | 0).toLocaleString() + ' basketballs)'; };
      if (!b || b.deleted) lines.push(name + ': not brought back, it was deleted on this device after the backup was made');
      else if (!a || a.deleted) lines.push(name + ': added' + balls(b));
      else if ((b.t || 0) === (a.t || 0)) lines.push(name + ((inc.t || 0) === (a.t || 0) ? ': already up to date' : ': kept this device\u2019s copy, it was newer') + balls(b)); /* the game keeps the newer copy (and adds any trophies only the other has) */
      else lines.push(name + ': updated from the backup' + balls(b));
    });
    var n = live(merged).length;
    return { merged: merged, count: n, tooMany: n > MAX_NINJAS, lines: lines };
  };
})();
