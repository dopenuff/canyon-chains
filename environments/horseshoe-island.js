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

// Castaway: original concept composition. A tall natural butte, a narrow encircling
// river, a continuous high canyon rim and a gorge outlet behind the island.
// 450 ft across the tee-to-target line, 185 ft downhill. Physics and controls unchanged.
{
  const k = (450 / FT) / Math.hypot(4,231.6);
  const cx = -4*k, cz = -127*k, tz = 104.6*k;
  const greenY = 51, drop = 185/FT, teeY = greenY+drop, greenR = 22.5;
  const n = (x,z,f,seed,o=3)=>fbm3(x*f,seed,z*f,o);
  const bank = -4.5;
  HS_REAL.tee = [0,tz]; HS_REAL.basket = [cx,cz];
  HS_REAL.line = [HS_REAL.tee,HS_REAL.basket];
  HS_REAL.island = [cx,cz,greenR,greenY-2.5];
  HS_REAL.greenR = greenR;
  HS_REAL.pitch0 = -.19;
  HS_REAL.landscapeFovExtra=9;
  HS_REAL.bounds = [-185,185,-280,155];
  HS_REAL.center = [cx,cz];
  HS_REAL.hf = (x,z) => {
    const dx=x-cx,dz=z-cz,r=Math.hypot(dx,dz),a=Math.atan2(dx,-dz);
    const broad=n(x,z,.018,13),detail=n(x,z,.055,7),grit=n(x,z,.16,3,2);
    const floor = bank + detail*.55;
    // Asymmetric RED ROCK BUTTE. Broad uneven rock crown, a sheer layered face,
    // and a larger foot of natural scree. The water isn't a giant open lake.
    const edgeWarp=3.5*Math.sin(a*3+.7)+1.8*Math.sin(a*7-1.5)+1.2*Math.sin(a*13+.3);
    const topR = 27 + edgeWarp*.45;
    const baseR = 66 + edgeWarp*1.45 + 4.1*broad;
    const faceR=topR+13+3*Math.sin(a*5+1.1)+2*detail;
    const cliff=1-sst(topR-1,faceR,r);
    const skirt=1-sst(topR+3,baseR,r);
    const foot = lerp(floor,1.8,1-sst(baseR-2.5,baseR+3.5,r));
    const butteY = foot + (greenY-foot)*(.73*cliff+.27*skirt);
    const butte = butteY + (detail*1.1+grit*.55)*sst(topR-3,topR+6,r)*(1-sst(baseR-5,baseR+1,r));
    const crown = lerp(butte,greenY,1-sst(greenR+1,greenR+3.3,r));

    // RIVER RING. The inner and outer banks follow independently eroded contours.
    // Keep the rim a large connected plateau, not a set of angular stadium seats.
    const toeR = Math.max(baseR+20,94+5.2*Math.sin(a*3+1.5)+3.7*Math.cos(a*5+.2)+3*broad);
    let rimR = 130 + 5.5*Math.sin(a*3+.5)+3*Math.sin(a*7-.2)+1.9*Math.sin(a*16+.8);
    rimR = lerp(rimR,133.1+.6*Math.sin(a*18),sst(.88,.999,-Math.cos(a)));
    const height = teeY + 5.1*broad + 1.4*detail+5*Math.sin(a*3+.4)*sst(100,126,r);
    const q=clamp((r-toeR)/(rimR-toeR),0,1);
    // A continuous erosional slope: broad talus below and steep solid cliff at the rim.
    const e=.18*sst(0,.38,q)+.82*sst(.29,1,q);
    let rimY=lerp(floor,height,e);
    const grooves=fbm3(Math.sin(a)*17,q*2.8+12,Math.cos(a)*17,4);
    const rimDetail=(15*grooves+6.5*detail+2.3*grit)*Math.sin(Math.PI*q);
    rimY+=rimDetail*sst(.04,.22,q);
    // Outer land is the vast arid mesa stretching out past the canyon rim.
    const distant=teeY-9+8*n(x,z,.0038,41,3)+3*n(x,z,.021,10,2);
    rimY=lerp(rimY,distant,sst(185,475,r));
    let h=Math.max(rimY,crown);
    // The river exits through a narrow open gorge directly BEHIND the island.
    // A natural cleft between tall rock walls, bending into the deep desert.
    const back=-dz;
    const channelX = cx + 9*Math.sin((back-75)*.027) + Math.max(0,back-150)*.22;
    const channelD=Math.abs(x-channelX);
    const notch=(1-sst(11,25+3*detail,channelD))*sst(72,87,back);
    h=lerp(h,floor,notch);
    // Stand on sandstone at the actual edge, with no artificial rectangular tee.
    const td=Math.hypot(x,z-tz);
    h=lerp(h,teeY,1-sst(2.0,4.6,td));
    return h;
  };
  HS_REAL.name='Castaway';
  HS_REAL.tip='A tall sandstone island within the narrow river bend. Land on its rocky crown or re-tee.';
  HS_REAL.panorama='a/castaway-panorama.jpg';
  HS_REAL.strata=1;
  HS_REAL.mowK=0;
  HS_REAL.noDress=true;
  HS_REAL.fog=['#cbb8a5',.00105];
  HS_REAL.fogSun='#f7c49a'; HS_REAL.sunCol='#ffdbb7';
  HS_REAL.sunDir=[.53,.62,.67]; HS_REAL.sunIntensity=2.65; HS_REAL.hemiIntensity=.39;
  HS_REAL.pal={moss:.015};
  HS_REAL.tint={rock:[1.68,.86,.60],ground:[1.25,.89,.70],dry:.96,water:'#154e5c'};
  HS_REAL.forest={n:0,scale:.45,palette:['#5d6b34']};
  // A few subtle desert grass tufts on the rim and on safe outer shelves, rather
  // than the generic meadow's logs, huge rocks, or forest ferns.
  HS_REAL.props=()=>{
    const group=new THREE.Group();
    const parts=(MODELS.grass_medium_01||[]).filter(p=>p.tris<700&&p.h>.07);
    if(parts.length) group.add(scatter(parts,75,()=>{
      const a=Math.random()*Math.PI*2,r=24+Math.random()*129;
      const x=cx+r*Math.sin(a),z=cz-r*Math.cos(a),y=hAt(x,z);
      if(y<1||tNormal(x,z).y<.85||Math.hypot(x,z-tz)<2.5||r<greenR+1) return null;
      return {x,y:y-.02,z,s:1.2+Math.random()*1.5};
    },{}));
    return group;
  };
}
