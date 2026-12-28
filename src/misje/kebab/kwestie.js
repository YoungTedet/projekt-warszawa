// Teksty misji „Kebab o trzeciej w nocy”. `id` będzie nazwą pliku z nagraniem, więc po nagraniu nie zmieniaj numerów. O = Oskar, L = szef Lessi (Lesław), K = klient.
// Zamówienie: `t` to, co słychać, `sl` składniki, które da się z tego zrozumieć. Suma `sl` z `m` i wszystkich `co` musi dać całe `z` (pilnuje test:kebab), a cokolwiek ponad `z` pada tylko w `gada`, na zmyłkę.
import { GRUPY } from './zasady.js';
const q = (kto) => (id, tekst, o = {}) => ({ id: `k${id}`, kto, tekst, ...o }), O = q('O'), L = q('L');
export const IMIE = { O: 'Oskar', L: 'Szef Lessi' };
const W = GRUPY.warzywa, bez = (...l) => W.filter((w) => !l.includes(w));
// Nazwy na podpis przy wskazanej rzeczy.
export const NAZWA = { bulka: 'Bułka', cienkie: 'Cienkie ciasto', pudelko: 'Pudełko', kurczak: 'Kurczak', wolowina: 'Wołowina', falafel: 'Falafel', kapusta: 'Kapusta', pomidor: 'Pomidor', ogorek: 'Ogórek', cebula: 'Cebula', papryczka: 'Papryczka', czosnek: 'Sos czosnkowy', lagodny: 'Sos łagodny', ostry: 'Sos ostry' };

