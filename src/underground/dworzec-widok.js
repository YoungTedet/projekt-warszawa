// Wygląd podziemi Dworca Centralnego: zejście z hali, galeria, schody ruchome, perony, tory i tunel. Układ: dworzec-plan.js, ściany: levels.js, wzory: metro-mesh.js.
// Barwy i proporcje ze zdjęć: granatowe słupy między torami, listwowy sufit z rzędami świetlówek, granit, żółta linia (docs/referencje-dworzec-perony.md).
import * as THREE from 'three';
import earcut from 'earcut';
import { Mesh3, K, stationMaterial } from './metro-mesh.js';
import { steps } from './metro-view.js';
import { Print, CELL as SHOP, LOKALE } from './druk.js';
import { Witryny } from './witryny.js';
import { Fit, Parts } from './detale.js';
import * as D2 from './metro-modele.js';
import { Plates, CELL, Screens, screen, HallBoard, HALL_CELL } from './dworzec-druk.js';
import { StationTraffic } from './dworzec-ruch.js';
import { Consists } from './dworzec-pociagi.js';
import { Folk } from './dworzec-ludzie.js';
import { hallSpots } from '../world/light.js';
import { paint } from '../world/parts.js';
import { mat } from '../world/przedmioty.js';
import { belowMaterial } from './metro-trains.js';
import { underground } from './plan.js';
import { HALL, CORE, KASY, PYLONS } from '../landmarks/dworzec-hala.js';
import { toWorld, toLocal, Y, PLATFORMS, TRACKS, at, FLIGHTS, HALF, GAL, BAY, ESC, BANKS, PILLARS, BENCHES, BINS, PIT, U0, U1 } from './dworzec-plan.js';

const C = { floor: 0x9b978c, wall: 0xb5b1a7, white: 0xd6d5d0, band: 0x5a5854, stone: 0x8e8b84, step: 0x6a6865, nose: 0x9a9892, steel: 0xa7aaab, belt: 0x141516, slat: 0xc4c6c4, beam: 0xaaa79c, blue: 0x2b4674, conc: 0x8d897f, pebble: 0x8a8578, bed: 0x4a3f34, dark: 0x15171d, rail: 0x7d7266, yellow: 0xd99a12, lamp: 0xf4f7ff, dots: 0x8f8c84, black: 0x101113 };
const END = [-292, 212]; // koniec rysowanego tunelu
const dir = (n) => [n[0] * HALL.c - n[2] * HALL.s, n[1], n[0] * HALL.s + n[2] * HALL.c], W3 = ([u, y, v]) => { const [x, z] = toWorld(u, v); return [x, y, z]; };

