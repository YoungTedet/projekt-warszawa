import { readyMaterial, readyModel, readyWall, readyLod } from './gotowe.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { readProps, signalLenses, PROP, ENTRANCE_WIDTH } from '../data/props.js';
import { SIGNS } from '../data/streetscape.js';
import { paint, box, cyl, propMaterial } from './parts.js';
import { printAtlas, PrintBuilder, ART, TIMETABLE_CELL } from './print.js';
import { buildHedges } from './hedge.js';
import { fotoUv, fotoCrop, fotoOn, LOOK } from './grafiki.js';
import { PLAKATY, SZEROKIE, hang } from '../data/grafiki.js';
import { unpack } from '../data/load.js';
import { FENCE_WIDTH } from '../data/props.js';
import { gateAt } from '../landmarks/metro.js';
import { shedAt } from '../landmarks/metro-centrum.js';

// Drobne wyposażenie ulicy złożone w jedną siatkę na kafel (znaki, sygnalizatory, hydranty, szafki, donice, wejścia pod ziemię),
// druga siatka niesie nadruki. Pozycje: tile.signs, tile.plates i nowe typy PROP ze streetscape.js.
const BLACK = [0.035, 0.037, 0.04], GREY = [0.30, 0.31, 0.32], RED = [0.42, 0.025, 0.02], HULL = [0.03, 0.045, 0.04];

