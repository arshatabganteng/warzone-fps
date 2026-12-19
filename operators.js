import { Batch, mesh, painted, canvasMap } from './mesh.js';
const T = THREE;
export const suits = {
  RANGER: [0x434e46, 0x242e2e, 0x768073, 0xf56941, 0x262828, 0xb17c5a],
  SHADOW: [0x212638, 0x10141f, 0x3e4459, 0xc495ff, 0x1d2132, 0x8f563b],
  RECON: [0xb1b1a9, 0x465562, 0xe5e0d3, 0x4eeafb, 0x596672, 0xb58059],
  INFECTED: [0x515943, 0x343d37, 0x4b544d, 0xb0ff55, 0x282c25, 0x7b9565],
};
export const finishes = {
  DEFAULT: [0x252b34, 0x46525e, 0xff7241],
  CRIMSON: [0x340e1b, 0xbd2235, 0xffb390],
  ARCTIC: [0x496071, 0xd5dfe3, 0x4fcbfa],
  GOLD: [0x3a2b23, 0xd59b42, 0xffe69a],
};
// Seamless wear and ripstop grain in object space follow each articulated part.
const weave = canvasMap(256, 256, (g) => {
  const d = g.createImageData(256, 256);
  let seed = 137;
  for (let y = 0, i = 0; y < 256; y++)
    for (let x = 0; x < 256; x++, i += 4) {
      seed = (1664525 * seed + 1013904223) >>> 0;
      const amount = seed / 4294967296;
      d.data[i] = Math.min(255, 86 + amount * 115 + ((x + y) % 3 === 0 ? 35 : 0));
      d.data[i + 1] = x % 14 === 0 || y % 14 === 0 ? 130 : 222;
      d.data[i + 2] = amount * 255;
      d.data[i + 3] = 255;
    }
  g.putImageData(d, 0, 0);
});
weave.encoding = THREE.LinearEncoding;
weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
export function surface(steel = false) {
  const m = steel ? painted(0.48, 0.22) : painted(0.86, 0.015);
  m.customProgramCacheKey = () => (steel ? 'coated-metal' : 'woven');
  m.onBeforeCompile = (s) => {
    s.uniforms.weave = { value: weave };
    s.vertexShader =
      'varying vec3 localSurface;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocalSurface=position;');
    s.fragmentShader =
      'varying vec3 localSurface;uniform sampler2D weave;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
   #include <color_fragment>
   vec2 fabricUV=vec2(localSurface.x+localSurface.z*.52,localSurface.y+localSurface.z*.73);
   vec3 thread=texture2D(weave,fabricUV*4.).rgb;
   float coarse=texture2D(weave,fabricUV*.33).b;
   diffuseColor.rgb*=${steel ? '(.48+.60*thread.r+.21*coarse)' : '(.17+thread.r*.83)*thread.g*(.56+.51*coarse)'};
  `,
      );
  };
  return m;
}
const fabric = surface(),
  metal = surface(true),
  dark = 0x141921,
  steel = 0x55616c;
const cache = new Map();
function cached(key, build) {
  if (!cache.has(key)) cache.set(key, build());
  return cache.get(key);
}
// All dimensions in metres. Local forward points down -Z in both cameras.
function tailor(id, team) {
  const [cloth, plate, trim, signal, leg, skin] = suits[id],
    accent = team || signal,
    zombie = id === 'INFECTED';
  const body = new Batch(),
    head = new Batch();
  body.form(
    cloth,
    [
      [0.788, 0.162, 0.115],
      [0.85, 0.202, 0.135],
      [1, 0.158, 0.11],
      [1.18, 0.182, 0.123],
      [1.34, 0.218, 0.145],
      [1.42, 0.23, 0.113],
      [1.47, 0.105, 0.082],
    ],
    16,
    0.82,
  );
  body.form(
    plate,
    [
      [1, 0.17, 0.118],
      [1.04, 0.182, 0.145],
      [1.28, 0.208, 0.164],
      [1.38, 0.175, 0.149],
      [1.42, 0.144, 0.113],
    ],
    14,
    0.63,
  );
  body.form(
    dark,
    [
      [0.9, 0.183, 0.129],
      [0.91, 0.19, 0.135],
      [0.979, 0.187, 0.133],
      [0.984, 0.18, 0.129],
    ],
    14,
    0.7,
  );
  body.rod(skin, [0, 1.38, 0], [0, 1.59, -0.034], 0.151);
  body.oval(cloth, 0, 1.469, -0.013, 0.252, 0.107, 0.247);
  body.box(trim, 0, 0.943, -0.143, 0.087, 0.047, 0.019);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      body.box(plate, side * (0.066 + j * 0.03), 0.936, -0.122, 0.013, 0.067, 0.012);
      body.box(trim, side * 0.136, 1.131 + j * 0.018, 0.248, 0.012, 0.012, 0.007);
    }
    body.box(plate, side * 0.11, 1.296, 0.222, 0.041, 0.218, 0.057, [-0.22, 0, side * 0.18]);
    body.box(cloth, side * 0.087, 1.085, 0.181, 0.119, 0.122, 0.139);
    body.box(plate, side * 0.087, 1.12, 0.244, 0.121, 0.055, 0.016);
    body.box(trim, side * 0.084, 1.098, 0.255, 0.01, 0.016, 0.006);
  }
  body.box(accent, 0, 1.329, 0.242, 0.112, 0.015, 0.011);
  body.box(plate, 0, 1.248, 0.239, 0.164, 0.083, 0.009);
  body.box(leg, 0, 1.23, 0.168, 0.305, 0.369, 0.125, [-0.05, 0, 0]);
  for (let i = -1; i <= 1; i++) {
    body.box(plate, i * 0.106, 1.128, -0.169, 0.097, 0.162, 0.062);
    body.box(cloth, i * 0.106, 1.18, -0.205, 0.099, 0.051, 0.018);
    body.box(trim, i * 0.106, 1.148, -0.216, 0.025, 0.042, 0.009);
    body.box(leg, i * 0.106, 0.94, 0.131, 0.084, 0.107, 0.054);
    for (let k = 0; k < 3; k++) body.box(cloth, i * 0.102, 1.15 + k * 0.043, 0.236, 0.093, 0.026, 0.01);
  }
  body.box(dark, 0, 1.31, -0.166, 0.18, 0.076, 0.01);
  for (let i = 0; i < 3; i++) body.box(accent, (i - 1) * 0.028, 1.31, -0.173, 0.016, 0.038, 0.004, [0, 0, -0.43]);
  for (const s of [-1, 1]) {
    body.box(cloth, s * 0.14, 1.35, -0.125, 0.066, 0.243, 0.056, [0.33, 0, -s * 0.14]);
    body.box(trim, s * 0.143, 1.412, -0.136, 0.057, 0.039, 0.018, [0.35, 0, -s * 0.14]);
    body.box(dark, s * 0.143, 1.414, -0.147, 0.035, 0.016, 0.01, [0.35, 0, -s * 0.14]);
    body.box(plate, s * 0.176, 0.938, -0.035, 0.062, 0.14, 0.126);
    body.box(leg, s * 0.18, 1.13, 0.01, 0.06, 0.16, 0.18);
    body.box(accent, s * 0.131, 1.345, -0.163, 0.057, 0.019, 0.012);
  }
  body.rod(dark, [0.135, 1.4, 0.18], [0.15, 1.61, 0.16], 0.012);
  head.form(
    skin,
    [
      [-0.137, 0.055, 0.052, 0, -0.058],
      [-0.092, 0.088, 0.084, 0, -0.027],
      [-0.022, 0.099, 0.114],
      [0.073, 0.096, 0.105],
      [0.122, 0.075, 0.085],
      [0.145, 0.033, 0.046],
    ],
    16,
    0.86,
  );
  // Lower face wrap, bridge, mirrored lenses, ear cups and microphone.
  head.form(
    leg,
    [
      [-0.155, 0.074, 0.065, 0, -0.025],
      [-0.115, 0.09, 0.09, 0, -0.029],
      [-0.053, 0.108, 0.116, 0, -0.017],
      [-0.026, 0.101, 0.114, 0, -0.012],
    ],
    14,
    0.7,
  );
  for (let i = 0; i < 3; i++)
    head.box(plate, 0, -0.065 - i * 0.018, -0.135 + i * 0.006, 0.097 - i * 0.009, 0.007, 0.009);
  head.oval(dark, 0, 0.002, -0.087, 0.224, 0.095, 0.106);
  for (const s of [-1, 1]) {
    head.oval(
      zombie ? signal : id === 'RANGER' ? 0xca864b : id === 'RECON' ? 0x71c2d5 : 0x645798,
      s * 0.046,
      0.006,
      -0.124,
      0.091,
      0.052,
      0.037,
      [0, -s * 0.27, s * 0.09],
    );
    head.box(zombie ? signal : 0xf4d8b7, s * 0.046, 0.019, -0.14, 0.054, 0.004, 0.003, [0, -s * 0.27, s * 0.09]);
    head.oval(plate, s * 0.11, -0.003, 0.008, 0.064, 0.13, 0.087);
    head.box(trim, s * 0.138, -0.005, 0.012, 0.013, 0.066, 0.04);
  }
  head.rod(dark, [0.123, -0.034, -0.013], [0.086, -0.087, -0.141], 0.009);
  head.oval(dark, 0.068, -0.087, -0.14, 0.058, 0.022, 0.026);
  if (id === 'RANGER' || id === 'RECON') {
    head.form(
      cloth,
      [
        [0.032, 0.132, 0.143],
        [0.054, 0.137, 0.151],
        [0.12, 0.119, 0.133],
        [0.152, 0.082, 0.089],
        [0.163, 0.043, 0.052],
      ],
      16,
      0.84,
    );
    head.form(
      plate,
      [
        [0.025, 0.13, 0.146],
        [0.044, 0.138, 0.153],
        [0.05, 0.134, 0.15],
      ],
      16,
      0.85,
    );
    head.box(plate, 0, 0.092, -0.144, 0.066, 0.073, 0.035, [0.15, 0, 0]);
    head.box(trim, 0, 0.092, -0.163, 0.037, 0.047, 0.008, [0.15, 0, 0]);
    if (id === 'RECON')
      for (const s of [-1, 1]) head.rod(dark, [s * 0.035, 0.108, -0.136], [s * 0.035, 0.126, -0.22], 0.058);
  } else {
    head.oval(leg, 0, 0.092, 0.01, 0.246, 0.159, 0.279);
    head.oval(cloth, 0, 0.045, -0.1, 0.26, 0.029, 0.223, [0.05, 0, 0]);
  }
  const legs = [-1, 1].map((s) => {
    const thigh = new Batch(),
      shin = new Batch();
    thigh.form(
      leg,
      [
        [-0.439, 0.079, 0.078, 0, -0.025],
        [-0.367, 0.084, 0.095, 0, -0.019],
        [-0.316, 0.096, 0.097],
        [-0.287, 0.09, 0.105],
        [-0.19, 0.103, 0.121],
        [0, 0.11, 0.119],
        [0.067, 0.095, 0.093],
      ],
      12,
    );
    for (let j = 0; j < 4; j++) {
      const y = -0.32 + j * 0.036;
      thigh.oval(j % 2 ? leg : plate, 0, y, -0.024, 0.196, 0.042, 0.178, [0.12, 0, s * (j % 2 ? 0.12 : -0.11)]);
      shin.oval(leg, 0, -0.145 - j * 0.026, 0.004, 0.151, 0.06, 0.151, [0, 0, s * 0.16]);
    }
    thigh.box(cloth, s * 0.079, -0.193, 0.005, 0.084, 0.162, 0.154);
    thigh.box(trim, s * 0.105, -0.143, 0, 0.045, 0.055, 0.165);
    thigh.rod(plate, [0, -0.3, 0], [0, -0.27, 0], 0.204, 0.226);
    shin.form(
      leg,
      [
        [-0.379, 0.07, 0.071],
        [-0.253, 0.067, 0.072],
        [-0.22, 0.08, 0.081],
        [-0.18, 0.071, 0.081],
        [-0.14, 0.084, 0.084, 0, 0.01],
        [-0.093, 0.078, 0.085],
        [0, 0.082, 0.08],
        [0.035, 0.073, 0.074],
      ],
      12,
    );
    shin.oval(plate, 0, -0.035, -0.062, 0.155, 0.194, 0.098);
    shin.oval(cloth, 0, -0.035, -0.098, 0.128, 0.147, 0.069);
    for (let j = 0; j < 3; j++) shin.box(leg, 0, -0.054 + j * 0.022, -0.133, 0.075, 0.008, 0.009);
    shin.form(
      dark,
      [
        [-0.462, 0.089, 0.15, 0, -0.061],
        [-0.427, 0.093, 0.153, 0, -0.061],
        [-0.375, 0.087, 0.141, 0, -0.053],
        [-0.326, 0.077, 0.089],
        [-0.26, 0.079, 0.081],
      ],
      12,
      0.62,
    );
    for (let i = 0; i < 4; i++) shin.box(steel, 0, -0.295 - i * 0.019, -0.08 - i * 0.008, 0.076, 0.006, 0.012);
    return [thigh.geom(), shin.geom()];
  });
  const arms = new Batch();
  for (const s of [-1, 1]) {
    const a = [s * 0.219, 1.376, 0.012],
      b = zombie ? [s * 0.218, 1.367, -0.31] : s < 0 ? [-0.187, 1.152, -0.228] : [0.271, 1.193, -0.208],
      hand = zombie ? [s * 0.17, 1.37, -0.59] : s < 0 ? [0.034, 1.245, -0.51] : [0.103, 1.19, -0.271];
    arms.oval(cloth, ...a, 0.182, 0.196, 0.198);
    arms.rod(cloth, a, b, 0.161);
    const p = (t) => a.map((n, i) => n * (1 - t) + b[i] * t);
    arms.rod(accent, p(0.27), p(0.4), 0.169);
    arms.rod(plate, p(0.63), p(0.77), 0.166);
    arms.oval(leg, ...b, 0.135, 0.13, 0.133);
    const mid = (t) => b.map((n, i) => n * (1 - t) + hand[i] * t);
    const forearm = id === 'RANGER' || zombie ? skin : leg;
    arms.rod(forearm, b, hand, 0.098);
    arms.oval(forearm, ...mid(0.27), 0.124, 0.128, 0.122);
    arms.rod(plate, mid(0.57), mid(0.8), 0.119);
    for (let j = 0; j < 4; j++)
      arms.oval(leg, hand[0], hand[1] + 0.026 - j * 0.019, hand[2] - 0.039, 0.109, 0.028, 0.051);
    arms.rod(
      dark,
      hand.map((n, i) => n * 0.7 + b[i] * 0.3),
      hand,
      0.112,
    );
    arms.oval(plate, ...hand, 0.116, 0.137, 0.117);
  }
  return { torso: body.geom(), head: head.geom(), arms: arms.geom(), legs };
}
// Open projection along -Z keeps the view through each scope unobstructed.
function housing(g, c, y, z, radius, bevel, depth) {
  const shape = new T.LatheGeometry(
    [
      [radius - bevel, -depth / 2],
      [radius - bevel, depth / 2 - 0.002],
      [radius - bevel + 0.002, depth / 2],
      [radius - 0.002, depth / 2],
      [radius, depth / 2 - 0.002],
      [radius, -depth / 2 + 0.002],
      [radius - 0.002, -depth / 2],
      [radius - bevel, -depth / 2],
    ].map(([x, z]) => new T.Vector2(x, z)),
    40,
  );
  const sizes = new T.Vector3(1, 1, 1);
  g.put(shape, c, new T.Vector3(0, y, z), sizes, [Math.PI / 2, 0, 0]);
  shape.dispose();
}
// Glass is attached to the weapon model so highlights follow the lift and recoil.
export function addLens(group, index) {
  if (index === 3) return;
  const scope = index === 1,
    pump = index === 2;
  const img = cached('coating', () =>
    canvasMap(256, 256, (g) => {
      const edge = g.createRadialGradient(128, 128, 20, 128, 128, 158);
      edge.addColorStop(0, '#429db409');
      edge.addColorStop(0.56, '#5099b512');
      edge.addColorStop(1, '#3388ad88');
      g.fillStyle = edge;
      g.fillRect(0, 0, 256, 256);
      const shine = g.createLinearGradient(0, 0, 190, 240);
      for (const [x, c] of [
        [0, '#bcf4ffac'],
        [0.17, '#9dbdff29'],
        [0.26, '#83aaff02'],
        [0.66, '#ffd7a500'],
        [1, '#ffa25f55'],
      ])
        shine.addColorStop(x, c);
      g.fillStyle = shine;
      g.fillRect(0, 0, 256, 256);
    }),
  );
  const shape = cached('glass' + index, () =>
    pump || scope ? new T.CircleGeometry(scope ? 0.04 : 0.042, 36) : new T.PlaneGeometry(0.077, 0.064),
  );
  const mat = cached(
    'coat' + index,
    () =>
      new T.MeshBasicMaterial({ map: img, transparent: true, depthWrite: false, opacity: scope ? 0.96 : 0.84 }),
  );
  return mesh(
    group,
    shape,
    mat,
    0,
    scope ? 0.115 : pump ? 0.132 : 0.118,
    scope ? 0.139 : pump ? 0.086 : 0.009,
    false,
  );
}
export function gunGeometry(finish, index) {
  return cached('weapon' + finish + index, () => {
    const [frame, coat, line] = finishes[finish],
      g = new Batch(),
      small = index === 3,
      snipe = index === 1,
      pump = index === 2;
    const muzzle = [-0.65, -1, -0.78, -0.3][index],
      end = small ? -0.181 : snipe ? -0.45 : pump ? -0.335 : -0.313;
    g.box(frame, 0, -0.012, (end + 0.14) / 2, 0.073, 0.089, 0.14 - end);
    g.box(coat, 0, 0.028, (end + 0.144) / 2, 0.076, 0.051, 0.144 - end);
    g.box(dark, 0, -0.093, 0.084, 0.056, 0.142, 0.083, [0.19, 0, 0]);
    g.rod(dark, [0, 0.018, end], [0, 0.018, muzzle], small ? 0.028 : 0.035);
    g.rod(frame, [0, 0.018, muzzle + 0.093], [0, 0.018, muzzle], snipe ? 0.062 : 0.049);
    for (const s of [-1, 1]) {
      g.box(line, 0.039 * s, 0.037, -0.006, 0.004, 0.009, 0.225);
      g.box(dark, 0.04 * s, 0.012, 0.025, 0.005, 0.023, 0.08);
      for (let i = 0; i < 4; i++) g.box(steel, 0.04 * s, -0.024, 0.015 + i * 0.027, 0.006, 0.009, 0.009);
      for (let i = 0; i < (small ? 6 : 13); i++)
        g.box(frame, 0.038 * s, 0.025, end + 0.014 + i * 0.014, 0.008, 0.03, 0.007, [0.18, 0, 0]);
    }
    if (small) {
      g.box(dark, 0, 0.063, -0.17, 0.01, 0.014, 0.014);
      g.box(0xff7240, 0, 0.066, -0.162, 0.006, 0.007, 0.003);
      for (const s of [-1, 1]) {
        g.box(dark, 0.018 * s, 0.062, 0.129, 0.014, 0.018, 0.02);
        g.box(0xb2ffe0, 0.018 * s, 0.066, 0.14, 0.006, 0.006, 0.002);
        g.box(frame, 0.027 * s, 0.04, 0.145, 0.009, 0.023, 0.005);
      }
      g.box(dark, 0, 0.022, 0.143, 0.046, 0.038, 0.008);
      g.rod(steel, [0, 0.024, 0.144], [0, 0.024, 0.149], 0.018);
      g.rod(dark, [0, 0.024, 0.148], [0, 0.024, 0.15], 0.012);
    } else {
      g.box(frame, 0, -0.025, 0.236, 0.061, 0.082, 0.202);
      g.box(dark, 0, -0.03, 0.339, 0.069, 0.117, 0.024);
      g.box(frame, 0, -0.112, -0.048, 0.055, 0.176, 0.079, [-0.14, 0, 0]);
      for (let i = 0; i < 23; i++) g.box(dark, 0, 0.061, 0.124 - i * 0.018, 0.058, 0.013, 0.01);
      for (let i = 0; i < 4; i++)
        g.rod(steel, [0, 0.018, end - 0.012 - i * 0.016], [0, 0.018, end - 0.02 - i * 0.016], 0.045);
      if (snipe) {
        g.box(dark, 0, 0.066, -0.03, 0.036, 0.026, 0.142);
        housing(g, frame, 0.115, -0.071, 0.041, 0.006, 0.35);
        for (const z of [-0.226, 0.107]) housing(g, dark, 0.115, z, 0.05, 0.011, 0.074);
        housing(g, steel, 0.115, 0.137, 0.051, 0.004, 0.007);
        for (let i = 0; i < 6; i++) housing(g, frame, 0.115, 0.09 + i * 0.006, 0.051, 0.004, 0.005);
        g.rod(dark, [0.039, 0.115, -0.06], [0.063, 0.115, -0.06], 0.039);
        g.rod(steel, [0, 0.153, -0.047], [0, 0.181, -0.047], 0.033);
      } else if (pump) {
        housing(g, frame, 0.132, 0.076, 0.049, 0.008, 0.043);
        housing(g, steel, 0.132, 0.092, 0.05, 0.003, 0.006);
        g.box(frame, 0, 0.08, 0.076, 0.069, 0.027, 0.066);
        g.box(dark, 0, 0.079, 0.108, 0.06, 0.018, 0.009);
        for (const s of [-1, 1]) {
          g.rod(steel, [s * 0.029, 0.09, 0.109], [s * 0.029, 0.09, 0.115], 0.009);
          g.box(line, s * 0.022, 0.08, 0.114, 0.007, 0.004, 0.002);
        }
        g.rod(frame, [0, -0.026, -0.26], [0, -0.026, -0.649], 0.047);
        for (let i = 0; i < 9; i++) g.box(coat, 0, -0.045, -0.233 - i * 0.021, 0.087, 0.074, 0.014);
      } else {
        for (const s of [-1, 1]) g.box(frame, s * 0.044, 0.115, 0.001, 0.012, 0.078, 0.048);
        g.box(frame, 0, 0.155, 0.001, 0.081, 0.01, 0.048);
        for (const s of [-1, 1]) {
          g.box(frame, s * 0.039, 0.149, 0.001, 0.013, 0.017, 0.048, [0, 0, s * 0.73]);
          g.box(steel, s * 0.045, 0.112, 0.026, 0.003, 0.05, 0.002);
          g.rod(steel, [s * 0.045, 0.09, 0.024], [s * 0.045, 0.09, 0.028], 0.008);
          g.rod(dark, [s * 0.045, 0.09, 0.028], [s * 0.045, 0.09, 0.03], 0.004);
        }
        g.box(dark, 0, 0.075, 0.001, 0.103, 0.023, 0.063);
        g.rod(frame, [-0.057, 0.082, 0.001], [-0.041, 0.082, 0.001], 0.026);
        g.box(coat, 0, 0.072, 0.033, 0.079, 0.011, 0.003);
        g.box(line, 0.024, 0.072, 0.036, 0.012, 0.004, 0.002);
        // Controls, inset screws and witness marks on the back of the optic.
        for (const s of [-1, 1]) {
          g.box(steel, s * 0.045, 0.142, 0.026, 0.007, 0.005, 0.002);
          g.rod(dark, [s * 0.026, 0.074, 0.034], [s * 0.026, 0.074, 0.039], 0.013);
          g.rod(steel, [s * 0.026, 0.074, 0.039], [s * 0.026, 0.074, 0.04], 0.007);
          g.box(dark, s * 0.026, 0.074, 0.041, 0.006, 0.0016, 0.001, [0, 0, s * 0.7]);
          g.box(dark, s * 0.016, 0.157, 0.027, 0.009, 0.002, 0.002);
        }
        g.box(frame, 0, 0.074, 0.035, 0.026, 0.013, 0.007);
        for (let i = 0; i < 3; i++)
          g.box(line, (i - 1) * 0.005, 0.074, 0.039, 0.0028, 0.005, 0.001, [0, 0, -0.39]);
      }
      g.box(dark, 0, 0.068, end, 0.015, 0.041, 0.018);
      for (let i = 0; i < 4; i++)
        g.box(steel, -0.038, -0.01, 0.139 - i * 0.013, 0.012, 0.038, 0.005, [0.11, 0, 0]);
      for (const s of [-1, 1]) {
        g.box(dark, s * 0.039, -0.018, -0.099, 0.011, 0.034, 0.127);
        g.box(coat, s * 0.045, -0.018, -0.099, 0.005, 0.023, 0.105);
        for (let j = 0; j < 5; j++)
          g.box(frame, s * 0.046, -0.018, -0.06 - j * 0.019, 0.007, 0.018, 0.008, [0.21, 0, 0]);
        g.rod(steel, [s * 0.025, 0.047, 0.148], [s * 0.025, 0.047, 0.152], 0.011);
        g.rod(dark, [s * 0.025, 0.047, 0.152], [s * 0.025, 0.047, 0.153], 0.006);
      }
    }
    return g.geom();
  });
}
export function firstPersonGloves(id, idx) {
  return cached('hands' + id + idx, () => {
    const [a, b, c, d, , skin] = suits[id],
      g = new Batch();
    const isPistol = idx === 3;
    const x = isPistol ? -0.036 : -0.052,
      y = isPistol ? -0.1 : -0.045,
      z = isPistol ? 0.035 : idx === 2 ? -0.31 : -0.215;
    const wrist = [x - 0.083, y - 0.078, z + 0.096],
      elbow = [-0.405, -0.29, 0.346];
    g.rod(id === 'RANGER' ? skin : a, elbow, wrist, 0.131, 0.122);
    g.rod(
      a,
      elbow,
      elbow.map((t, i) => t * 0.5 + wrist[i] * 0.5),
      0.154,
    );
    g.rod(
      b,
      wrist.map((t, i) => t * 0.72 + elbow[i] * 0.28),
      wrist,
      0.143,
    );
    g.rod(
      c,
      wrist.map((t, i) => t * 0.82 + elbow[i] * 0.18),
      wrist.map((t, i) => t * 0.87 + elbow[i] * 0.13),
      0.147,
    );
    g.oval(b, x - 0.037, y - 0.039, z + 0.029, 0.127, 0.121, 0.154, [0.21, -0.4, 0]);
    g.oval(a, x - 0.018, y + 0.028, z + 0.03, 0.047, 0.064, 0.134, [0.32, 0.11, 0]);
    g.rod(b, [x - 0.012, y + 0.027, z + 0.028], [x - 0.01, y + 0.036, z - 0.008], 0.053);
    for (let j = 0; j < 4; j++)
      g.oval(c, x - 0.019, y + 0.042, z + 0.023 - j * 0.008, 0.044, 0.035, 0.003, [0.28, 0, 0]);
    for (let i = 0; i < 3; i++) {
      const pt = (t) => wrist.map((a, j) => a * (1 - t) + elbow[j] * t);
      g.rod(b, pt(0.15 + i * 0.04), pt(0.17 + i * 0.04), 0.147);
    }
    for (let i = 0; i < 4; i++) {
      g.oval(b, x + 0.036, y - 0.037, z + 0.04 - i * 0.03, 0.144, 0.057, 0.04, [0, 0, 0.09]);
      g.oval(c, x - 0.039, y - 0.023, z + 0.039 - i * 0.03, 0.043, 0.049, 0.029);
    }
    g.rod(a, [0.192, -0.223, 0.351], [0.05, -0.12, 0.161], 0.138);
    g.oval(b, 0.026, -0.104, 0.116, 0.124, 0.125, 0.125);
    for (let i = 0; i < 4; i++) g.oval(b, 0.004, -0.074 - i * 0.023, 0.053, 0.112, 0.028, 0.047);
    g.box(d, x - 0.104, y - 0.037, z + 0.044, 0.009, 0.037, 0.012, [0.35, 0, 0]);
    return g.geom();
  });
}
export function operator(parent, id, finish = 'DEFAULT', idx = 0, team = 0) {
  const data = cached(id + team, () => tailor(id, team)),
    g = new T.Group();
  parent.add(g);
  g.rotation.order = 'YXZ';
  const torso = mesh(g, data.torso, fabric),
    head = mesh(torso, data.head, fabric, 0, 1.625, -0.04),
    arms = mesh(torso, data.arms, fabric);
  const gun = mesh(arms, gunGeometry(finish, idx), metal, 0.089, 1.285, -0.357);
  gun.rotation.set(0.06, 0.098, 0);
  gun.visible = id !== 'INFECTED';
  const legs = data.legs.map(([t, k], i) => {
    const hip = mesh(g, t, fabric, i ? 0.105 : -0.105, 0.884, 0);
    return { hip, knee: mesh(hip, k, fabric, 0, -0.413, -0.022) };
  });
  g.traverse((o) => {
    if (o.isMesh) o.userData.character = true;
  });
  return {
    g,
    gun,
    pose(phase, speed, pitch = 0, jump = 0) {
      const gait = Math.sin(phase) * speed;
      torso.position.y = -Math.abs(gait) * 0.038 + 0.005 * Math.sin(phase * 0.41);
      torso.rotation.y = gait * 0.1;
      head.rotation.x = pitch * 0.6;
      head.rotation.y = -gait * 0.07;
      arms.rotation.x = pitch * 0.62;
      arms.position.y = 1.35 * (1 - Math.cos(arms.rotation.x));
      arms.position.z = -1.35 * Math.sin(arms.rotation.x);
      legs.forEach(({ hip, knee }, i) => {
        const f = i ? 1 : -1;
        hip.rotation.z = f * 0.085;
        hip.rotation.x = 0.099 + f * (gait * 0.58 + 0.082) + speed * 0.18 + jump * (i ? 0.72 : 0.3);
        knee.rotation.x = -0.16 - speed * Math.max(0, Math.cos(phase) * f) * 0.84 - jump * 0.73;
      });
    },
  };
}
