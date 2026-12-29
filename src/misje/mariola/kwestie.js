// Teksty misji „Człowiek-Ściana”. O: Oskar, B: BTN (wspinacz), Z: Zenon (ochrona), R: pani Bożena (recepcja), J: Janusz (konserwator), W: aspirant Wrona, D: kierownik Dariusz, G i H: goście. Numer to nazwa przyszłego nagrania; na razie są tylko napisy.
export const IMIE = { B: 'BTN', Z: 'Zenon', R: 'Pani Bożena', J: 'Janusz', W: 'Aspirant Wrona', D: 'Kierownik Dariusz', G: 'Gość', H: 'Pani Krystyna', P: 'Pani z przystanku', C: 'Pan od okien', A: 'Dziennikarz', E: 'Reporter', F: 'Operator', K: 'Redaktor', N: 'Stefan', M: 'Mirek' };
let nr = 0; const q = (kto, tekst, o = {}) => ({ nr: `mariola-${String(++nr).padStart(3, '0')}`, kto, tekst, ...o }), sm = { nastroj: 'smiech' };

// ---------- 0. pod hotelem ----------
export const WOLA = [q('B', 'Ej, ty! Masz chwilę?'), q('B', 'Te, młody! Chodź no tu, ino cicho.'), q('B', 'Ej, stary, potrzebuję kogoś z dołu!')];
export const POCZATEK = [
  q('B', 'Widzisz ten hotel?'), q('O', 'No widzę. Stoi tu, odkąd żyję.'), q('B', 'Dzisiaj na niego wchodzę.'), q('O', 'Na kawę?'), q('B', 'Po ścianie. Na sam dach.'),
  { wybor: [
    q('O', 'Czekaj. Ty jesteś BTN! Oglądam cię od gimnazjum!', { skutek: 'fan', dalej: [q('B', 'Ciii! No ja, ja. Tylko nie krzycz, bo mnie zwiną, zanim zacznę.', sm)] }),
    q('O', 'Po co ktoś miałby to robić?', { skutek: 'trzezwy', dalej: [q('B', 'Wiesz co, każdy mnie o to pyta. A ja patrzę na taką ścianę i po prostu widzę drogę.')] }),
    q('O', 'Ile za to płacisz?', { skutek: 'kasa', dalej: [q('B', 'Konkretny jesteś. Dogadamy się. Jak wejdę, to nie pożałujesz.')] }),
  ] },
];
export const PLAN = [
  q('B', 'Ostatnio wzięli windę i czekali na mnie na górze. Ledwo dech złapałem, a oni już z kajdankami.'), q('B', 'Więc najpierw musi paść winda.'), q('O', 'I to mam zrobić ja.'), q('B', 'No ja się już chyba do środka nie dostanę. Moje zdjęcie wisi u nich na recepcji.'),
  q('B', 'Zepsujesz windę, potem zagadasz ochroniarza, a ja za jego plecami wejdę na zaplecze. Dalej już sobie poradzę.'),
  { wybor: [q('O', 'Dobra. Wchodzę w to.', { wynik: 'tak' }), q('O', 'A jak cię złapią?', { dalej: [q('B', 'To zapłacę mandat i zadzwonię do mamy. W tej kolejności.')], wynik: 'tak' }), q('O', 'Muszę to przemyśleć.', { dalej: [q('B', 'Spoko. Będę tu stał i udawał turystę.')], wynik: 'nie' })] },
];
export const WRACASZ = { 0: [q('B', 'I co, przemyślane?')], 1: [q('B', 'Winda dalej jeździ. Słyszę ją stąd.')], 2: [q('B', 'Winda padła, pięknie. Teraz ochroniarz.')], 3: [q('B', 'Jestem na tarasie. Bierz lornetkę i patrz, co mam nad głową.')], 4: [q('B', 'Wiszę pod dwunastym. Leć na górę!')], 5: [q('B', 'Idę dalej. Trzymaj ich z daleka ode mnie.')], 6: [q('B', 'Jestem na dachu! Chodź, trzeba się stąd zmyć.')] };
export const GOTOW = { wybor: [q('O', 'Lecimy.', { wynik: 'tak' }), q('O', 'Jeszcze chwila.', { wynik: 'nie' })] };

