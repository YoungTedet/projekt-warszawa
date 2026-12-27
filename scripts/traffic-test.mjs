// Tester ruchu: kilka minut symulacji; szuka zderzeń, zatorów, jazdy na czerwonym i zjeżdżania z jezdni.
// Jedenaście niezależnych części (cztery minuty ruchu, osiem miejsc z pieszymi, gracz skaczący po mieście i gracz przed autem na wiadukcie), każda z własnym miastem od zera, więc wynik nie zależy od kolejności ani liczby wątków.
// Domyślnie 3 wątki naraz; `--po-kolei` liczy to samo w jednym, `--kadr` włącza widoczność jak w grze (rzadsze liczenie tego, czego gracz nie widzi).
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFile } from 'node:fs/promises';
import { Traffic, signalState, carBodies } from '../src/traffic/traffic.js';
import { onDeck } from '../src/landmarks/wiadukt.js';
import { onMain } from '../src/traffic/network.js';
import { Ground } from '../src/people/podloze.js';
import { planScenes } from '../src/people/scenes.js';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
const PLACES = [[230, 70], [470, -28], [330, 205], [60, -240], [-95, 262], [240, -300], [-240, -200], [-480, -170]], SEC = 240, DT = 1 / 20;
const build = async () => {
  const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), w = CollisionWorld.fromCity(city);
const T = new Traffic(city, { blocked: (x, z, y = 0) => w.hits(x, z, y, 0.15, 1.7), wall: (x, z, r, y = 0) => w.hits(x, z, y + 0.4, r, 1) });
  // Gracz patrzy raz w jedną, raz w drugą stronę: stożek jak w render.js i zasłaniające budynki.
  if (process.argv.includes('--kadr')) T.seen = (x, z) => { const P = T.player, dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz), a = Math.floor(T.time / 7) * 1.9, u = dx * Math.cos(a) + dz * Math.sin(a), v = Math.abs(dz * Math.cos(a) - dx * Math.sin(a)); return d < 45 || (d < 1400 && v < Math.max(0, u) * 1.4 + 25 && !w.hidden(P.x, P.z, x, z, 3.2)); };
  return { city, w, T };
};

