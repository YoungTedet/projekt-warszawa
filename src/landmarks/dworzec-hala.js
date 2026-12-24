// Hala Dworca Centralnego: jeden plan dla kolizji (tu) i rysowania (decor/dworzec-hala.js). Bez three.js, działa w teście chodzenia.
// Układ lokalny: u wzdłuż hali na wschód, v w poprzek na południe (ku Al. Jerozolimskim), metry. Kąt −19,2° ustawia słupy i ściany z OSM w prostych rzędach.
import { WELLS } from './schody.js';
import { PROP } from '../data/props.js';

const A = (-19.2 * Math.PI) / 180;
export const HALL = { x: -193, z: 331.9, angle: -19.2, c: Math.cos(A), s: Math.sin(A), U: 66, V: 43, PV: 21 };
export const toWorld = (u, v) => [HALL.x + u * HALL.c - v * HALL.s, HALL.z + u * HALL.s + v * HALL.c];
export const toLocal = (x, z) => { const a = x - HALL.x, b = z - HALL.z; return [a * HALL.c + b * HALL.s, -a * HALL.s + b * HALL.c]; };
// Spód dachu: łuk nad środkiem, najniżej na linii filarów, dalej szybko w górę ku okapowi.
export const soffit = (v) => { const a = Math.abs(v); if (a <= HALL.PV) return 14.1 - 2.2 * (a / HALL.PV) ** 2; const t = Math.min(1, (a - HALL.PV) / (HALL.V - HALL.PV)); return 11.9 + 2.9 * Math.sin((t * Math.PI) / 2) ** 0.85; };
export const roofTop = (v) => 17.1 + 1.5 * (Math.abs(v) / HALL.V) ** 2;

export const U0 = -37, U1 = 33.7, V1 = 25.3; // ściany hali
export const UNDER = 3.3, DECK = 4.2, RAIL = 5.25; // spód antresoli, jej posadzka i wierzch balustrady
export const DOORS = [[-9.5, -1], [10.4, -1], [-9.6, 1], [10.4, 1]].map(([u, s]) => ({ u, s, w: 4.9, open: 1.75 })); // środek, strona, pół wiatrołapu, pół otwartych drzwi
export const TRUNK = { u: 4.2, v: 0, r: 1.35, desk: 2.75 }; // biały trzon z informacją
// Lokale pod antresolą. Narożne bryły łączą halę z parterem skrzydeł, między nimi zostają przejścia na wschód i zachód.
const corner = (a, b, c, d, s) => [[a, 4.5 * s], [b, 4.5 * s], [b, 19 * s], [c, 19 * s], [c, 23.6 * s], [d, 23.6 * s], [d, 18.6 * s], [a, 18.6 * s]];
export const BLOCKS = [-1, 1].flatMap((s) => [corner(27.5, 58, 35, 15.3, s), corner(-29, -55, -38, -14.4, s), [[-4.6, 18.6 * s], [5.5, 18.6 * s], [5.5, 23.6 * s], [-4.6, 23.6 * s]]]);
// Otwory antresoli: dwie studnie po bokach kładki, która nad informacją robi się szersza.
const bridge = (u) => 2.5 + 1.9 * Math.exp(-(((u - TRUNK.u) / 6.5) ** 2));
export const VOIDS = [-1, 1].map((s) => {
  const R = 4.6, a = -27.4, b = 26, far = 17.3, out = [], arc = (cu, cv, t0) => { for (let i = 0; i <= 8; i++) { const t = t0 + (i / 8) * (Math.PI / 2); out.push([cu + Math.cos(t) * R, (cv + Math.sin(t) * R)]); } };
  arc(b - R, far - R, 0); arc(a + R, far - R, Math.PI / 2);
  { const r = 3, v0 = bridge(a); for (let i = 0; i <= 5; i++) { const t = Math.PI + (i / 5) * (Math.PI / 2); out.push([a + r + Math.cos(t) * r, v0 + r + Math.sin(t) * r]); } }
  for (let u = a + 4.5; u < b - 3.2; u += 1.5) out.push([u, bridge(u)]);
  { const r = 3, v0 = bridge(b); for (let i = 0; i <= 5; i++) { const t = -Math.PI / 2 + (i / 5) * (Math.PI / 2); out.push([b - r + Math.cos(t) * r, v0 + r + Math.sin(t) * r]); } }
  return out.map(([u, v]) => [u, v * s]);
});
// Schody na antresolę po wschodniej stronie: u0…u1 szerokość, od posadzki przy va do krawędzi antresoli przy vb.
export const STAIRS = [-1, 1].map((s) => ({ u0: 19.2, u1: 21.4, va: 8.2 * s, vb: 17.3 * s, s }));
export const stairY = (t, v) => Math.max(0, Math.min(DECK, ((v - t.va) / (t.vb - t.va)) * DECK));
export const onStairs = (u, v, m = 0) => STAIRS.some((t) => u > t.u0 - m && u < t.u1 + m && Math.abs(v - t.vb) < 0.3 + m);
export const KIOSK = [14.2, 17.4, -1.7, 1.7]; // wyspa z kawą pod kładką
// Kolejki do kas po zachodniej stronie: słupki z taśmą.
export const QUEUES = [6.6, 9.4, 12.2, 15].map((v) => ({ v, u0: -26.4, u1: -22.6 }));
export const SEATS = [[-1.2, -16.9], [3, -16.9], [-1.2, 16.9], [3, 16.9], [15.6, 16.2], [15.6, -16.2]]; // ławki poczekalni
const WELLS3 = [-7, 7].map((v) => ({ a: [-11.4, v], b: [-18.2, v], w: 2.6, n: 22 }));
export const hallWells = WELLS3;

