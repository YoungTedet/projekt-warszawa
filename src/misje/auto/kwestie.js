// Teksty misji z zepsutym autem. `id` będzie nazwą pliku z nagraniem (glosy/misje/<id>), więc po nagraniu nie zmieniaj numerów. O = Oskar, R = Rysiek od Łaty, S = Zbyszek ze sklepu, M = mechanik.
// Na razie same podpisy. Wybory gracza to listy { o: napis na przycisku, l: rozmowa po wyborze }.
const q = (kto) => (id, tekst, o = {}) => ({ id: `a${id}`, kto, tekst, ...o }), O = q('O'), R = q('R'), S = q('S');
export const IMIE = { O: 'Oskar', R: 'Rysiek', S: 'Zbyszek' };

// Wołanie z parkingu; na desce i pieszo inaczej. Pierwsze zdanie według słów Tadeusza z 28.12.2026.
export const WOLA = { deska: [R('01', 'Ej, ty na desce! Chodź mi pomóż, proszę, szybko!'), R('02', 'Młody z deską! No chodź tu, bo mi zaraz puści!'), R('03', 'Halo, deskorolka! Ręka mi drętwieje!')], pieszo: [R('04', 'Ej, ty! Chodź mi pomóż, proszę, szybko!'), R('05', 'Przepraszam! Ma pan może wolne dwie ręce?'), R('06', 'Ludzie, no niech ktoś podejdzie, bo mi zaraz puści!')] };

export const POCZATEK = [R('10', 'Dobrze, że jesteś. Trzymam ten wąż i jak go puszczę, to cały płyn pójdzie na kable.')];
export const PYTANIA = [
  { o: 'Co się stało?', l: [O('11', 'Co się w ogóle stało?'), R('12', 'Pękł króciec od chłodzenia. Taka mała pierdółka, a bez niej auto to rzeźba.')] },
  { o: 'Czemu pan nie puści?', l: [O('13', 'A nie może pan tego po prostu puścić?'), R('14', 'Mogę. I wtedy mamy najdroższą fontannę w Śródmieściu. Pękł króciec i tylko ja to trzymam.')] },
  { o: 'Ja się nie znam na autach.', l: [O('15', 'Ja się w ogóle nie znam na autach.'), R('16', 'A ja się znam i zobacz, gdzie mnie to zaprowadziło. Pękł króciec, potrzebny nowy.')] },
];
export const SKLEP = [R('20', 'Jest sklep z częściami, przy Świętokrzyskiej, dwieście metrów stąd. Ja nie pójdę, bo trzymam.'), R('21', 'Zbyszek tam siedzi. Powiedz, że jesteś od Ryśka, to wpisze na zeszyt.')];
export const DOPYTAJ = [
  { o: 'Jak ta część wygląda?', opis: true },
  { o: 'Ile mam czasu?', l: [O('22', 'Ile mam czasu?'), R('23', 'Osiem minut. Potem puszcza albo wąż, albo ja.')] },
  { o: 'A co z tego będę miał?', l: [O('24', 'A co ja z tego będę miał?'), R('25', 'Sto pięćdziesiąt złotych. I numer do mojego mechanika, a tego się nie daje byle komu.')] },
  { o: 'Dobra, jadę.', koniec: true },
  { o: 'Nie teraz.', nie: true },
];
export const JEDZ = [O('26', 'Dobra, jadę.'), R('27', 'Leć! Tylko weź właściwy, u Zbyszka leży ich ze dwadzieścia i każdy inny!')];
export const NIE = [O('28', 'Sorry, nie teraz.'), R('29', 'To chociaż zawołaj kogoś z deską, co się nie śpieszy.')];
// Opis części słowami Ryśka: [dla pierwszej wartości z CECHY, dla drugiej]. `n` to skrót na karteczkę.
export const OPIS = {
  sruby: { 2: ['Trzyma się na dwie śruby.', 'dwie śruby'], 3: ['Trzyma się na trzy śruby, w trójkąt.', 'trzy śruby'] },
  czujnik: { true: ['Ma z boku taki złoty wichajster, gdzie się wtyka kabelek.', 'złoty wichajster na kabelek'], false: ['Bez żadnego gniazdka na kabelek, zwykły.', 'bez gniazdka na kabelek'] },
  kolano: { true: ['Skręca, jak kolanko pod zlewem.', 'skręca jak kolanko'], false: ['Rura idzie prosto, nic nie skręca.', 'rura prosta'] },
  rurka: { true: ['I wystaje z niego jeszcze taka cienka rureczka.', 'jeszcze cienka rureczka'], false: ['Żadnych dodatkowych rureczek, jedna i koniec.', 'żadnej cienkiej rureczki'] },
  metal: { true: ['I ma być metalowy. Plastikowy już przerabiałem.', 'metalowy'], false: ['Czarny, plastikowy. Metalowy się tu nie szczelni.', 'czarny, plastikowy'] },
};
export const opis = (c, klucze) => [O('30', 'Jak ta część w ogóle wygląda?'), R('31', `Jak to króciec. ${OPIS[klucze[0]][c[klucze[0]]][0]} ${OPIS[klucze[1]][c[klucze[1]]][0]}`), R('32', `${OPIS[klucze[2]][c[klucze[2]]][0]} ${OPIS[klucze[3]][c[klucze[3]]][0]}`), R('33', OPIS[klucze[4]][c[klucze[4]]][0])];
export const KRZYCZY = R('34', 'Czekaj, nie wiesz, czego szukasz! Zapisz sobie, jak wygląda!');
export const CZEKA = [R('35', 'I co, masz? Nie? To czemu stoisz? Zbyszek, Świętokrzyska, leć!')];

