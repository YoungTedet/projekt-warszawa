// Radio w telefonie bez przeglądarki: rozpoznawanie plików, kolejność programu, oba źródła. node scripts/radio-test.mjs
import fs from 'node:fs';
import { STACJE } from '../src/radio/piosenki.js';
import { dopasuj, zNazwy } from '../src/radio/nazwy.js';
import { Program, pamiec } from '../src/radio/program.js';
import { rozloz } from '../src/radio/pliki.js';
import { Radio } from '../src/radio/radio.js';
let zle = 0; const ok = (b, t) => { console.log(`${b ? 'OK  ' : 'BŁĄD'} ${t}`); if (!b) zle++; }, los = (z) => () => (z = (z * 16807) % 2147483647) / 2147483647, chwila = () => new Promise((r) => setTimeout(r, 0));
const [O, C] = STACJE, znajdz = (t, s = O) => s.piosenki.find((p) => p.t === t);

// Każda zapowiedź i wiadomość ma nagranie, a każde nagranie kogoś, kto je zagra.
const mam = new Set(fs.readdirSync('glosy/radio').map((f) => f.replace('.mp3', ''))), chce = new Set(STACJE.flatMap((s) => [...s.wiesci, ...s.piosenki.flatMap((p) => [p.z, p.o])]).filter(Boolean));
ok([...chce].every((x) => mam.has(x)) && [...mam].every((x) => chce.has(x)), `nagrania prowadzących: ${mam.size}, wszystkie użyte`);
ok(STACJE.flatMap((s) => s.piosenki).every((p) => /^[\w-]{11}$/.test(p.y) && p.s > 60), 'każda piosenka ma film i długość');

const NAZWY = [
  ['01. Taco Hemingway - Następna stacja (prod. Rumak).mp3', 'Następna stacja'], ['Taco Hemingway - WWA VHS.mp3', 'WWA VHS'], ['Płomień 81 - WWA.flac', 'WWA'], ['plomien_81_wwa_official_video.mp3', 'WWA'],
  ['Hemp Gru - Życie Warszawy.mp3', 'Życie Warszawy'], ['Hemp Gru - Zycie Warszawy 2 [Official Video].mp3', 'Życie Warszawy 2'], ['T.Love - Warszawa.m4a', 'Warszawa'], ['Sokół feat. Pono & Franek Kimono - W aucie (HD).mp3', 'W aucie'],
  ['Mata - Schodki.mp3', 'Schodki'], ['Mata - Patointeligencja (Official Video).mp3', 'Patointeligencja'], ['Taco Hemingway - +4822.mp3', '+4822'], ['PRO8L3M ft. Brodka - Żar (Tak to robię).mp3', 'Żar (Tak to robię)'],
  ['Molesta Ewenement - Muzyka miasta.mp3', 'Muzyka miasta'], ['12 Pezet - Piroman.ogg', 'Piroman'], ['Kult - Arahja.mp3', null], ['Taco Hemingway - Deszcz na betonie.mp3', null], ['nagranie 3.mp3', null], ['Warszawa.mp3', null],
];
for (const [plik, t] of NAZWY) { const p = dopasuj(plik, O.piosenki); ok((p?.t ?? null) === t, `plik „${plik}” → ${p?.t ?? 'spoza listy'}`); }
for (const [plik, t] of [['David Bowie - Warszawa (2017 Remaster).mp3', 'Warszawa'], ['Czesław Niemen - Sen o Warszawie.mp3', 'Sen o Warszawie'], ['Chopin - Koncert fortepianowy f-moll, Larghetto.mp3', C.piosenki[13].t], ['Stanisław Grzesiuk - Nie masz cwaniaka nad Warszawiaka.mp3', 'Nie masz cwaniaka nad warszawiaka']]) { const p = dopasuj(plik, C.piosenki); ok(p?.t === t && (t !== 'Warszawa' || p.a === 'David Bowie'), `plik „${plik}” → ${p?.a}, ${p?.t}`); }
const wlasne = STACJE.flatMap((s) => s.piosenki.map((p) => [dopasuj(`${p.a} - ${p.t}.mp3`, s.piosenki), p])); ok(wlasne.every(([a, b]) => a === b), 'nazwa „Wykonawca - Tytuł” trafia w swoją piosenkę (cała lista)');
ok(zNazwy('03 - Kult - Arahja (Official Video).mp3').t === 'Arahja', 'plik spoza listy: wykonawca i tytuł z nazwy');
const R0 = rozloz([{ sciezka: 'Radio/OldOnce/Mata - Schodki.mp3', plik: 1 }, { sciezka: 'Radio/Radio Classic/T.Love - Warszawa.mp3', plik: 2 }, { sciezka: 'Radio/OldOnce/Kult - Arahja.mp3', plik: 3 }, { sciezka: 'Radio/okladka.jpg', plik: 4 }]);
ok(R0.get('oldonce').length === 2 && R0.get('classic').length === 1 && R0.get('oldonce')[1].wlasna, 'podfoldery stacji, obcy plik gra jako własny, obrazek pominięty');
ok(rozloz([{ sciezka: 'x/T.Love - Warszawa.mp3', plik: 1 }]).get('classic').length === 1, 'bez nazwy folderu piosenka z obu list trafia do obu stacji');

