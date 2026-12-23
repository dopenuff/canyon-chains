# Countryside Glide: layout and test results (issue #4)

Course key `farm` ("Countryside Glide · par 4 · farm" in the menu; it replaced the old Sunflower Farm hole). Code: `environments/countryside-glide.js`.

- **Gameplay geometry and colliders** (Claude): the `CG` object (in feet, x = east, y = north from the tee), `cgOB`, `cgColliders`, `cgTrees`. Changing any of it needs a re-test.
- **Placeholder art** (ChatGPT/Codex): `cgScenery()`. Replace it freely and hang the models on `CG.anchors` (meters). The colliders don't read the art.

![top-down](countryside-glide-top-down.png)

## Final coordinates (feet)
| Item | Value |
|---|---|
| Tee / basket | (0, 0) / (85, 710); straight line 715 ft |
| Road centerline | (0,0) (-5,180) (-20,285) (-38,370) (-65,420) (-65,470) (-35,530) (10,590) (50,650) (85,710); 764 ft long, 24 ft wide + 6 ft shoulders |
| Tractor | center (0, 370), 11 W x 18 L x 11 H (solid box) |
| Pasture fence | x = 12 from y = -40 to 400, then east along y = 400 to x = 260; 4.4 ft high (solid) |
| Gap | 6.5 ft between the tractor's right side (x = 5.5) and the fence (x = 12) |
| Fencerow trees | x = 28 at y = 318 to 403 (every 17 ft), and y = 406 at x = 50 to 122; 34 ft tall, 30 ft canopy, foliage from about 7 ft up |
| Tree screen (inside the bend) | (-28,412) (-16,430) (-40,432); 34 ft tall, 28 ft canopy |
| Trees on the gap-to-green line | (48,540) (60,515); 34 ft tall, 30 ft canopy |
| Barn | center (-85, 30), 60 x 100 ft, 34 ft high (solid) |
| Sunflower field | x -260 to -95, y 100 to 550: out of bounds |
| Pasture | x 12 to 260, y -40 to 400: out of bounds |
| Property margin | more than 210 ft from the drive (and more than 120 ft from the well): out of bounds |
| Farmhouse / pickup | (130,740) 45 x 35 x 24 ft / (128,676) 7 x 17 x 6 ft (solid) |
| Wishing well | stone ring 5.4 ft across, 2.5 ft high; roof 7.5 ft square at 4.6 ft (solid). The basket stands 1.3 m (4.3 ft) up, so its chains sit above the roof. |

## Simulated throws (real engine physics, Easy assist unless noted; 10 throws each)
| Throw | Result |
|---|---|
| Tee, full driver up the left (normal) | lands around (-35, 385), 330-350 ft from the basket |
| Tee, 80% driver to the right (setup) | lands around (8, 320), 395-405 ft out; 1 of 10 rolled OB into the pasture |
| Setup spot, straight through the gap | 7 of 10 blocked by the trees past the gap, 3 of 10 about 85 ft away |
| Setup spot, small hook through the gap (bend 0.6) | 40-80 ft away; 1-2 of 10 hit the tractor or trees |
| Setup spot, full hook through the gap (bend 1.0) | 7 of 10 land 31-39 ft from the chains (birdie putt); 3 of 10 clip the tractor or trees |
| Setup spot, aimed at the basket over the fence | blocked by the fencerow, ends OB in the pasture |
| Setup spot, lofted high over the tractor (15, 25, 35 deg) | 15 deg: blocked (OB); 25 deg: about 270 ft short; 35 deg: 120-290 ft short |
| Normal landing, straight at the basket | stopped by the tree screen, about 240 ft left |
| Normal landing, up the drive (mid, half power) | (-65, 521), 241 ft left: approach, then putt (par 4) |
| Normal landing, right of the screen (pure physics) | about 177-207 ft left: approach, then putt |
| Putts at the raised basket (look up about 10 deg) | 20 ft 8/8, 35 ft 7/8, 50 ft 5-7/8; flat putts pass under the chains |

So par 4 is the normal route (drive, second up the drive or right of the screen, approach, putt) and birdie 3 is the risky route (80% setup, full hook through the gap, putt). Any miss in the gap costs a stroke or more.

## Limits
- A raised basket needs a lofted putt (look up about 10 deg). The putt assist allows for it.
- The pasture, field and margin OB have no stakes: the fence and the crop are the line. The OB check happens where the disc comes to rest.
- No wind was tested (the hole is calm).
