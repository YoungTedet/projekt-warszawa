// Przedmioty wspólne dla spotów partii c: paleta euro, karton, tablica od strony najazdu, uchwyt, przewód. Osie i materiały jak w spoty40-a-narzedzia.js.
import { los, tuba, faz, krzywa } from './spoty40-a-narzedzia.js';
import { SWIEZE } from './spoty40-a-warsztat.js';

// Barwy mnożą fakturę sklejki, która sama jest rudawa; STARE z partii a wychodzi w grze bardzo ciemno, więc palety i belki mają własne odcienie.
export const SOSNA = [1.2, 1.12, 0.98], SZARA = [0.86, 0.94, 0.98], BRAZ = [0.72, 0.68, 0.6];
export { SWIEZE };
// Paleta euro 1,2 × 0,8 × 0,144 m: q to układ palety (środek w 0, 0).
export function paleta(d, q, nr = 0) {
  const b = (i) => [SOSNA, SZARA, [1.02, 0.98, 0.88]][Math.floor(los(nr * 7 + i) * 3)];
  for (let i = 0; i < 5; i++) { const w = i % 2 ? 0.05 : 0.0725, v = [-0.3275, -0.165, 0, 0.165, 0.3275][i]; d.box(q, -0.6, 0.6, v - w, v + w, 0.122, 0.144, b(i), nr + i); }
  for (const u of [-0.5275, 0, 0.5275]) { d.box(q, u - 0.0725, u + 0.0725, -0.4, 0.4, 0.1, 0.122, b(u * 9 + 6), nr + 9); for (const v of [-0.35, 0, 0.35]) d.box(q, u - 0.0725, u + 0.0725, v - 0.05, v + 0.05, 0.022, 0.1, SZARA, nr + v * 7 + u * 3 + 12); }
  for (const v of [-0.35, 0, 0.35]) d.box(q, -0.6, 0.6, v - 0.05, v + 0.05, 0, 0.022, b(v * 11 + 9), nr + 20 + v);
}
// Stos belek na krzyż w kwadracie o boku L, wysoki dokładnie na H; na wierzchu cieńsza podkładka.
export function stosBelek(d, q, u, v, H, L = 0.62, nr = 0) {
  const g = 0.13, n = Math.floor((H - 0.012) / g), B = [BRAZ, SZARA, [0.92, 0.84, 0.72]]; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const y = i * g, a = s * (L / 2 - 0.12) + 0.03 * (los(nr + i * 5 + s) - 0.5), c = B[Math.floor(los(nr * 3 + i * 7 + s) * 3)]; if (i % 2) d.box(q, u + a - 0.075, u + a + 0.075, v - L / 2, v + L / 2, y, y + g, c, nr + i * 2 + s); else d.box(q, u - L / 2, u + L / 2, v + a - 0.075, v + a + 0.075, y, y + g, c, nr + i * 2 + s + 9); }
  if (H - n * g > 0.012) d.box(q, u - L * 0.36, u + L * 0.36, v - 0.17, v + 0.17, n * g, H, SOSNA, nr + 40);
}
// Karton z taśmą, w układzie m (środek podstawy w 0, 0); etykieta z atlasu na ścianie −v.
export function karton(m, q, D, w, g, h, pole, { barwa = 0xb58c5a, y = 0 } = {}) {
  m.as = 'papier'; faz(m, -w / 2, w / 2, -g / 2, g / 2, y, y + h, barwa, { r: 0.004, top: 0xc49c68 }); m.as = 'plastik'; const t = 0.025, e = 0.0008;
  m.face([[-w / 2 + 0.004, y + h + e, -t], [w / 2 - 0.004, y + h + e, -t], [w / 2 - 0.004, y + h + e, t], [-w / 2 + 0.004, y + h + e, t]], 0xd9c69a, [0, 1, 0]); for (const s of [-1, 1]) m.face([[s * (w / 2 + e), y + h - 0.09, -t], [s * (w / 2 + e), y + h - 0.09, t], [s * (w / 2 + e), y + h - 0.004, t], [s * (w / 2 + e), y + h - 0.004, -t]], 0xd9c69a, [s, 0, 0]);
  if (pole) { const a = Math.min(w * 0.34, 0.12), H = a * 1.45 * (pole[3] / pole[2]); D.przod(q, -w / 2 + 0.03, -w / 2 + 0.03 + a * 1.45, y + h - 0.04 - H, y + h - 0.04, -g / 2 - 0.001, pole); }
}
// Uchwyt z pręta: łuk nad punktami a i b (osie części), wysokość h w kierunku k.
export const uchwyt = (m, a, b, k, h, r, c, n = 6) => tuba(m, krzywa([a, a.map((x, i) => x + k[i] * h), b.map((x, i) => x + k[i] * h), b], 3, r), n, c);
export const przewod = (m, P, r, c, n = 5, gest = 4) => tuba(m, krzywa(P, gest, r), n, c);