// ---------- cztery minuty ruchu ----------
async function traffic() {
  const { w, T } = await build(), t0 = performance.now(), head = `drogi ${T.roads.length} odcinków, wjazdy ${T.sources.length}, światła ${T.roads.reduce((n, e) => n + e.stops.length, 0)} | tory ${T.rails.length}, wjazdy ${T.railSources.length}, przystanki ${T.rails.reduce((n, e) => n + e.stops.length, 0)} | chodniki ${T.walks.length} | drogi rowerowe ${T.lanes.length}`;
  const over = new Map(), wall = new Map(); let v = 0, n = 0, stopped = 0, red = 0, nan = 0, live = 0, inWall = 0, pn = 0, tv = 0, bn = 0, bv = 0, bw = 0, bs = 0, bx = 0, core = 0; const spots = new Map();
  // Płynność (przyspieszenie poprzeczne, szarpnięcia), przejechani piesi i skoki aut widoczne dla gracza (sim.seen).
  const lat = [], jerk = []; let pops = 0, hit = 0, high = 0;
  for (let i = 0; i < SEC / DT; i++) {
    const before = T.cars.map((c) => [c.edge, c.s, c.fx, c.fz, c.ang, c.acc, c.fade, c.y]);
    T.update(DT, { x: 230, z: 70, y: 0, v: 0 });
    T.cars.forEach((c, k) => { const [e, s, x, z] = before[k]; if (!e || !c.edge || Math.hypot(c.fx - x, c.fz - z) > 3) return; for (const st of e.stops) if (s < st.s && (c.edge !== e ? c.v > 0 : c.s >= st.s) && signalState(st.ang, T.time) === 2 && signalState(st.ang, T.time - 0.8) === 2) red++; });
    if (i > 200) T.cars.forEach((c, k) => {
      const [, , x, z, a, acc, fade] = before[k], far = Math.hypot(c.fx - x, c.fz - z);
      if (far > 3) { if (fade < 0.95 && T.seen(x, z) || c.fade < 0.95 && T.seen(c.fx, c.fz)) pops++; return; }
      if (c.away) return; lat.push(Math.abs(Math.atan2(Math.sin(c.ang - a), Math.cos(c.ang - a)) / DT) * c.v); jerk.push(Math.abs(c.acc - acc) / DT); if (c.y > 1) high++;
    });
    if (i % 20 || i < 200) continue;
    for (const p of T.people) if (p.live && p.edge.crossing && T.cars.some((c) => c.v > 0.5 && !(c.y > 1) && Math.abs(c.fx - p.x) < 20 && Math.abs(c.fz - p.z) < 20 && carBodies(c).some((a) => { const dx = p.x - a.x, dz = p.z - a.z; return Math.abs(dx * Math.cos(a.ang) + dz * Math.sin(a.ang)) < a.L / 2 && Math.abs(dz * Math.cos(a.ang) - dx * Math.sin(a.ang)) < a.W / 2; }))) hit++;
    for (const c of T.cars) {
      if (c.away) continue; if (!Number.isFinite(c.fx + c.v)) nan++; v += c.v; n++; if (c.stuck > 40) stopped++;
      if (onMain(c.fx, c.fz)) core++;
      const mine = carBodies(c), m = [mine[0].x, mine[0].z];
      if (w.hits(m[0], m[1], (c.y || 0) + 0.4, 0.6, 1)) { const k = `${Math.round(m[0] / 5) * 5},${Math.round(m[1] / 5) * 5}`; wall.set(k, (wall.get(k) || 0) + 1); }
      for (const o of T.cars) if (o.id > c.id && Math.abs((o.y || 0) - (c.y || 0)) < 2 && Math.abs(o.fx - c.fx) < 30 && Math.abs(o.fz - c.fz) < 30 && mine.some((a) => carBodies(o).some((b) => { const dx = b.x - a.x, dz = b.z - a.z, u = Math.abs(dx * Math.cos(a.ang) + dz * Math.sin(a.ang)), q = Math.abs(-dx * Math.sin(a.ang) + dz * Math.cos(a.ang)); return u < (a.L + b.L) / 2 * 0.85 && q < 1.3; }))) { const k = `${Math.round(m[0] / 10) * 10},${Math.round(m[1] / 10) * 10}`; over.set(k, (over.get(k) || 0) + 1); }
    }
    for (const t of T.trams) tv += t.v / T.trams.length;
    for (const b of T.bikes) { // rowery i hulajnogi: ściany, potrącenia, zatory
      if (!Number.isFinite(b.x + b.z + b.ang)) nan++; bn++; bv += b.v; if (b.stuck > 30) bs++;
      if (w.hits(b.x, b.z, 0, 0.2, 1.7)) { bw++; const k = `${Math.round(b.x / 5) * 5},${Math.round(b.z / 5) * 5}`; spots.set(k, (spots.get(k) || 0) + 1); }
      if (T.cars.some((c) => c.v > 1 && carBodies(c).some((a) => { const dx = b.x - a.x, dz = b.z - a.z; return Math.abs(dx * Math.cos(a.ang) + dz * Math.sin(a.ang)) < a.L / 2 && Math.abs(dz * Math.cos(a.ang) - dx * Math.sin(a.ang)) < a.W / 2; }))) bx++;
    }
    for (const p of T.people) if (p.live) { live++; pn++; if (w.hits(p.x, p.z, p.y || 0, 0.05, 1.7)) inWall++; }
}
return { head, over, wall, v, n, stopped, red, nan, live, inWall, pn, tv, bn, bv, bw, bs, bx, core, spots, lat, jerk, pops, hit, high, cars: T.cars.length, bikes: T.bikes.length, stat: T.walkers.board.stat, ms: (performance.now() - t0) / (SEC / DT) };
}