// ---------- 1. winda ----------
export const RECEPCJA = [
  q('R', 'Dobry wieczór, witamy w hotelu Mariola. Ma pan rezerwację?'),
  { wybor: [
    q('O', 'Ja do windy. Serwis.', { skutek: 'serwis', wynik: 'dobrze', dalej: [q('R', 'Nareszcie! Od rana dzwonię. Coś w niej stuka na siódmym.'), q('O', 'To właśnie to stukanie. Bardzo groźne.'), q('R', 'Maszynownia jest na zapleczu, ale obcych tam nie wpuszczamy. Zadzwonię po Janusza, przyjdzie po pana.'), q('O', 'Niech pani go nie ściąga z przerwy. Sam trafię.')] }),
    q('O', 'Szukam toalety.', { skutek: 'toaleta', wynik: 'srednio', dalej: [q('R', 'Dla gości hotelowych.'), q('O', 'A dla kogoś, kto bardzo chciałby być gościem?'), q('R', 'Personel ma na zapleczu, za tamtymi drzwiami. Tylko proszę się tam nie kręcić, bo chłopaki z ochrony są nerwowi.')] }),
    q('O', 'Niech pani nic nie mówi. Jestem z kontroli.', { skutek: 'kontrola', wynik: 'zle', dalej: [q('R', 'Z jakiej kontroli?'), q('O', 'Z tej… ogólnej.'), q('R', 'Dziwne. Uprzedzę ochronę, żeby mieli oczy otwarte. A pan niech sobie na razie ogląda hol.')] }),
  ] },
];
export const SZAFA = [q('O', 'O kurde. Kto to tak podłączył?'), q('O', 'Dobra. Prąd ma dojść do trzech gniazd: otwórz, zamknij i muzyczka. Byle nie do alarmu.')];
// zaplecze: Oskar przemyka obok Stefana i Mirka
export const ZAPLECZE = [q('O', 'Jestem na zapleczu. Chodzi tu dwóch z latarkami.'), q('B', 'Nisko i po cichu. Jak ich trzeba odciągnąć, to rzuć czymś w drugi koniec.'), q('O', 'Mam dwie puszki po coli.'), q('B', 'No to jesteś uzbrojony.', sm)];
export const BEZ_KLUCZA = q('O', 'Zamknięte. „Klucz u Janusza, Janusz w kuchni”.'), MAM_KLUCZ = q('O', 'Klucz leżał koło kanapki. Dzięki, Janusz.'), RADIO_GLOSNO = q('O', 'Zaraz ktoś przyjdzie to ściszyć.'), BRAK_PUSZEK = q('O', 'Nie mam już czym rzucać.');
export const HEJ_K = [q('N', 'Halo? Jest tam kto?'), q('N', 'Kto tam łazi?'), q('N', 'Bożena, to ty?')], SPOKOJ_K = [q('N', 'Nic. Pewnie rury.'), q('N', 'Zdawało mi się.'), q('N', 'Muszę przestać pić tyle kawy.')], PUSZKA_K = [q('N', 'A to co było?'), q('N', 'Coś spadło. Idę zobaczyć.')], RADIO_K = [q('N', 'Kto tu znowu włączył radio?'), q('N', 'Samo się włącza. Mówiłem, że ono jest nawiedzone.')];
export const ZLAPANY_K = [q('N', 'A pan dokąd? Tu jest tylko dla personelu.'), { wybor: [q('O', 'Pierwszy dzień w pracy. Zgubiłem się.', { wynik: 'puszcza', dalej: [q('N', 'Każdy się tu gubi. Ja przez pierwszy tydzień jadłem obiad w kotłowni.', sm), q('N', 'Dobra, leć. Ale drugi raz się nie nabiorę.')] }), q('O', 'Szukam toalety, bardzo pilnie.', { wynik: 'puszcza', dalej: [q('N', 'To w drugą stronę. Szybko, zanim ktoś pana zobaczy.')] }), q('O', 'Nie widział mnie pan.', { wynik: 'cofa', dalej: [q('N', 'Właśnie widzę. Proszę za mną, tam są drzwi.')] })] }];
export const ZNOWU_K = [q('N', 'To znowu pan. Nie, nie, tym razem bez historyjek.'), q('N', 'Tędy na hol. Już.')], OD_NOWA = [q('O', 'Dobra. Teraz ciszej.'), q('O', 'Ostatni raz dałem się tak złapać.'), q('O', 'Spokojnie. Najpierw patrzę, potem idę.')];
export const ALARM_O = [q('O', 'O nie. Nie, nie, nie. Gdzie tu się schować?!'), q('O', 'Znowu! Szybko, chowam się!'), q('O', 'No nie wierzę. Znowu to samo!')];
export const JANUSZ_IDZIE_A = [q('J', 'Idę, idę! Nawet kanapki nie dadzą zjeść.'), q('J', 'No co tam znowu wyje?')], JANUSZ_PUSTO = [q('J', 'Tu nikogo. Dziwne.'), q('J', 'Pusto. A dałbym sobie rękę uciąć.')], JANUSZ_ZNALAZL = [q('J', 'O proszę. A to co za szczur?'), q('J', 'Mam cię! Wyłaź stamtąd.')];
export const JANUSZ_RESET = [q('J', 'Wszystko poprzestawiane. Od początku, Janusz, od początku. Ten tak, ten tak…'), q('J', 'Ja tego nie ruszałem, wy tego nie ruszaliście, samo się rusza.'), q('J', 'Jeszcze raz to zawyje i idę na emeryturę.')];
export const GDZIE_J = { szafaM: 'do szafy na ubrania', wciagarka: 'za wciągarkę', warsztat: 'pod stół' }, JANUSZ_ZAPOWIEDZ = q('J', 'Jak jeszcze raz zawyje, to zaglądam {gdzie}.');
export const PODPATRZYL = q('O', 'Widziałem, które ustawił. Tych już nie ruszam.'), NIE_PATRZYL = q('O', 'Kurde, nie patrzyłem mu na ręce.'), PEWNY = q('O', 'Ten ustawił Janusz. Zostawiam.');
export const JANUSZ_DOSC = [q('J', 'Pan znowu przy szafie? Raz pomogłem, drugi raz wyprowadzam.', { wynik: 'wyrzuca' })];
export const JANUSZ_LAPIE = [
  q('J', 'A pan co tu robi przy mojej szafie?'),
  { wybor: [
    q('O', 'Patrzę i podziwiam. Kto to tak pięknie poukładał?', { wynik: 'pomaga', dalej: [q('J', 'No, ja. Trzydzieści lat, panie. Nikt nigdy nie zapytał.', sm), q('J', 'Ten kabelek to akurat prowizorka. Pan przytrzyma, to pokażę.')] }),
    q('O', 'Winda stuka na siódmym.', { wynik: 'pomaga', dalej: [q('J', 'Stuka, bo ma stukać. Ale zobaczymy, co tu jest nakręcone.')] }),
    q('O', 'Pomyliłem drzwi.', { wynik: 'wyrzuca', dalej: [q('J', 'To niech pan pomyli jeszcze raz, w drugą stronę.')] }),
  ] },
];
export const WINDA_PADLA = [q('G', 'Przepraszam, ona się otwiera i zamyka. Otwiera i zamyka. I gra.'), q('R', 'To chwilowe, proszę pana. Chyba.'), q('O', 'Bezpiecznik biorę ze sobą. Na pamiątkę.')];

