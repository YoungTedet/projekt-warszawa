// Tester wywrotek rowerzystów i hulajnogistów (src/traffic/rower-upadek.js) w prawdziwym mieście, bez przeglądarki: rowery i hulajnogi z ruchu, chłopak „na brokuła” (scenki-krazy.js) i hulajnoga ze scenki 204.
// Sprawdza: przewraca się od każdej strony, kolejność etapów, powrót na trasę, brak NaN i skoków obrazu, omijanie leżącego, ruch za nim, sprzątanie po odejściu gracza. Argument: ile zderzeń na rodzaj; `--jezdnia` = tylko przypadki z końca i ruch na jezdni.
import { readFile } from 'node:fs/promises';
import { Traffic } from '../src/traffic/traffic.js';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { ustawWstawanie } from '../src/people/upadek.js';
import { Krazenie, torScenki, poWywrotce } from '../src/people/scenki-krazy.js';
import { SCENKI, Zdarzenie, naSwiat } from '../src/data/scenki.js';
import { naDrodze, naJezdni, WYWROTKA } from '../src/traffic/rower-upadek.js';

const JEZDNIA = process.argv.includes('--jezdnia'), ILE = +(process.argv[2] ?? 24) || 24, DT = 1 / 30; let bad = 0, q0 = 4241; const rnd = () => (q0 = (q0 * 16807) % 2147483647) / 2147483647, ok = (n, v, info = '') => { if (!v) bad++; console.log(`${v ? 'OK  ' : 'BŁĄD'} ${n}${info ? `: ${info}` : ''}`); };
ustawWstawanie(await readFile(new URL('../public/ruchy/wstawanie.bin', import.meta.url)));
const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), w = CollisionWorld.fromCity(city);
const T = new Traffic(city, { blocked: (x, z, y = 0) => w.hits(x, z, y, 0.18, 1.7), wall: (x, z, r, y = 0) => w.hits(x, z, y + 0.4, r, 1) }), F = T.walkers.fright; F.swiat = w; T.seen = (x, z) => Math.hypot(x - T.player.x, z - T.player.z) < 90;
const KOLEJNO = ['pada', 'idzie', 'podnosi', 'ustawia', 'wsiada'], kąty = [0, 45, 90, 135, 180, 225, 270, 315];
for (let i = 0; i < 200; i++) T.update(1 / 20, { x: 230, z: 70, y: 0, v: 0 });

