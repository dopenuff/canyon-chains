/* Renderer, fog, sun, sky, bloom/post-processing and asset loading. Owner: ChatGPT (art). */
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
// Castaway-only photorealistic original panorama: a sky sphere, not collision geometry.
const castawayPanorama = TL.load('a/castaway-panorama.jpg');
castawayPanorama.encoding = THREE.sRGBEncoding;
castawayPanorama.offset.y = -.035;
castawayPanorama.minFilter = THREE.LinearFilter;
castawayPanorama.generateMipmaps = false;
const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false });
const sky = new THREE.Mesh(new THREE.SphereGeometry(2500, 64, 32), skyMat);
sky.rotation.y = SKY_ROT; sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);
const pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null;
function buildEnv() {
  const sc = new THREE.Scene(), s = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), skyMat); s.rotation.y = SKY_ROT; sc.add(s);
  if (envRT) envRT.dispose();
  envRT = pmrem.fromScene(sc, .03, .1, 200); scene.environment = envRT.texture;
}
function setAtmosphere(Hd) {
  skyMat.map = Hd.panorama ? castawayPanorama : skyTex;
  sky.rotation.y = Hd.panorama ? 0.12 : SKY_ROT;
  skyMat.needsUpdate = true;
  TU.uStrata.value = Hd.strata || 0;
  SUN_DIR.copy(SUN0).applyAxisAngle(new THREE.Vector3(0, 1, 0), SKY_ROT).normalize();
  if(Hd.sunDir) SUN_DIR.set(...Hd.sunDir).normalize();
  scene.fog.color.copy(C(Hd.fog[0])); scene.fog.density = Hd.fog[1];
  fogUniforms.uFogSun.value.copy(C(Hd.fogSun)); fogUniforms.uSunDir.value.copy(SUN_DIR);
  sun.color.copy(C(Hd.sunCol)); sun.intensity = Hd.sunIntensity ?? 3.6;
  hemi.color.copy(C('#b9cde6')); hemi.groundColor.copy(C('#5a4a36')); hemi.intensity = Hd.hemiIntensity ?? .25;
  sun.target.position.set(Hd.center[0], 0, Hd.center[1]);
  sun.position.copy(SUN_DIR).multiplyScalar(350).add(sun.target.position);
}

// post-processing: bloom for sun, spray and glints, then grade and vignette
let composer = null, bloom = null;
try {
  const ms = renderer.capabilities.isWebGL2 && THREE.WebGLMultisampleRenderTarget; // smooth edges (MSAA) even with post-processing
  const rt = ms ? new THREE.WebGLMultisampleRenderTarget(4, 4, { type: THREE.HalfFloatType }) : new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  if (ms) rt.samples = 4;
  composer = new THREE.EffectComposer(renderer, rt);
  composer.addPass(new THREE.RenderPass(scene, camera));
  bloom = new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), .55, .6, .78);
  composer.addPass(bloom);
  composer.addPass(new THREE.ShaderPass({
    uniforms: { tDiffuse: { value: null }, uAspect: { value: 1 } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform float uAspect;varying vec2 vUv;
void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;
c=pow(max(c,0.),vec3(1./2.2));
c=mix(vec3(dot(c,vec3(.299,.587,.114))),c,1.08);
c=c*c*(3.-2.*c)*.25+c*.75;
vec2 q=(vUv-.5)*vec2(uAspect,1.);float v=smoothstep(.95,.25,length(q)*1.1);
c*=mix(.62,1.,v);
gl_FragColor=vec4(c,1.);}`
  }));
} catch (e) { composer = null; }

