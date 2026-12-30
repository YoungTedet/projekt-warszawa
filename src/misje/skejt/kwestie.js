// Teksty gry w S.K.A.T.E. Litery: O Oskar, L Bolo, K Kulka, N Dany, D Domino, G Gustaw, J Majka, I Igła, P Pola. Bez three.js.
const q = (kto, tekst, o = {}) => ({ kto, tekst, ...o });
export const IMIE = { O: 'Oskar', L: 'Bolo', N: 'Dany', J: 'Majka', K: 'Kulka', D: 'Domino', G: 'Gustaw', I: 'Igła', P: 'Pola', Z: 'Zośka', R: 'Radek', A: 'Pan Andrzej' };
export const WOLA = {
  kulka: ['Oskar! Ta rurka jest niska, obiecuję!', 'Ej, zagraj ze mną! Jeszcze nikt dziś nie chciał!'],
  domino: ['Dziewiętnaście metrów ławy, Oskar. Szkoda marnować.', 'Liczę do trzech i jadę całą linię!'],
  gustaw: ['Młody, chodź. Pokażę ci, jak się jeździło.', 'Granit trzyma. W przeciwieństwie do ciebie.'],
  igla: ['Trzy centymetry w lewo i byłoby czysto.', 'Podejdź. Tylko nie stawaj na taśmie.'],
  pola: ['Nie patrz w dół. Albo popatrz, twoja sprawa.', 'Oskar. Poręcz czeka.'],
  bolo: ['Oskar! Chodź, pokażę ci tabelę!', 'Ej, ty od brokułów! Umiesz coś poza hulajnogą?'],
  dany: ['Oskar! Murek wolny, gramy?', 'Patrz, jaka krawędź! Jak masło!'],
  majka: ['Te schody albo wcale. Grasz?', 'Oskar, rurka stygnie!'],
};
export const POCZATEK = [
  q('L', 'To ty wygoniłeś brokuły? Szacun. Trzy dni patrzyłem, jak driftują po moim betonie.'),
  { wybor: [
    q('O', 'Po twoim? Zagroda jest wszystkich.', { dalej: [q('L', 'Wszystkich, wszystkich. Ale tabelę prowadzę ja.')] }),
    q('O', 'Ktoś musiał. Ty czemu ich nie wygoniłeś?', { dalej: [q('L', 'Miałem kontuzję. Psychiczną.')] }),
  ] },
  q('L', 'Jestem Bolo. Prowadzę ranking całej Warszawy. Punkty są za mecze S.K.A.T.E. i za to, co robisz na mieście.'),
  q('L', 'Tylko nikt tu nie gra w kółko na płaskim. Każdy ma swój spot i tam się jedzie.'),
];
export const ZASADY = (kto) => [
  q(kto, 'Jeden ustawia, drugi robi to samo. Nie zrobi, dostaje literę. Pięć liter, S, K, A, T, E, i koniec.'),
  q(kto, 'Można ustawić jeden trik albo całą linię. Ustawiasz, dopóki lądujesz, i nic dwa razy.'),
  q(kto, 'Gramy na tym, co stoi na spocie. Przy ostatniej literze są dwie próby, bo jesteśmy ludźmi.'),
];
const LINIA_PO = 'Trik na płaskim możesz dorzucić przed ślizgiem albo po nim, będzie linia.';
export const TU = { rurka: `Tu gra niska rurka. ${LINIA_PO}`, murek: 'Tu gra murek. Trik przed nim i trik po nim możesz dorzucić do linii.', belka: 'Tu gra ława. Jest tak długa, że po ślizgu masz jeszcze miejsce na trik obok niej.', granit: `Tu gra granit. ${LINIA_PO}`, schody: 'Tu gra rurka albo skok przez schody. Przed schodami możesz dorzucić trik albo ślizg po belce.', scena: `Tu gra krawędź sceny. ${LINIA_PO}`, porecz: 'Tu gra poręcz. Przed schodami możesz dorzucić trik. Na dole nic już nie dorzucisz, bo będziesz się cieszyć, że żyjesz.' };
export const WOLNO = { murek: 'Jeden ślizg po murku, z flipem na wejściu albo na zejściu. Do linii możesz dorzucić trik przed murkiem i trik po nim.', schody: 'Ślizg po rurce albo trik przez całe schody. Do linii możesz dorzucić trik przed schodami albo ślizg po belce.',
  rurka: 'Jeden ślizg po rurce, z flipem na wejściu albo na zejściu. Do linii możesz dorzucić trik przed rurką i trik po niej.', belka: 'Jeden ślizg po ławie, z flipem na wejściu albo na zejściu. Do linii możesz dorzucić trik po ślizgu, jeszcze obok ławy.', granit: 'Jeden ślizg po murku, z flipem na wejściu albo na zejściu. Do linii możesz dorzucić trik przed murkiem i trik po nim.', scena: 'Jeden ślizg po krawędzi sceny, z flipem na wejściu albo na zejściu. Do linii możesz dorzucić trik przed sceną i trik po niej.', porecz: 'Jeden ślizg po poręczy, z flipem na wejściu albo na zejściu. Do linii możesz dorzucić trik przed schodami.' };
