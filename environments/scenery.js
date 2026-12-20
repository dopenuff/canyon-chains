/* Rocks, trees, plants, water, waterfalls, basket model, rainbow, crystals. Owner: ChatGPT (art). Tree positions feed collisions, so keep the TREES/TGRID bookkeeping. */
/* ---------- rocks (cave roof) ---------- */
function merge(geo) {
  const pos = geo.attributes.position, map = new Map(), np = [], remap = new Uint32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), k = Math.round(x * 500) + ',' + Math.round(y * 500) + ',' + Math.round(z * 500);
    let j = map.get(k); if (j === undefined) { j = np.length / 3; map.set(k, j); np.push(x, y, z); } remap[i] = j;
  }
  const src = geo.index ? geo.index.array : null, n = src ? src.length : pos.count, idx = new Uint32Array(n);
  for (let i = 0; i < n; i++) idx[i] = remap[src ? src[i] : i];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(np, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
function rockBox(o) {
  const [hx, hy, hz] = o.h, s = v => clamp(Math.round(v * 2 / 1.3), 1, 60);
  const geo = merge(new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2, s(hx), s(hy), s(hz)));
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), wx = o.c[0] + x, wy = o.c[1] + y, wz = o.c[2] + z;
    let dx = x / hx, dy = y / hy, dz = z / hz; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
    let d = clamp(fbm3(wx * .07, wy * .07, wz * .07, 5) * 1.6 - .4, -1.3, .3) * 2.2;
    if (y < -hy + .01) d += -Math.abs(fbm3(wx * .15, 3, wz * .15, 3)) * 2.5; // drips and pockets on the ceiling
    pos.setXYZ(i, x + dx * d, y + dy * d, z + dz * d);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, landMat); m.position.set(...o.c); m.castShadow = m.receiveShadow = true;
  return m;
}

