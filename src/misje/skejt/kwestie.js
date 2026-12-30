// Teksty gry w S.K.A.T.E. Litery: O Oskar, L Bolo, N Dany, D Domino, J Majka, A Pan Andrzej. Bez three.js.
const q = (kto, tekst, o = {}) => ({ kto, tekst, ...o });
export const IMIE = { O: 'Oskar', L: 'Bolo', N: 'Dany', D: 'Domino', J: 'Majka', A: 'Pan Andrzej' };
export const WOLA = [q('L', 'Oskar! Chodź, gramy w S.K.A.T.E.!'), q('L', 'Ej, ty od brokułów! Umiesz coś poza hulajnogą?'), q('L', 'Beton wolny, tabela pusta. Kto gra?')];
export const POCZATEK = [
  q('L', 'To ty wygoniłeś brokuły? Szacun. Trzy dni patrzyłem, jak driftują po moim betonie.'),
  { wybor: [
    q('O', 'Po twoim? Zagroda jest wszystkich.', { dalej: [q('L', 'Wszystkich, wszystkich. Ale tabelę prowadzę ja.')] }),
    q('O', 'Ktoś musiał. Ty czemu ich nie wygoniłeś?', { dalej: [q('L', 'Miałem kontuzję. Psychiczną.')] }),
  ] },
  q('L', 'Jestem Bolo. Jak już jest gdzie jeździć, to gramy w S.K.A.T.E. Pięć osób, jedna tabela, zero litości.'),
];
export const PYTA_ZASADY = [q('L', 'Znasz zasady?')];
export const ZASADY = [
  q('L', 'Jeden ustawia trik, drugi musi zrobić to samo. Nie zrobi, dostaje literę. Pięć liter, S, K, A, T, E, i po tobie.'),
  q('L', 'Ustawiasz, dopóki lądujesz. Spadniesz, ustawia ten drugi. Każdy trik można ustawić raz.'),
  q('L', 'Gramy na płaskim. Rampy, murki i ślizgi się nie liczą. A przy ostatniej literze masz dwie próby, bo jesteśmy ludźmi.'),
];
export const KOGO = [q('L', 'To kogo bierzesz?'), q('L', 'Dobra, wybieraj ofiarę. Albo kata.'), q('L', 'Tabela czeka. Z kim?')];
export const NARAZIE = q('O', 'Na razie odpuszczam.');
export const ZMIANA = [q('L', 'Czyli ze mną. Odłóżcie telefony, będzie na co patrzeć.')];

// Przed meczem: rywal zaczepia, a odpowiedź Oskara zmienia jego grę (NASTROJE w skaterzy.js).
const odp = (doc, szac, r1, r2) => ({ wybor: [
  { ...q('O', doc), skrot: `„${doc}” (zagra ostrzej i częściej spadnie)`, wynik: 'docinki', dalej: [r1] },
  { ...q('O', szac), skrot: `„${szac}” (zagra ostrożnie i łatwiejsze triki)`, wynik: 'szacunek', dalej: [r2] },
  { ...q('O', 'Mniej gadania, więcej jeżdżenia.'), skrot: '„Mniej gadania, więcej jeżdżenia.” (zagra po swojemu)', wynik: 'luz' },
] });
export const PRZED = {
  dany: [q('N', 'Ja dopiero zaczynam, więc bądź miły. Albo nie. Shove-ity mam opanowane.'), odp('Pop shove-it robi nawet moja babcia.', 'Każdy kiedyś zaczynał. Jedziemy.', q('N', 'Tak? To patrz na to!'), q('N', 'Uff. Dobra, to coś prostego na początek.'))],
  domino: [q('D', 'Królu betonu, dziś ci zabiorę koronę. Kickflip śni mi się po nocach.'), odp('A heelflip też ci się śni, czy to już koszmar?', 'Twój kickflip jest najlepszy na Zagrodzie.', q('D', 'Kto ci powiedział o heelflipach?! Dobra, bez litości.'), q('D', 'No wiem. Ale miło słyszeć.'))],
  majka: [q('J', 'Oglądałam, jak jeździsz. Wiem już, czego nie umiesz.'), odp('To patrz uważnie, bo nie będzie powtórek.', 'Oho, ktoś odrobił lekcje.', q('J', 'Lubię, jak ktoś dużo mówi. Potem jest tak cicho.'), q('J', 'Zawsze odrabiam. Zaczynajmy.'))],
  bolo: [q('L', 'Ja tę tabelę wymyśliłem i tak się składa, że jestem w niej wysoko.'), odp('Wymyśliłeś ją po to, żeby raz w życiu być wysoko.', 'Dobrze to wszystko zorganizowałeś.', q('L', 'O ty. Teraz będą same 360 flipy!'), q('L', 'Dziękuję. Nikt tego nie docenia. Zagram elegancko.'))],
  andrzej: [q('A', 'Dzień dobry. Jeżdżę od osiemdziesiątego dziewiątego. Deska była z drzwi od szafy.'), odp('To może usiądzie pan na ławce, a ja zagram za dwóch?', 'Zaszczyt z panem zagrać.', q('A', 'Synu, ja na tej ławce robiłem ślizgi, jak ty byłeś w planach.', { nastroj: 'smiech' }), q('A', 'Kulturalny chłopak. Zagramy spokojnie, po staremu.'))],
};
export const ZNOWU = {
  dany: [q('N', 'Znowu ja? Super! Trenowałem całe pięć minut!')], domino: [q('D', 'Rewanż? Kolana mówią nie, serce mówi tak.')], majka: [q('J', 'Mam cię w notatkach. Strona druga.')], bolo: [q('L', 'Wróciłeś. Tabela się ucieszy.')], andrzej: [q('A', 'O, pan Oskar. Rozgrzałem biodro, możemy grać.')],
};
export const MAL_MA_RAC = {
  remis: ['Remis. Jeszcze raz.', 'To samo. Od nowa.'],
  ja: ['Zaczynasz.', 'Dobra, ty zaczynasz.'], on: ['Ja zaczynam.', 'Moje! Zaczynam.'],
};
export const RECE_NAZWY = { kamien: 'Kamień', papier: 'Papier', nozyce: 'Nożyce' };