// ---------- sklep ----------
export const WCHODZI = [S('40', 'Zamknięte. A nie, czekaj, otwarte. Co podać?')];
export const LADA = [
  { o: 'Jestem od Ryśka.', skutek: 'swoj', l: [O('41', 'Dzień dobry, jestem od Ryśka. Potrzebuję króćca.'), S('42', 'Od Ryśka! Co, znowu Łata? Dobra, dla Ryśka wszystko. Część już dzisiaj przejrzałem, to będziesz miał mniej szukania.')] },
  { o: 'Szukam króćca.', l: [O('43', 'Dzień dobry, szukam króćca do chłodzenia.'), S('44', 'Króćca. Z ulicy ludzie po króciec nie przychodzą. Kto cię przysłał?'), O('45', 'Rysiek. Stoi pod Pałacem i trzyma wąż.'), S('46', 'A, Rysiek! To trzeba było od razu.')] },
  { o: 'Ale tu bajzel.', skutek: 'obrazony', l: [O('47', 'O kurczę, ale tu jest bajzel.'), S('48', 'To jest system. Tylko ja go nie znam. Kto cię przysłał?'), O('49', 'Rysiek. Szukam króćca do jego Łaty.'), S('50', 'No to powodzenia. W bajzlu szuka się dłużej.')] },
];
export const BAJZEL = [S('51', 'Króciec na pewno jest. W magazynie. W którymś pudle.'), O('52', 'W którym?'), S('53', 'Gdybym wiedział, to by nie był bajzel. Szukaj sam, a jak znajdziesz, przynieś mi pokazać.', { nastroj: 'smiech' })];
export const SZUKASZ = [S('54', 'I jak tam? Magazyn jest za tobą, drzwi po prawej. Króćce są w pudłach, tak jak wszystko inne.')];
export const SZUKASZ_WYBOR = [
  { o: 'Dobra, szukam dalej.', l: [] },
  { o: 'Podpowie pan coś?', l: [O('55', 'Podpowie mi pan coś?'), S('56', 'Jasne. Nie sugeruj się tym, co jest napisane na pudłach. Pisałem je z pamięci.', { nastroj: 'smiech' })] },
];
export const POKAZ = [O('57', 'Mam. To ten?')];
export const ZLY = { sruby: { 2: 'Nie ten. U Ryśka są dwie śruby, policz dziurki.', 3: 'Nie ten. U Ryśka są trzy śruby, policz dziurki.' }, czujnik: { true: 'Nie ten. Gdzie on tu wepnie kabelek? Musi być złote gniazdko.', false: 'Nie ten. To jest z gniazdkiem na kabelek, a Rysiek takiego kabelka nie ma.' }, kolano: { true: 'Nie ten. Ten jest prosty, a u Ryśka musi skręcać.', false: 'Nie ten. Ten skręca, a Rysiek ma prosto.' }, rurka: { true: 'Nie ten. Brakuje tej cienkiej rureczki z boku.', false: 'Nie ten. Ta cienka rureczka jest tu niepotrzebna, tędy by mu sikało.' }, metal: { true: 'Nie ten. Rysiek bierze tylko metalowe.', false: 'Nie ten. Rysiek ma plastikowy, ten się nie uszczelni.' } };
export const zly = (k, w) => [S(`58${k}`, ZLY[k][w])];
export const DOBRY = [S('60', 'Pokaż… No proszę. Ten. Od trzech lat go szukam.', { nastroj: 'smiech' }), O('61', 'To ile płacę?'), S('62', 'Wpisuję Ryśkowi na zeszyt. Trzeci tom. Leć, bo on tam stoi i trzyma.')];
export const DOBRY_KONIEC = [
  { o: 'Dzięki, lecę!', l: [O('63', 'Dzięki, lecę!'), S('64', 'Pozdrów go. I przypomnij o zeszycie.')] },
  { o: 'Powinien pan tu posprzątać.', l: [O('65', 'Serio, powinien pan tu kiedyś posprzątać.'), S('66', 'Posprzątałem w dziewięćdziesiątym ósmym. Do dziś szukam rękawiczek.')] },
];
export const PO = [S('67', 'Rysiek dzwonił, że pojechał. Ja mu nie wierzę, ale gratuluję.')], ZAMKNIETE = [S('68', 'Remanent mam. Od marca. Jak nic nie potrzebujesz, to się tylko rozejrzyj.')];