/* ---------- vegetation ---------- */
function canopyGeo(kind) {
  const P = [], N = [], U = [], Cc = [], I = [];
  const cards = kind === 'pine' ? 115 : 95;
  for (let k = 0; k < cards; k++) {
    let cx, cy, cz, sz;
    if (kind === 'pine') { const t = Math.pow(Math.random(), .8), r = (1 - t) * .2 + .02, a = Math.random() * 6.3; cx = Math.cos(a) * r; cz = Math.sin(a) * r; cy = .22 + t * .78; sz = .06 + (1 - t) * .07; }
    else { const a = Math.random() * 6.3, e = Math.acos(Math.random() * 2 - 1), r = .75 + Math.random() * .25; cx = Math.sin(e) * Math.cos(a) * .25 * r; cz = Math.sin(e) * Math.sin(a) * .25 * r; cy = .64 + Math.cos(e) * .26 * r; sz = .105; }
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6.3, Math.random() * 6.3, Math.random() * 6.3));
    const nrm = new THREE.Vector3(cx, (cy - (kind === 'pine' ? .45 : .64)) * .8 + .25, cz).normalize();
    const base = P.length / 3, shade = clamp(.45 + (cy - .3) * .7 + Math.hypot(cx, cz) * 1.2, .35, 1.1);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v]) => {
      const p = new THREE.Vector3(u * sz, v * sz, 0).applyQuaternion(q);
      P.push(cx + p.x, cy + p.y, cz + p.z); N.push(nrm.x, nrm.y, nrm.z); U.push((u + 1) / 2, (v + 1) / 2); Cc.push(shade, shade, shade);
    });
    I.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setIndex(I);
  return g;
}
const leafTexR = tex('a/leaves.png', true);
const leafMat = new THREE.MeshStandardMaterial({ map: leafTexR, alphaTest: .4, alphaToCoverage: true, side: THREE.DoubleSide, vertexColors: true, roughness: .75, envMapIntensity: .7 });
leafMat.onBeforeCompile = sh => {
  sh.uniforms.uTime = uTime;
  sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
float sw_=sin(uTime*1.3+instanceMatrix[3][0]*.13+instanceMatrix[3][2]*.11)*.01*position.y;transformed.x+=sw_;transformed.z+=sw_*.6;
#endif`);
  // light shining through leaves when backlit
  sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.95,.7)*.3*pow(max(dot(normalize(-vViewPosition),normalize((viewMatrix*vec4(uSunDir,0.)).xyz)*-1.),0.),3.);`);
  sh.uniforms.uSunDir = fogUniforms.uSunDir;
};
const leafDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTexR, alphaTest: .4, side: THREE.DoubleSide });
const barkTex = tex('a/bark.jpg', true); barkTex.repeat.set(1, 4);
const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, color: C('#d8d0c4'), roughness: .95 });
const CANOPY = { round: canopyGeo('round'), pine: canopyGeo('pine') };
const trunkGeo = new THREE.CylinderGeometry(.012, .024, .8, 8).translate(0, .4, 0);

let TREES = [], TGRID = new Map();
function treeKey(x, z) { return Math.floor(x / 10) + ',' + Math.floor(z / 10); }
function playDist(Hd, x, z) { return polyInfo(x, z, Hd.line || [Hd.tee, Hd.basket]).d; }
function forest(Hd) {
  const g = new THREE.Group(), F = Hd.forest, items = [];
  const b = Hd.bounds, x0 = b[0] - 70, x1 = b[1] + 70, z0 = b[2] - 70, z1 = b[3] + 70;
  for (let t = 0; t < F.n * 25 && items.length < F.n; t++) {
    const x = x0 + Math.random() * (x1 - x0), z = z0 + Math.random() * (z1 - z0), y = hAt(x, z);
    if (y < Hd.wl + 1.2) continue;
    const n = tNormal(x, z); if (n.y < .86) continue;
    const pd = playDist(Hd, x, z), clump = fbm3(x * .03, 9, z * .03, 3);
    if ((pd < 19 && !Hd.island) || clump < -.05 && pd < 70) continue;
    if (Hd.island && Math.hypot(x - Hd.island[0], z - Hd.island[1]) < Hd.island[2] + 3) continue;
    if (Hd.clear && x > Hd.clear[0] && x < Hd.clear[1] && z > Hd.clear[2] && z < Hd.clear[3]) continue;
    if (Hd.cave && x > Hd.cave[0] - 4 && x < Hd.cave[1] + 4 && z < Hd.cave[3] + 4) continue;
    if (Math.hypot(x - Hd.tee[0], z - Hd.tee[1]) < 18 || Math.hypot(x - Hd.basket[0], z - Hd.basket[1]) < 14) continue;
    const kind = F.kind || (fbm3(x * .02, 4, z * .02, 2) + (y > 20 ? .35 : 0) > .1 ? 'pine' : 'round');
    const sc = (kind === 'pine' ? 24 + Math.random() * 11 : 17 + Math.random() * 8) * (F.scale || 1);
    if (pd < 12 + sc * .3) continue;
    items.push({ x, y: y - .3, z, sc, kind });
  }
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const pal = F.palette.map(C), col = new THREE.Color(), white = new THREE.Color(1, 1, 1);
  for (const kind of ['round', 'pine']) {
    const list = items.filter(i => i.kind === kind); if (!list.length) continue;
    const can = new THREE.InstancedMesh(CANOPY[kind], leafMat, list.length), tr = new THREE.InstancedMesh(trunkGeo, barkMat, list.length);
    list.forEach((it, k) => {
      q.setFromAxisAngle(up, Math.random() * 6.3); s.set(it.sc * (.85 + Math.random() * .3), it.sc, it.sc * (.85 + Math.random() * .3)); p.set(it.x, it.y, it.z);
      mt.compose(p, q, s); can.setMatrixAt(k, mt); tr.setMatrixAt(k, mt);
      { const T = { x: it.x, y: it.y, z: it.z, sc: it.sc, rx: s.x, kind }; TREES.push(T); const key = treeKey(it.x, it.z); if (!TGRID.has(key)) TGRID.set(key, []); TGRID.get(key).push(T); }
      can.setColorAt(k, col.copy(white).lerp(pal[k % pal.length], kind === 'pine' ? .3 : .15).multiplyScalar(1.1 + Math.random() * .3));
    });
    can.castShadow = true; can.receiveShadow = true; can.customDepthMaterial = leafDepth; tr.castShadow = true; tr.receiveShadow = true;
    g.add(can, tr);
  }
  return g;
}

/* ---------- Poly Haven CC0 models: ferns, grass tufts, mossy rocks ---------- */
const MODELS = {};
const gltfLoader = new THREE.GLTFLoader(manager);
for (const name of ['fern_02', 'grass_medium_01', 'rock_moss_set_01', 'rock_moss_set_02']) {
  gltfLoader.load(`a/${name}/${name}.json`, gl => {
    const parts = [];
    gl.scene.updateMatrixWorld(true);
    gl.scene.traverse(o => {
      if (!o.isMesh) return;
      const geo = o.geometry.clone(); geo.applyMatrix4(o.matrixWorld);
      geo.computeBoundingBox(); const bb = geo.boundingBox;
      geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
      const m = o.material;
      if (m.alphaTest) { m.alphaTest = .45; m.alphaToCoverage = true; m.side = THREE.DoubleSide; m.transparent = false; }
      m.envMapIntensity = .7;
      parts.push({ name: o.name, geo, mat: m, tris: (geo.index ? geo.index.count : geo.attributes.position.count) / 3, h: bb.max.y - bb.min.y });
    });
    MODELS[name] = parts;
  });
}
function scatter(parts, n, pick, opts) {
  const g = new THREE.Group(), per = parts.map(() => []);
  for (let t = 0; t < n * 80 && per.reduce((a, l) => a + l.length, 0) < n; t++) {
    const r = pick(); if (!r) continue;
    per[Math.floor(Math.random() * parts.length)].push(r);
  }
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  parts.forEach((pt, i) => {
    const L = per[i]; if (!L.length) return;
    const im = new THREE.InstancedMesh(pt.geo, pt.mat, L.length);
    L.forEach((r, k) => {
      q.setFromEuler(new THREE.Euler(r.tilt || 0, Math.random() * 6.3, (r.tilt || 0) * .7));
      s.setScalar(r.s); p.set(r.x, r.y, r.z); im.setMatrixAt(k, mt.compose(p, q, s));
    });
    im.castShadow = !!opts.shadow; im.receiveShadow = true;
    g.add(im);
  });
  return g;
}
function dressing(Hd) {
  const g = new THREE.Group(), b = Hd.bounds;
  const rnd = (pad) => [b[0] - pad + Math.random() * (b[1] - b[0] + pad * 2), b[2] - pad + Math.random() * (b[3] - b[2] + pad * 2)];
  const inCave = (x, z) => Hd.cave && x > Hd.cave[0] && x < Hd.cave[1] && z < Hd.cave[3] && z > Hd.cave[2];
  // grass tufts across the open meadow
  if (MODELS.grass_medium_01) {
    const parts = MODELS.grass_medium_01.filter(p => p.tris < 700 && p.h > .07);
    g.add(scatter(parts, 1500, () => {
      const t = Math.random(), L = Hd.line || [Hd.tee, Hd.basket];
      const a = polyPoint(L, t); const x = a[0] + (Math.random() - .5) * 70, z = a[1] + (Math.random() - .5) * 70, y = hAt(x, z);
      if (y < Hd.wl + .7 || tNormal(x, z).y < .9 || inCave(x, z) || fbm3(x * .07, 2, z * .07, 2) < -.15) return null;
      return { x, y: y - .02, z, s: 2.2 + Math.random() * 2.2 };
    }, {}));
  }
  // ferns where the ground is shaded and damp: cliff feet, shorelines, the cave mouth
  if (MODELS.fern_02) {
    const parts = MODELS.fern_02.filter(p => p.tris < 1000);
    g.add(scatter(parts, 320, () => {
      const [x, z] = rnd(10), y = hAt(x, z); if (y < Hd.wl + .4) return null;
      const n = tNormal(x, z), nearCliff = hAt(x + 6, z) - y > 4 || hAt(x - 6, z) - y > 4 || hAt(x, z - 6) - y > 4 || hAt(x, z + 6) - y > 4;
      const nearWater = y < Hd.wl + 1.6;
      if (n.y < .8 || !(nearCliff || nearWater || (inCave(x, z) && z > Hd.cave[3] - 30))) return null;
      if (playDist(Hd, x, z) < 4) return null;
      return { x, y: y - .05, z, s: 2 + Math.random() * 1.8 };
    }, {}));
  }
  // scale cues between you and the basket: bushes, fallen logs, rocks along the fairway edges
  const edge = (lo, hi) => {
    const L = Hd.line || [Hd.tee, Hd.basket], a = polyPoint(L, Math.random()), ang = Math.random() * 6.3, r = lo + Math.random() * (hi - lo);
    const x = a[0] + Math.cos(ang) * r, z = a[1] + Math.sin(ang) * r, y = hAt(x, z);
    if (y < Hd.wl + .6 || tNormal(x, z).y < .88 || inCave(x, z)) return null;
    const pd = playDist(Hd, x, z); if (pd < lo || pd > hi) return null;
    if (Math.hypot(x - Hd.tee[0], z - Hd.tee[1]) < 12 || Math.hypot(x - Hd.basket[0], z - Hd.basket[1]) < 10) return null;
    return { x, y, z };
  };
  // fern clumps along the fairway edges
  if (MODELS.fern_02) {
    const parts = MODELS.fern_02.filter(p => p.tris < 1000);
    g.add(scatter(parts, 420, () => { const e = edge(13, 34); return e && { x: e.x, y: e.y - .05, z: e.z, s: 2.2 + Math.random() * 2 }; }, {}));
  }
  {
    const list = []; for (let t = 0; t < 3000 && list.length < 18; t++) { const e = edge(15, 30); if (e) list.push(e); }
    const logGeo = new THREE.CylinderGeometry(.32, .4, 1, 10).rotateZ(Math.PI / 2);
    const logTex = barkTex.clone(); logTex.needsUpdate = true; logTex.repeat.set(4, 1);
    const logs = new THREE.InstancedMesh(logGeo, new THREE.MeshStandardMaterial({ map: logTex, color: C('#b8ad9c'), roughness: .95 }), list.length), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
    list.forEach((e, k) => { const L = 6 + Math.random() * 6, d = .8 + Math.random() * .6; q.setFromEuler(new THREE.Euler(0, Math.random() * 6.3, (Math.random() - .5) * .08)); sv.set(L, d, d); pv.set(e.x, e.y + .22 * d, e.z); logs.setMatrixAt(k, mt.compose(pv, q, sv)); });
    logs.castShadow = logs.receiveShadow = true; g.add(logs);
  }
  const rocksE = [...(MODELS.rock_moss_set_01 || []), ...(MODELS.rock_moss_set_02 || [])];
  if (rocksE.length) g.add(scatter(rocksE, 90, () => { const e = edge(14, 32); return e && { x: e.x, y: e.y - .3, z: e.z, s: .8 + Math.random() * 1.1, tilt: (Math.random() - .5) * .4 }; }, { shadow: true }));
  // mossy rocks along water and under the cliffs
  const rocks = [...(MODELS.rock_moss_set_01 || []), ...(MODELS.rock_moss_set_02 || [])];
  if (rocks.length) {
    g.add(scatter(rocks, 70, () => {
      const [x, z] = rnd(15), y = hAt(x, z);
      const n = tNormal(x, z), nearWater = y > Hd.wl - .8 && y < Hd.wl + 1.3, cliffFoot = n.y < .9 && n.y > .5 && y < 14;
      if (!(nearWater || cliffFoot) || playDist(Hd, x, z) < 5) return null;
      const big = cliffFoot && Math.random() < .4;
      return { x, y: y - .4, z, s: big ? 3 + Math.random() * 3 : 1 + Math.random() * 1.8, tilt: (Math.random() - .5) * .4 };
    }, { shadow: true }));
  }
  return g;
}
function polyPoint(P, t) {
  let tot = 0; for (let i = 0; i < P.length - 1; i++) tot += Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
  let a = t * tot;
  for (let i = 0; i < P.length - 1; i++) { const L = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (a <= L) return [lerp(P[i][0], P[i + 1][0], a / L), lerp(P[i][1], P[i + 1][1], a / L)]; a -= L; }
  return P[P.length - 1];
}

/* ---------- water features ---------- */
function fallMaterial(len) {
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uLen: { value: len } }]);
  u.uTime = uTime; u.uFogSun = fogUniforms.uFogSun; u.uSunDir = fogUniforms.uSunDir;
  return new THREE.ShaderMaterial({
    uniforms: u, fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv;
#include <fog_pars_vertex>
void main(){vUv=uv;vec3 transformed=position;vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform float uTime,uLen;varying vec2 vUv;
#include <fog_pars_fragment>
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=0.,m=.5;for(int i=0;i<4;i++){a+=m*n2(p);p*=2.1;m*=.5;}return a;}
void main(){float u=vUv.x,y=(1.-vUv.y)*uLen;
float edge=smoothstep(0.,.22,u)*smoothstep(1.,.78,u);
float s1=fbm(vec2(u*7.,y*.06-uTime*.9));
float s2=fbm(vec2(u*26.,y*.22-uTime*2.2));
float a=edge*smoothstep(.2,.75,s1*.75+s2*.55);
a=max(a,edge*.22)*smoothstep(0.,.04,vUv.y);
vec3 c=mix(vec3(.62,.74,.78),vec3(1.05),smoothstep(.4,.85,s2*.7+s1*.5));
gl_FragColor=vec4(c,a*.92);
#include <tonemapping_fragment>
#include <encodings_fragment>
#include <fog_fragment>
}`
  });
}
let falls = [], mists = [];
function buildFall(Hd, f) {
  const g = new THREE.Group();
  const W = 10, Hn = 48, base = Hd.wl - .6;
  let top, len;
  const rows = [];
  if (f.free) {
    top = f.top; len = top - base;
    for (let r = 0; r <= Hn; r++) rows.push({ y: top - r / Hn * len, o: 0 });
  } else {
    top = Hd.hf(f.x - f.dir[0] * 3, f.z - f.dir[1] * 3) + .3; len = top - base;
    let o = 0;
    for (let r = 0; r <= Hn; r++) {
      const t = r / Hn, y = top - t * len; o = Math.max(o, 1 + 4 * Math.sqrt(t));
      let k = 0; while (k++ < 200 && hAt(f.x + f.dir[0] * o, f.z + f.dir[1] * o) > y - .8) o += .4;
      rows.push({ y, o });
    }
  }
  const mk = (yaw) => {
    const P = [], U = [], I = [];
    const px = -f.dir[1], pz = f.dir[0]; // across the fall
    rows.forEach((rw, r) => {
      const t = r / Hn, wid = f.w * (1 + t * .35);
      for (let c = 0; c <= W; c++) {
        const u = c / W, a = (u - .5) * wid;
        let x = f.x + f.dir[0] * rw.o + px * a, z = f.z + f.dir[1] * rw.o + pz * a;
        if (yaw) { x = f.x + Math.cos(yaw) * a; z = f.z + Math.sin(yaw) * a; }
        P.push(x, rw.y, z); U.push(u, 1 - t);
      }
    });
    for (let r = 0; r < Hn; r++) for (let c = 0; c < W; c++) { const i = r * (W + 1) + c; I.push(i, i + W + 1, i + 1, i + 1, i + W + 1, i + W + 2); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I);
    const m = new THREE.Mesh(geo, fallMaterial(len)); m.renderOrder = 3; m.frustumCulled = false;
    return m;
  };
  if (f.free) { g.add(mk(0.0001), mk(Math.PI / 2)); } else g.add(mk(0));
  const last = rows[rows.length - 1], bx = f.x + f.dir[0] * (last.o + .5), bz = f.z + f.dir[1] * (last.o + .5);
  const foam = new THREE.Mesh(new THREE.CircleGeometry(f.w * 1.1, 32), new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, depthWrite: false, opacity: .9 }));
  foam.rotation.x = -Math.PI / 2; foam.position.set(bx, Hd.wl + .06, bz); g.add(foam);
  for (let k = 0; k < 7; k++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, transparent: true, depthWrite: false, opacity: .3 }));
    s.position.set(bx + (Math.random() - .5) * f.w, Hd.wl + 1 + Math.random() * 3, bz + (Math.random() - .5) * 3);
    s.userData = { ph: Math.random() * 6, y0: s.position.y, sz: f.w * (1.6 + Math.random() * 1.2) };
    g.add(s); mists.push(s);
  }
  return g;
}
function lightBeam(Hd, [x, z, len, w, cave]) {
  const m = new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: C(Hd.sunCol), opacity: cave ? .22 : .1, side: THREE.DoubleSide, fog: false });
  const g = new THREE.Group();
  for (const r of [0, Math.PI / 2]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, len), m); p.rotation.y = r; g.add(p); }
  const y0 = hAt(x, z);
  g.position.set(x, y0, z).addScaledVector(SUN_DIR, len / 2);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), SUN_DIR);
  g.renderOrder = 4;
  return g;
}

