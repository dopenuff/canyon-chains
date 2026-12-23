/* Countryside Glide: a par 4 on a Kentucky farm (GitHub issue #4, Daniel's revised layout).
   Two parts, kept apart on purpose:
   1. CG: gameplay geometry and collision (owner: Claude). Measured in FEET like the issue (x = east/right,
      y = forward/north from the tee); cgP() turns feet into engine meters (z = -y). Change these only with a
      re-test of the throws (see CG.tests at the bottom).
   2. cgScenery(): placeholder art only (owner: ChatGPT/Codex). Replace any of it freely. Keep each object on its
      anchor in CG.anchors, and leave the colliders in cgColliders() alone; they don't depend on the art. */

const cgP = (x, y) => [x / FT, -y / FT];
const CG = {
  tee: [0, 0], basket: [85, 710],
  // the farm drive: one road, smooth curves, 24 ft wide with 6 ft grass shoulders
  road: [[0, 0], [-5, 180], [-20, 285], [-38, 370], [-65, 420], [-65, 470], [-35, 530], [10, 590], [50, 650], [85, 710]],
  roadW: 24, shoulder: 6,
  // tractor parked on the inside shoulder; the fence leaves about a 6.5 ft gap to its right
  tractor: { c: [0, 370], w: 11, l: 18, h: 11 },
  fence: { x: 12, y0: -40, y1: 400, east: 260, h: 4.4 },   // pasture fence: north along x = 12, then east along y = 400
  // mature trees inside the bend block the direct line from the normal landing to the green
  screen: [[-28, 412], [-16, 430], [-40, 432]],
  screenTree: { h: 34, spread: 28 },                         // ft: height, canopy width
  // two trees on the straight line from the tractor gap to the green: past the gap you curve right around them
  chord: [[48, 540], [60, 515]], chordTree: { h: 34, spread: 30 },
  // a bushy fencerow along the pasture fence and its east turn: it stops the easy straight line over the low
  // fence from the short landing, so the gap beside the tractor (then a right hook) is the way to the green
  hedge: [], hedgeTree: { h: 34, spread: 30 },
  margins: [],                                               // property-margin trees, filled below
  barn: { c: [-85, 30], w: 60, l: 100, h: 34 },
  field: [-260, -95, 100, 550],                               // sunflower field x0, x1, y0, y1: out of bounds, never a route
  pasture: [12, 260, -40, 400],                               // livestock pasture right of the fence: out of bounds
  house: { c: [130, 740], w: 45, l: 35, h: 24 },
  pickup: { c: [128, 676], w: 7, l: 17, h: 6 },
  well: { r: 2.7, wallH: 2.5, roofY: 4.6, roofH: 1.2, roofW: 7.5 },
  basketLift: 1.3,                                            // m: the basket stands on the well roof, chains above it
  obRoad: 210                                                 // ft from the drive: past this is the property margin (OB)
};
for (let y = 318; y <= 400; y += 17) CG.hedge.push([28, y]);
for (let x = 50; x <= 122; x += 18) CG.hedge.push([x, 406]);
// trees on the property margins (west woods behind the barn, east beyond the pasture, north past the farmhouse)
for (let y = -80; y <= 140; y += 32) CG.margins.push([-175 - (y % 3) * 6, y]);
for (let y = 430; y <= 760; y += 36) CG.margins.push([215 + (y % 5) * 4, y]);
for (let x = -60; x <= 200; x += 38) CG.margins.push([x, 830 + (x % 4) * 5]);

/* scenery anchors in engine meters (what the art hangs on) */
CG.anchors = {
  road: CG.road.map(([x, y]) => cgP(x, y)),
  tractor: cgP(...CG.tractor.c), barn: cgP(...CG.barn.c), house: cgP(...CG.house.c), pickup: cgP(...CG.pickup.c),
  well: cgP(...CG.basket), screen: CG.screen.map(p => cgP(...p)), hedge: CG.hedge.map(p => cgP(...p)), chord: CG.chord.map(p => cgP(...p)), margins: CG.margins.map(p => cgP(...p)),
  field: [CG.field[0] / FT, CG.field[1] / FT, -CG.field[3] / FT, -CG.field[2] / FT],
  pasture: [CG.pasture[0] / FT, CG.pasture[1] / FT, -CG.pasture[3] / FT, -CG.pasture[2] / FT],
  fence: { x: CG.fence.x / FT, z0: -CG.fence.y1 / FT, z1: -CG.fence.y0 / FT, east: CG.fence.east / FT }
};

/* out of bounds: the pasture, the sunflower field and the property margins (no stakes: the fence and the crop are the line) */
function cgOB(x, z) {
  const xf = x * FT, yf = -z * FT, P = CG.pasture, Fd = CG.field;
  if (xf > P[0] && xf < P[1] && yf > P[2] && yf < P[3]) return true;
  if (xf > Fd[0] && xf < Fd[1] && yf > Fd[2] && yf < Fd[3]) return true;
  return polyInfo(x, z, CG.anchors.road).d * FT > CG.obRoad && Math.hypot(x - CG.anchors.well[0], z - CG.anchors.well[1]) * FT > 120;
}

