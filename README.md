# Hoop Ninja (offline copy)

A copy of the Hoop Ninja game (claude.ai artifact, v83 build) that installs on an iPad or iPhone home screen and plays with no internet.

- `sw.js` keeps every file on the device. Change `VERSION` in it whenever any file changes.
- `three.module.min.js` is three.js 0.170.0 (from npm), used instead of the cdnjs copy.
- `fonts/` holds the Lilita One font (from Google Fonts), used instead of the Google Fonts link.
- The intro movie is not included; the story cards play instead (`HN_NO_INTRO`).
- On a device's first launch it starts with the progress copied from the claude.ai version's saves; newer progress on the device always wins. Saves stay on the device only (no cloud sync in this copy).
