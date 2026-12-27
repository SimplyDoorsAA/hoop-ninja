# Sculpted guardians: shapes and the fitting step

`glb/NAME.glb` is one guardian: one mesh, about 60,000 triangles, one painted picture with relief and roughness (2048 px). It stands upright with y up and looks along +z. Not fitted to any joints yet. This folder is a workbench, not a part of the game: do not ship it.

## Fit one

Needs python3 with numpy, scipy and Pillow, plus node and cwebp.

1. Write `kit/cfg/NAME.py` (the examples there are fitted monsters):
   - `HEIGHT` metres from the lowest to the highest point. `FLOOR` where the lowest point goes (0 = the ground). `AHEAD` moves it forward. `BIG` scales everything at the end.
   - `PIV` joint name -> [x, y, z] in metres. Its left (our right when it faces us) is +x.
   - `STICKS` joint name -> [(from, to, thickness)]: a rough bone. The skin near a stick follows that joint; the distance is walked inside the body, so an arm beside a belly does not pull on it.
   - `EYES`, `EYER`: where eyes may burn, and how near. `MID`, `WIDE`: middle and reach, for culling.
   - `SHARP` (5): higher = shorter bends. `SMOOTH` (6): higher = softer. `CUBE` (.022): measuring step in metres.
   - `after(c)` (optional) may change `c.F` (points x joints, columns in `c.ix`), `c.P`, `c.I`; `c.vc` is each point's painted colour. Use it for jaws, hanging cloth, or to pin a plate to one joint.
2. `bash kit/fit.sh NAME` -> `out/NAME/` with `body.bin` and three pictures. Copy that folder to `wickdelve/NAME/`.
3. For fewer triangles in the game, slim the GLB first (30,000 to 35,000 near is what the monsters use; a body may have at most 65,535 points).

## In the game

- `skins.js`: add `sculpted({ dir: 'NAME', name: '...', tint, metal, soft, home, glow, seek })`.
- The guardian's class gets `fit(H, body)`: `strip(this)`, `place()` each joint from `H.piv`, then `wear(this, body, joints, eyeColour)`. See `Mudling.fit` in `monsters2.js`.
- `soft` gives half-turning helper joints for hips and shoulders: `clavL: ['trunk', 'armL', 0.3]`.
- `turn: { jaw: -0.24 }` if the mouth was sculpted open by that many radians.

## What went wrong before, so you need not find out

- Where cloth lies against a leg, give each its own joint in `after`, or the cloth stretches with the leg.
- Things held away from the body (lamps, plates, pouches) want exactly one joint: set the row of `c.F` to 0 and that joint to 1.
- Look at it from behind and from above with the arms raised. Weights that look right from the front often tear there.

Original shapes, made with AssetFurnace (Apache License 2.0) and Pixal3D (MIT). Built with DINOv3.

## Here so far

| File | Guardian | Notes for fitting |
|---|---|---|
| `glb/mother-mire.glb` | Mother Mire | Mouth sculpted wide open: turn the jaw shut with `turn: { jaw: ... }`. Arms hang free of the belly. The ragged skirt hangs in front of and behind the thighs: keep it on the hips. Three glowing eyes. |
| `glb/warden.glb` | Warden | Second version: a real skull with burning eyes in the cage; the body's points have not moved, but the pictures were laid out again, so take the new file whole. Cage, dome and skull belong to the head joint. Flames in the cage are yours to add. Robe to the ground: no legs under it, only boot tips. The gold strip in front hangs free of the robe. |
| `glb/dimkeeper.glb` | Dimkeeper | Hood, horns and skull go with the head joint. Hands hang clear of the robe; torn sleeves follow the forearms. Robe to the ground, no legs under it. Mouth is shut. Two red eyes deep in the sockets. |
| `glb/pilgrim.glb` | Pilgrim | Hands are pressed together in prayer in the sculpt: the palms touch, so the two arms should move as one, or split the palms along x = 0 before opening them. Wide sleeves hang from the forearms. The stone slab roped to the back goes with the chest. Mouth is open but the jaw is part of the head. Robe to the ground, no legs under it. Eyes are dark: a glow is yours to add. |
| `glb/bellwright.glb` | Bellwright | One solid bell with the face in it: bell, horns, loop on top and face move as one, there is no head joint and no legs. The arms stand well clear: shoulder at about y 0.12, elbow at the gap between the plates, wrist above the hand. The fingertips hang a little below the rim, so set the floor by the rim, not by the lowest point. The mouth is a real hollow: a red light in it is yours to add. Eyes burn in the paint. |
| `glb/bellows.glb` | Bellows | One ball of a body with the face, horns, brass bands and iron spout all on it: no head joint and no arms. Only the two short legs move, and they join the belly at about y -0.25. The mouth is a deep, painted hollow; the spout is hollow at its end, so fire can come from either. To breathe, swell the points behind the brass collar and leave the face, horns and spout alone. |
| `glb/astronomer.glb` | Astronomer | The big ring behind the head touches the back of the skull: move ring and head together, or keep the head almost still. Hands lie one over the other in front of the belly and touch, so move both arms as one or cut between them. Wide sleeves hang from the forearms. Robe to the ground, only boot tips under it. The horns came out branched, like small antlers, unlike the picture. The dark eye in the forehead is a good place for a light. |
| `glb/threadwright.glb` | Threadwright | Four insect arms: the upper pair from the shoulders, bent forward at the elbow with a long claw; the lower pair from the waist at about y 0.09. All four stand clear of the body. No legs: the body is one wrapped cocoon that hangs or floats, so sway it along its length. The skull turns on the neck; mouth shut. The chest and hips were flattened on purpose into a plain cocoon: please keep them so. |
| `glb/eel.glb` | Eel | Only the neck and head: the neck is cut off flat and open at the bottom (y -0.427), so keep that under the water or floor. Bend it with three or four joints along the S of the neck plus one for the head. The mouth is a real opening with teeth on both jaws, so the lower jaw can have a joint of its own at about the back corner of the mouth. The skin is glossy on purpose; raise the roughness if it glares in your light. The broken spears and hooks ride on the neck. |
| `glb/tide.glb` | Tide | The biggest one. Crowned head and beard on the head joint; the beard lies on the breastplate, so turn the head only a little. Arms and big hands stand well clear. The rack of bones and hanging chains on the back goes with the chest. No legs: from the hips down it is torn cloth running into a base of dark water with drowned people, which should stay still on the floor while he leans from the hips. The ribs glow in the paint, a light behind them is yours to add. The thin edge of the water is flat: sink it slightly into the ground. |

