/* Touch controls, Precision mode, power meter, shot feedback. Owner: Claude. */
/* ---------- touch input ---------- */
const pad = $('pad'), px = pad.getContext('2d');
let touch = null, look = null, padFade = 0, lastPath = null;
const inZone = y => y > innerHeight * (innerWidth > innerHeight ? .38 : .54);
const longSide = () => Math.max(innerWidth, innerHeight);
pad.addEventListener('pointerdown', e => {
  if (mode !== 'aim') return;
  audio();
  pad.setPointerCapture(e.pointerId);
  if (inZone((e.clientY + scrollY))) { touch = { id: e.pointerId, pts: [{ x: e.clientX, y: (e.clientY + scrollY), t: e.timeStamp }], x0: e.clientX, y0: (e.clientY + scrollY), phase: 'angle', bank: 0, power: 0, low: (e.clientY + scrollY), lowX: e.clientX }; meter.live = 0; }
  else look = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
pad.addEventListener('pointermove', e => {
  if (touch && e.pointerId === touch.id) {
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const c of (evs.length ? evs : [e])) touch.pts.push({ x: c.clientX, y: (c.clientY + scrollY), t: c.timeStamp || e.timeStamp });
    if (ctrlMode === 'classic') meter.live = meter.live * .5 + powerFrom(touch.pts) * .5;
    else precisionMove(e.clientX, (e.clientY + scrollY));
  } else if (look && e.pointerId === look.id) {
    S.heading += (e.clientX - look.x) * .005; S.pitch = clamp(S.pitch - (e.clientY - look.y) * .004, -.45, .6); look.x = e.clientX; look.y = e.clientY;
  }
});
function endTouch(e) {
  if (look && e.pointerId === look.id) { look = null; snap(); return; }
  if (!touch || e.pointerId !== touch.id) return;
  const T = touch, pts = touch.pts; touch = null;
  pts.push({ x: e.clientX, y: (e.clientY + scrollY), t: e.timeStamp });
  if (ctrlMode === 'classic') analyze(pts); else { precisionRelease(T, e.clientX, (e.clientY + scrollY), pts); if (mode === 'aim') showLastCard(); }
}
pad.addEventListener('pointerup', endTouch);
pad.addEventListener('pointercancel', e => { touch = null; look = null; });

/* ---------- Precision mode: slide to tilt, pull to set power, flick straight to release ---------- */
let ctrlMode = 'precision';
try { ctrlMode = localStorage.getItem('dgCtrl') || 'precision'; } catch (e) {}
function pullFull() { const T = touch, base = innerHeight * (innerWidth > innerHeight ? .34 : .26); return T && T.py0 != null ? Math.max(70, Math.min(base, innerHeight - fitPx() - 14 - T.py0)) : base; }
function precisionMove(x, y) {
  const T = touch;
  if (T.phase === 'angle') { T.phase = 'power'; T.py0 = T.y0; }
  if (T.phase === 'power') {
    if (y > T.low) { T.low = y; T.lowX = x; T.lowI = T.pts.length - 1; }
    T.power = clamp((T.low - T.py0) / pullFull(), 0, 1); meter.live = T.power;
    if (T.low - y > 14) T.phase = 'flick';
  }
}
// the upswing: its direction (relative to where the camera faces) and its bend are the throw
function heightLabel(deg, la0) { return deg < 0 ? 'Down' : deg < la0 - 1.5 ? 'Low' : deg <= la0 + 3.5 ? 'Normal' : deg < 30 ? 'High' : 'Sky'; }
function swingShape(st) {
  const S0 = st[0], E = st[st.length - 1], cx = E.x - S0.x, cy = E.y - S0.y, len = Math.hypot(cx, cy) || 1;
  let dev = 0;
  for (const p of st) { const c = (cx * (p.y - S0.y) - cy * (p.x - S0.x)) / len; if (Math.abs(c) > Math.abs(dev)) dev = c; }
  const ang = Math.atan2(cx, -cy);
  const la0 = DISCS[S.discIdx].la, L = -cy / innerHeight; // swing length = launch angle in degrees
  const hr = DISCS[S.discIdx].hRange || [-8, 65]; // driver: low line to sky lob; mid: near-flat; putter: always chest level
  const hMul = L < .18 ? lerp(hr[0], la0 - 1, clamp(L / .18, 0, 1)) : L < .42 ? lerp(la0 - 1, la0 + 2, (L - .18) / .24) : lerp(la0 + 2, hr[1], clamp((L - .42) / .33, 0, 1) ** 1.3);
  const hLbl = heightLabel(hMul, la0);
  return { aim: clamp(ang, -.8, .8) * .18, bank: clamp(-dev / len * 6, -1, 1), rise: -cy, hMul, hLbl };
}
function precisionRelease(T, x, y, pts) {
  if (mode !== 'aim') return;
  const st = pts.slice(T.lowI || 0);
  if (T.phase !== 'flick' || T.low - y < 30 || T.power < .03 || st.length < 2) {
    lastPath = { pts, ok: false }; padFade = 1;
    $('hint').textContent = T.power < .03 ? 'Pull down first' : 'Swing up farther';
    return;
  }
  const sh = swingShape(st), shake0 = swingShake(st), G = gradeThrow(sh.aim, shake0, sh.bank);
  const bank = assistMix(sh.bank, assistBank(sh.bank), G.help);
  lastPath = { pts: st, ok: true }; padFade = 1;
  meter.last = T.power; meter.shown = T.power; meter.hold = 2.5;
  const shake = shake0 * (1 - G.help) * (1 - G.help);
  const aim = assistMix(sh.aim, 0, G.help), la = clamp(launchAngle(T.power, sh.hMul), -12, 75);
  lastAim = aim;
  // the preview's curve correction is the throw you meant; what the grade didn't forgive is added on top
  launch(T.power, aim + curveComp(DISCS[S.discIdx], T.power, la, bankAngle(assistBank(sh.bank))), bank, true, sh.hMul, shake);
  if (assistLvl !== 'hard') badge(G.label, G.help < 1 ? `assist ${Math.round(G.help * 100)}%` : '', G.miss <= ASSIST[assistLvl].win ? 'g' : G.help > .4 ? 'y' : 'r');
}
let lastAcc = null, lastAim = null, shot = null, shotFb = null;
function row(k, v, cls) { return `<div class="r"><b>${k}</b><span class="${cls || ''}">${v}</span></div>`; }
function badge(txt, sub, c) { const e = $('shot'); e.className = 'on ' + c; e.innerHTML = txt + (sub ? `<small>${sub}</small>` : ''); }
function liveShot(T, sh) {
  if (ctrlMode !== 'precision') return;
  if (T.power > COMFORT) badge('Overpowered!', 'risky', 'r'); else $('shot').className = '';
}
function evaluateShot(kind) {
  if (!shot) return; const F = flight, sh = shot;
  const bx = basketPos.x - sh.lie.x, bz = basketPos.z - sh.lie.z, d0 = Math.hypot(bx, bz) || 1, ux = bx / d0, uz = bz / d0;
  const lx = F.p.x - sh.lie.x, lz = F.p.z - sh.lie.z, along = lx * ux + lz * uz, lat = lx * -uz + lz * ux;
  const tol = Math.max(2, d0 * .08), latTol = Math.max(1.5, d0 * .07);
  let v;
  if (kind === 'chains') v = ['Chains!', '', 'g'];
  else if (sh.over > .02) v = [sh.bankErr > .15 ? 'Turned over' : 'Overpowered', ft(Math.hypot(lx, lz)) + ' ft', 'r'];
  else if (sh.reach !== false && along > d0 + tol) v = ['Too hard', ft(along - d0) + ' ft long', 'r'];
  else if (sh.passD < 3 && sh.passY > 1.55) v = ['Too high', 'over the chains', 'r'];
  else if (sh.passD < 3 && sh.passY < .4) v = ['Too low', 'under the basket', 'r'];
  else if (Math.abs(lat) > latTol) v = [lat > 0 ? 'Wide right' : 'Wide left', ft(Math.abs(lat)) + ' ft', Math.abs(lat) > latTol * 2.5 ? 'r' : 'y'];
  else if (sh.reach !== false && along < d0 - tol && kind === 'rest' && F.hits === 0) v = ['Short', ft(d0 - along) + ' ft', 'y'];
  else if (sh.wob > .45) v = ['Shaky release', '', 'y'];
  else if (F.hits && kind === 'rest') v = ['Clipped it', '', 'y'];
  else v = ['Perfect!', '', 'g'];
  meter.lastBad = v[2] === 'r';
  shotFb = v; badge(...v);
}
function showLastCard() { if (ctrlMode === 'precision' && shotFb) badge(...shotFb); else $('shot').className = ''; }
function setCtrlMode(m) {
  ctrlMode = m; try { localStorage.setItem('dgCtrl', m); } catch (e) {}
  $('ctrl').textContent = m === 'classic' ? 'Controls: Classic' : 'Controls: Precision';
  $('hint').textContent = hintText(); showLastCard();
}
function hintText() { return S.thrown ? '' : ctrlMode === 'classic' ? 'Pull back, flick up' : 'Pull down, swing up'; }

// flick speed over the last 90 ms, spread so soft, medium and hard flicks all land in different places
function powerFrom(pts) {
  const E = pts[pts.length - 1]; let k = pts.length - 1;
  while (k > 0 && E.t - pts[k].t < 90) k--;
  const dt = Math.max(16, E.t - pts[k].t), up = Math.max(0, pts[k].y - E.y), side = Math.abs(E.x - pts[k].x);
  const hps = (Math.hypot(up, side * .5) / longSide()) / (dt / 1000);
  return clamp((hps - .45) / 4.6, .04, 1);
}
/* ---------- power meter: live fill, target zone, last throw ---------- */
const meter = { live: 0, shown: 0, last: null, hold: 0, key: '', target: 1, table: null };
const SAFE_L = (() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;padding-left:env(safe-area-inset-left)'; document.body.appendChild(d); const v = parseFloat(getComputedStyle(d).paddingLeft) || 0; d.remove(); return v; })();
const SIMF = { v: new THREE.Vector3(), n: new THREE.Vector3(), bank: 0, bank0: 0 }, SIMDIR = new THREE.Vector3(1, 0, 0);
function simRange(d, power, dh, sp) {
  const F = SIMF; discStart(F, SIMDIR, sp ?? discSpeed(d, power), d.la + 3 * power, 0); let x = .4, y = 1.15, hit = 0;
  for (let i = 0; i < 3000; i++) {
    airStep(F, d, hit ? .25 : 1); x += F.v.x * DT; y += F.v.y * DT;
    if (y <= dh && F.v.y < 0) { if (F.v.y < -3 && !hit) { F.v.y *= -.2; F.v.x *= .6; hit = 1; y = dh; } else break; }
  }
  const vx = F.v.x * .7; return x + Math.sign(vx) * vx * vx / 24;
}
// calibrate launch speed per disc so flat carry = power x reach (putter also gets a putting scale)
function calibrateSpeeds() {
  const tab = {}, N = 20;
  for (const [key, d, reach] of [...DISCS.map(d => [d.id, d, d.reach]), ['putt', DISCS[2], PUTT_REACH]]) {
    const t = [];
    for (let i = 0; i <= N; i++) {
      const p = i / N, want = Math.max(.3, p * reach); let lo = .3, hi = 70;
      for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2; if (simRange(d, p, 0, m) < want) lo = m; else hi = m; }
      t.push((lo + hi) / 2);
    }
    tab[key] = t;
  }
  SPEED_TAB = tab;
}
calibrateSpeeds();
function simHeightAt(d, power, dist) {
  const F = SIMF; discStart(F, SIMDIR, discSpeed(d, power), d.la + 3 * power, 0); let x = .4, y = 1.15;
  for (let i = 0; i < 3000; i++) {
    airStep(F, d, 1); x += F.v.x * DT; y += F.v.y * DT;
    if (x >= dist) return y; if (y < -20 || F.v.x < 0) break;
  }
  return -1e9;
}
function targetPower() {
  const key = `${S.lie.x.toFixed(1)},${S.lie.z.toFixed(1)},${S.discIdx}`;
  if (meter.key !== key) {
    meter.key = key; const d = DISCS[S.discIdx], dh = basketPos.y - S.lie.y, dist = distToBasket();
    let t = 1;
    if (dist <= 30) { for (let p = .04; p <= 1.0001; p += .01) { if (simHeightAt(d, p, dist) >= dh + .75) { t = p; break; } } if (t === 1) for (let p = .04; p <= 1.0001; p += .01) { if (simRange(d, p, dh) >= dist) { t = p; break; } } } // putts: arrive at chain height
    else for (let p = .04; p <= 1.0001; p += .01) { if (simRange(d, p, dh) >= dist) { t = p; break; } }
    meter.target = t; meter.reach = t < 1;
  }
  return meter.target;
}
function drawTilt(T) {
  px.save();
  const last = T.pts[T.pts.length - 1];
  // power pull guide
  px.strokeStyle = 'rgba(255,255,255,.45)'; px.lineWidth = 2; px.setLineDash([6, 6]);
  px.beginPath(); px.moveTo(T.x0, T.y0); px.lineTo(T.x0, T.y0 + pullFull()); px.stroke(); px.setLineDash([]);
  px.fillStyle = '#fff'; px.font = '700 13px Rubik, system-ui, sans-serif'; px.textAlign = 'center'; px.shadowColor = 'rgba(0,0,0,.7)'; px.shadowBlur = 3;
  if (T.phase === 'flick') {
    const st = T.pts.slice(T.lowI || 0);
    // straight reference from the bottom of the pull
    const hz = innerHeight; px.lineWidth = 6; px.lineCap = 'butt';
    [[0, .18, 'rgba(120,180,255,.5)', 'LOW'], [.18, .42, 'rgba(255,255,255,.35)', 'NORMAL'], [.42, .9, 'rgba(255,150,90,.5)', 'HIGH']].forEach(([a, b, c, t]) => { px.strokeStyle = c; px.beginPath(); px.moveTo(T.lowX - 14, T.low - a * hz); px.lineTo(T.lowX - 14, Math.max(4, T.low - b * hz)); px.stroke(); px.save(); px.font = '700 10px Rubik, system-ui, sans-serif'; px.fillStyle = 'rgba(255,255,255,.8)'; px.textAlign = 'right'; const yy = T.low - (a + Math.min(b, (T.low - 10) / hz)) / 2 * hz; if (yy > 10) px.fillText(t, T.lowX - 20, yy + 3); px.restore(); });
    px.strokeStyle = 'rgba(255,255,255,.55)'; px.lineWidth = 2; px.beginPath(); px.moveTo(T.lowX, T.low); px.lineTo(T.lowX, T.low - 170); px.stroke();
    px.strokeStyle = '#ffd23f'; px.lineWidth = 5; px.lineCap = px.lineJoin = 'round'; px.beginPath(); px.moveTo(st[0].x, st[0].y); for (const p of st) px.lineTo(p.x, p.y); px.stroke();
    if (st.length > 2) { const sh = swingShape(st), deg = Math.round(sh.aim * 57.3); px.fillText(`${sh.hLbl} · ${deg === 0 ? 'straight' : Math.abs(deg) + '° ' + (deg > 0 ? 'right' : 'left')} · ${Math.abs(sh.bank) < .06 ? 'no curve' : 'curve ' + (sh.bank > 0 ? 'right ' : 'left ') + Math.round(Math.abs(sh.bank) * 100) + '%'}`, T.lowX, T.low - 180); liveShot(T, sh); }
  } else { px.fillText(T.power < .03 ? 'Pull down for power' : `Power ${Math.round(T.power * 100)}% · now swing up`, T.x0, T.y0 - 30); liveShot(T, null); }
  px.fillStyle = DISCS[S.discIdx].color; px.strokeStyle = '#fff'; px.lineWidth = 3; px.shadowBlur = 0;
  px.beginPath(); px.arc(last.x, last.y, 20, 0, 7); px.fill(); px.stroke();
  px.restore();
}
function drawMeter(w, h) {
  h -= fitPx();
  if (!(mode === 'aim' || meter.hold > 0)) return;
  const x = 18 + SAFE_L, top = h * (w > h ? .33 : .3), bot = h * (w > h ? .82 : .7), H_ = bot - top, bw = 18;
  const tp = mode === 'aim' ? targetPower() : meter.target;
  px.save(); px.globalAlpha = 1;
  px.fillStyle = 'rgba(20,12,4,.55)'; px.beginPath(); px.roundRect ? px.roundRect(x - 4, top - 4, bw + 8, H_ + 8, 10) : px.rect(x - 4, top - 4, bw + 8, H_ + 8); px.fill();
  // red zone: past comfort power the throw gets wild
  const ry = bot - H_, rh = (1 - COMFORT) * H_; px.fillStyle = 'rgba(255,60,40,.38)'; px.fillRect(x, ry, bw, rh);
  px.strokeStyle = '#ff5a3c'; px.lineWidth = 2; px.beginPath(); px.moveTo(x - 3, ry + rh); px.lineTo(x + bw + 3, ry + rh); px.stroke();
  // target zone
  const band = .05, ty0 = bot - Math.min(1, tp + band) * H_, ty1 = bot - Math.max(0, tp - band) * H_;
  px.fillStyle = meter.reach ? 'rgba(90,220,110,.55)' : 'rgba(90,220,110,.3)'; px.fillRect(x, ty0, bw, ty1 - ty0);
  // fill
  const v = clamp(touch ? meter.live : meter.shown, 0, 1), fy = bot - v * H_;
  const gr = px.createLinearGradient(0, bot, 0, top); gr.addColorStop(0, '#5ad26e'); gr.addColorStop(.55, '#ffd23f'); gr.addColorStop(1, '#ff5a3c');
  px.fillStyle = gr; px.globalAlpha = .9; px.fillRect(x + 3, fy, bw - 6, bot - fy); px.globalAlpha = 1;
  // ticks
  px.strokeStyle = 'rgba(255,255,255,.35)'; px.lineWidth = 1;
  for (let i = 1; i < 10; i++) { const y = bot - i / 10 * H_; px.beginPath(); px.moveTo(x, y); px.lineTo(x + (i % 5 ? 5 : bw), y); px.stroke(); }
  // last throw marker
  if (meter.last != null) { const y = bot - meter.last * H_; px.fillStyle = meter.lastBad ? '#ff5a4a' : '#fff'; px.beginPath(); px.moveTo(x + bw + 2, y); px.lineTo(x + bw + 10, y - 6); px.lineTo(x + bw + 10, y + 6); px.fill(); }
  px.fillStyle = '#fff'; px.font = '700 12px Rubik, system-ui, sans-serif'; px.textAlign = 'left'; px.shadowColor = 'rgba(0,0,0,.7)'; px.shadowBlur = 3;
  px.fillText('POWER', x - 4, top - 10);
  px.save(); px.font = '800 10px Rubik, system-ui, sans-serif'; px.fillStyle = '#ff8a70'; px.fillText('RISK', x + bw + 6, ry + rh / 2 + 4); px.restore();
  px.fillText(`${Math.round(v * 100)}%`, x - 2, bot + 20);
  px.font = '600 11px Rubik, system-ui, sans-serif'; px.fillStyle = '#b9f5c3';
  if (ctrlMode !== 'precision') px.fillText(meter.reach ? `target ${Math.round(tp * 100)}%` : 'max: go!', x + bw + 14, (ty0 + ty1) / 2 + 4);
  px.restore();
}

function analyze(pts) {
  if (mode !== 'aim') return;
  let iLow = 0;
  for (let i = 0; i < pts.length; i++) if (pts[i].y >= pts[iLow].y) iLow = i;
  const st = pts.slice(iLow), S0 = st[0], E = st[st.length - 1];
  const rise = S0.y - E.y;
  if (st.length < 2 || rise < longSide() * .05) { lastPath = { pts, ok: false }; padFade = 1; $('hint').textContent = 'Flick up faster'; return; }
  const power = powerFrom(st);
  meter.last = power; meter.shown = power; meter.hold = 2.5;
  // aim from chord
  const cx = E.x - S0.x, cy = E.y - S0.y, len = Math.hypot(cx, cy);
  const aimOff = clamp(Math.atan2(cx, -cy), -.6, .6) * .5;
  // curve from bulge
  let dev = 0;
  for (const p of st) { const c = (cx * (p.y - S0.y) - cy * (p.x - S0.x)) / len; if (Math.abs(c) > Math.abs(dev)) dev = c; }
  const rawBank = clamp(-dev / len * 3.2, -1, 1), G = gradeThrow(aimOff * .3, 0, rawBank);
  const bank = assistMix(rawBank, assistBank(rawBank), G.help), aim = assistMix(aimOff, 0, G.help), la = clamp(launchAngle(power, null), -12, 75);
  lastPath = { pts: st, ok: true }; padFade = 1;
  launch(power, aim + curveComp(DISCS[S.discIdx], power, la, bankAngle(assistBank(rawBank))), bank, true);
}

function drawPad() {
  const w = innerWidth, h = innerHeight;
  px.clearRect(0, 0, w, h);
  drawMeter(w, h);
  if (touch && ctrlMode === 'precision') { drawTilt(touch); return; }
  const path = touch ? touch.pts : lastPath && padFade > 0 ? lastPath.pts : null;
  if (path && path.length > 1) {
    px.globalAlpha = touch ? 1 : padFade;
    px.lineWidth = 6; px.lineCap = px.lineJoin = 'round';
    px.strokeStyle = touch ? '#ffffff' : lastPath.ok ? '#ffd23f' : '#ff8a7a';
    px.beginPath(); px.moveTo(path[0].x, path[0].y);
    for (const p of path) px.lineTo(p.x, p.y);
    px.stroke();
    if (touch) {
      const p = path[path.length - 1];
      px.fillStyle = DISCS[S.discIdx].color; px.beginPath(); px.arc(p.x, p.y, 22, 0, 7); px.fill();
      px.strokeStyle = '#fff'; px.lineWidth = 3; px.stroke();
    }
    px.globalAlpha = 1;
  } else if (mode === 'aim') {
    const y = h * (w > h ? .8 : .78), x = w / 2;
    px.globalAlpha = .55; px.fillStyle = DISCS[S.discIdx].color;
    px.beginPath(); px.arc(x, y, 24, 0, 7); px.fill();
    px.strokeStyle = '#fff'; px.lineWidth = 3; px.stroke(); px.globalAlpha = 1;
  }
}


