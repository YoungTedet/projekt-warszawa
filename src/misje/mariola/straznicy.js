// Rozmowy i okrzyki strażników z zaplecza hotelu (część 1 misji „Człowiek-Ściana”). Kto: N Stefan (najstarszy stażem), M Mirek, L Grzesiek (trzeci tydzień w pracy), J Janusz (konserwator), O Oskar, B BTN.
// Co strażnik mówi o szukaniu, to naprawdę robi: `{gdzie}` wstawia scena z zasad (strefa w skradanie.js). Na razie same napisy, bez nagrań.
let nr = 0; const q = (kto, tekst) => ({ nr: `mariola-s${String(++nr).padStart(3, '0')}`, kto, tekst }), r = (para, ...l) => ({ para, l: l.map(([k, t]) => q(k, t)) });

// Pogaduszki, gdy dwóch spotka się na obchodzie. `kiedy`: 'jasno' tylko przed zgaszeniem światła, 'potem' tylko po nim.
export const POGADUSZKI = [
  r('MN', ['N', 'Zjadłeś coś?'], ['M', 'Bułkę o czternastej.'], ['N', 'Janusz ma kanapki w kuchni. Weź jedną, on zawsze robi za dużo.'], ['M', 'Ostatnio mnie o to pytał. Liczy je.'], ['N', 'Liczy, liczy. A klucz od rozdzielni leży obok i tego nie pilnuje.']),
  r('MN', ['M', 'Ile ty tu już robisz, Stefan?'], ['N', 'W marcu będzie dziewiętnaście lat.'], ['M', 'I co, nie nudzi ci się?'], ['N', 'Nudzi. Ale jak jest nudno, to znaczy, że dobrze pracuję.']),
  r('MN', ['M', 'Córka mi wczoraj zdała prawko.'], ['N', 'No proszę! Za którym?'], ['M', 'Za trzecim. Ja też za trzecim.'], ['N', 'To rodzinne. Dasz jej auto?'], ['M', 'Dam. Mam na dojazdy kartę miejską.']),
  r('MN', ['N', 'Słyszałeś, że mamy uważać na jakiegoś wspinacza?'], ['M', 'Tego z internetu? Kierownik wywiesił zdjęcie na recepcji.'], ['N', 'W dziewięćdziesiątym dziewiątym też jeden wszedł. Francuz. Stałem na dole i patrzyłem.'], ['M', 'I co?'], ['N', 'I nic. Ręce mi się pociły, jakbym sam wchodził.']),
  r('MN', ['M', 'Zamieniłbyś się ze mną na sobotę?'], ['N', 'A co masz?'], ['M', 'Szwagier robi parapetówkę.'], ['N', 'Mogę. Ale ty bierzesz sylwestra.'], ['M', 'Rok temu też brałem sylwestra.'], ['N', 'No widzisz. Masz już wprawę.']),
  r('MN', ['N', 'Kto znowu zostawił otwartą szafę przy kotłach?'], ['M', 'Ja nie. Tam się człowiek cały zmieści, wiesz?'], ['N', 'Skąd wiesz?'], ['M', 'Sprawdzałem latarką, czy pusta.'], ['N', 'To sprawdzaj częściej.']),
  r('LN', ['L', 'Panie Stefanie, a ta szafa pod ścianą to od czego jest?'], ['N', 'Od windy. Nie dotykaj.'], ['L', 'Nie dotykam. Pytam.'], ['N', 'Jak się tam coś źle połączy, to wyje na cały hotel i Janusz przylatuje.'], ['L', 'Szybko?'], ['N', 'Pierwszy raz powoli. Drugi raz już biegnie.']),
  r('LN', ['N', 'I jak trzeci tydzień?'], ['L', 'Dobrze. Tylko nogi bolą.'], ['N', 'Kup sobie porządne buty. Ja przez pierwszy rok chodziłem w komunijnych.'], ['L', 'Serio?'], ['N', 'No, może w ślubnych.']),
  r('LN', ['L', 'Tu zawsze tak buczy?'], ['N', 'To transformator. Jak przestanie, to dopiero się martw.'], ['L', 'A czego nie słychać przez to buczenie?'], ['N', 'Kroków. Dlatego tam świecę dwa razy.']),
  r('LN', ['N', 'Po co ty świecisz pod sufit?'], ['L', 'Bo na szkoleniu mówili, żeby patrzeć też w górę.'], ['N', 'A pod stół patrzysz?'], ['L', 'Nie.'], ['N', 'No właśnie. Nikt nie siedzi pod sufitem.']),
  r('LN', ['L', 'Mama pyta, czy mam tu gdzie zjeść coś ciepłego.'], ['N', 'Kuchnia daje zupę o dwudziestej drugiej. Co zostanie, to nasze.'], ['L', 'A jaka dzisiaj?'], ['N', 'Pomidorowa. Wczoraj był rosół, więc sam policz.']),
  r('LN', ['L', 'Kto kogo tu właściwie pilnuje? My gości czy goście nas?'], ['N', 'My pilnujemy drzwi. Resztę pilnuje pani Bożena.'], ['L', 'Ona się nigdy nie uśmiecha?'], ['N', 'Uśmiecha. W pierwszy piątek miesiąca, jak dyrektor schodzi na kawę.']),
  r('LM', ['L', 'Mirek, a jakbyś kogoś złapał, to co wtedy?'], ['M', 'Pytam, co tu robi.'], ['L', 'A jak powie, że się zgubił?'], ['M', 'Połowa naprawdę się zgubiła. Druga połowa ma lepszą wymówkę.']),
  r('LM', ['M', 'Uczysz się do czegoś? Widziałem książkę w dyżurce.'], ['L', 'Na logistykę. Zaocznie.'], ['M', 'To po co ci nocki?'], ['L', 'Bo w nocy jest cicho i płacą dwadzieścia procent więcej.'], ['M', 'Cicho. Powiedz to tym kotłom.']),
  r('LM', ['L', 'Gdzie są zapasowe bezpieczniki? Kierownik kazał mi się nauczyć.'], ['M', 'W częściach, za maszynownią. Regał pod ścianą, takie pudełko.'], ['L', 'A jakby zabrakło?'], ['M', 'To Janusz leci do piwnicy i siedzimy po ciemku dwa razy dłużej.']),
  r('LM', ['M', 'Oglądałeś wczoraj mecz?'], ['L', 'Do przerwy. Potem zasnąłem.'], ['M', 'To dobrze zrobiłeś. Od siedemdziesiątej wszyscy na boisku też spali.']),
  r('LM', ['L', 'Czemu połowa lamp na korytarzu nie świeci?'], ['M', 'Bo są zamówione.'], ['L', 'Od kiedy?'], ['M', 'Od września. Dlatego noś latarkę i nie narzekaj.']),
  r('LM', ['M', 'Jak masz dziewczynę, to jej powiedz, że w święta pracujesz.'], ['L', 'Nie mam.'], ['M', 'To powiedz mamie.'], ['L', 'Mamie już powiedziałem. Płakała.'], ['M', 'Moja się ucieszyła. Mówi, że będzie więcej sernika.']),
];
// Opowieści w odcinkach: następny odcinek pada dopiero przy następnym spotkaniu tej samej dwójki.
const seria = (nazwa, para, ...odc) => odc.map((l) => ({ ...r(para, ...l), seria: nazwa }));
export const SERIE = [
  ...seria('dzialka', 'MN', [['M', 'I co z tą działką? Kupujesz?'], ['N', 'Byłem w niedzielę. Altanka krzywa, ale jabłoń piękna.'], ['M', 'Krzywa to znaczy jak?'], ['N', 'Jak postawisz piwo na stole, to samo do ciebie przyjeżdża.']], [['N', 'Zadzwoniłem w sprawie tej działki.'], ['M', 'I?'], ['N', 'Właściciel chce jeszcze dopłaty za krasnale. Osiem sztuk.'], ['M', 'To weź bez krasnali.'], ['N', 'Mówi, że krasnale idą z jabłonią.']], [['M', 'To jak z tymi krasnalami?'], ['N', 'Wziąłem. Żona wybrała im imiona.'], ['M', 'I jakie?'], ['N', 'Jeden jest Mirek. Nie pytaj który.']]),
  ...seria('egzamin', 'LM', [['L', 'Mirek, umiesz liczyć koszt magazynowania?'], ['M', 'Umiem powiedzieć, że drogo.'], ['L', 'Mam z tego egzamin w piątek.'], ['M', 'To licz na głos na obchodzie. I tak nikt nie słucha.']], [['M', 'I jak tam te magazyny?'], ['L', 'Policzyłem nasz. Trzymamy tu osiemnaście tysięcy ręczników.'], ['M', 'Po co nam tyle?'], ['L', 'Właśnie to jest pytanie z egzaminu.']], [['L', 'Wymyśliłem, jak ustawić te regały w częściach.'], ['M', 'Tylko nie mów Januszowi. On wie, gdzie co leży.'], ['L', 'Ale tam nie ma żadnego porządku.'], ['M', 'Jest. Jego.']]),
  ...seria('duch', 'LN', [['L', 'Panie Stefanie, a to prawda, że w pralni coś chodzi?'], ['N', 'Chodzi. Suszarka.'], ['L', 'Pani z recepcji mówiła, że w nocy sama.'], ['N', 'Bo ma programator. Ale nie psuj pani Bożenie historii.']], [['L', 'Byłem w pralni. Suszarka stała, a było słychać kroki.'], ['N', 'To był Dariusz. Chodzi tam palić.'], ['L', 'Kierownik pali?'], ['N', 'Oficjalnie rzucił w dwa tysiące szóstym.']]),
];
POGADUSZKI.push(
  r('MN', ['N', 'Myślisz czasem o emeryturze?'], ['M', 'Mam czterdzieści sześć lat, Stefan.'], ['N', 'Ja też zacząłem, jak miałem czterdzieści sześć.']),
  r('MN', ['M', 'Ten nowy świeci mi prosto w oczy za każdym razem.'], ['N', 'Powiedz mu.'], ['M', 'Powiedziałem. Przeprosił i poświecił jeszcze raz.']),
  r('MN', ['M', 'Boli mnie kolano na deszcz.'], ['N', 'Nie zapowiadali.'], ['M', 'Kolano zapowiada.'], ['N', 'Lewe czy prawe?'], ['M', 'Lewe.'], ['N', 'To przelotny.']),
  r('LM', ['L', 'Ile razy ktoś tu wszedł bez pytania?'], ['M', 'Przy mnie dwa razy. Raz pijany gość szukał basenu.'], ['L', 'Przecież tu nie ma basenu.'], ['M', 'No i tłumacz to komuś w płetwach.']),
  r('LM', ['M', 'Dlaczego ty chodzisz przy samej ścianie?'], ['L', 'Żeby nikt nie wyszedł mi za plecami.'], ['M', 'Dobre. Kto cię nauczył?'], ['L', 'Kot.']),
  r('LN', ['N', 'Jak coś zobaczysz, to co robisz najpierw?'], ['L', 'Krzyczę?'], ['N', 'Mówisz przez radio, gdzie. Potem możesz krzyczeć.'], ['L', 'A biec kiedy?'], ['N', 'Biegnie Mirek. Ty pilnujesz drzwi.']),
  r('LN', ['L', 'Pan się nie boi sam w tej maszynowni?'], ['N', 'Bałem się pierwszy miesiąc. Potem poznałem każdą rurę.'], ['L', 'I co, już pan nie zwraca uwagi?'], ['N', 'Odwrotnie. Jak coś stoi inaczej, od razu widzę.']),
);
export const POGADUSZKI_PO = [
  r('MN', ['N', 'Dziewiętnaście lat i nikt mi światła nie zgasił.'], ['M', 'Zawsze musi być pierwszy raz.'], ['N', 'Wolałbym tort.']),
  r('LM', ['M', 'Oszczędzaj baterię. Świeć, jak idziesz, nie jak stoisz.'], ['L', 'A jak on stoi obok mnie?'], ['M', 'To świeć, jak stoisz.']),
  r('LN', ['N', 'Pamiętasz, co mówiłem o stole?'], ['L', 'Że pod sufitem nikt nie siedzi.'], ['N', 'Pod stołem już sprawdziłem. Teraz ty bierzesz szafy.']),
  r('MN', ['M', 'Robimy tak, że jeden gasi latarkę i czeka?'], ['N', 'Stary numer. Działa, jak druga strona się spieszy.'], ['M', 'A jak się nie spieszy?'], ['N', 'To przynajmniej odpocznę.']),
  r('MN', ['M', 'Samo tak nie gaśnie, Stefan.'], ['N', 'Wiem. Bezpieczniki same nie wychodzą ze skrzynki.'], ['M', 'To kto?'], ['N', 'Ktoś, kto zna drogę. Świeć nisko i nie gadaj tyle.']),
  r('LN', ['L', 'Panie Stefanie, ja nic nie widzę.'], ['N', 'Ja też nie. Ale on też nie widzi.'], ['L', 'To kto ma lepiej?'], ['N', 'Ten, kto się nie rusza.']),
  r('LM', ['L', 'Myślisz, że on dalej tu jest?'], ['M', 'Drzwi na hol pilnowaliśmy. Czyli jest.'], ['L', 'Trochę się boję.'], ['M', 'Ja też. Idziemy obok siebie, dobra?']),
  r('MN', ['N', 'Janusz powinien już wracać z bezpiecznikiem.'], ['M', 'O ile znalazł.'], ['N', 'Znajdzie. On w tej hali znajdzie śrubkę po omacku.']),
  r('LM', ['M', 'Sprawdzałeś za regałem w częściach?'], ['L', 'Poświeciłem.'], ['M', 'Poświeciłeś czy sprawdziłeś?'], ['L', 'Dobra, idę jeszcze raz.']),
  r('LN', ['N', 'Słyszysz?'], ['L', 'Co?'], ['N', 'Właśnie nic. Przed chwilą ktoś tu chodził.']),
];
// Krótkofalówka: słyszy ją ten, kto stoi blisko strażnika albo zabrał zapasową z pokoju ochrony. A pyta, C odpowiada.
export const FALA = [
  ['Jak tam u ciebie?', 'Spokojnie. Tylko zimno od drzwi.'], ['Ktoś zamykał kuchnię?', 'Otwarta zostaje. Janusz jeszcze wróci po kanapkę.'], ['Gdzie jesteś?', 'Na obchodzie. A gdzie mam być?'], ['Która to godzina?', 'Nie pytaj. Wolniej idzie, jak się patrzy.'], ['Słyszysz mnie dobrze?', 'Słyszę. Nie krzycz.'], ['Kto dziś robi kawę?', 'Ten, kto pyta.'], ['Wszystko pozamykane?', 'Rozdzielnia zamknięta. Resztę mam na oku.'], ['Winda coś dziwnie stuka.', 'Ona stuka od osiemdziesiątego dziewiątego.'], ['Macie mój długopis?', 'Ten niebieski? Nie widziałem.'], ['Ile jeszcze do przerwy?', 'Czterdzieści minut. Chodź, idziemy dalej.'],
].map(([a, b]) => [q('A', a), q('C', b)]);

