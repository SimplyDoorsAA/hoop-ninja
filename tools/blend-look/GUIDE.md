# The blend: grim world, wax where the sun broke

Chosen January 1, 2027, for the jam copy only. Open the game with `?style=blend`. Without it the game must look exactly as before.

## The one rule
The world is grim and real: mud, rain, stone, blood, dead grass. Wax is the thing that has gone wrong in it. Wax and candlelight appear **only where a piece of the broken sun has touched**: bosses and their ground, key doors, travel points, roadside splinters, the menus. The nearer you are, the more of it there is. If a place has no reason to be touched, it gets no wax.

## Joining it in
1. `js/look.js` and `js/waxen.js` are new. Copy them, `fonts/` and `assets/tex-grim/` across.
2. The other files carry small edits. Compare `git diff main -- wickdelve2/js` on this branch and repeat each one by hand, do not copy the whole file over a newer one. `paint.js`, `scene.js`, `view.js`, `fx.js`, `clutter.js`, `ui.js`, `main.js`, `places/harrow.js`.
3. `style.css`: everything from "the blend's own look" to the end, plus the font lines beside it.
4. To make it the only look, have `LOOK` in `look.js` return `'blend'` and replace every `location.search.includes('style=blend')` with `LOOK === 'blend'`.
5. Ignore or delete anything for `wax`, `grim` and `cut` in `look.js` (and the `style=cut` line in `foes.js`). They are older tests.
6. `restyle()` swaps exact pieces of shader text in `paint.js`. If that text has changed, the game stops with "look: no ..." and the missing piece. That is on purpose: fix the match, do not remove the check.
7. `sw.js` (the offline list) was not rebuilt. Run `tools/build_sw_wickdelve2.py` if the copy uses it. A packed build must include `tex-grim` and `fonts`.

## Where wax goes
`touched(W)` in `waxen.js`, one block per land: `waxAt(x, z, radius, strength)`, at most 6 per land (`waxClear()` runs first). `dead(scene, x, z, yaw, KNEEL or REACH)` is a person turned to wax. `put(x, z, r, h, seed)` is a candle. Each cluster gets one entry in `lights`.
- The wax people and candles have **no collision yet**: add it, or keep them off the walking lines.
- Crown flames come from `Foe.prototype.draw` for ghoul, rot, stalker and warden. Add other walking dead to that list. Animals and ice things should not have one.

## Colours
| Use | Value |
|---|---|
| Wax in the world (linear) | 0.235, 0.205, 0.155 |
| Flame | #ffa04a to #ffb060 |
| Sun and sky | #c8d2d2, sky #66737a, ground bounce #2a2620, fog #14181a |
| Hall light | #d9c4a4 |
| Menu page | #cdb98f |
| Ink on a page | #2b1b12, headings #3a1710 |
| Seal and selected | #8f1f14 |
| Empty slot | #2a1e16 |

No teal, no blue gloom. No gold hairlines, diamond marks or small capitals in menus.

## Menus and the candle
- Fonts: Grenze Gotisch for headings, Grenze for text. SIL Open Font License, the licence files are in `fonts/` and must ship with them.
- Pages are poured tallow with dark ink. A red wax seal marks the item's tier.
- `hud()` in `waxen.js` builds `#cand`. It only watches the old bars and copies their values: `--hp` health, `--hq` health just lost, `--st` stamina, `--fo` focus. The old bars stay in the page, hidden. Under 30 percent it gets the class `low`.
- Boss bar: a stick of tallow burning down from the right.
- Checked: fight screen, boss bar, bag. **Not checked:** Wren, skills, journal, map, options, shop, title and death screens.

## Keeping fighters readable
- Every walking dead carries a flame in its crown. It gutters when staggered and goes out at death.
- `EDGE(k)` in `look.js` is a cold edge light on fighters only, 0.85 for bodies and 0.55 for cloth and weapons. Wax does not get it.
- Roads are paler than the verge, so Wren's dark legs stand out.

## What each land needs
| Land | State |
|---|---|
| Harrow Stair | Built here: road splinter, hall door, hall, travel point |
| Withered Orchard | Ground works untouched. Place wax, and give the travel point and boss their ground |
| Mournwall | Ground works untouched. Same |
| Hoarfrost Barrens | Real work: plain blue ice people become frosted wax or real bodies, floor loses its strong blue, ice gets texture |
| Moorgate, Last Shore | Not looked at yet |

## Speed
Measured without a graphics chip, so only the ratio counts: the blend takes about 27 percent longer per frame than today's look.
Turn down in this order:
1. Edge smoothing: `samples` on the scene target in `paint.js` (2 now, 0 is off). `&aa=0` in the address turns it off for a test.
2. Fewer grass clumps: `GRASS.blend` in `look.js`, first number.
3. Rock detail: the second number in `rock(s, 6)` and `rock(s, 4)` in `scene.js`.
4. Surface pictures: `tex-grim` is 8.5 MB against 3.3 MB for `tex`.
Real iPad, iPhone and laptop: not tested.

## Made against the live version
Everything was made on repo commit 63fedc5, the live Wickdelve V2 of January 1, 2027, 14:06 UTC. None of the Mac's newer jam files were seen: five lands, new set fights, story lines and newer figures may need their own fixes.

## AI tools used, for the jam form
- Claude Opus 5.6 in Claude Code: all code, shaders, lighting, menus, wax shapes, candles, flames. Cobble, masonry and slate pictures are made by `tex.py`.
- Gemini: the surface pictures `tex.py` starts from (earth, moss, rock, bark, wood), already in this repo, and the concept pictures behind the figures.
- AssetFurnace with Pixal3D: the sculpted figures. No new figure was made for this look.
- Not AI: three.js, Grenze and Grenze Gotisch.

## Test pictures
`node fight.mjs blend`, `boss.mjs blend`, `bag.mjs blend`, `land.mjs blend orchard`, `speed.mjs blend`. They need Playwright; fix its path at the top of `lib.mjs`.