// W trakcie meczu: dymki rywala albo Bola.
export const GRA = {
  dany: { trafil: ['Zrobiłem to?! Zrobiłem to!', 'Widzieliście?!'], spadl: ['Au. Nic mi nie jest.', 'To była rozgrzewka.'], litera: ['Masz literę! Przepraszam!'], tyTrafiles: ['Wow. Znaczy, no, spoko.'] },
  domino: { trafil: ['Prosto z marzeń.', 'Tak się to robi!'], spadl: ['Kamyk! Tu był kamyk!', 'Wiatr mi zawiał.'], litera: ['Literka dla pana.'], tyTrafiles: ['Fart.', 'No dobra, ładne.'] },
  majka: { trafil: ['Czysto.', 'Następny.'], spadl: ['Hm. Poprawię.', 'Zanotowane.'], litera: ['Tak myślałam.', 'Tego nie umiesz. Wiedziałam.'], tyTrafiles: ['Poprawnie.', 'Skreślam z listy.'] },
  bolo: { trafil: ['I to się nazywa styl!', 'Do tabeli z tym!'], spadl: ['Tego nie wpisujemy!', 'Beton krzywy!'], litera: ['Literka, zapisuję!'], tyTrafiles: ['Dobra, umiesz.', 'Kto cię tego nauczył?!'] },
  andrzej: { trafil: ['Po staremu.', 'Jak na rowerze.'], spadl: ['Biodro.', 'W dziewięćdziesiątym czwartym to siedziało.'], litera: ['Spokojnie, młody. Masz jeszcze parę.'], tyTrafiles: ['Ładnie prowadzisz stopę.', 'No proszę.'] },
};
export const DOCINKI = ['Sznurówka ci się rozwiązała!', 'Za tobą brokuł!', 'Uważaj, mama patrzy!', 'Ten trik jest niemodny!', 'Deska ci się krzywi!'];
export const PO_DOCINKU = { tak: ['Co? Gdzie?!', 'Ej, nie gadaj, jak jadę!'], nie: ['Słyszałem gorsze.', 'To teraz patrz.'] };

export const WYGRANA = {
  dany: [q('N', 'Przegrałem, ale z tobą to się nie liczy. Nauczysz mnie tego ostatniego?')], domino: [q('D', 'Dobra, korona zostaje u ciebie. Na razie. Idę trenować heelflipy.')], majka: [q('J', 'Pomyliłam się w obliczeniach. To się nie powtórzy.')], bolo: [q('L', 'Wpisuję cię nad sobą. Ołówkiem.')], andrzej: [q('A', 'Trzydzieści siedem lat na desce i ograł mnie chłopak od hulajnóg. Piękny dzień.', { nastroj: 'smiech' })],
};
export const PRZEGRANA = {
  dany: [q('N', 'Wygrałem? Ja? Mogę to komuś opowiedzieć?', { nastroj: 'smiech' })], domino: [q('D', 'I kto jest teraz królem betonu?', { nastroj: 'smiech' })], majka: [q('J', 'Zgodnie z planem. Poćwicz to, na czym spadałeś.')], bolo: [q('L', 'Tabela nie kłamie. Tabela mnie kocha.', { nastroj: 'smiech' })], andrzej: [q('A', 'Dobrze ci szło. Wróć, jak ci kolana zaczną strzelać, to pogadamy.')],
};
export const AWANS = { dany: 'Domino', domino: 'Majka', majka: 'Bolo', bolo: 'Pan Andrzej' };
export const NASTEPNY = (kto) => [q('L', { Domino: 'Dany odhaczony. Następny w tabeli jest Domino. Uważaj na kickflipy.', Majka: 'Domino leży. Teraz Majka. Ona ci zagra wszystko, czego nie umiesz.', Bolo: 'Majka przegrała? To teraz ja. Nie wierzę, że to mówię, ale się stresuję.', 'Pan Andrzej': 'Ograłeś mnie. Został jeden człowiek. Siedzi na tej ławce od dziewięćdziesiątego pierwszego.' }[kto])];
export const KROL = [q('L', 'Cała tabela twoja. Nie ma już kogo zapisywać. Oskar, jesteś królem Zagrody.'), q('O', 'To kto teraz?'), q('L', 'Rewanże, stary. Oni wszyscy będą teraz trenować.')];
export const WALKOWER = [q('L', 'Zszedłeś z deski w środku meczu. W tabeli to się nazywa walkower.')];
export const wszystkie = () => [WOLA, POCZATEK, PYTA_ZASADY, ZASADY, KOGO, NARAZIE, ZMIANA, Object.values(PRZED), Object.values(ZNOWU), Object.values(WYGRANA), Object.values(PRZEGRANA), Object.values(AWANS).map(NASTEPNY), KROL, WALKOWER].flat(4);
