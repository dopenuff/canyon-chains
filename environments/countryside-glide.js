/* Countryside Glide: a par 4 on a Kentucky farm (GitHub issue #4, Daniel's revised layout).
   Two parts, kept apart on purpose:
   1. CG: gameplay geometry and collision (owner: Claude). Measured in FEET like the issue (x = east/right,
      y = forward/north from the tee); cgP() turns feet into engine meters (z = -y). Change these only with a
      re-test of the throws (see CG.tests at the bottom).
   2. cgScenery(): placeholder art only (owner: ChatGPT/Codex). Replace any of it freely. Keep each object on its
      anchor in CG.anchors, and leave the colliders in cgColliders() alone; they don't depend on the art. */

const cgP = (x, y) => [x / FT, -y / FT];
const CG = {
  tee: [0, 0], basket: [85, 710],
  // the farm drive: one road, smooth curves, 24 ft wide with 6 ft grass shoulders
  road: [[0, 0], [-5, 180], [-20, 285], [-38, 370], [-65, 420], [-65, 470], [-35, 530], [10, 590], [50, 650], [85, 710]],
  roadW: 24, shoulder: 6,
  // tractor parked on the inside shoulder; the fence leaves about a 6.5 ft gap to its right
  tractor: { c: [0, 370], w: 11, l: 18, h: 11 },
  fence: { x: 12, y0: -40, y1: 400, east: 260, h: 4.4 },   // pasture fence: north along x = 12, then east along y = 400
  // mature trees inside the bend block the direct line from the normal landing to the green
  screen: [[-28, 412], [-16, 430], [-40, 432]],
  screenTree: { h: 34, spread: 28 },                         // ft: height, canopy width
  // two trees on the straight line from the tractor gap to the green: past the gap you curve right around them
  chord: [[48, 540], [60, 515]], chordTree: { h: 34, spread: 30 },
  // a bushy fencerow along the pasture fence and its east turn: it stops the easy straight line over the low
  // fence from the short landing, so the gap beside the tractor (then a right hook) is the way to the green
  hedge: [], hedgeTree: { h: 34, spread: 30 },
  margins: [],                                               // property-margin trees, filled below
  barn: { c: [-85, 30], w: 60, l: 100, h: 34 },
  field: [-260, -95, 100, 550],                               // sunflower field x0, x1, y0, y1: out of bounds, never a route
  pasture: [12, 260, -40, 400],                               // livestock pasture right of the fence: out of bounds
  house: { c: [130, 740], w: 45, l: 35, h: 24 },
  pickup: { c: [128, 676], w: 7, l: 17, h: 6 },
  well: { r: 2.7, wallH: 2.5, roofY: 4.6, roofH: 1.2, roofW: 7.5 },
  basketLift: 1.3,                                            // m: the basket stands on the well roof, chains above it
  obRoad: 210                                                 // ft from the drive: past this is the property margin (OB)
};
for (let y = 318; y <= 400; y += 17) CG.hedge.push([28, y]);
for (let x = 50; x <= 122; x += 18) CG.hedge.push([x, 406]);
// trees on the property margins (west woods behind the barn, east beyond the pasture, north past the farmhouse)
for (let y = -80; y <= 140; y += 32) CG.margins.push([-175 - (y % 3) * 6, y]);
for (let y = 430; y <= 760; y += 36) CG.margins.push([215 + (y % 5) * 4, y]);
for (let x = -60; x <= 200; x += 38) CG.margins.push([x, 830 + (x % 4) * 5]);

/* scenery anchors in engine meters (what the art hangs on) */
CG.anchors = {
  road: CG.road.map(([x, y]) => cgP(x, y)),
  tractor: cgP(...CG.tractor.c), barn: cgP(...CG.barn.c), house: cgP(...CG.house.c), pickup: cgP(...CG.pickup.c),
  well: cgP(...CG.basket), screen: CG.screen.map(p => cgP(...p)), hedge: CG.hedge.map(p => cgP(...p)), chord: CG.chord.map(p => cgP(...p)), margins: CG.margins.map(p => cgP(...p)),
  field: [CG.field[0] / FT, CG.field[1] / FT, -CG.field[3] / FT, -CG.field[2] / FT],
  pasture: [CG.pasture[0] / FT, CG.pasture[1] / FT, -CG.pasture[3] / FT, -CG.pasture[2] / FT],
  fence: { x: CG.fence.x / FT, z0: -CG.fence.y1 / FT, z1: -CG.fence.y0 / FT, east: CG.fence.east / FT }
};

