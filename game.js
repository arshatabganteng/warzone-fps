import { optics, sights } from './optics.js';
import { fallback } from './software.js';
import { mesh } from './mesh.js';
import { coast } from './coast.js';
import { surface, operator, addLens, gunGeometry, firstPersonGloves, suits, finishes } from './operators.js';
(() => {
  'use strict';
  let RN = Math.random;
  const $ = (i) => document.getElementById(i),
    rnd = () => RN(),
    PI = Math.PI,
    M = Math,
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const touch = 'ontouchstart' in window || (matchMedia && matchMedia('(pointer:coarse)').matches);
  // Shared 24-unit HUD symbols also label each touch target for assistive input.
  const shapes = {
    gear: 'M10 2h4l.6 2.7 2 .9 2.5-1.3 2.4 3.5-2 2.1v4l2 2.1-2.4 3.5-2.5-1.3-2 .9L14 22h-4l-.6-2.9-2-.9-2.5 1.3L2.5 16l2-2.1v-4l-2-2.1 2.4-3.5 2.5 1.3 2-.9Z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
    target: 'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M1 12h6m10 0h6M12 1v6m0 10v6m0-11h.1',
    left: 'm15 5-7 7 7 7',
    right: 'm9 5 7 7-7 7',
    play: 'M6 3v18l14-9z',
    globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2C6 7 6 17 12 22 18 17 18 7 12 2Z',
    pad: 'M6 5q-3 0-4 7t2 7l4-4h8l4 4q3 0 2-7t-4-7zM5 10h5m-2.5-2.5v5M16 11h.1M18.5 9h.1',
    screen: 'M2 4h20v13H2ZM8 21h8M12 17v4',
    pin: 'M12 22Q4 14 4 10a8 8 0 0 1 16 0q0 4-8 12ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    sun: 'M2 17h20M5 21h14M6 17a6 6 0 0 1 12 0M12 3v4M3 8l2 2M21 8l-2 2M1 13h2m18 0h2',
    team: 'M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M1 21q0-6 7-6t7 6M16 4a4 4 0 0 1 0 8m1 3q5 0 5 6',
    skull: 'M8 21v-4Q3 16 3 11a9 9 0 1 1 18 0q0 5-5 6v4zh8M7 11l2 1M17 11l-2 1M12 18v3',
    fire: 'm5 14 10-10 5-1-1 5L9 18zM2 17l5 5m-6 0 3-3M11 8l5 5',
    reload: 'M20 8a9 9 0 1 0 1 7M20 2v6h-6',
    jump: 'M12 18V3m-7 7 7-7 7 7M4 21h16',
    swap: 'M3 8h17l-5-5m6 13H4l5 5',
    run: 'M18 4a2 2 0 1 0-4 0 2 2 0 1 0 4 0M5 11l3-4 6 1-4 6 5 2-2 6M14 8l3 4h4M10 14l-4 5H2',
    light: 'M6 4h12v5l-3 3v10H9V12L6 9zM6 7h12M12 14v2',
    pause: 'M8 5v14M16 5v14',
    score: 'M3 4h18v16H3zM3 9h18m-12 0v11m-6-6h18',
    camera: 'M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
    health: 'M4 10h6V4h4v6h6v4h-6v6h-4v-6H4Z',
    armor: 'M12 2l8 3v6q0 7-8 11-8-4-8-11V5Z',
  };
  function icon(k) {
    return (
      '<svg aria-hidden="true" viewBox="0 0 24 24" fill="' +
      (['play', 'fire', 'armor', 'health'].includes(k) ? 'currentColor' : 'none') +
      '" stroke="currentColor" stroke-width="' +
      (k === 'pause' ? 4 : 1.85) +
      '" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      shapes[k] +
      '"/></svg>'
    );
  }
  document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
  for (const [id, k] of Object.entries({
    bf: 'fire',
    bj: 'jump',
    br: 'reload',
    bz: 'target',
    bw: 'swap',
    bprev: 'left',
    bp: 'pause',
    bs: 'run',
    bl: 'light',
    bscore: 'score',
    bcam: 'camera',
  })) {
    const el = $(id);
    el.title = el.textContent;
    el.setAttribute('aria-label', el.title);
    el.innerHTML = icon(k);
  }

  const S = { sens: 1, vol: 0.7, q: touch ? 1 : 2, diff: 1, phase: 'dusk', view: 'fps' };
  function read(key, def) {
    try {
      return localStorage.getItem('warzone-' + key) ?? def;
    } catch {
      return def;
    }
  }
  function write(key, value) {
    try {
      localStorage.setItem('warzone-' + key, value);
    } catch {}
  }
  const presets = ['Rendah', 'Seimbang', 'Tinggi', 'Max'];
  for (const [k, id] of [
    ['q', 'qual'],
    ['phase', 'timePick'],
    ['view', 'viewPick'],
    ['diff', 'diff'],
  ]) {
    const el = $(id),
      s = read(k, String(S[k]));
    if ([...el.options].some((o) => o.value === s)) S[k] = typeof S[k] === 'number' ? +s : s;
    el.value = S[k];
  }
  if (touch) document.body.classList.add('touch');
  const cv = $('c'),
    sightHUD = optics($('scope'));
  let R, software;
  try {
    const gl =
      cv.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' }) ||
      cv.getContext('webgl', { antialias: false, powerPreference: 'high-performance' });
    if (gl) R = new THREE.WebGLRenderer({ canvas: cv, context: gl, antialias: false });
  } catch (e) {
    console.warn('WebGL unavailable', e.message);
  }
  if (R) {
    R.shadowMap.type = THREE.PCFSoftShadowMap;
    R.outputEncoding = THREE.sRGBEncoding;
    R.toneMapping = THREE.NoToneMapping;
  } else {
    software = fallback(cv);
    $('qual').replaceChildren(new Option('Ringan · tanpa WebGL', '0'));
    $('qual').disabled = true;
  }
  const hdr = R?.capabilities.isWebGL2 && R.extensions.has('EXT_color_buffer_float');
  const postTarget = new THREE.WebGLRenderTarget(1, 1, {
    type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
    stencilBuffer: false,
  });
  const postScene = new THREE.Scene(),
    postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const postMaterial = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: postTarget.texture },
      resolution: { value: new THREE.Vector2() },
      quality: { value: 1 },
      exposure: { value: 1 },
      focus: { value: 0 },
      lens: { value: 0 },
    },
    vertexShader: `varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position,1.);}`,
    fragmentShader: `
 varying vec2 uv0;uniform sampler2D tDiffuse;uniform vec2 resolution;uniform float quality,exposure,focus,lens;
 vec2 src;
 vec3 sampleAt(vec2 du){return texture2D(tDiffuse,src+du/resolution).rgb;}
 float luma(vec3 v){return dot(v,vec3(.299,.587,.114));}
 vec3 flare(vec2 uv){return max(sampleAt(uv)-vec3(.68),vec3(0.));}
 void main(){
  vec2 centred=uv0-.5;
  float r=length(centred*resolution)/min(resolution.x,resolution.y);
  // Native render at 32 degrees, with the final optical magnification
  // confined to the glass. One scene render even in sniper mode.
  float glass=lens*(1.-smoothstep(.399,.413,r));
  src=uv0-centred*glass*(.331-.46*pow(min(r,.4),4.));
  vec3 c=sampleAt(vec2(0.));
  if(quality>.5){
   vec3 up=sampleAt(vec2(0.,.67)),dn=sampleAt(vec2(0.,-.67)),lf=sampleAt(vec2(-.67,0.)),rt=sampleAt(vec2(.67,0.));
   float edge=length(vec2(luma(up-dn),luma(lf-rt)));
   c=mix(c,(up+dn+lf+rt)*.25,.56*smoothstep(.045,.25,edge));
  }
  if(quality>1.5){
   c+=(flare(vec2(4.,1.))+flare(vec2(-4.,-1.))+flare(vec2(-1.,4.))+flare(vec2(1.,-4.)))*.035;
  }
  if(focus>0.001){
   float periphery=focus*smoothstep(.21,.68,r)*(1.-glass);
   if(periphery>.01 && quality>.5){
    float d=1.95+3.3*periphery;
    vec3 haze=(sampleAt(vec2(d,-d*.48))+sampleAt(vec2(-d,d*.48))+sampleAt(vec2(d*.48,d))+sampleAt(vec2(-d*.48,-d)))*.25;
    c=mix(c,haze,periphery*.84);
   }
   c*=1.-periphery*.32;
   c*=mix(vec3(1.),vec3(.96,1.025,1.09),glass);
  }
  vec2 uv=uv0-.5;
  c*=exposure*(1.-.46*dot(uv,uv));
  c=max(c,vec3(0.));
  c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
  c=mix(vec3(luma(c)),c,1.06);
  c+=vec3(.003,.008,.019)*max(0.,1.-luma(c)*3.);
  gl_FragColor=vec4(max(c,vec3(0.)),1.);
  #include <encodings_fragment>
 }`,
  });
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMaterial));
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(73, 1, 0.047, 480);
  scene.fog = new THREE.Fog(0xe7a993, 20, 215);
  cam.rotation.order = 'YXZ';
  scene.add(cam);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x837896, 1),
    sun = new THREE.DirectionalLight(0xffe2c6, 2);
  sun.shadow.bias = -0.00022;
  sun.shadow.normalBias = 0.018;
  sun.shadow.camera.near = 20;
  sun.shadow.camera.far = 264;
  scene.add(hemi, sun, sun.target);
  let scale = 1,
    slow = 0;
  function resize() {
    const b = Math.min(devicePixelRatio || 1, 2.5),
      w = innerWidth,
      h = innerHeight;
    const ratio =
      Math.min(b, [0.8, 1.3, 1.8, 2.5][S.q], Math.sqrt([680000, 1350000, 2400000, 5000000][S.q] / (w * h))) *
      scale;
    if (software) {
      software.resize(w, h);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      return;
    }
    R.setPixelRatio(ratio);
    R.setSize(w, h, false);
    const db = R.getDrawingBufferSize(postMaterial.uniforms.resolution.value);
    postTarget.setSize(db.x, db.y);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    city.quality(S.q);
  }
  function applyQ() {
    if (software) {
      $('preset').textContent = 'GRAFIS RINGAN';
      resize();
      return;
    }
    R.shadowMap.enabled = sun.castShadow = true;
    const ms = Math.min(R.capabilities.maxTextureSize, [512, 1024, 2048, 3072][S.q]);
    const range = [12, 19, 30, 37][S.q],
      s = sun.shadow.camera;
    s.left = s.bottom = -range;
    s.right = s.top = range;
    s.updateProjectionMatrix();
    if (sun.shadow.mapSize.x !== ms) {
      sun.shadow.mapSize.set(ms, ms);
      if (sun.shadow.map) {
        sun.shadow.map.dispose();
        sun.shadow.map = null;
      }
    }
    postMaterial.uniforms.quality.value = S.q;
    $('preset').textContent = 'GRAFIS ' + presets[S.q].toUpperCase();
    scale = 1;
    slow = 0;
    resize();
  }
  function present(world, camera, expo = 1) {
    if (software) {
      software.render(world, camera, city);
      return;
    }
    R.setRenderTarget(postTarget);
    R.render(world, camera);
    postMaterial.uniforms.exposure.value = expo;
    R.setRenderTarget(null);
    R.render(postScene, postCamera);
  }

  const sgp = new Float32Array(900);
  for (let i = 0; i < 300; i++) {
    const a = rnd() * PI * 2,
      e = rnd() * 1.4 + 0.1,
      r = 200;
    sgp[i * 3] = M.cos(a) * M.cos(e) * r;
    sgp[i * 3 + 1] = M.sin(e) * r;
    sgp[i * 3 + 2] = M.sin(a) * M.cos(e) * r;
  }
  const sgg = new THREE.BufferGeometry();
  sgg.setAttribute('position', new THREE.BufferAttribute(sgp, 3));
  const stars = new THREE.Points(
    sgg,
    new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1.6,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0,
      fog: false,
    }),
  );
  scene.add(stars);

  function mb(a) {
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  RN = mb(20261214);
  /* ---------- textures ---------- */
  function ctex(w, h, f) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    f(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }
  const glow = ctex(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.4, 'rgba(255,255,255,.5)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });
  const SP = [
    [0, 8],
    [0, -8],
    [8, 0],
    [-8, 0],
    [60, 60],
    [-60, 60],
    [60, -60],
    [-60, -60],
    [30, 0],
    [-30, 0],
    [0, 30],
    [0, -30],
    [60, 0],
    [-60, 0],
    [0, 60],
    [0, -60],
    [30, 60],
    [-30, -60],
    [60, 30],
    [-60, -30],
  ];
  const torch = new THREE.SpotLight(0xfff2d0, 0, 55, 0.42, 0.55, 1.2);
  cam.add(torch, torch.target);
  torch.target.position.set(0, 0, -10);
  let flOn = false;

  const B = [],
    pick = [],
    barrels = [];
  const city = coast({ scene, cam, hemi, sun, R, stars, B, pick, barrels, rnd, glow });
  RN = Math.random;
  /* ---------- effects ---------- */
  const PP = [];
  let pIdx = 0;
  for (let i = 0; i < 150; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false }));
    s.visible = false;
    scene.add(s);
    PP.push({ s, vx: 0, vy: 0, vz: 0, l: 0, m: 1, sz: 1, gr: 0, g: 0, op: 1 });
  }
  function part(x, y, z, vx, vy, vz, col, sz, life, gr, g, add, op) {
    const p = PP[pIdx++ % PP.length],
      m = p.s.material;
    p.s.position.set(x, y, z);
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.l = p.m = life;
    p.sz = sz;
    p.gr = gr;
    p.g = g;
    p.op = op || 1;
    m.color.setHex(col);
    m.blending = add ? THREE.AdditiveBlending : THREE.NormalBlending;
    p.s.visible = true;
  }
  const TR = [];
  let tIdx = 0;
  for (let i = 0; i < 24; i++) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.8 }));
    l.visible = false;
    l.frustumCulled = false;
    scene.add(l);
    TR.push({ l, t: 0 });
  }
  function tracer(a, b) {
    const T = TR[tIdx++ % 24],
      p = T.l.geometry.attributes.position.array;
    p[0] = a.x;
    p[1] = a.y;
    p[2] = a.z;
    p[3] = b.x;
    p[4] = b.y;
    p[5] = b.z;
    T.l.geometry.attributes.position.needsUpdate = true;
    T.l.visible = true;
    T.t = 0.06;
  }

  /* ---------- audio ---------- */
  let AC, NB;
  function aInit() {
    if (AC) return;
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      const n = AC.sampleRate;
      NB = AC.createBuffer(1, n, n);
      const d = NB.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = rnd() * 2 - 1;
    } catch (e) {
      AC = null;
    }
  }
  const SC = {
    ar: [2600, 0.14, 0.5, 150],
    sn: [1400, 0.7, 0.9, 70],
    sg: [1800, 0.4, 0.9, 90],
    pi: [3000, 0.1, 0.4, 180],
    exp: [700, 1.4, 1.4, 50],
    st: [380, 0.08, 0.22, 0],
    rl: [4500, 0.06, 0.25, 0],
    hit: [1800, 0.05, 0.3, 0],
    lift: [950, 0.14, 0.17, 0],
    settle: [3200, 0.046, 0.08, 0],
    lower: [610, 0.1, 0.12, 0],
  };
  function snd(k, v, dist) {
    if (!AC) return;
    try {
      if (AC.state === 'suspended') AC.resume();
      v = ((v || 1) * S.vol) / (1 + (dist || 0) * 0.07);
      if (v < 0.015) return;
      const c = SC[k],
        t = AC.currentTime,
        s = AC.createBufferSource(),
        f = AC.createBiquadFilter(),
        g = AC.createGain();
      s.buffer = NB;
      f.type = 'lowpass';
      f.frequency.setValueAtTime(c[0], t);
      if (k === 'exp') f.frequency.exponentialRampToValueAtTime(60, t + c[1]);
      g.gain.setValueAtTime(c[2] * v, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + c[1]);
      s.connect(f);
      f.connect(g);
      g.connect(AC.destination);
      s.start(t, rnd() * 0.5);
      s.stop(t + c[1]);
      if (c[3]) {
        const o = AC.createOscillator(),
          og = AC.createGain();
        o.frequency.setValueAtTime(c[3] * 2, t);
        o.frequency.exponentialRampToValueAtTime(30, t + 0.15);
        og.gain.setValueAtTime(c[2] * v * 0.8, t);
        og.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        o.connect(og);
        og.connect(AC.destination);
        o.start(t);
        o.stop(t + 0.2);
      }
    } catch (e) {}
  }

  /* ---------- weapons ---------- */
  const WD = [
    {
      n: 'ASSAULT RIFLE',
      dmg: 24,
      rate: 0.09,
      max: 30,
      res: 150,
      rt: 1.9,
      spr: 0.012,
      pel: 1,
      rec: 0.011,
      auto: 1,
      snd: 'ar',
      mz: -0.65,
      pos: [0.2, -0.2, -0.42],
    },
    {
      n: 'SNIPER',
      dmg: 120,
      rate: 1.2,
      max: 5,
      res: 30,
      rt: 2.6,
      spr: 0.002,
      pel: 1,
      rec: 0.045,
      auto: 0,
      snd: 'sn',
      mz: -1,
      pos: [0.2, -0.2, -0.42],
    },
    {
      n: 'SHOTGUN',
      dmg: 14,
      rate: 0.85,
      max: 6,
      res: 36,
      rt: 2.4,
      spr: 0.055,
      pel: 8,
      rec: 0.06,
      auto: 0,
      snd: 'sg',
      mz: -0.78,
      pos: [0.2, -0.2, -0.42],
    },
    {
      n: 'PISTOL',
      dmg: 30,
      rate: 0.25,
      max: 12,
      res: 72,
      rt: 1.3,
      spr: 0.008,
      pel: 1,
      rec: 0.02,
      auto: 0,
      snd: 'pi',
      mz: -0.3,
      pos: [0.17, -0.18, -0.38],
    },
  ];
  const gunRoot = new THREE.Group();
  cam.add(gunRoot);
  gunRoot.visible = false;
  const gunMat = surface(true),
    handMat = surface(),
    shadowOnly = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  gunMat.emissive.setRGB(0.003, 0.004, 0.005);
  const GM = WD.map((w, i) => {
    const g = new THREE.Group();
    gunRoot.add(g);
    g.weapon = mesh(g, gunGeometry('DEFAULT', i), gunMat, 0, 0, 0, false);
    addLens(g, i);
    g.gloves = mesh(g, firstPersonGloves('RANGER', i), handMat, 0, 0, 0, false);
    return g;
  });
  let avatar = null,
    third = false;
  function equip() {
    for (const [i, g] of GM.entries()) {
      g.weapon.geometry = gunGeometry(weaponSkin, i);
      g.gloves.geometry = firstPersonGloves(operatorName, i);
    }
    if (avatar) scene.remove(avatar.g);
    avatar = operator(scene, operatorName, weaponSkin, cur);
    avatar.g.traverse((o) => {
      if (o.isMesh) o.userData.surface = o.material;
    });
    avatar.g.visible = false;
  }
  function playerBody(dt) {
    const p = avatar.g;
    p.visible = pl.alive;
    p.position.set(pl.x, pl.y + 0.022, pl.z);
    p.rotation.y = pl.yaw;
    avatar.pose(bob * 1.4, moving ? (sprinting ? 1 : 0.75) : 0, pl.pitch, clamp(pl.y * 2, 0, 1));
    third = false;
    if (S.view === 'tps' && pl.alive && ads < 0.32) {
      const boom = new THREE.Vector3(0.67, 0.46, 3.17).applyQuaternion(cam.quaternion);
      let range = boom.length();
      boom.normalize();
      range = Math.min(range, wallDist(cam.position, boom, range + 0.22) - 0.22);
      if (boom.y < 0) range = Math.min(range, (cam.position.y - 0.28) / -boom.y);
      range *= 1 - smooth(ads / 0.32);
      if (range > 0.81) {
        cam.position.addScaledVector(boom, range);
        third = true;
      }
    }
    if (p.userData.third !== third) {
      p.userData.third = third;
      p.traverse((o) => {
        if (o.isMesh) o.material = third ? o.userData.surface : shadowOnly;
      });
    }
  }
  function changeView(view) {
    S.view = view;
    write('view', view);
    $('viewPick').value = view;
    $('bcam').classList.toggle('engaged', view === 'tps');
  }
  function switchView() {
    changeView(S.view === 'fps' ? 'tps' : 'fps');
  }
  function mkMesh(zombie, col) {
    const n = DCOL.indexOf(col);
    return operator(
      scene,
      zombie ? 'INFECTED' : ['RANGER', 'SHADOW', 'RECON'][Math.max(0, n) % 3],
      'DEFAULT',
      0,
      mode === 'tdm' ? col : 0,
    );
  }
  function dressRemote(b, p) {
    const suit = Object.hasOwn(suits, p.op) && p.op !== 'INFECTED' ? p.op : 'RANGER';
    const paint = Object.hasOwn(finishes, p.skin) ? p.skin : 'DEFAULT';
    const index = clamp(p.weapon | 0, 0, 3);
    if (b.suit !== suit) {
      scene.remove(b.p.g);
      b.suit = suit;
      b.p = operator(scene, suit, paint, index);
      b.p.g.visible = b.alive;
      if (b.sp2) b.p.g.add(b.sp2);
    }
    b.p.gun.geometry = gunGeometry(paint, index);
  }

  const mf = new THREE.Mesh(
    new THREE.PlaneGeometry(0.4, 0.4),
    new THREE.MeshBasicMaterial({
      map: glow,
      color: 0xffc060,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  mf.visible = false;
  gunRoot.add(mf);
  const mfl = new THREE.PointLight(0xffaa55, 0, 12);
  gunRoot.add(mfl);

  /* ---------- state ---------- */
  const pl = {
    x: -60.9,
    y: 0,
    z: 24,
    vy: 0,
    yaw: -0.025,
    pitch: 0.024,
    hp: 100,
    ar: 50,
    alive: true,
    team: 0,
    name: 'KAMU',
    k: 0,
    d: 0,
    score: 0,
  };
  let operatorName = 'RANGER',
    weaponSkin = 'DEFAULT';
  const bots = [];
  let ALL = [pl],
    W = [],
    cur = 0,
    st = 'menu',
    mode = 'dm',
    fireT = 0,
    reloadT = 0,
    kick = 0,
    flashT = 0,
    zoom = false,
    ads = 0,
    trig = false,
    semi = true,
    tSprint = false;
  let deadT = 0,
    eh = 1.65,
    hurt = 0,
    shake = 0,
    hitT = 0,
    bob = 0,
    stepD = 0,
    moving = false,
    sprinting = false,
    ts = [0, 0, 0],
    time = 300,
    wave = 0,
    waveLeft = 0,
    waveT = 2,
    spT = 0,
    clock = 0,
    hadLock = false,
    lk = false,
    noLock = false,
    mdown = 0,
    msgT = 0,
    sbT = 0,
    mmF = 0;
  const keys = {},
    E = {};
  [
    'hpb',
    'hpt',
    'arb',
    'art',
    'am',
    'ar',
    'wn',
    'tm',
    'tmode',
    'tsc',
    'msg',
    'hitm',
    'vig',
    'cross',
    'mm',
    'sb',
    'sbt',
    'sbp',
  ].forEach((k) => (E[k] = $(k)));
  const wlS = [...$('wl').children],
    mmc = E.mm.getContext('2d');
  const T = (e, s) => {
    if (e._s !== s) {
      e._s = s;
      e.textContent = s;
    }
  };
  function msg(t, ms) {
    E.msg.textContent = t;
    E.msg.style.opacity = 1;
    clearTimeout(msgT);
    msgT = setTimeout(() => (E.msg.style.opacity = 0), ms || 1500);
  }
  function feed(t) {
    const d = document.createElement('div');
    d.textContent = t;
    $('feed').appendChild(d);
    if ($('feed').children.length > 5) $('feed').firstChild.remove();
    setTimeout(() => d.remove(), 4500);
  }
  function smooth(t) {
    const f = clamp(t, 0, 1);
    return f * f * (3 - 2 * f);
  }
  function aim(enabled) {
    if (st !== 'play' || !pl.alive || reloadT > 0 || zoom === enabled) return;
    zoom = enabled;
    snd(zoom ? 'lift' : 'lower', 1);
  }
  function clearSight() {
    ads = 0;
    zoom = false;
    sightHUD.hide();
    postMaterial.uniforms.lens.value = postMaterial.uniforms.focus.value = 0;
    $('bz').classList.remove('engaged');
    $('bz').setAttribute('aria-pressed', 'false');
    E.cross.style.display = 'block';
    E.cross.style.opacity = 1;
  }
  function selW(i) {
    clearSight();
    cur = i;
    if (avatar) avatar.gun.geometry = gunGeometry(weaponSkin, i);
    reloadT = 0;
    GM.forEach((g, j) => (g.visible = j === i));
    mf.position.set(0, 0.02, WD[i].mz - 0.05);
    mfl.position.copy(mf.position);
    wlS.forEach((s, j) => (s.className = j === i ? 'on' : ''));
  }

  /* ---------- collision & rays ---------- */
  function push(o, r) {
    for (const b of B) {
      if (o.y >= b.y1 - 0.2) continue;
      const cx = clamp(o.x, b.x0, b.x1),
        cz = clamp(o.z, b.z0, b.z1),
        dx = o.x - cx,
        dz = o.z - cz,
        d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        if (d2 > 1e-6) {
          const d = M.sqrt(d2);
          o.x = cx + (dx / d) * r;
          o.z = cz + (dz / d) * r;
        } else {
          const l = o.x - b.x0,
            rr = b.x1 - o.x,
            t = o.z - b.z0,
            bt = b.z1 - o.z,
            m = M.min(l, rr, t, bt);
          if (m === l) o.x = b.x0 - r;
          else if (m === rr) o.x = b.x1 + r;
          else if (m === t) o.z = b.z0 - r;
          else o.z = b.z1 + r;
        }
      }
    }
    o.x = clamp(o.x, -89, 89);
    o.z = clamp(o.z, -89, 89);
  }
  function wallDist(o, d, max) {
    let best = max;
    for (const b of B) {
      let t0 = 0,
        t1 = best,
        dx = d.x || 1e-9,
        dy = d.y || 1e-9,
        dz = d.z || 1e-9,
        inv = 1 / dx,
        a = (b.x0 - o.x) * inv,
        c = (b.x1 - o.x) * inv,
        t;
      if (a > c) {
        t = a;
        a = c;
        c = t;
      }
      t0 = M.max(t0, a);
      t1 = M.min(t1, c);
      if (t0 > t1) continue;
      inv = 1 / dy;
      a = (0 - o.y) * inv;
      c = (b.y1 - o.y) * inv;
      if (a > c) {
        t = a;
        a = c;
        c = t;
      }
      t0 = M.max(t0, a);
      t1 = M.min(t1, c);
      if (t0 > t1) continue;
      inv = 1 / dz;
      a = (b.z0 - o.z) * inv;
      c = (b.z1 - o.z) * inv;
      if (a > c) {
        t = a;
        a = c;
        c = t;
      }
      t0 = M.max(t0, a);
      t1 = M.min(t1, c);
      if (t0 > t1) continue;
      best = t0;
    }
    return best;
  }
  function rs(o, d, cx, cy, cz, r) {
    const ex = cx - o.x,
      ey = cy - o.y,
      ez = cz - o.z,
      t = ex * d.x + ey * d.y + ez * d.z;
    if (t < 0) return -1;
    const d2 = ex * ex + ey * ey + ez * ez - t * t;
    if (d2 > r * r) return -1;
    return t - M.sqrt(r * r - d2);
  }
  function cast(o, d, range, team) {
    let bt = wallDist(o, d, range),
      hb = null,
      hd = false,
      bar = null,
      t;
    for (const b of bots) {
      if (!b.alive || b.team === team) continue;
      t = rs(o, d, b.x, b.y + 1.62, b.z, 0.26);
      if (t >= 0 && t < bt) {
        bt = t;
        hb = b;
        hd = true;
        bar = null;
        continue;
      }
      for (const yy of [0.45, 1.05]) {
        t = rs(o, d, b.x, b.y + yy, b.z, 0.42);
        if (t >= 0 && t < bt) {
          bt = t;
          hb = b;
          hd = false;
          bar = null;
        }
      }
    }
    for (const br of barrels) {
      if (!br.alive) continue;
      t = rs(o, d, br.x, 0.6, br.z, 0.55);
      if (t >= 0 && t < bt) {
        bt = t;
        hb = null;
        bar = br;
      }
    }
    return { t: bt, b: hb, head: hd, bar };
  }

  /* ---------- damage ---------- */
  function dmgActor(a, dmg, by, head) {
    if (a.remote) {
      if (a.alive) {
        const q = netAcc[a.peer] || (netAcc[a.peer] = { d: 0, h: 0 });
        q.d += dmg;
        if (head) q.h = 1;
      }
      return;
    }
    if (!a.alive) return;
    if (a === pl) {
      let dm = dmg;
      if (pl.ar > 0) {
        const ab = M.min(pl.ar, dm * 0.6);
        pl.ar -= ab;
        dm -= ab;
      }
      pl.hp -= dm;
      hurt = M.min(1, hurt + dm / 35);
      snd('hit', 0.8);
      if (pl.hp <= 0) kill(pl, by, head);
    } else {
      a.hp -= dmg;
      if (a.hp <= 0) kill(a, by, head);
    }
  }
  function kill(a, by, head) {
    a.alive = false;
    a.hp = 0;
    a.d++;
    if (by && by !== a && !by.remote) {
      by.k++;
      if (by === pl) {
        daily.kills++;
        saveDaily();
      }
      if (by === pl) pl.score += head ? 150 : 100;
      if (mode === 'tdm') ts[by.team]++;
    }
    if (!a.zomb && mode !== 'mp') feed((by ? by.name : '?') + (head ? '  ⌖  ' : '  ➜  ') + a.name);
    if (a === pl) {
      deadT = 3;
      clearSight();
      trig = false;
      msg('KAMU TERBUNUH', 2500);
      if (mode === 'mp' && RM)
        RM.emit('dead', { by: by && by.remote ? by.peer : null, n: pl.name, h: head ? 1 : 0 }).catch(() => {});
    } else {
      a.dieT = 0;
      a.respT = 4;
      if (by === pl) {
        hitT = 0.3;
      }
    }
    chk();
  }
  function chk() {
    if (st !== 'play') return;
    if (mode === 'dm' || mode === 'mp') {
      const w = ALL.find((a) => a.k >= (mode === 'mp' ? 15 : 20));
      if (w) fin(w === pl);
    } else if (mode === 'tdm') {
      if (ts[1] >= 30) fin(true);
      else if (ts[2] >= 30) fin(false);
    }
  }
  function fin(win) {
    over(
      win ? 'VICTORY' : 'DEFEAT',
      win ? 'Tim / kamu memenangkan pertempuran!' : 'Musuh memenangkan pertempuran.',
    );
  }
  function boom(br, by, net) {
    if (!br.alive) return;
    br.alive = false;
    br.m.visible = false;
    br.rt = 30;
    if (mode === 'mp' && RM && !net) RM.emit('bar', { i: barrels.indexOf(br) }).catch(() => {});
    for (let i = 0; i < 14; i++)
      part(br.x, 0.8, br.z, (rnd() - 0.5) * 8, rnd() * 7, (rnd() - 0.5) * 8, 0xff8a20, 2.5, 0.7, 5, -2, true, 1);
    for (let i = 0; i < 10; i++)
      part(
        br.x,
        1,
        br.z,
        (rnd() - 0.5) * 4,
        2 + rnd() * 3,
        (rnd() - 0.5) * 4,
        0x444444,
        2.5,
        2.4,
        5,
        0,
        false,
        0.7,
      );
    for (let i = 0; i < 8; i++)
      part(
        br.x,
        0.8,
        br.z,
        (rnd() - 0.5) * 14,
        rnd() * 10,
        (rnd() - 0.5) * 14,
        0xffd060,
        0.4,
        0.8,
        0,
        -14,
        true,
        1,
      );
    const dp = M.hypot(br.x - pl.x, br.z - pl.z);
    snd('exp', 1, dp);
    shake = M.max(shake, clamp(1 - dp / 45, 0, 1) * 0.7);
    for (const a of ALL) {
      if (!a.alive || a.remote) continue;
      const d = M.hypot(a.x - br.x, a.z - br.z);
      if (d < 7) dmgActor(a, (1 - d / 7) * 140, by);
    }
    for (const o of barrels)
      if (o.alive && o.fuse < 0 && M.hypot(o.x - br.x, o.z - br.z) < 5) o.fuse = 0.15 + rnd() * 0.25;
  }

  /* ---------- player weapon ---------- */
  const V = new THREE.Vector3(),
    O = new THREE.Vector3(),
    D = new THREE.Vector3();
  function shoot() {
    const w = W[cur];
    if (reloadT > 0 || fireT > 0) return;
    if (w.mag <= 0) {
      reload();
      return;
    }
    fireT = w.rate;
    w.mag--;
    kick = 1;
    flashT = 0.05;
    semi = false;
    snd(w.snd, 1);
    const spr = w.spr * (moving ? (sprinting ? 2.4 : 1.5) : 1) * (zoom ? 0.35 : 1) * (pl.y > 0.1 ? 2 : 1);
    O.copy(cam.position);
    const mzp = third ? avatar.gun.localToWorld(V.set(0, 0.02, w.mz)).clone() : mf.getWorldPosition(V).clone();
    for (let i = 0; i < w.pel; i++) {
      D.set((rnd() - 0.5) * 2 * spr, (rnd() - 0.5) * 2 * spr, -1)
        .applyQuaternion(cam.quaternion)
        .normalize();
      let r = cast(O, D, 150, pl.team);
      if (third) {
        const eye = new THREE.Vector3(pl.x, pl.y + 1.53, pl.z);
        const ray = D.clone().multiplyScalar(r.t).add(O).sub(eye);
        if (wallDist(eye, ray.clone().normalize(), ray.length()) < ray.length() - 0.1)
          r = cast(eye, ray.normalize(), 150, pl.team);
      }
      const e = { x: O.x + D.x * r.t, y: O.y + D.y * r.t, z: O.z + D.z * r.t };
      if (i < 3) tracer(mzp, e);
      if (i === 0) lastE = e;
      if (r.b) {
        let dm = w.dmg * (r.head ? 2.5 : 1);
        if (w.pel > 1) dm *= M.max(0.3, 1 - r.t / 30);
        dmgActor(r.b, dm, pl, r.head);
        hitT = 0.25;
        snd('hit', 0.7);
        if (r.head) msg('HEADSHOT', 700);
        part(e.x, e.y, e.z, (rnd() - 0.5) * 2, rnd() * 2, (rnd() - 0.5) * 2, 0xaa0000, 0.5, 0.4, 1, 4, false, 1);
      } else if (r.bar) boom(r.bar, pl);
      else if (r.t < 149) {
        part(
          e.x,
          e.y,
          e.z,
          (rnd() - 0.5) * 2,
          rnd() * 2,
          (rnd() - 0.5) * 2,
          0xbbaa88,
          0.5,
          0.5,
          1.5,
          0,
          false,
          0.8,
        );
      }
    }
    if (mode === 'mp' && RM) {
      const A = lastE || mzp;
      RM.emit('shot', {
        a: [+mzp.x.toFixed(1), +mzp.y.toFixed(1), +mzp.z.toFixed(1)],
        b: [+A.x.toFixed(1), +A.y.toFixed(1), +A.z.toFixed(1)],
        w: cur,
      }).catch(() => {});
      flushNet();
    }
    pl.pitch += w.rec * (0.7 + rnd() * 0.6);
    pl.yaw += (rnd() - 0.5) * w.rec * 0.6;
    shake = M.max(shake, 0.04 + w.rec * 2);
    if (w.mag <= 0 && w.res > 0)
      setTimeout(() => {
        if (st === 'play' && pl.alive && W[cur] === w && w.mag <= 0) reload();
      }, 350);
  }
  function reload() {
    const w = W[cur];
    if (reloadT > 0 || w.mag >= w.max || w.res <= 0) return;
    reloadT = w.rt;
    zoom = false;
    snd('rl', 1);
  }

  /* ---------- bots ---------- */
  const NM = [
    'Viper',
    'Ghost',
    'Raven',
    'Wolf',
    'Falcon',
    'Cobra',
    'Hawk',
    'Rogue',
    'Nova',
    'Blaze',
    'Titan',
    'Shadow',
  ];
  const DCOL = [0xc0392b, 0x8e44ad, 0x16a085, 0xd35400, 0x7f8c8d, 0xf39c12, 0x2c3e50];
  function addBot(team, zomb, col, name) {
    const b = {
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      hp: 100,
      mx: 100,
      alive: false,
      team,
      name,
      k: 0,
      d: 0,
      zomb,
      p: mkMesh(zomb, col),
      t: rnd() * 0.3,
      fireT: rnd(),
      tg: null,
      td: 99,
      los: false,
      sf: 0,
      sd: 1,
      sp: 3.4,
      wt: 0,
      wa: 0,
      avoidT: 0,
      ad: 1,
      stk: 0,
      ph: 0,
      dieT: 9,
      respT: 0,
      free: true,
    };
    b.p.g.visible = false;
    bots.push(b);
    return b;
  }
  function spawnBot(b) {
    const s = pickSpawn(30);
    b.x = s[0] + (rnd() - 0.5) * 3;
    b.z = s[1] + (rnd() - 0.5) * 3;
    b.hp = b.mx;
    b.alive = true;
    b.dieT = 0;
    b.free = false;
    b.p.g.visible = true;
    b.p.g.rotation.x = 0;
    b.tg = null;
    b.sp = b.zomb ? M.min(5, 2.2 + rnd() * 1.4 + wave * 0.15) : 3 + S.diff * 0.5 + rnd() * 0.5;
  }
  function pickSpawn(min) {
    let best = SP[0],
      bd = -1;
    for (let i = 0; i < 8; i++) {
      const s = SP[(rnd() * SP.length) | 0],
        d = M.hypot(s[0] - pl.x, s[1] - pl.z);
      if (d >= min) return s;
      if (d > bd) {
        bd = d;
        best = s;
      }
    }
    return best;
  }
  function setupBots() {
    for (const b of bots) scene.remove(b.p.g);
    bots.length = 0;
    if (mode === 'mp') {
      /* Public multiplayer: no AI/NPC bots. Only remote human players are added by Supabase presence. */
    } else if (mode === 'dm') {
      for (let i = 0; i < 7; i++) spawnBot(addBot(i + 1, false, DCOL[i], NM[i]));
    } else if (mode === 'tdm') {
      for (let i = 0; i < 4; i++) spawnBot(addBot(1, false, 0x2f6fd0, '[B] ' + NM[i]));
      for (let i = 0; i < 5; i++) spawnBot(addBot(2, false, 0xc0392b, '[M] ' + NM[i + 4]));
    } else if (mode === 'zom') {
      for (let i = 0; i < 22; i++) addBot(2, true, 0, 'ZOMBIE');
    }
    ALL = [pl, ...bots];
  }
  function botShoot(b, tg, d) {
    const acc = clamp(0.8 - d * 0.014, 0.1, 0.75) * [0.7, 1, 1.25][S.diff],
      hit = rnd() < acc,
      ey = tg === pl ? tg.y + 1.2 : 1.2;
    const f = { x: b.x - M.sin(b.yaw) * 0.6, y: 1.35, z: b.z - M.cos(b.yaw) * 0.6 };
    const to = hit
      ? { x: tg.x, y: ey, z: tg.z }
      : { x: tg.x + (rnd() - 0.5) * 3, y: ey + (rnd() - 0.5) * 2, z: tg.z + (rnd() - 0.5) * 3 };
    tracer(f, to);
    part(f.x, f.y, f.z, 0, 0, 0, 0xffc060, 0.7, 0.06, 0, 0, true, 1);
    snd('ar', 0.7, M.hypot(b.x - pl.x, b.z - pl.z));
    if (hit) dmgActor(tg, [6, 8, 11][S.diff] * (0.8 + rnd() * 0.4), b);
  }
  function updBot(b, dt) {
    const m = b.p.g;
    if (!b.alive) {
      b.dieT += dt;
      m.rotation.x = (M.min(b.dieT * 3, 1) * PI) / 2;
      if (b.dieT > 4) m.visible = false;
      if (!b.zomb) {
        b.respT -= dt;
        if (b.respT <= 0 && st === 'play') spawnBot(b);
      }
      return;
    }
    b.t -= dt;
    if (b.t <= 0) {
      b.t = 0.3 + rnd() * 0.2;
      let best = null,
        bd = 1e9;
      for (const a of ALL) {
        if (!a.alive || a.team === b.team) continue;
        const d = (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
        if (d < bd) {
          bd = d;
          best = a;
        }
      }
      b.tg = best;
      b.td = M.sqrt(bd);
      if (best) {
        const ey = (best === pl ? best.y : 0) + 1.2 - 1.4,
          dx = best.x - b.x,
          dz = best.z - b.z,
          l = M.sqrt(dx * dx + ey * ey + dz * dz) || 1;
        b.los = wallDist({ x: b.x, y: 1.4, z: b.z }, { x: dx / l, y: ey / l, z: dz / l }, l) >= l - 0.6;
      }
    }
    const tg = b.tg;
    let sp = 0,
      ax = 0,
      az = 0,
      face = b.yaw;
    if (tg && tg.alive) {
      const dx = tg.x - b.x,
        dz = tg.z - b.z,
        d = b.td || 1;
      face = M.atan2(-dx, -dz);
      if (b.zomb) {
        sp = b.sp;
        ax = dx / d;
        az = dz / d;
        if (d < 1.7) {
          sp = 0;
          b.fireT -= dt;
          if (b.fireT <= 0) {
            b.fireT = 0.9;
            dmgActor(tg, 8 + wave * 0.8, b);
          }
        }
      } else {
        b.sf -= dt;
        if (b.sf <= 0) {
          b.sf = 1 + rnd() * 1.5;
          b.sd = rnd() < 0.5 ? -1 : 1;
        }
        if (!b.los || d > 26) {
          sp = b.sp;
          ax = dx / d;
          az = dz / d;
        } else if (d < 9) {
          sp = b.sp * 0.7;
          ax = -dx / d;
          az = -dz / d;
        } else {
          sp = b.sp * 0.55;
          ax = (-dz / d) * b.sd;
          az = (dx / d) * b.sd;
        }
        if (b.los && d < 60) {
          b.fireT -= dt;
          if (b.fireT <= 0) {
            b.fireT = [0.7, 0.5, 0.35][S.diff] * (0.8 + rnd() * 0.6);
            botShoot(b, tg, d);
          }
        }
      }
    } else {
      b.wt -= dt;
      if (b.wt <= 0) {
        b.wt = 2 + rnd() * 3;
        b.wa = rnd() * PI * 2;
      }
      sp = b.sp * 0.5;
      ax = M.sin(b.wa);
      az = M.cos(b.wa);
      face = M.atan2(-ax, -az);
    }
    if (b.avoidT > 0) {
      b.avoidT -= dt;
      const c = M.cos(1.3 * b.ad),
        s = M.sin(1.3 * b.ad),
        nx = ax * c - az * s,
        nz = ax * s + az * c;
      ax = nx;
      az = nz;
    }
    const ox = b.x,
      oz = b.z;
    b.x += ax * sp * dt;
    b.z += az * sp * dt;
    for (const o of bots) {
      if (o === b || !o.alive) continue;
      const dx = b.x - o.x,
        dz = b.z - o.z,
        dd = dx * dx + dz * dz;
      if (dd < 0.64 && dd > 1e-4) {
        const d = M.sqrt(dd);
        b.x += (dx / d) * (0.8 - d) * 0.5;
        b.z += (dz / d) * (0.8 - d) * 0.5;
      }
    }
    push(b, 0.45);
    const mv = M.hypot(b.x - ox, b.z - oz);
    if (sp > 0 && mv < sp * dt * 0.35) {
      b.stk += dt;
      if (b.stk > 0.35) {
        b.stk = 0;
        b.avoidT = 1.1;
        b.ad = rnd() < 0.5 ? -1 : 1;
      }
    } else b.stk = 0;
    let dy = face - b.yaw;
    dy = M.atan2(M.sin(dy), M.cos(dy));
    b.yaw += dy * M.min(1, dt * 8);

    m.position.set(b.x, 0.025, b.z);
    m.rotation.y = b.yaw;
    b.ph += mv * 2.4;
    b.p.pose(b.ph, mv > 0.001 ? 0.86 : 0, b.zomb ? 0.1 * Math.sin(b.ph) : 0);
  }
  /* ---------- update ---------- */
  function look(dx, dy) {
    const f = 1 - smooth(ads) * (cur === 1 ? 0.74 : 0.5);
    pl.yaw -= dx * 0.0022 * S.sens * f;
    pl.pitch = clamp(pl.pitch - dy * 0.0022 * S.sens * f, -1.45, 1.45);
  }
  let jdx = 0,
    jdy = 0;
  function update(dt) {
    clock += dt;
    const w = W[cur];
    if (pl.alive) {
      let fx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + jdx,
        fz = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0) + jdy;
      if (keys.ArrowLeft) pl.yaw += dt * 2;
      if (keys.ArrowRight) pl.yaw -= dt * 2;
      if (keys.ArrowUp) pl.pitch = M.min(1.45, pl.pitch + dt * 1.5);
      if (keys.ArrowDown) pl.pitch = M.max(-1.45, pl.pitch - dt * 1.5);
      const l = M.hypot(fx, fz);
      if (l > 1) {
        fx /= l;
        fz /= l;
      }
      moving = l > 0.1;
      sprinting = moving && (keys.ShiftLeft || keys.ShiftRight || tSprint) && fz <= 0 && !zoom;
      const spd = sprinting ? 10.2 : zoom ? 2.6 : 4.8,
        sy = M.sin(pl.yaw),
        cy = M.cos(pl.yaw);
      pl.x += (fx * cy + fz * sy) * spd * dt;
      pl.z += (-fx * sy + fz * cy) * spd * dt;
      if (keys.Space && pl.y <= 0.01) {
        pl.vy = 6.8;
      }
      pl.vy -= 19 * dt;
      pl.y += pl.vy * dt;
      if (pl.y < 0) {
        pl.y = 0;
        pl.vy = 0;
      }
      push(pl, 0.4);
      if (moving && pl.y < 0.05) {
        stepD += spd * dt;
        bob += spd * dt * 1.7;
        if (stepD > (sprinting ? 2.4 : 2)) {
          stepD = 0;
          snd('st', 1);
        }
      }
      fireT -= dt;
      if (reloadT > 0) {
        reloadT -= dt;
        if (reloadT <= 0) {
          const n = M.min(w.max - w.mag, w.res);
          w.mag += n;
          w.res -= n;
        }
      }
      if (trig && !sprinting && (w.auto || semi)) shoot();
      for (const p of pick) {
        if (!p.on) continue;
        if (M.hypot(p.x - pl.x, p.z - pl.z) < 1.5) {
          if (p.t === 0) {
            if (pl.hp >= 100) continue;
            pl.hp = M.min(100, pl.hp + 50);
            msg('+HP', 800);
          } else if (p.t === 1) {
            if (pl.ar >= 100) continue;
            pl.ar = M.min(100, pl.ar + 50);
            msg('+ARMOR', 800);
          } else {
            W.forEach((x, i) => (x.res += M.ceil(WD[i].res * 0.5)));
            msg('+AMMO', 800);
          }
          p.on = false;
          p.m.visible = false;
          p.rt = 25;
          snd('rl', 1);
        }
      }
    } else {
      moving = false;
      eh = M.max(0.4, eh - dt * 2);
      deadT -= dt;
      if (deadT <= 0) {
        if (mode === 'zom') {
          over('GAME OVER', 'Kamu bertahan sampai wave ' + wave);
          return;
        }
        const s = pickSpawn(40);
        Object.assign(pl, { x: s[0], z: s[1], y: 0, vy: 0, hp: 100, ar: 50, alive: true });
        W = WD.map((x) => Object.assign({}, x, { mag: x.max, res: x.res }));
        selW(+$('weaponPick').value);
        eh = 1.65;
        fireT = 0.5;
        msg('RESPAWN', 900);
      } else if (deadT < 3) T(E.msg, 'RESPAWN ' + M.ceil(deadT));
    }
    for (const p of pick)
      if (!p.on) {
        p.rt -= dt;
        if (p.rt <= 0) {
          p.on = true;
          p.m.visible = true;
        }
      } else {
        p.m.rotation.y += dt * 2;
        p.m.position.y = 0.9 + M.sin(clock * 3 + p.x) * 0.12;
      }
    for (const b of bots) b.remote ? updRemote(b, dt) : updBot(b, dt);
    netTick(dt);
    for (const o of barrels) {
      if (!o.alive) {
        o.rt -= dt;
        if (o.rt <= 0 && st === 'play') {
          o.alive = true;
          o.m.visible = true;
          o.fuse = -1;
        }
      } else if (o.fuse > 0) {
        o.fuse -= dt;
        if (o.fuse <= 0) boom(o, pl);
      }
    }
    for (const p of PP) {
      if (p.l <= 0) continue;
      p.l -= dt;
      if (p.l <= 0) {
        p.s.visible = false;
        continue;
      }
      p.vy += p.g * dt;
      const s = p.s;
      s.position.x += p.vx * dt;
      s.position.y = M.max(0.05, s.position.y + p.vy * dt);
      s.position.z += p.vz * dt;
      const f = p.l / p.m;
      s.scale.setScalar(p.sz + p.gr * (1 - f));
      s.material.opacity = p.op * f;
    }
    for (const t of TR)
      if (t.t > 0) {
        t.t -= dt;
        if (t.t <= 0) t.l.visible = false;
      }
    // mode logic
    if (mode === 'zom') {
      let az = 0;
      for (const b of bots) if (b.zomb && b.alive) az++;
      if (waveLeft > 0) {
        spT -= dt;
        if (spT <= 0) {
          const b = bots.find((z) => !z.alive && (z.free || z.dieT > 4));
          if (b) {
            b.mx = 60 + wave * 12 > 200 ? 200 : 60 + wave * 12;
            const s = pickSpawn(35);
            spawnBot(b);
            b.x = s[0] + (rnd() - 0.5) * 4;
            b.z = s[1] + (rnd() - 0.5) * 4;
            waveLeft--;
            spT = 0.6;
          }
        }
      } else if (az === 0) {
        waveT -= dt;
        if (waveT <= 0) {
          wave++;
          waveLeft = 5 + wave * 3;
          waveT = 4;
          pl.hp = M.min(100, pl.hp + 25);
          msg('WAVE ' + wave, 2000);
        }
      }
      T(E.tm, 'WAVE ' + wave);
      T(E.tmode, 'ZOMBIE SURVIVAL');
      T(E.tsc, 'Sisa: ' + (az + waveLeft) + '  Skor: ' + pl.score);
    } else {
      if (mode === 'mp') {
        if (roomHost()) {
          time -= dt;
        } else {
          /* timer follows the room host */
        }
      } else time -= dt;
      if (time <= 0) {
        const a = mode === 'tdm' ? ts[1] >= ts[2] : ALL.slice().sort((x, y) => y.k - x.k)[0] === pl;
        fin(a);
        return;
      }
      const m = M.ceil(time);
      T(E.tm, ((m / 60) | 0) + ':' + ('0' + (m % 60)).slice(-2));
      T(E.tmode, mode === 'dm' ? 'DM · 20' : mode === 'mp' ? 'ONLINE · 15' : 'TIM · 30');
      T(
        E.tsc,
        mode === 'tdm'
          ? 'Biru ' + ts[1] + ' - ' + ts[2] + ' Merah'
          : 'Kill: ' +
              pl.k +
              (mode === 'mp'
                ? ' · Pemain: ' + (bots.filter((b) => b.remote && b.pp && b.pp.mp === 1).length + 1)
                : ''),
      );
    }
    camUpdate(dt);
    hudUpdate(dt);
  }
  let walkFov = 75;
  function camUpdate(dt) {
    const w = W[cur] || WD[0],
      optic = sights[cur];
    const raising = zoom && pl.alive && reloadT <= 0;
    const previous = ads;
    ads = clamp(ads + (dt * (raising ? 1 : -1.38)) / optic.duration, 0, 1);
    if (previous < 0.9 && ads >= 0.9) snd('settle', 0.88);
    // Lift, then bring the eye to the sight. The same timeline runs backwards
    // when the player releases aim before the animation has settled.
    const sniper = cur === 1,
      lift = smooth(ads / (sniper ? 0.75 : 1)),
      focus = smooth((ads - 0.08) / 0.92),
      glass = smooth((ads - (sniper ? 0.62 : 0.54)) / (sniper ? 0.34 : 0.42));
    walkFov += ((sprinting ? 88 : 75) - walkFov) * (1 - M.exp(-12 * dt));
    const scopedFov = software && sniper ? 21.72 : optic.fov;
    cam.fov = walkFov + (scopedFov - walkFov) * (sniper ? 0.26 * lift + 0.74 * glass : focus);
    cam.updateProjectionMatrix();
    postMaterial.uniforms.focus.value = focus;
    postMaterial.uniforms.lens.value = sniper ? glass : 0;
    shake = M.max(0, shake - dt * 2.2);
    const sk = shake * 0.15;
    cam.position.set(
      pl.x + (rnd() - 0.5) * sk,
      pl.y + eh + M.sin(bob) * 0.04 * (moving ? 1 : 0) * (1 - 0.78 * lift) + (rnd() - 0.5) * sk,
      pl.z + (rnd() - 0.5) * sk,
    );
    cam.rotation.set(pl.pitch, pl.yaw, pl.alive ? 0 : 0.8 * (1 - eh / 1.65));
    playerBody(dt);
    gunRoot.visible = pl.alive && !third && (!sniper || glass < 0.56);
    kick = M.max(0, kick - dt * 7);
    sightHUD.show(cur, glass, kick);
    const arc = 4 * lift * (1 - lift);
    let gy = 0,
      rx = kick * (0.12 - 0.087 * lift) - 0.052 * arc,
      rz = -0.132 * arc;
    if (reloadT > 0) {
      const s = M.sin((1 - reloadT / w.rt) * PI);
      gy = -s * 0.22;
      rx += s * 0.5;
      rz = s * 0.4;
    }
    const p = WD[cur].pos,
      bx = M.sin(bob) * 0.012 * (moving ? 1 : 0),
      by = M.abs(M.cos(bob)) * 0.01 * (moving ? 1 : 0);
    const sprint = sprinting ? 1 - lift : 0;
    gunRoot.position.set(
      (p[0] * clamp(cam.aspect * 1.24, 0.5, 1) + bx) * (1 - lift),
      (p[1] + by) * (1 - lift) - optic.y * lift + gy - 0.05 * sprint + 0.012 * arc,
      p[2] + (optic.z - p[2]) * lift + kick * (0.046 - 0.03 * lift) - 0.024 * arc,
    );
    gunRoot.rotation.set(rx + sprint * 0.25, sprint * 0.3 + 0.03 * arc, rz);
    E.cross.style.opacity = 1 - smooth(ads / 0.6);
    E.cross.style.display = ads >= 0.6 ? 'none' : 'block';
    torch.intensity = flOn && pl.alive ? 2.6 : 0;
    flashT -= dt;
    const fl = flashT > 0;
    mf.visible = fl;
    mfl.intensity = fl ? 2.5 : 0;
    if (fl) {
      mf.rotation.z = rnd() * 6;
      mf.scale.setScalar(0.7 + rnd() * 0.7);
    }
  }
  function hudUpdate(dt) {
    const w = W[cur];
    hitT = M.max(0, hitT - dt);
    hurt = M.max(0, hurt - dt * 0.8);
    $('bz').classList.toggle('engaged', zoom);
    $('bz').setAttribute('aria-pressed', String(zoom));
    E.hitm.style.opacity = hitT > 0 ? 1 : 0;
    E.vig.style.opacity = M.min(1, hurt + (pl.hp < 30 && pl.alive ? 0.25 + 0.2 * M.sin(clock * 6) : 0));
    const hp = M.max(0, M.ceil(pl.hp));
    T(E.hpt, hp);
    E.hpb.style.width = hp + '%';
    E.hpb.closest('.vital').classList.toggle('low', hp <= 30);
    T(E.art, M.ceil(pl.ar));
    E.arb.style.width = pl.ar + '%';
    T(E.am, reloadT > 0 ? '--' : w.mag);
    T(E.ar, ' / ' + w.res);
    T(E.wn, w.n);
    E.cross.style.setProperty(
      '--g',
      6 + (moving ? (sprinting ? 16 : 8) : 0) + w.spr * 300 * (zoom ? 0.4 : 1) + 'px',
    );

    if (++mmF % 3 === 0) mini();
    if (keys.Tab || sbT > 0) {
      E.sb.style.display = 'block';
      if (mmF % 20 === 0) E.sbt.innerHTML = sbHTML();
    } else E.sb.style.display = 'none';
  }
  function sbHTML() {
    let h = '<tr><th>NAMA</th><th>K</th><th>D</th></tr>';
    for (const a of ALL.filter((a) => !a.zomb).sort((a, b) => b.k - a.k))
      h +=
        '<tr class="' +
        (a === pl ? 'me' : a.team === pl.team && mode === 'tdm' ? 'al' : '') +
        '"><td>' +
        esc(a.name) +
        '</td><td>' +
        a.k +
        '</td><td>' +
        a.d +
        '</td></tr>';
    if (mode === 'zom') h += '<tr><td>SKOR</td><td colspan="2">' + pl.score + '</td></tr>';
    return h;
  }
  function mini() {
    const g = mmc;
    g.save();
    g.fillStyle = '#214459';
    g.fillRect(0, 0, 360, 214);
    g.translate(180, 115);
    g.rotate(pl.yaw);
    g.scale(3.1, 3.1);
    g.translate(-pl.x, -pl.z);
    g.fillStyle = '#344352';
    g.fillRect(-90, -90, 180, 180);
    g.fillStyle = '#82888a';
    for (const n of [-60, 0, 60]) {
      g.fillRect(-90, n - 6, 180, 12);
      g.fillRect(n - 6, -90, 12, 180);
    }
    g.fillStyle = '#42675c';
    g.fillRect(-89, -90, 16, 180);
    for (const b of B) {
      const w = b.x1 - b.x0,
        h = b.z1 - b.z0;
      if (w < 1.1 || h < 1.1) continue;
      g.fillStyle = b.y1 > 4 ? '#182433' : '#4e5862';
      g.fillRect(b.x0, b.z0, w, h);
      if (b.y1 > 4) {
        g.strokeStyle = '#91a5aa';
        g.lineWidth = 0.39;
        g.strokeRect(b.x0, b.z0, w, h);
      }
    }
    for (const p of pick)
      if (p.on) {
        g.fillStyle = ['#4cffa2', '#62d5ff', '#ffbf3f'][p.t];
        g.fillRect(p.x - 0.86, p.z - 0.86, 1.72, 1.72);
      }
    for (const b of bots) {
      if (!b.alive) continue;
      g.fillStyle = b.zomb ? '#affb63' : b.team === pl.team ? '#65bdff' : '#ff574f';
      g.beginPath();
      g.arc(b.x, b.z, 1.46, 0, PI * 2);
      g.fill();
      g.strokeStyle = '#122335';
      g.lineWidth = 0.55;
      g.stroke();
    }
    g.restore();
    g.fillStyle = '#f6fdff';
    g.strokeStyle = '#0c1826';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(180, 97);
    g.lineTo(191, 125);
    g.lineTo(180, 121);
    g.lineTo(169, 125);
    g.closePath();
    g.stroke();
    g.fill();
    g.font = 'bold 19px sans-serif';
    g.textAlign = 'center';
    const nx = 180 + Math.sin(pl.yaw) * 91,
      ny = 111 - Math.cos(pl.yaw) * 91;
    g.strokeText('N', nx, ny + 6);
    g.fillText('N', nx, ny + 6);
  }

  /* ---------- rank progression ---------- */
  const RANKS = [
    { name: 'BRONZE I', xp: 0, icon: '⬡' },
    { name: 'BRONZE II', xp: 100, icon: '⬡' },
    { name: 'SILVER I', xp: 250, icon: '◇' },
    { name: 'SILVER II', xp: 450, icon: '◇' },
    { name: 'GOLD I', xp: 700, icon: '✦' },
    { name: 'GOLD II', xp: 1000, icon: '✦' },
    { name: 'PLATINUM', xp: 1400, icon: '✧' },
    { name: 'DIAMOND', xp: 1900, icon: '◆' },
    { name: 'MASTER', xp: 2600, icon: '♛' },
    { name: 'LEGEND', xp: 3500, icon: '★' },
  ];
  let rankXP = 0;
  try {
    rankXP = Math.max(0, Number(localStorage.getItem('warzone-rank-xp')) || 0);
  } catch (e) {}
  function rankInfo() {
    let i = 0;
    for (let n = 0; n < RANKS.length; n++) if (rankXP >= RANKS[n].xp) i = n;
    const cur = RANKS[i],
      next = RANKS[i + 1],
      progress = next ? clamp(((rankXP - cur.xp) / (next.xp - cur.xp)) * 100, 0, 100) : 100;
    return { cur, next, progress, needed: next ? next.xp - cur.xp : 0 };
  }

  const MISSION_KEY = 'warzone-daily-missions';
  function dailyData() {
    const day = new Date().toISOString().slice(0, 10);
    let d;
    try {
      d = JSON.parse(localStorage.getItem(MISSION_KEY) || 'null');
    } catch (e) {}
    if (!d || d.day !== day) d = { day, kills: 0, matches: 0, wins: 0 };
    return d;
  }
  let daily = dailyData();
  function saveDaily() {
    try {
      localStorage.setItem(MISSION_KEY, JSON.stringify(daily));
    } catch (e) {}
  }
  function addLeaderboard(win, mvp) {
    let rows = [];
    try {
      rows = JSON.parse(localStorage.getItem('warzone-local-leaderboard') || '[]');
    } catch (e) {}
    rows.push({
      name: pl.name,
      k: pl.k,
      d: pl.d,
      score: pl.score,
      win: !!win,
      mvp: mvp || '—',
      date: new Date().toLocaleDateString('id-ID'),
    });
    rows.sort((a, b) => b.score - a.score || b.k - a.k);
    try {
      localStorage.setItem('warzone-local-leaderboard', JSON.stringify(rows.slice(0, 10)));
    } catch (e) {}
  }
  function showLeaderboard() {
    let rows = [];
    try {
      rows = JSON.parse(localStorage.getItem('warzone-local-leaderboard') || '[]');
    } catch (e) {}
    $('featureTitle').textContent = 'LEADERBOARD';
    $('featurePanel').innerHTML =
      '<p style="color:#9daab7">Lokal di perangkat ini · 10 match terbaik</p>' +
      (rows.length
        ? '<table style="width:100%"><tr><th>#</th><th>Pemain</th><th>Skor</th><th>K</th></tr>' +
          rows
            .map(
              (r, i) =>
                '<tr><td>' +
                (i + 1) +
                '</td><td>' +
                esc(r.name) +
                '</td><td>' +
                r.score +
                '</td><td>' +
                r.k +
                '</td></tr>',
            )
            .join('') +
          '</table>'
        : 'Belum ada hasil match.');
    show('feature');
  }
  function showMissions() {
    $('featureTitle').textContent = 'MISI HARIAN';
    $('featurePanel').innerHTML =
      '<p>Eliminasi 10 musuh: <b>' +
      Math.min(10, daily.kills) +
      '/10</b></p><p>Mainkan 2 match: <b>' +
      Math.min(2, daily.matches) +
      '/2</b></p><p>Menangkan 1 match: <b>' +
      Math.min(1, daily.wins) +
      '/1</b></p><p class="h">Misi direset otomatis setiap hari.</p>';
    show('feature');
  }

  function renderRank() {
    const r = rankInfo();
    $('rankName').textContent = r.cur.name;
    $('rankMeta').textContent = r.next ? rankXP + ' / ' + r.next.xp + ' XP' : rankXP + ' XP';
    $('rankFill').style.width = r.progress + '%';
  }
  function awardRankXP(win) {
    const earned = Math.max(20, pl.k * 25 + Math.floor(pl.score / 20) + (win ? 100 : 0));
    rankXP += earned;
    try {
      localStorage.setItem('warzone-rank-xp', String(rankXP));
    } catch (e) {}
    renderRank();
    return earned;
  }
  renderRank();
  $('showMissions').onclick = showMissions;
  $('showLeaderboard').onclick = showLeaderboard;
  $('featureClose').onclick = () => show('menu');
  /* ---------- flow ---------- */
  function show(id) {
    document.querySelectorAll('.ov').forEach((o) => o.classList.remove('on'));
    document.body.classList.toggle('playing', !id && st === 'play');
    if (!id) fitHud();
    if (id) {
      if (hudEditing) $('hudedit').click();
      $(id).classList.add('on');
      $(id).scrollTop = 0;
      $('sb').style.display = 'none';
    }
  }
  function lockPtr() {
    if (touch) return;
    try {
      const p = cv.requestPointerLock();
      if (p && p.catch)
        p.catch(() => {
          noLock = true;
        });
    } catch (e) {
      noLock = true;
    }
  }
  function fs() {
    try {
      const e = document.documentElement;
      if (!document.fullscreenElement) (e.requestFullscreen || e.webkitRequestFullscreen).call(e)?.catch(() => {});
    } catch (x) {}
  }
  function resetControls() {
    for (const k in keys) keys[k] = false;
    jdx = jdy = 0;
    jid = null;
    if (typeof lookPointers !== 'undefined') lookPointers.clear();
    if (kn) kn.style.display = 'none';
    trig = false;
    semi = true;
    tSprint = false;
    clearSight();
    $('bs').style.background = '';
  }
  function start(m) {
    if (m === 'mp' && !RM) {
      $('mpst').textContent = 'Hubungkan ke room dulu.';
      return;
    }
    resetControls();
    aInit();
    mode = m;
    Object.assign(pl, {
      x: -60.9,
      y: 0,
      z: 24,
      vy: 0,
      yaw: -0.025,
      pitch: 0.024,
      hp: 100,
      ar: 50,
      alive: true,
      k: 0,
      d: 0,
      score: 0,
      team: m === 'dm' || m === 'mp' ? 0 : 1,
      name: cleanName(),
    });
    W = WD.map((w) => Object.assign({}, w, { mag: w.max, res: w.res }));
    fireT = reloadT = 0;
    deadT = 0;
    eh = 1.65;
    hurt = 0;
    ts = [0, 0, 0];
    time = 300;
    wave = 0;
    waveLeft = 0;
    waveT = 2;
    trig = false;
    semi = true;
    barrels.forEach((b) => {
      b.alive = true;
      b.m.visible = true;
      b.fuse = -1;
    });
    pick.forEach((p) => {
      p.on = true;
      p.m.visible = true;
    });
    if (m === 'mp') {
      const peers = RM.peers()
        .map((p) => p.presence)
        .filter((p) => p?.mp === 1);
      const free = SP.filter(([x, z]) => peers.every((p) => Math.hypot(x - p.x, z - p.z) > 18));
      const locations = free.length ? free : SP;
      const p = locations[Math.floor(Math.random() * locations.length)];
      pl.x = p[0];
      pl.z = p[1];
    }
    clock = 0;
    bob = 0;
    walkFov = 75;
    flOn = false;
    $('bl').classList.remove('engaged');
    sbT = 0;
    spT = 0;
    shake = kick = hitT = flashT = 0;
    $('roomhud').textContent = '';
    equip();
    setupBots();
    selW(+$('weaponPick').value);
    mini();
    $('feed').innerHTML = '';
    st = 'play';
    camUpdate(0);
    hudUpdate(0);
    if (m === 'mp') mpEnter();
    else mpLeave();
    hadLock = false;
    show(null);
    $('hud').style.display = 'block';
    gunRoot.visible = true;
    applyQ();
    lockPtr();
    if (touch) fs();
    if (m !== 'mp') msg(m === 'zom' ? 'BERTAHAN HIDUP!' : 'COSTA LUZ', 1250);
  }
  function pause() {
    if (st !== 'play') return;
    sbT = 0;
    mdown = 0;
    st = 'pause';
    resetControls();
    try {
      document.exitPointerLock();
    } catch (e) {}
    $('sbp').innerHTML = sbHTML();
    show('pause');
  }
  function resume() {
    if (st !== 'pause') return;
    st = 'play';
    show(null);
    lockPtr();
  }
  function toMenu() {
    mpLeave();
    leaveLobby();
    st = 'menu';
    $('hud').style.display = 'none';
    clearSight();
    gunRoot.visible = false;
    try {
      document.exitPointerLock();
    } catch (e) {}
    show('menu');
  }
  function over(t, s) {
    if (st === 'over') return;
    const win = t === 'VICTORY';
    const earned = awardRankXP(win);
    daily.matches++;
    if (win) daily.wins++;
    saveDaily();
    const mvp = [...ALL].filter((a) => !a.zomb).sort((a, b) => (b.k || 0) - (a.k || 0))[0] || pl;
    addLeaderboard(win, mvp.name);
    mpLeave();
    st = 'over';
    trig = false;
    try {
      document.exitPointerLock();
    } catch (e) {}
    $('hud').style.display = 'none';
    clearSight();
    gunRoot.visible = false;
    $('ovt').textContent = t;
    $('ovs').innerHTML =
      '<p>Operator: <b>' +
      esc(operatorName) +
      '</b></p><p>Kill: <b>' +
      pl.k +
      '</b> · Mati: <b>' +
      pl.d +
      '</b> · Skor: <b>' +
      pl.score +
      '</b></p><p style="color:#ffc45b;font-weight:900">+' +
      earned +
      ' RANK XP</p><p style="color:#ffd66b;font-weight:900">MVP MATCH: ' +
      esc(mvp.name) +
      ' · ' +
      (mvp.k || 0) +
      ' KILL</p><p class="h">' +
      s +
      '</p>';
    show('over');
  }
  let setFrom = 'menu';
  $('set1').onclick = () => {
    setFrom = 'menu';
    show('settings');
  };
  $('set2').onclick = () => {
    setFrom = 'pause';
    show('settings');
  };
  $('back').onclick = () => show(setFrom);
  $('resume').onclick = resume;
  $('quit').onclick = toMenu;
  $('tomenu').onclick = toMenu;
  $('again').onclick = () => {
    if (mode === 'mp' && !roomReady) {
      toMenu();
      $('mpb').click();
    } else start(mode);
  };
  const modes = ['dm', 'tdm', 'zom', 'mp'],
    mNames = ['DEATHMATCH', 'TEAM DEATHMATCH', 'ZOMBIE SURVIVAL', 'ONLINE'],
    mIcons = ['target', 'team', 'skull', 'globe'];
  let chosen = 0;
  function choose(n) {
    chosen = (n + 4) % 4;
    $('modeName').textContent = mNames[chosen];
    $('modeIcon').innerHTML = icon(mIcons[chosen]);
    $('playLabel').textContent = chosen === 3 ? 'PILIH ROOM' : 'MULAI MAIN';
    $('mpb').style.display = chosen === 3 ? 'none' : '';
    document
      .querySelectorAll('[data-mode]')
      .forEach((el) => el.classList.toggle('active', el.dataset.mode === modes[chosen]));
  }
  $('modePrev').onclick = () => choose(chosen - 1);
  $('modeNext').onclick = () => choose(chosen + 1);
  $('modeOpen').onclick = () => show('modes');
  document.querySelectorAll('[data-mode]').forEach(
    (el) =>
      (el.onclick = () => {
        choose(modes.indexOf(el.dataset.mode));
        show('menu');
      }),
  );
  document.querySelectorAll('[data-close]').forEach((el) => (el.onclick = () => show('menu')));
  $('playBtn').onclick = () => (chosen === 3 ? $('mpb').click() : start(modes[chosen]));
  $('home').onclick = () => show('modes');
  $('infoBtn').onclick = () => show('guide');
  $('graphicsBtn').onclick = () => $('set1').click();
  $('viewPick').onchange = (e) => changeView(e.target.value);
  changeView(S.view);
  function setPhase(s) {
    S.phase = s;
    write('phase', s);
    $('phaseLabel').textContent = $('timePick').selectedOptions[0].textContent.toUpperCase();
  }
  $('timePick').onchange = (e) => setPhase(e.target.value);
  setPhase(S.phase);
  for (const el of [$('diff0'), $('diff')]) {
    el.value = S.diff;
    el.onchange = () => {
      $('diff0').value = $('diff').value = el.value;
      S.diff = +el.value;
      write('diff', S.diff);
    };
  }
  $('qual').onchange = (e) => {
    S.q = +e.target.value;
    write('q', S.q);
    applyQ();
  };
  for (const k of ['vol', 'sens']) {
    $(k).value = read(k, S[k]);
    S[k] = +$(k).value;
    $(k).oninput = (e) => {
      S[k] = +e.target.value;
      write(k, S[k]);
    };
  }
  choose(0);
  // Reuse the exact gameplay geometry in the rotating equipment view.
  const studio = new THREE.Scene(),
    lens = new THREE.PerspectiveCamera(28, 1, 0.01, 32);
  const keyLight = new THREE.DirectionalLight(0xffe2cb, 2.03),
    rim = new THREE.DirectionalLight(0x6de7ff, 3.42),
    edge = new THREE.DirectionalLight(0xff7958, 2.29);
  keyLight.position.set(2, 3, 2);
  rim.position.set(-1, 1, -1);
  edge.position.set(2, 1, -3);
  studio.add(new THREE.HemisphereLight(0xc8dfff, 0xad7258, 0.62), keyLight, rim, edge);
  studio.background = new THREE.Color(0.021, 0.038, 0.064);
  const stage = mesh(
    studio,
    new THREE.CylinderGeometry(0.96, 1.1, 0.075, 64),
    paintedFloor(),
    0,
    -0.047,
    0,
    false,
  );
  function paintedFloor() {
    return new THREE.MeshStandardMaterial({ color: 0x020409, metalness: 0.2, roughness: 0.56 });
  }
  const ring = mesh(
    studio,
    new THREE.RingGeometry(0.902, 0.915, 96),
    new THREE.MeshBasicMaterial({ color: 0xff5839 }),
    0,
    -0.006,
    0,
    false,
  );
  ring.rotation.x = -PI / 2;
  const shade = mesh(
    studio,
    new THREE.PlaneGeometry(1.3, 0.74),
    new THREE.MeshBasicMaterial({
      map: glow,
      color: 0x000000,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
    0,
    0.005,
    0,
    false,
  );
  shade.rotation.x = -PI / 2;
  let preview,
    gunOnly = false,
    rotation = 0,
    drag = null;
  function refreshKit() {
    operatorName = $('operatorPick').value;
    weaponSkin = $('skinPick').value;
    write('operator', operatorName);
    write('weapon-skin', weaponSkin);
    const i = +$('weaponPick').value;
    write('first-weapon', i);
    if (preview) studio.remove(preview.g);
    preview = operator(studio, operatorName, weaponSkin, i);
    preview.g.visible = !gunOnly;
    if (gunOnly) {
      studio.remove(preview.g);
      const pivot = new THREE.Group(),
        gun = mesh(pivot, gunGeometry(weaponSkin, i), gunMat, 0, 0, [0.15, 0.33, 0.22, 0.074][i]);
      gun.rotation.z = -0.14;
      studio.add(pivot);
      preview = { g: pivot };
    }
    stage.visible = shade.visible = ring.visible = !gunOnly;
    $('loadTitle').textContent = gunOnly ? $('skinPick').selectedOptions[0].textContent : operatorName;
    $('focusGun').textContent = gunOnly ? 'LIHAT OPERATOR' : 'LIHAT SENJATA';
  }
  $('operatorPick').value = read('operator', 'RANGER');
  if (!$('operatorPick').value) $('operatorPick').value = 'RANGER';
  $('skinPick').value = read('weapon-skin', 'DEFAULT');
  if (!$('skinPick').value) $('skinPick').value = 'DEFAULT';
  $('weaponPick').value = read('first-weapon', '0');
  if (!$('weaponPick').value) $('weaponPick').value = '0';
  for (const id of ['operatorPick', 'skinPick', 'weaponPick']) $(id).onchange = refreshKit;
  $('focusGun').onclick = () => {
    gunOnly = !gunOnly;
    rotation = 0;
    refreshKit();
  };
  $('loadBtn').onclick = () => {
    gunOnly = false;
    rotation = 0;
    show('loadout');
    refreshKit();
  };
  const spin = $('spin');
  spin.onpointerdown = (e) => {
    drag = e.clientX;
    spin.setPointerCapture(e.pointerId);
  };
  spin.onpointermove = (e) => {
    if (drag === null) return;
    rotation += (e.clientX - drag) * 0.015;
    drag = e.clientX;
  };
  spin.onpointerup = spin.onpointercancel = spin.onlostpointercapture = () => (drag = null);
  function renderKit(t) {
    const r = spin.getBoundingClientRect(),
      w = innerWidth,
      h = innerHeight;
    const cx = r.x + r.width * 0.5,
      cy = r.y + r.height * 0.455;
    const size = gunOnly ? [1.13, 1.57, 1.29, 0.58][+$('weaponPick').value] : 1.08;
    const meters = Math.max(((gunOnly ? 0.58 : 2.3) * h) / r.height, ((size * h) / r.width) * 1.14);
    const dist = meters / (2 * Math.tan((14 * PI) / 180));
    lens.position.set(0, gunOnly ? 0.02 : 1.04, dist);
    lens.lookAt(0, gunOnly ? 0 : 0.913, 0);
    lens.setViewOffset(w, h, w * 0.5 - cx, h * 0.5 - cy, w, h);
    preview.g.rotation.y = (gunOnly ? -PI / 2 : PI - 0.37) + rotation + 0.073 * Math.sin(t * 0.00078);
    if (!gunOnly) preview.pose(t * 0.004, 0, -0.084);
    present(studio, lens, 0.86);
  }
  refreshKit();

  // Custom crosshair: sliders and a small drawing pad, saved locally per device.
  const crossDefault = { size: 9, thick: 2, gap: 4, color: '#ffffff', alpha: 100, dot: false, paths: [] };
  let crossCfg = { ...crossDefault };
  try {
    const saved = JSON.parse(localStorage.getItem('warzone-crosshair') || 'null');
    if (saved) crossCfg = { ...crossDefault, ...saved };
  } catch (e) {}
  const liveCross = $('crossLive'),
    liveCtx = liveCross.getContext('2d');
  const previewCross = $('crossPreview'),
    previewCtx = previewCross.getContext('2d');
  const drawPad = $('crossDraw'),
    drawCtx = drawPad.getContext('2d');
  let drawing = false,
    currentPath = null,
    usingDraw = !!crossCfg.draw;
  function saveCross() {
    crossCfg.draw = usingDraw;
    try {
      localStorage.setItem('warzone-crosshair', JSON.stringify(crossCfg));
    } catch (e) {}
  }
  function drawCross(ctx, canvas, preview = false) {
    const w = canvas.width,
      h = canvas.height,
      cx = w / 2,
      cy = h / 2,
      scale = preview ? 1 : 1;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = clamp(crossCfg.alpha / 100, 0.1, 1);
    ctx.strokeStyle = crossCfg.color;
    ctx.fillStyle = crossCfg.color;
    ctx.lineWidth = crossCfg.thick;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (usingDraw && crossCfg.paths.length) {
      const factor = crossCfg.size / 50;
      for (const path of crossCfg.paths) {
        if (!path.length) continue;
        ctx.beginPath();
        path.forEach((p, i) => {
          const x = p[0] * factor,
            y = p[1] * factor;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        });
        ctx.stroke();
      }
    } else {
      const g = crossCfg.gap * scale,
        l = crossCfg.size * scale;
      ctx.beginPath();
      ctx.moveTo(0, -g);
      ctx.lineTo(0, -g - l);
      ctx.moveTo(0, g);
      ctx.lineTo(0, g + l);
      ctx.moveTo(-g, 0);
      ctx.lineTo(-g - l, 0);
      ctx.moveTo(g, 0);
      ctx.lineTo(g + l, 0);
      ctx.stroke();
    }
    if (crossCfg.dot) {
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1, crossCfg.thick), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  function refreshCross() {
    drawCross(liveCtx, liveCross);
    drawCross(previewCtx, previewCross);
    drawDrawPad();
  }
  function drawDrawPad() {
    drawCtx.clearRect(0, 0, 220, 220);
    drawCtx.strokeStyle = '#344352';
    drawCtx.lineWidth = 1;
    drawCtx.beginPath();
    drawCtx.moveTo(110, 0);
    drawCtx.lineTo(110, 220);
    drawCtx.moveTo(0, 110);
    drawCtx.lineTo(220, 110);
    drawCtx.stroke();
    drawCtx.strokeStyle = crossCfg.color;
    drawCtx.lineWidth = 3;
    drawCtx.lineCap = 'round';
    for (const path of crossCfg.paths) {
      if (!path.length) continue;
      drawCtx.beginPath();
      path.forEach((p, i) => {
        const x = 110 + p[0] * 2.2,
          y = 110 + p[1] * 2.2;
        i ? drawCtx.lineTo(x, y) : drawCtx.moveTo(x, y);
      });
      drawCtx.stroke();
    }
    if (currentPath) {
      drawCtx.beginPath();
      currentPath.forEach((p, i) => {
        const x = 110 + p[0] * 2.2,
          y = 110 + p[1] * 2.2;
        i ? drawCtx.lineTo(x, y) : drawCtx.moveTo(x, y);
      });
      drawCtx.stroke();
    }
  }
  function syncCrossInputs() {
    for (const [id, key] of [
      ['crossSize', 'size'],
      ['crossThick', 'thick'],
      ['crossGap', 'gap'],
      ['crossColor', 'color'],
      ['crossAlpha', 'alpha'],
      ['crossDot', 'dot'],
    ])
      $(id).value = crossCfg[key];
    $('crossDot').checked = !!crossCfg.dot;
    $('crossSizeVal').textContent = crossCfg.size;
    $('crossThickVal').textContent = crossCfg.thick;
    $('crossGapVal').textContent = crossCfg.gap;
    $('crossAlphaVal').textContent = crossCfg.alpha + '%';
  }
  for (const [id, key, out] of [
    ['crossSize', 'size', 'crossSizeVal'],
    ['crossThick', 'thick', 'crossThickVal'],
    ['crossGap', 'gap', 'crossGapVal'],
    ['crossAlpha', 'alpha', 'crossAlphaVal'],
  ]) {
    $(id).addEventListener('input', (e) => {
      crossCfg[key] = +e.target.value;
      $(out).textContent = key === 'alpha' ? crossCfg[key] + '%' : crossCfg[key];
      usingDraw = false;
      saveCross();
      refreshCross();
    });
  }
  $('crossColor').addEventListener('input', (e) => {
    crossCfg.color = e.target.value;
    saveCross();
    refreshCross();
  });
  $('crossDot').addEventListener('change', (e) => {
    crossCfg.dot = e.target.checked;
    saveCross();
    refreshCross();
  });
  function padPoint(e) {
    const r = drawPad.getBoundingClientRect();
    return [
      clamp(((e.clientX - r.left) / r.width) * 100 - 50, -50, 50),
      clamp(((e.clientY - r.top) / r.height) * 100 - 50, -50, 50),
    ];
  }
  drawPad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    drawing = true;
    currentPath = [padPoint(e)];
    drawPad.setPointerCapture(e.pointerId);
    drawDrawPad();
  });
  drawPad.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    currentPath.push(padPoint(e));
    drawDrawPad();
  });
  function finishDraw() {
    if (!drawing) return;
    drawing = false;
    if (currentPath && currentPath.length > 1) crossCfg.paths.push(currentPath);
    currentPath = null;
    drawDrawPad();
  }
  drawPad.addEventListener('pointerup', finishDraw);
  drawPad.addEventListener('pointercancel', finishDraw);
  $('crossClear').onclick = () => {
    crossCfg.paths = [];
    usingDraw = false;
    crossCfg.draw = false;
    saveCross();
    refreshCross();
  };
  $('crossUse').onclick = () => {
    usingDraw = crossCfg.paths.length > 0;
    if (!usingDraw) alert('Gambar dulu bentuk crosshair-nya.');
    else {
      crossCfg.draw = true;
      saveCross();
      refreshCross();
    }
  };
  $('crossReset').onclick = () => {
    crossCfg = { ...crossDefault, paths: [], draw: false };
    usingDraw = false;
    syncCrossInputs();
    saveCross();
    refreshCross();
  };
  syncCrossInputs();
  refreshCross();

  // Keep the live crosshair updated even when returning from settings.

  /* ---------- input ---------- */
  addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (st === 'play' && (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')))
      e.preventDefault();
    if (st !== 'play') {
      if (e.code === 'Escape' && !e.repeat) {
        if ($('settings').classList.contains('on')) $('back').click();
        else if (st === 'pause') resume();
        else if ($('mplobby')?.classList.contains('on')) $('mpcancel').click();
        else if (st === 'menu') show('menu');
      }
      return;
    }
    if (e.code === 'KeyV' && !e.repeat) switchView();
    if (e.code === 'KeyR') reload();
    if (e.code === 'KeyF') flOn = !flOn;
    if (e.code === 'Escape' && !e.repeat) pause();
    if (/^Digit[1-4]$/.test(e.code) && pl.alive) selW(+e.code[5] - 1);
  });
  addEventListener('keyup', (e) => (keys[e.code] = false));
  addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
    pause();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  document.addEventListener('pointerlockchange', () => {
    lk = document.pointerLockElement === cv;
    if (lk) hadLock = true;
    else if (st === 'play' && hadLock && !touch) pause();
  });
  document.addEventListener('pointerlockerror', () => {
    noLock = true;
  });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('mousedown', (e) => {
    if (st !== 'play' || (touch && e.button !== 2)) return;
    mdown++;
    if (!lk && !noLock) lockPtr();
    if (e.button === 0) {
      trig = true;
      semi = true;
    } else if (e.button === 2) aim(true);
  });
  document.addEventListener('mouseup', (e) => {
    mdown = M.max(0, mdown - 1);
    if (e.button === 0) {
      trig = false;
      semi = true;
    } else if (e.button === 2) aim(false);
  });
  document.addEventListener('mousemove', (e) => {
    if (st === 'play' && pl.alive && (lk || (noLock && mdown > 0))) look(e.movementX || 0, e.movementY || 0);
  });
  document.addEventListener(
    'wheel',
    (e) => {
      if (st === 'play' && pl.alive) selW((cur + (e.deltaY > 0 ? 1 : 3)) % 4);
    },
    { passive: true },
  );
  function tb(id, dn, up) {
    const e = $(id),
      active = new Set();
    e.addEventListener('pointerdown', (ev) => {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (hudEditing || st !== 'play') return;
      active.add(ev.pointerId);
      try {
        e.setPointerCapture(ev.pointerId);
      } catch (_) {}
      dn();
    });
    const u = (ev) => {
      if (!active.has(ev.pointerId)) return;
      active.delete(ev.pointerId);
      ev.preventDefault();
      if (up) up();
    };
    e.addEventListener('pointerup', u);
    e.addEventListener('pointercancel', u);
    e.addEventListener('lostpointercapture', u);
  }
  tb(
    'bf',
    () => {
      trig = true;
      semi = true;
    },
    () => {
      trig = false;
      semi = true;
    },
  );
  tb('br', () => {
    if (st === 'play') reload();
  });
  tb('bj', () => {
    keys.Space = true;
    setTimeout(() => (keys.Space = false), 120);
  });
  tb('bz', () => {
    aim(!zoom);
  });
  tb('bw', () => {
    if (st === 'play' && pl.alive) selW((cur + 1) % 4);
  });
  tb('bs', () => {
    tSprint = !tSprint;
    $('bs').style.background = tSprint ? '#ff6a1a' : '';
  });
  tb('bp', () => pause());
  tb('bl', () => {
    flOn = !flOn;
    $('bl').classList.toggle('engaged', flOn);
  });
  tb('bprev', () => {
    if (st === 'play' && pl.alive) selW((cur + 3) % 4);
  });
  tb('bcam', switchView);
  tb('bscore', () => {
    sbT = sbT ? 0 : 1;
    $('sbt').innerHTML = sbHTML();
  });
  let hudEditing = false,
    hudDrag = null,
    hudSelected = null;
  function loadHudLayout() {
    try {
      const p = JSON.parse(localStorage.getItem('warzone-hud-layout') || '{}');
      document.querySelectorAll('#touch .tb').forEach((b) => {
        if (p[b.id]) {
          if (p[b.id].left) {
            b.style.left = p[b.id].left;
            b.style.top = p[b.id].top;
            b.style.right = 'auto';
            b.style.bottom = 'auto';
          }
          if (p[b.id].scale) b.style.transform = 'scale(' + clamp(+p[b.id].scale, 0.65, 1.8) + ')';
        }
      });
    } catch (e) {}
  }
  function fitHud() {
    for (const b of document.querySelectorAll('#touch .tb')) {
      if (!b.style.left || !b.offsetWidth) continue;
      const s = +(b.dataset.hudScale || 1);
      const m = Math.max(0, (s - 1) * b.offsetWidth * 0.5);
      const x = clamp(b.offsetLeft, m, innerWidth - b.offsetWidth - m);
      const y = clamp(b.offsetTop, m, innerHeight - b.offsetHeight - m);
      b.style.left = (100 * x) / innerWidth + '%';
      b.style.top = (100 * y) / innerHeight + '%';
    }
  }
  addEventListener('resize', fitHud);
  function saveHudLayout() {
    const p = {};
    document.querySelectorAll('#touch .tb').forEach((b) => {
      const q = {};
      if (b.style.left && b.style.top) {
        q.left = b.style.left;
        q.top = b.style.top;
      }
      const m = (b.style.transform || '').match(/scale\(([^)]+)\)/);
      if (m) q.scale = +m[1];
      if (Object.keys(q).length) p[b.id] = q;
    });
    try {
      localStorage.setItem('warzone-hud-layout', JSON.stringify(p));
    } catch (e) {}
  }
  function selectHudButton(b) {
    hudSelected = b;
    $('hudselected').textContent =
      'Dipilih: ' + b.title + ' · ' + Math.round(+(b.dataset.hudScale || 1) * 100) + '%';
    document.querySelectorAll('#touch .tb').forEach((x) => (x.style.borderColor = x === b ? '#fff' : ''));
  }
  function resizeHudButton(delta) {
    if (!hudEditing || !hudSelected) return;
    const n = clamp(+(hudSelected.dataset.hudScale || 1) + delta, 0.65, 1.8);
    hudSelected.dataset.hudScale = n.toFixed(2);
    hudSelected.style.transform = 'scale(' + n + ')';
    selectHudButton(hudSelected);
    saveHudLayout();
  }
  loadHudLayout();
  document.querySelectorAll('#touch .tb').forEach((b) => {
    const m = (b.style.transform || '').match(/scale\(([^)]+)\)/);
    if (m) b.dataset.hudScale = m[1];
  });
  $('hudsmaller').addEventListener('click', () => resizeHudButton(-0.1));
  $('hudlarger').addEventListener('click', () => resizeHudButton(0.1));
  $('hudedit').addEventListener('click', () => {
    hudEditing = !hudEditing;
    if (hudEditing) aim(false);
    $('hudedit').textContent = hudEditing ? 'SIMPAN HUD' : 'ATUR HUD';
    $('hudedit').style.background = hudEditing ? '#b34a16' : 'rgba(0,0,0,.75)';
    $('hudsmaller').style.display = hudEditing ? 'block' : 'none';
    $('hudlarger').style.display = hudEditing ? 'block' : 'none';
    $('hudselected').style.display = hudEditing ? 'block' : 'none';
    document
      .querySelectorAll('#touch .tb')
      .forEach((b) => (b.style.outline = hudEditing ? '2px dashed #fff' : 'none'));
    if (!hudEditing) {
      fitHud();
      saveHudLayout();
      hudPointers.clear();
      hudGesture = null;
      hudSelected = null;
      $('hudselected').textContent = 'Pilih tombol';
    }
  });
  const hudPointers = new Map();
  let hudGesture = null;
  document.querySelectorAll('#touch .tb').forEach((b) => {
    b.addEventListener('pointerdown', (e) => {
      if (!hudEditing) return;
      e.preventDefault();
      e.stopPropagation();
      selectHudButton(b);
      try {
        b.setPointerCapture(e.pointerId);
      } catch (_) {}
      hudPointers.set(e.pointerId, { el: b, x: e.clientX, y: e.clientY });
      const pts = [...hudPointers.entries()].filter(([, p]) => p.el === b);
      if (pts.length === 2) {
        const [p1, p2] = pts.map(([, p]) => p);
        hudGesture = {
          el: b,
          mode: 'pinch',
          distance: Math.max(1, Math.hypot(p2.x - p1.x, p2.y - p1.y)),
          scale: +(b.dataset.hudScale || 1),
        };
      } else if (pts.length === 1) {
        hudGesture = { el: b, mode: 'drag', x: e.clientX, y: e.clientY, left: b.offsetLeft, top: b.offsetTop };
      }
    });
    b.addEventListener('pointermove', (e) => {
      if (!hudEditing || !hudPointers.has(e.pointerId)) return;
      e.preventDefault();
      const p = hudPointers.get(e.pointerId);
      p.x = e.clientX;
      p.y = e.clientY;
      const pts = [...hudPointers.entries()].filter(([, q]) => q.el === b);
      if (pts.length >= 2 && hudGesture && hudGesture.el === b) {
        const [p1, p2] = pts.slice(0, 2).map(([, q]) => q);
        if (hudGesture.mode !== 'pinch') {
          hudGesture = {
            el: b,
            mode: 'pinch',
            distance: Math.max(1, Math.hypot(p2.x - p1.x, p2.y - p1.y)),
            scale: +(b.dataset.hudScale || 1),
          };
        }
        const d = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        const n = clamp((hudGesture.scale * d) / hudGesture.distance, 0.65, 1.8);
        b.dataset.hudScale = n.toFixed(2);
        b.style.transform = 'scale(' + n + ')';
        selectHudButton(b);
      } else if (pts.length === 1 && hudGesture && hudGesture.el === b && hudGesture.mode === 'drag') {
        const x = clamp(hudGesture.left + e.clientX - hudGesture.x, 0, innerWidth - b.offsetWidth),
          y = clamp(hudGesture.top + e.clientY - hudGesture.y, 0, innerHeight - b.offsetHeight);
        b.style.left = (100 * x) / innerWidth + '%';
        b.style.top = (100 * y) / innerHeight + '%';
        b.style.right = 'auto';
        b.style.bottom = 'auto';
      }
    });
    const finish = (e) => {
      if (!hudPointers.has(e.pointerId)) return;
      hudPointers.delete(e.pointerId);
      fitHud();
      saveHudLayout();
      const remain = [...hudPointers.entries()].filter(([, p]) => p.el === b);
      if (!remain.length) hudGesture = null;
      else if (remain.length === 1) {
        const [id, p] = remain[0];
        hudGesture = { el: b, mode: 'drag', x: p.x, y: p.y, left: b.offsetLeft, top: b.offsetTop };
      }
    };
    b.addEventListener('pointerup', finish);
    b.addEventListener('pointercancel', finish);
  });

  const J = $('joy'),
    kn = $('knob'),
    LK = $('look');
  let jid = null,
    jx = 0,
    jy = 0;
  const lookPointers = new Map();
  // Pointer Events track each finger independently: joystick + look + action buttons
  // can all be held at once (including three or more simultaneous touches).
  J.addEventListener('pointerdown', (e) => {
    if (jid !== null) return;
    e.preventDefault();
    jid = e.pointerId;
    jx = e.clientX;
    jy = e.clientY;
    J.setPointerCapture(e.pointerId);
    kn.style.display = 'block';
    kn.style.left = jx + 'px';
    kn.style.top = jy + 'px';
  });
  J.addEventListener('pointermove', (e) => {
    if (e.pointerId !== jid) return;
    e.preventDefault();
    let dx = e.clientX - jx,
      dy = e.clientY - jy;
    const l = M.hypot(dx, dy),
      mx = 55;
    if (l > mx) {
      dx *= mx / l;
      dy *= mx / l;
    }
    jdx = dx / mx;
    jdy = dy / mx;
    kn.style.left = jx + dx + 'px';
    kn.style.top = jy + dy + 'px';
  });
  function endJoy(e) {
    if (e.pointerId !== jid) return;
    jid = null;
    jdx = jdy = 0;
    kn.style.display = 'none';
  }
  J.addEventListener('pointerup', endJoy);
  J.addEventListener('pointercancel', endJoy);
  J.addEventListener('lostpointercapture', endJoy);
  LK.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    lookPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    LK.setPointerCapture(e.pointerId);
  });
  LK.addEventListener('pointermove', (e) => {
    const p = lookPointers.get(e.pointerId);
    if (!p) return;
    e.preventDefault();
    if (st === 'play' && pl.alive) look((e.clientX - p.x) * 2.2, (e.clientY - p.y) * 2.2);
    p.x = e.clientX;
    p.y = e.clientY;
  });
  function endLook(e) {
    lookPointers.delete(e.pointerId);
  }
  LK.addEventListener('pointerup', endLook);
  LK.addEventListener('pointercancel', endLook);
  LK.addEventListener('lostpointercapture', endLook);

  /* ---------- multiplayer: Supabase Realtime ---------- */
  let RM = null,
    myPeer = null,
    nt = 0,
    netClockT = 0,
    lastE = null,
    netAcc = {},
    rtc = 100,
    roomChannel = null,
    roomReady = false;
  const esc = (s) => {
    const d = document.createElement('div');
    d.textContent = String(s);
    return d.innerHTML;
  };
  const nz = (v) => (isFinite(v) ? clamp(+v, -100, 100) : 0);
  const cn = (s) =>
    String(s || '')
      .replace(/[^a-zA-Z0-9 _-]/g, '')
      .trim()
      .slice(0, 12);
  function cleanName() {
    return cn($('pname') && $('pname').value) || 'Pemain';
  }
  function peerById(id) {
    return bots.find((b) => b.remote && b.peer === id);
  }
  function label(b) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const g = c.getContext('2d');
    g.font = 'bold 34px Arial';
    g.textAlign = 'center';
    g.fillStyle = '#fff';
    g.strokeStyle = '#000';
    g.lineWidth = 6;
    g.strokeText(b.name, 128, 44);
    g.fillText(b.name, 128, 44);
    const t = new THREE.CanvasTexture(c);
    if (b.sp2) {
      if (b.sp2.material.map) b.sp2.material.map.dispose();
      b.sp2.material.map = t;
      b.sp2.material.needsUpdate = true;
    } else {
      b.sp2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
      b.sp2.scale.set(2.4, 0.6, 1);
      b.sp2.position.y = 2.3;
      b.p.g.add(b.sp2);
    }
    b.ln = b.name;
  }
  function addRemote(p) {
    let h = 0;
    for (const c of p.peer) h = (h * 31 + c.charCodeAt(0)) | 0;
    const b = addBot(rtc++, false, DCOL[M.abs(h) % 7], 'Pemain');
    b.remote = true;
    b.peer = p.peer;
    b.alive = false;
    b.dieT = 9;
    ALL = [pl, ...bots];
    return b;
  }
  function dropRemote(b) {
    scene.remove(b.p.g);
    if (b.sp2) {
      b.sp2.material.map?.dispose();
      b.sp2.material.dispose();
    }
    const i = bots.indexOf(b);
    if (i >= 0) bots.splice(i, 1);
    ALL = [pl, ...bots];
  }
  function clearRemotes() {
    for (const b of bots.slice()) if (b.remote) dropRemote(b);
  }
  function syncRemotes() {
    if (!RM || mode !== 'mp' || (st !== 'play' && st !== 'pause')) return;
    const live = RM.peers().filter((p) => !p.isMe && p.presence && p.presence.mp === 1);
    for (const p of live) {
      const b = peerById(p.peer) || addRemote(p);
      b.pp = p.presence;
    }
    for (const b of bots.slice()) if (b.remote && !live.some((p) => p.peer === b.peer)) dropRemote(b);
  }
  function updRemote(b, dt) {
    const p = b.pp || {};
    dressRemote(b, p);
    const m = b.p.g,
      al = p.a === 1;
    b.name = cn(p.n) || 'Pemain';
    b.k = +p.k || 0;
    b.d = +p.d || 0;
    if (b.ln !== b.name) label(b);
    const tx = nz(p.x),
      tz = nz(p.z),
      ty = clamp(+p.y || 0, 0, 30);
    if (al && !b.alive) {
      b.alive = true;
      b.dieT = 0;
      b.x = tx;
      b.z = tz;
      b.y = ty;
      m.visible = true;
      m.rotation.x = 0;
    }
    if (!al && b.alive) {
      b.alive = false;
      b.dieT = 0;
    }
    if (b.sp2) b.sp2.visible = b.alive;
    if (!b.alive) {
      b.dieT += dt;
      m.rotation.x = (M.min(b.dieT * 3, 1) * PI) / 2;
      if (b.dieT > 4) m.visible = false;
      return;
    }
    const ox = b.x,
      oz = b.z,
      f = M.min(1, dt * 14);
    b.x += (tx - b.x) * f;
    b.z += (tz - b.z) * f;
    b.y += (ty - b.y) * f;
    let dy = (+p.yaw || 0) - b.yaw;
    dy = M.atan2(M.sin(dy), M.cos(dy));
    b.yaw += dy * f;
    m.position.set(b.x, b.y, b.z);
    m.rotation.y = b.yaw;

    const mv = M.hypot(b.x - ox, b.z - oz);
    b.ph += mv * 2.4;
    b.p.pose(b.ph, mv > 0.001 ? 0.9 : 0, clamp(+p.pitch || 0, -1.45, 1.45), clamp(b.y * 2, 0, 1));
  }
  function roomHost() {
    if (!RM) return false;
    const ids = [
      myPeer,
      ...RM.peers()
        .filter((p) => !p.isMe && p.presence?.mp === 1)
        .map((p) => p.peer),
    ].sort();
    return ids[0] === myPeer;
  }
  function netTick(dt) {
    if (mode !== 'mp' || !RM || !roomReady) return;
    nt -= dt;
    if (nt > 0) return;
    nt = 0.08;
    if (st === 'play') chk();
    if (st !== 'play') return;
    RM.emit('pos', {
      mp: 1,
      x: +pl.x.toFixed(2),
      y: +pl.y.toFixed(2),
      z: +pl.z.toFixed(2),
      yaw: +pl.yaw.toFixed(3),
      a: pl.alive ? 1 : 0,
      k: pl.k,
      d: pl.d,
      n: pl.name,
      op: operatorName,
      skin: weaponSkin,
      weapon: cur,
      pitch: +pl.pitch.toFixed(3),
    }).catch(() => {});
    if (roomHost()) {
      netClockT -= 0.08;
      if (netClockT <= 0) {
        netClockT = 0.25;
        RM.emit('clock', { t: time }).catch(() => {});
      }
    }
  }
  function mpEnter() {
    if (!RM) return;
    nt = 0;
    netClockT = 0;
    RM.presence({
      mp: 1,
      a: pl.alive ? 1 : 0,
      x: pl.x,
      y: pl.y,
      z: pl.z,
      yaw: pl.yaw,
      k: pl.k,
      d: pl.d,
      n: pl.name,
      op: operatorName,
      skin: weaponSkin,
      weapon: cur,
      pitch: +pl.pitch.toFixed(3),
    }).catch(() => {});
    syncRemotes();
    $('roomhud').textContent = 'ROOM ' + roomCode;
    msg('ROOM ' + roomCode + ' · BAGIKAN KODE INI KE TEMAN', 4000);
  }
  function mpLeave() {
    clearRemotes();
    if (RM)
      RM.presence({ mp: null, a: null, x: null, y: null, z: null, yaw: null, k: null, d: null, n: null }).catch(
        () => {},
      );
  }
  function flushNet() {
    for (const id in netAcc) {
      const q = netAcc[id];
      if (RM) RM.emit('hit', { to: id, d: M.round(q.d), h: q.h }).catch(() => {});
    }
    netAcc = {};
  }
  function netInit() {
    RM.onPeers((ch) => {
      const n = ch.peers.filter((p) => !p.isMe && p.presence && p.presence.mp === 1).length;
      $('mpst').textContent = 'Room ' + roomCode + ' · ' + n + ' pemain lain online';
      syncRemotes();
    });
    RM.on('pos', (m) => {
      if (m.isMe || mode !== 'mp' || (st !== 'play' && st !== 'pause')) return;
      const d = m.data || {};
      if (!m.peer) return;
      let b = peerById(m.peer);
      if (!b) {
        b = addRemote({ peer: m.peer });
        ALL = [pl, ...bots];
      }
      b.pp = d;
    });
    RM.on('clock', (m) => {
      if (m.isMe || mode !== 'mp') return;
      const v = Number(m.data && m.data.t);
      if (Number.isFinite(v)) time = clamp(v, 0, 300);
    });
    RM.on('shot', (m) => {
      if (m.isMe || mode !== 'mp' || st !== 'play') return;
      const d = m.data || {},
        a = d.a,
        b = d.b;
      if (!Array.isArray(a) || !Array.isArray(b)) return;
      const A = { x: nz(a[0]), y: clamp(+a[1] || 0, 0, 40), z: nz(a[2]) },
        E2 = { x: nz(b[0]), y: clamp(+b[1] || 0, 0, 40), z: nz(b[2]) };
      tracer(A, E2);
      const w = WD[d.w | 0] || WD[0];
      snd(w.snd, 0.8, M.hypot(A.x - pl.x, A.z - pl.z));
      part(A.x, A.y, A.z, 0, 0, 0, 0xffc060, 0.7, 0.06, 0, 0, true, 1);
    });
    RM.on('hit', (m) => {
      if (m.isMe || mode !== 'mp' || st !== 'play' || !pl.alive) return;
      const d = m.data || {};
      if (d.to !== myPeer) return;
      dmgActor(
        pl,
        clamp(+d.d || 0, 0, 150),
        peerById(m.peer) || { remote: true, peer: m.peer, name: 'Pemain' },
        d.h === 1,
      );
    });
    RM.on('dead', (m) => {
      if (mode !== 'mp' || st !== 'play') return;
      const d = m.data || {},
        vn = cn(d.n) || '?';
      let kn = '-';
      if (d.by && d.by === myPeer) {
        pl.k++;
        pl.score += d.h ? 150 : 100;
        kn = pl.name;
        hitT = 0.3;
        msg('KILL ' + vn, 900);
        chk();
      } else if (d.by) {
        const b = peerById(d.by);
        kn = b ? b.name : '?';
      }
      feed(kn + (d.h ? '  ⌖  ' : '  ➜  ') + vn);
    });
    RM.on('bar', (m) => {
      if (m.isMe || mode !== 'mp') return;
      const o = barrels[(m.data && m.data.i) | 0];
      if (o) boom(o, null, true);
    });
  }
  let roomCode = '';
  const SUPABASE_URL = 'https://xiwynprzfdchwidwsvyy.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_0SUE8OT-081CTTElYPuiMg_xjnmsOHo';
  let sbClient = null,
    libraryPromise = null,
    lobbyVersion = 0;
  function loadRealtime() {
    if (!libraryPromise)
      libraryPromise = new Promise((resolve, reject) => {
        if (window.supabase) {
          resolve();
          return;
        }
        const script = document.createElement('script');
        script.src = 'vendor/supabase.js';
        script.onload = () => resolve();
        script.onerror = () => reject();
        document.head.appendChild(script);
      }).catch(() => {
        libraryPromise = null;
      });
    return libraryPromise;
  }
  function leaveLobby() {
    lobbyVersion++;
    const c = roomChannel;
    roomReady = false;
    roomChannel = null;
    RM = null;
    if (c && sbClient) sbClient.removeChannel(c).catch(() => {});
  }
  async function connectRoom(code) {
    const version = ++lobbyVersion;
    $('mpst').textContent = 'Menyiapkan koneksi…';
    if (!sbClient) {
      await loadRealtime();
      if (version !== lobbyVersion) return;
      if (window.supabase) sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    }

    if (!sbClient) {
      $('mpst').textContent = 'Supabase gagal dimuat. Periksa koneksi lalu muat ulang.';
      return;
    }
    code = String(code || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 8);
    if (code.length < 4) {
      $('mpst').textContent = 'Kode room minimal 4 karakter.';
      return;
    }
    if (roomChannel) {
      const prev = roomChannel;
      roomChannel = null;
      RM = null;
      await sbClient.removeChannel(prev).catch(() => {});
      if (version !== lobbyVersion) return;
    }
    roomCode = code;
    myPeer = 'p_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    const ch = sbClient.channel('warzone-room-' + roomCode, {
      config: { presence: { key: myPeer }, broadcast: { self: false } },
    });
    roomChannel = ch;
    let peersNow = [];
    const refresh = () => {
      if (version !== lobbyVersion) return;
      const state = ch.presenceState();
      peersNow = [];
      for (const [key, items] of Object.entries(state)) {
        const entry = (items || [])[0] || {};
        peersNow.push({ peer: key, isMe: key === myPeer, kind: 'viewer', presence: entry });
      }
      if (RM) RM._notify({ peers: peersNow });
    };
    ch.on('presence', { event: 'sync' }, refresh)
      .on('presence', { event: 'join' }, refresh)
      .on('presence', { event: 'leave' }, refresh);
    const eventNames = ['pos', 'clock', 'shot', 'hit', 'dead', 'bar'];
    for (const ev of eventNames)
      ch.on('broadcast', { event: ev }, (msg) => {
        if (version !== lobbyVersion) return;
        const d = msg.payload || {};
        if (d.__from === myPeer) return;
        if (RM && RM._events[ev]) RM._events[ev]({ isMe: false, data: d, peer: d.__from || '' });
      });
    $('mpst').textContent = 'Menghubungkan ke room ' + roomCode + '...';
    ch.subscribe(async (status) => {
      if (version !== lobbyVersion || roomChannel !== ch) return;
      if (status === 'SUBSCRIBED') {
        if (RM && mode === 'mp' && (st === 'play' || st === 'pause')) {
          roomReady = true;
          refresh();
          mpEnter();
          return;
        }
        if (!$('mplobby').classList.contains('on')) return;
        roomReady = true;
        RM = {
          _events: {},
          _peerCb: null,
          _notify: null,
          peers: () => peersNow,
          presence: (data) => ch.track(data),
          emit: (event, data) => ch.send({ type: 'broadcast', event, payload: { ...data, __from: myPeer } }),
          on: (event, cb) => {
            RM._events[event] = cb;
          },
          onPeers: (cb) => {
            RM._peerCb = cb;
          },
          _notify: (info) => {
            if (RM._peerCb) RM._peerCb(info);
          },
        };
        netInit();
        refresh();
        $('mpst').textContent = 'Terhubung! Room ' + roomCode + ' siap. Memulai game...';
        $('roomcode').value = roomCode;
        start('mp');
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        $('mpst').textContent = 'Gagal masuk room (' + status + '). Coba lagi.';
        roomReady = false;
        if (st === 'play' && mode === 'mp') msg('KONEKSI TERPUTUS', 1800);
      }
    });
  }
  $('mpb').onclick = () => {
    show('mplobby');
    $('mpst').textContent = 'Buat room baru atau gabung menggunakan kode teman.';
  };
  $('mpPublic').onclick = () => {
    connectRoom('PUBLICDM');
  };
  $('mpcreate').onclick = () => {
    const code = Math.random().toString(36).slice(2, 7).toUpperCase();
    $('roomcode').value = code;
    connectRoom(code);
  };
  $('mpjoin').onclick = () => connectRoom($('roomcode').value);
  $('mpcancel').onclick = () => {
    leaveLobby();
    show('menu');
  };
  let last = 0,
    kitFrame = 0;
  function loop(t) {
    requestAnimationFrame(loop);
    const ms = t - last;
    last = t;
    if ($('loadout').classList.contains('on')) {
      if (t - kitFrame >= 30) {
        renderKit(t);
        kitFrame = t;
      }
      return;
    }
    if (st !== 'play') return;
    const dt = M.min(0.05, ms / 1000 || 0);
    update(dt);
    if (st !== 'play') return;
    city.tick(dt, clock, S.phase, pl);
    if (R) city.reflect(gunRoot);
    present(scene, cam, S.phase === 'night' ? 1.68 : 1.04);
    // Reduce only pixel density when a phone consistently falls behind.
    if (R && touch && S.q > 0 && S.q < 3 && ms < 250) {
      slow = clamp(slow + (ms > 38 ? 1 : -1), 0, 60);
      if (slow >= 60 && scale > 0.72) {
        scale -= 0.1;
        slow = 0;
        resize();
      }
    }
  }
  addEventListener('resize', resize);
  applyQ();
  $('boot').remove();
  requestAnimationFrame(loop);
})();