// ---------- 2. Zenon ----------
export const DO_BTN = [q('O', 'Winda gra „Dla Elizy” i nikogo nie wpuszcza.'), q('B', 'Człowieku, jesteś wielki.', sm), q('B', 'Teraz tak: ja się schowam za filarem, a ty zagadasz Zenona. Jak nie patrzy, dajesz znak i biegnę do następnego.'), q('O', 'A jak się odwróci?'), q('B', 'To mnie nie puszczaj. Proste.')];
export const ZENON_START = [q('Z', 'Dobry wieczór. W czymś pomóc?'), q('O', 'Nie, ja tylko tak. Długa zmiana?'), q('Z', 'Dwanaście godzin już tu stoję. A kolano mnie rwie od rana, to znaczy będzie padać.', { haczyk: 'kolano' })];
// Tematy: Zenon kończy kwestią, w której jest haczyk; najlepiej działa odpowiedź na ten sam temat.
export const TEMATY = {
  kolano: { o: ['I co lekarz na to kolano?', 'Moja babcia też tak czuje pogodę.', 'A smarował pan czymś to kolano?'], z: [['Lekarz? Pan wie, na kiedy są terminy? Prędzej mi wnuki dorosną, a mam ich troje.', 'wnuki'], ['Babcia wie, co mówi. Moja żona na to robi rosół. Mówi, że od rosołu wszystko przechodzi.', 'rosol'], ['Końską maścią. Potem mnie cały autobus wąchał. Jechałem wtedy na mecz.', 'mecz']] },
  wnuki: { o: ['Troje? To ma pan wesoło.', 'A kim chcą zostać?', 'Uczy ich pan czegoś?'], z: [['Wesoło! Najmłodszy mi schował klucze do lodówki. Znalazłem przy rosole.', 'rosol'], ['Najstarszy chce być youtuberem. Ja mu mówię: chłopie, na ryby lepiej jedź. Jak dziadek.', 'ryby'], ['Wędkować. Siedzimy, milczymy, pięknie jest. Raz szczupak był taki, o.', 'ryby']] },
  rosol: { o: ['Z kluskami lanymi czy z nitkami?', 'Ile się taki rosół gotuje?', 'Zjadłbym teraz taki rosół.'], z: [['No proszę pana! Z nitkami! Lane to dawała teściowa. W każdą niedzielę, przed meczem.', 'mecz'], ['Pięć godzin. I nie wolno mieszać. Ja raz zamieszałem i do dziś mi to wnuki wypominają.', 'wnuki'], ['A co pan tu mówi. Tu dają takie maleńkie porcje, że mnie kolano bardziej boli, niż to syci.', 'kolano']] },
  mecz: { o: ['Za kim pan jest?', 'Grał pan kiedyś?', 'Oglądał pan wczoraj?'], z: [['Za sędzią. Jego nikt nie lubi, a on też ma ciężką pracę. Jak ja. I kolana też.', 'kolano'], ['Bramkarz! Do czasu, aż kolano poszło. Potem już tylko ryby.', 'ryby'], ['Połowę. Potem wnuk przełączył na faceta, co wchodzi po budynkach. Pan sobie wyobraża?', 'wnuki']] },
  ryby: { o: ['Na co pan łowi?', 'Jaki był największy?', 'A żona co na te ryby?'], z: [['Na kukurydzę. Z puszki. Drugą puszkę zjadam sam, bo z żoną było ustalone, że rosół dopiero o piątej.', 'rosol'], ['Szczupak. Metr dziesięć! No, metr. Kolano mi wtedy skręciło, tak ciągnął.', 'kolano'], ['Żona mówi, że woli mnie nad wodą niż przed meczem. Bo krzyczę do telewizora.', 'mecz']] },
};
export const OBOK = [q('O', 'Ładny ten hotel.', { z: 'No. Wysoki.' }), q('O', 'Dużo ludzi się tu kręci?', { z: 'Różnie. Raz dużo, raz mniej.' }), q('O', 'Ciepło dzisiaj.', { z: 'Ciepło. Zimno też bywa.' }), q('O', 'Fajna plakietka.', { z: 'Z imieniem. Żebym nie zapomniał.' })];
export const ZLE = [q('O', 'Co to tam za panem? A nie, nic, nic!', { z: 'Gdzie?!' }), q('O', 'Często ktoś się tu włamuje?', { z: 'A czemu pan pyta?' }), q('O', 'Tam za panem ktoś… a nie, to gołąb.', { z: 'Ktoś? Gdzie?' }), q('O', 'A te drzwi na zaplecze to są zamykane?', { z: 'A po co panu zaplecze?' })];
export const NUDA = [q('Z', 'No nic. To ja się rozejrzę.'), q('Z', 'Cicho dzisiaj. Za cicho.'), q('Z', 'Pan tak stoi i nic nie mówi?')];
export const ZARAZ = [q('Z', 'Zaraz. Coś mi tam mignęło.'), q('Z', 'Chwileczkę, słyszał pan?'), q('Z', 'Moment. Obchód to obchód.')];
export const WRACA_WZROK = [q('Z', 'Nie, nic. Gołąb pewnie.'), q('Z', 'Wydawało mi się. Na czym stanęło?'), q('Z', 'Spokój. O czym to mówiliśmy?')];
export const PATRZ_PAN = [q('O', 'O, niech pan patrzy! Tramwaj!'), q('O', 'Panie Zenonie, sznurówka!'), q('O', 'Czy to nie jest Lewandowski?')];
export const WPADKA_Z = [q('Z', 'Ej! Kto tam biega?!'), q('Z', 'Znowu ktoś! Co tu się dzieje?')];
export const WPADKA_B = q('B', 'Uff. Nie poznał mnie. Uważaj, kiedy mnie puszczasz!');
export const ZLAPANY_Z = [q('Z', 'Mam cię, cwaniaku! Mariola to nie jest plac zabaw!'), q('B', 'Ja tylko toalety szukam…'), q('B', 'Dobra, wypuścił mnie. Jeszcze raz. I gadaj z nim, jakby był twoim dziadkiem.')];
export const PRZESZEDL = [q('B', 'Jestem w środku! Patrz na mnie przez lornetkę.'), q('Z', 'Fajnie się z panem gada. Młodzież teraz tylko w telefony.'), q('O', 'Mnie też było miło, panie Zenonie. Zdrowia dla kolana.')];

