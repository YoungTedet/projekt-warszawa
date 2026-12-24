import * as THREE from 'three';
import { SolidBuilder } from './far-mesh.js';

// Obiekty dalekiego tła, których nie da się złożyć z samych obrysów OSM: mosty przez Wisłę, Stadion Narodowy, wieża Zamku.
// Osie mostów i środki brył pochodzą z OSM; wysokości i podziały są przybliżone. Teren jest płaski, więc przyczółki to rampy.
const c = (h) => new THREE.Color(h), STONE = c('#b9ae9a'), STEEL = c('#8d969c'), DECK = c('#727170'), CONC = c('#a9a59c'), WHITE = c('#e6e5e0');
const LAMP = 6, GLOW = 7; // style aWall: ciepłe światło nocą, podświetlenie własną barwą

const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const frame = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { L, d, at: (u, v) => [a[0] + d[0] * u - d[1] * v, a[1] + d[1] * u + d[0] * v] }; };
const box = (mb, F, u0, u1, v0, v1, y0, y1, col, roof = col, style = 4) => mb.prism([F.at(u0, v0), F.at(u1, v0), F.at(u1, v1), F.at(u0, v1)], y0, y1, col, roof, style);

// Pomost z rampami na końcach; lampy co 40 m po obu stronach.
function deck(mb, a, b, { w, h, thick = 1.6, ramp = [90, 90], col = CONC, lamps = true, top = DECK }) {
  const F = frame(a, b), H = (u) => h * Math.min(1, ramp[0] ? Math.max(0.02, (u + ramp[0]) / ramp[0]) : 1, ramp[1] ? Math.max(0.02, (F.L + ramp[1] - u) / ramp[1]) : 1);
  const cuts = [-ramp[0], 0, F.L, F.L + ramp[1]].filter((u, i, l) => !i || u - l[i - 1] > 0.1);
  for (let k = 1; k < cuts.length; k++) {
    const [u0, u1] = [cuts[k - 1], cuts[k]], [y0, y1] = [H(u0), H(u1)], P = (u, v, y) => { const p = F.at(u, v); return [p[0], y, p[1]]; };
    const quad = (A, B, C, D, n, m) => { const i = [A, B, C, D].map((p) => mb.vert(...p, ...n, m)); mb.tri(i[0], i[1], i[2]); mb.tri(i[0], i[2], i[3]); };
    const s = w / 2, N = [-F.d[1], 0, F.d[0]], low = (y) => (u0 < 0 || u1 > F.L ? 0 : y - thick);
    quad(P(u0, -s, y0), P(u0, s, y0), P(u1, s, y1), P(u1, -s, y1), [0, 1, 0], top);
    quad(P(u0, s, low(y0)), P(u1, s, low(y1)), P(u1, s, y1), P(u0, s, y0), N, col);
    quad(P(u0, -s, low(y0)), P(u0, -s, y0), P(u1, -s, y1), P(u1, -s, low(y1)), N.map((v) => -v), col);
    if (low(1)) quad(P(u0, -s, y0 - thick), P(u1, -s, y1 - thick), P(u1, s, y1 - thick), P(u0, s, y0 - thick), [0, -1, 0], col);
  }
  if (lamps) for (let u = 10; u < F.L; u += 38) for (const s of [-1, 1]) { const p = F.at(u, s * (w / 2 - 0.4)); mb.beam([p[0], h, p[1]], [p[0], h + 7, p[1]], 0.25, STEEL); mb.beam([p[0], h + 7, p[1]], [p[0], h + 7.7, p[1]], 0.9, WHITE, LAMP); }
  return F;
}
const piers = (mb, F, list, w, h, col = STONE, t = 4) => { for (const u of list) box(mb, F, u - t / 2, u + t / 2, -w / 2, w / 2, 0, h, col); };

