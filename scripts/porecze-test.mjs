// Każda poręcz przy schodach w przejściach, na Patelni i w stacjach metra: z rozbiegu na górze da się na nią wejść w 50-50, noseslide i tailslide i zjechać na dół,
// a środek deski jedzie po stronie schodów, nie w murze. Sprawdza też przejście z 50-50 w ślizg w poprzek. node scripts/porecze-test.mjs [część nazwy miejsca]
import { readFile } from 'node:fs/promises';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { cityEdges } from '../src/skate/edges.js';
import { Kerbs } from '../src/skate/kerbs.js';
import { Skater, LEVELS } from '../src/skate/skater.js';

const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), W = CollisionWorld.fromCity(city), kerbs = new Kerbs(city.tiles), edges = cityEdges(city, W, kerbs), only = process.argv[2] ?? '';
const none = { fwd: 0, back: 0, side: 0, crouch: 0, gest: true }, dt = 1 / 60, PI = Math.PI; let failed = 0;
const ok = (name, good, note) => { if (!good) failed++; console.log(`${good ? 'OK  ' : 'BŁĄD'} ${name}: ${note}`); };
const rails = edges.filter((e) => e.wall && e.stair && e.y2 !== undefined && Math.abs(e.y2 - e.y) > 0.5 && e.place.includes(only));

// want: '5050', 'noseslide', 'tailslide'; swap: najpierw 50-50, potem obrót gałką już na poręczy.
function run(e, want, swap, v, pop, A) {
  const top = e.y > e.y2, L = Math.hypot(e.bx - e.ax, e.bz - e.az), k = top ? 1 : -1, ux = ((e.bx - e.ax) / L) * k, uz = ((e.bz - e.az) / L) * k, w = e.wall * k, rx = -uz, rz = ux; // r: w prawo od jazdy; w: po której stronie jest mur
  const hx = (top ? e.ax : e.bx) + ux, hz = (top ? e.az : e.bz) + uz, dx = ux * Math.cos(A) + rx * w * Math.sin(A), dz = uz * Math.cos(A) + rz * w * Math.sin(A), len = pop + 1.6, x = hx - dx * len, z = hz - dz * len, y = W.floor(x, z, Math.max(e.y, e.y2) - 0.84, 0.05);
  if (W.hits(x, z, y, 0.25, 1.7) || Math.abs(y - Math.max(e.y, e.y2) + 0.94) > 0.12) return null;
  for (let d = 0; d < len - 0.9; d += 0.25) if (W.stairs(x + dx * d, z + dz * d, y) || Math.abs(W.floor(x + dx * d, z + dz * d, y, 0.05) - y) > 0.06 || W.hits(x + dx * d, z + dz * d, y, 0.25, 1.7)) return null; // rozbieg po stopniach albo przez ścianę
  const ev = [], s = new Skater(W, edges, (t, d) => ev.push({ t, ...d })); s.kerbs = kerbs; s.help = LEVELS.normalny; s.place(x, z, Math.atan2(-dx, -dz), y); s.v = v;
  const side = want === '5050' ? 0 : (want === 'noseslide' ? 1 : -1) * w; let up = false, deep = -9, ids = new Set(), slideT = 0; // obrót w prawo (+) kieruje nos w prawo
  for (let i = 0; i < 420 && s.state !== 'off'; i++) {
    s.bal = s.balV = 0; const go = !up && Math.hypot(s.x - x, s.z - z) > 1.6; if (!up) s.charge = 0.42; const inp = { ...none, crouch: up || go ? 0 : 1, ...(go ? { flick: { k: 1 } } : {}) }; if (go) up = true;
    if (side && !swap && s.state === 'air' && up && Math.abs(s.body) < 1) inp.side = side; if (side && swap && s.state === 'grind' && s.grind.e === e && s.grind.kind === '5050' && s.grind.time > 0.1) inp.turn = side;
    s.update(inp, dt); if (s.state === 'grind' && s.grind.e === e) { ids.add(s.grind.id); if (s.grind.e === e && s.grind.kind === 'slide' && (slideT += dt) > 0.2) deep = Math.max(deep, ((s.x - e.ax) * rx + (s.z - e.az) * rz) * w); } if (ids.size && s.state === 'roll') break;
  }
  return { ids, deep, ok: ids.has(want) && s.state === 'roll' && !ev.some((q) => q.t === 'bail'), why: ev.find((q) => q.t === 'bail')?.reason ?? (ids.size ? [...ids].join('+') : 'nie wszedł') };
}
// Poręcze, na których ślizg jest niemożliwy: [x, z dolnego końca, powód].
const NIE = [[417, 173, 'na poręczy stoi przeszkoda'], [418, 253, 'niski strop nad dołem schodów'], [263, -7, 'niski strop'], [265, -7, 'niski strop']];
const lost = cityEdges.dropped.filter((e) => e.wall && e.stair && e.place.includes(only) && !NIE.some(([x, z]) => [[e.ax, e.az], [e.bx, e.bz]].some(([a, b]) => Math.hypot(a - x, b - z) < 1))); ok('gra nie odrzuca poręczy przy ścianie', !lost.length, `${lost.length} odrzuconych bez powodu ${lost.map((e) => `${e.place} (${e.ax.toFixed(0)}, ${e.az.toFixed(0)})`).join(', ')}`);
const long = (e) => Math.hypot(e.bx - e.ax, e.bz - e.az) > 4; // na krótszej poręczy nie ma czasu na zmianę ustawienia
const places = [...new Set(rails.map((e) => e.place))], ways = []; for (const v of [4.5, 6, 3.5, 5.2]) for (const A of [0.16, 0.08, 0.3, 0.22]) for (const pop of [1.8, 2.6, 3.4, 4.2, 3]) ways.push([v, pop, A]);
for (const place of places) {
  const R = rails.filter((e) => e.place === place), why0 = {}, can = [], base = R.filter((e) => ways.some(([v, pop, A]) => { const r = run(e, '5050', false, v, pop, A); if (r && !can.includes(e)) can.push(e); if (r && !r.ok) why0[r.why] = (why0[r.why] ?? 0) + 1; return r?.ok; })); // bez miejsca na rozbieg nie wychodzi też 50-50
  ok(`${place}: 50-50`, base.length >= can.length * 0.75, `${base.length} z ${can.length} poręczy z rozbiegiem (wszystkich ${R.length}) ${JSON.stringify(why0)}`);
  for (const want of ['noseslide', 'tailslide']) for (const swap of [false, true]) { let deep = -9; const why = {}, set = swap ? base.filter(long) : base, miss = set.filter((e) => !ways.some(([v, pop, A]) => { const r = run(e, want, swap, v, pop, A); if (!r) return false; deep = Math.max(deep, r.deep); if (!r.ok) why[r.why] = (why[r.why] ?? 0) + 1; return r.ok; })); ok(`   ${want}${swap ? ' z 50-50' : ' z obrotu w locie'}`, miss.length <= set.length * 0.12 && (deep < -0.2 || !set.length), `${set.length - miss.length}/${set.length}, środek deski najbliżej ${(-deep * 100).toFixed(0)} cm od poręczy po wolnej stronie ${miss.length ? JSON.stringify(why) + miss.slice(0, 3).map((e) => ` (${e.ax.toFixed(0)}, ${e.az.toFixed(0)})`) : ''}`); }
}
ok('poręcze przy ścianie w spisie krawędzi', rails.length > (only ? 0 : 115), `${rails.length}`); process.exit(failed ? 1 : 0);
