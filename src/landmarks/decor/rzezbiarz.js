// Budowanie detali w lokalnym układzie landmarku (u, v) jak w kit.js: jedna siatka = jedno wywołanie rysowania.
// Atrybut aWall jest ten sam co w budynkach, więc siatka działa z facadeMaterial (szyby świecą nocą) i z propMaterial.
import * as THREE from 'three';
import { MeshBuilder } from '../../world/geometry.js';
import { matColor, made } from '../../world/przedmioty.js';

const color = (c) => (c instanceof THREE.Color ? c : Array.isArray(c) ? new THREE.Color(...c) : new THREE.Color(c));
const cache = new Map();
const col = (c, as) => {
  if (typeof c !== 'number') { const v = color(c); return as && v.r >= 0 && v.r <= 2 ? matColor(as, v.r, v.g, v.b) : v; }
  const key = as ? as + c : c; let v = cache.get(key); if (!v) cache.set(key, (v = as ? matColor(as, ...color(c).toArray()) : color(c))); return v;
};
// Słoje i szlif biegną wzdłuż najdłuższego boku; kod osi jak w grain() z przedmioty.js.
let turn = 0;
const along = (C, x, y, z) => { if (C.r >= 0) return C; turn = (turn + 1) % 4; const a = Math.abs(x), b = Math.abs(y), d = Math.abs(z), axis = b >= a && b >= d ? 2 : a >= d ? 1 : 3; return C.clone().setRGB(C.r - 128 * (axis + 4 * turn), C.g, C.b); };