// ---------- naprawa ----------
export const MAM = [O('70', 'Mam. Od Zbyszka, na zeszyt.'), R('71', 'Złoty chłopak! Tylko jest jedna sprawa. Ja go nie założę, bo trzymam.'), O('72', 'Czyli…'), R('73', 'Czyli ty zakładasz, a ja mówię, co robić.', { nastroj: 'smiech' })];
export const ZACZYNA = [
  { o: 'Robił pan to kiedyś?', skutek: 'zwykle', l: [O('74', 'A robił pan to już kiedyś?'), R('75', 'Oglądałem. Dwa razy. Raz do końca.')] },
  { o: 'Niech pan mówi po kolei.', skutek: 'powoli', l: [O('76', 'Dobra, tylko po kolei i powoli.'), R('77', 'Mogę mówić powoli. Na początek. Potem mi ręce zdrętwieją.')] },
  { o: 'Jak coś zepsuję, to nie ja.', skutek: 'spokojnie', l: [O('78', 'Jak coś zepsuję, to nie moja wina.'), R('79', 'Spokojnie. Gorzej niż ja tego nie zepsujesz.')] },
];
// Polecenia do kroków z zagadka.js: [mętnie, jaśniej po dopytaniu].
export const POLEC = {
  motylek: ['Na początek to ustrojstwo na samej górze. Ma takie uszka.', 'Motylek! Na środku tej czarnej patelni. Odkręć go.'],
  filtr: ['Teraz ta patelnia. Won z nią.', 'Filtr powietrza, to wielkie, czarne, okrągłe. Podnieś go.'],
  wtyczka: ['Kabelek. Wypnij kabelek. No, ten.', 'Niebieska wtyczka, wpięta w złote gniazdko na króćcu.'],
  wezyk: ['Teraz ten chudy. Nie, nie ja. Wężyk.', 'Cienki gumowy wężyk z boku króćca, zsuń go.'],
  obejma: ['Popuść mu pasek, bo go ściska.', 'Obejma, taka metalowa opaska na grubym wężu. Ta przy króćcu, a nie przy chłodnicy.'],
  waz: ['I gruby na bok.', 'Gruby wąż, który wychodzi z króćca. Ściągnij go.'],
  sruby: ['Teraz to, co go trzyma. Wszystkie.', 'Śruby w kołnierzu króćca, po kolei, wszystkie.'],
  stary: ['Dobra. Wyciągaj trupa.', 'Stary króciec. Ten pęknięty. Wyjmij go.'],
  nowy: ['A teraz nowy, tak samo, tylko odwrotnie.', 'Włóż nowy króciec w to samo miejsce.'],
  sruby2: ['Przykręć, co odkręciłeś. Z wyczuciem, nie na chama.', 'Śruby w króćcu. Trzymaj i puść, jak wskaźnik wejdzie na zielone.'],
  waz2: ['Gruby wraca do domu.', 'Gruby wąż z powrotem na króciec.'],
  obejma2: ['I pasek mu zapnij, żeby nie zleciał.', 'Obejma na grubym wężu, przy króćcu. Puść na zielonym.'],
  wezyk2: ['Chudy też chce wrócić.', 'Cienki wężyk na cienką rureczkę.'],
  wtyczka2: ['Kabelek. Ten sam kabelek.', 'Niebieska wtyczka do złotego gniazdka.'],
  filtr2: ['Patelnia na miejsce.', 'Filtr powietrza stoi przy szybie, połóż go z powrotem na silniku.'],
  motylek2: ['Uszka. Delikatnie, bo to jeszcze oryginał.', 'Motylek na środku filtra. Puść na zielonym.'],
  plyn: ['I dolej mu pić. Tylko nie tam, gdzie zawsze.', 'Płyn chłodniczy: biały zbiorniczek z zielonym w środku, po twojej stronie, przy chłodnicy.'],
};
// Komentarz, gdy gracz chwyci coś, co nie jest potrzebne.
export const MYLKA = {
  olej: 'To olej! Oleju nie ruszaj, tam jest wszystko, co mam.', bagnet: 'To bagnet od oleju. Wsadź go, bo jeszcze zobaczę, ile go tam nie ma.', spryskiwacz: 'To jest płyn do szyb! Szyby mam czyste, silnik mam zepsuty!', hamulce: 'Hamulce zostaw. Hamulce akurat działają. Czasami.', chlodnica: 'Nie odkręcaj chłodnicy na gorącym, bo nas ugotuje!', akumulator: 'Zostaw akumulator, bo mi radio zapomni stacje!', swieca: 'Au! Kopie, co? To jest od świec, nie ruszaj.', obejma2: 'Nie ta obejma! Ta trzyma chłodnicę, a ty masz tę drugą.', inne: 'Nie to. Mówiłem przecież wyraźnie.', juz: 'To już zrobiłeś. Chyba że znowu się odkręciło.',
};
export const LUZNO = ['Za luźno, to spadnie na pierwszej dziurze.', 'Jeszcze trochę, chodzi samo.'], MOCNO = ['Nie na chama! Popuść i jeszcze raz.', 'Zerwiesz gwint i będziemy tu mieszkać!'], DOBRZE = ['O, idealnie.', 'Tak ma być.', 'Lepiej niż w serwisie.'];
export const POLOWA = R('80', 'No, półmetek. Ręka mi zdrętwiała, ale trzymam.');
export const ODPALA = [R('81', 'Dobra. Odsuń się. Odpalam.')];
export const UDALO = [R('82', 'Chodzi! Słyszysz, jak chodzi? Czterdzieści lat i jak nowa!', { nastroj: 'smiech' })];
export const NAGRODA = [
  { o: 'Nie ma sprawy.', l: [O('83', 'Nie ma sprawy.'), R('84', 'Jest sprawa. Masz tu sto pięćdziesiąt i numer do mojego mechanika.')] },
  { o: 'Może pora na nowe auto?', l: [O('85', 'A nie myślał pan o nowym aucie?'), R('86', 'Nowym? Do nowego byś mi tak nie pomógł. Masz sto pięćdziesiąt i numer do mojego mechanika.')] },
  { o: 'To co z tą stówą pięćdziesiąt?', l: [O('87', 'To co z tą stówą pięćdziesiąt?'), R('88', 'Konkretny chłopak. Proszę, sto pięćdziesiąt. I numer do mojego mechanika.')] },
];
export const KONTAKT = [O('89', 'To pan ma mechanika? To czemu ja to naprawiałem?'), R('90', 'Bo Heniek nie odbiera. Ale od ciebie może odbierze.', { nastroj: 'smiech' })];

