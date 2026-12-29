// Żywopłoty po obu stronach ul. Wojciecha Fangora mają przejścia: 3 m zieleni, 1 m przerwy (życzenie Tadeusza, 29.12.2026). W OSM to jeden ciągły pas na trawniku.
// Rytm liczy się wzdłuż ulicy od jej zachodniego końca, więc przerwy po obu stronach leżą naprzeciw siebie i da się przejechać na wprost. `faza` dobrana tak, żeby na środku przerw stało jak najmniej drzew (dwa na 60).
// Trawnik pod żywopłotem dzieli się tak samo: w przerwie zostaje chodnik, bo na trawie deska się wywraca.
// Musi działać przed `settle()`: kolizje, rośliny, obrzeża i rysunek (world/hedge.js) biorą się z tych samych `fences` i `areas`.
export const FANGORA = { x: 75, z: -182.9, ux: 0.9392, uz: -0.3434, len: 124, krok: 4, zielen: 3, lisc: 0.1, faza: 2.75, w: [-3.5, 10] }; // lisc: rdzeń jest krótszy z każdej strony, bo liście wystają; w: pas w poprzek ulicy z oboma żywopłotami i trawnikami

const F = FANGORA, wzdluz = (x, z) => (x - F.x) * F.ux + (z - F.z) * F.uz, wPoprzek = (x, z) => (z - F.z) * F.ux - (x - F.x) * F.uz;
const pary = (r) => { const o = []; for (let i = 0; i < r.length; i += 2) o.push([r[i] / 100, r[i + 1] / 100]); return o; }, cm = (l) => l.flat().map((v) => Math.round(v * 100));
const tutaj = (r) => pary(r).every(([x, z]) => { const u = wzdluz(x, z), w = wPoprzek(x, z); return u > -3 && u < F.len + 3 && w > F.w[0] && w < F.w[1]; });
// Odcinki zieleni między `a` i `b` (metry wzdłuż ulicy), bez resztek krótszych niż 0,7 m.
const odcinki = (a, b, m = 0) => { const o = []; for (let k = Math.floor((a - F.faza) / F.krok); k * F.krok + F.faza < b; k++) { const s = Math.max(a, k * F.krok + F.faza + m), e = Math.min(b, k * F.krok + F.faza + F.zielen - m); if (e - s > 0.7) o.push([s, e]); } return o; };
// Część wielokąta po jednej stronie prostej u = `s`; `znak` 1 zostawia większe u, −1 mniejsze.
const utnij = (p, s, znak) => { const o = []; p.forEach((b, i) => { const a = p.at(i - 1), da = (wzdluz(...a) - s) * znak, db = (wzdluz(...b) - s) * znak; if (da * db < 0) { const k = da / (da - db); o.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); } if (db >= 0) o.push(b); }); return o; };

export function przerwyFangora(city) {
  const T = city.tileSize, kafel = (x, z, t) => city.tiles[`${Math.floor(x / T)},${Math.floor(z / T)}`] ?? t, wynik = { plot: 0, trawa: 0 }, nowe = [];
  for (const t of Object.values(city.tiles)) {
    if (t.fences) t.fences = t.fences.filter((f) => {
      if (f.k !== 'h' || !tutaj(f.p)) return true; const p = pary(f.p); if (wzdluz(...p[0]) > wzdluz(...p.at(-1))) p.reverse(); const U = p.map((q) => wzdluz(...q));
      const punkt = (u) => { let i = 1; while (i < p.length - 1 && u > U[i]) i++; const k = Math.max(0, Math.min(1, (u - U[i - 1]) / (U[i] - U[i - 1] || 1))); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k]; };
      for (const [a, b] of odcinki(U[0], U.at(-1), F.lisc)) { nowe.push([kafel(...punkt((a + b) / 2), t), 'fences', { ...f, p: cm([punkt(a), ...p.filter((_, i) => U[i] > a + 0.1 && U[i] < b - 0.1), punkt(b)]) }]); wynik.plot++; }
      return false;
    });
    t.areas = t.areas.filter((q) => {
      if (q.k !== 'grass' || q.r.length > 1 || !tutaj(q.r[0])) return true; const p = pary(q.r[0]), U = p.map((v) => wzdluz(...v));
      for (const [a, b] of odcinki(Math.min(...U), Math.max(...U))) { const r = utnij(utnij(p, a, 1), b, -1); if (r.length > 2) { nowe.push([kafel(...r[0], t), 'areas', { ...q, r: [cm(r)] }]); wynik.trawa++; } }
      return false;
    });
  }
  for (const [t, pole, q] of nowe) (t[pole] ??= []).push(q); return wynik;
}