/* colliders: boxes { c: center, h: half size } in meters, and trees in the shared TREES grid */
function cgBox(cx, cz, w, l, h, yaw) { // footprint in feet; yaw turns long side l
  const x = cx / FT, z = -cz / FT, y = hAt(x, z);
  const sw = w / FT / 2, sl = l / FT / 2, c = Math.abs(Math.cos(yaw || 0)) > .5;
  return { c: [x, y + h / FT / 2, z], h: c ? [sw, h / FT / 2, sl] : [sl, h / FT / 2, sw] };
}
function cgColliders() {
  const out = [], T = CG.tractor, B = CG.barn, Hs = CG.house, Pk = CG.pickup, Fn = CG.fence;
  out.push(cgBox(T.c[0], T.c[1], T.w, T.l, T.h));
  out.push(cgBox(B.c[0], B.c[1], B.w, B.l, B.h));
  out.push(cgBox(Hs.c[0], Hs.c[1], Hs.w, Hs.l, Hs.h));
  out.push(cgBox(Pk.c[0], Pk.c[1], Pk.w, Pk.l, Pk.h));
  // the fence as a thin wall, in short pieces so it follows the ground
  for (let y = Fn.y0; y < Fn.y1; y += 20) out.push(cgBox(Fn.x, y + 10, .5, 20, Fn.h));
  for (let x = Fn.x; x < Fn.east; x += 20) out.push(cgBox(x + 10, Fn.y1, 20, .5, Fn.h));
  // the well: stone ring and the little roof under the basket
  const [wx, wz] = CG.anchors.well, wy = hAt(wx, wz), W = CG.well;
  out.push({ c: [wx, wy + W.wallH / FT / 2, wz], h: [W.r / FT, W.wallH / FT / 2, W.r / FT] });
  out.push({ c: [wx, wy + W.roofY / FT, wz], h: [W.roofW / FT / 2, W.roofH / FT / 2, W.roofW / FT / 2] });
  return out;
}
function cgTrees() {
  const add = (x, z, sc, rx) => { const T = { x, y: hAt(x, z), z, sc, rx, kind: 'round' }; TREES.push(T); const k = treeKey(x, z); if (!TGRID.has(k)) TGRID.set(k, []); TGRID.get(k).push(T); return T; };
  const S = CG.screenTree, out = [];
  for (const [x, z] of CG.anchors.screen) out.push(add(x, z, S.h / FT, S.spread / FT / .66));
  for (const [x, z] of CG.anchors.chord) out.push(add(x, z, CG.chordTree.h / FT, CG.chordTree.spread / FT / .66));
  for (const [x, z] of CG.anchors.hedge) out.push(add(x, z, CG.hedgeTree.h / FT, CG.hedgeTree.spread / FT / .66));
  for (const [x, z] of CG.anchors.margins) out.push(add(x, z, 13 + Math.abs(Math.sin(x * 7 + z)) * 5, 16));
  return out;
}

const COUNTRYSIDE_GLIDE = {
  name: 'Countryside Glide', par: 4, wl: -50,
  tee: cgP(...CG.tee), basket: cgP(...CG.basket), line: CG.anchors.road, center: cgP(0, 380),
  bounds: [-90, 90, -270, 40], fw: (CG.roadW / 2 + CG.shoulder) / FT, greenR: 9, noDress: true, mowK: .8,
  obAt: cgOB, basketLift: CG.basketLift, traps: [], beams: [], falls: [],
  tip: 'Par 4. Follow the farm drive to the wishing well by the farmhouse.',
  hf(x, z) { // gentle rolling farmland; the drive and the green sit almost flat
    const d = polyInfo(x, z, CG.anchors.road).d;
    let h = 4 + .65 * Math.sin(x * .023) + .55 * Math.sin(z * .022) + .22 * fbm3(x * .04, 31, z * .04, 3);
    h += sst(60, 160, d) * 6 * fbm3(x * .01, 7, z * .01, 2);
    return h;
  },
  fog: ['#cfe0ea', .0015], fogSun: '#fff0cf', sunCol: '#fff2d8',
  pal: { moss: .1 }, tint: { ground: [1.08, 1.12, .88], water: '#2a5a55', sky: '#f4f8ff' },
  forest: { n: 0, kind: 'round', palette: ['#4a7a2e'] },
  props(Hd) {
    obs.push(...cgColliders());
    const trees = cgTrees();
    return cgScenery(Hd, trees);
  }
};

