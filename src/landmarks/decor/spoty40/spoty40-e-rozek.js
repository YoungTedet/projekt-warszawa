// Wielki rożek (19): trzymetrowy wafel na boku, odłamany czub lodów, lada na plecach, potykacze. Wymiary: ../../spoty40/e.js. Małe rożki to model `rozek`.
import { ROZEK } from '../../spoty40/e.js';
import { los, tuba, faz, rama, sruba } from './spoty40-a-narzedzia.js';
import { katownik } from './spoty40-d-narzedzia.js';
import { Druk, POLE } from './spoty40-e-druk.js';
import { plakat, kaluza, GORA, CZERN, RDZA } from './spoty40-e-narzedzia.js';

const { wafel: W, lada: L } = ROZEK, PI = Math.PI, ROZ = 0xf08fb0, POSYPKA = [0xf2c230, 0x4aa3c7, 0x6fb04a, 0xffffff, 0xd1472f];
export const ROZEK_RYSUNKI = {
  // Stożek obłożony kratką wafla; szeroki koniec otwarty, w środku stelaż po reklamie, czubek na skrzynce po mleku.
  wielkiWafel(q, d, p, m) {
    const D = new Druk(), N = 18, K = 5, os = (t) => [-W.u + t * 2 * W.u, W.h0 - W.r0 + (W.h1 - W.r1 - W.h0 + W.r0) * t], r = (t) => W.r0 + (W.r1 - W.r0) * t, pt = (t, a, k = 0) => { const [u, y] = os(t), R = r(t) + k; return [u, y + Math.sin(a) * R, Math.cos(a) * R]; };
    for (let j = 0; j < K; j++) for (let i = 0; i < N; i++) { const a = (i / N) * 2 * PI, b = ((i + 1) / N) * 2 * PI, t0 = j / K, t1 = (j + 1) / K, c = (a + b) / 2; D.daj(q, [pt(t0, a), pt(t1, a), pt(t1, b), pt(t0, b)], [0.08, Math.sin(c), Math.cos(c)], POLE.wafel, [j / K, (i % 9) / 9, (j + 1) / K, ((i % 9) + 1) / 9]); }
    m.as = 'plastik'; const brzeg = (t, k, w, c) => { const P = []; for (let i = 0; i <= 28; i++) P.push([...pt(t, (i / 28) * 2 * PI, k), w]); tuba(m, P, 6, c); }; brzeg(0, -0.004, 0.022, 0xc9843e); brzeg(0.12, 0.002, 0.012, 0xc9843e); const [u0, y0] = os(0), F = rama([u0 + 0.14, y0, 0], [0, 0, 1], [0, 1, 0]); m.face(Array.from({ length: 20 }, (_, i) => F(Math.cos((i / 20) * 2 * PI) * r(0.045), Math.sin((i / 20) * 2 * PI) * r(0.045))), 0xb06a86, [-1, 0, 0]);
    for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * PI, b = ((i + 1) / 20) * 2 * PI, c = (a + b) / 2; m.face([pt(0, a, -0.02), pt(0, b, -0.02), pt(0.05, b, -0.02), pt(0.05, a, -0.02)], 0xa8642c, [0, -Math.sin(c), -Math.cos(c)]); } m.as = 'rdza'; tuba(m, [[u0 + 0.14, y0, 0, 0.035], [u0 - 0.07, y0 + 0.02, 0.03, 0.035]], 9, RDZA, { kap: [null, 0x1a1512] }); for (const a of [0.5, 2.6, 4.7]) tuba(m, [[u0 + 0.14, y0 + Math.sin(a) * 0.17, Math.cos(a) * 0.17, 0.011], [u0 + 0.02, y0 + Math.sin(a) * 0.2, Math.cos(a) * 0.2, 0.011]], 6, RDZA, { kap: RDZA });
    const [u1, y1] = os(1); m.as = 'plastik'; tuba(m, [[u1 - 0.01, y1, 0, W.r1 + 0.004], [u1 + 0.05, y1 + 0.001, 0, W.r1 * 0.7], [u1 + 0.08, y1, 0, 0]], 14, 0xc9843e, { kula: true }); m.as = 'stal'; m.face([pt(0.02, PI / 2 + 0.05, 0.002), pt(0.98, PI / 2 + 0.16, 0.002), pt(0.98, PI / 2 - 0.16, 0.002), pt(0.02, PI / 2 - 0.05, 0.002)], 0xd9b98a, GORA);
    const s0 = 1.12, s1 = 1.5, g = 0.315; m.as = 'plastik'; for (const y of [0, 0.13, 0.25]) for (const s of [-1, 1]) { m.box(s0, s1, s * 0.16 - 0.012, s * 0.16 + 0.012, y, y + 0.065, 0x2f7f9b); m.box((s > 0 ? s1 : s0) - 0.012, (s > 0 ? s1 : s0) + 0.012, -0.172, 0.172, y, y + 0.065, 0x2f7f9b); } for (const u of [s0, s1]) for (const v of [-0.16, 0.16]) m.box(u - 0.02, u + 0.02, v - 0.02, v + 0.02, 0, g, 0x276b84); d.box(q, s0, s1, -0.15, 0.15, g - 0.02, g, [1.05, 0.94, 0.78], 7);
    d.box(q, -1.1, -1.02, 0.18, 0.4, 0, 0.09, [0.9, 0.8, 0.66], 8); d.box(q, -1.1, -1.02, -0.4, -0.18, 0, 0.09, [0.9, 0.8, 0.66], 9); return [D.siatka('wafel')];
  },
  // Czub lodów włoskich: zwężająca się spirala leżąca na boku, okruchy, kleks i posypka.
  spadnieteLody(q, d, p, m) {
    const P = [], n = 62; for (let i = 0; i <= n; i++) { const t = i / n, a = t * 2 * PI * 3.4 + 0.6, R = 0.235 * (1 - t) ** 0.75, r = 0.15 * (1 - t) ** 0.6 + 0.012, y = 0.395 - 0.2 * t; P.push([0.2 - t * 0.82, y + Math.sin(a) * R, Math.cos(a) * R, r]); } m.as = 'plastik'; tuba(m, P, 12, ROZ, { kap: 0xb06a86, kula: true }); const F = rama([0.24, 0.37, 0], [0, 0, 1], [0, 1, 0]); m.face(Array.from({ length: 18 }, (_, i) => F(Math.cos((i / 18) * 2 * PI) * 0.3, Math.sin((i / 18) * 2 * PI) * 0.3)), 0xb06a86, [1, 0, 0]); tuba(m, [[0.05, 0.37, 0, 0.3], [0.24, 0.37, 0, 0.3]], 18, ROZ);
    m.as = 'rdza'; tuba(m, [[0.23, 0.37, 0, 0.035], [0.36, 0.35, 0.03, 0.035]], 9, RDZA, { kap: [null, 0x1a1512] }); m.as = 'lakier'; kaluza(m, 0.05, 0.12, 0.5, 0xf7b9cd, 1, 0.004); kaluza(m, -0.5, -0.02, 0.27, 0xf2a3bd, 2.4, 0.0052);
    m.as = 'plastik'; for (let i = 0; i < 26; i++) { const u = -0.7 + los(i) * 1.5, v = -0.45 + los(i + 40) * 1.1, a = los(i + 80) * PI, l = 0.035; tuba(m, [[u - Math.cos(a) * l, 0.012, v - Math.sin(a) * l, 0.01], [u + Math.cos(a) * l, 0.012, v + Math.sin(a) * l, 0.01]], 5, POSYPKA[i % 5], { kap: POSYPKA[i % 5] }); }
    for (let i = 0; i < 7; i++) { const u = 0.45 + los(i + 7) * 0.6, v = -0.1 + los(i + 17) * 0.6, a = los(i) * 6, s = 0.05 + 0.05 * los(i + 3); m.face([0, 2.3, 4].map((k) => [u + Math.cos(a + k) * s, 0.006 + 0.03 * los(k + i), v + Math.sin(a + k) * s]), i % 2 ? ROZ : 0xc9843e, GORA); }
  },
  // Lada przewrócona na plecy: front w paski patrzy w niebo, marmurowy blat jest od strony +v, cokół z nóżkami od −v.
  ladaLodziarni(q, d, p, m) {
    const D = new Druk(), h = L.h, U = L.u, V = L.v; m.as = 'lakier'; faz(m, -U + 0.03, U - 0.03, -V + 0.05, V - 0.05, 0.012, h - 0.004, 0xf3ead8, { r: 0.006 }); D.daj(q, [[U - 0.06, h - 0.0025, 0.14], [-U + 0.06, h - 0.0025, 0.14], [-U + 0.06, h - 0.0025, -0.15], [U - 0.06, h - 0.0025, -0.15]], GORA, POLE.lody);
    m.as = 'granit'; faz(m, -U, U, V - 0.05, V, 0, h, 0xd9d6d0, { r: 0.008 }); m.as = 'lakier'; faz(m, -U + 0.02, U - 0.02, -V, -V + 0.05, 0.03, h - 0.03, 0x7a2b46, { r: 0.005, spod: true }); m.as = 'stal'; for (const u of [-1.4, -0.5, 0.5, 1.4]) for (const y of [0.1, 0.34]) tuba(m, [[u, y, -V + 0.005, 0.012], [u, y, -V - 0.05, 0.012], [u, y, -V - 0.05, 0.028], [u, y, -V - 0.065, 0.028]], 9, 0xaab0b3, { kap: [null, CZERN] });
    katownik(m, -U + 0.02, U - 0.02, -V, -1, h, 0xb0b6b8, 0.04); m.as = 'lakier'; m.box(-U + 0.02, U - 0.02, -V + 0.04, -V + 0.052, h - 0.03, h - 0.001, 0xd9527c); katownik(m, -U, U, V, 1, h + 0.0005, 0xc6cbcd, 0.018);
    for (const s of [-1, 1]) { m.as = 'drewno'; m.face([[s * (U - 0.029), 0.04, -V + 0.06], [s * (U - 0.029), 0.04, V - 0.06], [s * (U - 0.029), h - 0.03, V - 0.06], [s * (U - 0.029), h - 0.03, -V + 0.06]], 0xb98a5a, [s, 0, 0]); m.as = 'stal'; for (const y of [0.12, 0.34]) sruba(m, [s * (U - 0.028), y, 0], [s, 0, 0], 0.011, 0x9ba2a5); }
    m.as = 'lakier'; tuba(m, [[-0.9, 0.23, V + 0.002, 0.075], [-0.9, 0.23, V + 0.012, 0.075]], 14, 0x232527, { kap: [null, 0x101112] }); m.as = 'stal'; tuba(m, [[-0.55, 0.23, V, 0.016], [-0.55, 0.23, V + 0.12, 0.016], [-0.55, 0.3, V + 0.15, 0.013], [-0.55, 0.36, V + 0.13, 0.011]], 8, 0xc6cbcd, { kula: true, kap: 0x8d9396 }); return [D.siatka('lada', 160)];
  },
  // Stojak na małe rożki reklamowe: stalowa podstawa, dwie obręcze i trzy nóżki.
  stojakRozka(q, d, p, m) { m.as = 'lakier'; const ob = (y, r, w) => tuba(m, Array.from({ length: 19 }, (_, i) => [Math.cos((i / 18) * 2 * PI) * r, y, Math.sin((i / 18) * 2 * PI) * r, w]), 6, 0xf3ead8); ob(0.012, 0.2, 0.012); ob(0.3, 0.085, 0.009); for (let k = 0; k < 3; k++) { const a = (k * 2 * PI) / 3 + 0.4, C = Math.cos(a), S = Math.sin(a); tuba(m, [[C * 0.2, 0.012, S * 0.2, 0.009], [C * 0.085, 0.3, S * 0.085, 0.009]], 6, 0xf3ead8); tuba(m, [[C * 0.2, 0.014, S * 0.2, 0.008], [0, 0.014, 0, 0.008]], 5, 0xf3ead8); } },
  potykaczLody: plakat('rozek', [0.86, 0.5, 0.58]), potykaczSmaki: plakat('smaki', [0.86, 0.5, 0.58]),
};
