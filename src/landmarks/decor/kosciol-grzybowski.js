// Elewacje kościoła Wszystkich Świętych: porządki pilastrów, okna z trójkątnymi naczółkami, dzwonnice, otwarte latarnie z aniołami, miedziane hełmy, kopuła i arkady z kratami.
// Podział ze zdjęć Tadeusza, profile uproszczone; rusztowań z 2026 r. nie ma, bo są tymczasowe. Kolumny i figury liczy palac-rzezba.js, ściany Wall z sciana.js.
import { Carver } from './rzezbiarz.js';
import { Wall } from './sciana.js';
import { KOSCIOL, KREM, JASNY, SZARY, SZARY2, MIEDZ, NAWA, WIEZE, WIEZA, PORTYK, TRANSEPT, CHOR, BEBEN, ARKADY, PODEST } from '../kosciol-grzybowski.js';

const range = (n) => Array.from({ length: n }, (_, i) => i), CIEMNY = 0x17191b, SPIZ = 0x3f5a50, KRATA = 0x1a1b1d, KAMIEN = 0xb8b0a0, ZLOTY = 0xb08d3e, DRZWI = 0x3c2a1e;
// Cztery ściany prostokąta; każda patrzy na zewnątrz.
const sciany = (C, a, b, v0, v1) => ({ N: new Wall(C, [a, v0], [b, v0], 1), S: new Wall(C, [b, v1], [a, v1], 1), E: new Wall(C, [b, v0], [b, v1], 1), W: new Wall(C, [a, v1], [a, v0], 1) });
const gzyms = (W, y, h, d, c, e = 0) => { const L = W.L; W.block(-d * e, L + d * e, y, y + h * 0.4, 0, d * 0.45, c); W.block(-d * e, L + d * e, y + h * 0.4, y + h * 0.75, 0, d * 0.75, c); W.block(-d * e, L + d * e, y + h * 0.75, y + h, 0, d, c); };
function pilaster(W, t, w, y0, y1, d, c, cap = JASNY) {
  W.block(t - w / 2 - 0.1, t + w / 2 + 0.1, y0, y0 + 0.5, 0, d + 0.1, cap); W.block(t - w / 2, t + w / 2, y0 + 0.5, y1 - 0.9, 0, d, c);
  W.block(t - w / 2 - 0.04, t + w / 2 + 0.04, y1 - 0.98, y1 - 0.9, 0, d + 0.05, cap); W.block(t - w / 2 - 0.08, t + w / 2 + 0.08, y1 - 0.55, y1 - 0.25, 0, d + 0.12, cap); W.block(t - w / 2 - 0.02, t + w / 2 + 0.02, y1 - 0.9, y1 - 0.55, 0, d + 0.05, cap); W.block(t - w / 2 - 0.16, t + w / 2 + 0.16, y1 - 0.2, y1, 0, d + 0.2, cap);
}
// Naczółek trójkątny z wysuniętym gzymsem.
function naczolek(W, t, w, y, h, d, c, pole) {
  W.poly([[t - w / 2, y], [t + w / 2, y], [t, y + h]], d * 0.45, pole); W.block(t - w / 2 - 0.1, t + w / 2 + 0.1, y - 0.18, y, 0, d, c);
  for (const s of [-1, 1]) { const p = [t + s * (w / 2 + 0.12), y], q = [t, y + h], n = 0.2, pts = [[p[0], p[1]], [q[0], q[1]], [q[0], q[1] + n], [p[0], p[1] + n]]; W.poly(pts, d, c); const o = [W.tu * s * 0.4, 1, W.tv * s * 0.4]; W.C.face([W.at(...pts[3], 0), W.at(...pts[2], 0), W.at(...pts[2], d), W.at(...pts[3], d)], c, o); W.C.face([W.at(...pts[0], 0), W.at(...pts[1], 0), W.at(...pts[1], d), W.at(...pts[0], d)], c, o.map((v) => -v)); }
}
function okno(W, t, y, c, ram = 0x4a4038) { // okno nawy: ościeże, parapet na wspornikach, naczółek
  W.window(t, 1.9, y, y + 4, { frame: ram, glass: 0x3e464c, nx: 3, ny: 6, d: 0.03 }); W.block(t - 1.35, t - 0.95, y - 0.1, y + 4.2, 0, 0.16, c); W.block(t + 0.95, t + 1.35, y - 0.1, y + 4.2, 0, 0.16, c); W.block(t - 1.35, t + 1.35, y + 4.02, y + 4.5, 0, 0.18, c);
  W.block(t - 1.6, t + 1.6, y - 0.35, y - 0.1, 0, 0.36, c); for (const s of [-1.2, 1.2]) W.block(t + s - 0.15, t + s + 0.15, y - 0.8, y - 0.35, 0, 0.26, c); naczolek(W, t, 3.1, y + 4.7, 1.05, 0.42, c, c);
}
// Anioł z brązu: szata, tors, głowa, rozpostarte skrzydła.
function aniol(C, u, v, y) {
  C.box(u - 0.3, u + 0.3, v - 0.3, v + 0.3, y, y + 0.55, KAMIEN); y += 0.55;
  C.lathe(u, v, [[0.34, y], [0.27, y + 0.5], [0.2, y + 1.05], [0.25, y + 1.4], [0.22, y + 1.62], [0.08, y + 1.74], [0.13, y + 1.86], [0.12, y + 2], [0, y + 2.08]], 7, SPIZ);
  const du = Math.sign(u - C.su), dv = Math.sign(v - C.sv), L = Math.SQRT1_2; for (const s of [-1, 1]) { const w = (a, h, b) => [u - du * b * L + s * a * dv * L, y + h, v - dv * b * L - s * a * du * L], p = [w(0.1, 1.5, 0.12), w(0.62, 2.35, 0.3), w(0.72, 1.6, 0.34), w(0.3, 0.55, 0.24)]; C.face(p, SPIZ, [du, 0.1, dv]); C.face(p, SPIZ, [-du, 0.1, -dv]); }
}
const krzyz = (C, u, v, y, h, c) => { C.bar([u, y, v], [u, y + h, v], 0.09, c); C.bar([u - h * 0.27, y + h * 0.64, v], [u + h * 0.27, y + h * 0.64, v], 0.09, c); };