// ---------- szukanie ----------
export const HEJ = { N: [q('N', 'Halo? Jest tam kto?'), q('N', 'Kto tam chodzi?'), q('N', 'Coś mi tu mignęło.')], M: [q('M', 'Ej, kto tam?'), q('M', 'Czekaj, czekaj. Co to było?'), q('M', 'Janusz? To ty?')], L: [q('L', 'Halo? Proszę się odezwać!'), q('L', 'Tam chyba ktoś jest.'), q('L', 'Panie Stefanie, to pan?')] };
export const SPOKOJ = { N: [q('N', 'Nic. Pewnie rury.'), q('N', 'Zdawało mi się.')], M: [q('M', 'Pusto. Idę dalej.'), q('M', 'Muszę się wyspać.')], L: [q('L', 'Nikogo. Uff.'), q('L', 'Chyba szczur. Oby nie szczur.')] };
export const HALAS = { N: [q('N', 'Coś spadło. Idę zobaczyć.'), q('N', 'A to co było?')], M: [q('M', 'Słyszałem to. Sprawdzę.'), q('M', 'Coś brzęknęło.')], L: [q('L', 'O matko. Co to?'), q('L', 'Ja pójdę. Chyba.')] };
export const RADIO_GRA = { N: [q('N', 'Kto tu znowu włączył radio?')], M: [q('M', 'Radio na cały regulator. Kto to zostawił?')], L: [q('L', 'Ja go nie włączałem!')] };
export const WIDZE = { N: [q('N', 'Stój! Mam go, {gdzie}!'), q('N', 'Tutaj jest! {Gdzie}!')], M: [q('M', 'Widzę go! {Gdzie}!'), q('M', 'Ej! Stój! Jest {gdzie}!')], L: [q('L', 'Jest! Jest {gdzie}! Co mam robić?!'), q('L', 'Proszę się zatrzymać!')] };
export const ROLA = { goni: null,
  idzie: { N: [q('N', 'Idę tam. {Gdzie}.')], M: [q('M', 'Biorę to. {Gdzie}.')], L: [q('L', 'To ja idę zobaczyć, {gdzie}.')] },
  pilnuje: { N: [q('N', 'Ja staję {gdzie}. Tędy nie wyjdzie.')], M: [q('M', 'Pilnuję przejścia, {gdzie}.')], L: [q('L', 'Dobra, stoję {gdzie} i się nie ruszam.')] },
  szuka: { N: [q('N', 'Ja sprawdzę {gdzie}.')], M: [q('M', 'To ja obejdę z drugiej strony. {Gdzie}.')], L: [q('L', 'Ja poszukam {gdzie}.')] } };
