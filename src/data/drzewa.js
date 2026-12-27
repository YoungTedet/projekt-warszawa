// Drzewa ze skanu lotniczego GUGiK (drzewa-skan.js): dosadza te, których nie ma w OSM, i podaje zmierzone wysokości. Tylko centrum.
import { SKAN } from './drzewa-skan.js';
const trojki = (s) => (s ? s.split(' ').map((q) => q.split(',').map(Number)) : []), OCZKO = 4; let wys = null;
export function dosadzDrzewa(city) {
  let n = 0; for (const [x, z] of trojki(SKAN.nowe)) { const t = city.tiles[`${Math.floor(x / city.tileSize)},${Math.floor(z / city.tileSize)}`]; if (!t) continue; t.trees.push(Math.round(x * 100), Math.round(z * 100)); n++; } return n;
}
// Zmierzona wysokość drzewa w tym miejscu (m) albo 0, gdy skan go nie zna.
export function wysokoscDrzewa(x, z) {
  if (!wys) { wys = new Map(); for (const [a, b, h] of [...trojki(SKAN.wys), ...trojki(SKAN.nowe)]) { const k = `${Math.floor(a / OCZKO)},${Math.floor(b / OCZKO)}`; if (!wys.has(k)) wys.set(k, []); wys.get(k).push([a, b, h]); } }
  let d = 0.2, h = 0; const i0 = Math.floor((x - d) / OCZKO), i1 = Math.floor((x + d) / OCZKO), j0 = Math.floor((z - d) / OCZKO), j1 = Math.floor((z + d) / OCZKO);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const [a, b, q] of wys.get(`${i},${j}`) ?? []) { const e = Math.hypot(a - x, b - z); if (e < d) { d = e; h = q; } } return h;
}