// Gracz jedzie prosto w pojazd `b` z kierunku `kat` względem jego jazdy z prędkością `v`, a potem odsuwa się na 6 m. Zwraca przebieg albo null, gdy nie doszło do zderzenia.
function zderz(b, kat, v, deska, klatka = () => {}) {
  const a = b.ang + (kat * Math.PI) / 180, me = { x: b.x, z: b.z, y: 0, v, board: deska }, R = { etapy: [], czas: 0, nan: 0, skok: 0, skokM: 0, lean: 0, kolo: 0, suw: 0, obok: 9, strefa: 0 }; let x0 = b.x, z0 = b.z, trafil = false;
  for (let t = -0.4; t < 0.5 && !trafil; t += DT) { const u = b.x + Math.cos(b.ang) * b.v * DT, q = b.z + Math.sin(b.ang) * b.v * DT; me.x = u + Math.cos(a) * v * t; me.z = q + Math.sin(a) * v * t; const p0 = b.v; T.update(DT, me); klatka(); if (t < -0.2) b.v = Math.max(b.v, p0); /* rower nie zdąży wyhamować */ const h = T.hit(me.x, me.z, deska ? 0.3 : 0.35); if (h?.rower === b) { T.ped.x = Math.cos(a) * v; T.ped.z = Math.sin(a) * v; trafil = true; R.musk = v * Math.cos((kat * Math.PI) / 180) > 0 && kat === 0 && v - b.v < WYWROTKA.zblizenie; /* dogania go wolniej, niż on jedzie */ R.padl = T.potrac(b, deska); } }
  if (!trafil || !R.padl) return R; const G = { x: me.x, z: me.z }; x0 = b.x; z0 = b.z; let bx = b.x, bz = b.z, U = b.upadek, mx = U.L.c.x, mz = U.L.c.z, roll = b.roll; const X = b.x, Z = b.z;
  while (b.upadek && R.czas < 60) {
    if (R.czas < 1.2) { me.x = G.x - Math.cos(a) * R.czas * 5; me.z = G.z - Math.sin(a) * R.czas * 5; } T.update(DT, me); klatka(); R.czas += DT; if (!Number.isFinite(b.x + b.z + b.ang + b.lean + b.roll + b.crank + b.steer + b.up + U.L.c.x + U.L.c.z + U.L.c.ang + U.L.c.y)) { R.nan++; break; } if (!b.upadek) break;
    if (U.etap !== R.etapy.at(-1)) R.etapy.push(U.etap); const C = U.L.c; R.lean = Math.max(R.lean, Math.abs(b.lean)); if (Math.hypot(b.x - bx, b.z - bz) > 0.35) R.skok++; if (Math.hypot(C.x - mx, C.z - mz) > 0.35) R.skokM++; bx = b.x; bz = b.z; mx = C.x; mz = C.z;
    if (U.etap === 'pada') { if (R.czas < 1) R.kolo = Math.max(R.kolo, Math.abs(b.roll - roll)); R.suw = Math.hypot(b.x - X, b.z - Z); if (C && U.L.stage === 'pad' && U.L.pad?.etap === 'lezy') R.obok = Math.hypot(C.x - b.x, C.z - b.z); } if (R.czas > 1 && !T.walkers.close(b.x, b.z).some((o) => o.host === b)) R.strefa++; roll = b.roll;
  }
  R.po = { x: b.x, z: b.z, ang: b.ang }; return R;
}
// Zbiera wyniki prób jednego rodzaju; `wraca(b)` = ile metrów od swojego toru jest po 12 s i ile przejechał.
function ocen(nazwa, wszystkie, prob) {
  const W = wszystkie.filter((r) => !r.musk), P = W.filter((r) => r.padl), max = (k) => Math.max(...P.map((r) => r[k])), zle = P.filter((r) => { let i = -1; return !r.etapy.every((e) => { const j = KOLEJNO.indexOf(e); const good = j === i + 1 || (e === 'pada' && i >= 0); i = j; return good; }) || r.etapy.at(-1) !== 'wsiada'; });
  ok(`${nazwa}: zderzenie zawsze przewraca`, P.length === W.length && P.length >= prob * 0.6, `${P.length} z ${W.length} trafień, prób ${prob}, muśnięć od tyłu ${wszystkie.length - W.length}`); if (!P.length) return;
  ok(`${nazwa}: brak NaN`, !P.some((r) => r.nan)); ok(`${nazwa}: kolejność etapów`, !zle.length, zle.length ? zle[0].etapy.join(' > ') : KOLEJNO.join(' > '));
  ok(`${nazwa}: kładzie się na bok i sunie z obrotem kół`, P.every((r) => r.lean > 1.1 && r.kolo > 0.02) && max('suw') > 0.4 && max('suw') < 4.5, `przechył od ${Math.min(...P.map((r) => r.lean)).toFixed(2)}, poślizg do ${max('suw').toFixed(1)} m, człowiek od ${Math.min(...P.map((r) => r.obok)).toFixed(1)} m od pojazdu`);
  ok(`${nazwa}: bez skoków obrazu`, !P.some((r) => r.skok || r.skokM), `pojazd ${P.reduce((s, r) => s + r.skok, 0)}, człowiek ${P.reduce((s, r) => s + r.skokM, 0)}`); ok(`${nazwa}: leżący zajmuje miejsce`, !P.some((r) => r.strefa)); ok(`${nazwa}: wsiada w rozsądnym czasie`, max('czas') < 35, `${Math.min(...P.map((r) => r.czas)).toFixed(0)}–${max('czas').toFixed(0)} s`);
}
// Czy po wywrotce wrócił na trasę i jedzie; T.update z graczem 6 m obok.
function jedzie(b, me, klatka = () => {}) { let droga = 0, skok = 0; for (let t = 0; t < 12; t += DT) { const x = b.x, z = b.z; T.update(DT, me); klatka(); const d = Math.hypot(b.x - x, b.z - z); if (d > 0.5) skok++; else droga += d; } const D = naDrodze(b); return { droga, skok, bok: Math.hypot(b.x - D.x, b.z - D.z) }; }
const zla = (b) => b.upadek || b.onRoad || b.v < 2 || b.edge.length < 12 || b.s > b.edge.length - 6 || b.s < 4;

// ---------- rowery i hulajnogi w ruchu ----------
if (!JEZDNIA) for (const [nazwa, hul] of [['rowery', false], ['hulajnogi', true]]) {
  const W = [], P = []; let prob = 0; for (let i = 0; i < ILE; i++) {
    let b = null; for (let k = 0; k < 400 && !b; k++) { b = T.bikes.filter((o) => o.scooter === hul && !o.brokul && !zla(o))[Math.floor(rnd() * 5)] ?? null; if (!b) T.update(1 / 20, { x: 230, z: 70, y: 0, v: 0 }); } if (!b) continue;
    const v = [2.6, 4.5, 7, 9][i % 4], deska = i % 3 !== 2; T.player = { x: b.x - 6, z: b.z - 6, y: 0, v: 0 }; prob++; const r = zderz(b, kąty[i % 8], deska ? v : Math.min(6.5, v), deska); if (r.padl === undefined) continue; if (r.padl) { r.jedzie = jedzie(b, { x: b.x - Math.cos(b.ang) * 6, z: b.z - Math.sin(b.ang) * 6, y: 0, v: 0 }); P.push(r.jedzie); } W.push(r);
  }
  ocen(nazwa, W, prob); ok(`${nazwa}: odjeżdża swoją trasą`, P.filter((r) => r.droga > 4).length >= P.length * 0.8 && !P.some((r) => r.skok), `średnio ${(P.reduce((s, r) => s + r.droga, 0) / (P.length || 1)).toFixed(0)} m w 12 s, nie ruszyło ${P.filter((r) => r.droga <= 4).length}, skoków ${P.reduce((s, r) => s + r.skok, 0)}, od toru do ${Math.max(...P.map((r) => r.bok)).toFixed(1)} m`);
}

