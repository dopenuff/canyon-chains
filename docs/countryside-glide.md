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
