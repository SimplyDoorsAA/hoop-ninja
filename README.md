# Heat Games

One main page where you pick a game. Everything is saved on the device, so it all plays with no internet.

- `index.html` the main page. The list of games is near the top of its script (`GAMES`).
- `hoop-ninja/` Hoop Ninja (the offline copy of the claude.ai game, v83). How it is built: `tools/README.md`.
- `lanternfall/` Lanternfall, which began as a tab in the PoE 2 leveling companion. Design notes: `docs/LANTERNFALL_DESIGN.md`.
- `wickdelve/` Wickdelve, the 3D game that grew out of the Lanternfall 3D room test. Its own save: `wickdelve_save_v1`. `run.js` holds floors, levels, blessings and the save.
- `wickdelve2/` Wickdelve V2, a separate painted version with slow, heavy fights. Its own save: `wickdelve2_save_v1`. Its own offline helper (`wickdelve2/sw.js`, written by `python3 tools/build_sw_wickdelve2.py`), so its 39 MB never hold up the other games. It saves itself the first time it is opened.
- `wren/` Stay Down, Wren, built elsewhere and put here whole: never edit it by hand. Its own save: `staydownwrenlook_save_v1`. `wren/steam.js` is made from `wickdelve2/steam.js`. Its own offline helper (`wren/sw.js`, written by `python3 tools/build_sw_wren.py`), like Wickdelve V2.
- `nrftw-guide/` Wicked Guide, an unofficial guide to No Rest for the Wicked (not a game). `data.js` is the words, `routes.js` the directions for each step, `atlas.js` the positions on the island, `builds.js` the gear plans. `guide.js` is the core, `map.js` the maps, `gear.js` gear and bosses, `play.js` Play mode, seals and the controller. The paintings are made by `tools/guide-art/*.py`. Its save (ticks, notes, build, stats, practice scores) is `nrftwguide_v1`. `more.js` and `more.css` draw the 100% walkthrough, the 24 classes and the paintings from `hundred.js` and `classes.js`. `marks.js` holds the small map marks: it is derived from [seroperson/nrftw-interactive-map](https://github.com/seroperson/nrftw-interactive-map) and stays under the GPL-2.0 licence. Ids of extras, traits and marks are kept in `tests/guide-extras.json` and only ever grow. `me.js`, `town.js`, `me.css` and `me-data.js` are My character: points, what to look for, crafting, rebuilding Sacrament and the Crucible helper. Characters are saved in `heroes`, `hero` and `run` in the same save. Town ids are kept in `tests/guide-town.json`.
  Never change or reuse a step id in `data.js`: ticks are saved under it. After a game patch, update `meta` and the `sure` marks. Tests: `tests/guidetest.mjs`, and `tests/guidebrowser.mjs` by hand.
- `sw.js` the one offline helper for every game. **Never edit it by hand**: run `python3 tools/build_sw.py` after any change.
- `VERSION` the number shown under "For grown-ups". Raise it for each release.
- `api/preview/` the older Hoop Ninja test copy, with its own saves.

## Add a game
1. Put it in its own folder with its own `index.html`. Use only addresses inside the folder, and save keys that start with the game's name.
2. In its page, register the shared helper: `navigator.serviceWorker.register('../sw.js', { scope: '../' })`.
3. Add one entry to `GAMES` in `index.html` and a picture in `art/`, add the folder to `PARTS` in `tools/build_sw.py`, then run it.

## Saves
Saves stay on the device, in the browser's storage: `hoopninja-*`, `lanternfall_*`, `wickdelve_*`, `wickdelve2_*`, `staydownwrenlook_*` and `nrftwguide_*`. All pages on this site share it, so the games also see saves made at the old
Hoop Ninja address or in the leveling app, but only inside the same browser or the same Home Screen icon. Each Home Screen icon has its own storage.
All five games and the guide move between icons in one file: "For grown-ups" on the main page (`move.js`, tested by `tests/movetest.mjs`). Loading never replaces a game that already has a player.
Hoop Ninja also moves by its own backup file (`hoop-ninja/#check`, which merges ninjas), Lanternfall by save code (`lanternfall/#move`).
An iPad keeps a Home Screen icon's picture and name from the day it was added. A new look needs a new icon, and the file carries the saves over.

## Controller
All five games and the main page play with a game controller, menus included. Hoop Ninja: `tools/pad_edits.py`. Lanternfall: `menuPadTick` and `readPad` in `lanternfall.js`. Wickdelve: `gamepad.js`.
Checked with a pretend controller in Chrome: `PW_DIR=folder/ node tests/padgames.mjs` (Hoop Ninja, Lanternfall) and `tests/padhome.mjs` (main page).
Not possible from a controller (browser rules): typing a save code, picking a backup file, copying to the clipboard.
`controller-test/` shows what a controller sends to a web page, for ones that act as a keyboard and mouse (the 2026 Steam Controller). No game links to it and `sw.js` leaves it out. Test: `node tests/controllertest.mjs`.

## Tests
`sh tests/run-all.sh`. The browser tests (`tests/webkit/e2e.py`) use WebKitGTK, the same engine family as iPad Safari.

## Release and undo
- Merge to `main`; GitHub Pages publishes it. Devices update the next time they open Heat Games online.
- Undo: revert the merge, raise `VERSION`, run `tools/build_sw.py`, push.
- The site before Heat Games was commit `89aa543` (Hoop Ninja v5 in the main folder). It works at the same address or a renamed one. To go all the way back, put those files
  back with a new `VERSION` in that `sw.js`, so devices notice.
