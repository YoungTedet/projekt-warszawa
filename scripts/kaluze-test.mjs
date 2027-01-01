// Kałuże: leżą tam, gdzie woda naprawdę zostaje, i zwalniają deskę. Uruchom: node scripts/kaluze-test.mjs
import { readFile } from 'node:fs/promises';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { pads } from '../src/data/fountains.js';
import { wodotryski, Kaluze, RODZAJ, KSZTALT, ZAPAS, brzeg, glebia } from '../src/data/kaluze.js';
import { Ground, rect } from '../src/data/placement.js';
import { Places } from '../src/audio-places.js';
import { unpack } from '../src/data/load.js';
import { inPolygon, distToSegment } from '../src/geo/polygon.js';
import { CollisionWorld } from '../src/player/collision.js';
import { Kerbs } from '../src/skate/kerbs.js';
import { Skater } from '../src/skate/skater.js';
import { placeSpots } from '../src/skate/spots.js';
import { hasZagroda, toWorld, FRAME } from '../src/skate/zagroda.js';

let failed = 0; const ok = (what, good, info = '') => { if (!good) failed++; console.log(`${good ? 'OK  ' : 'BŁĄD'} ${what}${info ? `: ${info}` : ''}`); };
const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), list = city.kaluze, tiles = Object.values(city.tiles), at = (q) => `${q.x.toFixed(0)}, ${q.z.toFixed(0)}`;
const ile = Object.values(RODZAJ).filter((k) => k < RODZAJ.PLYTA).map((k) => list.filter((q) => q.k === k).length); let ulice = 0; for (const t of tiles) for (const r of t.roads) { const p = unpack(r.p); for (let i = 1; i < p.length; i++) ulice += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); }
ok('kałuż jest niewiele, ale w całym mieście', list.length > 180 && list.length < 340 && ile.every((n) => n >= 10), `${list.length} na ${(ulice / 1000).toFixed(0)} km ulic; krawężnik, koleiny, skraj alejki, dołki: ${ile.join(', ')}`);
const pola = new Set(list.map((q) => `${Math.floor(q.x / 250)},${Math.floor(q.z / 250)}`)); ok('są w każdej części mapy', pola.size >= 22, `${pola.size} pól 250 m`);
const pary = list.flatMap((a, i) => list.slice(i + 1).filter((b) => !(a.k === RODZAJ.KOLEINA && b.k === a.k) && Math.hypot(a.x - b.x, a.z - b.z) < 40)); ok('nie tłoczą się', !pary.length, `${pary.length} bliżej niż 40 m`);
{ const w = wodotryski(pads(city)), m = new Kaluze([...w]), p = w.find((q) => q.k === RODZAJ.PLYTA); ok('wodotrysk w Pasażu Wiecha: woda na płytach, sucho na kratce i obok', p && m.at(p.x, p.z) > 0.3 && m.at(p.x + Math.cos(p.a) * (p.L - 0.1), p.z + Math.sin(p.a) * (p.L - 0.1)) > 0 && m.at(p.x + Math.cos(p.a) * (p.L + 0.1), p.z + Math.sin(p.a) * (p.L + 0.1)) === 0, p && `${(p.L * 2).toFixed(1)} × ${(p.W * 2).toFixed(1)} m`); }
const again = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))).kaluze; ok('zawsze w tych samych miejscach', JSON.stringify(again) === JSON.stringify(list));

// Punkty wody co kilkanaście centymetrów (bez 12 cm przy samym kamieniu, gdzie w danych zaczyna się już trawnik): nic nad nimi, nic w nich, żadnych torów ani pasów.
const woda = (q) => { const o = []; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const u = (i / 6) * q.L * ZAPAS, v = (j / 6) * q.W * ZAPAS, x = q.x + u * Math.cos(q.a) - v * Math.sin(q.a), z = q.z + u * Math.sin(q.a) + v * Math.cos(q.a); if (glebia(q, x, z) > 0.03 && (q.k !== RODZAJ.KRAWEZNIK || v > 0.12)) o.push([x, z]); } return o; };
const dachy = [...tiles.flatMap((t) => t.buildings.map((b) => [unpack(b.r[0])])), ...(city.solids ?? []).filter((s) => s.y1 > 0.3).map((s) => s.rings)], places = new Places(city), pasy = tiles.flatMap((t) => t.paths.filter((p) => p.x).map((p) => ({ p: unpack(p.p), h: p.w / 200 }))), zle = { dach: [], tor: [], pasy: [], trawa: [] };
for (const q of list) for (const [x, z] of woda(q)) {
  if (dachy.some((r) => Math.abs(r[0][0][0] - x) < 160 && Math.abs(r[0][0][1] - z) < 160 && inPolygon(x, z, r))) zle.dach.push(at(q)); const w = places.at(x, z); if (w === 'szyna') zle.tor.push(at(q)); if (w === 'trawa' || w === 'drewno') zle.trawa.push(at(q));
  if (pasy.some(({ p, h }) => p.some((_, i) => i && distToSegment(x, z, ...p[i - 1], ...p[i]) < h))) zle.pasy.push(at(q));
}
for (const [k, what] of [['dach', 'żadna nie leży pod dachem ani w budynku'], ['tor', 'żadna nie leży na torach'], ['pasy', 'żadna nie leży na przejściu'], ['trawa', 'żadna nie wchodzi na trawnik ani na drewno skateparku']]) { const l = [...new Set(zle[k])]; ok(what, !l.length, l.slice(0, 5).join('; ')); }
const g = new Ground(city), kerbs = new Kerbs(city.tiles), meble = list.filter((q) => { const v0 = q.k === RODZAJ.KRAWEZNIK ? 0.05 : -q.W, w = g.hit(rect(q.x, q.z, q.a, [-q.L, q.L, v0, q.W]), (x) => /jezdnia|droga|parking|krawężnik/.test(x)); return w && !/auto/.test(w); }); ok('nic nie stoi w wodzie', !meble.length, meble.slice(0, 5).map(at).join('; '));
const krawe = list.filter((q) => q.k === RODZAJ.KRAWEZNIK), daleko = krawe.filter((q) => [-0.9, 0, 0.9].some((k) => { const x = q.x + Math.cos(q.a) * q.L * k, z = q.z + Math.sin(q.a) * q.L * k; return !(kerbs.near(x, z) ?? []).some((s) => distToSegment(x, z, s.ax, s.az, s.ax + s.ux * s.L, s.az + s.uz * s.L) < 0.09 && Math.min(s.ha, s.hb) > 0.05); })); ok('kałuże przy krawężniku dotykają kamienia na całej długości', !daleko.length, daleko.slice(0, 5).map(at).join('; '));
const jezdnia = krawe.filter((q) => places.at(q.x - Math.sin(q.a) * q.W * 0.6, q.z + Math.cos(q.a) * q.W * 0.6) !== 'asfalt'); ok('i leżą po stronie jezdni', jezdnia.length < krawe.length * 0.03, `${jezdnia.length} z ${krawe.length} poza asfaltem`);