## Camp people and weapons

People are about 30,000 triangles, weapons about 6,000. All stand upright with y up and look along +z; sizes are the sculptor's, not metres.

| File | Who or what | Notes for fitting |
|---|---|---|
| `glb/brannoch.glb` | Brannoch | Smith. Arms hang a little away from the body, hands open. The braid hangs free in front of the apron: give it to the head or its own joint. The apron is a thin sheet in front of the legs. The sides of the beard were painted by hand. |
| `glb/odda.glb` | Odda | Healer. The robe is hollow and open at the hem, with shoes and short legs inside. Long hair lies on the shoulders in front: share it between head and chest. The shawl fringe, the rope end and the charms hang free. The eyes are pale on purpose (she is blind). |
| `glb/quill.glb` | Quill | Peddler. The long coat is a thin sheet, open in front and split at the back: its lower part needs joints of its own or some share of the legs. The scarf ends lie on the vest. Hat and ponytail go with the head. Face and hair touched up by hand; a tiny pale fleck is left behind the left ear, under the collar. |
| `glb/wren-sword.glb` | Wren's sword | Point up, flat faces front and back (+z and -z), thin along z. Hold it at about y -0.29 (grip from -0.20 to -0.37). |
| `glb/wren-axe.glb` | Wren's axe | Head up, blade towards +x, thin along z. The flame is a real hole in the blade. Hold it at about y -0.23 (leather wrap from -0.13 to -0.33). |
| `glb/sorrel-sword.glb` | Sorrel's sword | Point up, sharp edge towards -x, thin along z. Hold it at about y -0.31 (red grip from -0.23 to -0.38). |
| `glb/sorrel-axe.glb` | Sorrel's axe | Head up, blade towards -x (Wren's points to +x), thin along z. The flame is a real hole in the blade. Hold it at about y -0.22 (red wrap from -0.08 to -0.36). |
| `glb/wren-rod.glb` | Wren's rod | Lantern up. The cage is open and the amber crystal sits inside it at about y 0.32: a good place for a glow. Hold it at about y -0.12 (leather wrap from -0.01 to -0.22). |
| `glb/sorrel-rod.glb` | Sorrel's rod | Crystal up, held in open claws at about y 0.37: a good place for a glow. Hold it at about y -0.04 (red wrap from 0.05 to -0.12). |
| `glb/sorrel-bow.glb` | Sorrel's bow | Upright, the string side towards +x, no string on purpose. Hold it at y 0. The string can run between about (0.09, 0.40, 0) and (0.09, -0.40, 0). |
| `glb/wren-bow.glb` | Wren's bow | Upright, the string side towards +x, no string on purpose. Hold it at y 0 (leather wrap from -0.05 to 0.05). The string can run between about (0.11, 0.38, 0) and (0.11, -0.38, 0). The hanging teeth can swing. Two small cloth sleeves were added inside to close slits. |
