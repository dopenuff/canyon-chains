/* Four places (Dec 20, Daniel): Forest Falls (replaces Cascade Falls), Frostpine Bowl (snow), Hoodoo Gap (desert
   rock formations) and Sunflower Farm (country farm). Hole lengths follow the approved design doc: a disc's reach is
   the carry of a perfect full-power throw (driver 400 ft), par 3 = about 1.15 x reach, par 4 = 2.1 x, par 5 = 3.05 x.
   Layout and par: Claude. Looks (palettes, props) are open to ChatGPT's art passes. */

/* ---------- Forest Falls: Cascade Falls' pines and waterfall basin, rebuilt at a real par 5 length ---------- */
function scaleHole(base, k, extra) {
  const S2 = p => [p[0] * k, p[1] * k];
  return Object.assign({}, base, {
    tee: S2(base.tee), basket: S2(base.basket), line: base.line.map(S2), center: S2(base.center),
    bounds: base.bounds.map(v => v * k), hf: (x, z) => base.hf(x / k, z / k),
    falls: base.falls.map(f => Object.assign({}, f, { x: f.x * k, z: f.z * k })),
    beams: base.beams.map(([x, z, l, w, c]) => [x * k, z * k, l, w, c]),
    island: base.island && [base.island[0] * k, base.island[1] * k, base.island[2] * k, ...base.island.slice(3)],
    clear: base.clear && base.clear.map(v => v * k)
  }, extra || {});
}
const FOREST_FALLS = scaleHole(HOLES[0], .8, {
  name: 'Forest Falls', par: 5, fw: 13, obD: 44,
  traps: [[18, -338, 6, 3.5], [45, -362, 5, 3.5], [-12, -205, 7, 3.5]], trap: { name: 'sand trap', color: '#d9c48f' },
  tip: 'Par 5, about 1,220 ft. Down from the overlook past the pond, through deep pine forest and over the stream, into the waterfall basin.',
  beams: [[-28, -120, 40, 9], [-16, -208, 40, 8], [20, -300, 40, 8]],
  forest: { n: 1500, palette: ['#2f5424', '#3d652b', '#4d7531', '#244628'] }
});

/* Horseshoe Valley at the par-3 rule: from 38 m up the driver carries about 550 ft, so the valley is scaled 1.45x
   (basket about 620 ft out). The drop stays the same. */
const HV_SIZED = scaleHole(HV_REAL, 1.45, { tip: 'Par 3, about 620 ft from a rock point high above the valley, down onto the butte in the river bend. Land on the island or re-tee.' });

/* Waterfall Steps at the par-4 rule: the climb cuts a full drive to about 375 ft, so the tiers are spread 1.25x
   (about 780 ft, two big throws up the steps and a putt). */
const WS_REAL_S = scaleHole(WS_REAL, 1.25, { par: 4, tip: 'Par 4, about 780 ft straight up three island tiers. Fall off a side and you throw again from your last spot.' });
const WS_FANT_S = scaleHole(WS_FANT, 1.25, { par: 4, tip: 'Par 4: the same tiers floating in an endless violet sea. Fall off a side and you throw again from your last spot.' });

