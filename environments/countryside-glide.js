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
const CG = {
  tee: [0, -300], basket: [-12, 415], spot: [0, 0],          // spot = where a good drive lands (the picture view)
  // lane: straight out past the barn, a slight left, then it bends right behind the tractor toward the farmhouse
  road: [[0, -315], [0, -300], [-18, -225], [8, -150], [-6, -75], [0, -20], [0, 0], [-3, 12], [-6, 24], [-4, 38], [1, 52], [16, 66], [38, 82], [66, 96], [104, 108], [150, 118], [210, 126], [260, 130]],
  roadW: 14, shoulder: 6,
  yard: 32,                                   // ft: the packed yard in front of the barn doors, narrowing into the lane by the tractor
  // tractor parked on the right half of the lane, loader toward the tee; a 7 ft gap between it and the fence
  tractor: { c: [0, 50], w: 6.5, l: 17, h: 9, k: 1.2 },   // k: scale (rear tires ~5.8 ft, as tall as the player; cab ~11 ft)
  // rail fence with lantern posts: hugs the right of the lane, then follows it east past the pasture
  fence: [[20, -320], [2, -225], [26, -150], [12, -75], [15, -20], [15, 20], [16.8, 44], [18, 60], [26, 74], [44, 90], [70, 104], [105, 114], [150, 122], [210, 128], [330, 134]],
  fenceH: 4,
  // the thick stand of trees inside the bend that hides the basket, and woods closing the left side
  stand: [[-34, 70], [-14, 84], [2, 100], [-40, 100], [-18, 108], [10, 118], [-28, 128], [-4, 134], [-36, 160], [-14, 170], [-30, 205], [-12, 230], [-28, 262], [-10, 290], [-24, 320], [-14, 350]],
  bushes: [[-30, 76], [-14, 86], [2, 94], [-24, 98], [-44, 84], [14, 108]], bushTree: { h: 24, spread: 26 },   // leafy understory: the stand reads as a wall of green
  standTree: { h: 56, spread: 42 },          // ~10x the player's height
  woods: [], margins: [],
  barn: { c: [-36, -9], w: 48, l: 72, wall: 16, ridge: 42 },      // long side along the lane; doors on the east wall by the tee
  bales: [[-62, 36], [-68, 46], [-58, 50]],
  field: [[-42, 372], [-42, 520], [-260, 520], [-260, 372]],     // sunflowers behind the tree line, left of the well (OB)
  house: { c: [100, 222], w: 44, l: 32, wall: 20, ridge: 32 },   // on a rise, porch facing the lane (south)
  rise: { c: [100, 230], r: 55, h: 6 },                          // m: the knoll under the farmhouse
  pickup: { c: [140, 206], w: 6.7, l: 19, h: 6.3 },
  animals: [['cow', 40, 4, .4], ['sheep', 30, 30, -.6], ['horse', 58, 60, .9], ['cow', 120, 70, -1.2], ['sheep', 90, 40, 1.4], ['cow', 55, -40, 2.2]],
  well: { r: 2.7, wallH: 2.5, roofY: 4.6, roofH: 1.2, roofW: 7.5 },
  basketLift: 1.3,                                                 // m: the basket stands on the wishing well's roof
  hWell: 6                                                         // m: height of the level ground around the well
};
for (let y = 90; y <= 340; y += 30) CG.woods.push([-80 - (y % 4) * 6, y]);           // left woods, between the stand and the field
for (let x = -60; x <= 100; x += 32) CG.margins.push([x, 500 + (Math.abs(x) % 3) * 8]);  // trees behind the basket
for (let y = -40; y <= 220; y += 36) CG.margins.push([300 + (y % 5) * 3, y]);           // far side of the pasture

