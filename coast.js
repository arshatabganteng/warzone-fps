import { mesh, color, Batch, canvasMap, painted, v } from './mesh.js';
const T = THREE,
  PI = Math.PI;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const vertex = `
 varying vec3 wp;
 void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}
`;
const uniforms = `
 varying vec3 wp;
 uniform sampler2D clouds,noiseTex,skyline;
 uniform vec3 solar;
 uniform float daylight,evening,elapsed;
 vec3 sunset(vec3 d){
   float u=atan(d.x,-d.z)*0.159155;
   vec2 uv=vec2(.5+u,clamp(.093+max(d.y,0.)*1.42,0.,1.));
   vec3 tex=texture2D(clouds,uv).rgb;
   float high=smoothstep(.42,.93,d.y);
   vec3 sky=mix(pow(tex,vec3(2.2)),vec3(.012,.05,.19),high);
   vec3 noon=mix(vec3(.81,.925,1.),vec3(.028,.27,.69),smoothstep(-.09,.61,d.y));
   float night=1.-daylight;
   float angle=atan(d.x,-d.z)+.16;
   float t=abs(angle)*.292;
   float horizon=.188+max(-.1,d.y)*.96;
   vec2 coord=vec2(.5+sign(angle)*min(t,.5),clamp(horizon,.0,1.));
   vec3 city=pow(texture2D(skyline,coord).rgb,vec3(2.3));
   float extent=(1.-smoothstep(.46,.5,t))*(1.-smoothstep(.72,1.,horizon));
   vec3 twilight=mix(sky*vec3(.56,.35,.58),city,extent);
   vec3 tint=mix(noon+sky*.18,twilight,evening);
   tint=mix(tint,vec3(.006,.009,.036)+sky*vec3(.027,.014,.073)+extent*city*vec3(.045,.028,.07),night);
   float s=max(0.,dot(d,solar));
   tint+=mix(vec3(.55,.72,1.),vec3(1.,.76,.36),daylight)*pow(s,48.)*(1.-evening)*(.12+.55*daylight);
   tint+=mix(vec3(.7,.8,1.),vec3(4.,3.,1.75),daylight)*smoothstep(.99962,.99972,s)*(1.-evening);
   float gleam=max(0.,dot(d,normalize(vec3(-.16,.038,-1.))));
   tint+=vec3(.8,.27,.05)*evening*pow(gleam,170.);
   tint+=vec3(1.45,.83,.15)*evening*pow(gleam,3000.);
   return tint;
 }
`;
function grainMap(rnd) {
  const map = canvasMap(512, 512, (ctx, w, h) => {
    const pixels = ctx.createImageData(w, h),
      a = pixels.data;
    const layers = [4, 8, 16, 32, 64, 128, 256].map((n) => {
      const val = Float32Array.from({ length: n * n }, rnd);
      return (x, y) => {
        x = (x * n) / w;
        y = (y * n) / h;
        const i = x | 0,
          j = y | 0,
          s = x - i,
          t = y - j,
          i2 = (i + 1) % n,
          j2 = (j + 1) % n;
        return (
          (1 - t) * ((1 - s) * val[j * n + i] + s * val[j * n + i2]) +
          t * ((1 - s) * val[j2 * n + i] + s * val[j2 * n + i2])
        );
      };
    });
    for (let y = 0, i = 0; y < h; y++)
      for (let x = 0; x < w; x++, i += 4) {
        a[i] =
          255 *
          (0.46 * layers[0](x, y) +
            0.25 * layers[1](x, y) +
            0.14 * layers[2](x, y) +
            0.085 * layers[3](x, y) +
            0.065 * rnd());
        a[i + 1] = 255 * (0.4 * layers[4](x, y) + 0.3 * layers[5](x, y) + 0.3 * layers[6](x, y));
        a[i + 2] = rnd() * 255;
        a[i + 3] = 255;
      }
    ctx.putImageData(pixels, 0, 0);
  });
  map.encoding = T.LinearEncoding;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}