const BRIDGES = [
  [1935, -1128, (mb) => { // Świętokrzyski: podwieszony, pylon w kształcie wąskiego A po praskiej stronie
    const F = deck(mb, [1731, -982], [2140, -1273], { w: 28, h: 9, ramp: [70, 80], col: c('#c9ccce') }), m = F.L * 0.665, top = 87;
    for (const s of [-1, 1]) { const a = F.at(m, s * 17), b = F.at(m, s * 2.2), e = F.at(m, s * 1.6); mb.beam([a[0], 0, a[1]], [b[0], 54, b[1]], 4.2, WHITE); mb.beam([b[0], 53, b[1]], [e[0], top, e[1]], 3.4, WHITE); }
    box(mb, F, m - 1.4, m + 1.4, -14, 14, 6, 8.4, WHITE);
    for (const s of [-1, 1]) for (let k = 0; k < 12; k++) { const y = 56 + k * 2.5, u = 16 + k * 13; for (const dir of [-1, 1]) { const reach = dir < 0 ? u : u * 0.86; if (m + dir * reach < 4 || m + dir * reach > F.L - 2) continue; const p = F.at(m, s * 1.9), q = F.at(m + dir * reach, s * 13.4); mb.beam([p[0], y, p[1]], [q[0], 9, q[1]], 0.34, WHITE); } }
    piers(mb, F, [F.L * 0.12, F.L * 0.29, F.L * 0.86], 22, 7.5, CONC, 3);
  }],
  [2060, -350, (mb) => { // Poniatowskiego: osiem stalowych łuków, kamienne baszty na przyczółku i długi wiadukt od Alej
    const A = [2153, -380], B = [2642, -545], F = deck(mb, A, B, { w: 21, h: 11, ramp: [0, 170], col: c('#7f8c86') }), n = 8, S = F.L / n;
    for (let k = 0; k <= n; k++) box(mb, F, k * S - 3, k * S + 3, -13, 13, 0, 8, STONE);
    for (let k = 0; k < n; k++) for (const s of [-1, 1]) for (let j = 0; j < 8; j++) { const y = (t) => 2.5 + 6.2 * Math.sin(Math.PI * t), p = F.at((k + j / 8) * S, s * 9.6), q = F.at((k + (j + 1) / 8) * S, s * 9.6); mb.beam([p[0], y(j / 8), p[1]], [q[0], y((j + 1) / 8), q[1]], 1, c('#6d7f78')); if (j) mb.beam([p[0], y(j / 8), p[1]], [p[0], 9.6, p[1]], 0.5, c('#6d7f78')); }
    const V = deck(mb, [1416, -134], [2085, -358], { w: 21, h: 11, ramp: [90, 0], col: STONE }); for (let u = 8; u < V.L; u += 17) box(mb, V, u - 2.2, u + 2.2, -10, 10, 0, 9.4, STONE);
    deck(mb, [2085, -358], A, { w: 21, h: 11, ramp: [0, 0], col: STONE, lamps: false }); box(mb, frame([2085, -358], A), 0, 68, -10, 10, 0, 9.4, STONE);
    for (const [u, v] of [[-8, -15], [-8, 15], [-44, -15], [-44, 15]]) { const r = [F.at(u - 5, v - 5), F.at(u + 5, v - 5), F.at(u + 5, v + 5), F.at(u - 5, v + 5)]; mb.prism(r, 0, 21, STONE, STONE, 2, 3.3, 4); mb.taper(r, [[1.12, 21], [0.55, 26], [0, 31]], c('#8a4a3a')); }
  }],
  [2184, -812, (mb) => { // Średnicowy: kolejowa kratownica z jazdą dołem
    const F = deck(mb, [1972, -640], [2396, -987], { w: 17, h: 9, ramp: [160, 200], col: c('#5f6b66'), lamps: false, top: c('#6f6a63') }), col = c('#5d6f69'), n = 40, S = F.L / n;
    for (const v of [-8.4, 0, 8.4]) { const p = (u, y) => { const q = F.at(u, v); return [q[0], y, q[1]]; }; mb.beam(p(0, 17), p(F.L, 17), 0.9, col); mb.beam(p(0, 9.4), p(F.L, 9.4), 0.9, col); for (let k = 0; k < n; k++) mb.beam(p(k * S, k % 2 ? 17 : 9.4), p((k + 1) * S, k % 2 ? 9.4 : 17), 0.55, col); }
    piers(mb, F, [0, 1, 2, 3, 4, 5].map((k) => (k * F.L) / 5), 19, 7.4, STONE, 5);
  }],
  [1090, -1945, (mb) => { const F = deck(mb, [880, -1797], [1300, -2092], { w: 22, h: 9, thick: 2.6, ramp: [60, 130], col: c('#7c8a86') }); piers(mb, F, [0, 0.21, 0.41, 0.6, 0.8, 1].map((t) => t * F.L), 22, 6.4, STONE, 4.5); }], // Śląsko-Dąbrowski
  [2925, 725, (mb) => { const F = deck(mb, [2560, 846], [3290, 604], { w: 30, h: 8, thick: 2.6, ramp: [60, 60] }); piers(mb, F, [0.12, 0.26, 0.40, 0.54, 0.68, 0.82].map((t) => t * F.L), 26, 5.4, CONC, 3); }], // Łazienkowski
  [285, -3250, (mb) => { // Gdański: dwa poziomy między kratownicami, obok most kolejowy
    const F = deck(mb, [57, -3133], [535, -3366], { w: 17, h: 14, ramp: [130, 130], col: c('#66756f') }), n = 44, S = F.L / n, col = c('#66756f');
    for (const v of [-8.6, 8.6]) { const p = (u, y) => { const q = F.at(u, v); return [q[0], y, q[1]]; }; mb.beam(p(0, 7), p(F.L, 7), 0.9, col); for (let k = 0; k < n; k++) mb.beam(p(k * S, k % 2 ? 13 : 7), p((k + 1) * S, k % 2 ? 7 : 13), 0.55, col); }
    piers(mb, F, [0, 0.17, 0.33, 0.5, 0.67, 0.83, 1].map((t) => t * F.L), 17, 6.4, STONE, 4);
    const K = deck(mb, [42, -3166], [495, -3387], { w: 10, h: 9, ramp: [120, 120], col: STEEL, lamps: false, top: c('#6f6a63') }); piers(mb, K, [0, 0.25, 0.5, 0.75, 1].map((t) => t * K.L), 10, 7, STONE, 4);
  }],
  [1385, -1676, (mb) => { // Kładka Magdaleny Abakanowicz: cienki, łamany pomost
    const P = [[1240, -1543], [1300, -1588], [1438, -1733], [1531, -1809]]; for (let k = 1; k < P.length; k++) deck(mb, P[k - 1], P[k], { w: 7.5, h: 8, thick: 1.8, ramp: [k === 1 ? 40 : 0, k === 3 ? 40 : 0], col: c('#5e4536'), top: c('#8f8a80'), lamps: false });
    for (const [a, b] of [[1300, -1588], [1392, -1684], [1470, -1759]].map((p) => [[p[0] - 2, p[1] - 2], [p[0] + 2, p[1] + 2]])) mb.prism([[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]], 0, 6.4, c('#5e4536'));
  }],
];