/* ---------- basket ---------- */
function buildBasket(x, y, z) {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: C('#b8bcc4'), metalness: .9, roughness: .28 });
  const dark = new THREE.MeshStandardMaterial({ color: C('#3a3f46'), metalness: .6, roughness: .5 });
  const yel = new THREE.MeshStandardMaterial({ color: C('#f2c21b'), metalness: .2, roughness: .4 });
  const add = (geo, m, yy, rx) => { const o = new THREE.Mesh(geo, m); o.position.y = yy; if (rx) o.rotation.x = rx; o.castShadow = true; g.add(o); return o; };
  add(new THREE.CylinderGeometry(.03, .03, 1.65, 10), dark, .82);
  add(new THREE.TorusGeometry(.32, .012, 6, 32), metal, .5, Math.PI / 2);
  add(new THREE.TorusGeometry(.32, .012, 6, 32), metal, .72, Math.PI / 2);
  add(new THREE.CircleGeometry(.3, 24), dark, .5, -Math.PI / 2);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, w = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .22, 3), metal); w.position.set(Math.cos(a) * .32, .61, Math.sin(a) * .32); g.add(w); }
  add(new THREE.CylinderGeometry(.33, .33, .09, 32, 1, true), yel, 1.38);
  add(new THREE.ConeGeometry(.1, .1, 16), dark, 1.5);
  const chainM = new THREE.LineBasicMaterial({ color: C('#d6d9de') });
  const pts = [];
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 18; i++) {
    const a = i / 18 * 6.283 + ring * .17, r0 = ring ? .2 : .3, r1 = ring ? .05 : .09;
    for (let k = 0; k < 6; k++) {
      const t0 = k / 6, t1 = (k + 1) / 6, sag = (t) => Math.sin(t * Math.PI) * .03;
      const p = t => [Math.cos(a) * lerp(r0, r1, t) + sag(t), lerp(1.35, .75, t), Math.sin(a) * lerp(r0, r1, t)];
      pts.push(...p(t0), ...p(t1));
    }
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.add(new THREE.LineSegments(lg, chainM));
  g.position.set(x, y, z);
  return g;
}

