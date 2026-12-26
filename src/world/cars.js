import * as THREE from 'three';
import { MAT, part, merge, block, blob, pipe, Shell, Skin, vehicleMaterial, ramp, pool, glaze, contactPool, flags, firm, FIRMS } from './vehicle.js';
import { carCrew } from '../people/crew.js';
import { sees } from './view.js';
import { SPORT } from './szybkie.js';
import { ready, modelCar } from './nadwozia.js';

// Samochody: osiem typów nadwozi, wspólnych dla aut zaparkowanych i jadących. Taksówka to nie typ, tylko flaga (`taxi`). Zarysy wymyślone, proporcje jak w prawdziwych klasach aut.
// prof: linia boczna [x, y] od dołu tyłu do dołu przodu; plan: połowa szerokości; belt: dolna krawędź okien.
const { MATTE, GLOSS, PAINT, BODY, FAR, PLATE, DECAL } = MAT, INK = '#08090a', BLACK = [0.012, 0.012, 0.013], ALLOY = [0.62, 0.63, 0.65];
const TYPES = {
  hatch: { L: 4.05, W: 1.76, H: 1.5, yb: 0.19, r: 0.31, arch: 0.365, wheels: [-1.24, 1.32], tumble: 0.4,
    prof: [[-1.93, 0.27], [-2.0, 0.37], [-2.02, 0.52], [-1.99, 0.72], [-1.93, 0.92], [-1.8, 1.14], [-1.64, 1.33], [-1.5, 1.425], [-1.1, 1.468], [-0.4, 1.48], [0.08, 1.45], [0.4, 1.365], [0.76, 1.165], [1.06, 0.995], [1.2, 0.95], [1.55, 0.89], [1.8, 0.80], [1.94, 0.69], [2.0, 0.54], [2.01, 0.4], [1.96, 0.27]],
    plan: [[-2.02, 0.56], [-1.95, 0.74], [-1.75, 0.82], [-1.2, 0.866], [0, 0.875], [1.0, 0.87], [1.5, 0.845], [1.78, 0.78], [1.93, 0.66], [2.01, 0.46]], belt: [[-2, 0.95], [-1.3, 0.955], [0, 0.915], [1.0, 0.875], [1.6, 0.82], [2, 0.66]],
    glass: { rear: -1.36, lean: 0.34, b: -0.12, c: -0.98, front: 0.98 }, doors: [1.0, -0.12, -0.98], cab: { front: 1.0, rear: -1.75, seats: [-0.02, -0.98, 1.16] },
    head: [[0.42, 0.665], [0.5, 0.735], [0.72, 0.79], [0.80, 0.755], [0.77, 0.66], [0.6, 0.62]], tail: [[0.52, 0.93], [0.82, 1.0], [0.84, 0.78], [0.68, 0.72], [0.55, 0.77]], grille: [[0.44, 0.45], [0.54, 0.28]], slot: [0.655, 0.60, 0.40], back: [1.02, 1.385], hatch: true },
  kombi: { L: 4.62, W: 1.8, H: 1.52, yb: 0.18, r: 0.325, arch: 0.38, wheels: [-1.33, 1.36], tumble: 0.42, rails: true,
    prof: [[-2.22, 0.28], [-2.29, 0.38], [-2.3, 0.56], [-2.27, 0.77], [-2.2, 0.97], [-2.06, 1.2], [-1.92, 1.38], [-1.76, 1.45], [-1.0, 1.488], [-0.3, 1.49], [0.08, 1.46], [0.4, 1.375], [0.78, 1.16], [1.1, 0.985], [1.25, 0.94], [1.7, 0.885], [2.04, 0.79], [2.21, 0.68], [2.285, 0.53], [2.295, 0.39], [2.25, 0.27]],
    plan: [[-2.3, 0.6], [-2.22, 0.77], [-2.0, 0.85], [-1.3, 0.892], [0, 0.898], [1.1, 0.892], [1.7, 0.865], [2.02, 0.79], [2.2, 0.66], [2.29, 0.46]], belt: [[-2.3, 0.97], [-1.4, 0.965], [0, 0.925], [1.1, 0.88], [1.8, 0.82], [2.28, 0.66]],
    glass: { rear: -1.92, lean: 0.3, b: -0.14, c: -1.02, front: 1.02 }, doors: [1.04, -0.14, -1.02], cab: { front: 1.05, rear: -2.02, seats: [-0.02, -1.02, 1.15] },
    head: [[0.40, 0.66], [0.46, 0.72], [0.74, 0.77], [0.82, 0.735], [0.78, 0.665], [0.6, 0.635]], tail: [[0.44, 0.92], [0.84, 0.975], [0.86, 0.80], [0.70, 0.765], [0.46, 0.81]], grille: [[0.5, 0.43], [0.62, 0.27]], slot: [0.695, 0.545, 0.38], back: [1.03, 1.4], hatch: true },
  sedan: { L: 4.68, W: 1.83, H: 1.47, yb: 0.17, r: 0.33, arch: 0.385, wheels: [-1.37, 1.42], tumble: 0.44,
    prof: [[-2.24, 0.28], [-2.31, 0.4], [-2.32, 0.6], [-2.3, 0.8], [-2.25, 0.96], [-2.16, 1.015], [-1.9, 1.03], [-1.68, 1.05], [-1.36, 1.195], [-1.0, 1.345], [-0.62, 1.425], [-0.12, 1.443], [0.2, 1.41], [0.5, 1.315], [0.86, 1.115], [1.15, 0.965], [1.3, 0.925], [1.76, 0.87], [2.08, 0.775], [2.24, 0.665], [2.315, 0.52], [2.32, 0.38], [2.27, 0.26]],
    plan: [[-2.32, 0.58], [-2.24, 0.77], [-2.0, 0.855], [-1.35, 0.908], [0, 0.912], [1.15, 0.905], [1.76, 0.875], [2.06, 0.80], [2.23, 0.67], [2.32, 0.45]], belt: [[-2.3, 0.965], [-1.5, 0.965], [0, 0.915], [1.15, 0.865], [1.8, 0.81], [2.3, 0.64]],
    glass: { rear: -1.5, lean: -0.55, b: -0.12, c: -0.98, front: 1.08 }, doors: [1.08, -0.12, -1.0], cab: { front: 1.1, rear: -1.55, seats: [0, -0.96, 1.12] },
    head: [[0.43, 0.65], [0.50, 0.70], [0.78, 0.76], [0.84, 0.73], [0.80, 0.665], [0.62, 0.635]], tail: [[0.30, 0.86], [0.84, 0.955], [0.88, 0.84], [0.72, 0.775], [0.32, 0.80]], grille: [[0.52, 0.41], [0.66, 0.25]], slot: [0.68, 0.49, 0.36], back: [1.09, 1.385] },
  suv: { L: 4.46, W: 1.86, H: 1.69, yb: 0.27, r: 0.355, arch: 0.42, wheels: [-1.33, 1.36], tumble: 0.34, clad: true, rails: true,
    prof: [[-2.13, 0.36], [-2.2, 0.47], [-2.215, 0.66], [-2.18, 0.88], [-2.12, 1.07], [-1.98, 1.31], [-1.83, 1.52], [-1.62, 1.605], [-1.0, 1.65], [-0.3, 1.655], [0.1, 1.62], [0.42, 1.525], [0.78, 1.315], [1.06, 1.14], [1.2, 1.085], [1.6, 1.045], [1.95, 0.965], [2.11, 0.85], [2.195, 0.67], [2.215, 0.5], [2.16, 0.34]],
    plan: [[-2.21, 0.64], [-2.13, 0.81], [-1.9, 0.885], [-1.3, 0.925], [0, 0.925], [1.0, 0.92], [1.6, 0.905], [1.94, 0.84], [2.11, 0.72], [2.21, 0.52]], belt: [[-2.2, 1.07], [-1.2, 1.075], [0, 1.03], [1, 0.995], [1.6, 0.95], [2.05, 0.82], [2.2, 0.75]],
    glass: { rear: -1.72, lean: 0.4, b: -0.12, c: -0.98, front: 0.98 }, doors: [1.0, -0.12, -1.0], cab: { front: 1.0, rear: -1.95, seats: [-0.02, -0.98, 1.32] },
    head: [[0.46, 0.80], [0.52, 0.86], [0.82, 0.92], [0.88, 0.88], [0.84, 0.81], [0.66, 0.785]], tail: [[0.46, 1.02], [0.87, 1.075], [0.90, 0.90], [0.74, 0.86], [0.48, 0.92]], grille: [[0.56, 0.47], [0.62, 0.34]], slot: [0.835, 0.60, 0.42], back: [1.14, 1.55], hatch: true },
  van: { L: 5.42, W: 2.02, H: 2.34, yb: 0.25, r: 0.345, arch: 0.405, wheels: [-1.66, 1.78], tumble: 0.085, edge: 0.11, ledge: 0.012, bowF: 0.16, bowR: 0.03, van: true,
    prof: [[-2.66, 0.38], [-2.7, 0.5], [-2.705, 1.2], [-2.69, 1.95], [-2.65, 2.2], [-2.52, 2.285], [-2.2, 2.305], [0, 2.315], [0.86, 2.27], [1.16, 2.16], [1.5, 1.87], [1.86, 1.5], [2.1, 1.265], [2.24, 1.18], [2.46, 1.1], [2.61, 0.95], [2.69, 0.7], [2.705, 0.5], [2.65, 0.33]],
    plan: [[-2.7, 0.92], [-2.62, 0.975], [-2.3, 1.0], [0, 1.005], [1.6, 0.995], [2.1, 0.95], [2.42, 0.85], [2.6, 0.7], [2.7, 0.48]], belt: [[-2.7, 1.22], [0.6, 1.2], [1.5, 1.13], [2.1, 1.04], [2.45, 0.93], [2.7, 0.8]],
    glass: { rear: 0.82, lean: 0, b: 0.82, c: 0.82, front: 1.98 }, doors: [2.02, 0.78, -0.55], cab: { front: 2.05, rear: 0.45, seats: [0.9, -8, 1.55] },
    head: [[0.56, 0.80], [0.62, 0.93], [0.82, 1.06], [0.90, 1.02], [0.86, 0.84], [0.74, 0.76]], tail: [[0.84, 1.5], [0.935, 1.5], [0.935, 0.98], [0.84, 0.98]], grille: [[0.58, 0.5], [0.66, 0.36]], slot: [0.80, 0.55, 0.52], back: [1.35, 1.95] },
  // małe miejskie: krótka maska, wysoka kabina
  mini: { L: 3.6, W: 1.63, H: 1.505, yb: 0.19, r: 0.295, arch: 0.35, wheels: [-1.12, 1.2], tumble: 0.36, duo: 1.0,
    prof: [[-1.72, 0.27], [-1.78, 0.37], [-1.8, 0.54], [-1.775, 0.74], [-1.72, 0.94], [-1.62, 1.16], [-1.5, 1.35], [-1.36, 1.445], [-1.0, 1.49], [-0.4, 1.505], [0.05, 1.475], [0.36, 1.385], [0.72, 1.16], [0.98, 1.01], [1.1, 0.965], [1.4, 0.9], [1.62, 0.8], [1.74, 0.68], [1.79, 0.54], [1.8, 0.4], [1.75, 0.27]],
    plan: [[-1.8, 0.54], [-1.73, 0.7], [-1.55, 0.775], [-1.05, 0.808], [0, 0.812], [0.9, 0.808], [1.32, 0.785], [1.58, 0.72], [1.72, 0.6], [1.8, 0.42]], belt: [[-1.8, 0.97], [-1.1, 0.975], [0, 0.935], [0.9, 0.9], [1.4, 0.84], [1.8, 0.66]],
    glass: { rear: -1.26, lean: 0.3, b: -0.24, c: -0.98, front: 0.9 }, doors: [0.92, -0.24, -0.96], cab: { front: 0.92, rear: -1.6, seats: [-0.08, -0.92, 1.18] },
    head: [[0.38, 0.67], [0.44, 0.76], [0.62, 0.80], [0.71, 0.76], [0.69, 0.67], [0.54, 0.63]], tail: [[0.5, 0.93], [0.73, 1.0], [0.76, 0.76], [0.64, 0.70], [0.52, 0.75]], grille: [[0.4, 0.45], [0.5, 0.28]], slot: [0.63, 0.59, 0.32], back: [1.04, 1.385], hatch: true },
  // kompakt: najczęstsza klasa w mieście, niższy i dłuższy od miejskiego
  kompakt: { L: 4.35, W: 1.79, H: 1.45, yb: 0.17, r: 0.32, arch: 0.375, wheels: [-1.3, 1.36], tumble: 0.43,
    prof: [[-2.08, 0.27], [-2.15, 0.37], [-2.165, 0.54], [-2.14, 0.74], [-2.09, 0.93], [-1.97, 1.08], [-1.78, 1.25], [-1.58, 1.365], [-1.15, 1.415], [-0.4, 1.43], [0.08, 1.4], [0.42, 1.305], [0.82, 1.1], [1.12, 0.955], [1.26, 0.915], [1.66, 0.85], [1.94, 0.755], [2.09, 0.65], [2.16, 0.51], [2.17, 0.38], [2.12, 0.26]],
    plan: [[-2.165, 0.57], [-2.09, 0.76], [-1.87, 0.84], [-1.28, 0.886], [0, 0.892], [1.05, 0.886], [1.6, 0.858], [1.9, 0.785], [2.07, 0.66], [2.17, 0.45]], belt: [[-2.15, 0.955], [-1.4, 0.955], [0, 0.905], [1.05, 0.86], [1.7, 0.8], [2.16, 0.64]],
    glass: { rear: -1.52, lean: 0.42, b: -0.13, c: -1.0, front: 1.04 }, doors: [1.05, -0.13, -1.0], cab: { front: 1.06, rear: -1.85, seats: [-0.01, -1.0, 1.11] },
    head: [[0.42, 0.635], [0.5, 0.685], [0.76, 0.745], [0.83, 0.715], [0.79, 0.65], [0.62, 0.62]], tail: [[0.44, 0.88], [0.84, 0.955], [0.865, 0.81], [0.7, 0.765], [0.46, 0.80]], grille: [[0.5, 0.42], [0.62, 0.26]], slot: [0.665, 0.53, 0.36], back: [1.0, 1.335], hatch: true },
  // mała furgonetka: kurierzy, serwisy, dostawy do lokali
  combo: { L: 4.44, W: 1.84, H: 1.83, yb: 0.21, r: 0.33, arch: 0.385, wheels: [-1.38, 1.38], tumble: 0.15, edge: 0.09, ledge: 0.015, bowF: 0.13, bowR: 0.03, van: true,
    prof: [[-2.16, 0.3], [-2.21, 0.42], [-2.215, 0.9], [-2.2, 1.4], [-2.15, 1.66], [-2.02, 1.76], [-1.7, 1.795], [-0.4, 1.815], [0.1, 1.78], [0.42, 1.68], [0.8, 1.42], [1.14, 1.17], [1.28, 1.1], [1.66, 1.03], [1.95, 0.93], [2.11, 0.8], [2.2, 0.62], [2.22, 0.44], [2.17, 0.3]],
    plan: [[-2.21, 0.83], [-2.13, 0.89], [-1.9, 0.912], [0, 0.917], [1.1, 0.91], [1.65, 0.885], [1.95, 0.81], [2.12, 0.68], [2.22, 0.48]], belt: [[-2.2, 1.07], [0.2, 1.06], [1.1, 1.0], [1.65, 0.94], [2.22, 0.74]],
    glass: { rear: -0.12, lean: 0, b: -0.12, c: -0.12, front: 1.06 }, doors: [1.08, -0.16, -1.12], cab: { front: 1.1, rear: -0.5, seats: [0, -8, 1.3] },
    head: [[0.46, 0.76], [0.52, 0.86], [0.74, 0.95], [0.83, 0.91], [0.79, 0.78], [0.66, 0.73]], tail: [[0.75, 1.42], [0.85, 1.42], [0.85, 0.92], [0.75, 0.92]], grille: [[0.52, 0.47], [0.6, 0.34]], slot: [0.77, 0.55, 0.42], back: [1.1, 1.55] },
};
// Proporcje aut osobowych: podstawa przedniej szyby cofnięta za koło, dłuższa i wyższa maska z pionowym przodem, wyższa linia okien, niższy dach, większe koła.
// Fotele, długość i szerokość bez zmian.
const lift = (H) => (y) => y + 0.04 * ramp(0.72, 0.9, y) - 0.07 * ramp(1, H, y);
for (const id of ['hatch', 'kombi', 'sedan', 'suv', 'mini', 'kompakt']) { const S = TYPES[id], f = lift(S.H), e = S.L / 2, back = id === 'mini' ? 0.08 : id === 'suv' ? 0.12 : 0.15, a = S.glass.front;
  S.prof = S.prof.map(([x, y]) => [y > 0.8 ? x - back * ramp(0, 0.5, x) * (1 - ramp(a + 0.1, e - 0.35, x)) : x, f(y) + (y > 0.6 ? 0.05 * ramp(a, a + 0.4, x) * (1 - ramp(e - 0.22, e - 0.03, x)) : 0)]);
  S.glass.front -= back; S.doors[0] -= back; S.cab.front -= back; S.belt = S.belt.map(([x, y]) => [x, y + 0.055 * ramp(0.6, 0.85, y) + 0.03 * ramp(a, a + 0.4, x)]); S.back = [S.back[0] + 0.035, f(S.back[1])]; S.H = f(S.H); S.r += 0.02; S.arch += 0.014; S.scoop = 0.026; S.flare = 0.024;
  S.side = [[0, 0.9], [0.1, 0.955], [0.3, 0.982], [0.55, 0.986], [0.69, 0.99], [0.755, 1.002], [0.80, 0.984], [0.9, 0.967], [1, 0.945]]; } // ostra krawędź pod oknami
