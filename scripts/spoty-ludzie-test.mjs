// Czy piesi obchodzą nowe spoty na deskę: w ilu chwilach ktoś idzie przez środek spotu (obrys przedmiotów zmniejszony o 20 cm). node scripts/spoty-ludzie-test.mjs [id…]
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { Traffic } from '../src/traffic/traffic.js';
import { SPOTY, osie, zakres } from '../src/landmarks/spoty.js';

// Bez listy spotów dzieli pracę na cztery procesy, każdy liczy co czwarty spot.
if (process.argv.length < 3) {
  const N = 4, id = SPOTY.filter((q) => q.nr > 40 && !q.dol).map((q) => q.id), kody = await Promise.all(Array.from({ length: N }, (_, k) => new Promise((ok) => { const l = id.filter((_, i) => i % N === k); if (!l.length) return ok(0); spawn(process.execPath, [new URL(import.meta.url).pathname, ...l], { stdio: 'inherit' }).on('exit', (c) => ok(c ?? 1)); })));
  console.log(kody.some(Boolean) ? 'BŁĄD piesi wchodzą na spoty' : `OK   piesi obchodzą ${id.length} spotów`); process.exit(kody.some(Boolean) ? 1 : 0);
}
const wybrane = process.argv.slice(2), city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), w = CollisionWorld.fromCity(city);
const T = new Traffic(city, { blocked: (x, z, y = 0) => w.hits(x, z, y, 0.18, 1.7), wall: (x, z, r, y = 0) => w.hits(x, z, y + 0.4, r, 1) }), DT = 1 / 30;
let zle = 0;
while (T.prepare(1000)); // chodniki policzone z góry: inaczej na zajętym komputerze ludzie ruszają, zanim znają przeszkody, i wynik zależy od obciążenia
for (const s of SPOTY.filter((q) => (wybrane.length ? wybrane.includes(q.id) : q.nr > 40) && !q.dol)) {
  const { w: naMiasto, l } = osie(s), [u0, u1, v0, v1] = zakres(s), gracz = { x: naMiasto(u0 - 6, 0)[0], z: naMiasto(u0 - 6, 0)[1], y: 0, v: 0 }, wSrodku = new Set(), obok = new Set(); let probki = 0;
  for (let i = 0; i < 90 / DT; i++) { T.update(DT, gracz); if (i < 300) continue; for (const p of T.people) { if (!p.live || p.leap) continue; const [u, v] = l(p.x, p.z); if (Math.abs(u - (u0 + u1) / 2) < (u1 - u0) / 2 + 6 && Math.abs(v - (v0 + v1) / 2) < (v1 - v0) / 2 + 6) obok.add(p.id); if (u > u0 + 0.2 && u < u1 - 0.2 && v > v0 + 0.2 && v < v1 - 0.2) { probki++; wSrodku.add(p.id); } } }
  const ok = wSrodku.size <= Math.max(1, obok.size * 0.05) && probki * DT < 1; /* jedna osoba może ściąć sam narożnik, najwyżej przez sekundę (przy kilku przechodniach 5% to mniej niż jeden człowiek) */ if (!ok) zle++; console.log(`${ok ? 'OK  ' : 'BŁĄD'} ${s.nr} ${s.id}: przeszło obok ${obok.size}, przez środek ${wSrodku.size}, razem ${(probki * DT).toFixed(1)} s`);
}
console.log(zle ? `BŁĄD piesi a spoty: ${zle}` : 'OK   piesi obchodzą spoty'); process.exit(zle ? 1 : 0);
