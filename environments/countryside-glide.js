/* Countryside Glide: a par 4 on a Kentucky farm (GitHub issue #4, reworked Dec 23 to Daniel's concept picture).
   Two parts, kept apart on purpose:
   1. CG: gameplay geometry and collision (owner: Claude). Measured in FEET (x = east/right, y = forward/north
      from the tee); cgP() turns feet into engine meters (z = -y). Change these only with a re-test of the throws.
   2. cgScenery(): placeholder art at real-world sizes (owner: ChatGPT/Codex). Replace any of it freely; keep
      each object on its anchor in CG.anchors. The colliders in cgColliders() don't depend on the art.
   Real sizes used (Dec 23 research): farm lane 10-12 ft wide with two wheel ruts and a grass middle; a 75 hp
   utility tractor about 13.5 ft long (17 ft with the loader), 6.5 ft wide, 9 ft to the cab roof, rear tires
   about 4.8 ft tall; gambrel barn 36 x 48 ft with 11 ft walls and a 28 ft ridge; 3-rail farm fence about 4 ft
   tall with posts every 10 ft; two-storey farmhouse 40 x 30 ft. */

const cgP = (x, y) => [x / FT, -y / FT];
const CG = {
  tee: [0, 0], basket: [-10, 672],
  // the farm lane: an S that winds left past the barn, right around the tractor, left again, then carries on
  // right to the farmhouse; the wishing well sits back to the left of that last turn
  road: [[0, 0], [4, 70], [-6, 150], [-34, 230], [-44, 300], [-30, 365], [2, 420], [22, 480], [26, 540], [10, 600], [14, 650], [55, 695], [115, 725], [170, 740], [190, 742]],
  roadW: 10, shoulder: 8,
  // tractor parked on the grass right of the lane, nose (loader) north; a 7 ft gap to the pasture fence
  tractor: { c: [22, 425], w: 6.5, l: 17, h: 9 },
  // pasture fence: follows the lane on the right, pinches in beside the tractor, then turns east past the well
  fence: [[30, -40], [34, 70], [26, 150], [4, 230], [-4, 300], [12, 365], [32.3, 425], [50, 480], [58, 540], [48, 600], [66, 640], [110, 655], [320, 662]],
  fenceH: 4,
  // a row of four trees angling from the middle up toward the well: it blocks the straight line to the well
  treeLine: [[8, 470], [-10, 535], [-24, 598], [-42, 652]], lineTree: { h: 72, spread: 52 },   // mature oaks, 70+ ft
  margins: [],
  barn: { c: [-72, 135], w: 60, l: 40, wall: 14, ridge: 36 },     // w along x; the gable end with the doors faces the lane (east)
  bales: [[-38, 100], [-44, 112], [-34, 114]],
  // sunflower field on the left: its edge starts near the barn and angles away left as it goes north
  field: { edge: [[-70, 120], [-150, 690]], west: -420 },
  house: { c: [205, 785], w: 40, l: 30, wall: 20, ridge: 31 },
  pickup: { c: [160, 702], w: 6.7, l: 19, h: 6.3 },
  bigTree: [250, 830],
  well: { r: 2.7, wallH: 2.5, roofY: 4.6, roofH: 1.2, roofW: 7.5 },
  basketLift: 1.3,                                                 // m: the basket stands on the well roof, chains above it
  obRoad: 220                                                      // ft from the lane: past this is the property margin (OB)
};
// trees on the property margins: woods behind the barn, a row past the farmhouse, the far side of the pasture
for (let y = -60; y <= 110; y += 28) CG.margins.push([-120 - (Math.abs(y) % 3) * 9, y]);
for (let x = -150; x <= 140; x += 34) CG.margins.push([x, 800 + (Math.abs(x) % 4) * 6]);
for (let y = 60; y <= 640; y += 40) CG.margins.push([320 + (y % 5) * 3, y]);

