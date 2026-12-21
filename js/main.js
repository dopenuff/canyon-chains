/* Start menu, course picker, back button, start-up. Owner: Claude. */
/* ---------- persistence across reloads ---------- */
function snap() { window.claude?.hot?.snapshot?.(() => ({ hole: S.hole, strokes: S.strokes, scores: S.scores, lie: S.lie, heading: S.heading, started: S.started })); }
let assetsReady = false, pendingStart = null;
manager.onProgress = (u, l, t) => { if (!assetsReady) $('play').textContent = `Loading scenery ${Math.round(l / t * 100)}%`; };
manager.onLoad = () => { assetsReady = true; $('play').disabled = false; $('play').textContent = 'Play'; if (pendingStart) { const f = pendingStart; pendingStart = null; f(); } };
let courseKey = 'forest', styleKey = 'real';
function pickCourse(k, st) {
  if (k) courseKey = k; if (st) styleKey = st;
  const c = COURSES[courseKey], hole = c[styleKey] || c.real;
  HOLES.splice(0, HOLES.length, hole); S.scores = [];
  [...$('styles').children].forEach(b => b.classList.toggle('on', b.dataset.s === styleKey));
  [...$('courses').querySelectorAll('button')].forEach(b => { b.classList.toggle('on', b.dataset.k === courseKey); b.disabled = !COURSES[b.dataset.k][styleKey]; });
  if ($('levelName')) $('levelName').textContent = COURSES[courseKey].name;
  if (assetsReady && !playing) { loadHole(0); setLie(H.tee[0], H.tee[1]); S.heading = headingTo(S.lie.x, S.lie.z); updateHud(); }
}
function styleLogo(c) {
  return `<svg viewBox="0 0 72 48" width="72" height="48" aria-hidden="true"><rect width="72" height="48" rx="8" fill="${c.sky}"/>${c.rainbow ? '<g fill="none" stroke-width="2.2" opacity=".85"><path d="M8 30a28 26 0 0 1 56 0" stroke="#ff4b4b"/><path d="M11 30a25 23 0 0 1 50 0" stroke="#ffb02e"/><path d="M14 30a22 20 0 0 1 44 0" stroke="#ffe74a"/><path d="M17 30a19 17 0 0 1 38 0" stroke="#4fd46a"/><path d="M20 30a16 14 0 0 1 32 0" stroke="#4aa8ff"/></g>' : ''}<path d="M0 22 Q36 14 72 22 V48 H0Z" fill="${c.rim}"/><path d="M22 20 C10 42 62 42 50 20 L44 20 C52 36 20 36 28 20Z" fill="${c.water}"/><ellipse cx="36" cy="27" rx="9" ry="6" fill="${c.butte}"/><ellipse cx="36" cy="25" rx="7" ry="3.6" fill="${c.top}"/><path d="M36 25V14" stroke="#ff6a2a" stroke-width="1.6"/><circle cx="36" cy="25" r="1.6" fill="#ffd23f"/></svg>`;
}
$('styles').innerHTML = '<span>1. Style</span>'
  + `<button type="button" class="sty" data-s="real">${styleLogo({ sky: '#f3cf9e', rim: '#b9592f', water: '#2f9a94', butte: '#a8482a', top: '#d8a36a' })}<b>Real</b></button>`
  + `<button type="button" class="sty" data-s="fantasy">${styleLogo({ sky: '#bfe8ff', rim: '#3f9a3a', water: '#27b6e0', butte: '#3a7f35', top: '#7fd65a', rainbow: true })}<b>Fantasy</b></button>`;