function asphalt(rnd) {
  return canvasMap(2048, 2048, (g, w, h) => {
    g.fillStyle = '#262a35';
    g.fillRect(0, 0, w, h);
    const scale = w / 204;
    g.translate(w / 2, h / 2);
    g.scale(scale, scale);
    for (const angle of [0, PI / 2]) {
      g.save();
      g.rotate(angle);
      for (const r of [-60, 0, 60]) {
        g.save();
        g.translate(0, r);
        for (const side of [-1, 1]) {
          g.fillStyle = '#e4a744';
          g.fillRect(-91, side * 0.128 - 0.062, 182, 0.124);
          g.fillStyle = '#b7b1a3';
          g.fillRect(-91, side * 5.18, 182, 0.136);
          for (let k = -87; k <= 88; k += 6) g.fillRect(k, side * 2.7, 2.4, 0.128);
          g.fillStyle = '#20252d36';
          for (let i = 0; i < 20; i++) g.fillRect(-90, side * (1.8 + rnd() * 1.7), 180, 0.088);
        }
        g.restore();
      }
      g.restore();
    }
    for (const x of [-60, 0, 60])
      for (const z of [-60, 0, 60]) {
        g.fillStyle = '#252634';
        g.fillRect(x - 7, z - 7, 14, 14);
        g.save();
        g.translate(x, z);
        for (let i = 0; i < 4; i++) {
          g.rotate(PI / 2);
          g.fillStyle = '#cbc8c0';
          g.fillRect(-5.2, 9.8, 5, 0.22);
          for (let m = -5; m < 5; m++) g.fillRect(m, 7.1, 0.51, 2.2);
        }
        g.restore();
      }
    g.strokeStyle = '#161d269c';
    g.lineWidth = 0.064;
    for (let i = 0; i < 400; i++) {
      let x = rnd() * 190 - 95,
        y = rnd() * 190 - 95;
      g.beginPath();
      g.moveTo(x, y);
      const dx = rnd() - 0.5;
      for (let j = 0; j < 12; j++) g.lineTo((x += dx + rnd() - 0.5), (y += rnd() - 0.32));
      g.stroke();
    }
    for (let i = 0; i < 15000; i++) {
      g.fillStyle = rnd() < 0.6 ? '#22263335' : '#9ba1b826';
      g.fillRect(rnd() * 194 - 97, rnd() * 194 - 97, 0.06 + rnd() * 0.15, 0.08);
    }
  });
}
export function coast({ scene, cam, hemi, sun, R, stars, B, pick, barrels, rnd, glow }) {
  const fog = scene.fog,
    clock = { value: 0 },
    dir = { value: v(-0.19, 0.35, -1).normalize() },
    day = { value: 1 },
    dusk = { value: 1 };
  const noise = grainMap(rnd),
    clouds = new T.TextureLoader().load('assets/sky.webp');
  const bay = new T.TextureLoader().load('assets/bay.webp');
  const U = {
    skyline: { value: bay },
    clouds: { value: clouds },
    solar: dir,
    elapsed: clock,
    noiseTex: { value: noise },
    daylight: day,
    evening: dusk,
  };
  const sky = mesh(
    scene,
    new T.SphereGeometry(395, 36, 18),
    new T.ShaderMaterial({
      uniforms: U,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: vertex,
      fragmentShader:
        uniforms +
        `
  void main(){gl_FragColor=vec4(sunset(normalize(wp-cameraPosition)),1.);}`,
    }),
    0,
    0,
    0,
    false,
  );
  sky.renderOrder = -12;
  const sea = mesh(
    scene,
    new T.PlaneGeometry(660, 660),
    new T.ShaderMaterial({
      uniforms: U,
      vertexShader: vertex,
      fragmentShader:
        uniforms +
        `
 void main(){
  vec2 p=wp.xz;vec3 d=normalize(wp-cameraPosition);
  float a=texture2D(noiseTex,p*vec2(.035,.14)+elapsed*vec2(.013,.019)).g;
  float b=texture2D(noiseTex,p*vec2(.12,.32)-elapsed*.017).g;
  vec3 n=normalize(vec3((a-.5)*.24,1.,(b-.5)*.36));
  vec3 r=reflect(d,n);r.y=abs(r.y);
  vec3 col=mix(vec3(.002,.084,.125)*(.2+.8*daylight),sunset(r),.52-clamp(-d.y,0.,.44));
  col+=vec3(1.,.64,.32)*pow(max(0.,dot(solar,r)),260.)*daylight;
  gl_FragColor=vec4(col,1.);
 }`,
    }),
    0,
    -0.44,
    0,
    false,
  );
  sea.rotation.x = -PI / 2;
  const reflection = new T.WebGLRenderTarget(384, 216, { depthBuffer: true, stencilBuffer: false });
  const mirror = cam.clone(false),
    matrix = new T.Matrix4(),
    streetMap = asphalt(rnd);
  const roadMat = new T.MeshStandardMaterial({ map: streetMap, metalness: 0.03, roughness: 0.67 });
  const detail = { value: 1 },
    occlusion = { value: null };
  roadMat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, U, {
      mirrorTex: { value: reflection.texture },
      mirrorVP: { value: matrix },
      detail,
      occlusion,
    });
    shader.vertexShader =
      'varying vec3 wp;\n' +
      shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\n wp=(modelMatrix*vec4(transformed,1.)).xyz;',
      );
    shader.fragmentShader =
      uniforms +
      `
  uniform float detail;
  uniform sampler2D mirrorTex,occlusion;
  uniform mat4 mirrorVP;
  ` +
      shader.fragmentShader.replace(
        'gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
        `
   vec3 noise=texture2D(noiseTex,wp.xz*.056).rgb;
   vec3 smallGrain=texture2D(noiseTex,wp.xz*.247).rgb;
   vec3 d=normalize(wp-cameraPosition);
   float wet=smoothstep(.32,.68,noise.r*.7+smallGrain.r*.3);
   float fresnel=pow(1.-max(0.,-d.y),3.);
   vec4 coord=mirrorVP*vec4(wp,1.);
   vec2 p=(coord.xy/coord.w)*.5+.5;
   vec2 warp=(vec2(noise.g,smallGrain.g)-.5)*vec2(.014,.066);
   vec3 bounce=detail>.5?texture2D(mirrorTex,p+warp).rgb:sunset(reflect(d,vec3(0.,1.,0.)))*.5;
   float strength=(.057+.53*fresnel)*(.28+.78*wet);
   outgoingLight*=.65+noise.b*.35+smallGrain.b*.65;
   float contact=texture2D(occlusion,vec2(.5+wp.x/204.,.5-wp.z/204.)).r;
   float light=1.;
   #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
   DirectionalLightShadow ds=directionalLightShadows[0];
   light=getShadow(directionalShadowMap[0],ds.shadowMapSize,ds.shadowBias,ds.shadowRadius,vDirectionalShadowCoord[0]);
   #endif
   outgoingLight=(outgoingLight*(.48+.48*light)+bounce*strength*(.44+.60*smallGrain.b)*(.26+.74*light))*contact;

   gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,
      );
  };
  const road = mesh(scene, new T.PlaneGeometry(204, 204), roadMat, 0, 0, 0, false);
  road.receiveShadow = true;
  road.rotation.x = -PI / 2;
  const concrete = canvasMap(256, 256, (g, w, h) => {
    g.fillStyle = '#756e72';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8500; i++) {
      g.fillStyle = rnd() > 0.5 ? '#473f3424' : '#fff5';
      g.fillRect(rnd() * 256, rnd() * 256, 2, 2);
    }
    g.strokeStyle = '#574e4b';
    g.lineWidth = 2;
    g.strokeRect(0, 0, w, h);
    g.strokeStyle = '#928b84';
    g.strokeRect(2, 2, 252, 252);
  });
  concrete.wrapS = concrete.wrapT = T.RepeatWrapping;
  const pavement = new Batch(),
    buildings = new Batch(),
    accents = new Batch(),
    trim = new Batch(),
    props = new Batch(),
    distant = new Batch();
  function collision(x, z, w, d, h) {
    B.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y1: h });
  }
  function paving(x, z, w, d) {
    const tile = new T.PlaneGeometry(w, d),
      uv = tile.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 2, (uv.getY(i) * d) / 2);
    pavement.put(tile, 0xffffff, v(x, 0.047, z), v(1, 1, 1), [-PI / 2, 0, 0]);
    trim.box(0x5a5862, x, -0.031, z, w, 0.075, d);
  }
  for (const [x, w] of [
    [-30, 48],
    [30, 48],
    [81, 30],
  ])
    for (const [z, d] of [
      [-81, 30],
      [-30, 48],
      [30, 48],
      [81, 30],
    ])
      paving(x, z, w, d);
  paving(-81, 0, 30, 191);
  const sidewalks = mesh(
    scene,
    pavement.geom(),
    new T.MeshStandardMaterial({ map: concrete, color: 0x888a99 }),
    0,
    0,
    0,
    false,
  );
  sidewalks.receiveShadow = true;
  // Art déco hotels, deep shaded shop windows, illuminated signs and balconies.
  const facadeMats = [],
    panes = new Batch();
  const shopTex = new T.TextureLoader().load('assets/lobby.webp');
  shopTex.encoding = T.sRGBEncoding;
  const facades = [0xffd6b6, 0x90cec5, 0xffa696, 0xece5d5, 0xbaacbc, 0xfbd294];
  const neon = [0x30ebff, 0xff628b, 0xffb46b, 0x50fff0, 0xff7476, 0x66dfff];
  const names = [
    'MARÉ',
    'PALMA',
    'SOL',
    'OCEANA',
    'VISTA',
    'LUNA',
    'ARCADE',
    'EL MAR',
    'AZUL',
    'COSTA',
    'ISLA',
    'CIELO',
  ];
  function sign(name, x, z, h, angle, c) {
    const tex = canvasMap(512, 96, (g) => {
      g.fillStyle = '#151727';
      g.fillRect(0, 0, 512, 96);
      g.font = 'italic 900 59px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.shadowColor = g.fillStyle = '#' + c.toString(16).padStart(6, '0');
      g.shadowBlur = 15;
      g.fillText(name.split('').join(' '), 256, 51, 470);
      g.shadowBlur = 3;
      g.fillStyle = '#fff4e9';
      g.fillText(name.split('').join(' '), 256, 51, 470);
    });
    const m = mesh(scene, new T.PlaneGeometry(6.95, 1.28), new T.MeshBasicMaterial({ map: tex }), x, h, z, false);
    m.rotation.y = angle;
  }
  function facadeTexture(i) {
    const t = canvasMap(512, 512, (g, w, h) => {
      g.fillStyle = '#' + facades[i].toString(16);
      g.fillRect(0, 0, w, h);
      for (let j = 0; j < 9000; j++) {
        g.fillStyle = rnd() < 0.5 ? '#0000000a' : '#ffffff14';
        g.fillRect(rnd() * w, rnd() * h, 2, 2);
      }
      for (let j = 0; j < 2; j++)
        for (let k = 0; k < 2; k++) {
          g.save();
          g.translate(j * 256, k * 256);
          const glass = g.createLinearGradient(0, 30, 32, 230);
          glass.addColorStop(0, '#15243c');
          glass.addColorStop(0.6, '#455469');
          glass.addColorStop(1, i % 2 ? '#c78478' : '#668f9e');
          g.fillStyle = '#fbefd7';
          g.fillRect(23, 43, 210, 182);
          g.fillStyle = '#151f2f';
          g.fillRect(30, 50, 196, 166);
          const lit = rnd() < 0.27;
          g.fillStyle = lit ? '#ffd6a2' : glass;
          g.fillRect(36, 56, 184, 154);
          if (lit) {
            g.fillStyle = '#ffae61';
            g.fillRect(38, 90, 180, 120);
            g.fillStyle = '#582531';
            g.fillRect(36, 183, 144, 27);
          }
          for (let y = 0; y < 7; y++) {
            g.fillStyle = '#1517222b';
            g.fillRect(36, 56 + y * 8, 184, 5);
          }
          g.fillStyle = '#17202d';
          g.fillRect(123, 55, 8, 159);
          g.fillRect(35, 97, 184, 5);
          const shade = g.createLinearGradient(0, 0, 0, 100);
          shade.addColorStop(0, '#201a2e95');
          shade.addColorStop(1, '#201a2e00');
          g.fillStyle = shade;
          g.fillRect(0, 0, 256, 104);
          g.restore();
        }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  }
  const facadesGeo = facades.map(() => new Batch());
  const windowTypes = facades.map((_, i) => facadeTexture(i));
  function hotel(x, z, w, d, floors, id, angle, feature) {
    const h = 4 + 3 * floors,
      c = facades[id],
      light = neon[id],
      outer = facadesGeo[id];
    collision(x, z, w, d, h);
    const cube = new T.BoxGeometry(w, h - 3.9, d),
      uv = cube.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const across = i < 8 ? d : w;
      uv.setXY(i, uv.getX(i) * Math.round(across / 3) * 0.5, uv.getY(i) * floors * 0.5);
    }
    outer.put(cube, 0xffffff, v(x, (h + 3.9) / 2, z), v(1, 1, 1));
    buildings.box(0x202939, x, 1.93, z, w, 3.86, d);
    for (let j = 0; j <= floors; j++) {
      const y = 3.9 + j * 3,
        p = j === 0 ? 1.6 : j === floors ? 1 : 0.48;
      trim.box(j === 0 ? c : 0xe9ded0, x, y, z, w + p, 0.22, d + p);
      if (j === 0 || j === floors || (id === 0 && j === 1))
        accents.box(light, x, y - 0.159, z, w + p - 0.02, 0.083, d + p - 0.02);
      if (j > 0 && j < floors && id % 2 === 1) trim.box(0x596276, x, y + 0.54, z, w + 0.37, 0.064, d + 0.37);
    }
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        trim.box(c, x + sx * (w / 2 - 0.18), h / 2, z + sz * (d / 2 - 0.18), 0.53, h, 0.53);
      }
    for (let a = 0; a < 4; a++) {
      const theta = (a * PI) / 2,
        width = a % 2 ? d : w,
        length = a % 2 ? w : d;
      const loc = (u, o) => [
        x + Math.sin(theta) * (length / 2 + o) + Math.cos(theta) * u,
        z + Math.cos(theta) * (length / 2 + o) - Math.sin(theta) * u,
      ];
      for (let i = 0, n = Math.ceil(width / 2.55); i < n; i++) {
        const u = width * ((i + 0.5) / n - 0.5),
          [px, pz] = loc(u, 0.024),
          [cx, cz] = loc(u - width / n / 2, 0.015);
        const plane = new T.PlaneGeometry(width / n - 0.059, 3.52),
          uv = plane.attributes.uv;
        for (let k = 0; k < 4; k++)
          uv.setXY(k, (i + uv.getX(k)) / n, (uv.getY(k) * 0.985 + ((feature + a) % 2) + 0.008) * 0.5);
        panes.put(plane, 0xffffff, v(px, 1.842, pz), v(1, 1, 1), [0, theta, 0]);
        trim.box(i % 3 ? 0x293445 : c, cx, 1.88, cz, i % 3 ? 0.106 : 0.39, 3.75, 0.26, [0, theta, 0]);
      }
      if (a === angle) {
        const [px, pz] = loc(0, 0.93);
        sign(names[feature % names.length], px, pz, 4.46, theta, light);
        const [cx, cz] = loc(width * 0.32, 0.16);
        trim.box(c, cx, h * 0.61, cz, 0.99, h * 0.91, 0.47, [0, theta, 0]);
        for (const n of [-0.26, 0, 0.26]) {
          const [dx, dz] = loc(width * 0.32 + n, 0.405);
          accents.box(light, dx, h * 0.62, dz, 0.078, h * 0.86, 0.08, [0, theta, 0]);
        }
        if (id % 2 === 0) {
          const [ux, uz] = loc(-width * 0.25, 0.64);
          for (let n = 0; n < 9; n++) {
            const off = n * 0.41 - 1.62;
            trim.box(
              n % 2 ? 0xfff7df : 0xd65351,
              ux + Math.cos(theta) * off,
              3,
              uz - Math.sin(theta) * off,
              0.41,
              0.11,
              1.42,
              [0.31, theta, 0],
            );
          }
        }
      }
    }
    buildings.box(0x99939a, x + 1, h + 0.67, z, w * 0.46, 1.4, d * 0.37);
    for (let j = 0; j < 3; j++) trim.box(0xc5c4b9, x - 3 + j * 1.6, h + 0.39, z + 4, 1.3, 0.79, 1.33);
  }
  let seq = 0;
  for (const x of [-43, -17, 17, 43, 78])
    for (const z of [-78, -43, -17, 17, 43, 78]) {
      if ((x === -17 && z === 17) || (x === 43 && z === -17) || (x === 17 && z === 43)) continue;
      const id = seq % 6,
        coast = x === -43;
      hotel(
        x,
        z,
        coast ? 14 : 14 + rnd() * 3,
        14 + rnd() * 3,
        coast ? [3, 2, 4, 2, 3, 4][id] : 2 + Math.floor(rnd() * 5),
        id,
        coast ? 3 : x === 78 ? 3 : z > 0 ? 2 : 0,
        seq++,
      );
    }
  for (let i = 0; i < 6; i++) {
    const m = new T.MeshLambertMaterial({ map: windowTypes[i], emissiveMap: windowTypes[i] });
    facadeMats.push(m);
    mesh(scene, facadesGeo[i].geom(), m);
  }
  // Skyline behind the inlet and the playable street grid.
  const towers = new Batch();
  for (let j = 0; j < 104; j++) {
    const az = (j * PI * 2) / 104,
      dist = 146 + rnd() * 61,
      x = Math.sin(az) * dist,
      z = Math.cos(az) * dist;
    if (x < -60 || z < -130) continue;
    const w = 8 + rnd() * 14,
      d = 8 + rnd() * 12,
      h = 11 + rnd() ** 2 * 47,
      sh = 0x677084;
    const geo = new T.BoxGeometry(w, h, d),
      uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * Math.ceil(h / 7));
    towers.put(geo, sh, v(x, h / 2, z), v(1, 1, 1));
    distant.box(0x47485b, x, h + 1, z, w * 0.56, 2, d * 0.73);
    if (j % 3 === 0) distant.rod(0x4d5662, [x, h, z], [x, h + 7, z], 0.28);
  }
  mesh(scene, towers.geom(), new T.MeshBasicMaterial({ map: windowTypes[3], vertexColors: true }), 0, 0, 0, false);
  mesh(scene, distant.geom(), new T.MeshBasicMaterial({ vertexColors: true }), 0, 0, 0, false);
  // Arching palm leaves. A cutout along each curved frond casts a feathered shadow.
  const leafMap = canvasMap(256, 512, (g) => {
    for (let side of [-1, 1])
      for (let j = 0; j < 58; j++) {
        const t = j / 60,
          y = t * 440,
          w = side * (21 + 95 * Math.sin(t ** 0.75 * PI)) * (0.75 + rnd() * 0.25);
        g.beginPath();
        g.moveTo(128, y);
        g.quadraticCurveTo(128 + w * 0.55, y - 15, 128 + w, y + 48 + rnd() * 23);
        g.quadraticCurveTo(128 + w * 0.56, y + 7, 128, y + 15);
        g.fillStyle = ['#284429', '#1d3625', '#2c4736', '#48652d', '#304738'][j % 5];
        g.fill();
      }
    g.beginPath();
    g.moveTo(124, 0);
    g.lineTo(128, 503);
    g.lineTo(132, 0);
    g.fillStyle = '#7c9145';
    g.fill();
  });
  const crown = new Batch();
  for (let j = 0; j < 21; j++) {
    const theta = j * 2.4,
      t = j / 21,
      len = 2.75 + rnd() * 1.64,
      leaf = new T.PlaneGeometry(1, 1, 1, 8);
    const a = leaf.attributes.position;
    for (let k = 0; k < a.count; k++) {
      const s = Math.floor(k / 2) / 8;
      a.setXYZ(
        k,
        ((k % 2) - 0.5) * (1.26 + 0.41 * t),
        len * (s * (1.71 - t * 1.55) - s * s * (0.96 + t * 0.14)),
        len * s * (0.64 + 0.5 * t),
      );
    }
    leaf.computeVertexNormals();
    crown.put(leaf, j % 2 ? 0xdffff4 : 0xffffff, v(0, rnd() * 0.23, 0), v(1, 1, 1), [
      0,
      theta,
      rnd() * 0.54 - 0.27,
    ]);
  }
  const leafGeo = crown.geom(),
    palms = [];
  function palm(x, z, h) {
    const lean = (rnd() - 0.5) * 1.35;
    collision(x, z, 0.39, 0.39, h);
    for (let i = 0; i < 14; i++) {
      const f = i / 14,
        t = (i + 1) / 14;
      props.rod(
        i % 3 ? 0x4a3f36 : 0x514238,
        [x + lean * f * f, h * f, z],
        [x + lean * t * t, h * t + 0.02, z],
        0.415 - 0.23 * f,
      );
    }
    for (let i = 0; i < 5; i++) {
      const a = i * 1.256;
      props.oval(
        i % 2 ? 0x274332 : 0x38562d,
        x + Math.sin(a) * 0.33,
        0.25,
        z + Math.cos(a) * 0.33,
        0.66,
        0.45,
        0.68,
      );
    }
    props.oval(0x524e31, x + lean, h - 0.14, z, 0.69, 0.68, 0.67);
    palms.push([x + lean, h, z, 0.8 + rnd() * 0.33, rnd() * PI * 2]);
  }
  for (const z of [-85, -71, -54, -39, -25, -11, 5, 19, 33, 47, 63, 78, 88]) {
    palm(-68.2, z, 6.4 + rnd() * 3.7);
    if (Math.abs(z) > 9 && Math.abs(z - 60) > 6) palm(-52.16, z + 1, 5.6 + rnd() * 3.6);
  }
  for (const x of [-8.6, 8.3, 52, 68.6])
    for (const z of [-78, -49, -24, 14, 41, 74]) palm(x, z, 5.7 + rnd() * 3.7);
  const leaves = new T.InstancedMesh(
    leafGeo,
    new T.MeshLambertMaterial({ map: leafMap, vertexColors: true, alphaTest: 0.43, side: T.DoubleSide }),
    palms.length,
  );
  const o = new T.Object3D();
  palms.forEach(([x, y, z, s, a], i) => {
    o.position.set(x, y, z);
    o.scale.setScalar(s);
    o.rotation.y = a;
    o.updateMatrix();
    leaves.setMatrixAt(i, o.matrix);
  });
  leaves.frustumCulled = false;
  leaves.castShadow = true;
  scene.add(leaves);
  // Seawall, marina, deck furniture, low cover and public squares.
  trim.box(0xbdb5a7, -89.86, 0.32, 0, 0.53, 0.64, 185);
  trim.box(0x495466, -89.86, 0.95, 0, 0.087, 0.085, 185);
  for (let z = -90; z < 90; z += 3) props.box(0x4e5461, -89.86, 0.74, z, 0.08, 0.53, 0.08);
  for (const z of [-90, 90]) trim.box(0xb5aba1, 0, 0.49, z, 180, 0.98, 0.45);
  trim.box(0xb5aba1, 90, 0.49, 0, 0.45, 0.98, 180);
  for (let i = 0; i < 5; i++) {
    const z = -84 + 35 * i,
      x = -116 - rnd() * 23;
    props.form(
      0xe1e6e8,
      [
        [-0.62, 1.05, 3.24, x, z],
        [0.83, 1.94, 5.73, x, z],
        [1.28, 2.04, 5.91, x, z],
      ],
      10,
      0.55,
    );
    props.box(0x475679, x, 1.86, z, 3.41, 1.27, 5.66);
    trim.box(0xfffcf6, x, 2.55, z, 3.78, 0.17, 6.06);
    props.rod(0x616c7a, [x, 2.42, z], [x, 5.34, z], 0.082);
  }
  for (const [x, z] of [
    [-17, 17],
    [43, -17],
    [17, 43],
    [-79, 15],
    [-79, 48],
    [-79, -29],
    [-79, -68],
    [-79, 74],
  ]) {
    for (const side of [-1, 1]) {
      const a = x + side * 3.68;
      props.rod(0x524232, [a, 0, z], [a, 2.72, z], 0.079);
      props.rod(0x8d6250, [a, 0, z], [a, 0.78, z], 0.24);
      props.rod(0xe5b998, [a, 0.752, z], [a, 0.823, z], 1.54);
      props.form(
        side === 1 ? 0xff9362 : 0x5fdcce,
        [
          [2.18, 2.14, 2.14, a, z],
          [2.34, 2.11, 2.11, a, z],
          [2.87, 0.21, 0.21, a, z],
        ],
        10,
      );
      collision(a, z, 1.36, 1.36, 0.8);
    }
    trim.box(0xbeb6ad, x, 0.415, z + 4, 8, 0.83, 1.3);
    collision(x, z + 4, 8, 1.3, 1.17);
    for (let i = -4; i <= 4; i++)
      props.oval(i % 2 ? 0x367b53 : 0x526c3c, x + i * 0.82, 1, z + 4, 1.61, 0.99, 0.99);
  }
  for (const z of [-78, -53, -19, 8, 35, 62, 87]) {
    for (const x of [-71, -84]) {
      props.box(0x885840, x, 0.48, z, 0.55, 0.118, 2.36);
      props.box(0x9d6349, x - 0.24, 0.81, z, 0.086, 0.48, 2.36);
      for (const side of [-1, 1]) props.box(0x27303a, x, 0.25, z + 0.82 * side, 0.34, 0.5, 0.095);
      collision(x, z, 0.55, 2.36, 1);
    }
  }

  const lamps = [];
  for (const r of [-60, 0, 60])
    for (const u of [-82, -46, -17, 13, 39, 79])
      for (const axis of [0, 1]) {
        const x = axis ? r - 6.52 : u,
          z = axis ? u : r + 6.52;
        const ex = x + (axis ? 1.46 : 0),
          ez = z + (axis ? 0 : -1.46);
        props.rod(0x323644, [x, 0, z], [x, 5.42, z], 0.118);
        props.rod(0x222737, [x, 0, z], [x, 1, z], 0.205);
        props.rod(0x323644, [x, 5.33, z], [ex, 5.87, ez], 0.1);
        props.box(0x272e3b, ex, 5.86, ez, axis ? 0.82 : 0.4, 0.13, axis ? 0.4 : 0.82);
        accents.box(0xffe1a3, ex, 5.78, ez, axis ? 0.75 : 0.35, 0.067, axis ? 0.35 : 0.75);
        lamps.push({ x: ex, z: ez, y: 5.52 });
        collision(x, z, 0.18, 0.18, 5.4);
      }
  // Coupés with tapered glass, recessed wheels, bumpers, side mirrors and light bars.
  const cars = new Batch(),
    glass = new Batch(),
    rubber = new Batch();
  function car(x, z, rot, paint) {
    const frame = new Batch(),
      windows = new Batch(),
      base = new Batch(),
      lamp = new Batch();
    frame.form(
      paint,
      [
        [0.17, 0.86, 1.93],
        [0.29, 1.01, 2.16],
        [0.6, 1.014, 2.21],
        [0.758, 0.96, 2.16],
        [0.842, 0.91, 1.82],
      ],
      16,
      0.32,
    );
    windows.form(
      0x253244,
      [
        [0.79, 0.902, 1.47, 0, 0.09],
        [1.262, 0.749, 0.908, 0, 0.172],
        [1.305, 0.69, 0.832, 0, 0.173],
      ],
      12,
      0.4,
    );
    frame.form(
      paint,
      [
        [1.262, 0.772, 0.92, 0, 0.17],
        [1.343, 0.679, 0.81, 0, 0.18],
      ],
      12,
      0.38,
    );
    base.box(0x1b1a23, 0, 0.318, -2.146, 1.72, 0.24, 0.099);
    base.box(0x111624, 0, 0.487, 2.179, 1.68, 0.36, 0.092);
    base.box(0xc3c8da, 0, 0.452, 2.231, 0.46, 0.156, 0.025);
    base.box(0x242027, 0, 0.198, 2.16, 1.79, 0.13, 0.124);
    for (const s of [-1, 1]) {
      lamp.box(0xff3c29, s * 0.537, 0.65, 2.206, 0.718, 0.093, 0.07);
      lamp.box(0xfff5de, s * 0.64, 0.626, -2.158, 0.418, 0.108, 0.092);
      base.rod(0x94999b, [s * 0.67, 0.236, 2.1], [s * 0.67, 0.236, 2.267], 0.113);
      frame.rod(paint, [s * 0.827, 0.796, -1.23], [s * 0.7, 1.299, -0.554], 0.061);
      frame.rod(paint, [s * 0.827, 0.796, 1.45], [s * 0.7, 1.299, 0.847], 0.14);
      frame.box(paint, 1.006 * s, 0.9, -0.657, 0.29, 0.102, 0.154);
      base.box(0x212332, s * 0.974, 0.696, 0.399, 0.026, 0.037, 0.194);
      for (const t of [-1.37, 1.33]) {
        base.rod(0x111420, [s * 0.808, 0.363, t], [s * 1.05, 0.363, t], 0.717);
        base.rod(0x777c87, [s * 1.051, 0.363, t], [s * 1.06, 0.363, t], 0.504);
        base.rod(0x222932, [s * 1.06, 0.363, t], [s * 1.067, 0.363, t], 0.422);
        for (let i = 0; i < 5; i++)
          base.box(0x92909b, s * 1.069, 0.363, t, 0.022, 0.44, 0.028, [(PI * i) / 5, 0, 0]);
      }
    }
    for (const [b, src] of [
      [cars, frame],
      [glass, windows],
      [rubber, base],
      [accents, lamp],
    ])
      b.put(src.geom(), 0xffffff, v(x, 0, z), v(1, 1, 1), [0, rot, 0]);
    const h = Math.abs(Math.sin(rot)) > 0.6;
    collision(x, z, h ? 4.4 : 2.02, h ? 2.02 : 4.4, 1.34);
  }

  const colors = [0x166785, 0xe7643d, 0x75809c, 0xe2d9c8, 0x29293e, 0x993e50];
  [
    [-56.1, 9, 0],
    [-63.9, -19, 2],
    [-56.1, -52, 0],
    [-56.3, 78, 0],
    [-64, 39, 2],
    [4, -24, 0],
    [-4, 45, 2],
    [64, 13, 0],
    [56, -50, 2],
    [-36, -4, 1],
    [21, 4, 3],
    [39, -56, 3],
    [-15, 64, 3],
    [-41, 56, 1],
    [77, -4, 1],
    [32, 56, 1],
  ].forEach(([x, z, r], i) => car(x, z, (r * PI) / 2, colors[i % 6]));
  mesh(scene, cars.geom(), painted(0.28, 0.14));
  mesh(scene, rubber.geom(), painted(0.58));
  mesh(scene, glass.geom(), painted(0.14, 0.17));
  mesh(scene, buildings.geom(), new T.MeshLambertMaterial({ vertexColors: true }));
  mesh(scene, trim.geom(), new T.MeshLambertMaterial({ vertexColors: true }));
  mesh(scene, props.geom(), new T.MeshLambertMaterial({ vertexColors: true }));
  const glowMat = new T.MeshBasicMaterial({ vertexColors: true });
  mesh(scene, accents.geom(), glowMat, 0, 0, 0, false);
  const glassMat = new T.MeshBasicMaterial({ map: shopTex });
  mesh(scene, panes.geom(), glassMat, 0, 0, 0, false);
  // Bake soft contact shadows into a single texture shared by sidewalks and asphalt.
  occlusion.value = canvasMap(1024, 1024, (g, w) => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, w);
    const scale = w / 204;
    g.translate(w * 0.5, w * 0.5);
    g.scale(scale, scale);
    for (const b of B) {
      const a = b.x1 - b.x0,
        d = b.z1 - b.z0;
      g.save();
      g.translate((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2);
      g.shadowColor = '#000';
      g.shadowBlur = a > 5 ? 18 : 6;
      g.fillStyle = '#000d';
      g.fillRect(-a / 2, -d / 2, a, d);
      g.restore();
    }
  });
  occlusion.value.encoding = T.LinearEncoding;
  sidewalks.material.onBeforeCompile = (s) => {
    s.uniforms.occlusion = occlusion;
    s.vertexShader =
      'varying vec2 groundUV;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ngroundUV=vec2(.5+position.x/204.,.5-position.z/204.);',
      );
    s.fragmentShader =
      'uniform sampler2D occlusion;varying vec2 groundUV;\n' +
      s.fragmentShader.replace(
        '#include <tonemapping_fragment>',
        'gl_FragColor.rgb*=texture2D(occlusion,groundUV).rrr;\n#include <tonemapping_fragment>',
      );
  };
  for (let i = 0; i < 3; i++) {
    const c = [0x3fff95, 0x40adff, 0xffc350][i],
      g = new Batch();
    g.box(0x192433, 0, 0, 0, 0.66, 0.44, 0.46);
    for (const s of [-1, 1]) {
      g.box(c, 0, 0, 0.24 * s, 0.47, 0.33, 0.02);
      if (!i) {
        g.box(0x143641, 0, 0, 0.255 * s, 0.21, 0.062, 0.012);
        g.box(0x143641, 0, 0, 0.255 * s, 0.062, 0.21, 0.012);
      } else if (i === 1) g.oval(0x143655, 0, 0, 0.249 * s, 0.169, 0.24, 0.035);
      else for (let j = -1; j < 2; j++) g.box(0x4a2913, j * 0.084, 0, 0.255 * s, 0.043, 0.154, 0.012);
    }
    const geo = g.geom();
    for (const [x, z] of [
      [-62 + i * 2, 17 - i * 15],
      [2, 47 - i * 42],
      [60, 16 - i * 22],
      [36 - i * 34, -60],
      [47 - i * 36, 60],
    ]) {
      const m = mesh(scene, geo, glowMat, x, 0.84, z, false);
      pick.push({ m, x, z, t: i, on: true, rt: 0 });
    }
  }
  const drum = new Batch();
  drum.rod(0xa12b22, [0, -0.55, 0], [0, 0.55, 0], 0.69);
  for (const y of [-0.51, -0.22, 0.23, 0.5])
    drum.rod(y > 0.1 ? 0xffae37 : 0x202728, [0, y - 0.032, 0], [0, y + 0.032, 0], 0.707);
  const drumGeo = drum.geom(),
    drumMat = painted();
  for (const [x, z] of [
    [-55, 6],
    [-65, 48],
    [-55, -39],
    [5, 21],
    [-5, -46],
    [48, 5],
    [65, -33],
    [-28, 5],
    [-43, -55],
    [55, 39],
    [18, 55],
    [41, 65],
    [-4, 68],
    [-76, -56],
  ]) {
    const m = mesh(scene, drumGeo, drumMat, x, 0.55, z);
    barrels.push({ m, x, z, alive: true, rt: 0, fuse: -1 });
  }
  const lights = Array.from({ length: 3 }, () => {
    const l = new T.PointLight(0xffbb75, 0, 15, 1.7);
    scene.add(l);
    return l;
  });
  const glowMaterial = new T.SpriteMaterial({
    map: glow,
    blending: T.AdditiveBlending,
    color: 0xffc483,
    depthWrite: false,
  });
  const glows = lights.map(() => {
    const s = new T.Sprite(glowMaterial);
    s.scale.setScalar(3.6);
    scene.add(s);
    return s;
  });
  let q = 1,
    nextLamp = 0,
    frame = 0;
  const toneDay = color(0xb2d8f7),
    toneDusk = color(0xe3776b),
    toneNight = color(0x242943);
  function tick(dt, time, phase, pl) {
    clock.value = time;
    let h =
      phase === 'night'
        ? -1
        : phase === 'day'
          ? 1
          : phase === 'cycle'
            ? Math.cos((time / 240 - 0.216) * PI * 2)
            : 0.18;
    const d = (day.value = clamp((h + 0.32) * 2.1)),
      k = (dusk.value = clamp(1.48 - 1.82 * Math.abs(h)));
    const s = dir.value
      .set(-0.16 - 0.61 * clamp(h - 0.19), 0.19 + Math.max(0, h) * 0.89 + 0.46 * clamp(-h), -1)
      .normalize();
    sky.position.copy(cam.position);
    sun.position
      .copy(s)
      .multiplyScalar(154)
      .add(v(pl.x, 0, pl.z));
    sun.target.position.set(pl.x, 0, pl.z);
    sun.color.setRGB(0.44 + 0.56 * d, 0.54 + 0.4 * d - 0.51 * k, 0.99 - 0.77 * k);
    sun.intensity = 0.29 + 1.95 * d;
    hemi.color.setRGB(0.37 + 0.29 * d, 0.44 + 0.29 * d, 0.98);
    hemi.groundColor.setRGB(0.34, 0.255, 0.29);
    hemi.intensity = 0.17 + 0.64 * d - 0.31 * k;
    fog.color
      .copy(toneNight)
      .lerp(toneDay, d)
      .lerp(toneDusk, k * 0.73);
    fog.near = 11;
    fog.far = 185 + 49 * d;
    stars.material.opacity = 1 - d;
    stars.position.copy(cam.position);
    const nt = 1 - d + 0.42 * k;
    glowMat.color.setScalar(1.2 + nt * 1.3);
    glowMaterial.opacity = nt * 0.43;
    for (const m of facadeMats) m.emissive.setScalar(0.009 + 0.059 * nt);
    for (const l of lights) l.intensity = nt * 4.8;
    if ((nextLamp -= dt) <= 0) {
      nextLamp = 0.3;
      const dist = (a) => (a.x - pl.x) ** 2 + (a.z - pl.z) ** 2;
      lamps.sort((a, b) => dist(a) - dist(b));
      lights.forEach((l, i) => {
        const a = lamps[i];
        l.position.set(a.x, a.y, a.z);
        glows[i].position.copy(l.position);
      });
    }
  }
  function reflect(gunRoot) {
    if (!q || (q === 1 && frame++ % 2)) return;
    const aim = cam.getWorldDirection(v());
    aim.y *= -1;
    mirror.position.copy(cam.position);
    mirror.position.y *= -1;
    mirror.lookAt(aim.add(mirror.position));
    mirror.projectionMatrix.copy(cam.projectionMatrix);
    mirror.updateMatrixWorld();
    matrix.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
    const visible = gunRoot.visible;
    gunRoot.visible = road.visible = sea.visible = sidewalks.visible = false;
    R.shadowMap.autoUpdate = false;
    R.setRenderTarget(reflection);
    R.render(scene, mirror);
    R.shadowMap.autoUpdate = true;
    road.visible = sea.visible = sidewalks.visible = true;
    gunRoot.visible = visible;
  }
  function quality(level) {
    q = level;
    detail.value = q;
    frame = 0;
    const width = [2, 320, 640, 1024][q];
    reflection.setSize(width, Math.min(1440, Math.ceil(width / cam.aspect)));
    for (const tex of [streetMap, concrete, shopTex, ...windowTypes]) {
      tex.anisotropy = Math.min([1, 2, 4, 8][q], R.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
    }
  }
  return { tick, quality, reflect, bay, clouds, day, dusk, dir };
}
