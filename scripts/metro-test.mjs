// Test stacji metra Centrum: bot przechodzi każdym wejściem z ulicy przez bramki na peron i z powrotem, jeździ windami i próbuje spaść na tory.
import { readFile } from 'node:fs/promises';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { Mover, PROFILES } from '../src/player/movement.js';
import { P, ST, Y } from '../src/underground/metro-frame.js';
import { FLAPS, LIFTS, SHAFTS, EDGE } from '../src/underground/metro-plan.js';
import { MetroSim, motion, HEADWAY } from '../src/underground/metro-sim.js';
import { IN, OUT } from '../src/underground/metro-routes.js';
import { MUZEUM } from '../src/landmarks/schody.js';

const city = JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url))); applyLandmarks(city);
const world = CollisionWorld.fromCity(city), { radius: R, height: H } = PROFILES.walk, sim = new MetroSim(); let bad = 0;
const say = (ok, name, more = '') => { if (!ok) bad++; if (!ok || process.argv.includes('-v')) console.log(`${ok ? 'ok ' : 'ŹLE'} ${name}${more ? ': ' + more : ''}`); };
const where = (m) => { const [s, t] = ST(m.x, m.z); return `(s ${s.toFixed(1)}, t ${t.toFixed(1)}, y ${m.y.toFixed(2)}; x ${m.x.toFixed(1)}, z ${m.z.toFixed(1)})`; };

// Punkty [s, t] albo { w: [x, z] }; y0 = wysokość startu, y1 = oczekiwana wysokość na końcu.
function walk(name, pts, y0, y1) {
  const to = pts.map((p) => p.w ?? P(...p)), m = new Mover(world); m.teleport(...to[0], 0, y0); let k = 1, best = 1e9, since = 0, time = 0;
  while (k < to.length && time < 400) {
    const [gx, gz] = to[k], d = Math.hypot(gx - m.x, gz - m.z); if (d < 0.45) { k++; best = 1e9; since = 0; continue; }
    if (d < best - 0.01) { best = d; since = 0; } else since += 1 / 60; if (since > 3) { say(false, name, `stoi w ${where(m)} w drodze do punktu ${k}`); return m; }
    m.yaw = Math.atan2(-(gx - m.x), -(gz - m.z)); sim.update(1 / 60, m); m.update({ fwd: 1, side: 0, up: 0, fast: false }, 1 / 60); time += 1 / 60;
    if (world.hits(m.x, m.z, m.y, R, H, 0.05)) { say(false, name, `w ścianie ${where(m)}`); return m; }
  }
  say(Math.abs(m.y - y1) < 0.25, name, `${where(m)}, ${time.toFixed(0)} s`); return m;
}
const lane = (y, axis, at) => { const f = FLAPS.filter((q) => Math.abs(q.y - y) < 0.1 && q.axis === axis && Math.abs((axis === 's' ? q.s : q.t) - at) < 0.5); return f; };
const ne = lane(Y.gallery, 's', 0.4)[3], nw = lane(Y.gallery, 't', -13)[3], tw = lane(Y.pit, 's', 127.6).filter((f) => f.t < 0)[3], te = lane(Y.pit, 's', 127.6).filter((f) => f.t > 0)[3];
const U = 0, A = Y.gallery, B = Y.platform, D = Y.pit;