class Stamp { // dokleja przesunięte i obrócone kopie modeli
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(g, x, z, a, y = 0, sx = 1, dye = null) { // dye: barwa białych części
    const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, c = Math.cos(a), s = Math.sin(a);
    for (let i = 0; i < P.length; i += 3) { const u = P[i] * sx, v = P[i + 2]; this.p.push(x + u * c - v * s, y + P[i + 1], z + u * s + v * c); this.n.push(N[i] * c - N[i + 2] * s, N[i + 1], N[i] * s + N[i + 2] * c); if (dye && C[i] === 1) this.c.push(...dye); else this.c.push(C[i], C[i + 1], C[i + 2]); }
  }
  build() {
    if (!this.p.length) return null;
    const g = new THREE.BufferGeometry(); for (const [k, d] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, 3)); g.computeBoundingSphere(); return g;
  }
}
const tilt = (g, axis, a) => g[`rotate${axis}`](a);
// Osłona soczewki: półotwarta rurka wystająca w stronę patrzącego (−x).
const visor = (y, z, r) => paint(tilt(new THREE.CylinderGeometry(r * 1.12, r * 1.12, r * 1.9, 9, 1, true, -0.35, Math.PI + 0.7), 'X', Math.PI / 2).rotateY(Math.PI / 2).translate(-0.11 - r * 0.9, y, z), ...HULL);
const inner = (y, z, r) => paint(tilt(new THREE.CylinderGeometry(r * 1.10, r * 1.10, r * 1.9, 9, 1, true, -0.35, Math.PI + 0.7).scale(-1, 1, 1), 'X', Math.PI / 2).rotateY(Math.PI / 2).translate(-0.11 - r * 0.9, y, z), 0.012);
const POST = paint(cyl(0.03, 0.03, 2.95, 6, 0, 1.475, 0), ...GREY);
const MODEL = {
  hydrant: mergeGeometries([paint(cyl(0.16, 0.17, 0.06, 10, 0, 0.03, 0), 0.2), paint(cyl(0.085, 0.085, 0.66, 10, 0, 0.36, 0), ...RED), paint(cyl(0.12, 0.12, 0.17, 10, 0, 0.66, 0), ...RED), paint(cyl(0.05, 0.13, 0.12, 10, 0, 0.80, 0), ...RED), paint(cyl(0.025, 0.025, 0.07, 5, 0, 0.89, 0), 0.25), ...[-1, 1].map((k) => paint(tilt(cyl(0.05, 0.05, 0.13, 8, 0, 0, 0), 'Z', Math.PI / 2).translate(k * 0.16, 0.67, 0), 0.34, 0.34, 0.33))]),
  cabinet: mergeGeometries([paint(box(1.02, 0.12, 0.4, 0, 0.06, 0), 0.22), paint(box(1, 1.12, 0.36, 0, 0.68, 0), 0.43, 0.44, 0.42), paint(box(1.05, 0.05, 0.43, 0, 1.265, 0), 0.36, 0.37, 0.355), ...[-1, 1].flatMap((k) => [paint(box(0.012, 1.06, 0.01, 0, 0.68, k * 0.18), 0.15), paint(box(0.96, 0.012, 0.01, 0, 0.18, k * 0.18), 0.17), paint(box(0.02, 0.12, 0.03, 0.07, 0.72, k * 0.19), 0.1), ...[0.98, 1.02, 1.06].map((y) => paint(box(0.3, 0.012, 0.01, -0.25, y, k * 0.181), 0.2))])]),
  planter: mergeGeometries([paint(box(1, 0.62, 1.08, 0, 0.33, 0), 0.40, 0.39, 0.37), paint(box(0.94, 0.06, 1.0, 0, 0.03, 0), 0.12), paint(box(1.03, 0.07, 1.12, 0, 0.66, 0), 0.45, 0.44, 0.42), paint(box(0.88, 0.02, 0.95, 0, 0.695, 0), 0.05, 0.035, 0.022)]),
  ped: mergeGeometries([paint(cyl(0.05, 0.06, 3.0, 8, 0, 1.5, 0), ...BLACK), paint(box(0.18, 0.62, 0.27, 0, 2.49, 0), ...HULL), paint(box(0.13, 0.2, 0.11, 0.08, 1.12, 0), 0.62, 0.42, 0.02), paint(cyl(0.03, 0.03, 0.02, 8, 0, 0, 0).rotateZ(Math.PI / 2).translate(0.155, 1.13, 0), 0.4, 0.02, 0.02), ...signalLenses({ type: PROP.PEDSIG }).flatMap((l) => [visor(l.y, l.v, l.r), inner(l.y, l.v, l.r)])]),
  msi: mergeGeometries([paint(cyl(0.035, 0.035, 3.05, 8, 0, 1.52, 0), 0.10, 0.105, 0.11), paint(cyl(0.045, 0.045, 0.05, 8, 0, 3.07, 0), 0.10, 0.105, 0.11)]),
  blade: paint(box(1.36, 0.275, 0.026, 0.74, 0, 0), 0.012, 0.03, 0.12),
  board: mergeGeometries([paint(cyl(0.05, 0.06, 3.3, 8, 0, 1.65, 0), ...BLACK), paint(box(0.16, 0.62, 1.52, 0, 3.0, 0), 0.03, 0.032, 0.035), paint(box(0.24, 0.03, 1.58, 0, 3.33, 0), 0.05, 0.052, 0.055)]),
  totem: mergeGeometries([paint(box(0.62, 0.08, 0.3, 0, 0.04, 0), 0.10), paint(box(0.60, 2.1, 0.22, 0, 1.12, 0), 0.055, 0.062, 0.065)]),
  scooter: (() => { // hulajnoga na nóżce: podest, kolumna, kierownica, dwa koła; przód w +x
    const D = [0.03, 0.032, 0.035], rod = (x0, y0, x1, y1, r, c) => { const L = Math.hypot(x1 - x0, y1 - y0); return paint(new THREE.CylinderGeometry(r, r, L, 6, 1, true).rotateZ(Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2).translate((x0 + x1) / 2, (y0 + y1) / 2, 0), ...c); };
    return mergeGeometries([...[-0.46, 0.48].map((x) => paint(tilt(cyl(0.11, 0.11, 0.05, 10, 0, 0, 0), 'X', Math.PI / 2).translate(x, 0.11, 0), ...D)), paint(box(0.62, 0.07, 0.17, -0.06, 0.17, 0), ...D), paint(box(0.56, 0.008, 0.14, -0.06, 0.209, 0), 0.11), paint(box(0.2, 0.05, 0.08, -0.42, 0.24, 0), 1, 1, 1),
      rod(0.24, 0.17, 0.42, 0.30, 0.035, [1, 1, 1]), rod(0.48, 0.11, 0.33, 1.08, 0.027, [1, 1, 1]), paint(box(0.04, 0.035, 0.46, 0.325, 1.09, 0), ...D), paint(box(0.10, 0.05, 0.07, 0.33, 1.13, 0), ...D), paint(box(0.05, 0.05, 0.06, 0.385, 0.98, 0), 0.75), rod(-0.02, 0.15, -0.09, 0.01, 0.011, [0.4, 0.4, 0.4])]);
  })(),
  sandwich: mergeGeometries([-1, 1].flatMap((k) => [paint(box(0.62, 1.05, 0.025, 0, 0, 0).rotateX(-k * 0.2).translate(0, 0.52, k * 0.145), 0.13, 0.085, 0.05), paint(box(0.53, 0.84, 0.006, 0, 0, 0).rotateX(-k * 0.2).translate(0, 0.565, k * 0.153), 0.030, 0.034, 0.032),
    ...[[0.86, 0.34, 0.05, 0.85, 0.80, 0.62], [0.74, 0.40, 0.018, 0.6, 0.6, 0.58], [0.68, 0.28, 0.018, 0.6, 0.6, 0.58], [0.62, 0.36, 0.018, 0.6, 0.6, 0.58], [0.48, 0.22, 0.09, 0.75, 0.35, 0.10], [0.32, 0.30, 0.018, 0.6, 0.6, 0.58]].map(([y, w, h, ...c]) => paint(box(w, h, 0.004, 0, 0, 0).rotateX(-k * 0.2).translate(0, y, k * (0.160 - (y - 0.565) * 0.203)), ...c))])),
  dock: mergeGeometries([paint(box(0.18, 0.62, 0.12, 0.32, 0.31, 0), 0.10, 0.11, 0.12), paint(box(0.2, 0.05, 0.14, 0.32, 0.64, 0), 0.5, 0.36, 0.03)]),
};
// Sygnalizator: maszt, latarnia trójkomorowa obok niego, a nad szeroką jezdnią druga na wysięgniku z ekranem kontrastowym.
function signalModel(p) {
  const parts = [], lenses = signalLenses(p), arm = p.len > 1 ? p.len : 0;
  for (let i = 0; i < lenses.length; i += 3) {
    const l = lenses[i + 1], up = i > 0, k = l.r / 0.1; parts.push(paint(box(0.2, 0.86 * k, 0.29 * k, 0, l.y, l.v), ...HULL));
    if (up) parts.push(paint(box(0.02, 1.28 * k * 0.98, 0.62 * k, 0.09, l.y, l.v), 0.012), ...[-1, 1].map((q) => paint(box(0.022, 1.28 * k * 0.98, 0.03, 0.088, l.y, l.v + q * 0.31 * k), 0.75)));
    for (const q of lenses.slice(i, i + 3)) parts.push(visor(q.y, q.v, q.r), inner(q.y, q.v, q.r));
  }
  if (arm) parts.push(paint(cyl(0.07, 0.115, 6.7, 10, 0, 3.35, 0), ...BLACK), paint(cyl(0.16, 0.16, 0.5, 10, 0, 0.25, 0), ...BLACK), paint(tilt(cyl(0.05, 0.075, arm + 0.4, 8, 0, 0, 0), 'X', -Math.PI / 2).translate(0, 6.5, -arm / 2), ...BLACK), paint(box(0.05, 0.3, 0.05, 0, 6.35, -arm), ...BLACK));
  else parts.push(paint(cyl(0.055, 0.07, 3.6, 8, 0, 1.8, 0), ...BLACK));
  for (const y of [2.68, 3.32]) parts.push(paint(box(0.05, 0.04, 0.2, 0, y, 0.12), ...BLACK));
  parts.push(paint(box(0.12, 0.19, 0.1, 0.08, 1.12, 0.05), 0.62, 0.42, 0.02));
  return mergeGeometries(parts);
}
// Zadaszone zejście: schodów w ziemi nie ma, więc wewnątrz stoi obraz schodów w perspektywie. Lokalne +x prowadzi w dół.
function entranceModel(L, bare = false) { // bare: dach i szkło stawia landmarks/metro.js
  const W = ENTRANCE_WIDTH, h = L / 2, parts = [], steel = [0.075, 0.08, 0.085], stone = [0.36, 0.35, 0.33], glass = [0.045, 0.065, 0.07];
  for (const k of [-1, 1]) {
    const z = k * (W / 2 - 0.1); parts.push(paint(box(L, 0.95, 0.2, 0, 0.475, z), ...stone), paint(box(L + 0.06, 0.06, 0.28, 0, 0.98, z), 0.42, 0.41, 0.39)); if (bare) continue; parts.push(paint(box(L - 1.1, 1.5, 0.03, 0.55, 1.76, z), ...glass));
    for (let u = -h + 0.05; u <= h; u += (L - 0.1) / 4) parts.push(paint(box(0.07, 1.72, 0.07, u, 1.84, z), ...steel));
    parts.push(paint(box(0.04, 0.04, 0.04, 0, 0, 0).scale(1, 1, 1).translate(-h + 0.1, 0.02, z), ...steel), paint(tilt(cyl(0.025, 0.025, 1.1, 6, 0, 0, 0), 'Z', Math.PI / 2).translate(-h + 0.6, 1.12, z - k * 0.16), 0.5));
  }
  if (bare) return mergeGeometries([...parts, paint(box(1.35, 0.025, W - 0.4, -h + 0.66, 0.013, 0), 0.26, 0.255, 0.245), ...[0.1, 0.45, 0.8].map((u) => paint(box(0.06, 0.03, W - 0.45, -h + u, 0.016, 0), 0.55, 0.40, 0.04))]);
  parts.push(paint(box(0.2, 0.95, W, h - 0.1, 0.475, 0), ...stone), paint(box(0.03, 1.5, W - 0.2, h - 0.1, 1.76, 0), ...glass), paint(box(L + 0.9, 0.12, W + 0.5, -0.25, 2.76, 0), ...steel), paint(box(L + 0.94, 0.05, W + 0.54, -0.25, 2.84, 0), 0.30, 0.31, 0.32), paint(box(0.05, 0.22, W + 0.5, -h - 0.7, 2.74, 0), 0.02, 0.05, 0.16));
  parts.push(paint(box(1.3, 0.02, W - 0.4, -h + 0.65, 2.68, 0), 0.62, 0.61, 0.57), paint(box(1.35, 0.025, W - 0.4, -h + 0.66, 0.013, 0), 0.26, 0.255, 0.245), ...[0.1, 0.45, 0.8].map((u) => paint(box(0.06, 0.03, W - 0.45, -h + u, 0.016, 0), 0.55, 0.40, 0.04)));
  return mergeGeometries(parts);
}
const cache = new Map(), once = (k, make) => { if (!cache.has(k)) cache.set(k, make()); return cache.get(k); };

