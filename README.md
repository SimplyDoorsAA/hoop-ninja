# Hoop Ninja (offline copy)

A copy of the Hoop Ninja game (claude.ai artifact, v83 build) that installs on an iPad or iPhone home screen and plays with no internet.

- `sw.js` keeps every file on the device. It is built by `tools/build.py`; every release gets a new `VERSION`.
- `three.module.min.js` is three.js 0.170.0 (from npm), used instead of the cdnjs copy.
- `fonts/` holds the Lilita One font (from Google Fonts), used instead of the Google Fonts link.
- The intro movie (intro.mp4) is saved after the game files; if it can't download, the game still works and skips it.
- On a device's first launch it starts with the progress copied from the claude.ai version's saves; newer progress on the device always wins. Saves stay on the device only (no cloud sync in this copy).
- v2: the save badge reads "✓ SAVED HERE · PLAYS OFFLINE" once everything is on the device; tap it on the GROWN-UPS screen (or open the link with `#check`) for the Offline check. A missing file is downloaded again automatically when online.
- v3: every chapter can be picked on CHAPTERS; Offline check has "Backup of all ninjas" (save or load a backup file).
- v4: the intro movie is back and plays offline.
- `api/preview/` is a test copy with its own saves. How it's built and tested: `tools/README.md`.
