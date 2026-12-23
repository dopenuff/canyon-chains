# Countryside Glide (par 4, farm) — layout notes

Reworked Dec 23 to Daniel's concept picture and reference photos. Geometry and colliders live in
`environments/countryside-glide.js` (CG, in feet: x = right, y = forward from the tee). The art in
`cgScenery()` is placeholder at real-world sizes and can be replaced freely; keep each object on its anchor.

## Real sizes used
- Farm lane 10 ft wide, two wheel ruts 6 ft apart, grass middle (sources: TractorByNet gravel drive threads)
- Tractor (75 hp utility, e.g. Mahindra mPower 75): ~13.5 ft long, 17 ft with loader, 6.5 ft wide, 9 ft to the cab roof, rear tires ~4.8 ft (tractordata.com)
- Barn: gambrel 40 x 60 ft, 14 ft walls, 36 ft ridge (barnyard.com gambrel series sizes)
- Fence: 3-rail, ~4 ft, posts every 10 ft (dimensions.com)
- Oaks 60-90 ft tall, canopy 50-70 ft; farmhouse 40 x 30 ft, two storeys with a porch

## Layout
- Lane: S-bend (left past the barn, right past the tractor, left again), then carries on right to the farmhouse.
- Well/basket at (-10, 672), tucked back left of the lane's last turn; basket raised 1.3 m on the well roof.
- Tractor at (22, 425) on the grass right of the lane; 7 ft gap to the pasture fence.
- Row of four oaks from (8, 470) to (-42, 652) blocks the straight line and the line left of the tractor.
- Sunflower field edge angles away left from (-70, 120) to (-150, 690): OB. Pasture right of the fence: OB.
- Terrain: the lane dips through a hollow and over a low rise (~±8 ft); hills rise 20-40 ft on both sides.

## Throw tests (Dec 23, driver, from the drive landing spot (-20, 320))
- Assist Easy, crosshair ~10° right of the well, full hook through the gap: 7 of 8 land 29-44 ft from the well.
- Straight through the gap: out of bounds in the pasture or 73+ ft away.
- Left of the tractor: hits the first oak and stops ~190 ft short (raw), or ends 50-100 ft away (assisted).
- Tee drive at 85% power lands on the lane about 300 ft out.
