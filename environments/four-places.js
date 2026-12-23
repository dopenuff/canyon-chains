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

/* ---------- Sunflower Farm: country farm, par 4 dogleg right with a shortcut over the sunflower field ---------- */
const FM_LINE = [[0,0],[-3,-55],[-12,-88],[-30,-108],[-39,-125],[-34,-145],[-15,-165],[12,-180],[32,-196],[47,-207]];
const FIELD = [-105,-48,-180,-35]; // x0, x1, z0, z1
const SUNFLOWER_FARM = {
  name: 'Sunflower Farm', par: 4, wl: 0, obH: 60, obD: 42, obLines: [[[0, 0], [105, -175]]],
  traps: [[94, -187, 6, 4], [117, -165, 4.5, 3], [-24, -138, 6, 4]], trap: { name: 'mud', color: '#5e4129' },
  tip: 'Par 4, about 880 ft around the corner, past the red barn. Or go for it: about 670 ft straight over the sunflower field. Come up short and you are in the flowers.',
  tee: [0, 0], basket: [105, -175], line: FM_LINE,
  bounds: [-85, 150, -225, 30], center: [30, -100],
  hf(x, z) {
    const p = polyInfo(x, z, FM_LINE), n = fbm3(x * .03, 31, z * .03, 4), broad = fbm3(x * .008, 33, z * .008, 3);
    let h = 4.2 + Math.sin(x * .012) * 1.5 + Math.sin(z * .015 + 1) * 1.1 + n * .5;
    h += sst(45, 130, p.d) * (5 + 9 * broad);                                    // rolling farmland hills
    h += sst(230, 420, Math.hypot(x - 30, z + 100)) * (30 + 25 * broad);          // distant hills
    const pond = Math.hypot((x + 36) / 15, (z + 170) / 11) + fbm3(x * .07, 35, z * .07, 2) * .1;
    h = lerp(-2, h, sst(.75, 1.08, pond));                                       // farm pond past the corner
    h = lerp(h, 4.6, 1 - sst(3, 8, Math.hypot(x, z)));                            // tee box
    h = lerp(h, 4.8, 1 - sst(5, 14, Math.hypot(x - 105, z + 175)));               // green
    return h;
  },
  fog: ['#cfe0ea', .0015], fogSun: '#fff0cf', sunCol: '#fff2d8',
  pal: { moss: .1 }, tint: { ground: [1.08, 1.12, .88], water: '#2a5a55', sky: '#f4f8ff' },
  falls: [], beams: [],
  clear: [12, 100, -152, -33], // no trees in the sunflower field
  forest: { n: 260, kind: 'round', scale: .9, palette: ['#4a7a2e', '#5b8a34', '#3f6a2a'] },
  props: farmProps
};

