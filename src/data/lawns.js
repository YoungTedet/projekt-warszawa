// Kamienne obrzeże widocznego brzegu trawników. Kafel zna tylko swoje trawniki, a obrysy z OSM zachodzą na siebie, na place i na alejki,
// więc brzeg liczymy dla całego miasta: zostaje tam, gdzie po jednej stronie widać trawę, a po drugiej nie. Wynik: tile.edging = czwórki w metrach.
import { distToSegment, bounds } from '../geo/polygon.js';
import { boxGrid } from '../geo/grid.js';

// Krawędzie obrysu w poziomych pasach po 3 m: park ma setki wierzchołków, a pytań o wnętrze są dziesiątki tysięcy.
function rows({ r: rings, bb }) {
  const out = Array.from({ length: Math.floor((bb[3] - bb[1]) / 3) + 1 }, () => []);
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; for (let k = Math.max(0, Math.floor((Math.min(a[1], b[1]) - bb[1]) / 3)); k <= Math.min(out.length - 1, Math.floor((Math.max(a[1], b[1]) - bb[1]) / 3)); k++) out[k].push(a[0], a[1], b[0], b[1]); }
  return out;
}
const odd = (e, x, z) => { let c = false; for (let i = 0; i < e.length; i += 4) if (e[i + 1] > z !== e[i + 3] > z && x < ((e[i + 2] - e[i]) * (z - e[i + 1])) / (e[i + 3] - e[i + 1]) + e[i]) c = !c; return c; };

export function edgeLawns(city) {
  const pts = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; }, tiles = Object.values(city.tiles), lawns = [], hard = [], strips = [];
  for (const t of tiles) {
    for (const a of t.areas) { const r = a.r.map(pts), q = { r, bb: bounds(r[0]), t }; q.rows = rows(q); if (a.k === 'grass') lawns.push(q); else if (a.k === 'plaza') hard.push(q); }
    for (const [list, m] of [[t.paths, 0], [t.roads, 0.1]]) for (const l of list) if (!l.up) { const p = pts(l.p); for (let i = 1; i < p.length; i++) strips.push([...p[i - 1], ...p[i], l.w / 200 + m]); }
  }
  const lawnGrid = boxGrid(lawns, (a) => a.bb, 1, 25), hardGrid = boxGrid(hard, (a) => a.bb, 1, 25), stripGrid = boxGrid(strips, (s) => [Math.min(s[0], s[2]) - s[4], Math.min(s[1], s[3]) - s[4], Math.max(s[0], s[2]) + s[4], Math.max(s[1], s[3]) + s[4]], 1, 25);
  const hit = (a, x, z) => x >= a.bb[0] && x <= a.bb[2] && z >= a.bb[1] && z <= a.bb[3] && odd(a.rows[Math.floor((z - a.bb[1]) / 3)], x, z);
  const green = (x, z) => lawnGrid.at(x, z).some((a) => hit(a, x, z)) && !hardGrid.at(x, z).some((a) => hit(a, x, z)) && !stripGrid.at(x, z).some((s) => distToSegment(x, z, s[0], s[1], s[2], s[3]) < s[4]);
  // Odcinki linii p → q, na których `on(x, z)` jest prawdą, sprawdzane co ok. 0,8 m.
  const trace = (t, p, ux, uz, L, on) => { const n = Math.max(1, Math.round(L / 0.8)); let from = -1; for (let k = 0; k <= n; k++) { const s = ((k + 0.5) / n) * L, ok = k < n && on(p[0] + ux * s, p[1] + uz * s); if (ok && from < 0) from = k; if (!ok && from >= 0) { const a = (from / n) * L, b = (k / n) * L; t.edging.push(p[0] + ux * a, p[1] + uz * a, p[0] + ux * b, p[1] + uz * b); from = -1; } } };
  for (const t of tiles) t.edging = [];
  for (const { r: rings, t } of lawns) for (const r of rings) r.forEach((p, i) => {
    const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!(L > 0.05)) return;
    const ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L; trace(t, p, ux, uz, L, (x, z) => green(x - uz * 0.2, z + ux * 0.2) !== green(x + uz * 0.2, z - ux * 0.2));
  });
  // Alejki przecinające trawnik: obrzeże po tej stronie, po której naprawdę jest trawa.
  for (const t of tiles) for (const l of t.paths) if (l.k !== 'c' && !l.s) { const r = pts(l.p), h = l.w / 200 + 0.05; for (let i = 1; i < r.length; i++) {
    const p = r[i - 1], q = r[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!(L > 0.05)) continue; const ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L;
    for (const k of [h, -h]) trace(t, [p[0] - uz * k, p[1] + ux * k], ux, uz, L, (x, z) => green(x - uz * Math.sign(k) * 0.25, z + ux * Math.sign(k) * 0.25));
  } }
}
