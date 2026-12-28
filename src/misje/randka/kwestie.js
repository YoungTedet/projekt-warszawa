// Teksty misji „Randka w ciemno”. `id` będzie nazwą pliku z nagraniem (glosy/misje/<id>), więc po nagraniu nie zmieniaj numerów. O = Oskar, G = Gracjan, P = Paula, M = Gemini w telefonie Gracjana.
// Początek (Gracjan zaczepia na ulicy, był na randce z Geminim) i wpadka z telefonem według słów Tadeusza z 28.12.2026.
const q = (kto) => (id, tekst, o = {}) => ({ id: `r${id}`, kto, tekst, ...o }), O = q('O'), G = q('G'), P = q('P'), M = q('M');
export const IMIE = { O: 'Oskar', G: 'Gracjan', P: 'Paula', M: 'Gemini' };

// ---------- spotkanie ----------
export const WOLA = [G('01', 'Ej, stary! Słuchaj, masz chwilę?'), G('02', 'Ej, ty! Chodź na moment, sprawa życia i śmierci!'), G('03', 'Stary, ratuj, no!')];
export const POCZATEK = [
  G('10', 'Ej, stary, słuchaj, bo ty wyglądasz, jakbyś ogarniał takie podrywanie. Weź mi pomóż, bo ja tu zaraz mam randkę i nic nie ogarniam.'),
  { wybor: [
    O('11', 'Ja? Ja ogarniam deskę, nie podrywanie.', { skutek: 'niepewny', dalej: [G('12', 'To i tak o jedną rzecz więcej niż ja.')] }),
    O('13', 'Spokojnie. Kto to jest i kiedy przychodzi?', { skutek: 'spokoj', dalej: [G('14', 'Paula. Za pięć minut. To znaczy była za pięć minut, jak zacząłem panikować.')] }),
    O('15', 'A co, nigdy nie byłeś na randce?', { dalej: [G('16', 'Byłem. Raz. I to jest właśnie problem.')] }),
  ] },
  G('17', 'Bo ostatnio, stary, wykupiłem sobie Gemini i z nim byłem na randce. Ale on mi nie odpowiada.'),
  { wybor: [
    O('18', 'Byłeś na randce z Geminim?', { nastroj: 'smiech', dalej: [G('19', 'No, w kawiarni. Kelnerka przyniosła dwie łyżeczki.')] }),
    O('20', 'Nie odpowiada, bo nie pisze, czy nie pasuje?', { nastroj: 'smiech', dalej: [G('21', 'Odpowiada od razu. Właśnie to mi nie odpowiada. Żadnej tajemnicy.')] }),
    O('22', 'To dzisiaj telefon zostaje w kieszeni. Umowa?', { skutek: 'telefon', dalej: [G('23', 'Umowa. Tylko w nagłych wypadkach. Dobra, prawie umowa.')] }),
  ] },
  O('24', 'Dobra. To jaki masz plan?'),
  G('25', 'Mam słuchawkę w uchu. Ty siadasz naprzeciwko i mówisz mi, co mam gadać. Ja powtarzam. Co może pójść źle?'),
  { wybor: [
    O('26', 'Wszystko. Ale dobra, pomogę.', { wynik: true, dalej: [G('27', 'Dzięki, stary! Tylko patrz na jej miny, bo ja z nerwów nic nie widzę.')] }),
    O('28', 'Siadaj i rób, co mówię.', { wynik: true, skutek: 'spokoj', dalej: [G('29', 'Tak jest. I patrz na jej miny, bo ja z nerwów nic nie widzę.')] }),
    O('30', 'Sorry, nie teraz.', { wynik: false, dalej: [G('31', 'Jasne. To ja tu sobie postoję i się spocę.')] }),
  ] },
];
export const ZNOWU = [
  G('32', 'Stary! Paula dała mi jeszcze jedną szansę. Powiedziała, że z ciekawości.'),
  { wybor: [O('33', 'To siadamy. Słuchawka w ucho.', { wynik: true, dalej: [G('34', 'Już jest. Nie wyjmowałem od ostatniego razu.')] }), O('35', 'Tym razem bez telefonu, okej?', { wynik: true, skutek: 'telefon', dalej: [G('36', 'Okej. Leży w kieszeni. Wibruje, ale leży.')] }), O('37', 'Nie teraz, stary.', { wynik: false, dalej: [G('38', 'Dobra. Poćwiczę na gołębiach.')] })] },
];

