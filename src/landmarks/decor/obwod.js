// Ozdoby kamienic i gmachów przy ulicach okalających kwartał: szczyty, dachówka, wykusze, wieżyczki, portale, żebra Żyletkowca, kolumny poczty.
// Okna, balkony i gzymsy rysuje zwykła elewacja; tu jest tylko to, po czym budynek się poznaje. Wymiary ocenione ze zdjęć: docs/referencje-obwod.md.
import { Carver } from './rzezbiarz.js';
import { Wall } from './sciana.js';
import { FotoBuilder, fotoFit, fotoOn, LOOK } from '../../world/grafiki.js';
import { MIEJSCA } from '../../data/grafiki.js';

const FOTO = new FotoBuilder(); // zdjęcia na tablicach reklamowych
const range = (n) => Array.from({ length: n }, (_, i) => i), PANE = 0x59656d, IRON = 0x2b2d2f, TILE = 0x8a4a3a, COPPER = 0x6f9384, ZINC = 0x6d7578;

// S – to, co widać z daleka (bryły), D – drobiazg z bliska (okna, poręcze).
class Site {
  constructor() { this.S = new Carver(); this.D = new Carver(); }
  walls(a, b) { return { F: new Wall(this.S, a, b, 1), G: new Wall(this.D, a, b, 1) }; }
  build(name, material) {
    return [[this.S, `${name}`, 1500], [this.D, `${name} drobne`, 380]].filter(([c]) => c.mb.count).map(([c, n, at]) => { const m = c.mesh(material, { cast: c === this.S }); m.name = n; m.boundingSphere = m.geometry.boundingSphere; m.userData.lod = { at, near: m.geometry, far: null }; return m; });
  }
}
const hip = (F, t0, t1, d0, d1, y0, y1, inset, c) => { // ścięty dach nad prostokątem: d0 z tyłu, d1 z przodu
  const lo = [[t0, d1], [t1, d1], [t1, d0], [t0, d0]], hi = [[t0 + inset, d1 - inset], [t1 - inset, d1 - inset], [t1 - inset, d0 + inset], [t0 + inset, d0 + inset]], out = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  range(4).forEach((i) => { const j = (i + 1) % 4, [ot, od] = out[i]; F.C.face([F.at(lo[i][0], y0, lo[i][1]), F.at(lo[j][0], y0, lo[j][1]), F.at(hi[j][0], y1, hi[j][1]), F.at(hi[i][0], y1, hi[i][1])], c, [F.tu * ot + F.nu * od, 0.4, F.tv * ot + F.nv * od]); });
  F.C.face(hi.map(([t, d]) => F.at(t, y1, d)), c, [0, 1, 0]);
};
// Połać od ulicy: okap przed ścianą, kalenica w głębi, z tyłu drugi spadek i trójkątne szczyty.
function slope(F, t0, t1, y, rise, deep, c, side = c) {
  const e = 0.4; F.C.face([F.at(t0, y, e), F.at(t1, y, e), F.at(t1, y + rise, -deep), F.at(t0, y + rise, -deep)], c, [F.nu, 1, F.nv]); F.C.face([F.at(t0, y, -2 * deep), F.at(t1, y, -2 * deep), F.at(t1, y + rise, -deep), F.at(t0, y + rise, -deep)], c, [-F.nu, 1, -F.nv]);
  for (const [t, s] of [[t0, -1], [t1, 1]]) F.C.face([F.at(t, y, e), F.at(t, y + rise, -deep), F.at(t, y, -2 * deep)], side, [F.tu * s, 0, F.tv * s]); F.block(t0, t1, y - 0.18, y + 0.02, 0, e + 0.1, 0x7f8486);
}
// Szczyt schodkowy: trzy stopnie z gzymsami i trójkąt albo półkole na wierzchu; w środku okno zamknięte łukiem.
function gable({ F, G }, t, w, y, h, c, trim, { top = 'tri', win = true, glass = PANE } = {}) {
  const st = [[1, 0, 0.36], [0.72, 0.36, 0.70]]; for (const [k, a, b] of st) { F.block(t - w * k / 2, t + w * k / 2, y + h * a, y + h * b, -0.7, 0.1, c); F.block(t - w * k / 2 - 0.12, t + w * k / 2 + 0.12, y + h * b - 0.14, y + h * b + 0.02, -0.75, 0.24, trim); }
  const y1 = y + h * 0.70, r = w * 0.27; if (top === 'tri') { F.poly([[t - r - 0.1, y1], [t + r + 0.1, y1], [t, y + h]], 0.12, c); F.poly([[t - r - 0.1, y1], [t + r + 0.1, y1], [t, y + h]], -0.6, c); for (const s of [-1, 1]) F.C.face([F.at(t + s * (r + 0.2), y1, -0.65), F.at(t + s * (r + 0.2), y1, 0.24), F.at(t, y + h + 0.1, 0.24), F.at(t, y + h + 0.1, -0.65)], trim, [F.tu * s, 1, F.tv * s]); }
  else { F.half(t, y1, r, 0.12, c); F.half(t, y1, r, -0.6, c); F.ring(t, y1, r, r + 0.16, -0.65, 0.24, trim, 10); }
  for (const s of [-1, 1]) F.block(t + s * w * 0.43 - 0.16, t + s * w * 0.43 + 0.16, y + h * 0.36, y + h * 0.36 + 0.75, -0.3, 0.05, trim);
  if (win) G.archWindow(t, Math.min(1.7, w * 0.3), y + h * 0.10, y + h * 0.40, { glass, stone: trim, d: 0.13, rim: 0.18 });
}
// Wykusz o ściętych bokach: n kondygnacji po fh metrów od wysokości y, spód na wspornikach, na wierzchu balkon.
function oriel({ F, G }, t, w, y, fh, n, c, trim, { deep = 0.85, frame = 0xdad8d0, rail = true } = {}) {
  const pts = [[t - w / 2, 0], [t - w / 2 + deep * 0.75, deep], [t + w / 2 - deep * 0.75, deep], [t + w / 2, 0]], P = pts.map(([a, d]) => { const q = F.at(a, 0, d); return [q[0], q[2]]; }), top = y + fh * n;
  range(3).forEach((i) => { const A = new Wall(F.C, P[i], P[i + 1], 1), B = new Wall(G.C, P[i], P[i + 1], 1), L = A.L; A.quad(0, L, y, top, 0, c);
    for (const f of range(n)) { const y0 = y + f * fh; A.block(-0.02, L + 0.02, y0 + fh - 0.16, y0 + fh, 0, 0.09, trim); if (i === 1) { const k = Math.max(1, Math.round(L / 1.35)); for (const j of range(k)) B.window((j + 0.5) * L / k, Math.min(1.1, L / k - 0.22), y0 + 0.78, y0 + fh * 0.84, { frame }); } else if (L > 0.75) B.window(L / 2, L - 0.4, y0 + 0.78, y0 + fh * 0.84, { frame, nx: 1 }); }
    A.block(-0.05, L + 0.05, top - 0.05, top + 0.16, -0.05, 0.2, trim); if (rail) B.rail(0, L, top + 0.16, 0.95, 0.05, IRON); });
  for (const [k, a] of [[0.92, 0.25], [0.7, 0.5], [0.42, 0.78]]) F.block(t - w * k / 2, t + w * k / 2, y - a, y - a + 0.27, 0, deep * k, trim);
  F.C.face(pts.map(([a, d]) => F.at(a, y, d)), trim, [0, -1, 0]); F.C.face(pts.map(([a, d]) => F.at(a, top + 0.1, d)), 0x8a8c8a, [0, 1, 0]);
}
// Kwadratowa wieżyczka nad okapem: arkadowe okna, gzyms i hełm.
function turret({ F, G }, t0, t1, y, h, c, trim, roof, { deep = 5, cap = 2.4 } = {}) {
  const w = t1 - t0, n = Math.max(1, Math.round(w / 1.9)); F.block(t0, t1, y, y + h, -deep, 0.18, c); F.C.face([F.at(t0, y, -deep), F.at(t1, y, -deep), F.at(t1, y + h, -deep), F.at(t0, y + h, -deep)], c, [-F.nu, 0, -F.nv]);
  F.block(t0 - 0.25, t1 + 0.25, y + h - 0.35, y + h, -deep - 0.25, 0.5, trim); F.block(t0 - 0.12, t1 + 0.12, y - 0.1, y + 0.2, -deep, 0.34, trim); hip(F, t0 - 0.2, t1 + 0.2, -deep - 0.2, 0.45, y + h, y + h + cap, Math.min(w, deep) * 0.33, roof);
  for (const i of range(n)) G.archWindow(t0 + (i + 0.5) * w / n, w / n * 0.56, y + 0.7, y + h * 0.58, { stone: trim, d: 0.21, rim: 0.14, nx: 2, ny: 2 });
}
const pediment = (F, t, w, y, h, c, trim) => { F.poly([[t - w / 2, y], [t + w / 2, y], [t, y + h]], 0.2, c); F.poly([[t - w / 2, y], [t + w / 2, y], [t, y + h]], -0.3, c); for (const s of [-1, 1]) F.C.face([F.at(t + s * (w / 2 + 0.25), y, -0.35), F.at(t + s * (w / 2 + 0.25), y, 0.42), F.at(t, y + h + 0.16, 0.42), F.at(t, y + h + 0.16, -0.35)], trim, [F.tu * s * 0.4, 1, F.tv * s * 0.4]); F.block(t - w / 2 - 0.3, t + w / 2 + 0.3, y - 0.22, y, 0, 0.46, trim); };
const dormer = ({ F, G }, t, w, y, h, c, trim, roof) => { F.block(t - w / 2, t + w / 2, y, y + h, -2.4, -0.15, c); F.C.face([F.at(t - w / 2 - 0.15, y + h, 0), F.at(t, y + h + w * 0.42, 0), F.at(t, y + h + w * 0.42, -2.6), F.at(t - w / 2 - 0.15, y + h, -2.6)], roof, [-F.tu, 1, -F.tv]); F.C.face([F.at(t + w / 2 + 0.15, y + h, 0), F.at(t, y + h + w * 0.42, 0), F.at(t, y + h + w * 0.42, -2.6), F.at(t + w / 2 + 0.15, y + h, -2.6)], roof, [F.tu, 1, F.tv]); F.poly([[t - w / 2, y + h], [t + w / 2, y + h], [t, y + h + w * 0.40]], -0.12, trim); G.window(t, w * 0.62, y + 0.3, y + h - 0.2, { d: -0.12 }); };
// Łukowe nadokienniki całego piętra, w rytmie okien elewacji (przęsło jak ERAS w world/buildings.js).
const arches = (F, y, c, { bay = 2.35, from = 0, to = F.L, r = 0.62 } = {}) => { const n = Math.max(1, Math.round(F.L / bay)), w = F.L / n; for (const i of range(n)) { const t = (i + 0.5) * w; if (t > from && t < to) { F.ring(t, y, r, r + 0.2, 0, 0.14, c, 8, 0.75); F.block(t - 0.11, t + 0.11, y + r * 0.75 + 0.02, y + r * 0.75 + 0.36, 0, 0.22, c); } } };
// Loggia na ostatnim piętrze wieży narożnej: filary, arkady, ciemne wnętrze, gzyms i niski dach. ring – narożniki jak w obrysie budynku.
function loggia(site, ring, y, h, c, trim, roof) {
  const n = ring.length; let long = null; ring.forEach((p, i) => {
    const { F } = site.walls(p, ring[(i + 1) % n]), L = F.L, k = Math.max(2, Math.round(L / 2.3)), w = L / k, r = w * 0.34, ys = y + h - 1.1 - r; if (!long || L > long.L) long = F;
    F.quad(1.3, L - 1.3, y, y + h, -1.5, 0x6f675a); F.block(0, L, y, y + 0.95, -0.4, 0.06, c); F.block(0, L, y + 0.95, y + 1.07, -0.46, 0.14, trim); F.block(0, L, ys + r + 0.1, y + h, -0.4, 0.06, c); F.block(-0.4, L + 0.4, y + h - 0.32, y + h, -0.4, 0.55, trim); F.block(-0.15, L + 0.15, y - 0.2, y + 0.05, -0.2, 0.25, trim);
    for (const j of range(k + 1)) F.block(Math.max(0, j * w - (w / 2 - r)), Math.min(L, j * w + (w / 2 - r)), y + 1.07, ys + r + 0.12, -0.4, 0.06, c); for (const j of range(k)) { const t = (j + 0.5) * w; for (const s of [-1, 1]) for (const q of range(5)) { const a = (Math.PI / 2) * q / 5, b = (Math.PI / 2) * (q + 1) / 5; F.poly([[t + s * r * Math.cos(a), ys + r * Math.sin(a)], [t + s * r, ys + r + 0.12], [t + s * r * Math.cos(b), ys + r * Math.sin(b)]], 0.06, c); } F.ring(t, ys, r - 0.02, r + 0.16, -0.38, 0.12, trim, 8); }
  });
  const [cx, cz] = ring.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]), g = (p, k) => [p[0] + (cx - p[0]) * k, p[1] + (cz - p[1]) * k];
  ring.forEach((p, i) => { const q = ring[(i + 1) % n], A = g(p, -0.05), B = g(q, -0.05), C2 = g(q, 0.72), D2 = g(p, 0.72); site.S.face([[A[0], y + h, A[1]], [B[0], y + h, B[1]], [C2[0], y + h + 2.1, C2[1]], [D2[0], y + h + 2.1, D2[1]]], roof, [(p[0] + q[0]) / 2 - cx, 6, (p[1] + q[1]) / 2 - cz]); });
  site.S.face(ring.map((p) => { const q = g(p, 0.72); return [q[0], y + h + 2.1, q[1]]; }), roof, [0, 1, 0]);
}

