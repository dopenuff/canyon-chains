/* Aim assist, landing marker and flight preview (Daniel, Dec 21: "the game has to assist somewhat", "a crosshairs
   type way to show where I'm aiming"). Owner: Claude.
   Easy / Normal: you aim with the camera only; the swing sets power, height and curve. A small wobble in the swing
   is read as straight, and a curved throw is released so it still lands on the marker. Hard: the raw swing (its
   angle steers the throw, no curve correction) for later, and for motion controls. */
let assistLvl = 'easy'; // Daniel, Dec 21: default to the easier, arcade setting unless the player picks another
try { assistLvl = localStorage.getItem('dgAssist2') || 'easy'; } catch (e) {}
/* How sports games do it (PGA Tour 2K, EA PGA Tour, Mario Golf): every swing is graded. Inside a "perfect" window the
   shot flies exactly as previewed; past it, the error grows with how far the swing missed. Easier settings widen the
   window, and the easiest gives a clean shot almost every time. Here the grade comes from how straight the upswing
   was, how smooth it was, and how clean the curve was. Nothing is pulled toward the basket: assist only forgives YOUR
   mistakes, so a sloppy swing still goes where the sloppy swing sends it.
   win = misses that still count as perfect; span = how far past the window the help fades out to nothing. */
const ASSIST = {
  easy: { dead: .45, win: 1, span: 3 },
  normal: { dead: .3, win: .45, span: 1.2 },
  hard: { dead: .06, win: 0, span: 0 }
};
let lastGrade = { help: 0, label: '' };
// miss = 1 means a clearly crooked swing; returns how much of the mistake is forgiven (1 = all of it)
function gradeThrow(rawAim, shake, rawBank) {
  const A = ASSIST[assistLvl];
  const wobble = Math.abs(rawBank) < A.dead ? Math.abs(rawBank) / Math.max(A.dead, .06) * .5 : 0; // a straight throw with a bend in it
  const miss = Math.abs(rawAim) / .05 + (shake || 0) * 1.4 + wobble;
  const help = !A.span ? 0 : miss <= A.win ? 1 : clamp(1 - (miss - A.win) / A.span, 0, 1);
  const label = miss <= .35 ? 'Perfect release' : miss <= A.win ? 'Clean release' : help > .4 ? 'Slightly off' : 'Off line';
  return lastGrade = { help, miss, label };
}
function setAssist(l) { assistLvl = l; try { localStorage.setItem('dgAssist2', l); } catch (e) {} $('assist').textContent = 'Assist: ' + l[0].toUpperCase() + l.slice(1); }
// curve after the dead zone: small wobbles are straight, the rest is rescaled to the full range
function assistBank(raw) {
  const A = ASSIST[assistLvl]; if (Math.abs(raw) < A.dead) return 0;
  return assistLvl === 'hard' ? raw : Math.sign(raw) * (Math.abs(raw) - A.dead) / (1 - A.dead);
}
// what's left of the swing's mistakes after the grade: help 1 = the clean intended throw, 0 = the raw swing
function assistMix(raw, clean, help) { return clean + (raw - clean) * (1 - help) * (1 - help); } // eased: a near-miss keeps only a small part of its error
// fly a throw on flat ground in a sim and return the path (x forward, z to the right) until it falls to dh
const SIM3 = { v: new THREE.Vector3(), n: new THREE.Vector3(), bank: 0, bank0: 0 }, SIMD3 = new THREE.Vector3(1, 0, 0);
function simPath(d, power, laDeg, bankRad, dhAt) {
  const F = SIM3; discStart(F, SIMD3, discSpeed(d, power), laDeg, bankRad, S.nose); const pts = []; let x = .4, y = 1.15, z = 0;
  for (let i = 0; i < 2400; i++) {
    airStep(F, d, 1); x += F.v.x * DT; y += F.v.y * DT; z += F.v.z * DT;
    if (i % 6 === 0) pts.push([x, y, z]);
    if (F.v.y < 0 && y <= dhAt(x, z)) break;
  }
  pts.push([x, y, z]); return pts;
}
// fly the throw over the real ground from the current lie, released at heading h
function predictPath(d, power, laDeg, bankRad, h) {
  const f = fwd(h), r = new THREE.Vector3(-f.z, 0, f.x), y0 = S.lie.y;
  const toW = (x, z) => [S.lie.x + f.x * x + r.x * z, S.lie.z + f.z * x + r.z * z];
  const pts = simPath(d, power, laDeg, bankRad, (x, z) => { const [wx, wz] = toW(x, z); return hAt(wx, wz) - y0; });
  return { pts, toW, y0 };
}
// Easy and Normal: the release direction that makes the throw land on the aim line, whatever its curve or fade
// (a few corrections, since the ground under a shifted line can be higher or lower). Hard: none.
function curveComp(d, power, laDeg, bankRad) {
  if (assistLvl === 'hard') return 0;
  let comp = 0;
  for (let k = 0; k < 3; k++) {
    const P = predictPath(d, power, laDeg, bankRad, S.heading + comp), e = P.pts[P.pts.length - 1];
    const [lx, lz] = P.toW(e[0], e[2]), f = fwd(S.heading);
    const ax = (lx - S.lie.x) * f.x + (lz - S.lie.z) * f.z, side = (lx - S.lie.x) * -f.z + (lz - S.lie.z) * f.x;
    if (ax < 1) break;
    const err = Math.atan2(side, ax); if (Math.abs(err) < .004) break; comp -= err;
  }
  return clamp(comp, -1.2, 1.2);
}
// what the throw would be right now, from the finger on the screen (or the meter's target before you touch)
function liveThrow() {
  const d = DISCS[S.discIdx];
  let power = touch ? (ctrlMode === 'precision' ? touch.power : meter.live) : Math.min(1, targetPower());
  let bank = 0, hMul = null;
  if (touch && ctrlMode === 'precision' && touch.phase === 'flick' && touch.lowI != null) {
    const st = touch.pts.slice(touch.lowI); if (st.length > 2) { const sh = swingShape(st); bank = assistBank(sh.bank); hMul = sh.hMul; }
  }
  if (!(power > .02)) power = .02;
  return { d, power, bank, la: clamp(launchAngle(power, hMul), -12, 75) };
}
/* ---------- the marker and the dotted preview ---------- */
const aimRing = new THREE.Mesh(new THREE.RingGeometry(.72, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: .95, depthWrite: false, depthTest: false, toneMapped: false, fog: false }));
const aimDot = new THREE.Mesh(new THREE.CircleGeometry(.2, 20).rotateX(-Math.PI / 2), aimRing.material);
aimRing.renderOrder = aimDot.renderOrder = 9; scene.add(aimRing, aimDot);
const pathDots = [];
{ const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .9, depthWrite: false, depthTest: false, toneMapped: false, fog: false });
  for (let i = 0; i < 34; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), m); s.renderOrder = 8; scene.add(s); pathDots.push(s); } }
