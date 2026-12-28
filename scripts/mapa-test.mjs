// Mapa w telefonie bez przeglądarki: miejsca z config/mapa.js, podróż w dowolny punkt i tor kamery. node scripts/mapa-test.mjs
import { readFile } from 'node:fs/promises';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { CollisionWorld } from '../src/player/collision.js';
import { Mover } from '../src/player/movement.js';
import { clearDir, stand } from '../src/skate/stand.js';
import { DO_ZAMKU, KADR, MIEJSCA, ZAMKOWE } from '../config/mapa.js';
import { FOV, Oko, OCZY, caleMiasto, droga, katKadru, tor } from '../src/ui/mapa-lot.js';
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
// Kamera z lotu ptaka: całe miasto w kadrze, wierne trafianie w ziemię i lot do każdego miejsca bez wchodzenia w ściany.
const wolneOko = (x, y, z) => !W.hits(x, z, y, 0.25, 0.3, 0, 0), o = new Oko(); for (const [sz, wy] of [[1440, 820], [1920, 1000], [1180, 760]]) {
  const v = caleMiasto(sz, wy, B, [396, 66, 34, 40]); o.ekran(sz, wy); o.ustaw(v); const rogi = [[B.minX, B.minZ], [B.maxX, B.minZ], [B.minX, B.maxZ], [B.maxX, B.maxZ]].map(([x, z]) => o.rzut(x, 0, z)); ok(rogi.every(([x, y, q]) => q > 0 && x > 394 && x < sz - 32 && y > 64 && y < wy - 38), `całe miasto mieści się w oknie ${sz} × ${wy}`);
  const [px, py] = o.rzut(100, 0, -200), [gx, gz] = o.ziemia(px, py), [mx, my] = o.rzut(v.x, 0, v.z); ok(Math.hypot(gx - 100, gz + 200) < 0.01 && Math.abs(mx - sz / 2 - v.bok) < 0.01 && Math.abs(my - wy / 2) < 0.01, 'piksel wskazuje to samo miejsce, które narysowano');
}
{ o.ekran(1440, 820); const od = caleMiasto(1440, 820, B, [396, 66, 34, 40]), v = {}, Q = { x: 0, y: 0, z: 0 }; let bez = [], sciana = [], skok = 0, koniec = 0; for (const m of MIEJSCA) {
  g.teleport(m.stoi[0], m.stoi[1], (-m.stoi[2] * Math.PI) / 180); const cel = { x: g.x, y: g.y, z: g.z, yaw: (-m.stoi[2] * Math.PI) / 180 }, T = tor(cel, od, wolneOko, o, od.d); if (!T) { bez.push(m.id); continue; }
  for (let u = 0; u <= 1.0001; u += 1 / 150) { o.ustaw(droga(Math.min(1, u), od, cel, T, od.d, v), FOV); if (u < 0.985 && !wolneOko(o.x, o.y, o.z)) sciana.push(`${m.id} ${u.toFixed(2)}`); if (u) skok = Math.max(skok, Math.hypot(o.x - Q.x, o.y - Q.y, o.z - Q.z) / v.d); Object.assign(Q, { x: o.x, y: o.y, z: o.z }); } koniec = Math.max(koniec, Math.hypot(o.x - cel.x, o.y - cel.y - OCZY, o.z - cel.z)); }
  ok(!bez.length, `do każdego miejsca można zlecieć z góry${bez.map((q) => ` ${q}`)}`); ok(!sciana.length, `kamera nie wchodzi w ściany${sciana.slice(0, 6).map((q) => ` ${q}`)}`); ok(skok < 0.2, `lot bez szarpnięć: krok najwyżej ${(skok * 100).toFixed(0)}% odległości`); ok(koniec < 0.6, `lot kończy się przy głowie gracza (${koniec.toFixed(2)} m)`); }
