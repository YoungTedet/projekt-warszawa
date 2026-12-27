// Schody na zboczu (okolice Zamku). Biegi pochodzą z OSM, liczba stopni z tagu albo z różnicy poziomów. Bez three.js.
import { teren } from '../obszar.js';
import { unpack } from './load.js';
import { inPolygon, distToSegment } from '../geo/polygon.js';
export const PORECZ = 0.88;
const pary = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; };
// Odcinki biegu: { a, b, w, L, n } z liczbą stopni; pojedyncze stopnie na płaskim pomijamy.
export function odcinki(tile) {
  const out = []; for (const s of tile.steps ?? []) { const p = pary(s.p), len = p.slice(1).reduce((q, b, i) => q + Math.hypot(b[0] - p[i][0], b[1] - p[i][1]), 0), w = Math.min(9, s.w / 100);
    for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.4) continue; const dy = Math.abs(teren.y(...a) - teren.y(...b)), n = s.n ? Math.max(1, Math.round((s.n * L) / len)) : Math.max(1, Math.min(Math.round(L / 0.29), Math.round(dy / 0.15))); if (dy > 0.12) out.push({ a, b, w, L, n: Math.min(n, Math.ceil(L / 0.26)), dy, h: s.h }); } } return out;
}
// Strona poręczy: zwykle prawa. Gdy stoi tam ściana domu (wąskie Kamienne Schodki), poręcz jest po lewej, bo przy ścianie nikt się na niej nie zmieści.
// Wynik czyta też rysowanie w na-terenie.js, więc obraz i ślizg zawsze się zgadzają.
const strony = new Map(), klucz = (o) => `${o.a},${o.b}`;
export const boczna = (o) => (o.w >= 5 ? 0 : (o.w / 2 - 0.12) * (strony.get(klucz(o)) ?? 1));
function wybierz(o, domy) {
  const ux = (o.b[0] - o.a[0]) / o.L, uz = (o.b[1] - o.a[1]) / o.L, n = Math.ceil(o.L / 0.5), blisko = domy.filter((r) => r.some((p, i) => distToSegment(p[0], p[1], ...o.a, ...o.b) < 3 || distToSegment((o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2, ...p, ...r[(i + 1) % r.length]) < o.L / 2 + 3));
  const zajete = (v) => { let k = 0; for (let i = 0; i <= n; i++) { const t = (o.L * i) / n, x = o.a[0] + ux * t - uz * v, z = o.a[1] + uz * t + ux * v; if (blisko.some((r) => inPolygon(x, z, r) || r.some((p, j) => distToSegment(x, z, ...p, ...r[(j + 1) % r.length]) < 0.25))) k++; } return k; };
  const v = o.w / 2 - 0.12, P = zajete(v); strony.set(klucz(o), P && zajete(-v) < P ? -1 : 1);
}
// Kolizja: niewidoczna płaszczyzna na gruncie ze znacznikiem `stairs`, żeby deska wiedziała, że to stopnie. Do tego poręcze do ślizgu.
export function biegi(city) {
  const P = (city.porecze = []); city.solids ??= []; const domy = Object.values(city.tiles).flatMap((t) => t.buildings.filter((b) => b.y0 < 200).map((b) => unpack(b.r[0]))); strony.clear(); for (const t of Object.values(city.tiles)) for (const o of odcinki(t)) { const ux = (o.b[0] - o.a[0]) / o.L, uz = (o.b[1] - o.a[1]) / o.L, h = o.w / 2, q = (s, v) => [o.a[0] + ux * s - uz * v, o.a[1] + uz * s + ux * v];
    if (o.dy > 0.3) city.solids.push({ id: 'schody', rings: [[q(0, -h), q(o.L, -h), q(o.L, h), q(0, h)]], y0: -1, y1: 1, ramp: () => 0, stairs: true });
    if (o.h && o.L > 2.2 && o.n >= 6) { if (o.w < 5) wybierz(o, domy); const v = boczna(o), a = q(-0.2, v), b = q(o.L + 0.2, v); P.push({ place: 'schody na zboczu', ax: a[0], az: a[1], bx: b[0], bz: b[1], y: PORECZ, y2: PORECZ, rail: true, stair: true }); } }
  return city;
}