// Rower: dwa koła, rama i kierownica; barwa ramy z instancji.
const BIKE = (() => {
  const T = [0.02, 0.02, 0.022], tube = (x0, y0, x1, y1, r = 0.018, col = [1, 1, 1]) => { const L = Math.hypot(x1 - x0, y1 - y0); return paint(new THREE.CylinderGeometry(r, r, L, 5, 1, true).rotateZ(Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2).translate((x0 + x1) / 2, (y0 + y1) / 2, 0), ...col); };
  const wheel = (x) => [paint(new THREE.TorusGeometry(0.325, 0.02, 4, 16).translate(x, 0.345, 0), ...T), ...[0, 1, 2].map((k) => tube(x - Math.cos(k * 1.05) * 0.31, 0.345 - Math.sin(k * 1.05) * 0.31, x + Math.cos(k * 1.05) * 0.31, 0.345 + Math.sin(k * 1.05) * 0.31, 0.004, [0.5, 0.5, 0.5]))];
  return mergeGeometries([...wheel(-0.52), ...wheel(0.54), tube(-0.06, 0.30, -0.20, 0.82), tube(-0.06, 0.30, 0.36, 0.76), tube(-0.17, 0.72, 0.34, 0.84), tube(-0.52, 0.345, -0.06, 0.30, 0.012), tube(-0.52, 0.345, -0.17, 0.70, 0.011), tube(0.32, 0.92, 0.54, 0.345, 0.015), tube(0.32, 0.92, 0.29, 1.02, 0.014, T),
    paint(box(0.05, 0.03, 0.54, 0.30, 1.03, 0), ...T), paint(box(0.25, 0.05, 0.14, -0.22, 0.90, 0), ...T), tube(-0.20, 0.82, -0.215, 0.90, 0.013, [0.5, 0.5, 0.5]), paint(tilt(cyl(0.085, 0.085, 0.012, 10, 0, 0, 0), 'X', Math.PI / 2).translate(-0.06, 0.30, 0.05), 0.2), paint(box(0.03, 0.02, 0.32, -0.06, 0.18, 0), ...T)]);
})();
// Tablica przed lokalem i donica z dwóch rzędów skrzyń (jedna skrzynia: 0,9 × 0,54 m); z daleka nasze proste modele.
const READY = { board: readyModel('board', MODEL.sandwich), planter: readyModel('planter', MODEL.planter.clone().scale(0.9, 1, 0.48), [0.07, 0.042, 0.022, 0.3]) };
const SIMPLE = { hydrant: readyWall('hydrant', MODEL.hydrant), cabinet: readyWall('cabinet', MODEL.cabinet), scooter: readyWall('scooter', MODEL.scooter) }, CYCLE = readyWall('bike', BIKE); // barwa w wierzchołkach, ten sam materiał co reszta mebli
const FRAMES = ['#1b1c1f', '#2a3550', '#7a1f22', '#c9cbca', '#2f5a4a', '#8a6a35', '#3b3d42'].map((c) => new THREE.Color(c)), RENT = new THREE.Color('#d8dfe2');
const FLEET = [[0.10, 0.42, 0.20], [0.62, 0.50, 0.04], [0.60, 0.12, 0.05]]; // hulajnogi trzech zmyślonych wypożyczalni
const pick = (x, z, n) => Math.abs(Math.round(x * 13.7 + z * 7.9)) % n;

