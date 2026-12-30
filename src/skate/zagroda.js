// Skatepark Zagroda (Taras PSW) w parku Świętokrzyskim, na północ od Pałacu. Położenie z OSM (way 928938690).
import { zamek } from '../obszar.js';
// Jeden opis dla fizyki, kolizji i rysowania (landmarks/decor/zagroda.js). Bez three.js: używa go też tester.
// Osie lokalne: u na wschód wzdłuż placu, v na południe ku Pałacowi.
export const FRAME = { x: 127, z: -258, angle: -18.6 };
const A = (FRAME.angle * Math.PI) / 180, C = Math.cos(A), S = Math.sin(A);
export const toWorld = (u, v) => [FRAME.x + u * C - v * S, FRAME.z + u * S + v * C];
export const toLocal = (x, z) => [(x - FRAME.x) * C + (z - FRAME.z) * S, -(x - FRAME.x) * S + (z - FRAME.z) * C];

// Wymiary z rzutu architektów (0,48 m na piksel, skala z długości tarasu 79,3 m) i ze zdjęć: docs/referencje-zagroda.md.
export const TERRACE = { u0: -40.6, u1: 38.7, v0: -10.1, v1: 8.4 };
export const OUTLINE = [[-40.6, -10.1], [38.7, -10.1], [38.7, 8.4], [-40.6, 8.4]].map(([u, v]) => toWorld(u, v)).reverse();
export const SLAB = { u0: -36.6, u1: -9.1, v0: -8.2, v1: -1.5 }; // gładki beton; reszta to deski z modrzewia

// Dwie rampy naprzeciw siebie: od wschodu łukowy quarter, od zachodu prosty bank z poręczą na szczycie.
const QH = 1.1, QR = 2.19, QT = -11.2, QD = -9.3, BH = 0.95, BD = -36.25, BT = -34.25;
export const RAMPS = [
  { id: 'quarter', coping: true, u0: QT, u1: SLAB.u1, v0: SLAB.v0, v1: SLAB.v1, top: QH, lip: QD, back: 1, cuts: [...Array.from({ length: 13 }, (_, i) => QT + ((QD - QT) * i) / 12), SLAB.u1], profile: (u) => (u >= QD ? QH : u <= QT ? 0 : QR - Math.sqrt(QR * QR - (u - QT) ** 2)) },
  { id: 'bank', u0: SLAB.u0, u1: BT, v0: SLAB.v0, v1: SLAB.v1, top: BH, lip: BD, back: -1, cuts: [SLAB.u0, BD, BT], profile: (u) => (u <= BD ? BH : u >= BT ? 0 : (BH * (BT - u)) / (BT - BD)) },
];
export const RAIL = { u: -36.45, v0: -5.95, v1: -3.8, y0: BH, y1: BH + 0.38 };
// Niskie betonowe pady i siedziska z belek: u0, u1, v0, v1, wysokość. Dłuższe krawędzie nadają się do ślizgu.
export const PADS = [[-22.5, -18.4, -4.3, -3.1, 0.3], [-26.6, -20.5, -5.95, -4.75, 0.3]];
export const BENCHES = [[-37.1, -17.8, 1.95, 2.7, 0.45], [6.1, 13.7, -9.85, -9.15, 0.45], [24.15, 24.65, -7.1, -4.1, 0.4], [24.45, 24.95, -1.6, 1.6, 0.4]];
export const DOMES = [[20, -1, 1.35, 3], [14.2, -5.5, 1.2, 2.6], [14.3, 2.1, 0.58, 2.1]]; // u, v, promień kopuły, promień szarego kręgu
export const PITS = [[-0.9, 2, 3.8], [8, -1.1, 2.75], [2.9, -5.5, 2.7]];
export const PIT_DEPTH = 0.4;
export const CANOPY = { u: -12.4, v: 4.8, r: 3.4, h: 2.75, posts: 5 };
export const PERGOLA = { v0: 6.6, v1: 8.3, h: 2.6, bays: 21 };
export const FENCE = { v: 8.3, h: 2.6, spans: [[-40.6, 38.7]] };
export const MAT = { u0: 5, u1: 19.8, v0: 5, v1: 8.2 }; // szary pas toru sprawnościowego przy ogrodzeniu
export const PAVILION = { main: [30, 37.6, -10.1, 6.4], front: [24.8, 30.3, -7.7, 3.7] };
export const KIOSK = [27.9, 34.7, -19.4, -12.6, 3];
export const LAMPS = []; // na tarasie nie ma latarni
export const START = { u: -33.6, v: -7.1 };

