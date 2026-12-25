import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { readProps, signalLenses, PROP, ENTRANCE_WIDTH } from '../data/props.js';
import { SIGNS } from '../data/streetscape.js';
import { paint, box, cyl, propMaterial, hd, isFine, softBox, turned, sweep, pipe, flat, round, arc } from './parts.js';
import { made, mat } from './przedmioty.js';
import { printAtlas, PrintBuilder, ART, TIMETABLE_CELL } from './print.js';
import { buildHedges } from './hedge.js';
import { fotoUv, fotoCrop, fotoOn, LOOK } from './grafiki.js';
import { PLAKATY, SZEROKIE, hang } from '../data/grafiki.js';
import { unpack } from '../data/load.js';
import { FENCE_WIDTH } from '../data/props.js';
import { gateAt } from '../landmarks/metro.js';
import { shedAt } from '../landmarks/metro-centrum.js';

// Drobne wyposażenie ulicy: modele z BUILD jako instancje w wersji prostej i dokładnej (znaki, sygnalizatory, hydranty, szafki, donice, hulajnogi, rowery),
// wejścia pod ziemię w jednej siatce na kafel, a nadruki w drugiej. Pozycje: tile.signs, tile.plates i nowe typy PROP ze streetscape.js.
const BLACK = mat('lakier', 0.035, 0.037, 0.04), GREY = mat('ocynk', 0.30, 0.31, 0.32), RED = mat('zeliwo', 0.42, 0.025, 0.02), HULL = mat('plastik', 0.03, 0.045, 0.04);

class Stamp { // dokleja przesunięte i obrócone kopie modeli
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(g, x, z, a, y = 0, sx = 1) {
    const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, c = Math.cos(a), s = Math.sin(a);
    for (let i = 0; i < P.length; i += 3) { const u = P[i] * sx, v = P[i + 2]; this.p.push(x + u * c - v * s, y + P[i + 1], z + u * s + v * c); this.n.push(N[i] * c - N[i + 2] * s, N[i + 1], N[i] * s + N[i + 2] * c); this.c.push(C[i], C[i + 1], C[i + 2]); }
  }
  build() {
    if (!this.p.length) return null;
    const g = new THREE.BufferGeometry(); for (const [k, d] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, 3)); g.computeBoundingSphere(); return g;
  }
}
const tilt = (g, axis, a) => g[`rotate${axis}`](a), { PI, sin, cos } = Math, S2 = [-1, 1], STEEL = mat('stal', 0.5);
const bolt = (x, y, z, axis = 'y', r = 0.008) => { const g = cyl(r, r * 1.1, 0.005, 8, 0, 0, 0); if (axis === 'x') g.rotateZ(PI / 2); if (axis === 'z') g.rotateX(PI / 2); return paint(g.translate(x, y, z), ...mat('stal', 0.45)); };
// Naklejka na rurze o promieniu r: kolor c, wysokość y0…y1, łuk wokół kąta a.
const wrap = (r, y, h, a, w, c) => paint(sweep(arc(a - w / 2 / r, a + w / 2 / r, 6, (q, k) => [q * r, y, k * r]), flat(h, 0.0014, 0.0005), { up: [0, 1, 0] }), ...c);
// Osłona soczewki: półotwarta rurka wystająca w stronę patrzącego (−x).
const visor = (y, z, r) => paint(tilt(new THREE.CylinderGeometry(r * 1.12, r * 1.12, r * 1.9, isFine() ? 28 : 9, 1, true, -0.35, PI + 0.7), 'X', PI / 2).rotateY(PI / 2).translate(-0.11 - r * 0.9, y, z), ...HULL);
const inner = (y, z, r) => paint(tilt(new THREE.CylinderGeometry(r * 1.10, r * 1.10, r * 1.9, isFine() ? 28 : 9, 1, true, -0.35, PI + 0.7).scale(-1, 1, 1), 'X', PI / 2).rotateY(PI / 2).translate(-0.11 - r * 0.9, y, z), 0.012);
// Znak na ocynkowanym słupku: w wersji dokładnej stopa, obejmy tarczy i zaślepka.
const post = () => mergeGeometries([paint(cyl(0.03, 0.03, 2.95, 6, 0, 1.475, 0), ...GREY), ...(isFine() ? [paint(turned([[0.03, 0], [0.052, 0], [0.054, 0.01], [0.04, 0.03], [0.031, 0.045]], 20), ...mat('lany', 0.32, 0.31, 0.29)), paint(turned([[0.030, 2.94], [0.034, 2.945], [0.034, 2.965], [0.02, 2.982], [0, 2.985]], 18), ...mat('plastik', 0.04)),
  ...[2.38, 2.68].flatMap((y) => [paint(turned([[0.030, y - 0.012], [0.0345, y - 0.011], [0.0345, y + 0.011], [0.030, y + 0.012]], 18), ...GREY), paint(box(0.012, 0.022, 0.20, 0.0365, y, 0), ...GREY), bolt(-0.035, y, 0.012, 'x', 0.006), bolt(-0.035, y, -0.012, 'x', 0.006)]), wrap(0.0306, 1.35, 0.075, 0.4, 0.06, mat('papier', 0.62, 0.12, 0.10)), wrap(0.0306, 1.52, 0.05, 1.3, 0.05, mat('papier', 0.75, 0.74, 0.70)), wrap(0.0306, 1.18, 0.06, 2.6, 0.05, mat('papier', 0.12, 0.20, 0.34))] : [])]);
const cabinet = (L) => { // szafka rozdzielcza: cokół, dwoje drzwi, żaluzje, klamka, daszek ze spadkiem
  const f = isFine(), C = [0.43, 0.44, 0.42], W = 1.0 * L, out = [paint(box(1.02 * L, 0.12, 0.4, 0, 0.06, 0), 0.22), paint(box(W, 1.12, 0.36, 0, 0.68, 0), ...C)];
  if (!f) return made('plastik', mergeGeometries([...out, paint(box(1.05 * L, 0.05, 0.43, 0, 1.265, 0), 0.36, 0.37, 0.355), ...S2.flatMap((k) => [paint(box(0.012 * L, 1.06, 0.01, 0, 0.68, k * 0.18), 0.15), paint(box(0.96 * L, 0.012, 0.01, 0, 0.18, k * 0.18), 0.17), paint(box(0.02 * L, 0.12, 0.03, 0.07 * L, 0.72, k * 0.19), 0.1), ...[0.98, 1.02, 1.06].map((y) => paint(box(0.3 * L, 0.012, 0.01, -0.25 * L, y, k * 0.181), 0.2))])]));
  out.push(paint(softBox(1.05 * L, 0.035, 0.43, 0.012, 2).translate(0, 1.262, 0), 0.38, 0.39, 0.375), paint(turned([[0, 0], [0.13, 0], [0, 0.028]].map(([r, y]) => [r, y]), 4).rotateY(PI / 4).scale((1.03 * L) / 0.184, 1, 0.41 / 0.184).translate(0, 1.279, 0), 0.38, 0.39, 0.375));
  for (const k of S2) { const w = W / 2 - 0.022; for (const q of S2) out.push(paint(softBox(w, 1.045, 0.012, 0.005, 1).translate(q * (w / 2 + 0.004), 0.695, k * 0.181), 0.45, 0.46, 0.44), ...Array.from({ length: 5 }, (_, i) => paint(tilt(box(w * 0.55, 0.004, 0.016, 0, 0, 0), 'X', k * 0.6).translate(q * (w / 2 + 0.004), 1.02 + i * 0.026, k * 0.189), 0.33, 0.34, 0.33)), ...[0.32, 1.10].map((y) => paint(cyl(0.007, 0.007, 0.07, 10, q * (W / 2 - 0.008), y, k * 0.187), ...STEEL)));
    out.push(paint(box(0.024, 0.13, 0.008, 0.04, 0.72, k * 0.190), 0.08), paint(box(0.014, 0.10, 0.016, 0.04, 0.715, k * 0.198), 0.05), paint(tilt(cyl(0.008, 0.008, 0.006, 12, 0, 0, 0), 'X', PI / 2).translate(0.04, 0.80, k * 0.190), ...STEEL)); }
  out.push(paint(box(0.16, 0.21, 0.0015, -W * 0.30, 0.52, 0.1882), ...mat('papier', 0.70, 0.67, 0.60)), paint(box(0.12, 0.09, 0.0018, -W * 0.27, 0.40, 0.1884), ...mat('papier', 0.50, 0.14, 0.10)), paint(box(0.10, 0.07, 0.0015, W * 0.22, 0.62, -0.1882), ...mat('papier', 0.12, 0.13, 0.15))); return made('plastik', mergeGeometries(out)); };