/* ---------- rainbow arc behind the basket ---------- */
function buildRainbow(Hd) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 vU;vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}void main(){float r=vU.x;vec3 c=hue(.83*(1.-r));float a=smoothstep(0.,.15,r)*smoothstep(1.,.85,r)*.6;gl_FragColor=vec4(c*a,a);}'
  });
  const R0 = 230, R1 = 262, seg = 96, P = [], U = [], I = [];
  for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI; for (const [k, R] of [[0, R0], [1, R1]]) { P.push(Math.cos(a) * R, Math.sin(a) * R, 0); U.push(k, i / seg); } }
  for (let i = 0; i < seg; i++) { const b = i * 2; I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const mesh = new THREE.Mesh(g, m); mesh.position.set(Hd.basket[0], -95, Hd.basket[1] - 230); mesh.renderOrder = 4; mesh.frustumCulled = false;
  return mesh;
}
/* ---------- glowing crystals (fantasy skin) ---------- */
function crystalField(Hd) {
  const g = new THREE.Group(), geo = new THREE.OctahedronGeometry(1, 0).scale(.45, 1.6, .45).translate(0, 1.1, 0);
  const cols = ['#5ff2ff', '#c77dff', '#ff7ad9', '#7dffb0'];
  cols.forEach((c, ci) => {
    const m = new THREE.MeshStandardMaterial({ color: C(c), emissive: C(c), emissiveIntensity: 1.6, roughness: .2, metalness: .1 });
    const im = new THREE.InstancedMesh(geo, m, Math.ceil(Hd.crystals / cols.length)), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), p = new THREE.Vector3();
    let k = 0;
    for (let t = 0; t < 4000 && k < im.count; t++) {
      const b = Hd.bounds, x = b[0] + Math.random() * (b[1] - b[0]), z = b[2] + Math.random() * (b[3] - b[2]), y = hAt(x, z);
      if (y < Hd.wl + .5 || tNormal(x, z).y > .8 || Math.hypot(x - Hd.tee[0], z - Hd.tee[1]) < 20) continue;
      q.setFromEuler(new THREE.Euler((Math.random() - .5) * .9, Math.random() * 6.3, (Math.random() - .5) * .9));
      sv.setScalar(1.2 + Math.random() * 3.5); p.set(x, y - .5, z); im.setMatrixAt(k++, mt.compose(p, q, sv));
    }
    im.count = k; g.add(im);
  });
  return g;
}
