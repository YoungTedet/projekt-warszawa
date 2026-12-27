// Wejście do windy z ulicy: ościeżnica, dwa skrzydła, próg, wyświetlacz, kaseta wezwań i tablica. Lico ściany na z = 0, przód w +z, podłoga na y = 0.
// Wspólne dla wind przy Patelni i wind stacji Świętokrzyska; nadruki w druk-miasta.js.
import { klocek, deska, krazek, rura, M, X, Y } from './druk-miasta.js';

const wycinek = ([x, y, , h], u, w) => [x + u, y, w, h];
const DRZWI = [420, 1644, 300, 390];

// w: połowa szerokości otworu, h: wysokość otworu, bok: po której stronie kaseta (±1), odstep: jej odległość od otworu, tablica: wysokość środka tablicy „winda” (0 = bez niej).
export function wejscieWindy(G, d, { w = 0.55, h = 2.15, bok = 1, odstep = 0.24, tablica = 0, skrzydla = true, rama = true } = {}) {
  if (rama) { for (const s of [-1, 1]) G.push(klocek(0.07, h + 0.02, 0.06, s * (w + 0.035), (h + 0.02) / 2, 0.022, M.jasna, 0.008, 2)); G.push(klocek(2 * w + 0.14, 0.2, 0.07, 0, h + 0.1, 0.026, M.jasna, 0.01, 2)); }
  if (skrzydla) {
    G.push(deska(2 * w, h, 0.006, 0, h / 2, 0.002, M.szpara));
    for (const s of [-1, 1]) { const x = s * (w / 2 + 0.002), b = w - 0.008; G.push(klocek(b, h - 0.03, 0.02, x, h / 2 + 0.005, 0.014, M.stal, 0.004, 1)); d.add([x, h / 2 + 0.005, 0.0245], X, Y, b, h - 0.04, wycinek(DRZWI, s < 0 ? 10 : 150, 135)); G.push(klocek(0.012, h - 0.05, 0.012, s * 0.012, h / 2, 0.024, M.guma, 0.004, 1)); }
  }
  // Ryflowany próg i wyświetlacz nad drzwiami.
  G.push(klocek(2 * w + 0.1, 0.014, 0.17, 0, 0.012, 0.07, M.jasna, 0.004, 1)); for (let i = 0; i < 4; i++) G.push(deska(2 * w, 0.003, 0.012, 0, 0.0205, 0.02 + i * 0.032, M.szpara));
  G.push(klocek(0.26, 0.13, 0.016, 0, h + 0.1, 0.066, M.szklo, 0.006, 1)); d.add([0, h + 0.1, 0.0745], X, Y, 0.22, 0.11, 'pietro', 0.9);
  // Kaseta wezwań na czterech wkrętach.
  const k = bok * (w + odstep); G.push(klocek(0.13, 0.29, 0.022, k, 1.12, 0.011, M.jasna, 0.006, 2)); d.add([k, 1.12, 0.0225], X, Y, 0.112, 0.262, 'kaseta', 0.12); for (const s of [-1, 1]) for (const t of [-1, 1]) G.push(krazek(0.005, 0.004, k + s * 0.057, 1.12 + t * 0.137, 0.022, M.stal, 'z', 6));
  if (tablica) { G.push(klocek(0.94, 0.34, 0.018, 0, tablica, 0.012, M.ciemny, 0.006, 1)); d.add([0, tablica, 0.0215], X, Y, 0.92, 0.316, 'winda', 0.22); for (const s of [-1, 1]) G.push(krazek(0.008, 0.005, s * 0.44, tablica + 0.145, 0.021, M.jasna, 'z', 6)); }
}

// Wnętrze kabiny za szkłem: podłoga, boki z blachy z poręczami, sufit z lampą i kaseta. Szerokość a (x), głębokość b (z), środek w (0, 0).
export function kabina(G, d, a, b, h = 2.25) {
  G.push(klocek(a, 0.08, b, 0, 0.04, 0, M.ciemny, 0.01, 1), klocek(a, 0.09, b, 0, h, 0, M.ocynk, 0.015, 1), deska(a - 0.16, 0.004, b - 0.16, 0, 0.082, 0, M.guma)); d.add([0, h - 0.046, 0], X, [0, 0, 1], a * 0.55, b * 0.4, [1800, 1700, 20, 20], 1.5);
  for (const s of [-1, 1]) { const x = s * (a / 2 - 0.02); G.push(klocek(0.03, 0.98, b - 0.04, x, 0.57, 0, M.stal, 0.006, 1), rura([[x - s * 0.02, 0.92, -b / 2 + 0.12], [x - s * 0.08, 0.92, -b / 2 + 0.16], [x - s * 0.08, 0.92, b / 2 - 0.16], [x - s * 0.02, 0.92, b / 2 - 0.12]], 0.018, M.jasna, 0.04, 8)); for (const z of [-1, 1]) G.push(klocek(0.05, h - 0.1, 0.05, x, h / 2, z * (b / 2 - 0.03), M.stal, 0.008, 1)); d.add([x - s * 0.0155, 0.55, 0], [0, 0, s], Y, b - 0.1, 0.92, 'rysy'); }
  const x = a / 2 - 0.045; G.push(klocek(0.03, 0.5, 0.22, x, 1.3, 0, M.jasna, 0.006, 1)); d.add([x - 0.0155, 1.36, 0], [0, 0, 1], Y, 0.15, 0.3, 'kaseta', 0.3); d.add([x - 0.0155, 1.12, 0], [0, 0, 1], Y, 0.18, 0.1, 'udzwig');
}