// Stare Miasto: miejsca startu w jego układzie, przesunięcie względem centrum zgodne z obu początkami i zarys centrum oglądany ze Starego Miasta.
{ const { AREA } = await import('../config/area.js'), { ZAMEK } = await import('../config/zamek.js'), { createProjection } = await import('../src/geo/projection.js'), { ustaw } = await import('../src/obszar.js'), { applyZamek } = await import('../src/landmarks/zamek.js'), { zarys } = await import('../src/world/far-centrum.js');
  const d = createProjection(AREA.origin).toLocal(ZAMEK.origin.lat, ZAMEK.origin.lon); ok(Math.hypot(d[0] - DO_ZAMKU[0], d[1] - DO_ZAMKU[1]) < 2, `Stare Miasto leży na mapie w prawdziwym miejscu (${d.map((q) => q.toFixed(0))})`);
  const Q = zarys(JSON.parse(await readFile('public/data/city.json', 'utf8')), [-DO_ZAMKU[0], -DO_ZAMKU[1]]), P = Q.bryly.reduce((a, b) => (b.top > a.top ? b : a)); ok(Q.bryly.length > 1000 && Q.ulice.length > 200 && Q.drzewa.length > 1500 && P.top > 200 && Q.bryly.every((b) => b.top > b.base && Number.isFinite(b.wall) && Number.isFinite(b.rc)), `zarys centrum: ${Q.bryly.length} brył, najwyższa ${P.top} m, ${Q.ulice.length} ulic, ${Q.drzewa.length} drzew`);
  const b = await readFile('public/data/zamek-teren.bin'); ustaw(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); const Z = applyZamek(JSON.parse(await readFile('public/data/zamek.json', 'utf8'))), V = CollisionWorld.fromCity(Z), h = new Mover(V); let zle2 = '';
  for (const m of ZAMKOWE) { const [x, z, yaw] = m.stoi, a = (-yaw * Math.PI) / 180; h.teleport(x, z, a); let w2 = 0; while (w2 < 8 && !V.hits(h.x - Math.sin(a) * w2, h.z - Math.cos(a) * w2, h.y, 0.25, 1.7, 0, 0.45)) w2 += 0.25; if (Math.hypot(h.x - x, h.z - z) > 0.6 || w2 < 4) zle2 += ` ${m.id} (odsunięty ${Math.hypot(h.x - x, h.z - z).toFixed(1)}, wolne ${w2})`; } ok(!zle2, `miejsca startu na Starym Mieście: ${ZAMKOWE.length}${zle2}`); }
// Przelot: zdjęcie 2:1 powiększone s razy i obraz gry z kątem katKadru() muszą się pokrywać co do piksela, w każdym kształcie okna; komplet zdjęć ma dobry rozmiar.
{ const z = new Oko(), g = new Oko(); let blad = 0; for (const [W1, H1] of [[1440, 820], [2560, 1000], [900, 1100]]) for (const s of [1, 1.3, 1.7]) for (const K of Object.values(KADR)) {
    const v = { ...K, y: 0, az: 0, bok: 0 }, h = Math.max(H1, W1 / 2); z.ekran(2 * h, h); z.ustaw(v, FOV); g.ekran(W1, H1); g.ustaw(v, katKadru(W1, H1, s));
    for (const [x, y, q] of [[-150, 0, 60], [120, 40, -200], [30, 90, 10]]) { const a = z.rzut(K.x + x, y, K.z + q), b = g.rzut(K.x + x, y, K.z + q); blad = Math.max(blad, Math.abs((a[0] - h) * s - (b[0] - W1 / 2)), Math.abs((a[1] - h / 2) * s - (b[1] - H1 / 2))); } }
  ok(blad < 0.01, `zdjęcie przelotu pokrywa się z obrazem gry (błąd ${blad.toFixed(4)} px)`);
  const brak = []; for (const k of Object.keys(KADR)) for (const p of ['day', 'golden', 'night']) { const b = await readFile(`public/przelot/${k}-${p}.webp`).catch(() => null), i = b?.indexOf('VP8 ') ?? -1; if (i < 0 || (b.readUInt16LE(i + 14) & 0x3fff) !== 3200 || (b.readUInt16LE(i + 16) & 0x3fff) !== 1600) brak.push(`${k}-${p}`); } ok(!brak.length, `zdjęcia do przelotu: 6 sztuk 3200 × 1600${brak.map((q) => ` BRAK ${q}`)}`); }
console.log(zle ? `Błędy: ${zle}` : 'Mapa w porządku.'); process.exit(zle ? 1 : 0);
