import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import earcut from 'earcut';
import { MeshBuilder, polygon } from './geometry.js';
import { readProps, readSlabs, slabHeight, benchBack, PROP } from '../data/props.js';
import { parkCars } from './cars.js';
import { paint, box, cyl, propMaterial, hd, isFine, softBox, turned, sweep, pipe, flat, arc } from './parts.js';
import { made, mat, withMaterial } from './przedmioty.js';
import { wallMaterial } from './surface.js';
import { worldUniforms } from './shared.js';
import { cafeMaterial } from './tkaniny.js';
import { STYLE, cafeSet, cafeCanopy } from './ogrodek.js';

const { PI, sin, cos } = Math, S2 = [-1, 1], screw = (x, y, z, axis = 'y', r = 0.008) => { const g = cyl(r, r * 1.1, 0.005, 8, 0, 0, 0); if (axis === 'x') g.rotateZ(PI / 2); if (axis === 'z') g.rotateX(PI / 2); return paint(g.translate(x, y, z), ...mat('stal', 0.45)); };
// Para modeli: prosty i dokładny (parts.js), budowane raz.
const cache = new Map(), pair = (key, make) => { if (!cache.has(key)) cache.set(key, [make(), hd(make)]); return cache.get(key); };

// Latarnia uliczna: czarny maszt 10,5 m z krótkim wysięgnikiem i płaską oprawą LED.
const MAST = [0.028, 0.03, 0.033], HEAD = { reach: 1.75, y: 10.42 };
const lamp = () => {
  const f = isFine(), out = [paint(cyl(0.125, 0.135, 1.05, 10, 0, 0.525, 0), ...MAST), paint(cyl(0.10, 0.125, 0.08, 10, 0, 1.09, 0), ...MAST), paint(cyl(0.065, 0.065, 0.22, 8, 0, 10.42, 0), ...MAST), paint(new THREE.CylinderGeometry(0.055, 0.10, 9.5, f ? 28 : 8, 1, true).translate(0, 5.65, 0), ...MAST),
    paint(new THREE.CylinderGeometry(0.035, 0.045, 1.62, f ? 18 : 6, 1, true).rotateZ(-PI / 2 + 0.06).translate(0.78, 10.42, 0), ...MAST), paint(box(0.66, 0.065, 0.26, HEAD.reach, 10.48, 0), ...MAST), paint(box(0.5, 0.02, 0.19, HEAD.reach, 10.44, 0), 3, 2.9, 2.6)]; // wartości > 2 oznaczają powierzchnię świecącą
  if (!f) out.push(paint(box(0.02, 0.32, 0.1, 0.125, 0.62, 0), 0.07));
  else { // cokół z kołnierzem i śrubami, drzwiczki wnęki bezpiecznikowej z zamkiem, naklejka z numerem słupa
    out.push(paint(turned([[0, 0], [0.215, 0], [0.22, 0.008], [0.216, 0.02], [0.155, 0.03], [0.142, 0.05], [0, 0.05]], 40), ...MAST), ...[0, 1, 2, 3].flatMap((k) => { const a = (k + 0.5) * PI / 2; return [paint(cyl(0.017, 0.017, 0.018, 6, cos(a) * 0.185, 0.032, sin(a) * 0.185), ...mat('ocynk', 0.42)), paint(cyl(0.009, 0.009, 0.04, 8, cos(a) * 0.185, 0.04, sin(a) * 0.185), ...mat('ocynk', 0.42))]; }));
    out.push(paint(sweep(arc(-0.42, 0.42, 6, (c, s) => [0.1325 * c, 0.62, 0.1325 * s]), flat(0.36, 0.006, 0.003), { up: [0, 1, 0] }), 0.045, 0.048, 0.052), paint(cyl(0.009, 0.009, 0.012, 12, 0, 0, 0).rotateZ(PI / 2).translate(0.138, 0.72, 0), ...mat('stal', 0.4)), paint(cyl(0.009, 0.009, 0.012, 12, 0, 0, 0).rotateZ(PI / 2).translate(0.138, 0.52, 0), ...mat('stal', 0.4)));
    out.push(paint(sweep(arc(-0.35, 0.35, 5, (c, s) => [0.0985 * c, 1.72, 0.0985 * s]), flat(0.09, 0.0012, 0.0004), { up: [0, 1, 0] }), ...mat('papier', 0.72, 0.62, 0.10)), paint(sweep(arc(PI - 0.5, PI + 0.6, 6, (c, s) => [0.0975 * c, 1.60, 0.0975 * s]), flat(0.15, 0.0012, 0.0004), { up: [0, 1, 0] }), ...mat('papier', 0.70, 0.69, 0.66)), paint(turned([[0.056, 10.34], [0.075, 10.34], [0.075, 10.36], [0.056, 10.365]], 24), ...MAST));
  }
  return made('lakier', mergeGeometries(out));
};
// Ławki, murki, poręcze i kosze wzdłuż osi x, w prawdziwej długości L.
const steel = mat('stal', 0.42, 0.44, 0.46), WOOD = mat('drewno', 0.32, 0.195, 0.105), IRON = mat('zeliwo', 0.03, 0.032, 0.035), STONE = mat('beton', 0.55, 0.54, 0.52);
const FRAME = mat('lakier', 0.045, 0.048, 0.052), PAPER = (c) => mat('papier', ...c), DARK = [0.055, 0.06, 0.06];
// Ławka: cztery deski na żeliwnych nogach; z oparciem po stronie −z. Oparcie nie ma kolizji, więc deskorolka dalej wjeżdża na siedzisko niskiej wersji.
const bench = (L, back) => {
  const f = isFine(), leg = L * 0.4, out = [-0.2, -0.067, 0.067, 0.2].map((z) => paint(box(L, 0.042, 0.115, 0, 0.43, z), ...WOOD)), T = [[0.60, -0.265], [0.74, -0.295]];
  if (back) out.push(...T.map(([y, z]) => paint(box(L, 0.105, 0.035, 0, 0, 0).rotateX(-0.2).translate(0, y, z), ...WOOD)));
  for (const x of [-leg, leg]) {
    if (!f) { out.push(paint(box(0.06, 0.40, 0.05, x, 0.2, 0.19), ...IRON), paint(box(0.06, 0.40, 0.05, x, 0.2, -0.19), ...IRON), paint(box(0.06, 0.035, 0.46, x, 0.395, 0), ...IRON), paint(box(0.068, 0.03, 0.5, x, 0.015, 0), ...IRON)); if (back) out.push(paint(box(0.06, 0.44, 0.04, 0, 0, 0).rotateX(-0.2).translate(x, 0.61, -0.25), ...IRON), paint(box(0.06, 0.03, 0.4, x, 0.64, -0.03), ...IRON)); continue; }
    const P = (l) => l.map(([y, z]) => [x, y, z]), cast = flat(0.034, 0.05, 0.012), U = { up: [0, 0, 1], bend: 0.09 }; // odlew: wygięte nogi, stopki ze śrubami, podłokietnik zawinięty na końcu
    out.push(paint(sweep(P([[0.012, 0.235], [0.16, 0.165], [0.392, 0.215]]), cast, U), ...IRON), paint(sweep(P(back ? [[0.012, -0.275], [0.16, -0.175], [0.42, -0.215], [0.835, -0.315]] : [[0.012, -0.235], [0.16, -0.165], [0.392, -0.215]]), cast, U), ...IRON), paint(sweep(P([[0.392, -0.225], [0.392, 0.225]]), flat(0.05, 0.034, 0.01), { up: [1, 0, 0] }), ...IRON), paint(sweep(P([[0.13, -0.18], [0.20, 0], [0.13, 0.18]]), flat(0.03, 0.02, 0.008), { up: [1, 0, 0], bend: 0.12 }), ...IRON));
    for (const z of [0.24, back ? -0.28 : -0.24]) out.push(paint(turned([[0, 0], [0.043, 0], [0.045, 0.006], [0.036, 0.016], [0, 0.018]], 20).translate(x, 0, z), ...IRON), screw(x, 0.021, z, 'y', 0.009));
    for (const z of [-0.2, -0.067, 0.067, 0.2]) for (const d of [-0.012, 0.012]) out.push(screw(x + d, 0.4525, z, 'y', 0.0065));
    if (!back) continue; out.push(paint(sweep(P([[0.41, 0.19], [0.60, 0.21], [0.655, 0.16], [0.645, -0.10], [0.665, -0.275]]), flat(0.05, 0.028, 0.012, 3), { ...U, bend: 0.06 }), ...IRON)); for (const [y, z] of T) for (const d of [-0.03, 0.03]) out.push(paint(cyl(0.007, 0.008, 0.005, 8, 0, 0, 0).rotateX(PI / 2 - 0.2).translate(x, y + d, z + 0.019 - d * 0.2), ...mat('stal', 0.45)));
  }
  return mergeGeometries(out);
};
const bollard = () => made('zeliwo', mergeGeometries(isFine() // słupek „syrenka”: toczona stopa, pierścienie i kula
  ? [paint(turned([[0, 0], [0.088, 0], [0.09, 0.012], [0.086, 0.06], [0.074, 0.085], [0.066, 0.10], [0.062, 0.13], [0.055, 0.15], [0.050, 0.45], [0.044, 0.66], [0.052, 0.672], [0.063, 0.684], [0.0645, 0.70], [0.063, 0.716], [0.052, 0.728], [0.043, 0.74], [0.040, 0.82], [0.046, 0.834], [0.050, 0.846], [0.044, 0.858], [0.030, 0.866]], 28), 0.05, 0.052, 0.055), paint(new THREE.SphereGeometry(0.075, 28, 20).translate(0, 0.92, 0), ...mat('lakier', 0.82, 0.58, 0.08))]
  : [paint(cyl(0.04, 0.055, 0.86, 8, 0, 0.43, 0), 0.05, 0.052, 0.055), paint(cyl(0.062, 0.062, 0.04, 8, 0, 0.7, 0), 0.05, 0.052, 0.055), paint(cyl(0.075, 0.085, 0.1, 8, 0, 0.05, 0), 0.05, 0.052, 0.055), paint(new THREE.SphereGeometry(0.075, 8, 6).translate(0, 0.92, 0), ...mat('lakier', 0.82, 0.58, 0.08))]));