function wieza(C, [a, b], strona) {
  const v1 = WIEZA.v1, F = sciany(C, a, b, 0, v1), zewn = strona > 0 ? F.E : F.W, wewn = strona > 0 ? F.W : F.E;
  for (const [W, dol] of [[F.N, 0], [zewn, 0], [F.S, 25], [wewn, 25]]) {
    const L = W.L, m = L / 2; if (dol) continue;
    W.block(0, L, 0, 1.7, 0, 0.28, KAMIEN); W.block(0, L, 1.7, 1.95, 0, 0.36, JASNY);
    for (const t of [0.75, L - 0.75]) { pilaster(W, t, 1.15, 1.95, 10.5, 0.24, JASNY); pilaster(W, t, 1.05, 12.3, 23.3, 0.22, JASNY); }
    gzyms(W, 10.5, 1.3, 0.62, JASNY, 1); W.block(0, L, 11.8, 12.3, 0, 0.2, KREM); W.block(1.6, L - 1.6, 9.2, 9.35, 0, 0.1, JASNY);
    // Dół: wnęka z łukiem i okrągłe okienko; góra: prostokątna płycina z naczółkiem, wyżej drugie okienko.
    W.quad(m - 0.85, m + 0.85, 2.6, 5.6, 0.02, 0xdcc68c); W.half(m, 5.6, 0.85, 0.02, 0xdcc68c); W.ring(m, 5.6, 0.85, 1.12, 0, 0.14, JASNY); for (const s of [-1, 1]) W.block(m + s * 0.985 - 0.135, m + s * 0.985 + 0.135, 2.6, 5.6, 0, 0.14, JASNY); W.block(m - 1.25, m + 1.25, 2.35, 2.6, 0, 0.24, JASNY);
    W.quad(m - 0.8, m + 0.8, 13.6, 17.2, 0.02, 0xdcc68c); for (const s of [-1, 1]) W.block(m + s * 0.95 - 0.15, m + s * 0.95 + 0.15, 13.5, 17.3, 0, 0.15, JASNY); W.block(m - 1.1, m + 1.1, 17.2, 17.5, 0, 0.18, JASNY); W.block(m - 1.2, m + 1.2, 13.2, 13.5, 0, 0.26, JASNY); naczolek(W, m, 2.5, 17.75, 0.8, 0.34, JASNY, KREM);
    for (const y of [7.7, 20.6]) { const kolo = (r, d, c) => W.poly(range(12).map((i) => [m + Math.cos(i * Math.PI / 6) * r, y + Math.sin(i * Math.PI / 6) * r]), d, c); kolo(0.55, 0.05, JASNY); kolo(0.36, 0.07, CIEMNY); }
  }
  for (const W of Object.values(F)) gzyms(W, 23.3, 1.7, 0.85, JASNY, 1);
  C.face([[a - 0.85, 25, -0.85], [b + 0.85, 25, -0.85], [b + 0.85, 25, v1 + 0.85], [a - 0.85, 25, v1 + 0.85]], 0x9aa79a, [0, 1, 0]);
  // Dzwonnica: cztery ciemne łuki z żaluzjami.
  const D = sciany(C, a + 0.35, b - 0.35, 0.35, v1 - 0.35);
  for (const W of Object.values(D)) {
    const L = W.L, m = L / 2; W.block(0, L, 25, 26.6, 0, 0.16, KREM); gzyms(W, 26.6, 0.4, 0.3, JASNY, 1);
    for (const t of [0.55, 1.6, L - 1.6, L - 0.55]) pilaster(W, t, 0.72, 27, 33.3, 0.2, t === 1.6 || t === L - 1.6 ? KREM : JASNY);
    W.quad(m - 1.25, m + 1.25, 27.2, 31.3, 0.03, CIEMNY); W.half(m, 31.3, 1.25, 0.03, CIEMNY); W.ring(m, 31.3, 1.25, 1.55, 0, 0.22, JASNY, 12); for (const y of range(13)) W.quad(m - 1.2, m + 1.2, 27.35 + y * 0.31, 27.43 + y * 0.31, 0.06, 0x33363a); for (const x of [-0.42, 0.42]) W.quad(m + x - 0.03, m + x + 0.03, 27.2, 32.3, 0.07, 0x0e0f10); W.block(m - 0.2, m + 0.2, 32.5, 33.1, 0, 0.34, JASNY);
    gzyms(W, 33.3, 1.7, 0.95, SZARY2, 1);
  }
  const p = 0.7, u = (a + b) / 2, v = v1 / 2; C.su = u; C.sv = v; C.face([[a + 0.35 - 0.95, 35, 0.35 - 0.95], [b - 0.35 + 0.95, 35, 0.35 - 0.95], [b - 0.35 + 0.95, 35, v1 + 0.6], [a + 0.35 - 0.95, 35, v1 + 0.6]], KAMIEN, [0, 1, 0]);
  // Balustrada z postumentami, na narożach anioły.
  const r = (b - a) / 2 - 0.15; for (const s of [-1, 1]) { for (const [x0, x1, y0, y1] of [[u - r, u + r, v + s * r - 0.12, v + s * r + 0.12], [u + s * r - 0.12, u + s * r + 0.12, v - r, v + r]]) { C.box(x0, x1, y0, y1, 35, 35.25, SZARY2); C.box(x0, x1, y0, y1, 35.95, 36.15, SZARY2); } for (const i of range(13)) { const q = -r + 0.55 + (i * (2 * r - 1.1)) / 12; C.box(u + q - 0.08, u + q + 0.08, v + s * r - 0.08, v + s * r + 0.08, 35.25, 35.95, KAMIEN); C.box(u + s * r - 0.08, u + s * r + 0.08, v + q - 0.08, v + q + 0.08, 35.25, 35.95, KAMIEN); } }
  for (const s of [-1, 1]) for (const q of [-1, 1]) { C.box(u + s * r - 0.34, u + s * r + 0.34, v + q * r - 0.34, v + q * r + 0.34, 35, 36.25, SZARY2); aniol(C, u + s * r, v + q * r, 36.25); }
  // Latarnia otwarta na cztery strony.
  const R = 2.2, g = 0.72, y0 = 35, yl = 40.2, luk = R - g; for (const s of [-1, 1]) for (const q of [-1, 1]) C.box(u + s * R, u + s * luk, v + q * R, v + q * luk, y0, 42.6, SZARY2);
  const T = sciany(C, u - R, u + R, v - R, v + R); for (const W of Object.values(T)) {
    const m = R, n = 10, pt = (i) => [m + Math.cos((Math.PI * i) / n) * luk, yl + Math.sin((Math.PI * i) / n) * luk]; // pachwiny i podniebienie łuku na wylot
    for (const i of range(n)) { const [t0, h0] = pt(i), [t1, h1] = pt(i + 1); W.poly([[t0, h0], [t1, h1], [t1, 42.6], [t0, 42.6]], 0, SZARY2); W.poly([[t0, h0], [t1, h1], [t1, 42.6], [t0, 42.6]], -g, SZARY2); W.C.face([W.at(t0, h0, 0), W.at(t1, h1, 0), W.at(t1, h1, -g), W.at(t0, h0, -g)], KAMIEN, [0, -1, 0]); }
    { const bk = W.C; bk.face([W.at(g, 42.6, -g), W.at(2 * R - g, 42.6, -g), W.at(2 * R - g, yl + luk, -g), W.at(g, yl + luk, -g)], SZARY2, [-W.nu, 0, -W.nv]); }
    W.ring(m, yl, luk, luk + 0.22, 0, 0.1, KAMIEN); for (const t of [0.36, 2 * R - 0.36]) pilaster(W, t, 0.5, 36.2, 42, 0.12, SZARY2, KAMIEN); W.block(0.1, g + 0.06, yl - 0.2, yl, 0, 0.14, KAMIEN); W.block(2 * R - g - 0.06, 2 * R - 0.1, yl - 0.2, yl, 0, 0.14, KAMIEN); gzyms(W, 42, 1.2, 0.75, SZARY2, 1);
  }
  C.box(u - R + g, u + R - g, v - R + g, v + R - g, 42.4, 42.5, KAMIEN, { bottom: true });
  const Q = R + 0.75, c = MIEDZ; C.taper(u, v, Q, Q - 0.5, 43.2, 43.45, c); let [h0, r0] = [43.45, Q - 0.5]; for (const [h, q] of [[44.1, 1.75], [44.9, 1.2], [45.6, 0.85], [46.1, 0.62]]) { C.taper(u, v, r0, q, h0, h, c); h0 = h; r0 = q; }
  C.lathe(u, v, [[0.62, 46.1], [0.72, 46.3], [0.4, 46.55], [0.52, 47], [0.3, 47.4], [0.2, 48], [0.36, 48.25], [0.2, 48.5], [0.13, 49.6], [0.26, 49.8], [0.12, 50], [0.07, 51.6], [0.17, 51.75], [0.05, 51.95]], 10, SPIZ); krzyz(C, u, v, 51.9, 2.1, SPIZ);
  for (const s of [-1, 1]) for (const q of [-1, 1]) C.lathe(u + s * (Q - 0.4), v + q * (Q - 0.4), [[0.26, 43.2], [0.2, 43.9], [0.1, 44.1], [0.2, 44.35], [0.07, 44.6], [0.05, 45.7], [0.12, 45.8], [0, 46]], 7, SPIZ);
}

