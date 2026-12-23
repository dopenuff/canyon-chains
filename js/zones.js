/* Golf-style zones on every hole (Daniel, Dec 20): green, mowed fairway, rough, themed traps and out of bounds.
   Owner: Claude (rules). A hole can set: fw (fairway half width, m), greenR, obD (out-of-bounds distance from the
   line), obLines (extra in-bounds lines, e.g. a shortcut), traps [[x, z, rx, rz]], trap { name, color },
   mowK (how strongly mowed grass shows), noOB (island holes: a miss is already a re-tee). */
const TRAP_DEFAULT = { name: 'sand trap', color: '#d9c48f' };
function zoneAt(x, z, Hd) {
  Hd = Hd || H;
  const L = Hd.line || [Hd.tee, Hd.basket];
  let d = polyInfo(x, z, L).d;
  for (const extra of Hd.obLines || []) d = Math.min(d, polyInfo(x, z, extra).d);
  const fw = Hd.fw || 12, gR = Hd.greenR || 9, obD = Hd.obD || 42;
  const db = Math.hypot(x - Hd.basket[0], z - Hd.basket[1]), dt = Math.hypot(x - Hd.tee[0], z - Hd.tee[1]);
  const green = 1 - sst(gR - 1.5, gR + 1.5, db), teeBox = 1 - sst(4, 7, dt);
  const fair = 1 - sst(fw - 2, fw + 2, polyInfo(x, z, L).d);
  const mow = Math.max(green, fair * .65, teeBox * .8);
  let trap = 0;
  for (const [tx, tz, rx, rz] of Hd.traps || []) {
    const e = Math.hypot((x - tx) / rx, (z - tz) / rz) + fbm3(x * .25, 41, z * .25, 2) * .12;
    trap = Math.max(trap, 1 - sst(.85, 1.02, e));
  }
  const noOB = Hd.noOB || Hd.island;
  // a hole can define its own out-of-bounds shape (obAt): fences and crop edges are the line, so no painted line or stakes
  const ob = noOB ? 0 : Hd.obAt ? (Hd.obAt(x, z) ? 1 : 0) : sst(obD - .6, obD + .6, d);
  const line = noOB || Hd.obAt ? 0 : 1 - sst(.15, .95, Math.abs(d - obD));
  return { mow, trap, ob, line, rough: (1 - mow) * (1 - ob) };
}
function lieKind(x, z) {
  const Z = zoneAt(x, z);
  if (Z.ob > .5) return 'ob';
  if (Z.trap > .5) return 'trap';
  if (Math.hypot(x - H.basket[0], z - H.basket[1]) < (H.greenR || 9)) return 'green';
  if (Z.mow > .4) return 'fairway';
  return 'rough';
}
const LIE_NAMES = { green: 'Green', fairway: 'Fairway', rough: 'Rough', ob: 'Out of bounds' };
function lieName(k) { return k === 'trap' ? (H.trap || TRAP_DEFAULT).name.replace(/^./, c => c.toUpperCase()) : LIE_NAMES[k]; }