/* ---------- placeholder art (ChatGPT/Codex: replace freely) ---------- */
function cgScenery(Hd, trees) {
  const g = new THREE.Group(), M = c => new THREE.MeshStandardMaterial({ color: C(c), roughness: .85 });
  const put = (geo, m, x, y, z, ry) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (ry) o.rotation.y = ry; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  // drive: dirt ribbon with two ruts
  const strip = (half, m, lift) => {
    const cv = new THREE.CatmullRomCurve3(CG.anchors.road.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), pts = cv.getPoints(300), v = [], idx = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1;
      for (const s of half) { const x = p.x + dz / L * s, z = p.z - dx / L * s; v.push(x, hAt(x, z) + lift, z); }
      if (i) { const k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const o = new THREE.Mesh(geo, m); o.receiveShadow = true; g.add(o);
  };
  const hw = CG.roadW / 2 / FT;
  strip([-hw, hw], M('#9b805b'), .06); strip([-1.1, -.75], M('#6d573f'), .09); strip([.75, 1.1], M('#6d573f'), .09);
  // tractor
  { const T = CG.tractor, [x, z] = CG.anchors.tractor, y = hAt(x, z), s = 1 / FT;
    put(new THREE.BoxGeometry(T.w * s * .8, 1.4, T.l * s), M('#b3261e'), x, y + 1.3, z);
    put(new THREE.BoxGeometry(T.w * s * .7, 1.5, T.l * s * .35), M('#efe7d6'), x, y + 2.7, z + T.l * s * .25);
    for (const [ox, oz, r] of [[-1, -1.6, .6], [1, -1.6, .6], [-1.2, 1.4, 1.05], [1.2, 1.4, 1.05]]) put(new THREE.CylinderGeometry(r, r, .5, 18).rotateZ(Math.PI / 2), M('#262826'), x + ox * T.w * s * .45, y + r, z + oz); }
  // fence posts and rails
  { const A = CG.anchors.fence, post = M('#66513b');
    for (let z = A.z0; z <= A.z1; z += 2.5) put(new THREE.BoxGeometry(.14, 1.35, .14), post, A.x, hAt(A.x, z) + .67, z);
    for (let x = A.x; x <= A.east; x += 2.5) put(new THREE.BoxGeometry(.14, 1.35, .14), post, x, hAt(x, A.z0) + .67, A.z0);
    for (const hy of [.5, 1.1]) { put(new THREE.BoxGeometry(.08, .12, A.z1 - A.z0), post, A.x, hAt(A.x, (A.z0 + A.z1) / 2) + hy, (A.z0 + A.z1) / 2); put(new THREE.BoxGeometry(A.east - A.x, .12, .08), post, (A.x + A.east) / 2, hAt((A.x + A.east) / 2, A.z0) + hy, A.z0); } }
  // barn, farmhouse, pickup (boxes on their colliders)
  const boxArt = (o, c) => put(new THREE.BoxGeometry(o.h[0] * 2, o.h[1] * 2, o.h[2] * 2), M(c), ...o.c);
  const cl = cgColliders(); boxArt(cl[1], '#a3311f'); boxArt(cl[2], '#eee4d3'); boxArt(cl[3], '#6e7f8a');
  // sunflower field: a flat crop block (decorative out of bounds)
  { const F = CG.anchors.field, cx = (F[0] + F[1]) / 2, cz = (F[2] + F[3]) / 2; put(new THREE.BoxGeometry(F[1] - F[0], 2.2, F[3] - F[2]), M('#c9a92a'), cx, hAt(cx, cz) + 1.1, cz); }
  // a few cows in the pasture, away from the throwing lanes
  for (const [x, y] of [[90, 120], [140, 230], [70, 300]]) { const [cx, cz] = cgP(x, y); put(new THREE.BoxGeometry(.8, 1.2, 2), M('#3b3330'), cx, hAt(cx, cz) + .9, cz); }
  // trees: trunk + canopy ball on each collider
  const trunkM = M('#5a4430'), leafM = M('#3f6a2a');
  for (const T of trees) { put(new THREE.CylinderGeometry(.03 * T.sc + .1, .04 * T.sc + .1, T.sc * .7, 8), trunkM, T.x, T.y + T.sc * .35, T.z); put(new THREE.SphereGeometry(.33 * T.rx, 14, 10), leafM, T.x, T.y + .64 * T.sc, T.z); }
  // wishing well: stone ring, two posts, roof (the basket stands above it)
  { const [x, z] = CG.anchors.well, y = hAt(x, z), W = CG.well, s = 1 / FT;
    put(new THREE.CylinderGeometry(W.r * s, W.r * s * 1.05, W.wallH * s, 20), M('#8d887a'), x, y + W.wallH * s / 2, z);
    for (const sx of [-1, 1]) put(new THREE.BoxGeometry(.12, W.roofY * s, .12), M('#66513b'), x + sx * W.r * s * .9, y + W.roofY * s / 2, z);
    put(new THREE.BoxGeometry(W.roofW * s, W.roofH * s, W.roofW * s * .8), M('#4b3a2a'), x, y + W.roofY * s, z);
    put(new THREE.CylinderGeometry(.03, .03, CG.basketLift, 8), M('#3a3f46'), x, y + CG.basketLift / 2, z); }
  return g;
}
