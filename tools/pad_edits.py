"""Hoop Ninja inside Heat Games: the controller reaches every button (v7).
The game already played with a controller; these edits add the buttons that were touch-only: the letter keys for a new ninja's name,
the player chip, GROWN-UPS and its row, the settings screen, sound, goals, the house button, 2 PLAYERS, BOY / GIRL, and the pop-up boxes.
Used by build.py (from source, after heat_edits) and, once, on the built v6 page:  python3 tools/pad_edits.py hoop-ninja/index.html v7"""

RING_JS = r"""/* ---- Heat Games v7: the controller reaches every button. A yellow frame moves with the D-pad or stick, and A taps what it frames. ---- */
let ringI = -1, ringKey = '', ringMode = '', ringDir = '', ringAt = 0, ringWas = -1, ringWait = false, domSel = null, domDir = 0, domAt = 0;
function ringTargets() { /* every tap-only button on this screen, as boxes in game units */
  const T = [], add = (r, id) => { if (r && r.w > 0 && r.h > 0) T.push({ x: r.x, y: r.y, w: r.w, h: r.h, id }); }, dot = (x, y, id) => add({ x: x - 24, y: y - 24, w: 48, h: 48 }, id);
  if (mode === 'title') {
    if (goalsOpen) return T;
    if (titleDrawer) { add(storyBtn, 'story'); if (!introBad) add(introBtn, 'intro'); add(ctrlBtn, 'ctrl'); return T; }
    add(playBtn83, 'play'); add(dojoBtn, 'dojo'); add(trophyBtn, 'trophies'); add(slimeBtn, 'chapters'); add(profileBtn, 'player'); add(gearBtn, 'grownups'); add(goalsBtn, 'goals');
    dot(W - 34, 34, 'sound'); if (window.HN_HOME && !testCfg) dot(W - 92, 34, 'home'); dot(W - 34, H - 34, 'settings');
  } else if (mode === 'over') {
    if (goalsOpen) return T;
    add(menuBtn, 'menu'); add(dojoBtn, 'dojo'); add(ctrlBtn, 'ctrl'); add(restartBtn, 'restart'); add(profileBtn, 'player'); add(goalsBtn, 'goals'); dot(W - 34, 34, 'sound'); dot(W - 34, H - 34, 'settings');
  } else if (mode === 'stats') {
    add(codeBtns.lab, 'lab'); add(codeBtns.voice, 'voice'); add(codeBtns.fps, 'fps'); add(codeBtns.music, 'music'); add(codeBtns.calm, 'calm'); add(codeBtns.copy, 'copy'); add(codeBtns.restore, 'restore');
    if (window.HN_openCheck) add({ x: W / 2 - 200, y: H - 222, w: 400, h: 40 }, 'check');
  } else if (mode === 'story' && scene === 4) { for (const k of keyRects) add(k, k.id); }
  return T;
}
function padTap(x, y) { /* the same path a finger takes, so a framed button does exactly what a tap does */
  try { const r = cv.getBoundingClientRect(), o = { bubbles: true, cancelable: true, pointerId: 77, pointerType: 'touch', isPrimary: true, clientX: r.left + x * scale / dpr, clientY: r.top + y * scale / dpr };
    cv.dispatchEvent(new PointerEvent('pointerdown', o)); cv.dispatchEvent(new PointerEvent('pointerup', o)); } catch (e) {}
}
function ringStep(T, dx, dy) { /* the nearest button in that direction */
  const a = T[ringI], ax = a.x + a.w / 2, ay = a.y + a.h / 2; let best = -1, bs = 1e9;
  T.forEach((b, i) => { if (i === ringI) return; const x = b.x + b.w / 2 - ax, y = b.y + b.h / 2 - ay, along = x * dx + y * dy, across = Math.abs(x * dy) + Math.abs(y * dx); if (along < 6) return; const s = along + across * 2.2; if (s < bs) { bs = s; best = i; } });
  if (best >= 0) ringI = best;
}
function padRing(edge, now) { /* true when the press was used here */
  const s4 = mode === 'story' && scene === 4, here = mode === 'title' || mode === 'over' || mode === 'stats' || s4;
  const key = mode + (s4 ? 4 : '') + (titleDrawer ? 'd' : '') + (goalsOpen ? 'g' : '');
  if (key !== ringKey) { const keep = ringI !== -1 && mode === ringMode, opened = key.length > ringKey.length; ringKey = key; ringMode = mode; ringWait = true;
    if (!keep) { ringI = -1; ringWas = -1; } else if (opened) { ringWas = ringI; ringI = -2; } else { ringI = ringWas >= 0 ? ringWas : -2; ringWas = -1; } } /* a new screen starts with no frame; a row or list that opens on the same screen keeps it, and closing it puts the frame back where it was */
  if (!here) return false;
  if ((mode === 'title' || mode === 'over') && goalsOpen) { if (edge(0) || edge(1) || edge(9)) { goalsOpen = false; tone(400, 0.05, 'triangle', 0.04); } return true; }
  const T = ringTargets(); if (!T.length) return false;
  const first = s4 ? Math.max(0, T.findIndex(q => q.id === 'A')) : 0;
  if (ringI === -2 || (s4 && ringI < 0) || ringI >= T.length) ringI = first;
  const g = getPad(), ay = g && g.axes ? g.axes[1] || 0 : 0, d = padMove < 0 ? 'l' : padMove > 0 ? 'r' : now[12] || ay < -0.5 ? 'u' : now[13] || ay > 0.5 ? 'd' : '', t = performance.now();
  if (ringWait) { if (d) return true; ringWait = false; } /* a direction still held from the run or the last screen does nothing until it is let go */
  if (d && (d !== ringDir || t > ringAt)) { ringAt = t + (d !== ringDir ? 380 : 150); ringDir = d;
    if (ringI < 0) ringI = first; else ringStep(T, d === 'l' ? -1 : d === 'r' ? 1 : 0, d === 'u' ? -1 : d === 'd' ? 1 : 0);
    tone(700, 0.04, 'square', 0.04); return true; }
  if (!d) ringDir = '';
  if (mode === 'title' && titleDrawer && edge(1)) { titleDrawer = false; tone(400, 0.05, 'triangle', 0.04); return true; }
  if (s4) { if (edge(0)) { const q = T[ringI]; padTap(q.x + q.w / 2, q.y + q.h / 2); } else if (edge(1) || edge(2)) pressKey('DEL'); else if (edge(9)) pressKey('GO'); return true; }
  if (ringI >= 0 && edge(0)) { const q = T[ringI]; padTap(q.x + q.w / 2, q.y + q.h / 2); return true; }
  return false; /* no frame showing: the old shortcuts still work (A play, Y Dojo, B back) */
}
function drawPadRing() {
  const s4 = mode === 'story' && scene === 4;
  if (!padRecent()) { if (!s4) ringI = -1; return; } /* the frame goes away with the controller hints, so a later A can't press a button nobody can see */
  if (s4) { const h = 'STICK OR D-PAD: MOVE  \u00B7  ' + PADL.a() + ' LETTER  \u00B7  ' + PADL.b() + ' RUB OUT  \u00B7  START: GO'; txt(h, W / 2, H - 14, fit(h, 16, W - 40), '#8FD3FF'); }
  if (ringI < 0) return; const q = ringTargets()[ringI]; if (!q) return;
  ctx.save(); ctx.globalAlpha = 1; ctx.lineWidth = 10; ctx.strokeStyle = '#1E2A44'; rr(q.x - 7, q.y - 7, q.w + 14, q.h + 14, Math.min(24, q.h / 2 + 7)); ctx.stroke();
  ctx.lineWidth = 5; ctx.strokeStyle = '#FFD23F'; ctx.stroke(); ctx.restore();
}
function padDom(edge, now) { /* a pop-up box made of real buttons (save code, Test Lab, offline check): up / down moves, A presses, B closes */
  const box = document.getElementById('restoreBox') || document.getElementById('testLab') || document.getElementById('hnCheck');
  if (!box) { domSel = null; return false; }
  const list = [...box.querySelectorAll('button,input,select')].filter(e => !e.disabled && e.type !== 'file' && e.getClientRects().length);
  const g = getPad(), ax = g && g.axes ? g.axes[0] || 0 : 0, ay = g && g.axes ? g.axes[1] || 0 : 0, v = now[12] || now[14] || ay < -0.5 || ax < -0.5 ? -1 : now[13] || now[15] || ay > 0.5 || ax > 0.5 ? 1 : 0, t = performance.now();
  const mark = e => { if (domSel && domSel !== e) domSel.style.outline = ''; domSel = e; if (!e) return; e.style.outline = '4px solid #FFD23F'; e.style.outlineOffset = '2px'; try { e.focus({ preventScroll: true }); } catch (err) {} try { e.scrollIntoView({ block: 'nearest' }); } catch (err) {} };
  if (v && (v !== domDir || t > domAt)) { domAt = t + (v !== domDir ? 380 : 150); const i = list.indexOf(domSel); mark(list[i < 0 ? 0 : Math.max(0, Math.min(list.length - 1, i + v))] || null); }
  domDir = v;
  if (edge(0)) { if (domSel && list.includes(domSel)) { if (domSel.tagName === 'BUTTON') domSel.click(); } else mark(list[0] || null); }
  else if (edge(1)) { const b = list.find(e => e.tagName === 'BUTTON' && /^(cancel|close|back|done|not now)$/i.test((e.textContent || '').trim())); if (b) b.click(); }
  return true;
}
window.HN_padProbe = () => ({ mode, scene, sub: subMode, paused, intro: introOn, ringI, T: ringTargets(), drawer: titleDrawer, goals: goalsOpen, muted, name: nameDraft, vs: !!vsPick, dojoTab, hero: heroName, players: liveProfiles().length }); /* read-only, for tests/padgames.mjs */
"""


