/* Disc, audio, game state, scoring, HUD, wind circle, minimap. Owner: Claude. */
/* ---------- disc + trail ---------- */
const discMesh = new THREE.Group(), _discN = new THREE.Vector3(0, 1, 0), UP_ = new THREE.Vector3(0, 1, 0);
const discMat = new THREE.MeshPhysicalMaterial({ color: C(DISCS[0].color), roughness: .35, clearcoat: 1, clearcoatRoughness: .2 });
{
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.2, .22, .05, 36), discMat); body.castShadow = true; discMesh.add(body);
  const top = new THREE.Mesh(new THREE.TorusGeometry(.13, .012, 6, 24), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  top.rotation.x = Math.PI / 2; top.position.y = .027; discMesh.add(top);
}
scene.add(discMesh);
const shadow = new THREE.Mesh(new THREE.CircleGeometry(.28, 20), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .16, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
const TRAIL_MAX = 2400;
const trailGeo = new THREE.BufferGeometry();
trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL_MAX * 3), 3));
trailGeo.setDrawRange(0, 0);
const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .55, toneMapped: false }));
trail.frustumCulled = false; scene.add(trail);
let trailN = 0;
function trailPush(p) {
  if (trailN >= TRAIL_MAX) return;
  trailGeo.attributes.position.setXYZ(trailN++, p.x, p.y, p.z);
  trailGeo.setDrawRange(0, trailN); trailGeo.attributes.position.needsUpdate = true;
}
const aimDots = [];
{
  const m = new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .7, depthWrite: false, toneMapped: false });
  for (let i = 0; i < 9; i++) { const d = new THREE.Mesh(new THREE.CircleGeometry(.14, 10), m); d.rotation.x = -Math.PI / 2; scene.add(d); aimDots.push(d); }
}

/* ---------- audio ---------- */
let ac = null;
function audio() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } }
function tone(f, dur, vol, type, when) {
  if (!ac) return; const t = ac.currentTime + (when || 0);
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.value = f;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
}
function noise(dur, vol, freq) {
  if (!ac) return; const n = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = n.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = n; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(ac.destination); s.start();
}
const sfx = {
  whoosh: () => noise(.35, .5, 900),
  thunk: () => { tone(90, .25, .5, 'triangle'); noise(.1, .4, 300); },
  splash: () => noise(.7, .7, 600),
  chains: () => { for (let i = 0; i < 16; i++) tone(2200 + Math.random() * 2600, .25 + Math.random() * .4, .08, 'sine', i * .03 + Math.random() * .04); },
  land: () => noise(.15, .3, 250),
  leaves: () => noise(.35, .28, 1800)
};