// ---------- randka ----------
export const PRZYSZLA = G('45', 'Halo, halo. Słyszysz mnie? Idzie. Nic nie mów. To znaczy mów!');
export const CZESC = [P('46', 'Cześć. Gracjan, tak?'), G('47', 'Tak. To znaczy cześć. Tak.')];
// Temat: Paula mówi zawsze to samo, ale z jedną z dwóch min (`miny`), i to mina decyduje, co zadziała.
// Opcja: szept (co Oskar mówi do ucha; to jest też napis na przycisku), mowi (co z tego wychodzi), krzywo (co wychodzi, gdy Gracjan panikuje), ile [przy pierwszej minie, przy drugiej], tak / nie (odpowiedź Pauli).
const op = (nr, szept, mowi, krzywo, ile, tak, nie) => ({ szept: O(`${nr}1`, szept), mowi: G(`${nr}2`, mowi), krzywo: G(`${nr}3`, krzywo), ile, tak: tak && P(`${nr}4`, tak), nie: nie && P(`${nr}5`, nie) });
export const TEMATY = [
  { id: 'spoznienie', pierwszy: true, P: P('100', 'Wiesz, że spóźniłeś się dwadzieścia minut?'), miny: ['rozbawiona', 'zla'], opcje: [
    op('11', 'Obróć to w żart.', 'Dwadzieścia? Jak na Warszawę to jestem przed czasem.', 'W Warszawie jestem przed czasem od dwudziestu lat.', [13, -9], 'Powiem to jutro swojej szefowej.', 'Zabawne. Dzwoniłam dwa razy.'),
    op('12', 'Przeproś ją. Szczerze.', 'Masz rację, przepraszam. Chodziłem wokół tej ławki i bałem się podejść.', 'Przepraszam, że za tobą chodziłem. To znaczy wokół.', [-4, 13], 'Dobra. To akurat było szczere.', 'Przecież żartuję. Nie rób takiej miny.'),
    op('13', 'Zwal na tramwaj.', 'To nie ja, to tramwaj. To znaczy ja w tramwaju.', 'To nie ja, to był tramwaj podobny do mnie.', [-9, -12], null, 'Widziałam cię. Stałeś za drzewem.'),
  ] },
  { id: 'praca', P: P('200', 'To czym ty się właściwie zajmujesz?'), miny: ['ciekawa', 'znudzona'], opcje: [
    op('21', 'Opowiedz coś z pracy.', 'Naprawiam windy. Wczoraj wyciągałem jamnika, który sam pojechał na szóste.', 'Jestem windą. To znaczy w windach. Jamnik też.', [13, -7], 'Czekaj, jamnik sam wcisnął guzik?', 'Aha. Windy. Super.'),
    op('22', 'Odbij piłkę, zapytaj o nią.', 'Windy, nic ciekawego. A ty co byś robiła, gdybyś nic nie musiała?', 'A ty co robisz, jak nic nie robisz?', [-5, 13], 'O. Miałabym łódkę i żadnego zasięgu.', 'Ej, zapytałam pierwsza.'),
    op('23', 'Powiedz, że dobrze zarabiasz.', 'Zarabiam naprawdę dobrze. Jak na windy.', 'Zarabiam na windzie. W górę i w dół.', [-10, -9], null, 'No to gratuluję.'),
  ] },
  { id: 'cisza', P: P('300', 'Spokojnie tu, nie?'), miny: ['speszona', 'znudzona'], opcje: [
    op('31', 'Przyznaj, że się stresujesz.', 'Spokojnie, a ja się i tak stresuję. Od rana ćwiczyłem samo „cześć”.', 'Stresujesz mnie od samego rana.', [14, -5], 'Serio? Ja zmieniałam buty cztery razy.', 'To widać. I trochę słychać.'),
    op('32', 'Zaproponuj coś, rozruszaj ją.', 'Aż za bardzo. Pokażę ci miejsce, gdzie gołębie kradną ludziom frytki.', 'Aż za bardzo. Kradnę frytki gołębiom, idziesz?', [-7, 13], 'Zorganizowana grupa gołębi? Dobra, to już brzmi jak plan.', 'Może jeszcze chwilę posiedźmy, co?'),
    op('33', 'Powiedz, że ma piękne oczy.', 'Masz piękne oczy. Obydwa.', 'Masz oczy. Policzyłem, obydwa.', [-10, -6], null, 'Dzięki. Tak, mam dwa.'),
  ] },
  { id: 'muzyka', P: P('400', 'A ty czego słuchasz?'), miny: ['ciekawa', 'rozbawiona'], opcje: [
    op('41', 'Opowiedz o czymś, co kochasz.', 'Dziadka. Grał na Pradze na akordeonie i mam go na dwunastu kasetach.', 'Dziadka mam na kasetach. Całego.', [14, -5], 'Na kasetach? Chciałabym tego posłuchać.', 'O. A ja już miałam przygotowany żart o techno.'),
    op('42', 'Przyznaj się do czegoś głupiego.', 'Disco polo. Ale tylko, jak odkurzam.', 'Odkurzacza. Głównie odkurzacza.', [-4, 13], 'Musisz mi kiedyś pokazać, jak odkurzasz.', 'Aha. A tak poza odkurzaniem?'),
    op('43', 'Powiedz, że wszystkiego.', 'Wszystkiego po trochu.', 'Wszystkich po trochu.', [-9, -8], null, 'Czyli niczego. Okej.'),
  ] },
  { id: 'przyjscie', P: P('500', 'Wiesz, że miałam dzisiaj nie przyjść?'), miny: ['speszona', 'zla'], opcje: [
    op('51', 'Zapytaj delikatnie dlaczego.', 'A co się stało? Jak nie chcesz, to nie mów.', 'Co się z tobą stało? Nie mów.', [14, -6], 'Ostatni przez godzinę pokazywał mi wykresy. Na razie wygrywasz.', 'Nie chcę. Dlatego nie mówię.'),
    op('52', 'Doceń, że jednak przyszła.', 'To dzięki, że jednak jesteś. Wiem, że zacząłem słabo.', 'Dzięki, że jesteś. Ktoś musiał.', [-4, 12], 'No dobra. Masz u mnie jeszcze kwadrans.', 'Nie musisz mi dziękować. Trochę mi głupio.'),
    op('53', 'Powiedz, że ty też miałeś.', 'Ja też miałem nie przyjść. Był mecz.', 'Ja też miałem nie przyjść. I jestem.', [-10, -12], null, 'Romantyk.'),
  ] },
  { id: 'golab', P: P('600', 'Ten gołąb się na nas patrzy.'), miny: ['rozbawiona', 'znudzona'], opcje: [
    op('61', 'Pociągnij ten żart.', 'To mój kolega. Przyszedł zobaczyć, jak mi idzie.', 'To mój kolega. Ja też jestem gołębiem.', [13, -6], 'I jak, da ci dobrą ocenę?', 'Mhm. Pozdrów kolegę.'),
    op('62', 'Zmień temat, zapytaj o coś dużego.', 'Niech patrzy. Co ostatnio zrobiłaś pierwszy raz w życiu?', 'Niech patrzy. Pamiętasz swojego pierwszego gołębia?', [-5, 14], 'O, dobre pytanie. Skoczyłam do Wisły. W październiku. Nie polecam.', 'Nie, nie, wracajmy do gołębia.'),
    op('63', 'Opowiedz coś mądrego o gołębiach.', 'Gołąb waży około trzystu gramów.', 'Ja ważę około trzystu gołębi.', [-6, -11], null, 'Skąd ty to wiesz? Albo nie, nie mów.'),
  ] },
  { id: 'weekend', P: P('700', 'A jakie masz plany na weekend?'), miny: ['ciekawa', 'speszona'], opcje: [
    op('71', 'Zaproś ją. Wprost.', 'Zapiekanka z tobą. Jeśli masz ochotę.', 'Zapiekanka. Z ciebie. To znaczy z tobą.', [14, -7], 'Mam. Ale sosy wybieram ja.', 'Może nie tak szybko, dobrze?'),
    op('72', 'Bez ciśnienia. Zostaw jej wybór.', 'Jeszcze żadnych. Jakbyś miała ochotę, to daj znać, bez ciśnienia.', 'Nie mam ciśnienia. Od soboty.', [-5, 13], 'Lubię, jak ktoś mówi „bez ciśnienia”. Dam znać.', 'Czyli mam sama zgadnąć, że mnie zapraszasz?'),
    op('73', 'Udawaj zajętego.', 'Mam pełny grafik. Może w marcu.', 'Mam pełny grafik. To jest pusty, ale mam.', [-11, -9], null, 'To do marca.'),
  ] },
];
export const CO = [P('50', 'Co takiego?'), P('51', 'Czekaj, powtórz to.'), P('52', 'Ty to naprawdę powiedziałeś na głos.')]; // po przekręconym zdaniu
export const DUKA = [G('53', 'No. Tak. Ławka.'), G('54', 'Hm. No właśnie.'), G('55', 'Ja też. To znaczy co?')]; // nikt mu nie podpowiedział
export const ODDYCHAJ = [O('56', 'Oddychaj. Dobrze ci idzie.'), O('57', 'Ręce na kolana i oddech.'), O('58', 'Spokojnie. Ona też się stresuje.')];

