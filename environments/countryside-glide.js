/* Countryside Glide: a par 4 on a Kentucky farm (GitHub issue #4; reworked Dec 23 to Daniel's first-person picture).
   The tee is about 300 ft down the lane; a good drive lands at the picture spot (0, 0) by the barn. From there: the barn stands right beside you on the left, a tractor sits on the lane facing you about 110 ft out,
   the lane bends behind it and runs right toward the farmhouse on its rise, a rail fence with lantern posts hugs the
   right of the lane with animals in the pasture, and a thick stand of trees hides the basket (only its beam shows).
   The second shot: hook past the RIGHT side of the tractor, through the 7 ft gap to the fence, and curl left behind the trees. The sunflower field sits
   behind the tree line, left of the well, and only comes into view as you round the trees.
   Two parts, kept apart on purpose:
   1. CG: gameplay geometry and collision (owner: Claude). Measured in FEET (x = east/right, y = forward/north
      from the tee); cgP() turns feet into engine meters (z = -y). Change these only with a re-test of the throws.
   2. cgScenery(): placeholder art at real-world sizes (owner: ChatGPT/Codex). Replace any of it freely; keep
      each object on its anchor in CG.anchors. The colliders in cgColliders() don't depend on the art.
   Real sizes (Dec 23 research): farm lane 10 ft with two wheel ruts and a grass middle; 75 hp tractor ~17 ft long
   with its loader, 6.5 ft wide, 9 ft to the cab roof, rear tires ~4.8 ft; gambrel barn 40 x 60 ft, 14 ft walls,
   36 ft ridge; 3-rail fence ~4 ft, posts every 10 ft; bushy shade trees 40-55 ft; farmhouse 44 x 32 ft. */

const cgP = (x, y) => [x / FT, -y / FT];
const cgG = (y, c, s, a) => a * Math.exp(-(((y - c) / s) ** 2));
const CG = {
  tee: [0, 0], basket: [-70, 672],
  // a hard S: straight off the tee, a first curve with the barn on its left, a hard left round the tractor,
  // a hard right, then a hard left back to the well (Daniel's plan, Dec 23). y always increases along it.
  road: [[0, -30], [0, 0], [0, 80], [22, 135], [46, 190], [26, 245], [-38, 285], [-72, 322], [-60, 372], [-10, 420], [62, 458], [128, 502], [142, 560], [100, 615], [12, 650], [-70, 672], [-95, 676]],
  // dirt half-widths (ft) left and right of the centerline: narrow straights, wide bends (room to pass);
  // the whole turn round the tractor is dirt right up to the right fence
  halfL: y => 7 + cgG(y, 165, 35, 6) + cgG(y, 310, 40, 10) + cgG(y, 535, 40, 9) + cgG(y, 655, 30, 8),
  halfR0: y => 7 + cgG(y, 165, 35, 6) + cgG(y, 535, 40, 9) + cgG(y, 655, 30, 8),
  padChord: [200, 470],   // y range where the right fence runs straight across the turn: all dirt between it and the lane
  tractor: { c: [44, 318], w: 6.5, l: 17, h: 9, k: 1.2 },     // parked on the dirt pad, loader toward the tee; ~20 ft gap to the right fence
  fenceH: 4, fenceOff: 3,                                      // fences stand 3 ft off the dirt edge
  rightFence: [-30, 600], leftFence: [250, 565],               // y ranges (ft) of each fence
  wall: { rows: [20, 42, 64], h: [36, 59], spread: [22, 32], bush: { h: 9, spread: 12 } },   // trees 3 deep behind each fence, bushes between; sized like the first Cascade Falls (10-18 m tall, canopy about half as wide)
  overhang: [[44, 356, 34, 26]],                              // [x, y, h, spread]: a low-branched tree right behind the tractor (canopy from ~13 ft)
  barn: { c: [-52, 195], w: 60, l: 96, wall: 20, ridge: 52 },   // a big working barn  // left of the first curve; big doors on the east wall face the road
  apron: [[-24, 152], [20, 128], [40, 222], [-24, 238]],       // dirt from the road into the barn doors
  bales: [[-90, 165], [-92, 181], [-88, 199]],
  patch: { c: [-118, 640], w: 48, l: 70 },                     // a small sunflower garden right behind the well (barn-sized)
  house: { c: [80, 780], w: 62, l: 40, wall: 24, ridge: 40, ry: -1.25 },   // a wide two-storey farmhouse with a full porch   // faces the well and the sunflowers
  rise: { c: [90, 790], r: 60, h: 3 },
  drive: [[40, 632], [50, 690], [58, 748]],
  pickup: { c: [50, 702], w: 6.7, l: 19, h: 6.3 },
  animals: [['cow', 190, 120, .4], ['sheep', 170, 220, -.6], ['horse', 230, 320, .9], ['cow', 260, 420, -1.2]],
  well: { r: 2.7, wallH: 2.5, roofY: 4.6, roofH: 1.2, roofW: 7.5 },
  basketLift: 0, wellAt: [-84, 678], margins: [],   // the basket stands on the ground beside the well (Dec 24), so putts aren't blocked by its roof
  // the road's rise and fall (feet, against y): down past the barn into a dip at the tractor, up over a crest
  // that hides the right bend, down again into the hollow at the well, then up the farmhouse knoll (Daniel, Dec 24: hills)
  profile: [[-200, 0], [0, 0], [90, -2], [200, -6], [300, -8], [380, -3], [445, 3], [520, -5], [600, -11], [672, -9], [780, -1], [900, 4]],
  hills: [[-200, 120, 170, 34], [-230, 470, 190, 46], [260, 250, 190, 40], [340, 560, 170, 52], [-60, 980, 260, 40], [320, 860, 220, 48]],   // [x, y, radius, height] ft: rolling hills either side of the road
  flat: [[-52, 195, 78], [80, 780, 70]]    // [x, y, r] ft: level pads under the barn and the farmhouse
};
for (let x = -300; x <= 200; x += 34) CG.margins.push([x, 860 + (Math.abs(x) % 3) * 10]);   // trees behind the house and the patch
for (let y = 280; y <= 640; y += 30) for (let x = -320; x <= -150; x += 32) if (!(y > 620 && x > -260)) CG.margins.push([x + (y % 7) * 2, y + (x % 5)]);   // deep woods on the left, behind the left tree wall

// 1 inside the box [x0,x1] x [y0,y1] (feet), fading to 0 over e feet outside it
function cgSoftBox(x, y, x0, x1, y0, y1, e) { const dx = Math.max(x0 - x, 0, x - x1), dy = Math.max(y0 - y, 0, y - y1); return 1 - sst(0, e, Math.hypot(dx, dy)); }
// road height (feet) along y: smooth cosine steps between the profile points
function cgRoadH(y) {
  const P = CG.profile; if (y <= P[0][0]) return P[0][1]; if (y >= P[P.length - 1][0]) return P[P.length - 1][1];
  let i = 0; while (P[i + 1][0] < y) i++;
  const t = (y - P[i][0]) / (P[i + 1][0] - P[i][0]); return P[i][1] + (P[i + 1][1] - P[i][1]) * (.5 - .5 * Math.cos(t * Math.PI));
}
/* the lane: Catmull-Rom through the points, sampled evenly (feet) */
CG.lane = (() => {
  const c = new THREE.CatmullRomCurve3(CG.road.map(([x, y]) => new THREE.Vector3(x, 0, y)), false, 'centripetal');
  return c.getSpacedPoints(110).map(p => [p.x, p.z]);
})();
// offset line along the lane: side +1 = right, -1 = left; off(y) = feet from the centerline
CG.offset = (side, off, y0, y1) => {
  const L = CG.lane, out = [];
  for (let i = 1; i < L.length - 1; i++) {
    const [ax, ay] = L[i - 1], [bx, by] = L[i + 1], n = Math.hypot(bx - ax, by - ay) || 1, [x, y] = L[i];
    if (y < y0 || y > y1) continue;
    const rx = (by - ay) / n, ry = -(bx - ax) / n, o = off(y) * side;   // right-hand normal
    out.push([x + rx * o, y + ry * o, rx * side, ry * side]);
  }
  return out;
};
{ const raw = CG.offset(1, y => CG.halfR0(y) + CG.fenceOff, CG.rightFence[0], CG.rightFence[1]), [c0, c1] = CG.padChord;
  const a = raw.find(p => p[1] >= c0), b = raw.find(p => p[1] >= c1), out = [];
  for (const q of raw) {
    if (q[1] < c0 || q[1] > c1) { out.push(q); continue; }
    const t = (q[1] - a[1]) / (b[1] - a[1]), x = a[0] + (b[0] - a[0]) * t;
    out.push([Math.max(x, q[0]), q[1], a[2], a[3]]);   // straight across the turn, never inside the lane
  }
  CG.fenceR = out; }
