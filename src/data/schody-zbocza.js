// Schody na zboczu (okolice Zamku). Biegi pochodzą z OSM, liczba stopni z tagu albo z różnicy poziomów. Bez three.js.
import { teren } from '../obszar.js';
import { unpack } from './load.js';
import { fenceSolids } from './props.js';
import { inPolygon, distToSegment } from '../geo/polygon.js';
export const PORECZ = 0.88;
const pary = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; };
// Odcinki biegu: { a, b, w, L, n } z liczbą stopni; pojedyncze stopnie na płaskim pomijamy.
export function odcinki(tile) {
  const out = []; for (const s of tile.steps ?? []) { const p = pary(s.p), len = p.slice(1).reduce((q, b, i) => q + Math.hypot(b[0] - p[i][0], b[1] - p[i][1]), 0), w = Math.min(9, s.w / 100);
    for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.4) continue; const dy = Math.abs(teren.y(...a) - teren.y(...b)), n = s.n ? Math.max(1, Math.round((s.n * L) / len)) : Math.max(1, Math.min(Math.round(L / 0.29), Math.round(dy / 0.15))); if (dy > 0.12) out.push({ a, b, w, L, n: Math.min(n, Math.ceil(L / 0.26)), dy, h: s.h }); } } return out;
}
// Strona poręczy: zwykle prawa. Gdy stoi tam ściana domu, mur albo płot (wąskie Kamienne Schodki), poręcz jest po lewej, bo przy ścianie nikt się na niej nie zmieści.
// Wynik czyta też rysowanie w na-terenie.js, więc obraz i ślizg zawsze się zgadzają.
const strony = new Map(), rury = new Map(), podesty = [], klucz = (o) => `${o.a},${o.b}`;
const boczna = (o) => (o.w >= 5 ? 0 : strony.get(klucz(o)) ?? o.w / 2 - 0.12);
export const porecz = (o) => rury.get(klucz(o)), nadPodestem = (o) => podesty.filter((r) => Math.hypot(r.ax - rury.get(klucz(o))?.ax, r.az - rury.get(klucz(o))?.az) < 0.01 || Math.hypot(r.ax - rury.get(klucz(o))?.bx, r.az - rury.get(klucz(o))?.bz) < 0.01); // { ax, az, bx, bz } albo undefined, gdy bieg nie ma poręczy
const RZADKIE = 1.2; // stopnie rzadsze niż co tyle metrów (6 stopni na 12 m) deska przejeżdża jak pochyły chodnik
// Poręcze sąsiednich biegów schodzą się w jednym punkcie, więc ślizg przechodzi z jednej na drugą (Skater.link: do 12 cm i 34°).
function zlacz(P) {
  const kon = (p, k) => (k ? [p.bx, p.bz] : [p.ax, p.az]), kier = (p, k) => { const L = Math.hypot(p.bx - p.ax, p.bz - p.az), s = k ? 1 : -1; return [((p.bx - p.ax) / L) * s, ((p.bz - p.az) / L) * s]; }, zajete = new Set();
  for (let i = 0; i < P.length; i++) for (const a of [0, 1]) { if (zajete.has(`${i}/${a}`)) continue; let best = null, bd = 1; const A = kon(P[i], a), u = kier(P[i], a);
    for (let j = i + 1; j < P.length; j++) for (const b of [0, 1]) { if (zajete.has(`${j}/${b}`)) continue; const B = kon(P[j], b), v = kier(P[j], b), d = Math.hypot(A[0] - B[0], A[1] - B[1]); if (d < bd && u[0] * v[0] + u[1] * v[1] < -0.86) { bd = d; best = [j, b, B]; } }
    if (!best) continue; const [j, b, B] = best, x = (A[0] + B[0]) / 2, z = (A[1] + B[1]) / 2; for (const [p, k] of [[P[i], a], [P[j], b]]) if (k) { p.bx = x; p.bz = z; } else { p.ax = x; p.az = z; } zajete.add(`${i}/${a}`); zajete.add(`${j}/${b}`); }
  // Krótki podest między dwoma biegami w jednej linii (Kamienne Schodki): poręcz idzie dalej nad podestem, inaczej ślizg kończyłby się na stopniach następnego biegu.
  for (let i = 0, n = P.length; i < n; i++) for (const a of [0, 1]) for (let j = i + 1; j < n; j++) for (const b of [0, 1]) { if (zajete.has(`${i}/${a}`) || zajete.has(`${j}/${b}`)) continue; const A = kon(P[i], a), B = kon(P[j], b), u = kier(P[i], a), v = kier(P[j], b), d = Math.hypot(B[0] - A[0], B[1] - A[1]);
    if (d < 1 || d > 3.2 || ((B[0] - A[0]) * u[0] + (B[1] - A[1]) * u[1]) / d < 0.94 || u[0] * v[0] + u[1] * v[1] > -0.94) continue; const r = { ...P[i], ax: A[0], az: A[1], bx: B[0], bz: B[1] }; P.push(r); podesty.push(r); zajete.add(`${i}/${a}`); zajete.add(`${j}/${b}`); }
}
function wybierz(o, domy, ploty) {
  const ux = (o.b[0] - o.a[0]) / o.L, uz = (o.b[1] - o.a[1]) / o.L, n = Math.ceil(o.L / 0.5), przy = (lista) => lista.filter((r) => r.some((p, i) => distToSegment(p[0], p[1], ...o.a, ...o.b) < 3 || distToSegment((o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2, ...p, ...r[(i + 1) % r.length]) < o.L / 2 + 3));
  const D = przy(domy), PL = przy(ploty), zajete = (v, blisko) => { let k = 0; for (let i = 0; i <= n; i++) { const t = (o.L * i) / n, x = o.a[0] + ux * t - uz * v, z = o.a[1] + uz * t + ux * v; if (blisko.some((r) => inPolygon(x, z, r) || r.some((p, j) => distToSegment(x, z, ...p, ...r[(j + 1) % r.length]) < 0.35))) k++; } return k; };
  const h = o.w / 2 - 0.12, w = Math.max(0, h - 0.4), s = Math.max(0, h - 0.8); const wolna = (V, B, start) => { let best = start, bk = zajete(start, B); for (const v of V) { const k = zajete(v, B); if (k < bk) { bk = k; best = v; } } return best; };
  let best = wolna([h, -h, -w, -s, w, s], D, h); if (zajete(best, PL) > 0.4 * n) best = wolna([h, -h, -w, -s, w, s, 0], [...D, ...PL], best); // płot wyższy od poręczy albo mur z OSM wzdłuż schodów też ją odsuwa; gdy zasłania tylko kawałek, zostaje, żeby poręcze sąsiednich biegów się nie rozjechały
  strony.set(klucz(o), best); // najpierw przy krawędzi schodów, potem 40 i 80 cm bliżej środka, na końcu środek
}
// Kolizja: niewidoczna płaszczyzna na gruncie ze znacznikiem `stairs`, żeby deska wiedziała, że to stopnie. Do tego poręcze do ślizgu.
export function biegi(city) {
  const P = (city.porecze = []); city.solids ??= []; const domy = Object.values(city.tiles).flatMap((t) => t.buildings.filter((b) => b.y0 < 200).map((b) => unpack(b.r[0]))); const ploty = Object.values(city.tiles).flatMap((t) => (t.fences ?? []).filter((f) => f.h / 100 > PORECZ).flatMap((f) => fenceSolids(f).map((q) => q.rings[0]))).concat(city.solids.filter((q) => q.id === 'mur obronny').map((q) => q.rings[0])); strony.clear(); rury.clear(); podesty.length = 0; for (const t of Object.values(city.tiles)) for (const o of odcinki(t)) { const ux = (o.b[0] - o.a[0]) / o.L, uz = (o.b[1] - o.a[1]) / o.L, h = o.w / 2, q = (s, v) => [o.a[0] + ux * s - uz * v, o.a[1] + uz * s + ux * v];
    if (o.dy > 0.3 && o.L / o.n < RZADKIE) city.solids.push({ id: 'schody', rings: [[q(0, -h), q(o.L, -h), q(o.L, h), q(0, h)]], y0: -1, y1: 1, ramp: () => 0, stairs: true });
    if (o.h && o.L > 2.2 && o.n >= 6) { if (o.w < 5) wybierz(o, domy, ploty); const v = boczna(o), a = q(-0.2, v), b = q(o.L + 0.2, v); const r = { place: 'schody na zboczu', ax: a[0], az: a[1], bx: b[0], bz: b[1], y: PORECZ, y2: PORECZ, rail: true, stair: true, high: true }; P.push(r); rury.set(klucz(o), r); /* high: ollie sięga 0,9 m, więc lock.js dokłada resztę wysokości przy wejściu w ślizg */ } }
  zlacz(P); return city;
}
