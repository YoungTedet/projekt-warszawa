// Teksty misji z protestem przeciwko zakazowi sprzedaży alkoholu. O: Oskar, L: Leszek (organizator), J: pani Jolanta (kontrprotest), U: urzędnik, P: przechodzień. Numer to nazwa przyszłego nagrania. Postulaty, pomruki i żądania przechodniów: hasla.js.
export const IMIE = { L: 'Leszek', J: 'Pani Jolanta', U: 'Urzędnik', P: 'Przechodzień' };
const q = (nr, kto, tekst, o = {}) => ({ nr: `protest2-${String(nr).padStart(2, '0')}`, kto, tekst, ...o });
export const WOLA = [q(1, 'L', 'Zakazali! W całym mieście! Ani jednej małpki!'), q(2, 'L', 'Ludzie, protest! Jest nas już czworo!'), q(3, 'L', 'Dzisiaj wódka, jutro kefir! Kto idzie?')];
export const POCZATEK = [
  q(4, 'L', 'Oskar, zakazali sprzedaży alkoholu. W całym mieście. Robimy protest.'), q(5, 'O', 'Ilu was jest?'), q(6, 'L', 'Ze mną? Czterech. Ja, Mietek, właściciel monopolowego i student, który się zgubił.', { nastroj: 'smiech' }),
  { wybor: [
    q(7, 'O', 'Może tak jest i zdrowiej.', { dalej: [q(8, 'L', 'Zdrowiej? Ja wczoraj piłem rumianek. Z kieliszka. Wiesz, jak to boli?')] }),
    q(9, 'O', 'A co ja z tego mam?', { dalej: [q(10, 'L', 'Sto pięćdziesiąt, jak będzie tłum. A jak zniosą zakaz, to jeszcze pięćdziesiąt.')] }),
    q(11, 'O', 'Kto to jest Mietek?', { dalej: [q(97, 'L', 'Mietek to jest cały ten protest. Reszta to transport.')] }),
  ] },
  q(12, 'L', 'Pod Pałacem czeka urzędnik. Poniżej trzydziestu osób nawet nie wstanie z krzesła. Poprowadzisz?'),
];
export const WRACA = [[q(13, 'L', 'Wracasz! Bo znowu zakazali. Ta sama kartka, tylko krzywiej przyklejona.')], [q(14, 'L', 'Zakaz wrócił. Mówią, że to był błąd w tabelce. Idziemy jeszcze raz?')]];
export const TON = { wybor: [
  { ...q(15, 'O', 'Napiszmy to grzecznie. Prosimy i dziękujemy.'), skrot: 'Grzecznie (mniej kłótni o zakaz)', wynik: 'grzecznie', dalej: [q(16, 'L', 'Moja mama będzie dumna. Dopisuję „z poważaniem”.')] },
  { ...q(17, 'O', 'Ostro. Wielkimi literami.'), skrot: 'Ostro (hasło o zakazie mocniej rozpala)', wynik: 'ostro', dalej: [q(18, 'L', 'O, tu mam ciarki. Albo mi zimno, bo nic nie piłem.')] },
  { ...q(19, 'O', 'Dziwnie. Niech ludzie podejdą zapytać.'), skrot: 'Dziwnie (więcej ciekawskich)', wynik: 'dziwnie', dalej: [q(20, 'L', 'Narysuję smutną butelkę. Umiem tylko butelkę.')] },
] };
export const ROLA = { wybor: [
  { ...q(21, 'O', 'Ty bierz bęben i trzymaj rytm.'), skrot: 'Bierz bęben (łatwiej krzyczeć równo)', wynik: 'dobosz', dalej: [q(22, 'L', 'Osiem lat ogniska muzycznego. Na flecie, ale rytm to rytm.')] },
  { ...q(23, 'O', 'Ty łagodź kłótnie.'), skrot: 'Łagodź kłótnie (mniej osób odchodzi)', wynik: 'lagodzi', dalej: [q(24, 'L', 'Mam trzy siostry i jedną łazienkę. Poradzę sobie.')] },
  { ...q(25, 'O', 'Ty zagaduj ludzi po drodze.'), skrot: 'Zagaduj ludzi (sam kogoś przyprowadza)', wynik: 'werbuje', dalej: [q(26, 'L', 'Raz namówiłem kuriera, żeby został na obiad.')] },
] };
export const JAK = [q(27, 'L', 'Na sam zakaz nie przyjdzie trzydzieści osób. Każdy ma swój problem. Dopisujmy ludziom ich problemy, to przyjdą.'), q(28, 'L', 'Tylko patrz, kto idzie obok kogo. Jak dopiszesz ciszę do piwa, to mi się tu pobiją.')];

