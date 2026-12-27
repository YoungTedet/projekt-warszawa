// Rzeczy do ruszenia (src/player/rzeczy.js): hulajnogi przewracają się od deski, ławki i płyty da się przenieść, a po płytach przejechać przez trawę. Bez przeglądarki.
import { readFile } from 'node:fs/promises';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { Rzeczy, LEZY } from '../src/player/rzeczy.js';
import { Skater, TUNE } from '../src/skate/skater.js';
import { cityEdges } from '../src/skate/edges.js';
import { Places } from '../src/audio-places.js';
import { DRAG } from '../src/skate/opor.js';
let bad = 0; const ok = (name, v, x = '') => { if (!v) bad++; console.log(v ? 'OK  ' : 'BŁĄD', name, x); }, DT = 1 / 60;
const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), world = CollisionWorld.fromCity(city), P = new Places(city);
const zdarzenia = [], deska = new Skater(world, cityEdges(city, world)), R = new Rzeczy(city, world, { edges: deska, on: (co, r) => zdarzenia.push([co, r]) }); P.plyta = (x, z) => R.naPlycie(x, z);
deska.surface = (x, z) => (deska.y > 0.12 || deska.y < -0.05 ? 0 : DRAG[P.at(x, z)] ?? 0);
const NIC = { fwd: 0, back: 0, side: 0, crouch: 0 }, laweczki = R.chwytne.filter((r) => r.typ === 'ławka');
console.log(`hulajnogi ${R.hulajnogi.length}, ławki ${laweczki.length}, płyty ${R.plyty.length}`);
ok('miasto ma hulajnogi, ławki i płyty', R.hulajnogi.length > 20 && laweczki.length > 100 && R.plyty.length > 30);

// 1. Przejazd przez hulajnogi z każdej strony: leżą, a gracz nie odbija się od żadnej.
{ let lezy = 0, sciana = 0, n = 0, ucieka = 0; for (const h of R.hulajnogi.filter((_, i) => i % 4 === 0)) for (const f of [0, 1.57, 3.14, 4.71]) {
  if (h.stan !== 'stoi') continue; const vx = Math.cos(f) * 5, vz = Math.sin(f) * 5; n++; let x = h.x - vx * 0.4, z = h.z - vz * 0.4; for (let i = 0; i < 48; i++) { R.przejazd(x, z, 0, vx, vz, 0.32, DT); if (h.solid.off !== true && Math.hypot(h.x - x, h.z - z) < 0.3) sciana++; x += vx * DT; z += vz * DT; R.step(DT, { x, z }); }
  for (let i = 0; i < 180; i++) R.step(DT, { x: x + 20, z }); if (h.stan === 'leży' && Math.abs(h.kat - LEZY) < 0.01) lezy++; ucieka = Math.max(ucieka, Math.hypot(h.x - h.dom[0], h.z - h.dom[1])); for (const q of [...R.ruch]) R.wstan(q); }
ok('uderzone hulajnogi leżą', lezy === n, `${lezy} z ${n}`); ok('deska w nich nie utyka', sciana === 0, sciana); ok('nie odlatują daleko', ucieka < 2.5, `${ucieka.toFixed(2)} m`); ok('po posprzątaniu stoją na swoich miejscach', R.hulajnogi.every((h) => h.stan === 'stoi' && !h.solid.off && h.x === h.dom[0])); }
{ const h = R.hulajnogi[0]; ok('powolne przejście obok nie przewraca', R.przejazd(h.x, h.z, 0, 0.8, 0) === 0); }
{ let naraz = 0; for (const h of R.hulajnogi) { if (h.stan !== 'stoi') continue; const przed = R.ruch.size; R.tracona(h, -Math.sin(h.a) * 5, Math.cos(h.a) * 5); for (let i = 0; i < 90; i++) R.step(DT, { x: 1e5, z: 0 }); naraz = Math.max(naraz, R.ruch.size - przed); } ok('rząd hulajnóg sypie się jak domino', naraz >= 3, `najwięcej naraz ${naraz}`); for (const q of [...R.ruch]) R.wstan(q); }

// 2. Ławka: złapana znika z kolizji i ze ślizgów, odstawiona wraca w nowym miejscu.
{ let dobre = 0, n = 0, stary = 0, brak = 0; for (const r of laweczki.filter((_, i) => i % 9 === 0)) {
  const me = { x: r.x - Math.sin(r.a) * 0.8, z: r.z + Math.cos(r.a) * 0.8, y: 0, yaw: 0 }; me.yaw = Math.atan2(-(r.x - me.x), -(r.z - me.z)); const q = R.siega(me.x, me.z, 0, me.yaw); if (!q || q.r !== r) continue; n++; const [ox, oz] = [r.x, r.z], st = r.solid; R.wez(r, me); if (world.solids.includes(st) && !st.off) stary++;
  for (let i = 0; i < 90; i++) { me.x += Math.sin(me.yaw) * 0.8 * DT; me.z += Math.cos(me.yaw) * 0.8 * DT; R.nies(DT, me); } R.odstaw(); const d = Math.hypot(r.x - ox, r.z - oz); if (d > 0.7) dobre++;
  if (!(world.hits(r.x, r.z, 0, 0.05, 0.3, 0, 0.05))) brak++; if (deska.near) void 0; if (r.krawedzie.some((e) => ![...deska.grid.values()].some((l) => l.includes(e)))) brak++; }
ok('ławki dają się przestawić', dobre > n * 0.8 && n > 10, `${dobre} z ${n}`); ok('stare miejsce jest puste', stary === 0, stary); ok('nowe miejsce ma ścianę i krawędzie', brak === 0, brak); }

