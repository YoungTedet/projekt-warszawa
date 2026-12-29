// Żywopłoty po obu stronach ul. Wojciecha Fangora mają przejścia: 3 m zieleni, 1 m przerwy (życzenie Tadeusza, 29.12.2026). W OSM to jeden ciągły pas.
// Rytm liczy się wzdłuż ulicy od jej zachodniego końca, więc przerwy po obu stronach leżą naprzeciw siebie i da się przejechać na wprost.
// Musi działać przed `settle()`: kolizje, rośliny i rysunek (world/hedge.js) biorą się z tych samych `fences`.
export const FANGORA = { x: 75, z: -182.9, ux: 0.9392, uz: -0.3434, len: 124, krok: 4, zielen: 2.8, start: 0.1, w: [-8, 14] }; // zielen: rdzeń krótszy niż 3 m, bo liście wystają po ok. 10 cm z każdej strony; w: pas w poprzek ulicy, w którym leżą oba żywopłoty

const F = FANGORA, wzdluz = (x, z) => (x - F.x) * F.ux + (z - F.z) * F.uz, wPoprzek = (x, z) => (z - F.z) * F.ux - (x - F.x) * F.uz;
const tutaj = (f) => { if (f.k !== 'h') return false; for (let i = 0; i < f.p.length; i += 2) { const x = f.p[i] / 100, z = f.p[i + 1] / 100, u = wzdluz(x, z), w = wPoprzek(x, z); if (u < -3 || u > F.len + 3 || w < F.w[0] || w > F.w[1]) return false; } return true; };

export function przerwyFangora(city) {
  const T = city.tileSize; let n = 0;
  for (const t of Object.values(city.tiles)) {
    if (!t.fences?.some(tutaj)) continue; const stare = t.fences.filter(tutaj); t.fences = t.fences.filter((f) => !tutaj(f));
    for (const f of stare) {
      const p = []; for (let i = 0; i < f.p.length; i += 2) p.push([f.p[i] / 100, f.p[i + 1] / 100]); if (wzdluz(...p[0]) > wzdluz(...p.at(-1))) p.reverse(); const U = p.map((q) => wzdluz(...q));
      const punkt = (u) => { let i = 1; while (i < p.length - 1 && u > U[i]) i++; const k = Math.max(0, Math.min(1, (u - U[i - 1]) / (U[i] - U[i - 1] || 1))); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k]; };
      for (let k = Math.floor(U[0] / F.krok); k * F.krok < U.at(-1); k++) {
        const a = Math.max(U[0], k * F.krok + F.start), b = Math.min(U.at(-1), k * F.krok + F.start + F.zielen); if (b - a < 0.7) continue;
        const l = [punkt(a), ...p.filter((_, i) => U[i] > a + 0.1 && U[i] < b - 0.1), punkt(b)], m = punkt((a + b) / 2), kafel = city.tiles[`${Math.floor(m[0] / T)},${Math.floor(m[1] / T)}`] ?? t; (kafel.fences ??= []).push({ ...f, p: l.flat().map((v) => Math.round(v * 100)) }); n++;
      }
    }
  }
  return n;
}