export const NIE = { rampa: 'Wyskok z rampy się nie liczy.', poza: 'To nie ta krawędź.', cyrk: 'Za dużo obrotów, tego nie nazwę.' };
export const KOGO = [q('L', 'To do kogo jedziesz?'), q('L', 'Tabela czeka. Kogo szukasz?'), q('L', 'Mów, kogo ci pokazać.')];
export const NARAZIE = q('O', 'Na razie odpuszczam.');
export const GDZIE = {
  kulka: [q('L', 'Kulka jeździ po rurce na placu Centralnym, tej przy trawniku. Dobry na początek. Tylko mu tego nie mów, bo się przejmie.')],
  domino: [q('L', 'Domino? Odwróć się. Ta długa ława tutaj, na Zagrodzie, to jego.')],
  gustaw: [q('L', 'Gustaw przesiaduje na placu Grzybowskim, przy granitowych murkach. Trików ma mało, ale nie spada. To jest najgorszy typ.')],
  igla: [q('L', 'Igła zajęła scenę po koncercie na placu Defilad. Mierzy krawędź suwmiarką. Nie żartuję.')],
  pola: [q('L', 'Pola gra na poręczy przy Złotych Tarasach. Jedenaście metrów, cztery w dół. Weź kogoś, kto zadzwoni po pomoc.')],
  dany: [q('L', 'Dany siedzi przy długim murku pod Pałacem. On tam chyba mieszka. Zaznaczam ci na mapie.')],
  majka: [q('L', 'Majka wjechała na budowę teatru, tam są prefabrykowane schody z rurką. Zaznaczam. I nie mów ochronie, że ode mnie.')],
};
export const ZA_NISKO_BOLO = (imie, od) => q('L', `${imie} gra tylko z tymi, co mają co najmniej ${od}. Ograj kogoś albo zrób coś na mieście, to wskoczysz.`);
const niska = (l, a, b, c) => (ma, od) => [q(l, a(ma, od)), q('O', b), q(l, c)];
export const ZA_NISKO = {
  domino: niska('D', (ma, od) => `Masz ${ma} punktów. Gram od ${od}. Zasady to zasady.`, 'Znamy się od lat.', 'Dlatego mówię to miło. Zrób jakąś misję albo ograj Kulkę.'),
  gustaw: niska('G', (ma, od) => `Tabela mówi ${ma}. Wróć, jak będzie ${od}.`, 'Za twoich czasów była tabela?', 'Za moich czasów była kreda. Idź pojeździć.'),
  igla: niska('I', (ma, od) => `${ma}. Potrzebne ${od}. Brakuje dokładnie ${od - ma}.`, 'Zaokrąglisz?', 'Nie zaokrąglam. Ograj Majkę albo Gustawa.'),
  pola: niska('P', (ma, od) => `Masz ${ma}. Tu się gra od ${od}, i to nie dla prestiżu, tylko dla twoich kolan.`, 'Kolana mam dobre.', 'Na razie. Wróć, jak wygrasz z Igłą.'), majka: (ma, od) => [q('J', `Widziałam tabelę. Masz ${ma}, a ja gram od ${od}. Szkoda schodów.`), q('O', 'Serio, sprawdzasz tabelę?'), q('J', 'Codziennie. Ograj Danego pod Pałacem albo zrób jakąś misję i wróć.')] };