// `as` = materiał z przedmioty.js dla barw, które nie mają własnego; można go zmieniać w trakcie budowania. Nie ustawiaj go dla siatek z facadeMaterial.
export class Carver {
  constructor({ x = 0, z = 0, angle = 0, as = null } = {}) {
    this.as = as;
    const A = (angle * Math.PI) / 180;
    this.x = x; this.z = z; this.c = Math.cos(A); this.s = Math.sin(A); this.mb = new MeshBuilder(true); this.k = 0;
  }
  world(u, v) { return [this.x + u * this.c - v * this.s, this.z + u * this.s + v * this.c]; }
  local(x, z) { const a = x - this.x, b = z - this.z; return [a * this.c + b * this.s, -a * this.s + b * this.c]; }
  // Wielokąt wypukły z punktów [u, y, v]; normalna liczona z punktów i zwracana w stronę `out` = [u, y, v].
  face(pts, c, out, wall) {
    const P = pts.map(([u, y, v]) => { const [x, z] = this.world(u, v); return [x, y, z]; });
    const a = P[0], b = P[1], d = P[2], e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const L = Math.hypot(...n) || 1; n = n.map((v) => v / L);
    const o = [out[0] * this.c - out[2] * this.s, out[1], out[0] * this.s + out[2] * this.c], flip = n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0;
    if (flip) n = n.map((v) => -v);
    const C = col(c, wall ? null : this.as), id = P.map((p, i) => this.mb.vert(...p, ...n, C, ...(wall ? wall[i] : [0, 0, -1, 0.31])));
    for (let i = 1; i < id.length - 1; i++) if (flip) this.mb.tri(id[0], id[i + 1], id[i]); else this.mb.tri(id[0], id[i], id[i + 1]);
  }
  box(u0, u1, v0, v1, y0, y1, c, { top = c, bottom = false } = {}) {
    if (u0 > u1) [u0, u1] = [u1, u0]; if (v0 > v1) [v0, v1] = [v1, v0];
    { const same = top === c, g = [(u1 - u0) * this.c - (v1 - v0) * this.s, y1 - y0, (u1 - u0) * this.s + (v1 - v0) * this.c]; c = along(col(c, this.as), ...g); top = same ? c : along(col(top, this.as), ...g); }
    this.face([[u0, y0, v0], [u1, y0, v0], [u1, y1, v0], [u0, y1, v0]], c, [0, 0, -1]);
    this.face([[u0, y0, v1], [u1, y0, v1], [u1, y1, v1], [u0, y1, v1]], c, [0, 0, 1]);
    this.face([[u0, y0, v0], [u0, y0, v1], [u0, y1, v1], [u0, y1, v0]], c, [-1, 0, 0]);
    this.face([[u1, y0, v0], [u1, y0, v1], [u1, y1, v1], [u1, y1, v0]], c, [1, 0, 0]);
    this.face([[u0, y1, v0], [u1, y1, v0], [u1, y1, v1], [u0, y1, v1]], top, [0, 1, 0]);
    if (bottom) this.face([[u0, y0, v0], [u1, y0, v0], [u1, y0, v1], [u0, y0, v1]], c, [0, -1, 0]);
  }
  // Ostrosłup ścięty o kwadratowej podstawie (obeliski, pinakle).
  taper(u, v, r0, r1, y0, y1, c, rv0 = r0, rv1 = r1) {
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const P = (s, r, rv, y) => (a ? [u + a * r, y, v + s * rv] : [u + s * r, y, v + b * rv]);
      this.face([P(-1, r0, rv0, y0), P(1, r0, rv0, y0), P(1, r1, rv1, y1), P(-1, r1, rv1, y1)], c, [a, 0.2, b]);
    }
    if (r1 > 0.05) this.face([[u - r1, y1, v - rv1], [u + r1, y1, v - rv1], [u + r1, y1, v + rv1], [u - r1, y1, v + rv1]], c, [0, 1, 0]);
  }
  // Bryła obrotowa z profilu [[promień, y], …], gładko cieniowana.
  lathe(u, v, profile, n, c) {
    const C = col(c, this.as), first = this.mb.count, [x, z] = this.world(u, v);
    profile.forEach(([r, y], i) => {
      const a = profile[Math.max(0, i - 1)], b = profile[Math.min(profile.length - 1, i + 1)], L = Math.hypot(b[1] - a[1], a[0] - b[0]) || 1, nr = (b[1] - a[1]) / L, ny = (a[0] - b[0]) / L;
      for (let k = 0; k <= n; k++) { const t = (k / n) * Math.PI * 2; this.mb.vert(x + Math.cos(t) * r, y, z + Math.sin(t) * r, Math.cos(t) * nr, ny, Math.sin(t) * nr, C, 0, 0, -1, 0.31); }
    });
    for (let i = 0; i < profile.length - 1; i++) for (let k = 0; k < n; k++) { const a = first + i * (n + 1) + k, b = a + n + 1; this.mb.tri(a, b, a + 1); this.mb.tri(a + 1, b, b + 1); }
  }
  // Pręt między dwoma punktami [u, y, v], przekrój kwadratowy (kratownice, poręcze).
  bar(a, b, w, c) {
    c = along(col(c, this.as), (b[0] - a[0]) * this.c - (b[2] - a[2]) * this.s, b[1] - a[1], (b[0] - a[0]) * this.s + (b[2] - a[2]) * this.c);
    const A = new THREE.Vector3(a[0], a[1], a[2]), B = new THREE.Vector3(b[0], b[1], b[2]), d = B.clone().sub(A).normalize();
    const p = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(w / 2), q = new THREE.Vector3().crossVectors(d, p).normalize().multiplyScalar(w / 2);
    for (const [s, o] of [[p, q], [q, p], [p.clone().negate(), q], [q.clone().negate(), p]]) {
      const P = (e, k) => { const r = e.clone().add(s).addScaledVector(o, k); return [r.x, r.y, r.z]; };
      this.face([P(A, -1), P(A, 1), P(B, 1), P(B, -1)], c, [s.x, s.y, s.z]);
    }
  }
  // Prostokąt na ścianie: dir 'S' (+u), 'N' (−u), 'W' (+v), 'E' (−v); t wzdłuż ściany, plane = położenie ściany.
  panel(dir, plane, t0, t1, y0, y1, c, wall, out = 0.07) {
    const s = dir === 'S' || dir === 'W' ? 1 : -1, p = plane + s * out, at = (t, y) => (dir === 'S' || dir === 'N' ? [p, y, t] : [t, y, p]);
    this.face([at(t0, y0), at(t1, y0), at(t1, y1), at(t0, y1)], c, dir === 'S' || dir === 'N' ? [s, 0, 0] : [0, 0, s], wall);
  }
  // Okno: szyba stylu 0 w komórce o losowym numerze (świeci nocą niezależnie od sąsiadów); rows = liczba kwater w pionie.
  win(dir, plane, t, y0, y1, w, { c = 0x66727a, rows = 1, cols = 1, out = 0.07 } = {}) {
    const k = (this.k = (this.k * 31 + 17) % 4093), f = this.k % 61, a = k + 0.06, b = k + cols - 0.06, lo = f + 0.21, hi = f + rows - 0.04, S = 0.137 + (k % 7) * 0.09;
    this.panel(dir, plane, t - w / 2, t + w / 2, y0, y1, c, [[a, lo, 0, S], [b, lo, 0, S], [b, hi, 0, S], [a, hi, 0, S]], out);
  }
  mesh(material, { cast = true, receive = true, as = null } = {}) {
    const g = this.mb.build(); if (as) made(as, g); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, material); m.castShadow = cast; m.receiveShadow = receive;
    return m;
  }
}