const strip = (a, b, w) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nu = (-(b[1] - a[1]) / L) * (w / 2), nv = ((b[0] - a[0]) / L) * (w / 2); return [[a[0] - nu, a[1] - nv], [b[0] - nu, b[1] - nv], [b[0] + nu, b[1] + nv], [a[0] + nu, a[1] + nv]]; };
const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const ring = (r) => r.map(([u, v]) => toWorld(u, v));
export function hallSolids() {
  const out = [], add = (r, y0, y1, id = 'hala dworca') => out.push({ id, rings: [ring(r)], y0, y1 });
  for (const s of [-1, 1]) {
    // Szklana ściana nad lokalami i nad wejściami.
    add(rect(U0, U1, s * V1 - 0.1, s * V1 + 0.1), UNDER, 14.2);
    out.push({ id: 'antresola', rings: [ring(rect(U0, U1, s > 0 ? 0 : -V1, s > 0 ? V1 : 0)), ring(VOIDS[s > 0 ? 1 : 0])], y0: UNDER, y1: DECK });
    const V = VOIDS[s > 0 ? 1 : 0]; V.forEach((a, i) => { const b = V[(i + 1) % V.length]; for (const [p, q] of openRail(a, b)) add(strip(p, q, 0.1), DECK, RAIL, 'balustrada'); });
  }
  for (const d of DOORS) { // wiatrołapy: szyby po bokach i na wprost, środek otwarty
    const v0 = 23.6 * d.s, v1 = 26.3 * d.s, m = 0.06;
    for (const k of [-1, 1]) { add(rect(d.u + k * d.w - m, d.u + k * d.w + m, Math.min(v0, v1), Math.max(v0, v1)), 0, 3); add(rect(Math.min(d.u + k * d.open, d.u + k * d.w), Math.max(d.u + k * d.open, d.u + k * d.w), v1 - m, v1 + m), 0, 3); }
    add(rect(d.u - d.w, d.u + d.w, Math.min(v1, V1 * d.s), Math.max(v1, V1 * d.s)), 3, 3.25);
  }
  for (const t of STAIRS) {
    const y = (x, z) => stairY(t, toLocal(x, z)[1]), r = rect(t.u0, t.u1, Math.min(t.va, t.vb), Math.max(t.va, t.vb));
    out.push({ id: 'schody hali', rings: [ring(r)], y0: 0, y1: DECK, ramp: y });
    for (const u of [t.u0, t.u1]) out.push({ id: 'balustrada', rings: [ring(rect(u - 0.05, u + 0.05, Math.min(t.va, t.vb), Math.max(t.va, t.vb)))], y0: 0, y1: RAIL, ramp: (x, z) => y(x, z) + 1.05 });
  }
  const disc = (r, n = 14) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [TRUNK.u + Math.cos(t) * r, TRUNK.v + Math.sin(t) * r]; });
  add(disc(TRUNK.desk), 0, 1.12, 'informacja'); add(disc(TRUNK.r), 1.1, UNDER, 'informacja'); add(disc(1.1, 8), DECK, 10, 'światła hali');
  add(rect(...KIOSK), 0, 2.5, 'kiosk w hali');
  for (const q of QUEUES) add(rect(q.u0, q.u1, q.v - 0.05, q.v + 0.05), 0, 1, 'taśma kolejki');
  return out;
}
// Odcinki balustrady na krawędzi studni bez miejsca, w którym schody wchodzą na antresolę.
export function openRail(a, b) {
  if (Math.abs(Math.abs(a[1]) - 17.3) > 0.02 || Math.abs(a[1] - b[1]) > 0.02) return [[a, b]];
  const t = STAIRS[0], lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]), out = []; if (hi <= t.u0 || lo >= t.u1) return [[a, b]];
  if (lo < t.u0) out.push([[lo, a[1]], [t.u0, a[1]]]); if (hi > t.u1) out.push([[t.u1, a[1]], [hi, a[1]]]); return out;
}

