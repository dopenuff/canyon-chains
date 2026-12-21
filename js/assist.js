/* Throw rules and assist (Daniel, Dec 21). Owner: Claude.
   - Pull back = power only. The forward swing = the shape of the throw: a straight-ish line flies straight-ish,
     a small hook curves a little, a big hook curves a lot (curve grows in step with the bend). The slant of the
     swing line is ignored: the disc always leaves toward the crosshair in the middle of the screen.
   - A phone flick can't be read precisely, so assist is a RANDOM amount inside a range. Good factors (power close
     to what the hole needs, a smooth swing, a straight-ish swing that really is straight) push the range up, so a
     good throw usually does exactly what was meant. A poor throw gets little help and flies the way it was thrown.
   - Assist only removes mistakes: wobble in a straight throw, shake, the disc's own late fade, and power that's a
     little off the hole distance. It never steers toward the basket and never changes a hook you meant.
   - Hard = no assist (raw), for realism and later for motion controls. */
const ASSIST = {
  easy: { circle: 1, label: 'Easy' },
  normal: { circle: 1.6, label: 'Normal' },
  hard: { circle: 0, label: 'Hard' }
};
const STRAIGHT_BEND = .12; // a swing bend this small is read as "meant to be straight"
let assistLvl = 'easy'; // default to the easier setting unless the player picks another
try { assistLvl = localStorage.getItem('dgAssist3') || 'easy'; } catch (e) {}
if (!ASSIST[assistLvl]) assistLvl = 'easy';
function setAssist(l) { assistLvl = l; try { localStorage.setItem('dgAssist3', l); } catch (e) {} $('assist').textContent = `Assist: ${ASSIST[l].label}`; }
let lastGrade = { help: 0, q: 0 };
// how good the throw was, 0..1: power that matches what the hole needs (the "wisdom"), a smooth swing, a clean line
function throwQuality(power, shake, rawBank) {
  const tp = Math.min(1, targetPower());
  const powerQ = clamp(1 - Math.abs(power - tp) / .25, 0, 1);
  const smoothQ = clamp(1 - (shake || 0) * 1.5, 0, 1);
  const lineQ = Math.abs(rawBank) < STRAIGHT_BEND ? 1 - Math.abs(rawBank) / STRAIGHT_BEND * .5 : 1;
  return clamp((.5 * powerQ + .3 * smoothQ + .2 * lineQ) * (1 - .6 * overpower(power)), 0, 1);
}
function intendedBank(raw) { return Math.abs(raw) < STRAIGHT_BEND ? 0 : raw; }
/* The assist (Easy, Normal): an imaginary circle sits where the crosshair points, at the distance this throw
   carries. It is 25 ft across for short throws up to 50 ft at 400 ft and more, and grows for a poorer throw.
   Where the disc lands inside it is random: a good throw lands near the center, a poor one anywhere in it.
   A hook still flies as a hook, but it lands only slightly to the side of the crosshair (12% of the distance for a
   full hook), so turning the view is how you bend it around something. Hard: no circle, the raw throw. */
