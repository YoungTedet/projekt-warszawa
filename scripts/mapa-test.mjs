// Mapa w telefonie bez przeglądarki: miejsca z config/mapa.js, podróż w dowolny punkt i tor kamery. node scripts/mapa-test.mjs
import { readFile } from 'node:fs/promises';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { Mover } from '../src/player/movement.js';
import { clearDir, stand } from '../src/skate/stand.js';
import { MIEJSCA } from '../config/mapa.js';
let zle = 0; const ok = (w, co) => { console.log(`${w ? 'OK  ' : 'BŁĄD'} ${co}`); if (!w) zle++; };
const city = applyLandmarks(JSON.parse(await readFile('public/data/city.json', 'utf8'))), W = CollisionWorld.fromCity(city), B = city.bounds;
ok(new Set(MIEJSCA.map((m) => m.id)).size === MIEJSCA.length && new Set(MIEJSCA.map((m) => m.name)).size === MIEJSCA.length, `miejsca bez powtórek: ${MIEJSCA.length}`);
ok(MIEJSCA.every((m) => 'mpkd'.includes(m.typ) && m.waga > 0 && m.opis && !/ [—–] /.test(m.opis)), 'każde ma typ, wagę i opis');
const w = (x, z, d) => x > B.minX + d && x < B.maxX - d && z > B.minZ + d && z < B.maxZ - d, poza = MIEJSCA.filter((m) => !w(...m.at, 2) || !w(m.stoi[0], m.stoi[1], 4)); ok(!poza.length, `wszystkie w granicach mapy${poza.map((m) => ` ${m.id}`)}`);
// Gracz ma stanąć tam, gdzie zapisano, i mieć przed sobą co najmniej 4 m wolnego.
const g = new Mover(W); for (const m of MIEJSCA) {
  const [x, z, yaw] = m.stoi, a = (-yaw * Math.PI) / 180; g.teleport(x, z, a); const d = Math.hypot(g.x - x, g.z - z); let wolne = 0; while (wolne < 8 && !W.hits(g.x - Math.sin(a) * wolne, g.z - Math.cos(a) * wolne, g.y, 0.25, 1.7, 0, 0.45)) wolne += 0.25;
  if (d > 0.6 || wolne < 4) ok(false, `${m.id}: odsunięty o ${d.toFixed(1)} m, wolne z przodu ${wolne} m (stoi w ${g.x.toFixed(1)}, ${g.z.toFixed(1)})`);
}
ok(true, 'przegląd miejsc startu zakończony');
// Dowolny punkt: gracz zawsze staje na ziemi, blisko i nie w ścianie.
let s = 7; const los = () => (s = (s * 48271) % 2147483647) / 2147483647; let n = 0, daleko = 0, wmurze = 0, stoi = 0; for (let i = 0; i < 1500; i++) {
  const x = B.minX + 3 + los() * (B.maxX - B.minX - 6), z = B.minZ + 3 + los() * (B.maxZ - B.minZ - 6), p = stand(W, x, z); n++; const d = Math.hypot(p.x - x, p.z - z); if (d > 90) daleko++; if (!Number.isFinite(p.x + p.y + p.z) || W.hits(p.x, p.z, p.y, 0.25, 1.7, 0, 0.45)) wmurze++; if (clearDir(W, p, 0) === null) stoi++;
}
ok(!wmurze, `dowolny punkt: ${n} prób, w ścianie ${wmurze}`); ok(daleko <= n * 0.01, `dalej niż 90 m od wskazanego miejsca: ${daleko}`); ok(stoi < n * 0.03, `bez wolnej drogi przed sobą: ${stoi}`);
console.log(zle ? `Błędy: ${zle}` : 'Mapa w porządku.'); process.exit(zle ? 1 : 0);
