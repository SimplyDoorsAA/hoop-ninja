# How the offline Hoop Ninja is built

- Source: the claude.ai artifact's `index.html` (slug 6446e5c1-4f88-4c01-a4d3-e553e04acf7e). v83 = sha256 63b75967...
- `tools/seed.json`: the progress a brand-new device starts with (the ADEM ninja, Dec 19 2026).
- `tools/build.py SRC tools/seed.json OUT --target root|preview --version vN`
  - root: writes `index.html`, `sw.js`, `manifest.webmanifest` into the repo root (the live game).
  - preview: writes a full copy into `api/preview/` (own saves `hnpreview-*`, own offline cache, PREVIEW icon).
    It sits under `api/` because the live v1 `sw.js` ignores every address with `/api/` in it.
- `tools/offline.js` (offline setup, status, update notice, offline check panel) and `tools/sw.template.js` go into both.

## Tests (run all with `sh tests/run-all.sh`)
- `tests/syntax.sh DIR` every script parses. `tests/swtest.mjs` offline behaviour of a built sw.js.
- `tests/storetest.mjs ROOT PREVIEW` saves: root keys unchanged, preview never writes the real saves.
- `tests/livesw-skip.mjs sw.js` the live v1 sw.js leaves the preview alone. `tests/root-unchanged.sh` blocks pushes that change live files.

## Promote the preview to the live game (only with Adem's yes, and not while anyone is relying on the old copy offline)
1. `python3 tools/build.py SRC tools/seed.json . --target root --version v2` (a NEW version number every time).
2. Run the tests, commit, push. Devices update the next time they open the game online and show "Hoop Ninja got an update".
3. To undo: `git revert` the promote commit and push with the next version number (v3), so devices fetch the old files again.