/* ---------- Frostpine Bowl: snow, par 4 dogleg left around a frozen pond ---------- */
const SN_LINE = [[0, 0], [5, -135], [-65, -235]];
const FROSTPINE = {
  name: 'Frostpine Bowl', par: 4, wl: 0, obH: 90, mowK: .45, obD: 44,
  traps: [[-52, -226, 6, 4], [-79, -243, 5, 3.5], [20, -127, 7, 4.5]], trap: { name: 'snow drift', color: '#f6f9ff' },
  tip: 'Par 4, about 830 ft. A snowy dogleg left under the mountains. Cutting the corner means flying the icy pond.',
  tee: [0, 0], basket: [-65, -235], line: SN_LINE,
  bounds: [-135, 95, -300, 40], center: [-30, -120],
  hf(x, z) {
    const p = polyInfo(x, z, SN_LINE), n = fbm3(x * .04, 11, z * .04, 4), broad = fbm3(x * .01, 13, z * .01, 4);
    let h = 3.6 + Math.sin(z * .025) * 1.2 + n * 1.1;
    h += sst(16, 62, p.d) * (8 + 10 * broad + n * 3);                              // snowy banks and pine slopes
    h = lerp(h, 11, 1 - sst(6, 40, Math.hypot(x, z * .8))); h = lerp(h, 11.2, 1 - sst(3, 7, Math.hypot(x, z))); // tee knoll
    const pond = Math.hypot((x + 30) / 17, (z + 150) / 22) + fbm3(x * .06, 5, z * .06, 2) * .12;
    h = lerp(-2.4, h, sst(.75, 1.08, pond));                                      // the icy pond at the corner
    h = lerp(h, 5.5, 1 - sst(5, 15, Math.hypot(x + 65, z + 235)));                 // the green
    const R = Math.hypot(x + 30, z + 120) + broad * 40;
    h += sst(170, 320, R) * terr(70 + 55 * broad + n * 10, 6, .2);                 // the mountains all around
    return h;
  },
  fog: ['#dde7ef', .0017], fogSun: '#fff6ea', sunCol: '#fff6ec',
  pal: { moss: 0 }, tint: { rock: [1.05, 1.1, 1.22], ground: [3.4, 3.6, 4.1], dry: 1, water: '#a9cfe0', glow: .18, sky: '#eef4ff' },
  noDress: true, falls: [], beams: [[-10, -90, 40, 8]],
  forest: { n: 1100, kind: 'pine', palette: ['#3f5f5c', '#4a6b62', '#56756a', '#35514f'] }
};

/* ---------- Hoodoo Gap: desert rock formations, short par 3 that tempts an ace ---------- */
const HOODOOS = [[-14, -30, 3.2, 14], [15, -40, 3, 17], [-7.5, -62, 3.6, 21], [8.5, -64, 3.6, 23], [-16, -86, 3, 15],
  [17, -92, 2.8, 13], [-9, -122, 4.2, 22], [22, -121, 3.4, 18], [-30, -58, 5, 26], [34, -76, 5, 24]];
const HD_LINE = [[0, 0], [5, -110]];
const HOODOO_GAP = {
  name: 'Hoodoo Gap', par: 3, wl: -40, obH: 80, mowK: .25, fw: 10, obD: 38,
  traps: [[17, -104, 5, 3], [-7, -101, 4, 3]], trap: { name: 'loose sand', color: '#f0d39c' },
  tip: 'Par 3, about 360 ft. From a mesa top, through the gap between two red rock spires to a slickrock ledge. A perfect throw through the gap can ace it.',
  tee: [0, 0], basket: [5, -110], line: HD_LINE,
  bounds: [-70, 75, -150, 25], center: [3, -55],
  hf(x, z) {
    const p = polyInfo(x, z, HD_LINE), n = fbm3(x * .05, 21, z * .05, 4), broad = fbm3(x * .012, 23, z * .012, 3);
    let h = 1.5 + Math.sin(x * .05 + z * .02) * .7 + n * 1.1;                     // sand and slickrock
    h = Math.max(h, sst(30, 55, p.d + broad * 12) * terr(24 + 12 * broad, 3.2, .25)); // banded canyon walls
    for (const [sx, sz, r, hh] of HOODOOS) {                                     // the spires
      const d = Math.hypot(x - sx, z - sz) + n * .7;
      if (d < r + 1) h = Math.max(h, terr(hh * (1 - sst(r * .55, r, d)) + 1.5, 2.4, .3));
    }
    h = lerp(h, 9, 1 - sst(9, 12.5, Math.hypot(x, z + 2) + n * 1.5)); h = lerp(h, 9.1, 1 - sst(3, 6, Math.hypot(x, z))); // tee mesa
    h = lerp(h, 3.4, 1 - sst(7, 10, Math.hypot(x - 5, z + 110) + n));             // slickrock ledge green
    return h;
  },
  fog: ['#e8b48a', .0011], fogSun: '#ffb468', sunCol: '#ffd09a',
  pal: { moss: .02 }, tint: { rock: [1.8, .86, .56], ground: [1.3, .9, .62], dry: .9, water: '#2f8a86', sky: '#ffe2bf' },
  noDress: true, falls: [], beams: [],
  forest: { n: 45, scale: .4, kind: 'round', palette: ['#5d6b34', '#6f7a3c', '#4f5e2e'] }
};

/* The old Sunflower Farm hole was replaced by Countryside Glide (environments/countryside-glide.js, issue #4). */