/* a smooth lane: Catmull-Rom through the points, sampled evenly (feet) */
CG.lane = (() => {
  const c = new THREE.CatmullRomCurve3(CG.road.map(([x, y]) => new THREE.Vector3(x, 0, y)), false, 'centripetal');
  return c.getSpacedPoints(130).map(p => [p.x, p.z]);
})();
const cgLerpX = (P, y) => { // x on a polyline (sorted by y) at height y
  for (let i = 0; i < P.length - 1; i++) { const [x0, y0] = P[i], [x1, y1] = P[i + 1]; if (y >= y0 && y <= y1) return x0 + (x1 - x0) * (y - y0) / ((y1 - y0) || 1); }
  return y < P[0][1] ? P[0][0] : P[P.length - 1][0];
};

/* scenery anchors in engine meters (what the art hangs on) */
CG.anchors = {
  lane: CG.lane.map(([x, y]) => cgP(x, y)),
  tractor: cgP(...CG.tractor.c), barn: cgP(...CG.barn.c), house: cgP(...CG.house.c), pickup: cgP(...CG.pickup.c),
  well: cgP(...CG.basket), treeLine: CG.treeLine.map(p => cgP(...p)), margins: CG.margins.map(p => cgP(...p)),
  fence: CG.fence.map(p => cgP(...p)), bales: CG.bales.map(p => cgP(...p)), bigTree: cgP(...CG.bigTree)
};

CG.laneCoarse = CG.anchors.lane.filter((p, i, A) => i % 8 === 0 || i === A.length - 1);
/* distance to the lane (m), from a 2 m lookup grid built once: the terrain asks for it hundreds of thousands
   of times while the hole is built, and measuring against every lane segment each time took ~10 s on a phone */
const cgLaneD = (() => {
  const X0 = -135, Z0 = -270, S = 2, NX = 124, NZ = 150; let T = null;
  return (x, z) => {
    const fx = (x - X0) / S, fz = (z - Z0) / S;
    if (fx < 0 || fz < 0 || fx >= NX - 1 || fz >= NZ - 1) return polyInfo(x, z, CG.laneCoarse).d;   // far away: a coarser lane is plenty
    if (!T) { T = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) T[j * NX + i] = polyInfo(X0 + i * S, Z0 + j * S, CG.anchors.lane).d; }
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * NX + i;
    return (T[k] * (1 - u) + T[k + 1] * u) * (1 - v) + (T[k + NX] * (1 - u) + T[k + NX + 1] * u) * v;
  };
})();

/* out of bounds: the pasture (right of the fence), the sunflower field and the property margins. No stakes:
   the fence and the crop are the line. */
function cgInPasture(xf, yf) {
  const F = CG.fence, top = F.findIndex(p => p[0] > 75 && p[1] > 640);
  if (yf < F[0][1] || xf > 340) return false;
  if (yf <= 640) return xf > cgLerpX(F.slice(0, top), yf);
  if (xf < 70) return false;
  const [a, b] = xf < 110 ? [F[top - 1], F[top]] : [F[top], F[top + 1]];
  return yf < a[1] + (b[1] - a[1]) * (xf - a[0]) / (b[0] - a[0]);
}
function cgInField(xf, yf) {
  const E = CG.field.edge; if (yf < E[0][1] || yf > E[1][1]) return false;
  return xf < cgLerpX(E, yf) && xf > CG.field.west;
}
function cgOB(x, z) {
  const xf = x * FT, yf = -z * FT;
  if (cgInPasture(xf, yf) || cgInField(xf, yf)) return true;
  return cgLaneD(x, z) * FT > CG.obRoad && Math.hypot(x - CG.anchors.well[0], z - CG.anchors.well[1]) * FT > 120;
}