function inField(x, z) { return x > FIELD[0] && x < FIELD[1] && z > FIELD[2] && z < FIELD[3]; }
function farmProps(Hd) {
  const g = new THREE.Group(), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
  // sunflowers: rows across the field, heads turned toward the sun
  const pts = [];
  for (let x = FIELD[0] + .6; x < FIELD[1]; x += 1.15) for (let z = FIELD[2] + .6; z < FIELD[3]; z += 1.05) pts.push([x + (Math.random() - .5) * .35, z + (Math.random() - .5) * .35]);
  const stemG = new THREE.CylinderGeometry(.025, .035, 1, 5).translate(0, .5, 0);
  const headG = new THREE.CylinderGeometry(.34, .34, .05, 12).rotateX(Math.PI / 2);
  const eyeG = new THREE.CylinderGeometry(.15, .15, .07, 10).rotateX(Math.PI / 2).translate(0, 0, .02);
  const leafG = new THREE.SphereGeometry(.22, 6, 4).scale(1, .25, .6);
  const mats = [new THREE.MeshStandardMaterial({ color: C('#4f7a2a'), roughness: .8 }), new THREE.MeshStandardMaterial({ color: C('#f2b51c'), roughness: .6 }),
    new THREE.MeshStandardMaterial({ color: C('#4a2b12'), roughness: .9 }), new THREE.MeshStandardMaterial({ color: C('#5c8a2e'), roughness: .8 })];
  const stems = new THREE.InstancedMesh(stemG, mats[0], pts.length), heads = new THREE.InstancedMesh(headG, mats[1], pts.length);
  const eyes = new THREE.InstancedMesh(eyeG, mats[2], pts.length), leaves = new THREE.InstancedMesh(leafG, mats[3], pts.length * 2);
  const yaw0 = Math.atan2(SUN_DIR.x, SUN_DIR.z), col = new THREE.Color();
  pts.forEach(([x, z], k) => {
    const y = hAt(x, z), ht = 2 + Math.random() * .7;
    q.identity(); s.set(1, ht, 1); p.set(x, y, z); mt.compose(p, q, s); stems.setMatrixAt(k, mt);
    e.set(-.35 + (Math.random() - .5) * .3, yaw0 + (Math.random() - .5) * .6, 0); q.setFromEuler(e);
    const hs = .85 + Math.random() * .35; s.set(hs, hs, hs); p.set(x, y + ht, z); mt.compose(p, q, s);
    heads.setMatrixAt(k, mt); eyes.setMatrixAt(k, mt); heads.setColorAt(k, col.setRGB(1, .9 + Math.random() * .15, .85 + Math.random() * .2));
    for (let j = 0; j < 2; j++) { e.set(0, Math.random() * 6.3, .4); q.setFromEuler(e); s.set(1.4, 1.4, 1.4); p.set(x, y + ht * (.45 + j * .2), z); mt.compose(p, q, s); leaves.setMatrixAt(k * 2 + j, mt); }
  });
  heads.castShadow = true; leaves.castShadow = true; stems.receiveShadow = heads.receiveShadow = leaves.receiveShadow = true;
  g.add(stems, heads, eyes, leaves);
  // the field grabs a low disc like a hedge (no minimap dots)
  for (let x = FIELD[0] + 1.2; x < FIELD[1]; x += 2.4) for (let z = FIELD[2] + 1.2; z < FIELD[3]; z += 2.4) {
    const T = { x, y: hAt(x, z) - .2, z, sc: 3.3, rx: 3.3, kind: 'round', flower: true }; TREES.push(T);
    const key = treeKey(x, z); if (!TGRID.has(key)) TGRID.set(key, []); TGRID.get(key).push(T);
  }
  // red barn and silo on the left of the fairway
  const red = new THREE.MeshStandardMaterial({ color: C('#a3311f'), roughness: .85 }), white = new THREE.MeshStandardMaterial({ color: C('#efe9dc'), roughness: .8 });
  const roofM = new THREE.MeshStandardMaterial({ color: C('#4b4642'), roughness: .7, metalness: .2 });
  const bx = -24, bz = -16, by = hAt(bx, bz);
  const barn = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(14, 8, 22), red); body.position.y = 4; barn.add(body);
  const gable = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.2, 22, 3, 1).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).scale(1, .62, 1), red); gable.position.y = 8 + 2.4; barn.add(gable);
  for (const sgn of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(8.4, .3, 23), roofM); r.position.set(sgn * 3.6, 10.6, 0); r.rotation.z = -sgn * .58; barn.add(r); }
  for (const sgn of [-1, 1]) { const d = new THREE.Mesh(new THREE.BoxGeometry(5, 5.5, .2), white); d.position.set(0, 2.75, sgn * 11.05); barn.add(d); }
  barn.position.set(bx, by - .2, bz); barn.rotation.y = Math.PI/2; barn.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); g.add(barn);
  const silo = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 17, 20), new THREE.MeshStandardMaterial({ color: C('#b9b6ae'), roughness: .5, metalness: .4 }));
  silo.position.set(bx - 12, hAt(bx - 12, bz - 10) + 8.5, bz - 10); silo.castShadow = silo.receiveShadow = true; g.add(silo);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3, 20, 10, 0, 6.3, 0, Math.PI / 2), roofM); dome.position.set(silo.position.x, silo.position.y + 8.5, silo.position.z); g.add(dome);
  obs.push({ c: [bx, by + 5, bz], h: [7.5, 6, 11.5], box: true });
  // white fence along the field and round hay bales
  const posts = [], rails = [];
  for (let z = FIELD[3] + 1; z > FIELD[2] - 1; z -= 3) posts.push([FIELD[0] - 1.5, z]);
  for (let x = FIELD[0] - 1.5; x < FIELD[1] + 1; x += 3) posts.push([x, FIELD[3] + 1.5]);
  const postI = new THREE.InstancedMesh(new THREE.BoxGeometry(.14, 1.3, .14).translate(0, .65, 0), white, posts.length);
  posts.forEach(([x, z], k) => { p.set(x, hAt(x, z), z); q.identity(); s.set(1, 1, 1); mt.compose(p, q, s); postI.setMatrixAt(k, mt); });
  postI.castShadow = true; g.add(postI);
  for (let i = 0; i < posts.length - 1; i++) { const [ax, az] = posts[i], [cx, cz] = posts[i + 1]; if (Math.hypot(cx - ax, cz - az) > 3.5) continue; rails.push([ax, az, cx, cz]); }
  const railI = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .1, .06), white, rails.length * 2);
  rails.forEach(([ax, az, cx, cz], k) => { for (let j = 0; j < 2; j++) { const mx = (ax + cx) / 2, mz = (az + cz) / 2; p.set(mx, hAt(mx, mz) + .55 + j * .5, mz); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(cz - az, cx - ax)); s.set(Math.hypot(cx - ax, cz - az), 1, 1); mt.compose(p, q, s); railI.setMatrixAt(k * 2 + j, mt); } });
  g.add(railI);
  const bales = []; for (let t = 0; t < 400 && bales.length < 22; t++) { const x = -75 + Math.random() * 60, z = -20 - Math.random() * 120; if (playDist(Hd, x, z) < 22 || Math.hypot(x - bx, z - bz) < 18) continue; bales.push([x, z]); }
  const baleI = new THREE.InstancedMesh(new THREE.CylinderGeometry(.8, .8, 1.3, 16).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: C('#d6b46a'), roughness: .95 }), bales.length);
  bales.forEach(([x, z], k) => { p.set(x, hAt(x, z) + .8, z); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6.3); s.set(1, 1, 1); mt.compose(p, q, s); baleI.setMatrixAt(k, mt); });
  baleI.castShadow = baleI.receiveShadow = true; g.add(baleI);
  return g;
}