// ---------- telefon ----------
export const SIEGA = [G('60', 'Czekaj, ja tylko coś sprawdzę.'), G('61', 'Sekunda. Odpisuję mamie.'), G('62', 'Momencik, budzik.')];
export const SCHOWAJ = [O('63', 'Schowaj ten telefon!'), O('64', 'Telefon! Do kieszeni!'), O('65', 'Stary, zostaw Geminiego!')];
export const SCHOWAL = [G('66', 'A nie, jednak nic.'), G('67', 'Już, już. To nie mama.'), G('68', 'Nieważne. Budzik może poczekać.')];
// Zdążył: czyta z ekranu to, co podpowiedział mu Gemini.
export const CZYTA = [
  [G('70', 'Masz bardzo symetryczną twarz.'), P('71', 'Dziękuję? Chyba?')],
  [G('72', 'Świetne pytanie! Rozłóżmy je na trzy punkty.'), P('73', 'Ale ja o nic nie pytałam.')],
  [G('74', 'Jako model językowy nie mam ulubionego koloru. To znaczy niebieski.'), P('75', 'Jako co?')],
  [G('76', 'Czy chcesz, żebym przygotował wersję bardziej romantyczną?'), P('77', 'Kogo ty pytasz?')],
];

// ---------- wpadka ----------
export const WPADKA = [M('80', 'Oczywiście! Oto pięć sposobów, żeby Paula cię polubiła. Sposób pierwszy: nie mów jej, że mnie pytasz.'), P('81', 'Ej. Czemu ty gadasz z Geminim?')];
export const RATUJ = G('82', 'Stary, co ja mam powiedzieć?');
// Trzy kroki. `ile` jest tu dla każdej miny osobno, bo zależy od tego, jak poszła randka.
const wp = (nr, szept, mowi, krzywo, ile, tak, nie, o = {}) => ({ ...op(nr, szept, mowi, krzywo, ile, tak, nie), ...o });
export const TLUMACZ = [
  { id: 'czemu', opcje: [
    wp('83', 'Powiedz, że to twój były.', 'To mój były. Byliśmy na jednej randce, ale mi nie odpowiadał.', 'To mój były. Odpowiadał mi na wszystko.', { rozbawiona: 17, speszona: -12, zla: -14 }, 'Dobra, to było niezłe. I co, dalej do ciebie pisze?', 'Ja pytam poważnie.'),
    wp('84', 'Powiedz prawdę. Że się bałeś.', 'Bo bałem się, że palnę coś głupiego. A zależało mi, żeby było dobrze.', 'Bo bałem się, że palniesz coś głupiego.', { rozbawiona: 5, speszona: 17, zla: 11 }, 'Wolę głupie i twoje niż mądre i z telefonu.', 'Słucham?'),
    wp('85', 'Powiedz, że sprawdzałeś pogodę.', 'Sprawdzałem pogodę.', 'Sprawdzałem Paulę. Pogodę!', { rozbawiona: -10, speszona: -15, zla: -17 }, null, 'I pogoda ma pięć sposobów, żebym cię polubiła?'),
  ] },
  { id: 'dalej', P: P('86', 'I dalej będziesz go pytał, co masz mi mówić?'), opcje: [
    wp('87', 'Niech go przy niej skasuje.', 'Nie. Patrz, kasuję. Pyta, czy na pewno. Na pewno.', 'Nie. Patrz, kasuję. O, skasowałem zdjęcia.', { rozbawiona: 6, speszona: 14, zla: 14 }, 'Zapytał, czy na pewno? Zazdrosny.', 'Dobra, przestań już klikać.'),
    wp('88', 'Niech zapyta o to ją.', 'Wolę pytać ciebie. Co chciałabyś teraz usłyszeć?', 'Wolę pytać ciebie. Podaj trzy przykłady.', { rozbawiona: 13, speszona: 5, zla: -9 }, 'Że się cieszysz, że tu jestem. Na początek wystarczy.', 'Naprawdę mam ci to podyktować?'),
    wp('89', 'Niech powie, że tylko czasem.', 'Tylko w nagłych wypadkach.', 'Tylko w nagłych wypadkach. To jest nagły wypadek.', { rozbawiona: -8, speszona: -12, zla: -14 }, null, 'Czyli ja jestem nagły wypadek.'),
  ] },
  { id: 'ucho', P: P('90', 'A co ty masz w uchu?'), opcje: [
    wp('91', 'Koniec. Wyjmij słuchawkę i mów sam.', 'Kolegę. Siedzi tam, naprzeciwko. Cześć, Oskar. Dobra, wyjmuję.', 'Oskara. Całego. Czekaj, wyjmuję.', { rozbawiona: 9, speszona: 9, zla: 7 }, 'Ten na ławce? Myślałam, że to jakiś dziwny typ.', null, { sam: true }),
    wp('92', 'Powiedz, że to muzyka.', 'Muzyka. Taka nastrojowa.', 'Muzyka. Mówi, że mam powiedzieć, że to muzyka.', { rozbawiona: -10, speszona: -13, zla: -15 }, null, 'Dziwne. Bo ta muzyka mówi „powiedz, że to muzyka”.'),
    wp('93', 'Nic nie mów, tylko się uśmiechnij.', 'Eee. Ucho.', 'Uśmiechnij się. O nie, to nie było do mnie.', { rozbawiona: 4, speszona: -6, zla: -9 }, 'No tak. Głupie pytanie.', 'Aha. Ucho.'),
  ] },
];
export const CICHO = 'Gracjan wyjął słuchawkę. Nic nie słyszysz, zostały miny.';

