"""Hoop Ninja offline copy: build the site from the claude.ai artifact's index.html.

    python3 tools/build.py ARTIFACT_INDEX_HTML tools/seed.json OUTDIR --target root|preview --version v2

root    -> writes index.html into OUTDIR (hoop-ninja/; the other files are already there). Then run tools/build_sw.py: Heat Games has one sw.js for every game.
preview -> writes a complete, self-contained copy into OUTDIR (api/preview/): its own saves ('hnpreview-*' keys),
           its own offline cache ('hoop-ninja-preview-*'), its own home-screen name and icon.
Why 'api/preview': the live sw.js (v1) skips every address with '/api/' in it, so it never touches the preview.
"""
import argparse, json, os, re, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.join(os.path.dirname(HERE), 'hoop-ninja')  # Hoop Ninja's folder inside Heat Games
STATIC = ['three.module.min.js', 'fonts/lilita-one-latin.woff2', 'fonts/lilita-one-latin-ext.woff2']
ICONS = ['icon-192.png', 'icon-512.png', 'apple-touch-icon.png']

ap = argparse.ArgumentParser()
ap.add_argument('src'); ap.add_argument('seed'); ap.add_argument('out')
ap.add_argument('--target', choices=['root', 'preview'], required=True)
ap.add_argument('--version', required=True)
ap.add_argument('--intro', help='intro.mp4 (sha256 7c66c4dc...) from the artifact or the handoff zip', required=True)
a = ap.parse_args()
PREVIEW = a.target == 'preview'
assert re.fullmatch(r'v\d+', a.version), 'version looks like v2'

html = open(a.src, encoding='utf-8').read()
seedj = json.load(open(a.seed))
seed, cur = seedj['seed'], seedj['cur']


def once(old, new):
    global html
    n = html.count(old)
    assert n == 1, 'expected exactly one match (%d): %r' % (n, old[:90])
    html = html.replace(old, new)


# ---- 1. local font (no Google Fonts) ----
once('<link rel="preconnect" href="https://fonts.googleapis.com">\n'
     '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
     '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lilita+One&display=swap">\n',
     "<style>\n"
     "@font-face{font-family:'Lilita One';font-style:normal;font-weight:400;font-display:swap;src:url(fonts/lilita-one-latin-ext.woff2) format('woff2');unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF}\n"
     "@font-face{font-family:'Lilita One';font-style:normal;font-weight:400;font-display:swap;src:url(fonts/lilita-one-latin.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}\n"
     "</style>\n")

# ---- 2. game patches ----
once('let introOn = false, introBad = false,', 'let introOn = false, introBad = !!window.HN_NO_INTRO,')  # the movie is in this copy since v4; HN_NO_INTRO stays as an off switch
# every chapter can be picked on the CHAPTERS screen (saves are not changed: beating a boss still pays out as usual).
# The trip copy starts from the ADEM ninja, so without this only Rooftops and Slime Night could be played.
once("function chUnlocked(n) {\n  const d = dojo; if (!d) return n === 1;",
     "function chUnlocked(n) {\n"
     "  if (window.HN_ALL_CHAPTERS && n >= 1 && n <= 5) return n === 1 || (n === 2 ? C2.LIVE : n === 3 ? factLive() : n === 4 ? expLive() : casLive()); /* offline copy: every chapter open */\n"
     "  const d = dojo; if (!d) return n === 1;")
# the save badge says when this device plays offline, and on the parent screen it opens the offline check
once("  const [s, c] = map[cloudState] || map.off; txt(s, x, y, 14, c, align || 'center', INK, 3);",
     "  let [s, c] = map[cloudState] || map.off;\n"
     "  if (cloudState === 'off' && window.HN_OFFLINE === 'ready') { s = '\\u2713 SAVED HERE \\u00B7 PLAYS OFFLINE'; c = '#7CF29A'; } /* offline copy */\n"
     "  if (mode === 'stats' && window.HN_openCheck) s += '  \\u203A'; /* offline copy: tap it for the offline check */\n"
     "  txt(s, x, y, fit(s, 14, Math.max(140, (align === 'right' ? x : W) - 32)), c, align || 'center', INK, 3);")
