// Dwuskrzydłowe drzwi techniczne: ościeżnica, zawiasy, klamka z zamkiem, samozamykacze, kratka i blachy na dole. Lico ściany na z = 0, przód w +z, podłoga na y = 0.
import { klocek, deska, krazek, rura, M, X, Y } from './druk-miasta.js';

// w: szerokość z ościeżnicą, h: wysokość, O i K: kolor ościeżnicy i skrzydeł, napis i znak: pola nadruku na lewym i prawym skrzydle.
export function dwojeDrzwi(G, d, { w = 1.9, h = 2.45, O, K, napis, znak }) {
  const a = w / 2 - 0.045, g = h - 0.09; for (const s of [-1, 1]) G.push(klocek(0.09, h, 0.09, s * a, h / 2, 0.035, O, 0.012, 1)); G.push(klocek(w, 0.09, 0.09, 0, h - 0.045, 0.035, O, 0.012, 1), klocek(w, 0.025, 0.14, 0, 0.0125, 0.05, M.ocynk, 0.006, 1));
  const l = a - 0.05; for (const s of [-1, 1]) {
    const x = (s * l) / 2 + s * 0.002; G.push(klocek(l - 0.008, g - 0.04, 0.035, x, g / 2 + 0.015, 0.045, K, 0.008, 1), klocek(l - 0.07, 0.24, 0.006, x, 0.17, 0.065, M.stal, 0.002, 1));
    for (const y of [0.3, 1.15, g - 0.25]) G.push(rura([[s * (l + 0.012), y - 0.065, 0.075], [s * (l + 0.012), y + 0.065, 0.075]], 0.015, M.stal, 0, 10)); for (const q of [-1, 1]) for (const y of [0.09, 0.25]) G.push(krazek(0.008, 0.004, x + q * (l / 2 - 0.06), y, 0.068, M.jasna, 'z', 6));
    G.push(klocek(0.24, 0.06, 0.05, x + s * (l / 2 - 0.2), g - 0.09, 0.085, M.ciemny, 0.012, 1), rura([[x + s * (l / 2 - 0.2), g - 0.055, 0.1], [x - s * 0.08, g - 0.05, 0.2], [x + s * 0.02, g + 0.02, 0.08]], 0.009, M.ciemny, 0.02, 6));
  }
  G.push(klocek(0.05, g - 0.06, 0.012, 0, g / 2 + 0.015, 0.067, O, 0.004, 1)); // listwa przymykowa
  const k = 0.09; G.push(klocek(0.05, 0.24, 0.012, k, 1.08, 0.068, M.stal, 0.005, 1), rura([[k, 1.13, 0.07], [k, 1.13, 0.125], [k + 0.13, 1.13, 0.125]], 0.011, M.jasna, 0.02, 10), krazek(0.015, 0.012, k, 1.03, 0.073, M.jasna, 'z', 12), deska(0.004, 0.012, 0.002, k, 1.03, 0.0855, M.szpara));
  const x = l / 2; G.push(klocek(0.52, 0.36, 0.012, x, 0.58, 0.066, O, 0.004, 1)); for (let i = 0; i < 8; i++) G.push(deska(0.46, 0.018, 0.012, x, 0.44 + i * 0.04, 0.073, K)); // kratka wentylacyjna
  if (napis) d.add([-x, 1.62, 0.0636], X, Y, 0.62, 0.143, napis); if (znak) d.add([x, 1.62, 0.0636], X, Y, 0.5, 0.156, znak); for (const s of [-1, 1]) d.add([s * x, 0.62, 0.0637], X, Y, l - 0.06, 0.7, 'brud'); d.add([x, 1.12, 0.0638], X, Y, l - 0.1, 0.24, 'rysy');
}