// ---------- pomysły z tłumu; {h} to postulat ----------
export const POMYSL = ['A może by dopisać: „{h}”?', 'Skoro już idziemy, to może też „{h}”?', 'Znajomi by przyszli, gdyby było „{h}”.', 'Mam karton i pisak. Piszę „{h}”?'];
export const DOPISANE = ['O, i to ma sens!', 'Dzwonię po resztę!', 'Nareszcie ktoś nas słucha!'], ODRZUCONE = ['To sobie sam postoję.', 'Zapamiętam to.', 'A tak się starałem.'];
export const SAM_DOPISAL = (h) => q(29, 'L', `Nic nie mówiłeś, to dopisałem. „${h}”.`);

// ---------- kłótnie ----------
export const KLOTNIA = (a, b) => `„${a}” kłóci się z „${b}”!`;
export const WRZASKI = ['Z nimi nie idę!', 'To jest nasz protest!', 'Oni albo my!', 'Proszę mnie nie popychać poglądem!', 'Kto ich tu wpuścił?', 'Czytaj pan, co niesiesz!'];
export const POGODZENI = ['No, tak to rozumiem.', 'Dziwne, ale zgoda.', 'Pod tym się podpiszę.'], NORMALNIE_OK = q(30, 'L', '„Żeby było normalnie”! Wszyscy kiwają głowami! Nikt nie wie, co to znaczy!');
export const WYPROSZENI = 'To nas skreślili!', ROZLAM = q(31, 'L', 'Część się obraziła i poszła! Trzeba było ich pogodzić!');

// ---------- przechodzień ----------
export const zaczepka = (kobieta) => q(32, 'O', kobieta ? 'Dzień dobry! Idziemy przeciw zakazowi. Pójdzie pani z nami?' : 'Dzień dobry! Idziemy przeciw zakazowi. Pójdzie pan z nami?');
export const TAK = [q(33, 'P', 'No i to rozumiem! Idę.'), q(34, 'P', 'Miałam iść do dentysty, ale to ważniejsze.', { k: 1 }), q(35, 'P', 'Miałem iść na siłownię. Od dwóch lat.', { k: 0 }), q(36, 'P', 'To dzwonię po swoich. Zaraz będą.')];
export const ZGODA = [q(37, 'P', 'Hm. Ani tak, ani nie. Czuję się zrozumiany.', { k: 0 }), q(38, 'P', 'Hm. Ani tak, ani nie. Czuję się zrozumiana.', { k: 1 })];
export const NIE = [q(39, 'P', 'To idźcie sobie beze mnie. Założę własny protest.'), q(40, 'P', 'Zapamiętam tę twarz. Do widzenia.')];

// ---------- marsz: krótkie głosy nad głowami ----------
export const RADOSC = ['No właśnie!', 'O to, to!', 'Nareszcie!', 'Idę z wami!', 'Moje życie!', 'Dobrze gada!'];
export const CIEKAWI = ['A co tu się dzieje?', 'Idą, to ja też.', 'Rozdają coś?', 'To kolejka po piwo?'];
export const OBRAZA = ['Skandal!', 'Chyba żartujecie!', 'Wstyd!', 'No nie, pa.'];
export const WYCHODZI = ['To już nie mój protest.', 'Z nimi nie idę.', 'O co tu w ogóle chodzi?', 'Pogubiłem się, pa.', 'Miało być o piwie!'];
export const POCZATKOWI = ['Mietek. Obecny.', 'Sklep zamknąłem. I tak nie ma co sprzedawać.', 'To jest wykład?'];
export const NUDNE = 'Znowu to samo?';
export const ZA_MALO = q(41, 'L', 'Stój! Dla mniej niż dwunastu osób auta nie staną. Dopisz coś, niech ktoś jeszcze przyjdzie!');
export const ULICA = q(42, 'L', 'Patrz! Marszałkowska stoi! Dla nas! Na trzeźwo!');
export const PLAC = q(43, 'L', 'Na placu mało kto chodzi. Pilnuj, żeby się po drodze nie pokłócili!');
export const PELNO = q(44, 'L', 'Trzydzieści osób! Połowa nie wie, że to o alkohol, ale trzydzieści!');
// Pytania z tłumu w trakcie marszu. z: zmiana zapału, u: ile osób odchodzi.
export const PYTANIA = [
  { p: 'A na końcu będzie piwo?', o: [{ t: 'O to walczymy!', z: 18, r: 'To szybciej!' }, { t: 'Będzie woda.', z: -12, u: 1, r: 'Aha. To pa.' }, { t: 'Będzie urzędnik.', z: 4, r: 'Też można się upić. Ze smutku.' }] },
  { p: 'Będzie coś do jedzenia?', o: [{ t: 'Pod Pałacem!', z: 14, r: 'Szybciej, ludzie!' }, { t: 'To jest protest głodowy.', z: -4, u: 2, r: 'A, to ja podziękuję.' }, { t: 'Zjemy zakaz.', z: 9, r: 'Z sosem czosnkowym!' }] },
  { p: 'Mogę iść z psem? Pies nie pije.', o: [{ t: 'Pies prowadzi!', z: 15, r: 'Słyszałeś, Burek?' }, { t: 'Pies musi mieć zgodę.', z: -8, r: 'To go nie znacie.' }, { t: 'I dobrze mu z tym?', z: 5, r: 'Jest spokojny. Podejrzanie.' }] },
  { p: 'Kto tu jest szefem?', o: [{ t: 'Nikt! To oddolne!', z: 13, r: 'To się czuje!' }, { t: 'Ja.', z: -7, r: 'O, już się zaczyna.' }, { t: 'Leszek.', z: 4, r: 'Kto to jest Leszek?' }] },
];

