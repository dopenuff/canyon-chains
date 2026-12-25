/* Throwing and disc flight physics. Owner: Claude. Do not change. */
/* ---------- throwing ---------- */
let lastThrowTxt = '';
/* ---------- disc aerodynamics ----------
   The disc keeps its attitude (gyroscopic), so lift is perpendicular to the airflow along the disc's normal.
   Angle of attack grows as the disc slows and drops; past ~23 deg it stalls, and a nose-up disc falling
   flat gets pushed backward. Bank (from the swing's bend) turns the lift sideways for hooks; fade rolls
   the disc left as it slows, turn rolls it right while it is fast. */
const AERO = { rho: 1.225, S: Math.PI * .107 * .107, dia: .214, m: .175, cla: 1.4, cda: .9, a0: -.07, stall: .5, cma: .004, aMax: .45, relax: 1.5, tail: 1 };
AERO.dI = .25 * AERO.m * .107 * .107; // spin-axis minus tilt-axis moment of inertia (thin disc)
const WIND0 = { x: 0, y: 0, z: 0 };
/* Lift curve (Potts & Crowther, ICAS 2000 wind tunnel: lift rises in a straight line from 5 to 27 degrees, no stall
   inside 30 degrees). Past ~29 degrees the disc acts like a flat plate (Hoerner): lift keeps holding it up, easing off
   toward 90 degrees, and never collapses to nothing while the disc is face-on to the air. */
function aeroCL(a, d) { const st = AERO.stall, sg = Math.sign(a) || 1, aa = Math.abs(a); if (aa <= st) return d.cl0 + AERO.cla * a; const top = d.cl0 * sg + AERO.cla * st * sg; return top * Math.max(.15, Math.sin(2 * aa) / Math.sin(2 * st)); }
/* Physical disc flight (after Hummel's frisbee model and disc golf CFD studies):
   - Air flows over and under the disc. Lift = q*S*CL(alpha), drag = q*S*CD(alpha), with q = 1/2 * rho * airspeed^2.
     alpha (angle of attack) is the angle between the disc's plane and the oncoming air, so a nose-up disc gets
     more lift and more drag; past ~23 degrees it stalls.
   - Lift acts along the disc's own tilt, so a disc tilted right (anhyzer) curves right and one tilted left (hyzer)
     curves left, and any tilt takes lift away from holding it up.
   - The air also makes a pitching moment M = q*S*D*CM(alpha). Because the disc spins, the moment does not pitch it:
     gyroscopic precession turns it into roll. Fast and flat (low alpha, CM < 0) it rolls right (turn);
     slowing and dropping (alpha rising, CM > 0) it rolls left (fade). More spin means less roll.
   - Wind changes the airspeed the disc feels: a headwind adds lift and turn, a tailwind takes lift away. */
