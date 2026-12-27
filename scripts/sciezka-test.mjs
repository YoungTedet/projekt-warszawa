// Tester ścieżki prowadzącej dla niewidomych (src/data/sciezka.js): deska czuje ją tak samo jak żółte płyty. Bez przeglądarki.
import { readFile } from 'node:fs/promises';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { Skater, SIMPLE } from '../src/skate/skater.js';
import { Plytki } from '../src/skate/plytki.js';
const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), w = CollisionWorld.fromCity(city), pl = new Plytki(city.tiles), DT = 1 / 60, NIC = { fwd: 0, back: 0, side: 0, crouch: 0 };
let n = 0, zle = 0, strata = 0;
for (const t of Object.values(city.tiles)) for (let i = 0; i < (t.guide?.length ?? 0); i += 12) {
  const x = t.guide[i] / 100, z = t.guide[i + 1] / 100, a = t.guide[i + 2] / 1000, nx = -Math.sin(a), nz = Math.cos(a); let wolne = true;
  for (let d = -5; d <= 4; d += 0.4) if (w.hits(x + nx * d, z + nz * d, 0, 0.5, 1.8)) wolne = false; if (!wolne) continue;
  const ev = [], s = new Skater(w, [], (k, d) => ev.push([k, d])); s.studs = (X, Z, h) => pl.at(X, Z, h); s.help = SIMPLE; s.place(x - nx * 3, z - nz * 3, Math.atan2(-nx, -nz), 0); s.v = 5;
  let drga = 0, v0 = 0, v1 = 0; for (let T = 0; T < 2; T += DT) { const v = s.v; s.update(NIC, DT); if (s.onStuds) { v0 ||= v; v1 = s.v; drga = Math.max(drga, s.drga); } if ((s.x - x) * nx + (s.z - z) * nz > 2.5) break; }
  n++; strata += v0 ? 1 - v1 / v0 : 0; if (drga < 0.3 || ev.some((e) => e[0] === 'bail') || !ev.some((e) => e[0] === 'plytki')) zle++;
}
console.log(`ścieżka: ${n} przejazdów w poprzek przy 5 m/s, źle ${zle}, średnia strata prędkości ${Math.round((100 * strata) / n)}%`);
const bad = n < 20 || zle > n * 0.05; console.log(bad ? 'BŁĄD ścieżka' : 'OK   ścieżka'); process.exit(bad ? 1 : 0);
