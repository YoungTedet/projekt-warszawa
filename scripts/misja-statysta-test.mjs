// Misja „Statysta” bez przeglądarki: teksty, miejsca na placu, ujęcia pieszo grane przez boty i zadania na desce. node scripts/misja-statysta-test.mjs
import { readFile } from 'node:fs/promises';
import * as M from '../src/misje/statysta/miejsce.js';
import * as K from '../src/misje/statysta/kwestie.js';
import { BIEG, DUBLE, GUZIKI, Golab, Jazda, KROK, KROKI, Miny, PTAK, Spacer, luz, zaplata } from '../src/misje/statysta/scenariusz.js';
import { KARTY } from '../src/karty/dane.js';
let zle = 0; const ok = (co, w, ile = '') => { if (!w) zle++; console.log(`${w ? 'ok ' : 'ZLE'} ${co}${ile === '' ? '' : `: ${ile}`}`); };
const KIMY = ['kasa', 'swiezak', 'zawodowiec'], DT = 1 / 60;

// ---------- teksty ----------
{ const t = []; const zbierz = (o) => { if (typeof o === 'string') t.push(o); else if (typeof o === 'function') zbierz(o('X', 1)); else if (o && typeof o === 'object') Object.values(o).forEach(zbierz); }; for (const k in K) if (/^[A-Z]/.test(k)) zbierz(K[k]);
  const dlugie = t.filter((q) => /[—–]/.test(q)), nudne = t.filter((q) => q.length > 150); ok('teksty bez długich kresek i bez wykładów', !dlugie.length && !nudne.length, dlugie.concat(nudne)[0] ?? `${t.length} kwestii`);
  const w = Object.values(K.WYBOR); ok('przed każdym nowym ujęciem gracz wybiera, co powie Oskar', DUBLE.slice(1).every((d) => (K.WYBOR[d.id]?.length ?? 0) >= 2) && K.KIM.length >= 2, w.length); }

// ---------- miejsca ----------
{ const { applyLandmarks } = await import('../src/landmarks/registry.js'), { CollisionWorld } = await import('../src/player/collision.js'), { Kerbs } = await import('../src/skate/kerbs.js'), city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), W = CollisionWorld.fromCity(city), wolne = (p, r = 0.3) => !W.hits(...M.w(...p), 0, r, 1.7);
  const l = [...Object.values(M.AKTORZY), ...Object.values(M.EKIPA), M.ROZMOWA, M.DESKA_LEZY, M.KAMERA.p, ...M.SPRZET.lampy, M.SPRZET.krzeslo, M.SPRZET.stolek]; ok('ekipa, sprzęt i rozmowa stoją na wolnym', l.every((p) => wolne(p)), l.length);
  let n = 0; for (let u = M.START + 0.6; u > -13; u -= 0.2) if (!wolne([u, M.TOR])) n++; ok('tor przechodnia jest pusty', !n); n = 0; for (let u = M.NAJAZD[0]; u > -14.5; u -= 0.2) if (!wolne([u, M.NAJAZD[1]], 0.25)) n++; ok('najazd na desce i miejsce na kartony są puste', !n);
  const kerbs = new Kerbs(city.tiles), kr = () => { let i = 0; for (let u = 17; u > -13; u -= 0.4) if (kerbs.cross(...M.w(u, 1.35), ...M.w(u - 0.4, 1.35))) i++; return i; }, przed = kr(), zdejmij = M.polozKlin(kerbs), z = kr(); let skok = 0, h = 0; for (let u = -8; u > -11; u -= 0.05) { const q = kerbs.height(...M.w(u, 1.35)); skok = Math.max(skok, q - h); h = q; } zdejmij(); ok('klin przykrywa krawężnik tylko w czasie ujęcia', przed === 1 && z === 0 && kr() === 1, `${przed}, ${z}`); ok('klin wznosi się łagodnie', skok < 0.02, `najwyżej ${(skok * 100).toFixed(1)} cm na 5 cm`); }
ok('krzyżyk i okruszki są w kadrze, a start poza nim', [M.ZNAK, ...M.OKRUSZKI].every((u) => M.widac(u)) && !M.widac(M.START));
ok('kartony są w kadrze', M.widac(M.KARTONY.u, M.KARTONY.v));