// Zmiany w danych miasta: kolizje hali, zejścia na perony zamiast ulicznych wiat, ławki, taksówki na postoju.
export function furnishDworzec(city) {
  const [cx, cz] = [HALL.x, HALL.z], b = city.bounds; if (!b || cx < b.minX || cx > b.maxX || cz < b.minZ || cz > b.maxZ) return;
  (city.solids ??= []).push(...hallSolids());
  const T = city.tileSize, tiles = Object.values(city.tiles), at = (x, z) => city.tiles[`${Math.floor(x / T)},${Math.floor(z / T)}`], inside = (u, v, m = 0) => u > U0 - m && u < U1 + m && Math.abs(v) < V1 + m;
  for (const t of tiles) {
    const props = []; for (let i = 0; i < (t.props?.length ?? 0); i += 5) { const [u, v] = toLocal(t.props[i + 1] / 100, t.props[i + 2] / 100); if (!inside(u, v)) props.push(...t.props.slice(i, i + 5)); } t.props = props;
    // Krótkie odcinki z OSM to schody ruchome na poziom niższy: bez nich piesi nie wchodzą w ladę informacji.
    t.paths = t.paths.filter((p) => { const q = p.p, n = q.length, a = toLocal(q[0] / 100, q[1] / 100), z = toLocal(q[n - 2] / 100, q[n - 1] / 100); return !(inside(...a) && inside(...z) && n <= 6 && Math.abs(a[1] - z[1]) < 1 && Math.abs(a[1]) < 8); });
  }
  if (!WELLS.some((w) => w.hall)) for (const w of WELLS3) { const a = toWorld(...w.a), e = toWorld(...w.b), L = Math.hypot(e[0] - a[0], e[1] - a[1]); WELLS.push({ a, b: e, w: w.w, n: w.n, L, ux: (e[0] - a[0]) / L, uz: (e[1] - a[1]) / L, hall: true }); }
  for (const [u, v] of SEATS) { const [x, z] = toWorld(u, v); at(x, z)?.props.push(PROP.BENCH, Math.round(x * 100), Math.round(z * 100), Math.round((A + (v > 0 ? Math.PI : 0)) * 1000), 200); }
  for (const [u, v] of [[-7, 17.8], [13, -17.8], [0.4, 14.9], [13, 17.8]]) { const [x, z] = toWorld(u, v); at(x, z)?.props.push(PROP.BIN, Math.round(x * 100), Math.round(z * 100), Math.round(A * 1000), 42); }
  // Betonowe donice wzdłuż podcieni; prześwity przy drzwiach zostają wolne.
  for (const s of [-1, 1]) for (const u of [-54, -44, -30, -20, -2, 2, 20, 28, 48, 56]) { const [x, z] = toWorld(u, 32.2 * s); at(x, z)?.props.push(PROP.PLANTER, Math.round(x * 100), Math.round(z * 100), Math.round(A * 1000), 200); }
}
// Postój taksówek przed wschodnim wejściem. Rodzaj zaparkowanego auta wynika z jego współrzędnych (parkCars w world/cars.js),
// więc najbliższe auta przesuwamy o najwyżej 45 cm tak, żeby część z nich wyszła taksówkami. Wołać po settle(), które część aut usuwa.
const isTaxi = (x, z) => ((((Math.abs(Math.round(x * 7.3 + z * 13.1)) * 2654435761) >>> 0) >>> 8) % 19) === 18;
export const TAXI = [[62.6, -16], [62.6, 14]]; // znaki postoju
export function taxiRank(city) {
  const row = []; for (const t of Object.values(city.tiles)) for (let i = 0; i < (t.cars?.length ?? 0); i += 3) { const [u, v] = toLocal(t.cars[i] / 100, t.cars[i + 1] / 100); if (u > 60 && u < 125 && Math.abs(v) < 45) row.push([u + Math.abs(v) * 0.2, t, i]); }
  for (const [, t, i] of row.sort((p, q) => p[0] - q[0]).slice(0, 22)) {
    const a = t.cars[i + 2] / 1000, x = t.cars[i] / 100, z = t.cars[i + 1] / 100;
    find: for (let d = 0; d < 0.45; d += 0.02) for (const k of [1, -1]) for (const e of [0, 0.12, -0.12]) { const nx = Math.round((x + Math.cos(a) * d * k - Math.sin(a) * e) * 100), nz = Math.round((z + Math.sin(a) * d * k + Math.cos(a) * e) * 100); if (isTaxi(nx / 100, nz / 100)) { t.cars[i] = nx; t.cars[i + 1] = nz; break find; } }
  }
}