Object.assign(TYPES, SPORT); // trzy szybkie auta mają własne proporcje, bez poprawek powyżej
const ROWS = [0, 0.05, 0.12, 0.2, 0.28, 0.36, 0.45, 0.55, 0.65, 0.71, 0.755, 0.79, 0.84, 0.92];
TYPES.suv.duo = 1.12; for (const t of ['kompakt', 'kombi', 'sedan']) TYPES[t].cab_ = true; // cab_: bywa taksówką
export const CAR_TYPES = ['mini', 'hatch', 'kompakt', 'kombi', 'sedan', 'suv', 'combo', 'van'];
// Podobne nadwozia dzielą dalekie modele (typ, skala): powyżej 85 i 220 m różnica to ułamek piksela, a każda pula to osobne wywołanie rysowania.
const SHARE = [{ mini: ['hatch', 0.9], kompakt: ['hatch', 1.05], combo: ['van', 0.82] }, { mini: ['hatch', 0.9], kompakt: ['hatch', 1.05], combo: ['van', 0.82], kombi: ['suv', 0.98] }];
// Co jeździ i parkuje w centrum: dużo SUV-ów, kompaktów i miejskich, kombi co ósme. Udziały oszacowane.
const SHAREOF = { suv: 27, kompakt: 21, hatch: 14, sedan: 13, kombi: 12, mini: 6, combo: 4, van: 3 };
const CABBY = ['kompakt', 'kombi', 'sedan'], DECK = Object.entries(SHAREOF).flatMap(([t, n]) => Array(n).fill(t));
// Barwy polskich ulic: biel, czerń, srebro i szarości, do tego granat, błękit, czerwień i kilka rzadszych.
export const PAINTS = [['#eceded', 25], ['#17181a', 16], ['#6a6e72', 13], ['#b3b7ba', 14], ['#3b3f43', 5], ['#1f3354', 6], ['#8c1319', 6], ['#2f69a8', 4], ['#8a8577', 3], ['#5f7f97', 2], ['#46584a', 2], ['#b5461b', 2], ['#d9d3c3', 1], ['#c79a1c', 1]].flatMap(([c, n]) => Array(n).fill(new THREE.Color(c)));
const VANS = ['#eceded', '#eceded', '#eceded', '#eceded', '#b3b7ba', '#3b3f43', '#1f3354'].map((c) => new THREE.Color(c)), FIRM_PAINT = FIRMS.map((f) => new THREE.Color(f[4]));
// Auto z liczby losowej: typ, lakier, numer, rozmiar w obrębie klasy, taksówka. Wspólne dla zaparkowanych i jadących (render.js).
export function carLook(type, k, seed) {
  if (TYPES[type].color) return { type, seed: TYPES[type].seed, color: new THREE.Color(TYPES[type].color), size: 1 }; const van = TYPES[type].van, f = van ? firm(seed) : -1; return { type, seed, color: f >= 0 ? FIRM_PAINT[f] : van ? VANS[k % VANS.length] : PAINTS[k % PAINTS.length], size: type === 'suv' ? 0.95 + (seed % 7) * 0.016 : van ? 1 : 0.98 + (seed % 5) * 0.01 };
}