function stadium(mb) {
  const X = 2708, Z = -854, tilt = -0.32, n = 72, RED = c('#c02a26'), SILVER = c('#c9c6c2'), ROOF = c('#dcdad4');
  const ring = (a, b) => Array.from({ length: n }, (_, k) => { const t = (k / n) * Math.PI * 2, u = Math.cos(t) * a, v = Math.sin(t) * b; return [X + u * Math.cos(tilt) - v * Math.sin(tilt), Z + u * Math.sin(tilt) + v * Math.cos(tilt)]; });
  mb.prism(ring(146, 158), 0, 9, c('#a3a09a'), c('#8f8c86'), 3, 6, 4.5); // cokół z promenadą
  // Kosz: biało-czerwone panele z siatki, u góry szerszy niż u dołu.
  const L = [[9, 116, 131], [20, 120, 135.5], [32, 124.5, 140], [43, 127, 143]].map(([y, a, b]) => [y, ring(a, b)]);
  for (let j = 1; j < L.length; j++) for (let k = 0; k < n; k++) {
    const [y0, A] = L[j - 1], [y1, B] = L[j], q = (k + 1) % n, h = Math.sin(k * 12.9898 + j * 37.7) * 43758.5, r = h - Math.floor(h), wave = Math.sin((k / n) * 6.283 * 2 + 0.6) * 0.22;
    const col = r + wave > 0.42 ? RED : r > 0.2 ? c('#e4e1dc') : SILVER, d = [A[q][0] - A[k][0], A[q][1] - A[k][1]], l = Math.hypot(...d), N = [d[1] / l, -0.35, -d[0] / l];
    const i = [[A[k], y0], [B[k], y1], [B[q], y1], [A[q], y0]].map(([p, y]) => mb.vert(p[0], y, p[1], ...N, col, 0, 0, GLOW)); mb.tri(i[0], i[1], i[2]); mb.tri(i[0], i[2], i[3]);
  }
  // Dach: membrana opadająca ku środkowi, przeszklony pas i rozpięty nad murawą namiot.
  const M = [[43, 127, 143, ROOF], [40, 84, 98, ROOF], [38, 62, 75, c('#8fa0a8')], [43, 30, 37, WHITE], [47, 3, 3, WHITE]].map(([y, a, b, col]) => [y, ring(a, b), col]);
  for (let j = 1; j < M.length; j++) for (let k = 0; k < n; k++) { const [y0, A] = M[j - 1], [y1, B, col] = M[j], q = (k + 1) % n, i = [[A[k], y0], [A[q], y0], [B[q], y1], [B[k], y1]].map(([p, y]) => mb.vert(p[0], y, p[1], 0, 1, 0, k % 6 ? col : SILVER)); mb.tri(i[0], i[2], i[1]); mb.tri(i[0], i[3], i[2]); }
  const foot = ring(133, 149), out = ring(139, 155), edge = ring(84, 98), low = ring(3, 3);
  for (let k = 0; k < n; k += 2) { mb.beam([foot[k][0], 8, foot[k][1]], [out[k][0], 52, out[k][1]], 1.1, WHITE); mb.beam([out[k][0], 52, out[k][1]], [edge[k][0], 41, edge[k][1]], 0.35, STEEL); if (k % 6 === 0) mb.beam([edge[k][0], 41, edge[k][1]], [low[k][0], 70, low[k][1]], 0.35, STEEL); }
  mb.beam([X, 36, Z], [X, 88, Z], 2.6, WHITE); mb.beam([X, 88, Z], [X, 112, Z], 1.2, WHITE);
}