const planter = (L) => { const f = isFine(); // betonowa donica; ziemia wewnątrz
  if (!f) return made('beton', mergeGeometries([paint(box(L, 0.62, 1.08, 0, 0.33, 0), 0.40, 0.39, 0.37), paint(box(0.94 * L, 0.06, 1.0, 0, 0.03, 0), 0.12), paint(box(1.03 * L, 0.07, 1.12, 0, 0.66, 0), 0.45, 0.44, 0.42), paint(box(0.88 * L, 0.02, 0.95, 0, 0.695, 0), ...mat('tynk', 0.05, 0.035, 0.022))]));
  const C = mat('lany', 0.42, 0.41, 0.39), l = L * 1.015, rim = (x0, x1, z0, z1) => paint(softBox(x1 - x0, 0.085, z1 - z0, 0.016, 3).translate((x0 + x1) / 2, 0.665, (z0 + z1) / 2), ...mat('lany', 0.46, 0.45, 0.43)), X = l / 2, Z = 0.555;
  return made('beton', mergeGeometries([paint(softBox(L, 0.58, 1.08, 0.022, 3).translate(0, 0.345, 0), ...C), ...S2.map((k) => paint(softBox(0.14, 0.07, 0.98, 0.01, 1).translate(k * L * 0.36, 0.035, 0), ...mat('lany', 0.28))), rim(-X, X, -Z, -Z + 0.09), rim(-X, X, Z - 0.09, Z), rim(-X, -X + 0.09, -Z + 0.07, Z - 0.07), rim(X - 0.09, X, -Z + 0.07, Z - 0.07), paint(new THREE.BoxGeometry(l - 0.12, 0.02, 0.99).translate(0, 0.672, 0), ...mat('tynk', 0.05, 0.035, 0.022)),
    ...S2.flatMap((k) => [-0.3, 0.3].map((x) => paint(tilt(cyl(0.02, 0.02, 0.004, 16, 0, 0, 0), 'X', PI / 2).translate(x * L, 0.40, k * 0.5405), ...mat('lany', 0.20)))), ...Array.from({ length: 16 }, (_, i) => paint(softBox(0.05 + (i % 3) * 0.02, 0.025, 0.04 + (i % 4) * 0.012, 0.01, 2).rotateY(i * 1.3).translate((((i * 7) % 16) / 16 - 0.47) * (L - 0.3), 0.688, (((i * 5) % 16) / 16 - 0.47) * 0.8), ...mat('tynk', 0.075 + (i % 3) * 0.02, 0.055, 0.035)))])); };
