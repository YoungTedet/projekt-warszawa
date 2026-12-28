import * as THREE from 'three';
import { inPolygon, bounds, signedArea } from '../geo/polygon.js';
import { ERA, ROOF } from '../data/facades.js';
import { SURFACE } from './facade.js';
import { wysokoscDachu } from './dachy-lod.js';

const C = (h) => new THREE.Color(h), BRICK = [C('#8a5442'), C('#7a4a3c'), C('#9a6a52')], ZINC = C('#a3a7a9'), DARK = C('#4c4f51'), PLASTER = C('#b9b4a9'), GLASS = C('#8fa6ae'), CAP = C('#8d8a84'), POT = C('#8a5140'), WHITE = C('#d4d5d3');
const face = (k, a = 0) => [SURFACE + k, a, 0, 0], M_BRICK = 9, M_LOUVRE = 10, M_FLAT = 11;

// Krawędź dachu (attyka albo obróbka blacharska) oraz kominy, świetliki, wyłazy, wentylacja, klimatyzacja i anteny. Tylko bryły z OSM; landmarki modelujemy ręcznie.
export function detailRoof(mb, b, rings, y, wallCol, { seed, tile, era, hand, steep, roof, zajete = [] }) {
  if (!/^[wr]\d/.test(b.g) || b.k || b.zadaszona || b.rs || b.loft || b.s < -1 || y < (era === ERA.UTILITY ? 2.4 : 6)) return;
  const area = Math.abs(signedArea(rings[0]));
  if (area < 12 || (b.s < 0 && area < 300)) return;
  const old = era === ERA.TENEMENT, flat = [0, y, -1, seed], H = b.s === 0 ? 1.1 : era === ERA.UTILITY ? 0.18 : old ? 0.22 + ((seed * 31) % 1 > 0.7 ? 0.5 : 0) : era === ERA.MDM ? 0.9 : 0.6, T = old || era === ERA.UTILITY ? 0.22 : 0.35;
  const rim = old && H < 0.4 ? ZINC.clone().multiplyScalar(0.7) : wallCol.clone().multiplyScalar(0.92), lid = era && !hand ? ZINC.clone().multiplyScalar(0.62 + ((seed * 17) % 1) * 0.4) : rim;
  mb.face = face(M_FLAT);
  if (b.s >= 0 && !b.da) for (const r of rings) { // gładkie bryły (zaplecza domów towarowych) mają własne krawędzie, dostają tylko urządzenia
    const n = r.length, normal = r.map((p, i) => { const q = r[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / L, -(q[0] - p[0]) / L]; });
    const inner = r.map((p, i) => { const a = normal[(i + n - 1) % n], c = normal[i], k = Math.min(3, 1 / Math.max(0.2, 1 + a[0] * c[0] + a[1] * c[1])); return [p[0] - (a[0] + c[0]) * T * k, p[1] - (a[1] + c[1]) * T * k]; });
    r.forEach((p, i) => {
      const j = (i + 1) % n, q = r[j], [nx, nz] = normal[i], y1 = y + H;
      const quad = (A, ya, B, yb, D, yc, F, yd, N, col) => { const v = (P, h) => mb.vert(P[0], h, P[1], ...N, col, ...flat); const a = v(A, ya), c = v(B, yb), d = v(D, yc), e = v(F, yd); mb.tri(a, c, d); mb.tri(a, d, e); };
      quad(p, y, p, y1, q, y1, q, y, [nx, 0, nz], rim);
      if (!steep) quad(inner[j], y, inner[j], y1, inner[i], y1, inner[i], y, [-nx, 0, -nz], rim);
      quad(p, y1, inner[i], y1, inner[j], y1, q, y1, [0, 1, 0], lid);
    });
  }
  if (area < 45) return;
  const more = (kind, x, z, du, dv, yy, o = {}) => mb.tops.push({ kind, x: x + du * c - dv * sn, y: yy, z: z + du * sn + dv * c, a: ang, ...o }); // dokładne części z dodatki.js, w osiach budynku
  let s = Math.floor(seed * 99991 + b.r[0][0] * 7 + b.r[0][1] * 3) % 2147483646; s = Math.abs(s) + 1;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const [x0, z0, x1, z1] = bounds(rings[0]), ang = roof.a ?? 0, c = Math.cos(ang), sn = Math.sin(ang);
  const taller = tile.buildings.filter((o) => o !== b && o.y1 > b.y1 + 20 && !o.k && o.r[0].length).map((o) => { const r = []; for (let i = 0; i < o.r[0].length; i += 2) r.push([o.r[0][i] / 100, o.r[0][i + 1] / 100]); return r; });
  const taken = [...zajete];
  // Prostopadłościan równoległy do osi budynku; du, dv – przesunięcie względem (x, z), tilt podnosi tylną krawędź (świetliki).
  const block = (x, z, du, dv, w, d, lo, h, col, f = M_FLAT, topCol = col, topFace = M_FLAT, tilt = 0) => {
    const P = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => { const U = u + du, V = v + dv; return [x + U * c - V * sn, z + U * sn + V * c]; }), hi = [lo + h, lo + h, lo + h + tilt, lo + h + tilt];
    mb.face = face(f, ang);
    P.forEach((p, i) => { const j = (i + 1) % 4, q = P[j], l = Math.hypot(q[0] - p[0], q[1] - p[1]), N = [(q[1] - p[1]) / l, 0, -(q[0] - p[0]) / l], v = (r, yy) => mb.vert(r[0], yy, r[1], ...N, col, ...flat); const a = v(p, lo), a1 = v(p, hi[i]), b1 = v(q, hi[j]), b0 = v(q, lo); mb.tri(a, a1, b1); mb.tri(a, b1, b0); });
    mb.face = face(topFace, ang); const k = Math.hypot(tilt, 2 * d) || 1, N = [(tilt / k) * sn, (2 * d) / k, (-tilt / k) * c], t = P.map((p, i) => mb.vert(p[0], hi[i], p[1], ...N, topCol, ...flat)); mb.tri(t[0], t[2], t[1]); mb.tri(t[0], t[3], t[2]);
  };
  const place = (w, d, pad = 0.5) => { // wolne miejsce na dachu; null, gdy się nie mieści
    for (let k = 0; k < 14; k++) {
      const x = x0 + rand() * (x1 - x0), z = z0 + rand() * (z1 - z0), R = Math.hypot(w, d) + pad;
      const M = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const U = u * (w + pad), V = v * (d + pad); return [x + U * c - V * sn, z + U * sn + V * c]; });
      if (!M.every((p) => inPolygon(p[0], p[1], rings)) || taller.some((r) => M.some((p) => inPolygon(p[0], p[1], [r]))) || taken.some((t) => Math.hypot(t[0] - x, t[1] - z) < t[2] + R)) continue;
      taken.push([x, z, R]); return [x, z];
    }
    return null;
  };
  const many = (per, max, w, d, make) => { const n = Math.min(max, Math.floor(area / per + rand())); for (let k = 0; k < n; k++) { const p = place(w, d); if (p) make(...p); } };
  const lift = steep ? steep.rise : 0, big = area > 320;
  const na = b.da ? wysokoscDachu(b) : null, plaski = (make) => (na ? (x, z) => { const { h, spad } = na(x, z); if (spad > 0.12) return; const stare = y; y += h; make(x, z); y = stare; } : make), stok = (make) => (na ? (x, z) => { const { h } = na(x, z), stare = y; y += h - 0.12; make(x, z); y = stare; } : make); // prawdziwy dach: rzeczy stają na połaci
  const chimney = (x, z) => { const n = 1 + Math.floor(rand() * 3), w = 0.28 + n * 0.22, h = 1.0 + rand() * 0.9 + lift, col = BRICK[Math.floor(rand() * 3)], raw = rand() > 0.3; block(x, z, 0, 0, w, 0.27, y, h, raw ? col : PLASTER, raw ? M_BRICK : M_FLAT); block(x, z, 0, 0, w + 0.07, 0.34, y + h, 0.09, CAP); more(`${raw ? 'komin' : 'otynk'}${n}`, x, z, 0, 0, y + h); if (!steep && !na) more(`stopa${n}`, x, z, 0, 0, y + lift); for (let i = 0; i < n; i++) { const clay = rand() > 0.5; block(x, z, (i - (n - 1) / 2) * 0.44, 0, 0.09, 0.09, y + h + 0.09, 0.28, clay ? POT : ZINC); more('rura', x, z, (i - (n - 1) / 2) * 0.44, 0, y + h + 0.09, { clay }); } };
  const skylight = (x, z) => { const w = 0.7 + rand() * 1.2; block(x, z, 0, 0, w + 0.08, 0.68, y, 0.28, ZINC); block(x, z, 0, 0, w, 0.6, y + 0.28, 0.06, GLASS, M_FLAT, GLASS, ROOF.GLASS, 0.42); more('swietlik', x, z, 0, 0, y, { w }); };
  const hatch = (x, z) => { block(x, z, 0, 0, 0.45, 0.45, y, 0.42, DARK); block(x, z, 0, 0, 0.5, 0.5, y + 0.42, 0.05, ZINC); more('wylaz', x, z, 0, 0, y); };
  const vent = (x, z) => { const h = 0.5 + rand() * 0.6; block(x, z, 0, 0, 0.09, 0.09, y, h, ZINC); block(x, z, 0, 0, 0.17, 0.17, y + h, 0.08, ZINC); more('wywiew', x, z, 0, 0, y, { h }); more('kolnierz', x, z, 0, 0, y); more('kapturek', x, z, 0, 0, y + h); };
  const cooler = (x, z) => { const n = 1 + Math.floor(rand() * 3), w = 0.75; for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 1.75; block(x, z, u, 0, w, 0.5, y + 0.25, 1.05, WHITE, M_LOUVRE); block(x, z, u, 0, 0.36, 0.36, y + 1.3, 0.05, DARK); block(x, z, u, 0, w, 0.06, y, 0.25, DARK); more('klima', x, z, u, 0, y); } };
  const plant = (x, z) => { const w = 1.8 + rand() * 1.6, h = 1.7 + rand() * 0.9; block(x, z, 0, 0, w, 1.25, y + 0.2, h, ZINC, M_LOUVRE, ZINC); block(x, z, -w * 0.45, 0, 0.55, 0.55, y + 0.2 + h, 0.22, DARK); block(x, z, w * 0.45, 0, 0.55, 0.55, y + 0.2 + h, 0.22, DARK); block(x, z, w + 1.1, 0.3, 1.1, 0.28, y + 0.6, 0.5, ZINC); for (const k of [-1, 1]) more('wentylator', x, z, k * w * 0.45, 0, y + 0.2 + h); more('kanal', x, z, w + 1.1, 0.3, y); };
  const liftRoom = (x, z) => { const h = 2.5 + rand() * 0.6; block(x, z, 0, 0, 1.9, 1.5, y, h, wallCol.clone().lerp(PLASTER, 0.4)); block(x, z, 0, 0, 2.02, 1.62, y + h, 0.12, DARK); block(x, z, 1.91, 0.3, 0.02, 0.42, y + 0.05, 1.95, DARK); more('maszynownia', x, z, 0, 0, y); };
  const mast = (x, z) => mb.balconies.push({ kind: 'mast', x, z, y: y + lift * 0.9, a: rand() * 6.28, w: 0.8 + rand() * 0.5, tint: 0, plants: 0 });
  const dish = (x, z) => mb.balconies.push({ kind: 'dish', x, z, y: y + 0.05, a: 2.95 + rand() * 0.3, w: 1, tint: 0, plants: 0 });
  if (na) { many(70, 14, 0.8, 0.4, stok(chimney)); many(240, 3, 1.4, 0.7, plaski(skylight)); many(300, 3, 0.5, 0.5, plaski(hatch)); many(150, 5, 0.2, 0.2, stok(vent)); many(240, 3, 0.2, 0.2, stok(mast)); if (big && era !== ERA.TENEMENT) many(900, 2, 2.4, 0.6, plaski(cooler)); return; }
  if (steep) { many(55, 7, 0.8, 0.4, chimney); many(260, 2, 0.2, 0.2, mast); return; }
  if (era === ERA.TENEMENT || era === ERA.MDM) { many(era === ERA.MDM ? 95 : 65, 12, 0.9, 0.4, chimney); many(240, 3, 1.4, 0.7, skylight); many(300, 3, 0.5, 0.5, hatch); many(120, 6, 0.2, 0.2, vent); many(210, 4, 0.2, 0.2, mast); many(260, 3, 0.4, 0.4, dish); if (big) many(900, 2, 2.4, 0.6, cooler); }
  else if (era === ERA.BLOCK) { if (y > 14) many(330, 4, 2.1, 1.7, liftRoom); many(70, 14, 0.2, 0.2, vent); many(150, 6, 0.9, 0.4, chimney); many(260, 4, 0.2, 0.2, mast); many(420, 2, 0.5, 0.5, hatch); many(500, 3, 0.4, 0.4, dish); }
  else if (era === ERA.UTILITY) { many(80, 3, 0.2, 0.2, vent); many(260, 1, 0.5, 0.5, hatch); }
  else { many(260, 5, 4.6, 1.6, plant); many(230, 6, 2.6, 0.7, cooler); if (b.s !== 0) many(420, 3, 1.6, 0.8, skylight); many(130, 9, 0.2, 0.2, vent); if (y > 25) many(900, 2, 0.2, 0.2, mast); }
}
