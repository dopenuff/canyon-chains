/* Horseshoe Valley: Horseshoe Island rebuilt in Cascade Falls' look (green valley, pines, waterfall, light beams)
   at a real distance. Tee on a rock point 38 m above the river, basket on the butte inside the river bend,
   about 475 ft away: a PDGA Gold par 3. Only the tee and the island are playable; a miss is a re-tee. */
const HV_C = [0, -115];
function hvHeight(x, z) {
  const dx = x - HV_C[0], dz = z - HV_C[1], n = fbm3(x * .04, 2, z * .04, 4), broad = fbm3(x * .011, 5, z * .011, 3);
  const a = Math.atan2(dx, -dz), r0 = Math.hypot(dx, dz), rr = r0 + n * 2.5 + broad * 3.5, rw = r0 + n * 1.2 + broad * 3;
  let h;
  if (rr < 24) h = 10 + n * .5 + Math.cos(rr * .13) * .6;                   // butte top: the island green, gently domed
  else if (rr < 32) h = terr(lerp(10, 1.8, sst(24, 32, rr)), 2.6, .3) + n * .8; // mossy butte cliffs
  else if (rr < 38) h = 1.6 + n * .3;                                       // grass strip at the butte foot
  else if (rr < 60 && rw < 66) h = lerp(1.6, -2.6, sst(38, 43, rr)) + sst(55, 60, rr) * 4.2; // the river
  else if (rw < 66) h = 1.8 + n * .4;                                       // outer bank
  else if (rw < 132) h = terr(1.8 + 36.2 * Math.pow(clamp((rw - 66) / 66, 0, 1), 2.1), 4, .22) + n * 1.4; // wooded valley walls
  else h = 38 + broad * 3 + n * 1.2;                                        // forested rim
  // the neck: on the far side the butte joins the valley wall, so the river bends around it
  const nk = 1 - sst(.3, .55, Math.abs(a));
  if (nk > 0 && rr > 30 && rr < 135) h = lerp(h, Math.max(h, terr(lerp(9, 38, sst(40, 132, rr)), 4, .22) + n * 1.2), nk);
  // tee: a flat rock point jutting out past the rim, nothing in front but air
  const fin = (1 - sst(2.6, 3.8, Math.abs(x) + n * .4)) * sst(14, 16, z) * (1 - sst(40, 46, z));
  if (fin > 0) h = lerp(h, Math.max(h, 38.3 + n * .2), fin);
  return h;
}
const HV_REAL = {
  name: 'Horseshoe Valley', par: 3, wl: 0, obH: 500, cap: 6,
  tip: 'From a rock point high above the valley, down onto the butte in the river bend. About 475 ft. Land on the island or re-tee.',
  tee: [0, 16.6], basket: [HV_C[0] - 2, HV_C[1] + 1], island: [HV_C[0] - 2, HV_C[1] + 1, 23, 7.5],
  pitch0: -.2, edge: true,
  bounds: [-170, 170, -250, 80], center: [0, -60],
  line: [[0, 16.6], [HV_C[0] - 2, HV_C[1] + 1]],
  hf: hvHeight,
  fog: ['#b4c8d2', .0021], fogSun: '#f6e4c4', sunCol: '#fff0d6',
  pal: { grassA: '#416b30', grassB: '#83a34c', dirt: '#74634c', bed: '#656e60', rockA: '#777970', rockB: '#a6a59a', rockC: '#555d59', moss: .75 },
  clear: [-45, 45, -72, 34], // keep the view from the tee open
  falls: [
    { x: -99, z: -179, w: 9, dir: [.84, .54] },
    { x: 105, z: -170, w: 6, dir: [-.89, .47] }
  ],
  beams: [[-30, -100, 40, 9], [25, -135, 40, 8]],
  forest: { n: 900, palette: ['#365b29', '#456b31', '#557b37', '#294c30'] }
};
