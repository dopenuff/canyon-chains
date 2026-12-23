# Canyon Chains

Phone/web preview of the disc golf game. Live test page: https://dopenuff.github.io/canyon-chains/

## Who owns which files

Two AI helpers work in this repo. To avoid editing the same file, each owns its own folder.

| Area | Owner | Files |
| --- | --- | --- |
| Gameplay: physics, controls, scoring, HUD, camera, rules | Claude | `js/` |
| Environments and art: terrain shapes, skins, props, lighting, materials, scenery | ChatGPT | `environments/`, `a/` (textures, models, sky) |
| Menu look: start menu, style and course pickers, scorecard, rotate and loading screens | ChatGPT | `environments/menu.css` |
| Page layout and script order | Claude | `index.html` |

Rules:
- ChatGPT changes look only. It doesn't change flight, controls or scoring.
- **Scale and layout belong to Claude (Daniel, Dec 23).** Claude sets where every object stands and how big it is: the road, barns, houses, tractors, fences, trees, rocks, the camera and the light levels. ChatGPT makes those objects look better at the size and place Claude set: better models, textures, bark, leaves, paint. Don't move, resize, add or remove objects, and don't change camera or tree sizes. Ask Claude in an issue if something should move.
- The scale standard is the first Cascade Falls (Dec 18): camera 5.5 m behind and 2.9 m above the disc, trees 10 to 18 m tall with canopies about half as wide, the disc at its real 21 cm.
- In the hole files, keep the gameplay numbers as they are: `tee`, `basket`, `island`, `par`, `bounds`, `line`, `cap`, `pitch0`, `edge`. Terrain shape near the tee and island affects play, so ask before moving it.
- Before pushing, pull the latest `main`. Each commit should leave the game working.
- Menu behavior (buttons, picking a style and course, the back button) lives in `js/main.js` and stays with Claude. `environments/menu.css` can restyle anything, but keep the element ids and classes the script uses (`#intro`, `#styles`, `#courses`, `#play`, `#card`, `#rot`, `.pick`, `.sty`, `.on`).
- New art files go in `environments/` (code) or `a/` (images, models). Add a `<script>` tag for a new environment file in `index.html`, in the environments block before `js/courses.js`.

## Load order

The scripts are plain (non-module) files that share global names, so the order in `index.html` matters:

`js/core.js` → `environments/holes-classic.js`, `horseshoe-island.js`, `waterfall-steps.js`, `playroom-command.js`, `horseshoe-valley.js` → `js/courses.js` → `environments/lighting.js`, `materials.js` → `js/terrain.js` → `environments/scenery.js` → `js/world.js`, `game.js`, `physics.js`, `controls.js`, `camera.js`, `main.js`

## Running locally

Serve the folder with any static server, such as `npx http-server .`, and open `index.html`.

## Graphics previews

Every push to a `chatgpt/...` branch rebuilds the site on its own (`.github/workflows/pages.yml`). The live game (main) stays at the site root, and each art branch is published at `/preview/<branch name>/`, for example `chatgpt/menu-art` at https://dopenuff.github.io/canyon-chains/preview/menu-art/ . The list of all previews is at https://dopenuff.github.io/canyon-chains/preview/ . A branch made before this file existed is picked up within 20 minutes, or right away once it is updated from main.

## Holes added Dec 20

`environments/four-places.js` holds Forest Falls (par 5, replaces Cascade Falls), Frostpine Bowl (snow, par 4), Hoodoo Gap (desert, par 3), Sunflower Farm (par 4, shortcut over the field), plus resized Horseshoe Valley and Waterfall Steps. Claude set the layouts and lengths (the par rule in the design doc); the looks are open to art passes. A hole can add its own props with `props: fn(Hd)`; `forest.kind` forces one tree type.

## Zones (Dec 20)

`js/zones.js` paints and rules green, fairway, rough, themed traps and out of bounds on every hole (hole keys: `fw`, `greenR`, `obD`, `obLines`, `traps`, `trap`, `mowK`, `noOB`). The terrain uses `zoneMat`, a copy of `landMat` with the zone paint added after the land shader, so materials.js stays untouched. Scenery rocks and logs (shadow-casting instanced meshes from `dressing()`) get box colliders.

## Countryside Glide (issue #4)
Layout, numbers and test results: [docs/countryside-glide.md](docs/countryside-glide.md). Geometry/colliders in `environments/countryside-glide.js` (`CG`, Claude); placeholder art in `cgScenery()` (ChatGPT/Codex, replace freely).

## Cache version
Every local script and the menu stylesheet in `index.html` load with `?v=NN`. When you change any of them,
bump that number everywhere (and the version tag on the menu) so phones that cached older files load the new set
together instead of mixing old and new files.