// ---------- zakończenia ----------
export const KONCE = {
  dwie: { nazwa: 'Dwie słuchawki', wygrana: true, kasa: 150, l: [P('150', 'Dobra, to teraz ja. Kinga, możesz się rozłączyć.'), G('151', 'Ty też?!'), P('152', 'A skąd niby miałam wiedzieć, co odpowiadać?', { nastroj: 'smiech' })],
    po: [G('153', 'Stary, ona też miała słuchawkę! Cały czas gadałeś z jakąś Kingą!', { nastroj: 'smiech' }), { wybor: [O('154', 'Czyli to była moja randka?', { dalej: [G('155', 'Kinga mówi, że jesteś w porządku, tylko mało romantyczny.')] }), O('156', 'To kto właściwie z kim się umówił?', { dalej: [G('157', 'Ja z Paulą. Chyba. Sprawdzę jeszcze.')] })] }, G('158', 'Masz, sto pięćdziesiąt złotych. I mój numer, jakby ci kiedyś winda stanęła.')] },
  razem: { nazwa: 'Spacer', wygrana: true, kasa: 120, l: [P('160', 'Dobra, Gracjan. Chodź na ten spacer.', { nastroj: 'smiech' }), G('161', 'Teraz? Ze mną?'), P('162', 'Z tobą. Gemini zostaje w kieszeni.')],
    po: [G('163', 'Stary, idziemy na spacer! Ona mówi, że jestem zabawny!', { nastroj: 'smiech' }), { wybor: [O('164', 'Bo jesteś. Czasem niechcący.', { dalej: [G('165', 'Niechcący też się liczy.')] }), O('166', 'Bo ja jestem zabawny.', { dalej: [G('167', 'Dobra, pół na pół.')] })] }, G('168', 'Trzymaj, sto dwadzieścia złotych. I mój numer, jakby ci kiedyś winda stanęła. Lecę, bo czeka!')] },
  kolega: { nazwa: 'Napisz sam', wygrana: false, polowa: true, kasa: 40, l: [P('170', 'Fajnie było. Dziwnie, ale fajnie. Muszę lecieć.'), G('171', 'To napiszę do ciebie?'), P('172', 'Napisz. Ale sam, dobrze?')],
    po: [G('173', 'Mam do niej napisać. Sam. To dobrze czy źle?'), { wybor: [O('174', 'Dobrze. Dała ci szansę.', { dalej: [G('175', 'Szansę. Okej. Otwieram Gem… otwieram notatnik.')] }), O('176', 'Zależy, co napiszesz.', { dalej: [G('177', 'Na razie mam „cześć”. I nie wiem, czy z wykrzyknikiem.')] })] }, G('178', 'Masz cztery dychy za fatygę. Jak odpisze, to spróbujemy jeszcze raz.')] },
  kosz: { nazwa: 'Kosz', wygrana: false, kasa: 0, l: [P('180', 'Wiesz co, ja już pójdę.'), G('181', 'Ale jeszcze nie doszliśmy do sposobu drugiego.'), P('182', 'Pozdrów Geminiego.')],
    po: [G('183', 'No i poszła.'), { wybor: [O('184', 'Sorry, stary. Źle ci podpowiadałem.', { dalej: [G('185', 'Nie, no. Połowę i tak przekręciłem.')] }), O('186', 'Mówiłem, zostaw telefon.', { dalej: [G('187', 'Wiem. On też tak teraz mówi.')] })] }, G('188', 'Przeproszę ją. Sam. Wróć tu, jak będziesz miał chwilę, to spróbujemy jeszcze raz.')] },
  gemini: { nazwa: 'Paula i Gemini', wygrana: false, kasa: 0, l: [P('190', 'Daj mi na chwilę ten telefon. Gemini, co mam robić dzisiaj wieczorem?'), M('191', 'Świetne pytanie, Paula! Lubisz kino?'), P('192', 'Widzisz? On przynajmniej o coś pyta. Cześć, Gracjan.')],
    po: [G('193', 'Stary. Ona poszła do kina z moim Geminim.'), { wybor: [O('194', 'A mówiłeś, że nikomu nie odpowiada.', { nastroj: 'smiech', dalej: [G('195', 'Mnie nie odpowiadał. Jej odpowiada. Tak to jest w życiu.')] }), O('196', 'Z twoim telefonem?', { dalej: [G('197', 'Z moim telefonem. I z moim abonamentem.')] })] }, G('198', 'Jak odda telefon, to spróbujemy jeszcze raz. Wróć tu, dobra?')] },
  ucieczka: { nazwa: 'Ucieczka', wygrana: false, kasa: 0, l: [G('140', 'Muszę lecieć. Zostawiłem windę na gazie.'), P('141', 'Windę?'), G('142', 'Cześć!')],
    po: [G('143', 'Nie dałem rady, stary. Wszystko mi się pomieszało.'), { wybor: [O('144', 'Zostawiłeś windę na gazie?', { nastroj: 'smiech', dalej: [G('145', 'Nic nie mów. Będę o tym myślał do końca życia.')] }), O('146', 'Spoko. Następnym razem wolniej.', { dalej: [G('147', 'Następnym razem przypominaj mi, żebym oddychał.')] })] }, G('148', 'Napiszę do niej, że to była awaria. Wróć tu, to spróbujemy jeszcze raz.')] },
};
export const NUMER = ['Tu Gracjan. Paula mówi cześć. Ja też mówię cześć. Sam to wymyśliłem.', 'Stary, nie mogę gadać, jestem w windzie. Nie, nie jadę, naprawiam.', 'Pytanie: czy kwiaty to się daje całe? Dobra, już wiem, Paula odpisała.'];
