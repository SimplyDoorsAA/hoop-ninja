# The blend: grim world, wax where the sun broke

Chosen January 1, 2027, for the jam copy only. Open the game with `?style=blend`. Without it the game must look exactly as before.

## Where this stands (January 1, 2027, 17:40 UTC)
Work on this branch has stopped here. It goes on in the game's new project. The jam copy on the Mac has its own collision and clothing fixes: where both have one, keep the better one, never both.

**Done and looked at**
- The look itself in Harrow Stair: road fight, boss hall, bag, boss bar, phone size (874 x 402, before the last changes).
- Wax at the boss's ground and the crook in Withered Orchard, Hoarfrost, Mournwall and Last Shore, and at Moorgate's crook.
- Wax people and candles are solid. `clip.mjs` finds no overlap in any of these lands, and 168 test walks into the wax in Harrow Stair all stopped at its edge.
- Wren beside, in front of and behind the Wick Warden; one ordinary exchange with a ghoul, close up.
- Speed on a computer without a graphics chip: about level with the older look.

**Not checked**
- A real iPad, iPhone or laptop. Speed there is unknown.
- Clipping while rolling, blocking, being hit, dying and climbing; every armour, weapon and shield except the first sword and coat; boss weapons swung near walls, pillars and wax.
- Any whole boss fight in this look, and every boss except the Wick Warden.
- Wren, skills, journal, map, options, shop, talking, title and death screens.
- The jam copy's own set fights against where `spread()` puts wax.
- The offline file list and the packed build.

**Hoarfrost Barrens still needs**
1. The blue ice people are smooth, plain shapes. Use the real posed bodies, as `dead()` does, as frosted wax: pale, with rime on the shoulders, and only a few still burning.
2. The ice is a strong teal blue, the one colour this look avoids. Take it to grey, nearly black ice with white cracks.
3. Blocks, planks and boats look bare next to the new ground. Give them the `tex-grim` pictures and the worn shapes (`weather()`, `hewn()`).
4. Then check it again with `land.mjs blend frost`, `bosses.mjs frost` and `clip.mjs frost`.

The Last Shore's boss, the Gloam Tide, still glows teal too.

## The one rule
The world is grim and real: mud, rain, stone, blood, dead grass. Wax is the thing that has gone wrong in it. Wax and candlelight appear **only where a piece of the broken sun has touched**: bosses and their ground, key doors, travel points, roadside splinters, the menus. The nearer you are, the more of it there is. If a place has no reason to be touched, it gets no wax.

## Joining it in
1. `js/look.js`, `js/waxen.js` and `js/seen.js` are new. Copy them, `fonts/` and `assets/tex-grim/` across.
2. The other files carry small edits. Compare `git diff main -- wickdelve2/js` on this branch and repeat each one by hand, do not copy the whole file over a newer one. `paint.js`, `scene.js`, `view.js`, `fx.js`, `clutter.js`, `ui.js`, `main.js`, `places/harrow.js`, `places/shore.js`.
3. `style.css`: everything from "the blend's own look" to the end, plus the font lines beside it.
4. To make it the only look, have `LOOK` in `look.js` return `'blend'` and replace every `location.search.includes('style=blend')` with `LOOK === 'blend'`.
5. Ignore or delete anything for `wax`, `grim` and `cut` in `look.js` (and the `style=cut` line in `foes.js`). They are older tests.
6. `restyle()` swaps exact pieces of shader text in `paint.js`. If that text has changed, the game stops with "look: no ..." and the missing piece. That is on purpose: fix the match, do not remove the check.
7. `sw.js` (the offline list) was not rebuilt. Run `tools/build_sw_wickdelve2.py` if the copy uses it. A packed build must include `tex-grim` and `fonts`.

## Where wax goes
`touched(W)` in `waxen.js`, one block per land: `waxAt(x, z, radius, strength)`, at most 6 per land (`waxClear()` runs first). `dead(scene, x, z, yaw, KNEEL or REACH)` is a person turned to wax. `put(x, z, r, h, seed)` is a candle. Each cluster gets one entry in `lights`.
- **All of it is solid.** `dead()` measures its ring from the posed body, `put()` from the candle's foot. Both go into `rounds` in `land.js` with the tag `wax`, so nobody walks through them. Do not add a second ring by hand.
- `spread()` dresses every land that has no block of its own: wax at the crook, wax under the boss, seven wax people with two candles each at the edge of his ground. `room()` lets one stand only where the ground is firm and level, clear of everything solid, off the path, and away from chests and people. It reads `rounds`, `walls`, `spots` and `P.paths`, so moved scenery is handled by itself. It knows nothing about set fights that are not in `P.foes`: check those by eye.
- After any move run `node clip.mjs <land>`. The first number in the brackets is the gap in metres to the nearest solid thing, and it must not be below 0.
- Grass and litter vanish whole where wax has run over them (`BURY` in `look.js`). Litter needs `buried: true` in its `paint()`. Things wax must never cover take `dry: true`.
- Crown flames come from `Foe.prototype.draw` for ghoul, rot, stalker, warden, hewer, drowned and wader. Add other walking dead to that list. Animals and ice things should not have one.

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
- `seen.js`: one thin cold line round Wren, faint in the open, stronger near an enemy, strongest near a boss. If something hides him, a dim shape of him shows through it. It works from the picture's alpha channel (1 is Wren, 0 is the world), so nothing else may write alpha 1 in the scene pass.
- Wren's cloth counts as 8.5 cm nearer the eye than it is (`look.js`, `project_vertex`), so knees and hips no longer poke through the coat.
- Roads are paler than the verge, so Wren's dark legs stand out.

## What each land needs
| Land | State |
|---|---|
| Harrow Stair | Dressed by hand: road splinter, hall door, hall, travel point. The choir stands along the walls, so the fighting floor is clear |
| Moorgate | Works. Wax at the crook only, no boss |
| Withered Orchard | Works with `spread()`. Could use one sun splinter of its own |
| Mournwall | Works with `spread()` |
| Last Shore | Works with `spread()`. The black circle now lies on the sand; before, sand came up through it. That one change also shows without `?style=blend` |
| Hoarfrost Barrens | Boss ground works. Still to do: the plain blue ice people, and the strong blue of the ice |

## Speed
Measured without a graphics chip, so only the ratio counts: the blend now takes about as long per frame as today's look (within about 10 percent either way between runs). Before, it was 27 percent slower.
Edges are smoothed on the finished picture (`smoothed()` in `paint.js`). `&aa=2` in the address turns on the older, dearer way for comparing. Chips like the iPad's may do that one cheaply, so try both on the real device.
Turn down in this order:
1. Fewer grass clumps: `GRASS.blend` in `look.js`, first number.
2. Rock detail: the second number in `rock(s, 6)` and `rock(s, 4)` in `scene.js`.
3. Wax people per land: the 7 in `spread()`. Each is a full figure.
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
`node fight.mjs blend`, `boss.mjs blend`, `bag.mjs blend`, `land.mjs blend orchard`, `bosses.mjs shore`, `press.mjs new` (Wren against the boss), `strip.mjs` (close-ups of one exchange), `clip.mjs shore`, `speed.mjs blend`. They need Playwright; fix its path at the top of `lib.mjs`.