export function buildStreet(tile, streets = []) {
  if (typeof document === 'undefined') return [];
  const A = printAtlas(streets), S = new Stamp(), P = new PrintBuilder(), props = readProps(tile.props), out = [], bikes = [], pots = [], ready = { board: [], planter: [] }, simple = { hydrant: [], cabinet: [], scooter: [] }, F = (p, u, v) => [p.x + u * Math.cos(p.a) - v * Math.sin(p.a), p.z + u * Math.sin(p.a) + v * Math.cos(p.a)];
  const both = (x, y, z, a, w, h, cell, glow, off, foto) => { for (const q of [0, Math.PI]) P.quad(x + Math.cos(a + q) * off, y, z + Math.sin(a + q) * off, a + q, w, h, cell, glow, foto); };

  const signs = tile.signs ?? [], plates = tile.plates ?? [];
  for (let i = 0; i < signs.length; i += 4) {
    const x = signs[i] / 100, z = signs[i + 1] / 100, a = signs[i + 2] / 1000, k = signs[i + 3], h = k === SIGNS.PARKING || k === SIGNS.PAID ? 2.45 : 2.6, w = k === SIGNS.CROSSING ? 0.66 : 0.72;
    S.add(POST, x, z, a); P.quad(x + Math.cos(a) * 0.045, h, z + Math.sin(a) * 0.045, a, w, w, A.sign[k]); P.quad(x + Math.cos(a) * 0.04, h, z + Math.sin(a) * 0.04, a + Math.PI, w * 0.72, w * 0.72, A.sign[ART.BACK]);
  }
  for (let i = 0; i < plates.length; i += 6) {
    const x = plates[i] / 100, z = plates[i + 1] / 100; S.add(MODEL.msi, x, z, 0);
    for (const j of [0, 1]) { const a = plates[i + 2 + 2 * j] / 1000 + (pick(x, z, 2) ? Math.PI : 0), y = 2.86 - j * 0.31, cx = x + Math.cos(a) * 0.74, cz = z + Math.sin(a) * 0.74; S.add(MODEL.blade, x, z, a, y); both(cx, y, cz, a + Math.PI / 2, 1.34, 0.262, A.plate[plates[i + 3 + 2 * j]], 0, 0.0145); }
  }
  for (const p of props) {
    if (p.type === PROP.SIGNAL) S.add(once(`s${p.len}`, () => signalModel(p)), p.x, p.z, p.a);
    else if (p.type === PROP.PEDSIG) S.add(MODEL.ped, p.x, p.z, p.a);
    else if (p.type === PROP.BOARD) { S.add(MODEL.board, p.x, p.z, p.a); both(p.x, 3.0, p.z, p.a, 1.44, 0.54, A.board, 0.8, 0.085); both(p.x, 2.42, p.z, p.a, 0.5, 0.5, A.sign[ART.STOP], 0, 0.07); }
    else if (p.type === PROP.TOTEM) { S.add(MODEL.totem, p.x, p.z, p.a); both(p.x, 1.17, p.z, p.a + Math.PI / 2, 0.56, 1.12, A.totem, 0.25, 0.115); }
    else if (p.type === PROP.SCOOTER) simple.scooter.push([p.x, p.z, p.a, 1, FLEET[pick(p.x / 9, p.z / 9, FLEET.length)]]);
    else if (p.type === PROP.ASIGN) ready.board.push([p.x, p.z, p.a, 1]);
    else if (p.type === PROP.HYDRANT) simple.hydrant.push([p.x, p.z, p.a, 1]);
    else if (p.type === PROP.CABINET) { simple.cabinet.push([p.x, p.z, p.a, p.len]); for (const k of [-1, 1]) P.quad(...at(F(p, p.len * 0.3, k * 0.189), 0.95), p.a + k * Math.PI / 2, 0.16, 0.16, A.sign[ART.VOLTAGE]); }
    else if (p.type === PROP.PLANTER) { const n = p.len > 1.5 ? 2 : 1; for (let k = 0; k < n; k++) for (const v of [-0.27, 0.27]) ready.planter.push([...F(p, (k - (n - 1) / 2) * 0.9, v), p.a, n > 1 ? 1 : p.len / 0.9]); for (const u of p.len > 1.5 ? [-0.42, 0.42] : [0]) { const [x, z] = F(p, u, 0); pots.push({ x, z, r: 0.42, h: 0.62, y: 0.7 }); } }
    else if (p.type === PROP.METRO || p.type === PROP.UNDERPASS) {
      const L = p.len, metro = p.type === PROP.METRO, gate = metro && (gateAt(p.x, p.z) ?? shedAt(p.x, p.z)); S.add(once(`e${L}${gate ? 'g' : ''}`, () => entranceModel(L, !!gate)), p.x, p.z, p.a);
      P.quad(...at(F(p, -L / 2 + 1.32, 0), 1.35), p.a + Math.PI, ENTRANCE_WIDTH - 0.36, 2.66, A.stairs, 0.45);
      if (gate) { both(gate.x, 2.95, gate.z, p.a, 0.95, 0.95, A.sign[ART.METRO], 1, 0.16); continue; }
      const [x, z] = F(p, -L / 2 - 0.35, ENTRANCE_WIDTH / 2 + 0.12); S.add(MODEL.msi, x, z, 0, metro ? 0.35 : 0); if (metro) both(x, 3.55, z, p.a, 0.8, 0.8, A.sign[ART.METRO], 1, 0.06); else both(x, 2.7, z, p.a, 0.6, 0.6, A.sign[SIGNS.SUBWAY], 0, 0.05);
    } else if (p.type === PROP.RACK) { if (pick(p.x, p.z, 100) < 34) { const [x, z] = F(p, 0.1, 0.17); bikes.push([x, z, p.a + (pick(p.z, p.x, 2) ? Math.PI : 0) + 0.05, FRAMES[pick(p.x + 3, p.z, FRAMES.length)]]); } }
    else if (p.type === PROP.RENTAL) { S.add(MODEL.dock, p.x, p.z, p.a); if (pick(p.x, p.z, 10) < 7) { const [x, z] = F(p, -0.62, 0); bikes.push([x, z, p.a, RENT]); } }
    else if (p.type === PROP.COLUMN) { // resztki starych plakatów, na nich cztery duże i pięć mniejszych, naklejone nierówno i na zakładkę
      const T = 6.28319, q = (k) => pick(p.x + k * 7, p.z - k * 3, 97) / 96 - 0.5, on = (n, k, kind) => fotoOn(fotoUv(n), kind, p.x + k * 5, p.z + k), old = pick(p.x, p.z, PLAKATY.length);
      for (const [n, y0, y1, k0] of [[3, 0.38, 1.46, 0], [3, 1.42, 2.82, 3]]) for (let k = 0; k < n; k++) P.bill(p.x, p.z, 0.587 + k0 * 0.001, y0, y1, -((k + 0.4) / n) * T, -((k + 1.4) / n) * T, A.poster[(k + k0) % 5], 0.1, on(PLAKATY[(old + k * 7 + k0) % PLAKATY.length], k + k0 + 20, LOOK.RESZTKI));
      for (const [n, y0, y1, k0, w, turn] of [[5, 0.42, 1.38, 4, 0.64, 0.4], [4, 1.43, 2.77, 0, 0.89, 0]]) for (let k = 0; k < n; k++) { const i = k0 + k, c = turn - ((k + 0.5) / n) * T + q(i) * 0.16, h = w / 0.6 / 2, d = q(i + 9) * 0.07; P.bill(p.x, p.z, 0.595 + (i % 3) * 0.004, y0 + d, y1 + d, c + h, c - h, A.poster[(i + pick(p.x, p.z, 5)) % 5], 0.2, on(hang(PLAKATY, p.x, p.z, i), i, LOOK.PAPIER), q(i + 17) * 0.05); }
    }
    else if (p.type === PROP.BILLBOARD) for (const k of [0, 1]) P.quad(p.x + Math.cos(p.a + Math.PI * (k + 0.5)) * 0.09, 3, p.z + Math.sin(p.a + Math.PI * (k + 0.5)) * 0.09, p.a + Math.PI * (k + 0.5), p.len * 0.98, 2.1, A.poster[(pick(p.x, p.z, 5) + k) % 5], 0.3, fotoOn(fotoCrop(hang(SZEROKIE, p.x, p.z, k), (p.len * 0.98) / 2.1), LOOK.TABLICA, p.x + k * 3, p.z));
    else if (p.type === PROP.SHELTER) {
      for (const k of [0, Math.PI]) P.quad(...at(F(p, 2 + (k ? -0.062 : 0.062), 0.56), 1.28), p.a + k, 1.0, 1.68, A.poster[(pick(p.x, p.z, 5) + (k ? 1 : 0)) % 5], 1, fotoOn(fotoUv(hang(PLAKATY, p.x, p.z, k ? 1 : 0)), LOOK.GABLOTA, p.x + k, p.z));
      P.quad(...at(F(p, -1.2, 0.03), 1.5), p.a + Math.PI / 2, 0.62, 0.93, A.poster[TIMETABLE_CELL]); const [x, z] = F(p, -2.55, 1.45); S.add(POST, x, z, 0); both(x, 2.68, z, p.a, 0.55, 0.55, A.sign[ART.STOP], 0, 0.035);
    }
  }
  function at([x, z], y) { return [x, y, z]; }
  const done = (g, material, reach, shadow) => { if (!g) return; const m = new THREE.Mesh(g, material); m.castShadow = shadow; m.receiveShadow = true; m.boundingSphere = g.boundingSphere; m.userData.lod = { at: reach, near: g, far: null }; out.push(m); };
  done(S.build(), propMaterial, 150, true); done(P.build(), A.material, 100, false);
  if (bikes.length) {
    const m = new THREE.InstancedMesh(CYCLE.near, propMaterial, bikes.length), o = new THREE.Object3D(); bikes.forEach(([x, z, a, c], i) => { o.position.set(x, 0, z); o.rotation.set(0, -a, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c); });
    m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.userData.lod = readyLod(CYCLE, 14, 60); out.push(m);
  }
  for (const [k, l] of [...Object.entries(ready), ...Object.entries(simple)]) if (l.length) {
    const G = READY[k] ?? SIMPLE[k], m = new THREE.InstancedMesh(G.near, READY[k] ? readyMaterial : propMaterial, l.length), o = new THREE.Object3D(); l.forEach(([x, z, a, s, c], i) => { o.position.set(x, 0, z); o.rotation.set(0, -a, 0); o.scale.set(s, 1, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (c) m.setColorAt(i, new THREE.Color(...c)); });
    m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.userData.lod = readyLod(G, k === 'scooter' ? 20 : 40, READY[k] ? 150 : 400); out.push(m);
  }
  const hedges = buildHedges((tile.fences ?? []).filter((f) => f.k === 'h').map((f) => ({ p: unpack(f.p), h: f.h / 100, w: FENCE_WIDTH.h + 0.12 })), pots);
  if (hedges) out.push(hedges);
  for (const m of out) m.name = 'ulica';
  return out;
}
