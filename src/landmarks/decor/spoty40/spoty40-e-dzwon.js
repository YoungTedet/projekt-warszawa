// Dzwon (38): dębowa belka do ślizgu, kozły z dzwonem, skrzynia transportowa. Wymiary: ../../spoty40/e.js. Dzwon i jego belka to modele `dzwon` i `dzwon_belka`.
import { DZWON } from '../../spoty40/e.js';
import { los, tuba, faz, sruba, belka, zwis } from './spoty40-a-narzedzia.js';
import { stosBelek } from './spoty40-c-narzedzia.js';
import { katownik, zwoj } from './spoty40-d-narzedzia.js';
import { Druk, POLE } from './spoty40-e-druk.js';
import { plakat, nity, RDZA } from './spoty40-e-narzedzia.js';

const { belka: B, skrzynia: S, dzwon: Z, kozly: N } = DZWON, DAB = [0.78, 0.62, 0.44], KUTE = 0x3a3b3d;
export const DZWON_RYSUNKI = {
  belkaDzwonu(q, d, p, m) {
    const h = B.h, g = 0.2; d.box(q, -B.u, B.u, -B.w, B.w, h - g, h, DAB, 12); m.as = 'zeliwo'; for (const u of [-B.u + 0.06, -0.75, 0.75, B.u - 0.06]) { m.box(u - 0.035, u + 0.035, -B.w - 0.006, B.w + 0.006, h - g - 0.004, h + 0.0015, KUTE); for (const s of [-1, 1]) nity(m, [u, h - 0.05, s * (B.w + 0.006)], [u, h - 0.15, s * (B.w + 0.006)], 2, [0, 0, s], 0.012, 0x55585b); }
    m.as = 'stal'; for (const s of [-1, 1]) m.box(-B.u + 0.1, B.u - 0.1, s * (B.w - 0.012) - 0.012, s * (B.w - 0.012) + 0.012, h - 0.02, h + 0.0008, 0xa4abae); m.as = 'drewno'; for (let i = 0; i < 7; i++) { const u = -1.9 + i * 0.6 + los(i) * 0.2, y = h - 0.05 - los(i + 5) * 0.1; for (const s of [-1, 1]) m.face([[u, y, s * (B.w + 0.0008)], [u + 0.34, y - 0.006, s * (B.w + 0.0008)], [u + 0.34, y - 0.002, s * (B.w + 0.0008)], [u, y + 0.006, s * (B.w + 0.0008)]], 0x2b1d10, [0, 0, s]); }
    for (const u of [-1.55, 0, 1.55]) stosBelek(d, q, u, 0, h - g, 0.5, 9 + u * 3); for (const u of [-1.72, 1.72]) for (const s of [-1, 1]) belka(d, q, [u, h - g, s * 0.1], [u, h - g + 0.07, s * 0.1], 0.06, 0.05, [1.1, 0.98, 0.8], 30 + s);
  },
  // Dwa kozły z krawędziaków pod końcami belki dzwonu, ściągi i zastrzały.
  kozlyDzwonu(q, d, p, m) {
    const k = Z.k, dol = 0.885 * k + Z.y, v0 = 0.015 * k; for (const s of [-1, 1]) { const u = s * N; for (const e of [-1, 1]) belka(d, q, [u, 0.01, v0 + e * 0.32], [u, dol + 0.09, v0 + e * 0.115], 0.09, 0.09, DAB, 40 + s * 3 + e); belka(d, q, [u, dol - 0.05, v0 - 0.2], [u, dol - 0.05, v0 + 0.2], 0.1, 0.09, DAB, 50 + s); belka(d, q, [u + s * 0.05, 0.34, v0 - 0.3], [u + s * 0.05, 0.34, v0 + 0.3], 0.03, 0.12, [1.05, 0.92, 0.72], 54 + s); m.as = 'zeliwo'; for (const e of [-1, 1]) for (const [y, w] of [[0.34, 0.26], [dol - 0.05, 0.13]]) sruba(m, [u + s * 0.066, y, v0 + e * w], [s, 0, 0], 0.012, 0x55585b); m.as = 'stal'; faz(m, u - 0.07, u + 0.07, v0 - 0.4, v0 + 0.4, 0, 0.012, RDZA, { r: 0.004 }); }
    for (const e of [-1, 1]) { belka(d, q, [-N, 0.1, v0 + e * 0.31], [N, 0.1, v0 + e * 0.31], 0.05, 0.09, DAB, 60 + e); } m.as = 'plotno'; tuba(m, zwis([0.05, 0.12, 0.02], [0.42, 0.02, 0.34], 0.04, 6, 0.008), 5, 0xcdb98e); zwoj(m, 0.5, 0.42, 0.13, 0.009, 3, 0xcdb98e, 3);
  },
  // Długa skrzynia po dzwonie: deski, listwy, metalowe narożniki i napisy.
  skrzyniaPoDzwonie(q, d, p, m) {
    const D = new Druk(), h = S.h, U = S.u, V = S.v, C = (i) => [[1.12, 0.98, 0.78], [1.02, 0.9, 0.72], [1.18, 1.04, 0.86]][Math.floor(los(i * 3) * 3)]; for (const u of [-1.2, 0, 1.2]) d.box(q, u - 0.06, u + 0.06, -V + 0.02, V - 0.02, 0, 0.07, [0.86, 0.78, 0.66], 70 + u);
    for (let i = 0; i < 3; i++) { const y = 0.072 + i * 0.108; for (const s of [-1, 1]) d.box(q, -U + 0.02, U - 0.02, Math.min(s * (V - 0.03), s * (V - 0.05)), Math.max(s * (V - 0.03), s * (V - 0.05)), y, y + 0.103, C(i + s + 3), 74 + i + s * 5); for (const s of [-1, 1]) d.box(q, Math.min(s * (U - 0.02), s * (U - 0.04)), Math.max(s * (U - 0.02), s * (U - 0.04)), -V + 0.05, V - 0.05, y, y + 0.103, C(i + s + 9), 84 + i + s * 5); }
    for (const s of [-1, 1]) for (const u of [-U + 0.07, -0.72, 0.72, U - 0.07]) d.box(q, u - 0.05, u + 0.05, Math.min(s * (V - 0.03), s * (V - 0.008)), Math.max(s * (V - 0.03), s * (V - 0.008)), 0.05, h - 0.03, C(u * 7 + 20), 92 + u * 3);
    for (let i = 0; i < 6; i++) { const v = -V + 0.012 + i * ((2 * V - 0.024) / 6); d.box(q, -U + 0.004, U - 0.004, v + 0.003, v + (2 * V - 0.024) / 6 - 0.003, h - 0.03, h - 0.001, C(i + 40), 101 + i); } for (const s of [-1, 1]) katownik(m, -U, U, s * V, s, h, 0x9ba2a5, 0.03); m.as = 'stal'; for (const u of [-1.1, 1.1]) for (let i = 0; i < 6; i++) tuba(m, [[u, h - 0.001, -0.33 + i * 0.13, 0.006], [u, h + 0.0004, -0.33 + i * 0.13, 0]], 6, 0x6d7375);
    for (const s of [-1, 1]) { D.bok(q, -1.05, 0.23, s * (V - 0.0285), s, 0.2, 0.2, POLE.gora); D.bok(q, 0.35 * s, 0.23, s * (V - 0.0285), s, 0.42, 0.13, POLE.kruche); D.bok(q, 1.05, 0.23, s * (V - 0.0285), s, 0.1, 0.11, [POLE.numerki[0] + 80, 976, 40, 44]); } m.as = 'plotno'; for (const s of [-1, 1]) tuba(m, [[s * U, 0.27, -0.13, 0.011], [s * (U + 0.05), 0.2, -0.09, 0.011], [s * (U + 0.05), 0.2, 0.09, 0.011], [s * U, 0.27, 0.13, 0.011]], 6, 0xcdb98e, { kula: true }); return [D.siatka('skrzynia', 60)];
  },
  potykaczDzwon: plakat('dzwon', [0.5, 0.36, 0.22]),
};