/* Countryside Glide: approved farm layout, independent prototype. */
Object.assign(SUNFLOWER_FARM,{
 name:'Countryside Glide',par:4,tee:[0,0],basket:[47,-207],line:FM_LINE,center:[-10,-105],
 bounds:[-120,95,-250,35],wl:-50,fw:8,obD:20,obLines:[[[0,-97],[5,-116],[47,-207]]],
 traps:[],clear:[-110,90,-240,30],noDress:true,mowK:0,
 tip:'Follow the farm drive to the farmhouse. Placement matters.',
 forest:{n:0,kind:'round',palette:['#4a7a2e']},
 hf(x,z){return 4+.65*Math.sin(x*.023)+.55*Math.sin(z*.022)+.22*fbm3(x*.04,31,z*.04,3);},
 props(Hd){
 const g=farmProps(Hd);
 const mat=(color)=>new THREE.MeshStandardMaterial({color:C(color),roughness:.85});
 const dirt=mat('#9b805b'), rut=mat('#68543e'), green=mat('#77894a'), wood=mat('#66513b'), cream=mat('#eee4d3'), red=mat('#8d3024'), dark=mat('#292c28'), leaf=mat('#426b2c');
 function box(x,y,z,w,h,d,m,solid=false){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);if(solid)obs.push({c:[x,y,z],h:[w/2,h/2,d/2]});return o;}
 function groundBox(x,z,w,h,d,m,solid=false){return box(x,hAt(x,z)+h/2,z,w,h,d,m,solid);}
 function strip(offset,width,m,lift){const curve=new THREE.CatmullRomCurve3(FM_LINE.map(([x,z])=>new THREE.Vector3(x,0,z)));const pts=curve.getPoints(450),v=[],idx=[];for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)||1;for(const side of [-1,1]){const x=pts[i].x+dz/len*(offset+side*width/2),z=pts[i].z-dx/len*(offset+side*width/2);v.push(x,hAt(x,z)+lift,z);}if(i){const j=i*2;idx.push(j-2,j-1,j,j-1,j+1,j);}}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();m.side=THREE.DoubleSide;const mesh=new THREE.Mesh(geo,m);mesh.receiveShadow=true;g.add(mesh);}
 strip(0,7.8,dirt,.08);strip(-1.55,.85,rut,.11);strip(1.55,.85,rut,.11);strip(0,.65,green,.12);
 // pasture fence leaves a narrow gap beside the tractor
 for(let z=12;z>=-122;z-=2.5){groundBox(5,z,.18,1.35,.18,wood,true);if(z>-122)for(const h of [.48,1.05])box(5,hAt(5,z-1.25)+h,z-1.25,.10,.13,2.5,wood,true);}
 // tractor on inside shoulder: wheels, chassis, hood, cab
 const tx=-1,tz=-111,ty=hAt(tx,tz);
 box(tx,ty+1,tz,2.7,.65,4.6,red,true);box(tx,ty+1.75,tz-1,1.65,1.2,2.2,red,true);box(tx,ty+2.4,tz+1,1.8,2,1.65,cream,true);
 for(const side of [-1,1])for(const [zz,rr] of [[-1.35,.62],[1.35,1.05]]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(rr,rr,.62,20).rotateZ(Math.PI/2),dark);wheel.position.set(tx+side*1.45,ty+rr,tz+zz);wheel.castShadow=true;g.add(wheel);obs.push({c:[wheel.position.x,wheel.position.y,wheel.position.z],h:[.31,rr,rr]});}
 // mature trees screen the direct shot from the long landing zone
 for(const [x,z] of [[-25,-125],[-18,-133],[-12,-140],[-7,-149],[-32,-137],[-17,-151]]){const y=hAt(x,z);box(x,y+3,z,.8,6,.8,wood,true);for(const [ox,oz,rr] of [[0,0,4.3],[-2,1,3],[2,-1,3]]){const o=new THREE.Mesh(new THREE.SphereGeometry(rr,12,8),leaf);o.position.set(x+ox,y+7,z+oz);o.castShadow=true;g.add(o);obs.push({c:[x+ox,y+7,z+oz],h:[rr*.78,rr*.78,rr*.78]});}}
 // farmhouse and old pickup
 groundBox(62,-213,13,6,10,cream,true);const roof=new THREE.Mesh(new THREE.CylinderGeometry(7.6,7.6,11,3).rotateX(Math.PI/2).rotateZ(Math.PI/2).scale(1,.55,1),dark);roof.position.set(62,hAt(62,-213)+7,-213);g.add(roof);
 groundBox(24,-190,2.2,1.1,4.8,red,true);groundBox(24,-191,2,1.1,1.9,dark,true).position.y+=.9;
 // well surrounds the standard basket; elevated basket requires engine support
 const wx=47,wz=-207,wy=hAt(wx,wz);const well=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.5,.7,20,1,true),mat('#8d887a'));well.position.set(wx,wy+.35,wz);g.add(well);
 return g;
 }
});
