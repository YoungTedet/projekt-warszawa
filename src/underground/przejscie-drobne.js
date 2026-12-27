// Bankomat i wejście do toalet w przejściu pod Rondem oraz kosz wspólny z metrem Centrum: bryły z drobiazgami, nadruki w druk.js (CELL). Miejsca i kolizje: przejscie.js.
import { K } from './metro-mesh.js';
import { CELL } from './druk.js';
import { ATM, Y } from './przejscie.js';

const STAL = 0xa3a8ab, CIEN = 0x17181a, GUMA = 0x232527;
// Układ ściany: `a` leży po lewej dla patrzącego, n to kierunek w jego stronę. bryla(u0, u1, y0, y1, d0, d1…) w metrach od `a`, od podłogi i od ściany.
function sciana(m, t, a, b, n) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], P = (u, y, d) => [a[0] + e[0] * u + n[0] * d, Y + y, a[1] + e[1] * u + n[1] * d], N = [n[0], 0, n[1]], E = [e[0], 0, e[1]], minus = (v) => v.map((q) => -q);
  const uv = (u0, u1, y0, y1) => [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];
  const bryla = (u0, u1, y0, y1, d0, d1, c, k = K.plain, g = 0, skos = 0) => { // skos: o ile górna krawędź przodu cofa się do ściany
    const D = d1 - skos; m.quad([P(u0, y0, d1), P(u1, y0, d1), P(u1, y1, D), P(u0, y1, D)], [N[0], skos / (y1 - y0), N[2]], c, uv(u0, u1, y0, y1), k, g); m.quad([P(u0, y1, D), P(u1, y1, D), P(u1, y1, d0), P(u0, y1, d0)], [0, 1, 0], c, uv(u0, u1, d0, D), k, g); m.quad([P(u0, y0, d0), P(u1, y0, d0), P(u1, y0, d1), P(u0, y0, d1)], [0, -1, 0], c, uv(u0, u1, d0, d1), k, g);
    m.quad([P(u0, y0, d0), P(u0, y0, d1), P(u0, y1, D), P(u0, y1, d0)], minus(E), c, uv(d0, d1, y0, y1), k, g); m.quad([P(u1, y0, d1), P(u1, y0, d0), P(u1, y1, d0), P(u1, y1, D)], E, c, uv(d0, d1, y0, y1), k, g);
  };
  const druk = (u0, u1, y0, y1, d, pole, swiatlo = 0) => t.quad([P(u0, y0, d), P(u1, y0, d), P(u1, y1, d), P(u0, y1, d)], N, pole, swiatlo), pret = (u0, y0, d0, u1, y1, d1, r, c = STAL, k = K.steel, b2 = 6) => m.bar(P(u0, y0, d0), P(u1, y1, d1), r, c, k, b2);
  return { bryla, druk, pret, L };
}
// Bankomat: 0,84 × 0,72 × 1,9 m, przodem na zachód.
export function bankomat(m, t) {
  const [x, z] = ATM, { bryla: B, druk, pret } = sciana(m, t, [x - 0.36, z - 0.42], [x - 0.36, z + 0.42], [-1, 0]);
  B(0.02, 0.82, 0, 0.09, -0.7, -0.03, GUMA); B(0, 0.84, 0.09, 1.88, -0.72, 0, 0x2a2d31, K.steel); B(-0.012, 0.852, 1.86, 1.9, -0.72, 0.05, 0x22452f); B(0.05, 0.79, 1.852, 1.86, 0.008, 0.044, 0xfff4dc, K.glow, 1.4); druk(0, 0.84, 0.09, 1.86, 0.004, CELL.bankomat, 0.12);
  for (const u of [0, 0.815]) B(u, u + 0.025, 0.09, 1.86, 0, 0.018, 0xc99a10); // listwy na krawędziach obudowy
  for (const u of [0.05, 0.765]) B(u, u + 0.025, 0.97, 1.6, 0, 0.13, 0x3a3f44, K.plain, 0, 0.09); // osłony po bokach ekranu
  B(0.075, 0.765, 1.575, 1.6, 0, 0.045, 0x3a3f44); B(0.105, 0.535, 1.19, 1.205, 0, 0.016, CIEN); B(0.105, 0.535, 1.52, 1.535, 0, 0.016, CIEN); for (const u of [0.105, 0.52]) B(u, u + 0.015, 1.205, 1.52, 0, 0.016, CIEN); druk(0.12, 0.52, 1.205, 1.52, 0.007, CELL.ekran, 0.95);
  for (const u of [0.083, 0.54]) for (let i = 0; i < 3; i++) B(u, u + 0.018, 1.235 + i * 0.05, 1.262 + i * 0.05, 0, 0.012, 0xb9bdbf, K.steel); // przyciski obok ekranu
  B(0.585, 0.745, 1.36, 1.5, 0, 0.022, 0x1e2124); B(0.61, 0.72, 1.412, 1.446, 0.022, 0.036, 0x2f8f57, K.plain); B(0.62, 0.71, 1.425, 1.431, 0.036, 0.0365, 0x030303); B(0.61, 0.72, 1.396, 1.402, 0.022, 0.0235, 0x58ff9a, K.glow, 1.1); // czytnik kart z zieloną nakładką
  B(0.585, 0.745, 1.2, 1.335, 0, 0.014, 0x1e2124); for (let i = 0; i < 3; i++) B(0.64 - i * 0.012, 0.69 + i * 0.012, 1.245 + i * 0.022, 1.25 + i * 0.022, 0.014, 0.0148, 0xdfe6ea, K.glow, 0.5); // zbliżeniowy
  B(0.02, 0.82, 0.935, 0.97, 0, 0.17, 0xb4b8ba, K.steel, 0, 0.012); B(0.24, 0.56, 0.97, 0.985, 0.02, 0.155, 0x2b2f33); // półka i klawiatura
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const u = 0.262 + k * 0.072, d = 0.13 - i * 0.03, c = k === 3 ? [0xc8372d, 0xe0b12c, 0x3b8f4a, 0x9da2a5][i] : 0xc3c7c9; B(u, u + (k === 3 ? 0.062 : 0.052), 0.985, 0.992, d - 0.022, d, c, k === 3 ? K.plain : K.steel); }
  B(0.2, 0.64, 0.775, 0.79, 0, 0.05, STAL, K.steel); B(0.2, 0.64, 0.845, 0.86, 0, 0.05, STAL, K.steel); B(0.22, 0.62, 0.79, 0.845, 0, 0.006, 0x0a0b0c); B(0.23, 0.61, 0.812, 0.818, 0.006, 0.02, 0x4a4f53, K.steel); // kieszeń na banknoty
  B(0.68, 0.79, 0.81, 0.83, 0, 0.024, STAL, K.steel); B(0.69, 0.78, 0.817, 0.822, 0.024, 0.0245, 0x050505); B(0.38, 0.46, 1.635, 1.655, 0, 0.012, CIEN); B(0.412, 0.428, 1.639, 1.651, 0.012, 0.014, 0x31506e); // wydruk i kamera
  druk(0.24, 0.6, 0.33, 0.438, 0.007, CELL.instrukcja, 0.1); for (const [u, y] of [[0.075, 0.66], [0.765, 0.66], [0.075, 0.22], [0.765, 0.22]]) pret(u, y, 0, u, y, 0.012, 0.008, 0x8d8d86, K.steel, 6); pret(0.7, 0.3, 0, 0.7, 0.3, 0.016, 0.014, STAL, K.steel, 8); // śruby i zamek klapy
}
// Toalety: dwoje drzwi w stalowej ościeżnicy, skrzynka na monety między nimi, szyld i cennik. Wnętrza nie ma.
export function toalety(m, t) {
  const { bryla: B, druk, pret } = sciana(m, t, [442.7, 241.0], [442.7, 243.4], [-1, 0]);
  B(0, 2.4, 2.07, 2.13, 0, 0.09, STAL, K.steel); for (const [u, w] of [[0, 0.06], [1.06, 0.28], [2.34, 0.06]]) B(u, u + w, 0, 2.07, 0, 0.09, STAL, K.steel); B(0.06, 2.34, 0, 0.012, 0, 0.14, 0x6d7174, K.steel);
  [0.06, 1.34].forEach((u, i) => { const z = i ? u + 0.9 : u + 0.1, k = i ? -1 : 1; B(u, u + 1, 0.012, 2.07, 0, 0.02, 0xc9cccb); druk(u + 0.006, u + 0.994, 0.018, 2.064, 0.026, CELL.wc(i), 0.1); B(u + 0.02, u + 0.98, 0.03, 0.24, 0.026, 0.032, 0x9ea3a6, K.steel); // blacha przy podłodze
    const h = i ? u + 0.1 : u + 0.9; pret(h, 0.85, 0.085, h, 1.35, 0.085, 0.014); for (const y of [0.9, 1.3]) pret(h, y, 0.026, h, y, 0.085, 0.009); B(h - 0.03, h + 0.03, 0.7, 0.79, 0.026, 0.034, STAL, K.steel); B(h - 0.006, h + 0.006, 0.735, 0.758, 0.034, 0.0345, 0x050505); // pochwyt i zamek
    for (const y of [0.25, 1.05, 1.85]) pret(z - k * 0.092, y - 0.05, 0.034, z - k * 0.092, y + 0.05, 0.034, 0.011); B(u + 0.3, u + 0.7, 1.985, 2.035, 0.026, 0.07, 0x4b5054, K.steel); pret(u + 0.5, 2.01, 0.07, i ? u + 0.24 : u + 0.76, 2.045, 0.095, 0.008, 0x6d7174); }); // zawiasy i samozamykacz
  B(1.1, 1.3, 1.02, 1.36, 0.09, 0.16, 0x2f3438, K.plain, 0, 0.02); B(1.13, 1.27, 1.27, 1.32, 0.146, 0.1475, 0x9fe8b4, K.glow, 0.8); B(1.17, 1.23, 1.2, 1.21, 0.15, 0.158, 0x050505); B(1.14, 1.26, 1.06, 1.12, 0.156, 0.166, 0x111315); pret(1.24, 1.17, 0.15, 1.24, 1.17, 0.166, 0.012, 0xc8372d, K.plain, 8); druk(1.09, 1.31, 1.44, 1.733, 0.092, CELL.cennik, 0.15);
  B(0, 2.4, 2.15, 2.6, 0, 0.12, 0xc7cbcd, K.steel); druk(0.02, 2.38, 2.166, 2.584, 0.124, CELL.szyldWc, 1);
}
// Kosz na śmieci: stalowy walec z podłużnymi otworami, obręcz trzyma czarny worek. (s, t) w osiach stacji, y = posadzka; wymiary jak bryła kolizji (promień 0,2 m, wysokość 0,85 m).
export function kosz(m, s, t, y) {
  const n = 18, [x, z] = m.f.P(s, t), P = (q, r, h) => [x + Math.cos(q) * r, y + h, z + Math.sin(q) * r], uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const pas = (r0, h0, r1, h1, c, k) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.28319, b = ((i + 1) / n) * 6.28319, q = (a + b) / 2, l = Math.hypot(r1 - r0, h1 - h0), dy = (r0 - r1) / l, dr = (h1 - h0) / l; m.quad([P(a, r0, h0), P(b, r0, h0), P(b, r1, h1), P(a, r1, h1)], [Math.cos(q) * dr, dy, Math.sin(q) * dr], c, uv, k); } };
  m.cyl(s, t, 0.165, y, y + 0.06, GUMA, K.plain, 0, 14); m.cyl(s, t, 0.2, y + 0.05, y + 0.72, 0x8d9295, K.steel, 0, n); m.cyl(s, t, 0.204, y + 0.72, y + 0.785, 0x24282c, K.plain, 0, n); // cokół, płaszcz, wywinięty brzeg worka
  m.cyl(s, t, 0.213, y + 0.785, y + 0.84, STAL, K.steel, 0, n); pas(0.213, 0.84, 0.206, 0.85, STAL, K.steel); pas(0.206, 0.85, 0.176, 0.85, STAL, K.steel); pas(0.176, 0.85, 0.165, 0.5, 0x121416, K.plain); pas(0.166, 0.5, 0.001, 0.5, 0x0b0c0d, K.plain); // obręcz i wnętrze
  for (const h of [0.09, 0.66]) m.cyl(s, t, 0.2045, y + h, y + h + 0.012, 0x5b6063, K.steel, 0, n);
  for (let i = 0; i < 12; i++) for (const [h0, h1] of [[0.14, 0.36], [0.4, 0.62]]) { const q = ((i + 0.5) / 12) * 6.28319, e = 0.045; m.quad([P(q - e, 0.2025, h0), P(q + e, 0.2025, h0), P(q + e, 0.2025, h1), P(q - e, 0.2025, h1)], [Math.cos(q), 0, Math.sin(q)], 0x1a1d20, uv, K.plain); }
}
