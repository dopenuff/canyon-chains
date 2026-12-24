/* Loading a hole and collisions. Owner: Claude. */
/* ---------- world build ---------- */
let world = new THREE.Group(); scene.add(world);
let H, obs = [], basketPos, caveLight = null;
function loadHole(i) {
  scene.remove(world); world.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  world = new THREE.Group(); scene.add(world);
  falls = []; mists = []; caveLight = null;
  H = HOLES[i]; obs = (H.roof || []).slice();
  setAtmosphere(H);
  const P = H.pal;
  TU.uWl.value = H.wl; TU.uMoss.value = P.moss;
  { const T = H.tint || {}; TU.uRockT.value.set(...(T.rock || [1, 1, 1])); TU.uGroundT.value.set(...(T.ground || [1, 1, 1])); TU.uGrassT.value.set(...(T.grass || [1, 1, 1])); TU.uSpec.value = T.spec ?? 1; TU.uDry.value = T.dry || 0;
    waterMat.color.copy(C(T.water || '#1d3a36')); waterMat.emissive.copy(C(T.water || '#000000')).multiplyScalar(T.glow || 0);
    skyMat.color.copy(C(T.sky || '#ffffff')); }
  if (H.cave) { TU.uCave.value.set(H.cave[0], H.cave[1], H.cave[2], H.cave[3]); TU.uCaveTop.value = H.cave[4]; TU.uSkyL.value.set(...H.sky1); }
  else { TU.uCave.value.set(1e5, 1e5, 1e5, 1e5); TU.uCaveTop.value = -1e5; TU.uSkyL.value.set(1e5, 1e5, 1e5, 1e5); }
  world.add(...buildTerrain(H));
  const water = new THREE.Mesh(new THREE.PlaneGeometry(3400, 3400), waterMat);
  water.rotation.x = -Math.PI / 2; water.position.set(H.center[0], H.wl, H.center[1]); water.receiveShadow = true; world.add(water);
  for (const o of obs) world.add(rockBox(o));
  for (const [px, pz, pw, pd, py] of H.pools || []) { const pm = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), waterMat); pm.rotation.x = -Math.PI / 2; pm.position.set(px, py, pz); pm.receiveShadow = true; world.add(pm); }
  for (const f of H.falls) world.add(buildFall(H, f));
  for (const b of H.beams) world.add(lightBeam(H, b));
  TREES = []; TGRID = new Map(); meter.last = null; meter.key = ''; shotFb = null; shot = null; $('shot').className = '';
  world.add(forest(H));
  if (!H.noDress) { const dr = dressing(H); solidify(dr); world.add(dr); }
  world.add(obStakes(H));
  if (H.props) world.add(H.props(H));
  if (H.toyRoom) world.add(toyRoom(H));
  if (H.crystals) world.add(crystalField(H));
  if (H.rainbow) world.add(buildRainbow(H));
  basketPos = new THREE.Vector3(H.basket[0], hAt(H.basket[0], H.basket[1]) + (H.basketLift || 0), H.basket[1]); // basketLift: a raised basket (on a well roof)
  world.add(buildBasket(basketPos.x, basketPos.y, basketPos.z));
  world.add(buildBeacon(basketPos));
  buildMini();
  if (H.cave) {
    caveLight = new THREE.PointLight(C('#ffd29a'), 2.5, 30, 1.5);
    caveLight.position.set(basketPos.x + 2, basketPos.y + 5, basketPos.z + 3); world.add(caveLight);
  }
  const ty = hAt(H.tee[0], H.tee[1]);
  const tee = new THREE.Mesh(new THREE.BoxGeometry(1.6, .16, 3.6), new THREE.MeshStandardMaterial({ color: C('#8f8a80'), roughness: .85 }));
  tee.position.set(H.tee[0], ty + .02, H.tee[1] + 1); tee.receiveShadow = true; if (!H.edge) world.add(tee);
  renderer.compile(scene, camera);
}