// Wejście północne (tuba przy placu Defilad)
const north = [[-54, 13.5], [-51, 13.5], [-34, 13.5], [-27, 13.6], [-25.2, 13.9], [-14.2, 13.9], [-11, 14.5]], northUp = [[-11, 19.2], [-15, 19.2], [-23, 19.2], [-31, 18.4], [-37, 18.3], [-50.5, 18.3], [-54, 17.6]];
const onEast = [[-3, ne.t], [3, ne.t], [7.5, 17.9], [18.8, 17.9], [22, 15], [24, 8.5]], offEast = [[24, 8.5], [22, 15], [21, 20.6], [17.4, 20.6], [9.6, 20.6], [6, 19], [3, ne.t], [-3, ne.t]];
const onWest = [[-7, 11], [-7, 0], [nw.s, -10.5], [nw.s, -15.5], [2.6, -19.8], [14.2, -19.8], [16.6, -16], [16.5, -10.5], [22, -8.5]], offWest = [[22, -8.5], [16, -13], [13.5, -17], [12.4, -17], [4.4, -17], [nw.s, -15.5], [nw.s, -10.5], [-7, 0], [-7, 11]];
walk('północ → peron wschodni', [...north, ...onEast], U, B); walk('peron wschodni → północ', [...offEast, ...northUp], B, U);
walk('północ → peron zachodni', [...north, [-9.5, 14], ...onWest], U, B); walk('peron zachodni → północ', [...offWest, [-8, 14], ...northUp], B, U);
walk('ruchome w dół od ulicy', [[-54, 16.6], [-50, 16.6], [-36.5, 16.6], [-30, 17.4], [-22.6, 17.4], [-15, 17.4], [-11, 17]], U, A);
// Małe tuby po bokach stacji → antresola
for (const q of SHAFTS) {
  const k = q.k, n = q.near - 0.85, f = q.far + 0.8, down = [[q.a, k * (q.far + 3)], [q.a, k * (q.far + 0.2)], [q.a, k * n], [q.b, k * n], [q.b, k * f], [q.a, k * f], [q.a, k * n], [q.b, k * n], [q.b, k * f], [q.a, k * f], [q.a, k * n], [40.6, k * 10]];
  walk(`mała tuba ${q.id} → antresola`, down, U, A); walk(`antresola → mała tuba ${q.id}`, [...down].reverse(), A, U);
}
// Patelnia: obie tuby i pawilon
walk('patelnia, tuba zachodnia → peron', [[141, tw.t], [130, tw.t], [125, tw.t], [120, -13.9], [116.6, -13.9], [99.4, -13.9], [96, -14], [94, -8.5]], D, B); walk('peron → tuba zachodnia', [[94, -8.5], [96, -15.5], [100.2, -15.5], [117.4, -15.5], [122, tw.t], [130, tw.t], [141, tw.t]], B, D);
walk('patelnia, tuba wschodnia → peron', [[141, te.t], [130, te.t], [125, te.t], [120, 18.6], [116.6, 18.6], [99.4, 18.6], [96, 16], [94, 8.5]], D, B); walk('peron → tuba wschodnia', [[94, 8.5], [96, 15.1], [100.2, 15.1], [117.4, 15.1], [122, te.t], [130, te.t], [141, te.t]], B, D);
walk('pawilon → antresola', [[140, 1], [135.5, 1.5], [133, 2.5], [114.4, 2.5], [112, 0]], D, A); walk('antresola → pawilon ruchomymi', [[112, 0], [118.2, -1.2], [130.6, -1.2], [135, 0], [140, 1]], A, D);
// Antresola dookoła, z łącznikiem nad torami
walk('antresola dookoła', [[0.5, 0], [0.5, 9.9], [58, 9.9], [59, 0], [59, -9.8], [109, -9.8], [109.4, 0], [109, 9.9], [58, 9.9]], A, A);
// Zejścia przy Muzeum Sztuki Nowoczesnej i droga do stacji
MUZEUM.forEach((q, i) => { const out = [q.a[0] - q.ux * 2, q.a[1] - q.uz * 2], inn = [q.b[0] + q.ux * 2, q.b[1] + q.uz * 2]; walk(`muzeum ${i + 1} w dół`, [{ w: out }, { w: inn }], U, Y.museum); walk(`muzeum ${i + 1} w górę`, [{ w: inn }, { w: out }], Y.museum, U); });
walk('przejście przy muzeum → hala północna', [{ w: [269.5, -47.2] }, [-73.4, 26.2], [-70.6, 19.6], [-66.2, 8.6], [-34, 8.2], [-28, 13]], Y.museum, Y.hall); walk('hala północna → przejście przy muzeum', [[-28, 13], [-34, 8.2], [-66.2, 8.6], [-70.6, 19.6], [-73.4, 26.2], { w: [269.5, -47.2] }], Y.hall, Y.museum);
// Krawędzie peronów i antresoli: bot pcha się na tory co 3 m
for (const [name, list] of [['podróżny na peron', IN], ['podróżny z peronu', OUT]]) list.forEach((q, i) => walk(`${name} ${i + 1}`, q.p, q.y, q.y === B ? (i < 2 ? D : U) : B));
let fell = 0; for (const [y, e] of [[B, EDGE], [A, 8.6]]) for (let s = 8; s < 104; s += 3) for (const k of [-1, 1]) { if (y === A && s > 55 && s < 63) continue; const m = new Mover(world); m.teleport(...P(s, k * (e + 1.2)), 0, y); for (let i = 0; i < 90; i++) { const [gx, gz] = P(s, 0); m.yaw = Math.atan2(-(gx - m.x), -(gz - m.z)); m.update({ fwd: 1, side: 0, up: 0, fast: i % 2 === 0 }, 1 / 60); } if (Math.abs(ST(m.x, m.z)[1]) < e || Math.abs(m.y - y) > 0.1) { fell++; say(false, 'krawędź', where(m)); } }
say(!fell, 'krawędzie peronów i galerii');
// Windy: gracz wsiada na dole i ma wyjechać na każdy przystanek
for (const l of LIFTS) {
  const [s, t] = l.mid, side = l.stops[0].door === 's1' ? 1 : -1, m = new Mover(world); m.teleport(...P(l.s[side > 0 ? 1 : 0] + side * 1.2, t), 0, l.stops[0].y); const seen = new Set();
  for (let i = 0; i < 60 * 70; i++) { const [gx, gz] = P(s, t), d = Math.hypot(gx - m.x, gz - m.z); m.yaw = Math.atan2(-(gx - m.x), -(gz - m.z)); sim.update(1 / 60, m); m.update({ fwd: d > 0.2 ? 1 : 0, side: 0, up: 0, fast: false }, 1 / 60); for (const q of l.stops) if (Math.abs(m.y - q.y) < 0.02 && d < 0.6) seen.add(q.y); }
  say(seen.size === l.stops.length, `winda ${l.id}`, `przystanki ${[...seen].join(', ')} z ${l.stops.map((q) => q.y).join(', ')}; ${where(m)}`);
}
// Pociągi: ciągłość ruchu i zgodność tablic
let jump = 0, prev = null; for (let u = 0; u < HEADWAY; u += 0.05) { const m = motion(u); if (m && prev && Math.abs(m.x - prev.x) > 14 * 0.05 + 0.02) jump++; if (m && m.v > 0 && m.door > 0) jump++; prev = m; } say(!jump, 'ruch pociągów ciągły, drzwi zamknięte w ruchu');
{ const q = new MetroSim(), w = q.next(0)[0]; for (let u = 0; u < w + 0.5; u += 0.05) q.update(0.05, null); say(q.trains[0].v === 0 && q.trains[0].on && q.next(0)[0] === 0, 'tablica zgodna z przyjazdem', `czekano ${w.toFixed(1)} s`); }
console.log(bad ? `Metro: ${bad} błędów` : 'Metro: wszystkie wejścia, windy i krawędzie w porządku'); process.exit(bad ? 1 : 0);
