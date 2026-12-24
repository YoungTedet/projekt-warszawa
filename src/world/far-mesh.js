import * as THREE from 'three';
import earcut from 'earcut';

// Zwarty bufor brył dalekiego tła: 24 bajty na wierzchołek. Współrzędne to krotności 5 cm od środka kafla.
// Atrybut aWall: przęsło, kondygnacja, styl + 8 × liczba kondygnacji, ziarno. Style: 0–3 jak w buildings.js, 4 dach i gładkie,
// 5 czerwone światło, 6 ciepła lampa, 7 podświetlenie własną barwą (5–7 tylko nocą).
export const UNIT = 0.05;
class Grow {
  constructor(Type, per) { this.a = new Type(4096 * per); this.n = 0; }
  room(k) { if (this.n + k > this.a.length) { const b = new this.a.constructor(this.a.length * 2); b.set(this.a); this.a = b; } }
  done() { return this.a.slice(0, this.n); }
}
export class SolidBuilder {
  constructor(ox, oz) { this.ox = ox; this.oz = oz; this.p = new Grow(Int16Array, 4); this.q = new Grow(Int8Array, 4); this.w = new Grow(Uint16Array, 4); this.c = new Grow(Uint8Array, 4); this.i = new Grow(Uint32Array, 3); this.count = 0; }
  // Podpis zgodny z MeshBuilder, więc działa też z pitchedRoof() z details.js.
  vert(x, y, z, nx, ny, nz, col, u = 0, v = 0, style = 4, seed = 0) {
    const { p, q, w, c } = this; for (const g of [p, q, w, c]) g.room(4);
    p.a[p.n] = (x - this.ox) / UNIT; p.a[p.n + 1] = y / UNIT; p.a[p.n + 2] = (z - this.oz) / UNIT; p.n += 4;
    q.a[q.n] = nx * 127; q.a[q.n + 1] = ny * 127; q.a[q.n + 2] = nz * 127; q.n += 4;
    w.a[w.n] = u; w.a[w.n + 1] = v; w.a[w.n + 2] = style < 0 ? 4 : style; w.a[w.n + 3] = seed * 65535; w.n += 4;
    c.a[c.n] = col.r * 255; c.a[c.n + 1] = col.g * 255; c.a[c.n + 2] = col.b * 255; c.a[c.n + 3] = 255; c.n += 4;
    return this.count++;
  }
  tri(a, b, c) { const i = this.i; i.room(3); i.a[i.n++] = a; i.a[i.n++] = b; i.a[i.n++] = c; }
  // Ustawia obieg trójkątów zgodnie z normalnymi: ręczne modele nie muszą go pilnować.
  orient() {
    const { p: { a: p }, q: { a: q }, i: { a: t, n } } = this;
    for (let k = 0; k < n; k += 3) {
      const [a, b, c] = [t[k] * 4, t[k + 1] * 4, t[k + 2] * 4], ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      if ((uy * vz - uz * vy) * q[a] + (uz * vx - ux * vz) * q[a + 1] + (ux * vy - uy * vx) * q[a + 2] < 0) { const w = t[k + 1]; t[k + 1] = t[k + 2]; t[k + 2] = w; }
    }
    return this;
  }
  // Ściana od p do q (patrząc od zewnątrz pierścień jest po dodatniej stronie pola, jak w buildings.js).
  wall(p, q, y0, y1, col, u0, u1, v0, v1, style, seed) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / L, nz = -(q[0] - p[0]) / L;
    const a = this.vert(p[0], y0, p[1], nx, 0, nz, col, u0, v0, style, seed), b = this.vert(p[0], y1, p[1], nx, 0, nz, col, u0, v1, style, seed);
    const c = this.vert(q[0], y1, q[1], nx, 0, nz, col, u1, v1, style, seed), d = this.vert(q[0], y0, q[1], nx, 0, nz, col, u1, v0, style, seed);
    this.tri(a, b, c); this.tri(a, c, d);
  }
  flat(rings, y, col, seed = 0, down = false) {
    const f = [], holes = []; rings.forEach((r, i) => { if (i) holes.push(f.length / 2); for (const p of r) f.push(p[0], p[1]); });
    const first = this.count; for (let i = 0; i < f.length; i += 2) this.vert(f[i], y, f[i + 1], 0, down ? -1 : 1, 0, col, 0, 0, 4, seed);
    const t = f.length === 8 && !holes.length ? [0, 1, 2, 0, 2, 3] : earcut(f, holes);
    for (let i = 0; i < t.length; i += 3) { const [a, b, c] = [t[i], t[i + 1], t[i + 2]], cr = (f[2 * b] - f[2 * a]) * (f[2 * c + 1] - f[2 * a + 1]) - (f[2 * c] - f[2 * a]) * (f[2 * b + 1] - f[2 * a + 1]); if (cr > 0 !== down) this.tri(first + a, first + c, first + b); else this.tri(first + a, first + b, first + c); }
  }
  prism(ring, y0, y1, col, roof = col, style = 4, bay = 3, floor = 3.4, seed = 0.3) {
    let u = 0; const n = Math.max(1, Math.round((y1 - y0) / floor));
    ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], k = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / bay); this.wall(p, q, y0, y1, col, u, u + k, 0, n, style, seed); u += k + 1; });
    this.flat([ring], y1, roof, seed); if (y0 > 0.5) this.flat([ring], y0, col, seed, true);
  }
  // Zwężanie pierścienia ku środkowi: ostrosłup, kopuła i podobne; steps to pary [skala, wysokość].
  taper(ring, steps, col, seed = 0) {
    let cx = 0, cz = 0; for (const p of ring) { cx += p[0] / ring.length; cz += p[1] / ring.length; }
    const P = (p, [s, y]) => new THREE.Vector3(cx + (p[0] - cx) * s, y, cz + (p[1] - cz) * s);
    for (let k = 1; k < steps.length; k++) ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length], a = P(p, steps[k - 1]), b = P(q, steps[k - 1]), c = P(q, steps[k]), d = P(p, steps[k]);
      const n = (steps[k][0] > 1e-3 ? new THREE.Vector3().crossVectors(d.clone().sub(a), b.clone().sub(a)) : new THREE.Vector3().crossVectors(d.clone().sub(a), b.clone().sub(a))).normalize(), v = (w) => this.vert(w.x, w.y, w.z, n.x, n.y, n.z, col, 0, 0, 4, seed);
      const A = v(a), B = v(b), C = v(c); this.tri(A, C, B); if (steps[k][0] > 1e-3) this.tri(A, v(d), C);
    });
  }
  // Belka o przekroju kwadratowym między dwoma punktami w przestrzeni.
  beam(a, b, t, col, style = 4) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A).normalize(), s = Math.abs(d.y) > 0.99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(-d.z, 0, d.x).normalize(), u = new THREE.Vector3().crossVectors(s, d);
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => s.clone().multiplyScalar((i * t) / 2).addScaledVector(u, (j * t) / 2));
    c.forEach((o, i) => { const e = c[(i + 1) % 4], n = o.clone().add(e).normalize(), v = (w, k) => this.vert(w.x + k.x, Math.max(0, w.y + k.y), w.z + k.z, n.x, n.y, n.z, col, 0, 0, style, 0.5); const p = v(A, o), q = v(A, e), r = v(B, e), z = v(B, o), m = new THREE.Vector3().crossVectors(e.clone().sub(o), d).dot(n) > 0; if (m) { this.tri(p, q, r); this.tri(p, r, z); } else { this.tri(p, r, q); this.tri(p, z, r); } });
  }
  build() {
    if (!this.i.n) return null;
    const g = new THREE.BufferGeometry(), at = (k, s, norm) => { const [T, n] = [s.done(), 4]; g.setAttribute(k, new THREE.BufferAttribute(T, n, norm)); };
    at('position', this.p, false); at('normal', this.q, true); at('color', this.c, true); at('aWall', this.w, false);
    g.setIndex(new THREE.BufferAttribute(this.count < 65536 ? Uint16Array.from(this.i.done()) : this.i.done(), 1));
    // Sfera liczona ręcznie: atrybut ma cztery składowe.
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], a = this.p.a; for (let i = 0; i < this.p.n; i += 4) for (let k = 0; k < 3; k++) { if (a[i + k] < lo[k]) lo[k] = a[i + k]; if (a[i + k] > hi[k]) hi[k] = a[i + k]; }
    const c = new THREE.Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2); g.boundingSphere = new THREE.Sphere(c, c.distanceTo(new THREE.Vector3(...hi)));
    return g;
  }
}
// Łączy bufory kilku kafli w jeden, przesunięty o (x, z) metrów; wysokie bryły (pierwsze `tall` indeksów każdego kafla) zostają na początku.
export function joinSolids(parts) {
  if (!parts.length) return null; const out = new THREE.BufferGeometry(), first = []; let count = 0, total = 0, tall = 0;
  for (const { g, tall: t } of parts) { first.push(count); count += g.attributes.position.count; total += g.index.count; tall += t; }
  for (const k in parts[0].g.attributes) { const a = parts[0].g.attributes[k], d = new a.array.constructor(count * a.itemSize); parts.forEach(({ g }, i) => d.set(g.attributes[k].array, first[i] * a.itemSize)); out.setAttribute(k, new THREE.BufferAttribute(d, a.itemSize, a.normalized)); }
  const p = out.attributes.position.array, idx = new (count < 65536 ? Uint16Array : Uint32Array)(total); let n = 0, m = tall;
  parts.forEach(({ g, x, z, tall: t }, i) => {
    const dx = Math.round(x / UNIT), dz = Math.round(z / UNIT), end = first[i] + g.attributes.position.count; for (let k = first[i] * 4; k < end * 4; k += 4) { p[k] += dx; p[k + 2] += dz; }
    const s = g.index.array; for (let k = 0; k < s.length; k++) idx[k < t ? n++ : m++] = s[k] + first[i];
    const b = g.boundingSphere.clone(); b.center.x += dx; b.center.z += dz; out.boundingSphere = out.boundingSphere ? out.boundingSphere.union(b) : b;
  });
  out.setIndex(new THREE.BufferAttribute(idx, 1)); return { g: out, tall };
}
