/* Core helpers, disc definitions and noise. Owner: Claude (gameplay). */
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const G = 9.8, DT = 1 / 120, DISC_R = 0.105, FT = 3.281;

/* ---------- discs ---------- */
const DISCS = [
  { id: 'driver', name: 'Driver', reach: 400 / FT, fn: [11, 5, -1, 2], turn: .12, max: 40, fade: .4, vt: 26, cl0: .1, cd0: .062, m: .176, cm0: -.0012, cma: .004, la: 5, hRange: [-8, 65], bendK: 1, color: '#e8613c' },
  { id: 'mid', name: 'Mid', reach: 300 / FT, fn: [5, 5, -1, 1], turn: .1, max: 33, fade: .25, vt: 21, cl0: .15, cd0: .072, m: .172, cm0: -.0005, cma: .003, la: 4, hRange: [-4, 14], bendK: .8, color: '#2f8fd8' },
  { id: 'putter', name: 'Putter', reach: 200 / FT, fn: [2, 3, 0, 1], turn: .03, max: 25, fade: .1, vt: 15, cl0: .19, cd0: .085, m: .168, cm0: 0, cma: .0006, la: 6, hRange: [4.5, 9], bendK: .3, color: '#ffd23f' }
];
// Design rule (design doc, approved Dec 20): a disc's reach is the flat carry of a perfect 100% throw, and
// carry = power x reach. Inside PUTT_RANGE the putter switches to a gentler putting scale (full pull = PUTT_REACH, 80 ft: a full putt always carries past the basket except at the very edge of the range).
const PUTT_RANGE = 18, PUTT_REACH = 80 / FT, PUTT_OVER = 2.5;

/* ---------- noise ---------- */
const PERM = new Uint8Array(512);
{
  const p = [...Array(256).keys()]; let s = 1337;
  for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
}
const fade = t => t * t * (3 - 2 * t);
function vn3(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = fade(x - X), v = fade(y - Y), w = fade(z - Z);
  const h = (i, j, k) => PERM[(PERM[(PERM[(X + i) & 255] + Y + j) & 255] + Z + k) & 255] / 127.5 - 1;
  return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v), lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
function fbm3(x, y, z, o) { let a = 0, m = .5, f = 1; for (let i = 0; i < (o || 4); i++) { a += m * vn3(x * f, y * f, z * f); f *= 2.03; m *= .5; } return a; }
function vn2p(x, y, per) {
  const X = Math.floor(x), Y = Math.floor(y), fx = fade(x - X), fy = fade(y - Y);
  const h = (i, j) => PERM[(PERM[((X + i) % per + per) % per] + ((Y + j) % per + per) % per) & 255] / 255;
  return (h(0, 0) * (1 - fx) + h(1, 0) * fx) * (1 - fy) + (h(0, 1) * (1 - fx) + h(1, 1) * fx) * fy;
}
function fbm2p(x, y, per, o) { let a = 0, m = .5, f = 1, t = 0; for (let i = 0; i < o; i++) { a += m * vn2p(x * f, y * f, per * f); t += m; f *= 2; m *= .5; } return a / t; }
const C = h => new THREE.Color(h).convertSRGBToLinear();
function terr(h, step, k) { const t = h / step, f = t - Math.floor(t); return (Math.floor(t) + sst(.5 - k, .5 + k, f)) * step; }
function polyInfo(x, z, P) {
  let best = 1e9, side = 0, along = 0, acc = 0;
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (len * len), 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) { best = d; side = ((x - ax) * (-dz) + (z - az) * dx) / len; along = acc + t * len; }
    acc += len;
  }
  return { d: best, s: side >= 0 ? best : -best, a: along };
}
const segD = (x, z, ax, az, bx, bz) => polyInfo(x, z, [[ax, az], [bx, bz]]).d;

