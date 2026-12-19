// Bake repeated details into indexed, vertex-coloured geometry to keep draw calls low.
const T = THREE,
  cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(0.5, 12, 8),
  pipe = new T.CylinderGeometry(0.5, 0.5, 1, 12);
const up = new T.Vector3(0, 1, 0);
export const v = (...xyz) => new T.Vector3(...xyz);
export const color = (c) => new T.Color(c).convertSRGBToLinear();
export const solid = (c = 0xffffff, r = 0.76, m = 0.04) =>
  new T.MeshStandardMaterial({ color: color(c), roughness: r, metalness: m });
export const painted = (r = 0.78, m = 0.03) => Object.assign(solid(0xffffff, r, m), { vertexColors: true });
export function mesh(parent, geom, mat, x = 0, y = 0, z = 0, sh = true) {
  const o = new T.Mesh(geom, mat);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = sh;
  parent.add(o);
  return o;
}
export function canvasMap(w, h, fn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.encoding = T.sRGBEncoding;
  return t;
}
export class Batch {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.c = [];
    this.i = [];
  }
  put(geo, c, pos, size, rot) {
    const q = rot?.isQuaternion ? rot : new T.Quaternion().setFromEuler(new T.Euler(...(rot || [0, 0, 0]), 'YXZ'));
    const base = this.p.length / 3,
      a = geo.attributes,
      pt = v(),
      nm = v(),
      rgb = color(c);
    for (let i = 0; i < a.position.count; i++) {
      pt.fromBufferAttribute(a.position, i).multiply(size).applyQuaternion(q).add(pos);
      nm.fromBufferAttribute(a.normal, i).divide(size).normalize().applyQuaternion(q);
      this.p.push(pt.x, pt.y, pt.z);
      this.n.push(nm.x, nm.y, nm.z);
      this.u.push(a.uv.getX(i), a.uv.getY(i));
      if (a.color) this.c.push(rgb.r * a.color.getX(i), rgb.g * a.color.getY(i), rgb.b * a.color.getZ(i));
      else this.c.push(rgb.r, rgb.g, rgb.b);
    }
    const ix = geo.index;
    for (let i = 0; i < (ix ? ix.count : a.position.count); i++) this.i.push(base + (ix ? ix.getX(i) : i));
    return this;
  }
  box(c, x, y, z, w, h, d, rot) {
    return this.put(cube, c, v(x, y, z), v(w, h, d), rot);
  }
  oval(c, x, y, z, w, h, d, rot) {
    return this.put(sphere, c, v(x, y, z), v(w, h, d), rot);
  }
  rod(c, from, to, w, d = w) {
    const a = v(...from),
      b = v(...to),
      dir = b.clone().sub(a);
    return this.put(
      pipe,
      c,
      a.lerp(b, 0.5),
      v(w, dir.length(), d),
      new T.Quaternion().setFromUnitVectors(up, dir.normalize()),
    );
  }
  // Cross sections [height, radiusX, radiusZ, offsetX, offsetZ] in ascending order.
  form(c, rows, steps = 12, power = 1, rot) {
    const p = [],
      i = [],
      uv = [];
    const curve = (n) => Math.sign(n) * Math.pow(Math.abs(n), power);
    for (let j = 0; j < rows.length; j++) {
      const [y, w, d, x = 0, z = 0] = rows[j];
      for (let k = 0; k < steps; k++) {
        const a = ((k + 0.5) * Math.PI * 2) / steps;
        p.push(x + curve(Math.cos(a)) * w, y, z + curve(Math.sin(a)) * d);
        uv.push(k / steps, j / (rows.length - 1));
        if (j) {
          let s = (j - 1) * steps + k,
            t = (j - 1) * steps + ((k + 1) % steps);
          i.push(s, s + steps, t, t, s + steps, t + steps);
        }
      }
    }
    const end = (rows.length - 1) * steps;
    for (let k = 1; k < steps - 1; k++) i.push(0, k, k + 1, end, end + k + 1, end + k);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(i);
    g.computeVertexNormals();
    this.put(g, c, v(), v(1, 1, 1), rot);
    g.dispose();
    return this;
  }
  geom() {
    const g = new T.BufferGeometry();
    for (const [k, x, n] of [
      ['position', this.p, 3],
      ['normal', this.n, 3],
      ['uv', this.u, 2],
      ['color', this.c, 3],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(x, n));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return g;
  }
}