/* ---------- collision with cave roof rocks ---------- */
function collide(p, rad) {
  let best = null;
  for (const o of obs) {
    const dx = p.x - o.c[0], dy = p.y - o.c[1], dz = p.z - o.c[2];
    const qx = clamp(dx, -o.h[0], o.h[0]), qy = clamp(dy, -o.h[1], o.h[1]), qz = clamp(dz, -o.h[2], o.h[2]);
    const ex = dx - qx, ey = dy - qy, ez = dz - qz, d = Math.hypot(ex, ey, ez);
    if (d >= rad) continue;
    let n, depth;
    if (d > 1e-5) { n = new THREE.Vector3(ex / d, ey / d, ez / d); depth = rad - d; }
    else {
      const px = o.h[0] - Math.abs(dx), py = o.h[1] - Math.abs(dy), pz = o.h[2] - Math.abs(dz);
      if (px < py && px < pz) { n = new THREE.Vector3(Math.sign(dx) || 1, 0, 0); depth = px + rad; }
      else if (py < pz) { n = new THREE.Vector3(0, Math.sign(dy) || 1, 0); depth = py + rad; }
      else { n = new THREE.Vector3(0, 0, Math.sign(dz) || 1); depth = pz + rad; }
    }
    if (!best || depth > best.depth) best = { n, depth };
  }
  return best;
}
function treeHit(p, v, F) {
  const cx = Math.floor(p.x / 10), cz = Math.floor(p.z / 10);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const list = TGRID.get((cx + i) + ',' + (cz + j)); if (!list) continue;
    for (const T of list) {
      const dx = p.x - T.x, dz = p.z - T.z, hd = Math.hypot(dx, dz), hy = p.y - T.y;
      if (hy < 0 || hy > T.sc * 1.05) continue;
      // trunk: solid, bounces off
      const tr = .03 * T.sc + DISC_R;
      if (hd < tr && hy < T.sc * .8) {
        const nx = dx / (hd || 1), nz = dz / (hd || 1), vn = v.x * nx + v.z * nz;
        p.x = T.x + nx * tr; p.z = T.z + nz * tr;
        if (vn < 0) { if (-vn > 2) sfx.thunk(); v.x -= 1.5 * vn * nx; v.z -= 1.5 * vn * nz; v.multiplyScalar(.45); }
        F.hits++; F.bank *= .3; continue;
      }
      // canopy: leaves and branches grab the disc
      let core;
      if (T.kind === 'pine') {
        const t = hy / T.sc; if (t < .2) continue;
        const R = ((1 - t) * .2 + .07) * T.rx; if (hd >= R) continue; core = hd / R;
      } else if (T.cyl) {   // dense woods (T.cyl): branches and undergrowth from 4 ft up, as wide as the crown, so a disc can't slip under the crowns
        // the leafy crown grabs a disc only where leaves are drawn (85% of the crown's reach, from a third of the height up);
        // below it, only the undergrowth close round the trunk does (Daniel, Dec 24: no hits on throws that clearly miss)
        const Rc = .33 * T.rx, R = hy > .33 * T.sc ? .85 * Rc : .5 * Rc;
        if (hy < 1.2 || hd >= R || Math.hypot(S.lie.x - T.x, S.lie.z - T.z) < Rc + 1) continue; core = hd / R;   // a disc lying under this tree can be thrown back out
      } else {
        const R = .33 * T.rx, dd = Math.hypot(dx, p.y - (T.y + .64 * T.sc), dz); if (dd >= R) continue; core = dd / R;
      }
      if (v.length() < 2.5) { F.dropThrough = true; return; } // slowed to a crawl in the branches: it falls out to the ground
      if (!F.inLeaves) { F.inLeaves = true; sfx.leaves && sfx.leaves(); }
      const k = core < .55 ? .9 : .975;
      v.multiplyScalar(k); v.x += (Math.random() - .5) * .6; v.z += (Math.random() - .5) * .6;
      F.hits = Math.max(F.hits, 1); F.bank *= .97;
      return;
    }
  }
  F.inLeaves = false;
}
function outOfBounds(x, z) { const b = H.bounds; return x < b[0] || x > b[1] || z < b[2] || z > b[3]; } // the hole's own OB shape (H.obAt) is checked where the disc comes to rest, via lieKind