// Klocki w osiach dworca: punkty [u, y, v]; wzór rozłożony w metrach na płaszczyźnie prostopadłej do normalnej.
class Hall3 extends Mesh3 {
  q(P, n, c, k = 0, a = 0) { const i = Math.abs(n[1]) > 0.7 ? (p) => [p[0], p[2]] : Math.abs(n[0]) > 0.7 ? (p) => [p[2], p[1]] : (p) => [p[0], p[1]]; this.quad(P.map(W3), dir(n), c, P.map(i), k, a); }
  flat(u0, u1, v0, v1, y, c, k = 0, a = 0, up = 1) { this.q([[u0, y, v0], [u1, y, v0], [u1, y, v1], [u0, y, v1]], [0, up, 0], c, k, a); }
  side(v, u0, u1, y0, y1, f, c, k = 0, a = 0) { this.q([[u0, y0, v], [u1, y0, v], [u1, y1, v], [u0, y1, v]], [0, 0, f], c, k, a); }
  face(u, v0, v1, y0, y1, f, c, k = 0, a = 0) { this.q([[u, y0, v0], [u, y0, v1], [u, y1, v1], [u, y1, v0]], [f, 0, 0], c, k, a); }
  block(u0, u1, v0, v1, y0, y1, c, k = 0, a = 0, bottom = false) { this.side(v0, u0, u1, y0, y1, -1, c, k, a); this.side(v1, u0, u1, y0, y1, 1, c, k, a); this.face(u0, v0, v1, y0, y1, -1, c, k, a); this.face(u1, v0, v1, y0, y1, 1, c, k, a); this.flat(u0, u1, v0, v1, y1, c, k, a); if (bottom) this.flat(u0, u1, v0, v1, y0, c, k, a, -1); }
  poly(r, y, c, k = 0, a = 0, up = 1) { const t = earcut(r.flat()); for (let i = 0; i < t.length; i += 3) { const [p, q, s] = [r[t[i]], r[t[i + 1]], r[t[i + 2]]].map(([u, v]) => [u, y, v]); this.q([p, q, s, s], [0, up, 0], c, k, a); } }
  // Pas wzdłuż osi u między dwiema krzywymi v = f(u), g(u).
  strip(us, f, g, y, c, k = 0, a = 0, up = 1) { for (let i = 1; i < us.length; i++) { const p = us[i - 1], q = us[i]; this.q([[p, y, f(p)], [q, y, f(q)], [q, y, g(q)], [p, y, g(p)]], [0, up, 0], c, k, a); } }
  curtain(us, f, y0, y1, face, c, k = 0, a = 0) { for (let i = 1; i < us.length; i++) { const p = us[i - 1], q = us[i]; this.q([[p, y0, f(p)], [q, y0, f(q)], [q, y1, f(q)], [p, y1, f(p)]], [0, 0, face], c, k, a); } }
  tube(a, b, r = 0.022, c = C.steel) { this.bar(W3(a), W3(b), r, c); }
}
// Para modeli w punkcie (u, y, v) dworca; oś u przedmiotu idzie wzdłuż `U`, v wzdłuż `V` (w osiach dworca). Grupy zbiera `D`.
const flatDir = (q) => { const n = dir([q[0], 0, q[1]]); return [n[0], n[2]]; };
const pair = (D, u, y, v, low, high, U = [1, 0], V = [0, 1]) => D.put(W3([u, y, v]), low, (q) => high(new Fit(q, W3([u, y, v]), flatDir(U), flatDir(V))));
const span = (a, b, more = []) => [...new Set([a, b, ...more.filter((u) => u > a && u < b)])].sort((p, q) => p - q);

