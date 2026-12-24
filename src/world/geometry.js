import * as THREE from 'three';

// Rosnący bufor wierzchołków; `extra` to dodatkowy atrybut vec4 (ściany budynków).
export class MeshBuilder {
  constructor(extra = false) { this.p = []; this.n = []; this.c = []; this.e = extra ? [] : null; this.i = []; }
  get count() { return this.p.length / 3; }
  vert(x, y, z, nx, ny, nz, col, e0 = 0, e1 = 0, e2 = 0, e3 = 0) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(col.r, col.g, col.b);
    if (this.e) this.e.push(e0, e1, e2, e3);
    return this.count - 1;
  }
  tri(a, b, c) { this.i.push(a, b, c); }
  build() {
    if (!this.i.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.e) g.setAttribute('aWall', new THREE.Float32BufferAttribute(this.e, 4));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return g;
  }
}

// Płaska wstęga z okrągłymi złączami. y = 0, normalna w górę.
export function ribbon(mb, pts, width, col, joints = true) {
  const h = width / 2, up = (x, z) => mb.vert(x, 0, z, 0, 1, 0, col);
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az);
    if (L < 1e-3) continue;
    const ox = (-(bz - az) / L) * h, oz = ((bx - ax) / L) * h;
    const a = up(ax + ox, az + oz), b = up(ax - ox, az - oz), c = up(bx - ox, bz - oz), d = up(bx + ox, bz + oz);
    mb.tri(a, c, b); mb.tri(a, d, c);
  }
  if (!joints) return;
  const seg = width > 5 ? 14 : 8;
  for (const [x, z] of pts) {
    const c = up(x, z), first = mb.count;
    for (let k = 0; k < seg; k++) { const t = (k / seg) * Math.PI * 2; up(x + Math.cos(t) * h, z + Math.sin(t) * h); }
    for (let k = 0; k < seg; k++) mb.tri(c, first + ((k + 1) % seg), first + k);
  }
}

// Prostokąt o środku (x,z), długości `len` wzdłuż kąta `ang` i szerokości `wid`.
export function plate(mb, x, z, ang, len, wid, col) {
  const c = Math.cos(ang), s = Math.sin(ang);
  ribbon(mb, [[x - (c * len) / 2, z - (s * len) / 2], [x + (c * len) / 2, z + (s * len) / 2]], wid, col, false);
}

// Wielokąt poziomy. `down` odwraca go spodem w dół.
export function polygon(mb, earcut, rings, y, col, e = [0, 0, 0, 0], down = false) {
  const flat = [], holes = [];
  rings.forEach((r, i) => { if (i) holes.push(flat.length / 2); for (const p of r) flat.push(p[0], p[1]); });
  const first = mb.count;
  for (let i = 0; i < flat.length; i += 2) mb.vert(flat[i], y, flat[i + 1], 0, down ? -1 : 1, 0, col, ...e);
  const t = earcut(flat, holes);
  for (let i = 0; i < t.length; i += 3) {
    const [a, b, c] = [t[i], t[i + 1], t[i + 2]];
    const cr = (flat[2 * b] - flat[2 * a]) * (flat[2 * c + 1] - flat[2 * a + 1]) - (flat[2 * c] - flat[2 * a]) * (flat[2 * b + 1] - flat[2 * a + 1]);
    if (cr > 0 !== down) mb.tri(first + a, first + c, first + b); else mb.tri(first + a, first + b, first + c);
  }
}
// Opis bufora: siatki o tym samym opisie da się połączyć przez mergeGeometries.
export const layout = (g) => [!!g.index, ...Object.keys(g.attributes).sort().map((k) => { const a = g.attributes[k]; return `${k}:${a.array.constructor.name}${a.itemSize}${a.normalized}`; })].join();