function airStep(F, d, damp) {
  const v = F.v, n = F.n, w = F.wind || WIND0, ux = v.x - w.x, uy = v.y - w.y, uz = v.z - w.z, sp = Math.hypot(ux, uy, uz) || 1e-3, vx = ux / sp, vy = uy / sp, vz = uz / sp;
  const dn = vx * n.x + vy * n.y + vz * n.z, a = Math.asin(clamp(-dn, -1, 1));
  let lx = n.x - dn * vx, ly = n.y - dn * vy, lz = n.z - dn * vz; const ll = Math.hypot(lx, ly, lz) || 1; lx /= ll; ly /= ll; lz /= ll;
  const m = d.m || AERO.m, q = .5 * AERO.rho * sp * sp, qa = q * AERO.S / m; // lighter discs are pushed around more by the air (and by wind)
  const L = qa * aeroCL(a, d) * damp, D = qa * Math.min(1.3, Math.max(d.cd0 + AERO.cda * (a - AERO.a0) ** 2, 2 * Math.sin(a) ** 2)) * (1 + (F.wob || 0) * .9) * (1 + (AERO.tail || 0) * clamp((a - .3) / .15, 0, 1)); // past ~30 deg: flat-plate drag (Hoerner)
  // The air under a flat-flying disc keeps it gliding forward (Daniel): as it slows and drops, it settles nose-down
  // so its angle to the air never passes ~29 degrees. It keeps traveling forward on a glide path instead of
  // dropping straight down. It only falls straight once it has rolled onto its side (n.y small) or hits something.
  if (a > AERO.aMax && n.y > .3) { _ax.set(n.y * vz - n.z * vy, n.z * vx - n.x * vz, n.x * vy - n.y * vx); const al = _ax.length(); if (al > 1e-6) { _ax.multiplyScalar(1 / al); n.applyAxisAngle(_ax, Math.min(a - AERO.aMax, AERO.relax * DT)).normalize(); } }
  v.x += (L * lx - D * vx) * DT; v.y += (L * ly - D * vy - G) * DT; v.z += (L * lz - D * vz) * DT;
  // gyroscopic roll from the pitching moment (overpowering an understable disc makes it turn over)
  const cm = d.cm0 + (d.cma ?? AERO.cma) * a, roll = q * AERO.S * AERO.dia * cm / (Math.max(20, F.spin || 150) * AERO.dI * m / AERO.m) * damp;
  if (roll) {
    const y0 = n.y; _ax.set(vx, vy, vz); n.applyAxisAngle(_ax, roll * DT).normalize();
    // a real disc that fades hard hyzers out and drops; it doesn't keep rolling over into a sideways glide
    if (n.y < (F.capY || .94) && n.y < y0 && F.fadeCap !== false) n.applyAxisAngle(_ax, -roll * DT).normalize();
  }
}
const _ax = new THREE.Vector3();
// Launch speed is calibrated at load so that flat carry = power x reach for every disc (see SPEED_TAB below).
let SPEED_TAB = null;
function puttScale(d) { return d.id === 'putter' && typeof basketPos !== 'undefined' && S.started && distToBasket() < PUTT_RANGE; }
function speedFor(tab, p) { p = clamp(p, 0, 1); const i = Math.min(tab.length - 2, Math.floor(p * (tab.length - 1))), t = p * (tab.length - 1) - i; return lerp(tab[i], tab[i + 1], t); }
function discSpeed(d, p) {
  if (!SPEED_TAB) return d.max * (.25 + .75 * p);
  return speedFor(SPEED_TAB[puttScale(d) ? 'putt' : d.id], p);
}
function bankAngle(b) { return .9 * b * (DISCS[S.discIdx].bendK ?? 1); } // swing bend -1..1 to release tilt, up to about 50 degrees
function launchAngle(power, la) { return (la == null ? DISCS[S.discIdx].la : la) + 3 * power; } // degrees
const COMFORT = .9; // power above this is the red zone: more distance, less control
function overpower(p) { return clamp((p - COMFORT) / (1 - COMFORT), 0, 1); }
function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / .87; }
// smoothness of the upswing: 0 = clean, 1 = very shaky (direction changes that wiggle back and forth)
function swingShake(st) {
  const q = [st[0]]; for (const p of st) { const l = q[q.length - 1]; if (Math.hypot(p.x - l.x, p.y - l.y) >= 6) q.push(p); }
  if (q.length < 5) return 0;
  const an = []; for (let i = 1; i < q.length; i++) an.push(Math.atan2(q[i].y - q[i - 1].y, q[i].x - q[i - 1].x));
  let j = 0, n = 0; for (let i = 2; i < an.length; i++) { const d1 = an[i - 1] - an[i - 2], d2 = an[i] - an[i - 1]; j += Math.abs(Math.atan2(Math.sin(d2 - d1), Math.cos(d2 - d1))); n++; }
  return clamp((j / n - .08) / .35, 0, 1);
}
function discStart(F, f, sp, laDeg, bank, noseDeg) {
  const la = laDeg * Math.PI / 180;
  F.v.set(f.x * Math.cos(la) * sp, Math.sin(la) * sp, f.z * Math.cos(la) * sp);
  const at = la + (noseDeg || 0) * Math.PI / 180; // disc attitude = launch angle + nose angle (nose up = more lift and drag)
  F.n.set(-f.x * Math.sin(at), Math.cos(at), -f.z * Math.sin(at));
  _ax.copy(F.v).normalize(); F.n.applyAxisAngle(_ax, bank).normalize(); // release tilt: positive = right side down (anhyzer, curves right)
  F.bank = F.bank0 = 0; F.spin = 5.2 * sp * (1 - .4 * (F.wob || 0));
}
let LAUNCH_SPK = 1; // set by the assist for one throw: fine distance correction
/* The crosshair is the aim (Daniel, Dec 21): left/right turns the throw, up/down raises or lowers it, measured from the
   normal view at this spot (so a cliff tee that starts looking down at the island doesn't throw into the ground).
   Swing length no longer changes the height: pull = power, swing bend = curve, the view = where it goes. */