/* colliders: boxes { c: center, h: half size } in meters, and trees in the shared TREES grid */
function cgBox(cx, cy, w, l, h, y0) { // footprint in feet (w along x, l along y), height h, base y0 above the ground (feet)
  const x = cx / FT, z = -cy / FT, y = hAt(x, z) + (y0 || 0) / FT;
  return { c: [x, y + h / FT / 2, z], h: [w / FT / 2, h / FT / 2, l / FT / 2] };
}
function cgColliders() {
  const out = [], T = CG.tractor, B = CG.barn, Hs = CG.house, Pk = CG.pickup;
  out.push(cgBox(T.c[0], T.c[1] - 1.5, T.w, 14, 5.2));                        // body, wheels and hood
  out.push(cgBox(T.c[0], T.c[1] - 4, 5, 5, 9));                               // cab
  out.push(cgBox(T.c[0], T.c[1] + 7.2, 7.5, 2.6, 2.6));                       // loader bucket
  out.push(cgBox(B.c[0], B.c[1], B.w, B.l, B.wall));                          // barn walls
  out.push(cgBox(B.c[0], B.c[1], B.w, B.l * .7, (B.ridge - B.wall) * .8, B.wall)); // barn roof
  out.push(cgBox(Hs.c[0], Hs.c[1], Hs.w, Hs.l, Hs.wall));
  out.push(cgBox(Hs.c[0], Hs.c[1], Hs.w, Hs.l * .55, Hs.ridge - Hs.wall, Hs.wall));
  out.push(cgBox(Pk.c[0], Pk.c[1], Pk.w, Pk.l, Pk.h));
  // the fence: short pieces every 3 ft so the wall follows its curve
  const F = CG.fence;
  for (let i = 0; i < F.length - 1; i++) {
    const [x0, y0] = F[i], [x1, y1] = F[i + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3);
    for (let k = 0; k < n; k++) { const t = (k + .5) / n; out.push(cgBox(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 1.6, 1.6, CG.fenceH)); }
  }
  // the well: stone ring and the little roof under the basket
  const [wx, wz] = CG.anchors.well, wy = hAt(wx, wz), W = CG.well;
  out.push({ c: [wx, wy + W.wallH / FT / 2, wz], h: [W.r / FT, W.wallH / FT / 2, W.r / FT] });
  out.push({ c: [wx, wy + W.roofY / FT, wz], h: [W.roofW / FT / 2, W.roofH / FT / 2, W.roofW / FT / 2] });
  return out;
}
function cgTrees() {
  const add = (x, z, sc, rx) => { const T = { x, y: hAt(x, z), z, sc, rx, kind: 'round' }; TREES.push(T); const k = treeKey(x, z); if (!TGRID.has(k)) TGRID.set(k, []); TGRID.get(k).push(T); return T; };
  const L = CG.lineTree, out = [];
  for (const [x, z] of CG.anchors.treeLine) out.push(add(x, z, L.h / FT, L.spread / FT / .66));
  for (const [x, z] of CG.anchors.margins) out.push(add(x, z, (62 + Math.abs(Math.sin(x * 7 + z)) * 26) / FT, 50 / FT / .66));
  out.push(add(...CG.anchors.bigTree, 85 / FT, 70 / FT / .66));
  return out;
}