// ---------- rysunek nadwozia ----------
function paintSkin(S, sh) {
  const k = new Skin({ L: S.L, W: S.W, H: S.H }), G = S.glass, ends = { F: 1, R: -1 }, base = S.van ? sh.beltAt(G.front) + 0.075 : Math.max(...sh.line.filter((p) => p[0] > G.front + 0.02).map((p) => p[1])) + 0.012, hood = sh.slopeX(1, base - 0.015); // base: dolna krawędź przedniej szyby
  // Wielokąt zadany w rzucie przodu lub tyłu (z, y) trafia też na bok i górę, więc światła zawijają się na narożnik.
  const wrap = (end, pts, mat, col, o = {}, both = true) => { const fine = pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length]; return o.open && i === pts.length - 1 ? [p] : [0, 1, 2, 3].map((t) => [p[0] + ((q[0] - p[0]) * t) / 4, p[1] + ((q[1] - p[1]) * t) / 4]); });
    for (const s of both ? [1, -1] : [1]) { const P = fine.map(([z, y]) => [sh.endX(ends[end], z, y), y, z * s]), high = Math.min(...pts.map((p) => p[1])) > (end === 'F' ? S.head[4][1] - 0.06 : S.tail[3][1] - 0.02); for (const v of [end, ...(high && !o.flat ? ['T'] : []), ...(s > 0 ? ['S'] : [])]) k.poly(v, P, mat, col, v === end ? o : { ...o, round: 0 }); } };
  const mirror = (p) => [...p, ...[...p].reverse().map(([z, y]) => [-z, y])], flat = (v, pts, mat, col, o) => k.poly(v, pts.map(([z, y]) => [0, y, z]), mat, col, o), side = (pts, mat, col, o) => k.poly('S', pts.map(([x, y]) => [x, y, 0]), mat, col, o);
  // Cieniowanie: dół boku i zderzaki ciemniejsze.
  for (const v of ['S', 'F', 'R']) k.run(v, 'paint', (g, m) => { if (m) return; const [, y0] = k.px(v, [0, S.yb + 0.45, 0]), [, y1] = k.px(v, [0, S.yb, 0]), q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(20,16,12,.38)'); g.fillStyle = q; g.fillRect(0, y0, k.w, y1 - y0 + 99); });

  // ----- szyby boczne -----
  const shift = (x, y) => { const H = [...sh.line].reduce((a, p) => (Math.abs(p[0] - x) < 0.04 ? Math.max(a, p[1]) : a), 0), s = sh.sec(x, H || S.H); return sh.bow(x, s.z0 + (s.z1 - s.z0) * Math.min(1, Math.max(0, (y - s.ys) / Math.max(0.05, s.g)))); };
  const L = sh.line, topAt = (d) => L.map((p, i) => { const a = L[Math.max(0, i - 8)], b = L[Math.min(L.length - 1, i + 8)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + ((b[1] - a[1]) / l) * d, p[1] - ((b[0] - a[0]) / l) * d]; }).filter(([x, y], i) => L[i][1] > 1 && y > sh.beltAt(x) + 0.02 && x < G.front);
  const outline = (d, base, rear) => { const cut = (y) => G.rear + rear + G.lean * Math.max(0, y - sh.beltAt(G.rear)), t = topAt(d).filter(([x, y]) => x > cut(y)), b = []; for (let x = Math.min(G.front - 0.0, t.at(-1)[0] + 0.06); x > cut(1); x -= 0.08) b.push([x, sh.beltAt(x) + base]); b.push([cut(sh.beltAt(G.rear)), sh.beltAt(G.rear) + base]); return [...t, ...b].map(([x, y]) => [shift(x, y), y]); };
  const seal = outline(S.van ? 0.105 : 0.066, 0.008, -0.03), pane = outline(S.van ? 0.125 : 0.088, 0.03, 0);
  side(seal, 'dark', INK, { round: 0.05 }); side(pane, 'glass', '#101316', { round: 0.045 });
  if (!S.van) side(seal.filter((p, i) => i >= topAt(0.066).length * 0 && p[1] < sh.beltAt(p[0]) + 0.03), 'dark', S.rails || S.id === 'sedan' ? '#b9bcbf' : '#202224', { open: true, line: 0.011 }); // listwa pod szybami
  const post = (x, w, t = 0.03) => side([[x - w, sh.beltAt(x)], [x + w, sh.beltAt(x)], [x + w - t, S.H - 0.09], [x - w - t, S.H - 0.09]], 'dark', INK);
  if (!S.van) { post(G.b, 0.05); if (S.hatch && G.rear < G.c - 0.45) post(G.c - 0.06, 0.035); side([[G.front - 0.2, sh.beltAt(0.8) + 0.02], [G.front - 0.23, S.H]], 'dark', INK, { open: true, line: 0.016 }); }

  // ----- drzwi, klamki, listwy -----
  const [dA, dB, dC] = S.doors, bt = (x) => sh.beltAt(x) - 0.002, sill = S.yb + 0.13, arcR = S.arch + 0.07, rear = S.wheels[0];
  k.gap('S', [[dA + 0.03, bt(dA) + (S.van ? 0 : 0.01)], [dA + 0.045, 0.75], [dA + 0.02, 0.5], [dA - 0.05, sill + 0.03], [dA - 0.1, sill], [dB + 0.06, sill], [dB, sill + 0.05], [dB, S.van ? S.H - 0.2 : bt(dB)]].map(([x, y]) => [x, y, 0]));
  if (S.van) { // drzwi przesuwne z szyną, ściana ładunkowa z przetłoczeniem
    k.gap('S', [[dB, S.H - 0.2], [dC, S.H - 0.2], [dC, sill], [dB, sill]].map(([x, y]) => [x, y, 0])); side([[dC, S.H * 0.5], [-S.L * 0.425, S.H * 0.5]], 'dark', INK, { open: true, line: 0.03 });
    for (const [a, b] of [[dB - 0.12, dC + 0.12], [dC - 0.14, 0.2 - S.L / 2]]) for (const y of [1.36, S.H - 0.34]) side([[a, y], [b, y]], 'paint', 'rgba(0,0,0,.16)', { open: true, line: 0.02 }); side([[dC - 0.14, 1.36], [dC - 0.14, S.H - 0.34]], 'paint', 'rgba(0,0,0,.14)', { open: true, line: 0.02 });
  } else if (!S.coupe) { const arc = []; for (let a = 0.18; a < 1.25; a += 0.15) arc.push([rear + Math.cos(a) * arcR, S.r + Math.sin(a) * arcR]); k.gap('S', [[dB, sill + 0.05], [dB - 0.05, sill], [rear + arcR + 0.02, sill], ...arc, [dC + 0.02, 0.86], [dC - 0.01, bt(dC)]].map(([x, y]) => [x, y, 0])); }
  k.gap('S', [[S.wheels[1] + S.arch * 0.8, S.r + S.arch * 0.72], [S.wheels[1] + 0.5, S.clad ? 0.72 : 0.62], [S.L / 2 - 0.25, S.head[0][1] - 0.02]].map(([x, y]) => [x, y, 0])); // błotnik i zderzak
  k.gap('S', [[rear - S.arch * 0.75, S.r + S.arch * 0.76], [rear - 0.52, 0.68], [-S.L / 2 + 0.05, 0.7]].map(([x, y]) => [x, y, 0]));
  side([[-S.L / 2, S.yb - 0.1], [S.L / 2, S.yb - 0.1], [S.L / 2, S.yb + 0.055], [-S.L / 2, S.yb + 0.055]], 'dark', '#101112');
  { const y = S.yb + (S.van ? 0.26 : 0.16), a = rear - S.arch, b = S.wheels[1] + S.arch; side([[-S.L / 2, y], [a, S.yb + 0.09], [a, S.yb - 0.1], [-S.L / 2, S.yb - 0.1]], 'dark', '#121314'); side([[S.L / 2, S.yb + 0.09], [b, S.yb + 0.07], [b, S.yb - 0.1], [S.L / 2, S.yb - 0.1]], 'dark', '#121314'); }
  if (S.clad) for (const x of S.wheels) k.run('S', 'dark', (g, m) => { const [a, b] = k.px('S', [x, S.r, 0]); g.fillStyle = m ?? '#17181a'; g.beginPath(); g.ellipse(a, b, (S.arch + 0.055) * k.v.S[2] / S.L, (S.arch + 0.055) * k.scale('S'), 0, 0, 7); g.fill(); });
  if (S.clad) side([[rear, S.yb], [S.wheels[1], S.yb], [S.wheels[1], S.yb + 0.15], [rear, S.yb + 0.15]], 'dark', '#17181a');
  for (const x of [dB + 0.17, ...(S.van ? [dB - 0.16] : S.coupe ? [] : [dC + 0.2])]) { const y = (S.van ? 1.02 : sh.beltAt(x) - 0.105); side([[x - 0.07, y - 0.034], [x + 0.07, y - 0.034], [x + 0.07, y + 0.026], [x - 0.07, y + 0.026]], 'paint', 'rgba(0,0,0,.55)', { round: 0.03 }); side([[x - 0.12, y - 0.012], [x + 0.12, y - 0.012]], 'paint', 'rgba(0,0,0,.4)', { open: true, line: 0.014 }); }
  side([[dA + 0.1, S.clad ? 0.8 : 0.68], [dA + 0.17, S.clad ? 0.81 : 0.69]], 'light', '#8a4c12', { open: true, line: 0.018 }); // kierunkowskaz
  for (const x of S.wheels) k.run('S', 'dark', (g, m) => { const [a, b] = k.px('S', [x, S.r, 0]); g.fillStyle = m ?? '#040404'; g.beginPath(); g.ellipse(a, b, S.arch * k.v.S[2] / S.L, S.arch * k.scale('S'), 0, 0, 7); g.fill(); }); // nadkole dla dalekiego modelu

  // ----- szyba przednia, dach, maska (rzut z góry) -----
  const band = (dir, y0, y1, inset, n = 10) => { const row = (y) => { const x = sh.slopeX(dir, y), s = sh.sec(x, y), w = (s.g > 0.12 ? s.z1 : s.w * 0.86) - inset; return [...Array(n + 1).keys()].map((i) => { const z = w * (1 - (2 * i) / n); return [sh.bow(x, z), y, z]; }); }, out = [], a = row(y0), b = row(y1); out.push(...a); for (let t = 1; t < 8; t++) out.push(row(y0 + ((y1 - y0) * t) / 8).at(-1)); out.push(...b.reverse()); for (let t = 7; t > 0; t--) out.push(row(y0 + ((y1 - y0) * t) / 8)[0]); return out; };
  const cowl = base, roof = S.H - (S.van ? 0.17 : 0.125);
  const wind = (o, mat, col, r) => { const p = band(1, cowl - o, roof + o * 0.7, 0.035 - o); k.poly('T', p, mat, col, { round: r }); k.poly('F', p, mat, col); };
  wind(0.022, 'dark', INK, 0); wind(0, 'glass', '#101316', 0.03);
  for (const [z0, z1] of [[0.55, -0.02], [-0.05, -0.62]]) k.poly('T', [z0, (z0 + z1) / 2, z1].map((z, i) => [sh.bow(sh.slopeX(1, cowl + 0.015 + i * 0.012), z), 1, z]), 'dark', '#060606', { open: true, line: 0.02 }); // wycieraczki
  const hoodEdge = (x) => sh.planAt(x) * 0.87, xs = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => hood + 0.02 + (sh.slopeX(1, S.head[1][1] + 0.045) - hood - 0.02) * t);
  for (const s of [1, -1]) { k.gap('T', xs.map((x) => [sh.bow(x, hoodEdge(x)), 0, s * hoodEdge(x)])); if (!S.van) k.poly('T', xs.map((x, i) => [x - 0.04, 0, s * (0.5 - i * 0.022)]), 'paint', 'rgba(0,0,0,.13)', { open: true, line: 0.03 }); }
  { const x = xs.at(-1), P = [1, 0.7, 0.35, 0, -0.35, -0.7, -1].map((t) => [sh.bow(x, hoodEdge(x) * t), S.head[1][1] + 0.045 - 0.03 * t * t, hoodEdge(x) * t]); k.gap('T', P); k.gap('F', P); }
  if (S.rails || S.van) for (const z of [0.28, -0.28]) k.poly('T', [[-S.L * 0.35, 0, z], [0, 0, z]], 'paint', 'rgba(0,0,0,.10)', { open: true, line: 0.025 });
  if (S.id === 'kombi') { const x0 = -0.95, x1 = 0.05, P = [[x0, 0, 0.42], [x1, 0, 0.45], [x1, 0, -0.45], [x0, 0, -0.42]]; k.poly('T', P, 'glass', '#0c0e10', { round: 0.05 }); } // szklany dach

  // ----- przód -----
  const [gTop, gLow] = S.grille, [sy1, sy0, sw] = S.slot;
  wrap('F', mirror([[sw, sy1], [sw * 0.92, sy0]]).map(([z, y]) => [z, y]), 'dark', '#0b0c0d', { round: 0.03 }, false);
  for (let y = sy0 + 0.022; y < sy1 - 0.01; y += 0.026) flat('F', [[sw * 0.93, y], [-sw * 0.93, y]], 'dark', '#2b2d30', { open: true, line: 0.007 });
  flat('F', mirror([[sw - 0.01, sy1 - 0.004], [sw * 0.92 - 0.01, sy0 + 0.004]]), 'dark', '#8f9397', { line: 0.008, round: 0.03 });
  wrap('F', mirror([[gTop[0], gTop[1]], [gTop[0] + 0.05, (gTop[1] + gLow[1]) / 2], [gLow[0], gLow[1]]]), 'dark', '#0c0d0e', { round: 0.03 }, false);
  for (let y = gLow[1] + 0.03; y < gTop[1] - 0.02; y += 0.03) flat('F', [[gTop[0] - 0.02, y], [0.02 - gTop[0], y]], 'dark', '#26282b', { open: true, line: 0.006 });
  wrap('F', [[0.62, gTop[1] + 0.03], [0.76, gTop[1] + 0.01], [0.74, gLow[1] + 0.07], [0.66, gLow[1] + 0.05]], 'dark', '#0e0f10', { round: 0.03 });
  wrap('F', [[0.655, gTop[1] - 0.035], [0.72, gTop[1] - 0.04]], 'light', '#cfd3d6', { open: true, line: 0.03 });
  wrap('F', mirror([[S.W / 2, S.yb + 0.07], [S.W / 2, S.yb - 0.1]]), 'dark', '#101112', {}, false);
  const c = (P) => P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]), shrink = (P, t) => { const m = c(P); return P.map((p) => [m[0] + (p[0] - m[0]) * t, m[1] + (p[1] - m[1]) * t]); };
  wrap('F', S.head, 'glass', '#1a1d20', { round: 0.02 }); wrap('F', shrink(S.head, 0.9), 'dark', '#7e858b', { round: 0.02 }); wrap('F', shrink(S.head, 0.78), 'dark', '#33383d', { round: 0.02 });
  { const m = c(S.head), h = Math.min(0.045, (S.head[2][1] - S.head[4][1]) * 0.36); for (const s of [1, -1]) for (const [dz, r] of [[-0.05, h], [0.09, h * 0.92]]) for (const [q, mat, col] of [[1, 'dark', '#0c0d0e'], [0.86, 'dark', '#b9c0c6'], [0.66, 'light', '#f4f6f4']]) k.run('F', mat, (g, mk) => { const [a, b] = k.px('F', [0, m[1] + dz * 0.12, s * (m[0] + dz)]); g.fillStyle = mk ?? col; g.beginPath(); g.ellipse(a, b, r * q * k.v.F[2] / S.W, r * q * k.scale('F'), 0, 0, 7); g.fill(); }); }
  wrap('F', S.head.slice(1, 4).map(([z, y]) => [z, y - 0.013]), 'light', '#eef2f4', { open: true, line: 0.014, flat: true }); // światła dzienne

  wrap('F', [S.head[3], S.head[4]].map(([z, y], i) => [z - 0.012, y + (i ? 0.012 : -0.012)]), 'light', '#8a4c12', { open: true, line: 0.02, flat: true }); // kierunkowskaz w narożniku reflektora

  // ----- tył -----
  if (!S.van) {
    const back = (o, mat, col) => { const p = band(-1, S.back[0] - o, S.back[1] + o * 0.6, 0.06 - o); k.poly('T', p, mat, col); k.poly('R', p, mat, col, { round: 0.03 }); };
    back(0.022, 'dark', INK); back(0, 'glass', '#0e1113');
    for (let y = S.back[0] + 0.05; y < S.back[1] - 0.03; y += 0.045) flat('R', [[0.5, y], [-0.5, y]], 'glass', '#1d2124', { open: true, line: 0.003, alpha: 0.6 });
    if (S.hatch) { flat('R', [[0.03, S.back[0] + 0.02], [-0.3, S.back[0] + 0.045]], 'dark', INK, { open: true, line: 0.018 }); flat('R', [[0.2, S.back[1] + 0.035], [-0.2, S.back[1] + 0.035]], 'light', '#5a0705', { open: true, line: 0.012 }); }
    const z = S.tail[0][0] - 0.02, y0 = S.hatch ? 0.60 + (S.clad ? 0.14 : 0) : 0.70; for (const s of [1, -1]) flat('R', [[S.hatch ? 0.66 : 0.76, S.hatch ? S.back[1] - 0.05 : 0.985], [S.hatch ? 0.72 : 0.8, S.tail[1][1] + 0.012], [z + 0.24, S.tail[3][1]], [z + 0.2, y0 + 0.03], [z + 0.14, y0]].map(([a, b]) => [a * s, b]), 'dark', INK, { open: true, line: 0.007 });
    flat('R', [[z + 0.14, y0], [-z - 0.14, y0]], 'dark', INK, { open: true, line: 0.007 });
  } else { k.gap('R', [[0, S.yb + 0.25, 0], [0, S.H - 0.12, 0]].map(([a, b]) => [0, b, 0])); for (const s of [1, -1]) { const w = S.W / 2 - 0.25, h0 = S.H * 0.607, h1 = S.H * 0.863; flat('R', [[s * 0.1, h0], [s * w, h0], [s * (w - 0.03), h1], [s * 0.1, h1]], 'dark', INK, { round: 0.05 }); flat('R', [[s * 0.13, h0 + 0.03], [s * (w - 0.03), h0 + 0.03], [s * (w - 0.06), h1 - 0.03], [s * 0.13, h1 - 0.03]], 'dark', '#15181b', { round: 0.04 }); flat('R', [[s * (w + 0.04), 0.6], [s * (w + 0.04), S.H - 0.19], [s * 0.02, S.H - 0.14]], 'dark', INK, { open: true, line: 0.008 }); } flat('R', [[0.05, 1.12], [0.2, 1.12]], 'dark', INK, { open: true, line: 0.04 }); }
  // Furgon ma pionowe lampy na płaskim narożniku, więc bok rysujemy wprost; w pozostałych lampa zawija się na błotnik.
  for (const [t, mat, col] of [[1, S.van ? 'dark' : 'light', S.van ? '#2a0504' : '#5a0806'], [S.van ? 0.86 : 0.93, 'light', '#7c0a08'], [0.52, 'light', '#b3120d']]) { if (!S.van) { wrap('R', shrink(S.tail, t), mat, col, { round: 0.02 }); continue; } const zi = S.W / 2 - 0.18, zo = S.W / 2 - 0.01, y1 = S.tail[0][1], y0 = S.tail[3][1], P = shrink([[zi, y1], [zo, y1], [zo, y0], [zi, y0]], t); for (const q of [1, -1]) flat('R', P.map(([z, y]) => [z * q, y]), mat, col, { round: 0.02 }); const x = -S.L / 2; side(shrink([[x - 0.1, y1], [x + 0.13, y1], [x + 0.13, y0], [x - 0.1, y0]], t), mat, col, { round: 0.02 }); }
  if (!S.van) wrap('R', [[S.tail[4][0] + 0.07, S.tail[4][1] + 0.03], [S.tail[3][0] + 0.02, S.tail[3][1] + 0.03]], 'dark', '#c9b7b0', { open: true, line: 0.026 });
  if (S.van) { const y = S.tail[3][1] + 0.07; for (const q of [1, -1]) flat('R', [[q * (S.W / 2 - 0.15), y], [q * (S.W / 2 - 0.05), y]], 'light', '#b05a08', { open: true, line: 0.06 }); }
  else wrap('R', [[S.tail[3][0] + 0.02, S.tail[3][1] + 0.055], [S.tail[2][0] - 0.03, S.tail[2][1] + 0.03]], 'light', '#b05a08', { open: true, line: 0.028 }); // kierunkowskazy
  const low = S.yb + (S.van ? 0.3 : 0.17); wrap('R', mirror([[S.W / 2, low], [S.W / 2, S.yb - 0.1]]), 'dark', '#121314', { round: 0.03 }, false);
  wrap('R', [[0.60, low + 0.045], [0.76, low + 0.05]], 'light', '#6d0a08', { open: true, line: 0.022 });
  S.draw?.(k, S, sh);
  return { ...k.textures(), rects: k.rects(), L: S.L, W: S.W, H: S.H };
}

