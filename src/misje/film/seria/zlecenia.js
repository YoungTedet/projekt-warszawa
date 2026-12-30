// Dziesięć kolejnych nagrań po „Nagraj mi to”: kto prosi, o co i czym różni się od reszty. Każde odblokowuje następne; kolejność w liście to kolejność w grze. Bez three.js i bez DOM.
// linia: wpis w LINIE (miejsca.js); styl: narzucony sposób kręcenia ('blisko' | 'szeroko' | 'nogi' | 'zdaleka'), bez niego wybiera gracz w rozmowie; wersja: narzucona jazda; pora: 0 dzień, 1 złota godzina, 2 noc (tylko na czas ujęcia i premiery);
// warunek: { ocena: najmniej punktów, nagrane: ile trików musi być na filmie, glowny: czy ślizg musi być na filmie }; podejscia: ile prób na jedną rozmowę; gleba: za pierwszym razem skater się przewraca; muzyka: podkład filmu.
// Teksty: O = Oskar, R = osoba, która prosi. `id` będzie nazwą nagrania, więc po nagraniu głosów nie zmieniaj numerów. `skutek` obsługuje seria.js i film.js. Po zmianie: npm run test:film.
import { startLinii } from '../miejsce.js';
import { LINIE } from './miejsca.js';
const O = (id, tekst, o = {}) => ({ id: `n${id}`, kto: 'O', tekst, ...o }), R = (id, tekst, o = {}) => ({ id: `n${id}`, kto: 'R', tekst, ...o }), smiech = { nastroj: 'smiech' };
const pyt = (...wybor) => ({ wybor });

