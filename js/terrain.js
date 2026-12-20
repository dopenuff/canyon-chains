/* Terrain sampling (heights used by physics) and terrain mesh build. Owner: Claude. */
/* ---------- terrain sampling ---------- */
let TG = null; // { x0, z0, sx, sz, nx, nz, h }
function hAt(x, z) {
  if (!TG) return 0;
  const fx = (x - TG.x0) / TG.sx, fz = (z - TG.z0) / TG.sz;
  if (fx < 0 || fz < 0 || fx >= TG.nx || fz >= TG.nz) return H.hf(x, z);
  const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz, w = TG.nx + 1, a = TG.h;
  const i = iz * w + ix;
  return lerp(lerp(a[i], a[i + 1], tx), lerp(a[i + w], a[i + w + 1], tx), tz);
}
function tNormal(x, z) {
  const e = .6, n = new THREE.Vector3(hAt(x - e, z) - hAt(x + e, z), 2 * e, hAt(x, z - e) - hAt(x, z + e));
  return n.normalize();
}
function buildTerrain(Hd) {
  const b = Hd.bounds, x0 = b[0] - 75, x1 = b[1] + 75, z0 = b[2] - 75, z1 = b[3] + 75;
  const sp_ = (x1 - x0) * (z1 - z0) > 120000 ? 1.5 : 1.2, nx = Math.ceil((x1 - x0) / sp_), nz = Math.ceil((z1 - z0) / sp_);
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, hs = new Float32Array(pos.count);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) + cx, z = pos.getZ(i) + cz, y = Hd.hf(x, z); hs[i] = y; pos.setY(i, y); }
  geo.translate(cx, 0, cz); geo.computeVertexNormals();
  TG = { x0, z0, sx: (x1 - x0) / nx, sz: (z1 - z0) / nz, nx, nz, h: hs };
  zoneAttr(geo, Hd);
  const near = new THREE.Mesh(geo, Hd.toyRoom ? landMat : zoneMat); near.castShadow = near.receiveShadow = true;
  if (Hd.toyRoom) return [near];
  // far land, fading into haze
  const fg = new THREE.PlaneGeometry(3400, 3400, 170, 170); fg.rotateX(-Math.PI / 2);
  const fp = fg.attributes.position;
  for (let i = 0; i < fp.count; i++) {
    const x = fp.getX(i) + Hd.center[0], z = fp.getZ(i) + Hd.center[1];
    const inside = x > x0 + 20 && x < x1 - 20 && z > z0 + 20 && z < z1 - 20;
    const d = Math.hypot(x - Hd.center[0], z - Hd.center[1]);
    fp.setY(i, Hd.hf(x, z) - (inside ? 6 : 0) + Math.max(0, d - 500) * .05 * (fbm3(x * .004, 2, z * .004, 3) + .4) * 2);
  }
  fg.translate(Hd.center[0], 0, Hd.center[1]); fg.computeVertexNormals();
  const far = new THREE.Mesh(fg, landMat); far.receiveShadow = true;
  return [near, far];
}