const rect = (u0, u1, v0, v1) => [toWorld(u0, v0), toWorld(u1, v0), toWorld(u1, v1), toWorld(u0, v1)];
const disc = (u, v, r, n) => Array.from({ length: n }, (_, i) => toWorld(u + Math.cos((i / n) * 6.2832) * r, v + Math.sin((i / n) * 6.2832) * r));

export function zagrodaSolids() {
  const box = (u0, u1, v0, v1, y1, y0 = 0) => ({ id: 'zagroda', rings: [rect(u0, u1, v0, v1)], y0, y1 }), P = CANOPY, L = RAIL;
  const post = (u, v, h) => box(u - 0.07, u + 0.07, v - 0.07, v + 0.07, h);
  return [
    ...RAMPS.map((r) => ({ id: 'rampa', coping: r.coping, rings: [rect(r.u0, r.u1, r.v0, r.v1)], y0: 0, y1: r.top, ramp: (x, z) => r.profile(Math.min(r.u1, Math.max(r.u0, toLocal(x, z)[0]))) })),
    // Zagłębienia: dno poniżej tarasu i pierścień, którego wewnętrzna krawędź jest ścianką.
    ...PITS.flatMap(([u, v, r]) => [{ id: 'niecka', pit: PIT_DEPTH, rings: [disc(u, v, r, 32)], y0: -PIT_DEPTH, y1: -PIT_DEPTH }, { id: 'zagroda', rings: [disc(u, v, r + 0.5, 32), disc(u, v, r, 32).reverse()], y0: -PIT_DEPTH, y1: 0 }]),
    box(L.u - 0.04, L.u + 0.04, L.v0, L.v1, L.y1, L.y1 - 0.08),
    ...PADS.map((p) => box(...p)), ...BENCHES.map((p) => box(...p)),
    ...DOMES.map(([u, v, r]) => ({ id: 'zagroda', rings: [disc(u, v, r * 0.94, 18)], y0: 0, y1: r * 0.72 })),
    ...FENCE.spans.map(([a, b]) => box(a, b, FENCE.v - 0.1, FENCE.v + 0.1, FENCE.h)),
    ...Array.from({ length: PERGOLA.bays + 1 }, (_, i) => post(TERRACE.u0 + 0.1 + ((TERRACE.u1 - TERRACE.u0 - 0.2) * i) / PERGOLA.bays, PERGOLA.v0, PERGOLA.h)),
    ...Array.from({ length: P.posts }, (_, i) => { const t = (i / P.posts) * 6.2832 + 0.4; return post(P.u + Math.cos(t) * (P.r - 0.75), P.v + Math.sin(t) * (P.r - 0.75), P.h); }),
    box(P.u - 0.45, P.u + 0.45, P.v - 0.45, P.v + 0.45, 0.75),
    box(...PAVILION.main, 4.4), box(...PAVILION.front, 3.6), box(...KIOSK),
  ];
}
export function zagrodaEdges() {
  const edge = (u0, v0, u1, v1, y, rail = false) => { const [ax, az] = toWorld(u0, v0), [bx, bz] = toWorld(u1, v1); return { ax, az, bx, bz, y, rail }; }, Q = RAMPS[0];
  return [
    ...[...PADS, ...BENCHES].flatMap(([u0, u1, v0, v1, h]) => (u1 - u0 > v1 - v0 ? [edge(u0, v0, u1, v0, h), edge(u0, v1, u1, v1, h)] : [edge(u0, v0, u0, v1, h), edge(u1, v0, u1, v1, h)])),
    { ...edge(Q.lip, Q.v0, Q.lip, Q.v1, Q.top), coping: true, dol: [-C * Q.back, -S * Q.back] }, // rurka quartera; dol = kierunek w dół rampy
    edge(RAIL.u, RAIL.v0, RAIL.u, RAIL.v1, RAIL.y1, true),
  ];
}
// Skatepark należy do miasta tylko wtedy, gdy mieści się w pobranym obszarze.
export const hasZagroda = (b) => !zamek && FRAME.x - 45 > b.minX && FRAME.x + 45 < b.maxX && FRAME.z - 30 > b.minZ && FRAME.z + 30 < b.maxZ;