// ---------- szef ----------
export const WOLA = [L('01', 'Młody! Ty z tymi rękami! Masz chwilę?'), L('02', 'Ej, umiesz trzymać szczypce?'), L('03', 'Szukam kogoś na zmianę! Wymagania: dwie ręce!')];
export const POCZATEK = [L('10', 'Kucharz mi uciekł. Zakochał się w klientce, wziął dwa falafele i tyle go widzieli.')];
export const PYTANIA = [
  { ...O('11', 'I co ja mam z tym zrobić?'), dalej: [L('12', 'Stanąć za ladą. Tylko na chwilę, ja skoczę po bułki. Pięć minut.')] },
  { ...O('13', 'Falafele chociaż były dobre?'), dalej: [L('14', 'Najlepsze. Dlatego boli podwójnie. Stań za ladą, ja skoczę po bułki. Pięć minut.')] },
  { ...O('15', 'Ja nigdy nie robiłem kebaba.'), dalej: [L('16', 'On też nie, a pracował tu cztery lata. Stań za ladą, ja skoczę po bułki. Pięć minut.')] },
];
export const JAK = [L('20', 'Klient mówi raz. Słuchasz, zapamiętujesz i składasz: pieczywo, mięso, warzywa, sos. Kartki nie ma, kartkę zjadł.'), L('21', 'Nie usłyszysz, pytaj „Co?”. Nie jesteś pewien, powtórz mu, co masz na desce. Tylko pamiętaj, że głodny klient ma mało cierpliwości.'), L('22', 'I jeszcze jedno: im później, tym gorzej mówią. O trzeciej to już nie są słowa, tylko pogoda.')];
export const STYL = [
  { ...O('23', 'Spoko, będę dla wszystkich miły.'), skrot: 'Będę miły. (klienci czekają dłużej)', skutek: 'milo', dalej: [L('24', 'Miły w nocy to rzadkość. Będą na ciebie patrzeć jak na zjawisko.')] },
  { ...O('25', 'Szybko i bez gadania.'), skrot: 'Szybko i bez gadania. (wyższe napiwki, mniej czasu)', skutek: 'szybko', dalej: [L('26', 'O, zawodowiec. Tacy zgarniają napiwki albo ketchup na koszulę.')] },
  { ...O('27', 'Jak ktoś zacznie, to mu odpowiem.'), skrot: 'Jak ktoś zacznie, to odpowiem. (jedna skucha więcej)', skutek: 'pyskuje', dalej: [L('28', 'I dobrze. Kto się odszczeka, temu więcej wybaczą.')] },
];
export const DECYZJA = [{ ...O('30', 'Dobra, stanę. Ale pięć minut.'), wynik: 'tak', dalej: [L('31', 'Pięć minut! Słowo kebabiarza!')] }, { ...O('32', 'Nie dzisiaj, sorry.'), wynik: 'nie', dalej: [L('33', 'Jasne. Najwyżej miasto zaśnie głodne.')] }];
export const LICZBA_SKUCH = (n) => (n === 4 ? L('35', 'Cztery zepsute kebaby i zamykam interes. Leć za ladę!') : L('34', 'Trzy zepsute kebaby i zamykam interes. Leć za ladę!'));
export const SMS = ['', 'Szef Lessi: „Stoję w kolejce po bułki. Zaraz jestem.”', 'Szef Lessi: „Kolejka się nie rusza. Ale ludzie bardzo mili.”', 'Szef Lessi: „To nie była kolejka po bułki. To był klub.”', 'Szef Lessi: „Tańczę. To znaczy wracam.”'];
export const WROCIL = [L('40', 'Jestem! I co, stoi buda? Stoi!'), O('41', 'Miało być pięć minut. Jest czwarta.'), L('42', 'Pięć minut to było do klubu. Bułek nie mieli.')];
export const NAGRODA = [
  { ...O('43', 'Należy mi się za sześć godzin.'), dalej: [L('44', 'Należy. Masz stówę, bo głupio mi patrzeć ci w oczy.')] },
  { ...O('45', 'Najgorszy był ten, co zamawiał we śnie.'), dalej: [L('46', 'On tak co tydzień. Raz przez sen zapłacił podatki. Masz tu stówę.')] },
  { ...O('47', 'Podobało mi się, serio.'), dalej: [L('48', 'Tak się zaczyna. Ja też przyszedłem tylko na chwilę, w dziewięćdziesiątym ósmym. Masz stówę.')] },
];
export const KARTA = { nowa: L('49', 'I trzymaj kartę. Moja buda, prawdziwa, z hologramem. No, prawie z hologramem.'), juz: L('50', 'Kartę z moją budą już masz? No to bierz całą paczkę. Tylko nie mów innym.'), brak: L('51', 'I zapamiętaj: u mnie zawsze masz bez kolejki.') };
export const PADLA = [L('55', 'Wracam po bułki, a tu ludzie idą i płaczą! Coś ty im dał?'), O('56', 'To, co usłyszałem.'), L('57', 'No to słuchasz jak mój szwagier. Zamykam na chwilę, muszę ich przeprosić frytkami.')];
export const ZNOWU = [L('58', 'O, wróciłeś! Klienci mi wybaczyli, ja tobie prawie. Próbujesz jeszcze raz?')];
export const znowuWybor = (g) => [...(g ? [{ ...O('59', `Tak, od miejsca, w którym skończyłem.`), skrot: `Tak, od ${g}`, wynik: 'dalej' }] : []), { ...O('60', 'Tak, całą noc od początku.'), skrot: 'Tak, od 22:00', wynik: 'tak' }, { ...O('61', 'Jeszcze nie teraz.'), wynik: 'nie', dalej: [L('62', 'Rozumiem. Kebab uczy pokory.')] }];
export const PO = [L('63', 'Mój najlepszy pracownik! Kucharz wrócił, ale robi gorzej od ciebie. Stajesz jeszcze na jedną noc? Płacę napiwkami.')];
export const PO_WYBOR = [{ ...O('64', 'Dawaj, stęskniłem się.'), wynik: 'tak' }, { ...O('65', 'Nie, ja tylko pachnę jeszcze po tamtej.'), wynik: 'nie', dalej: [L('66', 'To zejdzie. Mnie zeszło po czterech latach.')] }];
export const REZYGNUJE = [L('67', 'Już? A ja akurat wracałem! Naprawdę! No dobra, jak zmienisz zdanie, to lada czeka.')];