/* a smooth lane: Catmull-Rom through the points, sampled evenly (feet) */
CG.lane = (() => {
  const c = new THREE.CatmullRomCurve3(CG.road.map(([x, y]) => new THREE.Vector3(x, 0, y)), false, 'centripetal');
  return c.getSpacedPoints(70).map(p => [p.x, p.z]);
})();
const cgInPoly = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) r = !r; } return r; };
CG.halfW = yf => CG.roadW / 2 + (CG.yard - CG.roadW) / 2 * (1 - sst(12, 44, yf)) * sst(-70, -30, yf);   // ft
CG.fence = (() => {   // follows the right edge of the lane, 4 ft off it, all the way to the far pasture
  const L = CG.lane, out = [[20, -320]];
  for (let i = 1; i < L.length - 1; i += 2) {
    const [ax, ay] = L[i - 1], [bx, by] = L[i + 1], dx = bx - ax, dy = by - ay, n = Math.hypot(dx, dy) || 1, [x, y] = L[i], o = CG.roadW / 2 + 4 + 3 * (1 - sst(20, 50, y)) * sst(-60, -20, y);
    if (y > -305) out.push([x + dy / n * o, y - dx / n * o]);
  }
  out.push([330, out[out.length - 1][1]]); return out;
})();
CG.pasture = [...CG.fence, [340, CG.fence[CG.fence.length - 1][1]], [340, -340], [20, -340]];   // right of / below the fence

/* scenery anchors in engine meters (what the art hangs on) */
CG.anchors = {
  lane: CG.lane.map(([x, y]) => cgP(x, y)),
  tractor: cgP(...CG.tractor.c), barn: cgP(...CG.barn.c), house: cgP(...CG.house.c), pickup: cgP(...CG.pickup.c),
  well: cgP(...CG.basket), stand: CG.stand.map(p => cgP(...p)), woods: CG.woods.map(p => cgP(...p)),
  margins: CG.margins.map(p => cgP(...p)), fence: CG.fence.map(p => cgP(...p)), bales: CG.bales.map(p => cgP(...p))
};
CG.laneCoarse = CG.anchors.lane.filter((p, i, A) => i % 4 === 0 || i === A.length - 1);

/* distance to the lane (m) from a 2 m lookup grid built once (the terrain asks for it hundreds of thousands of times) */
const cgLaneD = (() => {
  const X0 = -110, Z0 = -170, S = 2, NX = 125, NZ = 150; let T = null;
  return (x, z) => {
    const fx = (x - X0) / S, fz = (z - Z0) / S;
    if (fx < 0 || fz < 0 || fx >= NX - 1 || fz >= NZ - 1) return polyInfo(x, z, CG.laneCoarse).d;
    if (!T) { T = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) T[j * NX + i] = polyInfo(X0 + i * S, Z0 + j * S, CG.anchors.lane).d; }
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * NX + i;
    return (T[k] * (1 - u) + T[k + 1] * u) * (1 - v) + (T[k + NX] * (1 - u) + T[k + NX + 1] * u) * v;
  };
})();

