// Dostawa do baru (14): ciężarówka browaru z opuszczoną windą, najazd z aluminium, pochyły przenośnik rolkowy, kegi na paletach i otwarta klapa do piwnicy. Wymiary: ../../spoty40/d.js.
import { DOSTAWA } from '../../spoty40/d.js';
import { los, tuba, faz, rama, plytka, pierscien, sruba, wstega, krzywa, zwis } from './spoty40-a-narzedzia.js';
import { paleta, stosBelek, SOSNA, przewod, uchwyt } from './spoty40-c-narzedzia.js';
import { krag, keg, lezki, katownik, skosna, zwoj, plama } from './spoty40-d-narzedzia.js';
import { Druk, POLE } from './spoty40-d-druk.js';
import { piwnica } from './spoty40-d-piwnica.js';

const { h: H, najazd: N, winda: W, rolki: R, auto: A, kegi: K, klapa: KL } = DOSTAWA, GORA = [0, 1, 0], ALU = 0xb7bdc0, CZERN = 0x232528, NIEB = 0x2f62a0;

export const DOSTAWA_RYSUNKI = {
  // Składany najazd z aluminium: dwie połówki z rantami, żebra przeciwpoślizgowe, zaczepy na krawędzi windy.
  najazdDostawy(q, d, p, m) {
    const D = new Druk(), f = (u) => (H * (u + N.l)) / (2 * N.l), n = [-H, 2 * N.l, 0], S = (u, v, k = 0) => [u, f(u) + k, v];
    for (const s of [-1, 1]) {
      const v0 = s < 0 ? -N.w : 0.008, v1 = s < 0 ? -0.008 : N.w; m.as = 'ocynk'; skosna(m, [-N.l, 0.008], [N.l, H], v0, v1, 0.02, 0x8f979a, { top: ALU });
      for (const [a, b] of [[s < 0 ? v0 : v1 - 0.03, s < 0 ? v0 + 0.03 : v1], [s < 0 ? v1 - 0.02 : v0, s < 0 ? v1 : v0 + 0.02]]) skosna(m, [-N.l + 0.12, f(-N.l + 0.12) - 0.012], [N.l, H - 0.012], a, b, 0.09, 0x9aa2a5);
      m.as = 'stal'; for (let i = 0; i < 17; i++) { const u = -N.l + 0.1 + i * 0.137, a = v0 + 0.045, b = v1 - 0.045; m.face([S(u - 0.012, a), S(u, a, 0.006), S(u, b, 0.006), S(u - 0.012, b)], 0xc6cbcd, [-1, 1, 0]); m.face([S(u, a, 0.006), S(u + 0.012, a), S(u + 0.012, b), S(u, b, 0.006)], 0x959c9f, [1, 1, 0]); }
      // pas wytarty przez koła wózków i desek
      for (let i = 0; i < 5; i++) { const v = v0 + 0.1 + los(i + s * 9) * 0.36, a = -1.05 + los(i * 3 + s) * 0.8, b = a + 0.5 + los(i + 5) * 0.7; m.face([S(a, v, 0.0012), S(b, v + 0.01, 0.0012), S(b, v + 0.016, 0.0012), S(a, v + 0.012, 0.0012)], 0xd6dadb, n); }
      m.as = 'lakier'; skosna(m, [-N.l, 0.0105], [-N.l + 0.1, f(-N.l + 0.1) + 0.0025], v0, v1, 0.004, 0xe0a81c); m.as = 'ocynk'; const c = (v0 + v1) / 2; m.box(N.l - 0.01, N.l + 0.05, c - 0.2, c + 0.2, H, H + 0.006, 0x9aa2a5); for (const e of [-0.13, 0.13]) sruba(m, [N.l + 0.022, H + 0.006, c + e], GORA, 0.009, 0x7c8386, { pod: false });
      m.as = 'plastik'; uchwyt(m, [-0.1, f(-0.1) - 0.05, s * N.w], [0.14, f(0.14) - 0.05, s * N.w], [0, 0, s], 0.035, 0.008, CZERN);
    }
    const F = rama([0, f(0) - 0.052, -N.w - 0.0005], [Math.cos(Math.atan2(H, 2 * N.l)), Math.sin(Math.atan2(H, 2 * N.l)), 0], [0, 1, 0]); D.daj(q, [F(0.86, 0.04, 0.001), F(0.62, 0.04, 0.001), F(0.62, -0.02, 0.001), F(0.86, -0.02, 0.001)], [0, 0, -1], POLE.rolki); return [D.siatka('najazd')];
  },
  // Podest windy załadowczej z blachy ryflowanej, ramiona, siłowniki; do tego roleta i grafika na zabudowie auta.
  winda(q, d, p, m) {
    const D = new Druk(), k = A.k, V = A.v - 3.6 * k - 0.004, y0 = 0.96 * k, w = 1.13 * k, F = rama([0, H, 0]);
    m.as = 'ocynk'; m.face([[-W.u, H, W.v0], [W.u, H, W.v0], [W.u, H, W.v1], [-W.u, H, W.v1]], ALU, GORA); m.face([[-W.u, H - 0.035, W.v0], [W.u, H - 0.035, W.v0], [W.u, H - 0.075, W.v1], [-W.u, H - 0.075, W.v1]], 0x6f7679, [0, -1, 0]); m.as = 'stal'; lezki(m, F, -W.u + 0.08, W.u - 0.08, W.v0 + 0.09, W.v1 - 0.06, 0.0006, 0.115, 0xccd1d3);
    m.as = 'lakier'; for (const s of [-1, 1]) m.face([[s * W.u, H - 0.035, W.v0], [s * W.u, H - 0.075, W.v1], [s * W.u, H, W.v1], [s * W.u, H, W.v0]], 0x8f979a, [s, 0, 0]); m.face([[-W.u, H - 0.035, W.v0], [W.u, H - 0.035, W.v0], [W.u, H, W.v0], [-W.u, H, W.v0]], 0x8f979a, [0, 0, -1]); katownik(m, -W.u, W.u, W.v0 - 0.0015, -1, H + 0.0012, 0xc3c9cb, 0.034);
    for (const s of [-1, 1]) { D.daj(q, [[s * W.u * 0.985, H + 0.0022, W.v0 + 0.06], [s * W.u * 0.985, H + 0.0022, W.v1 - 0.03], [s * (W.u - 0.075), H + 0.0022, W.v1 - 0.03], [s * (W.u - 0.075), H + 0.0022, W.v0 + 0.06]], GORA, POLE.pasy); stosBelek(d, q, s * 0.94, -0.66, H - 0.038, 0.5, s + 60); }
    // ramiona i siłowniki do ramy auta, belka pod zderzakiem
    m.as = 'lakier'; for (const s of [-0.52, 0.52]) { tuba(m, [[s, H - 0.1, W.v1 - 0.1, 0.036], [s, 0.5, V + 0.62, 0.036]], 8, 0x3a3f43); m.box(s - 0.05, s + 0.05, W.v1 - 0.2, W.v1 + 0.02, H - 0.17, H - 0.05, 0x3a3f43); m.as = 'stal'; tuba(m, [[s * 0.72, H - 0.13, W.v1 - 0.06, 0.015], [s * 0.72, 0.4, V + 0.28, 0.015], [s * 0.72, 0.4, V + 0.28, 0.027], [s * 0.72, 0.42, V + 0.6, 0.027]], 8, 0xc6cbcd); m.as = 'lakier'; } m.box(-0.95, 0.95, V + 0.06, V + 0.16, 0.36, 0.47, 0x2b2f33); D.przod(q, -0.26, 0.26, 0.36, 0.48, V + 0.056, POLE.rejestracja);
    for (const s of [-1, 1]) { m.as = 'plastik'; m.box(s * 0.78 - 0.13, s * 0.78 + 0.13, V + 0.02, V + 0.07, 0.58, 0.7, 0x17191b); for (const [a, c] of [[-0.08, 0xb8261c], [0, 0xd98a1e], [0.08, 0xe6e4dc]]) pierscien(m, rama([s * 0.78 + a, 0.64, V + 0.019], [1, 0, 0], [0, 1, 0]), 0, 0.034, 0.001, c, 10); } m.as = 'guma'; for (const s of [-1, 1]) m.box(s * 0.9 - 0.05, s * 0.9 + 0.05, V - 0.03, V + 0.02, y0 - 0.12, y0 + 0.02, 0x1c1d1f);
    // tył zabudowy: ościeżnica, uchylona roleta, pod nią wnętrze z kegami
    m.as = 'lakier'; for (const s of [-1, 1]) m.box(s * w - 0.035, s * w + 0.035, V - 0.02, V + 0.004, y0, 2.72, 0x9aa1a4); m.box(-w, w, V - 0.03, V + 0.004, 2.62, 2.74, 0x9aa1a4); m.box(-w, w, V - 0.03, V + 0.004, y0 - 0.02, y0 + 0.03, 0x6b7276); const r0 = y0 + 0.6; D.przod(q, -w + 0.03, w - 0.03, y0 + 0.03, r0, V - 0.003, POLE.wnetrze);
    m.as = 'blacha'; const L = 11, g = (2.62 - r0) / L; for (let i = 0; i < L; i++) { const a = r0 + i * g; m.face([[-w + 0.034, a, V - 0.02], [w - 0.034, a, V - 0.02], [w - 0.034, a + g * 0.86, V - 0.026], [-w + 0.034, a + g * 0.86, V - 0.026]], i % 2 ? 0xd5d8d9 : 0xcdd1d2, [0, 0, -1]); m.face([[-w + 0.034, a + g * 0.86, V - 0.026], [w - 0.034, a + g * 0.86, V - 0.026], [w - 0.034, a + g, V - 0.02], [-w + 0.034, a + g, V - 0.02]], 0x9ea4a7, [0, 0.6, -1]); }
    m.as = 'guma'; m.box(-w + 0.034, w - 0.034, V - 0.032, V - 0.008, r0 - 0.03, r0, 0x1c1d1f); m.as = 'stal'; uchwyt(m, [-0.12, r0 + 0.09, V - 0.024], [0.12, r0 + 0.09, V - 0.024], [0, 0, -1], 0.05, 0.009, 0x8b9194); m.as = 'plastik'; wstega(m, [[0.5, r0, V - 0.03], [0.51, r0 - 0.28, V - 0.035], [0.49, r0 - 0.42, V - 0.03]], 0.03, [1, 0, 0], 0xc0261c);
    // grafika na obu bokach zabudowy
    const v0 = V + 0.3, v1 = v0 + 3.62, Y = [1.02, 2.66]; for (const s of [-1, 1]) { const u = s * (1.135 * k + 0.006), a = s < 0 ? v0 : v1, b = s < 0 ? v1 : v0; D.daj(q, [[u, Y[1], a], [u, Y[1], b], [u, Y[0], b], [u, Y[0], a]], [s, 0, 0], POLE.browar); }
    // pilot windy na kablu
    m.as = 'guma'; przewod(m, [[0.93, 0.62, V], [1.02, 0.52, V - 0.06], [1.05, H + 0.03, 0.62], [0.98, H + 0.02, 0.45]], 0.007, 0x17191a, 5, 5); m.as = 'plastik'; faz(m, 0.92, 1.0, 0.27, 0.45, H + 0.002, H + 0.042, 0xe0a81c, { r: 0.008 }); for (const [i, c] of [[0, 0x2f9a48], [1, 0xc22a20]]) m.lathe(0.96, 0.32 + i * 0.06, [[0.013, H + 0.042], [0.012, H + 0.05], [0, H + 0.052]], 8, c); return [D.siatka('winda', 230)];
  },
  // Przenośnik rolkowy: niebieskie profile z wytartym grzbietem, rolki co 11 cm, trzy regulowane stojaki.
  przenosnik(q, d, p, m) {
    const D = new Druk(), f = (u) => R.h0 + ((R.h1 - R.h0) * (u + R.u)) / (2 * R.u), a = [-R.u, R.h0], b = [R.u, R.h1], w = R.w, n = [R.h0 - R.h1, 2 * R.u, 0];
    for (const s of [-1, 1]) {
      const v0 = Math.min(s * w, s * (w - 0.034)), v1 = Math.max(s * w, s * (w - 0.034)); m.as = 'lakier'; skosna(m, a, b, v0, v1, 0.085, NIEB); m.as = 'stal'; m.face([[-R.u + 0.004, R.h0 + 0.0012, v0 + 0.003], [R.u - 0.004, R.h1 + 0.0012, v0 + 0.003], [R.u - 0.004, R.h1 + 0.0012, v1 - 0.003], [-R.u + 0.004, R.h0 + 0.0012, v1 - 0.003]], 0xc3c9cb, n); m.face([[-R.u + 0.004, R.h0 - 0.014, s * (w + 0.0008)], [R.u - 0.004, R.h1 - 0.014, s * (w + 0.0008)], [R.u - 0.004, R.h1, s * (w + 0.0008)], [-R.u + 0.004, R.h0, s * (w + 0.0008)]], 0xaab1b4, [0, 0, s]);
      m.as = 'stal'; for (let i = 0; i < 41; i += 1) { const u = -R.u + 0.09 + i * 0.1105, y = f(u) - 0.032; pierscien(m, rama([u, y, s * (w + 0.001)], [1, 0, 0], [0, s, 0]), 0, 0.0095, 0, 0x8b9194, 5); }
    }
    m.as = 'ocynk'; for (let i = 0; i < 41; i++) { const u = -R.u + 0.09 + i * 0.1105, y = f(u) - 0.0265; m.walec([u, y, -w + 0.036], [u, y, w - 0.036], 0.0245, 9, i % 7 === 3 ? 0x8f8a80 : ALU, null); }
    // złącze dwóch odcinków z zaczepem, zaczepy na krawędzi windy
    m.as = 'stal'; for (const s of [-1, 1]) { m.box(-0.09, 0.09, s * w - (s < 0 ? 0.006 : 0), s * w + (s < 0 ? 0 : 0.006), f(0) - 0.072, f(0) - 0.02, 0x7c8386); for (const u of [-0.06, 0.06]) sruba(m, [u, f(u) - 0.046, s * (w + 0.006)], [0, 0, s], 0.009, 0xa9aeb0, { pod: false }); m.box(-R.u - 0.05, -R.u + 0.03, s * (w - 0.017) - 0.012, s * (w - 0.017) + 0.012, R.h0 - 0.004, R.h0 + 0.003, 0x7c8386); }
    for (const u of [-1.15, 0.3, 1.75]) { const y = f(u) - 0.085; m.as = 'lakier'; for (const s of [-1, 1]) { tuba(m, [[u, 0.012, s * (w - 0.02), 0.015], [u, y + 0.03, s * (w - 0.02), 0.015]], 7, 0x9aa1a4); if (y > 0.16) { tuba(m, [[u, 0.1, s * (w - 0.02), 0.021], [u, y + 0.05, s * (w - 0.02), 0.021]], 7, NIEB); m.as = 'plastik'; tuba(m, [[u, 0.13, s * (w + 0.002), 0.007], [u, 0.13, s * (w + 0.03), 0.007], [u, 0.13, s * (w + 0.03), 0.017], [u, 0.13, s * (w + 0.045), 0.015]], 7, CZERN, { kap: [null, CZERN] }); m.as = 'lakier'; } faz(m, u - 0.055, u + 0.055, s * (w - 0.02) - 0.045, s * (w - 0.02) + 0.045, 0, 0.012, 0x3a3d40, { r: 0.004 }); } m.box(u - 0.012, u + 0.012, -w + 0.03, w - 0.03, Math.max(0.03, y * 0.45), Math.max(0.03, y * 0.45) + 0.03, NIEB); }
    m.as = 'guma'; for (const s of [-1, 1]) m.box(R.u, R.u + 0.012, Math.min(s * w, s * (w - 0.04)), Math.max(s * w, s * (w - 0.04)), R.h1 - 0.085, R.h1 - 0.004, 0x17191a);
    { const u = -1.75, F = rama([u, f(u) - 0.045, -w - 0.0006], [Math.cos(-0.0717), Math.sin(-0.0717), 0], [0, 1, 0]); D.daj(q, [F(0.15, 0.033, 0.001), F(-0.15, 0.033, 0.001), F(-0.15, -0.033, 0.001), F(0.15, -0.033, 0.001)], [0, 0, -1], POLE.rolki); } return [D.siatka('przenośnik')];
  },
  // Dwie palety kegów przykryte sklejką z kątownikiem: krawędź do ślizgu.
  kegiNaPaletach(q, d, p, m) {
    const D = new Druk(), y = 0.144; for (const [i, u] of [[0, -0.603], [1, 0.603]]) { paleta(d, q.sub(u, 0), 300 + i * 11); for (let a = 0; a < 3; a++) for (const b of [-1, 1]) keg(m, u - 0.4 + a * 0.4, b * 0.2, y, { D, q, pole: POLE.opaska, s: b, obrot: (los(i * 7 + a * 3 + b) - 0.5) * 1.6, pod: true, caly: a === i * 2 }); }
    d.box(q, -K.u + 0.004, -0.003, -K.v + 0.004, K.v - 0.004, 0.51, K.h - 0.002, SOSNA, 311); d.box(q, 0.003, K.u - 0.004, -K.v + 0.004, K.v - 0.004, 0.51, K.h - 0.002, [1.05, 0.98, 0.86], 317);
    for (const s of [-1, 1]) { katownik(m, -K.u, K.u, s * K.v, s, K.h, 0xbcc3c5, 0.036); for (let i = 0; i < 6; i++) sruba(m, [-K.u + 0.12 + i * 0.436, K.h, s * (K.v - 0.018)], GORA, 0.006, 0x7c8386, { pod: false, h: 0.002 }); }
    m.as = 'plastik'; for (const u of [-0.98, -0.22, 0.22, 0.98]) { wstega(m, [[u, 0.1, K.v + 0.003], [u, K.h - 0.034, K.v + 0.003], [u, K.h + 0.002, K.v + 0.002], [u, K.h + 0.002, -K.v - 0.002], [u, K.h - 0.034, -K.v - 0.003], [u, 0.1, -K.v - 0.003]], 0.03, [1, 0, 0], 0xd2622a); m.as = 'stal'; m.box(u - 0.024, u + 0.024, -K.v - 0.014, -K.v - 0.003, 0.3, 0.38, 0x8b9194); m.as = 'plastik'; }
    m.as = 'guma'; plama(m, 1.55, 0.28, 0.24, [0.075, 0.07, 0.062], 5); return [D.siatka('kegi')];
  },
  // Klapa: rama z kątownika, dwa skrzydła z blachy ryflowanej postawione na podpórkach, łańcuch i lina do opuszczania kegów.
  klapaPiwnicy(q, d, p, m) {
    const D = new Druk(), { a, b } = KL, g = 0.05; m.as = 'granit'; for (const s of [-1, 1]) { m.box(-a - 0.17, a + 0.17, s * (b + g) - (s < 0 ? 0.12 : 0), s * (b + g) + (s < 0 ? 0 : 0.12), 0, 0.012, 0x8d8a85); m.box(s * (a + g) - (s < 0 ? 0.12 : 0), s * (a + g) + (s < 0 ? 0 : 0.12), -b - g, b + g, 0, 0.012, 0x837f7a); }
    m.as = 'zeliwo'; for (const s of [-1, 1]) { m.box(-a - g, a + g, Math.min(s * b, s * (b + g)), Math.max(s * b, s * (b + g)), 0, 0.022, 0x4d5154); m.box(Math.min(s * a, s * (a + g)), Math.max(s * a, s * (a + g)), -b, b, 0, 0.022, 0x4d5154); }
    for (const s of [-1, 1]) { // skrzydło stoi pochylone na zewnątrz o 12°
      const t = 0.21, F = rama([s * (a + 0.03), 0.03, 0], [Math.sin(t) * s, Math.cos(t), 0], [0, 0, s]), L = 0.56, pl = [[0, -b], [L, -b], [L, b], [0, b]]; m.as = 'lakier'; plytka(m, F, pl, -0.006, 0.006, 0x59626a, { spod: true }); m.as = 'stal'; const G = rama(F(0, 0, -0.0062), F.ex, F.ez.map((x) => -x)); lezki(m, G, 0.04, L - 0.03, -b + 0.04, b - 0.04, 0, 0.1, 0x9aa2a6);
      m.as = 'lakier'; for (const e of [-1, 1]) plytka(m, F, [[0, e * b - 0.018], [L, e * b - 0.018], [L, e * b + 0.018], [0, e * b + 0.018]], 0.006, 0.03, 0x454c52); plytka(m, F, [[L - 0.036, -b], [L, -b], [L, b], [L - 0.036, b]], 0.006, 0.03, 0x454c52); m.as = 'stal'; for (const e of [-0.32, 0.32]) tuba(m, [[s * (a + 0.03), 0.028, e - 0.05, 0.013], [s * (a + 0.03), 0.028, e + 0.05, 0.013]], 8, 0x7c8386, { kap: 0x55595c }); const P = F(L - 0.1, b * 0.96, 0.03); tuba(m, [[...P, 0.008], [s * a, 0.02, b * 0.96, 0.008]], 6, 0x9aa2a5); D.na(q, G, L * 0.62, 0, 0.42, 0.184, Math.PI / 2, POLE.klapa, 0.003);
    }
    m.as = 'stal'; for (const s of [-1, 1]) { const A2 = [-a - 0.12, 0.5, s * b * 0.98], B2 = [a + 0.12, 0.5, s * b * 0.98], P = zwis(A2, B2, 0.09, 15); for (let i = 0; i < 15; i++) { const x = P[i], y = P[i + 1], c = x.map((v, k) => (v + y[k]) / 2), e = i % 2 ? [0, 0, 1] : [0, 1, 0]; tuba(m, [[x[0] - 0.004, x[1], x[2], 0.0065], [c[0], c[1] + e[1] * 0.007, c[2] + e[2] * 0.007, 0.0065], [y[0] + 0.004, y[1], y[2], 0.0065]], 4, i % 4 < 2 ? 0xc22a20 : 0xe9e7df); } }
    m.as = 'plotno'; zwoj(m, -0.55, 0.98, 0.17, 0.012, 3, 0xb79f6e, 4); tuba(m, krzywa([[-0.4, 0.02, 0.9], [-0.2, 0.03, 0.72], [-0.12, 0.035, 0.52], [-0.1, 0.012, 0.4]], 4, 0.012), 5, 0xb79f6e); return [piwnica(m, 0, 0, a, b, 2.3), D.siatka('klapa')];
  },
  potykaczBaru(q, d, p, m) {
    const D = new Druk(), w = 0.29, h = 0.88, t = 0.2; for (const s of [-1, 1]) { const F = rama([0, 0.012, s * (0.02 + t)], [-s, 0, 0], [0, 1, -s * t / h]), B = [0.62, 0.42, 0.26]; for (const e of [-1, 1]) d.quad(q, [F(e * w - 0.022, 0, 0.012), F(e * w - 0.022, h, 0.012), F(e * w + 0.022, h, 0.012), F(e * w + 0.022, 0, 0.012)], F.n, B, [0, 0.1, 0.36, 0.14]); for (const y of [0.1, h - 0.04]) d.quad(q, [F(-w, y - 0.022, 0.0125), F(w, y - 0.022, 0.0125), F(w, y + 0.022, 0.0125), F(-w, y + 0.022, 0.0125)], F.n, B, [0, 0.3, 0.3, 0.34]); for (const e of [-1, 1]) d.quad(q, [F(e * (w + 0.022), 0, 0.012), F(e * (w + 0.022), h, 0.012), F(e * (w + 0.022), h, -0.012), F(e * (w + 0.022), 0, -0.012)], F.k(e, 0), B, [0, 0.5, 0.36, 0.52]); d.quad(q, [F(-w, 0, -0.012), F(w, 0, -0.012), F(w, h, -0.012), F(-w, h, -0.012)], F.n.map((x) => -x), [0.4, 0.27, 0.17]); D.na(q, F, 0, h / 2 + 0.03, 2 * w - 0.05, h - 0.2, Math.PI, POLE.bar, 0.0135); }
    m.as = 'stal'; for (const e of [-1, 1]) tuba(m, [[e * w, 0.012 + h, -0.03, 0.007], [e * w, 0.012 + h, 0.03, 0.007]], 6, 0x8b9194); return [D.siatka('potykacz')];
  },
};