function fasada(C) {
  const { u0, u1, v0 } = PORTYK, W = new Wall(C, [u0, v0], [u1, v0], 1), L = W.L, m = L / 2, y = PODEST;
  W.block(0, L, 0, y + 1, 0, 0.22, KAMIEN);
  for (const t of [0.75, 4.75, L - 4.75, L - 0.75]) pilaster(W, t, 1.25, y + 1, 21.6, 0.42, JASNY);
  W.block(0, L, 21.6, 22.6, 0, 0.44, JASNY); W.block(0, L, 22.6, 23.7, 0, 0.36, KREM); gzyms(W, 23.7, 1.3, 1.1, JASNY, 0);
  for (const t of range(26)) W.block(0.3 + t * ((L - 0.6) / 25) - 0.14, 0.3 + t * ((L - 0.6) / 25) + 0.14, 23.9, 24.2, 0.3, 0.62, JASNY); // kostki pod gzymsem
  // Naczółek: pochyłe gzymsy i płaskorzeźbiony medalion.
  for (const s of [-1, 1]) for (const [d, w, h] of [[1.1, 0.42, 0.25], [0.72, 0.3, 0]]) { const p = [m + s * (m + 0.5), 24.95 + h], q = [m, 28.45 + h], pts = [p, q, [q[0], q[1] + w], [p[0], p[1] + w]]; W.poly(pts, d, JASNY); const o = [W.tu * s * 0.4, 1, W.tv * s * 0.4]; C.face([W.at(...pts[3], -0.2), W.at(...pts[2], -0.2), W.at(...pts[2], d), W.at(...pts[3], d)], MIEDZ, o); C.face([W.at(...pts[0], 0), W.at(...pts[1], 0), W.at(...pts[1], d), W.at(...pts[0], d)], JASNY, o.map((k) => -k)); }
  { const kolo = (r, d, c) => W.poly(range(16).map((i) => [m + Math.cos(i * Math.PI / 8) * r, 26.3 + Math.sin(i * Math.PI / 8) * r]), d, c); kolo(1, 0.1, JASNY); kolo(0.78, 0.13, KREM); }
  krzyz(C, (u0 + u1) / 2, v0 + 0.6, 28.8, 2.2, SPIZ);
  // Trzy portale z łukami; środkowy wyższy.
  const portal = (t, r, ys) => {
    W.quad(t - r, t + r, y, ys, 0.04, 0x2a2420); W.half(t, ys, r, 0.04, 0x39434a, null, 14); W.quad(t - r + 0.12, t - 0.04, y + 0.05, ys - 0.2, 0.09, DRZWI); W.quad(t + 0.04, t + r - 0.12, y + 0.05, ys - 0.2, 0.09, DRZWI);
    for (const s of [-1, 1]) for (const i of range(4)) { const c = t + s * r * 0.5, h = (ys - y - 0.5) / 4; W.block(c - r * 0.3, c + r * 0.3, y + 0.25 + i * h, y + 0.05 + (i + 1) * h, 0.09, 0.13, 0x4a3425); }
    for (const a of [0.52, 1.05, 1.57, 2.09, 2.62]) W.poly([[t - 0.03 * Math.sin(a), ys + 0.03 * Math.cos(a)], [t + 0.03 * Math.sin(a), ys - 0.03 * Math.cos(a)], [t + Math.cos(a) * r + 0.03 * Math.sin(a), ys + Math.sin(a) * r - 0.03 * Math.cos(a)], [t + Math.cos(a) * r - 0.03 * Math.sin(a), ys + Math.sin(a) * r + 0.03 * Math.cos(a)]], 0.08, DRZWI);
    W.ring(t, ys, r, r + 0.36, 0, 0.3, JASNY, 14); for (const s of [-1, 1]) W.block(t + s * (r + 0.18) - 0.18, t + s * (r + 0.18) + 0.18, y, ys, 0, 0.3, JASNY); W.block(t - 0.22, t + 0.22, ys + r + 0.02, ys + r + 0.75, 0, 0.42, JASNY);
  };
  portal(m, 1.75, 6.3); portal(2.75, 0.98, 5.2); portal(L - 2.75, 0.98, 5.2);
  W.block(1.4, L - 1.4, 9.3, 9.7, 0, 0.3, JASNY); for (const t of [2.75, L - 2.75]) { W.block(t - 1, t + 1, 7.3, 8.8, 0, 0.1, JASNY); W.quad(t - 0.85, t + 0.85, 7.45, 8.65, 0.12, KREM); okno(W, t, 11.6, JASNY, 0x5b5046); }
  W.archWindow(m, 2.7, 11.6, 15.8, { frame: 0x5b5046, glass: 0x3e464c, nx: 4, ny: 5, stone: JASNY, rim: 0.36 }); W.block(m - 0.2, m + 0.2, 17.3, 18.1, 0, 0.3, JASNY);
  for (const t of [2.75, m, L - 2.75]) { W.block(t - 0.95, t + 0.95, 19.2, 20.9, 0, 0.1, JASNY); W.quad(t - 0.8, t + 0.8, 19.35, 20.75, 0.12, 0xdcc68c); }
  // Cofnięte pola między portykiem a wieżami.
  for (const [p, q] of [[WIEZE[0][1], u0], [u1, WIEZE[1][0]]]) { const B = new Wall(C, [p, NAWA.v0], [q, NAWA.v0], 1), c = B.L / 2; B.quad(0, B.L, 0, 25, 0.02, KREM); B.block(0, B.L, 0, y + 1, 0, 0.2, KAMIEN); B.block(0, B.L, 10.5, 11.8, 0, 0.3, JASNY); gzyms(B, 23.3, 1.7, 0.7, JASNY); B.quad(c - 0.7, c + 0.7, 3.4, 6.6, 0.05, 0xdcc68c); B.half(c, 6.6, 0.7, 0.05, 0xdcc68c); B.ring(c, 6.6, 0.7, 0.95, 0, 0.14, JASNY); B.window(c, 1.3, 13.6, 17.2, { frame: 0x5b5046, glass: 0x3e464c, nx: 2, ny: 5 }); B.block(c - 0.95, c + 0.95, 17.2, 17.6, 0, 0.2, JASNY); B.block(c - 0.95, c + 0.95, 13.2, 13.6, 0, 0.26, JASNY); }
}

