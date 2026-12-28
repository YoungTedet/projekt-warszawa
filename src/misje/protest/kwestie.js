// Teksty misji „Protest o nic”. O: Oskar, L: Leszek (organizator), J: pani Jolanta (kontrprotest), U: urzędnik, P: przechodzień. Numer to nazwa przyszłego nagrania. Hasła i pomruki przechodniów: hasla.js.
export const IMIE = { L: 'Leszek', J: 'Pani Jolanta', U: 'Urzędnik', P: 'Przechodzień' };
const q = (nr, kto, tekst, o = {}) => ({ nr: `protest-${String(nr).padStart(2, '0')}`, kto, tekst, ...o });
export const WOLA = [q(1, 'L', 'Protest! Zaraz będzie protest! Tylko jeszcze nie wiem jaki!'), q(2, 'L', 'Ludzie, chodźcie! Mam transparent, bęben i zero pomysłów!'), q(3, 'L', 'Kto jest przeciw? Obojętnie czemu!')];
export const POCZATEK = [
  q(4, 'L', 'Ty! Wyglądasz na niezadowolonego. Szukam takich.'),
  { wybor: [
    q(5, 'O', 'A przeciw czemu protestujecie?', { dalej: [q(6, 'L', 'No i tu mnie masz. Mam zgodę z urzędu, megafon i trasę pod Pałac. Nie mam powodu.')] }),
    q(7, 'O', 'Ja tak normalnie wyglądam.', { dalej: [q(8, 'L', 'I to jest właśnie smutne. O to też można walczyć. W ogóle o cokolwiek, bo ja nie mam powodu.')] }),
    q(9, 'O', 'Ile płacisz?', { dalej: [q(10, 'L', 'Sto pięćdziesiąt złotych i miejsce w historii. Za wymyślenie powodu, bo go nie mam.')] }),
  ] },
  q(11, 'L', 'W formularzu było pole „cel zgromadzenia”. Wpisałem „tak”. I przeszło.', { nastroj: 'smiech' }),
  q(12, 'L', 'Pod Pałacem czeka urzędnik. Jak przyjdzie mniej niż trzydzieści osób, to nie jest protest, tylko wycieczka. Wymyśl coś i prowadź!'),
];
export const WRACA = [[q(13, 'L', 'Wracasz! Zgoda jest ważna do końca roku, a powodu dalej nie mam.')], [q(14, 'L', 'Tęsknili za tobą. Nie wiedzą za czym dokładnie, ale tęsknili. Idziemy jeszcze raz?')]];
export const HASLO = q(15, 'L', 'To co piszemy na transparencie? Coś, co ludzi naprawdę boli.');
export const WYBRANE = (h) => q(16, 'O', `Piszemy: „${h}”.`);
export const PO_HASLE = [q(17, 'L', 'Mocne. Nie rozumiem, ale czuję.'), q(18, 'L', 'Moja mama by poszła. Moja mama nigdzie nie chodzi.'), q(19, 'L', 'O, tu mam ciarki. Albo komara.')];
export const ROLA = { wybor: [
  { ...q(20, 'O', 'Ty bierz bęben i trzymaj rytm.'), skrot: 'Bierz bęben (łatwiej krzyczeć równo)', wynik: 'dobosz', dalej: [q(21, 'L', 'Osiem lat ogniska muzycznego. Na flecie, ale rytm to rytm.')] },
  { ...q(22, 'O', 'Ty pilnuj końca, żeby nikt nie uciekł.'), skrot: 'Pilnuj końca (ludzie rzadziej odchodzą)', wynik: 'chorazy', dalej: [q(23, 'L', 'Będę jak pies pasterski. Tylko z zaświadczeniem.')] },
  { ...q(24, 'O', 'Ty zagaduj ludzi po drodze.'), skrot: 'Zagaduj ludzi (sam kogoś przyprowadza)', wynik: 'werbuje', dalej: [q(25, 'L', 'Mówiłem, że mam dar. Raz namówiłem kuriera, żeby został na obiad.')] },
] };
export const JAK = [q(26, 'L', 'Słuchaj, co ludzie mruczą pod nosem, i krzycz równo z bębnem to, co ich boli. Kto usłyszy swoje, ten dołączy.'), q(27, 'L', 'Ale każde hasło kogoś wkurza. Jak się pokłócą, dopisz coś ogólnego: nikt się nie obrazi, ale i nikt się nie zapali.')];