def apply(html):
    def once(old, new):
        nonlocal html
        n = html.count(old); assert n == 1, 'expected exactly one match (%d): %r' % (n, old[:90])
        html = html.replace(old, new)
    once("function pollPad() {\n", RING_JS + "function pollPad() {\n")
    once("  handlePad(edge, now, xEdge);\n  padPrev = now;", "  if (!padDom(edge, now)) handlePad(edge, now, xEdge);\n  padPrev = now;")
    once("  if (paused) { if (mode === 'play') pausePad(edge, xEdge); else if (edge(0)) paused = false; return; }\n",
         "  if (paused) { if (mode === 'play') pausePad(edge, xEdge); else if (edge(0)) paused = false; return; }\n"
         "  if (padRing(edge, now)) return; /* Heat Games v7: the yellow frame */\n")
    # WHO'S PLAYING: A does what a tap on the card does (so 2 PLAYERS works), Y turns 2 PLAYERS on and off
    once("    if (edge(0)) { const lp = liveProfiles(); if (profSel < lp.length) pickProfile(lp[profSel].id); else newProfileFlow(); }\n",
         "    if (edge(0)) { const lp = liveProfiles(), it = profSel < lp.length ? lp[profSel] : null;\n"
         "      if (vsPick) { if (it) { if (!vsPick.a) { vsPick.a = it.id; sfx.pick(); } else if (it.id !== vsPick.a) vsStart(vsPick.a, it.id); } }\n"
         "      else if (it) pickProfile(it.id); else newProfileFlow(); }\n"
         "    else if (edge(3) && liveProfiles().length > 1) { vsPick = vsPick ? null : { a: null }; profEdit = false; tone(600, 0.06, 'square', 0.05); } /* Heat Games v7 */\n")
    once("  if (padRecent()) { const h = PADL.a() + ' PICK  \u00B7  ' + PADL.b() + ' BACK'; txt(h, cx, H - 18, 16, '#8FD3FF'); }",
         "  if (padRecent()) { const h = PADL.a() + ' PICK  \u00B7  ' + (list.length > 1 ? PADL.y() + (vsPick ? ' CANCEL' : ' 2 PLAYERS') + '  \u00B7  ' : '') + PADL.b() + ' BACK'; txt(h, cx, H - 8, 15, '#8FD3FF'); }")
    # Dojo, LOOKS tab: BOY / GIRL join the buttons the frame visits
    once("      dojoRects.push({ x: rc.x, y: rc.y, w: rc.w, h: rc.h, act: () => { dojo.char = c; saveDojo(); tone(600, 0.05, 'square', 0.05); } }); });",
         "      dojoRects.push({ x: rc.x, y: rc.y, w: rc.w, h: rc.h, act: () => { dojo.char = c; saveDojo(); tone(600, 0.05, 'square', 0.05); } });\n"
         "      dojoFocus.push({ x: rc.x, y: rc.y, w: rc.w, h: rc.h, buy: () => { dojo.char = c; saveDojo(); tone(600, 0.05, 'square', 0.05); } }); }); /* Heat Games v7 */")
    # the hint lines say there is more
    once("(slimeBtn ? PADL.x() + ' CHAPTERS  \u00B7  ' : '') + 'LB TROPHIES'; txt(h, cx, Math.min(H - 30, L.ry + bs + 84), fit(h, 16, W - 40), '#fff'); }",
         "(slimeBtn ? PADL.x() + ' CHAPTERS  \u00B7  ' : '') + 'LB TROPHIES  \u00B7  D-PAD: ALL BUTTONS'; const hy = Math.min(H - 30, L.ry + bs + 84), beside = hy > L.gear.y - 12 && hy < L.gear.y + L.gear.h + 12; /* the longer line stays clear of GROWN-UPS */ txt(h, cx, hy, fit(h, 16, beside ? Math.max(200, W - 2 * (L.gear.x + L.gear.w + 14)) : W - 40), '#fff'); }")
    once("PADL.y() + ' DOJO  \u00B7  ' + PADL.b() + ' MENU'; txt(h, cx, top + 292,", "PADL.y() + ' DOJO  \u00B7  ' + PADL.b() + ' MENU  \u00B7  D-PAD: ALL BUTTONS'; txt(h, cx, top + 292,")
    once("  if (padToast > 0) { ctx.globalAlpha = Math.min(1, padToast * 2);", "  drawPadRing(); /* Heat Games v7 */\n  if (padToast > 0) { ctx.globalAlpha = Math.min(1, padToast * 2);")
    once("  if (mode === 'story') { renderStory(); return; }", "  if (mode === 'story') { renderStory(); drawPadRing(); return; }")
    # the 3D chapter's "couldn't start" screen: A tries again, B goes back
    once("  if (subMode !== 'side') return;\n  padJumpHeld = !!now[0]; // v66",
         "  if (subMode === 'ch3') { try { if (c3 && c3.st === 'fail') { if (edge(0) || edge(9)) c3Retry(); else if (edge(1)) c3ToTitle(); } } catch (e) {} return; } /* Heat Games v7 */\n"
         "  if (subMode !== 'side') return;\n  padJumpHeld = !!now[0]; // v66")
    # the stick's up and down count as "the controller is in use" too, so the frame and hints come back
    once("  if (now.some(v => v) || x !== 0) { if (!padSeen) {", "  if (now.some(v => v) || x !== 0 || Math.abs((g.axes && g.axes[1]) || 0) > 0.5) { if (!padSeen) {")
    # game over in a 2-player match: B ends the match, as the MENU button does (it used to leave the match running)
    once("else if (edge(8)) toggleControl(); else if (edge(1)) { mode = 'title'; modeT = 0; } return; }", "else if (edge(8)) toggleControl(); else if (edge(1)) { vs = null; mode = 'title'; modeT = 0; } return; }")
    return html


if __name__ == '__main__':
    import re, sys
    path, ver = sys.argv[1], sys.argv[2]
    assert re.fullmatch(r'v\d+', ver)
    h = open(path, encoding='utf-8').read()
    h = apply(h)
    h, n = re.subn(r'window\.HN_VERSION = "v\d+"', 'window.HN_VERSION = "%s"' % ver, h); assert n == 1
    open(path, 'w', encoding='utf-8', newline='').write(h)
    print('ok', ver, len(h))