function boki(C) {
  const N = NAWA, T = TRANSEPT, K = CHOR, c = SZARY2;
  const pas = (W, wyzej = 0) => { const L = W.L; W.block(0, L, 0, 1.4, 0, 0.24, 0x8d8579); W.block(0, L, 11, 11.35, 0, 0.3, c); W.block(0, L, 12.4, 12.7, 0, 0.22, c); gzyms(W, 23.6, 1.4, 0.8, c, wyzej); W.block(0, L, 22.4, 22.7, 0, 0.16, c); };
  const plyciny = (W, ts, w) => { for (const t of ts) for (const s of [-1, 1]) W.block(t + s * w - 0.45, t + s * w + 0.45, 12.7, 22.4, 0, 0.14, c); };
  for (const W of [new Wall(C, [N.u1, WIEZA.v1], [N.u1, T.v0], 1), new Wall(C, [N.u0, T.v0], [N.u0, WIEZA.v1], 1)]) { const L = W.L, ts = range(5).map((i) => (L * (i + 0.5)) / 5); pas(W); plyciny(W, ts, L / 10 - 0.55); for (const t of ts) okno(W, t, 14, c); for (const t of [L / 5, (L * 3) / 5]) W.block(t - 0.09, t + 0.09, 0, 23.6, 0.05, 0.26, 0x5e6a62); }
  for (const W of [new Wall(C, [T.u1, T.v0], [T.u1, T.v1], 1), new Wall(C, [T.u0, T.v1], [T.u0, T.v0], 1)]) { const L = W.L; pas(W, 1); plyciny(W, [L * 0.27, L * 0.73], L * 0.2); for (const t of [L * 0.27, L * 0.73]) okno(W, t, 14, c); for (const s of [-1, 1]) { const p = [L / 2 + s * (L / 2 + 0.6), 24.95], q = [L / 2, 28.05]; W.poly([p, q, [q[0], q[1] + 0.4], [p[0], p[1] + 0.4]], 0.8, c); C.face([W.at(p[0], p[1] + 0.4, -0.2), W.at(q[0], q[1] + 0.4, -0.2), W.at(q[0], q[1] + 0.4, 0.8), W.at(p[0], p[1] + 0.4, 0.8)], MIEDZ, [W.tu * s * 0.3, 1, W.tv * s * 0.3]); C.face([W.at(...p, 0), W.at(...q, 0), W.at(...q, 0.8), W.at(...p, 0.8)], c, [0, -1, 0]); } }
  for (const [a, b] of [[[N.u1, T.v0], [T.u1, T.v0]], [[T.u0, T.v0], [N.u0, T.v0]], [[T.u1, T.v1], [N.u1, T.v1]], [[N.u0, T.v1], [T.u0, T.v1]]]) pas(new Wall(C, a, b, 1));
  { const W = new Wall(C, [K.u1, K.v1], [K.u0, K.v1], 1), L = W.L; pas(W, 1); W.archWindow(L / 2, 2.6, 14, 18, { frame: 0x4a4038, glass: 0x3e464c, stone: c }); plyciny(W, [L / 2], L / 2 - 0.6); }
  for (const [a, b] of [[[K.u1, 77.6], [K.u1, K.v1]], [[K.u0, K.v1], [K.u0, 77.6]]]) pas(new Wall(C, a, b, 1));
  for (const [a, b] of [[[N.u1 - 0.1, N.v1], [N.u1 - 0.1, 77.6]], [[N.u1 - 0.1, 77.6], [K.u1, 77.6]], [[K.u0, 77.6], [N.u0 + 0.1, 77.6]], [[N.u0 + 0.1, 77.6], [N.u0 + 0.1, N.v1]]]) { const W = new Wall(C, a, b, 1), L = W.L, n = L > 11 ? 3 : 2; W.block(0, L, 0, 1.2, 0, 0.2, 0x8d8579); gzyms(W, 13.6, 0.9, 0.5, c, 1); for (const i of range(n)) for (const y of [3, 8.6]) { const t = (L * (i + 0.5)) / n; W.window(t, 1.3, y, y + 2.6, { frame: 0x5b5046, glass: 0x3e464c }); W.block(t - 0.85, t + 0.85, y + 2.6, y + 2.85, 0, 0.16, c); W.block(t - 0.85, t + 0.85, y - 0.2, y, 0, 0.2, c); } }
}