// ---------- Al. Jerozolimskie 47–63 ----------
function jerozolimskie(site) {
  { // 47, Rakmana: szczyt w osi, hełm z latarnią, łuki czwartego piętra
    const c = 0xe3e1d9, t = 0xf0eee7, m = site.walls([210.64, 305.96], [225.13, 301.07]), e = site.walls([234.95, 297.5], [240.88, 295.42]); arches(m.F, 20.6, t); arches(e.F, 20.6, t);
    const ax = site.walls([225.13, 301.07], [229.42, 299.63]); gable(ax, 2.26, 4.9, 25, 5.8, c, t, { top: 'arc' }); const side = site.walls([248.94, 299.14], [251.17, 305.55]); arches(side.F, 20.6, t); gable(side, 3.4, 4.6, 25, 5, c, t, { top: 'arc' });
    site.S.lathe(244.72, 297.72, [[3.05, 27], [3.05, 27.3], [2.86, 27.35], [2.86, 28.4], [3.1, 28.5], [3.1, 28.75], [2.8, 28.8]], 20, t); for (const i of range(8)) { const a = i * Math.PI / 4, u = 244.72 + Math.cos(a) * 2.9, v = 297.72 + Math.sin(a) * 2.9; site.S.lathe(u, v, [[0.16, 27.3], [0.13, 28.4]], 6, t); }
  }
  { // 49: trzy piony wykuszy, wielki trójkątny szczyt z łukowym oknem, zielony dach
    const c = 0xd3d2cb, t = 0xe2e0d8, m = site.walls([186.86, 314.36], [210.64, 305.96]); for (const u of [4.2, 12.6, 21]) oriel(m, u, 3.3, 6.6, 3.2, 4, c, t); slope(m.F, 0.1, 6.4, 25.6, 3.2, 4.5, COPPER, c); slope(m.F, 18.8, 25.1, 25.6, 3.2, 4.5, COPPER, c);
    m.F.block(6.4, 18.8, 25.6, 26.6, -0.6, 0.1, c); pediment(m.F, 12.6, 12.4, 26.6, 4.6, c, t); m.G.archWindow(12.6, 2.6, 26.8, 28.0, { stone: t, d: 0.24, rim: 0.22 }); m.F.C.face([m.F.at(6.4, 26.6, -0.3), m.F.at(12.6, 31.2, -0.3), m.F.at(12.6, 31.2, -9), m.F.at(6.4, 26.6, -9)], COPPER, [-m.F.tu, 1.3, -m.F.tv]); m.F.C.face([m.F.at(18.8, 26.6, -0.3), m.F.at(12.6, 31.2, -0.3), m.F.at(12.6, 31.2, -9), m.F.at(18.8, 26.6, -9)], COPPER, [m.F.tu, 1.3, m.F.tv]);
  }
  { // 51, Hoserów: ciemny kamień, dachówka, dwa szczyty, wykusze w skrajnych osiach
    const c = 0x77736d, t = 0x8d8981, a = site.walls([158.5, 324.23], [164.49, 322.4]), m = site.walls([164.4, 321.91], [180.56, 316.28]), b = site.walls([180.79, 316.6], [186.59, 314.46]);
    for (const w of [a, b]) { oriel(w, w.F.L / 2, 3.4, 4.4, 3.8, 3, c, t, { deep: 0.7 }); gable(w, w.F.L / 2, 5.6, 19.6, 6.2, c, t); } slope(m.F, -0.2, 17.3, 19.6, 4.6, 5.2, TILE, c); for (const u of [2.6, 6.6, 10.5, 14.5]) dormer(m, u, 1.7, 19.9, 1.9, c, t, TILE);
    for (const i of range(5)) { const u = 17.1 * (i + 0.5) / 5; m.G.archWindow(u, 2.1, 8.6, 10.2, { stone: t, d: 0.05, rim: 0.3, frame: 0x4a3a2f }); } for (const i of range(6)) m.F.block(17.1 * i / 5 - 0.28, 17.1 * i / 5 + 0.28, 3.9, 19, 0, 0.16, t);
  }
  { // 53: biała, trójkątne naczółki nad osiami, taras na dachu
    const c = 0xe2e0d8, t = 0xefede6, a = site.walls([129.81, 333.87], [144.66, 328.93]), m = site.walls([144.64, 328.58], [148.7, 327.12]), b = site.walls([149.04, 327.31], [158.5, 324.23]); pediment(m.F, m.F.L / 2, 4.6, 21.6, 1.7, c, t);
    for (const w of [a, b]) { const n = Math.round(w.F.L / 2.35), q = w.F.L / n; for (const i of range(n)) if (i % 2 === 0) { const u = (i + 0.5) * q; w.F.poly([[u - 0.85, 9.62], [u + 0.85, 9.62], [u, 10.2]], 0.2, t); w.F.block(u - 0.95, u + 0.95, 9.5, 9.64, 0, 0.26, t); } w.F.block(0, w.F.L, 22.5, 22.62, -0.35, -0.2, t); for (const i of range(Math.round(w.F.L / 0.45))) w.F.block(i * 0.45 + 0.1, i * 0.45 + 0.24, 21.7, 22.5, -0.34, -0.22, t); }
  }
  { // 55: ugrowa, dwie narożne wieżyczki, środek z długim balkonem
    const c = 0xcfa95f, t = 0xe4cf9f, a = site.walls([76.96, 352.17], [82.63, 350.17]), m = site.walls([82.77, 350.48], [103.05, 343.32]), b = site.walls([106.08, 341.98], [111.66, 340.18]);
    for (const w of [a, b]) { turret(w, 0.1, w.F.L - 0.1, 17.6, 4.4, c, t, ZINC); for (const s of [0.1, w.F.L - 0.65]) w.F.courses(s, s + 0.55, 4.6, 17, 0.55, 0.12, t); } m.F.block(3.4, 18.1, 8.55, 8.78, 0, 1.05, t); for (const i of range(6)) m.F.block(4 + i * 2.7, 4.3 + i * 2.7, 8.0, 8.55, 0, 0.8, t); m.G.rail(3.4, 18.1, 8.78, 1, 1.0, IRON); arches(m.F, 15.3, t); m.F.block(6.8, 14.7, 18.4, 19.7, -0.6, 0, c); m.F.block(6.6, 14.9, 19.7, 19.95, -0.7, 0.2, t);
  }
  { // 57: dwa płytkie ryzality z naczółkami
    const c = 0x7b6d62, t = 0x93857a, m = site.walls([45.62, 363.34], [76.96, 352.17]); for (const u of [5.4, 27.9]) { m.F.block(u - 3.5, u - 3.05, 4.4, 20.6, 0, 0.2, t); m.F.block(u + 3.05, u + 3.5, 4.4, 20.6, 0, 0.2, t); gable(m, u, 6.8, 21.4, 3.2, c, t, { top: 'arc' }); } arches(m.F, 13.3, t);
  }
  { // 59: portal w osi z balkonem, na dachu tablica reklamowa na kratownicy (treść zmyślona)
    const c = 0xdcccb8, t = 0xb9ab98, m = site.walls([13.32, 374.91], [45.62, 363.34]), u = 17.1; m.F.block(u - 2.5, u - 1.55, 0, 4.5, 0, 0.55, t); m.F.block(u + 1.55, u + 2.5, 0, 4.5, 0, 0.55, t); m.F.block(u - 2.7, u + 2.7, 4.5, 4.9, 0, 1.15, t); m.F.quad(u - 1.55, u + 1.55, 0, 4.5, 0.1, t); m.G.archWindow(u, 2.5, 0.05, 2.7, { frame: 0x3a2c22, glass: 0x33302c, d: 0.12, stone: t, rim: 0.3 }); m.G.rail(u - 2.6, u + 2.6, 4.9, 1, 1.1, IRON);
    const y = 17.4, w = 7.2; for (const i of range(6)) { const x = u - w + (i * 2 * w) / 5; m.F.block(x - 0.05, x + 0.05, 15.6, y + 6.2, -1.6, -1.5, 0x4b4e50); m.F.C.bar(m.F.at(x, 15.7, -4), m.F.at(x, y + 5, -1.6), 0.09, 0x4b4e50); } m.F.block(u - w, u + w, y, y + 6, -1.5, -1.35, 0x3a3d3f);
    m.F.glow(u - w + 0.12, u + w - 0.12, y + 0.12, y + 5.88, -1.34, 0x1f4a5f); FOTO.quad([m.F.at(u + w - 0.12, y + 0.12, -1.31), m.F.at(u - w + 0.12, y + 0.12, -1.31), m.F.at(u - w + 0.12, y + 5.88, -1.31), m.F.at(u + w - 0.12, y + 5.88, -1.31)], [m.F.nu, 0, m.F.nv], fotoOn(fotoFit(MIEJSCA.dach, 14.16 / 5.76), LOOK.TABLICA, 3, 5), 0.6); m.F.half(u + 2.6, y + 0.8, 3.4, -1.33, 0xe0a63c, null, 16); m.F.quad(u - 6.1, u - 1.2, y + 3.6, y + 4.4, -1.33, 0xe9e2cf); m.F.quad(u - 6.1, u - 2.6, y + 2.7, y + 3.1, -1.33, 0xe9e2cf); for (const i of range(4)) m.F.block(u - w + 1.8 + i * 3.6, u - w + 2 + i * 3.6, y + 6.05, y + 6.15, -1.5, -0.5, 0x4b4e50);
  }
  { // 61, pasaż Lipińskiego: arkadowe okna czwartego piętra, pas pilastrów, attyka
    const c = 0xcdbd9f, t = 0xdfd2b8, m = site.walls([-5.35, 381.34], [12.35, 375.25]); for (const i of range(5)) m.F.block(18.7 * i / 4 - (i ? 0.3 : 0), 18.7 * i / 4 + (i < 4 ? 0.3 : 0), 4.2, 21, 0, 0.18, t); for (const i of range(4)) { const u = 18.7 * (i + 0.5) / 4; m.G.archWindow(u, 2.7, 11.6, 13.2, { stone: t, d: 0.05, rim: 0.22, nx: 4 }); m.F.block(u - 1.8, u + 1.8, 11.2, 11.38, 0, 0.8, t); m.G.rail(u - 1.75, u + 1.75, 11.38, 0.95, 0.74, IRON); } m.F.block(6, 12.7, 22, 24.1, -0.6, 0, c); m.F.block(5.8, 12.9, 24.1, 24.35, -0.7, 0.2, t);
  }
  { // 63: szary narożnik z okrągłą przeszkloną wieżyczką, błękitna brama pod balkonem
    const c = 0xc9c8c3, t = 0xdad9d4, x = -25.9, z = 390.1, m = site.walls([-22.46, 387.3], [-5.3, 381.47]), s = site.walls([-17.11, 422.25], [-25.87, 397.04]);
    site.S.lathe(x, z, [[3.0, 20.2], [3.15, 20.4], [3.15, 20.7], [2.7, 20.75], [2.7, 23.6], [3.05, 23.7], [3.05, 24.0], [2.75, 24.05]], 20, t); site.S.lathe(x, z, [[2.95, 24.0], [2.7, 25.2], [1.9, 26.5], [0.9, 27.3], [0.35, 27.7], [0.12, 28.9], [0.02, 30]], 20, ZINC);
    for (const i of range(10)) { const a = (i * 2 * Math.PI) / 10, A = [x + Math.cos(a - 0.24) * 2.74, z + Math.sin(a - 0.24) * 2.74], B = [x + Math.cos(a + 0.24) * 2.74, z + Math.sin(a + 0.24) * 2.74]; new Wall(site.D, A, B, 1).window(0.65, 1.1, 21.1, 23.3, { frame: 0x5a6164 }); }
    m.F.block(12.2, 16.6, 4.5, 4.75, 0, 1, t); m.G.rail(12.2, 16.6, 4.75, 1, 0.95, IRON); m.G.archWindow(14.4, 2.5, 0.05, 2.5, { frame: 0x44697f, glass: 0x3f5f73, d: 0.12, stone: t, rim: 0.3 }); for (const w of [m, s]) w.F.courses(0.05, w.F.L - 0.05, 3.55, 4.4, 0.42, 0.1, t); arches(m.F, 15.6, t);
  }
}
// ---------- Al. Jerozolimskie 83–93 ----------
function zachod(site) {
  { const c = 0xe2d3a4, t = 0xf0e6c8, m = site.walls([-387.68, 514.64], [-357.17, 503.89]); for (const u of [6.4, 26]) { oriel(m, u, 3.6, 4.5, 3.88, 3, c, t); gable(m, u, 5.2, 19.4, 3.4, c, t, { top: 'arc' }); } arches(m.F, 13.9, t); m.F.block(12.5, 20, 19.4, 20.8, -0.6, 0.05, c); m.F.block(12.3, 20.2, 20.8, 21.05, -0.7, 0.25, t); // 85, Szelechowa
    const s = site.walls([-384.59, 526.49], [-388.75, 515.02]); arches(s.F, 13.9, t); }
  { const t = 0xf0eee8, m = site.walls([-407.88, 521.53], [-394.2, 516.88]), s = site.walls([-393.94, 559.96], [-399.57, 544.43]); for (const w of [m, s]) { w.F.block(-0.3, w.F.L + 0.3, 21.9, 22.4, 0, 0.95, t); w.F.block(0, w.F.L, 6.2, 6.5, 0, 0.35, t); } for (const i of range(4)) { const u = 5.2 + i * 2; s.F.block(u - 0.22, u + 0.22, 15.8, 18.9, 0, 0.55, t); } s.F.block(4.4, 12.1, 15.5, 15.8, 0, 0.7, t); s.F.block(4.4, 12.1, 18.9, 19.2, 0, 0.7, t); } // 87
  { const t = 0xdccba0, a = [-482.51, 547.46], b = [-451.35, 536.58], m = site.walls(a, b); m.F.block(-0.4, m.F.L + 0.4, 18.9, 19.5, -0.2, 1.2, t); m.F.block(0, m.F.L, 3.7, 4.2, 0, 0.6, t); } // 91: wysunięty gzyms pod cofniętym piętrem
}
// ---------- Świętokrzyska i północna Marszałkowska ----------
function polnoc(site) {
  const c = 0xe4e1d8, t = 0xefece4; loggia(site, [[168.59, -525.97], [153.56, -520.41], [148.6, -534.2], [163.6, -539.6]], 25.6, 5, c, t, 0x7b8082); loggia(site, [[203.6, -417.65], [191.2, -413.9], [185.7, -429.4], [198.0, -433.6]], 25.6, 5, 0xe3e0d6, t, 0x7b8082);
  // Poczta Główna: kolumny pod nadwieszonym zaokrąglonym narożnikiem. Środek łuku z trzech punktów obrysu OSM.
  const [A, B, D] = [[324.62, -411.35], [328.32, -409.86], [330.82, -405.93]], q = (p) => p[0] * p[0] + p[1] * p[1], k = 2 * (A[0] * (B[1] - D[1]) + B[0] * (D[1] - A[1]) + D[0] * (A[1] - B[1])), x = (q(A) * (B[1] - D[1]) + q(B) * (D[1] - A[1]) + q(D) * (A[1] - B[1])) / k, z = (q(A) * (D[0] - B[0]) + q(B) * (A[0] - D[0]) + q(D) * (B[0] - A[0])) / k, r = Math.hypot(A[0] - x, A[1] - z), a0 = Math.atan2(A[1] - z, A[0] - x), a1 = Math.atan2(D[1] - z, D[0] - x), s = 0xcfc4ae;
  for (const i of range(5)) { const a = a0 + ((a1 - a0) * (i + 0.5)) / 5, u = x + Math.cos(a) * (r - 0.5), v = z + Math.sin(a) * (r - 0.5); site.S.lathe(u, v, [[0.5, 0], [0.5, 0.25], [0.4, 0.35], [0.38, 2.2], [0.33, 5.7], [0.46, 5.85], [0.52, 6.05], [0.52, 6.4]], 12, s); }
  { const m = site.walls([269.42, -393.5], [282.57, -397.9]); m.F.block(0, m.F.L, 9.4, 9.8, 0, 0.35, 0xe3dac6); const n = site.walls([306.55, -405.96], [321, -410.75]); n.F.block(0, n.F.L, 9.4, 9.8, 0, 0.35, 0xe3dac6); n.F.block(-0.2, n.F.L, 22, 22.6, 0, 0.8, 0xe3dac6); }
}
// ---------- południowa Marszałkowska ----------
function poludnie(site) { // Żyletkowiec: trójkątne żebra między oknami, wysunięta ciemna płyta dachu i słupy przyziemia
  const c = 0xeceae4, slab = 0x4b4c4c; for (const [a, b] of [[[590.78, 486.37], [536.34, 506.44]], [[536.34, 506.44], [508.91, 430.47]], [[563.06, 410.7], [590.78, 486.37]], [[549.47, 415.95], [563.06, 410.7]], [[508.67, 428.5], [522.94, 426.16]]]) {
    const { F } = site.walls(a, b), n = Math.round(F.L / 1.62), w = F.L / n; F.block(-1.2, F.L + 1.2, 22.4, 22.85, -0.5, 1.5, slab, 0x6f7070); F.block(0, F.L, 4.6, 4.95, 0, 0.5, c); F.block(0, F.L, 21.9, 22.4, 0, 0.5, c);
    for (const i of range(n + 1)) { const t = i * w; for (const s of [-1, 1]) F.C.face([F.at(t + s * 0.27, 4.95, 0.06), F.at(t, 4.95, 0.62), F.at(t, 21.9, 0.62), F.at(t + s * 0.27, 21.9, 0.06)], c, [F.nu * 0.4 + F.tu * s, 0, F.nv * 0.4 + F.tv * s]); if (i % 3 === 0) F.block(Math.max(0, t - 0.28), Math.min(F.L, t + 0.28), 0, 4.6, 0, 0.42, 0xd2d0c8); }
  }
}

