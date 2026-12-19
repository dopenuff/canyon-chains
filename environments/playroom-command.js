/* Toy Room (Playroom Command): fantasy twin of Horseshoe Island. Owner: ChatGPT (art). Keep the dresser tee, rug island size/position and par (gameplay). */
/* Toy Room: the fantasy twin of Horseshoe Island. You are toy-sized, standing on the edge of the dresser;
   the island is the star helipad rug on the floor below. Same par, distance and drop. Miss the rug = re-tee. */
function toyHeight(x, z) {
  const n = fbm3(x * .2, 1, z * .2, 2) * .05;
  let h = n;
  if (Math.hypot(x + 4, z + 127) < 34) h = .6;                                        // the helipad rug
  if (Math.abs(x) < 45 && z > 103.8 && z < 150) h = 120;                               // dresser
  if (x > -265 && x < -125 && z > -300 && z < -40) h = 55;                             // bed
  return h;
}
const TOY = Object.assign({}, HS_BASE, {
  name: 'Playroom Command', par: 2,
  tip: 'The same hole at toy size: from the edge of the dresser down onto the helipad rug. Land on the rug or re-tee.',
  hf: toyHeight, wl: -60, island: [-4, -127, 34, .3], bounds: [-322, 322, -422, 212], center: [0, -100],
  fog: ['#e6cfb0', .0006], fogSun: '#ffe2b0', sunCol: '#ffe0b8',
  pal: { moss: 0 }, tint: { rock: [1.2, 1, .85], ground: [1.45, 1.3, 1.12], dry: 1, water: '#000000' },
  forest: { n: 0, palette: ['#ffffff'] }, noDress: true, toyRoom: true, falls: [], beams: []
});
function toyRoom(Hd) {
  const g = new THREE.Group(), solids = [];
  const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: C(c), roughness: .7 }, o || {}));
  const box = (w, h, d, x, y, z, m, solid, ry) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); if (ry) b.rotation.y = ry; b.castShadow = b.receiveShadow = true; g.add(b); if (solid) solids.push({ c: [x, y, z], h: [w / 2, h / 2, d / 2] }); return b; };
  const cyl = (r0, r1, h, x, y, z, m, seg) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg || 12), m); c.position.set(x, y, z); c.castShadow = c.receiveShadow = true; g.add(c); return c; };
  // room shell (does not cast shadows, so the window light still reaches the floor)
  const wallM = M('#7f8ea6', { roughness: .9 }), ceilM = M('#efe6d8', { roughness: .95 });
  for (const [w, h, x, y, z, ry] of [[660, 420, 0, 210, -426, 0], [660, 420, 0, 210, 216, Math.PI], [650, 420, -326, 210, -105, Math.PI / 2], [650, 420, 326, 210, -105, -Math.PI / 2]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallM); p.position.set(x, y, z); p.rotation.y = ry; p.receiveShadow = true; g.add(p);
  }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(660, 650), ceilM); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 420, -105); g.add(ceil);
  // window with warm light, curtains
  const win = new THREE.Mesh(new THREE.PlaneGeometry(230, 150), new THREE.MeshBasicMaterial({ color: C('#ffe2a8'), fog: false })); win.position.set(40, 230, -425); g.add(win);
  const frameM = M('#f4efe6');
  box(240, 8, 6, 40, 151, -423, frameM); box(240, 8, 6, 40, 309, -423, frameM); box(8, 160, 6, -76, 230, -423, frameM); box(8, 160, 6, 156, 230, -423, frameM); box(6, 150, 5, 40, 230, -422, frameM); box(230, 6, 5, 40, 230, -422, frameM);
  const curM = M('#2f4f86', { side: THREE.DoubleSide });
  for (const cx of [-110, 190]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(60, 220), curM); c.position.set(cx, 215, -420); g.add(c); }
  // Soft textile floor, strictly below the playable rug.
  const carpetTex=canvasTex(256,256,(ctx,w,h)=>{ctx.fillStyle='#a58c72';ctx.fillRect(0,0,w,h);for(let i=0;i<14000;i++){const x=(i*73.137)%w,y=(i*39.731)%h;ctx.fillStyle=i%2?'rgba(62,43,30,.23)':'rgba(244,225,196,.25)';ctx.fillRect(x,y,1.5,2.5);}});
  carpetTex.wrapS=carpetTex.wrapT=THREE.RepeatWrapping;carpetTex.repeat.set(45,45);
  const carpet=new THREE.Mesh(new THREE.PlaneGeometry(650,640),M('#d5c1a9',{map:carpetTex,roughness:1}));carpet.rotation.x=-Math.PI/2;carpet.position.set(0,.09,-105);carpet.receiveShadow=true;g.add(carpet);
  for(const z of [-424,214])box(650,5,2,0,2.5,z,M('#e8ddcb'));
  for(const x of [-324,324])box(2,5,640,x,2.5,-105,M('#e8ddcb'));
  // dresser you stand on, with a helmet and binoculars on top
  const woodTex = canvasTex(512,512,(ctx,w,h)=>{
  ctx.fillStyle='#98603a';ctx.fillRect(0,0,w,h);
  for(let i=0;i<850;i++){const y=(i*73.17)%h;ctx.strokeStyle=i%3?'rgba(48,22,8,.13)':'rgba(255,203,142,.18)';ctx.lineWidth=.5+i%3;ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(160,y+Math.sin(i)*12,340,y-Math.cos(i)*9,w,y);ctx.stroke();}
});woodTex.wrapS=woodTex.wrapT=THREE.RepeatWrapping;
const wood = M('#c38c62', { map:woodTex, roughness: .55 }), woodD = M('#98613d', { map:woodTex, roughness: .6 });
  box(92, 120, 48, 0, 60, 127.6, wood); box(96, 3, 52, 0, 120.4, 127.6, woodD);
  for (const y of [25, 60, 95]) { box(84, 28, 1, 0, y, 103.2, woodD); cyl(1.5, 1.5, 2, -20, y, 102.5, M('#d9b25a', { metalness: .8, roughness: .3 })).rotation.x = Math.PI / 2; }
  const helm = new THREE.Mesh(new THREE.SphereGeometry(9, 20, 12, 0, 6.3, 0, Math.PI / 2), M('#4d5a2e')); helm.position.set(-26, 121.9, 116); helm.castShadow = true; g.add(helm);
  for (const dx of [-3.2, 3.2]) cyl(2.6, 2.6, 9, 30 + dx, 124.5, 114, M('#1c1c1e', { roughness: .4 })).rotation.x = Math.PI / 2;
  // bed
  box(146, 40, 266, -195, 20, -170, wood, true); box(140, 16, 258, -195, 48, -170, M('#3a5a8c'), true);
  box(100, 14, 40, -195, 62, -278, M('#f1ede4')); box(150, 60, 8, -195, 70, -302, wood, true);
  // Quilt stitching and pillow trim: visual details within existing bed footprint.
  const quilt=M('#718bad'), seam=M('#b6c6d5');
  for(let i=0;i<7;i++)for(let j=0;j<12;j++){if((i+j)%3===0)box(18,.18,19,-255+i*20,56.15,-281+j*20,quilt);}
  for(let i=0;i<6;i++)box(.35,.22,240,-245+i*20,56.3,-165,seam);
  for(let j=0;j<11;j++)box(136,.22,.35,-195,56.3,-265+j*20,seam);
  // Bookshelf and ordinary bedroom storage, outside the throwing corridor.
  box(85,150,26,-260,75,-407,wood);
  for(let j=0;j<4;j++){box(80,3,30,-260,8+j*36,-389,woodD);for(let i=0;i<9;i++){const h=17+(i*7+j*3)%13;box(6,h,15,-295+i*8,10+j*36+h/2,-388,M(['#8d493b','#45677d','#c9a75a','#59745a'][ (i+j)%4]));}}
  // star helipad rug
  { const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d'), c = 256;
    x.fillStyle = '#2f4a22'; x.beginPath(); x.arc(c, c, 254, 0, 6.3); x.fill();
    for (let i = 0; i < 48; i++) { x.fillStyle = i % 2 ? '#1d1d1d' : '#f0c22c'; x.beginPath(); x.arc(c, c, 252, i / 48 * 6.283, (i + 1) / 48 * 6.283); x.arc(c, c, 228, (i + 1) / 48 * 6.283, i / 48 * 6.283, true); x.fill(); }
    x.strokeStyle = '#f0c22c'; x.lineWidth = 16; x.beginPath(); x.arc(c, c, 178, 0, 6.3); x.stroke();
    x.fillStyle = '#f4f1e8'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 58 : 150; x.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } x.closePath(); x.fill();
    for(let i=0;i<18000;i++){const px=(i*73.137)%512,py=(i*39.731)%512;if(Math.hypot(px-256,py-256)<251){x.fillStyle=i%2?'rgba(0,0,0,.12)':'rgba(255,255,255,.13)';x.fillRect(px,py,1,2);}}
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    const rug = new THREE.Mesh(new THREE.CircleGeometry(34, 64), new THREE.MeshStandardMaterial({ map: t, roughness: .95 })); rug.rotation.x = -Math.PI / 2; rug.position.set(-4, .66, -127); rug.receiveShadow = true; g.add(rug); }
  // sandbags around the pad
  const bagM = M('#c7a26a', { roughness: .95 });
  for (let i = 0; i < 30; i++) { const a = -2.6 + i * .085 + (i > 14 ? 1.4 : 0), r = 42; box(7, 3.4, 4, -4 + Math.cos(a) * r, 1.7 + (i % 2) * 3.2, -127 + Math.sin(a) * r, bagM, false, -a); }
  // watchtowers with lamps
  const lampM = new THREE.MeshStandardMaterial({ color: C('#ffd27a'), emissive: C('#ffb84a'), emissiveIntensity: 2.2 });
  for (const a of [-2.3, -.75, .9]) {
    const tx = -4 + Math.cos(a) * 55, tz = -127 + Math.sin(a) * 55;
    for (const [lx, lz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) cyl(.7, .9, 36, tx + lx, 18, tz + lz, woodD, 6);
    box(12, 1.5, 12, tx, 36, tz, wood); box(9, 6, 9, tx, 40, tz, M('#8a5a32')); const l = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 8), lampM); l.position.set(tx, 44.5, tz); g.add(l);
    solids.push({ c: [tx, 22, tz], h: [6, 22, 6] });
  }
  // flags
  for (const [fx, fz] of [[-30, -170], [25, -172]]) { cyl(.5, .5, 40, fx, 20, fz, M('#9a9a9a', { metalness: .6 })); const f = new THREE.Mesh(new THREE.PlaneGeometry(10, 6), M('#d62a1e', { side: THREE.DoubleSide })); f.position.set(fx + 5, 37, fz); g.add(f); }
  // tanks and jeeps
  const tankM = M('#4c5b2c', { roughness: .6 });
  for (const [tx, tz, ry] of [[70, -60, .6], [-70, -40, -.4], [95, -150, 1.4], [40, 20, .2]]) {
    const b = box(22, 8, 14, tx, 5, tz, tankM, true, ry);
    const tread=M('#292d24');for(const side of [-1,1]){const ox=Math.sin(ry)*side*6.2,oz=Math.cos(ry)*side*6.2;box(21,5,2,tx+ox,3,tz+oz,tread,false,ry);for(let k=-2;k<=2;k++){const wheel=cyl(2,2,1.2,tx+ox+Math.cos(ry)*k*3.7,3,tz+oz-Math.sin(ry)*k*3.7,tankM,12);wheel.rotation.set(Math.PI/2,0,-ry);}} const t = box(11, 6, 9, tx, 12, tz, tankM, false, ry);
    const gun = cyl(.9, .9, 16, tx + Math.cos(-ry) * 9, 12.5, tz + Math.sin(-ry) * 9, tankM, 8); gun.rotation.z = Math.PI / 2; gun.rotation.y = ry;
  }
  // crates and toy blocks
  const crateM = M('#8b6a3c', { roughness: .85 });
  for (const [cx, cz, sz] of [[-60, 60, 16], [-42, 70, 12], [110, 40, 18], [125, 55, 13], [60, -205, 14], [-80, -210, 12]]) box(sz, sz, sz, cx, sz / 2, cz, crateM, true, cx * .01);
  const bc = ['#e8402c', '#2f7fe0', '#f2c230', '#3cb04a', '#e85fb0'];
  for (let i = 0; i < 16; i++) { const bx = -150 + (i % 8) * 9 + (i > 7 ? 4 : 0), bz = 40 + Math.floor(i / 8) * 10, y = i > 12 ? 10.5 : 3.5; box(7, 7, 7, bx, y, bz, M(bc[i % bc.length], { roughness: .4 }), false, i * .3); }
  // soccer ball and toy box
  { const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(22, 1), M('#f4f4f0', { roughness: .5, flatShading: true })); ball.position.set(-110, 22, -10); ball.castShadow = true; g.add(ball); solids.push({ c: [-110, 22, -10], h: [18, 18, 18] }); }
  box(70, 50, 50, 260, 25, -330, M('#2a63c9', { roughness: .4 }), true);
  // army men
  const manM = M('#5c7a2e', { roughness: .6 });
  for (let i = 0; i < 46; i++) {
    const a = Math.random() * 6.3, r = 60 + Math.random() * 150, mx = -4 + Math.cos(a) * r, mz = -127 + Math.sin(a) * r;
    if (mz > 95 || Math.abs(mx) > 300) continue;
    box(2.5,.22,1.8,mx,.15,mz,manM);for(const d of [-.43,.43]){box(.55,1.45,.65,mx+d,.9,mz,manM);box(.48,1.2,.55,mx+d*2,2.2,mz,manM,false,.2);}
    box(1.45,1.35,.8,mx,2.05,mz,manM); const hd = new THREE.Mesh(new THREE.SphereGeometry(.55, 8, 6), manM); hd.position.set(mx, 3.05, mz); g.add(hd);
  }
  // Visual-only architectural and toy details.
  const dark=M('#30271d'), brass=M('#b89959',{metalness:.65,roughness:.35});
  const beam=(a,b,w,m)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),v=B.clone().sub(A);const p=A.clone().add(B).multiplyScalar(.5);const mesh=box(w,v.length(),w,p.x,p.y,p.z,m);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return mesh;};
  for(const a of [-2.3,-.75,.9]){
    const tx=-4+Math.cos(a)*55,tz=-127+Math.sin(a)*55;
    for(const side of [-1,1]){
      beam([tx-4,3,tz+side*4],[tx+4,34,tz+side*4],.65,woodD);
      beam([tx+4,3,tz+side*4],[tx-4,34,tz+side*4],.65,woodD);
      beam([tx+side*4,3,tz-4],[tx+side*4,34,tz+4],.65,woodD);
    }
    for(const dx of [-3,3])for(const dz of [-3,3])box(.6,7,.6,tx+dx,44,tz+dz,dark);
    box(9,1,9,tx,48,tz,dark);
  }
  for(const cx of [-110,190])for(let i=0;i<12;i++){
    const fold=cyl(3.3,3.8,218,cx-28+i*5.1,215,-418+Math.sin(i*1.8)*2,curM,10);fold.castShadow=false;
  }
  for(const x of [-38,118])box(4,150,5,x,230,-421,frameM);
  const tentGeo=new THREE.BufferGeometry();
  tentGeo.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,18,22,0,0,0,30,0,0,30,18,22,0,18,22,30,18,22,0,36,0,0,18,22,30,18,22,30,36,0,0,36,0,30],3));tentGeo.computeVertexNormals();
  const tent=new THREE.Mesh(tentGeo,M('#686d4b',{side:THREE.DoubleSide,roughness:1}));tent.position.set(72,.2,-232);tent.castShadow=tent.receiveShadow=true;g.add(tent);
  const heliM=M('#bd3526',{roughness:.36}),glass=M('#263c4a',{metalness:.3,roughness:.2});
  const heli=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),heliM);heli.scale.set(20,10,9);heli.position.set(-155,300,-270);g.add(heli);
  const cockpit=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),glass);cockpit.scale.set(8,7,8);cockpit.position.set(-140,302,-270);g.add(cockpit);
  beam([-170,300,-270],[-202,307,-270],4,heliM);box(2,12,8,-202,309,-270,heliM);
  cyl(1,1,6,-155,312,-270,brass);box(68,.65,3,-155,316,-270,dark,false,.3);box(3,.65,68,-155,316,-270,dark,false,.3);
  // window light pool on the floor
  const pool = new THREE.PointLight(C('#ffc98a'), 1.4, 700, 1.2); pool.position.set(40, 260, -330); g.add(pool);
  obs.push(...solids);
  return g;
}