export const SPOT = {
  kulka: [q('K', 'O rany, naprawdę przyszedłeś! Gramy z tej rurki. Jest niska, więc jak spadniesz, to też nisko.'), q('O', 'To ty jesteś ten Kulka z tabeli?'), q('K', 'Dziewiąte miejsce! Znaczy, czasem dziesiąte. Kickflipów mi nie zadawaj, dobra? Żartuję. Trochę.')],
  domino: [q('D', 'Brokuły zniknęły, ława wolna. Gramy z całej długości.'), q('O', 'Ślizg i koniec?'), q('D', 'Ślizg, zeskok i od razu trik obok. Pojedynczy trik to jest pół zdania. Ja lubię całe.')],
  gustaw: [q('G', 'Gramy z tego murka. Granit, rocznik nie wiadomo jaki, trzyma lepiej niż te wasze sklejki.'), q('O', 'Czyli same grindy?'), q('G', 'Grindy, obroty i spokój. Flipami to się macha nad patelnią.')],
  igla: [q('I', 'Stań za taśmą. Gramy z krawędzi sceny: sześć metrów osiemdziesiąt, wysokość sześćdziesiąt.'), q('O', 'Zmierzyłaś ją?'), q('I', 'Dwa razy. Flip na wejściu, flip na zejściu. Jak deska dotknie sceny centymetr za późno, to ja to widzę.')],
  pola: [q('P', 'Gramy z tej poręczy. Jedenaście metrów, na dole równo.'), q('O', 'A jak się spadnie w połowie?'), q('P', 'To się leży w połowie. Przyjeżdżam tu odpocząć. Na Dworcu za dużo ludzi patrzy.')],
  dany: [q('N', 'O, Oskar! Dobrze, że jesteś. Teraz gramy z tego murka.'), q('O', 'Myślałem, że ty tylko shove-ity na płaskim.'), q('N', 'Zagroda to była rozgrzewka. Tu gra murek: nosegrind, flip na zejściu, całe linie. Płaskie możesz dorzucić, ale samo się nie liczy.')],
  majka: [q('J', 'Gramy z tych schodów. Gra rurka, a kto nie chce rurki, ten leci nad schodami.'), q('O', 'A ochrona?'), q('J', 'Mamy umowę. Ja nie spadam, oni nie wzywają karetki. Belka przed schodami też gra, ale tylko w linii.')],
};

// Przed meczem: rywal zaczepia, a odpowiedź Oskara zmienia jego grę (NASTROJE w skaterzy.js).
const odp = (doc, szac, r1, r2) => ({ wybor: [
  { ...q('O', doc), skrot: `„${doc}” (zagra ostrzej i częściej spadnie)`, wynik: 'docinki', dalej: [r1] },
  { ...q('O', szac), skrot: `„${szac}” (zagra ostrożnie i łatwiejsze triki)`, wynik: 'szacunek', dalej: [r2] },
  { ...q('O', 'Mniej gadania, więcej jeżdżenia.'), skrot: '„Mniej gadania, więcej jeżdżenia.” (zagra po swojemu)', wynik: 'luz' },
] });
export const PRZED = {
  kulka: [q('K', 'Zacznę od noseslide. To jedyny, przy którym nie zamykam oczu.'), odp('To zamknij, będzie ci łatwiej przegrać.', 'Noseslide masz naprawdę równy.', q('K', 'Ej! Teraz to ja się zdenerwowałem! Chyba.'), q('K', 'Serio? Dzięki! Teraz się boję, że spadnę.'))],
  domino: [q('D', 'Uprzedzam, że po każdym ślizgu coś dorzucam.'), odp('Dorzuć jeszcze wymówkę, przyda się.', 'Twoje linie znam na pamięć, są świetne.', q('D', 'Dobra. To teraz tre flip, specjalnie dla ciebie.'), q('D', 'Na pamięć? To muszę je zmienić. Zacznę lekko.'))],
  gustaw: [q('G', 'Rozgrzany? Bo ja od dziewięćdziesiątego ósmego.'), odp('To już pewnie stygniesz.', 'Pięć zero masz jak z podręcznika.', q('G', 'Oho. No to zobaczymy, kto dziś będzie sztywny.'), q('G', 'Ja ten podręcznik pisałem. Kredą. Zaczynajmy.'))],
  igla: [q('I', 'Policzyłam. Mam siedem trików, których nie powtórzysz.'), odp('A policzyłaś te, na których spadniesz?', 'Tylko siedem? I tak robi wrażenie.', q('I', 'Nie ma takiej kolumny w arkuszu. Zaraz ją dodam, dla ciebie.'), q('I', 'Dobrze. Zacznę od najprostszego z siedmiu.'))],
  pola: [q('P', 'Jak chcesz, możesz jeszcze zrezygnować. Nikt nie widzi.'), odp('To ty spadasz pierwsza.', 'Szacun, że w ogóle tu jeździsz.', q('P', 'Ładnie powiedziane. Powtórz to na dole.'), q('P', 'Dziękuję. To zaczniemy od czegoś, po czym się wstaje.'))],
  dany: [q('N', 'Zaczynam zawsze od nosegrinda. Mówię, żeby było uczciwie.'), odp('Nosegrind na tym murku robi moja babcia.', 'Ładnie ten murek nawoskowałeś.', q('N', 'Tak? To ollie na murek i backside flip out. Babcia też?'), q('N', 'Trzy świeczki poszły. Dobra, zacznę spokojnie.'))],
  majka: [q('J', 'Oglądałam, jak jeździsz. Wiem już, czego nie umiesz.'), odp('To patrz uważnie, bo nie będzie powtórek.', 'Oho, ktoś odrobił lekcje.', q('J', 'Lubię, jak ktoś dużo mówi. Potem na schodach jest tak cicho.'), q('J', 'Zawsze odrabiam. Zaczynajmy.'))],
};
export const ZNOWU = {
  kulka: [q('K', 'Wróciłeś! Ćwiczyłem. Trzy razy spadłem, ale za czwartym też.')], domino: [q('D', 'Rewanż? Mam nową linię. Starej już nie lubię.')], gustaw: [q('G', 'O, młody. Myślałem, że wrócisz za rok.')], igla: [q('I', 'Poprawiłam arkusz. Jesteś w nim na czerwono.')], pola: [q('P', 'Wróciłeś na własnych nogach. Dobry znak.')],
  dany: [q('N', 'Znowu ja? Super! Nawoskowałem od nowa!')], majka: [q('J', 'Mam cię w notatkach. Strona druga.')] };
