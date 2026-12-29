// Klocki elewacji: prostopadłościany z fazą od strony ulicy, UV w metrach, barwa w wierzchołkach. Osie jak na ścianie: u w prawo, v w górę, d w stronę ulicy.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const { min } = Math, C = new THREE.Color();
export const barwa = (g, c) => { const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
export const goly = (l) => mergeGeometries(l.map((g) => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'color', 'uv'].includes(k)) q.deleteAttribute(k); if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); return q; }));
// Zbiera czworokąty i oddaje jedną siatkę. bok: ile metrów ma kafel tekstury.
export class Klocki {
  constructor(bok = 1) { this.bok = bok; this.P = []; this.N = []; this.T = []; this.K = []; }
  // cztery rogi przeciwnie do ruchu wskazówek, patrząc od strony normalnej; kol: jedna barwa albo cztery
  czworo(a, b, c, d, n, kol, du = 0, dv = 0) {
    const Q = [a, b, c, a, c, d], w = Array.isArray(kol) ? [kol[0], kol[1], kol[2], kol[0], kol[2], kol[3]] : null, [x, y, z] = n.map(Math.abs); if (!w) C.set(kol);
    Q.forEach((p, i) => { this.P.push(...p); this.N.push(...n); const [s, t] = y > x && y > z ? [p[0], p[2]] : x > z ? [p[2], p[1]] : [p[0], p[1]]; this.T.push(s / this.bok + du, t / this.bok + dv); const k = w ? w[i] : C; this.K.push(k.r, k.g, k.b); });
  }
  // Klocek widziany z ulicy: lico, cztery fazy i cztery boki, bez tyłu. `gora`: barwa wierzchu (jaśniejszy, wytarty kamień).
  klocek(u0, u1, v0, v1, d0, d1, kol, { f = 0.014, gora = kol, du = 0, dv = 0, tyl = false } = {}) {
    f = min(f, (u1 - u0) * 0.4, (v1 - v0) * 0.4, (d1 - d0) * 0.6); const s = Math.SQRT1_2, L = u0 + f, R = u1 - f, D = v0 + f, G = v1 - f, B = d1 - f, q = (...a) => this.czworo(...a, du, dv);
    q([L, D, d1], [R, D, d1], [R, G, d1], [L, G, d1], [0, 0, 1], kol); q([L, G, d1], [R, G, d1], [u1, v1, B], [u0, v1, B], [0, s, s], gora); q([u0, v0, B], [u1, v0, B], [R, D, d1], [L, D, d1], [0, -s, s], kol); q([u0, v0, B], [L, D, d1], [L, G, d1], [u0, v1, B], [-s, 0, s], kol); q([R, D, d1], [u1, v0, B], [u1, v1, B], [R, G, d1], [s, 0, s], kol);
    q([u0, v1, B], [u1, v1, B], [u1, v1, d0], [u0, v1, d0], [0, 1, 0], gora); q([u0, v0, d0], [u1, v0, d0], [u1, v0, B], [u0, v0, B], [0, -1, 0], kol); q([u0, v0, d0], [u0, v0, B], [u0, v1, B], [u0, v1, d0], [-1, 0, 0], kol); q([u1, v0, B], [u1, v0, d0], [u1, v1, d0], [u1, v1, B], [1, 0, 0], kol); if (tyl) q([u1, v0, d0], [u0, v0, d0], [u0, v1, d0], [u1, v1, d0], [0, 0, -1], kol);
  }
  geometria() { const g = new THREE.BufferGeometry(), a = (n, l, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(l, k)); a('position', this.P, 3); a('normal', this.N, 3); a('uv', this.T, 2); a('color', this.K, 3); return g; }
}
