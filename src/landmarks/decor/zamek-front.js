// Kamieniarka Zamku i kamienic: boniowane naroża, gzyms międzypiętrowy, lukarny na połaciach Zamku. Bryły rysuje zamek.js materiałem murów (aWall: rodzaj 0 = kamień, 2 = dachówka).
import * as THREE from 'three';
import { Carver } from './rzezbiarz.js';
import { moulding } from '../../world/details.js';
import { baza } from '../../world/na-terenie.js';
import { OKAP, KALENICA, ROZ } from '../../data/starowka.js';
const PIASKOWIEC = 0xd6cbb4, BLADY = new THREE.Color(0xe2dac8);
// Naroże: ciosy na przemian dłuższe i krótsze, wysunięte o 4 cm. p róg, t kierunek w głąb ściany, n na zewnątrz.
function naroze(c, p, t, n, y0, y1, dlugi, krotki, h, kolor) {
  const ile = Math.max(1, Math.round((y1 - y0) / h)), hh = (y1 - y0) / ile, o = 0.04, P = (s, d, y) => [p[0] + t[0] * s + n[0] * d, y, p[1] + t[1] * s + n[1] * d];
  for (let i = 0; i < ile; i++) { const a = y0 + i * hh + 0.012, b = y0 + (i + 1) * hh - 0.012, w = i % 2 ? krotki : dlugi, k = kolor.clone().multiplyScalar(0.92 + 0.13 * (((i * 7 + Math.round(p[0] * 3)) % 5) / 5)); c.face([P(-o, o, a), P(w, o, a), P(w, o, b), P(-o, o, b)], k, [n[0], 0, n[1]]); c.face([P(w, 0, a), P(w, o, a), P(w, o, b), P(w, 0, b)], k, [t[0], 0, t[1]]); c.face([P(-o, 0, b), P(w, 0, b), P(w, o, b), P(-o, o, b)], k, [0, 1, 0]); }
}
export function naroza(city) {
  const c = new Carver(); c.baza = []; for (const k of city.starowka.kam) { if (!k.naroza || k.y < 8) continue; const kolor = new THREE.Color(k.c).lerp(BLADY, 0.62), n = k.r.length, B = baza(k.x, k.z, 0) ?? 0;
    k.r.forEach((a, i) => { const b = k.r[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (k.f[i] !== 's' || L < 4.6) return; const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], N = [t[1], -t[0]]; naroze(c, a, t, N, 3.35, k.y - 0.96, 0.62, 0.42, 0.4, kolor); naroze(c, b, [-t[0], -t[1]], N, 3.35, k.y - 0.96, 0.62, 0.42, 0.4, kolor); });
    while (c.baza.length < c.mb.count) c.baza.push(B); } return c;
}
export function frontZamku(city, polac) {
  const c = new Carver(), r = city.starowka.zamek, S = city.starowka.polacie, K = new THREE.Color(PIASKOWIEC); if (!r) return c;
  const n = r.length, dir = r.map((a, i) => { const b = r[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L, L]; });
  r.forEach((p, i) => { const a = dir[(i + n - 1) % n], b = dir[i], skret = a[0] * b[1] - a[1] * b[0]; if (skret < 0.55 || a[2] < 1.2 || b[2] < 1.2) return; naroze(c, p, [b[0], b[1]], [b[1], -b[0]], 0, OKAP - 0.5, 1.15, 0.75, 0.58, K); naroze(c, p, [-a[0], -a[1]], [a[1], -a[0]], 0, OKAP - 0.5, 1.15, 0.75, 0.58, K); });
  moulding(c.mb, [r], (OKAP / 3) * 2 - 0.16, 0.26, 0.14, K, [0, 0, -1, 0.31]); moulding(c.mb, [r], OKAP - 1.05, 0.16, 0.1, K, [0, 0, -1, 0.31]);
  // Lukarny co ok. 7 m na każdej połaci schodzącej do okapu.
  const NA = [[55.4, -16.3], [59.3, -94.2]], y = ([x, z]) => (NA.some(([a, b]) => Math.hypot(x - a, z - b) < 1.2) ? KALENICA : OKAP + 0.35), T = S.flatMap((o) => THREE.ShapeUtils.triangulateShape(o.map(([x, z]) => new THREE.Vector2(x, z)), []).map((t) => t.map((k) => [o[k][0], y(o[k]), o[k][1]])));
  const wys = (x, z) => { for (const [a, b, d] of T) { const m = (b[0] - a[0]) * (d[2] - a[2]) - (d[0] - a[0]) * (b[2] - a[2]); if (Math.abs(m) < 1e-6) continue; const u = ((x - a[0]) * (d[2] - a[2]) - (d[0] - a[0]) * (z - a[2])) / m, v = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / m; if (u > -1e-3 && v > -1e-3 && u + v < 1.001) return a[1] + (b[1] - a[1]) * u + (d[1] - a[1]) * v; } return null; };
  for (const o of S) o.forEach((a, i) => { const b = o[(i + 1) % o.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 9 || y(a) > OKAP + 1 || y(b) > OKAP + 1) return; const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], ile = Math.floor(L / 7.2);
    for (const s of [1, -1]) { const N = [t[1] * s, -t[0] * s]; for (let k = 0; k < ile; k++) { const u = ((k + 0.5) / ile) * L, at = (w, g) => [a[0] + t[0] * (u + w) - N[0] * g, a[1] + t[1] * (u + w) - N[1] * g], h0 = wys(...at(0, 1.5)), h1 = wys(...at(0, 4.2)); if (h0 === null || h1 === null || h1 - h0 < 0.9 || Math.hypot(at(0, 0)[0] - 53.1, at(0, 0)[1] + 54.2) < 8.5) continue;
      const sp = (h1 - h0) / 2.7, w = 0.85, h = 1.75, sz = 0.7, P = (q, g, yy) => { const [x, z] = at(q, 1.5 + g); return [x, yy, z]; }, d = h0 - 0.05, out = [N[0], 0, N[1]], g1 = Math.min(3.1, h / sp), g2 = Math.min(3.6, (h + sz) / sp);
      c.face([P(-w, 0, d), P(w, 0, d), P(w, 0, d + h), P(0, 0, d + h + sz), P(-w, 0, d + h)], K, out); c.face([P(-0.5, -0.03, d + 0.35), P(0.5, -0.03, d + 0.35), P(0.5, -0.03, d + 1.65), P(-0.5, -0.03, d + 1.65)], 0x2d363d, out); for (const [x0, x1, y0, y1] of [[-0.035, 0.035, 0.35, 1.65], [-0.5, 0.5, 1.1, 1.17], [-0.5, -0.43, 0.35, 1.65], [0.43, 0.5, 0.35, 1.65], [-0.5, 0.5, 0.35, 0.42], [-0.5, 0.5, 1.58, 1.65]]) c.face([P(x0, -0.05, d + y0), P(x1, -0.05, d + y0), P(x1, -0.05, d + y1), P(x0, -0.05, d + y1)], 0xe8e4da, out);
      for (const e of [-1, 1]) { c.face([P(e * w, 0, d), P(e * w, 0, d + h), P(e * w, g1, d + h)], ROZ, [t[0] * e, 0, t[1] * e]); polac(c, [P(0, -0.2, d + h + sz + 0.04), P(e * (w + 0.18), -0.2, d + h - 0.1), P(e * (w + 0.18), g1, d + h - 0.1), P(0, g2, d + h + sz + 0.04)], 0x8a4d39, [t[0] * e, 1, t[1] * e]); c.face([P(0, -0.2, d + h + sz + 0.04), P(e * (w + 0.18), -0.2, d + h - 0.1), P(e * (w + 0.18), -0.2, d + h - 0.24), P(0, -0.2, d + h + sz - 0.1)], K, out); } } } });
  return c;
}