// ---------- przechodzień: { id tematu: [strona 0, strona 1] } ----------
export const CHCE = {
  golebie: ['Gołębi jest za mało. Mówię to na głos pierwszy raz w życiu.', 'Gołębie. Jest ich za dużo i one o tym wiedzą.'], hulajnogi: ['Zostawcie hulajnogi w spokoju. To moja jedyna wolność.', 'Hulajnogi do rzeki. Wszystkie. Moją też.'], kawa: ['Kawa ma kosztować tyle, ile kawa. Pięć złotych i do widzenia.', 'Kawa jest za tania. Siedzą tam ludzie, których nie znam.'],
  poniedzialek: ['Poniedziałki. Kto to w ogóle wymyślił i czy żyje?', 'Mógłby być sam poniedziałek. Jest porządek, są maile.'], cisza: ['Chcę ciszy. Tylko nie mówcie tego za głośno.', 'Za cicho tu. Protestujecie jak w bibliotece.'], schody: ['Schody tylko w dół. W górę niech będzie winda.', 'Schody tylko pod górę! Naród musi mieć łydki.'],
};
export const zaczepka = (kobieta) => q(28, 'O', kobieta ? 'Dzień dobry! Przeciw czemu by pani poszła?' : 'Dzień dobry! Przeciw czemu by pan poszedł?');
export const TAK = [q(29, 'P', 'No i to rozumiem! Idę.'), q(30, 'P', 'Miałam iść do dentysty, ale to ważniejsze.', { k: 1 }), q(31, 'P', 'Miałem iść na siłownię. Od dwóch lat.', { k: 0 }), q(32, 'P', 'Wreszcie ktoś to powiedział. Gdzie jest początek kolejki?')];
export const ZGODA = [q(33, 'P', 'Niech będzie. Pod czymś takim podpisze się każdy, bo nic nie znaczy.'), q(34, 'P', 'Hm. Ani tak, ani nie. Czuję się zrozumiany przez państwo.', { k: 0 }), q(35, 'P', 'Hm. Ani tak, ani nie. Czuję się zrozumiana przez państwo.', { k: 1 })];
export const NIE = [q(36, 'P', 'To idźcie sobie beze mnie. Założę własny protest.'), q(37, 'P', 'Zapamiętam tę twarz. Do widzenia.')];

