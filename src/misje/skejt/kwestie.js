// Teksty gry w S.K.A.T.E. Litery: O Oskar, L Bolo, N Dany, J Majka. Bez three.js.
const q = (kto, tekst, o = {}) => ({ kto, tekst, ...o });
export const IMIE = { O: 'Oskar', L: 'Bolo', N: 'Dany', J: 'Majka' };
export const WOLA = {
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
export const TU = { murek: 'Tu gra murek. Trik przed nim i trik po nim możesz dorzucić do linii.', schody: 'Tu gra rurka albo skok przez schody. Przed schodami możesz dorzucić trik albo ślizg po belce.' };
export const WOLNO = { murek: 'Jeden ślizg po murku, z flipem na wejściu albo na zejściu. Do linii możesz dorzucić trik przed murkiem i trik po nim.', schody: 'Ślizg po rurce albo trik przez całe schody. Do linii możesz dorzucić trik przed schodami albo ślizg po belce.' };
export const NIE = { rampa: 'Wyskok z rampy się nie liczy.', poza: 'To nie ta krawędź.', cyrk: 'Za dużo obrotów, tego nie nazwę.' };
export const KOGO = [q('L', 'To do kogo jedziesz?'), q('L', 'Tabela czeka. Kogo szukasz?'), q('L', 'Mów, kogo ci pokazać.')];
export const NARAZIE = q('O', 'Na razie odpuszczam.');
export const GDZIE = {
  dany: [q('L', 'Dany siedzi przy długim murku pod Pałacem. On tam chyba mieszka. Zaznaczam ci na mapie.')],
  majka: [q('L', 'Majka wjechała na budowę teatru, tam są prefabrykowane schody z rurką. Zaznaczam. I nie mów ochronie, że ode mnie.')],
};
export const ZA_NISKO_BOLO = (imie, od) => q('L', `${imie} gra tylko z tymi, co mają co najmniej ${od}. Ograj kogoś albo zrób coś na mieście, to wskoczysz.`);
export const ZA_NISKO = { majka: (ma, od) => [q('J', `Widziałam tabelę. Masz ${ma}, a ja gram od ${od}. Szkoda schodów.`), q('O', 'Serio, sprawdzasz tabelę?'), q('J', 'Codziennie. Ograj Danego pod Pałacem albo zrób jakąś misję i wróć.')] };
export const SPOT = {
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
  dany: [q('N', 'Zaczynam zawsze od nosegrinda. Mówię, żeby było uczciwie.'), odp('Nosegrind na tym murku robi moja babcia.', 'Ładnie ten murek nawoskowałeś.', q('N', 'Tak? To ollie na murek i backside flip out. Babcia też?'), q('N', 'Trzy świeczki poszły. Dobra, zacznę spokojnie.'))],
  majka: [q('J', 'Oglądałam, jak jeździsz. Wiem już, czego nie umiesz.'), odp('To patrz uważnie, bo nie będzie powtórek.', 'Oho, ktoś odrobił lekcje.', q('J', 'Lubię, jak ktoś dużo mówi. Potem na schodach jest tak cicho.'), q('J', 'Zawsze odrabiam. Zaczynajmy.'))],
};
export const ZNOWU = { dany: [q('N', 'Znowu ja? Super! Nawoskowałem od nowa!')], majka: [q('J', 'Mam cię w notatkach. Strona druga.')] };
export const MAL_MA_RAC = {
  remis: ['Remis. Jeszcze raz.', 'To samo. Od nowa.'],
  ja: ['Zaczynasz.', 'Dobra, ty zaczynasz.'], on: ['Ja zaczynam.', 'Moje! Zaczynam.'],
};
export const RECE_NAZWY = { kamien: 'Kamień', papier: 'Papier', nozyce: 'Nożyce' };

// W trakcie meczu: dymki rywala albo Bola.
export const GRA = {
  dany: { trafil: ['Jak po maśle!', 'Widzieliście?!'], spadl: ['Wosk się skończył!', 'To była rozgrzewka.'], litera: ['Masz literę! Przepraszam!'], tyTrafiles: ['Wow. Znaczy, no, spoko.', 'Mój murek cię lubi.'] },
  majka: { trafil: ['Czysto.', 'Następny.'], spadl: ['Hm. Poprawię.', 'Zanotowane.'], litera: ['Tak myślałam.', 'Tego nie umiesz. Wiedziałam.'], tyTrafiles: ['Poprawnie.', 'Skreślam z listy.'] },
};
export const DOCINKI = ['Sznurówka ci się rozwiązała!', 'Za tobą brokuł!', 'Uważaj, mama patrzy!', 'Ten trik jest niemodny!', 'Deska ci się krzywi!'];
export const PO_DOCINKU = { tak: ['Co? Gdzie?!', 'Ej, nie gadaj, jak jadę!'], nie: ['Słyszałem gorsze.', 'To teraz patrz.'] };

export const WYGRANA = { dany: [q('N', 'Na moim murku. Przy moich ludziach. Dobra, wpisuj się do tabeli.')], majka: [q('J', 'Pomyliłam się w obliczeniach. To się nie powtórzy.')] };
export const PRZEGRANA = { dany: [q('N', 'Wygrałem! Murek, słyszałeś? Wygraliśmy!', { nastroj: 'smiech' })], majka: [q('J', 'Zgodnie z planem. Poćwicz to, na czym spadałeś.')] };
export const DALEJ = { dany: [q('N', 'Jak ci mało, jedź do Majki. Siedzi na budowie teatru i gra ze schodów. Tylko nie mów, że wygrałeś ze mną, bo się nie wystraszy.')], majka: [q('J', 'Wyżej są Igła, Bolo i Pola. Ich spoty jeszcze poznasz.'), q('O', 'A Pan Andrzej?'), q('J', 'Pana Andrzeja się nie szuka. On cię znajdzie.')] };
export const WALKOWER = (kto) => [q(kto, 'Zszedłeś z deski w środku meczu. W tabeli to się nazywa walkower.')];
export const wszystkie = () => [Object.entries(WOLA).flatMap(([id, l]) => l.map((t) => q({ bolo: 'L', dany: 'N', majka: 'J' }[id], t))), POCZATEK, ZASADY('L'), KOGO, NARAZIE, Object.values(GDZIE), ZA_NISKO_BOLO('Majka', 970), ZA_NISKO.majka(940, 970), Object.values(SPOT), Object.values(PRZED), Object.values(ZNOWU), Object.values(WYGRANA), Object.values(PRZEGRANA), Object.values(DALEJ), WALKOWER('N')].flat(4);