const column = () => { const f = isFine(), G = [0.14, 0.2, 0.17], body = [paint(cyl(0.58, 0.58, 2.5, f ? 56 : 20, 0, 1.6, 0), ...mat('papier', 0.9))]; // słup ogłoszeniowy
  if (!f) return made('lakier', mergeGeometries([...body, paint(cyl(0.62, 0.66, 0.35, 20, 0, 0.175, 0), ...mat('beton', 0.25, 0.27, 0.26)), paint(cyl(0.72, 0.64, 0.22, 20, 0, 2.95, 0), ...G), paint(cyl(0.05, 0.66, 0.42, 20, 0, 3.27, 0), ...G)]));
  return made('lakier', mergeGeometries([...body, paint(turned([[0, 0], [0.655, 0], [0.662, 0.012], [0.655, 0.10], [0.632, 0.13], [0.622, 0.30], [0.612, 0.335], [0.58, 0.35]], 56), ...mat('beton', 0.25, 0.27, 0.26)), paint(turned([[0.58, 2.80], [0.61, 2.805], [0.622, 2.83], [0.618, 2.85], [0.64, 2.87], [0.66, 2.93], [0.70, 2.985], [0.722, 3.03], [0.722, 3.055], [0.70, 3.066], [0.64, 3.08], [0.52, 3.15], [0.36, 3.26], [0.20, 3.385], [0.09, 3.46], [0.055, 3.475], [0.05, 3.50], [0.062, 3.525], [0.058, 3.56], [0.03, 3.585], [0, 3.59]], 56), ...G),
    ...Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * 2 * PI; return paint(sweep([[cos(a) * 0.715, 3.066, sin(a) * 0.715], [cos(a) * 0.50, 3.166, sin(a) * 0.50], [cos(a) * 0.20, 3.392, sin(a) * 0.20]], flat(0.014, 0.012, 0.004), { up: [0, 1, 0] }), ...G); })])); };