/* out of bounds: the pasture (past the fence), the sunflower field and the property margins. The fence and the crop are the line. */
function cgOB(x, z) {
  const xf = x * FT, yf = -z * FT;
  if (cgInPoly(CG.pasture, xf, yf) || cgInPoly(CG.field, xf, yf)) return true;
  return xf < -280 || xf > 340 || yf < -380 || yf > 540;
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
  out.push(cgBox(Hs.c[0], Hs.c[1], Hs.w, Hs.l, Hs.wall));
  out.push(cgBox(Hs.c[0], Hs.c[1], Hs.w, Hs.l * .55, Hs.ridge - Hs.wall, Hs.wall));
  out.push(cgBox(Pk.c[0], Pk.c[1], Pk.w, Pk.l, Pk.h));
  const F = CG.fence;   // short pieces every 3 ft so the fence follows its curve
  for (let i = 0; i < F.length - 1; i++) {
    const [x0, y0] = F[i], [x1, y1] = F[i + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3);
    for (let k = 0; k < n; k++) { const t = (k + .5) / n; out.push(cgBox(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 1.6, 1.6, CG.fenceH)); }
  }
  const [wx, wz] = CG.anchors.well, wy = hAt(wx, wz), W = CG.well;   // the well: stone ring and the little roof under the basket
  out.push({ c: [wx, wy + W.wallH / FT / 2, wz], h: [W.r / FT, W.wallH / FT / 2, W.r / FT] });
  out.push({ c: [wx, wy + W.roofY / FT, wz], h: [W.roofW / FT / 2, W.roofH / FT / 2, W.roofW / FT / 2] });
  return out;
}
function cgTrees() {
  const add = (x, z, sc, rx) => { const T = { x, y: hAt(x, z), z, sc, rx, kind: 'round' }; TREES.push(T); const k = treeKey(x, z); if (!TGRID.has(k)) TGRID.set(k, []); TGRID.get(k).push(T); return T; };
  const S = CG.standTree, out = [], v = (x, z) => .9 + .2 * Math.abs(Math.sin(x * 3.1 + z * 1.7));
  for (const [x, z] of CG.anchors.stand) out.push(add(x, z, S.h / FT * v(x, z), S.spread / FT / .66));
  for (const [xf, yf] of CG.bushes) { const [x, z] = cgP(xf, yf); out.push(add(x, z, CG.bushTree.h / FT * v(x, z), CG.bushTree.spread / FT / .66)); }
  for (const [x, z] of CG.anchors.woods) out.push(add(x, z, 55 / FT * v(x, z), 44 / FT / .66));
  for (const [x, z] of CG.anchors.margins) out.push(add(x, z, 62 / FT * v(x, z), 48 / FT / .66));
  out.push(add(...cgP(-46, 44), 52 / FT, 44 / FT / .66));   // the shade tree behind the barn's corner
  return out;
}

