// Wspólne przedmioty partii a: stosy belek, kozły, tablica na słupkach, klucz.
import { los, lin, tuba, faz, rama, pierscien, obrecz, sruba, belka } from './spoty40-a-narzedzia.js';

export const STARE = lin('#b89a78'), SWIEZE = [1.12, 0.98, 0.8], SZARE = lin('#a59c8e');
// Stos belek podpory: warstwy na krzyż do wysokości H, reszta to klin z deski.
export function stos(d, q, u, v, H, L = 1, nr = 0) {
  const g = 0.14, n = Math.floor((H - 0.01) / g); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const y = i * g, o = 0.03 * (los(nr + i * 5 + s) - 0.5), a = s * (L / 2 - 0.14) + o; if (i % 2) d.box(q, u + a - 0.08, u + a + 0.08, v - L / 2, v + L / 2, y, y + g, STARE, nr + i * 2 + s); else d.box(q, u - L / 2, u + L / 2, v + a - 0.08, v + a + 0.08, y, y + g, i ? STARE : SZARE, nr + i * 2 + s + 9); }
  if (H - n * g > 0.012) d.box(q, u - L * 0.3, u + L * 0.3, v - 0.16, v + 0.16, n * g, H, SWIEZE, nr + 40);
}
// Kozioł stolarski: belka w poprzek i cztery rozstawione nogi.
export function koziol(d, q, u, h, w = 0.42, nr = 0) {
  belka(d, q, [u, h - 0.05, -w], [u, h - 0.05, w], 0.075, 0.1, STARE, nr); for (const s of [-1, 1]) for (const e of [-1, 1]) belka(d, q, [u + s * 0.03, h - 0.03, e * (w - 0.12)], [u + s * 0.19, 0.005, e * (w - 0.04)], 0.045, 0.07, SZARE, nr + s + e * 2 + 5);
  for (const e of [-1, 1]) belka(d, q, [u - 0.13, h * 0.42, e * (w - 0.05)], [u + 0.13, h * 0.42, e * (w - 0.05)], 0.02, 0.07, SWIEZE, nr + e + 12);
}
// Tablica na dwóch słupkach, przodem w stronę −v układu q.
export function stojak(m, q, D, w, y0, y1, pole) {
  m.as = 'ocynk'; for (const s of [-1, 1]) { const u = s * (w / 2 - 0.1); tuba(m, [[u, 0.03, 0.03, 0.021], [u, y1 + 0.05, 0.03, 0.021]], 8, 0x9ea5a8, { kap: 0x4d5254 }); faz(m, u - 0.05, u + 0.05, -0.26, 0.3, 0, 0.03, 0x7d8487, { r: 0.006 }); for (const y of [y0 + 0.08, y1 - 0.08]) sruba(m, [u, y, 0.002], [0, 0, -1], 0.007, 0x8d9396); }
  m.as = 'lakier'; faz(m, -w / 2, w / 2, 0.002, 0.012, y0, y1, 0xc9ccce, { r: 0.004, spod: true }); D.przod(m, -w / 2 + 0.008, w / 2 - 0.008, y0 + 0.008, y1 - 0.008, 0.0005, pole);
}

export function stosik(d, q, u, v, H, nr) { const n = Math.max(1, Math.round(H / 0.09)); for (let i = 0; i < n; i++) d.box(q, u - (i % 2 ? 0.07 : 0.15), u + (i % 2 ? 0.07 : 0.15), v - (i % 2 ? 0.13 : 0.06), v + (i % 2 ? 0.13 : 0.06), (i * H) / n, ((i + 1) * H) / n, i % 2 ? STARE : SZARE, nr + i); }
// Klucz oczkowy na ziemi, ok. 45 cm.
export function klucz(m) { m.as = 'stal'; const c = 0xa7adaf, y = 0.014; tuba(m, [[-0.17, y, 0, 0.011], [0.17, y, 0, 0.011]], 8, c); for (const u of [-0.205, 0.205]) { const F = rama([u, 0.002, 0]); pierscien(m, F, 0.021, 0.042, 0.022, c, 14); obrecz(m, F, 0.042, 0, 0.022, c, 14); obrecz(m, F, 0.021, 0, 0.022, 0x6d7375, 14, -1); } }