// Program: bez powtórek, zapowiedź tuż przed swoją piosenką, wiadomość co trzecią piosenkę.
for (const s of STACJE) {
  let zegar = 0; const P = new Program(s, { los: los(7), slyszane: pamiec(() => zegar) }), piosenki = [], mowy = []; let dobrze = true, wiesci = 0;
  for (let i = 0; i < s.piosenki.length; i++) { const q = P.dalej(), p = q.at(-1).p; zegar += p.s + 40; piosenki.push(p); q.forEach((x, k) => { if (!x.mowa) return; mowy.push([x.mowa, zegar]); if (s.wiesci.includes(x.mowa)) wiesci++; else if (x.za !== p || k !== q.length - 2) dobrze = false; }); if (!i && q[0].za !== p) dobrze = false; }
  const odstep = mowy.every(([m, t], i) => mowy.slice(0, i).every(([n, u]) => n !== m || t - u > 40 * 60));
  ok(new Set(piosenki).size === s.piosenki.length, `${s.nazwa}: ${piosenki.length} piosenek bez powtórki`); ok(dobrze && odstep && wiesci >= 3, `${s.nazwa}: zapowiedzi przy swoich piosenkach, wiadomości ${wiesci}, nic nie wraca przed 45 min`);
}

// Radio z atrapami odtwarzaczy.
const atrapa = () => { const d = []; return { d, daj: (on) => { const o = { on, graj: (x) => { d.push(['graj', x]); }, pauza: () => d.push(['pauza']), stop: () => d.push(['stop']) }; d.push(['nowy', o]); return o; } }; };
const nowe = (extra = {}) => { const A = atrapa(), film = { d: [], pokaz: async (id) => { film.d.push(['pokaz', id]); }, graj: async (id) => { film.d.push(['graj', id]); }, stop: () => film.d.push(['stop']) }; const R = new Radio({ mowy: Object.fromEntries([...mam].map((k) => [k, `/${k}.mp3`])), odtworz: A.daj, film: (on) => { film.on = on; return film; }, ustawienia: { load: () => ({}), save() {} }, los: los(5), ...extra }); return { R, film, mowa: R.mowa, plyta: R.plyta, d: A.d }; };
{ const { R, film, mowa } = nowe(); R.graj(); await chwila(); const p = R.kolejka[0]?.p; ok(!!R.teraz.mowa && film.d.at(-1)[0] === 'pokaz' && film.d.at(-1)[1] === p.y, 'YouTube: podczas zapowiedzi stoi okładka następnego filmu');
  mowa.on.koniec(); await chwila(); ok(R.teraz.p === p && film.d.at(-1)[0] === 'graj' && film.d.at(-1)[1] === p.y, 'YouTube: po zapowiedzi rusza zapowiedziany film'); film.on.gra(); ok(R.film && R.gra, 'YouTube: film na widoku');
  film.on.stoi(); ok(!R.gra, 'pauza kliknięta na filmie zatrzymuje radio'); R.przelacz(); await chwila(); ok(R.gra && film.d.at(-1)[0] === 'graj' && film.d.at(-1)[1] === undefined, 'wznowienie nie zaczyna filmu od nowa');
  film.on.blad(150); await chwila(); ok(R.gra && !R.dostepna(p) && R.teraz && R.teraz.p !== p, 'film z zakazem odtwarzania jest pomijany'); for (let i = 0; i < 4 && R.gra; i++) film.on.blad(150); ok(!R.gra && /YouTube odrzuca/.test(R.stan), 'cztery błędy pod rząd: radio staje i mówi dlaczego'); }
{ const { R, film, plyta, mowa } = nowe(); R.ustawZrodlo('pliki'); R.graj(); ok(!R.gra && /folder/.test(R.stan), 'własne pliki: bez folderu prosi o wybór'); R.dodajPliki([{ sciezka: 'OldOnce/Mata - Schodki.mp3', plik: 'A' }, { sciezka: 'OldOnce/Kult - Arahja.mp3', plik: 'B' }]); R.graj(); ok(R.teraz.mowa === 'oldonce-02', 'własne pliki: zapowiedź rozpoznanej piosenki'); mowa.on.koniec(); ok(R.teraz.p.plik === 'A' && !R.film, 'własne pliki: gra plik gracza, bez filmu'); plyta.on.koniec(); ok(R.teraz.p?.plik === 'B' || !!R.teraz.mowa, 'własne pliki: potem następny'); await chwila(); ok(!film.d.some(([x]) => x === 'graj' || x === 'pokaz'), 'własne pliki: YouTube nietknięty');
  R.ustawStacje(1); ok(!R.gra, 'stacja bez plików nie udaje, że gra'); }
{ const { R, film } = nowe(); film.graj = film.pokaz = async () => { throw new Error('Nie udało się połączyć z YouTube.'); }; R.graj(); await chwila(); await chwila(); ok(!R.gra && /internet/.test(R.stan), 'brak internetu: komunikat zamiast ciszy'); }
{ const { R, film, mowa } = nowe({ klik: true }); R.graj(); await chwila(); ok(!!R.teraz.mowa && /raz/.test(R.stan), 'Safari: prosi o jedno kliknięcie już podczas zapowiedzi'); film.on.gra(); ok(R.gra && !R.stan && film.d.at(-1)[0] === 'stop' && !!R.teraz.mowa, 'Safari: kliknięty film czeka na koniec zapowiedzi');
  mowa.on.koniec(); await chwila(); ok(film.d.at(-1)[0] === 'graj' && !R.stan, 'Safari: po zapowiedzi film rusza sam'); R.nastepna(); await chwila(); ok(!R.stan, 'Safari: drugi raz nie prosi'); }
{ const { R } = nowe(); R.graj(O.piosenki[7]); ok(R.teraz.mowa === 'oldonce-02' && R.kolejka[0].p.t === 'Schodki', 'piosenka kliknięta na liście idzie od razu, z zapowiedzią'); }
console.log(zle ? `Błędy: ${zle}` : 'Radio w porządku.'); process.exit(zle ? 1 : 0);