// ---------- koła i drobiazgi ----------
const lathe = (p, n, x, y, z, s, kind, col, hub) => { const g = new THREE.LatheGeometry(p.map(([r, w]) => new THREE.Vector2(r, w)), n).rotateX(Math.PI / 2); if (s < 0) g.rotateY(Math.PI); return part(g.translate(x, y, z), kind, col, hub); };
function wheel(x, r, z, s, front, spokes, near) { // z: zewnętrzna płaszczyzna opony
  const hub = [x, r, z - s * 0.1, front ? 2 : 1], R = r * 0.74, n = near ? 30 : 12, g = 0.965; // g: głębokość rowków bieżnika
  const tire = lathe(near ? [[R * 0.98, -0.2], [r * 0.93, -0.205], [r, -0.18], [r, -0.142], [r * g, -0.138], [r * g, -0.128], [r, -0.124], [r, -0.084], [r * g, -0.08], [r * g, -0.07], [r, -0.066], [r, -0.03], [r * 0.985, -0.014], [r * 0.95, 0.001], [r * 0.90, 0.005], [r * 0.885, 0.001], [R * 1.04, -0.002], [R, -0.012]] : [[r, -0.2], [r, -0.01], [R, 0]], n, x, r, z, s, MATTE, [0.022, 0.022, 0.023], hub);
  if (!near) return [tire, lathe([[R, -0.002], [0, 0.004]], 12, x, r, z, s, GLOSS, [0.26, 0.265, 0.275], hub)];
  const out = [tire, lathe([[R, -0.012], [R * 0.95, -0.03], [R * 0.93, -0.16], [0, -0.165]], n, x, r, z, s, MATTE, [0.03, 0.03, 0.032], hub), lathe([[r * 0.46, -0.10], [r * 0.46, -0.085], [0, -0.085]], 20, x, r, z, s, MATTE, [0.2, 0.19, 0.18], hub), lathe([[R * 0.99, -0.02], [R * 0.97, -0.006], [R * 0.9, -0.03]], n, x, r, z, s, GLOSS, ALLOY, hub), lathe([[r * 0.2, -0.05], [r * 0.18, -0.02], [r * 0.12, -0.016], [0, -0.016]], 14, x, r, z, s, GLOSS, ALLOY, hub)];
  // Ramię: płaskie lico i skośne boki; przy pięciu ramionach podwójne.
  for (let i = 0; i < spokes; i++) for (const t of spokes < 7 ? [-0.15, 0.15] : [0]) { const a = (i / spokes) * Math.PI * 2, g = new THREE.BufferGeometry(), w0 = 0.03, w1 = spokes < 7 ? 0.021 : 0.022, r0 = r * 0.12, r1 = R * 0.965, P = (rr, w, d, tt) => { const b = a + tt; return [x + Math.cos(b) * rr - Math.sin(b) * w, r + Math.sin(b) * rr + Math.cos(b) * w, z + s * d]; };
    const row = (rr, w, d, tt) => [P(rr, w, d - 0.045, tt), P(rr, w * 0.72, d, tt), P(rr, -w * 0.72, d, tt), P(rr, -w, d - 0.045, tt)], p = [...row(r0, w0, -0.03, t * 0.35), ...row(r1, w1, -0.012, t)], q = [0, 1, 2].flatMap((k) => (s > 0 ? [k, k + 1, k + 5, k, k + 5, k + 4] : [k, k + 5, k + 1, k, k + 4, k + 5]));
    g.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap((j) => p[j]), 3)); g.computeVertexNormals(); out.push(part(g, GLOSS, ALLOY, hub)); }
  return out;
}
// Koło szybkiego auta: niska opona, wklęsła felga z ramionami `arms` = [kąt u nasady, kąt przy obręczy, szerokość], nawiercana tarcza i zacisk. Zacisk nie kręci się z kołem.
// Barwy felg dzielone przez 0,14, bo shader przyciemnia felgi według numeru auta, a szybkie auta mają stały numer (carLook).
function sportWheel(x, r, z, s, front, W) {
  const hub = [x, r, z - s * 0.1, front ? 2 : 1], R = r * W.rim, n = 40, FIN = W.matt ? MATTE : GLOSS, col = W.col.map((c) => (W.matt ? c : c / 0.14)), dark = col.map((c) => c * 0.45), out = [];
  out.push(lathe([[R * 0.98, -0.23], [r * 0.95, -0.235], [r, -0.205], [r, -0.15], [r * 0.968, -0.147], [r * 0.968, -0.137], [r, -0.134], [r, -0.09], [r * 0.968, -0.087], [r * 0.968, -0.077], [r, -0.074], [r, -0.034], [r * 0.985, -0.012], [r * 0.96, 0.001], [r * 0.93, 0.006], [R * 1.03, 0.002], [R, -0.008]], n, x, r, z, s, MATTE, [0.02, 0.02, 0.021], hub));
  out.push(lathe([[R, -0.008], [R * 0.985, -0.002], [R * 0.955, -0.006], [R * 0.94, -0.03], [R * 0.93, -0.19], [0, -0.195]], n, x, r, z, s, FIN, dark, hub), lathe([[r * 0.17, -0.055], [r * 0.15, -0.03], [r * 0.1, -0.026], [0, -0.026]], 18, x, r, z, s, FIN, col, hub));
  out.push(lathe([[r * 0.6, -0.125], [r * 0.6, -0.105], [r * 0.3, -0.105], [r * 0.29, -0.09], [0, -0.09]], 32, x, r, z, s, MATTE, W.rust ? [0.16, 0.075, 0.035] : [0.3, 0.3, 0.31], hub)); // tarcza hamulcowa
  if (!W.rust) for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.2832, q = r * (0.38 + 0.08 * (i % 3)); out.push(part(new THREE.CircleGeometry(0.0055, 6).rotateY(s > 0 ? 0 : Math.PI).translate(x + Math.cos(a) * q, r + Math.sin(a) * q, z - s * 0.1035), MATTE, [0.02, 0.02, 0.02], hub)); }
  { const g = new THREE.CylinderGeometry(r * 0.64, r * 0.64, 0.06, 10, 1, false, 0, 1.0).rotateX(Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getY(i)) < 0.01) p.setXY(i, p.getX(i), p.getY(i)); const f = new THREE.RingGeometry(r * 0.36, r * 0.64, 12, 1, front ? 2.6 : -0.5, 1.05), b = f.clone().rotateY(Math.PI), k = new THREE.CylinderGeometry(r * 0.64, r * 0.64, 0.05, 12, 1, true, 0, 1.05).rotateX(Math.PI / 2); if (s < 0) f.rotateY(0); g.dispose(); k.dispose(); out.push(part((s > 0 ? f : new THREE.RingGeometry(r * 0.36, r * 0.64, 12, 1, front ? -0.5 : 2.6, 1.05).rotateY(Math.PI)).translate(x, r, z - s * 0.078), GLOSS, W.caliper)); b.dispose(); }
  for (const [a0, a1, w] of W.arms) { // ramię: trzy przekroje po łuku w głąb felgi, płaskie lico i skośne boki
    const rows = [[r * 0.13, 1.25, -0.036], [r * 0.34, 0.9, -0.05], [R * 0.72, 0.8, -0.036], [R * 0.96, 1.15, -0.006]].map(([q, k, d], i) => { const a = a0 + (a1 - a0) * (i / 3) ** 1.3, P = (u, dd) => [x + Math.cos(a) * q - Math.sin(a) * u, r + Math.sin(a) * q + Math.cos(a) * u, z + s * dd], e = w * k; return [P(e, d - 0.04), P(e * 0.7, d), P(-e * 0.7, d), P(-e, d - 0.04)]; }), pos = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const A = rows[i][j], B = rows[i][j + 1], C = rows[i + 1][j + 1], D = rows[i + 1][j]; pos.push(...(s > 0 ? [A, B, C, A, C, D] : [A, C, B, A, D, C]).flat()); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); out.push(part(g, FIN, col, hub));
  }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.2832 + 0.3, q = r * 0.115; out.push(part(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 6).rotateX(Math.PI / 2).translate(x + Math.cos(a) * q, r + Math.sin(a) * q, z - s * 0.024), FIN, dark, hub)); }
  return out;
}
// Nic nie schodzi pod jezdnię, bo ziemia nie zasłania.
function floor(g) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.max(0.01, p.getY(i))); return g; }
function plate(x, y, dir) { const g = new THREE.PlaneGeometry(0.52, 0.114).rotateY((dir * Math.PI) / 2).translate(x, y, 0); return part(g, PLATE); }