function assistedLaunch(power, rawBank, hMul, shake) {
  const d = DISCS[S.discIdx], bank = intendedBank(rawBank), bankRad = bankAngle(bank * CURVE_K), la = throwLA(power, hMul);
  const A = ASSIST[assistLvl], q = throwQuality(power, shake, rawBank);
  if (!A.circle) { lastGrade = { help: 0, q }; launch(power, 0, rawBank * CURVE_K, true, hMul, shake); return lastGrade; }
  // where this throw would land if it went down the crosshair line (its own distance, the real ground)
  const f = fwd(S.heading), r = { x: -f.z, z: f.x };
  let comp = curveComp(d, power, la, bankRad);
  const P0 = predictPath(d, power, la, bankRad, S.heading + comp), e0 = P0.pts[P0.pts.length - 1], [x0, z0] = P0.toW(e0[0], e0[2]);
  const D = Math.max(1, (x0 - S.lie.x) * f.x + (z0 - S.lie.z) * f.z), Dft = D * FT;
  const diam = (25 + 25 * clamp((Dft - 60) / 340, 0, 1)) / FT * A.circle * (1 + 1.5 * (1 - q)), R = diam / 2;
  const side = clamp(bank, -1, 1) * .12 * D, ang = Math.random() * Math.PI * 2, off = R * Math.pow(Math.random(), 1 + 3 * q);
  const Lx = S.lie.x + f.x * D + r.x * side + Math.cos(ang) * off, Lz = S.lie.z + f.z * D + r.z * side + Math.sin(ang) * off;
  // aim the release (and fine-tune its speed) so the real flight lands on that spot
  let h = S.heading + comp, spK = 1;
  for (let k = 0; k < 5; k++) {
    const P = predictPath(d, power, la, bankRad, h, spK), e = P.pts[P.pts.length - 1], [lx, lz] = P.toW(e[0], e[2]);
    const want = Math.atan2(Lx - S.lie.x, -(Lz - S.lie.z)), got = Math.atan2(lx - S.lie.x, -(lz - S.lie.z));
    let dA = want - got; dA = Math.atan2(Math.sin(dA), Math.cos(dA)); h += dA;
    const wantD = Math.hypot(Lx - S.lie.x, Lz - S.lie.z), gotD = Math.hypot(lx - S.lie.x, lz - S.lie.z);
    if (gotD > 1) spK = clamp(spK * Math.pow(wantD / gotD, .8), .75, 1.3);
    if (Math.abs(dA) < .002 && Math.abs(wantD - gotD) < .5) break;
  }
  lastGrade = { help: 1, q, R, off };
  LAUNCH_SPK = spK; launch(power, h - S.heading, bank * CURVE_K, true, hMul, 0); LAUNCH_SPK = 1;
  return lastGrade;
}
// fly a throw on flat ground in a sim and return the path (x forward, z to the right) until it falls to dh
const SIM3 = { v: new THREE.Vector3(), n: new THREE.Vector3(), bank: 0, bank0: 0 }, SIMD3 = new THREE.Vector3(1, 0, 0);
function simPath(d, power, laDeg, bankRad, dhAt, spK) {
  const F = SIM3; discStart(F, SIMD3, discSpeed(d, power) * (spK || 1), laDeg, bankRad, S.nose); const pts = []; let x = .4, y = 1.15, z = 0;
  for (let i = 0; i < 2400; i++) {
    airStep(F, d, 1); x += F.v.x * DT; y += F.v.y * DT; z += F.v.z * DT;
    if (i % 6 === 0) pts.push([x, y, z]);
    if (F.v.y < 0 && y <= dhAt(x, z)) break;
  }
  pts.push([x, y, z]); return pts;
}
// fly the throw over the real ground from the current lie, released at heading h
function predictPath(d, power, laDeg, bankRad, h, spK) {
  const f = fwd(h), r = new THREE.Vector3(-f.z, 0, f.x), y0 = S.lie.y;
  const toW = (x, z) => [S.lie.x + f.x * x + r.x * z, S.lie.z + f.z * x + r.z * z];
  const pts = simPath(d, power, laDeg, bankRad, (x, z) => { const [wx, wz] = toW(x, z); return hAt(wx, wz) - y0; }, spK);
  return { pts, toW, y0 };
}
// Easy and Normal: the release direction that makes the throw land on the aim line, whatever its curve or fade
// (a few corrections, since the ground under a shifted line can be higher or lower). Hard: none.
function curveComp(d, power, laDeg, bankRad) {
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
// swing bend -> release tilt: in step with the drawing, so a full hook lands about 30% of the throw to the side
// and a small hook about a tenth (measured on flat ground; a high tee adds hang time, so curves grow there, as in real life)
const CURVE_K = .2;
function updateAimMarker() { const x = $('xhair'); if (x) x.hidden = mode !== 'aim'; }