// ---------- chłopak „na brokuła” w mieście ----------
if (!JEZDNIA) {
  const b = T.bikes.find((q) => q.scooter), K = new Krazenie(T, b), W = [], P = []; K.wlacz(); const kl = () => K.krok(DT, T.walkers.people, T.player); let prob = 0;
  for (let i = 0; i < Math.ceil(ILE / 3); i++) { for (let k = 0; k < 4000 && zla(b); k++) { T.update(DT, { x: b.x + 30, z: b.z + 30, y: 0, v: 0 }); kl(); } if (zla(b)) continue; prob++; const r = zderz(b, kąty[(i * 3) % 8], 3 + (i % 4) * 2, true, kl); if (r.padl === undefined) continue; W.push(r); if (r.padl) P.push(jedzie(b, { x: b.x - Math.cos(b.ang) * 7, z: b.z - Math.sin(b.ang) * 7, y: 0, v: 0 }, kl)); }
  ocen('brokuł w mieście', W, prob); ok('brokuł w mieście: odjeżdża', P.filter((r) => r.droga > 4).length >= P.length * 0.7 && !P.some((r) => r.skok), P.map((r) => r.droga.toFixed(0)).join(' ') + ' m w 12 s');
}

// ---------- hulajnoga ze scenki 204 ----------
if (!JEZDNIA) {
  const S = SCENKI.find((q) => q.jazda), W = [], P = []; let prob = 0;
  for (const [i, faza] of ['czeka', 'jedzie', 'rozped', 'okrzyk', 'po', 'jedzie'].entries()) {
    const Z = new Zdarzenie(S), b = torScenki(S); T.kolowe.push(b); let lezal = false; const kl = () => { if (lezal && !b.upadek) poWywrotce(Z, b); lezal = !!b.upadek; if (lezal) return; if (Z.P.jedzie) Z.P.krok(DT, []); [b.x, b.z] = naSwiat(S, Z.P.q, Z.P.p); Object.assign(b, { ang: S.ang, v: Z.P.v, s: Z.P.q - S.jazda.od, off: Z.P.p }); };
    Z.faza = faza; if (faza !== 'czeka') Object.assign(Z.P, { jedzie: true, q: -14 + i * 3, v: 5 }); kl(); T.player = { x: b.x + 8, z: b.z + 8, y: 0, v: 0 }; prob++; const r = zderz(b, kąty[(i * 3) % 8], 3 + i, true, kl); if (r.padl === undefined) { T.kolowe.pop(); continue; } W.push(r); const q1 = Z.P.q; if (r.padl) { kl(); const q2 = Z.P.q; for (let t = 0; t < 8; t += DT) { T.update(DT, T.player); kl(); } P.push([Z.P.q - q2, Z.faza, faza]); } T.kolowe.splice(T.kolowe.indexOf(b), 1);
  }
  ocen('scenka 204', W, prob); ok('scenka 204: odjeżdża dalej po torze', P.length > 0 && P.every(([d, f, z]) => d > 5 && (['okrzyk', 'po'].includes(z) ? f === z : f === 'nic')), P.map(([d, f, z]) => `${z}→${f} ${d.toFixed(0)} m`).join(', '));
}

