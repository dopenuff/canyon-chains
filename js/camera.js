/* Camera and render loop. Owner: Claude. */
/* ---------- camera ---------- */
const camPos = new THREE.Vector3(0, 20, 6), camLook = new THREE.Vector3(0, 10, -20), camDir = new THREE.Vector3(0, 0, -1);
let camLerp = 1, camSnap = true, baseFov = 56, timeScale = 1;
function safeCam(target, from) {
  const t = target.clone();
  for (let i = 0; i < 12; i++) { if (!collide(t, .8) && t.y > hAt(t.x, t.z) + 1.2) break; t.lerp(from, .2); t.y = Math.max(t.y, hAt(t.x, t.z) + 1.3); }
  return t;
}
function updateCamera() {
  let want, look;
  if (mode === 'flight' || mode === 'result' || mode === 'card') {
    const F = flight, hv = new THREE.Vector3(F.v.x, 0, F.v.z);
    if (hv.lengthSq() > .5) hv.normalize(); else hv.copy(camDir);
    camDir.lerp(hv, .035).normalize();
    want = F.p.clone().addScaledVector(camDir, -7); want.y = F.p.y + 2.6;
    look = F.p.clone().addScaledVector(camDir, 6);
    const bx = H.basket[0], bz = H.basket[1], by = hAt(bx, bz), bd = Math.hypot(F.p.x - bx, F.p.z - bz);
    if (mode === 'flight' && !F.ground && bd < 14 && F.v.length() > 4) {
      // basket cam: watch the disc arrive at the chains
      const side = new THREE.Vector3(-camDir.z, 0, camDir.x);
      want = new THREE.Vector3(bx, by + 1.6, bz).addScaledVector(camDir, 5).addScaledVector(side, 3.5);
      look = F.p.clone().lerp(new THREE.Vector3(bx, by + 1.1, bz), .5);
    }
    want = safeCam(want, F.p);
    const sp = Math.hypot(F.v.x, F.v.z);
    camera.fov += ((baseFov + (mode === 'flight' && !F.ground ? Math.min(8, sp * .2) : 0)) - camera.fov) * .08; camera.updateProjectionMatrix();
  } else {
    if (Math.abs(camera.fov - baseFov) > .05) { camera.fov += (baseFov - camera.fov) * .1; camera.updateProjectionMatrix(); }
    const f = fwd(S.heading); camDir.copy(f);
    const base = new THREE.Vector3(S.lie.x, S.lie.y, S.lie.z);
    const CV = H.cam || {};   // a hole can raise and pull back the aim camera, golf-game style (H.cam = { back, up, lookD } in m)
    want = base.clone().addScaledVector(f, H.edge ? -.25 : -(CV.back || 1.7)).addScaledVector(new THREE.Vector3(-f.z, 0, f.x), H.edge ? .1 : .35); want.y = S.lie.y + (CV.up || 1.75);
    // look along your aim at eye level; follow the slope a little, but never tilt up at cliffs behind the basket
    const D = CV.lookD || clamp(distToBasket(), 12, 60), t = base.clone().addScaledVector(f, D);
    look = new THREE.Vector3(t.x, S.lie.y + 1.5 + clamp(hAt(t.x, t.z) - S.lie.y, -12, 4) * .5 + Math.tan(S.pitch) * D, t.z);
    want = safeCam(want, base.clone().add(new THREE.Vector3(0, 1.6, 0)));
  }
  if (camSnap) { camPos.copy(want); camLook.copy(look); camSnap = false; }
  camPos.lerp(want, camLerp); camLook.lerp(look, Math.min(1, camLerp * 2));
  camLerp = Math.min(.16, camLerp + .004);
  // never inside the ground or a rock: keep the camera above the terrain and keep a clear view to what it looks at
  for (let i = 0; i < 4; i++) { const c = collide(camPos, .7); if (!c) break; camPos.addScaledVector(c.n, c.depth); }
  camPos.y = Math.max(camPos.y, hAt(camPos.x, camPos.z) + .9);
  // a look point under the ground is pulled back along the view line, not lifted, so the crosshair keeps pointing where the player aimed
  for (let k = 0; k < 24 && camLook.y < hAt(camLook.x, camLook.z) + .3; k++) camLook.lerp(camPos, .12);
  { let lift = 0; for (let k = 2; k <= 8; k++) { const t = k / 8, qx = lerp(camLook.x, camPos.x, t), qz = lerp(camLook.z, camPos.z, t), qy = lerp(camLook.y, camPos.y, t), need = hAt(qx, qz) + .6 - qy; if (need > 0) lift = Math.max(lift, need / t); } camPos.y += Math.min(lift, 30); }
  camera.position.copy(camPos); camera.lookAt(camLook);
}

