// Hulajnogi na wynajem (src/player/najem.js): wypożyczenie, ogranicznik prędkości, jazda po całym mieście i oddanie w dowolnym miejscu. Bez przeglądarki.
import { readFile } from 'node:fs/promises';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { Rzeczy } from '../src/player/rzeczy.js';
import { NAJEM, ogranicz, przyHulajnodze } from '../src/player/najem-zasady.js';
import { Jazda } from '../src/misje/wyscig/jazda.js';
import { slupki } from '../src/misje/wyscig/slupki.js';
import { Places } from '../src/audio-places.js';
let bad = 0; const ok = (name, v, x = '') => { if (!v) bad++; console.log(v ? 'OK  ' : 'BŁĄD', name, x); }, DT = 1 / 60, { hypot, cos, sin, abs, PI } = Math;
const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), world = CollisionWorld.fromCity(city), R = new Rzeczy(city, world), P = new Places(city), S = slupki(city), J = new Jazda(world, P, S); J.dno = -Infinity;
const w = (o = {}) => ({ gaz: 0, ham: 0, sk: 0, ...o }), H = R.hulajnogi;

// 1. Każdą hulajnogę da się wypożyczyć z któregoś boku i ruszyć nią.
{ let zasieg = 0, rusza = 0, stoi = []; for (const h of H) {
  let me = null; for (let k = 0; k < 8 && !me; k++) { const a = h.a + PI / 2 + (k * PI) / 4, x = h.x + cos(a) * 0.95, z = h.z + sin(a) * 0.95; if (!world.hits(x, z, 0, 0.3, 1.7)) me = { x, z, y: 0 }; } if (me && przyHulajnodze(R, me, Math.atan2(-(h.x - me.x), -(h.z - me.z)))) zasieg++;
  R.wypozycz(h); let jest = 0; for (const o of [0, 0.7, -0.7, PI, PI / 2, -PI / 2]) { J.staw(h.x, h.z, h.a + o); for (let i = 0; i < 150; i++) J.krok(DT, w({ gaz: ogranicz(1, J.v) })); jest = Math.max(jest, hypot(J.x - h.x, J.z - h.z)); if (jest > 3) break; } if (jest > 3) rusza++; else stoi.push([h.x, h.z, +jest.toFixed(1)]); R.wstan(h); }
ok('do hulajnogi da się podejść', zasieg >= H.length * 0.97, `${zasieg} z ${H.length}`); ok('da się nią odjechać', rusza >= H.length * 0.98, `${rusza} z ${H.length} ${JSON.stringify(stoi.slice(0, 5))}`); }

// 2. Ogranicznik: na prostej dojeżdża do ok. 30 km/h i nie więcej.
{ let v = 0; J.staw(-20, -330, 0); const W = J.W, siatka = J.siatka; J.W = { ...W, move: (p, dx, dz) => { p.x += dx; p.z += dz; }, floor: () => 0, hits: () => false }; J.P = { at: () => 'asfalt' }; J.siatka = new Map(); for (let i = 0; i < 900; i++) { J.krok(DT, w({ gaz: ogranicz(1, J.v) })); v = Math.max(v, J.v); } J.W = W; J.siatka = siatka; J.P = P; ok('jedzie 28-31 km/h', v * 3.6 > 28 && v * 3.6 < 31, `${(v * 3.6).toFixed(1)} km/h`); }

// 3. Błądzenie po mieście: nic się nie psuje i nigdy nie kończy w ścianie.
{ let nan = 0, wScianie = 0, km = 0, gleby = 0, s = 5; const los = () => (s = (s * 16807) % 2147483647) / 2147483647; J.zdarza = (co) => { if (co === 'gleba') gleby++; }; for (const h of H.filter((_, i) => i % 9 === 0)) { R.wypozycz(h); J.staw(h.x, h.z, h.a); let sk = 0; for (let i = 0; i < 60 * 40; i++) { if (i % 40 === 0) sk = (los() - 0.5) * 1.6; J.krok(DT, w({ gaz: ogranicz(abs(J.v) < 0.3 && i % 240 < 90 ? 0 : 1, J.v), ham: abs(J.v) < 0.4 && i % 240 < 90 ? 1 : 0, sk, slizg: i % 700 > 650, skok: i % 330 === 0 })); if (![J.x, J.y, J.z, J.v, J.ang].every(Number.isFinite)) { nan++; break; } } km += J.droga / 1000; if (world.hits(J.x, J.z, J.y + 0.05, 0.1, 1.2)) wScianie++; J.droga = 0; R.wstan(h); }
ok('jazda bez błędów liczb', nan === 0, nan); ok('nie kończy w ścianie', wScianie === 0, wScianie); ok('przejechała kawał miasta', km > 2, `${km.toFixed(1)} km, gleb ${gleby}`); }

// 4. Oddanie: stoi w nowym miejscu, ma tam kolizję, da się ją znowu wziąć i przewrócić, a po czasie wraca do siebie.
{ const h = H[3], dom = [...h.dom], stara = h.solid; R.wypozycz(h); ok('wypożyczona znika z chodnika', stara.off && h.stan === 'jedzie' && R.najblizsza(h.x, h.z) !== h); const p = [203, -262]; R.zostaw(h, p[0], p[1], 0, 1); h.oplacona = true;
  ok('stoi tam, gdzie ją zostawiono', h.x === p[0] && world.hits(p[0], p[1], 0, 0.05, 0.5, 0, 0.05) && R.najblizsza(p[0] + 0.4, p[1]) === h); R.tracona(h, 4, 0); for (let i = 0; i < 240; i++) R.step(DT, { x: p[0] + 5, z: p[1] }); ok('zostawiona też się przewraca', h.stan === 'leży'); R.wypozycz(h); R.zostaw(h, p[0], p[1], 0, 1);
  for (let i = 0; i < 700; i++) R.step(1, { x: p[0] + 5, z: p[1] }); ok('przy graczu zostaje na miejscu', h.x === p[0] && h.oplacona); for (let i = 0; i < 700; i++) R.step(1, { x: 1e5, z: 0 }); ok('daleko od gracza wraca na swoje miejsce', h.x === dom[0] && h.z === dom[1] && h.solid === stara && !stara.off && !h.poza && !h.oplacona && !R.ruch.has(h)); ok('nowe miejsce jest znowu wolne', !world.hits(p[0], p[1], 0, 0.05, 0.5, 0, 0.05)); }
ok('cena i zasięg', NAJEM.cena > 0 && NAJEM.siega < 1.5);
console.log(bad ? `\n${bad} błędów` : '\nWszystko działa'); process.exit(bad ? 1 : 0);