const COUNTRYSIDE_GLIDE = {
  name: 'Countryside Glide', par: 4, wl: -50,
  tee: cgP(...CG.tee), basket: cgP(...CG.basket), line: CG.laneCoarse, center: cgP(0, 380),
  bounds: [-430 / FT, 340 / FT, -870 / FT, 70 / FT], fw: (CG.roadW / 2 + CG.shoulder) / FT, greenR: 9, noDress: true, mowK: .7,
  obAt: cgOB, basketLift: CG.basketLift, traps: [], beams: [], falls: [],
  tip: 'Par 4. Follow the farm lane to the wishing well by the farmhouse.',
  hf(x, z) { // gentle rolling farmland; the lane sits slightly crowned
    const d = cgLaneD(x, z), yf = -z * FT;
    // along the lane: it dips into a hollow past the barn and climbs a low rise near the tractor (about +-8 ft)
    let h = 5 + 2.4 * Math.sin(yf / 520 * Math.PI * 2 + .6) + .9 * Math.sin(yf / 190 + 1.3);
    // across: the ground climbs away from the lane into rounded hills 20 to 40 ft high
    const side = Math.max(0, d - 4), hill = 7 + 5 * (.5 + .5 * Math.sin(x * .02 + z * .013)) + 2.5 * fbm3(x * .008, 3, z * .008, 2);
    h += hill * (1 - Math.exp(-side / 38)) * (.75 + .25 * Math.sin(yf / 140));
    h += .25 * fbm3(x * .05, 31, z * .05, 3);
    h += .08 * (1 - sst(0, 1.8, d));              // a slightly crowned lane
    // a level patch for the tee pad and a gently flattened green around the well
    const [wx, wz] = CG.anchors.well, dw = Math.hypot(x - wx, z - wz), dt = Math.hypot(x, z);
    h += (COUNTRYSIDE_GLIDE.hWell - h) * (1 - sst(9, 26, dw)) + (5.4 - h) * (1 - sst(3, 10, dt));
    return h;
  },
  fog: ['#d8e6ea', .0013], fogSun: '#ffe9bf', sunCol: '#fff0cf',
  pal: { moss: .1 }, tint: { ground: [1.1, 1.16, .86], water: '#2a5a55', sky: '#f4f8ff' },
  forest: { n: 0, kind: 'round', palette: ['#4a7a2e'] },
  hWell: 7,                                        // m: height of the level ground around the well
  props(Hd) {
    obs.push(...cgColliders());
    return cgScenery(Hd, cgTrees());
  }
};