/* ---------- render loop ---------- */
let rotDismissed = false;
function resize() {
  $("wrap").style.height = innerHeight + "px";
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(w, h, false); camera.aspect = w / h; baseFov = camera.aspect >= 1 ? clamp(2 * Math.atan(Math.tan(((typeof H !== 'undefined' && H && H.camHalf) || 41) * Math.PI / 180) / camera.aspect) * 180 / Math.PI, (typeof H !== 'undefined' && H && H.camHalf) ? 20 : 40, 60) : Math.min(80, Math.max(55, 2 * Math.atan(Math.tan(27 * Math.PI / 180) / camera.aspect) * 180 / Math.PI));
  document.body.classList.toggle('portrait', camera.aspect < 1); $('rot').hidden = camera.aspect >= 1 || rotDismissed; camera.fov = baseFov; camera.updateProjectionMatrix();
  if (composer) { composer.setPixelRatio(pixelRatio); composer.setSize(w, h); composer.passes[2].uniforms.uAspect.value = w / h; bloom.resolution.set(w / 2, h / 2); }
  const dpr = Math.min(devicePixelRatio, 2); pad.width = w * dpr; pad.height = h * dpr; pad.style.width = w + 'px'; pad.style.height = h + 'px';
  px.setTransform(dpr, 0, 0, dpr, 0, 0);
}
$('ctrl').addEventListener('click', () => setCtrlMode(ctrlMode === 'classic' ? 'precision' : 'classic'));
setCtrlMode(ctrlMode);
$('rotok').addEventListener('click', () => { rotDismissed = true; $('rot').hidden = true; });
addEventListener('resize', resize); resize();
const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(140 * 3).map(() => (Math.random() - .5) * 30), 3)),
  new THREE.PointsMaterial({ map: mistTex, size: .1, color: C('#fff2c8'), transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending }));
motes.frustumCulled = false; scene.add(motes);
let last = performance.now(), acc = 0, clock = 0, ftm = 1 / 60, fc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now; clock += dt;
  if (mode === 'flight') {
    { const bd = Math.hypot(flight.p.x - H.basket[0], flight.p.z - H.basket[1]); timeScale += ((!flight.ground && bd < 9 ? .35 : 1) - timeScale) * .15; }
    acc += dt * timeScale; let n = 0;
    while (acc >= DT && mode === 'flight') { physStep(); acc -= DT; if (++n % 3 === 0) trailPush(flight.p); }
  } else acc = 0;
  updateAimMarker(clock);
  if (mode === 'aim' || mode === 'intro') {
    const f = fwd(S.heading), r = new THREE.Vector3(-f.z, 0, f.x);
    discMesh.position.set(S.lie.x, S.lie.y + (H.edge ? .75 : 1.15), S.lie.z).addScaledVector(f, H.edge ? .55 : .9).addScaledVector(r, H.edge ? .55 : .45);
    discMesh.rotation.set(0, 0, 0);
    aimDots.forEach((d, i) => { d.visible = false; d.position.set(S.lie.x, 0, S.lie.z).addScaledVector(f, 2.5 + i * 2.4); d.position.y = hAt(d.position.x, d.position.z) + .07; });
    shadow.visible = false;
  } else {
    discMesh.position.lerpVectors(flight.prev, flight.p, mode === 'flight' ? clamp(acc / DT, 0, 1) : 1); // smooth between physics steps
    flight.spin += dt * 14 * (flight.landed || flight.ground ? 0 : 1);
    const hv = new THREE.Vector3(flight.v.x, 0, flight.v.z);
    if (hv.lengthSq() > 1e-4 && !flight.ground) {
      const nn = flight.n.clone();
      _discN.lerp(nn, Math.min(1, dt * 10)).normalize(); // ease the tilt so it never snaps
    } else _discN.lerp(UP_, Math.min(1, dt * 6)).normalize();
    discMesh.quaternion.setFromUnitVectors(UP_, _discN); discMesh.rotateY(flight.spin);
    aimDots.forEach(d => d.visible = false);
    const g = hAt(flight.p.x, flight.p.z);
    shadow.visible = flight.p.y > g + .1; shadow.position.set(flight.p.x, g + .06, flight.p.z);
  }
  uTime.value = clock;
  waterNorm.offset.set(clock * .006, clock * .004);
  for (const s of mists) {
    const u = s.userData, k = (Math.sin(clock * .9 + u.ph) + 1) / 2;
    s.scale.setScalar(u.sz * (.75 + k * .5)); s.position.y = u.y0 + k * 2; s.material.opacity = .14 + (1 - k) * .2;
  }
  {
    const a = motes.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) {
      let x = a.getX(i) + Math.sin(clock * .3 + i) * dt * .4, y = a.getY(i) + dt * .12, z = a.getZ(i);
      if (Math.abs(x - camera.position.x) > 16 || Math.abs(z - camera.position.z) > 16 || y > camera.position.y + 7) { x = camera.position.x + (Math.random() - .5) * 30; z = camera.position.z + (Math.random() - .5) * 30; y = camera.position.y - 3 + Math.random() * 6; }
      a.setXYZ(i, x, y, z);
    }
    a.needsUpdate = true;
  }
  if (padFade > 0 && !touch) padFade = Math.max(0, padFade - dt * .6);
  if (meter.hold > 0 && mode !== 'aim') meter.hold -= dt;
  if (mode === 'aim' && (fc & 7) === 0) updateHud();
  updateCamera();
  if (beacon) beaconU.uFade.value = clamp((camera.position.distanceTo(beacon.position) - 6) / 25, 0, 1);
  if ((fc & 1) === 0) { drawMini(); drawWind(); }
  { // shadows follow the view so long holes stay shaded
    const fw = new THREE.Vector3(); camera.getWorldDirection(fw); fw.y = 0; fw.normalize();
    const tx = Math.round((camera.position.x + fw.x * 70) / 4) * 4, tz = Math.round((camera.position.z + fw.z * 70) / 4) * 4;
    sun.target.position.set(tx, 0, tz); sun.position.copy(SUN_DIR).multiplyScalar(350).add(sun.target.position);
  }
  if (composer) composer.render(); else renderer.render(scene, camera);
  drawPad();
  ftm = ftm * .95 + dt * .05;
  if (++fc > 150 && ftm > .028 && pixelRatio > 1.25) { pixelRatio = Math.max(1.25, pixelRatio - .25); resize(); fc = 0; }
}

