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

// Układ z planu wiszącego na dworcu i ze zdjęć (docs/referencje-dworzec.md): kasy na wschodzie, zejście do peronów na zachodzie, między nimi schody ruchome na antresolę.
export const U0 = -37, U1 = 33.7, V1 = 25.3; // ściany hali
export const GLASS0 = 3.3, UNDER = 4, DECK = 5, RAIL = 6.05; // dół szklanej ściany, spód antresoli, jej posadzka i wierzch balustrady
export const DOORS = [[-9.5, -1], [10.4, -1], [-9.6, 1], [10.4, 1]].map(([u, s]) => ({ u, s, w: 4.9, open: 1.75 })); // środek, strona, pół wiatrołapu, pół otwartych drzwi
export const TRUNKS = [[11.9, 0], [15.4, -5.8], [15.4, 5.8]].map(([u, v]) => ({ u, v, r: 1.2, desk: 2.45 })); // białe trzony z okrągłymi ladami pod wyspą antresoli
export const CORE = { u: -25, v0: -5.5, v1: 8 }; // ściana z kantorem i tablicą odjazdów
export const KASY = { u: 27.9, v0: -14.2, v1: 15.5 };
// Lokale na parterze: zachód z dwoma korytarzami, kasy, po dwa wąskie pasy przy szklanych ścianach.
const mir = (r, s) => r.map(([u, v]) => [u, v * s]);
export const WEST = [[-55, -19], [-38, -19], [-38, -23.6], [-14.4, -23.6], [-14.4, -20.4], [-21, -20.4], [-21, -22.6], [-25.6, -22.6], [-28.9, -13.8], [-40, -13.8], [-40, CORE.v0], [CORE.u, CORE.v0], [CORE.u, CORE.v1], [-40, CORE.v1], [-40, 16], [-28.9, 16], [-25.6, 22.6], [-21, 22.6], [-21, 20.4], [-14.4, 20.4], [-14.4, 23.6], [-38, 23.6], [-38, 19], [-55, 19]];
export const BLOCKS = [WEST, [[KASY.u, KASY.v0], [58, KASY.v0], [58, KASY.v1], [KASY.u, KASY.v1]], ...[-1, 1].flatMap((s) => [mir([[-4.6, 20.4], [5.5, 20.4], [5.5, 23.6], [-4.6, 23.6]], s), mir([[15.3, 20.4], [20.3, 20.4], [20.3, 23.3], [29.4, 23.3], [29.4, 20.9], [35, 20.9], [35, 23.6], [15.3, 23.6]], s)])];
// Antresola: pustki wzdłuż obu szklanych ścian (RIMS, linie otwarte) i dwa otwory w środku (HOLES). Między nimi wąskie kładki i wyspa.
const arc = (u, v, ru, rv, a, b, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * Math.PI) / 180; return [u + Math.cos(t) * ru, v + Math.sin(t) * rv]; });
const line = (a, b, step = 3) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); return Array.from({ length: n - 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * (i + 1)) / n, a[1] + ((b[1] - a[1]) * (i + 1)) / n]); };
const south = [[-22.8, V1], ...line([-22.8, V1], [-25, 14.6]), ...arc(-22.8, 14.6, 2.2, 2.2, 180, 270), ...line([-22.8, 12.4], [27, 12.4]), ...arc(27, 14.8, 2.4, 2.4, 270, 360), ...line([29.4, 14.8], [29.4, 21.1]), [29.4, 21.1], [29.4, 23.3], [29.4, V1]];
export const RIMS = [mir(south, -1), south];
export const LIFT = { u0: -8.1, u1: 7.2, a: -4.76, b: 3.9, lanes: [[-2.5, -0.95], [-0.7, 1.1], [1.35, 2.9]] }; // schody ruchome, stałe, ruchome: początek i koniec biegu
export const HOLES = [
  [...arc(-23, 8.1, 2, 2, 90, 180), ...line([-25, 8.1], [-25, -8.1]), ...arc(-23, -8.1, 2, 2, 180, 270), ...line([-23, -10.1], [-3, -10.1]), ...arc(-3, -4.6, 6, 5.5, 270, 360, 8), [3, -2.6], [LIFT.b, -2.6], [LIFT.b, 3], [3, 3], ...arc(-3, 4.6, 6, 5.5, 0, 90, 8), ...line([-3, 10.1], [-23, 10.1])],
  [...arc(26.8, 7.9, 2.2, 2.2, 90, 0), ...line([29, 7.9], [29, -7.9]), ...arc(26.8, -7.9, 2.2, 2.2, 0, -90), ...line([26.8, -10.1], [24, -10.1]), ...arc(24, 0, 6.4, 10.1, 270, 90, 16), ...line([24, 10.1], [26.8, 10.1])],
];
// Normalna każdego punktu krawędzi, skierowana w stronę posadzki antresoli.
export const deckSide = (r, open) => r.map((_, i) => { const n = r.length, p = open ? r[Math.max(0, i - 1)] : r[(i + n - 1) % n], q = open ? r[Math.min(n - 1, i + 1)] : r[(i + 1) % n], du = q[0] - p[0], dv = q[1] - p[1], L = Math.hypot(du, dv) || 1; return [dv / L, -du / L]; });
export const EDGES = [{ r: RIMS[0].slice().reverse(), open: true }, { r: RIMS[1], open: true }, { r: HOLES[0] }, { r: HOLES[1] }].map((e) => {
  // Punkt kontrolny: krok w stronę normalnej musi trafić na posadzkę, inaczej odwracamy kierunek.
  const n = deckSide(e.r, e.open), i = Math.floor(e.r.length / 3), [u, v] = e.r[i]; return onDeckPlan(u + n[i][0] * 0.4, v + n[i][1] * 0.4) ? { ...e, n } : { ...e, n: n.map(([a, b]) => [-a, -b]) };
});
function within(u, v, r) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > v !== r[j][1] > v && u < ((r[j][0] - r[i][0]) * (v - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; }
function onDeckPlan(u, v) { return u > U0 && u < U1 && Math.abs(v) < V1 && !RIMS.some((r) => within(u, v, r)) && !HOLES.some((r) => within(u, v, r)); }
export const deckPlan = (d = 0) => { const at = (e) => e.r.map(([u, v], i) => [u + e.n[i][0] * d, v + e.n[i][1] * d]), [n, s] = EDGES.map(at), up = (r) => (r[0][0] < r.at(-1)[0] ? r : r.slice().reverse()); return [[[U0, -V1], ...up(n), [U1, -V1], [U1, V1], ...up(s).reverse(), [U0, V1]], at(EDGES[2]), at(EDGES[3])]; };
// Schody w kształcie L z pokładu wschodniego: bieg przy szybie, spocznik i krótki bieg do hali. mid = wysokość spocznika.
export const STAIRS = [-1, 1].map((s) => ({ s, u0: 20.5, u1: 22.9, u2: 29.4, va: 17.5, vb: 21.1, vc: 23.3, mid: 2 }));
export const liftY = (u) => Math.max(0, Math.min(DECK, ((u - LIFT.a) / (LIFT.b - LIFT.a)) * DECK));
// Zejście do przejścia i na perony: szerokie schody z poręczą pośrodku, po bokach schody ruchome.
export const PIT = { u0: -13.4, u1: -24.9, v: 1.5, w: 12.8, side: 7.75, sw: 1.3 };
export const hallWells = [[PIT.v, PIT.w], [PIT.v - PIT.side, PIT.sw], [PIT.v + PIT.side, PIT.sw]].map(([v, w]) => ({ a: [PIT.u0, v], b: [PIT.u1, v], w, n: 26 }));
export const PITWALLS = [-1, 1].flatMap((s) => [[6.4, 7.05], [8.45, 9.1]].map(([a, b]) => [PIT.u1, PIT.u0 + 0.7, PIT.v + Math.min(a * s, b * s), PIT.v + Math.max(a * s, b * s)])); // białe murki
export const PYLONS = [[-11, -9.6, 1], [-11.2, 12.6, -1], [13.6, -15.2, -1], [2, 15.4, 1]]; // białe słupki z ekranem odjazdów; trzecia liczba: ekran na wschód albo zachód
// Kolejka przed kasami: słupki z pomarańczową taśmą równolegle do okienek.
export const QUEUES = [{ u: 25.1, v0: -9.6, v1: 11 }, { u: 23.5, v0: -9.6, v1: 7.6 }];
export const SEATS = [[-1.2, -18.2], [3, -18.2], [-1.2, 18.2], [3, 18.2]]; // ławki

const strip = (a, b, w) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nu = (-(b[1] - a[1]) / L) * (w / 2), nv = ((b[0] - a[0]) / L) * (w / 2); return [[a[0] - nu, a[1] - nv], [b[0] - nu, b[1] - nv], [b[0] + nu, b[1] + nv], [a[0] + nu, a[1] + nv]]; };
const rect = (u0, u1, v0, v1) => [[u0, Math.min(v0, v1)], [u1, Math.min(v0, v1)], [u1, Math.max(v0, v1)], [u0, Math.max(v0, v1)]];
const ring = (r) => r.map(([u, v]) => toWorld(u, v));
export function hallSolids() {
  const out = [], add = (r, y0, y1, id = 'hala dworca') => out.push({ id, rings: [ring(r)], y0, y1 });
  for (const s of [-1, 1]) add(rect(U0, U1, s * V1 - 0.1, s * V1 + 0.1), GLASS0, 14.2); // szklana ściana nad lokalami i nad wejściami
  out.push({ id: 'antresola', rings: deckPlan().map(ring), y0: UNDER, y1: DECK });
  for (const e of EDGES) for (const [p, q] of rails(e)) add(strip(p, q, 0.1), DECK, RAIL, 'balustrada');
  add(rect(CORE.u - 0.25, CORE.u, CORE.v0, CORE.v1), GLASS0, UNDER); add(rect(KASY.u, KASY.u + 0.6, KASY.v0, KASY.v1), GLASS0, UNDER);
  for (const d of DOORS) { // wiatrołapy: szyby po bokach i na wprost, środek otwarty
    const v0 = 23.6 * d.s, v1 = 26.3 * d.s, m = 0.06;
    for (const k of [-1, 1]) { add(rect(d.u + k * d.w - m, d.u + k * d.w + m, v0, v1), 0, 3); add(rect(Math.min(d.u + k * d.open, d.u + k * d.w), Math.max(d.u + k * d.open, d.u + k * d.w), v1 - m, v1 + m), 0, 3); }
    add(rect(d.u - d.w, d.u + d.w, v1, V1 * d.s), 3, 3.25);
  }
  const slope = (r, y1, y, id, y0 = 0) => out.push({ id, rings: [ring(r)], y0, y1, stairs: id !== 'balustrada' && y1 !== RAIL, ramp: (x, z) => y(...toLocal(x, z)) });
  for (const [v0, v1] of LIFT.lanes) slope(rect(LIFT.a, LIFT.b, v0, v1), DECK, liftY, 'schody ruchome');
  for (const v of [LIFT.lanes[0][0] - 0.12, (LIFT.lanes[0][1] + LIFT.lanes[1][0]) / 2, (LIFT.lanes[1][1] + LIFT.lanes[2][0]) / 2, LIFT.lanes[2][1] + 0.12]) { slope(rect(LIFT.a - 1.4, LIFT.b, v - 0.1, v + 0.1), RAIL, (u) => liftY(u) + 1, 'schody ruchome'); add(rect(LIFT.b, LIFT.b + 1.4, v - 0.1, v + 0.1), DECK, RAIL, 'schody ruchome'); }
  for (const t of STAIRS) {
    const low = (u, v) => Math.max(0, Math.min(t.mid, ((Math.abs(v) - t.va) / (t.vb - t.va)) * t.mid)), high = (u) => Math.max(t.mid, Math.min(DECK, t.mid + ((u - t.u1) / (t.u2 - t.u1)) * (DECK - t.mid))), s = t.s;
    slope(rect(t.u0, t.u1, t.va * s, t.vb * s), t.mid, low, 'schody hali'); add(rect(t.u0, t.u1, t.vb * s, t.vc * s), 0, t.mid, 'schody hali'); slope(rect(t.u1, t.u2, t.vb * s, t.vc * s), DECK, high, 'schody hali');
    for (const u of [t.u0, t.u1]) slope(rect(u - 0.05, u + 0.05, t.va * s, t.vb * s), t.mid + 1.05, (a, v) => low(a, v) + 1.05, 'balustrada'); slope(rect(t.u1, t.u2, (t.vb - 0.05) * s, (t.vb + 0.05) * s), RAIL, (u) => high(u) + 1.05, 'balustrada'); add(rect(t.u0 - 0.05, t.u0 + 0.05, t.vb * s, t.vc * s), t.mid, t.mid + 1.05, 'balustrada'); add(rect(t.u0, t.u2, t.vc * s, (t.vc + 0.15) * s), 0, RAIL, 'balustrada');
  }
  for (const t of TRUNKS) { const disc = (r, n = 14) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [t.u + Math.cos(a) * r, t.v + Math.sin(a) * r]; }); add(disc(t.desk), 0, 1.12, 'lada'); add(disc(t.r), 1.1, UNDER, 'trzon'); if (t.v) add(disc(0.9, 8), DECK, 10, 'światła hali'); }
  for (const w of PITWALLS) add(rect(...w), 0, 1.02, 'murek'); for (const [u, v] of PYLONS) add(rect(u - 0.18, u + 0.18, v - 0.55, v + 0.55), 0, 2.3, 'ekran');
  for (const q of QUEUES) add(rect(q.u - 0.05, q.u + 0.05, q.v0, q.v1), 0, 1, 'taśma kolejki');
  return out;
}
// Odcinki balustrady: bez wylotu schodów ruchomych i schodów L.
export function rails({ r, open }) {
  const out = []; for (let i = 0; i < r.length - (open ? 1 : 0); i++) { const a = r[i], b = r[(i + 1) % r.length], u = (a[0] + b[0]) / 2, v = Math.abs((a[1] + b[1]) / 2); if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-3 || (Math.abs(u - LIFT.b) < 0.01 && v < 2) || (Math.abs(u - 29.4) < 0.01 && v > 21.1 && v < 23.3)) continue; out.push([a, b, i]); } return out;
}

