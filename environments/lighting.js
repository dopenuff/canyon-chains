/* Renderer, fog, sun, sky, bloom/post-processing and asset loading. Owner: Claude (Daniel, Dec 23: Claude does the graphics too). */
/* ---------- renderer, atmosphere, post ---------- */
// Fog with sun scattering and low-lying haze, applied to every material
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vFogW;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogDepth=-mvPosition.z;vFogW=(inverse(viewMatrix)*vec4(mvPosition.xyz,1.)).xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;varying float vFogDepth;varying vec3 vFogW;uniform float fogDensity;uniform vec3 uFogSun;uniform vec3 uSunDir;\n#endif';
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
vec3 fd_=normalize(vFogW-cameraPosition);
float hz_=exp(-max(vFogW.y+4.,0.)*.035);
float ff_=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth*(.5+.5*hz_));
ff_=clamp(ff_,0.,.9);
vec3 fc_=mix(fogColor,uFogSun,pow(max(dot(fd_,uSunDir),0.),5.)*.85);
gl_FragColor.rgb=mix(gl_FragColor.rgb,fc_,ff_);
#endif`;
const fogUniforms = { uFogSun: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) } };
THREE.UniformsLib.fog.uFogSun = fogUniforms.uFogSun; THREE.UniformsLib.fog.uSunDir = fogUniforms.uSunDir;
for (const k of ['basic', 'lambert', 'phong', 'standard', 'physical', 'points', 'sprite', 'depth']) {
  const sh = THREE.ShaderLib[k]; if (sh && sh.uniforms.fogColor) { sh.uniforms.uFogSun = fogUniforms.uFogSun; sh.uniforms.uSunDir = fogUniforms.uSunDir; }
}

const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
let pixelRatio = Math.min(devicePixelRatio, 2);
renderer.setPixelRatio(pixelRatio);
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(new THREE.Color(), .004);
const camera = new THREE.PerspectiveCamera(56, 1, 0.15, 3000);
const uTime = { value: 0 };
const SUN_DIR = new THREE.Vector3(0, 1, 0);
const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, .3); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -125, right: 125, top: 125, bottom: -125, near: 1, far: 700 });
sun.shadow.bias = -.0003; sun.shadow.normalBias = .12;
scene.add(sun); scene.add(sun.target);