once("    if (inRect(p, codeBtns.restore)) { openRestore(); return; }",
     "    if (window.HN_openCheck && Math.abs(p.x - W / 2) < 220 && Math.abs(p.y - (H - 202)) < 24) { window.HN_openCheck(); return; } /* offline copy: the save badge */\n"
     "    if (inRect(p, codeBtns.restore)) { openRestore(); return; }")
# the offline check panel can pause a run (same rule as switching apps)
once("document.addEventListener('visibilitychange', () => {\n  last = performance.now();",
     "window.HN_pause = () => { try { if (mode === 'play' && !paused) doPause(); } catch (e) {} }; /* offline copy: the offline check panel pauses a run */\n"
     "/* offline copy: backup file of every ninja (tools/backup.js). Only saves the ninja being played if it really changed, so an\n"
     "   untouched ninja keeps its date and 'the newer copy wins' stays fair between devices. */\n"
     "const hnFresh = () => { if (testCfg) return; /* a Test Lab ninja is never saved as the real one */ const p = household.profiles[curId]; if (p && !p.deleted && (JSON.stringify(sanitizeDojo(p.dojo)) !== JSON.stringify(dojo) || (p.best || 0) !== best || (p.runLog || []).length !== runLog.length)) snapshotProfile(); };\n"
     "window.HN_backupHousehold = () => { try { hnFresh(); persistLocal(); } catch (e) {} return JSON.parse(JSON.stringify(household)); };\n"
     "window.HN_mergeHouseholds = (a, b) => mergeHousehold(a, b);\n"
     "window.HN_inTestLab = () => !!testCfg;\n"
     "window.HN_adoptHousehold = h => { adoptRemote(h); return JSON.parse(JSON.stringify(household)); };\n"
     "document.addEventListener('visibilitychange', () => {\n  last = performance.now();")

# ---- 2b. fair-play and speed fixes (Dec 20 review: review-dec20/FAIR.md, SPEED.md) ----
# H1: a box, pipe, crusher or alley fall never costs a heart while he is blinking "safe" (he still stumbles or bounces)
once("function alleyRescue() {\n  const p = player;", "function alleyRescue() {\n  const p = player, hnSafe = p.inv > 0; /* offline copy */")
once("  else if (!useShield()) { hearts--; p.hurtT = CONFIG.invulnerable; hurtFx('FALL', playerX() + 20, p.y - 160); } p.inv = CONFIG.invulnerable;",
     "  else if (!hnSafe && !useShield()) { hearts--; p.hurtT = CONFIG.invulnerable; hurtFx('FALL', playerX() + 20, p.y - 160); } p.inv = hnSafe ? Math.max(p.inv, 0.6) : CONFIG.invulnerable; /* a fall while blinking is free and doesn't restart the full blink */")
once("      else if (!useShield()) { hearts--; player.inv = CONFIG.invulnerable; player.hurtT = CONFIG.invulnerable; hurtFx(o.kind",
     "      else if (player.inv <= 0 && !useShield()) { hearts--; player.inv = CONFIG.invulnerable; player.hurtT = CONFIG.invulnerable; hurtFx(o.kind")
# H2: after PAUSE and after a power card, a moment to get ready (1.2 s safe + a short slow-mo), in every chapter
once("function unpause() { paused = false; pauseBtnsR = null;",
     "function hnReady() { try { if (player) player.inv = Math.max(player.inv || 0, 1.2); if (typeof c2 !== 'undefined' && c2 && c2.p) c2.p.inv = Math.max(c2.p.inv || 0, 1.2); slowT = Math.max(slowT, 0.6); } catch (e) {} } /* offline copy: a moment to get ready */\n"
     "function unpause() { if (performance.now() - pauseAt > 1000) hnReady(); /* a real pause, not pause-spam */ paused = false; pauseBtnsR = null;")