function kopula(C) {
  const { u, v, r } = BEBEN, G = 25, wokol = (R, n, f) => { for (const i of range(n)) { const a = ((i + 0.5) * 2 * Math.PI) / n, w = 0.9, t = [-Math.sin(a), Math.cos(a)], o = [u + Math.cos(a) * R, v + Math.sin(a) * R]; f(new Wall(C, [o[0] + t[0] * -w, o[1] + t[1] * -w], [o[0] + t[0] * w, o[1] + t[1] * w], 1), 0.9, i); } };
  C.lathe(u, v, [[r + 0.35, G + 2.4], [r + 0.35, G + 3], [r + 0.05, G + 3.1]], 32, SZARY2); C.lathe(u, v, [[r, 31.6], [r + 0.55, 32.2], [r + 0.75, 33], [r + 0.4, 33.05]], 32, SZARY2);
  wokol(r - 0.02, 12, (W, t) => { W.quad(t - 0.45, t + 0.45, 28.7, 31, 0.1, 0x343a40); W.block(t - 0.62, t - 0.45, 28.6, 31.1, 0, 0.2, SZARY2); W.block(t + 0.45, t + 0.62, 28.6, 31.1, 0, 0.2, SZARY2); W.block(t - 0.7, t + 0.7, 31, 31.25, 0, 0.26, SZARY2); });
  C.lathe(u, v, [[r + 0.4, 33.05], [5.4, 33.9], [4.1, 34.5], [3.7, 34.6]], 32, MIEDZ);
  C.lathe(u, v, [[3.7, 34.4], [3.7, 35.2], [3.45, 35.3], [3.45, 38.4], [3.7, 38.7], [3.95, 39.3], [3.6, 39.35]], 24, SZARY2);
  wokol(3.4, 8, (W, t) => { W.quad(t - 0.5, t + 0.5, 35.8, 37.4, 0.12, 0x2f353a); W.half(t, 37.4, 0.5, 0.12, 0x2f353a); W.ring(t, 37.4, 0.5, 0.68, 0, 0.22, KAMIEN, 8); });
  C.lathe(u, v, [[3.6, 39.35], [3.45, 40.3], [3, 41.3], [2.2, 42.2], [1.2, 42.8], [0.6, 43]], 24, MIEDZ); C.lathe(u, v, [[0.6, 42.9], [0.55, 43.7], [0.72, 43.8], [0.4, 44.2], [0.14, 44.6], [0.22, 44.8], [0.05, 45]], 10, SPIZ); krzyz(C, u, v, 44.9, 2.1, SPIZ);
}

