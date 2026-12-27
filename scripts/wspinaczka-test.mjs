// Tester wspinania: z każdego miejsca w pułapce da się wyjść, ruch kończy się na wolnym miejscu, a przez ściany budynków nie da się przejść.
import { readFile } from 'node:fs/promises';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { Mover } from '../src/player/movement.js';
import { Wspinaczka, szukaj, wPulapce } from '../src/player/wspinaczka.js';
import { SPOTY, osie } from '../src/landmarks/spoty.js';

const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), W = CollisionWorld.fromCity(city), DT = 1 / 60; let zle = 0;
const wynik = (ok, t) => { if (!ok) zle++; console.log(`${ok ? 'OK  ' : 'BŁĄD'} ${t}`); };
for (const p of city.pulapki) {
  const s = SPOTY.find((q) => q.id === p.id), { w } = osie(s), [u0, u1, v0, v1] = p.o; let miejsc = 0, bez = 0, kolizje = 0, wSrodku = 0, czas = 0, max = 0, skok = 0; const gdzie = [];
  for (let u = u0 + 0.2; u < u1; u += 0.35) for (let v = v0 + 0.2; v < v1; v += 0.35) {
    const [x, z] = w(u, v), y = W.floor(x, z, 0); if (y > 0.35 || W.hits(x, z, y, 0.3, 1.7)) continue; miejsc++;
    const m = new Mover(W), g = new Wspinaczka(W, city.pulapki); Object.assign(m, { x, z, y }); let yaw = (miejsc * 0.7) % 6.28; if (!g.start(m, yaw)) { bez++; gdzie.push([u.toFixed(1), v.toFixed(1)].join(' ')); continue; }
    let t = 0; while (g.trwa && t < 8) { const a = [m.x, m.y, m.z]; yaw = g.krok(DT, m, yaw); t += DT; skok = Math.max(skok, Math.hypot(m.x - a[0], m.y - a[1], m.z - a[2]) / DT); } czas += t; max = Math.max(max, t);
    if (wPulapce(city.pulapki, m.x, m.z, m.y)) wSrodku++; if (W.hits(m.x, m.z, m.y, 0.3, 1.7, 0.02)) kolizje++; for (let i = 0; i < 30; i++) m.update({ fwd: 0, side: 0 }, DT); if (!Number.isFinite(m.x + m.y + m.z) || Math.abs(m.y - W.floor(m.x, m.z, m.y)) > 0.05) kolizje++;
  }
  wynik(miejsc > 10 && !bez && !kolizje && !wSrodku && skok < 9, `${p.id}: ${miejsc} miejsc, bez wyjścia ${bez}, zderzeń ${kolizje}, nadal w środku ${wSrodku}, średnio ${(czas / Math.max(1, miejsc - bez)).toFixed(1)} s, najdłużej ${max.toFixed(1)} s, najszybszy ruch ${skok.toFixed(1)} m/s${gdzie.length ? ` | ${gdzie.slice(0, 8).join('; ')}` : ''}`);
}
// Losowe miejsca w mieście: co i dokąd przepuszcza zwykłe wspinanie przed siebie.
let ziarno = 5; const los = () => (ziarno = (ziarno * 16807) % 2147483647) / 2147483647, B = city.bounds; let prob = 0, wejsc = 0, zlych = 0; const sciana = new Set();
for (const t of Object.values(city.tiles)) for (const b of t.buildings.filter((_, i) => i % 2 === 0)) { const r = b.rings?.[0] ?? b.r?.[0]; if (!r || r.length < 6) continue; const n = r.length / 2, i = Math.floor(los() * n), j = (i + 1) % n, P = (k) => [r[2 * k] / 100, r[2 * k + 1] / 100], [a, c] = [P(i), P(j)], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 1.5) continue; const nx = (c[1] - a[1]) / L, nz = -(c[0] - a[0]) / L, x = (a[0] + c[0]) / 2 + nx * 0.55, z = (a[1] + c[1]) / 2 + nz * 0.55; if (x < B.minX + 3 || x > B.maxX - 3 || z < B.minZ + 3 || z > B.maxZ - 3) continue; const y = W.floor(x, z, 0); if (Math.abs(y) > 0.3 || W.hits(x, z, y, 0.3, 1.7)) continue; prob++;
  const q = szukaj(W, x, z, y, Math.atan2(nx, nz)); if (!q) continue; wejsc++; if (q.h > 1.5 || W.hits(q.x, q.z, q.y, 0.3, 1.7, 0.05)) { zlych++; sciana.add(b.id ?? b.g); } }
wynik(prob > 100 && !zlych, `ściany budynków: ${prob} prób, niskich miejsc do przejścia ${wejsc}, przejść przez ścianę ${zlych} ${[...sciana].slice(0, 5).join(' ')}`);
process.exit(zle ? 1 : 0);