once("  mode = 'play'; player.inv = Math.max(player.inv, 1);\n",
     "  mode = 'play'; player.inv = Math.max(player.inv, 1); hnReady();\n")
# M8: one error can't freeze the game: the loop always asks for the next frame
once("function frame(now) {\n  const rdt = Math.max(0, (now - last) / 1000);",
     "let hnErrs = 0; /* offline copy */\n"
     "function frame(now) { try { frameBody(now); hnErrs = 0; } catch (e) { if (++hnErrs < 4) console.error('frame', e); try { render(); } catch (e2) {} } requestAnimationFrame(frame); } /* offline copy: one error never freezes the game */\n"
     "function frameBody(now) {\n  const rdt = Math.max(0, (now - last) / 1000);")
once("  if (!(paused && mode === 'play')) { updateFx(dt * ts); updatePop(dt); }\n  render();\n  requestAnimationFrame(frame);\n}\n",
     "  if (!(paused && mode === 'play')) { updateFx(dt * ts); updatePop(dt); }\n  render();\n}\n")
# M7: on WHO'S PLAYING? the EDIT pill (delete a ninja in three taps) is hidden: no cloud copy on the trip
once("  if (list.length > 1) { const ed = { x: W - 146, y: H - 66, w: 130, h: 48 }; pill(ed, profEdit ? '#E5484D' : 'rgba(30,42,68,0.9)', profEdit ? 'DONE' : 'EDIT', 20);\n"
     "    profRects.push({ x: ed.x, y: ed.y, w: ed.w, h: ed.h, act: () => { profEdit = !profEdit; profDelArm = null; } });\n",
     "  if (list.length > 1) { if (!window.HN_NO_EDIT) { const ed = { x: W - 146, y: H - 66, w: 130, h: 48 }; pill(ed, profEdit ? '#E5484D' : 'rgba(30,42,68,0.9)', profEdit ? 'DONE' : 'EDIT', 20);\n"
     "    profRects.push({ x: ed.x, y: ed.y, w: ed.w, h: ed.h, act: () => { profEdit = !profEdit; profDelArm = null; } }); } /* offline copy: no EDIT (HN_NO_EDIT) */\n")
# M5: the Bouncinator's valve: the voice says it again (non-readers), and the fight is shorter for a new ninja
once("    if (b.hint <= 0) { b.hint = 3; addText('KICK THE VALVE!', px + 60, pcy - 120, '#FF6B6B', 30); }",
     "    if (b.hint <= 0) { b.hint = 3; addText('KICK THE VALVE!', px + 60, pcy - 120, '#FF6B6B', 30); b.hintN = (b.hintN || 0) + 1; if (b.hintN % 3 === 0) say('Kick the valve!', 'robot', true); } /* offline copy: say it again every ~9 s */")
once("Math.round(Math.max(54, gunDps()", "Math.round(Math.max(40, gunDps()")
# M4: START OVER (throws the checkpoint away) moves to the bottom right and needs a second tap
once("    if (cp) { restartBtn = { x: cx - 90, y: top + 282, w: 180, h: 38 }; pill(restartBtn, 'rgba(30,42,68,0.85)', 'START OVER', 17); }",
     "    if (cp) { const arm = hnRestartArm > performance.now(); restartBtn = { x: W - 186, y: H - 112, w: 170, h: 40 }; pill(restartBtn, arm ? '#E5484D' : 'rgba(30,42,68,0.85)', arm ? 'TAP AGAIN' : 'START OVER', 17); } /* offline copy: away from TAP TO CONTINUE, two taps */")
once("    if (inRect(p, restartBtn)) { cp = null;",
     "    if (inRect(p, restartBtn) && hnRestartArm <= performance.now()) { hnRestartArm = performance.now() + 3000; tone(300, 0.08, 'square', 0.06); return; } /* offline copy: first tap only asks */\n"
     "    if (inRect(p, restartBtn)) { hnRestartArm = 0; cp = null;")