function gallery() {
  const m = new Hall3(), t = new Print(), shops = new Witryny(), pl = new Plates(), D = new Parts(24, Hall3), { levels } = underground(), G = Y.gallery, T = Y.gtop; let shop = 3;
  const mine = levels.pieces.filter((p) => /^dworzec (galeria|wnęka)/.test(p.id));
  for (const p of mine) { const r = p.ring.map((q) => toLocal(...q)); m.poly(r, G, C.floor, K.granite, 0.55); m.poly(r, T, C.white, 0, 0, -1); }
  // Pas świetlnych płyt w osi i drugi w poprzek przy zejściu, po bokach okrągłe oprawy.
  for (let v = GAL.v0 + 0.6; v < GAL.v1 - 1; v += 2.4) m.flat(-30.15, -28.85, v, Math.min(v + 2.34, GAL.v1), T - 0.02, C.lamp, K.glow, 1.25, -1);
  for (const [a, b] of [[GAL.u0 + 0.3, -30.25], [-28.75, PIT.u1 - 0.6]]) m.flat(a, b, PIT.v - 0.5, PIT.v + 0.5, T - 0.02, C.lamp, K.glow, 1.2, -1);
  for (let v = GAL.v0 + 1.5; v < GAL.v1; v += 2.6) for (const u of [-33, -26]) pair(D, u, T, v, (m) => m.poly(Array.from({ length: 10 }, (_, i) => [u + Math.cos(i * 0.6283) * 0.11, v + Math.sin(i * 0.6283) * 0.11]), T - 0.02, 0xfff2d8, K.glow, 1.5, -1), (f) => D2.dome(f, 0.135, 0.045, 0xfff2d8, 1.5, 0xc9cbc8));
  for (const k of [-0.16, 0, 0.16]) m.flat(-29.5 + k - 0.02, -29.5 + k + 0.02, GAL.v0 + 1, GAL.v1 - 1, G + 0.004, 0xb9bbba, K.steel); // listwy prowadzące
  // Ściany z planu.
  for (const w of levels.walls) {
    if (!w.p.id.startsWith('dworzec') || w.p.deep) continue; const a = toLocal(...w.a), b = toLocal(...w.b), L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = toLocal(HALL.x + w.n[0], HALL.z + w.n[1]), N = [n[0], 0, n[1]]; if (L < 0.02) continue;
    const put = (y0, y1, c, k = 0, p = 0, out = 0) => m.q([[a[0], y0[0], a[1]], [b[0], y0[1], b[1]], [b[0], y1[1], b[1]], [a[0], y1[0], a[1]]].map(([u, y, v]) => [u + n[0] * out, y, v + n[1] * out]), N, c, k, p);
    if (w.p.sky) { if (!w.open) put(w.p.base !== undefined ? [G, G] : w.y0, [0, 0], C.stone, K.granite, 0.35); else if (w.q && !w.q.sky) put([T, T], [0, 0], C.white); continue; }
    if (w.open || (w.p.id.startsWith('dworzec wnęka') && n[0] < -0.7 && Math.abs((a[1] + b[1]) / 2 - PLATFORMS.find((p) => p.no === +w.p.id.at(-1)).c) < 1.6)) continue; // między biegami widać otwór
    put(w.y0, w.y1, C.wall, K.panel, 1.2); put([G, G], [G + 0.14, G + 0.14], C.band, 0, 0, 0.015); put([T - 0.35, T - 0.35], [T, T], C.white, 0, 0, 0.02);
    if (w.p.id !== 'dworzec galeria' || L < 3) continue;
    if (Math.abs(n[1]) > 0.7) { put([G + 0.1, G + 0.1], [T - 0.4, T - 0.4], 0x6d7072, K.ribs, 0, 0.05); continue; } // żaluzja na końcu galerii
    const cnt = Math.floor((L - 0.3) / 3.6), step = L / cnt, left = -(w.b[1] - w.a[1]) * w.n[0] + (w.b[0] - w.a[0]) * w.n[1] > 0, P = (d) => [w.a[0] + ((w.b[0] - w.a[0]) * d) / L, w.a[1] + ((w.b[1] - w.a[1]) * d) / L];
    for (let i = 0; i < cnt; i++) { const id = (shop += 7) % LOKALE.length, { name, znak } = LOKALE[id], d0 = i * step + 0.12, d1 = (i + 1) * step - 0.12, w = d1 - d0, [p, q] = left ? [P(d0), P(d1)] : [P(d1), P(d0)], at = (d) => [p[0] + (q[0] - p[0]) * d / w, p[1] + (q[1] - p[1]) * d / w];
      shops.add(p, q, G + 0.12, G + 2.05, name, { parts: 3, door: id % 3, nr: id, frame: 0xd5d7d6, closed: false }); t.wall(p, q, G + 2.07, G + 2.5, SHOP.band(id), 0.5, 0.09); if (znak) t.wall(at(w / 2 - 0.42), at(w / 2 + 0.42), G + 2.075, G + 2.495, SHOP.white, 0.5, 0.096, 0, 1, znak); }
  }
  // Stopnie zejścia z hali, poręcze po bokach i podwójna pośrodku.
  const v0 = PIT.v - PIT.w / 2, v1 = PIT.v + PIT.w / 2; m.flat(HALF.u1, HALF.u0, v0, v1, HALF.y, C.step, K.granite, 0.6);
  for (const f of FLIGHTS) if (f.n) {
    const run = f.L / f.n, rise = (f.y1 - f.y0) / f.n; for (let i = 0; i < f.n; i++) { const u = f.lo + run * i, y = f.y0 + rise * i; m.face(u, v0, v1, y, y + rise, -1, 0x7d7b77, K.granite, 0.5); m.flat(u, u + run, v0, v1, y + rise, C.step, K.granite, 0.6); m.flat(u, u + 0.05, v0, v1, y + rise + 0.003, i === 0 || i === f.n - 1 ? C.yellow : C.nose); }
  }
  for (const v of [v0 + 0.08, PIT.v - 0.28, PIT.v + 0.28, v1 - 0.08]) { const pts = [[PIT.u1 - 0.3, G], [PIT.u1, G], [HALF.u1, HALF.y], [HALF.u0, HALF.y], [PIT.u0, 0]].map(([u, y]) => [u, y + 0.92, v]), posts = [[PIT.u1, G], [HALF.u1, HALF.y], [HALF.u0, HALF.y], [(PIT.u1 + HALF.u1) / 2, (G + HALF.y) / 2], [(PIT.u0 + HALF.u0) / 2, HALF.y / 2]];
    pair(D, HALF.u1, G + 2, v, (m) => { for (let i = 1; i < pts.length; i++) m.tube(pts[i - 1], pts[i], 0.026); for (const [u, y] of posts) m.tube([u, y, v], [u, y + 0.92, v], 0.018); }, (f) => { const g = ([u, y]) => [u - HALF.u1, y - G - 2, 0]; D2.railLine(f, pts.map(g), 0.026, posts.map(g), 0.92); }); }
  // Schody ruchome z hali: poręcze na bokach szybu.
  for (const f of FLIGHTS) if (f.dir && f.sky) for (const k of [-1, 1]) { const v = f.v + k * (f.w / 2 - 0.05); m.q([[f.lo, f.y0, v - k * 0.04], [f.hi, f.y1, v - k * 0.04], [f.hi, f.y1 + 0.95, v - k * 0.04], [f.lo, f.y0 + 0.95, v - k * 0.04]], [0, 0, -k], C.steel, K.steel); pair(D, f.lo, f.y0, v, (m) => { m.tube([f.lo - 0.5, f.y0 + 0.97, v], [f.lo, f.y0 + 0.97, v], 0.04, C.belt); m.tube([f.lo, f.y0 + 0.97, v], [f.hi, f.y1 + 0.97, v], 0.04, C.belt); }, (q) => D2.belt(q, Fit.bend([[-0.34, 0.70, 0], [-0.46, 0.76, 0], [-0.5, 0.86, 0], [-0.44, 0.97, 0], [0, 0.97, 0], [f.hi - f.lo, f.y1 - f.y0 + 0.97, 0]], 0.08, 3))); }
  // Szyby schodów na perony: ściany, sufit i koniec otworu w stropie.
  for (const b of BANKS) {
    const w = 1.95, a = BAY.u, e = ESC.well; for (const k of [-1, 1]) m.side(b.c + k * w, a, e, Y.ptop, T, -k, C.white); m.face(e, b.c - w, b.c + w, Y.ptop, T, -1, C.white); m.flat(a, e, b.c - w, b.c + w, T, C.white, 0, 0, -1); m.flat(-19.4, -14.6, b.c - 0.35, b.c + 0.35, T - 0.02, C.lamp, K.glow, 1.2, -1);
    hang(pl, D, BAY.u - 1.6, b.c, 1.5, G + 2.25, 0.5, CELL.na(b.no), CELL.hala, T);
  }
  for (const [v, w] of [[-20, 3.6], [20, 3.6]]) hang2(pl, D, -29.5, v, w, G + 2.3, 0.34, v < 0 ? CELL.hala : CELL.perony, v < 0 ? CELL.perony : CELL.hala, T);
  hang(pl, D, -24.2, PIT.v, 3.6, G + 2.3, 0.34, CELL.hala, CELL.perony, T);
  return { m, t, pl, shops, D };
}
// Tablica w poprzek osi u; `west` czyta idący na zachód (patrzy od strony +u), `east` idący na wschód.
function hang(pl, D, u, v, w, y, h, east, west, top) {
  const a = v - w / 2, b = v + w / 2, d = 0.06; pair(D, u, y + h / 2, v, (m) => { m.block(u - d + 0.005, u + d - 0.005, a, b, y, y + h, C.belt, 0, 0, true); for (const q of [a + 0.25, b - 0.25]) m.tube([u, y + h, q], [u, top, q], 0.015); }, (f) => D2.board(f, w, h, d - 0.005, top - y - h, { c: C.belt, frame: 0x2b2d2f, rods: [0.25 - w / 2, w / 2 - 0.25] }), [0, 1], [1, 0]);
  if (east) pl.quad([[u - d, y, a], [u - d, y, b], [u - d, y + h, b], [u - d, y + h, a]].map(W3), dir([-1, 0, 0]), east); if (west) pl.quad([[u + d, y, b], [u + d, y, a], [u + d, y + h, a], [u + d, y + h, b]].map(W3), dir([1, 0, 0]), west);
}
// Tablica w poprzek osi v (galeria biegnie na południe).
function hang2(pl, D, u, v, w, y, h, south, north, top) {
  const a = u - w / 2, b = u + w / 2, d = 0.06; pair(D, u, y + h / 2, v, (m) => { m.block(a, b, v - d + 0.005, v + d - 0.005, y, y + h, C.belt, 0, 0, true); for (const q of [a + 0.25, b - 0.25]) m.tube([q, y + h, v], [q, top, v], 0.015); }, (f) => D2.board(f, w, h, d - 0.005, top - y - h, { c: C.belt, frame: 0x2b2d2f, rods: [0.25 - w / 2, w / 2 - 0.25] }));
  pl.quad([[b, y, v - d], [a, y, v - d], [a, y + h, v - d], [b, y + h, v - d]].map(W3), dir([0, 0, -1]), south); pl.quad([[a, y, v + d], [b, y, v + d], [b, y + h, v + d], [a, y + h, v + d]].map(W3), dir([0, 0, 1]), north);
}