export const MAL_MA_RAC = {
  remis: ['Remis. Jeszcze raz.', 'To samo. Od nowa.'],
  ja: ['Zaczynasz.', 'Dobra, ty zaczynasz.'], on: ['Ja zaczynam.', 'Moje! Zaczynam.'],
};
export const RECE_NAZWY = { kamien: 'Kamień', papier: 'Papier', nozyce: 'Nożyce' };

// W trakcie meczu: dymki rywala albo Bola.
export const GRA = {
  ogolne: { trafil: ['Czysto!', 'Tak to się robi.'], spadl: ['Do poprawki.', 'Bywa.'], litera: ['Masz literę!'], tyTrafiles: ['No dobra, ładnie.', 'Umiesz.'] },
  kulka: { trafil: ['Udało się! Widzieliście?!', 'Ja to zrobiłem?!'], spadl: ['Wiedziałem.', 'Nic mi nie jest!'], litera: ['O nie, masz literę! Znaczy, o tak!'], tyTrafiles: ['Ale super!', 'Nauczysz mnie?'] },
  domino: { trafil: ['Kropka.', 'I całe zdanie.'], spadl: ['Zgubiłem rytm.', 'Od połowy było dobrze.'], litera: ['Litera. Piszemy dalej.'], tyTrafiles: ['Dobre zakończenie.', 'Słychać, że czujesz rytm.'] },
  gustaw: { trafil: ['Bez pośpiechu.', 'Granit pamięta.'], spadl: ['Kolano zaprotestowało.', 'Ech, kiedyś by weszło.'], litera: ['Nic to, młody. Pisz literę.'], tyTrafiles: ['No, no.', 'Tak się jeździło.'] },
  igla: { trafil: ['Zgodnie z planem.', 'Co do centymetra.'], spadl: ['Błąd pomiaru.', 'Dwa stopnie za daleko.'], litera: ['Litera. Zapisuję.'], tyTrafiles: ['W granicach normy.', 'Dokładnie. Nie lubię tego mówić.'] },
  pola: { trafil: ['Spokojnie.', 'I na dół.'], spadl: ['Żyję.', 'Dobrze, że to nie było wysoko.'], litera: ['Oddychaj. To tylko litera.'], tyTrafiles: ['Ładnie zjechałeś.', 'Nie patrzyłeś w dół. Dobrze.'] },
  dany: { trafil: ['Jak po maśle!', 'Widzieliście?!'], spadl: ['Wosk się skończył!', 'To była rozgrzewka.'], litera: ['Masz literę! Przepraszam!'], tyTrafiles: ['Wow. Znaczy, no, spoko.', 'Mój murek cię lubi.'] },
  majka: { trafil: ['Czysto.', 'Następny.'], spadl: ['Hm. Poprawię.', 'Zanotowane.'], litera: ['Tak myślałam.', 'Tego nie umiesz. Wiedziałam.'], tyTrafiles: ['Poprawnie.', 'Skreślam z listy.'] },
};
export const DOCINKI = ['Sznurówka ci się rozwiązała!', 'Za tobą brokuł!', 'Uważaj, mama patrzy!', 'Ten trik jest niemodny!', 'Deska ci się krzywi!'];
export const PO_DOCINKU = { tak: ['Co? Gdzie?!', 'Ej, nie gadaj, jak jadę!'], nie: ['Słyszałem gorsze.', 'To teraz patrz.'] };