once("let introBtn = null, attractOn = false, restartBtn = null,", "let hnRestartArm = 0; /* offline copy */\nlet introBtn = null, attractOn = false, restartBtn = null,")
# M1: Conductor Goo's angry double lane: 1.5 s warning (was 1.1)
once("dur = calm() ? 1.8 : g.half ? 1.1 : 1.3;", "dur = calm() ? 1.8 : g.half ? 1.5 : 1.3;")
# M2: the Express double wall always leaves a free lane at most one move away (same rule as the v83 low beam)
once("    const l = pickOne(LANES); expPush('barrier', l); expLastBar = tt;\n"
     "    if (!calm() && tt > 30 && Math.random() < 0.5) { const l2 = pickOne(others(l)); expPush('barrier', l2); expPush('ball', LANES.find(q => q !== l && q !== l2)); }\n"
     "    else expPush('ball', pickOne(others(l)));\n",
     "    expLastBar = tt;\n"
     "    if (!calm() && tt > 30 && Math.random() < 0.5) { const free = pickOne(LANES.filter(f => Math.abs(f - lane) <= 1)); for (const q of LANES) if (q !== free) expPush('barrier', q); expPush('ball', free); } /* offline copy: one move at most */\n"
     "    else { const l = pickOne(LANES); expPush('barrier', l); expPush('ball', pickOne(others(l))); }\n")
# M9: a picked Factory doesn't open with shield slimes
once("[0, 1e9, 2, [['shield', 0]]]", "[8, 1e9, 2, [['shield', 0]]]")
# L2: Castle: a tap during the gun's cool-down is kept 0.5 s (shotgun and sniper cool for 0.46 s)
once("if (fpsQueued.age > 0.3) fpsQueued = null;", "if (fpsQueued.age > 0.5) fpsQueued = null;")
# speed: the castle room picture that is replaced gives its memory back at once (iPad canvas memory limit)
once("  ctx = saved; casRoomC = c; casRoomKey = key; return c;",
     "  ctx = saved; if (casRoomC && casRoomC !== c) { casRoomC.width = 0; casRoomC.height = 0; } casRoomC = c; casRoomKey = key; return c;")
# speed: Slime Night's tile check without a throwaway object per tile (same maths as c2Iso)
once("const s = c2Iso((c + 0.5) * T, (r + 0.5) * T); if (Math.abs(s.x - c2.cam.x) < hw && Math.abs(s.y - c2.cam.y) < hh) vis.push([c, r]);",
     "const qx = (c + 0.5) * T, qy = (r + 0.5) * T; if (Math.abs(qx - qy - c2.cam.x) < hw && Math.abs((qx + qy) / 2 - c2.cam.y) < hh) vis.push([c, r]);")
# speed: whole-number word sizes so each kill reuses a word picture
once("'#FFD23F', 22 + 12 * cq.sc);", "'#FFD23F', Math.round(22 + 12 * cq.sc));")
once("'#FFD23F', 22 + 14 * fpsRows()[f.row].s);", "'#FFD23F', Math.round(22 + 14 * fpsRows()[f.row].s));")

# every save goes through HNLS (the preview keeps its own saves; on the root it is the same as localStorage)
game_start = html.find('<script>\n(() => {')
assert game_start > 0
body = html[game_start:]
n_ls = len(re.findall(r'\blocalStorage\b', body))
body = re.sub(r'\blocalStorage\.(getItem|setItem|removeItem)\(', r'HNLS.\1(', body)
assert not re.search(r'\blocalStorage\b', body), 'a localStorage use the shim does not cover'
html = html[:game_start] + body
print('storage calls routed through HNLS:', n_ls)

# ---- 3. head: title, icons, manifest, config, storage shim, first-run saves ----
title = 'Hoop Ninja Preview' if PREVIEW else 'Hoop Ninja'
prefix = 'hnpreview-' if PREVIEW else ''
head = ('<title>%s</title>\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n'
        '<link rel="icon" href="icon-192.png">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n'
        '<meta name="apple-mobile-web-app-title" content="%s">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n'
        '<meta name="theme-color" content="#1E2A44">\n') % (title, 'HN Preview' if PREVIEW else 'Hoop Ninja')
