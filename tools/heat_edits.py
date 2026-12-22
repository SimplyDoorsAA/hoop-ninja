"""Hoop Ninja inside Heat Games: the small changes on top of the offline copy. Used by build.py (from source) and, once, on the built v5 page."""
def apply(html):
    def once(old, new):
        nonlocal html
        n = html.count(old); assert n == 1, 'expected exactly one match (%d): %r' % (n, old[:90])
        html = html.replace(old, new)
    once("window.HN_OFFLINE = 'unknown';",
         "window.HN_OFFLINE = 'unknown';\n"
         "window.HN_NO_SEED = true; /* a new icon starts empty: its ninjas come from a backup file, so a starter ninja can't be mistaken for them */\n"
         "window.HN_HOME = '../index.html'; window.HN_SW = '../sw.js'; window.HN_SW_SCOPE = '../'; /* Heat Games: one offline helper keeps every game; the house button goes to the main page */")
    # a house button beside the sound button on the title screen only, so it can't be hit during a run
    once("  drawMute(); drawStatsIcon();\n  if (!testCfg) drawGoalsPanel(); else goalsBtn = null;",
         "  drawMute(); drawStatsIcon(); if (window.HN_HOME && !testCfg) drawHome();\n  if (!testCfg) drawGoalsPanel(); else goalsBtn = null;")
    once("function drawStatsIcon() {",
         "function drawHome() { /* Heat Games: back to all games */\n"
         "  const x = W - 92, y = 34; ctx.fillStyle = 'rgba(30,42,68,0.55)'; ctx.beginPath(); ctx.arc(x, y, 22, 0, 7); ctx.fill();\n"
         "  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x, y - 13); ctx.lineTo(x + 14, y - 1); ctx.lineTo(x + 10, y - 1); ctx.lineTo(x + 10, y + 11); ctx.lineTo(x + 3, y + 11); ctx.lineTo(x + 3, y + 3); ctx.lineTo(x - 3, y + 3); ctx.lineTo(x - 3, y + 11); ctx.lineTo(x - 10, y + 11); ctx.lineTo(x - 10, y - 1); ctx.lineTo(x - 14, y - 1); ctx.closePath(); ctx.fill();\n"
         "}\n"
         "function goHome() { location.replace(window.HN_HOME); } /* nothing to save here: the game saves as you play. replace(): Back never returns to an old page */\n"
         "function drawStatsIcon() {")
    once("    if (V83.TITLE && title83Tap(p)) return; /* v83: the grown-ups row */",
         "    if (window.HN_HOME && !testCfg && dist(p.x, p.y, W - 92, 34) < 28) { goHome(); return; } /* Heat Games */\n"
         "    if (V83.TITLE && title83Tap(p)) return; /* v83: the grown-ups row */")
    once("  if (mode === 'title') { if (k === ' ' || k === 'enter') playPressed();",
         "  if (mode === 'title' && k === 'h' && !e.metaKey && !e.ctrlKey && !e.altKey && window.HN_HOME && !testCfg) { goHome(); return; } /* Heat Games */\n"
         "  if (mode === 'title') { if (k === ' ' || k === 'enter') playPressed();")
    once("  ctx.globalAlpha = 0.35;\n  ctx.fillStyle = 'rgba(30,42,68,0.6)'; ctx.beginPath(); ctx.arc(x, y, 20, 0, 7); ctx.fill();",
         "  ctx.globalAlpha = 0.9; /* Heat Games: was 0.35, too faint to find */\n  ctx.fillStyle = 'rgba(30,42,68,0.6)'; ctx.beginPath(); ctx.arc(x, y, 20, 0, 7); ctx.fill();")
    # an old page never writes over newer ninjas: a page brought back by Back starts again, and a second window adds the other's ninjas before saving
    once("function persistLocal() { try { HNLS.setItem(",
         "function persistLocal() { if (window.HN_stale) { try { household = mergeHousehold(household, JSON.parse(HNLS.getItem('hoopninja-household'))); } catch (e) {} } try { HNLS.setItem(")
    once("window.HN_pause = () => {",
         "window.addEventListener('storage', e => { if (e.key === 'hoopninja-household' && e.newValue) window.HN_stale = true; }); /* Heat Games: another window saved */\n"
         "const hnFreshStart = () => { window.HNLS.setItem = () => {}; location.reload(); };\n"
         "window.addEventListener('pageshow', e => { if (e.persisted) hnFreshStart(); });\n"
         "document.addEventListener('visibilitychange', () => { if (!document.hidden && window.HN_stale && mode !== 'play' && !document.getElementById('hnCheck')) hnFreshStart(); });\n"
         "window.HN_pause = () => {")
    # the starter ninja is only for the old copy
    once("  try {\n    if (S.getItem('hoopninja-seeded') === '1') return;", "  try {\n    if (window.HN_NO_SEED) return; /* Heat Games */\n    if (S.getItem('hoopninja-seeded') === '1') return;")
    return html
