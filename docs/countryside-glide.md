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

## v32 (Dec 23): rebuilt to the first Cascade Falls' scale

- Plot: 4 acres across by 6 long (835 x 1,250 ft); out of bounds outside it and in the pasture.
- Camera like the first Cascade Falls: 5.5 m behind, 2.9 m up, looking 40 m ahead; 58 deg across in landscape gives the same pixels per degree as its portrait view.
- Trees 36 to 59 ft, canopy about half as wide, 3 rows behind each fence (20, 42, 64 ft) with bushes between; everything left of the road outside the barn yard, house yard and garden is woods, so each bend hides the next and corners can't be cut.
- Tractor at (30, 312), about 2x a person; disc drawn at its real 8.4 in (H.discTrue).
- Tests from the drive spot (15, 250): straight at the tractor hits it or the low tree behind it; right of it (heading 17-19, slight right hook, 70-75% power) reaches the right bend about 300 ft out; a hard hook left of the tractor clips the inside woods (a short layup left works). Third throw from (112, 530): heading -8 to -15 with a left hook reaches 165-215 ft from the well.

## v33 (Dec 23): par, left hook, barn, light

- Well moved to the end of the last curl (-70, 672), the sunflower patch right behind it from the farmhouse (-118, 640); road ends at the well.
- Woods are solid below the crowns (T.cyl in js/world.js: branches from 4 ft up, as wide as the crown), denser (21 ft grid); a disc lying under a tree can be thrown out. Bush and fence colliders are 3-3.5 ft so a disc behind them can be thrown over.
- Inside of the S past the tractor's left is open (x -25..50, y 432..518), so a very good hook left of the tractor can curl into the bend.
- Full-round test bot (greedy, Easy assist, 6 rounds): 4, 4, 6, 6, 6, 6. Rounds that took the road (drive to the pad, second throw to the right bend about 190 ft out, third to the well) made par 4; second throws short into the inside corner cost 1-2 extra.
- Barn: board texture, white trim, windows, hayloft door. Far hazy hills. Leaves darker and bloom threshold .9 (H.bloomT) so sunlit leaves don't glow.

## v36 (Dec 24): hills and a stronger first bend
- Daniel: "If this course had hills, and more of a curve on the road it actually might be ok."
- The road now rises and falls (CG.profile): down past the barn, a dip at the tractor, a crest after it that hides the right bend, then down into the hollow at the well. Banks climb away from the road on both sides, plus rolling hills (CG.hills). The tractor pad and the gap right of it stay level (cgSoftBox) so the 2R line still works.
- The first bend past the barn is pushed out about 15 ft; the barn apron follows it. Barn roof panels fixed.
- Tests: drive heading 4-8 at 80-90% lands by the tractor; 2R from (22,270) heading 16-20 at 75% with a slight right hook reaches the bend 3-10 ft off the road centre, about 210 ft out; the third at about 55% lands 25-35 ft from the well.
- Look: thin soft beacon (H.beaconThin), terrain specular cut (tint.spec) so the grass no longer washes out facing the sun.

## v37 (Dec 24): sharper S on every bend
- Tractor bend about 17 ft further left, right bend about 25 ft further right, last curl tightened. Tractor moved to (44,318) to stay on the dirt about 30 ft from the right fence; the open gap inside the S and the level corridor shifted with the road.
- Tests: drive heading 6-9 at 80-90% lands by the tractor (4-64, 310-360); right of the tractor (36,272) heading 18-22 at 70-80% with a slight right hook reaches the far side of the right bend, 213-239 ft out; left of the tractor needs a hard hook and ends at the start of the right bend, about 245 ft out; the third from the bend at 50-60% lands 2-34 ft from the well.

## v38 (Dec 24): aim, false hits, par 5
- Daniel: the crosshair is the aim; the hole should be a par 5; discs hit things they clearly miss.
- Aim (js/assist.js): a throw graded poor still gets no help with distance, but it now leaves down the crosshair with the disc's own turn and fade taken out, and a straight-ish swing flies straight. Assisted misses are mostly long or short (side scatter cut to a quarter). Test from the bend, 72 throws: straight throws land 0-6 ft off the crosshair line at about 200 ft.
- Hits (js/world.js, js/core.js): woods trees grab the disc only within 85% of the crown from a third of the height up, and within half the crown below it; DISC_R is a real 8.3 in disc (0.105 m). The tractor still stops a throw straight at it; cutting the inside of the S still ends in the woods.
- Basket on the ground beside the well (wellAt), no raised basket; the green is levelled to the ground's own height (it was a 3 m pit that hid the basket from the approach). Par 5.
