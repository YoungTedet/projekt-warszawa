// Tester ruchu: kilka minut symulacji; szuka zderzeń, zatorów, jazdy na czerwonym i zjeżdżania z jezdni.
import { readFile } from 'node:fs/promises';
import { Traffic, signalState } from '../src/traffic/traffic.js';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), w = CollisionWorld.fromCity(city);
const t0 = performance.now(), T = new Traffic(city, { blocked: (x, z) => w.hits(x, z, 0, 0.15, 1.7) });
console.log(`drogi ${T.roads.length} odcinków, wjazdy ${T.sources.length}, światła ${T.roads.reduce((n, e) => n + e.stops.length, 0)} | tory ${T.rails.length}, wjazdy ${T.railSources.length}, przystanki ${T.rails.reduce((n, e) => n + e.stops.length, 0)} | chodniki ${T.walks.length}`);
const SEC = 240, DT = 1 / 20, over = new Map(), wall = new Map(); let v = 0, n = 0, stopped = 0, red = 0, nan = 0, live = 0, inWall = 0, pn = 0, tv = 0;
for (let i = 0; i < SEC / DT; i++) {
  const before = T.cars.map((c) => [c.edge, c.s]);
  T.update(DT, { x: 230, z: 70, y: 0, v: 0 });
  T.cars.forEach((c, k) => { const [e, s] = before[k]; for (const st of e.stops) if (s < st.s && (c.edge !== e ? c.v > 0 : c.s >= st.s) && signalState(st.ang, T.time) === 2 && signalState(st.ang, T.time - 0.8) === 2) red++; });
  if (i % 20 || i < 200) continue;
  for (const c of T.cars) {
    if (!Number.isFinite(c.fx + c.v)) nan++; v += c.v; n++; if (c.stuck > 40) stopped++;
    const m = [c.fx - Math.cos(c.ang) * c.kind.length / 2, c.fz - Math.sin(c.ang) * c.kind.length / 2];
    if (w.hits(m[0], m[1], 0.4, 0.6, 1)) { const k = `${Math.round(m[0] / 5) * 5},${Math.round(m[1] / 5) * 5}`; wall.set(k, (wall.get(k) || 0) + 1); }
    for (const o of T.cars) if (o.id > c.id && Math.abs(o.fx - c.fx) < 12 && Math.abs(o.fz - c.fz) < 12) { const dx = o.fx - Math.cos(o.ang) * o.kind.length / 2 - m[0], dz = o.fz - Math.sin(o.ang) * o.kind.length / 2 - m[1], u = Math.abs(dx * Math.cos(c.ang) + dz * Math.sin(c.ang)), q = Math.abs(-dx * Math.sin(c.ang) + dz * Math.cos(c.ang)); if (u < (c.kind.length + o.kind.length) / 2 * 0.85 && q < 1.3) { const k = `${Math.round(m[0] / 10) * 10},${Math.round(m[1] / 10) * 10}`; over.set(k, (over.get(k) || 0) + 1); } }
  }
  for (const t of T.trams) tv += t.v / T.trams.length;
  for (const p of T.people) if (p.live) { live++; pn++; if (w.hits(p.x, p.z, 0, 0.05, 1.7)) inWall++; }
}
const top = (m) => [...m].sort((a, b) => b[1] - a[1]).slice(0, 6).map((e) => e.join('×')).join(' '), sum = (m) => [...m.values()].reduce((a, b) => a + b, 0), S = n / T.cars.length;
console.log(`auta: średnio ${(v / n * 3.6).toFixed(0)} km/h, nakładanie ${(100 * sum(over) / n).toFixed(2)}% (${top(over)}), w ścianie ${(100 * sum(wall) / n).toFixed(2)}% (${top(wall)}), długi postój ${(100 * stopped / n).toFixed(1)}%, na czerwonym ${red}, NaN ${nan}`);
console.log(`tramwaje: średnio ${(tv / S * 3.6).toFixed(0)} km/h | piesi: ${(live / S).toFixed(0)} w pobliżu, w ścianach ${(100 * inWall / pn).toFixed(1)}% | ${((performance.now() - t0) / (SEC / DT)).toFixed(2)} ms na krok`);
const bad = nan || sum(over) / n > 0.02 || stopped / n > 0.08 || red > 5; console.log(bad ? 'BŁĄD ruch uliczny' : 'OK   ruch uliczny'); process.exit(bad ? 1 : 0);