function arkada(C, [a, b]) {
  const A = ARKADY, s = Math.sign(b - a), [p, q] = [Math.min(a, b), Math.max(a, b)], przod = new Wall(C, [p, A.v0], [q, A.v0], 1), tyl = new Wall(C, [q, A.v1], [p, A.v1], 1), L = q - p, gl = A.v1 - A.v0, os = A.os.map((t) => (s > 0 ? t : L - t));
  for (const [W, ts] of [[przod, os], [tyl, os.map((t) => L - t)]]) {
    for (const t of ts) {
      const n = 14, pt = (i) => [t + Math.cos((Math.PI * i) / n) * A.r, A.luk + Math.sin((Math.PI * i) / n) * A.r];
      for (const i of range(n)) { const [t0, h0] = pt(i), [t1, h1] = pt(i + 1); W.poly([[t0, h0], [t1, h1], [t1, A.spod], [t0, A.spod]], 0, KREM); if (W === przod) C.face([W.at(t0, h0, 0), W.at(t1, h1, 0), W.at(t1, h1, -gl), W.at(t0, h0, -gl)], JASNY, [0, -1, 0]); }
      W.ring(t, A.luk, A.r, A.r + 0.34, 0, 0.14, JASNY, 14); W.block(t - 0.18, t + 0.18, A.luk + A.r - 0.05, A.luk + A.r + 0.62, 0, 0.26, JASNY);
      for (const k of [-1, 1]) { const c = t + k * (A.r + 0.17); W.block(c - 0.17, c + 0.17, 0.7, A.luk - 0.3, 0, 0.12, KREM); W.block(c - 0.22, c + 0.22, A.luk - 0.3, A.luk, 0, 0.22, JASNY); }
      // Dwuskrzydłowa krata z ostrzami, wyższa pośrodku, i tabliczka.
      const d = W === przod ? -0.48 : -0.5, pal = (x, y0, y1, w = 0.018) => W.block(x - w, x + w, y0, y1, d - w, d + w, KRATA); W.block(t - A.r, t + A.r, 0.18, 0.24, d - 0.025, d + 0.025, KRATA); W.block(t - A.r, t + A.r, 1.25, 1.31, d - 0.025, d + 0.025, KRATA); W.block(t - A.r, t + A.r, 2.6, 2.66, d - 0.025, d + 0.025, KRATA); for (const k of [-A.r + 0.05, -0.05, 0.05, A.r - 0.05]) pal(t + k, 0, 3.2, 0.035);
      for (const i of range(19)) { const x = -A.r + 0.16 + i * ((2 * A.r - 0.32) / 18); pal(t + x, 0.06, 2.95 + 0.4 * (1 - Math.abs(x) / A.r), 0.012); } if (W === przod) W.block(t - 0.5, t + 0.5, 1.5, 2.25, d + 0.03, d + 0.05, 0xe8e8e4);
    }
    // Podwójne pilastry między łukami, belkowanie, attyka.
    const x = [...ts].sort((m, n) => m - n), sr = [x[0] - 2.1, x[0] + 2.1, x[1] + 2.1, x[2] + 2.1].filter((t) => t > 0.5 && t < L - 0.5), koniec = [0.42, 1.35, L - 1.35, L - 0.42].filter((t) => x.every((o) => Math.abs(o - t) > A.r + 0.75));
    for (const t of koniec) pilaster(W, t, 0.56, 0.7, 7.1, 0.2, JASNY); for (const t of sr) if (koniec.every((o) => Math.abs(o - t) > 0.8)) pilaster(W, t, 0.62, 0.7, 7.1, 0.2, JASNY);
    let od = 0; for (const t of [...x, null]) { const k = t === null ? L : t - A.r; W.block(od, k, 0, 0.7, 0, 0.26, KAMIEN); od = t === null ? L : t + A.r; }
    W.block(0, L, 7.1, 7.45, 0, 0.24, JASNY); W.block(0, L, 7.45, 7.9, 0, 0.16, KREM); for (const i of range(Math.round(L / 0.42))) W.block(0.1 + i * 0.42, 0.3 + i * 0.42, 7.95, 8.12, 0.1, 0.36, JASNY); gzyms(W, 7.9, 0.75, 0.72, JASNY, 1); W.block(0, L, 8.65, 9.2, 0, 0.06, KREM); W.block(0, L, 9.2, 9.34, -0.3, 0.16, JASNY);
    for (const t of [0.4, L - 0.4, ...sr]) W.block(t - 0.34, t + 0.34, 9.34, 9.52, -0.5, 0.14, KREM);
  }
  // Ściana szczytowa z ślepym łukiem.
  const E = s > 0 ? new Wall(C, [b, A.v0], [b, A.v1], 1) : new Wall(C, [b, A.v1], [b, A.v0], 1), m = gl / 2;
  E.block(0, gl, 0, 0.7, 0, 0.26, KAMIEN); for (const t of [0.42, gl - 0.42]) pilaster(E, t, 0.56, 0.7, 7.1, 0.2, JASNY); E.quad(m - 1.5, m + 1.5, 0.7, 5.2, 0.02, 0xe6cf92); E.half(m, 5.2, 1.5, 0.02, 0xe6cf92); E.ring(m, 5.2, 1.5, 1.66, 0, 0.08, JASNY, 14);
  E.block(0, gl, 7.1, 7.45, 0, 0.24, JASNY); gzyms(E, 7.9, 0.75, 0.72, JASNY, 1); for (const i of range(14)) E.block(0.15 + i * 0.43, 0.35 + i * 0.43, 7.95, 8.12, 0.1, 0.36, JASNY); E.block(0, gl, 9.2, 9.34, -0.3, 0.16, JASNY); for (const t of [0.4, gl - 0.4]) E.block(t - 0.34, t + 0.34, 9.34, 9.52, -0.5, 0.14, KREM);
  C.box(p + 0.05, q - 0.05, A.v0 + 0.02, A.v1 - 0.02, 0.012, 0.02, 0x9a968c);
}

export default function kosciolGrzybowski({ facadeMaterial }) {
  const siatka = (nazwa, at, buduj) => { const C = new Carver(KOSCIOL); buduj(C); const m = C.mesh(facadeMaterial); m.name = `kościół Wszystkich Świętych: ${nazwa}`; m.boundingSphere = m.geometry.boundingSphere; m.userData.lod = { at, near: m.geometry, far: null }; return m; };
  return [siatka('wieże', 1500, (C) => { wieza(C, WIEZE[0], -1); wieza(C, WIEZE[1], 1); kopula(C); }), siatka('fasada', 420, (C) => { fasada(C); boki(C); }), siatka('arkady', 320, (C) => ARKADY.strony.forEach((s) => arkada(C, s)))];
}