/* out of bounds: the pasture, the sunflower field and the property margins (no stakes: the fence and the crop are the line) */
function cgOB(x, z) {
  const xf = x * FT, yf = -z * FT, P = CG.pasture, Fd = CG.field;
  if (xf > P[0] && xf < P[1] && yf > P[2] && yf < P[3]) return true;
  if (xf > Fd[0] && xf < Fd[1] && yf > Fd[2] && yf < Fd[3]) return true;
  return polyInfo(x, z, CG.anchors.road).d * FT > CG.obRoad && Math.hypot(x - CG.anchors.well[0], z - CG.anchors.well[1]) * FT > 120;
}

/* colliders: boxes { c: center, h: half size } in meters, and trees in the shared TREES grid */
function cgBox(cx, cz, w, l, h, yaw) { // footprint in feet; yaw turns long side l
  const x = cx / FT, z = -cz / FT, y = hAt(x, z);
  const sw = w / FT / 2, sl = l / FT / 2, c = Math.abs(Math.cos(yaw || 0)) > .5;
  return { c: [x, y + h / FT / 2, z], h: c ? [sw, h / FT / 2, sl] : [sl, h / FT / 2, sw] };
}
function cgColliders() {
  const out = [], T = CG.tractor, B = CG.barn, Hs = CG.house, Pk = CG.pickup, Fn = CG.fence;
  out.push(cgBox(T.c[0], T.c[1], T.w, T.l, T.h));
  out.push(cgBox(B.c[0], B.c[1], B.w, B.l, B.h));
  out.push(cgBox(Hs.c[0], Hs.c[1], Hs.w, Hs.l, Hs.h));
  out.push(cgBox(Pk.c[0], Pk.c[1], Pk.w, Pk.l, Pk.h));
  // the fence as a thin wall, in short pieces so it follows the ground
  for (let y = Fn.y0; y < Fn.y1; y += 20) out.push(cgBox(Fn.x, y + 10, .5, 20, Fn.h));
  for (let x = Fn.x; x < Fn.east; x += 20) out.push(cgBox(x + 10, Fn.y1, 20, .5, Fn.h));
  // the well: stone ring and the little roof under the basket
  const [wx, wz] = CG.anchors.well, wy = hAt(wx, wz), W = CG.well;
  out.push({ c: [wx, wy + W.wallH / FT / 2, wz], h: [W.r / FT, W.wallH / FT / 2, W.r / FT] });
  out.push({ c: [wx, wy + W.roofY / FT, wz], h: [W.roofW / FT / 2, W.roofH / FT / 2, W.roofW / FT / 2] });
  return out;
}
function cgTrees() {
  const add = (x, z, sc, rx) => { const T = { x, y: hAt(x, z), z, sc, rx, kind: 'round' }; TREES.push(T); const k = treeKey(x, z); if (!TGRID.has(k)) TGRID.set(k, []); TGRID.get(k).push(T); return T; };
  const S = CG.screenTree, out = [];
  for (const [x, z] of CG.anchors.screen) out.push(add(x, z, S.h / FT, S.spread / FT / .66));
  for (const [x, z] of CG.anchors.chord) out.push(add(x, z, CG.chordTree.h / FT, CG.chordTree.spread / FT / .66));
  for (const [x, z] of CG.anchors.hedge) out.push(add(x, z, CG.hedgeTree.h / FT, CG.hedgeTree.spread / FT / .66));
  for (const [x, z] of CG.anchors.margins) out.push(add(x, z, 13 + Math.abs(Math.sin(x * 7 + z)) * 5, 16));
  return out;
}

const COUNTRYSIDE_GLIDE = {
  name: 'Countryside Glide', par: 4, wl: -50,
  tee: cgP(...CG.tee), basket: cgP(...CG.basket), line: CG.anchors.road, center: cgP(0, 380),
  bounds: [-90, 90, -270, 40], fw: (CG.roadW / 2 + CG.shoulder) / FT, greenR: 9, noDress: true, mowK: .8,
  obAt: cgOB, basketLift: CG.basketLift, traps: [], beams: [], falls: [],
  tip: 'Par 4. Follow the farm drive to the wishing well by the farmhouse.',
  hf(x, z) { // gentle rolling farmland; the drive and the green sit almost flat
    const d = polyInfo(x, z, CG.anchors.road).d;
    let h = 4 + .65 * Math.sin(x * .023) + .55 * Math.sin(z * .022) + .22 * fbm3(x * .04, 31, z * .04, 3);
    h += sst(60, 160, d) * 6 * fbm3(x * .01, 7, z * .01, 2);
    return h;
  },
  fog: ['#cfe0ea', .0015], fogSun: '#fff0cf', sunCol: '#fff2d8',
  pal: { moss: .1 }, tint: { ground: [1.08, 1.12, .88], water: '#2a5a55', sky: '#f4f8ff' },
  forest: { n: 0, kind: 'round', palette: ['#4a7a2e'] },
  props(Hd) {
    obs.push(...cgColliders());
    const trees = cgTrees();
    return cgScenery(Hd, trees);
  }
};