const COUNTRYSIDE_GLIDE = {
  name: 'Countryside Glide', par: 4, wl: -50, camHalf: 29, cam: { back: 5, up: 5, lookD: 16 }, sunI: 4.2, hemiI: .95, exposure: 1.25,   // raised golf-game camera behind the thrower
    // narrower camera: 60 deg across instead of 82, so the farm isn't shrunk
  tee: cgP(...CG.tee), basket: cgP(...CG.basket), line: CG.laneCoarse.concat([cgP(-12, 415)]), center: cgP(10, 60),
  bounds: [-290 / FT, 350 / FT, -560 / FT, 390 / FT], fw: (CG.roadW / 2 + CG.shoulder) / FT, greenR: 9, noDress: true, mowK: .7,
  obAt: cgOB, basketLift: CG.basketLift, traps: [], beams: [], falls: [],
  tip: 'Par 4. Drive up to the tractor, then hook around it and the trees to the wishing well.',
  hf(x, z) {
    const d = cgLaneD(x, z), xf = x * FT, yf = -z * FT;
    let h = 5 + .8 * Math.sin(yf / 260 + .4) + .25 * fbm3(x * .05, 31, z * .05, 3);
    // the ground rises gently away from the lane, more on the far side of the pasture and behind the woods
    h += (3 + 3 * (.5 + .5 * Math.sin(x * .02 + z * .013))) * (1 - Math.exp(-Math.max(0, d - 6) / 45)) * sst(-30, 60, Math.abs(xf) + yf * .3);
    const R = CG.rise, dr = Math.hypot(xf - R.c[0], yf - R.c[1]) / FT;
    h += R.h * Math.exp(-(dr * dr) / (2 * R.r * R.r / FT / FT * .45));    // the farmhouse knoll
    h += .06 * (1 - sst(0, 1.6, d));                                        // a slightly crowned lane
    const [wx, wz] = CG.anchors.well, dw = Math.hypot(x - wx, z - wz), [tx, tz] = cgP(...CG.tee), dt = Math.hypot(x - tx, z - tz);
    h += (CG.hWell - h) * (1 - sst(9, 24, dw)) + (5 - h) * (1 - sst(3, 9, dt));   // level tee and green
    return h;
  },
  fog: ['#e9c6a6', .0016], fogSun: '#ffb070', sunCol: '#ffc08a',
  pal: { moss: .1 }, tint: { ground: [1.12, 1.1, .8], water: '#2a5a55', sky: '#ffe2c8' },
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

  // lane: packed dirt, two worn wheel ruts 6 ft apart and a grassy middle strip
  const ribbon = (a, b, m, lift, wide) => {
    const P = CG.anchors.lane, v = [], idx = [];
    P.forEach(([x, z], i) => {
      const [ax, az] = P[Math.max(0, i - 1)], [bx, bz] = P[Math.min(P.length - 1, i + 1)], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
      const wk = wide ? CG.halfW(-z * FT) / (CG.roadW / 2) : 1;
      for (const s of [a < 0 ? a * wk : a, b < 0 ? b * wk : b]) { const px = x - dz / L * s * f, pz = z + dx / L * s * f; v.push(px, hAt(px, pz) + lift, pz); }
      if (i) { const k = (i - 1) * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const o = new THREE.Mesh(geo, m); o.material.side = THREE.DoubleSide; o.receiveShadow = true; g.add(o);
  };
  const hw = CG.roadW / 2;
  ribbon(-hw - 1, hw + 1, M('#9a7656'), .03, 1); ribbon(-hw, hw, M('#b38a66'), .05, 1);
  ribbon(-3.9, -2.1, M('#6e5544'), .07); ribbon(2.1, 3.9, M('#6e5544'), .07); ribbon(-1, 1, M('#6f8a3e'), .08);

  // tractor: red 75 hp utility tractor with a front loader, facing the tee
  { const T = CG.tractor, [x, y, z] = at(...T.c), o = M('#c8241c', .5), blk = M('#222423', .9),
      gl = new THREE.MeshStandardMaterial({ color: C('#9fb7c4'), roughness: .15, metalness: .3, transparent: true, opacity: .55 });
    const tg = new THREE.Group(); tg.position.set(x, y, z); tg.rotation.y = Math.PI; tg.scale.setScalar(T.k || 1); g.add(tg);
    const p = (geo, m, px, py, pz) => { const q = new THREE.Mesh(geo, m); q.position.set(px * f, py * f, -pz * f); q.castShadow = true; tg.add(q); return q; };
    for (const sx of [-1, 1]) {
      p(new THREE.CylinderGeometry(2.4 * f, 2.4 * f, 1.4 * f, 22).rotateZ(Math.PI / 2), blk, sx * 2.6, 2.4, -3.2);   // rear tire 4.8 ft
      p(new THREE.CylinderGeometry(1.2 * f, 1.2 * f, 1.45 * f, 14).rotateZ(Math.PI / 2), o, sx * 2.62, 2.4, -3.2);    // rim
      p(new THREE.CylinderGeometry(1.7 * f, 1.7 * f, 1 * f, 18).rotateZ(Math.PI / 2), blk, sx * 2.5, 1.7, 3.4);      // front tire 3.4 ft
      p(new THREE.BoxGeometry(.35 * f, 1 * f, 7.5 * f), o, sx * 2.9, 4.2, 4.6).rotation.x = .28;                     // loader arms
    }
    p(new THREE.BoxGeometry(3 * f, 2.6 * f, 7.5 * f), o, 0, 3.4, 2.2);                    // hood
    p(new THREE.BoxGeometry(4.6 * f, 1.2 * f, 4.4 * f), o, 0, 4, -3.2);                    // platform and fenders
    p(new THREE.BoxGeometry(4.4 * f, 4.3 * f, 4.6 * f), gl, 0, 6.8, -3.3);                  // cab glass
    p(new THREE.BoxGeometry(4.8 * f, .4 * f, 5.1 * f), o, 0, 9, -3.3);                      // cab roof
    for (const sx of [-1, 1]) p(new THREE.BoxGeometry(.5 * f, .4 * f, .2 * f), glow('#fff1c4'), sx * 1.1, 4, 6);   // headlights
    p(new THREE.BoxGeometry(7.5 * f, 2.2 * f, 2.4 * f), M('#7a7e7c', .5), 0, 1.2, 8.3); }  // bucket

  // rail fence with lantern posts: 3 rails, 4 ft posts every 10 ft, a glowing lantern every third post
  { const wood = M('#8a6c4e', .9), F = CG.fence, posts = [];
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
    const lantern = glow('#ffc46a'), cap = M('#2b2b2b', .5);
    posts.forEach(([xf, yf], k) => { if (k % 3 || yf > 260) return; const [x, y, z] = at(xf, yf);
      put(new THREE.BoxGeometry(.7 * f, 1 * f, .7 * f), lantern, x, y + 5 * f, z); put(new THREE.ConeGeometry(.6 * f, .5 * f, 4).rotateY(Math.PI / 4), cap, x, y + 5.75 * f, z); }); }

  // gambrel barn beside the tee: red board walls, grey metal roof, white X doors and a gooseneck lamp facing the lane
  { const B = CG.barn, [x, y, z] = at(...B.c), W = B.w, L = B.l, sh = new THREE.Shape(), gp = [[W / 2, B.wall], [W * .34, B.wall + 10], [0, B.ridge]];
    sh.moveTo(-W / 2 * f, 0); sh.lineTo(W / 2 * f, 0);
    for (const [a, b] of gp) sh.lineTo(a * f, b * f);
    for (const [a, b] of gp.slice(0, 2).reverse()) sh.lineTo(-a * f, b * f);
    sh.closePath();
    // the gable profile spans the barn's width (east-west) and is extruded along its length (north-south, beside the lane)
    put(new THREE.ExtrudeGeometry(sh, { depth: L * f, bevelEnabled: false }).translate(0, 0, -L * f / 2), M('#9e2f22', .9), x, y, z);
    const rf = M('#7d8186', .45);
    for (const sg of [-1, 1]) for (let i = 0; i < 2; i++) {
      const [ax, ay] = gp[i], [bx, by] = gp[i + 1], len = Math.hypot(ax - bx, ay - by) * f + .25;
      const r = put(new THREE.BoxGeometry(len, .12, L * f + .5), rf, x + sg * (ax + bx) / 2 * f, y + (ay + by) / 2 * f + .08, z);
      r.rotation.z = sg * Math.atan2(ay - by, ax - bx) * -1;
    }
    const wh = M('#efe6d6', .7), ex = x + W / 2 * f + .03, dz0 = z - 6 * f;   // doors on the east wall, just north of the tee
    const door = new THREE.Group(); door.position.set(ex, y, dz0); door.rotation.y = Math.PI / 2; g.add(door);
    const dp = (geo, px, py, rz) => { const q = new THREE.Mesh(geo, wh); q.position.set(px, py, 0); if (rz) q.rotation.z = rz; door.add(q); };
    const dw = 6 * f, dh = 11 * f;
    for (const sx of [-1, 1]) { dp(new THREE.BoxGeometry(.25, dh, .1), sx * dw * 2, dh / 2); dp(new THREE.BoxGeometry(.2, dh * 1.25, .1), sx * dw, dh / 2, sx * .62); dp(new THREE.BoxGeometry(.2, dh * 1.25, .1), sx * dw, dh / 2, -sx * .62); }
    dp(new THREE.BoxGeometry(dw * 4, .25, .1), 0, dh); dp(new THREE.BoxGeometry(dw * 4, .25, .1), 0, .1); dp(new THREE.BoxGeometry(.2, dh, .1), 0, dh / 2);
    put(new THREE.SphereGeometry(.8 * f, 10, 8), glow('#ffd58a'), ex + 1.5 * f, y + 13 * f, dz0 + 13 * f);   // gooseneck lamp
    put(new THREE.CylinderGeometry(.1, 1.2 * f, .9 * f, 12), M('#2b2b2b', .4), ex + 1.5 * f, y + 13.8 * f, dz0 + 13 * f);
    for (const [bx, by] of CG.bales) { const [px, py, pz] = at(bx, by); put(new THREE.CylinderGeometry(2.5 * f, 2.5 * f, 4.5 * f, 18).rotateZ(Math.PI / 2), M('#d7b25c', .95), px, py + 2.5 * f, pz, bx * .3); }
    // flower barrel and stones at the corner by the tee
    { const [px, py, pz] = at(-10, 18); put(new THREE.CylinderGeometry(1.2 * f, 1 * f, 2.2 * f, 12), M('#7a5634'), px, py + 1.1 * f, pz);
      for (let k = 0; k < 7; k++) put(new THREE.SphereGeometry(.45 * f, 8, 6), M(k % 2 ? '#e8609a' : '#ff8fbf', .7), px + (rnd() - .5) * 1.6 * f, py + 2.6 * f, pz + (rnd() - .5) * 1.6 * f); } }

  // farmhouse on its knoll: white two-storey, grey roof, stone chimney, lit windows and a porch facing the lane
  { const Hs = CG.house, [x, y, z] = at(...Hs.c), wh = M('#f1ece2', .8), front = z + Hs.l / 2 * f;
    put(new THREE.BoxGeometry(Hs.w * f, Hs.wall * f, Hs.l * f), wh, x, y + Hs.wall * f / 2, z);
    const roof = put(new THREE.CylinderGeometry(1, 1, 1, 3, 1).rotateZ(Math.PI / 2), M('#4f555c', .6), x, y + (Hs.wall + 3.4) * f, z);
    roof.scale.set((Hs.w + 2) * f, (Hs.ridge - Hs.wall) * f * .72, (Hs.l + 3) * f * .58);
    put(new THREE.BoxGeometry(4 * f, 34 * f, 4 * f), M('#9a8f84', .9), x + Hs.w * .42 * f, y + 17 * f, z);
    const lit = glow('#ffbf6a');
    for (let i = -2; i <= 2; i++) for (const fl of [5, 14]) put(new THREE.BoxGeometry(3 * f, 4.5 * f, .2), lit, x + i * 7.5 * f, y + fl * f, front + .05);
    put(new THREE.BoxGeometry(Hs.w * f, .3, 8 * f), wh, x, y + 9 * f, front + 4 * f);
    for (let i = -2; i <= 2; i++) put(new THREE.BoxGeometry(.18, 9 * f, .18), wh, x + i * 9.5 * f, y + 4.5 * f, front + 7.5 * f);
    put(new THREE.BoxGeometry(Hs.w * f, .5 * f, 8 * f), M('#8a7f73'), x, y + .08, front + 4 * f);
    for (let i = -3; i <= 3; i++) put(new THREE.SphereGeometry(1.2 * f, 8, 6), M(i % 2 ? '#d9477e' : '#f4f2f2', .8), x + i * 6 * f, y + .6 * f, front + 9.5 * f); }
  // pickup truck parked below the house
  { const P = CG.pickup, [x, y, z] = at(...P.c);
    put(new THREE.BoxGeometry(P.w * f, 2.6 * f, P.l * f), M('#b8bdc2', .4), x, y + 2.8 * f, z);
    put(new THREE.BoxGeometry(P.w * f * .95, 2.2 * f, 6 * f), M('#3c4a55', .3), x, y + 5.2 * f, z + 1 * f);
    for (const sx of [-1, 1]) for (const sz of [-6, 6]) put(new THREE.CylinderGeometry(1.4 * f, 1.4 * f, .8 * f, 14).rotateZ(Math.PI / 2), M('#1f1f1f'), x + sx * 3 * f, y + 1.4 * f, z + sz * f); }

  // sunflower field past the barn (out of the tee view): 5-8 ft sunflowers along its edge, crop surface behind
  { const E = CG.field, pts = [];
    for (let yf = E[0][1] + 2; yf < E[1][1]; yf += 3) for (let xf = E[2][0] + 2; xf < E[0][0]; xf += 3) pts.push([xf + (rnd() - .5) * 1.2, yf + (rnd() - .5) * 1.2]);
    const stem = new THREE.InstancedMesh(new THREE.CylinderGeometry(.03, .04, 1, 5).translate(0, .5, 0), M('#4f7a2a'), pts.length);
    const head = new THREE.InstancedMesh(new THREE.CylinderGeometry(.32, .32, .08, 12).rotateX(Math.PI / 2 - .3), M('#f2b51c', .6), pts.length);
    const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pv = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0);
    pts.forEach(([xf, yf], k) => { const [x, y, z] = at(xf, yf), ht = (5 + rnd() * 3) * f;
      s.set(1, ht, 1); pv.set(x, y, z); mt.compose(pv, q.identity(), s); stem.setMatrixAt(k, mt);
      const hs = .8 + rnd() * .4; s.set(hs, hs, hs); pv.set(x, y + ht, z); q.setFromAxisAngle(UPV, (rnd() - .5) * .5); mt.compose(pv, q, s); head.setMatrixAt(k, mt); });
    head.castShadow = true; g.add(stem, head); }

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

  // trees: trunk with a cluster of leafy balls (canopy matches the collider); the stand is bushy and dense
  const trunkM = M('#5a4430'), leafA = M('#3f6a2a'), leafB = M('#557f34'), leafC = M('#2f5a24');
  for (const T of trees) {
    put(new THREE.CylinderGeometry(.03 * T.sc + .08, .045 * T.sc + .12, T.sc * .66, 8), trunkM, T.x, T.y + T.sc * .33, T.z);
    const R = .33 * T.rx, cy = T.y + .64 * T.sc;
    put(new THREE.SphereGeometry(R * .8, 12, 9), leafA, T.x, cy, T.z);
    for (let k = 0; k < 6; k++) { const a = k * 1.047 + T.x; put(new THREE.SphereGeometry(R * (.5 + .1 * (k % 2)), 10, 8), [leafA, leafB, leafC][k % 3], T.x + Math.cos(a) * R * .6, cy + (k % 3 - 1) * R * .3, T.z + Math.sin(a) * R * .6); }
  }
  // flowering shrubs along the front of the stand (pink, like the picture)
  for (let k = 0; k < 9; k++) { const [x, y, z] = at(-14 + (k % 3) * 3, 38 + k * 2.2); put(new THREE.SphereGeometry(1.8 * f, 8, 6), M(k % 3 ? '#d9508c' : '#3f6a2a', .8), x, y + 1.4 * f, z); }
  // wishing well behind the trees: stone ring, two posts, little shingled roof (the basket stands above it), flowers
  { const [x, z] = CG.anchors.well, y = hAt(x, z), W = CG.well;
    put(new THREE.CylinderGeometry(W.r * f, W.r * f * 1.05, W.wallH * f, 20), M('#8d887a'), x, y + W.wallH * f / 2, z);
    for (const sx of [-1, 1]) put(new THREE.BoxGeometry(.12, W.roofY * f, .12), M('#66513b'), x + sx * W.r * f * .9, y + W.roofY * f / 2, z);
    const r = put(new THREE.CylinderGeometry(0, 1, 1, 4, 1).rotateY(Math.PI / 4), M('#5a4330'), x, y + W.roofY * f, z); r.scale.set(W.roofW * f * .75, W.roofH * f, W.roofW * f * .75);
    for (let k = 0; k < 10; k++) { const a = k * .63; put(new THREE.SphereGeometry(.18, 8, 6), M(k % 2 ? '#e86a9a' : '#f5f0f5'), x + Math.cos(a) * (W.r + 1.2) * f, y + .15, z + Math.sin(a) * (W.r + 1.2) * f); } }
  // tee sign: wooden post and board, stones and yellow flowers
  { const [x, y, z] = at(-8, -304); put(new THREE.BoxGeometry(.3 * f, 4 * f, .3 * f), M('#5c4630'), x, y + 2 * f, z);
    put(new THREE.BoxGeometry(3.2 * f, 2 * f, .3 * f), M('#6b5038'), x, y + 3.6 * f, z);
    for (let k = 0; k < 6; k++) put(new THREE.SphereGeometry(.35 * f, 6, 5), M('#f5c518', .7), x + (k - 2.5) * .7 * f, y + .4 * f, z + .8 * f); }
  return g;
}
