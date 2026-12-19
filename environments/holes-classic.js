/* Older demo holes and Cascade Falls. Owner: ChatGPT (environments). */
/* ---------- holes: real places, sculpted as terrain ---------- */
const RIV1 = [[4, -165], [28, -152], [52, -134], [80, -120], [125, -126], [200, -100], [380, -40], [900, 120]];
const BENCH2 = [[0, 220], [0, 20], [0, -60], [-30, -120], [-90, -150], [-180, -162], [-420, -175]];
const STREAM3 = [[1, -172], [-3, -158], [3, -144], [6, -124], [12, -104]];
const HOLES = [
  {
    name: 'Falls Basin', par: 3, wl: 0, obH: 31,
    tip: 'From the rim, look down into the basin. The basket waits by the plunge pool.',
    tee: [0, 0], basket: [22, -130], bounds: [-75, 85, -192, 20], center: [5, -90],
    sun: [-.35, .42, -.84], sky: ['#3a78bd', '#f5d2a4'], fog: ['#e9cfa8', .0042], sunCol: '#ffe2b0',
    pal: { grassA: '#3e6b26', grassB: '#7d963f', dirt: '#7a5c3a', bed: '#5d5a44', rockA: '#8d6c52', rockB: '#b48a62', rockC: '#6e5a4a', moss: .55 },
    hf(x, z) {
      const ex = x / 72, ez = (z + 112) / 78, rr = Math.hypot(ex, ez) + fbm3(x * .03, 5, z * .03, 3) * .07;
      const rise = clamp(-(z + 40) / 110, 0, 1);
      const rim = 24 + rise * 40 + fbm3(x * .015, 0, z * .015, 3) * 9;
      const w = sst(.87, 1, rr);
      let h = terr(w * rim, 6.5, .13) + w * fbm3(x * .08, 1, z * .08, 3) * 1.5;
      h += (1 - w) * (1.6 + fbm3(x * .025, 1, z * .025, 4) * 1.4 + sst(.45, .9, rr) * 3);
      const pd = Math.hypot(x, z + 162) / (19 + fbm3(x * .1, 2, z * .1, 2) * 3);
      h = lerp(-3.4, h, sst(.68, 1.08, pd));
      const R = polyInfo(x, z, RIV1), drop = Math.max(0, R.a - 140) * .06;
      h = Math.min(h, 2.2 + Math.max(0, R.d - 12) * 1.5 + fbm3(x * .05, 3, z * .05, 3) * 2 - drop);
      h = lerp(-2 - drop, h, sst(3, 8, R.d));
      h = lerp(24.2, h, sst(5, 13, Math.hypot(x, z)));
      return h;
    },
    falls: [{ x: 1, z: -196, w: 11, dir: [0, 1] }],
    beams: [[-8, -170, 30, 7], [14, -165, 26, 5]],
    forest: { n: 420, palette: ['#2f5a24', '#3d6a2a', '#4f7a2e', '#5f8a35'] }
  },
  {
    name: 'Canyon Bend', par: 4, wl: -13, obH: 20,
    tip: 'Tee off high above a river canyon. Cut the corner over the gorge, or follow the bench as it swings left.',
    tee: [0, 0], basket: [-78, -136], bounds: [-160, 60, -200, 30], center: [-35, -80],
    sun: [-.75, .32, .2], sky: ['#4a83c6', '#f7c58e'], fog: ['#efc292', .0036], sunCol: '#ffcf96',
    pal: { grassA: '#6f7a36', grassB: '#a89a5a', dirt: '#b77a48', bed: '#6a5a45', rockA: '#a4472a', rockB: '#d07a45', rockC: '#7e3720', moss: .12 },
    hf(x, z) {
      const P = polyInfo(x, z, BENCH2), W = 19 + fbm3(x * .02, 0, z * .02, 3) * 5, s = P.s;
      let bench = 4 + fbm3(x * .04, 2, z * .04, 3) * 1.2 + 11 * (1 - sst(206, 228, P.a));
      let h;
      if (s >= -W) {
        h = bench + terr(sst(W, W + 9, s) * (56 + fbm3(x * .02, 4, z * .02, 3) * 14), 6, .16) + sst(W, W + 9, s) * fbm3(x * .1, 1, z * .1, 2) * 2;
      } else {
        const g = -W - s;
        h = lerp(bench, -16 + fbm3(x * .05, 6, z * .05, 2) * 1.5, sst(0, 7, g));
        h = lerp(h, terr(30 + fbm3(x * .02, 9, z * .02, 3) * 14, 6, .16), sst(36, 46, g));
      }
      return h;
    },
    falls: [{ x: -68, z: -40, w: 5, dir: [1, 0] }],
    beams: [[-40, -110, 40, 9], [-10, -60, 36, 7]],
    forest: { n: 170, palette: ['#4a5a2a', '#5d6a30', '#3e4f26'] }
  },
  {
    name: 'The Grotto', par: 4, wl: 0, obH: 21,
    tip: 'A cavern opens in the cliff. Cut across the lagoon to reach it, or play safe around the left shore.',
    tee: [30, 0], basket: [-8, -158], bounds: [-62, 62, -195, 20], center: [5, -100],
    fog: ['#a9bccb', .0029], fogSun: '#f3dcb4', sunCol: '#ffe2bc', line: [[30, 0], [-22, -62], [-14, -112], [-8, -158]],
    pal: { grassA: '#355f22', grassB: '#6f8f3a', dirt: '#5a4a35', bed: '#4f5448', rockA: '#6b6b62', rockB: '#8f8a7a', rockC: '#4c4a44', moss: .8 },
    cave: [-14, 14, -194, -128, 16], sky1: [-5, 6, -173, -163],
    hf(x, z) {
      let h = 2 + fbm3(x * .03, 1, z * .03, 4) * 1.2 + 14 * (1 - sst(8, 70, Math.hypot(x - 30, z * 1.2)));
      h = lerp(16.2, h, sst(5, 12, Math.hypot(x - 30, z)));
      const side = sst(52, 64, Math.abs(x) + fbm3(x * .04, 2, z * .04, 2) * 8);
      h = lerp(h, terr(30 + fbm3(x * .025, 3, z * .025, 3) * 16, 5.5, .2), side);
      const cz = -130 + fbm3(x * .05, 4, 0, 2) * 3;
      const cliff = sst(cz, cz - 6, z);
      let ch = terr(42 + fbm3(x * .025, 5, z * .025, 3) * 16, 5.5, .2);
      const notch = (1 - sst(11, 14, Math.abs(x) + fbm3(0, 7, z * .1, 2) * 1.5)) * (1 - sst(-188, -194, z));
      const floor = 1.4 + fbm3(x * .1, 8, z * .1, 2) * .5;
      h = lerp(h, lerp(ch, floor, notch), cliff);
      if (z > cz - 7) { const e = Math.hypot((x - 16) / 34, (z + 100) / 22) + fbm3(x * .06, 2, z * .06, 2) * .1; h = lerp(-3, h, sst(.75, 1.05, e)); }
      const S3 = polyInfo(x, z, STREAM3); h = lerp(-1.2, h, sst(1.8, 4.5, S3.d));
      h = lerp(-2.2, h, sst(3.5, 7, Math.hypot(x - 1, z + 170)));
      return h;
    },
    roof: [
      { t: 'b', c: [0, 36, -146], h: [15.5, 20, 18] },
      { t: 'b', c: [0, 36, -183], h: [15.5, 20, 10] },
      { t: 'b', c: [-10.5, 36, -168], h: [5.5, 20, 5] },
      { t: 'b', c: [11, 36, -168], h: [5, 20, 5] }
    ],
    falls: [{ x: .5, z: -168, top: 52, bottom: -1, w: 3.2, dir: [0, 1], free: true }, { x: 30, z: -138, w: 6, dir: [0, 1] }],
    beams: [[.5, -168, 15, 6, true], [-20, -60, 40, 8]],
    crystals: [[-11, -150], [10, -178], [-10, -181], [9, -146], [-12, -171]],
    forest: { n: 380, palette: ['#284d1e', '#355f24', '#46702b', '#2e5422'] }
  }
];