/* ---------- farm art: geometry anchors unchanged ---------- */
function cgScenery(Hd, trees) {
 const g=new THREE.Group();let seed=731;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const M=(color,map)=>new THREE.MeshStandardMaterial({color:C(color),map:map||null,roughness:.88});
 function tex(kind){const cv=document.createElement('canvas');cv.width=cv.height=512;const a=cv.getContext('2d');a.fillStyle=kind==='road'?'#a18b70':kind==='barn'?'#9b4534':kind==='roof'?'#55524c':'#b6ad98';a.fillRect(0,0,512,512);
 for(let i=0;i<24000;i++){const x=rand()*512,y=rand()*512;a.fillStyle=rand()<.5?'rgba(30,22,12,.09)':'rgba(255,245,218,.12)';a.fillRect(x,y,kind==='road'?1+rand()*5:1+rand()*2,kind==='road'?1+rand()*3:3+rand()*38);}
 if(kind!=='road')for(let x=0;x<512;x+=32){a.fillStyle='rgba(30,20,12,.32)';a.fillRect(x,0,2,512);a.fillStyle='rgba(255,255,230,.15)';a.fillRect(x+2,0,2,512);}
 const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;}
 const dirt=M('#ffffff',tex('road')),red=M('#ffffff',tex('barn')),roof=M('#ffffff',tex('roof')),wood=M('#ffffff',tex('wood')),cream=M('#e9e1d0'),dark=M('#292a27'),glass=new THREE.MeshStandardMaterial({color:C('#526b75'),roughness:.24,metalness:.25});
 function put(geo,m,x,y,z,ry=0){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.y=ry;o.castShadow=o.receiveShadow=true;g.add(o);return o;}
 const box=(x,y,z,w,h,d,m)=>put(new THREE.BoxGeometry(w,h,d),m,x,y,z);
 const cv=new THREE.CatmullRomCurve3(CG.anchors.road.map(([x,z])=>new THREE.Vector3(x,0,z)),false,'centripetal'),pts=cv.getPoints(450);
 function strip(lo,hi,m,lift){const v=[],uv=[],idx=[];let dist=0;pts.forEach((p,i)=>{if(i)dist+=p.distanceTo(pts[i-1]);const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz)||1;for(const s of [lo,hi]){const x=p.x+dz/L*s,z=p.z-dx/L*s;v.push(x,hAt(x,z)+lift,z);uv.push(s/3,dist/3);}if(i){const k=(i-1)*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}});const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();m.side=THREE.DoubleSide;const o=put(geo,m,0,0,0);o.castShadow=false;}
 const hw=CG.roadW/2/FT;strip(-hw,hw,dirt,.065);const rut=M('#8a7760',dirt.map);strip(-1.55,-.85,rut,.085);strip(.85,1.55,rut,.085);
 // detailed crop: alpha-cutout petal and seed textures, crossed leaf silhouettes, instanced plants
 function flowerTex(leaf){const cv=document.createElement('canvas');cv.width=cv.height=256;const a=cv.getContext('2d');if(leaf){a.translate(128,128);a.beginPath();a.moveTo(-120,0);a.bezierCurveTo(-45,-110,65,-95,120,0);a.bezierCurveTo(65,95,-45,110,-120,0);const gr=a.createLinearGradient(0,-90,0,90);gr.addColorStop(0,'#789443');gr.addColorStop(.5,'#41652a');gr.addColorStop(1,'#25491e');a.fillStyle=gr;a.fill();a.strokeStyle='#a0ae68';a.lineWidth=2;a.beginPath();a.moveTo(-120,0);a.lineTo(115,0);a.stroke();for(let i=-80;i<90;i+=20){a.beginPath();a.moveTo(i,0);a.lineTo(i+25,-45);a.moveTo(i,0);a.lineTo(i+25,45);a.stroke();}}else{a.translate(128,128);for(let j=0;j<2;j++)for(let i=0;i<30;i++){a.save();a.rotate(i*Math.PI/15+j*.1);const gr=a.createLinearGradient(0,35,0,123);gr.addColorStop(0,'#bd7210');gr.addColorStop(.45,'#f0b62b');gr.addColorStop(1,'#ffe36a');a.fillStyle=gr;a.beginPath();a.moveTo(-8,40);a.bezierCurveTo(-21,76,-12,112,0,122-j*15);a.bezierCurveTo(13,112,20,76,8,40);a.fill();a.restore();}a.fillStyle='#50351e';a.beginPath();a.arc(0,0,48,0,7);a.fill();for(let i=0;i<1700;i++){const ang=i*2.39996,r=47*Math.sqrt(i/1700);a.fillStyle=['#926437','#38281a','#c09a53','#624225'][i%4];a.beginPath();a.ellipse(Math.cos(ang)*r,Math.sin(ang)*r,1.7,.8,ang,0,7);a.fill();}}const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;return t;}
 const F=CG.anchors.field,plants=[];for(let x=F[0]+.4;x<F[1];x+=.85)for(let z=F[2]+.4;z<F[3];z+=.95)plants.push([x+(rand()-.5)*.32,z+(rand()-.5)*.32,1.35+rand()*.65]);
 const alpha=(map)=>new THREE.MeshStandardMaterial({map,side:THREE.DoubleSide,alphaTest:.45,roughness:.85});
 const heads=new THREE.InstancedMesh(new THREE.PlaneGeometry(.47,.47),alpha(flowerTex(false)),plants.length),leaves=new THREE.InstancedMesh(new THREE.PlaneGeometry(.6,.32),alpha(flowerTex(true)),plants.length*3),stems=new THREE.InstancedMesh(new THREE.CylinderGeometry(.018,.027,1,5).translate(0,.5,0),M('#527139'),plants.length);
 const dummy=new THREE.Object3D();function inst(o,i,x,y,z,sx,sy,sz,rx,ry,rz){dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix);}
 plants.forEach(([x,z,h],i)=>{const y=hAt(x,z),yaw=.7+(rand()-.5)*.9;inst(stems,i,x,y,z,1,h,1,0,0,0);inst(heads,i,x,y+h,z,1,1,1,-.35+rand()*.3,yaw,rand()*.5);for(let j=0;j<3;j++){const a=yaw+j*2.4;inst(leaves,i*3+j,x+Math.cos(a)*.21,y+h*(.32+j*.19),z+Math.sin(a)*.21,1,1,1,-.55,a,.25);}});g.add(stems,heads,leaves);
 // buildings fit inside original collision volumes
 function building(anchor,dim,wall,barn){const [x,z]=anchor,y=hAt(x,z),w=dim.w/FT,d=dim.l/FT,h=dim.h/FT,wh=h*.68,rh=h-wh;
 box(x,y+wh/2,z,w,wh,d,wall);
 const shape=new THREE.Shape();shape.moveTo(-w/2,0);shape.lineTo(0,rh);shape.lineTo(w/2,0);shape.closePath();const geo=new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false});geo.translate(0,0,-d/2);put(geo,wall,x,y+wh,z);
 const slope=Math.hypot(w/2,rh);for(const s of [-1,1]){const o=box(x+s*w/4,y+wh+rh/2,z,slope,.14,d,roof);o.rotation.z=-s*Math.atan2(rh,w/2);}
 for(const s of [-1,1]){box(x+s*(w/2-.08),y+wh/2,z,.18,wh,d,cream);}
 if(barn){const zz=z+d/2+.015;box(x,y+wh*.35,zz,w*.36,wh*.7,.035,dark);for(const s of [-1,1]){box(x+s*w*.29,y+wh*.35,zz,w*.18,wh*.7,.05,red);box(x+s*w*.29,y+wh*.35,zz+.035,w*.18,.13,.04,cream);}}
 else{for(const s of [-1,1])for(const f of [-.3,.3]){box(x+w*f,y+wh*.58,z+s*(d/2+.025),w*.17,wh*.28,.05,cream);box(x+w*f,y+wh*.58,z+s*(d/2+.06),w*.13,wh*.23,.05,glass);}box(x,y+wh*.22,z+d/2+.04,w*.15,wh*.44,.08,wood);}
 }
 building(CG.anchors.barn,CG.barn,red,true);building(CG.anchors.house,CG.house,cream,false);
 // tractor and pickup: rounded tires, hubs, glass, grille and bodywork
 function vehicle(anchor,dim,tractor){const [x,z]=anchor,y=hAt(x,z),w=dim.w/FT,l=dim.l/FT,h=dim.h/FT,paint=M(tractor?'#a23927':'#526e79');box(x,y+h*.28,z,w*.72,h*.23,l*.95,dark);box(x,y+h*.45,z-l*.22,w*.64,h*.27,l*.48,paint);box(x,y+h*.69,z+l*.18,w*.58,h*.38,l*.36,glass);box(x,y+h*.91,z+l*.18,w*.66,h*.06,l*.4,paint);
 for(const s of [-1,1])for(const end of [-1,1]){const r=tractor?(end===1?h*.32:h*.19):h*.23,xx=x+s*(w/2-r*.22),zz=z+end*l*.29;put(new THREE.TorusGeometry(r*.76,r*.24,9,28).rotateY(Math.PI/2),dark,xx,y+r,zz);put(new THREE.CylinderGeometry(r*.57,r*.57,r*.35,20).rotateZ(Math.PI/2),paint,xx,y+r,zz);for(let k=0;k<18;k++){const a=k*Math.PI/9;const o=box(xx,y+r+Math.cos(a)*r*.95,zz+Math.sin(a)*r*.95,r*.36,r*.09,r*.17,dark);o.rotation.x=a;}}
 for(let i=0;i<7;i++)box(x,y+h*(.33+i*.027),z-l*.47,w*.5,.035,.035,dark);}
 vehicle(CG.anchors.tractor,CG.tractor,true);vehicle(CG.anchors.pickup,CG.pickup,false);
 // weathered fence following ground
 const A=CG.anchors.fence;function fence(x0,z0,x1,z1){const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/2.5);for(let i=0;i<=n;i++){const t=i/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,y=hAt(x,z);box(x,y+.67,z,.15,1.34,.15,wood);if(i<n){const xx=x0+(x1-x0)*(i+1)/n,zz=z0+(z1-z0)*(i+1)/n;for(const h of [.48,1.08]){const a=new THREE.Vector3(x,y+h,z),b=new THREE.Vector3(xx,hAt(xx,zz)+h,zz),o=box((x+xx)/2,(a.y+b.y)/2,(z+zz)/2,.1,.12,a.distanceTo(b),wood);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),b.sub(a).normalize());}}}}
 fence(A.x,A.z0,A.x,A.z1);fence(A.x,A.z0,A.east,A.z0);
 // irregular layered tree crowns, branches and bark, retaining original tree anchors
 const foliage=[M('#405e2e'),M('#58783a'),M('#6e8945'),M('#354e28')];for(const T of trees){const h=T.sc,r=T.rx*.33;put(new THREE.CylinderGeometry(h*.025,h*.05,h*.65,9),wood,T.x,T.y+h*.325,T.z);for(let i=0;i<15;i++){const a=rand()*6.283,rr=Math.sqrt(rand())*r*.66,yy=T.y+h*(.54+rand()*.23),rad=r*(.28+rand()*.18);const o=put(new THREE.IcosahedronGeometry(rad,2),foliage[i%4],T.x+Math.cos(a)*rr,yy,T.z+Math.sin(a)*rr);o.scale.set(1,.75+rand()*.4,1);}}
 // well with individually laid stones, roof and timber posts
 {const [x,z]=CG.anchors.well,y=hAt(x,z),W=CG.well,s=1/FT;const stone=[M('#918a78'),M('#aaa18f'),M('#77776b')];for(let row=0;row<4;row++)for(let i=0;i<18;i++){const a=(i+row*.5)*Math.PI/9;const o=box(x+Math.cos(a)*W.r*s*.87,y+(row+.5)*W.wallH*s/4,z+Math.sin(a)*W.r*s*.87,.25,W.wallH*s/4-.012,.24,stone[(i+row)%3]);o.rotation.y=-a;}for(const side of [-1,1])box(x+side*W.r*s*.85,y+W.roofY*s/2,z,.12,W.roofY*s,.12,wood);for(const side of [-1,1]){const o=box(x+side*W.roofW*s*.24,y+W.roofY*s,z,W.roofW*s*.54,.10,W.roofW*s*.8,roof);o.rotation.z=-side*.24;}}
 // cattle silhouettes, articulated bodies rather than blocks
 for(const [xf,yf] of [[90,120],[140,230],[70,300]]){const [x,z]=cgP(xf,yf),y=hAt(x,z),hide=M('#eee6d8'),patch=M('#40352e');const body=put(new THREE.SphereGeometry(1,16,10),hide,x,y+1,z);body.scale.set(.43,.55,.95);const head=put(new THREE.SphereGeometry(.32,12,8),patch,x,y+1.1,z-.95);head.scale.set(.85,1,1.25);for(const sx of [-1,1])for(const sz of [-1,1])box(x+sx*.28,y+.42,z+sz*.55,.13,.84,.15,patch);}
 return g;
}