let aimKey = '', aimFrame = 0;
function updateAimMarker(clock) {
  const show = mode === 'aim';
  aimRing.visible = aimDot.visible = show; if (!show) { pathDots.forEach(s => s.visible = false); return; }
  if ((aimFrame++ & 1) === 0) {
    const L = liveThrow(), bankRad = bankAngle(L.bank), comp = curveComp(L.d, L.power, L.la, bankRad);
    const key = [L.power.toFixed(3), L.bank.toFixed(2), L.la.toFixed(1), S.heading.toFixed(3), S.lie.x.toFixed(1), S.lie.z.toFixed(1), S.discIdx, S.nose, assistLvl].join();
    if (key !== aimKey) {
      aimKey = key;
      const P = predictPath(L.d, L.power, L.la, bankRad, S.heading + comp), pts = P.pts, toW = P.toW, y0 = P.y0;
      const e = pts[pts.length - 1], [lx, lz] = toW(e[0], e[2]);
      aimRing.position.set(lx, hAt(lx, lz) + .08, lz); aimDot.position.copy(aimRing.position);
      const step = Math.max(1, Math.floor(pts.length / pathDots.length));
      pathDots.forEach((s, i) => {
        const p = pts[i * step + 2]; s.visible = !!p && i * step + 2 < pts.length - 1;
        if (p) { const [wx, wz] = toW(p[0], p[2]); s.position.set(wx, y0 + p[1], wz); }
      });
    }
  }
  // keep the marker and the dots the same size on screen, however far away they are
  const dc = camera.position.distanceTo(aimRing.position), k = Math.max(1.2, dc * .042) * (1 + .12 * Math.sin(clock * 5));
  aimRing.scale.set(k, 1, k); aimDot.scale.set(k, 1, k);
  pathDots.forEach(s => { if (s.visible) s.scale.setScalar(Math.max(.07, camera.position.distanceTo(s.position) * .0045)); });
}
