// Prążkowana ścieżka prowadząca dla niewidomych na wschodnim chodniku Marszałkowskiej, od Królewskiej do Domów Centrum (docs/referencje-filmy.md).
// Przebieg podany jako odległość od osi jezdni: [z, o]; punkty pośrednie są na prostej. Bez DOM i three.js.
const OS = (z) => 173 + (z + 401) * 0.385;
export const naMarszalkowskiej = (x, z) => z > -575 && z < 60 && Math.abs(x - OS(z)) < 42; // tu pola przed przejściami są jasne, nie żółte
const LINIE = [[[-545, 19.6], [-428, 18.4]], [[-358, 18.4], [-314, 17.6], [-204, 16.6]], [[-196, 15.4], [-110, 14], [-96, 13.6]]];
export const SZER = 0.6, KROK = 1.2, ZEBRO = { odstep: 0.075, gora: 0.034, dol: 0.050, h: 0.010 }; // żebra w metrach, wspólne dla modelu i wzoru w surface.js
// Odcinki [x, z, kąt, długość] tam, gdzie wolno(x, z) zwraca true; samotne kawałki krótsze niż 3 kroki odpadają.
export function sciezka(wolno) {
  const out = [];
  for (const L of LINIE) {
    let run = []; const koniec = () => { if (run.length > 2) out.push(...run); run = []; };
    for (let i = 1; i < L.length; i++) {
      const [z0, o0] = L[i - 1], [z1, o1] = L[i], x0 = OS(z0) + o0, x1 = OS(z1) + o1, d = Math.hypot(x1 - x0, z1 - z0), n = Math.round(d / KROK), a = Math.atan2(z1 - z0, x1 - x0);
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; if (wolno(x, z)) run.push([x, z, a, d / n]); else koniec(); }
    }
    koniec();
  }
  return out;
}
