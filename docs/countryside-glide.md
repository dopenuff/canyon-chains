# Countryside Glide (par 4, farm) — layout notes

Reworked Dec 23 to Daniel's first-person picture: the picture is the SECOND throw's view. Geometry and colliders live in
`environments/countryside-glide.js` (CG, in feet: x = right, y = forward from the picture spot). The art in
`cgScenery()` is placeholder at real-world sizes and can be replaced freely; keep each object on its anchor.

## How it plays
1. Tee at (0, -300). An 85% drive up the lane lands at the picture spot (0, 0), beside the barn.
2. Second throw: the tractor sits on the lane ~60 ft ahead facing you; a thick stand of trees right behind it hides
   the basket. The payoff line goes right of the tractor and the trees (between them and the lantern fence) and
   hooks back left. Straight shots end up far right near the farmhouse.
3. Finishing throw: round the tree line; the sunflower field (OB) comes into view left of the wishing well at (-12, 415).

## Real sizes used
- Farm lane 10 ft wide, two wheel ruts 6 ft apart, grass middle
- Tractor (75 hp utility): ~17 ft with loader, 6.5 ft wide, 9 ft to the cab roof, rear tires ~4.8 ft
- Barn: gambrel 40 x 60 ft, 14 ft walls, 36 ft ridge; 3-rail fence ~4 ft, posts every 10 ft, lanterns every 30 ft
- Shade trees 40-60 ft; farmhouse 44 x 32 ft on a knoll

## Throw tests (Dec 23, driver)
- Drive, assisted 85%: lands within ~15 ft of the picture spot.
- Second throw, raw full hook aimed ~19 deg right: lands ~71 ft from the well; straight throws 111-170 ft; aiming at
  the trees hits them. Assisted (Easy) hooks: mostly 45-75 ft; straight 65-135 ft.
- Note: a disc is 15-20 ft up when it passes the tractor, so it is the tree stand right behind the tractor that blocks
  the straight line, not the tractor itself.

## v30 (Dec 23): second-throw view rebuilt against Daniel's picture
- Camera for this hole only: 50° across (was 82°), set a little higher behind the player (H.cam, H.camHalf). The barn sits at the left edge; turn left to see it fill the screen.
- Tractor 44 ft ahead on the lane (about 2x a 6 ft person); the lane bends left past the barn, then right behind the tractor; the fence and lanterns hug its right side; a leafy understory under the 56 ft trees.
- Throws from the picture spot: straight throws hit the trees (~300 ft left) or end right of them (~97 ft); hooks thrown right of the tractor that curl left end 33-80 ft from the well. The drive from the tee still lands at the spot.

## v31 (Dec 23): second pass against the whole picture
- Tractor parked on the lane 50 ft ahead. The lane bends left past the barn, then curls right behind the tractor. The yard in front of the barn widens to 32 ft, and the fence follows the lane's right edge.
- Camera 5 m up, 5 m back, tilted about 10° down, 58° across. Brighter sunset light for this hole (H.sunI, H.hemiI, H.exposure in lighting.js).
- Farmhouse and pickup moved back so they stop catching hooks.
- Throws from the spot: straight throws hit the trees (~300 ft left) or end ~96 ft out; hooks right of the tractor finish 36-76 ft from the well.
