/* Horseshoe Island: canyon terrain shape and the real/rainbow skins. Owner: ChatGPT (art). Keep tee, basket, island, par and bounds as they are (gameplay). */
/* Horseshoe Island: Daniel's signature hole. Tee on the canyon rim, basket on top of the butte inside a river horseshoe.
   Only two places to stand: the tee and the island. A miss anywhere else is a re-tee. Same shape, par and distance in both skins. */
const HS_C = [0, -129];
function hsHeight(x, z, cave) {
  const dx = x - HS_C[0], dz = z - HS_C[1], n = fbm3(x * .03, 2, z * .03, 4), broad = fbm3(x * .008, 5, z * .008, 3);
  const a = Math.atan2(dx, -dz), r0 = Math.hypot(dx, dz), rr = r0 + n * 3.5 + broad * 5, rw = r0 + n * 1.5 + broad * 4 * sst(20, 60, Math.hypot(x, z));
  let h;
  if (rr < 30) h = 25 + n * .7;                                         // butte top: the island green
  else if (rr < 47) h = terr(lerp(25, 3, sst(30, 47, rr)), 5.5, .26) + n * 1.2; // butte cliffs with ledges
  else if (rr < 55) h = 2.4 + n * .4;                                    // green strip at the butte foot
  else if (rr < 92 && rw < 99) h = lerp(2.4, -3.2, sst(55, 61, rr)) + sst(86, 92, rr) * 5.6; // the river
  else if (rw < 99) h = 2.4 + n * .5;                                    // outer bank
  else if (rw < 240) h = terr(2.4 + 117.6 * Math.pow(clamp((rw - 99) / 141, 0, 1), 2.2), 7, .24) + n * 1.5; // canyon walls, sheer near the rim
  else h = 120 + broad * 2 + n * .8;                                      // rim plateau
  // the neck: on the far (north) side the butte joins the canyon, so the river bends around it
  const nk = 1 - sst(.28, .5, Math.abs(a));
  if (nk > 0 && rr > 40 && rr < 125) h = lerp(h, Math.max(h, terr(lerp(24, 118, sst(60, 240, rr)), 7, .24) + n * 1.5), nk);
  // flat tee pad on the rim, a few steps back from the edge
  if (!cave) { // a rock point jutting out past the rim: nothing in front but air
    const fin = (1 - sst(2.6, 3.6, Math.abs(x) + n * .4)) * sst(103.5, 105, z) * (1 - sst(120, 124, z));
    if (fin > 0) h = lerp(h, Math.max(h, 120.2 + n * .3), fin);
  }
  else { // a cave cut into the cliff face: floor with a stream, the tee rock in the middle
    const inC = (1 - sst(8, 10.5, Math.abs(x) + n * 1.2)) * (1 - sst(107, 110, z + n));
    if (inC > 0 && z > 86.5) {
      const rock = 1 - sst(2.6, 4, Math.hypot(x, z - 89) + n * .6);
      const floor = lerp(79.3 + n * .2, 81.5, rock);
      h = lerp(h, Math.min(h, floor), inC);
    }
  }
  return h;
}
const HS_BASE = {
  par: 3, wl: 0, obH: 500, cap: 6, island: [HS_C[0] - 4, HS_C[1] + 2, 33, 21], pitch0: -.38, edge: true,
  tee: [0, 104.6], basket: [HS_C[0] - 4, HS_C[1] + 2], bounds: [-290, 290, -420, 160], center: [0, -100],
  line: [[0, 104.6], [HS_C[0] - 4, HS_C[1] + 2]],
  hf: hsHeight, falls: [], beams: []
};
const HS_CAVE_X = {
  tee: [0, 87.6], pitch0: -.3, line: [[0, 87.6], [HS_C[0] - 4, HS_C[1] + 2]], hf: (x, z) => hsHeight(x, z, true),
  roof: [{ c: [0, 101, 99], h: [12, 11, 12] }],
  pools: [[0, 98, 18, 24, 79.9]],
  falls: [{ x: -5.5, z: 86.5, w: 5, dir: [0, -1] }, { x: 5.5, z: 86.5, w: 5, dir: [0, -1] }]
};
const HS_REAL = Object.assign({}, HS_BASE, {
  name: 'Horseshoe Island', par: 2,
  tip: 'From the canyon rim down onto the butte in the river bend. Land on the island or re-tee.',
  fog: ['#e8b48a', .0009], fogSun: '#ffb468', sunCol: '#ffc58a',
  pal: { moss: .05 }, tint: { rock: [1.75, .86, .58], ground: [1.25, .92, .66], dry: .82, water: '#2f8a86' },
  forest: { n: 70, scale: .45, palette: ['#5d6b34', '#6f7a3c', '#4f5e2e'] }
});
const HS_FANT = Object.assign({}, HS_BASE, {
  name: 'Rainbow Island', par: 2,
  tip: 'The same hole, gone green: a rainbow over the bend and a waterfall off the island. Land on it or re-tee.',
  fog: ['#bfe3e6', .0014], fogSun: '#fff2c8', sunCol: '#fff3d6',
  pal: { moss: .95 }, tint: { rock: [1.25, 1.35, 1.05], ground: [1.1, 1.15, 1], dry: 0, water: '#1fa3c4', glow: .1 },
  rainbow: true, falls: [{ x: -4, z: -97, w: 9, dir: [0, 1] }, { x: -36, z: -118, w: 6, dir: [-1, .3] }],
  forest: { n: 260, scale: .75, palette: ['#3f8a2c', '#56a034', '#2f7a3a'] }
});

// G01 isolated geometry prototype: 450 ft horizontal, 55 ft drop, 90 ft green.
// Existing canyon shape is remapped; no changes to the shared controls or physics.
{
  const k = (450 / FT) / Math.hypot(4,231.6);
  const greenR = 45 / FT;
  const cx = -4*k, cz = -127*k;
  const base = hsHeight(cx/k,cz/k,false);
  const teeBase = hsHeight(0,104.6,false);
  const sy = (55/FT)/(teeBase-base);
  HS_REAL.tee = [0,104.6*k];
  HS_REAL.basket = [cx,cz];
  HS_REAL.line = [HS_REAL.tee,HS_REAL.basket];
  HS_REAL.island = [cx,cz,greenR,base*sy-1];
  HS_REAL.pitch0 = -Math.atan2(55,450);
  HS_REAL.hf = (x,z) => {
    const d = Math.hypot(x-cx,z-cz);
    const ox=x/k, oz=z/k;
    const h=hsHeight(ox,oz,false)*sy;
    // Preserve a broad flat target; taper into the surrounding river.
    const top=base*sy;
    const blend=1-sst(greenR,greenR+5,d);
    return lerp(h,top,blend);
  };
  HS_REAL.name = 'Castaway';
  HS_REAL.tip = '450 ft downhill ace prototype. Wind is not yet enabled.';
  HS_REAL.forest = {n:0,scale:.45,palette:['#5d6b34']};
}