/* ---------- real sky (Poly Haven CC0 HDRI, tonemapped) and loading ---------- */
const manager = new THREE.LoadingManager();
const TL = new THREE.TextureLoader(manager);
const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
function tex(url, srgb) { const t = TL.load(url); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANISO; if (srgb) t.encoding = THREE.sRGBEncoding; return t; }
const SUN0 = new THREE.Vector3(.752, .368, -.547), SKY_ROT = Math.atan2(SUN0.z, SUN0.x) - (-2.05);
const skyTex = TL.load('a/sky.jpg', () => buildEnv());
skyTex.encoding = THREE.sRGBEncoding;
const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false });
const sky = new THREE.Mesh(new THREE.SphereGeometry(2500, 64, 32), skyMat);
sky.rotation.y = SKY_ROT; sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);
const pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null;
function buildEnv() {
  const sc = new THREE.Scene(), s = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), skyMat); s.rotation.y = sky.rotation.y; sc.add(s);
  if (envRT) envRT.dispose();
  envRT = pmrem.fromScene(sc, .03, .1, 200); scene.environment = envRT.texture;
}
// a painted sky for holes that set Hd.skyPaint: { zenith, mid, low, horizon, glow, clouds } (colors), drawn once into an equirect canvas
const _skyCache = {};
function paintedSky(Pt, sd) {
  const key = JSON.stringify(Pt) + sd.x.toFixed(2) + sd.z.toFixed(2); if (_skyCache[key]) return _skyCache[key];
  const W = 2048, Hh = 1024, cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const x = cv.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, Hh / 2);
  g.addColorStop(0, Pt.zenith); g.addColorStop(.45, Pt.mid); g.addColorStop(.8, Pt.low); g.addColorStop(1, Pt.horizon);
  x.fillStyle = g; x.fillRect(0, 0, W, Hh / 2); x.fillStyle = Pt.horizon; x.fillRect(0, Hh / 2, W, Hh / 2);
  const su = ((Math.atan2(sd.z, -sd.x) / (Math.PI * 2)) % 1 + 1) % 1, sx = su * W, sy = Hh / 2 - Math.asin(Math.min(1, sd.y)) / Math.PI * Hh;
  for (const dx of [-W, 0, W]) {   // warm glow round the sun, wrapping across the seam
    const rg = x.createRadialGradient(sx + dx, sy, 0, sx + dx, sy, Hh * .55); rg.addColorStop(0, Pt.glow); rg.addColorStop(.25, Pt.glow + '99'); rg.addColorStop(1, Pt.glow + '00');
    x.fillStyle = rg; x.fillRect(0, 0, W, Hh / 2 + 40);
  }
  let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 140; k++) {   // soft sunset clouds: lit pink-orange near the sun, lavender away from it
    const cx = r() * W, cy = Hh * (.12 + r() * .3), w = 60 + r() * 260, h = 8 + r() * 26;
    const du = Math.min(Math.abs(cx - sx), W - Math.abs(cx - sx)) / (W / 2), lit = Math.max(0, 1 - du * 1.3);
    for (let j = 0; j < 6; j++) {
      const ex = cx + (r() - .5) * w, ey = cy + (r() - .5) * h * 1.5, ew = w * (.25 + r() * .4), eh = h * (.5 + r() * .6);
      const eg = x.createRadialGradient(ex, ey, 0, ex, ey, ew);
      const col = lit > .5 ? Pt.cloudLit : (lit > .15 ? Pt.cloudMid : Pt.cloudDim);
      eg.addColorStop(0, col + 'cc'); eg.addColorStop(1, col + '00');
      x.save(); x.translate(ex, ey); x.scale(1, eh / ew); x.translate(-ex, -ey); x.fillStyle = eg; x.beginPath(); x.arc(ex, ey, ew, 0, 7); x.fill(); x.restore();
    }
  }
  { const sg = x.createRadialGradient(sx, sy, 0, sx, sy, 26); sg.addColorStop(0, '#fffbe8'); sg.addColorStop(.5, '#fff1c0'); sg.addColorStop(1, 'rgba(255,230,170,0)'); x.fillStyle = sg; x.fillRect(sx - 30, sy - 30, 60, 60); }
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return (_skyCache[key] = t);
}
function setAtmosphere(Hd) {
  SUN_DIR.copy(SUN0).applyAxisAngle(new THREE.Vector3(0, 1, 0), SKY_ROT).normalize();
  if (Hd.sunDir) SUN_DIR.set(...Hd.sunDir).normalize();
  if (Hd.skyPaint) { skyMat.map = paintedSky(Hd.skyPaint, SUN_DIR); sky.rotation.y = 0; } else { skyMat.map = skyTex; sky.rotation.y = SKY_ROT; }
  skyMat.needsUpdate = true; if (skyTex.image) buildEnv();
  if (gradeU) { gradeU.uVig.value = Hd.vignette ?? .62; gradeU.uSat.value = Hd.sat ?? 1.08; }
  scene.fog.color.copy(C(Hd.fog[0])); scene.fog.density = Hd.fog[1];
  fogUniforms.uFogSun.value.copy(C(Hd.fogSun)); fogUniforms.uSunDir.value.copy(SUN_DIR);
  sun.color.copy(C(Hd.sunCol)); sun.intensity = Hd.sunI || 3.6; renderer.toneMappingExposure = Hd.exposure || 1;
  hemi.color.copy(C(Hd.hemiSky || '#b9cde6')); hemi.groundColor.copy(C(Hd.hemiGround || '#5a4a36')); hemi.intensity = Hd.hemiI || .25;
  sun.target.position.set(Hd.center[0], 0, Hd.center[1]);
  sun.position.copy(SUN_DIR).multiplyScalar(350).add(sun.target.position);
}

// post-processing: bloom for sun, spray and glints, then grade and vignette
let composer = null, bloom = null, gradeU = null;
try {
  const ms = renderer.capabilities.isWebGL2 && THREE.WebGLMultisampleRenderTarget; // smooth edges (MSAA) even with post-processing
  const rt = ms ? new THREE.WebGLMultisampleRenderTarget(4, 4, { type: THREE.HalfFloatType }) : new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  if (ms) rt.samples = 4;
  composer = new THREE.EffectComposer(renderer, rt);
  composer.addPass(new THREE.RenderPass(scene, camera));
  bloom = new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), .55, .6, .78);
  composer.addPass(bloom);
  composer.addPass(new THREE.ShaderPass({
    uniforms: (gradeU = { tDiffuse: { value: null }, uAspect: { value: 1 }, uVig: { value: .62 }, uSat: { value: 1.08 } }),
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform float uAspect,uVig,uSat;varying vec2 vUv;
void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;
c=pow(max(c,0.),vec3(1./2.2));
c=mix(vec3(dot(c,vec3(.299,.587,.114))),c,uSat);
c=c*c*(3.-2.*c)*.25+c*.75;
vec2 q=(vUv-.5)*vec2(uAspect,1.);float v=smoothstep(.95,.25,length(q)*1.1);
c*=mix(uVig,1.,v);
gl_FragColor=vec4(c,1.);}`
  }));
} catch (e) { composer = null; }