/* ---------- game state ---------- */
const S = { hole: 0, strokes: 0, scores: [], lie: { x: 0, y: 0, z: 0 }, prevLie: { x: 0, y: 0, z: 0 }, heading: 0, pitch: 0, nose: 0, discIdx: 0, started: false };
let mode = 'intro';
const flight = { p: new THREE.Vector3(), v: new THREE.Vector3(), prev: new THREE.Vector3(), bank: 0, bank0: 0, n: new THREE.Vector3(0, 1, 0), disc: DISCS[0], hits: 0, ground: false, t: 0, spin: 0, landed: null, maxY: 0 };
function headingTo(x, z) { return Math.atan2(basketPos.x - x, -(basketPos.z - z)); }
function fwd(h) { return new THREE.Vector3(Math.sin(h), 0, -Math.cos(h)); }
function distToBasket() { return Math.hypot(basketPos.x - S.lie.x, basketPos.z - S.lie.z); }
function autoDisc() { const d = distToBasket(); setDisc(d < PUTT_RANGE ? 2 : d < 75 ? 1 : 0); }
function setDisc(i) {
  S.discIdx = i; discMat.color.copy(C(DISCS[i].color));
  [...$('discs').querySelectorAll('button')].forEach((b, k) => b.classList.toggle('on', k === i));
  $('discs').querySelector('.nm').textContent = DISCS[i].name;
}
$('discs').innerHTML = '<div class="row">' + DISCS.map((d, i) => `<button type="button" data-i="${i}" aria-label="${d.name}"><i style="background:${d.color}"></i></button>`).join('') + '</div><div class="nm"></div>';
$('discs').addEventListener('click', e => { const b = e.target.closest('button'); if (b && mode === 'aim') setDisc(+b.dataset.i); });
$('face').addEventListener('click', () => { if (mode === 'aim') { S.heading = headingTo(S.lie.x, S.lie.z); aimDefault(); } });
function total() { let t = 0; S.scores.forEach((s, i) => { t += s - HOLES[i].par; }); return t; }
function rel(t) { return t === 0 ? 'E' : t > 0 ? '+' + t : '' + t; }
const ft = m => Math.round(m * FT);
/* ---------- basket beacon: a colored beam into the sky ---------- */
const beaconU = { uTime, uFade: { value: 1 } };
let beacon = null;
function buildBeacon(bp) {
  const g = new THREE.Group();
  const mk = (r, a) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, 160, 20, 1, true).translate(0, 80, 0), new THREE.ShaderMaterial({
    uniforms: { ...beaconU, uA: { value: a } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying float vY;void main(){vY=position.y/160.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float uTime,uFade,uA;varying float vY;void main(){float a=uA*(1.-smoothstep(.55,1.,vY))*(.8+.2*sin(uTime*3.-vY*40.))*uFade;gl_FragColor=vec4(mix(vec3(1.,.32,.08),vec3(1.,.8,.3),vY),a);}'
  }));
  if (H.beaconThin) g.add(mk(.1, .7), mk(.35, .16)); else g.add(mk(.45, .85), mk(1.3, .3));   // thin: a soft line of light, not a slab
  g.position.set(bp.x, bp.y + 1.6, bp.z); g.renderOrder = 5; beacon = g;
  return g;
}