const scooter = (dye) => { // hulajnoga na nóżce: podest, kolumna, kierownica, dwa koła; przód w +x
  const f = isFine(), D = mat('plastik', 0.03, 0.032, 0.035), W = mat('lakier', ...dye), rod = (x0, y0, x1, y1, r, c) => paint(pipe([[x0, y0, 0], [x1, y1, 0]], r), ...c), G = mat('guma', 0.03, 0.032, 0.035);
  if (!f) return mergeGeometries([...[-0.46, 0.48].map((x) => paint(tilt(cyl(0.11, 0.11, 0.05, 10, 0, 0, 0), 'X', PI / 2).translate(x, 0.11, 0), ...G)), paint(box(0.62, 0.07, 0.17, -0.06, 0.17, 0), ...D), paint(box(0.56, 0.008, 0.14, -0.06, 0.209, 0), ...mat('guma', 0.11)), paint(box(0.2, 0.05, 0.08, -0.42, 0.24, 0), ...W),
    rod(0.24, 0.17, 0.42, 0.30, 0.035, W), rod(0.48, 0.11, 0.33, 1.08, 0.027, W), paint(box(0.04, 0.035, 0.46, 0.325, 1.09, 0), ...D), paint(box(0.10, 0.05, 0.07, 0.33, 1.13, 0), ...D), paint(box(0.05, 0.05, 0.06, 0.385, 0.98, 0), 0.75), rod(-0.02, 0.15, -0.09, 0.01, 0.011, mat('stal', 0.4))]);
  const wheel = (x) => [paint(tilt(turned([[0.072, -0.018], [0.095, -0.025], [0.107, -0.018], [0.111, 0], [0.107, 0.018], [0.095, 0.025], [0.072, 0.018]], 40), 'X', PI / 2).translate(x, 0.111, 0), ...G), paint(tilt(turned([[0, -0.022], [0.026, -0.022], [0.030, -0.012], [0.060, -0.010], [0.073, -0.018], [0.073, 0.018], [0.060, 0.010], [0.030, 0.012], [0.026, 0.022], [0, 0.022]], 32), 'X', PI / 2).translate(x, 0.111, 0), ...mat('ocynk', 0.20)), ...Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * 2 * PI; return paint(tilt(cyl(0.010, 0.010, 0.024, 12, 0, 0, 0), 'X', PI / 2).translate(x + cos(a) * 0.045, 0.111 + sin(a) * 0.045, 0), 0.03); })];
  const fender = (x, r, t0, t1, w, c) => paint(sweep(arc(t0, t1, 9, (q, k) => [x + q * r, 0.111 + k * r, 0]), flat(w, 0.005, 0.002), { up: [0, 0, 1] }), ...c);
  return mergeGeometries([...wheel(-0.46), ...wheel(0.48), paint(softBox(0.60, 0.055, 0.165, 0.018, 3).translate(-0.06, 0.165, 0), ...D), paint(softBox(0.585, 0.014, 0.172, 0.006, 2).translate(-0.06, 0.196, 0), ...W), paint(box(0.54, 0.006, 0.142, -0.06, 0.2055, 0), ...mat('guma', 0.05)), ...Array.from({ length: 13 }, (_, i) => paint(box(0.008, 0.004, 0.128, -0.30 + i * 0.04, 0.209, 0), ...mat('guma', 0.085))),
    fender(-0.46, 0.132, 0.35, 2.6, 0.075, D), fender(0.48, 0.130, 0.7, 2.5, 0.068, D), paint(box(0.02, 0.022, 0.05, -0.585, 0.17, 0), 0.62, 0.03, 0.025), ...S2.flatMap((k) => [paint(pipe([[-0.34, 0.165, k * 0.045], [-0.40, 0.145, k * 0.045], [-0.46, 0.111, k * 0.042]], 0.011, 0.03), ...W), paint(pipe([[0.472, 0.24, k * 0.030], [0.48, 0.20, k * 0.040], [0.48, 0.111, k * 0.040]], 0.0095, 0.03), ...D)]),
    paint(pipe([[0.20, 0.172, 0], [0.33, 0.215, 0], [0.445, 0.33, 0]], 0.033, 0.10), ...W), paint(sweep([[0.476, 0.21, 0], [0.334, 1.04, 0]], flat(0.062, 0.050, 0.02, 4), { up: [1, 0, 0] }), ...W), paint(sweep([[0.449, 0.37, 0], [0.442, 0.41, 0]], flat(0.074, 0.060, 0.02, 4), { up: [1, 0, 0] }), ...D),
    paint(pipe([[0.338, 1.075, -0.235], [0.322, 1.10, -0.10], [0.322, 1.10, 0.10], [0.338, 1.075, 0.235]], 0.0115, 0.08), ...D), ...S2.flatMap((k) => [paint(tilt(turned([[0, -0.055], [0.016, -0.054], [0.0175, -0.045], [0.0155, -0.03], [0.0165, 0.045], [0.018, 0.052], [0, 0.055]], 18), 'X', PI / 2).translate(0.339, 1.076, k * 0.20), ...mat('guma', 0.04)), paint(pipe([[0.348, 1.088, k * 0.13], [0.40, 1.078, k * 0.155], [0.398, 1.062, k * 0.225]], 0.0045, 0.02), ...STEEL)]),
    paint(softBox(0.075, 0.03, 0.13, 0.012, 3).rotateZ(-0.35).translate(0.318, 1.118, 0), ...D), paint(softBox(0.045, 0.004, 0.075, 0.0015, 1).rotateZ(-0.35).translate(0.3135, 1.134, 0), ...mat('zwykly', 0.02, 0.06, 0.07)), paint(softBox(0.03, 0.045, 0.045, 0.012, 3).translate(0.372, 0.99, 0), ...mat('plastik', 0.62, 0.62, 0.58)), paint(pipe([[0.355, 1.08, 0.03], [0.40, 1.02, 0.03], [0.41, 0.80, 0.03], [0.452, 0.42, 0.026]], 0.0035, 0.05), ...mat('guma', 0.02)),
    paint(softBox(0.10, 0.16, 0.012, 0.004, 1).rotateZ(-0.17).translate(0.402, 0.68, 0.0315), ...D), paint(pipe([[-0.02, 0.15, 0.06], [-0.06, 0.09, 0.09], [-0.09, 0.008, 0.135]], 0.0075, 0.04), ...STEEL), paint(cyl(0.012, 0.012, 0.006, 12, -0.092, 0.003, 0.138), ...G), paint(cyl(0.012, 0.012, 0.018, 14, 0.36, 1.096, -0.085), ...STEEL)]);
};
const BUILD = {
  post, cabinet, planter,
  hydrant: () => { const f = isFine(); // hydrant nadziemny
    if (!f) return made('zeliwo', mergeGeometries([paint(cyl(0.16, 0.17, 0.06, 10, 0, 0.03, 0), 0.2), paint(cyl(0.085, 0.085, 0.66, 10, 0, 0.36, 0), ...RED), paint(cyl(0.12, 0.12, 0.17, 10, 0, 0.66, 0), ...RED), paint(cyl(0.05, 0.13, 0.12, 10, 0, 0.80, 0), ...RED), paint(cyl(0.025, 0.025, 0.07, 5, 0, 0.89, 0), 0.25), ...S2.map((k) => paint(tilt(cyl(0.05, 0.05, 0.13, 8, 0, 0, 0), 'Z', PI / 2).translate(k * 0.16, 0.67, 0), 0.34, 0.34, 0.33))]));
    return made('zeliwo', mergeGeometries([paint(turned([[0, 0], [0.165, 0], [0.168, 0.01], [0.166, 0.03], [0.15, 0.036], [0.115, 0.04], [0.098, 0.06], [0.088, 0.09]], 36), 0.16), paint(turned([[0.086, 0.06], [0.086, 0.30], [0.094, 0.305], [0.096, 0.325], [0.094, 0.345], [0.086, 0.35], [0.086, 0.53], [0.100, 0.555], [0.118, 0.58], [0.122, 0.61], [0.122, 0.71], [0.128, 0.72], [0.132, 0.735], [0.130, 0.752], [0.118, 0.765], [0.104, 0.79], [0.082, 0.82], [0.050, 0.842], [0.036, 0.85], [0.034, 0.868], [0, 0.87]], 36), ...RED), paint(cyl(0.021, 0.024, 0.055, 5, 0, 0.895, 0), 0.25),
      ...Array.from({ length: 8 }, (_, i) => paint(cyl(0.010, 0.010, 0.016, 6, cos(i * PI / 4) * 0.143, 0.042, sin(i * PI / 4) * 0.143), ...mat('rdza', 0.22, 0.12, 0.07))), ...Array.from({ length: 8 }, (_, i) => paint(cyl(0.008, 0.008, 0.012, 6, cos(i * PI / 4) * 0.116, 0.76, sin(i * PI / 4) * 0.116), 0.22)),
      ...S2.flatMap((k) => [paint(tilt(turned([[0, 0.09], [0.060, 0.092], [0.062, 0.11], [0.052, 0.118], [0.052, 0.17], [0.060, 0.176], [0.062, 0.205], [0.054, 0.216], [0, 0.22]], 30), 'Z', -k * PI / 2).translate(0, 0.665, 0), 0.34, 0.34, 0.33), ...[0, 1, 2, 3].map((q) => paint(tilt(softBox(0.018, 0.03, 0.012, 0.004, 1), 'Z', PI / 2).translate(k * 0.19, 0.665 + cos(q * PI / 2 + 0.4) * 0.062, sin(q * PI / 2 + 0.4) * 0.062), 0.34, 0.34, 0.33)), paint(pipe([[k * 0.10, 0.60, 0.055], [k * 0.14, 0.565, 0.062], [k * 0.19, 0.585, 0.05]], 0.0035, 0.03), ...STEEL)]), wrap(0.0865, 0.44, 0.05, PI / 2, 0.09, mat('papier', 0.74, 0.73, 0.70))])); },
  ped: () => made('plastik', mergeGeometries([paint(cyl(0.05, 0.06, 3.0, 8, 0, 1.5, 0), ...BLACK), ...signalLenses({ type: PROP.PEDSIG }).flatMap((l) => [visor(l.y, l.v, l.r), inner(l.y, l.v, l.r)]), ...(isFine() ? [...signalLenses({ type: PROP.PEDSIG }).map((l) => paint(softBox(0.18, 0.252, 0.27, 0.022, 3).translate(0, l.y, l.v), ...HULL)), ...button(0.08, 1.12, 0), ...foot(0.06), paint(turned([[0.05, 2.98], [0.055, 2.985], [0.055, 3.01], [0, 3.03]], 20), ...BLACK), wrap(0.0565, 1.62, 0.16, 0.9, 0.10, mat('papier', 0.66, 0.64, 0.58)), wrap(0.0568, 1.42, 0.07, 1.9, 0.07, mat('papier', 0.10, 0.22, 0.40)), wrap(0.0566, 1.80, 0.06, -0.9, 0.06, mat('papier', 0.60, 0.46, 0.06))]
    : [paint(box(0.18, 0.62, 0.27, 0, 2.49, 0), ...HULL), paint(box(0.13, 0.2, 0.11, 0.08, 1.12, 0), 0.62, 0.42, 0.02), paint(cyl(0.03, 0.03, 0.02, 8, 0, 0, 0).rotateZ(PI / 2).translate(0.155, 1.13, 0), 0.4, 0.02, 0.02)])])),
  msi: () => made('lakier', mergeGeometries([paint(cyl(0.035, 0.035, 3.05, 8, 0, 1.52, 0), 0.10, 0.105, 0.11), ...(isFine() ? [paint(turned([[0.035, 3.03], [0.044, 3.04], [0.047, 3.06], [0.044, 3.08], [0.025, 3.10], [0, 3.105]], 20), 0.10, 0.105, 0.11), ...foot(0.036), ...[2.55, 2.86].map((y) => paint(turned([[0.035, y - 0.10], [0.041, y - 0.098], [0.041, y + 0.098], [0.035, y + 0.10]], 20), 0.08, 0.085, 0.09)), wrap(0.0356, 1.5, 0.10, 0.5, 0.07, mat('papier', 0.70, 0.68, 0.62)), wrap(0.0357, 1.38, 0.06, 1.4, 0.05, mat('papier', 0.45, 0.10, 0.09))] : [paint(cyl(0.045, 0.045, 0.05, 8, 0, 3.07, 0), 0.10, 0.105, 0.11)])])),
  blade: () => mergeGeometries([paint(box(1.36, 0.275, 0.026, 0.74, 0, 0), ...mat('lakier', 0.012, 0.03, 0.12)), ...(isFine() ? S2.map((k) => paint(box(0.05, 0.018, 0.034, 0.058, k * 0.09, 0), ...STEEL)) : [])]),
  board: () => made('lakier', mergeGeometries([paint(cyl(0.05, 0.06, 3.3, 8, 0, 1.65, 0), ...BLACK), paint(box(0.16, 0.62, 1.52, 0, 3.0, 0), 0.03, 0.032, 0.035), paint(box(0.24, 0.03, 1.58, 0, 3.33, 0), 0.05, 0.052, 0.055), ...(isFine() ? [...foot(0.062), ...S2.flatMap((k) => [paint(box(0.012, 0.60, 0.02, k * 0.082, 3.0, 0.745), 0.05), paint(box(0.012, 0.60, 0.02, k * 0.082, 3.0, -0.745), 0.05), paint(box(0.012, 0.022, 1.50, k * 0.082, 2.70, 0), 0.05)]), paint(cyl(0.035, 0.045, 0.03, 20, 0, 2.675, 0.4), ...mat('plastik', 0.03)), ...[2.80, 3.20].map((y) => paint(turned([[0.05, y - 0.02], [0.062, y - 0.018], [0.062, y + 0.018], [0.05, y + 0.02]], 20), ...BLACK))] : [])])),
  totem: () => made('lakier', mergeGeometries([paint(box(0.62, 0.08, 0.3, 0, 0.04, 0), 0.10), paint(box(0.60, 2.1, 0.22, 0, 1.12, 0), 0.055, 0.062, 0.065), ...(isFine() ? S2.flatMap((k) => [paint(box(0.02, 2.06, 0.228, k * 0.292, 1.12, 0), ...STEEL), ...S2.map((q) => bolt(k * 0.29, 0.083, q * 0.125))]) : [])])),
  scooter0: () => scooter(FLEET[0]), scooter1: () => scooter(FLEET[1]), scooter2: () => scooter(FLEET[2]),
  sandwich: () => made('olejne', mergeGeometries([...S2.flatMap((k) => { const lean = (g) => g.rotateX(-k * 0.2); return [...(isFine() ? [...S2.map((q) => paint(lean(box(0.045, 1.05, 0.026, q * 0.2875, 0, 0)).translate(0, 0.52, k * 0.145), 0.13, 0.085, 0.05)), ...[-0.43, 0.50].map((y) => paint(lean(box(0.53, 0.05, 0.024, 0, y, 0)).translate(0, 0.52, k * 0.145), 0.13, 0.085, 0.05)), paint(lean(box(0.53, 0.90, 0.010, 0, 0.03, 0)).translate(0, 0.52, k * 0.145), 0.030, 0.034, 0.032), paint(pipe([[k * 0.2, 0.30, -0.19], [k * 0.2, 0.27, 0], [k * 0.2, 0.30, 0.19]], 0.0025, 0.2), ...STEEL), paint(cyl(0.008, 0.008, 0.09, 10, 0, 0, 0).rotateZ(PI / 2).translate(k * 0.2, 1.035, 0), ...STEEL)] : [paint(lean(box(0.62, 1.05, 0.025, 0, 0, 0)).translate(0, 0.52, k * 0.145), 0.13, 0.085, 0.05)]), paint(lean(box(0.53, 0.84, 0.006, 0, 0, 0)).translate(0, 0.565, k * 0.153), 0.030, 0.034, 0.032),
    ...[[0.86, 0.34, 0.05, 0.85, 0.80, 0.62], [0.74, 0.40, 0.018, 0.6, 0.6, 0.58], [0.68, 0.28, 0.018, 0.6, 0.6, 0.58], [0.62, 0.36, 0.018, 0.6, 0.6, 0.58], [0.48, 0.22, 0.09, 0.75, 0.35, 0.10], [0.32, 0.30, 0.018, 0.6, 0.6, 0.58]].map(([y, w, h, ...c]) => paint(lean(new THREE.BoxGeometry(w, h, 0.004)).translate(0, y, k * (0.160 - (y - 0.565) * 0.203)), ...c))]; })])),
  dock: () => made('plastik', mergeGeometries(isFine() ? [paint(softBox(0.18, 0.60, 0.12, 0.035, 3).translate(0.32, 0.30, 0), 0.10, 0.11, 0.12), paint(softBox(0.2, 0.05, 0.14, 0.02, 3).translate(0.32, 0.63, 0), 0.5, 0.36, 0.03), paint(box(0.30, 0.014, 0.26, 0.32, 0.007, 0), ...STEEL), paint(tilt(cyl(0.03, 0.03, 0.012, 20, 0, 0, 0), 'Z', PI / 2).translate(0.227, 0.50, 0), 0.03), paint(box(0.004, 0.14, 0.07, 0.2285, 0.34, 0), ...mat('papier', 0.70, 0.71, 0.72)), ...S2.flatMap((k) => [bolt(0.20, 0.016, k * 0.105), bolt(0.44, 0.016, k * 0.105)])] : [paint(box(0.18, 0.62, 0.12, 0.32, 0.31, 0), 0.10, 0.11, 0.12), paint(box(0.2, 0.05, 0.14, 0.32, 0.64, 0), 0.5, 0.36, 0.03)])),
};
// Stopa słupa ze śrubami i przycisk dla pieszych.
function foot(r) { return [paint(turned([[r, 0], [r * 2.3, 0], [r * 2.35, 0.006], [r * 2.3, 0.014], [r * 1.2, 0.016], [r * 1.05, 0.05], [r, 0.055]], 28), ...BLACK), ...[0, 1, 2, 3].map((k) => bolt(cos((k + 0.5) * PI / 2) * r * 1.8, 0.018, sin((k + 0.5) * PI / 2) * r * 1.8, 'y', 0.011))]; }
function button(x, y, z) { return [paint(softBox(0.13, 0.2, 0.11, 0.02, 3).translate(x, y, z), 0.62, 0.42, 0.02), paint(tilt(turned([[0, 0], [0.040, 0], [0.041, 0.006], [0.036, 0.010], [0.034, 0.006], [0.030, 0.006], [0.028, 0.014], [0.016, 0.018], [0, 0.019]], 28), 'Z', -PI / 2).translate(x + 0.064, y + 0.01, z), 0.4, 0.02, 0.02), paint(box(0.003, 0.028, 0.07, x + 0.0655, y + 0.066, z), ...mat('zwykly', 0.03)), paint(sweep([[x + 0.02, y - 0.1, z], [x + 0.02, y - 0.125, z], [x - 0.03, y - 0.15, z]], round(0.008), { bend: 0.02 }), ...BLACK)]; }
// Sygnalizator: maszt, latarnia trójkomorowa obok niego, a nad szeroką jezdnią druga na wysięgniku z ekranem kontrastowym.
function signalModel(p) {
  const f = isFine(), parts = [], lenses = signalLenses(p), arm = p.len > 1 ? p.len : 0;
  for (let i = 0; i < lenses.length; i += 3) {
    const l = lenses[i + 1], up = i > 0, k = l.r / 0.1; if (f) for (const q of lenses.slice(i, i + 3)) parts.push(paint(softBox(0.2, 0.283 * k, 0.29 * k, 0.024 * k, 3).translate(0, q.y, q.v), ...HULL), paint(box(0.018, 0.22 * k, 0.03, 0.105, q.y, q.v + 0.125 * k), ...HULL)); else parts.push(paint(box(0.2, 0.86 * k, 0.29 * k, 0, l.y, l.v), ...HULL)); // trzy komory z zatrzaskami
    if (up) parts.push(paint(box(0.02, 1.28 * k * 0.98, 0.62 * k, 0.09, l.y, l.v), 0.012), ...S2.map((q) => paint(box(0.022, 1.28 * k * 0.98, 0.03, 0.088, l.y, l.v + q * 0.31 * k), 0.75)));
    for (const q of lenses.slice(i, i + 3)) parts.push(visor(q.y, q.v, q.r), inner(q.y, q.v, q.r));
  }
  if (arm) { parts.push(paint(cyl(0.07, 0.115, 6.7, 10, 0, 3.35, 0), ...BLACK), paint(cyl(0.16, 0.16, 0.5, 10, 0, 0.25, 0), ...BLACK), paint(tilt(cyl(0.05, 0.075, arm + 0.4, 8, 0, 0, 0), 'X', -PI / 2).translate(0, 6.5, -arm / 2), ...BLACK), paint(box(0.05, 0.3, 0.05, 0, 6.35, -arm), ...BLACK)); if (f) parts.push(paint(turned([[0.07, 6.36], [0.10, 6.37], [0.105, 6.45], [0.105, 6.56], [0.095, 6.62], [0.075, 6.70], [0, 6.74]], 28), ...BLACK), paint(turned([[0.12, 0.49], [0.165, 0.495], [0.165, 0.515], [0.125, 0.53]], 32), ...BLACK)); }
  else { parts.push(paint(cyl(0.055, 0.07, 3.6, 8, 0, 1.8, 0), ...BLACK)); if (f) parts.push(paint(turned([[0.055, 3.58], [0.061, 3.585], [0.061, 3.61], [0, 3.635]], 24), ...BLACK)); }
  const r = arm ? 0.108 : 0.066; if (f) parts.push(...foot(arm ? 0.16 : 0.07), ...button(0.10 + (arm ? 0.05 : 0), 1.12, 0.05), paint(sweep(arc(-0.5, 0.5, 5, (c, s) => [c * r * 1.03, 0.78, s * r * 1.03]), flat(0.30, 0.005, 0.002), { up: [0, 1, 0] }), 0.045, 0.047, 0.05), wrap(r, 1.55, 0.21, 2.2, 0.148, mat('papier', 0.70, 0.68, 0.62)), wrap(r, 1.72, 0.07, 1.0, 0.07, mat('papier', 0.50, 0.12, 0.10)), wrap(r, 1.44, 0.05, 0.9, 0.09, mat('papier', 0.10, 0.24, 0.38)), wrap(r, 1.63, 0.06, -1.1, 0.06, mat('papier', 0.62, 0.50, 0.08)));
  for (const y of [2.68, 3.32]) parts.push(paint(box(0.05, 0.04, 0.2, 0, y, 0.12), ...BLACK));
  if (!f) parts.push(paint(box(0.12, 0.19, 0.1, 0.08, 1.12, 0.05), 0.62, 0.42, 0.02));
  return made('lakier', mergeGeometries(parts));
}
// Zadaszone zejście: schodów w ziemi nie ma, więc wewnątrz stoi obraz schodów w perspektywie. Lokalne +x prowadzi w dół.
function entranceModel(L, bare = false) { // bare: dach i szkło stawia landmarks/metro.js
  const W = ENTRANCE_WIDTH, h = L / 2, parts = [], steel = mat('lakier', 0.075, 0.08, 0.085), stone = mat('granit', 0.36, 0.35, 0.33), glass = [0.045, 0.065, 0.07];
  for (const k of [-1, 1]) {
    const z = k * (W / 2 - 0.1); parts.push(paint(box(L, 0.95, 0.2, 0, 0.475, z), ...stone), paint(box(L + 0.06, 0.06, 0.28, 0, 0.98, z), ...mat('granit', 0.42, 0.41, 0.39))); if (bare) continue; parts.push(paint(box(L - 1.1, 1.5, 0.03, 0.55, 1.76, z), ...glass));
    for (let u = -h + 0.05; u <= h; u += (L - 0.1) / 4) parts.push(paint(box(0.07, 1.72, 0.07, u, 1.84, z), ...steel));
    parts.push(paint(box(0.04, 0.04, 0.04, 0, 0, 0).scale(1, 1, 1).translate(-h + 0.1, 0.02, z), ...steel), paint(tilt(cyl(0.025, 0.025, 1.1, 6, 0, 0, 0), 'Z', Math.PI / 2).translate(-h + 0.6, 1.12, z - k * 0.16), 0.5));
  }
  if (bare) return mergeGeometries([...parts, paint(box(1.35, 0.025, W - 0.4, -h + 0.66, 0.013, 0), 0.26, 0.255, 0.245), ...[0.1, 0.45, 0.8].map((u) => paint(box(0.06, 0.03, W - 0.45, -h + u, 0.016, 0), 0.55, 0.40, 0.04))]);
  parts.push(paint(box(0.2, 0.95, W, h - 0.1, 0.475, 0), ...stone), paint(box(0.03, 1.5, W - 0.2, h - 0.1, 1.76, 0), ...glass), paint(box(L + 0.9, 0.12, W + 0.5, -0.25, 2.76, 0), ...steel), paint(box(L + 0.94, 0.05, W + 0.54, -0.25, 2.84, 0), 0.30, 0.31, 0.32), paint(box(0.05, 0.22, W + 0.5, -h - 0.7, 2.74, 0), 0.02, 0.05, 0.16));
  parts.push(paint(box(1.3, 0.02, W - 0.4, -h + 0.65, 2.68, 0), 0.62, 0.61, 0.57), paint(box(1.35, 0.025, W - 0.4, -h + 0.66, 0.013, 0), 0.26, 0.255, 0.245), ...[0.1, 0.45, 0.8].map((u) => paint(box(0.06, 0.03, W - 0.45, -h + u, 0.016, 0), 0.55, 0.40, 0.04)));
  return mergeGeometries(parts);
}
const cache = new Map(), once = (k, make) => { if (!cache.has(k)) cache.set(k, make()); return cache.get(k); }, pair = (k, make) => once(k, () => [make(), hd(make)]);

