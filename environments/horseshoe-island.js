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

const HS_REAL_ORIGINAL = Object.assign({}, HS_REAL);

// Castaway, Nevada-inspired canyon test. 450 ft horizontal, 185 ft drop, 90 ft target.
// Deliberately asymmetrical canyon walls; mineral bedding is a surface treatment,
// not regularly quantized terrain steps. Shared flight/controls remain untouched.
{
  const k = (450 / FT) / Math.hypot(4,231.6);
  const cx = -4*k, cz = -127*k, tz = 104.6*k;
  const greenR = 45 / FT, greenY = 8, drop = 185 / FT, teeY = greenY + drop;
  const n = (x,z,f,seed,o=3) => fbm3(x*f,seed,z*f,o);
  HS_REAL.tee = [0,tz];
  HS_REAL.basket = [cx,cz];
  HS_REAL.line = [HS_REAL.tee,HS_REAL.basket];
  HS_REAL.island = [cx,cz,greenR,greenY-1.1];
  // Frame the distant panoramic horizon above the playable target; the player can aim down.
  HS_REAL.pitch0 = -.21;
  HS_REAL.bounds = [-185,185,-245,150];
  HS_REAL.center = [0,-59];
  HS_REAL.hf = (x,z) => {
    const broad=n(x,z,.018,13), detail=n(x,z,.095,7), grit=n(x,z,.22,3,2);
    // An asymmetric river corridor, open toward the distant desert.
    const xbend = 12*Math.sin((z+35)*.018) + 9*Math.sin(z*.009);
    const lx = x-xbend;
    const nearEdge = tz-5 + 7*Math.sin(x*.042) + 4.5*Math.sin(x*.115) + 9*broad;
    const farEdge = cz-58 + 17*Math.sin(x*.025) + 9*Math.sin(x*.064) + 14*broad;
    const shelf = -3.6 + detail*.65;
    // Vertical-ish gullied rock walls with natural buttresses and sloping talus.
    const nearF = sst(nearEdge-17+detail*3,nearEdge+2,z);
    const farF = 1-sst(farEdge-14,farEdge+11+detail*4,z);
    const leftF = 1-sst(-109,-79,lx+14*broad+4*detail);
    const rightF = sst(84,118,lx+17*broad+5*detail);
    const nearTop = teeY + 10*broad + 2.7*detail + 1.2*grit;
    const farTop = 26 + 20*broad + 9*detail + 5*Math.sin(x*.026);
    const sideTop = 49 + 27*broad + 8*detail + 4*Math.sin(z*.075);
    const nearRock = lerp(shelf,nearTop,nearF);
    const farRock = lerp(shelf,farTop,farF);
    const sides = lerp(shelf,sideTop,Math.max(leftF,rightF));
    let h = Math.max(nearRock,farRock,sides);
    // Keep the visible river open beyond the course and prevent an endless high plateau.
    const dFar = Math.hypot(x,z+55);
    const distant = 11 + n(x,z,.005,41,4)*18 + n(x,z,.018,10)*5;
    h = lerp(h,distant,sst(220,500,dFar));
    // Island: a flat safe landing surface, with a rough rock skirt sloping into the river.
    const dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz),a=Math.atan2(dz,dx);
    const rim = greenR + 1.8 + 1.3*Math.sin(a*5+.6) + 1.1*Math.sin(a*9) + detail*1.1;
    const islandF = 1-sst(Math.max(greenR,rim),rim+7.5,d);
    h = Math.max(h,lerp(shelf,greenY+detail*.4+grit*.2,islandF));
    if (d < greenR+1.4) h = lerp(h,greenY,1-sst(greenR,greenR+1.4,d));
    // A naturally uneven sandstone ledge, level immediately below the player's feet.
    const td = Math.hypot(x,z-tz);
    h = lerp(h,teeY,1-sst(2.2,5.5,td));
    return h;
  };
  HS_REAL.name = 'Castaway';
  HS_REAL.tip = 'Nevada canyon test · 450 ft across, 185 ft downhill. Land on the island or re-tee.';
  HS_REAL.panorama = 'a/castaway-panorama.jpg';
  HS_REAL.strata = 1;
  HS_REAL.fog = ['#c5b6a2',.00115];
  HS_REAL.fogSun = '#f2c69c';
  HS_REAL.sunCol = '#ffdab0';
  HS_REAL.pal = {moss:.025};
  HS_REAL.tint = {rock:[1.52,.92,.68],ground:[1.25,1.02,.81],dry:.94,water:'#27827f'};
  HS_REAL.forest = {n:0,scale:.45,palette:['#5d6b34']};
}