// 3. Trawa: szybki wjazd i lądowanie to gleba, wolny wjazd toczy się bardzo wolno, a po płytach przejeżdża się normalnie.
const start = []; { let k = 11; const los = () => (k = (k * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 60000 && start.length < 14; i++) { // 3 m twardego, a potem co najmniej 11 m wolnej trawy
  const x = -500 + los() * 1000, z = -500 + los() * 1000, f = Math.floor(los() * 12) * 0.5236, c = Math.cos(f), s = Math.sin(f), co = (d) => P.at(x + c * d, z + s * d); if (co(3.4) !== 'trawa' || co(2.6) === 'trawa' || start.some((q) => Math.hypot(q[0] - x, q[1] - z) < 25)) continue;
  let dobre = true; for (let d = -0.5; d < 15 && dobre; d += 0.25) { const X = x + c * d, Z = z + s * d; if ((d < 2.6 ? co(d) === 'trawa' : d > 3.4 && co(d) !== 'trawa') || world.hits(X, Z, 0, 0.7, 1.8, 0, 0.12) || world.floor(X, Z, 0.05, 0.1) !== 0) dobre = false; } if (dobre) start.push([x, z, f, 3]); } }
const jedz = (x, z, f, v, sek, krok = () => {}) => { deska.place(x, z, 0); Object.assign(deska, { dir: Math.atan2(-Math.cos(f), -Math.sin(f)), v, state: 'roll', lean: 0, dragT: 0, drag: 0, trawa: false }); let co = null, m = 0; const was = deska.emit; deska.emit = (t, e) => { if (t === 'bail') co ??= e?.reason ?? '?'; return was.call(deska, t, e); }; for (let i = 0; i < sek / DT && !co; i++) { krok(deska, i * DT); deska.step(NIC, DT); m = Math.max(m, Math.hypot(deska.x - x, deska.z - z)); } deska.emit = was; return { co, m }; };
ok('są miejsca do próby na trawie', start.length >= 3, start.length);
{ let gleba = 0, inne = 0; for (const [x, z, f, w] of start) { const r = jedz(x + Math.cos(f) * (w - 2), z + Math.sin(f) * (w - 2), f, 5, 2); if (r.co === 'Trawa') gleba++; else inne++; } ok('szybki wjazd na trawę kończy się glebą', gleba >= start.length - 1, `${gleba} z ${start.length}, inaczej ${inne}`); }
{ let dobrze = 0, maks = 0; for (const [x, z, f, w] of start) { const r = jedz(x + Math.cos(f) * (w - 0.6), z + Math.sin(f) * (w - 0.6), f, 2, 2, (s) => { if (s.trawa && s.drag > 3) maks = Math.max(maks, s.stary ?? 0); s.stary = s.trawa ? s.v : 0; if (s.v < 1) s.v = 1; }); if (r.co !== 'Trawa') dobrze++; } ok('powolny wjazd bez gleby', dobrze === start.length, `${dobrze} z ${start.length}`); ok('na trawie bardzo wolno', maks < 2.3, `najwięcej ${maks.toFixed(2)} m/s`); }
{ let dobrze = 0, gdzie = []; for (const [x, z, f, w] of start) { const uzyte = R.plyty.slice(0, 5), dom = uzyte.map((r) => [r.x, r.z, r.a, r.y]); uzyte.forEach((r, i) => Object.assign(r, { x: x + Math.cos(f) * (w + 0.9 + i * 2.44), z: z + Math.sin(f) * (w + 0.9 + i * 2.44), a: f, y: 0 })); const r = jedz(x + Math.cos(f) * (w - 2), z + Math.sin(f) * (w - 2), f, 5, 1.9); if (r.co !== 'Trawa' && r.m > 8) dobrze++; else gdzie.push(`${r.co} ${r.m.toFixed(1)} m (${x}, ${z})`); uzyte.forEach((q, i) => { [q.x, q.z, q.a, q.y] = dom[i]; }); } ok('po pięciu płytach da się przejechać trawę', dobrze >= start.length - 1, `${dobrze} z ${start.length} ${gdzie.join('; ')}`); }
{ let gleba = 0; for (const [x, z, f, w] of start) { const X = x + Math.cos(f) * (w + 2), Z = z + Math.sin(f) * (w + 2); deska.place(X, Z, 0, 0.5); Object.assign(deska, { dir: Math.atan2(-Math.cos(f), -Math.sin(f)), v: 3, state: 'air', dragT: 0, trawa: false }); let co = null; const was = deska.emit; deska.emit = (t, e) => { if (t === 'bail') co ??= e?.reason; return was.call(deska, t, e); }; for (let i = 0; i < 60 && !co; i++) deska.step(NIC, DT); deska.emit = was; if (co) gleba++; } ok('skok na trawę kończy się glebą', gleba >= start.length - 1, `${gleba} z ${start.length}`); }
console.log(bad ? `BŁĄD rzeczy: ${bad}` : 'OK   rzeczy'); process.exit(bad ? 1 : 0);