// ---------- Oskar za ladą ----------
export const PYTA = ['Słucham?', 'Co proszę?', 'Jeszcze raz?', 'Że co?', 'Możesz powoli?', 'Ale po polsku?'];
export const CZYLI = { bulka: 'bułka', cienkie: 'cienkie', pudelko: 'pudełko', kurczak: 'kurczak', wolowina: 'wołowina', falafel: 'falafel', kapusta: 'kapusta', pomidor: 'pomidor', ogorek: 'ogórek', cebula: 'cebula', papryczka: 'papryczka', czosnek: 'czosnkowy', lagodny: 'łagodny', ostry: 'ostry' };
export const NIC_NIE_MA = 'Czyli nic? No to zaczynam od pieczywa.';
// Odpowiedź klienta na „Czyli…”: jedna rzecz, której brakuje, albo jedna zbędna.
export const BRAKUJE = { bulka: 'No i gdzie bułka?', cienkie: 'A cienkie ciasto to gdzie?', pudelko: 'W pudełku miało być!', kurczak: 'A kurczak uciekł?', wolowina: 'Wołowiny nie widzę.', falafel: 'Falafel, człowieku, falafel!', kapusta: 'Kapusty nie dałeś.', pomidor: 'A pomidor?', ogorek: 'Ogórek! Ogórek jeszcze!', cebula: 'Cebula gdzie?', papryczka: 'Papryczkę mi daj, nie bój się.', czosnek: 'I czosnkowy na to.', lagodny: 'Łagodny sos jeszcze.', ostry: 'A ostry? Ostry ma być!' };
export const ZBEDNE = { bulka: 'Nie w bułce!', cienkie: 'Nie w cienkim!', pudelko: 'Jakie pudełko? Nie w pudełku!', kurczak: 'Kurczaka nie chciałem.', wolowina: 'Bez wołowiny miało być.', falafel: 'Jaki falafel?', kapusta: 'Kapusty nie, po co kapusta?', pomidor: 'Pomidora to wyjmij.', ogorek: 'Ogórka nie mówiłem.', cebula: 'Kto mówił o cebuli?', papryczka: 'Papryczki nie! Nie papryczki!', czosnek: 'Bez czosnkowego!', lagodny: 'Łagodnego nie chcę.', ostry: 'Nie ostry! Boże, nie ostry!' };
export const ZGADZA = ['No! Dawaj!', 'O, dokładnie to. Podawaj.', 'Wszystko się zgadza, szefie.'];
// Reakcje na podanego kebaba: [wcześniej, po drugiej w nocy].
export const SUPER = [['Idealnie. Skąd wiedziałeś?', 'O, i to jest obsługa!', 'Dokładnie tak miało być. Dzięki!', 'Pierwszy raz ktoś mnie wysłuchał.'], ['Kocham cię. Kocham tę budę.', 'Mmm. Mmmmm. Mmm!', 'To jest... to jest najlepszy dzień tej nocy.', 'Pachnie jak dom. Czyj, to nie wiem.']];
export const UJDZIE = [['Nie do końca to, ale zjem.', 'Coś tu się nie zgadza. Trudno, jestem głodny.'], ['Inne niż mówiłem. Albo mówiłem inne.', 'Pycha. Co to jest?']];
export const ZLE = [['Przecież ja nie to zamawiałem!', 'Czy ktoś mnie tu w ogóle słuchał?', 'To jest czyjś kebab. Ale nie mój.'], ['Eeej. To nie jest moje. Moje jest inne.', 'Nawet ja widzę, że to nie to. A widzę dwa.']];
export const ODCHODZI = [['Wie pan co, ja już nie jestem głodny.', 'Za długo. Idę do MakDonicy.', 'Zdążyłem zapomnieć, że jestem głodny.'], ['Idę. Gdzie? Nie wiem. Ale idę.', 'Dobra, zjem kanapkę. Jak znajdę dom.']];