function platforms() {
  const m = new Hall3(), pl = new Plates(), scr = new Plates(2048, 600), D = new Parts(24, Hall3), P = Y.platform, T = Y.ptop, B = Y.bed;
  for (const p of PLATFORMS) {
    const us = span(U0, U1, [...p.us, BAY.u, ESC.well, -150, -100, -50, 0, 50]), mid = (u) => (p.north(u) + p.south(u)) / 2, open = (u) => u >= BAY.u - 0.01 && u <= ESC.well + 0.01, sets = [us.filter((u) => u <= BAY.u), us.filter(open), us.filter((u) => u >= ESC.well)];
    m.poly([...us.map((u) => [u, p.north(u)]), ...[...us].reverse().map((u) => [u, p.south(u)])], P, C.floor, K.granite, 0.5);
    for (const [edge, s] of [[p.north, 1], [p.south, -1]]) { // s: w głąb peronu
      const o = (d) => (u) => edge(u) + s * d; m.strip(us, o(0.02), o(0.72), P + 0.003, C.dots, K.dots); m.strip(us, o(0.80), o(0.92), P + 0.004, C.yellow); for (const d of [2.0, 2.14, 2.28]) m.strip(us, o(d), o(d + 0.045), P + 0.004, 0xb9bbba, K.steel);
      m.curtain(us, edge, P - 0.22, P, -s, C.conc, K.concrete); m.strip(us, o(0), o(0.35), P - 0.22, C.dark, 0, 0, -1); m.curtain(us, o(0.35), B, P - 0.22, -s, 0x4b463f, K.concrete);
      // Sufit z listew od belki przy torze do szczeliny pośrodku, po obu stronach rząd świetlówek.
      for (const [i, set] of sets.entries()) { const inner = i === 1 ? () => p.c - s * 1.95 : (u) => mid(u) - s * 0.42; m.strip(set, o(0.35), inner, T, C.slat, K.ribs, 1, -1); if (i !== 1) m.strip(set, (u) => mid(u) - s * 0.62, (u) => mid(u) - s * 0.5, T - 0.05, C.lamp, K.glow, 1.7, -1); }
      m.strip(us, o(0.45), o(0.57), T - 0.05, C.lamp, K.glow, 1.7, -1); m.curtain(us, o(0.35), T - 0.55, T, s, C.white); m.curtain(us, o(0.05), T - 0.55, Y.roof, -s, C.beam, K.concrete); m.strip(us, o(0.05), o(0.35), T - 0.55, C.beam, K.concrete, 0, -1);
    }
    for (const i of [0, 2]) { m.strip(sets[i], (u) => mid(u) - 0.42, (u) => mid(u) + 0.42, T + 0.35, C.dark, 0, 0, -1); for (const s of [-1, 1]) m.curtain(sets[i], (u) => mid(u) + s * 0.42, T, T + 0.35, -s, C.dark); }
    for (const [u, f] of [[U0, 1], [U1, -1]]) { const c = mid(u); m.face(u + f * 0.02, p.north(u) + 0.1, p.south(u) - 0.1, P, T, f, C.conc, K.concrete); m.face(u, p.north(u), p.south(u), B, Y.roof, -f, C.conc, K.concrete); m.face(u + f * 0.06, c - 0.5, c + 0.5, P, P + 2.1, f, 0x4d5356, K.steel); pl.quad([[u + f * 0.09, P + 2.3, c + f * 0.5], [u + f * 0.09, P + 2.3, c - f * 0.5], [u + f * 0.09, P + 2.63, c - f * 0.5], [u + f * 0.09, P + 2.63, c + f * 0.5]].map(W3), dir([f, 0, 0]), CELL.wyjscie); }
    // Tablice: numer peronu w osi, numery torów i ekrany nad krawędziami, zegar.
    for (const u of [-212, -165, -118, -62, -3, 48, 92, 128]) { const c = mid(u), w = p.south(u) - p.north(u); if (w > 6) hang(pl, D, u, c, 3.8, P + 2.75, 0.36, CELL.peron(p.no), CELL.peron(p.no), T); if (w > 9) for (const [tor, v] of [[p.n, p.north(u) + 2.1], [p.s, p.south(u) - 2.1]]) { hang(pl, D, u + 5, v, 2.4, P + 2.95, 0.23, CELL.track(tor), CELL.track(tor), T); hang(scr, D, u + 5, v, 1.3, P + 2.14, 0.77, screen(tor), screen(tor), P + 2.95); } }
    hang(pl, D, 8, mid(8), 0.62, P + 3.1, 0.62, CELL.zegar, CELL.zegar, T); hang(pl, D, -44, mid(-44), 4.6, P + 2.9, 0.43, CELL.nazwa, CELL.nazwa, T); hang(pl, D, 70, mid(70), 4.6, P + 2.9, 0.43, CELL.nazwa, CELL.nazwa, T);
  }
  for (const [u, v, r] of PILLARS) m.block(u - r, u + r, v - r, v + r, P, T, C.pebble, K.granite, 1.6);
  // Schody ruchome: stalowe boki, spód i gumowe poręcze.
  for (const b of BANKS) {
    const y = (u) => P + ((ESC.foot - u) / (ESC.foot - ESC.top)) * (Y.gallery - P), t = ESC.top, f = ESC.foot, o = [b.gaps[0][0], b.gaps[2][1]];
    for (const [v, k] of [[o[0], -1], [o[1], 1]]) m.q([[t, y(t) - 1.05, v], [f, y(f) - 1.05, v], [f, y(f) + 0.96, v], [t, y(t) + 0.96, v]], [0, 0, k], C.steel, K.steel);
    m.q([[t, y(t) - 1.05, o[0]], [f, y(f) - 1.05, o[0]], [f, y(f) - 1.05, o[1]], [t, y(t) - 1.05, o[1]]], [-0.45, -0.89, 0], 0x5c5e60, K.steel); m.block(t - 0.4, t, o[0], o[1], P, Y.gallery - 0.01, C.pebble, K.granite, 1.6);
    for (const [v0, v1] of b.gaps) {
      for (const [v, k] of [[v0, -1], [v1, 1]]) m.q([[t, y(t), v], [f, y(f), v], [f, y(f) + 0.96, v], [t, y(t) + 0.96, v]], [0, 0, k], C.steel, K.steel); m.q([[t, y(t) + 0.96, v0], [f, y(f) + 0.96, v0], [f, y(f) + 0.96, v1], [t, y(t) + 0.96, v1]], [0.45, 0.89, 0], C.steel, K.steel);
      const c = (v0 + v1) / 2, w = v1 - v0, G = Y.gallery;
      pair(D, (f + t) / 2, P + 2, c, (m) => { m.block(f, f + ESC.newel, v0, v1, P, P + 0.96, C.steel, K.steel); m.block(t - ESC.newel, t, v0, v1, G, G + 0.96, C.steel, K.steel); m.tube([f + ESC.newel, P + 0.98, c], [f, P + 0.98, c], 0.045, C.belt); m.tube([f, P + 0.98, c], [t, G + 0.98, c], 0.045, C.belt); m.tube([t, G + 0.98, c], [t - ESC.newel, G + 0.98, c], 0.045, C.belt); },
        (q) => { const L = f - t, F = q.shift(-L / 2, -2, 0); D2.movingRail(F, L, 0, G - P, w, { e: ESC.newel - 0.14, over: 0, up: 0.98, plinth: 0x8f9294 }); for (const [a, b, y] of [[-0.62, 0, 0], [L, L + 0.62, G - P]]) F.box(a, b, -w / 2, w / 2, y, y + 0.96, C.steel, { k: K.steel, r: 0.014, bottom: false }); }, [-1, 0]);
    }
  }
  // Ławki z siedziskiem na stalowych nogach i kosze.
  for (const [u, v] of BENCHES) pair(D, u, P, v, (m) => { for (const k of [-1, 1]) m.block(u - 1.45, u + 1.45, v + k * 0.27 - 0.22, v + k * 0.27 + 0.22, P + 0.4, P + 0.45, 0x6a6e70, K.steel, 0, true); for (const d of [-1.1, 1.1]) m.block(u + d - 0.04, u + d + 0.04, v - 0.45, v + 0.45, P, P + 0.4, 0x3a3c3e, K.steel); m.block(u - 1.45, u + 1.45, v - 0.03, v + 0.03, P + 0.45, P + 0.85, 0x6a6e70, K.steel); }, D2.stationBench);
  for (const [u, v] of BINS) pair(D, u, P, v, (m) => { m.block(u - 0.26, u + 0.26, v - 0.26, v + 0.26, P, P + 0.92, 0x8f9294, K.steel); m.flat(u - 0.15, u + 0.15, v - 0.15, v + 0.15, P + 0.923, C.black); }, (f) => D2.squareBin(f, 0.26, 0.92));

  // Tory: podtorze, szyny, przewód; granatowe słupy między torami, ściany i ciemny strop tunelu.
  const U = span(...END, Object.values(TRACKS).flatMap((l) => l.map((q) => q[0]))), T7 = (u) => at(TRACKS[7], u) + 3.2, T8 = (u) => at(TRACKS[8], u) - 3.2;
  m.strip(U, T8, T7, B, C.bed, K.bed); m.strip(U, T8, T7, Y.roof, 0x232731, K.concrete, 0, -1); m.curtain(U, T7, B, Y.roof, -1, 0x6b665c, K.panel, 1.5); m.curtain(U, T8, B, Y.roof, 1, 0x6b665c, K.panel, 1.5); m.face(END[0], T8(END[0]), T7(END[0]), B, Y.roof, 1, 0x030304); m.face(END[1], T8(END[1]), T7(END[1]), B, Y.roof, -1, 0x030304);
  for (const l of Object.values(TRACKS)) { const v = (d) => (u) => at(l, u) + d; for (const k of [-0.7525, 0.7525]) { m.strip(U, v(k - 0.036), v(k + 0.036), Y.rail, 0xa8a39a, K.steel); for (const s of [-1, 1]) m.curtain(U, v(k + s * 0.036), B + 0.12, Y.rail, s, C.rail); } for (let i = 1; i < U.length; i++) m.tube([U[i - 1], Y.rail + 5.05, at(l, U[i - 1])], [U[i], Y.rail + 5.05, at(l, U[i])], 0.014, 0x3a2a20); }
  for (const [a, b] of [[3, 5], [1, 2], [6, 4]]) for (let u = END[0] + 5; u < END[1]; u += 6) {
    const va = at(TRACKS[a], u), vb = at(TRACKS[b], u); if (Math.abs(va - vb) < 4.6) continue; const v = (va + vb) / 2, d = 0.3, lo = 0.45, hi = 0.8, blue = u > U0 && u < U1, c = blue ? C.blue : C.conc, k = K.concrete;
    for (const s of [-1, 1]) { m.q([[u - lo, B, v + s * d], [u + lo, B, v + s * d], [u + hi, Y.roof, v + s * d], [u - hi, Y.roof, v + s * d]], [0, 0, s], c, k); m.q([[u + s * lo, B, v - d], [u + s * lo, B, v + d], [u + s * hi, Y.roof, v + d], [u + s * hi, Y.roof, v - d]], [s, 0, 0], c, k); }
  }
  return { m, pl, scr, D };
}