// right half-width of the dirt at each lane point: out to the right fence where it runs across the turn
CG.halfR = y => {
  const [c0, c1] = CG.padChord, base = CG.halfR0(y); if (y < c0 || y > c1) return base;
  const L = CG.lane, i = L.reduce((bi, p, k) => Math.abs(p[1] - y) < Math.abs(L[bi][1] - y) ? k : bi, 0), [x, yy] = L[i];
  let d = 1e9; for (const [fx, fy] of CG.fenceR) d = Math.min(d, Math.hypot(fx - x, fy - yy));
  return Math.max(base, d - CG.fenceOff);
};
CG.fenceL = CG.offset(-1, y => CG.halfL(y) + CG.fenceOff, CG.leftFence[0], CG.leftFence[1]);
const cgInPoly = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) r = !r; } return r; };
{ const F = CG.fenceR.map(p => [p[0], p[1]]), e = F[F.length - 1];
  CG.pasture = [...F, [e[0] + 400, e[1]], [e[0] + 400, -200], [F[0][0], -200]]; }   // behind the right fence (OB)

/* scenery anchors in engine meters (what the art hangs on) */
CG.anchors = {
  lane: CG.lane.map(([x, y]) => cgP(x, y)),
  tractor: cgP(...CG.tractor.c), barn: cgP(...CG.barn.c), house: cgP(...CG.house.c), pickup: cgP(...CG.pickup.c),
  well: cgP(...CG.wellAt), margins: CG.margins.map(p => cgP(...p)), bales: CG.bales.map(p => cgP(...p))
};
CG.laneCoarse = CG.anchors.lane.filter((p, i, A) => i % 5 === 0 || i === A.length - 1);

/* distance to the lane centerline (m) from a 2 m lookup grid built once */
const cgLaneD = (() => {
  const X0 = -130, Z0 = -340, S = 2, NX = 131, NZ = 196; let T = null;
  return (x, z) => {
    const fx = (x - X0) / S, fz = (z - Z0) / S;
    if (fx < 0 || fz < 0 || fx >= NX - 1 || fz >= NZ - 1) return polyInfo(x, z, CG.laneCoarse).d;
    if (!T) { T = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) T[j * NX + i] = polyInfo(X0 + i * S, Z0 + j * S, CG.laneCoarse).d; }
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * NX + i;
    return (T[k] * (1 - u) + T[k + 1] * u) * (1 - v) + (T[k + NX] * (1 - u) + T[k + NX + 1] * u) * v;
  };
})();

/* out of bounds: the pasture behind the right fence and the property margins */
function cgOB(x, z) {
  const xf = x * FT, yf = -z * FT;
  if (cgInPoly(CG.pasture, xf, yf)) return true;
  return xf < -418 || xf > 418 || yf < -150 || yf > 1100;   // the farm plot: 4 acres across (835 ft) by 6 long (1,250 ft)
}

/* colliders: boxes { c: center, h: half size } in meters, and trees in the shared TREES grid */
function cgBox(cx, cy, w, l, h, y0) { // footprint in feet (w along x, l along y), height h, base y0 above the ground (feet)
  const x = cx / FT, z = -cy / FT, y = hAt(x, z) + (y0 || 0) / FT;
  return { c: [x, y + h / FT / 2, z], h: [w / FT / 2, h / FT / 2, l / FT / 2] };
}
function cgColliders() {
  const out = [], T = CG.tractor, B = CG.barn, Hs = CG.house, Pk = CG.pickup;
  const k = T.k || 1;
  out.push(cgBox(T.c[0], T.c[1] + 1.5 * k, T.w * k, 14 * k, 5.2 * k));            // body, wheels and hood (loader faces the tee)
  out.push(cgBox(T.c[0], T.c[1] + 4 * k, 5 * k, 5 * k, 9.2 * k));                 // cab
  out.push(cgBox(T.c[0], T.c[1] - 7.2 * k, 7.5 * k, 2.6 * k, 2.6 * k));           // loader bucket
  out.push(cgBox(B.c[0], B.c[1], B.w, B.l, B.wall));                          // barn walls
  out.push(cgBox(B.c[0], B.c[1], B.w * .7, B.l, (B.ridge - B.wall) * .8, B.wall)); // barn roof
  out.push(cgBox(Hs.c[0], Hs.c[1], Hs.l, Hs.l, Hs.wall));                     // house (turned; a square box covers it)
  out.push(cgBox(Pk.c[0], Pk.c[1], Pk.w, Pk.l, Pk.h));
  for (const F of [CG.fenceR, CG.fenceL]) for (let i = 0; i < F.length - 1; i++) {   // short pieces so the fence follows its curve
    const [x0, y0] = F[i], [x1, y1] = F[i + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3);
    for (let j = 0; j < n; j++) { const t = (j + .5) / n; out.push(cgBox(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 1.6, 1.6, CG.fenceH - 1)); }
  }
  for (const b of CG.bushList()) out.push(cgBox(b[0], b[1], b[2] * .8, b[2] * .8, 3.5));   // bushes between the trees: a hedge low enough that a disc lying behind it can be thrown over (the leafy tops above 3.5 ft let it through)
  const [wx, wz] = CG.anchors.well, wy = hAt(wx, wz), W = CG.well;
  out.push({ c: [wx, wy + W.wallH / FT / 2, wz], h: [W.r / FT, W.wallH / FT / 2, W.r / FT] });
  out.push({ c: [wx, wy + W.roofY / FT, wz], h: [W.roofW / FT / 2, W.roofH / FT / 2, W.roofW / FT / 2] });
  return out;
}
// trees 3 deep behind each fence and bushes filling between them (feet): [x, y, h, spread]
CG.wallTrees = () => {
  if (CG._wt) return CG._wt; const W = CG.wall, out = [], bush = [];
  const v = (x, y) => .5 + .5 * Math.sin(x * 1.7 + y * 2.3);
  for (const F of [CG.fenceR, CG.fenceL]) F.forEach(([x, y, nx, ny], i) => {
    const gap = (tx, ty) => ty > 432 && ty < 518 && tx > -10 && tx < 65;   // the inside of the S past the tractor stays open, so a very good hook round the tractor's left can curl into the bend
    W.rows.forEach((d, r) => { if ((i + r) % 3) return; const j = (r - 1) * 4, tx = x + nx * d + ny * j, ty = y + ny * d - nx * j; if (gap(tx, ty)) return;
      out.push([tx, ty, W.h[0] + (W.h[1] - W.h[0]) * v(x, y + r), W.spread[0] + (W.spread[1] - W.spread[0]) * v(y, x)]); });
    if (i % 2 === 0) for (const d of [6, 25, 47]) bush.push([x + nx * d, y + ny * d, W.bush.spread * (.8 + .4 * v(x + d, y)), W.bush.h * (.8 + .4 * v(y, x + d))]);
  });
  CG._bush = bush; return (CG._wt = out);
};
CG.bushList = () => (CG.wallTrees(), CG._bush);
function cgTrees() {
  const add = (x, z, sc, rx) => { const T = { x, y: hAt(x, z), z, sc, rx, kind: 'round', cyl: true }; TREES.push(T); const k = treeKey(x, z); if (!TGRID.has(k)) TGRID.set(k, []); TGRID.get(k).push(T); return T; };
  const out = [];
  for (const [xf, yf, h, sp] of CG.wallTrees()) { const [x, z] = cgP(xf, yf); out.push(add(x, z, h / FT, sp / FT / .66)); }
  for (const [xf, yf, h, sp] of CG.overhang) { const [x, z] = cgP(xf, yf); out.push(add(x, z, h / FT, sp / FT / .66)); }
  const rnd = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  const cascade = (xf, yf) => { const h = 36 + 23 * rnd(xf, yf); return [h, h * (.5 + .1 * rnd(yf, xf))]; };   // first Cascade Falls trees: 10-18 m tall, canopy about half as wide
  for (const [x, z] of CG.anchors.margins) { const [h, sp] = cascade(x, z); out.push(add(x, z, h / FT, sp / FT / .66)); }
  // the woods: everything left of the road that isn't the barn yard, the house yard or the garden is forest,
  // so each bend hides the next part of the hole and the inside of every turn is a wall of trees
  const segD = (px, py, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy); };
  const clear = [[CG.barn.c, 95], [CG.tee, 70], [CG.house.c, 85], [CG.patch.c, 60], [CG.basket, 75]];
  for (let yf = -140; yf <= 1090; yf += 21) for (let xf = -410; xf <= 410; xf += 21) {
    const jx = xf + (rnd(xf, yf) - .5) * 24, jy = yf + (rnd(yf, xf) - .5) * 24, [x, z] = cgP(jx, jy);
    if (cgOB(x, z) || cgLaneD(x, z) * FT < 64) continue;
    if (clear.some(([c, r]) => Math.hypot(jx - c[0], jy - c[1]) < r)) continue;
    if (segD(jx, jy, CG.house.c, CG.basket) < 45 || segD(jx, jy, CG.basket, CG.patch.c) < 40) continue;   // the farmhouse looks out over the well to the sunflowers
    if (jx > -335 && jx < -250 && jy > 590 && jy < 840) continue;   // cornfield
    if (CG.drive.some((q, i, A) => i && segD(jx, jy, A[i - 1], q) < 30)) continue;
    if (jy > 430 && jy < 525 && jx > -10 && jx < 65) continue;
    if (jy > 190 && jy < 480 && jx > -20) { const fr = CG.fenceR.reduce((m, q) => Math.abs(q[1] - jy) < Math.abs(m[1] - jy) ? q : m); if (jx < fr[0] + 10) continue; }   // the open dirt yard round the tractor
    const [h, sp] = cascade(jx, jy); out.push(add(x, z, h / FT, sp / FT / .66));
  }
  for (const p of [[-110, 150, 52, 44], [-150, 220, 58, 46], [-120, 260, 50, 40], [-180, 300, 60, 46], [130, 820, 56, 44]]) { const [x, z] = cgP(p[0], p[1]); out.push(add(x, z, p[2] / FT, p[3] / FT / .66)); }
  return out;
}

