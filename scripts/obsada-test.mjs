// Tester obsady: 238 osób z Przymiarki-15, trzy dołożone (I01–I03) i 55 osób ze zdjęć z Pinteresta (A04–H25) w plikach i w spisie, limity siatek, przydział ról, rowery z właścicielami oraz to, że gra nie używa już dawnych ludzi.
// `node scripts/obsada-test.mjs [folder wydania]` sprawdza też gotowe wydanie (dist).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'; import { dirname, relative, resolve } from 'node:path'; import { fileURLToPath } from 'node:url';
import { plik } from './osoba.mjs';
import { Obsada, OSOBY, NUMER, STALI, GRACZ } from '../src/people/obsada.js';
import { person } from '../src/people/wardrobe.js';
import { MAX_V, MAX_I } from '../src/people/miasto.js';
import { hash } from '../src/people/roles.js';
const root = fileURLToPath(new URL('..', import.meta.url)), ILE = 296, WLASCICIELE = ['D09', 'D10', 'D14', 'D15', 'B07']; let zle = 0; const ma = (ok, co) => { console.log(`${ok ? 'OK  ' : 'BŁĄD'} ${co}`); if (!ok) zle++; };

// 1. Spis i pliki.
{
  const oczekiwane = [...Array.from({ length: 200 }, (_, i) => `M${String(i + 1).padStart(3, '0')}`)], id = new Set(OSOBY.map((o) => o.id)); ma(OSOBY.length === ILE && id.size === ILE, `osób w spisie ${OSOBY.length}, różnych ID ${id.size}`);
  const brak = oczekiwane.filter((q) => !id.has(q)); ma(!brak.length && [...id].filter((q) => !/^M\d{3}$/.test(q)).length === 96, `profile M001–M200 w komplecie (brak ${brak.length}), projektów indywidualnych ${[...id].filter((q) => !/^M\d{3}$/.test(q)).length}`);
  const { info } = plik('miasto.dat'); ma(info.osoby.length === OSOBY.length && info.osoby.every((o, i) => o.id === OSOBY[i].id), 'miasto.dat ma te same osoby w tej samej kolejności');
  const pliki = new Set(readdirSync(`${root}public/miasto/m`)), bez = OSOBY.filter((o) => !pliki.has(`${o.id}.dat`)).map((o) => o.id); ma(!bez.length, `każda osoba ma siatkę z bliska (brak: ${bez.slice(0, 8).join(', ') || 'żadnej'})`);
  const obce = [...pliki].filter((f) => f.endsWith('.dat') && !NUMER.has(f.slice(0, -4)) && ![GRACZ, `${GRACZ}-1`, `${GRACZ}-2`].includes(f.slice(0, -4))), obrazy = Array.from({ length: info.obrazy }, (_, i) => (i < info.obrazy - (info.nowe ?? 0) ? `t${i + 1}.ktx2` : `n${i + 1 - info.obrazy + info.nowe}.ktx2`)).filter((f) => !pliki.has(f)); ma(!obce.length && !obrazy.length, `bez plików spoza spisu (${obce.length}), obrazy ${info.obrazy}, brakuje ${obrazy.length}`);
  const T = [[], [], [], []], za = []; for (const o of OSOBY) { if (!pliki.has(`${o.id}.dat`)) continue; const q = plik(`m/${o.id}.dat`), n = q.P.idx[1]; T[0].push(n / 3); if (q.info.v > MAX_V || n > MAX_I || n / 3 > 15000) za.push(`${o.id} ${q.info.v}/${n}`); } info.osoby.forEach((o) => [1, 2, 3].forEach((l) => T[l].push(o.poziomy[l][1] / 3)));
  ma(!za.length, `poziom 0 mieści się w 15 000 trójkątów i w miejscu na karcie ${za.slice(0, 5).join(', ')}`); console.log(`     trójkąty (najmniej / średnio / najwięcej): ${T.map((l, i) => `${i}: ${Math.min(...l)} / ${Math.round(l.reduce((s, v) => s + v, 0) / l.length)} / ${Math.max(...l)}`).join('; ')}`);
}
// 2. Role: każda osoba z obsady kiedyś się pojawia, a stałe postacie i właściciele rowerów są na miejscu.
{
  const O = new Obsada(), byli = new Set(); for (let i = 0; i < 1400; i++) byli.add(O.dobierz(person(hash(i, 7), { age: 0.12 + hash(i, 8) * 0.85, woman: hash(i, 9) < 0.5 }), { rower: i % 14 === 0 })); const zMisji = ['szachista', 'kolega', 'rysiek', 'zbyszek', 'radek'].map((k) => OSOBY.findIndex((o) => o.id === STALI[k])), byl = zMisji.some((n) => byli.has(n) || byli.has(OSOBY[n])); ma(byli.size === OSOBY.length - zMisji.length, `w 1400 losowaniach zagrało ${byli.size} z ${OSOBY.length - zMisji.length} osób z tłumu`); ma(zMisji.every((n) => n >= 0) && !byl, 'szachista i Jonasz z misji nie chodzą po mieście');
  const plec = Array.from({ length: 300 }, (_, i) => { const P = person(hash(i, 17), { woman: i % 2 === 0, age: 0.2 + hash(i, 18) * 0.7 }); return [OSOBY[O.dobierz(P)], P]; }); ma(plec.every(([o, P]) => o.w === +!!P.woman), 'płeć osoby zgadza się z rolą i głosem'); const wiek = plec.reduce((s, [o, P]) => s + Math.abs(o.wiek - P.age), 0) / plec.length; ma(wiek < 0.17, `średnia różnica wieku osoby i roli ${wiek.toFixed(2)}`);
  const stali = Object.entries(STALI).filter(([, id]) => !NUMER.has(id)).map(([k]) => k); ma(!stali.length && !NUMER.has(GRACZ) && existsSync(`${root}public/miasto/m/${GRACZ}.dat`), `stałe postacie są w obsadzie, a gracz ma własny model spoza tłumu ${stali.join(', ')}`); ma(new Set(Object.values(STALI)).size >= Object.keys(STALI).length - 2, 'stałe postacie mają różne osoby');
  const wl = WLASCICIELE.filter((id) => !OSOBY[NUMER.get(id)]?.rower); ma(!wl.length && OSOBY.filter((o) => o.rower).length === 5, `pięć rowerów ma właścicieli ${wl.join(', ')}`); const R = new Obsada(), jada = Array.from({ length: 40 }, (_, i) => R.dobierz(person(hash(i, 27), { woman: i % 2 === 0, age: 0.3 }), { rower: true })); ma(WLASCICIELE.every((id) => jada.filter((i) => OSOBY[i].id === id).length === 1), 'każdy właściciel jedzie na swoim rowerze dokładnie raz, reszta na zwykłych');
  // Zamiana sobowtóra zachowuje płeć i rodzaj bagażu.
  let n = 0, zla = 0; for (let i = 0; i < 200; i++) { const P = person(hash(i, 37), { woman: i % 2 === 0, age: 0.2 + hash(i, 38) * 0.7 }); O.obsadz(P); const byl = P.osoba; if (!O.zamien(P, new Set([byl]))) continue; n++; O.obsadz(P); if (P.osoba === byl || OSOBY[P.osoba].w !== +!!P.woman) zla++; } ma(n > 150 && !zla, `sobowtór dostaje inną osobę (${n} z 200, złych ${zla})`);
}
// 3. Dawni ludzie są tylko w archiwum: ani jeden moduł, od którego zależy gra, nie sięga po stare generatory ani modele.
{
  const DAWNE = new Set(readdirSync(`${root}archiwum/ludzie/src`).filter((f) => f.endsWith('.js') && f !== 'human.js')), byly = new Set(), od = [], idz = (f) => { if (byly.has(f)) return; byly.add(f); const s = readFileSync(f, 'utf8'); for (const [, sciezka] of s.matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"?]+)/g)) { const g = resolve(dirname(f), sciezka); if (/archiwum/.test(g) || (dirname(g).endsWith('src/people') && DAWNE.has(relative(dirname(g), g)))) od.push(`${relative(root, f)} → ${sciezka}`); else if (existsSync(g) && /\.m?js$/.test(g)) idz(g); } };
  idz(`${root}src/main.js`); ma(byly.size > 100 && !od.length, `moduły gry (${byly.size}) nie używają dawnych ludzi ${od.slice(0, 4).join(', ')}`);
  const slady = [...byly].filter((f) => f.includes('/src/') && /(?:postacie|rigs|skaterzy|jedenastka|szafa)\/[^'"`\s]*\.(?:glb|bin|dat|webp|ktx2)|Rocketbox[^\n]*\.glb/i.test(readFileSync(f, 'utf8').replace(/"src":"[^"]*"/g, ''))) /* `src` to nazwa nagrania ruchu, nie plik gry */; ma(!slady.length, `żaden moduł nie pobiera dawnych plików ${slady.map((f) => relative(root, f)).join(', ')}`);
  const STARE = ['postacie', 'rigs', 'skaterzy', 'jedenastka', 'szafa'], waga = (d) => readdirSync(d, { withFileTypes: true }).reduce((s, q) => s + (q.isDirectory() ? waga(`${d}/${q.name}`) : statSync(`${d}/${q.name}`).size), 0);
  for (const d of [`${root}public`, process.argv[2] && resolve(process.argv[2])].filter(Boolean)) { ma(!STARE.some((k) => existsSync(`${d}/${k}`)), `${relative(root, d) || d}: bez folderów dawnych modeli`); console.log(`     waga: całość ${(waga(d) / 1e6).toFixed(1)} MB, ludzie ${existsSync(`${d}/miasto`) ? (waga(`${d}/miasto`) / 1e6).toFixed(1) : 0} MB`); }
}
console.log(zle ? `Błędy: ${zle}` : 'Obsada w porządku.'); process.exit(zle ? 1 : 0);
