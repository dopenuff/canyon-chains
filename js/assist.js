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
const STRAIGHT_BEND = .03; // only finger jitter this small counts as dead straight (Daniel, Dec 25: the straighter the line, the straighter the throw)
let assistLvl = 'easy'; // default to the easier setting unless the player picks another
try { assistLvl = localStorage.getItem('dgAssist3') || 'easy'; } catch (e) {}
if (!ASSIST[assistLvl]) assistLvl = 'easy';
function setAssist(l) { assistLvl = l; try { localStorage.setItem('dgAssist3', l); } catch (e) {} $('assist').textContent = `Assist: ${ASSIST[l].label}`; }
let lastGrade = { help: 0, q: 0 };
// how good the throw was, 0..1. The power part comes from real physics: where this throw (its power AND its launch
// angle from the crosshair) would really come down, compared with the hole. Aimed high with too much power it sails
// long and the odds drop; aimed high with less power it climbs, falls sooner, and the odds come back.
let lastPowerQ = 1;
function throwQuality(D, Dt, shake, rawBank, power) {
  const powerQ = clamp(1 - Math.abs(D - Dt) / Math.max(.25 * Dt, 6), 0, 1); lastPowerQ = powerQ;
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
  S.heading = crossAim().h;   // leave toward exactly what the crosshair is on (the camera sits a little to the side)
  const d = DISCS[S.discIdx], bank = clamp(intendedBank(rawBank) * (.9 + .2 * power), -1, 1), bankRad = bankAngle(bank * CURVE_K), la = throwLA(power);
  const A = ASSIST[assistLvl], f = fwd(S.heading), r = { x: -f.z, z: f.x };
  // where this throw would really come down along the crosshair line (its power, its angle, the real ground)
  const carry = (p, a) => { const c = curveComp(d, p, a, bankRad), P = predictPath(d, p, a, bankRad, S.heading + c), e = P.pts[P.pts.length - 1], [x, z] = P.toW(e[0], e[2]); return { c, D: Math.max(1, (x - S.lie.x) * f.x + (z - S.lie.z) * f.z) }; };
  // Daniel (Dec 25): a hook costs distance by how hard it's hooked; a straight throw goes 5% further than a slight
  // curve and 25% further than a full hook. The hooked carry is set from the straight one.
  const hookK = 1 / (1 + .25 * clamp((Math.abs(bank) - .05) / .95, 0, 1));   // a nearly straight line keeps nearly all its distance (Dec 25 fix)
  const C0 = carry(power, la), D = bank ? (() => { const c = curveComp(d, power, la, 0), P = predictPath(d, power, la, 0, S.heading + c), e = P.pts[P.pts.length - 1], [x, z] = P.toW(e[0], e[2]); return Math.max(1, (x - S.lie.x) * f.x + (z - S.lie.z) * f.z) * hookK; })() : C0.D, Dft = D * FT;
  // the distance to aim for: the hole, or as far as this angle can go when the hole is out of reach
  // a putt must pass through the chains, not land at the foot of the pole, so its target is a little past the basket
  // (PUTT_OVER): the right putt carries past the hole if it misses (Daniel: the putter overthrows its target).
  // A raised basket (on a well roof) needs a lofted putt that carries farther again.
  const putt = distToBasket() < PUTT_RANGE, Dt = Math.min(distToBasket() + (putt ? PUTT_OVER + 2.5 * (H.basketLift || 0) : 0), power >= .99 ? D : carry(1, throwLA(1)).D);
  let q = throwQuality(D, Dt, shake, rawBank, power);
  // putting raises the odds a second way: a crosshair lined up right on the chains (within a few degrees)
  let badAim = false;
  if (putt) { let dA = headingTo(S.lie.x, S.lie.z) - S.heading; dA = Math.abs(Math.atan2(Math.sin(dA), Math.cos(dA))); q = clamp(q * .7 + .3 * clamp(1 - dA / (5 / 57.3), 0, 1), 0, 1); badAim = dA > 8 / 57.3; }
  // a bad throw gets no assist at all and flies on pure physics (Daniel): badly over- or underthrown or a bad
  // trajectory (its real carry more than 25% off what's needed), a wild throw overall, or a putt aimed off the chains
  const bad = lastPowerQ <= 0 || q < .3 || badAim;
  if (!A.circle) { lastGrade = { help: 0, q, D, Dt, bad }; launch(power, 0, rawBank * CURVE_K, true, null, shake); return lastGrade; }   // Hard: the raw throw
  // a poor throw gets no help with its distance, but it still leaves down the crosshair (Daniel, Dec 24: the crosshair
  // is the aim): a straight-ish swing flies straight, and the disc's own turn and fade are taken out of the line
  if (bad) { lastGrade = { help: 0, q, D, Dt, bad }; LAUNCH_SPK = Math.pow(hookK, .4); launch(power, curveComp(d, power, la, bank ? 0 : bankRad), bank * CURVE_K, true, null, shake); LAUNCH_SPK = 1; return lastGrade; }   // the hook still costs its distance
  let comp = C0.c;
  // circle size: 25 ft across at 60 ft out, growing to 50 ft at 400 ft; closer than 60 ft it shrinks with the distance
  // (a 20 ft putt: 8 ft before the disc size). The more accurate the disc, the smaller it is: mid 0.75x, putter 0.5x (a 20 ft putt about 4 ft).
  const base = Dft >= 60 ? 25 + 25 * clamp((Dft - 60) / 340, 0, 1) : Math.max(3, 25 * Dft / 60), discK = [1, .75, .5][S.discIdx] ?? 1;
  const diam = base / FT * discK * A.circle * (1 + 1.5 * (1 - q)), R = diam / 2;
  // Hooks (Daniel, Dec 21): harder to aim, so simply a larger circle (up to 1.8x for a full hook), still centered on
  // the hook's predictable spot (set by physics, below). The payoff: the flight bends around obstacles.
  // how far the hook really bends comes from physics (Daniel): released down the crosshair with only the disc's own
  // fade taken out, where would it come down? A high, soft hook bends much more than a low, hard one. The landing
  // spot keeps 40% of that bend, so it lands to the side of the crosshair by an amount that follows the physics.
  let side = 0;
  if (bank) { const c0 = curveComp(d, power, la, 0), P = predictPath(d, power, la, bankRad, S.heading + c0), e = P.pts[P.pts.length - 1], [x, z] = P.toW(e[0], e[2]); side = clamp(((x - S.lie.x) * r.x + (z - S.lie.z) * r.z) * (D / Math.max(1, Math.hypot(x - S.lie.x, z - S.lie.z))), -.6 * D, .6 * D); }   // the whole bend the tilt really gives (no pull back toward the crosshair), scaled to the hook's shorter carry
  // a crooked line always shows: at least a quarter of the bend times the distance off to that side (a 25 ft putt
  // drawn 30% crooked lands about 2 ft wide and misses; 6% crooked stays in the chains). Putters bend little in the air,
  // so this is what makes a putt's line matter (Daniel: the only challenge in putting is throwing it straight).
  if (bank) { const minSide = Math.abs(bank) * D * [.3, .25, .18][S.discIdx];   // the putter is the most accurate, the driver a little less (Daniel, Dec 25)
    if (Math.abs(side) < minSide) side = Math.sign(bank) * minSide; }
  const hk = Math.abs(clamp(bank, -1, 1)), ang = Math.random() * Math.PI * 2, off = R * Math.pow(Math.random(), 1 + 3 * q);
  const u = Math.cos(ang) * off * (1 + .8 * hk), v = Math.sin(ang) * off * (.25 + .5 * hk);   // the miss is mostly long or short: a straight throw stays on the crosshair line
  const Lx = S.lie.x + f.x * (D + u) + r.x * (side + v), Lz = S.lie.z + f.z * (D + u) + r.z * (side + v);
  // aim the release (and fine-tune its speed) so the real flight lands on that spot
  let h = S.heading + comp, spK = 1;
  for (let k = 0; k < 12; k++) {
    const P = predictPath(d, power, throwLA(power, spK), bankRad, h, spK), e = P.pts[P.pts.length - 1], [lx, lz] = P.toW(e[0], e[2]);   // the angle that passes through the crosshair at this speed
    const want = Math.atan2(Lx - S.lie.x, -(Lz - S.lie.z)), got = Math.atan2(lx - S.lie.x, -(lz - S.lie.z));
    let dA = want - got; dA = Math.atan2(Math.sin(dA), Math.cos(dA)); h += dA;
    const wantD = Math.hypot(Lx - S.lie.x, Lz - S.lie.z), gotD = Math.hypot(lx - S.lie.x, lz - S.lie.z);
    if (gotD > 1) spK = clamp(spK * Math.pow(wantD / gotD, .8), .6, 1.45);
    if (Math.abs(dA) < .002 && Math.abs(wantD - gotD) < .5) break;
  }
  lastGrade = { help: 1, q, R, off, D, Dt };
  LAUNCH_SPK = spK; launch(power, h - S.heading, bank * CURVE_K, true, null, 0); LAUNCH_SPK = 1;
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