// ---------- piesi w jednym z ośmiu miejsc ----------
// Nikt nie idzie ani nie stoi na jezdni czy torowisku poza przejściem i nie przechodzi, gdy auta mają zielone. Drogi wewnętrzne (YARD) liczą się osobno.
const GRID = (71 * Math.PI) / 180, blank = () => ({ foot: { n: 0, street: 0, track: 0, yard: 0, late: 0, gone: 0 }, bad2: new Map() });
function visit(T, ground, [x, z], steps, { foot, bad2 }, each = null) {
  for (let i = 0; i < steps; i++) {
    const was = T.people.map((p) => (p.live ? [p.x, p.z, p.trip?.state] : null)); T.update(1 / 30, { x, z, y: 0, v: 0 }); if (i > 60) T.people.forEach((p, k) => { const b = was[k]; if (b && b[2] !== 'in' && Math.hypot(b[0] - x, b[1] - z) < 100 && T.seen(b[0], b[1]) && (!p.live || Math.hypot(p.x - b[0], p.z - b[1]) > 1)) foot.gone++; }); each?.(i); if (i % 15 || i < 30) continue;
    for (const p of T.people) {
      if (!p.live || p.free || p.edge.low) continue; foot.n++; const side = p.gap ? [-1, 1] : [0], k = Math.max(...side.map((q) => { const g = ground.at(p.x - Math.sin(p.szyk ?? p.ang) * q * p.wide / 2, p.z + Math.cos(p.szyk ?? p.ang) * q * p.wide / 2); return g === 2 ? 0.5 : g; }));
      if (k === 0.5) foot.yard++; else if (k) { k === 1 ? foot.street++ : foot.track++; const c = `${Math.round(p.x / 5) * 5},${Math.round(p.z / 5) * 5}`; bad2.set(c, (bad2.get(c) || 0) + 1); }
      if (p.edge.crossing && p.edge.lit && ground.at(p.x, p.z, 0, false) === 1) { const cls = Math.abs(Math.cos(p.edge.point(p.edge.length / 2).ang - GRID)) > 0.707 ? 0 : 1; if ((T.time + cls * 23) % 46 >= 23.5) foot.late++; }
    }
  }
}
async function place(at) {
  const { city, w, T } = await build(), ground = Ground.of(city), out = blank(); T.time = SEC + at * 40; visit(T, ground, PLACES[at], 1200, out); // inna chwila cyklu świateł w każdym miejscu
  const scene = at ? 0 : planScenes(city, w, T.walkers.board.stops).spots.filter((s) => s.y > -0.5 && [1, 3].includes(ground.at(s.x, s.z))).length;
  return { ...out, scene, stat: T.walkers.board.stat };
}
// Gracz przeskakuje między dalekimi miejscami w jednym, od dwóch minut działającym mieście: te same warunki dla pieszych, a do tego auta bez widocznych skoków i ulica z ludźmi najpóźniej 2 s po skoku.
async function jumps() {
  const { city, T } = await build(), ground = Ground.of(city), out = blank(); let pops = 0, nan = 0, thin = Infinity; for (let i = 0; i < 120 / DT; i++) T.update(DT, { x: 230, z: 70, y: 0, v: 0 });
  for (const at of [3, 7, 4, 1, 6, 2, 5, 0]) {
    const [x, z] = PLACES[at]; let old = [];
    visit(T, ground, PLACES[at], 600, out, (i) => {
      if (i === 60) thin = Math.min(thin, T.people.filter((p) => p.live && Math.hypot(p.x - x, p.z - z) < 160).length);
      if (i > 60) T.cars.forEach((c, k) => { const [a, b, f] = old[k]; if (!Number.isFinite(c.fx + c.fz + c.v)) nan++; if (Math.hypot(c.fx - a, c.fz - b) > 3 && ((f < 0.95 && T.seen(a, b)) || (c.fade < 0.95 && T.seen(c.fx, c.fz)))) pops++; });
      if (i >= 60) old = T.cars.map((c) => [c.fx, c.fz, c.fade]);
    });
  }
  return { jump: { ...out, pops, nan, thin } };
}