// ---------- marsz: krótkie głosy nad głowami ----------
export const RADOSC = ['No właśnie!', 'O to, to!', 'Nareszcie!', 'Idę z wami!', 'Moje życie!', 'Dobrze gada!'];
export const CIEKAWI = ['A co tu się dzieje?', 'Idą, to ja też.', 'Rozdają coś?'];
export const OBRAZA = ['Skandal!', 'Chyba żartujecie!', 'Wstyd!', 'No nie, pa.'];
export const WYCHODZI = ['Mam obiad.', 'Nudy, pa.', 'Zimno mi.', 'Autobus mi ucieka.', 'Myślałem, że to kolejka.'];
export const NUDNE = 'Znowu to samo?';
export const ZA_MALO = q(38, 'L', 'Stój! Dla mniej niż dwunastu osób auta nie staną. Dozbieraj ludzi po tej stronie!');
export const ULICA = [q(39, 'L', 'Patrz! Marszałkowska stoi! Dla nas! Nikt nie wie dlaczego!')];
export const PLAC = q(40, 'L', 'Tu mało kogo zwerbujesz. Trzymaj zapał, bo się rozejdą!');
export const PELNO = q(41, 'L', 'Trzydzieści osób! Teraz to jest protest! Nadal nie wiem jaki!');
// Pytania z tłumu w trakcie marszu. z: zmiana zapału, u: ile osób odchodzi, d: ile dołącza.
export const PYTANIA = [
  { p: 'A właściwie przeciw czemu idziemy?', o: [{ t: 'Przeciw!', z: 18, r: 'PRZECIW! PRZECIW!' }, { t: 'Zaraz wyjaśnię.', z: -14, r: 'Aha. Czyli nie wiadomo.' }, { t: 'A ty czemu idziesz?', z: 6, r: 'Bo wszyscy szli...' }] },
  { p: 'Będzie coś do jedzenia?', o: [{ t: 'Pod Pałacem!', z: 14, r: 'Szybciej, ludzie!' }, { t: 'To jest protest głodowy.', z: -4, u: 2, r: 'A, to ja podziękuję.' }, { t: 'Zjemy system.', z: 9, r: 'Z sosem czosnkowym!' }] },
  { p: 'Mogę iść z psem? Pies jest przeciw.', o: [{ t: 'Pies prowadzi!', z: 15, r: 'Słyszałeś, Burek?' }, { t: 'Pies musi mieć zgodę.', z: -8, r: 'To go nie znacie.' }, { t: 'A przeciw czemu?', z: 5, r: 'Przeciw kotom. Klasyka.' }] },
  { p: 'Kto tu jest szefem?', o: [{ t: 'Nikt! To oddolne!', z: 13, r: 'To się czuje!' }, { t: 'Ja.', z: -7, r: 'O, już się zaczyna.' }, { t: 'Leszek.', z: 4, r: 'Kto to jest Leszek?' }] },
  { p: 'Pada? Bo jak pada, to ja nie protestuję.', o: [{ t: 'To łzy systemu!', z: 14, r: 'Poetycko. Zostaję.' }, { t: 'Nie pada.', z: 2, r: 'No to dobrze.' }, { t: 'Trochę pada.', z: -5, u: 1, r: 'Wiedziałem. Idę po parasol.' }] },
  { p: 'Mam pomysł! Zróbmy sobie przerwę!', o: [{ t: 'Precz z przerwami!', z: 16, r: 'Precz! Precz!' }, { t: 'Pięć minut.', z: -16, u: 2, r: 'To ja tylko po kawę.' }, { t: 'Zapisz to na kartce.', z: 5, r: 'Mam już trzy strony.' }] },
];

// ---------- kontrprotest ----------
export const KONTRA = [q(42, 'J', 'Stop! Dalej nie przejdziecie. My tu protestujemy przeciw protestom.'), q(43, 'O', 'Ale to też jest protest.'), q(44, 'J', 'Nasz jest przeciw. Wasz jest za tym, żeby był. To zupełnie co innego.')];
// Trzy rundy. K: konkret, Z: zgoda, A: absurd; `dobre` to odpowiedź, która trafia do ludzi pani Jolanty. Dwa razy ten sam rodzaj z rzędu już nie działa.
export const RUNDY = [
  { p: q(45, 'J', 'Przez takich jak wy ludzie nie mogą spokojnie narzekać w domu!'), dobre: 'A', o: { K: [q(46, 'O', 'Mamy zgodę z urzędu. Proszę, pieczątka.'), q(47, 'J', 'Pieczątkę to ja też mam. Z ziemniaka.')], Z: [q(48, 'O', 'Rozumiem. Dom to dobre miejsce.'), q(49, 'J', 'Niech mnie pan nie rozumie, ja tu pracuję!')], A: [q(50, 'O', 'To narzekajcie z nami. Na nas. Tylko głośniej.'), q(51, 'J', 'Hm. Narzekać na was, ale razem z wami. Janusz, zapisz to.')] } },
  { p: q(52, 'J', 'A w ogóle to głośno, brzydko i transparent krzywy!'), dobre: 'Z', o: { K: [q(53, 'O', 'Jest prosty. Mierzyliśmy.'), q(54, 'J', 'Ja mam oko. Trzydzieści lat w kafelkach.')], Z: [q(55, 'O', 'Krzywy. Ma pani rację. Przyda nam się ktoś z okiem.'), q(56, 'J', 'No... z lewej dwa centymetry wyżej. Nie mogę na to patrzeć, dajcie.')], A: [q(57, 'O', 'To nie transparent. To świat jest krzywy.'), q(58, 'J', 'Tak mówił mój drugi mąż.')] } },
  { p: q(59, 'J', 'Ostatnie pytanie. Czego wy w ogóle chcecie?'), dobre: 'A', o: { K: [q(60, 'O', 'Wszystko jest na transparencie. Trzy punkty.'), q(61, 'J', 'Przeczytałam. Dwa razy. Czuję się gorzej.')], Z: [q(62, 'O', 'Tego samego co pani. Spokoju.'), q(63, 'J', 'To idźcie do domu i będzie spokój!')], A: [q(64, 'O', 'Niczego. I nie odpuścimy, dopóki tego nie dostaniemy.'), q(65, 'J', 'Matko. To jest najuczciwsze, co słyszałam w tym mieście.')] } },
];
export const ZNOWU = q(66, 'J', 'To samo mówił pan przed chwilą. Innym tonem.');
export const KONIEC_KONTRY = {
  wszyscy: [q(67, 'J', 'Dobra. Janusz, zwijaj protest przeciw protestom. Idziemy protestować za protestem przeciw niczemu.')],
  czesc: [q(68, 'J', 'Połowa moich chce z wami. Druga połowa jest przeciw połowie. Zabierajcie i idźcie.')],
  nikt: [q(69, 'J', 'Słabe. Pięcioro waszych właśnie przeszło na moją stronę. Droga wolna, i tak wam nie pomoże.')],
};