const LX = [-2, -0.67, 0.67, 2];
const shelter = () => { // tył w osi x, dach w stronę +z; szyby osobno (GLASS), plakaty i rozkład w street.js
  const f = isFine(), out = [...LX.map((x) => paint(box(0.06, 2.42, 0.06, x, 1.21, 0), ...FRAME)), ...[-2, 0.67].map((x) => paint(box(0.05, 0.05, 1.5, x, 2.40, 0.7), ...FRAME)), ...[0.32, 2.05].map((y) => paint(box(4, 0.045, 0.045, 0, y, 0), ...FRAME)),
    ...[1.56, -0.13].map((z) => paint(box(4.36, 0.13, 0.07, 0, 2.46, z), ...FRAME)), ...[-2.16, 2.16].map((x) => paint(box(0.07, 0.13, 1.7, x, 2.46, 0.71), ...FRAME)), paint(box(3.6, 0.03, 0.09, 0, 2.40, 0.72), 3, 2.9, 2.6), paint(box(4.3, 0.04, 0.05, 0, 2.43, 0.72), ...FRAME),
    paint(box(0.115, 1.98, 1.28, 2, 1.28, 0.65), ...FRAME), paint(box(0.13, 0.3, 1.2, 2, 0.15, 0.65), ...FRAME), ...[0.2, 0.33, 0.46].map((z) => paint(box(2.3, 0.04, 0.11, -0.55, 0.48, z), ...WOOD))];
  if (!f) return made('lakier', mergeGeometries([...out, ...[-1.5, 0.4].map((x) => paint(box(0.05, 0.46, 0.34, x, 0.23, 0.32), ...FRAME))]));
  for (const x of [-1.5, -0.55, 0.4]) out.push(paint(sweep([[x, 0.33, 0.02], [x, 0.44, 0.10], [x, 0.448, 0.50]], flat(0.03, 0.045, 0.008), { up: [0, 1, 0], bend: 0.08 }), ...FRAME), ...[0.2, 0.33, 0.46].map((z) => screw(x, 0.5015, z, 'y', 0.007))); // wsporniki siedziska wychodzą ze słupków
  for (const x of LX) { out.push(paint(box(0.16, 0.012, 0.16, x, 0.006, 0), ...FRAME), ...[[-1, -1], [1, 1], [-1, 1], [1, -1]].map(([a, b]) => screw(x + a * 0.058, 0.014, b * 0.058, 'y', 0.009))); for (const y of [0.55, 1.18, 1.82]) for (const k of S2) if (Math.abs(x + k * 0.05) < 2.01) out.push(paint(cyl(0.017, 0.017, 0.02, 14, 0, 0, 0).rotateX(PI / 2).translate(x + k * 0.05, y, 0.004), ...steel)); } // uchwyty szyb
  out.push(paint(pipe([[-1.98, 2.36, 1.50], [-1.98, 2.32, 1.50], [1.98, 2.32, 1.50], [1.98, 2.36, 1.50]], 0.008, 0.02), ...FRAME), paint(box(0.012, 1.72, 1.13, 2.0605, 1.28, 0.65), 0.02), paint(box(0.012, 1.72, 1.13, 1.9395, 1.28, 0.65), 0.02), paint(box(0.13, 0.02, 1.30, 2, 2.275, 0.65), ...steel), paint(pipe([[-1.96, 2.41, -0.06], [-1.96, 0.12, -0.06], [-1.96, 0.05, -0.12]], 0.022, 0.05), ...FRAME));
  return made('lakier', mergeGeometries(out));
};
const rack = () => { const C = [0.5, 0.52, 0.54]; return made('ocynk', mergeGeometries(isFine() // stojak rowerowy: gięta rura na dwóch stopach
  ? [paint(pipe([[-0.4, 0.006, 0], [-0.4, 0.79, 0], [0.4, 0.79, 0], [0.4, 0.006, 0]], 0.0245, 0.14, 20), ...C), paint(pipe([[-0.4, 0.34, 0], [0.4, 0.34, 0]], 0.014), ...C), ...S2.flatMap((k) => [paint(cyl(0.075, 0.078, 0.009, 24, k * 0.4, 0.0045, 0), ...C), ...[0, 1, 2, 3].map((q) => screw(k * 0.4 + cos((q + 0.5) * PI / 2) * 0.055, 0.0105, sin((q + 0.5) * PI / 2) * 0.055))])]
  : [...[-0.4, 0.4].map((x) => paint(box(0.045, 0.78, 0.045, x, 0.39, 0), ...C)), paint(box(0.845, 0.045, 0.045, 0, 0.79, 0), ...C)])); };