// ---------- 3. ściana ----------
export const NA_DOLE = [q('B', 'Słyszysz mnie? Telefon mam w słuchawce. Stoję na tarasie na szóstym.'), q('O', 'Słyszę. Bez lornetki to bym cię nie znalazł.'), q('B', 'Ja widzę tylko to, co mam przed nosem. Ty widzisz całą ścianę, więc prowadź.'), q('B', 'Jedna ręka, jedna noga, po kolei. Łapię się tylko tego, co wystaje. Trzy drogi widzę. Którą mam iść?')];
export const KTOREDY = { wybor: [
  q('O', 'Prawą. Jest najspokojniej i są dwa małe gzymsy na odpoczynek.', { wynik: 'prawa', dalej: [q('B', 'Odpoczynek biorę zawsze. Idę prawą.')] }),
  q('O', 'Środkiem. Sucho, ale tam wieje i ludzie siedzą w oknach.', { wynik: 'srodek', dalej: [q('B', 'Najwyżej komuś pomacham. Idę środkiem.')] }),
  q('O', 'Lewą, po mokrej rynnie. Tam jest najtrudniej.', { wynik: 'lewa', dalej: [q('B', 'I ty mi to mówisz, żebym odpuścił? Idę lewą.')] }),
] };
export const DZWONIA = [q('P', 'Halo, policja? Tu jakiś człowiek idzie po ścianie. Nie, nie po schodach. Po ścianie.'), q('O', 'BTN, jakaś pani właśnie dzwoni po policję.'), q('B', 'No to się pospieszymy.')];
export const POLICJA = { polowa: ['Słyszę syreny. Jeszcze daleko.', 'O'], minuta: ['Policja jest już przy Dworcu! Została minuta!', 'O'], jest: ['Tu policja! Proszę natychmiast zejść ze ściany!', 'W'] };
export const GOSC_OKNO = [['Ładny wieczór, prawda?', 'Prześliczny. Niech pani zamknie, bo przeciąg.'], ['Pan do mycia okien?', 'Tak jakby. Zaraz znikam.'], ['Room service?', 'Next window, please.'], ['O matko! Janek, chodź, bo nie uwierzysz!', 'Dobry wieczór. Proszę się nie przejmować.']];
export const PUCYBUT = ['Dobry. Uwaga, zjeżdżam!', 'Dzień dobry. A lina gdzie?', 'O, konkurencja.'];
export const SKURCZ = [q('B', 'Znalazłeś już? Bo mi dłonie sztywnieją. Dziesięć sekund i odpadam.'), q('O', 'Szukam! Trzymaj się!')];
export const TRZYMA = { start: 'Nie zdążyłeś! Trzymam się na samych palcach!', dal: 'Mam. Jeszcze chwilę powiszę. Szybciej, stary!', spadl: 'Uff. Zjechałem na niższy gzyms. Zaraz wejdę z powrotem.' };
export const TLUM_MOWI = ['Na dole robi się tłum. Wszyscy nagrywają.', 'Ludzie na dole wstrzymali oddech.', 'Stoi już pół ulicy. Biją ci brawo!'];
export const S = { // krótkie wtrącenia w trakcie wspinaczki
  gosc: ['Ktoś otwiera okno koło ciebie! Odsuń ręce!', 'Okno się rusza! Zabierz stamtąd rękę!'], myje: ['Z góry zjeżdża pan od mycia okien! Odsuń się!', 'Uwaga, nad tobą ktoś jedzie na linach!'], siada: ['Gołąb usiadł akurat tam, gdzie masz sięgnąć.', 'Masz gołębia na chwycie. Poczekaj albo go spłosz.'], gzymsik: ['Mały gzyms. Stań na nim i odetchnij.'],
  pokoj: { 0: 'Ktoś tu gra na gitarze. Słyszysz to przez szybę?', 1: 'Tu mają urodziny. Nie patrz na tort, patrz na ścianę.', 2: 'Tam leci mecz. Nawet cię nie zauważą.', 3: 'O, kłócą się o walizkę. Przejdź szybko.', 4: 'Ktoś medytuje na łóżku. Cicho.', 6: 'Grają w karty. Ten po lewej ma słabe.', 8: 'Tu właśnie sprzątają pokój.', 9: 'Uwaga, ktoś robi zdjęcia miasta. Zaraz będziesz na jednym.', 11: 'Piją wino i patrzą prosto na ciebie.', 13: 'Ktoś robi przysiady. Każdy ma swój sport.' },
  LR: ['Lewa ręka, wyżej.', 'Lewą sięgnij do góry.', 'Lewa ręka, masz chwyt nad sobą.'], PR: ['Prawa ręka, wyżej.', 'Prawą sięgnij.', 'Prawa ręka, tam jest się czego złapać.'], LN: ['Lewa noga do góry.', 'Podstaw lewą nogę.', 'Lewa stopa, jest stopień.'], PN: ['Prawa noga do góry.', 'Podstaw prawą nogę.', 'Prawa stopa, jest stopień.'],
  mokro: ['Uważaj, tam jest ślisko!', 'Tam mokro, nie ufaj temu.', 'Ślisko! Tylko na chwilę.'], luzne: ['To się rusza! Nie wieszaj się na tym.', 'Śruba lata, uważaj!'], golab: ['Uwaga, gołąb siedzi na chwycie!', 'Tam jest gołąb. Zaraz się spłoszy.'], slisko: ['Noga ci jedzie! Przestaw ją!', 'Stopa się ślizga!'],
  poryw: ['Idzie wiatr! Trzymaj się wszystkim!', 'Zaraz dmuchnie, nie puszczaj!'], okno: ['Stój! Ktoś podchodzi do okna!', 'Nie ruszaj się, ktoś jest w pokoju!'], poszedl: ['Poszedł. Możesz.', 'Dobra, zasłonił zasłonę. Dalej.'], widzi: ['Zobaczyła cię! Macha!', 'No i cię widział. Zaraz zadzwoni.'],
  zmeczony: ['Ręce ci się trzęsą. Strzep je!', 'Odpocznij chwilę, wisisz na rękach.'], nogi: ['Biodra nad stopy, wisisz na rękach!', 'Stań na nogach, nie ciągnij się.', 'Przysuń się nad stopy, będzie lżej.', 'Za dużo wisisz. Nogi!'], odpada: ['Trzymaj się! Łap cokolwiek!'], polka: ['Jest półka! Odsapnij.', 'Super, stoisz pewnie. Oddychaj.'], prawie: ['Jeszcze trochę! Widać górę napisu!'],
};
export const SB = { // odpowiada BTN
  otwarte: ['Ała! Oknem w palce!', 'Ej! Tu ktoś wisi!'], potraca: ['Ooo, przepraszam pana!', 'Pan mi po ręce przejechał!'],
  puscila: ['Ręka mi puściła!', 'O pierona, ręka!'], urwany: ['Zostało mi to w ręce!', 'Odpadło! Uwaga na dole!'], slizg: ['Noga!', 'Ujechała mi stopa!'], szarpie: ['Ale wieje!', 'Uuu, buja!'], biel: ['Magnezja. Od razu lepiej.', 'Sucho. Dobra.'], polka: ['Yerba, chwila przerwy.', 'Ale widoki, ty.'], golab: ['Poleciał. Ja też bym chciał.', 'No już, sio, to moje.'], zmeczony: ['Palą mnie przedramiona.', 'Ręce mam jak z waty.'],
};
export const SPADL = [q('B', 'Au. Nic mi nie jest. Zjechałem na półkę.'), q('B', 'Dobra, dobra. Żyję. Lina asekuracyjna to jednak dobry wynalazek.'), q('B', 'Jeszcze raz. Tylko spokojniej.')];
export const PO_SCIANIE = [q('B', 'Mam napis za sobą! Siedzę na literach, wyobrażasz sobie?', sm), q('O', 'Widzę. Ludzie na dole też cię widzą.'), q('B', 'Czyli zaraz będzie policja. Słuchaj, wyżej już idzie prosto, ale skończyła mi się woda.'), q('B', 'Dojdę do dwunastego. Wejdź do hotelu, znajdź pokój z moim oknem i podaj mi yerbę.')];