export const ZLECENIA = [
  { id: 'zosia', imie: 'Zośka', osoba: 'zosia', kolor: '#ff5fa2', linia: 'scena', tytul: 'Pierwszy sezon', miejsce: 'plac Defilad, scena po koncercie', opis: 'Zośka jeździ pierwszy sezon i chce mieć z niego pamiątkę', warunek: { ocena: 35, nagrane: 1 }, muzyka: 'bity',
    sms: 'Siema, tu Radek. Dałem twój numer Zośce, stoi przy scenie na placu Defilad. Jeździ pierwszy rok, bądź miły.',
    wola: [R('0101', 'Hej! To ty jesteś od Radka?'), R('0102', 'Halo, operator! Tu jestem!')],
    poczatek: [R('0103', 'Hej, Radek mówił, że dobrze kręcisz. Ja jeżdżę dopiero od maja, więc cudów nie będzie.'),
      pyt(O('0104', 'Od maja i już ślizgi? Nieźle.', { dalej: [R('0105', 'Jeden ślizg. Ale za to codziennie ten sam.', smiech)] }), O('0106', 'Każdy kiedyś zaczynał.', { dalej: [R('0107', 'Tylko nie każdemu ktoś to nagrywał.')] })),
      R('0108', 'Pojadę przez plac i wskoczę na tę kratownicę. Mogę zrobić to, co umiem, albo to, co prawie umiem.'),
      pyt(O('0109', 'Zrób to, co umiesz. Ma być czysto.', { skutek: 'luz', dalej: [R('0110', 'Uff. Miałam nadzieję, że to powiesz.', smiech)] }), O('0111', 'Dawaj to, co prawie umiesz.', { skutek: 'ostro', dalej: [R('0112', 'Mama mówiła, żebym nie słuchała obcych. Dobra, jadę.', smiech)] })),
      R('0113', 'A jak mnie kręcisz? Blisko czy z daleka?'),
      pyt(O('0114', 'Blisko, będzie czuć prędkość.', { skutek: 'blisko' }), O('0115', 'Szeroko, żeby było widać plac.', { skutek: 'szeroko' }))],
    dobrze: [R('0116', 'To ja? Serio? Ja tak wyglądam na desce?', smiech)], koniec: [R('0117', 'Wysyłam babci. I wszystkim. Trzymaj, to z mojego kieszonkowego, więc nie szalej.'), O('0118', 'Zostaw sobie na kółka.', { dalej: [] }), R('0119', 'Umowa to umowa. A Kulka z Pasażu Wiecha też kogoś szuka, powiem mu o tobie.')],
    komentarze: [['babcia_krysia', 'Zosieńko, a gdzie kask?'], ['zuza.na.kolkach', 'pierwszy sezon?? ja po trzech tak nie umiem']] },

  { id: 'kulka', imie: 'Kulka', osoba: 'kulka', kolor: '#f5a623', linia: 'wystawa', tytul: 'Kulka w Pasażu', miejsce: 'Pasaż Wiecha', opis: 'Kulka ma linię między witrynami i nosa do interesów', warunek: { ocena: 38, nagrane: 1 }, muzyka: 'bity',
    sms: 'Kulka pyta, kiedy masz czas. Pasaż Wiecha, przy wystawie zdjęć. Uważaj, on się targuje.',
    wola: [R('0201', 'Operator! Mam dla ciebie interes życia!'), R('0202', 'Podejdź, podejdź, nie gryzę!')],
    poczatek: [R('0203', 'Kulka jestem. Mam linię między witrynami. Klienci patrzą, manekiny patrzą, tylko kamery brakuje.'),
      R('0204', 'Najpierw interesy. Wolisz pewną kasę od ręki czy procent od wyświetleń?'),
      pyt(O('0205', 'Pewna kasa. Znam się na internecie.', { skutek: 'stala', dalej: [R('0206', 'Mądrala. Dobra, stała stawka, choćby obejrzał nas tylko mój kot.', smiech)] }), O('0207', 'Od wyświetleń. Wierzę w nas.', { skutek: 'odwysw', dalej: [R('0208', 'I takich ludzi lubię. Biednych, ale z wiarą.', smiech)] })),
      R('0209', 'Mogę jechać gładko albo pokazać wszystko naraz. Jak na promocji.'),
      pyt(O('0210', 'Gładko. Niech to będzie eleganckie.', { skutek: 'luz' }), O('0211', 'Wszystko naraz.', { skutek: 'ostro', dalej: [R('0212', 'Wielka wyprzedaż trików, zapraszam!', smiech)] })),
      pyt(O('0213', 'Trzymam się blisko.', { skutek: 'blisko' }), O('0214', 'Biorę szeroko, z witrynami.', { skutek: 'szeroko', dalej: [R('0215', 'Witryny liczą sobie ekstra. Żartuję. Chyba.', smiech)] }))],
    dobrze: [R('0216', 'No proszę. Manekiny zazdroszczą.', smiech)], koniec: [R('0217', 'Interes się kręci. Masz swoją działkę.'), O('0218', 'Sprawdzę, czy się zgadza.'), R('0219', 'Zgadza się co do złotówki. Kolega sprzedaje buty pod Novotelem i potrzebuje reklamy. Odezwie się.')],
    komentarze: [['pasaz_plotki', 'manekin po lewej kradnie show'], ['kot_kulki', 'miau']] },

  { id: 'tobiasz', imie: 'Tobiasz', osoba: 'tobiasz', kolor: '#101010', linia: 'dywan', tytul: 'Buty w ruchu', miejsce: 'czerwony dywan przed Novotelem', opis: 'Reklama butów: w kadrze mają być same nogi i deska', styl: 'nogi', warunek: { ocena: 36, nagrane: 1 }, muzyka: 'cisza',
    sms: 'Robota prawie jak w reklamie. Tobiasz, czerwony dywan przed Novotelem. Chce tylko nogi. Nie pytaj.',
    wola: [R('0301', 'Hej, kamera! Tu, na dywanie!'), R('0302', 'Szukam kogoś, kto lubi buty!')],
    poczatek: [R('0303', 'Tobiasz, buty Podeszwa. Mamy dywan, mamy buty, nie mamy reklamy. Moja twarz nikogo nie obchodzi, liczą się nogi.'),
      pyt(O('0304', 'Czyli kręcę same buty?', { dalej: [R('0305', 'Buty i deskę. Jak zobaczę swój nos, to kręcimy od nowa.', smiech)] }), O('0306', 'A co na to twoja twarz?', { dalej: [R('0307', 'Jest obrażona od dwóch sezonów.', smiech)] })),
      R('0308', 'Podjedź blisko i celuj nisko. Co mam robić z tymi butami?'),
      pyt(O('0309', 'Jedź spokojnie, niech się dobrze przyjrzą.', { skutek: 'luz', dalej: [R('0310', 'Klient nasz pan. Ty jesteś prawie klient.')] }), O('0311', 'Zrób coś, co je porządnie zniszczy.', { skutek: 'ostro', dalej: [R('0312', 'Test wytrzymałości. Szef się popłacze, ale lubię to.', smiech)] })),
      R('0313', 'Pamiętaj, muzyki nie będzie. Ma być słychać podeszwę.')],
    dobrze: [R('0314', 'Patrz na ten szew! Znaczy, na trik też patrz.', smiech)], koniec: [R('0315', 'Trzymaj. Chciałem zapłacić butami, ale mamy tylko lewe.'), O('0316', 'Kasa wystarczy.'), R('0317', 'Moja kuzynka Lena składa film na konkurs. Będzie przy robotach na Marszałkowskiej, przy tej rurce.')],
    komentarze: [['sznurowka_pl', 'a czyje to nogi?'], ['but_prawy', 'czekam na drugą część']] },

  { id: 'lena', imie: 'Lena', osoba: 'lena', kolor: '#7b4dff', linia: 'roboty', tytul: 'Lena, zgłoszenie 114', miejsce: 'roboty drogowe na Marszałkowskiej', opis: 'Film na konkurs: ślizg musi być na nagraniu', warunek: { ocena: 40, nagrane: 1, glowny: true }, muzyka: 'punk',
    sms: 'Lena czeka przy robotach na Marszałkowskiej, tam gdzie stoi rurka. Dziś mija termin konkursu, więc jest trochę nerwowo.',
    wola: [R('0401', 'No nareszcie! Zegar tyka!'), R('0402', 'Ty jesteś operator? Szybko, chodź!')],
    poczatek: [R('0403', 'Lena. Konkurs zamykają dziś o północy, a w regulaminie stoi: jeden ślizg, widoczny od początku do końca.'),
      pyt(O('0404', 'A pozostałe triki?', { dalej: [R('0405', 'Mogą być. Ale bez ślizgu wylatuję w pierwszej rundzie.')] }), O('0406', 'Czemu robisz to ostatniego dnia?', { dalej: [R('0407', 'Bo pierwszego dnia też było dużo czasu.', smiech)] })),
      R('0408', 'Ślizg mam opanowany. Pytanie, czy wchodzę w niego normalnie, czy z kickflipa.'),
      pyt(O('0409', 'Normalnie. Regulamin nie prosi o kickflip.', { skutek: 'luz', dalej: [R('0410', 'Rozsądek. Fuj. Ale dobra.', smiech)] }), O('0411', 'Z kickflipa. Jury ma zapamiętać.', { skutek: 'ostro', dalej: [R('0412', 'O, wreszcie ktoś mnie rozumie.')] })),
      pyt(O('0413', 'Jadę tuż za tobą.', { skutek: 'blisko' }), O('0414', 'Trzymam dystans, będzie bezpieczniej.', { skutek: 'szeroko' }))],
    dobrze: [R('0415', 'Jest ślizg! Od początku do końca! Wysyłam, zanim się rozmyślę.')], koniec: [R('0416', 'Wysłane, dwadzieścia minut przed czasem. Rekord życiowy. Masz, zasłużyłeś.'), O('0417', 'Daj znać, jak wyniki.'), R('0418', 'Dam. A na ulicy Przeskok jeździ taki pan Henryk. Zobaczysz go, to zrozumiesz.')],
    komentarze: [['jury_nr_3', 'Regulamin spełniony. Buty rozwiązane.'], ['tobiasz.podeszwa', 'ładne buty']] },

  { id: 'henryk', imie: 'Pan Henryk', osoba: 'henryk', kolor: '#8a5a2b', linia: 'przeskok', tytul: 'Henryk, rocznik 1954', miejsce: 'ulica Przeskok', opis: 'Pan Henryk jeździ od 1978 roku i nie ma ani jednego nagrania', styl: 'szeroko', warunek: { ocena: 42, nagrane: 3 }, muzyka: 'bity',
    sms: 'Teraz legenda. Pan Henryk, ulica Przeskok. Jeździł, zanim to było legalne. I zanim my się urodziliśmy.',
    wola: [R('0501', 'Młody człowieku! Tak, pan z deską!'), R('0502', 'Dzień dobry! Pan od kamery?')],
    poczatek: [R('0503', 'Henryk. Pierwszą deskę zrobiłem w siedemdziesiątym ósmym, z półki i wrotek siostry. Siostra do dziś się nie odzywa.'),
      pyt(O('0504', 'I przez tyle lat nikt pana nie nagrał?', { dalej: [R('0505', 'Szwagier nagrał, ale na wierzchu jest Teleranek.', smiech)] }), O('0506', 'A lekarz wie, że pan jeździ?', { dalej: [R('0507', 'Wie. Jeździmy razem w niedziele.', smiech)] })),
      R('0508', 'Proszę kręcić szeroko, całą sylwetkę. Dużo jadę na dwóch kółkach, więc trzy numery muszą być na filmie, bo inaczej wnuk nie uwierzy.'),
      pyt(O('0509', 'Spokojnie, panie Henryku, mamy czas.', { skutek: 'luz', dalej: [R('0510', 'Pan ma. Ja mam o szesnastej kardiologa.', smiech)] }), O('0511', 'Pokaże pan wnukowi, jak się jeździ?', { skutek: 'ostro', dalej: [R('0512', 'Pokażę wnukowi, wnuczce i temu szwagrowi też.')] }))],
    dobrze: [R('0513', 'Popatrz pan. Plecy proste, kolana ugięte. A mówili, że mi przejdzie.', smiech)], koniec: [R('0514', 'Proszę. I niech pan nie odmawia, emeryturę też mam z tamtych czasów.'), O('0515', 'Dziękuję. To był zaszczyt.'), R('0516', 'Ładnie powiedziane. Pod Dworcem Centralnym jeździ Pola. Niech pan jej powie, że łokcie ma za wysoko.')],
    komentarze: [['wnuk_henryka', 'DZIADEK???'], ['szwagier_54', 'Oddam ci tę kasetę.']] },

  { id: 'pola', imie: 'Pola', osoba: 'pola', kolor: '#ff7a1a', linia: 'dworzec', tytul: 'Ostatnie światło', miejsce: 'Dworzec Centralny, wózki bagażowe', opis: 'Złota godzina i dwie próby, zanim siądzie bateria', pora: 1, podejscia: 2, warunek: { ocena: 45, nagrane: 1 }, muzyka: 'punk',
    sms: 'Pola, Dworzec Centralny, przy wózkach bagażowych. Druga w mieście, serio. Kręci tylko o zachodzie.',
    wola: [R('0601', 'Hej, szybko! Światło ucieka!'), R('0602', 'Operator? Zostało nam parę minut!')],
    poczatek: [R('0603', 'Pola. Słońce zaraz schowa się za Złote Tarasy, a bateria ma jedną kreskę. Mamy dwie próby, nie dwadzieścia.'),
      pyt(O('0604', 'Pan Henryk mówi, że trzymasz łokcie za wysoko.', { dalej: [R('0605', 'Pan Henryk mówi tak od czterech lat. I ma rację.', smiech)] }), O('0606', 'A ładowarka?', { dalej: [R('0607', 'W pociągu do Radomia. Beze mnie.', smiech)] })),
      R('0608', 'Decyduj, bo ja wezmę każdy wariant. Pewny strzał czy pełny ogień?'),
      pyt(O('0609', 'Pewny strzał. Mamy tylko dwie próby.', { skutek: 'luz', dalej: [R('0610', 'Zimna głowa. Dobrze.')] }), O('0611', 'Pełny ogień.', { skutek: 'ostro', dalej: [R('0612', 'To się nie spóźnij, bo ja nie będę czekać.')] })),
      pyt(O('0613', 'Blisko, pod słońce.', { skutek: 'blisko' }), O('0614', 'Szeroko, z dworcem w tle.', { skutek: 'szeroko' }))],
    dobrze: [R('0615', 'Jest. I światło jest. Nie ruszaj tego filmu, nic nie poprawiaj.')], koniec: [R('0616', 'Bateria padła dokładnie teraz. Mamy szczęście. Trzymaj.'), O('0617', 'Odprowadzić cię na pociąg?'), R('0618', 'Pociąg z ładowarką jest już w Radomiu. Idź na Zielną, jak się ściemni. Nikodem kręci tylko nocą.')],
    komentarze: [['pan_henryk_1978', 'Łokcie!'], ['pkp_plotkarz', 'opóźniony pociąg w tle, realizm sto procent']] },

  { id: 'nikodem', imie: 'Nikodem', osoba: 'nikodem', kolor: '#1fd1c1', linia: 'biurka', tytul: 'Nocna zmiana', miejsce: 'ulica Zielna, wystawione biurka', opis: 'Nocne nagranie na biurkach z likwidowanego biura', pora: 2, warunek: { ocena: 45, nagrane: 1 }, muzyka: 'bity',
    sms: 'Zielna, stoją tam biurka z jakiegoś biura. Nikodem pracował w nim do piątku. Kręcicie w nocy.',
    wola: [R('0701', 'Psst. Operator. Tutaj.'), R('0702', 'Hej, ty na nocną zmianę?')],
    poczatek: [R('0703', 'Nikodem. Widzisz to trzecie biurko? Moje. Cztery lata przy nim siedziałem. Dzisiaj po nim pojadę.'),
      pyt(O('0704', 'To jest zemsta czy pożegnanie?', { dalej: [R('0705', 'Pożegnanie z elementami zemsty.', smiech)] }), O('0706', 'A szef wie?', { dalej: [R('0707', 'Szef siedział przy czwartym.', smiech)] })),
      R('0708', 'Czekamy, aż będzie ciemno. Latarnie dadzą światło. Mam wejść spokojnie czy tak, żeby usłyszeli to w kadrach?'),
      pyt(O('0709', 'Spokojnie. Z klasą, jak na wypowiedzeniu.', { skutek: 'luz', dalej: [R('0710', 'Z poważaniem, Nikodem.', smiech)] }), O('0711', 'Niech usłyszą.', { skutek: 'ostro', dalej: [R('0712', 'Proszę o potwierdzenie odbioru.', smiech)] })),
      pyt(O('0713', 'Trzymam się blisko, w nocy tak lepiej widać.', { skutek: 'blisko' }), O('0714', 'Biorę szeroko, z całą ulicą.', { skutek: 'szeroko' }))],
    dobrze: [R('0715', 'I tak się zamyka rozdział. A nawet szufladę.', smiech)], koniec: [R('0716', 'Trzymaj, to z odprawy. Mała była, ale honorowa.'), O('0717', 'I co teraz będziesz robić?'), R('0718', 'Spać do dziesiątej. A ty idź do Izy, na tyły Pałacu. Ona ma zasadę, że nikt nie podchodzi bliżej niż na siedem metrów.')],
    komentarze: [['dzial_kadr', 'Widzimy to.'], ['kserokopiarka', 'moje biurko też tam jest :(']] },

  { id: 'iza', imie: 'Iza', osoba: 'iza', kolor: '#3a7d44', linia: 'plan', tytul: 'Z lornetki', miejsce: 'plan filmowy za Pałacem', opis: 'Iza nie lubi kamer przy nodze, więc kręcisz z daleka, na zbliżeniu', styl: 'zdaleka', warunek: { ocena: 48, nagrane: 2 }, muzyka: 'cisza',
    sms: 'Iza jeździ za Pałacem, przy szynach od kamery. Trzymaj dystans i używaj zbliżenia. Naprawdę trzymaj dystans.',
    wola: [R('0801', 'Stój! Stamtąd jest dobrze!'), R('0802', 'Hej, tylko nie za blisko!')],
    poczatek: [R('0803', 'Iza. Jedna zasada: siedem metrów. Ostatni operator wjechał mi pod koła i mam po nim bliznę. On też.'),
      pyt(O('0804', 'To jak mam cię nagrać?', { dalej: [R('0805', 'Kamera ma zbliżenie. Taki guzik, którego nikt nie używa.', smiech)] }), O('0806', 'Czyli mam być jak fotograf dzikich zwierząt.', { dalej: [R('0807', 'Dokładnie. I tak samo cicho.', smiech)] })),
      R('0808', 'Im większe zbliżenie, tym bardziej trzęsie, więc spokojna ręka. Mam jechać wolniej czy normalnie?'),
      pyt(O('0809', 'Wolniej, żebym utrzymał kadr.', { skutek: 'luz', dalej: [R('0810', 'Dobrze, że mówisz. Poprzedni nie mówił.')] }), O('0811', 'Normalnie. Dam radę.', { skutek: 'ostro', dalej: [R('0812', 'Zobaczymy. Z siedmiu metrów.')] }))],
    dobrze: [R('0813', 'Ładne. Wygląda jak film o wilkach.', smiech)], koniec: [R('0814', 'Trzymałeś dystans i ręka nie latała. Masz, i to z uznaniem.'), O('0815', 'Mogę już podejść?'), R('0816', 'Do pięciu metrów. Gustaw szuka kogoś szybkiego, jeździ przy wystawionej siłowni. Zapnij buty.')],
    komentarze: [['krystyna_od_ptakow', 'Piękny okaz, dorosła samica deskorolkarza'], ['mokotow_crew', 'ta kamera ma zoom??']] },

  { id: 'gustaw', imie: 'Gustaw', osoba: 'gustaw', kolor: '#d0312d', linia: 'silownia', tytul: 'Gustaw nie hamuje', miejsce: 'przy wystawionej siłowni', opis: 'Najszybsza linia w serii, a Gustaw lubi się przewrócić', wersja: 'ostro', gleba: true, warunek: { ocena: 48, nagrane: 2 }, muzyka: 'punk',
    sms: 'Gustaw. Szuka operatora na szybką linię, przy siłowni, która się wyprowadza. Poprzedni zrezygnował w połowie ulicy.',
    wola: [R('0901', 'Ej! Szybki jesteś?'), R('0902', 'Operator! Nadążysz?')],
    poczatek: [R('0903', 'Gustaw. Ja nie jeżdżę spokojnie, więc nawet nie pytaj. Hamulców deska nie ma i to nie jest przypadek.'),
      pyt(O('0904', 'A jak się wywalisz?', { dalej: [R('0905', 'To wstaję i jadę dalej. Tak działa Gustaw.', smiech)] }), O('0906', 'A światła, piesi, przepisy?', { dalej: [R('0907', 'Tu jest chodnik. Na chodniku są tylko emocje.', smiech)] })),
      R('0908', 'Musisz mnie gonić od pierwszego metra. Jak zostaniesz, to nagrasz ładną, pustą ulicę.'),
      pyt(O('0909', 'Siedzę ci na ogonie.', { skutek: 'blisko', dalej: [R('0910', 'No i to jest postawa.')] }), O('0911', 'Biorę szeroko, będzie mi łatwiej.', { skutek: 'szeroko', dalej: [R('0912', 'Szeroko też trzeba jechać szybko. Ostrzegam.')] }))],
    dobrze: [R('0913', 'Widziałeś, jak te ściany uciekają? Jakby się bały.', smiech)], koniec: [R('0914', 'Nadążyłeś. Jesteś drugi. Pierwszy był pies.'), O('0915', 'Pies też kręcił?'), R('0916', 'Lepiej niż połowa Warszawy. Dobra, zostało ci jedno nazwisko. Igła. Czeka w parku, przy tym długim podeście.')],
    komentarze: [['pies_gustawa', 'hau (byłem pierwszy)'], ['fizyka_na_dzis', 'Tarcie wyszło z czatu.']] },

  { id: 'igla', imie: 'Igła', osoba: 'igla', kolor: '#ffffff', linia: 'kino', tytul: 'Ostatnia taśma', miejsce: 'Park Świętokrzyski, podest kina', opis: 'Finał serii: pięć trików w jednym ujęciu, na ostatniej taśmie', podejscia: 3, pora: 1, warunek: { ocena: 56, nagrane: 3, glowny: true }, muzyka: 'punk',
    sms: 'To już ostatni. Igła, Park Świętokrzyski, podest kina. Nikt go jeszcze porządnie nie nagrał. Trzymam kciuki.',
    wola: [R('1001', 'Ty jesteś ten od Radka.'), R('1002', 'Podejdź. Mam jedną taśmę.')],
    poczatek: [R('1003', 'Igła. Widziałem twoje filmy, wszystkie dziewięć. Babcia Zośki też je widziała i trzyma za ciebie kciuki.'),
      pyt(O('1004', 'To dlaczego dzwonisz dopiero teraz?', { dalej: [R('1005', 'Czekałem, aż się nauczysz.', smiech)] }), O('1006', 'I jak ci się podobały?', { dalej: [R('1007', 'Pierwszy słaby. Ostatni nie.')] })),
      R('1008', 'To jest ostatnia taśma do Soni w tym mieście. Starczy na trzy próby. Pięć trików, jedno ujęcie, bez cięcia. Ślizg na podeście musi być na filmie, a razem z nim jeszcze dwa.'),
      pyt(O('1009', 'Jedź czysto, a ja zrobię resztę.', { skutek: 'luz', dalej: [R('1010', 'Dobrze. Bez ozdób.')] }), O('1011', 'Ostatnia taśma? To daj wszystko.', { skutek: 'ostro', dalej: [R('1012', 'Tak myślałem, że to powiesz.')] })),
      pyt(O('1013', 'Zostaję blisko.', { skutek: 'blisko' }), O('1014', 'Szeroko, niech oddycha.', { skutek: 'szeroko' }))],
    dobrze: [R('1015', 'Nic nie mów. Puść jeszcze raz.')], koniec: [R('1016', 'Dziewięć osób czekało, aż to zobaczy. Dziesiąta właśnie zobaczyła. Dobra robota, Oskar.'), O('1017', 'I co, koniec taśmy?'), R('1018', 'Taśmy tak. A jak ktoś zapyta, kto w Warszawie nagrywa deskę, to powiem jedno nazwisko.')],
    komentarze: [['radek_od_wiaduktu', 'ja go znalazłem!!'], ['zosia.od.maja', 'operator goat, mówiłam od początku'], ['pan_henryk_1978', 'Łokcie wzorowe.']] },
];
export const SMS_KONIEC = 'Stary, dziesięć na dziesięć. Całe miasto ma od ciebie film. Jak chcesz któryś poprawić, to wszyscy dalej stoją na swoich miejscach.';
// Miejsce startu: tam stoi osoba, która prosi, i tam trafia gracz z menu i Map.
export const gdzieStoi = (q) => { const [x, z] = LINIE[q.linia].luz.droga[0]; return { x, z }; }, startZlecenia = (q) => startLinii(LINIE[q.linia].luz.droga, 6);

