// Skatepark Zagroda (Taras PSW) w parku Świętokrzyskim, na północ od Pałacu. Obrys z OSM (way 928938690), układ przeszkód ze zdjęć.
// Jeden opis dla fizyki, kolizji i rysowania (landmarks/decor/zagroda.js). Bez three.js: używa go też tester.
// Osie lokalne: u na wschód wzdłuż placu, v na południe ku Pałacowi.
export const FRAME = { x: 127, z: -258, angle: -18.6 };
const A = (FRAME.angle * Math.PI) / 180, C = Math.cos(A), S = Math.sin(A);
export const toWorld = (u, v) => [FRAME.x + u * C - v * S, FRAME.z + u * S + v * C];
export const toLocal = (x, z) => [(x - FRAME.x) * C + (z - FRAME.z) * S, -(x - FRAME.x) * S + (z - FRAME.z) * C];

export const OUTLINE = [[86.5, -251.3], [91.2, -237.1], [103.1, -241.1], [147.5, -256.1], [166.3, -262.4], [165.7, -264.1], [164.2, -264.4], [159.2, -279.5], [149, -276.1], [88.1, -255.1]];
export const SLAB = { u0: -39.6, u1: 3.4, v0: -10, v1: 0.6 }; // gładki beton; reszta to deski z modrzewia

const quarterRun = (R, H) => Math.sqrt(R * R - (R - H) ** 2);
const QR = 2.5, QH = 1.15, QX = -37.6, QE = QX + quarterRun(QR, QH);
// Rampy: prostokąt i profil wysokości wzdłuż u.
export const RAMPS = [
  { id: 'quarter', u0: -39.4, u1: QE, v0: -9.4, v1: -0.4, top: QH, flat: [-39.4, QX], profile: (u) => (u <= QX ? QH : u >= QE ? 0 : QR - Math.sqrt(QR * QR - (QE - u) ** 2)), steps: 12 },
  { id: 'funbox', u0: -3.9, u1: 1.1, v0: -8.6, v1: -3, top: 0.8, flat: [-2.3, -0.5], profile: (u) => (u < -2.3 ? Math.max(0, (u + 3.9) / 1.6) * 0.8 : u < -0.5 ? 0.8 : Math.max(0, (1.1 - u) / 1.6) * 0.8), steps: 3 },
];
// Niskie betonowe pady i drewniane siedziska: u0, u1, v0, v1, wysokość. Dłuższe krawędzie nadają się do ślizgu.
export const PADS = [[-27, -21.5, -5.9, -4.7, 0.3], [-18.5, -13, -5.9, -4.7, 0.3]];
export const BENCHES = [[-30, -14, 2.4, 3.2, 0.46], [-6, 9, 7.1, 7.9, 0.46], [30.2, 30.8, -5.5, 0, 0.42]];
export const DOMES = [[24.6, -6.2, 1.05], [27.4, -2.6, 1.15], [22.6, -1.6, 0.55]];
export const PITS = [[8.6, -5.6, 3.3], [16.6, -5.2, 3], [11.6, 2.4, 2.3]];
export const CANOPY = { u: 21.5, v: 4, r: 4.6, h: 3.1, posts: 7 };
export const PAVILION = { u0: 31, u1: 37.4, v0: -7, v1: 1.6 };
export const TABLES = [[-10.5, 5.2], [31.5, 5.6]];
export const FENCE = { v: 8.35, h: 2.4, spans: [[-23.8, 13], [16.2, 38.2]] };
export const LAMPS = [[-30, 1.6], [-9, 1.6], [6, 0.8], [27, -9.2]];
export const START = { u: -31.8, v: -4.15 };

const rect = (u0, u1, v0, v1) => [toWorld(u0, v0), toWorld(u1, v0), toWorld(u1, v1), toWorld(u0, v1)];
const disc = (u, v, r, n) => Array.from({ length: n }, (_, i) => toWorld(u + Math.cos((i / n) * 6.2832) * r, v + Math.sin((i / n) * 6.2832) * r));

export function zagrodaSolids() {
  const box = (u0, u1, v0, v1, y1, y0 = 0) => ({ id: 'zagroda', rings: [rect(u0, u1, v0, v1)], y0, y1 }), P = CANOPY;
  return [
    ...RAMPS.map((r) => ({ id: 'rampa', rings: [rect(r.u0, r.u1, r.v0, r.v1)], y0: 0, y1: r.top, ramp: (x, z) => r.profile(Math.min(r.u1, Math.max(r.u0, toLocal(x, z)[0]))) })),
    ...PADS.map((p) => box(...p)), ...BENCHES.map((p) => box(...p)),
    ...DOMES.map(([u, v, r]) => ({ id: 'zagroda', rings: [disc(u, v, r * 0.92, 14)], y0: 0, y1: r * 0.8 })),
    ...TABLES.map(([u, v]) => box(u - 1.37, u + 1.37, v - 0.76, v + 0.76, 0.76)),
    ...FENCE.spans.map(([a, b]) => box(a, b, FENCE.v - 0.16, FENCE.v + 0.16, FENCE.h)),
    ...Array.from({ length: P.posts }, (_, i) => { const t = (i / P.posts) * 6.2832, u = P.u + Math.cos(t) * (P.r - 0.5), v = P.v + Math.sin(t) * (P.r - 0.5); return box(u - 0.08, u + 0.08, v - 0.08, v + 0.08, P.h); }),
    box(PAVILION.u0, PAVILION.u1, PAVILION.v0, PAVILION.v1, 3.6),
  ];
}
export function zagrodaEdges() {
  const edge = (u0, v0, u1, v1, y) => { const [ax, az] = toWorld(u0, v0), [bx, bz] = toWorld(u1, v1); return { ax, az, bx, bz, y, rail: false }; };
  return [...PADS, ...BENCHES].flatMap(([u0, u1, v0, v1, h]) => (u1 - u0 > v1 - v0 ? [edge(u0, v0, u1, v0, h), edge(u0, v1, u1, v1, h)] : [edge(u0, v0, u0, v1, h), edge(u1, v0, u1, v1, h)]));
}
// Skatepark należy do miasta tylko wtedy, gdy mieści się w pobranym obszarze.
export const hasZagroda = (b) => FRAME.x - 45 > b.minX && FRAME.x + 45 < b.maxX && FRAME.z - 30 > b.minZ && FRAME.z + 30 < b.maxZ;