const COUNTRYSIDE_GLIDE = {
  name: 'Countryside Glide', par: 5, wl: -50, camHalf: 29, cam: { back: 5.5, up: 2.9, lookD: 40 }, sunI: 4.2, hemiI: 1.7, exposure: 1.2, bloomT: .9,   // same camera as the first Cascade Falls (5.5 m behind, 2.9 m up, looking 40 m ahead); 58 deg across gives its pixels per degree
  tee: cgP(...CG.tee), basket: cgP(...CG.basket), line: CG.laneCoarse.concat([cgP(...CG.basket)]), center: cgP(-20, 380),
  bounds: [-418 / FT, 418 / FT, -1100 / FT, 150 / FT], fw: 9 / FT, greenR: 9, noDress: true, mowK: .7,
  obAt: cgOB, basketLift: CG.basketLift, discTrue: true, beaconThin: true, traps: [], beams: [], falls: [],
  tip: 'Par 5. Drive to the tractor, slip past its right side by the fence (or hook hard round its left), then curl in to the well.',
  hf(x, z) {
    const d = cgLaneD(x, z), xf = x * FT, yf = -z * FT, road = 5 + cgRoadH(yf) / FT;
    let h = road + .2 * fbm3(x * .05, 31, z * .05, 3) * sst(6, 14, d);
    const keep = Math.max(cgSoftBox(xf, yf, -20, 150, 190, 480, 25), cgSoftBox(xf, yf, -15, 75, 425, 530, 25));   // the tractor pad and the gap past it stay level with the road (the 2R line)
    h += (5 + 4 * (.5 + .5 * Math.sin(x * .021 + z * .013))) * (1 - Math.exp(-Math.max(0, d - 17) / 26)) * (1 - keep);   // banks climb away from the road, so it runs in a dip between them
    for (const [hx, hy, r, a] of CG.hills) { const q = Math.hypot(xf - hx, yf - hy) / r; h += a / FT * Math.exp(-q * q * 1.6); }
    for (const [fx, fy, r] of CG.flat) { const q = Math.hypot(xf - fx, yf - fy); h += (5 + cgRoadH(fy) / FT - h) * (1 - sst(r * .7, r, q)); }
    const [wx, wz] = CG.anchors.well, dw = Math.hypot(x - wx, z - wz), [tx, tz] = cgP(...CG.tee), dt = Math.hypot(x - tx, z - tz);
    if (CG.greenY == null) { CG.greenY = 0; const g0 = COUNTRYSIDE_GLIDE.hf(...cgP(...CG.basket)); CG.greenY = g0; }   // the green sits at the ground's own height there, no pit
    if (CG.greenY) h += (CG.greenY - h) * (1 - sst(9, 24, dw));
    h += (5 - h) * (1 - sst(3, 9, dt));   // level tee
    return h;
  },
  fog: ['#d8cbd2', .0006], fogSun: '#ffc890', sunCol: '#ffe4bc',
  sunDir: [-.8, .3, -.4], vignette: .88, sat: 1.18, hemiSky: '#dcd8f2', hemiGround: '#6a7a3c',   // low golden sun ahead-left of the second throw, as in Daniel's picture
  skyPaint: { zenith: '#36477e', mid: '#7a74ae', low: '#e597a6', horizon: '#ffbf86', glow: '#ffd890', cloudLit: '#ffb38a', cloudMid: '#f09cb4', cloudDim: '#8f86bd' },
  pal: { moss: .1 }, tint: { spec: .15, grass: [.72, 1.12, .55], ground: [.62, .5, .4], water: '#2a5a55', sky: '#ffffff' },
  forest: { n: 0, kind: 'round', palette: ['#4a7a2e'] },
  props(Hd) {
    obs.push(...cgColliders());
    return cgScenery(Hd, cgTrees());
  }
};

