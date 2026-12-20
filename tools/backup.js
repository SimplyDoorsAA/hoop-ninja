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
      if (!/^[A-Za-z0-9_-]{1,40}$/.test(id) || !p || typeof p !== 'object' || Array.isArray(p) || p.deleted || (p.blank && !p.t)) return;
      if (!p.dojo || typeof p.dojo !== 'object' || Array.isArray(p.dojo)) return;
      var q = JSON.parse(JSON.stringify(p));
      q.id = id; q.name = typeof p.name === 'string' ? p.name.slice(0, 12) : ''; q.t = Number.isFinite(p.t) ? p.t : 0; delete q.deleted; delete q.blank;
      out.profiles[id] = q;
    });
    (Array.isArray(h.order) ? h.order : []).forEach(function (id) { if (out.profiles[id] && out.order.indexOf(id) < 0) out.order.push(id); });
    Object.keys(out.profiles).forEach(function (id) { if (out.order.indexOf(id) < 0) out.order.push(id); });
    if (!out.order.length) return { error: 'There are no ninjas in that backup.' };
    return { household: out, count: out.order.length, made: typeof j.made === 'string' ? j.made : '' };
  };
  /* Would loading this backup go over the 6-ninja limit on this device? */
  window.HN_backupTooMany = function (current, incoming) {
    var ids = {}; live(current).concat(live(incoming)).forEach(function (id) { ids[id] = 1; });
    return Object.keys(ids).length > MAX_NINJAS;
  };
  /* What loading did, ninja by ninja, in plain words */
  window.HN_backupReport = function (before, after, incoming) {
    var lines = [];
    live(incoming).forEach(function (id) {
      var a = before && before.profiles && before.profiles[id], b = after.profiles[id], name = (b && b.name) || (incoming.profiles[id].name) || 'Ninja';
      var balls = b && b.dojo ? (b.dojo.coins | 0).toLocaleString() + ' basketballs' : '';
      if (!a || a.deleted || (a.blank && !a.t)) lines.push(name + ': added (' + balls + ')');
      else if (JSON.stringify(a) !== JSON.stringify(b)) lines.push(name + ': updated from the backup (' + balls + ')');
      else lines.push(name + ': kept this device\u2019s copy, it was newer (' + balls + ')');
    });
    return lines;
  };
})();