// Rower: dwa koła, rama i kierownica; barwa ramy z instancji.
const bike = () => {
  const f = isFine(), T = mat('guma', 0.02, 0.02, 0.022), A = mat('stal', 0.5), tube = (x0, y0, x1, y1, r = 0.018, col = mat('lakier', 1), z0 = 0, z1 = z0) => paint(pipe([[x0, y0, z0], [x1, y1, z1]], r), ...col);
  const wheel = (x) => [paint(new THREE.TorusGeometry(0.325, f ? 0.0185 : 0.02, f ? 10 : 4, f ? 56 : 16).translate(x, 0.345, 0), ...T), ...(f ? [paint(tilt(turned([[0.296, -0.010], [0.312, -0.012], [0.314, 0], [0.312, 0.012], [0.296, 0.010], [0.296, -0.010]], 56), 'X', PI / 2).translate(x, 0.345, 0), ...mat('ocynk', 0.42)), paint(tilt(turned([[0, -0.05], [0.007, -0.05], [0.008, -0.034], [0.022, -0.032], [0.022, -0.028], [0.011, -0.024], [0.011, 0.024], [0.022, 0.028], [0.022, 0.032], [0.008, 0.034], [0.007, 0.05], [0, 0.05]], 20), 'X', PI / 2).translate(x, 0.345, 0), ...A),
    ...Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * 2 * PI, h = a + (i % 4 < 2 ? 1.25 : -1.25), z = i % 2 ? 0.029 : -0.029; return paint(pipe([[x + cos(h) * 0.02, 0.345 + sin(h) * 0.02, z], [x + cos(a) * 0.298, 0.345 + sin(a) * 0.298, 0]], 0.0011, 0, 4), ...A); })] : [0, 1, 2].map((k) => tube(x - cos(k * 1.05) * 0.31, 0.345 - sin(k * 1.05) * 0.31, x + cos(k * 1.05) * 0.31, 0.345 + sin(k * 1.05) * 0.31, 0.004, A)))];
  if (!f) return mergeGeometries([...wheel(-0.52), ...wheel(0.54), tube(-0.06, 0.30, -0.20, 0.82), tube(-0.06, 0.30, 0.36, 0.76), tube(-0.17, 0.72, 0.34, 0.84), tube(-0.52, 0.345, -0.06, 0.30, 0.012), tube(-0.52, 0.345, -0.17, 0.70, 0.011), tube(0.32, 0.92, 0.54, 0.345, 0.015), tube(0.32, 0.92, 0.29, 1.02, 0.014, T),
    paint(box(0.05, 0.03, 0.54, 0.30, 1.03, 0), ...T), paint(box(0.25, 0.05, 0.14, -0.22, 0.90, 0), ...mat('skora', 0.02, 0.02, 0.022)), tube(-0.20, 0.82, -0.215, 0.90, 0.013, A), paint(tilt(cyl(0.085, 0.085, 0.012, 10, 0, 0, 0), 'X', PI / 2).translate(-0.06, 0.30, 0.05), 0.2), paint(box(0.03, 0.02, 0.32, -0.06, 0.18, 0), ...T)]);
  const F = mat('lakier', 1), guard = (x, t0, t1) => paint(sweep(arc(t0, t1, 16, (c, s) => [x + c * 0.362, 0.345 + s * 0.362, 0]), flat(0.045, 0.003, 0.001), { up: [0, 0, 1] }), ...mat('plastik', 0.03)), chain = 0.045;
  const crank = (k) => { const a = 0.9 + (k > 0 ? 0 : PI), x = -0.06 + cos(a) * 0.165, y = 0.30 + sin(a) * 0.165; return [paint(sweep([[-0.06, 0.30, k * 0.06], [x, y, k * 0.068]], flat(0.022, 0.012, 0.005)), ...A), paint(softBox(0.092, 0.022, 0.075, 0.006, 2).translate(x, y, k * 0.118), ...mat('plastik', 0.03))]; };
  return mergeGeometries([...wheel(-0.52), ...wheel(0.54), tube(-0.06, 0.30, -0.198, 0.80, 0.0165), tube(-0.06, 0.30, 0.352, 0.745, 0.019), tube(-0.178, 0.725, 0.336, 0.83, 0.0155), paint(pipe([[0.360, 0.715, 0], [0.322, 0.875, 0]], 0.0215), ...F),
    ...S2.flatMap((k) => [paint(pipe([[-0.075, 0.302, k * 0.02], [-0.20, 0.310, k * 0.052], [-0.52, 0.345, k * 0.062]], 0.0095, 0.08), ...F), paint(pipe([[-0.180, 0.725, k * 0.014], [-0.24, 0.655, k * 0.040], [-0.52, 0.345, k * 0.062]], 0.0078, 0.06), ...F), paint(pipe([[0.366, 0.70, k * 0.052], [0.415, 0.55, k * 0.054], [0.54, 0.345, k * 0.058]], 0.0115, 0.12), ...F)]), paint(softBox(0.03, 0.03, 0.125, 0.01, 2).rotateZ(0.24).translate(0.366, 0.712, 0), ...F),
    paint(pipe([[-0.196, 0.79, 0], [-0.219, 0.905, 0]], 0.0125), ...A), paint(turned([[0.0165, 0], [0.021, 0.002], [0.021, 0.02], [0.0165, 0.022]], 18).rotateZ(0.27).translate(-0.194, 0.785, 0), 0.05), paint(softBox(0.15, 0.045, 0.155, 0.02, 4).translate(-0.285, 0.925, 0), ...mat('skora', 0.02, 0.02, 0.022)), paint(softBox(0.17, 0.035, 0.055, 0.016, 4).translate(-0.165, 0.922, 0), ...mat('skora', 0.02, 0.02, 0.022)), ...S2.map((k) => paint(pipe([[-0.10, 0.905, k * 0.012], [-0.24, 0.895, k * 0.022], [-0.33, 0.905, k * 0.045]], 0.0035, 0.05), ...A)),
    paint(pipe([[0.322, 0.875, 0], [0.300, 0.965, 0], [0.335, 1.00, 0]], 0.0135, 0.03), ...mat('plastik', 0.03)), paint(pipe([[0.225, 1.035, -0.285], [0.315, 1.03, -0.14], [0.340, 1.002, -0.03], [0.340, 1.002, 0.03], [0.315, 1.03, 0.14], [0.225, 1.035, 0.285]], 0.0115, 0.07), ...A), ...S2.flatMap((k) => [paint(pipe([[0.294, 1.0315, k * 0.175], [0.218, 1.0355, k * 0.297]], 0.0165), ...T), paint(pipe([[0.325, 1.02, k * 0.13], [0.355, 1.012, k * 0.165], [0.290, 1.008, k * 0.262]], 0.0042, 0.03), ...mat('plastik', 0.03)), paint(pipe([[0.340, 1.015, k * 0.12], [0.42, 0.98, k * 0.05], [0.372, 0.83, k * 0.012], [0.352, 0.745, k * 0.02]], 0.0027, 0.08), ...T)]),
    paint(tilt(turned([[0.062, -0.0018], [0.088, -0.0015], [0.092, 0], [0.088, 0.0015], [0.062, 0.0018], [0.062, -0.0018]], 48), 'X', PI / 2).translate(-0.06, 0.30, chain), ...mat('stal', 0.3)), ...Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * 2 * PI; return paint(sweep([[-0.06, 0.30, chain], [-0.06 + cos(a) * 0.066, 0.30 + sin(a) * 0.066, chain]], flat(0.013, 0.004, 0.001)), ...A); }), paint(tilt(cyl(0.040, 0.040, 0.016, 24, 0, 0, 0), 'X', PI / 2).translate(-0.52, 0.345, chain), ...mat('stal', 0.3)), ...S2.map((k) => paint(pipe([[-0.06, 0.30 + k * 0.090, chain], [-0.52, 0.345 + k * 0.038, chain]], 0.0036, 0, 5), ...mat('stal', 0.16))), paint(tilt(cyl(0.021, 0.021, 0.12, 20, 0, 0, 0), 'X', PI / 2).translate(-0.06, 0.30, 0), ...A), ...crank(1), ...crank(-1),
    guard(-0.52, 0.55, 2.95), guard(0.54, 0.55, 2.5), ...S2.flatMap((k) => [paint(pipe([[-0.52, 0.352, k * 0.055], [-0.83, 0.53, k * 0.02]], 0.0022, 0, 5), ...A), paint(pipe([[-0.30, 0.735, k * 0.055], [-0.70, 0.735, k * 0.055]], 0.0045), ...mat('plastik', 0.03)), paint(pipe([[-0.52, 0.36, k * 0.066], [-0.60, 0.735, k * 0.055]], 0.0042), ...mat('plastik', 0.03))]), ...[-0.34, -0.46, -0.58, -0.70].map((x) => paint(pipe([[x, 0.735, -0.055], [x, 0.735, 0.055]], 0.0045), ...mat('plastik', 0.03))),
    paint(softBox(0.02, 0.035, 0.05, 0.008, 3).translate(-0.715, 0.745, 0), 0.55, 0.02, 0.02), paint(tilt(turned([[0, -0.03], [0.022, -0.026], [0.028, 0.0], [0.028, 0.018], [0.024, 0.020], [0, 0.020]], 22), 'Z', -PI / 2).translate(0.40, 0.93, 0), ...mat('plastik', 0.04)), paint(pipe([[-0.14, 0.29, -0.03], [-0.20, 0.16, -0.10], [-0.24, 0.012, -0.17]], 0.007, 0.05), ...A),
    paint(tilt(turned([[0, 0], [0.012, 0.001], [0.022, 0.008], [0.024, 0.016], [0, 0.018]], 20), 'X', 0).translate(0.316, 1.035, 0.11), ...A), paint(sweep(arc(0.2, 6.1, 18, (c, s) => [-0.135 + c * 0.055, 0.56 + s * 0.085, 0.03]), round(0.0075), {}), ...mat('plastik', 0.04, 0.06, 0.12))]);
};
const FRAMES = ['#1b1c1f', '#2a3550', '#7a1f22', '#c9cbca', '#2f5a4a', '#8a6a35', '#3b3d42'].map((c) => new THREE.Color(c)), RENT = new THREE.Color('#d8dfe2');
const FLEET = [[0.10, 0.42, 0.20], [0.62, 0.50, 0.04], [0.60, 0.12, 0.05]]; // hulajnogi trzech zmyślonych wypożyczalni
const pick = (x, z, n) => Math.abs(Math.round(x * 13.7 + z * 7.9)) % n;