// Zmiany w danych miasta: kolizje hali, zejścia na perony zamiast ulicznych wiat, ławki, taksówki na postoju.
export function furnishDworzec(city) {
  const [cx, cz] = [HALL.x, HALL.z], b = city.bounds; if (!b || cx < b.minX || cx > b.maxX || cz < b.minZ || cz > b.maxZ) return;
  (city.solids ??= []).push(...hallSolids());
  const T = city.tileSize, tiles = Object.values(city.tiles), at = (x, z) => city.tiles[`${Math.floor(x / T)},${Math.floor(z / T)}`], inside = (u, v, m = 0) => u > U0 - m && u < U1 + m && Math.abs(v) < V1 + m;
  for (const t of tiles) {
    const props = []; for (let i = 0; i < (t.props?.length ?? 0); i += 5) { const [u, v] = toLocal(t.props[i + 1] / 100, t.props[i + 2] / 100); if (!inside(u, v)) props.push(...t.props.slice(i, i + 5)); } t.props = props;
    // Krótkie odcinki z OSM to schody ruchome na poziom niższy: bez nich piesi nie wchodzą w ladę informacji.
    t.paths = t.paths.filter((p) => { const q = p.p, n = q.length, a = toLocal(q[0] / 100, q[1] / 100), z = toLocal(q[n - 2] / 100, q[n - 1] / 100); return !(inside(...a) && inside(...z) && n <= 6 && Math.abs(a[1] - z[1]) < 1 && Math.abs(a[1]) < 11); });
  }
  if (!WELLS.some((w) => w.hall)) for (const w of hallWells) { const a = toWorld(...w.a), e = toWorld(...w.b), L = Math.hypot(e[0] - a[0], e[1] - a[1]); WELLS.push({ a, b: e, w: w.w, n: w.n, L, ux: (e[0] - a[0]) / L, uz: (e[1] - a[1]) / L, hall: true }); }
  for (const [u, v] of SEATS) { const [x, z] = toWorld(u, v); at(x, z)?.props.push(PROP.BENCH, Math.round(x * 100), Math.round(z * 100), Math.round((A + (v > 0 ? Math.PI : 0)) * 1000), 200); }
  for (const [u, v] of [[-6, 18.4], [14, -18.6], [6.6, 18.4], [14, 18.6]]) { const [x, z] = toWorld(u, v); at(x, z)?.props.push(PROP.BIN, Math.round(x * 100), Math.round(z * 100), Math.round(A * 1000), 42); }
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