// ---------- koniec czasu ----------
export const ILE = { polowa: 'Połowa czasu za nami. Rysiek trzyma.', dwie: 'Dwie minuty. Ryśkowi trzęsą się ręce.', pol: 'Pół minuty. Wąż już cieknie.' };
export const TELEFON = 'Rysiek dzwoni: „Puściło. Płyn poszedł na kable i już po niej. Dzięki, że próbowałeś”.';
export const PUSCILO = [R('91', 'Nie utrzymam… Puszcza!'), R('92', 'I po niej. Płyn na kablach, dymi się wszystko. Koniec.'), O('93', 'Przepraszam. Naprawdę próbowałem.'), R('94', 'Wiem, młody. Wróć za chwilę, coś wymyślę.')];
export const ZNOWU = [R('95', 'A, to ty. Szwagier przytargał drugi silnik. Taki sam. I wiesz co? Ten sam króciec pękł.')];
export const ZNOWU_WYBOR = [{ o: 'Spróbujmy jeszcze raz.', tak: true, l: [O('96', 'Dobra, próbujemy jeszcze raz.'), R('97', 'Tylko teraz szybciej, bo szwagier ma jeden silnik.')] }, { o: 'Nie teraz.', l: NIE }];
export const PO_NAPRAWIE = [R('98', 'Chodzi jak zegarek! Spóźnia się, ale chodzi.', { nastroj: 'smiech' })];
// Kontakt w telefonie: krótkie rozmowy, po jednej na telefon.
export const MECHANIK = ['No? Od Ryśka? A, to ty jesteś ten od króćca. Szacunek.', 'Heniek, słucham. Auta nie masz? To po co dzwonisz? Dobra, jak będziesz miał, to dzwoń.', 'Deskorolki też smaruję, ale tylko w czwartki.', 'Nie ma mnie. To znaczy jestem, ale pod autem.'];