const locker = (L) => { // paczkomat: skrytki w rzędach różnej wysokości, w środku kolumna z ekranem
  const f = isFine(), out = [paint(box(L, 2.05, 0.6, 0, 1.03, 0), 0.72, 0.62, 0.12), paint(box(L * 1.02, 0.08, 0.72, 0, 2.1, 0.04), 0.1)];
  if (!f) return made('lakier', mergeGeometries([...out, ...Array.from({ length: 8 }, (_, i) => paint(box(0.105 * L, 1.8, 0.01, (-0.43 + i * 0.123) * L, 1.05, 0.305), 0.52, 0.53, 0.54)), ...[0.45, 0.8, 1.15, 1.5].map((y) => paint(box(0.98 * L, 0.012, 0.012, 0, y, 0.308), 0.2))]));
  const n = Math.round(L / 0.48), w = (L - 0.06) / n, mid = n >> 1;
  for (let i = 0; i < n; i++) {
    const x = -L / 2 + 0.03 + (i + 0.5) * w; if (i === mid) { // ekran, czytnik i klawiatura
      out.push(paint(box(w - 0.016, 1.84, 0.016, x, 1.07, 0.304), 0.62, 0.53, 0.10), paint(box(0.30, 0.22, 0.014, 0, 0, 0).rotateX(-0.12).translate(x, 1.42, 0.318), ...mat('plastik', 0.02)), paint(box(0.255, 0.165, 0.004, 0, 0, 0).rotateX(-0.12).translate(x, 1.424, 0.3265), ...mat('zwykly', 0.05, 0.10, 0.16)), paint(box(0.12, 0.05, 0.02, x, 1.20, 0.314), ...mat('plastik', 0.03)), paint(box(0.09, 0.09, 0.016, x, 1.08, 0.314), ...steel), paint(box(w - 0.06, 0.05, 0.10, 0, 0, 0).translate(x, 1.62, 0.34), 0.1)); continue; }
    let y = 0.15; for (const h of [0.41, 0.19, 0.19, 0.38, 0.08 + 0.11 * (i % 2), 0.19, 0.19, 0.30 - 0.11 * (i % 2)]) { out.push(paint(box(w - 0.014, h - 0.012, 0.018, x, y + h / 2, 0.303), 0.52, 0.53, 0.54), paint(box(0.016, 0.034, 0.008, x + w / 2 - 0.035, y + h / 2, 0.3145), ...mat('plastik', 0.03))); y += h; }
  }
  out.push(paint(box(L + 0.01, 0.10, 0.02, 0, 0.055, 0.29), 0.05), paint(box(L * 0.96, 0.012, 0.05, 0, 2.055, 0.375), 3, 2.9, 2.6), ...S2.map((k) => paint(box(0.006, 1.8, 0.50, k * (L / 2 + 0.002), 1.05, 0), 0.66, 0.565, 0.11))); return made('lakier', mergeGeometries(out));
};
const kiosk = (L) => { // przeszklony z trzech stron, z tyłu żaluzja i drzwi
  const f = isFine(), K = [0.13, 0.16, 0.165], out = [paint(box(L, 0.55, 2.1, 0, 0.275, 0), 0.10, 0.12, 0.125), paint(box(0.98 * L, 1.6, 2.04, 0, 1.35, 0), ...mat('zwykly', 0.035, 0.045, 0.05)), paint(box(1.07 * L, 0.34, 2.35, 0, 2.32, 0.06), ...K), paint(box(1.09 * L, 0.05, 2.41, 0, 2.52, 0.06), 0.30, 0.31, 0.31), paint(box(0.9 * L, 0.16, 0.02, 0, 2.32, 1.24), 3, 2.9, 2.6),
    ...[-0.485, 0.485].flatMap((x) => [-1.02, 1.02].map((z) => paint(box(0.098, 1.62, 0.09, x * L, 1.35, z), ...K))), ...[-0.2, 0.2].map((x) => paint(box(0.045, 1.6, 0.05, x * L, 1.35, 1.03), ...K)), paint(box(1.02 * L, 0.05, 0.4, 0, 0.98, 1.16), 0.45, 0.46, 0.46),
    ...Array.from({ length: 24 }, (_, i) => { const c = [[0.26, 0.05, 0.04], [0.32, 0.25, 0.09], [0.05, 0.12, 0.22], [0.40, 0.39, 0.35], [0.07, 0.15, 0.11], [0.20, 0.09, 0.14]][(i * 5 + (i >> 3)) % 6]; return paint(box(0.075 * L, 0.27, 0.012, (-0.42 + (i % 8) * 0.12) * L, 1.20 + (i >> 3) * 0.33, 1.026), ...PAPER(c)); }),
    ...S2.flatMap((k) => Array.from({ length: 10 }, (_, i) => paint(box(0.017, 0.27, 0.2, k * 0.493 * L, 1.25 + (i >= 5 ? 0.42 : 0), -0.62 + (i % 5) * 0.31), ...PAPER([[0.36, 0.35, 0.31], [0.22, 0.06, 0.05], [0.07, 0.14, 0.21], [0.29, 0.22, 0.08]][(i * 3 + k + 1) % 4])))),
    ...Array.from({ length: 7 }, (_, i) => paint(box(0.42 * L, 0.05, 0.02, 0.22 * L, 0.75 + i * 0.2, -1.03), 0.20, 0.23, 0.235)), paint(box(0.3 * L, 1.95, 0.02, -0.25 * L, 1.0, -1.055), 0.15, 0.18, 0.19), paint(box(0.034, 0.14, 0.05, -0.13 * L, 1.05, -1.08), 0.5)];
  if (f) { // okienko sprzedaży, lada na wspornikach, obróbki, klimatyzator na dachu, kasetony cokołu
    out.push(...[-1, 0, 1].map((k) => paint(sweep([[k * 0.42 * L, 0.72, 1.06], [k * 0.42 * L, 0.80, 1.12], [k * 0.42 * L, 0.952, 1.33]], flat(0.03, 0.012, 0.004), { up: [1, 0, 0] }), ...K)), ...[-0.33, 0, 0.33].map((x) => paint(box(0.30 * L, 0.40, 0.012, x * L, 0.28, 1.052), 0.12, 0.145, 0.15)), paint(box(0.36 * L, 0.03, 0.035, 0, 1.62, 1.045), ...steel), paint(pipe([[-0.53 * L, 2.545, 1.24], [0.53 * L, 2.545, 1.24]], 0.012), ...steel));
    out.push(paint(box(0.82, 0.30, 0.55, 0.28 * L, 2.70, -0.4), ...mat('blacha', 0.60, 0.61, 0.60)), paint(cyl(0.20, 0.20, 0.03, 24, 0.28 * L, 2.86, -0.4), ...mat('plastik', 0.05)), ...[0.4, 0.8, 1.6].map((y) => paint(cyl(0.012, 0.012, 0.08, 10, -0.398 * L, y, -1.068), ...steel)), ...Array.from({ length: 24 }, (_, i) => paint(box(0.042 * L, 0.018, 0.004, (0.052 + (i % 8) * 0.048) * L, 0.62 + (i >> 3) * 0.022, -1.052), 0.05)));
  }
  return made('lakier', mergeGeometries(out));
};
const post = () => { const f = isFine(), R = [0.62, 0.05, 0.06]; // skrzynka pocztowa
  if (!f) return made('lakier', mergeGeometries([paint(box(0.45, 0.8, 0.36, 0, 0.9, 0), ...R), paint(cyl(0.05, 0.05, 0.5, 6, 0, 0.25, 0), 0.2), paint(box(0.3, 0.03, 0.02, 0, 1.15, 0.185), 0.05)]));
  return made('lakier', mergeGeometries([paint(softBox(0.45, 0.78, 0.36, 0.035).translate(0, 0.89, 0), ...R), paint(softBox(0.47, 0.055, 0.385, 0.02).translate(0, 1.285, 0.006), ...R), paint(cyl(0.05, 0.05, 0.5, 6, 0, 0.25, 0), 0.2), paint(cyl(0.12, 0.13, 0.02, 24, 0, 0.01, 0), 0.2), paint(box(0.30, 0.032, 0.012, 0, 1.15, 0.182), 0.03), paint(sweep([[-0.165, 1.175, 0.18], [-0.165, 1.185, 0.205], [-0.165, 1.168, 0.225]].map(([x, y, z]) => [x, y, z]), flat(0.33, 0.004, 0.0015), { up: [1, 0, 0] }).translate(0.165, 0, 0), ...R),
    paint(box(0.36, 0.40, 0.008, 0, 0.80, 0.181), 0.56, 0.045, 0.054), paint(box(0.14, 0.19, 0.004, 0.0, 0.86, 0.187), ...mat('papier', 0.72, 0.70, 0.64)), ...[0.92, 0.90, 0.88, 0.85, 0.83, 0.81].map((y) => paint(box(0.10, 0.004, 0.0045, 0, y, 0.188), 0.12)), paint(cyl(0.011, 0.011, 0.012, 14, 0, 0, 0).rotateX(PI / 2).translate(0.145, 0.72, 0.188), ...steel), ...S2.map((k) => paint(cyl(0.008, 0.008, 0.07, 10, -0.178, 0.80 + k * 0.15, 0.184), ...R))])); };