// ---------- gracz na torze auta: pomost, rampa, pod wiaduktem i zwykła ulica ----------
// Czeka na auto z wolną drogą, stawia gracza 22 m przed nim na jego torze i sprawdza, czy auto stanęło, czy przejechało. Po pięć prób.
const deckOf = (q) => onDeck(q.x, q.z, Math.atan2(q.uz, q.ux))?.y ?? 0;
async function bridge() {
  const { T } = await build(), away = { x: 1e5, z: 1e5, y: 0, v: 0 }, out = {}; for (let i = 0; i < 400; i++) T.update(DT, away);
  for (const [name, fits, under] of [['pomost', (y, yc) => y > 6 && yc > 5], ['rampa', (y, yc) => y > 2.6 && y < 4.8 && y > yc + 0.6], ['pod', (y, yc) => y > 6 && yc > 5, true], ['ulica', (y) => y === 0]]) {
    const r = (out[name] = { n: 0, stop: 0, over: 0, slow: 0 }); const used = new Set();
    for (let i = 0; i < 240 / DT && r.n < 5; i++) {
      T.update(DT, away); const c = T.cars.find((o) => { const q = {}; if (o.away || used.has(o.id) || o.v < 6 || o.kind.big || o.legs[0].e.length - o.s < 45 || (name === 'ulica' && !o.edge.main)) return false; T.where(o, 22, q); return fits(deckOf(q), o.y || 0) && T.gap(o)[0] > 45; }); if (!c) continue;
      const q = T.where(c, 22, {}), P = { x: q.x, z: q.z, y: under ? 0 : deckOf(q), v: 0 }; let halt = false, over = false, low = 1e9; used.add(c.id); r.n++;
      for (let k = 0; k < 8 / DT; k++) { T.update(DT, P); const u = (P.x - c.fx) * Math.cos(c.ang) + (P.z - c.fz) * Math.sin(c.ang); if (Math.hypot(P.x - c.fx, P.z - c.fz) > 40) continue; if (u > 0) low = Math.min(low, c.v); if (c.v < 0.2 && u > 0.3 && u < 6) halt = true; if (u < -0.1 && u > -c.kind.length && c.v > 0.2) over = true; }
      if (halt) r.stop++; if (over) r.over++; if (low < 3) r.slow++;
    }
  }
  return { bridge: out };
}