const gl = new Function('th', 's', `const sin = Math.sin; return ${KSZTALT.match(/return ([^;]+);/)[1]}`); let roznica = 0; for (let i = 0; i < 500; i++) roznica = Math.max(roznica, Math.abs(gl(i * 0.013, i / 500) - brzeg(i * 0.013, i / 500))); ok('brzeg na ekranie i w fizyce to ten sam wzór', roznica < 1e-9);
const zasieg = Math.max(...Array.from({ length: 4000 }, (_, i) => brzeg((i % 80) * 0.0785, Math.floor(i / 80) / 50))); ok('siatka mieści cały brzeg', zasieg <= ZAPAS, `${zasieg.toFixed(3)} z ${ZAPAS}`);

// Deska: ta sama jazda na sucho i przez wodę.
const world = CollisionWorld.fromCity(city), none = { fwd: 0, back: 0, side: 0, crouch: 0 }, K = new Kaluze(list), DT = 1 / 120;
const jazda = (q, v, mokro, y = 0) => { const an = q.a, bok = q.k === RODZAJ.KRAWEZNIK ? q.W * 0.55 : 0, x = q.x - Math.sin(an) * bok, z = q.z + Math.cos(an) * bok; let plusk = 0; const s = new Skater(world, [], (t) => { if (t === 'splash') plusk++; }); s.place(x - Math.cos(an) * (q.L + 1), z - Math.sin(an) * (q.L + 1), Math.atan2(-Math.cos(an), -Math.sin(an))); s.v = v; if (y) s.y = y; if (mokro) s.water = (a, b) => K.at(a, b); let d = 0, n = 0; while (d < 2 * q.L + 2 && n++ < 3000 && s.state === 'roll') { s.update(none, DT); d += s.v * DT; } return { v: s.v, plusk, s, n }; };
const duze = list.filter((q) => q.L > 0.9 && q.W > 0.45 && !world.hits(q.x, q.z, 0, 0.4, 1.7)).slice(0, 40), wyn = duze.map((q) => [q, jazda(q, 6.5, false), jazda(q, 6.5, true)]).filter(([, a]) => a.s.state === 'roll'), strata = wyn.map(([, a, b]) => 1 - b.v / a.v).sort((a, b) => a - b);
ok('kałuża zwalnia deskę', strata.length > 20 && strata[0] > 0.1 && strata.at(-1) < 0.75, `${strata.length} przejazdów z 6,5 m/s, strata ${Math.round(strata[0] * 100)}–${Math.round(strata.at(-1) * 100)}%, środkowa ${Math.round(strata[strata.length >> 1] * 100)}%`);
ok('jeden rozbryzg na wjazd', wyn.every(([, a, b]) => a.plusk === 0 && b.plusk >= 1 && b.plusk <= 2), `najwyżej ${Math.max(...wyn.map(([, , b]) => b.plusk))}`);
const wolno = duze.slice(0, 12).map((q) => jazda(q, 1.6, true)).filter((r) => r.s.state === 'roll'); ok('nawet wolna deska nie grzęźnie', wolno.every((r) => r.v > 0.2), `najwolniej ${Math.min(...wolno.map((r) => r.v)).toFixed(2)} m/s`); // najdłuższa kałuża (6 m) na nowym pasie mapy zostawia 0,27 m/s
const spots = placeSpots(hasZagroda(city.bounds) ? { toWorld, angle: FRAME.angle } : null), mokre = spots.filter((q) => { const [x, z, yaw] = q.start; for (let d = 0; d < 14; d += 0.25) if (K.at(x - Math.sin(yaw) * d, z - Math.cos(yaw) * d) > 0) return true; return false; }); ok('rozbiegi wyzwań są suche', !mokre.length, mokre.map((q) => q.id).join(', '));
console.log(failed ? `Błędów: ${failed}` : 'Kałuże: wszystko dobrze'); process.exitCode = failed ? 1 : 0;