/* ---------- placeholder art at real sizes (ChatGPT/Codex: replace freely) ---------- */
function cgScenery(Hd, trees) {
  const g = new THREE.Group(), f = 1 / FT, M = (c, r) => new THREE.MeshStandardMaterial({ color: C(c), roughness: r ?? .85 });
  const glow = c => new THREE.MeshStandardMaterial({ color: C(c), emissive: C(c), emissiveIntensity: 2.2 });
  const put = (geo, m, x, y, z, ry) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (ry) o.rotation.y = ry; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const at = (xf, yf) => { const [x, z] = cgP(xf, yf); return [x, hAt(x, z), z]; };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // lane: packed dirt (Poly Haven forest_ground_04, CC0), wide in the bends, two worn ruts on the straights, dirt apron into the barn
  const dirtTex = tex('a/stony_dirt_path_diff.jpg', true), dirtNor = tex('a/stony_dirt_path_nor.jpg');   // Poly Haven stony_dirt_path, CC0
  const dirt = new THREE.MeshStandardMaterial({ map: dirtTex, normalMap: dirtNor, normalScale: new THREE.Vector2(1.2, 1.2), color: C('#c4ab95'), roughness: 1, envMapIntensity: .35 }),
    rut = new THREE.MeshStandardMaterial({ map: dirtTex, normalMap: dirtNor, color: C('#9a8270'), roughness: 1, transparent: true, opacity: .55 });
  // soft fringe where the dirt meets the grass: a strip that fades from dirt to nothing, with grass-coloured flecks
  const fringeTex = (() => { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const c2 = cv.getContext('2d');
    for (let k = 0; k < 2600; k++) { const u = Math.random(), a = Math.max(0, 1 - u * 1.15 + (Math.random() - .5) * .5); c2.fillStyle = `rgba(${120 + Math.random() * 40 | 0},${96 + Math.random() * 30 | 0},${70 + Math.random() * 20 | 0},${a.toFixed(2)})`; c2.fillRect(u * 64, Math.random() * 256, 2 + Math.random() * 4, 2 + Math.random() * 5); }
    const t = new THREE.CanvasTexture(cv); t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; return t; })();
  const fringeM = new THREE.MeshStandardMaterial({ map: fringeTex, transparent: true, depthWrite: false, roughness: 1 });
  const fringe = (P, off, w, side, lift) => { const v = [], uv = [], idx = []; let run = 0;
    P.forEach(([x, z], i) => { const [ax, az] = P[Math.max(0, i - 1)], [bx, bz] = P[Math.min(P.length - 1, i + 1)], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
      if (i) run += Math.hypot(x - P[i - 1][0], z - P[i - 1][1]);
      for (const [d, u] of [[off(i) - .5, 0], [off(i) + w, 1]]) { const s2 = side * d, px = x - dz / L * s2 * f, pz = z + dx / L * s2 * f; v.push(px, hAt(px, pz) + lift, pz); uv.push(u, run * .12); }
      if (i) { const k = (i - 1) * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const o = new THREE.Mesh(geo, fringeM); o.material.side = THREE.DoubleSide; o.receiveShadow = true; o.renderOrder = 1; g.add(o); };
  const ribbon = (P, wl, wr, m, lift) => {   // P: [x, z] meters; wl/wr(i): half widths in feet
    const v = [], uv = [], idx = [];
    P.forEach(([x, z], i) => {
      const [ax, az] = P[Math.max(0, i - 1)], [bx, bz] = P[Math.min(P.length - 1, i + 1)], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
      for (const s of [-wl(i), wr(i)]) { const px = x - dz / L * s * f, pz = z + dx / L * s * f; v.push(px, hAt(px, pz) + lift, pz); uv.push(px * .22, pz * .22); }
      if (i) { const k = (i - 1) * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const o = new THREE.Mesh(geo, m); o.material.side = THREE.DoubleSide; o.receiveShadow = true; g.add(o); return o;
  };
  const LP = CG.anchors.lane, ly = i => -LP[i][1] * FT;
  ribbon(LP, i => CG.halfL(ly(i)), i => CG.halfR(ly(i)), dirt, .05);
  fringe(LP, i => CG.halfL(ly(i)), 3.5, -1, .06); fringe(LP, i => CG.halfR(ly(i)), 3.5, 1, .06);
  const narrow = i => CG.halfL(ly(i)) < 9.5;   // ruts only where the lane is narrow
  const RP = LP.filter((_, i) => narrow(i));
  ribbon(LP, i => narrow(i) ? -2.1 : 0, i => narrow(i) ? 3.9 : 0, rut, .07); ribbon(LP, i => narrow(i) ? 3.9 : 0, i => narrow(i) ? -2.1 : 0, rut, .07);
  { const A = CG.apron, rows = [];   // the barn apron: a draped grid between its four corners
    for (let j = 0; j <= 10; j++) { const t = j / 10, a = [A[0][0] + (A[3][0] - A[0][0]) * t, A[0][1] + (A[3][1] - A[0][1]) * t], b = [A[1][0] + (A[2][0] - A[1][0]) * t, A[1][1] + (A[2][1] - A[1][1]) * t];
      rows.push(cgP((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)); }
    const hwA = Math.hypot(A[1][0] - A[0][0], A[1][1] - A[0][1]) / 2;
    ribbon(rows, () => hwA, () => hwA, dirt, .04); }
  ribbon(CG.drive.map(p => cgP(...p)), () => 6, () => 6, dirt, .05);   // the farmhouse drive

  // tractor: red 75 hp utility tractor with a front loader, facing the tee (sizes in ft; +z is the front)
  { const T = CG.tractor, [x, y, z] = at(...T.c);
    const paint = new THREE.MeshPhysicalMaterial({ color: C('#a50d08'), roughness: .38, clearcoat: .8, clearcoatRoughness: .25, envMapIntensity: .7 });
    const rub = M('#1c1c1c', .92), metal = new THREE.MeshStandardMaterial({ color: C('#6e706f'), roughness: .45, metalness: .65 }),
      dark = M('#2a2c2c', .6), rimM = new THREE.MeshStandardMaterial({ color: C('#d8d8d2'), roughness: .35, metalness: .4 }),
      glass = new THREE.MeshPhysicalMaterial({ color: C('#33464f'), roughness: .05, metalness: .2, transparent: true, opacity: .38, envMapIntensity: 1.5 }),
      lamp = new THREE.MeshStandardMaterial({ color: C('#fff6dc'), emissive: C('#fff0c8'), emissiveIntensity: 2.4 }), amber = glow('#ffab3a');
    const tg = new THREE.Group(); tg.position.set(x, y, z); tg.rotation.y = Math.PI; tg.scale.setScalar(T.k || 1); g.add(tg);
    const p = (geo, m, px, py, pz, rx, ry, rz) => { const q = new THREE.Mesh(geo, m); q.position.set(px * f, py * f, -pz * f); if (rx) q.rotation.x = rx; if (ry) q.rotation.y = ry; if (rz) q.rotation.z = rz; q.castShadow = q.receiveShadow = true; tg.add(q); return q; };
    // a tyre: rounded lathe profile, chevron lugs round the tread, a pale rim with a hub and wheel nuts
    const tyre = (r, w, px, py, pz, lugs) => {
      const prof = []; for (let k = 0; k <= 12; k++) { const a = -Math.PI / 2 + k / 12 * Math.PI; prof.push(new THREE.Vector2((r * .62 + Math.cos(a) * r * .38) * f, Math.sin(a) * w / 2 * f)); }
      const tyreG = new THREE.LatheGeometry(prof, 28); tyreG.rotateZ(Math.PI / 2);
      p(tyreG, rub, px, py, pz);
      for (let k = 0; k < lugs; k++) { const a = k / lugs * Math.PI * 2;
        for (const sd of [-1, 1]) { const l = p(new THREE.BoxGeometry(w * .45 * f, .22 * f, .5 * f), rub, px + sd * w * .22, py + Math.cos(a) * r * .99, pz + Math.sin(a) * r * .99); l.rotation.x = -a; l.rotateY(sd * .55); } }
      p(new THREE.CylinderGeometry(r * .6 * f, r * .6 * f, w * .7 * f, 22).rotateZ(Math.PI / 2), rimM, px, py, pz);
      p(new THREE.CylinderGeometry(r * .22 * f, r * .26 * f, w * .9 * f, 12).rotateZ(Math.PI / 2), paint, px, py, pz);
    };
    for (const sx of [-1, 1]) {
      tyre(2.5, 1.6, sx * 2.75, 2.5, -3.2, 22);      // rear tyres about 5 ft tall
      tyre(1.7, 1.05, sx * 2.45, 1.7, 3.6, 16);      // front tyres
      // curved rear fenders over the big tyres
      p(new THREE.CylinderGeometry(2.85 * f, 2.85 * f, 1.8 * f, 20, 1, true, -Math.PI / 2 - .1, Math.PI * .62).rotateZ(Math.PI / 2), paint, sx * 2.75, 2.6, -3.2).material.side = THREE.DoubleSide;
      p(new THREE.BoxGeometry(.25 * f, 2.6 * f, .25 * f), dark, sx * 2.1, 7, -1.2);      // cab pillars, front
      p(new THREE.BoxGeometry(.25 * f, 4.2 * f, .25 * f), dark, sx * 2.1, 6.9, -5.4);    // and rear
      p(new THREE.BoxGeometry(.12 * f, 1.2 * f, .1 * f), dark, sx * 2.6, 7.6, -1.1, 0, 0, sx * .5);   // mirror arms
      p(new THREE.BoxGeometry(.5 * f, .8 * f, .12 * f), dark, sx * 2.95, 7.9, -1.1);
      p(new THREE.BoxGeometry(.55 * f, .35 * f, .2 * f), lamp, sx * 1.15, 4.35, 6.2);        // headlights in the grille sides
      p(new THREE.BoxGeometry(.5 * f, .3 * f, .2 * f), lamp, sx * 1.6, 9.05, -.9);           // work lights on the roof
      // loader: two arms from the tower behind the front axle down to the bucket, with the lift cylinders
      const arm = new THREE.Shape(); arm.moveTo(0, 0); arm.lineTo(.5, 0); arm.lineTo(5.2, -2.7); arm.lineTo(7.4, -3.7); arm.lineTo(7.4, -3.1); arm.lineTo(5, -2.1); arm.lineTo(0, .5); arm.closePath();
      const ag = new THREE.ExtrudeGeometry(arm, { depth: .32, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 1 }); ag.scale(f, f, f); ag.rotateY(Math.PI / 2);
      p(ag, paint, sx * 2.95, 6, 1.1);
      p(new THREE.BoxGeometry(.5 * f, 4.4 * f, .7 * f), paint, sx * 2.95, 4.2, .9);   // loader towers
      p(new THREE.CylinderGeometry(.16 * f, .16 * f, 4 * f, 8), rimM, sx * 2.55, 4.6, 3.6, 1.05);   // lift cylinders (chrome rods)
    }
    // hood with rounded edges, grille, exhaust stack
    const hs = new THREE.Shape(); hs.moveTo(-1.45, 0); hs.lineTo(1.45, 0); hs.lineTo(1.45, 2.1); hs.quadraticCurveTo(1.45, 2.7, .85, 2.75); hs.lineTo(-.85, 2.75); hs.quadraticCurveTo(-1.45, 2.7, -1.45, 2.1); hs.closePath();
    const hg = new THREE.ExtrudeGeometry(hs, { depth: 6.2, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 3 }); hg.scale(f, f, f);
    hg.rotateY(Math.PI); p(hg, paint, 0, 2.3, -.4);                                               // hood runs forward from the cab
    p(new THREE.BoxGeometry(2.5 * f, 2.1 * f, .12 * f), dark, 0, 3.5, 6.25);                     // grille
    for (let k = 0; k < 6; k++) p(new THREE.BoxGeometry(2.4 * f, .08 * f, .16 * f), metal, 0, 2.65 + k * .33, 6.28);
    p(new THREE.BoxGeometry(2.6 * f, .5 * f, 3 * f), metal, 0, 1.6, 4.6);                         // front axle frame
    p(new THREE.CylinderGeometry(.18 * f, .22 * f, 3.4 * f, 10), dark, .9, 6.1, 3.2);             // exhaust stack
    // platform, seat, wheel and the cab
    p(new THREE.BoxGeometry(4.2 * f, .5 * f, 4.4 * f), dark, 0, 4.1, -3.3);
    p(new THREE.BoxGeometry(1.8 * f, 1.8 * f, .5 * f), dark, 0, 5.4, -4.6);                       // seat back
    p(new THREE.BoxGeometry(1.8 * f, .4 * f, 1.6 * f), dark, 0, 4.7, -3.9);
    p(new THREE.TorusGeometry(.65 * f, .07 * f, 6, 18), dark, 0, 6.3, -2.2, -1.1);               // steering wheel
    for (const [w2, h2, px2, py2, pz2, ry2] of [[4.2, 4.1, 0, 6.85, -1.25, 0], [4.2, 4.3, 0, 6.8, -5.45, 0], [4.1, 4.2, -2.1, 6.85, -3.3, Math.PI / 2], [4.1, 4.2, 2.1, 6.85, -3.3, Math.PI / 2]])
      p(new THREE.BoxGeometry(w2 * f, h2 * f, .06 * f), glass, px2, py2, pz2, 0, ry2);           // cab glass on four sides
    p(new THREE.BoxGeometry(4.9 * f, .45 * f, 5.2 * f), paint, 0, 9.05, -3.3);                     // roof
    p(new THREE.BoxGeometry(4.4 * f, .2 * f, 4.6 * f), dark, 0, 8.75, -3.3);
    p(new THREE.CylinderGeometry(.22 * f, .25 * f, .35 * f, 10), amber, -1.9, 9.45, -5);          // beacon
    // bucket: a curved steel scoop with a cutting edge and teeth, resting on the dirt
    const bs = new THREE.Shape(); bs.moveTo(0, 0); bs.lineTo(2.6, 0); bs.lineTo(2.75, .15); bs.lineTo(.35, .3); bs.quadraticCurveTo(.25, 1.4, .9, 2.4); bs.lineTo(.6, 2.55); bs.quadraticCurveTo(-.2, 1.4, 0, 0);
    const bg = new THREE.ExtrudeGeometry(bs, { depth: 7.4, bevelEnabled: false }); bg.scale(f, f, f); bg.translate(0, 0, -3.7 * f); bg.rotateY(Math.PI / 2);
    p(bg, metal, 0, .05, 7.6);
    for (const sx of [-1, 1]) p(new THREE.BoxGeometry(.15 * f, 2.4 * f, 2.6 * f), metal, sx * 3.7, 1.25, 8.6);   // bucket sides
    for (let k = 0; k < 8; k++) p(new THREE.BoxGeometry(.25 * f, .14 * f, .5 * f), metal, -3.2 + k * .91, .1, 10.35);   // teeth
  }

  // rail fence with lantern posts: 3 rails, 4 ft posts every 10 ft, a glowing lantern every third post
  for (const F of [CG.fenceR, CG.fenceL]) { const wood = M('#8a6c4e', .9), posts = [];
    for (let i = 0; i < F.length - 1; i++) {
      const [x0, y0] = F[i], [x1, y1] = F[i + 1], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 10));
      for (let k = i ? 1 : 0; k <= n; k++) posts.push([x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n]);
    }
    const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pv = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0);
    const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(.5 * f, 4.4 * f, .5 * f), wood, posts.length);
    posts.forEach(([xf, yf], k) => { const [x, y, z] = at(xf, yf); mt.makeTranslation(x, y + 2.15 * f, z); pm.setMatrixAt(k, mt); });
    pm.castShadow = true; g.add(pm);
    const rm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .4 * f, .25 * f), wood, (posts.length - 1) * 3);
    for (let k = 0; k < posts.length - 1; k++) {
      const [ax, ay, az] = at(...posts[k]), [bx, by, bz] = at(...posts[k + 1]), L = Math.hypot(bx - ax, bz - az);
      q.setFromAxisAngle(UPV, Math.atan2(-(bz - az), bx - ax)); s.set(L, 1, 1);
      for (let r = 0; r < 3; r++) { pv.set((ax + bx) / 2, (ay + by) / 2 + (1.2 + r * 1.2) * f, (az + bz) / 2); mt.compose(pv, q, s); rm.setMatrixAt(k * 3 + r, mt); }
    }
    rm.castShadow = true; g.add(rm);
    const lantern = new THREE.MeshStandardMaterial({ color: C('#ffcf7a'), emissive: C('#ffa640'), emissiveIntensity: 4.5 }), cap = M('#1e1e1e', .45);
    const halo = new THREE.SpriteMaterial({ map: (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c2 = cv.getContext('2d'), gr = c2.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,200,120,.9)'); gr.addColorStop(.35, 'rgba(255,170,80,.35)'); gr.addColorStop(1, 'rgba(255,150,60,0)'); c2.fillStyle = gr; c2.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    posts.forEach(([xf, yf], k) => { if (k % 3 || yf > 420 || F !== CG.fenceR) return; const [x, y, z] = at(xf, yf);
      put(new THREE.BoxGeometry(.8 * f, .25 * f, .8 * f), cap, x, y + 4.45 * f, z);                       // lantern base
      put(new THREE.CylinderGeometry(.3 * f, .3 * f, 1 * f, 8), lantern, x, y + 5.05 * f, z);           // glowing glass
      for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) put(new THREE.BoxGeometry(.08 * f, 1.1 * f, .08 * f), cap, x + dx * .33 * f, y + 5.05 * f, z + dz * .33 * f);
      put(new THREE.ConeGeometry(.7 * f, .55 * f, 4).rotateY(Math.PI / 4), cap, x, y + 5.85 * f, z);   // roof
      const hs = new THREE.Sprite(halo); hs.position.set(x, y + 5.05 * f, z); hs.scale.setScalar(4 * f); g.add(hs); }); }

  // gambrel barn beside the tee: red board walls, grey metal roof, white X doors and a gooseneck lamp facing the lane
  { const B = CG.barn, [x, y, z] = at(...B.c), W = B.w, L = B.l, sh = new THREE.Shape(), gp = [[W / 2, B.wall], [W * .34, B.wall + 14], [0, B.ridge]];
    sh.moveTo(-W / 2 * f, 0); sh.lineTo(W / 2 * f, 0);
    for (const [a, b] of gp) sh.lineTo(a * f, b * f);
    for (const [a, b] of gp.slice(0, 2).reverse()) sh.lineTo(-a * f, b * f);
    sh.closePath();
    // the gable profile spans the barn's width (east-west) and is extruded along its length (north-south, beside the lane)
    const boards = (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const c2 = cv.getContext('2d');
      for (let i = 0; i < 8; i++) { const l = 30 + Math.random() * 8; c2.fillStyle = `hsl(6,58%,${l}%)`; c2.fillRect(i * 32, 0, 32, 256);
        c2.fillStyle = 'rgba(40,8,4,.75)'; c2.fillRect(i * 32, 0, 3, 256); c2.fillStyle = 'rgba(255,220,200,.08)'; c2.fillRect(i * 32 + 3, 0, 2, 256);
        for (let k = 0; k < 40; k++) { c2.fillStyle = `rgba(30,5,2,${.08 + Math.random() * .1})`; c2.fillRect(i * 32 + 4 + Math.random() * 26, Math.random() * 256, 1, 8 + Math.random() * 30); } }
      const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 2.4, 1 / 2.4); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; })();   // 8 boards of 1 ft per 2.4 m
    const barnM = new THREE.MeshStandardMaterial({ map: boards, roughness: .9 });
    put(new THREE.ExtrudeGeometry(sh, { depth: L * f, bevelEnabled: false }).translate(0, 0, -L * f / 2), barnM, x, y, z);
    // white trim: corners, eaves line, and the gable edges on the end that faces the tee
    const trim = M('#f1ece2', .7), zS = z + L * f / 2, zN = z - L * f / 2;
    for (const sx of [-1, 1]) for (const zz of [zS, zN]) put(new THREE.BoxGeometry(.3, B.wall * f, .3), trim, x + sx * W / 2 * f, y + B.wall * f / 2, zz);
    for (const sx of [-1, 1]) put(new THREE.BoxGeometry(.25, .3, L * f + .3), trim, x + sx * (W / 2 * f + .05), y + B.wall * f, z);
    for (const zz of [zS + .06, zN - .06]) {
      const full = [[-W / 2, B.wall], [-W * .34, B.wall + 14], [0, B.ridge], [W * .34, B.wall + 14], [W / 2, B.wall]];
      for (let i = 0; i < 4; i++) { const [ax, ay] = full[i], [bx, by] = full[i + 1], len = Math.hypot(bx - ax, by - ay) * f; const b = put(new THREE.BoxGeometry(len, .3, .12), trim, x + (ax + bx) / 2 * f, y + (ay + by) / 2 * f, zz); b.rotation.z = Math.atan2(by - ay, bx - ax); } }
    // windows: dark glass in white frames; a hayloft door high on the end facing the tee
    const glass = new THREE.MeshStandardMaterial({ color: C('#25303a'), roughness: .15, metalness: .3 });
    const win = (px, py, pz, ry, w, h) => { const o = new THREE.Group(); o.position.set(px, py, pz); o.rotation.y = ry; g.add(o);
      const add2 = (geo, m, ax, ay) => { const q = new THREE.Mesh(geo, m); q.position.set(ax, ay, 0); o.add(q); };
      add2(new THREE.BoxGeometry(w, h, .08), glass, 0, 0); add2(new THREE.BoxGeometry(w + .3, .15, .14), trim, 0, h / 2); add2(new THREE.BoxGeometry(w + .3, .15, .14), trim, 0, -h / 2);
      add2(new THREE.BoxGeometry(.15, h, .14), trim, -w / 2, 0); add2(new THREE.BoxGeometry(.15, h, .14), trim, w / 2, 0); add2(new THREE.BoxGeometry(.08, h, .14), trim, 0, 0); add2(new THREE.BoxGeometry(w, .08, .14), trim, 0, 0); };
    for (const sx of [-1, 1]) win(x + sx * 16 * f, y + 9 * f, zS + .05, 0, 4 * f, 4 * f);
    for (const dz of [-34, 26, 40]) win(x + W / 2 * f + .05, y + 10 * f, z + dz * f, Math.PI / 2, 4 * f, 4 * f);
    { const hd = new THREE.Group(); hd.position.set(x, y + (B.wall + 7) * f, zS + .08); g.add(hd); const dw2 = 10 * f, dh2 = 10 * f;
      const a3 = (geo, ax, ay, rz) => { const q = new THREE.Mesh(geo, trim); q.position.set(ax, ay, 0); if (rz) q.rotation.z = rz; hd.add(q); };
      const bk = new THREE.Mesh(new THREE.BoxGeometry(dw2, dh2, .06), M('#6e1f16', .9)); hd.add(bk);
      a3(new THREE.BoxGeometry(dw2 + .3, .2, .12), 0, dh2 / 2); a3(new THREE.BoxGeometry(dw2 + .3, .2, .12), 0, -dh2 / 2); a3(new THREE.BoxGeometry(.2, dh2, .12), -dw2 / 2, 0); a3(new THREE.BoxGeometry(.2, dh2, .12), dw2 / 2, 0);
      a3(new THREE.BoxGeometry(.16, dh2 * 1.4, .12), 0, 0, .78); a3(new THREE.BoxGeometry(.16, dh2 * 1.4, .12), 0, 0, -.78); }
    const rf = M('#7d8186', .45);
    for (const sg of [-1, 1]) for (let i = 0; i < 2; i++) {
      const [ax, ay] = gp[i], [bx, by] = gp[i + 1], len = Math.hypot(ax - bx, ay - by) * f + .25;
      const r = put(new THREE.BoxGeometry(len, .12, L * f + .5), rf, x + sg * (ax + bx) / 2 * f, y + (ay + by) / 2 * f + .08, z);
      r.rotation.z = Math.atan2(by - ay, sg * (bx - ax));   // lie along the gable edge, sloping down to the eaves
    }
    const wh = M('#efe6d6', .7), ex = x + W / 2 * f + .03, dz0 = z - 6 * f;   // doors on the east wall, just north of the tee
    const door = new THREE.Group(); door.position.set(ex, y, dz0); door.rotation.y = Math.PI / 2; g.add(door);
    const dp = (geo, px, py, rz) => { const q = new THREE.Mesh(geo, wh); q.position.set(px, py, 0); if (rz) q.rotation.z = rz; door.add(q); };
    const dw = 7 * f, dh = 14 * f;
    for (const sx of [-1, 1]) { dp(new THREE.BoxGeometry(.25, dh, .1), sx * dw * 2, dh / 2); dp(new THREE.BoxGeometry(.2, dh * 1.25, .1), sx * dw, dh / 2, sx * .62); dp(new THREE.BoxGeometry(.2, dh * 1.25, .1), sx * dw, dh / 2, -sx * .62); }
    dp(new THREE.BoxGeometry(dw * 4, .25, .1), 0, dh); dp(new THREE.BoxGeometry(dw * 4, .25, .1), 0, .1); dp(new THREE.BoxGeometry(.2, dh, .1), 0, dh / 2);
    put(new THREE.SphereGeometry(.8 * f, 10, 8), glow('#ffd58a'), ex + 1.5 * f, y + 13 * f, dz0 + 13 * f);   // gooseneck lamp
    put(new THREE.CylinderGeometry(.1, 1.2 * f, .9 * f, 12), M('#2b2b2b', .4), ex + 1.5 * f, y + 13.8 * f, dz0 + 13 * f);
    for (const [bx, by] of CG.bales) { const [px, py, pz] = at(bx, by); put(new THREE.CylinderGeometry(2.5 * f, 2.5 * f, 4.5 * f, 18).rotateZ(Math.PI / 2), M('#d7b25c', .95), px, py + 2.5 * f, pz, bx * .3); }
    // flower barrel and stones at the corner by the tee
    { const [px, py, pz] = at(-22, 146); put(new THREE.CylinderGeometry(1.2 * f, 1 * f, 2.2 * f, 12), M('#7a5634'), px, py + 1.1 * f, pz);
      for (let k = 0; k < 7; k++) put(new THREE.SphereGeometry(.45 * f, 8, 6), M(k % 2 ? '#e8609a' : '#ff8fbf', .7), px + (rnd() - .5) * 1.6 * f, py + 2.6 * f, pz + (rnd() - .5) * 1.6 * f); } }

  // far hills: a hazy rolling ridge line well outside the plot, so the sky has a horizon
  { const hm = new THREE.MeshStandardMaterial({ color: C('#6f8a62'), roughness: 1 }), [cx0, , cz0] = at(0, 500);
    for (let k = 0; k < 26; k++) { const a = k / 26 * Math.PI * 2 + rnd() * .15, r = 620 + rnd() * 260, hgt = 35 + rnd() * 55, w = 160 + rnd() * 160;
      const o = put(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), hm, cx0 + Math.cos(a) * r, -2, cz0 + Math.sin(a) * r); o.scale.set(w, hgt, w * .7); o.rotation.y = a; o.castShadow = false; } }

  // farmhouse on its knoll: white two-storey, grey roof, stone chimney, lit windows and a porch facing the lane
  { const n0 = g.children.length, Hs = CG.house, [x, y, z] = at(...Hs.c), wh = M('#f1ece2', .8), front = z + Hs.l / 2 * f;
    put(new THREE.BoxGeometry(Hs.w * f, Hs.wall * f, Hs.l * f), wh, x, y + Hs.wall * f / 2, z);
    const roof = put(new THREE.CylinderGeometry(1, 1, 1, 3, 1).rotateZ(Math.PI / 2), M('#4f555c', .6), x, y + (Hs.wall + 3.4) * f, z);
    roof.scale.set((Hs.w + 2) * f, (Hs.ridge - Hs.wall) * f * .72, (Hs.l + 3) * f * .58);
    put(new THREE.BoxGeometry(4 * f, 34 * f, 4 * f), M('#9a8f84', .9), x + Hs.w * .42 * f, y + 17 * f, z);
    const lit = glow('#ffbf6a');
    for (let i = -2; i <= 2; i++) for (const fl of [5, 14]) put(new THREE.BoxGeometry(3 * f, 4.5 * f, .2), lit, x + i * 7.5 * f, y + fl * f, front + .05);
    put(new THREE.BoxGeometry(Hs.w * f, .3, 8 * f), wh, x, y + 9 * f, front + 4 * f);
    for (let i = -2; i <= 2; i++) put(new THREE.BoxGeometry(.18, 9 * f, .18), wh, x + i * 9.5 * f, y + 4.5 * f, front + 7.5 * f);
    put(new THREE.BoxGeometry(Hs.w * f, .5 * f, 8 * f), M('#8a7f73'), x, y + .08, front + 4 * f);
    for (let i = -3; i <= 3; i++) put(new THREE.SphereGeometry(1.2 * f, 8, 6), M(i % 2 ? '#d9477e' : '#f4f2f2', .8), x + i * 6 * f, y + .6 * f, front + 9.5 * f);
    const hg = new THREE.Group(); hg.position.set(x, 0, z); for (const m of g.children.slice(n0)) { m.position.x -= x; m.position.z -= z; hg.add(m); } hg.rotation.y = Hs.ry; g.add(hg); }
  // pickup truck parked below the house
  { const P = CG.pickup, [x, y, z] = at(...P.c);
    put(new THREE.BoxGeometry(P.w * f, 2.6 * f, P.l * f), M('#b8bdc2', .4), x, y + 2.8 * f, z);
    put(new THREE.BoxGeometry(P.w * f * .95, 2.2 * f, 6 * f), M('#3c4a55', .3), x, y + 5.2 * f, z + 1 * f);
    for (const sx of [-1, 1]) for (const sz of [-6, 6]) put(new THREE.CylinderGeometry(1.4 * f, 1.4 * f, .8 * f, 14).rotateZ(Math.PI / 2), M('#1f1f1f'), x + sx * 3 * f, y + 1.4 * f, z + sz * f); }

  // a small sunflower garden right behind the well (5-8 ft flowers), and a cornfield farther back
  { const E = CG.patch, pts = [];
    for (let yf = E.c[1] - E.l / 2; yf < E.c[1] + E.l / 2; yf += 2.6) for (let xf = E.c[0] - E.w / 2; xf < E.c[0] + E.w / 2; xf += 2.6) pts.push([xf + (rnd() - .5) * 1.2, yf + (rnd() - .5) * 1.2]);
    const stem = new THREE.InstancedMesh(new THREE.CylinderGeometry(.03, .04, 1, 5).translate(0, .5, 0), M('#4f7a2a'), pts.length);
    const head = new THREE.InstancedMesh(new THREE.CylinderGeometry(.32, .32, .08, 12).rotateX(Math.PI / 2 - .3), M('#f2b51c', .6), pts.length);
    const leafG = new THREE.InstancedMesh(new THREE.SphereGeometry(.35, 6, 4).scale(1, .5, 1), M('#5b8a2e', .8), pts.length);
    const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pv = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0);
    const toHouse = Math.atan2(CG.house.c[0] - E.c[0], CG.house.c[1] - E.c[1]);   // the faces turn toward the farmhouse
    pts.forEach(([xf, yf], k) => { const [x, y, z] = at(xf, yf), ht = (5 + rnd() * 3) * f;
      s.set(1, ht, 1); pv.set(x, y, z); mt.compose(pv, q.identity(), s); stem.setMatrixAt(k, mt);
      s.set(1, 1, 1); pv.set(x, y + ht * .45, z); mt.compose(pv, q.identity(), s); leafG.setMatrixAt(k, mt);
      const hs = .8 + rnd() * .4; s.set(hs, hs, hs); pv.set(x, y + ht, z); q.setFromAxisAngle(UPV, Math.PI - toHouse + (rnd() - .5) * .6); mt.compose(pv, q, s); head.setMatrixAt(k, mt); });
    head.castShadow = true; g.add(stem, leafG, head);
    const corn = [], cm = M('#9fa443', .9);
    for (let xf = -325; xf < -260; xf += 3) for (let yf = 600; yf < 830; yf += 3.5) corn.push([xf, yf]);
    const cg = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, 1, .5).translate(0, .5, 0), cm, corn.length);
    corn.forEach(([xf, yf], k) => { const [x, y, z] = at(xf, yf); s.set(1, (6.5 + rnd()) * f, 1); pv.set(x, y, z); mt.compose(pv, q.identity(), s); cg.setMatrixAt(k, mt); });
    cg.receiveShadow = true; g.add(cg); }

  // animals in the pasture: cows (~8 ft long), a horse, sheep
  for (const [kind, ax, ay, ry] of CG.animals) {
    const cg = new THREE.Group(), [x, y, z] = at(ax, ay); cg.position.set(x, y, z); cg.rotation.y = ry; g.add(cg);
    const p = (geo, m, px, py, pz) => { const q = new THREE.Mesh(geo, m); q.position.set(px * f, py * f, pz * f); q.castShadow = true; cg.add(q); };
    const [body, spot, L, Ht] = kind === 'horse' ? [M('#8a4f2a'), M('#3a2416'), 7.5, 5.4] : kind === 'sheep' ? [M('#ece8df'), M('#2a2622'), 4.2, 2.6] : [M('#f4f2ee'), M('#7a3a1e'), 7.5, 4.8];
    p(new THREE.BoxGeometry(L * .35 * f, L * .33 * f, L * .75 * f), body, 0, Ht * .7, 0);
    p(new THREE.BoxGeometry(L * .18 * f, L * .2 * f, L * .28 * f), spot, 0, Ht * (kind === 'horse' ? .95 : .72), -L * .5);
    if (kind === 'cow') p(new THREE.BoxGeometry(L * .36 * f, L * .2 * f, L * .25 * f), spot, 0, Ht * .78, L * .1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p(new THREE.BoxGeometry(.45 * f, Ht * .5 * f, .45 * f), body, sx * L * .12, Ht * .25, sz * L * .27);
  }

  // trees: the same leaf-card canopies and bark as the forest courses, one instanced mesh each; bushes fill the hedge between them
  { const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pv = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    const can = new THREE.InstancedMesh(CANOPY.round, leafMat, trees.length), tr = new THREE.InstancedMesh(trunkGeo, barkMat, trees.length);
    trees.forEach((T, k) => { q.setFromAxisAngle(UPV, rnd() * 6.3); s.set(T.rx, T.sc, T.rx); pv.set(T.x, T.y - .2, T.z); mt.compose(pv, q, s); can.setMatrixAt(k, mt);
      s.set(T.sc * 1.4, T.sc, T.sc * 1.4); mt.compose(pv, q, s); tr.setMatrixAt(k, mt); { const kk = rnd(); can.setColorAt(k, kk < .35 ? col.setRGB(.78 + rnd() * .12, 1.05 + rnd() * .12, .42 + rnd() * .1) : kk < .75 ? col.setRGB(.62 + rnd() * .1, .95 + rnd() * .1, .45 + rnd() * .1) : col.setRGB(.9 + rnd() * .1, 1.08 + rnd() * .1, .5 + rnd() * .1)); } });
    can.castShadow = can.receiveShadow = true; can.customDepthMaterial = leafDepth; tr.castShadow = tr.receiveShadow = true; g.add(can, tr);
    const B = CG.bushList(), bg = CANOPY.round.clone().translate(0, -.38, 0), bm = new THREE.InstancedMesh(bg, leafMat, B.length);
    B.forEach(([xf, yf, sp, h], k) => { const [x, y, z] = at(xf, yf); q.setFromAxisAngle(UPV, rnd() * 6.3); s.set(sp * 2 / FT, h / .52 / FT, sp * 2 / FT); pv.set(x, y - .1, z); mt.compose(pv, q, s); bm.setMatrixAt(k, mt);
      bm.setColorAt(k, col.setRGB(.6 + rnd() * .14, .95 + rnd() * .12, .42 + rnd() * .1)); });
    bm.castShadow = bm.receiveShadow = true; bm.customDepthMaterial = leafDepth; g.add(bm);
    // flowering shrubs: clusters of pink, magenta and white blossoms on about half the bushes
    const FL = [], pal = ['#e0307a', '#c81d6a', '#f25a9a', '#ffffff', '#e8488e'];
    B.forEach(([xf, yf, sp, h]) => { if (rnd() > .5) return; const [x, y, z] = at(xf, yf), c0 = pal[(rnd() * pal.length) | 0];
      for (let k = 0; k < 48; k++) { const a = rnd() * 6.3, e = rnd() * 1.2, r = sp * .5 * (.85 + rnd() * .2) / FT; FL.push([x + Math.cos(a) * Math.cos(e) * r, y + h * .45 / FT + Math.sin(e) * h * .5 / FT, z + Math.sin(a) * Math.cos(e) * r, rnd() < .9 ? c0 : '#fff4f8']); } });
    const fm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.17, 1), new THREE.MeshStandardMaterial({ roughness: .7 }), FL.length);
    FL.forEach(([x, y, z, c], k) => { pv.set(x, y, z); s.setScalar(.7 + rnd() * .6); mt.compose(pv, q, s); fm.setMatrixAt(k, mt); fm.setColorAt(k, col.set(c)); });
    g.add(fm); }
  // grass tufts along the dirt edges and the lawns (Poly Haven grass_medium_01, CC0)
  if (MODELS.grass_medium_01) { const parts = MODELS.grass_medium_01.filter(p => p.tris < 700 && p.h > .07);
    g.add(scatter(parts, 1400, () => { const i = Math.floor(rnd() * LP.length), [x0, z0] = LP[i], yf = ly(i), side = rnd() < .5 ? -1 : 1;
      const [ax, az] = LP[Math.max(0, i - 1)], [bx, bz] = LP[Math.min(LP.length - 1, i + 1)], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
      const o = (side < 0 ? CG.halfL(yf) : CG.halfR(yf)) + .5 + rnd() * 2.2, x = x0 - dz / L * o * f * -side * -1, z = z0 + dx / L * o * f * side;
      return { x, y: hAt(x, z) - .02, z, s: 1.6 + rnd() * 1.6 }; }, {})); }
  // wishing well behind the trees: stone ring, two posts, little shingled roof (the basket stands above it), flowers
  { const [x, z] = CG.anchors.well, y = hAt(x, z), W = CG.well;
    put(new THREE.CylinderGeometry(W.r * f, W.r * f * 1.05, W.wallH * f, 20), M('#8d887a'), x, y + W.wallH * f / 2, z);
    for (const sx of [-1, 1]) put(new THREE.BoxGeometry(.12, W.roofY * f, .12), M('#66513b'), x + sx * W.r * f * .9, y + W.roofY * f / 2, z);
    const r = put(new THREE.CylinderGeometry(0, 1, 1, 4, 1).rotateY(Math.PI / 4), M('#5a4330'), x, y + W.roofY * f, z); r.scale.set(W.roofW * f * .75, W.roofH * f, W.roofW * f * .75);
    for (let k = 0; k < 10; k++) { const a = k * .63; put(new THREE.SphereGeometry(.18, 8, 6), M(k % 2 ? '#e86a9a' : '#f5f0f5'), x + Math.cos(a) * (W.r + 1.2) * f, y + .15, z + Math.sin(a) * (W.r + 1.2) * f); } }
  // tee sign: wooden post and board, stones and yellow flowers
  { const [x, y, z] = at(-12, -6); put(new THREE.BoxGeometry(.3 * f, 4 * f, .3 * f), M('#5c4630'), x, y + 2 * f, z);
    put(new THREE.BoxGeometry(3.2 * f, 2 * f, .3 * f), M('#6b5038'), x, y + 3.6 * f, z);
    for (let k = 0; k < 6; k++) put(new THREE.SphereGeometry(.35 * f, 6, 5), M('#f5c518', .7), x + (k - 2.5) * .7 * f, y + .4 * f, z + .8 * f); }
  return g;
}
