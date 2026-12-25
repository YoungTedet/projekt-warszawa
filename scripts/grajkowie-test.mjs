// Tester akordeonistów: miejsca bez kolizji i z dala od przejść, jeden dodatkowy naraz, utwory, przerwy, brak pliku. node scripts/grajkowie-test.mjs
import fs from 'node:fs';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { Traffic } from '../src/traffic/traffic.js';
import { LOW } from '../src/underground/przejscie.js';
import { toWorld } from '../src/landmarks/patelnia.js';
import { GRAJEK } from '../src/people/patelnia-scena.js';
import { MIEJSCA, PIOSENKI, KAWIARNIA, SLYCHAC, PRZERWA, Repertuar, Losowanie, brak, jest, obok, grajkowieBryly } from '../src/people/grajkowie.js';

let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  BŁĄD:', m); } };
const city = applyLandmarks(JSON.parse(fs.readFileSync(new URL('../public/data/city.json', import.meta.url)))), world = CollisionWorld.fromCity(city), sim = new Traffic(city, { blocked: (x, z, y = 0) => world.hits(x, z, y, 0.18, 1.7), wall: (x, z, r, y = 0) => world.hits(x, z, y + 0.4, r, 1) });
const [px, pz] = toWorld(...GRAJEK.uv(0, 1.05)), gap = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); };
ok(MIEJSCA.length === 5, 'miejsc ma być pięć');
for (const m of MIEJSCA) {
  const { x, z, y, id } = m, flat = (q, p) => Math.abs(world.floor(...obok(m, q, p), y + 0.2) - y) < 0.07, free = (q, p, r) => !world.hits(...obok(m, q, p), y, r, 1.7) && flat(q, p);
  ok(free(0, 0, 0.35), `${id}: grający w ścianie`); ok(free(1.06, 0.1, 0.3), `${id}: futerał w ścianie`); ok(free(...m.sluchacz, 0.3), `${id}: słuchacz w ścianie`);
  // Przed futerałem zostaje wolne przejście: pas 1,2 m w poprzek, na całej szerokości 5 m.
  for (let p = -2.5; p <= 2.5; p += 0.5) ok(free(3.8, p, 0.3), `${id}: ciasno przed grającym (${p})`);
  let d = 99; if (y < -1) for (const l of LOW) for (let i = 1; i < l.length; i++) d = Math.min(d, gap(x, z, l[i - 1], l[i])); else for (const e of sim.walks) { const c = e.point(e.length / 2); if (Math.hypot(c.x - x, c.z - z) < e.length + 20) for (let s = 0; s <= e.length; s += 0.5) { const q = e.point(s); d = Math.min(d, Math.hypot(q.x - x, q.z - z)); } }
  ok(d > 1.6, `${id}: na osi ścieżki (${d.toFixed(2)} m)`); const far = Math.hypot(x - px, z - pz); ok(far > SLYCHAC, `${id}: za blisko grajka z patelni`);
  console.log(`${id}: (${x}, ${z}, ${y}), oś ścieżki ${d > 90 ? 'daleko' : d.toFixed(1) + ' m'}, do patelni ${far.toFixed(0)} m`);
}
for (const l of grajkowieBryly()) for (const s of l) { s.off = true; world.add(s); } MIEJSCA.forEach((m, i) => { const [x, z] = [m.x, m.z]; ok(!world.hits(x, z, m.y, 0.2, 1), `${m.id}: bryła wyłączonego miejsca`); });
{ const d = Math.min(...MIEJSCA.map((m) => Math.hypot(m.x - KAWIARNIA.x, m.z - KAWIARNIA.z)), Math.hypot(px - KAWIARNIA.x, pz - KAWIARNIA.z)); ok(d > KAWIARNIA.zasieg + SLYCHAC, `kawiarnia słyszy grajka (${d.toFixed(0)} m)`); }
// Losowanie: 6 godzin gry, gracz stoi raz tu, raz tam; nic nie zmienia się na jego oczach.
{ let s = 1; const rand = () => (s = (s * 16807) % 2147483647) / 2147483647, L = new Losowanie(MIEJSCA, { rand }), seen = new Set(), noc = new Set(); let was = null, n = 0, eyes = null;
  for (let t = 0; t < 21600; t++) { if (t % 300 === 0) eyes = MIEJSCA[Math.floor(rand() * 7)] ?? null; const night = t % 7200 > 5400; L.step(t, night, (m) => m === eyes); if (L.gdzie !== was) { n++; if (t) ok((was ?? L.gdzie) !== eyes && (!was || !L.gdzie), `zmiana na oczach gracza w ${t} s`); was = L.gdzie; } if (L.gdzie) (night ? noc : seen).add(L.gdzie); }
  ok(seen.size === 5, `odwiedzone miejsca ${seen.size}/5`); ok(L.step(0, false, () => false) !== undefined, 'krok'); const S = new Losowanie(MIEJSCA, { rand }); S.step(0, false, () => true); ok(S.gdzie, 'na starcie ktoś gra'); const F = new Losowanie(MIEJSCA, { tylko: 2 }); F.step(0, true, () => true); ok(F.gdzie === MIEJSCA[2], 'wymuszone miejsce'); console.log(`losowanie: ${n} zmian w 6 h, miejsca ${seen.size}/5`); }
// Utwory: przerwy, kolejność, brak pliku.
{ const R = new Repertuar(), heard = new Set(); let gaps = [], g = 0, was = false, last = null; const run = (T) => { for (let t = 0; t < T; t += 0.05) { R.step(0.05); if (R.gra !== was) { if (R.gra) { if (last) gaps.push(g); ok(R.co.id !== last, 'dwa razy ten sam utwór'); last = R.co.id; heard.add(last); } g = 0; was = R.gra; } if (!R.gra) g += 0.05; ok(R.faza >= -0.26 && Number.isFinite(R.nuta) && R.nuta >= 0 && R.nuta <= 1, 'rytm'); } };
  run(1500); ok(heard.size === PIOSENKI.length, `zagrane ${heard.size}/${PIOSENKI.length}`); ok(Math.min(...gaps) > PRZERWA[0] - 0.2 && Math.max(...gaps) < PRZERWA[1] + 0.2, `przerwy ${gaps.map((v) => v.toFixed(0))}`);
  brak('czarna-manka'); heard.clear(); run(900); ok(!heard.has('czarna-manka') && heard.size === 2, 'utwór bez pliku ma być pominięty'); for (const p of PIOSENKI) brak(p.id); run(400); ok(!R.gra, 'bez plików cisza'); console.log(`utwory: przerwy ${Math.min(...gaps).toFixed(0)}–${Math.max(...gaps).toFixed(0)} s, brak pliku pomijany`); }
// Spis plików z vite.config.js: brakujący utwór odpada od razu, a bez spisu (Node) przyjmujemy, że są wszystkie.
ok(jest('grajek/francois.mp3', ['francois.mp3']) && !jest('grajek/czarna-manka.mp3', ['francois.mp3']) && !jest(KAWIARNIA.plik, []) && PIOSENKI.every((p) => jest(p.plik)), 'spis plików');
console.log(bad ? `BŁĄD: ${bad} usterek` : 'OK  grajkowie: 5 miejsc, losowanie, utwory'); process.exit(bad ? 1 : 0);