// Uderzenie z boku bez podjeżdżania i miejsce obok jezdni, z którego gracz nie zatrzymuje aut.
const uderz = (b, v = 6) => { const kx = Math.cos(b.ang + 1.5), kz = Math.sin(b.ang + 1.5); T.player = { x: b.x - kx * 0.4, z: b.z - kz * 0.4, y: 0, v: 0 }; T.ped.x = kx * v; T.ped.z = kz * v; return T.potrac(b, true); };
const zBoku = (X, Z) => { for (let R = 8; R < 60; R += 2) for (let i = 0; i < 24; i++) { const x = X + Math.cos(i * 0.2618) * R, z = Z + Math.sin(i * 0.2618) * R; if (![[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]].some(([p, q]) => naJezdni(T, x + p, z + q))) return { x, z, y: 0, v: 0 }; } return { x: X + 60, z: Z, y: 0, v: 0 }; };
// ---------- lekkie trącenie, wolny gracz, drugie zderzenie, sprzątanie ----------
{
  const wez = () => { let b; for (let k = 0; k < 2000 && !(b = T.bikes.find((o) => !o.brokul && !zla(o))); k++) T.update(DT, { x: 230, z: 70, y: 0, v: 0 }); return b; };
  let b = wez(); T.player = { x: b.x - 6, z: b.z - 6, y: 0, v: 0 }; const wolno = zderz(b, 90, 1.5, false); ok('idący krokiem nikogo nie przewraca', !wolno.padl);
  b = wez(); const padl = uderz(b); for (let t = 0; t < 40 && b.upadek && b.upadek.etap !== 'podnosi'; t += DT) T.update(DT, { x: b.x + 6, z: b.z + 6, y: 0, v: 0 });
  const etap = b.upadek?.etap, P = b.kto, dotyk = F.touch(P.x, P.z, 0), L = F.knock(P, { v: 5, ux: 1, uz: 0, x: P.x - 0.4, z: P.z, rag: null }); T.update(DT, { x: b.x + 6, z: b.z + 6, y: 0, v: 0 }); ok('deska może wjechać w niego drugi raz', padl && etap === 'podnosi' && dotyk === P && !!L && b.upadek?.etap === 'pada', `${etap} → ${b.upadek?.etap}`);
  for (let i = 0; i < 40; i++) T.update(DT, { x: b.x + 400, z: b.z, y: 0, v: 0 }); ok('gracz daleko: stan wyczyszczony', !b.upadek && !P.leap && !F.goscie.some((o) => o === P || o.host === b) && Math.hypot(b.x - naDrodze(b).x, b.z - naDrodze(b).z) < 0.6 && Math.abs(b.lean) < 0.35, `upadek ${b.upadek?.etap ?? 'brak'}, przechył ${b.lean.toFixed(2)}`);
}

// ---------- ruch za leżącym na jezdni ----------
{
  let czeka = 0, szukane = 0, prob = 0, ruszyli = 0, wpadl = 0, najdluzej = 0, najech = 9; for (let i = 0; i < 8; i++) {
    let b = null; for (let k = 0; k < 6000 && !(b = T.bikes.find((o) => !o.upadek && !o.brokul && naJezdni(T, o.x, o.z) && o.v > 1)); k++) T.update(DT, { x: 230 + (i % 2) * 100, z: 70 + (i % 3) * 60, y: 0, v: 0 }); if (!b) continue;
    szukane++; if (!uderz(b)) continue; prob++; const me = zBoku(b.x, b.z), stali = new Set(); let t = 0; const X = b.x, Z = b.z;
    for (; t < 60 && b.upadek; t += DT) { T.update(DT, me); for (const c of T.cars) if (!c.away && Math.hypot(c.fx - X, c.fz - Z) < 14) { if (c.v < 0.3) stali.add(c); if (t > 3 && b.upadek) { const dx = b.x - c.fx, dz = b.z - c.fz, u = dx * Math.cos(c.ang) + dz * Math.sin(c.ang), q = Math.abs(dz * Math.cos(c.ang) - dx * Math.sin(c.ang)); if (c.v > 1 && u < -0.3 && u > -c.kind.length && q < c.kind.width / 2) wpadl++; } } } najdluzej = Math.max(najdluzej, t);
    const przed = [...stali].map((c) => [c, c.fx, c.fz]); for (let s = 0; s < 75; s += DT) T.update(DT, me); czeka += przed.length; const nadal = przed.filter(([c, x, z]) => !c.away && Math.hypot(c.fx - x, c.fz - z) <= 3); ruszyli += przed.length - nadal.length; for (const [c] of nadal) console.log(`   stoi ${c.kind.id} ${c.fx.toFixed(0)},${c.fz.toFixed(0)}, ${c.stuck.toFixed(0)} s, wywrotka w ${X.toFixed(0)},${Z.toFixed(0)}`);
  }
  ok('na jezdni leży krótko', prob > 0 && najdluzej < 30, `${prob} z ${szukane} prób, najdłużej ${najdluzej.toFixed(0)} s`); ok('auta za nim ruszają', ruszyli === czeka, `${ruszyli} z ${czeka} czekających`); ok('auta po nim nie jeżdżą', wpadl === 0, `klatek ${wpadl}`);
}
ok('nikt nie leży na zawsze', !T.kolowe.some((b) => b.upadek) && !F.goscie.some((o) => o.host?.kto || T.bikes.some((b) => b.kto === o)), `przechył leżącego ${WYWROTKA.lezy.join('/')}`);
console.log(bad ? `BŁĘDY: ${bad}` : 'Wywrotki w porządku'); process.exitCode = bad ? 1 : 0;
