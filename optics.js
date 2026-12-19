// The reticle shares the camera's centre ray. All glass and engraving is
// drawn once, independently of the game's adaptive render resolution.
const tau = 2 * Math.PI;
const ease = (x) => ((x = Math.max(0, Math.min(1, x))), x * x * (3 - 2 * x));
export const sights = [
  { name: 'reflex', duration: 0.205, y: 0.118, z: -0.236, fov: 54 },
  { name: 'scope', duration: 0.286, y: 0.115, z: -0.258, fov: 32 },
  { name: 'ring', duration: 0.223, y: 0.132, z: -0.288, fov: 58 },
  { name: 'post', duration: 0.166, y: 0.076, z: -0.328, fov: 58 },
];
export function optics(root) {
  const ring = document.createElement('canvas'),
    mark = document.createElement('canvas');
  root.append(ring, mark);
  ring.className = 'eyepiece';
  mark.className = 'reticle';
  // Only the sight body responds to recoil, keeping the centre dot aligned.
  const g = ring.getContext('2d'),
    m = mark.getContext('2d');
  const stop = (grad, pairs) => {
    for (const [n, c] of pairs) grad.addColorStop(n, c);
    return grad;
  };
  const circle = (c, r, color, width = 0, x = 0, y = 0) => {
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    if (width) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  };
  const line = (c, x, y, w, h, col, l) => {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(w, h);
    c.strokeStyle = col;
    c.lineWidth = l;
    c.stroke();
  };
  const scale = (canvas, c, n, size) => {
    canvas.width = canvas.height = n;
    c.setTransform(n / size, 0, 0, n / size, n * 0.5, n * 0.5);
  };
  function buildRing() {
    scale(ring, g, 1280, 1120);
    // Knurled rubber grip, three adjustment caps and concentric anodised rims.
    const metal = stop(g.createLinearGradient(-316, -370, 355, 375), [
      [0, '#66727e'],
      [0.14, '#252e38'],
      [0.27, '#474f53'],
      [0.41, '#0f1722'],
      [0.63, '#20262a'],
      [0.8, '#43505c'],
      [1, '#121920'],
    ]);
    const rubber = stop(g.createLinearGradient(0, -460, 0, 460), [
      [0, '#353941'],
      [0.2, '#14181e'],
      [0.6, '#080d14'],
      [1, '#222936'],
    ]);
    for (let k = 0; k < 3; k++) {
      g.save();
      g.rotate([0, Math.PI / 2, -Math.PI / 2][k]);
      const w = k === 2 ? 60 : 81,
        h = k === 2 ? 500 : 523;
      g.fillStyle = '#090d11';
      g.fillRect(-w + 6, -h + 4, w * 2 - 12, 145);
      g.fillStyle = metal;
      g.fillRect(-w, -h, w * 2, 59);
      g.fillStyle = rubber;
      g.fillRect(-w + 2, -h + 3, w * 2 - 4, 54);
      for (let i = -w + 6; i < w - 3; i += 6) line(g, i, -h + 4, i, -h + 35, i % 2 ? '#66717b60' : '#3a424b70', 2);
      line(g, -w, -h + 39, w, -h + 39, '#050607', 5);
      line(g, -w + 2, -h + 44, w - 2, -h + 44, '#84888a78', 1.3);
      line(g, 0, -h + 42, 0, -h + 56, '#ff8255', 5);
      g.restore();
    }
    circle(g, 476, '#070a0d');
    circle(g, 470, metal);
    circle(g, 467, rubber);
    for (let i = 0; i < 180; i++) {
      g.save();
      g.rotate((i * tau) / 180);
      line(g, 0, 457, 0, 471, '#000b', 6);
      line(g, 3, 457, 3, 471, '#93adb740', 1.7);
      g.restore();
    }
    circle(g, 456, '#020507');
    circle(g, 452, metal);
    circle(g, 448, rubber);
    for (let i = 0; i < 8; i++) {
      g.save();
      g.rotate(((i + 0.5) * tau) / 8);
      circle(g, 9, '#465056', 0, 0, 435);
      circle(g, 7.3, '#070a0e', 0, 0, 434);
      line(g, -4, 438, 4, 430, '#434951', 2.5);
      g.restore();
    }
    for (let i = 0; i < 64; i++) {
      g.save();
      g.rotate((i * tau) / 64);
      if (i % 16 === 0) line(g, 0, 425, 0, 446, '#ff7849', 6);
      else if ((i % 8 > 0 && i % 8 < 4) || i % 8 > 4) line(g, 0, 425, 0, i % 2 ? 430 : 435, '#cbd6db7a', 1.7);
      g.restore();
    }
    circle(g, 421, '#05090b');
    circle(g, 418, metal);
    circle(g, 415, '#06090e');
    for (let i = 0; i < 5; i++) circle(g, 413 - i * 4, '#41485070', 1.6);
    circle(g, 394, '#4d687f', 3);
    circle(g, 392, '#152329', 2);
    g.globalCompositeOperation = 'destination-out';
    circle(g, 390, 'black');
    g.globalCompositeOperation = 'source-over';
    g.save();
    g.beginPath();
    g.arc(0, 0, 390, 0, tau);
    g.clip();
    const shade = stop(g.createRadialGradient(0, 0, 115, 0, 0, 392), [
      [0, '#0d6b9700'],
      [0.52, '#0e689009'],
      [0.73, '#04111b32'],
      [0.92, '#02102194'],
      [1, '#030815ed'],
    ]);
    circle(g, 392, shade);
    const sheen = stop(g.createLinearGradient(-302, -291, 243, 287), [
      [0, '#c2f6ff6b'],
      [0.17, '#99dfff1f'],
      [0.25, '#9cdcff03'],
      [0.72, '#ffb15100'],
      [1, '#ff8b452b'],
    ]);
    circle(g, 391, sheen);
    for (const [start, r, col, w] of [
      [3.39, 380, '#9edafa66', 3.5],
      [3.5, 372, '#d1fbff33', 1.8],
      [0.25, 384, '#ffae7536', 5],
    ]) {
      g.beginPath();
      g.arc(0, 0, r, start, start + 0.92);
      g.strokeStyle = col;
      g.lineWidth = w;
      g.stroke();
    }
    g.restore();
  }
  function sniper() {
    scale(mark, m, 1280, 1000);
    const ink = '#0b1017',
      pale = '#fffdeb66';
    // Fine etched ladder framed by heavier posts, visible on bright and dark scenes.
    for (const [color, extra] of [
      [pale, 2.4],
      [ink, 0],
    ]) {
      m.save();
      for (let a = 0; a < 4; a++) {
        m.rotate(Math.PI / 2);
        line(m, 13, 0, 389, 0, color, 2.6 + extra);
        line(m, 213, 0, 390, 0, color, 8 + extra);
        for (let i = 1; i < 8; i++) {
          const y = i % 2 === 0 ? 12 : 6;
          line(m, i * 26, -y, i * 26, y, color, 2.5 + extra);
        }
      }
      m.restore();
      for (let i = 1; i <= 3; i++) {
        const y = i * 52,
          w = 16 + i * 12;
        line(m, -w, y, w, y, color, 2 + extra);
        line(m, -w, y - 5, -w, y + 5, color, 2 + extra);
        line(m, w, y - 5, w, y + 5, color, 2 + extra);
      }
    }
    m.clearRect(-9, 267, 18, 54);
    m.fillStyle = '#080e17e3';
    m.fillRect(-54, 267, 108, 54);
    m.strokeStyle = '#b0d1dc70';
    m.lineWidth = 2;
    m.strokeRect(-54, 267, 108, 54);
    m.textAlign = 'center';
    m.font = 'bold 32px monospace';
    m.fillStyle = '#fff9ef';
    m.shadowColor = '#000';
    m.shadowBlur = 4;
    m.fillText('4×', 0, 305);
    for (const k of [-1, 1]) line(m, k * 31, 294, k * 43, 294, '#ff9166', 4);
    m.shadowBlur = 0;
    dot(m, 4.3);
  }
  function dot(c, r) {
    circle(c, r * 1.52, '#310607c9');
    c.shadowColor = '#ff2800';
    c.shadowBlur = 9;
    circle(c, r, '#ff4021');
    circle(c, r * 0.46, '#ffe3bb');
    c.shadowBlur = 0;
  }
  function closeRange(i) {
    scale(mark, m, 320, 160);
    if (i === 3) {
      m.lineJoin = 'round';
      for (const [col, w] of [
        ['#19100be6', 6],
        ['#ff9052', 3],
      ]) {
        m.beginPath();
        m.moveTo(-7, 6);
        m.lineTo(0, 0);
        m.lineTo(7, 6);
        m.lineWidth = w;
        m.strokeStyle = col;
        m.stroke();
      }
      return;
    }
    const pump = i === 2,
      r = pump ? 43 : 21;
    for (const [color, width] of [
      ['#270400dc', 4.5],
      [pump ? '#ffd990' : '#ff412a', 2.3],
    ]) {
      m.strokeStyle = color;
      m.lineWidth = width;
      m.lineCap = 'round';
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2,
          gap = pump ? 0.31 : 0.17;
        m.beginPath();
        m.arc(0, 0, r, a + gap, a + Math.PI / 2 - gap);
        m.stroke();
        if (!pump) line(m, Math.cos(a) * 17, Math.sin(a) * 17, Math.cos(a) * 29, Math.sin(a) * 29, color, width);
      }
    }
    dot(m, pump ? 3.25 : 3.8);
  }
  let last = -1,
    ready = false;
  function hide() {
    root.style.display = 'none';
  }
  function show(idx, blend, kick) {
    if (blend <= 0) {
      hide();
      return;
    }
    if (idx !== last) {
      last = idx;
      root.dataset.optic = sights[idx].name;
      if (idx === 1) {
        if (!ready) {
          buildRing();
          ready = true;
        }
        sniper();
      } else closeRange(idx);
    }
    root.style.display = 'block';
    root.style.opacity = blend.toFixed(3);
    if (idx === 1) {
      const z = 1 - (1 - blend) * 0.26 - 0.027 * kick;
      ring.style.transform = 'translate(-50%,-50%) scale(' + z + ')';
      root.style.setProperty('--radius', (z * 39).toFixed(2) + 'vmin');
    }
    mark.style.opacity = ease((blend - 0.2) * 1.25).toFixed(3);
  }
  return { show, hide };
}