// ---------- 4a. dwunaste piętro ----------
export const PRZEBRANIE = [q('O', 'Jestem na dwunastym. Schodami, z termosem z kuchni pod pachą.'), q('B', 'Winda nie działa?', sm), q('O', 'Bardzo śmieszne. Które okno?'), q('B', 'No nie wiem, od tej strony nie ma numerów! Mówię, co widzę.')];
export const UNIFORM_START = [q('O', 'Jestem w holu. Ochrona chodzi po piętrach. Zaraz mnie ktoś zapyta, czego tu szukam.'), q('B', 'To się przebierz za kogoś, kogo nikt nie pyta.'), q('O', 'Widziałem w szatni na zapleczu uniform boya.'), q('B', 'Tylko szybko, ja tu wiszę.')];
export const UNIFORM_MA = [q('O', 'Mam. Jest za duży, ale mam nawet czapeczkę.'), q('B', 'Prześlij zdjęcie!', sm), q('O', 'Nigdy. Ochrona się teraz nie przyczepi. Gorzej, jak spotkam kierownika.'), q('B', 'Bo co?'), q('O', 'Bo on swoich ludzi zna.')];
export const PUSTO = 'Pusto. Wszyscy poszli patrzeć przez okna.';
export const PRZEBRANIE_U = [q('O', 'Jestem na dwunastym. Termos z kuchni też mam. Które okno?'), q('B', 'No nie wiem, od tej strony nie ma numerów! Mówię, co widzę.')];
export const PROSBY = [
  ['G', 'O, dobrze, że pan jest. Poproszę dwa ręczniki.', 'Już niosę, proszę pana.', 'Zaraz przyniosę!', 'Ręczniki zamawia się w recepcji.'],
  ['H', 'Kochany, zniósłbyś mi walizkę? Ja mam chore kolano.', 'Jasne, tylko pod schody.', 'Za minutkę wracam!', 'Recepcja zaraz kogoś przyśle.'],
  ['G', 'Przepraszam, ta winda w ogóle przyjedzie?', 'Pomogę panu z torbą, zejdziemy kawałek schodami.', 'Zaraz sprawdzę!', 'Pani Bożena wszystko panu wytłumaczy.'],
  ['H', 'Synku, a co to za człowiek wisi za moim oknem?', 'To dekoracja. Zasunę pani zasłony.', 'Już idę z nim porozmawiać!', 'O tym proszę powiedzieć w recepcji.'],
].map(([k, a, b, c, d]) => [q(k, a), { wybor: [q('O', b, { wynik: 'niesie', dalej: [q(k, k === 'H' ? 'Złoty chłopak. Masz tu piątaka.' : 'Dziękuję. Proszę, to dla pana.')] }), q('O', c, { wynik: 'zaraz' }), q('O', d, { wynik: 'recepcja', dalej: [q(k, k === 'H' ? 'Tam nikt nie odbiera, kochany.' : 'Dzwoniłem trzy razy. No dobrze, spróbuję czwarty.')] })] }]);
export const WOLA_BOYA = 'Halo! Boy! Miał pan zaraz wrócić!';
export const HEJ_D = ['Zaraz. Ja pana nie zatrudniałem.', 'Proszę się odwrócić. Jak pan się nazywa?'];
export const LAPIE_D = [
  [q('D', 'Dzień dobry. Nie kojarzę pana twarzy, a ja kojarzę wszystkie.'), { wybor: [q('O', 'Pierwszy dzień. Jeszcze nikt mnie nie kojarzy.', { wynik: 'puszcza', dalej: [q('D', 'Dziwne, nowych podpisuję ja. No nic, sprawdzę to w biurze.')] }), q('O', 'Jestem na zastępstwo. Za Marka.', { wynik: 'puszcza', dalej: [q('D', 'Marek jest na urlopie? Nic nie podpisywałem. Porozmawiam z nim.')] })] }],
  [q('D', 'Dzwoniłem do biura. Żadnego nowego nie ma.'), q('O', 'Bo to był mój pierwszy dzień. I chyba ostatni.'), q('D', 'Guzik ma pan zapięty na złą dziurkę. To niech pan chociaż poprawi, zanim wezwę ochronę.')],
];
export const WYRZUCONY_D = [q('D', 'Dość tego. Proszę oddać czapkę.'), q('O', 'A resztę mogę zatrzymać?'), q('D', 'Uniform zostaje w szatni. Pan nie.')];
export const WSKAZOWKA = {
  swiatlo: ['W pokoju pali się światło.', 'W środku jest ciemno.'], klamka: ['Gość w środku śpi albo nie chce gości. Pewnie wywiesił „nie przeszkadzać”.', 'Łóżko niepościelone, ręczniki na ziemi. Pewnie prosił o sprzątanie.', 'Nic nie widzę na klamce, pusta.'],
  prog: ['Facet chodzi po pokoju w samych skarpetkach. Buty wystawił chyba za drzwi.', 'Jadł kolację w pokoju, tacy już nie ma. Musiał wystawić.', 'Na stoliku leżą okulary do czytania, a gazety nie widzę. Pewnie dalej leży pod drzwiami.', 'Pakuje się. Walizki nie widzę, więc stoi chyba na korytarzu.'],
};
export const PRZYPOMNIJ = [q('B', 'Pospiesz się, trochę tu wieje.'), q('B', 'Ręce mi już odpadają, stary.'), q('B', 'Nie żebym poganiał. Ale poganiam.')];
export const GOSCIE = [[q('G', 'Nie zamawiałem niczego.'), q('O', 'To pokój bez zamawiania. Dobranoc.')], [q('G', 'O, ręczniki! Nareszcie.'), q('O', 'Zaraz przyniosę. Za godzinę.')], [q('H', 'Kochanieńki, a wiesz, jak się włącza ten telewizor?'), q('O', 'Czerwonym guzikiem, proszę pani.')], [q('G', 'Do you know why the lift plays music?'), q('O', 'Yes. Very modern hotel.')], [q('H', 'Znowu pan? A, nie, tamten był wyższy.'), q('O', 'Przepraszam, pomyłka.')], [q('G', 'Cicho, dziecko śpi.'), q('O', 'Przepraszam. Już mnie nie ma.')]];
export const HEJ = [q('Z', 'Halo, a pan do którego pokoju?'), q('Z', 'Pan czegoś szuka?')], ZNAM = [q('Z', 'Zaraz, zaraz. My się znamy sprzed wejścia.'), q('Z', 'To pan! Ten, co mnie tak zagadywał!')];
export const LAPIE = [q('Z', 'Proszę nie biegać po korytarzu. I nie stać pod drzwiami.'), q('O', 'Szukam… lodu. Maszyny z lodem.'), q('Z', 'Tam, na końcu. Proszę.')];
export const WYRZUCONY = [q('Z', 'No nie. Trzeci raz to już nie przypadek. Schodami w dół, proszę.'), q('O', 'A windą nie można?'), q('Z', 'Niech mnie pan nie denerwuje.')];
export const CZAS_MINAL = [q('B', 'Dobra, nie dam rady dłużej. Schodzę na półkę i czekam. Wróć i spróbuj jeszcze raz.')];
export const OKNO = [
  q('O', 'O matko. Ty naprawdę tu wisisz.'), q('B', 'No cześć. Dawaj, co tam masz.', sm),
  { wybor: [
    q('O', 'Yerba. Gorąca, tak jak lubisz.', { skutek: 'yerba', dalej: [q('B', 'O ja. Teraz to mogę iść na dwa hotele.', sm)] }),
    q('O', 'Magnezja. Znalazłem na siłowni hotelowej.', { skutek: 'magnezja', dalej: [q('B', 'Myślisz jak wspinacz. Ręce jak nowe.')] }),
    q('O', 'Może po prostu wejdź do środka?', { skutek: 'martwi', dalej: [q('B', 'Kusi. Ale jak teraz wejdę, to będę o tym oknie myślał do końca życia.'), q('O', 'To chociaż się napij. I trzymaj się.')] }),
  ] },
  q('B', 'Słuchaj, idą po mnie. Ochroniarz, dzielnicowy, co był akurat obok, i jakiś w garniturze. Biorą schody.'), q('O', 'Na recepcji jest mikrofon na cały hotel.'), q('B', 'No to pogadaj z nimi.', sm),
];
// ---------- 4b. radiowęzeł ----------
export const RADIO_START = [q('R', 'A pan znowu tutaj? Ja idę zobaczyć, co z tą windą. Niech pan nikogo nie wpuszcza!'), q('O', 'Jasne. Nikogo.'), q('B', 'Widzisz ich na ekranie? Zenon zje wszystko, policjant leci do każdej bójki, a kierownik do każdego ważnego gościa.'), q('B', 'Wysyłaj ich jak najdalej ode mnie. I pilnuj windy, bo Janusz wrócił z przerwy.')];
export const KOMUNIKAT = {
  jedzenie: ['Na piętrze {p} został bufet. Kto pierwszy, ten lepszy.', 'Rosół z nitkami na piętrze {p}. Jeszcze ciepły.', 'Na piętrze {p} ktoś zostawił cały tort.', 'Darmowe pierogi, piętro {p}.'],
  przestepstwo: ['Na piętrze {p} ktoś się bije o leżak.', 'Kradzież szlafroka, piętro {p}. Podejrzany w szlafroku.', 'Na piętrze {p} ktoś gra na trąbce po ciszy nocnej.', 'Na piętrze {p} mężczyzna podaje się za policjanta.'],
  gosc: ['Na piętrze {p} czeka dziennikarka z przewodnika.', 'Pan prezes z Dubaju na piętrze {p} pyta o kierownika.', 'Gość z piętra {p} chce wystawić jedną gwiazdkę.', 'Ekipa filmowa na piętrze {p} szuka kogoś w garniturze.'],
  bzdura: ['Na piętrze {p} jest bardzo ładny widok.', 'Zgubiono skarpetkę. Piętro {p}. Lewa.', 'Zielone audi na parkingu ma włączone światła. Kluczyki na piętrze {p}.'],
};
export const IDZIE = { Z: ['Oj, to ja tylko zerknę.', 'Służbowo to sprawdzę.', 'Idę, idę. Z tym kolanem to potrwa.'], W: ['Przyjąłem, biegnę!', 'Tu Wrona, jestem w drodze!', 'Nikt niczego nie rusza! Już tam jestem!'], D: ['Już pędzę, proszę nie wychodzić!', 'Moja marynarka! Gdzie moja marynarka!', 'Osobiście się tym zajmę!'] };
export const NIKT = ['Nikt się nie ruszył.', 'Cisza. Nikogo to nie obeszło.'], WRACAJA = { Z: ['Nic tu nie ma. Nawet okruszków.', 'Ktoś już wszystko zjadł.', 'Tyle schodów i na głodno.'], W: ['Fałszywy alarm. Wracam na schody.', 'Pusto. Kto to w ogóle zgłasza?', 'Nikogo nie ma. Idę dalej.'], D: ['Nikogo tam nie ma!', 'Spóźniłem się. Albo ktoś sobie żartuje.', 'Pusty korytarz! Kto nadaje te komunikaty?'] };
export const BLISKO = { Z: 'Zenon jest tuż pod nim!', W: 'Policjant jest przy oknie!', D: 'Kierownik jest na jego piętrze!' }, WIDZI = { Z: ['Panie, niech pan wejdzie, bo się pan przeziębi!', 'O pierona! Musiałem uciec na drugą stronę.'], W: ['Policja! Proszę natychmiast… wejść!', 'Macha do mnie odznaką!'], D: ['Proszę pana, tak nie wolno! Proszę do środka!', 'Ten w garniturze próbował mnie złapać za but!'] };
export const JAN = { naprawia: ['Janusz naprawia windę! Wyciągnij bezpiecznik!', 'Winda znowu brzęczy! Janusz się nie poddaje, wyciągaj!'], ruszyla: ['Winda ruszyła! Teraz jadą dwa razy szybciej!', 'Znowu jeżdżą windą! Odciągnij ich!'], stoi: ['Winda znowu stoi.', 'I po windzie.'], zly: ['Kto mi znowu to wyciągnął?!', 'Ja tu zaraz zamieszkam, przy tej skrzynce!'] };
export const RADIO_PADL = [q('B', 'Zablokowali mi drogę z trzech stron. Zjeżdżam niżej i próbuję drugi raz.'), q('O', 'Dobra. Tym razem dam im coś lepszego niż widok.')];
export const RADIO_KONIEC = [q('B', 'Oskar. Jestem na dachu.', sm), q('O', 'Serio?! Idę do ciebie!'), q('B', 'Tylko schodami. Nie ma windy, ktoś zepsuł.', sm)];