head += '''<script>
/* OFFLINE COPY: the game, 3D engine and font all come from this site and sw.js keeps them on the device. */
window.HN_TARGET = __TARGET__; window.HN_VERSION = __VERSION__;
window.HN_THREE_LOCAL = 'three.module.min.js';
window.HN_NO_INTRO = false; window.HN_ALL_CHAPTERS = true; window.HN_NO_EDIT = true; /* every chapter can be picked on the CHAPTERS screen */ /* the intro movie (intro.mp4) is kept on the device too */
window.HN_OFFLINE = 'unknown';
(function () {
  var P = __PREFIX__; /* '' = the real saves; 'hnpreview-' = the preview's own saves (it never writes the real ones) */
  function key(k) { k = String(k); if (!P) return k; return k.indexOf('hoopninja-') === 0 ? P + k.slice(10) : P + 'x-' + k; }
  window.HNLS = {
    getItem: function (k) { return localStorage.getItem(key(k)); },
    setItem: function (k, v) { localStorage.setItem(key(k), String(v)); },
    removeItem: function (k) { localStorage.removeItem(key(k)); }
  };
  /* preview only: copy this browser's real progress into the preview (reads the real saves, never changes them) */
  window.HN_importFromLive = function (replace) {
    if (!P) return 0;
    var got = {}, n = 0, i, k, mine = [];
    if (replace) { /* "copy again": clear the preview's own saves first (keeps the one-time import mark) */
      for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); if (k && k.indexOf(P) === 0 && k !== P + 'imported') mine.push(k); }
    }
    for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); if (k && k.indexOf('hoopninja-') === 0 && k !== 'hoopninja-seeded') got[k] = localStorage.getItem(k); }
    if (replace && !Object.keys(got).length) return 0; /* nothing to copy: leave the preview as it is */
    mine.forEach(function (x) { localStorage.removeItem(x); });
    for (k in got) { if (got[k] != null) { localStorage.setItem(P + k.slice(10), got[k]); n++; } }
    return n;
  };
  try { if (P && localStorage.getItem(P + 'imported') !== '1') { window.HN_imported = window.HN_importFromLive(); localStorage.setItem(P + 'imported', '1'); } } catch (e) {}
  /* one time: start with the progress copied from the claude.ai version (newer progress on this device always wins) */
  var SEED = __SEED__, CUR = __CUR__, S = window.HNLS;
  try {
    if (S.getItem('hoopninja-seeded') === '1') return;
    var h = null; try { h = JSON.parse(S.getItem('hoopninja-household') || 'null'); } catch (e) { h = null; }
    if (!h || !h.profiles || !Object.keys(h.profiles).length) {
      S.setItem('hoopninja-household', JSON.stringify(SEED));
      if (CUR) S.setItem('hoopninja-current', JSON.stringify(CUR));
    } else {
      h.order = Array.isArray(h.order) ? h.order : [];
      Object.keys(SEED.profiles).forEach(function (id) {
        var mine = h.profiles[id], theirs = SEED.profiles[id];
        if (!mine || (mine.blank && !mine.t) || (theirs.t || 0) > (mine.t || 0)) h.profiles[id] = theirs;
        if (h.order.indexOf(id) < 0) h.order.push(id);
      });
      S.setItem('hoopninja-household', JSON.stringify(h));
    }
    S.setItem('hoopninja-seeded', '1');
  } catch (e) {}
})();
</script>
'''
head = (head.replace('__TARGET__', json.dumps(a.target)).replace('__VERSION__', json.dumps(a.version))
        .replace('__PREFIX__', json.dumps(prefix)).replace('__SEED__', json.dumps(seed, separators=(',', ':')))
        .replace('__CUR__', json.dumps(cur)))