function loftDeg() { return (S.pitch - (S.pitchRef || 0)) * 57.3; }
// the launch angle comes from the crosshair (Daniel, Dec 24): when what it's on is within this throw's reach, the disc is
// released so its flight passes through that point (gravity and lift included, like a sighted-in scope); beyond reach
// it leaves straight along the crosshair line, so aiming higher throws higher
const _la = { k: '', v: 0 };
function throwLA(power, spK) {
  spK = typeof spK === 'number' ? spK : LAUNCH_SPK;
  const A = crossAim(), key = _ca.k + '|' + S.discIdx + '|' + power.toFixed(3) + '|' + spK.toFixed(3);
  if (_la.k === key) return _la.v;
  const d = DISCS[S.discIdx], ty = A.P.y - S.lie.y;
  let la = A.la;
  if (A.hd > 1) for (let k = 0; k < 12; k++) {
    const pts = predictPath(d, power, la, 0, A.h, spK).pts; let y = null;
    for (let i = 1; i < pts.length; i++) if (pts[i][0] >= A.hd) { const a = pts[i - 1], b = pts[i], t = (A.hd - a[0]) / ((b[0] - a[0]) || 1); y = a[1] + (b[1] - a[1]) * t; break; }
    if (y == null) { if (la < A.la + 15) { la += 1.5; continue; } la = A.onBasket ? Math.max(A.la, d.la) : A.la; break; }   // a putt that can't reach still leaves level and flies, never dives at the ground   // lands short: loft it a little more (as a player would), or past that keep the crosshair line
    const err = ty - y; if (Math.abs(err) < .03) break;
    la = clamp(la + Math.atan2(err, A.hd) * 57.3, -12, 70);
  }
  _la.k = key; _la.v = clamp(la, -12, 70); return _la.v;
}
/* The crosshair is the exact aim, up and down included (Daniel, Dec 24). The view's centre ray is followed into the
   world from just past the release point; the disc is released straight at the first thing it meets (the basket,
   the ground, a tractor or wall) or, aimed at the sky, at a point far along the ray. */
