# How the offline Hoop Ninja is built

- Source: the claude.ai artifact's `index.html` (slug 6446e5c1-4f88-4c01-a4d3-e553e04acf7e). v83 = sha256 63b75967...
- `tools/seed.json`: the progress the preview starts with (the ADEM ninja, Dec 19 2026). Heat Games starts a new device empty (`HN_NO_SEED`).
- `tools/build.py SRC tools/seed.json OUT --target root|preview --version vN`
  - root: writes `hoop-ninja/index.html` (the live game).
  - preview: writes a full copy into `api/preview/` (own saves `hnpreview-*`, own offline cache, PREVIEW icon).
    It sits under `api/` because the live v1 `sw.js` ignores every address with `/api/` in it.
- `tools/heat_edits.py`: the changes Hoop Ninja has inside Heat Games (the house button, the shared offline helper). `build.py` applies them to the root target.
- `tools/pad_edits.py`: controller reach for the buttons that were touch-only (a yellow frame moved by the D-pad or stick, A taps it). `build.py` applies it after `heat_edits.py`.
- `tools/offline.js` (offline setup, status, update notice, offline check panel) goes into both copies. `tools/sw.template.js` is only for the preview.
- `tools/sw.heat.template.js` + `tools/build_sw.py`: Heat Games' own `sw.js`, which keeps every game.
- `tools/make_icons.html` draws the Heat Games and Lanternfall icons.

## A new Hoop Ninja release (only with Adem's yes: the kids play it)
1. `python3 tools/build.py SRC tools/seed.json hoop-ninja --target root --version v7 --intro hoop-ninja/intro.mp4` (a new number every time).
2. Raise `VERSION`, run `python3 tools/build_sw.py`, then `sh tests/run-all.sh`, then a pull request.
v6 is v5 plus `heat_edits.py`, applied to the built v5 page (the claude.ai source wasn't at hand).
v7 is v6 plus `pad_edits.py` (the controller reaches every button), applied to the built v6 page: `python3 tools/pad_edits.py hoop-ninja/index.html v7`.