i = html.find('</head>')  # the claude.ai wrapper closes <head> on line 1: put these in the real head so iOS sees them
assert 0 < i < 2000 and html.find('<script') > i
html = html[:i] + head + html[i:]

if not PREVIEW:
    sys.path.insert(0, HERE)
    import heat_edits
    html = heat_edits.apply(html)  # house button, one offline helper for all of Heat Games
    import pad_edits
    html = pad_edits.apply(html)  # the controller reaches every button

# ---- 4. end of page: offline setup, status, update notice, offline check panel ----
foot = open(os.path.join(HERE, 'backup.js'), encoding='utf-8').read() + open(os.path.join(HERE, 'offline.js'), encoding='utf-8').read()
end = '</body></html>'
assert html.rstrip().endswith(end)
html = html.rstrip()[:-len(end)] + '\n<script>\n' + foot + '</script>\n' + end + '\n'

# ---- checks ----
assert 'fonts.googleapis' not in html and 'fonts.gstatic' not in html
assert '/hoop-ninja/' not in html, 'the page must only use addresses inside its own folder'
os.makedirs(a.out, exist_ok=True)
import hashlib
assert hashlib.sha256(open(a.intro, 'rb').read()).hexdigest().startswith('7c66c4dc'), "intro.mp4 is not the artifact's movie"
if os.path.abspath(a.intro) != os.path.abspath(os.path.join(a.out, 'intro.mp4')): shutil.copyfile(a.intro, os.path.join(a.out, 'intro.mp4'))
open(os.path.join(a.out, 'index.html'), 'w', encoding='utf-8').write(html)

# ---- 5. sw.js and manifest (preview only; the live copy uses Heat Games' own sw.js) ----
if PREVIEW:
  sw = open(os.path.join(HERE, 'sw.template.js'), encoding='utf-8').read()
  sw = sw.replace('__VERSION__', a.version).replace('__PREFIX__', 'hoop-ninja-preview-')
  open(os.path.join(a.out, 'sw.js'), 'w', encoding='utf-8').write(sw)
man = {
    "id": "./" if not PREVIEW else "./?app=hoop-ninja-preview",
    "name": title, "short_name": 'HN Preview' if PREVIEW else 'Hoop Ninja',
    "description": "A kids' basketball ninja runner game that plays with no internet." + (' (Test copy with its own saves.)' if PREVIEW else ''),
    "start_url": "./", "scope": "./", "display": "standalone",
    "background_color": "#1E2A44", "theme_color": "#1E2A44",
    "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
              {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"},
              {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}
if PREVIEW:  # the root keeps its v1 manifest byte for byte, so installed Home Screen apps stay the same app
    open(os.path.join(a.out, 'manifest.webmanifest'), 'w', encoding='utf-8').write(json.dumps(man, indent=2) + '\n')

if PREVIEW:  # a self-contained copy: nothing is loaded from outside its own folder
    for f in STATIC:
        os.makedirs(os.path.dirname(os.path.join(a.out, f)) or a.out, exist_ok=True)
        shutil.copyfile(os.path.join(REPO, f), os.path.join(a.out, f))
    from PIL import Image, ImageDraw, ImageFont  # the preview's icon has a PREVIEW band, so it can't be mixed up
    for f in ICONS:
        im = Image.open(os.path.join(REPO, f)).convert('RGBA'); w, hgt = im.size
        d = ImageDraw.Draw(im); band = int(hgt * 0.22)
        d.rectangle([0, hgt - band, w, hgt], fill=(242, 140, 40, 255))
        font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', int(band * 0.62))
        tw = d.textlength('PREVIEW', font=font)
        d.text(((w - tw) / 2, hgt - band + band * 0.14), 'PREVIEW', font=font, fill=(30, 42, 68, 255))
        im.convert('RGB' if f == 'apple-touch-icon.png' else 'RGBA').save(os.path.join(a.out, f), optimize=True)
print('ok', a.target, a.version, len(html))