const _ca = { k: '', v: null };
function crossAim() {
  const o = camPos, dir = camLook.clone().sub(camPos).normalize(), R = new THREE.Vector3(S.lie.x, S.lie.y + 1.15, S.lie.z);
  const key = [o.x, o.y, o.z, dir.x, dir.y, dir.z, R.x, R.z].map(v => v.toFixed(3)).join();
  if (_ca.k === key) return _ca.v;
  const s0 = Math.max(.5, (R.x - o.x) * dir.x + (R.y - o.y) * dir.y + (R.z - o.z) * dir.z + .6), q = new THREE.Vector3();
  const bp = basketPos, bTop = bp.y + 1.5;
  let P = null, onB = false;
  for (let s = s0; s <= 320; s += s < 60 ? .25 : .75) {
    q.copy(o).addScaledVector(dir, s);
    if (Math.hypot(q.x - bp.x, q.z - bp.z) < .55 && q.y > bp.y && q.y < bTop) { P = new THREE.Vector3(bp.x, q.y, bp.z); onB = true; break; }   // on the basket: aim through its pole at that height
    if (q.y < hAt(q.x, q.z) || collide(q, .05)) { P = q.clone(); break; }
  }
  if (!P) P = o.clone().addScaledVector(dir, 320);
  const hx = P.x - R.x, hz = P.z - R.z, hd = Math.hypot(hx, hz);
  _ca.k = key; _ca.v = { P, hd, onBasket: onB, h: hd > .3 ? Math.atan2(hx, -hz) : S.heading, la: Math.atan2(P.y - R.y, Math.max(hd, .3)) * 57.3 };
  return _ca.v;
}
// where the crosshair starts at a new spot: on the chains for a putt, otherwise along the disc's natural launch line
function aimDefault() {
  const d = DISCS[S.discIdx], CV = H.cam || {}, back = CV.back || 1.7, up = CV.up || 1.75, D = CV.lookD || clamp(distToBasket(), 12, 60);
  const dist = distToBasket(), relY = S.lie.y + 1.15;
  let Dt, Ty;
  if (dist < PUTT_RANGE) { Dt = Math.max(dist, 1); Ty = basketPos.y + .95; }
  const cy = S.lie.y + up;
  let Ly;
  if (dist < PUTT_RANGE) Ly = cy + (Ty - cy) * (D + back) / (Dt + back);
  else Ly = cy + Math.tan((d.la + 3) / 57.3) * (D + back);   // the view ray itself rises at the disc's natural launch angle (as before Dec 24: la + 3 deg at full power)
  const f = fwd(S.heading), tx = S.lie.x + f.x * D, tz = S.lie.z + f.z * D;
  S.pitch = S.pitchRef = clamp(Math.atan((Ly - (S.lie.y + 1.5 + clamp(hAt(tx, tz) - S.lie.y, -12, 4) * .5)) / D), -.45, .6);
}
function launch(power, aimOff, bank, noComp, hMul, shake) {
  const d = DISCS[S.discIdx], over = puttScale(d) ? 0 : overpower(power), wob = clamp((shake || 0) * .8, 0, 1); // only a shaky swing costs distance; the risk zone (90-100%) costs accuracy, never distance
  // execution errors: a clean, in-control throw flies as planned; overpowering or a shaky swing sprays it
  const eK = 1 - lastGrade.help, aimErr = gauss() * (.003 + over * .045 + wob * .025) * eK, bankErr = (gauss() * (over * .25 + wob * .12) + (Math.random() < over * .5 ? over * .3 : 0)) * eK;
  // power x curve: the harder you throw a curved shot, the more violently an overpowered disc over-curves
  const curveAmp = over * Math.abs(bank) * (.6 + .4 * Math.random()) * eK;
  const intendedAim = aimOff; aimOff += aimErr * (1 + Math.abs(bank)); bank = clamp(bank + bankErr + Math.sign(bank) * curveAmp, -1, 1);
  const h = S.heading + aimOff + (noComp ? 0 : -bank * 0.5);
  const sp = discSpeed(d, power) * LAUNCH_SPK * (lieKind(S.lie.x, S.lie.z) === 'trap' ? .89 : 1), f = fwd(h), laDeg = throwLA(power); // launch angle comes from the swing only, measured from the horizon; looking down a cliff no longer throws the disc into the ground // swing length sets launch angle, power adds a little
  shot = { over, wob, aimErr, bankErr, intendedAim, pow: power, tgt: meter.target, reach: meter.reach, hMul: laDeg, hLbl: heightLabel(laDeg, d.la + 3 * power), aim: aimOff, bank, d0: distToBasket(), lie: { x: S.lie.x, z: S.lie.z }, passD: 1e9, passY: 0 };
  flight.p.set(S.lie.x, S.lie.y + 1.15, S.lie.z).addScaledVector(f, .4);
  flight.over = over; flight.wob = wob;
  discStart(flight, f, sp, laDeg, bankAngle(bank), S.nose);
  flight.prev.copy(flight.p); _discN.set(0, 1, 0);
  Object.assign(flight, { over, wob, disc: d, hits: 0, wallN: 0, spit: false, chk: null, dropThrough: false, ledge: null, ledgeK: 0, ground: false, inLeaves: false, t: 0, landed: null, maxY: flight.p.y });
  S.strokes++; mode = 'flight'; resetTrail(); trailPush(flight.p); S.thrown = true; $('hint').textContent = '';
  camLerp = .05; sfx.whoosh();
  const curveTxt = Math.abs(bank) < .12 ? 'straight' : `curve ${bank > 0 ? 'right' : 'left'} ${Math.round(Math.abs(bank) * 100)}%`;
  lastThrowTxt = `Power ${Math.round(power * 100)}% · ${curveTxt}` + (ctrlMode === 'precision' && lastAim != null ? ` · launched ${Math.abs(Math.round(lastAim * 57.3))}° ${Math.round(lastAim * 57.3) === 0 ? 'dead straight' : lastAim > 0 ? 'right of aim' : 'left of aim'}` : '');
  updateHud();
}
function physStep() {
  const F = flight, p = F.p, v = F.v, d = F.disc;
  F.t += DT; F.prev.copy(p);
  if (!F.ground) {
    airStep(F, d, F.hits ? .25 : 1);
  } else {
    const n0 = tNormal(p.x, p.z);
    v.x += n0.x * G * 1.1 * DT; v.z += n0.z * G * 1.1 * DT;
    const Z = zoneAt(p.x, p.z);
    if (Z.trap > .5) { v.set(0, 0, 0); return finish('rest'); } // traps swallow the disc: no roll
    // a ledge high above the fairway: the disc keeps sliding off it toward the fairway instead of stopping up there
    if ((F.ledgeK = (F.ledgeK || 0) + 1) % 6 === 1) { const t = nearestOnLine(p.x, p.z); F.ledge = hAt(p.x, p.z) - fairwayY(t) > 6 ? t : null; }
    if (F.ledge) { const lx = F.ledge.x - p.x, lz = F.ledge.z - p.z, ll = Math.hypot(lx, lz) || 1; v.x += lx / ll * 5 * DT; v.z += lz / ll * 5 * DT; }
    const hs = Math.hypot(v.x, v.z), dec = (F.ledge ? 2 : 12 * (1 + Z.rough * .7)) * DT * n0.y;
    if (hs <= dec + .2 && n0.y > .88 && !F.ledge) { v.set(0, 0, 0); return finish('rest'); }
    if (hs > dec) { v.x -= v.x / hs * dec; v.z -= v.z / hs * dec; } v.y = 0;
  }
  p.addScaledVector(v, DT);
  F.maxY = Math.max(F.maxY, p.y);
  const c = collide(p, DISC_R);
  if (c) {
    p.addScaledVector(c.n, c.depth);
    const vn = v.dot(c.n);
    if (vn < 0) { if (Math.abs(vn) > 2) sfx.thunk(); v.addScaledVector(c.n, -1.4 * vn).multiplyScalar(.5); F.hits++; F.bank *= .3; }
  }
  const dy = p.y - basketPos.y, bd = Math.hypot(p.x - basketPos.x, p.z - basketPos.z);
  if (shot && bd < shot.passD) { shot.passD = bd; shot.passY = dy; }
  if (bd < .48 && dy > .4 && dy < 1.55 && !F.spit) {
    // chains catch any putt that hits the middle at a normal speed; only a clearly-too-hard throw or an edge clip spits out
    const hs = Math.hypot(v.x, v.z), miss = hs > .5 ? Math.abs(v.x * (basketPos.z - p.z) - v.z * (basketPos.x - p.x)) / hs : 0; // how far the line passes from the pole
    if (hs > 17 || (miss > .36 && hs > 5)) {
      F.spit = true; sfx.chains();
      const ox = (p.x - basketPos.x) / (bd || 1), oz = (p.z - basketPos.z) / (bd || 1), vn = v.x * ox + v.z * oz;
      if (hs > 17) v.multiplyScalar(.18); else { v.x -= 1.6 * vn * ox; v.z -= 1.6 * vn * oz; v.multiplyScalar(.45); }
      p.x = basketPos.x + ox * .5; p.z = basketPos.z + oz * .5;
      say('Spit out', hs > 17 ? 'too hard' : 'clipped the edge', 1400);
    } else return finish('chains');
  }
  const g = hAt(p.x, p.z);
  if (g < H.wl && p.y < H.wl + .03) return finish('water');
  if (!F.ground && p.y <= g + .05) {
    const n = tNormal(p.x, p.z);
    if (n.y < .7) {
      p.copy(F.prev);
      const vn = v.dot(n);
      if (vn < 0) { if (Math.abs(vn) > 2) sfx.thunk(); v.addScaledVector(n, -1.4 * vn).multiplyScalar(.5); }
      F.hits++; F.bank *= .3;
      // push back out the way it came, never pop up onto the cliff
      for (let k = 0; k < 10 && p.y < hAt(p.x, p.z) + .05; k++) { p.x += n.x * .2; p.z += n.z * .2; }
      if (p.y < hAt(p.x, p.z) + .05) p.y = hAt(p.x, p.z) + .05;
    } else {
      p.y = g + .05;
      if (v.y < -3 && !F.hits) { v.y *= -.2; v.multiplyScalar(.6); F.hits++; sfx.land(); }
      else { F.ground = true; v.y = 0; v.multiplyScalar(.7); sfx.land(); }
    }
  }
  if (F.ground) {
    const n1 = tNormal(p.x, p.z);
    if (n1.y < .7 && v.x * n1.x + v.z * n1.z < 0) {
      // sliding into a cliff face: bounce off it instead of climbing it
      F.wallN = (F.wallN || 0) + 1;
      p.x = F.prev.x; p.z = F.prev.z;
      const hl = Math.hypot(n1.x, n1.z) || 1, nx = n1.x / hl, nz = n1.z / hl, vn = v.x * nx + v.z * nz;
      v.x -= 1.5 * vn * nx; v.z -= 1.5 * vn * nz; v.multiplyScalar(.5);
    }
    p.y = hAt(p.x, p.z) + .05;
  }
  if (!F.ground && TREES.length && !F.dropThrough) treeHit(p, v, F);
  if (outOfBounds(p.x, p.z)) return finish('ob');
  if ((F.ground || F.hits) && Math.round(F.t / DT) % 90 === 0) { if (F.chk && F.p.distanceTo(F.chk) < .25) return finish('rest'); F.chk = F.p.clone(); } // stopped moving: rest now
  if (F.hits > 30 || (F.wallN || 0) > 60 || F.t > (F.ground || F.hits ? 10 : 20)) return finish('rest'); // never let a stuck disc hang the game
}
let resultTimer = 0;
function finish(kind) {
  const F = flight; F.landed = kind; mode = 'result';
  evaluateShot(kind);
  const thrown = Math.hypot(F.p.x - S.lie.x, F.p.z - S.lie.z), drop = Math.round((S.lie.y - hAt(F.p.x, F.p.z)) * FT);
  const stats = `${lastThrowTxt} · peak ${ft(F.maxY - S.lie.y)} ft`;
  if (kind === 'chains') { sfx.chains(); F.p.set(basketPos.x, basketPos.y + .7, basketPos.z); resultTimer = setTimeout(holeDone, 2800); celebrate(S.strokes, H.par, `${ft(thrown)} ft`); return; }
  if (H.island) {
    const I = H.island, onI = kind !== 'water' && kind !== 'ob' && Math.hypot(F.p.x - I[0], F.p.z - I[1]) < I[2] && hAt(F.p.x, F.p.z) > I[3];
    if (!onI) {
      if (kind === 'water') sfx.splash();
      S.strokes++;
      say(kind === 'water' ? 'In the river' : 'Missed the island', 'Re-tee · +1 penalty', 2200);
      resultTimer = setTimeout(() => nextLie({ x: H.tee[0], z: H.tee[1] }), 2200); return;
    }
  }
  if (kind === 'rest' && zoneAt(F.p.x, F.p.z).ob > .5) kind = F.landed = 'ob';
  if (kind === 'water' || kind === 'ob') {
    if (kind === 'water') sfx.splash();
    S.strokes++;
    say(kind === 'water' ? 'In the water' : 'Out of bounds', '+1 penalty · ' + stats, 2200);
    resultTimer = setTimeout(() => nextLie(S.lie), 2200); return;
  }
  // Daniel (Dec 24): no unplayable lies; only water and out of bounds cost a throw.
  if (Math.hypot(F.p.x - basketPos.x, F.p.z - basketPos.z) < 1.3) {
    S.strokes++; sfx.chains(); celebrate(S.strokes, H.par, 'Tap-in'); resultTimer = setTimeout(holeDone, 2600); return;
  }
  if (hAt(F.p.x, F.p.z) > H.obH) {
    S.strokes++; say('Out of bounds', '+1 penalty · ' + stats, 2200);
    resultTimer = setTimeout(() => nextLie(S.lie), 2200); return;
  }
  const spot = standSpot(F.p.x, F.p.z);   // play it where it lies; a disc against a wall or rock is slid out just far enough to stand
  const lk = lieKind(spot.x, spot.z);
  say(`${ft(thrown)} ft · ${lieName(lk)}`, (lk === 'trap' ? 'next throw goes 20% shorter · ' : '') + stats + (Math.abs(drop) > 6 ? ` · ${drop > 0 ? 'dropped' : 'climbed'} ${Math.abs(drop)} ft` : ''), 2000);
  resultTimer = setTimeout(() => nextLie(spot), 2000);
}
function nearestOnLine(x, z) {
  const L = H.line || [H.tee, H.basket]; let best = null, bd = 1e9;
  for (let i = 0; i < L.length - 1; i++) {
    const [ax, az] = L[i], [bx, bz] = L[i + 1], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz) || 1, t = clamp(((x - ax) * dx + (z - az) * dz) / (len * len), 0, 1);
    const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz); if (d < bd) { bd = d; best = { x: px, z: pz, ux: dx / len, uz: dz / len }; }
  }
  return best;
}
// fairway height near a spot: the highest of the line points 15 m back, level and 15 m ahead (tiers and climbs count)
function fairwayY(t) { return Math.max(...[-15, 0, 15].map(o => hAt(t.x + t.ux * o, t.z + t.uz * o))); }
// nearest spot (rings out to 8 m) where a player can stand and throw: not inside a wall, rock or tree trunk, not on a cliff face, not under water
function standOk(x, z) {
  const g = hAt(x, z);
  return tNormal(x, z).y > .6 && g > H.wl + .3 && !collide(new THREE.Vector3(x, g + 1, z), .4) && !collide(new THREE.Vector3(x, g + .3, z), .4);
}
function standSpot(x, z) {
  if (H.island || standOk(x, z)) return { x, z };
  for (let r = .25; r <= 8; r += .25) {
    const n = Math.max(8, Math.round(r * 12));
    for (let i = 0; i < n; i++) { const a = i / n * 6.2832, qx = x + Math.cos(a) * r, qz = z + Math.sin(a) * r; if (standOk(qx, qz)) return { x: qx, z: qz }; }
  }
  return { x, z };
}
function nextLie(l) {
  const cap = H.cap || 9; if (S.strokes >= cap) { S.strokes = cap; return holeDone(true); }
  miniPath.push({ x: S.lie.x, z: S.lie.z }); S.prevLie = { ...S.lie }; setLie(l.x, l.z);
  S.heading = headingTo(S.lie.x, S.lie.z);
  mode = 'aim'; camLerp = .05; autoDisc(); aimDefault(); updateHud(); snap();
  if (lieKind(S.lie.x, S.lie.z) === 'trap') $('hint').textContent = lieName('trap') + ': throws go 20% shorter';
}
const NAMES = { '-3': 'Albatross', '-2': 'Eagle', '-1': 'Birdie', '0': 'Par', '1': 'Bogey', '2': 'Double bogey', '3': 'Triple bogey' };
function holeDone(capped) {
  S.scores[S.hole] = S.strokes;
  const diff = S.strokes - H.par;
  $('cardT').textContent = S.strokes === 1 ? 'Ace!' : capped ? 'Picked up' : (NAMES[diff] || (diff > 0 ? '+' + diff : diff));
  $('cardS').textContent = `${H.name}: ${S.strokes} throws on a par ${H.par}.`;
  $('cardRows').innerHTML = HOLES.map((h, i) => `<tr><td>${i + 1}. ${h.name}</td><td>${h.par}</td><td>${S.scores[i] ?? '–'}</td></tr>`).join('')
    + `<tr><th>Total</th><th>${HOLES.reduce((a, h) => a + h.par, 0)}</th><th>${S.scores.reduce((a, b) => a + (b || 0), 0)} (${rel(total())})</th></tr>`;
  $('next').textContent = S.hole === HOLES.length - 1 ? 'Play again' : 'Next hole';
  $('card').hidden = false; mode = 'card'; updateHud(); snap();
}
$('next').addEventListener('click', () => {
  $('card').hidden = true;
  if (S.hole === HOLES.length - 1) { S.scores = []; startHole(0); } else startHole(S.hole + 1);
});