// ---------- kontrprotest: Komitet Świętego Spokoju broni zakazu ----------
export const KONTRA = [q(45, 'J', 'Stop! Komitet Świętego Spokoju. Od kiedy jest zakaz, śpię osiem godzin. Osiem!'), q(46, 'O', 'A my chcemy tylko przejść.'), q(47, 'J', 'Najpierw trzy pytania. Tak samo rozmawiam z wnukami.')];
// Trzy rundy. K: konkret, Z: zgoda, A: absurd; `dobre` to odpowiedź, która trafia do ludzi pani Jolanty. Dwa razy ten sam rodzaj z rzędu już nie działa.
export const RUNDY = [
  { p: q(48, 'J', 'Jak wróci alkohol, to kto będzie śpiewał pod moim oknem?'), dobre: 'A', o: { K: [q(49, 'O', 'Są przepisy o ciszy nocnej.'), q(50, 'J', 'Przepisy śpiewały najgłośniej.')], Z: [q(51, 'O', 'Rozumiem, to musi być męczące.'), q(52, 'J', 'Niech mnie pan nie rozumie, ja tu pracuję!')], A: [q(53, 'O', 'My. Ale na dwa głosy i to, co pani wybierze.'), q(54, 'J', 'Hm. Na dwa głosy. Janusz, zapisz: Połomski.')] } },
  { p: q(55, 'J', 'A w ogóle to idziecie głośno, a transparent jest krzywy!'), dobre: 'Z', o: { K: [q(56, 'O', 'Jest prosty. Mierzyliśmy.'), q(57, 'J', 'Ja mam oko. Trzydzieści lat w kafelkach.')], Z: [q(58, 'O', 'Krzywy. Ma pani rację. Przyda nam się ktoś z okiem.'), q(59, 'J', 'No... z lewej dwa centymetry wyżej. Nie mogę na to patrzeć, dajcie.')], A: [q(60, 'O', 'To nie transparent. To świat jest krzywy.'), q(61, 'J', 'Tak mówił mój drugi mąż.')] } },
  { p: q(62, 'J', 'Ostatnie. Tu jest napisane tyle rzeczy, że ja nie wiem. O co wam chodzi?'), dobre: 'K', o: { K: [q(63, 'O', 'O to, żeby można było kupić wino do obiadu. Reszta się dopisała.'), q(64, 'J', 'Wino do obiadu... Mój pierwszy mąż robił porzeczkowe.')], Z: [q(65, 'O', 'O to samo co pani. O spokój.'), q(66, 'J', 'Z bębnem? O spokój się leży, nie maszeruje!')], A: [q(67, 'O', 'O wszystko. Jak wygramy, to będzie wszystko.'), q(68, 'J', 'Wszystko to ja już mam. W piwnicy.')] } },
];
export const ZNOWU = q(69, 'J', 'To samo mówił pan przed chwilą. Innym tonem.');
export const KONIEC_KONTRY = {
  wszyscy: q(70, 'J', 'Dobra. Pójdziemy z wami, cały komitet. Ale dopisujecie: „Cisza po dwudziestej”.'), czesc: q(71, 'J', 'Kilkoro moich by poszło. Ale tylko pod warunkiem: „Cisza po dwudziestej” na transparencie.'),
  nikt: q(72, 'J', 'Słabe. Troje waszych właśnie przeszło do mnie. Droga wolna, i tak wam nie pomoże.'),
  jest: q(73, 'J', 'A, wy już macie ciszę na transparencie! Trzeba było od razu mówić. Komitet, idziemy!'), tak: q(74, 'J', 'Komitet, w szereg! Tylko cicho!'), nie: q(75, 'J', 'To idźcie. Ale na palcach.'),
};

