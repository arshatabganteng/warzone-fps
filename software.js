// Lightweight depth-buffered renderer for browsers without WebGL. Uses the same
// meshes, hitboxes, animations, camera and game loop as the hardware path.
const T = THREE,
  STRIDE = 9;
export function fallback(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false }),
    textures = new WeakMap();
  const mvp = new T.Matrix4(),
    model = new T.Matrix4(),
    vp = new T.Matrix4(),
    inst = new T.Matrix4(),
    sphere = new T.Sphere(),
    frustum = new T.Frustum(),
    view = new T.Vector3(),
    light = new T.Vector3(),
    localLight = new T.Vector3();
  let w,
    h,
    frame,
    pixels,
    depth,
    buf = new Float32Array(4096),
    mask = new Uint8Array(4096),
    studio,
    sun,
    yaw,
    pitch,
    night,
    sky;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  function texture(map) {
    const pic = map?.image;
    if (!pic?.width) return null;
    if (!textures.has(pic)) {
      const surf = document.createElement('canvas');
      surf.width = pic.width;
      surf.height = pic.height;
      const brush = surf.getContext('2d');
      brush.drawImage(pic, 0, 0);
      textures.set(pic, brush.getImageData(0, 0, surf.width, surf.height));
    }
    return textures.get(pic);
  }
  function resize(width, height) {
    const ratio = Math.min(1, Math.sqrt(256000 / (width * height)));
    w = canvas.width = Math.round(width * ratio);
    h = canvas.height = Math.round(height * ratio);
    frame = ctx.createImageData(w, h);
    pixels = frame.data;
    depth = new Float32Array(w * h);
  }
  function background(camera, world) {
    depth.fill(0);
    const lens = camera.projectionMatrix.elements[5] * h * 0.5;
    const angle = Math.atan2(view.x, -view.z);
    const pan = texture(sky);
    const cols = new Int32Array(w);
    if (pan)
      for (let x = 0; x < w; x++) {
        const u = 0.5 + (angle + 0.16 + Math.atan((x - w * 0.5) / lens)) * 0.292;
        cols[x] = Math.floor((u - Math.floor(u)) * pan.width);
      }
    for (let y = 0, i = 0; y < h; y++) {
      const alt = Math.atan((h * 0.5 - y) / lens) + pitch;
      const row = pan ? Math.floor(clamp(0.813 - alt * 0.95) * (pan.height - 1)) * pan.width : 0;
      const level = clamp(0.5 + alt);
      for (let x = 0; x < w; x++, i += 4) {
        if (studio) {
          const v = 1 - Math.min(1, Math.hypot(x / w - 0.69, y / h - 0.41));
          pixels[i] = 7 + 28 * v;
          pixels[i + 1] = 15 + 39 * v;
          pixels[i + 2] = 23 + 55 * v;
        } else if (pan) {
          const b = (row + cols[x]) * 4;
          pixels[i] = pan.data[b] * (1 - night * 0.88);
          pixels[i + 1] = pan.data[b + 1] * (1 - night * 0.79);
          pixels[i + 2] = pan.data[b + 2] * (1 - night * 0.34) + night * 23;
        } else {
          pixels[i] = 201 - level * 122;
          pixels[i + 1] = 225 - level * 72;
          pixels[i + 2] = 250;
        }
        pixels[i + 3] = 255;
      }
    }
  }
  // Perspective correct interpolation, with reciprocal camera depth used for visibility.
  function triangle(a, b, c, img, two, shadow) {
    const ax = buf[a],
      ay = buf[a + 1],
      bx = buf[b],
      by = buf[b + 1],
      cx = buf[c],
      cy = buf[c + 1];
    const dx = bx - ax,
      dy = by - ay,
      ex = cx - ax,
      ey = cy - ay,
      area = dx * ey - dy * ex;
    if ((area >= 0 && !two) || Math.abs(area) < 0.18) return;
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
      x1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx)));
    const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
      y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy)));
    if (x1 < x0 || y1 < y0) return;
    const da = buf[a + 2],
      db = buf[b + 2] - da,
      dc = buf[c + 2] - da;
    const dr = buf[a + 5],
      dg = buf[a + 6],
      dl = buf[a + 7];
    const stepB = ey / area,
      stepC = -dy / area;
    const tex = img?.data,
      tw = img?.width,
      th = img?.height;
    for (let y = y0; y <= y1; y++) {
      let f = ((x0 - ax) * ey - (y - ay) * ex) / area,
        g = ((y - ay) * dx - (x0 - ax) * dy) / area;
      for (let x = x0, idx = y * w + x; x <= x1; x++, idx++, f += stepB, g += stepC) {
        if (f < -0.00002 || g < -0.00002 || f + g > 1.00002) continue;
        const iz = da + f * db + g * dc;
        if (iz <= depth[idx]) continue;
        const p = idx * 4;
        if (shadow) {
          pixels[p] = 19;
          pixels[p + 1] = 24;
          pixels[p + 2] = 40;
          depth[idx] = iz;
          continue;
        }
        const k = 1 - f - g;
        let r = dr * k + buf[b + 5] * f + buf[c + 5] * g,
          green = dg * k + buf[b + 6] * f + buf[c + 6] * g,
          blue = dl * k + buf[b + 7] * f + buf[c + 7] * g;
        if (tex) {
          let u = (buf[a + 3] * k + buf[b + 3] * f + buf[c + 3] * g) / iz;
          let v = (buf[a + 4] * k + buf[b + 4] * f + buf[c + 4] * g) / iz;
          const j = ((((u - Math.floor(u)) * tw) | 0) + (th - 1 - (((v - Math.floor(v)) * th) | 0)) * tw) * 4;
          if (tex[j + 3] < 106) continue;
          r *= tex[j] / 255;
          green *= tex[j + 1] / 255;
          blue *= tex[j + 2] / 255;
        }
        const fog = studio ? 0 : Math.min(0.77, 0.004 / iz);
        pixels[p] = r * (1 - fog) + (191 - night * 150) * fog;
        pixels[p + 1] = green * (1 - fog) + (112 - night * 79) * fog;
        pixels[p + 2] = blue * (1 - fog) + (121 - night * 42) * fog;
        depth[idx] = iz;
      }
    }
  }
  const NEAR = 0.048;
  function project(i) {
    const k = 1 / buf[i + 2];
    buf[i] = (1 + buf[i] * k) * w * 0.5;
    buf[i + 1] = (1 - buf[i + 1] * k) * h * 0.5;
    buf[i + 2] = k;
    buf[i + 3] *= k;
    buf[i + 4] *= k;
  }
  function clipped(a, b, c, img, two, shadow, scratch) {
    const poly = [];
    for (const [i, j] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const d = buf[i + 8],
        e = buf[j + 8];
      if (d >= NEAR) poly.push(i);
      if (d >= NEAR === e >= NEAR) continue;
      const t = (NEAR - d) / (e - d);
      for (let n = 0; n < 8; n++) {
        let x = buf[i + n],
          y = buf[j + n];
        if (n === 0) {
          if (d >= NEAR) x = ((2 * x) / w - 1) * d;
          if (e >= NEAR) y = ((2 * y) / w - 1) * e;
        }
        if (n === 1) {
          if (d >= NEAR) x = (1 - (2 * x) / h) * d;
          if (e >= NEAR) y = (1 - (2 * y) / h) * e;
        }
        if (n === 3 || n === 4) {
          if (d >= NEAR) x *= d;
          if (e >= NEAR) y *= e;
        }
        buf[scratch + n] = x + (y - x) * t;
      }
      buf[scratch + 2] = NEAR;
      project(scratch);
      poly.push(scratch);
      scratch += STRIDE;
    }
    for (let j = 2; j < poly.length; j++) triangle(poly[0], poly[j - 1], poly[j], img, two, shadow);
  }
  const flat = new T.Matrix4();
  function draw(o, m, shadow = false) {
    const geo = o.geometry,
      mat = o.material;
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    sphere.copy(geo.boundingSphere).applyMatrix4(m);
    if (!frustum.intersectsSphere(sphere) && !shadow) return;
    if (!studio && sphere.radius < 1.5 && sphere.center.distanceToSquared(camPos) > 6200) return;
    const a = geo.attributes,
      xyz = a.position.array,
      norm = a.normal?.array,
      col = a.color?.array,
      uv = a.uv?.array,
      N = xyz.length / 3;
    if (buf.length < (N + 4) * STRIDE) {
      buf = new Float32Array((N + 4) * STRIDE);
      mask = new Uint8Array(N + 4);
    }
    if (shadow) mvp.multiplyMatrices(vp, flat).multiply(m);
    else mvp.multiplyMatrices(vp, m);
    const z = mvp.elements,
      normalMatrix = m.elements;
    localLight
      .set(
        ...[0, 4, 8].map(
          (i) => light.x * normalMatrix[i] + light.y * normalMatrix[i + 1] + light.z * normalMatrix[i + 2],
        ),
      )
      .normalize();
    const tex = shadow ? null : texture(mat.map),
      two = shadow || mat.side === T.DoubleSide;
    const lighted = !mat.isMeshBasicMaterial,
      base = mat.color,
      ambient = studio ? 0.85 : 0.72 - night * 0.37;
    for (let k = 0, i = 0, j = 0; k < N; k++, i += 3, j += STRIDE) {
      const x = xyz[i],
        y = xyz[i + 1],
        q = xyz[i + 2];
      const px = (buf[j] = z[0] * x + z[4] * y + z[8] * q + z[12]),
        py = (buf[j + 1] = z[1] * x + z[5] * y + z[9] * q + z[13]);
      const d = (buf[j + 2] = buf[j + 8] = z[3] * x + z[7] * y + z[11] * q + z[15]);
      mask[k] = (px < -d ? 1 : 0) | (px > d ? 2 : 0) | (py < -d ? 4 : 0) | (py > d ? 8 : 0) | (d < NEAR ? 16 : 0);
      if (uv) {
        buf[j + 3] = uv[k * 2];
        buf[j + 4] = uv[k * 2 + 1];
      }
      if (!shadow) {
        const sunlit =
          lighted && norm
            ? Math.max(0, norm[i] * localLight.x + norm[i + 1] * localLight.y + norm[i + 2] * localLight.z)
            : 0;
        const power = lighted ? ambient + sunlit * (0.56 - night * 0.36) : 1;
        const r = col ? col[i] : base.r,
          g = col ? col[i + 1] : base.g,
          b = col ? col[i + 2] : base.b;
        buf[j + 5] = Math.sqrt(r) * 255 * power;
        buf[j + 6] = Math.sqrt(g) * 255 * (power - sunlit * 0.12);
        buf[j + 7] = Math.sqrt(b) * 255 * (power - sunlit * 0.21 + 0.08 * night);
      }
      if (d >= NEAR) project(j);
    }
    const ix = geo.index?.array,
      count = ix ? ix.length : N;
    for (let k = 0; k < count; k += 3) {
      const a = ix ? ix[k] : k,
        b = ix ? ix[k + 1] : k + 1,
        c = ix ? ix[k + 2] : k + 2;
      if (mask[a] & mask[b] & mask[c]) continue;
      if ((mask[a] | mask[b] | mask[c]) & 16)
        clipped(a * STRIDE, b * STRIDE, c * STRIDE, tex, two, shadow, N * STRIDE);
      else triangle(a * STRIDE, b * STRIDE, c * STRIDE, tex, two, shadow);
    }
  }
  const camPos = new T.Vector3();
  function render(world, camera, city) {
    studio = !world.fog;
    world.updateMatrixWorld();
    camera.updateMatrixWorld();
    camPos.copy(camera.position);
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(vp);
    camera.getWorldDirection(view);
    pitch = Math.asin(view.y);
    night = studio ? 0 : 1 - city.day.value;
    sky = studio ? null : city.dusk.value > 0.37 || night > 0.5 ? city.bay : city.clouds;
    if (studio) light.set(0.7, 0.8, 0.5).normalize();
    else light.copy(city.dir.value);
    flat.set(1, -light.x / light.y, 0, 0, 0, 0, 0, 0.062, 0, -light.z / light.y, 1, 0, 0, 0, 0, 1);
    background(camera, world);
    const sprites = [];
    world.traverseVisible((o) => {
      if (o.isSprite || o.isLine) {
        sprites.push(o);
        return;
      }
      if (!o.isMesh || o.material.isShaderMaterial || o.material.transparent) return;
      if (o.isInstancedMesh) {
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, inst);
          draw(o, model.multiplyMatrices(o.matrixWorld, inst));
        }
      } else {
        if (o.material.colorWrite) draw(o, o.matrixWorld);
        if (!studio && o.castShadow && o.userData.character) draw(o, o.matrixWorld, true);
      }
    });
    ctx.putImageData(frame, 0, 0);
    const point = (p) => {
      p.applyMatrix4(vp);
      return [(p.x + 1) * w * 0.5, (1 - p.y) * h * 0.5, p.z];
    };
    for (const o of sprites) {
      if (o.isLine) {
        const a = point(new T.Vector3().fromBufferAttribute(o.geometry.attributes.position, 0));
        const b = point(new T.Vector3().fromBufferAttribute(o.geometry.attributes.position, 1));
        if (a[2] > 1 || b[2] > 1) continue;
        ctx.strokeStyle = '#ffe2aaa6';
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      } else if (!o.material.depthTest && o.material.map?.image) {
        const pos = o.getWorldPosition(new T.Vector3()),
          dist = pos.distanceTo(camPos),
          [x, y, z] = point(pos),
          size = Math.min(110, (1.5 * h) / dist);
        if (z < 1 && z > 0) ctx.drawImage(o.material.map.image, x - size / 2, y - size / 8, size, size / 4);
      }
    }
  }
  return { render, resize };
}