export const BIERZE = { N: [q('N', 'Tu nic. Idę {dokad}.'), q('N', 'Teraz {dokad}.')], M: [q('M', 'Czysto. Biorę {co}.'), q('M', 'Sprawdzam {co}.')], L: [q('L', 'Tu go nie ma. Idę {dokad}.'), q('L', 'Poświecę jeszcze {gdzie}.')] };
export const ZGUBIL = { N: [q('N', 'Zniknął mi {gdzie}. Daleko nie uciekł.')], M: [q('M', 'Zgubiłem go! Ostatnio był {gdzie}.')], L: [q('L', 'Nie ma go. Był {gdzie} i nie ma!')] };
export const ZAGLADA = { N: [q('N', 'Zaraz. Zajrzę {kryj}.'), q('N', 'A {kryj} ktoś patrzył?')], M: [q('M', 'Czekaj, zajrzę {kryj}.'), q('M', 'Ja bym się schował tutaj. Patrzę {kryj}.')], L: [q('L', 'Dobra. Raz, dwa, trzy i zaglądam {kryj}.'), q('L', 'Zajrzę {kryj}. Proszę, niech tam nikogo nie będzie.')] };
export const PUSTO_S = { N: [q('N', 'Pusto.')], M: [q('M', 'Nie tutaj.')], L: [q('L', 'Pusto. Dzięki Bogu.')] };
export const KONIEC = [[q('N', 'Dobra, chłopaki. Uciekł albo go nie było.'), q('M', 'Wracam na obchód. Ale oczy mam otwarte.')], [q('M', 'Nikogo nie ma. Kończymy?'), q('N', 'Kończymy. Od teraz chodzimy inaczej, nie tą samą trasą.')], [q('L', 'Panie Stefanie, ja już wszędzie byłem.'), q('N', 'To wracaj na trasę. Jak coś, krzycz.')]];
export const DRZWI = { N: [q('N', 'Rozdzielnia otwarta. A była zamknięta.')], M: [q('M', 'Halo, czemu tu jest otwarte?')], L: [q('L', 'Ktoś otworzył rozdzielnię. To chyba źle.')] };
// ---------- ciemność ----------
export const ZGASLO = [q('L', 'Co jest?! Panie Stefanie!'), q('N', 'Spokojnie. Latarki, chłopaki.'), q('M', 'To bezpieczniki. Ja idę do rozdzielni, Stefan bierze korytarz.'), q('N', 'Grzesiek, ty zostajesz w maszynowni. Janusz, słyszysz? Światło padło.'), q('J', 'Słyszę, słyszę. Nawet buta nie zdążyłem zdjąć.')];
export const ZNOWU_ZGASLO = [q('M', 'Znowu?! Przecież dopiero naprawił!'), q('N', 'To już nie jest przypadek. Szukamy go porządnie.')];
export const NIE_MA = [q('M', 'Stefan, tu nie ma bezpieczników. Ktoś je wyjął.'), q('N', 'Czyli mamy gościa. Szukamy.')];
export const JANUSZ = { idzie: [q('J', 'Idę po zapasowy bezpiecznik. Leży w częściach.')], drugi: [q('J', 'Mam z piwnicy. Idę do rozdzielni.')], ma: [q('J', 'Mam. Zaraz wam zaświecę.')], brak: [q('J', 'Ktoś zabrał zapasowe! Muszę iść do piwnicy, to potrwa.')], wymienia: [q('J', 'Trzymajcie się, wkręcam.')], swiatlo: [q('J', 'No i jest światło. Dziękuję, nie ma za co.')], slyszy: [q('J', 'Szafa wyje! Idę, idę!'), q('J', 'Znowu ta szafa? Już biegnę!'), q('J', 'Trzeci raz! No nie wytrzymam!')], zaglada: [q('J', 'A tu kto siedzi? {Kryj}?')] };
export const WINDA_STOI = [q('M', 'Stefan! Winda stanęła! Otwiera się i zamyka!'), q('N', 'Ktoś jest przy szafie. Wszyscy do maszynowni!'), q('L', 'Biegnę!')];
// ---------- Oskar i BTN ----------
export const WSTEP = [q('O', 'Jestem na zapleczu. Trzech ochroniarzy z latarkami.'), q('B', 'Dosz rada. Trzimej sie ćmy, tam kaj lampy niy świycom, i suchej, co godajom.'), q('O', 'Szafa od windy jest w maszynowni, na samym końcu. Tam jest jasno jak w sklepie.'), q('B', 'To zgaś im tyn sztrom, niech siedzom po ćmoku. Kaj som lampy, tam som i bezpieczniki.')];
export const O = { klucz: q('O', 'Mam klucz do rozdzielni.'), zamkniete: q('O', 'Zamknięte. Janusz zostawia klucz w kuchni.'), radio: q('O', 'Zaraz ktoś przyjdzie to ściszyć.'), krotko: q('O', 'Krótkofalówka. Teraz słyszę, co planują.'), zapas: q('O', 'Zapasowe bezpieczniki. Bez nich Janusz będzie szukał dużo dłużej.'), skrzynka: q('O', 'Jest skrzynka. Wyjmuję i znikam, zaraz ktoś tu przyjdzie.'), ciemno: q('O', 'Ale ciemno. Po latarkach widać, gdzie są.'), wrocilo: q('O', 'Światło wróciło. Mogę zgasić jeszcze raz albo dokończyć po cichu.'), jasno: q('O', 'Tu jest za jasno. Najpierw bezpieczniki.'), telefon: q('O', 'Świecę sobie telefonem. Oby nikt nie zauważył.'), winda: q('O', 'Winda stoi. Teraz do wyjścia, zanim tu wszyscy przybiegną.'), wyszedl: q('O', 'Jestem w holu. Idę, jakby nigdy nic.'), goni: q('O', 'Nie teraz! Najpierw go zgubię.') };
// Miejsca: [gdzie jest, dokąd idzie, co sprawdza].
export const MIEJSCA = { kotly: ['przy kotłach', 'do kotłów', 'kotły'], szafa: ['przy szafie od windy', 'do szafy od windy', 'szafę od windy'], wciagarki: ['przy wciągarkach', 'do wciągarek', 'wciągarki'], transformator: ['przy transformatorze', 'do transformatora', 'transformator'], regaly: ['przy regałach', 'do regałów', 'regały'], magazyn: ['w częściach', 'do części', 'części'], rozdzielnia: ['w rozdzielni', 'do rozdzielni', 'rozdzielnię'], szatnia: ['w szatni', 'do szatni', 'szatnię'], posciel: ['w pościeli', 'do pościeli', 'pościel'], kuchnia: ['w kuchni', 'do kuchni', 'kuchnię'], ochrona: ['w dyżurce', 'do dyżurki', 'dyżurkę'], hol: ['przy wyjściu', 'do wyjścia', 'wyjście'], boczny: ['na bocznym korytarzu', 'na boczny korytarz', 'boczny korytarz'], gorny: ['pod maszynownią', 'pod maszynownię', 'korytarz pod maszynownią'], korytarz: ['na korytarzu', 'na korytarz', 'korytarz'] };
export const KRYJ = { szafka: 'do szafki', pranie: 'do kosza', kosz2: 'do kosza', spizarnia: 'za lodówkę', szafaM: 'do szafy', warsztat: 'pod stół', szafaH: 'do szafy', szafaP: 'do szafy', zbiornik: 'pod zbiornik', transf: 'za transformator', magazyn: 'za regał' };
const duza = (t) => t[0].toUpperCase() + t.slice(1);
export function wstaw(t, { gdzie = null, kryj = null } = {}) { const m = MIEJSCA[gdzie] ?? ['tam', 'dalej', 'resztę'], k = KRYJ[kryj] ?? 'tam'; return t.replace('{gdzie}', m[0]).replace('{Gdzie}', duza(m[0])).replace('{dokad}', m[1]).replace('{co}', m[2]).replace('{kryj}', k).replace('{Kryj}', duza(k)); }