/* ---------- placeholder art at real sizes (ChatGPT/Codex: replace freely) ---------- */
function cgScenery(Hd, trees) {
  const g = new THREE.Group(), f = 1 / FT, M = (c, r) => new THREE.MeshStandardMaterial({ color: C(c), roughness: r ?? .85 });
  const put = (geo, m, x, y, z, ry) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (ry) o.rotation.y = ry; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const at = (xf, yf) => { const [x, z] = cgP(xf, yf); return [x, hAt(x, z), z]; };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // lane: gravel bed, two worn wheel ruts 6 ft apart and a grassy middle strip
  const ribbon = (a, b, m, lift) => {
    const P = CG.anchors.lane, v = [], idx = [];
    P.forEach(([x, z], i) => {
      const [ax, az] = P[Math.max(0, i - 1)], [bx, bz] = P[Math.min(P.length - 1, i + 1)], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
      for (const s of [a, b]) { const px = x - dz / L * s * f, pz = z + dx / L * s * f; v.push(px, hAt(px, pz) + lift, pz); }
      if (i) { const k = (i - 1) * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const o = new THREE.Mesh(geo, m); o.material.side = THREE.DoubleSide; o.receiveShadow = true; g.add(o);
  };
  const hw = CG.roadW / 2;
  ribbon(-hw - 1, hw + 1, M('#8a7a58'), .03); ribbon(-hw, hw, M('#a8916a'), .05);
  ribbon(-3.9, -2.1, M('#7d6648'), .07); ribbon(2.1, 3.9, M('#7d6648'), .07); ribbon(-1.1, 1.1, M('#6f8a3e'), .08);

  // tractor: orange 75 hp utility tractor with a front loader, nose north
  { const T = CG.tractor, [x, y, z] = at(...T.c), o = M('#e0661c', .55), blk = M('#222423', .9),
      gl = new THREE.MeshStandardMaterial({ color: C('#9fb7c4'), roughness: .15, metalness: .3, transparent: true, opacity: .55 });
    const tg = new THREE.Group(); tg.position.set(x, y, z); g.add(tg);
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
    p(new THREE.BoxGeometry(7.5 * f, 2.2 * f, 2.4 * f), M('#9a9e9c', .5), 0, 1.2, 8.3); }  // bucket

  // fence: 3-rail wood fence, 4 ft posts every 10 ft
  { const post = M('#6b5640', .9), F = CG.fence, posts = [];
    for (let i = 0; i < F.length - 1; i++) {
      const [x0, y0] = F[i], [x1, y1] = F[i + 1], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 10));
      for (let k = i ? 1 : 0; k <= n; k++) posts.push([x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n]);
    }
    const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pv = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0);
    const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(.45 * f, 4.3 * f, .45 * f), post, posts.length);
    posts.forEach(([xf, yf], k) => { const [x, y, z] = at(xf, yf); mt.makeTranslation(x, y + 2.1 * f, z); pm.setMatrixAt(k, mt); });
    pm.castShadow = true; g.add(pm);
    const rm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .35 * f, .25 * f), post, (posts.length - 1) * 3);
    for (let k = 0; k < posts.length - 1; k++) {
      const [ax, ay, az] = at(...posts[k]), [bx, by, bz] = at(...posts[k + 1]), L = Math.hypot(bx - ax, bz - az);
      q.setFromAxisAngle(UPV, Math.atan2(-(bz - az), bx - ax)); s.set(L, 1, 1);
      for (let r = 0; r < 3; r++) { pv.set((ax + bx) / 2, (ay + by) / 2 + (1.2 + r * 1.2) * f, (az + bz) / 2); mt.compose(pv, q, s); rm.setMatrixAt(k * 3 + r, mt); }
    }
    rm.castShadow = true; g.add(rm); }

  // gambrel barn: red walls, grey metal roof, white X doors on the gable end facing the lane
  { const B = CG.barn, [x, y, z] = at(...B.c), W = B.l, L = B.w, sh = new THREE.Shape(), gp = [[W / 2, B.wall], [W * .34, B.wall + 10], [0, B.ridge]];
    sh.moveTo(-W / 2 * f, 0); sh.lineTo(W / 2 * f, 0);
    for (const [a, b] of gp) sh.lineTo(a * f, b * f);
    for (const [a, b] of gp.slice(0, 2).reverse()) sh.lineTo(-a * f, b * f);
    sh.closePath();
    // the gable profile is drawn across the barn's width (36 ft, along y) and extruded along its length (48 ft, along x)
    const body = new THREE.ExtrudeGeometry(sh, { depth: L * f, bevelEnabled: false }).translate(0, 0, -L * f / 2).rotateY(Math.PI / 2);
    put(body, M('#a3311f', .9), x, y, z);
    const rf = M('#8c9196', .45);
    for (const sg of [-1, 1]) for (let i = 0; i < 2; i++) {
      const [ax, ay] = gp[i], [bx, by] = gp[i + 1], len = Math.hypot(ax - bx, ay - by) * f + .25;
      const r = put(new THREE.BoxGeometry(L * f + .5, .12, len), rf, x, y + (ay + by) / 2 * f + .08, z + sg * (ax + bx) / 2 * f);
      r.rotation.x = -sg * Math.atan2(ay - by, ax - bx);
    }
    const wh = M('#f3efe6', .7), door = new THREE.Group(); door.position.set(x + L / 2 * f + .03, y, z); g.add(door);
    const dp = (geo, py, pz, rx) => { const q = new THREE.Mesh(geo, wh); q.position.set(0, py, pz); if (rx) q.rotation.x = rx; door.add(q); };
    const dw = 6 * f, dh = 10 * f;
    for (const sz of [-1, 1]) { dp(new THREE.BoxGeometry(.1, dh, .25), dh / 2, sz * dw * 2); dp(new THREE.BoxGeometry(.1, dh * 1.25, .2), dh / 2, sz * dw, sz * .62); }
    dp(new THREE.BoxGeometry(.1, .25, dw * 4), dh, 0); dp(new THREE.BoxGeometry(.1, .25, dw * 4), .1, 0); dp(new THREE.BoxGeometry(.1, dh, .2), dh / 2, 0);
    dp(new THREE.BoxGeometry(.1, 3.5 * f, 3.5 * f), (B.wall + 6) * f, 0);   // hay loft door
    for (const [bx, by] of CG.bales) { const [px, py, pz] = at(bx, by); put(new THREE.CylinderGeometry(2.5 * f, 2.5 * f, 4.5 * f, 18).rotateZ(Math.PI / 2), M('#d7b25c', .95), px, py + 2.5 * f, pz, bx * .3); } }

  // farmhouse: white two-storey with a grey roof and a front porch facing the lane (south)
  { const Hs = CG.house, [x, y, z] = at(...Hs.c), wh = M('#f4f1ea', .8), front = z + Hs.l / 2 * f;
    put(new THREE.BoxGeometry(Hs.w * f, Hs.wall * f, Hs.l * f), wh, x, y + Hs.wall * f / 2, z);
    const roof = put(new THREE.CylinderGeometry(1, 1, 1, 3, 1).rotateZ(Math.PI / 2), M('#555a60', .6), x, y + (Hs.wall + 3.4) * f, z);
    roof.scale.set((Hs.w + 2) * f, (Hs.ridge - Hs.wall) * f * .72, (Hs.l + 3) * f * .58);
    const dark = M('#2c3238', .4);
    for (let i = -2; i <= 2; i++) for (const fl of [5, 14]) put(new THREE.BoxGeometry(3 * f, 4.5 * f, .2), dark, x + i * 7.5 * f, y + fl * f, front + .05);
    put(new THREE.BoxGeometry(Hs.w * f, .3, 8 * f), wh, x, y + 9 * f, front + 4 * f);
    for (let i = -2; i <= 2; i++) put(new THREE.BoxGeometry(.18, 9 * f, .18), wh, x + i * 9.5 * f, y + 4.5 * f, front + 7.5 * f);
    put(new THREE.BoxGeometry(Hs.w * f, .5 * f, 8 * f), M('#8a7f73'), x, y + .08, front + 4 * f); }
  // pickup truck parked by the lane
  { const P = CG.pickup, [x, y, z] = at(...P.c);
    put(new THREE.BoxGeometry(P.w * f, 2.6 * f, P.l * f), M('#b8bdc2', .4), x, y + 2.8 * f, z);
    put(new THREE.BoxGeometry(P.w * f * .95, 2.2 * f, 6 * f), M('#3c4a55', .3), x, y + 5.2 * f, z + 1 * f);
    for (const sx of [-1, 1]) for (const sz of [-6, 6]) put(new THREE.CylinderGeometry(1.4 * f, 1.4 * f, .8 * f, 14).rotateZ(Math.PI / 2), M('#1f1f1f'), x + sx * 3 * f, y + 1.4 * f, z + sz * f); }

  // sunflower field: real-height sunflowers (5-8 ft) along the angled edge, a crop surface behind
  { const E = CG.field.edge, pts = [];
    for (let yf = E[0][1] + 2; yf < E[1][1]; yf += 3) { const ex = cgLerpX(E, yf); for (let d = 2; d < 60; d += 3) pts.push([ex - d + (rnd() - .5) * 1.2, yf + (rnd() - .5) * 1.2]); }
    const stem = new THREE.InstancedMesh(new THREE.CylinderGeometry(.03, .04, 1, 5).translate(0, .5, 0), M('#4f7a2a'), pts.length);
    const head = new THREE.InstancedMesh(new THREE.CylinderGeometry(.32, .32, .08, 12).rotateX(Math.PI / 2 - .3), M('#f2b51c', .6), pts.length);
    const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pv = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0);
    pts.forEach(([xf, yf], k) => { const [x, y, z] = at(xf, yf), ht = (5 + rnd() * 3) * f;
      s.set(1, ht, 1); pv.set(x, y, z); mt.compose(pv, q.identity(), s); stem.setMatrixAt(k, mt);
      const hs = .8 + rnd() * .4; s.set(hs, hs, hs); pv.set(x, y + ht, z); q.setFromAxisAngle(UPV, (rnd() - .5) * .5); mt.compose(pv, q, s); head.setMatrixAt(k, mt); });
    head.castShadow = true; g.add(stem, head);
    const geo = new THREE.BufferGeometry(), v = [], idx = [];
    for (let i = 0, yf = E[0][1]; yf <= E[1][1]; yf += 20, i++) {
      for (const xf of [cgLerpX(E, yf) - 58, CG.field.west]) { const [x, y, z] = at(xf, yf); v.push(x, y + 6 * f, z); }
      if (i) { const k = (i - 1) * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: C('#d8b52a'), roughness: .9, side: THREE.DoubleSide }))); }

  // cows grazing in the pasture, away from the throwing lanes (about 8 ft long, 5 ft at the shoulder)
  for (const [cx, cy, ry] of [[140, 380, .4], [190, 520, -.8], [120, 210, 1.9]]) {
    const cg = new THREE.Group(), [x, y, z] = at(cx, cy), w = M('#f4f2ee'), b = M('#1d1d1d');
    cg.position.set(x, y, z); cg.rotation.y = ry; g.add(cg);
    const p = (geo, m, px, py, pz) => { const q = new THREE.Mesh(geo, m); q.position.set(px * f, py * f, pz * f); q.castShadow = true; cg.add(q); };
    p(new THREE.BoxGeometry(2.6 * f, 2.6 * f, 6 * f), w, 0, 3.4, 0); p(new THREE.BoxGeometry(1.4 * f, 1.6 * f, 2.2 * f), b, 0, 3.6, -3.8);
    p(new THREE.BoxGeometry(2.7 * f, 1.4 * f, 2 * f), b, 0, 3.9, .5);
    for (const sx of [-1, 1]) for (const sz of [-2, 2]) p(new THREE.BoxGeometry(.5 * f, 2.2 * f, .5 * f), w, sx * .9, 1.1, sz);
  }

  // trees: trunk with a cluster of leafy balls (canopy matches the collider)
  const trunkM = M('#5a4430'), leafA = M('#3f6a2a'), leafB = M('#4d7a32');
  for (const T of trees) {
    put(new THREE.CylinderGeometry(.03 * T.sc + .08, .045 * T.sc + .12, T.sc * .66, 8), trunkM, T.x, T.y + T.sc * .33, T.z);
    const R = .33 * T.rx, cy = T.y + .64 * T.sc;
    put(new THREE.SphereGeometry(R * .8, 12, 9), leafA, T.x, cy, T.z);
    for (let k = 0; k < 5; k++) { const a = k * 1.256 + T.x; put(new THREE.SphereGeometry(R * .55, 10, 8), k % 2 ? leafA : leafB, T.x + Math.cos(a) * R * .55, cy + (k % 3 - 1) * R * .25, T.z + Math.sin(a) * R * .55); }
  }
  // wishing well: stone ring, two posts, little shingled roof (the basket stands above it), flowers
  { const [x, z] = CG.anchors.well, y = hAt(x, z), W = CG.well;
    put(new THREE.CylinderGeometry(W.r * f, W.r * f * 1.05, W.wallH * f, 20), M('#8d887a'), x, y + W.wallH * f / 2, z);
    for (const sx of [-1, 1]) put(new THREE.BoxGeometry(.12, W.roofY * f, .12), M('#66513b'), x + sx * W.r * f * .9, y + W.roofY * f / 2, z);
    const r = put(new THREE.CylinderGeometry(0, 1, 1, 4, 1).rotateY(Math.PI / 4), M('#5a4330'), x, y + W.roofY * f, z); r.scale.set(W.roofW * f * .75, W.roofH * f, W.roofW * f * .75);
    for (let k = 0; k < 10; k++) { const a = k * .63; put(new THREE.SphereGeometry(.18, 8, 6), M(k % 2 ? '#e86a9a' : '#f5f0f5'), x + Math.cos(a) * (W.r + 1.2) * f, y + .15, z + Math.sin(a) * (W.r + 1.2) * f); } }
  return g;
}
