/* Procedural textures and the terrain material. Owner: ChatGPT (art). */
/* ---------- procedural textures ---------- */
function makeTex(size, fn, rep, srgb) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'), img = x.createImageData(size, size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const o = (j * size + i) * 4, v = fn(i, j); img.data[o] = v[0]; img.data[o + 1] = v[1]; img.data[o + 2] = v[2]; img.data[o + 3] = v[3] == null ? 255 : v[3]; }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  if (srgb) t.encoding = THREE.sRGBEncoding;
  if (rep) t.repeat.set(rep, rep);
  return t;
}
// grey detail: r = fine grain/cracks, g = pebbles/clumps, b = broad variation
const detailTex = makeTex(512, (i, j) => {
  const u = i / 512, v = j / 512;
  const a = fbm2p(u * 16, v * 16, 16, 5), cr = Math.abs(fbm2p(u * 10 + 3, v * 10, 10, 4) - .5);
  const r = clamp(a * 1.1 - .05 + Math.min(1, cr * 6) * .18 - .09, 0, 1);
  const cell = vn2p(u * 48, v * 48, 48), g = clamp(fbm2p(u * 24, v * 24, 24, 3) * .7 + cell * .5 - .1, 0, 1);
  const b = fbm2p(u * 4, v * 4, 4, 4);
  return [r * 255, g * 255, b * 255];
});
const waterNorm = makeTex(256, (i, j) => {
  const Hh = (a, b) => fbm2p(a / 256 * 8, b / 256 * 8, 8, 4) + .35 * fbm2p(a / 256 * 20, b / 256 * 20, 20, 2);
  const dx = (Hh(i + 1, j) - Hh(i - 1, j)) * 9, dy = (Hh(i, j + 1) - Hh(i, j - 1)) * 9, l = Math.hypot(dx, dy, 1);
  return [(-dx / l * .5 + .5) * 255, (-dy / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255];
}, 1);
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  return t;
}
const mistTex = canvasTex(128, 128, (x) => {
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(.4, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
});
// leaf clusters for organic tree canopies
const leafTex = canvasTex(256, 256, (x, w, h) => {
  x.clearRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 118;
    const px = 128 + Math.cos(a) * r, py = 128 + Math.sin(a) * r * .9;
    const l = 22 + Math.random() * 38, s = 30 + Math.random() * 30;
    x.fillStyle = `hsl(${85 + Math.random() * 30},${s}%,${l * (1 - r / 260)}%)`;
    x.save(); x.translate(px, py); x.rotate(Math.random() * 6.3);
    x.beginPath(); x.ellipse(0, 0, 3 + Math.random() * 5, 1.5 + Math.random() * 2.2, 0, 0, 7); x.fill(); x.restore();
  }
});
const beamTex = canvasTex(64, 256, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = 'destination-in';
  const v = x.createLinearGradient(0, 0, 0, h);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(.25, 'rgba(0,0,0,1)'); v.addColorStop(.8, 'rgba(0,0,0,.8)'); v.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = v; x.fillRect(0, 0, w, h);
});

/* ---------- terrain material: Poly Haven photo-scanned textures, blended by slope and height ---------- */
const TU = {
  tDet: { value: detailTex }, uWl: { value: 0 }, uMoss: { value: .7 },
  uCave: { value: new THREE.Vector4(1e5, 1e5, 1e5, 1e5) }, uCaveTop: { value: -1e5 }, uSkyL: { value: new THREE.Vector4(1e5, 1e5, 1e5, 1e5) },
  tRockD: { value: tex('a/rock_face_03_diff.jpg') }, tRockN: { value: tex('a/rock_face_03_nor.jpg') },
  tMossD: { value: tex('a/mossy_rock_diff.jpg') }, tGrassD: { value: tex('a/leafy_grass_diff.jpg') }, tGrassN: { value: tex('a/leafy_grass_nor.jpg') },
  tDirtD: { value: tex('a/forest_ground_04_diff.jpg') }, tBedD: { value: tex('a/river_small_rocks_diff.jpg') },
  uRockT: { value: new THREE.Vector3(1, 1, 1) }, uGroundT: { value: new THREE.Vector3(1, 1, 1) }, uDry: { value: 0 }, uStrata: { value: 0 }
};
function landMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .92, metalness: 0, envMapIntensity: .6 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, TU);
    sh.vertexShader = 'varying vec3 vWPos;varying vec3 vWNrm;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
vec4 wp_=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp_=instanceMatrix*wp_;
#endif
wp_=modelMatrix*wp_;vWPos=wp_.xyz;
vec3 wn_=objectNormal;
#ifdef USE_INSTANCING
wn_=mat3(instanceMatrix)*wn_;
#endif
vWNrm=normalize(mat3(modelMatrix)*wn_);`);
    sh.fragmentShader = `uniform sampler2D tDet,tRockD,tRockN,tMossD,tGrassD,tGrassN,tDirtD,tBedD;uniform float uWl,uMoss,uCaveTop,uDry,uStrata;uniform vec4 uCave,uSkyL;uniform vec3 uRockT,uGroundT;
