// Fortepian pod Filharmonią (16): trzy klawiatury na wózku, podest z kocem, wózek pod fortepianem, pulpity, taboret. Wymiary: ../../spoty40/e.js. Fortepian to model `fortepian` z częścią `klawiatura`.
import { FORTEPIAN } from '../../spoty40/e.js';
import { los, tuba, faz, rama, sruba, wstega } from './spoty40-a-narzedzia.js';
import { krag, kolko } from './spoty40-d-narzedzia.js';
import { Druk, POLE } from './spoty40-e-druk.js';
import { plakat, GORA, CZERN, STAL, MOSIADZ } from './spoty40-e-narzedzia.js';

const { klawisze: K, podest: P } = FORTEPIAN, HEBAN = 0x141214, MAHON = 0x5a2a1c;
export const FORTEPIAN_RYSUNKI = {
  // Klawisze od strony +v; za nimi filc, listwy klawiszy i czarna deska z tabliczką. Czarne klawisze wystają 11 mm.
  klawiaturyNaWozku(q, d, p, m) {
    const D = new Druk(), h = K.h, L = (2 * K.u) / 3; m.as = 'lakier'; for (const v of [-0.17, 0.17]) faz(m, -K.u + 0.03, K.u - 0.03, v - 0.03, v + 0.03, 0.15, 0.21, 0x33373b, { r: 0.006, spod: true });
    for (const u of [-1.8, -0.62, 0.62, 1.8]) { faz(m, u - 0.035, u + 0.035, -0.23, 0.23, 0.12, 0.15, 0x33373b, { r: 0.005, spod: true }); for (const s of [-1, 1]) { m.as = 'stal'; m.box(u - 0.03, u + 0.03, s * 0.17 - 0.03, s * 0.17 + 0.03, 0.105, 0.12, STAL); kolko(m, u, 0.055, s * 0.17, 0.055, 0.03); m.as = 'stal'; for (const e of [-1, 1]) m.box(u - 0.012, u + 0.012, s * 0.17 + e * 0.021 - 0.002, s * 0.17 + e * 0.021 + 0.002, 0.045, 0.106, 0x8d9396); m.as = 'lakier'; } }
    d.box(q, -K.u + 0.01, K.u - 0.01, -K.v + 0.015, K.v - 0.015, 0.21, 0.232, [0.95, 0.88, 0.76], 31);
    for (let k = 0; k < 3; k++) {
      const a = -K.u + k * L + 0.004, b = a + L - 0.008, x = a + 0.022, w = (b - a - 0.044) / 52; m.as = 'lakier'; faz(m, a, b, -K.v, K.v - 0.004, 0.232, h - 0.022, k === 1 ? MAHON : HEBAN, { r: 0.005 });
      for (const [u0, u1] of [[a, a + 0.022], [b - 0.022, b]]) faz(m, u0, u1, -K.v, K.v, h - 0.03, h, k === 1 ? MAHON : HEBAN, { r: 0.003 }); faz(m, a + 0.022, b - 0.022, -K.v, -0.115, h - 0.022, h, k === 1 ? MAHON : HEBAN, { r: 0.003 });
      D.daj(q, [[x, h - 0.0005, 0.108], [x + w * 52, h - 0.0005, 0.108], [x + w * 52, h - 0.0005, K.v], [x, h - 0.0005, K.v]], GORA, POLE.klawisze); m.as = 'plastik'; m.face([[x, h - 0.024, K.v], [x + w * 52, h - 0.024, K.v], [x + w * 52, h - 0.0005, K.v], [x, h - 0.0005, K.v]], 0xe9e3d2, [0, 0, 1]); m.face([[x, h - 0.024, K.v], [x + w * 52, h - 0.024, K.v], [x + w * 52, h - 0.024, 0.24], [x, h - 0.024, 0.24]], 0x8a8478, [0, -1, 0]);
      for (let i = 0; i < 51; i++) if ([0, 1, 3, 4, 5].includes((i + 5) % 7)) { const u = x + (i + 1) * w; m.box(u - 0.006, u + 0.006, 0.108, 0.196, h - 0.002, h + 0.01, 0x201d1f, { top: 0x2c292b }); }
      m.as = 'plotno'; m.box(x, x + w * 52, 0.088, 0.108, h - 0.02, h - 0.002, 0xa3242c); d.box(q, x, x + w * 52, -0.115, 0.088, h - 0.022, h - 0.008, [1.12, 0.98, 0.78], 60 + k); m.as = 'drewno'; for (let i = 1; i < 26; i++) m.face([[x + i * 2 * w - 0.0012, h - 0.0075, -0.112], [x + i * 2 * w + 0.0012, h - 0.0075, -0.112], [x + i * 2 * w + 0.0012, h - 0.0075, 0.086], [x + i * 2 * w - 0.0012, h - 0.0075, 0.086]], 0x4a3520, GORA);
      D.bok(q, (a + b) / 2, 0.34, -K.v - 0.0008, -1, 0.24, 0.07, POLE.tabliczka); D.bok(q, (a + b) / 2 + 0.3, 0.33, K.v - 0.003, 1, 0.2, 0.063, k === 1 ? POLE.tabliczka : POLE.kruche);
      m.as = 'stal'; for (const v of [-0.19, 0.2]) sruba(m, [a + 0.011, h, v], GORA, 0.004, MOSIADZ, { pod: false, h: 0.0015 });
    }
    m.as = 'stal'; m.face([[-K.u, h + 0.0006, -K.v], [K.u, h + 0.0006, -K.v], [K.u, h + 0.0006, -K.v + 0.02], [-K.u, h + 0.0006, -K.v + 0.02]], MOSIADZ, GORA); m.as = 'plotno'; for (const u of [-1.28, 0.02, 1.3]) wstega(m, [[u, 0.2, K.v + 0.002], [u, h - 0.028, K.v + 0.002]], 0.05, [1, 0, 0], 0xc77a1e);
    m.as = 'lakier'; tuba(m, [[-K.u + 0.02, 0.18, -0.16, 0.014], [-K.u - 0.22, 0.3, -0.16, 0.014], [-K.u - 0.24, 0.34, -0.14, 0.014], [-K.u - 0.24, 0.34, 0.14, 0.014], [-K.u - 0.22, 0.3, 0.16, 0.014], [-K.u + 0.02, 0.18, 0.16, 0.014]], 8, 0xc9402e, { kula: true }); return [D.siatka('klawisze', 90)];
  },
  // Platforma transportowa: sklejka na kółkach, szary koc pod taśmami, stalowa listwa na krawędzi.
  podestZKocem(q, d, p, m) {
    const h = P.h, U = P.u, V = P.v; d.box(q, -U + 0.004, U - 0.004, -V + 0.004, V - 0.004, h - 0.045, h - 0.004, [1, 0.92, 0.78], 71); m.as = 'lakier'; for (const v of [-0.36, 0.36]) faz(m, -U + 0.05, U - 0.05, v - 0.035, v + 0.035, h - 0.105, h - 0.045, 0x2f5d78, { r: 0.006, spod: true }); for (const u of [-0.98, 0, 0.98]) faz(m, u - 0.04, u + 0.04, -0.325, 0.325, h - 0.1, h - 0.047, 0x2f5d78, { r: 0.005, spod: true });
    for (const u of [-0.98, 0.98]) for (const s of [-1, 1]) { m.as = 'stal'; m.box(u - 0.045, u + 0.045, s * 0.36 - 0.035, s * 0.36 + 0.035, h - 0.113, h - 0.105, STAL); for (const e of [-1, 1]) m.box(u - 0.016, u + 0.016, s * 0.36 + e * 0.026 - 0.002, s * 0.36 + e * 0.026 + 0.002, 0.06, h - 0.112, 0x8d9396); kolko(m, u, 0.07, s * 0.36, 0.07, 0.04); }
    m.as = 'stal'; for (const s of [-1, 1]) { m.box(-U, U, Math.min(s * V, s * (V - 0.03)), Math.max(s * V, s * (V - 0.03)), h - 0.04, h, 0xb0b6b8); m.box(Math.min(s * U, s * (U - 0.03)), Math.max(s * U, s * (U - 0.03)), -V + 0.03, V - 0.03, h - 0.04, h, 0xa4abae); for (let i = 0; i < 6; i++) sruba(m, [-1 + i * 0.4, h, s * (V - 0.015)], GORA, 0.006, 0x7c8386, { pod: false, h: 0.0016 }); }
    m.as = 'plotno'; m.box(-U + 0.03, U - 0.03, -V + 0.03, V - 0.03, h - 0.006, h - 0.001, 0x5d646b); for (let i = 0; i < 9; i++) { const u = -U + 0.16 + i * 0.26; m.face([[u, h - 0.0004, -V + 0.03], [u + 0.012, h - 0.0004, -V + 0.03], [u + 0.012, h - 0.0004, V - 0.03], [u, h - 0.0004, V - 0.03]], i % 4 ? 0x474d53 : 0xa3242c, GORA); }
    m.as = 'guma'; for (let i = 0; i < 5; i++) { const u = -0.9 + los(i * 5) * 1.3, v = -0.35 + los(i + 9) * 0.7; m.face([[u, h + 0.0004, v], [u + 0.42, h + 0.0004, v + 0.03], [u + 0.42, h + 0.0004, v + 0.042], [u, h + 0.0004, v + 0.012]], 0x2c2f32, GORA); }
  },
  // Trójramienny wózek z kółkami pod nogami fortepianu; nogi modelu stoją na miskach na wysokości FORTEPIAN.wozek.
  wozekPodFortepian(q, d, p, m) {
    const h = FORTEPIAN.wozek, N = [[0.72, -0.6], [0.72, 0.6], [-0.66, 0.26]], S = [0.2, 0.08]; m.as = 'lakier'; for (const [u, v] of N) { const L = Math.hypot(u - S[0], v - S[1]), k = [(u - S[0]) / L, (v - S[1]) / L]; m.bar([S[0], h - 0.045, S[1]], [u + k[0] * 0.1, h - 0.045, v + k[1] * 0.1], 0.05, 0xc9402e); m.as = 'guma'; krag(m, rama([u, 0, v]), [[0.095, h - 0.022], [0.095, h + 0.012], [0.085, h + 0.012], [0.085, h], [0, h]], 16, CZERN); kolko(m, u + k[0] * 0.13, 0.045, v + k[1] * 0.13, 0.045, 0.03); m.as = 'lakier'; }
    krag(m, rama([S[0], 0, S[1]]), [[0.1, h - 0.08], [0.1, h - 0.02], [0, h - 0.018]], 14, 0xa83424); m.as = 'plotno'; for (const u of [-0.45, 0.42]) wstega(m, [[u, 0.62, 0.765], [u, 1.215, 0.765], [u, 1.215, u > 0 ? -0.72 : 0.02]], 0.05, [1, 0, 0], 0xe08a1e);
  },
  // Dwa pulpity do nut i skrzynka po oświetleniu.
  pulpity(q, d, p, m) {
    const D = new Druk(); for (const [u, v, a] of [[-0.3, 0, -0.35], [0.28, 0.08, 0.3]]) { m.as = 'lakier'; for (let i = 0; i < 3; i++) { const t = a + (i * Math.PI * 2) / 3; tuba(m, [[u, 0.16, v, 0.009], [u + Math.cos(t) * 0.24, 0.012, v + Math.sin(t) * 0.24, 0.009]], 6, CZERN); } tuba(m, [[u, 0.1, v, 0.012], [u, 0.72, v, 0.012], [u, 0.72, v, 0.009], [u, 0.98, v, 0.009]], 8, 0x33373b); m.as = 'plastik'; tuba(m, [[u, 0.7, v, 0.019], [u, 0.75, v, 0.019]], 8, CZERN, { kap: CZERN });
      const C = Math.cos(a), S = Math.sin(a), F = rama([u, 1, v], [C, 0, S], [S * 0.34, 0.94, -C * 0.34]); m.as = 'lakier'; m.face([F(-0.24, -0.16, 0), F(0.24, -0.16, 0), F(0.24, 0.17, 0), F(-0.24, 0.17, 0)], 0x232527, F.n); m.face([F(-0.24, -0.16, -0.004), F(0.24, -0.16, -0.004), F(0.24, 0.17, -0.004), F(-0.24, 0.17, -0.004)], 0x232527, F.n.map((x) => -x)); m.bar(F(-0.24, -0.16, 0.03), F(0.24, -0.16, 0.03), 0.012, 0x33373b); for (const s of [-1, 1]) D.na(q, F, s * 0.1, 0.01, 0.19, 0.26, Math.PI, POLE.nuty, 0.006 + s * 0.001); }
    return [D.siatka('nuty', 60)];
  },
  // Taboret pianisty: pikowane siedzisko, toczone nogi.
  taboret(q, d, p, m) { m.as = 'skora'; faz(m, -0.17, 0.17, -0.29, 0.29, 0.42, 0.5, 0x2a2325, { r: 0.022, spod: true }); m.as = 'stal'; for (const u of [-0.08, 0.08]) for (const v of [-0.18, 0, 0.18]) tuba(m, [[u, 0.5, v, 0.009], [u, 0.502, v, 0]], 7, MOSIADZ); m.as = 'lakier'; faz(m, -0.16, 0.16, -0.28, 0.28, 0.36, 0.42, HEBAN, { r: 0.004, spod: true }); for (const u of [-0.13, 0.13]) for (const v of [-0.24, 0.24]) m.lathe(u, v, [[0.012, 0], [0.018, 0.03], [0.013, 0.06], [0.024, 0.22], [0.016, 0.29], [0.024, 0.32], [0.024, 0.36]], 8, HEBAN); for (const s of [-1, 1]) { m.as = 'plastik'; tuba(m, [[0, 0.4, s * 0.28, 0.012], [0, 0.4, s * 0.31, 0.012], [0, 0.4, s * 0.31, 0.03], [0, 0.4, s * 0.33, 0.03]], 10, HEBAN, { kap: [null, HEBAN] }); } },
  potykaczFortepian: plakat('fortepian', [0.42, 0.26, 0.18]),
};