const part = (id) => (id === PLACES.length + 2 ? bridge() : id > PLACES.length ? jumps() : id ? place(id - 1) : traffic());
if (!isMainThread) { parentPort.postMessage(await part(workerData)); process.exit(0); }
const t0 = performance.now(), jobs = [0, PLACES.length + 1, PLACES.length + 2, ...PLACES.map((_, k) => k + 1)], R = [], own = process.argv.includes('--po-kolei');
const run = (id) => (own ? part(id) : new Promise((ok, no) => { const W = new Worker(new URL(import.meta.url), { workerData: id, argv: process.argv.slice(2) }); W.once('message', ok); W.once('error', no); W.once('exit', (c) => no(new Error(`część ${id} zakończyła się bez wyniku (${c})`))); }));
await Promise.all(Array.from({ length: own ? 1 : 3 }, async () => { while (jobs.length) { const id = jobs.shift(); R[id] = await run(id); } }));
const { head, over, wall, v, n, stopped, red, nan, live, inWall, pn, tv, bn, bv, bw, bs, bx, core, spots, lat, jerk, pops, hit, high, cars, bikes, ms } = R[0], foot = { n: 0, street: 0, track: 0, yard: 0, late: 0, gone: 0 }, bad2 = new Map(), stat = { on: 0, off: 0 }; let scene = 0;
const { bridge: B } = R.pop(), { jump } = R.pop(); for (const r of R) { stat.on += r.stat.on; stat.off += r.stat.off; if (!r.foot) continue; scene += r.scene; for (const k in foot) foot[k] += r.foot[k]; for (const [k, q] of r.bad2) bad2.set(k, (bad2.get(k) || 0) + q); }
console.log(head);
const top = (m) => [...m].sort((a, b) => b[1] - a[1]).slice(0, 6).map((e) => e.join('×')).join(' '), sum = (m) => [...m.values()].reduce((a, b) => a + b, 0), S = n / cars;
console.log(`auta: średnio ${(v / n * 3.6).toFixed(0)} km/h, nakładanie ${(100 * sum(over) / n).toFixed(2)}% (${top(over)}), w ścianie ${(100 * sum(wall) / n).toFixed(2)}% (${top(wall)}), długi postój ${(100 * stopped / n).toFixed(1)}%, na czerwonym ${red}, NaN ${nan}`);
console.log(`tramwaje: średnio ${(tv / S * 3.6).toFixed(0)} km/h | piesi: ${(live / S).toFixed(0)} w pobliżu, w ścianach ${(100 * inWall / pn).toFixed(1)}% | ${ms.toFixed(2)} ms na krok`);
console.log(`cztery główne ulice: średnio ${(core / S).toFixed(0)} z ${cars} pojazdów`);
console.log(`rowery i hulajnogi: ${bikes}, średnio ${(bv / bn * 3.6).toFixed(0)} km/h, w ścianach ${(100 * bw / bn).toFixed(2)}% (${top(spots)}), pod autem ${(100 * bx / bn).toFixed(2)}%, długi postój ${(100 * bs / bn).toFixed(1)}%`);
const q999 = (l) => { l.sort((a, b) => a - b); return l[Math.floor(l.length * 0.999)]; }, L9 = q999(lat), J9 = q999(jerk);
console.log(`płynność: przyspieszenie poprzeczne 99,9% ${L9.toFixed(1)} m/s², szarpnięcie 99,9% ${J9.toFixed(0)} m/s³ | widoczne skoki aut ${pops}, najechani piesi ${hit}, na wiadukcie średnio ${(high / (SEC / DT - 201)).toFixed(1)} aut`);
console.log(`piesi a jezdnia: ${foot.n} próbek, na jezdni ${foot.street}, na torach ${foot.track} (${top(bad2)}), na drogach wewnętrznych ${(100 * foot.yard / foot.n).toFixed(1)}%, na pasach po zmianie świateł ${foot.late}, w scenach na jezdni ${scene}, zniknięcia na widoku ${foot.gone} | wsiadło ${stat.on}, wysiadło ${stat.off}`);
const J = jump.foot, leapt = J.street + J.track > J.n * 0.0002 || J.late > J.n * 0.001 || J.gone || jump.pops || jump.nan || jump.thin < 60; // skoki oceniamy osobno, żeby nie rozcieńczały pozostałych wyników
console.log(`gracz skacze po mieście: ${J.n} próbek, na jezdni ${J.street}, na torach ${J.track} (${top(jump.bad2)}), na pasach po zmianie świateł ${J.late}, zniknięcia ${J.gone}, skoki aut ${jump.pops}, NaN ${jump.nan}, najmniej ludzi do 160 m 2 s po skoku ${jump.thin}`);
console.log(`gracz przed autem (stanęło / przejechało z prób): ${Object.entries(B).map(([k, r]) => `${k} ${r.stop}/${r.over} z ${r.n}`).join(', ')}`);
const blind = ['pomost', 'rampa', 'ulica'].some((k) => B[k].n < 3 || B[k].stop < B[k].n || B[k].over) || B.pod.n < 3 || B.pod.stop || B.pod.slow || B.pod.over < B.pod.n;
const bad = blind || foot.street + foot.track > foot.n * 0.0002 || foot.late > foot.n * 0.001 || scene || foot.gone || !stat.on || !stat.off || !bn || bw / bn > 0.005 || bx / bn > 0.01 || bs / bn > 0.08 || nan || sum(over) / n > 0.02 || stopped / n > 0.08 || red > 5 || sum(wall) / n > 0.002 || pops || hit > 3 || L9 > 5; console.log(`czas testu ${((performance.now() - t0) / 1000).toFixed(0)} s`); console.log(bad || leapt ? 'BŁĄD ruch uliczny' : 'OK   ruch uliczny'); process.exit(bad || leapt ? 1 : 0);