// ---------- pieszo ----------
const graj = (U, bot, u0 = M.START) => { let u = u0; for (let i = 0; i < 60 * 90; i++) { const s = bot(U, u) ?? {}; u += (s.v ?? 0) * DT; const r = U.krok(DT, { u, v: 0, ...s }); if (r) return r.co === 'dobrze' ? 'dobrze' : r.powod; } return 'bez końca'; };
const spacer = (op = 0, v = KROK) => (U) => ({ v: U.t > U.wejscie.t0 + 0.35 + op ? -v : 0 });
// Idzie, a gdy jest za szybki na krzyżyk, zwalnia.
const przechodzien = (U, u) => { if (U.t < U.wejscie.t0 + 0.4 && u - KROK * 0.4 <= M.BRZEG) return { v: 0 }; if (U.minal) return { v: -KROK }; const zostalo = (U.znak.t0 + 0.3 - U.t); return { v: U.wszedl && zostalo > 0 ? -Math.max(0.35, Math.min(KROK, (u - M.ZNAK) / zostalo)) : -KROK }; };
const mim = (myli = false) => (U, u) => { if (!U.wszedl && U.t < U.wejscie.t0 + 0.3) return { v: 0 }; if (Math.abs(u - M.ZNAK) > 0.2) return { v: u > M.ZNAK ? -KROK : KROK }; const q = U.teraz; return { v: 0, mina: q && U.t > q.t0 + 0.8 ? (myli ? GUZIKI.find((g) => g !== q.id) : q.id) : null }; };
const ptak = (slepy = false) => { let klik = 0; return (U, u) => { if (!slepy && (U.patrzy || U.uwaga)) return { v: 0 }; if (U.dziob > 0) return { v: 0 }; const o = U.przy(u); if (o && Math.abs(o.u - (u - 0.42)) < 0.25) return { v: 0, dziobie: klik++ % 6 === 0 }; return { v: -PTAK }; }; };
for (const kim of KIMY) {
  const a = graj(new Spacer({ kim }), przechodzien), b = [0, 0.3, 0.6, 0.9].map((s) => graj(new Miny({ kim, miny: 'duch' }, () => s), mim())), c = graj(new Golab({ kim, golab: 'glodny' }), ptak(), M.OKRUSZKI[0] + 1.2);
  ok(`${kim}: uważny gracz przechodzi wszystkie ujęcia pieszo`, a === 'dobrze' && b.every((q) => q === 'dobrze') && c === 'dobrze', [a, ...b, c].join(' '));
}
ok('kto wejdzie za wcześnie albo zaśpi, słyszy „stop”', graj(new Spacer({}), () => ({ v: -KROK })) === 'zaWczesnie' && graj(new Spacer({}), () => ({ v: 0 })) === 'zaPozno');
ok('bieg, zła mina i ruszający się gołąb też psują ujęcie', graj(new Spacer({}), spacer(0, BIEG)) === 'bieg' && graj(new Miny({}), mim(true)) === 'zlaMina' && graj(new Golab({ golab: 'glodny' }), ptak(true), M.OKRUSZKI[0] + 1.2) === 'zdradzil');
ok('dla każdego powodu „stop” jest kwestia reżysera', ['zaWczesnie', 'zaPozno', 'bieg', 'stoi', 'minal', 'niedoszedl', 'nieWyszedl', 'zlaMina', 'bezMiny', 'nieNaZnaku', 'zdradzil', 'glodny', 'gleba', 'bezSkoku', 'zszedl'].every((p) => K.STOP[p]?.length), Object.keys(K.STOP).length);

// ---------- deska ----------
const trik = (J, ids, u = -4, v = 1.35) => J.zdarzenie('land', { ids }, u, v);
{ const J = new Jazda('skok', { skok: 'flip' }); ok('flip na życzenie: ollie nie wystarcza, kickflip tak', !trik(J, ['ollie']) && trik(J, ['kick'])?.co === 'dobrze'); ok('trik poza kadrem się nie liczy', trik(new Jazda('skok', {}), ['ollie'], 12)?.co === 'pozaKadrem'); }
{ const D = { slizg: '5050', trik: 'ollie', flip: 'kick', manual: 'manual', obrot: 'fs180' }; let l = 0; for (const sekwencja of ['latwa', 'srednia', 'trudna']) { const J = new Jazda('sekwencja', { sekwencja }), kol = J.kroki.map((q) => D[q.k]); let r; const linia = []; for (const id of kol) { linia.push(id); r = trik(J, linia); } const R = new Jazda('sekwencja', { sekwencja }); let s; for (const id of kol) { s = trik(R, [id]); R.zdarzenie('commit', {}, -4, 1.35); } const O = new Jazda('sekwencja', { sekwencja }), odwrotnie = trik(O, [...kol].reverse()); if (r?.co === 'dobrze' && s?.co === 'dobrze' && odwrotnie?.co !== 'dobrze') l++; } ok('sekwencje: liczą się w linii i osobno, ale tylko po kolei', l === 3, `${l} z 3`); }
{ const J = new Jazda('kartony', {}), k = [M.KARTONY.u + 1.4, 1.35]; ok('kartony: najpierw wyskok, potem gleba w stosie', J.zdarzenie('pop', {}, 0, 1.35)?.co === 'krok' && J.zdarzenie('bail', {}, ...k)?.co === 'dobrze'); ok('kartony bez wyskoku i gleba obok to „stop”', new Jazda('kartony', {}).zdarzenie('bail', {}, ...k)?.powod === 'bezSkoku' && new Jazda('kartony', {}).zdarzenie('bail', {}, 5, 1.35)?.powod === 'gleba'); }
{ const { howto } = await import('../src/skate/tricks.js'); void howto; ok('każdy krok ma nazwę i sposób zaliczenia', Object.values(KROKI).every((k) => k.nazwa && (k.id?.length || k.na))); }

// ---------- nagroda ----------
{ const naj = zaplata({ kim: 'zawodowiec', miny: 'duch', skok: 'flip', golab: 'glodny', sekwencja: 'trudna', kartony: 'zFlipem' }), min = zaplata({ kim: 'swiezak' }); ok('trudniejsze wybory płacą więcej, a świeżak ma luźniej', naj > min + 60 && luz({ kim: 'swiezak' }) > luz({ kim: 'zawodowiec' }), `${min} do ${naj} zł`); ok('karta „Statysta” jest tylko z tej misji', KARTY.statysta?.zMisji === 'Statysta'); }
console.log(zle ? `${zle} błędów` : 'wszystko w porządku'); process.exit(zle ? 1 : 0);