const billboard = (L) => made('lakier', mergeGeometries([paint(box(L, 2.2, 0.16, 0, 3.0, 0), ...mat('papier', 0.9)), paint(box(1.03 * L, 0.1, 0.22, 0, 1.88, 0), 0.15), paint(box(1.03 * L, 0.1, 0.22, 0, 4.1, 0), 0.15), paint(cyl(0.16, 0.28, 1.9, 8, 0, 0.95, 0), 0.2), ...(isFine() ? [paint(turned([[0, 0], [0.42, 0], [0.425, 0.02], [0.30, 0.04], [0, 0.04]], 32), 0.2), ...[0, 1, 2, 3, 4, 5].map((k) => screw(cos(k * PI / 3) * 0.355, 0.045, sin(k * PI / 3) * 0.355, 'y', 0.018)), ...S2.map((k) => paint(box(0.05, 2.24, 0.20, k * (L / 2 + 0.03), 3.0, 0), 0.15)), ...S2.flatMap((k) => [-0.3, 0.3].map((x) => paint(pipe([[x * L, 4.14, k * 0.05], [x * L, 4.22, k * 0.30], [x * L, 4.18, k * 0.46]], 0.014, 0.06), 0.15))), ...S2.flatMap((k) => [-0.3, 0.3].map((x) => paint(box(0.34, 0.05, 0.10, x * L, 4.165, k * 0.47), 0.12)))] : [])]));
const bin = () => { // kosz uliczny: walec z daszkiem na czterech wspornikach
  const f = isFine(), q = 0.42, W = 0.42; if (!f) return made('lakier', mergeGeometries([paint(new THREE.CylinderGeometry(0.48 * q, 0.48 * q, 0.76, 14).translate(0, 0.44, 0), ...DARK), paint(new THREE.CylinderGeometry(0.42 * q, 0.42 * q, 0.08, 12).translate(0, 0.04, 0), 0.03), ...[0.2, 0.68].map((y) => paint(new THREE.CylinderGeometry(0.492 * q, 0.492 * q, 0.03, 14, 1, true).translate(0, y, 0), ...steel)),
    ...[0, 1, 2, 3].map((k) => paint(box(0.12 * W, 0.17, 0.05 * W, 0, 0.9, 0.44 * W).rotateY(k * PI / 2), ...DARK)), paint(new THREE.CylinderGeometry(0.30 * q, 0.51 * q, 0.09, 14).translate(0, 1.02, 0), ...DARK), paint(new THREE.CylinderGeometry(0.40 * q, 0.40 * q, 0.02, 12).translate(0, 0.83, 0), 0.008)]));
  const out = [paint(turned([[0, 0], [0.155, 0], [0.158, 0.008], [0.158, 0.028], [0.150, 0.034], [0.150, 0.066], [0.185, 0.072], [0.2005, 0.085]], 40), ...DARK), paint(turned([[0.196, 0.08], [0.2, 0.09], [0.2, 0.80], [0.2065, 0.806], [0.208, 0.818], [0.203, 0.828], [0.192, 0.828], [0.188, 0.80], [0.186, 0.60]], 40), ...DARK), paint(cyl(0.186, 0.186, 0.004, 32, 0, 0.70, 0), ...mat('plastik', 0.012)),
    ...[0.2, 0.68].map((y) => paint(turned([[0.2, y - 0.017], [0.2055, y - 0.014], [0.2065, y], [0.2055, y + 0.014], [0.2, y + 0.017]], 40), ...steel)),
    ...Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * 2 * PI; return paint(sweep([[cos(a) * 0.2, 0.235, sin(a) * 0.2], [cos(a) * 0.2, 0.645, sin(a) * 0.2]], flat(0.011, 0.007, 0.003, 1), { up: [-sin(a), 0, cos(a)] }), ...DARK); }), // pionowe żebra płaszcza
    paint(turned([[0, 0.965], [0.20, 0.965], [0.2135, 0.972], [0.215, 0.985], [0.205, 1.0], [0.17, 1.022], [0.12, 1.045], [0.06, 1.058], [0, 1.062]], 40), ...DARK), paint(cyl(0.055, 0.055, 0.008, 24, 0, 1.063, 0), ...steel),
    ...[0, 1, 2, 3].map((k) => { const a = (k + 0.0) * PI / 2; return paint(sweep([[sin(a) * 0.19, 0.76, cos(a) * 0.19], [sin(a) * 0.19, 0.975, cos(a) * 0.19]], flat(0.05, 0.007, 0.002), { up: [cos(a), 0, -sin(a)] }), ...DARK); }), paint(sweep(arc(0.35, 0.95, 5, (c, s) => [0.2015 * c, 0.44, 0.2015 * s]), flat(0.11, 0.0014, 0.0005), { up: [0, 1, 0] }), ...mat('papier', 0.62, 0.60, 0.56)), paint(cyl(0.010, 0.010, 0.014, 12, 0, 0, 0).rotateX(PI / 2).translate(0, 0.755, 0.204), ...steel)];
  // Worek wywinięty na krawędź i kilka śmieci w środku.
  out.push(paint(turned([[0.187, 0.70], [0.189, 0.82], [0.198, 0.833], [0.212, 0.826], [0.211, 0.79], [0.2095, 0.772]], 36), ...mat('plastik', 0.045, 0.05, 0.055)), paint(cyl(0.034, 0.026, 0.10, 16, 0, 0, 0).rotateZ(1.1).rotateY(0.6).translate(0.05, 0.75, 0.03), ...mat('papier', 0.62, 0.60, 0.55)), paint(box(0.13, 0.05, 0.09, 0, 0, 0).rotateZ(0.3).rotateY(1.9).translate(-0.06, 0.735, -0.05), ...mat('papier', 0.42, 0.30, 0.17)));
  return made('lakier', mergeGeometries(out));
};
const ledge = (L) => made('beton', mergeGeometries([paint(box(L, 0.40, 0.68, 0, 0.2, 0), ...STONE), paint(box(L, 0.025, 0.7, 0, 0.4075, 0), 0.48, 0.47, 0.46), ...[-0.34, 0.34].map((z) => paint(box(L, 0.035, 0.03, 0, 0.405, z), ...mat('stal', 0.75, 0.68, 0.45)))]));
const rail = (L) => { const f = isFine(), n = f ? Math.max(3, Math.round(L / 2) + 1) : 3; return made('lakier', mergeGeometries([paint(f ? softBox(L, 0.06, 0.06, 0.007, 2).translate(0, 0.37, 0) : box(L, 0.06, 0.06, 0, 0.37, 0), 0.72, 0.16, 0.1), ...Array.from({ length: n }, (_, i) => (-0.46 + (0.92 * i) / (n - 1)) * L).flatMap((x) => [paint(box(0.045, 0.34, 0.045, x, 0.17, 0), 0.3, 0.3, 0.32), paint(box(0.16, 0.012, 0.3, x, 0.006, 0), 0.3, 0.3, 0.32), ...(f ? [-0.11, 0.11].map((z) => screw(x, 0.015, z, 'y', 0.011)) : [])])])); };
// Model danego przedmiotu: długość w metrach albo wariant. Bez wpisu typ rysuje street.js.
const MODEL = { [PROP.LEDGE]: ledge, [PROP.RAIL]: rail, [PROP.BOLLARD]: bollard, [PROP.COLUMN]: column, [PROP.SHELTER]: shelter, [PROP.RACK]: rack, [PROP.LOCKER]: locker, [PROP.KIOSK]: kiosk, [PROP.POST]: post, [PROP.BILLBOARD]: billboard, [PROP.BIN]: bin };
const GLASS = mergeGeometries([new THREE.BoxGeometry(3.94, 1.70, 0.012).translate(0, 1.18, 0), new THREE.BoxGeometry(4.26, 0.014, 1.66).translate(0, 2.49, 0.71), new THREE.BoxGeometry(0.012, 1.70, 1.0).translate(-2, 1.18, 0.55)]);
const glassMaterial = new THREE.MeshLambertMaterial({ color: '#9fc0c4', transparent: true, opacity: 0.22, depthWrite: false });
const CLOTH = ['#e9e2d0', '#e9e2d0', '#a63c34', '#3d6b57', '#d9a441'].map((c) => new THREE.Color(c));
const POSTER = ['#d8cfae', '#b7c7cf', '#d3a79a', '#c9c3d6', '#b9cdb4', '#d9d9d6'].map((c) => new THREE.Color(c));