// ---------- Pałac ----------
export const PALAC = { wita: q(76, 'U', 'Dzień dobry. Wydział Zgromadzeń i Zieleni. Państwo w sprawie?'), liczy: (n) => q(77, 'U', `Chwileczkę, liczę. Wyszło mi ${n}.`), malo: q(78, 'U', 'Poniżej trzydziestu osób to jest wycieczka. Wycieczki są od strony kas.') };
export const BLEF = { wybor: [
  { ...q(79, 'O', 'Proszę policzyć jeszcze raz, razem z oburzeniem.'), skrot: 'Proszę doliczyć oburzenie (działa przy dużym zapale)', wynik: 'blef' }, { ...q(80, 'O', 'Zaraz wrócimy. Będzie nas więcej.'), wynik: 'wraca' },
] };
export const BLEF_TAK = q(81, 'U', 'Faktycznie. Oburzenie liczy się jako osoba towarzysząca. Zgadza się, trzydzieści.'), BLEF_NIE = q(82, 'U', 'Oburzenia nie widzę. Widzę zmęczenie. Zapraszam w większym gronie.');
export const DOSC = q(83, 'U', 'Zgadza się. To jest protest. Proszę powiedzieć, czego państwo właściwie chcą.');
export const CZYTA = (l) => q(84, 'L', `Już czytam! ${l.map((h) => `„${h}”`).join(', ')}. I to na razie tyle.`);
export const PYTA = q(85, 'U', 'To jest dużo. Mam jedną pieczątkę. Co mam podpisać?');
export const ZADA = { zakaz: q(86, 'O', 'Zniesienie zakazu. Po to przyszliśmy.'), wszystko: q(87, 'O', 'Wszystko naraz.'), grupa: (h) => q(88, 'O', `„${h}”. Tych jest najwięcej.`) };
// Co urzędnik daje zamiast zniesienia zakazu, po postulacie.
export const DAJE = { malpka: 'Małpka nie jest zbrodnią. Potwierdzam na piśmie. Kupić dalej nie można.', sklep: 'Monopolowy wpisuję do rejestru zabytków. Zwiedzanie od wtorku.', lawki: 'Dwie ławki. Mogę dać dwie ławki. Jedna jest trochę mokra.', kebab: 'Kebab za dychę. Zgoda. Bez mięsa, sosu i bułki.', wedkarze: 'Wisła jest państwa do osiemnastej. Potem proszę ją zwrócić.', golebie: 'Gołębie dostają prawo głosu. I tak głosują na chlebek.', poniedzialek: 'Znoszę poniedziałki. Tydzień zaczyna się od wtorku, w poniedziałek.', hulajnogi: 'Hulajnogi bez limitu. Limit nóg zostaje: dwie.', cisza: 'Cisza po dwudziestej. Bardzo proszę. Szeptem: proszę bardzo.', biegacze: 'Zakaz siedzenia. Sam wstałem. Czuję się okropnie.', parapety: 'Gołębiom wyślemy pismo. Odbiór potwierdzą na parapecie.', nadgodziny: 'Więcej nadgodzin. Podpiszę po godzinach.', za: 'Tu jest napisane, że zakaz jest super. No to zostaje. Dziękuję za poparcie.' };
export const WYNIK = {
  zniesiony: [q(89, 'U', 'Trzydzieści osób i wszyscy patrzą w jedną stronę. Rzadki widok. Zakaz znoszę. Odklejam kartkę.'), q(90, 'L', 'Zniósł! Ludzie, zniósł! Kto idzie do sklepu? Wszyscy idą do sklepu!', { nastroj: 'smiech' })],
  skloceni: q(91, 'U', 'Zakaz? Połowa państwa kłóci się za pana plecami. Podpiszę to, co mi wypadnie z tej listy.'),
  inne: q(92, 'L', 'A alkohol? No dobra. Szliśmy po alkohol, wracamy z czymś innym. Jak zawsze ze sklepu.', { nastroj: 'smiech' }),
};
export const NAGRODA = [q(93, 'L', 'Trzymaj, sto pięćdziesiąt, jak obiecałem. I karta. Miały na niej być wszystkie postulaty, ale się nie zmieściły.')], PREMIA = q(94, 'L', 'I jeszcze pięćdziesiąt za zakaz. Zaokrąglone do pełnej skrzynki.'), JESZCZE_RAZ = [q(95, 'L', 'I po wszystkim. Jutro pewnie zakażą czegoś innego.')];
