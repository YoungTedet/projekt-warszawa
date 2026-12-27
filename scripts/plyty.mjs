// Wybiera miejsca na stosy drewnianych płyt (src/data/plyty.js): równy chodnik tuż przy trawie, bez mebli, jezdni, przejść i lamp. Wypisuje gotową tabelę.
import { readFile } from 'node:fs/promises';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { Places } from '../src/audio-places.js';
const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), w = CollisionWorld.fromCity(city), P = new Places(city);
// Okolice, w których szukamy (x, z, promień) i ile płyt na stosie; pierwsza to park przed Pałacem, bo tam są najszersze trawniki.
const OKOLICE = [[-60, -230, 60, 5], [40, -300, 60, 4], [277, 17, 30, 5], [120, -90, 60, 4], [190, -200, 50, 4], [-150, 120, 60, 4], [60, 120, 50, 4], [-230, -60, 70, 4], [330, 205, 45, 3], [-90, 262, 60, 4], [430, -120, 60, 3], [-300, 200, 70, 3]];
const wolne = (x, z, a) => { const c = Math.cos(a), s = Math.sin(a); for (let u = -1.5; u <= 1.5; u += 0.3) for (let v = -0.9; v <= 0.9; v += 0.3) { const X = x + u * c - v * s, Z = z + u * s + v * c; if (w.hits(X, Z, 0, 0.12, 2, 0, 0.02) || w.floor(X, Z, 0.05, 0.1) !== 0 || !['kostka', 'chodnik', 'plyty'].includes(P.at(X, Z))) return false; } return true; };
const lampy = Object.values(city.tiles).flatMap((t) => [...(t.lamps ?? []), ...(t.parkLamps ?? [])].reduce((o, v, i, l) => (i % 3 === 0 ? [...o, [v / 100, l[i + 1] / 100]] : o), [])), drzewa = Object.values(city.tiles).flatMap((t) => (t.trees ?? []).reduce((o, v, i, l) => (i % 2 ? o : [...o, [v / 100, l[i + 1] / 100]]), []));
const out = []; let k = 7; const los = () => (k = (k * 16807) % 2147483647) / 2147483647;
for (const [cx, cz, R, n] of OKOLICE) {
  let best = null; for (let i = 0; i < 4000; i++) {
    const d = R * Math.sqrt(los()), f = los() * 6.283, x = cx + Math.cos(f) * d, z = cz + Math.sin(f) * d, a = (Math.floor(los() * 12) * Math.PI) / 12; if (out.some((q) => Math.hypot(q[0] - x, q[1] - z) < 45) || !wolne(x, z, a)) continue;
    let traw = 0; for (let q = 0; q < 16; q++) for (const r of [1.4, 2.2, 4]) if (P.at(x + Math.cos(q * 0.3927) * r, z + Math.sin(q * 0.3927) * r) === 'trawa') traw += r < 2 ? 1.6 : 1; if (traw < 9 || lampy.some((q) => Math.hypot(q[0] - x, q[1] - z) < 1.6) || drzewa.some((q) => Math.hypot(q[0] - x, q[1] - z) < 1.8)) continue;
    const ocena = Math.min(traw, 22) - d * 0.06; if (!best || ocena > best[0]) best = [ocena, x, z, a]; }
  if (!best) { console.error('brak miejsca', cx, cz); continue; } const [, x, z, a] = best; for (let i = 0; i < n; i++) out.push([+(x + (los() - 0.5) * 0.18).toFixed(2), +(z + (los() - 0.5) * 0.18).toFixed(2), Math.round((a * 180) / Math.PI + (los() - 0.5) * 12)]);
}
console.log(`export const PLYTY = [${out.map((q) => `[${q.join(', ')}]`).join(', ')}];`);