/* terrain paint: the land shader from materials.js, plus the zones read from a vertex attribute */
const ZU = { uTrapC: { value: new THREE.Color() }, uMowK: { value: 1 } };
const zoneMat = landMat.clone();
zoneMat.onBeforeCompile = sh => {
  landMat.onBeforeCompile(sh);
  Object.assign(sh.uniforms, ZU);
  sh.vertexShader = 'attribute vec4 zone;varying vec4 vZone;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvZone=zone;');
  sh.fragmentShader = 'varying vec4 vZone;uniform vec3 uTrapC;uniform float uMowK;\n' + sh.fragmentShader.replace('diffuseColor.rgb=col_;', `{float fl_=1.-rockW_;
float st_=.5+.5*sin(dot(P_.xz,vec2(.6,.8))*1.25);
vec3 mowC_=col_*mix(vec3(.95,1.06,.9),vec3(1.05,1.16,.98),st_);
col_=mix(col_,col_*vec3(.84,.88,.76),(1.-vZone.x)*(1.-vZone.z)*.35*fl_*uMowK);
col_=mix(col_,mowC_,vZone.x*fl_*uMowK);
col_=mix(col_,uTrapC*(.82+.36*macro_)*(.9+.2*mac2_),vZone.y*fl_);
col_=mix(col_,col_*vec3(.74,.7,.66),vZone.z*.55*fl_);
col_=mix(col_,vec3(.93,.93,.9),vZone.w*fl_*.95);}
diffuseColor.rgb=col_;`);
};
zoneMat.customProgramCacheKey = () => 'land-zones';
function zoneAttr(geo, Hd) {
  const pos = geo.attributes.position, a = new Float32Array(pos.count * 4);
  for (let i = 0; i < pos.count; i++) { const Z = zoneAt(pos.getX(i), pos.getZ(i), Hd); a[i * 4] = Z.mow; a[i * 4 + 1] = Z.trap; a[i * 4 + 2] = Z.ob; a[i * 4 + 3] = Z.line; }
  geo.setAttribute('zone', new THREE.BufferAttribute(a, 4));
  ZU.uTrapC.value.copy(C((Hd.trap || TRAP_DEFAULT).color)); ZU.uMowK.value = Hd.mowK ?? 1;
}
/* white stakes with red tops along the out-of-bounds line */
function obStakes(Hd) {
  const g = new THREE.Group(); if (Hd.noOB || Hd.island || Hd.obAt) return g;
  const b = Hd.bounds, obD = Hd.obD || 42, pts = [];
  for (let x = b[0]; x <= b[1]; x += 2) for (let z = b[2]; z <= b[3]; z += 2) {
    let d = polyInfo(x, z, Hd.line || [Hd.tee, Hd.basket]).d; for (const e of Hd.obLines || []) d = Math.min(d, polyInfo(x, z, e).d);
    if (Math.abs(d - obD) > 1 || hAt(x, z) < Hd.wl + .2 || tNormal(x, z).y < .75) continue;
    if (pts.some(p => Math.hypot(p[0] - x, p[1] - z) < 7)) continue;
    pts.push([x, z]);
  }
  const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(.05, .06, 1.1, 6).translate(0, .55, 0), new THREE.MeshStandardMaterial({ color: C('#f4f2ec'), roughness: .6 }), pts.length);
  const cap = new THREE.InstancedMesh(new THREE.CylinderGeometry(.065, .065, .22, 6).translate(0, 1.0, 0), new THREE.MeshStandardMaterial({ color: C('#d33a2a'), roughness: .5 }), pts.length);
  const m = new THREE.Matrix4();
  pts.forEach(([x, z], k) => { m.makeTranslation(x, hAt(x, z) - .05, z); post.setMatrixAt(k, m); cap.setMatrixAt(k, m); });
  post.castShadow = true; g.add(post, cap);
  return g;
}
/* scenery rocks and logs are solid: one box per rock, a row of boxes along each log */
function solidify(group) {
  const im = new THREE.Matrix4(), v = new THREE.Vector3(), lb = new THREE.Box3();
  group.traverse(o => {
    if (!o.isInstancedMesh || !o.castShadow) return;
    o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox, sz = bb.getSize(new THREE.Vector3());
    for (let k = 0; k < o.count; k++) {
      o.getMatrixAt(k, im);
      const long = sz.x > 2.5 * Math.max(sz.y, sz.z);
      if (long) { // a log: boxes along its length
        const r = Math.max(sz.y, sz.z) / 2, n = Math.max(2, Math.ceil(sz.x / (2 * r)));
        for (let i = 0; i <= n; i++) {
          v.set(lerp(bb.min.x, bb.max.x, i / n), (bb.min.y + bb.max.y) / 2, (bb.min.z + bb.max.z) / 2).applyMatrix4(im);
          const s = new THREE.Vector3().setFromMatrixScale(im), rr = r * Math.max(s.y, s.z) * .85;
          if (rr > .12) obs.push({ c: [v.x, v.y, v.z], h: [rr, rr, rr] });
        }
      } else {
        lb.copy(bb).applyMatrix4(im); const c = lb.getCenter(new THREE.Vector3()), hs = lb.getSize(new THREE.Vector3()).multiplyScalar(.5 * .72);
        if (Math.max(hs.x, hs.y, hs.z) > .2) obs.push({ c: [c.x, c.y, c.z], h: [hs.x, hs.y, hs.z] });
      }
    }
  });
}