// ---------- klienci ----------
// osoba: numer z obsady, chod: ruch przy dojściu, kiwa: jak mocno się chwieje, gada: zaczepka w trakcie składania. Odpowiedzi: [Oskar, klient, sekundy cierpliwości, zł do napiwku].
export const KLIENCI = [
  { id: 'zenek', rola: 'staly', h: 0, imie: 'Zenek, taksówkarz', osoba: 'M064', chod: 'walkM', kiwa: 0, z: ['cienkie', 'wolowina', 'kapusta', 'cebula', 'ostry'],
    m: { t: 'Dobry wieczór. Cienkie ciasto, wołowina, kapusta, cebula i ostry sos. Tak jak co noc.', sl: ['cienkie', 'wolowina', 'kapusta', 'cebula', 'ostry'] }, co: [{ t: 'Cienkie. Wołowina. Kapusta, cebula, ostry. Zapamiętaj, jeszcze tu wrócę.', sl: ['cienkie', 'wolowina', 'kapusta', 'cebula', 'ostry'] }],
    gada: { t: 'A gdzie ten, co tu zawsze stał?', o: [['Zakochał się.', 'W tej pracy? No proszę. Jest nadzieja.', 6, 1], ['Ja tu jestem od zawsze.', 'Od siedemnastu minut, widziałem z auta.', 0, 0], ['Nie przeszkadzaj, składam.', 'Uuu. Surowy. Tamten chociaż śpiewał.', -4, 0]] } },
  { id: 'prezentacja', h: 0, imie: 'Pani z biura', osoba: 'M127', chod: 'walkW', kiwa: 0, z: ['pudelko', 'falafel', 'pomidor', 'ogorek', 'czosnek'],
    m: { t: 'Poproszę w pudełku. Falafel, pomidor, ogórek, sos czosnkowy. I bez cebuli, bo jutro mam prezentację.', sl: ['pudelko', 'falafel', 'pomidor', 'ogorek', 'czosnek'] }, co: [{ t: 'Pudełko, falafel, pomidor, ogórek, czosnkowy. Tak, wiem, że czosnek też czuć.', sl: ['pudelko', 'falafel', 'pomidor', 'ogorek', 'czosnek'] }],
    gada: { t: 'Myśli pan, że slajd z kapustą to dobry pomysł?', o: [['Świetny. Wszyscy zapamiętają.', 'Prawda? Dziękuję. Szef mówił, że nie.', 6, 1], ['A o czym jest ta prezentacja?', 'O oponach.', 2, 0], ['Nie.', 'Aha. To całe osiemdziesiąt slajdów do kosza.', -5, 0]] } },
  { id: 'student', h: 0, imie: 'Student', osoba: 'M028', chod: 'walkM', kiwa: 0, z: ['bulka', 'kurczak', ...bez('papryczka'), 'lagodny'],
    m: { t: 'Siema. Bułka z kurczakiem i wszystkie warzywa oprócz papryczki. Sos łagodny.', sl: ['bulka', 'kurczak', ...bez('papryczka'), 'lagodny'] }, co: [{ t: 'No bułka, kurczak, wszystkie warzywa bez papryczki, łagodny. To moje śniadanie, obiad i kolacja.', sl: ['bulka', 'kurczak', ...bez('papryczka'), 'lagodny'] }],
    gada: { t: 'Można zapłacić legitymacją?', o: [['Zniżka studencka: dam ci serwetkę.', 'Dwie. I jesteśmy kwita.', 6, 0], ['A co studiujesz?', 'Zarządzanie gastronomią. Smutno mi teraz.', 3, 1], ['Nie.', 'A indeksem?', -3, 0]] } },
  { id: 'dziadek', h: 0, imie: 'Pan Wojciech', osoba: 'M102', chod: 'old', kiwa: 0, z: ['bulka', 'kurczak', 'pomidor', 'ogorek', 'lagodny'],
    m: { t: 'Dla mnie bułeczkę, kochany. Kurczaczek, pomidorek, ogóreczek. I łagodny, bo mam żołądek po dziadku.', sl: ['bulka', 'kurczak', 'pomidor', 'ogorek', 'lagodny'] }, co: [{ t: 'Bułeczka, kurczaczek, pomidorek, ogóreczek i łagodny. Zdrobniałem, bo ma być mały.', sl: ['bulka', 'kurczak', 'pomidor', 'ogorek', 'lagodny'] }],
    gada: { t: 'Za moich czasów to tu była kapusta z beczki. I kolejka po nią.', o: [['I co, dobra była?', 'Ohydna. Ale jaka kolejka!', 7, 1], ['To znaczy z kapustą?', 'Boże broń. Wspominam tylko.', 3, 0], ['Zaraz będzie, dziadku.', 'Do kogo „dziadku”? Ja jestem w kwiecie wieku.', -4, 0]] } },

  { id: 'impreza', h: 1, imie: 'Dziewczyna z imprezy', osoba: 'M093', chod: 'heels', kiwa: 0.15, z: ['cienkie', 'kurczak', 'kapusta', 'pomidor', 'czosnek', 'ostry'],
    m: { t: 'Hejka! Cienkie z kurczakiem, kapusta, pomidor, czosnkowy i ostry. Ale ostry tak, żeby był, tylko żeby go nie było!', sl: ['cienkie', 'kurczak', 'kapusta', 'pomidor', 'czosnek', 'ostry'] }, co: [{ t: 'Cienkie! Kurczak! Kapusta i pomidor! I dwa sosy, czosnkowy i ostry, ale się nie znają!', sl: ['cienkie', 'kurczak', 'kapusta', 'pomidor', 'czosnek', 'ostry'] }],
    gada: { t: 'Koleżanka pyta, czy cebula to warzywo czy charakter?', o: [['Charakter.', 'Mówiłam jej! Mówiłam!', 6, 1], ['To ma być z cebulą?', 'Nieee! To pytanie filozoficzne!', 0, 0], ['Warzywo.', 'Nudziarz.', -3, 0]] } },
  { id: 'kurier', h: 1, imie: 'Pan w biegu', osoba: 'M138', chod: 'rush', kiwa: 0, z: ['bulka', 'wolowina', 'kapusta', 'ogorek', 'cebula', 'czosnek'],
    m: { t: 'Dobrybułkawołowinakapustaogórekcebulaczosnkowyszybkobomistygnie.', sl: ['bulka', 'wolowina', 'kapusta', 'ogorek', 'cebula', 'czosnek'] }, co: [{ t: 'Bułkawołowina, kapustaogórekcebula, czosnkowy. Wolniej nie umiem, mam to w umowie.', sl: ['bulka', 'wolowina', 'kapusta', 'ogorek', 'cebula', 'czosnek'] }],
    gada: { t: 'Zjemwbiegutylkoniezawijajzamocno!', o: [['A nie za szybko żyjesz?', 'Cotozapytanieniemamczasu.', 0, 1], ['Spokojnie, oddychaj.', 'O. Dziękuję. Zapomniałem o tym od rana.', 8, 1], ['Pomidor też?', 'Niemówiłempomidorniemówiłem!', -3, 0]] } },
  { id: 'kibic', h: 1, imie: 'Kibic bez głosu', osoba: 'M149', chod: 'wide', kiwa: 0.2, z: ['bulka', 'wolowina', 'cebula', 'papryczka', 'ostry'],
    m: { t: 'Bu...ka! Woło...na! Ce...la! Papry...ka! Os... khh... ry! Wygraliśmy! Albo nie!', sl: ['bulka', 'wolowina', 'cebula', 'papryczka', 'ostry'] }, co: [{ t: 'BUŁ-KA! Klask klask klask. WOŁO-WINA! Klask klask. Cebula, papryczka, ostry!', sl: ['bulka', 'wolowina', 'cebula', 'papryczka', 'ostry'] }],
    gada: { t: 'Kto... nie skacze... ten je sałatę!', o: [['Skaczę, ale z nożem ostrożnie.', 'Szanuję. Hop. Hop. Ała.', 6, 1], ['A jaki był wynik?', 'Trzy do... khh... dwa do... no, był.', 3, 0], ['Ciszej, ludzie śpią.', 'Ja już... ciszej... nie umiem!', -4, 0]] } },
  { id: 'mama', h: 1, imie: 'Pan z telefonem', osoba: 'M154', chod: 'walkCall', stoi: 'call', kiwa: 0.1, z: ['pudelko', 'falafel', 'kapusta', 'ogorek', 'lagodny'],
    m: { t: 'Nie, mamo, jem normalnie. W pudełku. Falafel. Nie ty, mamo. Kapusta, ogórek, łagodny. Też cię kocham. To nie do pana.', sl: ['pudelko', 'falafel', 'kapusta', 'ogorek', 'lagodny'] }, co: [{ t: 'Mamo, poczekaj, pan pyta. Pudełko, falafel, kapusta, ogórek, łagodny. Nie, mamo, pan jest za młody, żeby mnie znać.', sl: ['pudelko', 'falafel', 'kapusta', 'ogorek', 'lagodny'] }],
    gada: { t: 'Mama pyta, czy ma pan czyste ręce.', o: [['Proszę pozdrowić mamę.', 'Pozdrawia! Mówi, że grzeczny chłopiec.', 8, 1], ['Jedną tak.', 'Mamo, mówi, że jedną. Nie, mamo, nie wiem którą.', 2, 0], ['A co to ją obchodzi?', 'Mamo, on... Mama chce z panem porozmawiać.', -6, 0]] } },

  { id: 'tosamo', rola: 'tosamo', h: 2, imie: 'Pan Dawid', osoba: 'M036', chod: 'loose', kiwa: 0.3, z: [],
    bez: { m: { t: 'Dla mnie to samo co dla tego przede mną. Tylko bez cebuli.', sl: ['*'] }, co: [{ t: 'No, tak jak tamten! Tamten wyglądał na szczęśliwego. Ale bez cebuli.', sl: ['*'] }] }, plus: { m: { t: 'Dla mnie to samo co dla tego przede mną. Tylko dorzuć cebulę.', sl: ['*'] }, co: [{ t: 'No, tak jak tamten! Tamten wyglądał na szczęśliwego. I jeszcze cebula.', sl: ['*'] }] }, m: { t: '', sl: [] }, co: [],
    gada: { t: 'Ja zawsze biorę to, co inni. Mam dzięki temu dwa rozwody.', o: [['To może czas na coś swojego?', 'Może. Ale nie dzisiaj. Dzisiaj to samo.', 6, 1], ['A co miał tamten?', 'To ty robiłeś, nie ja!', -2, 0], ['Współczuję. Dwa razy.', 'O, dokładnie dwa. Dzięki.', 4, 1]] } },
  { id: 'wesele', h: 2, imie: 'Gość z wesela', osoba: 'M106', chod: 'loose', kiwa: 0.45, z: ['cienkie', 'wolowina', 'kapusta', 'pomidor', 'czosnek'],
    m: { t: 'Gorzko! Znaczy cienkie. Z wołowninom. Kapucha, pomidol. I ten biały, co się po nim nikt nie całuje.', sl: ['cienkie', 'wolowina', 'kapusta', 'pomidor', 'czosnek'] }, co: [{ t: 'Ciemkie. Wołowninna. Kapuszta z pomidolem. I czosnyk. Gorzko, gorzko!', sl: ['cienkie', 'wolowina', 'kapusta', 'pomidor', 'czosnek'] }],
    gada: { t: 'Zgubiłem wesele. Duże było. Z ogórkami na stołach.', o: [['A gdzie je pan ostatnio widział?', 'W Radomiu.', 5, 1], ['Gorzko!', 'Gorzko! O, on wie! On jest z naszych!', 8, 2], ['To jeszcze ogórek do środka?', 'Nie, ogórki zostały tam. Niech im się wiedzie.', -1, 0]] } },
  { id: 'filozof', h: 2, imie: 'Nocny filozof', osoba: 'M147', chod: 'tired', kiwa: 0.3, z: ['bulka', 'kurczak', 'ogorek', 'cebula', 'lagodny'],
    m: { t: 'Bułka. Bo czym jest człowiek bez bułki? Kurczak, bo on też nie umiał latać. Ogór, cebla. I sos łagodny, jak ja.', sl: ['bulka', 'kurczak', 'ogorek', 'cebula', 'lagodny'] }, co: [{ t: 'Pytasz „co”. A ja pytam „po co”. Bułka, nielot, ogór i to, co płacze razem z tobą. Łagodnie.', sl: ['bulka', 'kurczak', 'ogorek', 'cebula', 'lagodny'] }],
    gada: { t: 'Czy pomidor wie, że jest owocem?', o: [['A pan wie, kim pan jest?', 'Cholera. Dobry jesteś.', 7, 2], ['Podejrzewa.', 'I nikomu nie mówi. Jak każdy z nas.', 5, 1], ['To z pomidorem?', 'Ja pytam o jego duszę, a ty od razu do bułki.', -3, 0]] } },
  { id: 'rzucona', h: 2, imie: 'Agnieszka', osoba: 'M176', chod: 'heels', kiwa: 0.35, z: ['cienkie', 'falafel', 'kapusta', 'papryczka', 'ostry'],
    m: { t: 'Falafla w cienkiem. Z kapustkom. I papryczkie, i ostry. Ma boleć. On mnie zostawił dla dziewczyny z jogi.', sl: ['cienkie', 'falafel', 'kapusta', 'papryczka', 'ostry'] }, co: [{ t: 'Cienkie, falafel, kapustka. Papryczka i ostry. Wszystko, czego on nie umiał zjeść.', sl: ['cienkie', 'falafel', 'kapusta', 'papryczka', 'ostry'] }],
    gada: { t: 'On zawsze brał z cebulą. ZAWSZE Z CEBULĄ.', o: [['To u ciebie na pewno bez.', 'Widzisz? Ty mnie słuchasz. Czemu on nie słuchał?', 8, 2], ['Joga jest przereklamowana.', 'PRAWDA? Leżą na podłodze i oddychają!', 6, 1], ['Może jeszcze wróci?', 'Nie mów tak, bo zacznę płakać do tej kapusty.', -4, 0]] } },

  { id: 'szosz', h: 3, imie: 'Adrian, chyba', osoba: 'M071', chod: 'loose', kiwa: 0.8, z: ['bulka', 'kurczak', 'pomidor', 'cebula', 'czosnek'],
    m: { t: 'Ksss... kebssa w buuuce. Z kurszszakiem. Pomdr. Cebl. I szosz. Szosz czoszszsz...', sl: ['bulka', 'kurczak', 'pomidor', 'cebula', 'czosnek'] }, co: [{ t: 'W BUUUCE. Kurszszak. Dobry kurszszak. I szosz czoszn... czosznykowy.', sl: ['bulka', 'kurczak', 'czosnek'] }, { t: 'Pomidol i ceblula. Ceblula. Ce-blu-la. Ładne słowo.', sl: ['pomidor', 'cebula'] }],
    gada: { t: 'Ty jesteś ten... z telewizji. Ten od ogórków.', o: [['Tak, to ja.', 'Wiedziałem! Mama cię uwielbia!', 8, 2], ['Nie, od kebabów.', 'Aaa. To drugi program.', 4, 1], ['Nie znam człowieka.', 'Nikt nikogo nie zna. Ale głodny każdy.', 0, 0]] } },
  { id: 'cebusta', h: 3, imie: 'Pan od przestawiania', osoba: 'M116', chod: 'tired', kiwa: 0.6, z: ['cienkie', 'wolowina', 'kapusta', 'cebula', 'lagodny'],
    m: { t: 'Kapula z cebustą. Nie. Cebusta z kapulą! W kienkim ciaście. Wina wołowa. I sagodny łos.', sl: ['cienkie', 'wolowina', 'kapusta', 'cebula', 'lagodny'] }, co: [{ t: 'Mówię wyraźnie! Kienkie ciasto. Winowoła. I łos. Sagodny. Nie ostry łos.', sl: ['cienkie', 'wolowina', 'lagodny'] }, { t: 'Ka-pu-la. Ce-bu-sta. Jedno zielone, drugie płacze.', sl: ['kapusta', 'cebula'] }],
    gada: { t: 'Przepraszam, mi się czasem sława łowią.', o: [['Nic nie szkodzi, wszystko umiem.', 'Kochany człowiek. Kłowiek cochany.', 7, 2], ['Szoda, że tak kybko.', 'O! Ty też! Bracie!', 9, 2], ['Zauważyłem.', 'Nie musiałeś mówić. Musiałeś nie mówić.', -3, 0]] } },
  { id: 'szept', h: 3, imie: 'Tajemniczy pan', osoba: 'M017', chod: 'stroll', kiwa: 0.5, szept: true, z: ['pudelko', 'falafel', 'ogorek', 'papryczka', 'ostry'],
    m: { t: 'Ciii. W pudle. Żeby nikt nie widział. Falalafel. Ogóras. Paprysia. I ostr... ciii, idzie ktoś.', sl: ['pudelko', 'falafel', 'ogorek', 'papryczka', 'ostry'] }, co: [{ t: 'Ciszej! Hasło: fala. Odzew: fel. Ma być w pudle. I ostro, ale po cichu.', sl: ['pudelko', 'falafel', 'ostry'] }, { t: 'Ogóras i paprysia. To są ich pseudonimy.', sl: ['ogorek', 'papryczka'] }],
    gada: { t: 'Jestem na diecie. Pomidor mnie śledzi.', o: [['Nikogo tu nie było.', 'Dobry jesteś. Widzę, że zawodowiec.', 8, 2], ['Za panem też nikt nie stoi.', 'Właśnie to by powiedział ktoś, kto stoi.', 3, 0], ['Dieta? O drugiej w nocy?', 'CIII! Powiedziałeś to na głos!', -5, 0]] } },
  { id: 'spiewak', h: 3, imie: 'Śpiewak', osoba: 'M081', chod: 'loose', kiwa: 0.7, z: ['bulka', 'kurczak', 'kapusta', 'pomidor', 'lagodny'],
    m: { t: 'Słuchaj, to idzie tak: buuułeczkaaa, kuuurczaaak, la la la la, łaaagoooodny! I jeszcze raz!', sl: ['bulka', 'kurczak', 'lagodny'] }, co: [{ t: 'La la la la to jest kapusta i pomidor. Nie znasz tego? Leciało wszędzie!', sl: ['kapusta', 'pomidor'] }, { t: 'Druga zwrotka: buuułka i kuuurczak, wyyyszli na miaaasto...', sl: ['bulka', 'kurczak'] }],
    gada: { t: 'Ostryyy cień mgłyyy... nie, to nie to. Bez ostrego!', o: [['Dawaj refren!', 'La la la la! Znasz! Wiedziałem, że znasz!', 8, 2], ['Kto to śpiewał?', 'Ja. Przed chwilą.', 4, 1], ['Można bez śpiewania?', 'Można. Ale po co wtedy żyć.', -5, 0]] } },

  { id: 'mmm', h: 4, imie: 'Ktoś', osoba: 'M174', chod: 'tired', kiwa: 1, z: ['bulka', 'wolowina', 'kapusta', 'ostry'],
    m: { t: 'Mmmbłkm. Mmmwłwnm. Mmmkpstm. Mmm... strm.', sl: ['bulka', 'wolowina', 'kapusta', 'ostry'] }, co: [{ t: 'Mmmbułkm! Mmmwołwinm!', sl: ['bulka', 'wolowina'] }, { t: 'Kpuśtm. I ostrm. Ooostrm. Mmm.', sl: ['kapusta', 'ostry'] }],
    gada: { t: 'Mmmhmmm mmm hmm?', o: [['Mmm. Mmhm.', 'MMMHM! Mmm. Mhm mhm.', 10, 2], ['Też tak uważam.', 'Mmmm. Mmhm.', 6, 1], ['Nic nie rozumiem.', 'Mm. Mmmm mm.', -2, 0]] } },
  { id: 'spioch', h: 4, imie: 'Śpiący klient', osoba: 'M145', chod: 'tired', kiwa: 0.9, z: ['cienkie', 'kurczak', 'pomidor', 'papryczka', 'czosnek'],
    m: { t: 'Cienk... chrrr. Kurcz... chrrr. Pomid... pomid... chrrrrr.', sl: ['cienkie', 'kurczak', 'pomidor'] }, co: [{ t: 'CZOSNEK! Co? Kto? A. Czosnkowy. Chrrr.', sl: ['czosnek'] }, { t: 'Mamo, jeszcze pięć minut. Z papryczką. Chrrr.', sl: ['papryczka'] }, { t: 'Cienkie z kurczakiem i pomidorem, proszę. Chrrr. Nie śpię.', sl: ['cienkie', 'kurczak', 'pomidor'] }],
    gada: { t: 'Chrrr... kapusta... goni mnie kapusta...', o: [['Już jej nie ma.', 'Uff. Dziękuję. Chrrr.', 9, 2], ['Uciekaj w lewo!', 'W lewo... w lewo... udało się. Chrrr.', 8, 2], ['POBUDKA!', 'CO?! KTO?! Ile spałem? Który mamy rok?', -4, 0]] } },
  { id: 'krol', h: 4, imie: 'Szarmancki pan', osoba: 'M053', chod: 'stiff', kiwa: 0.7, z: ['pudelko', 'wolowina', 'pomidor', 'cebula', 'czosnek'],
    m: { t: 'Wielmożny panie prezesie lady. Upraszam szkatułę. Do niej krowę. Owoc, który udaje warzywo. Warzywo, przez które płaczę. I białe na wampiry.', sl: ['pudelko', 'wolowina', 'pomidor', 'cebula', 'czosnek'] }, co: [{ t: 'Szkatuła to takie pudełko, prezesie. A krowa to krowa, z rożna. Kłaniam się nisko. O, za nisko.', sl: ['pudelko', 'wolowina'] }, { t: 'Czerwone i okrągłe. Potem to od łez. I biały sos, po którym wampir mówi „dobranoc”.', sl: ['pomidor', 'cebula', 'czosnek'] }],
    gada: { t: 'Czy pozwoli pan, że się oprę o Pałac?', o: [['Pałac jest za mną, wielmożny panie.', 'To o co ja się opieram? Dzień dobry, okno.', 8, 2], ['Proszę bardzo.', 'Dziękuję. Zimny jakiś ten Pałac.', 6, 1], ['Proszę stać prosto.', 'Stoję. To Warszawa się pochyla.', 0, 0]] } },
  { id: 'final', rola: 'final', h: 4, imie: 'Zenek, taksówkarz', osoba: 'M064', chod: 'walkM', kiwa: 0, z: [],
    m: { t: 'No, młody. Dla mnie to co wcześniej. I nie pytaj co, tylko sobie przypomnij.', sl: ['cienkie', 'wolowina', 'kapusta', 'cebula', 'ostry'] }, co: [{ t: 'Podpowiem raz: cienkie. I coś, co muczy.', sl: ['cienkie', 'wolowina'] }, { t: 'Kapusta, cebula i ostro. Ale napiwku za pamięć już nie będzie.', sl: ['kapusta', 'cebula', 'ostry'] }],
    gada: { t: 'Woziłem dzisiaj twojego szefa. Dwa razy. W kółko.', o: [['Mówił coś o bułkach?', 'Mówił: „jeszcze jedną piosenkę i wracam”.', 5, 1], ['Zapłacił chociaż?', 'Kebabem. Twoim. Więc się postaraj.', 4, 2], ['Wiedziałem.', 'Wszyscy wiedzieli. Tylko nie bułki.', 3, 0]] } },
];