// ---------- Warsaw Towers, Sienna 39 ----------
function sienna(site) { // na dachu ciemna ściana od zachodu, za nią przeszklony łukowy daszek opadający na wschód; szyldu nie ma, bo to prawdziwa nazwa
  const F = new Wall(site.S, [-280.5, -4], [-270.2, 24.5], -1), K = 8, c = 0x4a4f52; const out = F.nu * -0.94 + F.nv * 0.34 < 0 ? -1 : 1, d = (v) => v * out, L = F.L, arc = range(K + 1).map((i) => { const a = (Math.PI / 2) * i / K; return [-15 * Math.sin(a), 63 + 6.6 * Math.cos(a)]; });
  F.block(0, L, 63, 69.8, Math.min(d(0), d(-0.5)), Math.max(d(0), d(-0.5)), c); for (const i of range(K)) { const [a, y0] = arc[i], [b, y1] = arc[i + 1]; F.C.face([F.at(0.4, y0, d(a)), F.at(L - 0.4, y0, d(a)), F.at(L - 0.4, y1, d(b)), F.at(0.4, y1, d(b))], 0x8fa3a3, [-F.nu * out * 0.5, 1, -F.nv * out * 0.5]); for (const t of [0.4, L / 3, L * 2 / 3, L - 0.4]) F.C.bar(F.at(t, y0 + 0.12, d(a)), F.at(t, y1 + 0.12, d(b)), 0.28, 0x3a3e40); }
  for (const t of [0.4, L - 0.4]) for (const i of range(K)) { const [a, y0] = arc[i], [b, y1] = arc[i + 1]; F.C.face([F.at(t, 63, d(a)), F.at(t, 63, d(b)), F.at(t, y1, d(b)), F.at(t, y0, d(a))], c, [F.tu * (t < 1 ? -1 : 1), 0, F.tv * (t < 1 ? -1 : 1)]); }
}

export default function obwod({ facadeMaterial }) {
  return [['Al. Jerozolimskie 47–63', jerozolimskie], ['Al. Jerozolimskie 83–93', zachod], ['Marszałkowska i Świętokrzyska', polnoc], ['Żyletkowiec', poludnie], ['Sienna 39', sienna]].flatMap(([name, f]) => { const s = new Site(); f(s); return s.build(name, facadeMaterial); }).concat(FOTO.mesh('tablica reklamowa na dachu', 900));
}