export const lampMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
lampMaterial.onBeforeCompile = (sh) => {
  withMaterial(sh);
  sh.uniforms.uLamps = worldUniforms.uLamps;
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLamps;')
    .replace('#include <color_fragment>', '#include <color_fragment>\nbool head = vColor.r > 2.; if (head) diffuseColor.rgb = vec3(0.7);')
    .replace('#include <opaque_fragment>', 'if (head) outgoingLight += vec3(3.2, 2.1, 1.1) * uLamps;\n#include <opaque_fragment>');
};
// Plama światła na ziemi: dodawana do nawierzchni, widoczna tylko nocą.
const poolMaterial = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uLamps: worldUniforms.uLamps },
  vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
  fragmentShader: 'varying vec2 p; uniform float uLamps; void main(){ float d = length(p); gl_FragColor = vec4(vec3(1., 0.62, 0.30) * pow(max(0., 1. - d), 1.7) * 0.12 * uLamps, 1.); }',
});
// Poświata wokół oprawy.
const glowMaterial = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uLamps: worldUniforms.uLamps },
  vertexShader: 'void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp(2600. / -v.z, 3., 260.); }',
  fragmentShader: 'uniform float uLamps; void main(){ float d = length(gl_PointCoord - 0.5) * 2.; if (d > 1. || uLamps < 0.01) discard; gl_FragColor = vec4(vec3(1., 0.70, 0.38) * (pow(1. - d, 3.) * 0.75 + smoothstep(0.16, 0.05, d)) * uLamps, 1.); }',
});
const POOL = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2);