/* ---------- wind circle: arrow points where the wind blows, relative to your view ---------- */
function drawWind() {
  const cv = $('wind'), dpr = Math.min(devicePixelRatio, 2), W = 58 * dpr;
  if (cv.width !== W) { cv.width = cv.height = W; }
  const w = H.wind || { mph: 0, dir: 0 }, k = w.mph + '|' + Math.round((w.dir - S.heading) * 40);
  if (drawWind.k === k) return; drawWind.k = k;
  const x = cv.getContext('2d'), c = W / 2; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, W);
  const col = w.mph < 4 ? '#3fc35a' : w.mph < 9 ? '#a6d23a' : w.mph < 15 ? '#ffb020' : '#ff4430';
  x.fillStyle = 'rgba(0,0,0,.42)'; x.beginPath(); x.arc(c, c, c - 1, 0, 6.3); x.fill();
  x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1.5 * dpr; x.beginPath(); x.arc(c, c, c - 3 * dpr, 0, 6.3); x.stroke();
  x.textAlign = 'center'; x.fillStyle = '#fff';
  if (w.mph < 1) {
    x.fillStyle = col; x.beginPath(); x.arc(c, c - 6 * dpr, 6 * dpr, 0, 6.3); x.fill();
    x.fillStyle = '#fff'; x.font = `800 ${11 * dpr}px system-ui`; x.fillText('CALM', c, c + 15 * dpr);
    return;
  }
  x.save(); x.translate(c, c - 4 * dpr); x.rotate(w.dir - S.heading);
  x.fillStyle = col; x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = dpr;
  x.beginPath(); x.moveTo(0, -17 * dpr); x.lineTo(10 * dpr, -2 * dpr); x.lineTo(4 * dpr, -2 * dpr); x.lineTo(4 * dpr, 13 * dpr); x.lineTo(-4 * dpr, 13 * dpr); x.lineTo(-4 * dpr, -2 * dpr); x.lineTo(-10 * dpr, -2 * dpr); x.closePath(); x.fill(); x.stroke();
  x.restore();
  x.font = `800 ${11 * dpr}px system-ui`; x.lineWidth = 3 * dpr; x.strokeStyle = 'rgba(0,0,0,.6)';
  x.strokeText(Math.round(w.mph) + ' mph', c, W - 7 * dpr); x.fillText(Math.round(w.mph) + ' mph', c, W - 7 * dpr);
}
/* ---------- mini map ---------- */
let miniImg = null, miniPath = [], miniW = 78, miniH = 160;
function buildMini() {
  const b = H.bounds, cv = $('mini'), dpr = Math.min(devicePixelRatio, 2);
  miniW = innerWidth > innerHeight ? 62 : 78; miniH = Math.round(clamp(miniW * (b[3] - b[2]) / (b[1] - b[0]), 90, innerWidth > innerHeight ? Math.max(80, innerHeight - 64 - 78) : 200));
  cv.width = miniW * dpr; cv.height = miniH * dpr; cv.style.width = miniW + 'px'; cv.style.height = miniH + 'px';
  const W = cv.width, Hh = cv.height, img = new ImageData(W, Hh);
  const water = C('#3d7fa6'), rock = C('#8c8880'), lo = C('#4b7a35'), hi = C('#89a85a'), c = new THREE.Color();
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) {
    const x = b[0] + (i + .5) / W * (b[1] - b[0]), z = b[2] + (j + .5) / Hh * (b[3] - b[2]), g = hAt(x, z);
    if (g < H.wl) c.copy(water); else if (g > H.obH - 14 || tNormal(x, z).y < .72) c.copy(rock);
    else { c.copy(lo).lerp(hi, clamp(g / 18, 0, 1)); const pd = playDist(H, x, z); if (pd < 12) c.lerp(C('#b5cf74'), .35 * (1 - pd / 12)); }
    const k = (j * W + i) * 4; img.data[k] = c.r * 255; img.data[k + 1] = c.g * 255; img.data[k + 2] = c.b * 255; img.data[k + 3] = 235;
  }
  const off = document.createElement('canvas'); off.width = W; off.height = Hh; const o = off.getContext('2d'); o.putImageData(img, 0, 0);
  o.fillStyle = 'rgba(25,50,22,.75)';
  for (const T of TREES) { if (T.flower) continue; const [u, v] = miniXY(T.x, T.z, W, Hh); o.beginPath(); o.arc(u, v, Math.max(1, T.rx * .3 / (b[1] - b[0]) * W), 0, 6.3); o.fill(); }
  miniImg = off; miniPath = [];
}
function miniXY(x, z, W, Hh) { const b = H.bounds; return [(x - b[0]) / (b[1] - b[0]) * W, (z - b[2]) / (b[3] - b[2]) * Hh]; }
function drawMini() {
  const cv = $('mini'); if (!miniImg) return;
  const ctx = cv.getContext('2d'), W = cv.width, Hh = cv.height, dpr = W / miniW;
  ctx.clearRect(0, 0, W, Hh); ctx.save(); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(0, 0, W, Hh, 12 * dpr) : ctx.rect(0, 0, W, Hh); ctx.clip();
  ctx.drawImage(miniImg, 0, 0);
  // throws so far
  const pts = [...miniPath, S.lie];
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.2 * dpr; ctx.setLineDash([3 * dpr, 2 * dpr]); ctx.beginPath();
  pts.forEach((p, i) => { const [u, v] = miniXY(p.x, p.z, W, Hh); i ? ctx.lineTo(u, v) : ctx.moveTo(u, v); }); ctx.stroke(); ctx.setLineDash([]);
  // basket
  const [bu, bv] = miniXY(basketPos.x, basketPos.z, W, Hh), pulse = 1 + Math.sin(clock * 4) * .25;
  ctx.fillStyle = 'rgba(255,200,60,.35)'; ctx.beginPath(); ctx.arc(bu, bv, 6 * dpr * pulse, 0, 6.3); ctx.fill();
  ctx.fillStyle = '#ffc83c'; ctx.strokeStyle = '#3a2a00'; ctx.lineWidth = dpr; ctx.beginPath(); ctx.arc(bu, bv, 3 * dpr, 0, 6.3); ctx.fill(); ctx.stroke();
  // player and aim
  const [lu, lv] = miniXY(S.lie.x, S.lie.z, W, Hh);
  if (mode === 'aim') { const f = fwd(S.heading); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.5 * dpr; ctx.beginPath(); ctx.moveTo(lu, lv); ctx.lineTo(lu + f.x * 14 * dpr, lv + f.z * 14 * dpr); ctx.stroke(); }
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.beginPath(); ctx.arc(lu, lv, 3 * dpr, 0, 6.3); ctx.fill(); ctx.stroke();
  if (mode === 'flight' || mode === 'result') { const [fu, fv] = miniXY(flight.p.x, flight.p.z, W, Hh); ctx.fillStyle = '#' + discMat.color.getHexString(); ctx.beginPath(); ctx.arc(fu, fv, 3 * dpr, 0, 6.3); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}

function updateHud() {
  const th = mode === 'aim' || mode === 'intro' ? S.strokes + 1 : S.strokes;
  const key = S.hole + '|' + th + '|' + ft(distToBasket()) + '|' + total();
  if (key !== updateHud.k) {
    updateHud.k = key;
    $('hole').innerHTML = `<div class="no">${S.hole + 1}</div><div class="pr"><b>Par ${H.par}</b><span>Throw ${th}</span></div><div class="ft">${ft(distToBasket())}<small>ft</small></div><div class="ft" style="font-size:15px">${rel(total())}</div>`;
  }
  $('dist').textContent = '';
  drawWind();
}
let msgTimer = 0;
function say(big, small, ms) {
  $('msg').innerHTML = big + (small ? `<small>${small}</small>` : '');
  $('msg').classList.add('show'); clearTimeout(msgTimer);
  msgTimer = setTimeout(() => $('msg').classList.remove('show'), ms || 1800);
}
function setLie(x, z) { S.lie = { x, y: hAt(x, z), z }; }
function startHole(i, keepState) {
  S.hole = i; loadHole(i); if (typeof resize === 'function') resize();   // a hole can set its own camera width (H.camHalf)
  { const k = H.discTrue ? .5 : 1; discMesh.scale.setScalar(k); shadow.scale.setScalar(k); }
  if (typeof bloom !== 'undefined' && bloom) bloom.threshold = H.bloomT || .78;   // a bright hole can raise the bloom threshold so sunlit leaves don't glow   // H.discTrue: draw the disc at its real 8.4 in (21 cm) across
  if (!keepState) { S.strokes = 0; setLie(H.tee[0], H.tee[1]); S.prevLie = { ...S.lie }; S.heading = headingTo(S.lie.x, S.lie.z); if (H.line && H.line.length > 2) S.heading = Math.atan2(H.line[1][0] - H.tee[0], -(H.line[1][1] - H.tee[1])); S.pitch = S.pitchRef = H.pitch0 || 0; }
  else S.lie.y = hAt(S.lie.x, S.lie.z);
  mode = 'aim'; camSnap = true; resetTrail(); autoDisc(); if (!keepState) aimDefault(); updateHud(); snap();
  if (!keepState) say(H.name, `${ft(Math.hypot(H.basket[0] - H.tee[0], H.basket[1] - H.tee[1]))} ft · ${H.tip}`, 4200);
  $('hint').textContent = hintText();
}
function resetTrail() { trailN = 0; trailGeo.setDrawRange(0, 0); }