varying vec3 vWPos;varying vec3 vWNrm;
vec3 dec_(vec4 c){return pow(c.rgb,vec3(2.2));}\n` + sh.fragmentShader
      .replace('#include <map_fragment>', `vec3 N_=normalize(vWNrm);vec3 P_=vWPos;
vec3 tb_=pow(abs(N_),vec3(6.));tb_/=(tb_.x+tb_.y+tb_.z);
vec3 rk_=dec_(texture2D(tRockD,P_.zy*.09)*tb_.x+texture2D(tRockD,P_.xz*.09)*tb_.y+texture2D(tRockD,P_.xy*.09)*tb_.z);
vec3 ms_=dec_(texture2D(tMossD,P_.zy*.21)*tb_.x+texture2D(tMossD,P_.xz*.21)*tb_.y+texture2D(tMossD,P_.xy*.21)*tb_.z);
vec2 guv_=P_.xz*.3;
vec3 gr_=mix(dec_(texture2D(tGrassD,guv_)),dec_(texture2D(tGrassD,P_.xz*.061+.37)),.4);
vec3 dt_=dec_(texture2D(tDirtD,P_.xz*.28));vec3 bd_=dec_(texture2D(tBedD,P_.xz*.36));
float macro_=texture2D(tDet,P_.xz*.004).b,mac2_=texture2D(tDet,P_.xz*.017).g;
float slope_=1.-N_.y;
gr_*=mix(vec3(.55,.85,.4),vec3(.8,1.,.5),macro_);
vec3 ground_=mix(gr_,dt_,smoothstep(.66,.8,mac2_*.6+macro_*.45)*.8);
ground_=mix(ground_,mix(dt_,rk_,.5)*uGroundT,uDry*(.75+.25*macro_));rk_*=uRockT;
float rockW_=smoothstep(.32,.58,slope_+(rk_.r-.2)*.5);
// Exposed sandstone crown and rim; play areas on this desert hole are actual stone.
rockW_=max(rockW_,uStrata*(.69+.22*macro_));
float mossW_=uMoss*smoothstep(.85,.45,slope_)*smoothstep(.35,.65,mac2_+.2);
vec3 rock_=mix(rk_,ms_,mossW_);
// Soft dark and pale sediment layers, varied by lateral erosion. No stair-step mesh.
float layerY_=P_.y+sin(P_.x*.031+P_.z*.018)*1.8+(macro_-.5)*2.2;
float bedding_=sin(layerY_*.88+mac2_*.65)*.55+sin(layerY_*2.3)*.25+sin(layerY_*.27)*.2;
vec3 mineral_=mix(vec3(.63,.53,.46),vec3(1.19,1.13,1.04),smoothstep(-.85,.85,bedding_));
rock_*=mix(vec3(1.),mineral_,uStrata*.72);
vec3 col_=mix(ground_,rock_,rockW_);
float wet_=1.-smoothstep(uWl+.3,uWl+1.8,P_.y);
col_=mix(col_,bd_*.85,wet_*.9);
col_=mix(col_,bd_*.6,1.-smoothstep(uWl-1.,uWl+.1,P_.y));
float inC_=step(uCave.x,P_.x)*step(P_.x,uCave.y)*step(uCave.z,P_.z)*step(P_.z,uCave.w)*step(P_.y,uCaveTop);
float sk_=smoothstep(6.,0.,max(max(uSkyL.x-P_.x,P_.x-uSkyL.y),max(uSkyL.z-P_.z,P_.z-uSkyL.w)));
float mouth_=smoothstep(uCave.w-16.,uCave.w,P_.z);
col_*=mix(1.,max(mix(.08,1.,sk_),mouth_*.55),inC_);
diffuseColor.rgb=col_;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.95,.8,rockW_),.28,wet_);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec3 nX=texture2D(tRockN,P_.zy*.09).xyz*2.-1.,nY=texture2D(tRockN,P_.xz*.09).xyz*2.-1.,nZ=texture2D(tRockN,P_.xy*.09).xyz*2.-1.;
vec3 a=vec3(nX.xy+N_.zy,abs(nX.z)*N_.x),b=vec3(nY.xy+N_.xz,abs(nY.z)*N_.y),c=vec3(nZ.xy+N_.xy,abs(nZ.z)*N_.z);
vec3 wr=normalize(a.zyx*tb_.x+b.xzy*tb_.y+c.xyz*tb_.z);
vec3 gn=texture2D(tGrassN,guv_).xyz*2.-1.;vec3 wg=normalize(N_+vec3(gn.x,0.,-gn.y)*.9);
vec3 wn=normalize(mix(wg,wr,rockW_));
normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`);
  };
  return m;
}
const landMat = landMaterial();
const waterMat = new THREE.MeshStandardMaterial({ color: C('#1d3a36'), roughness: .03, metalness: .0, normalMap: waterNorm, normalScale: new THREE.Vector2(.25, .25), transparent: true, opacity: .78, envMapIntensity: 1.3 });
waterNorm.repeat.set(70, 70);