// Podkłady: jedna siatka instancji.
function sleepers() {
  const list = []; for (const l of Object.values(TRACKS)) for (let u = -270; u < 200; u += 0.65) { const v = at(l, u), a = Math.atan2(at(l, u + 0.5) - v, 0.5); list.push([u, v, a]); }
  const o = new THREE.InstancedMesh(paint(new THREE.BoxGeometry(0.26, 0.14, 2.5), ...mat('drewno', 0x5d564b)), belowMaterial(), list.length), M = new THREE.Matrix4(), base = Math.atan2(HALL.s, HALL.c); list.forEach(([u, v, a], i) => { const [x, z] = toWorld(u, v); M.makeRotationY(-(base + a)).setPosition(x, Y.bed + 0.06, z); o.setMatrixAt(i, M); }); o.computeBoundingSphere(); return o;
}

// Tablice odjazdów w hali: 2 cm przed polami narysowanymi w atlasie hali (decor/dworzec-druk.js), które widać tylko z daleka od zejść.
function hallBoards() {
  const pl = new Plates(2048, 1264), c = (CORE.v0 + CORE.v1) / 2, west = CORE.u + 0.14 + 0.25, east = KASY.u - 0.12 - 0.05, k = 0.4;
  for (const [i, a, b] of [[0, c + 3.2, c + 0.03], [1, c - 0.03, c - 3.2]]) pl.quad([[west, 3, a], [west, 3, b], [west, 4.97, b], [west, 4.97, a]].map(W3), dir([1, 0, 0]), HALL_CELL[i]);
  for (const [i, a, b] of [[0, k - 3.7, k - 0.04], [1, k + 0.04, k + 3.7]]) pl.quad([[east, 3.47, a], [east, 3.47, b], [east, 5.95, b], [east, 5.95, a]].map(W3), dir([-1, 0, 0]), HALL_CELL[i]);
  for (const [x, v, f] of PYLONS) { const u = x + f * 0.2; pl.quad([[u, 0.95, v + 0.38 * f], [u, 0.95, v - 0.38 * f], [u, 2.05, v - 0.38 * f], [u, 2.05, v + 0.38 * f]].map(W3), dir([f, 0, 0]), HALL_CELL[2]); } // słupki z ekranem
  return pl;
}

