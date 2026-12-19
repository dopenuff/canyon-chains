/* Waterfall Steps: tier terrain and real/water-world skins. Owner: ChatGPT (art). Keep tee, basket, par and tier layout (gameplay). */
/* Waterfall Steps: a par 3 straightaway up three island tiers. Water and waterfall edges all around;
   fall off a side and you throw again from your last spot. */
const WS_T = [[0, -75, 24, 16, 10], [0, -130, 20, 15, 20], [0, -186, 26, 18, 30]]; // x, z, half width, half depth, height
const WS_ISLETS = [[14, -104, 6, 6], [-12, -158, 5, 14]];
function wsHeight(x, z, open) {
  const n = fbm3(x * .05, 3, z * .05, 3), broad = fbm3(x * .01, 8, z * .01, 3);
  let h = -4 + n * .6;
  if (!open) { // forested basin walls around the falls
    const wall = Math.max(sst(62, 100, Math.abs(x) + broad * 14), sst(-228, -262, z + broad * 10), sst(55, 90, z));
    h = lerp(h, 38 + broad * 10 + n * 3, wall);
    h = lerp(h, terr(h, 5, .25), sst(-215, -232, z)); // ledges in the back cliff
  }
  for (const [cx, cz, hx, hz, ht] of WS_T) {
    const d = Math.max(Math.abs(x - cx) - hx, Math.abs(z - cz) - hz) + n * 1.6;
    h = Math.max(h, lerp(-4, ht + n * .4, 1 - sst(-1, 3.5, d)));
  }
  for (const [cx, cz, r, ht] of WS_ISLETS) { const d = Math.hypot(x - cx, z - cz) - r + n * 1.2; h = Math.max(h, lerp(-4, ht + n * .5, 1 - sst(0, 2, d))); }
  const tee = Math.hypot(x, z + 2) - 8 + n; h = Math.max(h, lerp(-4, 15, 1 - sst(0, 3, tee)));
  return h;
}
const WS_FALLS = [];
for (const [cx, cz, hx, hz] of WS_T) WS_FALLS.push({ x: cx, z: cz + hz + 1, w: hx * 1.7, dir: [0, 1] }, { x: cx - hx - 1, z: cz, w: hz * 1.5, dir: [-1, 0] }, { x: cx + hx + 1, z: cz, w: hz * 1.5, dir: [1, 0] });
const WS_BASE = {
  par: 3, wl: 0, obH: 500, tee: [0, 0], basket: [0, -190], bounds: [-120, 120, -280, 60], center: [0, -110],
  line: [[0, 0], [0, -190]], clear: [-34, 34, -210, 12], beams: []
};
const WS_REAL = Object.assign({}, WS_BASE, {
  name: 'Waterfall Steps',
  tip: 'Straight up three island tiers. Fall off a side and you throw again from your last spot.',
  hf: (x, z) => wsHeight(x, z, false), falls: WS_FALLS.concat([{ x: 0, z: -232, w: 30, dir: [0, 1] }]),
  fog: ['#b9cfc8', .0024], fogSun: '#f1ead0', sunCol: '#fff0d6',
  pal: { moss: .9 }, tint: { water: '#1d6a63', glow: .04 },
  forest: { n: 900, palette: ['#2f5a24', '#3d6a2a', '#28502a'] }
});
const WS_FANT = Object.assign({}, WS_BASE, {
  name: 'Waterfall Steps · Water World',
  tip: 'The same tiers floating in an endless violet sea. Fall off a side and you throw again from your last spot.',
  hf: (x, z) => wsHeight(x, z, true), falls: WS_FALLS,
  fog: ['#e2b8ff', .0018], fogSun: '#ffd6f2', sunCol: '#ffe6f6',
  pal: { moss: .4 }, tint: { rock: [1.1, .8, 1.25], ground: [1, 1, 1], water: '#8a3cff', glow: .35, sky: '#f3c4ff' },
  forest: { n: 0, palette: ['#ffffff'] }
});