// Wieża Zegarowa Zamku Królewskiego: OSM kończy ją na 19 m, a z hełmem ma ok. 60 m.
function castle(mb) {
  const F = frame([551, -1774], [561, -1774]), wall = c('#cf8d7a'), copper = c('#8fae9c'), r = [F.at(0, -5), F.at(10, -5), F.at(10, 5), F.at(0, 5)], oct = Array.from({ length: 8 }, (_, k) => [556 + Math.cos((k + 0.5) * 0.7854) * 4.4, -1774 + Math.sin((k + 0.5) * 0.7854) * 4.4]);
  mb.prism(r, 0, 36, wall, STONE, 2, 5, 4.5); mb.taper(oct, [[1.45, 36], [1.05, 38], [1, 42], [1.12, 43], [0.75, 46], [0.42, 48], [0.42, 51], [0.5, 52], [0.12, 55], [0, 61]], copper);
  mb.beam([521, 0, -1722], [521, 20, -1722], 1.3, STONE); mb.beam([521, 20, -1722], [521, 23, -1722], 1.6, c('#6f8a78')); // kolumna Zygmunta
}

// Zwraca siatki w układzie SolidBuilder: środek w (x, z), skala UNIT.
export function buildFarLandmarks() {
  const out = [];
  for (const [x, z, make] of [...BRIDGES, [2708, -854, stadium], [556, -1774, castle]]) { const mb = new SolidBuilder(x, z); make(mb); out.push({ geometry: mb.orient().build(), x, z }); }
  return out;
}