export function buildCar(id) {
  if (TYPES[id].model) return modelCar(id, { id, ...TYPES[id] });
  const S = { id, ...TYPES[id] }, sh = new Shell(S), skin = paintSkin(S, sh), hub = (x) => sh.zAt(x, S.r + S.arch * 0.9);
  const wheels = (near) => S.wheels.flatMap((x, i) => [1, -1].flatMap((s) => (near && S.rims ? sportWheel : wheel)(x, S.r, s * (hub(x) - (near ? 0.022 : 0.0)), s, i === 1, near && S.rims ? S.rims : S.spokes ?? { mini: 8, hatch: 5, kompakt: 5, kombi: 5, sedan: 10, suv: 5, van: 9, combo: 8 }[id], near)));
  const under = (z = 0.82) => block(S.L - 0.5, 0.1, S.W * z, 0, S.yb + 0.03, 0, MATTE, BLACK), ONLY = [0, 0, 0, 5], sticker = (w, h, x, y, z, turn, set, hub) => part(new THREE.PlaneGeometry(w, h).rotateY(turn).translate(x, y, z), DECAL, [set, 0, 0], hub), dx = (S.doors[0] + S.doors[1]) / 2;
  // Kogut z napisem i numer boczny (tylko taksówki), napis firmy na skrzyni (tylko auta firmowe).
  const taxi = S.cab_ ? [block(0.14, 0.13, 0.52, -0.15, S.H + 0.03, 0, MAT.HEAD, [0.86, 0.62, 0.05], ONLY), ...[1, -1].map((q) => sticker(0.44, 0.11, -0.15 + q * 0.072, S.H + 0.035, 0, (q * Math.PI) / 2, 2, ONLY)), ...[1, -1].map((q) => sticker(0.34, 0.085, dx, 0.60, q * (sh.zAt(dx, 0.6) + 0.006), q > 0 ? 0 : Math.PI, 1, ONLY))] : [];
  const logo = S.van ? [1, -1].map((q) => { const w = Math.min(2.5, (S.doors[1] - 0.2 + S.L / 2) * 0.86), x = (S.doors[1] - 0.12 - S.L / 2) / 2, y = S.H * 0.63; return sticker(w, w * 0.375, x, y, q * (Math.max(sh.zAt(x, y - w * 0.18), sh.zAt(x, y + w * 0.18)) + 0.012), q > 0 ? 0 : Math.PI, 0, [0, 0, 0, 6]); }) : [];
  const extra = [], mx = S.glass.front - (S.van ? 0.12 : 0.2), my = sh.beltAt(mx) + (S.van ? 0.2 : 0.085), mz = sh.zAt(mx, my);
  for (const s of [1, -1]) {
    if (S.van) extra.push(blob(0.07, 0.19, 0.1, mx, my + 0.05, s * (mz + 0.17), GLOSS, BLACK, 14), block(0.05, 0.05, 0.2, mx, my - 0.06, s * (mz + 0.06), MATTE, BLACK));
    else extra.push(blob(0.085, 0.066, 0.115, mx, my + 0.03, s * (mz + 0.14), PAINT, undefined, 16), blob(0.08, 0.05, 0.11, mx, my + 0.005, s * (mz + 0.139), GLOSS, BLACK, 12), block(0.07, 0.03, 0.13, mx + 0.01, my - 0.035, s * (mz + 0.04), MATTE, BLACK));
    extra.push(part(new THREE.CircleGeometry(1, 16).scale(s * 0.088, 0.05, 1).rotateY(-Math.PI / 2).translate(mx - (S.van ? 0.072 : 0.078), my + (S.van ? 0.05 : 0.026), s * (mz + (S.van ? 0.17 : 0.14))), GLOSS, [0.3, 0.32, 0.34]));
    if (S.rails) { const at = (x, up) => { const H = sh.line.reduce((a, p) => (Math.abs(p[0] - x) < 0.02 ? Math.max(a, p[1]) : a), 0), q = sh.point(sh.sec(x, H), 2.24); return [q[0], q[1] + up, s * q[2]]; }, a = -S.L * 0.37, b = 0.02, xs = [0, 0.06, 0.3, 0.6, 0.94, 1].map((t) => a + (b - a) * t), p = xs.map((x, i) => at(x, i === 0 || i === 5 ? -0.005 : 0.04)); for (let i = 0; i < 5; i++) extra.push(pipe(p[i], p[i + 1], 0.013, GLOSS, id === 'kombi' ? ALLOY : BLACK)); }
    for (const x of S.wheels) { // nadkole: ciemny tunel i wywinięta krawędź błotnika
      const n = 22, a0 = -0.28, a1 = Math.PI + 0.28, z = hub(x), pos = [], ix = [], lip = [], li = [];
      for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, cx = x + Math.cos(a) * S.arch, cy = Math.max(S.yb - 0.02, S.r + Math.sin(a) * S.arch), zz = sh.zAt(cx, Math.max(S.yb + 0.01, cy)); pos.push(cx, cy, s * (zz - 0.004), cx, cy, s * (z - 0.42)); const o = (d, q) => lip.push(x + Math.cos(a) * (S.arch + d), Math.max(S.yb, S.r + Math.sin(a) * (S.arch + d)), s * (zz + q)); o(0.022, 0.002); o(0.004, 0.007); o(-0.008, -0.03); if (i) { const p = (i - 1) * 2; ix.push(...(s > 0 ? [p, p + 1, p + 3, p, p + 3, p + 2] : [p, p + 3, p + 1, p, p + 2, p + 3])); const l = (i - 1) * 3; for (const e of [0, 1]) li.push(...(s > 0 ? [l + e, l + e + 3, l + e + 4, l + e, l + e + 4, l + e + 1].reverse() : [l + e, l + e + 3, l + e + 4, l + e, l + e + 4, l + e + 1])); } }
      const mk = (p, q, kind, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(q); g.computeVertexNormals(); return part(g, kind, col); };
      extra.push(mk(pos, ix, MATTE, [0.006, 0.006, 0.006]), mk(pos, [...ix].reverse(), MATTE, [0.006, 0.006, 0.006]), mk(lip, li, S.clad ? GLOSS : PAINT, S.clad ? BLACK : undefined), part(floor(new THREE.CircleGeometry(S.arch, 20).rotateY(s > 0 ? 0 : Math.PI).translate(x, S.r, s * (z - 0.3))), MATTE, [0.004, 0.004, 0.004]));
    }
  }
  for (const x of [S.doors[1] + 0.17, ...(S.coupe ? [] : [S.van ? S.doors[1] - 0.16 : S.doors[2] + 0.2])]) { const y = S.van ? 1.02 : sh.beltAt(x) - 0.105; for (const s of [1, -1]) { const z = Math.max(sh.zAt(x - 0.1, y), sh.zAt(x + 0.1, y)); extra.push(blob(0.112, 0.013, 0.012, x, y + 0.004, s * (z + 0.021), S.van ? GLOSS : PAINT, S.van ? BLACK : undefined, 8), block(0.02, 0.018, 0.03, x + 0.085, y + 0.004, s * (z + 0.006), GLOSS, BLACK), block(0.02, 0.018, 0.03, x - 0.085, y + 0.004, s * (z + 0.006), GLOSS, BLACK)); } } // klamki
  const pf = S.pf ? S.pf : S.van ? 0.62 : (S.slot[1] + S.grille[0][1]) / 2 + 0.01, pr = S.van ? S.H * 0.333 : S.hatch ? (S.clad ? 0.80 : 0.70) : 0.55;
  extra.push(plate(sh.endX(1, 0, pf) + 0.012, pf, 1), block(0.02, 0.13, 0.54, sh.endX(1, 0, pf) + 0.0, pf, 0, MATTE, BLACK), plate(sh.endX(-1, 0, pr) - 0.012, pr, -1), block(0.02, 0.13, 0.54, sh.endX(-1, 0, pr) - 0.0, pr, 0, MATTE, BLACK));
  if (!S.van) { const x = S.van || S.hatch ? -S.L * 0.33 : -0.85, y = sh.line.reduce((a, p) => (Math.abs(p[0] - x) < 0.02 ? Math.max(a, p[1]) : a), 0); extra.push(blob(0.09, 0.045, 0.016, x, y + 0.004, 0, PAINT)); }
  const near = merge([sh.mesh(66, 11, 5, 7, BODY, S.van ? null : ROWS), ...wheels(true), ...extra, under(0.5), ...taxi, ...logo, ...(S.more?.(sh, true) ?? [])]);
  const mid = merge([sh.mesh(26, 5, 3, 4, FAR), ...wheels(false), under(), ...taxi, ...logo, ...(S.more?.(sh) ?? []), plate(sh.endX(1, 0, pf) + 0.02, pf, 1), plate(sh.endX(-1, 0, pr) - 0.02, pr, -1), ...[1, -1].map((s) => block(0.1, 0.12, 0.2, mx, my + 0.02, s * (mz + 0.13), S.van ? MATTE : PAINT, S.van ? BLACK : undefined))]);
  const far = merge([sh.mesh(12, 2, 2, 2, FAR), ...S.wheels.map((x) => block(S.r * 1.7, S.r * 1.5, S.W * 0.97, x, S.r * 0.78, 0, MATTE, BLACK))]);
  const dot = sh.mesh(10, 1, 1, 2, FAR); // kilkanaście pikseli: sam zarys, koła i szyby są na rysunku nadwozia
  return { S, lods: [near, mid, far, dot], material: vehicleMaterial({ skin, clean: S.clean, duo: S.duo, lamp: [Math.min(...S.head.map((p) => p[0])), S.W / 2, Math.min(...S.head.map((p) => p[1])), Math.max(...S.head.map((p) => p[1]))], taxi: [S.doors[S.van ? 1 : 2] + 0.16, S.doors[0] - 0.06, 0.735], arch: [...S.wheels, S.r, S.arch], cab: { belt: sh.beltAt(-0.3) + 0.02, roof: S.H - 0.05, z: S.W / 2 - 0.12, pillar: S.glass.b, ...S.cab } }) };
}
const cache = {};
export const carModel = (id) => (cache[id] ??= buildCar(id));

