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
  easy: { lo: .25, hi: .95, label: 'Easy' },
  normal: { lo: .1, hi: .7, label: 'Normal' },
  hard: { lo: 0, hi: 0, label: 'Hard' }
};
const STRAIGHT_BEND = .12; // a swing bend this small (12% of a full hook) is read as "meant to be straight"
let assistLvl = 'easy'; // default to the easier setting unless the player picks another
try { assistLvl = localStorage.getItem('dgAssist3') || 'easy'; } catch (e) {}
if (!ASSIST[assistLvl]) assistLvl = 'easy';
function setAssist(l) { assistLvl = l; try { localStorage.setItem('dgAssist3', l); } catch (e) {} $('assist').textContent = `Assist: ${ASSIST[l].label}`; }
let lastGrade = { help: 0, q: 0 };
// quality of the throw, 0..1, from the factors; then the assist is drawn at random inside the level's range around it
function rollAssist(power, shake, rawBank) {
  const A = ASSIST[assistLvl], tp = Math.min(1, targetPower());
  const powerQ = clamp(1 - Math.abs(power - tp) / .3, 0, 1);                  // 30% off the needed power = no credit
  const smoothQ = clamp(1 - (shake || 0) * 1.5, 0, 1);
  const straight = Math.abs(rawBank) < STRAIGHT_BEND, lineQ = straight ? 1 - Math.abs(rawBank) / STRAIGHT_BEND * .5 : 1;
  const q = clamp(.45 * powerQ + .35 * smoothQ + .2 * lineQ, 0, 1);
  const roll = clamp(q + (Math.random() - .5) * .4, 0, 1);                     // +-20% of the range at random
  const help = A.lo + (A.hi - A.lo) * roll;
  const label = q > .85 ? 'Great throw' : q > .65 ? 'Good throw' : q > .4 ? 'Loose throw' : 'Wild throw';
  return lastGrade = { help, q, powerQ, smoothQ, straight, tp, label };
}
// the throw you meant: a straight-ish bend is straight; anything bigger is your curve, as swung
function intendedBank(raw) { return Math.abs(raw) < STRAIGHT_BEND ? 0 : raw; }
function assistMix(raw, meant, help) { return meant + (raw - meant) * (1 - help); }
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
// the disc's own late fade is taken out (Easy and Normal), so a straight throw lands on the crosshair line and a hook
// lands to the side of it by the amount it was drawn. Hard keeps the real fade.
function fadeComp(d, power, laDeg) { return assistLvl === 'hard' ? 0 : curveComp(d, power, laDeg, 0); }
// swing bend -> release tilt: in step with the drawing, so a full hook lands about 30% of the throw to the side
// and a small hook about a tenth (measured on flat ground; a high tee adds hang time, so curves grow there, as in real life)
const CURVE_K = .2;
function updateAimMarker() { const x = $('xhair'); if (x) x.hidden = mode !== 'aim'; }