// Czego zabrakło w nagraniu: null albo klucz z BRAKI. w: { ocena, triki } z Filmowanie, plan: trasa z ujęcia.
export function czegoBrak(q, w, plan) { const W = q.warunek, i = plan.triki.findIndex((t) => t.co === 'slizg'); return W.glowny && !w.triki[i]?.ok ? 'glowny' : w.triki.filter((t) => t.ok).length < W.nagrane ? 'nagrane' : w.ocena < W.ocena ? 'ocena' : null; }
// Numer zlecenia, które teraz czeka: pierwsze niezrobione, a po komplecie to z najsłabszym filmem. null: seria jeszcze zamknięta.
export function nastepne(zrobione, otwarte = true) { if (!otwarte) return null; const i = ZLECENIA.findIndex((q) => !zrobione[q.id]); return i >= 0 ? i : ZLECENIA.reduce((b, q, n) => (zrobione[q.id].rekord < zrobione[ZLECENIA[b].id].rekord ? n : b), 0); }
export const cel = (q) => { const W = q.warunek, n = W.nagrane; return `${W.glowny ? 'ślizg' + (n > 1 ? ` i jeszcze ${n === 2 ? 'jeden trik' : `${n - 1} triki`}` : '') : n === 1 ? 'co najmniej jeden trik' : `co najmniej ${n} triki`} na filmie, ocena od ${W.ocena}`; };

