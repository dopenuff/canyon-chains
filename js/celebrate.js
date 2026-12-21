/* ---------- celebration: the disc is in the chains ----------
   Daniel (Dec 21): hitting the chains is the goal, so the game should make it obvious and exciting.
   A big "IN THE CHAINS!" banner with the score name, confetti, a cheer on top of the chain rattle,
   and the basket beacon flaring. Bigger results (ace, eagle, birdie) get more of everything. */
let celebT = 0, confetti = [];
function celebrate(strokes, par, extra) {
  const diff = strokes - par, ace = strokes === 1;
  const name = ace ? 'ACE!' : NAMES[diff] || (diff > 0 ? '+' + diff : String(diff));
  const lvl = ace ? 3 : diff <= -2 ? 3 : diff === -1 ? 2 : diff === 0 ? 1 : 0; // 0 = over par, still celebrated
  const cols = lvl === 3 ? ['#ffd23f', '#fff3b0', '#ff9f1c', '#ffffff'] : lvl === 2 ? ['#5dff7a', '#ffd23f', '#3fd0ff', '#ffffff']
    : ['#ff5a5f', '#ffd23f', '#3fd0ff', '#5dff7a', '#c77dff'];
  const el = $('celebrate'); $('msg').classList.remove('show');
  el.innerHTML = `<b>IN THE CHAINS!</b><span>${name}</span><small>${extra ? extra + ' · ' : ''}${strokes} throw${strokes > 1 ? 's' : ''} · par ${par}</small>`;
  el.className = 'show l' + lvl; el.hidden = false;
  clearTimeout(celebT); celebT = setTimeout(() => { el.className = ''; el.hidden = true; }, 2600);
  // confetti from both bottom corners and the top
  const cv = $('confetti'), n = [70, 110, 160, 240][lvl];
  cv.width = innerWidth; cv.height = innerHeight; cv.hidden = false;
  for (let i = 0; i < n; i++) {
    const side = i % 3, x = side === 0 ? 0 : side === 1 ? cv.width : Math.random() * cv.width, y = side === 2 ? -10 : cv.height * .85;
    const a = side === 0 ? -Math.PI / 3 - Math.random() * .5 : side === 1 ? -2 * Math.PI / 3 + Math.random() * .5 : Math.PI / 2;
    const sp = side === 2 ? 1 + Math.random() * 2 : 9 + Math.random() * 9;
    confetti.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: Math.random() * 6.3, vr: (Math.random() - .5) * .4,
      w: 6 + Math.random() * 6, h: 3 + Math.random() * 4, c: cols[i % cols.length], t: 0 });
  }
  if (!celebrate.run) { celebrate.run = true; requestAnimationFrame(confettiStep); }
  // sound: the chains, then a rising cheer (brighter for better scores)
  const base = [392, 440, 523, 587][lvl];
  [0, 4, 7, 12, 16].slice(0, 3 + Math.min(lvl, 2)).forEach((s, i) => tone(base * Math.pow(2, s / 12), .35, .12, 'triangle', .25 + i * .09));
  noise(1.2 + .3 * lvl, .18 + .06 * lvl, 1400);
  if (lvl >= 2) setTimeout(() => noise(.9, .2, 2400), 500);
  // the beacon flares
  beaconU.uFade.value = 3; setTimeout(() => { beaconU.uFade.value = 1; }, 1600);
  if (navigator.vibrate) navigator.vibrate(lvl >= 2 ? [60, 40, 60, 40, 120] : [80]);
}
function confettiStep() {
  const cv = $('confetti'), x = cv.getContext('2d');
  x.clearRect(0, 0, cv.width, cv.height);
  for (const p of confetti) {
    p.t++; p.vy += .25; p.vx *= .985; p.vy *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
    x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.scale(1, Math.abs(Math.cos(p.t * .15)) + .2);
    x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); x.restore();
  }
  confetti = confetti.filter(p => p.y < cv.height + 20 && p.t < 260);
  if (confetti.length) requestAnimationFrame(confettiStep);
  else { celebrate.run = false; cv.hidden = true; }
}