// ---------- ślady, zasadzki, przerwane rozmowy ----------
// Co ktoś mówi, gdy zauważy ślad, i co odpowiada mu przez radio drugi. `kon`: gdy już obejrzał.
export const SLAD = {
  klucz: { N: q('N', 'Tu leżał klucz od rozdzielni. Zawsze tu leży.'), M: q('M', 'A gdzie jest klucz Janusza?'), L: q('L', 'Panie Stefanie, klucza nie ma w kuchni!'), odp: q('A', 'Może Janusz go wziął. Miejcie oczy otwarte.') },
  krotko: { N: q('N', 'Brakuje jednej krótkofalówki. Były cztery.'), M: q('M', 'Kto wziął zapasową krótkofalówkę?'), L: q('L', 'Tu leżała krótkofalówka. Już nie leży.'), odp: q('A', 'To mówcie krócej. Ktoś może nas słuchać.') },
  zapas: { N: q('N', 'Pudełko po bezpiecznikach. Puste.'), M: q('M', 'Ktoś wyniósł zapasowe bezpieczniki.'), L: q('L', 'Tu powinny być bezpieczniki. Uczyłem się tego!'), odp: q('A', 'Czyli wie, czego szuka. Uważajcie.') },
  puszka: { N: q('N', 'Puszka. Przed chwilą jej tu nie było.'), M: q('M', 'Kto rzuca puszkami?'), L: q('L', 'Ktoś tu zostawił puszkę. Jeszcze zimna.'), odp: q('A', 'Podnieś i rozejrzyj się, skąd przyleciała.') },
  radio: { N: q('N', 'Radio ciepłe. Ktoś je przed chwilą włączył.'), M: q('M', 'Samo się nie włączyło.'), L: q('L', 'Na tym radiu jest odcisk palca. Chyba mój.'), odp: q('A', 'Sprawdź jeszcze szafki.') },
};
export const SLAD_K = { N: [q('N', 'Nie podoba mi się to. Od teraz patrzę dwa razy.')], M: [q('M', 'Dobra. Ktoś tu był.')], L: [q('L', 'Będę uważał. Bardzo będę uważał.')] };
export const ZASADZKA = { N: [q('N', 'Gaszę latarkę i czekam {gdzie}. Nie świećcie na mnie.'), q('N', 'Staję po ciemku {gdzie}. Niech sam do mnie przyjdzie.')], M: [q('M', 'Zaczaję się {gdzie}. Bez światła.'), q('M', 'Latarka wyłączona, stoję {gdzie}.')], L: [q('L', 'To ja zgaszę i poczekam {gdzie}. Oby krótko.')] };
export const ZASADZKA_K = { N: [q('N', 'Nikt nie przyszedł. Świecę.')], M: [q('M', 'Nic z tego. Idę dalej.')], L: [q('L', 'Już mogę zapalić? Zapalam.')] };
export const NAWYK = { szafa: { N: q('N', 'On lubi szafy. Zajrzę {kryj}.'), M: q('M', 'Znowu pewnie siedzi w szafie. Patrzę {kryj}.'), L: q('L', 'Ostatnio pewnie był w szafie. Zajrzę {kryj}.') }, kosz: { N: q('N', 'Pranie się rusza? Zajrzę {kryj}.'), M: q('M', 'Kosze. Ja bym siedział w koszu. Patrzę {kryj}.'), L: q('L', 'Zajrzę {kryj}. Tam się przecież mieści człowiek.') }, pod: { N: q('N', 'Nisko siedzi. Świecę {kryj}.'), M: q('M', 'Schylam się i patrzę {kryj}.'), L: q('L', 'Pan Stefan mówił, żeby patrzeć nisko. Patrzę {kryj}.') }, za: { N: q('N', 'On się chowa za sprzętem. Zajrzę {kryj}.'), M: q('M', 'Obejdę i zajrzę {kryj}.'), L: q('L', 'Zajrzę {kryj}. Raz, dwa…') } };
export const WRACAMY = { MN: [q('M', 'Dobra, na czym skończyliśmy?'), q('N', 'Już. Mówiłem ci coś.')], LM: [q('L', 'To dokończ, co mówiłeś.'), q('M', 'Czekaj, gdzie ja byłem? Aha.')], LN: [q('L', 'Panie Stefanie, nie dokończyliśmy.'), q('N', 'Słuchaj dalej, bo przerwali.')] };
// Mruczy do siebie, gdy stoi sam.
export const SOLO = {
  N: [q('N', 'Jeszcze dwa kółka i herbata.'), q('N', 'Kto tu znowu przestawił beczki.'), q('N', 'Tę lampę zgłaszałem w marcu.'), q('N', 'Dziewiętnaście lat i dalej skrzypi w tym samym miejscu.'), q('N', 'Trzy, cztery, pięć. Wszystko stoi.')],
  M: [q('M', 'Mleko, chleb, coś dla kota.'), q('M', 'Za trzecim razem. Moja krew.'), q('M', 'Trzeba było wziąć drugą bułkę.'), q('M', 'Sobota wolna. Sobota wolna. Sobota wolna.'), q('M', 'Ten but mnie wykończy.')],
  L: [q('L', 'Koszt stały plus koszt zmienny. Albo odwrotnie.'), q('L', 'Najpierw radio, potem krzyczeć.'), q('L', 'To tylko rura. To tylko rura.'), q('L', 'Osiemnaście tysięcy ręczników.'), q('L', 'Szczur by tak głośno nie chodził.')],
};
export const SOLO_PO = { N: [q('N', 'No wychodź. Obaj jesteśmy zmęczeni.'), q('N', 'Ciemno czy jasno, rury są te same.')], M: [q('M', 'Wiem, że tu jesteś. Chyba.'), q('M', 'Jak się potknę, to będzie na ciebie.')], L: [q('L', 'Jakby co, to ja tu tylko świecę.'), q('L', 'Proszę wyjść, to nic nie powiem. Prawie nic.')] };
