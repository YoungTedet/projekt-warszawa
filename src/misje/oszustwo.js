// Oszukiwanie po piwie (pomysł Tadeusza z 29.12.2026): Oskar odwraca uwagę Tentaciona X i zamienia miejscami dwie swoje figury, które stoją obok siebie. Czat to widzi i donosi, więc trzeba go zagadać, żeby zapomniał. Inaczej odpłaca się tym samym: odwraca uwagę Oskara i zamienia dwie jego figury.
// Tu są teksty i zasady bez przeglądarki; zamianę liczy Partia.zamien (szachy.js), przebieg prowadzi szachista.js. Numery kwestii idą od 500 w kolejności pliku; nowe dopisuj na końcu.
export const NAJWIECEJ = 2, NAMYSL = 9, PYTAN = 2; // oszustw na partię; s na odpowiedź; ile razy dopytuje
let nr = 500; const id = () => String(nr++), O = (tekst, o) => ({ id: id(), kto: 'O', tekst, ...o }), T = (tekst, o) => ({ id: id(), kto: 'T', tekst, ...o });

// Każdy sposób działa raz na partię. `patrzy`: dokąd odwraca głowę (nazwa punktu w szachista.js), `czas`: ile sekund nie widzi planszy.
export const SPOSOBY = [
  { nazwa: 'Pokaż mu gołębia', patrzy: 'golab', czas: 9, mowi: O('Ej, Andrzej idzie po twoją zapiekankę!'), on: T('Gdzie? Andrzej! Zostaw! Czat, widzicie go?', { wzrok: 'golab' }) },
  { nazwa: 'Powiedz, że stream się zaciął', patrzy: 'telefon', czas: 8, mowi: O('Stary, czat pisze, że nie masz dźwięku.'), on: T('Jak to nie mam? Halo. Halo, czat. Raz, dwa. Słychać?', { wzrok: 'telefon' }) },
  { nazwa: 'Pokaż mu fankę na schodach', patrzy: 'schody', czas: 10, mowi: O('Ktoś ci macha ze schodów Pałacu. Chyba fanka.'), on: T('Fanka? Która? Ta w płaszczu? Dzień dobry!', { wzrok: 'schody' }) },
];
export const NIC = T('Nikogo tam nie ma. Dobra, na czym stanęło?');
// Pytanie i odpowiedzi [ile daje, co mówi Oskar, co on na to]: 1 = zapomina, 0 = nic, −1 = robi się podejrzliwy. Działa to, co go wciąga (on sam, stream, jedzenie), a nie tłumaczenie się.
const pyt = (tekst, ...l) => ({ ...T(tekst, { wzrok: 'telefon' }), odp: l.map(([ile, mowi, riposta]) => ({ ...O(mowi), ile, dalej: T(riposta) })) });
export const PYTANIA = [
  pyt('Czat pisze, że oszukałeś. Że coś tu stało inaczej.', [1, 'A wiesz, że masz rekord widzów?', 'Czekaj. Serio? Czat, jest rekord!'], [0, 'Czat zawsze coś pisze.', 'No pisze. Teraz pisze to samo, tylko dużymi.'], [-1, 'Nic nie ruszałem. Przysięgam.', 'A ja nic nie mówiłem o ruszaniu.']),
  pyt('Ten skoczek. On tu był? Czat mówi, że nie był.', [1, 'Opowiedz lepiej, jak ograłeś tego z Islandii.', 'O, to jest historia. Dwanaście ruchów. Oddał czapkę.'], [0, 'Skoczki skaczą. Po to są.', 'Logiczne. Ale podejrzane.'], [-1, 'Ty patrz na swoje figury.', 'Patrzę. I na twoje też zacznę.']),
  pyt('Mam tu trzy klipy, że mieszasz w figurach.', [1, 'Pokaż. Dobrze na nich wyszedłeś?', 'No bardzo. Zobacz ten profil. Czat, zobaczcie ten profil.'], [0, 'To stary klip.', 'Sprzed minuty. No, w sumie stary.'], [-1, 'Klipy są przerobione.', 'Przerobione w minutę? Czat, czy ja wyglądam na pijanego?']),
  pyt('Chwila. Ja to jeszcze raz przeliczę. Raz, dwa…', [1, 'Zamawiamy zapiekankę? Ja stawiam.', 'Z podwójnym serem. Co ja liczyłem? Nieważne.'], [0, 'Licz, licz. Mam czas.', 'Trzy, cztery… Dwa. Od nowa.'], [-1, 'Po co liczysz? Nie licz!', 'O. To teraz policzę dokładnie.']),
];
export const ZAPOMNIAL = [T('Czat, cicho, bo psujecie klimat. Twój ruch, przyjacielu.', { nastroj: 'smiech' }), T('O czym my mówiliśmy? Nieważne. Graj.', { nastroj: 'smiech' })];
export const PAMIETA = [T('Dobra. Czyli tak gramy. Czat, zapamiętajcie ten moment.'), T('Wiem wszystko. Czat mi powiedział. Jeszcze się policzymy.')];
export const ODWRACA = [T('O, patrz! Ktoś ci zabiera deskę!'), T('Ej, za tobą! Straż miejska!')];
export const ZAMIENIL = [O('Nikogo tam nie ma. Czekaj, moje figury stały inaczej!'), T('Czat, czy coś stało inaczej? Czat mówi, że nie.', { nastroj: 'smiech' }), O('Dobra. Należało mi się.')];
export const wszystkieOszustwa = () => [...SPOSOBY.flatMap((s) => [s.mowi, s.on]), NIC, ...PYTANIA.flatMap((q) => [q, ...q.odp.flatMap((o) => [o, o.dalej])]), ...ZAPOMNIAL, ...PAMIETA, ...ODWRACA, ...ZAMIENIL];

// Przesłuchanie: dolicza odpowiedzi i mówi, czy zapomniał. Brak odpowiedzi w czasie liczy się jak zła.
export class Wymowka {
  constructor({ los = Math.random, bylo = [] } = {}) { this.los = los; this.suma = 0; const l = PYTANIA.filter((q) => !bylo.includes(q.id)); this.pytania = (l.length >= PYTAN ? l : PYTANIA).map((q) => [los(), q]).sort((a, b) => a[0] - b[0]).slice(0, PYTAN).map((q) => q[1]); }
  odpowiedzi(q) { return q.odp.map((o) => [this.los(), o]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); }
  dolicz(o) { this.suma += o?.ile ?? -1; }
  get zapomnial() { return this.suma > 0; }
}