const o = new THREE.Object3D(); let here = []; // perony kafla, gdy rysujemy ławki i kosze
function instances(geometry, material, list, shadow, each) {
  const m = new THREE.InstancedMesh(geometry, material, list.length);
  list.forEach((it, i) => { o.scale.setScalar(1); o.position.set(it[0], slabHeight(here, it[0], it[1]), it[1]); o.rotation.set(0, -it[2], 0); each?.(it, i, m); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.castShadow = shadow; m.receiveShadow = shadow; m.computeBoundingSphere();
  return m;
}
// Sztuki z parą modeli; hdAt: skąd widać dokładny, at: skąd widać prosty.
const doubled = ([near, fine], material, list, at, hdAt, each) => { const m = instances(near, material, list, true, each); m.userData.lod = { at, near, far: null, hd: fine, hdAt }; return m; };
const triples = (f) => { const out = []; for (let i = 0; i < (f?.length ?? 0); i += 3) out.push([f[i] / 100, f[i + 1] / 100, f[i + 2] / 1000]); return out; };

// Latarnia parkowa: niski słup z kloszem.
const parkLamp = () => { const G = [0.13, 0.15, 0.15]; return made('lakier', mergeGeometries(isFine()
  ? [paint(turned([[0, 0], [0.105, 0], [0.108, 0.01], [0.105, 0.06], [0.088, 0.09], [0.080, 0.42], [0.074, 0.45], [0.082, 0.465], [0.082, 0.48], [0.068, 0.50], [0.042, 3.62], [0.058, 3.635], [0.070, 3.66], [0.105, 3.675], [0.13, 3.685], [0.128, 3.70]], 28), ...G), paint(turned([[0.128, 3.70], [0.150, 3.75], [0.176, 3.84], [0.196, 3.94], [0.2, 4.0], [0.196, 4.022]], 32), 3, 2.9, 2.6), paint(turned([[0.19, 4.02], [0.245, 4.02], [0.252, 4.028], [0.250, 4.036], [0.20, 4.062], [0.12, 4.098], [0.062, 4.118], [0.04, 4.125], [0.03, 4.14], [0.026, 4.165], [0, 4.175]], 36), ...G),
    ...[0, 1, 2].map((k) => { const a = (k * 2 * PI) / 3; return paint(sweep([[cos(a) * 0.135, 3.69, sin(a) * 0.135], [cos(a) * 0.186, 3.84, sin(a) * 0.186], [cos(a) * 0.21, 4.03, sin(a) * 0.21]], flat(0.012, 0.007, 0.002), { up: [-sin(a), 0, cos(a)] }), ...G); }), paint(sweep(arc(-0.35, 0.35, 4, (c, s) => [0.0815 * c, 0.27, 0.0815 * s]), flat(0.22, 0.005, 0.002), { up: [0, 1, 0] }), 0.10, 0.12, 0.12)]
  : [paint(cyl(0.04, 0.07, 3.7, 8, 0, 1.85, 0), ...G), paint(cyl(0.2, 0.13, 0.34, 10, 0, 3.85, 0), 3, 2.9, 2.6), paint(cyl(0.06, 0.25, 0.1, 10, 0, 4.07, 0), ...G)])); };

// Płoty, murki i perony jako jedna siatka na kafel; żywopłoty buduje hedge.js.
function buildBarriers(tile) {
  const mb = new MeshBuilder(), C = { f: new THREE.Color('#3b4044'), w: new THREE.Color('#9d978b'), foot: new THREE.Color('#77736a'), cap: new THREE.Color('#b4aea1'), slab: new THREE.Color('#b9b4aa'), edge: new THREE.Color('#d8d2c2') };
  const prism = (r, y0, y1, col, topCol = col) => { // r przeciwnie do wskazówek w (x, z), jak obrysy budynków
    r.forEach((p, i) => { const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [(q[1] - p[1]) / L, 0, -(q[0] - p[0]) / L], v = (P, y) => mb.vert(P[0], y, P[1], ...n, col), a = v(p, y0), b = v(p, y1), c = v(q, y1), d = v(q, y0); mb.tri(a, b, c); mb.tri(a, c, d); });
    polygon(mb, earcut, [r], y1, topCol, []);
  };
  const strip = (a, b, w, y0, y1, col) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / L) * w / 2, nz = ((b[0] - a[0]) / L) * w / 2; prism([[a[0] - nx, a[1] - nz], [b[0] - nx, b[1] - nz], [b[0] + nx, b[1] + nz], [a[0] + nx, a[1] + nz]], y0, y1, col); };
  // Murek: trzon z cokołem i wystającą czapą, narożniki ścięte wspólnie, żeby nie było między odcinkami szpar.
  const wall = (f) => {
    const p = []; for (let i = 0; i < f.p.length; i += 2) { const q = [f.p[i] / 100, f.p[i + 1] / 100], l = p[p.length - 1]; if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 0.05) p.push(q); }
    if (p.length < 2) return; const n = p.length, h = f.h / 100, shut = n > 3 && Math.hypot(p[0][0] - p[n - 1][0], p[0][1] - p[n - 1][1]) < 0.06, dir = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; };
    const N = p.map((q, i) => { const a = i ? dir(p[i - 1], q) : shut ? dir(p[n - 2], q) : dir(q, p[1]), b = i < n - 1 ? dir(q, p[i + 1]) : shut ? dir(q, p[1]) : a, k = 1 / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]); return [(a[0] + b[0]) * k, (a[1] + b[1]) * k]; });
    for (let i = 1; i < n; i++) for (const [w, y0, y1, c] of [[0.125, 0.07, h - 0.07, C.w], [0.14, 0, 0.07, C.foot], [0.165, h - 0.07, h, C.cap]]) { const at = (j, e) => [p[j][0] + N[j][0] * w * e, p[j][1] + N[j][1] * w * e]; prism([at(i - 1, -1), at(i, -1), at(i, 1), at(i - 1, 1)], y0, y1, c); }
  };
  for (const f of tile.fences ?? []) if (f.k === 'w') wall(f); else if (f.k !== 'h') for (let i = 2; i < f.p.length; i += 2) {
    const a = [f.p[i - 2] / 100, f.p[i - 1] / 100], b = [f.p[i] / 100, f.p[i + 1] / 100], h = f.h / 100, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    strip(a, b, 0.05, h - 0.05, h, C.f); strip(a, b, 0.05, 0.1, 0.15, C.f);
    const n = Math.max(1, Math.round(L / 0.32)), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (let k = 0; k <= n; k++) { const w = k % 7 ? 0.011 : 0.03, m = at(k / n), e = [((b[0] - a[0]) / L) * w, ((b[1] - a[1]) / L) * w]; strip([m[0] - e[0], m[1] - e[1]], [m[0] + e[0], m[1] + e[1]], w * 2, 0, h, C.f); }
  }
  const g = mb.build(); if (!g) return null;
  const m = new THREE.Mesh(g, wallMaterial); m.castShadow = m.receiveShadow = true;
  return m;
}