// ---------- 5. dach i ucieczka ----------
export const DACH = [
  q('O', 'Czterdzieści pięter… Nogi mi… odpadły…'), q('B', 'Popatrz lepiej.'), q('O', 'Wow.'), q('B', 'No. Po to się wchodzi.'),
  { wybor: [
    q('O', 'Bałeś się?', { skutek: 'bal', dalej: [q('B', 'Cały czas. Kto mówi, że się nie boi, ten kłamie albo zaraz spadnie.')] }),
    q('O', 'Robimy zdjęcie!', { skutek: 'zdjecie', dalej: [q('B', 'Szybko. I nie wrzucaj, dopóki nie wyjdziemy!', sm)] }),
    q('O', 'Mama wie, że tu jesteś?', { skutek: 'mama', dalej: [q('B', 'Mama myśli, że jestem na basenie.', sm)] }),
  ] },
  q('W', 'Tu policja! Wiemy, że pan tam jest! Zaraz… tylko… złapię oddech…'), q('B', 'Trzydzieste dziewiąte. Którędy?'),
];
export const DROGA = { wybor: [
  q('O', 'Zsyp na pranie. Prosto do piwnicy.', { wynik: 'zsyp', dalej: [q('B', 'Wszedłem na czterdzieste piętro po szybie, żeby zjechać w brudnych ręcznikach. Dobra, dawaj.')] }),
  q('O', 'Głównymi drzwiami. Na dole jest pełno dziennikarzy.', { wynik: 'prasa', dalej: [q('B', 'Czyli idziemy tam, gdzie wszyscy mnie szukają.'), q('O', 'Mam dla ciebie czapkę z napisem „prasa”.'), q('B', 'Głupie. Podoba mi się.', sm)] }),
  q('O', 'Mam bezpiecznik od windy.', { wynik: 'winda', dalej: [q('B', 'Ty masz to cały czas w kieszeni?!', sm), q('O', 'Zjedziemy szybciej, ale usłyszą nas w całym hotelu.')] }),
] };
export const PRALNIA = [q('B', 'Jest wózek. Wchodzę pod ręczniki, a ty pchasz.'), q('O', 'Ile ty ważysz?'), q('B', 'Siedemdziesiąt jeden. Z yerbą siedemdziesiąt dwa.'), q('Z', 'Halo! Ten wózek nie jest do jeżdżenia!'), q('B', 'Pchaj! Jak nas przechyli, to krzycz, w którą stronę mam się położyć!')];
export const PRASA_START = [q('O', 'Dobra. Trzymaj się pół kroku za mną i nie pokazuj twarzy.'), q('B', 'Przy drzwiach stoi aspirant.'), q('O', 'Dziennikarze pobiegną za każdą plotką, a on za nimi. Idziemy w środku.')];
export const PLOTKI = { schody: ['Schodzi schodami! Widziałem go!', 'Jest na klatce schodowej!'], windy: ['Winda jedzie! On jest w windzie!', 'Ktoś puka od środka w windę!'], recepcja: ['Melduje się w recepcji!', 'Kierownik wyda oświadczenie w recepcji!'], drzwi: ['Jest przed hotelem! Szybko!', 'Rozdaje autografy na ulicy!'] };
export const NIE_WIERZA = 'Tam już dwa razy byliśmy. Nic tam nie ma.';
export const NUDZA = ['To ja idę po kawę.', 'Tu nic nie ma. Kto w ogóle krzyczał?', 'Dzwonię do redakcji, że to kaczka.'];
export const PYTAJA = ['Gdzie on jest? Kto go widział?', 'Kamera chodzi? To pytaj o cokolwiek!', 'Panie aspirancie, to jak on tam wszedł, skoro pan tu stał?', 'Panie aspirancie, dwa słowa!'];
export const HEJ_PRASA = 'Zaraz. A panowie z jakiej redakcji?';
export const PILNUJE = 'Wrona stoi w drzwiach. Najpierw go stąd wywab.';
export const ZENON_MRUGA = 'Ja nic nie widzę. Kolano mnie boli, to patrzę na kolano.';
export const ZLAPANI_PRASA = [q('W', 'Pan w czapce. Prasa, tak? A co pan dzisiaj napisał?'), q('B', 'Na razie tylko tytuł.'), q('W', 'Proszę ze mną na bok.'), q('O', 'Teraz! Na schody!')];
export const WB = { lewo: ['Kładę się!', 'W lewo, jest!', 'Łap mnie z lewej!'], prawo: ['W prawo, jest!', 'Mam!', 'Trzymam z prawej!'], trach: ['Moja głowa!', 'Co to było?!', 'To była czyjaś walizka!'], sciana: ['Ściana!', 'Ała!'], wywrotka: ['Leżymy! Podnoś!', 'Przepraszam, to moja wina! Nie, twoja!'], blisko: ['Słyszę go! Szybciej!', 'Sapie mi nad uchem!'], daleko: ['Zgubiliśmy go! Chyba.', 'Nie słyszę go. Ty słyszysz?', 'Zwolnij trochę, niedobrze mi.'] };
export const ZLAPANI = [q('Z', 'Mam… was… Dajcie mi… chwilę…'), q('B', 'On nie może oddychać. Wracamy na start i próbujemy, zanim dojdzie do siebie?'), q('O', 'Dajmy mu minutę. Jest miły.')];
export const TLUM = [
  q('W', 'Nikt nie wychodzi! Szukamy człowieka, który wszedł po ścianie. BTN, wiemy, że tu jesteś!'), q('B', 'Dobra. To koniec. Fajnie było.'),
  { wybor: [
    q('O', 'To ja jestem BTN!', { wynik: 'spartakus', dalej: [q('W', 'Pan?'), q('H', 'Nieprawda. To ja jestem BTN.'), q('G', 'Przepraszam bardzo, ja jestem BTN. Od urodzenia.'), q('R', 'BTN, recepcja, słucham.'), q('Z', 'Panie aspirancie… to ja jestem BTN. Kolano mnie boli od tego wchodzenia.'), q('W', 'Wy tak serio?')] }),
    q('O', 'Panie policjancie, on jest na dachu! Widziałem!', { wynik: 'dach', dalej: [q('W', 'Znowu na dachu?!'), q('J', 'Winda działa! Już naprawiłem!'), q('W', 'Nareszcie. Jadę.'), q('B', 'Ona będzie się otwierać i zamykać do rana, prawda?'), q('O', 'I grać.', sm)] }),
    q('O', 'Panie Zenonie, niech pan coś powie.', { wynik: 'zenon' }),
  ] },
];
export const ZENON_POMAGA = { tak: [q('Z', 'To jest mój wnuk. A ten drugi to kolega wnuka. Przynieśli mi rosół.'), q('W', 'Z nitkami?'), q('Z', 'A z czym?'), q('W', 'Dobra. Proszę przechodzić.')], nie: [q('Z', 'Ja tego pana znam. Kręci się tu cały dzień i pyta o zaplecze.'), q('W', 'Czyli obaj ze mną.'), q('B', 'To ja. Chłopaka puśćcie, on mnie tylko pchał.'), q('W', 'Mandat pięćset złotych. I autograf. Dla córki.')] };
export const KONIEC = [q('B', 'Oskar, bez ciebie bym wisiał do jutra.'), q('B', 'Masz. Zasłużyłeś. I wiesz co? Znalazłem już następny budynek.'), q('O', 'Nie.'), q('B', 'Jest niższy!', sm), q('O', 'Zadzwoń jutro.')];
export const PO_MISJI = [q('B', 'Zakwasy mam takie, że telefon trzymam zębami. Dzięki, Oskar!', sm)];
