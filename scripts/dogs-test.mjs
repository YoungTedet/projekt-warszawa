// Tester psów: jezdnia, długość smyczy, ściany, słupki, ludzie, ślizganie łap i to, czy pies naprawdę zachowuje się jak osobna istota. Bez przeglądarki.
import './ziarno.mjs'; // stałe losowanie; `ZIARNO=2` albo `ZIARNO=los` sprawdza inny przebieg
import { readFile } from 'node:fs/promises';
import { Traffic } from '../src/traffic/traffic.js';
import { Ground } from '../src/people/podloze.js';
import { planScenes } from '../src/people/scenes.js';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { DogRig, ROW, BREEDS } from '../src/people/dog-rig.js';
const DESKA = process.argv.includes('--deska'), MIEJSCE = process.argv.slice(2).find((a) => a.includes(',')); // --deska: gracz raz po raz przejeżdża obok psów, a one szczekają za nim
const PLACES = MIEJSCE ? [MIEJSCE.split(',').map(Number)] : [[230, 70], [330, 205], [60, -240], [-95, 262], [240, -300], [-240, -200]], SEC = 60, DT = 1 / 30, SHARE = 6; // co szósty dodatkowy pieszy dostaje psa, żeby próbek było dość
const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), w = CollisionWorld.fromCity(city), ground = Ground.of(city);
const T = new Traffic(city, { blocked: (x, z, y = 0) => w.hits(x, z, y, 0.15, 1.7), wall: (x, z, r, y = 0) => w.hits(x, z, y + 0.4, r, 1) }), W = T.walkers, pack = W.pack, plan = planScenes(city, w, W.board.stops); pack.settle(plan.spots); for (const s of plan.spots) if (s.y > -0.5) W.post(s.x, s.z, 0.55); // jak w render.js
let extra = 0; for (const p of W.people) if (p.role === 'solo' && !p.spare && p.id % SHARE === 0) { p.role = 'dog'; const d = pack.make(p.seed, p); p.pet = d; pack.list.push(d); extra++; }
const n = { all: 0, leash: 0, street: 0, wall: 0, post: 0, rope: 0, body: 0, dogs: 0, over: 0, far: 0, still: 0, wait: 0, tug: 0, slip: 0, path: 0, gone: 0 }, acts = {}, where = new Map(), dist = [], ahead = [], fails = [], out = new Float32Array(ROW * 4); let cost = 0, steps = 0, nan = 0;
const klin = { t: 0, x: 0, z: 0, ile: 0 }; /* najdłużej pan, który chce iść (nie światła, nie rozmowa), stoi w miejscu przez psa; `ile` = takie postoje dłuższe niż 4 s */ let cel = null, kurs = 0; const przejazdy = { razem: 0, glosne: 0, szczeki: 0 }, gracz = { x: 0, z: 0, y: 0, v: 5, board: true };
function jazda(x, z, i) { // co 5 s nowy przejazd: prosto, 2 m obok losowego psa, 25 m w 5 s
  const k = i % Math.round(5 / DT), l = pack.list.filter((d) => d.live && Math.hypot(d.x - x, d.z - z) < 45); if (k === 0) { if (cel) { przejazdy.razem++; const b = cel.d.glos - cel.b; if (b) przejazdy.glosne++; przejazdy.szczeki += b; } cel = l.length ? { d: l[(i / 7 | 0) % l.length] } : null; if (cel) { cel.b = cel.d.glos; cel.d.spokoj = 0; kurs = i * 1.7; } }
  if (!cel) { gracz.x = x; gracz.z = z; gracz.v = 0; return gracz; } if (k < 2) { cel.x = cel.d.x - Math.sin(kurs) * 2; cel.z = cel.d.z + Math.cos(kurs) * 2; } const s = 5 * (k * DT - 2.5); gracz.v = 5; gracz.x = cel.x + Math.cos(kurs) * s; gracz.z = cel.z + Math.sin(kurs) * s; return gracz;
}
const note = (k, d) => { n[k]++; const q = `${k} ${Math.round(d.x)},${Math.round(d.z)}`; where.set(q, (where.get(q) || 0) + 1); };
for (const [x, z] of PLACES) for (let i = 0; i < SEC / DT; i++) {
  const upd = pack.update, was = pack.list.map((d) => (d.live ? [d.x, d.z] : null)); pack.update = function (dt) { const t = performance.now(); upd.call(this, dt); cost += performance.now() - t; }; T.update(DT, DESKA ? jazda(x, z, i) : { x, z, y: 0, v: 0 }); delete pack.update; steps++; if (i < 45) continue;
  for (const [k, d] of pack.list.entries()) {
    if (!d.live) continue; const h = d.host, T0 = 1; if (!Number.isFinite(d.x + d.z + d.v + d.ang + d.y)) { nan++; continue; }
    if (was[k] && Math.hypot(d.x - was[k][0], d.z - was[k][1]) > d.top * DT + 0.12) n.gone++;
    d.rig ??= new DogRig(d.breed, d.seed); d.rig.step(DT, { ...d, look: d.gaze }, (a, b) => pack.floor(h, a, b), out, 0); if (!out.every(Number.isFinite)) nan++; n.slip += d.rig.slip; n.path += d.v * DT; { // liczy się miejsce pana, a nie chwilowa prędkość, bo szarpiąca smycz co chwilę zerowałaby licznik
      const chce = !d.loose && h.edge && h.mode === 'walk' && !h.hold && !h.talks && !h.trip; if (!chce || Math.hypot(h.x - (d.t0x ?? 1e6), h.z - d.t0z) > 0.4) { d.t0 = d.t1 = 0; d.t0x = chce ? h.x : 1e6; d.t0z = h.z; } else { d.t0 += DT; if (h.heel < 0.3) d.t1 += DT; if (d.t1 > d.t0 * 0.5) { if (d.t0 > 4 && !d.t2) { klin.ile++; d.t2 = true; } if (d.t0 > klin.t) { klin.t = d.t0; klin.x = d.x; klin.z = d.z; } } } if (!(d.t0 > 0)) d.t2 = false;
    } if (i % 5) continue;
    n.all++; acts[d.act] = (acts[d.act] || 0) + 1; const c = Math.cos(d.ang), s = Math.sin(d.ang), y = pack.floor(h, d.x, d.z), g = h.edge?.low ? 0 : ground.at(d.x, d.z); if (g === 1 || g === 3) note('street', d);
    if (w.hits(d.x, d.z, y, 0.05, 0.6) || w.hits(d.x + c * d.size.nose * 0.8, d.z + s * d.size.nose * 0.8, y, 0.03, 0.6)) note('wall', d); const L = []; W.postsNear(d.x, d.z, L); if (L.some((q) => q[2] <= 0.9 /* szerszy wpis to zapas wokół czegoś, w którym stoi też pan */ && Math.hypot(q[0] - h.x, q[1] - h.z) > 0.3 && Math.hypot(q[0] - d.x, q[1] - d.z) < Math.max(0.06, q[2] - 0.27) + 0.04)) note('post', d);
    if (W.people.some((p) => p.live && !p.gap && Math.hypot(p.x - d.x, p.z - d.z) < 0.2)) note('body', d); if (pack.list.some((o) => o !== d && o.live && Math.hypot(o.x - d.x, o.z - d.z) < 0.2)) note('dogs', d);
    if (d.loose) continue; n.leash++; const H = pack.hand(h, T0, [0, 0, 0]), r = Math.hypot(d.x + c * d.neck * 0.8 - H[0], d.y + d.neck - H[1], d.z + s * d.neck * 0.8 - H[2]); dist.push(r / d.long); if (r > d.long * 1.06) note('over', d); if (Math.hypot(d.x - h.x, d.z - h.z) > 3) note('far', d);
    L.length = 0; W.postsNear((d.x + h.x) / 2, (d.z + h.z) / 2, L); const dx = d.x - h.x, dz = d.z - h.z, q2 = dx * dx + dz * dz || 1; if (L.some((q) => { if (q[3] || q[2] > 0.9 /* rzecz niska albo szeroki zapas wokół czegoś, a nie słupek */ || Math.hypot(q[0] - h.x, q[1] - h.z) < 0.3) return false; const t = Math.max(0, Math.min(1, ((q[0] - h.x) * dx + (q[1] - h.z) * dz) / q2)); return Math.hypot(h.x + dx * t - q[0], h.z + dz * t - q[1]) < Math.max(0.05, q[2] - 0.27); })) note('rope', d);
    if (h.v > 0.3) ahead.push((d.x - h.x) * Math.cos(h.ang) + (d.z - h.z) * Math.sin(h.ang)); else n.still++; if (h.heel < 0.3 && h.edge) n.wait++; if (h.heel > 1.02) n.tug++;
  }
}
dist.sort((a, b) => a - b); ahead.sort((a, b) => a - b); const pc = (a, b) => `${((100 * a) / Math.max(1, b)).toFixed(2)}%`, q = (l, p) => l[Math.floor((l.length - 1) * p)] ?? 0, top = [...where].sort((a, b) => b[1] - a[1]).slice(0, 10).map((e) => e.join('×')).join(' | ');
console.log(`psy: ${n.all} próbek, na smyczy ${pc(n.leash, n.all)}, zajęcia ${Object.entries(acts).map(([k, v]) => `${k} ${pc(v, n.all)}`).join(', ')}`);
console.log(`jezdnia i tory ${n.street}, w ścianie ${n.wall}, w słupku ${n.post}, w człowieku ${n.body}, w psie ${n.dogs}, skoki ${n.gone}, NaN ${nan}`);
console.log(`smycz: mediana ${q(dist, 0.5).toFixed(2)}, 99% ${q(dist, 0.99).toFixed(2)}, najwięcej ${q(dist, 1).toFixed(2)} długości, za długa ${n.over}, przez słupek ${n.rope} (${pc(n.rope, n.leash)}), pies dalej niż 3 m ${n.far}`);
console.log(`przed panem (m): 10% ${q(ahead, 0.1).toFixed(2)}, 50% ${q(ahead, 0.5).toFixed(2)}, 90% ${q(ahead, 0.9).toFixed(2)} | pan czeka ${pc(n.wait, n.leash)}, ciągnięty ${pc(n.tug, n.leash)} | poślizg łap ${pc(n.slip, n.path)} drogi | ${(cost / steps).toFixed(3)} ms na krok`); console.log(top);
if (DESKA) console.log(`deska obok psa: ${przejazdy.razem} przejazdów, szczekanie w ${przejazdy.glosne}, razem ${przejazdy.szczeki} szczeknięć`);
console.log(`pan stał przez psa najdłużej ${klin.t.toFixed(1)} s (${klin.x.toFixed(0)}, ${klin.z.toFixed(0)}), dłużej niż 4 s: ${klin.ile} razy`); const need = (ok, t) => ok || fails.push(t); need(n.all > 500, 'za mało psów'); need(!nan, 'NaN'); need(n.street <= n.all * 0.0005, 'jezdnia'); need(n.wall <= n.all * 0.001, 'ściany'); need(n.post <= n.all * 0.001, 'słupki'); need(n.body <= n.all * 0.003, 'ludzie'); need(n.dogs <= n.all * 0.003, 'psy w sobie'); need(n.over <= n.leash * 0.0002 && !n.far, 'smycz za długa') /* ułamek sekundy przy krawężniku, gdy pan już staje */; need(n.rope <= n.leash * 0.001, 'smycz przez słupek'); need(!n.gone, 'skoki'); need(klin.t < 6 && klin.ile <= 6, 'pan i pies utknęli'); need(n.slip < n.path * 0.03, 'ślizganie łap'); need(q(ahead, 0.9) - q(ahead, 0.1) > 0.8 || process.argv[2], 'psy idą sztywno przy panu');
if (DESKA) need(przejazdy.razem > 20 && przejazdy.glosne > przejazdy.razem * 0.7, 'psy nie szczekają za deską');
console.log(fails.length ? `BŁĄD psy: ${fails.join(', ')}` : 'OK   psy'); process.exit(fails.length ? 1 : 0);