export function buildFurniture(tile) {
  here = [];
  const out = [], barriers = buildBarriers(tile), park = triples(tile.parkLamps);
  if (barriers) out.push(barriers);
  if (park.length) {
    out.push(doubled(pair('parkowa', parkLamp), lampMaterial, park, 1e4, 34));
    const p = instances(POOL, poolMaterial, park, false, () => { o.position.y = 0.13; o.scale.setScalar(12); }); p.renderOrder = 5; out.push(p);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(park.flatMap((l) => [l[0], 3.85, l[1]]), 3)); g.computeBoundingSphere();
    const glow = new THREE.Points(g, glowMaterial); glow.renderOrder = 6; out.push(glow);
  }
  const lamps = triples(tile.lamps), cars = triples(tile.cars);
  if (lamps.length) {
    out.push(doubled(pair('latarnia', lamp), lampMaterial, lamps, 1e4, 34));
    const pools = instances(POOL, poolMaterial, lamps, false, (l) => { o.position.x += Math.cos(l[2]) * 2; o.position.z += Math.sin(l[2]) * 2; o.position.y = 0.13; o.scale.setScalar(16); }); // nad krawężnikiem
    pools.renderOrder = 5; out.push(pools);
    const p = new Float32Array(lamps.flatMap((l) => [l[0] + Math.cos(l[2]) * HEAD.reach, HEAD.y, l[1] + Math.sin(l[2]) * HEAD.reach])), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.computeBoundingSphere();
    const glow = new THREE.Points(g, glowMaterial); glow.renderOrder = 6; out.push(glow);
  }
  const props = readProps(tile.props);
  const group = (list, key) => { const by = new Map(); for (const p of list) { const k = key(p); if (!by.has(k)) by.set(k, []); by.get(k).push(p); } return by; }, spot = (p) => Math.abs(Math.round((p[0] + p[1]) / 12)); // jeden ogródek = jedna barwa i jeden komplet mebli
  for (const type of Object.values(PROP)) {
    const list = props.filter((p) => p.type === type).map((p) => [p.x, p.z, p.a, p.len]); if (!list.length) continue;
    here = type === PROP.BENCH || type === PROP.BIN ? readSlabs(tile.slabs) : [];
    if (type === PROP.BENCH) { // część ławek ma oparcie; ławka miejscówki (2,4 m) zostaje niska, bo jeździ po niej deska
      for (const [k, l] of group(list, (p) => `${p[3]},${+benchBack(p[0], p[1], p[3])}`)) { const [L, back] = k.split(',').map(Number); out.push(doubled(pair(`ławka ${k}`, () => bench(L, !!back)), propMaterial, l, 220, 30)); }
    } else if (type === PROP.CAFE) {
      for (const [k, l] of group(list, (p) => spot(p) % STYLE.length)) {
        out.push(doubled(pair(`ogródek ${k}`, () => cafeSet(k)), propMaterial, l, 380, 26), doubled(pair(`parasol ${k}`, () => cafeCanopy(k)), cafeMaterial, l, 380, 42, (p, i, mesh) => mesh.setColorAt(i, CLOTH[spot(p) % CLOTH.length])));
      }
    } else if (MODEL[type]) { // pozostałe typy składa street.js
      if (type === PROP.SHELTER) { const g = instances(GLASS, glassMaterial, list, false); g.userData.lod = { at: 160, near: GLASS, far: null }; g.renderOrder = 2; out.push(g); }
      const poster = type === PROP.COLUMN || type === PROP.BILLBOARD, lit = type === PROP.SHELTER || type === PROP.KIOSK || type === PROP.LOCKER, reach = { [PROP.BOLLARD]: 170, [PROP.RACK]: 200, [PROP.BIN]: 260 }[type] ?? 700, fine = { [PROP.BOLLARD]: 26, [PROP.RACK]: 26, [PROP.BIN]: 28, [PROP.COLUMN]: 45, [PROP.BILLBOARD]: 45, [PROP.SHELTER]: 40, [PROP.KIOSK]: 40 }[type] ?? 34;
      for (const [L, l] of group(list, (p) => p[3])) out.push(doubled(pair(`${type} ${L}`, () => MODEL[type](L)), lit ? lampMaterial : propMaterial, l, reach, fine, poster ? (p, i, mesh) => mesh.setColorAt(i, POSTER[Math.abs(Math.round(p[0] * 3 + p[1])) % POSTER.length]) : null));
    }
  }
  if (cars.length) parkCars(cars, tile.trees); // rysuje je wspólne stado z poziomami szczegółów
  return out;
}