$('courses').innerHTML = '<span>Level</span>' + Object.entries(COURSES).map(([k, c]) => `<button type="button" data-k="${k}">${c.name}</button>`).join('');
$('styles').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const st = b.dataset.s; pickCourse(COURSES[courseKey][st] ? null : 'horseshoe', st); });
$('courses').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) { pickCourse(b.dataset.k); $('levels').hidden = true; } });
// the level list lives on its own screen that scrolls, so any number of levels can be reached
$('levelBtn').addEventListener('click', () => { $('levels').hidden = false; $('levels').querySelector('.sheet').scrollTop = 0; });
$('levelsDone').addEventListener('click', () => { $('levels').hidden = true; });
pickCourse();
function start(data) {
  const go = () => {
    if (data && data.started) {
      Object.assign(S, { hole: 0, strokes: data.strokes | 0, scores: data.scores || [], lie: data.lie || S.lie, heading: data.heading || 0, started: true });
      $('intro').hidden = true;
      startHole(0, true);
    } else {
      loadHole(0); setLie(H.tee[0], H.tee[1]); S.heading = headingTo(S.lie.x, S.lie.z); updateHud();
    }
    requestAnimationFrame(frame);
  };
  if (assetsReady) go(); else pendingStart = go;
}
function showErr(m) { const p = document.querySelector('#intro p'); if (p) p.textContent = 'Something went wrong: ' + m; $('intro').hidden = false; }
addEventListener('error', e => showErr(e.message || 'unknown error'));
renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); showErr('the phone ran out of graphics memory. Close other apps and reload.'); });
let playing = false;
// screen fit: lifts the bottom controls when the app's frame hides the bottom of the screen
const FITS = [0, 40, 80, 120, 160]; let fitStep = 0, fitSaved = null; try { fitSaved = localStorage.getItem('dgFit2'); } catch (e) {}
// inside the Claude phone app the frame runs past the bottom of the screen, so phones start with the controls lifted
const shortSide = Math.min(screen.width, screen.height); // a frame as tall as the whole screen means the app pushed it under its top bar
fitStep = fitSaved != null ? +fitSaved || 0 : (matchMedia('(pointer:coarse)').matches && innerWidth > innerHeight && innerHeight > shortSide * .85 ? 0 : 0);
function fitPx() { const vv = window.visualViewport, hidden = vv ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0; return Math.max(FITS[fitStep % FITS.length], hidden); }
function applyFit() { document.documentElement.style.setProperty('--fit', fitPx() + 'px'); }
applyFit(); window.visualViewport?.addEventListener('resize', applyFit);
$('fit').addEventListener('click', e => { e.stopPropagation(); fitStep = (fitStep + 1) % FITS.length; try { localStorage.setItem('dgFit2', fitStep); } catch (err) {} applyFit(); const m = $('hint'); if (m) m.textContent = fitStep ? `Controls lifted ${FITS[fitStep]}px. Tap ⇕ again to lift more or reset.` : 'Controls back at the bottom.'; });
$('fit').addEventListener('pointerdown', e => e.stopPropagation());
const NOSES = [[0, 'flat'], [4, 'up'], [8, 'way up'], [-4, 'down'], [-8, 'way down']]; let noseI = 0;
$('nose').addEventListener('click', e => { e.stopPropagation(); noseI = (noseI + 1) % NOSES.length; S.nose = NOSES[noseI][0]; $('nose').textContent = 'Nose: ' + NOSES[noseI][1];  });
$('nose').addEventListener('pointerdown', e => e.stopPropagation());
$('assist').addEventListener('click', e => { e.stopPropagation(); setAssist({ easy: 'normal', normal: 'hard', hard: 'easy' }[assistLvl]); });
$('assist').addEventListener('pointerdown', e => e.stopPropagation());
setAssist(assistLvl);
function canFull() { const d = document.documentElement; return !!(d.requestFullscreen || d.webkitRequestFullscreen); }
function goFull() {
  const d = document.documentElement;
  try { const p = (d.requestFullscreen || d.webkitRequestFullscreen).call(d, { navigationUI: 'hide' }); if (p && p.catch) p.then(() => { try { screen.orientation?.lock?.('landscape').catch(() => {}); } catch (e) {} }).catch(() => {}); } catch (err) {}
}
if (!canFull()) $('fs').hidden = true;
$('fs').addEventListener('click', e => { e.stopPropagation(); if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else goFull(); });
$('fs').addEventListener('pointerdown', e => e.stopPropagation());
function playNow(e) {
  if (e) e.preventDefault();
  if (!playing && canFull()) goFull();
  if (playing || $('play').disabled) return; playing = true;
  try { audio(); } catch (err) {}
  $('play').textContent = 'Building the hole…';
  setTimeout(() => { try { S.started = true; startHole(0); $('intro').hidden = true; document.body.classList.remove('intro'); try { history.pushState({ dg: 'play' }, ''); } catch (er) {} } catch (err) { playing = false; showErr(err.message); } }, 30);
}
$('play').addEventListener('click', playNow);
// browser back button: return to the start menu
addEventListener('popstate', () => {
  if (!playing) return;
  playing = false; clearTimeout(resultTimer); mode = 'aim'; S.started = false;
  $('card').hidden = true; $('intro').hidden = false; $('levels').hidden = true; document.body.classList.add('intro');
  $('play').textContent = 'Play'; $('shot').className = ''; $('msg').classList.remove('show');
  pickCourse();
});
$('play').addEventListener('touchend', playNow);
document.addEventListener('touchmove', e => { if (!e.target.closest || !e.target.closest('.ov')) e.preventDefault(); }, { passive: false }); // menus keep native scrolling
document.addEventListener('gesturestart', e => e.preventDefault());
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