HOLES.splice(0, 2);
/* Cascade Falls: a 500-yard par 5 through four places (waterfall basin idea from ChatGPT's course). */
const CF_LINE = [[0, 0], [-30, -110], [-35, -200], [-10, -300], [40, -440]];
const CF_STREAM = [[-140, -188], [-80, -206], [-35, -197], [5, -211], [55, -199], [100, -214], [160, -205]];
const CF_CREEK = [[-44, -322], [-30, -330], [-12, -342], [8, -352], [30, -372], [52, -400], [60, -455]];

HOLES.splice(0, HOLES.length, {
  name: 'Cascade Falls',
  par: 5,
  wl: 0,
  obH: 54,
  tip: 'A 500-yard journey: down from the overlook past the pond, through the pines and over the stream, along the canyon wall, and into the waterfall basin.',
  tee: [0, 0],
  basket: [40, -440],
  bounds: [-115, 150, -500, 40],
  center: [10, -230],
  line: CF_LINE,
  fog: ['#b4c8d2', .0021],
  fogSun: '#f6e4c4',
  sunCol: '#fff0d6',
  pal: { grassA: '#416b30', grassB: '#83a34c', dirt: '#74634c', bed: '#656e60', rockA: '#777970', rockB: '#a6a59a', rockC: '#555d59', moss: .75 },

  hf(x, z) {
    const p = polyInfo(x, z, CF_LINE);
    const n = fbm3(x * .04, 3, z * .04, 4), broad = fbm3(x * .01, 7, z * .01, 4);
    // rolling meadow, rising into wooded hills away from the fairway
    let h = 3 + Math.sin(z * .03) * 1.2 + Math.sin(x * .04 + z * .02) * 1.1 + n * 1.8;
    h += sst(14, 55, p.d) * (5 + 9 * broad + n * 2);
    // tee overlook: start high and throw down into the valley
    h = lerp(h, 15, 1 - sst(8, 45, Math.hypot(x, z * .8)));
    h = lerp(h, 15.2, 1 - sst(3, 7, Math.hypot(x, z)));
    // 1) pond inside the first bend
    const pond = Math.hypot((x - 2) / 15, (z + 78) / 20) + fbm3(x * .06, 5, z * .06, 2) * .12;
    h = lerp(-2.6, h, sst(.75, 1.08, pond));
    // 2) stream across the fairway after the pines
    const st = polyInfo(x, z, CF_STREAM);
    h = lerp(-1.3 + n * .3, h, sst(3, 9, st.d));
    // 3) canyon wall on the left with a side falls and a creek
    const wallL = sst(-50, -62, x + 8 * broad) * sst(-215, -245, z);
    const cliffL = terr(42 + 12 * broad + 6 * Math.sin(z * .05), 4.5, .22) + n * 3;
    h = lerp(h, cliffL, wallL);
    const cr = polyInfo(x, z, CF_CREEK);
    h = lerp(-1 + n * .3, h, sst(2, 6, cr.d));
    h = lerp(-2.2, h, sst(.7, 1.1, Math.hypot((x + 46) / 9, (z + 320) / 8)));
    // 4) waterfall basin: horseshoe cliffs, pool, raised green
    const basin = sst(-455, -478, z + 6 * broad - Math.abs(x - 60) * .12);
    const sideR = sst(115, 135, x + 6 * broad) * sst(-330, -370, z);
    const sideL = sst(-15, -40, x + 6 * broad) * sst(-400, -430, z);
    const cliffB = terr(58 + 12 * broad + 6 * Math.sin(x * .05), 4.5, .24) + n * 3;
    h = lerp(h, cliffB, Math.max(basin, sideR, sideL));
    h = lerp(-3, h, sst(.7, 1.1, Math.hypot((x - 62) / 20, (z + 462) / 11)));
    h = lerp(h, 4.6, 1 - sst(5, 16, Math.hypot(x - 40, z + 440)));
    return h;
  },

  falls: [
    { x: 62, z: -478, w: 16, dir: [0, 1], top: 64, bottom: 0, free: true },
    { x: -53, z: -320, w: 6, dir: [1, 0] }
  ],
  beams: [[-35, -150, 40, 9], [-20, -260, 40, 8]],
  forest: { n: 950, palette: ['#365b29', '#456b31', '#557b37', '#294c30'] }
});


