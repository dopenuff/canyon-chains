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
  name: 'Toy Room', par: 2,
  tip: 'The same hole at toy size: from the edge of the dresser down onto the helipad rug. Land on the rug or re-tee.',
  hf: toyHeight, wl: -60, island: [-4, -127, 34, .3], bounds: [-322, 322, -422, 212], center: [0, -100],
  fog: ['#e6cfb0', .0006], fogSun: '#ffe2b0', sunCol: '#ffe0b8',
  pal: { moss: 0 }, tint: { rock: [1.2, 1, .85], ground: [1.45, 1.3, 1.12], dry: 1, water: '#000000' },
  forest: { n: 0, palette: ['#ffffff'] }, noDress: true, toyRoom: true, falls: [], beams: []
});
// Lazy, shared resources. The menu can build this hole twice before its downloads finish.
const playroomAssets = new Map();
function toyRoom(Hd) {
  const g = new THREE.Group(), solids = [];
  const base = 'a/playroom/';
  function cached(key, create) {
    if (!playroomAssets.has(key)) playroomAssets.set(key, create());
    return playroomAssets.get(key);
  }
  function texture(file, repeats) {
    return cached(file, () => {
      const map = tex(base + file, true);
      map.repeat.setScalar(repeats);
      return map;
    });
  }
  const M = (color, opts) => new THREE.MeshStandardMaterial({color:C(color), roughness:.83, ...opts});
  function mesh(geo, mat, x, y, z, angle = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x,y,z); m.rotation.y = angle;
    m.receiveShadow = true;
    g.add(m);
    return m;
  }
  function model(name, w,h,d, x,y,z, angle = 0, paint) {
    const key = name + '.glb';
    cached(key, () => gltfLoader.loadAsync(base + key).then(({scene}) => {
      const bounds = new THREE.Box3().setFromObject(scene);
      const pivot = bounds.getCenter(new THREE.Vector3());
      pivot.y = bounds.min.y;
      scene.position.sub(pivot);
      scene.traverse(o => {
        if (o.isMesh) o.castShadow = o.receiveShadow = true;
      });
      return {scene, size:bounds.getSize(new THREE.Vector3())};
    }).catch(err => {
      playroomAssets.delete(key);
      console.warn(key, err);
    })).then(asset => {
      if (!asset || !g.parent) return;
      const root = new THREE.Group(), copy = asset.scene.clone();
      if (paint) copy.traverse(o => { if (o.isMesh) o.material = paint; });
      root.add(copy);
      root.scale.set(w,h,d).divide(asset.size);
      root.position.set(x,y,z);
      root.rotation.y = angle;
      g.add(root);
    });
  }
  // buildTerrain has already populated TG. Only hide its outdoor rock shader.
  world.children.find(o => o.material === landMat).visible = false;
  SUN_DIR.set(.29,.79,-1).normalize();
  fogUniforms.uSunDir.value.copy(SUN_DIR);
  sun.intensity = 1.85;
  hemi.intensity = 1.05;
  hemi.groundColor.copy(C('#d9ad86'));
  // Bake window panes and contact shading into one static carpet vertex grid.
  const floor = new THREE.PlaneGeometry(654,644,116,116);
  floor.rotateX(-Math.PI/2); floor.translate(0,0,-105);
  const pos = floor.attributes.position, colors = [];
  const fade = t => THREE.MathUtils.smoothstep(t,0,1);
  const contacts = [];
  function contact(x,z,w,d) { contacts.push([x,z,w,d]); }
  const carpet = texture('carpet.jpg',5);
  mesh(floor,M('#fff7ef',{map:carpet,vertexColors:true}),0,0,0);
  const walnut = M('#c58f65',{map:texture('walnut.jpg',2),roughness:.72});
  const ivory = M('#fff2d9');
  const trim = (w,h,d,x,y,z,m=ivory) => mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z);
  for (const [x,z,angle] of [[0,-426,0],[0,216,Math.PI],[-326,-105,Math.PI/2],[326,-105,-Math.PI/2]]) {
    const plaster = new THREE.PlaneGeometry(660,420,32,24);
    const points = plaster.attributes.position, shade = [];
    for (let i=0; i<points.count; i++) {
      const u = points.getX(i), v = points.getY(i);
      const edge = Math.min(330-Math.abs(u),210-Math.abs(v));
      const light = .38+.48*fade(edge/55)+(z === -426 ?
        .48*Math.exp(-(((u-86)/165)**2+((v-20)/140)**2)) : 0);
      shade.push(light,light,light);
    }
    plaster.setAttribute('color',new THREE.Float32BufferAttribute(shade,3));
    mesh(plaster,M('#8099aa',{vertexColors:true}),x,210,z,angle);
    for (const [y,h,d] of [[9,18,5],[19,3,7],[413,14,12]]) {
      trim(660,h,d,x,y,z).rotation.y = angle;
    }
  }
  mesh(new THREE.PlaneGeometry(660,650),ivory,0,420,-105).rotation.x = Math.PI/2;
  mesh(new THREE.PlaneGeometry(230,150),new THREE.MeshBasicMaterial({color:new THREE.Color(3,2.65,2),fog:false}),86,230,-425);
  for (const x of [-30,86,202]) trim(6,162,10,x,230,-421);
  for (const y of [154,230,306]) trim(238,6,10,86,y,-421);
  trim(260,6,26,86,149,-415,walnut);
  const fabric = M('#405979',{side:THREE.DoubleSide,map:carpet});
  for (const x of [-55,227]) {
    const curtain = new THREE.PlaneGeometry(74,268,64,8), p = curtain.attributes.position;
    for (let i=0;i<p.count;i++) {
      const u = p.getX(i), v = p.getY(i);
      p.setXYZ(i,u*(1-v*.001),v+Math.cos(u*.5),7*Math.sin(u*.5)+.018*v);
    }
    curtain.computeVertexNormals();
    mesh(curtain,fabric,x,190,-399);
  }
  // Collision records retain the original order and dimensions.
  model('drawer_cabinet',92,118,48,0,0,127.6,Math.PI);
  trim(94,2,47.6,0,119,127.6,walnut);
  contact(0,128,55,34);
  model('GothicBed_01',146,100,268,-195,0,-172);
  contact(-195,-170,85,145);
  solids.push({c:[-195,20,-170],h:[73,20,133]}, {c:[-195,48,-170],h:[70,8,129]}, {c:[-195,70,-302],h:[75,30,4]});
  // star helipad rug
  { const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d'), c = 256;
    x.fillStyle = '#2f4a22'; x.beginPath(); x.arc(c, c, 254, 0, 6.3); x.fill();
    for (let i = 0; i < 48; i++) { x.fillStyle = i % 2 ? '#1d1d1d' : '#f0c22c'; x.beginPath(); x.arc(c, c, 252, i / 48 * 6.283, (i + 1) / 48 * 6.283); x.arc(c, c, 228, (i + 1) / 48 * 6.283, i / 48 * 6.283, true); x.fill(); }
    x.strokeStyle = '#f0c22c'; x.lineWidth = 16; x.beginPath(); x.arc(c, c, 178, 0, 6.3); x.stroke();
    x.fillStyle = '#f4f1e8'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 58 : 150; x.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } x.closePath(); x.fill();
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    const rug = new THREE.Mesh(new THREE.CircleGeometry(34, 64), new THREE.MeshStandardMaterial({ map: t, bumpMap: carpet, bumpScale: .08, roughness: .95 })); rug.rotation.x = -Math.PI / 2; rug.position.set(-4, .66, -127); rug.receiveShadow = true; g.add(rug); }
  const olive = M('#58643d',{roughness:.48});
  const steel = M('#364147',{roughness:.52,metalness:.28});
  const ochre = M('#b48742',{roughness:.68});
  for (const a of [-2.3,-.75,.9]) {
    const x = -4+Math.cos(a)*55, z = -127+Math.sin(a)*55;
    model('wood-structure-high',12,35,12,x,0,z,0,walnut);
    model('weapon-turret',12,9,12,x,35,z,-a,steel);
    contact(x,z,9,9);
    solids.push({c:[x,22,z],h:[6,22,6]});
  }
  for (const [x,z,angle] of [[70,-60,.6],[-70,-40,-.4],[95,-150,1.4],[40,20,.2]]) {
    model('truck-green',14,10,22,x,0,z,angle+Math.PI/2);
    model('weapon-turret',9,6,11,x,9,z,angle+Math.PI/2,olive);
    contact(x,z,14,10);
    solids.push({c:[x,5,z],h:[11,4,7]});
  }
  for (const [x,z,s] of [[-60,60,16],[-42,70,12],[110,40,18],[125,55,13],[60,-205,14],[-80,-210,12]]) {
    model('crate-medium',s,s,s,x,0,z,x*.01,ochre);
    contact(x,z,s*.8,s*.8);
    solids.push({c:[x,s/2,z],h:[s/2,s/2,s/2]});
  }
  // Place twelve dark leather patches along the vertices of an icosahedron.
  const ball = new THREE.SphereGeometry(22,64,40), bp = ball.attributes.position;
  const poles = new THREE.IcosahedronGeometry(1).attributes.position, panels = [];
  const v = new THREE.Vector3(), axis = new THREE.Vector3();
  for (let i=0;i<bp.count;i++) {
    v.fromBufferAttribute(bp,i).normalize();
    let nearest = 0;
    for (let j=0;j<poles.count;j++) nearest = Math.max(nearest,v.dot(axis.fromBufferAttribute(poles,j)));
    const shade = nearest>.932 ? .025 : .87;
    panels.push(shade,shade,shade);
  }
  ball.setAttribute('color',new THREE.Float32BufferAttribute(panels,3));
  mesh(ball,M('#fff5de',{vertexColors:true}),-110,22,-10).castShadow = true;
  contact(-110,-10,19,19);
  solids.push({c:[-110,22,-10],h:[18,18,18]});
  model('crate-medium',70,50,50,260,0,-330,0,olive);
  contact(260,-330,44,34);
  solids.push({c:[260,25,-330],h:[35,25,25]});
  model('SchoolDesk_01',120,110,80,258,0,-180,-Math.PI/2);
  model('SchoolChair_01',61,119,62,189,0,-161,1.9);
  contact(258,-180,54,72); contact(189,-161,38,39);
  for (const side of [-1,1]) {
    for (let i=0;i<5;i++) {
      const x = -4+side*(44+i*3), z = -120+i*7;
      model('soldier',5,7,2.6,x,0,z,-side*.65,olive);
      contact(x,z,3,2);
    }
  }
  for (let i=0;i<pos.count;i++) {
    const x = pos.getX(i), z = pos.getZ(i), u = x+.29*(z+426)-86, v = .79*(z+426)-230;
    const panes = fade((115-Math.abs(u))/10)*fade((75-Math.abs(v))/10)
      *fade((Math.abs(u)-1)/6)*fade((Math.abs(v)-1)/6);
    let ao = .58+.42*fade(Math.min(326-Math.abs(x),321-Math.abs(z+105))/38);
    for (const [cx,cz,w,d] of contacts) {
      const r = ((x-cx)/w)**2+((z-cz)/d)**2;
      ao *= .32+.68*fade(r/1.55);
    }
    colors.push(ao*(.48+1.35*panes),ao*(.54+1.09*panes),ao*(.65+.72*panes));
  }
  floor.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  obs.push(...solids);
  return g;
}