// Teksty wspólne: neutralne, bo mówi je każda z dziesięciu osób.
export const BRAKI = {
  glowny: [R('2001', 'Ślizgu nie widać. A bez ślizgu tego nie wezmę.')], nagrane: [R('2002', 'Ładne miasto, tylko triki uciekły z kadru. Potrzebuję ich więcej.')], ocena: [R('2003', 'Coś tam widać, ale to jeszcze nie jest film, który komuś pokażę.')],
};
export const WYBOR_BRAK = [O('2010', 'Jeszcze raz, teraz się skupię.', { wynik: 'znowu', dalej: [R('2011', 'Dobra, od początku.')] }), O('2012', 'Nie nadążam. Możesz na mnie czekać?', { skutek: 'szczery', wynik: 'znowu', dalej: [R('2013', 'Jasne. Jak zostaniesz z tyłu, to zwolnię.')] }), O('2014', 'Dokończymy innym razem.', { wynik: 'koniec', dalej: [R('2015', 'W porządku, będę tutaj.')] })];
export const KONIEC_PROB = [R('2020', 'I to była ostatnia próba na dzisiaj. Odsapnij i zagadaj, jak będziemy gotowi na nowo.'), O('2021', 'Następnym razem będzie lepiej.')];
export const WYBOR_DOBRZE = [O('2030', 'Mamy to. Puszczamy.', { wynik: 'dalej' }), O('2031', 'Stać mnie na lepsze. Jeszcze raz.', { wynik: 'znowu', dalej: [R('2032', 'Lubię takie podejście. Od początku.')] })];
export const PO = [R('2040', 'I jak? Pokaż, pokaż.'), R('2041', 'Dobra, zobaczmy, co się nagrało.'), R('2042', 'Uff. Mamy to na taśmie?')];
export const ZNOWU = [R('2050', 'O, stęskniony operator! Poprawiamy nasz film? Dopłacam tylko, jak wyjdzie lepszy.'), pyt(O('2051', 'Poprawiamy.', { wynik: 'tak' }), O('2052', 'Nie dzisiaj.', { wynik: 'nie', dalej: [R('2053', 'Spoko, nigdzie się nie wybieram.')] }))];
export const WSPOLNE = {
  TY_LEZYSZ: [R('2060', 'Żyjesz? Wszystko całe?'), O('2061', 'Kamera cała. Ja prawie.'), R('2062', 'Kamera najważniejsza. Od początku.', smiech)],
  ZGUBIONY: [R('2063', 'Odwracam się, a tu nikogo. Gdzie byłeś?'), O('2064', 'Podziwiałem okolicę.'), R('2065', 'To teraz podziwiaj mnie. Jeszcze raz.', smiech)],
  PRZERWANE: [R('2066', 'Czemu stoimy?')],
  PRZERWANE_WYBOR: [O('2067', 'Nic takiego, od początku.', { wynik: 'znowu', dalej: [R('2068', 'Dobra, wracam na start.')] }), O('2069', 'Muszę lecieć. Dokończymy później.', { wynik: 'koniec', dalej: [R('2070', 'Jasne, będę tutaj.')] })],
  WYWALIL: [R('2071', 'Ała. Nagrało się?'), pyt(O('2072', 'Mam wszystko. Dajemy to do filmu?', { skutek: 'wpadka', dalej: [R('2073', 'Dajemy. Ludzie kochają, jak ktoś leży.', smiech)] }), O('2074', 'Kasuję to. Nic ci nie jest?', { skutek: 'kasuje', dalej: [R('2075', 'Nic. Dzięki, dorzucę ci za to parę złotych.')] })), R('2076', 'Dobra, jeszcze raz. Tym razem na nogach.')],
  POZA_KADREM: [R('2077', 'Ała. Nagrało się chociaż?'), O('2078', 'Nagrał się bardzo ładny chodnik.'), R('2079', 'Czyli leżę tu za darmo. Jeszcze raz.', smiech)],
};
export const OKLASKI = { swietny: ['deska_ochota', 'kto to nagrywał?? chcę u niego film'], dobry: ['kasia.w', 'ładnie poprowadzona kamera'], sredni: ['mokotow_crew', 'trik spoko, kamera trochę ucieka'], slaby: ['mokotow_crew', 'obejrzałem do końca, z szacunku'] };
