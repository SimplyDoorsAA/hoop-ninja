#!/bin/sh
# Every Heat Games check.  sh tests/run-all.sh          (add OLD=folder APP=folder to run the browser tests too, see tests/webkit/e2e.py)
cd "$(dirname "$0")/.." || exit 1; T=$(mktemp -d); bad=0
run() { n=$1; shift; if "$@" > "$T/$n" 2>&1; then echo "PASS $n"; else echo "FAIL $n"; grep -v '^PASS' "$T/$n" | cut -c1-400; bad=1; fi; }
run "sw.js is up to date" python3 tools/build_sw.py --check
run "syntax: main page" sh tests/syntax.sh .
run "syntax: controller test page" sh tests/syntax.sh controller-test
run "syntax: Hoop Ninja" sh tests/syntax.sh hoop-ninja
run "syntax: Lanternfall page" sh tests/syntax.sh lanternfall
run "syntax: Lanternfall game" node --check lanternfall/lanternfall.js
run "syntax: Wickdelve page" sh tests/syntax.sh wickdelve
run "syntax: Wickdelve game" sh -c 'for f in run slots relief farshade light wilds flora landmarks holds holdplans souls land groundfx elites elements feats bosses monster monsters2 bodies skins soft testmode hero sound hero3d face heroes staydown signs film prologue coffin banter voices kin shore camp quests roads sites tales dress ground drift bits lastfall heights; do cp wickdelve/$f.js "$0/$f.mjs" && node --check "$0/$f.mjs" || exit 1; done; python3 tests/modcheck.py wickdelve/index.html "$0"' "$T"
run "Wickdelve keeps to its own save" sh -c '! grep -n "lanternfall_\|hoopninja" wickdelve/run.js wickdelve/index.html'
run "syntax: Wickdelve V2" sh -c 'for f in wickdelve2/steam.js wickdelve2/js/*.js wickdelve2/js/places/*.js; do node --check "$f" || exit 1; done'
run "Wickdelve V2 offline list is up to date" python3 tools/build_sw_wickdelve2.py --check
run "Wickdelve V2 keeps to its own save" sh -c '! grep -rn "lanternfall_\|hoopninja\|wickdelve_save\|localStorage.clear" wickdelve2/js wickdelve2/index.html'
run "syntax: Stay Down, Wren" sh -c 'for f in wren/jam.js wren/steam.js wren/sw.js; do node --check "$f" || exit 1; done'
run "Stay Down, Wren offline list is up to date" python3 tools/build_sw_wren.py --check
run "Stay Down, Wren keeps to its own save" sh -c '! grep -rn "lanternfall_\|hoopninja\|wickdelve_save\|wickdelve2_save\|localStorage.clear" wren/jam.js wren/index.html wren/steam.js'
run "Wickdelve saved games load whole" node tests/wickdelve/saves.mjs
run "Wickdelve strongholds are whole and walkable" node tests/wickdelve/holdmaps.mjs
# heights.mjs needs a browser, so it is run by hand like the other tests that play the game
run "Wickdelve story scenes: words and save" node tests/wickdelve/tales.mjs text
run "Wickdelve sculpted bodies and test mode" node tests/wickdelve/ghoul3d.mjs
run "Wickdelve heroes blink and wince" node tests/wickdelve/face.mjs
run "Wicked Guide: words, links and ticks" node tests/guidetest.mjs
run "syntax: move all games" node --check move.js
run "Move all games to a new icon" node tests/movetest.mjs
run "offline helper" node tests/heatsw.mjs
run "Hoop Ninja saves" node tests/storetest.mjs hoop-ninja/index.html api/preview/index.html
run "Hoop Ninja backups" node tests/backuptest.mjs hoop-ninja/index.html
run "Hoop Ninja fair play" node tests/fairtest.mjs hoop-ninja/index.html
run "Hoop Ninja test copy offline" node tests/swtest.mjs api/preview /hoop-ninja/api/preview/ hoop-ninja-preview-
[ -d tests/lanternfall/node_modules ] || (cd tests/lanternfall && npm ci >/dev/null 2>&1)
run "Lanternfall rules and saves" sh -c 'cd tests/lanternfall && node run.mjs'
if [ -n "$OLD" ] && [ -n "$APP" ]; then for p in 1 2 3; do run "browser part$p" python3 tests/webkit/e2e.py 890$p part$p; done; fi
rm -rf "$T"; [ $bad = 0 ] && echo "All good" || echo "Something failed"; exit $bad
