import * as THREE from 'three';
import { inPolygon, bounds, signedArea } from '../geo/polygon.js';

// Attyka na krawędzi dachu oraz centrale, wywietrzniki i kominy. Tylko dla brył z OSM; landmarki modelujemy ręcznie.
export function detailRoof(mb, b, rings, y, wallCol, roofCol, seed, tile) {
  if (!/^[wr]\d/.test(b.g) || b.k || b.rs || b.loft || b.s < 0 || y < 6) return;
  const area = Math.abs(signedArea(rings[0]));
  if (area < 60) return;
  const flat = [0, y, -1, seed], H = b.s === 0 ? 1.1 : 0.7, T = 0.35, rim = wallCol.clone().multiplyScalar(0.92);
  for (const r of rings) {
    const n = r.length, normal = r.map((p, i) => { const q = r[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / L, -(q[0] - p[0]) / L]; });
    const inner = r.map((p, i) => { const a = normal[(i + n - 1) % n], c = normal[i], k = Math.min(3, 1 / Math.max(0.2, 1 + a[0] * c[0] + a[1] * c[1])); return [p[0] - (a[0] + c[0]) * T * k, p[1] - (a[1] + c[1]) * T * k]; });
    r.forEach((p, i) => {
      const j = (i + 1) % n, q = r[j], [nx, nz] = normal[i], y1 = y + H;
      const quad = (A, ya, B, yb, C, yc, D, yd, N, col) => { const v = (P, h) => mb.vert(P[0], h, P[1], ...N, col, ...flat); const a = v(A, ya), c = v(B, yb), d = v(C, yc), e = v(D, yd); mb.tri(a, c, d); mb.tri(a, d, e); };
      quad(p, y, p, y1, q, y1, q, y, [nx, 0, nz], rim);
      quad(inner[j], y, inner[j], y1, inner[i], y1, inner[i], y, [-nx, 0, -nz], rim);
      quad(p, y1, inner[i], y1, inner[j], y1, q, y1, [0, 1, 0], rim);
    });
  }
  let s = Math.floor(seed * 99991 + b.r[0][0] * 7 + b.r[0][1] * 3) % 2147483646; s = Math.abs(s) + 1;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const [x0, z0, x1, z1] = bounds(rings[0]), e = rings[0], ang = Math.atan2(e[1][1] - e[0][1], e[1][0] - e[0][0]), c = Math.cos(ang), sn = Math.sin(ang);
  const taller = tile.buildings.filter((o) => o !== b && o.y1 > b.y1 + 20 && !o.k).map((o) => { const r = []; for (let i = 0; i < o.r[0].length; i += 2) r.push([o.r[0][i] / 100, o.r[0][i + 1] / 100]); return r; });
  const brick = new THREE.Color('#8a6a5a'), metal = new THREE.Color('#a3a7a9');
  for (let k = 0, want = Math.min(16, 2 + area / 170), tries = 0; k < want && tries < 60; tries++) {
    const chimney = b.s === 1 && y < 30 && rand() < 0.65;
    const w = chimney ? 0.35 : 0.7 + rand() * 1.4, d = chimney ? 0.8 : 0.7 + rand() * 1.1, h = chimney ? 1.6 : 0.8 + rand() * 1.3;
    const x = x0 + rand() * (x1 - x0), z = z0 + rand() * (z1 - z0);
    const P = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [x + u * c - v * sn, z + u * sn + v * c]);
    const M = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const U = u * (w + 0.7), V = v * (d + 0.7); return [x + U * c - V * sn, z + U * sn + V * c]; });
    if (!M.every((p) => inPolygon(p[0], p[1], rings)) || taller.some((r) => M.some((p) => inPolygon(p[0], p[1], [r])))) continue;
    k++;
    const col = chimney ? brick : metal, top = y + h;
    P.forEach((p, i) => {
      const q = P[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]), N = [(q[1] - p[1]) / l, 0, -(q[0] - p[0]) / l], v = (r, yy) => mb.vert(r[0], yy, r[1], ...N, col, ...flat);
      const a = v(p, y), a1 = v(p, top), b1 = v(q, top), b0 = v(q, y); mb.tri(a, a1, b1); mb.tri(a, b1, b0);
    });
    const t = P.map((p) => mb.vert(p[0], top, p[1], 0, 1, 0, col, ...flat)); mb.tri(t[0], t[2], t[1]); mb.tri(t[0], t[3], t[2]);
  }
}