export function buildStreet(tile, streets = []) {
  if (typeof document === 'undefined') return [];
  const A = printAtlas(streets), S = new Stamp(), sets = new Map(), P = new PrintBuilder(), props = readProps(tile.props), out = [], bikes = [], pots = [], F = (p, u, v) => [p.x + u * Math.cos(p.a) - v * Math.sin(p.a), p.z + u * Math.sin(p.a) + v * Math.cos(p.a)];
  const both = (x, y, z, a, w, h, cell, glow, off, foto) => { for (const q of [0, Math.PI]) P.quad(x + Math.cos(a + q) * off, y, z + Math.sin(a + q) * off, a + q, w, h, cell, glow, foto); };

  // Sztuka modelu z BUILD: prosty i dokładny wybiera World.fill(). key rozróżnia wymiary i barwy.
  const put = (kind, x, z, a, y = 0, key = kind, make = BUILD[kind]) => { if (!sets.has(key)) sets.set(key, { pair: pair(key, make), list: [] }); sets.get(key).list.push([x, z, a, y]); };
  const signs = tile.signs ?? [], plates = tile.plates ?? [];
  for (let i = 0; i < signs.length; i += 4) {
    const x = signs[i] / 100, z = signs[i + 1] / 100, a = signs[i + 2] / 1000, k = signs[i + 3], h = k === SIGNS.PARKING || k === SIGNS.PAID ? 2.45 : 2.6, w = k === SIGNS.CROSSING ? 0.66 : 0.72;
    put('post', x, z, a); P.quad(x + Math.cos(a) * 0.045, h, z + Math.sin(a) * 0.045, a, w, w, A.sign[k]); P.quad(x + Math.cos(a) * 0.04, h, z + Math.sin(a) * 0.04, a + Math.PI, w * 0.72, w * 0.72, A.sign[ART.BACK]);
  }
  for (let i = 0; i < plates.length; i += 6) {
    const x = plates[i] / 100, z = plates[i + 1] / 100; put('msi', x, z, 0);
    for (const j of [0, 1]) { const a = plates[i + 2 + 2 * j] / 1000 + (pick(x, z, 2) ? Math.PI : 0), y = 2.86 - j * 0.31, cx = x + Math.cos(a) * 0.74, cz = z + Math.sin(a) * 0.74; put('blade', x, z, a, y); both(cx, y, cz, a + Math.PI / 2, 1.34, 0.262, A.plate[plates[i + 3 + 2 * j]], 0, 0.0145); }
  }
  for (const p of props) {
    if (p.type === PROP.SIGNAL) put('signal', p.x, p.z, p.a, 0, `s${p.len}`, () => signalModel(p));
    else if (p.type === PROP.PEDSIG) put('ped', p.x, p.z, p.a);
    else if (p.type === PROP.BOARD) { put('board', p.x, p.z, p.a); both(p.x, 3.0, p.z, p.a, 1.44, 0.54, A.board, 0.8, 0.085); both(p.x, 2.42, p.z, p.a, 0.5, 0.5, A.sign[ART.STOP], 0, 0.07); }
    else if (p.type === PROP.TOTEM) { put('totem', p.x, p.z, p.a); both(p.x, 1.17, p.z, p.a + Math.PI / 2, 0.56, 1.12, A.totem, 0.25, 0.115); }
    else if (p.type === PROP.SCOOTER) put(`scooter${pick(p.x / 9, p.z / 9, FLEET.length)}`, p.x, p.z, p.a);
    else if (p.type === PROP.ASIGN) put('sandwich', p.x, p.z, p.a);
    else if (p.type === PROP.HYDRANT) put('hydrant', p.x, p.z, p.a);
    else if (p.type === PROP.CABINET) { put('cabinet', p.x, p.z, p.a, 0, `szafka ${p.len}`, () => cabinet(p.len)); for (const k of [-1, 1]) P.quad(...at(F(p, p.len * 0.3, k * 0.189), 0.95), p.a + k * Math.PI / 2, 0.16, 0.16, A.sign[ART.VOLTAGE]); }
    else if (p.type === PROP.PLANTER) { put('planter', p.x, p.z, p.a, 0, `donica ${p.len}`, () => planter(p.len)); for (const u of p.len > 1.5 ? [-0.42, 0.42] : [0]) { const [x, z] = F(p, u, 0); pots.push({ x, z, r: 0.42, h: 0.62, y: 0.7 }); } }
    else if (p.type === PROP.METRO || p.type === PROP.UNDERPASS) {
      const L = p.len, metro = p.type === PROP.METRO, gate = metro && (gateAt(p.x, p.z) ?? shedAt(p.x, p.z)); S.add(once(`e${L}${gate ? 'g' : ''}`, () => entranceModel(L, !!gate)), p.x, p.z, p.a);
      P.quad(...at(F(p, -L / 2 + 1.32, 0), 1.35), p.a + Math.PI, ENTRANCE_WIDTH - 0.36, 2.66, A.stairs, 0.45);
      if (gate) { both(gate.x, 2.95, gate.z, p.a, 0.95, 0.95, A.sign[ART.METRO], 1, 0.16); continue; }
      const [x, z] = F(p, -L / 2 - 0.35, ENTRANCE_WIDTH / 2 + 0.12); put('msi', x, z, 0, metro ? 0.35 : 0); if (metro) both(x, 3.55, z, p.a, 0.8, 0.8, A.sign[ART.METRO], 1, 0.06); else both(x, 2.7, z, p.a, 0.6, 0.6, A.sign[SIGNS.SUBWAY], 0, 0.05);
    } else if (p.type === PROP.RACK) { if (pick(p.x, p.z, 100) < 34) { const [x, z] = F(p, 0.1, 0.17); bikes.push([x, z, p.a + (pick(p.z, p.x, 2) ? Math.PI : 0) + 0.05, 0, FRAMES[pick(p.x + 3, p.z, FRAMES.length)]]); } }
    else if (p.type === PROP.RENTAL) { put('dock', p.x, p.z, p.a); if (pick(p.x, p.z, 10) < 7) { const [x, z] = F(p, -0.62, 0); bikes.push([x, z, p.a, 0, RENT]); } }
    else if (p.type === PROP.COLUMN) { // resztki starych plakatów, na nich cztery duże i pięć mniejszych, naklejone nierówno i na zakładkę
      const T = 6.28319, q = (k) => pick(p.x + k * 7, p.z - k * 3, 97) / 96 - 0.5, on = (n, k, kind) => fotoOn(fotoUv(n), kind, p.x + k * 5, p.z + k), old = pick(p.x, p.z, PLAKATY.length);
      for (const [n, y0, y1, k0] of [[3, 0.38, 1.46, 0], [3, 1.42, 2.82, 3]]) for (let k = 0; k < n; k++) P.bill(p.x, p.z, 0.587 + k0 * 0.001, y0, y1, -((k + 0.4) / n) * T, -((k + 1.4) / n) * T, A.poster[(k + k0) % 5], 0.1, on(PLAKATY[(old + k * 7 + k0) % PLAKATY.length], k + k0 + 20, LOOK.RESZTKI));
      for (const [n, y0, y1, k0, w, turn] of [[5, 0.42, 1.38, 4, 0.64, 0.4], [4, 1.43, 2.77, 0, 0.89, 0]]) for (let k = 0; k < n; k++) { const i = k0 + k, c = turn - ((k + 0.5) / n) * T + q(i) * 0.16, h = w / 0.6 / 2, d = q(i + 9) * 0.07; P.bill(p.x, p.z, 0.595 + (i % 3) * 0.004, y0 + d, y1 + d, c + h, c - h, A.poster[(i + pick(p.x, p.z, 5)) % 5], 0.2, on(hang(PLAKATY, p.x, p.z, i), i, LOOK.PAPIER), q(i + 17) * 0.05); }
    }
    else if (p.type === PROP.BILLBOARD) for (const k of [0, 1]) P.quad(p.x + Math.cos(p.a + Math.PI * (k + 0.5)) * 0.09, 3, p.z + Math.sin(p.a + Math.PI * (k + 0.5)) * 0.09, p.a + Math.PI * (k + 0.5), p.len * 0.98, 2.1, A.poster[(pick(p.x, p.z, 5) + k) % 5], 0.3, fotoOn(fotoCrop(hang(SZEROKIE, p.x, p.z, k), (p.len * 0.98) / 2.1), LOOK.TABLICA, p.x + k * 3, p.z));
    else if (p.type === PROP.KIOSK) { // okładki gazet w oknach: te same miejsca co kolorowe kartki w modelu
      const cover = (u, v, y, a, w, i) => P.quad(...at(F(p, u, v), y), a, w, 0.262, A.poster[i % 5], 0.12, fotoOn(fotoCrop(PLAKATY[(i * 7 + pick(p.x, p.z, 11)) % PLAKATY.length], w / 0.262), LOOK.FOLIA, u * 9 + y, v));
      for (let i = 0; i < 24; i++) cover((-0.42 + (i % 8) * 0.12) * p.len, 1.036, 1.20 + (i >> 3) * 0.33, p.a + Math.PI / 2, 0.073 * p.len, i);
      for (const k of [-1, 1]) for (let i = 0; i < 10; i++) cover(k * (0.496 * p.len + 0.006), -0.62 + (i % 5) * 0.31, 1.25 + (i >= 5 ? 0.42 : 0), p.a + (k > 0 ? 0 : Math.PI), 0.195, 24 + i + (k > 0 ? 10 : 0));
    }
    else if (p.type === PROP.SHELTER) {
      for (const k of [0, Math.PI]) P.quad(...at(F(p, 2 + (k ? -0.062 : 0.062), 0.65), 1.28), p.a + k, 1.1, 1.68, A.poster[(pick(p.x, p.z, 5) + (k ? 1 : 0)) % 5], 1, fotoOn(fotoUv(hang(PLAKATY, p.x, p.z, k ? 1 : 0)), LOOK.GABLOTA, p.x + k, p.z));
      P.quad(...at(F(p, -1.2, 0.03), 1.5), p.a + Math.PI / 2, 0.62, 0.93, A.poster[TIMETABLE_CELL]); const [x, z] = F(p, -2.55, 1.45); put('post', x, z, 0); both(x, 2.68, z, p.a, 0.55, 0.55, A.sign[ART.STOP], 0, 0.035);
    }
  }
  function at([x, z], y) { return [x, y, z]; }
  const done = (g, material, reach, shadow) => { if (!g) return; const m = new THREE.Mesh(g, material); m.castShadow = shadow; m.receiveShadow = true; m.boundingSphere = g.boundingSphere; m.userData.lod = { at: reach, near: g, far: null }; out.push(m); };
  done(S.build(), propMaterial, 150, true); done(P.build(), A.material, 100, false);
  const o = new THREE.Object3D(), many = ([near, fine], list, at, hdAt) => {
    const m = new THREE.InstancedMesh(near, propMaterial, list.length); list.forEach(([x, z, a, y, c], i) => { o.position.set(x, y, z); o.rotation.set(0, -a, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (c) m.setColorAt(i, c); });
    m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.userData.lod = { at, near, far: null, hd: fine, hdAt }; out.push(m);
  };
  for (const { pair: g, list } of sets.values()) many(g, list, 150, 28);
  if (bikes.length) many(pair('rower', bike), bikes, 60, 22);
  const hedges = buildHedges((tile.fences ?? []).filter((f) => f.k === 'h').map((f) => ({ p: unpack(f.p), h: f.h / 100, w: FENCE_WIDTH.h + 0.12 })), pots);
  if (hedges) out.push(hedges);
  for (const m of out) m.name = 'ulica';
  return out;
}
