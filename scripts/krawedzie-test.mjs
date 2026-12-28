// Krawędzie dodane z brył (edges.js: rest): płotki, balustrady, donice, stojaki, krótkie murki. Próbny skater ma je łapać i czysto zeskakiwać, a zwykłe ollie obok nie może się w nie wklejać.
// node scripts/krawedzie-test.mjs [fragment nazwy] wypisuje krawędzie, których nie złapał
import { readFile } from 'node:fs/promises';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { cityEdges } from '../src/skate/edges.js';
import { Kerbs } from '../src/skate/kerbs.js';
import { probny, DEG } from './proba-slizgu.mjs';

const only = process.argv[2], city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), W = CollisionWorld.fromCity(city), kerbs = new Kerbs(city.tiles), later = [], base = cityEdges(city, W, kerbs, later), R = [...later[0]].filter(Boolean), E = [...base, ...R], { start, ride } = probny(W, E, kerbs);
let bad = 0; const ok = (n, c, more = '') => { if (!c) bad++; console.log(`${c ? 'OK ' : 'BŁĄD'} ${n}${more ? ` | ${more}` : ''}`); }, len = (e) => Math.hypot(e.bx - e.ax, e.bz - e.az), name = (e) => String(e.place).replace(/^[wr]\d+.*/, 'budynek').split(/[/:]/)[0];
ok('krawędzie są policzone', R.every((e) => Number.isFinite(e.ax + e.az + e.bx + e.bz + e.y + (e.y2 ?? 0)) && len(e) > 0.7), `${R.length} krawędzi, ${R.reduce((s, e) => s + len(e), 0).toFixed(0)} m`);
// Z każdego rodzaju najwyżej 60 krawędzi, równo rozłożonych po mieście.
const kinds = new Map(); for (const e of R) kinds.set(name(e), [...(kinds.get(name(e)) ?? []), e]); let tried = 0, caught = 0, clean = 0; const why = {};
for (const [k, all] of [...kinds].sort((a, b) => b[1].length - a[1].length)) {
  if (only && !k.includes(only)) continue; const list = all.filter((_, i) => i % Math.ceil(all.length / 60) === 0), g = { n: 0, hit: 0, fine: 0, why: {} };
  for (const e of list) {
    let any = false, hit = false, fine = false; for (const side of [1, -1]) for (const sgn of [1, -1]) for (const ang of [12, 22]) for (const v of [4, 5.5]) {
      if (fine) break; const p = start(e, side, sgn, ang, v, 0.35); if (!p) continue; any = true; const r = ride(p, v, 0.25); if (!r.grind) { if (r.bail) g.why[`dolot: ${r.bail}`] = (g.why[`dolot: ${r.bail}`] ?? 0) + 1; continue; } hit = true; if (!r.bail) fine = true; else g.why[r.bail] = (g.why[r.bail] ?? 0) + 1;
    }
    if (any) { g.n++; if (hit) g.hit++; else if (only) console.log('niezłapana', e.place, e.ax.toFixed(1), e.az.toFixed(1), 'y', e.y.toFixed(2), 'długość', len(e).toFixed(1)); if (fine) g.fine++; else if (only && hit) console.log('upadek po ślizgu', e.place, e.ax.toFixed(1), e.az.toFixed(1), 'y', e.y.toFixed(2)); }
  }
  tried += g.n; caught += g.hit; clean += g.fine; for (const [q, n] of Object.entries(g.why)) why[q] = (why[q] ?? 0) + n; console.log(`${k}: ${all.length} krawędzi, próba ${g.n}, złapane ${g.hit}, czysty zeskok ${g.fine}${Object.keys(g.why).length ? `, ${JSON.stringify(g.why)}` : ''}`);
}
ok('skater łapie nowe krawędzie', caught / tried > 0.9, `${caught} z ${tried}`); ok('i czysto z nich zeskakuje', clean / caught > 0.85, `${clean} z ${caught}`);
// Ollie wzdłuż krawędzi metr od niej i skok od niej: to nie jest zamiar ślizgu.
if (!only) { let n = 0, wrong = 0; for (const [i, e] of R.entries()) if (i % 6 === 0 && len(e) > 1.5) for (const k of [1, -1]) for (const [far, ang] of [[1, 0], [0.7, -15]]) { const L = len(e), ux = (e.bx - e.ax) / L, uz = (e.bz - e.az) / L, nx = uz * k, nz = -ux * k, c = Math.cos(ang * DEG), q = -Math.sin(ang * DEG), x = e.ax + ux * L * 0.2 + nx * far, z = e.az + uz * L * 0.2 + nz * far, y = W.floor(x, z, e.y - 0.1, 0.02); if (!Number.isFinite(y) || W.stairs(x, z, y) || W.hits(x, z, y, 0.32, 1.75, 0, 0.09)) continue; n++; const g = ride({ x, z, y, dir: Math.atan2(-(ux * c + nx * q), -(uz * c + nz * q)) }, 5, 9).grind; if (g && Math.hypot(g.ax - e.ax, g.az - e.az) < 0.1) wrong++; }
  ok('ollie obok nie wkleja w krawędź', wrong <= n * 0.02, `${wrong} z ${n}`); }
process.exit(bad ? 1 : 0);
