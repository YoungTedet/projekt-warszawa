// Karuzela w częściach (7): ośmiokątna platforma, maszt w skośne pasy na kozłach, korona daszku. Wymiary: ../../spoty40/e.js. Koniki to model `konik`.
import { KARUZELA } from '../../spoty40/e.js';
import { los, tuba, faz, rama, pierscien, sruba } from './spoty40-a-narzedzia.js';
import { krag } from './spoty40-d-narzedzia.js';
import { stosBelek, kozly } from './spoty40-c-narzedzia.js';
import { plakat, plask, nity, GORA, STAL, MOSIADZ } from './spoty40-e-narzedzia.js';

const { R, h: H, maszt: M, korona: KO } = KARUZELA, PI = Math.PI, A8 = PI / 8, CZERWIEN = 0xb3302a, KREM = 0xeadfc4, FIOLET = 0x5a2d82, ZOLTY = 0xe8b23a;
export const KARUZELA_RYSUNKI = {
  platformaKaruzeli(q, d, p, m) {
    const a = R * Math.cos(A8), T = Math.tan(A8), F = plask(); for (let i = 0; i < 8; i++) {
      const t = i * PI / 4, C = Math.cos(t), S = Math.sin(t), pt = (r, b, y) => [C * r - S * b, y, S * r + C * b], n = [C, 0, S], X = (s) => s * a * T; m.as = 'olejne';
      for (let k = 0; k < 7; k++) { const r0 = 0.3 + (k * (a - 0.335)) / 7 + 0.003, r1 = 0.3 + ((k + 1) * (a - 0.335)) / 7 - 0.003, c = i % 2 ? CZERWIEN : KREM, z = 0.82 + 0.24 * los(i * 7 + k); const kol = [c >> 16, (c >> 8) & 255, c & 255].map((x) => Math.min(255, x * z) | 0); m.face([pt(r0, -r0 * T + 0.004, H - 0.001), pt(r1, -r1 * T + 0.004, H - 0.001), pt(r1, r1 * T - 0.004, H - 0.001), pt(r0, r0 * T - 0.004, H - 0.001)], (kol[0] << 16) | (kol[1] << 8) | kol[2], GORA); }
      m.as = 'stal'; m.face([pt(a - 0.035, -(a - 0.035) * T, H), pt(a, X(-1), H), pt(a, X(1), H), pt(a - 0.035, (a - 0.035) * T, H)], 0xb0b6b8, GORA); m.face([pt(a, X(-1), H - 0.045), pt(a, X(1), H - 0.045), pt(a, X(1), H), pt(a, X(-1), H)], 0x9aa1a4, n); m.face([pt(0.28, 0, H - 0.004), pt(a - 0.03, -(a - 0.03) * T, H - 0.004), pt(a - 0.03, (a - 0.03) * T, H - 0.004)], 0x2a241e, GORA);
      m.as = 'lakier'; const L = 2 * a * T, b0 = X(-1), kw = (u0, u1, y0, y1, w, c) => m.face([pt(a - 0.006 + w, b0 + u0 * L, y0), pt(a - 0.006 + w, b0 + u1 * L, y0), pt(a - 0.006 + w, b0 + u1 * L, y1), pt(a - 0.006 + w, b0 + u0 * L, y1)], c, n); kw(0, 1, 0.05, H - 0.045, 0, ZOLTY); kw(0.03, 0.97, 0.075, H - 0.07, 0.0015, i % 2 ? FIOLET : CZERWIEN); m.face([pt(a - 0.05, X(-0.96), 0.002), pt(a - 0.05, X(0.96), 0.002), pt(a - 0.05, X(0.96), 0.05), pt(a - 0.05, X(-0.96), 0.05)], 0x17181a, n);
      { const o = pt(a - 0.003, 0, (0.05 + H - 0.045) / 2), G = rama(o, [-S, 0, C], [0, 1, 0]), z = G.n[0] * C + G.n[2] * S > 0 ? 1 : -1; for (let k = 0; k < 5; k++) { const b = (k * 2 * PI) / 5 + PI / 2, e = (x, r) => G(Math.cos(x) * r, Math.sin(x) * r, z * 0.002); m.face([e(b, 0.07), e(b + PI / 5, 0.03), G(0, 0, z * 0.002), e(b - PI / 5, 0.03)], ZOLTY, n); } }
      m.as = 'plastik'; for (const s of [-0.7, -0.35, 0.35, 0.7]) { const o = pt(a - 0.004, X(s), (0.05 + H - 0.045) / 2); tuba(m, [[...o, 0.022], [o[0] + C * 0.014, o[1], o[2] + S * 0.014, 0.018], [o[0] + C * 0.022, o[1], o[2] + S * 0.022, 0]], 8, los(i + s) > 0.25 ? 0xfff2cf : 0x6d6658, { kula: true }); }
      m.as = 'stal'; if (i % 2 === 0) { const o = pt(1.15, 0, H - 0.0004), G = rama(o); pierscien(m, G, 0.03, 0.085, 0.0008, 0x9ba2a5, 14); pierscien(m, G, 0, 0.03, 0.0004, 0x0f1011, 10); for (let k = 0; k < 4; k++) { const b = k * PI / 2 + PI / 4; tuba(m, [[o[0] + Math.cos(b) * 0.06, H, o[2] + Math.sin(b) * 0.06, 0.008], [o[0] + Math.cos(b) * 0.06, H + 0.0016, o[2] + Math.sin(b) * 0.06, 0]], 6, 0x6d7375); } } nity(m, pt(a - 0.017, X(-0.85), H), pt(a - 0.017, X(0.85), H), 5, GORA, 0.005, 0x7c8386);
    }
    m.as = 'stal'; pierscien(m, F, 0, 0.3, H - 0.0004, 0x9aa1a4, 24); pierscien(m, F, 0, 0.11, H + 0.0008, 0x3a3d40, 18); for (let k = 0; k < 8; k++) { const b = (k * PI) / 4; tuba(m, [[Math.cos(b) * 0.2, H, Math.sin(b) * 0.2, 0.014], [Math.cos(b) * 0.2, H + 0.003, Math.sin(b) * 0.2, 0]], 6, 0x6d7375); }
  },
  // Maszt: skośne pasy jak na lizaku, mosiężne obręcze, trzy kozły.
  masztKaruzeli(q, d, p, m) {
    const y = M.h - M.r, N = 14, K = 34, at = (i, k) => { const t = (k / N) * 2 * PI + i * 0.32; return [-M.u + (i / K) * 2 * M.u, y + Math.sin(t) * M.r, Math.cos(t) * M.r]; }; m.as = 'lakier'; for (let i = 0; i < K; i++) for (let k = 0; k < N; k++) { const t = ((k + 0.5) / N) * 2 * PI + (i + 0.5) * 0.32; m.face([at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)], k < N / 2 ? CZERWIEN : KREM, [0, Math.sin(t), Math.cos(t)]); } m.as = 'stal'; for (const u of [-M.u, -1.1, 1.1, M.u]) { const e = Math.abs(u) === M.u ? Math.sign(u) : 0; tuba(m, [[u - 0.05 - e * 0.05, y, 0, M.r + 0.0012], [u + 0.05 - e * 0.05, y, 0, M.r + 0.0012]], 14, MOSIADZ, { kap: e ? 0x6d5a24 : MOSIADZ }); }
    m.face([[-M.u, M.h + 0.0014, -0.008], [M.u, M.h + 0.0014, -0.008], [M.u, M.h + 0.0014, 0.008], [-M.u, M.h + 0.0014, 0.008]], 0xc4c9cb, GORA);
    for (const [i, u] of [-1.65, 0, 1.65].entries()) { kozly(d, q, u, y - M.r + 0.002, 0.3, 5 + i * 4); for (const s of [-1, 1]) d.box(q, u - 0.035, u + 0.035, Math.min(s * M.r, s * (M.r + 0.05)), Math.max(s * M.r, s * (M.r + 0.05)), y - M.r, y, [1.12, 0.98, 0.78], 41 + i * 2 + s); }
  },
  // Szczyt daszku zdjęty z karuzeli: pasy płótna, żarówki, złota kula.
  koronaKaruzeli(q, d, p, m) {
    const F = plask(), pasy = (i, k) => (k % 4 < 2 ? CZERWIEN : KREM); stosBelek(d, q, 0, 0, 0.1, 0.7, 3); m.as = 'plotno'; krag(m, F, [[KO, 0.2], [KO, 0.2], [0.4, 0.36], [0.2, 0.56], [0.1, 0.7]], 32, pasy); m.as = 'lakier'; krag(m, F, [[KO - 0.02, 0.1], [KO + 0.015, 0.1], [KO + 0.015, 0.2], [KO - 0.02, 0.21]], 32, FIOLET); m.as = 'plotno';
    for (let i = 0; i < 16; i++) { const t = ((i + 0.5) / 16) * 2 * PI, w = PI / 16, r = KO + 0.018, o = (x, y) => [Math.cos(t + x) * r, y, Math.sin(t + x) * r]; m.face([o(-w, 0.17), o(w, 0.17), o(w * 0.75, 0.09), o(0, 0.055), o(-w * 0.75, 0.09)], i % 2 ? CZERWIEN : KREM, [Math.cos(t), 0, Math.sin(t)]); m.as = 'plastik'; tuba(m, [[...o(w, 0.19), 0.017], [Math.cos(t + w) * (r + 0.025), 0.19, Math.sin(t + w) * (r + 0.025), 0]], 7, 0xfff2cf); m.as = 'plotno'; }
    m.as = 'stal'; m.lathe(0, 0, [[0.11, 0.68], [0.115, 0.72], [0.05, 0.75], [0.035, 0.79], [0.075, 0.82], [0.095, 0.87], [0.075, 0.93], [0.02, 0.965], [0.012, 1.05], [0, 1.06]], 14, MOSIADZ); sruba(m, [0.4, 0.37, 0], [0.55, 0.83, 0], 0.014, STAL); m.as = 'lakier'; faz(m, -0.3, 0.3, -0.03, 0.03, 0.09, 0.12, 0x33373b, { r: 0.004 });
  },
  // Stopa pod żerdzią konika: żeliwny talerz z tuleją i workiem z piaskiem.
  stopaKonika(q, d, p, m) { m.as = 'zeliwo'; krag(m, plask(), [[0.24, 0], [0.24, 0.02], [0.225, 0.032], [0.06, 0.04], [0.045, 0.05], [0.045, 0.13], [0.026, 0.13]], 20, 0x4a4d50); m.as = 'stal'; for (let k = 0; k < 4; k++) { const b = k * PI / 2 + 0.5; tuba(m, [[Math.cos(b) * 0.17, 0.03, Math.sin(b) * 0.17, 0.012], [Math.cos(b) * 0.17, 0.044, Math.sin(b) * 0.17, 0.012]], 6, 0x8d9396, { kap: [null, 0x8d9396] }); } m.as = 'plotno'; tuba(m, [[-0.2, 0.09, 0.02, 0.01], [-0.16, 0.09, 0.02, 0.055], [-0.02, 0.095, 0.11, 0.06], [0.12, 0.09, 0.15, 0.05], [0.16, 0.09, 0.16, 0.008]], 9, 0x8a7a58, { kula: true }); },
  potykaczKaruzela: plakat('karuzela', [0.3, 0.2, 0.38]),
};