// Nocą hala oświetla ludzi i posadzkę: światła co 8 m, każde w cztery strony (mapa lamp w light.js).
for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) for (const n of [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]]) { const [x, z] = toWorld(-40 + i * 8, -16 + j * 8), [nx, , nz] = dir(n); hallSpots.push(x, z, nx, nz); }

export function createDworzec(scene) {
  const group = new THREE.Group(), low = new THREE.Group(); group.name = 'dworzec podziemia'; group.add(low); const mat = stationMaterial(), put = (o, name, to = group) => { o.name = name; o.matrixAutoUpdate = false; o.receiveShadow = to === group; to.add(o); return o; };
  const g = gallery(), p = platforms(); put(g.D.join(g.m, mat, group, 'dworzec dokładne'), 'dworzec galeria'); if (g.t.i.length) put(g.t.mesh(), 'dworzec szyldy'); put(g.shops.mesh(), 'dworzec witryny'); put(g.pl.mesh(), 'dworzec tablice galerii');
  put(p.D.join(p.m, mat, low, 'dworzec dokładne'), 'dworzec perony', low); put(p.pl.mesh(), 'dworzec tablice peronów', low); put(sleepers(), 'dworzec podkłady', low); const table = new Screens(), sim = new StationTraffic(), trains = new Consists(low); put(p.scr.mesh(table.t), 'dworzec ekrany', low); const board = new HallBoard(), folk = new Folk(scene, sim), tab = put(hallBoards().mesh(board.t), 'dworzec tablica w hali'); group.remove(tab); tab.userData.lod = { at: 1e4, near: tab.geometry, far: tab.geometry, gone: 1e5 }; tab.boundingSphere = tab.geometry.boundingSphere; let wait = 0; const esc = [put(steps(FLIGHTS.filter((f) => f.sky)), 'dworzec schody z hali'), put(steps(FLIGHTS.filter((f) => !f.sky)), 'dworzec schody na perony', low)];
  // idle: co klatkę także wtedy, gdy podziemia są schowane. Rozkład biegnie, a tablica w hali (osobna siatka w scenie) jest aktualna z każdej odległości, z której widać ją przez szyby.
  return { group, sim, folk, trains, board: tab, near: (me) => me.x < 40, idle(dt, me) { sim.clock += dt; if ((wait -= dt) > 0 || Math.hypot(me.x - HALL.x, me.z - HALL.z) > 300) return; wait = 1; sim.settle(true); board.update(sim, 1); }, update(dt, me) {
    sim.update(dt); folk.update(me); g.D.choose(me); if (me.y < -1) p.D.choose(me); if (me.y > -5) board.update(sim, dt); low.visible = me.y < -1; if (low.visible) { trains.update(sim, me); table.update(sim); } for (const e of esc) e.userData.time.value = (e.userData.time.value + dt) % 3600; } }; // z hali peronów nie widać
}