// ---------- Pałac ----------
export const PALAC = { wita: q(70, 'U', 'Dzień dobry. Wydział Zgromadzeń i Zieleni. Państwo w sprawie?'), liczy: (n) => q(71, 'U', `Chwileczkę, liczę. Wyszło mi ${n}.`), malo: q(72, 'U', 'Poniżej trzydziestu osób to jest wycieczka. Wycieczki są od strony kas.') };
export const BLEF = { wybor: [
  { ...q(73, 'O', 'Proszę policzyć jeszcze raz, razem z oburzeniem.'), skrot: 'Proszę doliczyć oburzenie (działa przy dużym zapale)', wynik: 'blef' }, { ...q(74, 'O', 'Zaraz wrócimy. Będzie nas więcej.'), wynik: 'wraca' },
] };
export const BLEF_TAK = q(75, 'U', 'Faktycznie. Oburzenie liczy się jako osoba towarzysząca. Zgadza się, trzydzieści.'), BLEF_NIE = q(76, 'U', 'Oburzenia nie widzę. Widzę zmęczenie. Zapraszam w większym gronie.');
export const DOSC = q(77, 'U', 'Zgadza się. To jest protest. Gratuluję, mało kto dochodzi do tego etapu. Czego państwo chcą?');
export const NICZEGO = q(78, 'O', 'Niczego!'), CHCEMY = (h) => q(79, 'O', `„${h}”!`);
export const ODPOWIEDZ = {
  nic: [q(80, 'U', 'Niczego? Chwileczkę, sprawdzę w budżecie. Tak. To możemy zagwarantować od ręki.'), q(81, 'L', 'Wygraliśmy! Ludzie, wygraliśmy! Nic nam dali! Całe nic!', { nastroj: 'smiech' })],
  ogolnik: [q(82, 'U', 'To hasło jest zgodne ze stanowiskiem urzędu, ze stanowiskiem przeciwnym i z moim sernikiem. Podpisuję.'), q(83, 'L', 'Podpisał! Nie wiem co, ale podpisał!', { nastroj: 'smiech' })],
  konkret: [q(84, 'U', 'Kierujemy to do konsultacji. Potrwają do dwa tysiące czterdziestego pierwszego roku. Kawa jest w holu.'), q(85, 'L', 'Konsultacje! Słyszeliście? Będą nas konsultować! Wygraliśmy!', { nastroj: 'smiech' })],
};
export const NAGRODA = [q(86, 'L', 'Trzymaj, sto pięćdziesiąt, jak obiecałem. I karta. Cały protest się na niej nie zmieścił, więc jest tylko sedno.'), q(87, 'O', 'Pusta?'), q(88, 'L', 'Mówię przecież. Sedno.')], JESZCZE_RAZ = [q(89, 'L', 'I po wszystkim. Jutro będzie nowy. Coś się nie wymyśli.')];