// Stado aut z czterema poziomami szczegółów. Jedna siatka na typ i poziom, przydział po odległości od gracza.
// Pula zaczyna się od aut w kadrze i tylko te rysujemy; auta zaparkowane poza kadrem stoją za nimi (total) i trafiają do samej mapy cieni.
const NEAR = 26, MID = 85, FEW = 220, GONE = 650;
export class CarFleet {
  // `crew` (Crew) dostają auta w ruchu: z bliska widać w nich prawdziwe postacie za szybami.
  constructor(parent, crew = null) { this.group = parent; this.crew = crew; this.sets = {}; this.wide = {}; this.cars = []; this.at = [1e9, 0, 0]; this.detail = this.was = 1; /* mnożnik zasięgu poziomów szczegółów (opcje graficzne) */ this.under = contactPool(500); parent.add(this.under); }
  add(cars) { for (const c of cars) this.cars.push(c); this.dirty = true; }
  // Tworzy pule dla brakujących typów, najwyżej jedną na wywołanie, żeby nie było przestoju.
  prepare() {
    const need = {}, sum = [{}, {}]; for (const c of this.cars) need[c.type] = (need[c.type] || 0) + 1; let built = false;
    const mesh = (id, k, n) => { const M = carModel(id), m = pool(M.lods[k], this.crew && !k ? M.material.near : M.material, n, { colors: true }); m.onBeforeShadow = () => { m.seen = m.count; m.count = m.total ?? m.count; }; m.onAfterShadow = () => { m.count = m.seen; }; m.matrixAutoUpdate = false; this.group.add(m); return m; }, drop = (m) => { this.group.remove(m); m.dispose(); };
    for (const k of [0, 1]) for (const id in need) { const to = SHARE[k][id]?.[0] ?? id; sum[k][to] = (sum[k][to] || 0) + need[id]; }
    for (const id in need) if (!ready(id)) delete need[id]; // model z pliku jeszcze się pobiera
    for (const id in need) {
      // Pule 2 i 3 bywają wspólne dla kilku typów (SHARE), więc żyją osobno w this.wide i rosną według sumy aut; po podmianie odświeżają je wszystkie typy.
      const s = this.sets[id], wide = [0, 1].map((k) => { const to = SHARE[k][id]?.[0] ?? id; return { to, key: `${to}${k}`, n: sum[k][to], size: SHARE[k][id]?.[1] ?? 1 }; });
      if (s && s.v === cache[id]?.v && s.n >= need[id] && wide.every((w) => this.wide[w.key]?.n >= w.n)) continue; const miss = [id, ...wide.map((w) => w.to)].filter((t) => !cache[t]); if (miss.length) { if (built) continue; built = true; carModel(miss[0]); if (miss.some((t) => !cache[t])) continue; }
      const M = carModel(id); if (!s || s.v !== M.v || s.n < need[id]) { if (s) { s.m.slice(0, 2).forEach(drop); if (s.v !== M.v) s.m[0].geometry.dispose(); } /* v: wersja modelu z bliska, zmienia się z ustawieniem grafiki */ const n = Math.ceil(need[id] * 1.3) + 4; this.sets[id] = { n, v: M.v, m: [mesh(id, 0, n), mesh(id, 1, n)], scale: [1, 1, wide[0].size, wide[1].size] };
        if (this.crew) { if (s?.glass) this.group.remove(s.glass); this.group.add((this.sets[id].glass = glaze(this.sets[id].m[0], M.material.glass))); for (const c of this.cars) if (c.type === id) c.crew = this.crew.list('car', c.seed, () => carCrew(c.seed, M.S.cab.seats, M.S.cab.small)); } }
      wide.forEach((w, k) => { const old = this.wide[w.key]; if (old?.n >= w.n) return; if (old) drop(old.m); const n = Math.ceil(w.n * 1.3) + 4; this.wide[w.key] = { n, m: mesh(w.to, k + 2, n) }; });
      for (const t in this.sets) for (const k of [0, 1]) this.sets[t].m[k + 2] = this.wide[`${SHARE[k][t]?.[0] ?? t}${k}`]?.m ?? this.sets[t].m[1];
    }
  }
  refresh(x, y, z) {
    this.prepare(); const D2 = this.detail ** 2, N2 = NEAR * NEAR * D2, M2 = MID * MID * D2, F2 = FEW * FEW * D2, G2 = GONE * GONE * D2, rest = []; for (const id in this.sets) for (const m of this.sets[id].m) m.count = 0; this.under.count = 0;
    const put = (c, s, d) => { const k = d < N2 ? 0 : d < M2 ? 1 : d < F2 ? 2 : 3, P = s.m[k]; P.put(c.x, c.z, c.a, c.roll || 0, c.steer || 0, c.seed + (c.fade || 0) * 0.98, flags(c.lit || 0, c), c.color, 0, (c.size || 1) * s.scale[k], c.pitch || 0, c.sway || 0); if (c.y) P.raise(c.y, c.tilt); };
    for (const c of this.cars) {
      const s = this.sets[c.type]; if (!s) continue; const d = (c.x - x) ** 2 + (c.z - z) ** 2 + y * y; if (d > G2 * (c.lit ? 4 : 1) || c.fade >= 1) continue;
      if (!sees(c.x, c.y || 0, c.z, 12)) { if (!c.lit) rest.push(c, s, d); continue; } // 12 m: auto tuż za kadrem może rzucać do niego długi cień
      if (d < M2 && !c.y) this.under.put(c.x, c.z, c.a, TYPES[c.type].L, TYPES[c.type].W); put(c, s, d); if (d < N2 && c.crew) this.crew.seat(c.crew, c.x, c.z, c.a, c.steer || 0, 1, c.y, c.tilt);
    }
    const pools = [...new Set(Object.values(this.sets).flatMap((s) => s.m))], seen = pools.map((m) => m.count); for (let i = 0; i < rest.length; i += 3) put(rest[i], rest[i + 1], rest[i + 2]);
    pools.forEach((m, i) => { m.flush(); m.total = m.count; m.count = seen[i]; m.visible = m.total > 0; }); // pusta pula nie zajmuje karty
    for (const id in this.sets) this.sets[id].glass?.sync(); this.under.flush();
  }
  // Dla aut stojących: przelicza dopiero po ruchu gracza albo dołożeniu kafla. Zwraca true, gdy coś się zmieniło.
  // Po samym obrocie kamery (turned) zmienia się tylko kolejność w pulach, nie skład, więc cienie zostają.
  update(x, y, z, turned = false) {
    if (this.detail !== this.was) { this.was = this.detail; this.dirty = true; } const wait = this.cars.some((c) => (this.sets[c.type] ? this.sets[c.type].v !== cache[c.type]?.v : ready(c.type))), moved = this.dirty || wait || Math.hypot(x - this.at[0], y - this.at[1], z - this.at[2]) >= 4; if (!moved && !turned) return false;
    if (moved) { this.at = [x, y, z]; this.dirty = false; this.group.userData.stamp = (this.group.userData.stamp ?? 0) + 1; } this.refresh(...this.at); return moved;
  }
}
// Auta zaparkowane: kafle dokładają swoje, odświeża je World.updateLod().
export const parkedCars = new CarFleet(new THREE.Group()); parkedCars.group.name = 'zaparkowane auta';
// Drzewo stojące w obrysie odsuwa auto wzdłuż miejsca albo zmienia je na najkrótsze (trees: x, z w centymetrach, jak w kaflu).
export function parkCars(list, trees = []) {
  parkedCars.add(list.map(([x, z, a]) => {
    const h = Math.abs(Math.round(x * 7.3 + z * 13.1)), k = (h * 2654435761) >>> 0, ca = Math.cos(a), sa = Math.sin(a); const taxi = (k >>> 8) % 19 === 18; let type = taxi ? CABBY[(k >>> 17) % 3] : DECK[Math.floor((k >>> 8) / 19) % DECK.length]; // ten sam warunek ma postój przy dworcu (dworzec-hala.js)
    for (let i = 0; i < trees.length; i += 2) { const dx = trees[i] / 100 - x, dz = trees[i + 1] / 100 - z; if (Math.abs(dx) > 4 || Math.abs(dz) > 4) continue; const u = dx * ca + dz * sa, v = Math.abs(dz * ca - dx * sa); if (v > 1.3) continue; let need = TYPES[type].L / 2 + 0.4 - Math.abs(u); if (need > 0.5) { type = 'mini'; need = TYPES.mini.L / 2 + 0.4 - Math.abs(u); } if (need > 0) { const m = -Math.sign(u) * Math.min(need, 0.8); x += ca * m; z += sa * m; } }
    return { x, z, a, ...carLook(type, k >>> 13, (k >>> 5) % 1024), taxi: taxi && !!TYPES[type].cab_, steer: ((k >>> 20) % 9) < 2 ? 0.35 : 0 };
  }));
}