export const WYGRANA = {
  kulka: [q('K', 'Przegrałem, ale i tak najlepszy dzień w tym tygodniu!')], domino: [q('D', 'Ostatnie słowo należało do ciebie. Dobra linia.')], gustaw: [q('G', 'No proszę. Będzie komu ten murek zostawić.')], igla: [q('I', 'Wynik niezgodny z prognozą. Sprawdzę obliczenia. Gratuluję.')], pola: [q('P', 'Wygrałeś i stoisz. Większość ma tylko jedno z dwojga.')],
  dany: [q('N', 'Na moim murku. Przy moich ludziach. Dobra, wpisuj się do tabeli.')], majka: [q('J', 'Pomyliłam się w obliczeniach. To się nie powtórzy.')] };
export const PRZEGRANA = {
  kulka: [q('K', 'Wygrałem? Wygrałem! Mogę zadzwonić do mamy?', { nastroj: 'smiech' })], domino: [q('D', 'Koniec rozdziału. Przyjdź, jak będziesz miał następny.')], gustaw: [q('G', 'Nie martw się, młody. Ja też kiedyś przegrywałem. W dziewięćdziesiątym ósmym.', { nastroj: 'smiech' })], igla: [q('I', 'Margines błędu: zero. Poćwicz flipy na zejściu.')], pola: [q('P', 'Posiedź chwilę. Za pierwszym razem wszyscy się trzęsą.')],
  dany: [q('N', 'Wygrałem! Murek, słyszałeś? Wygraliśmy!', { nastroj: 'smiech' })], majka: [q('J', 'Zgodnie z planem. Poćwicz to, na czym spadałeś.')] };
export const DALEJ = {
  kulka: [q('K', 'Teraz jedź do Danego, pod Pałac! On jest dużo lepszy ode mnie. Znaczy, trochę.')],
  dany: [q('N', 'Jak ci mało, jedź na Zagrodę do Domina. Tylko nie mów, że wygrałeś ze mną, bo się nie wystraszy.')],
  domino: [q('D', 'Teraz Gustaw, plac Grzybowski. On nie kończy zdań flipem, ale za to nigdy się nie zacina.')],
  gustaw: [q('G', 'Majka siedzi na budowie teatru i gra ze schodów. Ona cię będzie obserwować. Nie daj jej materiału.')],
  majka: [q('J', 'Dalej jest Igła, na scenie po koncercie. Ma jeszcze więcej notatek niż ja.')],
  igla: [q('I', 'Została Pola. Poręcz przy Złotych Tarasach. Policzyłam twoje szanse i wolę ich nie podawać.')],
  pola: [q('P', 'Wyżej są już tylko Bolo i Pan Andrzej.'), q('O', 'Gdzie znajdę Pana Andrzeja?'), q('P', 'Pana Andrzeja się nie szuka. On cię znajdzie.')],
};
// Mocne i słabe strony: skater mówi o sobie, a Bolo o innych.
const spis = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} i ${l.at(-1)}` : l[0]);
export const O_SOBIE = (S, { mocne, slabe }) => q(S.litera, `Najlepiej mi idzie: ${spis(mocne)}. Najsłabiej: ${spis(slabe)}. Tylko nie wykorzystuj tego za bardzo.`);
export const O_NIM = (S, { mocne, slabe }) => q('L', `${S.imie}. Mocne strony: ${spis(mocne)}. Słabe: ${spis(slabe)}. Ode mnie tego nie wiesz.`);
export const WALKOWER = (kto) => [q(kto, 'Zszedłeś z deski w środku meczu. W tabeli to się nazywa walkower.')];
const LITERY = { bolo: 'L', kulka: 'K', dany: 'N', domino: 'D', gustaw: 'G', majka: 'J', igla: 'I', pola: 'P' };
export const wszystkie = () => [Object.entries(WOLA).flatMap(([id, l]) => l.map((t) => q(LITERY[id], t))), POCZATEK, ZASADY('L'), KOGO, NARAZIE, Object.values(GDZIE), ZA_NISKO_BOLO('Majka', 970), Object.values(ZA_NISKO).map((f) => f(940, 970)), Object.values(SPOT), Object.values(PRZED), Object.values(ZNOWU), Object.values(WYGRANA), Object.values(PRZEGRANA), Object.values(DALEJ), WALKOWER('N')].flat(4);
